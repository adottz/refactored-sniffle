"""E1 (pricing mechanics), test 3: can the engine price alternate lines, what is one catch worth, and how to de-vig a
one-way anytime-TD board.

C1  Alt-line (milestone) calibration. Books post alt ladders and Kalshi lists "X or more" contracts at fixed milestones
    (rec yds 25/50/75/100, rush yds 25/50/75/100, pass yds 200/250/300, receptions 3/5/7). For every walk-forward engine row
    (data/nfl/yards_validation.pkl, 2022-2025, player with 3+ games this season) the engine's P(result >= milestone) is read
    off its 21 quantiles (linear interpolation; only rows where that chance is between 3% and 97%, inside the quantile grid).
    Scored against the outcome: Brier and a reliability table, by season pair (2022-23, 2024-25) and by usage (engine
    median below / above the market's typical main line). Comparator: a normal curve with the engine's own median and
    the spread implied by its 25th-75th percentiles (what you get if you translate lines with a symmetric rule of thumb).
    Nothing is fit, so no walk-forward split is needed; the two season pairs are shown to check stability.
C2  The value of one catch near the middle: P(X = k) at the engine's median count, from its simulated P(X >= k) (p_ge).
    (E1_skew_lines.py A3 gives 10 points per catch for receptions; that is an artifact of reading a discrete variable off
    quantiles, replaced here.)
D1  Whole-board target for one-way TD markets. From nflverse play-by-play 2016-2025 (REG), per team-game: offensive
    touchdowns (rushing + receiving) and the number of DISTINCT players who scored one. For a team, the anytime-TD
    probabilities of all its players must add up to E[distinct scorers], so a book's whole team board (sum of implied
    chances) over that number is its one-way margin, and the target for a power or multiplicative de-vig. Related to the
    pre-game implied team total (games.csv: home = (total_line + spread_line) / 2, away = (total_line - spread_line) / 2).
    Fit by least squares on 2016-2020, checked on 2021-2025, and the reverse.
D2  Descriptive margin checks on anytime-TD prices: (a) this week's captured sportsbook prices vs the same player's price
    on an exchange (Novig / ProphetX; near-zero margin), research/plays/2026-11-29_lines_*.json; (b) the 2025 aggregate
    from the Sports Data HQ backtest (research/data_cache/endzone_nfl_props_backtest_results/anytime_td.csv: median
    closing price across books, 1,484 player-games).

python -I research/backtests/E1_ladder_atd.py  -> research/backtests/E1_ladder_atd.json
"""
import json
import os
import sys

import numpy as np
import pandas as pd
from scipy.stats import norm

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
QS = np.array([0.025, 0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50, 0.55, 0.60, 0.65, 0.70, 0.75, 0.80,
               0.85, 0.90, 0.95, 0.975])
MILESTONES = {"recyd": [25, 50, 75, 100], "rushyd": [25, 50, 75, 100], "passyd": [200, 250, 300], "rec": [3, 5, 7]}
TYPICAL_MAIN = {"recyd": 45, "rushyd": 50, "passyd": 230, "rec": 4}


def p_ge_from_q(q, m):
    """P(X >= m) from the 21 quantiles (continuous interpolation; m is a whole number, X yards are whole numbers, so
    P(X >= m) = P(X > m - 0.5))."""
    return 1.0 - float(np.interp(m - 0.5, np.asarray(q, float), QS, left=0.0, right=1.0))


def rel_table(p, y, bins=(0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1.0)):
    d = pd.DataFrame({"p": p, "y": y})
    d["b"] = pd.cut(d.p, bins, include_lowest=True)
    t = d.groupby("b", observed=True).agg(n=("y", "size"), said=("p", "mean"), hit=("y", "mean"))
    return {str(k): {"n": int(v.n), "said": round(float(v.said), 4), "hit": round(float(v.hit), 4)} for k, v in t.iterrows()}


def part_c():
    v = pd.DataFrame(pd.read_pickle(os.path.join(ROOT, "data/nfl/yards_validation.pkl")))
    v = v[v.n_cur >= 3].copy()
    v = v[~((v.mk == "rushyd") & (~v.pos.isin(["RB"])))]  # RB rushing only (QB rushing has its own shape problems)
    out = {}
    for mk, ms in MILESTONES.items():
        d = v[v.mk == mk]
        Q = np.vstack(d.q.values)
        act = d.actual.values
        med = d["med"].values
        iqr = Q[:, 15] - Q[:, 5]
        sd_n = np.maximum(iqr / 1.349, 1e-6)
        res = {}
        for m in ms:
            if mk == "rec":
                pe = np.array([pg[m - 1] if len(pg) >= m else 0.0 for pg in d.p_ge.values], float)  # P(X >= m)
            else:
                pe = np.array([p_ge_from_q(q, m) for q in Q])
            pn = 1 - norm.cdf((m - 0.5 - med) / sd_n)
            y = (act >= m).astype(float)
            ok = (pe >= 0.03) & (pe <= 0.97)
            r = {"n": int(ok.sum()), "base_rate": round(float(y[ok].mean()), 4),
                 "brier_engine": round(float(((pe[ok] - y[ok]) ** 2).mean()), 4),
                 "brier_normal_same_median_iqr": round(float(((pn[ok] - y[ok]) ** 2).mean()), 4),
                 "mean_said_engine": round(float(pe[ok].mean()), 4), "mean_hit": round(float(y[ok].mean()), 4)}
            for lab, s in [("2022-23", d.season.values <= 2023), ("2024-25", d.season.values >= 2024)]:
                k = ok & s
                r[lab] = {"n": int(k.sum()), "said": round(float(pe[k].mean()), 4), "hit": round(float(y[k].mean()), 4),
                          "brier_engine": round(float(((pe[k] - y[k]) ** 2).mean()), 4),
                          "brier_normal": round(float(((pn[k] - y[k]) ** 2).mean()), 4)}
            lo = ok & (med < TYPICAL_MAIN[mk])
            hi = ok & (med >= TYPICAL_MAIN[mk])
            r["low_usage(median<typical_main)"] = {"n": int(lo.sum()), "said": round(float(pe[lo].mean()), 4) if lo.any() else None,
                                                   "hit": round(float(y[lo].mean()), 4) if lo.any() else None}
            r["high_usage"] = {"n": int(hi.sum()), "said": round(float(pe[hi].mean()), 4) if hi.any() else None,
                               "hit": round(float(y[hi].mean()), 4) if hi.any() else None}
            r["reliability_engine"] = rel_table(pe[ok], y[ok])
            res[f"{m}+"] = r
        out[mk] = res
    # C2 value of one catch
    d = v[v.mk == "rec"]
    pk = []
    for pg, md in zip(d.p_ge.values, d["med"].values):
        k = int(round(md))
        pg = list(pg)
        ge_k = 1.0 if k == 0 else (pg[k - 1] if len(pg) >= k else 0.0)
        ge_k1 = pg[k] if len(pg) > k else 0.0
        pk.append((k, ge_k - ge_k1))
    pk = pd.DataFrame(pk, columns=["k", "p_eq"])
    out["C2_value_of_one_catch_at_median"] = {
        str(k): {"n": int(len(g)), "median_P(X=k)_pp": round(float(g.p_eq.median()) * 100, 1)}
        for k, g in pk.groupby("k") if len(g) >= 100}
    return out


def part_d1():
    rows = []
    for s in range(2016, 2026):
        p = pd.read_parquet(os.path.join(ROOT, f"data/nfl/pbp_{s}.parquet"),
                            columns=["game_id", "season_type", "posteam", "td_team", "td_player_id", "rush_touchdown",
                                     "pass_touchdown"])
        p = p[(p.season_type == "REG")]
        off = p[((p.rush_touchdown == 1) | (p.pass_touchdown == 1)) & (p.td_team == p.posteam) & p.td_player_id.notna()]
        g = off.groupby(["game_id", "posteam"]).agg(tds=("td_player_id", "size"), distinct=("td_player_id", "nunique"))
        teams = p.dropna(subset=["posteam"]).groupby("game_id").posteam.unique()
        for gid, tm in teams.items():
            for t in tm:
                if (gid, t) in g.index:
                    r = g.loc[(gid, t)]
                    rows.append((s, gid, t, int(r.tds), int(r.distinct)))
                else:
                    rows.append((s, gid, t, 0, 0))
    tg = pd.DataFrame(rows, columns=["season", "game_id", "team", "tds", "distinct"])
    gm = pd.read_csv(os.path.join(ROOT, "data/nfl/games.csv"),
                     usecols=["game_id", "home_team", "away_team", "spread_line", "total_line", "game_type"])
    gm = gm[gm.game_type == "REG"].dropna(subset=["spread_line", "total_line"])
    h = gm.assign(team=gm.home_team, implied=(gm.total_line + gm.spread_line) / 2)[["game_id", "team", "implied"]]
    a = gm.assign(team=gm.away_team, implied=(gm.total_line - gm.spread_line) / 2)[["game_id", "team", "implied"]]
    tg = tg.merge(pd.concat([h, a]), on=["game_id", "team"], how="inner")
    out = {"n_team_games": int(len(tg)), "mean_offensive_tds": round(float(tg.tds.mean()), 3),
           "mean_distinct_scorers": round(float(tg.distinct.mean()), 3),
           "ratio_distinct_to_tds": round(float(tg.distinct.sum() / tg.tds.sum()), 3)}
    tg["b"] = pd.cut(tg.implied, [0, 17, 20, 23, 26, 29, 60])
    out["by_implied_points"] = {str(k): {"n": int(len(g)), "implied": round(float(g.implied.mean()), 2),
                                         "offensive_tds": round(float(g.tds.mean()), 3),
                                         "distinct_scorers": round(float(g.distinct.mean()), 3)}
                                for k, g in tg.groupby("b", observed=True)}
    fits = {}
    for lab, tr, te in [("fit2016-20_test2021-25", tg.season <= 2020, tg.season >= 2021),
                        ("fit2021-25_test2016-20", tg.season >= 2021, tg.season <= 2020)]:
        X = np.column_stack([np.ones(tr.sum()), tg.implied[tr]])
        b, *_ = np.linalg.lstsq(X, tg.distinct[tr].values, rcond=None)
        pred = b[0] + b[1] * tg.implied[te].values
        err = tg.distinct[te].values - pred
        fits[lab] = {"intercept": round(float(b[0]), 3), "slope_per_point": round(float(b[1]), 4),
                     "test_mean_error": round(float(err.mean()), 3), "test_rmse": round(float(np.sqrt((err ** 2).mean())), 3),
                     "test_rmse_flat_mean": round(float(np.sqrt(((tg.distinct[te] - tg.distinct[tr].mean()) ** 2).mean())), 3)}
    out["linear_fit_distinct_on_implied"] = fits
    # by era (2024 kickoff rule; scoring environment drift)
    out["by_era"] = {lab: {"n": int(s.sum()), "distinct": round(float(tg.distinct[s].mean()), 3),
                           "implied": round(float(tg.implied[s].mean()), 2)}
                     for lab, s in [("2016-2019", tg.season <= 2019), ("2020-2023", tg.season.between(2020, 2023)),
                                    ("2024-2025", tg.season >= 2024)]}
    return out


def dec(a):
    t = str(a or "").strip().replace("−", "-").upper()
    if t in ("EVEN", "EV"):
        return 2.0
    try:
        o = float(t)
    except ValueError:
        return None
    if abs(o) < 100:
        return None
    return 1 + (o / 100 if o > 0 else 100 / -o)


def part_d2():
    L = []
    for f in ["early", "1pm", "late", "refresh"]:
        L += json.load(open(os.path.join(ROOT, f"research/plays/2026-11-29_lines_{f}.json")))["lines"]
    a = [l for l in L if l["market"] == "anytime_td" and dec(l.get("over_odds"))]
    ex_names = ("novig", "prophetx")
    books = ("betmgm", "fanduel", "draftkings", "fanatics", "bet365", "caesars")
    by = {}
    for l in a:
        b = l["book"].lower().replace(" ", "")
        kind = "ex" if any(b.startswith(x) for x in ex_names) else ("book" if b in books else None)
        if kind:
            by.setdefault(l["player"], {"ex": [], "book": []})[kind].append(1 / dec(l["over_odds"]))
    rows = []
    for p, d in by.items():
        if d["ex"] and d["book"]:
            ex = float(np.median(d["ex"]))
            for bk in d["book"]:
                rows.append((p, ex, bk, bk / ex))
    r = pd.DataFrame(rows, columns=["player", "ex", "book", "ratio"])
    out = {"n_players": int(r.player.nunique()), "n_book_quotes": int(len(r)),
           "median_ratio_book_over_exchange": round(float(r.ratio.median()), 3),
           "mean_ratio": round(float(r.ratio.mean()), 3),
           "iqr_ratio": [round(float(r.ratio.quantile(.25)), 3), round(float(r.ratio.quantile(.75)), 3)],
           "share_book_above_exchange": round(float((r.ratio > 1).mean()), 3),
           "note": "exchange Yes prices are asks and still carry a bid-ask spread; captures are from public previews, "
                   "times differ by hours; descriptive only"}
    e = pd.read_csv(os.path.join(ROOT, "research/data_cache/endzone_nfl_props_backtest_results/anytime_td.csv"))
    imp = float((e.bets * e.implied).sum() / e.bets.sum())
    sc = float((e.bets * e.scored).sum() / e.bets.sum())
    out["sdhq_2025_aggregate"] = {"n": int(e.bets.sum()), "mean_implied_with_margin": round(imp, 4),
                                  "scored": round(sc, 4), "ratio": round(imp / sc, 3),
                                  "by_price": e[["price", "bets", "implied", "scored"]].to_dict("records")}
    return out


def main():
    out = {"C_alt_lines_engine": part_c(), "D1_board_target": part_d1(), "D2_atd_margin": part_d2()}
    with open(os.path.join(HERE, "E1_ladder_atd.json"), "w") as f:
        json.dump(out, f, indent=1)
    print(json.dumps(out, indent=1)[:6000])


if __name__ == "__main__":
    sys.exit(main())
