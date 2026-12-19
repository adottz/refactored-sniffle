"""Pickcheck NFL: the data behind the NFL app (app/nfl/), the same layout as Pickcheck Pro, for this week's NFL games.

    python -m pickcheck.pro_nfl --hours 3 --credits 8     # fresh lines for games starting within 3 hours
                                                          # (1 credit per stat per game: 4 per game)
    python -m pickcheck.pro_nfl --reuse-lines             # free: the newest saved NFL scan's lines, re-run on the model now

Writes app/nfl/data.json (the board), players.json (each player's simulated distributions, game log, inputs) and
cards.json (write-up data per line). All three are gitignored; the scan of posted lines goes to logs/scans/ (commit it).
Chances only (owner's rule: no EV, no value or price talk). Every number carries its sample.
"""
from __future__ import annotations

import argparse
import datetime as dt
import glob
import json
import time

import numpy as np
import pandas as pd

from . import pro as PRO
from . import teams as T
from .common import ROOT, load_cal, today_et

ET = PRO.ET
OUT_DIR = ROOT / "app" / "nfl"
STATS = list(PRO.NFL_STATS)                      # pass_yds, rush_yds, rec_yds, rec: the posted lines pulled
LAB_STATS = {"QB": ["pass_yds", "pass_att", "completions", "rush_yds", "rush_att"],
             "RB": ["rush_yds", "rush_att", "rec_yds", "rec"],
             "FB": ["rush_yds", "rush_att", "rec_yds", "rec"],
             "WR": ["rec_yds", "rec"], "TE": ["rec_yds", "rec"]}
COL = {"pass_yds": "passing_yards", "pass_att": "attempts", "completions": "completions", "rush_yds": "rushing_yards",
       "rush_att": "carries", "rec_yds": "receiving_yards", "rec": "receptions", "tgt": "targets"}
VOL = {"QB": ("mu_att", "pass attempts", "pass_att"), "RB": ("mu_car", "carries", "rush_att"), "FB": ("mu_car", "carries", "rush_att"),
       "WR": ("mu_tgt", "targets", "tgt"), "TE": ("mu_tgt", "targets", "tgt")}
VOL_BY_STAT = {"pass_yds": ("mu_att", "pass attempts"), "pass_att": ("mu_att", "pass attempts"), "completions": ("mu_att", "pass attempts"),
               "rush_yds": ("mu_car", "carries"), "rush_att": ("mu_car", "carries"), "rec_yds": ("mu_tgt", "targets"), "rec": ("mu_tgt", "targets")}
DEF_FAMILY = {"Points allowed": "all", "Pass yards allowed": "pass_yds", "EPA/dropback allowed": "pass_yds",
              "Deep completion % allowed": "rec_yds", "Pressure rate": "pass_yds", "Rush yards allowed": "rush_yds",
              "Yards/carry allowed": "rush_yds", "10+ yd run rate allowed": "rush_yds"}
_r = PRO._r


def _norm(s):
    return "".join(ch for ch in str(s).lower() if ch.isalnum())


def _counts(a, tail=0.9998):
    """Simulated values -> raw counts for 0, 1, 2, ... (negatives counted at 0; the far tail past 99.98% dropped)."""
    a = np.clip(np.round(np.asarray(a, dtype=float)), 0, None).astype(int)
    c = np.bincount(a)
    hi = int(np.searchsorted(np.cumsum(c) / max(c.sum(), 1), tail)) + 1
    return [int(x) for x in c[:hi + 1]]


def _calib(pos):
    """The model's own calibration per market (pickcheck.nfl.props): only the ones it actually applies."""
    pl, cc = load_cal("nfl_yards_platt") or {}, load_cal("nfl_counts") or {}
    out = {}
    for stat, grp in (("pass_yds", "passyd"), ("rec_yds", "recyd"), ("rec", "rec"),
                      ("rush_yds", "rushyd_QB" if pos == "QB" else "rushyd_RB")):
        if (pl.get(grp) or {}).get("use"):
            out[stat] = list(pl[grp]["platt"])
    for stat, mk in (("pass_att", "att"), ("completions", "comp"), ("rush_att", "car")):
        if (cc.get(mk) or {}).get("use_platt"):
            out[stat] = list(cc[mk]["platt"])
    return out


def _check(NP, name, stat, line):
    """One model check with the simulation captured: (verdict, capture)."""
    NP.CAPTURE = {}
    try:
        v = NP.check_prop(name, stat, "over", line)
        return v, dict(NP.CAPTURE)
    finally:
        NP.CAPTURE = None


def _lines(hours, credits, reuse, log):
    """Posted lines: a fresh pull (1 credit per stat per game) or the newest saved NFL scan (free)."""
    if reuse:
        files = sorted(glob.glob(str(ROOT / "logs" / "scans" / "nfl_*.json")))
        if not files:
            raise SystemExit("no saved NFL scan to reuse: run with --hours and --credits")
        res = json.loads(open(files[-1]).read())
        now = pd.Timestamp.now(tz="UTC")
        res["rows"] = [r for r in res["rows"] if pd.Timestamp(r["start"]) > now]
        res["file"] = files[-1]
        log(f"reusing {files[-1]}: {len(res['rows'])} lines for games not started yet")
        return res
    from .scan import scan
    res = scan("nfl", STATS, hours=hours, max_credits=credits)
    log(f"fresh lines: {len(res['rows'])} lines, {res['credits_spent']} credits spent, {len(res['skipped'])} skipped; saved {res['file']}")
    return res


def _schedule():
    from .nfl import insights as NI
    g = NI._games().copy()
    g["gd"] = pd.to_datetime(g.gameday)
    return g


def _teams(board, pg, sched, S, injuries, full):
    """Team pages: record, last 5, points for/against, and the skill players' volume (season vs last 3 games)."""
    done = sched[(sched.season == S) & (sched.game_type == "REG") & sched.home_score.notna()]
    rows = []
    for x in done.itertuples():
        for t, o, pf, pa, home in ((x.home_team, x.away_team, x.home_score, x.away_score, True), (x.away_team, x.home_team, x.away_score, x.home_score, False)):
            rows.append(dict(team=t, o=o, pf=float(pf), pa=float(pa), d=str(pd.Timestamp(x.gameday).date()), week=int(x.week), home=home))
    R = pd.DataFrame(rows)
    agg = R.groupby("team").agg(pf=("pf", "mean"), pa=("pa", "mean"))
    agg["net"] = agg.pf - agg.pa
    rk = {c: {t: i + 1 for i, t in enumerate(agg[c].sort_values(ascending=(c == "pa")).index)} for c in ("pf", "pa", "net")}
    out = {}
    for g in board["games"]:
        for t, o, home in ((g["away"], g["home"], False), (g["home"], g["away"], True)):
            x = R[R.team == t].sort_values("week")
            w, l = int((x.pf > x.pa).sum()), int((x.pf < x.pa).sum())
            tie = int((x.pf == x.pa).sum())
            last5 = x.tail(5)
            P = pg[(pg.team == t) & (pg.season == S) & pg.position.isin(["RB", "WR", "TE", "FB"])]
            weeks = sorted(P.week.unique())
            rot = []
            inj = {_norm(i["player"]): i for i in injuries.get(t, [])}
            for pid, y in P.groupby("player_id"):
                y = y.sort_values("week")
                opp_g = (y.targets + y.carries)
                l3 = y[y.week.isin(weeks[-3:])]
                st = inj.get(_norm(y.player_display_name.iloc[-1]))
                rot.append(dict(pid=str(pid), name=y.player_display_name.iloc[-1], pos=y.position.iloc[-1], g=int(len(y)),
                                min=_r(opp_g.mean()), min5=_r((l3.targets + l3.carries).sum() / 3) if len(weeks) >= 3 else None,
                                tgt=_r(y.targets.mean()), rush_att=_r(y.carries.mean()), rec=_r(y.receptions.mean()),
                                rec_yds=_r(y.receiving_yards.mean()), rush_yds=_r(y.rushing_yards.mean()),
                                status=(st or {}).get("status") or None, reason=(st or {}).get("injury") or None))
            rot = sorted([r for r in rot if (r["min"] or 0) >= 1.5 or (r["min5"] or 0) >= 1.5], key=lambda r: -((r["min"] or 0) + (r["min5"] or 0)))[:12]
            a = agg.loc[t] if t in agg.index else None
            out[t] = dict(team=t, name=full.get(t, t), opp=o, game_id=g["id"], home=home,
                          w=w, l=l, tie=tie, w10=int((last5.pf > last5.pa).sum()), n10=int(len(last5)),
                          margin=_r((x.pf - x.pa).mean()), margin10=_r((last5.pf - last5.pa).mean()),
                          ortg=_r(a.pf) if a is not None else None, drtg=_r(a.pa) if a is not None else None, net=_r(a.net) if a is not None else None,
                          r_ortg=rk["pf"].get(t), r_drtg=rk["pa"].get(t), r_net=rk["net"].get(t),
                          recent=[dict(d=r.d, o=r.o, pts=int(r.pf), opp_pts=int(r.pa), week=r.week) for r in last5.itertuples()],
                          rotation=rot, qb=(g.get("qbs") or {}).get(t))
    return out


def _defense(S, today):
    """Every defense on the NFL metrics: season and last-4 values with ranks (1 = highest value), as the NBA board has it."""
    from .nfl import insights as NI
    dg = NI.defense_games(S)
    dg = dg[(dg.date < today) & dg.game_id.str.startswith(str(S))]
    met, lm = {}, {}
    for t, x in dg.groupby("defteam"):
        met[t] = NI._team_metrics(x)
        lm[t] = NI._team_metrics(x.sort_values("date").tail(4))
    teams, league = {}, {}
    for key, lab in PRO.NFL_DEF:
        for src, tag in ((met, "r"), (lm, "r10")):
            vals = {t: m.get(key) for t, m in src.items() if m.get(key) is not None and np.isfinite(m.get(key))}
            for i, t in enumerate(sorted(vals, key=lambda t: -vals[t])):
                teams.setdefault(t, {}).setdefault(lab, {})[tag] = i + 1
            league.setdefault(lab, {})["v" if tag == "r" else "v10"] = _r(float(np.mean(list(vals.values()))), 3) if vals else None
        for t in met:
            teams.setdefault(t, {}).setdefault(lab, {}).update(v=_r(met[t].get(key), 3), v10=_r(lm.get(t, {}).get(key), 3))
    games = {t: int(len(x)) for t, x in dg.groupby("defteam")}
    return dict(teams=teams, league=league, games=games, metrics=[[lab, DEF_FAMILY.get(lab, "all")] for _, lab in PRO.NFL_DEF])


def slip_corr(props, k_top=24, log=print):
    """Same-game links for the slip (pickcheck.corr, NFL tables): the NBA builder's method, for NFL legs."""
    from . import corr as C
    C.tables("nfl")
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
                L = C.player_leg("nfl", name, r["stat"], teams=[r.get("team"), r.get("opp")])
            except Exception:
                L = None
            if L is not None and L.get("exp") == L.get("exp"):
                legs.append(L); keys.append(f"{name}|{r['stat']}")
        tri = []
        for i in range(len(legs)):
            for j in range(i + 1, len(legs)):
                try:
                    rr, _ = C.pair_r("nfl", legs[i], legs[j])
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


def build(hours=3.0, credits=8, reuse=False, n_cards=None, log=print):
    from .nfl import props as NP
    from .nfl import insights as NI
    t0 = time.time()
    now_et = dt.datetime.now(ET)
    board = PRO.nfl_board(log=log)
    if not board:
        raise SystemExit("no upcoming NFL regular-season games")
    res = _lines(hours, credits, reuse, log)
    by_teams = {frozenset((g["away"], g["home"])): g for g in board["games"]}
    sched = _schedule()
    gday = dict(zip(sched.game_id, sched.gameday))
    inj_by_team = {t: rows for g in board["games"] for t, rows in (g.get("injuries") or {}).items()}

    props, players, caps, skipped = [], {}, {}, list(res.get("skipped") or [])
    for row in res["rows"]:
        ab = [T.find("nfl", s.strip()) for s in row["game"].split(" @ ")]
        g = by_teams.get(frozenset(ab)) if None not in ab else None
        try:
            v, cap = _check(NP, row["player"], row["stat"], float(row["line"]))
        except (Exception, SystemExit) as e:
            skipped.append(f"{row['player']} {row['stat']} {row['line']:g}: {str(e)[:90]}")
            continue
        if g is None or {cap["team"], cap["opp"]} != {g["away"], g["home"]}:
            skipped.append(f"{row['player']} {row['stat']}: the model looked at {cap.get('team')} vs {cap.get('opp')}, not {row['game']}")
            continue
        fails = [c.text for c in v.checks if c.level == "fail"]
        if fails:
            skipped.append(f"{row['player']} {row['stat']} {row['line']:g}: {fails[0][:90]}")
            continue
        sm = np.asarray(cap["sm"], dtype=float)
        pid = str(cap["pid"])
        caps.setdefault(pid, {})[row["stat"]] = cap
        p_mod, p_mkt = float(v.p_decided), float(row["market"])
        pg = NP._MEMO[("ypg", cap["S"])]
        hist = pg[(pg.player_id == cap["pid"]) & (pg.season == cap["S"])]
        if "played" in hist:
            hist = hist[hist.played.astype(bool)]
        col = COL[row["stat"]]
        st = {_norm(i["player"]): i for i in inj_by_team.get(cap["team"], [])}.get(_norm(cap["name"]))
        vkey, vlab = VOL_BY_STAT[row["stat"]]
        props.append(dict(game=row["game"], start=row["start"], player=row["player"], stat=row["stat"], line=float(row["line"]),
                          books=row.get("books"), market=p_mkt, model=p_mod, blend=0.25 * p_mod + 0.75 * p_mkt, gap=p_mod - p_mkt,
                          verdict=v.verdict, chance=_r(p_mod, 4), name=cap["name"], pid=pid, team=cap["team"], opp=cap["opp"],
                          pos=cap["pos"], home=cap["team"] == g["home"], starter=True, status=(st or {}).get("status") or None,
                          mean=_r(sm.mean()), median=_r(float(np.median(sm))), p10=_r(float(np.percentile(sm, 10))),
                          p90=_r(float(np.percentile(sm, 90))), min_proj=_r(cap["r"].get(vkey)), vol_label=vlab,
                          season_n=int(len(hist)), season_hits=int((hist[col] > float(row["line"])).sum()),
                          season_avg=_r(hist[col].mean()) if len(hist) else None, game_id=g["id"]))
    log(f"{len(props)} lines on the model ({time.time() - t0:.0f}s)")

    # each board player's other markets for the line lab, his game log and inputs
    for pid, cs in caps.items():
        c0 = next(iter(cs.values()))
        name, pos = c0["name"], c0["pos"]
        for stat in LAB_STATS.get(pos, ["rec_yds", "rec"]):
            if stat in cs:
                continue
            try:
                _, cap = _check(NP, name, stat, 0.5)
                cs[stat] = cap
            except (Exception, SystemExit):
                pass
        S = c0["S"]
        pg = NP._MEMO[("ypg", S)]
        P = pg[pg.player_id == c0["pid"]].sort_values(["season", "week"])
        if "played" in P:
            P = P[P.played.astype(bool)]
        cur = P[P.season == S]
        vkey, vlab, vstat = VOL.get(pos, VOL["WR"])
        r = c0["r"]
        last = []
        for x in P.tail(15).itertuples():
            e = dict(d=str(pd.Timestamp(gday.get(x.game_id)).date()) if gday.get(x.game_id) else None, w=int(x.week), s=int(x.season), o=x.opponent_team,
                     m=int(getattr(x, COL[vstat])), snaps=int(x.offense_snaps) if pd.notna(getattr(x, "offense_snaps", np.nan)) else None)
            e.update({k: int(getattr(x, c)) for k, c in COL.items()})
            last.append(e)
        notes = list(c0.get("xnotes") or [])
        if c0.get("wnote"):
            notes.insert(0, c0["wnote"])
        proj = {"QB": f"{r.get('mu_att', 0):.1f} pass attempts; completion {r.get('comp', 0):.0%}, {r.get('ypcomp', 0):.1f} yds per completion; "
                      f"{r.get('mu_car', 0):.1f} carries",
                "RB": f"{r.get('mu_car', 0):.1f} carries ({r.get('car_share', 0):.0%} of {r.get('v_car', 0):.0f} team carries), {r.get('ypc', 0):.2f} yds/carry; "
                      f"{r.get('mu_tgt', 0):.1f} targets",
                }.get(pos, f"{r.get('mu_tgt', 0):.1f} targets ({r.get('tgt_share', 0):.0%} of {r.get('v_tgt', 0):.0f} team targets); catch rate {r.get('catch', 0):.0%}, "
                           f"{r.get('ypr', 0):.1f} yds/catch")
        st = {_norm(i["player"]): i for i in inj_by_team.get(c0["team"], [])}.get(_norm(name))
        g = next((g for g in board["games"] if c0["team"] in (g["away"], g["home"])), {})
        players[pid] = dict(pid=pid, name=name, team=c0["team"], opp=c0["opp"], pos=pos, home=c0["team"] == g.get("home"), starter=True,
                            status=(st or {}).get("status") or None, status_reason=" · ".join(x for x in ((st or {}).get("injury"), (st or {}).get("practice")) if x),
                            min_proj=_r(r.get(vkey)), min_sd=None, vol_label=vlab, vol_stat=vstat, proj=proj,
                            vols={lab: _r(r.get(k)) for k, lab in (("mu_att", "pass attempts"), ("mu_car", "carries"), ("mu_tgt", "targets"))
                                  if r.get(k) is not None and float(r.get(k)) >= 0.3},
                            game=dict(spread=_r(r.get("spread")), total=_r(r.get("total")), def_ypt=_r(r.get("o_def_ypt"), 2),
                                      def_ypc=_r(r.get("o_def_ypc"), 2), def_ypa=_r(r.get("o_def_ypa"), 2)),
                            weather=c0.get("wnote"), extras=[[a, _r(b, 3)] for a, b in (c0.get("xused") or [])], notes=notes,
                            season=dict(g=int(len(cur)), **{k: _r(cur[c].mean()) for k, c in COL.items()}) if len(cur) else dict(g=0),
                            last=last, dist={s: _counts(cp["sm"]) for s, cp in cs.items()}, calib=_calib(pos))
    log(f"{len(players)} players with distributions ({time.time() - t0:.0f}s)")

    cards = {}
    for r in (props if n_cards is None else props[:n_cards]):
        key = f"{r['name']}|{r['stat']}"
        if key in cards:
            continue
        try:
            I = NI.build(r["name"], r["stat"], "over", r["line"])
            cards[key] = dict(sections=[[t, [[a, b] for a, b in rr]] for t, rr in NI.sections(I)])
        except (Exception, SystemExit) as e:
            cards[key] = dict(error=f"{type(e).__name__}: {str(e)[:160]}")
    log(f"{len(cards)} write-up cards ({time.time() - t0:.0f}s)")

    S = board["season"]
    pgS = NP._MEMO.get(("ypg", S))
    full = {}
    for row in res["rows"]:
        for nm in row["game"].split(" @ "):
            ab = T.find("nfl", nm.strip())
            if ab:
                full[ab] = nm.strip()
    games = []
    for g in board["games"]:
        kick = pd.Timestamp(g["kick"])
        injs = {t: [dict(player=i["player"], status=i["status"] or "Not listed", pos=i["pos"], practice=i["practice"], injury=i["injury"],
                         reason=" · ".join(x for x in (i["pos"], i["injury"], i["practice"].replace(" in Practice", "").replace(" In Practice", "")) if x), gl=False)
                    for i in rows] for t, rows in (g.get("injuries") or {}).items()}
        sl = g.get("spread_home")          # nflverse: the home team's expected margin; the app uses the book's line (home -3 = favored by 3)
        games.append(dict(g, spread_home=(-sl if sl else 0.0) if sl is not None else None, home_margin=sl,
                          start=kick.tz_convert("UTC").isoformat().replace("+00:00", "Z"), tip=kick.strftime("%-I:%M %p"),
                          home_name=full.get(g["home"], g["home"]), away_name=full.get(g["away"], g["away"]),
                          injuries=injs, defense={t: {lab: dict(v=x.get("v"), r=x.get("r"), v10=x.get("v4"), r10=x.get("r4")) for lab, x in d.items()}
                                                  for t, d in (g.get("defense") or {}).items()},
                          impact=[], books=None, lines=sum(1 for p in props if p["game_id"] == g["id"])))
    at = pd.Timestamp(res.get("at")) if res.get("at") else None
    nb = dict(date=str(today_et()), season=S, week=board["week"], injury_report=dict(time=f"week {board['week']} final report"),
              games=games, props=props, calib={}, teams={}, defense={}, skipped=skipped, credits_left=res.get("credits_left"),
              scan_file=res.get("file"), lines_built=at.tz_convert(ET).strftime("%a %b %-d, %-I:%M %p ET") if at is not None else None)
    try:
        nb["teams"] = _teams(board, pgS, sched, S, inj_by_team, full) if pgS is not None else {}
    except Exception as e:
        nb["teams_error"] = f"{type(e).__name__}: {str(e)[:200]}"; log(f"team pages failed: {nb['teams_error']}")
    try:
        nb["defense"] = _defense(S, pd.Timestamp(today_et()))
    except Exception as e:
        nb["defense"] = dict(teams={}, league={}, games={}, metrics=[]); log(f"defense board failed: {type(e).__name__}: {e}")
    try:
        nb["corr"] = slip_corr(props, k_top=80, log=log)   # every line: a QB and his receivers are rarely the most decisive lines
    except Exception as e:
        nb["corr"] = dict(error=f"{type(e).__name__}: {str(e)[:200]}"); log(f"slip links failed: {nb['corr']['error']}")
    rec = PRO.record()
    data = dict(sport="nfl", built=dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"), built_et=now_et.strftime("%a %b %-d, %-I:%M %p ET"),
                board=nb, changes=None, record=rec, lab=[x for x in (PRO.lab() or []) if str(x.get("sport", "")).lower() == "nfl"],
                news=[x for x in (PRO.news() or []) if str(x.get("sport", "")).lower() == "nfl"], credits_left=res.get("credits_left"))
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for name, obj in (("data.json", data), ("players.json", dict(nba=players, calib={})), ("cards.json", dict(nba=cards, nfl={}))):
        (OUT_DIR / name).write_text(json.dumps(obj, separators=(",", ":"), default=str))
    log("wrote " + ", ".join(f"{n} ({(OUT_DIR / n).stat().st_size / 1024:.0f} KB)" for n in ("data.json", "players.json", "cards.json"))
        + f" in {time.time() - t0:.0f}s")
    return data


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--hours", type=float, default=3.0, help="pull lines for games starting within this many hours")
    ap.add_argument("--credits", type=int, default=8, help="credit cap for the pull (1 credit per stat per game)")
    ap.add_argument("--reuse-lines", action="store_true", help="free: the newest saved NFL scan's lines")
    ap.add_argument("--cards", type=int, default=None, help="write-up cards for the first N lines only")
    a = ap.parse_args(argv)
    build(a.hours, a.credits, a.reuse_lines, a.cards)


if __name__ == "__main__":
    main()
