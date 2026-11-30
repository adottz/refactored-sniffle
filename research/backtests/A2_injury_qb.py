"""A2 (Q11) follow-up to A2_injury_status.py: is "Questionable QBs played only 36%" about injured starters, or about backups
(who rarely take a snap even when healthy)? Splits Questionable QBs by role going in: starter = averaged 50%+ of offensive
snaps in his earlier games this season (2+ games), backup = everyone else. Played = any offensive snap (PFR snap counts).
Regular season 2021-2026, bye weeks dropped. Same split for RB/WR/TE regulars (40%+ snaps so far) as a check.
Run from the repo root: python research/backtests/A2_injury_qb.py -> research/backtests/A2_injury_qb.json"""
import json
import pandas as pd
DN = "data/nfl"
YEARS = range(2021, 2027)
inj = pd.concat([pd.read_parquet(f"{DN}/injuries_{y}.parquet", columns=["season", "game_type", "team", "week", "gsis_id", "position", "report_status"]) for y in YEARS])
inj = inj[(inj.game_type == "REG") & (inj.report_status == "Questionable")].drop_duplicates(["season", "week", "gsis_id"])
pl = pd.read_parquet(f"{DN}/players.parquet", columns=["gsis_id", "pfr_id"]).dropna().drop_duplicates("pfr_id")
sn = pd.concat([pd.read_parquet(f"{DN}/snap_counts_{y}.parquet", columns=["season", "game_type", "week", "team", "pfr_player_id", "offense_snaps", "offense_pct"]) for y in YEARS])
sn = sn[sn.game_type == "REG"].merge(pl, left_on="pfr_player_id", right_on="pfr_id", how="inner")
team_weeks = sn[["season", "week", "team"]].drop_duplicates()
inj = inj.merge(team_weeks, on=["season", "week", "team"], how="inner")
g = sn.groupby(["gsis_id", "season", "week"]).agg(off=("offense_snaps", "max"), pct=("offense_pct", "max")).reset_index()
rows = []
for r in inj.itertuples():
    prev = g[(g.gsis_id == r.gsis_id) & (g.season == r.season) & (g.week < r.week)]
    now = g[(g.gsis_id == r.gsis_id) & (g.season == r.season) & (g.week == r.week)]
    played = bool(len(now) and now.off.iloc[0] > 0)
    avg = float(prev.pct.mean()) if len(prev) >= 2 else float("nan")
    rows.append(dict(season=r.season, position=r.position, avg_pct=avg, played=played))
X = pd.DataFrame(rows)
out = {}
for pos, thr in (("QB", 0.5), ("RB", 0.4), ("WR", 0.4), ("TE", 0.4)):
    d = X[X.position == pos]
    st, bk, unk = d[d.avg_pct >= thr], d[d.avg_pct < thr], d[d.avg_pct.isna()]
    out[pos] = {"threshold": thr,
                "regular": {"play_rate": round(float(st.played.mean()), 3) if len(st) else None, "n": int(len(st))},
                "below_threshold": {"play_rate": round(float(bk.played.mean()), 3) if len(bk) else None, "n": int(len(bk))},
                "under_2_games": {"play_rate": round(float(unk.played.mean()), 3) if len(unk) else None, "n": int(len(unk))},
                "regular_by_season": {int(s): {"play_rate": round(float(v.played.mean()), 3), "n": int(len(v))} for s, v in st.groupby("season")}}
print(json.dumps(out, indent=1))
json.dump(out, open("research/backtests/A2_injury_qb.json", "w"), indent=1)
