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
