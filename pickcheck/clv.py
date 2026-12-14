"""Did the market move toward the pick or away from it after we checked it? (line movement up to the close)

    python -m pickcheck.clv                  # every pick logged with --live: market at pick time vs the latest snapshot
    python -m pickcheck.clv --close          # first pull a fresh snapshot for logged picks starting within 3 hours (1 credit each)
    python -m pickcheck.clv --since 2026-12-01

Why it matters: the closing market is the sharpest number there is. Picks whose market moves toward them after they
were made (the line moves past them, or their side's no-vig chance at their line rises) are the best early sign a
process is right; it shows up long before win-loss records mean anything. Reported as line and chance movement only
(owner's rule: no EV or value talk).

Picks are logged to logs/picks.jsonl by `python -m pickcheck "<pick>" --live` and `python -m pickcheck.parlay ... --market`.
Snapshots are every fresh Odds API pull, in logs/odds_snapshots.jsonl.
"""
from __future__ import annotations

import argparse
import json
import statistics
from datetime import datetime, timedelta, timezone

from .common import ROOT, american_to_prob
from .findname import same_person
from .pricing import devig

PICKS_LOG = ROOT / "logs" / "picks.jsonl"
SNAP_LOG = ROOT / "logs" / "odds_snapshots.jsonl"
EXCHANGE_KEYS = {"kalshi", "novig", "prophetx", "polymarket", "betopenly", "sporttrade"}


def _now():
    return datetime.now(timezone.utc)


def _ts(s):
    return datetime.fromisoformat(s.replace("Z", "+00:00"))


def log_pick(sport, pick, event, market, player, side, line, team, model, market_chance):
    """One line per checked pick (called by --live and the parlay's --market)."""
    PICKS_LOG.parent.mkdir(exist_ok=True)
    rec = dict(at=_now().isoformat(timespec="seconds"), sport=sport, pick=pick, event=event["id"], start=event["start"],
               game=f"{event['away']} @ {event['home']}", market=market, player=player or "", side=side, line=line,
               team=team, model=round(model, 4) if model is not None else None,
               market_chance=round(market_chance, 4) if market_chance is not None else None)
    with open(PICKS_LOG, "a") as fh:
        fh.write(json.dumps(rec) + "\n")


def _read(p):
    if not p.exists():
        return []
    out = []
    for line in p.read_text().splitlines():
        try:
            out.append(json.loads(line))
        except Exception:
            pass
    return out


def _side_rows(snap, pk):
    """(book, line, side_price, other_price) for the pick's side in one snapshot."""
    rows = [dict(zip(snap["cols"], r)) for r in snap["rows"]]
    side = (pk["side"] or "").lower()
    out = []
    if pk["market"] in ("spreads", "h2h"):
        t = pk.get("team") or side
        from .odds import _same_team
        mine = [r for r in rows if _same_team(pk["sport"], t, r["name"])]
        for r in mine:
            other = [o for o in rows if o["book"] == r["book"] and o["name"] != r["name"]]
            if other:
                out.append((r["book"], r["point"], r["price"], other[0]["price"]))
        return out
    want_player = pk["player"]
    cand = rows if not want_player else [r for r in rows if r["player"] and same_person(want_player, r["player"])]
    over_names = ("over", "yes")
    for r in cand:
        if r["name"].lower() not in over_names:
            continue
        u = [x for x in cand if x["book"] == r["book"] and x["point"] == r["point"] and x["name"].lower() in ("under", "no")
             and x["player"] == r["player"]]
        if not u:
            continue
        if side in ("under", "no"):
            out.append((r["book"], r["point"], u[0]["price"], r["price"]))
        else:
            out.append((r["book"], r["point"], r["price"], u[0]["price"]))
    return out


def _state(snap, pk):
    """Consensus line (sportsbooks) and the pick side's no-vig chance at the pick's own line in one snapshot."""
    rows = _side_rows(snap, pk)
    books = [r for r in rows if r[0] not in EXCHANGE_KEYS]
    if not books:
        return None
    lines = [r[1] for r in books if r[1] is not None]
    cons = statistics.mode(lines) if lines else None
    fairs = []
    for b, ln, sp, op in books:
        if (pk["line"] is None or ln == pk["line"]) and sp is not None and op is not None:
            o = american_to_prob(sp) + american_to_prob(op)
            if 0.97 <= o <= 1.2:
                fairs.append(devig(american_to_prob(sp), american_to_prob(op)))
    return dict(at=snap["at"], line=cons, chance=statistics.median(fairs) if fairs else None, n=len(fairs))


def _fav_line_move(pk, old, new):
    """Line movement in the pick's favour (positive = the market moved toward the pick)."""
    if old is None or new is None:
        return None
    side = (pk["side"] or "").lower()
    if pk["market"] == "spreads":
        return old - new             # a team's handicap shrinking (+6 -> +4.5) means the market likes it more
    if side in ("under", "no"):
        return old - new
    return new - old


def report(since=None):
    picks = _read(PICKS_LOG)
    snaps = _read(SNAP_LOG)
    if since:
        picks = [p for p in picks if p["at"] >= since]
    if not picks:
        return "No picks logged yet: run picks with --live (or the parlay with --market) and they're tracked from then on."
    L, moves = [], []
    seen = set()
    for pk in picks:
        key = (pk["event"], pk["market"], pk["player"], pk["side"], pk["line"])
        if key in seen:
            continue
        seen.add(key)
        rel = sorted([s for s in snaps if s["event"] == pk["event"] and s["market"] == pk["market"]], key=lambda s: s["at"])
        before = [s for s in rel if s["at"] <= pk["at"]]
        first = before[-1] if before else (rel[0] if rel else None)
        pre_start = [s for s in rel if s["at"] <= pk["start"]]
        last = pre_start[-1] if pre_start else None
        L.append(f"{pk['pick']}  [{pk['game']}]  checked {pk['at'][5:16].replace('T', ' ')} UTC")
        if not first or not last or first is last:
            L.append("   only one snapshot so far: run --close shortly before the start to capture the closing market")
            continue
        a, b = _state(first, pk), _state(last, pk)
        if not a or not b:
            L.append("   couldn't read this pick's market in the snapshots")
            continue
        closed = _ts(pk["start"]) - _ts(last["at"]) <= timedelta(minutes=90)
        mv = _fav_line_move(pk, a["line"], b["line"])
        dc = (b["chance"] - a["chance"]) if a["chance"] is not None and b["chance"] is not None else None
        when = "close" if closed else f"latest ({last['at'][5:16].replace('T', ' ')} UTC)"
        line_txt = f"line {a['line']:g} -> {b['line']:g}" if a["line"] is not None and b["line"] is not None else "line n/a"
        at_txt = f"at {pk['line']:g}" if pk.get("line") is not None else "(moneyline)"
        ch_txt = (f"your side {at_txt}: {a['chance']:.1%} -> {b['chance']:.1%} ({dc * 100:+.1f} pts)" if dc is not None
                  else "chance at your line: n/a")
        toward = (dc is not None and dc > 0.005) or (mv is not None and mv > 0)
        away = (dc is not None and dc < -0.005) or (mv is not None and mv < 0)
        verdict = "moved TOWARD the pick" if toward and not away else ("moved AWAY from the pick" if away and not toward else "flat / mixed")
        L.append(f"   pick time -> {when}: {line_txt}; {ch_txt}  => {verdict}")
        if dc is not None:
            moves.append((dc, closed))
    if moves:
        closes = [d for d, c in moves if c]
        allv = [d for d, _ in moves]
        L.append("")
        L.append(f"SUMMARY  {len(allv)} picks with two snapshots: average move {statistics.mean(allv) * 100:+.1f} pts at the pick's line; "
                 f"{sum(d > 0.005 for d in allv)} toward, {sum(d < -0.005 for d in allv)} away")
        if closes:
            L.append(f"         to the close ({len(closes)}): average {statistics.mean(closes) * 100:+.1f} pts")
    return "\n".join(L)


def close_pull(hours=3.0):
    """Fresh snapshot for each logged pick whose game starts within `hours` (1 credit per market per game)."""
    from . import odds as O
    picks = _read(PICKS_LOG)
    now = _now()
    done, msgs = set(), []
    for pk in picks:
        start = _ts(pk["start"])
        if not (now < start <= now + timedelta(hours=hours)):
            continue
        key = (pk["event"], pk["market"])
        if key in done:
            continue
        done.add(key)
        ev = dict(id=pk["event"], home_team=pk["game"].split(" @ ")[1], away_team=pk["game"].split(" @ ")[0], commence_time=pk["start"])
        try:
            d, left, fresh = O._get(f"{O.API}/sports/{O.SPORT[pk['sport']]}/events/{pk['event']}/odds",
                                    {"regions": "us", "markets": pk["market"], "oddsFormat": "american"}, ttl_min=10)
            if fresh:
                O._snapshot(pk["sport"], ev, pk["market"], d)
            msgs.append(f"snapshot {pk['game']} {pk['market']}: {'fresh' if fresh else 'cached (<10 min old)'}; credits left {left}")
        except Exception as e:
            msgs.append(f"snapshot {pk['game']} {pk['market']} failed: {e}")
    return "\n".join(msgs) or f"no logged picks start within {hours:g} hours"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--close", action="store_true", help="pull fresh snapshots for picks starting within --hours first")
    ap.add_argument("--hours", type=float, default=3.0)
    ap.add_argument("--since", help="only picks checked on/after this date (YYYY-MM-DD)")
    a = ap.parse_args(argv)
    if a.close:
        print(close_pull(a.hours))
        print()
    print(report(a.since))


if __name__ == "__main__":
    main()
