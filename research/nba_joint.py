"""Joint fit of the NBA ideas that passed one-at-a-time: each must still add when the others are in (drop-one test),
fit on one season and scored on the other, both directions. Saves the final coefficients to calibration/nba_props.json "extra"."""
import json, sys
import numpy as np, pandas as pd
from scipy.optimize import minimize
from scipy.special import gammaln
sys.path.insert(0, ".")
from pickcheck.common import load_cal, save_cal
from pickcheck.nba import data as D, props as PR, features as X

seasons = list(range(2022, D.season_label()))
d = D.player_box(seasons); tb = X.prep_team(D.team_box(seasons))
F, _, _, _ = PR.build(d)
own, _ = X.team_walk(tb, X.TEAM_OWN, "own"); opp, _ = X.team_walk(tb, X.TEAM_OPP, "opp")
F = F.merge(own, on=["game_id", "team"], how="left")
F = F.merge(opp.rename(columns={"team": "opp"}), on=["game_id", "opp"], how="left")
from pickcheck.nba import game as GM
pw, _ = GM.player_walk(d)
v, _, _ = GM.missing_value(pw)
F["opp_missing"] = F.set_index(["game_id", "opp"]).index.map(v).fillna(0.0).values          # opponent's missing on/off value
pw = pw.sort_values(["pid", "date"]); pw["ast_avg"] = pw.groupby("pid").ast.transform(lambda s: s.shift().rolling(10, min_periods=3).mean())
rot = pw[(pw.avg_min >= 12) & (pw.last_team == pw.team) & ((pw.date - pw.last_date).dt.days <= 21)]
F["vac_ast"] = F.set_index(["game_id", "team"]).index.map(rot[~rot.played].groupby(["game_id", "team"]).ast_avg.sum()).fillna(0.0).values
tm = d[d.played].groupby(["team", "date"]).ast.sum().reset_index().sort_values("date")
tm["ast_tavg"] = tm.groupby("team").ast.transform(lambda s: s.shift().rolling(10, min_periods=3).mean())
F = F.merge(tm[["team", "date", "ast_tavg"]], on=["team", "date"], how="left")
for c in ["three_point_field_goals_attempted", "field_goals_attempted"]:
    d[c] = pd.to_numeric(d[c], errors="coerce").fillna(0.0)
F = F.sort_values(["pid", "date"]).reset_index(drop=True); gv = F.groupby("pid")
for c, nm in (("three_point_field_goals_attempted", "3pa"), ("field_goals_attempted", "fga")):
    F["vt_" + nm] = (gv[c].transform(lambda s: s.shift().rolling(5, min_periods=5).sum()) / gv["min"].transform(lambda s: s.shift().rolling(5, min_periods=5).sum())) / \
                    (gv[c].transform(lambda s: s.shift().rolling(25, min_periods=10).sum()) / gv["min"].transform(lambda s: s.shift().rolling(25, min_periods=10).sum()))
F = F.sort_values(["pid", "date"])
for k in ["pts", "ast"]:
    F["l5_" + k] = F.groupby("pid")[k].transform(lambda s: s.shift().rolling(5, min_periods=5).sum()) / F.groupby("pid")["min"].transform(lambda s: s.shift().rolling(5, min_periods=5).sum())
def nb(y, m, r): return gammaln(y + r) - gammaln(r) - gammaln(y + 1) + r * np.log(r / (r + m)) + y * np.log(m / (r + m))
FEATS = {"ast": {"own_fgpct": lambda x: x.own_fgpct, "l5": lambda x: x.l5_ast / x.rate_ast,
                 "vac_ast": lambda x: 1 + x.vac_ast / x.ast_tavg, "opp_missing": lambda x: np.exp(x.opp_missing)},
         "pts": {"l5": lambda x: x.l5_pts / x.rate_pts, "opp_missing": lambda x: np.exp(x.opp_missing), "vt_fga": lambda x: x.vt_fga},
         "fg3": {"vt_3pa": lambda x: x.vt_3pa},
         "reb": {"opp_missing": lambda x: np.exp(x.opp_missing)}}
G = {}
for s in (2025, 2026):
    g = PR.rates(F.copy(), PR.priors(F, [s - 2, s - 1])); G[s] = g[(g.season == s) & (g.n_prev >= 5) & (g.min_proj >= 15) & (g["min"] >= 10)]
def fit_score(stat, names, tr, te):
    def mat(x):
        cols = [np.asarray(FEATS[stat][n](x), float) for n in names]
        return np.column_stack([np.where(np.isfinite(c) & (c > 0), np.log(np.where(c > 0, c, 1)), 0.0) for c in cols]) if names else np.zeros((len(x), 0))
    def nll(v, x, M):
        m = np.clip(x["rate_" + stat] * x["min"] * x["f_" + stat] * np.exp(M @ v[:-1]), 1e-3, None)
        return -np.mean(nb(x[stat].values, m, np.exp(v[-1])))
    Mtr, Mte = mat(tr), mat(te)
    v = minimize(nll, np.r_[np.zeros(len(names)), 1.0], args=(tr, Mtr), method="Nelder-Mead", options=dict(maxiter=4000, xatol=1e-4, fatol=1e-10)).x
    return -nll(v, te, Mte), v
out = {}
for stat, feats in FEATS.items():
    names = list(feats)
    rep = {}
    for a, b in ((2025, 2026), (2026, 2025)):
        full, v = fit_score(stat, names, G[a], G[b]); base, _ = fit_score(stat, [], G[a], G[b])
        rep[f"fit{a}_test{b}"] = dict(gain_all=round(1e4 * (full - base), 2), coefs=dict(zip(names, np.round(v[:-1], 3))),
                                      drop_one={n: round(1e4 * (full - fit_score(stat, [m for m in names if m != n], G[a], G[b])[0]), 2) for n in names})
    keep = [n for n in names if all(r["drop_one"][n] >= 1.0 for r in rep.values())]
    allx = pd.concat([G[2025], G[2026]])
    _, vf = fit_score(stat, keep, allx, allx)
    out[stat] = dict(keep={n: round(float(c), 3) for n, c in zip(keep, vf[:-1])}, tests=rep)
    print(stat, json.dumps(out[stat], default=str, indent=1))
c = load_cal("nba_props"); c["extra"] = dict(rate=out, note="kept only features whose drop-one gain was positive in both out-of-sample directions")
save_cal("nba_props", c)
