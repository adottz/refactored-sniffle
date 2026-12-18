"""NBA batch 15: do shot-profile x opponent matchups improve the live fg3 (threes made) model?

Base = live fg3 mean (rate x min x f_fg3 x DVP^0 x pace^0 x vt_3pa^0.103, built as nba_joint.py does), scored out of sample
both directions (fit 2025 -> score 2026 and reverse), x1e4 NB log-lik per row, same filters as nba_tests10.
Candidates T2..T6 (+ diagnostics T1, centred variants). Run from repo root: python research/nba_tests15_threes.py
"""
import sys, json

import numpy as np, pandas as pd
from scipy.optimize import minimize
from scipy.special import gammaln
sys.path.insert(0, ".")
from pickcheck.common import load_cal
from pickcheck.nba import data as D, props as PR, insights as IN, analytics as A, game as GM

K_TEAM, MIN_G, K_PTS = 5.0, 5, 60.0
cal = load_cal("nba_props")
MW = cal["matchup"]
KEEP = {k: v.get("keep", {}) for k, v in cal["extra"]["rate"].items()}

seasons = list(range(2022, D.season_label()))
d = D.player_box(seasons)
F, _, _, _ = PR.build(d)

# ------------------------------------------------------------------ live multipliers, walk-forward
dv, _, _ = A.dvp_walk(d)
F = F.merge(dv.rename(columns={"team": "opp"}), on=["game_id", "opp", "pos"], how="left")
tb = D.team_box(seasons)
pc, _, _ = A.pace_walk(tb)
F = F.merge(pc[["game_id", "team", "pace_ratio"]], on=["game_id", "team"], how="left")
pw, _ = GM.player_walk(d)
mv, _, _ = GM.missing_value(pw)
F["opp_missing"] = F.set_index(["game_id", "opp"]).index.map(mv).fillna(0.0).values
for c in ["field_goals_attempted", "three_point_field_goals_attempted"]:
    d[c] = pd.to_numeric(d[c], errors="coerce").fillna(0.0)
    F[c] = pd.to_numeric(F[c], errors="coerce").fillna(0.0)
F = F.sort_values(["pid", "date"]).reset_index(drop=True)
gv = F.groupby("pid")
roll = lambda col, n, mp: gv[col].transform(lambda s: s.shift().rolling(n, min_periods=mp).sum())
F["vt_fga"] = (roll("field_goals_attempted", 5, 5) / roll("min", 5, 5)) / (roll("field_goals_attempted", 25, 10) / roll("min", 25, 10))
F["l5_ast"] = roll("ast", 5, 5) / roll("min", 5, 5)
# vt_3pa exactly as nba_joint.py: 5-game / 25-game 3PA per minute (shifted, strictly pre-game)
d["three_point_field_goals_attempted"] = pd.to_numeric(d["three_point_field_goals_attempted"], errors="coerce").fillna(0.0)
F["three_point_field_goals_attempted"] = pd.to_numeric(F["three_point_field_goals_attempted"], errors="coerce").fillna(0.0)
F["vt_3pa"] = (roll("three_point_field_goals_attempted", 5, 5) / roll("min", 5, 5)) / (roll("three_point_field_goals_attempted", 25, 10) / roll("min", 25, 10))



K_3 = 60.0          # player prior, 3-point attempts
K_MIN = 300.0       # player prior, minutes (3PA-per-minute rate)
K_PCT = 300.0       # team prior for 3P% allowed, attempts


def pre_team(tg, num, den=None, prior_den=None):
    """Opponent (defence) log ratio vs league, season-to-date, strictly before the game's date, shrunk.
    den None -> per-game quantity with a K_TEAM-game prior; den given -> a rate num/den with prior_den attempts."""
    t = tg.sort_values(["date", "game_id"]).copy()
    t["_n"] = t[num].astype(float); t["_d"] = t[den].astype(float) if den else 1.0
    t["_g"] = 1.0
    daily = t.groupby("date")[["_n", "_d", "_g"]].sum().cumsum().shift(1)       # league through the PREVIOUS date
    t = t.join(daily.add_prefix("L"), on="date")
    for c in ("_n", "_d", "_g"):
        t["T" + c] = t.groupby("team")[c].cumsum() - t[c]                         # team through its previous games
    lg = t["L_n"] / t["L_d"]; perg = t["L_d"] / t["L_g"]
    P = K_TEAM * perg if prior_den is None else prior_den
    val = (t["T_n"] + P * lg) / (t["T_d"] + P)
    ok = (t["T_g"] >= MIN_G) & lg.notna() & (lg > 0) & (val > 0)
    t["lr"] = np.where(ok, np.log(val / lg), np.nan)
    return t[["game_id", "team", "lr"]]


TM = {k: [] for k in ("t1", "t2", "t4", "t5", "t6")}
for s in (2025, 2026):
    tg = IN.team_games(s)
    tg = tg[tg.season_type.isin([2, 3])] if "season_type" in tg else tg
    fg, _ = IN.pbp(s)
    sp3 = fg[fg.spotup & fg.three].groupby(["game_id", "def"]).size().rename("sp3_fga").reset_index().rename(columns={"def": "team"})
    tg = tg.merge(sp3, on=["game_id", "team"], how="left"); tg["sp3_fga"] = tg.sp3_fga.fillna(0.0)
    TM["t1"].append(pre_team(tg, "o_three_point_field_goals_attempted"))
    TM["t2"].append(pre_team(tg, "c3_fga"))
    TM["t4"].append(pre_team(tg, "sp3_fga"))
    TM["t5"].append(pre_team(tg, "o_three_point_field_goals_made", "o_three_point_field_goals_attempted", K_PCT))
    TM["t6"].append(pre_team(tg, "ab_fgm", "ab_fga", K_PCT))
for nm in TM:
    F = F.merge(pd.concat(TM[nm]).rename(columns={"team": "opp", "lr": "tm_" + nm}), on=["game_id", "opp"], how="left")

# player per-game shot-profile counts from play-by-play (shooter_player_id == box athlete_id)
pl = []
for s in (2025, 2026):
    fg, _ = IN.pbp(s)
    x = fg[fg.three].assign(athlete_id=lambda z: pd.to_numeric(z.shooter_player_id, errors="coerce"))
    x = x.assign(c3=x.corner.astype(float), ab3=x.above.astype(float), sp3=x.spotup.astype(float), one=1.0)
    pl.append(x.groupby(["athlete_id", "game_id"])[["one", "c3", "ab3", "sp3"]].sum().reset_index().rename(columns={"one": "n3"}))
PL = pd.concat(pl)
PL["game_id"] = PL.game_id.astype(F.game_id.dtype) if F.game_id.dtype != object else PL.game_id.astype(str)
F["athlete_id"] = pd.to_numeric(F.athlete_id, errors="coerce")
F = F.merge(PL, on=["athlete_id", "game_id"], how="left")
F[["n3", "c3", "ab3", "sp3"]] = F[["n3", "c3", "ab3", "sp3"]].fillna(0.0)
F["m_"] = F["min"].astype(float)
F = F.sort_values(["pid", "date"]).reset_index(drop=True)
PC = ["n3", "c3", "ab3", "sp3", "m_"]
# league totals by season x position through the PREVIOUS date
dd = F[F.season.isin([2025, 2026])].groupby(["season", "pos", "date"])[PC].sum()
dd = dd.groupby(level=[0, 1]).cumsum().groupby(level=[0, 1]).shift(1); dd.columns = ["L_" + c for c in PC]
F = F.join(dd, on=["season", "pos", "date"])
g = F.groupby(["pid", "season"])
ng = g.cumcount()                                    # games before this one (same season: season reset)
cum = {c: g[c].cumsum() - F[c] for c in PC}          # player season-to-date EXCLUDING the current game
lg_sh = {c: F["L_" + c] / F.L_n3 for c in ("c3", "ab3", "sp3")}
ok3 = F.L_n3.notna() & (F.L_n3 > 0) & (ng >= 3) & (cum["n3"] >= 10)
def share(c):
    return np.where(ok3, (cum[c] + K_3 * lg_sh[c]) / (cum["n3"] + K_3), np.nan)
F["sh_c3"], F["sh_ab3"], F["sh_sp3"] = share("c3"), share("ab3"), share("sp3")
lg_rate = F.L_n3 / F.L_m_
F["rel3"] = np.where((ng >= 3) & lg_rate.notna() & (lg_rate > 0), np.log(((cum["n3"] + K_MIN * lg_rate) / (cum["m_"] + K_MIN)) / lg_rate), np.nan)

F["T1"] = F.tm_t1
F["T2"] = F.sh_c3 * F.tm_t2
F["T3"] = F.rel3 * F.tm_t1
F["T4"] = F.sh_sp3 * F.tm_t4
F["T5"] = F.tm_t5
F["T6"] = F.sh_ab3 * F.tm_t6
# diagnostics: centred shares (share minus the league share for the position), isolating the pure style interaction
F["T2c"] = (F.sh_c3 - lg_sh["c3"]) * F.tm_t2
F["T4c"] = (F.sh_sp3 - lg_sh["sp3"]) * F.tm_t4
F["T6c"] = (F.sh_ab3 - lg_sh["ab3"]) * F.tm_t6


# ------------------------------------------------------------------ live base mean per stat
def live_mult(x, stat):
    w = MW.get(stat, {})
    m = x["dvp_" + stat].fillna(1.0) ** w.get("dvp", 0.0) * x.pace_ratio.fillna(1.0) ** w.get("pace", 0.0) if w.get("dvp", 0.0) or w.get("pace", 0.0) else np.ones(len(x))
    vals = {"vt_3pa": x.vt_3pa, "l5": x.l5_ast / x.rate_ast if stat == "ast" else None, "opp_missing": np.exp(x.opp_missing), "vt_fga": x.vt_fga}
    for f_, b_ in KEEP.get(stat, {}).items():
        v = vals.get(f_)
        if v is None:
            continue
        v = pd.to_numeric(v, errors="coerce")
        v = v.where(np.isfinite(v) & (v > 0), 1.0)     # the live code skips a missing/zero value (multiplier 1)
        m = m * v ** b_
    return m.values


def nb(y, m, r):
    return gammaln(y + r) - gammaln(r) - gammaln(y + 1) + r * np.log(r / (r + m)) + y * np.log(m / (r + m))


G = {}
for s in (2025, 2026):
    gg = PR.rates(F.copy(), PR.priors(F, [s - 2, s - 1]))
    G[s] = gg[(gg.season == s) & (gg.n_prev >= 5) & (gg.min_proj >= 15) & (gg["min"] >= 10)].copy()


def mean_ll(x, stat, cols, v, live=True):
    X = np.column_stack([x[c].fillna(0).values for c in cols]) if cols else np.zeros((len(x), 0))
    base = x["rate_" + stat].values * x["min"].values * x["f_" + stat].values * (live_mult(x, stat) if live else 1.0)
    m = np.clip(base * np.exp(X @ v[:-1]), 1e-3, None)
    return np.mean(nb(x[stat].values, m, np.exp(v[-1])))


def fit(x, stat, cols, live=True):
    v0 = np.zeros(len(cols) + 1); v0[-1] = 1.0
    return minimize(lambda v: -mean_ll(x, stat, cols, v, live), v0, method="L-BFGS-B").x


def oos(stat, cols, live=True):
    gains, bs = [], []
    for a, b in ((2025, 2026), (2026, 2025)):
        v1 = fit(G[a], stat, cols, live); v0 = fit(G[a], stat, [], live)
        gains.append(round(1e4 * (mean_ll(G[b], stat, cols, v1, live) - mean_ll(G[b], stat, [], v0, live)), 2))
        bs.append(round(float(v1[0]), 4))
    return gains, bs



STAT = "fg3"
print("matchup fg3:", MW.get(STAT), "keep:", KEEP.get(STAT))
res = {"rows": {s: int(len(G[s])) for s in G}, "live_base": {"matchup": MW.get(STAT), "keep": KEEP.get(STAT)}, "tests": []}
# sanity: the vt_3pa multiplier alone should help both ways (live vs bare)
lv = []
for a, b in ((2025, 2026), (2026, 2025)):
    lv.append(round(1e4 * (mean_ll(G[b], STAT, [], fit(G[a], STAT, [], True), True) - mean_ll(G[b], STAT, [], fit(G[a], STAT, [], False), False)), 2))
res["live_vs_bare_fg3"] = lv; print("live (vt_3pa) vs bare, fg3:", lv)
NAMES = {"T2": "corner share x opp corner 3PA allowed", "T3": "player 3PA/min vs pos x opp 3PA allowed", "T4": "spot-up share x opp spot-up 3PA allowed",
         "T5": "opp 3P% allowed (prior 300)", "T6": "above-break share x opp above-break 3P% allowed", "T1": "diag: opp 3PA allowed",
         "T2c": "diag: centred corner share", "T4c": "diag: centred spot-up share", "T6c": "diag: centred above-break share"}
for col, name in NAMES.items():
    gl, bl = oos(STAT, [col], True)
    cov = {s: round(float(G[s][col].notna().mean()), 3) for s in G}
    sd = {s: round(float(G[s][col].std()), 4) for s in G}
    ok = min(gl) >= 1.0 and np.sign(bl[0]) == np.sign(bl[1]) and not col.startswith(("T1", "T2c", "T4c", "T6c")) or None
    ok = bool(min(gl) >= 1.0 and np.sign(bl[0]) == np.sign(bl[1]))
    print(f"{'PASS' if ok else 'fail'}  {col:4} {name:48} gain {gl} b {bl} cov {cov} sd {sd}")
    res["tests"].append(dict(col=col, feature=name, gain=gl, b=bl, coverage=cov, sd=sd, passed=ok))
passers = [t["col"] for t in res["tests"] if t["passed"] and not t["feature"].startswith("diag")]
res["passers"] = passers
if passers:
    allx = pd.concat([G[2025], G[2026]])
    for c in passers:
        for t in res["tests"]:
            if t["col"] == c:
                t["b_both"] = round(float(fit(allx, STAT, [c], True)[0]), 4); print(" ", c, "strength both seasons", t["b_both"])
    if len(passers) > 1:
        jt = {}
        for a, b in ((2025, 2026), (2026, 2025)):
            v = fit(G[a], STAT, passers); v0 = fit(G[a], STAT, [])
            full = mean_ll(G[b], STAT, passers, v); base = mean_ll(G[b], STAT, [], v0)
            d1 = {c: round(1e4 * (full - mean_ll(G[b], STAT, [m for m in passers if m != c], fit(G[a], STAT, [m for m in passers if m != c]))), 2) for c in passers}
            jt[f"fit{a}_test{b}"] = dict(joint_gain=round(1e4 * (full - base), 2), coefs=dict(zip(passers, np.round(v[:-1], 4).tolist())), drop_one=d1)
        res["joint"] = jt; print(json.dumps(jt, indent=1))
json.dump(res, open("research/nba_results_threes.json", "w"), indent=1, default=str)
print("saved research/nba_results_threes.json")
