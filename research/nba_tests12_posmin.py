"""NBA batch 8 (Dec 15, 2026): blowout risk in the minutes model.

The live minutes model uses |expected margin| from the team-data game model, pooled for starters and bench, and its
coefficient came out ~0 (0.0017 min per point): starters lose minutes in blowouts while the bench gains, so a pooled
term cancels. Test, on the same minutes-residual regression as batch 7, fit on one season and scored on the other
(both directions), only on games with a closing spread (kyleskom OddsData; 2024-25 full, 2025-26 to early Jan):
  A  current: absm (model margin, pooled)
  B  starter x absm and bench x absm (model margin)
  C  starter x |closing spread| and bench x |closing spread|
  D  C plus a blowout kink: starter x max(|spread| - 8, 0)
Scored on minutes MAE and RMSE overall and on the games that turned into 20+ point blowouts.
Rule (as every round): keep only what helps in BOTH directions.
"""
import sys
import json
import numpy as np, pandas as pd
sys.path.insert(0, ".")
from pickcheck.nba import data as D, props as PR, game as GM
from pickcheck import teams as T

seasons = list(range(2022, D.season_label()))
d = D.player_box(seasons); tb = D.team_box(seasons)
F, _, _, _ = PR.build(d)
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

# closing spread for each game (home team, date)
hl = D.hist_lines()
hl["home"] = hl.Home.map(lambda s: T.find("nba", s))
hl = hl.dropna(subset=["home", "Spread"]).drop_duplicates(["date", "home"])
gh = tb[tb.team_home_away == "home"][["game_id", "game_date", "team"]].rename(columns={"team": "home"}) if "team_home_away" in tb else None
if gh is None:
    raise SystemExit("team box lacks home/away")
gh["date"] = pd.to_datetime(gh.game_date)
gh = gh.merge(hl[["date", "home", "Spread"]], on=["date", "home"], how="left")
F = F.merge(gh[["game_id", "Spread"]], on="game_id", how="left")
F["mabs"] = F.Spread.abs()

# ---- missing-player attributes (pre-game): position group and last-start flag, excluding the current game ----
pw = pw.sort_values(["pid", "date", "game_id"]).reset_index(drop=True)
x = pw.starter.astype(float).where(pw.played); pwpos = pw.pos.where(pw.played)
pw["m_ls"] = x.groupby(pw.pid).transform(lambda s: s.shift().ffill()).fillna(0.0)
pw["m_pos"] = pwpos.groupby(pw.pid).transform(lambda s: s.shift().ffill()).fillna(pw.pos)
rot = pw[(pw.avg_min >= 12) & (pw.last_team == pw.team) & ((pw.date - pw.last_date).dt.days <= 21)]
ms = rot[~rot.played].copy()
ms["ls"] = ms.m_ls
# sanity: totals must equal miss_min
tot = ms.groupby(["game_id", "team"]).avg_min.sum()
def agg(mask, name):
    s = ms[mask].groupby(["game_id", "team", "m_pos"]).avg_min.sum() if False else None
mp = ms.groupby(["game_id", "team", "m_pos", "ls"]).avg_min.sum().rename("v").reset_index()
Fp = d[["game_id", "pid", "pos"]].drop_duplicates(["game_id", "pid"])
F = F.merge(Fp.rename(columns={"pos": "fpos"}), on=["game_id", "pid"], how="left")
key = F[["game_id", "team", "fpos"]].reset_index().rename(columns={"index": "ri"})
piv = mp.pivot_table(index=["game_id", "team"], columns=["m_pos", "ls"], values="v", aggfunc="sum", fill_value=0.0)
piv.columns = [f"{p}_{int(l)}" for p, l in piv.columns]
for c in ["G_0", "G_1", "F_0", "F_1", "C_0", "C_1"]:
    if c not in piv: piv[c] = 0.0
P_ = F.set_index(["game_id", "team"]).join(piv, how="left").fillna({c: 0.0 for c in piv.columns})
F[list(piv.columns)] = P_[list(piv.columns)].values
def pick(row_pos, suffix):
    out = np.zeros(len(F))
    for g in "GFC":
        m = (F.fpos.values == g)
        out[m] = F.loc[m, f"{g}_{suffix}"].values
    return out
def tots(suffix):
    return sum(F[f"{g}_{suffix}"].values for g in "GFC")
F["same_st"] = pick(None, "1"); F["same_bn"] = pick(None, "0")
F["all_st"] = tots("1"); F["all_bn"] = tots("0")
F["miss_same"] = F.same_st + F.same_bn
F["miss_other"] = F.all_st + F.all_bn - F.miss_same
F["miss_st"] = F.all_st; F["miss_bn"] = F.all_bn
F["oth_st"] = F.all_st - F.same_st; F["oth_bn"] = F.all_bn - F.same_bn
assert np.allclose(F.miss_same + F.miss_other, F.miss_min), "split does not sum to miss_min"
print("split sums to miss_min: OK; same-pos share of missing min: %.2f" % (F.miss_same.sum() / max(F.miss_min.sum(), 1)))
print("missing starters share:", round(F.miss_st.sum() / F.miss_min.sum(), 2))

Fm = F[(F.n_prev >= 5) & (F.min_proj >= 10)].dropna(subset=["absm", "mabs"]).copy()
Fm["res"] = Fm["min"] - Fm.min_proj
Fm["blow_dev"] = Fm.blow_dev.fillna(0); Fm["st"] = Fm.last_start.astype(float)
Fm["st_mabs"] = Fm.st * Fm.mabs; Fm["bn_mabs"] = (1 - Fm.st) * Fm.mabs
Fm["st_kink"] = Fm.st * np.maximum(Fm.mabs - 8, 0)
Fm["st_same"] = Fm.st * Fm.miss_same; Fm["bn_same"] = (1 - Fm.st) * Fm.miss_same
print("rows:", Fm.groupby("season").size().to_dict(), " rows with miss_min>=20:", Fm[Fm.miss_min >= 20].groupby("season").size().to_dict())

rest = ["back1", "back2", "role_up", "role_down", "blow_dev", "st_mabs", "bn_mabs", "st_kink"]
base = ["st"]
V = {"D baseline": base + ["miss_min"] + rest,
     "M1 same/other position": base + ["miss_same", "miss_other"] + rest,
     "M2 missing starters/bench": base + ["miss_st", "miss_bn"] + rest,
     "M3 same-pos x own starter status": base + ["st_same", "bn_same", "miss_other"] + rest,
     "M4 same/other x missing starter/bench (M1+M2)": base + ["same_st", "same_bn", "oth_st", "oth_bn"] + rest,
     "M1+M2 additive (same,other,st)": base + ["miss_same", "miss_other", "miss_st"] + rest,
     "M2+M1 additive (st,bn,same)": base + ["miss_st", "miss_bn", "miss_same"] + rest}

def fit(tr, cols):
    A = np.c_[tr[cols].values, np.ones(len(tr))]
    b, *_ = np.linalg.lstsq(A, tr.res.values, rcond=None); return b
def mae(te, cols, b, m=None):
    e = te.res.values - np.c_[te[cols].values, np.ones(len(te))] @ b
    return np.abs(e).mean() if m is None else np.abs(e[m]).mean()

out = {}; coefs = {}
for a, b in ((2025, 2026), (2026, 2025)):
    tr, te = Fm[Fm.season == a], Fm[Fm.season == b]; m20 = (te.miss_min >= 20).values
    for n, cols in V.items():
        bb = fit(tr, cols)
        out.setdefault(n, []).append((mae(te, cols, bb), mae(te, cols, bb, m20)))
        coefs.setdefault(n, {})[f"fit{a}"] = {c: round(float(v), 4) for c, v in zip(cols + ["const"], bb)}
res = {}
print()
for n in V:
    g = [round((x[0] - y[0]) * 1e3, 2) for x, y in zip(out["D baseline"], out[n])]
    g20 = [round((x[1] - y[1]) * 1e3, 2) for x, y in zip(out["D baseline"], out[n])]
    res[n] = dict(gain_x1000_fit25_to_26=g[0], gain_x1000_fit26_to_25=g[1], gain20_x1000=g20, passes=bool(min(g) > 0), coefs=coefs[n])
    if n != "D baseline":
        print(f"{n:48} MAE gain x1000 {g}  miss>=20 subset {g20}  {'PASS' if min(g)>0 else 'fail'}")
        cc = coefs[n]["fit2025"]; print("    coef(fit25)", {k: v for k, v in cc.items() if "miss" in k or k.endswith("_st") or k.endswith("_bn") or "same" in k or "oth" in k})
print("baseline MAE per direction:", [round(x[0], 4) for x in out["D baseline"]])
# pairwise: does M2 add over M1 and vice versa (gain of combined over single)
for lab, c, s in (("M2 on top of M1", "M1+M2 additive (same,other,st)", "M1 same/other position"), ("M1 on top of M2", "M2+M1 additive (st,bn,same)", "M2 missing starters/bench")):
    g = [round((x[0] - y[0]) * 1e3, 2) for x, y in zip(out[s], out[c])]
    res[lab] = g; print(lab, "gain x1000", g)
final = None
passed = [n for n in list(V)[1:] if res[n]["passes"]]
if passed:
    best = max(passed, key=lambda n: min(res[n]["gain_x1000_fit25_to_26"], res[n]["gain_x1000_fit26_to_25"]))
    bf = fit(Fm, V[best]); final = dict(variant=best, cols=V[best], coef=[round(float(v), 4) for v in bf[:-1]], const=round(float(bf[-1]), 4))
    print("final:", final)
json.dump(dict(results=res, final=final), open("research/nba_results_posmin.json", "w"), indent=1)
b2 = fit(Fm, V["M2 missing starters/bench"]); fin2 = dict(variant="M2", cols=V["M2 missing starters/bench"], coef=[round(float(v), 4) for v in b2[:-1]], const=round(float(b2[-1]), 4))
print("M2 final:", fin2)
json.dump(dict(results=res, final=final, final_m2=fin2), open("research/nba_results_posmin.json", "w"), indent=1)
