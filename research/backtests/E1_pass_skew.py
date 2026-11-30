"""E1 (pricing mechanics), test 4: is the engine's passing-yards distribution too right-skewed for alternate lines?

Found in E1_ladder_atd.py (C1): at 300+ passing yards the engine says 21.7% and it happens 16.9% (both season pairs);
at 200+ it says 61.5% and it happens 64.2%. In E1_skew_lines.py (A1) the engine's mean sits 8 yards above its median, while
in the outcomes the mean sits 2.6 yards BELOW the median. Production's round-2 QB spread (extra.qb_spread) rescales the
spread symmetrically around the median, so it cannot remove a skew. Note: data/nfl/yards_validation.pkl was written
Nov 27, before round 2, so these rows do not include that scaling.

Candidate: asymmetric rescaling of the engine's quantiles around its median:
    q' = med + (q - med) * s_up   for q above the median
    q' = med + (q - med) * s_dn   for q below the median
s_up, s_dn chosen on a grid (0.60 .. 1.30 by 0.02) to minimise CRPS (pinball loss over the 21 quantiles) on 2022-23,
scored on 2024-25, then the reverse (house rule: must help in both directions, 100+ cases).
Scores: CRPS x1e4 gain (relative units: mean pinball loss in yards), Brier at milestone alt lines 200+/250+/300+ and at the
stand-in line (player's average so far), PIT tail shares.

python -I research/backtests/E1_pass_skew.py  -> research/backtests/E1_pass_skew.json
"""
import json
import os
import sys

import numpy as np
import pandas as pd

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
QS = np.array([0.025, 0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50, 0.55, 0.60, 0.65, 0.70, 0.75, 0.80,
               0.85, 0.90, 0.95, 0.975])
GRID = np.round(np.arange(0.60, 1.301, 0.02), 2)


def transform(Q, s_up, s_dn):
    med = Q[:, [10]]
    d = Q - med
    return med + np.where(d > 0, d * s_up, d * s_dn)


def pinball(Q, y):
    """Mean pinball loss over the 21 levels (x2, the usual CRPS approximation)."""
    e = y[:, None] - Q
    return (2 * np.maximum(QS * e, (QS - 1) * e)).mean(axis=1)


def p_ge(Q, m):
    """P(X >= m) per row from its quantiles (linear interpolation; clipped at the grid ends)."""
    return np.array([1.0 - np.interp(m - 0.5, q, QS, left=0.0, right=1.0) for q in Q])


def p_over(Q, L):
    return np.array([1.0 - np.interp(l, q, QS, left=0.0, right=1.0) for q, l in zip(Q, L)])


def score(Q, y, L):
    r = {"crps": float(pinball(Q, y).mean())}
    for m in (200, 250, 300):
        p = p_ge(Q, m)
        ok = (p >= 0.03) & (p <= 0.97)
        r[f"brier_{m}+"] = float(((p[ok] - (y[ok] >= m)) ** 2).mean())
        r[f"said_{m}+"] = float(p[ok].mean())
        r[f"hit_{m}+"] = float((y[ok] >= m).mean())
    keep = y != L
    p = p_over(Q[keep], L[keep])
    r["brier_standin"] = float(((p - (y[keep] > L[keep])) ** 2).mean())
    pit_lo = (y < Q[:, 1]).mean()
    pit_hi = (y > Q[:, 19]).mean()
    r["share_below_q05"] = float(pit_lo)
    r["share_above_q95"] = float(pit_hi)
    return r


def main():
    v = pd.DataFrame(pd.read_pickle(os.path.join(ROOT, "data/nfl/yards_validation.pkl")))
    v = v[(v.mk == "passyd") & (v.n_cur >= 3)].copy()
    Q = np.vstack(v.q.values).astype(float)
    y = v.actual.values.astype(float)
    L = v.line.values.astype(float)
    early = (v.season <= 2023).values
    out = {"n": int(len(v)), "n_2022_23": int(early.sum()), "n_2024_25": int((~early).sum())}
    for lab, tr, te in [("fit2022-23_test2024-25", early, ~early), ("fit2024-25_test2022-23", ~early, early)]:
        best, bl = (1.0, 1.0), np.inf
        for su in GRID:
            for sd in GRID:
                l = pinball(transform(Q[tr], su, sd), y[tr]).mean()
                if l < bl:
                    best, bl = (float(su), float(sd)), l
        base = score(Q[te], y[te], L[te])
        new = score(transform(Q[te], *best), y[te], L[te])
        # symmetric-only comparator (one s for both sides: what a pure spread rescale can do)
        bs, bsl = 1.0, np.inf
        for s in GRID:
            l = pinball(transform(Q[tr], s, s), y[tr]).mean()
            if l < bsl:
                bs, bsl = float(s), l
        sym = score(transform(Q[te], bs, bs), y[te], L[te])
        out[lab] = {
            "fitted_s_up": best[0], "fitted_s_dn": best[1], "fitted_symmetric_s": bs,
            "test_engine": {k: round(x, 4) for k, x in base.items()},
            "test_asymmetric": {k: round(x, 4) for k, x in new.items()},
            "test_symmetric": {k: round(x, 4) for k, x in sym.items()},
            "gain_x1e4": {
                "crps_asym": round((base["crps"] - new["crps"]) / base["crps"] * 1e4, 1),
                "crps_sym": round((base["crps"] - sym["crps"]) / base["crps"] * 1e4, 1),
                "brier_300+_asym": round((base["brier_300+"] - new["brier_300+"]) * 1e4, 1),
                "brier_200+_asym": round((base["brier_200+"] - new["brier_200+"]) * 1e4, 1),
                "brier_250+_asym": round((base["brier_250+"] - new["brier_250+"]) * 1e4, 1),
                "brier_standin_asym": round((base["brier_standin"] - new["brier_standin"]) * 1e4, 1)},
            "note": "crps gains are relative (per 10,000 of the engine's CRPS); Brier gains are absolute x1e4"}
    with open(os.path.join(HERE, "E1_pass_skew.json"), "w") as f:
        json.dump(out, f, indent=1)
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    sys.exit(main())
