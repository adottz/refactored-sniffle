"""Walk-forward backtest + calibration for the NFL game model.
python -m pickcheck.nfl.backtest   (rebuilds features, tests 2018-2025 season by season, saves calibration/nfl_game.json)
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from ..common import band_table, path, platt_apply, platt_fit, save_cal
from . import data as D
from . import game as G


def build(first=2015, last=None, P=G.P, refresh=False):
    last = last or D.current_season()
    fp = path("nfl", f"features_{first}_{last}.parquet")
    if fp.exists() and not refresh:
        F = pd.read_parquet(fp)
        return F
    g = G.fix_teams(D.games(), ["home_team", "away_team"])
    g = g[g.game_type.isin(["REG", "WC", "DIV", "CON", "SB"])]
    d = G.fix_teams(D.pbp(range(D.FIRST, last + 1)), ["posteam", "defteam", "home_team", "away_team"])
    tg = D.team_games(d, g)
    qb = D.qb_dropbacks(d, g)
    F = G.walk(tg, qb, g, first, last, P)
    F["margin"] = F.home_score - F.away_score
    F["tot"] = F.home_score + F.away_score
    F.to_parquet(fp)
    return F


def season_models(F, s):
    tr = F[(F.season < s) & F.margin.notna()]
    return G.fit_linear(tr, G.MARGIN_X, "margin"), G.fit_linear(tr, G.TOTAL_X, "tot")


def evaluate(F, seasons):
    g_all = D.games()
    played = g_all[g_all.home_score.notna()]
    kw_m = G.key_weights((played.home_score - played.away_score).values, -60, 60)
    kw_t = G.key_weights((played.home_score + played.away_score).values, 0, 110)
    rows = []
    for s in seasons:
        mm, mt = season_models(F, s)
        te = F[(F.season == s) & F.margin.notna()].copy()
        te["mu_m"] = G.predict_linear(mm, te); te["mu_t"] = G.predict_linear(mt, te)
        for r in te.itertuples():
            ks, p = G.margin_dist(r.mu_m, mm["sd"], kw_m)
            tk, tp = G.total_dist(r.mu_t, mt["sd"], kw_t)
            rec = dict(season=s, week=r.week, game_id=r.game_id, game_type=r.game_type, mu_m=r.mu_m, mu_t=r.mu_t,
                       margin=r.margin, tot=r.tot, spread_line=r.spread_line, total_line=r.total_line,
                       p_home_win=float(p[ks > 0].sum() + 0.5 * p[ks == 0].sum()))
            if not np.isnan(r.spread_line):
                # nflverse spread_line is the home margin the market expects (home favored by spread_line)
                w, pu, l = G.cover_probs(ks, p, -r.spread_line, True)
                rec.update(p_home_cover=w / max(w + l, 1e-9), push_cover=pu)
            if not np.isnan(r.total_line):
                over = float(tp[tk > r.total_line].sum()); under = float(tp[tk < r.total_line].sum())
                rec.update(p_over=over / max(over + under, 1e-9))
            rows.append(rec)
    return pd.DataFrame(rows), dict(kw_m=kw_m, kw_t=kw_t)


def summarize(B):
    out = {}
    v = B[B.spread_line.notna()]
    out["margin_mae_model"] = float((v.margin - v.mu_m).abs().mean())
    out["margin_mae_market"] = float((v.margin - v.spread_line).abs().mean())
    out["total_mae_model"] = float((v.tot - v.mu_t).abs().mean())
    out["total_mae_market"] = float((v.tot - v.total_line).abs().mean())
    y = (B.margin > 0).astype(float); m = B.margin != 0
    out["ml_brier"] = float(((B.p_home_win[m] - y[m]) ** 2).mean())
    return out


def _lin(x, cols, y):
    A = np.c_[x[cols].values, np.ones(len(x))]
    b, *_ = np.linalg.lstsq(A, x[y].values, rcond=None)
    return b, float((x[y].values - A @ b).std())


def _pred(b, x, cols):
    return np.c_[x[cols].values, np.ones(len(x))] @ b


def calibrate(B, kw, test_from):
    """Final predictor = linear blend of the model and the book's line (when one exists), weights fit on past seasons.
    Tested out of sample: fit on seasons before test_from, scored on test_from and later. Both sides of every game count."""
    B = B[B.margin.notna()].copy()
    B["home_pts"] = (B.tot + B.margin) / 2
    has = B.spread_line.notna() & B.total_line.notna()
    res = {}
    # weights (final fit on every backtest season)
    bm, sm = _lin(B[has], ["mu_m", "spread_line"], "margin")
    bt, st = _lin(B[has], ["mu_t", "total_line"], "tot")
    bm0, sm0 = _lin(B, ["mu_m"], "margin")
    bt0, st0 = _lin(B, ["mu_t"], "tot")
    res["blend"] = dict(margin=bm.tolist(), sd_margin=sm, total=bt.tolist(), sd_total=st)
    res["model_only"] = dict(margin=bm0.tolist(), sd_margin=sm0, total=bt0.tolist(), sd_total=st0)
    # team-points spread around (total +/- margin) / 2
    tp = (_pred(bt, B[has], ["mu_t", "total_line"]) + _pred(bm, B[has], ["mu_m", "spread_line"])) / 2
    res["blend"]["sd_team"] = float((B[has].home_pts.values - tp).std())
    # ---- out-of-sample record
    tr = B[has & (B.season < test_from)]; te = B[has & (B.season >= test_from)].copy()
    bm_, sm_ = _lin(tr, ["mu_m", "spread_line"], "margin")
    bt_, st_ = _lin(tr, ["mu_t", "total_line"], "tot")
    te["bm"] = _pred(bm_, te, ["mu_m", "spread_line"]); te["bt"] = _pred(bt_, te, ["mu_t", "total_line"])
    pw, ps, po = [], [], []
    for r in te.itertuples():
        ks, p = G.margin_dist(r.bm, sm_, kw["kw_m"])
        pw.append(float(p[ks > 0].sum() / max(p[ks != 0].sum(), 1e-9)))
        w, _, l = G.cover_probs(ks, p, -r.spread_line, True); ps.append(w / max(w + l, 1e-9))
        tk, tq = G.total_dist(r.bt, st_, kw["kw_t"])
        o = float(tq[tk > r.total_line].sum()); u = float(tq[tk < r.total_line].sum()); po.append(o / max(o + u, 1e-9))
    te["pw"], te["ps"], te["po"] = pw, ps, po
    seasons = f"{test_from}-{int(te.season.max())}"
    for mk, col, y, keep in [("moneyline", "pw", (te.margin > 0), te.margin != 0),
                             ("spread", "ps", (te.margin > te.spread_line), te.margin != te.spread_line),
                             ("total", "po", (te.tot > te.total_line), te.tot != te.total_line)]:
        x = te[keep]; yy = y[keep].astype(float).values
        p = np.r_[x[col].values, 1 - x[col].values]; yv = np.r_[yy, 1 - yy]
        res[mk] = dict(test_seasons=seasons, n_test=int(len(x)), brier=float(np.mean((p - yv) ** 2)),
                       brier_coin=float(np.mean((0.5 - yv) ** 2)), bands=band_table(p, yv))
    # model alone vs the closing number when it disagrees by 3+ points
    m = B[has & (B.margin != B.spread_line)]
    gap = m.mu_m - m.spread_line
    pick_home = gap > 0
    won = np.where(pick_home, m.margin > m.spread_line, m.margin < m.spread_line)
    big = gap.abs() >= 3
    res["model_vs_line"] = dict(n_all=int(len(m)), hit_all=float(won.mean()), n_3plus=int(big.sum()), hit_3plus=float(won[big].mean()),
                                seasons=f"{int(m.season.min())}-{int(m.season.max())}")
    gt = m.mu_t - m.total_line
    mt = m[m.tot != m.total_line]; gt = mt.mu_t - mt.total_line
    wt = np.where(gt > 0, mt.tot > mt.total_line, mt.tot < mt.total_line)
    res["model_vs_total"] = dict(n_all=int(len(mt)), hit_all=float(wt.mean()), n_3plus=int((gt.abs() >= 3).sum()), hit_3plus=float(wt[gt.abs() >= 3].mean()))
    return res


def main():
    F = build()
    B, kw = evaluate(F, range(2018, D.current_season() + 1))
    B.to_parquet(path("nfl", "backtest_game.parquet"))
    done = B[B.season < D.current_season()]
    summ = summarize(done[done.game_type == "REG"])
    cal = calibrate(done[done.game_type == "REG"], kw, 2022)
    print(summ)
    for mk, r in cal.items():
        print(mk, {k: v for k, v in r.items() if k != "bands"})
        for b in r.get("bands", []):
            print("   ", b)
    save_cal("nfl_game", dict(summary=summ, cal=cal, kw_m=kw["kw_m"], kw_t=kw["kw_t"]))


if __name__ == "__main__":
    main()
