"""Second batch of NBA ideas, same out-of-sample rules as nba_tests.py."""
import sys, json
import numpy as np, pandas as pd
from scipy.optimize import minimize
from scipy.special import gammaln
sys.path.insert(0, ".")
from pickcheck.nba import data as D, props as PR, game as GM

seasons = list(range(2022, D.season_label()))
d = D.player_box(seasons); tb = D.team_box(seasons)
for c in ["three_point_field_goals_attempted", "field_goals_attempted"]:
    d[c] = pd.to_numeric(d[c], errors="coerce").fillna(0.0)
F, _, _, _ = PR.build(d)
F = F.sort_values(["pid", "date"]).reset_index(drop=True)
g = F.groupby("pid")
# (a) threes = attempts per minute x a heavily shrunk make rate (3P% is mostly noise game to game)
w = lambda col: g[col].transform(lambda s: s.shift().ewm(alpha=0.03).mean() * 0 + s.shift().expanding().sum())
F["c3a"] = g.three_point_field_goals_attempted.transform(lambda s: s.shift().expanding().sum())
F["c3m"] = g.fg3.transform(lambda s: s.shift().expanding().sum())
F["cmin"] = g["min"].transform(lambda s: s.shift().expanding().sum())
F["r3a"] = F.c3a / F.cmin.clip(lower=1)
lg3 = d.fg3.sum() / d.three_point_field_goals_attempted.sum()
F["p3"] = (F.c3m + 250 * lg3) / (F.c3a + 250)
# (b) vacated shots: missing rotation teammates' share of the team's shot attempts
pw, _ = GM.player_walk(d)
pw = pw.sort_values(["pid", "date"])
pw["fga_avg"] = pw.groupby("pid").field_goals_attempted.transform(lambda s: s.shift().rolling(10, min_periods=3).mean())
rot = pw[(pw.avg_min >= 12) & (pw.last_team == pw.team) & ((pw.date - pw.last_date).dt.days <= 21)]
vac = rot[~rot.played].groupby(["game_id", "team"]).fga_avg.sum()
tfga = pd.to_numeric(tb.field_goals_attempted, errors="coerce")
tb2 = tb.assign(fga=tfga).sort_values("date"); tb2["team_fga"] = tb2.groupby("team").fga.transform(lambda s: s.shift().rolling(10, min_periods=3).mean())
F["vac_fga"] = F.set_index(["game_id", "team"]).index.map(vac).fillna(0.0).values
F = F.merge(tb2[["game_id", "team", "team_fga"]], on=["game_id", "team"], how="left")
F["f_vacusage"] = 1 + F.vac_fga / F.team_fga
# (c) schedule density: 3rd game in 4 nights
ts = tb.sort_values("date")[["team", "date", "game_id"]].copy()
ts["d2"] = ts.groupby("team").date.shift(2)
ts["dense"] = ((ts.date - ts.d2).dt.days <= 3).astype(float)
F = F.merge(ts[["game_id", "team", "dense"]], on=["game_id", "team"], how="left")
def nb(y, m, r): return gammaln(y + r) - gammaln(r) - gammaln(y + 1) + r * np.log(r / (r + m)) + y * np.log(m / (r + m))
def cmp(name, stat, mu_alt, mu_base):
    gains = []
    for a, b in ((2025, 2026), (2026, 2025)):
        res = []
        for s in (a, b):
            G = PR.rates(F.copy(), PR.priors(F, [s - 2, s - 1])); res.append(G[(G.season == s) & (G.n_prev >= 5) & (G.min_proj >= 15) & (G["min"] >= 10)])
        tr, te = res
        def fitll(x, mu_fn, extra):
            def nll(v):
                m = np.clip(mu_fn(x) * (np.exp(extra(x) * v[0]) if extra else 1.0), 1e-3, None)
                return -np.mean(nb(x[stat].values, m, np.exp(v[1])))
            return minimize(nll, [0.1, 1.0], method="Nelder-Mead").x, nll
        v1, n1 = fitll(tr, mu_alt[0], mu_alt[1]); v0, n0 = fitll(tr, mu_base, None)
        def score(x, mu_fn, extra, v):
            m = np.clip(mu_fn(x) * (np.exp(extra(x) * v[0]) if extra else 1.0), 1e-3, None); return np.mean(nb(x[stat].values, m, np.exp(v[1])))
        gains.append(round(1e4 * (score(te, mu_alt[0], mu_alt[1], v1) - score(te, mu_base, None, v0)), 2))
    print(f"{'PASS' if min(gains) >= 0.5 else 'fail'}  {name:55} {stat:4} gains {gains}", flush=True)
    return dict(idea=name, stat=stat, gains=gains, passes=min(gains) >= 0.5)
base = lambda st: (lambda x: x["rate_" + st] * x["min"] * x["f_" + st])
out = [cmp("Threes = attempts x shrunk make rate (decomposition)", "fg3", (lambda x: x.r3a * x["min"] * x.p3 * x.f_fg3, None), base("fg3")),
       cmp("Vacated shots (teammates out, share of team FGA)", "pts", (base("pts"), lambda x: np.log(x.f_vacusage.fillna(1))), base("pts")),
       cmp("Vacated shots (teammates out, share of team FGA)", "fg3", (base("fg3"), lambda x: np.log(x.f_vacusage.fillna(1))), base("fg3")),
       cmp("Vacated shots (teammates out, share of team FGA)", "ast", (base("ast"), lambda x: np.log(x.f_vacusage.fillna(1))), base("ast")),
       cmp("3rd game in 4 nights", "pts", (base("pts"), lambda x: x.dense.fillna(0)), base("pts")),
       cmp("3rd game in 4 nights", "reb", (base("reb"), lambda x: x.dense.fillna(0)), base("reb"))]
# minutes: 3rd game in 4 nights
Fm = F[(F.n_prev >= 5) & (F.min_proj >= 10)].copy(); Fm["res"] = Fm["min"] - Fm.min_proj
gm = []
for a, b in ((2025, 2026), (2026, 2025)):
    tr, te = Fm[Fm.season == a], Fm[Fm.season == b]
    A = np.c_[tr.dense.fillna(0), np.ones(len(tr))]; bb, *_ = np.linalg.lstsq(A, tr.res, rcond=None)
    sel = te.dense == 1
    gm.append((round(float(bb[0]), 2), f"{np.abs(te.res[sel] - tr.res.mean()).mean():.3f}->{np.abs(te.res[sel] - (np.c_[te.dense[sel], np.ones(sel.sum())] @ bb)).mean():.3f}"))
print("minutes, 3rd game in 4 nights:", gm)
json.dump(out, open("research/nba_results2.json", "w"), indent=1, default=str)
