"""D2: do calibration fixes learned on 2022-2025 (stand-in-line walk-forward file) help at REAL sportsbook lines,
and how much weight does the engine earn next to the market there?

Real-line samples (the same public files A1 used; see A1_real_lines_2026.py, A1_close_2026.py, A1_line_checks.py):
  close26  PropLine CC BY 4.0 sample, one preferred-book CLOSE per player-market, 2026 weeks 2-3 (rec, recyd)
  mid26    azcal/mbm-nfl Odds API snapshots, no-vig consensus at the modal line, 2026 wks 2,5,6,7,9,11 (rec, recyd)
  fd25     FanDuel main lines at kickoff-60, 2025 week 2 (rec, recyd, rushyd, passyd)
Engine: pickcheck/nfl/yards.py imported read-only, run as in validate() (fit on seasons before the predicted one;
per-play pools from seasons before it). 6,000 sims per player.

Variants of the engine's P(over the real line), all fit ONLY on data/nfl/yards_validation.pkl rows (house-harness
filter) from seasons before the sample (2022-2025 for 2026; 2022-2024 for fd25), per group (rec, recyd, rushyd_RB,
rushyd_QB, passyd):
  raw        share of sims above the line
  platt_si   Platt fit at the stand-in line (as production does for RB rushing) applied at the real line
  pit        PIT recalibration of the whole CDF (Kuleshov et al. 2018): P'(X <= L) = R(F(L))
  platt_l50  Platt fit at a median-type line (floor of the player's last-16-game median + 0.5), the closest
             stand-in for a book line, applied at the real line
Scores: Brier and log loss vs the market's no-vig price and a coin; paired bootstrap by game.
Blend / encompassing: logistic y ~ a*logit(market) + b*logit(engine) (b = the weight the engine earns), bootstrap by
game; log-odds blend weight fit leave-one-week-out.
Power: from the paired per-row loss differences and their within-game correlation, the number of player-markets
needed to detect a Brier difference of 0.002 / 0.005 / 0.010 (80% power, two-sided 5%).
Output: research/backtests/D_real_lines_recal.json
Run: python -I research/backtests/D_real_lines_recal.py   (from the repo root; ~5-15 min)
"""
import glob
import json
import pathlib
import re
import sys

import numpy as np
import pandas as pd
from scipy.optimize import minimize, minimize_scalar

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from pickcheck.nfl import yards as Y  # noqa: E402  (read-only use)

DATA = str(ROOT / "data" / "nfl")
CACHE = ROOT / "research" / "data_cache"
OUT = pathlib.Path(__file__).with_suffix(".json")
NSIM = 6000
TEAM = {"Arizona Cardinals": "ARI", "Atlanta Falcons": "ATL", "Baltimore Ravens": "BAL", "Buffalo Bills": "BUF",
        "Carolina Panthers": "CAR", "Chicago Bears": "CHI", "Cincinnati Bengals": "CIN", "Cleveland Browns": "CLE",
        "Dallas Cowboys": "DAL", "Denver Broncos": "DEN", "Detroit Lions": "DET", "Green Bay Packers": "GB",
        "Houston Texans": "HOU", "Indianapolis Colts": "IND", "Jacksonville Jaguars": "JAX", "Kansas City Chiefs": "KC",
        "Los Angeles Rams": "LA", "Los Angeles Chargers": "LAC", "Las Vegas Raiders": "LV", "Miami Dolphins": "MIA",
        "Minnesota Vikings": "MIN", "New England Patriots": "NE", "New Orleans Saints": "NO", "New York Giants": "NYG",
        "New York Jets": "NYJ", "Philadelphia Eagles": "PHI", "Pittsburgh Steelers": "PIT", "Seattle Seahawks": "SEA",
        "San Francisco 49ers": "SF", "Tampa Bay Buccaneers": "TB", "Tennessee Titans": "TEN",
        "Washington Commanders": "WAS"}
COL = {"recyd": "receiving_yards", "rec": "receptions", "rushyd": "rushing_yards", "passyd": "passing_yards"}


def norm(s):
    s = str(s).lower().replace(".", "").replace("'", "")
    s = re.sub(r"\b(jr|sr|ii|iii|iv|v)\b", "", s)
    return re.sub(r"[^a-z]", "", s)


def logit(p):
    p = np.clip(np.asarray(p, float), 1e-4, 1 - 1e-4)
    return np.log(p / (1 - p))


def sig(z):
    return 1 / (1 + np.exp(-z))


def brier(p, y):
    return float(np.mean((np.asarray(p, float) - np.asarray(y, float)) ** 2))


def logloss(p, y):
    p = np.clip(np.asarray(p, float), 1e-4, 1 - 1e-4)
    y = np.asarray(y, float)
    return float(-np.mean(y * np.log(p) + (1 - y) * np.log(1 - p)))


def platt(p, y):
    z = logit(p)
    y = np.asarray(y, float)

    def nll(t):
        q = np.clip(sig(t[0] * z + t[1]), 1e-9, 1 - 1e-9)
        return -np.mean(y * np.log(q) + (1 - y) * np.log(1 - q))
    return [float(v) for v in minimize(nll, [1.0, 0.0], method="BFGS").x]


GRID = np.linspace(0, 1, 201)


def pit_map(u):
    u = np.sort(np.asarray(u, float))
    r = np.searchsorted(u, GRID, side="right") / len(u)
    r[0], r[-1] = 0.0, 1.0
    return r


# ------------------------------------------------------------------ nflverse data and player logs
W, SN, g, pl = Y.load(2016, 2026, DATA)
pg = Y.player_games(W, SN)
tg = Y.team_games(pg, g)
hist = {pid: h[["season", "week"] + list(COL.values())].to_numpy()
        for pid, h in pg[pg.season >= 2021].sort_values(["season", "week"]).groupby("player_id")}


def past_median_line(pid, S, Wk, mk):
    h = hist.get(pid)
    if h is None:
        return np.nan
    m = ((h[:, 0] < S) | ((h[:, 0] == S) & (h[:, 1] < Wk))) & (h[:, 0] >= S - 1)
    v = h[m, 2 + list(COL).index(mk)].astype(float)[-16:]
    return float(np.floor(np.median(v)) + 0.5) if len(v) >= 6 else np.nan


# ------------------------------------------------------------------ calibration maps from the validation file
V = pd.DataFrame(pd.read_pickle(f"{DATA}/yards_validation.pkl"))
V = V[V.line.notna() & (V.actual != V.line)].copy()
V = V[((V.mk.isin(["recyd", "rec"])) & (V.mu_tgt >= 3)) |
      ((V.mk == "rushyd") & (((V.pos == "RB") & (V.mu_car >= 6)) | ((V.pos == "QB") & (V.mu_car >= 3)))) |
      (V.mk == "passyd")].copy()
V["grp"] = np.where(V.mk == "rushyd", "rushyd_" + V.pos.where(V.pos == "QB", "RB"), V.mk)
V["y"] = (V.actual > V.line).astype(float)
V["L50"] = [past_median_line(r.pid, r.season, r.week, r.mk) for r in V.itertuples()]


def p_over_from_q(q, L, mk, p_ge):
    if mk == "rec" and isinstance(p_ge, (list, np.ndarray)):
        k = int(np.floor(L)) + 1
        if k <= 0:
            return 1.0
        if 1 <= k <= 10:
            return float(p_ge[k - 1])
    return 1.0 - float(np.interp(L, q, Y.QS, left=0.0125, right=0.9875))


V["p_L50"] = [p_over_from_q(np.asarray(r.q), r.L50, r.mk, r.p_ge) if not np.isnan(r.L50) else np.nan
              for r in V.itertuples()]
V["y_L50"] = np.where(V.actual > V.L50, 1.0, np.where(V.actual < V.L50, 0.0, np.nan))


def maps(seasons):
    M = {}
    for grp, x in V[V.season.isin(seasons)].groupby("grp"):
        z = x[x.p_L50.notna() & x.y_L50.notna()]
        M[grp] = dict(platt_si=platt(x.p_over_line, x.y), pit=pit_map(x.pit), platt_l50=platt(z.p_L50, z.y_L50))
    return M


# ------------------------------------------------------------------ engine runner
def run_engine(S, weeks, want, seed):
    league = Y.league_priors(pg, tg, list(range(S - 4, S)))
    coef = Y.fit_volume(Y.volume_rows(pg, tg, list(range(S - 4, S)), league))
    K = Y.fit_dispersion(pg, tg, list(range(S - 3, S)), league, coef)
    D = Y.play_dists(DATA, range(2019, S), Y.pos_map(pl))
    rng = np.random.default_rng(seed)
    out = {}
    for wk in weeks:
        X, team = Y.features(pg[pg.season.between(S - 1, S)], tg, S, int(wk), league)
        gw = tg[(tg.season == S) & (tg.week == wk)][["team", "opponent_team", "spread", "total"]].drop_duplicates("team")
        P = Y.project(X, team, gw, coef, league)
        P = P[P.player_id.isin(want.get(int(wk), set()))]
        for r in P.to_dict("records"):
            sims = Y.simulate(r, D, K, rng, NSIM)
            for mk, sm in sims.items():
                out[(int(wk), r["player_id"], mk)] = (sm, r["position"])
    return out


def add_variants(df, SIMS, M, S):
    rows = []
    for r in df.itertuples():
        k = (int(r.week), r.player_id, r.mk)
        if k not in SIMS:
            continue
        sm, pos = SIMS[k]
        grp = ("rushyd_QB" if pos == "QB" else "rushyd_RB") if r.mk == "rushyd" else r.mk
        if grp not in M:
            continue
        L = float(r.line)
        if r.actual == L:
            continue
        p_raw = float((sm > L).mean())
        F = float((sm <= L).mean())
        mp = M[grp]
        rows.append(dict(sample=r.sample, game_id=r.game_id, week=int(r.week), player_id=r.player_id, mk=r.mk, grp=grp,
                         line=L, y=float(r.actual > L), m=float(r.p_mkt), raw=p_raw,
                         platt_si=float(sig(mp["platt_si"][0] * logit(p_raw) + mp["platt_si"][1])),
                         pit=float(1 - np.interp(F, GRID, mp["pit"])),
                         platt_l50=float(sig(mp["platt_l50"][0] * logit(p_raw) + mp["platt_l50"][1])),
                         med=float(np.median(sm)), mean=float(sm.mean())))
    return pd.DataFrame(rows)


# ------------------------------------------------------------------ sample 1: PropLine 2026 closes
d = json.loads((CACHE / "A1_propline_cc_sample" / "nfl-propline-graded-14d-compact.json").read_text())
C = pd.DataFrame(d["rows"]).rename(columns={"player_id": "src_player_id"})
C["mk"] = C.market.map({"player_reception_yds": "recyd", "player_receptions": "rec"})
C["home_ab"], C["away_ab"] = C.home_team.map(TEAM), C.away_team.map(TEAM)
C["kick"] = pd.to_datetime(C.commence_time, utc=True)
C["key"] = C.player.map(norm)
g26 = g[g.season == 2026][["game_id", "week", "gameday", "home_team", "away_team"]]
C = C.merge(g26, left_on=["home_ab", "away_ab"], right_on=["home_team", "away_team"], how="left", suffixes=("", "_g"))
C["dd"] = (pd.to_datetime(C.gameday).dt.tz_localize("UTC") - C.kick.dt.floor("D")).dt.days.abs()
C = C[C.dd <= 2]
act26 = pg[pg.season == 2026][["game_id", "player_id", "player_display_name", "receptions", "receiving_yards",
                               "rushing_yards", "passing_yards"]].copy()
act26["key"] = act26.player_display_name.map(norm)
C = C.merge(act26, on=["game_id", "key"], how="inner", suffixes=("_src", ""))
C["actual"] = np.where(C.mk == "rec", C.receptions, C.receiving_yards)
C["p_mkt"] = C.novig_p_over
C["sample"] = "close26"
C = C[["sample", "game_id", "week", "player_id", "mk", "line", "actual", "p_mkt"]]

# ------------------------------------------------------------------ sample 2: azcal mid-week 2026 consensus
fs = sorted(glob.glob(str(CACHE / "A1_gh_2026_props" / "azcal_props_2026_w*.csv")))
Q = pd.concat([pd.read_csv(f) for f in fs], ignore_index=True)
Q = Q[Q.market.isin(["player_reception_yds", "player_receptions"])].copy()
Q["snap"], Q["kick"] = pd.to_datetime(Q.snap_ts, utc=True), pd.to_datetime(Q.commence, utc=True)
Q = Q[Q.snap < Q.kick]
Q = Q[Q.snap == Q.groupby(["event_id", "book", "market", "player"]).snap.transform("max")]
Q["outcome"] = Q.outcome.str.lower()
pv = Q.pivot_table(index=["event_id", "home", "away", "kick", "book", "market", "player", "point"], columns="outcome",
                   values="price_dec", aggfunc="first").reset_index().dropna(subset=["over", "under"])
pv["p_nv"] = [(1 / o) / (1 / o + 1 / u) for o, u in zip(pv.over, pv.under)]
pv["dist"] = (pv.p_nv - 0.5).abs()
pv = pv.sort_values("dist").drop_duplicates(["event_id", "book", "market", "player"])
pv["mk"] = pv.market.map({"player_reception_yds": "recyd", "player_receptions": "rec"})


def modal(gr):
    cnt = gr.point.value_counts()
    top = cnt[cnt == cnt.max()].index.to_series()
    med = gr.point.median()
    L = float(top.iloc[(top - med).abs().argsort().iloc[0]])
    return pd.Series(dict(line=L, p_mkt=float(gr[gr.point == L].p_nv.mean()), n_books=int(len(gr))))


M2 = pv.groupby(["event_id", "home", "away", "kick", "mk", "player"]).apply(modal, include_groups=False).reset_index()
M2 = M2[M2.n_books >= 2]
M2["home_ab"], M2["away_ab"] = M2.home.map(TEAM), M2.away.map(TEAM)
M2 = M2.merge(g26, left_on=["home_ab", "away_ab"], right_on=["home_team", "away_team"], how="left")
M2["dd"] = (pd.to_datetime(M2.gameday).dt.tz_localize("UTC") - M2.kick.dt.floor("D")).dt.days.abs()
M2 = M2[M2.dd <= 2]
M2["key"] = M2.player.map(norm)
M2 = M2.merge(act26, on=["game_id", "key"], how="inner")
M2["actual"] = np.where(M2.mk == "rec", M2.receptions, M2.receiving_yards)
M2["sample"] = "mid26"
M2 = M2[["sample", "game_id", "week", "player_id", "mk", "line", "actual", "p_mkt"]]

# ------------------------------------------------------------------ sample 3: FanDuel 2025 week 2
qp = CACHE / "snapjudgment_fd_quotes_2025" / "quotes_2025_w02.ndjson"
F = pd.DataFrame([json.loads(l) for l in qp.read_text().splitlines() if l.strip()])
F["mk"] = F.market.map({"player_pass_yds": "passyd", "player_rush_yds": "rushyd", "player_reception_yds": "recyd",
                        "player_receptions": "rec"})
F["key"] = F.player.map(norm)
fp = F.pivot_table(index=["season", "week", "game_id", "key", "mk", "line"], columns="side", values="price",
                   aggfunc="first").reset_index().dropna(subset=["over", "under"])


def imp(a):
    a = float(a)
    return 100 / (a + 100) if a > 0 else -a / (-a + 100)


fp["p_mkt"] = [imp(o) / (imp(o) + imp(u)) for o, u in zip(fp.over, fp.under)]
act25 = pg[(pg.season == 2025) & (pg.week == 2)][["game_id", "player_id", "player_display_name", "receptions",
                                                   "receiving_yards", "rushing_yards", "passing_yards"]].copy()
act25["key"] = act25.player_display_name.map(norm)
fp = fp.merge(act25, on=["game_id", "key"], how="inner")
fp["actual"] = [getattr(r, COL[r.mk]) for r in fp.itertuples()]
fp["sample"] = "fd25"
fp = fp[["sample", "game_id", "week", "player_id", "mk", "line", "actual", "p_mkt"]]

# ------------------------------------------------------------------ engine + variants
A26 = pd.concat([C, M2], ignore_index=True)
want26 = {int(w): set(x.player_id) for w, x in A26.groupby("week")}
SIMS26 = run_engine(2026, sorted(want26), want26, seed=41)
E26 = add_variants(A26, SIMS26, maps([2022, 2023, 2024, 2025]), 2026)
SIMS25 = run_engine(2025, [2], {2: set(fp.player_id)}, seed=43)
E25 = add_variants(fp, SIMS25, maps([2022, 2023, 2024]), 2025)
E = pd.concat([E26, E25], ignore_index=True)
VARS = ["raw", "platt_si", "pit", "platt_l50"]


def boot(df, f, n=2000, seed=5):
    r = np.random.default_rng(seed)
    gids = df.game_id.unique()
    idx = {gid: np.nonzero(df.game_id.values == gid)[0] for gid in gids}
    vals = []
    for _ in range(n):
        s = r.choice(gids, len(gids))
        ii = np.concatenate([idx[x] for x in s])
        vals.append(f(df.iloc[ii]))
    return [round(float(np.percentile(vals, 2.5)), 4), round(float(np.percentile(vals, 97.5)), 4)]


def encompass(df, intercept=False):
    """y ~ sigmoid(a*logit(m) + b*logit(q) [+ c]); b = weight the engine earns beyond the market."""
    zm, zq, y = logit(df.m), logit(df.raw), df.y.values

    def nll(t):
        p = np.clip(sig(t[0] * zm + t[1] * zq + (t[2] if intercept else 0.0)), 1e-9, 1 - 1e-9)
        return -np.mean(y * np.log(p) + (1 - y) * np.log(1 - p))
    return minimize(nll, [1.0, 0.0, 0.0] if intercept else [1.0, 0.0], method="BFGS").x


res = {"n_rows": {k: int(v) for k, v in E.groupby(["sample"]).size().items()}, "by_sample": {}}
for smp, x in E.groupby("sample"):
    d = {"n": int(len(x)), "games": int(x.game_id.nunique()), "over_rate": round(float(x.y.mean()), 3),
         "brier_market": round(brier(x.m, x.y), 4), "logloss_market": round(logloss(x.m, x.y), 4)}
    for v in VARS:
        d[f"brier_{v}"] = round(brier(x[v], x.y), 4)
        d[f"logloss_{v}"] = round(logloss(x[v], x.y), 4)
        d[f"brier_{v}_minus_market_ci95"] = boot(x, lambda z, v=v: brier(z[v], z.y) - brier(z.m, z.y))
        if v != "raw":
            d[f"brier_{v}_minus_raw_ci95"] = boot(x, lambda z, v=v: brier(z[v], z.y) - brier(z.raw, z.y))
    d["by_market"] = {}
    for mk, xm in x.groupby("grp"):
        d["by_market"][mk] = dict(n=int(len(xm)), over_rate=round(float(xm.y.mean()), 3),
                                  brier_market=round(brier(xm.m, xm.y), 4),
                                  **{f"brier_{v}": round(brier(xm[v], xm.y), 4) for v in VARS},
                                  mean_raw=round(float(xm.raw.mean()), 3), mean_market=round(float(xm.m.mean()), 3),
                                  line_minus_engine_median=round(float((xm.line - xm.med).median()), 2))
    a, b = encompass(x)
    bb = boot(x, lambda z: encompass(z)[1], n=500)
    d["encompassing_logit"] = dict(a_market=round(float(a), 3), b_engine=round(float(b), 3), b_engine_ci95=bb)
    a2, b2, c2 = encompass(x, intercept=True)
    d["encompassing_logit_with_intercept"] = dict(a_market=round(float(a2), 3), b_engine=round(float(b2), 3),
                                                  intercept=round(float(c2), 3),
                                                  b_engine_ci95=boot(x, lambda z: encompass(z, True)[1], n=500))
    # by the engine's lean relative to the market (priorline found the model adds information on unders only)
    for side, xs in (("engine_below_market", x[x.raw < x.m]), ("engine_above_market", x[x.raw >= x.m])):
        if len(xs) >= 60:
            a3, b3 = encompass(xs)
            d[f"encompassing_{side}"] = dict(n=int(len(xs)), a_market=round(float(a3), 3), b_engine=round(float(b3), 3),
                                             b_engine_ci95=boot(xs, lambda z: encompass(z)[1], n=500),
                                             engine_side_hit=round(float(((xs.raw < xs.m) == (xs.y == 0)).mean()), 3))
    # fixed (not fitted) log-odds shrink toward the market: p = sigmoid((1-w) logit m + w logit q)
    d["fixed_w_logodds_blend_brier"] = {str(w): round(brier(sig((1 - w) * logit(x.m) + w * logit(x.raw)), x.y), 4)
                                        for w in (0.0, 0.1, 0.2, 0.3, 0.5, 1.0)}
    # power: paired loss differences engine(raw) - market, with within-game correlation
    dd = (x.raw - x.y) ** 2 - (x.m - x.y) ** 2
    sd = float(dd.std())
    gm_ = x.assign(dd=dd).groupby("game_id").dd
    m_bar = float(gm_.size().mean())
    var_g = float(gm_.mean().var())               # variance of game means
    # design effect from the variance of game means vs the iid value sd^2 / m_bar
    deff = max(1.0, var_g / (sd ** 2 / m_bar)) if sd > 0 else 1.0
    d["power"] = dict(sd_paired_diff=round(sd, 4), rows_per_game=round(m_bar, 1), design_effect=round(deff, 2),
                      **{f"rows_needed_delta_{dl}": int(np.ceil(((1.96 + 0.84) * sd / dl) ** 2 * deff))
                         for dl in (0.002, 0.005, 0.01)})
    res["by_sample"][smp] = d

# log-odds blend weight, leave-one-week-out within 2026 (close and mid-week separately)
for smp in ("close26", "mid26"):
    x = E[E["sample"] == smp]
    out = []
    for wk in sorted(x.week.unique()):
        tr, te = x[x.week != wk], x[x.week == wk]
        if len(tr) < 50 or len(te) < 20:
            continue
        f = lambda w: brier(sig((1 - w) * logit(tr.m) + w * logit(tr.raw)), tr.y)
        w = float(minimize_scalar(f, bounds=(0, 1), method="bounded").x)
        pb = sig((1 - w) * logit(te.m) + w * logit(te.raw))
        out.append(dict(test_week=int(wk), w=round(w, 3), n=int(len(te)), brier_blend=round(brier(pb, te.y), 4),
                        brier_market=round(brier(te.m, te.y), 4)))
    tot = pd.DataFrame(out)
    res["by_sample"][smp]["logodds_blend_leave_one_week_out"] = dict(
        folds=out, mean_w=round(float(tot.w.mean()), 3) if len(tot) else None,
        n_weighted_brier_blend=round(float((tot.brier_blend * tot.n).sum() / tot.n.sum()), 4) if len(tot) else None,
        n_weighted_brier_market=round(float((tot.brier_market * tot.n).sum() / tot.n.sum()), 4) if len(tot) else None)
OUT.write_text(json.dumps(res, indent=1))
rows_dir = CACHE / "D2_real_lines_rows"
rows_dir.mkdir(exist_ok=True)
E.to_csv(rows_dir / "rows.csv", index=False)   # derived rows (engine variants + market no-vig + outcome), for re-checks
print(json.dumps(res, indent=1))
