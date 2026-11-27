"""NBA game model: spread, moneyline, total.

Ratings before every game date, from earlier games only (this season + last season, decayed):
  points per 100 possessions (offense o vs defense d) = mu + off[o] + def[d] + hfa*home   (weighted ridge)
  possessions = mu + pace[o] + pace[d];  points per game the same way.
Injuries: every rotation player has an on/off number (team margin per 48 with him on the floor minus without him,
  decayed and shrunk toward 0). A missing player costs his team on/off x (his minutes / 48); the regression decides
  how much of that is real. Back-to-backs flagged from the schedule.
Projection: margin and total are linear regressions on those features, fit on earlier seasons only.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

P = dict(decay=0.985, carry=0.35, lam=4.0, k_onoff=900.0, d_player=0.97, carry_player=0.6, rot_min=12.0)


def ratings_asof(tb, date, season, teams, P=P):
    h = tb[(tb.date < date) & (tb.season >= season - 1) & tb.poss.notna()]
    if len(h) == 0:
        return None
    w0 = P["decay"] ** ((date - h.date).dt.days.values) * P["carry"] ** (season - h.season.values)
    idx = {t: i for i, t in enumerate(teams)}
    o = h.team.map(idx); d = h.opp.map(idx)
    ok = (o.notna() & d.notna()).values
    h, w0, o, d = h[ok], w0[ok], o[ok].astype(int).values, d[ok].astype(int).values
    n, m = len(teams), len(h)
    X = np.zeros((m, 2 * n + 2)); X[np.arange(m), o] = 1; X[np.arange(m), n + d] = 1
    X[:, 2 * n] = np.where(h.home.values == 1, 1.0, -1.0); X[:, 2 * n + 1] = 1
    pen = np.r_[np.ones(2 * n), 0, 0] * P["lam"]
    R = pd.DataFrame(index=teams)
    for met in ("ortg", "poss", "pts"):
        y = h[met].values.astype(float)
        Xw = X * w0[:, None]
        beta = np.linalg.solve(X.T @ Xw + np.diag(pen), Xw.T @ y)
        R["off_" + met] = beta[:n]; R["def_" + met] = beta[n:2 * n]
        R.attrs["mu_" + met] = float(beta[-1]); R.attrs["hfa_" + met] = float(beta[2 * n])
    cur = h[h.season == season]
    R["gp"] = cur.groupby("team").game_id.nunique().reindex(teams).fillna(0).astype(int)
    R["net"] = R.off_ortg - R.def_ortg
    return R


def player_walk(pb, P=P):
    """Pre-game player state for every player-game row: decayed minutes, on/off margin per 48 (shrunk), last team/date."""
    d = pb.sort_values(["date", "game_id"]).reset_index(drop=True)
    tm = d[d.played].groupby(["game_id", "team"]).pm.sum()   # sum of player +/- = 5 x team margin
    d["team_margin"] = (d.set_index(["game_id", "team"]).index.map(tm) / 5.0).astype(float)
    n = len(d)
    out = dict(avg_min=np.full(n, np.nan), onoff=np.full(n, np.nan), last_team=np.empty(n, dtype=object), last_date=np.full(n, np.datetime64("NaT"), dtype="datetime64[ns]"))
    st = {}
    pid = d.pid.values; season = d.season.values; played = d.played.values; mins = d["min"].values
    pm = d.pm.values; tmg = d.team_margin.values; team = d.team.values; date = d.date.values
    for i in range(n):
        p = pid[i]
        s = st.get(p)
        if s is None:
            s = dict(mn=0.0, md=0.0, on=0.0, onm=0.0, off=0.0, offm=0.0, season=season[i], team=None, date=None); st[p] = s
        if s["season"] != season[i]:
            for k in ("mn", "md", "on", "onm", "off", "offm"):
                s[k] *= P["carry_player"]
            s["season"] = season[i]
        out["avg_min"][i] = s["mn"] / s["md"] if s["md"] > 0 else np.nan
        onr = s["on"] / s["onm"] * 48 if s["onm"] > 0 else 0.0
        offr = s["off"] / s["offm"] * 48 if s["offm"] > 0 else 0.0
        shrink = s["onm"] / (s["onm"] + P["k_onoff"])
        out["onoff"][i] = (onr - offr) * shrink
        out["last_team"][i] = s["team"]; out["last_date"][i] = s["date"] if s["date"] is not None else np.datetime64("NaT")
        if played[i]:
            dm = P["d_player"]
            s["mn"] = s["mn"] * dm + mins[i]; s["md"] = s["md"] * dm + 1
            s["on"] = s["on"] * dm + pm[i]; s["onm"] = s["onm"] * dm + mins[i]
            s["off"] = s["off"] * dm + (tmg[i] - pm[i]); s["offm"] = s["offm"] * dm + max(48 - mins[i], 0)
            s["team"] = team[i]; s["date"] = date[i]
    for k, v in out.items():
        d[k] = v
    return d, st


def missing_value(d, P=P):
    """Per (game_id, team): value lost to absent rotation players (sum of on/off x minutes/48)."""
    rot = d[(d.avg_min >= P["rot_min"]) & (d.last_team == d.team) & ((d.date - d.last_date).dt.days <= 21)]
    miss = rot[~rot.played]
    v = (miss.onoff * miss.avg_min / 48).groupby([miss.game_id, miss.team]).sum()
    n = miss.groupby([miss.game_id, miss.team]).size()
    names = miss.groupby([miss.game_id, miss.team]).athlete_display_name.apply(lambda s: ", ".join(s))
    return v, n, names


def features(games, R, P=P):
    """games: rows with home, away (abbr), b2b_h, b2b_a, miss_h, miss_a."""
    f = pd.DataFrame(index=games.index)
    H, A = games.home.values, games.away.values
    g = lambda col, t: R[col].reindex(t).values
    # each game's possessions appear twice (once per offense), so a matchup's pace is mu + half the four terms
    pace = R.attrs["mu_poss"] + 0.5 * (g("off_poss", H) + g("def_poss", H) + g("off_poss", A) + g("def_poss", A))
    f["pace"] = pace
    rh = g("off_ortg", H) + g("def_ortg", A); ra = g("off_ortg", A) + g("def_ortg", H)
    f["d_rtg"] = (rh - ra) * pace / 100
    f["s_rtg"] = (2 * R.attrs["mu_ortg"] + rh + ra) * pace / 100
    f["d_pts"] = (g("off_pts", H) + g("def_pts", A)) - (g("off_pts", A) + g("def_pts", H))
    f["s_pts"] = (g("off_pts", H) + g("def_pts", A)) + (g("off_pts", A) + g("def_pts", H))
    f["b2b_h"] = games.b2b_h.values.astype(float); f["b2b_a"] = games.b2b_a.values.astype(float)
    f["inj"] = games.miss_a.values - games.miss_h.values          # positive = the away team is missing more value
    f["inj_s"] = games.miss_a.values + games.miss_h.values
    f["hfa"] = 1.0 - games.neutral.values.astype(float)
    return f


MARGIN_X = ["d_rtg", "d_pts", "inj", "b2b_h", "b2b_a", "hfa"]
TOTAL_X = ["s_rtg", "s_pts", "pace", "inj_s", "b2b_h", "b2b_a"]


def fit_linear(F, xs, y):
    A = np.c_[F[xs].values, np.ones(len(F))]
    b, *_ = np.linalg.lstsq(A, F[y].values, rcond=None)
    return dict(coef=b.tolist(), xs=xs, sd=float((F[y].values - A @ b).std()))


def predict_linear(m, F):
    return np.c_[F[m["xs"]].values, np.ones(len(F))] @ np.array(m["coef"])
