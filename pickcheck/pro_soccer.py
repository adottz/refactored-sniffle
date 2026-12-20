"""Pickcheck Soccer: the data behind the soccer app (app/soccer/), Premier League matches in the next few days.

    python -m pickcheck.pro_soccer            # free: Fantasy Premier League player data, football-data fixtures and prices
    python -m pickcheck.pro_soccer --days 8   # how far ahead to look (default 4)

Writes app/soccer/data.json (matches with every match market, player props), players.json (each player's chances as
distributions, appearances, role) and cards.json (write-up data per player market). Player chances are the
pickcheck.soccer.players model (walk-forward fit on this season's gameweeks); match markets are the goals model fit
to the market's prices where football-data has them (the backtested blend), the team-data model alone otherwise.
No Odds API credits: player props show the model only. Chances only, no price talk.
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
        rows.append(dict(team=r.home, date=r.date, goals=r.FTAG, sot=getattr(r, "AST", np.nan), corners=getattr(r, "AC", np.nan), card=getattr(r, "AY", np.nan) + getattr(r, "AR", 0)))
        rows.append(dict(team=r.away, date=r.date, goals=r.FTHG, sot=getattr(r, "HST", np.nan), corners=getattr(r, "HC", np.nan), card=getattr(r, "HY", np.nan) + getattr(r, "HR", 0)))
    T = pd.DataFrame(rows)
    out, league = {}, {}
    for st in ("goals", "sot", "corners", "card"):
        seas = T.groupby("team")[st].mean()
        l5 = T.sort_values("date").groupby("team").tail(5).groupby("team")[st].mean()
        rs = {t: i + 1 for i, t in enumerate(seas.sort_values(ascending=False).index)}
        r5 = {t: i + 1 for i, t in enumerate(l5.sort_values(ascending=False).index)}
        league[st] = [_r(seas.mean(), 2), _r(l5.mean(), 2)]
        for t in seas.index:
            out.setdefault(t, {})[st] = [_r(seas[t], 2), rs.get(t), _r(l5.get(t), 2), r5.get(t)]
    return out, league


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
    el = {e["id"]: e for e in b["elements"]}
    games, props, players, cards = [], [], {}, {}
    for f in up.sort_values("ko").itertuples():
        th, ta = teams[f.team_h], teams[f.team_a]
        hn = SD.match_team(th["name"], names_fd) or th["name"]
        an = SD.match_team(ta["name"], names_fd) or ta["name"]
        kick = f.ko.tz_convert(ET)
        row = fd[(fd.home == hn) & (fd.away == an)]
        if len(row):
            fxr = row.iloc[0]
        else:                                   # not priced yet: the team-data model alone
            fxr = pd.Series(dict(Div="E0", home=hn, away=an, date=pd.Timestamp(kick.date()), Referee=np.nan))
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
                L.append(dict(player=f"{e['first_name']} {e['second_name']}", status=stt, reason=e.get("news") or "", gl=False, pos=SPL.POS.get(e["element_type"], "")))
            L.sort(key=lambda z: (not z["status"].startswith("Out"), not z["status"].startswith("Susp"), z["player"]))
            inj[tm["short_name"]] = L
        games.append(dict(id=gid, gw=int(f.event), home=th["short_name"], away=ta["short_name"], home_name=th["name"], away_name=ta["name"],
                          start=f.ko.isoformat().replace("+00:00", "Z"), tip=kick.strftime("%-I:%M %p"), when=kick.strftime("%a %-I:%M %p"),
                          spread_home=None, total=2.5, implied={th["short_name"]: mk["lh"], ta["short_name"]: mk["la"]}, markets=mk["markets"],
                          mode=mk["mode"], ref=mk["ref"], injuries=inj, defense={}, impact=[], books=None,
                          profile={t["short_name"]: prof.get(n_, {}) for t, n_ in ((th, hn), (ta, an))}))
        # players in this match
        X = S[(S.team.isin([th["name"], ta["name"]])) & (S.ko == f.ko)]
        for p in X.itertuples():
            e = el.get(p.id, {})
            st = e.get("status", "a")
            cp = e.get("chance_of_playing_next_round")
            if st in ("i", "s", "u", "n") or cp == 0:
                continue
            if (p.p_start < 0.3 and p.exp_min < 30) or p.pos == "GK":
                continue
            ts, os_ = short.get(p.team, p.team), short.get(p.opp, p.opp)
            pid = str(p.id)
            status = None if st == "a" else (f"Doubtful ({cp}%)" if st == "d" and cp is not None else STATUS.get(st, st))
            lg = [dict(w=int(x[0]), s="2026-27", o=short.get(x[1], x[1]), h=int(x[2]), m=int(x[3]), goals=int(x[4]), assists=int(x[5]),
                       ga=int(x[4]) + int(x[5]), card=int(x[6]), xg=_r(x[7], 2), xa=_r(x[8], 2)) for x in (p.log or []) if int(x[3]) > 0]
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
            dist = dict(goals=pmf_goals(p.p_goal, p.p_goal2), assists=pmf_one(p.p_assist), ga=pmf_one(p.p_goal_or_assist), card=_scale([1 - p.p_card, p.p_card]))
            proj = (f"start chance {p.p_start:.0%}, {p.exp_min:.0f} expected minutes; {p.share_g:.0%} of {th['name'] if ts == th['short_name'] else ta['name']}'s xG "
                    f"while he's on the pitch and {p.share_a:.0%} of its xA; team expected goals {p.team_xg:.2f}" + ("" if p.priced else " (no prices yet: team-data model)"))
            notes = [x for x in (p.ref if isinstance(p.ref, str) else None, (e.get("news") or None)) if x]
            players[pid] = dict(pid=pid, name=p.name, team=ts, opp=os_, pos=p.pos, home=bool(p.home), starter=bool(p.p_start >= 0.7), status=status,
                                status_reason=e.get("news") or "", min_proj=_r(p.exp_min, 1), min_sd=None, vol_label="minutes", vol_stat="m", proj=proj,
                                p_start=_r(p.p_start, 3), team_xg=_r(p.team_xg, 2), notes=notes,
                                season=dict(g=int(p.apps), goals=int(p.goals), assists=int(p.assists), cards=int(p.cards), m=_r(p.minutes / max(int(p.apps), 1), 1), min_total=int(p.minutes), xg=_r(p.xg, 2), xa=_r(p.xa, 2)),
                                last=lg[-15:], log=lg, opps=opps, dist=dist, calib={})
            base = dict(game=f"{ta['name']} @ {th['name']}", start=games[-1]["start"], books=0, market=None, gap=0.0, name=p.name, player=p.name, pid=pid,
                        team=ts, opp=os_, pos=p.pos, home=bool(p.home), starter=bool(p.p_start >= 0.7), status=status, min_proj=_r(p.exp_min, 1),
                        vol_label="minutes", game_id=gid)
            mk_rows = [("goals", 0.5, p.p_goal, "goals"), ("assists", 0.5, p.p_assist, "assists"), ("ga", 0.5, p.p_goal_or_assist, "ga"), ("card", 0.5, p.p_card, "card")]
            if p.p_goal >= 0.2:
                mk_rows.insert(1, ("goals", 1.5, p.p_goal2, "goals"))
            for stat, line, pr, key in mk_rows:
                if pr < 0.04:            # a defender's 1% to score is noise on the board; his lab still has it
                    continue
                vals = [x[key] for x in lg]
                lam = -math.log(max(1e-6, 1 - min(pr, 0.999)))
                props.append(dict(base, stat=stat, line=line, model=_r(pr, 4), blend=_r(pr, 4), chance=_r(pr, 4), verdict="YES" if pr >= 0.6 else "NO",
                                  mean=_r(lam, 2), median=1.0 if pr >= 0.5 else 0.0, p10=0.0, p90=None,
                                  season_n=len(vals), season_hits=int(sum(1 for v in vals if v > line)), season_avg=_r(np.mean(vals), 2) if vals else None))
            if True:   # one write-up card per player (the same for each of his markets): key "name|all"
                cards[f"{p.name}|all"] = dict(sections=[
                    ["MATCH", [["Opponent", f"{'v' if p.home else '@'} {p.opp}, {kick.strftime('%a %b %-d %-I:%M %p')} ET (gameweek {int(f.event)})"],
                               ["His team's expected goals", f"{p.team_xg:.2f}" + (" (from the match prices)" if p.priced else " (team-data model; no prices yet)")]]
                     + ([["Referee", p.ref]] if isinstance(p.ref, str) and p.ref else [])],
                    ["ROLE", [["Start chance", f"{p.p_start:.0%}"], ["Expected minutes", f"{p.exp_min:.0f} (as a starter {p.m_start:.0f}, off the bench {p.m_sub:.0f})"],
                              ["Share of team xG while on the pitch", f"{p.share_g:.1%}"], ["Share of team xA", f"{p.share_a:.1%}"],
                              ["Season", f"{int(p.apps)} appearances, {int(p.minutes)} minutes: {int(p.goals)} goals, {int(p.assists)} assists, {int(p.cards)} cards; xG {p.xg:.2f}, xA {p.xa:.2f}"]]],
                    ["FORM (last 5 appearances)", [[f"GW{x['w']} {'v' if x['h'] else '@'} {x['o']}", f"{x['m']} min · {x['goals']} G · {x['assists']} A · xG {x['xg']} · xA {x['xa']}" + (" · carded" if x["card"] else "")] for x in lg[-5:][::-1]] or [["-", "no appearances yet"]]],
                    ["NEWS (Fantasy Premier League)", [["Status", status or "available"], ["News", e.get("news") or "none"]]],
                    ["HOW THE CHANCE IS BUILT", [["Goals", "team expected goals x his share x minutes / 90, Poisson; calibrated on earlier gameweeks"],
                                                 ["Cards", "his booking rate per 90 x the match's expected cards for his team (opponent and referee)"],
                                                 ["Voids", "books void the bet if he doesn't play, so the chance is for when he plays"]]]])
    for g in games:
        g["lines"] = sum(1 for r in props if r["game_id"] == g["id"])
    fd2short = {(SD.match_team(t["name"], names_fd) or t["name"]): t["short_name"] for t in b["teams"]}
    dvp = dict(teams={fd2short.get(n, n): {"ALL": v} for n, v in prof.items()}, league={"ALL": prof_lg}, n=len(prof))
    built_et = dt.datetime.now(ET).strftime("%a %b %-d, %-I:%M %p ET")
    nb = dict(date=str(dt.datetime.now(ET).date()), season="2026-27", week=gws[0], injury_report=dict(time=f"Fantasy Premier League news, {built_et}"),
              games=games, props=props, calib={}, teams={}, defense=dict(teams={}, league={}, games={}, metrics=[]), dvp=dvp, corr={}, skipped=[],
              lines_built=built_et)
    data = dict(sport="soccer", built=dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"), built_et=built_et, board=nb, changes=None,
                record={}, lab=[x for x in (PRO.lab() or []) if str(x.get("sport", "")).lower() == "soccer"], news=[], credits_left=None)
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
