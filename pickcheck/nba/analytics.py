"""NBA matchup features, all walk-forward (each game sees only earlier games):
  DVP  defense vs position: what each team allows per minute to guards / forwards / centers, vs the league rate at that
       position, decayed and shrunk toward the team's all-position number
  pace expected possessions for the game vs the player's team's usual pace
"""
from __future__ import annotations

import numpy as np
import pandas as pd

STATS = ["pts", "reb", "ast", "fg3", "stl", "blk", "tov"]
K_POS = 400.0      # minutes of prior at the team's all-position rate
DEC = 0.97


def dvp_walk(d):
    """Per (game_id, defending team, pos): pre-game factor per stat. Returns DataFrame + final state for live use."""
    x = d[d.played].groupby(["game_id", "date", "season", "opp", "pos"])[STATS + ["min"]].sum().reset_index()
    x = x.sort_values(["date", "game_id"])
    st, lg = {}, {}
    rows = []
    for (gid, date), grp in x.groupby(["game_id", "date"], sort=False):
        recs = []
        for r in grp.itertuples():
            key = (r.opp, r.pos)
            s = st.get(key); L = lg.get(r.pos)
            rec = dict(game_id=gid, team=r.opp, pos=r.pos)
            for k in STATS:
                if s and L and L["min"] > 0 and L[k] > 0:
                    lr = L[k] / L["min"]
                    rate = (s[k] + K_POS * lr) / (s["min"] + K_POS)
                    rec["dvp_" + k] = rate / lr
                else:
                    rec["dvp_" + k] = 1.0
            recs.append(rec)
        rows += recs
        for r in grp.itertuples():
            key = (r.opp, r.pos)
            s = st.setdefault(key, {k: 0.0 for k in STATS + ["min"]} | {"season": r.season})
            if s["season"] != r.season:
                for k in STATS + ["min"]:
                    s[k] *= 0.5
                s["season"] = r.season
            L = lg.setdefault(r.pos, {k: 0.0 for k in STATS + ["min"]})
            for k in STATS + ["min"]:
                v = getattr(r, k)
                s[k] = s[k] * DEC + v
                L[k] = L[k] * 0.995 + v
    return pd.DataFrame(rows), st, lg


def dvp_live(st, lg, team, pos):
    s = st.get((team, pos)); L = lg.get(pos)
    out = {}
    for k in STATS:
        if s and L and L["min"] > 0 and L[k] > 0:
            lr = L[k] / L["min"]
            out[k] = ((s[k] + K_POS * lr) / (s["min"] + K_POS)) / lr
        else:
            out[k] = 1.0
    return out


def dvp_table(st, lg, pos, stat):
    """Every team's factor for one position and stat (for ranks)."""
    teams = sorted({t for t, p in st if p == pos})
    return pd.Series({t: dvp_live(st, lg, t, pos)[stat] if stat in STATS else np.mean([dvp_live(st, lg, t, pos)[s] for s in stat]) for t in teams})


def pace_walk(tb):
    """Per (game_id, team): pre-game expected possessions / team's usual possessions."""
    tb = tb.sort_values(["date", "game_id"])
    st, L = {}, dict(s=0.0, n=0.0)
    rows = []
    for (gid, date), grp in tb.groupby(["game_id", "date"], sort=False):
        lg = L["s"] / L["n"] if L["n"] else 99.0
        cur = {}
        for r in grp.itertuples():
            s = st.get(r.team)
            cur[r.team] = (s["s"] + 10 * lg) / (s["n"] + 10) if s else lg
        for r in grp.itertuples():
            exp = cur.get(r.team, lg) + cur.get(r.opp, lg) - lg
            rows.append(dict(game_id=gid, team=r.team, pace_team=cur.get(r.team, lg), pace_exp=exp, pace_ratio=exp / cur.get(r.team, lg)))
        for r in grp.itertuples():
            if pd.isna(r.poss):
                continue
            s = st.setdefault(r.team, dict(s=0.0, n=0.0, season=r.season))
            if s["season"] != r.season:
                s["s"] *= 0.5; s["n"] *= 0.5; s["season"] = r.season
            s["s"] = s["s"] * 0.95 + r.poss; s["n"] = s["n"] * 0.95 + 1
            L["s"] = L["s"] * 0.998 + r.poss; L["n"] = L["n"] * 0.998 + 1
    return pd.DataFrame(rows), st, L


# ---------------------------------------------------------------- the analytics panel shown with every NBA prop
POS_NAME = {"G": "guards", "F": "forwards", "C": "centers"}


def _val(df, stat, combos):
    return df[stat] if stat in STATS else sum(df[p] for p in combos[stat])


def panel(d, pid, stat, line, side, team, opp, pos, dvp_st, dvp_lg, pace_ratio, pace_exp, pace_team, weights, combos, labels, tb, season):
    """Rows of (label, value): matchup, pace, usage, minutes, splits, vs-opponent history, consistency, line context."""
    parts = combos.get(stat) or [stat]
    P = d[(d.pid == pid) & d.played].sort_values("date")
    cur = P[P.season == season]
    cur = cur if len(cur) >= 3 else P.tail(20)
    v = _val(cur, stat, combos)
    rows = []
    # defense vs position
    f = dvp_live(dvp_st, dvp_lg, opp, pos)
    fac = float(np.mean([f[s] for s in parts]))
    tab = pd.Series({t: np.mean([dvp_live(dvp_st, dvp_lg, t, pos)[s] for s in parts]) for t in sorted({t for t, p in dvp_st if p == pos})})
    rank = int(tab.rank(ascending=False, method="min").get(opp, 0)) if opp in tab else None
    w = np.mean([weights.get(s, {}).get("dvp", 0.0) for s in parts])
    rows.append(("Defense vs position (DVP)", f"{opp} allows {POS_NAME.get(pos, pos)} {abs(fac - 1):.0%} {'more' if fac >= 1 else 'less'} {labels[stat]} per minute than average"
                 + (f" (rank {rank} of 30, 1 = most allowed)" if rank else "")
                 + (f"; counted at {w:.0%} strength (tested out of sample)" if w > 0 else "; shown only: it didn't improve predictions for this stat")))
    wp = np.mean([weights.get(s, {}).get("pace", 0.0) for s in parts])
    rows.append(("Pace", f"expected {pace_exp:.1f} possessions vs {team}'s usual {pace_team:.1f} ({pace_ratio - 1:+.1%})"
                 + (f"; counted at {wp:.0%} strength" if wp > 0 else "; shown only for this stat")))
    # usage and minutes
    def per36(x, col):
        return 36 * x[col].sum() / max(x["min"].sum(), 1)
    l5 = P.tail(5)
    rows.append(("Usage per 36 min (season / last 5)",
                 f"FGA {per36(cur, 'field_goals_attempted'):.1f} / {per36(l5, 'field_goals_attempted'):.1f}, 3PA {per36(cur, 'three_point_field_goals_attempted'):.1f} / {per36(l5, 'three_point_field_goals_attempted'):.1f}, "
                 f"FTA {per36(cur, 'free_throws_attempted'):.1f} / {per36(l5, 'free_throws_attempted'):.1f}, AST {per36(cur, 'ast'):.1f} / {per36(l5, 'ast'):.1f}"))
    rows.append(("Minutes (season / last 10 / last 5)", f"{cur['min'].mean():.1f} / {P.tail(10)['min'].mean():.1f} / {l5['min'].mean():.1f}"))
    # splits
    hv, av = _val(cur[cur.home == 1], stat, combos), _val(cur[cur.home == 0], stat, combos)
    rows.append(("Home / away this season", f"{hv.mean():.1f} in {len(hv)} home games, {av.mean():.1f} in {len(av)} road games" if len(hv) and len(av) else "not enough games"))
    t = tb[tb.team == team].sort_values("date")
    b2b_ids = set(t[(t.date - t.date.shift()).dt.days == 1].game_id)
    bb = P[P.game_id.isin(b2b_ids)]
    if len(bb) >= 2:
        rows.append(("Back-to-back games (last 2 seasons)", f"{_val(bb, stat, combos).mean():.1f} in {len(bb)} games vs {_val(P[~P.game_id.isin(b2b_ids)], stat, combos).mean():.1f} otherwise"))
    vs = P[P.opp == opp].tail(4)
    if len(vs):
        rows.append((f"vs {opp} (recent meetings)", ", ".join(f"{r.date:%b %-d %Y}: {_val(r.to_frame().T, stat, combos).iloc[0]:g} in {r['min']:.0f} min" for _, r in vs.iterrows())
                     + " (small sample: context only)"))
    # consistency and line context
    l10 = _val(P.tail(10), stat, combos)
    rows.append(("Consistency", f"std dev {v.std():.1f} on an average of {v.mean():.1f} (CV {v.std() / max(v.mean(), 1e-9):.0%}); last 10 range {l10.min():g}-{l10.max():g}"))
    rows.append(("Line vs his numbers", f"line {line:g}: season avg {v.mean():.1f} ({line - v.mean():+.1f}), season median {v.median():g}, last-10 median {l10.median():g}"
                 + ("; line sits right on his median (coin-flip zone)" if abs(line - l10.median()) <= 0.5 else "")))
    return rows
