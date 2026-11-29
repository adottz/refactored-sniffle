"""Phase 3 candidate (nfl-scout 2026-11-29): team pass volume with THIS starter.

Week 12 showed the blind spot: BAL threw 49 and 37 times in Jacoby Brissett's two starts, but the engine's team volume
still leaned on the run-heavy Lamar Jackson games, so it projected 31 attempts. Idea: compare the team's pass attempts in
earlier games started by this game's starter with its attempts over all earlier games (both this season, before the week),
shrunk with K games of prior weight toward the all-games mean:
  f_qbvol = ((n_qb * avg_qb + K * avg_all) / (n_qb + K)) / avg_all       (1.0 when he started every game or none)
Then the engine's distribution is scaled by f_qbvol^b (house harness; b fit on 2022-23 and scored on 2024-25 and the
reverse; Brier at the stand-in line). Point in time: earlier games only; the starter is the listed starter.
Also run jointly (drop-one) with the live features and the signed QB-quality factor.

python research/backtests/P3_qb_volume.py  ->  research/backtests/P3_qb_volume.json
"""
import json, sys
import numpy as np, pandas as pd

sys.path.insert(0, ".")
sys.path.insert(0, "research")
from nfl_tests2 import G, base, run  # noqa: E402

DN = "data/nfl"
K = 2.0


def main():
    R, W = base()
    # team pass attempts per game (sum of player attempts) and the game's starter
    ta = W.groupby(["season", "week", "team"]).attempts.sum().rename("att").reset_index()
    st = []
    for g in G.itertuples():
        st.append((g.season, g.week, g.home_team, g.home_qb_id)); st.append((g.season, g.week, g.away_team, g.away_qb_id))
    st = pd.DataFrame(st, columns=["season", "week", "team", "qb"])
    T = ta.merge(st, on=["season", "week", "team"], how="inner").sort_values(["season", "team", "week"])
    by = {k: v for k, v in T.groupby(["season", "team"])}
    f, act = [], 0
    for r in R.itertuples():
        v = by.get((r.season, r.team))
        now = st[(st.season == r.season) & (st.week == r.week) & (st.team == r.team)].qb
        if v is None or now.empty:
            f.append(np.nan); continue
        prev = v[v.week < r.week]
        if len(prev) < 2:
            f.append(np.nan); continue
        q = now.iloc[0]
        a_all = prev.att.mean(); mine = prev[prev.qb == q]
        n = len(mine)
        if n == 0 or n == len(prev):
            f.append(1.0); continue
        val = ((n * mine.att.mean() + K * a_all) / (n + K)) / a_all
        f.append(float(val)); act += 1
    R["f_qbvol"] = f
    res = run(R, "Team pass volume with this starter", ["passyd", "recyd", "rec"], "f_qbvol")
    for z in res:
        print(f"{'PASS' if z['passes'] else 'fail'}  {z['idea'][:44]:44} {z['market']:7} gain {z['gain_a']:+.2f} / {z['gain_b']:+.2f}  b {z['b_a']:+.3f} / {z['b_b']:+.3f}  n {z['n']} active {z['n_active']}", flush=True)
    R[["pid", "season", "week", "mk", "f_qbvol"]].to_pickle(f"{DN}/p3_qbvol.pkl")
    json.dump(dict(settings=dict(K=K), results=res), open("research/backtests/P3_qb_volume.json", "w"), indent=1)


if __name__ == "__main__":
    main()
