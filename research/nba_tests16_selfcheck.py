"""NBA batch 16 (Dec 22, 2026): does a daily self-check of the projections predict better?

Run from the repo root:  python research/nba_tests16_selfcheck.py   -> research/nba_results_selfcheck.json (about 20 s)

The idea and the exact code live in pickcheck/nba/selfcheck.py (this file only scores it). Walk-forward inside each
season: a game's correction uses only earlier games of that season, so no season's result is used to fit another's.
Score: negative-binomial log-likelihood gain per player-game (x1e4) at the projected minutes and at the minutes played.
Bar: a gain in every season tested. Rebounds don't clear it alone (no drift in 2024-25 or 2025-26, so nothing to gain),
which is why their correction is gated: it costs about nothing in a season without drift.
"""
import json
import sys

import numpy as np
import pandas as pd
from scipy.special import gammaln

sys.path.insert(0, ".")
from pickcheck.nba import data as D, props as PR, selfcheck as SC

cur = D.season_label()
d = D.player_box([cur - 4, cur - 3, cur - 2, cur - 1, cur])
F, _, _, _ = PR.build(d)
nb = lambda y, m, r: gammaln(y + r) - gammaln(r) - gammaln(y + 1) + r * np.log(r / (r + m)) + y * np.log(m / (r + m))
res = dict(date="2026-12-22", unit="log-lik x1e4 per row", through=str(F.date.max().date()), tests=[], tiers={})
VAR = {"live": {}, "no split / no gate": dict(split=False, gate=0.0), "half-life 45 days": dict(half=45), "half the shrink": None, "twice the shrink": None}
for stat in SC.CFG:
    for name, ch in VAR.items():
        cfg = dict(SC.CFG[stat])
        cfg.update(ch if ch is not None else dict(shrink=cfg["shrink"] * (0.5 if "half the" in name else 2.0)))
        row = dict(stat=stat, version=name, cfg={k: (list(v) if isinstance(v, tuple) else v) for k, v in cfg.items()}, gain_projected=[], gain_played=[], n=[])
        for s in (cur - 2, cur - 1, cur):
            G = PR.rates(F.copy(), PR.priors(F, [s - 2, s - 1]))
            K = PR.fit_params(G[(G.season >= s - 1) & (G.season <= s) & (G.n_prev >= 5) & (G.min_proj >= 6) & (G.season < s)])
            g, mu, at, r = SC.walk(G, K, s, stat, cfg)
            y = g[stat].values
            f = lambda b: float(1e4 * np.mean(nb(y, np.clip(b * r, 1e-3, None), K[stat]) - nb(y, np.clip(b, 1e-3, None), K[stat])))
            row["gain_projected"].append(round(f(mu), 1)); row["gain_played"].append(round(f(at), 1)); row["n"].append(int(len(g)))
            if name == "live":
                rec = (g.date >= g.date.max() - pd.Timedelta(days=20)).values
                row.setdefault("gain_last3w", []).append(round(float(1e4 * np.mean((nb(y, np.clip(mu * r, 1e-3, None), K[stat]) - nb(y, np.clip(mu, 1e-3, None), K[stat]))[rec])), 1))
                c = SC.cell(mu, g.last_start.values, dict(cfg, split=False))
                res["tiers"].setdefault(stat, {})[str(s)] = [round(float(y[c == i].sum() / at[c == i].sum()), 3) for i in range(3)]
        row["passes"] = bool(min(row["gain_projected"]) > 0 and min(row["gain_played"]) > 0)
        res["tests"].append(row)
        print(f"{stat} {name:<22} projected {row['gain_projected']}  played {row['gain_played']}" + (f"  last 3 weeks {row['gain_last3w']}" if name == "live" else ""))
print("got / projected by size of projection (small, middle, big):", json.dumps(res["tiers"]))
json.dump(res, open("research/nba_results_selfcheck.json", "w"), indent=1)
