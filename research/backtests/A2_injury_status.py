"""A2 (data sources / Q11 injury timing): what does the nflverse injury file (final Friday-type report, one row per player-week)
say about who actually plays? Played = any snap (offense, defense or special teams) in the PFR snap counts for that game.
Also: for skill players who were Questionable and played, offensive snap share vs his own earlier average this season.
Run from the repo root: python research/backtests/A2_injury_status.py  -> research/backtests/A2_injury_status.json"""
import json
import numpy as np, pandas as pd
DN = "data/nfl"
YEARS = range(2021, 2027)
inj = pd.concat([pd.read_parquet(f"{DN}/injuries_{y}.parquet", columns=["season", "game_type", "team", "week", "gsis_id", "position", "report_status", "practice_status"]) for y in YEARS])
inj = inj[inj.game_type == "REG"]
pl = pd.read_parquet(f"{DN}/players.parquet", columns=["gsis_id", "pfr_id"]).dropna().drop_duplicates("pfr_id")
sn = pd.concat([pd.read_parquet(f"{DN}/snap_counts_{y}.parquet") for y in YEARS])
sn = sn[sn.game_type == "REG"].merge(pl, left_on="pfr_player_id", right_on="pfr_id", how="inner")
sn["any_snap"] = (sn[["offense_snaps", "defense_snaps", "st_snaps"]].fillna(0).sum(axis=1) > 0)
played = sn.groupby(["gsis_id", "season", "week"]).agg(any_snap=("any_snap", "max"), off_pct=("offense_pct", "max")).reset_index()
# weeks the team actually played (bye weeks have no snaps; drop injury rows for weeks with no team game in the snap file)
team_weeks = sn[["season", "week", "team"]].drop_duplicates()
inj = inj.merge(team_weeks, on=["season", "week", "team"], how="inner")
x = inj.merge(played, on=["gsis_id", "season", "week"], how="left")
x["played"] = x.any_snap.fillna(False).astype(bool)
x["practice"] = x.practice_status.fillna("none").str.strip().replace({"": "none", "Did Not Participate In Practice": "DNP", "Limited Participation in Practice": "Limited", "Full Participation in Practice": "Full"})
x["status"] = x.report_status.fillna("no status")
# the current season is partial; also report the last completed week coverage
out = {"rows": int(len(x)), "seasons": [int(s) for s in sorted(x.season.unique())],
       "note": "practice = the LAST practice status in the file (the file keeps one row per player-week, not Wed/Thu/Fri separately)"}
def tab(df):
    t = df.groupby(["status", "practice"]).played.agg(["mean", "size"]).reset_index()
    return [dict(status=r.status, practice=r.practice, play_rate=round(float(r["mean"]), 3), n=int(r["size"])) for _, r in t.iterrows() if r["size"] >= 20]
out["all_positions"] = tab(x)
skill = x[x.position.isin(["QB", "RB", "WR", "TE", "FB"])]
out["skill_positions"] = tab(skill)
out["questionable_by_season_skill"] = {int(s): dict(play_rate=round(float(g.played.mean()), 3), n=int(len(g))) for s, g in skill[skill.status == "Questionable"].groupby("season")}
out["questionable_by_position"] = {p: dict(play_rate=round(float(g.played.mean()), 3), n=int(len(g))) for p, g in x[x.status == "Questionable"].groupby("position") if len(g) >= 50}
# team tendencies: share of Questionable players who played, per team (all seasons pooled), and year-to-year stability
q = x[x.status == "Questionable"]
tt = q.groupby(["team", "season"]).played.mean().unstack()
out["team_q_play_rate_range"] = dict(min=round(float(q.groupby("team").played.mean().min()), 3), max=round(float(q.groupby("team").played.mean().max()), 3))
yy = []
for s in range(2022, 2026):
    if s in tt.columns and s - 1 in tt.columns:
        yy.append(round(float(tt[[s - 1, s]].dropna().corr().iloc[0, 1]), 3))
out["team_q_play_rate_year_to_year_corr"] = yy
# Questionable skill players who played: snap share vs their own earlier average this season (role cut?)
sn2 = sn[sn.position.isin(["QB", "RB", "WR", "TE"])].sort_values(["season", "week"])
sn2 = sn2.groupby(["gsis_id", "season", "week"]).offense_pct.max().reset_index().sort_values(["season", "week"])
sn2["pre"] = sn2.groupby(["gsis_id", "season"]).offense_pct.transform(lambda s: s.shift().expanding(min_periods=2).mean())
qs = skill[(skill.status == "Questionable") & skill.played].merge(sn2[["gsis_id", "season", "week", "pre"]], on=["gsis_id", "season", "week"], how="inner")
qs = qs[qs.pre >= 0.4]
out["questionable_played_snap_ratio"] = {pr: dict(median_ratio=round(float((g.off_pct / g.pre).median()), 3), mean_ratio=round(float((g.off_pct / g.pre).mean()), 3), n=int(len(g)))
                                         for pr, g in qs.groupby("practice")}
nq = skill[(skill.status == "no status") & skill.played].merge(sn2[["gsis_id", "season", "week", "pre"]], on=["gsis_id", "season", "week"], how="inner")
nq = nq[nq.pre >= 0.4]
out["listed_no_status_played_snap_ratio"] = dict(median_ratio=round(float((nq.off_pct / nq.pre).median()), 3), n=int(len(nq)))
json.dump(out, open("research/backtests/A2_injury_status.json", "w"), indent=1)
print(json.dumps(out, indent=1))
