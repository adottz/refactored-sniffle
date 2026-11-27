"""Joint fit of the NFL ideas that passed one-at-a-time (research/nfl_tests.py builds the features). Exponents fit jointly
by Brier at the stand-in line on 2022-23 then scored on 2024-25, and the reverse; each idea must still help with the others in
(drop-one). Saves the kept exponents to calibration/nfl_extra.json."""
import json, sys
import numpy as np
from scipy.optimize import minimize
sys.path.insert(0, ".")
import runpy
ns = runpy.run_path("research/nfl_tests.py", run_name="features_only")
R, p_over = ns["R"], ns["p_over"]
from pickcheck.common import save_cal
GROUPS = {"passyd": ["f_blitz", "f_pa", "f_qbchg", "f_nohuddle_pre", "f_rpo_pre", "f_rushers_pre"], "recyd": ["f_snap", "f_vac"], "rec": ["f_snap", "f_vac"], "rushyd": ["f_snap", "f_stack", "f_hot_rush", "f_vac_car"]}
def brier(x, cols, b):
    s = np.ones(len(x))
    for c, bb in zip(cols, b):
        v = x[c].values; s = s * np.where(np.isfinite(v) & (v > 0), v, 1.0) ** bb
    p = np.array([p_over(q, L, f) for q, L, f in zip(x.q, x.line.values, s)])
    return np.mean((p - (x.actual > x.line).values.astype(float)) ** 2)
def fit(x, cols):
    if not cols:
        return np.zeros(0)
    return minimize(lambda b: brier(x, cols, b), np.full(len(cols), 0.1), method="Nelder-Mead", options=dict(maxiter=1500, xatol=1e-3, fatol=1e-9)).x
out = {}
for mk, cols in [(k, v) for k, v in GROUPS.items() if len(sys.argv) < 2 or k in sys.argv[1:]]:
    x = R[R.mk == mk].copy()
    rep = {}
    for tr_s, te_s in (((2022, 2023), (2024, 2025)), ((2024, 2025), (2022, 2023))):
        tr, te = x[x.season.isin(tr_s)], x[x.season.isin(te_s)]
        b = fit(tr, cols); full = brier(te, cols, b); base = brier(te, [], [])
        drop = {}
        for c in cols:
            rest = [k for k in cols if k != c]
            drop[c] = round(1e4 * (brier(te, rest, fit(tr, rest)) - full), 2)
        rep[f"test{te_s[0]}-{te_s[1]}"] = dict(gain_all=round(1e4 * (base - full), 2), coefs=dict(zip(cols, np.round(b, 3))), drop_one=drop)
    keep = [c for c in cols if all(r["drop_one"][c] >= 1.0 for r in rep.values())]      # must add 1.0+ in BOTH directions with the others in
    bf = fit(x, keep)
    out[mk] = dict(keep=dict(zip(keep, [round(float(v), 3) for v in bf])), tests=rep)
    print(mk, json.dumps(out[mk], indent=1, default=str), flush=True)
from pickcheck.common import load_cal
prev = load_cal("nfl_extra"); prev.update(out); save_cal("nfl_extra", prev)
