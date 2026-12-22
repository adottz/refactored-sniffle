"""What the daily runs should do right now: which NBA board fits the credits, how many football games to pull, when to refresh
before tip-off, and whether tomorrow needs an early board. Free (the schedules and the credit counter only).

    python -m pickcheck.nightly            # prints the plan
    python -m pickcheck.nightly --json     # the same for a script

The credit plan (500 a month on the free plan; a board costs 2 + 1 per stat per NBA game, football 5 a game):
- 40 credits stay in reserve for the owner's own checks.
- Rebounds first, then assists, then points. Books post points close to 50/50, so in the record so far a points line has never
  made a YES (0 of 423 close lines, Dec 14-20, 2026); every NBA call came from rebounds and assists.
- Spread over the month: a night gets more stats only when the football games and at least rebounds for every NBA game left this
  month are still covered. Small nights (5 games or fewer) get all three first.
- With 1,000+ credits left (a paid plan) every board is full.
- A board already built today is re-run free on the newest injury report instead of being paid for twice.
- A free refresh about 25 minutes before the first evening tip, and one more before the late West Coast tips. On Dec 13-21, 2026,
  5 to 6 players a night changed status between the 4 PM and the 6:30 PM injury report.
- A game before 4:30 PM ET tomorrow (Christmas, New Year's Eve, weekends) means a morning board: the 4 PM run would miss it."""
from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, time as clock, timedelta

import pandas as pd

from . import odds as O
from .common import ET, ROOT
from .nba import data as D

RESERVE, PAID, SMALL, NFL_COST = 40, 1000, 5, 5
STATS = {3: "", 2: " --stats reb,ast", 1: " --stats reb"}
SAID = {3: "points, rebounds and assists", 2: "rebounds and assists", 1: "rebounds only"}
need = lambda games, k: 2 + games * k if games else 0


def tips():
    """Every NBA tip-off time still on the schedule. The odds feed only lists games with lines up, so it undercounts."""
    s = D.schedule()
    s = s[~s.status_type_name.astype(str).str.contains("POSTPONED|CANCEL", case=False)]
    return sorted(pd.to_datetime(s.game_date_time, utc=True).dt.tz_convert(ET).dt.to_pydatetime())


def kickoffs():
    from .nfl import data as FD
    g = FD.games()
    g = g[g.season == g.season.max()].dropna(subset=["gametime"])
    return sorted(datetime.strptime(f"{a} {b}", "%Y-%m-%d %H:%M").replace(tzinfo=ET) for a, b in zip(g.gameday, g.gametime))


def month_end(d):
    return (d.replace(day=28) + timedelta(days=4)).replace(day=1) - timedelta(days=1)


def rest_of_month(ev, nfl, today):
    """{k: credits needed after tonight through the month's end}: football, plus k stats for every NBA game."""
    days = {}
    for t in ev:
        if today < t.date() <= month_end(today):
            days[t.date()] = days.get(t.date(), 0) + 1
    return {k: sum(need(n, k) for n in days.values()) + NFL_COST * nfl for k in (1, 2, 3)}


def board_command(left, games, have, rest):
    """(command or None, credits it may spend, why)"""
    if have:
        return "python -m pickcheck.pro --rerun", 0, "today's board is already built: a free re-run on the newest injury report"
    if not games:
        return None, 0, "no NBA games left today"
    if left is None:
        return None, 0, "the credit count is unavailable, so nothing gets pulled"
    use, run = left - RESERVE, lambda k, why: ("python -m pickcheck.pro" + STATS[k], need(games, k), f"{SAID[k]}: {why}")
    if left >= PAID:
        return run(3, "a paid plan")
    if use - need(games, 3) >= rest[2] or (games <= SMALL and use - need(games, 3) >= rest[1]):
        return run(3, "the rest of the month is covered")
    if use - need(games, 2) >= rest[1]:
        return run(2, f"points wait so the rest of the month's games get lines too (they need about {rest[1]} credits)")
    if use >= need(games, 1):
        return run(1, f"credits are thin: the rest of the month needs about {rest[1]}")
    if use > 2:
        return f"python -m pickcheck.pro --stats reb --max-credits {use}", use, "rebounds only, for as many games as the credits cover"
    return None, 0, f"only {left} credits left and {RESERVE} stay in reserve"


def next_day(after, ev=None):
    """The next day with NBA games after `after`, for the app: {date, games, first, lands (when its board goes up)}."""
    ev = [t for t in (tips() if ev is None else ev) if t.date() > after]
    if not ev:
        return None
    day = [t for t in ev if t.date() == ev[0].date()]
    up = max(day[0] - timedelta(minutes=88), datetime.combine(day[0].date(), clock(9, 50), ET)) if day[0].time() < clock(16, 30) else datetime.combine(day[0].date(), clock(16, 20), ET)
    return dict(date=str(day[0].date()), games=len(day), first=day[0].strftime("%-I:%M %p"), lands=(up + timedelta(minutes=(-up.minute) % 5)).strftime("%-I:%M %p"))


def plan(now=None):
    now = now or datetime.now(ET)
    ev, ko = tips(), kickoffs()
    night_end = datetime.combine(now.date() + timedelta(days=1), clock(6), ET) if now.hour >= 6 else datetime.combine(now.date(), clock(6), ET)
    tonight = [t for t in ev if now < t < night_end]
    try:
        left = int(float(O.credits()[0]))
    except Exception:                    # the counter is down: pull nothing rather than guess
        left = None
    try:
        have = json.loads((ROOT / "app" / "pro" / "data.json").read_text())["nba"]["date"] == str(now.date())
    except (OSError, ValueError, KeyError):
        have = False
    morning = now.time() < clock(12)     # the football pull runs at 11:43 AM, before the NBA board
    nfl_now = [t for t in ko if now < t < now + timedelta(hours=12)] if morning else []
    nfl_left = sum(1 for t in ko if (now if morning else night_end) < t and t.date() <= month_end(now.date()))
    rest = rest_of_month(ev, nfl_left, now.date())
    cmd, cost, why = board_command(left, len(tonight), have, rest)
    pull = min(len(nfl_now), max(0, (left - RESERVE - cost) // NFL_COST)) if left is not None else 0
    late = [t for t in tonight if t - now > timedelta(minutes=75) and (now.hour < 18 or t.time() >= clock(21, 30))]      # evening: only the West Coast tips get a second look
    refresh = late[0] - timedelta(minutes=22) if late else None
    morrow = [t for t in ev if t.date() == now.date() + timedelta(days=1) and clock(9) < t.time() < clock(16, 30)]
    early = max(morrow[0] - timedelta(minutes=100), datetime.combine(morrow[0].date(), clock(9, 37), ET)) if morrow else None
    iso = lambda t: t.strftime("%Y-%m-%dT%H:%M:00[America/New_York]") if t else None
    return dict(now=now.strftime("%a %b %-d, %-I:%M %p ET"), credits=left, games=len(tonight), first_tip=tonight[0].strftime("%-I:%M %p") if tonight else None,
                board=cmd, may_spend=cost, why=why, nfl_games=len(nfl_now), nfl_pull=pull, refresh_at=iso(refresh), early_board_at=iso(early), early_games=len(morrow),
                rest_of_month=dict(nba_rebounds_and_football=rest[1], nba_two_stats=rest[2], nba_full=rest[3]))


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    p = plan()
    if a.json:
        print(json.dumps(p))
        return 0
    print(f"{p['now']}: {p['games']} NBA games left today" + (f", first tip {p['first_tip']}" if p["first_tip"] else "") + f"; {p['credits']} credits left")
    print(f"NBA BOARD  {p['board'] or 'none'}   ({p['why']}" + (f"; up to {p['may_spend']} credits)" if p["may_spend"] else ")"))
    if p["nfl_games"]:
        n = p["nfl_pull"]
        print(f"FOOTBALL   {p['nfl_games']} games in the next 12 hours; " + (f"python -m pickcheck.pro_nfl --hours 12 --credits {4 * n} --td-credits {n} --no-links" if n else "no credits for them"))
    print(f"REFRESH    {p['refresh_at'] or 'none needed'}")
    print(f"TOMORROW   {'early board at ' + p['early_board_at'] + f' ({p['early_games']} afternoon games)' if p['early_board_at'] else 'nothing before 4:30 PM ET: the usual 4 PM run covers it'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
