"""The in-game calculator: how good is "he has 4 rebounds at half" at saying where he finishes?   python research/nba_live_calc.py

Every player-game this season with 10+ earlier games: what he had after 1, 2 and 3 quarters (play-by-play) and where he finished.
The pregame number is his average so far (shrunk). The rule: his rate tonight is unknown, centred on the pregame number with a
gamma spread of shape k; what he has so far updates it; the rest of the game is drawn from the updated rate. Points come in
units of about 2.1. k and a rest-of-game factor per stat are fit on games before Dec 1 and checked on games from Dec 1."""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.optimize import minimize
from scipy.stats import nbinom

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from pickcheck.nba import data as D  # noqa: E402

UNIT = {"pts": 2.1, "reb": 1.0, "ast": 1.0}


def by_period():
    y = D.season_label()
    c = ["game_id", "period_number", "type_text", "text", "scoring_play", "score_value", "athlete_id_1", "athlete_id_2", "shooting_play"]
    p = pd.read_parquet(ROOT / "data" / "nba" / f"play_by_play_{y}.parquet")
    p = p[[x for x in c if x in p.columns]]
    p = p[p.period_number <= 4]
    sc = p[p.scoring_play.astype(bool) & p.athlete_id_1.notna()]
    pts = sc.groupby(["game_id", "athlete_id_1", "period_number"]).score_value.sum()
    ast = p[p.scoring_play.astype(bool) & p.athlete_id_2.notna() & p.text.astype(str).str.contains("assist", case=False)].groupby(["game_id", "athlete_id_2", "period_number"]).size()
    rb = p[p.type_text.astype(str).str.contains("rebound", case=False) & p.athlete_id_1.notna()]
    reb = rb.groupby(["game_id", "athlete_id_1", "period_number"]).size()
    out = {}
    for k, s in (("pts", pts), ("reb", reb), ("ast", ast)):
        t = s.unstack(fill_value=0)
        t.index = t.index.set_names(["game_id", "pid"])
        out[k] = t.reindex(columns=[1, 2, 3, 4], fill_value=0).astype(float)
    return out


def frame():
    P = by_period()
    b = D.player_box([D.season_label()])
    b = b[b.played & (b.season_type == 2)].sort_values("date")
    rows = []
    for st in UNIT:
        g = b.groupby("pid")
        n = g.cumcount()
        prev = (g[st].cumsum() - b[st])
        mn = (g["min"].cumsum() - b["min"]) / n.clip(lower=1)
        mu = (prev + 4 * b.groupby("pos")[st].transform("mean") * mn / 24) / (n + 4)
        x = b[["game_id", "pid", "date", st]].assign(mu=mu, n=n, mn=mn)
        x = x[(x.n >= 10) & (x.mn >= 16)]
        t = P[st].copy()
        t.index = pd.MultiIndex.from_arrays([t.index.get_level_values(0).astype("int64"), t.index.get_level_values(1).astype("int64")], names=["game_id", "pid"])
        x["game_id"], x["pid"] = x.game_id.astype("int64"), x.pid.astype("int64")
        x = x.merge(t.reset_index(), on=["game_id", "pid"], how="left").fillna({1: 0, 2: 0, 3: 0, 4: 0})
        for q in (1, 2, 3):
            rows.append(pd.DataFrame(dict(stat=st, q=q, date=x.date, mu=x.mu, s=x[list(range(1, q + 1))].sum(axis=1), y=x[st])))
    return pd.concat(rows, ignore_index=True)


def pred(mu, s, e, k, f, u):
    """(size, prob) of the rest of his game, in units u, given s so far with a share e of the game gone."""
    m, h = mu / u, s / u
    size = k + h
    mean = size / (k / m + e) * (1 - e) * f
    return size, size / (size + mean)


if __name__ == "__main__":
    F = frame()
    F = F[(F.y >= F.s) & (F.mu > .3)]
    cut = pd.Timestamp("2026-12-01")
    out = {}
    for st, x in F.groupby("stat"):
        u = UNIT[st]
        tr, te = x[x.date < cut], x[x.date >= cut]

        def nll(th, z):
            k, f = np.exp(th)
            size, p = pred(z.mu.values, z.s.values, z.q.values / 4, k, f, u)
            r = (z.y.values - z.s.values) / u
            lo = np.floor(r)
            w = r - lo                                   # points: share the mass between neighbouring units
            pm = (1 - w) * nbinom.pmf(lo, size, p) + w * nbinom.pmf(lo + 1, size, p)
            return -np.log(np.clip(pm, 1e-9, 1)).mean()
        r = minimize(nll, [np.log(4.0), 0.0], args=(tr,), method="Nelder-Mead", options=dict(maxiter=200))
        k, f = np.exp(r.x)
        out[st] = dict(k=round(float(k), 2), f=round(float(f), 3), u=u)
        size, p = pred(te.mu.values, te.s.values, te.q.values / 4, k, f, u)
        line = np.floor(te.mu.values) + .5                # a line near his number
        need = (line - te.s.values) / u
        po = np.where(need < 0, 1.0, 1 - nbinom.cdf(np.floor(need), size, p))
        hit = (te.y.values > line).astype(float)
        live = need > 0
        print(f"{st}: k {k:.2f}, rest-of-game factor {f:.3f}; {live.sum()} checks from Dec 1, Brier {((po - hit)[live] ** 2).mean():.4f} (pregame share only {((hit[live].mean() - hit[live]) ** 2).mean():.4f})")
        for q in (1, 2, 3):
            z = live & (te.q.values == q)
            cells = []
            for lo, hi in ((0, .2), (.2, .4), (.4, .6), (.6, .8), (.8, 1.01)):
                c = z & (po >= lo) & (po < hi)
                if c.sum() >= 25:
                    cells.append(f"said {po[c].mean():.2f} hit {hit[c].mean():.2f} (n={c.sum()})")
            print(f"   after Q{q}: " + " | ".join(cells))
    json.dump(dict(fit="games before Dec 1, 2026; checked on Dec 1-20", stats=out), open(ROOT / "research" / "nba_live_calc.json", "w"), indent=1)
