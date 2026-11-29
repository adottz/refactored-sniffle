"""Turn priced lines (research/plays_run.py output) into the plays card numbers, using the PROVISIONAL rules below.

PROVISIONAL RULES (2026-11-29; no market-line backtest exists yet, so none of this is validated):
1. Markets: only the ones the system validates (passing, rushing, receiving yards, receptions, anytime TD; from Nov 29
   also pass attempts, completions and rushing attempts, walk-forward tested in research/backtests/P3_count_markets.py).
2. Prices: two-way quotes from a named sportsbook or exchange, or the Sharp Football "consensus" table (DK/FD/MGM/
   Fanatics/Caesars) for the fair price only. Excluded: unnamed books, pick'em apps, and the Statz rows (their near-uniform
   -116/-116 looks like a default, not a book price).
3. Fair chance: power-method de-vig of each two-way quote, median across quotes.
4. Blend: the model hasn't been tested against book lines, and on game lines the closing line beat it outright, so the
   play decision uses a 50/50 log-odds blend of the model and the no-vig market (W_MODEL). The model's raw chance is shown too.
5. Threshold: expected value at the best named price, using the blended chance, of at least +3% (EV_MIN). At -110 both
   sides that needs a model chance of about 60%, the owner's existing YES bar.
6. Big disagreements: |model - fair| > 12 points (WARN) is treated as "the model is probably missing something" and is
   not played unless verified news explains it in the model's favour.
7. Stakes: quarter Kelly on the blended chance, capped at 1.0 unit per play (1 unit = 1% of bankroll) and 2 units per
   game; plays on the same team in the same direction are halved for correlation.

python research/plays_card.py research/plays/2026-11-29_priced_early.json [more priced files...]
"""
from __future__ import annotations

import json
import math
import sys
from collections import defaultdict

W_MODEL, EV_MIN, WARN, KELLY, CAP_PLAY, CAP_GAME = 0.5, 0.03, 0.12, 0.25, 1.0, 2.0
VALID = {"pass_yds", "rush_yds", "rec_yds", "rec", "atd", "pass_att", "completions", "rush_att"}
BAD_BOOK = ("unknown", "statz", "prizepicks", "underdog", "pick'em", "pick-em", "dfs")


def logit(p):
    p = min(max(p, 1e-6), 1 - 1e-6)
    return math.log(p / (1 - p))


def inv(x):
    return 1 / (1 + math.exp(-x))


def dec(odds):
    t = str(odds or "").strip().replace("−", "-").upper()
    if t in ("EVEN", "EV"):
        return 2.0
    try:
        o = float(t)
    except ValueError:
        return None
    if abs(o) < 100:
        return None
    return 1 + (o / 100 if o > 0 else 100 / -o)


def good_book(b):
    b = (b or "").lower()
    return b and not any(k in b for k in BAD_BOOK)


def card(rows):
    out = []
    for r in rows:
        if r["market"] not in VALID:
            continue
        qs = [q for q in r["quotes"] if q.get("fair_over_power") is not None and (good_book(q["book"]))]
        if not qs:
            continue
        fair = sorted(q["fair_over_power"] for q in qs)[len(qs) // 2] if len(qs) % 2 else \
            sum(sorted(q["fair_over_power"] for q in qs)[len(qs) // 2 - 1:len(qs) // 2 + 1]) / 2
        pm = r["p_over"]
        pb = inv(W_MODEL * logit(pm) + (1 - W_MODEL) * logit(fair))
        for side in ("over", "under"):
            key = "over_odds" if side == "over" else "under_odds"
            named = [(dec(q[key]), q) for q in r["quotes"] if good_book(q["book"]) and q["book"].lower() != "consensus" and dec(q[key])]
            cons = [(dec(q[key]), q) for q in r["quotes"] if (q["book"] or "").lower() == "consensus" and dec(q[key])]
            pool = named or cons
            if not pool:
                continue
            d, q = max(pool, key=lambda t: t[0])
            batch = max((z.get("batch") or "" for z in r["quotes"] if good_book(z["book"])), key=lambda b: {"refresh": 2, "late": 2, "early": 1}.get(b, 0), default=None)
            p_m = pm if side == "over" else 1 - pm
            p_f = fair if side == "over" else 1 - fair
            p_b = pb if side == "over" else 1 - pb
            ev_b = p_b * d - 1
            k = max(0.0, (p_b * d - 1) / (d - 1)) * KELLY
            out.append(dict(name=r["system_name"].replace(" over ", f" {side} "), player=r["player"], team=r.get("team"), opp=r.get("opp"),
                            game=r["game"], market=r["market"], line=r["line"], side=side, batch=batch, best_odds=q[key], book=q["book"] if named else "consensus (books not separated)",
                            captured=q.get("source_published"), p_model=round(p_m, 3), p_fair=round(p_f, 3), edge=round(p_m - p_f, 3), p_blend=round(p_b, 3),
                            ev_model=round(p_m * d - 1, 3), ev_blend=round(ev_b, 3), kelly_q=round(k, 4), stake=round(min(CAP_PLAY, 100 * k), 2),
                            warn=abs(p_m - p_f) > WARN, play=(ev_b >= EV_MIN and abs(p_m - p_f) <= WARN), owner_verdict="YES" if p_m >= 0.60 else "NO",
                            mean=r.get("mean"), median=r.get("median"), notes=r.get("notes"), adjustments=r.get("adjustments"), fails=r.get("fails")))
    # one side per prop line: keep the better blended EV
    best = {}
    for x in out:
        k = (x["player"], x["market"], x["line"])
        if k not in best or x["ev_blend"] > best[k]["ev_blend"]:
            best[k] = x
    # one line per player-market: the line from the newest batch with a usable quote (refresh beats early), so a stale
    # line can't be picked just because its EV looks better
    rank = {"refresh": 2, "late": 2, "early": 1, None: 0}
    cur = {}
    for x in best.values():
        k = (x["player"], x["market"])
        r_ = rank.get(x.get("batch"), 0)
        if k not in cur or r_ > cur[k][0]:
            cur[k] = (r_, [x])
        elif r_ == cur[k][0]:
            cur[k][1].append(x)
    current = [x for _, xs in cur.values() for x in xs]
    for x in best.values():
        x["current_line"] = x in current
    plays = [x for x in current if x["play"] and not x["fails"]]
    pm_best = {}
    for x in plays:
        k = (x["player"], x["market"])
        if k not in pm_best or x["ev_blend"] > pm_best[k]["ev_blend"]:
            pm_best[k] = x
    plays = list(pm_best.values())
    # correlation: same team + same direction (overs with overs) -> halve
    grp = defaultdict(list)
    for x in plays:
        grp[(x["team"], x["side"])].append(x)
    for v in grp.values():
        if len(v) > 1:
            for x in v:
                x["stake"] = round(x["stake"] / 2, 2); x["correlated"] = True
    # per-game cap
    gm = defaultdict(list)
    for x in plays:
        gm[x["game"]].append(x)
    for v in gm.values():
        tot = sum(x["stake"] for x in v)
        if tot > CAP_GAME:
            for x in v:
                x["stake"] = round(x["stake"] * CAP_GAME / tot, 2)
    return sorted(best.values(), key=lambda x: -x["ev_blend"]), sorted(plays, key=lambda x: -x["ev_blend"])


def main():
    rows = []
    for f in sys.argv[1:]:
        rows += json.load(open(f))["rows"]
    allx, plays = card(rows)
    print(f"{len(allx)} priced props with a usable two-way quote; {len(plays)} clear the provisional threshold")
    print("\nPLAYS")
    for x in plays:
        print(f"  {x['name']:46} {x['best_odds']:>5} {x['book'][:22]:22} model {x['p_model']:.3f} fair {x['p_fair']:.3f} blend {x['p_blend']:.3f} "
              f"EV(blend) {x['ev_blend']:+.3f} stake {x['stake']}u{' (corr)' if x.get('correlated') else ''}")
    print("\nWARNINGS (model vs market > 12 points)")
    for x in allx:
        if x["warn"]:
            print(f"  {x['name']:46} model {x['p_model']:.3f} fair {x['p_fair']:.3f} edge {x['edge']:+.3f}  [{x.get('batch')}{'' if x.get('current_line') else ', superseded line'}]")
    print("\nOTHER POSITIVE-EV(blend) LINES NOT PLAYED (near misses or superseded lines)")
    for x in allx:
        if not x["warn"] and x["ev_blend"] >= 0 and not (x in plays):
            print(f"  {x['name']:46} {x['best_odds']:>5} model {x['p_model']:.3f} fair {x['p_fair']:.3f} EV(blend) {x['ev_blend']:+.3f}  [{x.get('batch')}{'' if x.get('current_line') else ', superseded line'}]")
    json.dump(dict(rules=dict(W_MODEL=W_MODEL, EV_MIN=EV_MIN, WARN=WARN, KELLY=KELLY, CAP_PLAY=CAP_PLAY, CAP_GAME=CAP_GAME), all=allx, plays=plays),
              open(sys.argv[1].replace(".json", "_card.json"), "w"), indent=1, default=str)


if __name__ == "__main__":
    main()
