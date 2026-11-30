"""P3: point-in-time real-line harness. Scores the LIVE NFL prop system (and candidate upgrades) at REAL sportsbook lines.

Track A (A1_close_2026.py, A1_real_lines_2026.py) found that engine v1 (no live extras) has no edge over the books' no-vig
price at real lines. This harness runs the live code path itself, `pickcheck.nfl.props.check_prop(..., date=<game day>)`,
once per real-line player-game-market. That path computes everything as of that week. Each candidate upgrade is then
judged at the book line.

Data (downloaded earlier, joined exactly as the A1 scripts do; the A1 scripts are not modified):
  closes:   PropLine graded sample (CC BY 4.0), one preferred-book two-way close per player-market, 2026 weeks 2-3
            (research/data_cache/A1_propline_cc_sample/), receiving yards + receptions.
  mid-week: azcal/mbm-nfl Odds API snapshots, 7 books, 2026 weeks 2,5,6,7,9,11 (research/data_cache/A1_gh_2026_props/),
            latest pre-kick snapshot per book; one line per book (the pair closest to even); modal line across books.

Variants, each scored at the book line (pushes excluded; model p = P(over) / (P(over) + P(under))):
  a  engine v1 raw sims (CAPTURE['sims'][mk]: no extras, no weather)
  b  live system (CAPTURE['sm']: live extras from calibration/nfl_extra.json "keep"; weather factor, which is 1.0 here)
  c  live + the dormant candidates f_qbq / f_qbvol for receiving yards, strengths from P3_joint.json final_strengths
     (fit on 2022-2025); receptions unchanged (c = b)
  d  no-vig market, power de-vig (p_o^k + p_u^k = 1); mid-week: median across books at the modal line
  e  coin flip 0.5
  blends: logit(p) = w * logit(p_b) + (1 - w) * logit(p_d), w = 0.1, 0.25, 0.5 (fixed, not fitted)
Game-clustered bootstrap (2000 resamples) 95% CIs for Brier differences.

Runtime stub (pickcheck/ is not modified): pickcheck.nfl.analytics.panel is replaced by a function that returns [] in this
process. It builds the report's display-only analytics section (8 s a call, DVP walk) and never enters the probability.
Weather: NWS forecasts are not archived. For a past kickoff the live forecast lookup returns an error, so the live path
applies no weather factor (asserted per row: wf == 1.0).

Resume: after each week the per-row CSV and a partial JSON are written; a rerun reuses the rows already in the CSV
(pass --fresh to recompute everything).
python research/backtests/P3_realline.py [--fresh] [--limit N]
  -> research/backtests/P3_realline_rows.csv, P3_realline.json, P3_realline.md
"""
import argparse
import contextlib
import glob
import io
import json
import pathlib
import re
import sys
import time
import warnings

import numpy as np
import pandas as pd
from scipy.optimize import brentq

warnings.filterwarnings("ignore")
ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from pickcheck.nfl import analytics as NA  # noqa: E402  (read-only use; panel stubbed in this process only)
from pickcheck.nfl import data as ND  # noqa: E402
from pickcheck.nfl import extra as XN  # noqa: E402
from pickcheck.nfl import props as FP  # noqa: E402
from pickcheck.nfl import yards as Y  # noqa: E402
from pickcheck.common import load_cal  # noqa: E402

HERE = pathlib.Path(__file__).resolve().parent
OUT_ROWS = HERE / "P3_realline_rows.csv"
OUT_JSON = HERE / "P3_realline.json"
OUT_MD = HERE / "P3_realline.md"
CLOSE_F = ROOT / "research" / "data_cache" / "A1_propline_cc_sample" / "nfl-propline-graded-14d-compact.json"
MID_DIR = ROOT / "research" / "data_cache" / "A1_gh_2026_props"
MK = {"player_reception_yds": "recyd", "player_receptions": "rec"}
PREF = ["bovada", "pinnacle", "draftkings", "fanduel", "betmgm", "fliff"]   # the compact source's stated book order
STAT = {"recyd": "rec_yds", "rec": "rec"}
WS = (0.1, 0.25, 0.5)
EPS = 1e-3
NBOOT = 2000
TEAM = {"Arizona Cardinals": "ARI", "Atlanta Falcons": "ATL", "Baltimore Ravens": "BAL", "Buffalo Bills": "BUF",
        "Carolina Panthers": "CAR", "Chicago Bears": "CHI", "Cincinnati Bengals": "CIN", "Cleveland Browns": "CLE",
        "Dallas Cowboys": "DAL", "Denver Broncos": "DEN", "Detroit Lions": "DET", "Green Bay Packers": "GB",
        "Houston Texans": "HOU", "Indianapolis Colts": "IND", "Jacksonville Jaguars": "JAX", "Kansas City Chiefs": "KC",
        "Los Angeles Rams": "LA", "Los Angeles Chargers": "LAC", "Las Vegas Raiders": "LV", "Miami Dolphins": "MIA",
        "Minnesota Vikings": "MIN", "New England Patriots": "NE", "New Orleans Saints": "NO", "New York Giants": "NYG",
        "New York Jets": "NYJ", "Philadelphia Eagles": "PHI", "Pittsburgh Steelers": "PIT", "Seattle Seahawks": "SEA",
        "San Francisco 49ers": "SF", "Tampa Bay Buccaneers": "TB", "Tennessee Titans": "TEN",
        "Washington Commanders": "WAS"}

# candidate strengths (receiving yards) fit on 2022-2025 by P3_joint.py; receptions keep the live strengths
_J = json.loads((HERE / "P3_joint.json").read_text())
CAND = {"recyd": _J["recyd"]["final_strengths"], "rec": load_cal("nfl_extra")["rec"]["keep"]}
assert CAND["recyd"] == {"f_snap": 0.434, "f_vac": 0.489, "f_qbq": 0.848, "f_qbvol": 0.939}, CAND["recyd"]
LIVE_KEEP = {mk: load_cal("nfl_extra")[mk]["keep"] for mk in ("recyd", "rec")}


def norm(s):  # same as the A1 scripts
    s = str(s).lower().replace(".", "").replace("'", "")
    s = re.sub(r"\b(jr|sr|ii|iii|iv|v)\b", "", s)
    return re.sub(r"[^a-z]", "", s)


def am2dec(a):
    a = float(a)
    return 1.0 + (a / 100.0 if a > 0 else 100.0 / -a)


def power_devig(dec_o, dec_u):
    """No-vig P(over) by the power method: find k with (1/dec_o)^k + (1/dec_u)^k = 1."""
    po, pu = 1.0 / float(dec_o), 1.0 / float(dec_u)
    if abs(po + pu - 1.0) < 1e-12:
        return po
    k = brentq(lambda k: po ** k + pu ** k - 1.0, 1e-6, 100.0)
    return po ** k


def p_over(dist, L):
    o, u = float((dist > L).mean()), float((dist < L).mean())
    return o / (o + u) if o + u > 0 else np.nan


def factor(strengths, feats):
    """Same rule as pickcheck.nfl.extra.factor, with given strengths."""
    f = 1.0
    for k, b in strengths.items():
        v = feats.get(k)
        if v is None or not np.isfinite(v) or v <= 0:
            continue
        f *= v ** b
    return f


def logit(p):
    p = np.clip(np.asarray(p, float), EPS, 1 - EPS)
    return np.log(p / (1 - p))


def blend(pm, pk, w):
    return 1.0 / (1.0 + np.exp(-(w * logit(pm) + (1 - w) * logit(pk))))


# ====================================================================== live data (the live path's own memo)
S = ND.current_season()
assert S == 2026, S
if ("yload", S) not in FP._MEMO:      # exactly the live path's first lines, so check_prop reuses these objects
    FP._refresh_current(S)
W_, SN_, g, pl_ = FP._memo(("yload", S), lambda: Y.load(2016, S, FP.DATA))
g["date"] = pd.to_datetime(g.gameday)
pg = FP._memo(("ypg", S), lambda: Y.player_games(W_, SN_))
g26 = g[g.season == 2026][["game_id", "week", "gameday", "home_team", "away_team"]]
act = pg[pg.season == 2026][["game_id", "player_id", "player_display_name", "team", "position", "receptions",
                             "receiving_yards"]].copy()
act["key"] = act.player_display_name.map(norm)


# ====================================================================== closes (as A1_close_2026.py)
def load_closes():
    d = json.loads(CLOSE_F.read_text())
    C = pd.DataFrame(d["rows"]).rename(columns={"player_id": "src_player_id", "player": "player_book",
                                                "actual": "actual_src"})
    C["mk"] = C.market.map(MK)
    C["home_ab"], C["away_ab"] = C.home_team.map(TEAM), C.away_team.map(TEAM)
    C["kick"] = pd.to_datetime(C.commence_time, utc=True)
    C["key"] = C.player_book.map(norm)
    C = C.merge(g26, left_on=["home_ab", "away_ab"], right_on=["home_team", "away_team"], how="left",
                suffixes=("", "_g"))
    C["dd"] = (pd.to_datetime(C.gameday).dt.tz_localize("UTC") - C.kick.dt.floor("D")).dt.days.abs()
    C = C[C.dd <= 2]
    C = C.merge(act, on=["game_id", "key"], how="inner")
    C["actual"] = np.where(C.mk == "rec", C.receptions, C.receiving_yards).astype(float)
    C["dec_over"], C["dec_under"] = C.over_price.map(am2dec), C.under_price.map(am2dec)
    C["p_market"] = [power_devig(o, u) for o, u in zip(C.dec_over, C.dec_under)]
    C["p_market_mult"] = C.novig_p_over          # source's multiplicative no-vig (what A1 scored)
    C["book_prices"] = [f"{b}:{L:g}:{int(o):+d}/{int(u):+d}" for b, L, o, u in
                        zip(C.book, C.line, C.over_price, C.under_price)]
    C["n_books"], C["hours_before"] = 1, np.nan
    C["dataset"] = "close"
    C["home"], C["away"] = C.home_ab, C.away_ab
    # the source lists some player-markets twice (name variants, e.g. "D.J. Moore" / "DJ Moore", from two books):
    # score one row per player-market, book picked in the source's preference order; all rows kept as a secondary check
    C["pref"] = C.book.map(lambda b: PREF.index(b) if b in PREF else len(PREF))
    C = C.sort_values(["game_id", "player_id", "mk", "pref", "book", "line"])
    C["primary"] = ~C.duplicated(["game_id", "player_id", "mk"])
    return C[["dataset", "primary", "week", "game_id", "gameday", "home", "away", "player_book", "player_id",
              "player_display_name", "team", "position", "mk", "line", "book", "book_prices", "n_books",
              "p_market", "p_market_mult", "hours_before", "actual", "opening_point"]]


# ====================================================================== mid-week (as A1_real_lines_2026.py)
def load_mid():
    fs = sorted(glob.glob(str(MID_DIR / "azcal_props_2026_w*.csv")))
    Q = pd.concat([pd.read_csv(f) for f in fs], ignore_index=True)
    Q = Q[Q.market.isin(MK)].copy()
    Q["snap"] = pd.to_datetime(Q.snap_ts, utc=True)
    Q["kick"] = pd.to_datetime(Q.commence, utc=True)
    Q = Q[Q.snap < Q.kick]
    Q["hours_before"] = (Q.kick - Q.snap).dt.total_seconds() / 3600
    Q = Q[Q.snap == Q.groupby(["event_id", "book", "market", "player"]).snap.transform("max")]
    Q["outcome"] = Q.outcome.str.lower()
    pv = Q.pivot_table(index=["event_id", "home", "away", "kick", "hours_before", "book", "market", "player", "point"],
                       columns="outcome", values="price_dec", aggfunc="first").reset_index().dropna(subset=["over", "under"])
    pv["p_mult"] = (1 / pv.over) / (1 / pv.over + 1 / pv.under)
    pv["p_pow"] = [power_devig(o, u) for o, u in zip(pv.over, pv.under)]
    pv["dist"] = (pv.p_mult - 0.5).abs()          # one line per book: the pair closest to even (A1's rule)
    pv = pv.sort_values("dist").drop_duplicates(["event_id", "book", "market", "player"]).drop(columns="dist")
    pv["mk"] = pv.market.map(MK)
    pv["home_ab"], pv["away_ab"] = pv.home.map(TEAM), pv.away.map(TEAM)
    ev = pv[["event_id", "home_ab", "away_ab", "kick"]].drop_duplicates("event_id")
    ev = ev.merge(g26, left_on=["home_ab", "away_ab"], right_on=["home_team", "away_team"], how="left")
    ev["dd"] = (pd.to_datetime(ev.gameday).dt.tz_localize("UTC") - ev.kick.dt.floor("D")).dt.days.abs()
    ev = ev[ev.dd <= 2].sort_values("dd").drop_duplicates("event_id")
    pv = pv.merge(ev[["event_id", "game_id", "week", "gameday"]], on="event_id", how="inner")
    pv["key"] = pv.player.map(norm)
    pv = pv.merge(act, on=["game_id", "key"], how="inner")
    pv["actual"] = np.where(pv.mk == "rec", pv.receptions, pv.receiving_yards).astype(float)
    rows = []
    for (eid, gid, wk, gday, pid, mk), gr in pv.groupby(["event_id", "game_id", "week", "gameday", "player_id", "mk"]):
        cnt = gr.point.value_counts()          # modal line; ties -> closest to the median line (A1's rule)
        top = cnt[cnt == cnt.max()].index.to_series()
        modal = float(top.iloc[(top - gr.point.median()).abs().argsort().iloc[0]])
        at = gr[gr.point == modal]
        f = gr.iloc[0]
        rows.append(dict(dataset="mid", week=int(wk), game_id=gid, gameday=gday, home=f.home_ab, away=f.away_ab,
                         player_book=f.player, player_id=pid, player_display_name=f.player_display_name, team=f.team,
                         position=f.position, mk=mk, line=modal, book=f"median of {len(at)} at modal line",
                         book_prices=";".join(f"{r.book}:{r.point:g}:{r.over:.3f}/{r.under:.3f}"
                                              for r in gr.sort_values("book").itertuples()),
                         n_books=int(len(gr)), p_market=float(at.p_pow.median()),
                         p_market_mult=float(at.p_mult.mean()), hours_before=float(gr.hours_before.median()),
                         actual=float(f.actual), opening_point=np.nan, primary=True))
    return pd.DataFrame(rows)


# ====================================================================== live path per key
NA.panel = lambda *a, **k: []      # display-only section of the report; never enters the probability


def run_key(name, mk, gameday, lines):
    FP.CAPTURE = {}
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            v = FP.check_prop(name, STAT[mk], "over", float(lines[0]), date=str(gameday))
        cap = dict(FP.CAPTURE)
    except SystemExit as e:
        return dict(status=f"live path refused: {e}"), None
    except Exception as e:  # noqa: BLE001
        return dict(status=f"live path error: {e.__class__.__name__}"), None
    finally:
        FP.CAPTURE = None
    return dict(status="ok", v=v), cap


def why_failed(k):
    """Why the live path could not project this past game (diagnosis only; the status keeps the live path's message)."""
    h = pg[pg.player_id == k["player_id"]].sort_values(["season", "week"])
    if h.empty:
        return ""
    prior = h[(h.season < S) | (h.week < k["week"])]
    if h.iloc[-1].team != k["team"]:
        return f" [traded later: the live path uses his latest team {h.iloc[-1].team}, this game was for {k['team']}]"
    if prior.empty or prior.iloc[-1].team != k["team"]:
        return f" [first game for {k['team']}: no earlier game with this team, so the live path refuses (live too)]"
    return ""


def score_key(k, cap, v, lines):
    raw, live = cap["sims"][k["mk"]], cap["sm"]
    feats = cap.get("xfeats") or {}
    xf_live, _ = XN.factor(k["mk"], feats)
    wf = float(cap["wf"])
    live_re = np.round(raw * wf * xf_live) if wf * xf_live != 1.0 else raw
    xf_c = factor(CAND[k["mk"]], feats)
    cand = np.round(raw * wf * xf_c) if wf * xf_c != 1.0 else raw
    r = cap["r"]
    out = dict(
        status="ok", live_team=cap["team"], live_game=cap["gm"].game_id, live_pid=cap["pid"],
        wf=wf, weather_note=(f"{cap['roof']}: no forecast lookup" if cap.get("wx") is None
                             else str(cap["wx"].get("error", "forecast found"))), nolines=bool(cap["nolines"]),
        xerr=any("unavailable" in str(n) for n in cap.get("xnotes", [])),
        f_snap=feats.get("f_snap", np.nan), f_vac=feats.get("f_vac", np.nan), f_qbq=feats.get("f_qbq", np.nan),
        f_qbvol=feats.get("f_qbvol", np.nan), xf_live=float(cap["xf"]), xf_cand=float(xf_c),
        live_reproduced=bool(np.array_equal(live_re, live) and abs(xf_live - cap["xf"]) < 1e-12),
        pit_last_game_before=bool(r["last_season"] < cap["S"] or r["last_week"] < cap["Wk"]),
        n_cur_games=int(r["n_cur"]), spread_in=float(r["spread"]), total_in=float(r["total"]),
        mu_tgt=float(r["mu_tgt"]), raw_mean=float(raw.mean()), raw_median=float(np.median(raw)),
        live_mean=float(live.mean()), live_median=float(np.median(live)))
    if out["live_game"] != k["game_id"]:
        out["status"] = f"live path picked another game ({out['live_game']}; team now {out['live_team']})"
    elif out["live_pid"] != k["player_id"]:
        out["status"] = f"live path matched another player ({out['live_pid']})"
    elif not out["pit_last_game_before"]:
        out["status"] = "point-in-time check failed (features include this week)"
    elif abs(v.p_decided - p_over(live, float(lines[0]))) > 1e-9:
        out["status"] = "verdict chance differs from CAPTURE['sm']"
    per_line = {float(L): dict(p_a=p_over(raw, L), p_b=p_over(live, L), p_c=p_over(cand, L)) for L in lines}
    return out, per_line


# ====================================================================== scoring
def brier(p, y):
    return float(np.mean((np.asarray(p, float) - np.asarray(y, float)) ** 2))


def wilson(h, n):
    if n == 0:
        return [None, None]
    p, z = h / n, 1.96
    c = (p + z * z / (2 * n)) / (1 + z * z / n)
    hw = z * np.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / (1 + z * z / n)
    return [round(c - hw, 3), round(c + hw, 3)]


def boot(m, pairs, seed=7):
    """Game-clustered bootstrap: mean Brier difference and 95% CI for each (x, y) pair."""
    gid = m.game_id.values
    games, inv = np.unique(gid, return_inverse=True)
    cnt = np.bincount(inv).astype(float)
    se = {c: np.bincount(inv, (m[c].values - m.over.values) ** 2) for c in set(sum(map(list, pairs), []))}
    r = np.random.default_rng(seed)
    idx = r.integers(0, len(games), size=(NBOOT, len(games)))
    n_b = cnt[idx].sum(1)
    out = {}
    for x, y in pairs:
        d = se[x] - se[y]
        bs = d[idx].sum(1) / n_b
        out[f"{x} - {y}"] = dict(diff=round(float(d.sum() / cnt.sum()), 4),
                                 ci95=[round(float(np.percentile(bs, 2.5)), 4), round(float(np.percentile(bs, 97.5)), 4)])
    return out


VARS = {"a_engine_raw": "p_a", "b_live": "p_b", "c_live_qb": "p_c", "d_market": "p_market", "e_coin": "p_coin",
        **{f"blend_b_w{w}": f"p_blend_{w}" for w in WS}}
PAIRS = [("p_b", "p_market"), ("p_c", "p_b"), ("p_a", "p_market"), ("p_b", "p_a"), ("p_c", "p_market"),
         *[(f"p_blend_{w}", "p_market") for w in WS]]
BINS = [0, .2, .3, .4, .45, .5, .55, .6, .7, .8, 1.0001]


def zone(m, col):
    o, u = m[m[col] >= 0.6], m[m[col] <= 0.4]
    ho, hu = int(o.over.sum()), int((1 - u.over).sum())
    base = float(m.over.mean())
    return dict(over_side=dict(n=len(o), hit=round(ho / len(o), 3) if len(o) else None, ci95=wilson(ho, len(o)),
                               base_rate_all_rows=round(base, 3)),
                under_side=dict(n=len(u), hit=round(hu / len(u), 3) if len(u) else None, ci95=wilson(hu, len(u)),
                                base_rate_all_rows=round(1 - base, 3)),
                both=dict(n=len(o) + len(u), hit=round((ho + hu) / (len(o) + len(u)), 3) if len(o) + len(u) else None,
                          ci95=wilson(ho + hu, len(o) + len(u))))


def summarize(m):
    if m.empty:
        return {"n": 0}
    res = dict(n=int(len(m)), games=int(m.game_id.nunique()), over_rate=round(float(m.over.mean()), 3),
               brier={k: round(brier(m[c], m.over), 4) for k, c in VARS.items()},
               diffs=boot(m, PAIRS),
               mean_abs_b_minus_d=round(float((m.p_b - m.p_market).abs().mean()), 4),
               mean_abs_c_minus_b=round(float((m.p_c - m.p_b).abs().mean()), 4))
    cut = pd.cut(m.p_b, BINS, right=False)
    res["calibration_b"] = [dict(bin=f"{iv.left:.2f}-{min(iv.right, 1):.2f}", n=int(len(x)),
                                 mean_p=round(float(x.p_b.mean()), 3), over_rate=round(float(x.over.mean()), 3))
                            for iv, x in m.groupby(cut, observed=True)]
    res["chance_60_plus"] = {k: zone(m, c) for k, c in (("b_live", "p_b"), ("a_engine_raw", "p_a"),
                                                         ("c_live_qb", "p_c"), ("d_market", "p_market"))}
    res["by_week"] = {int(w): dict(n=int(len(x)), b_live=round(brier(x.p_b, x.over), 4),
                                   d_market=round(brier(x.p_market, x.over), 4)) for w, x in m.groupby("week")}
    return res


def scored(R, primary=True):
    m = R[(R.status == "ok") & R.p_b.notna() & (R.actual != R.line)].copy()
    if primary:
        m = m[m.primary.astype(bool)]
    m["over"] = (m.actual > m.line).astype(float)
    m["p_coin"] = 0.5
    for w in WS:
        m[f"p_blend_{w}"] = blend(m.p_b, m.p_market, w)
    return m


def build_summary(R, complete, weeks_done, meta):
    res = dict(meta, complete=complete, weeks_done=weeks_done)
    drops = {}
    for ds, x in R[R.primary.astype(bool)].groupby("dataset"):
        drops[ds] = dict(rows=int(len(x)), projected=int((x.status == "ok").sum()),
                         dropped={k: int(v) for k, v in x[x.status != "ok"].status.value_counts().items()},
                         pushes_at_line=int(((x.status == "ok") & (x.actual == x.line)).sum()))
    res["rows"] = drops
    m = scored(R)
    ca = scored(R, primary=False)
    ca = ca[ca.dataset == "close"]
    if len(ca):
        res["close_all_rows_a1_comparable"] = dict(
            n=int(len(ca)), note="all 954-style rows incl. the second book of duplicated player-markets (as A1 scored)",
            brier={k: round(brier(ca[c], ca.over), 4) for k, c in VARS.items()},
            brier_market_multiplicative=round(brier(ca.p_market_mult, ca.over), 4),
            diffs=boot(ca, [("p_b", "p_market"), ("p_a", "p_market"), ("p_c", "p_b")]))
    res["checks"] = dict(
        weather_factor_all_one=bool((R[R.status == "ok"].wf == 1.0).all()),
        weather_notes={k: int(v) for k, v in R[R.status == "ok"].weather_note.value_counts().items()},
        live_sm_reproduced_from_sims_and_xfeats=int(R[R.status == "ok"].live_reproduced.sum()),
        of_ok_rows=int((R.status == "ok").sum()),
        extra_features_errors=int(R[R.status == "ok"].xerr.sum()),
        games_without_spread_total=int(R[R.status == "ok"].nolines.sum()))
    res["results"] = {}
    for ds in ("close", "mid"):
        x = m[m.dataset == ds]
        if x.empty:
            continue
        res["results"][ds] = {"pooled": summarize(x), **{mk: summarize(y) for mk, y in x.groupby("mk")}}
        act_ = {f: int(((x[f].notna()) & (x[f] != 1.0)).sum()) for f in ("f_snap", "f_vac", "f_qbq", "f_qbvol")}
        res["results"][ds]["extras_active_rows"] = dict(
            act_, n=int(len(x)), live_factor_not_one=int((x.xf_live != 1.0).sum()),
            cand_factor_differs_recyd=int(((x.mk == "recyd") & (x.xf_cand != x.xf_live)).sum()),
            median_abs_live_factor_minus_1=round(float((x.xf_live - 1).abs().median()), 4))
        if ds == "mid":
            b3 = x[x.n_books >= 3]
            res["results"][ds]["sensitivity_3plus_books"] = dict(
                n=int(len(b3)), b_live=round(brier(b3.p_b, b3.over), 4), d_market=round(brier(b3.p_market, b3.over), 4),
                diffs=boot(b3, [("p_b", "p_market"), ("p_c", "p_b")]))
        if ds == "mid":   # f_vac reads the week's final injury report, not known at a mid-week snapshot
            nv = x[(x.f_vac.isna()) | (x.f_vac == 1.0)]
            res["results"][ds]["sensitivity_rows_without_vacated_targets"] = dict(
                n=int(len(nv)), b_live=round(brier(nv.p_b, nv.over), 4), d_market=round(brier(nv.p_market, nv.over), 4),
                diffs=boot(nv, [("p_b", "p_market")]))
        res["results"][ds]["a1_reference_same_rows"] = dict(
            note="A1 scored engine v1 with 6,000 sims and the multiplicative no-vig price",
            brier_market_multiplicative=round(brier(x.p_market_mult, x.over), 4),
            brier_market_power=round(brier(x.p_market, x.over), 4))
    return res


# ====================================================================== markdown
def fmt_ci(d):
    return f"{d['diff']:+.4f} [{d['ci95'][0]:+.4f}, {d['ci95'][1]:+.4f}]"


def write_md(res):
    L = ["# P3: the live system at real sportsbook lines (point-in-time harness)", "",
         "Generated by `research/backtests/P3_realline.py` (numbers in `P3_realline.json`, rows in `P3_realline_rows.csv`).",
         ("**Partial run**: weeks done " + ", ".join(map(str, res["weeks_done"])) + "." if not res["complete"] else ""), "",
         "Each row is the live code path (`props.check_prop(..., date=<game day>)`) run as of that week and scored at the "
         "book line, pushes excluded. Brier, lower is better. a = engine v1 raw sims, b = live system (snap trend, vacated "
         "targets; no weather, see notes), c = live + QB quality and QB pass volume for receiving yards (P3_joint strengths; "
         "receptions c = b), d = no-vig market (power), blends are log-odds mixes of b with d, w = weight on b.", ""]
    for ds, title in (("close", "Closing lines (PropLine, 2026 weeks 2-3, one book per row)"),
                      ("mid", "Mid-week lines (azcal Odds API, 7 books, 2026 weeks 2,5,6,7,9,11; median no-vig across books)")):
        r = res["results"].get(ds)
        if not r:
            continue
        L += [f"## {title}", "", "| | " + " | ".join(k for k in ("rec", "recyd", "pooled") if k in r) + " |",
              "|---|" + "---|" * len([k for k in ("rec", "recyd", "pooled") if k in r])]
        cols = [k for k in ("rec", "recyd", "pooled") if k in r]
        L.append("| n (games) | " + " | ".join(f"{r[k]['n']} ({r[k]['games']})" for k in cols) + " |")
        L.append("| over rate | " + " | ".join(f"{r[k]['over_rate']:.3f}" for k in cols) + " |")
        for v in VARS:
            L.append(f"| {v} | " + " | ".join(f"{r[k]['brier'][v]:.4f}" for k in cols) + " |")
        for pr in ("p_b - p_market", "p_c - p_b", "p_a - p_market", "p_blend_0.1 - p_market", "p_blend_0.25 - p_market",
                   "p_blend_0.5 - p_market"):
            L.append(f"| {pr} (95% CI by game) | " + " | ".join(fmt_ci(r[k]["diffs"][pr]) for k in cols) + " |")
        z = r["pooled"]["chance_60_plus"]
        L += ["", "60%+ zone (pooled): the side the variant gives 60%+ (over if p >= 0.6, under if p <= 0.4), n: hit rate "
              f"[95% CI]. Base rates on all rows: over {z['b_live']['over_side']['base_rate_all_rows']:.3f}, "
              f"under {z['b_live']['under_side']['base_rate_all_rows']:.3f}.", ""]
        L += ["| variant | over side | under side | both |", "|---|---|---|---|"]
        for v, zz in z.items():
            L.append(f"| {v} | " + " | ".join(
                f"{zz[s]['n']}: {zz[s]['hit']:.3f} [{zz[s]['ci95'][0]:.3f}, {zz[s]['ci95'][1]:.3f}]" if zz[s]["n"] else "0"
                for s in ("over_side", "under_side", "both")) + " |")
        L += ["", "Calibration of b (pooled): " + "; ".join(
            f"{c['bin']}: n={c['n']}, mean p {c['mean_p']:.3f}, over {c['over_rate']:.3f}" for c in r["pooled"]["calibration_b"]), ""]
        ea = r["extras_active_rows"]
        L.append(f"Extras active on scored rows (of {ea['n']}): snap trend {ea['f_snap']}, vacated targets {ea['f_vac']}, "
                 f"QB quality {ea['f_qbq']}, QB pass volume {ea['f_qbvol']}; live factor != 1 on {ea['live_factor_not_one']}; "
                 f"candidate factor differs from live on {ea['cand_factor_differs_recyd']} receiving-yards rows.")
        if "sensitivity_3plus_books" in r:
            s = r["sensitivity_3plus_books"]
            L.append(f"Player-markets with 3+ books: n={s['n']}, b {s['b_live']:.4f}, d {s['d_market']:.4f}, "
                     f"b - d {fmt_ci(s['diffs']['p_b - p_market'])}, c - b {fmt_ci(s['diffs']['p_c - p_b'])}.")
        if ds == "close" and "close_all_rows_a1_comparable" in res:
            s = res["close_all_rows_a1_comparable"]
            L.append(f"All close rows incl. duplicated player-markets (A1's 954-row basis): n={s['n']}, a {s['brier']['a_engine_raw']:.4f}, "
                     f"b {s['brier']['b_live']:.4f}, d {s['brier']['d_market']:.4f} (multiplicative {s['brier_market_multiplicative']:.4f}), "
                     f"b - d {fmt_ci(s['diffs']['p_b - p_market'])}.")
        if "sensitivity_rows_without_vacated_targets" in r:
            s = r["sensitivity_rows_without_vacated_targets"]
            L.append(f"Rows without vacated targets (no look-ahead from the Friday injury report): n={s['n']}, b {s['b_live']:.4f}, "
                     f"d {s['d_market']:.4f}, b - d {fmt_ci(s['diffs']['p_b - p_market'])}.")
        L.append("")
    L += ["## Rows", ""]
    for ds, x in res["rows"].items():
        L.append(f"- {ds}: {x['rows']} real-line rows, {x['projected']} projected by the live path, "
                 f"{x['pushes_at_line']} pushes; dropped: " + (", ".join(f"{k} ({v})" for k, v in x["dropped"].items()) or "none"))
    c = res["checks"]
    L += ["", "## Point-in-time and checks", "",
          f"- Live sm reproduced from CAPTURE['sims'] x the live factor on {c['live_sm_reproduced_from_sims_and_xfeats']} of "
          f"{c['of_ok_rows']} rows; weather factor 1.0 on all rows: {c['weather_factor_all_one']} "
          f"({', '.join(f'{k}: {v}' for k, v in c['weather_notes'].items())}).",
          *[f"- {n}" for n in res["point_in_time"]], "", "## Caveats", "", *[f"- {n}" for n in res["caveats"]], ""]
    OUT_MD.write_text("\n".join(L))


# ====================================================================== main
PIT = [
    "Engine fit: data/nfl/yards_fit_2026.json (league priors, volume model, dispersion) is fit on 2022-2025 only; per-play "
    "yard pools use 2019-2025 (props.py: play_dists(range(2019, S))).",
    "Player and team features (yards.features): season-2026 games with week < Wk plus 2025. Asserted per row: the "
    "projection's last game is before the week (pit_last_game_before).",
    "Live extras (extra.features): weekly stats and snap counts with week < Wk; QB quality uses play-by-play before week Wk; "
    "QB pass volume uses attempts before week Wk.",
    "Vacated targets read that week's injury report (Out/Doubtful), which is final before kickoff: fine for closes. "
    "For mid-week snapshots (median about 4 days before kickoff) it is look-ahead; see the sensitivity row.",
    "This game's QB (QB quality, QB volume) is nflverse's listed starter for the game. For past games that is the actual "
    "starter, so a surprise starter is a small look-ahead.",
    "Spread and total come from nflverse games.csv (closing numbers). That is fine at the close and a few days of "
    "look-ahead for mid-week snapshots.",
    "Weather: NWS forecasts are not archived. For a past kickoff the live lookup returns no forecast, so the live path "
    "applies no weather factor (1.0 on every row). Live picks in wind get a factor this harness cannot test.",
    "Team: the live path takes the player's team from his latest game in the data. A row whose live game is not the "
    "real-line game (a later trade) is dropped, as is one where the name matched another player.",
]
CAVEATS = [
    "One season. Closes are 2 weeks (2-3), when the extras are mostly dormant (snap trend needs 3 prior games; QB volume "
    "needs 2 earlier games plus a QB change).",
    "The closes come from one book per player-market (joined rows: Pinnacle, DraftKings, FanDuel, BetMGM, Fliff and a "
    "few others; no Bovada row survives the join). Many closing receiving-yards prices are a flat -110/-110 or "
    "-112/-112 (no-vig 0.500), so at those rows the market adds nothing beyond its line. Mid-week is a median over books.",
    "Closes and mid-week overlap in week 2 (same player-games at different lines), so they are reported separately, "
    "never pooled.",
    "Blend weights are fixed (0.1, 0.25, 0.5), not fitted here.",
    "The live path re-reads nflverse files (current season refreshed every 12 h), so a rerun after a stat correction "
    "can move a number in the 4th decimal.",
]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--fresh", action="store_true")
    ap.add_argument("--limit", type=int, default=0)
    a = ap.parse_args()
    rows = pd.concat([load_closes(), load_mid()], ignore_index=True)
    rows["line"] = rows.line.astype(float)
    rows = rows.sort_values(["week", "gameday", "game_id", "player_id", "mk", "dataset"]).reset_index(drop=True)
    keys = rows.drop_duplicates(["game_id", "player_id", "mk"])[["week", "gameday", "game_id", "player_id",
                                                                 "player_display_name", "team", "mk"]]
    if a.limit:
        keys = keys.head(a.limit)
        rows = rows.merge(keys[["game_id", "player_id", "mk"]], on=["game_id", "player_id", "mk"])
    rk = ["dataset", "game_id", "player_id", "mk", "line", "book", "player_book"]   # unique per real-line row
    assert not rows.duplicated(rk).any()
    tup = lambda d: list(zip(*[d[c] for c in rk]))  # noqa: E731
    want = set(tup(rows))
    done = pd.DataFrame()
    if OUT_ROWS.exists() and not a.fresh:          # resume: reuse finished rows that are still in the data
        done = pd.read_csv(OUT_ROWS)
        done = done[[t in want for t in tup(done)]].drop_duplicates(rk)
    done_set = set(tup(done)) if len(done) else set()
    meta = dict(script="research/backtests/P3_realline.py", season=S, nsim_live=40000,
                candidate_strengths=CAND, live_strengths=LIVE_KEEP, devig="power (p_o^k + p_u^k = 1)",
                blend="logit(p) = w*logit(p_b) + (1-w)*logit(p_market), p clipped to [0.001, 0.999]",
                bootstrap=f"{NBOOT} resamples of games", point_in_time=PIT, caveats=CAVEATS)
    out, t0 = [done] if len(done) else [], time.time()
    weeks = sorted(keys.week.unique())
    for wk in weeks:
        kw = keys[keys.week == wk]
        new = []
        for k in kw.to_dict("records"):
            kr = rows[(rows.game_id == k["game_id"]) & (rows.player_id == k["player_id"]) & (rows.mk == k["mk"])]
            if all(t in done_set for t in tup(kr)):
                continue
            if done_set:                                  # partly done key: recompute all of its rows
                drop = set(tup(kr))
                out[0] = out[0][[t not in drop for t in tup(out[0])]]
            lines = sorted(kr.line.unique())
            st, cap = run_key(k["player_display_name"], k["mk"], k["gameday"], lines)
            if cap is None:
                info, per = dict(status=st["status"] + why_failed(k)), {}
            else:
                info, per = score_key(k, cap, st["v"], lines)
            del cap
            for r in kr.to_dict("records"):
                r.update(info)
                r.update(per.get(float(r["line"]), dict(p_a=np.nan, p_b=np.nan, p_c=np.nan)))
                new.append(r)
        if new:
            out.append(pd.DataFrame(new))
        R = pd.concat(out, ignore_index=True).sort_values(["week", "gameday", "game_id", "player_id", "mk", "dataset"])
        R.to_csv(OUT_ROWS, index=False, float_format="%.6g")
        R = pd.read_csv(OUT_ROWS)        # summarize from the file so a rerun reproduces every number exactly
        wd = [int(w) for w in weeks if w <= wk]
        res = build_summary(R, complete=(wk == weeks[-1] and not a.limit), weeks_done=wd, meta=meta)
        OUT_JSON.write_text(json.dumps(res, indent=1, default=float))
        write_md(res)
        print(f"week {wk}: {len(new)} new rows, {len(R)} total, {time.time() - t0:.0f}s", flush=True)
    print(json.dumps({ds: {k: v.get("brier") for k, v in r.items() if isinstance(v, dict) and "brier" in v}
                      for ds, r in res["results"].items()}, indent=1))


if __name__ == "__main__":
    main()
