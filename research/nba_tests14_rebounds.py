"""NBA batch 14 (rebounds): opponent rebounding matchups on top of the live reb mean. Harness copied from nba_tests10_onlive.py.
(old docstring follows)
NBA batch 10: re-test the batch-9 passers on top of the LIVE model's full per-minute rate, not batch 9's bare base.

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



# ------------------------------------------------------------------ rebound candidates (all pre-game, season-to-date, shrunk, season resets)
K_SH = 30.0   # rebounds of prior for the player's OREB share
def pre_team(tg, num, den=None):
    t = tg.sort_values(["date", "game_id"]).copy()
    t["_n"] = t[num].astype(float); t["_d"] = t[den].astype(float) if den else 1.0
    t["_g"] = 1.0
    daily = t.groupby("date")[["_n", "_d", "_g"]].sum().cumsum().shift(1)      # league totals from EARLIER dates only
    t = t.join(daily.add_prefix("L"), on="date")
    for c in ("_n", "_d", "_g"):
        t["T" + c] = t.groupby("team")[c].cumsum() - t[c]                        # team's own earlier games only
    lg = t["L_n"] / t["L_d"]; perg = t["L_d"] / t["L_g"]
    val = (t["T_n"] + K_TEAM * perg * lg) / (t["T_d"] + K_TEAM * perg)
    ok = (t["T_g"] >= MIN_G) & lg.notna() & (lg > 0)
    t["lr"] = np.where(ok, np.log(val / lg), np.nan)
    return t[["game_id", "team", "lr"]]

TM = {k: [] for k in ("oreb_rate", "dreb_rate", "oreb_allowed")}
for s in (2025, 2026):
    tg = IN.team_games(s)
    tg = tg[tg.season_type.isin([2, 3])] if "season_type" in tg else tg
    tg = tg.assign(r1d=tg.offensive_rebounds + tg.o_defensive_rebounds,      # their OREB + the DREB of whoever they played
                   r2d=tg.defensive_rebounds + tg.o_offensive_rebounds,
                   r3d=tg.o_offensive_rebounds + tg.defensive_rebounds)
    TM["oreb_rate"].append(pre_team(tg, "offensive_rebounds", "r1d"))           # RB1
    TM["dreb_rate"].append(pre_team(tg, "defensive_rebounds", "r2d"))           # RB2
    TM["oreb_allowed"].append(pre_team(tg, "o_offensive_rebounds", "r3d"))      # RB3 team side
for nm in TM:
    F = F.merge(pd.concat(TM[nm]).rename(columns={"team": "opp", "lr": "tm_" + nm}), on=["game_id", "opp"], how="left")

# RB4: position-group rebounds allowed per minute, plain season-to-date shrunk (no decay), diagnostic overlap with DVP
for c in ("offensive_rebounds", "defensive_rebounds"):
    F[c] = pd.to_numeric(F[c], errors="coerce").fillna(0.0)
pp = d[d.played & d.season_type.isin([2, 3])].groupby(["game_id", "date", "season", "opp", "pos"])[["reb", "min"]].sum().reset_index()
pl4 = []
for s in (2025, 2026):
    for p in ("G", "F", "C"):
        z = pp[(pp.season == s) & (pp.pos == p)].rename(columns={"opp": "team"})
        r = pre_team(z, "reb", "min").rename(columns={"team": "opp", "lr": "tm_posreb"}); r["pos"] = p
        pl4.append(r)
F = F.merge(pd.concat(pl4), on=["game_id", "opp", "pos"], how="left")

# player's OREB share of his rebounds, season-to-date EXCLUDING the current game, shrunk to the position's league share (earlier dates only)
F = F.sort_values(["pid", "date"]).reset_index(drop=True)
dd = F[F.season.isin([2025, 2026])].groupby(["season", "pos", "date"])[["offensive_rebounds", "reb"]].sum()
dd = dd.groupby(level=[0, 1]).cumsum().groupby(level=[0, 1]).shift(1); dd.columns = ["L_or", "L_rb"]
F = F.join(dd, on=["season", "pos", "date"])
F["lg_sh"] = F.L_or / F.L_rb
g = F.groupby(["pid", "season"])
co = g["offensive_rebounds"].cumsum() - F.offensive_rebounds; cr = g["reb"].cumsum() - F.reb; ng = g.cumcount()
F["sh_or"] = np.where((ng >= 3) & F.lg_sh.notna(), (co + K_SH * F.lg_sh) / (cr + K_SH), np.nan)
F["RB1"] = F.tm_oreb_rate
F["RB2"] = F.tm_dreb_rate
F["RB3"] = F.sh_or * F.tm_oreb_allowed                 # OREB share x ln(opp OREB% allowed / league)
F["RB3b"] = (1 - F.sh_or) * F.tm_oreb_rate             # DREB share x ln(opp OREB rate / league): defensive-rebound side (diagnostic)
F["RB4"] = F.tm_posreb
F["Xf"] = np.log(F.f_reb)                                # extra power on the existing reb opponent factor (diagnostic)


def live_mult(x, stat):
    w = MW.get(stat, {})
    m = x["dvp_" + stat].fillna(1.0) ** w.get("dvp", 0.0) * x.pace_ratio.fillna(1.0) ** w.get("pace", 0.0)
    vals = {"opp_missing": np.exp(x.opp_missing), "vt_fga": x.vt_fga}
    for f_, b_ in KEEP.get(stat, {}).items():
        v = vals.get(f_)
        if v is None:
            continue
        v = pd.to_numeric(v, errors="coerce")
        v = v.where(np.isfinite(v) & (v > 0), 1.0)
        m = m * v ** b_
    return m.values


def nb(y, m, r):
    return gammaln(y + r) - gammaln(r) - gammaln(y + 1) + r * np.log(r / (r + m)) + y * np.log(m / (r + m))


G = {}
for s in (2025, 2026):
    gg = PR.rates(F.copy(), PR.priors(F, [s - 2, s - 1]))
    G[s] = gg[(gg.season == s) & (gg.n_prev >= 5) & (gg.min_proj >= 15) & (gg["min"] >= 10)].copy()
STAT = "reb"
MODE = {"live": dict(live=True, f=True), "no_f": dict(live=True, f=False), "bare": dict(live=False, f=False)}


def mean_ll(x, cols, v, mode="live"):
    o = MODE[mode]
    X = np.column_stack([x[c].fillna(0).values for c in cols]) if cols else np.zeros((len(x), 0))
    base = x["rate_reb"].values * x["min"].values * (x["f_reb"].values if o["f"] else 1.0) * (live_mult(x, STAT) if o["live"] else 1.0)
    m = np.clip(base * np.exp(X @ v[:-1]), 1e-3, None)
    return np.mean(nb(x[STAT].values, m, np.exp(v[-1])))


def fit(x, cols, mode="live"):
    v0 = np.zeros(len(cols) + 1); v0[-1] = 1.0
    return minimize(lambda v: -mean_ll(x, cols, v, mode), v0, method="L-BFGS-B").x


def oos(cols, mode="live", ref=None):
    """gain vs the base (or vs ref cols, for drop-one), fit on one season, scored on the other; strengths of all cols."""
    gains, bs = [], []
    for a, b in ((2025, 2026), (2026, 2025)):
        v1 = fit(G[a], cols, mode); rc = ref if ref is not None else []
        v0 = fit(G[a], rc, mode)
        gains.append(round(1e4 * (mean_ll(G[b], cols, v1, mode) - mean_ll(G[b], rc, v0, mode)), 2))
        bs.append([round(float(t), 4) for t in v1[:-1]])
    return gains, bs


COV = {c: {s: round(float(G[s][c].notna().mean()), 3) for s in G} for c in ("RB1", "RB2", "RB3", "RB3b", "RB4", "Xf")}
res = {"rows": {s: int(len(G[s])) for s in G}, "live_base": {"matchup": MW.get("reb"), "keep": KEEP.get("reb")},
       "coverage": COV, "RB5": "skipped: player/team box has no height/weight/size column (only position labels G/F/C)", "tests": []}
for m in ("live", "no_f"):
    pass
lv = []
for a, b in ((2025, 2026), (2026, 2025)):
    lv.append(round(1e4 * (mean_ll(G[b], [], fit(G[a], [], "live"), "live") - mean_ll(G[b], [], fit(G[a], [], "bare"), "bare")), 2))
fv = []
for a, b in ((2025, 2026), (2026, 2025)):
    fv.append(round(1e4 * (mean_ll(G[b], [], fit(G[a], [], "live"), "live") - mean_ll(G[b], [], fit(G[a], [], "no_f"), "no_f")), 2))
res["live_vs_bare_reb"] = lv; res["f_reb_adds_over_live_without_it"] = fv
print("live multipliers vs bare:", lv, "| f_reb adds to the live base:", fv)
NAMES = {"RB1": "RB1 ln opp OREB rate", "RB2": "RB2 ln opp DREB rate", "RB3": "RB3 OREB share x ln opp OREB% allowed",
         "RB3b": "diag RB3b DREB share x ln opp OREB rate", "RB4": "diag RB4 opp reb/min allowed to position (season-to-date)",
         "Xf": "diag extra power on f_reb"}
passers = []
for col, nm in NAMES.items():
    out = {}
    for mode in ("live", "no_f", "bare"):
        out[mode] = oos([col], mode)
    gl, bl = out["live"]
    ok = min(gl) >= 1.0 and np.sign(bl[0][0]) == np.sign(bl[1][0]) and not nm.startswith("diag")
    print(f"{'PASS' if ok else 'fail'} {nm:55} live {gl} b {[b[0] for b in bl]} | no f_reb {out['no_f'][0]} | bare {out['bare'][0]} | cov {COV[col]}")
    res["tests"].append(dict(feature=nm, col=col, gain_live=gl, b_live=[b[0] for b in bl], gain_no_f=out["no_f"][0], b_no_f=[b[0] for b in out["no_f"][1]],
                             gain_bare=out["bare"][0], b_bare=[b[0] for b in out["bare"][1]], coverage=COV[col], passed=bool(ok)))
    if ok: passers.append(col)
allx = pd.concat([G[2025], G[2026]])
for t in res["tests"]:
    t["b_both"] = round(float(fit(allx, [t["col"]], "live")[0]), 4)
cand = passers if len(passers) > 1 else None
res["passers"] = passers
if cand:
    gj, bj = oos(cand); res["joint"] = dict(cols=cand, gain=gj, b=bj)
    res["drop_one"] = {c: oos(cand, ref=[k for k in cand if k != c]) for c in cand}
    print("joint", gj, bj, "drop-one", res["drop_one"])
# diagnostic joint of the three natural candidates regardless
dj = ["RB1", "RB2", "RB3"]
gj, bj = oos(dj); res["diag_joint_RB1_RB2_RB3"] = dict(gain=gj, b=bj)
res["diag_drop_one"] = {c: oos(dj, ref=[k for k in dj if k != c])[0] for c in dj}
print("diag joint RB1,RB2,RB3:", gj, bj, "drop-one gains", res["diag_drop_one"])
# leakage self-check: no feature may change when a game's own row is altered; shuffle-free test = first-5-games rows are NaN
chk = {c: int(F.loc[F.groupby(["season", "opp"]).cumcount() < 3, c].notna().sum()) for c in ("RB1", "RB2")}
res["leak_check_nonnull_in_first_games"] = chk
json.dump(res, open("research/nba_results_rebounds.json", "w"), indent=1, default=str)
print("saved")
