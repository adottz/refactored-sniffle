"""D2: do a player's recent hit rates at the line (last 5 / last 10 / season so far) carry information beyond the
engine (walk-forward 2022-2025) or beyond the market (real 2026 / 2025 lines)?

CLAUDE.md asks every reply to show "hit rate vs this line (season / last 10 / last 5)". This checks whether those
numbers should be read as evidence or only as description.

Part A (data/nfl/yards_validation.pkl, house-harness rows): at the stand-in line and at a median-type line
(floor of the player's last-16-game median + 0.5), hit rates from the player's earlier games (point-in-time; games
before the week, this season and last). Scores:
  - Brier of the hit rate itself (shrunk: (hits + 1) / (n + 2)) vs a base-rate constant from the other seasons;
  - incremental value: logistic y ~ a*logit(engine) + b + c*logit(hit rate), fit on 2022-23 / scored on 2024-25 and
    the reverse, gain vs the same model without the hit rate (x10^4 Brier). House rule: both gains >= 0.5.
Part B (real lines; rows from D_real_lines_recal.py in research/data_cache/D2_real_lines_rows/rows.csv): hit rates at
the book's own line; logistic y ~ a*logit(market) + c*logit(hit rate); c with a game-clustered bootstrap CI.
Output: research/backtests/D_hit_rate_check.json
Run: python -I research/backtests/D_hit_rate_check.py   (after D_real_lines_recal.py)
"""
import json
import pathlib
import sys

import numpy as np
import pandas as pd
from scipy.optimize import minimize

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from pickcheck.nfl import yards as Y  # noqa: E402  (read-only use)

DATA = str(ROOT / "data" / "nfl")
OUT = pathlib.Path(__file__).with_suffix(".json")
COL = {"recyd": "receiving_yards", "rec": "receptions", "rushyd": "rushing_yards", "passyd": "passing_yards"}
SPLITS = (((2022, 2023), (2024, 2025)), ((2024, 2025), (2022, 2023)))


def logit(p):
    p = np.clip(np.asarray(p, float), 1e-4, 1 - 1e-4)
    return np.log(p / (1 - p))


def sig(z):
    return 1 / (1 + np.exp(-z))


def brier(p, y):
    return float(np.mean((np.asarray(p, float) - np.asarray(y, float)) ** 2))


def fit_logit(X, y):
    X = np.column_stack([X, np.ones(len(y))])

    def nll(t):
        p = np.clip(sig(X @ t), 1e-9, 1 - 1e-9)
        return -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))
    return minimize(nll, np.r_[np.ones(X.shape[1] - 1) * 0.5, 0.0], method="BFGS").x


def pred_logit(t, X):
    return sig(np.column_stack([X, np.ones(len(X))]) @ t)


W, SN, g, pl = Y.load(2016, 2026, DATA)
pg = Y.player_games(W, SN)
hist = {pid: h[["season", "week"] + list(COL.values())].to_numpy()
        for pid, h in pg[pg.season >= 2021].sort_values(["season", "week"]).groupby("player_id")}


def past(pid, S, Wk, mk):
    h = hist.get(pid)
    if h is None:
        return None, None
    m = ((h[:, 0] < S) | ((h[:, 0] == S) & (h[:, 1] < Wk))) & (h[:, 0] >= S - 1)
    v = h[m, 2 + list(COL).index(mk)].astype(float)
    cur = h[m & (h[:, 0] == S), 2 + list(COL).index(mk)].astype(float)
    return v, cur


def hit_feats(pid, S, Wk, mk, L):
    v, cur = past(pid, S, Wk, mk)
    if v is None or len(v) < 5:
        return (np.nan,) * 4
    l5, l10 = v[-5:], v[-10:]
    med16 = float(np.floor(np.median(v[-16:])) + 0.5) if len(v) >= 6 else np.nan
    hr = lambda x: ((x > L).sum() + 1) / (len(x) + 2)   # shrunk hit rate
    seas = hr(cur) if len(cur) >= 3 else np.nan
    return hr(l5), hr(l10), seas, med16


# ------------------------------------------------------------------ Part A
R = pd.DataFrame(pd.read_pickle(f"{DATA}/yards_validation.pkl"))
R = R[R.line.notna() & (R.actual != R.line)].copy()
R = R[((R.mk.isin(["recyd", "rec"])) & (R.mu_tgt >= 3)) |
      ((R.mk == "rushyd") & (((R.pos == "RB") & (R.mu_car >= 6)) | ((R.pos == "QB") & (R.mu_car >= 3)))) |
      (R.mk == "passyd")].copy()
R["grp"] = np.where(R.mk == "rushyd", "rushyd_" + R.pos.where(R.pos == "QB", "RB"), R.mk)


def p_over_q(q, L, mk, p_ge):
    if mk == "rec" and isinstance(p_ge, (list, np.ndarray)):
        k = int(np.floor(L)) + 1
        if k <= 0:
            return 1.0
        if 1 <= k <= 10:
            return float(p_ge[k - 1])
    return 1.0 - float(np.interp(L, q, Y.QS, left=0.0125, right=0.9875))


A = {}
rowsA = []
for r in R.itertuples():
    f_si = hit_feats(r.pid, r.season, r.week, r.mk, r.line)
    med16 = f_si[3]
    f_md = hit_feats(r.pid, r.season, r.week, r.mk, med16) if not np.isnan(med16) else (np.nan,) * 4
    rowsA.append(dict(season=r.season, grp=r.grp, y_si=float(r.actual > r.line), p_si=r.p_over_line,
                      h5_si=f_si[0], h10_si=f_si[1], hs_si=f_si[2],
                      L50=med16, y_md=(np.nan if np.isnan(med16) or r.actual == med16 else float(r.actual > med16)),
                      p_md=(p_over_q(np.asarray(r.q), med16, r.mk, r.p_ge) if not np.isnan(med16) else np.nan),
                      h5_md=f_md[0], h10_md=f_md[1], hs_md=f_md[2]))
D = pd.DataFrame(rowsA)
for grp in ["passyd", "rec", "recyd", "rushyd_RB", "rushyd_QB"]:
    A[grp] = {}
    for lt in ("si", "md"):
        for hk in ("h5", "h10", "hs"):
            x = D[(D.grp == grp) & D[f"y_{lt}"].notna() & D[f"p_{lt}"].notna() & D[f"{hk}_{lt}"].notna()]
            if len(x) < 400:
                continue
            y, p, h = x[f"y_{lt}"].values, x[f"p_{lt}"].values, x[f"{hk}_{lt}"].values
            base = np.empty(len(x))
            gains, coefs = [], []
            for tr, te in SPLITS:
                mtr, mte = x.season.isin(tr).values, x.season.isin(te).values
                base[mte] = y[mtr].mean()
                t0 = fit_logit(logit(p[mtr])[:, None], y[mtr])
                t1 = fit_logit(np.column_stack([logit(p[mtr]), logit(h[mtr])]), y[mtr])
                b0 = brier(pred_logit(t0, logit(p[mte])[:, None]), y[mte])
                b1 = brier(pred_logit(t1, np.column_stack([logit(p[mte]), logit(h[mte])])), y[mte])
                gains.append(round(1e4 * (b0 - b1), 1))
                coefs.append(round(float(t1[1]), 3))
            A[grp][f"{lt}_{hk}"] = dict(n=int(len(x)), brier_engine=round(brier(p, y), 4),
                                        brier_hit_rate=round(brier(h, y), 4), brier_base_rate=round(brier(base, y), 4),
                                        gain_adding_hit_rate_x1e4=gains, hit_rate_coef=coefs,
                                        passes=bool(min(gains) >= 0.5 and np.sign(coefs[0]) == np.sign(coefs[1])))

# ------------------------------------------------------------------ Part B (real lines)
B = {}
rp = ROOT / "research" / "data_cache" / "D2_real_lines_rows" / "rows.csv"
if rp.exists():
    E = pd.read_csv(rp)
    S_of = {"close26": 2026, "mid26": 2026, "fd25": 2025}
    feats = [hit_feats(r.player_id, S_of[r.sample], r.week, r.mk, r.line) for r in E.itertuples()]
    E["h5"], E["h10"], E["hs"] = [f[0] for f in feats], [f[1] for f in feats], [f[2] for f in feats]

    def boot_coef(df, col, n=500, seed=9):
        rng = np.random.default_rng(seed)
        gids = df.game_id.unique()
        idx = {gid: np.nonzero(df.game_id.values == gid)[0] for gid in gids}
        out = []
        for _ in range(n):
            ii = np.concatenate([idx[x] for x in rng.choice(gids, len(gids))])
            z = df.iloc[ii]
            out.append(fit_logit(np.column_stack([logit(z.m), logit(z[col])]), z.y.values)[1])
        return [round(float(np.percentile(out, 2.5)), 3), round(float(np.percentile(out, 97.5)), 3)]

    for smp, x0 in E.groupby("sample"):
        B[smp] = {}
        for hk in ("h5", "h10", "hs"):
            x = x0[x0[hk].notna()]
            if len(x) < 150:
                continue
            t = fit_logit(np.column_stack([logit(x.m), logit(x[hk])]), x.y.values)
            B[smp][hk] = dict(n=int(len(x)), brier_market=round(brier(x.m, x.y), 4), brier_hit_rate=round(brier(x[hk], x.y), 4),
                              coef_hit_rate_given_market=round(float(t[1]), 3), coef_ci95=boot_coef(x, hk),
                              mean_hit_rate=round(float(x[hk].mean()), 3), over_rate=round(float(x.y.mean()), 3))
OUT.write_text(json.dumps(dict(partA_validation=A, partB_real_lines=B), indent=1))
print(json.dumps(dict(partA_validation=A, partB_real_lines=B), indent=1))
