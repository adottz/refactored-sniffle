"""E1 (pricing mechanics), test 1: which de-vig method gives the best fair chance on two-way NFL markets?

Data: data/nfl/games.csv (nflverse schedules), regular + post season 2006-2025, closing moneylines and the juice on the
closing spread and total (the file does not say which book; treat it as one consensus-style closing quote).
No player-prop prices exist in the repo, so this is the nearest two-way market with outcomes. Props are priced near
even money, where the methods barely differ; the moneyline is where they differ most, so this is the stronger test.

Methods (two-way; r = 1/decimal odds, s = r1 + r2):
  multiplicative  p = r1 / s
  additive        p = r1 - (s - 1) / 2            (identical to Shin for two outcomes)
  power           p = r1 ** k, k solves r1**k + r2**k = 1
  odds_ratio      logit(p) = logit(r1) - c, c solves p1 + p2 = 1 (constant log-odds shift; Cheung 2015)
  wpo             Buchdahl "margin weights proportional to the odds": p = (2 - M*O1) / (2*O1), M = s - 1
Scores: mean log loss and Brier (x10^4) on the outcome; walk-forward in time is not needed (no parameters are fit),
but a calibration slope (logistic regression of the outcome on logit(p)) is fit per era to show the
favourite-longshot bias, and paired bootstrap CIs (2,000 resamples by game) are given for method differences.

Test 2 (juice as information): on closing totals and spreads with unequal juice (e.g. over -120 / under +100), does
the de-vigged chance predict the result better than treating the line as 50/50? Pushes excluded.

python -I research/backtests/E1_devig_nfl.py   -> research/backtests/E1_devig_nfl.json
"""
import json
import os
import sys

import numpy as np
import pandas as pd
from scipy.optimize import brentq

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
rng = np.random.default_rng(20261129)


def dec(a):
    a = np.asarray(a, float)
    return np.where(a > 0, 1 + a / 100, 1 + 100 / np.abs(a))


def logit(p):
    p = np.clip(p, 1e-9, 1 - 1e-9)
    return np.log(p / (1 - p))


def inv(x):
    return 1 / (1 + np.exp(-x))


def devig2(o1, o2, method):
    """Fair chance of side 1 from two decimal odds."""
    r1, r2 = 1 / o1, 1 / o2
    s = r1 + r2
    if method == "multiplicative":
        return r1 / s
    if method == "additive":
        return r1 - (s - 1) / 2
    if method == "power":
        k = brentq(lambda k: r1 ** k + r2 ** k - 1, 0.5, 3.0)
        return r1 ** k
    if method == "odds_ratio":
        c = brentq(lambda c: inv(logit(r1) - c) + inv(logit(r2) - c) - 1, -2, 2)
        return float(inv(logit(r1) - c))
    if method == "wpo":
        m = s - 1
        return (2 - m * o1) / (2 * o1)
    raise ValueError(method)


METHODS = ["multiplicative", "additive", "power", "odds_ratio", "wpo"]


def scores(p, y):
    p = np.clip(p, 1e-6, 1 - 1e-6)
    ll = -(y * np.log(p) + (1 - y) * np.log(1 - p))
    br = (p - y) ** 2
    return ll, br


def calib_slope(p, y):
    """Logistic regression y ~ a + b*logit(p). b > 1: favourites win more than the price says."""
    X = np.column_stack([np.ones(len(p)), logit(p)])
    y = np.asarray(y, float)
    w = np.zeros(2)
    for _ in range(50):  # Newton-Raphson
        mu = inv(X @ w)
        H = X.T @ (X * (mu * (1 - mu))[:, None])
        step = np.linalg.solve(H, X.T @ (y - mu))
        w = w + step
        if np.abs(step).max() < 1e-10:
            break
    mu = inv(X @ w)
    H = X.T @ (X * (mu * (1 - mu))[:, None])
    se = np.sqrt(np.diag(np.linalg.inv(H)))
    return float(w[0]), float(w[1]), [float(v) for v in se]


def boot_diff(a, b, n=2000):
    d = a - b
    idx = rng.integers(0, len(d), size=(n, len(d)))
    bs = d[idx].mean(axis=1)
    return float(d.mean()), float(np.percentile(bs, 2.5)), float(np.percentile(bs, 97.5))


def main():
    g = pd.read_csv(os.path.join(ROOT, "data/nfl/games.csv"),
                    usecols=["season", "game_type", "home_moneyline", "away_moneyline", "home_spread_odds",
                             "away_spread_odds", "over_odds", "under_odds", "spread_line", "total_line", "result",
                             "total"])
    g = g[g.season.between(2006, 2025) & g.result.notna()].copy()
    out = {"data": "data/nfl/games.csv 2006-2025 (REG+POST), closing quotes as provided by nflverse"}

    # ---- Test 1: moneylines
    m = g.dropna(subset=["home_moneyline", "away_moneyline"])
    m = m[(m.result != 0) & (m.home_moneyline.abs() >= 100) & (m.away_moneyline.abs() >= 100)].copy()
    oh, oa = dec(m.home_moneyline), dec(m.away_moneyline)
    m["overround"] = 1 / oh + 1 / oa - 1
    m = m[(m.overround > 0) & (m.overround < 0.12)].copy()
    oh, oa = dec(m.home_moneyline), dec(m.away_moneyline)
    y = (m.result > 0).astype(int).values
    P = {k: np.array([devig2(a, b, k) for a, b in zip(oh, oa)]) for k in METHODS}
    res = {"n_games": int(len(m)), "median_overround": round(float(m.overround.median()), 4), "by_method": {}}
    LL = {}
    for k in METHODS:
        ll, br = scores(P[k], y)
        LL[k] = ll
        res["by_method"][k] = {"logloss": round(float(ll.mean()), 5), "brier_x1e4": round(float(br.mean()) * 1e4, 2)}
    res["logloss_diff_vs_multiplicative_x1e4"] = {
        k: [round(v * 1e4, 2) for v in boot_diff(LL[k], LL["multiplicative"])] for k in METHODS if k != "multiplicative"}
    # where does the method choice matter: favourite price buckets
    fav = np.maximum(P["multiplicative"], 1 - P["multiplicative"])
    buckets = [(0.5, 0.6), (0.6, 0.7), (0.7, 0.8), (0.8, 1.0)]
    res["by_favourite_bucket"] = {}
    for lo, hi in buckets:
        sel = (fav >= lo) & (fav < hi)
        # outcome for the favourite
        pf = {k: np.where(P["multiplicative"] >= 0.5, P[k], 1 - P[k])[sel] for k in METHODS}
        yf = np.where(P["multiplicative"] >= 0.5, y, 1 - y)[sel]
        res["by_favourite_bucket"][f"{lo:.1f}-{hi:.1f}"] = {
            "n": int(sel.sum()), "fav_won": round(float(yf.mean()), 4),
            **{f"mean_p_{k}": round(float(pf[k].mean()), 4) for k in METHODS}}
    res["calibration_slope_multiplicative"] = {}
    for lab, lo, hi in [("2006-2015", 2006, 2015), ("2016-2025", 2016, 2025), ("all", 2006, 2025)]:
        sel = (m.season >= lo).values & (m.season <= hi).values
        a, b, se = calib_slope(P["multiplicative"][sel], y[sel])
        res["calibration_slope_multiplicative"][lab] = {"n": int(sel.sum()), "intercept": round(a, 3),
                                                        "slope": round(b, 3), "se": [round(v, 3) for v in se]}
    out["moneyline"] = res

    # ---- Test 2: totals and spreads with unequal juice
    def juice_test(df, o1c, o2c, ycol):
        d = df.dropna(subset=[o1c, o2c]).copy()
        d = d[(d[o1c].abs() >= 100) & (d[o2c].abs() >= 100)]
        d = d[d[ycol].notna()]
        o1, o2 = dec(d[o1c]), dec(d[o2c])
        d["p_fair"] = [devig2(a, b, "multiplicative") for a, b in zip(o1, o2)]
        d["p_power"] = [devig2(a, b, "power") for a, b in zip(o1, o2)]
        yy = d[ycol].values.astype(float)
        r = {"n": int(len(d)), "n_unequal": int((np.abs(d.p_fair - 0.5) > 0.004).sum())}
        ll_f, br_f = scores(d.p_fair.values, yy)
        ll_h, br_h = scores(np.full(len(d), 0.5), yy)
        r["brier_x1e4_fair"] = round(float(br_f.mean()) * 1e4, 2)
        r["brier_x1e4_half"] = round(float(br_h.mean()) * 1e4, 2)
        r["brier_gain_x1e4_ci"] = [round(v * 1e4, 2) for v in boot_diff(br_h, br_f)]
        # by bucket of fair chance
        bins = [0, 0.465, 0.485, 0.495, 0.505, 0.515, 0.535, 1]
        d["b"] = pd.cut(d.p_fair, bins)
        tab = d.assign(y=yy).groupby("b", observed=True).agg(n=("y", "size"), hit=("y", "mean"), p=("p_fair", "mean"))
        r["buckets"] = {str(k): {"n": int(v.n), "hit": round(float(v.hit), 4), "mean_p_fair": round(float(v.p), 4)}
                        for k, v in tab.iterrows()}
        a, b, se = calib_slope(np.clip(d.p_fair.values, 0.3, 0.7), yy)
        # slope of outcome on (p_fair - 0.5) in probability units (linear probability model)
        x = d.p_fair.values - 0.5
        X = np.column_stack([np.ones_like(x), x])
        beta, *_ = np.linalg.lstsq(X, yy, rcond=None)
        resid = yy - X @ beta
        cov = np.linalg.inv(X.T @ X) * resid.var()
        r["linear_slope_on_fair_minus_half"] = [round(float(beta[1]), 3), round(float(np.sqrt(cov[1, 1])), 3)]
        r["logit_calibration"] = {"intercept": round(a, 3), "slope": round(b, 3), "se": [round(v, 3) for v in se]}
        # split halves so the claim is checked in two periods
        r["by_period"] = {}
        for lab, lo, hi in [("2006-2015", 2006, 2015), ("2016-2025", 2016, 2025)]:
            s = (d.season >= lo).values & (d.season <= hi).values
            bf = ((d.p_fair.values[s] - yy[s]) ** 2).mean()
            bh = ((0.5 - yy[s]) ** 2).mean()
            r["by_period"][lab] = {"n": int(s.sum()), "brier_gain_x1e4": round(float(bh - bf) * 1e4, 2)}
        return r

    t = g.copy()
    t = t[t.total != t.total_line]
    t["over"] = (t.total > t.total_line).astype(int)
    out["totals_juice"] = juice_test(t, "over_odds", "under_odds", "over")
    s = g.copy()
    s = s[s.result != s.spread_line]
    s["home_cover"] = (s.result > s.spread_line).astype(int)
    out["spread_juice"] = juice_test(s, "home_spread_odds", "away_spread_odds", "home_cover")

    # ---- how much do methods differ at typical prop prices?
    prices = [(-110, -110), (-115, -105), (-120, 100), (-125, -105), (-130, 100), (-140, 110), (-150, 120), (-200, 160),
              (-300, 230)]
    out["method_gap_at_prop_prices"] = {}
    for a, b in prices:
        o1, o2 = dec([a])[0], dec([b])[0]
        out["method_gap_at_prop_prices"][f"{a}/{b}"] = {k: round(float(devig2(o1, o2, k)), 4) for k in METHODS}

    with open(os.path.join(HERE, "E1_devig_nfl.json"), "w") as f:
        json.dump(out, f, indent=1)
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    sys.exit(main())
