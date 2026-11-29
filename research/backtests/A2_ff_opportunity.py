"""A2 (data sources): does nflverse/ffverse ff_opportunity (expected receptions / yards per player-game from an xgboost model trained
on 2006-2020 play-by-play, so out of sample for 2022-2025) add anything to the yardage engine as a pre-game feature?

Features (season to date, earlier weeks only, shrunk with a small prior so a 1-2 game sample can't swing it):
  f_xluck_*  = (expected so far + k) / (actual so far + k): above 1 means the player has under-run his opportunity so far.
  f_xvs_*    = expected yards per game so far / the engine's mean: the opportunity model's level vs the engine's.
Same house harness as round 1 (research/nfl_tests.py run(): b fit 2022-23 -> scored 2024-25 and the reverse; Brier at the
stand-in line x 10,000). Ideas that pass alone are then fit next to the live features (drop-one), nothing saved to calibration.
Run from the repo root: python research/backtests/A2_ff_opportunity.py"""
import json, runpy, sys
import numpy as np, pandas as pd
from scipy.optimize import minimize
sys.path.insert(0, ".")
ns = runpy.run_path("research/nfl_tests.py", run_name="features_only")
R, p_over, run = ns["R"], ns["p_over"], ns["run"]
ff = pd.read_parquet("research/data_cache/A2_ff_opportunity/ff_opp_weekly_2021_2026.parquet")
ff["season"] = ff.season.astype(int); ff["week"] = ff.week.astype(int)
ff = ff[ff.player_id.notna()].sort_values(["season", "week"]).reset_index(drop=True)
g = ff.groupby(["player_id", "season"])
pairs = {"recyd": ("rec_yards_gained", "rec_yards_gained_exp", 60.0), "rec": ("receptions", "receptions_exp", 6.0),
         "rushyd": ("rush_yards_gained", "rush_yards_gained_exp", 60.0), "passyd": ("pass_yards_gained", "pass_yards_gained_exp", 300.0)}
for mk, (act, exp_, k) in pairs.items():
    ca = g[act].transform(lambda s: s.shift().expanding().sum()); ce = g[exp_].transform(lambda s: s.shift().expanding().sum())
    n = g.cumcount()
    ff[f"xluck_{mk}"] = np.where(n >= 2, (ce + k) / (ca + k), np.nan)
    ff[f"xpg_{mk}"] = np.where(n >= 2, ce / n.replace(0, np.nan), np.nan)
keep = ["player_id", "season", "week"] + [c for c in ff.columns if c.startswith("xluck_") or c.startswith("xpg_")]
R = R.merge(ff[keep].rename(columns={"player_id": "pid"}).drop_duplicates(["pid", "season", "week"]), on=["pid", "season", "week"], how="left")
for mk in pairs:
    m = R.mk == mk
    R.loc[m, "f_xluck"] = R.loc[m, f"xluck_{mk}"]
    R.loc[m, "f_xvs"] = R.loc[m, f"xpg_{mk}"] / R.loc[m, "mean"].replace(0, np.nan)
run.__globals__["R"] = R
out = {"alone": []}
for name, col in (("ff_opportunity: expected vs actual so far (luck)", "f_xluck"), ("ff_opportunity: expected per game vs engine mean", "f_xvs")):
    r = run(name, ["recyd", "rec", "rushyd", "passyd"], col); out["alone"] += r
    for z in r:
        print(f"{'PASS' if z['passes'] else 'fail'}  {z['idea'][:52]:52} {z['market']:7} gain {z['gain_a']:+6.2f} / {z['gain_b']:+6.2f}  b {z['b_a']:+.3f} / {z['b_b']:+.3f}  n={z['n']}", flush=True)
out["active_rows"] = {mk: int(R[(R.mk == mk) & R.f_xluck.notna()].shape[0]) for mk in pairs}
# joint drop-one next to the live features for any market where an idea passed alone
LIVE = {"passyd": ["f_blitz", "f_pa", "f_qbchg", "f_nohuddle_pre"], "recyd": ["f_snap", "f_vac"], "rec": ["f_snap", "f_vac"], "rushyd": ["f_snap", "f_vac_car"]}
def brier(x, cols, b):
    s = np.ones(len(x))
    for c, bb in zip(cols, b):
        v = x[c].values; s = s * np.where(np.isfinite(v) & (v > 0), v, 1.0) ** bb
    p = np.array([p_over(q, L, f) for q, L, f in zip(x.q, x.line.values, s)])
    return np.mean((p - (x.actual > x.line).values.astype(float)) ** 2)
def fit(x, cols):
    return minimize(lambda b: brier(x, cols, b), np.full(len(cols), 0.1), method="Nelder-Mead", options=dict(maxiter=1500, xatol=1e-3, fatol=1e-9)).x if cols else np.zeros(0)
out["joint"] = {}
for z in out["alone"]:
    if not z["passes"]:
        continue
    mk = z["market"]; col = "f_xluck" if "luck" in z["idea"] else "f_xvs"; cols = LIVE[mk] + [col]
    x = R[R.mk == mk].copy(); rep = {}
    for tr_s, te_s in (((2022, 2023), (2024, 2025)), ((2024, 2025), (2022, 2023))):
        tr, te = x[x.season.isin(tr_s)], x[x.season.isin(te_s)]
        b = fit(tr, cols); full = brier(te, cols, b)
        rest = LIVE[mk]; base = brier(te, rest, fit(tr, rest))
        rep[f"test{te_s[0]}-{te_s[1]}"] = dict(drop_one_gain=round(1e4 * (base - full), 2), coefs=dict(zip(cols, np.round(b, 3).tolist())))
    out["joint"][f"{mk}:{col}"] = rep
    print(mk, col, json.dumps(rep), flush=True)
json.dump(out, open("research/backtests/A2_ff_opportunity.json", "w"), indent=1, default=str)
print("saved research/backtests/A2_ff_opportunity.json")
