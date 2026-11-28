"""Check one NBA game pick (spread, moneyline, total) against the data."""
from __future__ import annotations

import datetime as dt

import numpy as np
import pandas as pd

from ..common import ET, Check, Verdict, load_cal, norm_cdf, today_et
from .. import teams as T
from . import data as D
from . import game as G


CAPTURE = None          # the board builder sets a dict here to receive the game context

def find_game(sched, team, opp=None, date=None):
    x = sched[(sched.home_abbreviation == team) | (sched.away_abbreviation == team)]
    if opp:
        x = x[(x.home_abbreviation == opp) | (x.away_abbreviation == opp)]
    if date:
        y = x[x.date == pd.Timestamp(date)]
        if len(y):
            return y.iloc[0]
    up = x[x.date >= pd.Timestamp(date or today_et())].sort_values("date")
    return up.iloc[0] if len(up) else (x.sort_values("date").iloc[-1] if len(x) else None)


def injuries_for(date: dt.date):
    """Official report rows -> {(abbr, normname): (status, reason)}, teams not yet submitted, source text."""
    if date < today_et():
        return {}, set(), None       # past game: the report isn't reconstructed; absences come from the box score
    url, rows = D.latest_injury_report()
    if not url:
        return {}, set(), None
    names = {D.norm(full): ab for ab, full in ((a, f) for a, f in _full_names().items())}
    st, not_in = D.injury_status(rows, date, names)
    return st, not_in, url.rsplit("/", 1)[-1].replace(".pdf", "")


def _full_names():
    s = D.schedule()
    a = dict(zip(s.home_abbreviation, s.home_display_name)); a.update(dict(zip(s.away_abbreviation, s.away_display_name)))
    a["LAC"] = "LA Clippers"
    return a


class Context:
    def __init__(self, g, date=None):
        self.g = g
        self.date = pd.Timestamp(g.date)
        self.h, self.a = g.home_abbreviation, g.away_abbreviation
        self.season = int(g.season)
        tb = D.team_box([self.season - 1, self.season])
        pb = D.player_box([self.season - 2, self.season - 1, self.season])
        self.tb = tb[tb.date < self.date]
        self.pb = pb[pb.date < self.date]
        teams = sorted(set(self.tb.team))
        self.R = G.ratings_asof(self.tb, self.date, self.season, teams)
        self.pw, self.pst = G.player_walk(self.pb)
        self.final = bool(g.status_type_completed)
        # rest
        self.rest = {}
        for t in (self.h, self.a):
            last = self.tb[self.tb.team == t].date.max()
            self.rest[t] = (self.date - last).days if pd.notna(last) else None
        # missing players
        self.inj, self.not_in, self.inj_src = injuries_for(self.date.date())
        self.missing = {self.h: [], self.a: []}
        if self.final:
            # past game: use the box score's actual absences (that's what the backtest did)
            box = pb[pb.game_id == g.game_id] if "game_id" in g else pb.iloc[0:0]
        for t in (self.h, self.a):
            last_rows = self.pw[self.pw.team == t].sort_values("date")
            recent = last_rows[last_rows.date >= self.date - pd.Timedelta(days=21)]
            for pid in recent.pid.dropna().unique():
                s = self.pst.get(pid)
                if s is None or s["md"] <= 0 or s["team"] != t:
                    continue
                avg = s["mn"] / s["md"]
                if avg < G.P["rot_min"]:
                    continue
                onr = s["on"] / s["onm"] * 48 if s["onm"] else 0; offr = s["off"] / s["offm"] * 48 if s["offm"] else 0
                onoff = (onr - offr) * s["onm"] / (s["onm"] + G.P["k_onoff"])
                name = recent[recent.pid == pid].athlete_display_name.iloc[-1]
                status, why = self.inj.get((t, D.norm(name)), (None, ""))
                from ..common import is_out
                if is_out(name):
                    status, why = "Out", "override from news"
                if status in ("Out", "Doubtful"):
                    self.missing[t].append(dict(name=name, status=status, why=why, min=avg, onoff=onoff, value=onoff * avg / 48))
                elif status in ("Questionable", "Probable"):
                    self.missing.setdefault("q_" + t, []).append(dict(name=name, status=status, why=why, min=avg, onoff=onoff, value=onoff * avg / 48))
        miss_h = sum(x["value"] for x in self.missing[self.h]); miss_a = sum(x["value"] for x in self.missing[self.a])
        row = pd.DataFrame([dict(home=self.h, away=self.a, b2b_h=int(self.rest[self.h] == 1), b2b_a=int(self.rest[self.a] == 1),
                                 miss_h=miss_h, miss_a=miss_a, neutral=int(bool(g.neutral_site)))])
        self.F = G.features(row, self.R)
        from .backtest import build
        Fh = build()
        Fh = Fh[(Fh.season < self.season) & (Fh.season_type == 2)]
        self.mm = G.fit_linear(Fh, G.MARGIN_X, "margin"); self.mt = G.fit_linear(Fh, G.TOTAL_X, "tot")
        self.mu_m_model = float(G.predict_linear(self.mm, self.F)[0]); self.mu_t_model = float(G.predict_linear(self.mt, self.F)[0])
        self.cal = load_cal("nba_game")

    def team_rows(self):
        R = self.R
        rk = lambda col, asc=False: R[col].rank(ascending=asc, method="min").astype(int)
        mu = R.attrs
        rows = [f"{'':30}{self.a:>14}{self.h:>14}"]
        for label, col, add, asc, fmt in [
            ("Offensive rating (pts/100)", "off_ortg", mu["mu_ortg"], False, "{:.1f}"),
            ("Defensive rating (allowed/100)", "def_ortg", mu["mu_ortg"], True, "{:.1f}"),
            ("Net rating", "net", 0, False, "{:+.1f}"),
            ("Pace (possessions vs avg team)", "off_poss", 0, False, "{:.1f}"),
            ("Points/game (adj.)", "off_pts", mu["mu_pts"], False, "{:.1f}"),
            ("Points allowed/game (adj.)", "def_pts", mu["mu_pts"], True, "{:.1f}")]:
            r = rk(col, asc)
            if col == "off_poss":
                pace = mu["mu_poss"] + 0.5 * (R.off_poss + R.def_poss)
                pr = pace.rank(ascending=False, method="min").astype(int)
                vals = [f"{fmt.format(pace[t])} ({pr[t]})" for t in (self.a, self.h)]
            else:
                vals = [f"{fmt.format(R.loc[t, col] + add)} ({r[t]})" for t in (self.a, self.h)]
            rows.append(f"{label:30}{vals[0]:>14}{vals[1]:>14}")
        rows.append(f"{'Games this season':30}{int(R.loc[self.a, 'gp']):>14}{int(R.loc[self.h, 'gp']):>14}")
        rows.append("Adjusted for opponents and home court; this season weighted most. Rank 1 = best of 30.")
        return rows

    def recent(self, t, n=5):
        x = self.tb[self.tb.team == t].sort_values("date").tail(n)
        return " | ".join(f"{r.date:%b %-d} {'vs' if r.home else '@'} {r.opp}: {'W' if r.pts > r.opp_pts else 'L'} {int(r.pts)}-{int(r.opp_pts)}" for r in x.itertuples())


def check_game(market, team, line=None, side=None, opp=None, date=None):
    team = team if team in T.NBA else T.find("nba", team)
    opp = opp and (opp if opp in T.NBA else T.find("nba", opp))
    s = D.schedule()
    g = find_game(s, team, opp, date)
    if g is None:
        raise SystemExit(f"No NBA game found for {team}")
    C = Context(g)
    if CAPTURE is not None:
        CAPTURE.update(C=C, g=g)
    h, a = C.h, C.a
    is_home = team == h
    other = a if is_home else h
    tip = pd.Timestamp(g.game_date_time).tz_convert(ET)
    title = f"{a} @ {h}, {tip:%a %b %-d %-I:%M %p} ET"
    cal = C.cal
    # final projection: blend with the pick's own line when it's a spread/total (that line is the market's number)
    mode = "model"
    b0 = cal.get("model_only", {})
    mu_m = b0["margin"][0] * C.mu_m_model + b0["margin"][1]
    mu_t = b0["total"][0] * C.mu_t_model + b0["total"][1]
    sd_m, sd_t = b0["sd_margin"], b0["sd_total"]
    if market == "spread" and line is not None:
        mkt = -float(line) if is_home else float(line)          # market's home margin
        b = cal["blend"]; mu_m = b["margin"][0] * C.mu_m_model + b["margin"][1] * mkt + b["margin"][2]; sd_m = b["sd_margin"]; mode = "blend"
    if market == "total" and line is not None:
        b = cal["blend"]; mu_t = b["total"][0] * C.mu_t_model + b["total"][1] * float(line) + b["total"][2]; sd_t = b["sd_total"]; mode = "blend"
    ks = np.arange(-80, 81)
    pm = norm_cdf((ks + 0.5 - mu_m) / sd_m) - norm_cdf((ks - 0.5 - mu_m) / sd_m); pm = pm / pm.sum()
    if market == "spread":
        m = ks if is_home else -ks
        v = m + float(line)
        w, pu, l = float(pm[v > 0].sum()), float(pm[v == 0].sum()), float(pm[v < 0].sum())
        pick, other_side = f"{team} {float(line):+g} vs {other}", f"{other} {-float(line):+g}"
    elif market == "moneyline":
        m = ks if is_home else -ks
        tie = float(pm[m == 0].sum())
        w, pu, l = float(pm[m > 0].sum()) + tie / 2, 0.0, float(pm[m < 0].sum()) + tie / 2
        pick, other_side = f"{team} moneyline vs {other}", f"{other} moneyline"
    elif market in ("total", "team_total"):
        if market == "team_total":
            mu_t = (mu_t + (mu_m if is_home else -mu_m)) / 2; sd_t = 12.0
        tk = np.arange(0, 400)
        pt = norm_cdf((tk + 0.5 - mu_t) / sd_t) - norm_cdf((tk - 0.5 - mu_t) / sd_t); pt = pt / pt.sum()
        over, pu, under = float(pt[tk > line].sum()), float(pt[tk == line].sum()), float(pt[tk < line].sum())
        w, l = (over, under) if side == "over" else (under, over)
        pick = f"{a}/{h} {side} {line:g}" if market == "total" else f"{team} team total {side} {line:g}"
        other_side = f"{'under' if side == 'over' else 'over'} {line:g}"
    else:
        raise SystemExit(f"Unknown NBA market {market}")
    sec = []
    fav = h if C.mu_m_model >= 0 else a
    proj = [("Model alone (team data only)", f"{fav} by {abs(C.mu_m_model):.1f}, total {C.mu_t_model:.1f}")]
    if mode == "blend":
        proj.append(("Your line, taken as the market's number", f"{team} {float(line):+g}" if market == "spread" else f"total {line:g}"))
    f2 = h if mu_m >= 0 else a
    proj.append(("Final projection used", f"{f2} by {abs(mu_m):.1f}, total {mu_t:.1f}" if market != "team_total" else f"{team} {mu_t:.1f} points"))
    pw = float(pm[ks > 0].sum() + pm[ks == 0].sum() / 2)
    proj.append(("Win chance", f"{h} {pw:.0%}, {a} {1 - pw:.0%}"))
    if mode == "blend":
        bw = cal["blend"]["margin" if market == "spread" else "total"]
        proj.append(("How they're combined", f"{bw[0]:.2f} x model + {bw[1]:.2f} x line (weights fit on {cal.get('seasons')} lines)"))
    sec.append(("Projection", proj))
    sec.append(("Team ratings", C.team_rows()))
    rest_txt = lambda t: ("back-to-back (played yesterday)" if C.rest[t] == 1 else f"{C.rest[t]} days since last game" if C.rest[t] else "first game")
    sec.append(("Rest", [(a, rest_txt(a)), (h, rest_txt(h))]))
    inj_rows = []
    for t in (a, h):
        ms = C.missing[t]
        if ms:
            inj_rows.append((f"{t} missing", "; ".join(f"{x['name']} ({x['status']}, {x['min']:.0f} min/g, on/off {x['onoff']:+.1f})" for x in ms)))
        q = C.missing.get("q_" + t, [])
        if q:
            inj_rows.append((f"{t} uncertain", "; ".join(f"{x['name']} ({x['status']}, {x['min']:.0f} min/g)" for x in q)))
    if not inj_rows:
        inj_rows.append(("Rotation players out", "none listed" if C.inj_src else "no official report read (past game or none found)"))
    inj_rows.append(("Source", f"official NBA injury report {C.inj_src}" if C.inj_src else "-"))
    sec.append(("Injuries (rotation players, 12+ min/game)", inj_rows))
    sec.append(("Last 5 games", [f"{a}: {C.recent(a)}", f"{h}: {C.recent(h)}"]))
    checks = []
    if C.final:
        checks.append(Check("warn", "This game is already final: this is what the data said before tip-off."))
    for t in C.not_in & {h, a}:
        checks.append(Check("warn", f"{t} hasn't submitted its injury report yet: re-check before tip."))
    for t in (h, a):
        if any(x["status"] == "Questionable" for x in C.missing.get("q_" + t, [])):
            checks.append(Check("warn", f"{t} has rotation players Questionable: the projection assumes they play."))
    if not C.inj_src and not C.final:
        checks.append(Check("warn", "No official injury report found in the last 8 hours."))
    if mode == "model" and market in ("spread", "total"):
        checks.append(Check("warn", "No line given: model alone."))
    rec = {}
    if market == "moneyline":
        c = cal.get("moneyline_model_only", {})
        rec = dict(summary=f"Win chances, every game {cal.get('seasons')} ({c.get('n')} games, both teams counted): Brier {c.get('brier', 0):.3f} vs 0.250 coin flip.", bands=c.get("bands"))
    elif market == "spread":
        c = cal.get("spread", {}); mv = cal.get("model_vs_line", {})
        rec = dict(summary=(f"At the historical line ({c.get('test_seasons')}): Brier {c.get('brier', 0):.3f} vs {c.get('brier_coin', .25):.3f} coin flip. "
                            f"Model alone, when 3+ points off the line, covered {mv.get('hit_3plus', 0):.1%} of {mv.get('n_3plus')} games."), bands=c.get("bands"))
    elif market in ("total", "team_total"):
        c = cal.get("total", {}); mv = cal.get("model_vs_total", {})
        rec = dict(summary=(f"At the historical total ({c.get('test_seasons')}): Brier {c.get('brier', 0):.3f} vs {c.get('brier_coin', .25):.3f} coin flip. "
                            f"Model alone, 5+ points off the total: {mv.get('hit_5plus', 0):.1%} of {mv.get('n_5plus')} games."), bands=c.get("bands"))
    result = None
    if C.final:
        hs, as_ = int(g.home_score), int(g.away_score)
        result = f"Final: {a} {as_}, {h} {hs}"
    model = ("Opponent- and venue-adjusted ratings per 100 possessions and pace from every game before tip (this season + last, decayed), "
             "back-to-back flags, and missing rotation players valued by their on/off margin. Regression fit on 2021-22 onward; tested walk-forward.")
    return Verdict("NBA", pick, title, w, pu, l, sec, checks, model, rec, result, other_side)
