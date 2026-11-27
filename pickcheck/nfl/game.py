"""NFL game model: spread, moneyline, total, team total.

Ratings (rebuilt before every game date from earlier games only):
  For each stat (EPA/play, points/game, plays/game, dropback EPA, rush EPA) a weighted ridge regression
      stat(offense o vs defense d) = mu + off[o] + def[d] + hfa * home
  over the last ~1.5 seasons. Weight = decay^(weeks ago) x carry^(seasons ago); ridge pulls every team toward average.
  So a team's offense number is already adjusted for the defenses it faced, and vice versa.
QB: each passer's EPA per dropback (decayed, shrunk toward a below-average prior). The game's starting QB is compared
  with the mix of QBs behind the team's ratings; the regression decides how much that difference is worth.
Projection: margin and total are linear regressions on those features, fit only on seasons before the one predicted.
Distribution: normal around the projection, reweighted by how often NFL games actually land on each number (3, 7, 10...).
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from ..common import norm_cdf

RELOC = {"OAK": "LV", "SD": "LAC", "STL": "LA"}
P = dict(decay=0.93, carry=0.45, lam=6.0, qb_k=180.0, qb_prior=-0.06, window_seasons=2)
METRICS = {  # metric column -> weight column
    "epa_pp": "wplays", "pts": None, "plays": None, "pass_pp": "db", "rush_pp": "rushes", "sr": "plays"}


def fix_teams(df, cols):
    for c in cols:
        if c in df:
            df[c] = df[c].replace(RELOC)
    return df


def _weights(tg, date, season, P=P):
    days = (date - tg.date).dt.days.values
    w = P["decay"] ** (days / 7.0) * P["carry"] ** (season - tg.season.values)
    return w


def ratings_asof(tg, date, season, teams, P=P):
    """Opponent-adjusted ratings from team-games before `date`. Returns DataFrame indexed by team."""
    h = tg[(tg.date < date) & (tg.season >= season - P["window_seasons"] + 1)]
    if len(h) == 0:
        return None
    w0 = _weights(h, date, season, P)
    idx = {t: i for i, t in enumerate(teams)}
    n = len(teams)
    o = h.posteam.map(idx).values; dd = h.defteam.map(idx).values
    ok = ~(pd.isna(o) | pd.isna(dd))
    h = h[ok]; w0 = w0[ok]; o = o[ok].astype(int); dd = dd[ok].astype(int)
    m = len(h)
    X = np.zeros((m, 2 * n + 2))
    X[np.arange(m), o] = 1.0
    X[np.arange(m), n + dd] = 1.0
    X[:, 2 * n] = h.home.values
    X[:, 2 * n + 1] = 1.0
    out = pd.DataFrame(index=teams)
    pen = np.r_[np.ones(2 * n), 0.0, 0.0]
    for met, wc in METRICS.items():
        y = h[met].values.astype(float)
        w = w0 * (h[wc].values / h[wc].mean() if wc else 1.0)
        good = np.isfinite(y)
        Xw = X[good] * w[good, None]
        A = X[good].T @ Xw + np.diag(pen * P["lam"] * (1.0 if wc is None else 1.0))
        b = Xw.T @ y[good]
        beta = np.linalg.solve(A, b)
        out["off_" + met] = beta[:n]
        out["def_" + met] = beta[n:2 * n]
        out.attrs["mu_" + met] = beta[2 * n + 1]
        out.attrs["hfa_" + met] = beta[2 * n]
    # games played this season, for the report
    cur = h[h.season == season]
    out["gp"] = cur.groupby("posteam").game_id.nunique().reindex(teams).fillna(0).astype(int)
    return out


def qb_ratings_asof(qb, date, season, P=P):
    h = qb[(qb.date < date) & (qb.season >= season - 2)]
    w = P["decay"] ** ((date - h.date).dt.days.values / 7.0) * P["carry"] ** (season - h.season.values)
    h = h.assign(wdb=h.db * w, wepa=h.epa * w)
    lg = h.epa.sum() / max(h.db.sum(), 1)
    s = h.groupby("passer_id").agg(wdb=("wdb", "sum"), wepa=("wepa", "sum"), db=("db", "sum"), name=("name", "last"))
    prior = lg + P["qb_prior"]
    s["rating"] = (s.wepa + P["qb_k"] * prior) / (s.wdb + P["qb_k"])
    # mix of QBs behind each team's recent passing numbers
    hh = h.merge(s[["rating"]], left_on="passer_id", right_index=True)
    mix = hh.groupby("posteam").apply(lambda x: np.average(x.rating, weights=x.wdb) if x.wdb.sum() > 0 else prior, include_groups=False)
    return s, mix, prior, lg


def features_for(g_rows, R, qbs, mix, prior):
    """Model features for schedule rows (home perspective)."""
    f = pd.DataFrame(index=g_rows.index)
    H, A = g_rows.home_team, g_rows.away_team
    for met in METRICS:
        oh = R["off_" + met].reindex(H).values; da = R["def_" + met].reindex(A).values
        oa = R["off_" + met].reindex(A).values; dh = R["def_" + met].reindex(H).values
        f["d_" + met] = (oh + da) - (oa + dh)
        f["s_" + met] = (oh + da) + (oa + dh)
    rating = qbs.rating if qbs is not None else pd.Series(dtype=float)
    qh = g_rows.home_qb_id.map(rating).fillna(prior).values
    qa = g_rows.away_qb_id.map(rating).fillna(prior).values
    mh = H.map(mix).fillna(prior).values; ma = A.map(mix).fillna(prior).values
    f["qb_h"] = qh - mh; f["qb_a"] = qa - ma
    f["d_qb"] = f.qb_h - f.qb_a
    f["s_qb"] = f.qb_h + f.qb_a
    f["hfa"] = (g_rows.location != "Neutral").astype(float).values
    f["rest"] = (g_rows.home_rest.clip(4, 14) - g_rows.away_rest.clip(4, 14)).fillna(0).values
    roof = g_rows.roof.fillna("outdoors")
    f["indoor"] = roof.isin(["dome", "closed"]).astype(float).values
    return f


MARGIN_X = ["d_epa_pp", "d_pts", "d_pass_pp", "d_rush_pp", "d_qb", "hfa", "rest"]
TOTAL_X = ["s_pts", "s_epa_pp", "s_plays", "s_qb", "indoor"]


def walk(tg, qb, g, first_season, last_season, P=P, upto=None):
    """Features for every game from first_season..last_season (regular + post), each from earlier data only."""
    teams = sorted(set(tg.posteam) | set(tg.defteam))
    rows = []
    gg = g[(g.season >= first_season) & (g.season <= last_season)].copy()
    if upto is not None:
        gg = gg[gg.date <= upto]
    for (season, date), day in gg.groupby(["season", "date"], sort=True):
        R = ratings_asof(tg, date, season, teams, P)
        if R is None:
            continue
        qbs, mix, prior, _ = qb_ratings_asof(qb, date, season, P)
        f = features_for(day, R, qbs, mix, prior)
        f["game_id"] = day.game_id.values
        rows.append(f)
    F = pd.concat(rows)
    return gg.merge(F, on="game_id")


def fit_linear(F, xs, y):
    A = np.c_[F[xs].values, np.ones(len(F))]
    b, *_ = np.linalg.lstsq(A, F[y].values, rcond=None)
    resid = F[y].values - A @ b
    return dict(coef=b.tolist(), xs=xs, sd=float(resid.std()))


def predict_linear(m, F):
    return np.c_[F[m["xs"]].values, np.ones(len(F))] @ np.array(m["coef"])


# ---------------------------------------------------------------- score distributions with key numbers
def key_weights(values, lo, hi, bw=2.5):
    """How much more (or less) often each integer happens than a smooth curve would say."""
    ks = np.arange(lo, hi + 1)
    cnt = pd.Series(values).round().value_counts().reindex(ks).fillna(0).values.astype(float)
    emp = (cnt + 0.5) / (cnt.sum() + 0.5 * len(ks))
    kern = np.exp(-0.5 * ((ks[:, None] - ks[None, :]) / bw) ** 2)
    smooth = kern @ emp / kern.sum(1)
    return dict(zip(ks.tolist(), (emp / smooth).tolist()))


def margin_dist(mu, sd, kw, lo=-60, hi=60):
    ks = np.arange(lo, hi + 1)
    w = np.array([kw.get(int(k), 1.0) for k in ks])
    p = (norm_cdf((ks + 0.5 - mu) / sd) - norm_cdf((ks - 0.5 - mu) / sd)) * w
    return ks, p / p.sum()


def total_dist(mu, sd, kw, lo=0, hi=110):
    ks = np.arange(lo, hi + 1)
    w = np.array([kw.get(int(k), 1.0) for k in ks])
    p = (norm_cdf((ks + 0.5 - mu) / sd) - norm_cdf((ks - 0.5 - mu) / sd)) * w
    return ks, p / p.sum()


def cover_probs(ks, p, line, home_side: bool):
    """P(win), P(push), P(lose) for a spread bet on home (home_side) or away at `line` (e.g. -3)."""
    m = ks if home_side else -ks          # the bet side's margin
    v = m + line
    return float(p[v > 0].sum()), float(p[v == 0].sum()), float(p[v < 0].sum())
