# A2: Player, team, tracking, injury, news and weather data (not odds)

Track A, part 2 of 2. Written 2026-11-29 (NFL 2026, week 12). Every source accessed 2026-11-29. Odds and prop prices are
in A1. Grades: A = primary data or reproducible code, B = credible analyst with a transparent method, C = plausible but
unverified, D = opinion. "Own check" = a test on the repo's data; every number from one reproduces from the script named.

STATUS: complete. A continuation on 2026-11-30 added:
- F0. Its first script had run on Nov 29; the second was written but cut off, and the section was never written. The
  second script was run on Nov 30.
- The per-finding confidence / apply / effort / status lines where they were missing.
- "Findings at a glance", "Open questions", "Time-sensitive" and the search log.

The other sections are as written on Nov 29, except:
- Headline 6's range is corrected to 61-70%, matching F5's own numbers.
- Three additions are marked "Added Nov 30": the QB split in F5, `date_pulled` in F8, and a note in F12.

## Headline findings

0. **The live vacated-targets rule is narrower than the one that was validated, and on its own it fails.** Round 1 tested
   "a regular with no stats row this week", which is hindsight. Built the live way (regulars Out or Doubtful on the final
   report), vacated targets fail one direction for receiving yards (+7.97 / -0.36) and receptions (+5.41 / +0.02).
   - The main miss: regulars on injured reserve or other reserve lists. They aren't on the injury report, so the live
     rule never counts them.
   - Adding them, which is knowable by Friday, passes both ways: +12.62 / +6.08 and +11.20 / +6.45.
   - The "played but no stat" leak is small.
   - Vacated carries pass as built live. (F0)
1. **PFR weekly pressure counts are a free, current-season stand-in for the missing 2026 participation pressure rate.**
   Own test: opponent pressure rate built from PFR `times_pressured` passes alone for passing yards (+5.2 / +2.2) and keeps
   helping next to the four live passing features (drop-one +4.3 / +3.0). It recovers about a quarter to a third of what the
   participation version was worth (+10.8 / +18.3 drop-one), so it is weaker but usable now. (F1)
2. **ff_opportunity (free, nflverse/ffverse expected-yards model) helps QB rushing yards only.** Expected rushing yards per
   game so far vs the engine's mean passes pooled for rushing yards (drop-one +1.7 / +4.1 with snap trend, vacated carries
   and bye), but split by position all of it is QBs (+21.7 / +8.6, about 500 QB-games per direction); RBs fail
   (-4.7 / +2.5). It fails for receiving yards, receptions and passing yards. (F2)
3. **Free 2026 sources exist for some of what participation used to give, but each has a catch:** NFL's own Next Gen Trends
   (team blitz, pressure, man/zone, weekly, launched Nov 12, 2026) is free to view but NFL.com terms bar systematic
   retrieval; FTN charting's read progression gives a free first-read target share (code meaning disputed); depth charts
   are now ESPN-sourced (owner-rule question). (F3, F4, F7)
4. **Point-in-time traps in nflverse:** the injury file keeps only the last practice day and final status per player-week
   (no Wednesday/Thursday rows) and lost its `date_modified` timestamp in 2025; FTN's `date_pulled` is overwritten on
   rebuilds; depth charts carry real timestamps only from 2025 on. A free GitHub archive has captured the daily
   Wed/Thu/Fri practice progression since Sep 9, 2026 (CC BY 4.0). (F5, F6, F8)
5. **Schedule weather fields have holes the system's weather tests inherit.** Numeric kickoff wind is missing for 49% of
   outdoor 2022 games and every 2026 game after week 4; the play-by-play weather text fills almost all of it, and in
   2021-2022 the numeric and text winds disagree (mean gap 2.6-3.2 mph). Open-Meteo's Previous Runs API archives
   forecasts by lead time (from 2024), the only free way found to backtest on what the forecast said. (F9)
6. **Injury timing (Q11):** Questionable skill players played 61-70% of the time in 2021-2026 (QBs only 36%; starting
   QBs 45%); when they played, their snap share was about 96% of their usual (median). Inactives (90 minutes before
   kickoff) never reach nflverse before kickoff; the injury file refreshes about once a day (07:00 UTC dispatch). (F5)

## Contents
- F0 Vacated targets and carries at the time they're knowable (tested)
- F1 PFR pressure as a 2026 pressure source (tested)
- F2 ff_opportunity expected volume (tested)
- F3 FTN first-read target share (tested)
- F4 Next Gen Trends and NGS (free in-season team tendencies)
- F5 Injuries and practice reports: content, timing, point-in-time, what Questionable means
- F6 Depth charts and weekly rosters
- F7 Participation (routes, pressure, coverage): 2026 timing and free substitutes; route proxy check
- F8 FTN charting: fields, timing, license
- F9 Weather sources and the schedule's weather fields
- F10 nflverse inventory table
- F11 Paid and other player-data sources (PFF, FTN Data, Fantasy Points, SIS, Reception Perception, NFL Pro, PFR, ESPN)
- F12 Injury and news feeds
- Findings at a glance (confidence, apply, effort, status for F0-F12)
- Open questions; Time-sensitive; Search log

---

## F0. Vacated targets and carries, rebuilt from what was knowable at the time (own test, Q11)

**Why.** The live vacated features in `pickcheck/nfl/extra.py` count regulars who are listed Out or Doubtful on the
final injury report, or ruled out by a `--out` override. Round 1 validated them differently, in `research/nfl_tests.py`.
There a regular counted as "vacated" if he had no row in that week's player stats, which is hindsight. "Regular" means
12%+ of team targets (or 20%+ of carries) so far, with 2+ games. Two scripts rebuild the feature from what was knowable,
each in the house harness (fit 2022-23 -> test 2024-25 and the reverse; Brier x 10,000 at the stand-in line;
7,774 receiver-games, 3,876 rusher-games):
- `research/backtests/A2_vacated_pit.py` (output `.json`/`.log`)
- `research/backtests/A2_vacated_pit2.py` (run 2026-11-30)

**Who the hindsight "vacated" regulars were** (2022-2025):

| | Target regulars (1,315) | Carry regulars (839) |
| --- | --- | --- |
| On a reserve list (roster RES), not on the injury report | 475 | 331 |
| Out on the final report | 377 | 158 |
| **Played but had no target / carry (outcome leak)** | 188 | 57 |
| Questionable, then didn't play | 132 | 75 |
| Doubtful | 54 | 33 |
| Inactive, not on the report | 43 | 57 |
| Practice squad (DEV), cut or off the roster | 21 | 79 |
| Listed active, not on the report, no stats row | 25 | 49 |

(Weekly roster status is from `load_rosters_weekly`, cached in `research/data_cache/A2_rosters_weekly/`.)

**Results:**

| Version (when it's knowable) | Rec yds | Receptions | Rush yds (carries) |
| --- | --- | --- | --- |
| Hindsight: no stats row (round 1) | +10.83 / +10.73 | +8.30 / +5.76 | +12.11 / +12.47 |
| No offensive snap (inactives, T-90) | +10.74 / +9.33 | +10.20 / +6.31 | +11.62 / +10.10 |
| Out/Doubtful + Questionable who sat (inactives) | +9.81 / +6.78 | +7.58 / +5.18 | +13.26 / +14.11 |
| **Out/Doubtful only (Friday; the live rule)** | **+7.97 / -0.36 (fail)** | **+5.41 / +0.02 (fail)** | +9.42 / +10.92 |
| Friday + reserve list / off the roster | +12.62 / +6.08 | +11.20 / +6.45 | +7.95 / +8.65 |

Strengths (b) for the Friday + reserve version are +0.45 / +0.58 for rec yds and +0.44 / +0.46 for receptions. That is
the same range as round 1's fitted coefficients: 0.40-0.45 for rec yds and 0.19-0.44 for receptions, with live `keep`
values of 0.43 and 0.27. The feature is active (above 1) on 2,434 receiver-games, against 1,319 for the
Out/Doubtful-only rule and 3,258 for hindsight.

**Reading:**
- The "played but no stat" leak is small. Dropping it (the no-snap version) keeps almost all of round 1's gain.
- The live receiving rule is narrower than what was validated, and on its own it fails one direction. What it leaves
  out is mainly regulars on injured reserve or other reserve lists. They aren't on the weekly injury report, so the
  live code never counts them, though the test shows their share still frees up targets for teammates.
- Adding them, which is knowable by Friday, restores the gain in both directions.
- Rushing is fine as it is. Adding reserve-list backs doesn't help there (+7.95 / +8.65 vs +9.42 / +10.92).

**Caveats:**
- `load_rosters_weekly` doesn't document when in the week its status is captured, so "knowable on Friday" is an
  approximation.
- For a player who isn't on the report, the script also requires "no offensive snap", which is outcome information.
  It is harmless for reserve-list players, who can't play. It leaks a little for practice-squad regulars who were
  elevated and played (not counted). It undercounts traded regulars, who play for their new team.
- The "Questionable who sat" row (first script) defines "sat" as no stats row, so it carries the same small leak.
- The strengths were fit on the same 2022-2025 seasons as the record bands (audit weakness 4).

**Confidence:** medium-high: it passes both directions, with large samples and strengths close to the live ones. The
roster-status timing is the soft spot. **Apply:** in the vacated block of `pickcheck/nfl/extra.py` (receiving yards
and receptions only), also count regulars whose current weekly roster status is not ACT or INA. That means reading
`load_rosters_weekly` for the current season in `pickcheck/nfl/data.py`. Then refit `f_vac` in
`calibration/nfl_extra.json` on the new definition (drop-one, with snap trend). For Questionable regulars, a T-90
`--out` re-run is what turns the inactives gain into a live one (F5, F12). **Effort:** S-M. **Status:** a gap in a live
feature, new (round 1 and 2 never tested the live definition).

## F1. PFR weekly pressure counts as a free 2026 pressure source (own test)

**What it is.** nflverse `load_pfr_advstats(stat_type="pass", summary_level="week")` gives, per QB-game, `times_pressured`,
`times_hurried`, `times_hit`, `times_blitzed`, `times_sacked`, bad throws and drops, for 2018 on, **including the current
season** (the 2026 file had week 12's Thanksgiving games on Nov 29). The defensive file (`stat_type="def"`) adds per-defender
pressures, hurries, QB hits, blitzes, targets and missed tackles. Updates: nflverse dispatches the PFR job every 6 hours in
season (`pfr_update_data.yaml`; the GitHub schedule is off and an external cron dispatches it). PFR does not say who charts
these; I could not confirm the provider (searched, not found).

**Own test** (`research/backtests/A2_pfr_pressure.py`, output `.json`/`.log`): opponent pressure rate = pressures the
defense generated / the offenses' dropbacks, season to date, earlier weeks only, same construction as round 1's
participation `f_press`.
- Agreement with the participation `was_pressure` rate: team-game correlation 0.52, season-to-date 0.61 (0.46-0.55 by
  season). PFR's rate runs lower (mean 0.21 vs 0.30): a different charting definition.
- Alone, passing yards: gain +5.16 / +2.19 (Brier x 10,000, fit 2022-23 -> test 2024-25 and the reverse), b +0.36 / +0.53,
  1,727 QB-games. z-scored version +6.82 / +3.60. Fails for receiving yards (-2.0 / -2.9) and receptions (-1.0 / -0.3).
- Joint, passing yards next to blitz, play action, QB change and no-huddle: drop-one +4.32 (test 2024-25) and +3.04
  (test 2022-23), coefficients same sign. The participation version in the same harness: +10.77 / +18.31.
- Direction (checked in the script): the factor is `exp(defense's PFR pressure rate so far - 2018-2025 mean)` and b is
  positive in both fits, so against defenses that have pressured more, the engine's passing-yards distribution is scaled
  slightly UP. Round 1's participation version has the same sign (b +0.87 / +0.81). My reading (inference, untested): it
  corrects the engine's own opponent adjustment, which already marks good pass defenses down; it is not evidence that
  pressure helps passing. Worth a verifier's look before adoption.

**Confidence:** medium (one season-pair split each way, passes both, effect about a third of the participation version).
**Apply:** `pickcheck/nfl/extra.py` passing-yards features + `calibration/nfl_extra.json` (`passyd.keep`), data loader for
`pfr_pass_week_<season>` next to the snap counts in `pickcheck/nfl/data.py`. **Effort:** S-M. **Status:** new (round 1 tried
QB hits + sacks from play-by-play as the proxy and it failed; PFR's charted pressures are a different, better proxy).

## F2. ff_opportunity expected volume (own test)

**What it is.** `nflreadpy.load_ff_opportunity(seasons, stat_type="weekly", model_version="latest")`: per player-game
expected and actual receptions, receiving / rushing / passing yards, TDs, first downs, interceptions and fantasy points
(159 columns; 2026 through week 12 on Nov 29). Built by the ffverse `ffopportunity` package: xgboost/tidymodels models
**trained on nflverse play-by-play 2006-2020** and applied play by play (grade A: code read). Pass model inputs include air
yards, yards to the sticks and end zone, yard line, down and distance, pass location, xpass, score differential, Vegas WP,
implied team total, wind, temperature, roof, surface, QB hit, shotgun, no-huddle, receiver position; the rush model uses
run gap and location, yard line, down/distance, xpass, scramble flag and game context
(`research/data_cache/A2_ff_opportunity/src/ep_preprocess.R`). Update timing: the ffopportunity GitHub Action runs at
12:45 AM ET Friday (after TNF), 5:15 PM and 8:20 PM ET Sunday, and 12:45 AM ET Monday and Tuesday
(`ffopp_ep-update-data.yaml`). Since the model is frozen on 2006-2020, 2022-2025 predictions are out of sample.

**Own tests** (`research/backtests/A2_ff_opportunity.py` and `A2_ff_opportunity_joint.py`, house harness):
- "Luck" (expected so far / actual so far): fails everywhere (receiving yards +0.2 / +0.0, receptions -2.7 / -12.5,
  rushing +1.3 / -0.4, passing -7.9 / +6.9).
- Expected per game so far vs the engine's mean: fails for receiving yards (-3.8 / -0.7), receptions (-1.4 / -1.5) and
  passing yards (-4.4 / +4.1); **passes for rushing yards** (+2.91 / +1.77, b +0.17 / +0.16, 3,769 player-games).
- Joint, rushing yards, with the full live set (snap trend, vacated carries, bye): drop-one +1.73 / +4.07, same-sign
  coefficients (0.26 / 0.20).
- Split by position (decided after seeing the pooled result, so treat as exploratory): **QB rushing +21.65 / +8.56**
  (528 / 506 test games, b 0.27 / 0.46); **RB rushing -4.67 / +2.52** (fails).

**Confidence:** medium-low for QBs (big, same-sign gain both ways, but the split was chosen after the pooled look; needs a
confirmatory run, e.g. 2021 or the 2026 season once played). Fails for everything else (high confidence it adds nothing
there). **Apply:** QB branch of rushing yards in `pickcheck/nfl/extra.py`; cache `ff_opportunity_<season>` weekly in
`pickcheck/nfl/data.py`. **Effort:** S. **Status:** new.

## F3. FTN first-read target share (own test)

**What it is.** FTN charting (free via nflverse, 2022-2026, in season) codes `read_thrown` per pass: the read in the QB's
progression the ball went to. The nflverse dictionary says "0" = first read, "1" = second, "2" = third+, CHK checkdown,
DES designed, SD scramble drill. **The data contradict the dictionary**: on targeted passes "1" is 53-58% every season
2022-2026 and "0" is 0.1-1.6% (own check, below); a GitHub issue (nflverse/nflreadr #325) and at least two downstream
projects flag the same conflict and treat "1" as the dominant (first) read. Fantasy Points' paid "1READ %" (first read +
designed targets) is the commercial version of the idea.

Other evidence: a public research PR (hhavynn/fantasy #62, Oct 2026) found FTN first-read features "improved points error
modestly", in WRs and RBs, not TEs (grade C: secondary summary of a PR, not reproduced).

**Own code check** (`A2_first_read.json`): 55.1% of targeted passes 2022-2025 are coded "1". The hhavynn data contract
(`nfl_metrics_verified_contract.md`) finds the same (code "1" 50-60% of targets, "0" about 2% and mostly on run plays).

**Own test** (`research/backtests/A2_first_read.py`, house harness, receivers only). Feature = (first-read share of team
first-read targets so far + 0.03) / (target share so far + 0.03), earlier weeks only; spread 10th-90th percentile
0.46-1.37.
- First read ("1") only: fails (receiving yards +0.19 / +0.42, b +0.04 / +0.03: under the 0.5 bar; receptions -0.05 / +0.00).
- First read + designed ("1" or "DES"): passes the letter of the rule alone for receiving yards (+1.05 / +1.00, b +0.09 /
  +0.11, 7,583 player-games) but fails for receptions (+0.56 / -5.70). Joint with snap trend and vacated targets, drop-one is
  only +0.18 / +0.60.
- Reading: the engine's target share already carries what first-read share knows. My split-half check (F7, Q3) also shows
  first-read share stabilizes no faster than target share for WRs and TEs and much slower for RBs. Not worth adopting;
  that also means Fantasy Points' paid first-read data is unlikely to add much to THIS engine (inference, not tested on
  their data). hhavynn's "modest" fantasy-points gain was on a different model without a target-share base.

**Confidence:** medium (clean test; one feature form). **Apply:** none (don't add it to `pickcheck/nfl/extra.py`). Any
later FTN feature that uses `read_thrown` should state which code it treats as the first read. **Effort:** none.
**Status:** tested and failed (a new test; not in the round 1 or 2 lists).

## F4. Next Gen Stats: nflverse files vs the NGS site, and the new free "Next Gen Trends"

- **nflverse NGS** (`load_nextgen_stats`, passing / receiving / rushing, weekly and season, 2016 on): updated nightly
  3-5 AM ET in season (`ngs_update_ngs.yaml`, 07:07 UTC). A player appears in a week only if he met NGS's volume minimum,
  which caused round 1's selection-leak trap. Round 1 tested separation, YAC over expected, RYOE, CPOE, time to throw,
  stacked boxes; all dropped. The system shows NGS in the analytics panel only.
- **Next Gen Trends (NFL.com, launched about Nov 12, 2026)**: free team pages with blitz rate, pressure rate with and
  without a blitz, man vs zone and press rates, personnel, play selection, run schemes, a weekly table, updated after
  each week's games, with league percentile ranks; 28 dimensions per team, built on 75+ AWS models
  ([NFL.com](https://www.nfl.com/news/go-beyond-the-box-score-with-nfl-next-gen-trends-powered-by-aws),
  [SVG](https://www.sportsvideo.org/2026/11/12/aws-nfl-launch-next-gen-trends-opening-in-season-tracking-data-to-fans/)).
  SVG calls it the first time in-season NGS data has been free to all fans. This is the only free 2026 source found for
  **team man/zone and NGS pressure rates**. Catch: NFL.com terms limit use to personal, non-commercial purposes and bar
  "systematic retrieval ... to create or compile ... a collection, compilation, database" without written consent
  ([NFL terms](https://www.nfl.com/legal/terms/)); its subscription terms (Sep 2026) also bar scraping and bypassing robot
  exclusions. So: usable by hand (the owner reading a team page, or a screenshot sent to Claude) but not as an automated
  feed. Also: no history before 2026 here, so a feature built on it can't be backtested the house way; the participation
  file (2022-2025) is the backtest stand-in for the same quantities.
- **NFL Pro** (pro.nfl.com, part of NFL+ Premium): 95+ NGS player and team stats plus All-22; price on NFL's own pages,
  last seen as $14.99/month in an old article (not current, unverified). Personal-use terms; no export confirmed.
- **Big Data Bowl** (Kaggle): free NGS player tracking for selected weeks of past seasons; research only, not weekly.

**Status vs system:** NGS files: already have (panel only). Next Gen Trends: new, manual use only. **Effort:** S (a
"check the NGS Trends page" line in the news-check step) / L (anything automated: blocked by terms).
**Confidence:** high on what Next Gen Trends shows and on the terms (NFL's own pages plus SVG); low on the NFL Pro price
(an old article). **Apply:** for passing-yards picks, the news check can read the opponent's Next Gen Trends page (blitz,
pressure, man/zone) as display-only context in the report. It can't change the verdict: there's no pre-2026 history to
backtest, and round 1 dropped every NGS feature it tested.

## F5. Injuries and practice reports (Q11)

**What nflverse has** (`load_injuries`, 2009 on; repo has 2021-2026): one row per player-week with team, position,
`report_primary_injury`, `report_status` (Out / Doubtful / Questionable / blank; a few "Note"), `practice_primary_injury`,
`practice_status` (DNP / Limited / Full). Source: the NFL API via nflverse's private `nflapi` package
(`rosters_update-injuries.R`). Own checks on the repo files:
- **Only the last practice day survives.** One row per player-week; the Wednesday and Thursday statuses are overwritten.
  (Also stated by the practice-report-archive README and the nfl_mcp backtest notes.)
- **`date_modified` was dropped in 2025.** 2024 rows carry it (all non-null); the 2025 and 2026 files have no such column,
  so there is no timestamp for when a status was posted.
- Refresh: the rosters/injuries/depth-charts workflow is dispatched by an external cron (the GitHub schedule, "every day at
  7:07 AM UTC", is commented out because it fired ~10 hours late); the nflverse schedule page says injuries update daily
  at 7 AM UTC in season. So the Friday final report is in nflverse by Saturday morning; Sunday inactives never arrive
  before kickoff. The system refreshes injuries every 6 hours, which can't beat the source's once a day.

**Official timing** (secondary sources, grade C; the league's policy page didn't surface): practice reports Wednesday,
Thursday, Friday for a Sunday game; the game-status report (Out / Doubtful / Questionable) is due Friday by 4:00 PM ET
(Saturday for Monday games); Doubtful exists only on the final report; inactives about 90 minutes before kickoff
([Splash Sports](https://splashsports.com/blog/nfl-pickem-injury-reports-inactives), [Quartz](https://qz.com/nfl-injury-report-questionable-doubtful-out)).
Probable was dropped (2016) because about 95% of Probable players played.

**What Questionable means in data** (own check, `research/backtests/A2_injury_status.py`; A1's `A1_injury_timing.py`
agrees): played = any snap in PFR snap counts, regular season 2021-2026.
- QB/RB/WR/TE Questionable: played 61-70% by season (2021 0.698, 2022 0.684, 2023 0.634, 2024 0.610, 2025 0.651, 2026
  0.638 so far). By last practice day: DNP 45%, Limited 67%, Full 76%. Doubtful 0-1%, Out ~0%.
- **QBs Questionable played only 36% (206 cases)**, far below every other position (WR 70%, RB 65%, TE 69%).
  - Added Nov 30, split by role going in (`research/backtests/A2_injury_qb.py`; played = any offensive snap):
    - Starting QBs (50%+ of snaps so far, 2+ games) played 45% (134). Backups played 28% (25). QBs with fewer than 2
      earlier games that season, early-season starters included, played 17% (47). So the 36% is partly backups, but
      injured starters still sit more often than not.
    - Starter rates by season: 25%-56% on 20-28 cases each, which is noisy.
    - Regulars (40%+ snaps so far) at the other positions play more often than the pooled rates: RB 72% (281), WR 74%
      (659), TE 76% (240). Players below 40% of snaps play 52-54%.
- Team habits: team-level Questionable play rates range 49%-83% pooled, but year-to-year correlation is only 0.18-0.44:
  mostly noise, not a stable team trait.
- **When a Questionable skill player plays, his role is nearly intact**: offensive snap share vs his own season average
  so far (players averaging 40%+): median ratio 0.96 (DNP last day, 109), 0.97 (Limited, 628), 0.93 (Full, 177); means
  0.89-0.92. Not on the report: median 1.01 (3,022).
- Round 2 already tested "Questionable / DNP / Limited" as prop features and dropped them (passed alone in one market on 46
  games, none survived jointly).

**Cost of acting on the Friday report vs inactives (inference from the above):** for a Questionable starter the main risk
is the ~1-in-3 chance he doesn't play (props are usually voided if he doesn't play, but a teammate's prop is not); if he
plays, expect ~90-96% of his usual snaps. For teammates (vacated targets/carries), acting before inactives means pricing a
~35% chance the volume frees up. The live system handles this only via `--out` overrides. Line-movement timing around
news: only practitioner blogs (grade D) found; no measured study. Measuring it needs timestamped prop prices (A1).

**New free source: daily practice progression.** `russellkt/practice-report-archive` (GitHub, CC BY 4.0) captures the
NFL.com practice report twice a day Wednesday-Saturday since Sep 9, 2026 and assembles Wed/Thu/Fri series per player
(`progression/progression.json`), with capture timestamps per day. It can't be backfilled ("a day not captured is gone"),
so it's 2026-only: too short for a two-direction test now, but a free point-in-time feed for display and for accumulating
history (`research/data_cache/A2_practice_archive/README.md`). Caveat: it is derived by scraping nfl.com, whose terms bar
systematic retrieval; the repo's author argues the filing is a public fact. Reading the repo is not scraping nfl.com, but
flag it to the owner.

**Status:** injuries: already have. Practice progression: new. Questionable-starter play rates: new (display).
**Effort:** S for display; M to add a "chance he plays" line to the report.
**Confidence:** high on the file's contents, the lost timestamp and the play rates (own checks; thousands of
player-weeks), medium on the QB rates (206 cases, 134 of them starters), medium-low on official deadlines (grade C
secondary sources only). **Apply:** in the injuries/checks section of the NFL prop report (`pickcheck/nfl/props.py`):
- Show a Questionable player's base rate by role (a starting QB 45%; an RB, WR or TE regular 72-76%) and by last
  practice day for skill players (DNP 45%, Limited 67%, Full 76%).
- Show the practice progression from the archive's `progression.json` when it has the player.
- Keep the T-90 inactives check in the CLAUDE.md news step.

None of these change the verdict: round 2 dropped the status features.

## F6. Depth charts and weekly rosters

- **Depth charts** (`load_depth_charts`): until 2024, NFL-sourced weekly depth charts (`club_code`, `week`,
  `depth_team`, `formation`, `depth_position`). **From 2025 the source is ESPN** (nflreadr 1.5.0 NEWS: "the data source had
  to be changed from NFL Data Exchange to ESPN"; `update-depth-charts.R` calls `nflverse.espn::espn_depth_charts`), with a
  new structure: `dt` (ISO timestamp), `pos_grp`, `pos_abb`, `pos_slot`, `pos_rank`, `espn_id`, `gsis_id`. Each daily
  pull is appended with a new timestamp, so 2025+ is genuinely point-in-time. Own check of the 2026 file: 326 snapshots from
  Mar 22 to Nov 29, 2026, median gap 0.95 days, 2.8% of rows without a gsis_id.
  **Owner-rule question:** the 2025+ depth charts are ESPN data redistributed by nflverse. The README allows
  "sportsdataverse's open files on GitHub", and reading a GitHub release isn't touching espn.com, but the content is ESPN's.
  Needs the owner's call before use.
- Evidence it helps: hhavynn/fantasy #62 (grade C) tested "depth-chart change" features from the timestamped nflverse depth
  charts and rejected them; all the value was in the static pregame tier, 53% of it from backup QBs. Combined with FTN
  first-read it was no better than depth alone. Consistent with this system's finding that snap trend + vacated volume
  already carry role changes.
- **Weekly rosters** (`load_rosters_weekly`, 2002 on): per team-week status codes (ACT, RES, INA, DEV, CUT ...), IDs for
  many providers (gsis, pfr, pff, sportradar, sleeper, rotowire, fantasy_data). Updated daily at 7 AM UTC. Useful as an ID
  map; the INA status is post hoc, not a pre-game inactives feed.

**Status:** not used; **Effort:** S to display, M to test (2025-2026 only for the timestamped version).
**Confidence:** high on the source change and the timestamps (nflreadr NEWS, the workflow code, own check); low that depth
charts would add anything here (one grade C outside test, though it agrees with the system's own results). **Apply:**
nothing until the owner rules on ESPN-sourced data. If he allows it, add a display-only depth rank for the player and his
position group to the checks section of `pickcheck/nfl/props.py`, and test the backup-QB case only, using 2025-2026
timestamped snapshots against `extra._starter`. Weekly rosters: use them as an ID crosswalk and for reserve-list status
(F0's follow-up does this).

## F7. Participation (routes, pressure, coverage): 2026 timing and substitutes (Q3, Q7)

- **When 2026 arrives:** nflverse's schedule page: participation from 2023 on is FTN's and is provided "after all
  post-season games are completed. It does not update during the season!" The 2025 file was announced live on about
  Feb 10, 2026 (nflverse maintainer's post, seen via search; single source). Expect 2026 around February 2027. License
  CC-BY-SA 4.0, credit "FTN Data via nflverse". Pre-2023 data was NGS's (that source died during 2023).
- **Fields:** `offense_players` / `defense_players` (gsis ids on the field), formation, personnel, defenders in box, number
  of pass rushers, `time_to_throw`, `was_pressure`, `route` (primary receiver's route), `defense_man_zone_type`,
  `defense_coverage_type`; `ngs_air_yards` is NA from 2024.
- **Route participation proxy, own check** (`research/backtests/A2_route_proxy.py`): "dropback participation" (share of
  team dropbacks a player was on the field) vs his PFR offensive snap share, 2022-2025: season-to-date correlation 0.98 WR,
  0.96 TE, 0.95 RB (per game 0.95 / 0.93 / 0.90). For next-game target share, target share so far is the best single
  predictor (r 0.67 WR, 0.72 TE, 0.53 RB); adding dropback participation adds nothing for WRs (R^2 0.4478 -> 0.4479) or
  RBs, and a sliver for TEs (0.517 -> 0.522). Targets per dropback-on-field (a TPRR proxy) was the weakest. Caveat: being on
  the field on a dropback is not running a route (TEs and RBs block), so this understates true route data a little.
  Reading: for this engine, which already uses target share and snap trend, free routes would add little; paid route data
  matters more for TEs.
- **How fast each free volume metric stabilizes (Q3), own check** (`research/backtests/A2_stabilization.py`): split-half
  (odd vs even of a player's first 8 games at 30%+ snaps, 2022-2025), Spearman-Brown to games needed for reliability 0.7:

  | Metric | WR (459) | TE (274) | RB (207) |
  | --- | --- | --- | --- |
  | Snap share (PFR) | 1.4 g | 1.0 g | 1.5 g |
  | Dropback participation (~route participation, participation file) | 1.6 g | 0.7 g | 1.4 g |
  | Target share | 2.3 g | 1.9 g | 4.4 g |
  | First-read share (FTN "1") | 2.9 g | 2.7 g | 12.0 g |
  | Air-yards share | 3.9 g | 3.3 g | 25.2 g |
  | Targets per dropback on field (~TPRR) | 5.1 g | 7.7 g | 10.1 g |
  | Yards per target | 45 g | 119 g | 70 g |

  Among regulars, role (snaps, routes) is readable after 1-2 games and target share after 2-4; TPRR takes 5-10 games, and
  yards per target basically never stabilizes within a season (so efficiency needs heavy shrinkage, which the engine does).
  Caveat: restricted to 30%+-snap regulars, which narrows the spread and lowers reliabilities; the ranking is the point.
  Outside sources agree on the order: target share is the stickiest usage stat year to year (SumerSports, ~0.70 for WRs);
  an older Football Perspective study found TPRR the most stable route stat year to year (R^2 0.41 vs 0.08 for yards per
  target), consistent with yards per target being noise.
- **Free 2026 substitutes found:** pressure: PFR weekly (F1, tested); team blitz: FTN (already live); team man/zone and
  NGS pressure: Next Gen Trends (F4, manual only); routes run: sites like Fantasy Life's Utilization Report, StatRankings,
  Dynatyze, HeatRadar publish 2026 route counts, but each either charts its own or doesn't say where the numbers come from
  (grade C) and none offers a licensed bulk download found. First-read share: FTN read_thrown (F3).

**Confidence:** high that 2026 participation won't arrive in season (nflverse's own schedule page; the Feb 10, 2026 date
for the 2025 file rests on one search snippet of an X post). The route proxy and stabilization checks are medium: own
checks, one proxy, regulars only. **Apply:** nothing live now. When the 2026 participation file lands (about February
2027), rerun round 1's pressure feature on 2022-2026 in the house harness (`research/nfl_tests.py`). Keep PFR pressure
(F1) for in-season use. Don't add free route counts to `pickcheck/nfl/yards.py`: target share already carries what they
know. **Effort:** S (rerun when the file lands). **Status:** participation: research only (2022-2025 on disk). Route
proxy and stabilization: new checks, no change to the system.

## F8. FTN charting (fields, timing, license)

- Fields (nflverse dictionary): hash, QB location, backfield count, box count, no-huddle, motion, play action, screen, RPO,
  trick play, QB out of pocket, interception-worthy, throwaway, read thrown, catchable, contested, created reception, drop,
  QB sneak, blitzers, pass rushers, QB-fault sack, `date_pulled`.
- Timing: nflverse polls FTN every 6 hours Sep-Feb (`ftn_update_ftn.yaml`); nflreadr's original note said "within 48 hours
  after a game". Own check of the 2026 file's `date_pulled`: week 9 pulled Nov 12 00:01 UTC, week 10 Nov 18 18:01, week 11
  Nov 26 00:01 (i.e. Tuesday night to Wednesday after the Sunday games); week 12's five Thanksgiving-weekend games already
  on Nov 29. hhavynn #62 measured 40-71 hours after a week's last game in 2026. So FTN data is in by Wednesday: fine for
  Sunday, tight for Thursday games.
- **`date_pulled` is overwritten on rebuilds:** every week of the 2025 file shows the same 2026-09-22 20:52 UTC, so it
  can't reconstruct historical availability.
- License: CC-BY-SA 4.0 (nflreadr NEWS for participation; hhavynn treats FTN charting the same way), credit FTN Data via
  nflverse; share-alike applies to published derivatives (the owner's private use is unaffected; a published board built
  on it would need the credit and license).
- Paid FTN Data: CSV package $599; API $3,000/yr private use, $5,000/yr commercial, with participation for skill positions
  and charting back to 2019 ([FTN pricing](https://www.ftndata.com/pricing)). Paid participation in season is the one
  route to 2026 routes/pressure/coverage from the same source as the backtest data.
- Added 2026-11-30 (own check): in the 2026 file, weeks 1-8 already carry re-pull dates (Oct 5 - Nov 4), so even
  within a season only the latest few weeks show when they first landed. Per-week values as of Nov 29 are saved in
  `research/data_cache/A2_ftn_date_pulled_2026.csv`.

**Confidence:** high (dictionary, workflow file, own checks of `date_pulled`). **Apply:** already live (blitz, play
action and no-huddle in `pickcheck/nfl/extra.py`). Two cautions:
- For a Thursday game, the previous week may not be in yet: 40-71 hours after Monday night runs from Wednesday
  afternoon to Thursday night.
- Never use `date_pulled` as a point-in-time stamp in backtests.

A published board built on FTN fields needs the "FTN Data via nflverse" credit (CC-BY-SA). **Effort:** S. **Status:**
already have; the timing caveats are new.

## F9. Weather

- **NWS** (api.weather.gov): what the system uses live; forecast only, free, no key.
- **The schedule's weather fields** (own check, `research/backtests/A2_weather_fields.py`): numeric `wind` coverage for
  outdoor/open games: 2014-2021 94-100%, **2022 51%**, 2023 79%, 2024-2025 97-98%, **2026 38% (none after week 4)**. The
  play-by-play `weather` text ("Temp: 37° F, Humidity: 89%, Wind: SW 13 mph") parses for 95-100% of games 2022-2026.
  Agreement where both exist: exact 93-100% in 2014-2020 and 2023-2026, but **only 11-13% in 2021-2022** (mean gap
  2.6-3.2 mph, r 0.67-0.75): two different measurements in those seasons. 15+ mph games found in 2022: 13 numeric vs 20
  with text filled in; 2026: 0 vs 8. The weather calibration (`nfl_weather.json`) says its backtests "use actual kickoff
  wind from nflverse"; if that was the numeric field, 2022 was half-missing, which may explain part of the receiving
  factor's season drift (audit weakness 5). Refits should fill from the text.
- **Open-Meteo** (free for non-commercial use, no key, CC BY 4.0): Historical Forecast API (stitched past model runs,
  about 2022 on) and **Previous Runs API**: the value predicted 1-7 days before the valid time, most models archived from
  January 2024 ([docs](https://open-meteo.com/en/docs/previous-runs-api)). This is the only free source found that answers
  "what did the forecast say on Friday", needed to test whether forecast wind (what the system acts on) is as predictive
  as observed wind (what it was fitted on). Not reachable from this container (only raw GitHub and PyPI are), so untested.

**Confidence:** high on field coverage and the disagreement (own check). Medium-low on the reading that 2022's holes
explain part of the receiving factor's drift: it's an inference, and I didn't refit. **Apply:**
- Refit `pickcheck/calibration/nfl_weather.json` with kickoff wind filled from the play-by-play text, then compare the
  factors by season.
- In `pickcheck/nfl/weather.py`, nothing changes live: it uses the NWS forecast, not the schedule fields.
- Open-Meteo needs api.open-meteo.com allowed on the `refactored-sniffle` environment (an owner approval) and a
  non-commercial use check. Then run a forecast-vs-observed wind test for 2024-2026.

**Effort:** S (refit) / M (Open-Meteo, including the environment change). **Status:** NWS live: have. Text fill: new.
Open-Meteo: new, untested.

## F10. nflverse inventory (what each dataset holds, timing, history, point-in-time caveats)

Sources: nflverse schedule page, nflreadr loaders/dictionaries/NEWS, the GitHub Action files (all cached in
`research/data_cache/A2_nflverse_docs/`), hhavynn's freshness audit (grade B), and own checks on `data/nfl/`. License: nflverse
data generally CC BY 4.0; FTN-derived files (charting, participation 2023+) CC-BY-SA 4.0 with credit "FTN Data via
nflverse". "Uses" = audit section 3.

| Dataset (nflreadpy) | What it holds | Grain | History | In-season update | Point-in-time caveats | Uses |
| --- | --- | --- | --- | --- | --- | --- |
| `load_pbp` | every play: EPA, WP, CPOE, air yards, xYAC, xpass/pass_oe, weather text | play | 1999+ | nightly after game days + game-day runs; raw JSON ~15 min after a game | stat corrections Mon-Wed: Thursday's file is the cleanest; nflfastR model columns (cp, xyac, xpass) are model outputs refit occasionally | yes |
| `load_player_stats` | box-score stats per player-week | player-week | 1999+ | same as pbp | a player with no stat in a game has no row (this matters: F0) | yes |
| `load_snap_counts` | offense/defense/ST snaps and % (PFR) | player-game | 2012+ | dispatched every 6 h in season | PFR ids (join via players.pfr_id); scraped from PFR (job uses a scraping-proxy key) | yes |
| `load_schedules` | games, results, spread/total/moneylines, QBs, rest, roof, surface, temp, wind, referee | game | 1999+ | every 5 minutes | lines move until kickoff: a past game's line is the close; numeric temp/wind have holes (F9); listed starting QB can lag news (audit item 12) | yes |
| `load_injuries` | final report status + last practice status per player-week | player-week | 2009+ | daily (07:00 UTC dispatch) | only the last practice day; no timestamp since 2025 (`date_modified` dropped); reserve-list players are not on it | yes |
| `load_depth_charts` | to 2024: weekly NFL depth charts; 2025+: ESPN depth charts, appended daily with `dt` | player-snapshot | 2001+ | daily 07:00 UTC | 2025+ genuinely timestamped (326 snapshots in 2026 to date); pre-2025 is per week, time unknown; ESPN-sourced from 2025 (owner rule) | no |
| `load_rosters` / `load_rosters_weekly` | roster, status codes (ACT, RES, INA, DEV, CUT, TRD...), many provider ids | player-season / player-week | 1920+ / 2002+ | daily 07:00 UTC | weekly status time-of-capture not documented; good id crosswalk (pff, sportradar, rotowire, sleeper, fantasy_data) | no (players.parquet used) |
| `load_participation` | players on field, formation, personnel, box, rushers, time to throw, pressure, route, man/zone, coverage | play | 2016+ (2016-22 NGS, 2023+ FTN) | **none: after the postseason** (2025 file Feb 10, 2026) | no 2026 data until ~Feb 2027 | research only |
| `load_ftn_charting` | play action, RPO, screens, motion, blitzers, rushers, read thrown, catchable, drops... | play | 2022+ | polled every 6 h; lands ~1-3 days after games (by Wednesday) | `date_pulled` overwritten on rebuilds; `read_thrown` codes disputed (F3) | yes (blitz, PA, no-huddle) |
| `load_nextgen_stats` | NGS passing/receiving/rushing (separation, CPOE, RYOE, time to throw...) | player-week, season (week 0) | 2016+ (RYOE 2018+) | nightly 3-5 AM ET | player listed only above NGS volume minimums (selection leak, round 1); week 0 = season totals (leak if joined by season) | panel only |
| `load_pfr_advstats` | pass: pressures, hurries, hits, blitzed, bad throws, drops; rush: yards before/after contact, broken tackles; rec: drops, broken tackles; def: pressures, blitzes, targets allowed, missed tackles | player-game, season | 2018+ | dispatched every 6 h; lags 1-3 days (hhavynn: TNF still missing 2.5 days later once) | provider of the charting not stated by PFR | no -> F1 |
| `load_ff_opportunity` | expected vs actual receptions, yards, TDs, first downs, fantasy points | player-game, play | 2006+ | after each game window (Fri, Sun x2, Mon, Tue) | model frozen on 2006-2020 data | no -> F2 |
| `load_officials`, `load_contracts`, `load_trades`, `load_combine`, `load_draft_picks`, `load_ff_playerids`, `load_ff_rankings` | officials per game, OTC contracts, trades, combine, draft, cross-site ids, FantasyPros ranks (weekly archive 2019+) | various | various | various | rankings are expert consensus (D-grade as a signal) | referee tested in round 2 (failed) |

**Confidence:** high (workflow files, dictionaries and own checks). Update times are the jobs' schedules: an external
cron dispatches several of them, so actual arrival can lag. **Apply:** this is the reference table for Phase 2; the
actions are in F0, F1, F2, F5, F8 and F9. One cheap addition: a freshness line in the NFL report showing the latest week
in each input file (injuries, snap counts, FTN, player stats) against the current week. A local download time wouldn't
catch a stalled upstream job, because `pickcheck/nfl/data.py` re-downloads on its own schedule whether or not the
upstream file changed. **Effort:** S. **Status:** inventory; the freshness line is new.

## F11. Paid and other player-data sources

| Source | What it has | Grain / history | Weekly timing | Access, cost (vendor's own page unless noted) | License / terms | Uses |
| --- | --- | --- | --- | --- | --- | --- |
| **Pro Football Reference** | box scores, snap counts, advanced passing/rushing/receiving/defense (pressures, bad throws, broken tackles, YBC/YAC) | player-game; advanced 2018+ | 1-3 days after games | free web; no API; 20 requests/minute bot limit | reuse with credit; no competing databases; **no use to train AI models**; nflverse is the sanctioned-looking route (its PFR job uses a scraping proxy: flag) | via nflverse |
| **PFF** | grades, Premium Stats (routes, coverage, pressure, alignment), Premium Stats Pro (50+ more data points, CSV) | player-game, 2006+ ("20+ years") | Monday-Tuesday (not verified) | PFF+ $99.99/yr incl. Premium Stats ($9.99/mo without); **PFF Pro $199.99/yr adds the API** ([pricing](https://www.pff.com/subscribe), [API](https://developer.pff.com/)); Black Friday 2026 promo on PFF+ seen | personal use only while subscribed; no redistribution | no |
| **FTN Data** | full charting + **in-season skill-position participation** (routes, coverage, pressure) | play, 2019+ | ~1-3 days | CSV $599; API $3,000/yr private, $5,000/yr commercial ([pricing](https://www.ftndata.com/pricing)) | per contract | free subset via nflverse |
| **Fantasy Points Data Suite 2.0** | hand-charted routes (screen blockers excluded), route share, TPRR, first-read and designed targets, coverage matrix (man/zone, shells) | player-week | weekly | $200/yr listed (one 2025 newsletter said no extra charge for subscribers: conflict) ([FP](https://www.fantasypoints.com/data)) | subscriber use | no |
| **Sports Info Solutions DataHub** | free DataHub (dozens of stats, Total Points); Pro: sortable/downloadable, route data, blown blocks, broken tackles | player-season/game | weekly | Pro NFL $99.99/mo or $749.99/yr ([FAQ](https://pro.sisdatahub.com/Home/FAQ)) | private/media use; 1,000 queries/week cap | no |
| **Reception Perception** (Matt Harmon) | WR success rate vs man / zone / press, by route and alignment, from a charted game sample | player-season profiles | offseason / periodic, not weekly | subscription (price not found) | personal | no |
| **NFL Pro / NFL+ Premium** | 95+ NGS player and team stats, All-22 | player/team, current | weekly | NFL+ Premium (price not verified) | personal, no scraping | no |
| **Next Gen Trends** (free) | team blitz, pressure with/without blitz, man/zone/press, personnel, play selection, weekly table | team-week, 2026 | after each week | free on NFL.com | no systematic retrieval (F4) | no |
| **SumerSports** | team/personnel tendencies, model-charted plays from licensed Genius Sports tracking; SumerLive | team/player | live/weekly | first game each week free; SumerPass paid | subscriber | no |
| **ESPN Analytics** (pass-rush / pass-block / run-stop win rate, receiver tracking) | exists, NGS-tracking based | player/team | weekly | **excluded by the owner's rule (never ESPN)**: note only | n/a | no |
| **Big Data Bowl** | raw NGS tracking (2026 edition: 2023 weeks 1-18, 10 Hz) | frame | one-off releases | free on Kaggle | CC BY-NC 4.0 | no (research only) |
| **SportsDataIO / Sportradar** | injuries (SportsDataIO's injured-players feed refreshes every minute), depth charts, transactions | player | live | quote-based; SportsDataIO NFL trial scope limited | commercial licence | no |

Reading: for this engine the paid data that could matter is **in-season pressure and coverage** (FTN API with participation,
PFF Pro) since round 1 showed pressure is worth +15 / +23 and the free PFR proxy recovers about a third of it. Routes and
first-read data look less valuable here (F3, F7). Recommend testing before paying: the cheapest test is PFF Pro ($199.99)
or FP Data ($200) for one season's history, rebuilt into the house harness; the FTN API ($3,000) is the only one whose
fields match the backtest data exactly.

**Confidence:** high on prices and terms where the vendor's own page was read (PFF, FTN, SIS, the FP list price, PFR).
Low on the Reception Perception price (not found), the NFL Pro price (old article), PFF's weekly timing and the FP
price conflict. The "what would matter" reading is inference from round 1 and F1, not a test on vendor data.
**Apply:** nothing until a test. If the owner wants to try one, CLAUDE.md's rule applies: explain the service, cost,
limits and catch before asking him to sign up. Map IDs via `load_rosters_weekly` (pff and sportradar ids), then rerun
the pressure feature in `research/nfl_tests.py`. **Effort:** M-L (purchase, ID mapping, harness rebuild). **Status:**
new; none used.

## F12. Injury and news feeds (Q11)

| Feed | What / when | Cost, access | Use here |
| --- | --- | --- | --- |
| **nfl.com/injuries** (official) | the league's practice report (Wed/Thu/Fri, one column overwritten daily) and Friday game status | free page; NFL terms bar systematic retrieval; NFL.com JSON API needs OAuth (401 seen by a third party) | manual reading in the news check |
| **Club websites** | official inactives posts ~90 minutes before kickoff (e.g. newyorkjets.com, patriots.com, giants.com on Nov 29, 2026), injury reports | free | best free official source for inactives; manual |
| **nflverse injuries** | final status + last practice day; daily | free | live (`--out` overrides fill the gap) |
| **russellkt/practice-report-archive** | daily Wed/Thu/Fri/Sat practice captures since Sep 9, 2026, with capture times; current week in `progression/progression.json` (353 players for the week of Nov 25), past weeks rebuildable from `data/` snapshots | free, CC BY 4.0 (derived from nfl.com) | new: practice trend display; history for future tests |
| **Sleeper API** | player map with `injury_status` (free, no key; ~15 MB dump; Inactive status rarely set; `practice_participation` essentially empty) | free | weak; not a substitute |
| **RotoWire** | news and injury notes (incl. inactive notes posted 15-30 min after the lists, per nfl_mcp's 2026 check) | contract; resold via OpticOdds | no |
| **SportsDataIO / Sportradar** | injuries, transactions, depth charts; SportsDataIO's feed refreshes every minute | quote-based | no |
| **MySportsFeeds** | NFL injuries among feeds; free for non-commercial developers (unverified detail) | free tier | not checked |

**Timing summary (Q11):** practice reports Wed-Fri afternoons; game status Friday 4 PM ET (Saturday for Monday games);
nflverse picks the final report up on its next daily run (Saturday ~07:00 UTC); inactives ~90 min before kickoff are only
on club sites / news (and in ESPN feeds, excluded). Sportsbook rules: FanDuel voids a player prop if the player is inactive
or plays no snap; DraftKings needs one snap; Bovada differs ([FanDuel](https://support.fanduel.com/s/article/What-happens-to-my-prop-bet-if-a-player-is-inactive-or-injured)).
So for a Questionable player's OWN prop the Friday risk is mostly a void, plus a ~4-10% snap cut if he plays (F5); for a
TEAMMATE's prop (vacated volume) acting on Friday means pricing a 30-35% chance the volume frees up, and F0 shows the
backtested value of vacated targets depends on knowing who actually sat. (Added Nov 30: a Friday-knowable version that
adds reserve-list regulars also passes; see F0.) How fast lines move on news: no measured study
found (only grade-D blog claims that props reprice slower than spreads); measuring it needs timestamped prop prices (A1).

**Confidence:** high on the official and nflverse timing and on FanDuel's void rule (its own page). Medium on Sleeper
(own description plus one third-party check). Low on MySportsFeeds (not checked) and on line-movement speed (no
measured source). **Apply:** add two items to the CLAUDE.md news step for NFL props:
- At T-90, read the club-site inactives for both teams, then re-run with `--out` for any regular ruled out. In F0,
  adding Questionable regulars who sat (known only at T-90) is one of the two ways vacated targets pass.
- Read the practice archive's progression for any Questionable player.

No paid feed. **Effort:** S. **Status:** nflverse injuries and the manual news check: have. Practice archive and the
T-90 re-run rule: new. The other feeds: not used.

## Findings at a glance

Status: "new" = not in the system; "have" = already used. The paths are under `pickcheck/` unless shown otherwise.

| # | Finding | Confidence | Apply to the system | Effort | Status |
| --- | --- | --- | --- | --- | --- |
| F0 | Built from Friday-knowable data, the live vacated-targets rule (Out/Doubtful) fails one direction (rec yds +7.97 / -0.36). Adding reserve-list and off-roster regulars passes (+12.62 / +6.08; receptions +11.20 / +6.45). Vacated carries pass as built. The "played, no stat" leak is small | Medium-high | `nfl/extra.py` vacated block + a current-season `load_rosters_weekly` loader in `nfl/data.py`; refit `f_vac` in `calibration/nfl_extra.json` (drop-one) | S-M | new (a gap in a live feature) |
| F1 | PFR weekly pressure rate passes for passing yards, alone and next to the four live features (drop-one +4.3 / +3.0), at about a quarter to a third of participation pressure's value | Medium (sign needs a verifier) | `nfl/extra.py` passing features, `pfr_pass_week` loader, `passyd.keep` | S-M | new |
| F2 | ff_opportunity expected rushing yards helps QB rushing (+21.7 / +8.6) and fails for everything else | Medium-low (split chosen after the pooled look) | QB branch of rushing yards in `nfl/extra.py`, after a confirmatory run | S | new |
| F3 | FTN first-read share adds nothing over target share; `read_thrown` codes contradict the dictionary | Medium | none | none | tested, failed |
| F4 | Next Gen Trends (free since Nov 12, 2026) is the only free 2026 team man/zone and NGS pressure source; terms bar automated use | High (exists, terms); low (NFL Pro price) | Manual display in the news check for passing props; no verdict change | S (manual) / L (blocked) | new (manual only); NGS files: have |
| F5 | The injury file keeps only the last practice day and has had no timestamp since 2025. Questionable regulars play 72-76% (starting QBs 45%), keeping about 96% of their snaps (median). The practice archive has had Wed-Fri progression since Sep 2026 | High (QB rates medium) | Display in the report's checks section of `nfl/props.py`; news step | S-M | have (injuries); new (rates, archive) |
| F6 | Depth charts are ESPN-sourced and timestamped from 2025; outside evidence says they add little beyond backup QBs | High (source); low (value) | Owner ruling first; then display only | S / M to test | not used |
| F7 | 2026 participation arrives only after the postseason (about Feb 2027). Free route proxies add nothing over target share. Usage stabilizes before efficiency | High (timing); medium (checks) | Rerun round 1's pressure feature in `research/nfl_tests.py` when the file lands | S | research only |
| F8 | FTN lands Tue-Wed after a week. `date_pulled` is overwritten, even within 2026 (weeks 1-8) | High | Already live; Thursday-game and point-in-time cautions; CC-BY-SA credit on anything published | S | have (caveats new) |
| F9 | Schedule wind is missing for 49% of outdoor 2022 games and for 2026 after week 4; the play-by-play text fills it; Open-Meteo archives past forecasts | High (coverage); medium-low (drift link) | Refit `calibration/nfl_weather.json` with text-filled wind; Open-Meteo needs a host on the environment | S / M | new (NWS live: have) |
| F10 | nflverse inventory: timing, history and point-in-time traps; several jobs depend on an external cron | High | Phase 2 reference; a freshness line (latest week in each file) in the NFL report | S | inventory |
| F11 | Paid: in-season pressure/coverage (FTN API, PFF Pro) is the paid data most likely to matter; routes and first-read less so | High (prices read); low (RP, NFL Pro, FP conflict) | None until a test; CLAUDE.md's account/payment rule | M-L | new, none used |
| F12 | Inactives (T-90) reach this system only through club sites and news (ESPN excluded); nflverse can't deliver them before kickoff | High (official timing); low (MySportsFeeds, line speed) | A T-90 inactives step and `--out` re-run in the CLAUDE.md news step | S | partly have (manual news check) |

## Open questions

Each one says why it's still open and what would settle it.

1. **F0, joint and combined versions.** Two things weren't run (time):
   - whether the Friday + reserve-list vacated-targets version keeps its gain next to snap trend (drop-one, like round
     1's joint test);
   - whether adding Questionable-who-sat at T-90 on top beats either version alone.

   One more harness run settles both, and it should come before `f_vac` is changed.
2. **F0, when the weekly roster status is captured.** `load_rosters_weekly` doesn't say when in the week its status is
   taken. "Knowable by Friday" assumes it's before kickoff. Snapshotting the current-season file daily for two or three
   weeks and comparing it against reserve moves would settle it.
3. **F1, the sign.** Higher opponent pressure scales passing yards UP in both fits, and in round 1's participation
   version too. My reading, that it corrects the engine's own opponent adjustment, is untested. A refit with the
   engine's opponent factor removed, or with pressure interacted with it, would settle it.
4. **F1, who charts PFR's pressures**, and whether the definition changed during 2018-2026. I searched on Nov 29 and
   found nothing; there's no search budget left to try again. This matters for the feature's stability across seasons.
5. **F2, a confirmatory QB-only test** on data not used to choose the split: 2021 as a test season, or 2026 once it's
   complete. Not run.
6. **F3, FTN's own meaning of the `read_thrown` codes.** I couldn't check whether nflreadr #325 has been resolved: this
   session's GitHub access doesn't cover that repo (403 "not enabled"), and no search budget is left. It matters little
   for F3: under the dictionary's reading, code "0" covers about 1% of targets, too few for a share feature, and the
   dominant code "1" failed.
7. **F4, licensed access to Next Gen Trends.** Whether NFL will offer an export or past seasons is unknown. Until it
   does, nothing built on it can be backtested.
8. **F5/F12, a primary source for the injury-report deadlines** (Friday 4:00 PM ET; Saturday for Monday games). Only
   secondary sources were found; the league's policy page didn't surface.
9. **Owner rulings needed (data rules):**
   - nflverse's 2025+ depth charts are ESPN content (F6).
   - The practice-report archive is derived from automated captures of nfl.com (F5).
   - The PFR snap counts the system already uses, and the PFR advanced stats F1 would add, come from an nflverse job
     that uses a scraping-proxy key (F10, F11).
10. **F9, forecast vs observed wind.** Is forecast wind (what the system acts on) as predictive as kickoff wind (what it
    was fit on)? That needs Open-Meteo's Previous Runs API, whose host isn't allowed here. Separately: does a refit with
    text-filled wind shrink the receiving factor's season drift? Not run (S).
11. **F11, does paid in-season pressure recover the participation-level gain** (+10.8 / +18.3 drop-one)? That needs a
    purchase and an ID-mapped rebuild. Prices that are still unverified, with no search budget to check them:
    - PFF+: $99.99 vs $119.99;
    - Fantasy Points: $200 vs included for subscribers;
    - NFL+ Premium;
    - Reception Perception;
    - the terms of MySportsFeeds' free tier.
12. **F12, how fast prop lines move after inactives or news.** No measured study was found. Settling it needs
    timestamped prop prices (A1, E2).
13. **F5, Questionable starting QBs (45%, 134 cases)** vary from 25% to 56% by season on 20-28 cases each. Whether it's
    stable enough to show as one number is open. Pooling 2021-2026 is the best available.

## Time-sensitive

- **2026 participation file:** expected around February 2027 (2025's went live about Feb 10, 2026). When it lands,
  rerun round 1's pressure feature on 2022-2026 and compare it with the PFR proxy (F1, F7).
- **Next Gen Trends:** launched about Nov 12, 2026, so its contents, URLs and terms may change. It's for manual use
  only; recheck the terms before relying on it.
- **Practice-report archive:** captures since Sep 9, 2026 can't be backfilled, and if the repo goes away the 2026
  Wed/Thu/Fri history goes with it.
  - Cached here: only the README and the week-of-Nov-25 `progression.json`, in
    `research/data_cache/A2_practice_archive/`.
  - Mirroring its `data/` folder weekly needs GitHub access to that repo, which this session doesn't have.
- **FTN `date_pulled`:** in the 2026 file, weeks 1-8 have already been overwritten by re-pulls. The values as of Nov 29
  (weeks 9-12 still look like first pulls) are saved in `research/data_cache/A2_ftn_date_pulled_2026.csv`; the next
  rebuild will overwrite the rest.
- **nflverse source changes:**
  - Depth charts switched to ESPN in 2025 and could switch again.
  - The injury file lost `date_modified` in 2025.
  - The rosters/injuries/depth-chart and PFR jobs run from an external cron with the GitHub schedule disabled. If it
    stops, files go stale without an error; the freshness line (F10) would show it.
- **2026 schedule wind:** the numeric wind is empty after week 4 (as of Nov 29). nflverse may backfill it, so recheck
  before any 2026 weather refit and fill from the play-by-play text either way (F9).
- **Vendor prices are as of Nov 29, 2026** (PFF, FTN Data, Fantasy Points, SIS). PFF had a Black Friday 2026 promo on
  PFF+, end date not found; PFF+ doesn't include the API, which needs PFF Pro. Recheck before any purchase.
- **Injury-report rules:** no 2026 change found (NFL-NFLPA joint statement, Aug 26, 2026; NFP IR notes, Oct 23, 2026).
  Recheck in the 2027 offseason.
- **Sleeper API:** free with no key today; its terms could change (weak source anyway).

## Search log and limits
- **Nov 29 attempt:** its web-search count wasn't recorded (cut off by a usage limit). The sources it read are in
  `A2_sources.csv`.
- **Nov 30 continuation:** no web searches. E1 reports the shared budget for this workflow (about 200) as used up.
  - Two GitHub API reads were refused (403 "not enabled for this session"): `nflverse/nflreadr` issue 325 and
    `russellkt/practice-report-archive`.
  - Own runs:
    - `research/backtests/A2_vacated_pit2.py`: the script was written Nov 29; it was run Nov 30 and took a few minutes,
      with `.json`/`.log` saved.
    - `research/backtests/A2_injury_qb.py` (new, `.json`/`.log`).
    - The FTN `date_pulled` snapshot.
  - Nothing in `pickcheck/`, `app/` or `logs/` was changed.
