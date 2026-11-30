"""Grade the 2026 week 12 Sunday slate (nfl-scout): the posted plays in research/bets_log.csv, and every two-way priced
line in research/plays/2026-11-29_priced_1pm.json and _priced_late.json (model chance vs the no-vig market chance).
Actuals: nflverse weekly player stats 2026 (refreshed if older than 12 h). Pushes excluded from Brier and over/under rates.
python research/backtests/W12_market_grade.py  ->  research/backtests/W12_market_grade.json (and fills bets_log.csv results)
"""
import csv
import json
import os
import re
import sys
import time
import unicodedata

import numpy as np
import pandas as pd

sys.path.insert(0, ".")
from pickcheck.common import download, path  # noqa: E402
from pickcheck.nfl import data as ND  # noqa: E402

S, WK = 2026, 12
COL = {"pass_yds": "passing_yards", "rush_yds": "rushing_yards", "rec_yds": "receiving_yards", "rec": "receptions",
       "pass_att": "attempts", "completions": "completions", "rush_att": "carries"}
BAD = ("unknown", "statz", "prizepicks", "underdog", "pick")


def norm(s):
    s = unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"\b(jr|sr|ii|iii|iv)\b\.?", "", s)
    return re.sub(r"[^a-z]", "", s)


def stats():
    p = path("nfl", f"stats_player_week_{S}.parquet")
    if os.path.exists(p) and time.time() - os.path.getmtime(p) > 12 * 3600:
        os.remove(p)
    p = download(f"{ND.BASE}/stats_player/stats_player_week_{S}.parquet", p, 12.0)
    W = pd.read_parquet(p)
    W = W[(W.week == WK) & (W.season_type == "REG")].copy()
    W["key"] = W.player_display_name.map(norm)
    return W


def main():
    W = stats()
    teams = sorted(W.team.unique())
    print(f"week {WK} stats rows {len(W)}, teams {len(teams)}: {teams}")
    look = {k: g for k, g in W.groupby("key")}
    rows = []
    for f in ("research/plays/2026-11-29_priced_1pm.json", "research/plays/2026-11-29_priced_late.json"):
        for r in json.load(open(f))["rows"]:
            mk = r["market"]
            if mk not in COL:
                continue
            q = [z for z in r["quotes"] if z.get("fair_over_power") is not None and z.get("book") and not any(b in z["book"].lower() for b in BAD)]
            g = look.get(norm(r["player"]))
            if g is None or len(g) != 1:
                rows.append(dict(name=r["system_name"], market=mk, line=r["line"], status="no stats row" if g is None else "ambiguous"))
                continue
            a = float(g[COL[mk]].iloc[0])
            res = "over" if a > r["line"] else "under" if a < r["line"] else "push"
            rows.append(dict(name=r["system_name"], player=r["player"], team=g.team.iloc[0], market=mk, line=r["line"], actual=a, result=res,
                             p_model=r["p_over"], fair=float(np.median([z["fair_over_power"] for z in q])) if q else None, status="ok"))
    D = pd.DataFrame(rows)
    ok = D[(D.status == "ok")]
    ok = ok.drop_duplicates(["player", "market", "line"])
    two = ok[ok.fair.notna() & (ok.result != "push")].copy()
    two["y"] = (two.result == "over").astype(float)
    out = dict(n_priced=len(ok), n_two_way=len(two), missing=D[D.status != "ok"][["name", "status"]].to_dict("records"))
    if len(two):
        out["two_way"] = dict(brier_model=round(float(((two.p_model - two.y) ** 2).mean()), 4), brier_market=round(float(((two.fair - two.y) ** 2).mean()), 4),
                              brier_coin=0.25, over_rate=round(float(two.y.mean()), 3),
                              model_side_won=round(float(((two.p_model > two.fair) == (two.y == 1)).mean()), 3),
                              by_market={m: dict(n=len(x), over_rate=round(float(x.y.mean()), 3), brier_model=round(float(((x.p_model - x.y) ** 2).mean()), 4),
                                                 brier_market=round(float(((x.fair - x.y) ** 2).mean()), 4)) for m, x in two.groupby("market")})
        big = two[(two.p_model - two.fair).abs() > 0.12]
        out["gap_over_12"] = dict(n=len(big), model_side_won=round(float(((big.p_model > big.fair) == (big.y == 1)).mean()), 3) if len(big) else None)
    allx = ok[ok.result != "push"]
    out["all_priced_over_rate"] = round(float((allx.result == "over").mean()), 3) if len(allx) else None
    out["rows"] = ok.to_dict("records")
    # bets log
    p = "research/bets_log.csv"
    B = list(csv.reader(open(p)))
    h = B[0]
    for b in B[1:]:
        if b[h.index("run_date")] != "2026-11-29":
            continue
        g = look.get(norm(b[h.index("player")]))
        mk = b[h.index("market")]
        if g is None or mk not in COL:
            continue
        a = float(g[COL[mk]].iloc[0]); L = float(b[h.index("line")]); side = b[h.index("side")]
        won = (a > L) if side == "over" else (a < L)
        b[h.index("actual")] = f"{a:g}"
        b[h.index("result")] = "push" if a == L else ("won" if won else "lost")
        b[h.index("graded_at")] = time.strftime("%Y-%m-%d %H:%M UTC", time.gmtime())
        b[h.index("graded_source")] = "nflverse stats_player_week_2026 (week 12)"
    csv.writer(open(p, "w", newline="")).writerows(B)
    json.dump(out, open("research/backtests/W12_market_grade.json", "w"), indent=1, default=str)
    print(json.dumps({k: v for k, v in out.items() if k != "rows"}, indent=1, default=str))


if __name__ == "__main__":
    main()
