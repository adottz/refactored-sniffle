"""D1 at REAL 2026 lines: is the engine's gap to the market a SHAPE problem or a LOCATION (information) problem?

Samples (as A1 loads them; both public, cached under research/data_cache/):
  closes   PropLine graded sample (CC BY 4.0), one two-way close per player-market, 2026 weeks 2-3 (A1_close_2026.py)
  midweek  azcal/mbm-nfl Odds API snapshots, 7 books, modal line + no-vig consensus there, 2026 weeks 2,5,6,7,9,11
           (A1_real_lines_2026.py; median snapshot ~93 h before kickoff)
Markets: receptions and receiving yards. Engine v1 run as in yards.validate() (no live extras; per-play pools 2019-2025).
Measures:
  1. Calibration of the engine on the PRICED population: PIT mean, central 50%/90% coverage (shape check where the
     books actually post lines; jmanasco1 found its model calibrated on all players but not on the priced ones).
  2. Location encompassing (continuous outcomes, more power than Brier on a binary): market-implied median
     m_mkt = L + (p_nv - 0.5) / f_e(L), where f_e is the engine's own density at the line; then
     (actual - m_mkt) = a + beta * (engine median - m_mkt). beta = 0: the engine's disagreement carries nothing; beta = 1:
     the engine is right where it disagrees. CI from a bootstrap over games.
  3. Probability encompassing: logit P(over) = a + b1*logit(p_nv) + b2*logit(p_engine); b2 with a game bootstrap CI.
  4. Disagreement bands (PriorLine's table): mean |actual - engine median| vs |actual - m_mkt| by size of the gap.
Run: python -I research/backtests/D1_reallines.py   (writes research/backtests/D1_reallines.json)
"""
import glob
import json
import pathlib
import re
import sys

import numpy as np
import pandas as pd
from scipy.optimize import minimize

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from pickcheck.nfl import yards as Y  # noqa: E402  (read-only use)

DATA = str(ROOT / "data" / "nfl")
OUT = pathlib.Path(__file__).with_suffix(".json")
NSIM = 6000
MK = {"player_reception_yds": "recyd", "player_receptions": "rec"}
TEAM = {"Arizona Cardinals": "ARI", "Atlanta Falcons": "ATL", "Baltimore Ravens": "BAL", "Buffalo Bills": "BUF",
        "Carolina Panthers": "CAR", "Chicago Bears": "CHI", "Cincinnati Bengals": "CIN", "Cleveland Browns": "CLE",
        "Dallas Cowboys": "DAL", "Denver Broncos": "DEN", "Detroit Lions": "DET", "Green Bay Packers": "GB",
        "Houston Texans": "HOU", "Indianapolis Colts": "IND", "Jacksonville Jaguars": "JAX", "Kansas City Chiefs": "KC",
        "Los Angeles Rams": "LA", "Los Angeles Chargers": "LAC", "Las Vegas Raiders": "LV", "Miami Dolphins": "MIA",
        "Minnesota Vikings": "MIN", "New England Patriots": "NE", "New Orleans Saints": "NO", "New York Giants": "NYG",
        "New York Jets": "NYJ", "Philadelphia Eagles": "PHI", "Pittsburgh Steelers": "PIT", "Seattle Seahawks": "SEA",
        "San Francisco 49ers": "SF", "Tampa Bay Buccaneers": "TB", "Tennessee Titans": "TEN",
        "Washington Commanders": "WAS"}


def norm(s):
    s = str(s).lower().replace(".", "").replace("'", "")
    s = re.sub(r"\b(jr|sr|ii|iii|iv|v)\b", "", s)
    return re.sub(r"[^a-z]", "", s)


W, SN, g, pl = Y.load(2016, 2026, DATA)
pg = Y.player_games(W, SN)
tg = Y.team_games(pg, g)
g26 = g[g.season == 2026][["game_id", "week", "gameday", "home_team", "away_team"]]
act = pg[pg.season == 2026][["game_id", "player_id", "player_display_name", "receptions", "receiving_yards"]].copy()
act["key"] = act.player_display_name.map(norm)


def attach_games(df, kick_col):
    df = df.merge(g26, left_on=["home_ab", "away_ab"], right_on=["home_team", "away_team"], how="left")
    df["dd"] = (pd.to_datetime(df.gameday).dt.tz_localize("UTC") - df[kick_col].dt.floor("D")).dt.days.abs()
    df = df[df.dd <= 2]
    df = df.merge(act, on=["game_id", "key"], how="inner")
    df["y"] = np.where(df.mk == "rec", df.receptions, df.receiving_yards).astype(float)
    return df


# ------------------------------------------------------------------ closes (PropLine sample)
d = json.loads((ROOT / "research" / "data_cache" / "A1_propline_cc_sample" / "nfl-propline-graded-14d-compact.json").read_text())
Cl = pd.DataFrame(d["rows"]).drop(columns=["player_id"], errors="ignore")   # source ids are not GSIS
Cl["mk"] = Cl.market.map(MK)
Cl["home_ab"], Cl["away_ab"] = Cl.home_team.map(TEAM), Cl.away_team.map(TEAM)
Cl["kick"] = pd.to_datetime(Cl.commence_time, utc=True)
Cl["key"] = Cl.player.map(norm)
Cl = attach_games(Cl[Cl.mk.notna()], "kick")
Cl = Cl.rename(columns={"line": "L", "novig_p_over": "p_nv"})[["game_id", "week", "player_id", "mk", "L", "p_nv", "y"]]
Cl["sample"] = "close"

# ------------------------------------------------------------------ mid-week (azcal snapshots): modal line, no-vig mean at it
fs = sorted(glob.glob(str(ROOT / "research" / "data_cache" / "A1_gh_2026_props" / "azcal_props_2026_w*.csv")))
Q = pd.concat([pd.read_csv(f) for f in fs], ignore_index=True)
Q = Q[Q.market.isin(MK)].copy()
Q["snap"], Q["kick"] = pd.to_datetime(Q.snap_ts, utc=True), pd.to_datetime(Q.commence, utc=True)
Q = Q[Q.snap < Q.kick]
Q = Q[Q.snap == Q.groupby(["event_id", "book", "market", "player"]).snap.transform("max")]
Q["outcome"] = Q.outcome.str.lower()
pv = Q.pivot_table(index=["event_id", "home", "away", "kick", "book", "market", "player", "point"], columns="outcome",
                   values="price_dec", aggfunc="first").reset_index().dropna(subset=["over", "under"])
pv["p_nv"] = (1 / pv.over) / (1 / pv.over + 1 / pv.under)
pv["dist"] = (pv.p_nv - 0.5).abs()
pv = pv.sort_values("dist").drop_duplicates(["event_id", "book", "market", "player"])


def modal(gr):
    cnt = gr.point.value_counts()
    top = cnt[cnt == cnt.max()].index.to_series()
    m = float(top.iloc[(top - gr.point.median()).abs().argsort().iloc[0]])
    return pd.Series(dict(L=m, p_nv=float(gr[gr.point == m].p_nv.mean()), n_books=int(len(gr))))


Mw = pv.groupby(["event_id", "home", "away", "kick", "market", "player"]).apply(modal, include_groups=False).reset_index()
Mw["mk"] = Mw.market.map(MK)
Mw["home_ab"], Mw["away_ab"] = Mw.home.map(TEAM), Mw.away.map(TEAM)
Mw["key"] = Mw.player.map(norm)
Mw = attach_games(Mw, "kick")[["game_id", "week", "player_id", "mk", "L", "p_nv", "y"]]
Mw["sample"] = "midweek"
A = pd.concat([Cl, Mw], ignore_index=True)
A = A[A.p_nv.between(0.02, 0.98)].reset_index(drop=True)

# ------------------------------------------------------------------ engine sims per week (as validate())
league = Y.league_priors(pg, tg, list(range(2022, 2026)))
coef = Y.fit_volume(Y.volume_rows(pg, tg, list(range(2022, 2026)), league))
K = Y.fit_dispersion(pg, tg, list(range(2023, 2026)), league, coef)
D = Y.play_dists(DATA, range(2019, 2026), Y.pos_map(pl))
rng = np.random.default_rng(41)
SIMS = {}
for wk in sorted(A.week.unique()):
    X, team = Y.features(pg[pg.season.between(2025, 2026)], tg, 2026, int(wk), league)
    gw = tg[(tg.season == 2026) & (tg.week == wk)][["team", "opponent_team", "spread", "total"]].drop_duplicates("team")
    P = Y.project(X, team, gw, coef, league)
    P = P[P.player_id.isin(set(A[A.week == wk].player_id))]
    for r in P.to_dict("records"):
        s = Y.simulate(r, D, K, rng, NSIM)
        for mk in ("rec", "recyd"):
            if mk in s:
                SIMS[(int(wk), r["player_id"], mk)] = np.sort(s[mk])
    print("week", wk, "done", flush=True)
A = A[[k in SIMS for k in zip(A.week.astype(int), A.player_id, A.mk)]].reset_index(drop=True)
S = [SIMS[k] for k in zip(A.week.astype(int), A.player_id, A.mk)]
A["e_med"] = [float(np.median(s)) for s in S]
A["e_mean"] = [float(s.mean()) for s in S]
A["p_eng"] = [float((s > L).mean()) for s, L in zip(S, A.L)]
rr = np.random.default_rng(5)
A["pit"] = [float((s < y).mean() + rr.random() * (s == y).mean()) for s, y in zip(S, A.y)]


def dens(s, L, mk):
    h = 0.5 if mk == "rec" else 5.0            # receptions: one whole catch either side of a .5 line; yards: +-5
    lo, hi = (L - 1.0, L + 1.0) if mk == "rec" else (L - h, L + h)
    return max(float(((s > lo) & (s <= hi)).mean()) / (hi - lo), 1e-3)


A["f_e"] = [dens(s, L, mk) for s, L, mk in zip(S, A.L, A.mk)]
A["m_mkt"] = A.L + (A.p_nv - 0.5) / A.f_e
A = A[A.y != A.L].copy()
A["over"] = (A.y > A.L).astype(float)


def boot(df, fn, n=1000, seed=9):
    r = np.random.default_rng(seed)
    gids = df.game_id.unique()
    by = {gid: ix for gid, ix in df.groupby("game_id").indices.items()}
    vals = []
    for _ in range(n):
        ix = np.concatenate([by[gid] for gid in r.choice(gids, len(gids))])
        vals.append(fn(df.iloc[ix]))
    return [round(float(np.percentile(vals, 2.5)), 3), round(float(np.percentile(vals, 97.5)), 3)]


def beta_disagree(df):
    x = (df.e_med - df.m_mkt).values; y = (df.y - df.m_mkt).values
    X = np.c_[np.ones(len(x)), x]
    return float(np.linalg.lstsq(X, y, rcond=None)[0][1])


def logit(p):
    p = np.clip(p, 0.01, 0.99)
    return np.log(p / (1 - p))


def b2_logit(df):
    X = np.c_[np.ones(len(df)), logit(df.p_nv.values), logit(df.p_eng.values)]
    y = df.over.values
    f = lambda b: -np.mean(y * (X @ b) - np.log1p(np.exp(X @ b)))
    return minimize(f, [0, 1, 0], method="BFGS").x


res = {"n_rows": int(len(A)), "by": {}}
for (smp, mk), gr in A.groupby(["sample", "mk"]):
    gr = gr.reset_index(drop=True)
    p = gr.pit.values
    b = b2_logit(gr)
    gap = (gr.e_med - gr.m_mkt).abs()
    bands = pd.qcut(gap, 4, duplicates="drop")
    band_tab = []
    for bb, x in gr.groupby(bands, observed=True):
        band_tab.append(dict(band=str(bb), n=int(len(x)), mean_gap=round(float((x.e_med - x.m_mkt).abs().mean()), 2),
                             err_engine_median=round(float((x.y - x.e_med).abs().mean()), 2),
                             err_market_median=round(float((x.y - x.m_mkt).abs().mean()), 2),
                             engine_side_wins=round(float(np.mean(np.sign(x.e_med - x.m_mkt) == np.sign(x.y - x.m_mkt))), 3)))
    res["by"][f"{smp} {mk}"] = dict(
        n=int(len(gr)), games=int(gr.game_id.nunique()),
        pit_mean=round(float(p.mean()), 3), cover50=round(float(((p > .25) & (p < .75)).mean()), 3), cover90=round(float(((p > .05) & (p < .95)).mean()), 3),
        mean_actual=round(float(gr.y.mean()), 2), mean_engine_mean=round(float(gr.e_mean.mean()), 2),
        median_line_minus_engine_median=round(float((gr.L - gr.e_med).median()), 2),
        median_mkt_median_minus_engine_median=round(float((gr.m_mkt - gr.e_med).median()), 2),
        mae_engine_median=round(float((gr.y - gr.e_med).abs().mean()), 3), mae_market_median=round(float((gr.y - gr.m_mkt).abs().mean()), 3),
        beta_disagreement=round(beta_disagree(gr), 3), beta_ci95_by_game=boot(gr, beta_disagree),
        logit_b1_market=round(float(b[1]), 3), logit_b2_engine=round(float(b[2]), 3),
        logit_b2_ci95_by_game=boot(gr, lambda x: float(b2_logit(x)[2]), n=300),
        brier_engine=round(float(np.mean((gr.p_eng - gr.over) ** 2)), 4), brier_market=round(float(np.mean((gr.p_nv - gr.over) ** 2)), 4),
        disagreement_quartiles=band_tab)
    print(smp, mk, json.dumps(res["by"][f"{smp} {mk}"])[:600], flush=True)
allr = A.reset_index(drop=True)
res["all"] = dict(n=int(len(allr)), beta_disagreement=round(beta_disagree(allr), 3), beta_ci95_by_game=boot(allr, beta_disagree),
                  pit_mean=round(float(allr.pit.mean()), 3))
OUT.write_text(json.dumps(res, indent=1))
print(json.dumps(res["all"]))
