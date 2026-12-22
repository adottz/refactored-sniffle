"""The YES rule and the real chance (Dec 22, 2026).      python research/yes_rule_tests.py

Every graded book line (logs/scans): the books' no-vig chance, the model's (as the app states it now: pickcheck.lean.history),
and what happened. 1) hit rates by what each voice says; 2) is the real chance (3 parts books, 1 part model) honest at each
level; 3) the test written down before grading (yes_rule_prereg_20261222.json): the Dec 21, 2026 NBA board, with the model's
chances saved that night in newmodel_20261221.json; 4) a correction by stat from past results, which made things worse."""
import json
import sys

import numpy as np
import pandas as pd

sys.path.insert(0, ".")
from pickcheck import lean as LN
from pickcheck.grade import grade_scans
from pickcheck.pricing import blend

rng = np.random.default_rng(0)


def view(G):
    G = G[G.market.notna() & (G.stat != "atd")].reset_index(drop=True)
    G["real"] = [blend(a, b) for a, b in zip(G["mod"], G.market)]
    ov = G.real >= .5
    for n, c in (("p", "real"), ("k", "market"), ("m", "mod"), ("h", "y")):
        G[n] = np.where(ov, G[c], 1 - G[c])
    return G


def say(lab, x):
    if not len(x):
        return print(f"  {lab}: none")
    g = x.groupby(["date", "game"]).h.agg(["sum", "size"]).values
    b = g[rng.integers(0, len(g), (3000, len(g)))]
    b = b[:, :, 0].sum(1) / b[:, :, 1].sum(1)
    print(f"  {lab}: {int(x.h.sum())} of {len(x)} hit ({x.h.mean():.1%}; said {x.p.mean():.1%}; 90% range {np.quantile(b, .05):.0%}-{np.quantile(b, .95):.0%})")


G = grade_scans()
G["mod"] = LN.history(G)
old = view(G[~((G.sport == "nba") & (G.date == "2026-12-21"))])
print(f"{len(old)} graded lines, {old.date.min()} to {old.date.max()}")
for sp in ("nba", "nfl"):
    x = old[old.sport == sp]
    print(sp)
    say("both at 55%+ (YES now)", x[(x.k >= .55) & (x.m >= .55)])
    say("books 55%+, model 60%+ (YES before)", x[(x.k >= .55) & (x.m >= .60)])
    say("books 55%+, model under 50%", x[(x.k >= .55) & (x.m < .50)])
    say("model 60%+, books under 55%", x[(x.k < .55) & (x.m >= .60)])
print("the real chance, both sports")
for lo, hi in ((.5, .53), (.53, .56), (.56, .60), (.60, .64), (.64, 1)):
    say(f"{lo:.0%}-{hi:.0%}", old[(old.p >= lo) & (old.p < hi)])
F = json.load(open("research/newmodel_20261221.json"))
new = {(p, s, l): n for p, s, l, _, n, _ in F["lines"]}
d = G[(G.sport == "nba") & (G.date == "2026-12-21")].copy()
if len(d):
    d["mod"] = [new.get((r.player, r.stat, r.line)) for r in d.itertuples()]
    d = view(d[d["mod"].notna()])
    print(f"the test written down before grading: Dec 21 NBA board, {len(d)} lines")
    say("both at 55%+ (YES now)", d[(d.k >= .55) & (d.m >= .55)])
    say("  without the paused kind (assists unders)", d[(d.k >= .55) & (d.m >= .55) & ~((d.stat == "ast") & (d.real < .5))])
    say("books 55%+, model 60%+ (YES before)", d[(d.k >= .55) & (d.m >= .60)])
    br = lambda p: float(((p - d.y) ** 2).mean())
    print(f"  Brier: real chance {br(d.real):.4f}, books {br(d.market):.4f}, model {br(d['mod']):.4f}")
else:
    print("Dec 21 NBA board: box scores not in yet")
