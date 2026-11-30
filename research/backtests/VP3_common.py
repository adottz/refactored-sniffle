"""Independent audit helpers for the Phase 3 QB candidates (f_qbq, f_qbvol). Research only; writes nothing under data/ or
calibration/. The committed P3_* scripts are not modified: their feature logic is re-implemented here with the shrinkage
constants as parameters, and each re-implementation is checked to reproduce data/nfl/p3_qbq.pkl / p3_qbvol.pkl exactly at the
committed settings (VP3_reproduce.py).

Fast harness: same Brier at the stand-in line as research/nfl_tests2.p_over / P3_joint.brier, vectorized over rows
(np.interp's own rule: j = last index with q*s <= L, left 0 / right 1, exact match at the top quantile -> 0.975)."""
import os
import sys

import numpy as np
import pandas as pd
from scipy.optimize import minimize

DN = "data/nfl"
QS = np.array([0.025, 0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50, 0.55, 0.60, 0.65, 0.70, 0.75, 0.80, 0.85, 0.90, 0.95, 0.975])
SCRATCH = os.environ.get("VP3_SCRATCH", "/tmp/vp3")
LIVE = {"passyd": ["f_blitz", "f_pa", "f_qbchg", "f_nohuddle_pre"], "recyd": ["f_snap", "f_vac"], "rec": ["f_snap", "f_vac"]}
NEW = {"passyd": ["f_qbq"], "recyd": ["f_qbq", "f_qbvol"], "rec": ["f_qbvol"]}
KEY = ["pid", "season", "week", "mk"]


# ------------------------------------------------------------------ base frame (P3_joint's R before the P3 merges)
def base_frame():
    """R1 from research/nfl_tests.py (features_only) + f_bye, only the columns the joint test needs. Cached in SCRATCH."""
    os.makedirs(SCRATCH, exist_ok=True)
    fp = f"{SCRATCH}/vp3_base.pkl"
    if os.path.exists(fp):
        return pd.read_pickle(fp)
    import runpy
    sys.path.insert(0, ".")
    ns = runpy.run_path("research/nfl_tests.py", run_name="features_only")
    R1 = ns["R"]
    R2 = pd.read_pickle(f"{DN}/research2_features.pkl")
    R = R1.merge(R2[KEY + ["f_bye"]].drop_duplicates(KEY), on=KEY, how="left")
    cols = sorted(set(c for v in LIVE.values() for c in v))
    R = R[KEY + ["team", "q", "line", "actual", "f_bye"] + cols].copy()
    R.to_pickle(fp)
    return R


# ------------------------------------------------------------------ starters
def sched_starters():
    """(season, week, team) -> listed starter id from games.csv (REG), as P3_qb_quality.starters()."""
    G = pd.read_csv(f"{DN}/games.csv", usecols=["season", "week", "game_type", "home_team", "away_team", "home_qb_id", "away_qb_id"])
    G = G[G.game_type == "REG"]
    st = {}
    for g in G.itertuples():
        st[(g.season, g.week, g.home_team)] = g.home_qb_id
        st[(g.season, g.week, g.away_team)] = g.away_qb_id
    return st


def pbp_first_starters(years=range(2021, 2026)):
    """(season, week, team) -> passer on the team's first dropback of the game (REG). Used only as a robustness variant
    (it fixes games.csv rows that list a QB who never played); for the current game it stands in for the announced starter."""
    st = {}
    for y in years:
        d = pd.read_parquet(f"{DN}/pbp_{y}.parquet", columns=["season", "week", "season_type", "posteam", "play_id", "qb_dropback", "passer_id"])
        d = d[(d.season_type == "REG") & (d.qb_dropback == 1) & d.passer_id.notna()].sort_values(["season", "week", "posteam", "play_id"])
        f = d.groupby(["season", "week", "posteam"]).passer_id.first()
        for (s, w, t), q in f.items():
            st[(int(s), int(w), t)] = q
    return st


# ------------------------------------------------------------------ f_qbq (P3_qb_quality logic, parameterized)
def qb_quality(PRIOR=-0.10, K=150.0, PAST=0.6, seasons=range(2021, 2026)):
    rows = []
    for y in range(2019, 2026):
        d = pd.read_parquet(f"{DN}/pbp_{y}.parquet", columns=["season", "week", "season_type", "qb_dropback", "passer_id", "qb_epa"])
        d = d[(d.qb_dropback == 1) & d.passer_id.notna() & d.qb_epa.notna() & d.season_type.isin(["REG", "POST"])]
        rows.append(d.groupby(["passer_id", "season", "week"]).agg(epa=("qb_epa", "sum"), n=("qb_epa", "size")).reset_index())
    W = pd.concat(rows, ignore_index=True)
    W.loc[W.week > 18, "week"] = 19
    out = {}
    by = {k: v.sort_values(["season", "week"]) for k, v in W.groupby("passer_id")}
    for s in seasons:
        for qb, v in by.items():
            prev = v[v.season < s]
            if prev.empty and (v.season == s).sum() == 0:
                continue
            base_e = sum(prev[prev.season == s - k].epa.sum() * PAST ** k for k in (1, 2))
            base_n = sum(prev[prev.season == s - k].n.sum() * PAST ** k for k in (1, 2))
            cur = v[v.season == s]
            ce = cn = 0.0
            weeks = dict(zip(cur.week, zip(cur.epa, cur.n)))
            for wk in range(1, 19):
                out[(qb, s, wk)] = (base_e + ce + PRIOR * K) / (base_n + cn + K)
                if wk in weeks:
                    ce += weeks[wk][0]; cn += weeks[wk][1]
    return out


def qbq_table(PRIOR=-0.10, K=150.0, DECAY=0.92, ST=None, Q=None):
    """(season, week, team) -> f_qbq = exp(Q(now) - decay-weighted Q(earlier starters this season)), as P3_qb_quality.main()."""
    ST = ST if ST is not None else sched_starters()
    Q = Q if Q is not None else qb_quality(PRIOR, K)
    tweeks = {}
    for (s, w, t) in ST:
        tweeks.setdefault((s, t), []).append(w)
    rows = []
    for (s, w, t), now in ST.items():
        if s < 2022 or s > 2025:
            continue
        prev = sorted(x for x in tweeks.get((s, t), []) if x < w)
        if now is None or not prev:
            continue
        qn = Q.get((now, s, w), PRIOR)
        ws = np.array([DECAY ** (len(prev) - 1 - i) for i in range(len(prev))])
        qp = np.array([Q.get((ST.get((s, x, t)), s, w), PRIOR) for x in prev])
        rows.append((s, w, t, float(np.exp(float(qn - (ws * qp).sum() / ws.sum())))))
    return pd.DataFrame(rows, columns=["season", "week", "team", "f_qbq"])


# ------------------------------------------------------------------ f_qbvol (P3_qb_volume logic, parameterized)
def team_attempts():
    W = pd.concat([pd.read_parquet(f"{DN}/stats_player_week_{y}.parquet", columns=["season", "week", "season_type", "team", "attempts"]) for y in range(2021, 2026)])
    W = W[W.season_type == "REG"]
    return W.groupby(["season", "week", "team"]).attempts.sum().rename("att").reset_index()


def qbvol_table(K=2.0, ST=None, TA=None):
    ST = ST if ST is not None else sched_starters()
    TA = TA if TA is not None else team_attempts()
    st = pd.DataFrame([(s, w, t, q) for (s, w, t), q in ST.items()], columns=["season", "week", "team", "qb"])
    T = TA.merge(st, on=["season", "week", "team"], how="inner").sort_values(["season", "team", "week"])
    by = {k: v for k, v in T.groupby(["season", "team"])}
    rows = []
    for (s, w, t), q in ST.items():
        if s < 2022 or s > 2025:
            continue
        v = by.get((s, t))
        if v is None:
            continue
        prev = v[v.week < w]
        if len(prev) < 2:
            continue
        a_all = prev.att.mean(); mine = prev[prev.qb == q]; n = len(mine)
        val = 1.0 if (n == 0 or n == len(prev)) else ((n * mine.att.mean() + K * a_all) / (n + K)) / a_all
        rows.append((s, w, t, float(val)))
    return pd.DataFrame(rows, columns=["season", "week", "team", "f_qbvol"])


def attach(R, qbq=None, qbvol=None):
    """Merge team-week factors onto the base frame and fill missing with 1.0 (as P3_joint)."""
    R = R.copy()
    for tab, c in ((qbq, "f_qbq"), (qbvol, "f_qbvol")):
        if tab is None:
            continue
        R = R.drop(columns=[c], errors="ignore").merge(tab, on=["season", "week", "team"], how="left")
        R[c] = R[c].fillna(1.0)
    return R


# ------------------------------------------------------------------ fast Brier / joint drop-one
class Market:
    def __init__(self, x):
        self.x = x.reset_index(drop=True)
        self.Qm = np.vstack([np.asarray(q, dtype=float) for q in self.x.q])
        self.L = self.x.line.values.astype(float)
        self.y = (self.x.actual > self.x.line).values.astype(float)
        self.season = self.x.season.values

    def p(self, s):
        X = self.Qm * s[:, None]
        L = self.L
        cnt = (X <= L[:, None]).sum(1)
        j = cnt - 1
        n = X.shape[1]
        jj = np.clip(j, 0, n - 2)
        x0 = X[np.arange(len(L)), jj]; x1 = X[np.arange(len(L)), jj + 1]
        f0 = QS[jj]; f1 = QS[jj + 1]
        with np.errstate(divide="ignore", invalid="ignore"):
            cdf = f0 + (L - x0) * (f1 - f0) / (x1 - x0)
        cdf = np.where(j < 0, 0.0, cdf)
        top = j >= n - 1
        cdf = np.where(top, np.where(L == X[:, -1], QS[-1], 1.0), cdf)
        return 1 - cdf

    def scale(self, idx, cols, b, F=None):
        s = np.ones(len(idx))
        for c, bb in zip(cols, b):
            v = (F[c] if F is not None and c in F else self.x[c].values)[idx]
            s = s * np.where(np.isfinite(v) & (v > 0), v, 1.0) ** bb
        return s

    def brier_rows(self, idx, cols, b, F=None):
        Qs, Ls = self.Qm, self.L
        s = self.scale(idx, cols, b, F)
        X = Qs[idx] * s[:, None]; L = Ls[idx]
        cnt = (X <= L[:, None]).sum(1); j = cnt - 1; n = X.shape[1]
        jj = np.clip(j, 0, n - 2); r = np.arange(len(L))
        x0 = X[r, jj]; x1 = X[r, jj + 1]
        with np.errstate(divide="ignore", invalid="ignore"):
            cdf = QS[jj] + (L - x0) * (QS[jj + 1] - QS[jj]) / (x1 - x0)
        cdf = np.where(j < 0, 0.0, cdf)
        cdf = np.where(j >= n - 1, np.where(L == X[:, -1], QS[-1], 1.0), cdf)
        return ((1 - cdf) - self.y[idx]) ** 2

    def brier(self, idx, cols, b, F=None):
        return float(np.mean(self.brier_rows(idx, cols, b, F)))

    def fit(self, idx, cols, F=None, x0=None, method="Nelder-Mead"):
        if not cols:
            return np.zeros(0)
        x0 = np.full(len(cols), 0.1) if x0 is None else np.asarray(x0, float)
        opts = dict(maxiter=4000, xatol=1e-3, fatol=1e-9) if method == "Nelder-Mead" else dict(maxiter=4000, xtol=1e-4, ftol=1e-10)
        return minimize(lambda b: self.brier(idx, cols, b, F), x0, method=method, options=opts).x


SPLITS = (((2022, 2023), (2024, 2025)), ((2024, 2025), (2022, 2023)))


def joint(M, mk, F=None, new=None, method="Nelder-Mead", splits=SPLITS, per_season=False):
    """P3_joint's drop-one for market mk: each candidate's gain (x1e4) = Brier(test, without it) - Brier(test, with all)."""
    new = NEW[mk] if new is None else new
    cols = LIVE[mk] + new
    rep = {}
    for tr_s, te_s in splits:
        tr = np.where(np.isin(M.season, tr_s))[0]; te = np.where(np.isin(M.season, te_s))[0]
        b = M.fit(tr, cols, F, method=method)
        full_rows = M.brier_rows(te, cols, b, F)
        base_b = M.fit(tr, LIVE[mk], F, method=method)
        live_rows = M.brier_rows(te, LIVE[mk], base_b, F)
        drop, dsea, drows = {}, {}, {}
        for c in new:
            rest = [k for k in cols if k != c]
            br = M.fit(tr, rest, F, method=method)
            rr = M.brier_rows(te, rest, br, F)
            drop[c] = round(1e4 * (rr.mean() - full_rows.mean()), 2)
            drows[c] = rr - full_rows
            if per_season:
                dsea[c] = {int(s): round(1e4 * float((rr - full_rows)[M.season[te] == s].mean()), 2) for s in te_s}
        key = f"test{te_s[0]}-{te_s[-1]}"
        rep[key] = dict(coefs=dict(zip(cols, np.round(b, 3).tolist())), gain_vs_live=round(1e4 * (live_rows.mean() - full_rows.mean()), 2), drop_one=drop, n=len(te))
        if per_season:
            rep[key]["drop_one_by_season"] = dsea
        rep[key]["_te"] = te; rep[key]["_drows"] = drows
    return rep


def strip(rep):
    return {k: {kk: vv for kk, vv in v.items() if not kk.startswith("_")} for k, v in rep.items()}


def passes(rep, c, thr=1.0):
    return all(r["drop_one"][c] >= thr for r in rep.values())
