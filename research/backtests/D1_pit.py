"""D1: is the engine's SHAPE the problem? PIT diagnostics, full-distribution recalibration, and an error-table rival.

Three ways the literature turns a projection into P(over):
  (a) simulate the components (this engine: NB volume x binomial catches x empirical per-play yards);
  (b) the same, then a recalibration map fit on held-out results: quantile recalibration of the whole CDF, F' = G(F),
      where G is the empirical CDF of past PIT values (Kuleshov et al. 2018; PriorLine's isotonic layer is the
      single-line version);
  (c) skip the simulation: read P(over) from the backtest's own standardized errors, binned by projection size
      (JoshuaDHaber/NFL-Prop-Predictor), around the engine's mean.
Walk-forward, both directions (fit G or the error table on 2022-23, score 2024-25; then the reverse).
Scores: Brier at the stand-in line (house), Brier at a median-type line floor(engine median)+0.5 (where a book line
sits), CRPS approximated by the mean pinball loss over the 21 quantile levels (house), plus PIT deciles and coverage.
Markets: rec, recyd, rushyd (RB, and QB), passyd from data/nfl/yards_validation.pkl; pass attempts, completions and
carries from data/nfl/p3_counts.pkl (engine sims saved by research/backtests/P3_count_markets.py).
Run: python -I research/backtests/D1_pit.py   (writes research/backtests/D1_pit.json)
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
GRID = np.linspace(0, 1, 201)

V = pd.DataFrame(pd.read_pickle(DN / "yards_validation.pkl"))
V = V[["season", "week", "pid", "pos", "mk", "actual", "pit", "F_line", "mean", "med", "q", "line"]]
P3 = pd.DataFrame(pd.read_pickle(DN / "p3_counts.pkl"))
P3 = P3[["season", "week", "pid", "pos", "mk", "actual", "pit", "mean", "q", "line"]].copy()
P3["med"] = [q[10] for q in P3.q]
P3["F_line"] = np.nan
groups = {
    "rec": V[V.mk == "rec"], "recyd": V[V.mk == "recyd"], "rushyd_RB": V[(V.mk == "rushyd") & (V.pos == "RB")],
    "rushyd_QB": V[(V.mk == "rushyd") & (V.pos == "QB")], "passyd": V[V.mk == "passyd"],
    "pass_att": P3[P3.mk == "att"], "completions": P3[P3.mk == "comp"], "carries_RB": P3[(P3.mk == "car") & (P3.pos == "RB")],
}


def cdf_at(qrow, x):
    """Engine CDF at x from its 21 quantiles (linear between, flat 0/1 outside the 2.5-97.5% band like np.interp)."""
    q = np.asarray(qrow, float)
    return np.interp(x, q, QS, left=0.0, right=1.0)


def quant_at(qrow, levels):
    q = np.asarray(qrow, float)
    return np.interp(levels, QS, q)


def pinball(qmat, y, levels=QS):
    d = y[:, None] - qmat
    return float(np.mean(np.maximum(levels[None, :] * d, (levels[None, :] - 1) * d)))


def brier(p, y):
    return float(np.mean((p - y) ** 2))


def g_fit(pits):
    """G(u) = smoothed ECDF of training PITs on a grid (monotone, G(0)=0, G(1)=1)."""
    e = np.searchsorted(np.sort(pits), GRID, side="right") / len(pits)
    e[0], e[-1] = 0.0, 1.0
    return np.maximum.accumulate(e)


def g_apply(G, u):
    return np.interp(u, GRID, G)


def g_inv(G, t):
    # inverse of a monotone step-ish map: interpolate GRID as a function of G (strictly increase G slightly first)
    Gs = G + np.linspace(0, 1e-9, len(G))
    return np.interp(t, Gs, GRID)


def err_table(tr):
    """Haber-style: robust spread of (actual - mean) by decile of the projected mean, pooled standardized-error ECDF."""
    m = tr["mean"].values
    e = tr.actual.values - m
    edges = np.unique(np.quantile(m, np.linspace(0, 1, 11)))
    b = np.clip(np.searchsorted(edges, m, side="right") - 1, 0, len(edges) - 2)
    s = np.array([1.4826 * np.median(np.abs(e[b == i] - np.median(e[b == i]))) if (b == i).sum() > 30 else np.nan for i in range(len(edges) - 1)])
    s = np.where(np.isnan(s) | (s <= 0), np.nanmedian(s), s)
    z = np.sort(e / s[b])
    return edges, s, z


def err_apply(tab, mean, lines=None, levels=None):
    edges, s, z = tab
    b = np.clip(np.searchsorted(edges, mean, side="right") - 1, 0, len(edges) - 2)
    sc = s[b]
    out = {}
    if lines is not None:
        out["p_over"] = 1 - np.searchsorted(z, (lines - mean) / sc, side="right") / len(z)
    if levels is not None:
        out["q"] = mean[:, None] + sc[:, None] * np.quantile(z, levels)[None, :]
    return out


res = {}
for name, D in groups.items():
    D = D.reset_index(drop=True)
    y = D.actual.values.astype(float)
    Q = np.vstack(D.q.values).astype(float)
    pit = D.pit.values.astype(float)
    dec = np.histogram(pit, bins=np.linspace(0, 1, 11))[0] / len(pit)
    r = dict(n=int(len(D)),
             pit_deciles=[round(float(v), 4) for v in dec],
             pit_mean=round(float(pit.mean()), 4),
             share_below_q05=round(float((pit < 0.05).mean()), 4), share_above_q95=round(float((pit > 0.95).mean()), 4),
             cover_50=round(float(((pit > 0.25) & (pit < 0.75)).mean()), 4), cover_90=round(float(((pit > 0.05) & (pit < 0.95)).mean()), 4),
             mean_minus_median_engine=round(float(np.median(D["mean"] - D["med"])), 2),
             actual_mean_minus_actual_median_by_row_sign=round(float(np.mean(y > D["med"].values)), 4))
    sp = {}
    for tr_s, te_s in SPLITS:
        tr = D[D.season.isin(tr_s)]
        te_idx = D.season.isin(te_s).values
        te = D[te_idx]
        yt = y[te_idx]
        Qt = Q[te_idx]
        G = g_fit(tr.pit.values.astype(float))
        tab = err_table(tr)
        # lines: stand-in (where present) and median-type
        Ls = te.line.values.astype(float)
        Lm = np.floor(te["med"].values.astype(float)) + 0.5
        Fs = np.array([cdf_at(q, L) if not np.isnan(L) else np.nan for q, L in zip(te.q, Ls)])
        if name in ("rec", "recyd", "rushyd_RB", "rushyd_QB", "passyd"):
            Fs = np.where(np.isnan(te.F_line.values.astype(float)), Fs, te.F_line.values.astype(float))   # exact sim CDF where saved
        Fm = np.array([cdf_at(q, L) for q, L in zip(te.q, Lm)])
        ks = ~np.isnan(Ls) & (yt != Ls)
        km = yt != Lm
        e_s = 1 - Fs[ks]
        e_m = 1 - Fm[km]
        g_s = 1 - g_apply(G, Fs[ks])
        g_m = 1 - g_apply(G, Fm[km])
        t_s = err_apply(tab, te["mean"].values[ks], lines=Ls[ks])["p_over"]
        t_m = err_apply(tab, te["mean"].values[km], lines=Lm[km])["p_over"]
        Qg = np.vstack([quant_at(q, g_inv(G, QS)) for q in Qt])
        Qe = err_apply(tab, te["mean"].values, levels=QS)["q"]
        if name in ("rec", "pass_att", "completions", "carries_RB"):
            Qe = np.maximum(Qe, 0)
        else:
            Qe = np.maximum(Qe, -5)
        ys, ym = (yt[ks] > Ls[ks]).astype(float), (yt[km] > Lm[km]).astype(float)
        bs = dict(engine=brier(e_s, ys), recal_G=brier(g_s, ys), error_table=brier(t_s, ys))
        bm = dict(engine=brier(e_m, ym), recal_G=brier(g_m, ym), error_table=brier(t_m, ym))
        cr = dict(engine=pinball(Qt, yt), recal_G=pinball(Qg, yt), error_table=pinball(Qe, yt))
        sp[f"fit {tr_s[0]}-{tr_s[1]} test {te_s[0]}-{te_s[1]}"] = dict(
            n_standin=int(ks.sum()), n_median_line=int(km.sum()),
            over_rate_standin=round(float(ys.mean()), 4), over_rate_median_line=round(float(ym.mean()), 4),
            brier_standin={k: round(v, 5) for k, v in bs.items()},
            brier_median_line={k: round(v, 5) for k, v in bm.items()},
            pinball={k: round(v, 4) for k, v in cr.items()},
            gain_x1e4_standin={k: round((bs["engine"] - v) * 1e4, 1) for k, v in bs.items() if k != "engine"},
            gain_x1e4_median_line={k: round((bm["engine"] - v) * 1e4, 1) for k, v in bm.items() if k != "engine"},
            gain_pinball_pct={k: round((cr["engine"] - v) / cr["engine"] * 100, 2) for k, v in cr.items() if k != "engine"},
            G_at=[round(float(g_apply(G, u)), 3) for u in (0.05, 0.25, 0.5, 0.75, 0.95)])
    r["splits"] = sp
    res[name] = r
    print(name, "done", flush=True)

OUT.write_text(json.dumps(res, indent=1))
for k, v in res.items():
    print(k, v["n"], "PIT deciles", v["pit_deciles"], "cov50", v["cover_50"], "cov90", v["cover_90"])
    for s, x in v["splits"].items():
        print("   ", s, "standin", x["gain_x1e4_standin"], "medline", x["gain_x1e4_median_line"], "pinball%", x["gain_pinball_pct"])
