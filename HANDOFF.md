# Handoff (Dec 27, 2026)

For a new chat. Read this, then CLAUDE.md: it holds the rules, every system and how each app is built. The repo is public, so nothing
personal about the owner belongs in it.

## Where things stand
- Work on branch `nfl-scout/2026-11-29` (never merged; no pull request unless asked). The daily runner pushes here too: pull first.
- Three private apps (links and slugs in CLAUDE.md). On Dec 27 the NBA and NFL pages live were exactly the ones in this repo, and
  `app/tests/sweep.js` found no errors on 103 pages with the live data.
  - **NBA**: the board from Dec 25, results through that night. Dec 26 had no board: the scheduled run didn't start.
  - **NFL**: week 16's games and matchups, no player lines. The game-day task didn't run Dec 23 to 26.
  - **Soccer**: rebuilt Dec 27 for the Premier League (books' chances, shots, tackles, saves, previews, table). Only when the owner asks.
- The YES rule (books and model both 55%+): 189 of 308 through Dec 25 (NBA 59%, NFL 69%). Weak spot: NBA assists unders, 28 of 59.
- Odds API: 242 of 500 credits left on Dec 27. `python -m pickcheck.nightly` says what today should spend. Before 6 AM ET it still counts
  the night before, so it shows 0 NBA games then: that's normal.

## What runs by itself (ET)
| When | What | Whose chat |
| --- | --- | --- |
| 8:12 AM | Morning results | Pickcheck Pro daily runner |
| 11:43 AM | NFL game-day board, only with games in the next 12 hours | the main chat (`session_01VAHTYV5Ba6JfHVWqgtdEtn`), since Dec 27 |
| 4:07 PM | NBA board, plus the football week ahead between game days | Pickcheck Pro daily runner |

The runner also sets itself one refresh before tip-off and a morning board on days with a game before 4:30 PM. A task can only be changed
from the chat it belongs to, and one that starts while the owner's plan is at its limit doesn't do its work. Don't make a second copy of any.

## Learned the hard way
- Never rerun a build with the credit flags; use `--reuse-lines` or `--rerun`.
- Check a claim against the data before telling the owner. They want the honest answer, also when it's bad.
- The books are sharper than the model. A gap of 10+ points is a warning, not an edge.
- Features the owner turned down: the two-host show, reporters that repeat injury lists, grading of lines like -1000, anything about
  price or value.
- Rosters: never from memory (`python -m pickcheck.findname`).

## Open
- The bet importer drops bets without a flag when the scroll is fast (CLAUDE.md, "You vs the app"), and hasn't been proven on a real phone.
- Jan 1: see whether the free Odds API credits reset.
- Premier League props: 113 of 167 box scores still to pull (free, 100 requests a day), and no graded record yet.
- The first clean test of the YES rule keeps running: `python research/yes_rule_tests.py`.

Older history (what was built and tested when) is in this file's git history and in README.md.
