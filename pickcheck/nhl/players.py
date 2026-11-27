"""NHL player props: anytime goal (P = 1 - exp(-lambda)) and shots on goal (negative binomial).
Walk-forward: a skater's features for a game use only his earlier games.
lambda_goal = [a * ixG/60 + (1 - a) * G/60] (shrunk to position priors) x projected TOI x opponent defence^beta x (1 - opposing goalie GSAx%) x c
SOG mean    = SOG/60 (shrunk) x projected TOI x opponent shots-allowed^beta_s x c_s
"""
import numpy as np
import pandas as pd
from scipy.optimize import minimize
from scipy.special import gammaln

PP = dict(delta=0.96, carry=0.7, delta_toi=0.75, carry_toi=0.5,
          k_min=400.0,     # prior minutes at position-average rates
          a=0.75)          # weight on individual xG vs actual goals


def player_walk(sk, P=PP, upto=None):
    """Pre-game features for every skater-game (rows in sk order), plus final states if upto is given.
    State per player: [toi, ixg, g, sog, pp, fast_toi_num, fast_den, fast_pp_num, season, n, slow_toi_num, slow_den, slow_pp_num]."""
    sk = sk.sort_values(["playerId", "date", "gameId"]).reset_index(drop=True)
    n = len(sk)
    out = {k: np.full(n, np.nan) for k in ["s_toi", "s_ixg", "s_g", "s_sog", "s_pp", "toi_proj", "pp_proj", "n_prev"]}
    pid = sk.playerId.values; season = sk.season.values; toi = sk.toi.values; ixg = sk.ixg.values
    g = sk.goals.values; sog = sk.shots.values; pp = sk.pptoi.values
    state = {}
    d, c, dt, ct = P["delta"], P["carry"], P["delta_toi"], P["carry_toi"]
    ds = P.get("delta_toi_slow", 0.95); wf = P.get("w_fast", 1.0); ef = P.get("exit_frac", 0.0)
    for i in range(n):
        p = pid[i]
        st = state.get(p)
        if st is None:
            st = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, season[i], 0, 0.0, 0.0, 0.0]
            state[p] = st
        if st[8] != season[i]:
            for j in range(5):
                st[j] *= c
            st[5] *= ct; st[6] *= ct; st[7] *= ct
            st[8] = season[i]
        out["s_toi"][i] = st[0]; out["s_ixg"][i] = st[1]; out["s_g"][i] = st[2]; out["s_sog"][i] = st[3]; out["s_pp"][i] = st[4]
        tp, pq = toi_projection(st, wf)
        out["toi_proj"][i] = tp; out["pp_proj"][i] = pq
        out["n_prev"][i] = st[9]
        # update with this game
        st[0] = st[0] * d + toi[i]; st[1] = st[1] * d + ixg[i]; st[2] = st[2] * d + g[i]; st[3] = st[3] * d + sog[i]; st[4] = st[4] * d + pp[i]
        slow_avg = st[10] / st[11] if st[11] > 0 else None
        injury_exit = slow_avg is not None and ef > 0 and toi[i] < ef * slow_avg
        if not injury_exit:   # a game cut short (injury, ejection) says little about his role
            st[5] = st[5] * dt + toi[i]; st[6] = st[6] * dt + 1.0; st[7] = st[7] * dt + pp[i]
            st[10] = st[10] * ds + toi[i]; st[11] = st[11] * ds + 1.0; st[12] = st[12] * ds + pp[i]
        st[9] += 1
    F = sk.copy()
    for k, v in out.items():
        F[k] = v
    return F, state


def toi_projection(st, w_fast=1.0):
    """Projected TOI and PP TOI from a player state: a blend of the fast (recent) and slow (longer-run) averages."""
    if st[6] <= 0:
        return np.nan, np.nan
    fast, fast_pp = st[5] / st[6], st[7] / st[6]
    if len(st) > 11 and st[11] > 0 and w_fast < 1.0:
        slow, slow_pp = st[10] / st[11], st[12] / st[11]
        return w_fast * fast + (1 - w_fast) * slow, w_fast * fast_pp + (1 - w_fast) * slow_pp
    return fast, fast_pp


def goal_rate(s_toi, s_ixg, s_g, prior, P):
    """Goals per minute. 'fin' model: shrunk xG rate x shrunk finishing (goals per xG); else a blend of xG and goal rates."""
    rx, rg, _ = prior
    km = P["k_min"]
    r_ixg = (s_ixg + km * rx) / (s_toi + km)
    if P.get("model") == "fin":
        kf = P.get("k_f", 30.0); lr = rg / rx
        fin = (s_g + kf * lr) / (s_ixg + kf)
        return r_ixg * fin
    r_g = (s_g + km * rg) / (s_toi + km)
    return P["a"] * r_ixg + (1 - P["a"]) * r_g


def add_rates(F, P=PP, pri=None):
    """Shrunk per-minute rates. pri: dict of position -> (ixg/min, g/min, sog/min)."""
    fwd = F.positionCode.isin(["C", "L", "R"])
    km = P["k_min"]
    for pos_is_f, (rx, rg, rs) in [(True, pri["F"]), (False, pri["D"])]:
        m = fwd if pos_is_f else ~fwd
        F.loc[m, "r_ixg"] = (F.s_ixg[m] + km * rx) / (F.s_toi[m] + km)
        F.loc[m, "r_g"] = (F.s_g[m] + km * rg) / (F.s_toi[m] + km)
        ks = P.get("k_sog", km)
        F.loc[m, "r_sog"] = (F.s_sog[m] + ks * rs) / (F.s_toi[m] + ks)
    F["r_goal"] = P["a"] * F.r_ixg + (1 - P["a"]) * F.r_g
    if P.get("model") == "fin":
        kf = P.get("k_f", 30.0)
        for pos_is_f, (rx, rg, rs) in [(True, pri["F"]), (False, pri["D"])]:
            m = fwd if pos_is_f else ~fwd
            fin = (F.s_g[m] + kf * rg / rx) / (F.s_ixg[m] + kf)
            F.loc[m, "r_goal"] = F.r_ixg[m] * fin
    return F


def priors(sk, seasons):
    x = sk[sk.season.isin(seasons)]
    out = {}
    for tag, m in [("F", x.positionCode.isin(["C", "L", "R"])), ("D", x.positionCode == "D")]:
        t = x[m].toi.sum()
        out[tag] = (x[m].ixg.sum() / t, x[m].goals.sum() / t, x[m].shots.sum() / t)
    return out


def attach_opponent(F, feats):
    """feats: output of nhl_model.walk_team_features (one row per game, home perspective)."""
    h = feats[["gameId", "def_a", "def_h", "lg", "gsax_a", "gsax_h", "soga_a", "soga_h", "lg_sog", "g_a", "g_h", "rest_h", "rest_a",
               "off_h", "off_a", "gid_h", "gid_a"]]
    F = F.merge(h, on="gameId", how="left")
    home = F.homeRoad == "H"
    F["opp_def"] = np.where(home, F.def_a, F.def_h) / F.lg
    F["opp_gsax"] = np.where(home, F.gsax_a, F.gsax_h)
    F["opp_soga"] = np.where(home, F.soga_a, F.soga_h) / F.lg_sog
    F["own_off"] = np.where(home, F.off_h, F.off_a) / F.lg
    F["is_home"] = home.astype(float)
    return F


def lam_goal(F, th):
    c, beta, hb = th
    return F.r_goal * F.toi_proj * np.power(F.opp_def, beta) * (1 - F.opp_gsax) * c * np.exp(hb * (F.is_home - 0.5))


def mu_sog(F, th):
    c, beta, hb = th
    return F.r_sog * F.toi_proj * np.power(F.opp_soga, beta) * c * np.exp(hb * (F.is_home - 0.5))


def fit_goal(F):
    y = (F.goals > 0).astype(float).values

    def nll(t):
        th = (np.exp(t[0]), t[1], t[2])
        lam = np.clip(lam_goal(F, th).values, 1e-6, None)
        p = np.clip(1 - np.exp(-lam), 1e-9, 1 - 1e-9)
        return -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))
    r = minimize(nll, [0.0, 1.0, 0.0], method="Nelder-Mead", options=dict(maxiter=800, xatol=1e-4, fatol=1e-7))
    return (float(np.exp(r.x[0])), float(r.x[1]), float(r.x[2]))


def nb_logpmf(y, mu, k):
    return gammaln(y + k) - gammaln(k) - gammaln(y + 1) + k * np.log(k / (k + mu)) + y * np.log(mu / (k + mu))


def fit_sog(F):
    y = F.shots.values.astype(float)

    def nll(t):
        th = (np.exp(t[0]), t[1], t[2]); k = np.exp(t[3])
        mu = np.clip(mu_sog(F, th).values, 1e-4, None)
        return -np.mean(nb_logpmf(y, mu, k))
    r = minimize(nll, [0.0, 1.0, 0.0, 2.0], method="Nelder-Mead", options=dict(maxiter=1500, xatol=1e-4, fatol=1e-7))
    return (float(np.exp(r.x[0])), float(r.x[1]), float(r.x[2])), float(np.exp(r.x[3]))


def nb_sf(kmin, mu, k):
    """P(Y >= kmin) for negative binomial with mean mu, dispersion k."""
    from scipy.stats import nbinom
    p = k / (k + mu)
    return nbinom.sf(kmin - 1, k, p)
