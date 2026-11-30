"""D2 data check: how well calibrated is the NFL yardage engine, and where is it miscalibrated?

Input: data/nfl/yards_validation.pkl (the production engine's walk-forward predictions, 2022-2025, weeks 3-18;
3,000 sims per player-game; 21 stored quantiles; randomized PIT from the sims; P(X >= k) for receptions).
Also nflverse weekly stats + snap counts (via pickcheck.nfl.yards.load/player_games, read-only) to build each
player's past-game log for alternate lines.

Parts (pushes excluded at every line; rows filtered exactly as the house harness research/nfl_tests2.base()):
  P1  Reliability of p_over_line (STAND-IN line = player's average so far, to .5) by decile, market x season:
      ECE, calibration-in-the-large, logistic recalibration slope/intercept, Murphy decomposition.
  P2  PIT histograms (10 bins), mean / variance of PIT, central-interval coverage (50/80/95%), by market x season
      and by position: is the simulated distribution too wide or too narrow?
  P3  Calibration away from the stand-in line: lines at floor(q)+0.5 of the player's last 16 games before kickoff
      (q = 25th, 50th, 75th percentile; a proxy for alt lines and for a median-type line). Engine vs a base-rate
      constant (fit on the other season pair) vs the player's own past hit rate at that line.
  P4  Mean vs median: share of results above the engine median and mean, vs what the engine itself implies;
      realized vs simulated skew by engine-median quintile.
  P5  Recalibration, walk-forward both directions (fit 2022-23 -> test 2024-25, and reverse):
      (a) Platt fit at the stand-in line (what production does for RB rushing), scored at the stand-in AND at the
          other lines (does a stand-in-line Platt transfer to real-type lines?);
      (b) PIT recalibration of the whole CDF (Kuleshov et al. 2018): F'(x) = R(F(x)), R = empirical CDF of the
          training PITs; scored at every line and by CRPS (pinball loss over the 21 quantile levels).
Output: research/backtests/D_calibration_check.json and .md (tables).
Run: python -I research/backtests/D_calibration_check.py   (from the repo root; ~2-4 min)
"""
import json
import pathlib
import sys

import numpy as np
import pandas as pd

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from pickcheck.nfl import yards as Y  # noqa: E402  (read-only use)

DATA = str(ROOT / "data" / "nfl")
OUTJ = pathlib.Path(__file__).with_suffix(".json")
OUTM = pathlib.Path(__file__).with_suffix(".md")
QS = np.array(Y.QS)
SPLITS = (((2022, 2023), (2024, 2025)), ((2024, 2025), (2022, 2023)))
COL = {"recyd": "receiving_yards", "rec": "receptions", "rushyd": "rushing_yards", "passyd": "passing_yards"}


def logit(p):
    p = np.clip(np.asarray(p, float), 1e-6, 1 - 1e-6)
    return np.log(p / (1 - p))


def sig(z):
    return 1 / (1 + np.exp(-z))


def brier(p, y):
    return float(np.mean((np.asarray(p, float) - np.asarray(y, float)) ** 2))


def logfit(p, y):
    """Logistic recalibration y ~ sigmoid(a*logit(p) + b) (Platt on the model's own probability)."""
    from scipy.optimize import minimize
    z = logit(p)
    y = np.asarray(y, float)

    def nll(t):
        q = np.clip(sig(t[0] * z + t[1]), 1e-9, 1 - 1e-9)
        return -np.mean(y * np.log(q) + (1 - y) * np.log(1 - q))
    return [float(v) for v in minimize(nll, [1.0, 0.0], method="BFGS").x]


def reliability(p, y, edges=np.linspace(0, 1, 11)):
    p, y = np.asarray(p, float), np.asarray(y, float)
    b = np.clip(np.digitize(p, edges[1:-1]), 0, len(edges) - 2)
    rows, rel, res = [], 0.0, 0.0
    ob = y.mean()
    for i in range(len(edges) - 1):
        m = b == i
        if m.sum() == 0:
            continue
        mp, mo = p[m].mean(), y[m].mean()
        rows.append(dict(bin=f"{edges[i]:.1f}-{edges[i + 1]:.1f}", n=int(m.sum()), mean_p=round(float(mp), 3),
                         obs=round(float(mo), 3)))
        rel += m.sum() * (mp - mo) ** 2
        res += m.sum() * (mo - ob) ** 2
    n = len(p)
    a, c = logfit(p, y)
    return dict(n=n, brier=round(brier(p, y), 4), mean_p=round(float(p.mean()), 4), obs=round(float(ob), 4),
                ece=round(float(sum(r["n"] * abs(r["mean_p"] - r["obs"]) for r in rows) / n), 4),
                murphy_rel=round(float(rel / n), 5), murphy_res=round(float(res / n), 5),
                murphy_unc=round(float(ob * (1 - ob)), 5), recal_slope=round(a, 3), recal_intercept=round(c, 3),
                bins=rows)


def cdf_at(q, L):
    """Engine CDF at L from the 21 stored quantiles (linear between quantiles; flat tails beyond 2.5/97.5%)."""
    return float(np.interp(L, q, QS, left=QS[0] / 2, right=1 - (1 - QS[-1]) / 2))


def p_over_row(r, L):
    if r.mk == "rec" and isinstance(r.p_ge, (list, np.ndarray)):
        k = int(np.floor(L)) + 1          # P(X > L) = P(X >= floor(L)+1)
        if k <= 0:
            return 1.0
        if 1 <= k <= 10:
            return float(r.p_ge[k - 1])
    return 1.0 - cdf_at(np.asarray(r.q), L)


def crps_q(qm, y):
    """House CRPS proxy: mean pinball loss over the 21 levels (lower is better)."""
    d = y[:, None] - qm
    return float(np.mean(np.maximum(QS * d, (QS - 1) * d)))


# ------------------------------------------------------------------ data
R = pd.DataFrame(pd.read_pickle(f"{DATA}/yards_validation.pkl"))
R = R[R.line.notna() & (R.actual != R.line)].copy()
R = R[((R.mk.isin(["recyd", "rec"])) & (R.mu_tgt >= 3)) |
      ((R.mk == "rushyd") & (((R.pos == "RB") & (R.mu_car >= 6)) | ((R.pos == "QB") & (R.mu_car >= 3)))) |
      (R.mk == "passyd")].copy()
R["grp"] = np.where(R.mk == "rushyd", "rushyd_" + R.pos.where(R.pos == "QB", "RB"), R.mk)
R = R[~((R.mk == "rushyd") & ~R.pos.isin(["QB", "RB"]))]
R["y"] = (R.actual > R.line).astype(float)
R = R.reset_index(drop=True)
QM = np.vstack(R.q.values)
GROUPS = ["passyd", "rec", "recyd", "rushyd_RB", "rushyd_QB"]
out = {"rows": int(len(R)), "by_group_n": R.grp.value_counts().to_dict()}

# interpolation check: quantile-interpolated P(over stand-in) vs the stored sim value
R["p_interp"] = [p_over_row(r, r.line) for r in R.itertuples()]
out["interp_check_mean_abs_diff"] = {g: round(float((R.p_interp - R.p_over_line).abs()[R.grp == g].mean()), 4) for g in GROUPS}

# ------------------------------------------------------------------ P1 reliability at the stand-in line
P1 = {}
for g in GROUPS:
    x = R[R.grp == g]
    P1[g] = {"all": reliability(x.p_over_line, x.y)}
    for s, xs in x.groupby("season"):
        d = reliability(xs.p_over_line, xs.y)
        d.pop("bins")
        P1[g][str(s)] = d
out["P1_standin_reliability"] = P1

# ------------------------------------------------------------------ P2 PIT
def pit_summary(u):
    u = np.asarray(u, float)
    h = np.histogram(u, bins=np.linspace(0, 1, 11))[0] / len(u)
    return dict(n=int(len(u)), mean=round(float(u.mean()), 4), var_ratio=round(float(u.var() / (1 / 12)), 3),
                cov50=round(float(((u >= .25) & (u <= .75)).mean()), 3),
                cov80=round(float(((u >= .10) & (u <= .90)).mean()), 3),
                cov95=round(float(((u >= .025) & (u <= .975)).mean()), 3),
                below_2_5=round(float((u < .025).mean()), 4), above_97_5=round(float((u > .975).mean()), 4),
                hist10=[round(float(v), 3) for v in h])


P2 = {}
for g in GROUPS:
    x = R[R.grp == g]
    P2[g] = {"all": pit_summary(x.pit)}
    for s, xs in x.groupby("season"):
        P2[g][str(s)] = pit_summary(xs.pit)
    if g in ("rec", "recyd"):
        for pos, xp in x.groupby("pos"):
            if len(xp) >= 300:
                P2[g]["pos_" + pos] = pit_summary(xp.pit)
    # by volume tier (engine median tercile)
    tier = pd.qcut(x.med.rank(method="first"), 3, labels=["low", "mid", "high"])
    for t, xt in x.groupby(tier, observed=True):
        P2[g]["median_tercile_" + str(t)] = pit_summary(xt.pit)
out["P2_pit"] = P2

# ------------------------------------------------------------------ P3 lines away from the stand-in
W, SN, g_, pl = Y.load(2016, 2025, DATA)
pg = Y.player_games(W, SN)
pg = pg[pg.season >= 2021].sort_values(["season", "week"])
hist = {}
for pid, h in pg.groupby("player_id"):
    hist[pid] = h[["season", "week"] + list(COL.values())].to_numpy()


def past_lines(r):
    h = hist.get(r.pid)
    if h is None:
        return (np.nan,) * 4
    m = (h[:, 0] < r.season) | ((h[:, 0] == r.season) & (h[:, 1] < r.week))
    m &= h[:, 0] >= r.season - 1
    ci = 2 + list(COL).index(r.mk)
    v = h[m, ci].astype(float)[-16:]
    if len(v) < 6:
        return (np.nan,) * 4
    return (float(np.floor(np.percentile(v, 25)) + 0.5), float(np.floor(np.percentile(v, 50)) + 0.5),
            float(np.floor(np.percentile(v, 75)) + 0.5), float(len(v)))


pl_ = np.array([past_lines(r) for r in R.itertuples()])
R["L25"], R["L50"], R["L75"], R["n_past"] = pl_[:, 0], pl_[:, 1], pl_[:, 2], pl_[:, 3]


def past_hit(r, L):
    h = hist.get(r.pid)
    m = (h[:, 0] < r.season) | ((h[:, 0] == r.season) & (h[:, 1] < r.week))
    m &= h[:, 0] >= r.season - 1
    v = h[m, 2 + list(COL).index(r.mk)].astype(float)[-16:]
    return float((v > L).mean())


for lt in ("L25", "L50", "L75"):
    ok = R[lt].notna()
    R[f"p_{lt}"] = np.nan
    R.loc[ok, f"p_{lt}"] = [p_over_row(r, getattr(r, lt)) for r in R[ok].itertuples()]
    R[f"y_{lt}"] = np.where(R.actual > R[lt], 1.0, np.where(R.actual < R[lt], 0.0, np.nan))
    R[f"emp_{lt}"] = np.nan
    R.loc[ok, f"emp_{lt}"] = [past_hit(r, getattr(r, lt)) for r in R[ok].itertuples()]

P3 = {}
for g in GROUPS:
    P3[g] = {}
    for lt in ("standin", "L25", "L50", "L75"):
        pc, yc = ("p_over_line", "y") if lt == "standin" else (f"p_{lt}", f"y_{lt}")
        x = R[(R.grp == g) & R[pc].notna() & R[yc].notna() & R.L50.notna()]
        if len(x) < 200:
            continue
        d = reliability(x[pc], x[yc], edges=np.linspace(0, 1, 6))
        # base-rate constant fit on the other season pair (walk-forward, both directions)
        bc = np.empty(len(x))
        for tr, te in SPLITS:
            mte = x.season.isin(te).values
            bc[mte] = x[yc][x.season.isin(tr)].mean()
        d["brier_base_rate_other_seasons"] = round(brier(bc, x[yc]), 4)
        if lt != "standin":
            emp = np.clip(x[f"emp_{lt}"].values, 0.02, 0.98)
            d["brier_player_past_hit_rate"] = round(brier(emp, x[yc]), 4)
            d["line_minus_standin_median"] = round(float((x[lt] - x.line).median()), 2)
        d["line_minus_engine_median_median"] = round(float(((x[lt] if lt != "standin" else x.line) - x.med).median()), 2)
        P3[g][lt] = d
out["P3_lines_away_from_standin"] = P3

# ------------------------------------------------------------------ P4 mean vs median
P4 = {}
for g in GROUPS:
    x = R[R.grp == g].copy()
    x["F_mean"] = [cdf_at(np.asarray(q), m) for q, m in zip(x.q, x["mean"])]
    tier = pd.qcut(x.med.rank(method="first"), 5, labels=[f"q{i}" for i in range(1, 6)])
    d = {"engine_mean_minus_median_avg": round(float((x["mean"] - x.med).mean()), 2),
         "actual_mean": round(float(x.actual.mean()), 2), "engine_mean_avg": round(float(x["mean"].mean()), 2),
         "share_actual_above_engine_median": round(float((x.actual > x.med).mean()), 4),
         "share_actual_above_engine_mean": round(float((x.actual > x["mean"]).mean()), 4),
         "engine_implied_share_above_its_mean": round(float((1 - x.F_mean).mean()), 4), "by_median_quintile": []}
    for t, xt in x.groupby(tier, observed=True):
        # realized skew within a tier: mean(actual) - median(actual); simulated: avg engine mean - avg engine median
        d["by_median_quintile"].append(dict(
            tier=str(t), n=int(len(xt)), engine_median_avg=round(float(xt.med.mean()), 1),
            engine_mean_avg=round(float(xt["mean"].mean()), 1), actual_mean=round(float(xt.actual.mean()), 1),
            share_above_engine_median=round(float((xt.actual > xt.med).mean()), 3),
            share_above_engine_mean=round(float((xt.actual > xt["mean"]).mean()), 3),
            engine_implied_above_mean=round(float((1 - xt.F_mean).mean()), 3),
            pit_mean=round(float(xt.pit.mean()), 3)))
    for s, xs in x.groupby("season"):
        d[f"share_above_engine_median_{s}"] = round(float((xs.actual > xs.med).mean()), 4)
        d[f"actual_minus_engine_mean_{s}"] = round(float((xs.actual - xs["mean"]).mean()), 2)
    P4[g] = d
out["P4_mean_vs_median"] = P4

# ------------------------------------------------------------------ P5 recalibration, walk-forward both directions
GRID = np.linspace(0, 1, 201)


def pit_map(u):
    """R(t) = share of training PITs <= t, on a grid (monotone), with endpoints pinned."""
    u = np.sort(np.asarray(u, float))
    r = np.searchsorted(u, GRID, side="right") / len(u)
    r[0], r[-1] = 0.0, 1.0
    return r


def apply_map(rg, F):
    return np.interp(F, GRID, rg)


def recal_quantiles(qm, rg):
    # new quantile at level tau = old quantile at level R^-1(tau)
    inv = np.interp(QS, rg, GRID)            # R^-1(tau) (rg monotone non-decreasing)
    return np.vstack([np.interp(inv, QS, row) for row in qm])


P5 = {}
for g in GROUPS:
    x = R[R.grp == g].reset_index(drop=True)
    qm = np.vstack(x.q.values)
    P5[g] = {}
    for di, (tr, te) in enumerate(SPLITS):
        mtr, mte = x.season.isin(tr).values, x.season.isin(te).values
        ab = logfit(x.p_over_line[mtr], x.y[mtr])
        rg = pit_map(x.pit[mtr])
        res = {"platt_fit_at_standin": [round(v, 3) for v in ab]}
        for lt in ("standin", "L25", "L50", "L75"):
            pc, yc = ("p_over_line", "y") if lt == "standin" else (f"p_{lt}", f"y_{lt}")
            m = mte & x[pc].notna().values & x[yc].notna().values & x.L50.notna().values
            p0 = x[pc].values[m]
            yy = x[yc].values[m]
            p_pl = sig(ab[0] * logit(p0) + ab[1])
            p_pit = 1 - apply_map(rg, 1 - p0)
            res[lt] = dict(n=int(m.sum()), brier_raw=round(brier(p0, yy), 5),
                           gain_platt_x1e4=round(1e4 * (brier(p0, yy) - brier(p_pl, yy)), 1),
                           gain_pitrecal_x1e4=round(1e4 * (brier(p0, yy) - brier(p_pit, yy)), 1))
        yv = x.actual.values[mte]
        c0 = crps_q(qm[mte], yv)
        c1 = crps_q(recal_quantiles(qm[mte], rg), yv)
        res["crps_raw"] = round(c0, 4)
        res["crps_gain_pitrecal_x1e4_rel"] = round(1e4 * (c0 - c1) / c0, 1)
        res["test_pit_after_recal"] = pit_summary(apply_map(rg, x.pit.values[mte]))
        res["test_pit_before"] = pit_summary(x.pit.values[mte])
        P5[g]["fit_%d-%d_test_%d-%d" % (tr[0], tr[1], te[0], te[1])] = res
out["P5_recalibration"] = P5

# ------------------------------------------------------------------ P5c the production RB-rushing Platt at other lines
# production (pickcheck/nfl/props.py) applies calibration/nfl_yards_platt.json "rushyd_RB" at ANY line the owner gives.
prod = json.loads((ROOT / "pickcheck" / "calibration" / "nfl_yards_platt.json").read_text())["rushyd_RB"]["platt"]
x = R[(R.grp == "rushyd_RB")]
P5c = {"production_platt": prod}
for lt in ("standin", "L25", "L50", "L75"):
    pc, yc = ("p_over_line", "y") if lt == "standin" else (f"p_{lt}", f"y_{lt}")
    m = x[pc].notna() & x[yc].notna() & x.L50.notna()
    p0, yy = x[pc][m].values, x[yc][m].values
    p1 = sig(prod[0] * logit(p0) + prod[1])
    P5c[lt] = dict(n=int(m.sum()), brier_raw=round(brier(p0, yy), 5), brier_prod_platt=round(brier(p1, yy), 5),
                   gain_x1e4=round(1e4 * (brier(p0, yy) - brier(p1, yy)), 1),
                   note="in-sample for the stand-in line" if lt == "standin" else "transfer: Platt was fit at the stand-in line")
out["P5c_production_rb_platt"] = P5c
OUTJ.write_text(json.dumps(out, indent=1, default=float))

# ------------------------------------------------------------------ markdown tables
L = ["# D_calibration_check results", "", "Generated by research/backtests/D_calibration_check.py from "
     "data/nfl/yards_validation.pkl (walk-forward 2022-2025, house-harness rows). Pushes excluded.", ""]
L.append(f"Quantile-interpolation check (|P interp - P sims| at the stand-in line): {out['interp_check_mean_abs_diff']}")
L += ["", "## P1 Stand-in line reliability (pooled 2022-2025)", "",
      "| Group | n | Brier | mean p | obs | ECE | recal slope | recal intercept | Murphy REL | RES | UNC |",
      "|---|---|---|---|---|---|---|---|---|---|---|"]
for g in GROUPS:
    a = P1[g]["all"]
    L.append(f"| {g} | {a['n']} | {a['brier']} | {a['mean_p']} | {a['obs']} | {a['ece']} | {a['recal_slope']} | "
             f"{a['recal_intercept']} | {a['murphy_rel']} | {a['murphy_res']} | {a['murphy_unc']} |")
L += ["", "By season (slope / intercept / ECE / mean p - obs):", ""]
for g in GROUPS:
    s = "; ".join(f"{k}: {v['recal_slope']} / {v['recal_intercept']} / {v['ece']} / {round(v['mean_p'] - v['obs'], 3)}"
                  for k, v in P1[g].items() if k != "all")
    L.append(f"- {g}: {s}")
L += ["", "Decile tables (pooled): mean p -> observed (n)", ""]
for g in GROUPS:
    L.append(f"- {g}: " + ", ".join(f"{b['mean_p']}->{b['obs']} ({b['n']})" for b in P1[g]["all"]["bins"]))
L += ["", "## P2 PIT (randomized, from 3,000 sims). Ideal: mean 0.5, var ratio 1.0, coverage 0.50/0.80/0.95", "",
      "| Group / slice | n | mean | var ratio | cov50 | cov80 | cov95 | <2.5% | >97.5% | hist10 |",
      "|---|---|---|---|---|---|---|---|---|---|"]
for g in GROUPS:
    for k, v in P2[g].items():
        L.append(f"| {g} {k} | {v['n']} | {v['mean']} | {v['var_ratio']} | {v['cov50']} | {v['cov80']} | {v['cov95']} | "
                 f"{v['below_2_5']} | {v['above_97_5']} | {' '.join(str(h) for h in v['hist10'])} |")
L += ["", "## P3 Lines away from the stand-in (player's last-16-game percentiles, floor+0.5)", "",
      "| Group | line | n | engine mean p | obs | Brier engine | Brier base rate | Brier past hit rate | ECE | slope | "
      "line - engine median |", "|---|---|---|---|---|---|---|---|---|---|---|"]
for g in GROUPS:
    for lt, v in P3[g].items():
        L.append(f"| {g} | {lt} | {v['n']} | {v['mean_p']} | {v['obs']} | {v['brier']} | {v['brier_base_rate_other_seasons']} | "
                 f"{v.get('brier_player_past_hit_rate', '')} | {v['ece']} | {v['recal_slope']} | "
                 f"{v['line_minus_engine_median_median']} |")
L += ["", "## P4 Mean vs median", "",
      "| Group | engine mean-median | actual mean | engine mean | share > engine median | share > engine mean | "
      "engine-implied share > its mean |", "|---|---|---|---|---|---|---|"]
for g in GROUPS:
    v = P4[g]
    L.append(f"| {g} | {v['engine_mean_minus_median_avg']} | {v['actual_mean']} | {v['engine_mean_avg']} | "
             f"{v['share_actual_above_engine_median']} | {v['share_actual_above_engine_mean']} | "
             f"{v['engine_implied_share_above_its_mean']} |")
L += ["", "By engine-median quintile (share above engine median; above mean vs engine-implied; PIT mean):", ""]
for g in GROUPS:
    L.append(f"- {g}: " + "; ".join(
        f"{t['tier']} med {t['engine_median_avg']}: {t['share_above_engine_median']}, {t['share_above_engine_mean']} vs "
        f"{t['engine_implied_above_mean']}, pit {t['pit_mean']}" for t in P4[g]["by_median_quintile"]))
L += ["", "## P5 Recalibration, walk-forward (gain = Brier improvement x10^4; positive = better)", "",
      "| Group | direction | line | n | Brier raw | Platt(stand-in fit) gain | PIT-recal gain |", "|---|---|---|---|---|---|---|"]
for g in GROUPS:
    for dk, v in P5[g].items():
        for lt in ("standin", "L25", "L50", "L75"):
            w = v[lt]
            L.append(f"| {g} | {dk} | {lt} | {w['n']} | {w['brier_raw']} | {w['gain_platt_x1e4']} | {w['gain_pitrecal_x1e4']} |")
L += ["", "CRPS gain from PIT recalibration (relative, x10^4) and test PIT var ratio before -> after:", ""]
for g in GROUPS:
    L.append(f"- {g}: " + "; ".join(f"{dk}: {v['crps_gain_pitrecal_x1e4_rel']}, var {v['test_pit_before']['var_ratio']} -> "
                                    f"{v['test_pit_after_recal']['var_ratio']}, Platt {v['platt_fit_at_standin']}"
                                    for dk, v in P5[g].items()))
L += ["", "## P5c Production RB-rushing Platt (calibration/nfl_yards_platt.json) applied at each line, pooled 2022-2025", "",
      f"Platt (a, b) = {prod}", "", "| line | n | Brier raw | Brier with production Platt | gain x10^4 |", "|---|---|---|---|---|"]
for lt in ("standin", "L25", "L50", "L75"):
    w = P5c[lt]
    L.append(f"| {lt} | {w['n']} | {w['brier_raw']} | {w['brier_prod_platt']} | {w['gain_x1e4']} |")
OUTM.write_text("\n".join(L) + "\n")
print("\n".join(L))
