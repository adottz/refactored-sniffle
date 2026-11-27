"""MLB data from the official MLB Stats API (statsapi.mlb.com): schedules with scores and probable pitchers,
date-range pitching and hitting stats, player game logs. Finished seasons cached forever."""
from __future__ import annotations

import datetime as dt

import pandas as pd

from ..common import get_json, path, today_et

API = "https://statsapi.mlb.com/api/v1"


def current_season(d=None):
    d = d or today_et()
    return d.year if d.month >= 3 else d.year - 1


def teams():
    js = get_json(f"{API}/teams?sportId=1", path("mlb", "teams.json"), 24 * 30)
    return {t["id"]: t["abbreviation"] for t in js["teams"]}


def schedule(season):
    done = season < current_season() or today_et() > dt.date(season, 11, 15)
    js = get_json(f"{API}/schedule?sportId=1&season={season}&gameType=R&hydrate=probablePitcher,linescore",
                  path("mlb", f"schedule_{season}.json"), None if done else 3.0, timeout=180)
    ab = teams()
    rows = []
    for d in js.get("dates", []):
        for g in d["games"]:
            h, a = g["teams"]["home"], g["teams"]["away"]
            ls = g.get("linescore", {})
            rows.append(dict(gamePk=g["gamePk"], date=pd.Timestamp(d["date"]), time=g.get("gameDate"), state=g["status"]["abstractGameState"],
                             detailed=g["status"]["detailedState"], home=ab.get(h["team"]["id"], h["team"]["name"]), away=ab.get(a["team"]["id"], a["team"]["name"]),
                             hs=h.get("score"), as_=a.get("score"), innings=ls.get("currentInning"),
                             hp=(h.get("probablePitcher") or {}).get("id"), hp_name=(h.get("probablePitcher") or {}).get("fullName"),
                             ap=(a.get("probablePitcher") or {}).get("id"), ap_name=(a.get("probablePitcher") or {}).get("fullName"),
                             venue=g.get("venue", {}).get("name"), dh=g.get("doubleHeader")))
    s = pd.DataFrame(rows)
    s["season"] = season
    return s


def pitching_range(start, end, season):
    """Every pitcher's stats between two dates (inclusive). Cached forever once the window is in the past."""
    done = pd.Timestamp(end).date() < today_et() - dt.timedelta(days=1)
    url = f"{API}/stats?stats=byDateRange&group=pitching&startDate={start}&endDate={end}&season={season}&playerPool=ALL&sportId=1&limit=5000"
    js = get_json(url, path("mlb", "prange", f"{season}_{start}_{end}.json"), None if done else 3.0, timeout=120)
    rows = []
    for sp in js["stats"][0]["splits"]:
        s = sp["stat"]
        rows.append(dict(pid=sp["player"]["id"], name=sp["player"]["fullName"], gs=s.get("gamesStarted", 0), bf=s.get("battersFaced", 0),
                         outs=s.get("outs", 0), k=s.get("strikeOuts", 0), bb=s.get("baseOnBalls", 0), hbp=s.get("hitByPitch", 0),
                         hr=s.get("homeRuns", 0), h=s.get("hits", 0), er=s.get("earnedRuns", 0), r=s.get("runs", 0)))
    cols = ["pid", "name", "gs", "bf", "outs", "k", "bb", "hbp", "hr", "h", "er", "r"]
    if not rows:
        return pd.DataFrame(columns=cols).astype({c: float for c in cols if c not in ("pid", "name")})
    return pd.DataFrame(rows).groupby(["pid", "name"], as_index=False).sum()


def game_log(pid, season, group):
    done = season < current_season()
    js = get_json(f"{API}/people/{pid}/stats?stats=gameLog&group={group}&season={season}",
                  path("mlb", "logs", f"{group}_{pid}_{season}.json"), None if done else 6.0)
    rows = []
    for sp in js.get("stats", [{}])[0].get("splits", []):
        s = sp["stat"]; rows.append(dict(date=pd.Timestamp(sp["date"]), opp=sp.get("opponent", {}).get("abbreviation"), home=sp.get("isHome"), **s))
    return pd.DataFrame(rows)


def people_search(name):
    js = get_json(f"{API}/people/search?names={name.replace(' ', '%20')}&sportId=1", None)
    return js.get("people", [])
