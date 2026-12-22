"""The NBA model checks itself (Dec 22, 2026; research/nba_tests16_selfcheck.py).

Every build compares this season's earlier projections with what the players then did, and scales today's per-minute
rates by what it finds. It started from the owner's complaint about LeBron James on Dec 21 (over 5.5 rebounds leaned yes,
he had 5; over 6.5 assists leaned no, he had 9): in 2023-24, 2024-25 and 2025-26 the projections were right at every size,
but in 2026-27 role players score 5-10% less than projected, rebounds run 3-5% low and top passers' assists run high.

For each stat, player-games are split by the size of the projection (small / middle / big; assists also by whether he
started his last game). In each group:
    ratio = (what they got + S) / (what was projected at the minutes they actually played + S)
over the season's games before the date, a game 21 days old counting half. S pulls the ratio toward 1 while there is
little data. `gate` (rebounds, threes) only lets a ratio through as far as it stands clear of its own noise, so in a
season with no drift it stays near 1. Minutes are left alone: the minutes model has its own tested adjustments.

Strictly walk-forward: only games before the check's date. Nothing here is fit on results from other seasons.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

MIN_PROJ, MIN_PREV = 12.0, 5
CFG = {
    "pts": dict(edges=(8.0, 14.0), half=21, shrink=1500.0, gate=0.0, split=False),
    "reb": dict(edges=(3.2, 5.8), half=21, shrink=1000.0, gate=1.0, split=False),
    "ast": dict(edges=(2.0, 4.2), half=21, shrink=400.0, gate=0.0, split=True),
}
SIZE = ("small", "middle", "big")


def cell(mu, started, cfg):
    """Group index for projections `mu` (and the started-last-game flag, for stats that split on it)."""
    t = np.digitize(np.asarray(mu, float), cfg["edges"])
    return t * 2 + (np.asarray(started, float) > 0).astype(int) if cfg["split"] else t


def n_cells(cfg):
    return 6 if cfg["split"] else 3


def _ratio(a, p, v, cfg):
    """Shrunk ratio per group from decayed sums: got (a), projected (p), and the variance of what they got (v)."""
    s = cfg["shrink"]
    with np.errstate(divide="ignore", invalid="ignore"):
        lr = np.log((a + s) / (p + s))
        if cfg["gate"]:
            se = np.sqrt(v) / np.where(p > 0, p, np.nan)
            keep = np.clip(1 - (cfg["gate"] * se / np.where(lr == 0, np.nan, lr)) ** 2, 0, 1)
            lr = lr * np.nan_to_num(keep)
    return np.exp(np.nan_to_num(lr))


def usable(G, season):
    """This season's regular-season games with a projection worth checking."""
    return G[(G.season == season) & (G.season_type == 2) & (G.n_prev >= MIN_PREV) & (G.min_proj >= MIN_PROJ)]


def table(G, K, season, asof):
    """{stat: dict(ratio=[...], n=[player-games], raw=[got / projected, last 21 days])} from games before `asof`.
    G: the engine's rows with rates attached (pickcheck.nba.props.rates); K: its fitted dispersions."""
    asof = pd.Timestamp(asof)
    g = usable(G, season)
    g = g[g.date < asof]
    out = {}
    for stat, cfg in CFG.items():
        nc = n_cells(cfg)
        if g.empty:
            out[stat] = dict(ratio=[1.0] * nc, n=[0] * nc, raw=[None] * nc)
            continue
        mu = (g["rate_" + stat] * g.min_proj * g["f_" + stat]).values
        at = (g["rate_" + stat] * g["min"] * g["f_" + stat]).values          # at the minutes he actually played
        c = cell(mu, g.last_start.values, cfg)
        age = (asof - g.date).dt.days.values
        w = 0.5 ** (age / cfg["half"])
        s = lambda x: np.bincount(c, weights=x, minlength=nc)
        r = _ratio(s(w * g[stat].values), s(w * at), s(w * w * (at + at * at / K[stat])), cfg)
        rec = age <= 21
        with np.errstate(divide="ignore", invalid="ignore"):
            raw = s(rec * g[stat].values) / s(rec * at)
        out[stat] = dict(ratio=[round(float(x), 4) for x in r], n=[int(x) for x in np.bincount(c[rec], minlength=nc)],
                         raw=[round(float(x), 3) if np.isfinite(x) else None for x in raw])
    return out


def factor(tab, stat, mu, started):
    """(multiplier on the per-minute rate, short note) for one player's projection."""
    t = (tab or {}).get(stat)
    if not t:
        return 1.0, None
    cfg = CFG[stat]
    i = int(cell([mu], [started], cfg)[0])
    m = float(t["ratio"][i])
    if abs(m - 1) < 0.005:
        return m, None
    size = SIZE[i // 2 if cfg["split"] else i] + (" (starters)" if cfg["split"] and i % 2 else " (bench)" if cfg["split"] else "")
    raw = t["raw"][i]
    return m, (f"x{m:.3f} self-check: {size} {stat} projections have come in {abs(raw - 1):.0%} {'under' if raw < 1 else 'over'} "
               f"the last 3 weeks ({t['n'][i]} player-games)") if raw is not None else f"x{m:.3f} self-check"


def walk(G, K, season, stat, cfg=None):
    """Every row's ratio as it stood that morning (for the research test): the same sums, rolled day by day."""
    cfg = cfg or CFG[stat]
    g = usable(G, season).sort_values("date")
    nc = n_cells(cfg)
    mu = (g["rate_" + stat] * g.min_proj * g["f_" + stat]).values
    at = (g["rate_" + stat] * g["min"] * g["f_" + stat]).values
    c = cell(mu, g.last_start.values, cfg)
    day = (g.date - g.date.min()).dt.days.values
    D = int(day.max()) + 1
    A, P, V = (np.zeros((D, nc)) for _ in range(3))
    np.add.at(A, (day, c), g[stat].values); np.add.at(P, (day, c), at); np.add.at(V, (day, c), at + at * at / K[stat])
    q = 0.5 ** (1 / cfg["half"])
    a, p, v = np.zeros(nc), np.zeros(nc), np.zeros(nc)
    R = np.ones((D, nc))
    for i in range(D):                 # sums as of the morning of day i: a game d days old counts q ** d
        R[i] = _ratio(a, p, v, cfg)
        a, p, v = (a + A[i]) * q, (p + P[i]) * q, (v + V[i]) * q * q
    return g, mu, at, R[day, c]
