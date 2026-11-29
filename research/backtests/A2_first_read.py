"""A2 (data sources / Q3): FTN charting (free via nflverse, in season, 2022-2026) codes which read in the QB's progression each
throw went to (read_thrown). Is a receiver's share of his team's FIRST-READ targets a usable free 2026 volume signal on top of
the yardage engine (which already carries target share) and the live features (snap trend, vacated targets)?

Code caveat: the nflverse dictionary says "0" = first read, but in the data "0" is ~1% of targets and "1" is 53-58% in every
season 2022-2026 (nflverse/nflreadr issue #325 raises the same conflict). We treat "1" as the first read. Variant B adds
"DES" (designed throws with no progression: screens, many RPOs), like Fantasy Points' "1st read + designed" share.

Features (season to date, earlier weeks only, at least 2 games; shrunk with a = 0.03 share points):
  f_fr  = (first-read target share so far + a) / (target share so far + a)
  f_frd = same with first read + designed
Above 1: more of his targets come by design than his overall share says.
Harness: research/nfl_tests.py run() (b fit on 2022-23 -> scored on 2024-25 and the reverse; Brier at the stand-in line
x 10,000); ideas that pass alone are fit next to the live receiving features (f_snap, f_vac) for the drop-one test.
Run from the repo root: python research/backtests/A2_first_read.py -> research/backtests/A2_first_read.json"""
import json, runpy, sys
import numpy as np, pandas as pd
from scipy.optimize import minimize
sys.path.insert(0, ".")
ns = runpy.run_path("research/nfl_tests.py", run_name="features_only")
R, p_over, run = ns["R"], ns["p_over"], ns["run"]
DN = "data/nfl"
rows = []
for y in range(2022, 2026):
    f = pd.read_parquet(f"{DN}/ftn_charting_{y}.parquet", columns=["nflverse_game_id", "nflverse_play_id", "read_thrown"])
    p = pd.read_parquet(f"{DN}/pbp_{y}.parquet", columns=["game_id", "play_id", "season", "week", "season_type", "posteam",
                                                          "pass_attempt", "sack", "receiver_player_id"])
    p = p[(p.season_type == "REG") & (p.pass_attempt == 1) & (p.sack == 0) & p.receiver_player_id.notna()]
    m = p.merge(f, left_on=["game_id", "play_id"], right_on=["nflverse_game_id", "nflverse_play_id"], how="inner")
    m["rt"] = m.read_thrown.astype(str).str.strip()
    m["fr"] = (m.rt == "1").astype(float)
    m["frd"] = m.rt.isin(["1", "DES"]).astype(float)
    rows.append(m[["game_id", "season", "week", "posteam", "receiver_player_id", "fr", "frd"]])
M = pd.concat(rows)
pg = M.groupby(["season", "week", "posteam", "receiver_player_id"]).agg(tg=("fr", "size"), fr=("fr", "sum"), frd=("frd", "sum")).reset_index()
tm = M.groupby(["season", "week", "posteam"]).agg(T=("fr", "size"), FR=("fr", "sum"), FRD=("frd", "sum")).reset_index()
pg = pg.merge(tm, on=["season", "week", "posteam"])
# season-to-date sums before each week, per player-season (a player's row exists only in weeks he was targeted; team totals
# for weeks he played but was not targeted are missed, a small bias toward 1 for low-volume players only)
pg = pg.sort_values(["season", "week"]).reset_index(drop=True)
g = pg.groupby(["receiver_player_id", "season"])
for c in ("tg", "fr", "frd", "T", "FR", "FRD"):
    pg[c + "_pre"] = g[c].transform(lambda s: s.shift().expanding().sum())
pg["n_pre"] = g.cumcount()
A = 0.03
pg["f_fr"] = np.where(pg.n_pre >= 2, (pg.fr_pre / pg.FR_pre + A) / (pg.tg_pre / pg.T_pre + A), np.nan)
pg["f_frd"] = np.where(pg.n_pre >= 2, (pg.frd_pre / pg.FRD_pre + A) / (pg.tg_pre / pg.T_pre + A), np.nan)
F = pg[["receiver_player_id", "season", "week", "f_fr", "f_frd"]].rename(columns={"receiver_player_id": "pid"})
# a player-week with no target that week has no row: carry the latest earlier value forward within the season
R = R.merge(F, on=["pid", "season", "week"], how="left")
R = R.sort_values(["pid", "season", "week"])
R[["f_fr", "f_frd"]] = R.groupby(["pid", "season"])[["f_fr", "f_frd"]].ffill()
R = R.sort_index()
run.__globals__["R"] = R
out = {"code_check": {}, "alone": []}
out["code_check"]["share_of_targets_coded_1"] = round(float(M.fr.mean()), 3)
for name, col in (("FTN first-read target share vs target share", "f_fr"), ("FTN first-read + designed share vs target share", "f_frd")):
    r = run(name, ["recyd", "rec"], col); out["alone"] += r
    for z in r:
        print(f"{'PASS' if z['passes'] else 'fail'}  {z['idea'][:52]:52} {z['market']:7} gain {z['gain_a']:+6.2f} / {z['gain_b']:+6.2f}  b {z['b_a']:+.3f} / {z['b_b']:+.3f}  n={z['n']}", flush=True)
out["active_rows"] = {mk: int(R[(R.mk == mk) & R.f_fr.notna()].shape[0]) for mk in ("recyd", "rec")}
out["f_fr_spread"] = {k: round(float(v), 3) for k, v in R[R.mk == "recyd"].f_fr.describe(percentiles=[.1, .5, .9]).items() if k != "count"}
LIVE = {"recyd": ["f_snap", "f_vac"], "rec": ["f_snap", "f_vac"]}


def brier(x, cols, b):
    s = np.ones(len(x))
    for c, bb in zip(cols, b):
        v = x[c].values; s = s * np.where(np.isfinite(v) & (v > 0), v, 1.0) ** bb
    p = np.array([p_over(q, L, f) for q, L, f in zip(x.q, x.line.values, s)])
    return np.mean((p - (x.actual > x.line).values.astype(float)) ** 2)


def fit(x, cols):
    return minimize(lambda b: brier(x, cols, b), np.full(len(cols), 0.1), method="Nelder-Mead",
                    options=dict(maxiter=1500, xatol=1e-3, fatol=1e-9)).x


out["joint"] = {}
for z in out["alone"]:
    if not z["passes"]:
        continue
    mk = z["market"]; col = "f_frd" if "designed" in z["idea"] else "f_fr"; cols = LIVE[mk] + [col]
    x = R[R.mk == mk].copy(); rep = {}
    for tr_s, te_s in (((2022, 2023), (2024, 2025)), ((2024, 2025), (2022, 2023))):
        tr, te = x[x.season.isin(tr_s)], x[x.season.isin(te_s)]
        b = fit(tr, cols); full = brier(te, cols, b)
        base = brier(te, LIVE[mk], fit(tr, LIVE[mk]))
        rep[f"test{te_s[0]}-{te_s[1]}"] = dict(drop_one_gain=round(1e4 * (base - full), 2), coefs=dict(zip(cols, np.round(b, 3).tolist())))
    out["joint"][f"{mk}:{col}"] = rep
    print(mk, col, json.dumps(rep), flush=True)
json.dump(out, open("research/backtests/A2_first_read.json", "w"), indent=1, default=str)
print("saved research/backtests/A2_first_read.json")
