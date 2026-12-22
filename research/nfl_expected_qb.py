"""Who starts at quarterback next week? (Dec 22, 2026)      python research/nfl_expected_qb.py

Two sources: the schedule file's listed starter, and whoever led the passing in the team's last game. The starter is the
quarterback with the first dropback. The listing for past games is as edited after them, so it can't be scored as a
forecast; what can be: how often it is wrong even afterwards, and how well last week's players predict the next starter.
Used by pickcheck.nfl.data.expected_qb."""
import sys
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
D = ROOT / "data" / "nfl"


def table(seasons=(2024, 2025, 2026)):
    g = pd.read_csv(D / "games.csv", low_memory=False)
    rows = []
    for S in seasons:
        p = pd.read_parquet(D / f"pbp_{S}.parquet", columns=["game_id", "posteam", "play_id", "qb_dropback", "passer_id"])
        p = p[(p.qb_dropback == 1) & p.passer_id.notna()].sort_values("play_id")
        first = p.groupby(["game_id", "posteam"]).passer_id.first()
        n = p.groupby(["game_id", "posteam", "passer_id"]).size()
        top = n.reset_index(name="n").sort_values("n", ascending=False).drop_duplicates(["game_id", "posteam"]).set_index(["game_id", "posteam"]).passer_id
        for r in g[(g.season == S) & g.home_score.notna() & (g.game_type == "REG")].itertuples():
            for t, q in ((r.home_team, r.home_qb_id), (r.away_team, r.away_qb_id)):
                if (r.game_id, t) in first.index:
                    rows.append((S, r.week, t, q, first[(r.game_id, t)], top[(r.game_id, t)]))
    return pd.DataFrame(rows, columns="season week team listed first top".split())


if __name__ == "__main__":
    R = table()
    print("listed starter had the first dropback:", (R.listed == R["first"]).groupby(R.season).mean().round(3).to_dict(), "of", len(R), "team-games")
    x = R.sort_values(["team", "season", "week"])
    x["nxt"] = x.groupby(["team", "season"])["first"].shift(-1)
    y = x[x.nxt.notna()]
    print(f"next starter = last starter {(y['first'] == y.nxt).mean():.3f}; = last game's leading passer {(y.top == y.nxt).mean():.3f} (n={len(y)})")
    z = y[y["first"] != y.top]
    print(f"when those are two players (n={len(z)}): the starter starts again {(z['first'] == z.nxt).mean():.2f}, the leading passer {(z.top == z.nxt).mean():.2f}")
