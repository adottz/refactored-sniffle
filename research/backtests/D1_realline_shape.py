"""D1 at REAL 2026 lines, part 2: can the D1 shape findings close the engine's gap to the market?

Input (read-only): research/backtests/P3_realline_rows.csv (the live code path at real lines, written by P3_realline.py):
  close = PropLine 2026 weeks 2-3, one preferred-book close per player-market (primary rows only, as P3's tables)
  mid   = azcal Odds API snapshots, median no-vig over books at the modal line, 2026 weeks 2,5,6,7,9,11
Markets: receptions (rec) and receiving yards (recyd). Pushes do not occur in these rows (half-point lines).
Parts:
  1. Over-confidence of the live engine at real lines: logistic y ~ a + s*logit(p_b), s < 1 = the engine's departures
     from 50% are too large for what they know. Game-bootstrap CI.
  2. Priced-population level: mean actual / engine mean (raw and live), game-bootstrap CI. (D1_counts.py found the
     engine's means unbiased on ALL players, slope ~1.0; jmanasco1 reported its model low on the players books price.)
  3. The one D1 count-family change that passed both directions for a rec/recyd input (D1_counts.json part A: target
     variance var = mu + a*mu^p beats the engine's NB2 k-by-tier): rebuild P(receptions > line) analytically as
     NB targets x binomial catches (catch rate = engine raw mean receptions / mu_tgt), once with the engine's tier-k form
     and once with the power-variance form (parameters from D1_counts.json, fit 2024-25; the 2022-23 fit as a
     sensitivity), check the analytic engine form reproduces the simulated p_a, then score both at the real line.
     No parameter is fit on 2026.
  4. Level only (receptions, analytic engine form): scale mu_tgt by c = mean actual / mean engine receptions, fit on one
     sample and scored on the other with the overlap removed (mid weeks 5+ -> close weeks 2-3, close -> mid weeks 5+).
     Asks whether correcting the priced-population level (part 2) closes the gap to the market.
Run: python -I research/backtests/D1_realline_shape.py   (writes research/backtests/D1_realline_shape.json)
"""
import json
import pathlib

import numpy as np
import pandas as pd
from scipy.optimize import minimize
from scipy.special import expit, gammaln, logit
from scipy.stats import binom

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / "D1_realline_shape.json"
RNG = np.random.default_rng(20261130)
NB = 2000

d = pd.read_csv(HERE / "P3_realline_rows.csv")
d = d[(d.status == "ok") & ((d.dataset == "mid") | d.primary.astype(bool))].copy()
d["y"] = (d.actual > d.line).astype(float)
C = json.load(open(HERE / "D1_counts.json"))


def boot_games(df, fn):
    games = df.game_id.unique()
    idx = {g: np.where(df.game_id.values == g)[0] for g in games}
    vals = []
    for _ in range(NB):
        pick = RNG.choice(games, len(games), replace=True)
        rows = np.concatenate([idx[g] for g in pick])
        try:
            vals.append(fn(df.iloc[rows]))
        except Exception:  # noqa: BLE001
            pass
    return [round(float(np.percentile(vals, 2.5)), 4), round(float(np.percentile(vals, 97.5)), 4)]


def slope_fit(df, col="p_b"):
    x = logit(np.clip(df[col].values, 0.01, 0.99)); y = df.y.values
    def nll(v):
        p = np.clip(expit(v[0] + v[1] * x), 1e-9, 1 - 1e-9)
        return -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))
    return minimize(nll, [0.0, 1.0], method="Nelder-Mead").x


def brier(p, y):
    return float(np.mean((np.asarray(p) - np.asarray(y)) ** 2))


res = {"rows": {f"{s} {m}": int(len(g)) for (s, m), g in d.groupby(["dataset", "mk"])}}

# ---- 1. over-confidence slope and 2. priced-population level
part1, part2 = {}, {}
for (s, m), g in d.groupby(["dataset", "mk"]):
    a, b = slope_fit(g)
    part1[f"{s} {m}"] = dict(n=int(len(g)), games=int(g.game_id.nunique()), intercept=round(float(a), 3),
                             slope=round(float(b), 3), slope_ci95_by_game=boot_games(g, lambda x: slope_fit(x)[1]),
                             sd_logit_engine=round(float(np.std(logit(np.clip(g.p_b, .01, .99)))), 3),
                             sd_logit_market=round(float(np.std(logit(np.clip(g.p_market, .01, .99)))), 3))
    part2[f"{s} {m}"] = dict(mean_actual=round(float(g.actual.mean()), 3), mean_raw=round(float(g.raw_mean.mean()), 3),
                             mean_live=round(float(g.live_mean.mean()), 3),
                             ratio_actual_over_live=round(float(g.actual.mean() / g.live_mean.mean()), 3),
                             ratio_ci95_by_game=boot_games(g, lambda x: x.actual.mean() / x.live_mean.mean()),
                             mean_line=round(float(g.line.mean()), 3),
                             over_rate=round(float(g.y.mean()), 3), mean_p_live=round(float(g.p_b.mean()), 3),
                             mean_p_market=round(float(g.p_market.mean()), 3))
for s, g in d.groupby("dataset"):
    a, b = slope_fit(g)
    part1[f"{s} pooled"] = dict(n=int(len(g)), slope=round(float(b), 3), intercept=round(float(a), 3),
                                slope_ci95_by_game=boot_games(g, lambda x: slope_fit(x)[1]))
res["1_overconfidence_slope_live"] = part1
res["2_priced_population_level"] = part2

# ---- 3. receptions: target-variance form swap at real lines
TMAX = 40
T = np.arange(TMAX + 1)


def nb_pmf(mu, k):
    mu = np.clip(np.asarray(mu, float), 1e-6, None)[:, None]
    k = np.asarray(k, float)[:, None]
    lp = gammaln(T + k) - gammaln(k) - gammaln(T + 1) + k * np.log(k / (k + mu)) + T * np.log(mu / (k + mu))
    P = np.exp(lp)
    return P / P.sum(axis=1, keepdims=True)


def p_over(mu_t, k, prate, line):
    P = nb_pmf(mu_t, k)                                           # rows x T
    sf = binom.sf(np.floor(line)[:, None], T[None, :], np.clip(prate, 0.01, 0.99)[:, None])  # P(catches > line | t)
    return (P * sf).sum(axis=1)


EDGES = [4.0, 7.0]
r = d[d.mk == "rec"].copy()
r["prate"] = (r.raw_mean / r.mu_tgt).clip(0.05, 0.98)
part3 = {}
for split in ("fit 2024-2025 test 2022-2023", "fit 2022-2023 test 2024-2025"):
    A = C["A_targets"][split]
    kt = np.exp(np.asarray(A["nb2_tier_k (engine form)"]["params"]))
    a0, pw = A["power var=mu+a*mu^p"]["params"]
    mu = r.mu_tgt.values
    k_eng = kt[np.searchsorted(EDGES, mu, side="right")]
    k_pow = np.clip(mu, 1e-6, None) ** (2 - pw) / np.exp(a0)
    r["p_eng_an"] = p_over(mu, k_eng, r.prate.values, r.line.values)
    r["p_pow_an"] = p_over(mu, k_pow, r.prate.values, r.line.values)
    out = {"params_from": split.split(" test")[0], "tier_k": [round(float(x), 2) for x in kt],
           "power_a_p": [round(float(np.exp(a0)), 3), round(float(pw), 3)]}
    for s, g in r.groupby("dataset"):
        out[s] = dict(n=int(len(g)),
                      replication_corr_with_sim_p_a=round(float(np.corrcoef(g.p_eng_an, g.p_a)[0, 1]), 4),
                      replication_mean_abs_diff=round(float(np.mean(np.abs(g.p_eng_an - g.p_a))), 4),
                      mean_abs_change_pow_vs_eng=round(float(np.mean(np.abs(g.p_pow_an - g.p_eng_an))), 4),
                      brier_sim_p_a=round(brier(g.p_a, g.y), 4), brier_engine_form_analytic=round(brier(g.p_eng_an, g.y), 4),
                      brier_power_var_analytic=round(brier(g.p_pow_an, g.y), 4), brier_market=round(brier(g.p_market, g.y), 4),
                      gain_pow_vs_eng_x1e4=round((brier(g.p_eng_an, g.y) - brier(g.p_pow_an, g.y)) * 1e4, 1),
                      gain_ci95_by_game_x1e4=[round(v * 1e4, 1) for v in boot_games(g, lambda x: brier(x.p_eng_an, x.y) - brier(x.p_pow_an, x.y))],
                      gap_to_market_engine_form_x1e4=round((brier(g.p_eng_an, g.y) - brier(g.p_market, g.y)) * 1e4, 1),
                      gap_to_market_power_var_x1e4=round((brier(g.p_pow_an, g.y) - brier(g.p_market, g.y)) * 1e4, 1))
    part3[split.split(" test")[0]] = out
res["3_receptions_target_variance_swap"] = part3

# ---- 4. level-only correction for receptions, cross-sample without the week-2 overlap
A = C["A_targets"]["fit 2024-2025 test 2022-2023"]
kt = np.exp(np.asarray(A["nb2_tier_k (engine form)"]["params"]))
fit_sets = {"close (wk 2-3)": r[(r.dataset == "mid") & (r.week >= 5)], "mid (wk 5+)": r[r.dataset == "close"]}
test_sets = {"close (wk 2-3)": r[r.dataset == "close"], "mid (wk 5+)": r[(r.dataset == "mid") & (r.week >= 5)]}
part4 = {}
for name, te in test_sets.items():
    fr = fit_sets[name]
    c = float(fr.actual.mean() / fr.raw_mean.mean())
    def pc(g, cc):
        mu = g.mu_tgt.values * cc
        return p_over(mu, kt[np.searchsorted(EDGES, mu, side="right")], g.prate.values, g.line.values)
    p0, p1 = pc(te, 1.0), pc(te, c)
    part4[name] = dict(c_fit_on_other_sample=round(c, 3), n_test=int(len(te)), brier_engine=round(brier(p0, te.y), 4),
                       brier_level_fixed=round(brier(p1, te.y), 4), brier_market=round(brier(te.p_market, te.y), 4),
                       gain_x1e4=round((brier(p0, te.y) - brier(p1, te.y)) * 1e4, 1),
                       gain_ci95_by_game_x1e4=[round(v * 1e4, 1) for v in boot_games(te.assign(p0=p0, p1=p1), lambda x: brier(x.p0, x.y) - brier(x.p1, x.y))],
                       gap_left_to_market_x1e4=round((brier(p1, te.y) - brier(te.p_market, te.y)) * 1e4, 1),
                       mean_p_engine=round(float(np.mean(p0)), 3), mean_p_level_fixed=round(float(np.mean(p1)), 3),
                       over_rate=round(float(te.y.mean()), 3))
res["4_receptions_level_only_cross_sample"] = part4
res["note"] = ("Brier gains x1e4, positive = the change helps. Bootstrap by game (2,000 draws). Close rows: one book per "
               "player-market (P3 'primary'); mid rows: median no-vig over books.")
OUT.write_text(json.dumps(res, indent=1))
print(json.dumps(res, indent=1))
