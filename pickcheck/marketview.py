"""The live market next to the model, for one pick (python -m pickcheck "<pick>" --live).

Pulls the price from The Odds API (1 credit, cached 20 minutes; --exchanges adds Kalshi/Novig-type exchanges for one more
credit), then shows:
  * the market's no-vig chance at the owner's line (median of the books' own no-vig chances), the range, off-market books;
  * the model's chance and the gap in points (10+ is flagged: real-line tests found the model alone doesn't beat books);
  * the 0.25 model / 0.75 market blend;
  * a ladder: model vs market at every posted line near the owner's;
  * where each side puts the middle of the outcome (the line where over and under are even), so a gap reads in
    points/yards, not just percent.
Chances only (owner's rule: no EV or value talk).
"""
from __future__ import annotations

import copy
import math
import re

from .pricing import W_MODEL, blend

GAME_RE = re.compile(r"\b([A-Z]{2,4}) @ ([A-Z]{2,4})\b")
GAP_WARN = 0.10


def _logit(p):
    p = min(max(p, 1e-6), 1 - 1e-6)
    return math.log(p / (1 - p))


def _even_line(points):
    """Line where the 'over'-side chance crosses 50%, by log-odds interpolation over (line, chance) points."""
    pts = sorted(points)
    for (l0, p0), (l1, p1) in zip(pts, pts[1:]):
        if (p0 - 0.5) * (p1 - 0.5) <= 0 and p0 != p1:
            w = (_logit(0.5) - _logit(p0)) / (_logit(p1) - _logit(p0))
            return l0 + w * (l1 - l0)
    return None


def _model_at(p, line, date):
    from .__main__ import dispatch
    q = copy.deepcopy(p)
    q["line"] = line
    try:
        return dispatch(q, date).p_decided
    except (Exception, SystemExit):
        return None


def canonical_player(pick_text, fallback=None):
    """The player's name as the model resolved it ('Steph Curry' typed -> 'Stephen Curry' in the verdict's pick)."""
    m = re.match(r"^(.*?)\s+(?:over|under)\s+[\d.]+", pick_text or "", re.I)
    if m:
        return m.group(1).strip()
    m = re.match(r"^(.*?)\s+anytime", pick_text or "", re.I)
    return m.group(1).strip() if m else fallback


def market_view(p, v, date=None, exchanges=False):
    from . import odds as O
    from .parlay import chance_at
    rows = []
    m = GAME_RE.search(v.game or "")
    if not m:
        return [("Market", "couldn't tell which game this is, so no price was pulled")]
    away, home = m.group(1), m.group(2)
    sport, mk, side, line = p.get("sport"), p.get("market"), (p.get("side") or "over"), p.get("line")
    if sport not in ("nba", "nfl", "nhl", "mlb"):
        return [("Market", f"live prices are wired for NBA, NFL, NHL and MLB; not {sport}")]
    kw = dict(exchanges=exchanges, opp=away, date=date)          # both teams + date pin the right game
    if mk == "prop":
        res = O.lookup(sport, home, player=canonical_player(v.pick, p["player"]), stat=p["stat"], side=side, line=line, **kw)
    elif mk in ("spread", "moneyline"):
        res = O.lookup(sport, home, game=mk, side=p.get("team"), line=line, **kw)
    elif mk == "total":
        res = O.lookup(sport, home, game="total", side=side, line=line, **kw)
    else:
        return [("Market", f"no live price wired for {mk}")]
    if not res["ok"]:
        return [("Market", res.get("error") or "no market"),
                ("Credits left", res["credits_left"] if res["credits_left"] is not None else "cached (no credit used)")]
    fair, how = chance_at(res, None if mk == "moneyline" else line)
    if fair is not None:
        v.market = fair                    # a YES needs the market at 55%+ on the pick's side (common.MARKET_AT)
    try:                                   # track the pick for line-movement checks (python -m pickcheck.clv)
        from .clv import log_pick
        log_pick(sport, v.pick, res["event"], res["market"], p.get("player"),
                 p.get("team") if mk in ("spread", "moneyline") else side, line, p.get("team"), v.p_decided, fair)
    except Exception:
        pass
    books = ", ".join(f"{r['book']} {r['line'] if r['line'] is not None else ''} {int(r['sp']):+d}/{int(r['op']):+d}".replace("  ", " ")
                      for r in res["rows"] if not r["exchange"] and r["op"] is not None)
    rows.append(("Books", books or "none with both sides"))
    pm = v.p_decided
    if fair is None:
        rows.append(("Market's chance", f"not available{f' at {line:g}' if line is not None else ''} ({how})"))
    else:
        a = res.get("at_line") or {}
        rng = f"; books range {a['low']:.1%}-{a['high']:.1%}" if a and a.get("line") == line else ""
        ex = f"; exchanges {a['fair_exchanges']:.1%}" if a.get("fair_exchanges") is not None and a.get("line") == line else ""
        rows.append(("Market's chance (no-vig)", f"{fair:.1%} ({how}{rng}{ex})"))
        gap = pm - fair
        warn = ("  WARNING: 10+ points apart. Real-line tests found the model alone doesn't beat book lines, so treat "
                "the gap as a reason to re-check news and inputs, not as an edge.") if abs(gap) >= GAP_WARN else ""
        rows.append(("Model's chance", f"{pm:.1%} ({gap * 100:+.1f} points vs the market){warn}"))
        rows.append(("Blended chance", f"{blend(pm, fair):.1%} (model weight {W_MODEL:.2f}, the weight real-line tests support)"))
        if a and a.get("sp") is not None and a.get("line") == line:
            rows.append(("Price used", f'--odds "{a["sp"]:+d}/{a["op"]:+d}" (median at {line:g})'))
    offs = sorted({r["book"] for r in res["outliers"] if not r["exchange"]})
    if offs:
        rows.append(("Off-market books", ", ".join(offs) + " (a different line, or 4+ points from the rest)"))

    # ladder: model vs market at the posted lines nearest the owner's line (props, totals and spreads)
    lad = res.get("ladder") or {}
    srcs = res.get("ladder_src") or {}
    if mk != "moneyline" and line is not None and lad:
        near = sorted(lad, key=lambda l: abs(l - line))[:5]
        cells, mpts, kpts = [], [], []
        for ln in sorted(near):
            pmod = pm if ln == line else _model_at(p, ln, date)
            pmk = lad[ln]
            if pmod is None:
                continue
            cells.append(f"{ln:g}{'*' if srcs.get(ln) == 'exchanges' else ''}: {pmod:.0%} / {pmk:.0%}")
            over_side = side in ("over", "yes") or mk == "spread"
            mpts.append((ln, pmod if over_side else 1 - pmod))
            kpts.append((ln, pmk if over_side else 1 - pmk))
        if cells:
            star = " (* = exchange quotes only)" if any(srcs.get(ln) == "exchanges" for ln in near) else ""
            rows.append(("Ladder (model / market)", " · ".join(cells) + star))
        if mk != "spread":
            em, ek = _even_line(mpts), _even_line(kpts)
            if em is not None or ek is not None:
                rows.append(("Where over/under is even", f"model {em:.1f}" if em is not None else "model: outside the posted lines")
                            if ek is None else ("Where over/under is even",
                                                (f"model {em:.1f}, " if em is not None else "model: outside the posted lines, ") + f"market {ek:.1f}"))
    rows.append(("Credits left", res["credits_left"] if res["credits_left"] is not None else "cached (no credit used)"))
    return rows
