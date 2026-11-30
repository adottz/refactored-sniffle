"""D1 (audit Q4): would a game simulation change SINGLE-prop probabilities? Only if the game script changes a player's
marginal distribution in ways the engine's fixed dispersion misses. Two checks, walk-forward both directions:
  1. PIT by game script: share of results inside the engine's central 50% and 90% bands, and the PIT mean, by the
     team's pre-game spread (big dog / dog / pick / fav / big fav) and by the closing total (low / mid / high).
     A calibrated marginal shows 0.50 / 0.90 / 0.50 in every bucket.
  2. Spread-dependent dispersion for the count inputs: NB2 tier-k (engine form) vs log k = tier + c1*spread + c2*|spread|
     + c3*(total - 44), for targets (non-QB), RB carries and QB attempts; test log-likelihood and RPS.
     (Round 2 tested the game script as a MEAN effect, "game-script sensitivity x spread", and dropped it; this is the
     variance channel, the part a joint simulation would add.)
Run: python -I research/backtests/D1_script_disp.py   (writes research/backtests/D1_script_disp.json)
"""
import json
import pathlib

import numpy as np
import pandas as pd
from scipy.optimize import minimize
from scipy.special import gammaln

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = pathlib.Path(__file__).with_suffix(".json")
DN = ROOT / "data" / "nfl"
SPLITS = [((2022, 2023), (2024, 2025)), ((2024, 2025), (2022, 2023))]

V = pd.DataFrame(pd.read_pickle(DN / "yards_validation.pkl"))[["season", "week", "pid", "pos", "mk", "pit", "mu_tgt", "mu_car", "mu_att"]]
WK = pd.concat([pd.read_parquet(DN / f"stats_player_week_{y}.parquet", columns=["player_id", "season", "week", "season_type", "team", "targets", "carries", "attempts"])
                for y in range(2022, 2026)])
WK = WK[WK.season_type == "REG"].drop(columns="season_type").rename(columns={"player_id": "pid"})
WK = WK.groupby(["pid", "season", "week"], as_index=False).agg(team=("team", "first"), targets=("targets", "sum"), carries=("carries", "sum"), attempts=("attempts", "sum"))
SN = pd.concat([pd.read_parquet(DN / f"snap_counts_{y}.parquet", columns=["pfr_player_id", "season", "week", "team", "game_type"]) for y in range(2022, 2026)])
PL = pd.read_parquet(DN / "players.parquet", columns=["gsis_id", "pfr_id"]).dropna().drop_duplicates("pfr_id")
SN = SN[SN.game_type == "REG"].merge(PL, left_on="pfr_player_id", right_on="pfr_id").rename(columns={"gsis_id": "pid", "team": "team_sn"})
SN = SN.drop_duplicates(["pid", "season", "week"])[["pid", "season", "week", "team_sn"]]
V = V.merge(WK, on=["pid", "season", "week"], how="left").merge(SN, on=["pid", "season", "week"], how="left")
V["team"] = V.team.fillna(V.team_sn.replace({"LAR": "LA", "LVR": "LV", "JAC": "JAX", "WSH": "WAS"}))
for c in ("targets", "carries", "attempts"):
    V[c] = V[c].fillna(0).astype(int)
G = pd.read_csv(DN / "games.csv")
G = G[(G.game_type == "REG") & G.season.between(2022, 2025)]
TG = pd.concat([pd.DataFrame(dict(season=G.season, week=G.week, team=G.home_team, spread=G.spread_line, total=G.total_line)),
                pd.DataFrame(dict(season=G.season, week=G.week, team=G.away_team, spread=-G.spread_line, total=G.total_line))])
V = V.merge(TG, on=["season", "week", "team"], how="left")
res = {"rows_without_spread": int(V.spread.isna().sum())}
V = V[V.spread.notna()].copy()
V["sp_b"] = pd.cut(V.spread, [-40, -7.5, -2.5, 2.5, 7.5, 40], labels=["dog 7.5+", "dog 3-7", "pick", "fav 3-7", "fav 7.5+"])
V["tot_b"] = pd.cut(V.total, [0, 41.5, 46.5, 80], labels=["total <=41.5", "41.5-46.5", ">46.5"])

# 1. PIT by script bucket
pit = {}
for mk, sel in [("recyd", V.mk == "recyd"), ("rec", V.mk == "rec"), ("rushyd_RB", (V.mk == "rushyd") & (V.pos == "RB")), ("passyd", V.mk == "passyd")]:
    d = V[sel]
    out = {}
    for col in ("sp_b", "tot_b"):
        for b, gr in d.groupby(col, observed=True):
            p = gr.pit.values
            out[str(b)] = dict(n=int(len(gr)), pit_mean=round(float(p.mean()), 3), cover50=round(float(((p > .25) & (p < .75)).mean()), 3),
                               cover90=round(float(((p > .05) & (p < .95)).mean()), 3))
    pit[mk] = out
res["pit_by_script"] = pit

# 2. spread-dependent NB dispersion
KS = np.arange(81)


def nb_ll(y, mu, k):
    mu = np.clip(mu, 1e-6, None)
    return gammaln(y + k) - gammaln(k) - gammaln(y + 1) + k * np.log(k / (k + mu)) + y * np.log(mu / (k + mu))


def nb_rps(y, mu, k):
    mu = np.clip(mu, 1e-6, None)[:, None]; k = k[:, None]
    P = np.exp(gammaln(KS + k) - gammaln(k) - gammaln(KS + 1) + k * np.log(k / (k + mu)) + KS * np.log(mu / (k + mu)))
    cdf = np.cumsum(P / P.sum(1, keepdims=True), axis=1)
    return float(np.mean(np.sum((cdf - (KS[None, :] >= y[:, None])) ** 2, axis=1)))


sets = {"targets": (V[(V.mk == "rec") & (V.pos != "QB") & (V.mu_tgt > 0.05)], "mu_tgt", "targets", [4.0, 7.0]),
        "carries_RB": (V[(V.mk == "rushyd") & (V.pos == "RB") & (V.mu_car > 0.05)], "mu_car", "carries", [8.0, 14.0]),
        "attempts_QB": (V[(V.mk == "passyd") & (V.mu_att > 5)], "mu_att", "attempts", [])}
disp = {}
for name, (d, mucol, ycol, edges) in sets.items():
    d = d.reset_index(drop=True)
    nt = len(edges) + 1
    tier = np.searchsorted(np.asarray(edges), d[mucol].values, side="right")
    X = np.c_[d.spread.values / 7.0, np.abs(d.spread.values) / 7.0, (d.total.values - 44.0) / 7.0]

    def k_of(p, idx, use):
        lk = np.asarray(p[:nt])[tier[idx]]
        if use:
            lk = lk + X[idx] @ np.asarray(p[nt:nt + 3])
        return np.exp(lk)

    out = {}
    for tr_s, te_s in SPLITS:
        tr = np.where(d.season.isin(tr_s))[0]; te = np.where(d.season.isin(te_s))[0]
        y, mu = d[ycol].values, d[mucol].values
        f0 = lambda p: -np.mean(nb_ll(y[tr], mu[tr], k_of(p, tr, False)))
        f1 = lambda p: -np.mean(nb_ll(y[tr], mu[tr], k_of(p, tr, True)))
        p0 = minimize(f0, [1.0] * nt, method="Nelder-Mead").x
        p1 = minimize(f1, list(p0) + [0, 0, 0], method="Nelder-Mead", options=dict(maxiter=4000)).x
        l0 = float(np.mean(nb_ll(y[te], mu[te], k_of(p0, te, False)))); l1 = float(np.mean(nb_ll(y[te], mu[te], k_of(p1, te, True))))
        r0 = nb_rps(y[te], mu[te], k_of(p0, te, False)); r1 = nb_rps(y[te], mu[te], k_of(p1, te, True))
        out[f"fit {tr_s[0]}-{tr_s[1]} test {te_s[0]}-{te_s[1]}"] = dict(
            n_test=int(len(te)), script_coefs_spread_absspread_total=[round(float(v), 3) for v in p1[nt:nt + 3]],
            ll_gain_x1e4=round((l1 - l0) * 1e4, 1), rps_gain_x1e4=round((r0 - r1) * 1e4, 1))
    disp[name] = out
res["dispersion_by_script"] = disp
OUT.write_text(json.dumps(res, indent=1))
print(json.dumps(res, indent=1))
