"""MLB game model: moneyline, run line, total, team total.

Team strength: weighted Poisson ratings on runs (same engine as soccer: offense, defense, home field; recent games weighted
most, ridge toward average), refit weekly from earlier games only.
Starting pitcher: FIP from this season to date plus last season at a discount, shrunk toward league average
(13 HR + 3 (BB + HBP) - 2 K per inning). A starter worse than average raises the other team's expected runs; how much is
fit on past seasons. Runs per team are negative binomial (MLB scoring is lumpier than Poisson); tied games go to extra
innings, split by team strength.
python -m pickcheck.mlb.game   -> walk-forward backtest on 2024-2026, saves calibration/mlb_game.json
"""
from __future__ import annotations

import numpy as np
import pandas as pd
from scipy.optimize import minimize
from scipy.special import gammaln
from scipy.stats import nbinom

from ..common import band_table, platt_apply, platt_fit, save_cal
from ..soccer import model as SM
from . import data as D

P = dict(xi=0.006, lam=8.0, carry_sp=0.5, k_ip=50.0, seasons_back=1)


def _fip(df):
    ip = df.outs / 3.0
    return (13 * df.hr + 3 * (df.bb + df.hbp) - 2 * df.k), ip


def sp_table(season, upto):
    """Shrunk FIP per pitcher from (last season x carry) + this season before `upto`."""
    start = f"{season}-03-01"
    prev = D.pitching_range(f"{season - 1}-03-01", f"{season - 1}-11-30", season - 1)
    cur = D.pitching_range(start, (pd.Timestamp(upto) - pd.Timedelta(days=1)).strftime("%Y-%m-%d"), season) if pd.Timestamp(upto) > pd.Timestamp(start) + pd.Timedelta(days=1) else prev.iloc[0:0]
    num_p, ip_p = _fip(prev); num_c, ip_c = _fip(cur)
    a = pd.DataFrame(dict(pid=prev.pid, num=num_p * P["carry_sp"], ip=ip_p * P["carry_sp"], k=prev.k * P["carry_sp"], bf=prev.bf * P["carry_sp"], gs=prev.gs * P["carry_sp"]))
    b = pd.DataFrame(dict(pid=cur.pid, num=num_c, ip=ip_c, k=cur.k, bf=cur.bf, gs=cur.gs))
    t = pd.concat([a, b]).groupby("pid").sum()
    allp = pd.concat([prev, cur])
    n_all, ip_all = _fip(allp)
    lg_raw = n_all.sum() / max(ip_all.sum(), 1)
    t["fip_raw"] = t.num / t.ip.clip(lower=0.1)
    t["fip"] = (t.num + P["k_ip"] * lg_raw) / (t.ip + P["k_ip"])      # still without the FIP constant: only differences matter
    t["d_fip"] = t.fip - lg_raw
    t["k_pct"] = t.k / t.bf.clip(lower=1)
    t["ip_per_gs"] = np.where(t.gs > 0, t.ip / t.gs.clip(lower=1), np.nan)
    return t, lg_raw


def nb_pmf(k, mu, r):
    p = r / (r + mu)
    return nbinom.pmf(k, r, p)


def score_matrix(lh, la, r, maxr=26):
    i = np.arange(maxr)
    return np.outer(nb_pmf(i, lh, r), nb_pmf(i, la, r))


def probs(lh, la, r):
    M = score_matrix(lh, la, r)
    i, j = np.indices(M.shape)
    tie = float(np.trace(M))
    share = lh / (lh + la)
    xh = float(np.clip(0.5 + 0.9 * (share - 0.5) + 0.02, 0.05, 0.95))
    return M, float(M[i > j].sum()) + tie * xh, tie, xh


def weekly_features(sched, season, P=P):
    """Pre-game team rates and starter features for every final game of a season (weekly refits)."""
    hist = pd.concat([D.schedule(season - 1), D.schedule(season)])
    hist = hist[hist.hs.notna() & hist.detailed.isin(["Final", "Game Over", "Completed Early"])].rename(columns={"as_": "as"})
    g = sched[sched.hs.notna() & sched.detailed.isin(["Final", "Game Over", "Completed Early"])].copy()
    g["wk"] = g.date.dt.to_period("W")
    rows = []
    for wk, grp in g.groupby("wk"):
        d0 = grp.date.min()
        tr = hist[(hist.date < d0) & (hist.date >= d0 - pd.Timedelta(days=550))]
        if len(tr) < 300:
            continue
        fit = SM.fit_poisson(tr.rename(columns={"hs": "H", "as": "A"}), "H", "A", d0, dict(SM.P, xi=P["xi"], lam=P["lam"]))
        spt, lg = sp_table(season, d0)
        for r in grp.itertuples():
            lh = np.exp(fit["mu"] + fit["home"] + fit["att"].get(r.home, 0) + fit["dfn"].get(r.away, 0))
            la = np.exp(fit["mu"] + fit["att"].get(r.away, 0) + fit["dfn"].get(r.home, 0))
            dh = spt.d_fip.get(r.hp, np.nan); da = spt.d_fip.get(r.ap, np.nan)
            rows.append(dict(gamePk=r.gamePk, date=r.date, season=season, home=r.home, away=r.away, lh0=lh, la0=la,
                             d_fip_h=0.0 if pd.isna(dh) else dh, d_fip_a=0.0 if pd.isna(da) else da,
                             sp_known_h=int(pd.notna(dh)), sp_known_a=int(pd.notna(da)), hs=r.hs, as_=getattr(r, "as_")))
    return pd.DataFrame(rows)


def fit_sp(F):
    """Fit log-rate shift c and starter effect b, and the negative-binomial dispersion r, by maximum likelihood."""
    y = np.r_[F.hs.values, F.as_.values].astype(float)
    base = np.r_[F.lh0.values, F.la0.values]
    dsp = np.r_[F.d_fip_a.values, F.d_fip_h.values]          # the OTHER team's starter affects your runs

    def nll(v):
        c, b, lr = v
        mu = base * np.exp(c + b * dsp); r = np.exp(lr)
        return -np.mean(gammaln(y + r) - gammaln(r) - gammaln(y + 1) + r * np.log(r / (r + mu)) + y * np.log(mu / (r + mu)))
    res = minimize(nll, [0.0, 0.1, 1.5], method="Nelder-Mead", options=dict(maxiter=2000, xatol=1e-5, fatol=1e-9))
    return dict(c=float(res.x[0]), b=float(res.x[1]), r=float(np.exp(res.x[2])))


def rates(row, th):
    return (row["lh0"] * np.exp(th["c"] + th["b"] * row["d_fip_a"]), row["la0"] * np.exp(th["c"] + th["b"] * row["d_fip_h"]))


def main():
    cur = D.current_season()
    F = pd.concat([weekly_features(D.schedule(y), y) for y in range(2024, cur + 1)], ignore_index=True)
    out_rows = []
    for test in sorted(F.season.unique())[1:]:
        th = fit_sp(F[F.season < test])
        te = F[F.season == test].copy()
        ph, po, pl = [], [], []
        for r in te.to_dict("records"):
            lh, la = rates(r, th)
            M, p_home, tie, xh = probs(lh, la, th["r"])
            i, j = np.indices(M.shape)
            ph.append(p_home); po.append(float(M[(i + j) > 8.5].sum())); pl.append(float(M[(i - j) >= 2].sum()))
        te["ph"], te["po85"], te["pl_home"] = ph, po, pl
        out_rows.append(te)
        print(test, th, flush=True)
    B = pd.concat(out_rows)
    th_all = fit_sp(F)
    y = (B.hs > B.as_).astype(float).values
    yo = ((B.hs + B.as_) > 8.5).astype(float).values
    yl = ((B.hs - B.as_) >= 2).astype(float).values
    seasons = sorted(B.season.unique())
    res = dict(params=th_all, P=P)
    for mk, col, yy, label in [("moneyline", "ph", y, "Win chances"), ("total", "po85", yo, "Over/under 8.5 runs"), ("runline", "pl_home", yl, "Home -1.5")]:
        p = B[col].values; s_ = B.season.values
        tr, te = s_ == seasons[0], s_ == seasons[-1]
        P2 = lambda m: np.r_[p[m], 1 - p[m]]; Y2 = lambda m: np.r_[yy[m], 1 - yy[m]]
        ab = platt_fit(P2(tr), Y2(tr)); pc = platt_apply(ab, P2(te))
        flat = float(np.mean((Y2(te).mean() - Y2(te)) ** 2)) if mk != "moneyline" else 0.25
        res[mk] = dict(platt=platt_fit(np.r_[p, 1 - p], np.r_[yy, 1 - yy]),
                       summary=(f"{label}, calibrated on {seasons[0]} and tested on {seasons[-1]} ({int(te.sum()):,} games, both sides counted): "
                                f"Brier {np.mean((pc - Y2(te)) ** 2):.3f} vs {flat:.3f} for {'a coin flip' if mk == 'moneyline' else 'a flat rate'}."
                                + (" No free MLB line history to test against." if mk != "moneyline" else "")),
                       bands=band_table(pc, Y2(te)))
    for k in ("moneyline", "total", "runline"):
        print(res[k]["summary"])
        for b in res[k]["bands"]:
            print("   ", b)
    save_cal("mlb_game", res)


if __name__ == "__main__":
    main()
