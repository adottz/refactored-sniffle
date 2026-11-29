# A2: Player, team, tracking, injury, news and weather data (not odds)

Track A, part 2 of 2. Written 2026-11-29 (NFL 2026, week 12). DRAFT: being filled as the research runs.

## Headline findings so far
1. PFR weekly pressure counts (nflverse `load_pfr_advstats`, free, current season) can stand in for the participation
   pressure rate. Own test: passes alone and in the joint drop-one test for passing yards. See F1.
2. Point-in-time caveats in nflverse: injuries keep only the last report per player-week and lost `date_modified` in 2025;
   depth charts switched to ESPN-sourced, timestamped snapshots in 2025. See F3, F4.
3. Participation (routes, pressure, coverage) for 2026 arrives only after the 2026 postseason. See F5.
