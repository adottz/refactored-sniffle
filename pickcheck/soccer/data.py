"""Soccer data from football-data.co.uk: results, shots, shots on target, closing odds (22 leagues) + upcoming fixtures with odds.
Finished seasons kept forever; the current season and the fixtures file refresh every 12 hours."""
from __future__ import annotations

import difflib
import re
import warnings

import numpy as np
import pandas as pd

from ..common import download, path, today_et

warnings.simplefilter("ignore", pd.errors.PerformanceWarning)

BASE = "https://www.football-data.co.uk/mmz4281"
LEAGUES = {"E0": "Premier League", "E1": "Championship", "E2": "League One", "E3": "League Two", "EC": "National League",
           "SC0": "Scottish Premiership", "SC1": "Scottish Championship", "SC2": "Scottish League One", "SC3": "Scottish League Two",
           "D1": "Bundesliga", "D2": "2. Bundesliga", "I1": "Serie A", "I2": "Serie B", "SP1": "La Liga", "SP2": "La Liga 2",
           "F1": "Ligue 1", "F2": "Ligue 2", "N1": "Eredivisie", "B1": "Belgian Pro League", "P1": "Primeira Liga", "T1": "Super Lig", "G1": "Greek Super League"}
ALIAS = {"manchester united": "Man United", "man utd": "Man United", "manchester city": "Man City", "tottenham": "Tottenham", "spurs": "Tottenham",
         "wolverhampton": "Wolves", "nottingham forest": "Nott'm Forest", "forest": "Nott'm Forest", "newcastle united": "Newcastle",
         "west ham united": "West Ham", "brighton and hove albion": "Brighton", "leeds united": "Leeds", "sheffield united": "Sheffield United",
         "psg": "Paris SG", "paris saint germain": "Paris SG", "paris saint-germain": "Paris SG", "bayern munich": "Bayern Munich", "bayern": "Bayern Munich",
         "borussia dortmund": "Dortmund", "bvb": "Dortmund", "bayer leverkusen": "Leverkusen", "borussia monchengladbach": "M'gladbach", "gladbach": "M'gladbach",
         "rb leipzig": "RB Leipzig", "eintracht frankfurt": "Ein Frankfurt", "inter milan": "Inter", "internazionale": "Inter", "ac milan": "Milan",
         "atletico madrid": "Ath Madrid", "atletico": "Ath Madrid", "athletic bilbao": "Ath Bilbao", "athletic club": "Ath Bilbao", "real sociedad": "Sociedad",
         "celta vigo": "Celta", "real betis": "Betis", "olympique marseille": "Marseille", "olympique lyonnais": "Lyon", "as roma": "Roma", "ss lazio": "Lazio",
         "deportivo la coruna": "La Coruna", "deportivo": "La Coruna", "deportivo alaves": "Alaves", "espanyol": "Espanol",
         "atletico de madrid": "Ath Madrid", "sevilla fc": "Sevilla", "celta de vigo": "Celta", "racing santander": "Santander",
         "psv eindhoven": "PSV Eindhoven", "ajax amsterdam": "Ajax", "sporting cp": "Sp Lisbon", "sporting lisbon": "Sp Lisbon", "fc porto": "Porto",
         "sl benfica": "Benfica", "celtic fc": "Celtic", "rangers fc": "Rangers", "galatasaray sk": "Galatasaray", "fenerbahce sk": "Fenerbahce"}


def season_code(d=None):
    d = d or today_et()
    y = d.year if d.month >= 7 else d.year - 1
    return f"{str(y)[2:]}{str(y + 1)[2:]}"


def league_seasons(n_back=4):
    cur = season_code()
    y0 = int("20" + cur[:2])
    return [f"{str(y)[2:]}{str(y + 1)[2:]}" for y in range(y0 - n_back, y0 + 1)]


def load(league, seasons=None):
    seasons = seasons or league_seasons()
    cur = season_code()
    out = []
    for s in seasons:
        try:
            p = download(f"{BASE}/{s}/{league}.csv", path("soccer", f"{league}_{s}.csv"), 12.0 if s == cur else None)
        except Exception:
            continue
        df = pd.read_csv(p, encoding="latin-1", on_bad_lines="skip")
        df.columns = [c.lstrip("﻿").lstrip("ï»¿") for c in df.columns]
        df["season"] = s
        out.append(df)
    if not out:
        return pd.DataFrame()
    d = pd.concat(out, ignore_index=True).copy()
    d = d.dropna(subset=["HomeTeam", "AwayTeam"])
    d["date"] = pd.to_datetime(d.Date, dayfirst=True, errors="coerce")
    d = d.rename(columns={"HomeTeam": "home", "AwayTeam": "away"})
    for c in ["FTHG", "FTAG", "HST", "AST", "HS", "AS", "HC", "AC"]:
        if c in d:
            d[c] = pd.to_numeric(d[c], errors="coerce")
    return d.dropna(subset=["date"]).sort_values("date").reset_index(drop=True)


def fixtures():
    p = download("https://www.football-data.co.uk/fixtures.csv", path("soccer", "fixtures.csv"), 6.0)
    f = pd.read_csv(p, encoding="latin-1", on_bad_lines="skip")
    f.columns = [c.lstrip("﻿").lstrip("ï»¿") for c in f.columns]
    f = f.rename(columns={"HomeTeam": "home", "AwayTeam": "away"})
    f["date"] = pd.to_datetime(f.Date, dayfirst=True, errors="coerce")
    return f


def devig(*odds):
    """Decimal odds -> no-vig probabilities (proportional)."""
    q = np.array([1 / o if o and o > 1 else np.nan for o in odds], float)
    return q / np.nansum(q)


def _norm(s):
    import unicodedata
    s = unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode()      # Alavés -> alaves, Coruña -> coruna
    return re.sub(r"[^a-z0-9 ]", "", s.lower().replace("&", "and")).strip()


def match_team(name, candidates, level=False):
    """Map a typed team name to a football-data name among candidates. level=True also returns how it matched:
    3 exact or alias, 2 a whole word / prefix, 1 a fuzzy spelling match, 0 none."""
    n = _norm(name)
    c = {_norm(x): x for x in candidates}
    res = (lambda v, lv: (v, lv)) if level else (lambda v, lv: v)
    if n in c:
        return res(c[n], 3)
    if n in ALIAS and ALIAS[n] in candidates:
        return res(ALIAS[n], 3)
    for k, v in c.items():
        if n and (n in k.split() or k in n.split() or (len(n) > 3 and (k.startswith(n) or n.startswith(k)))):
            return res(v, 2)
    for a, target in ALIAS.items():
        if (n in a or a in n) and target in candidates:
            return res(target, 2)
    m = difflib.get_close_matches(n, list(c), n=1, cutoff=0.72)
    return res(c[m[0]], 1) if m else res(None, 0)