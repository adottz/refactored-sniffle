"""A2 (Q11, point-in-time): the live vacated-targets / vacated-carries features count regulars listed Out or Doubtful on the final
injury report (pickcheck/nfl/extra.py), but the backtest that validated them (research/nfl_tests.py) counted regulars who
"did not play this week" (no row in that week's player stats), which is hindsight: it also knows about Questionable players who
sat, late scratches, and anything else. How much of the backtest's vacated volume was knowable on Friday, and does the feature
still pass when built only from what was knowable?

Three versions (same regulars: 12%+ target share / 20%+ carry share so far, 2+ games):
  hindsight  regulars with no stats row this week (the round 1 definition, = f_vac / f_vac_car)
  friday     regulars listed Out or Doubtful on the final report (the live definition)
  inactives  friday + Questionable regulars who then did not play (known about 90 minutes before kickoff)
Harness: research/nfl_tests.py run() (fit 2022-23 -> test 2024-25 and the reverse; Brier at the stand-in line x 10,000).
Run from the repo root: python research/backtests/A2_vacated_pit.py -> research/backtests/A2_vacated_pit.json"""
import json, runpy, sys
import numpy as np, pandas as pd
sys.path.insert(0, ".")
ns = runpy.run_path("research/nfl_tests.py", run_name="features_only")
R, run = ns["R"], ns["run"]
DN = "data/nfl"
W = pd.concat([pd.read_parquet(f"{DN}/stats_player_week_{y}.parquet", columns=["player_id", "season", "week", "season_type", "team", "targets", "carries"]) for y in range(2021, 2026)])
W = W[W.season_type == "REG"].sort_values(["season", "week"]).reset_index(drop=True)
W["tgt_sh"] = W.targets / W.groupby(["team", "season", "week"]).targets.transform("sum").replace(0, np.nan)
W["car_sh"] = W.carries / W.groupby(["team", "season", "week"]).carries.transform("sum").replace(0, np.nan)
inj = pd.concat([pd.read_parquet(f"{DN}/injuries_{y}.parquet", columns=["season", "game_type", "team", "week", "gsis_id", "report_status"]) for y in range(2021, 2026)])
inj = inj[inj.game_type == "REG"].drop_duplicates(["season", "week", "gsis_id"])
ST = inj.set_index(["season", "week", "gsis_id"]).report_status.to_dict()
rows, audit = [], []
for (s, t), grp in W.groupby(["season", "team"]):
    for w in sorted(grp.week.unique())[1:]:
        before = grp[grp.week < w]
        cnt = before.groupby("player_id").size()
        played = set(grp[grp.week == w].player_id)
        rec = dict(season=s, team=t, week=w)
        for col, thr, key in (("tgt_sh", 0.12, "vt"), ("car_sh", 0.20, "vc")):
            sh = before.groupby("player_id")[col].mean()
            regs = [p for p in sh[(sh >= thr) & (cnt.reindex(sh.index) >= 2)].index]
            h = f = i = 0.0
            for p in regs:
                st = ST.get((s, w, p))
                out = p not in played
                if out:
                    h += sh[p]
                    audit.append(dict(kind=key, season=s, status=st if isinstance(st, str) else "not listed"))
                if st in ("Out", "Doubtful"):
                    f += sh[p]
                if st in ("Out", "Doubtful") or (st == "Questionable" and out):
                    i += sh[p]
            rec[f"{key}_hind"], rec[f"{key}_fri"], rec[f"{key}_ina"] = h, f, i
        rows.append(rec)
V = pd.DataFrame(rows)
A = pd.DataFrame(audit)
out = {"vacated_regulars_by_report_status": {}}
for k, g in A[A.season >= 2022].groupby("kind"):
    out["vacated_regulars_by_report_status"][{"vt": "targets", "vc": "carries"}[k]] = {kk: int(v) for kk, v in g.status.value_counts().items()}
# Out/Doubtful regulars who DID play (live counts them as vacated; hindsight doesn't)
R = R.merge(V, on=["season", "team", "week"], how="left")
for key, mks in (("vt", ["recyd", "rec"]), ("vc", ["rushyd"])):
    for ver in ("hind", "fri", "ina"):
        R[f"f_{key}_{ver}"] = 1 + R[f"{key}_{ver}"].fillna(0)
run.__globals__["R"] = R
out["alone"] = []
out["active_rows"] = {}
for key, mks, label in (("vt", ["recyd", "rec"], "vacated targets"), ("vc", ["rushyd"], "vacated carries")):
    for ver, vl in (("hind", "hindsight (did not play)"), ("fri", "Friday report (Out/Doubtful)"), ("ina", "inactives (Out/Doubtful + Questionable who sat)")):
        col = f"f_{key}_{ver}"
        # the harness drops rows where the feature is missing or <= 0; all rows have a value (1 = nothing vacated)
        r = run(f"{label}: {vl}", mks, col)
        out["alone"] += r
        for mk in mks:
            out["active_rows"][f"{mk}:{col}"] = int(((R.mk == mk) & (R[col] > 1)).sum())
        for z in r:
            print(f"{'PASS' if z['passes'] else 'fail'}  {z['idea'][:62]:62} {z['market']:7} gain {z['gain_a']:+6.2f} / {z['gain_b']:+6.2f}  b {z['b_a']:+.3f} / {z['b_b']:+.3f}", flush=True)
print(json.dumps(out["vacated_regulars_by_report_status"]), json.dumps(out["active_rows"]), flush=True)
json.dump(out, open("research/backtests/A2_vacated_pit.json", "w"), indent=1, default=str)
print("saved research/backtests/A2_vacated_pit.json")
