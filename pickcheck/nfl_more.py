"""More NFL analytics for the app (free: the nflverse play-by-play and FTN charting already on disk).

    python -m pickcheck.nfl_more        # adds them to the last NFL build (app/nfl/*.json) in under a minute

What it adds:
- Advanced stats for every player on the board, this season and his last 3 games, with his rank among his position
  (rank 1 = the best; minimum volume to be ranked):
    receiving: targets, catches and yards a game, yards after catch and YAC over expected per catch, EPA and first downs
      per target, deep (20+ air yards), end-zone, red-zone and 3rd-down targets, 20+ yard catches, catchable-target and
      drop rates and contested targets (FTN charting), target share when his team trails or leads by 7+;
    rushing: carries and yards a game, success rate, 10+ yard runs, stuffs (no gain or a loss), EPA a carry, first
      downs, inside-5 carries, the long run, carry share when leading or trailing by 7+;
    passing: dropbacks, attempts and yards a game, EPA a dropback, CPOE, air yards an attempt, deep attempts, sack and
      QB-hit rates, scrambles, play-action rate (FTN), TD and INT rates.
- Situations on every game-log row (dome or outdoors, division game, days of rest, temperature, wind, and that week's
  opponent's pass and run defense rank), plus this game's situation, so the app shows hit rates by situation.
- Each game's offense-vs-defense matchup: plays a game, pass rate over expected, neutral pass rate, EPA a play (pass
  and run), success rate, explosive plays, red-zone TD rate, 3rd-down rate and sack rate, ranks of 32; and for a team
  whose season passing is mostly another quarterback's, how it rates with the one expected this week.
"""
from __future__ import annotations

import json
import time

import numpy as np
import pandas as pd

from .common import ROOT

DATA = ROOT / "data" / "nfl"
OUT_DIR = ROOT / "app" / "nfl"
PBP_COLS = ["season", "week", "season_type", "game_id", "play_id", "posteam", "defteam", "home_team", "away_team", "play_type",
            "pass_attempt", "rush_attempt", "qb_dropback", "sack", "qb_hit", "qb_scramble", "passer_player_id", "receiver_player_id",
            "rusher_player_id", "complete_pass", "yards_gained", "air_yards", "yards_after_catch", "xyac_mean_yardage", "epa", "success",
            "first_down", "touchdown", "pass_touchdown", "rush_touchdown", "interception", "yardline_100", "down", "score_differential",
            "wp", "pass_oe", "xpass", "cpoe", "two_point_attempt", "fixed_drive", "fixed_drive_result", "half_seconds_remaining", "qtr",
            "roof", "temp", "wind", "div_game"]


def _r(x, d=3):
    try:
        return None if x is None or not np.isfinite(float(x)) else round(float(x), d)
    except (TypeError, ValueError):
        return None


def load(S):
    """Regular-season plays of seasons S-1 and S (run and pass plays, sacks and scrambles; no two-point tries), FTN joined."""
    parts = []
    for y in (S - 1, S):
        f = DATA / f"pbp_{y}.parquet"
        if f.exists():
            d = pd.read_parquet(f)
            parts.append(d[[c for c in PBP_COLS if c in d.columns]])
    d = pd.concat(parts, ignore_index=True)
    d = d[(d.season_type == "REG") & (d.two_point_attempt != 1) & d.play_type.isin(["pass", "run"]) & d.posteam.notna()].copy()
    for y in (S - 1, S):
        f = DATA / f"ftn_charting_{y}.parquet"
        if f.exists():
            ft = pd.read_parquet(f, columns=["nflverse_game_id", "nflverse_play_id", "is_play_action", "is_catchable_ball", "is_contested_ball", "is_drop",
                                             "is_screen_pass"])
            ft = ft.rename(columns={"nflverse_game_id": "game_id", "nflverse_play_id": "play_id"})
            ft["play_id"] = pd.to_numeric(ft.play_id, errors="coerce")
            d = d.merge(ft, on=["game_id", "play_id"], how="left", suffixes=("", f"_{y}"))
            for c in ("is_play_action", "is_catchable_ball", "is_contested_ball", "is_drop", "is_screen_pass"):
                if f"{c}_{y}" in d:
                    d[c] = d[c].combine_first(d.pop(f"{c}_{y}"))
    for c in ("is_play_action", "is_catchable_ball", "is_contested_ball", "is_drop", "is_screen_pass"):
        if c not in d:
            d[c] = np.nan
    d["gkey"] = d.season.astype(str) + "_" + d.week.astype(int).astype(str).str.zfill(2)
    return d


# ---------------------------------------------------------------- player-game counts
def _flag(s):
    """An FTN true/false column as 1.0 / 0.0, NaN where the play wasn't charted."""
    return pd.to_numeric(s.map({True: 1.0, False: 0.0, 1: 1.0, 0: 0.0}), errors="coerce")


def player_games(d):
    """One row per player per game with the raw counts every advanced stat is built from."""
    k = ["season", "week", "game_id", "posteam"]
    lead, trail = d.score_differential >= 7, d.score_differential <= -7
    # receiving
    tg = d[(d.play_type == "pass") & d.receiver_player_id.notna() & (d.sack != 1)].copy()
    tg["deep"] = (tg.air_yards >= 20).astype(int)
    tg["ez"] = (tg.air_yards.notna() & (tg.air_yards >= tg.yardline_100)).astype(int)
    tg["rz_t"] = (tg.yardline_100 <= 20).astype(int)
    tg["third_t"] = (tg.down == 3).astype(int)
    tg["catch"] = tg.complete_pass.fillna(0)
    tg["ryds"] = np.where(tg.catch == 1, tg.yards_gained, 0)
    tg["yac"] = np.where(tg.catch == 1, tg.yards_after_catch.fillna(0), 0)
    tg["xyac"] = np.where((tg.catch == 1) & tg.xyac_mean_yardage.notna(), tg.xyac_mean_yardage, np.nan)
    tg["yac_x"] = np.where(tg.xyac.notna(), tg.yac, np.nan)
    tg["c20"] = ((tg.catch == 1) & (tg.yards_gained >= 20)).astype(int)
    tg["fd_t"] = tg.first_down.fillna(0)
    tg["t_lead"], tg["t_trail"] = lead[tg.index].astype(int), trail[tg.index].astype(int)
    tg["catchable"] = _flag(tg.is_catchable_ball)
    tg["drop"] = _flag(tg.is_drop)
    tg["contested"] = _flag(tg.is_contested_ball)
    tg["ftn_t"] = tg.is_catchable_ball.notna().astype(int)
    R = tg.groupby(k + ["receiver_player_id"]).agg(tgt=("catch", "size"), rec=("catch", "sum"), ryds=("ryds", "sum"), yac=("yac", "sum"),
                                                   xyac=("xyac", "sum"), yac_x=("yac_x", "sum"), nx=("xyac", "count"), epa_t=("epa", "sum"),
                                                   fd_t=("fd_t", "sum"), deep=("deep", "sum"), ez=("ez", "sum"), rz_t=("rz_t", "sum"),
                                                   third_t=("third_t", "sum"), c20=("c20", "sum"), t_lead=("t_lead", "sum"),
                                                   t_trail=("t_trail", "sum"), catchable=("catchable", "sum"), drop=("drop", "sum"),
                                                   contested=("contested", "sum"), ftn_t=("ftn_t", "sum")).reset_index()
    R = R.rename(columns={"receiver_player_id": "pid"})
    # team context for shares
    T = d[(d.play_type == "pass") & d.receiver_player_id.notna() & (d.sack != 1)].assign(
        third=lambda x: (x.down == 3).astype(int), tl=lambda x: (x.score_differential >= 7).astype(int),
        tt=lambda x: (x.score_differential <= -7).astype(int)).groupby(k).agg(T_third=("third", "sum"), T_lead=("tl", "sum"), T_trail=("tt", "sum")).reset_index()
    Tr = d[d.play_type == "run"].assign(cl=lambda x: (x.score_differential >= 7).astype(int), ct=lambda x: (x.score_differential <= -7).astype(int)).groupby(k).agg(
        T_car=("play_id", "size"), T_clead=("cl", "sum"), T_ctrail=("ct", "sum")).reset_index()
    # rushing
    ru = d[(d.play_type == "run") & d.rusher_player_id.notna()].copy()
    ru["succ"] = ru.success.fillna(0)
    ru["r10"] = (ru.yards_gained >= 10).astype(int)
    ru["stuff"] = (ru.yards_gained <= 0).astype(int)
    ru["i5"] = (ru.yardline_100 <= 5).astype(int)
    ru["fd_r"] = ru.first_down.fillna(0)
    ru["c_lead"], ru["c_trail"] = lead[ru.index].astype(int), trail[ru.index].astype(int)
    ru["scr"] = ru.qb_scramble.fillna(0)
    U = ru.groupby(k + ["rusher_player_id"]).agg(car=("succ", "size"), rush_yds=("yards_gained", "sum"), succ=("succ", "sum"), r10=("r10", "sum"),
                                                 stuff=("stuff", "sum"), epa_r=("epa", "sum"), fd_r=("fd_r", "sum"), i5=("i5", "sum"),
                                                 long=("yards_gained", "max"), c_lead=("c_lead", "sum"), c_trail=("c_trail", "sum"),
                                                 scr=("scr", "sum")).reset_index().rename(columns={"rusher_player_id": "pid"})
    # passing (dropbacks: passes, sacks, scrambles)
    db = d[d.qb_dropback == 1].copy()
    db["qb"] = db.passer_player_id.where(db.passer_player_id.notna(), db.rusher_player_id)
    db = db[db.qb.notna()]
    db["att"] = ((db.pass_attempt == 1) & (db.sack != 1)).astype(int)
    db["cmp"] = db.complete_pass.fillna(0)
    db["pyds"] = np.where((db.play_type == "pass") & (db.sack != 1), db.yards_gained, 0)
    db["iay"] = np.where(db.att == 1, db.air_yards.fillna(0), 0)
    db["deep_a"] = ((db.att == 1) & (db.air_yards >= 20)).astype(int)
    db["sk"] = db.sack.fillna(0)
    db["hit"] = db.qb_hit.fillna(0)
    db["scrm"] = db.qb_scramble.fillna(0)
    db["ptd"] = db.pass_touchdown.fillna(0)
    db["ints"] = db.interception.fillna(0)
    db["pa"] = np.where(db.att == 1, _flag(db.is_play_action), np.nan)
    db["ftn_a"] = ((db.att == 1) & db.is_play_action.notna()).astype(int)
    db["cp"] = np.where(db.att == 1, db.cpoe, np.nan)
    Q = db.groupby(k + ["qb"]).agg(dropbacks=("att", "size"), att=("att", "sum"), cmp=("cmp", "sum"), pyds=("pyds", "sum"), epa_db=("epa", "sum"),
                                   iay=("iay", "sum"), deep_a=("deep_a", "sum"), sk=("sk", "sum"), hit=("hit", "sum"), scrm=("scrm", "sum"),
                                   ptd=("ptd", "sum"), ints=("ints", "sum"), pa=("pa", "sum"), ftn_a=("ftn_a", "sum"), cpoe_s=("cp", "sum"),
                                   cpoe_n=("cp", "count")).reset_index().rename(columns={"qb": "pid"})
    P = R.merge(U, on=k + ["pid"], how="outer").merge(Q, on=k + ["pid"], how="outer")
    P = P.merge(T, on=k, how="left").merge(Tr, on=k, how="left")
    num = [c for c in P.columns if c not in k + ["pid"] and c != "long"]
    P[num] = P[num].fillna(0)
    return P


# what each stat is, how it's built from the counts, its format, and whether lower is better (rank direction)
ADV = {
    # receiving
    "tgt_g": ("tgt", None, "n1", False), "rec_g": ("rec", None, "n1", False), "ryds_g": ("ryds", None, "n1", False),
    "yac_rec": ("yac", "rec", "n1", False), "yacoe": (("yac_x", "-", "xyac"), "nx", "n1", False), "epa_t": ("epa_t", "tgt", "n2", False),
    "fd_t": ("fd_t", "tgt", "pct", False), "deep_t": ("deep", "tgt", "pct", False), "ez_g": ("ez", None, "n2", False), "rzt_g": ("rz_t", None, "n2", False),
    "third_sh": ("third_t", "T_third", "pct", False), "c20_g": ("c20", None, "n2", False), "catchable": ("catchable", "ftn_t", "pct", False),
    "drop": ("drop", "catchable", "pct", True), "contested": ("contested", "ftn_t", "pct", False),
    "tsh_lead": ("t_lead", "T_lead", "pct", False), "tsh_trail": ("t_trail", "T_trail", "pct", False),
    # rushing
    "car_g": ("car", None, "n1", False), "rush_g": ("rush_yds", None, "n1", False), "succ_r": ("succ", "car", "pct", False),
    "r10": ("r10", "car", "pct", False), "stuff": ("stuff", "car", "pct", True), "epa_r": ("epa_r", "car", "n2", False),
    "fd_r": ("fd_r", "car", "pct", False), "i5_g": ("i5", None, "n2", False), "long": ("long", "max", "n0", False),
    "csh_lead": ("c_lead", "T_clead", "pct", False), "csh_trail": ("c_trail", "T_ctrail", "pct", False), "scr_g": ("scrm", None, "n1", False),
    # passing
    "db_g": ("dropbacks", None, "n1", False), "att_g": ("att", None, "n1", False), "pyds_g": ("pyds", None, "n1", False),
    "epa_db": ("epa_db", "dropbacks", "n2", False), "cpoe": ("cpoe_s", "cpoe_n", "n1", False), "iay": ("iay", "att", "n1", False),
    "deep_a": ("deep_a", "att", "pct", False), "sack_r": ("sk", "dropbacks", "pct", True), "hit_r": ("hit", "dropbacks", "pct", True),
    "pa_r": ("pa", "ftn_a", "pct", False), "td_r": ("ptd", "att", "pct", False), "int_r": ("ints", "att", "pct", True),
}
# the volume a player needs to be ranked (season totals) and which stats rank against which position group
GROUP = {"rec": ("tgt", 25), "rush": ("car", 40), "pass": ("dropbacks", 120)}
STAT_GROUP = {k: ("pass" if k in ("db_g", "att_g", "pyds_g", "epa_db", "cpoe", "iay", "deep_a", "sack_r", "hit_r", "pa_r", "td_r", "int_r")
                  else "rush" if k in ("car_g", "rush_g", "succ_r", "r10", "stuff", "epa_r", "fd_r", "i5_g", "long", "csh_lead", "csh_trail", "scr_g")
                  else "rec") for k in ADV}


def _value(rows, spec):
    """One advanced stat over a set of player-games (a ratio of sums, or a per-game average)."""
    num, den, _, _ = spec
    if not len(rows):
        return None
    if den == "max":
        v = rows[num].max()
        return _r(v, 0) if pd.notna(v) else None
    if isinstance(num, tuple):
        a = rows[num[0]].sum() - rows[num[2]].sum()
    else:
        a = rows[num].sum()
    if den is None:
        return _r(a / len(rows), 2)
    b = rows[den].sum()
    if not b:
        return None
    v = a / b
    return _r(v, 1) if num == "cpoe_s" else _r(v, 3)       # nflverse CPOE is already in percentage points


def advanced(P, pids, pos_of, S):
    """Season and last-3 values for every stat, and each player's rank among his position (rank 1 = best)."""
    cur = P[P.season == S]
    out, league = {}, {}
    # league tables for ranks: every player at the position with enough volume
    tot = cur.groupby("pid").agg({c: "sum" for c in ("tgt", "car", "dropbacks")})
    ranks = {}
    for key, spec in ADV.items():
        grp = STAT_GROUP[key]
        vol, mn = GROUP[grp]
        elig = tot.index[tot[vol] >= mn]
        vals = {}
        sub = cur[cur.pid.isin(elig)]
        for pid, rows in sub.groupby("pid"):
            v = _value(rows, spec)
            if v is not None:
                vals[pid] = v
        league[key] = vals
        by_pos = {}
        for pid, v in vals.items():
            by_pos.setdefault(pos_of.get(pid, "?"), []).append((v, pid))
        for pos, L in by_pos.items():
            L.sort(key=lambda z: z[0], reverse=not spec[3])
            for i, (v, pid) in enumerate(L):
                ranks.setdefault(pid, {})[key] = (i + 1, len(L))
    for pid in pids:
        mine = cur[cur.pid == pid].sort_values("week")
        if mine.empty:
            continue
        last3 = mine.tail(3)
        has = dict(rec=mine.tgt.sum() >= 5, rush=mine.car.sum() >= 5, pass_=mine.dropbacks.sum() >= 20)
        d = {}
        for key, spec in ADV.items():
            if not has["pass_" if STAT_GROUP[key] == "pass" else STAT_GROUP[key]]:
                continue
            a, b = _value(mine, spec), _value(last3, spec)
            if a is None and b is None:
                continue
            rk = ranks.get(pid, {}).get(key)
            d[key] = dict(season=a, last3=b, rank=rk[0] if rk else None, of=rk[1] if rk else None)
        out[pid] = d
    return out, league


LEAD = {"QB": ["pyds_g", "att_g", "epa_db", "cpoe", "iay", "deep_a", "td_r", "int_r", "sack_r", "rush_g"],
        "RB": ["car_g", "rush_g", "succ_r", "r10", "epa_r", "i5_g", "tgt_g", "ryds_g", "yac_rec"],
        "WR": ["tgt_g", "ryds_g", "rec_g", "yac_rec", "yacoe", "epa_t", "deep_t", "ez_g", "rzt_g", "third_sh", "drop"],
        "TE": ["tgt_g", "ryds_g", "rec_g", "yac_rec", "yacoe", "epa_t", "ez_g", "rzt_g", "third_sh"]}


def leaders(league, pos_of, names, team_of, games_of, n=10):
    """The league's top n at each position for the main stats (the same volume minimums as the ranks)."""
    out = {}
    for pos, keys in LEAD.items():
        for key in keys:
            vals = [(v, pid) for pid, v in league.get(key, {}).items() if pos_of.get(pid) == pos]
            vals.sort(key=lambda z: z[0], reverse=not ADV[key][3])
            out.setdefault(pos, {})[key] = [[names.get(pid, pid), team_of.get(pid, ""), v, pid, games_of.get(pid)] for v, pid in vals[:n]]
    return out


# ---------------------------------------------------------------- team offense and defense
UNITS = [  # key, label, format, higher is better for the offense
    ("plays", "Plays a game", "n1", True), ("proe", "Pass rate over expected", "pp", True), ("neutral_pass", "Neutral-situation pass rate", "pct", True),
    ("epa", "EPA a play", "n2", True), ("epa_pass", "EPA a dropback", "n2", True), ("epa_rush", "EPA a run", "n2", True),
    ("success", "Success rate", "pct", True), ("explosive", "Explosive plays (20+ pass, 10+ run)", "pct", True),
    ("rz_td", "Red-zone trips ending in a TD", "pct", True), ("third", "3rd-down conversion rate", "pct", True), ("sack", "Sack rate", "pct", False)]


def units(d, S):
    """Each team's offense and the same numbers its defense allows, this season, with ranks of 32 (1 = the best unit;
    for plays a game and the pass rates, 1 = the most)."""
    x = d[d.season == S].copy()
    x["is_pass"] = (x.play_type == "pass").astype(int)
    x["expl"] = (((x.play_type == "pass") & (x.yards_gained >= 20)) | ((x.play_type == "run") & (x.yards_gained >= 10))).astype(int)
    x["neutral"] = x.wp.between(0.2, 0.8) & x.down.isin([1, 2]) & (x.half_seconds_remaining > 120)
    x["third_d"] = (x.down == 3)
    x["conv"] = (x.first_down.fillna(0) + x.touchdown.fillna(0)).clip(upper=1)
    games = x.groupby("posteam").game_id.nunique()
    gdef = x.groupby("defteam").game_id.nunique()
    dr = x.groupby(["game_id", "posteam", "fixed_drive"]).agg(rz=("yardline_100", lambda v: bool((v <= 20).any())), res=("fixed_drive_result", "last")).reset_index()
    dr["td"] = dr.res.eq("Touchdown")

    def side(col, gcount):
        g = x.groupby(col)
        out = pd.DataFrame(index=g.size().index)
        out["plays"] = g.size() / gcount
        out["proe"] = g.pass_oe.mean()
        out["neutral_pass"] = x[x.neutral].groupby(col).is_pass.mean()
        out["epa"] = g.epa.mean()
        out["epa_pass"] = x[x.qb_dropback == 1].groupby(col).epa.mean()
        out["epa_rush"] = x[(x.play_type == "run") & (x.qb_scramble != 1)].groupby(col).epa.mean()
        out["success"] = g.success.mean()
        out["explosive"] = g.expl.mean()
        rz = dr[dr.rz]
        out["rz_td"] = rz.groupby("posteam").td.mean() if col == "posteam" else rz.merge(x[["game_id", "posteam", "defteam"]].drop_duplicates(),
                                                                                          on=["game_id", "posteam"]).groupby("defteam").td.mean()
        out["third"] = x[x.third_d].groupby(col).conv.mean()
        out["sack"] = x[x.qb_dropback == 1].groupby(col).sack.mean()
        return out
    off, dfn = side("posteam", games), side("defteam", gdef)
    res = {"off": {}, "def": {}, "league": {}}
    for key, lab, fmt, hi in UNITS:
        # offense: rank 1 = best (highest unless lower is better); defense: rank 1 = best defense (allows the least)
        ro = off[key].rank(ascending=not hi, method="min")
        rd = dfn[key].rank(ascending=hi, method="min")
        if key in ("plays", "proe", "neutral_pass"):     # descriptive: rank 1 = the most, both sides
            ro, rd = off[key].rank(ascending=False, method="min"), dfn[key].rank(ascending=False, method="min")
        res["league"][key] = _r(off[key].mean(), 3)
        for t in off.index:
            res["off"].setdefault(t, {})[key] = [_r(off.at[t, key], 3), int(ro[t]) if pd.notna(ro[t]) else None]
        for t in dfn.index:
            res["def"].setdefault(t, {})[key] = [_r(dfn.at[t, key], 3), int(rd[t]) if pd.notna(rd[t]) else None]
    return res


QB_MINE = 0.5      # below this share of the team's season dropbacks, the season's passing rank is mostly somebody else's


def qb_form(d, S, qb_ids, names):
    """How each team's passing rates with the quarterback expected this week, for teams whose season numbers are mostly
    another quarterback's (12 of 32 teams in week 16 of 2026). The game model's own tested rating (nfl.game: his EPA a
    dropback over the last three seasons, recent games counting more, pulled toward a typical backup by 180 dropbacks), ranked against
    every other team's season numbers pulled the same way. -> {team: dict(name, db, team_db, share, rank, main, main_db)}"""
    from .common import today_et
    from .nfl import data as ND
    from .nfl import game as GM
    x = d[(d.season == S) & (d.qb_dropback == 1) & d.epa.notna()]
    x = x.assign(qb=x.passer_player_id.where(x.passer_player_id.notna(), x.rusher_player_id.where(x.qb_scramble == 1)))   # scrambles count as his
    t_db, t_epa = x.groupby("posteam").epa.size(), x.groupby("posteam").epa.mean()
    pb = GM.fix_teams(ND.pbp(range(S - 2, S + 1)), ["posteam", "defteam", "home_team", "away_team"])
    g = ND.games()
    Q = ND.qb_dropbacks(pb, g[g.game_type.isin(["REG", "WC", "DIV", "CON", "SB"])])
    R, _, prior, _ = GM.qb_ratings_asof(Q[Q.date < pd.Timestamp(today_et())], pd.Timestamp(today_et()), S)
    k = GM.P["qb_k"]
    pulled = (t_db * t_epa + k * prior) / (t_db + k)
    cur = x[x.qb.notna()].groupby(["posteam", "qb"]).size()
    out = {}
    for t, pid in qb_ids.items():
        if t not in t_db.index or not pid:
            continue
        by = cur.loc[t].sort_values(ascending=False) if t in cur.index.get_level_values(0) else pd.Series(dtype=float)
        mine, team = int(by.get(pid, 0)), int(by.sum())
        rt = float(R.rating.get(pid, prior))
        out[t] = dict(name=names.get(pid), db=mine, team_db=team, share=_r(mine / team, 3) if team else None,
                      rank=1 + int((pulled.drop(t) > rt).sum()), main=names.get(by.index[0]) if len(by) else None, main_db=int(by.iloc[0]) if len(by) else None)
    return {t: v for t, v in out.items() if v["share"] is not None and v["share"] < QB_MINE}


def def_ranks(d):
    """Pass and run defense ranks (EPA allowed a dropback / a run, 1 = the best defense) for each season, by team."""
    out = {}
    for s, x in d.groupby("season"):
        p = x[x.qb_dropback == 1].groupby("defteam").epa.mean().rank(method="min")
        r = x[(x.play_type == "run") & (x.qb_scramble != 1)].groupby("defteam").epa.mean().rank(method="min")
        out[int(s)] = {t: (int(p.get(t)) if pd.notna(p.get(t)) else None, int(r.get(t)) if pd.notna(r.get(t)) else None) for t in set(p.index) | set(r.index)}
    return out


# ---------------------------------------------------------------- situations
def situations(sched, d=None):
    """game_id -> (dome, division, temp, wind, home rest, away rest, home, away); temperature and wind from the
    play-by-play when the schedule doesn't have them (domes: none)."""
    wx = {}
    if d is not None and "temp" in d:
        w = d.groupby("game_id").agg(temp=("temp", "first"), wind=("wind", "first"))
        wx = {i: (r.temp, r.wind) for i, r in w.iterrows()}
    out = {}
    for g in sched.itertuples():
        roof = str(getattr(g, "roof", "") or "")
        dome = 1 if roof in ("dome", "closed") else 0 if roof in ("outdoors", "open") else None
        temp, wind = getattr(g, "temp", np.nan), getattr(g, "wind", np.nan)
        if pd.isna(temp) and g.game_id in wx:
            temp = wx[g.game_id][0]
        if pd.isna(wind) and g.game_id in wx:
            wind = wx[g.game_id][1]
        if dome == 1:
            temp = wind = np.nan
        out[g.game_id] = (dome, int(g.div_game) if pd.notna(getattr(g, "div_game", np.nan)) else None, _r(temp, 0), _r(wind, 0),
                          _r(getattr(g, "home_rest", np.nan), 0), _r(getattr(g, "away_rest", np.nan), 0), g.home_team, g.away_team)
    return out


def enrich(data, players, log=print):
    """Add the advanced stats, situations and matchups to an NFL build (data.json and players.json contents)."""
    t0 = time.time()
    sched = pd.read_csv(DATA / "games.csv", low_memory=False)
    S = int(sched[sched.home_score.notna() & (sched.game_type == "REG")].season.max())     # the season being played
    d = load(S)
    P = player_games(d)
    roster = pd.read_parquet(DATA / "players.parquet", columns=["gsis_id", "position", "display_name"]).dropna(subset=["gsis_id"])
    pos_of = {r.gsis_id: {"FB": "RB", "HB": "RB"}.get(r.position, r.position) for r in roster.itertuples() if isinstance(r.position, str)}
    names = {r.gsis_id: r.display_name for r in roster.itertuples() if isinstance(r.display_name, str)}
    for pid, p in players.items():
        pos_of[pid] = {"FB": "RB", "HB": "RB"}.get(p.get("pos"), p.get("pos"))
        names[pid] = p.get("name") or names.get(pid)
    adv, league = advanced(P, list(players), pos_of, S)
    cur_ = P[P.season == S].sort_values("week")
    team_of = cur_.groupby("pid").posteam.last().to_dict()
    games_of = cur_.groupby("pid").game_id.nunique().to_dict()
    data["board"]["leaders"] = leaders(league, pos_of, names, team_of, games_of)
    U = units(d, S)
    DR = def_ranks(d)
    sit = situations(sched, d)
    gid_of = {}                          # (season, week, team) -> game_id, for the game-log rows
    for g in sched[sched.season >= S - 1].itertuples():
        gid_of[(int(g.season), int(g.week), g.home_team)] = g.game_id
        gid_of[(int(g.season), int(g.week), g.away_team)] = g.game_id
    n_adv = n_rows = 0
    games_by_team = {}
    for g in data["board"].get("games", []):
        games_by_team[g["home"]] = g
        games_by_team[g["away"]] = g
    for pid, p in players.items():
        if pid in adv:
            p["adv"] = adv[pid]
            n_adv += 1
        team = p.get("team")
        for e in p.get("log") or []:
            s_, w_ = e.get("s"), e.get("w")
            if s_ is None or w_ is None:
                continue
            gid = gid_of.get((int(s_), int(w_), e.get("o")))      # his opponent's game that week is his game (even after a trade)
            st = sit.get(gid)
            if not st:
                continue
            dome, div, temp, wind, hrest, arest, home, away = st
            mine_home = e.get("h") == 1 if e.get("h") is not None else (home != e.get("o"))
            e.update(dome=dome, div=div, temp=temp, wind=wind, rest=hrest if mine_home else arest)
            opd, ord_ = DR.get(int(s_), {}).get(e.get("o"), (None, None))
            e.update(opd=opd, ord=ord_)
            n_rows += 1
        g = games_by_team.get(team)
        if g:
            m_ = sched[(sched.season == S) & (sched.home_team == g["home"]) & (sched.away_team == g["away"])].sort_values("gameday")
            st = sit.get(m_.game_id.iloc[-1]) if len(m_) else None
            now = {}
            if st:
                dome, div, temp, wind, hrest, arest, home, away = st
                now.update(dome=dome, div=div, rest=hrest if team == home else arest)
            if now.get("dome") is None:
                rf = str(g.get("roof") or "").lower()
                now["dome"] = 1 if rf in ("dome", "closed") else 0 if rf in ("outdoors", "open") else None
            import re
            m_t = re.search(r"(-?\d+)\s*°F", str(g.get("weather") or ""))      # the board's NWS forecast text
            now["temp"] = _r(float(m_t.group(1)), 0) if m_t and now.get("dome") != 1 else None
            now["wind"] = _r(g.get("wind"), 0) if now.get("dome") != 1 else None
            opd, ord_ = DR.get(S, {}).get(p.get("opp"), (None, None))
            now.update(opd=opd, ord=ord_)
            p["sit_now"] = now
    try:
        QF = qb_form(d, S, {t: i for g in data["board"].get("games", []) for t, i in (g.get("qb_id") or {}).items()}, names)
    except Exception as e:                       # the ranks still stand without it; say so
        log(f"NFL analytics: quarterback ratings skipped ({type(e).__name__}: {e})")
        QF = {}
    for g in data["board"].get("games", []):
        g["units"] = {t: dict(off=U["off"].get(t, {}), deff=U["def"].get(t, {}), **({"qb": QF[t]} if t in QF else {})) for t in (g["away"], g["home"])}
    data["board"]["units_meta"] = dict(keys=[[k, lab, fmt, hi] for k, lab, fmt, hi in UNITS], league=U["league"], season=S)
    log(f"NFL analytics: advanced stats for {n_adv} players, situations on {n_rows} game-log rows, matchups for "
        f"{len(data['board'].get('games', []))} games ({time.time() - t0:.0f}s)")
    return data, players


def main():
    t0 = time.time()
    data = json.loads((OUT_DIR / "data.json").read_text())
    pl = json.loads((OUT_DIR / "players.json").read_text())
    enrich(data, pl["nba"])
    (OUT_DIR / "data.json").write_text(json.dumps(data, separators=(",", ":"), default=str))
    (OUT_DIR / "players.json").write_text(json.dumps(pl, separators=(",", ":"), default=str))
    print(f"wrote app/nfl/data.json and players.json in {time.time() - t0:.0f}s")


if __name__ == "__main__":
    main()
