"""Phase 3 candidate (nfl-scout 2026-11-29): signed QB-quality change for pass catchers (and the QB's own passing yards).

Round 1 tested a binary "new starter vs last game" flag: it helped passing yards and failed for receivers in both
directions. A binary flag can't tell an upgrade from a downgrade. This test uses a signed number instead:

  delta = Q(starter this game) - exp-weighted Q(the team's starters in its earlier games this season)

where Q is the QB's EPA per dropback on all his dropbacks BEFORE this game (this season at weight 1, last season 0.6, the one
before 0.36), shrunk toward a backup-level prior (PRIOR) with K dropbacks of prior weight. The weights over the team's
earlier games follow the engine's share decay (0.92 per game). Factor = exp(delta), and the engine's distribution is scaled
by factor^b (house harness: b fit on 2022-23 and scored on 2024-25, then the reverse; Brier at the stand-in line).
Point in time: the starter for a game is the listed starter (known before kickoff in nearly every case); Q uses only
dropbacks from earlier weeks.

python research/backtests/P3_qb_quality.py   ->  research/backtests/P3_qb_quality.json
"""
import json
import sys

import numpy as np
import pandas as pd

sys.path.insert(0, ".")
sys.path.insert(0, "research")
from nfl_tests2 import G, YEARS, base, run  # noqa: E402

DN = "data/nfl"
PRIOR, K, DECAY = -0.10, 150.0, 0.92


def qb_quality():
    """Q[(qb_id, season, week)] = shrunk EPA/dropback using every dropback before that week."""
    rows = []
    for y in range(2019, 2026):
        d = pd.read_parquet(f"{DN}/pbp_{y}.parquet", columns=["season", "week", "season_type", "qb_dropback", "passer_id", "qb_epa"])
        d = d[(d.qb_dropback == 1) & d.passer_id.notna() & d.qb_epa.notna() & d.season_type.isin(["REG", "POST"])]
        w = d.groupby(["passer_id", "season", "week"]).agg(epa=("qb_epa", "sum"), n=("qb_epa", "size")).reset_index()
        rows.append(w)
    W = pd.concat(rows, ignore_index=True)
    W.loc[W.week > 18, "week"] = 19     # playoffs count toward the next season's history only
    out = {}
    by = {k: v.sort_values(["season", "week"]) for k, v in W.groupby("passer_id")}
    for s in range(2021, 2026):
        for qb, v in by.items():
            prev = v[v.season < s]
            if prev.empty and (v.season == s).sum() == 0:
                continue
            base_e = sum(prev[prev.season == s - k].epa.sum() * 0.6 ** k for k in (1, 2))
            base_n = sum(prev[prev.season == s - k].n.sum() * 0.6 ** k for k in (1, 2))
            cur = v[v.season == s]
            ce = cn = 0.0
            weeks = dict(zip(cur.week, zip(cur.epa, cur.n)))
            for wk in range(1, 19):
                out[(qb, s, wk)] = (base_e + ce + PRIOR * K) / (base_n + cn + K)
                if wk in weeks:
                    ce += weeks[wk][0]; cn += weeks[wk][1]
    return out


def starters():
    """(season, week, team) -> starter id, from the schedule (regular season)."""
    st = {}
    for g in G.itertuples():
        st[(g.season, g.week, g.home_team)] = g.home_qb_id
        st[(g.season, g.week, g.away_team)] = g.away_qb_id
    return st


def main():
    R, W = base()
    Q = qb_quality()
    ST = starters()
    tweeks = {}
    for (s, w, t) in ST:
        tweeks.setdefault((s, t), []).append(w)
    f, act = [], 0
    for r in R.itertuples():
        s, w, t = r.season, r.week, r.team
        now = ST.get((s, w, t))
        prev = sorted(x for x in tweeks.get((s, t), []) if x < w)
        if now is None or not prev:
            f.append(np.nan); continue
        qn = Q.get((now, s, w), PRIOR)
        ws = np.array([DECAY ** (len(prev) - 1 - i) for i in range(len(prev))])
        qp = np.array([Q.get((ST.get((s, x, t)), s, w), PRIOR) for x in prev])
        delta = float(qn - (ws * qp).sum() / ws.sum())
        f.append(float(np.exp(delta)))
        act += abs(delta) > 0.02
    R["f_qbq"] = f
    # only cases where the starter differs from last game's starter (the signed idea where it matters most)
    last = []
    for r in R.itertuples():
        prev = sorted(x for x in tweeks.get((r.season, r.team), []) if x < r.week)
        last.append(ST.get((r.season, prev[-1], r.team)) if prev else None)
    R["chg"] = [ST.get((r.season, r.week, r.team)) != l for r, l in zip(R.itertuples(), last)]
    R["f_qbq_chg"] = np.where(R.chg, R.f_qbq, 1.0)
    R[["pid", "season", "week", "mk", "f_qbq", "f_qbq_chg"]].to_pickle(f"{DN}/p3_qbq.pkl")     # for the joint test
    res = run(R, "Signed QB-quality change (all games)", ["recyd", "rec", "passyd", "rushyd"], "f_qbq")
    res += run(R, "Signed QB-quality change (only when the starter changed)", ["recyd", "rec", "passyd", "rushyd"], "f_qbq_chg")
    d = R[R.mk == "recyd"]
    summ = dict(rows=len(R), recyd_rows=len(d), recyd_changed=int(d.chg.sum()), delta_sd=float(np.nanstd(np.log(d.f_qbq))),
                delta_p05_p95=[float(np.nanpercentile(np.log(d.f_qbq), 5)), float(np.nanpercentile(np.log(d.f_qbq), 95))])
    for z in res:
        print(f"{'PASS' if z['passes'] else 'fail'}  {z['idea'][:58]:58} {z['market']:7} gain {z['gain_a']:+.2f} / {z['gain_b']:+.2f}  "
              f"b {z['b_a']:+.3f} / {z['b_b']:+.3f}  n {z['n']} active {z['n_active']}", flush=True)
    print(summ)
    json.dump(dict(settings=dict(PRIOR=PRIOR, K=K, DECAY=DECAY), summary=summ, results=res), open("research/backtests/P3_qb_quality.json", "w"), indent=1)


if __name__ == "__main__":
    main()
