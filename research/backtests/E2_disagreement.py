"""E2: how far does the model sit from the no-vig market on real week-12 prop quotes, and what blend weight does that imply?

Reads the week-12 priced files written by research/plays_run.py (research/plays/2026-11-29_priced_{early,1pm,late}.json).
Those hold, per prop, the production model's P(over) and the de-vigged (power method) P(over) for every two-way quote
the intel sweep found. Nothing here uses outcomes (the games had not been played when this ran).

Outputs research/backtests/E2_disagreement.json:
1. Spread of (model - fair) for two-way yardage/reception props with a named-book or consensus fair price.
2. Cross-book spread of the fair P(over) on props quoted by 2+ named books at the same line (a rough floor on how noisy a
   single market price is; quotes were captured at different times, so it also carries timing noise: an upward bias).
3. A precision-weighted blend weight w_model = s_mkt^2 / var(model - fair), assuming model error and market error are
   independent and the market error SD is about the cross-book SD. This is a back-of-envelope number, not a backtest.

python -I research/backtests/E2_disagreement.py   (run from the repo root)
"""
from __future__ import annotations

import json
import math
import os
import statistics as st

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
FILES = [os.path.join(ROOT, "research", "plays", f"2026-11-29_priced_{b}.json") for b in ("early", "1pm", "late")]
TWO_WAY = {"pass_yds", "rush_yds", "rec_yds", "rec"}
BAD = ("unknown", "statz", "prizepicks", "underdog", "pick'em", "pick-em", "dfs")


def named(book):
    b = (book or "").lower()
    return bool(b) and not any(k in b for k in BAD) and not b.startswith("consensus")


def main():
    seen = {}
    for f in FILES:
        for r in json.load(open(f))["rows"]:
            if r["market"] not in TWO_WAY:
                continue
            key = (r["player"], r["market"], r["line"])
            seen[key] = r                      # later batches overwrite earlier ones (latest quotes win)
    diffs, diffs_named, xbook, rows_out = [], [], [], []
    for key, r in seen.items():
        qs = [q for q in r["quotes"] if q.get("fair_over_power") is not None]
        nq = [q for q in qs if named(q["book"])]
        cons = [q for q in qs if (q["book"] or "").lower().startswith("consensus")]
        pool = nq or cons
        if not pool:
            continue
        fair = st.median(q["fair_over_power"] for q in pool)
        d = r["p_over"] - fair
        diffs.append(d)
        if nq:
            diffs_named.append(d)
        books = {}
        for q in nq:
            books.setdefault(q["book"].split(" (")[0].strip().lower(), q["fair_over_power"])
        if len(books) >= 2:
            xbook.append(st.pstdev(books.values()) * math.sqrt(len(books) / (len(books) - 1)))
        rows_out.append({"player": key[0], "market": key[1], "line": key[2], "p_model": r["p_over"], "fair": round(fair, 4),
                         "n_named_books": len(books)})

    def summ(x):
        if not x:
            return None
        a = [abs(v) for v in x]
        return {"n": len(x), "mean": round(st.mean(x), 4), "sd": round(st.pstdev(x), 4),
                "mean_abs": round(st.mean(a), 4), "share_abs_gt_0.05": round(sum(v > 0.05 for v in a) / len(a), 3),
                "share_abs_gt_0.10": round(sum(v > 0.10 for v in a) / len(a), 3),
                "share_abs_gt_0.12": round(sum(v > 0.12 for v in a) / len(a), 3)}

    out = {"model_minus_fair_all": summ(diffs), "model_minus_fair_named_books": summ(diffs_named)}
    if xbook:
        s_mkt = math.sqrt(st.mean(v * v for v in xbook))
        out["cross_book_sd_of_fair"] = {"n_props": len(xbook), "rms_sd": round(s_mkt, 4), "median_sd": round(st.median(xbook), 4)}
        for name, x in (("all", diffs), ("named", diffs_named)):
            if x:
                v = st.mean(d * d for d in x)
                w = (s_mkt ** 2) / v
                out[f"implied_w_model_{name}"] = {"var_model_minus_fair": round(v, 5), "w_model": round(w, 3),
                                                  "w_model_if_market_sd_doubled": round(min(1.0, 4 * s_mkt ** 2 / v), 3)}
    # Anytime TD (one-way quotes): compare the model with the exchange price (Novig, ProphetX, DraftKings exchange), whose
    # 'yes' price carries only a small commission, and measure how far sportsbooks' implied chances sit from it.
    atd = {}
    for f in FILES:
        for r in json.load(open(f))["rows"]:
            if r["market"] == "atd":
                atd[r["player"]] = r
    EXCH = ("novig", "prophetx", "dkex", "exchange")
    a_diff, book_gap = [], []
    for name, r in atd.items():
        ex, bk = [], []
        for q in r["quotes"]:
            b = (q["book"] or "").lower()
            if q.get("p_over_implied") is None or not named(q["book"]):
                continue
            (ex if any(k in b for k in EXCH) else bk).append(q["p_over_implied"])
        if ex:
            pe = st.median(ex)
            a_diff.append(r["p_over"] - pe)
            book_gap.extend(p - pe for p in bk)
    out["atd_model_minus_exchange"] = summ(a_diff)
    out["atd_sportsbook_minus_exchange_implied"] = summ(book_gap)
    out["note"] = ("w_model = s_mkt^2 / E[(model - fair)^2]: the precision weight a model deserves if its error and the "
                   "market's error are independent and the market's error SD is about the cross-book SD. Rough; no outcomes used. "
                   "ATD: exchange implied chance (with its small commission) is the reference; sportsbook gaps include their margin.")
    out["rows"] = rows_out
    path = os.path.join(ROOT, "research", "backtests", "E2_disagreement.json")
    json.dump(out, open(path, "w"), indent=1)
    print(json.dumps({k: v for k, v in out.items() if k != "rows"}, indent=1))


if __name__ == "__main__":
    main()
