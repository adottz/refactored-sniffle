# A1: NFL prop prices and odds data (Track A, part 1 of 2)

Accessed 2026-11-29. Sources with grades are in `A1_sources.csv` (71 rows). This run resumed after a cut-off: the first
attempt logged 41 sources and two scripts. This run added about 30 sources, five own-data tests and three public
real-line datasets. Grades: A = primary or reproducible, B = transparent analyst or bettor, C = plausible but
unverified (most vendor pages), D = tout or opinion. "Verified" below means two independent sources or a check
against our own data.

## 0. Bottom line for the owner

1. **The yardage engine's record is measured at a fake line, and at real lines its edge goes away.** Three samples
   of real sportsbook lines are public: mid-week 2026, 2026 closes and FanDuel 2025 at kickoff minus 60 min. In all
   three, the engine is no better than a coin flip and no better than the books' own no-vig price. At 2026 weeks 2-3
   closes it was worse than the market, and that holds outside the noise. Plays the engine rated 60%+ hit 51%
   (n=88). The record table (Brier 0.21-0.24) comes from scoring at "the player's average so far". That average sits
   above the median because yardage is skewed. Own data, scripts below; samples are small (one season, a few weeks),
   but every check points the same way.
2. **The cheapest current multi-book feed with a sharp reference is free: The Odds API.** The free tier is 500
   credits a month. One call returns one game, one market and up to 10 books for 1 credit. The book list can include
   DraftKings, FanDuel, BetMGM, Caesars, BetOnline, Pinnacle, Novig, ProphetX, Kalshi and PrizePicks. That covers
   about 500 single-pick checks or about 6 full-slate pulls of 5 markets a month. The $30 plan (20K credits) removes
   the limit for this use.
3. **No free 2022-2025 prop-line history exists.** We checked about 20 candidates. Four independent searches came
   back empty, including Kaggle. The cheapest workable paths:
   - The Odds API historical, $59 for one month. That buys 2023-2025 closes plus one mid-week snapshot for 5 markets
     from up to 10 books (about 86K of the 100K credits). Snapshots run every 5 minutes from 2023-05-03.
   - Or EndzoneAPI, $19 for one month, if its 10-credits-per-game price holds. It has open and close from 7 books,
     2023-2025, already keyed to nflverse GSIS ids.
   - **2022 prop lines can't be had from either.** The Odds API's prop history starts 2023-05-03.
4. **No single book is the sharp one on NFL props; use the consensus.** A study of 368,592 closing prop lines
   (2023-2025) found every book within about 0.3% of consensus error, with Pinnacle mid-pack or worse. Our 2026 sample
   agrees: Pinnacle's no-vig price was not better than DK's or Bovada's, and its prop hold (about 6.4%) is no lower
   than FanDuel's. Pinnacle still leads line moves in one study. Use the median no-vig price across 3+ books.
5. **Timing:**
   - Props for the Sunday slate mostly appear Tuesday night to Wednesday.
   - Receptions lines barely move (only the price does). Receiving-yards lines move on 13-80% of props by the close,
     depending on the week and the sample.
   - The side a line moves toward wins more often at the opening number (55-61%) than at the close (52-54%).
   - On injuries: the Friday report already settles Out and Doubtful (99.5%+ sit). The open question is
     Questionable: one in three QB/RB/WR/TE don't play, and 55% of those who missed Friday practice don't play.
   - nflverse injuries refresh once a day at 07:00 UTC, so inactives (90 min before kickoff) never reach the system
     on their own.

## 1. Own data checks (scripts in research/backtests/, every number reproduces)

### 1a. The stand-in line flatters the engine (`A1_line_checks.py`, part 1; walk-forward file 2022-2025)
- Every prop record in the repo is scored at a stand-in line: the player's average so far, rounded to .5.
- Yardage is right-skewed, so the over at that line hits only 36.5% for receiving yards, 31.5% for rushing yards
  and 38.6% for receptions. Passing yards is the exception at 52.7%.
- A constant that knows only that base rate, estimated on the other seasons (no look-ahead), already beats a coin
  flip:

| Market | Engine Brier | Base-rate constant | Coin | Share of the engine's gain explained by the skew alone |
| --- | --- | --- | --- | --- |
| Receiving yards | 0.2217 | 0.2318 | 0.25 | 64% |
| Receptions | 0.2251 | 0.2369 | 0.25 | 53% |
| Rushing yards | 0.1793 | 0.2157 | 0.25 | 49% |
| Passing yards | 0.2281 | 0.2499 | 0.25 | ~0% |

A book line sits near the median, not the mean, so that part of the gain isn't there at a real line.

### 1b. The engine against real 2026 mid-week lines (`A1_real_lines_2026.py`)
- **Data:** public Odds API snapshots (azcal/mbm-nfl). 7 books: DK, FD, MGM, BetRivers, Bovada, BetOnline,
  Pinnacle. Receiving yards and receptions. 38 games in 2026 weeks 2, 5, 6, 7, 9 and 11; 537 player-markets.
- **Timing:** the median snapshot was 93 hours before kickoff, so these are not closes.
- **Engine:** v1 run exactly as in `yards.validate()`. The live extras (snap trend, vacated targets, weather) are not
  included.

| | Receptions | Receiving yards |
| --- | --- | --- |
| Engine Brier at the book's modal line | 0.2490 | 0.2547 |
| No-vig consensus of books at that line | 0.2438 | 0.2506 |
| Coin flip | 0.2500 | 0.2500 |
| Same player-games, engine at the stand-in line | 0.2310 | 0.2350 |
| Over rate at book line / at stand-in | 49.1% / 45.7% | 45.9% / 43.2% |
| Book line minus stand-in (median) | 0.0 | -4.0 yds |
| Book line minus engine median / mean | +0.5 / 0.0 | +3.9 / -2.9 yds |

- **Both markets together:** engine 0.2518 vs consensus 0.2472. Engine minus market 95% CI by game: -0.006 to
  +0.016.
- **YES zone:** engine 60%+ on the over: n=29, hit 58.6%.
- **Strong under lean:** engine 40% or less: n=183, under hit 56.3%. The sample's base rate was itself about 54%
  unders.
- **Big disagreements:** where the engine and the market differed by 10+ points (n=192), the engine's side won 54.7%,
  but its Brier (0.257) was worse than the market's (0.250).
- **Blend (in-sample, illustration):** the best mix put weight 0.25 on the engine, Brier 0.2462 vs 0.2472 for the
  market.

### 1c. The engine against real 2026 CLOSING lines (`A1_close_2026.py`)
- **Data:** PropLine's graded sample (CC BY 4.0), compacted by dmboynton56: one two-way close per player-market from a
  preferred book (Pinnacle, DK, FD, MGM, Fliff...).
- **Coverage:** 2026 weeks 2-3, 32 games, 954 player-markets.

| | Receptions | Receiving yards | Both |
| --- | --- | --- | --- |
| Engine Brier at the close | 0.2600 | 0.2637 | 0.2619 |
| No-vig close | 0.2484 | 0.2486 | 0.2485 |
| Same rows, engine at the stand-in | 0.2118 | 0.2302 | |
| Over rate at the close | 44.6% | 45.5% | |
| Close minus stand-in (median) | 0.0 | -3.0 yds | |
| Close minus engine median / mean | +0.5 / 0.0 | +3.1 / -2.5 yds | |

- **Engine minus close, 95% CI by game: +0.001 to +0.026.** The engine is worse than the closing line.
- **YES zone:** engine 60%+: n=88, hit **51.1%**. Engine 40% or less: n=387, under hit 55.3%, which is roughly the
  sample's base rate.
- **Blend fit on one week, tested on the other:**
  - Fit on week 2: weight 0.25 on the engine. Week 3 Brier 0.2468 vs 0.2466 for the market alone.
  - Fit on week 3: weight 0.10. Week 2 Brier 0.2498 vs 0.2506.
  - The engine adds about nothing on top of the close, the same pattern the game-line backtests found.
- **Model CLV (week 2):** we compared the median mid-week line (Wed/Thu, 7 books) with the close, on the 136
  player-markets where the engine leaned (P over below 45% or above 55%).
  - The close moved *against* the engine's lean 30% of the time and toward it 18%.
  - Mean signed move: -0.5 overall, -1.1 yds for receiving yards.
  - An independent stats-only model on the same PropLine sample also had negative CLV: -0.86 yd, and -4.8% flat ROI
    on 335 receiving-yards bets (dmboynton56 ledger, B).
- **Open to close inside the PropLine sample:**
  - 62.8% of receiving-yards lines moved.
  - Where the line rose, the over at the opening number hit 50.9% (n=173). Where it fell, 42.0% (n=112).
  - Receptions lines moved only 8.1% of the time.

### 1d. FanDuel 2025 week 2 at kickoff minus 60 min (`A1_line_checks.py`, part 2)
- **Data:** FanDuel main lines from The Odds API historical endpoint, committed by snap-judgment.
- **Engine:** run here for 2025 week 2. The walk-forward file starts at week 3, which is why the first attempt joined
  0 rows.
- **Result:** n=317. Engine Brier 0.2471, FanDuel no-vig 0.2472, coin 0.25: a tie.
  - Receiving yards: 0.2544 vs 0.2497.
  - Receptions: 0.238 vs 0.243.
  - Rushing yards (n=55): 0.2438 vs 0.2497.
  - Passing yards (n=22): 0.2651 vs 0.2500.
- **Line placement:** FanDuel's receiving-yards line sat 5 yds below the stand-in and 2.5 yds above the engine's
  median. Median hold was 5.7%.
- **Caveat:** one week and one book. In week 2 the inputs are mostly last season's.

### 1e. Posting and movement during the week (`A1_line_movement_2026.py`; azcal snapshots, Sunday/Monday games only)
- **Posting (week 2):**
  - Tuesday 2026-09-15 at 19:24Z: props on 3 of 15 games (146 quotes).
  - Wednesday 09-16: all 15 games (673 quotes).
  - Thursday: 678 quotes.
  - Pinnacle posted 110 player-markets vs FanDuel's 168 (week 5: 114 vs 176), so Pinnacle covers about two thirds
    of FanDuel's players.
  - Inference: the Tuesday file holds only games that returned data, so "not posted yet" is the likely reason.
- **Movement:**
  - Receiving yards, Tue to Thu (3 games): 58% of book lines moved, median 2 yds (n=77).
  - Receiving yards, Wed to Thu (week 5): only 13% moved (n=479).
  - Receptions lines moved on 1-3% of props. Their price moved 2+ points on 11-35%.
- **Early line by move direction:** where a book's line rose, the over at the early number hit 61% (n=82). Where it
  fell, 47.8% (n=23). This is small, but it points the same way as 1c, LFG and EndzoneAPI (section 5).

### 1f. What the Friday injury report already settles (`A1_injury_timing.py`; nflverse injuries + PFR snaps, 2021-2025 REG)

| Final status | All positions: played | QB/RB/WR/TE: played |
| --- | --- | --- |
| Out | 0.1% (n=5,348) | 0.1% (n=1,619) |
| Doubtful | 0.5% (n=761) | 0.4% (n=263) |
| Questionable | 66.6% (n=7,146) | 65.5% (n=2,150; 61-70% by season) |

- **Questionable QB/RB/WR/TE by last practice:**
  - Did not practice: 45.4% played (n=339).
  - Limited: 67.5% (n=1,362).
  - Full: 74.7% (n=411).
- **The Doubtful label is near-certain.** Some secondary sources say Doubtful means "about 75% sit". In this data
  99.5% sat.
- **Bottom line:** the only real uncertainty left after Friday is about 25 Questionable skill players a week, and it
  resolves at inactives.

## 2. Current prop odds feeds (Q2)

| Source | NFL props? Books | Updates | Cost and limits | Terms and catches | Status here |
| --- | --- | --- | --- | --- | --- |
| **The Odds API** (A docs, B data) | Yes: pass/rush/rec yds, receptions, ATD, TDs, attempts, completions, INTs, alternates; per event only. Books include DK, FD, MGM, Caesars (`williamhill_us`), BetRivers, Bovada, BetOnline, Fanatics, Hard Rock, Pinnacle (eu), exchanges (`us_ex`: Kalshi, Novig, ProphetX, Polymarket) and DFS (`us_dfs`: PrizePicks, Underdog, Pick6, Betr) | Live (Pinnacle "may be delayed, sourced from public website") | Free 500 credits/mo. $30/20K, $59/100K, $119/5M, $249/15M. Event odds: markets x regions; up to 10 books named via `bookmakers` = 1 region. Events and sports endpoints free; empty responses free | Storing, derived values and model training allowed; no resale or redistribution. Keep raw pulls in `data/` (not committed). Prop depth varies by book. Pinnacle lists fewer players | Not used |
| PropLine (C vendor + B probe) | Yes; 14 books incl. Pinnacle, BetOnline, LowVig, Kalshi, Novig, ProphetX, plus 6 DFS apps | Live | Free 1,000 req/day (redacted history, no grading); $9 Hobby (history, closes); $19 Pro | Young service (archive from Apr 2026). Free key = signup | Not used |
| SportsGameOdds (C) | Yes, props on every plan; 9 books on free | 10 min (free) | Free 2.5K objects/mo (an object = one event with all its markets); Rookie $149 ($99/mo annual); Pro $499 ($299/mo annual) incl. historical | Free book list unconfirmed for Pinnacle | Not used |
| BettingPros /v3 feed (B probe) | 11-14 books per NFL prop incl. Novig, ProphetX, Kalshi; Pinnacle listed but 0% quoted | Live | Free web feed | **Not a sanctioned API** (key embedded in the site): don't use | Not used |
| Kalshi (A docs) | X-or-more strikes: ATD, pass/rush/rec yds; ladders | Live order book | Public market data, no auth | Self-certified contracts; state lawsuits (NV injunction, MD/OH appeals lost; NY TRO denied 2026-11-23) | Not used |
| Polymarket US (A docs) | Player prop markets (e.g. receiving yards) on featured games | Live | Public Markets API (book, BBO, price history) | Coverage is selective | Not used |
| Novig (A docs) | Player props, protected props from Oct 2026 | Live | Self-serve API with identity and location checks; not AZ, MI, NV | Thin prop liquidity (C) | Not used |
| ProphetX (A docs) | Player props (third-party listing) | Live | Market Data key via support | CT C&D Sept 2026; Ohio order Oct 2026 | Not used |
| TheRundown (C) | Props on paid plans incl. Pinnacle, Circa | Live | Free has no props; $69-$3,499/mo | | Not used |
| OddsBlaze (C) | US books (~23), SGP | Push | $299 and $999/mo (Rewind, CLV, OLV) | | Not used |
| Unabated (B vendor page) | Props screen; API Concierge $799/mo, Advantage $2,999/mo | Real time | Expensive | No commercial use on Concierge | Not used |
| OddsJam, OpticOdds, Sportradar, SportsDataIO (C/D) | Yes | Real time | Quote-only; reported $500 to $5,000+/mo; SportsDataIO $99/mo personal next-day | Enterprise | Not used |
| Pinnacle direct (A) | Closed to the public since 2025-07-23 | n/a | Application only | Reach its prices through an aggregator instead | Not used |
| PrizePicks, Underdog (C) | Pick'em lines | n/a | No public API; PrizePicks terms ban automated access, plus anti-bot | Read their lines through The Odds API `us_dfs` instead | Not used |

**Recommended now (free):** The Odds API free key, stored as an environment network secret.
- **Per pick:** call `GET /v4/sports/americanfootball_nfl/events` (free), then
  `GET /v4/sports/americanfootball_nfl/events/{id}/odds?markets=<one market>&bookmakers=draftkings,fanduel,betmgm,williamhill_us,betonlineag,pinnacle,bovada,novig,prophetx,fanatics`
  (1 credit).
- **Report:** the median no-vig probability at the modal line across 3+ books, each book's line, and the best
  available price.
- **Code:** belongs in a new `pickcheck/nfl/odds.py`, used by `nfl/props.py` and logged with each play.

## 3. Which books are sharpest on NFL props (Q2)

| Evidence | Method | Finding | Grade |
| --- | --- | --- | --- |
| drburke-droid/NFL book_sharpness (368,592 closes, 2023-2025) | Each book's line error vs the consensus of books quoting the same prop | All books within ~0.3% relative error. Pinnacle -0.0025 (2023, mid-pack), -0.0006 (2024, 10th of 12), +0.0021 (2025, 13th of 15). FanDuel/DK best 2023-24, Hard Rock 2025 | B |
| PropLine sharpness report | De-vigged closing Brier vs other books on the same player/stat/number | Pinnacle and FanDuel "in line" for NFL | C |
| Pikkit (Dec 2024) | Which book moves first (line influence) | Pinnacle first in NFL secondary markets; FanDuel sharpest domestic | B |
| Establish The Run | Practitioner | No single sharp prop book (board too big); FanDuel originates its own props; Caesars moves hard on action | B |
| Own check, 2026 mid-week (1b) | No-vig Brier at each book's own line | Bovada 0.243, DK 0.247, MGM 0.247, BetOnline 0.248, BetRivers 0.250, FD 0.250, Pinnacle 0.251 (differences within noise). Median hold: DK 5.8%, FD/Pinnacle/BetOnline 6.4%, MGM/Bovada 7.0%, BetRivers 7.3% | own |

**Conclusion (medium-high confidence):** for a reference price, use the **consensus no-vig probability (median across
3+ books)**, not Pinnacle alone. Pinnacle may move first, but its closing prop prices aren't more accurate, and it
posts fewer players. For the owner's own bets, the value of having several books is the best price and the outlier
lines. MGM's and BetRivers' lines were furthest from consensus (0.5-0.8 on average) in our sample.

## 4. Historical prop lines for backtesting and CLV (Q1)

| Source | Seasons | Books | Open/close | Cost to get 2023-2025 | Catch | Grade |
| --- | --- | --- | --- | --- | --- | --- |
| **The Odds API historical event odds** | Props from 2023-05-03 (5-min snapshots); game lines from 2020 | Any listed book incl. Pinnacle, BetOnline (drburke found ~8-11K Pinnacle prop lines per season) | You choose the timestamp (e.g. kickoff minus 5 min = true close; Wednesday = open-ish) | 10 credits x markets x region-equivalent per event. 2023-2025 = ~855 games. Close for 5 markets x up to 10 books ~42,750 credits; plus one mid-week snapshot ~86K: **one month of the $59 / 100K plan**. Close for rec yds + receptions only ~17,100: **one month of $30 / 20K** | Paid plans only. Per-event calls. Name matching to GSIS is ours to do. No 2022 props | A |
| **EndzoneAPI** | 2023-2025 every game, 2026 from week 5 | DK, FD, MGM, ESPN BET, Pinnacle, Bovada, BetOnline | Opening + closing; 2023-2025 close = last archived snapshot, usually 1-5 h before kickoff | `get_player_props` 10 credits per game: 855 games ~8,550 credits = **one month of Starter $19 (10K)**, if one call covers all markets (unverified; use `estimate_only=True` first). Prop-history pricing changed for new accounts after 2026-11-01 (C) | Data from an unnamed commercial provider; no resale; "close" is not the true close | B/C |
| drburke-droid odds DB | Props 2023-2025, 15 books, ~T-2h | as left | Close-ish | 1.2 GB GitHub Release asset: not reachable here, over our size cap, no license stated | | B |
| SportsDataIO | Props from 2020 (vendor) | various | ? | Sales quote | Unverified depth | C |
| OddsBlaze Rewind, OddsJam, OpticOdds, SportsGameOdds Pro | varies | many | yes | $299-$5,000+/mo | Overkill | C |
| PropLine backfill | 2026 only for NFL | 20+ | open + close | $99 one-time | No 2023-2025 | C |
| TheOddsGap | from 2026-08-04 | best book | first seen / -6h / -1h / close | $25/mo, $49 dump | 2026 only | C |
| PropLine CC BY 4.0 sample (used in 1c) | 2026-09-17..28 | 12 | open + close | free | two weeks | B |
| azcal/mbm-nfl snapshots (used in 1b, 1e) | 2026 wks 2-11 (partial) | 7 incl. Pinnacle | mid-week | free | not closes; partial slates | B |
| snap-judgment FanDuel (used in 1d) | 2025 wk 2 | FD | kickoff-60 | free | one week | B |
| Kaggle, Hugging Face, nflverse, sportsbookreviewsonline, Wayback, Fieldwork, Nebula, LineTerminal, Props.Cash | | | | Nothing usable for 2023-2025 props (four independent checks, incl. dmboynton56's 16-source ledger and the isaacrome21 issue) | | B |

- **Recommendation (Q1):** before paying anything, run the free 2026 samples above through every change to the
  engine. They are already enough to show the stand-in record is optimistic.
- **For a real 2023-2025 backtest:** one month of The Odds API $59 plan is the most transparent choice. We pick the
  exact close timestamp, 10 books including Pinnacle and BetOnline, and 5 markets with open and close. EndzoneAPI at
  $19 is cheaper but its close is coarser. Cancel after the pull. Store under `data/odds/` (not committed; the terms
  forbid redistribution).
- **2022 cannot be done at real lines.** The walk-forward split would become 2023-24 vs 2025 (or vs 2025-26).

## 5. Line movement, news and timing (Q11)

- **When props appear:** Tuesday night to Wednesday for the Sunday slate.
  - Own data 1e: 3 of 15 games on Tuesday afternoon, all 15 by Wednesday afternoon.
  - Steezanomics (2026 wk 2): only about a quarter of yardage props were posted by Wednesday noon. Longest-reception
    props first appeared Thursday.
  - Limits start low and rise into the weekend (C).
- **How much lines move:**
  - LFG (2026 wks 1-5, 1,373 props, 7 US books): 70% of yardage lines moved open to close, median about 2 yds.
  - Steezanomics (one week): 79% of receiving-yards lines moved Wed to Sun, about 3 yds.
  - Own 1c: 63% of receiving-yards closes differed from the open.
  - Receptions lines rarely change; the price moves instead (own 1c and 1e, Steezanomics).
- **Moves are informative but mostly priced in by the close:**

| Source | Sample | Result |
| --- | --- | --- |
| LFG | 1,373 props | Side moved toward won 55% at the open, 52% at the close (rec yds 58% / 53%) |
| EndzoneAPI 2025 | leaders only | Line up: over 53.8% (n=442); line down: over 47.5% (n=362) |
| Own 1c | 2026 wks 2-3 | Rose: 50.9% over at the open; fell: 42.0% |
| Own 1e | mid-week book pairs | Up: 61% over at the early line (n=82); down: 47.8% (n=23) |

  Taken together: betting early pays only if you can predict the move. The engine's leans predicted the move in the
  wrong direction in week 2 (1c: model CLV -0.5).
- **News timing:**
  - Practice reports run Wednesday to Friday. The final game-status report is due Friday about 4 p.m. ET (C);
    Thursday teams file Wednesday.
  - Inactives are announced 90 minutes before kickoff (NFL.com, B).
  - nflverse injuries refresh daily at 07:00 UTC (nflverse data schedule, A). Friday statuses reach the system by
    Saturday about 3 a.m. ET.
  - Sunday inactives never reach nflverse before kickoff. The news-check step in CLAUDE.md is the only route.
  - How fast books reprice after news: no rigorous source exists. Guides say the player's own props are pulled at
    once and teammates' props lag (C/D). Unmeasured here; we have no Sunday snapshots.
- **Cost of acting on Friday vs at inactives:**
  - On a Questionable player's own prop, about a third don't play, and books typically void the prop.
  - On his teammates' props, you're betting before the vacated volume is known. The vacated-targets and
    vacated-carries features only switch on once he's ruled out.
  - Waiting until the 90-minute inactives costs only line movement.
  - A measurable follow-up: The Odds API historical snapshots at kickoff minus 3 h vs minus 60 min on games with a
    Questionable WR/RB would cost about 20 credits per game-market.

## 6. Findings (with confidence, application, effort, status)

| # | Finding | Evidence | Confidence | Apply to the system | Effort | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | The stand-in record overstates skill. At real 2026 lines (mid-week and close) and FanDuel 2025 near-close, engine v1 doesn't beat the no-vig market; at closes it's worse (CI excludes 0). 60%+ plays hit 51% (n=88) | Own 1a-1d; dmboynton56 ledger (independent model, negative ROI and CLV) | High on direction, medium on size (small, 2026-only samples) | `calibration/` record bands and the README "What the data found" need a real-line column. The YES rule (`PICKCHECK_YES_AT`) is unvalidated at book prices. Report the market's no-vig chance next to ours | M | new |
| 2 | Blending toward the market: the engine adds little on top of the close (out-of-sample weight 0.10-0.25) | Own 1b, 1c; same pattern as the game-line backtests | Medium (two weeks) | Feed the live consensus into `nfl/props.py` as a prior; refit the weight on a real 2023-2025 pull | M | new (game lines already blend) |
| 3 | The Odds API free tier is a workable current multi-book feed incl. Pinnacle, BetOnline, exchanges and DFS | Official docs + cost table copy; azcal data shows Pinnacle/BetOnline props; drburke 2023-2025 Pinnacle prop history | High | New `pickcheck/nfl/odds.py`; network secret; 1 credit per pick | S | new |
| 4 | Use the consensus no-vig price, not Pinnacle alone, as the reference | drburke 368K closes; PropLine; ETR; own 1b; vs Pikkit (Pinnacle moves first) | Medium-high | Consensus at the modal line needs 3+ books | S | new |
| 5 | Cheapest 2023-2025 real-line history: one month of The Odds API $59 (or EndzoneAPI $19). No 2022 props anywhere | Odds API docs; EndzoneAPI docs and skills; ledger of 16 sources; Kaggle searches | High | One-off pull to `data/odds/`; rebuild the record bands at real lines and add CLV | M | new |
| 6 | Book yardage lines sit between the engine's median and mean (rec yds: about 3-4 yds above the median, 2.5-4 below the mean) | Own 1b, 1c, 1d; EndzoneAPI 2025 (avg 54.5, median 46.0, line 49.1) | High | Matters for track E (mean vs median). Not a bias in itself: the over rate at the books' lines was 46-51% | S | new |
| 7 | Receptions lines rarely move (price moves); receiving-yards lines move often and the move is informative | Own 1c, 1e; LFG; Steezanomics; EndzoneAPI | Medium | Log the line and price when a play is logged, then the close; grade CLV in "My plays" | S | new |
| 8 | After Friday only Questionable is uncertain (about 1/3 of skill players sit; 55% after a DNP Friday); Doubtful means out (99.5%) | Own 1f (n=7,146); secondary sources say otherwise for Doubtful | High | News check at T-90 for Questionable players and their teammates; treat Doubtful as out in `extra.py` vacated volume (check current handling) | S | partly (news check exists) |
| 9 | nflverse injuries update daily at 07:00 UTC; inactives never arrive before kickoff | nflverse schedule (A); A1_injury_timing note | High | Keep the manual news step; say so in reports | S | already have (manual) |
| 10 | Exchanges and prediction markets list NFL props, but liquidity is thin and state legality is in flux | Kalshi, Polymarket US, Novig, ProphetX docs; Covers/Totalis legal trackers | Medium | Read them through The Odds API `us_ex` as extra consensus inputs only | S | new |

## Open questions
- Does the engine beat the market at real lines in 2023-2025 (thousands of player-games), and in rushing and passing
  yards, where our 2026 samples have nothing? This needs the paid one-month pull. The free samples cover receiving
  markets in 2026 weeks 2-11 only.
- With the live extras on (snap trend, vacated targets, weather), does the engine add value at real lines? Not tested
  here: the extras run in `nfl/extra.py`, outside `yards.py`.
- EndzoneAPI's exact price per game and per market after its 2026-11-01 change, and how its 2023-2025 "close" was
  captured. Check with `estimate_only` on a free key before choosing it over The Odds API.
- Whether The Odds API's free-tier book list for NFL props includes Pinnacle at all hours. The docs say Pinnacle "may
  incur a delay".
- How fast US books reprice teammates' props after inactives: unmeasured. It needs Sunday 5-minute historical
  snapshots.
- Why the over rate at closes was 44.6-45.5% in 2026 weeks 2-3 (lines set high early in the season?) vs 47.7-50%
  across 2023-2025 (drburke, EndzoneAPI). One single-source number, not checked.
- SportsGameOdds' free-tier book list (Pinnacle?) and its historical depth; OpticOdds and OddsJam prices (quote-only).

## Time-sensitive
- **Polymarket US:** the global event endpoint reportedly returned 404 after 2026-10-21; NFL props are on Polymarket US
  only (C, unverified).
- **Prediction-market legality:**
  - Kalshi: Nevada injunction. The 4th Circuit (Maryland, 2026-11-18) and 6th Circuit (Ohio, 2026-09-25) ruled
    against it. New York TRO denied 2026-11-23, hearing early January 2027. CFTC proposed rule 2026-10-09.
  - ProphetX: Connecticut cease-and-desist 2026-09-10; Ohio order October 2026.
  - Novig: excluded in AZ, MI, NV, UT.
- **Pinnacle:** settled-fixtures endpoints reportedly reached end of life 2026-11-01 (C). The API stays closed to the
  public.
- **Vendor terms:** EndzoneAPI's prop-history credit pricing changed for accounts created after 2026-11-01. PrizePicks
  terms updated 2026-10-19 (no automated access).
- **Public repos:** the azcal/mbm-nfl and snap-judgment snapshots could vanish. Copies are in
  `research/data_cache/A1_*` and `snapjudgment_fd_quotes_2025/`.
- **Search budget:** this run used 25 web searches. The first attempt's count was not recorded. Nothing was refused.
