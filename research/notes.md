# nfl-scout running notes (2026-11-29, season 2026 week 12)

## Prior research in this repo (treated as a previous run; not redone)
- Round 1 (Nov 27): research/nfl_tests.py + nfl_joint.py. Kept 7 NFL prop features (snap trend, vacated targets,
  vacated carries, opponent blitz rate, play-action rate, QB change, no-huddle rate). ~30 ideas dropped (README list).
- Round 2 (Nov 29, earlier today): research/nfl_tests2.py, nfl_joint2.py, nfl_td_tests.py, nfl_dist.py. Kept: coming
  off a bye (rush yds), QB-specific spread (pass yds), totals sd grows with the closing total. ~25 dropped; a referee
  leak caught (full-sample league average).
- Harness: walk-forward engine predictions 2022-2025 in data/nfl/yards_validation.pkl (55k rows, quantiles at 21
  levels, stand-in line = player's average so far, NOT a market line). Brier at the stand-in line, both directions.

## Known gaps going in (from the audit; refine in 00_system_audit.md)
- No historical prop lines anywhere in the system: every prop backtest uses a stand-in line (the player's average so
  far), which is softer than a book line. No CLV possible yet.
- No current prop-odds feed.
- Participation / pressure data ends 2025 (2026 file never published).
- TD engine and yardage engine are independent: no game-level simulation joining players (no correlation).

## Open hypotheses / confidence
(updated as the run goes)

## Run log
- 02:35 ET: Phase 0 audit written (research/00_system_audit.md). Fast-lane intel workflow (injuries, lines for 1 PM and late games, expert picks) running.
- 02:50 ET: research/plays_run.py written: prices any list of lines with the production system (no production writes), de-vigs both
  sides (power method by default; multiplicative also stored), best price per side, EV per unit and full Kelly. Plumbing-tested on
  made-up lines only (scratchpad; not used).
- ~03:00 ET: Phase 1 launched as 7 parallel workflows (A-G). Environment limits for agents: WebSearch only (WebFetch DNS fails;
  curl reaches only raw.githubusercontent.com and PyPI), so "full reads" are focused multi-search reads.
- Concurrency note: each workflow runs 2 agents at a time on this 4-CPU container, hence one workflow per track.

## Open hypotheses (confidence)
- H1 (medium): the model's edges vs book prop lines will mostly be model error; the market should get substantial weight
  (game lines already showed the closing line dominates). Provisional rule until CLV data exists: shrink toward the no-vig price.
- H2 (low-medium): softer markets (attempts, completions, rush attempts) could be priced from the existing simulation, but
  those outputs are unvalidated.
- H3 (medium): ATD one-way prices carry large margins (often 20%+ on the board); the model's TD probabilities may look like
  edges only because the de-vig assumption is wrong.
- 02:45 ET: every Phase 1 agent and 2 fast-lane agents failed on the account's 5-hour usage limit (reset 06:10 ET). Session
  restarted 10:20 ET. Injury/QB sweep and 1 PM lines (Fri-Sat sources) had finished.
- 10:25 ET: priced 1 PM lines (research/plays/2026-11-29_priced_early.json). Big model-vs-market gaps: Brissett under 235.5
  (model 67%), Shough under 230.5 (64%), Lawrence over 254.5 (64%), Jefferson under 85.5 (69%, unnamed book). All flagged as
  warnings, not plays: the market has the QB/injury news, and the engine doesn't model QB quality changes for receivers.
- Plays card rules are PROVISIONAL (research/plays_card.py docstring): 50/50 log-odds blend model/no-vig market, EV(blend)
  >= +3% at the best named price, |model - fair| > 12 pts = warning, quarter Kelly capped 1u/play, 2u/game.
- Phase 3 candidate from today: signed QB-quality change for pass catchers (the binary QB-change flag failed for rec/recyd in
  round 1; a signed starter-quality delta was never tried). Nine teams have new or backup starters this week.
- 10:50 ET: plays card posted (research/plays/2026-11-29_week12.md): Ward u208.5, Stevenson u50.5, Darnold u220.5 (1u each),
  Lawrence o261.5 conditional. All three plays are unders; worth watching whether the model has an under lean vs books.
- Phase 3 (early, while research runs):
  - Signed QB quality: joint drop-one keeps it for passyd (+6.1/+1.3) and recyd (+5.2/+2.1); live code dormant pending
    independent verification (it would cut NE receivers ~x0.77-0.80 with DeVito, SF x0.86 with Mac Jones).
  - Count markets KEPT: attempts/completions/rush attempts now priced (P3_count_markets*.py). Model overshoots pass
    attempts by ~1.4 and completions by ~0.9 on average, and is overconfident above 80%; recalibration didn't help every
    season, so left raw. Candidate follow-up: a walk-forward mean-shift for team pass volume.
  - Found a mild look-ahead in yards.py --validate (per-play pools 2019-2025) and that --qb overrides never reached props.
- 3:30 PM ET: late inactives confirmed both late plays (Stevenson, Darnold). The 1 PM re-check was missed (usage limit
  11:30-3:20 ET).
- H4 (low, one slate): the model leans UNDER against books. On 59 two-way lines today its P(over) averaged 3.1 pts below the
  no-vig market (below on 54%); rushing yards were -5.1 pts (65% below); yardage medians averaged 3.5 yds under the line.
  Either the books shade overs (the claimed "unders bias"), or the model runs low on volume for teams whose situation
  changed (Brissett, Richardson cases). Grade with results: research/plays/2026-11-29_priced_*.json hold every line's model
  and fair chance.
- Nov 30 00:25 ET: Track A part 1 found real-line samples (2026 Odds API snapshots, PropLine 2026 closes, FanDuel 2025 wk2)
  and scored the engine at them. It has no edge vs the market, and at 2026 closes it is worse (CI +0.001..+0.026 Brier).
  The stand-in record is inflated mainly by skew (the stand-in line is the average, books sit near the median).
  This overturns H1's "medium" and makes it HIGH: the market must get most of the weight. E2 proposes w_model=0.25, EV >= 2%,
  so plays come only from reduced-juice books and exchanges. Verification (finish-AE workflow) running.
- Implication for Phase 3: judge every upgrade at real lines where possible (A1 data in research/data_cache/), not only at
  the stand-in line. The QB-quality, QB-volume and count-market results so far are stand-in-only.
- Nov 30 11:15 ET, week 12 graded: plays 1-2 (-1.11u), conditional lost. Every two-way line priced: model Brier 0.252 vs
  market 0.250 vs coin 0.250; overs hit 63%. Rushing yards were the model's weak spot (0.277). Supports A1, and H4's under
  lean lost this week.
- Nov 30: P3 real-line harness (independent agent, research/backtests/P3_realline.*) reproduces A1. The live system is worse
  than the close (+0.013 Brier, CI excludes 0) and ties mid-week lines. The QB inputs add nothing at real lines, so they
  stay dormant. Blends at w=0.1-0.25 tie the market. The market's own 60%+ side hit 66%, the model's 54-57%.
  Next upgrade candidates that follow from this: (1) an honest record (real-line and median-type stand-in bands) in place
  of the inflated mean-type stand-in bands; (2) a market-aware verdict when a price is given (show the no-vig chance and
  blend at w<=0.25); (3) a CLV logging habit; (4) D1's reconciled team-total scaling (+17/+6 at stand-in) needs a
  real-line test.
- Dec 22, 2026 (after LeBron: the app leaned over 5.5 rebounds, 58%, over his assists, 42% on the over; he had 5 and 9):
  - What was wrong in general, on 1,537 graded real lines: the model runs a shared tilt against the books on some stats
    (NFL receptions and receiving yards low, NBA rebounds high), and this season's NBA projections for small and middle
    roles come in high (points .92 and .95 of projected, stars .99).
  - Live: nba/selfcheck.py (nba_tests16_selfcheck.py) and lean.py (lean_tests.py). Real-line Brier: NFL .2592 -> .2550,
    NBA .2558 -> .2542; the books .2451 and .2497. The books are still sharper.
  - Failed: reading a player's role from the books' prices on his other stats (.2554 -> .2557 to .2598); a separate
    trust weight per stat (NBA .2502 -> .2502 to .2516; NFL .2459 -> .2452 at best, the books alone .2451).
  - LeBron himself barely moves with either change (58% -> 55% and 42%): that one was a normal miss, not a fixable one.
  - Pre-registered: newmodel_20261221.json has the Dec 21 board's old and new chances, saved before grading.
- Dec 22, 2026, NFL starters (nfl_expected_qb.py): last game's leading passer is the next starter 90.5% of the time (last
  starter 89.4%; 63% against 20% when they differ, n=35). The schedule's listed starter is wrong for 3% of played games in
  2026, mostly around quarterback changes, and its future rows carry the last listing forward.
- Dec 22, 2026, the big rebuild (owner: "full reins"):
  - The real chance (3 parts books, 1 part model) replaces the model's number everywhere. 1,537 graded lines: honest within noise at
    every level; it ties the books alone, it doesn't beat them.
  - YES = both at 55%+: 234 lines, 60.7%, vs 137 at 58.4% before. In-sample choice; yes_rule_prereg_20261222.json holds the Dec 21
    board's calls, saved before grading.
  - late_news.py: 416 graded lines on teams whose injury report changed after the pull. Where the model moved (a rotation teammate
    newly out, n=120) the over hit 61.7% and the stale book number said 49.7%. The best-fitting share of the model's move is 2.0
    +/- 0.8; the live rule uses at most 1.0. Nearly all of these come from two 4 AM pulls (Dec 14 and 18): at 4 PM most news is in.
  - books_tests.py: numbers that stick out from the other books hit 52% of 195 (NBA; 59% expected) and 58% of 131 (NFL; 59%).
  - Correcting each stat from its own graded lines: .2483 -> .2484 to .2502, one day left out at a time. Dropped.
  - Points lines never make a YES (0 of 423 close lines): books post them near 50/50 and move the number, not the price.

