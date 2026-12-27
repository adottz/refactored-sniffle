"""The books' own numbers for Premier League player props (The Odds API, US books).

    python -m pickcheck.soccer.epl_lines --hours 14 --max-credits 15      # 1 credit per market per match, 5 markets

Markets: anytime scorer, shots on target, shots, to assist, to be carded. Many books post only the "yes" price (scorer,
cards, often assists), so the no-vig chance is estimated: the yes chance divided by the usual yes+no total. That total is the
median of the books posting both sides of the same market in the same pull when there are enough of them, else DEFAULT_SUM.
Every pull is saved to logs/scans/eplbook_*.json, so a rebuild is free (load()), and to the odds snapshot log."""
from __future__ import annotations

import argparse
import glob
import json
import statistics

import pandas as pd

from .. import odds as O
from ..common import ROOT, american_to_prob
from ..pricing import devig

MARKETS = {"player_goal_scorer_anytime": "goals", "player_shots_on_target": "sot", "player_shots": "shots", "player_assists": "assists",
           "player_to_receive_card": "card"}
DEFAULT_SUM = {"goals": 1.12, "sot": 1.08, "shots": 1.08, "assists": 1.12, "card": 1.12}
SKIP = {"novig", "polymarket", "kalshi", "prophetx", "betopenly"}


def _line(stat, o):
    p = o.get("point")
    if p is None:
        return 0.5
    p = float(p)
    return p - 0.5 if p == int(p) else p          # "1+" posted as 1


def parse(d):
    """One event response -> [dict(player, stat, line, market, books, one_sided, bk)]"""
    two, one = {}, {}
    for b in d.get("bookmakers", []):
        if b["key"] in SKIP:
            continue
        for m in b.get("markets", []):
            st = MARKETS.get(m["key"])
            if not st:
                continue
            by = {}
            for o in m["outcomes"]:
                nm, sd = o.get("description") or "", str(o["name"]).lower()
                if not nm:                        # some books put the player in "name" on yes-only markets
                    nm, sd = o["name"], "yes"
                by.setdefault((nm, _line(st, o)), {})["yes" if sd in ("yes", "over") else "no"] = o["price"]
            for (nm, ln), x in by.items():
                if "yes" not in x:
                    continue
                y = american_to_prob(x["yes"])
                if "no" in x:
                    n = american_to_prob(x["no"])
                    if 0.97 <= y + n <= 1.25:
                        two.setdefault((nm, st, ln), []).append((b["key"], devig(y, n), y + n))
                        continue
                one.setdefault((nm, st, ln), []).append((b["key"], y))
    sums = {}
    for (nm, st, ln), v in two.items():
        sums.setdefault(st, []).extend(z[2] for z in v)
    out = []
    for k in sorted(set(two) | set(one)):
        nm, st, ln = k
        s = statistics.median(sums[st]) if len(sums.get(st, [])) >= 10 else DEFAULT_SUM[st]
        t, u = two.get(k, []), one.get(k, [])
        fairs = [z[1] for z in t] or [min(0.97, y / s) for _, y in u]
        bk = [[b, ln, round(p, 3)] for b, p, _ in t] + [[b, ln, round(min(0.97, y / s), 3)] for b, y in u]
        out.append(dict(player=nm, stat=st, line=ln, market=round(statistics.median(fairs), 4), books=len(t) or len(u), one_sided=not t, bk=bk))
    return out


def pull(hours=14.0, max_credits=15, log=print):
    ev, _, _ = O._get(f"{O.API}/sports/soccer_epl/events", ttl_min=60)
    now = pd.Timestamp.now(tz="UTC")
    todo = [e for e in ev if now < pd.Timestamp(e["commence_time"]) <= now + pd.Timedelta(hours=hours)]
    rows, spent, left = [], 0, None
    for e in todo:
        if spent + len(MARKETS) > max_credits:
            log(f"credit cap {max_credits}: {e['home_team']} v {e['away_team']} not pulled")
            continue
        try:
            d, rem, fresh = O._get(f"{O.API}/sports/soccer_epl/events/{e['id']}/odds",
                                   {"regions": "us", "markets": ",".join(MARKETS), "oddsFormat": "american"}, ttl_min=60)
        except Exception as x:
            log(f"{e['home_team']} v {e['away_team']}: {x}")
            continue
        if fresh:
            left = rem
            got = {m["key"] for b in d.get("bookmakers", []) for m in b["markets"]}
            spent += len(got)
            for mk in sorted(got):
                O._snapshot("epl", e, mk, dict(d, bookmakers=[dict(b, markets=[m for m in b["markets"] if m["key"] == mk]) for b in d["bookmakers"]]))
        P = parse(d)
        rows += [dict(r, home=e["home_team"], away=e["away_team"], start=e["commence_time"]) for r in P]
        log(f"{e['home_team']} v {e['away_team']}: {len(P)} player lines, " + ", ".join(f"{s} {sum(1 for r in P if r['stat'] == s)}" for s in MARKETS.values()))
    if rows and spent:
        f = ROOT / "logs" / "scans" / f"eplbook_{now:%Y%m%d_%H%M}.json"
        f.write_text(json.dumps(dict(sport="eplbook", at=now.isoformat(), rows=rows), separators=(",", ":")))
        log(f"saved {f.name}; about {spent} credits used, {left} left")
    return rows


def load(max_age_h=30.0):
    """Every saved line for matches still to come; a later pull of the same match wins."""
    now, by = pd.Timestamp.now(tz="UTC"), {}
    for f in sorted(glob.glob(str(ROOT / "logs" / "scans" / "eplbook_*.json"))):
        s = json.load(open(f))
        if now - pd.Timestamp(s["at"]) > pd.Timedelta(hours=max_age_h):
            continue
        new = {}
        for r in s["rows"]:
            if pd.Timestamp(r["start"]) > now:
                new.setdefault((r["home"], r["away"]), []).append(dict(r, at=s["at"]))
        by.update(new)
    return [r for v in by.values() for r in v]


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--hours", type=float, default=14.0)
    ap.add_argument("--max-credits", type=int, default=15)
    a = ap.parse_args()
    pull(a.hours, a.max_credits)
