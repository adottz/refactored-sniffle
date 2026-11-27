"""NFL data from nflverse (public GitHub releases). Finished seasons are kept forever; the current season refreshes."""
from __future__ import annotations

import numpy as np
import pandas as pd

from ..common import download, path, today_et

BASE = "https://github.com/nflverse/nflverse-data/releases/download"
FIRST = 2014


def current_season(d=None) -> int:
    d = d or today_et()
    return d.year if d.month >= 8 else d.year - 1


def games(max_age_h=3.0) -> pd.DataFrame:
    p = download(f"{BASE}/schedules/games.csv", path("nfl", "games.csv"), max_age_h)
    g = pd.read_csv(p)
    g["date"] = pd.to_datetime(g.gameday)
    return g


PBP_COLS = ["game_id", "season", "week", "season_type", "posteam", "defteam", "home_team", "away_team", "play_type",
            "epa", "success", "qb_dropback", "qb_kneel", "qb_spike", "passer_id", "passer", "rusher_player_id",
            "receiver_player_id", "yardline_100", "down", "wp", "game_seconds_remaining", "two_point_attempt",
            "rush_touchdown", "pass_touchdown", "td_team", "td_player_id", "rusher_player_name", "receiver_player_name",
            "passer_player_id", "passer_player_name", "complete_pass", "receiving_yards", "rushing_yards",
            "passing_yards", "sack", "weather", "roof", "wind", "temp"]


def pbp(seasons, cols=PBP_COLS) -> pd.DataFrame:
    cur = current_season()
    out = []
    for y in seasons:
        p = download(f"{BASE}/pbp/play_by_play_{y}.parquet", path("nfl", f"pbp_{y}.parquet"), 12.0 if y >= cur else None)
        import pyarrow.parquet as pq
        have = set(pq.read_schema(p).names)
        out.append(pd.read_parquet(p, columns=[c for c in cols if c in have]))
    return pd.concat(out, ignore_index=True)


def injuries(season: int) -> pd.DataFrame:
    try:
        p = download(f"{BASE}/injuries/injuries_{season}.parquet", path("nfl", f"injuries_{season}.parquet"), 6.0)
        return pd.read_parquet(p)
    except Exception:
        return pd.DataFrame()


def team_games(d: pd.DataFrame, g: pd.DataFrame) -> pd.DataFrame:
    """One row per (game, offense): plays, EPA, success, dropbacks, rushes, points scored (from the schedule)."""
    x = d[d.play_type.isin(["pass", "run"]) & d.epa.notna() & (d.qb_kneel != 1) & (d.qb_spike != 1)].copy()
    x["is_db"] = (x.qb_dropback == 1).astype(float)
    x["pass_epa"] = np.where(x.is_db == 1, x.epa, 0.0)
    x["rush_epa"] = np.where(x.is_db == 0, x.epa, 0.0)
    # garbage time trimmed: plays when the offense's win probability is outside 5-95% in the 4th quarter count half
    gt = (x.game_seconds_remaining < 900) & ((x.wp < 0.05) | (x.wp > 0.95))
    x["w"] = np.where(gt, 0.5, 1.0)
    x["wepa"] = x.epa * x.w
    a = x.groupby(["game_id", "posteam", "defteam"]).agg(
        plays=("epa", "size"), wplays=("w", "sum"), epa=("wepa", "sum"), succ=("success", "sum"),
        db=("is_db", "sum"), pass_epa=("pass_epa", "sum"), rush_epa=("rush_epa", "sum")).reset_index()
    a["rushes"] = a.plays - a.db
    gg = g[["game_id", "season", "week", "game_type", "date", "home_team", "away_team", "home_score", "away_score", "location"]]
    a = a.merge(gg, on="game_id", how="inner")
    a["home"] = np.where(a.location == "Neutral", 0, np.where(a.posteam == a.home_team, 1, -1))
    a["pts"] = np.where(a.posteam == a.home_team, a.home_score, a.away_score)
    a["epa_pp"] = a.epa / a.wplays
    a["sr"] = a.succ / a.plays
    a["pass_pp"] = a.pass_epa / a.db.clip(lower=1)
    a["rush_pp"] = a.rush_epa / a.rushes.clip(lower=1)
    return a.sort_values(["date", "game_id"]).reset_index(drop=True)


def qb_dropbacks(d: pd.DataFrame, g: pd.DataFrame) -> pd.DataFrame:
    """Per (game, team, QB): dropbacks and EPA on them."""
    x = d[(d.qb_dropback == 1) & d.epa.notna() & d.passer_id.notna() & (d.qb_spike != 1)]
    q = x.groupby(["game_id", "posteam", "passer_id"]).agg(db=("epa", "size"), epa=("epa", "sum"), name=("passer", "first")).reset_index()
    return q.merge(g[["game_id", "date", "season", "week"]], on="game_id")
