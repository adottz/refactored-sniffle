"""Walk-forward backtest of the NBA game model.  python -m pickcheck.nba.backtest"""
from __future__ import annotations

import numpy as np
import pandas as pd

from ..common import band_table, norm_cdf, path, save_cal
from .. import teams as T
from . import data as D
from . import game as G

FIRST = 2021


def game_table(tb, pbw):
    """One row per game (home perspective) with rest flags and missing-player value."""
    h = tb[tb.home == 1][["game_id", "date", "season", "season_type", "team", "opp", "pts", "opp_pts"]].rename(
        columns={"team": "home", "opp": "away", "pts": "home_pts", "opp_pts": "away_pts"})
    # neutral-site games are rare (Cup final, international); the schedule flag is used live
    h["neutral"] = 0
    last = {}
    allg = tb.sort_values("date")
    prev = allg.groupby("team").date.shift()
    allg = allg.assign(rest=(allg.date - prev).dt.days)
    rest = allg.set_index(["game_id", "team"]).rest
    h["b2b_h"] = (h.set_index(["game_id", "home"]).index.map(rest) == 1).astype(int)
    h["b2b_a"] = (h.set_index(["game_id", "away"]).index.map(rest) == 1).astype(int)
    v, n, names = G.missing_value(pbw)
    h["miss_h"] = h.set_index(["game_id", "home"]).index.map(v).fillna(0.0)
    h["miss_a"] = h.set_index(["game_id", "away"]).index.map(v).fillna(0.0)
    return h.reset_index(drop=True)


def build(refresh=False):
    fp = path("nba", "features.parquet")
    if fp.exists() and not refresh:
        return pd.read_parquet(fp)
    seasons = range(FIRST, D.season_label() + 1)
    tb = D.team_box(seasons)
    pb = D.player_box(seasons)
    pbw, _ = G.player_walk(pb)
    gt = game_table(tb, pbw)
    teams = sorted(set(tb.team))
    rows = []
    for (season, date), day in gt.groupby(["season", "date"], sort=True):
        R = G.ratings_asof(tb, date, season, teams)
        if R is None or season == FIRST:
            continue
        f = G.features(day, R)
        f["game_id"] = day.game_id.values
        rows.append(f)
    FF = pd.concat(rows)
    F = gt.merge(FF.drop(columns=[c for c in FF.columns if c in gt.columns and c != "game_id"]), on="game_id")
    F["margin"] = F.home_pts - F.away_pts
    F["tot"] = F.home_pts + F.away_pts
    # attach historical lines (backtest only)
    L = D.hist_lines()
    L["home"] = L.Home.map(lambda s: T.find("nba", s)); L["away"] = L.Away.map(lambda s: T.find("nba", s))
    F = F.merge(L[["date", "home", "away", "Spread", "OU", "ML_Home", "ML_Away"]], on=["date", "home", "away"], how="left")
    F.to_parquet(fp)
    return F


def _lin(x, cols, y):
    A = np.c_[x[cols].values, np.ones(len(x))]
    b, *_ = np.linalg.lstsq(A, x[y].values, rcond=None)
    return b, float((x[y].values - A @ b).std())


def main():
    F = build(refresh=True)
    F = F[F.season_type == 2]
    cur = D.season_label()
    rows = []
    for s in range(FIRST + 2, cur):
        tr = F[(F.season < s)]; te = F[F.season == s].copy()
        mm = G.fit_linear(tr, G.MARGIN_X, "margin"); mt = G.fit_linear(tr, G.TOTAL_X, "tot")
        te["mu_m"] = G.predict_linear(mm, te); te["mu_t"] = G.predict_linear(mt, te)
        te["sd_m"] = mm["sd"]; te["sd_t"] = mt["sd"]
        rows.append(te)
        print(s, "margin coef", dict(zip(mm["xs"], np.round(mm["coef"], 3))), "sd", round(mm["sd"], 2))
    B = pd.concat(rows)
    B.to_parquet(path("nba", "backtest_game.parquet"))
    has = B.Spread.notna() & B.OU.notna()
    lab = lambda y: f"{y - 1}-{str(y)[2:]}"
    out = dict(seasons=f"{lab(int(B.season.min()))} through {lab(int(B.season.max()))}")
    v = B[has]
    out["margin_mae_model"] = float((v.margin - v.mu_m).abs().mean()); out["margin_mae_market"] = float((v.margin - v.Spread).abs().mean())
    out["total_mae_model"] = float((v.tot - v.mu_t).abs().mean()); out["total_mae_market"] = float((v.tot - v.OU).abs().mean())
    out["n_lines"] = int(has.sum())
    # blend weights, fit on all line seasons; out-of-sample record: fit on the first line season(s), test on the rest
    bm, sm = _lin(v, ["mu_m", "Spread"], "margin"); bt, st = _lin(v, ["mu_t", "OU"], "tot")
    bm0, sm0 = _lin(B, ["mu_m"], "margin"); bt0, st0 = _lin(B, ["mu_t"], "tot")
    out["blend"] = dict(margin=bm.tolist(), sd_margin=sm, total=bt.tolist(), sd_total=st)
    out["model_only"] = dict(margin=bm0.tolist(), sd_margin=sm0, total=bt0.tolist(), sd_total=st0)
    test_from = 2025
    tr = v[v.season < test_from]; te = v[v.season >= test_from].copy()
    bm_, sm_ = _lin(tr, ["mu_m", "Spread"], "margin"); bt_, st_ = _lin(tr, ["mu_t", "OU"], "tot")
    te["bm"] = np.c_[te.mu_m, te.Spread, np.ones(len(te))] @ bm_
    te["bt"] = np.c_[te.mu_t, te.OU, np.ones(len(te))] @ bt_
    S = lambda a: pd.Series(np.asarray(a, float), index=te.index)
    pw = S(1 - norm_cdf((0 - te.bm) / sm_))
    ps = S(1 - norm_cdf((te.Spread - te.bm) / sm_))
    po = S(1 - norm_cdf((te.OU - te.bt) / st_))
    yw = (te.margin > 0).astype(float); ys = (te.margin > te.Spread).astype(float); yo = (te.tot > te.OU).astype(float)
    ks = te.margin != te.Spread; ko = te.tot != te.OU
    for mk, p, y, k in [("moneyline", pw, yw, te.margin != 0), ("spread", ps, ys, ks), ("total", po, yo, ko)]:
        pp = np.r_[p[k].values, 1 - p[k].values]; yy = np.r_[y[k].values, 1 - y[k].values]
        out[mk] = dict(test_seasons=f"{lab(test_from)} through {lab(int(te.season.max()))}", n_test=int(k.sum()), brier=float(np.mean((pp - yy) ** 2)),
                       brier_coin=float(np.mean((0.5 - yy) ** 2)), bands=band_table(pp, yy))
    m = v[v.margin != v.Spread]; gap = m.mu_m - m.Spread
    won = np.where(gap > 0, m.margin > m.Spread, m.margin < m.Spread)
    out["model_vs_line"] = dict(n_all=int(len(m)), hit_all=float(won.mean()), n_3plus=int((gap.abs() >= 3).sum()), hit_3plus=float(won[gap.abs() >= 3].mean()))
    mt = v[v.tot != v.OU]; gt = mt.mu_t - mt.OU
    wt = np.where(gt > 0, mt.tot > mt.OU, mt.tot < mt.OU)
    out["model_vs_total"] = dict(n_all=int(len(mt)), hit_all=float(wt.mean()), n_5plus=int((gt.abs() >= 5).sum()), hit_5plus=float(wt[gt.abs() >= 5].mean()))
    # model-only moneyline calibration (no line needed): every season
    pw0 = np.asarray(1 - norm_cdf((0 - B.mu_m) / B.sd_m), float); y0 = (B.margin > 0).astype(float).values
    out["moneyline_model_only"] = dict(n=int(len(B)), brier=float(np.mean((pw0 - y0) ** 2)),
                                       bands=band_table(np.r_[pw0, 1 - pw0], np.r_[y0, 1 - y0]))
    for k_, v_ in out.items():
        if isinstance(v_, dict):
            print(k_, {a: b for a, b in v_.items() if a != "bands"})
            for b in v_.get("bands", []):
                print("    ", b)
        else:
            print(k_, v_)
    save_cal("nba_game", out)


if __name__ == "__main__":
    main()
