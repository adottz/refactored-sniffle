"""Price a list of NFL prop lines with the production system (read-only: no calibration or production output is written).

Input: a JSON file with {"lines": [{player, team, market, line, over_odds, under_odds, book, source_url, source_published}, ...]}
       (the format the fast-lane intel workflow returns), plus optional --out "Name, Name" for confirmed-out players.
Output: research/plays/<date>_priced.json, one row per (player, market, line) with the model's over/under chances, the
       de-vigged market chance from every book quoted, and the edge at the best price for each side.

python research/plays_run.py research/plays/2026-11-29_lines.json --date 2026-11-29
"""
from __future__ import annotations

import argparse
import contextlib
import io
import json
import math
import re
import sys
from collections import defaultdict

import numpy as np

sys.path.insert(0, ".")
from pickcheck.common import OVERRIDES, norm_name  # noqa: E402
from pickcheck.nfl import props as FP  # noqa: E402

SUFFIX = re.compile(r"\s+(jr\.?|sr\.?|ii|iii|iv)$", re.I)     # the TD tables don't carry name suffixes
MARKET = {"pass_yds": "pass_yds", "rush_yds": "rush_yds", "rec_yds": "rec_yds", "receptions": "rec", "anytime_td": "atd",
          "pass_att": "pass_att", "completions": "completions", "rush_att": "rush_att"}     # count markets added Nov 29 (Phase 3)


def american_to_prob(s):
    """Implied probability from American odds text ('-115', '+105', 'EVEN'); None if missing."""
    if s is None:
        return None
    t = str(s).strip().upper().replace("−", "-")
    if t in ("", "NONE", "N/A", "NA", "-"):
        return None
    if t in ("EVEN", "EV", "PK"):
        return 0.5
    m = re.match(r"^([+-]?\d+(?:\.\d+)?)$", t)
    if not m:
        return None
    o = float(m.group(1))
    if abs(o) < 100:
        return None
    return 100 / (o + 100) if o > 0 else -o / (-o + 100)


def american_to_decimal(s):
    p = american_to_prob(s)
    if p is None:
        return None
    o = float(str(s).strip().replace("−", "-")) if str(s).strip().upper() not in ("EVEN", "EV", "PK") else 100.0
    return 1 + (o / 100 if o > 0 else 100 / -o)


def devig(p_over, p_under, method="power"):
    """Fair over chance from both sides' implied chances. Multiplicative (proportional) and power methods; the power
    method shifts more of the margin onto the longshot, matching the favourite-longshot pattern most books show."""
    if p_over is None or p_under is None:
        return None
    if method == "mult":
        return p_over / (p_over + p_under)
    lo, hi = 0.5, 3.0          # find k with p_over^k + p_under^k = 1
    for _ in range(80):
        k = (lo + hi) / 2
        s = p_over ** k + p_under ** k
        lo, hi = (k, hi) if s > 1 else (lo, k)
    return p_over ** k


def run(lines, date, outs):
    if outs:
        OVERRIDES["out"] = {norm_name(x) for x in outs}
        OVERRIDES["out_raw"] = list(outs)
    groups = defaultdict(list)
    skipped = []
    for x in lines:
        mk = MARKET.get(str(x.get("market", "")).strip())
        if mk is None:
            skipped.append(dict(player=x.get("player"), market=x.get("market"), line=x.get("line"), why="market not modeled"))
            continue
        try:
            ln = float(x["line"])
        except Exception:
            skipped.append(dict(player=x.get("player"), market=x.get("market"), line=x.get("line"), why="no numeric line"))
            continue
        if mk == "atd":
            ln = 0.5
        groups[(SUFFIX.sub("", x["player"].strip()), mk, ln)].append(x)
    rows = []
    for (player, mk, ln), quotes in groups.items():
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                FP.CAPTURE = {}
                v = FP.check_prop(player, mk, "over", ln, date)
                cap = dict(FP.CAPTURE); FP.CAPTURE = None
        except SystemExit as e:
            FP.CAPTURE = None
            skipped.append(dict(player=player, market=mk, line=ln, why=f"system: {e}"))
            continue
        except Exception as e:
            FP.CAPTURE = None
            skipped.append(dict(player=player, market=mk, line=ln, why=f"error: {e.__class__.__name__}: {e}"))
            continue
        lose = v.p_lose if v.p_lose is not None else 1 - v.p_win - v.p_push
        p_over = v.p_win / max(v.p_win + lose, 1e-9)        # chance over, given no push
        r = dict(player=player, market=mk, line=ln, system_name=v.pick, game=v.game, p_over=round(p_over, 4), p_push=round(v.p_push, 4),
                 fails=[c.text for c in v.checks if c.level == "fail"], warns=[c.text for c in v.checks if c.level == "warn"])
        if "sm" in cap:
            sm = np.asarray(cap["sm"])
            r.update(mean=round(float(sm.mean()), 1), median=float(np.median(sm)), p10=float(np.percentile(sm, 10)), p90=float(np.percentile(sm, 90)),
                     adjustments=[f"{k} x{m:.3f}" for k, m in cap.get("xused", [])], notes=cap.get("xnotes", []), weather=cap.get("wnote"),
                     team=cap.get("team"), pos=cap.get("pos"), opp=cap.get("opp"))
        for sec, items in v.sections:
            for it in items if isinstance(items, list) else []:
                if not (isinstance(it, tuple) and len(it) == 2):
                    continue
                lab, val = it
                if isinstance(lab, str) and lab in ("Expected TDs", "Usage share (rushes + targets)", "Inside-10 share", "Team expected points", "Role"):
                    r[lab] = val
        # market side
        q = []
        for x in quotes:
            po, pu_ = american_to_prob(x.get("over_odds")), american_to_prob(x.get("under_odds"))
            q.append(dict(book=x.get("book"), over_odds=x.get("over_odds"), under_odds=x.get("under_odds"), p_over_implied=po, p_under_implied=pu_,
                          fair_over_power=None if devig(po, pu_) is None else round(devig(po, pu_), 4),
                          fair_over_mult=None if devig(po, pu_, "mult") is None else round(devig(po, pu_, "mult"), 4),
                          source_url=x.get("source_url"), source_published=x.get("source_published"), batch=x.get("batch")))
        r["quotes"] = q
        fair = [z["fair_over_power"] for z in q if z["fair_over_power"] is not None]
        r["fair_over"] = round(float(np.median(fair)), 4) if fair else None
        best = {}
        for side, key in (("over", "over_odds"), ("under", "under_odds")):
            cands = [(american_to_decimal(z[key]), z) for z in q if american_to_decimal(z[key])]
            if cands:
                d, z = max(cands, key=lambda t: t[0])
                pm = p_over if side == "over" else 1 - p_over
                best[side] = dict(odds=z[key], book=z["book"], decimal=round(d, 4), p_model=round(pm, 4),
                                  ev_per_unit=round(pm * d - 1, 4), kelly_full=round(max(0.0, (pm * d - 1) / (d - 1)), 4))
        r["best"] = best
        if r["fair_over"] is not None:
            r["edge_over"] = round(p_over - r["fair_over"], 4)
        rows.append(r)
    return rows, skipped


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("lines")
    ap.add_argument("--date", default=None)
    ap.add_argument("--out", default="")
    ap.add_argument("--save", default=None)
    a = ap.parse_args()
    L = json.load(open(a.lines))
    lines = L["lines"] if isinstance(L, dict) else L
    outs = [s.strip() for s in a.out.split(",") if s.strip()]
    rows, skipped = run(lines, a.date, outs)
    save = a.save or a.lines.replace("_lines.json", "_priced.json")
    json.dump(dict(date=a.date, outs=outs, rows=rows, skipped=skipped), open(save, "w"), indent=1, default=str)
    print(f"priced {len(rows)} props, skipped {len(skipped)} -> {save}")
    for r in sorted(rows, key=lambda r: -abs(r.get("edge_over") or 0)):
        e = r.get("edge_over")
        print(f"{r['system_name'][:44]:44} model over {r['p_over']:.3f}  fair {r['fair_over'] if r['fair_over'] is not None else '  -  '}  "
              f"edge {e:+.3f}" if e is not None else f"{r['system_name'][:44]:44} model over {r['p_over']:.3f}  (no two-sided price)")


if __name__ == "__main__":
    main()
