"""The board: every number the app needs for the next games, precomputed by the same code the CLI runs.

python -m pickcheck.board                       # NBA (today + tomorrow), NFL (next 4 days), Premier League (next 4 days)
python -m pickcheck.board --sports nba --days 1
Writes app/board.json. The app turns any line typed in into a chance with the same rules as the CLI: the full simulated
distribution of every player stat is stored, plus each game's score distributions, the calibrations and the backtest
records, so nothing is re-estimated in the browser.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import math
import time
import traceback

import numpy as np
import pandas as pd

from .common import ET, ROOT, YES_AT, load_cal, today_et

OUT = ROOT / "app" / "board.json"


# ---------------------------------------------------------------- helpers
def clean(x):
    """JSON-safe copy: numpy scalars to Python, NaN/inf to None, tuples to lists."""
    if isinstance(x, dict):
        return {str(k): clean(v) for k, v in x.items()}
    if isinstance(x, (list, tuple)):
        return [clean(v) for v in x]
    if isinstance(x, np.ndarray):
        return [clean(v) for v in x.tolist()]
    if isinstance(x, (np.integer,)):
        return int(x)
    if isinstance(x, (np.floating, float)):
        v = float(x)
        return None if not math.isfinite(v) else v
    if isinstance(x, (np.bool_,)):
        return bool(x)
    if isinstance(x, (pd.Timestamp, dt.date, dt.datetime)):
        return x.isoformat()
    return x


def r3(x):
    try:
        v = float(x)
    except (TypeError, ValueError):
        return None
    return None if not math.isfinite(v) else round(v, 3)


def pmf(values):
    """Integer distribution of simulated values as exact counts: {o: first value, p: [simulations landing on o, o+1, ...]}.
    The app divides by the total, so its chances match the CLI's to the simulation."""
    a = np.round(np.asarray(values, float)).astype(int)
    lo = int(a.min())
    return dict(o=lo, p=[int(v) for v in np.bincount(a - lo)])


def dist_pmf(ks, p, tail=1e-5):
    ks = np.asarray(ks); p = np.asarray(p, float)
    keep = p > tail
    return dict(o=int(ks[keep].min()), p=[round(float(v), 6) for v in p[int(np.argmax(keep)):len(p) - int(np.argmax(keep[::-1]))]])


def sections(v, drop=("Line vs",)):
    """A verdict's sections as plain [title, rows] with line-dependent rows removed (the app computes those)."""
    out = []
    for title, rows in v.sections:
        rr = []
        for row in rows:
            if isinstance(row, (tuple, list)) and len(row) == 2:
                if any(str(row[0]).startswith(d) for d in drop):
                    continue
                rr.append([str(row[0]), str(row[1])])
            else:
                rr.append(str(row))
        out.append([title, rr])
    return out


def checks(v):
    return [[c.level, c.text] for c in v.checks]


def say(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)


# ---------------------------------------------------------------- NBA
def nba(days=2, min_floor=10.0):
    from .nba import analytics as NA, check as NC, data as ND, props as NP
    sched = ND.schedule()
    now = pd.Timestamp.now(tz=ET)
    sched["tip"] = pd.to_datetime(sched.game_date_time, utc=True).dt.tz_convert(ET)
    s = sched[(sched.tip > now) & (sched.tip.dt.date < today_et() + dt.timedelta(days=days))].sort_values("tip")
    games, players, dvp = [], [], {}
    cal = load_cal("nba_props")
    XL = {"vt_fga": "shot-attempt trend", "vt_3pa": "3PA trend", "l5": "recent assist form", "opp_missing": "depleted opponent"}
    for g in s.itertuples():
        h, a = g.home_abbreviation, g.away_abbreviation
        gdate = str(pd.Timestamp(g.date).date())
        gid = str(g.game_id)
        try:
            NC.CAPTURE = {}
            v = NC.check_game("moneyline", h, opp=a, date=gdate)
            C = NC.CAPTURE["C"]
        except (Exception, SystemExit) as e:
            say("NBA game failed", a, "@", h, repr(e)); continue
        finally:
            NC.CAPTURE = None
        E = NP._memo(("engine", gdate), lambda: NP.Engine(gdate))
        inj, not_in, src = NP._memo(("inj", gdate), lambda: NC.injuries_for(pd.Timestamp(gdate).date()))
        names = {ND.norm(n): n for n in E.last.athlete_display_name}
        inj_rows = {t: [[names.get(k[1], k[1]), st, why] for k, (st, why) in inj.items() if k[0] == t] for t in (h, a)}
        games.append(dict(id=gid, tip=g.tip.isoformat(), date=gdate, home=h, away=a, mm=r3(C.mu_m_model), mt=r3(C.mu_t_model),
                          sec=sections(v), checks=checks(v), inj=inj_rows, inj_src=src, not_in=sorted(t for t in not_in if t in (h, a))))
        for pos in ("G", "F", "C", "PG", "SG", "SF", "PF", "G-F", "F-C", "F-G", "C-F"):
            if pos in dvp or not any(p_ == pos for (_, p_) in E.dvp_st):
                continue
            dvp[pos] = {t: [r3(NA.dvp_live(E.dvp_st, E.dvp_lg, t, pos)[k]) for k in NP.STATS] for t in sorted({t for t, p_ in E.dvp_st if p_ == pos})}
        for team in (h, a):
            L = E.last
            cand = L[(L.team == team) & ((pd.Timestamp(gdate) - L.date).dt.days <= 30)]
            for pid in cand.index:
                st_ = E.pst.get(pid)
                if not st_ or st_["md"] <= 0 or st_["mn"] / st_["md"] < min_floor:
                    continue
                name = L.loc[pid].athlete_display_name
                status = inj.get((team, ND.norm(name)), (None, ""))
                if status[0] == "Out":
                    continue
                NP.CAPTURE = {}
                try:
                    pv = NP.check_prop(name, "pts", "over", 0.5, date=gdate)
                    cap = dict(NP.CAPTURE)
                except (Exception, SystemExit) as e:
                    say("NBA prop failed", name, repr(e)); continue
                finally:
                    NP.CAPTURE = None
                if cap.get("pid") != pid:
                    continue
                players.append(_nba_player(cap, pv, E, gid, gdate, cal, XL, NP))
        say(f"NBA {a} @ {h}: {sum(p['g'] == gid for p in players)} players")
    rec = {k: dict(bands=v_.get("bands"), n=v_.get("n_test"), brier=v_.get("brier_cal") if v_.get("platt") else v_.get("brier_raw"),
                   coin=v_.get("brier_coin"), mae=v_.get("mae_model"), mae_avg=v_.get("mae_avg"))
           for k, v_ in cal.get("stats", {}).items()}
    gc = load_cal("nba_game")
    box = None
    for (k, d0), E_ in [(k_, v_) for k_, v_ in NP._MEMO.items() if isinstance(k_, tuple) and k_[0] == "engine"]:
        last = E_.d.date.max()
        box = str(last.date()) if box is None or str(last.date()) > box else box
    return dict(games=games, players=players, dvp=dvp, stats=NP.STATS, combos=NP.COMBOS, label=NP.LABEL, box_through=box,
                blend=gc.get("blend"), model_only=gc.get("model_only"),
                record=dict(props=rec, spread=gc.get("spread"), total=gc.get("total"), moneyline=gc.get("moneyline"),
                            model_vs_line=gc.get("model_vs_line"), model_vs_total=gc.get("model_vs_total")))


def _nba_player(cap, pv, E, gid, gdate, cal, XL, NP):
    sims, rec, K2, mw = cap["sims"], cap["rec"], cap["K2"], cap.get("mw") or {}
    xs = {}
    for k, v_ in (cap.get("xr") or {}).items():
        for f_, b_ in v_.get("keep", {}).items():
            val = (cap.get("xvals") or {}).get(k, {}).get(f_, 1.0)
            if val is None or not np.isfinite(val) or val <= 0:
                continue
            m_ = float(val ** b_)
            if abs(m_ - 1) >= 0.005:
                xs.setdefault(k, []).append([XL.get(f_, f_), r3(m_)])
    stats = {}
    for k in NP.STATS + list(NP.COMBOS):
        sm = sims[k]
        parts = NP.COMBOS.get(k) or [k]
        d = pmf(sm)
        d.update(mean=r3(sm.mean()), med=float(np.median(sm)), p10=float(np.percentile(sm, 10)), p90=float(np.percentile(sm, 90)),
                 r36=r3(sum(rec["rate_" + q] for q in parts) * 36), f=r3(np.mean([rec["f_" + q] for q in parts])),
                 mult=r3(np.prod([cap["rate_mult"][q] for q in parts]) ** (1 / len(parts))),
                 platt=(cal.get("stats", {}).get(k) or {}).get("platt"))
        stats[k] = d
    pid = cap["pid"]
    P_ = E.d[(E.d.pid == pid) & E.d.played].sort_values("date")
    tb = E.tb[E.tb.team == cap["team"]].sort_values("date")
    b2b = set(tb[(tb.date - tb.date.shift()).dt.days == 1].game_id)
    num = lambda r_, c_: float(pd.to_numeric(r_.get(c_, 0), errors="coerce") or 0)
    log = [[f"{r_.date:%Y-%m-%d}", r_.opp, int(r_.home), round(float(r_["min"]), 1)] + [num(r_, k) for k in NP.STATS]
           + [num(r_, "field_goals_attempted"), num(r_, "three_point_field_goals_attempted"), num(r_, "free_throws_attempted"),
              int(r_.game_id in b2b), int(r_.season == E.season)] for _, r_ in P_.tail(25).iterrows()]
    opp = cap["opp"]
    vs = [[f"{r_.date:%Y-%m-%d}", round(float(r_["min"]), 1)] + [num(r_, k) for k in NP.STATS] for _, r_ in P_[P_.opp == opp].tail(4).iterrows()]
    mins = cap["mins"]
    sec = {t: rows for t, rows in sections(pv)}
    status = cap.get("status") or (None, "")
    return clean(dict(
        id=str(pid), name=cap["name"], team=cap["team"], opp=opp, home=bool(cap["home"]), pos=cap["pos"], g=gid, date=gdate,
        status=status[0], reason=status[1], starter=bool(cap.get("starter")),
        min=dict(proj=r3(rec["min_proj"] + E.K["min_bias"] + cap["min_adj"]), base=r3(rec["min_proj"]), adj=r3(cap["min_adj"]),
                 sd=r3(K2["min_sd"]), sim_mean=r3(np.mean(mins)), notes=cap.get("notes"), miss=[[n, r3(m)] for n, m in cap.get("miss") or []],
                 flags={k: r3(v_) for k, v_ in (cap.get("mflags") or {}).items()}, exp_margin=r3(cap.get("exp_margin"))),
        dvp={k: r3(v_) for k, v_ in (cap.get("dvp") or {}).items()}, dvpw={k: r3((mw.get(k) or {}).get("dvp", 0)) for k in NP.STATS},
        pace=dict(ratio=r3(cap["pace"]["ratio"]), exp=r3(cap["pace"]["exp"]), team=r3(cap["pace"]["team"]),
                  w={k: r3((mw.get(k) or {}).get("pace", 0)) for k in NP.STATS}),
        x=xs, st=stats, log=log, vs=vs, an=sec.get("Analytics", []), checks=checks(pv)))


# ---------------------------------------------------------------- NFL
NFL_MK = {"QB": ["pass_yds", "rush_yds"], "RB": ["rush_yds", "rec_yds", "rec"], "WR": ["rec_yds", "rec"], "TE": ["rec_yds", "rec"], "FB": ["rush_yds"]}


def nfl(days=4):
    from .nfl import check as FC, data as FD, game as FG, props as FP
    from . import teams as T
    g = FG.fix_teams(FD.games(), ["home_team", "away_team"])
    g["kick"] = pd.to_datetime(g.gameday.astype(str) + " " + g.gametime.astype(str)).dt.tz_localize(ET)
    now = pd.Timestamp.now(tz=ET)
    up = g[(g.kick > now) & (g.kick.dt.date < today_et() + dt.timedelta(days=days)) & g.home_score.isna()].sort_values("kick")
    games, players = [], []
    yp = load_cal("nfl_yards_platt"); yc = load_cal("nfl_yards")
    for r in up.itertuples():
        h, a = r.home_team, r.away_team
        date = str(pd.Timestamp(r.gameday).date())
        try:
            FC.CAPTURE = {}
            v = FC.check_game("moneyline", h, opp=a, date=date)
            cap = dict(FC.CAPTURE)
        except (Exception, SystemExit) as e:
            say("NFL game failed", a, "@", h, repr(e)); continue
        finally:
            FC.CAPTURE = None
        C = cap["C"]
        gid = str(r.game_id)
        games.append(dict(id=gid, kick=r.kick.isoformat(), date=date, week=int(r.week), home=h, away=a, m=dist_pmf(C.ks, C.pm), t=dist_pmf(C.tk, C.pt),
                          mu_m=r3(C.mu_m), mu_t=r3(C.mu_t), sd_team=r3(C.sd_team), mm=r3(C.mu_m_model), mt=r3(C.mu_t_model),
                          spread_line=r3(C.spread_line), total_line=r3(C.total_line), mode=C.mode, wshift=r3(cap.get("wshift") or 0),
                          wnote=cap.get("wnote"), sec=sections(v), checks=checks(v)))
        # players: skill players with recent volume on each team
        for team in (h, a):
            for name, pos in _nfl_roster(FP, team):
                rec = dict(name=name, team=team, opp=a if team == h else h, home=team == h, pos=pos, g=gid, date=date, mk={}, checks=[])
                for stat in NFL_MK.get(pos, []):
                    FP.CAPTURE = {}
                    try:
                        pv = FP.check_prop(name, stat, "over", 0.5, date=date)
                        c_ = dict(FP.CAPTURE)
                    except (Exception, SystemExit) as e:
                        continue
                    finally:
                        FP.CAPTURE = None
                    if not c_ or c_.get("team") != team:
                        continue
                    mk, rr, sm = c_["mk"], c_["r"], c_["sm"]
                    grp = ("rushyd_QB" if pos == "QB" else "rushyd_RB") if mk == "rushyd" else mk
                    d = pmf(sm)
                    d.update(mean=r3(sm.mean()), med=float(np.median(sm)), p10=float(np.percentile(sm, 10)), p90=float(np.percentile(sm, 90)),
                             wf=r3(c_["wf"]), wnote=c_.get("wnote"), xf=r3(c_["xf"]), x=[[k, r3(m)] for k, m in c_.get("xused") or []],
                             xnotes=c_.get("xnotes"), platt=(yp.get(grp) or {}).get("platt") if (yp.get(grp) or {}).get("use") else None, grp=grp,
                             sec={t: rows for t, rows in sections(pv) if t == "Analytics"})
                    rec["mk"][mk] = d
                    rec["id"] = str(c_["pid"]); rec["name"] = c_["name"]
                    rec["vol"] = {k: r3(rr.get(k)) for k in ("mu_tgt", "tgt_share", "v_tgt", "mu_car", "car_share", "v_car", "mu_att", "catch", "ypr", "ypc",
                                                            "comp", "ypcomp", "o_def_ypt", "o_def_ypc", "o_def_ypa", "spread", "total")}
                    rec["checks"] = checks(pv)
                if not rec["mk"]:
                    continue
                try:
                    tv = FP.check_prop(rec["name"], "atd", "over", 0.5, date=date)
                    rec["td"] = dict(p=r3(tv.p_win), sec=sections(tv))
                except (Exception, SystemExit):
                    pass
                rec["log"] = _nfl_log(FP, rec.get("id"))
                players.append(clean(rec))
        say(f"NFL {a} @ {h}: {sum(p['g'] == gid for p in players)} players")
    gc = load_cal("nfl_game").get("cal", {})
    S = FP.ND.current_season()
    pg = FP._MEMO.get(("ypg", S))
    thru = int(pg[pg.season == S].week.max()) if pg is not None and len(pg) else None
    return dict(games=games, players=players, stats_through=thru,
                record=dict(props={k: dict(bands=v_.get("bands"), summary=v_.get("summary")) for k, v_ in yc.items()},
                            td=load_cal("nfl_td"), spread=gc.get("spread"), total=gc.get("total"), moneyline=gc.get("moneyline"),
                            model_vs_line=gc.get("model_vs_line"), model_vs_total=gc.get("model_vs_total")))


def _nfl_roster(FP, team):
    """(name, position) of the team's skill players with recent volume, from this season's weekly stats."""
    S = FP.ND.current_season()
    if ("ypg", S) not in FP._MEMO:      # load the season tables once through a real check
        try:
            FP.check_prop("Patrick Mahomes", "pass_yds", "over", 250.5)
        except (Exception, SystemExit):
            pass
    pg = FP._MEMO.get(("ypg", S))
    if pg is None:
        return []
    x = pg[(pg.season == S) & (pg.team == team)]
    if x.empty:
        return []
    last_wk = x.week.max()
    recent = x[x.week >= last_wk - 3]
    out = []
    for pid, grp in recent.groupby("player_id"):
        pos = grp.position.iloc[-1]
        if pos not in NFL_MK or grp.week.max() < last_wk - 1:
            continue
        att = grp.get("attempts", pd.Series(0)).mean(); tgt = grp.get("targets", pd.Series(0)).mean(); car = grp.get("carries", pd.Series(0)).mean()
        if (pos == "QB" and att >= 15) or (pos in ("RB", "FB") and (car >= 4 or tgt >= 2.5)) or (pos in ("WR", "TE") and tgt >= 2.5):
            out.append((grp.player_display_name.iloc[-1], pos))
    return out


def _nfl_log(FP, pid):
    S = FP.ND.current_season()
    pg = FP._MEMO.get(("ypg", S))
    if pg is None or pid is None:
        return []
    x = pg[(pg.player_id == pid) & (pg.season == S)].sort_values("week")
    cols = ["targets", "receptions", "receiving_yards", "carries", "rushing_yards", "attempts", "passing_yards"]
    return [[int(r.week), r.opponent_team] + [float(pd.to_numeric(getattr(r, c, 0), errors="coerce") or 0) for c in cols] for r in x.itertuples()]


# ---------------------------------------------------------------- Soccer (Premier League)
def soccer(days=4):
    from .soccer import check as SC, data as SD, players as SP, stats as ST
    from .soccer import model as SM
    f = SD.fixtures()
    f = f[f.Div == "E0"].copy()
    f["date"] = pd.to_datetime(f.date)
    f = f[(f.date.dt.date >= today_et()) & (f.date.dt.date < today_et() + dt.timedelta(days=days))].sort_values(["date", "Time"])
    matches = []
    scal = load_cal("soccer_stats").get("stats", {})
    for _, fx in f.iterrows():
        try:
            X = SC.match_model(fx)
            v = SC.check_match("win", fx.home, fx.away, date=str(fx.date.date()))
        except (Exception, SystemExit) as e:
            say("soccer match failed", fx.home, fx.away, repr(e)); continue
        M = np.asarray(X["M"], float)
        n = min(M.shape[0], 10)
        st = {}
        for s_ in ("corners", "cards", "shots", "sot"):
            try:
                E = ST.expected(s_, fx)
            except Exception:
                E = None
            if E is None:
                continue
            c = scal.get(s_, {})
            st[s_] = dict(lh=r3(E["lh"]), la=r3(E["la"]), r=r3(min(c.get("r", 50.0), 1e4)), rt=r3(min(c.get("r_total", c.get("r", 50.0)), 1e4)), ref=E.get("ref_note"))
        matches.append(clean(dict(home=fx.home, away=fx.away, date=str(fx.date.date()), time=str(fx.get("Time", "")), ref=str(fx.get("Referee", "") or ""),
                                  M=[[round(float(M[i, j]), 5) for j in range(n)] for i in range(n)], lh=r3(X["lh"]), la=r3(X["la"]),
                                  lh0=r3(X["lh0"]), la0=r3(X["la0"]), mkt=[r3(X["mH"]), r3(X["mD"]), r3(X["mA"]), r3(X["mO"])] if X["mH"] is not None else None,
                                  mode=X["mode"], stats=st, sec=sections(v), checks=checks(v))))
        say(f"Soccer {fx.home} v {fx.away}")
    # player props for the gameweek(s) in the window
    b = SP.bootstrap()
    gws = sorted({e["id"] for e in b["events"] if (e.get("is_current") and not e.get("finished")) or e.get("is_next")})
    pl = []
    for gw in gws:
        try:
            S_ = SP.slate(gw)
        except Exception as e:
            say("soccer slate failed", gw, repr(e)); continue
        if S_.empty:
            continue
        S_["ko"] = pd.to_datetime(S_.kickoff, utc=True)
        S_ = S_[(S_.ko > pd.Timestamp.now(tz="UTC")) & (S_.ko.dt.tz_convert(ET).dt.date < today_et() + dt.timedelta(days=days))]
        names = SP.fd_names(b)
        for r_ in S_.to_dict("records"):
            r_ = {k: v_ for k, v_ in r_.items() if k != "ko"}
            r_["fd_team"], r_["fd_opp"] = names.get(r_["team"]), names.get(r_["opp"])
            pl.append(clean(r_))
    sc = load_cal("soccer")
    return dict(matches=matches, players=pl, record=dict(match=dict(bands_1x2=sc.get("bands_1x2"), bands_ou=sc.get("bands_ou"), bands_btts=sc.get("bands_btts_fit") or sc.get("bands_btts"),
                                                                    n=sc.get("n"), w_1x2=sc.get("w_1x2"), model_vs_market=sc.get("model_vs_market")),
                                                         stats={k: dict(bands_total=v_.get("bands_total"), bands_team=v_.get("bands_team"), brier_total=v_.get("brier_total"),
                                                                        brier_total_flat=v_.get("brier_total_flat"), n=v_.get("n_test")) for k, v_ in scal.items()},
                                                         players=load_cal("soccer_players")))


# ---------------------------------------------------------------- main
def build(sports=("nba", "nfl", "soccer"), days=None):
    out = dict(built=pd.Timestamp.now(tz=ET).isoformat(timespec="minutes"), yes_at=YES_AT)
    win = dict(nba=2, nfl=4, soccer=4)
    for sp in sports:
        t0 = time.time()
        try:
            out[sp] = {"nba": nba, "nfl": nfl, "soccer": soccer}[sp](days or win[sp])
            say(f"{sp} done in {time.time() - t0:.0f}s")
        except Exception as e:
            traceback.print_exc()
            out[sp] = dict(error=f"{e.__class__.__name__}: {e}")
    return out


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--sports", default="nba,nfl,soccer")
    ap.add_argument("--days", type=int)
    ap.add_argument("--out", default=str(OUT))
    a = ap.parse_args()
    B = build(tuple(s.strip() for s in a.sports.split(",") if s.strip()), a.days)
    from pathlib import Path
    p = Path(a.out); p.parent.mkdir(parents=True, exist_ok=True)
    if p.exists():                       # keep sports not rebuilt this run
        try:
            old = json.loads(p.read_text())
            for k in ("nba", "nfl", "soccer"):
                if k not in B and k in old:
                    B[k] = old[k]
        except Exception:
            pass
    p.write_text(json.dumps(clean(B), separators=(",", ":"), allow_nan=False))
    say(f"wrote {p} ({p.stat().st_size / 1e6:.2f} MB)")
