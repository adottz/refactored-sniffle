"""NBA player props: points, rebounds, assists, threes, steals, blocks, turnovers and combos (PRA, P+R, P+A, R+A).

Per player-game, using only earlier games (ported from the ledger's NBA engine v1, extended):
  minutes  ~ Normal(projected minutes + adjustments, sd fit on history), clipped to [0, 48]
             projected minutes = exponentially weighted recent minutes; last season carried at a discount
             adjustments (fit on data, see validate/analyze): expected blowout size, teammates' minutes missing
  stat     ~ negative binomial(mean = per-minute rate x minutes x opponent factor, dispersion fit per stat)
             per-minute rates exponentially weighted, shrunk toward the position average (G / F / C)
             opponent factor = what the opponent allowed per game vs league, shrunk
python -m pickcheck.nba.props --validate    -> walk-forward check on 2024-25 and 2025-26, saves calibration/nba_props.json
"""
from __future__ import annotations

import argparse

import numpy as np
import pandas as pd
from scipy.optimize import minimize_scalar
from scipy.special import gammaln

from ..common import Check, Verdict, band_table, load_cal, path, platt_apply, platt_fit, save_cal, today_et
from . import data as D

STATS = ["pts", "reb", "ast", "fg3", "stl", "blk", "tov"]
COMBOS = {"pra": ["pts", "reb", "ast"], "pr": ["pts", "reb"], "pa": ["pts", "ast"], "ra": ["reb", "ast"]}
LABEL = {"pts": "points", "reb": "rebounds", "ast": "assists", "fg3": "threes made", "stl": "steals", "blk": "blocks", "tov": "turnovers",
         "pra": "points+rebounds+assists", "pr": "points+rebounds", "pa": "points+assists", "ra": "rebounds+assists"}
P = dict(d_min=0.85, d_rate=0.97, carry=0.5, k_min=50.0, k_opp=15.0, beta=1.0, min_floor=6.0)
CAPTURE = None          # the board builder sets a dict here to receive each check's simulation and inputs
_MEMO = {}              # date / game level objects reused across checks in one process (the board runs many)


def _memo(key, fn):
    if key not in _MEMO:
        _MEMO[key] = fn()
    return _MEMO[key]


def walk(d, P=P):
    """Pre-game features for every played player-game (walk-forward)."""
    d = d[d.played].copy().sort_values(["pid", "date"]).reset_index(drop=True)
    n = len(d)
    pid = d.pid.values; season = d.season.values; mins = d["min"].values; start = d.starter.fillna(False).values.astype(float)
    S = {k: d[k].values for k in STATS}
    out = {k: np.full(n, np.nan) for k in ["m_num", "m_den", "r_min", "n_prev", "last_start"] + ["s_" + k for k in STATS]}
    st = {}
    for i in range(n):
        p = pid[i]
        s = st.get(p)
        if s is None:
            s = dict(mn=0.0, md=0.0, rm=0.0, n=0, season=season[i], ls=0.0, **{k: 0.0 for k in STATS}); st[p] = s
        if s["season"] != season[i]:
            s["mn"] *= P["carry"]; s["md"] *= P["carry"]; s["rm"] *= P["carry"]
            for k in STATS:
                s[k] *= P["carry"]
            s["season"] = season[i]
        out["m_num"][i] = s["mn"]; out["m_den"][i] = s["md"]; out["r_min"][i] = s["rm"]; out["n_prev"][i] = s["n"]; out["last_start"][i] = s["ls"]
        for k in STATS:
            out["s_" + k][i] = s[k]
        s["mn"] = s["mn"] * P["d_min"] + mins[i]; s["md"] = s["md"] * P["d_min"] + 1.0
        s["rm"] = s["rm"] * P["d_rate"] + mins[i]
        for k in STATS:
            s[k] = s[k] * P["d_rate"] + S[k][i]
        s["n"] += 1; s["ls"] = start[i]
    F = d.copy()
    for k, v in out.items():
        F[k] = v
    F["min_proj"] = F.m_num / F.m_den
    return F, st


def opp_walk(d, P=P):
    """Pre-game opponent-allowed factors per (game_id, team): what this team allowed before the game, vs league."""
    ta = d[d.played].groupby(["game_id", "date", "season", "opp"])[STATS].sum().reset_index().rename(columns={"opp": "team"})
    ta = ta.sort_values(["date", "game_id"]).reset_index(drop=True)
    st, L = {}, {k: 0.0 for k in STATS + ["n"]}
    rows = []
    for (gid, date), grp in ta.groupby(["game_id", "date"], sort=False):
        for r in grp.itertuples():
            s = st.get(r.team)
            if s is None:
                s = {k: 0.0 for k in STATS + ["n"]}; s["season"] = r.season; st[r.team] = s
            if s["season"] != r.season:
                for k in STATS + ["n"]:
                    s[k] *= P["carry"]
                s["season"] = r.season
            rec = dict(game_id=gid, team=r.team)
            for k in STATS:
                lg = L[k] / L["n"] if L["n"] > 0 else np.nan
                rec["f_" + k] = ((s[k] + P["k_opp"] * lg) / (s["n"] + P["k_opp"])) / lg if L["n"] > 0 else 1.0
            rows.append(rec)
        for r in grp.itertuples():
            s = st[r.team]
            for k in STATS:
                s[k] = s[k] * 0.97 + getattr(r, k)
            s["n"] = s["n"] * 0.97 + 1
            for k in STATS:
                L[k] = L[k] * 0.995 + getattr(r, k)
            L["n"] = L["n"] * 0.995 + 1
    return pd.DataFrame(rows), st, L


def priors(F, seasons):
    x = F[F.season.isin(seasons)]
    return {pos: {k: float(g[k].sum() / g["min"].sum()) for k in STATS} for pos, g in x.groupby("pos")}


def rates(F, pri, P=P):
    for k in STATS:
        pr = F.pos.map(lambda p: pri[p][k])
        F["rate_" + k] = (F["s_" + k] + P["k_min"] * pr) / (F.r_min + P["k_min"])
    return F


def fit_nb(mu, y):
    mu = np.clip(mu, 1e-3, None)

    def nll(lk):
        k = np.exp(lk)
        return -np.mean(gammaln(y + k) - gammaln(k) - gammaln(y + 1) + k * np.log(k / (k + mu)) + y * np.log(mu / (k + mu)))
    return float(np.exp(minimize_scalar(nll, bounds=(-3, 7), method="bounded").x))


def fit_params(F):
    K = {}
    for k in STATS:
        mu = F["rate_" + k] * F["min"] * F["f_" + k] ** P["beta"]
        K[k] = fit_nb(mu.values, F[k].values)
    resid = F["min"] - F.min_proj
    K["min_sd"] = float(resid.std()); K["min_bias"] = float(resid.mean())
    return K


def simulate(r, K, rng, n=20000, min_adj=0.0, rate_mult=None):
    m = np.clip(rng.normal(r["min_proj"] + K["min_bias"] + min_adj, K["min_sd"], n), 0, 48)
    out = {}
    for k in STATS:
        mult = (rate_mult or {}).get(k, 1.0)
        mu = np.clip(r["rate_" + k] * m * r["f_" + k] ** P["beta"] * mult, 1e-4, None)
        lam = rng.gamma(K[k], mu / K[k])
        out[k] = rng.poisson(lam).astype(float)
    for c, parts in COMBOS.items():
        out[c] = sum(out[p] for p in parts)
    return out, m


def build(d):
    F, pst = walk(d)
    O, ost, L = opp_walk(d)
    F = F.merge(O.rename(columns={"team": "opp"}), on=["game_id", "opp"], how="left")
    for k in STATS:
        F["f_" + k] = F["f_" + k].fillna(1.0)
    return F, pst, ost, L


def fit_minutes_adj(Gx, K):
    """Minutes adjustment from data: starter/bench bias, expected blowout size, teammates' minutes missing (fit by least squares)."""
    x = Gx.dropna(subset=["exp_margin"])
    out = {}
    for st, grp in x.groupby(x.last_start.astype(bool)):
        res = grp["min"] - grp.min_proj - K["min_bias"]
        A = np.c_[grp.exp_margin.abs(), grp.miss_min, np.ones(len(grp))]
        b, *_ = np.linalg.lstsq(A, res, rcond=None)
        out["starter" if st else "bench"] = [round(float(v), 4) for v in b]
    return out


def minutes_adj(adj, starter, absm, miss_min):
    b = adj.get("starter" if starter else "bench")
    if not b or absm is None or np.isnan(absm):
        return 0.0 if not b else float(b[1] * miss_min + b[2])
    return float(b[0] * absm + b[1] * miss_min + b[2])


# ---------------------------------------------------------------- validation (walk-forward)
def validate(nsim=3000, seed=5):
    seasons = list(range(2022, D.season_label()))          # 2021-22 .. 2025-26
    d = D.player_box(seasons)
    F, _, _, _ = build(d)
    # context: missing teammates' minutes and the game model's expected margin (both known before tip)
    from . import game as G
    pw, _ = G.player_walk(d)
    rot = pw[(pw.avg_min >= G.P["rot_min"]) & (pw.last_team == pw.team) & ((pw.date - pw.last_date).dt.days <= 21)]
    miss_min = rot[~rot.played].groupby(["game_id", "team"]).avg_min.sum()
    F["miss_min"] = F.set_index(["game_id", "team"]).index.map(miss_min).fillna(0.0).values
    bg = pd.read_parquet(path("nba", "backtest_game.parquet"))[["game_id", "home", "mu_m"]].rename(columns={"home": "g_home"})
    F = F.merge(bg, on="game_id", how="left")
    F["exp_margin"] = np.where(F.team == F.g_home, F.mu_m, -F.mu_m)
    d2 = d[d.played].sort_values("date").copy()
    for c, parts in COMBOS.items():
        d2[c] = sum(d2[p] for p in parts)
    for mk in STATS + list(COMBOS):
        d2["avg_" + mk] = d2.groupby(["pid", "season"])[mk].transform(lambda s: s.shift().expanding(min_periods=5).mean())
    F = F.merge(d2[["pid", "game_id"] + ["avg_" + m for m in STATS + list(COMBOS)]], on=["pid", "game_id"], how="left")
    rng = np.random.default_rng(seed)
    res = []
    F["absm"] = F.exp_margin.abs()
    for test in [2025, 2026]:
        pri = priors(F, [test - 2, test - 1])
        Gx = rates(F.copy(), pri)
        tr = Gx[(Gx.season < test) & (Gx.season >= test - 2) & (Gx.n_prev >= 5) & (Gx.min_proj >= P["min_floor"])]
        K = fit_params(tr)
        adj = fit_minutes_adj(Gx[(Gx.season == test - 1) & (Gx.n_prev >= 5) & (Gx.min_proj >= P["min_floor"])], K)
        te = Gx[(Gx.season == test) & (Gx.n_prev >= 5) & (Gx.min_proj >= 20)]
        print(test, "rows", len(te), {k: round(v, 3) for k, v in K.items()}, "adj", adj, flush=True)
        for r in te.to_dict("records"):
            sims, m = simulate(r, K, rng, nsim)
            ma = minutes_adj(adj, bool(r["last_start"]), r["absm"], r["miss_min"])
            sims2, _ = simulate(r, K, rng, nsim, ma)
            for mk, sm in sims.items():
                a = r[mk] if mk in STATS else sum(r[p] for p in COMBOS[mk])
                L = r.get("avg_" + mk)
                if L is None or np.isnan(L):
                    continue
                L = np.floor(L) + 0.5
                res.append(dict(season=test, pid=r["pid"], game_id=r["game_id"], mk=mk, actual=float(a), mean=float(sm.mean()), line=L,
                                p_over=float((sm > L).mean()), p_over_adj=float((sims2[mk] > L).mean()), mean_adj=float(sims2[mk].mean()),
                                min_proj=r["min_proj"], min_adj=ma, min_act=r["min"], start=bool(r["starter"]), last_start=bool(r["last_start"]),
                                miss_min=r["miss_min"], exp_margin=r["exp_margin"], rate_pred=r.get("rate_" + mk, np.nan)))
    R = pd.DataFrame(res)
    R.to_parquet(path("nba", "props_validation.parquet"))
    return R


def calibrate(R, col="p_over"):
    """Per stat: Platt fit on 2024-25, tested on 2025-26; final fit on both."""
    out = {}
    R = R.copy(); R["p_over"] = R[col]
    for mk, x in R.groupby("mk"):
        x = x[x.actual != x.line]
        y = (x.actual > x.line).astype(float).values; p = x.p_over.values; s = x.season.values
        P2 = np.r_[p, 1 - p]; Y2 = np.r_[y, 1 - y]; S2 = np.r_[s, s]
        tr, te = S2 == 2025, S2 == 2026
        ab = platt_fit(P2[tr], Y2[tr]); pc = platt_apply(ab, P2[te])
        raw_b = float(np.mean((P2[te] - Y2[te]) ** 2)); cal_b = float(np.mean((pc - Y2[te]) ** 2))
        use = cal_b < raw_b - 0.0003
        final = platt_fit(P2, Y2)
        shown = pc if use else P2[te]
        out[mk] = dict(platt=final if use else None, n_test=int(te.sum() // 2), brier_raw=raw_b, brier_cal=cal_b, brier_coin=float(np.mean((0.5 - Y2[te]) ** 2)),
                       mae_model=float(np.abs(x[x.season == 2026].actual - x[x.season == 2026]["mean"]).mean()),
                       mae_avg=float(np.abs(x[x.season == 2026].actual - (x[x.season == 2026].line - 0.5)).mean()),
                       bands=band_table(shown, Y2[te]))
        print(mk, {k: (round(v, 4) if isinstance(v, float) else v) for k, v in out[mk].items() if k not in ("bands", "platt")})
    return out


# ---------------------------------------------------------------- live
class Engine:
    """Everything the prop check needs for one date, built once."""

    def __init__(self, date=None):
        self.date = pd.Timestamp(date or today_et())
        y = D.season_label(self.date.date())
        d = D.player_box([y - 3, y - 2, y - 1, y])
        self.d = d[d.date < self.date]
        self.F, self.pst, self.ost, self.L = build(self.d)
        self.pri = priors(self.F, sorted(self.F.season.unique())[-2:])
        G = rates(self.F.copy(), self.pri)
        self.K = fit_params(G[(G.season >= sorted(G.season.unique())[-2]) & (G.n_prev >= 5) & (G.min_proj >= P["min_floor"])])
        self.season = y
        from . import selfcheck as SC               # this season's projections against what happened, by size (Dec 22, 2026)
        self.selfcheck = SC.table(G, self.K, y, self.date)
        last = self.d[self.d.played].sort_values("date").groupby("pid").tail(1).set_index("pid")
        self.last = last
        from . import analytics as A
        self.dvp_rows, self.dvp_st, self.dvp_lg = A.dvp_walk(self.d)
        tb = D.team_box([y - 1, y])
        self.tb = tb[tb.date < self.date]
        _, self.pace_st, self.pace_L = A.pace_walk(self.tb)

    def find_player(self, name):
        key = D.norm(name)
        L = self.last
        cand = L[L.athlete_display_name.map(D.norm) == key]
        if cand.empty:   # last name + first initial, or a unique substring
            parts = name.split()
            if len(parts) >= 2:
                ln = D.norm(" ".join(parts[1:])); fi = D.norm(parts[0])[:1]
                cand = L[L.athlete_display_name.map(lambda s: D.norm(" ".join(str(s).split()[1:])) == ln and D.norm(str(s))[:1] == fi)]
            if cand.empty:
                cand = L[L.athlete_display_name.map(D.norm).str.contains(key, regex=False)]
        if cand.empty:
            return None
        return cand.sort_values("date").index[-1]

    def player_row(self, pid, opp):
        s = self.pst[pid]
        r = self.last.loc[pid]
        c_ = P["carry"] if s["season"] != self.season else 1.0
        rec = dict(min_proj=s["mn"] / s["md"], pos=r.pos)
        oo = self.ost.get(opp)
        lgk = {k: self.L[k] / self.L["n"] for k in STATS}
        for k in STATS:
            rec["rate_" + k] = (s[k] * c_ + P["k_min"] * self.pri[r.pos][k]) / (s["rm"] * c_ + P["k_min"])
            rec["f_" + k] = ((oo[k] + P["k_opp"] * lgk[k]) / (oo["n"] + P["k_opp"])) / lgk[k] if oo and oo["n"] > 0 else 1.0
        return rec


def _game_log(d, pid, mk, n=10):
    x = d[(d.pid == pid) & d.played].sort_values("date").tail(n).copy()
    x["val"] = x[mk] if mk in STATS else sum(x[p] for p in COMBOS[mk])
    return x


def check_prop(player, stat, side, line, date=None, nsim=40000):
    from .check import find_game, injuries_for
    stat = stat if stat in STATS or stat in COMBOS else {"points": "pts"}.get(stat, stat)
    if stat not in STATS and stat not in COMBOS:
        raise SystemExit(f"NBA stat not supported: {stat}")
    d0 = str(pd.Timestamp(date or today_et()).date())
    E = _memo(("engine", d0), lambda: Engine(d0))
    pid = E.find_player(player)
    if pid is None:
        raise SystemExit(f"No NBA player found matching '{player}' in recent box scores.")
    pr = E.last.loc[pid]
    name, team = pr.athlete_display_name, pr.team
    sched = _memo(("schedule",), D.schedule)
    g = find_game(sched, team, None, date)
    if g is None:
        raise SystemExit(f"No upcoming game found for {team}.")
    h, a = g.home_abbreviation, g.away_abbreviation
    opp = a if team == h else h
    gdate = pd.Timestamp(g.date)
    if gdate.normalize() != E.date.normalize() and gdate > E.date:
        E = _memo(("engine", str(gdate.date())), lambda: Engine(str(gdate.date())))
    rec = E.player_row(pid, opp)
    checks = []
    # injuries and context
    inj, not_in, src = _memo(("inj", str(gdate.date())), lambda: injuries_for(gdate.date()))
    from ..common import OVERRIDES, is_out
    status = inj.get((team, D.norm(name)), (None, ""))
    if is_out(name):
        status = ("Out", "override from news")
    if status[0] in ("Out", "Doubtful"):
        checks.append(Check("fail", f"{name} is {status[0]} on the official injury report" + (f" ({status[1]})." if status[1] else ".")))
    elif status[0] == "Questionable":
        checks.append(Check("warn", f"{name} is Questionable" + (f" ({status[1]})" if status[1] else "") + ": re-check before tip."))
    if team in not_in:
        checks.append(Check("warn", f"{team} hasn't submitted its injury report yet."))
    cal = load_cal("nba_props")
    adj = cal.get("adjust", {})
    # teammates out and blowout risk (only applied if validation showed they help; see calibration/nba_props.json)
    from . import game as G
    pw, pst = _memo(("pwalk", str(E.date.date())), lambda: G.player_walk(E.d))
    miss, miss_split = [], dict(same_st=0.0, same_bn=0.0, oth_st=0.0, oth_bn=0.0)
    for q, s in pst.items():
        if pd.isna(q) or q == pid or s.get("team") != team or s["md"] <= 0 or s["date"] is None:
            continue
        if (gdate - pd.Timestamp(s["date"])).days > 21 or s["mn"] / s["md"] < G.P["rot_min"]:
            continue
        nm = E.last.loc[q].athlete_display_name if q in E.last.index else None
        if nm and (inj.get((team, D.norm(nm)), (None,))[0] in ("Out", "Doubtful") or is_out(nm)):
            m_ = s["mn"] / s["md"]
            miss.append((nm, m_))
            # who is missing (research/nba_tests12_posmin.py): his last played game's starter flag, and whether he
            # plays this player's position group (G/F/C)
            q_pos = E.last.loc[q].pos if q in E.last.index else None
            q_st = float((E.pst.get(q) or {}).get("ls", 0.0) or 0.0) >= 0.5
            miss_split[("same" if q_pos == pr.pos else "oth") + ("_st" if q_st else "_bn")] += m_
    miss_min = sum(m for _, m in miss)
    exp_margin = None
    Cx = None
    try:
        from .check import Context
        Cx = _memo(("ctx", str(g.game_id)), lambda: Context(g))
        exp_margin = Cx.mu_m_model if team == h else -Cx.mu_m_model
    except Exception:
        pass
    notes = []
    starter = bool(E.pst[pid]["ls"])
    min_adj = 0.0
    from . import features as XF
    xm = (cal.get("extra") or {}).get("minutes")
    mflags = {}
    if xm:
        # joint minutes model (research/nba_tests7.py): validated drop-one on minutes error in both directions
        back1, back2, role_up, role_down = XF.minutes_flags(E.d, E.tb, pid, team, gdate)
        P_ = E.d[(E.d.pid == pid) & E.d.played].sort_values("date")
        blow_dev = 0.0
        if len(P_) >= 5:
            lg_ = P_.iloc[-1]
            tm_ = E.tb[(E.tb.game_id == lg_.game_id) & (E.tb.team == team)]
            if len(tm_) and abs(float(tm_.margin.iloc[0])) >= 20:
                blow_dev = float(lg_["min"] - P_["min"].iloc[-11:-1].mean())
        # blowout risk (research/nba_tests8_blowout.py): the book's spread, starters and bench apart, beat the game
        # model's margin in both directions; without a posted spread the model's own margin stands in
        mkt = (OVERRIDES.get("spread") or {})
        spread_src = "model margin (no market spread given)"
        mabs = abs(exp_margin) if exp_margin is not None else 0.0
        if team in mkt:
            mabs, spread_src = abs(float(mkt[team])), f"market spread {team} {float(mkt[team]):+g}"
        elif opp in mkt:
            mabs, spread_src = abs(float(mkt[opp])), f"market spread {opp} {float(mkt[opp]):+g}"
        feats = dict(st=float(starter), absm=abs(exp_margin) if exp_margin is not None else 0.0, miss_min=miss_min, back1=back1, back2=back2,
                     role_up=role_up, role_down=role_down, blow_dev=blow_dev,
                     st_mabs=float(starter) * mabs, bn_mabs=(1.0 - float(starter)) * mabs,
                     st_kink=float(starter) * max(mabs - 8.0, 0.0), **miss_split)
        pred = xm["const"] + sum(c * feats[k] for k, c in zip(xm["cols"], xm["coef"]))
        min_adj = pred - E.K["min_bias"]
        mflags = feats
        parts = []
        if "st_mabs" in xm["cols"]:
            bl = sum(xm["coef"][xm["cols"].index(k)] * feats[k] for k in ("st_mabs", "bn_mabs", "st_kink"))
            parts.append(f"blowout risk from {spread_src} -> {bl:+.1f}")
        elif exp_margin is not None:
            parts.append(f"expected margin {exp_margin:+.1f}")
        mkeys = [k for k in ("miss_min", "same_st", "same_bn", "oth_st", "oth_bn") if k in xm["cols"]]
        if miss_min and mkeys:
            eff = sum(xm["coef"][xm["cols"].index(k)] * feats[k] for k in mkeys)
            if "same_st" in mkeys:
                st_m = miss_split["same_st"] + miss_split["oth_st"]; same_m = miss_split["same_st"] + miss_split["same_bn"]
                parts.append(f"teammates out {miss_min:.0f} min/g ({st_m:.0f} of it starters', {same_m:.0f} at his position) -> {eff:+.1f}")
            else:
                parts.append(f"teammates out {miss_min:.0f} min/g -> {eff:+.1f}")
        for k, lab in (("back1", "first game back after 3+ missed games"), ("back2", "second game back"), ("role_up", "moved into the starting lineup"),
                       ("role_down", "moved to the bench")):
            if feats[k]:
                parts.append(f"{lab} {xm['coef'][xm['cols'].index(k)]:+.1f}")
        if blow_dev:
            parts.append(f"last game a blowout ({blow_dev:+.0f} min vs his average) -> {xm['coef'][xm['cols'].index('blow_dev')] * blow_dev:+.1f}")
        notes.append("adjustment " + (", ".join(parts) if parts else "none beyond the baseline") + f" (net {pred:+.1f})")
    elif adj.get("use"):
        absm = abs(exp_margin) if exp_margin is not None else np.nan
        min_adj = minutes_adj(adj["coefs"], starter, absm, miss_min)
        notes.append(f"adjustment {min_adj:+.1f}")
    if OVERRIDES.get("minutes") is not None:
        min_adj = float(OVERRIDES["minutes"]) - (rec["min_proj"] + E.K["min_bias"])
        notes = [f"minutes set to {OVERRIDES['minutes']:g} from news (override)"]
    # matchup: defense vs position and pace, at the strengths that held up out of sample (calibration/nba_props.json "matchup")
    from . import analytics as A
    mw = cal.get("matchup", {})
    dv = A.dvp_live(E.dvp_st, E.dvp_lg, opp, pr.pos)
    lgp = E.pace_L["s"] / E.pace_L["n"] if E.pace_L["n"] else 99.0
    pt = lambda t: ((E.pace_st[t]["s"] + 10 * lgp) / (E.pace_st[t]["n"] + 10)) if t in E.pace_st else lgp
    pace_team, pace_exp = pt(team), pt(team) + pt(opp) - lgp
    pace_ratio = pace_exp / pace_team
    rate_mult = {k: float(dv[k] ** mw.get(k, {}).get("dvp", 0.0) * pace_ratio ** mw.get(k, {}).get("pace", 0.0)) for k in STATS}
    # extra rate features that survived the joint out-of-sample test (research/nba_joint.py)
    xr = (cal.get("extra") or {}).get("rate", {})
    P_ = E.d[(E.d.pid == pid) & E.d.played].sort_values("date")
    def trend(col):
        v = pd.to_numeric(P_[col], errors="coerce").fillna(0)
        m = P_["min"]
        if len(P_) < 10:
            return 1.0
        r5 = v.tail(5).sum() / max(m.tail(5).sum(), 1); r25 = v.tail(25).sum() / max(m.tail(25).sum(), 1)
        return r5 / r25 if r25 > 0 else 1.0
    opp_missing = sum(x["value"] for x in Cx.missing.get(opp, [])) if "Cx" in dir() and Cx is not None else 0.0
    xvals = {"pts": {"vt_fga": trend("field_goals_attempted"), "opp_missing": float(np.exp(opp_missing))},
             "fg3": {"vt_3pa": trend("three_point_field_goals_attempted")},
             "ast": {"l5": (XF.last5_rate(E.d, pid, "ast") / rec["rate_ast"]) if rec["rate_ast"] > 0 else 1.0},
             "reb": {"opp_missing": float(np.exp(opp_missing))}}
    xnotes = []
    for k, keep in ((k, v.get("keep", {})) for k, v in xr.items()):
        for f_, b_ in keep.items():
            val = xvals.get(k, {}).get(f_, 1.0)
            if val is None or not np.isfinite(val) or val <= 0:
                continue
            m_ = float(val ** b_)
            rate_mult[k] *= m_
            if abs(m_ - 1) >= 0.005 and k in (COMBOS.get(stat) or [stat]):
                xnotes.append(f"{k} x{m_:.3f} ({ {'vt_fga': 'shot-attempt trend', 'vt_3pa': '3PA trend', 'l5': 'recent assist form', 'opp_missing': 'depleted opponent'}[f_]})")
    # opponent features that passed on top of this live rate (research/nba_tests10_onlive.py; calibration extra.env)
    env_spec = (cal.get("extra") or {}).get("env", {}).get("use", {})
    env_vals = {}
    if env_spec:          # always applied, so every check's simulations agree for every stat (the Pro app's line lab)
        from . import env as ENV
        env_vals = ENV.values(E.d, E.season, E.date, pid, opp)
        for k, (m_, nts) in ENV.multipliers(env_spec, env_vals).items():
            rate_mult[k] *= m_
            if k in (COMBOS.get(stat) or [stat]):
                xnotes += [f"{k} {t}" for t in nts]
    # the daily self-check (research/nba_tests16_selfcheck.py): how projections of this size have come in lately
    from . import selfcheck as SC
    selfm = {}
    for k in SC.CFG:
        m_, nt = SC.factor(E.selfcheck, k, rec["rate_" + k] * rec["min_proj"] * rec["f_" + k], starter)
        rate_mult[k] *= m_
        selfm[k] = m_
        if nt and k in (COMBOS.get(stat) or [stat]):
            xnotes.append(f"{k} {nt}")
    K2 = dict(E.K, min_sd=XF.player_min_sd(E.d, pid, E.K["min_sd"]))
    rng = np.random.default_rng(11)
    sims, mins = simulate(rec, K2, rng, nsim, min_adj, rate_mult)
    sm = sims[stat]
    if CAPTURE is not None:
        CAPTURE.update(sims=sims, mins=mins, rec=rec, K2=K2, min_adj=min_adj, notes=list(notes), mflags=mflags, miss=list(miss), exp_margin=exp_margin,
                       rate_mult=dict(rate_mult), dvp=dict(dv), pace=dict(ratio=pace_ratio, exp=pace_exp, team=pace_team), xvals=xvals, xr=xr, env=env_vals,
                       selfcheck=selfm, status=status, checks=list(checks), pid=pid, name=name, team=team, opp=opp, pos=pr.pos, game=g, home=(team == h),
                       starter=starter, E=E, cal=cal, mw=mw)
    over = float((sm > line).mean()); push = float((sm == line).mean()); under = float((sm < line).mean())
    ab = (cal.get("stats", {}).get(stat) or {}).get("platt")
    if ab and push < 0.001:
        over = float(platt_apply(ab, over)); under = 1 - over
    from .. import lean as LN                 # the model's shared tilt against the books on this stat, taken out
    ln_ = LN.get("nba", stat)
    over, push, under = LN.shift3(over, push, under, ln_)
    w, l = (over, under) if side == "over" else (under, over)
    # ---- sections
    gl = _game_log(E.d, pid, stat, 10)
    sea = E.d[(E.d.pid == pid) & E.d.played & (E.d.season == E.season)].copy()
    sea["val"] = sea[stat] if stat in STATS else sum(sea[p] for p in COMBOS[stat])
    l5 = gl.tail(5)
    hit = lambda x: f"{int((x.val > line).sum())}/{len(x)}" if side == "over" else f"{int((x.val < line).sum())}/{len(x)}"
    form = [
        ("This season", f"{sea.val.mean():.1f} avg, median {sea.val.median():g} in {len(sea)} games, {sea['min'].mean():.1f} min; {side} {line:g} hit {hit(sea)}" if len(sea) else "no games yet"),
        ("Last 10", f"{gl.val.mean():.1f} avg, median {gl.val.median():g}, {gl['min'].mean():.1f} min; {side} {line:g} hit {hit(gl)}"),
        ("Last 5", f"{l5.val.mean():.1f} avg, median {l5.val.median():g}, {l5['min'].mean():.1f} min; {side} {line:g} hit {hit(l5)}"),
    ]
    log = [f"{r.date:%b %-d} {'vs' if r.home else '@'} {r.opp:<4} {r['min']:>4.0f} min  {r.val:>4g} {LABEL[stat]}" for _, r in gl.iloc[::-1].iterrows()]
    rate36 = (sum(rec["rate_" + k] for k in (COMBOS.get(stat) or [stat]))) * 36
    fac = np.mean([rec["f_" + k] for k in (COMBOS.get(stat) or [stat])])
    lgk = {k: E.L[k] / E.L["n"] for k in STATS}
    allow = {t: np.mean([((s[k] + P["k_opp"] * lgk[k]) / (s["n"] + P["k_opp"])) / lgk[k] for k in (COMBOS.get(stat) or [stat])]) for t, s in E.ost.items() if s["n"] > 0}
    rk = sorted(allow, key=lambda t: -allow[t]).index(opp) + 1 if opp in allow else None
    proj = [
        ("Projected minutes", f"{rec['min_proj'] + E.K['min_bias'] + min_adj:.1f} (recent-weighted {rec['min_proj']:.1f}" + (", " + "; ".join(notes) if notes else "") + f"; his typical miss ±{K2['min_sd']:.1f})"),
        ("Rate per 36 min", f"{rate36:.1f} {LABEL[stat]} (shrunk toward the {rec['pos']} average)"),
        (f"Opponent factor, all positions ({opp})", f"x{fac:.2f}: {opp} allows {abs(fac - 1):.0%} {'more' if fac >= 1 else 'less'} than average" + (f" (rank {rk} of 30 most allowed)" if rk else "")),
        ("Projection", f"mean {sm.mean():.1f}, median {np.median(sm):g}; 10th-90th percentile {np.percentile(sm, 10):g}-{np.percentile(sm, 90):g}"),
        (f"Chance {side} {line:g}", f"{w:.1%}" + (" (after calibration)" if ab else "")),
    ]
    if ln_ and LN.text(ln_, LABEL[stat]):
        proj.append(("Standing lean", LN.text(ln_, LABEL[stat])))
    if miss:
        proj.append(("Teammates out (official report + news)", ", ".join(f"{n} {m:.0f} min/g" for n, m in miss)))
    mm = np.prod([rate_mult[k] for k in (COMBOS.get(stat) or [stat])]) ** (1 / len(COMBOS.get(stat) or [stat]))
    proj.insert(3, ("Rate adjustments (tested)", f"x{mm:.3f} on the per-minute rate: DVP + pace" + (", " + ", ".join(xnotes) if xnotes else "")))
    an = A.panel(E.d, pid, stat, line, side, team, opp, pr.pos, E.dvp_st, E.dvp_lg, pace_ratio, pace_exp, pace_team, mw, COMBOS, LABEL, E.tb, E.season)
    sec = [("Player", [("Name", f"{name} ({team}, {pr.pos})"), ("Status", status[0] or "not on the injury report")]),
           ("Form", form), ("Last 10 games", log), ("Analytics", an), ("Model", proj)]
    if src:
        sec.append(("Injury source", [("Report", f"official NBA injury report {src}")]))
    c = (cal.get("stats", {}) or {}).get(stat, {})
    record = {}
    if c:
        record = dict(summary=(f"Tested on 2025-26 ({c['n_test']} player-games, 20+ projected minutes) at a stand-in line = the player's season average: "
                               f"Brier {c['brier_cal' if c.get('platt') else 'brier_raw']:.3f} vs {c['brier_coin']:.3f} coin flip; average miss {c['mae_model']:.2f} vs {c['mae_avg']:.2f} for the season average. "
                               "Book lines are sharper than season averages, so treat these hit rates as a ceiling."), bands=c.get("bands"))
    tip = pd.Timestamp(g.game_date_time).tz_convert("America/New_York")
    title = f"{a} @ {h}, {tip:%a %b %-d %-I:%M %p} ET"
    pick = f"{name} {side} {line:g} {LABEL[stat]}"
    model = ("Minutes first (recent-weighted, with tested adjustments), then per-minute rates shrunk toward the position average, times what the "
             "opponent allows, simulated 40,000 times with each stat's real game-to-game spread (negative binomial). Ported from the ledger's NBA engine v1.")
    return Verdict("NBA", pick, title, w, push, l, sec, checks, model, record, None, f"{'under' if side == 'over' else 'over'} {line:g}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--validate", action="store_true"); ap.add_argument("--calibrate", action="store_true")
    a = ap.parse_args()
    if a.validate:
        R = validate()
    if a.validate or a.calibrate:
        R = pd.read_parquet(path("nba", "props_validation.parquet"))
        print("---- raw"); raw = calibrate(R, "p_over")
        print("---- with minutes adjustments"); adj = calibrate(R, "p_over_adj")
        better = sum(adj[m]["brier_raw"] < raw[m]["brier_raw"] for m in raw)
        use = better >= len(raw) * 0.6
        print(f"adjusted model better on {better}/{len(raw)} stats -> use={use}")
        # final adjustment coefficients fit on both seasons
        seasons = list(range(2022, D.season_label()))
        d = D.player_box(seasons)
        Fx, _, _, _ = build(d)
        from . import game as G
        pw, _ = G.player_walk(d)
        rot = pw[(pw.avg_min >= G.P["rot_min"]) & (pw.last_team == pw.team) & ((pw.date - pw.last_date).dt.days <= 21)]
        mm = rot[~rot.played].groupby(["game_id", "team"]).avg_min.sum()
        Fx["miss_min"] = Fx.set_index(["game_id", "team"]).index.map(mm).fillna(0.0).values
        bg = pd.read_parquet(path("nba", "backtest_game.parquet"))[["game_id", "home", "mu_m"]].rename(columns={"home": "g_home"})
        Fx = Fx.merge(bg, on="game_id", how="left"); Fx["exp_margin"] = np.where(Fx.team == Fx.g_home, Fx.mu_m, -Fx.mu_m)
        pri = priors(Fx, [2024, 2025]); Gx = rates(Fx.copy(), pri)
        Gx = Gx[(Gx.season >= 2025) & (Gx.n_prev >= 5) & (Gx.min_proj >= P["min_floor"])]
        coefs = fit_minutes_adj(Gx, fit_params(Gx))
        save_cal("nba_props", dict(stats=adj if use else raw, adjust=dict(use=bool(use), coefs=coefs, better=f"{better}/{len(raw)}")))
