"""Current line and both sides' prices at every US book, from The Odds API (free plan: 500 credits a month).

    python -m pickcheck.odds --sport nba --team MEM --player "Ty Jerome" --stat pts --line 21.5 --side over
    python -m pickcheck.odds --sport nfl --team KC --player "Patrick Mahomes" --stat pass_yds
    python -m pickcheck.odds --sport nba --team MEM --game spreads        # or totals / h2h
    python -m pickcheck.odds --credits                                    # credits left (free call)

Cost: the event list and --credits are free; one market for one game costs 1 credit (all US books at once).
Answers are cached for 20 minutes, so re-running the same pick costs nothing. The key is a network secret on the
environment (x-api-key header, added by the proxy): no key lives in this code or in an environment variable.

It prints each book's line and prices and the exact `--odds "SIDE/OTHER"` string for `python -m pickcheck` at the
owner's line (the median price across the books that post that exact line).
"""
from __future__ import annotations

import argparse
import json
import statistics
import sys
import time
from datetime import datetime, timezone

from . import teams
from .common import _session, american_to_prob, path
from .findname import score as name_score
from .pricing import devig

API = "https://api.the-odds-api.com/v4"
SPORT = {"nba": "basketball_nba", "nfl": "americanfootball_nfl", "nhl": "icehockey_nhl", "mlb": "baseball_mlb",
         "epl": "soccer_epl", "laliga": "soccer_spain_la_liga"}
MARKET = {
    "nba": {"pts": "player_points", "reb": "player_rebounds", "ast": "player_assists", "fg3": "player_threes",
            "pra": "player_points_rebounds_assists", "pr": "player_points_rebounds", "pa": "player_points_assists",
            "ra": "player_rebounds_assists", "stl": "player_steals", "blk": "player_blocks", "tov": "player_turnovers"},
    "nfl": {"pass_yds": "player_pass_yds", "rush_yds": "player_rush_yds", "rec_yds": "player_reception_yds",
            "rec": "player_receptions", "pass_att": "player_pass_attempts", "completions": "player_pass_completions",
            "rush_att": "player_rush_attempts", "atd": "player_anytime_td"},
    "nhl": {"sog": "player_shots_on_goal", "goal": "player_goal_scorer_anytime", "pts": "player_points",
            "saves": "player_total_saves"},
    "mlb": {"k": "pitcher_strikeouts", "hits": "batter_hits", "tb": "batter_total_bases", "hr": "batter_home_runs"},
}
CACHE_MIN = 20


def _get(url, params=None):
    """GET with a 20-minute file cache; returns (json, credits_remaining or None)."""
    params = dict(params or {})
    key = (url + "?" + "&".join(f"{k}={v}" for k, v in sorted(params.items()))).replace(API, "")
    cache = path("odds", "cache.json")
    try:
        C = json.loads(cache.read_text())
    except Exception:
        C = {}
    hit = C.get(key)
    if hit and time.time() - hit["t"] < CACHE_MIN * 60:
        return hit["data"], None
    r = _session.get(url, params=params, timeout=30)
    if r.status_code in (401, 403):
        raise SystemExit(f"The Odds API refused the request ({r.status_code}): the key on the environment is missing or wrong.")
    if r.status_code == 422:
        raise SystemExit(f"The Odds API says this market isn't offered here ({r.text[:200]}).")
    if r.status_code == 429:
        raise SystemExit("The Odds API: out of credits for this month, or too many requests. Credits reset monthly.")
    r.raise_for_status()
    data = r.json()
    C = {k: v for k, v in C.items() if time.time() - v["t"] < CACHE_MIN * 60}
    C[key] = {"t": time.time(), "data": data}
    cache.parent.mkdir(parents=True, exist_ok=True)
    cache.write_text(json.dumps(C))
    return data, r.headers.get("x-requests-remaining")


def credits():
    r = _session.get(f"{API}/sports/", timeout=30)
    if r.status_code in (401, 403):
        raise SystemExit("The Odds API refused the key.")
    return r.headers.get("x-requests-remaining"), r.headers.get("x-requests-used")


def find_event(sport, team):
    events, _ = _get(f"{API}/sports/{SPORT[sport]}/events")
    lg = sport if sport in teams.LEAGUES else None
    ab = teams.find(lg, team) if lg else None
    names = [teams.LEAGUES[lg][ab]] if ab else []
    want = [w for w in (team.lower(), *names) if w]
    hits = []
    for e in events:
        both = f"{e['home_team']} {e['away_team']}".lower()
        if any(w in both for w in want) or (ab and any(n.split()[-1] in both for n in names)):
            hits.append(e)
        elif lg:   # match a team abbreviation to the event's full team names
            if ab and ab in (teams.find(lg, e["home_team"]), teams.find(lg, e["away_team"])):
                hits.append(e)
    hits.sort(key=lambda e: e["commence_time"])
    return hits[0] if hits else None


def _fmt(o):
    return f"{o:+d}" if isinstance(o, int) else str(o)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--sport", choices=sorted(SPORT))
    ap.add_argument("--team", help="either team in the game (abbreviation or name)")
    ap.add_argument("--player")
    ap.add_argument("--stat", help="pickcheck stat key, e.g. pts, reb, pass_yds, rec_yds, sog, k")
    ap.add_argument("--game", choices=["spreads", "totals", "h2h"], help="game market instead of a player prop")
    ap.add_argument("--line", type=float, help="the owner's line, to build the --odds string")
    ap.add_argument("--side", default="over", help="over / under (props, totals) or the team (spreads, h2h)")
    ap.add_argument("--credits", action="store_true")
    a = ap.parse_args(argv)

    if a.credits:
        left, used = credits()
        print(f"Odds API credits: {left} left, {used} used this month")
        return 0
    if not (a.sport and a.team and (a.game or (a.player and a.stat))):
        ap.error("need --sport, --team, and either --player + --stat or --game")
    if a.game:
        market = a.game
    else:
        market = MARKET.get(a.sport, {}).get(a.stat)
        if not market:
            raise SystemExit(f"No Odds API market mapped for {a.sport} '{a.stat}'. Mapped: {sorted(MARKET.get(a.sport, {}))}")

    ev = find_event(a.sport, a.team)
    if not ev:
        raise SystemExit(f"No upcoming {a.sport.upper()} game found for '{a.team}' on The Odds API.")
    start = datetime.fromisoformat(ev["commence_time"].replace("Z", "+00:00"))
    print(f"GAME     {ev['away_team']} @ {ev['home_team']}, {start:%a %b %d %H:%M} UTC")
    d, left = _get(f"{API}/sports/{SPORT[a.sport]}/events/{ev['id']}/odds",
                   {"regions": "us", "markets": market, "oddsFormat": "american"})

    rows = []   # (book, updated, line, side_price, other_price, label)
    for b in d.get("bookmakers", []):
        for m in b.get("markets", []):
            outs = m["outcomes"]
            if a.game:
                if a.game == "h2h":
                    mine = [o for o in outs if a.side.lower() in o["name"].lower() or teams.find(a.sport, a.side) == teams.find(a.sport, o["name"])]
                    other = [o for o in outs if o not in mine]
                    if mine and other:
                        rows.append((b["title"], m["last_update"], None, mine[0]["price"], other[0]["price"], mine[0]["name"]))
                elif a.game == "spreads":
                    mine = [o for o in outs if a.side.lower() in o["name"].lower() or teams.find(a.sport, a.side) == teams.find(a.sport, o["name"])]
                    other = [o for o in outs if o not in mine]
                    if mine and other:
                        rows.append((b["title"], m["last_update"], mine[0].get("point"), mine[0]["price"], other[0]["price"], mine[0]["name"]))
                else:
                    ov = [o for o in outs if o["name"].lower() == "over"]; un = [o for o in outs if o["name"].lower() == "under"]
                    for o in ov:
                        u = [x for x in un if x.get("point") == o.get("point")]
                        if u:
                            s, t = (o, u[0]) if a.side.lower() != "under" else (u[0], o)
                            rows.append((b["title"], m["last_update"], o.get("point"), s["price"], t["price"], s["name"]))
                continue
            by_player = {}
            for o in outs:
                by_player.setdefault(o.get("description", ""), []).append(o)
            best = max(by_player, key=lambda n: name_score(a.player, n), default=None)
            if best is None or name_score(a.player, best) < 0.75:
                continue
            os_ = by_player[best]
            for o in os_:
                nm = o["name"].lower()
                if nm in ("over", "yes"):
                    partner = [x for x in os_ if x["name"].lower() in ("under", "no") and x.get("point") == o.get("point")]
                    side_o, other_o = (o, partner[0] if partner else None)
                    if a.side.lower() in ("under", "no") and partner:
                        side_o, other_o = partner[0], o
                    rows.append((b["title"], m["last_update"], o.get("point"), side_o["price"],
                                 other_o["price"] if other_o else None, f"{best} {side_o['name']}"))

    if not rows:
        if not a.game:
            names = sorted({o.get("description", "") for b in d.get("bookmakers", []) for m in b["markets"] for o in m["outcomes"]})
            print(f"No {market} line found for '{a.player}'. Players with this market posted: {', '.join(names) or 'none'}")
        else:
            print(f"No {market} prices posted yet for this game.")
        print(f"Credits left: {left if left is not None else 'cached answer (no credit used)'}")
        return 1

    print(f"MARKET   {market} — {rows[0][5]}" + (f" (pick side: {a.side})" if a.side else ""))
    for book, upd, line, sp, op, _ in sorted(rows, key=lambda r: (r[2] is None, r[2] or 0, r[0])):
        ln = "" if line is None else (f"{line:+g}" if a.game == "spreads" else f"{line:g}")
        print(f"  {book:<16} {ln:>6}  {_fmt(sp):>5} / {_fmt(op) if op is not None else 'one-sided':>5}   (updated {upd[11:16]} UTC)")
    lines = [r[2] for r in rows if r[2] is not None]
    if lines:
        common = statistics.mode(lines)
        print(f"MOST BOOKS  line {common:g} ({lines.count(common)} of {len(lines)} books)")
    target = a.line if a.line is not None else (statistics.mode(lines) if lines else None)
    at = [r for r in rows if r[2] == target and r[4] is not None] if lines else [r for r in rows if r[4] is not None]
    if at:
        sp = int(statistics.median([r[3] for r in at])); op = int(statistics.median([r[4] for r in at]))
        fair = devig(american_to_prob(sp), american_to_prob(op))
        where = f"at {target:g}" if target is not None else ""
        print(f"FOR PICKCHECK  --odds \"{_fmt(sp)}/{_fmt(op)}\"   (median of {len(at)} books {where}; market no-vig chance {fair:.1%})")
    elif a.line is not None:
        print(f"No book posts {a.line:g} with both sides; nearest lines are above. Run pickcheck at the posted line too.")
    print(f"Credits left: {left if left is not None else 'cached answer (no credit used)'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
