"""VA2 (independent verifier of A2 F2): confirmatory test of "ff_opportunity expected rushing yards helps QB rushing yards".
A2 chose the QB split AFTER seeing the pooled result (+21.65 / +8.56 on 2022-25) and asked for a confirmatory run on data
not used to choose it. Here:
  1. Rebuild the yardage engine's walk-forward QB predictions for 2021 and 2026 (weeks 3+, games played so far) with the
     production functions in pickcheck/nfl/yards.py (imported, not modified; nothing written to data/ or pickcheck/).
     Per-play pools use seasons 2019..S-1 (the live rule; avoids audit item 11's look-ahead). 2025 is rebuilt too, only to
     check that today's engine code reproduces the stored 2022-2025 predictions (data/nfl/yards_validation.pkl).
  2. Same features as A2_ff_opportunity_joint.py: live rushing set f_snap, f_vac_car (round 1 definition), f_bye, plus
     f_xvs = ff_opportunity expected rushing yards per game so far / engine mean.
  3. Fit LIVE and LIVE+f_xvs on ALL QB rows 2022-2025 (the stored predictions), then score both on the new 2021 and 2026
     QB rows. Gain = Brier(LIVE) - Brier(LIVE+f_xvs), x 10,000, with a paired bootstrap 90% interval (2,000 resamples).
Run from the repo root: python research/backtests/VA2_ffopp_confirm.py -> research/backtests/VA2_ffopp_confirm.json"""
import json, runpy, sys
import numpy as np, pandas as pd
from scipy.optimize import minimize
sys.path.insert(0, ".")
from pickcheck.nfl import yards as Y
DN = "data/nfl"
QS = Y.QS if hasattr(Y, "QS") else None
W, SN, g, pl = Y.load(2016, 2026, DN)                 # all files exist locally: load() downloads only missing files
pg = Y.player_games(W, SN); tg = Y.team_games(pg, g)
pos = Y.pos_map(pl)
NEW = (2021, 2025, 2026)
rows = []
for S in NEW:
    D = Y.play_dists(DN, range(2019, S), pos)
    rng = np.random.default_rng(7 + S)
    league = Y.league_priors(pg, tg, list(range(S - 4, S)))
    Rv = Y.volume_rows(pg, tg, list(range(S - 4, S)), league); coef = Y.fit_volume(Rv)
    K = Y.fit_dispersion(pg, tg, list(range(S - 3, S)), league, coef)
    for Wk in range(3, 19):
        if not ((pg.season == S) & (pg.week == Wk)).any():
            continue
        X, team = Y.features(pg[pg.season.between(S - 1, S)], tg, S, Wk, league)
        gw = tg[(tg.season == S) & (tg.week == Wk)][["team", "opponent_team", "spread", "total"]].drop_duplicates("team")
        P = Y.project(X, team, gw, coef, league)
        act = pg[(pg.season == S) & (pg.week == Wk)][["player_id", "team", "carries", "rushing_yards"]]
        P = P.merge(act, on=["player_id", "team"], how="inner", suffixes=("", "_act"))
        qbs = Y.starters(pg, S, Wk); NL = Y.naive_lines(pg, S, Wk)
        for r in P.to_dict("records"):
            if r["position"] != "QB" or r["player_id"] not in qbs:
                continue
            sims = Y.simulate(r, D, K, rng, 3000)
            if "rushyd" not in sims:
                continue
            sm = sims["rushyd"]; L = NL["rushyd"].get(r["player_id"])
            rows.append(dict(season=S, week=Wk, pid=r["player_id"], pos="QB", mk="rushyd", actual=float(r["rushing_yards_act"]), mean=float(sm.mean()),
                             q=np.quantile(sm, Y.QS).tolist(), mu_car=r["mu_car"], line=L, team=r["team"]))
    print("built", S, sum(1 for z in rows if z["season"] == S), flush=True)
NR = pd.DataFrame(rows)
NR = NR[NR.line.notna() & (NR.actual != NR.line) & (NR.mu_car >= 3)].copy()
# --- harness rows (stored predictions 2022-2025), QB rushing, with A2's features
ns = runpy.run_path("research/nfl_tests.py", run_name="features_only")
R, p_over = ns["R"], ns["p_over"]
R = R[(R.mk == "rushyd") & (R.pos == "QB")].copy()
out = {}
# engine-code consistency: rebuilt 2025 QB rushing means vs stored ones
chk = NR[NR.season == 2025].merge(R[R.season == 2025][["pid", "week", "mean"]], on=["pid", "week"], suffixes=("_new", "_stored"))
out["consistency_2025"] = dict(matched=int(len(chk)), corr_mean=round(float(chk[["mean_new", "mean_stored"]].corr().iloc[0, 1]), 4),
                               mean_abs_diff=round(float((chk.mean_new - chk.mean_stored).abs().mean()), 3), stored_mean=round(float(chk.mean_stored.mean()), 3))
print(json.dumps(out), flush=True)
NR = NR[NR.season != 2025]
# --- features for new rows (same definitions as research/nfl_tests.py and A2_ff_opportunity_joint.py)
Wk_all = pd.concat([pd.read_parquet(f"{DN}/stats_player_week_{y}.parquet", columns=["player_id", "season", "week", "season_type", "team", "carries"]) for y in (2021, 2026)])
Wk_all = Wk_all[Wk_all.season_type == "REG"].sort_values(["season", "week"]).reset_index(drop=True)
Wk_all["car_sh"] = Wk_all.carries / Wk_all.groupby(["team", "season", "week"]).carries.transform("sum").replace(0, np.nan)
vr = []
for (s_, t), grp in Wk_all.groupby(["season", "team"]):
    for w in sorted(grp.week.unique())[1:]:
        before = grp[grp.week < w]; sh = before.groupby("player_id").car_sh.mean(); cnt = before.groupby("player_id").size()
        regs = sh[(sh >= 0.20) & (cnt >= 2)].index; played = set(grp[grp.week == w].player_id)
        vr.append(dict(season=s_, team=t, week=w, vac_car=sh[[p for p in regs if p not in played]].sum()))
NR = NR.merge(pd.DataFrame(vr), on=["season", "team", "week"], how="left"); NR["f_vac_car"] = 1 + NR.vac_car.fillna(0)
plm = pd.read_parquet(f"{DN}/players.parquet", columns=["gsis_id", "pfr_id"]).dropna().drop_duplicates("pfr_id")
sn = pd.concat([pd.read_parquet(f"{DN}/snap_counts_{y}.parquet") for y in (2021, 2026)])
sn = sn[sn.game_type == "REG"].merge(plm, left_on="pfr_player_id", right_on="pfr_id").sort_values(["season", "week"]).reset_index(drop=True)
gg = sn.groupby(["gsis_id", "season"])
sn["snap_l2"] = gg.offense_pct.transform(lambda s: s.shift().rolling(2, min_periods=2).mean())
sn["snap_std"] = gg.offense_pct.transform(lambda s: s.shift().expanding(min_periods=3).mean())
NR = NR.merge(sn[["gsis_id", "season", "week", "snap_l2", "snap_std"]].rename(columns={"gsis_id": "pid"}).drop_duplicates(["pid", "season", "week"]), on=["pid", "season", "week"], how="left")
NR["f_snap"] = NR.snap_l2 / NR.snap_std
G = pd.read_csv(f"{DN}/games.csv", usecols=["season", "week", "game_type", "home_team", "away_team", "home_rest", "away_rest"]); G = G[G.game_type == "REG"]
rest = pd.concat([G[["season", "week", "home_team", "home_rest"]].set_axis(["season", "week", "team", "team_rest"], axis=1),
                  G[["season", "week", "away_team", "away_rest"]].set_axis(["season", "week", "team", "team_rest"], axis=1)])
ff = pd.read_parquet("research/data_cache/A2_ff_opportunity/ff_opp_weekly_2021_2026.parquet", columns=["season", "week", "player_id", "rush_yards_gained_exp"])
ff["season"] = ff.season.astype(int); ff["week"] = ff.week.astype(int)
ff = ff[ff.player_id.notna()].sort_values(["season", "week"]).reset_index(drop=True); g2 = ff.groupby(["player_id", "season"]); n = g2.cumcount()
ff["xpg"] = np.where(n >= 2, g2.rush_yards_gained_exp.transform(lambda s: s.shift().expanding().sum()) / n.replace(0, np.nan), np.nan)
FF = ff[["player_id", "season", "week", "xpg"]].rename(columns={"player_id": "pid"}).drop_duplicates(["pid", "season", "week"])
for name in ("R", "NR"):
    df = R if name == "R" else NR
    df = df.merge(rest, on=["season", "week", "team"], how="left").merge(FF, on=["pid", "season", "week"], how="left")
    df["f_bye"] = np.where(df.team_rest >= 13, np.e, 1.0); df["f_xvs"] = df.xpg / df["mean"].replace(0, np.nan)
    if name == "R": R = df
    else: NR = df


def probs(x, cols, b):
    s = np.ones(len(x))
    for c, bb in zip(cols, b):
        v = x[c].values; s = s * np.where(np.isfinite(v) & (v > 0), v, 1.0) ** bb
    return np.array([p_over(q, L, f) for q, L, f in zip(x.q, x.line.values, s)])


def brier(x, cols, b):
    return np.mean((probs(x, cols, b) - (x.actual > x.line).values.astype(float)) ** 2)


def fit(x, cols):
    return minimize(lambda b: brier(x, cols, b), np.full(len(cols), 0.1), method="Nelder-Mead", options=dict(maxiter=2000, xatol=1e-3, fatol=1e-9)).x


LIVE = ["f_snap", "f_vac_car", "f_bye"]; FULL = LIVE + ["f_xvs"]
b_live, b_full = fit(R, LIVE), fit(R, FULL)
out["fit_2022_2025"] = dict(n=int(len(R)), live=dict(zip(LIVE, np.round(b_live, 3).tolist())), full=dict(zip(FULL, np.round(b_full, 3).tolist())))
rng = np.random.default_rng(1)
out["confirm"] = {}
for label, x in (("2021", NR[NR.season == 2021]), ("2026_to_date", NR[NR.season == 2026]), ("2021+2026", NR)):
    y = (x.actual > x.line).values.astype(float)
    p0, p1, pe = probs(x, LIVE, b_live), probs(x, FULL, b_full), probs(x, [], [])
    d = (p0 - y) ** 2 - (p1 - y) ** 2
    bs = [d[rng.integers(0, len(d), len(d))].mean() for _ in range(2000)]
    out["confirm"][label] = dict(n=int(len(x)), active_f_xvs=int(x.f_xvs.notna().sum()), gain_vs_live=round(1e4 * float(d.mean()), 2),
                                 ci90=[round(1e4 * float(np.quantile(bs, 0.05)), 2), round(1e4 * float(np.quantile(bs, 0.95)), 2)],
                                 brier_engine=round(float(np.mean((pe - y) ** 2)), 4), brier_live=round(float(np.mean((p0 - y) ** 2)), 4),
                                 brier_live_xvs=round(float(np.mean((p1 - y) ** 2)), 4))
    print(label, json.dumps(out["confirm"][label]), flush=True)
json.dump(out, open("research/backtests/VA2_ffopp_confirm.json", "w"), indent=1, default=str)
print("saved research/backtests/VA2_ffopp_confirm.json")
