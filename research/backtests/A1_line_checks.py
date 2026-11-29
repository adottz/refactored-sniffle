"""A1: two checks on what a real sportsbook line would change.

(1) Stand-in line vs skew. Every prop record in this repo is scored at a stand-in line = the player's average so far
    (to .5). Yardage is right-skewed, so an average sits above the median and the over should hit < 50%. If so, part of
    the engine's Brier gain over a coin flip is just knowing the skew, which a book line (closer to the median) removes.
    Reports, per market and season: over rate at the stand-in line, Brier of a constant equal to the base rate fit on
    the OTHER seasons (no look-ahead), engine Brier, coin flip 0.25.

(2) A tiny real-line sample: FanDuel 2025 week 2 main lines at kickoff-60 min, captured from The Odds API historical
    endpoint by a public repo (research/data_cache/snapjudgment_fd_quotes_2025/quotes_2025_w02.ndjson). Joined to the
    engine's walk-forward rows (data/nfl/yards_validation.pkl) by season, week, normalised name and market.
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
piv = Q.pivot_table(index=["season", "week", "key", "mk", "line"], columns="side", values="price", aggfunc="first").reset_index()
piv = piv.dropna(subset=["over", "under"])


def imp(a):
    a = float(a)
    return 100 / (a + 100) if a > 0 else -a / (-a + 100)


piv["p_over_nv"] = [imp(o) / (imp(o) + imp(u)) for o, u in zip(piv.over, piv.under)]
piv["hold"] = [imp(o) + imp(u) - 1 for o, u in zip(piv.over, piv.under)]
W = V[(V.season == 2025) & (V.week == 2)].copy()
W["key"] = W.name.map(norm)
J = piv.merge(W, on=["season", "week", "key", "mk"], how="inner", suffixes=("_fd", ""))
J = J.rename(columns={"line_fd": "fd_line", "line": "standin_line"})
J = J[J.actual != J.fd_line].copy()
J["over"] = (J.actual > J.fd_line).astype(float)
J["p_engine"] = [1 - np.interp(L, np.asarray(q), QS, left=0.0, right=1.0) for q, L in zip(J.q, J.fd_line)]
part2 = {"quotes_two_way": int(len(piv)), "joined_no_push": int(len(J)), "by_market": {}}
for mk, g in J.groupby("mk"):
    part2["by_market"][mk] = {
        "n": int(len(g)),
        "fd_line_minus_standin_median": round(float((g.fd_line - g.standin_line).median()), 2),
        "fd_line_minus_engine_median_median": round(float((g.fd_line - g.med).median()), 2),
        "fd_line_minus_engine_mean_median": round(float((g.fd_line - g["mean"]).median()), 2),
        "over_rate_at_fd_line": round(float(g.over.mean()), 3),
        "brier_engine_at_fd_line": round(float(((g.p_engine - g.over) ** 2).mean()), 4),
        "brier_fd_novig": round(float(((g.p_over_nv - g.over) ** 2).mean()), 4),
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
    "caveat": "one week (2025 wk 2), one book, kickoff-60 snapshot; far too small to judge skill",
}
res["fanduel_2025_wk2"] = part2
OUT.write_text(json.dumps(res, indent=1))
print(json.dumps(res, indent=1))
