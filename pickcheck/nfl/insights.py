"""Write-up data for an NFL player prop: the facts a detailed write-up is built from, all knowable before kickoff.

    python -m pickcheck "DK Metcalf over 45.5 receiving yards" --insights      (once wired into __main__)
    python -m pickcheck.nfl.insights "DK Metcalf over 45.5 receiving yards" [--date 2026-12-20]

What it adds to the verdict:
  1. GAME: opponent, home/away, spread, total, the team's implied total, roof.
  2. WHO'S OUT / ROLE: the injury report for this week when it is out (otherwise the last published one, labelled), and
     the player's with/without split for every key teammate (the QB, WR/TE with 12%+ of the targets, RB with 20%+ of
     the carries) who is listed or missed recent games: games, average, median, hit rate vs the line, targets, target
     share, carries, snap share. Plus "with the current starting QB".
  3. PLAYER PROFILE (season and last 4 games, play-by-play + weekly stats): targets, target and air-yards share, depth of
     target, YAC, catch rate, red-zone and deep targets, explosive catches; carries, carry share, yards per carry,
     explosive runs, goal-line carries; QB attempts, yards per attempt, completion %, sacks, pressure, deep attempts.
  4. OPPONENT DEFENSE (season and last 4 games), ranked among 32 teams, rank 1 = allows the most (worst defense).
  5. SIMILAR PLAYERS vs this opponent this season: same position, similar average going in, real volume.
  6. SPLITS (this season): season, last 4, home/away, favourite/underdog, with the current QB; last season as context.
  7. TALKING POINTS: the strongest facts tagged FOR/AGAINST the pick with sample sizes (strength = |share-0.5| x sqrt(n)).

Data: nflverse schedules/lines, weekly player stats, snap counts, play-by-play and the official injury report (published
through the week before the one being played until the new week's report is posted). Nothing after the game's date is used.
Sample sizes are in every line. Props: pass_yds, pass_att, completions, rush_yds, rush_att, rec_yds, rec, atd (basic).
"""
from __future__ import annotations

import argparse
import math

import numpy as np
import pandas as pd

from ..common import download, today_et
from ..findname import best_match
from . import data as ND

STAT_COL = {"pass_yds": "passing_yards", "pass_att": "attempts", "completions": "completions", "rush_yds": "rushing_yards",
            "rush_att": "carries", "rec_yds": "receiving_yards", "rec": "receptions", "atd": "tds"}
LABEL = {"pass_yds": "passing yards", "pass_att": "pass attempts", "completions": "completions", "rush_yds": "rushing yards",
         "rush_att": "carries", "rec_yds": "receiving yards", "rec": "receptions", "atd": "touchdowns"}
VOLUME = {"pass_yds": "attempts", "pass_att": "attempts", "completions": "attempts", "rush_yds": "carries", "rush_att": "carries",
          "rec_yds": "targets", "rec": "targets", "atd": "touches"}
PBP_COLS = ["game_id", "season", "week", "season_type", "posteam", "defteam", "play_type", "epa", "qb_dropback", "qb_kneel",
            "qb_spike", "passer_player_id", "receiver_player_id", "rusher_player_id", "yardline_100", "down", "ydstogo",
            "air_yards", "yards_after_catch", "complete_pass", "pass_attempt", "rush_attempt", "qb_hit", "sack", "yards_gained",
            "two_point_attempt", "pass_touchdown", "rush_touchdown", "passing_yards"]
POSNAME = {"WR": "wide receivers", "TE": "tight ends", "RB": "running backs", "QB": "quarterbacks"}
_C = {}


def _memo(k, fn):
    if k not in _C:
        _C[k] = fn()
    return _C[k]


def _ordinal(n):
    n = int(n)
    return f"{n}{'th' if 11 <= n % 100 <= 13 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th')}"


def _num(x):
    return f"{x:g}" if x == x else "n/a"


# ---------------------------------------------------------------- data

def _data_dir():
    from .props import DATA
    return DATA


def _games():
    return _memo("games", ND.games)


def pgames(S):
    """One row per skill player-game (REG, seasons S-1 and S): weekly stats + snaps + schedule context."""
    def load():
        D = _data_dir()
        from . import yards as Y
        W, SN = [], []
        pl_p = f"{D}/players.parquet"
        Y.fetch(pl_p, f"{Y.BASE}/players/players.parquet")
        pl = pd.read_parquet(pl_p, columns=["gsis_id", "pfr_id"]).dropna().drop_duplicates("pfr_id")
        for y in (S - 1, S):
            wp, sp = f"{D}/stats_player_week_{y}.parquet", f"{D}/snap_counts_{y}.parquet"
            age = 6.0 if y >= S else None
            from pathlib import Path
            download(f"{Y.BASE}/stats_player/stats_player_week_{y}.parquet", Path(wp), age)
            download(f"{Y.BASE}/snap_counts/snap_counts_{y}.parquet", Path(sp), age)
            W.append(pd.read_parquet(wp, columns=[
                "player_id", "player_display_name", "position", "season", "week", "season_type", "game_id", "team", "opponent_team",
                "completions", "attempts", "passing_yards", "sacks_suffered", "carries", "rushing_yards", "rushing_tds", "receptions",
                "targets", "receiving_yards", "receiving_tds", "receiving_air_yards", "receiving_yards_after_catch"]))
            SN.append(pd.read_parquet(sp, columns=["game_id", "game_type", "pfr_player_id", "player", "position", "team", "offense_snaps", "offense_pct"]))
        W = pd.concat(W, ignore_index=True)
        W = W[W.season_type == "REG"].drop(columns="season_type")
        SN = pd.concat(SN, ignore_index=True)
        SN = SN[(SN.game_type == "REG") & (SN.offense_snaps > 0)].merge(pl, left_on="pfr_player_id", right_on="pfr_id", how="left")
        SN = SN[SN.gsis_id.notna()][["game_id", "gsis_id", "team", "offense_snaps", "offense_pct", "position", "player"]].rename(
            columns={"gsis_id": "player_id", "position": "sn_pos", "player": "sn_name"}).drop_duplicates(["game_id", "player_id", "team"])
        m = W.merge(SN, on=["game_id", "player_id", "team"], how="outer")
        for c in ["completions", "attempts", "passing_yards", "sacks_suffered", "carries", "rushing_yards", "rushing_tds", "receptions",
                  "targets", "receiving_yards", "receiving_tds", "receiving_air_yards", "receiving_yards_after_catch"]:
            m[c] = m[c].fillna(0)
        m["position"] = m.position.fillna(m.sn_pos).replace({"FB": "RB"})
        m["player_display_name"] = m.player_display_name.fillna(m.sn_name)
        gi = m.game_id.str.split("_", expand=True)
        m["season"] = m.season.fillna(gi[0].astype(int)).astype(int)
        m["week"] = m.week.fillna(gi[1].astype(int)).astype(int)
        m["opponent_team"] = m.opponent_team.fillna(pd.Series(np.where(m.team == gi[3], gi[2], gi[3]), index=m.index))
        m = m[m.position.isin(["QB", "RB", "WR", "TE"])].copy()
        m["played"] = (m.offense_snaps.fillna(0) > 0) | (m.targets + m.carries + m.attempts > 0)
        m = m[m.played].drop(columns=["sn_pos", "sn_name", "pfr_id"], errors="ignore")
        m["tds"] = m.rushing_tds + m.receiving_tds
        m["touches"] = m.carries + m.receptions
        g = _games()[["game_id", "date", "home_team", "away_team", "spread_line", "total_line", "home_score"]]
        m = m.merge(g, on="game_id", how="left")
        m["home"] = (m.team == m.home_team).astype(int)
        m["margin"] = np.where(m.home == 1, m.spread_line, -m.spread_line)          # + = this team favoured
        m["itt"] = (m.total_line + m.margin) / 2
        t = m.groupby(["game_id", "team"]).agg(t_tgt=("targets", "sum"), t_car=("carries", "sum"), t_att=("attempts", "sum"))
        m = m.join(t, on=["game_id", "team"])
        m["tshare"] = m.targets / m.t_tgt.replace(0, np.nan)
        m["cshare"] = m.carries / m.t_car.replace(0, np.nan)
        q = m[m.position == "QB"].sort_values("attempts", ascending=False).drop_duplicates(["game_id", "team"])
        q = q[["game_id", "team", "player_id", "player_display_name"]].rename(columns={"player_id": "qb_id", "player_display_name": "qb_name"})
        m = m.merge(q, on=["game_id", "team"], how="left")
        return m.sort_values(["date", "game_id"]).reset_index(drop=True)
    return _memo(("pg", S), load)


def pbp_s(S):
    def load():
        x = ND.pbp([S], PBP_COLS)
        x = x[x.season_type == "REG"].merge(_games()[["game_id", "date"]], on="game_id", how="left")
        for c in ("qb_hit", "sack", "complete_pass", "pass_attempt", "rush_attempt", "qb_dropback", "qb_kneel", "qb_spike", "two_point_attempt"):
            if c in x:
                x[c] = x[c].fillna(0)
        return x
    return _memo(("pbp", S), load)


def defense_games(S):
    """Per (defence, game): what it allowed - pass and rush from play-by-play."""
    def load():
        x = pbp_s(S)
        x = x[(x.two_point_attempt != 1) & (x.qb_kneel != 1) & (x.qb_spike != 1)]
        p = x[x.pass_attempt == 1]
        d = x[(x.qb_dropback == 1) & x.epa.notna()]
        r = x[(x.rush_attempt == 1)]
        k = ["defteam", "game_id", "date"]
        a = p.groupby(k).agg(att=("pass_attempt", "size"), comp=("complete_pass", "sum"), yds=("passing_yards", "sum")).reset_index()
        e = p.assign(expl=((p.complete_pass == 1) & (p.yards_gained >= 20)).astype(int), deep=(p.air_yards >= 15).astype(int),
                     deepc=((p.air_yards >= 15) & (p.complete_pass == 1)).astype(int)).groupby(k).agg(
            expl=("expl", "sum"), deep=("deep", "sum"), deepc=("deepc", "sum")).reset_index()
        b = d.assign(press=((d.sack == 1) | (d.qb_hit == 1)).astype(int)).groupby(k).agg(
            db=("epa", "size"), dbepa=("epa", "sum"), press=("press", "sum"), sacks=("sack", "sum")).reset_index()
        c = r.assign(expl10=(r.yards_gained >= 10).astype(int)).groupby(k).agg(
            ratt=("rush_attempt", "size"), ryds=("yards_gained", "sum"), repa=("epa", "sum"), rexpl=("expl10", "sum")).reset_index()
        t = a
        for o in (e, b, c):
            t = t.merge(o, on=k, how="outer")
        g = _games()
        sc = pd.concat([g[["game_id", "home_team", "away_score"]].rename(columns={"home_team": "defteam", "away_score": "pa"}),
                        g[["game_id", "away_team", "home_score"]].rename(columns={"away_team": "defteam", "home_score": "pa"})])
        t = t.merge(sc, on=["game_id", "defteam"], how="left")
        return t.sort_values("date").fillna({"pa": np.nan})
    return _memo(("dg", S), load)


# ---------------------------------------------------------------- summaries

def _val(df, stat):
    return df[STAT_COL[stat]]


def _hit(v, line, side):
    return (v > line) if side == "over" else (v < line)


def _summ(x, line, side, stat):
    if not len(x):
        return dict(n=0)
    v = _val(x, stat)
    sn = x.offense_pct.dropna()
    return dict(n=len(x), avg=float(v.mean()), med=float(v.median()), hit=int(_hit(v, line, side).sum()), tgt=float(x.targets.mean()),
                tsh=float(x.tshare.mean()), car=float(x.carries.mean()), csh=float(x.cshare.mean()), att=float(x.attempts.mean()),
                snap=float(sn.mean()) if len(sn) else float("nan"), vals=[float(t) for t in v.tail(8)])


def _vol_txt(x, stat):
    """Volume part of a split line, by what matters for the stat."""
    s = []
    if VOLUME[stat] in ("targets", "touches") or stat in ("rush_yds", "rush_att") and x["tgt"] >= 1:
        s.append(f"{x['tgt']:.1f} targets ({x['tsh']:.0%})" if x["tgt"] == x["tgt"] else "")
    if VOLUME[stat] in ("carries", "touches") or x["car"] >= 3:
        s.append(f"{x['car']:.1f} carries ({x['csh']:.0%})")
    if VOLUME[stat] == "attempts":
        s.append(f"{x['att']:.1f} attempts")
    if x["snap"] == x["snap"]:
        s.append(f"{x['snap']:.0%} snaps")
    return ", ".join(t for t in s if t)


def _line_txt(x, side, line, stat):
    return f"{x['hit']}/{x['n']} {side} {line:g}, {x['avg']:.1f} avg (median {x['med']:g}), {_vol_txt(x, stat)}"


# ---------------------------------------------------------------- opponent defence

def _team_metrics(x):
    """Metrics for one defence over the games in x (rows of defense_games)."""
    s = lambda c: float(x[c].sum())
    n = len(x)
    return {
        "pass yards allowed per game": s("yds") / n,
        "pass attempts faced per game": s("att") / n,
        "yards per pass attempt allowed": s("yds") / max(s("att"), 1),
        "EPA per dropback allowed": s("dbepa") / max(s("db"), 1),
        "completion % allowed": s("comp") / max(s("att"), 1),
        "explosive pass rate allowed (20+ yd catches per attempt)": s("expl") / max(s("att"), 1),
        "deep completion % allowed (air yards 15+)": s("deepc") / max(s("deep"), 1),
        "sack + QB-hit rate per dropback (pressure)": s("press") / max(s("db"), 1),
        "rush yards allowed per game": s("ryds") / n,
        "rush attempts faced per game": s("ratt") / n,
        "yards per carry allowed": s("ryds") / max(s("ratt"), 1),
        "EPA per rush allowed": s("repa") / max(s("ratt"), 1),
        "explosive run rate allowed (10+ yds)": s("rexpl") / max(s("ratt"), 1),
        "points allowed per game": float(x.pa.mean()),
        "_n": n,
    }


PASSY = [("pass yards allowed per game", 1), ("yards per pass attempt allowed", 1), ("EPA per dropback allowed", 1),
         ("completion % allowed", 1), ("explosive pass rate allowed (20+ yd catches per attempt)", 1),
         ("deep completion % allowed (air yards 15+)", 1), ("sack + QB-hit rate per dropback (pressure)", -1),
         ("points allowed per game", 1)]
STAT_METRICS = {
    "pass_yds": PASSY,
    "pass_att": [("pass attempts faced per game", 1), ("rush yards allowed per game", -1), ("EPA per rush allowed", -1),
                 ("yards per carry allowed", -1), ("points allowed per game", 1), ("sack + QB-hit rate per dropback (pressure)", -1)],
    "completions": [("completion % allowed", 1), ("pass attempts faced per game", 1), ("EPA per dropback allowed", 1),
                    ("sack + QB-hit rate per dropback (pressure)", -1), ("rush yards allowed per game", -1),
                    ("deep completion % allowed (air yards 15+)", -1)],
    "rush_yds": [("rush yards allowed per game", 1), ("yards per carry allowed", 1), ("EPA per rush allowed", 1),
                 ("explosive run rate allowed (10+ yds)", 1), ("rush attempts faced per game", 1), ("points allowed per game", 1)],
    "rush_att": [("rush attempts faced per game", 1), ("rush yards allowed per game", 1), ("yards per carry allowed", 1),
                 ("pass yards allowed per game", -1), ("EPA per dropback allowed", -1), ("points allowed per game", 1)],
    "rec_yds": PASSY[:6] + [("sack + QB-hit rate per dropback (pressure)", -1), ("points allowed per game", 1)],
    "rec": [("pass attempts faced per game", 1), ("completion % allowed", 1), ("pass yards allowed per game", 1),
            ("EPA per dropback allowed", 1), ("sack + QB-hit rate per dropback (pressure)", -1), ("points allowed per game", 1)],
    "atd": [("points allowed per game", 1), ("EPA per dropback allowed", 1), ("EPA per rush allowed", 1),
            ("explosive pass rate allowed (20+ yd catches per attempt)", 1), ("explosive run rate allowed (10+ yds)", 1)],
}


def opponent_profile(opp, stat, pos, tdate, S, pg):
    dg = defense_games(S)
    dg = dg[dg.date < tdate]
    rows = {}
    for t, x in dg.groupby("defteam"):
        rows[t] = (_team_metrics(x), _team_metrics(x.tail(4)))
    keys = list(STAT_METRICS.get(stat, []))
    out = []
    for k, sign in keys:
        for w, idx in (("season", 0), ("last 4", 1)):
            vals = {t: v[idx].get(k) for t, v in rows.items() if v[idx].get(k) is not None and not pd.isna(v[idx].get(k))}
            if opp not in vals or len(vals) < 24:
                continue
            order = sorted(vals, key=lambda t: -vals[t])
            out.append(dict(metric=k, window=w, value=vals[opp], rank=order.index(opp) + 1, n=len(vals), sign=sign,
                            league=float(np.mean(list(vals.values())))))
    # what the defence allows to the player's position (weekly stats by opponent_team)
    pcols = []
    if stat in ("rec_yds", "rec") and pos in ("WR", "TE", "RB"):
        pcols = [("receiving_yards", "receiving yards"), ("receptions", "receptions")] if stat == "rec_yds" else [("receptions", "receptions"), ("receiving_yards", "receiving yards")]
    elif stat in ("rush_yds", "rush_att") and pos in ("RB", "QB"):
        pcols = [("rushing_yards", "rushing yards"), ("carries", "carries")] if stat == "rush_yds" else [("carries", "carries"), ("rushing_yards", "rushing yards")]
    elif stat in ("pass_yds", "completions", "pass_att") and pos == "QB":
        pcols = [("rushing_yards", "rushing yards (QB scrambles and runs)")] if False else []
    if pcols:
        b = pg[(pg.season == S) & (pg.date < tdate) & (pg.position == pos)]
        for col, nm in pcols:
            per = b.groupby(["opponent_team", "game_id", "date"])[col].sum().reset_index().sort_values("date")
            for w in ("season", "last 4"):
                vals = {t: (x.tail(4) if w == "last 4" else x)[col].mean() for t, x in per.groupby("opponent_team")}
                if opp in vals and len(vals) >= 24:
                    order = sorted(vals, key=lambda t: -vals[t])
                    out.append(dict(metric=f"{nm} allowed to {POSNAME[pos]} per game", window=w, value=vals[opp], rank=order.index(opp) + 1,
                                    n=len(vals), sign=1, league=float(np.mean(list(vals.values()))),
                                    primary=(col == pcols[0][0])))
    return out


# ---------------------------------------------------------------- player profile

def player_profile(pid, team, pos, stat, S, pg, tdate, pb):
    me = pg[(pg.player_id == pid) & (pg.season == S) & (pg.date < tdate)].sort_values("date")
    out = {}
    for wname, wg in (("season", me), ("last 4", me.tail(4))):
        if wg.empty:
            continue
        gids = set(wg.game_id)
        n = len(wg)
        d = dict(games=n)
        tm = pb[pb.game_id.isin(gids) & (pb.posteam == team)]
        d["targets_pg"] = float(wg.targets.mean())
        d["tshare"] = float(wg.targets.sum() / max(wg.t_tgt.sum(), 1))
        d["snap"] = float(wg.offense_pct.mean()) if wg.offense_pct.notna().any() else float("nan")
        if wg.targets.sum() > 0:
            t = pb[pb.game_id.isin(gids) & (pb.receiver_player_id == pid) & (pb.pass_attempt == 1)]
            tpa = tm[tm.pass_attempt == 1]
            c = t[t.complete_pass == 1]
            d.update(tgt_n=len(t), rec_n=len(c), air_share=float(t.air_yards.sum() / max(tpa.air_yards.sum(), 1)),
                     adot=float(t.air_yards.mean()) if t.air_yards.notna().any() else float("nan"),
                     yac=float(c.yards_after_catch.mean()) if len(c) else float("nan"),
                     catch=len(c) / max(len(t), 1), ypt=float(t.passing_yards.fillna(0).sum() / max(len(t), 1)),
                     rz_n=int((t.yardline_100 <= 20).sum()), rz_share=float((t.yardline_100 <= 20).sum() / max((tpa.yardline_100 <= 20).sum(), 1)),
                     deep_n=int((t.air_yards >= 15).sum()), deep_share=float((t.air_yards >= 15).sum() / max(len(t), 1)),
                     expl_n=int(((t.complete_pass == 1) & (t.yards_gained >= 20)).sum()),
                     expl_rate=float(((t.complete_pass == 1) & (t.yards_gained >= 20)).sum() / max(len(c), 1)))
        if wg.carries.mean() >= 3 or stat in ("rush_yds", "rush_att"):
            r = pb[pb.game_id.isin(gids) & (pb.rusher_player_id == pid) & (pb.rush_attempt == 1) & (pb.qb_kneel != 1)]
            tr = tm[(tm.rush_attempt == 1) & (tm.qb_kneel != 1)]
            d.update(car_n=len(r), car_pg=float(wg.carries.mean()), cshare=float(wg.carries.sum() / max(wg.t_car.sum(), 1)),
                     ypc=float(r.yards_gained.sum() / max(len(r), 1)), expl10_n=int((r.yards_gained >= 10).sum()),
                     expl10=float((r.yards_gained >= 10).sum() / max(len(r), 1)),
                     gl_n=int((r.yardline_100 <= 5).sum()), gl_share=float((r.yardline_100 <= 5).sum() / max((tr.yardline_100 <= 5).sum(), 1)),
                     rz_car=int((r.yardline_100 <= 20).sum()), rush_yds_pg=float(wg.rushing_yards.mean()))
        if pos == "QB" and wg.attempts.sum() > 0:
            q = pb[pb.game_id.isin(gids) & (pb.passer_player_id == pid) & (pb.pass_attempt == 1)]
            db = pb[pb.game_id.isin(gids) & (pb.passer_player_id == pid) & (pb.qb_dropback == 1) & pb.epa.notna()]
            att = float(wg.attempts.sum())
            d.update(att_pg=float(wg.attempts.mean()), ypa=float(wg.passing_yards.sum() / att), comp=float(wg.completions.sum() / att),
                     sacks=int(wg.sacks_suffered.sum()), sack_rate=float(wg.sacks_suffered.sum() / (att + wg.sacks_suffered.sum())),
                     press=float(((db.sack == 1) | (db.qb_hit == 1)).mean()) if len(db) else float("nan"), db_n=len(db),
                     adot_q=float(q.air_yards.mean()) if len(q) else float("nan"),
                     deep_q=float((q.air_yards >= 15).sum() / max(q.air_yards.notna().sum(), 1)),
                     epa_db=float(db.epa.mean()) if len(db) else float("nan"), pass_yds_pg=float(wg.passing_yards.mean()))
        out[wname] = d
    return out


# ---------------------------------------------------------------- teammates / splits

def team_roles(team, S, pg, tdate):
    """Teammates (this season, with this team) with their role: games, target share, carry share, starts at QB."""
    x = pg[(pg.team == team) & (pg.season == S) & (pg.date < tdate)]
    r = x.groupby("player_id").agg(name=("player_display_name", "last"), pos=("position", "last"), gp=("game_id", "nunique"),
                                   tsh=("tshare", "mean"), csh=("cshare", "mean"), att=("attempts", "mean"), last=("date", "max"))
    r["starts"] = x[x.qb_id == x.player_id].groupby("player_id").game_id.nunique()
    r["starts"] = r.starts.fillna(0).astype(int)
    return r


def _through(x):
    d = x.date.max() if len(x) else None
    return str(d.date()) if d is not None and d == d else "no games yet"


def with_without(pid, team, stat, line, side, mates, pg, team_game_ids, lo_season, S, tdate):
    mine = pg[(pg.player_id == pid) & (pg.team == team) & (pg.season >= lo_season) & (pg.date < tdate)]
    res = []
    for mid, nm, role in mates:
        mrow = pg[(pg.player_id == mid) & (pg.team == team) & (pg.season >= lo_season) & (pg.date < tdate)]
        if mrow.empty:
            continue
        played = set(mrow.game_id)
        if role == "QB":                    # started = had the team's most attempts that game; a relief snap isn't 'with him'
            played = set(pg[(pg.team == team) & (pg.qb_id == mid) & (pg.season >= lo_season) & (pg.date < tdate)].game_id)
        lo = mrow.date.min()
        t = mine[mine.date >= lo]
        w, wo = t[t.game_id.isin(played)], t[~t.game_id.isin(played)]
        streak = 0
        for gid in reversed(team_game_ids):
            if gid in played:
                break
            streak += 1
        res.append(dict(pid=mid, name=nm, role=role, streak=streak, with_=_summ(w, line, side, stat), without=_summ(wo, line, side, stat)))
    return res


def splits(pid, team, stat, line, side, tdate, S, pg, home_tonight, fav_tonight, cur_qb):
    me = pg[(pg.player_id == pid) & (pg.season == S) & (pg.date < tdate)].sort_values("date")
    out = {"season": _summ(me, line, side, stat), "last 4": _summ(me.tail(4), line, side, stat),
           "last 2": _summ(me.tail(2), line, side, stat),
           "home": _summ(me[me.home == 1], line, side, stat), "away": _summ(me[me.home == 0], line, side, stat),
           "favourite": _summ(me[me.margin > 0], line, side, stat), "underdog": _summ(me[me.margin < 0], line, side, stat)}
    if cur_qb is not None and cur_qb[0] != pid:
        out["with current QB"] = _summ(me[me.qb_id == cur_qb[0]], line, side, stat)
        out["without current QB"] = _summ(me[me.qb_id != cur_qb[0]], line, side, stat)
        out["with current QB (since last season)"] = _summ(
            pg[(pg.player_id == pid) & (pg.qb_id == cur_qb[0]) & (pg.date < tdate)], line, side, stat)
    prev = pg[(pg.player_id == pid) & (pg.season == S - 1)].sort_values("date")
    out["last season"] = _summ(prev, line, side, stat)
    out["tonight_home"], out["tonight_fav"] = home_tonight, fav_tonight
    return out


def similar_vs_opp(pid, stat, line, side, opp, pos, tdate, S, pg):
    b = pg[(pg.season == S) & (pg.date < tdate) & (pg.position == pos)].sort_values("date").copy()
    b["v"] = _val(b, stat)
    b["pre"] = b.groupby("player_id").v.transform(lambda s: s.shift().expanding(min_periods=3).mean())
    mine = b[b.player_id == pid]
    if mine.empty:
        return None
    my_avg = float(mine.v.mean())
    if not my_avg or np.isnan(my_avg):
        return None
    vol = {"rec_yds": b.targets >= 3, "rec": b.targets >= 3, "rush_yds": b.carries >= 8, "rush_att": b.carries >= 8,
           "pass_yds": b.attempts >= 15, "pass_att": b.attempts >= 15, "completions": b.attempts >= 15,
           "atd": b.snap_ok if "snap_ok" in b else b.offense_snaps.fillna(0) > 0}[stat]
    x = b[(b.opponent_team == opp) & (b.player_id != pid) & vol & b.pre.between(0.7 * my_avg, 1.43 * my_avg)]
    if x.empty:
        return dict(n=0, my_avg=my_avg)
    cleared = _hit(x.v, line, side)
    beat = x.v > x.pre
    best = x.assign(r=x.v - x.pre).sort_values("r", ascending=False)
    ex = lambda q: [f"{r.player_display_name} {r.v:g} (averaging {r.pre:.1f}, wk {int(r.week)})" for r in q.itertuples()]
    return dict(n=len(x), my_avg=my_avg, cleared=int(cleared.sum()), beat_avg=int(beat.sum()), avg_diff=float((x.v - x.pre).mean()),
                best=ex(best.head(3)), worst=ex(best.tail(2).iloc[::-1]))


# ---------------------------------------------------------------- talking points

def _pct_rank(vals, v):
    vals = np.asarray([x for x in vals if x == x])
    return float((vals < v).mean() + 0.5 * (vals == v).mean()) if len(vals) else 0.5


def talking_points(stat, line, side, ww, sp, opp_rows, sim, game, pos):
    pts = []
    def add(p_hit, n, text, w=1.0):
        # p_hit = share of games where the PICK side hit; map to OVER/UNDER support
        if n <= 0:
            return
        s = abs(p_hit - 0.5) * math.sqrt(n) * w
        sup = side.upper() if p_hit > 0.5 else (("UNDER" if side == "over" else "OVER") if p_hit < 0.5 else "neither")
        pts.append((s, text, sup))
    for r in ww:
        wo, tag = r["without"], "this season"
        if wo.get("n", 0) < 2 and r.get("without2", {}).get("n", 0) >= 2:
            wo, tag = r["without2"], "this season and last"
        if wo.get("n", 0) >= 2:
            add(wo["hit"] / wo["n"], wo["n"], f"without {r['name']} ({r['role']}; {tag}): {wo['hit']}/{wo['n']} {side} {line:g}, {wo['avg']:.1f} avg, "
                f"{wo['tgt']:.1f} targets, {wo['car']:.1f} carries, {wo['snap']:.0%} snaps")
    for key in ("last 4", "season"):
        x = sp.get(key) or {}
        if x.get("n"):
            add(x["hit"] / x["n"], x["n"], f"{key}: {_line_txt(x, side, line, stat)}")
    venue = "home" if sp.get("tonight_home") else "away"
    x = sp.get(venue) or {}
    if x.get("n", 0) >= 3:
        add(x["hit"] / x["n"], x["n"], f"{venue} this season: {_line_txt(x, side, line, stat)}")
    fav = "favourite" if sp.get("tonight_fav") else "underdog"
    x = sp.get(fav) or {}
    if x.get("n", 0) >= 3:
        add(x["hit"] / x["n"], x["n"], f"as {'a' if fav == 'favourite' else 'an'} {fav} this season (tonight his team is one): {_line_txt(x, side, line, stat)}")
    x = sp.get("with current QB") or {}
    if x.get("n", 0) >= 3:
        add(x["hit"] / x["n"], x["n"], f"with the current starting QB this season: {_line_txt(x, side, line, stat)}")
    if sim and sim.get("n", 0) >= 3:
        add(sim["cleared"] / sim["n"], sim["n"], f"similar {POSNAME.get(pos, pos)} vs this opponent: {sim['cleared']}/{sim['n']} went {side} {line:g}, "
            f"{sim['beat_avg']}/{sim['n']} beat their own average ({sim['avg_diff']:+.1f} on average)")
    for r in opp_rows:
        if r["n"] < 24:
            continue
        frac = (r["n"] - r["rank"]) / (r["n"] - 1)           # 1.0 = allows the most of 32
        lean_over = frac if r.get("sign", 1) > 0 else 1 - frac
        if r["rank"] <= 8 or r["rank"] >= r["n"] - 7:
            w = 1.0 if r["window"] == "season" else 0.7
            pts.append((abs(lean_over - 0.5) * 3 * w, f"opponent {r['metric']} ({r['window']}): {_ordinal(r['rank'])}-most of {r['n']} "
                        f"({_fmt(r['metric'], r['value'])} vs league {_fmt(r['metric'], r['league'])})", "OVER" if lean_over > 0.5 else "UNDER"))
    if game and game.get("itt_pct") is not None and stat != "atd":
        key = "margin_pct" if stat in ("rush_yds", "rush_att") else "itt_pct"
        pc = game[key]
        if abs(pc - 0.5) >= 0.2:
            if key == "margin_pct":
                txt = (f"game script: favoured by {game['margin']:g}, a bigger favourite than {pc:.0%} of this season's team-games" if game["margin"] > 0
                       else f"game script: underdog by {abs(game['margin']):g}, a bigger underdog than {1 - pc:.0%} of this season's team-games")
            else:
                txt = (f"implied team total {game['itt']:.1f}, higher than {pc:.0%} of this season's team-games" if pc > 0.5
                       else f"implied team total {game['itt']:.1f}, lower than {1 - pc:.0%} of this season's team-games")
            pts.append((abs(pc - 0.5) * 3, txt, "OVER" if pc > 0.5 else "UNDER"))
    pts.sort(key=lambda t: -t[0])
    return pts


def _fmt(metric, v):
    return f"{v:.1%}" if ("%" in metric or "rate" in metric) else (f"{v:.2f}" if "EPA" in metric or "per pass attempt" in metric or "per carry" in metric else f"{v:.1f}")


# ---------------------------------------------------------------- main

def build(player, stat, side, line, date=None):
    if stat not in STAT_COL:
        raise SystemExit(f"NFL insights cover {', '.join(STAT_COL)}; not '{stat}'.")
    S = ND.current_season()
    g = _games()
    pg = pgames(S)
    names = pg.sort_values("date").drop_duplicates("player_id", keep="last").set_index("player_id").player_display_name
    i = best_match(player, names)
    if i is None:
        raise SystemExit(f"No NFL player matching '{player}' in {S - 1}-{S} weekly stats.")
    pid = i
    last = pg[pg.player_id == pid].sort_values("date").iloc[-1]
    team, name, pos = last.team, last.player_display_name, last.position
    today = pd.Timestamp(date) if date else pd.Timestamp(today_et())
    gm = g[(g.season == S) & ((g.home_team == team) | (g.away_team == team)) & (g.date >= today)].sort_values("date")
    if gm.empty:
        raise SystemExit(f"No upcoming {team} game on or after {today.date()}.")
    gm = gm.iloc[0]
    tdate = pd.Timestamp(gm.date).normalize()
    home = gm.home_team == team
    opp = gm.away_team if home else gm.home_team
    margin = (gm.spread_line if home else -gm.spread_line) if gm.spread_line == gm.spread_line else float("nan")
    total = gm.total_line
    itt = (total + margin) / 2 if total == total and margin == margin else float("nan")
    # where tonight's lines sit among this season's team-games (only games with lines already played)
    gs = g[(g.season == S) & g.home_score.notna() & g.total_line.notna() & (g.date < tdate)]
    allm = pd.concat([gs.spread_line, -gs.spread_line])
    allitt = pd.concat([(gs.total_line + gs.spread_line) / 2, (gs.total_line - gs.spread_line) / 2])
    game = dict(opp=opp, home=bool(home), date=tdate, week=int(gm.week), spread=margin, total=total, itt=itt, margin=margin,
                oppitt=(total - margin) / 2 if itt == itt else float("nan"), roof=gm.roof if gm.roof == gm.roof else "unknown",
                itt_pct=_pct_rank(allitt, itt) if itt == itt else None, margin_pct=_pct_rank(allm, margin) if margin == margin else None,
                gameday=str(gm.gameday), gametime=str(gm.get("gametime", "")), game_id=gm.game_id)
    played_games = g[(g.season == S) & g.home_score.notna() & (g.date < tdate) & ((g.home_team == team) | (g.away_team == team))].sort_values("date")
    team_gids = list(played_games.game_id)
    last_gid = team_gids[-1] if team_gids else None
    # injuries
    inj_all = ND.injuries(S)
    inj_note, inj_rows, listed_ids, own_status = "", [], {}, None
    roles = team_roles(team, S, pg, tdate)
    if len(inj_all):
        wk = inj_all[(inj_all.season == S) & (inj_all.team == team)]
        cur = wk[wk.week == int(gm.week)]
        src = cur
        if cur.empty:
            lastwk = int(wk.week.max()) if len(wk) else None
            inj_note = (f"week {int(gm.week)} injury report not published yet; showing the last published report (week {lastwk}) for context only"
                        if lastwk else f"week {int(gm.week)} injury report not published yet")
            src = wk[wk.week == lastwk] if lastwk else wk.iloc[0:0]
        else:
            inj_note = f"week {int(gm.week)} report"
        for r in src.itertuples():
            st = r.report_status if isinstance(r.report_status, str) else None
            ps = r.practice_status if isinstance(getattr(r, "practice_status", None), str) else ""
            if st is None and ps.startswith("Did Not"):
                st = "did not practice"
            elif st is None and ps.startswith("Limited") and r.position in ("QB", "RB", "WR", "TE"):
                st = "limited in practice"
            if st and r.gsis_id == pid:
                own_status = f"{st}" + (f" ({r.report_primary_injury})" if isinstance(r.report_primary_injury, str) else "")
                if cur.empty:
                    own_status += f" on the week {int(src.week.max())} report (this week's isn't out yet)"
            if st and r.gsis_id != pid and (r.position in ("QB", "RB", "WR", "TE") or st in ("Out", "Doubtful", "Questionable")):
                inj_rows.append((r.full_name, r.position, st, r.report_primary_injury if isinstance(r.report_primary_injury, str) else ""))
                if not cur.empty and st in ("Out", "Doubtful", "Questionable", "did not practice"):
                    listed_ids[r.gsis_id] = st
    else:
        inj_note = "injury file unavailable"
    # the quarterback to expect this week (nfl.data.expected_qb): last game's leading passer unless the listing changed
    outs = [r.full_name for r in inj_all[(inj_all.season == S) & (inj_all.team == team) & (inj_all.week == int(gm.week))].itertuples()
            if r.report_status in ("Out", "Doubtful")] if len(inj_all) else []
    eq = ND.expected_qb(g, pg[pg.date < tdate], S, int(gm.week), team, out=outs)
    cur_qb = (eq["id"], eq["name"]) if eq else None
    qb_note = f" ({eq['alt']}: {eq['why']})" if eq and eq["alt"] else ""
    # key teammates
    recent4 = team_gids[-4:]
    mates = []
    for mid, r in roles.iterrows():
        if mid == pid:
            continue
        role = None
        if r.pos == "QB" and r.starts >= 1:
            role = "QB"
        elif r.pos in ("WR", "TE") and r.tsh >= 0.12:
            role = f"{r.pos}, {r.tsh:.0%} target share"
        elif r.pos == "RB" and r.csh >= 0.20:
            role = f"RB, {r.csh:.0%} carry share"
        elif r.pos == "RB" and r.tsh >= 0.12:
            role = f"RB, {r.tsh:.0%} target share"
        if not role or r.gp < 3:
            continue
        played = set(pg[(pg.player_id == mid) & (pg.team == team)].game_id)
        missed = sum(1 for gid in recent4 if gid not in played)
        if mid in listed_ids or missed >= 1:
            mates.append((mid, r["name"], role, (r.tsh if r.pos != "RB" else max(r.csh, r.tsh)), listed_ids.get(mid)))
    mates.sort(key=lambda t: (t[2] != "QB", -(t[3] if t[3] == t[3] else 0)))
    mates = mates[:6]
    mt = [(m[0], m[1], m[2]) for m in mates]
    ww = with_without(pid, team, stat, line, side, mt, pg, team_gids, S, S, tdate)
    ww2 = with_without(pid, team, stat, line, side, mt, pg, team_gids, S - 1, S, tdate)
    status = {m[0]: m[4] for m in mates}
    for r in ww:
        r["status"] = status.get(r["pid"])
        r2 = next((x for x in ww2 if x["pid"] == r["pid"]), None)
        if r2:
            r["with2"], r["without2"] = r2["with_"], r2["without"]
    pb = pbp_s(S)
    pb = pb[pb.date < tdate]
    prof = player_profile(pid, team, pos, stat, S, pg, tdate, pb)
    opp_rows = opponent_profile(opp, stat, pos, tdate, S, pg)
    sim = similar_vs_opp(pid, stat, line, side, opp, pos, tdate, S, pg)
    sp = splits(pid, team, stat, line, side, tdate, S, pg, bool(home), bool(margin > 0) if margin == margin else False, cur_qb)
    tps = talking_points(stat, line, side, ww, sp, opp_rows, sim, game, pos)
    return dict(name=name, pid=pid, team=team, opp=opp, pos=pos, stat=stat, side=side, line=line, date=tdate, game=game, inj_note=inj_note,
                inj_rows=inj_rows, own_status=own_status, cur_qb=cur_qb, qb_note=qb_note, ww=ww, prof=prof, opp_rows=opp_rows, sim=sim, sp=sp, tps=tps,
                data_through=_through(pg[(pg.season == S) & (pg.date < tdate)]), last_game_id=last_gid, n_team_games=len(team_gids))


def sections(I):
    S = []
    side, line, stat = I["side"], I["line"], I["stat"]
    gm = I["game"]
    S.append((f"GAME ({I['name']}, {I['team']} {I['pos']})", [
        ("Opponent", f"{'vs' if gm['home'] else '@'} {I['opp']}, week {gm['week']}, {gm['gameday']} {gm['gametime']}".strip()),
        ("Line", (f"{I['team']} {'-' if gm['spread'] > 0 else '+'}{abs(gm['spread']):g}, total {gm['total']:g}; implied {I['team']} {gm['itt']:.1f}, "
                  f"{I['opp']} {gm['oppitt']:.1f}" if gm["spread"] == gm["spread"] and gm["total"] == gm["total"] else "no spread/total posted yet")),
        ("Roof", str(gm["roof"])),
        ("Starting QB (expected)", I["cur_qb"][1] + I.get("qb_note", "") if I["cur_qb"] else "unknown")]))
    rows = []
    if I.get("own_status"):
        rows.append((f"*** {I['name']} HIMSELF", f"{I['own_status']} on the injury report; check he is playing"))
    for nm, pos, st, why in I["inj_rows"]:
        rows.append((nm, f"{pos}, {st}" + (f" ({why})" if why else "")))
    if not rows:
        rows.append(("", "no one listed Out/Doubtful/Questionable"))
    for r in I["ww"]:
        w, wo = r["with_"], r["without"]
        miss = ("missed the last game" if r["streak"] == 1 else f"missed the last {r['streak']} games") if r["streak"] else "played the last game"
        st = f"{r['status']}; " if r.get("status") else ""
        txt = (f"{st}{miss}. With him: " + (_line_txt(w, side, line, stat) if w.get("n") else "no games")
               + " | Without him: " + (_line_txt(wo, side, line, stat) + f"; last games {', '.join(f'{v:g}' for v in wo['vals'])}" if wo.get("n") else "no games"))
        rows.append((f"with/without {r['name']} ({r['role']})", txt))
        w2, wo2 = r.get("with2") or {}, r.get("without2") or {}
        if wo2.get("n") and wo2.get("n") != wo.get("n"):
            rows.append(("   this season and last", (f"with {w2['hit']}/{w2['n']} ({w2['avg']:.1f} avg)" if w2.get("n") else "with: no games")
                         + f" | without {wo2['hit']}/{wo2['n']} ({wo2['avg']:.1f} avg, {wo2['tgt']:.1f} targets, {wo2['car']:.1f} carries)"))
    S.append((f"WHO'S OUT / ROLE ({I['team']}; {I['inj_note']})", rows))
    rows = []
    for wname in ("season", "last 4"):
        p = I["prof"].get(wname)
        if not p:
            continue
        pre = f"{wname} ({p['games']} g)"
        if "tgt_n" in p:
            rows.append((f"{pre}: targets", f"{p['targets_pg']:.1f} a game ({p['tgt_n']} total), {p['tshare']:.0%} of team targets, {p['air_share']:.0%} of team air yards, "
                         f"aDOT {p['adot']:.1f}, catch rate {p['catch']:.0%} ({p['rec_n']}/{p['tgt_n']}), {p['ypt']:.1f} yds per target, YAC {p['yac']:.1f} per catch"))
            rows.append((f"{pre}: where", f"{p['rz_n']} red-zone targets ({p['rz_share']:.0%} of team's), {p['deep_n']} deep targets (15+ air yds, {p['deep_share']:.0%} of his), "
                         f"{p['expl_n']} catches of 20+ ({p['expl_rate']:.0%} of receptions), snap share {p['snap']:.0%}"))
        if "car_n" in p:
            rows.append((f"{pre}: rushing", f"{p['car_pg']:.1f} carries a game ({p['car_n']} total), {p['cshare']:.0%} of team carries, {p['ypc']:.2f} yds/carry, "
                         f"{p['expl10_n']} runs of 10+ ({p['expl10']:.0%}), {p['gl_n']} goal-line carries ({p['gl_share']:.0%} of team's), {p['rz_car']} red-zone carries"))
        if "att_pg" in p:
            rows.append((f"{pre}: passing", f"{p['att_pg']:.1f} attempts a game, {p['pass_yds_pg']:.1f} yds a game, {p['ypa']:.2f} Y/A, {p['comp']:.1%} completions, aDOT {p['adot_q']:.1f}, "
                         f"deep attempts {p['deep_q']:.0%}, EPA/dropback {p['epa_db']:+.2f}"))
            rows.append((f"{pre}: pressure", f"{p['sacks']} sacks ({p['sack_rate']:.1%} of dropbacks), sack or QB hit on {p['press']:.1%} of {p['db_n']} dropbacks"
                         + (f"; also {p['car_pg']:.1f} carries, {p['rush_yds_pg']:.1f} rush yds a game" if "car_n" in p else "")))
    if rows:
        S.append(("PLAYER PROFILE (play-by-play and weekly stats)", rows))
    rows = []
    for r in I["opp_rows"]:
        rows.append((f"{r['metric']} ({r['window']})", f"{_ordinal(r['rank'])}-most of {r['n']}: {_fmt(r['metric'], r['value'])} (league {_fmt(r['metric'], r['league'])})"))
    S.append((f"{I['opp']} DEFENSE (rank 1 = allows the most)", rows or [("", "not enough games")]))
    s = I["sim"]
    if s and s.get("n"):
        S.append((f"SIMILAR {POSNAME.get(I['pos'], I['pos']).upper()} VS {I['opp']} THIS SEASON (averaging {0.7 * s['my_avg']:.1f}-{1.43 * s['my_avg']:.1f} {LABEL[stat]} going in)",
                  [("Cleared this line", f"{s['cleared']}/{s['n']} went {side} {line:g}; {s['beat_avg']}/{s['n']} beat their own average (average difference {s['avg_diff']:+.1f})"),
                   ("Best games", "; ".join(s["best"])), ("Worst games", "; ".join(s["worst"]))]))
    elif s:
        S.append((f"SIMILAR {POSNAME.get(I['pos'], I['pos']).upper()} VS {I['opp']}", [("", "no comparable player has faced them this season")]))
    sp = I["sp"]
    rows = []
    for k in ("season", "last 4", "last 2", "home", "away", "favourite", "underdog", "with current QB", "without current QB",
              "with current QB (since last season)", "last season"):
        x = sp.get(k) or {}
        if x.get("n"):
            tag = k + (" (tonight)" if (k == ("home" if sp["tonight_home"] else "away")) or (k == ("favourite" if sp["tonight_fav"] else "underdog")) else "")
            tag += " [2025, context]" if k == "last season" else ""
            rows.append((tag, f"n={x['n']}: {_line_txt(x, side, line, stat)}"))
    rows.append(("tonight", f"{'home' if sp['tonight_home'] else 'away'}, {'favourite' if sp['tonight_fav'] else 'underdog'}"))
    S.append(("SPLITS (this season unless marked)", rows))
    mine = side.upper()
    tps = I["tps"]
    pick = tps[:12]
    other = "UNDER" if mine == "OVER" else "OVER"
    for side_ in (mine, other):
        have = [t for t in pick if t[2] == side_]
        extra = [t for t in tps if t[2] == side_ and t not in pick][:max(0, 4 - len(have))]
        for e in extra:
            drop = next((t for t in reversed(pick) if t[2] != side_ and sum(x[2] == t[2] for x in pick) > 4), None)
            if drop:
                pick.remove(drop)
            pick.append(e)
    pick.sort(key=lambda t: -t[0])
    rows = [(f"{i + 1}. {'FOR' if sup == mine else ('AGAINST' if sup == other else 'NEUTRAL')} the {side}", txt)
            for i, (sc, txt, sup) in enumerate(pick)]
    S.append(("TALKING POINTS (strongest first; sample sizes in each)", rows or [("", "nothing stands out")]))
    S.append(("DATA", [("Through", f"weekly stats and play-by-play through {I['data_through']} ({I['n_team_games']} {I['team']} games this season); "
                        f"injury report: {I['inj_note']}")]))
    return S


def main(argv=None):
    from ..parse import parse
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("pick")
    ap.add_argument("--date")
    a = ap.parse_args(argv)
    p = parse(a.pick, "nfl")
    if p.get("market") != "prop":
        raise SystemExit("insights cover NFL player props")
    I = build(p["player"], p["stat"], p["side"], p["line"], a.date)
    for title, rows in sections(I):
        print(title)
        for k, v in rows:
            print(f"  {k:<44} {v}" if k else f"  {v}")
        print()


if __name__ == "__main__":
    main()
