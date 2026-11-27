"""Check one MLB game pick (moneyline, run line, total, team total)."""
from __future__ import annotations

import numpy as np
import pandas as pd

from ..common import Check, Verdict, load_cal, platt_apply, today_et
from .. import teams as T
from . import data as D
from . import game as G


def find_game(team, opp=None, date=None):
    d0 = pd.Timestamp(date or today_et())
    for season in (d0.year, d0.year + 1):
        try:
            s = D.schedule(season)
        except Exception:
            continue
        x = s[((s.home == team) | (s.away == team))]
        if opp:
            x = x[(x.home == opp) | (x.away == opp)]
        x = x[x.date == d0] if date else x[x.date >= d0]
        if len(x):
            return x.sort_values("date").iloc[0]
    return None


def check_game(market, team, line=None, side=None, opp=None, date=None):
    team = team if team in T.MLB else T.find("mlb", team)
    opp = opp and (opp if opp in T.MLB else T.find("mlb", opp))
    r = find_game(team, opp, date)
    if r is None:
        raise SystemExit(f"No MLB game found for {team}" + (" (it's the offseason: Opening Day is in late March)" if today_et().month in (11, 12, 1, 2) else ""))
    season = int(r.date.year)
    sched = D.schedule(season)
    F = G.weekly_features(sched[sched.gamePk == r.gamePk].assign(hs=0, as_=0, detailed="Final"), season)
    if F.empty:
        raise SystemExit("Not enough games yet this season to rate the teams.")
    f = F.iloc[0].to_dict()
    cal = load_cal("mlb_game")
    th = cal["params"]
    lh, la = G.rates(f, th)
    M, p_home, tie, xh = G.probs(lh, la, th["r"])
    i, j = np.indices(M.shape)
    h, a = r.home, r.away
    is_home = team == h
    other = a if is_home else h
    if market == "moneyline":
        ph = float(platt_apply(cal["moneyline"]["platt"], p_home))
        w = ph if is_home else 1 - ph; pu = 0.0
        pick, other_side, rk = f"{team} moneyline vs {other}", f"{other} moneyline", "moneyline"
    elif market == "spread":
        ln = float(line)
        mg = (i - j) if is_home else (j - i)
        wt = xh if is_home else 1 - xh
        w = float(M[((mg + ln) > 0) & (mg != 0)].sum()) + tie * ((wt if 1 + ln > 0 else 0) + ((1 - wt) if -1 + ln > 0 else 0))
        if abs(ln) == 1.5:
            plh = float(platt_apply(cal["runline"]["platt"], float(M[(i - j) >= 2].sum())))
            if is_home and ln == -1.5:
                w = plh
        pu = 0.0
        pick, other_side, rk = f"{team} {ln:+g} (run line) vs {other}", f"{other} {-ln:+g}", "runline"
    elif market in ("total", "team_total"):
        tot = (i + j + (i == j)) if market == "total" else ((i + (i == j) * xh) if is_home else (j + (i == j) * (1 - xh)))
        over, pu, under = float(M[tot > line].sum()), float(M[tot == line].sum()), float(M[tot < line].sum())
        if market == "total" and line == 8.5:
            over = float(platt_apply(cal["total"]["platt"], over)); under = 1 - over
        w = over if side == "over" else under
        pick = f"{a}/{h} {side} {line:g} runs" if market == "total" else f"{team} team total {side} {line:g}"
        other_side, rk = f"{'under' if side == 'over' else 'over'} {line:g}", "total"
    else:
        raise SystemExit(f"Unknown MLB market {market}")
    l = max(0.0, 1 - w - pu)
    spt, lg = G.sp_table(season, r.date)
    def sp_row(pid, name):
        if pd.isna(pid) or pid not in spt.index:
            return f"{name or 'TBD'}: no MLB innings in the data (treated as league average)"
        x = spt.loc[pid]
        return f"{name}: FIP-type rating {x.d_fip:+.2f} runs/9 vs average (shrunk; {x.ip:.0f} IP weighted), K% {x.k_pct:.1%}, {x.ip_per_gs:.1f} IP per start" if pd.notna(x.ip_per_gs) else f"{name}: {x.d_fip:+.2f} vs average"
    proj = [("Expected runs", f"{h} {lh:.2f}, {a} {la:.2f} (total {lh + la:.1f})"),
            ("Win chance", f"{h} {float(platt_apply(cal['moneyline']['platt'], p_home)):.0%}, {a} {1 - float(platt_apply(cal['moneyline']['platt'], p_home)):.0%} (calibrated)"),
            ("Chance of extra innings", f"{tie:.0%}")]
    sec = [("Projection", proj), ("Probable starters", [(a, sp_row(r.ap, r.ap_name)), (h, sp_row(r.hp, r.hp_name))]),
           ("Team run ratings (before the starter)", [(h, f"{f['lh0']:.2f} expected runs at home vs this opponent"), (a, f"{f['la0']:.2f} expected runs")])]
    checks = [Check("warn", "Probable pitchers change: confirm the starter and the lineup (posted ~3 hours before first pitch).")]
    if r.state == "Final":
        checks.append(Check("warn", "This game is already final: pre-game numbers only."))
        sec.append(("Result", [("Final", f"{a} {int(r.as_)}, {h} {int(r.hs)}")]))
    c = cal.get(rk, {})
    rec = dict(summary=c.get("summary", ""), bands=c.get("bands"))
    title = f"{a} @ {h}, {pd.Timestamp(r.time).tz_convert('America/New_York'):%a %b %-d %-I:%M %p} ET" if r.time else f"{a} @ {h}, {r.date:%a %b %-d}"
    model = ("Team run ratings (weighted Poisson on runs, home field, recent games weighted most, refit weekly) x the probable "
             "starters' shrunk FIP; runs negative binomial; extra innings split by strength; probabilities calibrated on 2025, tested on 2026.")
    return Verdict("MLB", pick, title, w, pu, l, sec, checks, model, rec, None, other_side)


def check_prop(player, stat, side, line, date=None):
    raise SystemExit("MLB player props (hits, total bases, strikeouts, home runs) aren't built yet: they need a game-log backtest "
                     "before Opening Day. MLB game markets (moneyline, run line, totals) work.")
