"""Write-up data for an NBA player prop: the facts a detailed write-up is built from, all knowable before tip-off.

    python -m pickcheck "Scoot Henderson over 2.5 rebounds" --insights
    python -m pickcheck.nba.insights "Devin Vassell over 11.5 points"

What it adds to the verdict:
  1. WHO'S OUT: every teammate on the official injury report (status, reason, games missed in a row) and the player's
     with/without split for each (games, average, median, hit rate vs this line, minutes, usage, shots), plus
     "without all of them" together.
  2. PLAYER PROFILE for the stat: where his points come from (threes, inside 10 ft, mid-range, free throws, transition,
     spot-up jumpers as a catch-and-shoot stand-in), his rebound mix (offensive/defensive, share of his team's), usage.
  3. OPPONENT DEFENSE on the things that feed this stat, season and last 10, ranked 1 = allows the most (worst defense):
     points, defensive rating, pace, what it allows to this position, transition and paint points, shots inside 10 ft,
     threes (above the break and corner), spot-up jumpers, missed shots (rebound chances), offensive rebounds, assists.
  4. SIMILAR PLAYERS vs this opponent this season: same position, similar average; how many cleared this line, how many
     beat their own average, the best and worst games.
  5. SPLITS: home/away with usage, rest, minutes trend, recent form vs the line.
  6. TALKING POINTS: the strongest facts, each tagged with the side it supports and its sample size.

Data: sportsdataverse box scores and play-by-play (published a day or two after games), the official NBA injury report.
"Spot-up jumpers" = plain jump shots (no pull-up, step-back, drive, fade or turnaround); 97% of the made ones are assisted,
so they stand in for catch-and-shoot, which needs tracking data we don't have. Ranks are among 30 teams.
"""
from __future__ import annotations

import argparse
import math

import numpy as np
import pandas as pd

from ..common import download, path
from . import data as D

PBP_COLS = ["game_id", "season", "season_type", "game_date", "team_id", "home_team_id", "away_team_id", "home_team_abbrev",
            "away_team_abbrev", "shooter_player_id", "assist_player_id", "rebound_player_id", "is_field_goal", "is_made_shot",
            "is_free_throw", "is_rebound", "is_offensive_rebound", "points_attempted", "shot_distance", "coordinate_y_raw",
            "type_text", "is_pullup", "is_step_back", "is_driving", "is_running", "is_turnaround", "is_fadeaway",
            "is_assisted", "is_transition", "is_garbage_time", "is_putback"]
COMBOS = {"pra": ("pts", "reb", "ast"), "pr": ("pts", "reb"), "pa": ("pts", "ast"), "ra": ("reb", "ast")}
LABEL = {"pts": "points", "reb": "rebounds", "ast": "assists", "fg3": "threes", "stl": "steals", "blk": "blocks",
         "tov": "turnovers", "pra": "points+rebounds+assists", "pr": "points+rebounds", "pa": "points+assists",
         "ra": "rebounds+assists"}
POS = {"G": "guards", "F": "forwards", "C": "centers"}
_C = {}


def _memo(k, fn):
    if k not in _C:
        _C[k] = fn()
    return _C[k]


def _ordinal(n):
    n = int(n)
    return f"{n}{'th' if 11 <= n % 100 <= 13 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th')}"


def _val(df, stat):
    return df[stat] if stat in df else sum(df[p] for p in COMBOS[stat])


# ---------------------------------------------------------------- data

def pbp(season):
    def load():
        cur = D.season_label()
        p = download(f"{D.BASE}/espn_nba_pbp/play_by_play_{season}.parquet", path("nba", f"play_by_play_{season}.parquet"),
                     6.0 if season >= cur else None)
        x = pd.read_parquet(p, columns=PBP_COLS)
        x = x[x.season_type.isin([2, 3])].copy()
        x["date"] = pd.to_datetime(x.game_date)
        ab = {}
        for hid, hab, aid, aab in x[["home_team_id", "home_team_abbrev", "away_team_id", "away_team_abbrev"]].drop_duplicates().itertuples(index=False):
            ab[hid], ab[aid] = hab, aab
        x["off"] = x.team_id.map(ab)
        home, away = x.home_team_id.map(ab), x.away_team_id.map(ab)
        x["def"] = np.where(x.off == home, away, home)
        fg = x[x.is_field_goal.fillna(False).astype(bool) & ~x.is_free_throw.fillna(False).astype(bool)].copy()
        for c in ("is_made_shot", "is_assisted", "is_transition", "is_garbage_time", "is_pullup", "is_step_back", "is_driving",
                  "is_running", "is_turnaround", "is_fadeaway", "is_putback"):
            fg[c] = fg[c].fillna(False).astype(bool)
        fg["three"] = fg.points_attempted == 3
        fg["corner"] = fg.three & (fg.coordinate_y_raw < 9)
        fg["above"] = fg.three & ~fg.corner
        fg["in10"] = ~fg.three & (fg.shot_distance <= 10)
        fg["mid"] = ~fg.three & (fg.shot_distance > 10)
        fg["spotup"] = fg.type_text.eq("Jump Shot") & ~fg.is_pullup & ~fg.is_step_back & (fg.shot_distance >= 10)
        fg["pts"] = np.where(fg.is_made_shot, fg.points_attempted, 0)
        reb = x[x.is_rebound.fillna(False).astype(bool)].copy()
        return fg, reb
    return _memo(("pbp", season), load)


def team_games(season):
    """Per team-game: what each defense allowed (box + play-by-play), with dates for 'last 10'."""
    def load():
        tb = D.team_box([season])
        tb = tb[tb.season_type.isin([2, 3])].copy()
        g = tb[["game_id", "date", "team", "opp", "pts", "opp_pts", "poss", "fast_break_points", "points_in_paint",
                "offensive_rebounds", "defensive_rebounds", "assists", "field_goals_made", "field_goals_attempted",
                "three_point_field_goals_made", "three_point_field_goals_attempted", "free_throws_attempted",
                "total_turnovers", "steals"]].copy()
        for c in g.columns:
            if c not in ("game_id", "date", "team", "opp"):
                g[c] = pd.to_numeric(g[c], errors="coerce")
        o = g.drop(columns=["date", "opp", "pts", "opp_pts", "poss"]).add_prefix("o_").rename(columns={"o_game_id": "game_id", "o_team": "opp"})
        g = g.merge(o, on=["game_id", "opp"], how="left")          # o_* = what the OPPONENT did vs this team (= allowed)
        g["drtg"] = g.opp_pts / g.poss * 100
        g["own_miss"] = g.field_goals_attempted - g.field_goals_made          # this team's own misses (rebound chances
        g["own_miss3"] = g.three_point_field_goals_attempted - g.three_point_field_goals_made   # for whoever plays them)
        fg, _ = pbp(season)
        f = fg.assign(sp_m=fg.spotup & fg.is_made_shot, in10_m=fg.in10 & fg.is_made_shot, ab_m=fg.above & fg.is_made_shot,
                      c3_m=fg.corner & fg.is_made_shot, tr_pts=np.where(fg.is_transition, fg.pts, 0))
        agg = f.groupby(["game_id", "def"]).agg(
            sp_fga=("spotup", "sum"), sp_fgm=("sp_m", "sum"), in10_fga=("in10", "sum"), in10_fgm=("in10_m", "sum"),
            ab_fga=("above", "sum"), ab_fgm=("ab_m", "sum"), c3_fga=("corner", "sum"), c3_fgm=("c3_m", "sum"),
            tr_pts=("tr_pts", "sum"), fga=("three", "size")).reset_index()
        agg = agg.rename(columns={"def": "team"})
        g = g.merge(agg, on=["game_id", "team"], how="left")
        own = f.groupby(["game_id", "off"]).in10.sum().rename("own_in10").reset_index().rename(columns={"off": "team"})
        g = g.merge(own, on=["game_id", "team"], how="left")
        return g.sort_values("date")
    return _memo(("tg", season), load)


# metric: (label, column builder, higher = allows more?)  -> computed per team over a window of its games
def _team_metrics(g):
    s = lambda c: g[c].sum()
    n = len(g)
    out = {
        "points allowed per game": g.opp_pts.mean(),
        "defensive rating (points allowed per 100 possessions)": s("opp_pts") / s("poss") * 100,
        "pace (possessions per game)": g.poss.mean(),
        "fast-break points allowed per game": g.o_fast_break_points.mean(),
        "transition points allowed per game (play-by-play)": g.tr_pts.mean(),
        "paint points allowed per game": g.o_points_in_paint.mean(),
        "shots inside 10 ft allowed per game": g.in10_fga.mean(),
        "FG% allowed inside 10 ft": s("in10_fgm") / max(s("in10_fga"), 1),
        "threes attempted against per game": g.o_three_point_field_goals_attempted.mean(),
        "3P% allowed": s("o_three_point_field_goals_made") / max(s("o_three_point_field_goals_attempted"), 1),
        "above-the-break 3P% allowed": s("ab_fgm") / max(s("ab_fga"), 1),
        "corner threes attempted against per game": g.c3_fga.mean(),
        "spot-up jumpers made against per game (catch-and-shoot stand-in)": g.sp_fgm.mean(),
        "spot-up jumper share of shots against (catch-and-shoot frequency stand-in)": s("sp_fga") / max(s("fga"), 1),
        "free throws attempted against per game": g.o_free_throws_attempted.mean(),
        "assists allowed per game": g.o_assists.mean(),
        "FG% allowed": s("o_field_goals_made") / max(s("o_field_goals_attempted"), 1),
        "offensive rebounds allowed per game": g.o_offensive_rebounds.mean(),
        "turnovers forced per game": g.o_total_turnovers.mean(),
    }
    out["_n"] = n
    return out


def _opp_own(g):
    """The opponent's own offense: missed shots create rebound chances for the other team, its turnovers steals, etc."""
    return {"missed shots per game (rebound chances)": g.own_miss.mean(),
            "missed threes per game (long rebounds)": g.own_miss3.mean(),
            "turnovers committed per game (their own offense)": g.total_turnovers.mean(),
            "their own shots inside 10 ft per game": g.own_in10.mean() if "own_in10" in g else float("nan")}


# (metric, sign): +1 when "more of this" means more of the player's stat, -1 when it means less. For rebounds, a defense
# that lets his team shoot well means fewer misses to grab (-1); the opponent's own misses are the rebound chances (+1).
STAT_METRICS = {
    "pts": [("points allowed per game", 1), ("defensive rating (points allowed per 100 possessions)", 1), ("pace (possessions per game)", 1),
            ("fast-break points allowed per game", 1), ("transition points allowed per game (play-by-play)", 1), ("paint points allowed per game", 1),
            ("shots inside 10 ft allowed per game", 1), ("FG% allowed inside 10 ft", 1), ("threes attempted against per game", 1), ("3P% allowed", 1),
            ("above-the-break 3P% allowed", 1), ("spot-up jumpers made against per game (catch-and-shoot stand-in)", 1),
            ("spot-up jumper share of shots against (catch-and-shoot frequency stand-in)", 1), ("free throws attempted against per game", 1)],
    "reb": [("missed shots per game (rebound chances)", 1), ("missed threes per game (long rebounds)", 1), ("offensive rebounds allowed per game", 1),
            ("pace (possessions per game)", 1), ("FG% allowed", -1), ("3P% allowed", -1)],
    "ast": [("assists allowed per game", 1), ("FG% allowed", 1), ("pace (possessions per game)", 1), ("3P% allowed", 1),
            ("spot-up jumpers made against per game (catch-and-shoot stand-in)", 1), ("turnovers forced per game", -1)],
    "fg3": [("threes attempted against per game", 1), ("3P% allowed", 1), ("above-the-break 3P% allowed", 1), ("corner threes attempted against per game", 1),
            ("spot-up jumper share of shots against (catch-and-shoot frequency stand-in)", 1), ("spot-up jumpers made against per game (catch-and-shoot stand-in)", 1)],
    "stl": [("turnovers committed per game (their own offense)", 1), ("pace (possessions per game)", 1)],
    "blk": [("their own shots inside 10 ft per game", 1), ("pace (possessions per game)", 1)],
    "tov": [("turnovers forced per game", 1), ("pace (possessions per game)", 1)],
}


def opponent_profile(opp, stat, date, season, pos, box):
    g = team_games(season)
    g = g[g.date < date]
    rows = {}
    for t, x in g.groupby("team"):
        m = _team_metrics(x)
        m.update(_opp_own(x))
        l10 = x.tail(10)
        m10 = _team_metrics(l10)
        m10.update(_opp_own(l10))
        rows[t] = (m, m10)
    if stat in COMBOS:                      # combos: the leading metrics of each part, signs kept
        keys, seen = [], set()
        for part in COMBOS[stat]:
            for k, sg in STAT_METRICS[part][:4]:
                if k not in seen:
                    keys.append((k, sg)); seen.add(k)
    else:
        keys = STAT_METRICS.get(stat, [])
    out = []
    for k, sign in keys:
        for w, idx in (("season", 0), ("last 10", 1)):
            vals = {t: v[idx].get(k) for t, v in rows.items() if v[idx].get(k) is not None and not pd.isna(v[idx].get(k))}
            if opp not in vals or len(vals) < 20:
                continue
            order = sorted(vals, key=lambda t: -vals[t])          # rank 1 = the most (pace: the fastest)
            out.append(dict(metric=k, window=w, value=vals[opp], rank=order.index(opp) + 1, n=len(vals), sign=sign,
                            league=float(np.mean(list(vals.values())))))
    # what this defense allows to the player's position, per game (box), season and last 10
    b = box[(box.season == season) & box.played & (box.date < date)]
    b = b.assign(v=_val(b, stat))
    pg = b[b.pos == pos].groupby(["game_id", "opp", "date"]).v.sum().reset_index()
    for w in ("season", "last 10"):
        vals = {}
        for t, x in pg.groupby("opp"):
            x = x.sort_values("date")
            x = x.tail(10) if w == "last 10" else x
            vals[t] = x.v.mean()
        if opp in vals:
            order = sorted(vals, key=lambda t: -vals[t])
            out.append(dict(metric=f"{LABEL[stat]} allowed to {POS.get(pos, pos)} per game", window=w, value=vals[opp],
                            rank=order.index(opp) + 1, n=len(vals), sign=1, league=float(np.mean(list(vals.values())))))
    return out


# ---------------------------------------------------------------- player

def usage_table(box):
    """Usage% per player-game: (FGA + 0.44 FTA + TOV) share of the team's while he was on the floor."""
    b = box[box.played].copy()
    for c in ("field_goals_attempted", "free_throws_attempted"):
        b[c] = pd.to_numeric(b[c], errors="coerce").fillna(0.0)
    b["poss_used"] = b.field_goals_attempted + 0.44 * b.free_throws_attempted + b.tov
    t = b.groupby(["game_id", "team"]).agg(t_used=("poss_used", "sum"), t_min=("min", "sum"))
    b = b.join(t, on=["game_id", "team"])
    b["usg"] = np.where(b["min"] > 0, b.poss_used * (b.t_min / 5) / (b["min"] * b.t_used.replace(0, np.nan)), np.nan)
    b["fga"] = b.field_goals_attempted
    return b


def player_profile(pid, stat, season, date, box):
    fg, reb = pbp(season)
    me = fg[(fg.shooter_player_id == pid) & (fg.date < date)]
    games = box[(box.pid == pid) & box.played & (box.season == season) & (box.date < date)]
    out = {}
    if stat in ("pts", "pra", "pr", "pa", "fg3") and len(me) >= 20:
        tot_pts = float(games.pts.sum())
        ft_pts = float(pd.to_numeric(games.free_throws_made, errors="coerce").fillna(0).sum())
        made = me[me.is_made_shot]
        part = lambda m: float(made[m].points_attempted.sum())
        out["points mix"] = dict(total=tot_pts, games=len(games),
                                 threes=part(made.three), inside10=part(made.in10), mid=part(made.mid), ft=ft_pts,
                                 transition=float(made[made.is_transition].points_attempted.sum()),
                                 spotup=float(made[made.spotup].points_attempted.sum()),
                                 assisted_share=float(made.is_assisted.mean()) if len(made) else float("nan"))
        a3 = me[me.three]
        out["threes"] = dict(att_pg=len(a3) / max(len(games), 1), pct=float(a3.is_made_shot.mean()) if len(a3) else float("nan"),
                             corner_share=float(a3.corner.mean()) if len(a3) else float("nan"),
                             spotup_share=float(a3.spotup.mean()) if len(a3) else float("nan"))
    if stat in ("reb", "pra", "pr", "ra"):
        r = reb[(reb.rebound_player_id == pid) & (reb.date < date)]
        if len(games):
            ob = int(r.is_offensive_rebound.fillna(False).astype(bool).sum())
            team = games.team.iloc[-1]
            tr = reb[(reb.off == team) & (reb.date < date) & reb.game_id.isin(games.game_id)]
            out["rebounds"] = dict(per_game=float(games.reb.mean()), off_pg=ob / len(games), def_pg=(len(r) - ob) / len(games),
                                   team_share=len(r) / max(len(tr), 1), per36=float(games.reb.sum() / max(games["min"].sum(), 1) * 36))
    return out


def similar_vs_opp(pid, stat, line, side, opp, pos, date, season, box):
    """Same-position players with a similar average (going in) who faced this opponent this season."""
    b = box[box.played & (box.season == season) & (box.date < date)].sort_values("date").copy()
    b["v"] = _val(b, stat)
    b["pre"] = b.groupby("pid").v.transform(lambda s: s.shift().expanding(min_periods=5).mean())
    mine = b[b.pid == pid]
    my_avg = float(mine.v.mean()) if len(mine) else float("nan")
    if not my_avg or np.isnan(my_avg):
        return None
    x = b[(b.opp == opp) & (b.pos == pos) & (b.pid != pid) & (b["min"] >= 15) & b.pre.between(0.7 * my_avg, 1.43 * my_avg)]
    if x.empty:
        return dict(n=0, my_avg=my_avg)
    cleared = (x.v > line) if side == "over" else (x.v < line)
    beat = x.v > x.pre
    best = x.assign(r=x.v - x.pre).sort_values("r", ascending=False)
    ex = lambda q: [f"{r.athlete_display_name} {r.v:g} (averaging {r.pre:.1f})" for r in q.itertuples()]
    return dict(n=len(x), my_avg=my_avg, cleared=int(cleared.sum()), beat_avg=int(beat.sum()), avg_diff=float((x.v - x.pre).mean()),
                best=ex(best.head(3)), worst=ex(best.tail(2).iloc[::-1]))


def with_without(pid, team, stat, line, side, mates, box, ub):
    """Player's games on his current team (this season and last) with vs without each listed teammate (and all of them)."""
    b = box[(box.team == team)]
    mine = ub[(ub.pid == pid) & (ub.team == team)].copy()
    mine["v"] = _val(mine, stat)
    team_dates = sorted(b.date.unique())
    res = []
    played = {}
    for mid, nm in mates:
        rows_m = b[b.pid == mid]
        if rows_m.empty:
            continue
        lo = rows_m.date.min()
        played[mid] = set(rows_m[rows_m.played].date)
        tenure = mine[(mine.date >= lo)]
        w, wo = tenure[tenure.date.isin(played[mid])], tenure[~tenure.date.isin(played[mid])]
        # games missed in a row (most recent team games without him)
        streak = 0
        for dt in reversed(team_dates):
            if dt in played[mid]:
                break
            streak += 1
        res.append(dict(name=nm, streak=streak, with_=_summ(w, line, side), without=_summ(wo, line, side)))
    combo = None
    if len(played) >= 2:
        lo = max(b[b.pid == m].date.min() for m in played)
        t = mine[mine.date >= lo]
        wo = t[t.date.map(lambda d: all(d not in played[m] for m in played))]
        combo = _summ(wo, line, side)
    return res, combo


def _summ(x, line, side):
    if not len(x):
        return dict(n=0)
    hit = (x.v > line) if side == "over" else (x.v < line)
    return dict(n=len(x), avg=float(x.v.mean()), med=float(x.v.median()), hit=int(hit.sum()), mn=float(x["min"].mean()),
                usg=float(x.usg.mean()), fga=float(x.fga.mean()), vals=[float(v) for v in x.sort_values("date").v.tail(8)])


def splits(pid, team, stat, line, side, date, season, ub, home_tonight):
    me = ub[(ub.pid == pid) & (ub.team == team) & (ub.season == season) & (ub.date < date)].copy().sort_values("date")
    me["v"] = _val(me, stat)
    out = {}
    out["season"] = _summ(me, line, side)
    out["last 10"] = _summ(me.tail(10), line, side)
    out["last 5"] = _summ(me.tail(5), line, side)
    out["home"] = _summ(me[me.home == 1], line, side)
    out["away"] = _summ(me[me.home == 0], line, side)
    out["tonight_home"] = home_tonight
    return out


# ---------------------------------------------------------------- talking points

def talking_points(stat, line, side, ww, combo, opp_rows, sim, sp, pos):
    """(strength, text, supports) - strength ~ how far from even x sqrt(sample); supports = 'OVER'/'UNDER'."""
    pts = []
    over = lambda hit, n: hit / n if side == "over" else 1 - hit / n      # share of games the OVER hit

    def add(p_over, n, text):
        if n <= 0:
            return
        s = abs(p_over - 0.5) * math.sqrt(n)
        pts.append((s, text, "OVER" if p_over > 0.5 else ("UNDER" if p_over < 0.5 else "neither")))
    for r in ww:
        wo, tag = r["without"], "this season"
        if wo.get("n", 0) < 2 and r.get("without2", {}).get("n", 0) >= 2:
            wo, tag = r["without2"], "this season and last"
        if wo.get("n", 0) >= 2:
            add(over(wo["hit"], wo["n"]), wo["n"], f"without {r['name']} ({tag}): {wo['hit']}/{wo['n']} {side} {line:g}, "
                f"{wo['avg']:.1f} avg on {wo['mn']:.1f} min, {wo['usg']:.0%} usage")
    if combo and combo.get("n", 0) >= 2:
        add(over(combo["hit"], combo["n"]), combo["n"], f"without all of them together: {combo['hit']}/{combo['n']} {side} {line:g} ({combo['avg']:.1f} avg)")
    for key in ("last 10", "season"):
        x = sp.get(key) or {}
        if x.get("n"):
            add(over(x["hit"], x["n"]), x["n"], f"{key}: {x['hit']}/{x['n']} {side} {line:g} ({x['avg']:.1f} avg, median {x['med']:g})")
    venue = "home" if sp.get("tonight_home") else "away"
    x = sp.get(venue) or {}
    if x.get("n", 0) >= 3:
        add(over(x["hit"], x["n"]), x["n"], f"{venue} this season: {x['hit']}/{x['n']} {side} {line:g} ({x['avg']:.1f} avg, {x['usg']:.0%} usage)")
    if sim and sim.get("n", 0) >= 3:
        add(over(sim["cleared"], sim["n"]), sim["n"], f"similar {POS.get(pos, pos)} vs this opponent: {sim['cleared']}/{sim['n']} went {side} {line:g}, "
            f"{sim['beat_avg']}/{sim['n']} beat their own average")
    for r in opp_rows:
        if r["window"] != "season" or r["n"] < 20:
            continue
        frac = (r["n"] - r["rank"]) / (r["n"] - 1)          # 1.0 = the most of 30, 0 = the least
        lean_over = frac if r.get("sign", 1) > 0 else 1 - frac  # sign -1: more of this means less of his stat
        if r["rank"] <= 8 or r["rank"] >= r["n"] - 7:
            pts.append((abs(lean_over - 0.5) * 3, f"opponent {r['metric']}: {_ordinal(r['rank'])}-most of {r['n']} "
                        f"({_fmt(r['metric'], r['value'])} vs league {_fmt(r['metric'], r['league'])})",
                        "OVER" if lean_over > 0.5 else "UNDER"))
    pts.sort(key=lambda t: -t[0])
    return pts


def _fmt(metric, v):
    return f"{v:.1%}" if ("%" in metric or "share" in metric) else f"{v:.1f}"


# ---------------------------------------------------------------- main

def build(player, stat, side, line, date=None):
    from . import props as PR
    from .check import injuries_for
    PR.CAPTURE = {}
    try:
        PR.check_prop(player, stat, side, line, date=date, nsim=4000)
        C = dict(PR.CAPTURE)
    finally:
        PR.CAPTURE = None
    pid, team, opp, pos, g = C["pid"], C["team"], C["opp"], C["pos"], C["game"]
    gdate = pd.Timestamp(g.date).normalize()
    season = D.season_label(gdate.date())
    E = C["E"]
    box = E.d
    ub = _memo(("usage", str(E.date.date())), lambda: usage_table(box))
    inj, _, src = injuries_for(gdate.date())
    names = {D.norm(n): (q, n) for q, n in box[(box.team == team)].groupby("pid").athlete_display_name.last().items()}
    mates, listed = [], []
    for (t, nm), (st, reason) in inj.items():
        if t != team or nm == D.norm(C["name"]):
            continue
        q = names.get(nm)
        if q:
            listed.append((q[1], st, reason))
            if str(reason).startswith("G League"):     # two-way / assignment: listed Out every night, not an injury absence
                continue
            recent = ub[(ub.pid == q[0]) & (ub.team == team)].tail(10)
            if st in ("Out", "Doubtful", "Questionable") and len(recent) and recent["min"].mean() >= 12:
                mates.append((q[0], q[1]))
    from ..common import OVERRIDES
    for raw in OVERRIDES.get("out_raw", []):
        q = names.get(D.norm(raw))
        if q and (q[0], q[1]) not in mates:
            mates.append((q[0], q[1]))
            listed.append((q[1], "Out", "override from news"))
    ww, combo = with_without(pid, team, stat, line, side, mates, box[box.season == season], ub[ub.season == season])
    ww2, combo2 = with_without(pid, team, stat, line, side, mates, box[box.season >= season - 1], ub[ub.season >= season - 1])
    for r in ww:                            # both seasons alongside (bigger sample, older context)
        r2 = next((x for x in ww2 if x["name"] == r["name"]), None)
        if r2:
            r["with2"], r["without2"] = r2["with_"], r2["without"]
    if combo is None or not combo.get("n"):
        combo = combo2
    opp_rows = opponent_profile(opp, stat, gdate, season, pos, box)
    prof = player_profile(pid, stat, season, gdate, box)
    sim = similar_vs_opp(pid, stat, line, side, opp, pos, gdate, season, box)
    sp = splits(pid, team, stat, line, side, gdate, season, ub, bool(C["home"]))
    tps = talking_points(stat, line, side, ww, combo, opp_rows, sim, sp, pos)
    return dict(name=C["name"], team=team, opp=opp, pos=pos, stat=stat, side=side, line=line, date=gdate, listed=listed,
                ww=ww, combo=combo, opp_rows=opp_rows, prof=prof, sim=sim, sp=sp, tps=tps, inj_src=src,
                data_through=str(box.date.max().date()))


def sections(I):
    """Report sections [(title, [(label, value)])] for pickcheck's renderer."""
    S = []
    side, line, stat = I["side"], I["line"], I["stat"]
    rows = []
    gl = [nm for nm, st, reason in I["listed"] if str(reason).startswith("G League")]
    for nm, st, reason in I["listed"]:
        if nm not in gl:
            rows.append((nm, f"{st}" + (f" ({reason})" if reason else "")))
    if gl:
        rows.append(("G League / two-way (listed out every night)", ", ".join(gl)))
    for r in I["ww"]:
        w, wo = r["with_"], r["without"]
        miss = ("missed the last game" if r["streak"] == 1 else f"missed the last {r['streak']} games") if r["streak"] else "played the last game"
        txt = (f"{miss}. With him: " + (f"{w['hit']}/{w['n']} {side} {line:g}, {w['avg']:.1f} avg, {w['mn']:.1f} min, {w['usg']:.0%} usage, {w['fga']:.1f} FGA"
                                        if w.get("n") else "no games")
               + " | Without him: " + (f"{wo['hit']}/{wo['n']} {side} {line:g}, {wo['avg']:.1f} avg (median {wo['med']:g}), {wo['mn']:.1f} min, "
                                       f"{wo['usg']:.0%} usage, {wo['fga']:.1f} FGA; last games {', '.join(f'{v:g}' for v in wo['vals'])}"
                                       if wo.get("n") else "no games"))
        rows.append((f"with/without {r['name']} (this season)", txt))
        w2, wo2 = r.get("with2") or {}, r.get("without2") or {}
        if wo2.get("n") and wo2.get("n") != wo.get("n"):
            rows.append(("   this season and last", (f"with {w2['hit']}/{w2['n']} ({w2['avg']:.1f} avg)" if w2.get("n") else "with: no games")
                         + f" | without {wo2['hit']}/{wo2['n']} ({wo2['avg']:.1f} avg, {wo2['mn']:.1f} min)"))
    c = I["combo"]
    if c and c.get("n"):
        rows.append(("without all of them", f"{c['hit']}/{c['n']} {side} {line:g}, {c['avg']:.1f} avg, {c['mn']:.1f} min, {c['usg']:.0%} usage"))
    S.append((f"WHO'S OUT ({I['team']}; injury report: {I['inj_src'] or 'official'})", rows or [("", "nobody on the report")]))
    p = I["prof"]
    rows = []
    if "points mix" in p:
        m = p["points mix"]
        T = max(m["total"], 1)
        rows.append(("Where his points come from", f"threes {m['threes'] / T:.0%}, inside 10 ft {m['inside10'] / T:.0%}, mid-range {m['mid'] / T:.0%}, "
                     f"free throws {m['ft'] / T:.0%} | transition {m['transition'] / T:.0%}, spot-up jumpers {m['spotup'] / T:.0%} "
                     f"(catch-and-shoot stand-in); {m['assisted_share']:.0%} of his made shots assisted ({m['games']} games)"))
    if "threes" in p:
        t = p["threes"]
        rows.append(("Threes", f"{t['att_pg']:.1f} attempts a game at {t['pct']:.1%}; {t['corner_share']:.0%} from the corners, "
                     f"{t['spotup_share']:.0%} spot-up"))
    if "rebounds" in p:
        r = p["rebounds"]
        rows.append(("Rebounds", f"{r['per_game']:.1f} a game ({r['off_pg']:.1f} offensive, {r['def_pg']:.1f} defensive), {r['per36']:.1f} per 36, "
                     f"{r['team_share']:.0%} of his team's rebounds while he plays"))
    if rows:
        S.append(("PLAYER PROFILE (play-by-play, this season)", rows))
    rows = []
    for r in I["opp_rows"]:
        rows.append((f"{r['metric']} ({r['window']})", f"{_ordinal(r['rank'])}-most of {r['n']}: {_fmt(r['metric'], r['value'])} "
                     f"(league {_fmt(r['metric'], r['league'])})"))
    S.append((f"{I['opp']} DEFENSE (rank 1 = allows the most)", rows))
    s = I["sim"]
    if s and s.get("n"):
        S.append((f"SIMILAR {POS.get(I['pos'], I['pos']).upper()} VS {I['opp']} THIS SEASON (averaging {0.7 * s['my_avg']:.1f}-{1.43 * s['my_avg']:.1f} {LABEL[stat]} going in)",
                  [("Cleared this line", f"{s['cleared']}/{s['n']} went {side} {line:g}; {s['beat_avg']}/{s['n']} beat their own average "
                    f"(average difference {s['avg_diff']:+.1f})"),
                   ("Best games", "; ".join(s["best"])), ("Worst games", "; ".join(s["worst"]))]))
    sp = I["sp"]
    rows = []
    for k in ("season", "last 10", "last 5", "home", "away"):
        x = sp.get(k) or {}
        if x.get("n"):
            rows.append((k, f"{x['hit']}/{x['n']} {side} {line:g}, {x['avg']:.1f} avg (median {x['med']:g}), {x['mn']:.1f} min, {x['usg']:.0%} usage, {x['fga']:.1f} FGA"))
    rows.append(("tonight", "home" if sp.get("tonight_home") else "away"))
    S.append(("SPLITS (this season)", rows))
    mine = I["side"].upper() if I["side"] in ("over", "under") else "OVER"
    tps = I["tps"]
    pick = tps[:12]                          # strongest overall, then make room for up to 4 from the weaker side
    for side_ in (mine, "UNDER" if mine == "OVER" else "OVER"):
        have = [t for t in pick if t[2] == side_]
        extra = [t for t in tps if t[2] == side_ and t not in pick][:max(0, 4 - len(have))]
        if extra:
            pick = sorted(pick, key=lambda t: -t[0])
            for e in extra:
                drop = next((t for t in reversed(pick) if t[2] != side_ and sum(x[2] == t[2] for x in pick) > 4), None)
                if drop:
                    pick.remove(drop)
                pick.append(e)
    pick.sort(key=lambda t: -t[0])
    rows = [(f"{i + 1}. {'FOR' if sup == mine else 'AGAINST'} the {I['side']}", txt) for i, (sc, txt, sup) in enumerate(pick)]
    S.append(("TALKING POINTS (strongest first; sample sizes in each)", rows or [("", "nothing stands out")]))
    S.append(("DATA", [("Through", f"box scores and play-by-play through {I['data_through']}; injury report as of the run")]))
    return S


def main(argv=None):
    from ..parse import parse
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("pick")
    ap.add_argument("--date")
    a = ap.parse_args(argv)
    p = parse(a.pick, "nba")
    if p.get("market") != "prop":
        raise SystemExit("insights cover NBA player props")
    I = build(p["player"], p["stat"], p["side"], p["line"], a.date)
    for title, rows in sections(I):
        print(title)
        for k, v in rows:
            print(f"  {k:<44} {v}" if k else f"  {v}")
        print()


if __name__ == "__main__":
    main()
