# Phase 0: system audit (NFL player props), 2026-11-29

Read from the code (pickcheck/, research/, calibration/), README and CLAUDE.md. Where they disagree, the code wins (noted).
Nothing was changed in this phase.

## 1. What the system does end to end
1. **Input**: the owner sends a pick (text or bet-slip screenshot). `python -m pickcheck "<pick>"` parses it
   (`pickcheck/parse.py`) and routes it to a sport module. NFL props go to `pickcheck/nfl/props.py`.
2. **Projection**:
   - **Yardage engine v1** (`nfl/yards.py`): a full simulated distribution (40,000 draws) for receptions, receiving,
     rushing and passing yards.
     - Team volume (targets, carries, attempts) comes from a linear model on recent team volume, the opponent's, and
       the current spread and total. It's fit only on seasons before the predicted one.
     - Player share and efficiency are exponentially weighted (decay 0.92 per game, last season carried at 0.60) and
       shrunk to position priors.
     - Targets and carries are negative binomial, catches are binomial, and per-play yards are drawn from the
       position's real per-play distribution (play-by-play 2019 on), scaled by the player's rate and the opponent.
   - **TD engine v1** (`nfl/td.py`): expected TDs = implied team points x (inside-10 share, overall opportunity share,
     last season's TD share), giving a Poisson chance to score. QBs use a separate model with Platt calibration.
3. **Adjustments** (each tested out of sample, both directions, joint drop-one):
   - Weather (NWS forecast): wind 15+ mph scales passing and receiving yards (x0.918 / x0.93). Wind 10-19 mph lowers
     totals. Rain counts within 6 h of kickoff.
   - Live prop features (`nfl/extra.py`, `calibration/nfl_extra.json`):
     - Receiving yards and receptions: snap-share trend, vacated targets.
     - Rushing yards: snap trend, vacated carries, coming off a bye (round 2).
     - Passing yards: opponent blitz rate (FTN), play-action rate, QB change, no-huddle rate, plus a QB-specific
       spread scaling (round 2).
4. **Probability**: P(over line) = the share of simulations above the line. Platt calibration is applied for RB
   rushing yards (the only group where it helped). Pushes are excluded.
5. **Verdict**: YES if the chance is at least 60% (`PICKCHECK_YES_AT`) and no check fails (player ruled out, game
   started). Otherwise NO, typed as close, coin flip, or leaning the other way.
6. **Game lines** (`nfl/check.py`, `nfl/game.py`):
   - Inputs are opponent-adjusted ridge ratings (EPA, points, pace) plus a QB adjustment, blended with the book's
     current spread and total from nflverse schedules.
   - The backtest gives the line nearly all the weight.
   - The margin distribution uses key-number weights. The totals distribution's spread grows with the total
     (round 2).
7. **Outputs**: a terminal report with the record table (calibration bands), and the phone app (`app/index.html` +
   `pickcheck/board.py` → `board.json`, published as a private claude.ai artifact). The app has a line calculator for
   every player and a "My plays" log in the artifact database.
8. **Logging**: news overrides go to `logs/overrides.jsonl` (currently empty for NFL). Owner plays live in the app
   database (collection `plays`). There is **no NFL bet log with prices or closing lines**.

## 2. Prop markets covered (NFL)
Covered: passing yards, rushing yards (QB, RB, WR), receiving yards, receptions, anytime TD.

Not covered: pass attempts, completions, passing TDs (the parser rejects them explicitly), interceptions, longest
reception or rush, rush attempts, rush + rec yards, kicking, defensive props. Attempts and completions exist inside the
simulation (`sims` holds them for QBs) but aren't exposed as markets.

## 3. Data sources and refresh
All from nflverse public GitHub releases, downloaded directly. nflreadpy was installed today for get_current_week only.

| Source | Use | Refresh (code) | History |
| --- | --- | --- | --- |
| Play-by-play (EPA, WP, air yards, xpass) | team ratings, per-play yard distributions, TD tables, pace | current season every 12 h | 2014-2026 on disk |
| Weekly player stats | shares, efficiency, form | current season every 12 h | 2016-2026 |
| Snap counts (PFR via nflverse) | snap trend | every 12 h | 2016-2026 |
| Schedules (games.csv): spread_line, total_line, QBs, rest, roof, referee | volume inputs, game model, QB change | every 3 h | 1999-2026 |
| Injuries (weekly report) | vacated targets / carries, game checks | every 6 h | 2021-2026 |
| FTN charting | blitz, play-action, no-huddle | every 12 h | 2022-2026 |
| Next Gen Stats | analytics panel only | n/a | 2016-2026 |
| Participation (pressure, routes, coverage) | research only | n/a | **2022-2025 only; 2026 is not published** (the cached 2026 file was a saved "Not Found" page, deleted today) |
| NWS api.weather.gov | wind / rain | per check | forecast only |

Missing entirely: **prop lines and prices, current or historical**; depth charts; practice reports by day (only the
weekly final status); route participation for 2026.

## 4. Models and assumptions (what to question)
- **Team volume is linear in recent volume, opponent and spread/total.** There's no game-level simulation, so player
  props are independent: no correlation between a QB's yards and his receivers, or between the game script and
  rushing.
- **Player shares** use exponential decay with fixed priors (tuned on 2021-2022). The new-team discount is 0.6.
- **Per-play yards** come from position-wide shapes scaled by the player's rate, so a deep threat and a slot receiver
  share one shape. Round 1 tested aDOT and it failed as a scale factor. A shape-by-role model is untested.
- **Count dispersion**: one k per stat group, not per player (round 2 tested per-player spread; only QB passing helped).
- **TD model**: Poisson with an implied-points multiplier. It's independent of the yardage simulation, so there's no
  consistency between a player's yards and his TD chance.
- **Calibration**: Platt only for RB rushing yards.

## 5. How it evaluates itself and what the latest results say
- **Props**: walk-forward 2022-2025, Brier at a **stand-in line = the player's average so far** (not a book line):

  | Group | Brier | Coin flip | Player-games |
  | --- | --- | --- | --- |
  | Passing yards | 0.228 | 0.250 | 1,734 |
  | Receptions | 0.231 | 0.250 | 7,774 |
  | Receiving yards | 0.234 | 0.250 | 7,774 |
  | QB rushing yards | 0.237 | 0.250 | 1,034 |
  | RB rushing yards | 0.239 | 0.250 | 2,842 |
  | Anytime TD | 0.156 | 0.170 (flat guess) | 15,827 |

- **Game lines** (2022-2025): spread Brier 0.250 against the closing line, same as a coin flip. The model alone,
  where it disagreed with the close by 3+, covered at about 50%. Round 2 found nothing that beats the closing line.
- **No market-line backtest, CLV or ROI exists.** Results against the actual prices the owner bets are unknown. Every
  prop record shown is "vs the player's average", which the README itself says is a ceiling.

## 6. Weaknesses, gaps and suspicious spots
1. **No historical prop lines.** This is the biggest gap. Hit rates at the stand-in line overstate skill, there's no
   CLV, and no threshold is validated against book prices.
2. **No live prop odds feed**, so the system can't price plays or compare against no-vig market probabilities.
3. **Possible mild leak**: the yardage engine's priors were "tuned on 2021-2022" and the validation starts in 2022,
   so 2022 is partly in-sample. Low risk, but worth noting.
4. **The extras' strengths were fit on 2022-2025, the same years as the record bands.** The bands shown to the owner
   don't include the extras, which is conservative.
5. **The weather receiving factor drifts by season** (1.00, 0.94, 0.89, 0.79 for 2022-2025). It's either a trend or
   noise, and the factor is a conservative average.
6. **Independence between props** makes any same-game combination untrustworthy, and the TD model doesn't use the
   yardage simulation.
7. **Missing markets** (attempts, completions, passing TDs, rush+rec) that are cheap to add from the existing
   simulation.
8. **Role changes are caught only via snap trend and injury-driven vacated volume.** There are no depth charts and no
   practice progression.
9. **Pressure data stops at 2025.** Round 1 found opponent pressure genuinely predictive (+15 / +23), but it's unusable
   live.
10. **Docs vs code**: CLAUDE.md says weather wind 10-19 mph lowers totals and 15+ lowers passing. The code matches
    (`nfl_weather.json`).
11. **Mild look-ahead in the yardage validation (found during this run):** `yards.py --validate` builds the per-play
    yardage pools from 2019-2025 (`play_dists(..., range(2019, 2026))`) and uses them for every validated season, so the
    2022-2024 tests see the shape of later seasons' per-play yards. Live checks use `range(2019, S)` (no leak). It's
    position-wide shapes only (not players or teams), so the effect is probably small, but the record bands are
    slightly optimistic.
12. **The `--qb` news override didn't reach props:** `nfl/check.py` (game lines) applied it, but the prop QB-change
    feature read the schedule's listed starter only. Today that matters: nflverse still lists Drake Maye for NE, but
    DeVito starts. Fixed on the branch (`extra._starter`).
13. **The app board is a snapshot.** Injuries after the build aren't in it until refreshed.

## 7. Ranked research questions (steer Phase 1)
1. Where can historical NFL **prop lines** (with timestamps) be had free or cheap, to backtest at real lines and
   measure CLV? (A, E)
2. What's the best free or cheap **current prop odds** feed (The Odds API free tier? others), and which books are
   sharpest on props? (A, E)
3. Which **volume metrics** beat the system's target share + snap trend: route participation / targets per route run
   (needs routes; 2026 source?), first-read share, air-yards share, and how fast does each stabilize? (B)
4. Can **player-level correlation** be modeled cheaply (a game simulation joining QB, receivers and script), and does
   it improve single-prop calibration or only parlays? (D)
5. **Mean vs median** and skew: how books set yardage lines (median-ish) vs our simulated median, and how to price
   alternate lines. (E, D)
6. What **efficiency stats** stabilize fast enough to matter for weekly props (YPRR, YACOE, RYOE), and how hard should
   each be regressed? (C) Round 1 dropped NGS versions; are better-constructed ones worth retesting?
7. Which **matchup effects** survive out of sample (man/zone, slot/outside, pass rush vs protection), and are any
   available free for 2026? (C, A)
8. **Claimed systematic edges** (unders bias, primetime, backups when starters sit, last-week overreaction, weather
   unders): test them against nflverse data, and against lines where possible. (F)
9. **Calibration and blending with the market**: how much should model probabilities be shrunk toward no-vig market
   prices (when available), and with what weight? (D, E)
10. **Missing markets**: attempts, completions, rush attempts, passing TDs. Are they softer markets, and does the
    existing simulation price them well? (E, D)
11. **Injury and news timing**: when do lines move on news vs when does nflverse update, and what's the cost of
    acting on the Friday report vs inactives? (H, E)
12. What do **practitioners with verified records** do that this system doesn't (bet selection, timing, staking,
    CLV tracking)? (G)
