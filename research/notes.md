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
