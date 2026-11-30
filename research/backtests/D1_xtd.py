"""D1: expected touchdowns (xTD) as an input to the anytime-TD engine, house harness (factor^b on lambda, b fit on
2022-23 and scored on 2024-25, then the reverse; Brier x1e4 and log loss).

Why: PriorLine reports that rolling each player's expected TDs over his recent games improved its anytime-TD log loss
(0.4268 -> 0.4228), while every model family landed within 0.01 AUC (the limit is information, not the model). This
engine uses inside-10 share, overall opportunity share and last season's TD share, but no per-play expected-TD model.
xTD source: ffverse ffopportunity weekly file (rec_touchdown_exp + rush_touchdown_exp per player-game; models trained on
2006-2020 play-by-play, so 2022-2025 values are out of sample), cached by A2 at
research/data_cache/A2_ff_opportunity/ff_opp_weekly_2021_2026.parquet.
Features (season to date, weeks before the game only; with 2 pseudo-games of the engine's own lambda as the prior):
  f_xtd  = ((sum xTD so far) + 2*lambda) / (games so far + 2) / lambda
  f_atd  = ((sum actual TDs so far) + 2*lambda) / (games so far + 2) / lambda     (control: raw TD form)
Run: python -I research/backtests/D1_xtd.py   (writes research/backtests/D1_xtd.json)
"""
import json
import pathlib
import sys

import numpy as np
import pandas as pd
from scipy.optimize import minimize_scalar

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from pickcheck.nfl import td as TD  # noqa: E402  (read-only use)

OUT = pathlib.Path(__file__).with_suffix(".json")
DATA = str(ROOT / "data" / "nfl")
SPLITS = [((2022, 2023), (2024, 2025)), ((2024, 2025), (2022, 2023))]

d, g = TD.load(2016, 2025, DATA)
imp = TD.team_imp(g)
pg, tg = TD.skill_tables(d)
ps = TD.priors(pg, tg)
R = TD.training_rows(pg, tg, ps, imp, list(range(2017, 2026)))
out = []
for s in range(2022, 2026):
    tr, te = R[R.season < s], R[R.season == s]
    t = TD.fit(TD.design(tr, 20, 25, 0.5), tr.imp.values, tr.scored.values, [0.01, 0.01, 0.005, 0.0005])
    out.append(te.assign(lam=te.imp.values * (TD.design(te, 20, 25, 0.5) @ t)))
O = pd.concat(out, ignore_index=True)
O["lam"] = O.lam.clip(1e-4)

F = pd.read_parquet(ROOT / "research" / "data_cache" / "A2_ff_opportunity" / "ff_opp_weekly_2021_2026.parquet",
                    columns=["season", "week", "player_id", "rec_touchdown_exp", "rush_touchdown_exp", "rec_touchdown", "rush_touchdown"])
F["season"] = pd.to_numeric(F.season, errors="coerce"); F["week"] = pd.to_numeric(F.week, errors="coerce")
F = F[F.season.between(2022, 2025) & F.week.notna()].fillna(0)
F["season"] = F.season.astype(int); F["week"] = F.week.astype(int)
for c in ("rec_touchdown_exp", "rush_touchdown_exp", "rec_touchdown", "rush_touchdown"):
    F[c] = pd.to_numeric(F[c], errors="coerce").fillna(0)
F["xtd"] = F.rec_touchdown_exp + F.rush_touchdown_exp
F["atd"] = F.rec_touchdown + F.rush_touchdown
F = F.groupby(["season", "week", "player_id"], as_index=False)[["xtd", "atd"]].sum().sort_values(["season", "player_id", "week"])
F["cx"] = F.groupby(["season", "player_id"]).xtd.cumsum() - F.xtd       # before this week
F["ca"] = F.groupby(["season", "player_id"]).atd.cumsum() - F.atd
F["ng"] = F.groupby(["season", "player_id"]).cumcount()
# season-to-date sums for the week of each O row: the last F row of that player strictly before the week, plus that row
F["cx_incl"] = F.cx + F.xtd; F["ca_incl"] = F.ca + F.atd; F["ng_incl"] = F.ng + 1
O = O.sort_values("week")
Fk = F[["season", "player_id", "week", "cx_incl", "ca_incl", "ng_incl"]].rename(columns={"player_id": "pid", "week": "fweek"}).sort_values("fweek")
parts = []
for s in range(2022, 2026):
    a = O[O.season == s].copy(); a["wk_before"] = a.week - 1
    b = Fk[Fk.season == s].drop(columns="season")
    a["pid"] = a["pid"].astype(str).astype(object); b["pid"] = b["pid"].astype(str).astype(object)  # rerun fix: StringDtype vs object keys
    m = pd.merge_asof(a.sort_values("wk_before"), b.sort_values("fweek"), left_on="wk_before", right_on="fweek", by="pid", direction="backward")
    parts.append(m)
O = pd.concat(parts, ignore_index=True)
for c in ("cx_incl", "ca_incl", "ng_incl"):
    O[c] = O[c].fillna(0)
O["f_xtd"] = ((O.cx_incl + 2 * O.lam) / (O.ng_incl + 2) / O.lam).clip(0.2, 5)
O["f_atd"] = ((O.ca_incl + 2 * O.lam) / (O.ng_incl + 2) / O.lam).clip(0.2, 5)
O["y"] = (O.td >= 1).astype(float)


def p_of(lam, f, b):
    return 1 - np.exp(-lam * f ** b)


def brier(p, y):
    return float(np.mean((p - y) ** 2))


def ll(p, y):
    p = np.clip(p, 1e-6, 1 - 1e-6)
    return float(-np.mean(y * np.log(p) + (1 - y) * np.log(1 - p)))


res = {"n": int(len(O)), "share_with_xtd_history": round(float((O.ng_incl > 0).mean()), 3),
       "corr_f_xtd_f_atd": round(float(np.corrcoef(np.log(O.f_xtd), np.log(O.f_atd))[0, 1]), 3)}
for col in ("f_xtd", "f_atd"):
    r = {}
    for tr_s, te_s in SPLITS:
        a, b = O[O.season.isin(tr_s)], O[O.season.isin(te_s)]
        fb = minimize_scalar(lambda bb: brier(p_of(a.lam.values, a[col].values, bb), a.y.values), bounds=(-1.5, 1.5), method="bounded").x
        p0 = p_of(b.lam.values, 1.0, 0.0); p1 = p_of(b.lam.values, b[col].values, fb)
        r[f"test{te_s[0]}-{te_s[-1]}"] = dict(b=round(float(fb), 3), gain_brier_x1e4=round((brier(p0, b.y) - brier(p1, b.y)) * 1e4, 2),
                                             gain_logloss_x1e4=round((ll(p0, b.y.values) - ll(p1, b.y.values)) * 1e4, 2),
                                             n=int(len(b)), active=int((b[col] != 1).sum()))
    r["passes"] = bool(all(v["gain_brier_x1e4"] >= 0.5 for v in r.values() if isinstance(v, dict)) and
                       len({np.sign(v["b"]) for v in r.values() if isinstance(v, dict)}) == 1)
    res[col] = r
# joint: both together, drop-one for f_xtd
from scipy.optimize import minimize  # noqa: E402
jr = {}
for tr_s, te_s in SPLITS:
    a, b = O[O.season.isin(tr_s)], O[O.season.isin(te_s)]
    def lossj(v, df):
        return brier(1 - np.exp(-df.lam.values * df.f_xtd.values ** v[0] * df.f_atd.values ** v[1]), df.y.values)
    v = minimize(lambda v: lossj(v, a), [0.3, 0.1], method="Nelder-Mead").x
    va = minimize_scalar(lambda bb: brier(p_of(a.lam.values, a.f_atd.values, bb), a.y.values), bounds=(-1.5, 1.5), method="bounded").x
    full = lossj(v, b); only_atd = brier(p_of(b.lam.values, b.f_atd.values, va), b.y.values)
    jr[f"test{te_s[0]}-{te_s[-1]}"] = dict(b_xtd=round(float(v[0]), 3), b_atd=round(float(v[1]), 3), drop_xtd_x1e4=round((only_atd - full) * 1e4, 2))
res["joint"] = jr
OUT.write_text(json.dumps(res, indent=1))
print(json.dumps(res, indent=1))
