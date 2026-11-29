"""E2: what blend weight, edge threshold and Kelly fraction can this system defend before it has its own CLV history?

No outcomes and no historical prop prices exist in the repo, so this is arithmetic plus simulation on stated assumptions,
anchored on the one real input we have: the week-12 gap between the production model and the no-vig market
(research/backtests/E2_disagreement.json rows: 57 two-way yardage/reception props, model P(over) vs power-devig fair).

Model of the world (stated, not fitted): market fair m, model q, truth p. E[p | m, q] = m + w * (q - m), where w (the
"true" model weight) is unknown. With independent errors, w = var(market error) / var(q - m). The play rule uses its
own weight w_rule; a bet's TRUE expected value is d * (m + w_true * g) - 1, with g = q - m and d the decimal price.

Parts (all written to E2_blend_threshold.json):
1. Break-even gaps: how far the model must sit from a 50/50 fair price before a bet has positive true EV, by price
   (-120, -114, -110, -105, an exchange at +100 with 2% commission on winnings, an exchange at 50c plus a
   0.07*P*(1-P) taker fee) and by w_true.
2. Rule robustness on the week-12 gaps: for rules (w_rule, EV_min) at -114 (the consensus price most quotes carried)
   and at -105, how many of the 57 props become plays and their average TRUE EV under w_true = 0 ... 0.5. The warn
   cap (|gap| > 12 points = no play) is applied as on the plays card.
3. How fast the blend weight can be learned: simulated slope of (closing fair - bet-time fair) on the gap, logged for
   EVERY priced prop (no selection), against the outcome-based estimate (regressing 0/1 results on the gap with the
   market as offset, linear-probability form). Standard errors by number of logged props.
4. Kelly fraction with an estimated edge: Crane (2026) small-edge rule alpha = 2 ln(1-E) / (ln(1-E) + ln pi) for a
   stop loss E hit with probability pi, checked against the classic drawdown law P(ever down to x) = x**(2/alpha - 1)
   by Monte Carlo at -110; then what a 2x over-stated edge does to the effective fraction.

python -I research/backtests/E2_blend_threshold.py   (run from the repo root)
"""
from __future__ import annotations

import json
import math
import os

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "research", "backtests", "E2_blend_threshold.json")
RNG = np.random.default_rng(20261129)


def dec(american):
    return 1 + (american / 100 if american > 0 else 100 / -american)


PRICES = {"-120": dec(-120), "-114": dec(-114), "-110": dec(-110), "-105": dec(-105),
          "+100 less 2% of winnings (ProphetX-style)": 1 + 0.98,
          "50c contract + 0.07*P*(1-P) taker fee (Kalshi-style)": 1 / (0.5 + 0.07 * 0.25)}
W_TRUE = (0.0, 0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5)


def part1():
    out = {}
    for name, d in PRICES.items():
        need = 1 / d - 0.5                      # true edge in probability points needed at a 50/50 fair price
        row = {"decimal": round(d, 4), "break_even_win_rate": round(1 / d, 4)}
        for w in W_TRUE[1:]:
            row[f"gap_needed_pts_if_w_true_{w}"] = round(100 * need / w, 1)
        out[name] = row
    return out


def week12_gaps():
    rows = json.load(open(os.path.join(ROOT, "research", "backtests", "E2_disagreement.json")))["rows"]
    return np.array([r["p_model"] - r["fair"] for r in rows]), np.array([r["fair"] for r in rows])


def part2():
    g_all, m_all = week12_gaps()
    out = {"n_props": int(len(g_all)), "gap_sd": round(float(g_all.std()), 4), "gap_mean": round(float(g_all.mean()), 4)}
    rules = [(0.5, 0.03), (0.5, 0.05), (0.33, 0.03), (0.25, 0.02), (0.25, 0.03), (0.2, 0.02), (0.15, 0.01)]
    for price in ("-114", "-105"):
        d = PRICES[price]
        tab = {}
        for w_rule, ev_min in rules:
            bets = []
            for g, m in zip(g_all, m_all):
                if abs(g) > 0.12:                # the card's warn cap: no play
                    continue
                for side_g, side_m in ((g, m), (-g, 1 - m)):
                    pb = side_m + w_rule * side_g
                    if pb * d - 1 >= ev_min:
                        bets.append((side_g, side_m))
            row = {"plays": len(bets)}
            for w in W_TRUE:
                ev = [(sm + w * sg) * d - 1 for sg, sm in bets]
                row[f"mean_true_ev_w_{w}"] = round(float(np.mean(ev)), 4) if ev else None
            tab[f"w_rule={w_rule}, EV_min={ev_min}"] = row
        out[f"price {price}"] = tab
    return out


def part3():
    """SE of the blend weight from (a) CLV moves on every logged prop, (b) outcomes. Linear forms, simulated."""
    out = {}
    w_true, sd_g = 0.2, 0.10
    for s_move in (0.03, 0.05):
        for n in (100, 200, 500, 1000, 2000):
            est_clv, est_out = [], []
            for _ in range(2000):
                m = np.full(n, 0.5)
                g = RNG.normal(0, sd_g, n)
                p = np.clip(m + w_true * g + RNG.normal(0, 0.04, n), 0.02, 0.98)   # truth: model-explained part + rest
                close = m + (p - m) * 0.6 + RNG.normal(0, s_move, n) + w_true * g * 0.4   # close moves toward truth
                y = (RNG.random(n) < p).astype(float)
                est_clv.append(np.sum(g * (close - m)) / np.sum(g * g))
                est_out.append(np.sum(g * (y - m)) / np.sum(g * g))
            out[f"s_move={s_move}, n={n}"] = {"clv_slope_mean": round(float(np.mean(est_clv)), 3),
                                               "clv_slope_se": round(float(np.std(est_clv)), 3),
                                               "outcome_slope_mean": round(float(np.mean(est_out)), 3),
                                               "outcome_slope_se": round(float(np.std(est_out)), 3)}
    out["setup"] = ("w_true 0.2; gaps N(0, 0.10) as in week 12; the close keeps an unbiased view of the truth "
                    "(E[close - m | g] = w_true * g) plus noise s_move; slopes through the origin.")
    return out


def part4():
    out = {}
    d = PRICES["-110"]
    b = d - 1
    for E, pi in ((0.5, 0.05), (0.5, 0.10), (0.3, 0.05), (0.4, 0.10)):
        alpha = 2 * math.log(1 - E) / (math.log(1 - E) + math.log(pi))
        out[f"stop_loss_{E}_with_prob_{pi}"] = {"alpha_fraction_of_kelly": round(alpha, 3),
                                                 "alpha_if_edge_overstated_x2": round(alpha / 2, 3)}
    # Monte Carlo check of P(ever falling to 50% of the start) for fraction alpha of Kelly, true edge +3% at -110.
    p = 1.03 / d
    f_star = (p * b - (1 - p)) / b
    mc = {}
    for alpha in (1.0, 0.5, 0.25):
        f = alpha * f_star
        n_runs, n_bets = 4000, 20000
        hit = 0
        logw = np.zeros(n_runs)
        alive = np.ones(n_runs, dtype=bool)
        up, dn = math.log(1 + f * b), math.log(1 - f)
        for _ in range(n_bets // 500):
            wins = RNG.random((n_runs, 500)) < p
            path = logw[:, None] + np.cumsum(np.where(wins, up, dn), axis=1)
            crossed = (path.min(axis=1) <= math.log(0.5)) & alive
            hit += int(crossed.sum())
            alive &= ~crossed
            logw = path[:, -1]
        mc[f"alpha_{alpha}"] = {"stake_pct": round(100 * f, 2), "p_ever_half_mc_20000_bets": round(hit / n_runs, 3),
                                "p_ever_half_formula": round(0.5 ** (2 / alpha - 1), 3)}
    out["drawdown_check_true_edge_3pct_at_-110"] = mc
    out["kelly_stake_at_-110_by_true_edge"] = {f"edge_{e}": round(100 * e / b, 2) for e in (0.01, 0.02, 0.03, 0.05)}
    return out


def main():
    out = {"part1_break_even_gap": part1(), "part2_week12_rules": part2(), "part3_learning_w": part3(),
           "part4_kelly_fraction": part4()}
    json.dump(out, open(OUT, "w"), indent=1)
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
