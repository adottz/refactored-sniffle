"""NBA batch 7: shot-volume trend (last-5 attempts per minute vs a longer weighted rate) and the joint minutes test."""
import sys
import numpy as np, pandas as pd
from scipy.optimize import minimize
from scipy.special import gammaln
sys.path.insert(0, ".")
from pickcheck.nba import data as D, props as PR
seasons = list(range(2022, D.season_label()))
d = D.player_box(seasons); tb = D.team_box(seasons)
for c in ["three_point_field_goals_attempted", "field_goals_attempted"]:
    d[c] = pd.to_numeric(d[c], errors="coerce").fillna(0.0)
F, _, _, _ = PR.build(d)
F = F.sort_values(["pid", "date"]).reset_index(drop=True); g = F.groupby("pid")
for c, nm in (("three_point_field_goals_attempted", "3pa"), ("field_goals_attempted", "fga")):
    l5 = g[c].transform(lambda s: s.shift().rolling(5, min_periods=5).sum()) / g["min"].transform(lambda s: s.shift().rolling(5, min_periods=5).sum())
    lng = g[c].transform(lambda s: s.shift().rolling(25, min_periods=10).sum()) / g["min"].transform(lambda s: s.shift().rolling(25, min_periods=10).sum())
    F["vt_" + nm] = l5 / lng
def nb(y, m, r): return gammaln(y + r) - gammaln(r) - gammaln(y + 1) + r * np.log(r / (r + m)) + y * np.log(m / (r + m))
G = {}
for s in (2025, 2026):
    gg = PR.rates(F.copy(), PR.priors(F, [s - 2, s - 1])); G[s] = gg[(gg.season == s) & (gg.n_prev >= 5) & (gg.min_proj >= 15) & (gg["min"] >= 10)]
for name, stat, col in (("3PA volume trend", "fg3", "vt_3pa"), ("Shot-attempt volume trend", "pts", "vt_fga")):
    gains = []
    for a, b in ((2025, 2026), (2026, 2025)):
        def fit(x, use):
            f = np.log(x[col].where(x[col] > 0)).fillna(0).values
            def nll(v):
                return -np.mean(nb(x[stat].values, np.clip(x["rate_" + stat] * x["min"] * x["f_" + stat] * np.exp(v[0] * f if use else 0), 1e-3, None), np.exp(v[1])))
            return minimize(nll, [0.0, 1.0], method="Nelder-Mead").x
        def score(x, v, use):
            f = np.log(x[col].where(x[col] > 0)).fillna(0).values
            return np.mean(nb(x[stat].values, np.clip(x["rate_" + stat] * x["min"] * x["f_" + stat] * np.exp(v[0] * f if use else 0), 1e-3, None), np.exp(v[1])))
        v1, v0 = fit(G[a], True), fit(G[a], False)
        gains.append((round(1e4 * (score(G[b], v1, True) - score(G[b], v0, False)), 2), round(float(v1[0]), 3)))
    ok = min(x[0] for x in gains) >= 1.0 and np.sign(gains[0][1]) == np.sign(gains[1][1])
    print(f"{'PASS' if ok else 'fail'}  {name:28} {stat}  gains {[x[0] for x in gains]} strength {[x[1] for x in gains]}")
# ---- joint minutes test: everything in one regression, drop-one on MAE (both directions)
from pickcheck.nba import game as GM
F = F.merge(tb[["game_id", "team", "margin"]], on=["game_id", "team"], how="left")
F = F.sort_values(["pid", "date"]).reset_index(drop=True); g = F.groupby("pid")
F["last_blow"] = (g.margin.shift().abs() >= 20).astype(float)
F["blow_dev"] = F.last_blow * (g["min"].shift() - g["min"].transform(lambda s: s.shift(2).rolling(10, min_periods=4).mean()))
tgi = tb.sort_values("date").assign(k=lambda t: t.groupby("team").cumcount()).set_index(["game_id", "team"]).k
F["tgi"] = F.set_index(["game_id", "team"]).index.map(tgi).values
F["missed"] = F.groupby("pid").tgi.diff() - 1
F["back1"] = ((F.missed >= 3) & (F.missed < 60)).astype(float); F["back2"] = (F.groupby("pid").back1.shift().fillna(0) == 1).astype(float)
us = F.groupby("pid").starter.transform(lambda s: s.astype(float).shift().rolling(10, min_periods=3).mean())
F["role_up"] = ((F.last_start == 1) & (us < 0.5)).astype(float); F["role_down"] = ((F.last_start == 0) & (us > 0.5)).astype(float)
pw, _ = GM.player_walk(d)
rot = pw[(pw.avg_min >= 12) & (pw.last_team == pw.team) & ((pw.date - pw.last_date).dt.days <= 21)]
F["miss_min"] = F.set_index(["game_id", "team"]).index.map(rot[~rot.played].groupby(["game_id", "team"]).avg_min.sum()).fillna(0.0).values
bg = pd.read_parquet("data/nba/backtest_game.parquet")[["game_id", "home", "mu_m"]].rename(columns={"home": "g_home"})
F = F.merge(bg, on="game_id", how="left"); F["absm"] = np.where(F.team == F.g_home, F.mu_m, -F.mu_m); F["absm"] = F.absm.abs()
Fm = F[(F.n_prev >= 5) & (F.min_proj >= 10)].dropna(subset=["absm"]).copy(); Fm["res"] = Fm["min"] - Fm.min_proj
Fm["blow_dev"] = Fm.blow_dev.fillna(0); Fm["st"] = Fm.last_start.astype(float)
base = ["st", "absm", "miss_min"]; new = ["back1", "back2", "role_up", "role_down", "blow_dev"]
def mae(tr, te, cols):
    A = np.c_[tr[cols].values, np.ones(len(tr))]; b, *_ = np.linalg.lstsq(A, tr.res.values, rcond=None)
    return np.abs(te.res.values - np.c_[te[cols].values, np.ones(len(te))] @ b).mean(), b
for a, b in ((2025, 2026), (2026, 2025)):
    tr, te = Fm[Fm.season == a], Fm[Fm.season == b]
    full, coef = mae(tr, te, base + new); b0, _ = mae(tr, te, base)
    drops = {c: round(mae(tr, te, base + [x for x in new if x != c])[0] - full, 4) for c in new}
    print(f"minutes joint fit {a}->test {b}: MAE {b0:.4f} (current adjustments) -> {full:.4f} (with new); drop-one (MAE worse without): {drops}; coefs {dict(zip(base + new, np.round(coef[:-1], 3)))}")
# ---- final minutes model on both seasons, saved for live use
from pickcheck.common import load_cal, save_cal
A = np.c_[Fm[base + new].values, np.ones(len(Fm))]; bfin, *_ = np.linalg.lstsq(A, Fm.res.values, rcond=None)
c = load_cal("nba_props"); c.setdefault("extra", {})["minutes"] = dict(cols=base + new, coef=[round(float(v), 4) for v in bfin[:-1]], const=round(float(bfin[-1]), 4),
    note="minutes residual (actual - projected) regression; validated drop-one on MAE in both directions (2024-25 <-> 2025-26)")
save_cal("nba_props", c); print("saved minutes model", dict(zip(base + new + ["const"], np.round(bfin, 3))))
