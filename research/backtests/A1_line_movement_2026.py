"""A1 (Q11): when do NFL prop lines appear during the week, and how much do they move before Sunday?

Data: public Odds API snapshots committed by azcal/mbm-nfl (research/data_cache/A1_gh_2026_props/), 2026:
  week 2: Tue 2026-09-15 19:24Z, Wed 09-16 19:56Z, Thu 09-17 18:48Z
  week 5: Wed 2026-10-07 17:04Z, Thu 10-08 20:29Z
Only games that kick off after the LAST snapshot of the week (the Sunday/Monday slate) are counted, so every
snapshot sees the same games. Markets: receiving yards, receptions. Books: DK, FD, MGM, BetRivers, Bovada,
BetOnline, Pinnacle. The snapshots stop on Thursday: this measures early-week posting and Tue/Wed -> Thu movement,
not movement into the close.
Also: does the early line's result follow the Tue/Wed -> Thu move? (over rate at the EARLY line, by move direction).
Output: research/backtests/A1_line_movement_2026.json
"""
import glob
import json
import pathlib
import re

import numpy as np
import pandas as pd

ROOT = pathlib.Path(__file__).resolve().parents[2]
CACHE = ROOT / "research" / "data_cache" / "A1_gh_2026_props"
OUT = pathlib.Path(__file__).with_suffix(".json")
WEEKS = {2: ["20260915T192457Z", "20260916T195648Z", "20260917T184800Z"],
         5: ["20261007T170450Z", "20261008T202938Z"]}


def norm(s):
    s = str(s).lower().replace(".", "").replace("'", "")
    s = re.sub(r"\b(jr|sr|ii|iii|iv|v)\b", "", s)
    return re.sub(r"[^a-z]", "", s)


def lines(df):
    """One main line per book-player-market in one snapshot: the over/under pair closest to even."""
    df = df.copy()
    df["outcome"] = df.outcome.str.lower()
    pv = df.pivot_table(index=["event_id", "commence", "home", "away", "book", "market", "player", "point"],
                        columns="outcome", values="price_dec", aggfunc="first").reset_index().dropna(subset=["over", "under"])
    pv["p_over_nv"] = (1 / pv.over) / (1 / pv.over + 1 / pv.under)
    pv["d"] = (pv.p_over_nv - 0.5).abs()
    return pv.sort_values("d").drop_duplicates(["event_id", "book", "market", "player"]).drop(columns="d")


stats = pd.read_parquet(ROOT / "data" / "nfl" / "stats_player_week_2026.parquet",
                        columns=["week", "season_type", "player_display_name", "receptions", "receiving_yards"])
stats = stats[stats.season_type == "REG"]
stats["key"] = stats.player_display_name.map(norm)
stats = stats.drop_duplicates(["week", "key"])

res = {}
moves_all = []
for wk, snaps in WEEKS.items():
    frames = {s: pd.read_csv(CACHE / f"azcal_props_2026_w{wk}_{s}.csv") for s in snaps}
    last_ts = pd.Timestamp(snaps[-1].replace("T", " ").replace("Z", ""), tz="UTC")
    L = {}
    for s, df in frames.items():
        df = df[pd.to_datetime(df.commence, utc=True) > last_ts]
        L[s] = lines(df)
    posted = {s: {bk: int(len(g)) for bk, g in L[s].groupby("book")} | {"all_books": int(len(L[s])),
              "events": int(L[s].event_id.nunique())} for s in snaps}
    a, b = L[snaps[0]], L[snaps[-1]]
    m = a.merge(b, on=["event_id", "book", "market", "player"], suffixes=("_early", "_thu"))
    m["move"] = m.point_thu - m.point_early
    m["dp"] = m.p_over_nv_thu - m.p_over_nv_early
    m["week"] = wk
    moves_all.append(m)
    per_mk = {}
    for mk, g in m.groupby("market"):
        per_mk[mk] = {"n_pairs": int(len(g)), "share_line_moved": round(float((g.move != 0).mean()), 3),
                      "median_abs_move_when_moved": round(float(g.move[g.move != 0].abs().median()), 2) if (g.move != 0).any() else 0.0,
                      "share_up": round(float((g.move > 0).mean()), 3), "share_down": round(float((g.move < 0).mean()), 3),
                      "share_price_only_moved_2pts": round(float(((g.move == 0) & (g.dp.abs() >= 0.02)).mean()), 3)}
    res[f"week_{wk}"] = {"snapshots": snaps, "posted_by_snapshot": posted, "early_to_thu": per_mk}

M = pd.concat(moves_all, ignore_index=True)
M["key"] = M.player.map(norm)
M = M.merge(stats, on=["week", "key"], how="inner")
M["actual"] = np.where(M.market == "player_receptions", M.receptions, M.receiving_yards)
d = M[(M.move != 0) & (M.actual != M.point_early)].copy()
d["over_early"] = (d.actual > d.point_early).astype(float)
res["early_line_result_by_move_direction"] = {
    "line_moved_up": {"n": int((d.move > 0).sum()), "over_rate_at_early_line": round(float(d[d.move > 0].over_early.mean()), 3)},
    "line_moved_down": {"n": int((d.move < 0).sum()), "over_rate_at_early_line": round(float(d[d.move < 0].over_early.mean()), 3)},
    "note": "book-player-market pairs (books counted separately, so players repeat); games 2026 wk 2 and 5 only",
}
# player-level (one row per player-market: consensus = median line across books)
pm = M.groupby(["week", "event_id", "key", "market"]).agg(early=("point_early", "median"), thu=("point_thu", "median"),
                                                          actual=("actual", "first")).reset_index()
pm["move"] = pm.thu - pm.early
q = pm[(pm.move != 0) & (pm.actual != pm.early)]
res["player_level_median_line"] = {
    "n_player_markets": int(len(pm)), "share_consensus_moved": round(float((pm.move != 0).mean()), 3),
    "up": {"n": int((q.move > 0).sum()), "over_rate_at_early_line": round(float((q[q.move > 0].actual > q[q.move > 0].early).mean()), 3)},
    "down": {"n": int((q.move < 0).sum()), "over_rate_at_early_line": round(float((q[q.move < 0].actual > q[q.move < 0].early).mean()), 3)},
}
OUT.write_text(json.dumps(res, indent=1))
print(json.dumps(res, indent=1))
