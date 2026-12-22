"""NFL player props: receiving yards, receptions, rushing yards, passing yards (ledger yardage engine v1) and anytime TD (ledger TD engine v1).
Both engines run unchanged; this file finds the player and his game, caches each season's fits, and builds the report."""
from __future__ import annotations

import json
import os
import time

import numpy as np
import pandas as pd

from ..common import Check, Verdict, load_cal, path, platt_apply, today_et
from ..nba.data import norm
from . import data as ND
from . import td as TD
from . import yards as Y
from . import weather as WX

DATA = str(path("nfl", "x").parent)
MK = {"rec_yds": "recyd", "rec": "rec", "rush_yds": "rushyd", "pass_yds": "passyd", "pass_att": "att", "completions": "comp", "rush_att": "car"}
LABEL = {"recyd": "receiving yards", "rec": "receptions", "rushyd": "rushing yards", "passyd": "passing yards", "atd": "anytime touchdown",
         "att": "pass attempts", "comp": "completions", "car": "rushing attempts"}
COUNT = {"att": "passyd", "comp": "passyd", "car": "rushyd"}     # count markets (nfl-scout, Nov 29, 2026) and their yardage family
CAPTURE = None          # the board builder sets a dict here to receive each check's simulation and inputs
PANEL = True            # the analytics panel (CLI write-ups; ~6 s a check); the app builder turns it off
_MEMO = {}              # season / week level objects reused across checks in one process (the board runs many)


def _memo(key, fn):
    if key not in _MEMO:
        _MEMO[key] = fn()
    return _MEMO[key]


def _refresh_current(S):
    """Current-season weekly stats and snap counts refresh every 12 hours."""
    for f in (f"stats_player_week_{S}.parquet", f"snap_counts_{S}.parquet"):
        p = os.path.join(DATA, f)
        if os.path.exists(p) and time.time() - os.path.getmtime(p) > 12 * 3600:
            os.remove(p)


def _next_game(g, team, date):
    x = g[((g.home_team == team) | (g.away_team == team)) & (g.date >= pd.Timestamp(date))].sort_values("date")
    return x.iloc[0] if len(x) else None


def _find(names: pd.Series, player):
    key = norm(player)
    m = names[names.map(norm) == key]
    if m.empty:
        parts = player.split()
        if len(parts) >= 2:
            ln = norm(" ".join(parts[1:])); fi = norm(parts[0])[:1]
            m = names[names.map(lambda s: norm(" ".join(str(s).split()[1:])) == ln and norm(str(s))[:1] == fi)]
    if m.empty:
        m = names[names.map(norm).str.contains(key, regex=False)]
    return m


def _yards(player, stat, side, line, date):
    S = ND.current_season()
    if ("yload", S) not in _MEMO:
        _refresh_current(S)
    W, SN, g, pl = _memo(("yload", S), lambda: Y.load(2016, S, DATA))
    g["date"] = pd.to_datetime(g.gameday)
    pg = _memo(("ypg", S), lambda: Y.player_games(W, SN))
    tg = _memo(("ytg", S), lambda: Y.team_games(pg, g))
    cur = pg[pg.season.isin([S - 1, S])]
    m = _find(cur.drop_duplicates("player_id").set_index("player_id").player_display_name, player)
    if m.empty:
        raise SystemExit(f"No NFL player matching '{player}' in this or last season's stats.")
    pid = m.index[-1]
    last = pg[pg.player_id == pid].sort_values(["season", "week"]).iloc[-1]
    team, name, pos = last.team, last.player_display_name, last.position
    gm = _next_game(g, team, date or today_et())
    if gm is None:
        raise SystemExit(f"No upcoming game for {team}.")
    Wk = int(gm.week)
    fit_p = path("nfl", f"yards_fit_{S}.json")
    D = _memo(("ydists", S), lambda: Y.play_dists(DATA, range(2019, S), Y.pos_map(pl)))
    if fit_p.exists():
        fit = json.loads(fit_p.read_text()); league, coef, K = fit["league"], fit["coef"], fit["K"]
    else:
        league = Y.league_priors(pg, tg, list(range(S - 4, S)))
        coef = Y.fit_volume(Y.volume_rows(pg, tg, list(range(S - 4, S)), league))
        K = Y.fit_dispersion(pg, tg, list(range(S - 3, S)), league, coef)
        fit_p.write_text(json.dumps(dict(league=league, coef=coef, K=K)))
    X, tm = _memo(("yfeat", S, Wk), lambda: Y.features(pg[pg.season.between(S - 1, S)], tg, S, Wk, league))
    home = gm.home_team == team
    opp = gm.away_team if home else gm.home_team
    games = pd.DataFrame([dict(team=team, opponent_team=opp, spread=(gm.spread_line if home else -gm.spread_line), total=gm.total_line)])
    if games.spread.isna().any() or games.total.isna().any():
        games["spread"] = games.spread.fillna(0.0); games["total"] = games.total.fillna(44.0)
        nolines = True
    else:
        nolines = False
    P_ = Y.project(X[X.player_id == pid], tm, games, coef, league)
    if P_.empty:
        raise SystemExit(f"Not enough data to project {name}.")
    r = P_.iloc[0].to_dict()
    rng = np.random.default_rng(13)
    sims = Y.simulate(r, D, K, rng, 40000, counts=True)
    mk = MK[stat]
    fam = COUNT.get(mk, mk)
    if mk not in sims:
        raise SystemExit(f"{name} ({pos}) has no {LABEL[mk]} volume to project.")
    sm = sims[mk]
    kick_ts = pd.Timestamp(f"{pd.Timestamp(gm.gameday).date()} {gm.gametime}").tz_localize("America/New_York")
    roof_kind = WX.roof_type(gm.home_team, gm.roof)
    wx = _memo(("wx", gm.home_team, str(kick_ts)), lambda: WX.forecast(gm.home_team, kick_ts)) if roof_kind == "outdoors" else None
    wf, wnote = WX.yards_factor(mk, wx, roof_kind) if mk not in COUNT else (1.0, None)
    from . import extra as XN
    try:
        xfeats, xnotes = XN.features(pid, name, team, opp, S, Wk, gm, g)
        xf, xused = XN.factor(mk, xfeats) if mk not in COUNT else (1.0, [])
    except Exception as e:
        xf, xused, xnotes = 1.0, [], [f"extra features unavailable ({e.__class__.__name__})"]
    if wf * xf != 1.0:
        sm = np.round(sm * wf * xf)
    sm, spread_note = XN.qb_spread(pid, S, Wk, sm, mk)
    if spread_note:
        xnotes = list(xnotes) + [f"his passing yards vary {spread_note[0]:.0%} game to game vs the engine's {spread_note[1]:.0%}: spread x{spread_note[2]:.2f}"]
    if CAPTURE is not None:
        CAPTURE.update(sm=sm, sims=sims, r=r, mk=mk, wf=wf, wnote=wnote, wx=wx, roof=roof_kind, xf=xf, xused=list(xused), xnotes=list(xnotes),
                       xfeats=dict(xfeats) if isinstance(locals().get("xfeats"), dict) else {},
                       pid=pid, name=name, team=team, pos=pos, opp=opp, gm=gm, nolines=nolines, S=S, Wk=Wk)
    over, pu, under = float((sm > line).mean()), float((sm == line).mean()), float((sm < line).mean())
    pl_ = load_cal("nfl_yards_platt")
    grp = ("rushyd_QB" if pos == "QB" else "rushyd_RB") if mk == "rushyd" else mk
    if mk in COUNT:      # counts can push at whole-number lines; recalibrate the decided chance, keep the push share
        cc = load_cal("nfl_counts").get(mk, {})
        if cc.get("use_platt") and over + under > 0:
            dec = float(platt_apply(cc["platt"], over / (over + under)))
            over, under = dec * (over + under), (1 - dec) * (over + under)
    elif pl_.get(grp, {}).get("use") and pu < 0.001:
        over = float(platt_apply(pl_[grp]["platt"], over)); under = 1 - over
    from .. import lean as LN                 # the model's shared tilt against the books on this stat, taken out
    ln_ = LN.get("nfl", stat)
    over, pu, under = LN.shift3(over, pu, under, ln_)
    w, l = (over, under) if side == "over" else (under, over)
    # form
    hist = pg[(pg.player_id == pid) & (pg.season == S)].sort_values("week")
    col = {"recyd": "receiving_yards", "rec": "receptions", "rushyd": "rushing_yards", "passyd": "passing_yards", "att": "attempts", "comp": "completions", "car": "carries"}[mk]
    vol = {"recyd": "targets", "rec": "targets", "rushyd": "carries", "passyd": "attempts", "att": "attempts", "comp": "attempts", "car": "carries"}[mk]
    hit = lambda x: int((x[col] > line).sum()) if side == "over" else int((x[col] < line).sum())
    form = [("This season", f"{len(hist)} games, {hist[col].mean():.1f} avg, median {hist[col].median():g}; {side} {line:g} hit {hit(hist)}/{len(hist)}" if len(hist) else "no games")]
    log = [f"Wk{int(x.week):<3} vs {x.opponent_team:<4} {int(x[vol]):>3} {vol:<8} {x[col]:>6g} {LABEL[mk]}" for _, x in hist.tail(8).iloc[::-1].iterrows()]
    proj = [("Projected volume", f"{r['mu_tgt']:.1f} targets ({r['tgt_share']:.0%} share of {r['v_tgt']:.0f} team targets)" if mk in ("recyd", "rec")
             else f"{r['mu_car']:.1f} carries ({r['car_share']:.0%} share of {r['v_car']:.0f} team carries)" if fam == "rushyd"
             else f"{r['mu_att']:.1f} pass attempts"),
            ("Efficiency", f"catch rate {r['catch']:.0%}, {r['ypr']:.1f} yds/catch" if mk in ("recyd", "rec") else f"{r['ypc']:.2f} yds/carry" if fam == "rushyd"
             else f"completion {r['comp']:.0%}, {r['ypcomp']:.1f} yds/completion"),
            (f"{opp} defense factor", f"x{r['o_def_ypt' if mk in ('recyd', 'rec') else 'o_def_ypc' if fam == 'rushyd' else 'o_def_ypa']:.2f} yards allowed vs league"
             + (" (yardage only: not used for counts)" if mk in COUNT else "")),
            ("Game script input", (f"{team} {-r['spread']:+g} (favored by {r['spread']:g})" if r['spread'] > 0 else f"{team} {-r['spread']:+g} (underdog by {-r['spread']:g})" if r['spread'] < 0 else f"{team} pick'em")
             + f", total {r['total']:g} (current line, nflverse)" if not nolines else "no line yet: neutral game assumed"),
            ("Weather", WX.describe(wx, roof_kind) + (f" | {wnote}" if wnote else "")),
            ("Tested adjustments", "none for count markets (the extras were tested on yards)" if mk in COUNT else
             ((f"x{xf:.3f}: " + ", ".join(f"{XN.LABEL[k]} x{m:.3f}" for k, m in xused) if xused else "none apply") + (" | " + "; ".join(xnotes) if xnotes else ""))),
            ("Projection", f"mean {sm.mean():.1f}, median {np.median(sm):.0f}; 10th-90th percentile {np.percentile(sm, 10):.0f}-{np.percentile(sm, 90):.0f}"
             + (f"; push at {line:g}: {pu:.1%}" if pu >= 0.001 else "")),
            (f"Chance {side} {line:g}", f"{w:.1%}")]
    if ln_ and LN.text(ln_, LABEL[mk]):
        proj.append(("Standing lean", LN.text(ln_, LABEL[mk])))
    checks = []
    from ..common import is_out
    if is_out(name):
        checks.append(Check("fail", f"{name} is out per news (override)."))
    if nolines:
        checks.append(Check("warn", "No spread/total for this game in nflverse yet: volume assumes a neutral game."))
    tl = pg[(pg.season == S) & (pg.team == team)].week.max()
    if len(hist) and hist.week.max() < tl:
        checks.append(Check("warn", f"{name} missed {team}'s last game (week {int(tl)}): check his status."))
    try:
        checks += [Check("warn", x) for x in ND.starter_warnings(gm, g, only=team)]
    except Exception:           # context only: never let it block a verdict
        pass
    from . import analytics as NA
    try:
        an = NA.panel(pid, pos, fam, line, side, team, opp, r["spread"], r["total"], S, Wk) if (mk not in COUNT and PANEL) else []
    except Exception as e:      # the panel is context; never let it block a verdict
        an = [("Analytics", f"unavailable ({e.__class__.__name__})")]
    return dict(name=name, team=team, pos=pos, gm=gm, opp=opp, w=w, pu=pu, l=l, sec=[("Player", [("Name", f"{name} ({team}, {pos})")]),
                ("Form", form), ("Recent games", log), ("Analytics", an), ("Model", proj)], checks=checks, mk=mk, grp=grp, S=S)


def _td(player, date):
    S = ND.current_season()
    d, gs = _memo(("tload", S), lambda: TD.load(2016, S, DATA))
    imp = _memo(("timp", S), lambda: TD.team_imp(gs))
    pg, tg = _memo(("tskill", S), lambda: TD.skill_tables(d)); ps = _memo(("tpri", S), lambda: TD.priors(pg, tg))
    names = pg[pg.season.isin([S - 1, S])].drop_duplicates("pid").set_index("pid").name
    m = _find(names, player)
    if m.empty:   # TD tables use short names (J.Gibbs): match last name + first initial
        parts = player.split()
        key = (parts[0][:1] + "." + "".join(parts[1:])).lower().replace(" ", "") if len(parts) > 1 else player.lower()
        m = names[names.str.lower().str.replace(" ", "") == key]
    if m.empty:
        raise SystemExit(f"No NFL player matching '{player}' in the play-by-play.")
    pid = m.index[-1]
    team = pg[pg.pid == pid].sort_values(["season", "week"]).team.iloc[-1]
    g = ND.games(); g["date"] = pd.to_datetime(g.gameday)
    gm = _next_game(g, team, date or today_et())
    Wk = int(gm.week)
    fit_p = path("nfl", f"td_fit_{S}.json")
    train = list(range(2017, S))
    if fit_p.exists():
        f = json.loads(fit_p.read_text()); th, thq, pb = np.array(f["th"]), np.array(f["thq"]), np.array(f["pb"])
    else:
        R = TD.training_rows(pg, tg, ps, imp, train)
        th = TD.fit(TD.design(R, 20, 25, 0.5), R.imp.values, R.scored.values, [0.01, 0.01, 0.005, 0.0005])
        Q, P = TD.qb_tables(d, imp); QR = TD.qb_training(Q, P, imp, train)
        thq = TD.fit(TD.qb_design(QR), QR.imp.values, QR.scored.values, [0.01, 0.01, 0.01, 0.0005])
        wf = []
        for s in train[-4:]:
            trq = QR[QR.season < s]; teq = QR[QR.season == s]
            t = TD.fit(TD.qb_design(trq), trq.imp.values, trq.scored.values, [0.01, 0.01, 0.01, 0.0005])
            wf.append(pd.DataFrame(dict(p=1 - np.exp(-teq.imp.values * (TD.qb_design(teq) @ t)), y=teq.scored.values)))
        wf = pd.concat(wf); pb = TD.platt(wf.p.values, wf.y.values)
        fit_p.write_text(json.dumps(dict(th=list(th), thq=list(thq), pb=list(pb))))
    X = _memo(("tfeat", S, Wk), lambda: TD.features_before(pg, tg, ps, S, Wk))
    X = X.merge(imp[(imp.season == S) & (imp.week == Wk)][["team", "opp", "imp"]], on="team", how="inner")
    row = X[X.pid == pid]
    passers = _memo(("tpass", S), lambda: d[(d.season.isin([S, S - 1])) & (d.play_type == "pass") & d.passer_player_id.notna()].groupby(["season", "passer_player_id"]).size())
    is_qb = any((s == S and n >= 10) or (s == S - 1 and n >= 50) for (s, p), n in passers.items() if p == pid)
    if is_qb:
        Q, P = _memo(("tqb", S), lambda: TD.qb_tables(d, imp))
        qb = _memo(("tqbb", S, Wk), lambda: TD.qb_before(Q, P, S, Wk)).merge(imp[(imp.season == S) & (imp.week == Wk)][["team", "opp", "imp"]], on="team", how="inner")
        qb = qb[qb.pid == pid]
        if qb.empty:
            raise SystemExit("QB has no starts this season to project from.")
        raw = 1 - np.exp(-qb.imp.values * (TD.qb_design(qb) @ thq)); z = np.log(raw / (1 - raw))
        p = float(1 / (1 + np.exp(-(pb[0] * z + pb[1])))[0]); r = qb.iloc[0]
        detail = [("Role", "QB: rushing share and goal-line rushing share, last season's TDs per start"), ("Team expected points", f"{r.imp:.1f} (from the current spread and total)")]
    else:
        if row.empty:
            raise SystemExit(f"No usage this season for {player} to project from.")
        r = row.iloc[0]
        lam = r.imp * (TD.design(row, 20, 25, 0.5) @ th)[0]
        p = float(1 - np.exp(-lam))
        detail = [("Usage share (rushes + targets)", f"{r.c_sh:.1%} this season"), ("Inside-10 share", f"{r.c_sh10:.1%}"),
                  ("Share of team TDs last season", f"{r.p_tdsh:.1%}" if pd.notna(r.p_tdsh) else "-"),
                  ("Team expected points", f"{r.imp:.1f} (from the current spread and total)"), ("Expected TDs", f"{lam:.2f}")]
    opp = gm.away_team if gm.home_team == team else gm.home_team
    try:
        pl = pd.read_parquet(os.path.join(DATA, "players.parquet"), columns=["gsis_id", "display_name"])
        full = pl.loc[pl.gsis_id == pid, "display_name"]
        nm = str(full.iloc[0]) if len(full) else str(m.iloc[-1])
    except Exception:
        nm = str(m.iloc[-1])
    return dict(name=nm, pid=pid, team=team, gm=gm, opp=opp, p=p, is_qb=bool(is_qb), lam=float(lam) if not is_qb else float(-np.log(max(1e-9, 1 - p))),
                sec=[("Model", detail + [("Chance to score", f"{p:.1%}")])])


def check_prop(player, stat, side, line, date=None):
    if stat == "atd":
        o = _td(player, date)
        w = o["p"] if side == "over" else 1 - o["p"]
        cal = load_cal("nfl_td")
        rec = dict(summary=cal.get("summary", "Walk-forward 2022-2025 (ledger TD engine v1): Brier 0.156 vs 0.170 for a flat guess, within 2.3 points in every bin of 300+."),
                   bands=cal.get("bands"), real_lines=(load_cal("nfl_reallines").get("_default") or {}).get("text"))
        gm = o["gm"]
        title = f"{gm.away_team} @ {gm.home_team}, {pd.Timestamp(gm.gameday):%a %b %-d} {gm.gametime} ET (Week {gm.week})"
        checks = [Check("warn", "Check the final injury report (Friday) and inactives (90 min before kickoff).")]
        model = "Usage share, inside-10 share and last season's TD share x team expected points (ledger TD engine v1, walk-forward validated)."
        return Verdict("NFL", f"{o['name']} anytime TD" + ("" if side == "over" else " (no)"), title, w, 0, 1 - w, o["sec"], checks, model, rec)
    if stat not in MK:
        raise SystemExit(f"NFL stat not supported: {stat}")
    o = _yards(player, stat, side, line, date)
    gm = o["gm"]
    cal = load_cal("nfl_counts").get(o["mk"], {}) if o["mk"] in COUNT else load_cal("nfl_yards").get(o["grp"], {})
    rec = dict(summary=cal.get("summary", ""), bands=cal.get("bands")) if cal else {}
    rl = load_cal("nfl_reallines")      # honest record at real book lines (nfl-scout, Nov 30, 2026)
    if rl:
        rec["real_lines"] = (rl.get(o["mk"]) or rl.get("_default") or {}).get("text")
    title = f"{gm.away_team} @ {gm.home_team}, {pd.Timestamp(gm.gameday):%a %b %-d} {gm.gametime} ET (Week {gm.week})"
    checks = o["checks"] + [Check("warn", "Check the final injury report (Friday) and inactives (90 min before kickoff).")]
    model = ("Team volume from recent volume, the opponent's and the current spread/total; player share and efficiency exponentially "
             "weighted and shrunk toward position averages; yards simulated 40,000 times from real per-play yardage (ledger yardage engine v1).")
    return Verdict("NFL", f"{o['name']} {side} {line:g} {LABEL[o['mk']]}", title, o["w"], o["pu"], o["l"], o["sec"], checks, model, rec, None,
                   f"{'under' if side == 'over' else 'over'} {line:g}")
