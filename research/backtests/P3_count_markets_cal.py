"""Walk-forward recalibration for the count markets (P3_count_markets.py must run first; data/nfl/p3_counts.pkl).
For each test season, a Platt map logit(p') = a*logit(p) + b is fit on EARLIER seasons only (2023 uses 2022; 2024 uses
2022-23; 2025 uses 2022-24) at the stand-in line and its +/-2 neighbours, then scored on the test season. 2022 has no
earlier season here, so the comparison covers 2023-2025. Kept only if it improves every test season.
python research/backtests/P3_count_markets_cal.py  ->  research/backtests/P3_count_markets_cal.json"""
import json
import numpy as np, pandas as pd
from scipy.optimize import minimize

D = pd.read_pickle("data/nfl/p3_counts.pkl")
lg = lambda p: np.log(np.clip(p, 1e-4, 1 - 1e-4) / (1 - np.clip(p, 1e-4, 1 - 1e-4)))


def pop(x, mk):
    if mk == "car":
        return x[((x.pos == "RB") & (x.avg >= 6)) | ((x.pos == "QB") & (x.avg >= 3))]
    if mk == "tgt":
        return x[x.avg >= 3]
    return x


def stack(x):
    """Rows at the stand-in line and at +/-2 (three 'lines' per player-game)."""
    out = []
    for sfx, off in (("", 0), ("_lo", -2), ("_hi", 2)):
        out.append(pd.DataFrame(dict(season=x.season.values, p=x["p_model" + sfx].values, y=(x.actual > x.line + off).astype(float).values, off=off)))
    return pd.concat(out, ignore_index=True)


def fit(z):
    f = lambda t: np.mean((1 / (1 + np.exp(-(t[0] * lg(z.p.values) + t[1]))) - z.y.values) ** 2)
    return minimize(f, [1.0, 0.0], method="Nelder-Mead").x


res = {}
for mk in ("att", "comp", "car", "tgt"):
    z = stack(pop(D[D.mk == mk], mk))
    per = {}
    for s in (2023, 2024, 2025):
        tr, te = z[z.season < s], z[z.season == s]
        a, b = fit(tr)
        p1 = 1 / (1 + np.exp(-(a * lg(te.p.values) + b)))
        per[s] = dict(raw=round(float(np.mean((te.p - te.y) ** 2)), 4), recal=round(float(np.mean((p1 - te.y) ** 2)), 4), a=round(float(a), 3), b=round(float(b), 3), n=len(te))
    full = fit(z)
    res[mk] = dict(by_season=per, improves_every_season=bool(all(v["recal"] < v["raw"] for v in per.values())), platt_all=[round(float(full[0]), 3), round(float(full[1]), 3)])
    print(mk, json.dumps(res[mk]))
json.dump(res, open("research/backtests/P3_count_markets_cal.json", "w"), indent=1)
