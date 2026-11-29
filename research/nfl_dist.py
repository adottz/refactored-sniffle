"""Shape of the NFL final-margin and total-points distributions (Nov 29, 2026).
Today: one spread (sd 12.8 margin, 13.1 total) for every game, and key-number weights fit for every integer out to +-60.
Tested here, fit on 2014-2021 and scored on 2022-2025 (and the reverse with 2018-2025 vs 2014-2017 as a robustness pass):
  A  current shape: constant sd, raw key-number weights for every integer
  B  sd grows with the closing total (sd = a + b x total), key-number weights shrunk toward 1 and only within +-30
  C  B plus separate key-number weights for low and high totals (3 matters more in low-scoring games, 7 in high)
Scores: log-likelihood of the actual margin / total, and Brier of P(margin beats an alternate line) at the closing
spread +-3, +-7, +-10 (and totals +-3, +-7): the lines where the shape decides the answer.
python research/nfl_dist.py"""
import json, sys
import numpy as np, pandas as pd
from scipy.optimize import minimize
from scipy.stats import norm
sys.path.insert(0, ".")

G = pd.read_csv("data/nfl/games.csv")
G = G[G.result.notna() & G.spread_line.notna() & G.total_line.notna() & G.season.between(2014, 2025)].copy()
G["m"] = G.result.astype(int); G["t"] = G.total.astype(int)
KS_M, KS_T = np.arange(-70, 71), np.arange(0, 121)


def base_p(ks, mu, sd):
    return norm.cdf((ks[None, :] + 0.5 - mu[:, None]) / sd[:, None]) - norm.cdf((ks[None, :] - 0.5 - mu[:, None]) / sd[:, None])


def fit_kw(ks, y, mu, sd, rng=None, prior=0.0):
    """Observed / predicted frequency per integer (optionally shrunk toward 1 with `prior` games, and only within +-rng)."""
    P = base_p(ks, mu, sd)
    pred = P.sum(axis=0)
    obs = np.array([(y == k).sum() for k in ks], float)
    w = (obs + prior) / (pred + prior) if prior else np.where(pred > 0, obs / np.maximum(pred, 1e-9), 1.0)
    if rng is not None:
        w = np.where(np.abs(ks if ks.min() < 0 else ks - 0) <= rng, w, 1.0) if ks.min() < 0 else w
    w = np.where(np.isfinite(w) & (w > 0), w, 1.0)
    return w


def dist(ks, mu, sd, w):
    P = base_p(ks, mu, sd) * w[None, :]
    return P / P.sum(axis=1, keepdims=True)


def score(ks, P, y, mu, alt):
    idx = np.searchsorted(ks, y)
    ll = float(np.mean(np.log(np.maximum(P[np.arange(len(y)), idx], 1e-12))))
    bs = []
    for d in alt:
        L = np.round((mu + d) * 2) / 2                 # alternate line, half-points and integers both appear
        over = np.array([P[i, ks > L[i]].sum() / max(1e-12, P[i, ks != L[i]].sum()) for i in range(len(y))])
        keep = y != L
        bs.append(np.mean((over[keep] - (y > L)[keep]) ** 2))
    return ll, float(np.mean(bs))


def fit_sd(mu, y, ks, w, tot):
    def nll(v):
        sd = np.maximum(v[0] + v[1] * (tot - 44.0), 4.0)
        P = dist(ks, mu, sd, w)
        return -np.mean(np.log(np.maximum(P[np.arange(len(y)), np.searchsorted(ks, y)], 1e-12)))
    return minimize(nll, [13.0, 0.1], method="Nelder-Mead").x


def run(kind, tr, te):
    ks = KS_M if kind == "margin" else KS_T
    ycol, mucol = ("m", "spread_line") if kind == "margin" else ("t", "total_line")
    alt = (-10, -7, -3, 3, 7, 10) if kind == "margin" else (-7, -3, 3, 7)
    ytr, yte = tr[ycol].values, te[ycol].values
    mtr, mte = tr[mucol].values.astype(float), te[mucol].values.astype(float)
    ttr, tte = tr.total_line.values.astype(float), te.total_line.values.astype(float)
    out = {}
    # A: constant sd (fit), raw weights everywhere
    sd0 = float(np.std(ytr - mtr))
    wA = fit_kw(ks, ytr, mtr, np.full(len(ytr), sd0))
    for _ in range(3):                                   # alternate sd and weights a few times
        sd0 = float(minimize(lambda v: -np.mean(np.log(np.maximum(dist(ks, mtr, np.full(len(ytr), v[0]), wA)[np.arange(len(ytr)), np.searchsorted(ks, ytr)], 1e-12))),
                             [sd0], method="Nelder-Mead").x[0])
        wA = fit_kw(ks, ytr, mtr, np.full(len(ytr), sd0))
    out["A"] = score(ks, dist(ks, mte, np.full(len(yte), sd0), wA), yte, mte, alt) + (dict(sd=round(sd0, 2)),)
    # B: sd from the total, weights shrunk and limited
    lim = 30 if kind == "margin" else None
    ab = np.array([sd0, 0.0])
    wB = fit_kw(ks, ytr, mtr, np.full(len(ytr), sd0), rng=lim, prior=25.0)
    for _ in range(3):
        ab = fit_sd(mtr, ytr, ks, wB, ttr)
        sdtr = np.maximum(ab[0] + ab[1] * (ttr - 44.0), 4.0)
        wB = fit_kw(ks, ytr, mtr, sdtr, rng=lim, prior=25.0)
    sdte = np.maximum(ab[0] + ab[1] * (tte - 44.0), 4.0)
    out["B"] = score(ks, dist(ks, mte, sdte, wB), yte, mte, alt) + (dict(sd_at_44=round(float(ab[0]), 2), per_point=round(float(ab[1]), 3)),)
    # C: B with separate weights for low (< 44) and high (>= 44) totals
    lo_tr, lo_te = ttr < 44, tte < 44
    sdtr = np.maximum(ab[0] + ab[1] * (ttr - 44.0), 4.0)
    wl = fit_kw(ks, ytr[lo_tr], mtr[lo_tr], sdtr[lo_tr], rng=lim, prior=25.0); wh = fit_kw(ks, ytr[~lo_tr], mtr[~lo_tr], sdtr[~lo_tr], rng=lim, prior=25.0)
    P = np.where(lo_te[:, None], dist(ks, mte, sdte, wl), dist(ks, mte, sdte, wh))
    out["C"] = score(ks, P, yte, mte, alt) + (dict(),)
    if kind == "margin":
        out["key_weights_B"] = {int(k): round(float(v), 2) for k, v in zip(ks, wB) if abs(k) <= 14}
    return out


res = {}
for kind in ("margin", "total"):
    for tr_s, te_s in (((2014, 2021), (2022, 2025)), ((2018, 2025), (2014, 2017))):
        tr, te = G[G.season.between(*tr_s)], G[G.season.between(*te_s)]
        o = run(kind, tr, te)
        key = f"{kind} fit {tr_s[0]}-{tr_s[1]} test {te_s[0]}-{te_s[1]}"
        res[key] = {k: (dict(loglik=round(v[0], 5), alt_brier=round(v[1], 5), **v[2]) if isinstance(v, tuple) else v) for k, v in o.items()}
        print(key)
        for m in ("A", "B", "C"):
            v = o[m]
            print(f"   {m}: log-lik {v[0]:+.5f}  alt-line Brier {v[1]:.5f}  {v[2]}")
json.dump(res, open("research/nfl_results_dist.json", "w"), indent=1)

# final fit on every season for the live totals (the shape that held up in both directions: B)
if __name__ == "__main__" and "--final" in sys.argv:
    from pickcheck.common import save_cal
    ks = KS_T
    y, mu, tot = G.t.values, G.total_line.values.astype(float), G.total_line.values.astype(float)
    sd0 = float(np.std(y - mu)); w = fit_kw(ks, y, mu, np.full(len(y), sd0), prior=25.0); ab = np.array([sd0, 0.0])
    for _ in range(3):
        ab = fit_sd(mu, y, ks, w, tot)
        w = fit_kw(ks, y, mu, np.maximum(ab[0] + ab[1] * (tot - 44.0), 4.0), prior=25.0)
    save_cal("nfl_total_shape", dict(sd_at_44=float(ab[0]), per_point=float(ab[1]), kw={int(k): float(v) for k, v in zip(ks, w)},
                                     seasons="2014-2025", tested=res if "res" in dir() else None,
                                     note="Total-points distribution: sd grows with the closing total, key-number weights shrunk (25 games). "
                                          "Beat the constant-sd shape in both directions (research/nfl_dist.py)."))
    print("saved: sd at 44 =", round(float(ab[0]), 2), "per point", round(float(ab[1]), 3))
