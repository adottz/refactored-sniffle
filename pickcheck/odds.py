"""Current line and both sides' prices at every US book, from The Odds API (free plan: 500 credits a month).

    python -m pickcheck.odds --sport nba --team MEM --player "Ty Jerome" --stat pts --line 21.5 --side over
    python -m pickcheck.odds --sport nfl --team KC --player "Patrick Mahomes" --stat pass_yds
    python -m pickcheck.odds --sport nba --team MEM --game spreads --side MEM       # or totals / h2h
    python -m pickcheck.odds --sport nba --team MEM --player "..." --stat pts --exchanges   # + Kalshi/Novig etc. (2 credits)
    python -m pickcheck.odds --credits                                                # credits left (free call)

Cost: the event list and --credits are free; one market for one game costs 1 credit per region (all books in that
region at once; --exchanges adds the exchange region). Answers are cached for 20 minutes, so re-running the same pick
costs nothing. The key is a network secret on the environment (x-api-key header, added by the proxy): no key lives in
this code or in an environment variable.

The market's chance is the median of each book's own no-vig chance at the owner's line (power method), which is
steadier than de-vigging one median price. Books posting a different line, or a no-vig chance 4+ points off the rest,
are flagged. Every fresh pull is appended to logs/odds_snapshots.jsonl (the whole market for that game), which the
line-movement tracker (python -m pickcheck.clv) reads, and which slowly builds a real-line history for testing.
"""
from __future__ import annotations

import argparse
import json
import statistics
import sys
import time
from datetime import datetime, timedelta, timezone

from . import teams
from .common import ROOT, _session, american_to_prob, path
from .findname import best_match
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
GAME_MARKET = {"spread": "spreads", "total": "totals", "moneyline": "h2h", "spreads": "spreads", "totals": "totals", "h2h": "h2h"}
EXCHANGES = {"Kalshi", "Novig", "ProphetX", "Polymarket", "BetOpenly", "Sporttrade"}
CACHE_MIN = 20
SNAP_LOG = ROOT / "logs" / "odds_snapshots.jsonl"


def _now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def _cache_key(url, params):
    return (url + "?" + "&".join(f"{k}={v}" for k, v in sorted(dict(params or {}).items()))).replace(API, "")


def _cache():
    try:
        return json.loads(path("odds", "cache.json").read_text())
    except Exception:
        return {}


def is_cached(url, params=None, ttl_min=CACHE_MIN):
    """True when _get would answer from the cache (no credit spent)."""
    hit = _cache().get(_cache_key(url, params))
    return bool(hit and time.time() - hit["t"] < ttl_min * 60)


def _get(url, params=None, ttl_min=CACHE_MIN):
    """GET with a file cache; returns (json, credits_remaining or None if cached, fresh: bool)."""
    params = dict(params or {})
    key = _cache_key(url, params)
    cache = path("odds", "cache.json")
    C = _cache()
    hit = C.get(key)
    if hit and time.time() - hit["t"] < ttl_min * 60:
        return hit["data"], None, False
    r = _session.get(url, params=params, timeout=30)
    if r.status_code in (401, 403):
        raise RuntimeError(f"The Odds API refused the request ({r.status_code}): the key on the environment is missing or wrong.")
    if r.status_code == 422:
        raise RuntimeError(f"The Odds API says this market isn't offered here ({r.text[:200]}).")
    if r.status_code == 429:
        raise RuntimeError("The Odds API: out of credits for this month, or too many requests. Credits reset monthly.")
    r.raise_for_status()
    data = r.json()
    C = {k: v for k, v in C.items() if time.time() - v["t"] < 24 * 3600}
    C[key] = {"t": time.time(), "data": data}
    cache.parent.mkdir(parents=True, exist_ok=True)
    cache.write_text(json.dumps(C))
    return data, r.headers.get("x-requests-remaining"), True


def credits():
    r = _session.get(f"{API}/sports/", timeout=30)
    if r.status_code in (401, 403):
        raise RuntimeError("The Odds API refused the key.")
    return r.headers.get("x-requests-remaining"), r.headers.get("x-requests-used")


def events(sport):
    ev, _, _ = _get(f"{API}/sports/{SPORT[sport]}/events", ttl_min=60)
    return ev


def _abbr(sport, name):
    return teams.find(sport, name) if (sport in teams.LEAGUES and name) else None


def _start(e):
    return datetime.fromisoformat(e["commence_time"].replace("Z", "+00:00"))


def find_event(sport, team, opp=None, date=None):
    """The game for `team` (and `opp` when given), matched by team identity, never by substring ('NE' is inside
    'Tennessee'). With `date` (YYYY-MM-DD, ET) the game on that date; otherwise the next one that hasn't started
    (or the one in progress when nothing is upcoming)."""
    want = {x for x in (_abbr(sport, team), _abbr(sport, opp)) if x}
    hits = []
    for e in events(sport):
        if want:
            if want <= {_abbr(sport, e["home_team"]), _abbr(sport, e["away_team"])}:
                hits.append(e)
        elif team.strip().lower() in (e["home_team"].lower(), e["away_team"].lower()):
            hits.append(e)
    if not hits and not want and len(team.strip()) >= 4:          # soccer names without a table: "Man City"
        hits = [e for e in events(sport) if team.strip().lower() in f"{e['home_team']} {e['away_team']}".lower()]
    if date:
        hits = [e for e in hits if (_start(e) - timedelta(hours=5)).date().isoformat() == str(date)[:10]]
    hits.sort(key=_start)
    now = datetime.now(timezone.utc)
    upcoming = [e for e in hits if _start(e) > now]
    return (upcoming or hits or [None])[0]


def _snapshot(sport, ev, market, d):
    """Append the whole market for this game to the snapshot log (one line per fresh pull)."""
    rows = []
    for b in d.get("bookmakers", []):
        for m in b.get("markets", []):
            for o in m["outcomes"]:
                rows.append([b["key"], o.get("description", ""), o["name"], o.get("point"), o["price"], m.get("last_update", "")[11:16]])
    if not rows:
        return
    SNAP_LOG.parent.mkdir(exist_ok=True)
    with open(SNAP_LOG, "a") as fh:
        fh.write(json.dumps(dict(at=_now(), sport=sport, event=ev["id"], start=ev["commence_time"],
                                 game=f"{ev['away_team']} @ {ev['home_team']}", market=market,
                                 cols=["book", "player", "name", "point", "price", "upd"], rows=rows)) + "\n")


def _same_team(sport, side, name):
    """Is the outcome `name` (a full team name) the team the pick is on? By team identity, never by substring
    ('no' would otherwise match 'Minnesota', 'det' 'Detroit'... and 'nets' 'Hornets')."""
    if sport in teams.LEAGUES:
        a, b = teams.find(sport, side), teams.find(sport, name)
        if a and b:
            return a == b
    return side.strip().lower() == name.strip().lower()


def _fair(sp, op):
    return devig(american_to_prob(sp), american_to_prob(op))


def _devig_n(probs):
    """Power-method no-vig chances for n outcomes (3-way soccer moneyline): find k with sum(p^k) = 1."""
    lo, hi = 0.5, 3.0
    for _ in range(80):
        k = (lo + hi) / 2
        lo, hi = (k, hi) if sum(p ** k for p in probs) > 1 else (lo, k)
    return [p ** k for p in probs]


def to_american(p):
    """Chance -> American price (the median of prices is taken in chance space: -105 and +100 average to -102,
    not to the impossible '-2')."""
    p = min(max(float(p), 1e-4), 1 - 1e-4)
    return int(round(-100 * p / (1 - p))) if p >= 0.5 else int(round(100 * (1 - p) / p))


ONE_SIDED_MARKETS = ("player_anytime_td", "player_goal_scorer_anytime")


def lookup(sport, team, player=None, stat=None, game=None, side="over", line=None, exchanges=False, event=None,
           opp=None, date=None):
    """Structured market for one leg. game: 'spread'/'total'/'moneyline' (or the API's names); otherwise a player prop.
    team/opp: the game's teams (opp optional); date: YYYY-MM-DD (ET) when it isn't the next game.
    Returns dict(ok, error, event, market, rows, common_line, target_line, at_line, ladder, ladder_src, outliers,
    credits_left). Consensus, the ladder's book lines and the price string use sportsbooks only; exchanges are kept
    separate (fair_exchanges) and fill ladder lines no book posts (marked)."""
    out = dict(ok=False, error=None, rows=[], outliers=[], credits_left=None, at_line=None)
    if game:
        market = GAME_MARKET.get(game)
        if not market:
            out["error"] = f"unknown game market {game}"
            return out
    else:
        market = MARKET.get(sport, {}).get(stat)
        if not market:
            out["error"] = f"no Odds API market mapped for {sport} '{stat}'"
            return out
    try:
        ev = event or find_event(sport, team, opp, date)
    except Exception as e:                   # network or API trouble: report it, never crash the caller
        out["error"] = f"couldn't list games on The Odds API ({type(e).__name__}: {str(e)[:120]})"
        return out
    if not ev:
        out["error"] = f"no {sport.upper()} game found for '{team}'" + (f" vs '{opp}'" if opp else "") + \
                       (f" on {date}" if date else "") + " on The Odds API"
        return out
    out["event"] = dict(id=ev["id"], home=ev["home_team"], away=ev["away_team"], start=ev["commence_time"])
    out["market"] = market
    regions = "us,us_ex" if exchanges else "us"
    try:
        d, left, fresh = _get(f"{API}/sports/{SPORT[sport]}/events/{ev['id']}/odds",
                              {"regions": regions, "markets": market, "oddsFormat": "american"})
    except Exception as e:
        out["error"] = str(e) if isinstance(e, RuntimeError) else f"price pull failed ({type(e).__name__}: {str(e)[:120]})"
        return out
    if fresh:
        _snapshot(sport, ev, market, d)
    out["credits_left"] = left
    side = (side or "over").lower()
    rows = []
    for b in d.get("bookmakers", []):
        for m in b.get("markets", []):
            outs = m["outcomes"]
            upd = m.get("last_update", "")
            if market in ("h2h", "spreads"):
                mine = [o for o in outs if _same_team(sport, side, o["name"])]
                other = [o for o in outs if o not in mine]
                if mine and len(other) == 1:
                    rows.append(dict(book=b["title"], updated=upd, line=mine[0].get("point"), sp=mine[0]["price"],
                                     op=other[0]["price"], label=mine[0]["name"]))
                elif mine and len(other) == 2 and market == "h2h":       # 3-way (soccer: win / draw / win)
                    probs = [american_to_prob(o["price"]) for o in [mine[0]] + other]
                    ok3 = 0.97 <= sum(probs) <= 1.25
                    rows.append(dict(book=b["title"], updated=upd, line=None, sp=mine[0]["price"], op=None,
                                     label=mine[0]["name"] + " (3-way)", fair=_devig_n(probs)[0] if ok3 else None,
                                     stale=not ok3))
            elif market == "totals":
                ov = [o for o in outs if o["name"].lower() == "over"]; un = [o for o in outs if o["name"].lower() == "under"]
                for o in ov:
                    u = [x for x in un if x.get("point") == o.get("point")]
                    if u:
                        s, t = (u[0], o) if side == "under" else (o, u[0])
                        rows.append(dict(book=b["title"], updated=upd, line=o.get("point"), sp=s["price"], op=t["price"], label=s["name"]))
            else:
                by_player = {}
                for o in outs:
                    by_player.setdefault(o.get("description", ""), []).append(o)
                names = list(by_player)
                i = best_match(player, names)          # strict: a near-name (Aaron Jones for Aaron Rodgers) never passes
                if i is None:
                    continue
                best = names[i]
                for o in by_player[best]:
                    if o["name"].lower() not in ("over", "yes"):
                        continue
                    partner = [x for x in by_player[best] if x["name"].lower() in ("under", "no") and x.get("point") == o.get("point")]
                    s, t = o, (partner[0] if partner else None)
                    if side in ("under", "no"):
                        if not partner:
                            continue
                        s, t = partner[0], o
                    rows.append(dict(book=b["title"], updated=upd, line=o.get("point"), sp=s["price"],
                                     op=t["price"] if t else None, label=f"{best} {s['name']}"))
    for r in rows:
        r["exchange"] = r["book"] in EXCHANGES
        if "fair" in r:                        # 3-way rows come priced
            continue
        r["fair"] = None
        r["stale"] = False
        if r["op"] is not None:
            over_round = american_to_prob(r["sp"]) + american_to_prob(r["op"])
            if abs(r["sp"]) >= 5000 or abs(r["op"]) >= 5000 or not (0.97 <= over_round <= 1.20):
                r["stale"] = True          # placeholder or crossed prices (thin exchange books): not used
            else:
                r["fair"] = _fair(r["sp"], r["op"])
    out["rows"] = rows
    if not rows:
        if not game:
            names = sorted({o.get("description", "") for b in d.get("bookmakers", []) for m in b["markets"] for o in m["outcomes"]})
            out["error"] = f"no {market} line found for '{player}'" + (f"; posted: {', '.join(names)}" if names else "; nothing posted yet")
        else:
            out["error"] = f"no {market} prices posted yet for this game"
        return out
    books = [r for r in rows if not r["exchange"]]
    exch = [r for r in rows if r["exchange"]]
    lines = [r["line"] for r in books if r["line"] is not None] or [r["line"] for r in exch if r["line"] is not None]
    out["common_line"] = statistics.mode(lines) if lines else None
    if market in ONE_SIDED_MARKETS or market == "h2h":
        target = None                          # yes/no and moneyline markets have no line
    else:
        target = line if line is not None else out["common_line"]
    out["target_line"] = target
    at = [r for r in books if (target is None or r["line"] == target) and r["fair"] is not None]
    at_ex = [r for r in exch if (target is None or r["line"] == target) and r["fair"] is not None]
    src = at or at_ex                          # sportsbooks first; exchanges only when no book posts this line
    if src:
        fairs = [r["fair"] for r in src]
        med = statistics.median(fairs)
        two = [r for r in src if r["op"] is not None]
        out["at_line"] = dict(line=target, n_books=len(src), fair=med, source="books" if at else "exchanges",
                              sp=to_american(statistics.median(american_to_prob(r["sp"]) for r in two)) if two else None,
                              op=to_american(statistics.median(american_to_prob(r["op"]) for r in two)) if two else None,
                              fair_exchanges=statistics.median(r["fair"] for r in at_ex) if at_ex else None,
                              low=min(fairs), high=max(fairs))
        out["outliers"] = [r for r in at if abs(r["fair"] - med) >= 0.04]
    out["outliers"] += [r for r in books if r["line"] is not None and out["common_line"] is not None and r["line"] != out["common_line"]]
    lad_b, lad_x = {}, {}
    for r in rows:
        if r["fair"] is not None and r["line"] is not None:
            (lad_x if r["exchange"] else lad_b).setdefault(r["line"], []).append(r["fair"])
    ladder = {ln: statistics.median(v) for ln, v in lad_b.items()}
    src_of = {ln: "books" for ln in ladder}
    for ln, v in lad_x.items():                # exchange prices only fill lines no sportsbook posts
        if ln not in ladder:
            ladder[ln] = statistics.median(v)
            src_of[ln] = "exchanges"
    out["ladder"] = dict(sorted(ladder.items()))
    out["ladder_src"] = src_of
    out["ok"] = True
    return out


def _fmt(o):
    return f"{int(o):+d}" if o is not None else "one-sided"


def render(res, spreads=False):
    L = []
    ev = res.get("event")
    if ev:
        start = datetime.fromisoformat(ev["start"].replace("Z", "+00:00"))
        L.append(f"GAME     {ev['away']} @ {ev['home']}, {start:%a %b %d %H:%M} UTC")
    if not res["ok"]:
        L.append(f"MARKET   {res.get('error')}")
        L.append(f"Credits left: {res['credits_left'] if res['credits_left'] is not None else 'cached answer (no credit used)'}")
        return "\n".join(L)
    L.append(f"MARKET   {res['market']} — {res['rows'][0]['label']}")
    for r in sorted(res["rows"], key=lambda r: (r["line"] is None, r["line"] or 0, r["book"])):
        ln = "" if r["line"] is None else (f"{r['line']:+g}" if spreads else f"{r['line']:g}")
        fair = f"{r['fair']:.1%}" if r["fair"] is not None else ("stale" if r.get("stale") else "  -  ")
        ex = " (exchange)" if r["exchange"] else ""
        L.append(f"  {r['book']:<16} {ln:>6}  {_fmt(r['sp']):>5} / {_fmt(r['op']):>9}   no-vig {fair}   (updated {r['updated'][11:16]} UTC){ex}")
    if res.get("common_line") is not None:
        nb = [r for r in res["rows"] if not r["exchange"]]
        n = sum(1 for r in nb if r["line"] == res["common_line"])
        L.append(f"MOST BOOKS  line {res['common_line']:g} ({n} of {len(nb)} sportsbooks)")
    a = res.get("at_line")
    if a:
        ex = f"; exchanges {a['fair_exchanges']:.1%}" if a.get("fair_exchanges") is not None and a.get("source") == "books" else ""
        where = f"at {a['line']:g}" if a["line"] is not None else ""
        who = "sportsbooks" if a.get("source") == "books" else "exchange quotes (no sportsbook posts this line)"
        L.append(f"MARKET CHANCE  {a['fair']:.1%} (median no-vig of {a['n_books']} {who} {where}; range {a['low']:.1%}-{a['high']:.1%}{ex})")
        if a.get("sp") is not None and a.get("op") is not None:
            L.append(f"FOR PICKCHECK  --odds \"{_fmt(a['sp'])}/{_fmt(a['op'])}\"  (median prices, taken in chance space)")
    elif res.get("target_line") is not None:
        L.append(f"No book posts {res['target_line']:g} with both sides; see the lines above.")
    offs = {r["book"] for r in res["outliers"]}
    if offs:
        L.append(f"OFF-MARKET  {', '.join(sorted(offs))} (different line, or 4+ points away from the other books)")
    lad = res.get("ladder") or {}
    srcs = res.get("ladder_src") or {}
    if len(lad) >= 3:
        L.append("MARKET LADDER  " + "  ".join(f"{ln:g}{'*' if srcs.get(ln) == 'exchanges' else ''}: {p:.0%}" for ln, p in lad.items())
                 + "   (no-vig chance of the pick side at each line; * = exchange quotes only)")
    L.append(f"Credits left: {res['credits_left'] if res['credits_left'] is not None else 'cached answer (no credit used)'}")
    return "\n".join(L)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--sport", choices=sorted(SPORT))
    ap.add_argument("--team", help="either team in the game (abbreviation or name)")
    ap.add_argument("--player")
    ap.add_argument("--stat", help="pickcheck stat key, e.g. pts, reb, pass_yds, rec_yds, sog, k")
    ap.add_argument("--game", choices=["spreads", "totals", "h2h", "spread", "total", "moneyline"], help="game market instead of a player prop")
    ap.add_argument("--line", type=float, help="the owner's line")
    ap.add_argument("--side", default="over", help="over / under (props, totals) or the team (spreads, h2h)")
    ap.add_argument("--exchanges", action="store_true", help="also pull exchange prices (Kalshi, Novig...): +1 credit")
    ap.add_argument("--credits", action="store_true")
    a = ap.parse_args(argv)
    if a.credits:
        left, used = credits()
        print(f"Odds API credits: {left} left, {used} used this month")
        return 0
    if not (a.sport and a.team and (a.game or (a.player and a.stat))):
        ap.error("need --sport, --team, and either --player + --stat or --game")
    res = lookup(a.sport, a.team, a.player, a.stat, a.game, a.side, a.line, a.exchanges)
    print(render(res, spreads=(a.game in ("spreads", "spread"))))
    return 0 if res["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
