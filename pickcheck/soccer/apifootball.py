"""API-Football (api-sports.io v3): per-player match stats outside the Premier League.

The owner's free key lives as a network secret on the environment: the proxy adds it to requests for
v3.football.api-sports.io, so this file never holds it. Free plan: 100 requests a day (resets 00:00 UTC), 10 a minute.
Every finished fixture is cached forever; the fixture list refreshes every few hours; a request budget keeps headroom.

python -m pickcheck.soccer.apifootball --status
python -m pickcheck.soccer.apifootball --pull --league 140 --team "Real Madrid" --team Alaves   # those teams first
python -m pickcheck.soccer.apifootball --pull --league 140 --max 60                          # then the rest, newest first
"""
from __future__ import annotations

import argparse
import json
import time

import pandas as pd
import requests

from ..common import path, today_et

HOST = "https://v3.football.api-sports.io"
LEAGUES = {"SP1": 140, "E0": 39, "I1": 135, "D1": 78, "F1": 61, "N1": 88, "P1": 94, "UCL": 2}
UA = "pickcheck/1.0 (personal sports analytics)"
KEEP = 5                      # never spend the last few requests of the day
_last = [0.0]


class Budget(Exception):
    pass


def _get(endpoint, params=None, cache=None, max_age_h=None):
    """One plain GET, cached. The key is added by the network proxy (the dummy value below is replaced)."""
    if cache is not None and cache.exists() and (max_age_h is None or (time.time() - cache.stat().st_mtime) / 3600 < max_age_h):
        return json.loads(cache.read_text())
    wait = 6.5 - (time.time() - _last[0])          # 10 a minute on the free plan
    if wait > 0:
        time.sleep(wait)
    r = requests.get(f"{HOST}/{endpoint}", params=params or {}, headers={"x-apisports-key": "proxy-injects", "User-Agent": UA}, timeout=60)
    _last[0] = time.time()
    if r.status_code in (401, 403):
        raise SystemExit(f"API-Football refused the request (HTTP {r.status_code}): the key isn't set or isn't valid.")
    r.raise_for_status()
    js = r.json()
    err = js.get("errors")
    if err and (isinstance(err, dict) and err or isinstance(err, list) and err):
        raise SystemExit(f"API-Football error on {endpoint} {params}: {err}")
    rem = r.headers.get("x-ratelimit-requests-remaining")
    if rem is not None and int(rem) < KEEP:
        if cache is not None:
            cache.write_text(json.dumps(js))
        raise Budget(f"daily request budget nearly used ({rem} left); the rest waits for the 00:00 UTC reset")
    if cache is not None:
        cache.write_text(json.dumps(js))
    return js


def status():
    """Account plan and today's usage (this call doesn't count against the quota)."""
    return _get("status")["response"]


def season_of(d=None):
    d = d or today_et()
    return d.year if d.month >= 7 else d.year - 1


def fixtures(league, season=None, max_age_h=6.0):
    season = season or season_of()
    js = _get("fixtures", dict(league=league, season=season), path("soccer", "apif", f"fixtures_{league}_{season}.json"), max_age_h)
    rows = []
    for x in js["response"]:
        f, t, g = x["fixture"], x["teams"], x["goals"]
        rows.append(dict(id=f["id"], date=pd.Timestamp(f["date"]), referee=f.get("referee"), status=f["status"]["short"], round=x["league"].get("round"),
                         home_id=t["home"]["id"], home=t["home"]["name"], away_id=t["away"]["id"], away=t["away"]["name"],
                         hg=g.get("home"), ag=g.get("away")))
    return pd.DataFrame(rows).sort_values("date").reset_index(drop=True)


def fixture_players(fid):
    """Per-player stats for one finished fixture (cached forever)."""
    return _get("fixtures/players", dict(fixture=fid), path("soccer", "apif", "fp", f"{fid}.json"), None)


def lineups(fid, max_age_h=0.2):
    return _get("fixtures/lineups", dict(fixture=fid), path("soccer", "apif", "lu", f"{fid}.json"), max_age_h)


def cached(fid):
    return path("soccer", "apif", "fp", f"{fid}.json").exists()


def pull(league, teams=(), max_new=90, season=None):
    """Download player stats for finished fixtures not cached yet: the named teams' fixtures first, then newest first."""
    F = fixtures(league, season)
    done = F[F.status.isin(["FT", "AET", "PEN"])]
    todo = done[~done.id.map(cached)]
    if teams:
        tl = [t.lower() for t in teams]
        mine = todo[todo.home.str.lower().apply(lambda s: any(t in s for t in tl)) | todo.away.str.lower().apply(lambda s: any(t in s for t in tl))]
        todo = pd.concat([mine.sort_values("date", ascending=False), todo.drop(mine.index).sort_values("date", ascending=False)])
    else:
        todo = todo.sort_values("date", ascending=False)
    got = 0
    for fid in todo.id.head(max_new):
        try:
            fixture_players(int(fid))
            got += 1
        except Budget as e:
            print(e)
            break
    left = int((~done.id.map(cached)).sum())
    print(f"league {league}: {got} fixtures downloaded now; {len(done) - left} of {len(done)} finished fixtures cached; {left} to go")
    return got, left


def player_games(league, season=None):
    """One row per player per cached fixture: minutes, start, position, shots, on target, goals, assists, key passes, cards."""
    F = fixtures(league, season, max_age_h=None if path("soccer", "apif", f"fixtures_{league}_{season or season_of()}.json").exists() else 6.0)
    rows = []
    for f in F.itertuples():
        p = path("soccer", "apif", "fp", f"{f.id}.json")
        if not p.exists():
            continue
        js = json.loads(p.read_text())
        for side in js.get("response", []):
            tid = side["team"]["id"]
            home = tid == f.home_id
            for pl in side.get("players", []):
                s = (pl.get("statistics") or [{}])[0]
                g = s.get("games") or {}
                n = lambda d, k: (d or {}).get(k) or 0
                rows.append(dict(fixture=f.id, date=f.date, team_id=tid, team=f.home if home else f.away, opp=f.away if home else f.home, home=int(home),
                                 pid=pl["player"]["id"], name=pl["player"]["name"], pos=g.get("position"), minutes=g.get("minutes") or 0,
                                 start=int(not g.get("substitute", True)) if g.get("minutes") else 0, shots=n(s.get("shots"), "total"),
                                 sot=n(s.get("shots"), "on"), goals=n(s.get("goals"), "total"), assists=n(s.get("goals"), "assists"),
                                 key=n(s.get("passes"), "key"), yc=n(s.get("cards"), "yellow"), rc=n(s.get("cards"), "red"),
                                 pen_scored=n(s.get("penalty"), "scored"), pen_missed=n(s.get("penalty"), "missed")))
    G = pd.DataFrame(rows)
    if G.empty:
        return G
    G["cards"] = G.yc + G.rc
    tm = G.groupby(["fixture", "team_id"])[["shots", "sot", "goals", "assists", "key"]].sum().add_prefix("team_")
    return G.merge(tm, left_on=["fixture", "team_id"], right_index=True).sort_values(["date", "fixture"]).reset_index(drop=True)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--status", action="store_true")
    ap.add_argument("--pull", action="store_true")
    ap.add_argument("--league", type=int, default=140)
    ap.add_argument("--team", action="append", default=[])
    ap.add_argument("--max", type=int, default=90)
    a = ap.parse_args()
    if a.status:
        print(json.dumps(status(), indent=1))
    if a.pull:
        pull(a.league, a.team, a.max)
