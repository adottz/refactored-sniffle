"""The analytics panel shown with every NFL prop: usage, efficiency, matchup, game script, consistency.
Display only unless noted: tests showed position-specific DVP adds nothing beyond the defense's overall number (see README)."""
from __future__ import annotations

import os

import numpy as np
import pandas as pd

from ..common import path
from . import dvp as V

COLS = {"recyd": "receiving_yards", "rec": "receptions", "rushyd": "rushing_yards", "passyd": "passing_yards"}


def _snaps(pid, S):
    try:
        pl = pd.read_parquet(path("nfl", "players.parquet"), columns=["gsis_id", "pfr_id"])
        pfr = pl.loc[pl.gsis_id == pid, "pfr_id"].dropna()
        if pfr.empty:
            return None
        sn = pd.read_parquet(path("nfl", f"snap_counts_{S}.parquet"), columns=["pfr_player_id", "week", "game_type", "offense_pct"])
        return sn[(sn.pfr_player_id == pfr.iloc[0]) & (sn.game_type == "REG")].sort_values("week")
    except Exception:
        return None


def _red_zone(pid, S):
    try:
        d = pd.read_parquet(path("nfl", f"pbp_{S}.parquet"), columns=["posteam", "yardline_100", "receiver_player_id", "rusher_player_id", "play_type", "season_type"])
        d = d[(d.season_type == "REG") & (d.yardline_100 <= 20)]
        tg = int((d.receiver_player_id == pid).sum()); ca = int(((d.rusher_player_id == pid) & (d.play_type == "run")).sum())
        team = d[(d.receiver_player_id == pid) | (d.rusher_player_id == pid)].posteam.mode()
        if team.empty:
            return tg, ca, None
        tt = d[d.posteam == team.iloc[0]]
        share = (tg + ca) / max(int(tt.receiver_player_id.notna().sum() + (tt.play_type == "run").sum()), 1)
        return tg, ca, share
    except Exception:
        return None, None, None


def panel(pid, pos, mk, line, side, team, opp, spread, total, S, Wk):
    W = V.weekly([S - 1, S])
    me = W[(W.player_id == pid) & (W.season == S)].sort_values("week")
    tm = W[(W.team == team) & (W.season == S)]
    rows = []
    l3 = me.tail(3)
    col = COLS[mk]
    if mk in ("recyd", "rec"):
        tt = tm.groupby("week").targets.sum()
        sh = me.set_index("week").targets / tt.reindex(me.week).values
        adot = me.receiving_air_yards.sum() / max(me.targets.sum(), 1)
        rows.append(("Target share (season / last 3)", f"{me.targets.sum() / max(tt.reindex(me.week).sum(), 1):.0%} / {sh.tail(3).mean():.0%}  ({me.targets.mean():.1f} targets a game)"))
        rows.append(("Air yards", f"share {me.air_yards_share.mean():.0%}, average depth of target {adot:.1f} yds, WOPR {me.wopr.mean():.2f}"))
        rows.append(("Efficiency", f"catch rate {me.receptions.sum() / max(me.targets.sum(), 1):.0%}, {me.receiving_yards.sum() / max(me.receptions.sum(), 1):.1f} yds/catch, "
                                   f"{me.receiving_yards_after_catch.sum() / max(me.receptions.sum(), 1):.1f} after the catch, {me.receiving_yards.sum() / max(me.targets.sum(), 1):.1f} yds/target"))
    elif mk == "rushyd":
        tc = tm.groupby("week").carries.sum()
        rows.append(("Carry share (season / last 3)", f"{me.carries.sum() / max(tc.reindex(me.week).sum(), 1):.0%} / {(l3.carries.sum() / max(tc.reindex(l3.week).sum(), 1)):.0%}  ({me.carries.mean():.1f} carries a game)"))
        rows.append(("Efficiency", f"{me.rushing_yards.sum() / max(me.carries.sum(), 1):.2f} yds/carry, {me.targets.mean():.1f} targets a game"))
    else:
        rows.append(("Passing", f"{me.attempts.mean():.1f} attempts a game, completion {me.completions.sum() / max(me.attempts.sum(), 1):.0%}, "
                                f"{me.passing_yards.sum() / max(me.attempts.sum(), 1):.1f} yds/attempt, air yards/attempt {me.passing_air_yards.sum() / max(me.attempts.sum(), 1):.1f}, "
                                f"CPOE {me.passing_cpoe.mean():+.1f}, sacks {me.sacks_suffered.mean():.1f} a game"))
    sn = _snaps(pid, S)
    if sn is not None and len(sn):
        rows.append(("Snap share (season / last 3)", f"{sn.offense_pct.mean():.0%} / {sn.tail(3).offense_pct.mean():.0%}"))
    if mk in ("recyd", "rec", "rushyd"):
        tg, ca, share = _red_zone(pid, S)
        if tg is not None:
            rows.append(("Red zone (inside the 20)", f"{tg} targets, {ca} carries" + (f"; {share:.0%} of his team's red-zone plays" if share is not None else "")))
    # matchup
    if pos in V.POS and mk in ("recyd", "rec"):
        F = V.walk(W[W.season.isin([S - 1, S])])
        f = F[(F.season == S) & (F.week == F[F.season == S].week.max())]
        f = f[f.pos == pos].set_index("defteam")
        if opp in f.index:
            rk = int(f.ratio_yds.rank(ascending=False, method="min")[opp])
            rows.append((f"{opp} vs {pos}s (DVP)", f"{f.loc[opp, 'share']:.2f}x the usual target share to {pos}s, {f.loc[opp, 'rel_ypt']:.2f}x yards per target relative to its overall pass D "
                                                   f"(rank {rk} of 32 most allowed); shown only: tested, it didn't improve predictions beyond overall defense"))
    if mk in ("rushyd", "passyd"):
        h = W.assign(wt=np.where(W.season == S, 1.0, 0.5))
        if mk == "rushyd":
            g = h.assign(y=h.rushing_yards * h.wt, n=h.carries * h.wt).groupby("opponent_team")[["y", "n"]].sum()
            lab, unit = "run defense", "yds/carry allowed"
        else:
            q = h[h.position == "QB"]
            g = q.assign(y=q.passing_yards * q.wt, n=q.attempts * q.wt).groupby("opponent_team")[["y", "n"]].sum()
            lab, unit = "pass defense", "passing yds/attempt allowed"
        rate = g.y / g.n.clip(lower=1)
        if opp in rate.index:
            rk = int(rate.rank(ascending=False, method="min")[opp])
            rows.append((f"{opp} {lab}", f"{rate[opp]:.2f} {unit} (league {g.y.sum() / g.n.sum():.2f}; rank {rk} of 32 most allowed; this season + last at half weight). "
                                         "The engine uses this, opponent-adjusted, as its defense factor"))
    impl = (total + spread) / 2 if pd.notna(total) and pd.notna(spread) else None
    if impl:
        rows.append(("Implied team points", f"{team} {impl:.1f} (from the current spread and total)"))
    # consistency and line context
    v = me[col]
    if len(v) >= 3:
        hit = (v > line) if side == "over" else (v < line)
        rows.append(("Consistency", f"std dev {v.std():.1f} on an average of {v.mean():.1f} (CV {v.std() / max(v.mean(), 1e-9):.0%}); range {v.min():g}-{v.max():g}"))
        rows.append(("Line vs his numbers", f"line {line:g}: season avg {v.mean():.1f} ({line - v.mean():+.1f}), median {v.median():g}; {side} hit {int(hit.sum())}/{len(v)} this season, "
                                            f"{int(hit.tail(5).sum())}/{min(5, len(v))} last 5" + ("; line sits on his median (coin-flip zone)" if abs(line - v.median()) <= 1 else "")))
    last = W[(W.player_id == pid) & (W.opponent_team == opp)].sort_values(["season", "week"]).tail(3)
    if len(last):
        rows.append((f"vs {opp} before", ", ".join(f"{int(r.season)} wk{int(r.week)}: {r[col]:g}" for _, r in last.iterrows()) + " (context only)"))
    return rows
