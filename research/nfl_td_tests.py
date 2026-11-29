"""Anytime-TD ideas (Nov 29, 2026), on the TD engine's walk-forward predictions for 2022-2025 (each season fit only on
earlier seasons). Each idea multiplies the expected TDs by factor^b; b fit on 2022-23 and scored on 2024-25, then the
reverse. Score: Brier (x10^4). Pass = helps in both directions with the same sign, active in 100+ player-games.
python research/nfl_td_tests.py"""
import json, sys
import numpy as np, pandas as pd
from scipy.optimize import minimize_scalar
sys.path.insert(0, ".")
from pickcheck.common import path
from pickcheck.nfl import td as TD

DATA = str(path("nfl", "x").parent)
d, g = TD.load(2016, 2025, DATA)
imp = TD.team_imp(g); pg, tg = TD.skill_tables(d); ps = TD.priors(pg, tg)
R = TD.training_rows(pg, tg, ps, imp, list(range(2017, 2026)))
out = []
for s in range(2022, 2026):
    tr, te = R[R.season < s], R[R.season == s]
    t = TD.fit(TD.design(tr, 20, 25, 0.5), tr.imp.values, tr.scored.values, [0.01, 0.01, 0.005, 0.0005])
    out.append(te.assign(lam=te.imp.values * (TD.design(te, 20, 25, 0.5) @ t)))
O = pd.concat(out, ignore_index=True)
O["p"] = 1 - np.exp(-O.lam)
print("walk-forward Brier", round(float(np.mean((O.p - O.scored) ** 2)), 5), "n", len(O), flush=True)

# ---- end-zone targets and inside-5 opportunities, season to date (before the week)
x = pd.concat([pd.read_parquet(f"data/nfl/pbp_{y}.parquet", columns=["season", "week", "season_type", "play_type", "posteam", "receiver_player_id",
                                                                    "rusher_player_id", "air_yards", "yardline_100"]) for y in range(2021, 2026)])
x = x[(x.season_type == "REG") & x.play_type.isin(["pass", "run"])].copy()
x["pid"] = np.where(x.play_type == "pass", x.receiver_player_id, x.rusher_player_id)
x = x[x.pid.notna()]
x["ez"] = ((x.play_type == "pass") & (x.air_yards >= x.yardline_100)).astype(int)
x["in5"] = (x.yardline_100 <= 5).astype(int)
pw = x.groupby(["season", "week", "posteam", "pid"])[["ez", "in5"]].sum().reset_index()
tw = x.groupby(["season", "week", "posteam"])[["ez", "in5"]].sum().rename(columns={"ez": "T_ez", "in5": "T_in5"}).reset_index()
pw = pw.merge(tw, on=["season", "week", "posteam"]).sort_values(["season", "week"])
pw = pw.rename(columns={"posteam": "team"})
def std(df, num, den):
    g_ = df.groupby(["season", "team", "pid"])
    return (g_[num].cumsum() - df[num]), (g_[den].cumsum() - df[den])
# season-to-date sums before each week, then attach to O by (season, week, team, pid) using the last row before the week
rows = []
for (s_, t_, p_), grp in pw.groupby(["season", "team", "pid"]):
    ce = ct = c5 = c5t = 0
    team_weeks = grp.set_index("week")
    for w in range(1, 19):
        rows.append((s_, w, t_, p_, ce, ct, c5, c5t))
        if w in team_weeks.index:
            r = team_weeks.loc[w]
            ce += r.ez; ct += r.T_ez; c5 += r.in5; c5t += r.T_in5
F = pd.DataFrame(rows, columns=["season", "week", "team", "pid", "ez", "T_ez", "in5", "T_in5"])
# team totals must count weeks the player missed too
tt = tw.rename(columns={"posteam": "team"}).sort_values(["season", "week"])
tt["cT_ez"] = tt.groupby(["season", "team"]).T_ez.cumsum() - tt.T_ez; tt["cT_in5"] = tt.groupby(["season", "team"]).T_in5.cumsum() - tt.T_in5
O = O.merge(F[["season", "week", "team", "pid", "ez", "in5"]], on=["season", "week", "team", "pid"], how="left")
O = O.merge(tt[["season", "week", "team", "cT_ez", "cT_in5"]], on=["season", "week", "team"], how="left")
O["ez_sh"] = (O.ez.fillna(0) + 2 * O.c_sh) / (O.cT_ez.fillna(0) + 2)
O["in5_sh"] = (O.in5.fillna(0) + 3 * O.c_sh10) / (O.cT_in5.fillna(0) + 3)
O["f_ez"] = np.exp(O.ez_sh - O.c_sh)                    # end-zone role beyond his overall share
O["f_in5"] = np.exp(O.in5_sh - O.c_sh10)                # goal-line role beyond his inside-10 share
# own injury tag and bye
inj = pd.concat([pd.read_parquet(f"data/nfl/injuries_{y}.parquet") for y in range(2022, 2026)])
inj = inj[inj.game_type == "REG"].drop_duplicates(["season", "week", "gsis_id"], keep="last")
O = O.merge(inj[["season", "week", "gsis_id", "report_status"]].rename(columns={"gsis_id": "pid"}), on=["season", "week", "pid"], how="left")
O["f_q"] = np.where(O.report_status == "Questionable", np.e, 1.0)
G = pd.read_csv("data/nfl/games.csv")
rest = pd.concat([G[["season", "week", "home_team", "home_rest"]].rename(columns={"home_team": "team", "home_rest": "rest"}),
                  G[["season", "week", "away_team", "away_rest"]].rename(columns={"away_team": "team", "away_rest": "rest"})])
O = O.merge(rest, on=["season", "week", "team"], how="left")
O["f_bye"] = np.where(O.rest >= 13, np.e, 1.0)


def brier(x, col, b):
    lam = x.lam.values * (x[col].values ** b)
    return float(np.mean((1 - np.exp(-lam) - x.scored.values) ** 2))


res = []
for col, name in (("f_ez", "End-zone target share beyond overall share"), ("f_in5", "Inside-5 share beyond inside-10 share"),
                  ("f_q", "Own injury tag: Questionable but active"), ("f_bye", "Coming off a bye")):
    gains = []
    for tr_s, te_s in (((2022, 2023), (2024, 2025)), ((2024, 2025), (2022, 2023))):
        tr, te = O[O.season.isin(tr_s)], O[O.season.isin(te_s)]
        b = minimize_scalar(lambda b: brier(tr, col, b), bounds=(-3, 3), method="bounded").x
        gains.append((round(1e4 * (brier(te, col, 0) - brier(te, col, b)), 2), round(float(b), 3)))
    act = int((O[col] != 1.0).sum())
    z = dict(idea=name, col=col, gain_a=gains[0][0], gain_b=gains[1][0], b_a=gains[0][1], b_b=gains[1][1], active=act,
             passes=bool(min(gains[0][0], gains[1][0]) >= 0.5 and np.sign(gains[0][1]) == np.sign(gains[1][1]) and act >= 100))
    res.append(z)
    print(f"{'PASS' if z['passes'] else 'fail'}  {name:46} gain {z['gain_a']:+.2f} / {z['gain_b']:+.2f}  strength {z['b_a']:+.3f} / {z['b_b']:+.3f}  active {act}", flush=True)
O.to_pickle("data/nfl/td_research.pkl")
json.dump(res, open("research/nfl_results_td.json", "w"), indent=1)
