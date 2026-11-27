"""Extra NBA prop features that passed out-of-sample tests (research/nba_tests.py, research/nba_joint.py). All walk-forward.

Rate features (multiply the per-minute rate, exponents fit on data):
  ast: opponent assists allowed, opponent FG% allowed, teammates' recent FG% (hot teammate shooting inflates assist rates),
       the player's last-5 assist rate vs his weighted rate
  pts: the player's last-5 scoring rate vs his weighted rate
Minutes features (added to projected minutes): first / second game back after missing 3+ team games, role change
  (started last game after mostly coming off the bench, or the reverse). Minutes spread: each player's own, shrunk.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

TEAM_OWN = ["fgpct"]
TEAM_OPP = ["fgpct", "assists"]


def prep_team(tb):
    tb = tb.copy()
    for c in ["field_goals_attempted", "field_goals_made", "assists"]:
        tb[c] = pd.to_numeric(tb[c], errors="coerce").fillna(0.0)
    tb["fgpct"] = tb.field_goals_made / tb.field_goals_attempted.clip(lower=1)
    return tb


def team_walk(tb, cols, side, k=8.0):
    """Per (game_id, team): pre-game decayed value / league. side 'own' = the team's own numbers, 'opp' = what it allowed.
    Returns rows and the final state (for live use)."""
    t = tb.sort_values(["date", "game_id"])
    st, L, rows = {}, {c: [0.0, 0.0] for c in cols}, []
    for (gid, date), grp in t.groupby(["game_id", "date"], sort=False):
        for r in grp.itertuples():
            rows.append(dict(game_id=gid, team=r.team, **{f"{side}_{c}": value(st, L, r.team, c, k) for c in cols}))
        recs = {r.team: r for r in grp.itertuples()}
        for r in grp.itertuples():
            src = r if side == "own" else recs.get(r.opp)
            if src is None:
                continue
            s = st.setdefault(r.team, {c: [0.0, 0.0] for c in cols} | {"season": r.season})
            if s["season"] != r.season:
                for c in cols:
                    s[c] = [s[c][0] * .5, s[c][1] * .5]
                s["season"] = r.season
            for c in cols:
                v = float(getattr(src, c))
                s[c] = [s[c][0] * .95 + v, s[c][1] * .95 + 1]
                L[c] = [L[c][0] * .998 + v, L[c][1] * .998 + 1]
    return pd.DataFrame(rows), (st, L)


def value(st, L, team, c, k=8.0):
    lg = L[c][0] / L[c][1] if L[c][1] else np.nan
    s = st.get(team)
    return ((s[c][0] + k * lg) / (s[c][1] + k)) / lg if s and L[c][1] else 1.0


def last5_rate(d, pid, stat, before=None):
    x = d[(d.pid == pid) & d.played]
    if before is not None:
        x = x[x.date < before]
    x = x.sort_values("date").tail(5)
    return x[stat].sum() / max(x["min"].sum(), 1) if len(x) == 5 else np.nan


def minutes_flags(d, tb, pid, team, gdate):
    """(back1, back2, role_up, role_down) for a player's next game."""
    P = d[(d.pid == pid) & d.played].sort_values("date")
    T = tb[(tb.team == team) & (tb.date < gdate)].sort_values("date")
    back1 = back2 = 0.0
    if len(P):
        missed = int((T.date > P.date.iloc[-1]).sum())
        back1 = float(3 <= missed < 60)
        if not back1 and len(P) >= 2:
            prev_missed = int(((T.date > P.date.iloc[-2]) & (T.date < P.date.iloc[-1])).sum())
            back2 = float(3 <= prev_missed < 60)
    st = P.starter.fillna(False).astype(float)
    last_start = st.iloc[-1] if len(st) else 0.0
    usual = st.iloc[-11:-1].mean() if len(st) >= 4 else np.nan
    role_up = float(last_start == 1 and usual < 0.5) if not np.isnan(usual) else 0.0
    role_down = float(last_start == 0 and usual > 0.5) if not np.isnan(usual) else 0.0
    return back1, back2, role_up, role_down


def player_min_sd(d, pid, global_sd, before=None):
    """Shrunk spread of the player's minutes around his own recent average (last 15 games)."""
    x = d[(d.pid == pid) & d.played]
    if before is not None:
        x = x[x.date < before]
    m = x.sort_values("date")["min"].tail(15)
    if len(m) < 8:
        return global_sd
    return float((m.std() * len(m) + global_sd * 10) / (len(m) + 10))
