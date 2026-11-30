"""VA2 (independent verifier of A2 F1): stress tests of "PFR weekly pressure rate passes for passing yards".
A2 built f_pfrpress = exp(defense's PFR pressure rate so far - mean rate 2018-2025) and found drop-one +4.32 / +3.04 next to
the four live passing features. Checks here (same harness: research/nfl_tests.py stand-in line, Brier x 10,000,
fit 2022-23 -> test 2024-25 and the reverse):
  1. Centering leak: A2's centering constant uses 2018-2025, i.e. includes the test seasons. Refit with the constant from
     2018-2021 only (before every test season) and with the training seasons' own mean.
  2. Does PFR pressure add anything beyond the free play-by-play proxy (QB hits + sacks, f_hits, round 1) and beyond the
     opponent's pass EPA allowed (f_pepa)? Drop-one of f_pfrpress with each added to the live set.
  3. Sign: b > 0 means more opponent pressure -> passing-yards distribution scaled UP. Raw check by quintile of the PFR
     rate: mean of (actual - engine mean), and observed over-rate minus the engine's P(over) at the stand-in line.
  4. Definition stability: PFR league pressure rate (pressures / dropbacks) by season 2018-2026.
Run from the repo root: python research/backtests/VA2_pfr_pressure_checks.py -> research/backtests/VA2_pfr_pressure_checks.json"""
import json, runpy, sys
import numpy as np, pandas as pd
from scipy.optimize import minimize
sys.path.insert(0, ".")
ns = runpy.run_path("research/nfl_tests.py", run_name="features_only")
R, p_over = ns["R"], ns["p_over"]
R = R[R.mk == "passyd"].copy()
DN = "data/nfl"
pf = pd.read_parquet("research/data_cache/A2_pfr_advstats/pfr_pass_week_2018_2026.parquet")
pf = pf[pf.game_type == "REG"]
press = pf.groupby(["game_id", "season", "week", "opponent"]).times_pressured.sum().reset_index().rename(columns={"opponent": "opponent_team"})
pb = pd.concat([pd.read_parquet(f"{DN}/pbp_{y}.parquet", columns=["game_id", "season", "week", "season_type", "defteam", "qb_dropback"]) for y in range(2018, 2027)])
pb = pb[(pb.season_type == "REG") & (pb.qb_dropback == 1)]
dbk = pb.groupby(["game_id", "defteam"]).size().rename("dropbacks").reset_index().rename(columns={"defteam": "opponent_team"})
press = press.merge(dbk, on=["game_id", "opponent_team"], how="inner")
press["pfr_rate"] = press.times_pressured / press.dropbacks
press = press.sort_values(["season", "week"]).reset_index(drop=True)
press["pfr_pre"] = press.groupby(["opponent_team", "season"]).pfr_rate.transform(lambda s: s.shift().expanding(min_periods=2).mean())
out = {"league_rate_by_season": {int(s): dict(rate=round(float(g.times_pressured.sum() / g.dropbacks.sum()), 4), team_games=int(len(g)))
                                 for s, g in press.groupby("season")}}
print(json.dumps(out), flush=True)
R = R.merge(press[["opponent_team", "season", "week", "pfr_pre"]], on=["opponent_team", "season", "week"], how="left")
c_all = float(press[press.season.between(2018, 2025)].pfr_rate.mean())       # A2's constant
c_pre = float(press[press.season.between(2018, 2021)].pfr_rate.mean())       # before every test season
R["f_pfr_a2"] = np.exp(R.pfr_pre - c_all)
R["f_pfr_pre21"] = np.exp(R.pfr_pre - c_pre)
out["centering"] = dict(c_2018_2025=round(c_all, 4), c_2018_2021=round(c_pre, 4))


def brier(x, cols, b):
    s = np.ones(len(x))
    for c, bb in zip(cols, b):
        v = x[c].values; s = s * np.where(np.isfinite(v) & (v > 0), v, 1.0) ** bb
    p = np.array([p_over(q, L, f) for q, L, f in zip(x.q, x.line.values, s)])
    return np.mean((p - (x.actual > x.line).values.astype(float)) ** 2)


def fit(x, cols):
    return minimize(lambda b: brier(x, cols, b), np.full(len(cols), 0.1), method="Nelder-Mead", options=dict(maxiter=1500, xatol=1e-3, fatol=1e-9)).x


LIVE = ["f_blitz", "f_pa", "f_qbchg", "f_nohuddle_pre"]
SPLITS = (((2022, 2023), (2024, 2025)), ((2024, 2025), (2022, 2023)))


def drop_one(base_cols, add_col, x=R, train_center=False):
    rep = {}
    for tr_s, te_s in SPLITS:
        xx = x.copy()
        col = add_col
        if train_center:          # centering constant from the TRAINING seasons' team-game rates only
            c = float(press[press.season.isin(tr_s)].pfr_rate.mean()); xx["f_tc"] = np.exp(xx.pfr_pre - c); col = "f_tc"
        tr, te = xx[xx.season.isin(tr_s)], xx[xx.season.isin(te_s)]
        cols = base_cols + [col]
        b = fit(tr, cols); full = brier(te, cols, b); base = brier(te, base_cols, fit(tr, base_cols))
        per_season = {}
        for s in te_s:            # gain within each test season, same fitted coefficients
            t1 = te[te.season == s]
            per_season[int(s)] = round(1e4 * (brier(t1, base_cols, fit(tr, base_cols)) - brier(t1, cols, b)), 2)
        rep[f"test{te_s[0]}-{te_s[1]}"] = dict(drop_one_gain=round(1e4 * (base - full), 2), per_test_season=per_season,
                                               coefs=dict(zip(cols, np.round(b, 3).tolist())))
    return rep


out["joint"] = {}
for label, base, col, tc in (("A2 replicate: live + pfr (centre 2018-2025)", LIVE, "f_pfr_a2", False),
                             ("live + pfr (centre 2018-2021)", LIVE, "f_pfr_pre21", False),
                             ("live + pfr (centre = training seasons)", LIVE, None, True),
                             ("live + pbp hits proxy, then + pfr", LIVE + ["f_hits"], "f_pfr_a2", False),
                             ("live + opp pass EPA allowed, then + pfr", LIVE + ["f_pepa"], "f_pfr_a2", False),
                             ("live + pbp hits proxy (proxy's own drop-one)", LIVE, "f_hits", False)):
    out["joint"][label] = drop_one(base, col, train_center=tc)
    print(label, json.dumps(out["joint"][label]), flush=True)
# sign check by quintile (rows with a PFR value)
x = R[R.pfr_pre.notna()].copy()
x["p_eng"] = [p_over(q, L, 1.0) for q, L in zip(x.q, x.line)]
x["over"] = (x.actual > x.line).astype(float)
x["qt"] = pd.qcut(x.pfr_pre, 5, labels=False)
out["sign_by_quintile"] = {int(k): dict(pfr_rate_mean=round(float(g.pfr_pre.mean()), 4), n=int(len(g)), actual_minus_engine_mean=round(float((g.actual - g["mean"]).mean()), 2),
                                        over_rate=round(float(g.over.mean()), 4), engine_p_over=round(float(g.p_eng.mean()), 4))
                           for k, g in x.groupby("qt")}
out["corr_pfr_pre_vs_opp_pass_epa_pre"] = round(float(x[["pfr_pre", "pepa"]].dropna().corr().iloc[0, 1]), 3) if "pepa" in x else None
print(json.dumps(out["sign_by_quintile"]), out["corr_pfr_pre_vs_opp_pass_epa_pre"], flush=True)
json.dump(out, open("research/backtests/VA2_pfr_pressure_checks.json", "w"), indent=1, default=str)
print("saved research/backtests/VA2_pfr_pressure_checks.json")
