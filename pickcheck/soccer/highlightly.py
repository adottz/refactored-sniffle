"""Highlightly Football API (free Basic plan): per-player box scores, lineups and fixtures outside the Premier League.

The owner's key is a network secret on the environment: the proxy adds it to requests for soccer.highlightly.net, so
this file never holds it. Basic plan: 100 requests a day. Finished matches are cached forever; a budget guard keeps a
few requests in hand. Terms: the data may be stored and used to build our own app (highlightly.net/terms).

python -m pickcheck.soccer.highlightly --test                         # 3 requests: league, this season's matches, one box score
python -m pickcheck.soccer.highlightly --pull --league "La Liga" --max 80
"""
from __future__ import annotations

import argparse
import json
import time

import pandas as pd
import requests

from ..common import path, today_et

HOST = "https://soccer.highlightly.net"
UA = "pickcheck/1.0 (personal sports analytics)"
KEEP = 4
STATE = {"last": 0.0, "remaining": None, "limit": None}
COUNTRY = {"La Liga": "ES", "Serie A": "IT", "Bundesliga": "DE", "Ligue 1": "FR", "Premier League": "GB-ENG", "UEFA Champions League": None}


class Budget(Exception):
    pass


def _get(endpoint, params=None, cache=None, max_age_h=None):
    if cache is not None and cache.exists() and (max_age_h is None or (time.time() - cache.stat().st_mtime) / 3600 < max_age_h):
        return json.loads(cache.read_text())
    if STATE["remaining"] is not None and STATE["remaining"] <= KEEP:
        raise Budget(f"daily request budget nearly used ({STATE['remaining']} left); the rest waits for tomorrow's reset")
    wait = 1.0 - (time.time() - STATE["last"])
    if wait > 0:
        time.sleep(wait)
    r = requests.get(f"{HOST}/{endpoint}", params=params or {}, headers={"x-rapidapi-key": "proxy-injected", "User-Agent": UA}, timeout=60)
    STATE["last"] = time.time()
    for k, h in (("remaining", "x-ratelimit-requests-remaining"), ("limit", "x-ratelimit-requests-limit")):
        if r.headers.get(h) is not None:
            STATE[k] = int(r.headers[h])
    if r.status_code in (401, 403):
        raise SystemExit(f"Highlightly refused the request (HTTP {r.status_code}): {r.text[:200]}")
    if r.status_code == 429:
        raise Budget("Highlightly says the daily quota is used up (HTTP 429)")
    r.raise_for_status()
    js = r.json()
    if cache is not None:
        cache.write_text(json.dumps(js))
    return js


def league(name="La Liga", country=None):
    country = country or COUNTRY.get(name)
    params = dict(leagueName=name, **({"countryCode": country} if country else {}))
    js = _get("leagues", params, path("soccer", "hl", f"league_{name.replace(' ', '_')}.json"), 24 * 7)
    data = js.get("data", js)
    return data, js.get("plan")


def season_of(d=None):
    d = d or today_et()
    return d.year if d.month >= 7 else d.year - 1


def matches(league_id, season=None, max_age_h=6.0):
    """Every match of a league season (paged 100 at a time; each page is one request)."""
    season = season or season_of()
    out, offset, plan = [], 0, None
    while True:
        js = _get("matches", dict(leagueId=league_id, season=season, limit=100, offset=offset),
                  path("soccer", "hl", f"matches_{league_id}_{season}_{offset}.json"), max_age_h)
        data = js.get("data", [])
        plan = js.get("plan") or plan
        out += data
        pg = js.get("pagination") or {}
        if not data or len(out) >= (pg.get("totalCount") or 0):
            break
        offset += 100
    return out, plan


def box_score(match_id):
    """Per-player statistics for one finished match (cached forever)."""
    return _get(f"box-score/{match_id}", None, path("soccer", "hl", "box", f"{match_id}.json"), None)


def lineups(match_id, max_age_h=0.2):
    return _get(f"lineups/{match_id}", None, path("soccer", "hl", "lu", f"{match_id}.json"), max_age_h)


def finished(m):
    st = ((m.get("state") or {}).get("description") or "").lower()
    return st.startswith("finished")


def test():
    lg, plan = league("La Liga")
    print("league lookup:", json.dumps(lg, default=str)[:600], "| plan:", plan, "| requests left:", STATE["remaining"], "/", STATE["limit"])
    rows = lg if isinstance(lg, list) else [lg]
    spain = [x for x in rows if (x.get("country") or {}).get("code") in ("ES", None) or "Spain" in json.dumps(x)]
    lid = (spain or rows)[0]["id"]
    ms, plan = matches(lid)
    fin = [m for m in ms if finished(m)]
    print(f"La Liga season {season_of()}: {len(ms)} matches listed, {len(fin)} finished | plan note: {plan} | requests left: {STATE['remaining']}")
    rm = [m for m in fin if "Real Madrid" in json.dumps(m.get("homeTeam", {})) + json.dumps(m.get("awayTeam", {}))]
    pick = (rm or fin)[-1] if fin else None
    if pick is None:
        print("no finished matches returned"); return
    print("box score test on:", pick.get("homeTeam", {}).get("name"), "v", pick.get("awayTeam", {}).get("name"), pick.get("date"))
    bs = box_score(pick["id"])
    print(json.dumps(bs, default=str)[:1500])
    print("requests left:", STATE["remaining"], "/", STATE["limit"])




def league_id(name="La Liga"):
    lg, _ = league(name)
    rows = lg if isinstance(lg, list) else [lg]
    want = COUNTRY.get(name)
    hit = [x for x in rows if not want or (x.get("country") or {}).get("code") == want]
    return (hit or rows)[0]["id"]


def cached_box(mid):
    return path("soccer", "hl", "box", f"{mid}.json").exists()


def pull(name="La Liga", teams=(), max_new=90, season=None):
    """Box scores for finished matches not cached yet: the named teams' matches first, then newest first."""
    lid = league_id(name)
    ms, _ = matches(lid, season, max_age_h=1.0)
    fin = [m for m in ms if finished(m) and not cached_box(m["id"])]
    key = lambda m: (not any(t.lower() in (m["homeTeam"]["name"] + " " + m["awayTeam"]["name"]).lower() for t in teams), -pd.Timestamp(m["date"]).value)
    fin.sort(key=key)
    got = 0
    for m in fin[:max_new]:
        try:
            box_score(m["id"])
            got += 1
        except Budget as e:
            print(e)
            break
    left = sum(1 for m in ms if finished(m) and not cached_box(m["id"]))
    print(f"{name}: {got} box scores downloaded now; {sum(1 for m in ms if finished(m)) - left} cached; {left} to go; requests left today {STATE['remaining']}")
    return got, left


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--test", action="store_true")
    ap.add_argument("--pull", action="store_true")
    ap.add_argument("--league", default="La Liga")
    ap.add_argument("--team", action="append", default=[])
    ap.add_argument("--max", type=int, default=90)
    a = ap.parse_args()
    if a.test:
        test()
    if a.pull:
        pull(a.league, a.team, a.max)
