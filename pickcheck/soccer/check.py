"""Check one soccer pick: win / draw / double chance / draw no bet / handicap / total / team total / BTTS."""
from __future__ import annotations

import numpy as np
import pandas as pd

from ..common import Check, Verdict, load_cal, today_et
from . import data as D
from . import model as SM


def find_fixture(team, opp=None, date=None):
    f = D.fixtures()
    names = sorted(set(f.home) | set(f.away))
    t = D.match_team(team, names)
    o = D.match_team(opp, names) if opp else None
    if t is None:
        return None, None, None
    x = f[(f.home == t) | (f.away == t)]
    if o:
        x = x[(x.home == o) | (x.away == o)]
    if date:
        x = x[x.date == pd.Timestamp(date)]
    x = x.sort_values("date")
    return (x.iloc[0] if len(x) else None), t, o


def match_model(fx):
    """Everything the match markets need for one fixture row: the team-data model, the current prices (vig removed) and
    the final score matrix fit to the backtested blend of the two."""
    L = fx.Div
    h, a = fx.home, fx.away
    df = D.load(L)
    d0 = pd.Timestamp(fx.date)
    tr = df[(df.date < d0) & df.FTHG.notna()]
    tr = tr[tr.date >= d0 - pd.Timedelta(days=int(365 * 2.5))]
    fg = SM.fit_poisson(tr, "FTHG", "FTAG", d0)
    trs = tr.dropna(subset=["HST", "AST"]) if "HST" in tr else tr.iloc[0:0]
    fs = SM.fit_poisson(trs, "HST", "AST", d0) if len(trs) >= 150 else None
    conv = (trs.FTHG.sum() + trs.FTAG.sum()) / max(trs.HST.sum() + trs.AST.sum(), 1) if fs else 0.3
    lh0, la0 = SM.rates(fg, fs, conv, h, a)
    M0 = SM.score_matrix(lh0, la0)
    cal = load_cal("soccer")
    checks = []
    oh, od, oa = (pd.to_numeric(fx.get(c), errors="coerce") for c in ("AvgH", "AvgD", "AvgA"))
    oo, ou = pd.to_numeric(fx.get("Avg>2.5"), errors="coerce"), pd.to_numeric(fx.get("Avg<2.5"), errors="coerce")
    mode = "model"
    lh, la = lh0, la0
    mH = mD = mA = mO = None
    if pd.notna(oh) and pd.notna(od) and pd.notna(oa):
        mH, mD, mA = D.devig(oh, od, oa)
        w1 = cal.get("w_1x2", 0.0)
        tH, tA = w1 * SM.probs_1x2(M0)[0] + (1 - w1) * mH, w1 * SM.probs_1x2(M0)[2] + (1 - w1) * mA
        if pd.notna(oo) and pd.notna(ou):
            mO = D.devig(oo, ou)[0]
        else:
            mO = SM.p_over(M0, 2.5)[0]; checks.append(Check("warn", "No over/under 2.5 price in the data: goal total from the model."))
        w2 = cal.get("w_ou", 0.0)
        tO = w2 * SM.p_over(M0, 2.5)[0] + (1 - w2) * mO
        lh, la = SM.fit_to_targets(lh0, la0, tH, tA, tO)
        mode = "market"
    else:
        checks.append(Check("warn", "No current prices in the fixture file: model alone, which the backtest shows is clearly weaker than the market."))
    M = SM.score_matrix(lh, la)
    return dict(L=L, h=h, a=a, df=df, tr=tr, fg=fg, lh0=lh0, la0=la0, M0=M0, lh=lh, la=la, M=M, mode=mode, checks=checks, cal=cal,
                mH=mH, mD=mD, mA=mA, mO=mO)


def check_match(market, team, opp=None, line=None, side=None, date=None):
    fx, t, o = find_fixture(team, opp, date)
    if fx is None:
        raise SystemExit(f"No upcoming fixture found for '{team}'" + (f" vs '{opp}'" if opp else "") +
                         " in football-data.co.uk's fixture list (it covers about a week ahead in 22 European leagues).")
    X = match_model(fx)
    L, h, a, df, tr, fg = X["L"], X["h"], X["a"], X["df"], X["tr"], X["fg"]
    lh0, la0, M0, lh, la, M, mode, checks, cal = X["lh0"], X["la0"], X["M0"], X["lh"], X["la"], X["M"], X["mode"], X["checks"], X["cal"]
    mH, mD, mA, mO = X["mH"], X["mD"], X["mA"], X["mO"]
    is_home = (t == h)
    other = a if is_home else h
    kind = {"win": "win", "draw": "draw", "double_chance": "double_chance", "dnb": "dnb", "handicap": "handicap",
            "total": "total", "team_total": "team_total", "btts": "btts"}.get(market)
    if kind is None:
        raise SystemExit(f"Unknown soccer market {market}")
    w, pu, l = SM.market(M, kind, side, line, is_home)
    label = {"win": lambda: f"{t} to win", "draw": lambda: f"{h} v {a} draw", "double_chance": lambda: f"{t} or draw (double chance)", "dnb": lambda: f"{t} draw no bet",
             "handicap": lambda: f"{t} {line:+g} (Asian handicap)", "total": lambda: f"{h} v {a} {side} {line:g} goals",
             "team_total": lambda: f"{t} {side} {line:g} goals", "btts": lambda: f"{h} v {a} both teams to score: {side}"}[kind]()
    other_side = {"win": lambda: "not winning", "draw": lambda: "no draw", "double_chance": lambda: f"{other} to win", "dnb": lambda: f"{other} draw no bet",
                  "handicap": lambda: f"{other} {-(line or 0):+g}", "total": lambda: f"{'under' if side == 'over' else 'over'} {line}",
                  "team_total": lambda: f"{'under' if side == 'over' else 'over'}", "btts": lambda: "no" if side == "yes" else "yes"}[kind]()
    # ---- data sections
    p0 = SM.probs_1x2(M0); pf = SM.probs_1x2(M)
    proj = [("Model alone (team data)", f"{h} {lh0:.2f} - {la0:.2f} {a} expected goals; {h} {p0[0]:.0%} / draw {p0[1]:.0%} / {a} {p0[2]:.0%}; over 2.5 {SM.p_over(M0, 2.5)[0]:.0%}")]
    if mode == "market":
        proj.append(("Current prices, vig removed", f"{h} {mH:.0%} / draw {mD:.0%} / {a} {mA:.0%}; over 2.5 {mO:.0%}  (average across bookmakers, football-data.co.uk)"))
        proj.append(("Final (fit to the backtested blend)", f"{h} {lh:.2f} - {la:.2f} {a}; {h} {pf[0]:.0%} / draw {pf[1]:.0%} / {a} {pf[2]:.0%}"))
        proj.append(("Why the prices carry the weight", f"backtest on {cal.get('n', 0):,} matches: the best blend puts {cal.get('w_1x2', 0):.0%} weight on the model"))
    i, j = np.indices(M.shape)
    top = sorted(((M[x, y], f"{x}-{y}") for x in range(5) for y in range(5)), reverse=True)[:5]
    proj.append(("Most likely scores", ", ".join(f"{s} {p:.0%}" for p, s in top)))
    proj.append(("Both teams score", f"{float(M[1:, 1:].sum()):.0%}"))
    rank = lambda d, k, rev: sorted(d, key=lambda z: -d[z] if rev else d[z]).index(k) + 1
    teams_now = sorted(set(df[df.season == df.season.max()].home))
    att = {x: fg["att"].get(x, 0) for x in teams_now}; dfn = {x: fg["dfn"].get(x, 0) for x in teams_now}
    rows = [f"{'':30}{h[:14]:>15}{a[:14]:>15}"]
    cur = tr[tr.season == tr.season.max()]

    def stat(team):
        hm, aw = cur[cur.home == team], cur[cur.away == team]
        gp = len(hm) + len(aw)
        gf = hm.FTHG.sum() + aw.FTAG.sum(); ga = hm.FTAG.sum() + aw.FTHG.sum()
        sf = hm.HST.sum() + aw.AST.sum() if "HST" in cur else np.nan; sa = hm.AST.sum() + aw.HST.sum() if "HST" in cur else np.nan
        pts = 3 * ((hm.FTHG > hm.FTAG).sum() + (aw.FTAG > aw.FTHG).sum()) + (hm.FTHG == hm.FTAG).sum() + (aw.FTAG == aw.FTHG).sum()
        return dict(gp=gp, gf=gf / max(gp, 1), ga=ga / max(gp, 1), sf=sf / max(gp, 1), sa=sa / max(gp, 1), ppg=pts / max(gp, 1))
    sh, sa_ = stat(h), stat(a)
    n_t = len(teams_now)
    rows.append(f"{'Attack rating (rank of ' + str(n_t) + ')':30}{f'{np.exp(att.get(h, 0)):.2f} ({rank(att, h, True) if h in att else "-"})':>15}{f'{np.exp(att.get(a, 0)):.2f} ({rank(att, a, True) if a in att else "-"})':>15}")
    rows.append(f"{'Defense rating (lower = better)':30}{f'{np.exp(dfn.get(h, 0)):.2f} ({rank(dfn, h, False) if h in dfn else "-"})':>15}{f'{np.exp(dfn.get(a, 0)):.2f} ({rank(dfn, a, False) if a in dfn else "-"})':>15}")
    for lab, k, fmt in [("Games this season", "gp", "{:.0f}"), ("Points per game", "ppg", "{:.2f}"), ("Goals for / game", "gf", "{:.2f}"),
                        ("Goals against / game", "ga", "{:.2f}"), ("Shots on target for / game", "sf", "{:.1f}"), ("Shots on target against / game", "sa", "{:.1f}")]:
        rows.append(f"{lab:30}{fmt.format(sh[k]):>15}{fmt.format(sa_[k]):>15}")
    rows.append("Ratings: goals and shots on target, opponent-adjusted, last ~2.5 seasons with recent matches weighted most (1.00 = league average).")

    def form(team, n=6):
        x = tr[(tr.home == team) | (tr.away == team)].tail(n)
        return " ".join(("W" if (r.home == team and r.FTHG > r.FTAG) or (r.away == team and r.FTAG > r.FTHG) else "D" if r.FTHG == r.FTAG else "L") +
                        f"({int(r.FTHG)}-{int(r.FTAG)} {'v' if r.home == team else '@'} {r.away if r.home == team else r.home})" for r in x.itertuples())
    h2h = tr[((tr.home == h) & (tr.away == a)) | ((tr.home == a) & (tr.away == h))].tail(4)
    sec = [("Projection", proj), ("Teams", rows), ("Last 6 (oldest first)", [f"{h}: {form(h)}", f"{a}: {form(a)}"])]
    if len(h2h):
        sec.append(("Recent meetings", [f"{r.date:%b %Y}: {r.home} {int(r.FTHG)}-{int(r.FTAG)} {r.away}" for r in h2h.itertuples()]))
    rec_key = {"win": "bands_1x2", "draw": "bands_1x2", "double_chance": "bands_1x2", "dnb": "bands_1x2", "handicap": "bands_1x2",
               "total": "bands_ou", "team_total": "bands_ou", "btts": "bands_btts_fit"}[kind]
    mv = cal.get("model_vs_market", {})
    sl = lambda c: f"20{c[:2]}-{c[2:]}"
    seas = f"{sl(str(cal.get('fit_seasons', '2324'))[:4])} to {sl(str(cal.get('seasons', '2627'))[-4:])}"
    rec = dict(summary=(f"Tested walk-forward on {cal.get('n', 0):,} matches in 22 leagues, {seas}, against average closing prices. "
                        f"When the team-data model disagreed with the closing price by 8+ points ({mv.get('n')} matches), it gave its side "
                        f"{mv.get('model', 0):.0%}, the market {mv.get('market', 0):.0%}, and it happened {mv.get('actual', 0):.0%}."),
               bands=cal.get(rec_key))
    checks.append(Check("warn", "Lineups aren't in this data: confirm key players start (lineups come ~1 hour before kickoff)."))
    when = f"{pd.Timestamp(fx.date):%a %b %-d} {fx.get('Time', '')} UK time"
    title = f"{h} v {a}, {D.LEAGUES.get(L, L)}, {when}"
    model = ("Per-league Poisson ratings on goals and shots on target (opponent-adjusted, time-decayed, ridge toward average), "
             "Dixon-Coles low-score correction; scoring rates then fit to the backtested blend with current prices so every market "
             "(1X2, handicaps, totals, BTTS) comes from one consistent score matrix.")
    return Verdict("Soccer", label, title, w, pu, l, sec, checks, model, rec, None, other_side)
