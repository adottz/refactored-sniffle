"""NBA batch 11: does vacated own-team usage (rotation teammates out) raise per-minute production beyond the live model?

Base = live mean WITHOUT extra.env (same as nba_tests10), plus the kept extra.rate features incl. vt_3pa for fg3.
Candidates (strictly pre-game; absences = box-score absences as in pickcheck/nba/check.py):
  V1 pts  ln(1 + vacated FGA / team FGA)   V1s same-position-group teammates only   V1x V1 x (own FGA share / league mean share)
  V3 reb  ln(1 + vacated REB / team REB)   V4 fg3 ln(1 + vacated 3PA / team 3PA)   V2 ast ln(1 + vacated AST / team AST)
Vacated = sum over teammates who are rotation (game.missing_value rule) and did not play of their pre-game per-game
average over their previous 10 games played (min 3). Team total = team's pre-game per-game average (rolling 10, min 3).
Run from repo root: python research/nba_tests11_vacated.py -> research/nba_results_vacated.json
"""
import sys, json
import numpy as np, pandas as pd
from scipy.optimize import minimize
from scipy.special import gammaln
sys.path.insert(0, ".")
from pickcheck.common import load_cal
from pickcheck.nba import data as D, props as PR, insights as IN, analytics as A, game as GM

K_TEAM, MIN_G, K_PTS = 5.0, 5, 60.0
cal = load_cal("nba_props")
MW = cal["matchup"]
KEEP = {k: v.get("keep", {}) for k, v in cal["extra"]["rate"].items()}

seasons = list(range(2022, D.season_label()))
d = D.player_box(seasons)
F, _, _, _ = PR.build(d)

# ------------------------------------------------------------------ live multipliers, walk-forward
dv, _, _ = A.dvp_walk(d)
F = F.merge(dv.rename(columns={"team": "opp"}), on=["game_id", "opp", "pos"], how="left")
tb = D.team_box(seasons)
pc, _, _ = A.pace_walk(tb)
F = F.merge(pc[["game_id", "team", "pace_ratio"]], on=["game_id", "team"], how="left")
pw, _ = GM.player_walk(d)
mv, _, _ = GM.missing_value(pw)
F["opp_missing"] = F.set_index(["game_id", "opp"]).index.map(mv).fillna(0.0).values
for c in ["field_goals_attempted"]:
    d[c] = pd.to_numeric(d[c], errors="coerce").fillna(0.0)
    F[c] = pd.to_numeric(F[c], errors="coerce").fillna(0.0)
F = F.sort_values(["pid", "date"]).reset_index(drop=True)
gv = F.groupby("pid")
roll = lambda col, n, mp: gv[col].transform(lambda s: s.shift().rolling(n, min_periods=mp).sum())
F["vt_fga"] = (roll("field_goals_attempted", 5, 5) / roll("min", 5, 5)) / (roll("field_goals_attempted", 25, 10) / roll("min", 25, 10))
F["l5_ast"] = roll("ast", 5, 5) / roll("min", 5, 5)


F["vt_3pa"] = (roll("three_point_field_goals_attempted", 5, 5) / roll("min", 5, 5)) / (roll("three_point_field_goals_attempted", 25, 10) / roll("min", 25, 10))

# ------------------------------------------------------------------ vacated-production features
COLS = {"fga": "field_goals_attempted", "reb": "rebounds", "tpa": "three_point_field_goals_attempted", "ast": "assists"}
pw = pw.sort_values(["pid", "date", "game_id"]).reset_index(drop=True)
for k, c in COLS.items():
    pw["_" + k] = pd.to_numeric(pw[c], errors="coerce").fillna(0.0)
    # per-player pre-game mean over previous 10 games PLAYED (min 3): inclusive rolling on played rows, ffill, shift one row
    pl = pw[pw.played]
    rm = pl.groupby("pid")["_" + k].transform(lambda s: s.rolling(10, min_periods=3).mean())
    full = rm.reindex(pw.index)
    pw["pre_" + k] = full.groupby(pw.pid).ffill().groupby(pw.pid).shift(1)
# team pre-game per-game totals (rolling 10 previous team games, min 3)
tg = pw[pw.played].groupby(["game_id", "team", "date"])[["_" + k for k in COLS]].sum().reset_index().sort_values(["team", "date", "game_id"])
for k in COLS:
    tg["T_" + k] = tg.groupby("team")["_" + k].transform(lambda s: s.shift().rolling(10, min_periods=3).mean())
TT = tg[["game_id", "team"] + ["T_" + k for k in COLS]]
# vacated: rotation teammates (game.missing_value rule) who did not play
rot = pw[(pw.avg_min >= GM.P["rot_min"]) & (pw.last_team == pw.team) & ((pw.date - pw.last_date).dt.days <= 21) & (~pw.played)]
vac = rot.groupby(["game_id", "team"])[["pre_" + k for k in COLS]].sum(min_count=1).rename(columns=lambda c: "vac_" + c[4:])
vacp = rot.groupby(["game_id", "team", "pos"])[["pre_" + k for k in COLS]].sum(min_count=1).rename(columns=lambda c: "vacp_" + c[4:])
own = pw[pw.played][["game_id", "pid", "pre_fga"]].rename(columns={"pre_fga": "own_fga"})
F = F.merge(TT, on=["game_id", "team"], how="left").merge(vac.reset_index(), on=["game_id", "team"], how="left") \
     .merge(vacp.reset_index(), on=["game_id", "team", "pos"], how="left").merge(own, on=["game_id", "pid"], how="left")
for k in COLS:
    F["vac_" + k] = F["vac_" + k].fillna(0.0); F["vacp_" + k] = F["vacp_" + k].fillna(0.0)
ok = lambda k: F["T_" + k].notna() & (F["T_" + k] > 0)
F["V1"] = np.where(ok("fga"), np.log1p(F.vac_fga / F.T_fga), 0.0)
F["V1s"] = np.where(ok("fga"), np.log1p(F.vacp_fga / F.T_fga), 0.0)
share = F.own_fga / F.T_fga
F["V1x"] = F.V1 * (share / share[(F["min"] >= 15)].mean()).fillna(1.0)   # scale constant only rescales the strength
F["V3"] = np.where(ok("reb"), np.log1p(F.vac_reb / F.T_reb), 0.0)
F["V3s"] = np.where(ok("reb"), np.log1p(F.vacp_reb / F.T_reb), 0.0)
F["V4"] = np.where(ok("tpa"), np.log1p(F.vac_tpa / F.T_tpa), 0.0)
F["V4s"] = np.where(ok("tpa"), np.log1p(F.vacp_tpa / F.T_tpa), 0.0)
F["V2"] = np.where(ok("ast"), np.log1p(F.vac_ast / F.T_ast), 0.0)
F["V2s"] = np.where(ok("ast"), np.log1p(F.vacp_ast / F.T_ast), 0.0)


# ------------------------------------------------------------------ leakage spot-check (brute force, from raw box rows)
def brute(game_id, team, k="field_goals_attempted"):
    raw = pw[pw.played]
    walk = pw[(pw.game_id == game_id) & (pw.team == team)]
    date = walk.date.iloc[0]; tot = 0.0
    for r in walk.itertuples():
        if r.played or not (r.avg_min >= GM.P["rot_min"] and r.last_team == team and (r.date - r.last_date).days <= 21):
            continue
        h = raw[(raw.pid == r.pid) & ((raw.date < date) | ((raw.date == date) & (raw.game_id < game_id)))].tail(10)
        if len(h) >= 3:
            tot += pd.to_numeric(h[k], errors="coerce").fillna(0).mean()
    return tot


chk = F[(F.season == 2026) & (F.vac_fga > 0)].sample(25, random_state=1)
diffs = [abs(brute(r.game_id, r.team) - r.vac_fga) for r in chk.itertuples()]
LEAK = {"brute_force_vac_fga_max_abs_diff_25_games": float(max(diffs)), "vacated_players_all_not_played": bool((~rot.played).all())}
print("leak check:", LEAK)


# ------------------------------------------------------------------ scoring harness (as in nba_tests10)
def live_mult(x, stat):
    w = MW.get(stat, {})
    m = x["dvp_" + stat].fillna(1.0) ** w.get("dvp", 0.0) * x.pace_ratio.fillna(1.0) ** w.get("pace", 0.0)
    vals = {"l5": x.l5_ast / x.rate_ast if stat == "ast" else None, "opp_missing": np.exp(x.opp_missing), "vt_fga": x.vt_fga, "vt_3pa": x.vt_3pa}
    for f_, b_ in KEEP.get(stat, {}).items():
        v = vals.get(f_)
        if v is None:
            continue
        v = pd.to_numeric(v, errors="coerce")
        v = v.where(np.isfinite(v) & (v > 0), 1.0)
        m = m * v ** b_
    return m.values


def nb(y, m, r):
    return gammaln(y + r) - gammaln(r) - gammaln(y + 1) + r * np.log(r / (r + m)) + y * np.log(m / (r + m))


G = {}
for s in (2025, 2026):
    gg = PR.rates(F.copy(), PR.priors(F, [s - 2, s - 1]))
    G[s] = gg[(gg.season == s) & (gg.n_prev >= 5) & (gg.min_proj >= 15) & (gg["min"] >= 10)].copy()
LM = {s: {st: live_mult(G[s], st) for st in ("pts", "reb", "ast", "fg3")} for s in G}


def mean_ll(s, stat, cols, v):
    x = G[s]
    X = np.column_stack([x[c].fillna(0).values for c in cols]) if cols else np.zeros((len(x), 0))
    base = x["rate_" + stat].values * x["min"].values * x["f_" + stat].values * LM[s][stat]
    m = np.clip(base * np.exp(X @ v[:-1]), 1e-3, None)
    return np.mean(nb(x[stat].values, m, np.exp(v[-1])))


def fit(ss, stat, cols):
    v0 = np.zeros(len(cols) + 1); v0[-1] = 1.0
    f = lambda v: -np.mean([mean_ll(s, stat, cols, v) for s in ss])
    return minimize(f, v0, method="L-BFGS-B").x


def oos(stat, cols, ref=None):
    ref = ref or []
    gains, bs = [], []
    for a, b in ((2025, 2026), (2026, 2025)):
        v1 = fit([a], stat, ref + cols); v0 = fit([a], stat, ref)
        gains.append(round(1e4 * (mean_ll(b, stat, ref + cols, v1) - mean_ll(b, stat, ref, v0)), 2))
        bs.append([round(float(t), 4) for t in v1[len(ref):len(ref) + len(cols)]])
    return gains, bs


res = {"rows": {s: int(len(G[s])) for s in G}, "env_in_base": False, "leak": LEAK, "tests": [], "joint": []}
cov = lambda c: float(np.mean([(G[s][c].fillna(0) != 0).mean() for s in G]))
CANDS = [("V1", "pts", "V1"), ("V1s", "pts", "V1s"), ("V1x", "pts", "V1x"), ("V3", "reb", "V3"), ("V3s", "reb", "V3s"),
         ("V4", "fg3", "V4"), ("V4s", "fg3", "V4s"), ("V2", "ast", "V2"), ("V2s", "ast", "V2s")]
print(f"{'cand':5}{'stat':5}{'25->26':>9}{'26->25':>9}  strengths  coverage")
for name, stat, col in CANDS:
    g, b = oos(stat, [col])
    p = min(g) >= 1.0 and np.sign(b[0][0]) == np.sign(b[1][0])
    bb = float(fit([2025, 2026], stat, [col])[0])
    res["tests"].append(dict(cand=name, stat=stat, gain=g, strength=[b[0][0], b[1][0]], strength_both=round(bb, 4), coverage=round(cov(col), 3), passed=bool(p)))
    print(f"{name:5}{stat:5}{g[0]:9.2f}{g[1]:9.2f}  {b[0][0]:.3f}/{b[1][0]:.3f}  {cov(col):.3f}  {'PASS' if p else 'fail'}  both={bb:.3f}")
for stat in ("pts", "reb", "fg3", "ast"):
    ps = [t["cand"] for t in res["tests"] if t["stat"] == stat and t["passed"]]
    if len(ps) > 1:
        gj, bj = oos(stat, ps)
        do = {c: oos(stat, [c], ref=[o for o in ps if o != c])[0] for c in ps}
        res["joint"].append(dict(stat=stat, cols=ps, gain=gj, strengths=bj, drop_one=do))
        print("joint", stat, ps, gj, bj, "drop-one gains", do)
json.dump(res, open("research/nba_results_vacated.json", "w"), indent=1)
print("saved")
