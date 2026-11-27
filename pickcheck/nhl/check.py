"""Check one NHL pick: moneyline, puck line, total, team total, anytime goal, shots on goal.
Game model and player models are the ledger's NHL engine v1 (MoneyPuck xG + NHL data), unchanged; tuned params in calibration/."""
from __future__ import annotations

import datetime as dt
import json

import numpy as np
import pandas as pd

from ..common import CAL, Check, Verdict, load_cal, path, platt_apply, today_et
from .. import teams as T
from . import data as D
from . import model as M
from . import players as NP

TP = json.loads((CAL / "nhl_team_params.json").read_text())
PP = json.loads((CAL / "nhl_player_params.json").read_text())


def _platt(name, p):
    b = load_cal("nhl_calibration").get(name)
    return float(platt_apply(b, p)) if b else float(p)


def find_game(team, date=None, opp=None, days=7):
    d0 = pd.Timestamp(date or today_et()).date()
    for k in range(days):
        d = d0 + dt.timedelta(days=k)
        for g in D.schedule_day(d):
            h, a = g["homeTeam"]["abbrev"], g["awayTeam"]["abbrev"]
            if team in (h, a) and (opp is None or opp in (h, a)):
                return g, d
        if date:     # a specific date was asked for
            break
    return None, None


def project_goalies(gg, team, date, roster_goalies, played_yesterday):
    x = gg[(gg.teamAbbrev == team) & (gg.gamesStarted == 1) & (gg.date < date)].sort_values("date").tail(12)
    ids = [g["id"] for g in roster_goalies]
    names = {g["id"]: g["name"] for g in roster_goalies}
    w = {}
    for i, r in enumerate(x.itertuples()):
        if int(r.playerId) in ids:
            w[int(r.playerId)] = w.get(int(r.playerId), 0) + 0.85 ** (len(x) - 1 - i)
    for gid in ids:
        w.setdefault(gid, 0.05)
    tot = sum(w.values()) or 1
    probs = {k: v / tot for k, v in w.items()}
    if played_yesterday and len(x) and len(probs) > 1:
        last = int(x.tail(1).playerId.iloc[0])
        if last in probs:
            others = {k: v for k, v in probs.items() if k != last}; so = sum(others.values()) or 1
            probs = {last: 0.3, **{k: 0.7 * v / so for k, v in others.items()}}
    return sorted([(k, names[k], p) for k, p in probs.items()], key=lambda z: -z[2])


def _roster_goalies(r):
    return [dict(id=int(x["id"]), name=f'{x["firstName"]["default"]} {x["lastName"]["default"]}') for x in r.get("goalies", [])]


class GameCtx:
    def __init__(self, g, gdate):
        self.g = g; self.date = pd.Timestamp(gdate)
        self.h, self.a = g["homeTeam"]["abbrev"], g["awayTeam"]["abbrev"]
        self.season = D.current_season(gdate)
        tg, sk, gg, self.notes, _, _ = D.tables()
        self.tg, self.sk, self.gg = tg[tg.date < self.date], sk[sk.date < self.date], gg[gg.date < self.date]
        self.feats, self.state = M.walk_team_features(self.tg, self.gg, TP, upto=self.date)
        prev = self.date - pd.Timedelta(days=1)
        yday = D.schedule_day(prev.date())
        played_prev = {x["homeTeam"]["abbrev"] for x in yday} | {x["awayTeam"]["abbrev"] for x in yday}
        self.yesterday = {t: (t in played_prev) for t in (self.h, self.a)}
        self.goalies = {}
        for t in (self.h, self.a):
            ro = D.roster(t)
            self.goalies[t] = project_goalies(self.gg, t, self.date, _roster_goalies(ro), self.yesterday[t])
        gh, ga = self.goalies[self.h][0], self.goalies[self.a][0]
        f = M.pregame(self.state, self.h, self.a, gh[0], ga[0], self.date, self.season)
        if self.yesterday[self.h]: f["rest_h"] = 1
        if self.yesterday[self.a]: f["rest_a"] = 1
        self.f = f
        self.lh, self.la = (float(v) for v in M.lambdas(pd.Series(f), TP))
        self.M = M.score_matrix(self.lh, self.la, TP["tie_rho"])
        share = self.lh / (self.lh + self.la)
        self.ot_h = float(np.clip(TP["ot_home"] + TP["ot_k"] * (share - 0.5), 0.05, 0.95))

    def team_rows(self):
        st = self.state["T"]; P = TP; L = self.state["L"]
        lr = M._league_rates(L)
        def rate(t):
            s = M._carried(st.get(t), self.season, ("xgf", "xga", "gf", "ga", "sogf", "soga", "toi"), P["carry"]) or {}
            toi = s.get("toi", 0) + P["k_team"]
            return dict(xgf=(s.get("xgf", 0) + P["k_team"] * lr["xgf"]) / toi * 60, xga=(s.get("xga", 0) + P["k_team"] * lr["xgf"]) / toi * 60,
                        gf=(s.get("gf", 0) + P["k_team"] * lr["gf"]) / toi * 60, ga=(s.get("ga", 0) + P["k_team"] * lr["gf"]) / toi * 60,
                        sf=(s.get("sogf", 0) + P["k_team"] * lr["sogf"]) / toi * 60, sa=(s.get("soga", 0) + P["k_team"] * lr["sogf"]) / toi * 60)
        allr = {t: rate(t) for t in st}
        rk = lambda key, t, desc=True: sorted(allr, key=lambda z: -allr[z][key] if desc else allr[z][key]).index(t) + 1
        rows = [f"{'':32}{self.a:>13}{self.h:>13}"]
        for label, key, desc, fmt in [("Expected goals for / 60", "xgf", True, "{:.2f}"), ("Expected goals against / 60", "xga", False, "{:.2f}"),
                                      ("Goals for / 60", "gf", True, "{:.2f}"), ("Goals against / 60", "ga", False, "{:.2f}"),
                                      ("Shots on goal for / 60", "sf", True, "{:.1f}"), ("Shots on goal against / 60", "sa", False, "{:.1f}")]:
            v = [f"{fmt.format(allr[t][key])} ({rk(key, t, desc)})" for t in (self.a, self.h)]
            rows.append(f"{label:32}{v[0]:>13}{v[1]:>13}")
        rows.append("xG is MoneyPuck's, score- and venue-adjusted; recent games weighted most, shrunk toward league average. Rank 1 = best of 32.")
        return rows

    def goalie_rows(self):
        out = []
        for t in (self.a, self.h):
            gs = self.goalies[t]
            top = gs[0]
            s = M._carried(self.state["G"].get(int(top[0])), self.season, ("xga", "ga"), TP["carry_g"]) if top else None
            gsax = (s["xga"] - s["ga"]) / (s["xga"] + TP["k_g"]) if s else 0.0
            alt = f"; other: {gs[1][1]} {gs[1][2]:.0%}" if len(gs) > 1 else ""
            out.append((f"{t} projected starter", f"{top[1]} ({top[2]:.0%} to start{alt}); goals saved above expected {gsax:+.1%} of xG faced (regressed)"))
        out.append(("Note", "Starters aren't confirmed by the NHL until warmups; projection = recent starts, backup on the 2nd night of a back-to-back."))
        return out

    def recent(self, t, n=5):
        x = self.tg[self.tg.team == t].sort_values("date").tail(n)
        return " | ".join(f"{r.date:%b %-d} {'vs' if r.home else '@'} {r.opposingTeam}: {'W' if r.wins else 'L'} {int(r.goalsFor)}-{int(r.goalsAgainst)}{' SO' if r.goalsFor == r.goalsAgainst else ''} (xG {r.scoreVenueAdjustedxGoalsFor:.1f}-{r.scoreVenueAdjustedxGoalsAgainst:.1f})" for r in x.itertuples())


def _game_title(g, gdate):
    t = pd.Timestamp(g["startTimeUTC"]).tz_convert("America/New_York")
    return f'{g["awayTeam"]["abbrev"]} @ {g["homeTeam"]["abbrev"]}, {t:%a %b %-d %-I:%M %p} ET'


def check_game(market, team, line=None, side=None, opp=None, date=None):
    team = team if team in T.NHL else T.find("nhl", team)
    opp = opp and (opp if opp in T.NHL else T.find("nhl", opp))
    g, gdate = find_game(team, date, opp)
    if g is None:
        raise SystemExit(f"No NHL game found for {team} in the next week.")
    C = GameCtx(g, gdate)
    h, a = C.h, C.a
    is_home = team == h
    other = a if is_home else h
    Mx = C.M
    i, j = np.indices(Mx.shape)
    p_reg_h, p_tie, p_reg_a = float(Mx[i > j].sum()), float(np.trace(Mx)), float(Mx[i < j].sum())
    p_home = p_reg_h + p_tie * C.ot_h
    tot = i + j + (i == j)
    cal = load_cal("nhl_game")
    if market == "moneyline":
        w = p_home if is_home else 1 - p_home; pu = 0.0; l = 1 - w
        pick, other_side = f"{team} moneyline vs {other}", f"{other} moneyline"
    elif market == "spread":      # puck line, regulation margin; OT/SO games end +-1
        ln = float(line)
        mg = (i - j) if is_home else (j - i)
        # a tied regulation becomes a 1-goal win for the OT/SO winner
        wt = C.ot_h if is_home else 1 - C.ot_h
        w = float(Mx[(mg + ln) > 0].sum() - Mx[(mg == 0) & ((mg + ln) > 0)].sum())
        l = float(Mx[(mg + ln) < 0].sum() - Mx[(mg == 0) & ((mg + ln) < 0)].sum())
        tie_w = p_tie * (wt if (1 + ln) > 0 else 0) + p_tie * ((1 - wt) if (-1 + ln) > 0 else 0)
        tie_l = p_tie * (wt if (1 + ln) < 0 else 0) + p_tie * ((1 - wt) if (-1 + ln) < 0 else 0)
        w, l = w + tie_w, l + tie_l; pu = max(0.0, 1 - w - l)
        if abs(ln) == 1.5:     # the ledger calibrated each side's -1.5 on past seasons
            ch = _platt("pl_home", float(Mx[(i - j) >= 2].sum())); ca = _platt("pl_away", float(Mx[(j - i) >= 2].sum()))
            w = (ch if is_home else ca) if ln < 0 else 1 - (ca if is_home else ch)
            l = 1 - w; pu = 0.0
        pick, other_side = f"{team} {ln:+g} (puck line) vs {other}", f"{other} {-ln:+g}"
    elif market == "total":
        over, pu, under = float(Mx[tot > line].sum()), float(Mx[tot == line].sum()), float(Mx[tot < line].sum())
        if line in (5.5, 6.5):
            over = _platt("o55" if line == 5.5 else "o65", over); under = 1 - over
        w, l = (over, under) if side == "over" else (under, over)
        pick, other_side = f"{a}/{h} {side} {line:g} goals", f"{'under' if side == 'over' else 'over'} {line:g}"
    elif market == "team_total":
        g_t = (i + (i == j) * C.ot_h) if is_home else (j + (i == j) * (1 - C.ot_h))
        over, pu, under = float(Mx[g_t > line].sum()), float(Mx[g_t == line].sum()), float(Mx[g_t < line].sum())
        w, l = (over, under) if side == "over" else (under, over)
        pick, other_side = f"{team} team total {side} {line:g}", f"{team} team total {'under' if side == 'over' else 'over'} {line:g}"
    else:
        raise SystemExit(f"Unknown NHL market {market}")
    proj = [("Expected goals (regulation)", f"{h} {C.lh:.2f}, {a} {C.la:.2f}; total {float((Mx * tot).sum()):.2f} incl. OT/SO"),
            ("Win chance (incl. OT/SO)", f"{h} {p_home:.0%}, {a} {1 - p_home:.0%}"),
            ("Chance of overtime", f"{p_tie:.0%}"),
            ("Lines used", "model only: no historical NHL lines to test against (NFL and NBA tests found the books' lines hard to beat)")]
    sec = [("Projection", proj), ("Team ratings", C.team_rows()), ("Goalies", C.goalie_rows()),
           ("Rest", [(t, "back-to-back (played yesterday)" if C.yesterday[t] else "rested") for t in (a, h)]),
           ("Last 5 games", [f"{a}: {C.recent(a)}", f"{h}: {C.recent(h)}"])]
    checks = [Check("warn", "Starting goalies are projected, not confirmed (confirmation comes at warmups).")]
    if g.get("gameState") not in ("FUT", "PRE") or pd.Timestamp(g["startTimeUTC"]) <= pd.Timestamp.now(tz="UTC"):
        checks.append(Check("fail", "This game has already started: pre-game numbers only."))
    for n in C.notes:
        checks.append(Check("warn", n))
    rec = {}
    c = cal.get({"moneyline": "moneyline", "spread": "puckline", "total": "total", "team_total": "total"}[market], {})
    if c:
        rec = dict(summary=c.get("summary", ""), bands=c.get("bands"))
    model = ("Team ratings from MoneyPuck expected goals and actual goals (recent games weighted most, shrunk to league average), "
             "the projected starting goalie's goals saved above expected, home ice and back-to-backs, into a Poisson score model "
             "with a draw adjustment; overtime and shootouts handled explicitly. Ported unchanged from the ledger's NHL engine v1.")
    return Verdict("NHL", pick, _game_title(g, gdate), w, pu, l, sec, checks, model, rec, None, other_side)


# ---------------------------------------------------------------- player props
def _fit_players(sk, feats, date):
    fn = path("nhl", "fit", f"players_{pd.Timestamp(date).date()}.json")
    if fn.exists():
        js = json.loads(fn.read_text()); return tuple(js["g"]), tuple(js["s"]), js["k"]
    F, _ = NP.player_walk(sk, PP)
    pri = NP.priors(sk, sorted(sk.season.unique())[-4:-1])
    F = NP.add_rates(F, PP, pri)
    F = NP.attach_opponent(F, feats)
    F = F[(F.n_prev >= 5) & F.toi_proj.notna() & F.opp_def.notna() & (F.season >= sk.season.max() - 3)]
    th_g = NP.fit_goal(F); th_s, k_s = NP.fit_sog(F)
    fn.write_text(json.dumps(dict(g=th_g, s=th_s, k=k_s)))
    return th_g, th_s, k_s


def check_prop(player, stat, side, line, date=None):
    if stat not in ("goal", "sog"):
        raise SystemExit("NHL props supported: anytime goal, shots on goal.")
    # find the player on a roster of a team playing in the next few days
    from ..nba.data import norm
    key = norm(player)
    found = None
    d0 = pd.Timestamp(date or today_et()).date()
    for k in range(0 if date else 0, 1 if date else 4):
        d = d0 + dt.timedelta(days=k)
        for g in D.schedule_day(d):
            for t in (g["homeTeam"]["abbrev"], g["awayTeam"]["abbrev"]):
                ro = D.roster(t)
                for x in ro.get("forwards", []) + ro.get("defensemen", []):
                    full = f'{x["firstName"]["default"]} {x["lastName"]["default"]}'
                    if norm(full) == key or (len(key) > 4 and norm(x["lastName"]["default"]) == key):
                        found = (g, d, t, int(x["id"]), full, x.get("positionCode", "C"))
                        break
                if found: break
            if found: break
        if found: break
    if not found and len(player.split()) > 1:      # first name mistyped: accept a unique last-name match
        last = norm(player.split()[-1]); hits = []
        for k in range(0, 1 if date else 4):
            d = d0 + dt.timedelta(days=k)
            for g in D.schedule_day(d):
                for t in (g["homeTeam"]["abbrev"], g["awayTeam"]["abbrev"]):
                    ro = D.roster(t)
                    for x in ro.get("forwards", []) + ro.get("defensemen", []):
                        if norm(x["lastName"]["default"]) == last:
                            hits.append((g, d, t, int(x["id"]), f'{x["firstName"]["default"]} {x["lastName"]["default"]}', x.get("positionCode", "C")))
            if hits:
                break
        if len({h[3] for h in hits}) == 1:
            found = hits[0]
    if not found:
        raise SystemExit(f"No NHL skater named '{player}' on a team playing in the next few days.")
    g, gdate, team, pid, name, pos = found
    C = GameCtx(g, gdate)
    is_home = team == C.h
    opp = C.a if is_home else C.h
    F, pstate = NP.player_walk(C.sk, PP)
    st = pstate.get(pid)
    checks = list(Check("warn", n) for n in C.notes)
    if st is None or st[9] < 5:
        raise SystemExit(f"{name} has fewer than 5 NHL games in the data: not enough to price.")
    pri = NP.priors(C.sk, sorted(C.sk.season.unique())[-4:-1])
    th_g, th_s, k_s = _fit_players(C.sk, C.feats, gdate)
    c = PP["carry"] if st[8] != C.season else 1.0
    s_toi, s_ixg, s_g, s_sog = st[0] * c, st[1] * c, st[2] * c, st[3] * c
    toi_proj, _ = NP.toi_projection(st, PP.get("w_fast", 1.0))
    prf = pri["D"] if pos == "D" else pri["F"]
    ks = PP.get("k_sog", PP["k_min"])
    r_sog = (s_sog + ks * prf[2]) / (s_toi + ks)
    r_goal = NP.goal_rate(s_toi, s_ixg, s_g, prf, PP)
    f = C.f
    opp_def = (f["def_a"] if is_home else f["def_h"]) / f["lg"]
    opp_soga = (f["soga_a"] if is_home else f["soga_h"]) / f["lg_sog"]
    opp_gs = f["gsax_a"] if is_home else f["gsax_h"]
    row = pd.DataFrame(dict(r_goal=[r_goal], r_sog=[r_sog], toi_proj=[toi_proj], opp_def=[opp_def], opp_gsax=[opp_gs], opp_soga=[opp_soga], is_home=[float(is_home)]))
    lam = float(NP.lam_goal(row, th_g).iloc[0]); mu = float(NP.mu_sog(row, th_s).iloc[0])
    if stat == "goal":
        p1 = _platt("goal", 1 - np.exp(-lam))
        n = int(np.floor(line)) + 1
        if n == 1:
            pov = p1
        else:   # 2+ goals: Poisson tail with the calibrated rate
            lam_c = -np.log(1 - p1)
            from scipy.stats import poisson
            pov = float(poisson.sf(n - 1, lam_c))
        pu = 0.0
    else:
        n = int(np.floor(line)) + 1
        pov = float(NP.nb_sf(n, mu, k_s))
        pu = float(NP.nb_sf(int(line), mu, k_s) - pov) if float(line).is_integer() else 0.0
    w = pov if side == "over" else 1 - pov - pu
    l = 1 - w - pu
    # form
    hist = C.sk[C.sk.playerId == pid].sort_values("date")
    cur = hist[hist.season == C.season]
    last10 = hist.tail(10)
    val = (lambda x: x.goals) if stat == "goal" else (lambda x: x.shots)
    hitf = lambda x: int((val(x) > line).sum()) if side == "over" else int((val(x) < line).sum())
    label = "goals" if stat == "goal" else "shots on goal"
    form = [("This season", f"{len(cur)} games, {cur.goals.sum()} goals, {cur.shots.mean():.2f} SOG/game, {cur.toi.mean():.1f} TOI; {side} {line:g} hit {hitf(cur)}/{len(cur)}" if len(cur) else "no games yet"),
            ("Last 10", f"{last10.goals.sum()} goals, {last10.shots.mean():.2f} SOG/game, {last10.toi.mean():.1f} TOI; {side} {line:g} hit {hitf(last10)}/{len(last10)}")]
    om = C.tg.set_index(["gameId", "team"]).opposingTeam
    log = [f"{r.date:%b %-d} {'vs' if r.homeRoad == 'H' else '@'} {om.get((r.gameId, r.teamAbbrev), '?'):<4}{r.toi:>5.1f} min  {int(r.shots)} SOG  {int(r.goals)} G" for r in last10.iloc[::-1].itertuples()]
    oppg = C.goalies[opp][0]
    proj = [("Projected TOI", f"{toi_proj:.1f} min"),
            ("Shot rate", f"{r_sog * 60:.1f} SOG per 60 (shrunk toward {'D' if pos == 'D' else 'F'} average)"),
            ("Goal rate", f"{r_goal * 60:.2f} per 60 (expected-goals rate x finishing, both shrunk)"),
            (f"{opp} shots allowed", f"x{opp_soga:.2f} vs league"), (f"{opp} goalie", f"{oppg[1]} (projected, {oppg[2]:.0%}); GSAx {opp_gs:+.1%}"),
            ("Expected", f"{mu:.2f} shots on goal; {lam:.2f} goals" if stat == "sog" else f"{lam:.2f} goals; {mu:.2f} shots on goal"),
            (f"Chance {side} {line:g}", f"{w:.1%}")]
    sec = [("Player", [("Name", f"{name} ({team}, {pos})")]), ("Form", form), ("Last 10 games", log), ("Model", proj)]
    cal = load_cal("nhl_game").get("goal" if stat == "goal" else "sog", {})
    rec = dict(summary=cal.get("summary", ""), bands=cal.get("bands")) if cal else {}
    checks.append(Check("warn", "Lineups and scratches aren't on a public feed until warmups: confirm he's dressing."))
    if g.get("gameState") not in ("FUT", "PRE") or pd.Timestamp(g["startTimeUTC"]) <= pd.Timestamp.now(tz="UTC"):
        checks.append(Check("fail", "This game has already started: pre-game numbers only."))
    model = ("Shrunk per-60 shot and expected-goal rates x projected ice time x what the opponent allows x the opposing goalie, "
             "goals as Poisson, shots as negative binomial (ledger NHL engine v1).")
    plabel = f"{name} anytime goal" if (stat == "goal" and line == 0.5 and side == "over") else f"{name} {side} {line:g} {label}"
    return Verdict("NHL", plabel, _game_title(g, gdate), w, pu, l, sec, checks, model, rec, None,
                   f"{'under' if side == 'over' else 'over'} {line:g}")
