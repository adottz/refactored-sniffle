"""Third NBA batch: the old framework's size-mismatch (C87) and rebound-competition (C91/C96) ideas, and revenge games."""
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
rot = pw[(pw.avg_min >= 12) & (pw.last_team == pw.team) & ((pw.date - pw.last_date).dt.days <= 21)]
miss = rot[~rot.played]
mC = miss[miss.pos == "C"].groupby(["game_id", "team"]).avg_min.sum()
F["own_C_out"] = F.set_index(["game_id", "team"]).index.map(mC).fillna(0.0).values / 48
F["opp_C_out"] = F.set_index(["game_id", "opp"]).index.map(mC).fillna(0.0).values / 48
# revenge: facing a team he played for earlier (not his current team)
F = F.sort_values(["pid", "date"]).reset_index(drop=True)
prev_teams, flag = {}, np.zeros(len(F))
for i, (p, t, o) in enumerate(zip(F.pid.values, F.team.values, F.opp.values)):
    s = prev_teams.setdefault(p, set())
    flag[i] = float(o in s and o != t)
    s.add(t)
F["revenge"] = flag
def nb(y, m, r): return gammaln(y + r) - gammaln(r) - gammaln(y + 1) + r * np.log(r / (r + m)) + y * np.log(m / (r + m))
G = {}
for s in (2025, 2026):
    g = PR.rates(F.copy(), PR.priors(F, [s - 2, s - 1])); G[s] = g[(g.season == s) & (g.n_prev >= 5) & (g.min_proj >= 15) & (g["min"] >= 10)]
def test(name, stat, col, sub=None):
    gains = []
    for a, b in ((2025, 2026), (2026, 2025)):
        tr, te = G[a], G[b]
        if sub is not None:
            tr, te = tr[sub(tr)], te[sub(te)]
        def fit(x, use):
            def nll(v):
                m = np.clip(x["rate_" + stat] * x["min"] * x["f_" + stat] * np.exp(v[0] * x[col] if use else 0), 1e-3, None)
                return -np.mean(nb(x[stat].values, m, np.exp(v[1])))
            return minimize(nll, [0.0, 1.0], method="Nelder-Mead").x
        def score(x, v, use):
            m = np.clip(x["rate_" + stat] * x["min"] * x["f_" + stat] * np.exp(v[0] * x[col] if use else 0), 1e-3, None)
            return np.mean(nb(x[stat].values, m, np.exp(v[1])))
        v1, v0 = fit(tr, True), fit(tr, False)
        gains.append((round(1e4 * (score(te, v1, True) - score(te, v0, False)), 2), round(float(v1[0]), 3)))
    n_on = int(sum((G[s][sub(G[s])] if sub else G[s])[col].gt(0).sum() for s in G))
    ok = min(g[0] for g in gains) >= 0.5 and np.sign(gains[0][1]) == np.sign(gains[1][1])
    print(f"{'PASS' if ok else 'fail'}  {name:58} {stat:4} gains {[g[0] for g in gains]} strength {[g[1] for g in gains]}  games affected {n_on}", flush=True)
    return dict(idea=name, stat=stat, gains=gains, passes=bool(ok))
big = lambda x: x.pos.isin(["C", "F"])
out = [test("Size mismatch: opponent's center out (C87)", "reb", "opp_C_out", big),
       test("Size mismatch: opponent's center out (C87)", "pts", "opp_C_out", big),
       test("Rebound competition: own center out (C91/C96)", "reb", "own_C_out", big),
       test("Revenge game (vs a former team)", "pts", "revenge"),
       test("Revenge game (vs a former team)", "ast", "revenge")]
json.dump(out, open("research/nba_results3.json", "w"), indent=1, default=str)
