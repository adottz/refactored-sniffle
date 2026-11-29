"""E2: how correlated are NFL prop outcomes in the same game, after the production engine's projection? (sizes the
per-game / per-player exposure caps for staking)

Data: data/nfl/yards_validation.pkl (the production yardage engine's walk-forward predictions 2022-2025) joined to
data/nfl/stats_player_week_<season>.parquet for team, opponent and game_id.
For every player-game-market:
  z   = normal score of the PIT (share of simulations below the actual), clipped to [0.005, 0.995]: the residual after
        the engine's own projection, so correlation here is what the model does NOT already explain.
  ov  = 1 if actual > med_line (a half-point line at the engine's median, i.e. a line where the engine says ~50/50,
        the way a market line sits near the median).
Pairs (same game_id): same player rec x recyd; QB passyd x same-team receivers' recyd / rec; QB passyd x same-team RB
rushyd; two same-team receivers' recyd; QB passyd x opposing QB passyd; RB rushyd x opposing QB passyd; RB rushyd x
same-team receiver recyd. Only regulars: receivers with mu_tgt >= 4, backs with mu_car >= 8, QBs with mu_att >= 20.
Reported for 2022-23 and 2024-25 separately (the house both-directions habit), plus pooled.

Then: what the correlation does to Kelly. For two bets on the same side of 50/50-ish props at -110 with a model chance p,
compare the joint (simultaneous) Kelly stake per bet with the single-bet Kelly stake, using the phi found.

python -I research/backtests/E2_correlation.py   (run from the repo root; writes E2_correlation.json next to this file)
"""
from __future__ import annotations

import json
import math
import os

import numpy as np
import pandas as pd
from scipy.optimize import minimize
from scipy.stats import norm

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D = os.path.join(ROOT, "data", "nfl")


def load():
    v = pd.DataFrame(pd.read_pickle(os.path.join(D, "yards_validation.pkl")))
    v = v[["season", "week", "pid", "pos", "mk", "actual", "pit", "med_line", "mu_tgt", "mu_car", "mu_att"]].copy()
    st = []
    for s in sorted(v.season.unique()):
        t = pd.read_parquet(os.path.join(D, f"stats_player_week_{s}.parquet"),
                            columns=["player_id", "season", "week", "season_type", "game_id", "team", "opponent_team"])
        st.append(t[t.season_type == "REG"])
    st = pd.concat(st).rename(columns={"player_id": "pid"}).drop(columns="season_type")
    v = v.merge(st, on=["pid", "season", "week"], how="inner")
    v["z"] = norm.ppf(v.pit.clip(0.005, 0.995))
    v["ov"] = (v.actual > v.med_line).astype(int)
    v["era"] = np.where(v.season <= 2023, "2022-23", "2024-25")
    return v


def pairs(a, b, same_team=True, same_player=False):
    keys = ["game_id", "season", "week"]
    m = a.merge(b, on=keys, suffixes=("_a", "_b"))
    if same_player:
        m = m[m.pid_a == m.pid_b]
    else:
        m = m[m.pid_a != m.pid_b]
        m = m[(m.team_a == m.team_b)] if same_team else m[(m.team_a != m.team_b)]
    return m


def stats(m):
    out = {}
    for era, g in list(m.groupby("era_a")) + [("pooled", m)]:
        if len(g) < 30:
            continue
        phi = np.corrcoef(g.ov_a, g.ov_b)[0, 1]
        rz = np.corrcoef(g.z_a, g.z_b)[0, 1]
        both = ((g.ov_a == 1) & (g.ov_b == 1)).mean()
        out[era] = {"n": int(len(g)), "corr_z": round(float(rz), 3), "phi_over_median": round(float(phi), 3),
                    "p_over_a": round(float(g.ov_a.mean()), 3), "p_over_b": round(float(g.ov_b.mean()), 3),
                    "p_both_over": round(float(both), 3)}
    return out


def joint_kelly(p, phi, dec=1.909, n_bets=2):
    """Equal stakes f on n same-direction binary bets, each won with chance p, pairwise correlation phi (exchangeable,
    built by a two-point mixture for n=2). Returns the growth-optimal f per bet and the single-bet Kelly."""
    b = dec - 1
    single = max(0.0, (p * b - (1 - p)) / b)
    # joint distribution of two binaries with marginals p and correlation phi
    p11 = p * p + phi * p * (1 - p)
    p10 = p - p11
    p00 = 1 - 2 * p + p11
    probs = [(p11, 2 * b), (p10, b - 1), (p10, b - 1), (p00, -2)]

    def neg(f):
        f = f[0]
        s = 0.0
        for pr, k in probs:
            w = 1 + f * k
            if w <= 0:
                return 1e9
            s += pr * math.log(w)
        return -s

    r = minimize(neg, x0=[single / 2], bounds=[(0, 0.49)])
    return round(single, 4), round(float(r.x[0]), 4)


def main():
    v = load()
    qb = v[(v.mk == "passyd") & (v.mu_att >= 20)]
    rcy = v[(v.mk == "recyd") & (v.mu_tgt >= 4)]
    rc = v[(v.mk == "rec") & (v.mu_tgt >= 4)]
    rb = v[(v.mk == "rushyd") & (v.pos == "RB") & (v.mu_car >= 8)]
    res = {
        "same player: receptions x receiving yards": stats(pairs(rc, rcy, same_player=True)),
        "QB pass yds x same-team receiver rec yds": stats(pairs(qb, rcy)),
        "QB pass yds x same-team receiver receptions": stats(pairs(qb, rc)),
        "QB pass yds x same-team RB rush yds": stats(pairs(qb, rb)),
        "two same-team receivers: rec yds x rec yds": stats(pairs(rcy, rcy).query("pid_a < pid_b")),
        "QB pass yds x opposing QB pass yds": stats(pairs(qb, qb, same_team=False).query("pid_a < pid_b")),
        "RB rush yds x opposing QB pass yds": stats(pairs(rb, qb, same_team=False)),
        "RB rush yds x same-team receiver rec yds": stats(pairs(rb, rcy)),
    }
    kel = {}
    for phi in (0.0, 0.1, 0.2, 0.3, 0.5, 0.7):
        for p in (0.55, 0.58):
            s, j = joint_kelly(p, phi)
            kel[f"p={p}, phi={phi}"] = {"single_kelly": s, "joint_kelly_per_bet": j,
                                        "ratio": round(j / s, 3) if s else None}
    out = {"pairs": res, "kelly_two_bets_at_-110": kel,
           "note": "corr_z = correlation of normal-scored PIT residuals; phi = correlation of over-the-engine-median outcomes. "
                   "Same direction means both overs (or both unders; the sign is the same)."}
    path = os.path.join(ROOT, "research", "backtests", "E2_correlation.json")
    json.dump(out, open(path, "w"), indent=1)
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
