"""NBA data.
Box scores + schedule: sportsdataverse open data on GitHub (compiled from ESPN's public feeds; we never contact ESPN).
Injuries: the official NBA injury report PDFs (ak-static.cms.nba.com), newest one published before now.
Historical lines (backtest only): a public SQLite on GitHub (kyleskom/NBA-Machine-Learning-Sports-Betting, sportsbookreview-derived).
"""
from __future__ import annotations

import datetime as dt
import io
import re
import time
import unicodedata

import numpy as np
import pandas as pd

from ..common import ET, Blocked, _session, download, path, today_et

BASE = "https://github.com/sportsdataverse/sportsdataverse-data/releases/download"
NOT_TEAMS = {"WORLD", "STARS", "STRIPES", "EAST", "WEST", "USA", "LEB", "GIA", "TEAM LEBRON", "TEAM GIANNIS"}


def season_label(d=None) -> int:
    """sportsdataverse season label: 2027 = the 2026-27 season."""
    d = d or today_et()
    return d.year + 1 if d.month >= 8 else d.year


def _fetch(kind, fname, y):
    cur = season_label()
    return download(f"{BASE}/{kind}/{fname}", path("nba", fname), 4.0 if y >= cur else None)


def player_box(seasons) -> pd.DataFrame:
    out = []
    for y in seasons:
        try:
            out.append(pd.read_parquet(_fetch("espn_nba_player_boxscores", f"player_box_{y}.parquet", y)))
        except Exception:
            if y < season_label():
                raise
    d = pd.concat(out, ignore_index=True)
    d = d[d.season_type.isin([2, 3]) & ~d.team_abbreviation.isin(NOT_TEAMS) & ~d.opponent_team_abbreviation.isin(NOT_TEAMS)].copy()
    d["date"] = pd.to_datetime(d.game_date)
    d["pos"] = d.athlete_position_abbreviation.map(lambda p: "C" if p == "C" else ("F" if str(p).endswith("F") or p == "F" else "G"))
    d["played"] = (~d.did_not_play.fillna(False).astype(bool)) & (d.minutes.fillna(0) > 0)
    d["min"] = d.minutes.fillna(0).astype(float)
    d["pts"] = d.points.fillna(0).astype(float); d["reb"] = d.rebounds.fillna(0).astype(float)
    d["ast"] = d.assists.fillna(0).astype(float); d["fg3"] = d.three_point_field_goals_made.fillna(0).astype(float)
    d["stl"] = d.steals.fillna(0).astype(float); d["blk"] = d.blocks.fillna(0).astype(float); d["tov"] = d.turnovers.fillna(0).astype(float)
    d["pm"] = pd.to_numeric(d.plus_minus.astype(str).str.replace("+", "", regex=False), errors="coerce").fillna(0.0)
    d["team"] = d.team_abbreviation; d["opp"] = d.opponent_team_abbreviation
    d["home"] = (d.home_away == "home").astype(int)
    d["pid"] = d.athlete_id.astype("Int64")
    return d.sort_values(["date", "game_id", "pid"]).reset_index(drop=True)


def team_box(seasons) -> pd.DataFrame:
    out = []
    for y in seasons:
        try:
            out.append(pd.read_parquet(_fetch("espn_nba_team_boxscores", f"team_box_{y}.parquet", y)))
        except Exception:
            if y < season_label():
                raise
    t = pd.concat(out, ignore_index=True)
    t = t[t.season_type.isin([2, 3]) & ~t.team_abbreviation.isin(NOT_TEAMS) & ~t.opponent_team_abbreviation.isin(NOT_TEAMS)].copy()
    t["date"] = pd.to_datetime(t.game_date)
    t["team"] = t.team_abbreviation; t["opp"] = t.opponent_team_abbreviation
    t["home"] = (t.team_home_away == "home").astype(int)
    t["pts"] = t.team_score.astype(float); t["opp_pts"] = t.opponent_team_score.astype(float)
    tov = t.total_turnovers.fillna(t.turnovers).astype(float)
    t["poss_raw"] = t.field_goals_attempted - t.offensive_rebounds + tov + 0.44 * t.free_throws_attempted
    o = t[["game_id", "team", "poss_raw"]].rename(columns={"team": "opp", "poss_raw": "opp_poss_raw"})
    t = t.merge(o, on=["game_id", "opp"], how="left")
    t["poss"] = (t.poss_raw + t.opp_poss_raw) / 2
    t["ortg"] = 100 * t.pts / t.poss
    t["margin"] = t.pts - t.opp_pts
    return t.sort_values(["date", "game_id"]).reset_index(drop=True)


def schedule(season=None) -> pd.DataFrame:
    y = season or season_label()
    p = download(f"{BASE}/espn_nba_schedules/nba_schedule_{y}.parquet", path("nba", f"nba_schedule_{y}.parquet"), 4.0)
    s = pd.read_parquet(p)
    s = s[s.season_type.isin([2, 3]) & ~s.home_abbreviation.isin(NOT_TEAMS | {"TBD"})].copy()
    s["date"] = pd.to_datetime(s.game_date)
    return s


def hist_lines() -> pd.DataFrame:
    """Historical lines for the backtest (home spread = expected home margin)."""
    import sqlite3
    p = download("https://raw.githubusercontent.com/kyleskom/NBA-Machine-Learning-Sports-Betting/master/Data/OddsData.sqlite",
                 path("nba", "hist_odds.sqlite"), None)
    c = sqlite3.connect(p)
    out = []
    for name, season in [("odds_2021-22_new", 2022), ("odds_2022-23_new", 2023), ("2023-24", 2024), ("2024-25", 2025), ("odds_2025-26", 2026)]:
        x = pd.read_sql(f'select Date, Home, Away, OU, Spread, ML_Home, ML_Away from "{name}"', c)
        x["season"] = season
        out.append(x)
    x = pd.concat(out, ignore_index=True)
    x["date"] = pd.to_datetime(x.Date)
    for c in ("OU", "Spread", "ML_Home", "ML_Away"):
        x[c] = pd.to_numeric(x[c], errors="coerce")
    return x


# ---------------------------------------------------------------- names
SUFFIX = re.compile(r"(?:[\s,]+(?:jr|sr|ii|iii|iv|v)\.?)+\s*$", re.I)


def norm(name):
    s = str(name or "")
    if "," in s:
        last, first = s.split(",", 1); s = f"{first} {last}"
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    s = SUFFIX.sub(" ", s)
    return re.sub(r"[^a-z]", "", s.lower())


# ---------------------------------------------------------------- official injury report
INJ = "https://ak-static.cms.nba.com/referee/injury/Injury-Report_{d}_{t}.pdf"


def _slots(now_et, hours):
    t = now_et.replace(minute=(now_et.minute // 15) * 15, second=0, microsecond=0)
    for _ in range(int(hours * 4) + 1):
        yield t
        t -= dt.timedelta(minutes=15)


def latest_injury_report(now_et=None, hours=8):
    """Newest official report before now: one request per 15-minute slot, 1 s apart (the site's robots.txt asks for that).
    Cached for 20 minutes. Returns (url, rows)."""
    now_et = now_et or dt.datetime.now(ET)
    cache = path("nba", "injury_latest.json")
    import json
    if cache.exists() and (time.time() - cache.stat().st_mtime) < 1200:
        js = json.loads(cache.read_text())
        return js["url"], js["rows"]
    for i, t in enumerate(_slots(now_et, hours)):
        if i:
            time.sleep(1.0)
        url = INJ.format(d=t.strftime("%Y-%m-%d"), t=t.strftime("%I_%M%p"))
        r = _session.get(url, timeout=60)
        if r.status_code == 200 and r.content[:4] == b"%PDF":
            rows = parse_injury_report(r.content)
            cache.write_text(json.dumps(dict(url=url, rows=rows)))
            return url, rows
        if r.status_code == 429:
            raise Blocked("NBA injury report site is rate-limiting")
    return None, []


def parse_injury_report(pdf_bytes):
    """Rows of the official report: dict(team, player, status, reason, matchup, game_date).

    Layout (checked on the Dec 2026 PDFs): the column header is printed once, on page 1, and the columns carry over to
    the later pages. The date, matchup and team are printed only on the first row of their group and carry down. A reason
    (or a long team name) that wraps is split around its row, half a line above and half below, so every fragment off a
    row's own line is attached to the nearest row on the page (rows are at least ~22 pt apart, fragments sit ~7 pt off).
    The header is read from the header line only: a reason such as "Not With Team" must not move the Team column."""
    import pdfplumber
    rows, team, matchup, gdate = [], None, None, None
    with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
        cols = None
        for page in pdf.pages:
            words = page.extract_words(x_tolerance=1, y_tolerance=2)
            heads = [w for w in words if w["text"] == "Matchup"]
            top0 = min(w["top"] for w in heads) if heads else None
            if top0 is not None:
                hdr = {w["text"]: w["x0"] for w in words if abs(w["top"] - top0) < 2.0}
                if {"Matchup", "Team", "Player", "Current", "Reason"} <= set(hdr):
                    cols = dict(matchup=hdr["Matchup"] - 3, team=hdr["Team"] - 3, player=hdr["Player"] - 3,
                                status=hdr["Current"] - 3, reason=hdr["Reason"] - 3)
            if not cols:
                continue
            lines = []
            for w in sorted(words, key=lambda w: (w["top"], w["x0"])):
                if top0 is not None and w["top"] < top0 + 2.0:
                    continue                                   # title and header
                if lines and abs(w["top"] - lines[-1][0]) < 2.0:
                    lines[-1][1].append(w)
                else:
                    lines.append([w["top"], [w]])
            lines = [(t, sorted(ws, key=lambda w: w["x0"])) for t, ws in lines]
            joined = lambda ws: " ".join(w["text"] for w in ws)
            lines = [(t, ws) for t, ws in lines
                     if not re.match(r"Injury Report:", joined(ws)) and not re.fullmatch(r"Page \d+ of \d+", joined(ws))]

            def cut(ws, a, b):
                return " ".join(w["text"] for w in ws if a <= w["x0"] < b).strip()

            def is_row(ws):
                if "NOT YET SUBMITTED" in joined(ws).upper():
                    return True
                return "," in cut(ws, cols["player"], cols["status"]) and bool(cut(ws, cols["status"], cols["reason"]))

            row_ix = [i for i, (_, ws) in enumerate(lines) if is_row(ws)]
            if not row_ix:
                continue
            extra = {i: [] for i in row_ix}
            for i, (t, ws) in enumerate(lines):
                if i in extra:
                    continue
                j = min(row_ix, key=lambda k: (abs(lines[k][0] - t), k))
                if abs(lines[j][0] - t) <= 12.0:
                    extra[j].extend(ws)
            for i in row_ix:
                t, own = lines[i]
                ws = sorted(own + extra[i], key=lambda w: (round(w["top"]), w["x0"]))
                gd = cut(ws, 0, cols["matchup"] - 60)
                if re.match(r"\d\d/\d\d/\d{4}", gd):
                    gdate = gd[:10]
                m = cut(ws, cols["matchup"], cols["team"])
                if re.match(r"[A-Z]{2,3}@[A-Z]{2,3}", m):
                    matchup = m.split()[0]
                tm = cut(ws, cols["team"], cols["player"])
                if tm:
                    team = tm
                pl = cut(own, cols["player"], cols["status"]); st = cut(own, cols["status"], cols["reason"])
                rs = cut(ws, cols["reason"], 10_000)
                if "NOT YET SUBMITTED" in joined(own).upper():
                    rows.append(dict(team=team, player=None, status="NOT YET SUBMITTED", reason="", matchup=matchup, game_date=gdate))
                    continue
                rows.append(dict(team=team, player=pl, status=st.split()[0], reason=rs, matchup=matchup, game_date=gdate))
    return rows


def injury_status(rows, game_date: dt.date, team_names: dict):
    """{(team_abbr, normalized player): (status, reason)} for one date. team_names: full name -> abbreviation."""
    mdY = game_date.strftime("%m/%d/%Y")
    out, not_in = {}, set()
    for x in rows:
        if x.get("game_date") and x["game_date"] != mdY:
            continue
        t = team_names.get(norm(x.get("team")), x.get("team"))
        if x.get("status") == "NOT YET SUBMITTED":
            not_in.add(t); continue
        out[(t, norm(x["player"]))] = (x.get("status"), x.get("reason") or "")
    return out, not_in
