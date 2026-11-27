"""NHL game model: walk-forward team ratings (xG + goals) + starting-goalie adjustment -> Poisson with tie inflation.
All features for a game use only games played before that game's date.
"""
import numpy as np
import pandas as pd
from scipy.stats import poisson

DEFAULT = dict(
    delta=0.965,      # per-game decay of a team's sums (half-life ~20 games)
    carry=0.45,       # share of last season's sums carried into a new season
    k_team=600.0,     # prior minutes at league average (shrinks early-season ratings)
    a_off=0.70,       # offense = a*xGF + (1-a)*GF
    a_def=0.85,       # defense = a*xGA + (1-a)*GA (goalie handled separately)
    delta_g=0.985,    # per-game decay for goalies
    carry_g=0.75,
    k_g=40.0,         # prior expected goals faced at league-average saving (shrinks GSAx)
    g_weight=1.0,     # how much of the regressed GSAx% to apply
    home=0.035,       # log home advantage on scoring rate (each side +/- half)
    tie_rho=0.30,     # inflation of regulation draws (Dixon-Coles style diagonal boost)
    ot_home=0.52,     # home share of OT/SO wins at equal strength
    ot_k=0.5,         # how much OT win share leans to the stronger side
    b2b=0.06,         # log scoring penalty for a team on the second night of a back-to-back (split for/against)
)


def _league_rates(sums):
    return {k: sums[k] / max(sums["toi"], 1e-9) for k in ("xgf", "gf", "sogf")}


def walk_team_features(tg, gg, P=DEFAULT, upto=None):
    """Return one row per game (home perspective) with pre-game ratings.
    tg: team_games table (both rows per game); gg: goalie_games table.
    If upto (Timestamp) is given, also return the state after all games before that date (for live boards)."""
    tg = tg.sort_values(["date", "gameId", "home"])
    starters = gg[gg.gamesStarted == 1][["gameId", "homeRoad", "playerId", "goalieFullName"]].copy()
    starters["home"] = (starters.homeRoad == "H").astype(int)
    st_map = {(r.gameId, r.home): (int(r.playerId), r.goalieFullName) for r in starters.itertuples()}
    goalie_rows = gg.groupby("gameId")
    T = {}      # team -> dict of decayed sums + last season
    G = {}      # goalie -> dict
    L = dict(xgf=0.0, gf=0.0, sogf=0.0, toi=0.0)  # league decayed sums (per team-game rows)
    Lg = dict(xga=0.0, ga=0.0)
    out = []
    dates = tg.date.drop_duplicates().sort_values().tolist()
    by_date = {d: x for d, x in tg.groupby("date")}
    gg_by_date = {d: x for d, x in gg.groupby("date")}

    def team_state(t, season):
        s = T.get(t)
        if s is None:
            s = dict(xgf=0.0, xga=0.0, gf=0.0, ga=0.0, sogf=0.0, soga=0.0, toi=0.0, season=season, last=None, n=0)
            T[t] = s
        if s["season"] != season:
            for k in ("xgf", "xga", "gf", "ga", "sogf", "soga", "toi"):
                s[k] *= P["carry"]
            s["season"] = season
        return s

    def goalie_state(g, season):
        s = G.get(g)
        if s is None:
            s = dict(xga=0.0, ga=0.0, n=0, season=season)
            G[g] = s
        if s["season"] != season:
            s["xga"] *= P["carry_g"]; s["ga"] *= P["carry_g"]; s["season"] = season
        return s

    def rating(s, lr):
        k = P["k_team"]
        toi = s["toi"] + k
        xgf = (s["xgf"] + k * lr["xgf"]) / toi
        gf = (s["gf"] + k * lr["gf"]) / toi
        xga = (s["xga"] + k * lr["xgf"]) / toi
        ga = (s["ga"] + k * lr["gf"]) / toi
        sogf = (s["sogf"] + k * lr["sogf"]) / toi
        soga = (s["soga"] + k * lr["sogf"]) / toi
        off = P["a_off"] * xgf + (1 - P["a_off"]) * gf
        de = P["a_def"] * xga + (1 - P["a_def"]) * ga
        return off * 60, de * 60, sogf * 60, soga * 60

    def gsax(gid, season):
        s = goalie_state(gid, season)
        # regressed share of expected goals saved: (xGA - GA) / (xGA + k_g)
        return (s["xga"] - s["ga"]) / (s["xga"] + P["k_g"]), s["n"]

    for d in dates:
        if upto is not None and d >= upto:
            break
        day = by_date[d]
        lr = _league_rates(L) if L["toi"] > 0 else dict(xgf=3.0 / 60, gf=3.0 / 60, sogf=30.0 / 60)
        lg_rate = (lr["xgf"] * P["a_off"] + lr["gf"] * (1 - P["a_off"])) * 60
        homes = day[day.home == 1]
        aways = day[day.home == 0].set_index("gameId")
        for h in homes.itertuples():
            a = aways.loc[h.gameId]
            sh, sa = team_state(h.team, h.season), team_state(a.team, h.season)
            off_h, def_h, sogf_h, soga_h = rating(sh, lr)
            off_a, def_a, sogf_a, soga_a = rating(sa, lr)
            gh = st_map.get((h.gameId, 1)); ga_ = st_map.get((h.gameId, 0))
            gs_h, n_h = gsax(gh[0], h.season) if gh else (0.0, 0)
            gs_a, n_a = gsax(ga_[0], h.season) if ga_ else (0.0, 0)
            rest_h = (d - sh["last"]).days if sh["last"] is not None else 5
            rest_a = (d - sa["last"]).days if sa["last"] is not None else 5
            out.append(dict(gameId=h.gameId, date=d, season=h.season, home_team=h.team, away_team=a.team,
                            off_h=off_h, def_h=def_h, off_a=off_a, def_a=def_a, lg=lg_rate,
                            sogf_h=sogf_h, soga_h=soga_h, sogf_a=sogf_a, soga_a=soga_a, lg_sog=lr["sogf"] * 60,
                            g_h=gh[1] if gh else None, g_a=ga_[1] if ga_ else None, gid_h=gh[0] if gh else None, gid_a=ga_[0] if ga_ else None,
                            gsax_h=gs_h, gsax_a=gs_a, gn_h=n_h, gn_a=n_a, rest_h=rest_h, rest_a=rest_a,
                            gf_h=h.goalsFor, gf_a=a.goalsFor, reg_h=getattr(h, "reg_gf", np.nan), reg_a=getattr(h, "reg_ga", np.nan),
                            home_win=(h.wins if not pd.isna(getattr(h, "wins", np.nan)) else (1.0 if h.goalsFor > a.goalsFor else (0.0 if h.goalsFor < a.goalsFor else np.nan))),
                            so=(h.winsInShootout + a.winsInShootout) if not pd.isna(getattr(h, "winsInShootout", np.nan)) else np.nan,
                            n_h=sh["n"], n_a=sa["n"]))
        # ---- update after the day ----
        for r in day.itertuples():
            s = team_state(r.team, r.season)
            for k in ("xgf", "xga", "gf", "ga", "sogf", "soga", "toi"):
                s[k] *= P["delta"]
            toi = r.iceTime / 60.0
            s["xgf"] += r.scoreVenueAdjustedxGoalsFor; s["xga"] += r.scoreVenueAdjustedxGoalsAgainst
            s["gf"] += r.goalsFor; s["ga"] += r.goalsAgainst
            s["sogf"] += r.shotsOnGoalFor; s["soga"] += r.shotsOnGoalAgainst; s["toi"] += toi
            s["last"] = d; s["n"] += 1
            for k in ("xgf", "gf", "sogf", "toi"):
                L[k] *= 0.9985
            L["xgf"] += r.scoreVenueAdjustedxGoalsFor; L["gf"] += r.goalsFor; L["sogf"] += r.shotsOnGoalFor; L["toi"] += toi
        gd = gg_by_date.get(d)
        if gd is not None:
            for r in gd.itertuples():
                if r.toi < 5 or pd.isna(r.xga):   # no xG faced yet (game not in MoneyPuck's shot file): skip the GSAx update
                    continue
                s = goalie_state(int(r.playerId), r.season)
                s["xga"] = s["xga"] * P["delta_g"] + r.xga
                s["ga"] = s["ga"] * P["delta_g"] + r.ga_mp
                s["n"] += 1
    feats = pd.DataFrame(out)
    if upto is not None:
        return feats, dict(T=T, G=G, L=L, P=P)
    return feats


def lambdas(f, P=DEFAULT, g_h=None, g_a=None):
    """Expected regulation goals for home and away. g_h/g_a override the goalies' regressed GSAx%."""
    lg = f["lg"]
    gh = f["gsax_h"] if g_h is None else g_h
    ga = f["gsax_a"] if g_a is None else g_a
    bh = (np.asarray(f["rest_h"]) <= 1).astype(float) * P["b2b"]
    ba = (np.asarray(f["rest_a"]) <= 1).astype(float) * P["b2b"]
    lam_h = f["off_h"] * f["def_a"] / lg * np.exp(P["home"] / 2 - bh / 2 + ba / 2) * (1 - P["g_weight"] * ga)
    lam_a = f["off_a"] * f["def_h"] / lg * np.exp(-P["home"] / 2 - ba / 2 + bh / 2) * (1 - P["g_weight"] * gh)
    return lam_h, lam_a


def score_matrix(lh, la, rho, nmax=13):
    i = np.arange(nmax)
    ph = poisson.pmf(i, lh)
    pa = poisson.pmf(i, la)
    M = np.outer(ph, pa)
    # inflate draws, deflate the rest proportionally (keeps total mass 1)
    d = np.trace(M)
    target = min(d * (1 + rho), 0.9)
    off = 1 - d
    M = M * ((1 - target) / off)
    np.fill_diagonal(M, np.diag(M) * (target / d) / ((1 - target) / off))
    return M / M.sum()


def game_probs(lh, la, P=DEFAULT, lines=(5.5, 6.5)):
    M = score_matrix(lh, la, P["tie_rho"])
    n = M.shape[0]
    i, j = np.indices(M.shape)
    p_reg_h = M[i > j].sum(); p_tie = np.trace(M); p_reg_a = M[i < j].sum()
    share = lh / (lh + la)
    ot_h = np.clip(P["ot_home"] + P["ot_k"] * (share - 0.5), 0.05, 0.95)
    p_home = p_reg_h + p_tie * ot_h
    tot = i + j + (i == j)  # a regulation tie always ends with exactly one more goal (OT goal or shootout credit)
    over = {L: float(M[tot > L].sum()) for L in lines}
    # home -1.5 / away +1.5 (regulation margin; OT/SO winners win by exactly 1)
    p_h_m15 = float(M[(i - j) >= 2].sum())
    p_a_m15 = float(M[(j - i) >= 2].sum())
    exp_total = float((M * tot).sum())
    return dict(p_home=float(p_home), p_tie=float(p_tie), p_reg_h=float(p_reg_h), over=over,
                p_home_m15=p_h_m15, p_away_m15=p_a_m15, exp_total=exp_total)


def logloss(p, y):
    p = np.clip(np.asarray(p, float), 1e-6, 1 - 1e-6); y = np.asarray(y, float)
    return float(-(y * np.log(p) + (1 - y) * np.log(1 - p)).mean())


def brier(p, y):
    return float(((np.asarray(p, float) - np.asarray(y, float)) ** 2).mean())


# ---------------- live (pre-game) features from the walk state ----------------
def _carried(s, season, keys, factor):
    if s is None:
        return None
    if s.get("season") == season:
        return s
    c = dict(s)
    for k in keys:
        c[k] = c[k] * factor
    c["season"] = season
    return c


def pregame(state, home, away, g_home, g_away, date, season):
    """Features for one upcoming game, using the state returned by walk_team_features(..., upto=date)."""
    P, T, G, L = state["P"], state["T"], state["G"], state["L"]
    lr = _league_rates(L)
    lg_rate = (lr["xgf"] * P["a_off"] + lr["gf"] * (1 - P["a_off"])) * 60
    keys = ("xgf", "xga", "gf", "ga", "sogf", "soga", "toi")

    def rating(t):
        s = _carried(T.get(t), season, keys, P["carry"])
        if s is None:
            s = dict(xgf=0.0, xga=0.0, gf=0.0, ga=0.0, sogf=0.0, soga=0.0, toi=0.0, last=None, n=0)
        k = P["k_team"]; toi = s["toi"] + k
        xgf = (s["xgf"] + k * lr["xgf"]) / toi; gf = (s["gf"] + k * lr["gf"]) / toi
        xga = (s["xga"] + k * lr["xgf"]) / toi; ga = (s["ga"] + k * lr["gf"]) / toi
        sogf = (s["sogf"] + k * lr["sogf"]) / toi; soga = (s["soga"] + k * lr["sogf"]) / toi
        off = P["a_off"] * xgf + (1 - P["a_off"]) * gf
        de = P["a_def"] * xga + (1 - P["a_def"]) * ga
        rest = (date - s["last"]).days if s.get("last") is not None else 5
        return off * 60, de * 60, sogf * 60, soga * 60, rest, s.get("n", 0)

    def gsax(gid):
        if gid is None:
            return 0.0, 0
        s = _carried(G.get(int(gid)), season, ("xga", "ga"), P["carry_g"])
        if s is None:
            return 0.0, 0
        return (s["xga"] - s["ga"]) / (s["xga"] + P["k_g"]), s["n"]

    off_h, def_h, sogf_h, soga_h, rest_h, n_h = rating(home)
    off_a, def_a, sogf_a, soga_a, rest_a, n_a = rating(away)
    gs_h, gn_h = gsax(g_home); gs_a, gn_a = gsax(g_away)
    return dict(off_h=off_h, def_h=def_h, off_a=off_a, def_a=def_a, lg=lg_rate, sogf_h=sogf_h, soga_h=soga_h, sogf_a=sogf_a, soga_a=soga_a,
                lg_sog=lr["sogf"] * 60, gsax_h=gs_h, gsax_a=gs_a, gn_h=gn_h, gn_a=gn_a, rest_h=rest_h, rest_a=rest_a, n_h=n_h, n_a=n_a)
