"""Pickcheck Pro: the one JSON behind the Pro app (app/pro/data.json) - tonight's NBA slate and the NFL weekend.

    python -m pickcheck.pro                  # NBA: spreads/totals for every game (2 credits) + points, rebounds and assists
                                             #      lines (1 credit per stat per game), the model at every line, write-up
                                             #      cards, who gains from tonight's injuries, the defense board;
                                             # NFL: this week's games, implied totals, weather, starters, injuries (free);
                                             # the real-line record, Claude's record and the research lab
    python -m pickcheck.pro --stats pts      # fewer credits
    python -m pickcheck.pro --cards 0        # no write-up cards (fast); --cards 30 builds them for the first 30 lines
    python -m pickcheck.pro --max-credits 0  # no new pulls: only what is cached (lines are cached 20 minutes)
    python -m pickcheck.pro --rerun          # same lines, the model re-run on the newest injury report (free); --reuse-lines keeps the model too

Chances and counts only (owner's rule: no EV, no value or price talk). Every number carries its sample.
"""
from __future__ import annotations

import argparse
import glob
import json
import statistics
import sys
import time
import datetime as dt
from zoneinfo import ZoneInfo

import numpy as np
import pandas as pd

from . import odds as O
from . import teams as T
from .common import OVERRIDES, ROOT, today_et

ET = ZoneInfo("America/New_York")
OUT = ROOT / "app" / "pro" / "data.json"
NBA_STATS = ["pts", "reb", "ast"]
COMBO = {"pra": ["pts", "reb", "ast"], "pr": ["pts", "reb"], "pa": ["pts", "ast"], "ra": ["reb", "ast"]}


def _r(x, n=1):
    try:
        x = float(x)
    except (TypeError, ValueError):
        return None
    return round(x, n) if np.isfinite(x) else None


def _et(iso):
    return pd.Timestamp(iso).tz_convert(ET)


def _first_last(n):
    if n and "," in n:
        last, first = n.split(",", 1)
        return f"{first.strip()} {last.strip()}"
    return n


# ================================================================ NBA
def nba_game_lines(pull=True):
    """{event id: dict(home, away, spread_home, total, books)}: one featured-markets call for every game (2 credits, cached)."""
    url = f"{O.API}/sports/{O.SPORT['nba']}/odds"
    params = {"regions": "us", "markets": "spreads,totals", "oddsFormat": "american"}
    if not pull and not O.is_cached(url, params):
        return {}, None
    d, left, _ = O._get(url, params)
    out = {}
    for ev in d or []:
        sp, tot = [], []
        for b in ev.get("bookmakers", []):
            if b.get("title") in O.EXCHANGES:
                continue
            for m in b.get("markets", []):
                for o in m.get("outcomes", []):
                    if o.get("point") is None:
                        continue
                    if m["key"] == "spreads" and o["name"] == ev["home_team"]:
                        sp.append(float(o["point"]))
                    elif m["key"] == "totals" and o["name"].lower() == "over":
                        tot.append(float(o["point"]))
        out[ev["id"]] = dict(home=ev["home_team"], away=ev["away_team"], start=ev["commence_time"],
                             spread_home=statistics.median(sp) if sp else None, total=statistics.median(tot) if tot else None,
                             books=max(len(sp), len(tot)))
    return out, left


def nba_injuries(date):
    """Official report rows for one date by team abbreviation, and the report's name (e.g. Injury-Report_2026-12-18_03_30AM)."""
    from .nba import data as D
    from .nba.check import _full_names
    url, rows = D.latest_injury_report()
    names = {D.norm(full): ab for ab, full in _full_names().items()}
    mdY = date.strftime("%m/%d/%Y")
    out = {}
    for r in rows:
        if r.get("game_date") != mdY:
            continue
        ab = names.get(D.norm(r.get("team")), r.get("team"))
        if r.get("status") == "NOT YET SUBMITTED":
            out.setdefault(ab, []).append(dict(player=None, status="NOT YET SUBMITTED", reason="", gl=False))
            continue
        rs = r.get("reason") or ""
        out.setdefault(ab, []).append(dict(player=_first_last(r["player"]), status=r["status"],
                                           reason=rs.replace("Injury/Illness - ", ""), gl=rs.startswith("G League")))
    return out, (url.rsplit("/", 1)[-1].replace(".pdf", "") if url else None)


def _report_time(src):
    """'Injury-Report_2026-12-18_03_30AM' -> 'Dec 18, 3:30 AM ET'."""
    try:
        _, d, t = src.split("_", 2)
        x = dt.datetime.strptime(f"{d} {t}", "%Y-%m-%d %I_%M%p")
        return x.strftime("%b %-d, %-I:%M %p ET")
    except Exception:
        return src


NBA_DEF = [("points allowed per game", "Points allowed", "pts"), ("defensive rating (points allowed per 100 possessions)", "Def rating", "pts"),
           ("pace (possessions per game)", "Pace", "all"), ("FG% allowed", "FG% allowed", "pts"), ("3P% allowed", "3P% allowed", "fg3"),
           ("threes attempted against per game", "3PA against", "fg3"), ("paint points allowed per game", "Paint points allowed", "pts"),
           ("transition points allowed per game (play-by-play)", "Transition points allowed", "pts"),
           ("assists allowed per game", "Assists allowed", "ast"), ("offensive rebounds allowed per game", "Off. rebounds allowed", "reb"),
           ("missed shots per game (rebound chances)", "Their own missed shots", "reb"), ("turnovers forced per game", "Turnovers forced", "all")]


def nba_defense(date, season):
    """{team: {label: dict(v, r, v10, r10)}}: season and last-10 values with ranks (1 = allows the most / highest)."""
    from .nba import insights as IN
    g = IN.team_games(season)
    g = g[g.date < pd.Timestamp(date)]
    S, L = {}, {}
    for t, x in g.groupby("team"):
        m = IN._team_metrics(x); m.update(IN._opp_own(x)); S[t] = m
        y = x.sort_values("date").tail(10)
        m2 = IN._team_metrics(y); m2.update(IN._opp_own(y)); L[t] = m2

    def ranks(src, key):
        vals = {t: v.get(key) for t, v in src.items() if v.get(key) is not None and np.isfinite(v.get(key))}
        order = sorted(vals, key=lambda t: -vals[t])
        return {t: i + 1 for i, t in enumerate(order)}, (float(np.mean(list(vals.values()))) if vals else None)
    out, league = {}, {}
    for key, lab, _ in NBA_DEF:
        rs, lg = ranks(S, key); r10, lg10 = ranks(L, key)
        league[lab] = dict(v=_r(lg, 3), v10=_r(lg10, 3))
        for t in S:
            out.setdefault(t, {})[lab] = dict(v=_r(S[t].get(key), 3), r=rs.get(t), v10=_r(L[t].get(key), 3), r10=r10.get(t))
    games = {t: int(len(x)) for t, x in g.groupby("team")}
    return out, league, games


def nba_dvp(box, season, date):
    """What each defense allows to guards, forwards and centers a game (season and last 10), ranks of 30 (1 = the most)."""
    b = box[(box.season == season) & box.played & (box.date < pd.Timestamp(date))]
    b = b.assign(pra=b.pts + b.reb + b.ast)
    stats = ["pts", "reb", "ast", "fg3", "pra"]
    out, league = {}, {}
    for pos in ("G", "F", "C"):
        x = b[b.pos == pos].groupby(["game_id", "opp", "date"])[stats].sum().reset_index()
        if x.empty:
            continue
        for st in stats:
            seas = x.groupby("opp")[st].mean()
            l10 = x.sort_values("date").groupby("opp").tail(10).groupby("opp")[st].mean()
            rs = {t: i + 1 for i, t in enumerate(seas.sort_values(ascending=False).index)}
            r10 = {t: i + 1 for i, t in enumerate(l10.sort_values(ascending=False).index)}
            league.setdefault(pos, {})[st] = [_r(seas.mean(), 2), _r(l10.mean(), 2)]
            for t in seas.index:
                out.setdefault(t, {}).setdefault(pos, {})[st] = [_r(seas[t], 2), rs.get(t), _r(l10.get(t), 2), r10.get(t)]
    return dict(teams=out, league=league, n=len(out))


def nba_impact(box, season, team, outs):
    """For each Out/Doubtful player who is a regular (18+ min, 3+ games): his teammates this season with him vs without him."""
    from .nba import data as D
    d = box[(box.season == season) & (box.team == team)]
    res = []
    for nm in outs:
        cand = d[d.athlete_display_name.map(D.norm) == D.norm(nm)]
        if cand.empty:
            continue
        pid = cand.pid.iloc[0]
        mine = d[(d.pid == pid) & d.played]
        if len(mine) < 3 or mine["min"].mean() < 18:
            continue
        played = set(mine.game_id)
        first = mine.date.min()
        team_games = set(d[d.date >= first].game_id)
        without = team_games - played
        item = dict(out=nm, min=_r(mine["min"].mean()), pts=_r(mine.pts.mean()), reb=_r(mine.reb.mean()), ast=_r(mine.ast.mean()),
                    n_with=len(played), n_without=len(without), gainers=[])
        if len(without) < 2:
            item["note"] = f"he has missed only {len(without)} of the team's games since his first one this season: no sample"
            res.append(item)
            continue
        rows = []
        for q, x in d[(d.date >= first) & d.played].groupby("pid"):
            if q == pid:
                continue
            w, wo = x[x.game_id.isin(played)], x[x.game_id.isin(without)]
            if len(w) < 3 or len(wo) < 2 or x["min"].mean() < 10:
                continue
            f = lambda z, c: _r(z[c].mean())
            rows.append(dict(player=x.athlete_display_name.iloc[-1], n_with=len(w), n_without=len(wo),
                             **{k: [f(w, k), f(wo, k)] for k in ("min", "pts", "reb", "ast", "fg3")}))
        rows.sort(key=lambda r: -((r["min"][1] - r["min"][0]) + (r["pts"][1] - r["pts"][0])))
        item["gainers"] = rows[:6]
        res.append(item)
    return res


DIST_STATS = ["pts", "reb", "ast", "fg3", "stl", "blk", "tov", "pra", "pr", "pa", "ra"]
BOX = ["pts", "reb", "ast", "fg3", "stl", "blk", "tov"]


def _pmf(a):
    """Simulated counts -> probabilities per 10,000 for 0, 1, 2, ... (tail past 99.95% dropped)."""
    a = np.asarray(a).astype(int)
    c = np.bincount(np.clip(a, 0, None))
    p = c / max(c.sum(), 1)
    hi = int(np.searchsorted(np.cumsum(p), 0.9995)) + 1
    return [int(round(x * 10000)) for x in p[:hi + 1]]


_USG = {}


def _usage(E):
    """Usage rate per player-game (pickcheck.nba.insights.usage_table), computed once per build."""
    k = id(E.d)
    if k not in _USG:
        from .nba import insights as INS
        _USG.clear()
        _USG[k] = INS.usage_table(E.d).set_index(["pid", "game_id"]).usg
    return _USG[k]


def _gi(v):
    try:
        return int(v) if v is not None and np.isfinite(float(v)) else None
    except (TypeError, ValueError):
        return None


def _player_entry(cap, season):
    E = cap["E"]
    P = E.d[(E.d.pid == cap["pid"]) & E.d.played].sort_values("date")
    cur = P[P.season == season]
    try:
        U = _usage(E)
    except Exception:
        U = None

    def grow(x):          # one game for the hit-rate grid and the usage charts
        e = dict(d=str(pd.Timestamp(x.date).date()), o=x.opp, h=_gi(x.home), s=str(x.season), m=_r(getattr(x, "min")),
                 **{k: int(getattr(x, k)) for k in BOX})
        e.update(fga=_gi(x.field_goals_attempted), fg3a=_gi(x.three_point_field_goals_attempted), fta=_gi(x.free_throws_attempted),
                 oreb=_gi(x.offensive_rebounds))
        if U is not None:
            try:
                e["usg"] = _r(U.loc[(x.pid, x.game_id)], 3)
            except (KeyError, TypeError):
                pass
        return e
    try:
        gl = [grow(x) for x in P[(P.season != season) & (P.opp == cap["opp"])].tail(6).itertuples()] + [grow(x) for x in cur.itertuples()]
    except Exception:
        gl = []
    cg = [e for e in gl if e["s"] == str(season)]

    def avg(k, rows):
        v = [r.get(k) for r in rows if r.get(k) is not None]
        return _r(float(np.mean(v)), 3) if v else None
    opps = {k: dict(season=avg(k, cg), last5=avg(k, cg[-5:])) for k in ("m", "usg", "fga", "fg3a", "fta")}
    st = cap.get("status") or (None, "")
    last = [dict(d=str(pd.Timestamp(x.date).date()), o=x.opp, m=_r(getattr(x, "min")), **{k: int(getattr(x, k)) for k in BOX})
            for x in P.tail(15).itertuples()]
    return dict(pid=int(cap["pid"]), name=cap["name"], team=cap["team"], opp=cap["opp"], pos=cap["pos"], home=bool(cap.get("home")),
                starter=bool(cap.get("starter")), status=st[0], status_reason=st[1] if len(st) > 1 else "",
                min_proj=_r(np.mean(cap["mins"])), min_sd=_r(cap["K2"]["min_sd"]), notes=list(cap.get("notes") or []),
                season=dict(g=int(len(cur)), **{k: _r(cur[k].mean()) for k in ["min"] + BOX}) if len(cur) else dict(g=0),
                last=last, log=gl, opps=opps, dist={k: _pmf(cap["sims"][k]) for k in DIST_STATS if k in cap["sims"]})


def nba_teams(E, season, date, games):
    """Team pages for tonight's teams: record, form, ratings (ranked among 30), and the rotation with minutes trends."""
    from .nba import insights as IN
    from .nba import data as D
    g = IN.team_games(season)
    g = g[g.date < pd.Timestamp(date)]
    rt = {}
    for t, x in g.groupby("team"):
        poss = x.poss.sum()
        if poss > 0:
            rt[t] = dict(ortg=x.pts.sum() / poss * 100, drtg=x.opp_pts.sum() / poss * 100)
            rt[t]["net"] = rt[t]["ortg"] - rt[t]["drtg"]
    def ranks(key, high_first):
        order = sorted(rt, key=lambda t: rt[t][key], reverse=high_first)
        return {t: i + 1 for i, t in enumerate(order)}
    r_o, r_d, r_n = ranks("ortg", True), ranks("drtg", False), ranks("net", True)
    out = {}
    for gm in games:
        for t, opp in ((gm["home"], gm["away"]), (gm["away"], gm["home"])):
            x = g[g.team == t].sort_values("date")
            if x.empty:
                continue
            win = x.pts > x.opp_pts
            l10 = x.tail(10)
            inj = {D.norm(i["player"]): i for i in gm["injuries"].get(t, []) if i.get("player")}
            gids = [str(v) for v in x.game_id]
            b = E.d[(E.d.season == season) & (E.d.team == t)]
            rot = []
            for q, y in b.groupby("pid"):
                if q not in E.last.index or E.last.loc[q].team != t:
                    continue                                   # traded away since
                yp = y[y.played]
                if len(yp) < 3 or yp["min"].mean() < 8:
                    continue
                by_g = {str(gid): (float(m) if pl else 0.0) for gid, m, pl in zip(y.game_id, y["min"], y.played)}
                m5 = [by_g.get(gid, 0.0) for gid in gids[-5:]]
                nm = yp.athlete_display_name.iloc[-1]
                i = inj.get(D.norm(nm))
                rot.append(dict(pid=int(q), name=nm, pos=yp.pos.iloc[-1], g=int(len(yp)), min=_r(yp["min"].mean()), min5=_r(np.mean(m5)),
                                **{k: _r(yp[k].mean()) for k in ("pts", "reb", "ast", "fg3")},
                                status=(i or {}).get("status"), reason=(i or {}).get("reason")))
            rot.sort(key=lambda r: -(r["min"] or 0))
            out[t] = dict(team=t, name=gm["home_name"] if t == gm["home"] else gm["away_name"], opp=opp, game_id=gm["id"], home=t == gm["home"],
                          w=int(win.sum()), l=int(len(x) - win.sum()), w10=int((l10.pts > l10.opp_pts).sum()), n10=int(len(l10)),
                          margin=_r((x.pts - x.opp_pts).mean()), margin10=_r((l10.pts - l10.opp_pts).mean()),
                          ortg=_r(rt.get(t, {}).get("ortg")), drtg=_r(rt.get(t, {}).get("drtg")), net=_r(rt.get(t, {}).get("net")),
                          r_ortg=r_o.get(t), r_drtg=r_d.get(t), r_net=r_n.get(t),
                          recent=[dict(d=str(pd.Timestamp(r.date).date()), o=r.opp, pts=int(r.pts), opp_pts=int(r.opp_pts)) for r in x.tail(5).itertuples()],
                          rotation=rot[:12])
    return out


def jerseys(players, box, col="athlete_jersey"):
    """Each player's current jersey number, for the app's art."""
    x = box[box[col].notna()].drop_duplicates("pid", keep="last").set_index("pid")[col]
    for pid, p in players.items():
        try:
            p["no"] = str(int(float(x.loc[int(pid)])))
        except (KeyError, TypeError, ValueError):
            p["no"] = None


def both_ways(props, games, teams, spreads, log=print, cap=60):
    """A teammate listed Questionable: the model assumes he plays, so run it again without him and keep both answers.
    r["q"] = [dict(name, p, pin, move, mean)]: the over's real chance if he sits and if he plays, the model's own change (log-odds)
    and the projection if he sits. A book treats him as a coin flip, so its number moves half that change either way
    (pickcheck.latenews). Strongest leans first, `cap` lines."""
    from . import lean as LN
    from .common import OVERRIDES, norm_name
    from .latenews import PLAYS, lg, sg
    from .nba import props as PR
    from .pricing import W_MODEL
    who = {}
    for g in games.values():
        for t in (g["home"], g["away"]):
            rot = {norm_name(x["name"]): x["min"] or 0 for x in (teams.get(t) or {}).get("rotation", [])}
            q = [(x["player"], rot.get(norm_name(x["player"]), 0)) for x in g["injuries"].get(t, [])
                 if x.get("player") and x["status"] == "Questionable" and not x.get("gl")]
            who[(g["id"], t)] = [n for n, m in sorted(q, key=lambda z: -z[1]) if m >= 15][:2]
    todo = []
    for r in props:
        r.pop("q", None)
        for n in who.get((r.get("game_id"), r.get("team")), []):
            if norm_name(n) != norm_name(r.get("name") or r["player"]):
                todo.append((r, n))
    todo.sort(key=lambda z: -abs(z[0]["blend"] - 0.5))
    t0, done, base = time.time(), 0, {}

    def run(r, extra):
        had, prev, outs = "spread" in OVERRIDES, OVERRIDES.get("spread"), OVERRIDES["out"]
        if r.get("game_id") in spreads:
            OVERRIDES["spread"] = spreads[r["game_id"]]
        OVERRIDES["out"] = set(outs) | extra
        PR.CAPTURE = {}
        try:
            with LN.off():
                v = PR.check_prop(r.get("name") or r["player"], r["stat"], "over", r["line"])
            return v.p_decided, (PR.CAPTURE or {}).get("sims", {}).get(r["stat"])
        except (Exception, SystemExit):
            return None, None
        finally:
            PR.CAPTURE = None
            OVERRIDES["out"] = outs
            if had:
                OVERRIDES["spread"] = prev
            else:
                OVERRIDES.pop("spread", None)
    for r, n in todo[:cap]:
        if id(r) not in base:                            # both runs here and now, so the gap is him and nothing else
            base[id(r)] = run(r, set())[0]
        p, sm = run(r, {norm_name(n)})
        if p is None or base[id(r)] is None:
            continue
        move = lg(p) - lg(base[id(r)])
        sit = PLAYS["Questionable"]                      # how much of the news the books' price hasn't got, if he sits
        r.setdefault("q", []).append(dict(name=n, p=_r(sg(lg(r["blend"]) + (W_MODEL + (1 - W_MODEL) * sit) * move), 3),
                                          pin=_r(sg(lg(r["blend"]) - (1 - W_MODEL) * (1 - sit) * move), 3), move=_r(move, 4),
                                          mean=_r(np.mean(sm)) if sm is not None else None))
        done += 1
    if todo:
        log(f"NBA: {done} lines re-run without a questionable teammate ({len(todo)} possible) in {time.time() - t0:.0f}s")
    return done


def restated(r, leans):
    """One board line with the model's shared lean taken out (pickcheck.lean), its verdict and chance to match."""
    from . import lean as LN
    from .common import MARKET_AT, MODEL_AT
    LN.restate(r, leans)
    p, k = r["model"], r["market"]
    r["chance"] = _r(p, 4)
    r["verdict"] = "YES" if p >= MODEL_AT and k >= MARKET_AT else "NO"        # the over's call; the app works out either side
    return r


def nba_board(stats, max_credits, n_cards, pull=True, log=print, reuse=None, rerun=False):
    from .nba import data as D
    from .nba import props as PR
    from .nba import insights as INS
    from . import latenews as LATE
    from . import lean as LN
    from .common import load_cal
    from .scan import scan
    date = today_et()
    season = D.season_label(date)
    if reuse:                       # lines from the last build (no credits): games keep their spreads/totals
        lines = {g["id"]: dict(home=g["home_name"], away=g["away_name"], start=g["start"], spread_home=g["spread_home"],
                               total=g["total"], books=g.get("books")) for g in reuse["games"]}
        left = reuse.get("credits_left")
    else:
        lines, left = nba_game_lines(pull and max_credits >= 2)
    log(f"NBA: {len(lines)} games with spreads/totals")
    inj, src = nba_injuries(date)
    pull, news = LATE.at_pull(reuse) if reuse else None, {}
    if rerun and not inj:                      # e.g. after midnight, when the newest report is about tomorrow
        raise SystemExit(f"the newest injury report ({_report_time(src) if src else 'none found'}) says nothing about {date}: nothing re-run, the board stays as it was")
    spreads = {}
    for eid, gl in lines.items():
        h, a = T.find("nba", gl["home"]), T.find("nba", gl["away"])
        if gl.get("spread_home") is not None and h and a:
            spreads[eid] = {h: gl["spread_home"], a: -gl["spread_home"]}
    props, E_ref, players = [], {}, {}

    def on_row(row, v, cap):
        r = dict(row, verdict=v.verdict, chance=_r(v.p_decided, 4))
        if cap:
            stat = row["stat"]
            sm = cap["sims"][stat]
            E = cap["E"]; E_ref["E"] = E
            pid = int(cap["pid"])
            if pid not in players:
                players[pid] = _player_entry(cap, season)
            P = E.d[(E.d.pid == cap["pid"]) & E.d.played & (E.d.season == season)]
            cur = (P[stat] if stat in P else sum(P[c] for c in COMBO[stat])).astype(float)
            st = cap.get("status") or (None, "")
            r.update(name=cap["name"], pid=pid, team=cap["team"], opp=cap["opp"], pos=cap["pos"], home=bool(cap.get("home")),
                     starter=bool(cap.get("starter")), status=st[0],
                     mean=_r(np.mean(sm)), median=_r(np.median(sm)), p10=_r(np.percentile(sm, 10)), p90=_r(np.percentile(sm, 90)),
                     min_proj=_r(np.mean(cap["mins"])),
                     season_n=int(len(cur)), season_hits=int((cur > row["line"]).sum()), season_avg=_r(cur.mean()) if len(cur) else None)
        props.append(r)
    if reuse and rerun:
        # the same lines, the model re-run on the newest injury report (no credits). News since the pull moves the books' side
        # too (pickcheck.latenews); games already under way keep the numbers they tipped off with
        from .common import OVERRIDES as OV, norm_name
        from .pricing import blend
        skipped, now, kept = [], _now(), set()
        news = LATE.changed(pull, LATE.statuses([dict(injuries=inj)]), reuse.get("teams") or {})
        log("NBA: since the lines were pulled: " + ("; ".join(f"{t} {LATE.words(x)}" for t, L in sorted(news.items()) for x in L) or "no rotation player's status changed"))
        for old in reuse["props"]:
            if LATE.started(old, now):
                props.append(dict(old))
                kept.add(id(props[-1]))
                if str(old.get("pid")) in (reuse.get("_players") or {}):
                    players[int(old["pid"])] = reuse["_players"][str(old["pid"])]
                continue
            row = {k: old[k] for k in ("game", "start", "player", "stat", "line", "books", "market")}
            row.update({k: old[k] for k in ("bk", "ladder") if old.get(k)})
            eid = old.get("game_id")
            had, prev = "spread" in OV, OV.get("spread")
            if eid in spreads:
                OV["spread"] = spreads[eid]
            PR.CAPTURE = {}
            try:
                with LN.off():
                    v = PR.check_prop(old.get("name") or old["player"], old["stat"], "over", old["line"])
                cap = dict(PR.CAPTURE) if PR.CAPTURE else None
            except (Exception, SystemExit) as e:
                skipped.append(f"{old['player']} {old['stat']}: {str(e)[:80]}")
                continue
            finally:
                PR.CAPTURE = None
                if had:
                    OV["spread"] = prev
                else:
                    OV.pop("spread", None)
            fails = [c.text for c in v.checks if c.level == "fail"]
            if fails:
                skipped.append(f"{old['player']} {old['stat']} {old['line']:g}: {fails[0][:90]}")
                continue
            me = norm_name(old.get("name") or old["player"])
            mates = [x for x in news.get(old.get("team"), []) if norm_name(x["n"]) != me]
            m0, k0 = old.get("m0", old.get("model_raw", old["model"])), old.get("k0", old["market"])
            q0 = old.get("q0") or {norm_name(x["name"]): x["move"] for x in old.get("q") or [] if x.get("move") is not None}
            mv = LATE.books_move(m0, v.p_decided, mates, q0)
            row.update(market=LATE.sg(LATE.lg(k0) + mv) if mv else k0, m0=m0, k0=k0, b0=old.get("b0", old["blend"]), **({"q0": q0} if q0 else {}))
            if mates:
                row["news"] = mates
            row.update(model=v.p_decided, blend=blend(v.p_decided, row["market"]), gap=v.p_decided - row["market"])
            on_row(row, v, cap)
        leans = LN.measure("nba", props)
        LN.save("nba", leans)
        res = dict(skipped=skipped, credits_left=left, file=reuse.get("scan_file"), lean=leans)
        log(f"NBA: re-ran the model at {len(props) - len(kept)} lines from the last build ({len(skipped)} now skipped, e.g. ruled out; {len(kept)} kept, already under way)")
    elif reuse:
        props = [dict(r) for r in reuse["props"]]
        players = {int(k): v for k, v in (reuse.get("_players") or {}).items()}
        res = dict(skipped=reuse.get("skipped", []), credits_left=left, file=reuse.get("scan_file"), lean=reuse.get("lean") or {})
        log(f"NBA: reusing {len(props)} lines from the last build ({reuse.get('scan_file')})")
    else:
        res = scan("nba", stats, hours=_hours_left_today(), max_credits=(max_credits - 2 if pull else 0), spreads=spreads, on_row=on_row)
        log(f"NBA: {len(props)} lines checked, {len(res['skipped'])} skipped, {res['credits_spent']} credits; saved {res['file']}")
    if not (reuse and not rerun):              # the shared tilt against the books, taken out of every line (pickcheck.lean)
        for r in props:
            if not (rerun and id(r) in kept):
                restated(r, res["lean"])
        if rerun:
            save_rerun([r for r in props if id(r) not in kept], res["lean"], now)
        log("NBA: lean taken out (log-odds on the over): " + ", ".join(f"{k} {v['lean']:+.2f} ({v['n']} lines + {v['n_hist']} recent)" for k, v in res["lean"].items()))
    # games
    games = {}
    for eid, gl in sorted(lines.items(), key=lambda kv: kv[1]["start"]):
        h, a = T.find("nba", gl["home"]), T.find("nba", gl["away"])
        if _et(gl["start"]).date() != date:
            continue
        sh, tot = gl.get("spread_home"), gl.get("total")
        games[eid] = dict(id=eid, home=h, away=a, home_name=gl["home"], away_name=gl["away"], start=gl["start"],
                          tip=_et(gl["start"]).strftime("%-I:%M %p"), spread_home=sh, total=tot, books=gl.get("books"),
                          implied={h: _r(tot / 2 - sh / 2), a: _r(tot / 2 + sh / 2)} if (sh is not None and tot is not None) else None,
                          injuries={h: inj.get(h, []), a: inj.get(a, [])})
    # defense board and pace
    dfn, league, gp = nba_defense(date, season)
    for gm in games.values():
        gm["defense"] = {t: dfn.get(t, {}) for t in (gm["home"], gm["away"])}
        pc = {t: (dfn.get(t, {}).get("Pace") or {}).get("v") for t in (gm["home"], gm["away"])}
        lgp = (league.get("Pace") or {}).get("v")
        if None not in pc.values() and lgp:
            gm["pace"] = dict(pc, expected=_r(sum(pc.values()) - lgp), league=_r(lgp))
    # injury impact (needs the engine's box; reuse the scan's)
    E = E_ref.get("E") or PR.Engine()
    for gm in games.values():
        gm["impact"] = []
        for t in (gm["away"], gm["home"]):
            outs = [x["player"] for x in gm["injuries"].get(t, []) if x["player"] and not x["gl"] and x["status"] in ("Out", "Doubtful")]
            for it in nba_impact(E.d, season, t, outs):
                it["team"] = t
                gm["impact"].append(it)
    teams = nba_teams(E, season, date, list(games.values()))
    log(f"NBA: {len(teams)} team pages, {len(players)} player distributions")
    # link props to games
    by_teams = {frozenset((g["home"], g["away"])): eid for eid, g in games.items()}
    for r in props:
        r["game_id"] = by_teams.get(frozenset((r.get("team"), r.get("opp"))))
    from . import books as BK
    if BK.backfill(props, "nba"):
        log("NBA: every book's number filled in from the saved pull")
    jerseys(players, E.d)
    if not (reuse and not rerun):
        both_ways([r for r in props if not LATE.started(r, _now())], games, teams, spreads, log=log)
    # write-up cards
    cards = {}
    left = {t for t, L in news.items() if any(LATE.is_out(x["a"]) != LATE.is_out(x["b"]) for x in L)}      # teams missing someone new (or getting him back)
    order = sorted(props, key=lambda r: (-(r.get("min_proj") or 0), r["stat"]))
    todo = order if n_cards is None else order[:n_cards]
    t0 = time.time()
    for i, r in enumerate(todo):
        key = f"{r.get('name') or r['player']}|{r['stat']}"
        if key in cards:
            continue
        have = ((reuse or {}).get("_cards") or {}).get(key)
        if rerun and have and not have.get("error") and not {r.get("team"), r.get("opp")} & left:          # nobody new out on either side
            cards[key] = have
            continue
        eid = r.get("game_id")
        had, prev = "spread" in OVERRIDES, OVERRIDES.get("spread")
        if eid in spreads:
            OVERRIDES["spread"] = spreads[eid]
        try:
            I = INS.build(r.get("name") or r["player"], r["stat"], "over", r["line"])
            cards[key] = dict(sections=[[t, [[a, b] for a, b in rows]] for t, rows in INS.sections(I)])
        except (Exception, SystemExit) as e:
            cards[key] = dict(error=f"{type(e).__name__}: {str(e)[:160]}")
        finally:
            if had:
                OVERRIDES["spread"] = prev
            else:
                OVERRIDES.pop("spread", None)
        if (i + 1) % 40 == 0:
            log(f"  cards {i + 1}/{len(todo)} ({time.time() - t0:.0f}s)")
    cal = load_cal("nba_props")
    calib = {k: LN.compose((cal.get("stats", {}).get(k) or {}).get("platt"), (res["lean"].get(k) or {}).get("lean")) for k in DIST_STATS}
    try:
        dvp = nba_dvp((E_ref.get("E") or PR.Engine()).d, season, date)
    except Exception as e:                 # the board doesn't depend on it
        dvp = {}
        log(f"position matchups failed: {type(e).__name__}: {str(e)[:120]}")
    return dict(date=str(date), season=season, injury_report=dict(file=src, time=_report_time(src) if src else None),
                games=list(games.values()), props=props, cards=cards, players=players, calib=calib, teams=teams,
                defense=dict(teams=dfn, league=league, games=gp, metrics=[[lab, stat] for _, lab, stat in NBA_DEF]), dvp=dvp,
                skipped=res["skipped"], credits_left=res.get("credits_left") or left, scan_file=res["file"], lean=res["lean"], at_pull=pull if rerun else (reuse or {}).get("at_pull"), news=news or (reuse or {}).get("news") or {},
                selfcheck=getattr(E, "selfcheck", None))


def _now():
    return dt.datetime.now(dt.timezone.utc)


def save_rerun(rows, leans, now):
    """The board as it stood at the last look before tip-off, beside the pull's scan: the Results tab grades this version."""
    keep = ("game", "start", "player", "stat", "line", "books", "market", "model", "blend", "gap", "mean", "min_proj", "model_raw", "m0", "k0", "news")
    f = ROOT / "logs" / "scans" / f"nba_{now:%Y%m%d_%H%M}.json"
    f.write_text(json.dumps(dict(sport="nba", rerun=True, at=now.isoformat(timespec="seconds"), lean=leans, notes=[], skipped=[], credits_spent=0,
                                 rows=[{k: r[k] for k in keep if k in r} for r in rows]), default=float))
    return f


def changes(prev, new):
    """What moved since the last build of the same day, or since the lines were pulled when this is a re-run of them: injury
    statuses, and the real chance on the same lines."""
    if not prev or (prev.get("nba") or {}).get("date") != new["nba"]["date"]:
        return None
    pn, nn = prev["nba"], new["nba"]
    pull = nn.get("at_pull")
    flat = lambda S: {(t, x[0]): x[1] for t, m in S.items() for x in m.values()}
    from .latenews import statuses
    a, b = flat(pull["status"] if pull else statuses(pn.get("games"))), flat(statuses(nn.get("games")))
    st = [dict(team=k[0], player=k[1], before=a.get(k) or "not listed", after=b.get(k) or "not listed")
          for k in sorted(set(a) | set(b)) if a.get(k) != b.get(k)]
    key = lambda r: (r.get("name") or r["player"], r["stat"], r["line"])
    pm, nm = {key(r): r for r in pn.get("props", [])}, {key(r): r for r in nn.get("props", [])}
    moves = []
    for k, r in nm.items():
        was = r.get("b0") if pull else (pm.get(k) or {}).get("blend")
        if was is not None and r.get("blend") is not None and abs(r["blend"] - was) >= 0.03:
            moves.append(dict(player=k[0], team=r.get("team"), stat=r["stat"], line=r["line"], before=_r(was, 3), after=_r(r["blend"], 3),
                              min_before=(pm.get(k) or {}).get("min_proj"), min_after=r.get("min_proj")))
    moves.sort(key=lambda m: -abs(m["after"] - m["before"]))
    gone = [dict(player=k[0], team=pm[k].get("team"), stat=k[1], line=k[2]) for k in pm if k not in nm]
    if pull and (prev.get("changes") or {}).get("late"):       # a second re-run: the lines dropped by the first one stay listed
        gone = [g for g in prev["changes"].get("gone") or [] if (g["player"], g["stat"], g["line"]) not in nm] + gone
    return dict(since=pull["time"] if pull else prev.get("built_et"), report_before=pull.get("report") if pull else (pn.get("injury_report") or {}).get("time"),
                report_after=(nn.get("injury_report") or {}).get("time"), status=st, moves=moves[:60], gone=gone[:60], late=bool(pull))


def _hours_left_today():
    now = dt.datetime.now(ET)
    end = (now + dt.timedelta(days=1)).replace(hour=6, minute=0, second=0, microsecond=0)   # late tips run past midnight ET
    return max((end - now).total_seconds() / 3600, 0.5)


# ================================================================ NFL
NFL_DEF = [("points allowed per game", "Points allowed"), ("pass yards allowed per game", "Pass yards allowed"),
           ("EPA per dropback allowed", "EPA/dropback allowed"), ("deep completion % allowed (air yards 15+)", "Deep completion % allowed"),
           ("sack + QB-hit rate per dropback (pressure)", "Pressure rate"), ("rush yards allowed per game", "Rush yards allowed"),
           ("yards per carry allowed", "Yards/carry allowed"), ("explosive run rate allowed (10+ yds)", "10+ yd run rate allowed")]


def nfl_numbers():
    """gsis id -> current jersey number."""
    from .nfl import data as ND
    x = pd.read_parquet(ND.path("nfl", "players.parquet"), columns=["gsis_id", "jersey_number"]).dropna()
    return {i: str(int(float(n))) for i, n in zip(x.gsis_id, x.jersey_number) if str(n).replace(".", "").isdigit()}


def nfl_board(log=print, from_now=False):
    """This week's NFL games (the week of the next one). from_now=True leaves out games that have kicked off, so on a
    Tuesday, or late on a Monday night, it's already next week's slate."""
    from .nfl import data as ND
    from .nfl import insights as NI
    from .nfl import weather as W
    today = pd.Timestamp(today_et())
    g = NI._games().copy()
    g["gd"] = pd.to_datetime(g.gameday)
    S = int(g[g.gd >= today].season.min())
    up = g[(g.season == S) & (g.gd >= today) & (g.game_type == "REG")]
    if from_now and len(up):
        ko = pd.to_datetime(up.gameday + " " + up.gametime.fillna("13:00")).dt.tz_localize(ET)
        up = up[ko > pd.Timestamp.now(tz=ET)]
    if up.empty:
        return None
    wk = int(up.week.min())
    G = up[up.week == wk].sort_values(["gd", "gametime"])
    pg = NI.pgames(S)
    pg = pg[pg.date < today]
    dg = NI.defense_games(S)
    dg = dg[dg.date < today]
    met, lm = {}, {}
    for t, x in dg[dg.game_id.str.startswith(str(S))].groupby("defteam"):
        met[t] = NI._team_metrics(x)
        lm[t] = NI._team_metrics(x.sort_values("date").tail(4))
    rank = {}
    for key, lab in NFL_DEF:
        for src, tag in ((met, "r"), (lm, "r4")):
            vals = {t: m.get(key) for t, m in src.items() if m.get(key) is not None and np.isfinite(m.get(key))}
            for i, t in enumerate(sorted(vals, key=lambda t: -vals[t])):
                rank.setdefault(t, {}).setdefault(lab, {})[tag] = i + 1
    inj = ND.injuries(S)                 # downloads it (every 6 hours); until Dec 22, 2026 a fresh container had no file here
    inj = inj[(inj.week == wk) & (inj.season_type == "REG")] if len(inj) else inj
    games = []
    for r in G.itertuples():
        kick = pd.Timestamp(f"{r.gameday} {r.gametime}").tz_localize(ET)
        sl, tl = (None if pd.isna(r.spread_line) else float(r.spread_line)), (None if pd.isna(r.total_line) else float(r.total_line))
        roof = W.roof_type(r.home_team, r.roof)
        wx = W.forecast(r.home_team, kick) if roof != "indoors" else None
        injs = {}
        for t in (r.away_team, r.home_team):
            x = inj[inj.team == t] if len(inj) else inj
            rows = []
            for y in x.itertuples() if len(x) else []:
                st = y.report_status if isinstance(y.report_status, str) else None
                pr = y.practice_status if isinstance(y.practice_status, str) else None
                if not st and not (pr and y.position in ("QB", "RB", "WR", "TE") and "Did Not" in pr):
                    continue
                rows.append(dict(player=y.full_name, pos=y.position, status=st or "", practice=pr or "",
                                 injury=y.report_primary_injury if isinstance(y.report_primary_injury, str) else
                                 (y.practice_primary_injury if isinstance(y.practice_primary_injury, str) else "")))
            rows.sort(key=lambda z: ({"Out": 0, "Doubtful": 1, "Questionable": 2}.get(z["status"], 3), z["pos"] not in ("QB", "RB", "WR", "TE")))
            injs[t] = rows
        qbs, qb_id, qb_alt, qb_said = {}, {}, {}, {}
        for t in (r.away_team, r.home_team):         # who's expected to start (nfl.data.expected_qb), and the other name when the sources disagree
            q = ND.expected_qb(g, pg, S, wk, t, out=[z["player"] for z in injs[t] if z["status"] in ("Out", "Doubtful")])
            if q:
                qbs[t], qb_id[t] = q["name"], q["id"]
                if q["alt"]:
                    qb_alt[t] = dict(name=q["alt"], why=q["why"])
                if q.get("said"):                    # named by the coach, or expected by the beat (logs/reporter)
                    qb_said[t] = q["said"]
        defense = {t: {lab: dict(v=_r(met.get(t, {}).get(key), 3), r=rank.get(t, {}).get(lab, {}).get("r"),
                                 v4=_r(lm.get(t, {}).get(key), 3), r4=rank.get(t, {}).get(lab, {}).get("r4"))
                       for key, lab in NFL_DEF} for t in (r.away_team, r.home_team)}
        games.append(dict(id=r.game_id, away=r.away_team, home=r.home_team, kick=kick.isoformat(), when=kick.strftime("%a %-I:%M %p"),
                          spread_home=sl, total=tl,
                          implied={r.home_team: _r(tl / 2 + sl / 2), r.away_team: _r(tl / 2 - sl / 2)} if (sl is not None and tl is not None) else None,
                          roof=roof, weather=W.describe(wx, roof) if roof != "indoors" else "indoors",
                          wind=_r((wx or {}).get("wind")) if wx and not wx.get("error") else None, qbs=qbs, qb_id=qb_id, qb_alt=qb_alt, qb_said=qb_said, injuries=injs, defense=defense,
                          games_played={t: int(len(dg[(dg.defteam == t) & dg.game_id.str.startswith(str(S))])) for t in (r.away_team, r.home_team)}))
    try:                                 # the quarterbacks' jersey numbers, for the app's art
        no = nfl_numbers()
        for x in games:
            x["qb_no"] = {t: no.get(i) for t, i in x["qb_id"].items()}
    except Exception as e:
        log(f"NFL: jersey numbers skipped ({type(e).__name__})")
    st_ = inj.report_status.map(lambda s: isinstance(s, str) and bool(s)) if len(inj) else inj
    report = f"week {wk} final report" if len(inj) and st_.any() else f"week {wk} practice report" if len(inj) else f"week {wk} report not out yet"
    log(f"NFL: week {wk}, {len(games)} games, {report} ({len(inj)} players listed)")
    return dict(season=S, week=wk, games=games, metrics=[lab for _, lab in NFL_DEF], injury_report=report)


NFL_STATS = ["pass_yds", "rush_yds", "rec_yds", "rec"]


def nfl_props(hours, max_credits, n_cards=None, log=print):
    """Posted NFL player lines for games starting within `hours` (1 credit per stat per game), the model at each, and
    write-up cards (pickcheck.nfl.insights). The NFL prop model has not beaten book lines: the board leads with agreement."""
    from .scan import scan
    from .nfl import insights as NI
    rows = []

    def on_row(row, v, cap):
        rows.append(dict(row, verdict=v.verdict, chance=_r(v.p_decided, 4)))
    res = scan("nfl", NFL_STATS, hours=hours, max_credits=max_credits, on_row=on_row)
    log(f"NFL props: {len(rows)} lines, {len(res['skipped'])} skipped, {res['credits_spent']} credits; saved {res['file']}")
    cards = {}
    for r in (rows if n_cards is None else rows[:n_cards]):
        key = f"{r['player']}|{r['stat']}"
        try:
            I = NI.build(r["player"], r["stat"], "over", r["line"])
            cards[key] = dict(sections=[[t, [[a, b] for a, b in rr]] for t, rr in NI.sections(I)])
            r.update(team=I.get("team"), opp=I.get("opp"), pos=I.get("pos"))
        except (Exception, SystemExit) as e:
            cards[key] = dict(error=f"{type(e).__name__}: {str(e)[:160]}")
    return dict(props=rows, cards=cards, skipped=res["skipped"], scan_file=res["file"], credits_left=res.get("credits_left"))


# ================================================================ record and lab
def record():
    from .grade import grade_scans, _brier
    try:
        G = grade_scans()
    except Exception:                       # a bad scan file must never stop the board
        G = pd.DataFrame()
    out = dict(lines=0)
    if not G.empty:
        def summ(x):
            gap = x[(x.model - x.market).abs() >= 0.10]
            ms = np.where(gap.model > gap.market, gap.y, 1 - gap.y)
            return dict(n=int(len(x)), overs=_r(x.y.mean(), 3), model=_r(_brier(x.model, x.y), 4), market=_r(_brier(x.market, x.y), 4),
                        blend=_r(_brier(x.blend, x.y), 4), gap_n=int(len(gap)), gap_model_won=int(ms.sum()) if len(gap) else 0,
                        said_model=_r(x.model.mean(), 3), said_market=_r(x.market.mean(), 3))
        out = dict(lines=int(len(G)), first=str(G.date.min()), last=str(G.date.max()), all=summ(G),
                   by_sport={k: summ(x) for k, x in G.groupby("sport")}, by_stat={k: summ(x) for k, x in G.groupby("stat") if len(x) >= 5},
                   buckets=[dict(lo=lo, hi=min(hi, 1.0), n=int(len(x)), hit=_r(x.y.mean(), 3), model=_r(x.model.mean(), 3), market=_r(x.market.mean(), 3))
                            for lo, hi in ((0, .35), (.35, .45), (.45, .55), (.55, .65), (.65, 1.01))
                            for x in [G[(G.model >= lo) & (G.model < hi)]] if len(x)],
                   # every graded line as [model over, market over, over hit, sport]: the app's 60% bar chart reads how
                   # lines at any bar have done
                   pairs=[[_r(m, 3), _r(k, 3), int(y), s] for m, k, y, s in zip(G.model, G.market, G.y, G.sport)])
    try:                                  # lines taken before a teammate was ruled out (research/late_news.py)
        out["late"] = json.loads((ROOT / "research" / "late_news.json").read_text())["results"]["a rotation teammate newly out (the model moved)"]
    except (OSError, ValueError, KeyError):
        pass
    plays = []
    p = ROOT / "logs" / "plays_snapshot.json"
    if p.exists():
        plays = json.loads(p.read_text())
    graded = [x for x in plays if x.get("result") in ("won", "lost") and "TEST" not in (x.get("pick") or "")]
    def right(x):
        return (x["verdict"] == "YES") == (x["result"] == "won")
    by = {}
    for x in graded:
        s = by.setdefault(x.get("sport", "?"), dict(right=0, wrong=0, exp=0.0, hit=0, n_chance=0))
        s["right" if right(x) else "wrong"] += 1
        if x.get("chance") is not None and x.get("side") in ("over", "yes"):
            s["exp"] += x["chance"]          # the stated chance that the pick, as written, hits
            s["hit"] += int(x["result"] == "won"); s["n_chance"] += 1
    for s in by.values():
        s["exp"] = _r(s["exp"], 1)
    out["verdicts"] = by
    out["plays"] = sorted(plays, key=lambda x: x.get("at", ""), reverse=True)
    try:                                    # the real-line check (pickcheck.grade --scans --fit): how the model's calls did
        from .common import load_cal
        out["real_lines"] = load_cal("real_lines") or {}
    except Exception:
        out["real_lines"] = {}
    try:                                    # the Results view: close lines only, by kind, and the kinds where YES is paused
        from .grade import results_all
        out["results"] = results_all()
    except Exception as e:
        out["results"] = dict(error=f"{type(e).__name__}: {str(e)[:160]}")
    return out


def lab():
    """What was tested and what it did, newest first (from the research result files)."""
    R = []
    def load(f):
        try:
            return json.load(open(ROOT / "research" / f))
        except Exception:
            return None
    x = load("nba_results_selfcheck.json")          # Dec 22, 2026: the daily self-check, the standing lean, and what failed beside them
    for t in (x or {}).get("tests", []):
        if t.get("version") == "live":
            g = t["gain_projected"]
            R.append(dict(date=x["date"], sport="NBA", area=t["stat"], name="daily self-check: how projections of this size have come in this season", unit=x["unit"],
                          gains=g[:2], how=f"walk-forward inside each of the last two seasons; {g[2]:+.1f} so far this season",
                          result="live" if t.get("passes") else "live, but only acts when a season drifts (it costs about nothing when one doesn't)"))
    x = load("lean_results.json")
    for sp, t in ((x or {}).get("sports") or {}).items():
        R.append(dict(date=x["date"], sport=sp.upper(), area="all stats", name="the model's standing lean against the books, taken out", unit="Brier x1e4",
                      gains=[round((t["raw"] - t["lean_out"]) * 1e4, 1), None],
                      how=f"{t['lines']} graded real lines, better in {t['better_in']:.0%} of game-by-game resamples; it uses prices only, never results", result="live"))
    for f in ("rebuild_results_dec22.json", "lines_results_dec22.json"):
        x = load(f)
        for t in (x or {}).get("tests", []):
            R.append(dict(dict(unit=x["unit"]), **t, date=x["date"]))
    x = load("nba_results_posmin.json")
    if x:
        verdict = {"M4": "live", "M2": "passed; M4 (adds the position split) went live", "M1": "noise-level in one direction",
                   "M3": "failed"}
        for name, r in (x.get("results") or {}).items():
            if not isinstance(r, dict) or name.startswith("D ") or "additive" in name:
                continue
            R.append(dict(date="2026-12-18", sport="NBA", area="minutes", name=f"who is missing: {name}", unit="minutes error x1000",
                          gains=[r.get("gain_x1000_fit25_to_26"), r.get("gain_x1000_fit26_to_25")], sub=r.get("gain20_x1000"),
                          result=verdict.get(name.split()[0], "passed" if r.get("passes") else "failed")))
    x = load("nba_results_onlive.json")
    if x:
        for t in x.get("tests", []):
            R.append(dict(date="2026-12-18", sport="NBA", area=t["stat"], name=t["feature"], unit="log-lik x1e4 per row",
                          gains=t["gain_live"], bare=t.get("gain_bare"),
                          result="live" if t["passed_on_live"] and not t["feature"].startswith("diag") else "failed"))
    x = load("nba_results_vacated.json")
    if x:
        lab_ = {"V1": "vacated shots", "V1s": "vacated shots, same position", "V1x": "vacated shots x his usage", "V2": "vacated assists",
                "V2s": "vacated assists, same position", "V3": "vacated rebounds", "V3s": "vacated rebounds, same position",
                "V4": "vacated threes", "V4s": "vacated threes, same position"}
        for t in x.get("tests", []):
            R.append(dict(date="2026-12-18", sport="NBA", area=t.get("stat"), name=f"teammates out: {lab_.get(t['cand'], t['cand'])}",
                          unit="log-lik x1e4 per row", gains=t.get("gain"),
                          result="passed, not adopted (best of 9 tries; not re-checked with the new assist feature)" if t.get("passed") else "failed"))
    x = load("nfl_results_style.json")
    if x:
        for t in x.get("single", []):
            if "primary" not in (t.get("variant") or ""):
                continue
            R.append(dict(date="2026-12-18", sport="NFL", area=t.get("market"), name=t.get("idea") or t.get("cand"), unit="Brier x1e4",
                          gains=[t.get("gain_a"), t.get("gain_b")],
                          result="failed (strength had the wrong sign; the opponent number alone explains it)" if t.get("passes") else "failed"))
    for f, area_default, label in (("nba_results_rebounds.json", "reb", "rebounding matchup"), ("nba_results_threes.json", "fg3", "three-point matchup"),
                                   ("nba_results_fatigue.json", None, "schedule fatigue")):
        x = load(f)
        if not x:
            continue
        for t in x.get("tests", []):
            nm = t.get("feature") or t.get("name") or t.get("cand")
            if not nm or str(nm).lower().startswith("diag"):
                continue
            g = t.get("gain_live") or t.get("gain") or t.get("gains") or [t.get("gain_25to26"), t.get("gain_26to25")]
            R.append(dict(date="2026-12-18", sport="NBA", area=t.get("stat") or t.get("target") or area_default or "", name=f"{label}: {nm}",
                          unit=t.get("unit") or ("minutes error x1000" if (t.get("target") == "minutes") else "log-lik x1e4 per row"),
                          gains=g, bare=t.get("gain_bare"),
                          result="live" if t.get("live") else ("passed" if (t.get("passed") or t.get("pass")) else "failed")))
    x = load("nba_results_fatigue.json")
    if x:
        for nm, r in (x.get("minutes") or {}).items():
            if not isinstance(r, dict) or "+" in nm:
                continue
            g = r.get("gain_x1000") or r.get("gain") or [r.get("gain_x1000_fit25_to_26"), r.get("gain_x1000_fit26_to_25")]
            R.append(dict(date="2026-12-18", sport="NBA", area="minutes", name=f"schedule fatigue: {nm}", unit="minutes error x1000", gains=g,
                          result="failed (fails the joint check; starters on back-to-backs get worse)" if (r.get("passes") or r.get("passed")) else "failed"))
        for r in x.get("rates") or []:
            if not r.get("main"):
                continue
            R.append(dict(date="2026-12-18", sport="NBA", area=r.get("stat"), name=f"schedule fatigue: {r.get('cand')}", unit="log-lik x1e4 per row",
                          gains=r.get("gain"), result="passed, not adopted (1 pass in ~30 tests; needs a third season)" if r.get("passes") else "failed"))
    x = load("nba_results_blowout.json")
    if x:
        R.append(dict(date="2026-12-15", sport="NBA", area="minutes", name="blowout risk from the book's spread (starters and bench apart)",
                      gains=[8.9, 8.3], sub=[24.7, 27.6], result="live"))
    return R


def reporter_notes(sport, games):
    """Reporter notes saved in logs/reporter/<sport>_*.json ({"at", "games": {key: notes}}), the newest per game, put on the
    games they cover. A key is the game's id or "2026-12-22 NY@CLE" (ET date). Same shape as the app's own reporters write
    (app/shared/ask.js); the page shows whichever is newer."""
    best = {}
    for f in sorted(glob.glob(str(ROOT / "logs" / "reporter" / f"{sport}_*.json"))):
        try:
            x = json.load(open(f))
        except Exception:
            continue
        for gid, n in (x.get("games") or {}).items():
            n = dict(n, at=n.get("at") or x.get("at"))
            if str(n["at"]) >= str((best.get(gid) or {}).get("at") or ""):
                best[gid] = n
    for g in games:
        t = g.get("start") or g.get("kick")
        n = best.get(g.get("id")) or (best.get(f"{pd.Timestamp(t).tz_convert(ET):%Y-%m-%d} {g['away']}@{g['home']}") if t else None)
        if n:
            g["reporter"] = n
    return sum(1 for g in games if g.get("reporter"))


def news():
    p = ROOT / "logs" / "news"
    out = []
    for f in sorted(glob.glob(str(p / "*.json"))):
        try:
            out += json.load(open(f))
        except Exception:
            pass
    return out


# ================================================================ main
OUT_PLAYERS = OUT.parent / "players.json"      # per-player simulated distributions and last-15 games (the line lab, trends)
OUT_CARDS = OUT.parent / "cards.json"          # write-up data per line (loaded when a player page opens)
OUT_SHOTS = OUT.parent / "shots.json"          # shot charts: board players' shots, each defense's zones allowed


SHOT_ZONES = ("rim", "paint", "mid", "c3l", "c3r", "ab3")


def shot_charts(season, pids, date, log=print):
    """Where each board player shoots this season, and where each defense gives up shots.

    Coordinates are the play-by-play's raw half-court feet: x 0-50 across the court, y from the hoop (0) toward half
    court (the baseline is at -5.25). The zones are the usual NBA ones:
    - rim: inside 4 ft;
    - paint: the rest of the 16 ft lane up to the free-throw line;
    - mid: other twos;
    - c3l / c3r: corner threes, 9 ft or less up from the hoop;
    - ab3: threes above the break.
    Heaves past 35 ft are left out. Only games before `date` count.
    """
    from .nba import insights as INS
    from .common import path
    INS.pbp(season)                       # downloads or refreshes the season's file
    x = pd.read_parquet(path("nba", f"play_by_play_{season}.parquet"),
                        columns=["game_date", "season_type", "team_id", "home_team_id", "away_team_id", "home_team_abbrev",
                                 "away_team_abbrev", "shooter_player_id", "is_field_goal", "is_free_throw", "is_made_shot",
                                 "points_attempted", "coordinate_x_raw", "coordinate_y_raw"])
    x = x[x.season_type.isin([2, 3]) & x.is_field_goal.fillna(False).astype(bool) & ~x.is_free_throw.fillna(False).astype(bool)]
    x = x[pd.to_datetime(x.game_date).dt.date < date].dropna(subset=["coordinate_x_raw", "coordinate_y_raw", "shooter_player_id"]).copy()
    ab = {}
    for hid, hab, aid, aab in x[["home_team_id", "home_team_abbrev", "away_team_id", "away_team_abbrev"]].drop_duplicates().itertuples(index=False):
        ab[hid], ab[aid] = hab, aab
    off, home, away = x.team_id.map(ab), x.home_team_id.map(ab), x.away_team_id.map(ab)
    x["def"] = np.where(off == home, away, home)
    X, Y = x.coordinate_x_raw.astype(float), x.coordinate_y_raw.astype(float)
    d, three = np.hypot(X - 25, Y), x.points_attempted.eq(3)
    x["zone"] = np.select([~three & (d < 4), ~three & ((X - 25).abs() < 8) & (Y < 13.75), ~three,
                           three & (Y <= 9) & (X < 25), three & (Y <= 9), three & (d <= 35)],
                          ["rim", "paint", "mid", "c3l", "c3r", "ab3"], default="far")
    x["made"] = x.is_made_shot.fillna(False).astype(bool)
    x = x[x.zone != "far"]
    league = {z: dict(share=_r((x.zone == z).mean(), 4), fg=_r(x[x.zone == z].made.mean(), 4)) for z in SHOT_ZONES}
    teams = {}
    for t, g in x.groupby("def"):
        teams[t] = {z: dict(n=int((g.zone == z).sum()), share=_r((g.zone == z).mean(), 4), fg=_r(g[g.zone == z].made.mean(), 4))
                    for z in SHOT_ZONES}
        teams[t]["games"] = int(g.game_date.nunique())
    for z in SHOT_ZONES:                  # rank among the teams: 1 = allows the highest FG% (the softest there)
        order = sorted(teams, key=lambda t: -(teams[t][z]["fg"] or 0))
        for i, t in enumerate(order, 1):
            teams[t][z]["r"] = i
    x["pid"] = x.shooter_player_id.astype("int64")
    x = x.sort_values("game_date")
    players = {}
    for pid in pids:
        g = x[x.pid == int(pid)]
        if g.empty:
            continue
        zones = {z: [int((g.zone == z).sum()), int(g[g.zone == z].made.sum())] for z in SHOT_ZONES}
        last = g.tail(300)                # each shot as one int: (x * 53 + y + 5) * 2 + made
        xi = last.coordinate_x_raw.round().clip(0, 50).astype(int)
        yi = (last.coordinate_y_raw.round() + 5).clip(0, 52).astype(int)
        players[str(int(pid))] = dict(z=zones, n=int(len(g)), g=int(g.game_date.nunique()),
                                      s=((xi * 53 + yi) * 2 + last.made.astype(int)).tolist())
    log(f"shot charts: {len(players)} players, {len(teams)} defenses, {len(x)} shots")
    return dict(season=season, through=str(x.game_date.max())[:10] if len(x) else None, league=league, teams=teams, players=players)


def slip_corr(props, k_top=24, log=print):
    """Same-game links for the app's slip, measured the way pickcheck.parlay does (pickcheck.corr.pair_r).

    For each game, take its k_top most decisive lines (furthest from 50%) and store their pairwise correlations
    (the 'stat higher' direction). A same-game pair outside that set falls back to the pooled average for its
    relationship and stats (teammates / opponents / same player), so every same-game pair gets a number.
    """
    from . import corr as C
    C.tables("nba")
    t0, games, pool = time.time(), {}, {}
    by_game = {}
    for r in props:
        by_game.setdefault(r.get("game_id"), []).append(r)
    for gid, rows in by_game.items():
        if not gid:
            continue
        rows = sorted(rows, key=lambda r: -abs((r.get("blend") if r.get("blend") is not None else r["model"]) - .5))[:k_top]
        legs, keys = [], []
        for r in rows:
            name = r.get("name") or r["player"]
            try:
                L = C.player_leg("nba", name, r["stat"], teams=[r.get("team"), r.get("opp")])
            except Exception:
                L = None
            if L is not None and L.get("exp") == L.get("exp"):
                legs.append(L); keys.append(f"{name}|{r['stat']}")
        tri = []
        for i in range(len(legs)):
            for j in range(i + 1, len(legs)):
                try:
                    rr, _ = C.pair_r("nba", legs[i], legs[j])
                except Exception:
                    rr = float("nan")
                ok = rr == rr
                tri.append(_r(rr, 3) if ok else None)
                if ok:
                    a, b = legs[i], legs[j]
                    rel = "same" if a["pid"] == b["pid"] else "team" if a["team"] == b["team"] else "opp"
                    s1, s2 = sorted((a["stat"], b["stat"]))
                    pool.setdefault(f"{rel}|{s1}|{s2}", []).append(rr)
        games[gid] = dict(keys=keys, r=tri)
    pooled = {k: _r(float(np.mean(v)), 3) for k, v in pool.items() if len(v) >= 3}
    log(f"slip links: {sum(len(g['r']) for g in games.values())} pairs in {len(games)} games in {time.time() - t0:.0f}s")
    return dict(games=games, pooled=pooled)


def _load(p):
    try:
        return json.loads(p.read_text())
    except Exception:
        return None


def build(stats=None, max_credits=60, n_cards=None, log=print, reuse_lines=False, rerun=False, nfl_hours=0.0, nfl_credits=10):
    t0 = time.time()
    data = dict(built=dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
                built_et=dt.datetime.now(ET).strftime("%a %b %-d, %-I:%M %p ET"))
    old = _load(OUT) if OUT.exists() else None
    old_cards = _load(OUT_CARDS) or {}
    reuse_lines = reuse_lines or rerun
    if reuse_lines and not old:
        raise SystemExit(f"{OUT} isn't here to reuse. Rebuild with credits, or fetch the published copies first "
                         "(Artifact tool: read the Pro app's URL with path data.json, players.json and cards.json, into app/pro/).")
    prev = dict(old["nba"], lines_built=old["nba"].get("lines_built") or old.get("built_et")) if reuse_lines else None
    if prev and prev.get("date") != str(today_et()):
        raise SystemExit(f"the saved lines are for {prev.get('date')}, not today: run a full build for today's slate")
    if prev:
        prev["_players"], prev["_cards"] = (_load(OUT_PLAYERS) or {}).get("nba") or {}, old_cards.get("nba") or {}
    data["nba"] = nba_board(stats or NBA_STATS, max_credits, n_cards, pull=max_credits > 0, log=log, reuse=prev, rerun=rerun)
    if prev:
        data["nba"]["lines_built"] = prev["lines_built"]
    n_rep = reporter_notes("nba", data["nba"].get("games") or [])
    if n_rep:
        log(f"reporter notes on {n_rep} games")
    try:
        data["nfl"] = nfl_board(log=log)
    except Exception as e:
        data["nfl"] = dict(error=f"{type(e).__name__}: {str(e)[:200]}")
    old_nfl = (old or {}).get("nfl") or {}
    if nfl_hours > 0 and not data["nfl"].get("error"):
        try:
            data["nfl"].update(nfl_props(nfl_hours, nfl_credits, log=log))
        except Exception as e:
            data["nfl"]["props_error"] = f"{type(e).__name__}: {str(e)[:200]}"
    elif old_nfl.get("props") and old_nfl.get("week") == data["nfl"].get("week"):      # keep this week's NFL lines
        data["nfl"]["props"], data["nfl"]["scan_file"] = old_nfl.get("props"), old_nfl.get("scan_file")
        data["nfl"]["cards"] = old_cards.get("nfl") or old_nfl.get("cards") or {}
    try:                                  # same-game links for the slip (the board doesn't depend on them)
        had = (prev or {}).get("corr") or {}
        data["nba"]["corr"] = had if had and not had.get("error") else slip_corr(data["nba"].get("props") or [], log=log)
    except Exception as e:
        data["nba"]["corr"] = dict(error=f"{type(e).__name__}: {str(e)[:200]}")
        log(f"slip links failed: {data['nba']['corr']['error']}")
    try:                                  # when the next board lands, for the days after this one
        from .nightly import next_day
        data["nba"]["next"] = next_day(today_et())
    except Exception as e:
        log(f"next game day unknown: {type(e).__name__}: {str(e)[:120]}")
    data["changes"] = changes(old, data)
    data["record"] = record()
    data["lab"] = lab()
    data["news"] = news()
    data["credits_left"] = data["nba"].get("credits_left")
    cards = dict(nba=data["nba"].pop("cards", {}), nfl=data["nfl"].pop("cards", {}) if isinstance(data.get("nfl"), dict) else {})
    players = dict(nba={str(k): v for k, v in data["nba"].pop("players", {}).items()}, calib=data["nba"].get("calib"))
    try:
        from .nba import data as ND
        had = (_load(OUT_SHOTS) or {}) if prev else {}
        shots = had if set(players["nba"]) <= set(had.get("players") or {}) and had.get("teams") else shot_charts(ND.season_label(today_et()), list(players["nba"]), today_et(), log=log)
    except Exception as e:                # the board doesn't depend on it
        shots = dict(error=f"{type(e).__name__}: {str(e)[:200]}")
        log(f"shot charts failed: {shots['error']}")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    for path, obj in ((OUT, data), (OUT_PLAYERS, players), (OUT_CARDS, cards), (OUT_SHOTS, shots)):
        path.write_text(json.dumps(obj, separators=(",", ":"), default=str))
    log(f"wrote {OUT.name} ({OUT.stat().st_size / 1024:.0f} KB), {OUT_PLAYERS.name} ({OUT_PLAYERS.stat().st_size / 1024:.0f} KB), "
        f"{OUT_CARDS.name} ({OUT_CARDS.stat().st_size / 1024:.0f} KB), {OUT_SHOTS.name} ({OUT_SHOTS.stat().st_size / 1024:.0f} KB) "
        f"in {time.time() - t0:.0f}s")
    try:                                  # the two-host rundown the app plays (pickcheck.show; about a minute)
        from . import show
        show.write("nba", log=log)
    except Exception as e:
        log(f"show skipped: {type(e).__name__}: {str(e)[:160]}")
    log("next: update the app with six files beside the page: data.json, players.json, cards.json, shots.json, show.json, show.mp3")
    return data


def refresh_record(log=print):
    """Free, a few seconds: last night's results into both apps' data files, the boards left as they are. Prints the night."""
    from .show import STAT
    r, l = record(), lab()
    for p in (OUT, ROOT / "app" / "nfl" / "data.json"):
        d = _load(p)
        if d:
            d["record"], d["lab"] = r, l
            p.write_text(json.dumps(d, separators=(",", ":"), default=str))
            log(f"record refreshed in {p.relative_to(ROOT)}")
    L = [x for x in r.get("results", {}).get("lines", []) if x[0] != "soccer"]
    for sp in sorted({x[0] for x in L}):
        day = max(x[1] for x in L if x[0] == sp)
        Y = sorted([x for x in L if x[0] == sp and x[1] == day and x[8]], key=lambda x: -x[6])
        w = sum(x[10] for x in Y)
        log(f"{sp.upper()} {day}: YES calls {w}-{len(Y) - w}" + (", the app said they'd hit %.0f%%" % (100 * sum(x[6] for x in Y) / len(Y)) if Y else "") + (" [late news: %d]" % sum(1 for x in Y if len(x) > 17 and x[17]) if any(len(x) > 17 and x[17] for x in Y) else ""))
        for x in Y:
            log(f"  {'hit ' if x[10] else 'miss'}  {x[2]} {x[5]} {x[4]:g} {STAT.get(x[3], x[3])}: {x[9]:g}  (said {x[6]:.0%})")
    T = r.get("results", {}).get("types", {})
    for sp in ("nba", "nfl"):
        t = (T.get(sp) or {}).get("both 55%+")
        if t:
            log(f"{sp.upper()} YES calls, last 28 days: {t['hit']:.0%} of {t['n']} (said {t['said']:.0%})")
    return r


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--record-only", action="store_true", help="free, seconds: put last night's graded results into both apps' data files; "
                                                                "the boards stay as they are")
    ap.add_argument("--stats", default=",".join(NBA_STATS))
    ap.add_argument("--max-credits", type=int, default=60)
    ap.add_argument("--cards", type=int, default=None, help="write-up cards for the first N lines (by projected minutes); default all")
    ap.add_argument("--reuse-lines", action="store_true", help="keep the lines and model chances from the last build (no credits); "
                                                                    "rebuild games, injuries, cards, defense, NFL, record and lab")
    ap.add_argument("--rerun", action="store_true", help="the last build's lines and market chances, the model re-run now "
                                                         "(picks up a newer injury report; no credits)")
    ap.add_argument("--nfl-props-hours", type=float, default=0.0, help="also pull NFL player lines for games starting within "
                                                                        "this many hours (1 credit per stat per game; 0 = skip)")
    ap.add_argument("--nfl-credits", type=int, default=10, help="credit cap for the NFL lines")
    a = ap.parse_args(argv)
    if a.record_only:
        refresh_record()
        return 0
    build(a.stats.split(","), a.max_credits, a.cards, reuse_lines=a.reuse_lines, rerun=a.rerun,
          nfl_hours=a.nfl_props_hours, nfl_credits=a.nfl_credits)
    return 0


if __name__ == "__main__":
    sys.exit(main())
