"""python -m pickcheck "Lions -3 vs Bears"          -> verdict + the data behind it
python -m pickcheck "Jokic over 27.5 points" --date 2026-11-28
python -m pickcheck --sport nfl --market spread --team DET --opp CHI --line -3
Add --json for machine-readable output."""
from __future__ import annotations

import argparse
import json
import sys

from .parse import parse
from .report import render


def dispatch(p: dict, date=None):
    sport = p.get("sport")
    if p.get("error"):
        raise SystemExit(p["error"])
    if sport == "nfl":
        if p["market"] == "prop":
            from .nfl.props import check_prop
            return check_prop(p["player"], p["stat"], p["side"], p["line"], date=date)
        from .nfl.check import check_game
        from . import teams as T
        team = p["team"] if p["team"] in T.NFL else T.find("nfl", p["team"])
        opp = p.get("opp") and (p["opp"] if p["opp"] in T.NFL else T.find("nfl", p["opp"]))
        return check_game(p["market"], team, line=p.get("line"), side=p.get("side"), opp=opp, date=date)
    if sport == "nba":
        if p["market"] == "prop":
            from .nba.props import check_prop
            return check_prop(p["player"], p["stat"], p["side"], p["line"], date=date)
        from .nba.check import check_game
        return check_game(p["market"], p["team"], line=p.get("line"), side=p.get("side"), opp=p.get("opp"), date=date)
    if sport == "nhl":
        if p["market"] == "prop":
            from .nhl.check import check_prop
            return check_prop(p["player"], p["stat"], p["side"], p["line"], date=date)
        from .nhl.check import check_game
        return check_game(p["market"], p["team"], line=p.get("line"), side=p.get("side"), opp=p.get("opp"), date=date)
    if sport == "mlb":
        if p["market"] == "prop":
            from .mlb.check import check_prop
            return check_prop(p["player"], p["stat"], p["side"], p["line"], date=date)
        from .mlb.check import check_game
        return check_game(p["market"], p["team"], line=p.get("line"), side=p.get("side"), opp=p.get("opp"), date=date)
    if sport == "soccer":
        if p.get("market") == "prop":
            from .soccer.players import check_prop
            return check_prop(p["player"], p["stat"], p["side"], p["line"], date=date)
        from .soccer.check import check_match
        return check_match(p["market"], p["team"], p.get("opp"), line=p.get("line"), side=p.get("side"), date=date)
    raise SystemExit(f"Sport not supported: {sport}")


def main(argv=None):
    ap = argparse.ArgumentParser(prog="pickcheck", description="Yes/no on a pick, with the data behind it.")
    ap.add_argument("pick", nargs="?", help='the pick in plain words, e.g. "Lions -3 vs Bears"')
    ap.add_argument("--sport"); ap.add_argument("--market"); ap.add_argument("--team"); ap.add_argument("--opp")
    ap.add_argument("--player"); ap.add_argument("--stat"); ap.add_argument("--side"); ap.add_argument("--line", type=float)
    ap.add_argument("--date", help="game date YYYY-MM-DD (default: the next game)")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--parse-only", action="store_true", help="show how the pick was read, then stop")
    a = ap.parse_args(argv)
    if a.pick:
        p = parse(a.pick, a.sport)
        for k in ("market", "team", "opp", "player", "stat", "side", "line"):
            if getattr(a, k) is not None:
                p[k] = getattr(a, k)
    else:
        p = dict(sport=a.sport, market=a.market or ("prop" if a.player else None), team=a.team, opp=a.opp,
                 player=a.player, stat=a.stat, side=a.side, line=a.line)
    if a.parse_only:
        print(json.dumps(p, indent=1))
        return
    v = dispatch(p, a.date)
    if a.json:
        print(json.dumps(v.to_dict(), indent=1, default=str))
    else:
        print(render(v))


if __name__ == "__main__":
    sys.exit(main())
