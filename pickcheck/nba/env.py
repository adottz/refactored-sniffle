"""Opponent features that passed ON TOP OF the live NBA prop model (research/nba_tests10_onlive.py, Dec 18, 2026):

  A1 (assists)  ln(opponent's assists allowed per game / league), season to date, shrunk 5 games toward the league;
                0 until the opponent has 5 games. Out of sample on the live rate: +2.5 / +2.8 (x1e4 log-lik per row).
  P1 (points)   player's transition share of his field-goal points (season to date, shrunk 60 points toward the league
                share; 0 until he has 3 games) x ln(opponent's transition points allowed per game / league), shrunk like A1.
                Out of sample on the live rate: +2.3 / +1.0 (passes the +1.0 bar by a hair; small effect).

Both use only games before the check's date, built exactly as in the research script. The multiplier on the per-minute
rate is exp(strength x value); strengths (fit on both seasons) are in calibration/nba_props.json extra.env.
Typical size: a few percent on the stat's mean.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from . import insights as IN

K_TEAM, MIN_G, K_PTS, MIN_PG = 5.0, 5, 60.0, 3


def _team_lr(tg, col, team):
    """(value, info): ln(shrunk per-game / league per-game) for one team, from team-games already cut to before the date."""
    if tg is None or tg.empty or col not in tg:
        return 0.0, None
    v = pd.to_numeric(tg[col], errors="coerce").fillna(0.0)
    lg = float(v.sum() / len(tg))
    t = v[tg.team.values == team]
    if len(t) < MIN_G or not lg > 0:
        return 0.0, dict(n=int(len(t)), league=lg)
    val = (float(t.sum()) + K_TEAM * lg) / (len(t) + K_TEAM)
    return float(np.log(val / lg)), dict(per_game=float(t.mean()), shrunk=val, league=lg, n=int(len(t)))


def _rank(tg, col, team):
    """Rank of the team's per-game allowed number (1 = allows the most) among teams with 5+ games."""
    v = pd.to_numeric(tg[col], errors="coerce").fillna(0.0)
    per = v.groupby(tg.team.values).agg(["mean", "size"])
    per = per[per["size"] >= MIN_G]["mean"].sort_values(ascending=False)
    return (int(list(per.index).index(team)) + 1, len(per)) if team in per.index else (None, len(per))


_SEASON = {}


def _season_data(d, season, date):
    """Team games and play-by-play transition tallies before `date`, built once per engine and date (a board runs
    hundreds of checks)."""
    key = (id(d), season, str(date.date()))
    if key in _SEASON:
        return _SEASON[key]
    out = dict(tg=None, per=None, lg_tr=np.nan, ng=None, err_tg=None, err_pbp=None)
    try:
        tg = IN.team_games(season)
        out["tg"] = tg[tg.date < date]
    except Exception as e:                       # data source down: no adjustment, say why
        out["err_tg"] = type(e).__name__
    try:
        fg, _ = IN.pbp(season)
        fg = fg[fg.date < date]
        rows = d[(d.season == season) & d.played]
        out["ng"] = rows.groupby("pid").size()
        x = fg.assign(athlete_id=pd.to_numeric(fg.shooter_player_id, errors="coerce"),
                      trp=np.where(fg.is_transition, fg.pts, 0))
        agg = x.groupby(["athlete_id", "game_id"]).agg(fgpts=("pts", "sum"), trp=("trp", "sum")).reset_index()
        agg = agg[agg.game_id.astype(str).isin(set(rows.game_id.astype(str).unique()))]   # the player-games the model sees
        out["lg_tr"] = float(agg.trp.sum() / agg.fgpts.sum()) if agg.fgpts.sum() > 0 else np.nan
        out["per"] = agg.groupby("athlete_id")[["trp", "fgpts"]].sum()
    except Exception as e:
        out["err_pbp"] = type(e).__name__
    _SEASON[key] = out
    return out


def values(d, season, date, pid, opp, athlete_id=None):
    """{"A1": (value, info), "P1": (value, info)} for one player-game. d: the engine's player box (already < date)."""
    out = {}
    date = pd.Timestamp(date)
    S = _season_data(d, season, date)
    if S["tg"] is None:
        return {"A1": (0.0, dict(error=S["err_tg"])), "P1": (0.0, dict(error=S["err_tg"]))}
    tg = S["tg"]
    a1, ia = _team_lr(tg, "o_assists", opp)
    if ia and ia.get("per_game") is not None:
        ia["rank"] = _rank(tg, "o_assists", opp)
    out["A1"] = (a1, ia)
    tr, it = _team_lr(tg, "tr_pts", opp)
    if it and it.get("per_game") is not None:
        it["rank"] = _rank(tg, "tr_pts", opp)
    share, ish = None, None
    if S["per"] is None:
        ish = dict(error=S["err_pbp"])
    else:
        aid = athlete_id
        if aid is None:
            r = d[d.pid == pid]
            aid = r.athlete_id.iloc[-1] if len(r) and "athlete_id" in r else None
        ng = int(S["ng"].get(pid, 0)) if S["ng"] is not None else 0
        aidn = pd.to_numeric(aid, errors="coerce") if aid is not None else None
        me = S["per"].loc[aidn] if (aidn is not None and aidn in S["per"].index) else None
        cs, cf = (float(me.trp), float(me.fgpts)) if me is not None else (0.0, 0.0)
        lg_tr = S["lg_tr"]
        if ng >= MIN_PG and np.isfinite(lg_tr):
            share = (cs + K_PTS * lg_tr) / (cf + K_PTS)
        ish = dict(share=share, raw=(cs / cf if cf > 0 else None), tr_pts=cs, fg_pts=cf, games=ng, league_share=lg_tr)
    p1 = float(share * tr) if share is not None else 0.0
    out["P1"] = (p1, dict(player=ish, opp=it))
    return out


def multipliers(spec, vals):
    """{stat: (multiplier, [notes])} from calibration extra.env spec {"ast": {"A1": b}, "pts": {"P1": b}}."""
    res = {}
    for stat, feats in (spec or {}).items():
        if not isinstance(feats, dict):
            continue
        m, notes = 1.0, []
        for f_, b_ in feats.items():
            if f_ not in vals or not isinstance(b_, (int, float)):
                continue
            v, info = vals[f_]
            if not np.isfinite(v):
                continue
            mm = float(np.exp(b_ * v))
            m *= mm
            if abs(mm - 1) >= 0.005:
                notes.append(note(f_, mm, info))
        res[stat] = (m, notes)
    return res


def note(f_, mm, info):
    if f_ == "A1" and info:
        rk, n = info.get("rank", (None, 0))
        rs = f", {_ord(rk)}-most of {n}" if rk else ""
        return f"x{mm:.3f} opponent allows {info['per_game']:.1f} assists a game (league {info['league']:.1f}{rs})"
    if f_ == "P1" and info:
        p, o = info.get("player") or {}, info.get("opp") or {}
        rk, n = o.get("rank", (None, 0))
        rs = f", {_ord(rk)}-most of {n}" if rk else ""
        raw = p.get("raw")
        return (f"x{mm:.3f} transition: {raw:.0%} of his FG points (league {p.get('league_share', 0):.0%}) x opponent allows "
                f"{o.get('per_game', 0):.1f} transition points a game (league {o.get('league', 0):.1f}{rs})") if raw is not None else f"x{mm:.3f} transition"
    return f"x{mm:.3f} {f_}"


def _ord(n):
    return f"{n}{'th' if 10 <= n % 100 <= 20 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th')}"
