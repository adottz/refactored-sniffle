"""D2: Benjamini-Hochberg on the house's historical NFL prop tests, with empirical null p-values.

Reads research/backtests/D_multiple_testing.json (run D_multiple_testing.py first). For each historical stage-1 pass,
p = share of 1,000 pure-noise features (five types, house baseline) whose min(gain_a, gain_b) >= the real feature's
min gain (floored at 1/1001). Every historical test that did not pass stage 1 is given p = 1 (it can't be selected
anyway). m = all historical market-tests. Reports which passes survive BH at q = 0.05 / 0.10 / 0.20, and which of
the LIVE features (README) are among them.
Output: research/backtests/D_multiple_testing_bh.json
"""
import json
import pathlib

import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
d = json.loads((HERE / "D_multiple_testing.json").read_text())
rows = d["historical_passes_vs_null"]
m = d["historical"]["total_tests"]
LIVE = {("Snap-share trend (last 2 vs season)", "recyd"), ("Snap-share trend (last 2 vs season)", "rec"),
        ("Snap-share trend (last 2 vs season)", "rushyd"), ("Vacated targets (teammates out)", "recyd"),
        ("Vacated targets (teammates out)", "rec"), ("Vacated carries (backfield teammates out)", "rushyd"),
        ("Opponent blitz rate (FTN)", "passyd"), ("Team play-action rate (FTN)", "passyd"),
        ("QB change (new starter vs last game)", "passyd"), ("Team no-huddle rate (FTN)", "passyd"),
        ("Coming off a bye", "rushyd")}
p = np.array([max(r["null_tail_share"], 1 / 1001) for r in rows])
order = np.argsort(p)
out = {"m_tests": m, "n_stage1_passes_graded": len(rows), "bh": {}}
for q in (0.05, 0.10, 0.20):
    k = 0
    for rank, i in enumerate(order, start=1):
        if p[i] <= rank / m * q:
            k = rank
    keep = set(order[:k].tolist())
    out["bh"][str(q)] = dict(
        n_survive=k,
        survivors=[f"{rows[i]['idea']} [{rows[i]['market']}]" for i in order[:k]],
        live_features_failing=[f"{rows[i]['idea']} [{rows[i]['market']}] p={p[i]:.3f}" for i in range(len(rows))
                               if (rows[i]["idea"], rows[i]["market"]) in LIVE and i not in keep])
(HERE / "D_multiple_testing_bh.json").write_text(json.dumps(out, indent=1))
print(json.dumps(out, indent=1))
