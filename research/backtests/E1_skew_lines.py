"""E1 (pricing mechanics), test 2: skew, mean vs median, the value of a yard, and where this week's book lines sit.

Part A uses the production yardage engine's walk-forward predictions (data/nfl/yards_validation.pkl, 2022-2025):
  A1  how skewed each market is: share of actual results above the engine mean vs above the engine median, and the
      engine's own P(result <= its mean) (what an "at the mean" line would mean for the under).
  A2  quantile calibration (PIT): share of actuals below each of the 21 engine quantiles; central 50% / 80% / 95%
      coverage. Tells whether alternate lines far from the median are priced right (tails too thin or too fat).
  A3  the value of one yard (or one catch) near the middle: dP/dline at the engine median, from the quantiles,
      by market and by line size. Used to translate a line at one book into a chance at another book's line.
  A4  the same in the actual outcomes (empirical): share of results within +-k units of the engine median compared
      with the engine's own predicted share for that band.
Part B uses this week's captured book lines (research/plays/2026-11-29_priced_1pm.json and _late.json; quotes were
read from public previews and odds tables on Nov 27-29, 2026, not a feed; one week only, so this is descriptive):
  B1  book line minus engine median and minus engine mean (in yards and in engine-sd units), by market.
  B2  anytime-TD prices: book implied chance (over side only) vs the TD engine's chance (the engine is calibrated to
      within ~1-2 points in pickcheck/calibration/nfl_td.json), as a rough read of the one-way margin.
  B3  two-way quotes: which side carries the heavier juice, by market.

python -I research/backtests/E1_skew_lines.py  -> research/backtests/E1_skew_lines.json
"""
import json
import os
import sys

import numpy as np
import pandas as pd

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
QS = np.array([0.025, 0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50, 0.55, 0.60, 0.65, 0.70, 0.75, 0.80,
               0.85, 0.90, 0.95, 0.975])


def cdf_at(q, x):
    q = np.asarray(q, float)
    return float(np.interp(x, q, QS, left=0.0, right=1.0))


def part_a():
    v = pd.DataFrame(pd.read_pickle(os.path.join(ROOT, "data/nfl/yards_validation.pkl")))
    v = v[v.n_cur >= 3].copy()  # player has 3+ games this season (lines are set for regulars)
    v["grp"] = np.where(v.mk == "rushyd", v.mk + "_" + v.pos, v.mk)
    v = v[v.grp.isin(["passyd", "rec", "recyd", "rushyd_RB", "rushyd_QB", "rushyd_WR"])]
    out = {}
    for grp, d in v.groupby("grp"):
        Q = np.vstack(d.q.values)
        act = d.actual.values
        r = {"n": int(len(d))}
        # A1 skew
        r["share_actual_above_engine_mean"] = round(float((act > d["mean"].values).mean()), 4)
        r["share_actual_above_engine_median"] = round(float((act > d["med"].values).mean()), 4)
        r["share_actual_equal_engine_median_rounded"] = round(float((act == np.round(d["med"].values)).mean()), 4)
        r["engine_mean_minus_median_median"] = round(float(np.median(d["mean"] - d["med"])), 2)
        r["engine_mean_over_median_ratio_median"] = round(float(np.median(d["mean"] / d["med"].clip(lower=0.5))), 3)
        r["engine_P_le_mean_median"] = round(float(np.median([cdf_at(q, m) for q, m in zip(Q, d["mean"].values)])), 4)
        r["actual_mean_minus_median_pooled"] = round(float(act.mean() - np.median(act)), 2)
        # A2 PIT coverage (pit column = engine CDF at the actual, from the full simulation)
        pit = d.pit.values
        r["pit_share_below"] = {f"{p:.3f}": round(float((pit < p).mean()), 4) for p in [0.05, 0.10, 0.25, 0.5, 0.75, 0.9, 0.95]}
        r["coverage_central"] = {"50": round(float(((pit >= .25) & (pit <= .75)).mean()), 4),
                                 "80": round(float(((pit >= .10) & (pit <= .90)).mean()), 4),
                                 "95": round(float(((pit >= .025) & (pit <= .975)).mean()), 4)}
        # A3 value of one unit near the median: 0.10 / (q55 - q45)
        width = Q[:, 11] - Q[:, 9]
        ok = width > 0
        slope = 0.10 / width[ok]
        r["pp_per_unit_at_median"] = {"median": round(float(np.median(slope)) * 100, 2),
                                      "p25": round(float(np.percentile(slope, 25)) * 100, 2),
                                      "p75": round(float(np.percentile(slope, 75)) * 100, 2)}
        med = d["med"].values
        bins = {"passyd": [0, 200, 240, 280, 1e9], "recyd": [0, 30, 50, 70, 1e9], "rec": [0, 2.5, 4, 5.5, 1e9],
                "rushyd_RB": [0, 40, 60, 80, 1e9], "rushyd_QB": [0, 10, 20, 35, 1e9], "rushyd_WR": [0, 5, 10, 1e9]}[grp]
        r["pp_per_unit_by_median_size"] = {}
        for lo, hi in zip(bins[:-1], bins[1:]):
            s = ok & (med >= lo) & (med < hi)
            if s.sum() >= 50:
                r["pp_per_unit_by_median_size"][f"{lo:g}-{hi:g}"] = {
                    "n": int(s.sum()), "pp_per_unit": round(float(np.median(0.10 / width[s])) * 100, 2)}
        # A4 empirical density near the median vs engine: band of +-k units
        k = {"passyd": 15, "recyd": 8, "rec": 1, "rushyd_RB": 8, "rushyd_QB": 4, "rushyd_WR": 3}[grp]
        pred_band = np.array([cdf_at(q, m + k) - cdf_at(q, m - k) for q, m in zip(Q, med)])
        act_band = (act > med - k) & (act <= med + k)
        r["band_check"] = {"k": k, "engine_pred_share": round(float(pred_band.mean()), 4),
                           "actual_share": round(float(act_band.mean()), 4)}
        # A1b: by season, share above mean / median (stability)
        r["by_season_above_mean_median"] = {int(s): [round(float((g.actual > g["mean"]).mean()), 4),
                                                     round(float((g.actual > g["med"]).mean()), 4)]
                                            for s, g in d.groupby("season")}
        out[grp] = r
    return out


def part_a5():
    """A5: the stand-in line. The house harness scores at line = player's average so far (a MEAN). Books set nearer the
    median. Compare the over rate and the engine's Brier at (a) the mean-type stand-in line and (b) a median-type
    stand-in line (floor of the player's running median this season + 0.5), against two baselines: a coin flip and the
    base rate of overs at that kind of line (fit on the other half of the seasons)."""
    v = pd.DataFrame(pd.read_pickle(os.path.join(ROOT, "data/nfl/yards_validation.pkl")))
    # running median of the player's EARLIER rows in this file (same season, same market). Built from the validation
    # rows themselves, not from the weekly stats file: that file has no row for a game with no stats, and merging on it
    # silently drops zero games (all unders) and biases the running median upward (a selection leak, caught and fixed).
    v = v.sort_values(["pid", "mk", "season", "week"]).copy()
    g = v.groupby(["pid", "mk", "season"])["actual"]
    v["rmed"] = g.transform(lambda x: x.shift(1).expanding().median())
    v["n_prior"] = g.cumcount()
    v = v[(v.n_cur >= 3) & (v.n_prior >= 3)].copy()
    meds = None
    out = {}
    for mk in ["recyd", "rec", "rushyd_RB", "passyd"]:
        base = mk.split("_")[0]
        d = v[v.mk == base]
        if mk == "rushyd_RB":
            d = d[d.pos == "RB"]
        d = d.dropna(subset=["rmed"])
        d["line_med"] = np.floor(d.rmed) + 0.5
        Q = np.vstack(d.q.values)
        if base == "rec":
            pge = d.p_ge.values
            p_med = np.array([pg[int(L - 0.5)] if isinstance(pg, (list, np.ndarray)) and 0 <= int(L - 0.5) < len(pg) else
                              (1 - cdf_at(q, L)) for pg, q, L in zip(pge, Q, d.line_med.values)])
        else:
            p_med = np.array([1 - cdf_at(q, L) for q, L in zip(Q, d.line_med.values)])
        r = {"n": int(len(d))}
        for lab, L, p in [("mean_type_standin", d.line.values, d.p_over_line.values),
                          ("median_type_standin", d.line_med.values, p_med)]:
            keep = d.actual.values != L
            yv = (d.actual.values[keep] > L[keep]).astype(float)
            pv = np.clip(p[keep], 0, 1)
            seas = d.season.values[keep]
            # base rate fit on the other half (2022-23 <-> 2024-25)
            early = seas <= 2023
            br = np.where(early, yv[~early].mean(), yv[early].mean())
            r[lab] = {"n": int(keep.sum()), "over_rate": round(float(yv.mean()), 4),
                      "engine_mean_p_over": round(float(pv.mean()), 4),
                      "brier_engine": round(float(((pv - yv) ** 2).mean()), 4),
                      "brier_base_rate_other_half": round(float(((br - yv) ** 2).mean()), 4),
                      "brier_coin_flip": round(float(((0.5 - yv) ** 2).mean()), 4),
                      "share_engine_60plus_either_side": round(float(((pv >= 0.6) | (pv <= 0.4)).mean()), 4)}
            hi = (pv >= 0.6) | (pv <= 0.4)
            side_win = np.where(pv >= 0.5, yv, 1 - yv)
            r[lab]["hit_rate_when_engine_60plus"] = round(float(side_win[hi].mean()), 4) if hi.any() else None
            r[lab]["share_of_60plus_that_are_unders"] = round(float((pv[hi] <= 0.4).mean()), 4) if hi.any() else None
        out[mk] = r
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


def part_b():
    rows = []
    for f in ["2026-11-29_priced_1pm.json", "2026-11-29_priced_late.json"]:
        d = json.load(open(os.path.join(ROOT, "research/plays", f)))
        rows += d["rows"]
    seen, R = set(), []
    for r in rows:
        key = (r["player"], r["market"], r["line"])
        if key in seen:
            continue
        seen.add(key)
        R.append(r)
    out = {"n_rows_unique": len(R)}
    # B1 yardage / receptions
    b1 = {}
    for mk in ["pass_yds", "rush_yds", "rec_yds", "rec"]:
        x = [r for r in R if r["market"] == mk and r.get("median") is not None and r.get("mean") is not None]
        if not x:
            continue
        L = np.array([r["line"] for r in x], float)
        me = np.array([r["mean"] for r in x], float)
        md = np.array([r["median"] for r in x], float)
        sd = np.array([(r["p90"] - r["p10"]) / 2.563 for r in x], float)
        po = np.array([r["p_over"] for r in x], float)
        b1[mk] = {"n": len(x),
                  "line_minus_median_median": round(float(np.median(L - md)), 2),
                  "line_minus_mean_median": round(float(np.median(L - me)), 2),
                  "line_minus_median_in_sd_median": round(float(np.median((L - md) / sd)), 3),
                  "line_minus_mean_in_sd_median": round(float(np.median((L - me) / sd)), 3),
                  "share_line_closer_to_median_than_mean": round(float((np.abs(L - md) < np.abs(L - me)).mean()), 3),
                  "share_line_above_engine_median": round(float((L > md).mean()), 3),
                  "mean_engine_p_over_at_book_line": round(float(po.mean()), 4),
                  "share_engine_p_over_below_50": round(float((po < 0.5).mean()), 3)}
    out["B1_line_vs_engine"] = b1
    # B2 anytime TD
    x = [r for r in R if r["market"] == "atd"]
    imp, mod, books = [], [], []
    for r in x:
        best = None
        for q in r.get("quotes") or []:
            o = dec(q.get("over_odds"))
            if o:
                best = 1 / o if best is None else min(best, 1 / o)  # lowest implied = best price across quotes
        if best is not None and r.get("p_over") is not None:
            imp.append(best)
            mod.append(r["p_over"])
    imp, mod = np.array(imp), np.array(mod)
    if len(imp):
        out["B2_atd"] = {"n": int(len(imp)), "mean_book_implied_best_quote": round(float(imp.mean()), 4),
                         "mean_engine_p": round(float(mod.mean()), 4),
                         "ratio_of_means": round(float(imp.mean() / mod.mean()), 3),
                         "median_ratio": round(float(np.median(imp / mod)), 3),
                         "by_engine_band": {}}
        for lo, hi in [(0, 0.2), (0.2, 0.35), (0.35, 1)]:
            s = (mod >= lo) & (mod < hi)
            if s.sum():
                out["B2_atd"]["by_engine_band"][f"{lo}-{hi}"] = {
                    "n": int(s.sum()), "book": round(float(imp[s].mean()), 4), "engine": round(float(mod[s].mean()), 4)}
    # B3 juice side, from the raw line captures (two-way only; drop identical-price quotes that look like defaults)
    lines = []
    for f in ["2026-11-29_lines_1pm.json", "2026-11-29_lines_late.json"]:
        lines += json.load(open(os.path.join(ROOT, "research/plays", f)))["lines"]
    b3 = {}
    for mk in ["pass_yds", "rush_yds", "rec_yds", "receptions", "pass_td", "rush_att", "pass_att", "completions"]:
        two = [l for l in lines if l["market"] == mk and dec(l.get("over_odds")) and dec(l.get("under_odds"))]
        uniq = {(l["player"], l["line"], l["book"], l["over_odds"], l["under_odds"]) for l in two}
        two = [dict(zip(["player", "line", "book", "o", "u"], t)) for t in uniq]
        if not two:
            continue
        po = np.array([1 / dec(t["o"]) for t in two])
        pu = np.array([1 / dec(t["u"]) for t in two])
        b3[mk] = {"n_two_way": len(two), "share_equal_juice": round(float((np.abs(po - pu) < 1e-9).mean()), 3),
                  "share_over_heavier": round(float((po > pu + 1e-9).mean()), 3),
                  "share_under_heavier": round(float((pu > po + 1e-9).mean()), 3),
                  "median_overround": round(float(np.median(po + pu - 1)), 4)}
    out["B3_juice_side"] = b3
    return out


def main():
    out = {"A_engine_walkforward_2022_2025": part_a(), "A5_standin_line_mean_vs_median": part_a5(),
           "B_week12_2026_book_lines": part_b()}
    with open(os.path.join(HERE, "E1_skew_lines.json"), "w") as f:
        json.dump(out, f, indent=1)
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    sys.exit(main())
