# A1: NFL prop prices and odds data (Track A, part 1 of 2)

Accessed 2026-11-29. Work in progress (resumed after a cut-off; the sources found in the first attempt are in
A1_sources.csv). Sections are being filled as research proceeds.

## Status of the resumed run
- First attempt: ~41 sources logged, two scripts (research/backtests/A1_injury_timing.py, A1_line_checks.py).
  A1_line_checks part 2 joined 0 rows because the engine's walk-forward file starts at week 3 and the FanDuel sample is
  week 2. Being replaced by a 2026 real-line test (research/backtests/A1_real_lines_2026.py).
- New in this run: public 2026 multi-book prop snapshots incl. Pinnacle and BetOnline (azcal/mbm-nfl), a public
  2023-2025 book-sharpness study on 368,592 matched prop closes (drburke-droid/NFL), a docs copy of The Odds API v4
  cost table, EndzoneAPI credit costs.
