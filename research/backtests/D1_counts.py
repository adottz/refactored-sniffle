"""D1: count distributions for the NFL prop engine, tested walk-forward (fit 2022-23 -> test 2024-25, and the reverse).

Question (Track D, part 1): Poisson vs negative binomial vs beta-binomial vs zero inflation for targets, carries, pass
attempts, catches given targets and receptions; and whether the engine's projected means are "compressed" (stars
under-projected), the defect three public prop projects reported for their own models.

Inputs (read-only):
  data/nfl/yards_validation.pkl   engine v1 walk-forward rows 2022-2025: mu_tgt (rec rows), mu_car (rushyd rows),
                                  mu_att (passyd rows), engine receptions pmf (p_ge), means, stand-in lines
  data/nfl/stats_player_week_*.parquet   actual targets, carries, attempts (players who played without a stat line
                                  are absent there, so missing = 0; every validation row is a player who played)
Parts:
  A. Targets / carries / attempts given the engine's mean mu: Poisson, NB2 one k, NB2 k by volume tier (the engine's
     form), NB1 (var = phi*mu), power variance (var = mu + a*mu^p), zero-inflated NB2-tier (mean kept), and for attempts a
     discretised normal (allows UNDER-dispersion). Score: test log-likelihood per row and ranked probability score (RPS).
  B. Catches given targets: binomial (engine) vs beta-binomial with one intraclass correlation rho fit on train.
  C. Receptions: engine pmf (from its own simulation, p_ge) vs NB2 refit on receptions vs NB-targets x beta-binomial
     catches vs Poisson. Log-likelihood, RPS, Brier at the stand-in line and at a median-type line.
  D. Mean calibration ("compression"): Mincer-Zarnowitz slope of actual on predicted (slope > 1 = predictions too
     compressed), bucketed by the PREDICTION (not the outcome: bucketing by outcome builds in regression to the mean),
     and an out-of-sample test of a linear stretch mu' = a + b*mu.
Run: python -I research/backtests/D1_counts.py   (writes research/backtests/D1_counts.json)
"""
import json
import pathlib

import numpy as np
import pandas as pd
from scipy.optimize import minimize
from scipy.special import betaln, gammaln
from scipy.stats import norm

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = pathlib.Path(__file__).with_suffix(".json")
DN = ROOT / "data" / "nfl"
SPLITS = [((2022, 2023), (2024, 2025)), ((2024, 2025), (2022, 2023))]
TIERS = {"tgt": [4.0, 7.0], "car": [8.0, 14.0], "att": []}
YMAX = 80


# ------------------------------------------------------------------ data
V = pd.DataFrame(pd.read_pickle(DN / "yards_validation.pkl"))
V = V[["season", "week", "pid", "pos", "mk", "actual", "mean", "med", "mu_tgt", "mu_car", "mu_att", "line", "med_line",
       "p_over_line", "p_over_med", "p_ge"]]
W = pd.concat([pd.read_parquet(DN / f"stats_player_week_{y}.parquet",
                               columns=["player_id", "season", "week", "season_type", "targets", "carries", "attempts", "receptions"])
               for y in range(2022, 2026)])
W = W[W.season_type == "REG"].drop(columns="season_type").rename(columns={"player_id": "pid"})
W = W.groupby(["pid", "season", "week"], as_index=False).sum()


def frame(mk, mucol, ycol):
    d = V[V.mk == mk][["season", "week", "pid", "pos", mucol]].merge(W[["pid", "season", "week", ycol]], on=["pid", "season", "week"], how="left")
    d[ycol] = d[ycol].fillna(0).astype(int)
    d = d[d[mucol] > 0.05].rename(columns={mucol: "mu", ycol: "y"})
    return d.reset_index(drop=True)


T = frame("rec", "mu_tgt", "targets")
T = T[T.pos != "QB"]
C = frame("rushyd", "mu_car", "carries")
A = frame("passyd", "mu_att", "attempts")
A = A[A.pos == "QB"]


# ------------------------------------------------------------------ count pmfs (rows x 0..YMAX)
KS = np.arange(YMAX + 1)


def nb_pmf(mu, k):
    mu = np.clip(np.asarray(mu, float), 1e-6, None)[:, None]
    k = np.broadcast_to(np.asarray(k, float), mu.shape[:1])[:, None]
    lp = gammaln(KS + k) - gammaln(k) - gammaln(KS + 1) + k * np.log(k / (k + mu)) + KS * np.log(mu / (k + mu))
    return np.exp(lp)


def pois_pmf(mu):
    mu = np.clip(np.asarray(mu, float), 1e-6, None)[:, None]
    return np.exp(KS * np.log(mu) - mu - gammaln(KS + 1))


def dnorm_pmf(mu, sd):
    mu = np.asarray(mu, float)[:, None]
    sd = np.broadcast_to(np.asarray(sd, float), mu.shape[:1])[:, None]
    P = norm.cdf((KS + 0.5 - mu) / sd) - norm.cdf((KS - 0.5 - mu) / sd)
    P[:, 0] += norm.cdf((-0.5 - mu[:, 0]) / sd[:, 0])
    return P


def finish(P):
    P = np.clip(P, 1e-12, None)
    return P / P.sum(axis=1, keepdims=True)


def ll(P, y):
    return float(np.mean(np.log(P[np.arange(len(y)), np.minimum(y, YMAX)])))


def rps(P, y):
    cdf = np.cumsum(P, axis=1)
    obs = (KS[None, :] >= np.minimum(y, YMAX)[:, None]).astype(float)
    return float(np.mean(np.sum((cdf - obs) ** 2, axis=1)))


def tier_index(mu, edges):
    return np.searchsorted(np.asarray(edges), mu, side="right")


# each model: (name, n_params, builder(params, mu) -> pmf)
def models(key):
    e = TIERS[key]
    nt = len(e) + 1
    M = {
        "poisson": (0, lambda p, mu: pois_pmf(mu)),
        "nb2_one_k": (1, lambda p, mu: nb_pmf(mu, np.exp(p[0]))),
        "nb2_tier_k (engine form)": (nt, lambda p, mu: nb_pmf(mu, np.exp(np.asarray(p))[tier_index(mu, e)])),
        "nb1 var=phi*mu": (1, lambda p, mu: nb_pmf(mu, np.clip(mu, 1e-6, None) / (np.exp(p[0]) + 1e-6))),
        "power var=mu+a*mu^p": (2, lambda p, mu: nb_pmf(mu, np.clip(mu, 1e-6, None) ** (2 - p[1]) / np.exp(p[0]))),
        "zinb_tier (mean kept)": (nt + 1, lambda p, mu: zinb(p, mu, e, nt)),
        "nb2_tier + mean stretch a+b*mu": (nt + 2, lambda p, mu: nb_pmf(np.clip(p[nt] + p[nt + 1] * mu, 0.05, None),
                                                                      np.exp(np.asarray(p[:nt]))[tier_index(np.clip(p[nt] + p[nt + 1] * mu, 0.05, None), e)])),
    }
    if key == "att":
        M["discretised normal sd=s0+s1*mu (allows under-dispersion)"] = (2, lambda p, mu: dnorm_pmf(mu, np.clip(p[0] + p[1] * mu, 1.0, None)))
    return M


def zinb(p, mu, e, nt):
    pi = 1 / (1 + np.exp(-p[nt]))
    m = np.clip(mu, 1e-6, None) / (1 - pi)
    P = (1 - pi) * nb_pmf(m, np.exp(np.asarray(p[:nt]))[tier_index(mu, e)])
    P[:, 0] += pi
    return P


START = {"poisson": [], "nb2_one_k": [1.5], "nb1 var=phi*mu": [0.0], "power var=mu+a*mu^p": [-1.0, 1.9]}


def fit(name, npar, build, mu, y, key):
    if npar == 0:
        return []
    nt = len(TIERS[key]) + 1
    x0 = START.get(name)
    if x0 is None:
        if name.startswith("zinb"):
            x0 = [1.5] * nt + [-3.0]
        elif name.startswith("nb2_tier +"):
            x0 = [1.5] * nt + [0.0, 1.0]
        elif name.startswith("nb2_tier"):
            x0 = [1.5] * nt
        elif name.startswith("discretised"):
            x0 = [3.0, 0.15]
    f = lambda p: -ll(finish(build(p, mu)), y)
    r = minimize(f, x0, method="Nelder-Mead", options=dict(maxiter=4000, xatol=1e-4, fatol=1e-7))
    return [float(v) for v in r.x]


def part_a(df, key):
    out = {}
    for tr, te in SPLITS:
        a, b = df[df.season.isin(tr)], df[df.season.isin(te)]
        res = {}
        for name, (npar, build) in models(key).items():
            p = fit(name, npar, build, a.mu.values, a.y.values, key)
            P = finish(build(p, b.mu.values))
            res[name] = dict(params=[round(v, 4) for v in p], test_ll=round(ll(P, b.y.values), 5), test_rps=round(rps(P, b.y.values), 5))
        base = res["nb2_tier_k (engine form)"]
        for name, r in res.items():
            r["ll_gain_x1e4_vs_engine_form"] = round((r["test_ll"] - base["test_ll"]) * 1e4, 1)
            r["rps_gain_x1e4_vs_engine_form"] = round((base["test_rps"] - r["test_rps"]) * 1e4, 1)
        disp = b.assign(r2=(b.y - b.mu) ** 2)
        res["_diag"] = dict(n_test=int(len(b)), mean_mu=round(float(b.mu.mean()), 3), mean_y=round(float(b.y.mean()), 3),
                            var_over_mean_of_residual=round(float(disp.r2.sum() / b.mu.sum()), 3),
                            zero_share_actual=round(float((b.y == 0).mean()), 4))
        out[f"fit {tr[0]}-{tr[1]} test {te[0]}-{te[1]}"] = res
    return out


res = {"n_rows": {"targets": int(len(T)), "carries": int(len(C)), "attempts": int(len(A))}}
res["A_targets"] = part_a(T, "tgt")
res["A_carries"] = part_a(C, "car")
res["A_attempts"] = part_a(A, "att")
print("part A done", flush=True)

# ------------------------------------------------------------------ B. catches given targets
R = V[V.mk == "rec"][["season", "week", "pid", "pos", "mean", "mu_tgt", "line", "med_line", "p_over_line", "p_over_med", "p_ge", "actual"]]
R = R.merge(W[["pid", "season", "week", "targets", "receptions"]], on=["pid", "season", "week"], how="left")
R[["targets", "receptions"]] = R[["targets", "receptions"]].fillna(0).astype(int)
R = R[(R.mu_tgt > 0.05) & (R.pos != "QB")].reset_index(drop=True)
R["p_catch"] = np.clip(R["mean"] / R.mu_tgt, 0.05, 0.98)
agree = float((R.receptions == R.actual).mean())


def bb_ll(y, n, p, rho):
    a = p * (1 - rho) / rho
    b = (1 - p) * (1 - rho) / rho
    return gammaln(n + 1) - gammaln(y + 1) - gammaln(n - y + 1) + betaln(y + a, n - y + b) - betaln(a, b)


def bin_ll(y, n, p):
    return gammaln(n + 1) - gammaln(y + 1) - gammaln(n - y + 1) + y * np.log(p) + (n - y) * np.log(1 - p)


resB = {}
for tr, te in SPLITS:
    a = R[R.season.isin(tr) & (R.targets > 0)]
    b = R[R.season.isin(te) & (R.targets > 0)]
    f = lambda v: -np.mean(bb_ll(a.receptions.values, a.targets.values, a.p_catch.values, 1 / (1 + np.exp(-v[0]))))
    rho = float(1 / (1 + np.exp(-minimize(f, [-3.0], method="Nelder-Mead").x[0])))
    lb = float(np.mean(bin_ll(b.receptions.values, b.targets.values, b.p_catch.values)))
    lbb = float(np.mean(bb_ll(b.receptions.values, b.targets.values, b.p_catch.values, rho)))
    resB[f"fit {tr[0]}-{tr[1]} test {te[0]}-{te[1]}"] = dict(
        rho=round(rho, 4), n_test=int(len(b)), test_ll_binomial=round(lb, 5), test_ll_betabinomial=round(lbb, 5),
        ll_gain_x1e4=round((lbb - lb) * 1e4, 1),
        catch_rate_actual_over_engine=round(float(b.receptions.sum() / (b.targets * b.p_catch).sum()), 4))
res["B_catches_given_targets"] = resB
res["B_note"] = f"receptions in the weekly file match the validation 'actual' on {agree:.3f} of rows"
print("part B done", flush=True)

# ------------------------------------------------------------------ C. receptions marginal
TMAX, RMAX = 30, 20
RK = np.arange(RMAX + 1)


def engine_pmf(pge):
    g = np.array([np.r_[1.0, x] for x in pge])           # P(R >= 0..10)
    P = np.zeros((len(g), RMAX + 1))
    P[:, :10] = g[:, :10] - g[:, 1:11]
    P[:, 10] = g[:, 10]                                   # 10+ lumped at 10
    return np.clip(P, 1e-4, None) / np.clip(P, 1e-4, None).sum(axis=1, keepdims=True)


def thinned_pmf(mu_t, k_t, p, rho):
    """R = sum over t of NB(t; mu_t, k_t) * BetaBin(r; t, p, rho), t <= TMAX."""
    tk = np.arange(TMAX + 1)
    Pt = np.exp(gammaln(tk + k_t[:, None]) - gammaln(k_t[:, None]) - gammaln(tk + 1) + k_t[:, None] * np.log(k_t[:, None] / (k_t[:, None] + mu_t[:, None]))
                + tk * np.log(mu_t[:, None] / (k_t[:, None] + mu_t[:, None])))
    P = np.zeros((len(mu_t), RMAX + 1))
    a = (p * (1 - rho) / rho)[:, None]
    b = ((1 - p) * (1 - rho) / rho)[:, None]
    for t in tk:
        r = np.arange(min(t, RMAX) + 1)
        lb = gammaln(t + 1) - gammaln(r + 1) - gammaln(t - r + 1) + betaln(r + a, t - r + b) - betaln(a, b)
        P[:, : len(r)] += Pt[:, [t]] * np.exp(lb)
    return np.clip(P, 1e-12, None) / np.clip(P, 1e-12, None).sum(axis=1, keepdims=True)


def ll_r(P, y):
    return float(np.mean(np.log(P[np.arange(len(y)), np.minimum(y, RMAX)])))


def rps_r(P, y):
    cdf = np.cumsum(P, axis=1)
    obs = (RK[None, :] >= np.minimum(y, RMAX)[:, None]).astype(float)
    return float(np.mean(np.sum((cdf - obs) ** 2, axis=1)))


def brier_line(P, y, L):
    keep = ~np.isnan(L) & (y != L)
    po = np.array([P[i, RK > L[i]].sum() for i in np.where(keep)[0]])
    return float(np.mean((po - (y[keep] > L[keep])) ** 2)), int(keep.sum())


resC = {}
kt_engine_like = {}
for tr, te in SPLITS:
    a = R[R.season.isin(tr)]
    b = R[R.season.isin(te)].reset_index(drop=True)
    y = b.receptions.values
    mu_r_a = (a.mu_tgt * a.p_catch).values
    mu_r_b = (b.mu_tgt * b.p_catch).values
    # NB2 on receptions directly (k by receptions tier 2.5 / 4.5)
    er = [2.5, 4.5]
    def f_nbr(p):
        return -ll(finish(nb_pmf(mu_r_a, np.exp(np.asarray(p))[tier_index(mu_r_a, er)])), a.receptions.values)
    pr = minimize(f_nbr, [1.5, 1.5, 1.5], method="Nelder-Mead").x
    # targets NB tier k from part A fit on the same train seasons
    pk = fit("nb2_tier_k (engine form)", 3, models("tgt")["nb2_tier_k (engine form)"][1],
             T[T.season.isin(tr)].mu.values, T[T.season.isin(tr)].y.values, "tgt")
    kt_b = np.exp(np.asarray(pk))[tier_index(b.mu_tgt.values, TIERS["tgt"])]
    rho = resB[f"fit {tr[0]}-{tr[1]} test {te[0]}-{te[1]}"]["rho"]
    cand = {
        "engine pmf (own simulation)": engine_pmf(b.p_ge.values),
        "poisson(mu_tgt*p)": finish(pois_pmf(mu_r_b))[:, : RMAX + 1],
        "nb2 refit on receptions": finish(nb_pmf(mu_r_b, np.exp(pr)[tier_index(mu_r_b, er)]))[:, : RMAX + 1],
        "NB targets x binomial catches (engine structure, refit k)": thinned_pmf(b.mu_tgt.values, kt_b, b.p_catch.values, 1e-6),
        "NB targets x beta-binomial catches": thinned_pmf(b.mu_tgt.values, kt_b, b.p_catch.values, rho),
    }
    r = {}
    for name, P in cand.items():
        P = P / P.sum(axis=1, keepdims=True)
        bs, nbs = brier_line(P, y.astype(float), b.line.values.astype(float))
        bm, nbm = brier_line(P, y.astype(float), b.med_line.values.astype(float))
        r[name] = dict(test_ll=round(ll_r(P, y), 5), test_rps=round(rps_r(P, y), 5), brier_standin=round(bs, 5), n_standin=nbs,
                       brier_median_line=round(bm, 5), n_median_line=nbm)
    base = r["engine pmf (own simulation)"]
    for name, v in r.items():
        v["ll_gain_x1e4_vs_engine"] = round((v["test_ll"] - base["test_ll"]) * 1e4, 1)
        v["brier_standin_gain_x1e4_vs_engine"] = round((base["brier_standin"] - v["brier_standin"]) * 1e4, 1)
    resC[f"fit {tr[0]}-{tr[1]} test {te[0]}-{te[1]}"] = r
res["C_receptions"] = resC
res["C_note"] = "engine pmf is read from the validation file's p_ge (3,000 sims; 10+ lumped; floored at 1e-4), so its log-likelihood carries a small simulation-noise penalty; RPS and Brier don't."
print("part C done", flush=True)

# ------------------------------------------------------------------ D. compression (Mincer-Zarnowitz), bucketed by prediction
def mz(pred, act, clusters, nb=400, seed=5):
    X = np.c_[np.ones(len(pred)), pred]
    b = np.linalg.lstsq(X, act, rcond=None)[0]
    rng = np.random.default_rng(seed)
    cl = pd.factorize(clusters)[0]
    idx_by = [np.where(cl == c)[0] for c in range(cl.max() + 1)]
    bs = []
    for _ in range(nb):
        s = np.concatenate([idx_by[c] for c in rng.integers(0, len(idx_by), len(idx_by))])
        bs.append(np.linalg.lstsq(X[s], act[s], rcond=None)[0][1])
    return round(float(b[0]), 3), round(float(b[1]), 3), [round(float(np.percentile(bs, 2.5)), 3), round(float(np.percentile(bs, 97.5)), 3)]


comp = {}
sets = {"targets": (T.mu.values, T.y.values, T), "carries": (C.mu.values, C.y.values, C), "attempts": (A.mu.values, A.y.values, A)}
for mk in ["rec", "recyd", "rushyd", "passyd"]:
    d = V[V.mk == mk]
    if mk == "rushyd":
        d = d[d.pos == "RB"]
        sets["rushyd (RB)"] = (d["mean"].values, d.actual.values, d)
    else:
        sets[mk] = (d["mean"].values, d.actual.values, d)
for name, (pr, ac, d) in sets.items():
    cl = d.season.astype(str) + "_" + d.week.astype(str)
    a0, b1, ci = mz(pr, ac.astype(float), cl.values)
    q = pd.qcut(pr, 10, labels=False, duplicates="drop")
    dec = pd.DataFrame(dict(q=q, p=pr, a=ac)).groupby("q").agg(pred=("p", "mean"), act=("a", "mean"), n=("p", "size"))
    by_season = {}
    for s in sorted(d.season.unique()):
        m = (d.season == s).values
        by_season[int(s)] = round(float(np.polyfit(pr[m], ac[m].astype(float), 1)[0]), 3)
    comp[name] = dict(intercept=a0, slope=b1, slope_ci95_by_week=ci, slope_by_season=by_season,
                      top_decile_actual_over_pred=round(float(dec.act.iloc[-1] / dec.pred.iloc[-1]), 3),
                      bottom_decile_actual_over_pred=round(float(dec.act.iloc[0] / max(dec.pred.iloc[0], 1e-9)), 3),
                      deciles=[dict(pred=round(float(r.pred), 2), act=round(float(r.act), 2), n=int(r.n)) for r in dec.itertuples()])
res["D_mean_calibration"] = comp
res["D_note"] = ("slope of actual on the engine's predicted mean, pooled 2022-2025; CI from a bootstrap over season-weeks. "
                 "slope > 1: predictions too compressed (high projections too low, low ones too high); < 1: too spread.")
OUT.write_text(json.dumps(res, indent=1))
print(json.dumps({k: v for k, v in res.items() if k.startswith("D_mean")}, indent=1)[:4000])
