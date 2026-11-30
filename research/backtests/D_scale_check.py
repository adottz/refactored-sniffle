"""D2: the PIT check (D_calibration_check.md, P2) found QB rushing too narrow (PIT variance ratio 1.20, 80% interval
holds 71%) and passing / high-volume RB rushing too wide (0.77-0.88 in the top median tercile). Does a GAMLSS-style
scale correction fix it out of sample?

Correction: q' = med + s * (q - med) on the 21 stored quantiles (yards floored at the group's minimum observed value).
s is fit on 2022-23 by CRPS (pinball loss over the 21 levels) and scored on 2024-25, and the reverse.
Variants: one s per group ("group"); one s per engine-median tercile within the group ("tercile", cut points from the
training seasons). Scored by CRPS and by Brier at the stand-in line and at lines from the player's last-16 games
(25th / 50th / 75th percentile, floor + 0.5). House rule: gain >= 0.5 (x10^4) in both directions, same sign.
Receptions are skipped (discrete; the counts dispersion is handled elsewhere).
Output: research/backtests/D_scale_check.json
Run: python -I research/backtests/D_scale_check.py
"""
import json
import pathlib
import sys

import numpy as np
import pandas as pd
from scipy.optimize import minimize_scalar

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from pickcheck.nfl import yards as Y  # noqa: E402  (read-only use)

DATA = str(ROOT / "data" / "nfl")
OUT = pathlib.Path(__file__).with_suffix(".json")
QS = np.array(Y.QS)
COL = {"recyd": "receiving_yards", "rec": "receptions", "rushyd": "rushing_yards", "passyd": "passing_yards"}
SPLITS = (((2022, 2023), (2024, 2025)), ((2024, 2025), (2022, 2023)))

R = pd.DataFrame(pd.read_pickle(f"{DATA}/yards_validation.pkl"))
R = R[R.line.notna() & (R.actual != R.line)].copy()
R = R[((R.mk == "recyd") & (R.mu_tgt >= 3)) |
      ((R.mk == "rushyd") & (((R.pos == "RB") & (R.mu_car >= 6)) | ((R.pos == "QB") & (R.mu_car >= 3)))) |
      (R.mk == "passyd")].copy()
R["grp"] = np.where(R.mk == "rushyd", "rushyd_" + R.pos.where(R.pos == "QB", "RB"), R.mk)

W, SN, g, pl = Y.load(2016, 2025, DATA)
pg = Y.player_games(W, SN)
hist = {pid: h[["season", "week"] + list(COL.values())].to_numpy()
        for pid, h in pg[pg.season >= 2021].sort_values(["season", "week"]).groupby("player_id")}


def lines(r):
    h = hist.get(r.pid)
    if h is None:
        return (np.nan,) * 3
    m = ((h[:, 0] < r.season) | ((h[:, 0] == r.season) & (h[:, 1] < r.week))) & (h[:, 0] >= r.season - 1)
    v = h[m, 2 + list(COL).index(r.mk)].astype(float)[-16:]
    if len(v) < 6:
        return (np.nan,) * 3
    return tuple(float(np.floor(np.percentile(v, p)) + 0.5) for p in (25, 50, 75))


Ls = np.array([lines(r) for r in R.itertuples()])
R["L25"], R["L50"], R["L75"] = Ls[:, 0], Ls[:, 1], Ls[:, 2]
R = R[R.L50.notna()].reset_index(drop=True)


def crps(qm, y):
    d = y[:, None] - qm
    return float(np.mean(np.maximum(QS * d, (QS - 1) * d)))


def scale(qm, s, lo):
    med = qm[:, 10:11]
    return np.maximum(med + s[:, None] * (qm - med), lo)


def p_over(qm, L):
    t = L
    idx = (qm <= t[:, None]).sum(1)
    F = np.empty(len(t))
    lo_, hi_ = idx == 0, idx == qm.shape[1]
    mid = ~(lo_ | hi_)
    i = idx[mid]
    rr = np.nonzero(mid)[0]
    ql, qu = qm[rr, i - 1], qm[rr, i]
    F[mid] = QS[i - 1] + (t[mid] - ql) / np.maximum(qu - ql, 1e-9) * (QS[i] - QS[i - 1])
    F[lo_], F[hi_] = QS[0] / 2, 1 - (1 - QS[-1]) / 2
    return 1 - F


def brier_at(qm, x, lt):
    L = x[lt].values.astype(float)
    y = np.where(x.actual.values > L, 1.0, np.where(x.actual.values < L, 0.0, np.nan))
    ok = ~np.isnan(y)
    p = p_over(qm[ok], L[ok])
    return float(np.mean((p - y[ok]) ** 2))


res = {}
for grp, x in R.groupby("grp"):
    x = x.reset_index(drop=True)
    qm = np.vstack(x.q.values)
    lo = float(x.actual.min())
    y = x.actual.values.astype(float)
    res[grp] = {}
    for variant in ("group", "tercile"):
        out = []
        for tr, te in SPLITS:
            mtr, mte = x.season.isin(tr).values, x.season.isin(te).values
            if variant == "group":
                tiers_tr, tiers_te, cuts = np.zeros(mtr.sum(), int), np.zeros(mte.sum(), int), []
            else:
                cuts = list(np.percentile(x.med.values[mtr], [33.3, 66.7]))
                tiers_tr = np.digitize(x.med.values[mtr], cuts)
                tiers_te = np.digitize(x.med.values[mte], cuts)
            s_by = {}
            for t in np.unique(tiers_tr):
                qt, yt = qm[mtr][tiers_tr == t], y[mtr][tiers_tr == t]
                f = lambda s: crps(scale(qt, np.full(len(qt), s), lo), yt)
                s_by[int(t)] = float(minimize_scalar(f, bounds=(0.6, 1.6), method="bounded").x)
            s_te = np.array([s_by.get(int(t), 1.0) for t in tiers_te])
            q0, q1 = qm[mte], scale(qm[mte], s_te, lo)
            xt = x[mte]
            d = dict(s=s_by, crps_gain_x1e4_rel=round(1e4 * (crps(q0, y[mte]) - crps(q1, y[mte])) / crps(q0, y[mte]), 1))
            for lt in ("line", "L25", "L50", "L75"):
                d[f"brier_gain_{lt}_x1e4"] = round(1e4 * (brier_at(q0, xt, lt) - brier_at(q1, xt, lt)), 1)
            out.append(d)
        gains = {k: [o[k] for o in out] for k in out[0] if k != "s"}
        res[grp][variant] = dict(directions=out,
                                 passes={k: bool(min(v) >= 0.5) for k, v in gains.items()})
OUT.write_text(json.dumps(res, indent=1))
print(json.dumps(res, indent=1))
