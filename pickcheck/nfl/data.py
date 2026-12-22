"""NFL data from nflverse (public GitHub releases). Finished seasons are kept forever; the current season refreshes."""
from __future__ import annotations

import json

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


def announced_qb(season, week, team):
    """A starter the coach named or the beat expects this week: the "starters" in logs/reporter/nfl_<season>_w<week>.json
    ({"PIT": {name, sure, note, source, url, time}}). -> dict(id, name, sure, note, source, time) or None."""
    from ..common import ROOT, norm_name
    try:
        x = (json.loads((ROOT / "logs" / "reporter" / f"nfl_{season}_w{week}.json").read_text()).get("starters") or {}).get(team)
        if not x or not x.get("name"):
            return None
        P = pd.read_parquet(path("nfl", "players.parquet"), columns=["gsis_id", "display_name", "position", "last_season"])
    except (OSError, ValueError, KeyError):
        return None
    P = P[(P.position == "QB") & (P.display_name.map(norm_name) == norm_name(x["name"]))].dropna(subset=["gsis_id"]).sort_values("last_season")
    return dict(x, id=P.gsis_id.iloc[-1], name=P.display_name.iloc[-1]) if len(P) else None


def expected_qb(g, pg, season, week, team, out=()):
    """The quarterback to expect for `team` in this week's game: dict(id, name, alt, why) or None.

    Measured Dec 22, 2026 on 1,438 team-games (2024-26): the last game's leading passer starts the next one 90.5% of the
    time (the last starter 89.4%; when those are two different players, 63% against 20%). The schedule file carries its
    listed starter forward from week to week, so it goes stale exactly when a quarterback changes (it was wrong for
    Miami and Jacksonville in week 15 of 2026). So: last game's leading passer, unless the listing was changed for this
    week. A starter the coach or the beat has named this week (announced_qb) beats both. `alt`/`why` name the other
    quarterback when the sources disagree. `g`: the schedule; `pg`: weekly stats (nfl.insights.pgames), games before this
    one only; `out`: names ruled out this week."""
    from ..common import norm_name
    ruled = {norm_name(x) for x in out}

    def listed(row):
        side = "home" if row.home_team == team else "away"
        i, n = getattr(row, f"{side}_qb_id", None), getattr(row, f"{side}_qb_name", None)
        return (i, n) if isinstance(i, str) and isinstance(n, str) else (None, None)
    mine = g[(g.season == season) & ((g.home_team == team) | (g.away_team == team))]
    now = mine[mine.week == week]
    now = listed(next(now.itertuples())) if len(now) else (None, None)
    q = pg[(pg.team == team) & (pg.season == season) & (pg.position == "QB")]
    q = q[q.week < week]
    if q.empty:                                      # nobody has thrown a pass for them this season yet
        return dict(id=now[0], name=now[1], alt=None, why=None) if now[0] else None
    lw = q[q.week == q.week.max()].sort_values("attempts", ascending=False)
    last = (lw.player_id.iloc[0], lw.player_display_name.iloc[0])
    row = mine[mine.week == q.week.max()]
    was = listed(next(row.itertuples())) if len(row) else (None, None)
    if now[0] and now[0] != last[0] and now[0] != was[0]:
        pick, alt, why = now, last, "led the passing last game"
    else:
        pick, alt, why = last, (now if now[0] and now[0] != last[0] else None), "still the listed starter"
    if norm_name(pick[1]) in ruled:                  # ruled out on this week's report: the other one, or the next man up
        rest = q[~q.player_display_name.map(norm_name).isin(ruled)].groupby(["player_id", "player_display_name"]).week.max().sort_values(ascending=False)
        nxt = alt if alt and norm_name(alt[1]) not in ruled else (rest.index[0] if len(rest) else None)
        if nxt:
            pick, alt, why = nxt, pick, "out on this week's report"
    say = announced_qb(season, week, team)
    if say and say["id"] != pick[0] and norm_name(say["name"]) not in ruled:
        pick, alt, why = (say["id"], say["name"]), last if last[0] != say["id"] else pick, "led the passing last game" if last[0] != say["id"] else why
    return dict(id=pick[0], name=pick[1], alt=alt[1] if alt else None, why=why if alt else None,
                said={k: say[k] for k in ("sure", "note", "source", "time", "say") if k in say} if say and say["id"] == pick[0] else None)


def starter_warnings(gm, g, only=None):
    """For a typed pick: a line for each team whose listed starter isn't who has been playing (see expected_qb). It names the
    override to use and changes no number by itself. `gm`: the game's schedule row; `only`: just this team."""
    from ..common import OVERRIDES
    from . import insights as NI
    S, wk = int(gm.season), int(gm.week)
    pg = NI.pgames(S)
    pg = pg[pg.date < pd.Timestamp(gm.gameday)]
    out = []
    for side in ("away", "home"):
        t, nm = gm[f"{side}_team"], gm[f"{side}_qb_name"]
        if (only and t != only) or t in (OVERRIDES.get("qb") or {}) or not isinstance(nm, str):
            continue
        q = expected_qb(g, pg, S, wk, t)
        if q and q["name"] != nm:
            out.append(f'{t}: the schedule still lists {nm} at quarterback, but {q["name"]} led the passing last game. '
                       f'Check who starts; for {q["name"]}, add --qb "{t}={q["name"]}".')
        elif q and q["alt"]:
            out.append(f'{t}: {nm} is newly listed as the starter ({q["alt"]} {q["why"]}). Check the news before kickoff.')
    return out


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
