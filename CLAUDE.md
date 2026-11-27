# How to use this repo (for Claude)

The owner sends a pick (typed, or a screenshot of a bet slip). Answer YES or NO and show the data behind it.
The owner's instruction: straight data and analytics. **No EV, no +EV, no price or value talk.** Don't add opinions
the data doesn't support.

## When a pick comes in

1. Run it: `python -m pickcheck "<pick as typed>"`. Add `--sport nfl|nba|nhl|mlb|soccer` when the team name is
   ambiguous (Detroit, LA, Kings...), `--date YYYY-MM-DD` for a game that isn't the team's next one.
   Check the parse first with `--parse-only` if the wording is unusual; structured form:
   `python -m pickcheck --sport nfl --market spread --team DET --opp CHI --line -3`
   Markets: spread, moneyline, total, team_total, prop (with --player --stat --side --line);
   soccer also win, draw, double_chance, dnb, handicap, btts.
2. Reply with the VERDICT line first (YES/NO and the chance), then the sections that drove it:
   projection, the key team or player numbers, form, injuries/checks, and the "how this model has done" record.
   Keep the record table: it shows how often picks at that confidence actually won.
3. Several picks: run each one and give a short verdict list first, then the details.
4. If a run fails (player not found, no game, a data source down), say exactly what failed. Don't guess numbers.

## Ground rules baked into the system

- YES needs 60%+ (env `PICKCHECK_YES_AT` changes it; only change it if the owner asks).
- Game markets blend the model with the book's line using backtested weights: the backtests showed the line is the
  best single predictor in every sport. Say so plainly if asked why a spread came out 50/50.
- Data rules: never ESPN; MoneyPuck only the current-season shot file, max once a day; no FBref/Understat; never route
  around a block (cdn.nba.com refuses automated reads, so it isn't used).
- Environment: the cloud environment `refactored-sniffle` allows the data hosts. Dependencies: `pip install -r requirements.txt`.

## Keeping it current

- Data refreshes itself (current seasons every few hours; finished games cached forever).
- Rebuild the records about once a month in season (commands in README.md) and commit `pickcheck/calibration/`.
- The first run in a fresh container re-downloads data into `data/` (not committed): NFL play-by-play takes ~1 minute,
  NHL box scores ~3 minutes the first time.
