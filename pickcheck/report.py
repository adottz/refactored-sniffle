"""Render a Verdict as a plain-text / markdown report."""
from __future__ import annotations

from .common import MARKET_AT, MODEL_AT, YES_AT, Verdict

ICON = {"ok": "✓", "warn": "!", "fail": "✗"}


def _fmt(v):
    if isinstance(v, float):
        return f"{v:.3f}" if abs(v) < 1 else f"{v:.1f}"
    return str(v)


def render(v: Verdict) -> str:
    L = []
    L.append(f"PICK     {v.pick}")
    L.append(f"GAME     {v.game}")
    L.append(f"VERDICT  {v.verdict} — {v.headline().split(': ', 1)[-1]}")
    lose = v.p_lose if v.p_lose is not None else 1 - v.p_win - v.p_push
    odds = f"win {v.p_win:.1%}"
    if v.p_push > 0.0005:
        odds += f" · push {v.p_push:.1%}"
    odds += f" · lose {lose:.1%}"
    L.append(f"MODEL    {odds} (our model alone)" if v.real is not None else f"CHANCE   {odds}")
    if v.result:
        L.append(f"RESULT   {v.result}")
    for title, rows in v.sections:
        L.append("")
        L.append(title.upper())
        if rows and isinstance(rows[0], str):          # a pre-formatted table
            L.extend("  " + r for r in rows)
            continue
        w = max((len(str(a)) for a, _ in rows), default=0)
        for a, b in rows:
            L.append(f"  {str(a).ljust(w)}  {_fmt(b)}")
    if v.record:
        L.append("")
        L.append("HOW THIS MODEL HAS DONE (walk-forward: every game predicted using only earlier data)")
        r = v.record
        if r.get("summary"):
            L.append("  " + r["summary"])
        bands = r.get("bands") or []
        if bands:
            L.append("  model said      picks   won    hit rate")
            for b in bands:
                L.append(f"  {b['lo']:.0%}-{b['hi']:.0%}".ljust(18) + f"{b['n']:>5}   {round(b['n'] * b['hit']):>5}    {b['hit']:.1%}")
        if r.get("yes_record"):
            L.append("  " + r["yes_record"])
        if r.get("real_lines"):
            L.append("  " + r["real_lines"])
    if v.checks:
        L.append("")
        L.append("CHECKS")
        for c in v.checks:
            L.append(f"  {ICON.get(c.level, '-')} {c.text}")
    if v.model:
        L.append("")
        L.append("MODEL")
        L.append("  " + v.model)
    L.append("")
    L.append(f"Rule: YES when the books and the model both have it at {MARKET_AT:.0%}+ and every check passes; with no book price, the model "
             f"alone has to be at {YES_AT:.0%}+ (model bar with a price: {MODEL_AT:.0%}). Real chance = 3 parts books, 1 part model.")
    return "\n".join(L)
