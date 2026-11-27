# pickcheck

Give it a pick. It answers **YES or NO** and shows the data behind the answer: the team or player numbers, the model's
projection, the chance the pick wins, and how that model has done on past seasons it never saw.

```
python -m pickcheck "Lions -3 vs Bears"
python -m pickcheck "Jalen Brunson over 26.5 points"
python -m pickcheck "Arsenal v Man City BTTS yes"
python -m pickcheck "nhl Maple Leafs ML"
python -m pickcheck "Ja'Marr Chase anytime TD"
```

## The rule

**YES = the data gives the pick at least a 60% chance to win (pushes set aside) and every check passes.**
Anything else is NO. When the other side clears 60%, the report says so.

A check fails (automatic NO) when something the projection depends on isn't true: the player is Out or Doubtful
on the official injury report, the listed starting QB is Out, the game has already started.

The verdict is about whether the pick hits, not about the price. A YES on a heavy favorite's moneyline still says
nothing about whether -400 is worth paying.

## What the data found (every number is out of sample: each game predicted only from earlier games)

| Market | Test | Result |
| --- | --- | --- |
| NFL spreads | 2018-2025, vs closing lines | Coin flip. When the team-data model disagreed with the closing spread by 3+ points, its side covered **48.0% of 769 games**. |
| NFL totals | same | Model 3+ points off the closing total: 50.7% of 738. |
| NFL moneyline | 2022-2025 | Calibrated: said 60-65% → won 65.6%; 65-70% → 71.3%; 70-80% → 75.6%; 80%+ → 90.7%. |
| NBA spreads / totals | 2022-23 to 2025-26, 4,230 games with lines | Model 3+ off the spread: 50.8% of 1,859; 5+ off the total: 49.1% of 1,646. |
| NBA moneyline | 4,926 games | Said 60-65% → won 63.8%; 65-70% → 69.4%; 70-80% → 77.5%; 80%+ → 86.9%. |
| NHL moneyline | 2024-25 to 2026-27, 3,023 games | Said 60-65% → 60.6%; 65-70% → 70.4%; 70-80% → 76.2%. |
| MLB moneyline | calibrated on 2025, tested on 2026 (2,430 games) | Said 55-60% → won 56.8%; 60-65% → 63.8%. Totals: no skill over a flat rate (no park/weather/bullpen yet), so they come out near 50%. |
| NHL anytime goal | 107,424 skater-games | Brier 0.120 vs 0.129 for a flat rate; within ~1 point in every band of 1,000+. |
| Soccer 1X2 / totals | 23,659 matches, 22 leagues, 2023-24 to 2026-27, vs closing prices | The best blend puts **0% weight** on the team-data model. When it disagreed with the closing price by 8+ points (1,952 matches) it gave its side 51%, the market 40%, and it happened **36%**. |
| NBA props | 2025-26, 16,025 player-games | Brier ~0.24 vs 0.25 coin flip at a stand-in line (the player's season average). Small edge; book lines are sharper than averages. |
| NFL props | 2022-2025 | Anytime TD: Brier 0.156 vs 0.170 flat (15,827 player-games). Yardage: Brier 0.228-0.239 at stand-in lines. |

What that means:

1. **Spreads and totals at the book's number are coin flips.** Public team data does not beat closing lines in the
   NFL, NBA or soccer. The book's line is the most predictive single number there is, so for game markets the final
   chance blends the model with the line using weights fit on past seasons. That weight comes out near zero for the
   model in every sport tested, and the report shows the model's own read next to it either way.
2. **Win probabilities are reliable.** When the data says a team wins 70% of the time, it wins about 70%.
3. **Props carry more uncertainty.** There's no free history of book prop lines, so prop models are tested
   against the player's own average as a stand-in line. Treat their hit-rate tables as a ceiling.

## Weather, DVP and the analytics panel (added Nov 27, 2026)

| Idea | Test | Result | Used? |
| --- | --- | --- | --- |
| Wind 10-19 mph, NFL totals | outdoor games 2006-2025 vs the closing total | Unders 55.3% of 1,133 games vs 47.9% in calm games; better out-of-sample in 3 of 3 splits | Yes: total -1.9 |
| Wind 20+ mph | same | Overs 52.5%: already priced | No |
| Wind 15+ mph, passing / receiving yards | 2022-2025 vs the yardage engine | Passing 13% under projection (103 QB-games, every season); receiving 11% under (weaker year to year) | Yes: x0.92 / x0.93 |
| Rain at kickoff, NFL totals | 2014-2025 | Unders 58% (67 games) and 76% (63 games) in two eras vs 51% dry; passing yards 10% under | Yes, only within 6 hours of kickoff at 70%+ |
| Snow | 2014-2025 | Flips between eras (tiny samples) | No |
| NBA defense vs position (DVP) | 2024-25 and 2025-26, actual minutes held fixed | Helps points, rebounds, assists, but only at ~20% strength; nothing for threes or blocks | Yes, at tested strength |
| NBA pace | same | Helps rebounds, assists, steals, turnovers | Yes |
| NBA home / back-to-back per player | same | Mixed, sometimes worse | No (shown in the panel) |
| NFL defense vs position (WR/TE/RB) | 2022-23 fit, 2024-25 test | Worse for WRs and RB receptions, flat elsewhere | No (shown, labeled) |

Every NFL and NBA prop now shows an **Analytics** panel: usage (target/air-yards/snap/red-zone share in the NFL; FGA, 3PA,
FTA, assists per 36 and the minutes trend in the NBA), efficiency, defense vs position with rank, pace, opponent run/pass
defense, implied team points, home/away and back-to-back splits, recent meetings, consistency (std dev, range), and the line
against his average and median ("line on the median" is flagged as the coin-flip zone).

**News:** confirmed news goes in as an override (`--out`, `--minutes`, `--qb`, with `--source`); every override is logged in
`logs/overrides.jsonl` with the verdict, so news-driven changes can be graded once there are enough of them.

## Research round: 15 prop ideas that held up (Nov 27, 2026)

Ideas came from betting-model write-ups, fantasy analytics sites, sports-science papers and the nflverse data
dictionaries. Each was rebuilt from data available before the game, fit on one season (pair) and scored on the other,
in both directions. To count, it had to help in **both** directions **and** keep helping when fit together with the
other survivors (drop-one test). Scripts: `research/`.

| # | Sport | Idea | Market | Out-of-sample evidence (both directions) |
| --- | --- | --- | --- | --- |
| 1 | NBA | First game back after missing 3+ games: about -3.2 minutes (second game -0.9) | minutes | minutes error on those games 6.1 -> 5.6-5.7 |
| 2 | NBA | Moved into the starting lineup +2.3 min; moved to the bench -2.7 min | minutes | drop-one positive both ways |
| 3 | NBA | Last game was a 20+ point blowout: give back ~11% of the minutes it cut | minutes | drop-one positive both ways |
| 4 | NBA | Player-specific minutes spread (some players' minutes are steadier) | all | log-likelihood of minutes improved |
| 5 | NBA | Shot-attempt volume trend (last 5 vs last 25 games, per minute) | points | +9.9 / +11.1 (it absorbed "recent scoring form") |
| 6 | NBA | 3-point-attempt volume trend | threes | +3.4 / +3.1 |
| 7 | NBA | Recent assist form (last-5 assist rate) | assists | +16.4 / +9.9 |
| 8 | NBA | Depleted opponent (its missing players' on/off value) | points, rebounds | +2.8 / +1.1, +1.3 / +1.1 |
| 9 | NFL | Snap-share trend (last 2 games vs season) | rec yards, receptions, rush yards | +10 / +11, +10 / +8, +15 / +21 |
| 10 | NFL | Vacated targets (regulars with 12%+ share out) | rec yards, receptions | +9 / +9, +10 / +10 |
| 11 | NFL | Vacated carries (backs with 20%+ of carries out) | rush yards | +4.8 / +5.2 with the others in (+12 alone) |
| 12 | NFL | Opponent blitz rate (FTN charting) | pass yards | +7 / +4 |
| 13 | NFL | Team play-action rate (FTN charting) | pass yards | +3.5 / +4.7 |
| 14 | NFL | QB change (new starter vs last game: fewer yards than projected) | pass yards | +7.4 / +12.4 |
| 15 | NFL | Team no-huddle rate (fewer passing yards than projected) | pass yards | +4.7 / +1.5 |

Gains are x10,000 in log-likelihood (NBA rates) or Brier at the stand-in line (NFL). All 15 are live in the prop
checks and listed in each report ("Projected minutes", "Rate adjustments (tested)", "Tested adjustments").

**Tested and dropped:** NFL: WOPR / air-yards share, depth of target, NGS separation, YAC over expected, rush yards
over expected, completion % over expected, time to throw, pass rate over expected (team and opponent), defenders in the
box, catchable-ball rate, man coverage, cold weather, divisional games, prime time, big plays allowed, opponent EPA
allowed, injury counts (DBs, pass rushers, linemen), receiver drop / catchable / contested / created-catch rates,
motion, screens, RPO rate, opponent pass rushers, short week, indoor and the QB's targets out (both only held up next to
a pressure feature that has no 2026 data), stacked boxes and recent rushing form (absorbed by vacated carries).
Opponent pressure rate is genuinely predictive (+15 / +23) but the data that measures it stops at 2025, and the
play-by-play proxy (QB hits + sacks) failed. NBA: opponent 3PA / FTA / assists / FG% allowed, rebound chances,
teammates' hot shooting and vacated assists (dropped in the joint test), vacated shots and rebounds, home court,
altitude, rest, 3 games in 4 nights, opponent on a back-to-back, foul-prone players, revenge games, size mismatch and
rebound competition (the old framework's C87 / C91 / C96), and the threes attempts x make-rate breakdown.

Two traps found and fixed during testing: a selection leak (Next Gen Stats lists a player only in weeks he met a volume
minimum, which made "stacked boxes" look like +220 until fixed to +2-7) and a step size too coarse to detect small effects.

## Your old NBA framework, tested on 29,622 player-games (2024-25 and 2025-26)

| Idea | What the data says |
| --- | --- |
| F22 blowout risk | Real but tiny: starters in expected 12+ point blowouts played **0.75 fewer minutes**. Not worth −15%. |
| C5 star out / injury cascade | Real, through **minutes**: starters gained **+3.0 minutes** with 50+ teammate minutes out. Per-minute scoring didn't rise (+1.8% at most). |
| Minutes projection | Ran 1.8 minutes high for bench players, 0.6 low for starters. |

The first two plus the starter/bench correction are now in the NBA prop model as one minutes adjustment. It improved
9 of 11 stats out of sample, so it's switched on. The rest of the V4.8-V5.4 "correlations" had r-values that were never computed
from data, so they're not used.

## Sports and markets

| Sport | Game markets | Player props | Data |
| --- | --- | --- | --- |
| NFL | spread, moneyline, total, team total | rec yards, receptions, rush yards, pass yards, anytime TD | nflverse play-by-play, schedules + current lines, injuries; Open-Meteo forecast |
| NBA | spread, moneyline, total, team total | points, rebounds, assists, threes, steals, blocks, turnovers, PRA, P+R, P+A, R+A | sportsdataverse box scores (GitHub), official NBA injury report |
| NHL | moneyline, puck line, total, team total | anytime goal, shots on goal | NHL API box scores, MoneyPuck shot file (once a day), ledger history 2021-2025 |
| Soccer | win, draw, double chance, draw no bet, Asian handicap, total, team total, BTTS | not modeled (no permitted player shot data) | football-data.co.uk, 22 European leagues |
| MLB | moneyline, run line, total, team total | not built yet (needs a game-log backtest before Opening Day) | MLB Stats API: schedules, probable pitchers, date-range pitching |

## Data rules

- Never ESPN (robots.txt blocks AI agents). sportsdataverse's open files on GitHub are fine.
- MoneyPuck: only the current-season shot file, at most once a day; credit MoneyPuck.com.
- No FBref or Understat scraping. No routing around a refusal (cdn.nba.com refuses automated reads, so it isn't used).
- One plain request at a time with an honest User-Agent; finished seasons and finished games are cached forever.

## Setup

```
pip install -r requirements.txt
python -m pickcheck "Lions -3 vs Bears" --date 2026-11-26
```

The first run downloads what it needs into `data/` (about 300 MB for NFL play-by-play, much less for the others).
Network access needs these hosts: github.com and its release-asset host, raw.githubusercontent.com,
api-web.nhle.com, statsapi.mlb.com, football-data.co.uk, api.open-meteo.com, ak-static.cms.nba.com,
peter-tanner.com (MoneyPuck's download host).

## Rebuilding the backtests

```
python -m pickcheck.nfl.backtest          # NFL game model (about 40 s)
python -m pickcheck.nba.backtest          # NBA game model
python -m pickcheck.nba.props --validate  # NBA props (about 10 min)
python -m pickcheck.nhl.backtest          # NHL games, goals, shots
python -m pickcheck.soccer.backtest       # soccer, 22 leagues (about 1 min)
python -m pickcheck.mlb.game              # MLB game model, 2024-2026
```

Each writes its record to `pickcheck/calibration/*.json`, which the reports read.

## Layout

```
pickcheck/
  __main__.py   parse.py   report.py   common.py   teams.py
  nfl/   data, game (ratings + QB), check, backtest, props, yards (ledger engine), td (ledger engine)
  nba/   data (box scores, injury report), game, check, backtest, props
  nhl/   data (box scores + MoneyPuck), model + players (ledger engine), check, backtest
  soccer/ data, model (Poisson + Dixon-Coles), check, backtest
  mlb/    data (MLB Stats API), game (runs + starting pitcher), check
  calibration/   backtest records and fitted parameters (committed)
data/            downloads and caches (not committed)
```
