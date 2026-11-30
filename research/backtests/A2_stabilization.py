"""A2 (Q3): how fast does each free volume metric stabilize? Split-half reliability, 2022-2025 regular seasons.
For each player-season with at least 8 games at 30%+ offensive snaps (WR / TE / RB), take his first 8 such games; compute each
metric on games 1,3,5,7 and on games 2,4,6,8 (ratios as sums over the half, not means of game ratios); correlate the two halves
across player-seasons. Spearman-Brown gives the one-game reliability r1 = r4 / (4 - 3 r4) and the games needed for a
reliability of 0.5 and 0.7: n = R (1 - r1) / (r1 (1 - R)).
Metrics (all free; the last two need the participation file, which has no 2026 data):
  tgt_share   targets / team targets                       (play-by-play)
  ay_share    air yards / team air yards                   (play-by-play)
  snap_share  offensive snaps / team offensive snaps       (PFR snap counts)
  fr_share    first-read targets / team first-read targets (FTN read_thrown == "1")
  ypt         receiving yards per target                   (efficiency, for contrast)
  db_part     dropbacks on the field / team dropbacks      (participation, ~route participation)
  tprr        targets / dropbacks on the field             (participation, ~targets per route run)
Run from the repo root: python research/backtests/A2_stabilization.py -> research/backtests/A2_stabilization.json"""
import json
import numpy as np, pandas as pd
DN = "data/nfl"
rows = []
for y in range(2022, 2026):
    b = pd.read_parquet(f"{DN}/pbp_{y}.parquet", columns=["game_id", "play_id", "season", "week", "season_type", "posteam", "qb_dropback",
                                                          "pass_attempt", "sack", "receiver_player_id", "air_yards", "receiving_yards"])
    b = b[(b.season_type == "REG")]
    f = pd.read_parquet(f"{DN}/ftn_charting_{y}.parquet", columns=["nflverse_game_id", "nflverse_play_id", "read_thrown"])
    b = b.merge(f, left_on=["game_id", "play_id"], right_on=["nflverse_game_id", "nflverse_play_id"], how="left")
    p = pd.read_parquet(f"{DN}/pbp_participation_{y}.parquet", columns=["nflverse_game_id", "play_id", "offense_players"])
    db = b[b.qb_dropback == 1].merge(p.rename(columns={"nflverse_game_id": "gid2"}), left_on=["game_id", "play_id"], right_on=["gid2", "play_id"], how="inner")
    db = db[db.offense_players.notna() & (db.offense_players != "")]
    team_db = db.groupby(["game_id", "posteam"]).size().rename("team_db").reset_index()
    ex = db[["game_id", "posteam", "offense_players"]].assign(pid=db.offense_players.str.split(";")).explode("pid")
    on = ex.groupby(["game_id", "posteam", "pid"]).size().rename("db_on").reset_index()
    t = b[(b.pass_attempt == 1) & (b.sack == 0) & b.receiver_player_id.notna()].copy()
    t["fr"] = (t.read_thrown.astype(str).str.strip() == "1").astype(float)
    t["ay"] = t.air_yards.fillna(0)
    pg = t.groupby(["game_id", "season", "week", "posteam", "receiver_player_id"]).agg(tg=("fr", "size"), fr=("fr", "sum"), ay=("ay", "sum"),
                                                                                       yds=("receiving_yards", lambda s: s.fillna(0).sum())).reset_index()
    tm = t.groupby(["game_id", "posteam"]).agg(T=("fr", "size"), FR=("fr", "sum"), AY=("ay", "sum")).reset_index()
    pg = pg.rename(columns={"receiver_player_id": "pid"})
    rows.append((pg, tm, on, team_db))
PG = pd.concat([r[0] for r in rows]); TM = pd.concat([r[1] for r in rows]); ON = pd.concat([r[2] for r in rows]); TDB = pd.concat([r[3] for r in rows])
pl = pd.read_parquet(f"{DN}/players.parquet", columns=["gsis_id", "pfr_id", "position"]).dropna(subset=["pfr_id"]).drop_duplicates("pfr_id")
sn = pd.concat([pd.read_parquet(f"{DN}/snap_counts_{y}.parquet", columns=["game_id", "season", "week", "game_type", "team", "pfr_player_id", "offense_snaps", "offense_pct"]) for y in range(2022, 2026)])
sn = sn[sn.game_type == "REG"].merge(pl, left_on="pfr_player_id", right_on="pfr_id")
sn = sn[sn.position.isin(["WR", "TE", "RB"]) & (sn.offense_pct >= 0.3)].rename(columns={"gsis_id": "pid", "team": "posteam"})
sn["team_snaps"] = sn.offense_snaps / sn.offense_pct.replace(0, np.nan)
D = sn[["game_id", "season", "week", "posteam", "pid", "position", "offense_snaps", "team_snaps"]]
D = D.merge(PG[["game_id", "pid", "tg", "fr", "ay", "yds"]], on=["game_id", "pid"], how="left").fillna({"tg": 0, "fr": 0, "ay": 0, "yds": 0})
D = D.merge(TM, on=["game_id", "posteam"], how="left").merge(ON, on=["game_id", "posteam", "pid"], how="left").merge(TDB, on=["game_id", "posteam"], how="left")
D = D.dropna(subset=["T", "team_db"]).fillna({"db_on": 0})
D = D.sort_values(["season", "week"])
D["k"] = D.groupby(["pid", "season"]).cumcount()
D = D[D.k < 8]
D = D[D.groupby(["pid", "season"]).k.transform("size") == 8]
D["half"] = D.k % 2
H = D.groupby(["pid", "season", "position", "half"]).sum(numeric_only=True).reset_index()
H["tgt_share"] = H.tg / H["T"]; H["ay_share"] = H.ay / H.AY.replace(0, np.nan); H["snap_share"] = H.offense_snaps / H.team_snaps
H["fr_share"] = H.fr / H.FR.replace(0, np.nan); H["ypt"] = H.yds / H.tg.replace(0, np.nan)
H["db_part"] = H.db_on / H.team_db; H["tprr"] = H.tg / H.db_on.replace(0, np.nan)
MET = ["tgt_share", "ay_share", "snap_share", "fr_share", "ypt", "db_part", "tprr"]
out = {"design": "first 8 games with 30%+ offensive snaps per player-season, odd vs even games, 2022-2025 REG"}
for pos, h in H.groupby("position"):
    w = h.pivot_table(index=["pid", "season"], columns="half", values=MET)
    res = {"player_seasons": int(len(w))}
    for m in MET:
        a = w[(m, 0)]; c = w[(m, 1)]; ok = a.notna() & c.notna()
        r4 = float(np.corrcoef(a[ok], c[ok])[0, 1])
        r1 = r4 / (4 - 3 * r4) if r4 > 0 else float("nan")
        need = lambda R: round(R * (1 - r1) / (r1 * (1 - R)), 1) if r1 > 0 else None
        res[m] = dict(r_4v4=round(r4, 3), r_one_game=round(r1, 3), games_for_0_5=need(0.5), games_for_0_7=need(0.7), n=int(ok.sum()))
    out[pos] = res
    print(pos, json.dumps(res), flush=True)
json.dump(out, open("research/backtests/A2_stabilization.json", "w"), indent=1)
