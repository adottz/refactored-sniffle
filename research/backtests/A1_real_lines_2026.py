"""A1: the engine and the stand-in line against REAL 2026 sportsbook prop lines (receiving yards, receptions).

Data: public snapshots of The Odds API event-odds endpoint committed to GitHub by azcal/mbm-nfl (data/odds/*.csv),
downloaded unchanged to research/data_cache/A1_gh_2026_props/. Books: DraftKings, FanDuel, BetMGM, BetRivers, Bovada,
BetOnline, Pinnacle. Markets: player_reception_yds, player_receptions. 2026 weeks 2, 5, 6, 7, 9, 11.
IMPORTANT: snapshots were taken 0-5 days before kickoff (mostly Tue-Thu for the Sunday slate), so these are
mid-week lines, NOT closing lines. Counts are small (one season, a few weeks): read the results as a direction and
as a pipeline check, not as proof.

What it measures (pushes at the line in question excluded):
  1. How the book line sits relative to the system's stand-in line (player's average so far, to .5) and to the
     engine's simulated median and mean.
  2. Over rate at the book line vs at the stand-in line (is the book line a median, the stand-in a mean?).
  3. Brier at the book line: engine v1 (no extras), no-vig consensus of books, no-vig Pinnacle, coin flip; and the
     engine's Brier at the stand-in line on the same player-games (the number the record table is built on).
  4. Per-book: hold, no-vig Brier at the book's own line, mean |line - consensus|.
Engine: pickcheck/nfl/yards.py functions imported read-only and run exactly as in its validate() loop
(fit on seasons before 2026, features from games before the week). Production code is not modified.
Output: research/backtests/A1_real_lines_2026.json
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
CACHE = ROOT / "research" / "data_cache" / "A1_gh_2026_props"
OUT = pathlib.Path(__file__).with_suffix(".json")
QS = np.array(Y.QS)
NSIM = 6000
TEAM = {"Arizona Cardinals": "ARI", "Atlanta Falcons": "ATL", "Baltimore Ravens": "BAL", "Buffalo Bills": "BUF",
        "Carolina Panthers": "CAR", "Chicago Bears": "CHI", "Cincinnati Bengals": "CIN", "Cleveland Browns": "CLE",
        "Dallas Cowboys": "DAL", "Denver Broncos": "DEN", "Detroit Lions": "DET", "Green Bay Packers": "GB",
        "Houston Texans": "HOU", "Indianapolis Colts": "IND", "Jacksonville Jaguars": "JAX", "Kansas City Chiefs": "KC",
        "Los Angeles Rams": "LA", "Los Angeles Chargers": "LAC", "Las Vegas Raiders": "LV", "Miami Dolphins": "MIA",
        "Minnesota Vikings": "MIN", "New England Patriots": "NE", "New Orleans Saints": "NO", "New York Giants": "NYG",
        "New York Jets": "NYJ", "Philadelphia Eagles": "PHI", "Pittsburgh Steelers": "PIT", "Seattle Seahawks": "SEA",
        "San Francisco 49ers": "SF", "Tampa Bay Buccaneers": "TB", "Tennessee Titans": "TEN",
        "Washington Commanders": "WAS"}
MK = {"player_reception_yds": "recyd", "player_receptions": "rec"}


def norm(s):
    s = str(s).lower().replace(".", "").replace("'", "")
    s = re.sub(r"\b(jr|sr|ii|iii|iv|v)\b", "", s)
    return re.sub(r"[^a-z]", "", s)


def imp(dec):
    return 1.0 / float(dec)


# ------------------------------------------------------------------ quotes
fs = sorted(glob.glob(str(CACHE / "azcal_props_2026_w*.csv")))
Q = pd.concat([pd.read_csv(f) for f in fs], ignore_index=True)
Q = Q[Q.market.isin(MK)].copy()
Q["snap"] = pd.to_datetime(Q.snap_ts, utc=True)
Q["kick"] = pd.to_datetime(Q.commence, utc=True)
Q = Q[Q.snap < Q.kick]
Q["hours_before"] = (Q.kick - Q.snap).dt.total_seconds() / 3600
# latest snapshot per event/book/market/player
last = Q.groupby(["event_id", "book", "market", "player"]).snap.transform("max")
Q = Q[Q.snap == last]
Q["outcome"] = Q.outcome.str.lower()
pv = Q.pivot_table(index=["event_id", "home", "away", "kick", "hours_before", "book", "market", "player", "point"],
                   columns="outcome", values="price_dec", aggfunc="first").reset_index().dropna(subset=["over", "under"])
pv["p_over_nv"] = [imp(o) / (imp(o) + imp(u)) for o, u in zip(pv.over, pv.under)]
pv["hold"] = [imp(o) + imp(u) - 1 for o, u in zip(pv.over, pv.under)]
# one line per book-player-market: the pair closest to even money
pv["dist"] = (pv.p_over_nv - 0.5).abs()
pv = pv.sort_values("dist").drop_duplicates(["event_id", "book", "market", "player"]).drop(columns="dist")
pv["mk"] = pv.market.map(MK)
pv["home_ab"] = pv.home.map(TEAM)
pv["away_ab"] = pv.away.map(TEAM)

# ------------------------------------------------------------------ games, weeks, actuals
W, SN, g, pl = Y.load(2016, 2026, DATA)
pg = Y.player_games(W, SN)
tg = Y.team_games(pg, g)
g26 = g[g.season == 2026][["game_id", "week", "gameday", "home_team", "away_team"]]
ev = pv[["event_id", "home_ab", "away_ab", "kick"]].drop_duplicates("event_id")
ev = ev.merge(g26, left_on=["home_ab", "away_ab"], right_on=["home_team", "away_team"], how="left")
ev["dd"] = (pd.to_datetime(ev.gameday).dt.tz_localize("UTC") - ev.kick.dt.floor("D")).dt.days.abs()
ev = ev[ev.dd <= 2].sort_values("dd").drop_duplicates("event_id")
pv = pv.merge(ev[["event_id", "game_id", "week"]], on="event_id", how="inner")
pv["key"] = pv.player.map(norm)

act = pg[pg.season == 2026][["game_id", "player_id", "player_display_name", "team", "position", "receptions",
                             "receiving_yards"]].copy()
act["key"] = act.player_display_name.map(norm)
pv = pv.merge(act, on=["game_id", "key"], how="inner")
pv["actual"] = np.where(pv.mk == "rec", pv.receptions, pv.receiving_yards)

# ------------------------------------------------------------------ engine + stand-in, per week
league = Y.league_priors(pg, tg, list(range(2022, 2026)))
coef = Y.fit_volume(Y.volume_rows(pg, tg, list(range(2022, 2026)), league))
K = Y.fit_dispersion(pg, tg, list(range(2023, 2026)), league, coef)
D = Y.play_dists(DATA, range(2019, 2026), Y.pos_map(pl))  # 2019-2025 only: no 2026 look-ahead
rng = np.random.default_rng(29)
eng = []
for wk in sorted(pv.week.unique()):
    X, team = Y.features(pg[pg.season.between(2025, 2026)], tg, 2026, int(wk), league)
    gw = tg[(tg.season == 2026) & (tg.week == wk)][["team", "opponent_team", "spread", "total"]].drop_duplicates("team")
    P = Y.project(X, team, gw, coef, league)
    want = set(pv[pv.week == wk].player_id)
    P = P[P.player_id.isin(want)]
    NL = Y.naive_lines(pg, 2026, int(wk))
    for r in P.to_dict("records"):
        sims = Y.simulate(r, D, K, rng, NSIM)
        for mk in ("rec", "recyd"):
            sm = sims[mk]
            eng.append(dict(week=int(wk), player_id=r["player_id"], mk=mk, standin=NL[mk].get(r["player_id"]),
                            e_mean=float(sm.mean()), e_med=float(np.median(sm)), q=np.quantile(sm, QS).tolist(),
                            sims=sm))
E = pd.DataFrame(eng)
pv = pv.merge(E, on=["week", "player_id", "mk"], how="inner")
pv["p_engine"] = [float((s > L).mean()) for s, L in zip(pv.sims, pv.point)]
pv["p_engine_standin"] = [float((s > L).mean()) if L is not None and not np.isnan(L) else np.nan
                          for s, L in zip(pv.sims, pv.standin)]
pv = pv.drop(columns=["sims"])


# ------------------------------------------------------------------ consensus per player-market
def consensus(gr):
    # modal line = the number most books post; ties broken by closeness to the median line (always a posted number)
    cnt = gr.point.value_counts()
    top = cnt[cnt == cnt.max()].index.to_series()
    med = gr.point.median()
    modal = float(top.iloc[(top - med).abs().argsort().iloc[0]])
    at = gr[gr.point == modal]
    return pd.Series(dict(cons_line=float(gr.point.median()), modal_line=float(modal), n_books=int(len(gr)),
                          n_at_modal=int(len(at)), p_cons_nv=float(at.p_over_nv.mean()) if len(at) else np.nan,
                          line_range=float(gr.point.max() - gr.point.min())))


C = pv.groupby(["event_id", "game_id", "week", "player_id", "mk"]).apply(consensus, include_groups=False).reset_index()
base = pv.drop_duplicates(["event_id", "player_id", "mk"])[
    ["event_id", "game_id", "week", "player_id", "player_display_name", "position", "mk", "actual", "standin", "e_mean",
     "e_med", "hours_before"]]
C = C.merge(base, on=["event_id", "game_id", "week", "player_id", "mk"])
eng_at = pv.drop_duplicates(["event_id", "player_id", "mk"]).set_index(["event_id", "player_id", "mk"])
sims_lookup = {(r.week, r.player_id, r.mk): r for r in E.itertuples()}
C["p_engine_modal"] = [float((sims_lookup[(w, p, m)].sims > L).mean()) for w, p, m, L in
                       zip(C.week, C.player_id, C.mk, C.modal_line)]
C["p_engine_standin"] = [float((sims_lookup[(w, p, m)].sims > L).mean()) if L is not None and not np.isnan(L) else np.nan
                         for w, p, m, L in zip(C.week, C.player_id, C.mk, C.standin)]


def brier(p, y):
    p, y = np.asarray(p, float), np.asarray(y, float)
    return float(np.mean((p - y) ** 2))


def boot_diff(a, b, y, clusters, n=2000, seed=3):
    """Bootstrap (by game) CI for Brier(a) - Brier(b)."""
    r = np.random.default_rng(seed)
    df = pd.DataFrame(dict(a=(np.asarray(a) - y) ** 2, b=(np.asarray(b) - y) ** 2, c=clusters))
    gsum = df.groupby("c")[["a", "b"]].sum()
    gn = df.groupby("c").size()
    ids = np.arange(len(gsum))
    out = []
    for _ in range(n):
        s = r.choice(ids, len(ids))
        out.append((gsum.a.values[s].sum() - gsum.b.values[s].sum()) / gn.values[s].sum())
    return [round(float(np.percentile(out, 2.5)), 4), round(float(np.percentile(out, 97.5)), 4)]


res = {"source": "azcal/mbm-nfl public Odds API snapshots, 2026 weeks " + ",".join(str(int(w)) for w in sorted(C.week.unique())),
       "snapshot_hours_before_kickoff_median": round(float(C.hours_before.median()), 1),
       "player_markets": int(len(C)), "games": int(C.game_id.nunique()), "by_market": {}}
for mk, gr in C.groupby("mk"):
    m = gr[gr.actual != gr.modal_line].copy()
    m["over"] = (m.actual > m.modal_line).astype(float)
    s = gr[(gr.actual != gr.standin) & gr.standin.notna()].copy()
    s["over_s"] = (s.actual > s.standin).astype(float)
    both = m[m.standin.notna() & (m.actual != m.standin)].copy()
    both["over_s"] = (both.actual > both.standin).astype(float)
    pin = pv[(pv.mk == mk) & (pv.book == "pinnacle")].copy()
    pin = pin[pin.actual != pin.point]
    pin["over"] = (pin.actual > pin.point).astype(float)
    res["by_market"][mk] = {
        "n": int(len(m)),
        "median_books_per_player": float(gr.n_books.median()),
        "share_books_disagree_on_line": round(float((gr.line_range > 0).mean()), 3),
        "book_line_minus_standin_median": round(float((gr.modal_line - gr.standin).median()), 2),
        "book_line_minus_engine_median_median": round(float((gr.modal_line - gr.e_med).median()), 2),
        "book_line_minus_engine_mean_median": round(float((gr.modal_line - gr.e_mean).median()), 2),
        "over_rate_at_book_line": round(float(m.over.mean()), 3),
        "over_rate_at_standin_line": round(float(s.over_s.mean()), 3),
        "brier_engine_at_book_line": round(brier(m.p_engine_modal, m.over), 4),
        "brier_consensus_novig": round(brier(m.p_cons_nv, m.over), 4),
        "brier_coin": 0.25,
        "brier_engine_minus_consensus_ci95_by_game": boot_diff(m.p_engine_modal.values, m.p_cons_nv.values,
                                                               m.over.values, m.game_id.values),
        "same_rows_brier_engine_at_standin": round(brier(both.p_engine_standin, both.over_s), 4),
        "same_rows_brier_engine_at_book_line": round(brier(both.p_engine_modal, both.over), 4),
        "same_rows_n": int(len(both)),
        "mean_abs_engine_minus_consensus": round(float((m.p_engine_modal - m.p_cons_nv).abs().mean()), 3),
        "pinnacle": {"n": int(len(pin)), "brier_novig_own_line": round(brier(pin.p_over_nv, pin.over), 4) if len(pin) else None},
    }
# ------------------------------------------------------------------ per book
books = {}
for bk, gr in pv.groupby("book"):
    gr = gr.merge(C[["event_id", "player_id", "mk", "cons_line", "modal_line", "n_books"]], on=["event_id", "player_id", "mk"])
    gr = gr[gr.n_books >= 3]
    nn = gr[gr.actual != gr.point].copy()
    nn["over"] = (nn.actual > nn.point).astype(float)
    books[bk] = {"n_quotes": int(len(gr)), "median_hold": round(float(gr.hold.median()), 4),
                 "mean_abs_line_minus_consensus_median": round(float((gr.point - gr.cons_line).abs().mean()), 3),
                 "brier_novig_own_line": round(brier(nn.p_over_nv, nn.over), 4),
                 "brier_engine_at_book_line": round(brier(nn.p_engine, nn.over), 4)}
res["by_book"] = books
# where engine and consensus disagree by 10+ points: who was right?
C2 = C[C.actual != C.modal_line].copy()
C2["over"] = (C2.actual > C2.modal_line).astype(float)
big = C2[(C2.p_engine_modal - C2.p_cons_nv).abs() >= 0.10]
res["engine_vs_market_disagree_10pts"] = {
    "n": int(len(big)),
    "engine_side_won_rate": round(float(((big.p_engine_modal > big.p_cons_nv) == (big.over == 1)).mean()), 3) if len(big) else None,
    "brier_engine": round(brier(big.p_engine_modal, big.over), 4) if len(big) else None,
    "brier_consensus": round(brier(big.p_cons_nv, big.over), 4) if len(big) else None,
}
res["all_markets_at_modal_line"] = {
    "n": int(len(C2)), "brier_engine": round(brier(C2.p_engine_modal, C2.over), 4),
    "brier_consensus_novig": round(brier(C2.p_cons_nv, C2.over), 4),
    "brier_engine_minus_consensus_ci95_by_game": boot_diff(C2.p_engine_modal.values, C2.p_cons_nv.values,
                                                           C2.over.values, C2.game_id.values),
    "engine_ge_60pct_n": int((C2.p_engine_modal >= 0.6).sum()),
    "engine_ge_60pct_over_hit": round(float(C2[C2.p_engine_modal >= 0.6].over.mean()), 3),
    "engine_le_40pct_n": int((C2.p_engine_modal <= 0.4).sum()),
    "engine_le_40pct_under_hit": round(float(1 - C2[C2.p_engine_modal <= 0.4].over.mean()), 3),
    "pinnacle_quotes_vs_fanduel_quotes": [int((pv.book == "pinnacle").sum()), int((pv.book == "fanduel").sum())],
}
blend = {}
for w in (0.0, 0.25, 0.5, 0.75, 1.0):
    p = w * C2.p_engine_modal + (1 - w) * C2.p_cons_nv
    blend[str(w)] = round(brier(p, C2.over), 4)
res["blend_weight_on_engine_brier_in_sample"] = blend
res["caveats"] = ["mid-week snapshots, not closing lines", "one season, 6 weeks, mostly receivers with 3+ books",
                  "engine v1 without the live extras (snap trend, vacated targets, weather)",
                  "blend weights are in-sample: illustration only"]
OUT.write_text(json.dumps(res, indent=1))
print(json.dumps(res, indent=1))
