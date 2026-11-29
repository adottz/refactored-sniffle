"""A2 follow-up: the ff_opportunity "expected rushing yards per game so far vs the engine's mean" idea passed alone for rushing
yards (A2_ff_opportunity.log). This reruns its joint drop-one test with the FULL live rushing set, i.e. including round 2's
coming-off-a-bye feature (rest >= 13 days from games.csv, the same definition as research/nfl_tests2.py f_rest_travel),
which A2_ff_opportunity.py left out. Also reports a split by position (RB vs QB rushing).
Run from the repo root: python research/backtests/A2_ff_opportunity_joint.py -> research/backtests/A2_ff_opportunity_joint.json"""
import json, runpy, sys
import numpy as np, pandas as pd
from scipy.optimize import minimize
sys.path.insert(0, ".")
ns = runpy.run_path("research/nfl_tests.py", run_name="features_only")
R, p_over = ns["R"], ns["p_over"]
ff = pd.read_parquet("research/data_cache/A2_ff_opportunity/ff_opp_weekly_2021_2026.parquet",
                     columns=["season", "week", "player_id", "rush_yards_gained_exp"])
ff["season"] = ff.season.astype(int); ff["week"] = ff.week.astype(int)
ff = ff[ff.player_id.notna()].sort_values(["season", "week"]).reset_index(drop=True)
g = ff.groupby(["player_id", "season"])
n = g.cumcount()
ce = g.rush_yards_gained_exp.transform(lambda s: s.shift().expanding().sum())
ff["xpg"] = np.where(n >= 2, ce / n.replace(0, np.nan), np.nan)
R = R[R.mk == "rushyd"].merge(ff[["player_id", "season", "week", "xpg"]].rename(columns={"player_id": "pid"}).drop_duplicates(["pid", "season", "week"]),
                              on=["pid", "season", "week"], how="left")
R["f_xvs"] = R.xpg / R["mean"].replace(0, np.nan)
# bye: team rest >= 13 days (schedules)
G = pd.read_csv("data/nfl/games.csv", usecols=["season", "week", "game_type", "home_team", "away_team", "home_rest", "away_rest"])
G = G[G.game_type == "REG"]
rest = pd.concat([G[["season", "week", "home_team", "home_rest"]].set_axis(["season", "week", "team", "team_rest"], axis=1),
                  G[["season", "week", "away_team", "away_rest"]].set_axis(["season", "week", "team", "team_rest"], axis=1)])
R = R.merge(rest, on=["season", "week", "team"], how="left")
R["f_bye"] = np.where(R.team_rest >= 13, np.e, 1.0)


def brier(x, cols, b):
    s = np.ones(len(x))
    for c, bb in zip(cols, b):
        v = x[c].values; s = s * np.where(np.isfinite(v) & (v > 0), v, 1.0) ** bb
    p = np.array([p_over(q, L, f) for q, L, f in zip(x.q, x.line.values, s)])
    return np.mean((p - (x.actual > x.line).values.astype(float)) ** 2)


def fit(x, cols):
    return minimize(lambda b: brier(x, cols, b), np.full(len(cols), 0.1), method="Nelder-Mead",
                    options=dict(maxiter=2000, xatol=1e-3, fatol=1e-9)).x


LIVE = ["f_snap", "f_vac_car", "f_bye"]
out = {"active_rows": int(R.f_xvs.notna().sum()), "rows": int(len(R)), "joint": {}, "by_pos": {}}
for label, x in (("all", R), ("RB", R[R.pos == "RB"]), ("QB", R[R.pos == "QB"])):
    rep = {}
    for tr_s, te_s in (((2022, 2023), (2024, 2025)), ((2024, 2025), (2022, 2023))):
        tr, te = x[x.season.isin(tr_s)], x[x.season.isin(te_s)]
        cols = LIVE + ["f_xvs"]
        b = fit(tr, cols); full = brier(te, cols, b)
        base = brier(te, LIVE, fit(tr, LIVE))
        rep[f"test{te_s[0]}-{te_s[1]}"] = dict(drop_one_gain=round(1e4 * (base - full), 2), n_test=int(len(te)),
                                               coefs=dict(zip(cols, np.round(b, 3).tolist())))
    (out["joint"] if label == "all" else out["by_pos"])[label] = rep
    print(label, json.dumps(rep), flush=True)
json.dump(out, open("research/backtests/A2_ff_opportunity_joint.json", "w"), indent=1)
print("saved research/backtests/A2_ff_opportunity_joint.json")
