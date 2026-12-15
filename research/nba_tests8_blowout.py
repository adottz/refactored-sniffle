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

Fm = F[(F.n_prev >= 5) & (F.min_proj >= 10)].dropna(subset=["absm", "mabs"]).copy()
Fm["res"] = Fm["min"] - Fm.min_proj
Fm["blow_dev"] = Fm.blow_dev.fillna(0); Fm["st"] = Fm.last_start.astype(float)
Fm["st_absm"] = Fm.st * Fm.absm; Fm["bn_absm"] = (1 - Fm.st) * Fm.absm
Fm["st_mabs"] = Fm.st * Fm.mabs; Fm["bn_mabs"] = (1 - Fm.st) * Fm.mabs
Fm["st_kink"] = Fm.st * np.maximum(Fm.mabs - 8, 0)
Fm["blowout"] = Fm.margin.abs() >= 20
print("rows with a closing spread:", Fm.groupby("season").size().to_dict(), "| |spread| vs |model margin| sd:",
      round(Fm.mabs.std(), 2), round(Fm.absm.std(), 2))

common = ["st", "miss_min", "back1", "back2", "role_up", "role_down", "blow_dev"]
V = {"A current (model margin, pooled)": common + ["absm"],
     "B model margin, starter/bench": common + ["st_absm", "bn_absm"],
     "C market spread, starter/bench": common + ["st_mabs", "bn_mabs"],
     "D C + starter blowout kink": common + ["st_mabs", "bn_mabs", "st_kink"]}


def fit(tr, cols):
    A = np.c_[tr[cols].values, np.ones(len(tr))]
    b, *_ = np.linalg.lstsq(A, tr.res.values, rcond=None)
    return b


def errs(te, cols, b):
    e = te.res.values - np.c_[te[cols].values, np.ones(len(te))] @ b
    bl = te.blowout.values
    return dict(mae=np.abs(e).mean(), rmse=np.sqrt((e ** 2).mean()), mae_blow=np.abs(e[bl]).mean(),
                bias_blow_st=e[bl & (te.st.values == 1)].mean())


out = {}
for a, b in ((2025, 2026), (2026, 2025)):
    tr, te = Fm[Fm.season == a], Fm[Fm.season == b]
    print(f"\nfit {a} -> test {b}: {len(te)} rows, {int(te.blowout.sum())} in 20+ blowouts")
    for name, cols in V.items():
        bb = fit(tr, cols); e = errs(te, cols, bb)
        out.setdefault(name, []).append(e)
        coefs = {c: round(float(x), 3) for c, x in zip(cols, bb) if c in ("absm", "st_absm", "bn_absm", "st_mabs", "bn_mabs", "st_kink")}
        print(f"  {name:36} MAE {e['mae']:.4f}  RMSE {e['rmse']:.4f}  blowout-game MAE {e['mae_blow']:.3f}  "
              f"starters' miss in blowouts {e['bias_blow_st']:+.2f}  {coefs}")

base = out["A current (model margin, pooled)"]
print("\nvs current (positive = better), both directions:")
res = {}
for name, ee in out.items():
    g1 = [round((x["mae"] - y["mae"]) * 1e3, 2) for x, y in zip(base, ee)]
    g2 = [round((x["mae_blow"] - y["mae_blow"]) * 1e3, 1) for x, y in zip(base, ee)]
    res[name] = dict(mae_gain_x1000=g1, blowout_mae_gain_x1000=g2)
    print(f"  {name:36} MAE gain x1000 {g1}  blowout-game MAE gain x1000 {g2}")

# final fit of the winner on both seasons (only saved if it passed both ways; see the decision printed below)
win = [n for n in list(V)[1:] if min(res[n]["mae_gain_x1000"]) > 0]
print("\npassed both directions on overall MAE:", win)
if win:
    best = max(win, key=lambda n: min(res[n]["mae_gain_x1000"]))
    cols = V[best]; bf = fit(Fm, cols)
    final = dict(variant=best, cols=cols, coef=[round(float(v), 4) for v in bf[:-1]], const=round(float(bf[-1]), 4))
    print("final (both seasons):", final)
    json.dump(dict(results=res, final=final), open("research/nba_results_blowout.json", "w"), indent=1)
else:
    json.dump(dict(results=res, final=None), open("research/nba_results_blowout.json", "w"), indent=1)
