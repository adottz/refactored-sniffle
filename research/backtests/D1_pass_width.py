"""D1 (audit Q4 follow-up): game-script-dependent WIDTH for passing yards and pass attempts.

D1_script_disp.py found the engine's passing-yards distribution too wide for favourites and high totals (central-50%
coverage 0.60-0.63 vs 0.50) and centred too high for big underdogs and low totals. That is the one place where the game
script changes a single prop's marginal, i.e. what a joint game simulation would add. Cheap version tested here:
  quantiles q' = med + (q - med) * exp(c1*spread/7 + c2*(total-44)/7 + c0)       (width only; centre unchanged)
  and a width + shift version: q' = (med + d1*spread/7 + d2*(total-44)/7 + d0) + (q - med) * exp(...)
fit on 2022-23 and scored on 2024-25, then the reverse. Scores: Brier at the stand-in line (house), Brier at a
median-type line floor(med)+0.5, pinball over the 21 quantiles. Markets: passing yards (yards_validation.pkl, QB
starters) and pass attempts (p3_counts.pkl).
Caveat: the walk-forward file predates round 2's QB-specific spread scaling (extra.qb_spread, live), so a pass here
must be re-checked next to it before going live.
Run: python -I research/backtests/D1_pass_width.py   (writes research/backtests/D1_pass_width.json)
"""
import json
import pathlib

import numpy as np
import pandas as pd
from scipy.optimize import minimize

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = pathlib.Path(__file__).with_suffix(".json")
DN = ROOT / "data" / "nfl"
QS = np.array([0.025, 0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50, 0.55, 0.60, 0.65, 0.70, 0.75, 0.80, 0.85, 0.90, 0.95, 0.975])
SPLITS = [((2022, 2023), (2024, 2025)), ((2024, 2025), (2022, 2023))]

V = pd.DataFrame(pd.read_pickle(DN / "yards_validation.pkl"))
V = V[V.mk == "passyd"][["season", "week", "pid", "actual", "q", "line"]]
P3 = pd.DataFrame(pd.read_pickle(DN / "p3_counts.pkl"))
P3 = P3[P3.mk == "att"][["season", "week", "pid", "actual", "q", "line"]]
WK = pd.concat([pd.read_parquet(DN / f"stats_player_week_{y}.parquet", columns=["player_id", "season", "week", "season_type", "team"]) for y in range(2022, 2026)])
WK = WK[WK.season_type == "REG"].drop_duplicates(["player_id", "season", "week"]).rename(columns={"player_id": "pid"})[["pid", "season", "week", "team"]]
G = pd.read_csv(DN / "games.csv")
G = G[(G.game_type == "REG") & G.season.between(2022, 2025)]
TG = pd.concat([pd.DataFrame(dict(season=G.season, week=G.week, team=G.home_team, spread=G.spread_line, total=G.total_line)),
                pd.DataFrame(dict(season=G.season, week=G.week, team=G.away_team, spread=-G.spread_line, total=G.total_line))])


def prep(D):
    D = D.merge(WK, on=["pid", "season", "week"], how="left").merge(TG, on=["season", "week", "team"], how="left")
    D = D[D.spread.notna()].reset_index(drop=True)
    return D


def cdf_rows(Q, L):
    out = np.empty(len(L))
    for i in range(len(L)):
        out[i] = np.interp(L[i], Q[i], QS, left=0.0, right=1.0)
    return out


def transform(Q, X, p, shift):
    med = Q[:, 10:11]
    w = np.exp(X @ p[:3])[:, None]
    c = med + ((X @ p[3:6])[:, None] if shift else 0.0)
    return c + (Q - med) * w


def scores(Q, y, L, Lm):
    ks = ~np.isnan(L) & (y != L); km = y != Lm
    ps = 1 - cdf_rows(Q[ks], L[ks]); pm = 1 - cdf_rows(Q[km], Lm[km])
    d = y[:, None] - Q
    pin = float(np.mean(np.maximum(QS[None, :] * d, (QS[None, :] - 1) * d)))
    return float(np.mean((ps - (y[ks] > L[ks])) ** 2)), float(np.mean((pm - (y[km] > Lm[km])) ** 2)), pin


res = {}
for name, D in (("passyd", prep(V)), ("pass_att", prep(P3))):
    Q = np.vstack(D.q.values).astype(float)
    y = D.actual.values.astype(float)
    L = D.line.values.astype(float)
    Lm = np.floor(Q[:, 10]) + 0.5
    X = np.c_[np.ones(len(D)), D.spread.values / 7.0, (D.total.values - 44.0) / 7.0]
    out = {}
    for tr_s, te_s in SPLITS:
        tr = D.season.isin(tr_s).values; te = D.season.isin(te_s).values
        r = {}
        b0 = scores(Q[te], y[te], L[te], Lm[te])
        r["engine"] = dict(brier_standin=round(b0[0], 5), brier_median_line=round(b0[1], 5), pinball=round(b0[2], 4))
        for shift in (False, True):
            f = lambda p: scores(transform(Q[tr], X[tr], p, shift), y[tr], L[tr], Lm[tr])[2]     # fit on pinball (whole distribution)
            x0 = np.zeros(6)
            p = minimize(f, x0, method="Nelder-Mead", options=dict(maxiter=3000, xatol=1e-4, fatol=1e-6)).x
            if not shift:
                p[3:] = 0.0
            b1 = scores(transform(Q[te], X[te], p, shift), y[te], L[te], Lm[te])
            r["width+shift" if shift else "width"] = dict(params=[round(float(v), 4) for v in p], brier_standin=round(b1[0], 5), brier_median_line=round(b1[1], 5),
                                                         pinball=round(b1[2], 4), gain_x1e4_standin=round((b0[0] - b1[0]) * 1e4, 1),
                                                         gain_x1e4_median_line=round((b0[1] - b1[1]) * 1e4, 1), gain_pinball_pct=round((b0[2] - b1[2]) / b0[2] * 100, 2))
        out[f"fit {tr_s[0]}-{tr_s[1]} test {te_s[0]}-{te_s[1]}"] = r
    res[name] = dict(n=int(len(D)), splits=out)
OUT.write_text(json.dumps(res, indent=1))
print(json.dumps(res, indent=1))
