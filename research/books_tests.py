"""Do the books' different numbers hold anything? (Dec 22, 2026)      python research/books_tests.py      (about 40 s, no credits)

Every book's two-way line saved with each pull (logs/odds_snapshots.jsonl), graded from the box scores. Each number is turned
into the middle it implies (a normal spread per stat, measured on the ladders Bovada posts), so numbers at different lines
can be compared. 1) all books at any number vs only the ones at the main line: the same; 2) one book against the rest: when
a number sticks out, is the side the REST of the market favours there a good one? In the NBA, no."""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.stats import norm

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from pickcheck import grade as GR  # noqa: E402
from pickcheck.pricing import devig  # noqa: E402

STAT = {"player_points": "pts", "player_rebounds": "reb", "player_assists": "ast", "player_reception_yds": "rec_yds", "player_receptions": "rec",
        "player_rush_yds": "rush_yds", "player_pass_yds": "pass_yds"}
BIG = ["draftkings", "fanduel", "betmgm", "betrivers"]
FLAT = {"pass_yds": 62, "rush_yds": 28, "rec_yds": 26, "rec": 1.9}
rng = np.random.default_rng(3)


def lines():
    rows = []
    for ln in open(ROOT / "logs" / "odds_snapshots.jsonl"):
        s = json.loads(ln)
        if s.get("sport") in ("nba", "nfl") and s.get("market") in STAT:
            ix = {c: i for i, c in enumerate(s["cols"])}
            rows += [(s["at"], s["sport"], s["event"], s["start"], s["game"], STAT[s["market"]], r[ix["book"]], r[ix["player"]], r[ix["name"]], r[ix["point"]], r[ix["price"]])
                     for r in s["rows"]]
    d = pd.DataFrame(rows, columns="at sport event start game stat book player side line price".split()).dropna(subset=["line", "price"])
    d["p"] = np.where(d.price < 0, -d.price / (100 - d.price), 100 / (100 + d.price))
    w = d.pivot_table(index="at sport event start game stat player book line".split(), columns="side", values="p", aggfunc="last").reset_index()
    w = w[w.Over.notna() & w.Under.notna() & (w.Over + w.Under).between(.97, 1.2)].copy()
    w["q"] = [devig(a, b) for a, b in zip(w.Over, w.Under)]
    w = w[w.q.between(.05, .95)]
    w["date"] = [GR._et_date(s) for s in w.start]
    k = w[["sport", "player", "stat", "date", "game"]].drop_duplicates()
    y = []
    for r in k.itertuples():
        try:
            y.append(GR.actual(r.sport, r.player, r.stat, r.date, GR._teams_from_game(r.sport, r.game))[0] if GR._finished(et_date=r.date) else None)
        except Exception:
            y.append(None)
    return w.merge(k.assign(y=y), on=["sport", "player", "stat", "date", "game"])


def spreads(w):
    out = {}
    lad = w[w.book == "bovada"].assign(z=lambda x: norm.ppf(x.q))
    for st, x in lad.groupby("stat"):
        f = []
        for _, z in x.groupby(["at", "event", "player"]):
            z = z.drop_duplicates("line")
            if len(z) >= 3:
                b = np.polyfit(z.line, z.z, 1)
                if b[0] < 0:
                    f.append((-b[1] / b[0], -1 / b[0]))
        if len(f) >= 30:
            f = np.array(f)
            f = f[f[:, 1] < np.quantile(f[:, 1], .95)]
            out[st] = np.polyfit(np.sqrt(f[:, 0].clip(.3)), f[:, 1], 1)
    return lambda st, mu: max(.6, np.polyval(out[st], np.sqrt(max(mu, .3)))) if st in out else FLAT.get(st, 3)


if __name__ == "__main__":
    w = lines()
    sig = spreads(w)
    w = w[w.y.notna()]
    K = ["at", "sport", "event", "stat", "player"]
    rows = []
    for k, x in w.groupby(K):
        s = sig(k[3], x.line.median())
        x = x.assign(mu=x.line + s * norm.ppf(x.q), d=(x.q - .5).abs()).sort_values("d")
        b = x.groupby("book").head(3).groupby("book").mu.mean()
        main = x[x.d < .2].drop_duplicates("book")
        if len(b) < 3 or main.empty:
            continue
        cons = main.line.mode().iloc[0]
        at = main[main.line == cons].q.mean()
        for r in main.itertuples():
            mu = b.drop(r.book).mean()
            rows.append((*k, r.book, r.line, cons, at, norm.cdf((b.mean() - cons) / s), norm.cdf((mu - r.line) / sig(k[3], mu)), r.y))
    R = pd.DataFrame(rows, columns=K + "book line cons at_line every rest y".split())
    c = R.drop_duplicates(K)
    c = c[c.y != c.cons]
    for sp, x in c.groupby("sport"):
        o = (x.y > x.cons).astype(float)
        print(f"{sp}: {len(x)} main lines, Brier: books at that line {((x.at_line - o) ** 2).mean():.4f}, every book at any number {((x.every - o) ** 2).mean():.4f}")
    R = R[(R.y != R.line) & (R.line != R.cons) & R.book.isin(BIG)].copy()
    ov = R.rest >= .5
    R["p"], R["h"], R["side"] = np.where(ov, R.rest, 1 - R.rest), np.where(ov, R.y > R.line, R.y < R.line).astype(float), ov
    R = R.sort_values("p", ascending=False).drop_duplicates(K + ["side"])
    for sp, x in R.groupby("sport"):
        for lo in (.5, .55):
            z = x[x.p >= lo]
            g = z.groupby("event").h.agg(["sum", "size"]).values
            b = g[rng.integers(0, len(g), (3000, len(g)))]
            b = b[:, :, 0].sum(1) / b[:, :, 1].sum(1)
            print(f"{sp}: numbers that stick out at the four big books, the rest of the market at {lo:.0%}+ there: {len(z)} bets, should hit {z.p.mean():.0%}, did hit {z.h.mean():.0%} "
                  f"(90% range {np.quantile(b, .05):.0%}-{np.quantile(b, .95):.0%})")
