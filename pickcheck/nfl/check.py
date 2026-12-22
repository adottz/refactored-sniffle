"""Check one NFL game pick (spread, moneyline, total, team total) against the data."""
from __future__ import annotations

import datetime as dt

import numpy as np
import pandas as pd

from ..common import Check, Verdict, get_json, load_cal, norm_cdf, path, today_et
from . import data as D
from . import game as G
from . import weather as WX

# home stadium (lat, lon) for the weather forecast at kickoff
STADIUM = {
    "ARI": (33.528, -112.263), "ATL": (33.755, -84.401), "BAL": (39.278, -76.623), "BUF": (42.774, -78.787),
    "CAR": (35.226, -80.853), "CHI": (41.862, -87.617), "CIN": (39.096, -84.516), "CLE": (41.506, -81.700),
    "DAL": (32.747, -97.095), "DEN": (39.744, -105.020), "DET": (42.340, -83.046), "GB": (44.501, -88.062),
    "HOU": (29.685, -95.411), "IND": (39.760, -86.164), "JAX": (30.324, -81.637), "KC": (39.049, -94.484),
    "LV": (36.091, -115.183), "LAC": (33.954, -118.339), "LA": (33.954, -118.339), "MIA": (25.958, -80.239),
    "MIN": (44.974, -93.258), "NE": (42.091, -71.264), "NO": (29.951, -90.081), "NYG": (40.814, -74.075),
    "NYJ": (40.814, -74.075), "PHI": (39.901, -75.168), "PIT": (40.447, -80.016), "SF": (37.403, -121.970),
    "SEA": (47.595, -122.332), "TB": (27.976, -82.503), "TEN": (36.167, -86.771), "WAS": (38.908, -76.865),
}


CAPTURE = None          # the board builder sets a dict here to receive the game context

def _rank(series, high_good=True):
    return series.rank(ascending=not high_good, method="min").astype(int)


def find_game(g, team, opp=None, date=None):
    x = g[(g.home_team == team) | (g.away_team == team)]
    if opp:
        x = x[(x.home_team == opp) | (x.away_team == opp)]
    if date is not None:
        y = x[x.date == pd.Timestamp(date)]
        if len(y):
            return y.iloc[0]
    up = x[x.date >= pd.Timestamp(date or today_et())].sort_values("date")
    if len(up):
        return up.iloc[0]
    return x.sort_values("date").iloc[-1] if len(x) else None


def weather(home, gameday, gametime):
    if home not in STADIUM:
        return None
    lat, lon = STADIUM[home]
    url = (f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&hourly=temperature_2m,precipitation_probability,"
           f"precipitation,wind_speed_10m,wind_gusts_10m&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=America%2FNew_York"
           f"&start_date={gameday}&end_date={gameday}")
    try:
        js = get_json(url, path("weather", f"nfl_{home}_{gameday}.json"), 2.0)
    except Exception as e:
        return dict(error="forecast source refused the request today (Open-Meteo's free daily limit on the shared cloud address)"
                    if "429" in str(e) else f"forecast request failed ({e.__class__.__name__})")
    h = js.get("hourly", {})
    times = h.get("time", [])
    want = f"{gameday}T{str(gametime)[:2]}:00"
    if want not in times:
        return None
    i = times.index(want)
    return dict(temp=h["temperature_2m"][i], wind=h["wind_speed_10m"][i], gust=h["wind_gusts_10m"][i],
                pop=h["precipitation_probability"][i], precip=h["precipitation"][i])


class Context:
    """Everything needed to price one NFL game, built once."""

    def __init__(self, game_row, g_all):
        from ..common import OVERRIDES, norm_name
        self.qb_notes = []
        if OVERRIDES.get("qb"):
            game_row = game_row.copy(); g_all = g_all.copy()
            pl = pd.read_parquet(path("nfl", "players.parquet"), columns=["gsis_id", "display_name", "position"])
            pl = pl[pl.position == "QB"]
            for t, nm in OVERRIDES["qb"].items():
                side = "home" if t == game_row.home_team else "away" if t == game_row.away_team else None
                hit = pl[pl.display_name.map(norm_name) == norm_name(nm)]
                if side and len(hit):
                    gid = hit.gsis_id.iloc[-1]
                    game_row[f"{side}_qb_id"] = gid; game_row[f"{side}_qb_name"] = hit.display_name.iloc[-1]
                    m = g_all.game_id == game_row.game_id
                    g_all.loc[m, f"{side}_qb_id"] = gid; g_all.loc[m, f"{side}_qb_name"] = hit.display_name.iloc[-1]
                    self.qb_notes.append(f"{t} starting QB set to {hit.display_name.iloc[-1]} from news (override)")
                else:
                    self.qb_notes.append(f"QB override '{t}={nm}' not applied: team not in this game or QB not found")
        self.r = game_row
        self.season = int(game_row.season)
        date = pd.Timestamp(game_row.date)
        seasons = range(self.season - 2, self.season + 1)
        d = G.fix_teams(D.pbp(seasons), ["posteam", "defteam", "home_team", "away_team"])
        g = g_all[g_all.game_type.isin(["REG", "WC", "DIV", "CON", "SB"])]
        tg = D.team_games(d, g)
        qb = D.qb_dropbacks(d, g)
        teams = sorted(set(tg.posteam) | set(tg.defteam))
        self.R = G.ratings_asof(tg, date, self.season, teams)
        self.qbs, self.mix, self.prior, self.lg_db = G.qb_ratings_asof(qb, date, self.season)
        row = g_all[g_all.game_id == game_row.game_id]
        self.F = G.features_for(row, self.R, self.qbs, self.mix, self.prior).iloc[0]
        # model fit on every finished season (features cached by the backtest build)
        from .backtest import build
        Fh = build()
        Fh = Fh[(Fh.season < self.season) & Fh.margin.notna()]
        self.mm = G.fit_linear(Fh, G.MARGIN_X, "margin")
        self.mt = G.fit_linear(Fh, G.TOTAL_X, "tot")
        f = pd.DataFrame([self.F])
        self.mu_m_model = float(G.predict_linear(self.mm, f)[0])
        self.mu_t_model = float(G.predict_linear(self.mt, f)[0])
        self.cal = load_cal("nfl_game")
        c = self.cal.get("cal", {})
        self.spread_line = None if pd.isna(game_row.spread_line) else float(game_row.spread_line)
        self.total_line = None if pd.isna(game_row.total_line) else float(game_row.total_line)
        if self.spread_line is not None and self.total_line is not None and c.get("blend"):
            b = c["blend"]
            self.mu_m = b["margin"][0] * self.mu_m_model + b["margin"][1] * self.spread_line + b["margin"][2]
            self.mu_t = b["total"][0] * self.mu_t_model + b["total"][1] * self.total_line + b["total"][2]
            self.sd_m, self.sd_t, self.sd_team = b["sd_margin"], b["sd_total"], b["sd_team"]
            self.mode = "blend"
        else:
            b = c.get("model_only", {})
            self.mu_m = b["margin"][0] * self.mu_m_model + b["margin"][1] if b else self.mu_m_model
            self.mu_t = b["total"][0] * self.mu_t_model + b["total"][1] if b else self.mu_t_model
            self.sd_m, self.sd_t = b.get("sd_margin", self.mm["sd"]), b.get("sd_total", self.mt["sd"])
            self.sd_team = 9.8
            self.mode = "model"
        self.kw_m = {int(k): v for k, v in self.cal.get("kw_m", {}).items()}
        self.kw_t = {int(k): v for k, v in self.cal.get("kw_t", {}).items()}
        shape = load_cal("nfl_total_shape")         # tested Nov 29, 2026: spread of totals grows with the closing total
        if shape and self.total_line is not None:
            self.sd_t = max(shape["sd_at_44"] + shape["per_point"] * (self.total_line - 44.0), 6.0)
            self.kw_t = {int(k): v for k, v in shape["kw"].items()}
        self.ks, self.pm = G.margin_dist(self.mu_m, self.sd_m, self.kw_m)
        self.tk, self.pt = G.total_dist(self.mu_t, self.sd_t, self.kw_t)
        self.g_all = g_all

    # ---------------------------------------------------------------- report sections
    def team_table(self):
        R = self.R
        h, a = self.r.home_team, self.r.away_team
        rk = {
            "off_epa_pp": _rank(R.off_epa_pp), "def_epa_pp": _rank(R.def_epa_pp, False),
            "off_pass_pp": _rank(R.off_pass_pp), "def_pass_pp": _rank(R.def_pass_pp, False),
            "off_rush_pp": _rank(R.off_rush_pp), "def_rush_pp": _rank(R.def_rush_pp, False),
            "off_pts": _rank(R.off_pts), "def_pts": _rank(R.def_pts, False), "off_sr": _rank(R.off_sr), "def_sr": _rank(R.def_sr, False),
        }
        mu = R.attrs
        rows = [f"{'':34}{a:>14}{h:>14}"]

        def line(label, key, fmt, add_mu=None):
            vals = []
            for t in (a, h):
                v = R.loc[t, key] + (mu.get(add_mu, 0) if add_mu else 0)
                vals.append(f"{fmt.format(v)} ({rk[key][t]})" if key in rk else fmt.format(v))
            rows.append(f"{label:34}{vals[0]:>14}{vals[1]:>14}")
        line("Offense EPA/play (rank)", "off_epa_pp", "{:+.3f}", "mu_epa_pp")
        line("Defense EPA/play allowed (rank)", "def_epa_pp", "{:+.3f}", "mu_epa_pp")
        line("Pass offense EPA/dropback", "off_pass_pp", "{:+.3f}", "mu_pass_pp")
        line("Pass defense EPA/dropback", "def_pass_pp", "{:+.3f}", "mu_pass_pp")
        line("Rush offense EPA/carry", "off_rush_pp", "{:+.3f}", "mu_rush_pp")
        line("Rush defense EPA/carry", "def_rush_pp", "{:+.3f}", "mu_rush_pp")
        line("Success rate, offense", "off_sr", "{:.1%}", "mu_sr")
        line("Success rate allowed", "def_sr", "{:.1%}", "mu_sr")
        line("Points scored/game (adj.)", "off_pts", "{:.1f}", "mu_pts")
        line("Points allowed/game (adj.)", "def_pts", "{:.1f}", "mu_pts")
        line("Offensive plays/game", "off_plays", "{:.1f}", "mu_plays")
        rows.append(f"{'Games this season':34}{int(R.loc[a, 'gp']):>14}{int(R.loc[h, 'gp']):>14}")
        rows.append("Adjusted for opponents faced; this season weighted most, last season counts at a discount. Rank 1 = best of 32.")
        return rows

    def qb_rows(self):
        out = []
        for side in ("away", "home"):
            t = self.r[f"{side}_team"]; qid = self.r[f"{side}_qb_id"]; nm = self.r[f"{side}_qb_name"]
            if pd.isna(qid):
                out.append((f"{t} starter", "not listed in the schedule yet"))
                continue
            s = self.qbs.loc[qid] if qid in self.qbs.index else None
            rating = float(s.rating) if s is not None else self.prior
            db = int(s.db) if s is not None else 0
            mix = float(self.mix.get(t, self.prior))
            out.append((f"{t} starter: {nm}", f"EPA/dropback {rating:+.3f} (shrunk; {db} dropbacks in window, league {self.lg_db:+.3f}); "
                                              f"team's recent QB mix {mix:+.3f} -> {'upgrade' if rating > mix + 0.02 else 'downgrade' if rating < mix - 0.02 else 'same level'}"))
        return out

    def recent(self, team, n=4):
        g = self.g_all
        x = g[((g.home_team == team) | (g.away_team == team)) & g.home_score.notna() & (g.date < pd.Timestamp(self.r.date))].sort_values("date").tail(n)
        out = []
        for r in x.itertuples():
            home = r.home_team == team
            pf, pa = (r.home_score, r.away_score) if home else (r.away_score, r.home_score)
            opp = r.away_team if home else r.home_team
            res = "W" if pf > pa else "L" if pf < pa else "T"
            ats = ""
            if not pd.isna(r.spread_line):
                line = -r.spread_line if home else r.spread_line   # this team's spread
                cov = (pf - pa) + line
                ats = f", {'covered' if cov > 0 else 'push' if cov == 0 else 'missed'} {line:+g}"
            out.append(f"Wk{r.week} {'vs' if home else '@'} {opp}: {res} {int(pf)}-{int(pa)}{ats}")
        return out

    def injuries(self):
        inj = D.injuries(self.season)
        if inj.empty:
            return ["(no injury report file available)"], None
        wk = int(self.r.week)
        x = inj[(inj.week == wk) & inj.team.isin([self.r.home_team, self.r.away_team])]
        x = x[x.report_status.isin(["Out", "Doubtful", "Questionable"])]
        if x.empty:
            return ["No players listed Out/Doubtful/Questionable on this week's report (or it isn't out yet)."], x
        order = {"QB": 0, "RB": 1, "WR": 2, "TE": 3, "T": 4, "G": 4, "C": 4, "OL": 4}
        x = x.assign(o=x.position.map(order).fillna(9)).sort_values(["team", "o"])
        rows = []
        for t, grp in x.groupby("team"):
            items = [f"{r.full_name} {r.position} ({r.report_status}{', ' + str(r.report_primary_injury) if pd.notna(r.report_primary_injury) else ''})" for r in grp.itertuples()]
            rows.append(f"{t}: " + "; ".join(items[:12]) + (f"; +{len(items) - 12} more" if len(items) > 12 else ""))
        return rows, x


def check_game(market, team, line=None, side=None, opp=None, date=None):
    """market: spread | moneyline | total | team_total. team: abbreviation. side: over/under for totals."""
    g = G.fix_teams(D.games(), ["home_team", "away_team"])
    r = find_game(g, team, opp, date)
    if r is None:
        raise SystemExit(f"No NFL game found for {team}" + (f" vs {opp}" if opp else ""))
    C = Context(r, g)
    h, a = r.home_team, r.away_team
    kick_ts = pd.Timestamp(f"{pd.Timestamp(r.date).date()} {r.gametime}").tz_localize("America/New_York")
    roof_kind = WX.roof_type(h, r.roof)
    wx = WX.forecast(h, kick_ts) if (roof_kind == "outdoors" and pd.isna(r.home_score)) else None
    wshift, wnote = WX.total_shift(wx, roof_kind)
    if wshift:
        C.mu_t += wshift
        C.tk, C.pt = G.total_dist(C.mu_t, C.sd_t, C.kw_t)
    if CAPTURE is not None:
        CAPTURE.update(C=C, r=r, wx=wx, wnote=wnote, wshift=wshift, roof=roof_kind)
    kick = f"{pd.Timestamp(r.date):%a %b %-d} {dt.datetime.strptime(str(r.gametime), '%H:%M'):%-I:%M %p} ET"
    title = f"{a} @ {h}, {kick} (2026 Week {r.week})" if r.season == 2026 else f"{a} @ {h}, {kick} ({r.season} Week {r.week})"
    is_home = team == h
    other = a if is_home else h
    sec, checks = [], []
    # ---- probability for the pick
    if market == "spread":
        w, pu, l = G.cover_probs(C.ks, C.pm, float(line), is_home)
        pick = f"{team} {float(line):+g} vs {other}"
        other_side = f"{other} {-float(line):+g}"
    elif market == "moneyline":
        m = C.ks if is_home else -C.ks
        w, pu, l = float(C.pm[m > 0].sum()), 0.0, float(C.pm[m < 0].sum())
        tie = float(C.pm[m == 0].sum()); w += tie / 2; l += tie / 2
        pick = f"{team} moneyline vs {other}"
        other_side = f"{other} moneyline"
    elif market == "total":
        over = float(C.pt[C.tk > line].sum()); pu = float(C.pt[C.tk == line].sum()); under = float(C.pt[C.tk < line].sum())
        w, l = (over, under) if side == "over" else (under, over)
        pick = f"{a}/{h} {side} {line:g} points"
        other_side = f"{'under' if side == 'over' else 'over'} {line:g}"
    elif market == "team_total":
        mu = (C.mu_t + (C.mu_m if is_home else -C.mu_m)) / 2
        ks = np.arange(0, 80)
        p = norm_cdf((ks + 0.5 - mu) / C.sd_team) - norm_cdf((ks - 0.5 - mu) / C.sd_team); p = p / p.sum()
        over = float(p[ks > line].sum()); pu = float(p[ks == line].sum()); under = float(p[ks < line].sum())
        w, l = (over, under) if side == "over" else (under, over)
        pick = f"{team} team total {side} {line:g} (vs {other})"
        other_side = f"{team} team total {'under' if side == 'over' else 'over'} {line:g}"
    else:
        raise SystemExit(f"Unknown NFL market {market}")
    # ---- projection section
    proj = []
    fav = h if C.mu_m_model >= 0 else a
    proj.append(("Model alone (team data only)", f"{fav} by {abs(C.mu_m_model):.1f}, total {C.mu_t_model:.1f}"))
    if C.spread_line is not None:
        bf = h if C.spread_line >= 0 else a
        proj.append(("Book's current line (nflverse)", f"{bf} -{abs(C.spread_line):g}, total {C.total_line:g}"))
    f2 = h if C.mu_m >= 0 else a
    proj.append(("Final projection used", f"{f2} by {abs(C.mu_m):.1f}, total {C.mu_t:.1f}  ->  {h} {(C.mu_t + C.mu_m) / 2:.1f}, {a} {(C.mu_t - C.mu_m) / 2:.1f}"))
    proj.append(("Win chance", f"{h} {float(C.pm[C.ks > 0].sum() + C.pm[C.ks == 0].sum() / 2):.0%}, {a} {float(C.pm[C.ks < 0].sum() + C.pm[C.ks == 0].sum() / 2):.0%}"))
    if C.mode == "blend":
        proj.append(("How the two are combined", "weights fit on 2018-2025: the book's line carries ~all the weight because the model adds nothing beyond it (see record)"))
    sec.append(("Projection", proj))
    sec.append(("Team ratings", C.team_table()))
    sec.append(("Quarterbacks", C.qb_rows()))
    sec.append(("Last 4 games", [f"{a}: " + " | ".join(C.recent(a)), f"{h}: " + " | ".join(C.recent(h))]))
    inj_rows, inj = C.injuries()
    sec.append(("Injury report (nflverse, this week)", inj_rows))
    cond = [("Stadium", WX.describe(wx, roof_kind))]
    if wnote:
        cond.append(("Weather adjustment", wnote))
    sec.append(("Conditions", cond))
    # ---- checks
    for n in C.qb_notes:
        checks.append(Check("warn", n))
    final = pd.notna(r.home_score)
    if final:
        checks.append(Check("warn", "This game is already final: this is what the data said before kickoff."))
    kickoff = pd.Timestamp(f"{pd.Timestamp(r.date).date()} {r.gametime}").tz_localize("America/New_York")
    if not final and kickoff <= pd.Timestamp.now(tz="America/New_York"):
        checks.append(Check("fail", "This game has already kicked off: pre-game numbers only."))
    if C.mode == "model":
        checks.append(Check("warn", "No book line in the data for this game: model alone, which the backtest shows is weaker."))
    for side_ in ("home", "away"):
        nm = r[f"{side_}_qb_name"]
        if pd.isna(nm):
            checks.append(Check("warn", f"{r[side_ + '_team']} starting QB not listed yet."))
        elif inj is not None and not inj.empty:
            hit = inj[(inj.full_name == nm) & inj.report_status.isin(["Out", "Doubtful"])]
            if len(hit):
                checks.append(Check("fail", f"{nm} ({r[side_ + '_team']} QB) is {hit.iloc[0].report_status} on the injury report but listed as the starter."))
            q = inj[(inj.full_name == nm) & (inj.report_status == "Questionable")]
            if len(q):
                checks.append(Check("warn", f"{nm} is Questionable: re-check before kickoff."))
    if not final:
        try:
            checks += [Check("warn", x) for x in D.starter_warnings(r, C.g_all)]
        except Exception:       # context only: never let it block a verdict
            pass
    if not final and pd.Timestamp(r.date).date() > today_et() + dt.timedelta(days=3):
        checks.append(Check("warn", "Injury reports for this week aren't final yet."))
    for t in (h, a):
        if C.R.loc[t, "gp"] < 3:
            checks.append(Check("warn", f"{t} has only {int(C.R.loc[t, 'gp'])} games this season in the data: ratings lean on last season."))
    # ---- record
    cal = C.cal.get("cal", {})
    rec = {}
    if market in ("moneyline",):
        c = cal.get("moneyline", {})
        rec = dict(summary=f"Win chances, tested on {c.get('test_seasons')} ({c.get('n_test')} games, both teams counted): Brier {c.get('brier', 0):.3f} vs 0.250 for a coin flip.", bands=c.get("bands"))
    elif market in ("spread", "team_total"):
        c = cal.get("spread", {}); mv = cal.get("model_vs_line", {})
        rec = dict(summary=(f"At the book's closing spread, {c.get('test_seasons')}: Brier {c.get('brier', 0):.3f} vs {c.get('brier_coin', 0.25):.3f} coin flip (no edge). "
                            f"The team-data model alone, when it disagreed with the closing spread by 3+ points, covered {mv.get('hit_3plus', 0):.1%} of {mv.get('n_3plus')} games ({mv.get('seasons')})."),
                   bands=c.get("bands"))
    elif market == "total":
        c = cal.get("total", {}); mv = cal.get("model_vs_total", {})
        rec = dict(summary=(f"At the book's closing total, {c.get('test_seasons')}: Brier {c.get('brier', 0):.3f} vs {c.get('brier_coin', 0.25):.3f} coin flip. "
                            f"Model alone, 3+ points off the closing total: {mv.get('hit_3plus', 0):.1%} of {mv.get('n_3plus')} games."), bands=c.get("bands"))
    result = None
    if final:
        hs, as_ = int(r.home_score), int(r.away_score)
        result = f"Final: {a} {as_}, {h} {hs}"
        mg = hs - as_ if is_home else as_ - hs
        if market == "spread":
            v = mg + float(line); result += f" -> pick {'WON' if v > 0 else 'PUSHED' if v == 0 else 'LOST'}"
        elif market == "moneyline":
            result += f" -> pick {'WON' if mg > 0 else 'LOST'}"
        elif market == "total":
            tt = hs + as_; ok = tt > line if side == "over" else tt < line
            result += f" -> pick {'PUSHED' if tt == line else 'WON' if ok else 'LOST'}"
        elif market == "team_total":
            tt = hs if is_home else as_; ok = tt > line if side == "over" else tt < line
            result += f" -> pick {'PUSHED' if tt == line else 'WON' if ok else 'LOST'}"
    model = ("Opponent-adjusted team ratings from nflverse play-by-play (EPA per play, dropback and rush EPA, success rate, points, pace), "
             "rebuilt from every snap before kickoff; starting-QB adjustment from EPA per dropback; regression fit on 2015-2025; "
             "score distribution weighted by how often NFL games land on each number. Tested walk-forward on 2018-2025.")
    return Verdict("NFL", pick, title, w, pu, l, sec, checks, model, rec, result, other_side)
