"""Sixth NBA batch (minutes): last game a blowout (discount its minutes), foul-prone players."""
import sys
import numpy as np, pandas as pd
sys.path.insert(0, ".")
from pickcheck.nba import data as D, props as PR
seasons = list(range(2022, D.season_label()))
d = D.player_box(seasons); tb = D.team_box(seasons)
d["fouls"] = pd.to_numeric(d.fouls, errors="coerce").fillna(0)
F, _, _, _ = PR.build(d)

F = F.merge(tb[["game_id", "team", "margin"]], on=["game_id", "team"], how="left")
F = F.sort_values(["pid", "date"]).reset_index(drop=True)
g = F.groupby("pid")
F["last_min"] = g["min"].shift(); F["last_blow"] = (g.margin.shift().abs() >= 20).astype(float)
F["prev_avg"] = g["min"].transform(lambda s: s.shift(2).rolling(10, min_periods=4).mean())
F["blow_dev"] = F.last_blow * (F.last_min - F.prev_avg)          # minutes lost (or gained) in a blowout last game
F["f36"] = g.fouls.transform(lambda s: s.shift().rolling(15, min_periods=8).sum()) / g["min"].transform(lambda s: s.shift().rolling(15, min_periods=8).sum()) * 36
F["foul_hi"] = (F.f36 - 4.0).clip(lower=0)
Fm = F[(F.n_prev >= 5) & (F.min_proj >= 10)].copy(); Fm["res"] = Fm["min"] - Fm.min_proj
for name, cols in (("Blowout last game: give back the minutes it cut", ["blow_dev"]), ("Foul-prone (fouls per 36 over 4)", ["foul_hi"])):
    res = []
    for a, b in ((2025, 2026), (2026, 2025)):
        tr, te = Fm[Fm.season == a].dropna(subset=cols), Fm[Fm.season == b].dropna(subset=cols)
        A = np.c_[tr[cols].values, np.ones(len(tr))]; bb, *_ = np.linalg.lstsq(A, tr.res, rcond=None)
        sel = (te[cols].abs().sum(axis=1) > 0).values
        e0 = np.abs(te.res.values[sel] - tr.res.mean()).mean(); e1 = np.abs(te.res.values[sel] - (np.c_[te[cols].values, np.ones(len(te))] @ bb)[sel]).mean()
        res.append((round(float(bb[0]), 3), round(e0, 3), round(e1, 3), int(sel.sum())))
    ok = all(r[2] < r[1] - 0.02 for r in res) and np.sign(res[0][0]) == np.sign(res[1][0])
    print(f"{'PASS' if ok else 'fail'}  {name:52} coef/MAE before->after/n: {res}")
