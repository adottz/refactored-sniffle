"""Pickcheck NFL: the data behind the NFL app (app/nfl/), the same layout as Pickcheck Pro, for this week's NFL games.

    python -m pickcheck.pro_nfl --hours 3 --credits 8     # fresh lines for games starting within 3 hours
                                                          # (1 credit per stat per game: 4 per game, plus 1 per game
                                                          # for anytime touchdowns; --td-credits caps those, 0 = none)
    python -m pickcheck.pro_nfl --reuse-lines             # free: the newest saved NFL scan's lines, re-run on the model now
    python -m pickcheck.pro_nfl --week                    # free, between game days: the coming games with matchups, injuries,
                                                          # weather and team pages, no player lines (it stops when saved
                                                          # lines still have games to come, so it can't replace a live board)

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
from . import odds as O
from .common import ROOT, american_to_prob, load_cal, today_et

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


def _calib(pos, leans=None):
    """The model's own calibration per market (pickcheck.nfl.props), only the ones it actually applies, with the shared
    lean against the books folded in (pickcheck.lean)."""
    from . import lean as LN
    pl, cc = load_cal("nfl_yards_platt") or {}, load_cal("nfl_counts") or {}
    out = {}
    for stat, grp in (("pass_yds", "passyd"), ("rec_yds", "recyd"), ("rec", "rec"),
                      ("rush_yds", "rushyd_QB" if pos == "QB" else "rushyd_RB")):
        if (pl.get(grp) or {}).get("use"):
            out[stat] = list(pl[grp]["platt"])
    for stat, mk in (("pass_att", "att"), ("completions", "comp"), ("rush_att", "car")):
        if (cc.get(mk) or {}).get("use_platt"):
            out[stat] = list(cc[mk]["platt"])
    for stat, x in (leans or {}).items():
        c = LN.compose(out.get(stat), x.get("lean"))
        if c:
            out[stat] = c
    return out


def _check(NP, name, stat, line):
    """One model check with the simulation captured: (verdict, capture)."""
    from . import lean as LN
    NP.CAPTURE = {}
    try:
        with LN.off():                  # raw here: the shared lean is measured on the whole slate, then taken out
            v = NP.check_prop(name, stat, "over", line)
        return v, dict(NP.CAPTURE)
    finally:
        NP.CAPTURE = None


def _saved(td, log):
    """Every saved NFL scan with games that haven't started (yards: nfl_YYYYMMDD_HHMM.json; touchdowns: nfl_td_*.json),
    merged so a later pull of the same line wins. Free: a morning pull of some games plus an afternoon pull of others
    both stay on the board."""
    pat = "nfl_td_*.json" if td else "nfl_[0-9]*.json"
    files = sorted(glob.glob(str(ROOT / "logs" / "scans" / pat)))     # names sort by pull time
    now = pd.Timestamp.now(tz="UTC")
    rows, used, last = {}, [], None
    for f in files:
        try:
            res = json.loads(open(f).read())
        except Exception:
            continue
        live = [r for r in res.get("rows", []) if r.get("start") and pd.Timestamp(r["start"]) > now]
        if not live:
            continue
        used.append(f)
        last = res
        for r in live:
            rows[(r.get("game"), r.get("player"), r.get("stat"))] = dict(r, pulled=res.get("at"))
    out = dict(last or {}, rows=list(rows.values()), file=used[-1] if used else None, files=used)
    if td:
        out.setdefault("skipped", [])
    log(f"reusing {len(used)} saved {'touchdown ' if td else ''}scan file(s): {len(rows)} lines for games not started yet"
        + (f" ({', '.join(f.rsplit('/', 1)[-1] for f in used)})" if used else ""))
    return out


def _lines(hours, credits, reuse, log):
    """Posted lines: a fresh pull (1 credit per stat per game) or every saved NFL scan with games still to come (free)."""
    if reuse:
        res = _saved(False, log)
        if not res["files"]:
            raise SystemExit("no saved NFL scan to reuse: run with --hours and --credits")
        res.setdefault("skipped", [])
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


def _td_lines(hours, credits, reuse, log):
    """Anytime-touchdown lines (player_anytime_td, 1 credit per game) with the market's chance for 'scores'.
    Books that post Yes and No give a no-vig chance; a Yes-only price is divided by the median Yes+No total of the
    books that post both in this pull (1.10 if fewer than three do), flagged one_sided."""
    if reuse:
        return _saved(True, log)
    if credits <= 0:
        return dict(rows=[], file=None)
    now = dt.datetime.now(dt.timezone.utc)
    evs = [e for e in O.events("nfl") if now < dt.datetime.fromisoformat(e["commence_time"].replace("Z", "+00:00")) <= now + dt.timedelta(hours=hours)]
    rows, spent, left = [], 0, None
    for ev in sorted(evs, key=lambda e: e["commence_time"]):
        url = f"{O.API}/sports/{O.SPORT['nfl']}/events/{ev['id']}/odds"
        params = {"regions": "us", "markets": "player_anytime_td", "oddsFormat": "american"}
        if spent + 1 > credits and not O.is_cached(url, params):
            log(f"TD lines: skipped {ev['away_team']} @ {ev['home_team']} (credit cap {credits})")
            continue
        try:
            d, l, fresh = O._get(url, params)
        except RuntimeError as e:
            log(f"TD lines {ev['away_team']} @ {ev['home_team']}: {e}")
            continue
        if fresh:
            spent += 1
            left = l
            O._snapshot("nfl", ev, "player_anytime_td", d)
        per = {}
        for b in d.get("bookmakers", []):
            if b["title"] in O.EXCHANGES:
                continue
            for m in b.get("markets", []):
                if m["key"] != "player_anytime_td":
                    continue
                by = {}
                for o in m["outcomes"]:
                    by.setdefault(o.get("description", ""), {})[o["name"].lower()] = o["price"]
                for name, x in by.items():
                    if "yes" in x and name:
                        per.setdefault(name, []).append((american_to_prob(x["yes"]), american_to_prob(x["no"]) if "no" in x else None))
        pairs = [y + n for v in per.values() for y, n in v if n is not None and 0.97 <= y + n <= 1.45]
        R = float(np.median(pairs)) if len(pairs) >= 3 else 1.10
        for name, v in per.items():
            two = [y / (y + n) for y, n in v if n is not None and 0.97 <= y + n <= 1.45]
            mk = float(np.median(two)) if two else float(np.median([y / R for y, _ in v]))
            rows.append(dict(game=f"{ev['away_team']} @ {ev['home_team']}", start=ev["commence_time"], player=name, stat="atd", line=0.5,
                             books=len(v), market=round(min(max(mk, 0.01), 0.99), 4), one_sided=not two, margin=round(R, 3)))
    out = dict(sport="nfl", market="player_anytime_td", at=now.isoformat(timespec="seconds"), rows=rows, credits_spent=spent, credits_left=left)
    p = ROOT / "logs" / "scans" / f"nfl_td_{now:%Y%m%d_%H%M}.json"
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(out, indent=1))
    out["file"] = str(p)
    log(f"TD lines: {len(rows)} players in {len(evs)} games, {spent} credits; saved {p.name}")
    return out


def _opp_table(S, pg):
    """Per player-game opportunity from play-by-play (seasons S-1 and S): target share, air-yards share, WOPR, carry
    share, red-zone (inside 20) and inside-10 looks, touchdowns scored, and snap share (from the weekly snap counts)."""
    cols = ["season", "week", "season_type", "game_id", "posteam", "play_type", "yardline_100", "air_yards", "receiver_player_id",
            "rusher_player_id", "two_point_attempt", "td_player_id", "td_team", "rush_touchdown", "pass_touchdown"]
    parts = [pd.read_parquet(ROOT / "data" / "nfl" / f"pbp_{y}.parquet", columns=cols) for y in (S - 1, S) if (ROOT / "data" / "nfl" / f"pbp_{y}.parquet").exists()]
    d = pd.concat(parts, ignore_index=True)
    d = d[(d.season_type == "REG") & (d.two_point_attempt != 1)]
    k = ["season", "week", "game_id", "posteam"]
    tg = d[(d.play_type == "pass") & d.receiver_player_id.notna()].assign(ay=lambda x: x.air_yards.fillna(0), rz=lambda x: (x.yardline_100 <= 20).astype(int), i10=lambda x: (x.yardline_100 <= 10).astype(int))
    rs = d[(d.play_type == "run") & d.rusher_player_id.notna()].assign(rz=lambda x: (x.yardline_100 <= 20).astype(int), i10=lambda x: (x.yardline_100 <= 10).astype(int))
    pt = tg.groupby(k + ["receiver_player_id"]).agg(tgt=("ay", "size"), ay=("ay", "sum"), rz_t=("rz", "sum"), i10_t=("i10", "sum")).reset_index().rename(columns={"receiver_player_id": "pid"})
    pr = rs.groupby(k + ["rusher_player_id"]).agg(car=("rz", "size"), rz_c=("rz", "sum"), i10_c=("i10", "sum")).reset_index().rename(columns={"rusher_player_id": "pid"})
    P = pt.merge(pr, on=k + ["pid"], how="outer").fillna(0)
    td = d[((d.rush_touchdown == 1) | (d.pass_touchdown == 1)) & d.td_player_id.notna() & (d.td_team == d.posteam)]
    tdp = td.groupby(k + ["td_player_id"]).size().rename("td").reset_index().rename(columns={"td_player_id": "pid"})
    P = P.merge(tdp, on=k + ["pid"], how="outer").fillna(0)
    Tm = tg.groupby(k).agg(T_tgt=("ay", "size"), T_ay=("ay", "sum")).reset_index().merge(rs.groupby(k).agg(T_car=("rz", "size")).reset_index(), on=k, how="outer").fillna(0)
    P = P.merge(Tm, on=k, how="left")
    P["tsh"] = np.where(P.T_tgt > 0, P.tgt / P.T_tgt, np.nan)
    P["aysh"] = np.where(P.T_ay > 0, P.ay / P.T_ay, np.nan)
    P["wopr"] = 1.5 * P.tsh.fillna(0) + 0.7 * P.aysh.fillna(0)
    P["csh"] = np.where(P.T_car > 0, P.car / P.T_car, np.nan)
    P["rz"] = P.rz_t + P.rz_c
    P["i10"] = P.i10_t + P.i10_c
    if pg is not None and "offense_snaps" in pg:
        sn = pg[["player_id", "season", "week", "team", "offense_snaps"]].copy()
        sn["T_sn"] = sn.groupby(["season", "week", "team"]).offense_snaps.transform("max")
        sn["snp"] = np.where(sn.T_sn > 0, sn.offense_snaps / sn.T_sn, np.nan)
        P = P.merge(sn[["player_id", "season", "week", "snp"]].rename(columns={"player_id": "pid"}), on=["pid", "season", "week"], how="outer")
    return P.set_index(["pid", "season", "week"]).sort_index()


DVP_STATS = {"QB": ["pass_yds", "rush_yds", "atd"], "RB": ["rush_yds", "rec_yds", "rec", "atd"], "WR": ["rec_yds", "rec", "atd"], "TE": ["rec_yds", "rec", "atd"]}


def _dvp(pg, opp, S):
    """What each defense allows to each position a game (season and last 4), ranks of 32 (1 = allows the most)."""
    x = pg[(pg.season == S)].copy()
    x["pos"] = x.position.replace({"FB": "RB", "HB": "RB"})
    x = x[x.pos.isin(DVP_STATS)]
    if opp is not None and len(opp):
        td = opp.reset_index()[["pid", "season", "week", "td"]].rename(columns={"pid": "player_id"})
        x = x.merge(td, on=["player_id", "season", "week"], how="left")
        x["atd"] = x.td.fillna(0)
    else:
        x["atd"] = np.nan
    for k, c in COL.items():
        if c in x:
            x[k] = x[c]
    out, league = {}, {}
    for pos, stats in DVP_STATS.items():
        y = x[x.pos == pos].groupby(["opponent_team", "week"])[stats].sum().reset_index()
        for st in stats:
            seas = y.groupby("opponent_team")[st].mean()
            l4 = y.sort_values("week").groupby("opponent_team").tail(4).groupby("opponent_team")[st].mean()
            rs = {t: i + 1 for i, t in enumerate(seas.sort_values(ascending=False).index)}
            r4 = {t: i + 1 for i, t in enumerate(l4.sort_values(ascending=False).index)}
            league.setdefault(pos, {})[st] = [_r(seas.mean(), 2), _r(l4.mean(), 2)]
            for t in seas.index:
                out.setdefault(t, {}).setdefault(pos, {})[st] = [_r(seas[t], 2), rs.get(t), _r(l4.get(t), 2), r4.get(t)]
    return dict(teams=out, league=league, n=int(x.opponent_team.nunique()))


def _ypg(NP, S):
    """The yardage engine's player-game table (loads it when no check has yet)."""
    if ("ypg", S) not in NP._MEMO:
        if ("yload", S) not in NP._MEMO:
            NP._refresh_current(S)
        W, SN, g, pl = NP._memo(("yload", S), lambda: NP.Y.load(2016, S, NP.DATA))
        NP._memo(("ypg", S), lambda: NP.Y.player_games(W, SN))
    return NP._MEMO[("ypg", S)]


def _pmf_counts(lam, n=6, scale=100000):
    """Poisson(lam) as integer counts per 100,000 for 0..n (the touchdown lab)."""
    from math import exp, factorial
    return [int(round(scale * exp(-lam) * lam ** k / factorial(k))) for k in range(n + 1)]


def build(hours=3.0, credits=8, reuse=False, n_cards=None, log=print, td_credits=20, links=True, week=False):
    if week:
        live = _saved(False, lambda *_: None)
        if live["files"]:
            raise SystemExit(f"{len(live['rows'])} saved lines still have games to come: use --reuse-lines (free) instead of --week")
    from .nfl import props as NP
    from .nfl import insights as NI
    t0 = time.time()
    NP.PANEL = False         # the app doesn't show the CLI's analytics panel: ~6 s a check saved
    now_et = dt.datetime.now(ET)
    board = PRO.nfl_board(log=log, from_now=week)
    if not board:
        raise SystemExit("no upcoming NFL regular-season games")
    res = dict(rows=[], skipped=[]) if week else _lines(hours, credits, reuse, log)
    tdres = dict(rows=[], file=None) if week else _td_lines(hours, td_credits, reuse, log)
    by_teams = {frozenset((g["away"], g["home"])): g for g in board["games"]}
    sched = _schedule()
    gday = dict(zip(sched.game_id, sched.gameday))
    gteam = {(r.game_id, "home"): r.home_team for r in sched.itertuples()}
    gspread = dict(zip(sched.game_id, sched.spread_line))      # nflverse: + = the home team favored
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
    from . import lean as LN
    leans = LN.measure("nfl", props)
    for r in props:
        PRO.restated(r, leans)
    if props:
        LN.save("nfl", leans)
    if props:
        log(f"{len(props)} lines on the model ({time.time() - t0:.0f}s); lean taken out: "
            + ", ".join(f"{k} {v['lean']:+.2f} ({v['n']} lines + {v['n_hist']} recent)" for k, v in leans.items()))
    S = board["season"]
    pgS = _ypg(NP, S)
    try:
        opp = _opp_table(S, pgS)
    except Exception as e:
        opp = None; log(f"opportunity table failed: {type(e).__name__}: {e}")
    posof = pgS.sort_values(["season", "week"]).groupby("player_id").position.last().to_dict() if pgS is not None else {}

    tdinfo = {}
    for row in tdres.get("rows") or []:
        ab = [T.find("nfl", x.strip()) for x in row["game"].split(" @ ")]
        g = by_teams.get(frozenset(ab)) if None not in ab else None
        try:
            o = NP._td(row["player"], None)
        except (Exception, SystemExit) as e:
            skipped.append(f"{row['player']} anytime TD: {str(e)[:90]}")
            continue
        if g is None or {o["team"], o["opp"]} != {g["away"], g["home"]}:
            skipped.append(f"{row['player']} anytime TD: the model looked at {o.get('team')} vs {o.get('opp')}, not {row['game']}")
            continue
        pid = str(o["pid"])
        tdinfo[pid] = o
        p_mod, p_mkt, lam = float(o["p"]), float(row["market"]), float(o["lam"])
        h = opp.loc[pid] if opp is not None and pid in opp.index.get_level_values(0) else None
        hs = h.loc[S] if h is not None and S in h.index.get_level_values(0) else None
        st = {_norm(i["player"]): i for i in inj_by_team.get(o["team"], [])}.get(_norm(o["name"]))
        props.append(dict(game=row["game"], start=row["start"], player=row["player"], stat="atd", line=0.5, books=row.get("books"),
                          market=p_mkt, model=p_mod, blend=0.25 * p_mod + 0.75 * p_mkt, gap=p_mod - p_mkt, verdict="YES" if p_mod >= 0.6 else "NO",
                          chance=_r(p_mod, 4), name=o["name"], pid=pid, team=o["team"], opp=o["opp"], pos=posof.get(pid, "QB" if o.get("is_qb") else ""),
                          home=o["team"] == g["home"], starter=True, status=(st or {}).get("status") or None, mean=_r(lam, 2),
                          median=1.0 if lam > np.log(2) else 0.0, p10=0.0, p90=_r(float(np.searchsorted(np.cumsum(_pmf_counts(lam)), 90000)), 0),
                          min_proj=_r(lam, 2), vol_label="expected TDs", one_sided=bool(row.get("one_sided")),
                          season_n=int(len(hs)) if hs is not None else 0, season_hits=int((hs.td >= 1).sum()) if hs is not None else 0,
                          season_avg=_r(hs.td.mean(), 2) if hs is not None and len(hs) else None, game_id=g["id"]))
    log(f"{sum(1 for r in props if r['stat'] == 'atd')} touchdown lines on the model ({time.time() - t0:.0f}s)")

    # each board player's other markets for the line lab, his game log, opportunity and inputs
    for pid in list(tdinfo):
        if pid not in caps:
            caps[pid] = {}
    for pid, cs in caps.items():
        c0 = next(iter(cs.values()), None)
        if c0 is None:          # a touchdown line only: no yardage simulation for him yet
            o = tdinfo[pid]
            try:
                v_, cap_ = _check(NP, o["name"], {"QB": "pass_yds", "RB": "rush_yds"}.get(posof.get(pid, ""), "rec_yds"), 0.5)
                cs[{v: k for k, v in NP.MK.items()}[cap_["mk"]]] = cap_
                c0 = cap_
            except (Exception, SystemExit, KeyError):
                c0 = None
        if c0 is None:
            continue
        name, pos = c0["name"], c0["pos"]
        if pid not in tdinfo:   # every player gets the touchdown model in his lab (no market without a TD line)
            try:
                tdinfo[pid] = NP._td(name, None)
            except (Exception, SystemExit):
                pass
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
        gl = []
        for x in P[P.season >= S - 1].itertuples():
            e = dict(d=str(pd.Timestamp(gday.get(x.game_id)).date()) if gday.get(x.game_id) else None, w=int(x.week), s=int(x.season), o=x.opponent_team,
                     h=int(gteam.get((x.game_id, "home")) == x.team) if gteam else None,
                     m=int(getattr(x, COL[vstat])), snaps=int(x.offense_snaps) if pd.notna(getattr(x, "offense_snaps", np.nan)) else None)
            e.update({k: int(getattr(x, c)) for k, c in COL.items()})
            sp_, hm_ = gspread.get(x.game_id), gteam.get((x.game_id, "home"))
            e["fav"] = int((sp_ > 0) == (hm_ == x.team)) if sp_ is not None and pd.notna(sp_) and sp_ != 0 and hm_ else None
            try:
                q = opp.loc[(pid, int(x.season), int(x.week))] if opp is not None else None
            except KeyError:
                q = None
            if q is not None:
                q = q.iloc[0] if isinstance(q, pd.DataFrame) else q
                _i = lambda v: int(v) if v is not None and pd.notna(v) else 0
                e.update(td=_i(q.td), atd=_i(q.td), tsh=_r(q.tsh, 3), aysh=_r(q.aysh, 3), wopr=_r(q.wopr, 3), csh=_r(q.csh, 3), rz=_i(q.rz), i10=_i(q.i10), snp=_r(q.get("snp"), 3),
                         ay=_i(q.get("ay")))
            else:
                e.update(td=0, atd=0)
            gl.append(e)
        last = gl[-15:]
        cur_g = [e for e in gl if e["s"] == S]
        def _avg(key, rows):
            v = [r.get(key) for r in rows if r.get(key) is not None]
            return _r(float(np.mean(v)), 3) if v else None
        oppsum = {k: dict(season=_avg(k, cur_g), last3=_avg(k, cur_g[-3:])) for k in ("snp", "tsh", "aysh", "wopr", "csh", "rz", "i10", "td")}

        def _ratio(nu, de, rows, d=3):      # efficiency as a ratio of sums (a 1-target game doesn't swing it)
            rows = [r for r in rows if r.get(nu) is not None and r.get(de) is not None]
            a, b = sum(r[nu] for r in rows), sum(r[de] for r in rows)
            return _r(a / b, d) if b > 0 else None
        for k, (nu, de) in {"adot": ("ay", "tgt"), "ypt": ("rec_yds", "tgt"), "catch": ("rec", "tgt"), "ypc": ("rush_yds", "rush_att"),
                            "ypa": ("pass_yds", "pass_att"), "cmp": ("completions", "pass_att")}.items():
            oppsum[k] = dict(season=_ratio(nu, de, cur_g), last3=_ratio(nu, de, cur_g[-3:]))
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
                            last=last, log=gl, opps=oppsum, td_model=[[a, str(b)] for a, b in (tdinfo[pid]["sec"][0][1] if pid in tdinfo else [])],
                            dist=dict({s: _counts(cp["sm"]) for s, cp in cs.items()}, **({"atd": _pmf_counts(tdinfo[pid]["lam"])} if pid in tdinfo else {})),
                            calib=_calib(pos, leans))
    log(f"{len(players)} players with distributions ({time.time() - t0:.0f}s)")

    cards = {}
    for r in (props if n_cards is None else props[:n_cards]):
        key = f"{r['name']}|{r['stat']}"
        if key in cards:
            continue
        if r["stat"] == "atd":
            o = tdinfo.get(r["pid"]) or {}
            P_ = players.get(r["pid"]) or {}
            os_ = P_.get("opps") or {}
            rows_ = [[a, str(b)] for a, b in (o.get("sec") or [[None, []]])[0][1]]
            rows_ += [["Red-zone looks a game (targets + carries inside the 20)", f"season {os_.get('rz', {}).get('season')}, last 3 {os_.get('rz', {}).get('last3')}"],
                      ["Inside-10 looks a game", f"season {os_.get('i10', {}).get('season')}, last 3 {os_.get('i10', {}).get('last3')}"],
                      ["Touchdowns this season", f"{r.get('season_hits')} games with a TD in {r.get('season_n')} ({r.get('season_avg')} a game)"],
                      ["Market", f"{r['market']:.0%} to score ({r.get('books')} books" + (", Yes-only prices with an estimated margin taken out)" if r.get("one_sided") else ", no-vig)")]]
            cards[key] = dict(sections=[["ANYTIME TOUCHDOWN (ledger TD engine: usage share, inside-10 share, last season's TD share x team expected points)", rows_]])
            continue
        try:
            I = NI.build(r["name"], r["stat"], "over", r["line"])
            cards[key] = dict(sections=[[t, [[a, b] for a, b in rr]] for t, rr in NI.sections(I)])
        except (Exception, SystemExit) as e:
            cards[key] = dict(error=f"{type(e).__name__}: {str(e)[:160]}")
    log(f"{len(cards)} write-up cards ({time.time() - t0:.0f}s)")

    full = {}
    for row in list(res["rows"]) + list(tdres.get("rows") or []):
        for nm in row["game"].split(" @ "):
            ab = T.find("nfl", nm.strip())
            if ab:
                full[ab] = nm.strip()
    for g in board["games"]:              # no posted lines (--week): the names from the team table
        for ab in (g["away"], g["home"]):
            full.setdefault(ab, T.full("nfl", ab))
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
    n_rep = PRO.reporter_notes("nfl", games)
    if n_rep:
        log(f"reporter notes on {n_rep} games")
    at = pd.Timestamp(res.get("at")) if res.get("at") else None
    nb = dict(date=str(today_et()), season=S, week=board["week"], injury_report=dict(time=board.get("injury_report") or f"week {board['week']} report"),
              games=games, props=props, calib={}, teams={}, defense={}, skipped=skipped, credits_left=res.get("credits_left"),
              scan_file=res.get("file"), lean=leans, lines_built=at.tz_convert(ET).strftime("%a %b %-d, %-I:%M %p ET") if at is not None else None)
    try:
        nb["teams"] = _teams(board, pgS, sched, S, inj_by_team, full) if pgS is not None else {}
    except Exception as e:
        nb["teams_error"] = f"{type(e).__name__}: {str(e)[:200]}"; log(f"team pages failed: {nb['teams_error']}")
    try:
        nb["dvp"] = _dvp(pgS, opp, S)
    except Exception as e:
        nb["dvp"] = {}; log(f"position matchups failed: {type(e).__name__}: {e}")
    nb["td_file"] = tdres.get("file")
    try:
        nb["defense"] = _defense(S, pd.Timestamp(today_et()))
    except Exception as e:
        nb["defense"] = dict(teams={}, league={}, games={}, metrics=[]); log(f"defense board failed: {type(e).__name__}: {e}")
    if links and props:
        try:
            nb["corr"] = slip_corr(props, k_top=80, log=log)   # every line: a QB and his receivers are rarely the most decisive lines
        except Exception as e:
            nb["corr"] = dict(error=f"{type(e).__name__}: {str(e)[:200]}"); log(f"slip links failed: {nb['corr']['error']}")
    else:
        nb["corr"] = {}
    rec = PRO.record()
    data = dict(sport="nfl", built=dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"), built_et=now_et.strftime("%a %b %-d, %-I:%M %p ET"),
                board=nb, changes=None, record=rec, lab=[x for x in (PRO.lab() or []) if str(x.get("sport", "")).lower() == "nfl"],
                news=[x for x in (PRO.news() or []) if str(x.get("sport", "")).lower() == "nfl"], credits_left=res.get("credits_left"))
    try:                                  # advanced stats, situations and offense-vs-defense (pickcheck.nfl_more; seconds)
        from . import nfl_more as NM
        NM.enrich(data, players, log=log)
        no = PRO.nfl_numbers()            # jersey numbers for the app's art
        for pid, x in players.items():
            x["no"] = no.get(str(pid))
        for t in (data["board"].get("teams") or {}).values():
            for x in t.get("rotation") or []:
                x["no"] = no.get(str(x.get("pid")))
        from . import books as BK
        BK.backfill(data["board"].get("props") or [], "nfl")
    except Exception as e:
        log(f"advanced NFL analytics failed: {type(e).__name__}: {str(e)[:200]}")
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for name, obj in (("data.json", data), ("players.json", dict(nba=players, calib={})), ("cards.json", dict(nba=cards, nfl={}))):
        (OUT_DIR / name).write_text(json.dumps(obj, separators=(",", ":"), default=str))
    log("wrote " + ", ".join(f"{n} ({(OUT_DIR / n).stat().st_size / 1024:.0f} KB)" for n in ("data.json", "players.json", "cards.json"))
        + f" in {time.time() - t0:.0f}s")
    try:                                  # the two-host rundown the app plays (pickcheck.show; about a minute)
        from . import show
        show.write("nfl", log=log)
    except Exception as e:
        log(f"show skipped: {type(e).__name__}: {str(e)[:160]}")
    log("next: update the app with five files beside the page: data.json, players.json, cards.json, show.json, show.mp3")
    return data


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--hours", type=float, default=3.0, help="pull lines for games starting within this many hours")
    ap.add_argument("--credits", type=int, default=8, help="credit cap for the pull (1 credit per stat per game)")
    ap.add_argument("--reuse-lines", action="store_true", help="free: the newest saved NFL scan's lines")
    ap.add_argument("--week", action="store_true", help="free: the coming week's games without player lines (between game days)")
    ap.add_argument("--cards", type=int, default=None, help="write-up cards for the first N lines only")
    ap.add_argument("--td-credits", type=int, default=20, help="credit cap for anytime-touchdown lines (1 credit per game; 0 = none)")
    ap.add_argument("--no-links", action="store_true", help="skip the slip's same-game links (minutes faster); add them later with --links-only")
    ap.add_argument("--links-only", action="store_true", help="free: add the same-game links to the last build's data.json")
    a = ap.parse_args(argv)
    if a.links_only:
        d = json.loads((OUT_DIR / "data.json").read_text())
        d["board"]["corr"] = slip_corr(d["board"].get("props") or [], k_top=80)
        (OUT_DIR / "data.json").write_text(json.dumps(d, separators=(",", ":"), default=str))
        print(f"same-game links added: {len((d['board']['corr'] or {}).get('pairs', d['board']['corr']) or [])} entries")
        return
    build(a.hours, a.credits, a.reuse_lines, a.cards, td_credits=a.td_credits, links=not a.no_links, week=a.week)


if __name__ == "__main__":
    main()
