"""Joint drop-one test for the Phase 3 candidates (run P3_qb_quality.py and P3_qb_volume.py first).
Each candidate must add 1.0+ (x10^4 Brier at the stand-in line) in BOTH directions with the live features and the other
candidates in, and be active in 100+ player-games (house rule from research/nfl_joint2.py). Research only: nothing is saved
to calibration/ unless --save is given, which writes the kept strengths (fit on all of 2022-2025 jointly with the live
features) to calibration/nfl_extra.json on this branch.
python research/backtests/P3_joint.py [--save]  ->  research/backtests/P3_joint.json"""
import json, runpy, sys
import numpy as np, pandas as pd
from scipy.optimize import minimize
sys.path.insert(0, ".")
ns = runpy.run_path("research/nfl_tests.py", run_name="features_only")
R1, p_over = ns["R"], ns["p_over"]
R2 = pd.read_pickle("data/nfl/research2_features.pkl")
R = R1.merge(R2[["pid", "season", "week", "mk", "f_bye"]].drop_duplicates(["pid", "season", "week", "mk"]), on=["pid", "season", "week", "mk"], how="left")
for f in ("p3_qbq.pkl", "p3_qbvol.pkl"):
    X = pd.read_pickle(f"data/nfl/{f}").drop_duplicates(["pid", "season", "week", "mk"])
    R = R.merge(X, on=["pid", "season", "week", "mk"], how="left")
for c in ("f_bye", "f_qbq", "f_qbq_chg", "f_qbvol"):
    R[c] = R[c].fillna(1.0)
LIVE = {"passyd": ["f_blitz", "f_pa", "f_qbchg", "f_nohuddle_pre"], "recyd": ["f_snap", "f_vac"], "rec": ["f_snap", "f_vac"]}
NEW = {"passyd": ["f_qbq"], "recyd": ["f_qbq", "f_qbvol"], "rec": ["f_qbvol"]}


def brier(x, cols, b):
    s = np.ones(len(x))
    for c, bb in zip(cols, b):
        v = x[c].values; s = s * np.where(np.isfinite(v) & (v > 0), v, 1.0) ** bb
    p = np.array([p_over(q, L, f) for q, L, f in zip(x.q, x.line.values, s)])
    return np.mean((p - (x.actual > x.line).values.astype(float)) ** 2)


def fit(x, cols):
    return minimize(lambda b: brier(x, cols, b), np.full(len(cols), 0.1), method="Nelder-Mead", options=dict(maxiter=4000, xatol=1e-3, fatol=1e-9)).x if cols else np.zeros(0)


out = {}
for mk in LIVE:
    cols = LIVE[mk] + NEW[mk]
    x = R[R.mk == mk].copy()
    rep = {}
    for tr_s, te_s in (((2022, 2023), (2024, 2025)), ((2024, 2025), (2022, 2023))):
        tr, te = x[x.season.isin(tr_s)], x[x.season.isin(te_s)]
        b = fit(tr, cols); full = brier(te, cols, b); base = brier(te, LIVE[mk], fit(tr, LIVE[mk]))
        drop = {c: round(1e4 * (brier(te, [k for k in cols if k != c], fit(tr, [k for k in cols if k != c])) - full), 2) for c in NEW[mk]}
        rep[f"test{te_s[0]}-{te_s[1]}"] = dict(coefs=dict(zip(cols, np.round(b, 3).tolist())), gain_vs_live=round(1e4 * (base - full), 2), drop_one=drop, n=len(te))
    active = {c: int((x[c] != 1.0).sum()) for c in NEW[mk]}
    keep_new = [c for c in NEW[mk] if all(r["drop_one"][c] >= 1.0 for r in rep.values()) and active[c] >= 100]
    final = LIVE[mk] + keep_new
    bf = fit(x, final)
    out[mk] = dict(tests=rep, active=active, keep_new=keep_new, final_strengths=dict(zip(final, [round(float(v), 3) for v in bf])))
    print(mk, json.dumps(out[mk]), flush=True)
json.dump(out, open("research/backtests/P3_joint.json", "w"), indent=1)
if "--save" in sys.argv:
    from pickcheck.common import load_cal, save_cal
    prev = load_cal("nfl_extra")
    for mk, v in out.items():
        if v["keep_new"]:
            prev.setdefault(mk, {})["keep"] = v["final_strengths"]
            prev[mk]["tests_nfl_scout"] = v["tests"]
    save_cal("nfl_extra", prev)
    print("saved kept strengths to calibration/nfl_extra.json")
