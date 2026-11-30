"""Market prices as a second opinion (nfl-scout, Nov 30, 2026; research/tracks/E_markets_strategy.md).
Two-way de-vig with the power method (shifts more of the margin onto the longshot; multiplicative shown alongside),
and a log-odds blend of the model with the market. At real 2026 NFL prop lines the model alone did no better than the
books' no-vig price and a blend with weight 0.1-0.25 on the model tied the market (research/backtests/P3_realline.md),
so the blend weight defaults to 0.25. Reports show chances only (owner's rule: no EV or price talk in verdict text)."""
from __future__ import annotations

import math
import re

W_MODEL = 0.25


def implied(odds: str) -> float | None:
    """Implied chance from American odds text ('-115', '+105', 'EVEN')."""
    t = str(odds or "").strip().upper().replace("−", "-")
    if t in ("EVEN", "EV", "PK"):
        return 0.5
    if not re.fullmatch(r"[+-]?\d+(\.\d+)?", t):
        return None
    o = float(t)
    if abs(o) < 100:
        return None
    return 100 / (o + 100) if o > 0 else -o / (-o + 100)


def devig(p_side: float, p_other: float, method: str = "power") -> float:
    """Fair chance of the side from both sides' implied chances."""
    if method == "mult":
        return p_side / (p_side + p_other)
    lo, hi = 0.5, 3.0
    for _ in range(80):
        k = (lo + hi) / 2
        lo, hi = (k, hi) if p_side ** k + p_other ** k > 1 else (lo, k)
    return p_side ** k


def blend(p_model: float, p_market: float, w: float = W_MODEL) -> float:
    lg = lambda p: math.log(min(max(p, 1e-6), 1 - 1e-6) / (1 - min(max(p, 1e-6), 1 - 1e-6)))
    return 1 / (1 + math.exp(-(w * lg(p_model) + (1 - w) * lg(p_market))))


def market_section(p_model: float, odds: str):
    """odds = 'SIDE/OTHER' American prices for the pick's side and the opposite side, e.g. '-115/-105'."""
    parts = [x.strip() for x in str(odds).split("/")]
    if len(parts) != 2:
        return [("Market", f"couldn't read odds '{odds}' (use the pick's price / the other side's price, e.g. -115/-105)")]
    a, b = implied(parts[0]), implied(parts[1])
    if a is None or b is None:
        return [("Market", f"couldn't read odds '{odds}'")]
    fair, fair_m = devig(a, b), devig(a, b, "mult")
    pb = blend(p_model, fair)
    return [("Market's chance (no-vig)", f"{fair:.1%} from {parts[0]} / {parts[1]} (power method; {fair_m:.1%} proportional)"),
            ("Model's chance", f"{p_model:.1%} ({(p_model - fair) * 100:+.1f} points vs the market)"),
            ("Blended chance", f"{pb:.1%} (model weight {W_MODEL:.2f}). At real 2026 NFL prop lines the model alone did no better than the "
                               "market and a blend like this one matched it, so read the model as a second opinion.")]
