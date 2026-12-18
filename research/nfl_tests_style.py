"""NFL style x opponent-weakness interaction tests (the one idea type that survived in NBA research).
Same harness as research/nfl_tests.py / nfl_tests2.py: the engine's walk-forward quantiles (yards_validation.pkl, 2022-25, weeks 3-18,
regular season), the same player filters, a pre-game factor that scales the engine's distribution by factor^b, b fit on 2022-23 and
scored on 2024-25 then the reverse, score = Brier at the stand-in line (x10^4). PASS = both gains >= 0.5, same sign of b, |b| > 0.002
(the rule in nfl_tests.py / nfl_tests2.py).  Joint test follows nfl_joint2.py: drop-one must add >= 1.0 in BOTH directions, active >= 100.

Candidates (all strictly earlier weeks of the same season, shrunk toward the prior season's league rate by position):
  S1 recyd/rec : deep-target share (air_yards >= 15)        x ln(opp completion % allowed on air_yards >= 15 / league)
  S2 recyd     : YAC per reception                           x ln(opp YAC allowed per completion / league)
  S3 passyd    : QB deep-attempt share                       x ln(opp deep completion % allowed / league)
  S4 rushyd    : explosive-run rate (10+ yd runs / carries)  x ln(opp 10+ yd run rate allowed / league)
  S5 recyd/rec : short-target share (air_yards < 8)          x ln(opp short completion % allowed / league)
Primary form = NORMALIZED product  (player rate / league rate for his position) * ln(opp / league).  A raw product share*ln(ratio) is the same
feature up to a constant (the league rate), so b only rescales; it is not tested separately.  Also scored: the opponent term alone (control)
and the CENTERED product ((player/league) - 1) * ln(opp/league) (pure interaction, no opponent main effect), plus a joint fit of
opponent-alone + centered interaction (does the interaction add anything beyond the plain opponent effect?).
Needs the walk-forward file: python -c "..." as in the scratch genval script, or `python -m pickcheck.nfl.yards --validate` (-> data/nfl).
python research/nfl_tests_style.py [path/to/yards_validation.pkl]"""
import json, os, sys
import numpy as np, pandas as pd
from scipy.optimize import minimize, minimize_scalar
sys.path.insert(0, ".")
DN = "data/nfl"
QS = np.array([0.025, 0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50, 0.55, 0.60, 0.65, 0.70, 0.75, 0.80, 0.85, 0.90, 0.95, 0.975])
PKL = sys.argv[1] if len(sys.argv) > 1 else f"{DN}/yards_validation.pkl"

# ---------------------------------------------------------------- base table (identical to nfl_tests.py / nfl_tests2.py)
R = pd.DataFrame(pd.read_pickle(PKL))
R = R[R.line.notna() & (R.actual != R.line)].copy()
R = R[((R.mk.isin(["recyd", "rec"])) & (R.mu_tgt >= 3)) | ((R.mk == "rushyd") & (((R.pos == "RB") & (R.mu_car >= 6)) | ((R.pos == "QB") & (R.mu_car >= 3)))) | (R.mk == "passyd")]
W = pd.concat([pd.read_parquet(f"{DN}/stats_player_week_{y}.parquet") for y in range(2021, 2026)])
W = W[W.season_type == "REG"].sort_values(["season", "week"]).reset_index(drop=True)
R = R.merge(W[["player_id", "season", "week", "team", "opponent_team"]].rename(columns={"player_id": "pid"}), on=["pid", "season", "week"], how="left")
R = R.reset_index(drop=True)
R["rid"] = np.arange(len(R))


def pmat(q):
    return np.array([np.asarray(z, float) for z in q])


def p_over_vec(Q, L, s):
    """Vectorised 1 - np.interp(L, q*s, QS, left=0, right=1) for every row (q monotone)."""
    X = Q * s[:, None]
    k = (X < L[:, None]).sum(1)
    n = Q.shape[1]
    lo = np.clip(k - 1, 0, n - 1); hi = np.clip(k, 0, n - 1)
    xl = X[np.arange(len(X)), lo]; xh = X[np.arange(len(X)), hi]
    w = np.where(xh > xl, (L - xl) / np.where(xh > xl, xh - xl, 1), 0.0)
    F = QS[lo] + w * (QS[hi] - QS[lo])
    F = np.where(k == 0, 0.0, np.where(k == n, 1.0, F))
    return 1 - F


def p_over(q, L, s):                      # original (kept for the equivalence check)
    return 1 - np.interp(L, np.asarray(q) * s, QS, left=0.0, right=1.0)


# ---------------------------------------------------------------- play-by-play building blocks (regular season only)
cols = ["season", "week", "season_type", "posteam", "defteam", "air_yards", "yards_after_catch", "complete_pass", "pass_attempt", "rush_attempt", "yards_gained",
        "receiver_player_id", "rusher_player_id", "passer_player_id", "two_point_attempt", "qb_kneel", "qb_spike"]
PB = pd.concat([pd.read_parquet(f"{DN}/pbp_{y}.parquet", columns=cols) for y in range(2021, 2026)], ignore_index=True)
PB = PB[(PB.season_type == "REG") & (PB.two_point_attempt != 1) & (PB.qb_kneel != 1) & (PB.qb_spike != 1)]
PA = PB[PB.pass_attempt == 1].copy()          # a pass attempt (sacks are not attempts)
PA["haveair"] = PA.air_yards.notna().astype(float)
PA["deep"] = (PA.air_yards >= 15).astype(float); PA["deepc"] = PA.deep * PA.complete_pass
PA["short"] = (PA.air_yards < 8).astype(float); PA["shortc"] = PA.short * PA.complete_pass
PA["yac"] = np.where(PA.complete_pass == 1, PA.yards_after_catch.fillna(0), 0.0)
PA["comp"] = PA.complete_pass.fillna(0)
PU = PB[PB.rush_attempt == 1].copy()
PU["x10"] = (PU.yards_gained >= 10).astype(float); PU["one"] = 1.0
PA["one"] = 1.0

pos_of = R.drop_duplicates("pid").set_index("pid").pos.to_dict()


def agg(df, key, vals):
    t = df.groupby([key, "season", "week"])[vals].sum().reset_index()
    return t.sort_values(["week"]).reset_index(drop=True)


def pre_asof(R, T, key, rkey, vals, prefix):
    """Season-to-date sums over strictly earlier weeks of the same season (as-of join, exact week excluded)."""
    T = T.sort_values(["season", "week"]).reset_index(drop=True).copy()
    T["week"] = T.week.astype("int64"); T["season"] = T.season.astype("int64")
    R = R.copy(); R["week"] = R.week.astype("int64"); R["season"] = R.season.astype("int64")
    g = T.groupby([key, "season"])
    for v in vals:
        T[prefix + v] = g[v].cumsum()
    T[prefix + "games"] = g.cumcount() + 1
    T = T.rename(columns={key: rkey})[[rkey, "season", "week"] + [prefix + v for v in vals] + [prefix + "games"]]
    out = []
    for s, grp in R.groupby("season"):
        a = grp.sort_values("week"); b = T[T.season == s].sort_values("week").drop(columns="season")
        out.append(pd.merge_asof(a, b, on="week", by=rkey, allow_exact_matches=False))
    return pd.concat(out).sort_values("rid").reset_index(drop=True)


def league(df, vals, by=None):
    """Prior-season league sums (season S uses S-1 only)."""
    g = df.groupby(["season"] + ([by] if by else []))[vals].sum()
    g = g.reset_index(); g["season"] = g.season + 1
    return g


# receiving: per receiver-game
RC = PA[PA.receiver_player_id.notna()]
Trec = agg(RC, "receiver_player_id", ["one", "haveair", "deep", "short", "comp", "yac"])
Tqb = agg(PA[PA.passer_player_id.notna()], "passer_player_id", ["one", "haveair", "deep"])
Trun = agg(PU[PU.rusher_player_id.notna()], "rusher_player_id", ["one", "x10"])
Tdp = agg(PA, "defteam", ["one", "haveair", "deep", "deepc", "short", "shortc", "comp", "yac"])
Tdr = agg(PU, "defteam", ["one", "x10"])

R = pre_asof(R, Trec, "receiver_player_id", "pid", ["one", "haveair", "deep", "short", "comp", "yac"], "r_")
R = pre_asof(R, Tqb, "passer_player_id", "pid", ["one", "haveair", "deep"], "q_")
R = pre_asof(R, Trun, "rusher_player_id", "pid", ["one", "x10"], "u_")
R = pre_asof(R, Tdp, "defteam", "opponent_team", ["one", "haveair", "deep", "deepc", "short", "shortc", "comp", "yac"], "dp_")
R = pre_asof(R, Tdr, "defteam", "opponent_team", ["one", "x10"], "dr_")

# league priors from the previous season, by position where the player side differs by position
LRp = league(RC.assign(pos=RC.receiver_player_id.map(pos_of)).dropna(subset=["pos"]), ["haveair", "deep", "short", "comp", "yac"], "pos")
LRp = LRp.rename(columns={c: "L_" + c for c in ["haveair", "deep", "short", "comp", "yac"]})
LQ = league(PA, ["haveair", "deep"]).rename(columns={"haveair": "L_q_haveair", "deep": "L_q_deep"})
LU = league(PU.assign(pos=PU.rusher_player_id.map(pos_of)).dropna(subset=["pos"]), ["one", "x10"], "pos").rename(columns={"one": "L_u_one", "x10": "L_u_x10"})
LD = league(PA, ["one", "haveair", "deep", "deepc", "short", "shortc", "comp", "yac"]).rename(columns=lambda c: c if c == "season" else "LD_" + c)
LDr = league(PU, ["one", "x10"]).rename(columns={"one": "LDr_one", "x10": "LDr_x10"})
R = R.merge(LRp, on=["season", "pos"], how="left").merge(LQ, on="season", how="left").merge(LU, on=["season", "pos"], how="left")
R = R.merge(LD, on="season", how="left").merge(LDr, on="season", how="left")

# ---------------------------------------------------------------- features: (player rate / league) x ln(opponent / league)
KP = dict(deep=20.0, yac=15.0, qdeep=40.0, run=30.0, short=20.0)          # prior strengths for the player side (targets / receptions / attempts / carries), fixed before testing
KO = dict(deepc=30.0, yac=100.0, qdeepc=30.0, run=100.0, shortc=100.0)    # prior strengths for the opponent side (deep attempts / completions / carries / attempts)
MIN = dict(s1=20, s2=10, s3=60, s4=30, s5=20)                              # minimum earlier targets / receptions / attempts / carries for the player
MIN_OPP_GAMES = 2


def shrunk(num, den, Lnum, Lden, k):
    L = Lnum / Lden
    return (num + k * L) / (den + k), L


def make(name, p_num, p_den, Lp_num, Lp_den, kp, o_num, o_den, Lo_num, Lo_den, ko, gate, gate_min, opp_games="dp_games"):
    p, Lp = shrunk(R[p_num], R[p_den], R[Lp_num], R[Lp_den], kp)
    o, Lo = shrunk(R[o_num], R[o_den], R[Lo_num], R[Lo_den], ko)
    ok = (R[gate] >= gate_min) & (R[opp_games] >= MIN_OPP_GAMES) & p.notna() & o.notna()
    rel = p / Lp; lr = np.log(o / Lo)
    R["f_" + name] = np.where(ok, np.exp(rel * lr), np.nan)                   # primary: normalized product
    R["fc_" + name] = np.where(ok, np.exp((rel - 1) * lr), np.nan)            # centered: pure interaction
    R["fo_" + name] = np.where(ok, np.exp(lr), np.nan)                        # opponent term alone (control)
    R["x_" + name] = np.where(ok, rel * lr, np.nan)


R["dp_haveair_n"] = R.dp_haveair
make("S1", "r_deep", "r_haveair", "L_deep", "L_haveair", KP["deep"], "dp_deepc", "dp_deep", "LD_deepc", "LD_deep", KO["deepc"], "r_haveair", MIN["s1"])
make("S2", "r_yac", "r_comp", "L_yac", "L_comp", KP["yac"], "dp_yac", "dp_comp", "LD_yac", "LD_comp", KO["yac"], "r_comp", MIN["s2"])
make("S3", "q_deep", "q_haveair", "L_q_deep", "L_q_haveair", KP["qdeep"], "dp_deepc", "dp_deep", "LD_deepc", "LD_deep", KO["qdeepc"], "q_haveair", MIN["s3"])
make("S4", "u_x10", "u_one", "L_u_x10", "L_u_one", KP["run"], "dr_x10", "dr_one", "LDr_x10", "LDr_one", KO["run"], "u_one", MIN["s4"], "dr_games")
make("S5", "r_short", "r_haveair", "L_short", "L_haveair", KP["short"], "dp_shortc", "dp_short", "LD_shortc", "LD_short", KO["shortc"], "r_haveair", MIN["s5"])

Q_ALL = pmat(R.q.values)
LINE = R.line.values.astype(float)
Y = (R.actual > R.line).values.astype(float)


def probs(idx, f):
    return p_over_vec(Q_ALL[idx], LINE[idx], f)


def one_test(x_idx_all, col, mk):
    """Identical to run() in nfl_tests2.py (grid on [-1.5, 1.5], refine +-0.12, both directions)."""
    sub = R[(R.mk == mk) & R[col].notna() & np.isfinite(R[col]) & (R[col] > 0)]
    n_all = int((R.mk == mk).sum())
    if len(sub) < 300:
        return None
    gains = []
    for tr_s, te_s in (((2022, 2023), (2024, 2025)), ((2024, 2025), (2022, 2023))):
        tr = sub[sub.season.isin(tr_s)].rid.values; te = sub[sub.season.isin(te_s)].rid.values
        Ftr = R[col].values[tr]; Fte = R[col].values[te]
        loss = lambda b: np.mean((probs(tr, Ftr ** b) - Y[tr]) ** 2)
        best = min(((b, loss(b)) for b in np.linspace(-1.5, 1.5, 31)), key=lambda z: z[1])
        rf = minimize_scalar(loss, bounds=(best[0] - 0.12, best[0] + 0.12), method="bounded", options=dict(xatol=1e-3))
        if rf.fun < best[1]:
            best = (float(rf.x), float(rf.fun))
        p0 = probs(te, np.ones(len(te))); p1 = probs(te, Fte ** best[0])
        gains.append((round(1e4 * (np.mean((p0 - Y[te]) ** 2) - np.mean((p1 - Y[te]) ** 2)), 2), round(best[0], 3), len(te), int((np.abs(np.log(Fte)) > 0.01).sum())))
    return dict(market=mk, gain_a=gains[0][0], gain_b=gains[1][0], b_a=gains[0][1], b_b=gains[1][1], n=gains[0][2] + gains[1][2], n_active=gains[0][3] + gains[1][3],
                coverage=round(len(sub) / n_all, 3), n_rows_market=n_all,
                passes=bool(min(gains[0][0], gains[1][0]) >= 0.5 and np.sign(gains[0][1]) == np.sign(gains[1][1]) and abs(gains[0][1]) > 0.002))


# equivalence check of the vectorised p_over against the original loop (baseline and a scaled case)
chk = R.sample(400, random_state=1).rid.values
for sc in (1.0, 1.07):
    a = np.array([p_over(R.q.values[i], LINE[i], sc) for i in chk]); b = probs(chk, np.full(len(chk), sc))
    print("vectorised p_over max abs diff", float(np.abs(a - b).max()), flush=True)

CANDS = [("S1", "Deep-target share x opp deep completion % allowed", ["recyd", "rec"]),
         ("S2", "YAC per reception x opp YAC allowed per completion", ["recyd"]),
         ("S3", "QB deep-attempt share x opp deep completion % allowed", ["passyd"]),
         ("S4", "Explosive-run rate x opp 10+ yd run rate allowed", ["rushyd"]),
         ("S5", "Short-target share (air<8) x opp short completion % allowed", ["recyd", "rec"])]
out = dict(single=[], joint={}, notes={})
for key, label, mks in CANDS:
    for variant, col, tag in (("normalized product (primary)", "f_" + key, "P"), ("centered (pure interaction)", "fc_" + key, "C"), ("opponent term only (control)", "fo_" + key, "O")):
        for mk in mks:
            z = one_test(None, col, mk)
            if z is None:
                continue
            z.update(cand=key, idea=label, variant=variant)
            out["single"].append(z)
            print(f"{'PASS' if z['passes'] else 'fail'} {key} {tag} {mk:7} gain {z['gain_a']:+6.2f} / {z['gain_b']:+6.2f}  strength {z['b_a']:+.3f} / {z['b_b']:+.3f}  "
                  f"n={z['n']} active={z['n_active']} coverage={z['coverage']:.2f}", flush=True)
json.dump(out, open("research/nfl_results_style.json", "w"), indent=1, default=str)

# ---------------------------------------------------------------- joint tests (drop-one), nfl_joint2.py style
# live features I can rebuild from the data on disk (snap-share trend, vacated targets / carries); the FTN-based passing ones need 2022-25 charting files that are not on disk
Wp = W[W.season >= 2021].copy()
Wp["tgt_sh"] = Wp.targets / Wp.groupby(["team", "season", "week"]).targets.transform("sum").replace(0, np.nan)
Wp["car_sh"] = Wp.carries / Wp.groupby(["team", "season", "week"]).carries.transform("sum").replace(0, np.nan)
rows = []
for (s, t), grp in Wp.groupby(["season", "team"]):
    for w in sorted(grp.week.unique())[1:]:
        before = grp[grp.week < w]; played = set(grp[grp.week == w].player_id)
        sh = before.groupby("player_id").tgt_sh.mean(); cnt = before.groupby("player_id").size()
        reg = sh[(sh >= 0.12) & (cnt >= 2)].index
        sc = before.groupby("player_id").car_sh.mean()
        regc = sc[(sc >= 0.20) & (cnt.reindex(sc.index) >= 2)].index
        rows.append(dict(season=s, team=t, week=w, vacated=sh[[p for p in reg if p not in played]].sum(), vac_car=sc[[p for p in regc if p not in played]].sum()))
V = pd.DataFrame(rows)
R = R.merge(V, on=["season", "team", "week"], how="left")
R["f_vac"] = 1 + R.vacated.fillna(0); R["f_vac_car"] = 1 + R.vac_car.fillna(0)
pl = pd.read_parquet(f"{DN}/players.parquet", columns=["gsis_id", "pfr_id"]).dropna().drop_duplicates("pfr_id")
SN = pd.concat([pd.read_parquet(f"{DN}/snap_counts_{y}.parquet") for y in range(2021, 2026)])
SN = SN[SN.game_type == "REG"].merge(pl, left_on="pfr_player_id", right_on="pfr_id").sort_values(["season", "week"]).reset_index(drop=True)
g = SN.groupby(["gsis_id", "season"])
SN["snap_l2"] = g.offense_pct.transform(lambda s: s.shift().rolling(2, min_periods=2).mean())
SN["snap_std"] = g.offense_pct.transform(lambda s: s.shift().expanding(min_periods=3).mean())
R = R.merge(SN[["gsis_id", "season", "week", "snap_l2", "snap_std"]].rename(columns={"gsis_id": "pid"}).drop_duplicates(["pid", "season", "week"]), on=["pid", "season", "week"], how="left")
R["f_snap"] = R.snap_l2 / R.snap_std
Q_ALL = pmat(R.q.values); LINE = R.line.values.astype(float); Y = (R.actual > R.line).values.astype(float)


def brier(idx, cols_, b):
    s = np.ones(len(idx))
    for c, bb in zip(cols_, b):
        v = R[c].values[idx]; s = s * np.where(np.isfinite(v) & (v > 0), v, 1.0) ** bb
    return np.mean((probs(idx, s) - Y[idx]) ** 2)


def fit(idx, cols_):
    if not cols_:
        return np.zeros(0)
    return minimize(lambda b: brier(idx, cols_, b), np.full(len(cols_), 0.1), method="Nelder-Mead", options=dict(maxiter=1500, xatol=1e-3, fatol=1e-9)).x


def joint(name, mk, cols_, restrict=None):
    """restrict: a feature column that must be non-NaN (rows where the style feature exists), so all variants score the same rows."""
    x = R[R.mk == mk]
    if restrict:
        x = x[x[restrict].notna()]
    rep = {}
    for tr_s, te_s in (((2022, 2023), (2024, 2025)), ((2024, 2025), (2022, 2023))):
        tr = x[x.season.isin(tr_s)].rid.values; te = x[x.season.isin(te_s)].rid.values
        b = fit(tr, cols_); full = brier(te, cols_, b); base = brier(te, [], [])
        drop = {}
        for c in cols_:
            rest = [k for k in cols_ if k != c]
            drop[c] = round(1e4 * (brier(te, rest, fit(tr, rest)) - full), 2)
        rep[f"test{te_s[0]}-{te_s[1]}"] = dict(gain_all=round(1e4 * (base - full), 2), coefs=dict(zip(cols_, np.round(b, 3))), drop_one=drop)
    active = {c: int((x[c].fillna(1.0).sub(1).abs() > 1e-3).sum()) for c in cols_}
    out["joint"][name] = dict(market=mk, rows=int(len(x)), tests=rep, active=active)
    print(name, mk, json.dumps(out["joint"][name], default=str), flush=True)


if True:
    # (1) the interaction on top of the plain opponent term (does the style x weakness product add beyond "opponent is weak at this"?)
    for key, mk in (("S1", "recyd"), ("S2", "recyd"), ("S3", "passyd"), ("S4", "rushyd"), ("S5", "recyd")):
        joint(f"{key}_opp+interaction_{mk}", mk, ["fo_" + key, "fc_" + key], restrict="f_" + key)
    # (2) next to the live features I can rebuild
    live = {"recyd": ["f_snap", "f_vac"], "rec": ["f_snap", "f_vac"], "rushyd": ["f_snap", "f_vac_car"], "passyd": []}
    for key, mk in (("S1", "recyd"), ("S2", "recyd"), ("S4", "rushyd"), ("S5", "recyd"), ("S3", "passyd")):
        joint(f"{key}+live_{mk}", mk, live[mk] + ["f_" + key], restrict="f_" + key)
    # (3) several receiving passers together (S1, S2, S5) with the live features
    joint("S1+S2+S5+live_recyd", "recyd", live["recyd"] + ["f_S1", "f_S2", "f_S5"], restrict="f_S2")
json.dump(out, open("research/nfl_results_style.json", "w"), indent=1, default=str)
print("done")
