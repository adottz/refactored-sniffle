"""Premier League player props: anytime goal, 2+ goals, to assist, goal or assist, to be carded.

Data: the official Fantasy Premier League API (fantasy.premierleague.com): per gameweek, every player's minutes, starts,
goals, assists, cards, expected goals (xG) and expected assists (xA); player status and injury news; fixtures.
Model, per player and match, from earlier gameweeks only:
  team expected goals   = the match model fit to the match prices (same as the 1X2 / totals markets)
  his share             = his xG / (his team's xG while he was on the pitch), pulled toward his position's average
                          (xA share for assists); the pull strength is fit on past gameweeks
  minutes               = start chance and minutes as a starter / sub from recent gameweeks (books void the bet if he
                          doesn't play, so the chance is for when he plays); a confirmed lineup can be passed in
  goals ~ Poisson(team xG x share x minutes / 90 x c); cards from his booking rate per 90 x the match's expected
  cards for his team (referee and opponent, from the cards market model) vs his usual matches, when that tested in
python -m pickcheck.soccer.players --validate   (walk-forward through this season; saves calibration/soccer_players.json)
"""
from __future__ import annotations

import argparse
import re
import unicodedata

import numpy as np
import pandas as pd

from ..common import OVERRIDES, Check, Verdict, band_table, get_json, is_out, load_cal, path, save_cal

from . import data as D
from . import model as SM

API = "https://fantasy.premierleague.com/api"
POS = {1: "GK", 2: "DEF", 3: "MID", 4: "FWD"}
DECAY = 0.85        # per gameweek, for start chance and minutes
MARKETS = ("goal", "goal2", "assist", "goal_or_assist", "card")
LABEL = {"goal": "anytime goal", "goal2": "2+ goals", "assist": "to assist", "goal_or_assist": "goal or assist", "card": "to be carded"}
PRM0 = dict(Kg=2.0, Ka=2.0, Kc=900.0, cg=1.0, ca=1.0, cg2=1.0, cga=1.0, cc=1.0, beta=0.0, ca_GK=1.0, ca_DEF=1.0, ca_MID=1.0, ca_FWD=1.0,
            card_a=1.0, card_b=0.0)


# ---------------------------------------------------------------- data
def bootstrap():
    return get_json(f"{API}/bootstrap-static/", path("soccer", "fpl", "bootstrap.json"), 4.0)


def fixtures():
    return pd.DataFrame(get_json(f"{API}/fixtures/", path("soccer", "fpl", "fixtures.json"), 4.0))


def live(gw, finished):
    return get_json(f"{API}/event/{gw}/live/", path("soccer", "fpl", f"live_{gw}.json"), None if finished else 3.0)


def fd_names(b):
    """FPL team name -> football-data.co.uk team name."""
    f = D.load("E0", [D.season_code()])
    names = sorted(set(f.home) | set(f.away))
    fix = {"Man Utd": "Man United", "Spurs": "Tottenham"}
    return {t["name"]: D.match_team(fix.get(t["name"], t["name"]), names) for t in b["teams"]}


def player_games():
    """One row per player per finished gameweek (single-fixture gameweeks), with his team's match totals."""
    b = bootstrap(); fx = fixtures()
    teams = {t["id"]: t["name"] for t in b["teams"]}
    el = pd.DataFrame(b["elements"])[["id", "web_name", "first_name", "second_name", "team", "element_type"]]
    rows = []
    for e in b["events"]:
        if not e["finished"]:
            continue
        for x in live(e["id"], True)["elements"]:
            s = x["stats"]
            rows.append(dict(id=x["id"], gw=e["id"], minutes=s["minutes"], starts=s["starts"], goals=s["goals_scored"], assists=s["assists"],
                             cards=s["yellow_cards"] + s["red_cards"], xg=float(s["expected_goals"]), xa=float(s["expected_assists"])))
    G = pd.DataFrame(rows).merge(el, on="id")
    f = fx[fx.finished == True]
    side = pd.concat([f[["id", "event", "team_h", "team_a", "kickoff_time"]].rename(columns={"team_h": "team", "team_a": "opp"}).assign(home=1),
                      f[["id", "event", "team_a", "team_h", "kickoff_time"]].rename(columns={"team_a": "team", "team_h": "opp"}).assign(home=0)])
    n = side.groupby(["event", "team"]).size()
    side = side[side.set_index(["event", "team"]).index.map(n).values == 1]          # skip double gameweeks
    G = G.merge(side.rename(columns={"id": "fixture", "event": "gw"}), on=["gw", "team"], how="inner")
    tx = G.groupby(["fixture", "team"])[["xg", "xa"]].sum().rename(columns={"xg": "team_xg", "xa": "team_xa"})
    G = G.merge(tx, left_on=["fixture", "team"], right_index=True)
    G["team_name"] = G.team.map(teams); G["opp_name"] = G.opp.map(teams)
    G["pos"] = G.element_type.map(POS)
    return G.sort_values(["gw", "id"]).reset_index(drop=True), b


def team_xg_from_prices(oh, od, oa, oo=np.nan, ou=np.nan):
    """Expected goals for each side implied by the 1X2 and over/under 2.5 prices (vig removed)."""
    mH, mD, mA = D.devig(oh, od, oa)
    mO = D.devig(oo, ou)[0] if pd.notna(oo) and pd.notna(ou) else 0.52
    return SM.fit_to_targets(1.45, 1.15, mH, mA, mO)


def card_preds():
    """Walk-forward expected cards for each team in every Premier League match this season (the cards-market model:
    team ratings refit each week, shrunk, referee factor from the referee's earlier matches). Cached until new results."""
    from . import stats as ST
    cur = D.season_code()
    df = ST.prep(D.load("E0", D.league_seasons(3)))
    df = df[df.date.notna()]
    last = str(df[df.FTHG.notna()].date.max().date())
    cache = path("soccer", "fpl", "card_preds.parquet")
    if cache.exists():
        C = pd.read_parquet(cache)
        if len(C) and C["asof"].iloc[0] == last:
            return C
    cal = load_cal("soccer_stats").get("stats", {}).get("cards", {})
    df["ref_f"] = ST.referee_walk(df) if "Referee" in df else 1.0
    df["wk"] = df.date.dt.to_period("W")
    rows = []
    for wk, grp in df[(df.season == cur) & df.FTHG.notna()].groupby("wk"):
        d0 = grp.date.min()
        tr = df[(df.date < d0) & (df.date >= d0 - pd.Timedelta(days=int(365 * 2.5)))]
        f = ST.fit(tr, "cards", d0)
        if f is None:
            continue
        lgh, lga = float(tr.HK.mean()), float(tr.AK.mean())
        for r in grp.itertuples():
            lh, la = ST.rates(f, r.home, r.away)
            k = float(r.ref_f) if cal.get("use_ref") else 1.0
            rows.append(dict(home=r.home, away=r.away, date=r.date, cards_h=float(ST.shrink(lh, lgh, cal.get("alpha", 1.0))) * k,
                             cards_a=float(ST.shrink(la, lga, cal.get("alpha", 1.0))) * k))
    C = pd.DataFrame(rows).assign(asof=last)
    C.to_parquet(cache)
    return C


def attach_context(G, b):
    """Adds team_mkt_xg (from closing match prices) and pred_cards (expected team cards) to each player-game."""
    fd = D.load("E0", [D.season_code()])
    m = fd_names(b)
    G = G.copy()
    G["fd_team"] = G.team_name.map(m); G["fd_opp"] = G.opp_name.map(m)
    G["fd_home"] = np.where(G.home == 1, G.fd_team, G.fd_opp); G["fd_away"] = np.where(G.home == 1, G.fd_opp, G.fd_team)
    px = {}
    for _, r in fd.iterrows():
        oh, od, oa = r.get("AvgCH", np.nan), r.get("AvgCD", np.nan), r.get("AvgCA", np.nan)
        if pd.isna(oh):
            oh, od, oa = r.get("AvgH", np.nan), r.get("AvgD", np.nan), r.get("AvgA", np.nan)
        if pd.notna(oh) and pd.notna(od) and pd.notna(oa):
            px[(r.home, r.away)] = team_xg_from_prices(oh, od, oa, r.get("AvgC>2.5", r.get("Avg>2.5", np.nan)), r.get("AvgC<2.5", r.get("Avg<2.5", np.nan)))
    key = list(zip(G.fd_home, G.fd_away))
    G["team_mkt_xg"] = [np.nan if k not in px else (px[k][0] if h else px[k][1]) for k, h in zip(key, G.home)]
    C = card_preds()
    cm = {(r.home, r.away): (r.cards_h, r.cards_a) for r in C.itertuples()}
    G["pred_cards"] = [np.nan if k not in cm else (cm[k][0] if h else cm[k][1]) for k, h in zip(key, G.home)]
    return G


# ---------------------------------------------------------------- features
def priors(G):
    on = G[G.minutes > 0]
    pr = {}
    for p, x in on.groupby("pos"):
        pr[p] = dict(g=float(x.xg.sum() / max((x.team_xg * x.minutes / 90).sum(), 1e-9)),
                     a=float(x.xa.sum() / max((x.team_xa * x.minutes / 90).sum(), 1e-9)),
                     c=float(x.cards.sum() / max(x.minutes.sum(), 1)))
    return pr


def state(G, upto_gw):
    """Per player, from gameweeks before upto_gw: raw xG/xA/cards sums, start chance, minutes, usual card context."""
    h = G[G.gw < upto_gw]
    if h.empty:
        return pd.DataFrame()
    pr = priors(h)
    w = DECAY ** (upto_gw - 1 - h.gw)
    played = h.minutes > 0
    st = h.starts > 0
    pcards = h["pred_cards"] if "pred_cards" in h else pd.Series(np.nan, index=h.index)
    pc_ok = pcards.notna() & played
    h = h.assign(app_w=w * played, start_w=w * (st & played), sub_w=w * (~st & played), min_start=np.where(st, h.minutes, 0) * w,
                 min_sub=np.where(~st & played, h.minutes, 0) * w, on_xg=h.team_xg * h.minutes / 90, on_xa=h.team_xa * h.minutes / 90,
                 apps1=played.astype(float), ctx_num=np.where(pc_ok, pcards.fillna(0) * h.minutes, 0), ctx_den=np.where(pc_ok, h.minutes, 0))
    s = h.groupby("id").agg(xg_s=("xg", "sum"), xa_s=("xa", "sum"), on_xg_s=("on_xg", "sum"), on_xa_s=("on_xa", "sum"), cards_s=("cards", "sum"),
                            min_s=("minutes", "sum"), goals_s=("goals", "sum"), assists_s=("assists", "sum"), apps=("apps1", "sum"),
                            app_w=("app_w", "sum"), start_w=("start_w", "sum"), sub_w=("sub_w", "sum"), min_start=("min_start", "sum"),
                            min_sub=("min_sub", "sum"), ctx_num=("ctx_num", "sum"), ctx_den=("ctx_den", "sum"), pos=("pos", "last"), team=("team", "last"))
    dflt = pr.get("MID") or next(iter(pr.values()))
    s["pg"] = s.pos.map(lambda p: pr.get(p, dflt)["g"]); s["pa"] = s.pos.map(lambda p: pr.get(p, dflt)["a"])
    s["pc"] = s.pos.map(lambda p: pr.get(p, dflt)["c"])
    s["p_start"] = np.where(s.app_w > 0, s.start_w / s.app_w.clip(lower=1e-9), 0.5)
    s["m_start"] = np.where(s.start_w > 0, s.min_start / s.start_w.clip(lower=1e-9), 80.0).clip(45, 95)
    s["m_sub"] = np.where(s.sub_w > 0, s.min_sub / s.sub_w.clip(lower=1e-9), 18.0).clip(5, 45)
    s["ctx_hist"] = np.where(s.ctx_den > 0, s.ctx_num / s.ctx_den.clip(lower=1e-9), np.nan)
    return s


def prob_table(X, prm, lineup=None):
    """Chances when he plays, for every market. X: rows with state columns + team_xg (+ card_ctx).
    lineup: None (mix the starter / sub paths by his start chance) or an array of 1 (starts) / 0 (bench)."""
    sg = ((X.xg_s + prm["Kg"] * X.pg) / (X.on_xg_s + prm["Kg"])).values
    sa = ((X.xa_s + prm["Ka"] * X.pa) / (X.on_xa_s + prm["Ka"])).values
    c90 = (90 * (X.cards_s + prm["Kc"] * X.pc) / (X.min_s + prm["Kc"])).values
    ps = X.p_start.values if lineup is None else np.asarray(lineup, float)
    txg = X.team_xg.values.astype(float)
    sa = sa * X.pos.map(lambda p_: prm.get("ca_" + str(p_), 1.0)).values.astype(float)   # FPL assists vs xA differ by position
    ctx = (X.card_ctx.astype(float).fillna(1.0).values if "card_ctx" in X else np.ones(len(X))) ** prm["beta"]
    out = {k: np.zeros(len(X)) for k in MARKETS}
    exp_min = np.zeros(len(X))
    for w, m in ((ps, X.m_start.values), (1 - ps, X.m_sub.values)):
        f = m / 90
        lg = txg * sg * f * prm["cg"]
        out["goal"] += w * (1 - np.exp(-lg))
        l2 = txg * sg * f * prm["cg2"]
        out["goal2"] += w * (1 - np.exp(-l2) * (1 + l2))
        out["assist"] += w * (1 - np.exp(-txg * sa * f * prm["ca"]))
        out["goal_or_assist"] += w * (1 - np.exp(-txg * (sg * prm["cg"] + sa * prm["ca"]) * f * prm["cga"]))
        out["card"] += w * (1 - np.exp(-c90 * f * prm["cc"] * ctx))
        exp_min += w * m
    if prm.get("card_a", 1.0) != 1.0 or prm.get("card_b", 0.0) != 0.0:       # tested compression of the card spread
        z = np.log(np.clip(out["card"], 1e-6, 1 - 1e-6) / (1 - np.clip(out["card"], 1e-6, 1 - 1e-6)))
        out["card"] = 1 / (1 + np.exp(-(prm["card_a"] * z + prm["card_b"])))
    return out, dict(share_g=sg, share_a=sa, card90=c90, exp_min=exp_min)


# ---------------------------------------------------------------- validation
def _ll(p, y):
    p = np.clip(p, 1e-6, 1 - 1e-6)
    return float(-np.mean(y * np.log(p) + (1 - y) * np.log(1 - p)))


def fit_params(X, Y, use_ctx):
    from scipy.optimize import minimize, minimize_scalar
    prm = dict(PRM0)
    best = None
    for K in (0.5, 1, 2, 4, 8, 16):
        r = minimize_scalar(lambda c: _ll(prob_table(X, dict(prm, Kg=K, cg=c))[0]["goal"], Y["goal"]), bounds=(0.3, 3), method="bounded")
        best = min(best or (9, 0, 0), (r.fun, K, r.x))
    prm.update(Kg=best[1], cg=best[2])
    best = None
    for K in (0.5, 1, 2, 4, 8, 16):
        r = minimize_scalar(lambda c: _ll(prob_table(X, dict(prm, Ka=K, ca=c))[0]["assist"], Y["assist"]), bounds=(0.3, 3), method="bounded")
        best = min(best or (9, 0, 0), (r.fun, K, r.x))
    prm.update(Ka=best[1], ca=best[2])
    for pos in ("DEF", "MID", "FWD"):            # FPL counts assists more broadly than xA (rebounds, won penalties): by position
        m = (X.pos == pos).values
        if m.sum() >= 50:
            prm["ca_" + pos] = minimize_scalar(lambda c: _ll(prob_table(X[m], dict(prm, **{"ca_" + pos: c}))[0]["assist"], Y["assist"][m]),
                                               bounds=(0.3, 4), method="bounded").x
    prm["cg2"] = minimize_scalar(lambda c: _ll(prob_table(X, dict(prm, cg2=c))[0]["goal2"], Y["goal2"]), bounds=(0.2, 3), method="bounded").x
    prm["cga"] = minimize_scalar(lambda c: _ll(prob_table(X, dict(prm, cga=c))[0]["goal_or_assist"], Y["goal_or_assist"]), bounds=(0.3, 3), method="bounded").x
    best = None
    for K in (200, 450, 900, 1800, 3600, 7200):
        if use_ctx:
            r = minimize(lambda v: _ll(prob_table(X, dict(prm, Kc=K, cc=np.exp(v[0]), beta=v[1]))[0]["card"], Y["card"]), [0.0, 0.5], method="Nelder-Mead")
            cand = (r.fun, K, float(np.exp(r.x[0])), float(r.x[1]))
        else:
            r = minimize_scalar(lambda c: _ll(prob_table(X, dict(prm, Kc=K, cc=c, beta=0.0))[0]["card"], Y["card"]), bounds=(0.3, 3), method="bounded")
            cand = (r.fun, K, float(r.x), 0.0)
        best = min(best or (9, 0, 0, 0), cand)
    prm.update(Kc=best[1], cc=best[2], beta=best[3])
    from ..common import platt_fit
    pc = prob_table(X, dict(prm, card_a=1.0, card_b=0.0))[0]["card"]
    prm["card_a"], prm["card_b"] = platt_fit(pc, Y["card"])
    return {k: float(v) for k, v in prm.items()}


def build_rows(G):
    """Every player-game from gameweek 3 on with features from earlier gameweeks only (he played; prices known)."""
    rows = []
    for gw in sorted(G.gw.unique())[2:]:
        S = state(G, gw)
        cur = G[(G.gw == gw) & (G.minutes > 0) & G.team_mkt_xg.notna()]
        cur = cur[cur.id.isin(S.index[S.apps >= 1])]
        X = S.loc[cur.id.values].reset_index()
        X["gw"] = gw; X["team_xg"] = cur.team_mkt_xg.values
        X["card_ctx"] = np.clip(cur.pred_cards.values / X.ctx_hist.values, 0.6, 1.7)
        X["started"] = (cur.starts.values > 0).astype(float)
        hist = G[G.gw < gw]
        hp = hist[hist.minutes > 0].groupby("id").agg(g_games=("goals", lambda v: (v > 0).sum()), a_games=("assists", lambda v: (v > 0).sum()),
                                                      c_games=("cards", lambda v: (v > 0).sum()), n_games=("goals", "size"))
        X = X.merge(hp, left_on="id", right_index=True, how="left")
        for k, v in dict(goal=cur.goals > 0, goal2=cur.goals > 1, assist=cur.assists > 0, goal_or_assist=(cur.goals + cur.assists) > 0, card=cur.cards > 0).items():
            X["y_" + k] = v.values.astype(float)
        rows.append(X)
    return pd.concat(rows, ignore_index=True)


def validate():
    G, b = player_games()
    G = attach_context(G, b)
    print(f"player-games {len(G):,}; with match prices {G.team_mkt_xg.notna().mean():.0%}; with expected team cards {G.pred_cards.notna().mean():.0%}")
    R = build_rows(G)
    R.to_parquet(path("soccer", "fpl", "validation.parquet"))
    gws = sorted(R.gw.unique())
    half = gws[len(gws) // 2]
    tr, te = R[R.gw < half].reset_index(drop=True), R[R.gw >= half].reset_index(drop=True)
    Ytr = {k: tr["y_" + k].values for k in MARKETS}
    p0 = fit_params(tr, Ytr, use_ctx=False)
    p1 = fit_params(tr, Ytr, use_ctx=True)
    P0, _ = prob_table(te, p0); P1, _ = prob_table(te, p1)
    keep_ctx = float(np.mean((P1["card"] - te.y_card) ** 2)) < float(np.mean((P0["card"] - te.y_card) ** 2))
    prm_split = p1 if keep_ctx else p0
    Pm = P1 if keep_ctx else P0
    PL, _ = prob_table(te, prm_split, lineup=te.started.values)
    out = dict(test_gws=f"{int(half)}-{int(max(gws))}", fit_gws=f"{int(min(gws))}-{int(half) - 1}", n_test=int(len(te)), n_fit=int(len(tr)),
               card_context=dict(kept=bool(keep_ctx), beta=p1["beta"], brier_with=float(np.mean((P1["card"] - te.y_card) ** 2)),
                                 brier_without=float(np.mean((P0["card"] - te.y_card) ** 2)), loglik_with=-_ll(P1["card"], te.y_card.values),
                                 loglik_without=-_ll(P0["card"], te.y_card.values)), markets={})
    own_col = dict(goal="g_games", assist="a_games", card="c_games")
    for k in MARKETS:
        y = te["y_" + k].values
        pos_rate = tr.groupby("pos")["y_" + k].mean()
        flat = te.pos.map(pos_rate).fillna(tr["y_" + k].mean()).values
        own = None
        if k in own_col:        # his own hit rate so far (games with the event / games played), pulled toward his position's rate by 5 games
            own = ((te[own_col[k]].fillna(0) + 5 * flat) / (te.n_games.fillna(0) + 5)).values
        z = dict(brier=float(np.mean((Pm[k] - y) ** 2)), brier_lineup=float(np.mean((PL[k] - y) ** 2)), brier_flat_pos=float(np.mean((flat - y) ** 2)),
                 brier_own_rate=None if own is None else float(np.mean((own - y) ** 2)), logloss=_ll(Pm[k], y), logloss_flat=_ll(flat, y),
                 rate=float(y.mean()), bands=band_table(Pm[k], y, edges=(0, .05, .1, .15, .2, .3, .4, .5, .6, 1.0)),
                 bands_lineup=band_table(PL[k], y, edges=(0, .05, .1, .15, .2, .3, .4, .5, .6, 1.0)))
        out["markets"][k] = z
        print(f"{k:15} n={len(te)} test GWs {out['test_gws']} | Brier {z['brier']:.4f} (lineup known {z['brier_lineup']:.4f}) vs position avg "
              f"{z['brier_flat_pos']:.4f}" + (f", own hit rate {z['brier_own_rate']:.4f}" if own is not None else "") + f" | rate {z['rate']:.3f}")
        for bnd in z["bands"]:
            print("      ", bnd)
    print("card context:", out["card_context"])
    print("params fit on the first half:", {k: round(v, 3) for k, v in prm_split.items()})
    Yall = {k: R["y_" + k].values for k in MARKETS}
    out["params"] = fit_params(R, Yall, use_ctx=keep_ctx)     # live: same settings, refit on every gameweek
    out["params_split"] = prm_split
    print("params fit on all gameweeks (used live):", {k: round(v, 3) for k, v in out["params"].items()})
    save_cal("soccer_players", out)
    return out


# ---------------------------------------------------------------- live
def _norm(s):
    s = unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"[.\-]", " ", s).replace("'", "")
    return re.sub(r"\s+", " ", re.sub(r"[^a-z ]", "", s)).strip()


def find_players(name, b=None):
    """Best-matching Premier League players for a typed name: (score, [elements]) with the most-played first.
    100 full name, 90 FPL display name, 80 every typed word in his names, 70 last name + first initial, 60 one-word surname."""
    b = b or bootstrap()
    key = _norm(name); kt = key.split()
    if not kt:
        return 0, []
    hits = []
    for e in b["elements"]:
        first, second, web = _norm(e["first_name"]), _norm(e["second_name"]), _norm(e["web_name"])
        full = f"{first} {second}"
        toks = set(full.split()) | set(web.split())
        if key == full:
            s = 100
        elif key == web or key.replace(" ", "") == web.replace(" ", ""):
            s = 90
        elif len(kt) > 1 and all(t in toks for t in kt):
            s = 80
        elif len(kt) > 1 and kt[-1] in second.split() and first.startswith(kt[0][:3]):
            s = 70
        elif len(kt) == 1 and (kt[0] in second.split() or kt[0] == web.split()[-1]):
            s = 60
        else:
            continue
        hits.append((s, e.get("minutes", 0), e))
    if not hits:
        return 0, []
    top = max(h[0] for h in hits)
    return top, [e for s, m, e in sorted(hits, key=lambda h: (-h[0], -h[1])) if s == top]


def _fixture_for(team_id, date=None):
    fx = fixtures()
    up = fx[(fx.finished == False) & ((fx.team_h == team_id) | (fx.team_a == team_id))].copy()
    up["ko"] = pd.to_datetime(up.kickoff_time, utc=True)
    if date:
        up = up[up.ko.dt.tz_convert("Europe/London").dt.date == pd.Timestamp(date).date()]
    up = up[up.ko.notna()].sort_values("ko")
    return None if up.empty else up.iloc[0]


def _match_inputs(f, team_id, b, names):
    """Team expected goals (from current prices) and expected team cards for the player's side of this fixture."""
    from .check import find_fixture
    from . import stats as ST
    teams = {t["id"]: t["name"] for t in b["teams"]}
    home = f.team_h == team_id
    tname, oname = teams[team_id], teams[f.team_a if home else f.team_h]
    fxr, t_fd, o_fd = find_fixture(names.get(tname) or tname, names.get(oname) or oname)
    team_xg, cards, ref_note = None, None, None
    if fxr is not None and pd.notna(fxr.get("AvgH", np.nan)):
        lh, la = team_xg_from_prices(fxr.get("AvgH"), fxr.get("AvgD"), fxr.get("AvgA"), fxr.get("Avg>2.5", np.nan), fxr.get("Avg<2.5", np.nan))
        team_xg = lh if fxr.home == t_fd else la
        src = f"current match prices, vig removed (football-data.co.uk): {fxr.home} {lh:.2f}, {fxr.away} {la:.2f}"
        E = ST.expected("cards", fxr)
        if E is not None:
            cards = E["lh"] if fxr.home == t_fd else E["la"]
            ref_note = E["ref_note"]
    else:
        src = "no current prices for this match in football-data.co.uk's fixture list"
    return team_xg, src, cards, ref_note, tname, oname, home


def check_prop(player, stat, side, line, date=None):
    stat = {"goal": "goal2" if (line or 0.5) >= 1 else "goal", "atd": "goal", "goals": "goal", "assist": "assist", "assists": "assist", "ast": "assist",
            "ga": "goal_or_assist", "card": "card", "cards": "card"}.get(stat, stat)
    stat = {"shots on target": "sot", "shots_on_target": "sot", "shot": "shots"}.get(stat, stat)
    if stat not in LABEL and stat not in ("sot", "shots"):
        raise SystemExit("Soccer player props supported: anytime goal, 2+ goals, to assist, goal or assist, to be carded (Premier League and La Liga), "
                         "shots and shots on target (La Liga).")
    if (stat == "goal2" and (line or 1.5) > 2) or (stat in ("assist", "goal_or_assist", "card") and (line or 0.5) > 1):
        raise SystemExit(f"Only the standard line is modeled for {LABEL[stat]} (0.5; 1.5 for 2+ goals): hat-tricks, 2+ assists and 2+ cards aren't.")
    b = bootstrap()
    score, cands = find_players(player, b)
    if score < 70 or stat in ("sot", "shots"):          # not clearly a Premier League player, or a shots market: try La Liga
        from . import players_hl as HLP
        if score >= 70:                                 # a Premier League player's shots: the same model on Premier League box scores
            e_ = cands[0]
            try:
                v = HLP.check_prop(e_.get("known_name") or f"{e_['first_name']} {e_['second_name']}", stat, side, line, date, league="Premier League") \
                    or HLP.check_prop(e_["web_name"], stat, side, line, date, league="Premier League")
            except SystemExit as x:
                raise SystemExit(f"{x} (Premier League box scores: python -m pickcheck.soccer.highlightly --pull --league \"Premier League\")")
            if v is not None:
                return v
        try:
            v = HLP.check_prop(player, stat, side, line, date)
        except SystemExit:
            if score >= 70 or not cands:
                raise
            v = None
        if v is not None:
            return v
        if stat in ("sot", "shots"):
            raise SystemExit(f"No La Liga player matching '{player}' in the Highlightly data. Shots and shots on target are modeled for La Liga "
                             "only so far (Premier League players have no per-player shot data in the free Fantasy Premier League feed).")
    if not cands:
        raise SystemExit(f"No player matching '{player}' in the Premier League (Fantasy Premier League) or La Liga (Highlightly) data.")
    e = cands[0]
    teams = {t["id"]: t["name"] for t in b["teams"]}
    checks = []
    if len(cands) > 1:
        checks.append(Check("warn", f"'{player}' also matches " + ", ".join(f"{c['first_name']} {c['second_name']} ({teams[c['team']]})" for c in cands[1:4])
                            + f": used {e['first_name']} {e['second_name']} (most minutes). Use the full name if that's wrong."))
    f = _fixture_for(e["team"], date)
    if f is None:
        raise SystemExit(f"No upcoming Premier League fixture for {teams[e['team']]}" + (f" on {date}" if date else "") + ".")
    names = fd_names(b)
    team_xg, src, team_cards, ref_note, tname, oname, home = _match_inputs(f, e["team"], b, names)
    if team_xg is None:
        team_xg = 1.35
        checks.append(Check("warn", "No current prices for this match yet: team expected goals set to the league average (1.35)."))
    G, _ = player_games()
    G = attach_context(G, b)
    S = state(G, int(f.event))
    full = f"{e['first_name']} {e['second_name']}"
    if e["id"] not in S.index or S.loc[e["id"]].apps < 1:
        raise SystemExit(f"{full} hasn't played in the league this season: not enough data to model him.")
    cal = load_cal("soccer_players")
    prm = cal.get("params", PRM0)
    X = S.loc[[e["id"]]].copy()
    X["team_xg"] = team_xg
    ctx = np.nan
    if team_cards is not None and pd.notna(X.ctx_hist.iloc[0]):
        ctx = float(np.clip(team_cards / X.ctx_hist.iloc[0], 0.6, 1.7))
    X["card_ctx"] = ctx
    lineup = OVERRIDES.get("lineup")
    P, aux = prob_table(X, prm, lineup=None if lineup is None else np.array([1.0 if lineup == "start" else 0.0]))
    p = float(P[stat][0])
    yes = side in ("over", "yes")
    w = p if yes else 1 - p
    status, chance, news = e.get("status"), e.get("chance_of_playing_next_round"), e.get("news") or ""
    if is_out(full) or is_out(e["web_name"]):
        checks.append(Check("fail", f"{full} is ruled out (news override)."))
    if status in ("i", "s", "u", "n"):
        checks.append(Check("fail", f"{e['web_name']} is listed {dict(i='injured', s='suspended', u='unavailable', n='not available').get(status)}: {news}"))
    elif status == "d":
        checks.append(Check("warn", f"Doubtful ({chance}% to play): {news}"))
    if lineup is None:
        checks.append(Check("warn", "Lineups come out about an hour before kickoff: until then the chance mixes his starter and bench minutes "
                                    "(re-run with --lineup start or --lineup bench once it's out). Books void the bet if he doesn't play."))
    if stat == "assist":
        checks.append(Check("warn", "Graded here on Fantasy Premier League assists, which count a little more than the official stat books settle on "
                                    "(e.g. a won penalty)."))
    row = X.iloc[0]
    me = G[G.id == e["id"]].sort_values("gw")
    played = me[me.minutes > 0]
    hits = {"goal": (played.goals > 0), "goal2": (played.goals > 1), "assist": (played.assists > 0),
            "goal_or_assist": (played.goals + played.assists) > 0, "card": (played.cards > 0)}[stat]
    what = {"goal": "a goal", "goal2": "2+ goals", "assist": "an assist", "goal_or_assist": "a goal or assist", "card": "a card"}[stat]
    form = [("This season", f"{int(me.minutes.sum())} min in {len(played)} games ({int(me.starts.sum())} starts): {int(me.goals.sum())} goals on "
                            f"{me.xg.sum():.1f} xG, {int(me.assists.sum())} assists on {me.xa.sum():.1f} xA, {int(me.cards.sum())} cards"),
            (f"Games with {what}", f"{int(hits.sum())} of {len(played)} he played" + (f"; last 5: {int(hits.tail(5).sum())} of {min(5, len(played))}" if len(played) else "")),
            ("Last 5 gameweeks", " | ".join(f"GW{int(r.gw)} {'v' if r.home else '@'} {r.opp_name}: {int(r.minutes)}' {int(r.goals)}G {int(r.assists)}A, "
                                           f"xG {r.xg:.2f} xA {r.xa:.2f}" + (" card" if r.cards else "") for r in me.tail(5).itertuples()))]
    model = [("Team expected goals", f"{team_xg:.2f} for {tname} ({src})"),
             ("His share of his team's chances while on the pitch", f"goals {aux['share_g'][0]:.0%} (xG), assists {aux['share_a'][0]:.0%} (xA); pulled toward the "
                                                                    f"{row.pos} average ({row.pg:.0%} / {row.pa:.0%}) by an amount fit on past gameweeks"),
             ("Minutes", (f"lineup override: {'starts' if lineup == 'start' else 'on the bench'}; " if lineup else "")
                         + f"starts {row.p_start:.0%} of the games he plays; ~{row.m_start:.0f}' when he starts, ~{row.m_sub:.0f}' off the bench; "
                           f"expected {aux['exp_min'][0]:.0f}'")]
    if stat == "card":
        model.append(("Booking rate", f"{aux['card90'][0]:.2f} cards per 90 (his {int(me.cards.sum())} in {int(me.minutes.sum())}' pulled toward the {row.pos} rate)"))
        if prm.get("beta", 0) and pd.notna(ctx):
            model.append(("This match's card context", f"{team_cards:.2f} cards expected for {tname} vs {row.ctx_hist:.2f} in his usual matches: "
                                                       f"x{ctx ** prm['beta']:.2f}" + (f" ({ref_note})" if ref_note else "")))
        elif prm.get("beta", 0):
            model.append(("This match's card context", "not available (no expected cards for this fixture yet)"))
    model.append(("Chances if he plays", ", ".join(f"{LABEL[k]} {P[k][0]:.0%}" for k in MARKETS)))
    z = cal.get("markets", {}).get(stat, {})
    rec = {}
    if z:
        rec = dict(summary=(f"Walk-forward through this season: fit on gameweeks {cal.get('fit_gws')}, tested on {cal.get('test_gws')} "
                            f"({cal.get('n_test', 0):,} player-games where he played). Brier {z['brier']:.4f} vs {z['brier_flat_pos']:.4f} for the position "
                            f"average" + (f" and {z['brier_own_rate']:.4f} for his own hit rate" if z.get("brier_own_rate") else "")
                            + f"; with the lineup known {z['brier_lineup']:.4f}. One season of data so far, so the bands are thin."),
                   bands=z.get("bands_lineup") if lineup else z.get("bands"))
    ko = pd.Timestamp(f.kickoff_time).tz_convert("America/New_York")
    title = f"{teams[f.team_h]} v {teams[f.team_a]}, Premier League, {ko:%a %b %-d %-I:%M %p} ET"
    pick = f"{full} {LABEL[stat]}" if yes else f"{full} " + {"goal": "no goal", "goal2": "under 2 goals", "assist": "no assist",
                                                                                          "goal_or_assist": "no goal or assist", "card": "not carded"}[stat]
    sec = [("Player", [("Name", f"{full} ({tname}, {row.pos})"), ("Status", {"a": "available", "d": f"doubtful ({chance}%)"}.get(status, status)
                                                                              + (f": {news}" if news else ""))]),
           ("Model", model), ("Form", form)]
    mdl = ("Team expected goals from the match model fit to the current prices x his share of his team's chances while on the pitch (xG / xA, "
           "shrunk toward his position) x expected minutes, Poisson; bookings from his card rate per 90" +
           (" x this match's expected cards for his team (referee, opponent) vs his usual matches" if prm.get("beta", 0) else "") +
           ". Data: Fantasy Premier League API, football-data.co.uk prices.")
    neg = {"goal": "no goal", "goal2": "under 2 goals", "assist": "no assist", "goal_or_assist": "no goal or assist", "card": "not carded"}[stat]
    other = f"{full} {neg if yes else LABEL[stat]}"
    return Verdict("Soccer", pick, title, w, 0.0, 1 - w, sec, checks, mdl, rec, None, other)


def slate(gw=None):
    """Chances for every player with minutes this season in a gameweek's fixtures (default: the next one), for the board."""
    b = bootstrap(); fx = fixtures()
    if gw is None:
        nxt = next((e for e in b["events"] if e.get("is_next")), None)
        if nxt is None:
            return pd.DataFrame()
        gw = nxt["id"]
    cal = load_cal("soccer_players"); prm = cal.get("params", PRM0)
    G, _ = player_games(); G = attach_context(G, b)
    S = state(G, gw)
    names = fd_names(b)
    el = {e["id"]: e for e in b["elements"]}
    rows = []
    logs = {pid: [[int(r.gw), r.opp_name, int(r.home), int(r.minutes), int(r.goals), int(r.assists), int(r.cards), round(float(r.xg), 2), round(float(r.xa), 2)]
                  for r in grp.sort_values("gw").itertuples()] for pid, grp in G.groupby("id")}
    for _, f in fx[(fx.event == gw) & (fx.finished == False)].iterrows():
        for tid in (f.team_h, f.team_a):
            txg, src, tc, ref_note, tname, oname, home = _match_inputs(f, tid, b, names)
            ids = [i for i in S.index[(S.apps >= 1)] if el.get(i, {}).get("team") == tid]
            if not ids:
                continue
            X = S.loc[ids].copy()
            X["team_xg"] = txg if txg is not None else 1.35
            X["card_ctx"] = np.clip(tc / X.ctx_hist, 0.6, 1.7) if tc is not None else np.nan
            P, aux = prob_table(X, prm)
            for i, pid in enumerate(X.index):
                e = el[pid]
                rows.append(dict(id=int(pid), name=f"{e['first_name']} {e['second_name']}", web=e["web_name"], team=tname, opp=oname, home=bool(home),
                                 pos=X.pos.iloc[i], status=e.get("status"), news=e.get("news") or "", chance_play=e.get("chance_of_playing_next_round"),
                                 kickoff=f.kickoff_time, gw=int(gw), team_xg=float(X.team_xg.iloc[i]), priced=txg is not None, ref=ref_note,
                                 p_start=float(X.p_start.iloc[i]), m_start=float(X.m_start.iloc[i]), m_sub=float(X.m_sub.iloc[i]),
                                 exp_min=float(aux["exp_min"][i]), share_g=float(aux["share_g"][i]), share_a=float(aux["share_a"][i]),
                                 card90=float(aux["card90"][i]), card_ctx=float(X.card_ctx.iloc[i]) if pd.notna(X.card_ctx.iloc[i]) else None,
                                 apps=int(X.apps.iloc[i]), goals=int(X.goals_s.iloc[i]), assists=int(X.assists_s.iloc[i]), cards=int(X.cards_s.iloc[i]),
                                 minutes=int(X.min_s.iloc[i]), xg=float(X.xg_s.iloc[i]), xa=float(X.xa_s.iloc[i]),
                                 log=logs.get(pid, []), **{"p_" + k: float(P[k][i]) for k in MARKETS}))
    return pd.DataFrame(rows)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--validate", action="store_true")
    if ap.parse_args().validate:
        validate()
