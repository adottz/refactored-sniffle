"""Phase 3 candidate (nfl-scout 2026-11-29): price the count markets the engine already simulates but never exposes:
rushing attempts (carries), passing attempts and completions (and targets, for reference).

Walk-forward exactly like pickcheck/nfl/yards.py validate(): for each season 2022-2025 the volume model, priors and
dispersion are fit only on earlier seasons; each week uses only earlier weeks. Counts don't use the per-play yardage pools,
so the 2019-2025 pooled yardage shapes (a mild look-ahead in the yards validation) play no part here.

Scores at a stand-in line (the player's average so far this season, last season's under 2 games, to .5):
  model:   the engine's simulated count distribution
  naive:   Poisson with mean = that same average (what a simple "average" bettor would assume)
  coin:    0.5
Also: calibration by bins of the model's chance, the PIT spread, and the same for an off-average line (stand-in +/- 2) as
a proxy for alt lines and for book lines that differ from the average.

python research/backtests/P3_count_markets.py  ->  research/backtests/P3_count_markets.json (+ data/nfl/p3_counts.pkl)
"""
import json
import sys

import numpy as np
import pandas as pd
from scipy.stats import poisson

sys.path.insert(0, ".")
from pickcheck.common import path  # noqa: E402
from pickcheck.nfl import yards as Y  # noqa: E402

DATA = str(path("nfl", "x").parent)
QS = np.array([0.025, 0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50, 0.55, 0.60, 0.65, 0.70, 0.75, 0.80, 0.85, 0.90, 0.95, 0.975])
COLS = {"car": "carries", "att": "attempts", "comp": "completions", "tgt": "targets"}


def stand_in(pg, S, Wk):
    cur = pg[(pg.season == S) & (pg.week < Wk)]
    prev = pg[pg.season == S - 1]
    c = cur.groupby("player_id")[list(COLS.values())].mean(); nc = cur.groupby("player_id").size()
    p = prev.groupby("player_id")[list(COLS.values())].mean()
    out = {}
    for mk, col in COLS.items():
        s = c[col].where(nc.reindex(c.index) >= 2).combine_first(p[col])
        out[mk] = s.to_dict()
    return out


def sims(r, K, rng, n):
    out = {}
    pos = r["position"]
    if r.get("mu_tgt", 0) > 0.05 and pos != "QB":
        out["tgt"] = Y._nb(rng, r["mu_tgt"], Y._k(K, "tgt", r["mu_tgt"]), n)
    if r.get("mu_car", 0) > 0.05:
        out["car"] = Y._nb(rng, r["mu_car"], K["car_qb"] if pos == "QB" else Y._k(K, "car", r["mu_car"]), n)
    if pos == "QB" and r.get("mu_att", 0) > 5:
        a = Y._nb(rng, r["mu_att"], K["att"], n)
        out["att"] = a
        out["comp"] = rng.binomial(a, np.clip(r["comp"], 0.3, 0.85))
    return out


def run(seasons=(2022, 2023, 2024, 2025), nsim=4000, seed=7):
    W, SN, g, pl = Y.load(2016, 2025, DATA)
    pg = Y.player_games(W, SN)
    tg = Y.team_games(pg, g)
    rng = np.random.default_rng(seed)
    res = []
    for S in seasons:
        league = Y.league_priors(pg, tg, list(range(S - 4, S)))
        R = Y.volume_rows(pg, tg, list(range(S - 4, S)), league)
        coef = Y.fit_volume(R)
        K = Y.fit_dispersion(pg, tg, list(range(S - 3, S)), league, coef)
        for Wk in range(3, 19):
            X, team = Y.features(pg[pg.season.between(S - 1, S)], tg, S, Wk, league)
            gw = tg[(tg.season == S) & (tg.week == Wk)][["team", "opponent_team", "spread", "total"]].drop_duplicates("team")
            P = Y.project(X, team, gw, coef, league)
            act = pg[(pg.season == S) & (pg.week == Wk)][["player_id", "team"] + list(COLS.values())]
            P = P.merge(act, on=["player_id", "team"], how="inner", suffixes=("", "_act"))
            qbs = Y.starters(pg, S, Wk)
            NL = stand_in(pg, S, Wk)
            for r in P.to_dict("records"):
                if r["position"] == "QB" and r["player_id"] not in qbs:
                    continue
                for mk, sm in sims(r, K, rng, nsim).items():
                    avg = NL[mk].get(r["player_id"])
                    if avg is None or not np.isfinite(avg):
                        continue
                    a = float(r[COLS[mk] + "_act"])
                    L = float(np.floor(avg) + 0.5)
                    below = float((sm < a).mean()); at = float((sm == a).mean())
                    res.append(dict(season=S, week=Wk, pid=r["player_id"], pos=r["position"], mk=mk, actual=a, avg=float(avg), line=L,
                                    mean=float(sm.mean()), q=np.quantile(sm, QS).tolist(), pit=below + rng.random() * at,
                                    p_model=float((sm > L).mean()), p_naive=float(poisson.sf(L, max(avg, 0.05))),
                                    p_model_lo=float((sm > L - 2).mean()), p_naive_lo=float(poisson.sf(L - 2, max(avg, 0.05))),
                                    p_model_hi=float((sm > L + 2).mean()), p_naive_hi=float(poisson.sf(L + 2, max(avg, 0.05)))))
        print(f"validated {S}", flush=True)
    return pd.DataFrame(res)


def score(D):
    out = {}
    for mk, x in D.groupby("mk"):
        # keep the populations a book would actually post: QBs for att/comp, backs with real volume for carries
        if mk == "car":
            x = x[((x.pos == "RB") & (x.avg >= 6)) | ((x.pos == "QB") & (x.avg >= 3))]
        if mk == "tgt":
            x = x[x.avg >= 3]
        z = {}
        for tag, lo in (("at_average", 0), ("average_minus_2", -2), ("average_plus_2", 2)):
            sfx = "" if lo == 0 else ("_lo" if lo < 0 else "_hi")
            y = (x.actual > x.line + lo).astype(float).values
            pm, pn = x["p_model" + sfx].values, x["p_naive" + sfx].values
            per = {}
            for s, xs in x.groupby("season"):
                ys = (xs.actual > xs.line + lo).astype(float).values
                per[int(s)] = dict(model=round(float(np.mean((xs["p_model" + sfx] - ys) ** 2)), 4), naive=round(float(np.mean((xs["p_naive" + sfx] - ys) ** 2)), 4),
                                   coin=round(float(np.mean((0.5 - ys) ** 2)), 4), n=len(xs))
            bins = pd.cut(pm, [0, .3, .4, .45, .5, .55, .6, .7, 1.0], include_lowest=True)
            cal = pd.DataFrame(dict(b=bins, p=pm, y=y)).groupby("b", observed=True).agg(n=("y", "size"), said=("p", "mean"), hit=("y", "mean")).round(3)
            z[tag] = dict(n=len(x), brier_model=round(float(np.mean((pm - y) ** 2)), 4), brier_naive=round(float(np.mean((pn - y) ** 2)), 4),
                          brier_coin=round(float(np.mean((0.5 - y) ** 2)), 4), by_season=per,
                          calibration=[dict(bin=str(i), n=int(r.n), said=float(r.said), hit=float(r.hit)) for i, r in cal.iterrows()])
        pit = x.pit.values
        z["pit_share_outside_10_90"] = round(float(((pit < 0.1) | (pit > 0.9)).mean()), 3)   # 0.20 if the spread is right
        z["mean_bias"] = round(float((x.actual - x["mean"]).mean()), 3)
        out[mk] = z
    return out


if __name__ == "__main__":
    D = run()
    D.to_pickle(f"{DATA}/p3_counts.pkl")
    S = score(D)
    for mk, z in S.items():
        a = z["at_average"]
        print(f"{mk:5} n {a['n']:6}  Brier model {a['brier_model']:.4f}  naive {a['brier_naive']:.4f}  coin {a['brier_coin']:.4f} | "
              f"-2: {z['average_minus_2']['brier_model']:.4f} vs {z['average_minus_2']['brier_naive']:.4f} | +2: {z['average_plus_2']['brier_model']:.4f} vs {z['average_plus_2']['brier_naive']:.4f} "
              f"| PIT outside 10-90: {z['pit_share_outside_10_90']} | bias {z['mean_bias']}")
    json.dump(S, open("research/backtests/P3_count_markets.json", "w"), indent=1)
