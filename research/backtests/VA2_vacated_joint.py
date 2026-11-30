"""VA2 (independent verifier of A2 F0): does the Friday-knowable vacated-targets rule keep its gain NEXT TO snap trend
(the live receiving set is f_snap + f_vac), which A2 left open (its open question 1)? Also checks two fidelity points:
  - the live code (pickcheck/nfl/extra.py) never counts the player himself; A2's team-level feature does (a Doubtful/Out
    regular who then played would count his own share in his own row). Here each row's own share is removed.
  - A2's "friday_plus" counts a regular who is not on the injury report only if he had no offensive snap (outcome data).
    The strict version below uses roster status alone (status not ACT/INA, or not on any weekly roster), no snap data.
Versions (regulars = 12%+ target share so far, 2+ games; same as round 1 and A2):
  hind       no stats row this week (round 1, hindsight)
  fri        Out/Doubtful on the final report (the live rule)
  frip       A2's Friday + reserve/off roster (with A2's no-snap filter)
  frip_s     Out/Doubtful, or weekly roster status not ACT/INA (no snap filter)
Harness: research/nfl_tests.py (stand-in line, Brier x 10,000; fit 2022-23 -> test 2024-25 and the reverse).
Joint: fit [f_snap, f_vac_version] jointly by Nelder-Mead (as A2/round 1 did); drop-one gain of the vacated feature =
Brier(test, f_snap alone, refit) - Brier(test, both). Nothing is written to pickcheck/.
Run from the repo root: python research/backtests/VA2_vacated_joint.py -> research/backtests/VA2_vacated_joint.json"""
import json, runpy, sys
import numpy as np, pandas as pd
from scipy.optimize import minimize
sys.path.insert(0, ".")
ns = runpy.run_path("research/nfl_tests.py", run_name="features_only")
R, run, p_over = ns["R"], ns["run"], ns["p_over"]
R = R[R.mk.isin(["recyd", "rec"])].copy()
DN = "data/nfl"
W = pd.concat([pd.read_parquet(f"{DN}/stats_player_week_{y}.parquet", columns=["player_id", "season", "week", "season_type", "team", "targets"]) for y in range(2022, 2026)])
W = W[W.season_type == "REG"].sort_values(["season", "week"]).reset_index(drop=True)
W["tgt_sh"] = W.targets / W.groupby(["team", "season", "week"]).targets.transform("sum").replace(0, np.nan)
inj = pd.concat([pd.read_parquet(f"{DN}/injuries_{y}.parquet", columns=["season", "game_type", "week", "gsis_id", "report_status"]) for y in range(2022, 2026)])
ST = inj[inj.game_type == "REG"].drop_duplicates(["season", "week", "gsis_id"]).set_index(["season", "week", "gsis_id"]).report_status.to_dict()
pl = pd.read_parquet(f"{DN}/players.parquet", columns=["gsis_id", "pfr_id"]).dropna().drop_duplicates("pfr_id")
sn = pd.concat([pd.read_parquet(f"{DN}/snap_counts_{y}.parquet", columns=["season", "week", "game_type", "pfr_player_id", "offense_snaps"]) for y in range(2022, 2026)])
sn = sn[sn.game_type == "REG"].merge(pl, left_on="pfr_player_id", right_on="pfr_id")
SNAP = sn.groupby(["season", "week", "gsis_id"]).offense_snaps.max().to_dict(); HAS_PFR = set(pl.gsis_id)
ro = pd.read_parquet("research/data_cache/A2_rosters_weekly/rosters_weekly_2022_2025.parquet")
RST = ro[ro.game_type == "REG"].drop_duplicates(["season", "week", "gsis_id"]).set_index(["season", "week", "gsis_id"]).status.to_dict()
VERS = ("hind", "fri", "frip", "frip_s")
team_lists = {}          # (season, team, week) -> {version: {pid: share}}
for (s, t), grp in W.groupby(["season", "team"]):
    for w in sorted(grp.week.unique())[1:]:
        before = grp[grp.week < w]; cnt = before.groupby("player_id").size(); in_stats = set(grp[grp.week == w].player_id)
        sh = before.groupby("player_id").tgt_sh.mean()
        regs = [p for p in sh[(sh >= 0.12) & (cnt.reindex(sh.index) >= 2)].index]
        d = {v: {} for v in VERS}
        for p in regs:
            st = ST.get((s, w, p)); rs = RST.get((s, w, p), "not on roster")
            snaps = SNAP.get((s, w, p), 0.0) if p in HAS_PFR else np.nan
            no_snap = (snaps == 0) if np.isfinite(snaps) else (p not in in_stats)
            od = st in ("Out", "Doubtful")
            if p not in in_stats: d["hind"][p] = sh[p]
            if od: d["fri"][p] = sh[p]
            if od or (not isinstance(st, str) and no_snap and rs not in ("ACT", "INA")): d["frip"][p] = sh[p]
            if od or rs not in ("ACT", "INA"): d["frip_s"][p] = sh[p]
        team_lists[(s, t, w)] = d
out = {"self_counted_rows": {}}
for v in VERS:
    vals, selfc = [], 0
    for r in R[["season", "team", "week", "pid"]].itertuples(index=False):
        d = team_lists.get((r.season, r.team, r.week))
        if d is None:
            vals.append(0.0); continue
        dv = d[v]; tot = sum(dv.values())
        if r.pid in dv:
            tot -= dv[r.pid]; selfc += 1
        vals.append(tot)
    R[f"f_vt_{v}"] = 1 + np.array(vals)
    out["self_counted_rows"][v] = selfc        # rows where A2's team-level version would have counted the player himself
run.__globals__["R"] = R
out["active_rows"] = {f"{mk}:{v}": int(((R.mk == mk) & (R[f"f_vt_{v}"] > 1)).sum()) for mk in ("recyd", "rec") for v in VERS}
print(json.dumps(out), flush=True)
out["alone"] = []
for v in VERS:
    r = run(f"vacated targets ({v}), own share excluded", ["recyd", "rec"], f"f_vt_{v}"); out["alone"] += r
    for z in r:
        print(f"{'PASS' if z['passes'] else 'fail'}  {z['idea'][:48]:48} {z['market']:6} gain {z['gain_a']:+6.2f} / {z['gain_b']:+6.2f}  b {z['b_a']:+.3f} / {z['b_b']:+.3f}  n={z['n']}", flush=True)


def brier(x, cols, b):
    s = np.ones(len(x))
    for c, bb in zip(cols, b):
        v = x[c].values; s = s * np.where(np.isfinite(v) & (v > 0), v, 1.0) ** bb
    p = np.array([p_over(q, L, f) for q, L, f in zip(x.q, x.line.values, s)])
    return np.mean((p - (x.actual > x.line).values.astype(float)) ** 2)


def fit(x, cols):
    return minimize(lambda b: brier(x, cols, b), np.full(len(cols), 0.1), method="Nelder-Mead", options=dict(maxiter=1500, xatol=1e-3, fatol=1e-9)).x


out["joint"] = {}
for mk in ("recyd", "rec"):
    x = R[R.mk == mk]
    for v in VERS:
        cols = ["f_snap", f"f_vt_{v}"]; rep = {}
        for tr_s, te_s in (((2022, 2023), (2024, 2025)), ((2024, 2025), (2022, 2023))):
            tr, te = x[x.season.isin(tr_s)], x[x.season.isin(te_s)]
            b = fit(tr, cols); full = brier(te, cols, b)
            snap_only = brier(te, ["f_snap"], fit(tr, ["f_snap"]))
            rep[f"test{te_s[0]}-{te_s[1]}"] = dict(drop_one_gain_vacated=round(1e4 * (snap_only - full), 2), coefs=dict(zip(cols, np.round(b, 3).tolist())), n_test=int(len(te)))
        out["joint"][f"{mk}:{v}"] = rep
        print(mk, v, json.dumps(rep), flush=True)
json.dump(out, open("research/backtests/VA2_vacated_joint.json", "w"), indent=1, default=str)
print("saved research/backtests/VA2_vacated_joint.json")
