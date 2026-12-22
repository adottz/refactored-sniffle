"""The model's standing lean against the books, taken out (Dec 22, 2026; research/lean_tests.py).

Books set a player line near his middle, so over a whole slate the market's chance of the over averages about 50%. When
the model says 43% on 154 receptions lines in one day, that is not 154 opinions: it is one bias. (Books only post lines
for players in a healthy, settled role; the NFL engine still counts the games he left early or barely played, so it runs
low on every receiver.) So for each stat the average gap between the model and the market, in log-odds, is measured on
this slate's lines plus the last two weeks' (at half weight) and subtracted from every line of that stat. A player the
model likes more than the rest of the slate still stands out; the shared tilt is gone.

It uses prices only, never results, so it can't be fit to what happened. On the graded real lines (Dec 14-20):
    NFL  567 lines  Brier 0.2592 -> 0.2550 (market 0.2451); better in 100% of game-by-game resamples
    NBA  970 lines  Brier 0.2558 -> 0.2551 (better in 89%), 0.2542 with the daily self-check of nba/selfcheck.py (97%);
                    the market 0.2497

`scan` measures it on every slate, restates that slate's rows (model_raw keeps the untouched number) and saves the leans to
calibration/lean.json. The command line (check_prop) applies the saved ones, so a pick typed in chat matches the apps.
"""
from __future__ import annotations

import contextlib
import datetime as dt
import glob
import json
import math

from .common import ROOT, load_cal, save_cal
from .pricing import blend

HIST_DAYS, HIST_W, K, CAP = 14, 0.5, 15.0, 0.8     # history window and weight, shrink (in lines), cap on one line's gap (log-odds)
MAX_AGE_DAYS = 10                                  # a saved lean older than this isn't trusted
_OFF = False


def _lg(p):
    p = min(max(float(p), 0.02), 0.98)
    return math.log(p / (1 - p))


def shift(p, lean):
    """The chance of the over with the lean (log-odds, + = the model runs high on overs) taken out."""
    if not lean or p is None or not 0 < p < 1:
        return p
    return 1 / (1 + math.exp(-(math.log(p / (1 - p)) - lean)))


def shift3(over, push, under, lean):
    """The same for (over, push, under): the push share stays, the decided part moves."""
    d = over + under
    if not lean or d <= 0:
        return over, push, under
    o = shift(over / d, lean) * d
    return o, push, d - o


@contextlib.contextmanager
def off():
    """Raw model chances inside (what a scan measures the lean from)."""
    global _OFF
    prev, _OFF = _OFF, True
    try:
        yield
    finally:
        _OFF = prev


def _key(r, when):
    return (str(when)[:10], r.get("player"), r.get("stat"))


def _history(sport, now, skip):
    """[(stat, gap)] for lines posted in the last two weeks, one per player, stat and day, today's own lines left out."""
    out, cut = {}, now - dt.timedelta(days=HIST_DAYS)
    for f in sorted(glob.glob(str(ROOT / "logs" / "scans" / f"{sport}_[0-9]*.json"))):
        try:
            s = json.load(open(f))
        except Exception:
            continue
        for r in s.get("rows", []):
            m, k = r.get("model_raw", r.get("model")), r.get("market")
            when = r.get("start") or s.get("at")
            if m is None or k is None or not when:
                continue
            t = dt.datetime.fromisoformat(when.replace("Z", "+00:00"))
            if cut <= t and _key(r, when) not in skip:
                out[_key(r, when)] = (r["stat"], max(-CAP, min(CAP, _lg(m) - _lg(k))))
    return list(out.values())


def measure(sport, rows, now=None):
    """{stat: dict(lean, n, n_hist)} from this slate's rows (raw model chance in 'model_raw', else 'model') and history."""
    now = now or dt.datetime.now(dt.timezone.utc)
    rows = [r for r in rows if r.get("market") is not None and r.get("model") is not None and r.get("stat") != "atd"]
    hist = _history(sport, now, {_key(r, r.get("start") or now.isoformat()) for r in rows})
    S = {}
    for r in rows:
        x = S.setdefault(r["stat"], [0.0, 0.0, 0, 0])
        x[0] += max(-CAP, min(CAP, _lg(r.get("model_raw", r["model"])) - _lg(r["market"]))); x[1] += 1; x[2] += 1
    for stat, d in hist:
        x = S.setdefault(stat, [0.0, 0.0, 0, 0])
        x[0] += HIST_W * d; x[1] += HIST_W; x[3] += 1
    return {k: dict(lean=round(a / (n + K), 4), n=c, n_hist=h) for k, (a, n, c, h) in S.items()}


def restate(row, L):
    """Take the lean out of one line's row, in place: model, blend and gap move; model_raw keeps the untouched chance."""
    x = (L or {}).get(row.get("stat"))
    raw = row.get("model_raw", row.get("model"))
    if raw is None or row.get("market") is None:
        return row
    row["model_raw"] = raw
    row["model"] = shift(raw, x["lean"]) if x else raw
    row["blend"], row["gap"] = blend(row["model"], row["market"]), row["model"] - row["market"]
    return row


def compose(platt, lean):
    """The apps' per-stat calibration [a, b] (chance = sigmoid(a * logit(p) + b)) with the lean folded in."""
    if not lean:
        return platt
    a, b = platt or (1.0, 0.0)
    return [round(float(a), 6), round(float(b) - float(lean), 6)]


def save(sport, L):
    c = load_cal("lean") or {}
    c[sport] = dict(at=dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"), stats=dict((c.get(sport) or {}).get("stats") or {}, **L))
    save_cal("lean", c)


def saved(sport):
    """The last saved leans {stat: dict} (empty when there are none, or they're stale)."""
    c = (load_cal("lean") or {}).get(sport) or {}
    try:
        age = dt.datetime.now(dt.timezone.utc) - dt.datetime.fromisoformat(c["at"])
    except (KeyError, ValueError):
        return {}
    return c.get("stats") or {} if age <= dt.timedelta(days=MAX_AGE_DAYS) else {}


def get(sport, stat):
    """The lean check_prop takes out for one stat (0 inside `off()`, for stats without posted lines, or when stale)."""
    return 0.0 if _OFF else float((saved(sport).get(stat) or {}).get("lean") or 0.0)


def text(lean, stat_label):
    """One plain line for the report, or None when it's too small to matter."""
    if abs(lean) < 0.02:
        return None
    pts = abs(shift(0.5, lean) - 0.5) * 100
    return f"the model runs {pts:.0f} point{'s' if round(pts) != 1 else ''} {'high' if lean > 0 else 'low'} on {stat_label} overs across recent slates; taken out"


def history(G):
    """Graded rows (grade.grade_scans) -> the model's chance as the app states it now. Scans before Dec 22, 2026 saved only the
    untouched number, so the lean is taken out of them the same way: that slate's lines plus the two weeks before it, prices only."""
    import numpy as np
    import pandas as pd
    out = G["model"].astype(float).copy()
    raw = G["raw"] if "raw" in G else pd.Series(np.nan, index=G.index)
    old = raw.isna() & G.market.notna() & (G.stat != "atd")
    if not old.any():
        return out
    base = raw.fillna(G["model"]).astype(float)
    gap = pd.Series([max(-CAP, min(CAP, _lg(a) - _lg(b))) if b == b and b is not None else np.nan for a, b in zip(base, G.market)], index=G.index)
    day = pd.to_datetime(G.date)
    for (sp, d, st), ix in G[old].groupby(["sport", "date", "stat"]).groups.items():
        d0 = pd.Timestamp(d)
        h = (G.sport == sp) & (G.stat == st) & (day < d0) & (day >= d0 - pd.Timedelta(days=HIST_DAYS)) & gap.notna()
        ln = (gap.loc[ix].sum() + HIST_W * gap[h].sum()) / (len(ix) + HIST_W * int(h.sum()) + K)
        out.loc[ix] = [shift(p, ln) for p in base.loc[ix]]
    return out
