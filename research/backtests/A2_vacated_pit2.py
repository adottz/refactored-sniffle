"""A2 (Q11, point-in-time), follow-up to A2_vacated_pit.py. Round 1's "vacated" = a regular with no row in that week's player
stats. That mixes (a) regulars who really didn't play (knowable by kickoff: injury report, reserve lists, inactives) with
(b) regulars who PLAYED but recorded no stat (no target, no carry), which is outcome information: his share went to teammates.
Here each vacated regular is classified with PFR snap counts and the weekly roster status, and the feature is rebuilt in
versions that use only what was knowable at a given time.

Versions (same regulars: 12%+ target share / 20%+ carry share so far, 2+ games):
  hindsight   no stats row this week (round 1)
  no_snaps    no offensive snap this week (removes the "played but no stat" leak; knowable at inactives, 90 min before)
  friday_plus Out/Doubtful on the final report, or not on the report AND on a reserve list / off the team that week
              (weekly roster status not ACT/INA), i.e. knowable on Friday
Classification of hindsight-vacated regulars: played_no_stat (had offensive snaps) / report status / roster status.
Harness: research/nfl_tests.py run() (fit 2022-23 -> test 2024-25 and the reverse; Brier at the stand-in line x 10,000).
Needs research/data_cache/A2_rosters_weekly/rosters_weekly_2022_2025.parquet (nflreadpy load_rosters_weekly).
Run from the repo root: python research/backtests/A2_vacated_pit2.py -> research/backtests/A2_vacated_pit2.json"""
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
pl = pd.read_parquet(f"{DN}/players.parquet", columns=["gsis_id", "pfr_id"]).dropna().drop_duplicates("pfr_id")
sn = pd.concat([pd.read_parquet(f"{DN}/snap_counts_{y}.parquet", columns=["season", "week", "game_type", "pfr_player_id", "offense_snaps"]) for y in range(2021, 2026)])
sn = sn[sn.game_type == "REG"].merge(pl, left_on="pfr_player_id", right_on="pfr_id")
SNAP = sn.groupby(["season", "week", "gsis_id"]).offense_snaps.max().to_dict()
HAS_PFR = set(pl.gsis_id)
ro = pd.read_parquet("research/data_cache/A2_rosters_weekly/rosters_weekly_2022_2025.parquet")
ro = ro[ro.game_type == "REG"]
RST = ro.drop_duplicates(["season", "week", "gsis_id"]).set_index(["season", "week", "gsis_id"]).status.to_dict()
rows, audit = [], []
for (s, t), grp in W[W.season >= 2022].groupby(["season", "team"]):
    for w in sorted(grp.week.unique())[1:]:
        before = grp[grp.week < w]
        cnt = before.groupby("player_id").size()
        in_stats = set(grp[grp.week == w].player_id)
        rec = dict(season=s, team=t, week=w)
        for col, thr, key in (("tgt_sh", 0.12, "vt"), ("car_sh", 0.20, "vc")):
            sh = before.groupby("player_id")[col].mean()
            regs = [p for p in sh[(sh >= thr) & (cnt.reindex(sh.index) >= 2)].index]
            hind = nos = fri = 0.0
            for p in regs:
                st = ST.get((s, w, p)); rs = RST.get((s, w, p), "not on roster")
                snaps = SNAP.get((s, w, p), 0.0) if p in HAS_PFR else np.nan
                no_snap = (snaps == 0) if np.isfinite(snaps) else (p not in in_stats)
                if p not in in_stats:
                    hind += sh[p]
                    cls = "played_no_stat" if (np.isfinite(snaps) and snaps > 0) else (st if isinstance(st, str) else f"not listed, roster {rs}")
                    audit.append(dict(kind=key, cls=cls))
                if no_snap:
                    nos += sh[p]
                if st in ("Out", "Doubtful") or (not isinstance(st, str) and no_snap and rs not in ("ACT", "INA")):
                    fri += sh[p]
            rec[f"{key}_hind"], rec[f"{key}_nos"], rec[f"{key}_frip"] = hind, nos, fri
        rows.append(rec)
V = pd.DataFrame(rows); A = pd.DataFrame(audit)
out = {"hindsight_vacated_regulars_2022_2025": {{"vt": "targets", "vc": "carries"}[k]: {kk: int(v) for kk, v in g.cls.value_counts().items()} for k, g in A.groupby("kind")}}
print(json.dumps(out, indent=1), flush=True)
R = R.merge(V, on=["season", "team", "week"], how="left")
for key in ("vt", "vc"):
    for ver in ("hind", "nos", "frip"):
        R[f"f_{key}_{ver}"] = 1 + R[f"{key}_{ver}"].fillna(0)
run.__globals__["R"] = R
out["alone"], out["active_rows"] = [], {}
for key, mks, label in (("vt", ["recyd", "rec"], "vacated targets"), ("vc", ["rushyd"], "vacated carries")):
    for ver, vl in (("hind", "hindsight (no stats row)"), ("nos", "no offensive snap (inactives time)"), ("frip", "Friday: Out/Doubtful + reserve/off roster")):
        col = f"f_{key}_{ver}"
        r = run(f"{label}: {vl}", mks, col); out["alone"] += r
        for mk in mks:
            out["active_rows"][f"{mk}:{col}"] = int(((R.mk == mk) & (R[col] > 1)).sum())
        for z in r:
            print(f"{'PASS' if z['passes'] else 'fail'}  {z['idea'][:66]:66} {z['market']:7} gain {z['gain_a']:+6.2f} / {z['gain_b']:+6.2f}  b {z['b_a']:+.3f} / {z['b_b']:+.3f}", flush=True)
print(json.dumps(out["active_rows"]), flush=True)
json.dump(out, open("research/backtests/A2_vacated_pit2.json", "w"), indent=1, default=str)
print("saved research/backtests/A2_vacated_pit2.json")
