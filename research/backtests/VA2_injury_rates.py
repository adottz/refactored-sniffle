"""VA2 (independent verifier of A2 F5): recompute "what Questionable means" without A2's code.
Differences from A2_injury_status.py / A2_injury_qb.py, to test robustness:
  - the team's game weeks come from the schedule (games.csv, REG, game played), not from the snap file;
  - played = any offensive snap in PFR snap counts (A2 used any snap incl. special teams for the main table and offense only
    for the QB split); an alternative "played" = a row in nflverse weekly player stats (any recorded stat) is also shown;
  - starter for QBs = 50%+ of offensive snaps on average in his earlier games this season (2+ games), as A2.
Outputs: Questionable play rate for QB/RB/WR/TE by season and by last practice status; QB by role; RB/WR/TE regulars
(40%+ snaps so far); snap share when a Questionable regular plays vs his own average so far (median ratio).
Run from the repo root: python research/backtests/VA2_injury_rates.py -> research/backtests/VA2_injury_rates.json"""
import json
import numpy as np, pandas as pd
DN = "data/nfl"; YEARS = range(2021, 2027)
inj = pd.concat([pd.read_parquet(f"{DN}/injuries_{y}.parquet", columns=["season", "game_type", "team", "week", "gsis_id", "position", "report_status", "practice_status"]) for y in YEARS])
inj = inj[(inj.game_type == "REG") & inj.position.isin(["QB", "RB", "WR", "TE"])].drop_duplicates(["season", "week", "gsis_id"])
G = pd.read_csv(f"{DN}/games.csv", usecols=["season", "week", "game_type", "home_team", "away_team", "home_score"])
G = G[(G.game_type == "REG") & G.home_score.notna() & G.season.isin(list(YEARS))]
tw = pd.concat([G[["season", "week", "home_team"]].set_axis(["season", "week", "team"], axis=1), G[["season", "week", "away_team"]].set_axis(["season", "week", "team"], axis=1)]).drop_duplicates()
inj = inj.merge(tw, on=["season", "week", "team"], how="inner")
pl = pd.read_parquet(f"{DN}/players.parquet", columns=["gsis_id", "pfr_id"]).dropna().drop_duplicates("pfr_id")
sn = pd.concat([pd.read_parquet(f"{DN}/snap_counts_{y}.parquet", columns=["season", "week", "game_type", "pfr_player_id", "offense_snaps", "offense_pct"]) for y in YEARS])
sn = sn[sn.game_type == "REG"].merge(pl, left_on="pfr_player_id", right_on="pfr_id")
S = sn.groupby(["gsis_id", "season", "week"]).agg(off=("offense_snaps", "max"), pct=("offense_pct", "max")).reset_index().sort_values(["season", "week"])
S["pre"] = S.groupby(["gsis_id", "season"]).pct.transform(lambda s: s.shift().expanding(min_periods=2).mean())
# earlier-games average also needs weeks where he did NOT appear in the snap file to be skipped, which is what this does
W = pd.concat([pd.read_parquet(f"{DN}/stats_player_week_{y}.parquet", columns=["player_id", "season", "week", "season_type"]) for y in YEARS])
W = W[W.season_type == "REG"].drop_duplicates(["player_id", "season", "week"]).rename(columns={"player_id": "gsis_id"}).assign(stat_row=True).drop(columns="season_type")
x = inj.merge(S[["gsis_id", "season", "week", "off", "pct"]], on=["gsis_id", "season", "week"], how="left").merge(W, on=["gsis_id", "season", "week"], how="left")
# pre-game average: last available S row strictly before this week, same season
Sp = S[["gsis_id", "season", "week", "pct"]].copy()
pre = []
for r in x[["gsis_id", "season", "week"]].itertuples(index=False):
    h = Sp[(Sp.gsis_id == r.gsis_id) & (Sp.season == r.season) & (Sp.week < r.week)]
    pre.append(h.pct.mean() if len(h) >= 2 else np.nan)
x["pre_avg"] = pre
x["played_off"] = x.off.fillna(0) > 0
x["played_stat"] = x.stat_row.fillna(False).astype(bool)
x["practice"] = x.practice_status.fillna("none").replace({"Did Not Participate In Practice": "DNP", "Limited Participation in Practice": "Limited", "Full Participation in Practice": "Full"})
q = x[x.report_status == "Questionable"]
out = {"rows_questionable": int(len(q))}
out["by_season"] = {int(s): dict(play_off=round(float(g.played_off.mean()), 3), play_stat=round(float(g.played_stat.mean()), 3), n=int(len(g))) for s, g in q.groupby("season")}
out["pooled"] = dict(play_off=round(float(q.played_off.mean()), 3), n=int(len(q)))
out["by_practice"] = {k: dict(play_off=round(float(g.played_off.mean()), 3), n=int(len(g))) for k, g in q.groupby("practice") if len(g) >= 20}
out["by_position"] = {k: dict(play_off=round(float(g.played_off.mean()), 3), n=int(len(g))) for k, g in q.groupby("position")}
qb = q[q.position == "QB"]
out["qb_by_role"] = {"starter_50pct": dict(play_off=round(float(qb[qb.pre_avg >= 0.5].played_off.mean()), 3), n=int((qb.pre_avg >= 0.5).sum())),
                     "below_50pct": dict(play_off=round(float(qb[qb.pre_avg < 0.5].played_off.mean()), 3), n=int((qb.pre_avg < 0.5).sum())),
                     "under_2_games": dict(play_off=round(float(qb[qb.pre_avg.isna()].played_off.mean()), 3), n=int(qb.pre_avg.isna().sum()))}
out["qb_starter_by_season"] = {int(s): dict(play_off=round(float(g.played_off.mean()), 3), n=int(len(g))) for s, g in qb[qb.pre_avg >= 0.5].groupby("season")}
for p in ("RB", "WR", "TE"):
    d = q[q.position == p]
    out[f"{p}_regular_40pct"] = dict(play_off=round(float(d[d.pre_avg >= 0.4].played_off.mean()), 3), n=int((d.pre_avg >= 0.4).sum()))
reg = q[(q.position != "QB") & (q.pre_avg >= 0.4) & q.played_off]
out["regular_played_snap_ratio"] = {k: dict(median=round(float((g.pct / g.pre_avg).median()), 3), mean=round(float((g.pct / g.pre_avg).mean()), 3), n=int(len(g)))
                                    for k, g in reg.groupby("practice") if len(g) >= 20}
json.dump(out, open("research/backtests/VA2_injury_rates.json", "w"), indent=1)
print(json.dumps(out, indent=1))
