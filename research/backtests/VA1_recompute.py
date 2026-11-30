"""VA1 (verifier): independent recomputation of the A1 real-line headline numbers.

Independent of the A1 scripts in four ways:
  1. Engine draws come from the production function pickcheck.nfl.yards.validate() itself (seasons=(2026,), weeks
     3-18, its own seed), with yards.simulate wrapped only to keep the draws. Week 2 (outside validate's week range)
     uses a copy of validate's loop body (same priors, same actuals merge on player_id AND team, same QB rule).
     Per-play pools: 2019-2025 for 2026, 2019-2024 for 2025 week 2 (no look-ahead).
  2. Own line parsing and own player matching: accents stripped, a trailing "(TEAM)" removed (PropLine's Bovada rows),
     suffixes dropped, then exact name within the game's two teams; fallback first initial + last name if unique.
  3. Own de-vig from the posted prices (multiplicative; power method as a sensitivity check), own consensus (median
     no-vig across books at the modal line, plus the A1 mean variant).
  4. Own bootstrap (by game, 10,000 resamples, different seed) and a cluster-robust normal CI.
Production code is imported read-only; nothing under pickcheck/, app/, logs/ is written.
Output: research/backtests/VA1_recompute.json
"""
import glob
import json
import pathlib
import re
import sys
import unicodedata

import numpy as np
import pandas as pd

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from pickcheck.nfl import yards as Y  # noqa: E402  (read-only use)

DATA = str(ROOT / "data" / "nfl")
CACHE = ROOT / "research" / "data_cache"
OUT = pathlib.Path(__file__).with_suffix(".json")
NSIM = 6000
TEAMS = {"Arizona Cardinals": "ARI", "Atlanta Falcons": "ATL", "Baltimore Ravens": "BAL", "Buffalo Bills": "BUF",
         "Carolina Panthers": "CAR", "Chicago Bears": "CHI", "Cincinnati Bengals": "CIN", "Cleveland Browns": "CLE",
         "Dallas Cowboys": "DAL", "Denver Broncos": "DEN", "Detroit Lions": "DET", "Green Bay Packers": "GB",
         "Houston Texans": "HOU", "Indianapolis Colts": "IND", "Jacksonville Jaguars": "JAX",
         "Kansas City Chiefs": "KC", "Los Angeles Rams": "LA", "Los Angeles Chargers": "LAC",
         "Las Vegas Raiders": "LV", "Miami Dolphins": "MIA", "Minnesota Vikings": "MIN",
         "New England Patriots": "NE", "New Orleans Saints": "NO", "New York Giants": "NYG", "New York Jets": "NYJ",
         "Philadelphia Eagles": "PHI", "Pittsburgh Steelers": "PIT", "Seattle Seahawks": "SEA",
         "San Francisco 49ers": "SF", "Tampa Bay Buccaneers": "TB", "Tennessee Titans": "TEN",
         "Washington Commanders": "WAS"}
MKT = {"player_reception_yds": "recyd", "player_receptions": "rec", "player_rush_yds": "rushyd",
       "player_pass_yds": "passyd"}
STAT = {"rec": "receptions", "recyd": "receiving_yards", "rushyd": "rushing_yards", "passyd": "passing_yards"}


# ------------------------------------------------------------------ helpers
def clean(name):
    s = unicodedata.normalize("NFKD", str(name)).encode("ascii", "ignore").decode()
    s = re.sub(r"\s*\([A-Z]{2,3}\)\s*$", "", s)          # PropLine/Bovada "Name (PHI)"
    s = s.lower().replace(".", " ").replace("'", "").replace("-", " ")
    toks = [t for t in s.split() if t not in {"jr", "sr", "ii", "iii", "iv", "v"}]
    return toks


def key_full(name):
    return "".join(re.sub(r"[^a-z]", "", t) for t in clean(name))


def key_init(name):
    t = [re.sub(r"[^a-z]", "", x) for x in clean(name)]
    t = [x for x in t if x]
    return (t[0][0] + "_" + t[-1]) if len(t) >= 2 else None


def amer_to_p(a):
    a = float(a)
    return 100.0 / (a + 100.0) if a > 0 else -a / (-a + 100.0)


def devig_mult(po, pu):
    return po / (po + pu)


def devig_power(po, pu):
    lo, hi = 0.5, 2.0                     # find k with po^k + pu^k = 1
    for _ in range(60):
        k = (lo + hi) / 2
        if po ** k + pu ** k > 1:
            lo = k
        else:
            hi = k
    return po ** k


def brier(p, y):
    p, y = np.asarray(p, float), np.asarray(y, float)
    return float(np.mean((p - y) ** 2))


def ci_diff(pa, pb, y, cl, reps=10000, seed=20261130):
    """Brier(a) - Brier(b): game-cluster bootstrap percentile CI and cluster-robust normal CI."""
    d = (np.asarray(pa, float) - y) ** 2 - (np.asarray(pb, float) - y) ** 2
    df = pd.DataFrame(dict(d=d, c=cl))
    gs = df.groupby("c").d.agg(["sum", "size"])
    s, n = gs["sum"].values, gs["size"].values
    r = np.random.default_rng(seed)
    idx = r.integers(0, len(s), size=(reps, len(s)))
    boot = s[idx].sum(1) / n[idx].sum(1)
    mean = d.mean()
    # cluster-robust SE of a ratio estimator (sum d / sum n)
    G = len(s)
    u = s - mean * n
    se = np.sqrt(G / (G - 1) * np.sum(u ** 2)) / n.sum()
    return {"diff": round(float(mean), 4), "boot95": [round(float(np.percentile(boot, 2.5)), 4),
                                                       round(float(np.percentile(boot, 97.5)), 4)],
            "cluster_normal95": [round(float(mean - 1.96 * se), 4), round(float(mean + 1.96 * se), 4)],
            "games": int(G), "share_boot_gt0": round(float((boot > 0).mean()), 3)}


def wilson(k, n, z=1.96):
    if n == 0:
        return [None, None]
    p = k / n
    c = (p + z * z / (2 * n)) / (1 + z * z / n)
    h = z * np.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / (1 + z * z / n)
    return [round(c - h, 3), round(c + h, 3)]


# ------------------------------------------------------------------ data
W, SN, g, pl = Y.load(2016, 2026, DATA)
pg = Y.player_games(W, SN)
tg = Y.team_games(pg, g)
posm = Y.pos_map(pl)

# ------------------------------------------------------------------ engine draws via production validate()
CAP = []
_orig_sim = Y.simulate


def _cap_sim(row, D, K, rng, n=4000, counts=False):
    out = _orig_sim(row, D, K, rng, n, counts)
    CAP.append((row["player_id"], row["team"], {k: v for k, v in out.items()}))
    return out


def run_validate_2026():
    D = Y.play_dists(DATA, range(2019, 2026), posm)
    Y.simulate = _cap_sim
    try:
        res = Y.validate(pg, tg, g, D, seasons=(2026,), nsim=NSIM, seed=7)
    finally:
        Y.simulate = _orig_sim
    # rows are appended in simulate-call order, one row per market returned
    sims, i = {}, 0
    for pid, team, out in CAP:
        for mk in out:
            r = res[i]
            assert r["pid"] == pid and r["mk"] == mk, (r["pid"], pid, r["mk"], mk)
            if mk in ("rec", "recyd"):   # the 2026 line samples are receiving markets only (memory)
                sims[(2026, int(r["week"]), pid, mk)] = dict(s=out[mk].astype(np.float32), standin=r["line"],
                                                             team=team, p_standin=r["p_over_line"])
            i += 1
    CAP.clear()
    assert i == len(res)
    return sims, D


def run_week(S, Wk, D, seed):
    """validate()'s loop body for one week (used for weeks validate() does not cover)."""
    rng = np.random.default_rng(seed)
    league = Y.league_priors(pg, tg, list(range(S - 4, S)))
    coef = Y.fit_volume(Y.volume_rows(pg, tg, list(range(S - 4, S)), league))
    K = Y.fit_dispersion(pg, tg, list(range(S - 3, S)), league, coef)
    X, team = Y.features(pg[pg.season.between(S - 1, S)], tg, S, Wk, league)
    gw = tg[(tg.season == S) & (tg.week == Wk)][["team", "opponent_team", "spread", "total"]].drop_duplicates("team")
    P = Y.project(X, team, gw, coef, league)
    act = pg[(pg.season == S) & (pg.week == Wk)][["player_id", "team", "targets", "receptions", "receiving_yards",
                                                   "carries", "rushing_yards", "attempts", "passing_yards"]]
    P = P.merge(act, on=["player_id", "team"], how="inner", suffixes=("", "_act"))
    qbs = Y.starters(pg, S, Wk)
    NL = Y.naive_lines(pg, S, Wk)
    out = {}
    for r in P.to_dict("records"):
        if r["position"] == "QB" and r["player_id"] not in qbs:
            continue
        sm = Y.simulate(r, D, K, rng, NSIM)
        for mk, s in sm.items():
            if S == 2026 and mk not in ("rec", "recyd"):
                continue
            L = NL[mk].get(r["player_id"])
            out[(S, Wk, r["player_id"], mk)] = dict(s=s, standin=L, team=r["team"],
                                                     p_standin=(float((s > L).mean()) if L is not None and not np.isnan(L) else None))
    return out


SIMS, D26 = run_validate_2026()
SIMS.update(run_week(2026, 2, D26, seed=11))
D25 = Y.play_dists(DATA, range(2019, 2025), posm)
SIMS.update(run_week(2025, 2, D25, seed=13))
del D26, D25

# ------------------------------------------------------------------ player matcher (game -> both teams' player rows)
roster = pg[pg.season >= 2025][["season", "week", "game_id", "team", "player_id", "player_display_name"] +
                               list(STAT.values())].copy()
roster["kf"] = roster.player_display_name.map(key_full)
roster["ki"] = roster.player_display_name.map(key_init)
by_game = {k: v for k, v in roster.groupby("game_id")}


def match(game_id, name):
    r = by_game.get(game_id)
    if r is None:
        return None, "no_game"
    kf = key_full(name)
    m = r[r.kf == kf]
    if len(m) == 1:
        return m.iloc[0], "exact"
    if len(m) > 1:
        return None, "ambiguous"
    ki = key_init(name)
    m = r[r.ki == ki]
    if len(m) == 1:
        return m.iloc[0], "initial_last"
    return None, "no_player"


games = g[["season", "game_id", "week", "gameday", "home_team", "away_team"]].copy()
games["gd"] = pd.to_datetime(games.gameday)


def find_game(season, home, away, kick):
    m = games[(games.season == season) & (games.home_team == home) & (games.away_team == away)]
    if m.empty:   # neutral-site listings can flip home/away
        m = games[(games.season == season) & (games.home_team == away) & (games.away_team == home)]
    if m.empty:
        return None, None
    dd = (m.gd - kick.tz_localize(None).normalize()).abs().dt.days
    m = m[dd <= 2]
    if len(m) != 1:
        return None, None
    return m.iloc[0].game_id, int(m.iloc[0].week)


def attach(df, season):
    """df has: home_ab, away_ab, kick, player, mk.  Adds game_id, week, player_id, actual, how, team."""
    gid, wk, pid, act, how, team = [], [], [], [], [], []
    cache = {}
    for h, a, k, p, mk in zip(df.home_ab, df.away_ab, df.kick, df.player, df.mk):
        ck = (h, a, k.date())
        if ck not in cache:
            cache[ck] = find_game(season, h, a, k)
        G, Wk = cache[ck]
        gid.append(G); wk.append(Wk)
        if G is None:
            pid.append(None); act.append(np.nan); how.append("no_game"); team.append(None); continue
        r, hw = match(G, p)
        how.append(hw)
        if r is None:
            pid.append(None); act.append(np.nan); team.append(None)
        else:
            pid.append(r.player_id); act.append(float(r[STAT[mk]])); team.append(r.team)
    df = df.copy()
    df["game_id"], df["week"], df["player_id"], df["actual"], df["how"], df["team"] = gid, wk, pid, act, how, team
    return df


def eng(df, season, line_col):
    p, ps, so, ok = [], [], [], []
    for wk, pid, mk, L in zip(df.week, df.player_id, df.mk, df[line_col]):
        e = SIMS.get((season, wk, pid, mk)) if pid is not None and wk is not None and not pd.isna(wk) else None
        if e is None:
            p.append(np.nan); ps.append(np.nan); so.append(np.nan); ok.append(False); continue
        p.append(float((e["s"] > L).mean())); ps.append(e["p_standin"] if e["p_standin"] is not None else np.nan)
        so.append(e["standin"] if e["standin"] is not None else np.nan); ok.append(True)
    df = df.copy()
    df["p_eng"], df["p_eng_standin"], df["standin"], df["has_eng"] = p, ps, so, ok
    return df


def score(df, pm_col, line_col, label):
    m = df[df.has_eng & df.actual.notna() & (df.actual != df[line_col])].copy()
    m["over"] = (m.actual > m[line_col]).astype(float)
    out = {"n": int(len(m)), "games": int(m.game_id.nunique()),
           "over_rate": round(float(m.over.mean()), 3),
           "brier_engine": round(brier(m.p_eng, m.over), 4), "brier_market": round(brier(m[pm_col], m.over), 4),
           "brier_coin": 0.25,
           "engine_minus_market": ci_diff(m.p_eng, m[pm_col], m.over.values, m.game_id.values),
           "engine_minus_coin": ci_diff(m.p_eng, np.full(len(m), 0.5), m.over.values, m.game_id.values)}
    y = m[m.p_eng >= 0.6]
    out["engine_ge60"] = {"n": int(len(y)), "hit": round(float(y.over.mean()), 3) if len(y) else None,
                          "mean_p_engine": round(float(y.p_eng.mean()), 3) if len(y) else None,
                          "mean_p_market": round(float(y[pm_col].mean()), 3) if len(y) else None,
                          "wilson95": wilson(int(y.over.sum()), len(y))}
    u = m[m.p_eng <= 0.4]
    out["engine_le40"] = {"n": int(len(u)), "under_hit": round(float(1 - u.over.mean()), 3) if len(u) else None,
                          "mean_p_under_engine": round(float(1 - u.p_eng.mean()), 3) if len(u) else None}
    # same rows at the stand-in: engine, coin, and an out-of-sample base-rate constant (2022-2025 walk-forward file)
    s = m[m.standin.notna() & (m.actual != m.standin)].copy()
    s["over_s"] = (s.actual > s.standin).astype(float)
    base = s.mk.map(BASE_RATE)
    out["standin_same_rows"] = {"n": int(len(s)), "over_rate_at_standin": round(float(s.over_s.mean()), 3),
                                "brier_engine_at_standin": round(brier(s.p_eng_standin, s.over_s), 4),
                                "brier_base_rate_const_2022_25": round(brier(base, s.over_s), 4),
                                "brier_engine_at_book_line_same_rows": round(brier(s.p_eng, s.over), 4)}
    st = out["standin_same_rows"]
    gain = 0.25 - st["brier_engine_at_standin"]
    st["share_of_standin_gain_from_base_rate"] = round((0.25 - st["brier_base_rate_const_2022_25"]) / gain, 2) if gain > 0 else None
    return out, m


# out-of-sample base rate at the stand-in, from the 2022-2025 walk-forward file
V = pd.DataFrame(pd.read_pickle(ROOT / "data" / "nfl" / "yards_validation.pkl"))[["mk", "actual", "line"]]
V = V[V.line.notna() & (V.actual != V.line)]
BASE_RATE = (V.actual > V.line).groupby(V.mk).mean().to_dict()
del V

RES = {"engine_rows_2026_validate": sum(1 for k in SIMS if k[0] == 2026), "base_rate_at_standin_2022_25":
       {k: round(float(v), 3) for k, v in BASE_RATE.items()}}

# ================================================================== (A) PropLine closes, 2026 weeks 2-3
d = json.loads((CACHE / "A1_propline_cc_sample" / "nfl-propline-graded-14d-compact.json").read_text())
C = pd.DataFrame(d["rows"])
C["mk"] = C.market.map(MKT)
C["home_ab"], C["away_ab"] = C.home_team.map(TEAMS), C.away_team.map(TEAMS)
C["kick"] = pd.to_datetime(C.commence_time, utc=True)
C["po"], C["pu"] = C.over_price.map(amer_to_p), C.under_price.map(amer_to_p)
C["p_mult"] = devig_mult(C.po, C.pu)
C["p_pow"] = [devig_power(a, b) for a, b in zip(C.po, C.pu)]
C["devig_absdiff_vs_file"] = (C.p_mult - C.novig_p_over).abs()
C["suffix_team"] = C.player.str.extract(r"\(([A-Z]{2,3})\)\s*$")[0]
C = attach(C, 2026)
C = eng(C, 2026, "line")
RES["close_join"] = {
    "rows_in_file": int(len(C)),
    "match_how": C.how.value_counts().to_dict(),
    "match_how_bovada": C[C.book == "bovada"].how.value_counts().to_dict(),
    "suffix_team_agrees_with_nflverse": round(float((C.suffix_team == C.team)[C.suffix_team.notna() & C.team.notna()].mean()), 3),
    "rows_with_engine": int(C.has_eng.sum()),
    "max_abs_devig_vs_file": round(float(C.devig_absdiff_vs_file.max()), 4),
    "median_hold": round(float((C.po + C.pu - 1).median()), 4),
}
# PropLine's own 'actual' vs nflverse (the A1 script reported 0.899 agreement); attach() replaced C.actual
file_actual = pd.DataFrame(d["rows"])["actual"]
agree = (C.actual == file_actual.values)
RES["close_join"]["file_actual_equals_nflverse_share"] = round(float(agree[C.player_id.notna() & file_actual.notna().values].mean()), 3)
dis = C[C.player_id.notna() & file_actual.notna().values & ~agree.values].copy()
dis["file_actual"] = file_actual.values[dis.index]
RES["close_join"]["disagree_examples"] = dis[["player", "mk", "actual", "file_actual", "book"]].head(8).to_dict("records")
RES["close_join"]["disagree_abs_median"] = round(float((dis.actual - dis.file_actual).abs().median()), 2) if len(dis) else None

C_nobov = C[C.book != "bovada"]
RES["close_A1_rows_no_bovada"], _ = score(C_nobov, "p_mult", "line", "no_bovada")
RES["close_all_books"], mC = score(C, "p_mult", "line", "all")
RES["close_all_books_power_devig"] = {"brier_market_power": round(brier(mC.p_pow, mC.over), 4),
                                      "brier_market_mult": round(brier(mC.p_mult, mC.over), 4)}
RES["close_bovada_only"], _ = score(C[C.book == "bovada"], "p_mult", "line", "bovada")
RES["close_all_books_week3_only"], _ = score(C[C.week == 3], "p_mult", "line", "wk3")
RES["close_all_books_by_market"] = {mk: score(C[C.mk == mk], "p_mult", "line", mk)[0] for mk in ("rec", "recyd")}

# ================================================================== (B) azcal mid-week snapshots, 2026
fs = sorted(glob.glob(str(CACHE / "A1_gh_2026_props" / "azcal_props_2026_w*.csv")))
Q = pd.concat([pd.read_csv(f) for f in fs], ignore_index=True)
Q = Q[Q.market.isin(["player_reception_yds", "player_receptions"])].copy()
Q["snap"], Q["kick"] = pd.to_datetime(Q.snap_ts, utc=True), pd.to_datetime(Q.commence, utc=True)
Q = Q[Q.snap < Q.kick]
Q = Q[Q.snap == Q.groupby(["event_id", "book", "market", "player"]).snap.transform("max")]
Q["side"] = Q.outcome.str.lower()
pv = Q.pivot_table(index=["event_id", "home", "away", "kick", "snap", "book", "market", "player", "point"],
                   columns="side", values="price_dec", aggfunc="first").reset_index().dropna(subset=["over", "under"])
pv["po"], pv["pu"] = 1 / pv.over, 1 / pv.under
pv["pn"] = devig_mult(pv.po, pv.pu)
pv["d50"] = (pv.pn - 0.5).abs()
pv = pv.sort_values("d50").drop_duplicates(["event_id", "book", "market", "player"])   # main line per book
rows = []
for (ev, mkt, pname), gr in pv.groupby(["event_id", "market", "player"]):
    vc = gr.point.value_counts()
    tops = vc[vc == vc.max()].index.values
    med = gr.point.median()
    modal = float(tops[np.argmin(np.abs(tops - med))])
    at = gr[gr.point == modal]
    rows.append(dict(event_id=ev, market=mkt, player=pname, home=gr.home.iloc[0], away=gr.away.iloc[0],
                     kick=gr.kick.iloc[0], hours_before=float((gr.kick.iloc[0] - gr.snap.max()).total_seconds() / 3600),
                     modal=modal, n_books=len(gr), n_at=len(at), p_med=float(at.pn.median()), p_mean=float(at.pn.mean())))
M = pd.DataFrame(rows)
M["mk"] = M.market.map(MKT)
M["home_ab"], M["away_ab"] = M.home.map(TEAMS), M.away.map(TEAMS)
M = attach(M, 2026)
M = eng(M, 2026, "modal")
RES["midweek_join"] = {"player_markets": int(len(M)), "match_how": M.how.value_counts().to_dict(),
                       "with_engine": int(M.has_eng.sum()), "weeks": sorted(int(w) for w in M.week.dropna().unique()),
                       "hours_before_median": round(float(M.hours_before.median()), 1)}
RES["midweek_all"], mM = score(M, "p_mean", "modal", "mid")
RES["midweek_all_median_consensus"] = {"brier_market_median_novig": round(brier(mM.p_med, mM.over), 4),
                                       "brier_market_mean_novig": round(brier(mM.p_mean, mM.over), 4)}
RES["midweek_weeks3plus"], _ = score(M[M.week >= 3], "p_mean", "modal", "mid3")
RES["midweek_by_market"] = {mk: score(M[M.mk == mk], "p_mean", "modal", mk)[0] for mk in ("rec", "recyd")}
big = mM[(mM.p_eng - mM.p_mean).abs() >= 0.10]
RES["midweek_disagree_10pts"] = {"n": int(len(big)),
                                 "engine_side_won": round(float(((big.p_eng > big.p_mean) == (big.over == 1)).mean()), 3),
                                 "brier_engine": round(brier(big.p_eng, big.over), 4),
                                 "brier_market": round(brier(big.p_mean, big.over), 4)}

# ================================================================== (C) FanDuel 2025 week 2, kickoff-60
F = pd.DataFrame([json.loads(l) for l in (CACHE / "snapjudgment_fd_quotes_2025" / "quotes_2025_w02.ndjson").read_text().splitlines() if l.strip()])
F["mk"] = F.market.map(MKT)
fp = F.pivot_table(index=["game_id", "home", "away", "kickoff_utc", "snapshot_ts", "player", "mk", "line"],
                   columns="side", values="price", aggfunc="first").reset_index().dropna(subset=["over", "under"])
fp["po"], fp["pu"] = fp.over.map(amer_to_p), fp.under.map(amer_to_p)
fp["pn"] = devig_mult(fp.po, fp.pu)
fp["minutes_before"] = (pd.to_datetime(fp.kickoff_utc) - pd.to_datetime(fp.snapshot_ts)).dt.total_seconds() / 60
fp["home_ab"], fp["away_ab"], fp["kick"] = fp.home, fp.away, pd.to_datetime(fp.kickoff_utc, utc=True)
fp = fp.rename(columns={"game_id": "src_game_id"})
fp = attach(fp, 2025)
fp = eng(fp, 2025, "line")
RES["fd_join"] = {"two_way": int(len(fp)), "match_how": fp.how.value_counts().to_dict(),
                  "with_engine": int(fp.has_eng.sum()),
                  "src_game_id_agrees": round(float((fp.src_game_id == fp.game_id).mean()), 3),
                  "minutes_before_kickoff": [round(float(fp.minutes_before.min()), 1), round(float(fp.minutes_before.max()), 1)]}
RES["fd_all"], _ = score(fp, "pn", "line", "fd")
RES["fd_by_market"] = {mk: {k: v for k, v in score(fp[fp.mk == mk], "pn", "line", mk)[0].items()
                            if k in ("n", "brier_engine", "brier_market", "over_rate")} for mk in ("rec", "recyd", "rushyd", "passyd")}


# ================================================================== (D) model CLV, week 2: mid-week (Wed/Thu) -> PropLine close
W2 = pd.concat([pd.read_csv(f) for f in sorted(glob.glob(str(CACHE / "A1_gh_2026_props" / "azcal_props_2026_w2_2026091[67]*.csv")))])
W2 = W2[W2.market.isin(["player_reception_yds", "player_receptions"])].copy()
W2["side"] = W2.outcome.str.lower()
W2 = W2[W2.snap_ts == W2.groupby(["event_id", "book", "market", "player"]).snap_ts.transform("max")]
w2 = W2.pivot_table(index=["home", "away", "book", "market", "player", "point"], columns="side", values="price_dec",
                    aggfunc="first").reset_index().dropna(subset=["over", "under"])
w2["pn_mid"] = devig_mult(1 / w2.over, 1 / w2.under)
w2["d50"] = (w2.pn_mid - 0.5).abs()
w2 = w2.sort_values("d50").drop_duplicates(["home", "away", "book", "market", "player"])
w2["kf"], w2["home_ab"] = w2.player.map(key_full), w2.home.map(TEAMS)
cw = C[(C.week == 2) & C.has_eng & C.actual.notna()].copy()
cw["kf"] = cw.player.map(key_full)
medmid = w2.groupby(["home_ab", "market", "kf"]).point.median().rename("mid_med").reset_index()
same = w2[["home_ab", "market", "kf", "book", "point", "pn_mid"]].rename(columns={"point": "mid_same"})
cw = cw.merge(medmid, on=["home_ab", "market", "kf"], how="left").merge(same, on=["home_ab", "market", "kf", "book"], how="left")


def clv(df, mid_col):
    x = df[df[mid_col].notna()].copy()
    x["p_mid"] = [float((SIMS[(2026, 2, p_, m_)]["s"] > L).mean()) for p_, m_, L in zip(x.player_id, x.mk, x[mid_col])]
    x["lean"] = np.where(x.p_mid > 0.55, 1, np.where(x.p_mid < 0.45, -1, 0))
    x["mv"] = (x.line - x[mid_col]) * x.lean
    ln = x[x.lean != 0]
    o = {"n": int(len(x)), "n_lean": int(len(ln)), "share_lean_under": round(float((ln.lean < 0).mean()), 3),
         "mean_signed_line_move": round(float(ln.mv.mean()), 3),
         "share_toward": round(float((ln.mv > 0).mean()), 3), "share_against": round(float((ln.mv < 0).mean()), 3),
         "by_market": {m_: round(float(g_.mv.mean()), 3) for m_, g_ in ln.groupby("mk")}}
    if "pn_mid" in x and mid_col == "mid_same":
        u = ln[ln.line == ln.mid_same]
        o["unchanged_line_n"] = int(len(u))
        o["unchanged_line_mean_signed_novig_move"] = round(float(((u.p_mult - u.pn_mid) * u.lean).mean()), 4)
    return o


RES["clv_week2_A1_method_all_books"] = clv(cw, "mid_med")
RES["clv_week2_A1_method_no_bovada"] = clv(cw[cw.book != "bovada"], "mid_med")
RES["clv_week2_same_book"] = clv(cw, "mid_same")

# ================================================================== (E) engine 60%+ across the three samples
yz = pd.concat([mC.assign(src="close_all_books")[["src", "p_eng", "over"]], mM.assign(src="midweek")[["src", "p_eng", "over"]]])
fpm = fp[fp.has_eng & fp.actual.notna() & (fp.actual != fp.line)].copy()
fpm["over"] = (fpm.actual > fpm.line).astype(float)
yz = pd.concat([yz, fpm.assign(src="fd2025")[["src", "p_eng", "over"]]])
z = yz[yz.p_eng >= 0.6]
RES["yes_zone_pooled_three_samples"] = {"n": int(len(z)), "hit": round(float(z.over.mean()), 3),
                                        "mean_p_engine": round(float(z.p_eng.mean()), 3),
                                        "wilson95": wilson(int(z.over.sum()), len(z)),
                                        "by_sample": {k_: [int(len(v_)), round(float(v_.over.mean()), 3)] for k_, v_ in z.groupby("src")}}

OUT.write_text(json.dumps(RES, indent=1, default=str))
print(json.dumps(RES, indent=1, default=str))
