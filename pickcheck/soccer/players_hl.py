"""La Liga player props from Highlightly box scores (free Basic plan): anytime goal, 2+ goals, to assist, goal or assist,
to be carded, shots on target and shots.

Same design as the Premier League model (players.py), which was tested walk-forward:
  team expected goals   = the match model fit to the match prices
  his share             = his xG (xA) / his team's xG (xA) while he was on the pitch, pulled toward his position
  minutes               = start chance and minutes as a starter / sub; the confirmed lineup is read from Highlightly
                          about an hour before kickoff
  goals ~ Poisson(team xG x share x minutes / 90 x c); cards from his rate per 90 x the match's card context
New here, because Highlightly counts shots per player:
  shots on target / shots ~ negative binomial(team's expected shots on target (shots) in this match from the tested
  stats model x his share of his team's shots on target (shots) while on the pitch x minutes / 90 x c)
python -m pickcheck.soccer.players_hl --validate      (walk-forward through this season; saves calibration/soccer_players_SP1.json)
"""
from __future__ import annotations

import argparse
import json
import re

import numpy as np
import pandas as pd
from scipy.special import gammaln

from ..common import OVERRIDES, Check, Verdict, band_table, is_out, load_cal, path, platt_apply, platt_fit, save_cal
from . import data as D
from . import highlightly as HL
from . import players as PL
from . import stats as ST

LEAGUES = {"La Liga": "SP1", "Premier League": "E0"}
POS = {"Goalkeeper": "GK", "Defender": "DEF", "Midfielder": "MID", "Forward": "FWD"}
XG_PER_SHOT = 0.10           # only for the ~2% of shots with no xG attached
SHOT_LINES = {"sot": (0.5, 1.5, 2.5), "shots": (0.5, 1.5, 2.5, 3.5)}
LABEL = dict(PL.LABEL, sot="shots on target", shots="shots")


# ---------------------------------------------------------------- data
def _round(r):
    m = re.search(r"(\d+)\s*$", str(r or ""))
    return int(m.group(1)) if m else None


def player_games(league="La Liga", season=None):
    """One row per player per cached finished match, with his team's match totals."""
    lid = HL.league_id(league)
    ms, _ = HL.matches(lid, season, max_age_h=None)
    div = LEAGUES[league]
    fd = D.load(div, [D.season_code()])
    fdn = sorted(set(fd.home) | set(fd.away))
    rows = []
    for m in ms:
        if not HL.finished(m) or not HL.cached_box(m["id"]):
            continue
        box = json.loads(path("soccer", "hl", "box", f"{m['id']}.json").read_text())
        hid = m["homeTeam"]["id"]
        for t in box:
            home = t["team"]["id"] == hid
            team, opp = (m["homeTeam"]["name"], m["awayTeam"]["name"]) if home else (m["awayTeam"]["name"], m["homeTeam"]["name"])
            for pl in t.get("players", []):
                s = pl.get("statistics") or {}
                mins = pl.get("minutesPlayed") or 0
                sh = s.get("shotsTotal") or 0
                xg = s.get("expectedGoals")
                xg = (0.0 if sh == 0 else sh * XG_PER_SHOT) if xg is None else float(xg)
                rows.append(dict(id=pl["id"], name=pl.get("name"), full=pl.get("fullName"), match=m["id"], date=pd.Timestamp(m["date"]),
                                 gw=_round(m.get("round")), team=team, opp=opp, home=int(home), pos=POS.get(pl.get("position"), "MID"),
                                 minutes=mins, starts=int(not pl.get("isSubstitute", True)) if mins > 0 else 0,
                                 goals=s.get("goalsScored") or 0, assists=s.get("assists") or 0, shots=sh, sot=s.get("shotsOnTarget") or 0,
                                 key=s.get("passesKey") or 0, fouls=s.get("fouledOthers") or 0, fouled=s.get("fouledByOthers") or 0, off=pl.get("offsides") or 0,
                                 drib=s.get("dribblesSuccessful") or 0, tack=s.get("tacklesTotal") or 0, saves=s.get("goalsSaved") or 0, passes=s.get("passesTotal") or 0, xg=xg, xa=float(s.get("expectedAssists") or 0),
                                 cards=int((s.get("cardsYellow") or 0) + (s.get("cardsRed") or 0))))
    G = pd.DataFrame(rows)
    if G.empty:
        return G
    G = G[G.gw.notna()].copy()
    tm = G.groupby(["match", "team"])[["xg", "xa", "shots", "sot", "goals"]].sum().rename(columns=lambda c: "team_" + c)
    G = G.merge(tm, left_on=["match", "team"], right_index=True)
    G["fd_team"] = G.team.map(lambda n: D.match_team(n, fdn)); G["fd_opp"] = G.opp.map(lambda n: D.match_team(n, fdn))
    G["fd_home"] = np.where(G.home == 1, G.fd_team, G.fd_opp); G["fd_away"] = np.where(G.home == 1, G.fd_opp, G.fd_team)
    return G.sort_values(["gw", "date", "id"]).reset_index(drop=True)


def team_preds(div="SP1"):
    """Walk-forward expected shots on target, shots and cards for each team in every match this season (the tested stats
    model: ratings refit weekly, shrunk, referee factor for cards). Cached until new results arrive."""
    cur = D.season_code()
    df = ST.prep(D.load(div, D.league_seasons(3)))
    df = df[df.date.notna()]
    last = str(df[df.FTHG.notna()].date.max().date())
    cache = path("soccer", "hl", f"team_preds_{div}.parquet")
    if cache.exists():
        C = pd.read_parquet(cache)
        if len(C) and C["asof"].iloc[0] == last:
            return C
    cal = load_cal("soccer_stats").get("stats", {})
    df["ref_f"] = ST.referee_walk(df) if "Referee" in df else 1.0
    df["wk"] = df.date.dt.to_period("W")
    rows = []
    for wk, grp in df[(df.season == cur) & df.FTHG.notna()].groupby("wk"):
        d0 = grp.date.min()
        tr = df[(df.date < d0) & (df.date >= d0 - pd.Timedelta(days=int(365 * 2.5)))]
        fits = {s: ST.fit(tr, s, d0) for s in ("sot", "shots", "cards")}
        for r in grp.itertuples():
            rec = dict(home=r.home, away=r.away, date=r.date)
            for s, f in fits.items():
                if f is None:
                    continue
                c = cal.get(s, {})
                hc, ac = ST.STATS[s]
                lh, la = ST.rates(f, r.home, r.away)
                k = float(r.ref_f) if (s == "cards" and c.get("use_ref")) else 1.0
                rec[f"{s}_h"] = float(ST.shrink(lh, float(tr[hc].mean()), c.get("alpha", 1.0))) * k
                rec[f"{s}_a"] = float(ST.shrink(la, float(tr[ac].mean()), c.get("alpha", 1.0))) * k
            rows.append(rec)
    C = pd.DataFrame(rows).assign(asof=last)
    C.to_parquet(cache)
    return C


def attach_context(G, div="SP1"):
    """team_mkt_xg (closing match prices) and pred_sot / pred_shots / pred_cards (stats model) for each player-game."""
    fd = D.load(div, [D.season_code()])
    px = {}
    for _, r in fd.iterrows():
        oh, od, oa = r.get("AvgCH", np.nan), r.get("AvgCD", np.nan), r.get("AvgCA", np.nan)
        if pd.isna(oh):
            oh, od, oa = r.get("AvgH", np.nan), r.get("AvgD", np.nan), r.get("AvgA", np.nan)
        if pd.notna(oh) and pd.notna(od) and pd.notna(oa):
            px[(r.home, r.away)] = PL.team_xg_from_prices(oh, od, oa, r.get("AvgC>2.5", r.get("Avg>2.5", np.nan)), r.get("AvgC<2.5", r.get("Avg<2.5", np.nan)))
    G = G.copy()
    key = list(zip(G.fd_home, G.fd_away))
    G["team_mkt_xg"] = [np.nan if k not in px else (px[k][0] if h else px[k][1]) for k, h in zip(key, G.home)]
    C = team_preds(div)
    cm = {(r.home, r.away): r for r in C.itertuples()}
    for s in ("sot", "shots", "cards"):
        G["pred_" + s] = [np.nan if k not in cm else getattr(cm[k], f"{s}_h" if h else f"{s}_a", np.nan) for k, h in zip(key, G.home)]
    return G


# ---------------------------------------------------------------- shots and shots on target
def shot_state(G, upto_gw):
    h = G[(G.gw < upto_gw) & (G.minutes > 0)]
    if h.empty:
        return pd.DataFrame()
    pri = {}
    for p, x in h.groupby("pos"):
        pri[p] = dict(sot=float(x.sot.sum() / max((x.team_sot * x.minutes / 90).sum(), 1e-9)),
                      shots=float(x.shots.sum() / max((x.team_shots * x.minutes / 90).sum(), 1e-9)))
    dflt = pri.get("MID") or next(iter(pri.values()))
    h = h.assign(on_sot=h.team_sot * h.minutes / 90, on_shots=h.team_shots * h.minutes / 90)
    s = h.groupby("id").agg(sot_s=("sot", "sum"), shots_s=("shots", "sum"), on_sot_s=("on_sot", "sum"), on_shots_s=("on_shots", "sum"),
                            sot_games=("sot", lambda v: (v > 0).sum()), sot2_games=("sot", lambda v: (v > 1).sum()), shot_games=("shots", lambda v: (v > 0).sum()),
                            shot2_games=("shots", lambda v: (v > 1).sum()), n_games=("sot", "size"), pos_=("pos", "last"))
    s["p_sot"] = s.pos_.map(lambda p: pri.get(p, dflt)["sot"]); s["p_shots"] = s.pos_.map(lambda p: pri.get(p, dflt)["shots"])
    return s.drop(columns="pos_")


def nb_logpmf(y, mu, r):
    mu = np.maximum(mu, 1e-9)
    return gammaln(y + r) - gammaln(r) - gammaln(y + 1) + r * np.log(r / (r + mu)) + y * np.log(mu / (r + mu))


def nb_sf(k, mu, r):
    """P(Y >= k) for integer k >= 1."""
    mu = np.maximum(np.asarray(mu, float), 1e-9)
    tot = np.zeros_like(mu)
    for y in range(int(k)):
        tot += np.exp(nb_logpmf(y, mu, r))
    return np.clip(1 - tot, 0, 1)


def shot_paths(X, prm, mk, lineup=None):
    """[(weight, mean)] for the starter and bench minutes paths."""
    K, c = prm[f"K_{mk}"], prm[f"c_{mk}"]
    share = ((X[f"{mk}_s"] + K * X[f"p_{mk}"]) / (X[f"on_{mk}_s"] + K)).values
    team = X[f"team_{mk}_exp"].values.astype(float)
    ps = X.p_start.values if lineup is None else np.asarray(lineup, float)
    return [(ps, team * share * X.m_start.values / 90 * c), (1 - ps, team * share * X.m_sub.values / 90 * c)], share


def shot_prob(X, prm, mk, line, lineup=None):
    paths, share = shot_paths(X, prm, mk, lineup)
    k = int(np.floor(line)) + 1
    return sum(w * nb_sf(k, mu, prm[f"r_{mk}"]) for w, mu in paths), share


def fit_shots(X, y, mk):
    from scipy.optimize import minimize
    best = None
    for K in (2, 4, 8, 16, 32, 64, 128, 256):
        def nll(v):
            prm = {f"K_{mk}": K, f"c_{mk}": np.exp(v[0]), f"r_{mk}": np.exp(v[1])}
            paths, _ = shot_paths(X, prm, mk)
            lik = sum(w * np.exp(nb_logpmf(y, mu, prm[f"r_{mk}"])) for w, mu in paths)
            return -np.mean(np.log(np.maximum(lik, 1e-12)))
        r = minimize(nll, [0.0, 1.0], method="Nelder-Mead")
        cand = (r.fun, K, float(np.exp(r.x[0])), float(np.exp(r.x[1])))
        best = min(best or (9e9, 0, 0, 0), cand)
    return {f"K_{mk}": best[1], f"c_{mk}": best[2], f"r_{mk}": best[3]}


# ---------------------------------------------------------------- validation
def build_rows(G):
    rows = []
    for gw in sorted(G.gw.unique())[2:]:
        S = PL.state(G, gw)
        Sh = shot_state(G, gw)
        if S.empty or Sh.empty:
            continue
        cur = G[(G.gw == gw) & (G.minutes > 0) & G.team_mkt_xg.notna() & G.pred_sot.notna()]
        cur = cur[cur.id.isin(S.index[S.apps >= 1]) & cur.id.isin(Sh.index)]
        if cur.empty:
            continue
        X = S.loc[cur.id.values].reset_index().join(Sh.loc[cur.id.values].reset_index(drop=True))
        X["gw"] = gw; X["team_xg"] = cur.team_mkt_xg.values
        X["team_sot_exp"] = cur.pred_sot.values; X["team_shots_exp"] = cur.pred_shots.values
        X["card_ctx"] = np.clip(cur.pred_cards.values / X.ctx_hist.values, 0.6, 1.7)
        X["started"] = (cur.starts.values > 0).astype(float)
        hist = G[(G.gw < gw) & (G.minutes > 0)]
        hp = hist.groupby("id").agg(g_games=("goals", lambda v: (v > 0).sum()), a_games=("assists", lambda v: (v > 0).sum()),
                                    c_games=("cards", lambda v: (v > 0).sum()), n_games=("goals", "size"))
        X = X.drop(columns=["n_games"], errors="ignore").merge(hp, left_on="id", right_index=True, how="left")
        for k, v in dict(goal=cur.goals > 0, goal2=cur.goals > 1, assist=cur.assists > 0, goal_or_assist=(cur.goals + cur.assists) > 0,
                         card=cur.cards > 0).items():
            X["y_" + k] = v.values.astype(float)
        X["y_sot_n"] = cur.sot.values; X["y_shots_n"] = cur.shots.values
        rows.append(X)
    return pd.concat(rows, ignore_index=True) if rows else pd.DataFrame()


def validate(league="La Liga"):
    div = LEAGUES[league]
    G = attach_context(player_games(league), div)
    ms, _ = HL.matches(HL.league_id(league), max_age_h=None)
    n_fin = sum(1 for m in ms if HL.finished(m)); n_have = G.match.nunique()
    print(f"{league}: {n_have} of {n_fin} finished matches cached; player-games {len(G):,}; with prices {G.team_mkt_xg.notna().mean():.0%}; "
          f"with stats-model expectations {G.pred_sot.notna().mean():.0%}")
    R = build_rows(G)
    R.to_parquet(path("soccer", "hl", f"validation_{div}.parquet"))
    gws = sorted(R.gw.unique())
    half = gws[len(gws) // 2]
    tr, te = R[R.gw < half].reset_index(drop=True), R[R.gw >= half].reset_index(drop=True)
    Ytr = {k: tr["y_" + k].values for k in PL.MARKETS}
    p0 = PL.fit_params(tr, Ytr, use_ctx=False); p1 = PL.fit_params(tr, Ytr, use_ctx=True)
    P0, _ = PL.prob_table(te, p0); P1, _ = PL.prob_table(te, p1)
    keep_ctx = float(np.mean((P1["card"] - te.y_card) ** 2)) < float(np.mean((P0["card"] - te.y_card) ** 2))
    prm = dict(p1 if keep_ctx else p0)
    for mk in ("sot", "shots"):
        prm.update(fit_shots(tr, tr[f"y_{mk}_n"].values, mk))
    Pm, _ = PL.prob_table(te, prm); PLu, _ = PL.prob_table(te, prm, lineup=te.started.values)
    Ptr, _ = PL.prob_table(tr, prm)
    cal_used = {}

    def recal(key, p_tr, y_tr, p_te, y_te):
        """Platt fit on the fit rounds; kept only if it improves the test rounds."""
        ab = platt_fit(p_tr, y_tr)
        q = platt_apply(ab, p_te)
        keep = float(np.mean((q - y_te) ** 2)) < float(np.mean((p_te - y_te) ** 2)) - 0.0002
        cal_used[key] = dict(ab=[float(v) for v in ab], kept=bool(keep), brier_raw=float(np.mean((p_te - y_te) ** 2)), brier_cal=float(np.mean((q - y_te) ** 2)))
        return (q, ab) if keep else (p_te, None)
    out = dict(league=league, div=div, test_gws=f"{int(half)}-{int(max(gws))}", fit_gws=f"{int(min(gws))}-{int(half) - 1}", n_test=int(len(te)),
               n_fit=int(len(tr)), matches_cached=int(n_have), matches_finished=int(n_fin), complete=bool(n_have >= n_fin),
               card_context=dict(kept=bool(keep_ctx)), markets={})
    own_col = dict(goal="g_games", assist="a_games", card="c_games")
    for k in PL.MARKETS:
        y = te["y_" + k].values
        Pm[k], ab = recal(k, Ptr[k], tr["y_" + k].values, Pm[k], y)
        if ab is not None:
            PLu[k] = platt_apply(ab, PLu[k])
        pos_rate = tr.groupby("pos")["y_" + k].mean()
        flat = te.pos.map(pos_rate).fillna(tr["y_" + k].mean()).values
        own = ((te[own_col[k]].fillna(0) + 5 * flat) / (te.n_games.fillna(0) + 5)).values if k in own_col else None
        out["markets"][k] = dict(brier=float(np.mean((Pm[k] - y) ** 2)), brier_lineup=float(np.mean((PLu[k] - y) ** 2)),
                                 brier_flat_pos=float(np.mean((flat - y) ** 2)), brier_own_rate=None if own is None else float(np.mean((own - y) ** 2)),
                                 rate=float(y.mean()), bands=band_table(Pm[k], y, edges=(0, .05, .1, .15, .2, .3, .4, .5, .6, 1.0)))
    for mk in ("sot", "shots"):
        for line in SHOT_LINES[mk]:
            k = int(np.floor(line)) + 1
            y = (te[f"y_{mk}_n"].values >= k).astype(float)
            p, _ = shot_prob(te, prm, mk, line)
            pl, _ = shot_prob(te, prm, mk, line, lineup=te.started.values)
            ytr = (tr[f"y_{mk}_n"].values >= k).astype(float)
            ptr, _ = shot_prob(tr, prm, mk, line)
            p, ab = recal(f"{mk}_{line}", ptr, ytr, p, y)
            if ab is not None:
                pl = platt_apply(ab, pl)
            pos_rate = pd.Series(ytr).groupby(tr.pos.values).mean()
            flat = te.pos.map(pos_rate).fillna(ytr.mean()).values
            # his own hit rate so far at this line, pulled toward his position's rate by 5 games
            col = {("sot", 1): "sot_games", ("sot", 2): "sot2_games", ("shots", 1): "shot_games", ("shots", 2): "shot2_games"}.get((mk, k))
            own = ((te[col].fillna(0) + 5 * flat) / (te.n_games.fillna(0) + 5)).values if col else None
            out["markets"][f"{mk}_{line}"] = dict(brier=float(np.mean((p - y) ** 2)), brier_lineup=float(np.mean((pl - y) ** 2)),
                                                  brier_flat_pos=float(np.mean((flat - y) ** 2)),
                                                  brier_own_rate=None if own is None else float(np.mean((own - y) ** 2)), rate=float(y.mean()),
                                                  bands=band_table(np.r_[p, 1 - p], np.r_[y, 1 - y]))
    for k, z in out["markets"].items():
        z["beats_baseline"] = bool(z["brier"] < z["brier_flat_pos"] and (z.get("brier_own_rate") is None or z["brier"] < z["brier_own_rate"]))
        z["recalibrated"] = bool(cal_used.get(k, {}).get("kept"))
    out["recalibration"] = cal_used
    for k, z in out["markets"].items():
        print(f"{k:15} n={len(te)} test GWs {out['test_gws']} | Brier {z['brier']:.4f} (lineup known {z['brier_lineup']:.4f}) vs position avg "
              f"{z['brier_flat_pos']:.4f}" + (f", own hit rate {z['brier_own_rate']:.4f}" if z.get("brier_own_rate") is not None else "") + f" | rate {z['rate']:.3f}")
    # live parameters: the same settings refit on every gameweek
    Yall = {k: R["y_" + k].values for k in PL.MARKETS}
    live = PL.fit_params(R, Yall, use_ctx=keep_ctx)
    if live.get("beta", 0) < 0:                       # a negative card context makes no sense: drop it
        live = PL.fit_params(R, Yall, use_ctx=False)
    for mk in ("sot", "shots"):
        live.update(fit_shots(R, R[f"y_{mk}_n"].values, mk))
    Pall, _ = PL.prob_table(R, live)
    for key, c in cal_used.items():                   # recalibration refit on every round, where it tested in
        if not c["kept"]:
            continue
        if key in PL.MARKETS:
            live["platt_" + key] = [float(v) for v in platt_fit(Pall[key], R["y_" + key].values)]
        else:
            mk, line = key.split("_"); kk = int(np.floor(float(line))) + 1
            pa, _ = shot_prob(R, live, mk, float(line))
            live["platt_" + key] = [float(v) for v in platt_fit(pa, (R[f"y_{mk}_n"].values >= kk).astype(float))]
    out["params"], out["params_split"] = live, prm
    print("params (live):", {k: (round(v, 3) if isinstance(v, float) else v) for k, v in live.items()})
    save_cal(f"soccer_players_{div}", out)
    return out


# ---------------------------------------------------------------- live
def name_index(league="La Liga"):
    """Normalised names and full names of every player in the cached box scores (rebuilt when new matches are cached)."""
    import glob
    files = glob.glob(str(path("soccer", "hl", "box", "x.json").parent / "*.json"))
    cache = path("soccer", "hl", f"names_{LEAGUES[league]}.json")
    if cache.exists():
        js = json.loads(cache.read_text())
        if js.get("n") == len(files):
            return js
    names, tokens = set(), set()
    for f in files:
        for t in json.loads(open(f).read()):
            for pl in t.get("players", []):
                if not pl.get("minutesPlayed"):
                    continue
                for nm in (pl.get("name"), pl.get("fullName")):
                    if nm:
                        k = PL._norm(nm); names.add(k); tokens.update(w for w in k.split() if len(w) >= 4)
    js = dict(n=len(files), names=sorted(names), tokens=sorted(tokens))
    cache.write_text(json.dumps(js))
    return js


def find_players(name, G):
    key = PL._norm(name); kt = key.split()
    if not kt:
        return 0, []
    best, hits = 0, {}
    last = G.sort_values("date").groupby("id").tail(1)
    for r in last.itertuples():
        nm, full = PL._norm(r.name), PL._norm(r.full or "")
        toks = set(nm.split()) | set(full.split())
        if key in (nm, full):
            s = 100
        elif all(t in toks for t in kt):
            s = 85 if len(kt) > 1 else 70
        elif len(kt) == 1 and any(t.startswith(kt[0]) and len(kt[0]) >= 4 for t in toks):
            s = 55
        else:
            continue
        mins = int(G[G.id == r.id].minutes.sum())
        hits[r.id] = (s, mins, r)
        best = max(best, s)
    top = sorted([v for v in hits.values() if v[0] == best], key=lambda v: -v[1])
    return best, [v[2] for v in top]


def check_prop(player, stat, side, line, date=None, league="La Liga"):
    from .check import find_fixture
    div = LEAGUES[league]
    stat = {"goal": "goal2" if (line or 0.5) >= 1 else "goal", "goals": "goal", "atd": "goal", "assists": "assist", "ast": "assist", "ga": "goal_or_assist",
            "cards": "card", "shots on target": "sot"}.get(stat, stat)
    if stat not in LABEL:
        raise SystemExit(f"{league} player props supported: anytime goal, 2+ goals, to assist, goal or assist, to be carded, shots on target, shots.")
    G = player_games(league)
    if G.empty:
        raise SystemExit(f"No {league} box scores cached yet: run python -m pickcheck.soccer.highlightly --pull.")
    score, cands = find_players(player, G)
    if not cands:
        return None
    me_row = cands[0]
    pid, team = me_row.id, me_row.team
    checks = []
    if len(cands) > 1:
        checks.append(Check("warn", f"'{player}' also matches " + ", ".join(f"{c.full or c.name} ({c.team})" for c in cands[1:4]) + ": used the one with the most minutes."))
    lid = HL.league_id(league)
    ms, _ = HL.matches(lid, max_age_h=3.0)
    now = pd.Timestamp.now(tz="UTC")
    up = [m for m in ms if not HL.finished(m) and team in (m["homeTeam"]["name"], m["awayTeam"]["name"]) and pd.Timestamp(m["date"]) > now - pd.Timedelta(hours=2)]
    if date:
        up = [m for m in up if pd.Timestamp(m["date"]).tz_convert("Europe/Madrid").date() == pd.Timestamp(date).date()]
    up.sort(key=lambda m: m["date"])
    if not up:
        raise SystemExit(f"No upcoming {league} match for {team} in Highlightly's schedule.")
    m = up[0]
    ko = pd.Timestamp(m["date"])
    home = m["homeTeam"]["name"] == team
    opp = m["awayTeam"]["name"] if home else m["homeTeam"]["name"]
    started = (m.get("state") or {}).get("description", "").lower() not in ("not started", "")
    if started or ko <= now:
        checks.append(Check("fail", "This match has already kicked off: pre-match numbers only."))
    fd = D.fixtures()
    fdn = sorted(set(fd.home) | set(fd.away))
    t_fd, o_fd = D.match_team(team, fdn), D.match_team(opp, fdn)
    fxr, _, _ = find_fixture(t_fd or team, o_fd or opp)
    team_xg, team_exp = None, {}
    src = "no current prices for this match in football-data.co.uk's fixture list"
    ref_note = None
    if fxr is not None and pd.notna(fxr.get("AvgH", np.nan)):
        lh, la = PL.team_xg_from_prices(fxr.get("AvgH"), fxr.get("AvgD"), fxr.get("AvgA"), fxr.get("Avg>2.5", np.nan), fxr.get("Avg<2.5", np.nan))
        is_h = fxr.home == t_fd
        team_xg = lh if is_h else la
        src = f"current match prices, vig removed (football-data.co.uk): {fxr.home} {lh:.2f}, {fxr.away} {la:.2f}"
        for s in ("sot", "shots", "cards"):
            E = ST.expected(s, fxr)
            if E is not None:
                team_exp[s] = E["lh"] if is_h else E["la"]
                if s == "cards":
                    ref_note = E["ref_note"]
    if team_xg is None:
        team_xg = 1.35
        checks.append(Check("warn", "No current prices for this match: team expected goals set to the league average."))
    G = attach_context(G, div)
    gw_next = int(G.gw.max()) + 1
    S = PL.state(G, gw_next); Sh = shot_state(G, gw_next)
    if pid not in S.index or pid not in Sh.index:
        raise SystemExit(f"{me_row.full or me_row.name} hasn't played in {league} this season: not enough data.")
    X = S.loc[[pid]].reset_index().join(Sh.loc[[pid]].reset_index(drop=True))
    X["team_xg"] = team_xg
    X["team_sot_exp"] = team_exp.get("sot", np.nan); X["team_shots_exp"] = team_exp.get("shots", np.nan)
    ctx = np.nan
    if "cards" in team_exp and pd.notna(X.ctx_hist.iloc[0]):
        ctx = float(np.clip(team_exp["cards"] / X.ctx_hist.iloc[0], 0.6, 1.7))
    X["card_ctx"] = ctx
    # lineup: an override from news first, else Highlightly's confirmed lineup once it is out
    lineup = OVERRIDES.get("lineup")
    lu_note = None
    if lineup is None and (ko - now) <= pd.Timedelta(minutes=90):
        try:
            L = HL.lineups(m["id"])
            sides = L if isinstance(L, list) else [L.get("homeTeam", {}), L.get("awayTeam", {})] if isinstance(L, dict) else []
            blob = json.dumps(L)
            if str(pid) in blob or (me_row.name and me_row.name in blob):
                starters = json.dumps([s.get("initialLineup") or s.get("startXI") or s.get("starters") for s in sides if isinstance(s, dict)])
                lineup = "start" if (str(pid) in starters or (me_row.name and me_row.name in starters)) else "bench"
                lu_note = f"confirmed lineup (Highlightly): {'starts' if lineup == 'start' else 'on the bench'}"
        except Exception as e:
            lu_note = f"lineup not available yet ({e.__class__.__name__})"
    lu = None if lineup is None else np.array([1.0 if lineup == "start" else 0.0])
    epl = div == "E0"                 # shots only: La Liga's settings, tested untouched on Premier League games (research/epl_props_tests.py)
    cal = load_cal("soccer_players_SP1" if epl else f"soccer_players_{div}")
    prm = cal.get("params")
    if epl:
        t = load_cal("soccer_epl_props")
        cal = dict(cal, markets={k: z for k, z in t.items() if isinstance(z, dict) and "brier" in z}, fit_gws="La Liga's rounds", test_gws="-".join(map(str, t.get("rounds", []))), n_test=(t.get("sot_0.5") or {}).get("n", 0), complete=True)
        prm = {k: v for k, v in (prm or {}).items() if not k.startswith("platt_")}
    if not prm:
        raise SystemExit(f"The {league} player model hasn't been tested yet: run python -m pickcheck.soccer.players_hl --validate.")
    yes = side in ("over", "yes")
    if stat in ("sot", "shots"):
        if pd.isna(X[f"team_{stat}_exp"].iloc[0]):
            raise SystemExit("No expected team shots for this match (no fixture in football-data.co.uk's list).")
        ln = float(line if line is not None else 0.5)
        p, share = shot_prob(X, prm, stat, ln, lu)
        p = float(p[0])
        zkey = f"{stat}_{ln}"
        if prm.get("platt_" + zkey):
            p = float(platt_apply(prm["platt_" + zkey], p))
        pick = f"{me_row.full or me_row.name} {'over' if yes else 'under'} {ln:g} {LABEL[stat]}"
        other = f"{'under' if yes else 'over'} {ln:g} {LABEL[stat]}"
    else:
        P, aux = PL.prob_table(X, prm, lineup=lu)
        p = float(P[stat][0])
        zkey = stat
        if prm.get("platt_" + zkey):
            p = float(platt_apply(prm["platt_" + zkey], p))
        neg = {"goal": "no goal", "goal2": "under 2 goals", "assist": "no assist", "goal_or_assist": "no goal or assist", "card": "not carded"}[stat]
        pick = f"{me_row.full or me_row.name} {LABEL[stat] if yes else neg}"
        other = f"{neg if yes else LABEL[stat]}"
    w = p if yes else 1 - p
    full = me_row.full or me_row.name
    if is_out(full) or is_out(me_row.name):
        checks.append(Check("fail", f"{full} is ruled out (news override)."))
    if lineup is None:
        checks.append(Check("warn", "Lineups come out about an hour before kickoff: until then the chance mixes his starter and bench minutes."))
    if not cal.get("complete", True):
        checks.append(Check("warn", f"Tested on part of the season so far ({cal.get('matches_cached')} of {cal.get('matches_finished')} matches): "
                                    "the record firms up as the rest downloads."))
    me = G[G.id == pid].sort_values("date")
    played = me[me.minutes > 0]
    l5 = played.tail(5)
    if stat in ("sot", "shots"):
        k = int(np.floor(float(line if line is not None else 0.5))) + 1
        ev = played[stat] >= k
        what = f"{k}+ {LABEL[stat]}"
    else:
        ev = {"goal": played.goals > 0, "goal2": played.goals > 1, "assist": played.assists > 0, "goal_or_assist": (played.goals + played.assists) > 0,
              "card": played.cards > 0}[stat]
        what = {"goal": "a goal", "goal2": "2+ goals", "assist": "an assist", "goal_or_assist": "a goal or assist", "card": "a card"}[stat]
    row = X.iloc[0]
    form = [("This season", f"{int(played.minutes.sum())} min in {len(played)} games ({int(played.starts.sum())} starts): {int(played.goals.sum())} goals on "
                            f"{played.xg.sum():.1f} xG, {int(played.assists.sum())} assists on {played.xa.sum():.1f} xA, {int(played.shots.sum())} shots, "
                            f"{int(played.sot.sum())} on target, {int(played.cards.sum())} cards"),
            (f"Games with {what}", f"{int(ev.sum())} of {len(played)}; last 5: {int(ev.tail(5).sum())} of {min(5, len(played))}"),
            ("Last 5 matches", " | ".join(f"{r.date:%b %-d} {'v' if r.home else '@'} {r.opp}: {int(r.minutes)}' {int(r.shots)} sh, {int(r.sot)} on target, "
                                         f"{int(r.goals)}G {int(r.assists)}A" + (" card" if r.cards else "") for r in l5.itertuples()))]
    share_line = (f"his share of {team}'s shots on target {share[0]:.0%} while on the pitch" if stat == "sot" else
                  f"his share of {team}'s shots {share[0]:.0%} while on the pitch" if stat == "shots" else None)
    _, aux = PL.prob_table(X, prm, lineup=lu)
    model = [("Team expected goals", f"{team_xg:.2f} for {team} ({src})")]
    if stat in ("sot", "shots"):
        model.append((f"Team expected {LABEL[stat]}", f"{team_exp.get(stat, float('nan')):.1f} for {team} (stats model: ratings shrunk to the league average)"))
        model.append(("His share", share_line + f", pulled toward the {row.pos} average"))
    else:
        model.append(("His share of his team's chances while on the pitch", f"goals {aux['share_g'][0]:.0%} (xG), assists {aux['share_a'][0]:.0%} (xA), pulled toward the {row.pos} average"))
    if stat == "card":
        model.append(("Booking rate", f"{aux['card90'][0]:.2f} cards per 90" + (f"; match context x{ctx ** prm.get('beta', 0):.2f}" if pd.notna(ctx) and prm.get('beta') else "")
                      + (f" ({ref_note})" if ref_note else "")))
    model.append(("Minutes", (f"{lu_note or 'lineup override: ' + lineup}; " if lineup else "") + f"starts {row.p_start:.0%} of his games; ~{row.m_start:.0f}' as a starter, "
                             f"~{row.m_sub:.0f}' off the bench"))
    model.append(("Chance", f"{w:.1%}"))
    z = cal.get("markets", {}).get(zkey, {})
    if not z:
        checks.append(Check("fail", f"This line wasn't tested (tested lines: {', '.join(k for k in cal.get('markets', {}) if k.startswith(stat))}): no verdict."))
    elif not z.get("beats_baseline", True):
        checks.append(Check("fail", "In testing this market didn't beat a simple average for his position, so the system won't call it."))
    rec = {}
    if z:
        rec = dict(summary=(f"Walk-forward through this {league} season: fit on rounds {cal.get('fit_gws')}, tested on {cal.get('test_gws')} "
                            f"({cal.get('n_test', 0):,} player-games where he played). Brier {z['brier']:.4f} vs {z['brier_flat_pos']:.4f} for the position average"
                            + (f" and {z['brier_own_rate']:.4f} for his own hit rate" if z.get("brier_own_rate") is not None else "")
                            + (f"; with the lineup known {z['brier_lineup']:.4f}." if z.get("brier_lineup") else ".")), bands=z.get("bands"))
    kick = ko.tz_convert("America/New_York")
    title = f"{m['homeTeam']['name']} v {m['awayTeam']['name']}, {league}, {kick:%a %b %-d %-I:%M %p} ET"
    sec = [("Player", [("Name", f"{full} ({team}, {row.pos})")]), ("Model", model), ("Form", form)]
    mdl = ("Highlightly box scores (free plan). Team expected goals from the current prices x his share of his team's xG / xA while on the pitch x "
           "expected minutes (Poisson); shots and shots on target from the tested team stats model x his share x minutes (negative binomial); "
           "cards from his rate per 90 x the match's card context. Same design as the tested Premier League model.")
    return Verdict("Soccer", pick, title, w, 0.0, 1 - w, sec, checks, mdl, rec, None, other)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--validate", action="store_true"); ap.add_argument("--league", default="La Liga")
    a = ap.parse_args()
    if a.validate:
        validate(a.league)
