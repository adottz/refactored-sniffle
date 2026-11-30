"""D1: the anytime-TD engine's link and tails, walk-forward (fit 2022-23 -> test 2024-25, and the reverse).

The TD engine (pickcheck/nfl/td.py) sets lambda = implied points x (usage design) and P(score) = 1 - exp(-lambda), fitting
lambda by Bernoulli likelihood. Questions from the modeling literature:
  1. Is P(>=1) calibrated across its range, and does a two-parameter recalibration (Platt on logit p; or a power on
     lambda, P = 1 - exp(-c*lambda^d)) help out of sample? (Several public projects report Poisson TD models running hot or
     needing Platt; one, nflprops, reports per-player TD counts are under-dispersed.)
  2. A missing market: 2+ TDs. The engine's Poisson tail would say P(>=2) = 1 - e^-l (1 + l). Is that calibrated, and
     does a fitted conditional P(>=2 | >=1) beat it?
Engine predictions reproduced exactly as research/nfl_td_tests.py builds them (skill players, not QBs).
Run: python -I research/backtests/D1_td.py   (writes research/backtests/D1_td.json)
"""
import json
import pathlib
import sys

import numpy as np
import pandas as pd
from scipy.optimize import minimize

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from pickcheck.nfl import td as TD  # noqa: E402  (read-only use)

OUT = pathlib.Path(__file__).with_suffix(".json")
DATA = str(ROOT / "data" / "nfl")
SPLITS = [((2022, 2023), (2024, 2025)), ((2024, 2025), (2022, 2023))]

d, g = TD.load(2016, 2025, DATA)
imp = TD.team_imp(g)
pg, tg = TD.skill_tables(d)
ps = TD.priors(pg, tg)
R = TD.training_rows(pg, tg, ps, imp, list(range(2017, 2026)))
out = []
for s in range(2022, 2026):
    tr, te = R[R.season < s], R[R.season == s]
    t = TD.fit(TD.design(tr, 20, 25, 0.5), tr.imp.values, tr.scored.values, [0.01, 0.01, 0.005, 0.0005])
    out.append(te.assign(lam=te.imp.values * (TD.design(te, 20, 25, 0.5) @ t)))
O = pd.concat(out, ignore_index=True)
O["lam"] = O.lam.clip(1e-6)
O["p1"] = 1 - np.exp(-O.lam)
O["p2_pois"] = 1 - np.exp(-O.lam) * (1 + O.lam)
O["y1"] = (O.td >= 1).astype(int)
O["y2"] = (O.td >= 2).astype(int)


def brier(p, y):
    return float(np.mean((p - y) ** 2))


def logloss(p, y):
    p = np.clip(p, 1e-6, 1 - 1e-6)
    return float(-np.mean(y * np.log(p) + (1 - y) * np.log(1 - p)))


def bands(p, y, edges=(0, .1, .2, .3, .4, .5, .6, 1.0)):
    b = pd.cut(p, edges, include_lowest=True)
    t = pd.DataFrame(dict(b=b, p=p, y=y)).groupby("b", observed=True).agg(n=("p", "size"), said=("p", "mean"), hit=("y", "mean"))
    return [dict(band=str(i), n=int(r.n), said=round(float(r.said), 4), hit=round(float(r.hit), 4)) for i, r in t.iterrows()]


def fit_platt(p, y):
    z = np.log(np.clip(p, 1e-6, 1 - 1e-6) / (1 - np.clip(p, 1e-6, 1 - 1e-6)))
    f = lambda b: logloss(1 / (1 + np.exp(-(b[0] + b[1] * z))), y)
    return minimize(f, [0.0, 1.0], method="Nelder-Mead").x


def apply_platt(b, p):
    z = np.log(np.clip(p, 1e-6, 1 - 1e-6) / (1 - np.clip(p, 1e-6, 1 - 1e-6)))
    return 1 / (1 + np.exp(-(b[0] + b[1] * z)))


def fit_pow(lam, y):
    f = lambda b: logloss(1 - np.exp(-np.exp(b[0]) * lam ** b[1]), y)
    return minimize(f, [0.0, 1.0], method="Nelder-Mead").x


def apply_pow(b, lam):
    return 1 - np.exp(-np.exp(b[0]) * lam ** b[1])


def fit_cond2(lam, y1, y2):
    """P(>=2 | >=1) = logistic(a + b*log lam), fit on rows that scored."""
    m = y1 == 1
    x = np.log(lam[m])
    f = lambda b: logloss(1 / (1 + np.exp(-(b[0] + b[1] * x))), y2[m])
    return minimize(f, [-2.0, 0.5], method="Nelder-Mead").x


res = {"n": int(len(O)), "overall": dict(said_p1=round(float(O.p1.mean()), 4), hit_p1=round(float(O.y1.mean()), 4),
                                          said_p2_poisson=round(float(O.p2_pois.mean()), 4), hit_p2=round(float(O.y2.mean()), 4),
                                          brier_p1=round(brier(O.p1, O.y1), 5), flat_brier=round(brier(np.full(len(O), O.y1.mean()), O.y1), 5)),
       "bands_p1": bands(O.p1.values, O.y1.values),
       "bands_p2_poisson": bands(O.p2_pois.values, O.y2.values, edges=(0, .02, .05, .1, .15, .2, 1.0)),
       "cond_p2_given_p1": {}}
O["p1b"] = pd.cut(O.p1, [0, .1, .2, .3, .4, .5, .6, 1.0], include_lowest=True)
for b, gr in O.groupby("p1b", observed=True):
    sc = gr[gr.y1 == 1]
    res["cond_p2_given_p1"][str(b)] = dict(n_scored=int(len(sc)), poisson_said=round(float((gr.p2_pois / gr.p1).mean()), 4),
                                           hit=round(float(sc.y2.mean()) if len(sc) else float("nan"), 4))
spl = {}
for tr, te in SPLITS:
    a, b = O[O.season.isin(tr)], O[O.season.isin(te)]
    pb = fit_platt(a.p1.values, a.y1.values)
    pw = fit_pow(a.lam.values, a.y1.values)
    c2 = fit_cond2(a.lam.values, a.y1.values, a.y2.values)
    p1_platt = apply_platt(pb, b.p1.values)
    p1_pow = apply_pow(pw, b.lam.values)
    p2_fit = b.p1.values / (1 + np.exp(-(c2[0] + c2[1] * np.log(b.lam.values))))
    k = f"fit {tr[0]}-{tr[1]} test {te[0]}-{te[1]}"
    spl[k] = dict(
        n_test=int(len(b)),
        p1=dict(brier_engine=round(brier(b.p1, b.y1), 5), brier_platt=round(brier(p1_platt, b.y1), 5), brier_power=round(brier(p1_pow, b.y1), 5),
                ll_engine=round(logloss(b.p1.values, b.y1.values), 5), ll_platt=round(logloss(p1_platt, b.y1.values), 5),
                ll_power=round(logloss(p1_pow, b.y1.values), 5), platt=[round(float(v), 4) for v in pb], power=[round(float(v), 4) for v in pw],
                gain_platt_x1e4=round((brier(b.p1, b.y1) - brier(p1_platt, b.y1)) * 1e4, 2),
                gain_power_x1e4=round((brier(b.p1, b.y1) - brier(p1_pow, b.y1)) * 1e4, 2)),
        p2=dict(said_poisson=round(float(b.p2_pois.mean()), 4), said_fit=round(float(p2_fit.mean()), 4), hit=round(float(b.y2.mean()), 4),
                brier_poisson=round(brier(b.p2_pois, b.y2), 5), brier_fit=round(brier(p2_fit, b.y2), 5),
                ll_poisson=round(logloss(b.p2_pois.values, b.y2.values), 5), ll_fit=round(logloss(p2_fit, b.y2.values), 5),
                cond_coef=[round(float(v), 4) for v in c2],
                gain_fit_brier_x1e4=round((brier(b.p2_pois, b.y2) - brier(p2_fit, b.y2)) * 1e4, 2),
                bands_fit=bands(p2_fit, b.y2.values, edges=(0, .02, .05, .1, .15, .2, 1.0))))
res["splits"] = spl
OUT.write_text(json.dumps(res, indent=1))
print(json.dumps(res, indent=1))
