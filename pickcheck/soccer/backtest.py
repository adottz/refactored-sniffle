"""Walk-forward backtest of the soccer model across 22 leagues, scored against average closing odds.
python -m pickcheck.soccer.backtest"""
from __future__ import annotations

import numpy as np
import pandas as pd

from ..common import band_table, path, save_cal
from . import data as D
from . import model as SM


def predict_league(df, test_seasons, P=SM.P):
    rows = []
    df = df.dropna(subset=["FTHG", "FTAG"]).copy()
    df["wk"] = df.date.dt.to_period("W")
    for wk, grp in df[df.season.isin(test_seasons)].groupby("wk"):
        d0 = grp.date.min()
        tr = df[(df.date < d0) & (df.date >= d0 - pd.Timedelta(days=int(365 * (P["seasons_back"] + 0.5))))]
        cur_season = grp.season.iloc[0]
        if len(tr) < 150 or (tr.season == cur_season).sum() < 20:     # need some of this season (promoted teams)
            continue
        fg = SM.fit_poisson(tr, "FTHG", "FTAG", d0, P)
        trs = tr.dropna(subset=["HST", "AST"]) if "HST" in tr else tr.iloc[0:0]
        fs = SM.fit_poisson(trs, "HST", "AST", d0, P) if len(trs) >= 150 else None
        conv = (trs.FTHG.sum() + trs.FTAG.sum()) / max(trs.HST.sum() + trs.AST.sum(), 1) if fs else 0.3
        for r in grp.itertuples():
            lh, la = SM.rates(fg, fs, conv, r.home, r.away)
            M = SM.score_matrix(lh, la, P["rho"])
            h, d, a = SM.probs_1x2(M)
            o = SM.p_over(M, 2.5)[0]
            b = float(M[1:, 1:].sum())
            rows.append(dict(season=r.season, date=r.date, home=r.home, away=r.away, lh=lh, la=la, ph=h, pd=d, pa=a, po=o, pbtts=b,
                             hg=r.FTHG, ag=r.FTAG,
                             oH=getattr(r, "AvgCH", np.nan), oD=getattr(r, "AvgCD", np.nan), oA=getattr(r, "AvgCA", np.nan),
                             oO=getattr(r, "_" + str(list(df.columns).index("AvgC>2.5") + 1), np.nan) if "AvgC>2.5" in df else np.nan,
                             oU=getattr(r, "_" + str(list(df.columns).index("AvgC<2.5") + 1), np.nan) if "AvgC<2.5" in df else np.nan))
    return pd.DataFrame(rows)


def main():
    seasons = D.league_seasons(5)
    test = seasons[2:]
    out = []
    for L in D.LEAGUES:
        df = D.load(L, seasons)
        if df.empty:
            continue
        # itertuples renames columns with symbols; pull closing O/U explicitly
        df["oO"] = pd.to_numeric(df.get("AvgC>2.5"), errors="coerce"); df["oU"] = pd.to_numeric(df.get("AvgC<2.5"), errors="coerce")
        R = predict_league(df.drop(columns=["AvgC>2.5", "AvgC<2.5"], errors="ignore"), test)
        if R.empty:
            continue
        R = R.drop(columns=["oO", "oU"]).merge(df[["date", "home", "away", "oO", "oU"]], on=["date", "home", "away"], how="left")
        R["league"] = L
        out.append(R)
        print(L, len(R), flush=True)
    B = pd.concat(out, ignore_index=True)
    B.to_parquet(path("soccer", "backtest.parquet"))
    summarize(B)


def _ll(p, y):
    p = np.clip(p, 1e-6, 1); return float(-np.mean(np.log(p[np.arange(len(y)), y])))


def summarize(B):
    B = B.dropna(subset=["oH", "oD", "oA"]).copy()
    mk = np.array([D.devig(h, d, a) for h, d, a in zip(B.oH, B.oD, B.oA)])
    B["mH"], B["mD"], B["mA"] = mk[:, 0], mk[:, 1], mk[:, 2]
    ou = np.array([D.devig(o, u) if pd.notna(o) and pd.notna(u) else [np.nan, np.nan] for o, u in zip(B.oO, B.oU)])
    B["mO"] = ou[:, 0]
    y = np.where(B.hg > B.ag, 0, np.where(B.hg == B.ag, 1, 2))
    Pm = B[["ph", "pd", "pa"]].values; Pk = B[["mH", "mD", "mA"]].values
    seasons = sorted(B.season.unique())
    fit_s, test_s = seasons[:-2], seasons[-2:]
    tr = B.season.isin(fit_s).values; te = B.season.isin(test_s).values
    # blend weight on the model, fit on the earlier test seasons, scored on the last two
    ws = np.linspace(0, 1, 21)
    w1 = ws[np.argmin([_ll(w * Pm[tr] + (1 - w) * Pk[tr], y[tr]) for w in ws])]
    ok = ~np.isnan(B.mO.values)
    yo = (B.hg + B.ag > 2.5).astype(int).values
    po_m = np.c_[1 - B.po, B.po]; po_k = np.c_[1 - B.mO, B.mO]
    w2 = ws[np.argmin([_ll(w * po_m[tr & ok] + (1 - w) * po_k[tr & ok], yo[tr & ok]) for w in ws])]
    res = dict(n=int(len(B)), leagues=sorted(B.league.unique().tolist()), seasons=f"{test_s[0]}..{test_s[-1]}", fit_seasons=f"{fit_s[0]}..{fit_s[-1]}",
               w_1x2=float(w1), w_ou=float(w2),
               ll_1x2=dict(model=_ll(Pm[te], y[te]), market=_ll(Pk[te], y[te]), blend=_ll(w1 * Pm[te] + (1 - w1) * Pk[te], y[te])),
               ll_ou=dict(model=_ll(po_m[te & ok], yo[te & ok]), market=_ll(po_k[te & ok], yo[te & ok]), blend=_ll(w2 * po_m[te & ok] + (1 - w2) * po_k[te & ok], yo[te & ok])))
    pb = w1 * Pm + (1 - w1) * Pk
    yy = np.eye(3)[y]
    res["bands_1x2"] = band_table(pb[te].ravel(), yy[te].ravel())
    po = w2 * B.po.values + (1 - w2) * B.mO.values
    m = te & ok
    res["bands_ou"] = band_table(np.r_[po[m], 1 - po[m]], np.r_[yo[m], 1 - yo[m]])
    # model alone vs the closing 1X2 when it disagrees by 8+ points on the home win
    gap = B.ph - B.mH
    big = te & (gap.abs() >= 0.08)
    pick_home = gap > 0
    won = np.where(pick_home, B.hg > B.ag, ~(B.hg > B.ag))
    res["model_vs_market"] = dict(n=int(big.sum()), hit=float(won[big].mean()),
                                  note="model's side (home win, or not home win) when it differed from the closing price by 8+ points")
    # BTTS: model only (no BTTS odds in the data)
    yb = ((B.hg > 0) & (B.ag > 0)).astype(int).values
    res["bands_btts"] = band_table(np.r_[B.pbtts[te], 1 - B.pbtts[te]], np.r_[yb[te], 1 - yb[te]])
    res["brier_btts"] = float(np.mean((B.pbtts[te] - yb[te]) ** 2)); res["brier_btts_flat"] = float(np.mean((yb[te].mean() - yb[te]) ** 2))
    for k, v in res.items():
        if not k.startswith("bands"):
            print(k, v)
    for k in ("bands_1x2", "bands_ou", "bands_btts"):
        print(k)
        for b in res[k]:
            print("   ", b)
    save_cal("soccer", res)
    return res


if __name__ == "__main__":
    main()
