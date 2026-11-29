"""Joint drop-one test for the signed QB-quality factor (P3_qb_quality.py must run first; it writes data/nfl/p3_qbq.pkl).
Same rule as research/nfl_joint2.py: with the live features in, the new one must add 1.0+ (x10^4 Brier at the stand-in
line) in BOTH directions (fit 2022-23 -> test 2024-25, and the reverse) and be active in 100+ player-games.
Nothing is saved to calibration/ (research only).
python research/backtests/P3_qb_quality_joint.py  ->  research/backtests/P3_qb_quality_joint.json"""
import json, runpy, sys
import numpy as np, pandas as pd
from scipy.optimize import minimize
sys.path.insert(0, ".")
ns = runpy.run_path("research/nfl_tests.py", run_name="features_only")
R1, p_over = ns["R"], ns["p_over"]
R2 = pd.read_pickle("data/nfl/research2_features.pkl")
R = R1.merge(R2[["pid", "season", "week", "mk", "f_bye"]].drop_duplicates(["pid", "season", "week", "mk"]), on=["pid", "season", "week", "mk"], how="left")
Q = pd.read_pickle("data/nfl/p3_qbq.pkl").drop_duplicates(["pid", "season", "week", "mk"])
R = R.merge(Q, on=["pid", "season", "week", "mk"], how="left")
for c in ("f_bye", "f_qbq", "f_qbq_chg"):
    R[c] = R[c].fillna(1.0)
GROUPS = {"passyd": ["f_blitz", "f_pa", "f_qbchg", "f_nohuddle_pre", "f_qbq"], "recyd": ["f_snap", "f_vac", "f_qbq"], "rec": ["f_snap", "f_vac", "f_qbq"]}


def brier(x, cols, b):
    s = np.ones(len(x))
    for c, bb in zip(cols, b):
        v = x[c].values; s = s * np.where(np.isfinite(v) & (v > 0), v, 1.0) ** bb
    p = np.array([p_over(q, L, f) for q, L, f in zip(x.q, x.line.values, s)])
    return np.mean((p - (x.actual > x.line).values.astype(float)) ** 2)


def fit(x, cols):
    return minimize(lambda b: brier(x, cols, b), np.full(len(cols), 0.1), method="Nelder-Mead", options=dict(maxiter=2500, xatol=1e-3, fatol=1e-9)).x if cols else np.zeros(0)


out = {}
for mk, cols in GROUPS.items():
    x = R[R.mk == mk].copy()
    rep = {}
    for tr_s, te_s in (((2022, 2023), (2024, 2025)), ((2024, 2025), (2022, 2023))):
        tr, te = x[x.season.isin(tr_s)], x[x.season.isin(te_s)]
        b = fit(tr, cols); full = brier(te, cols, b)
        rest = [k for k in cols if k != "f_qbq"]
        rep[f"test{te_s[0]}-{te_s[1]}"] = dict(coefs=dict(zip(cols, np.round(b, 3).tolist())), drop_f_qbq=round(1e4 * (brier(te, rest, fit(tr, rest)) - full), 2), n=len(te))
    act = int((x.f_qbq != 1.0).sum())
    out[mk] = dict(tests=rep, active=act, keep=bool(all(r["drop_f_qbq"] >= 1.0 for r in rep.values()) and act >= 100))
    print(mk, json.dumps(out[mk]), flush=True)
json.dump(out, open("research/backtests/P3_qb_quality_joint.json", "w"), indent=1)
