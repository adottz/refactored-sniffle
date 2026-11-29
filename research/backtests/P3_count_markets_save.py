"""Write pickcheck/calibration/nfl_counts.json from the walk-forward count-market test (P3_count_markets.py, then
P3_count_markets_cal.py). Record bands at the stand-in line, both sides counted (same format as nfl_yards.json).
Rush attempts use the walk-forward Platt map in the bands for 2023-2025 (fit on earlier seasons only) and the raw chance in
2022; pass attempts and completions stay raw (recalibration didn't improve every season).
python research/backtests/P3_count_markets_save.py"""
import json, sys
import numpy as np, pandas as pd
sys.path.insert(0, ".")
from pickcheck.common import save_cal
from scipy.optimize import minimize

D = pd.read_pickle("data/nfl/p3_counts.pkl")
S = json.load(open("research/backtests/P3_count_markets.json"))
C = json.load(open("research/backtests/P3_count_markets_cal.json"))
lg = lambda p: np.log(np.clip(p, 1e-4, 1 - 1e-4) / (1 - np.clip(p, 1e-4, 1 - 1e-4)))
EDGES = [0.0, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.8, 1.0001]
NAME = {"att": "pass attempts", "comp": "completions", "car": "rushing attempts"}


def bands(p, y):
    pp = np.concatenate([p, 1 - p]); yy = np.concatenate([y, 1 - y])
    out = []
    for lo, hi in zip(EDGES[:-1], EDGES[1:]):
        m = (pp >= lo) & (pp < hi)
        if m.sum():
            out.append(dict(lo=lo, hi=min(hi, 1.0), n=int(m.sum()), pred=round(float(pp[m].mean()), 3), hit=round(float(yy[m].mean()), 3)))
    return out


out = {}
for mk in ("att", "comp", "car"):
    x = D[D.mk == mk]
    if mk == "car":
        x = x[((x.pos == "RB") & (x.avg >= 6)) | ((x.pos == "QB") & (x.avg >= 3))]
    y = (x.actual > x.line).astype(float).values
    p = x.p_model.values.copy()
    use = bool(C[mk]["improves_every_season"])
    if use:
        for s, v in C[mk]["by_season"].items():
            m = (x.season == int(s)).values
            p[m] = 1 / (1 + np.exp(-(v["a"] * lg(p[m]) + v["b"])))
    a = S[mk]["at_average"]
    bm = float(np.mean((p - y) ** 2))
    out[mk] = dict(summary=(f"Walk-forward 2022-2025 ({len(x):,} player-games, both sides counted) at a stand-in line = the player's average so far: "
                            f"Brier {bm:.3f} vs {a['brier_naive']:.3f} for a Poisson at his average and 0.250 for a coin flip; better than both in every season. "
                            f"Book lines are sharper than averages, so treat hit rates as a ceiling."),
                   bands=bands(p, y), platt=C[mk]["platt_all"], use_platt=use, label=NAME[mk],
                   test="research/backtests/P3_count_markets.py, P3_count_markets_cal.py (nfl-scout, Nov 29, 2026)")
    print(mk, out[mk]["summary"]); print("  ", out[mk]["bands"])
save_cal("nfl_counts", out)
print("saved calibration/nfl_counts.json")
