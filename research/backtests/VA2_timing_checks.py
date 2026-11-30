"""VA2 (independent verifier of A2): primary-data checks of A2's nflverse timing / point-in-time claims.
Downloads current nflverse release files into a scratch directory (argument 1; never into data/) and reports:
  1. release timestamps (timestamp.json) for injuries, depth charts, weekly rosters, PFR advanced stats, participation;
  2. whether pbp_participation_2026 exists;
  3. depth charts 2025/2026: number of distinct `dt` snapshots, range, median gap, share of rows without gsis_id;
  4. injuries 2024-2026: is `date_modified` present; duplicate player-week rows;
  5. weekly rosters: play rate (any PFR snap) by weekly roster status 2022-2025 (does RES/INA/DEV ever play that week?),
     and INA counts per team in the newest 2026 week (are game-day inactives present only for teams that have played?).
Run from the repo root: python research/backtests/VA2_timing_checks.py <scratch_dir> -> research/backtests/VA2_timing_checks.json"""
import json, os, subprocess, sys
import numpy as np, pandas as pd

D = sys.argv[1]
os.makedirs(D, exist_ok=True)
BASE = "https://github.com/nflverse/nflverse-data/releases/download"
FILES = ["injuries/timestamp.json", "depth_charts/timestamp.json", "weekly_rosters/timestamp.json", "pfr_advstats/timestamp.json",
         "pbp_participation/timestamp.json", "pbp_participation/pbp_participation_2026.parquet", "depth_charts/depth_charts_2025.parquet",
         "depth_charts/depth_charts_2026.parquet", "injuries/injuries_2024.parquet", "injuries/injuries_2025.parquet",
         "injuries/injuries_2026.parquet", "weekly_rosters/roster_weekly_2026.parquet"]
out = {"downloaded_utc": pd.Timestamp.now(tz="UTC").isoformat(), "http": {}, "release_timestamps": {}}
for p in FILES:
    f = os.path.join(D, p.replace("/", "_"))
    code = subprocess.run(["curl", "-s", "-L", "-o", f, "-w", "%{http_code}", f"{BASE}/{p}"], capture_output=True, text=True).stdout
    out["http"][p] = code
    if p.endswith("timestamp.json") and code == "200":
        out["release_timestamps"][p.split("/")[0]] = json.load(open(f)).get("last_updated")
# depth charts
out["depth_charts"] = {}
for y in (2025, 2026):
    dc = pd.read_parquet(os.path.join(D, f"depth_charts_depth_charts_{y}.parquet"))
    ts = pd.to_datetime(dc.dt, utc=True); u = np.sort(ts.unique())
    gaps = np.diff(u).astype("timedelta64[s]").astype(float) / 86400
    rec = dict(columns=list(dc.columns), snapshots=int(len(u)), first=str(u[0]), last=str(u[-1]), median_gap_days=round(float(np.median(gaps)), 3),
               share_rows_no_gsis=round(float(dc.gsis_id.isna().mean()), 4))
    if y == 2026:
        cut = pd.Timestamp("2026-11-30T00:00:00Z")
        rec["snapshots_through_2026_11_29_utc"] = int((u < cut).sum())
        rec["share_rows_no_gsis_through_2026_11_29"] = round(float(dc[ts < cut].gsis_id.isna().mean()), 4)
    out["depth_charts"][y] = rec
# injuries
out["injuries"] = {}
for y in (2024, 2025, 2026):
    i = pd.read_parquet(os.path.join(D, f"injuries_injuries_{y}.parquet"))
    out["injuries"][y] = dict(rows=int(len(i)), has_date_modified=bool("date_modified" in i.columns),
                              date_like_columns=[c for c in i.columns if "date" in c.lower()],
                              duplicate_player_week_rows=int(i.duplicated(["season", "week", "gsis_id", "game_type"]).sum()),
                              practice_columns=[c for c in i.columns if "practice" in c])
# weekly roster status vs playing that week (2022-2025, A2's cached copy) and 2026 newest week INA by team
ro = pd.read_parquet("research/data_cache/A2_rosters_weekly/rosters_weekly_2022_2025.parquet")
ro = ro[ro.game_type == "REG"].drop_duplicates(["season", "week", "gsis_id"])
pl = pd.read_parquet("data/nfl/players.parquet", columns=["gsis_id", "pfr_id"]).dropna().drop_duplicates("pfr_id")
sn = pd.concat([pd.read_parquet(f"data/nfl/snap_counts_{y}.parquet", columns=["season", "week", "game_type", "pfr_player_id", "offense_snaps", "defense_snaps", "st_snaps"]) for y in range(2022, 2026)])
sn = sn[sn.game_type == "REG"].merge(pl, left_on="pfr_player_id", right_on="pfr_id")
sn["snaps"] = sn[["offense_snaps", "defense_snaps", "st_snaps"]].fillna(0).sum(axis=1)
S = sn.groupby(["season", "week", "gsis_id"]).snaps.max().reset_index()
x = ro.merge(S, on=["season", "week", "gsis_id"], how="left"); x["played"] = x.snaps.fillna(0) > 0
out["roster_status_play_rate_2022_2025"] = {k: dict(play_rate=round(float(g.played.mean()), 5), played=int(g.played.sum()), n=int(len(g)))
                                             for k, g in x.groupby("status") if len(g) >= 30}
r6 = pd.read_parquet(os.path.join(D, "weekly_rosters_roster_weekly_2026.parquet"))
wk = int(r6.week.max())
G = pd.read_csv("data/nfl/games.csv", usecols=["season", "week", "gameday", "gametime", "home_team", "away_team", "home_score"])
G = G[(G.season == 2026) & (G.week == wk)]
ina = r6[(r6.week == wk) & (r6.status == "INA")].groupby("team").size()
unplayed = G[G.home_score.isna()]
out["roster_2026_newest_week"] = dict(week=wk, ina_per_team_played=dict(min=int(ina.min()), max=int(ina.max()), teams=int(len(ina))),
                                      unplayed_games=[f"{r.away_team}@{r.home_team} {r.gameday} {r.gametime}" for r in unplayed.itertuples()],
                                      ina_for_unplayed_teams={t: int(ina.get(t, 0)) for r in unplayed.itertuples() for t in (r.away_team, r.home_team)})
json.dump(out, open("research/backtests/VA2_timing_checks.json", "w"), indent=1, default=str)
print(json.dumps(out, indent=1, default=str))
