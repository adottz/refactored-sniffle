"""E2: how many bets it takes to tell skill from luck (ROI vs CLV), and what over-estimated edges do to Kelly staking.

Pure arithmetic plus Monte Carlo; no betting data (the system has no priced bet history yet). Assumptions are stated in
the output. Writes research/backtests/E2_power_kelly.json.

1. Bets needed to detect a true edge e (EV per unit staked) at -110 (decimal 1.909):
   - from results (ROI): per-bet profit SD = d * sqrt(p(1-p));
   - from CLV against an unbiased no-vig close: per-bet SD = d * s_move, where s_move is the SD of the change in the
     fair win chance between bet time and the close (unknown for NFL props; tabled over 2-10 points). The close's own
     error is ignored here (it adds noise, and any bias in the close does not average out).
   Test: one-sided z at 5% with 80% power.
2. Chance a bettor with a true +3% edge is still behind after N bets (flat stakes, -110).
3. Kelly growth when the edge is over-estimated by a factor k: growth relative to the best possible is
   2*(lam*k) - (lam*k)^2 for fraction lam of the Kelly stake on the inflated edge (small-edge approximation), checked by
   exact log-growth for a -110 bet.
4. Flat 1% stakes, 300 bets at -110 with a true +3% edge: distribution of the worst drawdown (Monte Carlo, 20,000 runs).

python -I research/backtests/E2_power_kelly.py
"""
from __future__ import annotations

import json
import math
import os

import numpy as np
from scipy.stats import norm

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D = 1 + 100 / 110
ZA, ZB = norm.ppf(0.95), norm.ppf(0.80)


def n_needed(effect, sd):
    return math.ceil(((ZA + ZB) * sd / effect) ** 2)


def main():
    out = {"assumptions": {"price": "-110 (decimal 1.909)", "test": "one-sided 5%, 80% power"}}
    tab = {}
    for e in (0.01, 0.02, 0.03, 0.05):
        p = (1 + e) / D
        sd_roi = D * math.sqrt(p * (1 - p))
        row = {"win_rate_needed": round(p, 4), "roi_bets": n_needed(e, sd_roi)}
        for s in (0.02, 0.04, 0.06, 0.08, 0.10):
            row[f"clv_bets_if_fair_moves_sd_{int(s * 100)}pts"] = n_needed(e, D * s)
        tab[f"edge_{int(e * 100)}pct"] = row
    out["bets_needed"] = tab

    e = 0.03
    p = (1 + e) / D
    sd = D * math.sqrt(p * (1 - p))
    out["p_behind_with_true_3pct_edge"] = {str(n): round(float(norm.cdf(-e / (sd / math.sqrt(n)))), 3)
                                           for n in (100, 300, 500, 1000, 3000)}

    # 3. over-estimated edges and Kelly
    def growth(f, p_true):
        return p_true * math.log(1 + f * (D - 1)) + (1 - p_true) * math.log(1 - f)

    p_true = (1 + 0.02) / D                     # true edge +2%
    f_star = (p_true * (D - 1) - (1 - p_true)) / (D - 1)
    g_star = growth(f_star, p_true)
    kel = {}
    for k in (1, 2, 3, 4, 6, 8):
        e_est = 0.02 * k
        p_est = (1 + e_est) / D
        f_est = (p_est * (D - 1) - (1 - p_est)) / (D - 1)
        row = {}
        for lam in (1.0, 0.5, 0.25):
            f = lam * f_est
            row[f"lam_{lam}"] = {"stake_pct": round(100 * f, 2), "growth_vs_best": round(growth(f, p_true) / g_star, 3),
                                 "approx": round(2 * lam * k - (lam * k) ** 2, 3)}
        kel[f"edge_overstated_x{k}"] = row
    out["kelly_true_edge_2pct"] = {"best_stake_pct": round(100 * f_star, 2), "by_overstatement": kel}

    # 4. drawdowns with flat 1% stakes
    rng = np.random.default_rng(7)
    n_runs, n_bets = 20000, 300
    wins = rng.random((n_runs, n_bets)) < p
    pnl = np.where(wins, D - 1, -1.0)           # units of 1% bankroll
    cum = pnl.cumsum(axis=1)
    peak = np.maximum.accumulate(np.concatenate([np.zeros((n_runs, 1)), cum], axis=1), axis=1)[:, 1:]
    dd = (peak - cum).max(axis=1)
    out["flat_1pct_300_bets_true_3pct_edge"] = {
        "final_units_mean": round(float(cum[:, -1].mean()), 2), "final_units_p10": round(float(np.percentile(cum[:, -1], 10)), 2),
        "final_units_p90": round(float(np.percentile(cum[:, -1], 90)), 2), "share_losing": round(float((cum[:, -1] < 0).mean()), 3),
        "max_drawdown_units_median": round(float(np.median(dd)), 1), "max_drawdown_units_p90": round(float(np.percentile(dd, 90)), 1),
        "share_drawdown_ge_20u": round(float((dd >= 20).mean()), 3)}
    json.dump(out, open(os.path.join(ROOT, "research", "backtests", "E2_power_kelly.json"), "w"), indent=1)
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
