"""Parlay check: each leg's chance (model, market, blend), how legs from the same game are linked, and the chance
they all hit.

    python -m pickcheck.parlay "DK Metcalf under 45.5 receiving yards" "Steelers +6 vs Jaguars" "Stephen Curry over 23.5 points"
    python -m pickcheck.parlay LEG LEG LEG --market               # pull each leg's market price (1 credit a leg, cached 20 min)
    python -m pickcheck.parlay "Curry over 23.5 points @ -111/-115" "Steelers +6 vs Jaguars @ -110/-110" --price=+600

How the joint chance is worked out:
  * each leg's own chance comes from the system (the same run as `python -m pickcheck`), and, with --market or --odds,
    from the books' no-vig price and the 0.25 model / 0.75 market blend the real-line tests support;
  * legs from different games are independent;
  * legs from the same game are linked by how those outcomes moved together in past games (pickcheck/corr.py:
    the pair's own shared games blended with all similar pairs league-wide);
  * the chance that every leg hits comes from a Gaussian copula with those links (400,000 simulated games).
The book's parlay price (--price) is turned into the chance it implies, margin included, for comparison. Chances only:
no EV or value talk (owner's rule).
"""
from __future__ import annotations

import argparse
import math
import re
import sys

import numpy as np

from . import corr as C
from .__main__ import dispatch
from .parse import parse
from .pricing import blend, devig, implied

GAME_RE = re.compile(r"\b([A-Z]{2,4}) @ ([A-Z]{2,4})\b")


def _logit(p):
    p = min(max(p, 1e-6), 1 - 1e-6)
    return math.log(p / (1 - p))


def chance_at(res, line):
    """Market chance at the owner's line: posted, or between two posted lines (log-odds interpolation)."""
    a = res.get("at_line")
    if a and (line is None or a["line"] == line):
        return a["fair"], f"median of {a['n_books']} books"
    lad = sorted((res.get("ladder") or {}).items())
    lo = [(l, p) for l, p in lad if l < line]
    hi = [(l, p) for l, p in lad if l > line]
    if lo and hi:
        (l0, p0), (l1, p1) = lo[-1], hi[0]
        w = (line - l0) / (l1 - l0)
        q = _logit(p0) + w * (_logit(p1) - _logit(p0))
        return 1 / (1 + math.exp(-q)), f"between the posted {l0:g} and {l1:g}"
    return None, "line not posted"


PRICE_RE = re.compile(r"\s@\s*((?:[+-]?\d{3,5})|EVEN)\s*/\s*((?:[+-]?\d{3,5})|EVEN)\s*$", re.I)


class Leg:
    def __init__(self, text, sport=None):
        m = PRICE_RE.search(text)
        self.odds = f"{m.group(1)}/{m.group(2)}" if m else None      # "Curry over 23.5 points @ -111/-115"
        text = PRICE_RE.sub("", text).strip()
        self.text = text
        self.p = parse(text, sport)
        self.err = self.p.get("error")
        self.v = None
        self.teams = None
        self.model = None
        self.market = None
        self.market_note = ""
        self.cleg = None
        self.sign = 1
        self.player = None
        self.date = None

    @property
    def sport(self):
        return self.p.get("sport")

    def run(self, date=None):
        if self.err:
            return
        self.date = date
        try:
            self.v = dispatch(self.p, date)
        except SystemExit as e:
            self.err = str(e)
            return
        except Exception as e:      # say what failed, keep the other legs
            self.err = f"{type(e).__name__}: {e}"
            return
        self.model = self.v.p_decided
        m = GAME_RE.search(self.v.game or "")
        self.teams = (m.group(1), m.group(2)) if m else None
        p = self.p
        from .marketview import canonical_player
        self.player = canonical_player(self.v.pick, p.get("player")) if p.get("market") == "prop" else None
        side = (p.get("side") or "").lower()
        if p["market"] == "prop":
            self.sign = -1 if side in ("under", "no") else 1
        elif p["market"] in ("total", "team_total"):
            self.sign = -1 if side == "under" else 1
        else:
            self.sign = 1                       # spread / moneyline: oriented to the picked team
        if self.sport in ("nba", "nfl") and self.teams:
            try:
                if p["market"] == "prop":
                    self.cleg = C.player_leg(self.sport, self.player, p["stat"], teams=list(self.teams))
                elif p["market"] in C.GAME_VARS:
                    self.cleg = C.game_leg(p["market"], p.get("team"))
            except Exception as e:
                self.cleg = None
                self.market_note = f"links unavailable ({type(e).__name__})"

    def set_market(self, odds=None, pull=False):
        if self.err or self.model is None:
            return
        if odds:
            a, b = [implied(x) for x in odds.split("/")] if "/" in odds else (None, None)
            if a is None or b is None:
                self.market_note = f"couldn't read odds '{odds}'"
                return
            self.market, self.market_note = devig(a, b), f"from {odds}"
            return
        if not pull or self.sport not in ("nba", "nfl", "nhl", "mlb") or not self.teams:
            return
        from . import odds as O
        p = self.p
        kw = dict(opp=self.teams[0], date=getattr(self, "date", None))       # both teams + date pin the right game
        try:
            if p["market"] == "prop":
                res = O.lookup(self.sport, self.teams[1], player=self.player, stat=p["stat"], side=p.get("side", "over"), line=p.get("line"), **kw)
            elif p["market"] == "total":
                res = O.lookup(self.sport, self.teams[1], game="total", side=p.get("side", "over"), line=p.get("line"), **kw)
            elif p["market"] in ("spread", "moneyline"):
                res = O.lookup(self.sport, self.teams[1], game=p["market"], side=p.get("team"), line=p.get("line"), **kw)
            else:
                self.market_note = "no market pull for this market type"
                return
        except Exception as e:
            self.market_note = f"market pull failed ({type(e).__name__}: {e})"
            return
        if not res["ok"]:
            self.market_note = res.get("error") or "no market"
            return
        line = p.get("line")
        if p["market"] == "moneyline":
            line = None
        self.market, self.market_note = chance_at(res, line)
        try:
            from .clv import log_pick
            log_pick(self.sport, self.v.pick, res["event"], res["market"], p.get("player"),
                     p.get("team") if p["market"] in ("spread", "moneyline") else p.get("side"), p.get("line"),
                     p.get("team"), self.model, self.market)
        except Exception:
            pass

    @property
    def blended(self):
        if self.model is None:
            return None
        return blend(self.model, self.market) if self.market is not None else self.model


def same_game(a, b):
    return a.sport == b.sport and a.teams and b.teams and set(a.teams) == set(b.teams)


def analyze(legs, price=None):
    ok = [L for L in legs if not L.err and L.model is not None]
    k = len(ok)
    R = np.eye(k)
    links = []
    for i in range(k):
        for j in range(i + 1, k):
            a, b = ok[i], ok[j]
            if not same_game(a, b):
                continue
            if a.cleg is None or b.cleg is None:
                links.append((i, j, 0.0, dict(relation="same game, no measured link (treated as independent)")))
                continue
            ca, cb = a.cleg, b.cleg
            if ca.get("kind") == "player" and cb.get("kind") == "player" and ca["pid"] == cb["pid"] and ca["stat"] == cb["stat"]:
                r, info = 0.999, dict(relation="same player, same stat (one number decides both legs)")
            else:
                try:
                    r, info = C.pair_r(a.sport, ca, cb)
                except Exception as e:      # a data problem in the links must not sink the whole parlay
                    r, info = 0.0, dict(relation=f"same game, link couldn't be measured ({type(e).__name__}): treated as independent")
            R[i, j] = R[j, i] = r
            links.append((i, j, r, info))
    signs = [L.sign for L in ok]
    out = dict(legs=ok, links=links, R=R)
    if k == 0:
        return out
    for label, ps in (("model", [L.model for L in ok]),
                      ("market", [L.market for L in ok]),
                      ("blend", [L.blended for L in ok])):
        if any(p is None or p != p for p in ps) or (label == "blend" and not any(L.market is not None for L in ok)):
            out[label] = None
            continue
        indep = float(np.prod(ps))
        joint = C.joint_chance(ps, signs, R) if k > 1 else ps[0]
        out[label] = dict(indep=indep, joint=joint)
    if price:
        out["price_implied"] = implied(price)
    if k >= 3:
        main = "blend" if out.get("blend") else "model"
        weakest = min(range(k), key=lambda i: (ok[i].blended if main == "blend" else ok[i].model))
        keep = [i for i in range(k) if i != weakest]
        ps = [ok[i].blended if main == "blend" else ok[i].model for i in keep]
        out["drop_weakest"] = (weakest, C.joint_chance(ps, [signs[i] for i in keep], R[np.ix_(keep, keep)]))
    return out


def render(legs, res):
    L = []
    bad = [x for x in legs if x.err]
    L.append(f"PARLAY   {len(legs)} legs" + (f" ({len(bad)} couldn't be checked)" if bad else ""))
    for n, x in enumerate(legs, 1):
        if x.err:
            L.append(f"  {n}. {x.text}\n       couldn't check: {x.err}")
            continue
        fails = [c.text for c in x.v.checks if c.level == "fail"]
        mk = f"market {x.market:.1%} ({x.market_note})" if x.market is not None else (f"market: {x.market_note}" if x.market_note else "market: not pulled")
        L.append(f"  {n}. {x.v.pick}  [{x.v.game}]")
        L.append(f"       model {x.model:.1%} ({x.v.verdict})   {mk}   blend {x.blended:.1%}")
        if fails:
            L.append(f"       FAILS A CHECK: {fails[0]}")
        if x.market is not None and abs(x.model - x.market) >= 0.10:
            L.append(f"       WARNING: model and market {abs(x.model - x.market) * 100:.0f} points apart. Real-line tests found the "
                     "model alone doesn't beat books: re-check news and inputs before trusting the model here.")
    ok = res["legs"]
    num = {id(x): n for n, x in enumerate(legs, 1)}          # leg numbers as listed above (errored legs included)
    if not ok:
        L.append("No leg could be checked, so there is nothing to combine. Fix the legs above (name, line, sport) and rerun.")
        return "\n".join(L)
    if res["links"]:
        L.append("SAME-GAME LINKS (how these outcomes moved together in past games)")
        for i, j, r, info in res["links"]:
            a, b = ok[i], ok[j]
            dir_ = r * a.sign * b.sign
            effect = "help each other" if dir_ > 0.05 else ("work against each other" if dir_ < -0.05 else "close to independent")
            detail = ""
            if "n_pool" in info:
                own = f"their own {info['n_pair']} games r {info['r_pair']:+.2f}; " if info.get("n_pair") else ""
                detail = f" ({own}similar pairs r {info['r_pool']:+.2f} over {info['n_pool']:,})"
            L.append(f"  legs {num[id(a)]}+{num[id(b)]}: {info['relation']}, r {r:+.2f}{detail} -> as bet, they {effect}")
    else:
        L.append("SAME-GAME LINKS  none (every leg is from a different game: treated as independent)")
    L.append("CHANCE ALL LEGS HIT" + (f" (only the {len(ok)} legs that could be checked: the real parlay's chance is lower)"
                                      if len(ok) < len(legs) else ""))
    for label, name in (("model", "Model"), ("market", "Market (no-vig)"), ("blend", "Blend (0.25 model)")):
        v = res.get(label)
        if v:
            part = " [model used for legs with no price]" if label == "blend" and any(x.market is None for x in ok) else ""
            L.append(f"  {name:<20} {v['joint']:.1%}   (if the legs were independent: {v['indep']:.1%}){part}")
        else:
            L.append(f"  {name:<20} needs every leg's market price (--market or --odds)")
    if res.get("price_implied"):
        L.append(f"  Book's parlay price implies {res['price_implied']:.1%} (its margin included)")
    if res.get("drop_weakest"):
        w, pj = res["drop_weakest"]
        L.append(f"  Without the weakest leg (#{num[id(ok[w])]} {ok[w].v.pick}): {pj:.1%}")
    L.append("READ THIS WAY: real-line tests found the market at least as good as the model, so the market and blend rows are")
    L.append("the realistic ones; a 10+ point model-vs-market gap on a leg is a warning, not an edge.")
    return "\n".join(L)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("legs", nargs="+", help="each leg in plain words, quoted")
    ap.add_argument("--sport", help="force a sport for every leg (rarely needed)")
    ap.add_argument("--date", help="game date YYYY-MM-DD when a leg isn't the team's next game")
    ap.add_argument("--odds", help='per-leg prices, comma-separated, in leg order, e.g. --odds="-,+120/-140,-111/-115" '
                                    '("-" skips a leg). Or put the price in the leg: "Curry over 23.5 points @ -111/-115"')
    ap.add_argument("--market", action="store_true", help="pull each leg's price from The Odds API (1 credit a leg, cached 20 min)")
    ap.add_argument("--price", help="the book's parlay price, American (e.g. --price=+600)")
    a = ap.parse_args(argv)
    legs = [Leg(t, a.sport) for t in a.legs]
    given = [o.strip() for o in a.odds.split(",")] if a.odds else []
    for n, x in enumerate(legs):
        x.run(a.date)
        o = x.odds or (given[n] if n < len(given) else None)
        o = o if o and o != "-" else None
        x.set_market(odds=o, pull=a.market and not o)
    res = analyze(legs, a.price)
    print(render(legs, res))
    return 0


if __name__ == "__main__":
    sys.exit(main())
