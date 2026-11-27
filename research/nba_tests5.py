"""Fifth NBA batch: vacated assists and vacated rebounds (missing rotation teammates' share of the team's assists / rebounds)."""
import sys, json
import numpy as np, pandas as pd
from scipy.optimize import minimize
from scipy.special import gammaln
sys.path.insert(0, ".")
from pickcheck.nba import data as D, props as PR, game as GM
seasons = list(range(2022, D.season_label()))
d = D.player_box(seasons)
F, _, _, _ = PR.build(d)
pw, _ = GM.player_walk(d)
pw = pw.sort_values(["pid", "date"])
for k in ("ast", "reb"):
    pw[k + "_avg"] = pw.groupby("pid")[k].transform(lambda s: s.shift().rolling(10, min_periods=3).mean())
rot = pw[(pw.avg_min >= 12) & (pw.last_team == pw.team) & ((pw.date - pw.last_date).dt.days <= 21)]
team_avg = d[d.played].groupby(["game_id", "team"])[["ast", "reb"]].sum().reset_index().sort_values("game_id")
for k in ("ast", "reb"):
    vac = rot[~rot.played].groupby(["game_id", "team"])[k + "_avg"].sum()
    F["vac_" + k] = F.set_index(["game_id", "team"]).index.map(vac).fillna(0.0).values
tm = d[d.played].groupby(["team", "date"])[["ast", "reb"]].sum().reset_index().sort_values("date")
for k in ("ast", "reb"):
    tm[k + "_tavg"] = tm.groupby("team")[k].transform(lambda s: s.shift().rolling(10, min_periods=3).mean())
F = F.merge(tm[["team", "date", "ast_tavg", "reb_tavg"]], on=["team", "date"], how="left")
F["f_vac_ast"] = np.log1p(F.vac_ast / F.ast_tavg); F["f_vac_reb"] = np.log1p(F.vac_reb / F.reb_tavg)
def nb(y, m, r): return gammaln(y + r) - gammaln(r) - gammaln(y + 1) + r * np.log(r / (r + m)) + y * np.log(m / (r + m))
G = {}
for s in (2025, 2026):
    g = PR.rates(F.copy(), PR.priors(F, [s - 2, s - 1])); G[s] = g[(g.season == s) & (g.n_prev >= 5) & (g.min_proj >= 15) & (g["min"] >= 10)]
for stat, col in (("ast", "f_vac_ast"), ("reb", "f_vac_reb")):
    gains = []
    for a, b in ((2025, 2026), (2026, 2025)):
        def fit(x, use):
            def nll(v):
                m = np.clip(x["rate_" + stat] * x["min"] * x["f_" + stat] * np.exp(v[0] * x[col].fillna(0) if use else 0), 1e-3, None)
                return -np.mean(nb(x[stat].values, m, np.exp(v[1])))
            return minimize(nll, [0.0, 1.0], method="Nelder-Mead").x
        def score(x, v, use):
            m = np.clip(x["rate_" + stat] * x["min"] * x["f_" + stat] * np.exp(v[0] * x[col].fillna(0) if use else 0), 1e-3, None)
            return np.mean(nb(x[stat].values, m, np.exp(v[1])))
        v1, v0 = fit(G[a], True), fit(G[a], False)
        gains.append((round(1e4 * (score(G[b], v1, True) - score(G[b], v0, False)), 2), round(float(v1[0]), 3)))
    ok = min(g[0] for g in gains) >= 1.0 and np.sign(gains[0][1]) == np.sign(gains[1][1])
    print(f"{'PASS' if ok else 'fail'}  Vacated {stat} (teammates out, share of team {stat})  gains {[g[0] for g in gains]} strength {[g[1] for g in gains]}")
