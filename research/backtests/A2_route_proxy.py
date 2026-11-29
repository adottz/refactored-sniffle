"""A2 (data sources / Q3): route participation has no free 2026 source (participation arrives after the season). How much is lost
by using snap share instead? From the 2022-2025 participation files: a player's "dropback participation" = share of his team's
dropbacks with him on the field (close to route participation for WRs; TEs and RBs also block on some). Compare it with his PFR
offensive snap share, per game and season-to-date (earlier weeks only), by position; and check which one better predicts next-week
targets (season-to-date share x next game's team dropbacks is not used: we compare correlations with next-game target share).
Run from the repo root: python research/backtests/A2_route_proxy.py -> research/backtests/A2_route_proxy.json"""
import json
import numpy as np, pandas as pd
DN = "data/nfl"
rows = []
for y in range(2022, 2026):
    p = pd.read_parquet(f"{DN}/pbp_participation_{y}.parquet", columns=["nflverse_game_id", "play_id", "possession_team", "offense_players"])
    b = pd.read_parquet(f"{DN}/pbp_{y}.parquet", columns=["game_id", "play_id", "season", "week", "season_type", "posteam", "qb_dropback", "receiver_player_id"])
    b = b[(b.season_type == "REG") & (b.qb_dropback == 1)]
    m = b.merge(p, left_on=["game_id", "play_id"], right_on=["nflverse_game_id", "play_id"], how="inner")
    m = m[m.offense_players.notna() & (m.offense_players != "")]
    team_db = m.groupby(["game_id", "posteam"]).size().rename("team_db")
    ex = m[["game_id", "season", "week", "posteam", "offense_players"]].assign(pid=m.offense_players.str.split(";")).explode("pid")
    on = ex.groupby(["game_id", "season", "week", "posteam", "pid"]).size().rename("db_on").reset_index()
    on = on.merge(team_db.reset_index(), on=["game_id", "posteam"])
    tg = m[m.receiver_player_id.notna()].groupby(["game_id", "receiver_player_id"]).size().rename("targets").reset_index().rename(columns={"receiver_player_id": "pid"})
    on = on.merge(tg, on=["game_id", "pid"], how="left").fillna({"targets": 0})
    rows.append(on)
D = pd.concat(rows)
D["db_part"] = D.db_on / D.team_db
D["tgt_sh"] = D.targets / D.groupby(["game_id", "posteam"]).targets.transform("sum").replace(0, np.nan)
pl = pd.read_parquet(f"{DN}/players.parquet", columns=["gsis_id", "pfr_id", "position"]).dropna(subset=["pfr_id"]).drop_duplicates("pfr_id")
sn = pd.concat([pd.read_parquet(f"{DN}/snap_counts_{y}.parquet", columns=["game_id", "season", "week", "game_type", "pfr_player_id", "offense_pct"]) for y in range(2022, 2026)])
sn = sn[sn.game_type == "REG"].merge(pl, left_on="pfr_player_id", right_on="pfr_id")
D = D.merge(sn[["game_id", "gsis_id", "offense_pct", "position"]].rename(columns={"gsis_id": "pid"}), on=["game_id", "pid"], how="inner")
D = D[D.position.isin(["WR", "TE", "RB"])].sort_values(["season", "week"]).reset_index(drop=True)
g = D.groupby(["pid", "season"])
for c in ("db_part", "offense_pct", "tgt_sh"):
    D[c + "_pre"] = g[c].transform(lambda s: s.shift().expanding(min_periods=3).mean())
# targets per dropback on field so far (a TPRR proxy) and targets per snap so far
D["tprr_pre"] = g.targets.transform(lambda s: s.shift().expanding(min_periods=3).sum()) / g.db_on.transform(lambda s: s.shift().expanding(min_periods=3).sum())
out = {"player_games": int(len(D))}
for pos, x in D.groupby("position"):
    x = x[x.offense_pct >= 0.2]
    xx = x.dropna(subset=["db_part_pre", "offense_pct_pre", "tgt_sh_pre", "tprr_pre"])
    out[pos] = dict(
        n_games=int(len(x)), n_with_history=int(len(xx)),
        corr_game_dbpart_vs_snap=round(float(x[["db_part", "offense_pct"]].corr().iloc[0, 1]), 3),
        corr_pre_dbpart_vs_snap=round(float(xx[["db_part_pre", "offense_pct_pre"]].corr().iloc[0, 1]), 3),
        mean_dbpart_minus_snap=round(float((x.db_part - x.offense_pct).mean()), 3),
        # which season-to-date number tracks THIS game's target share best (all built from earlier weeks)
        corr_next_tgtsh={k: round(float(xx[[k, "tgt_sh"]].corr().iloc[0, 1]), 3) for k in ("tgt_sh_pre", "db_part_pre", "offense_pct_pre", "tprr_pre")},
        # does dropback participation add to target share so far? partial check via a 2-variable least squares fit R^2
        r2_tgtsh_only=round(float(np.corrcoef(xx.tgt_sh_pre, xx.tgt_sh)[0, 1] ** 2), 4),
        r2_tgtsh_plus_dbpart=round(float(1 - np.sum((xx.tgt_sh - np.c_[np.ones(len(xx)), xx.tgt_sh_pre, xx.db_part_pre] @ np.linalg.lstsq(np.c_[np.ones(len(xx)), xx.tgt_sh_pre, xx.db_part_pre], xx.tgt_sh, rcond=None)[0]) ** 2) / np.sum((xx.tgt_sh - xx.tgt_sh.mean()) ** 2)), 4),
        r2_tgtsh_plus_snap=round(float(1 - np.sum((xx.tgt_sh - np.c_[np.ones(len(xx)), xx.tgt_sh_pre, xx.offense_pct_pre] @ np.linalg.lstsq(np.c_[np.ones(len(xx)), xx.tgt_sh_pre, xx.offense_pct_pre], xx.tgt_sh, rcond=None)[0]) ** 2) / np.sum((xx.tgt_sh - xx.tgt_sh.mean()) ** 2)), 4))
json.dump(out, open("research/backtests/A2_route_proxy.json", "w"), indent=1)
print(json.dumps(out, indent=1))
