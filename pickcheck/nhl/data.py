"""NHL data (ported from the ledger's nhl_pull + nhl_tables).
Finished seasons: the ledger's history CSVs (NHL API + MoneyPuck, exported once) in data/nhl/hist/.
Current season: the NHL API (game-level skater, TOI, goalie and team rows, one request per month per table) and
MoneyPuck's current-season shot file shots_YYYY.zip (the link listed on moneypuck.com/data.htm), downloaded at most
once a day. MoneyPuck data is free for non-commercial use; credit MoneyPuck.com. Nothing else is fetched from them.
"""
from __future__ import annotations

import datetime as dt
import glob
import io
import json
import os
import time
import zipfile

import numpy as np
import pandas as pd
import requests

from ..common import CAL, Blocked, _session, download, fresh, get_json, path, today_et

STATS_API = "https://api.nhle.com/stats/rest/en"
WEB_API = "https://api-web.nhle.com/v1"
MP_SHOTS = "https://peter-tanner.com/moneypuck/downloads/shots_{y}.zip"
SHOT_COLS = ["game_id", "season", "isPlayoffGame", "period", "time", "isHomeTeam", "homeTeamGoals", "awayTeamGoals", "xGoal", "goal",
             "shotWasOnGoal", "teamCode", "shooterPlayerId", "shotOnEmptyNet", "goalieIdForShot"]


def current_season(d=None) -> int:
    d = d or today_et()
    return d.year if d.month >= 8 else d.year - 1


def _month_ranges(y):
    out = []
    for yy, mm in [(y, 9), (y, 10), (y, 11), (y, 12), (y + 1, 1), (y + 1, 2), (y + 1, 3), (y + 1, 4), (y + 1, 5), (y + 1, 6)]:
        a = dt.date(yy, mm, 1)
        b = dt.date(yy + (mm == 12), (mm % 12) + 1, 1) - dt.timedelta(days=1)
        out.append((a, b))
    return out


def _season_games(y):
    """Every regular-season game of season y up to today, from the weekly schedule (finished weeks cached forever)."""
    today = today_et()
    d = dt.date(y, 9, 25)
    games = {}
    while d <= today:
        wk_done = d + dt.timedelta(days=7) < today - dt.timedelta(days=1)
        js = get_json(f"{WEB_API}/schedule/{d}", path("nhl", "sched", f"week_{d}.json"), None if wk_done else 2.0)
        for day in js.get("gameWeek", []):
            for g in day.get("games", []):
                if g.get("gameType") == 2:
                    games[g["id"]] = dict(id=g["id"], date=day["date"], state=g.get("gameState"), home=g["homeTeam"]["abbrev"], away=g["awayTeam"]["abbrev"])
        nxt = js.get("nextStartDate")
        d = dt.date.fromisoformat(nxt) if nxt else d + dt.timedelta(days=7)
        if nxt and dt.date.fromisoformat(nxt) > today + dt.timedelta(days=1):
            break
    return games


def pull_current(y=None):
    """Box score of every finished regular-season game (cached forever once final) + MoneyPuck's shot file (at most once a day)."""
    y = y or current_season()
    games = _season_games(y)
    for g in sorted(games.values(), key=lambda g: g["date"]):
        if g["state"] not in ("OFF", "FINAL"):
            continue
        fn = path("nhl", "box", f"{g['id']}.json")
        if fn.exists():
            continue
        get_json(f"{WEB_API}/gamecenter/{g['id']}/boxscore", fn, None)
        time.sleep(0.3)
    shots = path("nhl", "cur", f"shots_{y}.csv")
    note = None
    if not fresh(shots, 24.0):
        try:
            r = _session.get(MP_SHOTS.format(y=y), timeout=300)
            if r.status_code == 200 and r.content.startswith(b"PK"):
                z = zipfile.ZipFile(io.BytesIO(r.content))
                member = [m for m in z.namelist() if m.endswith(".csv")][0]
                shots.write_bytes(z.read(member))
            else:
                note = f"MoneyPuck shot file not available (HTTP {r.status_code}); using the last copy" if shots.exists() else "MoneyPuck shot file unavailable"
        except requests.RequestException as e:
            note = f"MoneyPuck download failed ({e.__class__.__name__})"
    return note


def _toi(s):
    if not s or ":" not in str(s):
        return 0.0
    m, sec = str(s).split(":")
    return int(m) + int(sec) / 60.0


def _box_frames(y):
    """Team, skater and goalie rows from the cached box scores of season y."""
    T, S, G = [], [], []
    for fn in glob.glob(str(path("nhl", "box", "x").parent / "*.json")):
        b = json.loads(open(fn).read())
        if b.get("gameType") != 2 or int(str(b["id"])[:4]) != y:
            continue
        gid, date = b["id"], b["gameDate"]
        last = (b.get("gameOutcome") or {}).get("lastPeriodType", "REG")
        hs, as_ = b["homeTeam"]["score"], b["awayTeam"]["score"]
        for side, other, home in (("homeTeam", "awayTeam", 1), ("awayTeam", "homeTeam", 0)):
            t, o = b[side], b[other]
            won = int(t["score"] > o["score"])
            so_win = int(last == "SO" and won)
            gf = t["score"] - so_win; ga = o["score"] - int(last == "SO" and not won)
            T.append(dict(gameId=gid, team=t["abbrev"], season=y, date=date, home=home, opposingTeam=o["abbrev"], last=last,
                          goalsFor=gf, goalsAgainst=ga, shotsOnGoalFor=t.get("sog"), shotsOnGoalAgainst=o.get("sog"), wins=won, winsInShootout=so_win,
                          reg_gf=gf - int(last == "OT" and won), reg_ga=ga - int(last == "OT" and not won)))
            ps = b.get("playerByGameStats", {}).get(side, {})
            for x in ps.get("forwards", []) + ps.get("defense", []):
                S.append(dict(gameId=gid, date=date, playerId=x["playerId"], name=x["name"]["default"], positionCode=x["position"], teamAbbrev=t["abbrev"],
                              homeRoad="H" if home else "R", goals=x.get("goals", 0), assists=x.get("assists", 0), shots=x.get("sog", 0),
                              toi=_toi(x.get("toi")), pptoi=0.0, season=y))
            for x in ps.get("goalies", []):
                G.append(dict(gameId=gid, date=date, playerId=x["playerId"], goalieFullName=x["name"]["default"], teamAbbrev=t["abbrev"],
                              homeRoad="H" if home else "R", gamesStarted=int(bool(x.get("starter"))), goalsAgainst=x.get("goalsAgainst", 0),
                              shotsAgainst=x.get("shotsAgainst", 0), saves=x.get("saves", 0), toi=_toi(x.get("toi")), season=y))
    return pd.DataFrame(T), pd.DataFrame(S), pd.DataFrame(G)


def load_history():
    h = path("nhl", "hist", "x").parent
    tg = pd.read_csv(h / "nhl_hist_team_games.csv"); tg["date"] = pd.to_datetime(tg.date)
    sk = pd.concat([pd.read_csv(f) for f in sorted(glob.glob(str(h / "nhl_hist_skater_games_*.csv")))], ignore_index=True)
    sk["date"] = pd.to_datetime(sk.date); sk["season"] = (sk.gameId // 1_000_000).astype(int)
    sk["toi"] = sk.toi_s / 60.0; sk["pptoi"] = sk.pptoi_s / 60.0
    gg = pd.read_csv(h / "nhl_hist_goalie_games.csv")
    gg["date"] = pd.to_datetime(gg.date); gg["season"] = (gg.gameId // 1_000_000).astype(int); gg["toi"] = gg.toi_s / 60.0
    return tg, sk, gg


def build_current(y):
    coef = json.loads((CAL / "nhl_sv_adjust.json").read_text())["coef"]
    fn = path("nhl", "cur", f"shots_{y}.csv")
    shots = pd.read_csv(fn, usecols=SHOT_COLS) if fn.exists() else pd.DataFrame(columns=SHOT_COLS)
    shots = shots[shots.isPlayoffGame == 0].copy()
    shots["gameId"] = shots.season * 1_000_000 + shots.game_id
    shots = shots[shots.period <= 4]
    have = set(shots.gameId.unique())
    ts, sk, gg = _box_frames(y)
    if not len(ts):
        return pd.DataFrame(), pd.DataFrame(), pd.DataFrame(), []
    missing = sorted(set(ts.gameId) - have)
    ts = ts[ts.gameId.isin(have)].copy()
    diff = np.where(shots.isHomeTeam == 1, shots.homeTeamGoals - shots.awayTeamGoals, shots.awayTeamGoals - shots.homeTeamGoals)
    key = shots.isHomeTeam.astype(int).astype(str) + "_" + pd.Series(np.clip(diff, -3, 3), index=shots.index).astype(int).astype(str)
    shots["xadj"] = shots.xGoal * key.map(coef).astype(float)
    xa = shots.groupby(["gameId", "isHomeTeam"]).xadj.sum()
    ts["scoreVenueAdjustedxGoalsFor"] = [float(xa.get((g, h), 0.0)) for g, h in zip(ts.gameId, ts.home)]
    ts["scoreVenueAdjustedxGoalsAgainst"] = [float(xa.get((g, 1 - h), 0.0)) for g, h in zip(ts.gameId, ts.home)]
    ot_goal = shots[(shots.period == 4) & (shots.goal == 1)].groupby("gameId").time.max()
    ts["iceTime"] = np.where(ts["last"] == "SO", 3900.0, np.where(ts["last"] == "OT", ts.gameId.map(ot_goal).fillna(150.0) + 3600.0, 3600.0))
    ts["date"] = pd.to_datetime(ts.date)
    tg = ts[["gameId", "team", "season", "date", "home", "opposingTeam", "iceTime", "scoreVenueAdjustedxGoalsFor", "scoreVenueAdjustedxGoalsAgainst",
             "goalsFor", "goalsAgainst", "shotsOnGoalFor", "shotsOnGoalAgainst", "wins", "winsInShootout", "reg_gf", "reg_ga"]].copy()
    sk = sk[sk.gameId.isin(have)].copy()
    sk["date"] = pd.to_datetime(sk.date)
    ix = shots.groupby(["gameId", "shooterPlayerId"]).xGoal.sum().rename("ixg").reset_index().rename(columns={"shooterPlayerId": "playerId"})
    ix["playerId"] = ix.playerId.astype("Int64"); sk["playerId"] = sk.playerId.astype("Int64")
    sk = sk.merge(ix, on=["gameId", "playerId"], how="left"); sk["ixg"] = sk.ixg.fillna(0.0)
    gg = gg.copy(); gg["date"] = pd.to_datetime(gg.date)
    fz = shots[shots.goalieIdForShot.notna() & (shots.shotOnEmptyNet == 0)]
    fz = fz.groupby(["gameId", "goalieIdForShot"]).agg(xga=("xGoal", "sum"), ga_mp=("goal", "sum")).reset_index().rename(columns={"goalieIdForShot": "playerId"})
    fz["playerId"] = fz.playerId.astype("Int64"); gg["playerId"] = gg.playerId.astype("Int64")
    gg = gg.merge(fz, on=["gameId", "playerId"], how="left")
    ok = gg.gameId.isin(have)
    gg.loc[ok, "xga"] = gg.loc[ok, "xga"].fillna(0.0); gg.loc[ok, "ga_mp"] = gg.loc[ok, "ga_mp"].fillna(0.0)
    return tg, sk, gg, missing


def tables(pull=True):
    """team_games, skater_games, goalie_games (regular season), history + current season; plus notes."""
    y = current_season()
    notes = []
    if pull:
        n = pull_current(y)
        if n:
            notes.append(n)
    tg_h, sk_h, gg_h = load_history()
    tg_c, sk_c, gg_c, missing = build_current(y)
    keep_sk = ["gameId", "date", "playerId", "positionCode", "teamAbbrev", "homeRoad", "goals", "shots", "toi", "pptoi", "ixg", "season"]
    keep_gg = ["gameId", "date", "playerId", "goalieFullName", "teamAbbrev", "homeRoad", "gamesStarted", "goalsAgainst", "shotsAgainst", "toi", "xga", "ga_mp", "season"]
    tg = pd.concat([tg_h, tg_c], ignore_index=True) if len(tg_c) else tg_h
    sk = pd.concat([sk_h[keep_sk], sk_c[keep_sk]], ignore_index=True) if len(sk_c) else sk_h[keep_sk]
    gg = pd.concat([gg_h[keep_gg], gg_c[keep_gg]], ignore_index=True) if len(gg_c) else gg_h[keep_gg]
    for c in ["iceTime", "scoreVenueAdjustedxGoalsFor", "scoreVenueAdjustedxGoalsAgainst", "goalsFor", "goalsAgainst", "shotsOnGoalFor",
              "shotsOnGoalAgainst", "wins", "winsInShootout", "reg_gf", "reg_ga"]:
        tg[c] = tg[c].astype(float)
    sk["goals"] = sk.goals.astype("int64"); sk["shots"] = sk.shots.astype("int64")
    for c in ["toi", "pptoi", "ixg"]:
        sk[c] = sk[c].astype(float)
    for c in ["gamesStarted", "goalsAgainst", "shotsAgainst"]:
        gg[c] = gg[c].astype("int64")
    for c in ["toi", "xga", "ga_mp"]:
        gg[c] = gg[c].astype(float)
    sk["playerId"] = sk.playerId.astype("Int64"); gg["playerId"] = gg.playerId.astype("Int64")
    if missing:
        notes.append(f"{len(missing)} finished games aren't in MoneyPuck's shot file yet and are left out of the ratings.")
    names = pd.DataFrame()
    cur_sk = sk_c if len(sk_c) else pd.DataFrame()
    return (tg.sort_values(["date", "gameId", "home"]).reset_index(drop=True), sk.sort_values(["date", "gameId", "playerId"]).reset_index(drop=True),
            gg.sort_values(["date", "gameId"]).reset_index(drop=True), notes, names, cur_sk)


def schedule_day(date):
    js = get_json(f"{WEB_API}/schedule/{date}", path("nhl", "sched", f"{date}.json"), 2.0)
    day = [x for x in js.get("gameWeek", []) if x["date"] == str(date)]
    return [g for g in (day[0]["games"] if day else []) if g.get("gameType") == 2]


def roster(team):
    return get_json(f"{WEB_API}/roster/{team}/current", path("nhl", "roster", f"{team}.json"), 12.0)


def team_schedule(team, season=None):
    y = season or current_season()
    return get_json(f"{WEB_API}/club-schedule-season/{team}/{y}{y + 1}", path("nhl", "sched", f"{team}_{y}.json"), 6.0).get("games", [])
