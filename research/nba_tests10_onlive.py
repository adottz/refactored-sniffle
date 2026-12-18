"""NBA batch 10: re-test the batch-9 passers on top of the LIVE model's full per-minute rate, not batch 9's bare base.

Batch 9 (nba_tests9_env.py) scored each idea against mean = rate x minutes x opponent factor. The live model also
multiplies in the position-defense factor (DVP) and the pace ratio at their tested strengths ("matchup" in
calibration/nba_props.json) and the kept extra features ("extra.rate": recent assist form for assists; shot-attempt trend
and the depleted-opponent term for points). An opponent feature can look good against the bare base only because it
repeats what DVP/pace already carry, so here the base is the live mean:

    mean = rate x minutes x f_stat x DVP^w_dvp x pace_ratio^w_pace x prod(extra feature ^ kept weight)

Candidates (built exactly as in batch 9, strictly pre-game, season-to-date, shrunk):
    A1  ln(opponent assists allowed per game / league)                                   -> assists
    P1  player's transition share x ln(opponent transition points allowed / league)      -> points
    Xa  extra power on the existing assist opponent factor, ln(f_ast) (diagnostic only)  -> assists
Rule (unchanged): gain >= +1.0 (x1e4 log-likelihood per row) in both directions (fit 2024-25 -> score 2025-26 and
reverse) with the same sign of strength. Run from the repo root:
    python research/nba_tests10_onlive.py   -> research/nba_results_onlive.json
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
for c in ["field_goals_attempted"]:
    d[c] = pd.to_numeric(d[c], errors="coerce").fillna(0.0)
    F[c] = pd.to_numeric(F[c], errors="coerce").fillna(0.0)
F = F.sort_values(["pid", "date"]).reset_index(drop=True)
gv = F.groupby("pid")
roll = lambda col, n, mp: gv[col].transform(lambda s: s.shift().rolling(n, min_periods=mp).sum())
F["vt_fga"] = (roll("field_goals_attempted", 5, 5) / roll("min", 5, 5)) / (roll("field_goals_attempted", 25, 10) / roll("min", 25, 10))
F["l5_ast"] = roll("ast", 5, 5) / roll("min", 5, 5)


# ------------------------------------------------------------------ batch-9 candidate features (same construction)
def pre_team(tg, num, den=None):
    t = tg.sort_values(["date", "game_id"]).copy()
    t["_n"] = t[num].astype(float); t["_d"] = t[den].astype(float) if den else 1.0
    t["_g"] = 1.0
    daily = t.groupby("date")[["_n", "_d", "_g"]].sum().cumsum().shift(1)
    t = t.join(daily.add_prefix("L"), on="date")
    for c in ("_n", "_d", "_g"):
        t["T" + c] = t.groupby("team")[c].cumsum() - t[c]
    lg = t["L_n"] / t["L_d"]; perg = t["L_d"] / t["L_g"]
    val = (t["T_n"] + K_TEAM * perg * lg) / (t["T_d"] + K_TEAM * perg)
    ok = (t["T_g"] >= MIN_G) & lg.notna() & (lg > 0)
    t["lr"] = np.where(ok, np.log(val / lg), np.nan)
    return t[["game_id", "team", "lr"]]


TM = {"ast_allowed": [], "tr_allowed": []}
for s in (2025, 2026):
    tg = IN.team_games(s)
    tg = tg[tg.season_type.isin([2, 3])] if "season_type" in tg else tg
    TM["ast_allowed"].append(pre_team(tg, "o_assists"))
    TM["tr_allowed"].append(pre_team(tg, "tr_pts"))
for nm in TM:
    F = F.merge(pd.concat(TM[nm]).rename(columns={"team": "opp", "lr": "tm_" + nm}), on=["game_id", "opp"], how="left")
pl = []
for s in (2025, 2026):
    fg, _ = IN.pbp(s)
    x = fg.assign(athlete_id=pd.to_numeric(fg.shooter_player_id, errors="coerce"), tr=np.where(fg.is_transition, fg.pts, 0))
    pl.append(x.groupby(["athlete_id", "game_id"]).agg(fgpts=("pts", "sum"), trp=("tr", "sum")).reset_index())
PL = pd.concat(pl)
PL["game_id"] = PL.game_id.astype(F.game_id.dtype) if F.game_id.dtype != object else PL.game_id.astype(str)
F["athlete_id"] = pd.to_numeric(F.athlete_id, errors="coerce")
F = F.merge(PL, on=["athlete_id", "game_id"], how="left")
F[["fgpts", "trp"]] = F[["fgpts", "trp"]].fillna(0.0)
F = F.sort_values(["pid", "date"]).reset_index(drop=True)
dd = F[F.season.isin([2025, 2026])].groupby(["season", "date"])[["fgpts", "trp"]].sum()
dd = dd.groupby(level=0).cumsum().groupby(level=0).shift(1); dd.columns = ["L_fg", "L_tr"]
F = F.join(dd, on=["season", "date"])
F["lg_tr"] = F.L_tr / F.L_fg
g = F.groupby(["pid", "season"])
cs = g["trp"].cumsum() - F.trp; cf = g["fgpts"].cumsum() - F.fgpts; ng = g.cumcount()
F["sh_tr"] = np.where((ng >= 3) & F.lg_tr.notna(), (cs + K_PTS * F.lg_tr) / (cf + K_PTS), np.nan)
F["A1"] = F.tm_ast_allowed
F["P1"] = F.sh_tr * F.tm_tr_allowed
F["Xa"] = np.log(F.f_ast)


# ------------------------------------------------------------------ live base mean per stat
def live_mult(x, stat):
    w = MW.get(stat, {})
    m = x["dvp_" + stat].fillna(1.0) ** w.get("dvp", 0.0) * x.pace_ratio.fillna(1.0) ** w.get("pace", 0.0)
    vals = {"l5": x.l5_ast / x.rate_ast if stat == "ast" else None, "opp_missing": np.exp(x.opp_missing), "vt_fga": x.vt_fga}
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


res = {"rows": {s: int(len(G[s])) for s in G}, "live_base": {"matchup": {k: MW.get(k) for k in ("ast", "pts")}, "keep": {k: KEEP.get(k) for k in ("ast", "pts")}},
       "tests": []}
# sanity: how much the live multipliers themselves add over the bare base (should be positive both ways)
for stat in ("ast", "pts"):
    lv = []
    for a, b in ((2025, 2026), (2026, 2025)):
        v_live = fit(G[a], stat, [], True); v_bare = fit(G[a], stat, [], False)
        lv.append(round(1e4 * (mean_ll(G[b], stat, [], v_live, True) - mean_ll(G[b], stat, [], v_bare, False)), 2))
    res[f"live_vs_bare_{stat}"] = lv
    print(f"live multipliers vs bare base, {stat}: {lv} (x1e4/row, fit25->26, fit26->25)")
for name, stat, col in (("A1 opp assists allowed", "ast", "A1"), ("P1 transition share x opp transition pts allowed", "pts", "P1"),
                        ("diag: extra power on f_ast", "ast", "Xa")):
    g_live, b_live = oos(stat, [col], True)
    g_bare, b_bare = oos(stat, [col], False)
    ok = min(g_live) >= 1.0 and np.sign(b_live[0]) == np.sign(b_live[1])
    print(f"{'PASS' if ok else 'fail'}  {name:52} on live base {g_live} b {b_live} | on bare base {g_bare} b {b_bare}")
    res["tests"].append(dict(feature=name, col=col, stat=stat, gain_live=g_live, b_live=b_live, gain_bare=g_bare, b_bare=b_bare,
                             passed_on_live=bool(ok)))
# final strength for any passer: fit on both seasons together, on the live base
for t in res["tests"]:
    if t["passed_on_live"] and not t["feature"].startswith("diag"):
        allx = pd.concat([G[2025], G[2026]])
        t["b_both"] = round(float(fit(allx, t["stat"], [t["col"]], True)[0]), 4)
        print(f"  {t['col']}: strength fit on both seasons = {t['b_both']}")
json.dump(res, open("research/nba_results_onlive.json", "w"), indent=1)
print("saved research/nba_results_onlive.json")
