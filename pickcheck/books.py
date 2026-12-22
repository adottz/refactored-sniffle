"""Every book's own number for each player line, from the pull a scan already pays for (no extra credits).

The scan used to keep only the number most books post. But books hang different numbers on the same player (LeBron's
rebounds on Dec 21, 2026: 5.5 at DraftKings, 6.5 at FanDuel), and which side makes sense depends on the number you can get.

    bk      one entry per book: [book, its main number, its no-vig chance of the over there]
    ladder  the market's chance of the over at every number a book posts two ways (Bovada posts a ladder): [[line, over], ...]

Tested on 1,505 graded player lines, Dec 14-20, 2026 (research/books_tests.py): a number that sticks out is NOT a bargain. In the NBA
the side the rest of the market favoured at an off number hit 52% of 195 (it "should" have been 59%); in the NFL 58% of 131.
So the app shows every number and the chance there, and never sells the odd one out as an edge."""
from __future__ import annotations

import json

from .common import ROOT, american_to_prob
from .pricing import devig

NAMES = {"draftkings": "DraftKings", "fanduel": "FanDuel", "betmgm": "BetMGM", "betrivers": "BetRivers", "williamhill_us": "Caesars",
         "fanatics": "Fanatics", "espnbet": "theScore Bet", "hardrockbet": "Hard Rock", "bet365": "bet365", "ballybet": "Bally Bet",
         "betparx": "betPARX", "fliff": "Fliff", "betonlineag": "BetOnline", "bovada": "Bovada", "betus": "BetUS", "lowvig": "LowVig",
         "mybookieag": "MyBookie"}
SKIP = {"novig", "polymarket", "kalshi", "prophetx", "betopenly"}      # exchanges: thin, and often one-sided


def _fair(over, under):
    a, b = american_to_prob(over), american_to_prob(under)
    return devig(a, b) if 0.97 <= a + b <= 1.2 else None


def _collect(rows):
    """rows: (book, player, 'over'/'under', line, price) -> {player: dict(bk, ladder)}"""
    by = {}
    for b, pl, sd, ln, pr in rows:
        if b in SKIP or ln is None or pr is None:
            continue
        by.setdefault(pl, {}).setdefault(b, {}).setdefault(float(ln), {})[sd] = float(pr)
    out = {}
    for pl, books in by.items():
        bk, ladder = [], {}
        for b, lines in books.items():
            two = [(ln, _fair(x["over"], x["under"])) for ln, x in lines.items() if "over" in x and "under" in x]
            two = [(ln, p) for ln, p in two if p is not None]
            if not two:
                continue
            ln, p = min(two, key=lambda z: abs(z[1] - 0.5))
            bk.append([b, ln, round(p, 3)])
            if len(two) > len(ladder):
                ladder = {ln: round(p, 3) for ln, p in two}
        if bk:
            order = list(NAMES)
            bk.sort(key=lambda z: order.index(z[0]) if z[0] in order else 99)
            out[pl] = dict(bk=bk, ladder=sorted(map(list, ladder.items())) if len(ladder) >= 3 else None)
    return out


def from_event(d, market):
    """One Odds API event response -> {player: dict(bk, ladder)} for this market."""
    rows = []
    for b in d.get("bookmakers", []):
        for m in b.get("markets", []):
            if m["key"] == market:
                rows += [(b["key"], o.get("description", ""), o["name"].lower(), o.get("point"), o.get("price")) for o in m["outcomes"]]
    return _collect(rows)


def backfill(props, sport):
    """Fill bk and ladder on board rows that don't have them yet, from the saved snapshots (free): the last pull of each game."""
    from . import odds as O
    todo = [r for r in props if not r.get("bk") and r.get("stat") in O.MARKET[sport]]
    if not todo:
        return 0
    want = {(r["game"], O.MARKET[sport][r["stat"]]) for r in todo}
    snap = {}
    with open(ROOT / "logs" / "odds_snapshots.jsonl") as f:
        for line in f:
            s = json.loads(line)
            k = (s.get("game"), s.get("market"))
            if s.get("sport") == sport and k in want and any(r["game"] == s["game"] and r["start"] == s["start"] for r in todo):
                ix = {c: i for i, c in enumerate(s["cols"])}
                snap[k] = _collect([(x[ix["book"]], x[ix["player"]], str(x[ix["name"]]).lower(), x[ix["point"]], x[ix["price"]]) for x in s["rows"]])
    n = 0
    for r in todo:
        e = (snap.get((r["game"], O.MARKET[sport][r["stat"]])) or {}).get(r["player"])
        if e:
            r.update(e)
            n += 1
    return n
