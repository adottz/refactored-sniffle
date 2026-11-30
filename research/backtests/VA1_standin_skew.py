"""VA1 (verifier): is the stand-in line's low over rate (and the engine's flattering record) mainly due to skew?

Uses the production walk-forward file data/nfl/yards_validation.pkl (2022-2025, weeks 3-18) read-only.
  1. Recompute A1 section 1a: over rate at the stand-in (player's average so far, floor + .5), engine Brier, and the
     Brier of a base-rate constant (a) leave-one-season-out, as A1 did, and (b) truly walk-forward (prior seasons only).
  2. Mechanism: over rate at the same window's MEDIAN (floor + .5, same rule as the stand-in) vs at the MEAN. If skew
     drives the low over rate, the over rate at the median line should be near 50%.
  3. Bettable subset (rows a book would plausibly list): recyd stand-in >= 20.5, rec >= 2.5, RB rushyd >= 30.5,
     passyd (starters only in the file). Share of the engine's gain over a coin that a base-rate constant captures.
Output: research/backtests/VA1_standin_skew.json
"""
import json
import pathlib
import sys

import numpy as np
import pandas as pd

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from pickcheck.nfl import yards as Y  # noqa: E402  (read-only use)

OUT = pathlib.Path(__file__).with_suffix(".json")
V = pd.DataFrame(pd.read_pickle(ROOT / "data" / "nfl" / "yards_validation.pkl"))
V = V[["season", "week", "pid", "pos", "mk", "actual", "line", "p_over_line", "med", "mean"]]
V = V[V.line.notna()].copy()

W, SN, g, pl = Y.load(2016, 2025, str(ROOT / "data" / "nfl"))
pg = Y.player_games(W, SN)
COLS = {"recyd": "receiving_yards", "rec": "receptions", "rushyd": "rushing_yards", "passyd": "passing_yards"}

# same window as naive_lines(): this season before the week if >= 2 games, else last season; median instead of mean
med_rows = []
for S in sorted(V.season.unique()):
    prev = pg[pg.season == S - 1].groupby("player_id")[list(COLS.values())].median()
    for Wk in sorted(V[V.season == S].week.unique()):
        cur = pg[(pg.season == S) & (pg.week < Wk)]
        c = cur.groupby("player_id")[list(COLS.values())].median()
        nc = cur.groupby("player_id").size()
        for mk, col in COLS.items():
            s = c[col].where(nc.reindex(c.index) >= 2).combine_first(prev[col])
            med_rows.append(pd.DataFrame({"season": S, "week": Wk, "pid": s.index, "mk": mk,
                                          "med_line": np.floor(s.values) + 0.5}))
M = pd.concat(med_rows, ignore_index=True)
V = V.merge(M, on=["season", "week", "pid", "mk"], how="left")


def brier(p, y):
    return float(np.mean((np.asarray(p, float) - np.asarray(y, float)) ** 2))


res = {"part1_recompute_1a": {}, "part2_mean_vs_median_line": {}, "part3_bettable": {}}
for mk, gr in V.groupby("mk"):
    x = gr[gr.actual != gr.line].copy()
    x["over"] = (x.actual > x.line).astype(float)
    loso, wf = [], []
    for s, h in x.groupby("season"):
        loso.append(brier(np.full(len(h), x[x.season != s].over.mean()), h.over))
        if (x.season < s).any():
            wf.append((len(h), brier(np.full(len(h), x[x.season < s].over.mean()), h.over),
                       brier(h.p_over_line, h.over)))
    eb = brier(x.p_over_line, x.over)
    wf_n = sum(a for a, _, _ in wf)
    res["part1_recompute_1a"][mk] = {
        "n": int(len(x)), "over_rate": round(float(x.over.mean()), 3), "brier_engine": round(eb, 4),
        "brier_const_leave_one_season_out_mean_of_seasons": round(float(np.mean(loso)), 4),
        "share_gain_from_base_rate_loso": round((0.25 - float(np.mean(loso))) / (0.25 - eb), 2),
        "walk_forward_2023_25": {"brier_const": round(sum(a * b for a, b, _ in wf) / wf_n, 4),
                                 "brier_engine": round(sum(a * c for a, _, c in wf) / wf_n, 4)},
    }
    # part 2: mean line vs median line, same rows where both exist
    y = gr[gr.med_line.notna()].copy()
    a = y[y.actual != y.line]
    b = y[y.actual != y.med_line]
    res["part2_mean_vs_median_line"][mk] = {
        "n": int(len(y)),
        "over_rate_at_mean_line": round(float((a.actual > a.line).mean()), 3),
        "over_rate_at_median_line": round(float((b.actual > b.med_line).mean()), 3),
        "median_of_mean_minus_median_line": round(float((y.line - y.med_line).median()), 2),
        "share_mean_line_above_median_line": round(float((y.line > y.med_line).mean()), 3),
    }

# part 4: a per-player "skew only" predictor with no engine: the share of the player's games in the stand-in's own
# window that went over the stand-in, shrunk toward the leave-one-season-out base rate (4 pseudo-games).
hr = []
for S in sorted(V.season.unique()):
    prev = pg[pg.season == S - 1]
    for Wk in sorted(V[V.season == S].week.unique()):
        cur = pg[(pg.season == S) & (pg.week < Wk)]
        nc = cur.groupby("player_id").size()
        use = set(nc[nc >= 2].index)
        win = pd.concat([cur[cur.player_id.isin(use)], prev[~prev.player_id.isin(use)]])
        rows = V[(V.season == S) & (V.week == Wk)]
        for mk, col in COLS.items():
            r = rows[rows.mk == mk][["pid", "line"]]
            w = win[["player_id", col]].merge(r, left_on="player_id", right_on="pid")
            w["o"] = (w[col] > w.line).astype(float)
            a = w.groupby("pid").o.agg(["sum", "size"]).reset_index()
            a["season"], a["week"], a["mk"] = S, Wk, mk
            hr.append(a)
H = pd.concat(hr, ignore_index=True).rename(columns={"sum": "k_over", "size": "n_win"})
V = V.merge(H, on=["season", "week", "pid", "mk"], how="left")
res["part4_player_skew_only"] = {}
for mk, gr in V.groupby("mk"):
    x = gr[(gr.actual != gr.line) & gr.n_win.notna()].copy()
    x["over"] = (x.actual > x.line).astype(float)
    ps = []
    for s, h in x.groupby("season"):
        base = x[x.season != s].over.mean()
        ps.append(pd.Series((h.k_over + 4 * base) / (h.n_win + 4), index=h.index))
    x["p_skew"] = pd.concat(ps)
    eb, sb = brier(x.p_over_line, x.over), brier(x.p_skew, x.over)
    res["part4_player_skew_only"][mk] = {"n": int(len(x)), "brier_engine": round(eb, 4),
                                         "brier_player_skew_only": round(sb, 4),
                                         "share_gain_from_player_skew": round((0.25 - sb) / (0.25 - eb), 2)}

THR = {"recyd": 20.5, "rec": 2.5, "rushyd": 30.5, "passyd": 0}
for mk, gr in V.groupby("mk"):
    x = gr[(gr.line >= THR[mk]) & (gr.actual != gr.line)].copy()
    if mk == "rushyd":
        x = x[x.pos == "RB"]
    x["over"] = (x.actual > x.line).astype(float)
    loso = []
    for s, h in x.groupby("season"):
        loso.append((len(h), brier(np.full(len(h), x[x.season != s].over.mean()), h.over)))
    cb = sum(n * b for n, b in loso) / sum(n for n, _ in loso)
    eb = brier(x.p_over_line, x.over)
    y = gr[(gr.line >= THR[mk]) & gr.med_line.notna()]
    if mk == "rushyd":
        y = y[y.pos == "RB"]
    b = y[y.actual != y.med_line]
    res["part3_bettable"][mk] = {
        "rule": f"stand-in >= {THR[mk]}" + (" and RB" if mk == "rushyd" else ""), "n": int(len(x)),
        "over_rate_at_standin": round(float(x.over.mean()), 3),
        "over_rate_at_median_line": round(float((b.actual > b.med_line).mean()), 3),
        "brier_engine": round(eb, 4), "brier_base_rate_const": round(cb, 4),
        "share_gain_from_base_rate": round((0.25 - cb) / (0.25 - eb), 2) if eb < 0.25 else None,
    }
OUT.write_text(json.dumps(res, indent=1))
print(json.dumps(res, indent=1))
