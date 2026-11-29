# E2: Markets and betting strategy (Track E, part 2 of 2: STRATEGY)

Run date 2026-11-29 (NFL 2026 week 12). Scope: how much to trust the model against the market, timing, limits and
account longevity, CLV as the skill metric, staking, bankroll and variance, and the tools serious prop bettors use.
Sources graded A (primary data, reproducible code or peer review), B (credible analyst with a transparent method),
C (plausible, unverified), D (tout or opinion). Every number below is either from a cited source or from a script
saved in research/backtests/ (named where used). "Own inference" marks reasoning that is mine, not a source's.

Context that shapes everything here:
- The system has no prop odds feed, no historical prop lines and no bet log with closing prices (audit, section 6).
- A provisional plays card already exists (research/plays_card.py, research/bets_log.csv): 50/50 log-odds blend of model and
  no-vig market, EV(blend) >= +3% at the best named price, |model - fair| > 12 points = warning (no play), quarter Kelly
  capped 1u per play and 2u per game, same-team same-direction plays halved. This file evaluates those rules against the
  evidence and proposes replacements where the evidence says so.
- Owner rule (CLAUDE.md): pick replies must not talk EV, +EV, price or value. Anything below that touches prices belongs to
  the research plays card and the bet log, not to the pick-reply format, unless the owner changes that rule.

(Working draft; findings are added as the research proceeds.)
