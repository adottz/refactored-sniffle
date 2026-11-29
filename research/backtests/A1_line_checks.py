"""A1: two checks on what a real sportsbook line would change.

(1) Stand-in line vs skew. Every prop record in this repo is scored at a stand-in line = the player's average so far
    (to .5). Yardage is right-skewed, so an average sits above the median and the over should hit < 50%. If so, part of
    the engine's Brier gain over a coin flip is just knowing the skew, which a book line (closer to the median) removes.
    Reports, per market and season: over rate at the stand-in line, Brier of a constant equal to the base rate fit on
    the OTHER seasons (no look-ahead), engine Brier, coin flip 0.25.

(2) A tiny real-line sample: FanDuel 2025 week 2 main lines at kickoff-60 min, captured from The Odds API historical
    endpoint by a public repo (research/data_cache/snapjudgment_fd_quotes_2025/quotes_2025_w02.ndjson). The engine is
    run for 2025 week 2 here (the walk-forward file starts at week 3) and joined by game, normalised name and market.
    Reports FanDuel line minus stand-in line, and Brier of engine / no-vig FanDuel / coin at the FanDuel line.
    One week, ~200 player-markets: a pipeline demonstration, not evidence of skill either way.

Output: research/backtests/A1_line_checks.json
"""
import json
import pathlib
import re

import numpy as np
import pandas as pd

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = pathlib.Path(__file__).with_suffix(".json")
QS = np.array([0.025, 0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50, 0.55, 0.60, 0.65, 0.70, 0.75,
               0.80, 0.85, 0.90, 0.95, 0.975])

V = pd.DataFrame(pd.read_pickle(ROOT / "data" / "nfl" / "yards_validation.pkl"))
V = V[["season", "week", "pid", "name", "pos", "mk", "actual", "med", "mean", "q", "line", "p_over_line"]].copy()
res = {}

# ---------------------------------------------------------------- (1) stand-in line skew
V1 = V[V.actual != V.line].copy()  # pushes excluded, as in production
V1["over"] = (V1.actual > V1.line).astype(float)
part1 = {}
for mk, g in V1.groupby("mk"):
    per = {}
    for s, h in g.groupby("season"):
        other = g[g.season != s]["over"].mean()
        per[int(s)] = {
            "n": int(len(h)),
            "over_rate": round(float(h.over.mean()), 3),
            "brier_constant_other_seasons": round(float(((other - h.over) ** 2).mean()), 4),
            "brier_engine": round(float(((h.p_over_line - h.over) ** 2).mean()), 4),
            "line_minus_engine_median": round(float((h.line - h.med).median()), 2),
        }
    allr = g.over.mean()
    part1[mk] = {
        "pooled_over_rate": round(float(allr), 3),
        "pooled_brier_engine": round(float(((g.p_over_line - g.over) ** 2).mean()), 4),
        "pooled_brier_constant_walkforward": round(float(np.mean([v["brier_constant_other_seasons"] for v in per.values()])), 4),
        "by_season": per,
    }
res["standin_line_skew"] = part1

# ---------------------------------------------------------------- (2) FanDuel 2025 week 2 sample
# The walk-forward file starts at week 3, so the engine is run here for 2025 week 2 exactly as in yards.validate()
# (fit on 2021-2024 / 2022-2024, features from games before the week, per-play pools 2019-2024 only).
import sys
sys.path.insert(0, str(ROOT))
from pickcheck.nfl import yards as Y  # noqa: E402  (read-only use)
DATA = str(ROOT / "data" / "nfl")
qpath = ROOT / "research" / "data_cache" / "snapjudgment_fd_quotes_2025" / "quotes_2025_w02.ndjson"
Q = pd.DataFrame([json.loads(l) for l in qpath.read_text().splitlines() if l.strip()])
MK = {"player_pass_yds": "passyd", "player_rush_yds": "rushyd", "player_reception_yds": "recyd",
      "player_receptions": "rec"}
Q["mk"] = Q.market.map(MK)


def norm(s):
    s = s.lower().replace(".", "").replace("'", "")
    s = re.sub(r"\b(jr|sr|ii|iii|iv|v)\b", "", s)
    return re.sub(r"[^a-z]", "", s)


Q["key"] = Q.player.map(norm)
piv = Q.pivot_table(index=["season", "week", "game_id", "key", "mk", "line"], columns="side", values="price",
                    aggfunc="first").reset_index()
piv = piv.dropna(subset=["over", "under"])


def imp(a):
    a = float(a)
    return 100 / (a + 100) if a > 0 else -a / (-a + 100)


piv["p_over_nv"] = [imp(o) / (imp(o) + imp(u)) for o, u in zip(piv.over, piv.under)]
piv["hold"] = [imp(o) + imp(u) - 1 for o, u in zip(piv.over, piv.under)]

Wd, SN, gm, pl = Y.load(2016, 2025, DATA)
pg = Y.player_games(Wd, SN)
tg = Y.team_games(pg, gm)
S, WK = 2025, 2
league = Y.league_priors(pg, tg, list(range(S - 4, S)))
coef = Y.fit_volume(Y.volume_rows(pg, tg, list(range(S - 4, S)), league))
K = Y.fit_dispersion(pg, tg, list(range(S - 3, S)), league, coef)
Dd = Y.play_dists(DATA, range(2019, S), Y.pos_map(pl))
X, team = Y.features(pg[pg.season.between(S - 1, S)], tg, S, WK, league)
gw = tg[(tg.season == S) & (tg.week == WK)][["team", "opponent_team", "spread", "total"]].drop_duplicates("team")
P_ = Y.project(X, team, gw, coef, league)
act = pg[(pg.season == S) & (pg.week == WK)][["player_id", "team", "game_id", "player_display_name", "receptions",
                                              "receiving_yards", "rushing_yards", "passing_yards"]]
P_ = P_.merge(act, on=["player_id", "team"], how="inner", suffixes=("", "_act"))
NL = Y.naive_lines(pg, S, WK)
rng = np.random.default_rng(5)
rows = []
for r in P_.to_dict("records"):
    sims = Y.simulate(r, Dd, K, rng, 6000)
    for mk, sm in sims.items():
        a = {"rec": r["receptions_act"], "recyd": r["receiving_yards_act"], "rushyd": r["rushing_yards_act"],
             "passyd": r["passing_yards_act"]}[mk]
        rows.append(dict(game_id=r["game_id"], key=norm(r["player_display_name"]), mk=mk, actual=float(a),
                         standin=NL[mk].get(r["player_id"]), med=float(np.median(sm)), mean=float(sm.mean()), sims=sm))
E = pd.DataFrame(rows)
J = piv.merge(E, on=["game_id", "key", "mk"], how="inner")
J = J.rename(columns={"line": "fd_line"})
J = J[J.actual != J.fd_line].copy()
J["over"] = (J.actual > J.fd_line).astype(float)
J["p_engine"] = [float((s > L).mean()) for s, L in zip(J.sims, J.fd_line)]
J["p_engine_standin"] = [float((s > L).mean()) if L is not None and not np.isnan(L) else np.nan
                         for s, L in zip(J.sims, J.standin)]
J["over_standin"] = np.where(J.standin.notna(), (J.actual > J.standin).astype(float), np.nan)
part2 = {"quotes_two_way": int(len(piv)), "joined_no_push": int(len(J)), "by_market": {}}
for mk, g in J.groupby("mk"):
    gs = g[g.standin.notna() & (g.actual != g.standin)]
    part2["by_market"][mk] = {
        "n": int(len(g)),
        "fd_line_minus_standin_median": round(float((g.fd_line - g.standin).median()), 2),
        "fd_line_minus_engine_median_median": round(float((g.fd_line - g.med).median()), 2),
        "fd_line_minus_engine_mean_median": round(float((g.fd_line - g["mean"]).median()), 2),
        "over_rate_at_fd_line": round(float(g.over.mean()), 3),
        "brier_engine_at_fd_line": round(float(((g.p_engine - g.over) ** 2).mean()), 4),
        "brier_fd_novig": round(float(((g.p_over_nv - g.over) ** 2).mean()), 4),
        "brier_engine_at_standin_same_players": round(float(((gs.p_engine_standin - gs.over_standin) ** 2).mean()), 4),
        "mean_abs_gap_engine_vs_fd_novig": round(float((g.p_engine - g.p_over_nv).abs().mean()), 3),
        "median_hold": round(float(g.hold.median()), 4),
    }
g = J
part2["all"] = {
    "n": int(len(g)),
    "brier_engine_at_fd_line": round(float(((g.p_engine - g.over) ** 2).mean()), 4),
    "brier_fd_novig": round(float(((g.p_over_nv - g.over) ** 2).mean()), 4),
    "brier_coin": 0.25,
    "share_engine_gap_over_10pts": round(float(((g.p_engine - g.p_over_nv).abs() > 0.10).mean()), 3),
    "caveat": "one week (2025 wk 2), one book, kickoff-60 snapshot; far too small to judge skill; engine run here "
              "for week 2 (n_cur = 1, mostly last-season inputs)",
}
res["fanduel_2025_wk2"] = part2
OUT.write_text(json.dumps(res, indent=1))
print(json.dumps(res, indent=1))
