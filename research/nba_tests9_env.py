"""NBA batch 9: opponent/environment features for the player-prop rate model, tested out of sample.
Every feature is computed from games strictly BEFORE the game date (season-to-date, shrunk toward a league mean that is
also built only from earlier dates). Fit on one season, score the other, both directions; pass = gain >= +1.0 (x1e4/row)
in both directions with the same sign of strength. Passers of a stat then get a joint fit + drop-one (>= +0.5 each way)."""
import sys, json
import numpy as np, pandas as pd
from scipy.optimize import minimize
from scipy.special import gammaln
sys.path.insert(0, ".")
from pickcheck.nba import data as D, props as PR, insights as IN

K_TEAM = 5.0      # shrink (games) toward league
MIN_G = 5         # min earlier games for the team
K_PTS = 60.0      # shrink (field-goal points) for player play-type share

# ------------------------------------------------------------------ base rows (as nba_tests7)
seasons = list(range(2022, D.season_label()))
d = D.player_box(seasons)
F, _, _, _ = PR.build(d)
F = F.sort_values(["pid", "date"]).reset_index(drop=True)

# ------------------------------------------------------------------ pre-game team features
def pre_team(tg, num, den=None):
    """Return DataFrame(game_id, team, value) = pre-game shrunk team value for metric (sum num / sum den, or per game)."""
    t = tg.sort_values(["date", "game_id"]).copy()
    t["_n"] = t[num].astype(float); t["_d"] = t[den].astype(float) if den else 1.0
    t["_g"] = 1.0
    # league cumulative strictly before each date
    daily = t.groupby("date")[["_n", "_d", "_g"]].sum().cumsum().shift(1)
    t = t.join(daily.add_prefix("L"), on="date")
    # team cumulative strictly before the game (a team plays once per date, so shift within team)
    for c in ("_n", "_d", "_g"):
        t["T" + c] = t.groupby("team")[c].cumsum() - t[c]
    lg = t["L_n"] / t["L_d"]                       # league per-den rate (or per game)
    perg = t["L_d"] / t["L_g"]                     # league den per game
    K = K_TEAM * perg
    val = (t["T_n"] + K * lg) / (t["T_d"] + K)
    ok = (t["T_g"] >= MIN_G) & lg.notna() & (lg > 0)
    t["val"] = np.where(ok, val, np.nan); t["lg"] = lg
    t["lr"] = np.log(t["val"] / t["lg"])
    return t[["game_id", "team", "lr"]]

TEAM_FEATS = {  # name: (num col, den col, applied-to-opponent semantics)
    "own_miss": ("own_miss", None), "own_miss3": ("own_miss3", None),
    "ast_allowed": ("o_assists", None), "fg_allowed": ("o_field_goals_made", "o_field_goals_attempted"),
    "tr_allowed": ("tr_pts", None), "sp_allowed": ("sp_fgm", None),
    "fg3a_allowed": ("o_three_point_field_goals_attempted", None),
}
TM = {}
for s in (2025, 2026):
    tg = IN.team_games(s)
    tg = tg[tg.season_type.isin([2, 3])] if "season_type" in tg else tg
    for nm, (n, dn) in TEAM_FEATS.items():
        TM.setdefault(nm, []).append(pre_team(tg, n, dn))
for nm in TM:
    TM[nm] = pd.concat(TM[nm]).rename(columns={"team": "opp", "lr": "tm_" + nm})
    F = F.merge(TM[nm], on=["game_id", "opp"], how="left")

# ------------------------------------------------------------------ player pre-game play-type shares from pbp
pl = []
lgs = []
for s in (2025, 2026):
    fg, _ = IN.pbp(s)
    x = fg.assign(athlete_id=pd.to_numeric(fg.shooter_player_id, errors="coerce"),
                  tr=np.where(fg.is_transition, fg.pts, 0), sp=np.where(fg.spotup, fg.pts, 0))
    a = x.groupby(["athlete_id", "game_id"]).agg(fgpts=("pts", "sum"), trp=("tr", "sum"), spp=("sp", "sum")).reset_index()
    pl.append(a)
PL = pd.concat(pl); PL["game_id"] = PL.game_id.astype(F.game_id.dtype) if F.game_id.dtype != object else PL.game_id.astype(str)
F["athlete_id"] = pd.to_numeric(F.athlete_id, errors="coerce")
F = F.merge(PL, on=["athlete_id", "game_id"], how="left")
F[["fgpts", "trp", "spp"]] = F[["fgpts", "trp", "spp"]].fillna(0.0)
F = F.sort_values(["pid", "date"]).reset_index(drop=True)
# league share strictly before date (by season)
for c, nm in (("trp", "tr"), ("spp", "sp")):
    dd = F[F.season.isin([2025, 2026])].groupby(["season", "date"])[["fgpts", c]].sum()
    dd = dd.groupby(level=0).cumsum().groupby(level=0).shift(1)
    dd.columns = ["L_fg", "L_" + nm]
    F = F.merge(dd.reset_index(), on=["season", "date"], how="left") if False else F.join(dd, on=["season", "date"])
    F["lg_" + nm] = F["L_" + nm] / F["L_fg"]; F = F.drop(columns=["L_fg", "L_" + nm])
    g = F.groupby(["pid", "season"])
    cs = g[c].cumsum() - F[c]; cf = g["fgpts"].cumsum() - F["fgpts"]; ng = g.cumcount()
    sh = (cs + K_PTS * F["lg_" + nm]) / (cf + K_PTS)
    F["sh_" + nm] = np.where((ng >= 3) & F["lg_" + nm].notna(), sh, np.nan)
F["pos_gf"] = (F.pos != "C").astype(float)
F["R1"] = F.tm_own_miss
F["R2"] = F.tm_own_miss3 * F.pos_gf
F["R2c"] = F.tm_own_miss3 * (1 - F.pos_gf)
F["A1"] = F.tm_ast_allowed
F["A2"] = F.tm_fg_allowed
F["P1"] = F.sh_tr * F.tm_tr_allowed
F["P2"] = F.sh_sp * F.tm_sp_allowed
F["T1"] = F.tm_fg3a_allowed
for _k in ("ast","reb","pts","fg3"): F["X_"+_k] = np.log(F["f_"+_k])   # diagnostic: extra weight on the EXISTING opponent factor

# ------------------------------------------------------------------ model
def nb(y, m, r): return gammaln(y + r) - gammaln(r) - gammaln(y + 1) + r * np.log(r / (r + m)) + y * np.log(m / (r + m))
G = {}
for s in (2025, 2026):
    gg = PR.rates(F.copy(), PR.priors(F, [s - 2, s - 1]))
    G[s] = gg[(gg.season == s) & (gg.n_prev >= 5) & (gg.min_proj >= 15) & (gg["min"] >= 10)]

def mat(x, cols): return np.column_stack([x[c].fillna(0).values for c in cols]) if cols else np.zeros((len(x), 0))
def mean_ll(x, stat, cols, v):
    X = mat(x, cols); base = x["rate_" + stat].values * x["min"].values * x["f_" + stat].values
    m = np.clip(base * np.exp(X @ v[:-1]), 1e-3, None)
    return np.mean(nb(x[stat].values, m, np.exp(v[-1])))
def fit(x, stat, cols):
    v0 = np.zeros(len(cols) + 1); v0[-1] = 1.0
    return minimize(lambda v: -mean_ll(x, stat, cols, v), v0, method="L-BFGS-B").x
def oos(stat, cols, ref=()):
    """gains of cols vs ref cols, both directions; returns (gains, strengths)"""
    gains, bs = [], []
    for a, b in ((2025, 2026), (2026, 2025)):
        v1 = fit(G[a], stat, list(cols)); v0 = fit(G[a], stat, list(ref))
        gains.append(round(1e4 * (mean_ll(G[b], stat, list(cols), v1) - mean_ll(G[b], stat, list(ref), v0)), 2))
        bs.append([round(float(t), 4) for t in v1[:-1]])
    return gains, bs

TESTS = [("R1 opp own missed FG", "reb", "R1"), ("R2 opp own missed 3s (G/F)", "reb", "R2"), ("R2c opp own missed 3s (C)", "reb", "R2c"),
         ("A1 opp assists allowed", "ast", "A1"), ("A2 opp FG% allowed", "ast", "A2"),
         ("P1 transition share x opp transition pts allowed", "pts", "P1"), ("P2 spot-up share x opp spot-up made allowed", "pts", "P2"),
         ("T1 opp 3PA allowed", "fg3", "T1"),
         ("diag: extra power on existing f_ast", "ast", "X_ast"), ("diag: extra power on existing f_pts", "pts", "X_pts"), ("diag: extra power on existing f_reb", "reb", "X_reb"), ("diag: extra power on existing f_fg3", "fg3", "X_fg3")]
res = {"rows": {s: int(len(G[s])) for s in G}, "tests": [], "joint": {}}
passers = {}
print(f"rows: { {s: len(G[s]) for s in G} }; coverage of features (non-null share): "
      + ", ".join(f"{c}={G[2025][c].notna().mean():.2f}/{G[2026][c].notna().mean():.2f}" for c in ("R1", "A1", "P1", "P2", "T1")))
for name, stat, col in TESTS:
    gains, bs = oos(stat, [col])
    ok = min(gains) >= 1.0 and np.sign(bs[0][0]) == np.sign(bs[1][0])
    print(f"{'PASS' if ok else 'fail'}  {name:50} {stat:4} gains {gains} strength {[b[0] for b in bs]}")
    res["tests"].append(dict(feature=name, col=col, stat=stat, gain_25to26=gains[0], gain_26to25=gains[1], b_fit25=bs[0][0], b_fit26=bs[1][0], passed=bool(ok)))
    if ok and not name.startswith('diag'): passers.setdefault(stat, []).append(col)
for stat, cols in passers.items():
    if len(cols) < 2:
        print(f"joint {stat}: single passer {cols}, joint = individual result"); res["joint"][stat] = dict(passers=cols, note="single passer"); continue
    gains, bs = oos(stat, cols)
    drops = {}
    for c in cols:
        rest = [x for x in cols if x != c]
        g2, _ = oos(stat, cols, ref=rest); drops[c] = g2
    print(f"joint {stat} {cols}: gains vs none {gains}, strengths {bs}; drop-one (gain of each next to others) {drops}")
    res["joint"][stat] = dict(passers=cols, gains=gains, strengths=bs, drop_one=drops)
json.dump(res, open("research/nba_results_env.json", "w"), indent=1)
print("saved research/nba_results_env.json")
