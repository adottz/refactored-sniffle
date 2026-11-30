"""D2: how much weight does the LIVE NFL prop model earn next to the no-vig market at real 2026 lines (audit Q9),
and how many rows / bets are needed to measure an edge by results vs by line moves?

Input: research/backtests/P3_realline_rows.csv (P3_realline.py; one row per real-line player-market, the live code path
run point-in-time: p_b = live system chance of the over, p_market = no-vig market chance of the over (power devig)).
Close sample = PropLine closes 2026 weeks 2-3 (primary rows only, one book per player-market); mid = azcal Odds API
mid-week snapshots, median no-vig across books, 2026 weeks 2,5,6,7,9,11. Pushes: none in these rows.

Parts
 1. Shrink weight w in the log-odds blend logit(p) = (1-w)*logit(m) + w*logit(b), fit by log loss; CI by game bootstrap.
    Encompassing logit y ~ a*logit(m) + c*logit(b) (+ intercept): c = weight the live model earns given the market.
 2. Out of sample: w fit leave-one-week-out within each sample, and fit on one sample (mid / close) applied to the other.
 3. Fixed-w grid: Brier and log loss; blend minus market with a game-bootstrap 95% CI.
 4. The 60%+ zone under each blend: how many calls survive, hit rate, Wilson 95% CI.
 5. Week 2 player-markets present in both samples (mid-week snapshot and close): how far the no-vig price moves to the
    close (SD in probability points, same-line pairs), and the move relative to the live model's lean.
 6. Sample sizes (80% power, one-sided 5%): bets to detect a ROI edge at -110 by results, a hit rate above break-even,
    and a mean CLV (probability points) using part 5's SD.
Output: research/backtests/D2_shrink_weight.json
Run: python -I research/backtests/D2_shrink_weight.py   (seconds)
"""
import json
import pathlib

import numpy as np
import pandas as pd
from scipy.optimize import minimize, minimize_scalar
from scipy.stats import norm

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / "D2_shrink_weight.json"
B = 1000


def lg(p):
    p = np.clip(np.asarray(p, float), 1e-4, 1 - 1e-4)
    return np.log(p / (1 - p))


def sig(z):
    return 1 / (1 + np.exp(-z))


def brier(p, y):
    return float(np.mean((p - y) ** 2))


def ll(p, y):
    p = np.clip(p, 1e-6, 1 - 1e-6)
    return float(-np.mean(y * np.log(p) + (1 - y) * np.log(1 - p)))


def blend(m, b, w):
    return sig((1 - w) * lg(m) + w * lg(b))


def fit_w(m, b, y):
    r = minimize_scalar(lambda w: ll(blend(m, b, w), y), bounds=(-0.5, 1.5), method="bounded")
    return float(r.x)


def encompass(m, b, y, intercept):
    X = np.column_stack([lg(m), lg(b)] + ([np.ones(len(y))] if intercept else []))

    def nll(t):
        return ll(sig(X @ t), y)
    t0 = np.r_[1.0, 0.0] if not intercept else np.r_[1.0, 0.0, 0.0]
    return minimize(nll, t0, method="BFGS").x


def boot_games(df, f, n=B, seed=7):
    g = df.game_id.unique()
    idx = {k: v.index.values for k, v in df.groupby("game_id")}
    rng = np.random.default_rng(seed)
    out = []
    for _ in range(n):
        take = np.concatenate([idx[k] for k in rng.choice(g, len(g))])
        out.append(f(df.loc[take]))
    return [round(float(np.percentile(out, 2.5)), 4), round(float(np.percentile(out, 97.5)), 4)]


def wilson(k, n):
    if n == 0:
        return [None, None]
    p, z = k / n, 1.96
    c = (p + z * z / (2 * n)) / (1 + z * z / n)
    h = z * np.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / (1 + z * z / n)
    return [round(c - h, 3), round(c + h, 3)]


D = pd.read_csv(HERE / "P3_realline_rows.csv")
D = D[D.p_b.notna() & D.p_market.notna()].copy()
D["y"] = (D.actual > D.line).astype(float)
S = {"close": D[(D.dataset == "close") & D.primary].reset_index(drop=True),
     "mid": D[D.dataset == "mid"].reset_index(drop=True)}
res = {"n": {k: int(len(v)) for k, v in S.items()}, "games": {k: int(v.game_id.nunique()) for k, v in S.items()}}

GRID = (0.0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.5, 1.0)
for k, x in S.items():
    m, b, y = x.p_market.values, x.p_b.values, x.y.values
    r = {}
    w = fit_w(m, b, y)
    r["w_fit_logloss"] = round(w, 3)
    r["w_fit_ci95_by_game"] = boot_games(x, lambda z: fit_w(z.p_market.values, z.p_b.values, z.y.values))
    e = encompass(m, b, y, False)
    r["encompass"] = dict(a_market=round(float(e[0]), 3), c_live=round(float(e[1]), 3),
                          c_live_ci95=boot_games(x, lambda z: encompass(z.p_market.values, z.p_b.values, z.y.values, False)[1], n=500))
    e = encompass(m, b, y, True)
    r["encompass_intercept"] = dict(a_market=round(float(e[0]), 3), c_live=round(float(e[1]), 3), intercept=round(float(e[2]), 3),
                                    c_live_ci95=boot_games(x, lambda z: encompass(z.p_market.values, z.p_b.values, z.y.values, True)[1], n=500))
    # fixed grid
    g = {}
    for wv in GRID:
        p = blend(m, b, wv)
        d = dict(brier=round(brier(p, y), 4), logloss=round(ll(p, y), 4))
        if 0 < wv:
            d["brier_minus_market_ci95"] = boot_games(
                x, lambda z, wv=wv: brier(blend(z.p_market.values, z.p_b.values, wv), z.y.values) - brier(z.p_market.values, z.y.values), n=500)
        # 60%+ zone
        over, under = p >= 0.6, p <= 0.4
        k_hit = int(y[over].sum() + (1 - y[under]).sum())
        n_z = int(over.sum() + under.sum())
        msd = np.r_[m[over], 1 - m[under]]          # the market's own chance of the side the blend picks
        d["zone60"] = dict(n=n_z, n_over=int(over.sum()), n_under=int(under.sum()),
                           hit=round(k_hit / n_z, 3) if n_z else None, ci95=wilson(k_hit, n_z),
                           mean_market_chance_of_that_side=round(float(msd.mean()), 3) if n_z else None,
                           hit_minus_market_chance=round(float(k_hit / n_z - msd.mean()), 3) if n_z else None)
        g[str(wv)] = d
    r["grid"] = g
    # leave-one-week-out
    folds, pb_all, pm_all, y_all = [], [], [], []
    for wk in sorted(x.week.unique()):
        tr, te = x[x.week != wk], x[x.week == wk]
        wv = fit_w(tr.p_market.values, tr.p_b.values, tr.y.values)
        pb = blend(te.p_market.values, te.p_b.values, wv)
        folds.append(dict(test_week=int(wk), n=int(len(te)), w=round(wv, 3), brier_blend=round(brier(pb, te.y.values), 4),
                          brier_market=round(brier(te.p_market.values, te.y.values), 4)))
        pb_all.append(pb); pm_all.append(te.p_market.values); y_all.append(te.y.values)
    pb_all, pm_all, y_all = map(np.concatenate, (pb_all, pm_all, y_all))
    r["lowo"] = dict(folds=folds, brier_blend=round(brier(pb_all, y_all), 4), brier_market=round(brier(pm_all, y_all), 4),
                     logloss_blend=round(ll(pb_all, y_all), 4), logloss_market=round(ll(pm_all, y_all), 4))
    # by market
    r["by_market"] = {}
    for mk, xm in x.groupby("mk"):
        r["by_market"][mk] = dict(n=int(len(xm)), w_fit=round(fit_w(xm.p_market.values, xm.p_b.values, xm.y.values), 3),
                                  w_ci95=boot_games(xm.reset_index(drop=True), lambda z: fit_w(z.p_market.values, z.p_b.values, z.y.values), n=500))
    res[k] = r

# line only (no two-way price): shrink the live model's log-odds toward 0.5 (the line as the market median)
for k, x in S.items():
    half = np.full(len(x), 0.5)
    b, y = x.p_b.values, x.y.values
    w = fit_w(half, b, y)
    xx = x.assign(half=0.5)
    res[k]["line_only_shrink"] = dict(
        w_fit=round(w, 3), w_ci95_by_game=boot_games(xx, lambda z: fit_w(z.half.values, z.p_b.values, z.y.values)),
        brier={str(wv): round(brier(blend(half, b, wv), y), 4) for wv in (0.0, 0.1, 0.2, 0.3, 0.5, 1.0)},
        brier_market=round(brier(x.p_market.values, y), 4))
    folds = []
    for wk in sorted(x.week.unique()):
        tr, te = x[x.week != wk], x[x.week == wk]
        wv = fit_w(np.full(len(tr), 0.5), tr.p_b.values, tr.y.values)
        folds.append((brier(blend(np.full(len(te), 0.5), te.p_b.values, wv), te.y.values) * len(te), len(te), wv))
    res[k]["line_only_shrink"]["lowo_brier"] = round(sum(f[0] for f in folds) / sum(f[1] for f in folds), 4)
    res[k]["line_only_shrink"]["lowo_w"] = [round(f[2], 3) for f in folds]

# cross-sample: fit on one, score on the other
cross = {}
for a, bk in (("mid", "close"), ("close", "mid")):
    xa, xb = S[a], S[bk]
    wv = fit_w(xa.p_market.values, xa.p_b.values, xa.y.values)
    pb = blend(xb.p_market.values, xb.p_b.values, wv)
    cross[f"fit_{a}_score_{bk}"] = dict(w=round(wv, 3), brier_blend=round(brier(pb, xb.y.values), 4),
                                        brier_market=round(brier(xb.p_market.values, xb.y.values), 4),
                                        blend_minus_market_ci95=boot_games(xb, lambda z, wv=wv: brier(blend(z.p_market.values, z.p_b.values, wv), z.y.values)
                                                                           - brier(z.p_market.values, z.y.values), n=500))
res["cross_sample"] = cross

# part 5: week-2 mid-week snapshot vs close, same player-market
c2 = S["close"][S["close"].week == 2][["game_id", "player_id", "mk", "line", "p_market", "p_b"]]
m2 = S["mid"][S["mid"].week == 2][["game_id", "player_id", "mk", "line", "p_market", "p_b", "hours_before"]]
J = m2.merge(c2, on=["game_id", "player_id", "mk"], suffixes=("_mid", "_close"))
same = J[J.line_mid == J.line_close]
dp = (same.p_market_close - same.p_market_mid).values
lean = np.sign(same.p_b_mid - same.p_market_mid).values          # +1: live model above the mid-week market (over lean)
clv = dp * lean                                                    # move toward the model's side, probability points
res["week2_mid_to_close"] = dict(
    pairs=int(len(J)), same_line=int(len(same)), line_moved_share=round(float((J.line_mid != J.line_close).mean()), 3),
    median_hours_before_mid=round(float(J.hours_before.median()), 1),
    sd_price_move_same_line=round(float(dp.std(ddof=1)), 4), mean_abs_price_move_same_line=round(float(np.abs(dp).mean()), 4),
    mean_move_toward_live_lean=round(float(clv.mean()), 4),
    mean_move_toward_live_lean_ci95=[round(float(clv.mean() - 1.96 * clv.std(ddof=1) / np.sqrt(len(clv))), 4),
                                     round(float(clv.mean() + 1.96 * clv.std(ddof=1) / np.sqrt(len(clv))), 4)],
    share_moved_toward_lean=round(float((clv > 0).mean()), 3), share_moved_against=round(float((clv < 0).mean()), 3),
    line_moved_pairs=int((J.line_mid != J.line_close).sum()),
    line_move_toward_lean_mean_ci95=(lambda v: [round(float(v.mean()), 3), round(float(v.mean() - 1.96 * v.std(ddof=1) / np.sqrt(len(v))), 3),
                                                round(float(v.mean() + 1.96 * v.std(ddof=1) / np.sqrt(len(v))), 3)])(
        ((J.line_close - J.line_mid) * np.sign(J.p_b_mid - J.p_market_mid))[J.line_mid != J.line_close].values),
    line_moved_toward_lean_share=round(float((((J.line_close - J.line_mid) * np.sign(J.p_b_mid - J.p_market_mid))[J.line_mid != J.line_close] > 0).mean()), 3))

# part 6: sample sizes (80% power, one-sided alpha 5%)
za, zb = norm.ppf(0.95), norm.ppf(0.80)
dec = 1 + 100 / 110
p_be = 1 / dec
sd_bet = dec * np.sqrt(p_be * (1 - p_be))        # SD of profit per 1-unit bet near break-even
ss = {"assumptions": "independent bets; -110 two-way price; one-sided 5%, 80% power; SD per bet at break-even",
      "sd_profit_per_bet_at_-110": round(float(sd_bet), 3), "break_even_hit_rate_-110": round(float(p_be), 4),
      "bets_to_detect_roi": {}, "bets_to_detect_hit_rate": {}, "props_to_detect_mean_clv_prob_points": {}}
for roi in (0.01, 0.02, 0.03, 0.05):
    ss["bets_to_detect_roi"][f"{roi:+.0%}"] = int(np.ceil(((za + zb) * sd_bet / roi) ** 2))
for hr in (0.55, 0.575, 0.60):
    d = hr - p_be
    ss["bets_to_detect_hit_rate"][f"{hr:.3f}"] = int(np.ceil(((za * np.sqrt(p_be * (1 - p_be)) + zb * np.sqrt(hr * (1 - hr))) / d) ** 2))
sd_clv = float(dp.std(ddof=1))
for c in (0.005, 0.01, 0.02, 0.03):
    ss["props_to_detect_mean_clv_prob_points"][f"{c:.3f}"] = int(np.ceil(((za + zb) * sd_clv / c) ** 2))
ss["clv_sd_source"] = "week-2 same-line pairs, mid-week median no-vig vs close (part 5)"
res["sample_sizes"] = ss
OUT.write_text(json.dumps(res, indent=1))
print(json.dumps(res, indent=1))
