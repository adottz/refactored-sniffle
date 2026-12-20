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
        if p.get("market") == "stat":
            from .soccer.stats import check_stat
            return check_stat(p["stat"], p["kind"], p["team"], p.get("opp"), line=p.get("line"), side=p.get("side", "over"), date=date)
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
    ap.add_argument("--out", help='news override: players out, comma-separated ("OG Anunoby, Jalen Brunson")')
    ap.add_argument("--minutes", type=float, help="news override: the player's expected minutes (NBA props)")
    ap.add_argument("--qb", help='news override: starting QB, e.g. "PIT=Russell Wilson" (NFL game picks)')
    ap.add_argument("--lineup", choices=["start", "bench"], help="news override: confirmed lineup for a soccer player prop")
    ap.add_argument("--source", help="where the news came from (logged with the override)")
    ap.add_argument("--odds", help='price of the pick and of the other side, American, e.g. "-115/-105": adds the market\'s no-vig chance and a blend')
    ap.add_argument("--live", action="store_true", help="pull the live price (The Odds API: 1 credit, cached 20 min) and show the market next to the model, with a ladder")
    ap.add_argument("--exchanges", action="store_true", help="with --live: also pull exchange prices (Kalshi, Novig...): +1 credit")
    ap.add_argument("--insights", action="store_true", help="NBA and NFL props: add the write-up data (who's out with/without "
                    "splits, the player's profile, the opponent's defense ranks, similar players vs this opponent, splits, talking points)")
    ap.add_argument("--spread", help='the book\'s spread for an NBA prop\'s game, e.g. "ORL -9.5" (blowout risk in the minutes); '
                                     "--live pulls it automatically")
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
    from .common import OVERRIDES, norm_name, ROOT
    if a.out:
        OVERRIDES["out_raw"] = [x.strip() for x in a.out.split(",") if x.strip()]
        OVERRIDES["out"] = {norm_name(x) for x in OVERRIDES["out_raw"]}
    if a.minutes is not None:
        OVERRIDES["minutes"] = a.minutes
    if a.qb:
        OVERRIDES["qb"] = dict(x.split("=", 1) for x in a.qb.split(";") if "=" in x)
    if a.lineup:
        OVERRIDES["lineup"] = a.lineup
    if a.spread:
        import re as _re
        from . import teams as _T
        m = _re.match(r"\s*([A-Za-z .]+?)\s*([+-]?\d+(?:\.\d+)?)\s*$", a.spread)
        ab = _T.find(p.get("sport") or "nba", m.group(1)) if m else None
        if not ab:
            raise SystemExit(f"couldn't read --spread '{a.spread}' (use a team and its line, e.g. \"ORL -9.5\")")
        OVERRIDES["spread"] = {ab: float(m.group(2))}
    v = dispatch(p, a.date)
    if a.live and not a.spread and p.get("sport") == "nba" and p.get("market") == "prop":
        # blowout risk uses the book's spread: pull it (1 credit, cached 20 min) and re-run with it
        try:
            import re as _re
            from . import odds as _O
            gm = _re.search(r"\b([A-Z]{2,4}) @ ([A-Z]{2,4})\b", v.game or "")
            if gm:
                sp = _O.lookup("nba", gm.group(2), game="spread", side=gm.group(2), opp=gm.group(1), date=a.date)
                if sp["ok"] and sp.get("common_line") is not None:
                    OVERRIDES["spread"] = {gm.group(2): float(sp["common_line"])}
                    v = dispatch(p, a.date)
        except Exception:
            pass                            # no spread: the model's own margin stands in (the report says which)
    used = bool(a.out or a.minutes is not None or a.qb or a.lineup)
    if used:
        v.sections.insert(0, ("News overrides", [("Applied", "; ".join(filter(None, [f"out: {a.out}" if a.out else "", f"minutes: {a.minutes:g}" if a.minutes is not None else "",
                                                                                        f"QB: {a.qb}" if a.qb else "", f"lineup: {a.lineup}" if a.lineup else ""]))),
                                                ("Source", a.source or "not given")]))
        import datetime as _dt
        log = ROOT / "logs" / "overrides.jsonl"
        log.parent.mkdir(exist_ok=True)
        with open(log, "a") as fh:
            fh.write(json.dumps(dict(at=_dt.datetime.now(_dt.timezone.utc).isoformat(timespec="seconds"), pick=v.pick, game=v.game, out=a.out, minutes=a.minutes,
                                     qb=a.qb, lineup=a.lineup, source=a.source, verdict=v.verdict, chance=round(v.p_decided, 4), result=None)) + "\n")
    if a.odds:
        from .pricing import market_section, implied, devig
        v.sections.append(("Market (second opinion)", market_section(v.p_decided, a.odds)))
        try:                                   # the market's chance for the pick's side: a YES needs it at 55%+
            _a, _b = (implied(x.strip()) for x in str(a.odds).split("/"))
            if _a is not None and _b is not None:
                v.market = devig(_a, _b)
        except Exception:
            pass
    elif a.live:
        from .marketview import market_view
        try:                                   # a failed price pull must never cost the verdict itself
            mv = market_view(p, v, date=a.date, exchanges=a.exchanges)
        except Exception as e:
            mv = [("Market", f"live price check failed ({type(e).__name__}: {str(e)[:160]}); the verdict above stands without it")]
        v.sections.append(("Market (live, The Odds API)", mv))
    if p.get("market") == "prop" and v.p_decided >= 0.6:      # a kind of pick that keeps losing on close lines: YES paused
        try:
            from .common import load_cal
            K = load_cal("kinds") or {}
            sd = "over" if str(p.get("side") or "over") in ("over", "yes") else "under"
            hit = next((x for x in K.get("paused", []) if x[0] == p.get("sport") and x[1] == p.get("stat") and x[2] == sd), None)
            if hit:
                from .common import Check
                v.checks.append(Check("fail", f"YES is paused for {p['sport'].upper()} {p['stat']} {sd}s: the model's side has hit "
                                              f"{hit[4]:.0%} of {hit[3]} close lines lately (python -m pickcheck.grade --results)"))
        except Exception:
            pass
    if a.insights and p.get("sport") in ("nba", "nfl") and p.get("market") == "prop":
        try:                                   # SystemExit too: the builders exit on an unsupported stat; the verdict must still print
            if p["sport"] == "nba":
                from .nba import insights as INS
            else:
                from .nfl import insights as INS
            I = INS.build(p["player"], p["stat"], p["side"], p["line"], a.date)
            v.sections.extend(INS.sections(I))
        except (Exception, SystemExit) as e:
            v.sections.append(("WRITE-UP DATA", [("", f"couldn't build it ({type(e).__name__}: {str(e)[:160]})")]))
    if a.json:
        print(json.dumps(v.to_dict(), indent=1, default=str))
    else:
        print(render(v))


if __name__ == "__main__":
    sys.exit(main())
