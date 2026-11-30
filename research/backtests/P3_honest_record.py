"""Phase 3 (nfl-scout): an honest record line for NFL prop verdicts, from the real-line harness rows
(research/backtests/P3_realline_rows.csv: the live system's chance vs the books' no-vig chance at REAL 2026 lines).
Writes pickcheck/calibration/nfl_reallines.json, which nfl/props.py shows under the stand-in record.
python research/backtests/P3_honest_record.py"""
import json, sys
import numpy as np, pandas as pd
sys.path.insert(0, ".")
from pickcheck.common import save_cal

D = pd.read_csv("research/backtests/P3_realline_rows.csv")
D = D[(D.status == "ok") & D.primary & D.p_b.notna() & D.p_market.notna() & D.actual.notna()]
D = D[D.actual != D.line]
D["y"] = (D.actual > D.line).astype(float)
NAME = {"rec": "receptions", "recyd": "receiving yards"}
out = {}
for mk, x in D.groupby("mk"):
    parts = []
    stats = {}
    for ds, z in x.groupby("dataset"):
        bm, bk = float(((z.p_b - z.y) ** 2).mean()), float(((z.p_market - z.y) ** 2).mean())
        side = np.where(z.p_b >= 0.6, z.y == 1, np.where(z.p_b <= 0.4, z.y == 0, np.nan))
        s = pd.Series(side).dropna()
        stats[ds] = dict(n=len(z), games=int(z.game_id.nunique()), brier_model=round(bm, 4), brier_market=round(bk, 4), n60=len(s), hit60=round(float(s.mean()), 3) if len(s) else None)
        label = "closing lines" if ds == "close" else "mid-week lines"
        parts.append(f"{label} (2026, {len(z)} props): Brier {bm:.3f} vs {bk:.3f} for the books' no-vig price; its 60%+ calls hit {s.mean():.0%} (n={len(s)})")
    out[mk] = dict(stats=stats, text=f"At REAL sportsbook lines the model has not beaten the books on {NAME[mk]}: " + "; ".join(parts) +
                   ". Treat the chance as a second opinion next to the market's, not an edge on its own.")
out["_default"] = dict(text="Not yet measured at real sportsbook lines for this market. Where it has been (receptions and receiving yards, 2026), "
                            "the model did no better than the books' no-vig price, so treat its chance as a second opinion, not an edge.")
save_cal("nfl_reallines", out)
print(json.dumps(out, indent=1))
