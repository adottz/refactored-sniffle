"""D1: does making a team's props add up help the single props?  (audit Q4, the part of "game-level simulation" that can
change a single prop's probability: coherent means.)

A game simulation that builds the QB's passing yards as the sum of his receivers' yards (PriorLine's simulate.py) makes
the two projections agree. This engine projects them separately: QB = attempts x completion rate x yards per completion;
receivers = team targets x share x catch rate x yards per catch. Forecast reconciliation (hierarchical forecasting) says
combining the two estimates of the same total can beat either. Test, walk-forward (fit 2022-23 -> test 2024-25 and the
reverse):
  1. QB passing yards: actual ~ a*Q + b*S, Q = engine QB mean, S = sum of the engine's receiving-yards means for his
     teammates in the same game. Shift the QB's distribution by the change in mean. Score: Brier at the stand-in line,
     at a median-type line, pinball over the 21 quantiles, and squared error of the mean.
  2. Receivers: scale each receiver's distribution by f = (reconciled team receiving total) / S.
Teams come from the weekly stats file, with snap counts (pfr id -> gsis via players.parquet) as fallback.
Run: python -I research/backtests/D1_reconcile.py   (writes research/backtests/D1_reconcile.json)
"""
import json
import pathlib

import numpy as np
import pandas as pd

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = pathlib.Path(__file__).with_suffix(".json")
DN = ROOT / "data" / "nfl"
QS = np.array([0.025, 0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50, 0.55, 0.60, 0.65, 0.70, 0.75, 0.80, 0.85, 0.90, 0.95, 0.975])
SPLITS = [((2022, 2023), (2024, 2025)), ((2024, 2025), (2022, 2023))]

V = pd.DataFrame(pd.read_pickle(DN / "yards_validation.pkl"))
V = V[V.mk.isin(["passyd", "recyd"])][["season", "week", "pid", "pos", "mk", "actual", "mean", "med", "q", "line"]].copy()
SN = pd.concat([pd.read_parquet(DN / f"snap_counts_{y}.parquet", columns=["pfr_player_id", "season", "week", "team", "game_type"]) for y in range(2022, 2026)])
PL = pd.read_parquet(DN / "players.parquet", columns=["gsis_id", "pfr_id"]).dropna().drop_duplicates("pfr_id")
SN = SN.merge(PL, left_on="pfr_player_id", right_on="pfr_id", how="inner")
SN = SN[(SN.game_type == "REG") & SN.gsis_id.notna()].drop_duplicates(["gsis_id", "season", "week"])
WK = pd.concat([pd.read_parquet(DN / f"stats_player_week_{y}.parquet", columns=["player_id", "season", "week", "season_type", "team"]) for y in range(2022, 2026)])
WK = WK[WK.season_type == "REG"].drop_duplicates(["player_id", "season", "week"])
# snap-count team abbreviations can differ from nflverse stats (e.g. LA vs LAR); prefer the weekly-stats team
t1 = WK.rename(columns={"player_id": "pid"})[["pid", "season", "week", "team"]]
t2 = SN.rename(columns={"gsis_id": "pid", "team": "team_sn"})[["pid", "season", "week", "team_sn"]]
V = V.merge(t1, on=["pid", "season", "week"], how="left").merge(t2, on=["pid", "season", "week"], how="left")
abbr = {"LAR": "LA", "LVR": "LV", "JAC": "JAX", "WSH": "WAS", "SD": "LAC", "OAK": "LV", "STL": "LA"}
V["team_sn"] = V.team_sn.replace(abbr)
V["team"] = V.team.fillna(V.team_sn)
missing_team = float(V.team.isna().mean())
V = V[V.team.notna()]

Qb = V[V.mk == "passyd"].copy()
Rc = V[(V.mk == "recyd") & (V.pos != "QB")].copy()
S = Rc.groupby(["season", "week", "team"]).agg(S=("mean", "sum"), A_s=("actual", "sum"), n_rec=("mean", "size")).reset_index()
Qb = Qb.merge(S, on=["season", "week", "team"], how="inner")
Qb = Qb.drop_duplicates(["season", "week", "team"], keep=False)       # one projected starter per team-game


def p_over(qrow, L, shift=0.0, scale=1.0):
    q = np.asarray(qrow, float) * scale + shift
    return 1 - np.interp(L, q, QS, left=0.0, right=1.0)


def pinball(qmat, y):
    d = y[:, None] - qmat
    return float(np.mean(np.maximum(QS[None, :] * d, (QS[None, :] - 1) * d)))


def brier(p, y):
    return float(np.mean((np.asarray(p) - np.asarray(y)) ** 2))


res = {"missing_team_share": round(missing_team, 4), "team_games": int(len(Qb)),
       "corr_Q_S": round(float(np.corrcoef(Qb["mean"], Qb.S)[0, 1]), 3),
       "mean_Q": round(float(Qb["mean"].mean()), 1), "mean_S": round(float(Qb.S.mean()), 1),
       "mean_actual_pass": round(float(Qb.actual.mean()), 1), "mean_actual_rec_sum": round(float(Qb.A_s.mean()), 1),
       "corr_actual_pass_with_Q": round(float(np.corrcoef(Qb.actual, Qb["mean"])[0, 1]), 3),
       "corr_actual_pass_with_S": round(float(np.corrcoef(Qb.actual, Qb.S)[0, 1]), 3), "splits": {}}
for tr, te in SPLITS:
    a, b = Qb[Qb.season.isin(tr)], Qb[Qb.season.isin(te)].copy()
    X = np.c_[a["mean"].values, a.S.values]
    coef = np.linalg.lstsq(X, a.actual.values, rcond=None)[0]
    c_only = float(np.sum(a["mean"] * a.actual) / np.sum(a["mean"] ** 2))      # rescale Q alone (control for level)
    # team receiving total reconciled: same regression for the receivers' actual sum
    coef_s = np.linalg.lstsq(X, a.A_s.values, rcond=None)[0]
    b["Q_rec"] = coef[0] * b["mean"] + coef[1] * b.S
    b["Q_lvl"] = c_only * b["mean"]
    y = b.actual.values
    keep = b.line.notna().values & (y != b.line.values)
    Lm = np.floor(b["med"].values) + 0.5
    km = y != Lm
    out = {}
    for nm, shift in [("engine", np.zeros(len(b))), ("level_only (c*Q)", (b.Q_lvl - b["mean"]).values), ("reconciled (a*Q+b*S)", (b.Q_rec - b["mean"]).values)]:
        ps = np.array([p_over(q, L, s) for q, L, s in zip(b.q, b.line.values, shift)])
        pm = np.array([p_over(q, L, s) for q, L, s in zip(b.q, Lm, shift)])
        Qm = np.vstack(b.q.values).astype(float) + shift[:, None]
        out[nm] = dict(brier_standin=brier(ps[keep], (y[keep] > b.line.values[keep])), brier_median_line=brier(pm[km], (y[km] > Lm[km])),
                       pinball=pinball(Qm, y), mse_mean=float(np.mean((b["mean"].values + shift - y) ** 2)))
    base = out["engine"]
    for nm, v in out.items():
        v["gain_x1e4_standin"] = round((base["brier_standin"] - v["brier_standin"]) * 1e4, 1)
        v["gain_x1e4_median_line"] = round((base["brier_median_line"] - v["brier_median_line"]) * 1e4, 1)
        v["gain_pinball_pct"] = round((base["pinball"] - v["pinball"]) / base["pinball"] * 100, 2)
        v["gain_mse_pct"] = round((base["mse_mean"] - v["mse_mean"]) / base["mse_mean"] * 100, 2)
        for k in ("brier_standin", "brier_median_line", "pinball", "mse_mean"):
            v[k] = round(v[k], 5)
    # receivers: scale by reconciled team receiving total / S
    bt = b[["season", "week", "team", "S", "mean"]].rename(columns={"mean": "Qm"})
    bt["T_rec"] = coef_s[0] * bt.Qm + coef_s[1] * bt.S
    bt["f"] = (bt.T_rec / bt.S).clip(0.5, 1.5)
    rr = Rc[Rc.season.isin(te)].merge(bt[["season", "week", "team", "f"]], on=["season", "week", "team"], how="inner")
    yr = rr.actual.values
    kr = rr.line.notna().values & (yr != rr.line.values)
    Lr = np.floor(rr["med"].values) + 0.5
    kmr = yr != Lr
    rec_out = {}
    for nm, f in [("engine", np.ones(len(rr))), ("scaled to reconciled team total", rr.f.values)]:
        ps = np.array([p_over(q, L, 0.0, s) for q, L, s in zip(rr.q, rr.line.values, f)])
        pm = np.array([p_over(q, L, 0.0, s) for q, L, s in zip(rr.q, Lr, f)])
        rec_out[nm] = dict(brier_standin=brier(ps[kr], (yr[kr] > rr.line.values[kr])), brier_median_line=brier(pm[kmr], (yr[kmr] > Lr[kmr])))
    rb = rec_out["engine"]
    for nm, v in rec_out.items():
        v["gain_x1e4_standin"] = round((rb["brier_standin"] - v["brier_standin"]) * 1e4, 1)
        v["gain_x1e4_median_line"] = round((rb["brier_median_line"] - v["brier_median_line"]) * 1e4, 1)
        v["brier_standin"] = round(v["brier_standin"], 5); v["brier_median_line"] = round(v["brier_median_line"], 5)
    res["splits"][f"fit {tr[0]}-{tr[1]} test {te[0]}-{te[1]}"] = dict(
        n_test_qb=int(len(b)), coef_pass_on_Q_S=[round(float(v), 3) for v in coef], c_level_only=round(c_only, 3),
        coef_recsum_on_Q_S=[round(float(v), 3) for v in coef_s], qb=out, n_test_receivers=int(len(rr)),
        f_quantiles=[round(float(v), 3) for v in np.quantile(rr.f, [0.05, 0.25, 0.5, 0.75, 0.95])], receivers=rec_out)
OUT.write_text(json.dumps(res, indent=1))
print(json.dumps(res, indent=1))
