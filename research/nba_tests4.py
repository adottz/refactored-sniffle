"""Fourth NBA batch: depleted opponent (missing on/off value), opponent on a back-to-back, own back-to-back minutes."""
import sys, json
import numpy as np, pandas as pd
from scipy.optimize import minimize
from scipy.special import gammaln
sys.path.insert(0, ".")
from pickcheck.nba import data as D, props as PR, game as GM
seasons = list(range(2022, D.season_label()))
d = D.player_box(seasons); tb = D.team_box(seasons)
F, _, _, _ = PR.build(d)
pw, _ = GM.player_walk(d)
v, n, _ = GM.missing_value(pw)
F["opp_missing"] = -F.set_index(["game_id", "opp"]).index.map(v).fillna(0.0).values     # positive = opponent missing value
ts = tb.sort_values("date")[["team", "date", "game_id"]].copy(); ts["b2b"] = ((ts.date - ts.groupby("team").date.shift()).dt.days == 1).astype(float)
F = F.merge(ts[["game_id", "team", "b2b"]], on=["game_id", "team"], how="left")
F = F.merge(ts[["game_id", "team", "b2b"]].rename(columns={"team": "opp", "b2b": "opp_b2b"}), on=["game_id", "opp"], how="left")
def nb(y, m, r): return gammaln(y + r) - gammaln(r) - gammaln(y + 1) + r * np.log(r / (r + m)) + y * np.log(m / (r + m))
G = {}
for s in (2025, 2026):
    g = PR.rates(F.copy(), PR.priors(F, [s - 2, s - 1])); G[s] = g[(g.season == s) & (g.n_prev >= 5) & (g.min_proj >= 15) & (g["min"] >= 10)]
def test(name, stat, col):
    gains = []
    for a, b in ((2025, 2026), (2026, 2025)):
        tr, te = G[a], G[b]
        def fit(x, use):
            def nll(v):
                m = np.clip(x["rate_" + stat] * x["min"] * x["f_" + stat] * np.exp(v[0] * x[col].fillna(0) if use else 0), 1e-3, None)
                return -np.mean(nb(x[stat].values, m, np.exp(v[1])))
            return minimize(nll, [0.0, 1.0], method="Nelder-Mead").x
        def score(x, v, use):
            m = np.clip(x["rate_" + stat] * x["min"] * x["f_" + stat] * np.exp(v[0] * x[col].fillna(0) if use else 0), 1e-3, None)
            return np.mean(nb(x[stat].values, m, np.exp(v[1])))
        v1, v0 = fit(tr, True), fit(tr, False)
        gains.append((round(1e4 * (score(te, v1, True) - score(te, v0, False)), 2), round(float(v1[0]), 4)))
    ok = min(g[0] for g in gains) >= 1.0 and np.sign(gains[0][1]) == np.sign(gains[1][1])
    print(f"{'PASS' if ok else 'fail'}  {name:52} {stat:4} gains {[g[0] for g in gains]} strength {[g[1] for g in gains]}", flush=True)
    return dict(idea=name, stat=stat, gains=gains, passes=bool(ok))
out = [test("Depleted opponent (missing players' on/off value)", s, "opp_missing") for s in ("pts", "reb", "ast")]
out += [test("Opponent on a back-to-back", s, "opp_b2b") for s in ("pts", "reb", "ast")]
Fm = F[(F.n_prev >= 5) & (F.min_proj >= 10)].copy(); Fm["res"] = Fm["min"] - Fm.min_proj
for a, b in ((2025, 2026), (2026, 2025)):
    tr, te = Fm[Fm.season == a], Fm[Fm.season == b]
    for grp, lab in ((tr.starter.astype(bool), "starters"),):
        A = np.c_[tr.b2b.fillna(0), np.ones(len(tr))]; bb, *_ = np.linalg.lstsq(A, tr.res, rcond=None)
        sel = te.b2b == 1
        print(f"own back-to-back minutes (fit {a}, test {b}): coef {bb[0]:+.2f}; MAE on b2b games {np.abs(te.res[sel] - tr.res.mean()).mean():.3f} -> {np.abs(te.res[sel] - (np.c_[te.b2b[sel], np.ones(sel.sum())] @ bb)).mean():.3f} (n={int(sel.sum())})")
json.dump(out, open("research/nba_results4.json", "w"), indent=1, default=str)
