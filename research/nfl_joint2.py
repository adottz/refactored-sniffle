"""Round-2 joint test: the round-2 ideas that passed alone, fit together with the features already live, by Brier at the
stand-in line on 2022-23 then scored on 2024-25, and the reverse. Each must still add 1.0+ (x10^4) in BOTH directions
with the others in (drop-one), and must be active in at least 100 player-games. Kept strengths go to calibration/nfl_extra.json."""
import json, sys
import numpy as np, pandas as pd
from scipy.optimize import minimize
sys.path.insert(0, ".")
import runpy
ns = runpy.run_path("research/nfl_tests.py", run_name="features_only")
R1, p_over = ns["R"], ns["p_over"]
R2 = pd.read_pickle("data/nfl/research2_features.pkl")
new = ["f_ref", "f_bye", "f_opp_bye", "f_q", "f_lim"]
R = R1.merge(R2[["pid", "season", "week", "mk"] + new].drop_duplicates(["pid", "season", "week", "mk"]), on=["pid", "season", "week", "mk"], how="left")
for c in new:
    R[c] = R[c].fillna(1.0)
from pickcheck.common import load_cal, save_cal
GROUPS = {"recyd": ["f_snap", "f_vac"], "rec": ["f_snap", "f_vac"], "rushyd": ["f_snap", "f_vac_car", "f_bye", "f_opp_bye", "f_q"],
          "passyd": ["f_blitz", "f_pa", "f_qbchg", "f_nohuddle_pre"]}


def brier(x, cols, b):
    s = np.ones(len(x))
    for c, bb in zip(cols, b):
        v = x[c].values; s = s * np.where(np.isfinite(v) & (v > 0), v, 1.0) ** bb
    p = np.array([p_over(q, L, f) for q, L, f in zip(x.q, x.line.values, s)])
    return np.mean((p - (x.actual > x.line).values.astype(float)) ** 2)


def fit(x, cols):
    if not cols:
        return np.zeros(0)
    return minimize(lambda b: brier(x, cols, b), np.full(len(cols), 0.1), method="Nelder-Mead", options=dict(maxiter=2500, xatol=1e-3, fatol=1e-9)).x


out = {}
for mk, cols in GROUPS.items():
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
    active = {c: int((x[c].fillna(1.0) != 1.0).sum()) for c in cols}
    round1 = {"f_snap", "f_vac", "f_vac_car", "f_blitz", "f_pa", "f_qbchg", "f_nohuddle_pre"}
    keep = [c for c in cols if all(r["drop_one"][c] >= 1.0 for r in rep.values()) and (active[c] >= 100 or c in round1)]
    bf = fit(x, keep)
    out[mk] = dict(keep=dict(zip(keep, [round(float(v), 3) for v in bf])), tests=rep, active=active)
    print(mk, json.dumps(out[mk], indent=1, default=str), flush=True)
json.dump(out, open("research/nfl_results_round2_joint.json", "w"), indent=1, default=str)
if "--save" in sys.argv:
    prev = load_cal("nfl_extra")
    for mk, v in out.items():
        prev.setdefault(mk, {})["keep"] = v["keep"]
        prev[mk]["tests_round2"] = v["tests"]
    save_cal("nfl_extra", prev)
    print("saved to calibration/nfl_extra.json")
