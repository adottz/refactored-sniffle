"""Pickcheck Soccer: the data behind the soccer app (app/soccer/), Premier League matches in the next few days.

    python -m pickcheck.pro_soccer            # free: Fantasy Premier League player data, football-data fixtures and prices
    python -m pickcheck.pro_soccer --days 8   # how far ahead to look (default 4)

Writes app/soccer/data.json (matches with every match market, player props), players.json (each player's chances as
distributions, appearances, role) and cards.json (write-up data per player market). Player chances are the
pickcheck.soccer.players model (walk-forward fit on this season's gameweeks); match markets are the goals model fit
to the market's prices where football-data has them (the backtested blend), the team-data model alone otherwise.
The Premier League rows add shots, shots on target, tackles and saves, and the books' own chances from the last saved pull
(python -m pickcheck.soccer.epl_lines, 5 credits a match; this build itself spends none). Chances only, no price talk.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import math
import time

import numpy as np
import pandas as pd

from . import pro as PRO
from .common import ROOT

ET = PRO.ET
OUT_DIR = ROOT / "app" / "soccer"
_r = PRO._r
STATUS = {"i": "Out", "s": "Suspended", "u": "Unavailable", "n": "Not in squad", "d": "Doubtful"}
STAT_WORD = {"goals": "Goals", "assists": "Assists", "sot": "Shots on target", "shots": "Shots", "card": "Cards", "tackles": "Tackles", "xg": "xG", "xa": "xA", "saves": "Saves"}
LEAGUES = {"E0": "Premier League", "SP1": "La Liga", "I1": "Serie A", "D1": "Bundesliga", "F1": "Ligue 1"}
CODES = {"Real Madrid": "RMA", "Barcelona": "BAR", "Ath Madrid": "ATM", "Ath Bilbao": "ATH", "Sociedad": "RSO", "Betis": "BET", "Sevilla": "SEV", "Valencia": "VAL",
         "Villarreal": "VIL", "Celta": "CEL", "Osasuna": "OSA", "Getafe": "GET", "Girona": "GIR", "Alaves": "ALA", "Mallorca": "MLL", "Vallecano": "RAY",
         "Espanol": "ESP", "Levante": "LEV", "Elche": "ELC", "La Coruna": "DEP", "Malaga": "MAL", "Santander": "RAC", "Oviedo": "OVI", "Valladolid": "VLL",
         "Inter": "INT", "Milan": "MIL", "Juventus": "JUV", "Napoli": "NAP", "Roma": "ROM", "Lazio": "LAZ", "Atalanta": "ATA", "Fiorentina": "FIO", "Bologna": "BOL",
         "Torino": "TOR", "Genoa": "GEN", "Udinese": "UDI", "Cagliari": "CAG", "Como": "COM", "Parma": "PAR", "Sassuolo": "SAS", "Venezia": "VEN", "Monza": "MON",
         "Lecce": "LEC", "Verona": "VER", "Pisa": "PIS", "Cremonese": "CRE", "Empoli": "EMP",
         "Bayern Munich": "FCB", "Dortmund": "BVB", "Leverkusen": "B04", "RB Leipzig": "RBL", "Ein Frankfurt": "SGE", "Stuttgart": "VFB", "Freiburg": "SCF",
         "M'gladbach": "BMG", "Wolfsburg": "WOB", "Hoffenheim": "TSG", "Union Berlin": "FCU", "Mainz": "M05", "Augsburg": "FCA", "FC Koln": "KOE", "Hamburg": "HSV",
         "Schalke 04": "S04", "Werder Bremen": "SVW", "Heidenheim": "FCH", "Paderborn": "SCP", "Elversberg": "SVE", "St Pauli": "STP", "Bochum": "BOC",
         "Paris SG": "PSG", "Marseille": "OM", "Lyon": "OL", "Monaco": "ASM", "Lille": "LIL", "Nice": "NIC", "Lens": "RCL", "Rennes": "REN", "Strasbourg": "RCS",
         "Nantes": "NAN", "Toulouse": "TFC", "Brest": "BRE2", "Reims": "REI", "Montpellier": "MHS", "Auxerre": "AJA", "Angers": "SCO", "Le Havre": "HAC", "Lorient": "FCL", "Metz": "FCM"}
COLORS = {"RMA": "#C9A227", "BAR": "#A50044", "ATM": "#CB3524", "ATH": "#EE2523", "RSO": "#0067B1", "BET": "#0BB363", "SEV": "#D81E05", "VAL": "#EE7C00", "VIL": "#C9A800",
          "CEL": "#5BA3D9", "OSA": "#D91A21", "GET": "#005999", "GIR": "#CD2534", "ALA": "#0761AF", "MLL": "#E20613", "RAY": "#E53027", "ESP": "#007FC8", "LEV": "#B4053F",
          "ELC": "#05642C", "DEP": "#0066B3", "MAL": "#3A87C8", "RAC": "#00703C", "INT": "#0068A8", "MIL": "#D3010C", "JUV": "#1A1A1A", "NAP": "#12A0D7", "ROM": "#8E1F2F",
          "LAZ": "#3FA9D6", "ATA": "#1E71B8", "FIO": "#482E92", "BOL": "#1A2F48", "TOR": "#881F19", "GEN": "#A21C26", "UDI": "#333333", "CAG": "#A6192E", "COM": "#003DA5",
          "PAR": "#C9A800", "SAS": "#00A752", "VEN": "#F26222", "MON": "#E1001A", "FCB": "#DC052D", "BVB": "#C9B000", "B04": "#E32221", "RBL": "#DD0741", "SGE": "#E1000F",
          "VFB": "#E32219", "SCF": "#2B2B2B", "BMG": "#2B2B2B", "WOB": "#65B32E", "TSG": "#1C63B7", "FCU": "#EB1923", "M05": "#C3141E", "FCA": "#BA3733", "KOE": "#ED1C24",
          "HSV": "#0A3F86", "S04": "#004D9D", "SVW": "#1D9053", "FCH": "#E30613", "SCP": "#003D7C", "SVE": "#333333", "PSG": "#004170", "OM": "#2FAEE0", "OL": "#DA0812",
          "ASM": "#E7192E", "LIL": "#E01E13", "NIC": "#C60C22", "RCL": "#C9A800", "REN": "#E13327"}


def code_of(name):
    if name in CODES:
        return CODES[name]
    w = [x for x in str(name).replace("'", "").split() if x]
    return ((w[0][0] + w[1][:2]) if len(w) > 1 else w[0][:3]).upper() if w else "?"


PRETTY = {"Ath Madrid": "Atlético Madrid", "Ath Bilbao": "Athletic Club", "Sociedad": "Real Sociedad", "Betis": "Real Betis", "Celta": "Celta Vigo",
          "Alaves": "Alavés", "Vallecano": "Rayo Vallecano", "Espanol": "Espanyol", "La Coruna": "Deportivo La Coruña", "Malaga": "Málaga",
          "Santander": "Racing Santander", "Oviedo": "Real Oviedo", "Leganes": "Leganés", "Cadiz": "Cádiz", "Almeria": "Almería", "Milan": "AC Milan",
          "Verona": "Hellas Verona", "Ein Frankfurt": "Eintracht Frankfurt", "M'gladbach": "Mönchengladbach", "FC Koln": "FC Köln", "Mainz": "Mainz 05",
          "Hamburg": "Hamburger SV", "Paris SG": "Paris Saint-Germain", "St Etienne": "Saint-Étienne", "Nott'm Forest": "Nottingham Forest",
          "Man United": "Manchester United", "Man City": "Manchester City", "Wolves": "Wolverhampton"}


def nice(name):
    """A football-data team name as people write it (Ath Madrid -> Atlético Madrid)."""
    return PRETTY.get(name, name)


def fav_map(df, season_start):
    """(home, away) -> 1 if the home side was favored by the closing prices (the lower win price), 0 if the away side."""
    x = df[(df.date >= season_start) & df.FTHG.notna()]
    out = {}
    for r in x.itertuples():
        h, a = getattr(r, "AvgCH", np.nan), getattr(r, "AvgCA", np.nan)
        if not (pd.notna(h) and pd.notna(a)):
            h, a = getattr(r, "AvgH", np.nan), getattr(r, "AvgA", np.nan)
        if pd.notna(h) and pd.notna(a) and h != a:
            out[(r.home, r.away)] = int(h < a)
    return out


def _fav_now(markets, home):
    """1 if his team is the favorite in this match (higher win chance), 0 if the opponent is, None if level."""
    m = {x["key"]: x.get("blend") for x in markets or []}
    ph, pa = m.get("home"), m.get("away")
    if ph is None or pa is None or ph == pa:
        return None
    return int((ph > pa) == bool(home))


def _pts(y):
    return int(sum(3 if a > b else 1 if a == b else 0 for a, b in zip(y.gf, y.ga)))


def team_form(df, season_start):
    """Each team's last 5 results and its season scoring profile (football-data results)."""
    x = df[(df.date >= season_start) & df.FTHG.notna()].sort_values("date")
    rows = []
    for r in x.itertuples():
        rows.append(dict(team=r.home, o=r.away, h=1, d=str(pd.Timestamp(r.date).date()), gf=int(r.FTHG), ga=int(r.FTAG)))
        rows.append(dict(team=r.away, o=r.home, h=0, d=str(pd.Timestamp(r.date).date()), gf=int(r.FTAG), ga=int(r.FTHG)))
    T = pd.DataFrame(rows)
    out = {}
    for t, y in T.groupby("team"):
        y = y.sort_values("d")
        y5 = y.tail(5)
        res = lambda z: "W" if z.gf > z.ga else "L" if z.gf < z.ga else "D"
        out[t] = dict(last5=[dict(d=z.d, o=nice(z.o), h=z.h, gf=z.gf, ga=z.ga, r=res(z)) for z in y.tail(5).itertuples()],
                      n=int(len(y)), gf=_r(y.gf.mean(), 2), ga=_r(y.ga.mean(), 2), gf5=_r(y.tail(5).gf.mean(), 2), ga5=_r(y.tail(5).ga.mean(), 2),
                      btts=_r(float(((y.gf > 0) & (y.ga > 0)).mean()), 3), o25=_r(float(((y.gf + y.ga) > 2).mean()), 3),
                      cs=_r(float((y.ga == 0).mean()), 3), home_gf=_r(y[y.h == 1].gf.mean(), 2), away_gf=_r(y[y.h == 0].gf.mean(), 2),
                      home_ga=_r(y[y.h == 1].ga.mean(), 2), away_ga=_r(y[y.h == 0].ga.mean(), 2),
                      btts5=_r(float(((y5.gf > 0) & (y5.ga > 0)).mean()), 3), o25_5=_r(float(((y5.gf + y5.ga) > 2).mean()), 3), cs5=_r(float((y5.ga == 0).mean()), 3),
                      pts=_pts(y), pts5=_pts(y5))
    return out


def _pois(lam, n):
    return [math.exp(-lam) * lam ** k / math.factorial(k) for k in range(n + 1)]


def _scale(p):
    return [int(round(x * 100000)) for x in p]


def pmf_goals(p1, p2, n=6):
    """Goals as a distribution that keeps the model's own 1+ and 2+ chances (the tail past 2 shaped like a Poisson)."""
    p1 = min(max(float(p1), 1e-4), 0.999)
    p2 = min(max(float(p2), 0.0), p1 * 0.98)
    lam = -math.log(1 - p1)
    tail = _pois(lam, n)[2:]
    ts = sum(tail) or 1.0
    return _scale([1 - p1, p1 - p2] + [p2 * t / ts for t in tail])


def pmf_one(p, n=4):
    """A 1+ chance as a Poisson count (assists, goal or assist)."""
    p = min(max(float(p), 1e-4), 0.999)
    return _scale(_pois(-math.log(1 - p), n))


def match_markets(fx):
    """Every match market for one football-data fixture row: model, market (where priced) and the blend."""
    from .soccer import check as SC
    from .soccer import model as SM
    from .soccer import stats as SS
    mm = SC.match_model(fx)
    M, M0 = mm["M"], mm["M0"]
    h, a = mm["h"], mm["a"]
    pm = lambda M_, kind, **kw: float(SM.market(M_, kind, **kw)[0])
    rows = []

    def add(key, label, kind, market=None, **kw):
        rows.append(dict(key=key, label=label, model=_r(pm(M0, kind, **kw), 4), market=_r(market, 4) if market is not None else None, blend=_r(pm(M, kind, **kw), 4)))
    add("home", f"{h} win", "win", mm["mH"], team_is_home=True)
    add("draw", "Draw", "draw", mm["mD"])
    add("away", f"{a} win", "win", mm["mA"], team_is_home=False)
    add("dc_home", f"{h} or draw", "double_chance", (mm["mH"] + mm["mD"]) if mm["mH"] is not None else None, team_is_home=True)
    add("dc_away", f"{a} or draw", "double_chance", (mm["mA"] + mm["mD"]) if mm["mA"] is not None else None, team_is_home=False)
    add("o15", "Over 1.5 goals", "total", side="over", line=1.5)
    add("o25", "Over 2.5 goals", "total", mm["mO"], side="over", line=2.5)
    add("o35", "Over 3.5 goals", "total", side="over", line=3.5)
    add("btts", "Both teams score", "btts", side="yes")
    add("h_score", f"{h} to score", "team_total", side="over", line=0.5, team_is_home=True)
    add("a_score", f"{a} to score", "team_total", side="over", line=0.5, team_is_home=False)
    add("h_o15", f"{h} over 1.5 goals", "team_total", side="over", line=1.5, team_is_home=True)
    add("a_o15", f"{a} over 1.5 goals", "team_total", side="over", line=1.5, team_is_home=False)
    ref = None
    for stat, lines in (("corners", (8.5, 9.5, 10.5, 11.5)), ("cards", (3.5, 4.5, 5.5))):
        try:
            e = SS.expected(stat, fx)
        except Exception:
            e = None
        if not e:
            continue
        r = float(e["cal"].get("r", 30.0))
        tp = SS.total_pmf(e["lh"], e["la"], min(r, 1e4))
        for ln in lines:
            rows.append(dict(key=f"{stat}_o{ln}", label=f"Over {ln:g} {stat}", model=_r(SS.over_under(tp, ln, "over")[0], 4), market=None,
                             blend=_r(SS.over_under(tp, ln, "over")[0], 4), exp=_r(e["lh"] + e["la"], 1)))
        if stat == "cards":
            ref = e.get("ref_note") or (f"referee {e['ref']}" if e.get("ref") else None)
    return dict(markets=rows, lh=_r(mm["lh"], 2), la=_r(mm["la"], 2), mode=mm["mode"], ref=ref)


def team_profile(df, season_start):
    """What each team allows a match: goals, shots on target, corners conceded and the cards its opponents get
    (season and last 5), ranks of 20 (1 = the most). Keyed like the NBA/NFL position boards (position 'ALL')."""
    x = df[(df.date >= season_start) & df.FTHG.notna()]
    rows = []
    for r in x.itertuples():
        rows.append(dict(team=r.home, date=r.date, goals=r.FTAG, xg=getattr(r, "AxG", np.nan), shots=getattr(r, "AS", np.nan), sot=getattr(r, "AST", np.nan), corners=getattr(r, "AC", np.nan), card=getattr(r, "AY", np.nan) + getattr(r, "AR", 0)))
        rows.append(dict(team=r.away, date=r.date, goals=r.FTHG, xg=getattr(r, "HxG", np.nan), shots=getattr(r, "HS", np.nan), sot=getattr(r, "HST", np.nan), corners=getattr(r, "HC", np.nan), card=getattr(r, "HY", np.nan) + getattr(r, "HR", 0)))
    T = pd.DataFrame(rows)
    out, league = {}, {}
    for st in ("goals", "xg", "shots", "sot", "corners", "card"):
        if T[st].isna().all():
            continue
        seas = T.groupby("team")[st].mean()
        l5 = T.sort_values("date").groupby("team").tail(5).groupby("team")[st].mean()
        rs = {t: i + 1 for i, t in enumerate(seas.sort_values(ascending=False).index)}
        r5 = {t: i + 1 for i, t in enumerate(l5.sort_values(ascending=False).index)}
        league[st] = [_r(seas.mean(), 2), _r(l5.mean(), 2)]
        for t in seas.index:
            out.setdefault(t, {})[st] = [_r(seas[t], 2), rs.get(t), _r(l5.get(t), 2), r5.get(t)]
    return out, league


def _disp(name, full):
    """Highlightly writes some names as 'K. Surname': use the first given name from the full name instead."""
    import re
    name, full = str(name or ""), str(full or "")
    m = re.match(r"^(\w)\.\s*(.+)$", name)
    if m and full and full.split()[0][:1].upper() == m.group(1).upper():
        return f"{full.split()[0]} {m.group(2)}"
    return name or full


def _ge_pmf(ge):
    """A count distribution from chances of 1+, 2+, ... (kept non-increasing)."""
    ge = np.minimum.accumulate(np.clip(np.asarray(ge, float), 0, 0.999))
    p = [1 - ge[0]] + [ge[i] - ge[i + 1] for i in range(len(ge) - 1)] + [ge[-1]]
    return _scale([max(0.0, x) for x in p])


def laliga_players(games, fx_by_id, log=print):
    """La Liga player props for the La Liga matches on the board, from the tested Highlightly model (players_hl): anytime goal,
    2+ goals, assist, goal or assist, carded, shots on target and shots. No injury feed for La Liga, so a player counts only if
    he played in one of his team's last 3 matches. Returns (props, players, cards) shaped like the Premier League rows."""
    from .common import load_cal, platt_apply
    from .soccer import data as SD
    from .soccer import players as SPL
    from .soccer import players_hl as HLP
    from .soccer import stats as SS
    cal = load_cal("soccer_players_SP1")
    prm = cal.get("params")
    if not prm or not games:
        return [], {}, {}
    G = HLP.player_games("La Liga")
    if G.empty:
        log("La Liga players: no box scores cached (python -m pickcheck.soccer.highlightly --pull)")
        return [], {}, {}
    G = HLP.attach_context(G, "SP1")
    gw_next = int(G.gw.max()) + 1
    S, Sh = SPL.state(G, gw_next), HLP.shot_state(G, gw_next)
    hl_teams = sorted(G.team.unique())
    ok = {k: bool(z.get("beats_baseline")) for k, z in cal.get("markets", {}).items()}
    try:
        favL = fav_map(SD.load("SP1"), pd.Timestamp(f"{G.date.max().year if G.date.max().month >= 7 else G.date.max().year - 1}-07-01"))
    except Exception:
        favL = {}
    props, players, cards = [], {}, {}
    n_matches = G.match.nunique()
    for g in games:
        fxr = fx_by_id.get(g["id"])
        if fxr is None:
            continue
        kick = pd.Timestamp(g["start"]).tz_convert(ET)
        lh = la = None
        if pd.notna(fxr.get("AvgH", np.nan)):
            lh, la = SPL.team_xg_from_prices(fxr.get("AvgH"), fxr.get("AvgD"), fxr.get("AvgA"), fxr.get("Avg>2.5", np.nan), fxr.get("Avg<2.5", np.nan))
        exp = {}
        for s in ("sot", "shots", "cards"):
            try:
                E = SS.expected(s, fxr)
            except Exception:
                E = None
            if E is not None:
                exp[s] = (E["lh"], E["la"], E.get("ref_note"))
        for home, code, ocode, fdn, nm, onm in ((True, g["home"], g["away"], fxr.home, g["home_name"], g["away_name"]),
                                                (False, g["away"], g["home"], fxr.away, g["away_name"], g["home_name"])):
            hl = nice(fdn) if nice(fdn) in hl_teams else SD.match_team(nice(fdn), hl_teams) or SD.match_team(fdn, hl_teams)
            if not hl:
                log(f"La Liga players: no Highlightly team for {fdn}")
                continue
            tm = G[G.team == hl]
            last3 = tm.drop_duplicates("match").sort_values("date").match.tail(3)
            ids = [i for i in tm[tm.match.isin(last3) & (tm.minutes > 0)].id.unique() if i in S.index and i in Sh.index and S.loc[i, "team"] == hl]
            if not ids:
                continue
            X = S.loc[ids].reset_index().join(Sh.loc[ids].reset_index(drop=True))
            txg = (lh if home else la) if lh is not None else (g["implied"].get(code) or 1.35)
            X["team_xg"] = txg
            X["team_sot_exp"] = exp["sot"][0 if home else 1] if "sot" in exp else np.nan
            X["team_shots_exp"] = exp["shots"][0 if home else 1] if "shots" in exp else np.nan
            X["card_ctx"] = np.clip(exp["cards"][0 if home else 1] / X.ctx_hist, 0.6, 1.7) if "cards" in exp else np.nan
            P, aux = SPL.prob_table(X, prm)
            for k in ("goal", "goal2", "assist", "goal_or_assist", "card"):
                if prm.get("platt_" + k):
                    P[k] = platt_apply(prm["platt_" + k], P[k])
            ge = {}
            for mk in ("sot", "shots"):
                if pd.isna(X[f"team_{mk}_exp"].iloc[0]):
                    continue
                cols = []
                for ln in (0.5, 1.5, 2.5, 3.5, 4.5, 5.5):
                    p_, share_ = HLP.shot_prob(X, prm, mk, ln)
                    if prm.get(f"platt_{mk}_{ln}"):
                        p_ = platt_apply(prm[f"platt_{mk}_{ln}"], p_)
                    cols.append(np.asarray(p_, float))
                    if ln == 0.5:
                        ge[mk + "_share"] = np.asarray(share_, float)
                ge[mk] = np.vstack(cols).T
            for i, x in enumerate(X.itertuples()):
                if x.pos == "GK":
                    continue
                exp_min = x.p_start * x.m_start + (1 - x.p_start) * x.m_sub
                if x.p_start < 0.3 and exp_min < 30:
                    continue
                me = G[(G.id == x.id) & (G.minutes > 0)].sort_values("date")
                row0 = me.iloc[-1]
                name = _disp(row0["name"], row0["full"])
                pid = f"hl{x.id}"
                lg = [dict(w=int(r.gw), wl=f"R{int(r.gw)}", d=str(pd.Timestamp(r.date).tz_convert(ET).date()), s="2026-27", o=code_of(r.fd_opp) if isinstance(r.fd_opp, str) else str(r.opp)[:3].upper(),
                           h=int(r.home), m=int(r.minutes), goals=int(r.goals), assists=int(r.assists), ga=int(r.goals + r.assists), card=int(r.cards),
                           xg=_r(r.xg, 2), xa=_r(r.xa, 2), sot=int(r.sot), shots=int(r.shots),
                           fav=(None if favL.get((r.fd_home, r.fd_away)) is None else (favL[(r.fd_home, r.fd_away)] if r.fd_team == r.fd_home else 1 - favL[(r.fd_home, r.fd_away)])))
                      for r in me.itertuples()]
                app_ = lg[-5:]

                def per90(k, rows):
                    m_ = sum(z["m"] for z in rows)
                    return _r(sum(z[k] or 0 for z in rows) / m_ * 90, 2) if m_ else None

                def avg(k, rows, d=2):
                    return _r(np.mean([z[k] or 0 for z in rows]), d) if rows else None
                p_goal, p_goal2, p_ast, p_ga, p_card = (float(P[k][i]) for k in ("goal", "goal2", "assist", "goal_or_assist", "card"))
                opps = dict(m=dict(season=avg("m", lg, 1), last5=avg("m", app_, 1)), xg=dict(season=avg("xg", lg), last5=avg("xg", app_)),
                            xa=dict(season=avg("xa", lg), last5=avg("xa", app_)), xg90=dict(season=per90("xg", lg), last5=per90("xg", app_)),
                            xa90=dict(season=per90("xa", lg), last5=per90("xa", app_)), sh90=dict(season=per90("shots", lg), last5=per90("shots", app_)),
                            sot90=dict(season=per90("sot", lg), last5=per90("sot", app_)),
                            shg=dict(season=_r(float(aux["share_g"][i]), 3), last5=None), sha=dict(season=_r(float(aux["share_a"][i]), 3), last5=None))
                if "sot_share" in ge:
                    opps["shs"] = dict(season=_r(float(ge["sot_share"][i]), 3), last5=None)
                dist = dict(goals=pmf_goals(p_goal, p_goal2), assists=pmf_one(p_ast), ga=pmf_one(p_ga), card=_scale([1 - p_card, p_card]))
                for mk in ("sot", "shots"):
                    if mk in ge:
                        dist[mk] = _ge_pmf(ge[mk][i])
                proj = (f"start chance {x.p_start:.0%} of his matches, {exp_min:.0f} expected minutes; {float(aux['share_g'][i]):.0%} of {nm}'s xG while he's on "
                        f"the pitch and {float(aux['share_a'][i]):.0%} of its xA; team expected goals {txg:.2f}" + ("" if lh is not None else " (no prices yet: team-data model)"))
                ref_note = exp.get("cards", (None, None, None))[2]
                players[pid] = dict(pid=pid, name=name, team=code, opp=ocode, pos=x.pos, home=home, starter=bool(x.p_start >= 0.7), status=None, status_reason="",
                                    min_proj=_r(exp_min, 1), min_sd=None, vol_label="minutes", vol_stat="m", proj=proj, p_start=_r(x.p_start, 3), team_xg=_r(txg, 2),
                                    notes=[z for z in ("La Liga: no injury feed here, so check the news before you trust a start (Ask can search it)", ref_note) if z],
                                    season=dict(g=len(lg), goals=int(me.goals.sum()), assists=int(me.assists.sum()), cards=int(me.cards.sum()),
                                                m=_r(me.minutes.mean(), 1), min_total=int(me.minutes.sum()), xg=_r(me.xg.sum(), 2), xa=_r(me.xa.sum(), 2)),
                                    last=lg[-15:], log=lg, opps=opps, dist=dist, calib={}, league="La Liga", fav_now=_fav_now(g["markets"], home))
                base = dict(game=f"{g['away_name']} @ {g['home_name']}", start=g["start"], books=0, market=None, gap=0.0, name=name, player=name, pid=pid,
                            team=code, opp=ocode, pos=x.pos, home=home, starter=bool(x.p_start >= 0.7), status=None, min_proj=_r(exp_min, 1),
                            vol_label="minutes", game_id=g["id"], league="La Liga")
                rows = [("goals", 0.5, p_goal, "goals", "goal"), ("assists", 0.5, p_ast, "assists", "assist"), ("ga", 0.5, p_ga, "ga", "goal_or_assist"),
                        ("card", 0.5, p_card, "card", "card")]
                if p_goal >= 0.2:
                    rows.insert(1, ("goals", 1.5, p_goal2, "goals", "goal2"))
                for mk, lines in (("sot", (0.5, 1.5)), ("shots", (0.5, 1.5, 2.5))):
                    if mk in ge:
                        for j, ln in enumerate(lines):
                            rows.append((mk, ln, float(ge[mk][i][j]), mk, f"{mk}_{ln}"))
                for stat, line, pr, key, ck in rows:
                    if pr < 0.04 or not ok.get(ck, False):
                        continue
                    vals = [z[key] for z in lg]
                    d_ = dist.get(stat)
                    lam = (sum(j * v for j, v in enumerate(d_)) / (float(sum(d_)) or 1.0)) if d_ else -math.log(max(1e-6, 1 - min(pr, 0.999)))
                    props.append(dict(base, stat=stat, line=line, model=_r(pr, 4), blend=_r(pr, 4), chance=_r(pr, 4), verdict="YES" if pr >= 0.6 else "NO",
                                      mean=_r(lam, 2), median=1.0 if pr >= 0.5 else 0.0, p10=0.0, p90=None, season_n=len(vals),
                                      season_hits=int(sum(1 for v in vals if v > line)), season_avg=_r(np.mean(vals), 2) if vals else None))
                cards[f"{name}|all"] = dict(sections=[
                    ["MATCH", [["Opponent", f"{'v' if home else '@'} {onm}, {kick.strftime('%a %b %-d %-I:%M %p')} ET (La Liga)"],
                               ["His team's expected goals", f"{txg:.2f}" + (" (from the match prices)" if lh is not None else " (team-data model; no prices yet)")]]
                     + ([["Expected team shots / on target", f"{exp['shots'][0 if home else 1]:.1f} / {exp['sot'][0 if home else 1]:.1f} (tested team stats model)"]]
                        if "shots" in exp and "sot" in exp else [])
                     + ([["Referee", ref_note]] if ref_note else [])],
                    ["ROLE", [["Start chance", f"{x.p_start:.0%}"], ["Expected minutes", f"{exp_min:.0f} (as a starter {x.m_start:.0f}, off the bench {x.m_sub:.0f})"],
                              ["Share of team xG while on the pitch", f"{float(aux['share_g'][i]):.1%}"], ["Share of team xA", f"{float(aux['share_a'][i]):.1%}"]]
                     + ([["Share of team shots on target", f"{float(ge['sot_share'][i]):.1%}"]] if "sot_share" in ge else [])
                     + [["Season (matches in the data)", f"{len(lg)} appearances, {int(me.minutes.sum())} minutes: {int(me.goals.sum())} goals, {int(me.assists.sum())} assists, "
                                                         f"{int(me.shots.sum())} shots ({int(me.sot.sum())} on target), {int(me.cards.sum())} cards; xG {me.xg.sum():.2f}, xA {me.xa.sum():.2f}"]]],
                    ["FORM (last 5 appearances)", [[f"R{z['w']} {'v' if z['h'] else '@'} {z['o']}", f"{z['m']} min · {z['goals']} G · {z['assists']} A · {z['shots']} shots, "
                                                   f"{z['sot']} on target · xG {z['xg']}" + (" · carded" if z["card"] else "")] for z in lg[-5:][::-1]] or [["-", "no appearances yet"]]],
                    ["NEWS", [["Status", "no injury feed for La Liga: check the news"]]],
                    ["HOW THE CHANCE IS BUILT", [["Goals", "team expected goals x his share x minutes / 90, Poisson; tested walk-forward on this season"],
                                                 ["Shots", "the team's expected shots (on target) x his share x minutes / 90, negative binomial"],
                                                 ["Cards", "his booking rate per 90 x the match's card context (opponent and referee)"],
                                                 ["Data", f"Highlightly box scores: {n_matches} matches cached so far this season"],
                                                 ["Voids", "books void the bet if he doesn't play, so the chance is for when he plays"]]]])
    log(f"La Liga players: {len(players)} players, {len(props)} lines from {n_matches} cached matches")
    return props, players, cards


def show_name(e):
    """An FPL player's name as people write it (David Raya, not David Raya Martín)."""
    first, second, web = e.get("first_name") or "", e.get("second_name") or "", e.get("web_name") or ""
    if e.get("known_name"):
        return e["known_name"]
    if len((first + " " + second).split()) <= 2:
        return f"{first} {second}".strip()
    from .soccer.players import _norm
    i = second.lower().find(web.lower())
    if web and i >= 0:
        return f"{first} {second[i:i + len(web)]}"
    if web and _norm(web)[:4] == _norm(first)[:4]:
        return f"{first} {second.split()[0]}"
    return f"{first} {second}"


def epl_context(S, up, teams, b, names_fd, fxrs, log=print):
    """Everything the Premier League rows need beyond the goals model, worked out once for the gameweek: each match's expected shots,
    shots on target, corners and cards; every player's chances for the extra props; and the books' own chances (from the saved pull)."""
    from .soccer import epl_lines as EL
    from .soccer import epl_more as EM
    from .soccer import players as SPL
    from .soccer import stats as SS
    SE = EM.Season(log)
    fdn = {t: f for t, f in zip(SE.F.team, SE.F.fd_team)}                      # FPL team id -> football-data name
    exp, ges, shares, X, paths = {}, {}, {}, [], {}
    ids = [i for i in S.id if i in SE.S.index]
    T = SE.S.loc[ids].copy()
    q_ = S.set_index("id").loc[ids]
    T["team_xg"], T["card_ctx"] = q_.team_xg.values, pd.to_numeric(q_.card_ctx, errors="coerce").values
    prm_ = SPL.load_cal("soccer_players").get("params", SPL.PRM0)
    P1, P0 = ({k: dict(zip(ids, map(float, v))) for k, v in SPL.prob_table(T, prm_, lineup=np.full(len(T), z))[0].items()} for z in (1.0, 0.0))
    el = {e["id"]: e for e in b["elements"]}
    for f in up.itertuples():
        exp[f.id] = {}
        for st in ("sot", "shots", "corners", "cards"):
            try:
                exp[f.id][st] = SS.expected(st, fxrs[f.id])
            except Exception as e:
                log(f"expected {st} failed for {fxrs[f.id].home}: {type(e).__name__}")
    by_team = {t: (f, h) for f in up.itertuples() for t, h in ((f.team_h, True), (f.team_a, False))}
    for p in S.itertuples():
        e = el.get(p.id) or {}
        if e.get("team") not in by_team:
            continue
        f, home = by_team[e["team"]]
        E = exp[f.id]
        side = lambda st, mine: None if not E.get(st) else float(E[st]["lh"] if (home == mine) else E[st]["la"])
        g = {}
        g["goals"] = list(np.cumsum((np.array(pmf_goals(p.p_goal, p.p_goal2)) / 1e5)[::-1])[::-1][1:])
        for k, q in (("assists", p.p_assist), ("ga", p.p_goal_or_assist)):
            g[k] = list(np.cumsum((np.array(pmf_one(q)) / 1e5)[::-1])[::-1][1:])
        g["card"] = [float(p.p_card)]
        if p.pos == "GK":
            z = SE.ge(p.id, "saves", side("sot", False))
            if z:
                g["saves"], shares[(p.id, "saves")] = z
        else:
            for st, te in (("sot", side("sot", True)), ("shots", side("shots", True)), ("tackles", None)):
                z = SE.ge(p.id, st, te, fdn.get(f.team_a if home else f.team_h))
                if z:
                    g[st], shares[(p.id, st)] = z
        ges[p.id] = g
        for path, q in (("start", P1), ("bench", P0)):          # the same chances if he starts, and off the bench
            h_ = {"goals": [q["goal"].get(p.id), q["goal2"].get(p.id)], "assists": [q["assist"].get(p.id)], "ga": [q["goal_or_assist"].get(p.id)], "card": [q["card"].get(p.id)]}
            if p.pos != "GK":
                for st, te in (("sot", side("sot", True)), ("shots", side("shots", True)), ("tackles", None)):
                    z = SE.ge(p.id, st, te, fdn.get(f.team_a if home else f.team_h), path)
                    if z:
                        h_[st] = z[0]
            paths[(p.id, path)] = h_
        app = SE.p_app.get(p.id, 0.0)
        if e.get("status") in ("i", "s", "u", "n"):
            app = 0.0
        elif e.get("chance_of_playing_next_round") is not None:
            app *= e["chance_of_playing_next_round"] / 100
        X.append(dict(id=int(p.id), name=f"{e.get('first_name', '')} {e.get('second_name', '')}", web=e.get("web_name") or "", p_app=app, match=f.id, reg=bool(p.p_start >= 0.8 and app >= 0.6)))
    # the books: match by the two clubs, whatever each feed calls them
    from .soccer import data as SD
    rows, at, key = [], None, {(fxrs[f.id].home, fxrs[f.id].away): f.id for f in up.itertuples()}
    for r in EL.load():
        k = (SD.match_team(r["home"], names_fd), SD.match_team(r["away"], names_fd))
        if k in key:
            rows.append(dict(r, home=key[k], away=key[k])); at = max(at or r["at"], r["at"])
    books, ks, miss = {}, {}, []
    if rows:
        def model(i, st, ln):
            g = (ges.get(i) or {}).get(st)
            k = int(ln + 0.5) - 1
            return g[k] if g and k < len(g) else None
        books, ks, miss = EM.fair_books(rows, [dict(x, match=(x["match"], x["match"])) for x in X], model)
        log(f"books: {len(books)} player lines matched; each book's cut taken out with k = " + ", ".join(f"{b_} {s_} {k:.2f}" for (b_, s_), k in sorted(ks.items())) + (f"; not on FPL's list: {', '.join(miss[:8])}" if miss else ""))
    return dict(SE=SE, paths=paths, exp=exp, ges=ges, shares=shares, books=books, ks=ks, books_at=at, p_app={x["id"]: x["p_app"] for x in X}, fdn=fdn)


CLOSE = (0.35, 0.65)      # the same window as the Results view (pickcheck.grade.CLOSE)


def save_scan(games, props, log=print, at=None):
    """Save the close lines (the model's chance 35-65%) of matches not started yet to logs/scans/soccer_*.json, so the
    Results view can grade them once the matches are played (pickcheck.grade.grade_soccer)."""
    import pathlib
    gw_of = {g["id"]: g.get("gw") for g in games}
    lg_of = {g["id"]: g.get("league") or "Premier League" for g in games}
    now = pd.Timestamp.now(tz="UTC")
    rows = [dict(game=r["game"], start=r["start"], player=r["name"], pid=r["pid"], team=r["team"], league=lg_of.get(r["game_id"]),
                 gw=gw_of.get(r["game_id"]), stat=r["stat"], line=r["line"], model=r["model"] if r.get("market") is not None else r["blend"],
                 market=r.get("market"), blend=r["blend"], hl=r.get("hl"), mean=r.get("mean"), min_proj=r.get("min_proj"))
            for r in props if CLOSE[0] <= (r["market"] if r.get("market") is not None else r.get("blend") or 0) <= CLOSE[1] and pd.Timestamp(r["start"]) > (pd.Timestamp(at) if at else now)]
    if not rows:
        return None
    stamp = (pd.Timestamp(at) if at else now).tz_convert("UTC")
    f = pathlib.Path(ROOT / "logs" / "scans" / f"soccer_{stamp:%Y%m%d_%H%M}.json")
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(json.dumps(dict(sport="soccer", at=stamp.isoformat(), rows=rows), separators=(",", ":")))
    log(f"saved {len(rows)} close soccer lines to {f.name} for the Results view")
    return f


def build(days=4.0, log=print):
    from .soccer import data as SD
    from .soccer import players as SPL
    t0 = time.time()
    now = pd.Timestamp.now(tz="UTC")
    b = SPL.bootstrap()
    fx = SPL.fixtures()
    teams = {t["id"]: t for t in b["teams"]}
    short = {t["name"]: t["short_name"] for t in b["teams"]}
    fx["ko"] = pd.to_datetime(fx.kickoff_time, utc=True)
    up = fx[(fx.ko > now) & (fx.ko <= now + pd.Timedelta(days=days)) & (fx.finished == False)]
    if up.empty:
        raise SystemExit(f"no Premier League matches in the next {days:g} days")
    up = up[up.event == up.event.min()]     # one gameweek at a time: a player has one match on the board
    gws = sorted(int(g) for g in up.event.dropna().unique())
    S = pd.concat([SPL.slate(g) for g in gws], ignore_index=True)
    S["ko"] = pd.to_datetime(S.kickoff, utc=True)
    S = S[S.ko > now]
    log(f"EPL: {len(up)} matches in gameweeks {gws}, {len(S)} player rows ({time.time() - t0:.0f}s)")
    fd = SD.fixtures()
    fd = fd[fd.Div == "E0"]
    E0 = SD.load("E0")
    names_fd = sorted(set(E0.home.dropna()) | set(E0.away.dropna()))
    season_start = pd.Timestamp(f"{now.year if now.month >= 7 else now.year - 1}-07-01")
    try:
        prof, prof_lg = team_profile(E0, season_start)
    except Exception as e:
        prof, prof_lg = {}, {}
        log(f"team profiles failed: {type(e).__name__}: {e}")
    try:
        form = team_form(E0, season_start)
    except Exception as e:
        form = {}
        log(f"team form failed: {type(e).__name__}: {e}")
    fd2short_ = {(SD.match_team(t["name"], names_fd) or t["name"]): t["short_name"] for t in b["teams"]}
    try:
        favs = {(fd2short_.get(h, h), fd2short_.get(a, a)): v for (h, a), v in fav_map(E0, season_start).items()}
    except Exception as e:
        favs = {}
        log(f"favorites map failed: {type(e).__name__}: {e}")
    el = {e["id"]: e for e in b["elements"]}
    from .soccer import epl_more as EM
    from .soccer import check as SC
    season = SD.season_code()
    fxrs = {}
    for f in up.itertuples():
        hn, an = (SD.match_team(teams[t]["name"], names_fd) or teams[t]["name"] for t in (f.team_h, f.team_a))
        row = fd[(fd.home == hn) & (fd.away == an)]
        fxrs[f.id] = row.iloc[0] if len(row) else pd.Series(dict(Div="E0", home=hn, away=an, date=pd.Timestamp(f.ko.tz_convert(ET).date()), Referee=np.nan))
    C = epl_context(S, up, teams, b, names_fd, fxrs, log)
    SE = C["SE"]
    board, table = EM.team_board(E0, season, fd2short_)
    EM.add_results(table, fx, {t["id"]: (SD.match_team(t["name"], names_fd) or t["name"]) for t in b["teams"]}, E0, season, fd2short_)
    allow, allow_lg = SE.allowed()
    adv = SE.adv()
    F_ = SE.F
    G_ctx = {(int(r.id), int(r.gw)): (r.team_mkt_xg, int(r.starts > 0), r.fd_opp, str(pd.Timestamp(r.kickoff_time).tz_convert(ET).date())) for r in F_[F_.minutes > 0].itertuples()}
    games, props, players, cards = [], [], {}, {}
    for f in up.sort_values("ko").itertuples():
        th, ta = teams[f.team_h], teams[f.team_a]
        hn = SD.match_team(th["name"], names_fd) or th["name"]
        an = SD.match_team(ta["name"], names_fd) or ta["name"]
        kick = f.ko.tz_convert(ET)
        fxr = fxrs[f.id]                        # not priced yet: the team-data model alone
        try:
            mk = match_markets(fxr)
        except Exception as e:
            mk = dict(markets=[], lh=None, la=None, mode="none", ref=None)
            log(f"match markets {hn} v {an} failed: {type(e).__name__}: {str(e)[:120]}")
        gid = str(f.id)
        inj = {}
        for tm in (th, ta):
            L = []
            for e in b["elements"]:
                if e["team"] != tm["id"] or e.get("status") == "a":
                    continue
                stt = STATUS.get(e.get("status"), e.get("status"))
                if e.get("status") == "d" and e.get("chance_of_playing_next_round") is not None:
                    stt = f"Doubtful ({e['chance_of_playing_next_round']}%)"
                if (e.get("minutes") or 0) < 90 and e.get("status") in ("u", "n"):
                    continue        # loans and fringe players: not news
                L.append(dict(player=show_name(e), id=e["id"], status=stt, reason=e.get("news") or "", gl=False, pos=SPL.POS.get(e["element_type"], "")))
            L.sort(key=lambda z: (not z["status"].startswith("Out"), not z["status"].startswith("Susp"), z["player"]))
            inj[tm["short_name"]] = L
        games.append(dict(id=gid, gw=int(f.event), home=th["short_name"], away=ta["short_name"], home_name=th["name"], away_name=ta["name"],
                          start=f.ko.isoformat().replace("+00:00", "Z"), tip=kick.strftime("%-I:%M %p"), when=kick.strftime("%a %-I:%M %p"),
                          spread_home=None, total=2.5, implied={th["short_name"]: mk["lh"], ta["short_name"]: mk["la"]}, markets=mk["markets"],
                          mode=mk["mode"], ref=mk["ref"], injuries=inj, defense={}, impact=[], books=None,
                          profile={t["short_name"]: prof.get(n_, {}) for t, n_ in ((th, hn), (ta, an))},
                          form={t["short_name"]: form.get(n_, {}) for t, n_ in ((th, hn), (ta, an))}, league="Premier League", div="E0"))
        try:
            mm = SC.match_model(fxr)
            codes = dict(h=th["short_name"], a=ta["short_name"])
            absent = {}
            for tm, n_ in ((th, hn), (ta, an)):
                L = SE.missing(n_, [z["id"] for z in inj[tm["short_name"]] if not z["status"].startswith("Doubt")])
                for z in L:
                    z["name"] = show_name(el[z["id"]])
                absent[tm["short_name"]] = L
            ref_ = EM.referee(E0, fxr.get("Referee"), season)
            xi = {}
            for tm in (th, ta):
                q = [(C["p_app"].get(p.id, 0) * p.p_start, p) for p in S[(S.team == tm["name"])].itertuples()]
                gk = sorted((z for z in q if z[1].pos == "GK"), key=lambda z: -z[0])[:1]
                of = sorted((z for z in q if z[1].pos != "GK"), key=lambda z: -z[0])
                xi[tm["short_name"]] = [dict(name=show_name(el[p.id]), pos=p.pos, p=_r(min(w, 1.0), 2), st=STATUS.get(el[p.id].get("status")) if el[p.id].get("status") != "a" else None) for w, p in gk + of[:14] if w > 0.05]
            games[-1]["markets"] += EM.more_markets(mm["M"], mm["h"], mm["a"], mm["lh"], mm["la"], C["exp"][f.id])
            games[-1]["more"] = dict(units={codes["h"]: board.get(hn), codes["a"]: board.get(an)}, h2h=EM.h2h(E0, hn, an), ref=ref_,
                                     rest={codes["h"]: EM.rest_days(fx, f.team_h, f.ko), codes["a"]: EM.rest_days(fx, f.team_a, f.ko)}, grid=EM.grid(mm["M"]), missing=absent, xi=xi,
                                     exp={k: [_r(v["lh"], 1), _r(v["la"], 1)] for k, v in C["exp"][f.id].items() if v})
            games[-1]["more"]["edges"] = EM.edges(games[-1], {codes["h"]: board[hn], codes["a"]: board[an]}, codes, ref_, absent, table)
        except Exception as e:
            log(f"match extras {hn} v {an} failed: {type(e).__name__}: {str(e)[:160]}")
        # players in this match
        X = S[(S.team.isin([th["name"], ta["name"]])) & (S.ko == f.ko)]
        for p in X.itertuples():
            e = el.get(p.id, {})
            st = e.get("status", "a")
            cp = e.get("chance_of_playing_next_round")
            if st in ("i", "s", "u", "n") or cp == 0:
                continue
            if (p.p_start < 0.3 and p.exp_min < 30) or (p.pos == "GK" and (p.p_start < 0.5 or C["p_app"].get(p.id, 0) < 0.5)):
                continue
            pname = show_name(e)
            ts, os_ = short.get(p.team, p.team), short.get(p.opp, p.opp)
            pid = str(p.id)
            status = None if st == "a" else (f"Doubtful ({cp}%)" if st == "d" and cp is not None else STATUS.get(st, st))
            lg = [dict(w=int(x[0]), s="2026-27", o=short.get(x[1], x[1]), h=int(x[2]), m=int(x[3]), goals=int(x[4]), assists=int(x[5]),
                       ga=int(x[4]) + int(x[5]), card=int(x[6]), xg=_r(x[7], 2), xa=_r(x[8], 2)) for x in (p.log or []) if int(x[3]) > 0]
            ex_ = SE.extra_log(p.id)
            for z in lg:                         # shots, tackles and saves that match; its setting: started, his team's expected goals, the defence faced
                z.update(ex_.get(z["w"], {}))
                tx, st_, of_, dt_ = G_ctx.get((int(p.id), z["w"]), (None, None, None, None))
                z.update(d=dt_, st=st_, tx=_r(tx, 2), dr=((board.get(of_) or {}).get("deff") or {}).get("xg", [None, None])[1])
            for z in lg:                         # was his team favored in that match (closing prices)?
                v_ = favs.get((ts, z["o"]) if z["h"] else (z["o"], ts))
                z["fav"] = None if v_ is None else (v_ if z["h"] else 1 - v_)
            app_ = lg[-5:]
            tm_m = sum(x["m"] for x in lg) or 1

            def per90(k, rows):
                m = sum(x["m"] for x in rows)
                return _r(sum(x[k] or 0 for x in rows) / m * 90, 2) if m else None
            opps = dict(m=dict(season=_r(np.mean([x["m"] for x in lg]), 1) if lg else None, last5=_r(np.mean([x["m"] for x in app_]), 1) if app_ else None),
                        xg=dict(season=_r(np.mean([x["xg"] or 0 for x in lg]), 2) if lg else None, last5=_r(np.mean([x["xg"] or 0 for x in app_]), 2) if app_ else None),
                        xa=dict(season=_r(np.mean([x["xa"] or 0 for x in lg]), 2) if lg else None, last5=_r(np.mean([x["xa"] or 0 for x in app_]), 2) if app_ else None),
                        xg90=dict(season=per90("xg", lg), last5=per90("xg", app_)), xa90=dict(season=per90("xa", lg), last5=per90("xa", app_)),
                        shg=dict(season=_r(p.share_g, 3), last5=None), sha=dict(season=_r(p.share_a, 3), last5=None))
            ge0, bk_ = C["ges"].get(p.id) or {}, {}
            for (i_, st_, ln_), z in C["books"].items():
                if i_ == p.id:
                    bk_.setdefault(st_, {})[ln_] = z
            ge = {k: EM.shift_ge(v, {ln_: z["p"] for ln_, z in bk_.get(k, {}).items()}) for k, v in ge0.items()}
            if "ga" in ge0 and ("goals" in bk_ or "assists" in bk_):          # goal or assist isn't priced: move it with his goals and assists
                lgt = lambda q: math.log(min(max(q, 1e-6), 1 - 1e-6) / (1 - min(max(q, 1e-6), 1 - 1e-6)))
                w1, w2 = ge0["goals"][0], ge0["assists"][0]
                d_ = (w1 * (lgt(ge["goals"][0]) - lgt(ge0["goals"][0])) + w2 * (lgt(ge["assists"][0]) - lgt(ge0["assists"][0]))) / max(w1 + w2, 1e-9)
                ge["ga"] = [1 / (1 + math.exp(-(lgt(q) + d_))) for q in ge0["ga"]]
            dist = {k: _ge_pmf(v) for k, v in ge.items() if not (p.pos == "GK" and k != "saves")}
            proj = (f"start chance {p.p_start:.0%}, {p.exp_min:.0f} expected minutes; {p.share_g:.0%} of {th['name'] if ts == th['short_name'] else ta['name']}'s xG "
                    f"while he's on the pitch and {p.share_a:.0%} of its xA; team expected goals {p.team_xg:.2f}" + ("" if p.priced else " (no prices yet: team-data model)"))
            sp_ = [(k, e.get(f)) for k, f in (("penalties", "penalties_order"), ("corners and indirect free kicks", "corners_and_indirect_freekicks_order"), ("direct free kicks", "direct_freekicks_order")) if e.get(f)]
            setp = "; ".join(f"{k}: {'first' if v == 1 else 'second' if v == 2 else f'option {v}'} choice" for k, v in sp_)
            m90 = max(float(e.get("minutes") or 0), 1.0) / 90
            opps["thr90"] = dict(season=_r(float(e.get("threat") or 0) / m90, 1), last5=None)
            opps["cre90"] = dict(season=_r(float(e.get("creativity") or 0) / m90, 1), last5=None)
            notes = [x for x in (f"set pieces: {setp}" if setp else None, p.ref if isinstance(p.ref, str) else None, (e.get("news") or None)) if x]
            players[pid] = dict(pid=pid, name=pname, adv=adv.get(int(p.id)), league="Premier League", books={k: [[ln_, round(z["p"], 4), z["bk"]] for ln_, z in sorted(v.items())] for k, v in bk_.items()},
                                share={k: _r(C["shares"][(p.id, k)], 3) for k in ("sot", "shots", "tackles", "saves") if (p.id, k) in C["shares"]}, team=ts, opp=os_, pos=p.pos, home=bool(p.home), starter=bool(p.p_start >= 0.7), status=status,
                                status_reason=e.get("news") or "", min_proj=_r(p.exp_min, 1), min_sd=None, vol_label="minutes", vol_stat="m", proj=proj,
                                p_start=_r(p.p_start, 3), team_xg=_r(p.team_xg, 2), notes=notes,
                                season=dict(g=int(p.apps), goals=int(p.goals), assists=int(p.assists), cards=int(p.cards), m=_r(p.minutes / max(int(p.apps), 1), 1), min_total=int(p.minutes), xg=_r(p.xg, 2), xa=_r(p.xa, 2)),
                                last=lg[-15:], log=lg, opps=opps, dist=dist, calib={}, fav_now=_fav_now(mk["markets"], p.home))
            base = dict(game=f"{ta['name']} @ {th['name']}", start=games[-1]["start"], books=0, market=None, gap=0.0, name=pname, player=pname, pid=pid, hl=SE.hl.get(p.id),
                        team=ts, opp=os_, pos=p.pos, home=bool(p.home), starter=bool(p.p_start >= 0.7), status=status, min_proj=_r(p.exp_min, 1),
                        vol_label="minutes", game_id=gid)
            want = [("goals", 0.5), ("goals", 1.5), ("assists", 0.5), ("ga", 0.5), ("card", 0.5)] if p.pos != "GK" else []
            want += [(k, ln_) for k, L_ in EM.SHOW.items() if k in ge for ln_ in L_ if SE.ok(k, ln_)]
            main = set()
            for stat, line in want:
                k_ = int(line + 0.5) - 1
                if stat not in ge or k_ >= len(ge[stat]):
                    continue
                pm, pr, bz = float(ge0[stat][k_]), float(ge[stat][k_]), bk_.get(stat, {}).get(line)
                if pr < (0.04 if line < 1 else 0.08) or pr > 0.97 or (stat == "goals" and line > 1 and pr < 0.03):
                    continue            # a defender's 1% to score is noise on the board; his lab still has it
                vals = [x[stat] for x in lg if x.get(stat) is not None]
                mk_ = bz["p"] if bz else None
                yes = ((mk_ >= 0.55 and pm >= 0.55) if bz else pr >= 0.6) and st != "d"          # nobody listed as doubtful is a YES
                pth = lambda w_: ((C["paths"].get((p.id, w_)) or {}).get(stat) or [None] * (k_ + 1) + [None])[k_] if stat != "saves" else None
                props.append(dict(base, ms=_r(pth("start"), 3), mb=_r(pth("bench"), 3), stat=stat, line=line, model=_r(pm, 4), blend=_r(pr, 4), chance=_r(pr, 4), market=_r(mk_, 4), gap=_r(pm - mk_, 4) if bz else 0.0,
                                  books=bz["n"] if bz else 0, one_sided=bool(bz), bk=bz["bk"] if bz else None, alt=stat in main, verdict="YES" if yes else "NO",
                                  mean=None, median=None, p10=0.0, p90=None, season_n=len(vals), season_hits=int(sum(1 for v in vals if v > line)), season_avg=_r(np.mean(vals), 2) if vals else None))
                main.add(stat)
            if True:   # one write-up card per player (the same for each of his markets): key "name|all"
                fx_ = C["exp"][f.id]
                te_ = {k: (fx_[k]["lh"] if p.home else fx_[k]["la"]) for k in ("sot", "shots") if fx_.get(k)}
                op_ = {k: (fx_[k]["la"] if p.home else fx_[k]["lh"]) for k in ("sot",) if fx_.get(k)}
                a_ = adv.get(int(p.id)) or {}
                av = lambda k, d=2: None if not a_.get(k) or a_[k]["season"] is None else f"{a_[k]['season']:.{d}f}" + (f" ({a_[k]['rank']} of {a_[k]['of']} {p.pos}s)" if a_[k].get("rank") else "")
                bkt = lambda k: "; ".join(f"{int(ln_ + 0.5)}+: books {z['p']:.0%} ({', '.join(f'{b_} {q:.0%}' for b_, _, q in z['bk'])}), model {ge0[k][int(ln_ + 0.5) - 1]:.0%}" for ln_, z in sorted(bk_[k].items()) if k in ge0 and int(ln_ + 0.5) - 1 < len(ge0[k]) and ln_ < 3)
                pal = (allow.get(C["fdn"].get(f.team_a if p.home else f.team_h)) or {}).get(p.pos) or {}
                shot = [[lab_, v_] for lab_, v_ in (("Team expected shots / on target", f"{te_.get('shots', 0):.1f} / {te_.get('sot', 0):.1f} (tested team stats model)" if te_ and p.pos != "GK" else None),
                                                    ("His share of the team's shots on target", f"{C['shares'][(p.id, 'sot')]:.0%} while on the pitch" if (p.id, "sot") in C["shares"] else None),
                                                    ("Shots per 90 (rank)", av("sh90")), ("Shots on target per 90", av("sot90")), ("Shots on target / shots", f"{a_['acc']['season']:.0%}" if a_.get("acc") and a_["acc"]["season"] is not None else None),
                                                    ("Goals minus xG this season", av("fin", 1)), ("Key passes per 90", av("key90")), ("Tackles per 90", av("tk90")), ("Fouls made / won per 90", f"{av('fl90')} / {av('fd90')}" if av("fl90") else None),
                                                    ("Opponent's expected shots on target", f"{op_['sot']:.1f}; he projects {C['shares'][(p.id, 'saves')]:.1f} saves" if p.pos == "GK" and op_ and (p.id, "saves") in C["shares"] else None)) if v_]
                cards[f"{pname}|all"] = dict(sections=[
                    ["MATCH", [["Opponent", f"{'v' if p.home else '@'} {p.opp}, {kick.strftime('%a %b %-d %-I:%M %p')} ET (gameweek {int(f.event)})"],
                               ["His team's expected goals", f"{p.team_xg:.2f}" + (" (from the match prices)" if p.priced else " (team-data model; no prices yet)")]]
                     + ([["Referee", p.ref]] if isinstance(p.ref, str) and p.ref else [])
                     + [["What the match numbers say", t_] for t_ in (games[-1].get("more") or {}).get("edges", [])[:4]]],
                    ["THE BOOKS (US books post only the yes side: each book's cut is estimated and taken out)", [[STAT_WORD.get(k, k), bkt(k)] for k in ("goals", "assists", "sot", "shots", "card") if k in bk_ and bkt(k)] or [["Books", "none posted for him"]]],
                    ["SHOTS AND WORK", shot or [["-", "no box-score numbers"]]],
                    [f"WHAT {os_} ALLOW TO {p.pos}S (a match, rank 1 of 20 = allows the most)", [[STAT_WORD.get(k, k), f"{v[0]:g} ({v[1]} of 20); last 5: {v[2]:g} ({v[3]})"] for k, v in pal.items()] or [["-", "keepers: see the expected shots"]]],
                    ["ROLE", [["Start chance", f"{p.p_start:.0%}"], ["Expected minutes", f"{p.exp_min:.0f} (as a starter {p.m_start:.0f}, off the bench {p.m_sub:.0f})"],
                              ["Share of team xG while on the pitch", f"{p.share_g:.1%}"], ["Share of team xA", f"{p.share_a:.1%}"],
                              ["Set pieces", setp or "none listed"], ["FPL threat / creativity per 90", f"{opps['thr90']['season']} / {opps['cre90']['season']}"],
                              ["Season", f"{int(p.apps)} appearances, {int(p.minutes)} minutes: {int(p.goals)} goals, {int(p.assists)} assists, {int(p.cards)} cards; xG {p.xg:.2f}, xA {p.xa:.2f}"]]],
                    ["FORM (last 5 appearances)", [[f"GW{x['w']} {'v' if x['h'] else '@'} {x['o']}", f"{x['m']} min · {x['goals']} G · {x['assists']} A · xG {x['xg']} · xA {x['xa']}" + (f" · {x['shots']} shots, {x['sot']} on target" if x.get("shots") is not None else "") + (f" · {x['tackles']} tackles" if x.get("tackles") else "") + (f" · {x['saves']} saves" if x.get("saves") else "") + (" · carded" if x["card"] else "")] for x in lg[-5:][::-1]] or [["-", "no appearances yet"]]],
                    ["NEWS (Fantasy Premier League)", [["Status", status or "available"], ["News", e.get("news") or "none"]]],
                    ["HOW THE CHANCE IS BUILT", [["Goals", "team expected goals x his share x minutes / 90, Poisson; calibrated on earlier gameweeks"],
                                                 ["Shots", "his team's expected shots (on target) x his share x minutes / 90; settings from La Liga, tested untouched on Premier League games"],
                                                 ["The number shown", "half the books' chance, half our model, wherever a book posts the line (soccer has no graded record yet, so neither leads); our model alone otherwise"],
                                                 ["Cards", "his booking rate per 90 x the match's expected cards for his team (opponent and referee)"],
                                                 ["Voids", "books void the bet if he doesn't play, so the chance is for when he plays"]]]])
    other, fx_by_id, dvp_more = [], {}, {}
    fdx = SD.fixtures()
    for div in ("SP1", "I1", "D1", "F1"):
        F = fdx[(fdx.Div == div) & (fdx.date >= pd.Timestamp(now.tz_convert(ET).date())) & (fdx.date <= pd.Timestamp((now + pd.Timedelta(days=days)).tz_convert(ET).date()))]
        if F.empty:
            continue
        try:
            L = SD.load(div)
            pr_, plg_ = team_profile(L, season_start)
            fo_ = team_form(L, season_start)
            for n_, v_ in pr_.items():
                dvp_more[code_of(n_)] = ({"ALL": v_}, {"ALL": plg_})
        except Exception as e:
            log(f"{LEAGUES[div]}: results failed ({type(e).__name__}: {str(e)[:100]})")
            continue
        for fxr in F.itertuples():
            fxr = pd.Series(fxr._asdict())
            try:
                mk = match_markets(fxr)
            except Exception as e:
                log(f"{LEAGUES[div]} {fxr.home} v {fxr.away}: {type(e).__name__}: {str(e)[:100]}")
                continue
            hc, ac = code_of(fxr.home), code_of(fxr.away)
            t_ = str(fxr.get("Time") or "")
            try:
                ko = pd.Timestamp(f"{pd.Timestamp(fxr.date).date()} {t_ or '15:00'}").tz_localize("Europe/London").tz_convert(ET)
            except Exception:
                ko = pd.Timestamp(fxr.date).tz_localize(ET)
            if ko.tz_convert("UTC") < now:
                continue
            other.append(dict(id=f"{div}-{pd.Timestamp(fxr.date).date()}-{hc}-{ac}", gw=None, home=hc, away=ac, home_name=nice(fxr.home), away_name=nice(fxr.away),
                              start=ko.tz_convert("UTC").isoformat().replace("+00:00", "Z"), tip=ko.strftime("%-I:%M %p"), when=ko.strftime("%a %-I:%M %p"),
                              spread_home=None, total=2.5, implied={hc: mk["lh"], ac: mk["la"]}, markets=mk["markets"], mode=mk["mode"], ref=mk["ref"],
                              injuries={hc: [], ac: []}, defense={}, impact=[], books=None, profile={hc: pr_.get(fxr.home, {}), ac: pr_.get(fxr.away, {})},
                              form={hc: fo_.get(fxr.home, {}), ac: fo_.get(fxr.away, {})}, league=LEAGUES[div], div=div))
            fx_by_id[other[-1]["id"]] = fxr
        log(f"{LEAGUES[div]}: {sum(1 for g in other if g['div'] == div)} matches")
    games += sorted(other, key=lambda g: g["start"])
    try:
        lp, lpl, lc = laliga_players([g for g in other if g["div"] == "SP1"], fx_by_id, log)
        props += lp; players.update(lpl); cards.update(lc)
    except Exception as e:
        log(f"La Liga players failed: {type(e).__name__}: {str(e)[:160]}")
    for r in props:                                  # expected count and median from his distribution for that stat
        d_ = (players.get(r["pid"]) or {}).get("dist", {}).get(r["stat"])
        if d_:
            tot = float(sum(d_)) or 1.0
            r["mean"] = _r(sum(i * v for i, v in enumerate(d_)) / tot, 2)
            cum, med = 0.0, 0
            for i, v in enumerate(d_):
                cum += v / tot
                if cum >= 0.5:
                    med = i
                    break
            r["median"] = float(med)
    for g in games:
        g["lines"] = sum(1 for r in props if r["game_id"] == g["id"])
    fd2short = {(SD.match_team(t["name"], names_fd) or t["name"]): t["short_name"] for t in b["teams"]}
    dvp = dict(teams={fd2short.get(n, n): dict(allow.get(n) or {}, ALL=v) for n, v in prof.items()}, league=dict(allow_lg, ALL=prof_lg), n=len(prof), lgOf={})
    for c_, (v_, lg_) in dvp_more.items():          # La Liga, Serie A, Bundesliga, Ligue 1: ranks within their own league
        if c_ not in dvp["teams"]:
            dvp["teams"][c_] = v_
            dvp["lgOf"][c_] = lg_
    built_et = dt.datetime.now(ET).strftime("%a %b %-d, %-I:%M %p ET")
    nb = dict(date=str(dt.datetime.now(ET).date()), season="2026-27", week=gws[0], injury_report=dict(time=f"Fantasy Premier League news, {built_et}"),
              games=games, props=props, calib={}, teams={}, defense=dict(teams={}, league={}, games={}, metrics=[]), dvp=dvp, corr={}, skipped=[],
              lines_built=built_et)
    nb["colors"] = COLORS
    nb["table"] = table
    from .common import load_cal
    nb["padded"] = sorted({s_ for _, s_ in C["ks"]} - {k[1] for k in C["books"]})
    nb["links"] = {k: v for k, v in (load_cal("soccer_links") or {}).items() if k in ("same", "team", "opp")}
    nb["books_at"] = None if not C["books_at"] else pd.Timestamp(C["books_at"]).tz_convert(ET).strftime("%a %b %-d, %-I:%M %p ET")
    nb["epl_tests"] = {k: dict(n=v["n"], b=_r(v["brier"], 4), pos=_r(v["brier_flat_pos"], 4), own=_r(v["brier_own_rate"], 4), ok=v["beats_baseline"], said=_r(v["said"], 3), hit=_r(v["rate"], 3))
                       for k, v in SE.cal.items() if isinstance(v, dict) and "brier" in v}
    n_rep = PRO.reporter_notes("soccer", games)
    if n_rep:
        log(f"reporter notes on {n_rep} matches")
    try:                                  # the Results view (close lines only; soccer graded from FPL and the La Liga box scores)
        from .grade import results_all
        rec = dict(results=results_all(log))
    except Exception as e:
        rec = dict(results=dict(error=f"{type(e).__name__}: {str(e)[:160]}"))
    try:
        save_scan(games, props, log)
    except Exception as e:
        log(f"saving the soccer lines failed: {type(e).__name__}: {e}")
    data = dict(sport="soccer", built=dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"), built_et=built_et, board=nb, changes=None,
                record=rec, lab=[x for x in (PRO.lab() or []) if str(x.get("sport", "")).lower() == "soccer"], news=[], credits_left=None)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for name, obj in (("data.json", data), ("players.json", dict(nba=players, calib={})), ("cards.json", dict(nba=cards, nfl={}))):
        (OUT_DIR / name).write_text(json.dumps(obj, separators=(",", ":"), default=str))
    log(f"wrote {len(games)} matches, {len(props)} player lines, {len(players)} players in {time.time() - t0:.0f}s")
    return data


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--days", type=float, default=4.0, help="matches kicking off within this many days")
    a = ap.parse_args(argv)
    build(a.days)


if __name__ == "__main__":
    main()
