"""Does taking the model's standing lean against the books out of its chances help?   (pickcheck/lean.py)

Run from the repo root:  python research/lean_tests.py      (about 20 s, no credits)

1. Every graded real line: the lean for a line uses prices only (that slate's lines, plus the two weeks before it at half
   weight), never a result, so nothing here is fit to what happened. Lines in one game move together, so the range comes
   from resampling whole games.
2. A clean test: research/newmodel_20261221.json holds the Dec 21, 2026 board's old and new chances (new = the daily
   self-check of nba/selfcheck.py plus the lean), saved at 11:45 PM ET that night, before any of those lines was graded.
"""
import json
import sys

import numpy as np
import pandas as pd

sys.path.insert(0, ".")
from pickcheck import lean as LN
from pickcheck.grade import grade_scans

br = lambda p, y: float(np.mean((np.asarray(p, float) - np.asarray(y, float)) ** 2))
G = grade_scans()
G["raw"] = G["raw"].fillna(G["model"]).astype(float)          # the untouched model chance (scans before Dec 22 have only that)
G = G[G.market.notna()].reset_index(drop=True)
gap = np.array([max(-LN.CAP, min(LN.CAP, LN._lg(a) - LN._lg(b))) for a, b in zip(G.raw, G.market)])
day = pd.to_datetime(G.date)
new = G.raw.values.copy()
for (sp, dt, st), ix in G.groupby(["sport", "date", "stat"]).groups.items():
    if st == "atd":
        continue
    i, d0 = np.asarray(ix), pd.Timestamp(dt)
    h = ((G.sport == sp) & (G.stat == st) & (day < d0) & (day >= d0 - pd.Timedelta(days=LN.HIST_DAYS))).values
    lean = (gap[i].sum() + LN.HIST_W * gap[h].sum()) / (len(i) + LN.HIST_W * h.sum() + LN.K)
    new[i] = [LN.shift(p, lean) for p in G.raw.values[i]]
G["new"] = new
rng, out = np.random.default_rng(1), dict(date="2026-12-22", lines=len(G), sports={})
for sp, x in G.groupby("sport"):
    d = (x.raw - x.y) ** 2 - (x.new - x.y) ** 2
    g = x.assign(d=d).groupby(["date", "game"]).d.agg(["sum", "size"]).values
    v = g[rng.integers(0, len(g), (4000, len(g)))]
    v = v[:, :, 0].sum(1) / v[:, :, 1].sum(1)
    out["sports"][sp] = dict(lines=len(x), games=len(g), first=str(x.date.min()), last=str(x.date.max()), raw=round(br(x.raw, x.y), 4), lean_out=round(br(x.new, x.y), 4),
                             books=round(br(x.market, x.y), 4), better_in=round(float((v > 0).mean()), 3))
    print(f"{sp}: {len(x)} lines, Brier {br(x.raw, x.y):.4f} -> {br(x.new, x.y):.4f} with the lean out (books {br(x.market, x.y):.4f}); better in {(v > 0).mean():.0%} of game resamples")
try:
    F = json.load(open("research/newmodel_20261221.json"))
    y = {(z.player, z.stat, z.line): z.y for z in G[(G.sport == "nba") & (G.date == "2026-12-21")].itertuples()}
    r = [(o, n, m, y[(p, s, l)]) for p, s, l, o, n, m in F["lines"] if (p, s, l) in y]
    if r:
        o, n, m, h = (np.array(c, float) for c in zip(*r))
        out["dec21"] = dict(lines=len(r), old=round(br(o, h), 4), new=round(br(n, h), 4), books=round(br(m, h), 4))
        print(f"Dec 21 NBA board, saved before grading: {len(r)} lines, old {br(o, h):.4f}, new {br(n, h):.4f}, books {br(m, h):.4f}")
    else:
        print("Dec 21 NBA board: not graded yet")
except FileNotFoundError:
    pass
json.dump(out, open("research/lean_results.json", "w"), indent=1)
