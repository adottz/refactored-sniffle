"""Soccer match model (per league).

Strength: weighted Poisson regression, refit before every matchday from earlier matches only
    goals(home) ~ exp(mu + home + att[home] + def[away]),  goals(away) ~ exp(mu + att[away] + def[home])
  fit twice, on goals and on shots on target; the final scoring rate blends the two (shots on target are a steadier
  signal of chance creation than goals). Time decay half-life ~ 6 months; ridge pulls every team toward average
  (that's what keeps promoted teams and early-season numbers sane).
Score matrix: independent Poissons with the Dixon-Coles low-score correction (rho), so 0-0, 1-0, 0-1, 1-1 come out right.
Every market (1X2, double chance, draw no bet, Asian handicap, totals, team totals, BTTS) is read off that one matrix.
"""
from __future__ import annotations

import numpy as np
import pandas as pd
from scipy.stats import poisson

P = dict(xi=0.0038, lam=3.0, w_goals=0.45, rho=-0.06, maxg=11, seasons_back=2)


def fit_poisson(df, ycol_h, ycol_a, date, P=P):
    """Weighted ridge Poisson IRLS. df: matches with home, away, date and the two count columns."""
    teams = sorted(set(df.home) | set(df.away))
    idx = {t: i for i, t in enumerate(teams)}
    n, m = len(teams), len(df)
    w = np.exp(-P["xi"] * (date - df.date).dt.days.values)
    hi = df.home.map(idx).values.astype(int); ai = df.away.map(idx).values.astype(int)
    # rows: home scoring then away scoring; columns: mu, home, att[n], def[n]
    X = np.zeros((2 * m, 2 + 2 * n))
    X[:, 0] = 1; X[:m, 1] = 1
    X[np.arange(m), 2 + hi] = 1; X[np.arange(m), 2 + n + ai] = 1
    X[m + np.arange(m), 2 + ai] = 1; X[m + np.arange(m), 2 + n + hi] = 1
    y = np.r_[df[ycol_h].values, df[ycol_a].values].astype(float)
    ww = np.r_[w, w]
    ok = np.isfinite(y)
    X, y, ww = X[ok], y[ok], ww[ok]
    beta = np.zeros(X.shape[1]); beta[0] = np.log(max(np.average(y, weights=ww), 1e-3))
    pen = np.r_[0, 0, np.ones(2 * n)] * P["lam"]
    for _ in range(25):
        eta = X @ beta; mu = np.exp(eta)
        z = eta + (y - mu) / mu
        W = ww * mu
        A = X.T @ (X * W[:, None]) + np.diag(pen)
        b = X.T @ (W * z)
        new = np.linalg.solve(A, b)
        if np.max(np.abs(new - beta)) < 1e-6:
            beta = new; break
        beta = new
    return dict(teams=teams, mu=beta[0], home=beta[1], att=dict(zip(teams, beta[2:2 + n])), dfn=dict(zip(teams, beta[2 + n:])))


def rates(fg, fs, conv, home, away, neutral=False):
    """Expected goals for home and away from the goals fit (fg) and shots-on-target fit (fs) blended."""
    def lam(f, a, d, h):
        return np.exp(f["mu"] + (0 if neutral else f["home"]) * h + f["att"].get(a, 0.0) + f["dfn"].get(d, 0.0))
    if fs is None:            # no shots-on-target data in this league: goals only
        return float(lam(fg, home, away, 1)), float(lam(fg, away, home, 0))
    wg = P["w_goals"]
    lh = np.exp(wg * np.log(lam(fg, home, away, 1)) + (1 - wg) * np.log(conv * lam(fs, home, away, 1)))
    la = np.exp(wg * np.log(lam(fg, away, home, 0)) + (1 - wg) * np.log(conv * lam(fs, away, home, 0)))
    return float(lh), float(la)


def score_matrix(lh, la, rho=P["rho"], maxg=P["maxg"]):
    i = np.arange(maxg)
    M = np.outer(poisson.pmf(i, lh), poisson.pmf(i, la))
    M[0, 0] *= 1 - lh * la * rho; M[0, 1] *= 1 + lh * rho
    M[1, 0] *= 1 + la * rho; M[1, 1] *= 1 - rho
    return M / M.sum()


def probs_1x2(M):
    i, j = np.indices(M.shape)
    return float(M[i > j].sum()), float(np.trace(M)), float(M[i < j].sum())


def p_over(M, line):
    i, j = np.indices(M.shape); t = i + j
    return float(M[t > line].sum()), float(M[t == line].sum()), float(M[t < line].sum())


def fit_to_targets(lh, la, ph, pa, po, rho=P["rho"]):
    """Adjust the two scoring rates so the matrix matches target home-win, away-win and over-2.5 chances."""
    from scipy.optimize import minimize

    def loss(v):
        M = score_matrix(np.exp(v[0]), np.exp(v[1]), rho)
        h, d, a = probs_1x2(M); o = p_over(M, 2.5)[0]
        return (h - ph) ** 2 + (a - pa) ** 2 + (o - po) ** 2
    r = minimize(loss, [np.log(lh), np.log(la)], method="Nelder-Mead", options=dict(xatol=1e-5, fatol=1e-10, maxiter=400))
    return float(np.exp(r.x[0])), float(np.exp(r.x[1]))


def market(M, kind, side=None, line=None, team_is_home=True):
    """(win, push, lose) for a bet. Quarter lines split the stake across the two neighbouring half/whole lines."""
    i, j = np.indices(M.shape)
    if line is not None and abs((line * 4) % 2) == 1:      # quarter line, e.g. -0.25 / 2.75
        a, b = market(M, kind, side, line - 0.25, team_is_home), market(M, kind, side, line + 0.25, team_is_home)
        return tuple((x + y) / 2 for x, y in zip(a, b))
    if kind == "win":
        h, d, a = probs_1x2(M); return (h, 0, d + a) if team_is_home else (a, 0, h + d)
    if kind == "draw":
        h, d, a = probs_1x2(M); return (d, 0, h + a)
    if kind == "double_chance":
        h, d, a = probs_1x2(M); return (h + d, 0, a) if team_is_home else (a + d, 0, h)
    if kind == "dnb":
        h, d, a = probs_1x2(M); return (h, d, a) if team_is_home else (a, d, h)
    if kind == "handicap":
        mg = (i - j) if team_is_home else (j - i)
        v = mg + line
        return float(M[v > 0].sum()), float(M[v == 0].sum()), float(M[v < 0].sum())
    if kind == "total":
        o, pu, u = p_over(M, line)
        return (o, pu, u) if side == "over" else (u, pu, o)
    if kind == "team_total":
        g = i if team_is_home else j
        o, pu, u = float(M[g > line].sum()), float(M[g == line].sum()), float(M[g < line].sum())
        return (o, pu, u) if side == "over" else (u, pu, o)
    if kind == "btts":
        yes = float(M[(i > 0) & (j > 0)].sum())
        return (yes, 0, 1 - yes) if side == "yes" else (1 - yes, 0, yes)
    raise ValueError(kind)
