"""NBA batch 13 (Dec 18, 2026): schedule fatigue on top of the live models. Run from the repo root:
    python research/nba_tests13_fatigue.py   -> research/nba_results_fatigue.json

The live models have no team-schedule features. Candidates (all from the team box DATES, known before tip):
  F1  team on the second night of a back-to-back (team played yesterday); minutes split starter/bench
  F2  third game in four nights (this game and the game two games back are within 3 days)
  F3  road back-to-back: team played yesterday AND (yesterday was away OR yesterday's city differs from today's)
  F4  the OPPONENT is on a back-to-back (rates: pts, ast)
  F5  rest difference, team rest days minus opponent rest days, capped at +/-3
  Diagnostics: player-played-yesterday (pb2b) vs team back-to-back where the player sat yesterday (b2b_sat).
Targets:
  minutes: variant M4 of nba_tests12_posmin.py (live extra.minutes); residual = min - min_proj; OLS fit on one season,
           minutes MAE gain x1000 on the other, both directions.
  rates:   nba_tests10_onlive.py live mean (DVP/pace/kept extras) PLUS calibration extra.env (A1 on ast 0.2616, P1 on pts 0.4424);
           NB log-lik x1e4 per row, n_prev>=5, min_proj>=15, min>=10; pass = gain >= +1.0 both directions with the same sign of b.
"""
import sys, json
import numpy as np, pandas as pd
from scipy.optimize import minimize
from scipy.special import gammaln
sys.path.insert(0, ".")
from pickcheck.common import load_cal
from pickcheck.nba import data as D, props as PR, insights as IN, analytics as A, game as GM
from pickcheck import teams as T

K_TEAM, MIN_G, K_PTS = 5.0, 5, 60.0
cal = load_cal("nba_props")
MW = cal["matchup"]
KEEP = {k: v.get("keep", {}) for k, v in cal["extra"]["rate"].items()}
ENV = cal["extra"]["env"]["use"]
LIVE_MIN = cal["extra"]["minutes"]
print("env live:", ENV, flush=True)

seasons = list(range(2022, D.season_label()))
d = D.player_box(seasons); tb = D.team_box(seasons)
print("team box season_type counts:", tb.season_type.value_counts().to_dict(), flush=True)

# ============================================================== schedule table, strictly from dates
s = tb[["game_id", "season", "date", "team", "opp", "home"]].copy()
s = s.sort_values(["team", "date", "game_id"]).reset_index(drop=True)
gt = s.groupby("team")
s["prev_date"] = gt.date.shift(1); s["prev2_date"] = gt.date.shift(2)
s["prev_home"] = gt.home.shift(1)
s["venue"] = np.where(s.home == 1, s.team, s.opp)
s["prev_venue"] = gt.venue.shift(1)
s["rest"] = (s.date - s.prev_date).dt.days
s["b2b"] = (s.rest == 1).astype(float)
s["g3in4"] = ((s.date - s.prev2_date).dt.days <= 3).astype(float)
s["rb2b"] = ((s.rest == 1) & ((s.prev_home == 0) | (s.prev_venue != s.venue))).astype(float)
s["rb2b_strict"] = ((s.rest == 1) & (s.prev_home == 0) & (s.home == 0)).astype(float)
s["rest_f"] = s.rest.fillna(4).clip(upper=7)
o = s[["game_id", "team", "b2b", "rest_f"]].rename(columns={"team": "opp", "b2b": "opp_b2b", "rest_f": "opp_rest"})
s = s.merge(o, on=["game_id", "opp"], how="left")
s["rdiff"] = (s.rest_f - s.opp_rest).clip(-3, 3)
SCH = s[["game_id", "team", "rest", "b2b", "g3in4", "rb2b", "rb2b_strict", "opp_b2b", "rdiff"]].drop_duplicates(["game_id", "team"])
print("schedule rows", len(SCH), " b2b share %.3f 3in4 %.3f rb2b %.3f opp_b2b %.3f" % tuple(SCH[c].mean() for c in ("b2b", "g3in4", "rb2b", "opp_b2b")), flush=True)

# leakage check 1: brute-force recompute of the flags for a random sample of team-games from rows with date < game date only
rng = np.random.default_rng(1)
chk = s.sample(400, random_state=1)
bad = 0
for _, r in chk.iterrows():
    prior = s[(s.team == r.team) & ((s.date < r.date) | ((s.date == r.date) & (s.game_id < r.game_id)))].sort_values(["date", "game_id"])
    if len(prior) == 0:
        ok = r.b2b == 0;
    else:
        p1 = prior.iloc[-1]; ok = (r.b2b == float((r.date - p1.date).days == 1))
        if len(prior) >= 2: ok = ok and (r.g3in4 == float((r.date - prior.iloc[-2].date).days <= 3))
    bad += (not ok)
print("leak check 1 (flags reproduce from strictly-earlier rows only): mismatches", bad, "of", len(chk), flush=True)
# check 2: same-date double rows for one team (would be a data problem)
print("leak check 2: team-games with a second game on the same date:", int(s.duplicated(["team", "date"]).sum()))

F0, _, _, _ = PR.build(d)


def add_sched(F):
    F = F.merge(SCH, on=["game_id", "team"], how="left")
    F = F.sort_values(["pid", "date"]).reset_index(drop=True)
    pd_days = F.groupby("pid").date.diff().dt.days            # PLAYER's own previous appearance
    F["played_yday"] = (pd_days == 1).astype(float)
    F["pb2b"] = F.b2b * F.played_yday                          # team b2b and the player played last night
    F["b2b_sat"] = F.b2b * (1 - F.played_yday)                 # team b2b but the player did not play last night
    for c in ("b2b", "g3in4", "rb2b", "rb2b_strict", "opp_b2b", "rdiff"):
        F[c] = F[c].fillna(0.0)
    return F


# ============================================================== MINUTES (copy of tests12 M4 harness)
F = F0.copy()
F = F.merge(tb[["game_id", "team", "margin"]], on=["game_id", "team"], how="left")
F = add_sched(F)
g = F.groupby("pid")
F["last_blow"] = (g.margin.shift().abs() >= 20).astype(float)
F["blow_dev"] = F.last_blow * (g["min"].shift() - g["min"].transform(lambda s_: s_.shift(2).rolling(10, min_periods=4).mean()))
tgi = tb.sort_values("date").assign(k=lambda t: t.groupby("team").cumcount()).set_index(["game_id", "team"]).k
F["tgi"] = F.set_index(["game_id", "team"]).index.map(tgi).values
F["missed"] = F.groupby("pid").tgi.diff() - 1
F["back1"] = ((F.missed >= 3) & (F.missed < 60)).astype(float); F["back2"] = (F.groupby("pid").back1.shift().fillna(0) == 1).astype(float)
us = F.groupby("pid").starter.transform(lambda s_: s_.astype(float).shift().rolling(10, min_periods=3).mean())
F["role_up"] = ((F.last_start == 1) & (us < 0.5)).astype(float); F["role_down"] = ((F.last_start == 0) & (us > 0.5)).astype(float)
pw, _ = GM.player_walk(d)
rot = pw[(pw.avg_min >= 12) & (pw.last_team == pw.team) & ((pw.date - pw.last_date).dt.days <= 21)]
F["miss_min"] = F.set_index(["game_id", "team"]).index.map(rot[~rot.played].groupby(["game_id", "team"]).avg_min.sum()).fillna(0.0).values
bg = pd.read_parquet("data/nba/backtest_game.parquet")[["game_id", "home", "mu_m"]].rename(columns={"home": "g_home"})
F = F.merge(bg, on="game_id", how="left"); F["absm"] = np.where(F.team == F.g_home, F.mu_m, -F.mu_m); F["absm"] = F.absm.abs()
hl = D.hist_lines()
hl["home"] = hl.Home.map(lambda s_: T.find("nba", s_))
hl = hl.dropna(subset=["home", "Spread"]).drop_duplicates(["date", "home"])
gh = tb[tb.team_home_away == "home"][["game_id", "game_date", "team"]].rename(columns={"team": "home"})
gh["date"] = pd.to_datetime(gh.game_date)
gh = gh.merge(hl[["date", "home", "Spread"]], on=["date", "home"], how="left")
F = F.merge(gh[["game_id", "Spread"]], on="game_id", how="left"); F["mabs"] = F.Spread.abs()
pw = pw.sort_values(["pid", "date", "game_id"]).reset_index(drop=True)
x = pw.starter.astype(float).where(pw.played); pwpos = pw.pos.where(pw.played)
pw["m_ls"] = x.groupby(pw.pid).transform(lambda s_: s_.shift().ffill()).fillna(0.0)
pw["m_pos"] = pwpos.groupby(pw.pid).transform(lambda s_: s_.shift().ffill()).fillna(pw.pos)
rot = pw[(pw.avg_min >= 12) & (pw.last_team == pw.team) & ((pw.date - pw.last_date).dt.days <= 21)]
ms = rot[~rot.played].copy(); ms["ls"] = ms.m_ls
mp = ms.groupby(["game_id", "team", "m_pos", "ls"]).avg_min.sum().rename("v").reset_index()
Fp = d[["game_id", "pid", "pos"]].drop_duplicates(["game_id", "pid"])
F = F.merge(Fp.rename(columns={"pos": "fpos"}), on=["game_id", "pid"], how="left")
piv = mp.pivot_table(index=["game_id", "team"], columns=["m_pos", "ls"], values="v", aggfunc="sum", fill_value=0.0)
piv.columns = [f"{p}_{int(l)}" for p, l in piv.columns]
for c in ["G_0", "G_1", "F_0", "F_1", "C_0", "C_1"]:
    if c not in piv: piv[c] = 0.0
P_ = F.set_index(["game_id", "team"]).join(piv, how="left").fillna({c: 0.0 for c in piv.columns})
F[list(piv.columns)] = P_[list(piv.columns)].values
def pick(suffix):
    out = np.zeros(len(F))
    for gg in "GFC":
        m = (F.fpos.values == gg); out[m] = F.loc[m, f"{gg}_{suffix}"].values
    return out
F["same_st"] = pick("1"); F["same_bn"] = pick("0")
all_st = sum(F[f"{gg}_1"].values for gg in "GFC"); all_bn = sum(F[f"{gg}_0"].values for gg in "GFC")
F["oth_st"] = all_st - F.same_st; F["oth_bn"] = all_bn - F.same_bn

Fm = F[(F.n_prev >= 5) & (F.min_proj >= 10)].dropna(subset=["absm", "mabs"]).copy()
Fm["res"] = Fm["min"] - Fm.min_proj
Fm["blow_dev"] = Fm.blow_dev.fillna(0); Fm["st"] = Fm.last_start.astype(float)
Fm["st_mabs"] = Fm.st * Fm.mabs; Fm["bn_mabs"] = (1 - Fm.st) * Fm.mabs
Fm["st_kink"] = Fm.st * np.maximum(Fm.mabs - 8, 0)
for c in ("b2b", "g3in4", "rb2b", "rdiff", "pb2b", "b2b_sat"):
    Fm["st_" + c] = Fm.st * Fm[c]; Fm["bn_" + c] = (1 - Fm.st) * Fm[c]
M4 = ["st", "same_st", "same_bn", "oth_st", "oth_bn", "back1", "back2", "role_up", "role_down", "blow_dev", "st_mabs", "bn_mabs", "st_kink"]
assert M4 == LIVE_MIN["cols"]
print("minute rows:", Fm.groupby("season").size().to_dict(), flush=True)
cov_min = {c: {int(sn): round(float((Fm[Fm.season == sn][c] != 0).mean()), 4) for sn in (2025, 2026)} for c in ("b2b", "g3in4", "rb2b", "pb2b", "b2b_sat", "rdiff")}
cov_min["starter_share"] = {int(sn): round(float(Fm[Fm.season == sn].st.mean()), 3) for sn in (2025, 2026)}
cov_min["starter_b2b"] = {int(sn): round(float(((Fm.st == 1) & (Fm.b2b == 1))[Fm.season == sn].mean()), 4) for sn in (2025, 2026)}
print("coverage (minutes rows):", cov_min)

print("raw mean minutes residual vs M4 by group (pre-fit):")
def mfit(tr, cols):
    A_ = np.c_[tr[cols].values, np.ones(len(tr))]
    b, *_ = np.linalg.lstsq(A_, tr.res.values, rcond=None); return b
def merr(te, cols, b): return te.res.values - np.c_[te[cols].values, np.ones(len(te))] @ b
raw = {}
bl = mfit(Fm, M4); Fm["r4"] = merr(Fm, M4, bl)
for nm, msk in (("starter b2b", (Fm.st == 1) & (Fm.b2b == 1)), ("starter rest", (Fm.st == 1) & (Fm.b2b == 0)),
                ("bench b2b", (Fm.st == 0) & (Fm.b2b == 1)), ("bench rest", (Fm.st == 0) & (Fm.b2b == 0)),
                ("starter pb2b (played yday)", (Fm.st == 1) & (Fm.pb2b == 1)), ("starter b2b_sat (sat yday)", (Fm.st == 1) & (Fm.b2b_sat == 1)),
                ("starter 3in4", (Fm.st == 1) & (Fm.g3in4 == 1)), ("starter road b2b", (Fm.st == 1) & (Fm.rb2b == 1))):
    raw[nm] = dict(n=int(msk.sum()), mean_resid_after_M4=round(float(Fm.r4[msk].mean()), 3), mean_abs_resid=round(float(Fm.r4[msk].abs().mean()), 3))
    print(f"  {nm:30} n={msk.sum():6d} mean resid after M4 {Fm.r4[msk].mean():+.3f} min  MAE {Fm.r4[msk].abs().mean():.3f}")
print("M4 refit on both seasons vs live coef:", dict(zip(M4, np.round(bl[:-1], 4))), "const", round(bl[-1], 4))
print("live:", dict(zip(LIVE_MIN["cols"], LIVE_MIN["coef"])), "const", LIVE_MIN["const"], flush=True)

MV = {
    "F1 b2b (st/bn split)": ["st_b2b", "bn_b2b"],
    "F1 b2b pooled": ["b2b"],
    "F1p player-played-yday b2b (st/bn)": ["st_pb2b", "bn_pb2b"],
    "F1s team b2b, player SAT yday (st/bn)": ["st_b2b_sat", "bn_b2b_sat"],
    "F1p+F1s together (st/bn each)": ["st_pb2b", "bn_pb2b", "st_b2b_sat", "bn_b2b_sat"],
    "F2 3-in-4 (st/bn split)": ["st_g3in4", "bn_g3in4"],
    "F3 road b2b (st/bn split)": ["st_rb2b", "bn_rb2b"],
    "F5 rest diff (st/bn split)": ["st_rdiff", "bn_rdiff"],
    "F5 rest diff pooled": ["rdiff"],
}
SUBS = {"starters on team b2b": ((Fm.st == 1) & (Fm.b2b == 1)).values, "starters who played yday on b2b": ((Fm.st == 1) & (Fm.pb2b == 1)).values}
SUBS_idx = {k: v for k, v in SUBS.items()}
def mgains(cols_add, extra_base=None):
    base = M4 + (extra_base or [])
    out = {"g": [], "sub": {k: [] for k in SUBS}, "b": []}
    for a, b_ in ((2025, 2026), (2026, 2025)):
        tr_m = (Fm.season == a).values; te_m = (Fm.season == b_).values
        tr, te = Fm[tr_m], Fm[te_m]
        e0 = merr(te, base, mfit(tr, base)); bb = mfit(tr, base + cols_add); e1 = merr(te, base + cols_add, bb)
        out["g"].append(round((np.abs(e0).mean() - np.abs(e1).mean()) * 1e3, 2))
        for k, m in SUBS.items():
            mm = m[te_m]; out["sub"][k].append(round((np.abs(e0[mm]).mean() - np.abs(e1[mm]).mean()) * 1e3, 2))
        out["b"].append([round(float(v), 3) for v in bb[len(base):-1]])
    return out
MRES = {}
print("\nMINUTES: MAE gain x1000 over live M4 (fit25->score26, fit26->score25)", flush=True)
for n, cols in MV.items():
    r = mgains(cols); both_b = mfit(Fm, M4 + cols)[len(M4):-1]
    cov = {c: round(float((Fm[c] != 0).mean()), 4) for c in cols}
    MRES[n] = dict(gain_x1000=r["g"], subset_gain_x1000=r["sub"], coefs_fit25=r["b"][0], coefs_fit26=r["b"][1], coefs_both=[round(float(v), 4) for v in both_b],
                   coverage=cov, passes=bool(min(r["g"]) > 0))
    print(f"{'PASS' if min(r['g']) > 0 else 'fail'} {n:42} {r['g']}  subsets {r['sub']}  coef25 {r['b'][0]} coef26 {r['b'][1]}  cov {cov}", flush=True)

# ============================================================== RATES (copy of tests10 live mean + extra.env)
F = F0.copy()
dv, _, _ = A.dvp_walk(d)
F = F.merge(dv.rename(columns={"team": "opp"}), on=["game_id", "opp", "pos"], how="left")
pc, _, _ = A.pace_walk(tb)
F = F.merge(pc[["game_id", "team", "pace_ratio"]], on=["game_id", "team"], how="left")
pw0, _ = GM.player_walk(d)
mv, _, _ = GM.missing_value(pw0)
F["opp_missing"] = F.set_index(["game_id", "opp"]).index.map(mv).fillna(0.0).values
for c in ["field_goals_attempted", "three_point_field_goals_attempted"]:
    d[c] = pd.to_numeric(d[c], errors="coerce").fillna(0.0)
    F[c] = pd.to_numeric(F[c], errors="coerce").fillna(0.0)
F = add_sched(F)
gv = F.groupby("pid")
roll = lambda col, n, mp_: gv[col].transform(lambda s_: s_.shift().rolling(n, min_periods=mp_).sum())
F["vt_fga"] = (roll("field_goals_attempted", 5, 5) / roll("min", 5, 5)) / (roll("field_goals_attempted", 25, 10) / roll("min", 25, 10))
F["vt_3pa"] = (roll("three_point_field_goals_attempted", 5, 5) / roll("min", 5, 5)) / (roll("three_point_field_goals_attempted", 25, 10) / roll("min", 25, 10))
F["l5_ast"] = roll("ast", 5, 5) / roll("min", 5, 5)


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
for s_ in (2025, 2026):
    tg = IN.team_games(s_)
    tg = tg[tg.season_type.isin([2, 3])] if "season_type" in tg else tg
    TM["ast_allowed"].append(pre_team(tg, "o_assists"))
    TM["tr_allowed"].append(pre_team(tg, "tr_pts"))
for nm in TM:
    F = F.merge(pd.concat(TM[nm]).rename(columns={"team": "opp", "lr": "tm_" + nm}), on=["game_id", "opp"], how="left")
pl = []
for s_ in (2025, 2026):
    fg, _ = IN.pbp(s_)
    xx = fg.assign(athlete_id=pd.to_numeric(fg.shooter_player_id, errors="coerce"), tr=np.where(fg.is_transition, fg.pts, 0))
    pl.append(xx.groupby(["athlete_id", "game_id"]).agg(fgpts=("pts", "sum"), trp=("tr", "sum")).reset_index())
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
F["pb2b"] = F.b2b * F.played_yday


def live_mult(x, stat):
    w = MW.get(stat, {})
    m = x["dvp_" + stat].fillna(1.0) ** w.get("dvp", 0.0) * x.pace_ratio.fillna(1.0) ** w.get("pace", 0.0)
    vals = {"l5": x.l5_ast / x.rate_ast if stat == "ast" else None, "opp_missing": np.exp(x.opp_missing), "vt_fga": x.vt_fga, "vt_3pa": x.vt_3pa}
    for f_, b_ in KEEP.get(stat, {}).items():
        v = vals.get(f_)
        if v is None: continue
        v = pd.to_numeric(v, errors="coerce"); v = v.where(np.isfinite(v) & (v > 0), 1.0)
        m = m * v ** b_
    for f_, b_ in ENV.get(stat, {}).items():                   # live extra.env: exp(b * feature), missing -> 0
        m = m * np.exp(b_ * pd.to_numeric(x[f_], errors="coerce").fillna(0.0))
    return m.values


def nb(y, m, r):
    return gammaln(y + r) - gammaln(r) - gammaln(y + 1) + r * np.log(r / (r + m)) + y * np.log(m / (r + m))


STATS = ["pts", "reb", "ast", "fg3"]
G = {}
for s_ in (2025, 2026):
    gg = PR.rates(F.copy(), PR.priors(F, [s_ - 2, s_ - 1]))
    G[s_] = gg[(gg.season == s_) & (gg.n_prev >= 5) & (gg.min_proj >= 15) & (gg["min"] >= 10)].copy()
    for st_ in STATS:
        G[s_]["_base_" + st_] = G[s_]["rate_" + st_].values * G[s_]["min"].values * G[s_]["f_" + st_].values * live_mult(G[s_], st_)
print("rate rows:", {k: len(v) for k, v in G.items()}, flush=True)
cov_rate = {c: {int(k): round(float((v[c] != 0).mean()), 4) for k, v in G.items()} for c in ("b2b", "g3in4", "rb2b", "opp_b2b", "pb2b", "b2b_sat", "rdiff")}
print("coverage (rate rows):", cov_rate)


def mean_ll(x, stat, cols, v):
    X = np.column_stack([x[c].fillna(0).values for c in cols]) if cols else np.zeros((len(x), 0))
    m = np.clip(x["_base_" + stat].values * np.exp(X @ v[:-1]), 1e-3, None)
    return np.mean(nb(x[stat].values, m, np.exp(v[-1])))


def rfit(x, stat, cols):
    v0 = np.zeros(len(cols) + 1); v0[-1] = 1.0
    return minimize(lambda v: -mean_ll(x, stat, cols, v), v0, method="L-BFGS-B").x


BASEFIT = {(st_, a): rfit(G[a], st_, []) for st_ in STATS for a in (2025, 2026)}
def roos(stat, cols, base_cols=()):
    """gain of base_cols+cols over base_cols (x1e4/row) in both directions, and the coefs of cols."""
    gains, bs = [], []
    bc = list(base_cols)
    for a, b_ in ((2025, 2026), (2026, 2025)):
        v1 = rfit(G[a], stat, bc + cols); v0 = BASEFIT[(stat, a)] if not bc else rfit(G[a], stat, bc)
        gains.append(round(1e4 * (mean_ll(G[b_], stat, bc + cols, v1) - mean_ll(G[b_], stat, bc, v0)), 2))
        bs.append([round(float(t), 4) for t in v1[len(bc):len(bc) + len(cols)]])
    return gains, bs


CAND = [("F1 team b2b", "b2b", STATS, True), ("F2 3-in-4", "g3in4", STATS, True), ("F3 road b2b", "rb2b", STATS, True),
        ("F4 opp on b2b", "opp_b2b", ["pts", "ast"], True), ("F5 rest diff", "rdiff", STATS, True),
        ("diag F1p player played yday + team b2b", "pb2b", STATS, False), ("diag F1s team b2b, player sat yday", "b2b_sat", STATS, False),
        ("diag F3 strict (away both nights)", "rb2b_strict", STATS, False)]
RRES = []
print("\nRATES: gain x1e4 per row over live+env base (fit25->26, fit26->25)", flush=True)
for name, col, stats, main in CAND:
    for stat in stats:
        gn, bs = roos(stat, [col])
        both = float(rfit(pd.concat([G[2025], G[2026]]), stat, [col])[0])
        ok = bool(min(gn) >= 1.0 and np.sign(bs[0][0]) == np.sign(bs[1][0]) and bs[0][0] != 0)
        cov = round(float((pd.concat([G[2025], G[2026]])[col] != 0).mean()), 4)
        RRES.append(dict(cand=name, col=col, stat=stat, main=main, gain=gn, b=[bs[0][0], bs[1][0]], b_both=round(both, 4), coverage=cov, passes=ok))
        print(f"{'PASS' if ok else 'fail'} {name:42} {stat:4} {gn}  b {bs[0][0]:+.4f}/{bs[1][0]:+.4f} both {both:+.4f}  cov {cov}", flush=True)

# ============================================================== joint / drop-one where >=2 main candidates pass
JOINT = {}
allx = pd.concat([G[2025], G[2026]])
for stat in STATS:
    ps = [r for r in RRES if r["stat"] == stat and r["passes"] and r["main"]]
    if len(ps) >= 2:
        cols = [r["col"] for r in ps]
        jg, jb = roos(stat, cols)
        drops = {}
        for c in cols:
            rest_ = [k for k in cols if k != c]
            g_rest, _ = roos(stat, rest_)
            drops[c] = [round(jg[i] - g_rest[i], 2) for i in range(2)]      # what c adds on top of the others
        JOINT[stat] = dict(cols=cols, joint_gain=jg, joint_b=jb, drop_one_adds=drops, b_both=[round(float(t), 4) for t in rfit(allx, stat, cols)[:-1]])
        print("JOINT", stat, JOINT[stat], flush=True)
MJOINT = None
mp_ = [n for n in ("F1 b2b (st/bn split)", "F2 3-in-4 (st/bn split)", "F3 road b2b (st/bn split)", "F5 rest diff (st/bn split)") if MRES[n]["passes"]]
if len(mp_) >= 2:
    cols = sum([MV[n] for n in mp_], [])
    jr = mgains(cols); drops = {}
    for n in mp_:
        oc = [c for n2 in mp_ if n2 != n for c in MV[n2]]
        r2 = mgains(oc); drops[n] = [round(jr["g"][i] - r2["g"][i], 2) for i in range(2)]
    MJOINT = dict(members=mp_, joint_gain=jr["g"], drop_one_adds=drops, coefs_both=dict(zip(cols, [round(float(v), 4) for v in mfit(Fm, M4 + cols)[len(M4):-1]])))
    print("MINUTES JOINT", MJOINT)

# live formula for minutes passers: refit all coefs on both seasons
MFINAL = {}
for n in mp_:
    cols = MV[n]; bb = mfit(Fm, M4 + cols)
    MFINAL[n] = dict(cols=M4 + cols, coef=[round(float(v), 4) for v in bb[:-1]], const=round(float(bb[-1]), 4))

json.dump(dict(coverage_minutes=cov_min, coverage_rates=cov_rate, raw_resid_groups=raw, minutes=MRES, minutes_joint=MJOINT, minutes_final=MFINAL,
               rates=RRES, rates_joint=JOINT, rows=dict(minutes={int(k): int(v) for k, v in Fm.groupby("season").size().items()}, rates={k: len(v) for k, v in G.items()}),
               leak_check_mismatch=int(bad)), open("research/nba_results_fatigue.json", "w"), indent=1, default=str)
print("saved research/nba_results_fatigue.json")
