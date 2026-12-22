"""Slate scan: every posted player line for today's games, the model's chance next to the market's, sorted.

    python -m pickcheck.scan --sport nba                        # rebounds, every game today (1 credit per game)
    python -m pickcheck.scan --sport nba --stats pts,reb,ast    # 1 credit per stat per game
    python -m pickcheck.scan --sport nfl --stats pass_yds,rush_yds,rec_yds,rec
    python -m pickcheck.scan --sport nba --max-credits 6        # stop pulling after 6 credits

For each player it takes the line most books post, the median no-vig chance across those books, and runs the model at
that same line. Then it lists:
  * where model and market lean the SAME way, strongest first (by the 0.25 model / 0.75 market blend);
  * where they are 10+ points apart: warnings, not edges (real-line tests found the model alone doesn't beat books),
    usually a sign of news the model hasn't seen (injury, role change, minutes limit) or a stale line.
Players failing a check (Out on the injury report, etc.) are skipped and listed. Every pull is logged as a snapshot.
Chances only (owner's rule: no EV or value talk).
"""
from __future__ import annotations

import argparse
import json
import re
import statistics
import sys
from datetime import datetime, timedelta, timezone

from . import books as BK
from . import odds as O
from . import teams as T
from .common import ROOT, american_to_prob
from .pricing import blend, devig

GAP_WARN = 0.10
GAME_RE = re.compile(r"\b([A-Z]{2,4}) @ ([A-Z]{2,4})\b")


def _snapshot_multi(sport, ev, d):
    by = {}
    for b in d.get("bookmakers", []):
        for m in b.get("markets", []):
            by.setdefault(m["key"], []).append(dict(key=b["key"], title=b["title"], markets=[m]))
    for mk, books in by.items():
        O._snapshot(sport, ev, mk, dict(bookmakers=books))


def _lines(d, market):
    """{player: (consensus line, median no-vig over chance, n books)} from one event response."""
    per = {}
    for b in d.get("bookmakers", []):
        if b["title"] in O.EXCHANGES:
            continue
        for m in b.get("markets", []):
            if m["key"] != market:
                continue
            outs = m["outcomes"]
            for o in outs:
                if o["name"].lower() not in ("over", "yes"):
                    continue
                u = [x for x in outs if x.get("description") == o.get("description") and x["name"].lower() in ("under", "no")
                     and x.get("point") == o.get("point")]
                if not u:
                    continue
                s = american_to_prob(o["price"]) + american_to_prob(u[0]["price"])
                if not (0.97 <= s <= 1.2):
                    continue
                per.setdefault(o.get("description", ""), []).append((o.get("point"), devig(american_to_prob(o["price"]), american_to_prob(u[0]["price"]))))
    out = {}
    for name, v in per.items():
        lines = [ln for ln, _ in v if ln is not None]
        if not lines:
            continue
        cons = statistics.mode(lines)
        f = [p for ln, p in v if ln == cons]
        out[name] = (cons, statistics.median(f), len(f))
    return out


VOL = {"pass_yds": "mu_att", "rush_yds": "mu_car", "rec_yds": "mu_tgt", "rec": "mu_tgt"}


def _expected(sport, stat, cap):
    """What the model expected on this line, saved with it so a miss can be explained the day after: the projection, and
    the minutes (NBA) or the pass attempts, carries or targets (NFL)."""
    try:
        if sport == "nba":
            return dict(mean=round(float(cap["sims"][stat].mean()), 2), min_proj=round(float(cap["mins"].mean()), 1))
        return dict(mean=round(float(cap["sm"].mean()), 2), min_proj=round(float(cap["r"][VOL[stat]]), 1))
    except (KeyError, TypeError, ValueError):
        return {}


def scan(sport, stats, hours=24.0, max_credits=12, date=None, spreads=None, on_row=None):
    """spreads: {event id: {team abbr: line}} - the book's spread per game, used by the NBA minutes model (blowout risk);
    on_row(row, verdict, capture): called for every checked line; capture is the NBA model's internals (projection
    simulations, minutes, notes) for that check, None for NFL. Both are optional (the Pro board uses them)."""
    from . import lean as LN
    from .common import OVERRIDES
    PRm = None
    if sport == "nba":
        from .nba.props import check_prop
        from .nba import props as PRm
    elif sport == "nfl":
        from .nfl.props import check_prop
        from .nfl import props as PRm
    else:
        raise SystemExit("scan covers NBA and NFL player props")
    markets = [O.MARKET[sport][s] for s in stats]
    now = datetime.now(timezone.utc)
    evs = [e for e in O.events(sport)
           if now < datetime.fromisoformat(e["commence_time"].replace("Z", "+00:00")) <= now + timedelta(hours=hours)]
    rows, skipped, notes, spent, left = [], [], [], 0, None
    for ev in sorted(evs, key=lambda e: e["commence_time"]):
        cost = len(markets)
        url = f"{O.API}/sports/{O.SPORT[sport]}/events/{ev['id']}/odds"
        params = {"regions": "us", "markets": ",".join(markets), "oddsFormat": "american"}
        if spent + cost > max_credits and not O.is_cached(url, params):     # cached answers are free
            notes.append(f"skipped {ev['away_team']} @ {ev['home_team']}: credit cap {max_credits} reached")
            continue
        try:
            d, l, fresh = O._get(url, params)
        except RuntimeError as e:
            notes.append(f"{ev['away_team']} @ {ev['home_team']}: {e}")
            continue
        if fresh:
            spent += cost
            left = l
            _snapshot_multi(sport, dict(id=ev["id"], commence_time=ev["commence_time"], home_team=ev["home_team"],
                                        away_team=ev["away_team"]), d)
        game = f"{ev['away_team']} @ {ev['home_team']}"
        ev_teams = {T.find(sport, ev["home_team"]), T.find(sport, ev["away_team"])}
        had_spread, prev_spread = "spread" in OVERRIDES, OVERRIDES.get("spread")
        if spreads and spreads.get(ev["id"]):
            OVERRIDES["spread"] = spreads[ev["id"]]
        try:
            for stat, mk in zip(stats, markets):
                every = BK.from_event(d, mk)           # each book's own number, kept with the line
                for name, (line, p_mkt, n) in _lines(d, mk).items():
                    if stat == "atd":
                        continue
                    PRm.CAPTURE = {}
                    try:
                        with LN.off():            # raw chances here: the lean is measured on the whole slate, below
                            v = check_prop(name, stat, "over", line, date=date)
                        cap = dict(PRm.CAPTURE) if PRm.CAPTURE else None
                    except (Exception, SystemExit) as e:      # player not in the data, etc.
                        skipped.append(f"{name} {stat}: {str(e)[:80]}")
                        continue
                    finally:
                        PRm.CAPTURE = None
                    gm = GAME_RE.search(v.game or "")
                    if None not in ev_teams and gm and {gm.group(1), gm.group(2)} != ev_teams:
                        skipped.append(f"{name} {stat}: the model looked at {v.game}, not this game")
                        continue
                    fails = [c.text for c in v.checks if c.level == "fail"]
                    if fails:
                        skipped.append(f"{name} {stat} {line:g}: {fails[0][:90]}")
                        continue
                    p_mod = v.p_decided
                    row = dict(game=game, start=ev["commence_time"], player=name, stat=stat, line=line, books=n, market=p_mkt, model=p_mod,
                               blend=blend(p_mod, p_mkt), gap=p_mod - p_mkt)
                    row.update(_expected(sport, stat, cap))
                    row.update(every.get(name) or {})
                    rows.append(row)
                    if on_row is not None:
                        on_row(row, v, cap if sport == "nba" else None)
        finally:
            if had_spread:
                OVERRIDES["spread"] = prev_spread
            else:
                OVERRIDES.pop("spread", None)
    leans = LN.measure(sport, rows, now)
    for r in rows:
        LN.restate(r, leans)
    if rows:
        LN.save(sport, leans)
    out = dict(sport=sport, at=now.isoformat(timespec="seconds"), rows=rows, skipped=skipped, notes=notes, lean=leans,
               credits_spent=spent, credits_left=left)
    p = ROOT / "logs" / "scans" / f"{sport}_{now:%Y%m%d_%H%M}.json"      # committed: graded later by pickcheck.grade
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(out, indent=1))
    out["file"] = str(p)
    return out


def render(res, top=15):
    L = [f"SCAN  {res['sport'].upper()}  {len(res['rows'])} player lines checked  ({res['credits_spent']} credits; "
         f"left: {res['credits_left'] if res['credits_left'] is not None else 'n/a (cached)'})"]
    if res["rows"]:
        gaps = [r["gap"] for r in res["rows"]]
        below = sum(g < 0 for g in gaps)
        L.append(f"OVERALL  model minus market on the over side: average {statistics.mean(gaps) * 100:+.1f} pts "
                 f"(model below the market on {below} of {len(gaps)} lines). A one-sided average is a calibration gap at real "
                 f"lines, not {len(gaps)} separate leans; grade it with python -m pickcheck.grade --scans")
    agree = []
    for r in res["rows"]:
        side = "over" if r["blend"] >= 0.5 else "under"
        pm, pk, pb = (r["model"], r["market"], r["blend"]) if side == "over" else (1 - r["model"], 1 - r["market"], 1 - r["blend"])
        if pm >= 0.5 and pk >= 0.5:
            agree.append((pb, side, pm, pk, r))
    agree.sort(key=lambda x: -x[0])
    L.append("")
    L.append("MODEL AND MARKET LEAN THE SAME WAY (strongest first; blend = 0.25 model + 0.75 market)")
    for pb, side, pm, pk, r in agree[:top]:
        L.append(f"  {pb:5.1%}  {r['player']} {side} {r['line']:g} {r['stat']}  (model {pm:.0%}, market {pk:.0%}, {r['books']} books)  [{r['game']}]")
    if not agree:
        L.append("  none")
    warn = sorted([r for r in res["rows"] if abs(r["gap"]) >= GAP_WARN], key=lambda r: -abs(r["gap"]))
    L.append("")
    L.append("10+ POINTS APART (warnings, not edges: check news, minutes and role before trusting either number)")
    for r in warn[:top]:
        side = "over" if r["gap"] > 0 else "under"
        L.append(f"  {r['player']} {r['stat']} {r['line']:g}: model {r['model']:.0%} over vs market {r['market']:.0%} "
                 f"({r['gap'] * 100:+.0f} pts; the model leans {side})  [{r['game']}]")
    if not warn:
        L.append("  none")
    if res["skipped"]:
        L.append("")
        L.append(f"SKIPPED ({len(res['skipped'])}): " + "; ".join(res["skipped"][:12]) + (" ..." if len(res["skipped"]) > 12 else ""))
    for n in res["notes"]:
        L.append(f"NOTE  {n}")
    L.append(f"Saved: {res['file']}")
    return "\n".join(L)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--sport", choices=["nba", "nfl"], required=True)
    ap.add_argument("--stats", default=None, help="comma-separated pickcheck stat keys (NBA default reb: points lines sit near 50/50 and never make a YES; NFL default pass_yds,rush_yds,rec_yds,rec)")
    ap.add_argument("--hours", type=float, default=24.0, help="games starting within this many hours")
    ap.add_argument("--max-credits", type=int, default=12)
    ap.add_argument("--top", type=int, default=15)
    a = ap.parse_args(argv)
    stats = a.stats.split(",") if a.stats else (["reb"] if a.sport == "nba" else ["pass_yds", "rush_yds", "rec_yds", "rec"])
    for s in stats:
        if s not in O.MARKET[a.sport]:
            raise SystemExit(f"unknown stat {s}; options: {sorted(O.MARKET[a.sport])}")
    res = scan(a.sport, stats, a.hours, a.max_credits)
    print(render(res, a.top))
    return 0


if __name__ == "__main__":
    sys.exit(main())
