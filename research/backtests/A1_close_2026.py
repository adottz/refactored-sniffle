"""A1: the engine against REAL 2026 CLOSING prop lines, and whether its leans predict the line move (model CLV).

Closing lines: PropLine graded player-props sample (CC BY 4.0; Hugging Face propline/graded-player-props-sample,
Kaggle andyt338/graded-player-props-mlb-nfl-23-sportsbooks), compacted to one two-way sportsbook main line per
player-market (preferred book: Bovada, Pinnacle, DK, FD, MGM, Fliff ...) by dmboynton56/sports-edge
(docs/analysis/nfl-propline-graded-14d-compact.json), downloaded unchanged to
research/data_cache/A1_propline_cc_sample/. Games 2026-09-17 .. 09-28 (2026 weeks 2-3). Each row has the pre-game
closing line and prices, the opening line, and the result. Markets: receiving yards, receptions.
Mid-week lines for the CLV check: azcal/mbm-nfl Odds API snapshots (research/data_cache/A1_gh_2026_props/), week 2,
Wed 2026-09-16 and Thu 09-17 (median line across books).

Measures (pushes and voids excluded):
  1. At the close: over rate, Brier of engine v1 (no extras) / no-vig close / coin; engine Brier at the stand-in line
     on the same player-games; close minus stand-in, minus engine median and mean.
  2. Opening -> close moves in the sample: share moved, and the result at the OPEN by move direction.
  3. Model CLV: where the engine leans over (P_over at the mid-week line > 0.55) or under (< 0.45), did the close move
     toward its side? Mean signed move (close - mid-week line, signed by the lean).
Engine: pickcheck/nfl/yards.py imported read-only, run as in validate(); per-play pools 2019-2025 only.
Output: research/backtests/A1_close_2026.json
"""
import glob
import json
import pathlib
import re
import sys

import numpy as np
import pandas as pd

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


def brier(p, y):
    return float(np.mean((np.asarray(p, float) - np.asarray(y, float)) ** 2))


def boot_diff(a, b, y, clusters, n=2000, seed=3):
    r = np.random.default_rng(seed)
    df = pd.DataFrame(dict(a=(np.asarray(a) - y) ** 2, b=(np.asarray(b) - y) ** 2, c=clusters))
    gs = df.groupby("c")[["a", "b"]].sum()
    gn = df.groupby("c").size().values
    ids = np.arange(len(gs))
    out = []
    for _ in range(n):
        s = r.choice(ids, len(ids))
        out.append((gs.a.values[s].sum() - gs.b.values[s].sum()) / gn[s].sum())
    return [round(float(np.percentile(out, 2.5)), 4), round(float(np.percentile(out, 97.5)), 4)]


# ------------------------------------------------------------------ closing sample
d = json.loads((ROOT / "research" / "data_cache" / "A1_propline_cc_sample" / "nfl-propline-graded-14d-compact.json").read_text())
C = pd.DataFrame(d["rows"]).rename(columns={"player_id": "src_player_id"})  # source ids are not GSIS
C["mk"] = C.market.map(MK)
C["home_ab"] = C.home_team.map(TEAM)
C["away_ab"] = C.away_team.map(TEAM)
C["kick"] = pd.to_datetime(C.commence_time, utc=True)
C["key"] = C.player.map(norm)

W, SN, g, pl = Y.load(2016, 2026, DATA)
pg = Y.player_games(W, SN)
tg = Y.team_games(pg, g)
g26 = g[g.season == 2026][["game_id", "week", "gameday", "home_team", "away_team"]]
C = C.merge(g26, left_on=["home_ab", "away_ab"], right_on=["home_team", "away_team"], how="left", suffixes=("", "_g"))
C["dd"] = (pd.to_datetime(C.gameday).dt.tz_localize("UTC") - C.kick.dt.floor("D")).dt.days.abs()
C = C[C.dd <= 2]
act = pg[pg.season == 2026][["game_id", "player_id", "player_display_name", "position", "receptions", "receiving_yards"]].copy()
act["key"] = act.player_display_name.map(norm)
C = C.merge(act, on=["game_id", "key"], how="inner")
C["actual_nfl"] = np.where(C.mk == "rec", C.receptions, C.receiving_yards)
agree = float((C.actual_nfl == C.actual).mean())

# ------------------------------------------------------------------ engine
league = Y.league_priors(pg, tg, list(range(2022, 2026)))
coef = Y.fit_volume(Y.volume_rows(pg, tg, list(range(2022, 2026)), league))
K = Y.fit_dispersion(pg, tg, list(range(2023, 2026)), league, coef)
D = Y.play_dists(DATA, range(2019, 2026), Y.pos_map(pl))
rng = np.random.default_rng(31)
SIMS, STAND = {}, {}
for wk in sorted(C.week.unique()):
    X, team = Y.features(pg[pg.season.between(2025, 2026)], tg, 2026, int(wk), league)
    gw = tg[(tg.season == 2026) & (tg.week == wk)][["team", "opponent_team", "spread", "total"]].drop_duplicates("team")
    P = Y.project(X, team, gw, coef, league)
    P = P[P.player_id.isin(set(C[C.week == wk].player_id))]
    NL = Y.naive_lines(pg, 2026, int(wk))
    for r in P.to_dict("records"):
        sims = Y.simulate(r, D, K, rng, NSIM)
        for mk in ("rec", "recyd"):
            SIMS[(int(wk), r["player_id"], mk)] = sims[mk]
            STAND[(int(wk), r["player_id"], mk)] = NL[mk].get(r["player_id"])
C = C[[k in SIMS for k in zip(C.week.astype(int), C.player_id, C.mk)]].copy()
C["standin"] = [STAND[k] for k in zip(C.week.astype(int), C.player_id, C.mk)]
C["e_med"] = [float(np.median(SIMS[k])) for k in zip(C.week.astype(int), C.player_id, C.mk)]
C["e_mean"] = [float(SIMS[k].mean()) for k in zip(C.week.astype(int), C.player_id, C.mk)]
C["p_engine"] = [float((SIMS[k] > L).mean()) for k, L in zip(zip(C.week.astype(int), C.player_id, C.mk), C.line)]
C["p_engine_standin"] = [float((SIMS[k] > L).mean()) if L is not None and not np.isnan(L) else np.nan
                         for k, L in zip(zip(C.week.astype(int), C.player_id, C.mk), C.standin)]

res = {"source": "PropLine CC BY 4.0 sample (one preferred-book close per player-market), 2026 weeks 2-3",
       "rows_joined": int(len(C)), "actual_matches_nflverse_share": round(agree, 3), "by_market": {}}
for mk, gr in C.groupby("mk"):
    m = gr[(gr.actual_nfl != gr.line)].copy()
    m["over"] = (m.actual_nfl > m.line).astype(float)
    s = m[m.standin.notna() & (m.actual_nfl != m.standin)].copy()
    s["over_s"] = (s.actual_nfl > s.standin).astype(float)
    o = gr[gr.opening_point.notna()].copy()
    o["move"] = o.line - o.opening_point
    om = o[(o.move != 0) & (o.actual_nfl != o.opening_point)]
    res["by_market"][mk] = {
        "n": int(len(m)), "games": int(m.game_id.nunique()),
        "books": {k: int(v) for k, v in m.book.value_counts().items()},
        "close_minus_standin_median": round(float((m.line - m.standin).median()), 2),
        "close_minus_engine_median_median": round(float((m.line - m.e_med).median()), 2),
        "close_minus_engine_mean_median": round(float((m.line - m.e_mean).median()), 2),
        "over_rate_at_close": round(float(m.over.mean()), 3),
        "over_rate_at_standin_same_rows": round(float(s.over_s.mean()), 3),
        "brier_engine_at_close": round(brier(m.p_engine, m.over), 4),
        "brier_novig_close": round(brier(m.novig_p_over, m.over), 4),
        "brier_coin": 0.25,
        "brier_engine_minus_close_ci95_by_game": boot_diff(m.p_engine.values, m.novig_p_over.values, m.over.values,
                                                           m.game_id.values),
        "same_rows_n": int(len(s)),
        "same_rows_brier_engine_at_standin": round(brier(s.p_engine_standin, s.over_s), 4),
        "same_rows_brier_engine_at_close": round(brier(s.p_engine, s.over), 4),
        "open_to_close_share_moved": round(float((o.move != 0).mean()), 3),
        "result_at_open_when_line_rose": {"n": int((om.move > 0).sum()),
                                          "over_rate": round(float((om[om.move > 0].actual_nfl > om[om.move > 0].opening_point).mean()), 3)},
        "result_at_open_when_line_fell": {"n": int((om.move < 0).sum()),
                                          "over_rate": round(float((om[om.move < 0].actual_nfl > om[om.move < 0].opening_point).mean()), 3)},
    }
allm = C[C.actual_nfl != C.line].copy()
allm["over"] = (allm.actual_nfl > allm.line).astype(float)
res["all"] = {"n": int(len(allm)), "brier_engine_at_close": round(brier(allm.p_engine, allm.over), 4),
              "brier_novig_close": round(brier(allm.novig_p_over, allm.over), 4),
              "brier_engine_minus_close_ci95_by_game": boot_diff(allm.p_engine.values, allm.novig_p_over.values,
                                                                 allm.over.values, allm.game_id.values),
              "engine_ge_60pct_n": int((allm.p_engine >= 0.6).sum()),
              "engine_ge_60pct_hit": round(float(allm[allm.p_engine >= 0.6].over.mean()), 3) if (allm.p_engine >= 0.6).any() else None,
              "engine_le_40pct_n": int((allm.p_engine <= 0.4).sum()),
              "engine_le_40pct_under_hit": round(float(1 - allm[allm.p_engine <= 0.4].over.mean()), 3) if (allm.p_engine <= 0.4).any() else None}

# ------------------------------------------------------------------ blend engine with the no-vig close (week split)
def best_w(df):
    ws = np.round(np.arange(0, 1.0001, 0.05), 2)
    sc = [brier(w * df.p_engine + (1 - w) * df.novig_p_over, df.over) for w in ws]
    return float(ws[int(np.argmin(sc))])


bl = {}
for fit_wk, test_wk in ((2, 3), (3, 2)):
    f, t = allm[allm.week == fit_wk], allm[allm.week == test_wk]
    w = best_w(f)
    bl[f"fit_wk{fit_wk}_test_wk{test_wk}"] = {
        "w_engine": w, "n_test": int(len(t)),
        "brier_test_blend": round(brier(w * t.p_engine + (1 - w) * t.novig_p_over, t.over), 4),
        "brier_test_market": round(brier(t.novig_p_over, t.over), 4),
        "brier_test_engine": round(brier(t.p_engine, t.over), 4)}
res["blend_week_split"] = bl

# ------------------------------------------------------------------ model CLV vs azcal mid-week lines (week 2)
cache = ROOT / "research" / "data_cache" / "A1_gh_2026_props"
Q = pd.concat([pd.read_csv(f) for f in sorted(glob.glob(str(cache / "azcal_props_2026_w2_2026091[67]*.csv")))])
Q = Q[Q.market.isin(MK)]
Q["outcome"] = Q.outcome.str.lower()
Q = Q[Q.snap_ts == Q.groupby(["event_id", "book", "market", "player"]).snap_ts.transform("max")]
pv = Q.pivot_table(index=["home", "away", "book", "market", "player", "point"], columns="outcome",
                   values="price_dec", aggfunc="first").reset_index().dropna(subset=["over", "under"])
pv["pn"] = (1 / pv.over) / (1 / pv.over + 1 / pv.under)
pv["dd"] = (pv.pn - 0.5).abs()
pv = pv.sort_values("dd").drop_duplicates(["home", "away", "book", "market", "player"])
mid = pv.groupby(["home", "away", "market", "player"]).point.median().rename("mid_line").reset_index()
mid["key"] = mid.player.map(norm)
mid["home_ab"] = mid.home.map(TEAM)
cl = C.merge(mid[["home_ab", "market", "key", "mid_line"]], on=["home_ab", "market", "key"], how="inner")
cl = cl[cl.week == 2].copy()
cl["p_mid"] = [float((SIMS[k] > L).mean()) for k, L in zip(zip(cl.week.astype(int), cl.player_id, cl.mk), cl.mid_line)]
cl["lean"] = np.where(cl.p_mid > 0.55, 1, np.where(cl.p_mid < 0.45, -1, 0))
cl["move"] = cl.line - cl.mid_line
lean = cl[cl.lean != 0]
res["model_clv_week2"] = {
    "n_joined": int(len(cl)), "n_with_lean": int(len(lean)),
    "share_close_moved_from_midweek": round(float((cl.move != 0).mean()), 3),
    "mean_signed_move_toward_engine_lean": round(float((lean.move * lean.lean).mean()), 3) if len(lean) else None,
    "share_moved_toward_lean": round(float(((lean.move * lean.lean) > 0).mean()), 3) if len(lean) else None,
    "share_moved_against_lean": round(float(((lean.move * lean.lean) < 0).mean()), 3) if len(lean) else None,
    "by_market": {mk: {"n": int(len(x)), "mean_signed_move": round(float((x.move * x.lean).mean()), 3)}
                  for mk, x in lean.groupby("mk")},
    "note": "mid-week = median line across books Wed/Thu; close = PropLine preferred book (books can differ)",
}
res["caveats"] = ["two weeks of one season", "one preferred book per player at the close (mostly Bovada/Pinnacle/DK)",
                  "engine v1 without live extras", "week 2-3 inputs lean on last season"]
OUT.write_text(json.dumps(res, indent=1))
print(json.dumps(res, indent=1))
