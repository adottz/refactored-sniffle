# Track A: data sources for NFL player props (prices, player data, injuries, weather)

Merged from the two part files, which are kept unchanged:
- [`parts/A1_prices.md`](parts/A1_prices.md): prop prices and odds data (current feeds, history, sharp books, line timing).
- [`parts/A2_player_data.md`](parts/A2_player_data.md): player, team, tracking, injury, news and weather data.

Sources accessed 2026-11-29; A2 had a continuation on 2026-11-30. The combined source list is
[`A_sources.csv`](A_sources.csv): 135 rows, deduplicated by URL from A1's 71 and A2's 67. Three URLs were in both
parts with the same grade; their key claims are joined. Grades: A = primary data or reproducible code, B = credible
analyst or bettor with a transparent method, C = plausible but unverified (most vendor pages), D = tout or opinion.
"Own check" = a test on the repo's data; every number from one reproduces from the script named (scripts are in
`research/backtests/`). This file adds no new claims or numbers. Where the parts disagree, both are shown and marked
**Parts differ**.

Finding IDs: `A1-n` is row n of A1's findings table (section 6); `A2-Fn` is A2's section Fn.

## Executive summary

1. **At real sportsbook lines, the yardage engine's edge goes away (A1 sections 0-1).** Every prop record in the repo
   (Brier 0.21-0.24) is scored at a stand-in line: the player's average so far, rounded to .5. Yardage is skewed, so
   that average sits above the median, and the skew alone explains 49-64% of the engine's gain for receiving yards,
   receptions and rushing yards (about 0% for passing yards). Three public samples of real lines exist: mid-week 2026,
   2026 closes, and FanDuel 2025 at kickoff minus 60 minutes.
   - In all three, engine v1 is no better than a coin flip and no better than the books' own no-vig price.
   - At the 2026 week 2-3 closes it is worse than the market, outside the noise: engine minus close, 95% CI by game,
     +0.001 to +0.026 Brier.
   - Plays the engine rated 60%+ hit 51.1% (n=88).
   - Blended with the close, the engine gets an out-of-sample weight of 0.10-0.25 and adds about nothing.
   - Its leans predicted the line move in the wrong direction (model CLV -0.5 in week 2).
   - The samples are small (one season, a few weeks, mostly receiving markets), but every check points the same way.
     The live extras (snap trend, vacated targets, weather) were not included.
2. **The cheapest current multi-book feed with a sharp reference is free: The Odds API** (500 credits a month; 1 credit
   = one game, one market, up to 10 books, including DK, FD, BetMGM, Caesars, BetOnline, Pinnacle, Novig, ProphetX,
   Kalshi and PrizePicks). That is about 500 single-pick checks or about 6 full-slate pulls of 5 markets a month; the
   $30 plan (20K credits) removes the limit for this use. (A1-3)
3. **Use the consensus no-vig price (median across 3+ books), not Pinnacle alone, as the reference.** A study of
   368,592 closing prop lines (2023-2025) found every book within about 0.3% of consensus error, with Pinnacle mid-pack
   or worse. Pinnacle still moves first in one study. (A1-4)
4. **No free 2022-2025 prop-line history exists** (about 20 candidates checked, four independent searches). The
   cheapest paths are one month of The Odds API historical ($59) or EndzoneAPI ($19, if its per-game price holds).
   2022 prop lines can't be had at all, so a real-line walk-forward starts in 2023. (A1-5)
5. **The live vacated-targets rule is narrower than the one that was validated, and on its own it fails one direction**
   (receiving yards +7.97 / -0.36; receptions +5.41 / +0.02). The main miss is regulars on injured reserve or other
   reserve lists, who aren't on the injury report. Adding them (knowable by Friday) passes both ways (+12.62 / +6.08
   and +11.20 / +6.45). Vacated carries pass as built. (A2-F0)
6. **PFR weekly pressure counts are a free, current-season stand-in for the missing 2026 participation pressure rate.**
   Opponent pressure rate from PFR passes for passing yards alone (+5.2 / +2.2) and next to the four live passing
   features (drop-one +4.3 / +3.0). That is about a quarter to a third of what the participation version was worth
   (+10.8 / +18.3). Its sign needs a verifier's look. (A2-F1)
7. **Other free player-data candidates mostly add nothing over what the engine has.** ff_opportunity expected volume
   helps QB rushing yards only (+21.7 / +8.6, a split chosen after the pooled look). FTN first-read share and route
   participation proxies add nothing over target share. (A2-F2, F3, F7)
8. **Timing.** Props for the Sunday slate mostly appear Tuesday night to Wednesday. Receptions lines barely move (the
   price does); receiving-yards lines move often, and the move is informative at the opening number but mostly priced in
   by the close. The Friday report settles Out and Doubtful (99.5%+ sit). About a third of Questionable skill players
   don't play (starting QBs play only 45%). nflverse injuries refresh once a day (07:00 UTC dispatch), so inactives
   (90 minutes before kickoff) reach the system only through the manual news check. (A1-7, A1-8, A1-9; A2-F5, F12)
9. **Point-in-time and data-quality traps in the free data:**
   - The injury file keeps only the last practice day and has had no timestamp since 2025.
   - FTN's `date_pulled` is overwritten on rebuilds.
   - The schedule's numeric wind is missing for 49% of outdoor 2022 games and every 2026 game after week 4.
   - Depth charts are ESPN-sourced from 2025, which needs an owner ruling.
   - A free GitHub archive has captured daily Wed/Thu/Fri practice progression since Sep 9, 2026. (A2-F5, F6, F8, F9)
10. **Paid player data most likely to matter here is in-season pressure and coverage** (FTN Data API with
    participation, $3,000/yr private; PFF Pro, $199.99/yr). Routes and first-read data look less valuable for this
    engine. Test before paying. (A2-F11)

## Source matrix

One row per source or dataset, grouped by kind. "n/s" = not stated in either part. Reliability is the grade in
`A_sources.csv` (or "own" for a check on the repo's data) plus the main caveat. "Used now?" is the live system as of
2026-11-29 (audit section 3).

| Source | What it has | Granularity | History | Weekly timing | Access | Cost | License / terms | Reliability | Used now? |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Prop prices: current feeds** | | | | | | | | | |
| The Odds API (live) | NFL props: pass/rush/rec yds, receptions, ATD, TDs, attempts, completions, INTs, alternates. Books incl. DK, FD, MGM, Caesars (`williamhill_us`), BetRivers, Bovada, BetOnline, Fanatics, Hard Rock, Pinnacle (eu), exchanges (`us_ex`: Kalshi, Novig, ProphetX, Polymarket), DFS (`us_dfs`: PrizePicks, Underdog, Pick6, Betr) | per event: one market x up to 10 named books per credit | see historical row | live; Pinnacle "may be delayed, sourced from public website" | REST key (network secret); events and sports endpoints free; empty responses free | free 500 credits/mo; $30/20K, $59/100K, $119/5M, $249/15M | storing, derived values and model training allowed; no resale or redistribution | A docs, B data; prop depth varies by book; Pinnacle lists fewer players | no (recommended, A1-3) |
| PropLine | props from 14 books incl. Pinnacle, BetOnline, LowVig, Kalshi, Novig, ProphetX, plus 6 DFS apps | player-market | archive from Apr 2026; NFL graded props from the 2026 season | live | free key (signup); 1,000 req/day | free (redacted history, no grading); $9 Hobby (history, closes); $19 Pro | n/s | C vendor, B probe; young service | no |
| SportsGameOdds | props on every plan; 9 books on free | an "object" = one event with all its markets | historical on Pro | 10 min (free) | API | free 2.5K objects/mo; Rookie $149 ($99/mo annual); Pro $499 ($299/mo annual) | n/s | C; free book list unconfirmed for Pinnacle | no |
| BettingPros /v3 feed | 11-14 books per NFL prop incl. Novig, ProphetX, Kalshi; Pinnacle listed but 0% quoted | player-market | reported back to 2021 (PR notes, CSV) | live | web feed with a key embedded in the site | free | **not a sanctioned API: don't use** | B probe | no (don't) |
| Kalshi | X-or-more strikes: ATD, pass/rush/rec yds; ladders | contract | archived markets under `/historical/` (CSV) | live order book | public market data, no auth | n/s | self-certified contracts; state lawsuits (see Time-sensitive) | A docs | no |
| Polymarket US | player prop markets (e.g. receiving yards) on featured games | market | price history via the Markets API | live | public Markets API (book, BBO, price history) | n/s | coverage selective | A docs | no |
| Novig | player props; protected props from Oct 2026 | market | n/s | live | self-serve API with identity and location checks; not AZ, MI, NV | n/s | thin prop liquidity (C) | A docs | no |
| ProphetX | player props (third-party listing) | market | n/s | live | Market Data key via support | n/s | CT cease-and-desist Sept 2026; Ohio order Oct 2026 | A docs | no |
| TheRundown | props on paid plans incl. Pinnacle, Circa | n/s | odds history 7 days to unlimited by plan (CSV) | live | API | free plan has no props; $69-$3,499/mo | n/s | C | no |
| OddsBlaze | ~23 US books, SGP | n/s | Rewind (historical) | push | API | $299 and $999/mo (Rewind, CLV, OLV) | n/s | C | no |
| Unabated | props screen; API Concierge, Advantage | n/s | n/s | real time | API | $799/mo (Concierge), $2,999/mo (Advantage) | no commercial use on Concierge | B vendor page | no |
| OddsJam, OpticOdds, Sportradar, SportsDataIO (odds) | props | n/s | SportsDataIO: lines from 2019, props from 2020 (vendor; depth unverified) | real time; SportsDataIO $99/mo plan is personal, next-day | quote; enterprise | quote-only; reported $500 to $5,000+/mo; SportsDataIO $99/mo personal next-day | enterprise | C/D | no |
| Pinnacle direct | n/a | n/a | n/a | n/a | closed to the public since 2025-07-23; application only | n/a | reach its prices through an aggregator | A | no |
| PrizePicks, Underdog | pick'em lines | n/s | n/s | n/s | no public API; PrizePicks terms ban automated access, plus anti-bot | n/a | read their lines through The Odds API `us_dfs` | C | no |
| **Prop prices: history (backtests and CLV)** | | | | | | | | | |
| The Odds API historical event odds | any listed book incl. Pinnacle, BetOnline (drburke found ~8-11K Pinnacle prop lines per season) | event x market x book x timestamp you choose (kickoff minus 5 min = true close) | props from 2023-05-03 (5-min snapshots); game lines from 2020 | n/a | paid plans only; per-event calls; name matching to GSIS is ours | 10 credits x markets x region per event; 2023-2025 (~855 games) close + one mid-week snapshot for 5 markets x 10 books ~86K credits = one month of $59/100K; rec yds + receptions close only ~17,100 = one month of $30/20K | as the live feed | A | no (A1-5) |
| EndzoneAPI | open + close from DK, FD, MGM, ESPN BET, Pinnacle, Bovada, BetOnline, keyed to nflverse GSIS ids | player-market per game | 2023-2025 every game; 2026 from week 5 | 2023-2025 "close" = last archived snapshot, usually 1-5 h before kickoff | API key | `get_player_props` 10 credits per game: 855 games ~8,550 = one month of Starter $19 (10K), if one call covers all markets (unverified); prop-history pricing changed for accounts after 2026-11-01 | data from an unnamed commercial provider; no resale | B/C | no (A1-5) |
| drburke-droid odds DB | props 2023-2025, 15 books | prop close | 2023-2025 | ~T-2h | 1.2 GB GitHub Release asset: not reachable here, over our size cap | free | no license stated | B | no (its sharpness report used, A1-4) |
| SportsDataIO historical | props from 2020 (vendor) | n/s | 2020+ (vendor) | n/s | sales quote | quote | n/s | C; depth unverified | no |
| PropLine backfill | NFL prop open + close, 20+ books | player-market | 2026 only for NFL | n/a | one-time purchase | $99 one-time | n/s | C | no |
| TheOddsGap | best book; first seen / -6h / -1h / close | player-market | from 2026-08-04 | n/a | download | $25/mo, $49 dump | n/s | C | no |
| PropLine CC BY 4.0 sample (compacted by dmboynton56) | 2026 closes and opens, 12 books; one two-way close per player-market from a preferred book | player-market | 2026-09-17..28 (weeks 2-3) | close | free | free | CC BY 4.0 | B | research only (A1 1c) |
| azcal/mbm-nfl snapshots | Odds API pulls: DK, FD, MGM, BetRivers, Bovada, BetOnline, Pinnacle; rec yds + receptions | book x player-market x snapshot | 2026 weeks 2, 5, 6, 7, 9, 11 (partial slates) | mid-week (median 93 h before kickoff); not closes | public GitHub (copy in `research/data_cache/A1_*`) | free | n/s | B | research only (A1 1b, 1e) |
| snap-judgment FanDuel quotes | FanDuel main lines from The Odds API historical endpoint | player-market | 2025 week 2 | kickoff minus 60 min | public GitHub (copy in `research/data_cache/snapjudgment_fd_quotes_2025/`) | free | n/s | B | research only (A1 1d) |
| Kaggle, Hugging Face, nflverse, sportsbookreviewsonline, Wayback, Fieldwork, Nebula, LineTerminal, Props.Cash | nothing usable for 2023-2025 props | n/a | n/a | n/a | n/a | n/a | n/a | B (four independent checks, incl. dmboynton56's 16-source ledger and the isaacrome21 issue) | n/a |
| **nflverse (free GitHub releases)** | | | | | | | | | |
| `load_pbp` | every play: EPA, WP, CPOE, air yards, xYAC, xpass/pass_oe, weather text | play | 1999+ (repo: 2014-2026) | nightly after game days + game-day runs; raw JSON ~15 min after a game | free download | free | CC BY 4.0 (nflverse generally) | A; stat corrections Mon-Wed (Thursday's file is cleanest); nflfastR model columns refit occasionally | yes |
| `load_player_stats` | box-score stats per player-week | player-week | 1999+ (repo: 2016-2026) | same as pbp | free download | free | CC BY 4.0 | A; a player with no stat in a game has no row (A2-F0) | yes |
| `load_snap_counts` (PFR) | offense / defense / ST snaps and % | player-game | 2012+ (repo: 2016-2026) | dispatched every 6 h in season | free download; scraped from PFR (job uses a scraping-proxy key: flag) | free | CC BY 4.0 via nflverse; PFR terms apply to PFR (see PFR row) | A; PFR ids (join via `players.pfr_id`) | yes |
| `load_schedules` | games, results, spread/total/moneylines, QBs, rest, roof, surface, temp, wind, referee | game | 1999+ | every 5 minutes | free download | free | CC BY 4.0 | A; a past game's line is the close; numeric temp/wind have holes (A2-F9); listed starting QB can lag news (audit item 12) | yes |
| `load_injuries` | final report status + last practice status per player-week | player-week | 2009+ (repo: 2021-2026) | daily (07:00 UTC dispatch, external cron) | free download (source: NFL API via nflverse's private `nflapi`) | free | CC BY 4.0 | A; only the last practice day; no timestamp since 2025; reserve-list players are not on it | yes |
| `load_depth_charts` | to 2024: weekly NFL depth charts; 2025+: ESPN depth charts appended daily with `dt` | player-snapshot | 2001+ | daily 07:00 UTC | free download | free | **ESPN-sourced from 2025: owner-rule question** | A; 2025+ genuinely timestamped (326 snapshots in 2026 to Nov 29); pre-2025 per week, time unknown | no |
| `load_rosters` / `load_rosters_weekly` | roster, status codes (ACT, RES, INA, DEV, CUT, TRD...), ids for many providers (gsis, pfr, pff, sportradar, sleeper, rotowire, fantasy_data) | player-season / player-week | 1920+ / 2002+ | daily 07:00 UTC | free download | free | CC BY 4.0 | A; weekly status time-of-capture not documented; INA is post hoc | no (`players.parquet` used; A2-F0 would add) |
| `load_participation` | players on field, formation, personnel, box, rushers, time to throw, pressure, route, man/zone, coverage | play | 2016+ (2016-22 NGS, 2023+ FTN) | **none in season**: after the postseason (2025 file ~Feb 10, 2026) | free download | free | CC-BY-SA 4.0, credit "FTN Data via nflverse" | A (the Feb 10 date rests on one search snippet, C); no 2026 data until ~Feb 2027 | research only (2022-2025) |
| `load_ftn_charting` | play action, RPO, screens, motion, blitzers, rushers, read thrown, catchable, drops... | play | 2022+ | polled every 6 h Sep-Feb; lands ~1-3 days after games (by Wednesday); 40-71 h after a week's last game (hhavynn) | free download | free | CC-BY-SA 4.0, credit "FTN Data via nflverse" | A; `date_pulled` overwritten on rebuilds; `read_thrown` codes disputed (A2-F3) | yes (blitz, play action, no-huddle) |
| `load_nextgen_stats` | NGS passing / receiving / rushing (separation, CPOE, RYOE, time to throw...) | player-week; season (week 0) | 2016+ (RYOE 2018+) | nightly 3-5 AM ET | free download | free | CC BY 4.0 | A; player listed only above NGS volume minimums (selection leak); week 0 = season totals | panel only |
| `load_pfr_advstats` | pass: pressures, hurries, hits, blitzed, bad throws, drops; rush: yards before/after contact, broken tackles; rec: drops, broken tackles; def: pressures, blitzes, targets allowed, missed tackles | player-game; season | 2018+, incl. the current season | dispatched every 6 h; lags 1-3 days | free download | free | CC BY 4.0 via nflverse; PFR terms (see PFR row) | A; the charting provider is not stated by PFR | no (A2-F1 would add) |
| `load_ff_opportunity` | expected vs actual receptions, yards, TDs, first downs, interceptions, fantasy points (159 columns) | player-game; play | 2006+ | after each game window (Fri 12:45 AM ET; Sun 5:15 and 8:20 PM ET; Mon and Tue 12:45 AM ET) | free download | free | CC BY 4.0 | A (code read); model frozen on 2006-2020 data | no (A2-F2 would add, QB rushing) |
| Officials, contracts, trades, combine, draft, ff_playerids, ff_rankings | officials per game, OTC contracts, trades, combine, draft, cross-site ids, FantasyPros ranks (weekly archive 2019+) | various | various | various | free download | free | CC BY 4.0 | A; rankings are expert consensus (D as a signal) | referee tested in round 2 (failed) |
| **Weather** | | | | | | | | | |
| NWS api.weather.gov | forecast wind, rain | per game check | forecast only | per check | free, no key | free | n/s | live source | yes |
| Open-Meteo Previous Runs and Historical Forecast APIs | values predicted 1-7 days before the valid time; stitched past model runs | n/s | Previous Runs: most models from Jan 2024; Historical Forecast: about 2022 on | n/a | free, no key; host not allowed in this container | free for non-commercial use | CC BY 4.0 | A docs; untested here | no (A2-F9) |
| Meteostat (CSV only) | station observations from NOAA/DWD | n/s | n/s | n/s | n/s | n/s | CC BY 4.0 per license page; an older README says CC BY-NC 4.0 (conflict) | B | no |
| **Player data: paid and other** | | | | | | | | | |
| Pro Football Reference | box scores, snap counts, advanced passing/rushing/receiving/defense (pressures, bad throws, broken tackles, YBC/YAC) | player-game; advanced 2018+ | advanced 2018+ | 1-3 days after games | free web; no API; 20 requests/minute bot limit | free | reuse with credit; no competing databases; **no use to train AI models** | A | via nflverse |
| PFF | grades, Premium Stats (routes, coverage, pressure, alignment), Premium Stats Pro (50+ more data points, CSV) | player-game | 2006+ ("20+ years") | Monday-Tuesday (not verified) | subscription; API needs PFF Pro | PFF+ $99.99/yr incl. Premium Stats ($9.99/mo without); PFF Pro $199.99/yr adds the API; the FAQ lists $119.99 in one place (conflict) | personal use only while subscribed; no redistribution | A (pricing page); low on timing | no |
| FTN Data | full charting + in-season skill-position participation (routes, coverage, pressure) | play | 2019+ | ~1-3 days | CSV or API | CSV $599; API $3,000/yr private, $5,000/yr commercial | per contract | A | free subset via nflverse |
| Fantasy Points Data Suite 2.0 | hand-charted routes (screen blockers excluded), route share, TPRR, first-read and designed targets, coverage matrix (man/zone, shells) | player-week | n/s | weekly | subscription | $200/yr listed; one 2025 newsletter said no extra charge for subscribers (conflict) | subscriber use | A (list price); price conflict | no |
| Sports Info Solutions DataHub | free DataHub (dozens of stats, Total Points); Pro: sortable/downloadable, route data, blown blocks, broken tackles | player-season / game | n/s | weekly | web | Pro NFL $99.99/mo or $749.99/yr | private/media use; 1,000 queries/week cap | A | no |
| Reception Perception (Matt Harmon) | WR success rate vs man / zone / press, by route and alignment, from a charted game sample | player-season profiles | n/s | offseason / periodic, not weekly | subscription | price not found | personal | B (method); low (price) | no |
| NFL Pro / NFL+ Premium | 95+ NGS player and team stats, All-22 | player / team, current | n/s | weekly | subscription | last seen as $14.99/month in an old article (not current, unverified) | personal use, no scraping; no export confirmed | A (product page); low (price) | no |
| Next Gen Trends (NFL.com, free) | team blitz rate, pressure with and without a blitz, man vs zone and press, personnel, play selection, run schemes, weekly table, league percentiles; 28 dimensions per team | team-week | 2026 only (launched about Nov 12, 2026) | after each week's games | free web page | free | personal, non-commercial; **no systematic retrieval** without written consent | A (NFL pages), B (SVG) | no (manual only, A2-F4) |
| SumerSports | team/personnel tendencies, model-charted plays from licensed Genius Sports tracking; SumerLive | team / player | n/s | live / weekly | web | first game each week free; SumerPass paid | subscriber | B | no |
| ESPN Analytics | pass-rush / pass-block / run-stop win rate, receiver tracking | player / team | n/s | weekly | **excluded by the owner's rule (never ESPN)** | n/a | n/a | note only | no |
| Big Data Bowl (Kaggle) | raw NGS tracking (2026 edition: 2023 weeks 1-18, 10 Hz) | frame | selected past weeks | one-off releases | free on Kaggle | free | CC BY-NC 4.0 | A | no (research only) |
| SportsDataIO / Sportradar (player data) | injuries (SportsDataIO's injured-players feed refreshes every minute), depth charts, transactions | player | history via Vault/Replay (CSV) | live | quote; SportsDataIO NFL trial scope limited | quote-based | commercial licence | A docs | no |
| Free route-count sites (Fantasy Life Utilization Report, StatRankings, Dynatyze, HeatRadar) | 2026 route counts | player-week | Dynatyze: 2021-present (CSV) | weekly | free web | free | no licensed bulk download found | C (each charts its own or doesn't say where the numbers come from) | no |
| **Injury and news feeds** | | | | | | | | | |
| nfl.com/injuries | the league's practice report (Wed/Thu/Fri, one column overwritten daily) and Friday game status | player-day | n/a | Wed-Fri; game status Friday | free page; the NFL.com JSON API needs OAuth (401 seen by a third party) | free | NFL terms bar systematic retrieval | A | manual, in the news check |
| Club websites | official inactives posts ~90 minutes before kickoff; injury reports | player | n/a | game day, T-90 | free | free | n/s | A | manual (best free official source for inactives) |
| russellkt/practice-report-archive | NFL.com practice report captured twice a day Wed-Sat, with capture times; Wed/Thu/Fri series per player in `progression/progression.json` (353 players for the week of Nov 25) | player-day | since 2026-09-09; can't be backfilled | twice daily Wed-Sat | public GitHub (this session's GitHub API read was refused, 403) | free | CC BY 4.0; derived from captures of nfl.com, whose terms bar systematic retrieval (flag) | B | no (new, A2-F5) |
| Sleeper API | player map with `injury_status` (~15 MB dump); Inactive status rarely set; `practice_participation` essentially empty | player | n/s | n/s | free, no key | free | n/s | A docs; weak as a source | no |
| RotoWire | news and injury notes, incl. inactive notes posted 15-30 min after the lists (per nfl_mcp's 2026 check) | player | n/s | n/s | contract; resold via OpticOdds | contract | separate licence | B/C | no |
| MySportsFeeds | NFL injuries among its feeds | n/s | n/s | n/s | free for non-commercial developers (unverified detail) | free tier | not checked | C | no |

## Findings by theme

Each theme gives the evidence first (numbers as in the part files), then a findings table with confidence, where it
applies in the system, effort (S / M / L) and status. Script links are relative to this file.

### Theme 1. How good the engine is at real lines (Q1, audit weakness 1)

**1a. The stand-in line flatters the engine** ([`A1_line_checks.py`](../backtests/A1_line_checks.py), part 1;
walk-forward file 2022-2025). Every prop record in the repo is scored at the player's average so far, rounded to .5.
Yardage is right-skewed, so the over at that line hits only 36.5% for receiving yards, 31.5% for rushing yards and
38.6% for receptions (passing yards is the exception at 52.7%). A constant that knows only that base rate, estimated
on the other seasons (no look-ahead), already beats a coin flip:

| Market | Engine Brier | Base-rate constant | Coin | Share of the engine's gain explained by the skew alone |
| --- | --- | --- | --- | --- |
| Receiving yards | 0.2217 | 0.2318 | 0.25 | 64% |
| Receptions | 0.2251 | 0.2369 | 0.25 | 53% |
| Rushing yards | 0.1793 | 0.2157 | 0.25 | 49% |
| Passing yards | 0.2281 | 0.2499 | 0.25 | ~0% |

A book line sits near the median, not the mean, so that part of the gain isn't there at a real line.

**1b. Real 2026 mid-week lines** ([`A1_real_lines_2026.py`](../backtests/A1_real_lines_2026.py)). Public Odds API
snapshots (azcal/mbm-nfl): 7 books (DK, FD, MGM, BetRivers, Bovada, BetOnline, Pinnacle), receiving yards and
receptions, 38 games in 2026 weeks 2, 5, 6, 7, 9 and 11, 537 player-markets. The median snapshot was 93 hours before
kickoff (not closes). Engine v1 was run exactly as in `yards.validate()`, without the live extras.

| | Receptions | Receiving yards |
| --- | --- | --- |
| Engine Brier at the book's modal line | 0.2490 | 0.2547 |
| No-vig consensus of books at that line | 0.2438 | 0.2506 |
| Coin flip | 0.2500 | 0.2500 |
| Same player-games, engine at the stand-in line | 0.2310 | 0.2350 |
| Over rate at book line / at stand-in | 49.1% / 45.7% | 45.9% / 43.2% |
| Book line minus stand-in (median) | 0.0 | -4.0 yds |
| Book line minus engine median / mean | +0.5 / 0.0 | +3.9 / -2.9 yds |

- Both markets together: engine 0.2518 vs consensus 0.2472. Engine minus market, 95% CI by game: -0.006 to +0.016.
- YES zone (engine 60%+ on the over): n=29, hit 58.6%.
- Strong under lean (engine 40% or less): n=183, under hit 56.3%; the sample's base rate was itself about 54% unders.
- Big disagreements (engine and market 10+ points apart, n=192): the engine's side won 54.7%, but its Brier (0.257)
  was worse than the market's (0.250).
- Blend (in-sample, illustration): best weight 0.25 on the engine, Brier 0.2462 vs 0.2472 for the market.

**1c. Real 2026 closing lines** ([`A1_close_2026.py`](../backtests/A1_close_2026.py)). PropLine's graded sample
(CC BY 4.0), compacted by dmboynton56: one two-way close per player-market from a preferred book (Pinnacle, DK, FD,
MGM, Fliff...). 2026 weeks 2-3, 32 games, 954 player-markets.

| | Receptions | Receiving yards | Both |
| --- | --- | --- | --- |
| Engine Brier at the close | 0.2600 | 0.2637 | 0.2619 |
| No-vig close | 0.2484 | 0.2486 | 0.2485 |
| Same rows, engine at the stand-in | 0.2118 | 0.2302 | |
| Over rate at the close | 44.6% | 45.5% | |
| Close minus stand-in (median) | 0.0 | -3.0 yds | |
| Close minus engine median / mean | +0.5 / 0.0 | +3.1 / -2.5 yds | |

- **Engine minus close, 95% CI by game: +0.001 to +0.026.** The engine is worse than the closing line.
- YES zone: engine 60%+: n=88, hit **51.1%**. Engine 40% or less: n=387, under hit 55.3%, roughly the sample's base
  rate.
- Blend fit on one week, tested on the other: fit on week 2 gives weight 0.25, week 3 Brier 0.2468 vs 0.2466 for the
  market alone; fit on week 3 gives 0.10, week 2 Brier 0.2498 vs 0.2506. The engine adds about nothing on top of the
  close, the same pattern the game-line backtests found.
- Model CLV (week 2): median mid-week line (Wed/Thu, 7 books) vs the close, on the 136 player-markets where the engine
  leaned (P over below 45% or above 55%). The close moved *against* the engine's lean 30% of the time and toward it
  18%. Mean signed move: -0.5 overall, -1.1 yds for receiving yards. An independent stats-only model on the same
  PropLine sample also had negative CLV: -0.86 yd, and -4.8% flat ROI on 335 receiving-yards bets (dmboynton56
  ledger, B).
- Open to close inside the PropLine sample: 62.8% of receiving-yards lines moved; where the line rose, the over at the
  opening number hit 50.9% (n=173), where it fell 42.0% (n=112). Receptions lines moved only 8.1% of the time.

**1d. FanDuel 2025 week 2 at kickoff minus 60 min** ([`A1_line_checks.py`](../backtests/A1_line_checks.py), part 2).
FanDuel main lines from The Odds API historical endpoint, committed by snap-judgment. The engine was run here for
2025 week 2 (the walk-forward file starts at week 3, which is why the first attempt joined 0 rows).
- n=317. Engine Brier 0.2471, FanDuel no-vig 0.2472, coin 0.25: a tie.
- Receiving yards 0.2544 vs 0.2497; receptions 0.238 vs 0.243; rushing yards (n=55) 0.2438 vs 0.2497; passing yards
  (n=22) 0.2651 vs 0.2500.
- FanDuel's receiving-yards line sat 5 yds below the stand-in and 2.5 yds above the engine's median. Median hold 5.7%.
- Caveat: one week and one book; in week 2 the inputs are mostly last season's.

| # | Finding | Evidence | Confidence | Apply to the system | Effort | Status |
| --- | --- | --- | --- | --- | --- | --- |
| A1-1 | The stand-in record overstates skill. At real 2026 lines (mid-week and close) and FanDuel 2025 near-close, engine v1 doesn't beat the no-vig market; at closes it's worse (CI excludes 0). 60%+ plays hit 51% (n=88) | Own 1a-1d; dmboynton56 ledger (independent model, negative ROI and CLV) | High on direction, medium on size (small, 2026-only samples) | `calibration/` record bands and the README "What the data found" need a real-line column. The YES rule (`PICKCHECK_YES_AT`) is unvalidated at book prices. Report the market's no-vig chance next to ours | M | new |
| A1-2 | Blending toward the market: the engine adds little on top of the close (out-of-sample weight 0.10-0.25) | Own 1b, 1c; same pattern as the game-line backtests | Medium (two weeks) | Feed the live consensus into `nfl/props.py` as a prior; refit the weight on a real 2023-2025 pull | M | new (game lines already blend) |
| A1-6 | Book yardage lines sit between the engine's median and mean (rec yds: about 3-4 yds above the median, 2.5-4 below the mean) | Own 1b, 1c, 1d; EndzoneAPI 2025 (avg 54.5, median 46.0, line 49.1; [sports-data-hq](https://github.com/sports-data-hq/nfl-props-backtest)) | High | Matters for track E (mean vs median). Not a bias in itself: the over rate at the books' lines was 46-51% | S | new |

### Theme 2. Current prop odds feeds and the reference price (Q2)

The feeds compared are in the source matrix (prices: current feeds).

**Recommended now (free):** The Odds API free key, stored as an environment network secret
([docs](https://the-odds-api.com/liveapi/guides/v4/), [markets](https://the-odds-api.com/sports-odds-data/betting-markets.html),
[terms](https://the-odds-api.com/terms-and-conditions.html)).
- Per pick: call `GET /v4/sports/americanfootball_nfl/events` (free), then
  `GET /v4/sports/americanfootball_nfl/events/{id}/odds?markets=<one market>&bookmakers=draftkings,fanduel,betmgm,williamhill_us,betonlineag,pinnacle,bovada,novig,prophetx,fanatics`
  (1 credit).
- Report the median no-vig probability at the modal line across 3+ books, each book's line, and the best available
  price.
- Code belongs in a new `pickcheck/nfl/odds.py`, used by `nfl/props.py` and logged with each play.

**Which books are sharpest on NFL props:**

| Evidence | Method | Finding | Grade |
| --- | --- | --- | --- |
| [drburke-droid/NFL book_sharpness](https://github.com/drburke-droid/NFL/blob/main/outputs/reports/book_sharpness.md) (368,592 closes, 2023-2025) | Each book's line error vs the consensus of books quoting the same prop | All books within ~0.3% relative error. Pinnacle -0.0025 (2023, mid-pack), -0.0006 (2024, 10th of 12), +0.0021 (2025, 13th of 15). FanDuel/DK best 2023-24, Hard Rock 2025 | B |
| [PropLine sharpness report](https://prop-line.com/sportsbook-accuracy) | De-vigged closing Brier vs other books on the same player/stat/number | Pinnacle and FanDuel "in line" for NFL | C |
| [Pikkit (Dec 2024)](https://pikkit.com/blog/which-sportsbooks-are-sharp-best-apps-sports-betting-2024) | Which book moves first (line influence) | Pinnacle first in NFL secondary markets; FanDuel sharpest domestic | B |
| [Establish The Run](https://establishtherun.com/understanding-the-current-ecosystem-of-nfl-player-props/) | Practitioner | No single sharp prop book (board too big); FanDuel originates its own props; Caesars moves hard on action | B |
| Own check, 2026 mid-week (1b) | No-vig Brier at each book's own line | Bovada 0.243, DK 0.247, MGM 0.247, BetOnline 0.248, BetRivers 0.250, FD 0.250, Pinnacle 0.251 (differences within noise). Median hold: DK 5.8%, FD/Pinnacle/BetOnline 6.4%, MGM/Bovada 7.0%, BetRivers 7.3% | own |

Conclusion (medium-high confidence): Pinnacle may move first, but its closing prop prices aren't more accurate, and it
posts fewer players (in 1e, Pinnacle posted about two thirds of FanDuel's player-markets). For the owner's own bets,
the value of several books is the best price and the outlier lines; MGM's and BetRivers' lines were furthest from
consensus (0.5-0.8 on average) in our sample.

| # | Finding | Evidence | Confidence | Apply to the system | Effort | Status |
| --- | --- | --- | --- | --- | --- | --- |
| A1-3 | The Odds API free tier is a workable current multi-book feed incl. Pinnacle, BetOnline, exchanges and DFS | Official docs + cost table copy; azcal data shows Pinnacle/BetOnline props; drburke 2023-2025 Pinnacle prop history | High | New `pickcheck/nfl/odds.py`; network secret; 1 credit per pick | S | new |
| A1-4 | Use the consensus no-vig price, not Pinnacle alone, as the reference | drburke 368K closes; PropLine; ETR; own 1b; vs Pikkit (Pinnacle moves first) | Medium-high | Consensus at the modal line needs 3+ books | S | new |
| A1-10 | Exchanges and prediction markets list NFL props, but liquidity is thin and state legality is in flux | [Kalshi](https://docs.kalshi.com/getting_started/quick_start_market_data), [Polymarket US](https://docs.polymarket.us/trader-guide/sports-schema), [Novig](https://docs.novig.com/api-reference/changelog), [ProphetX](https://docs.prophetx.co/docs/market-data-integration) docs; Covers/Totalis legal trackers | Medium | Read them through The Odds API `us_ex` as extra consensus inputs only | S | new |

### Theme 3. Historical prop lines for backtests and CLV (Q1)

The candidates are in the source matrix (prices: history).
- Before paying anything, run the free 2026 samples (PropLine CC BY sample, azcal snapshots, snap-judgment FanDuel)
  through every change to the engine. They are already enough to show the stand-in record is optimistic.
- For a real 2023-2025 backtest, one month of The Odds API $59 plan is the most transparent choice: we pick the exact
  close timestamp, 10 books including Pinnacle and BetOnline, and 5 markets with open and close
  ([historical data](https://the-odds-api.com/historical-odds-data/)). EndzoneAPI at $19 is cheaper but its close is
  coarser ([EndzoneAPI](https://endzoneapi.com/data/player-props), [endzoneapi-mcp](https://github.com/noahowsh/endzoneapi-mcp)).
  Cancel after the pull. Store under `data/odds/` (not committed; the terms forbid redistribution).
- 2022 cannot be done at real lines: The Odds API's prop history starts 2023-05-03. The walk-forward split would
  become 2023-24 vs 2025 (or vs 2025-26).
- Nothing free covers 2023-2025 props (Kaggle, Hugging Face, nflverse, sportsbookreviewsonline, Wayback, Fieldwork,
  Nebula, LineTerminal, Props.Cash; four independent checks incl.
  [dmboynton56's 16-source ledger](https://github.com/dmboynton56/sports-edge/blob/main/docs/analysis/nfl-props-historical-and-fair-odds.md)
  and the [isaacrome21 issue](https://github.com/isaacrome21-sys/SportsEdge/issues/2606)).

| # | Finding | Evidence | Confidence | Apply to the system | Effort | Status |
| --- | --- | --- | --- | --- | --- | --- |
| A1-5 | Cheapest 2023-2025 real-line history: one month of The Odds API $59 (or EndzoneAPI $19). No 2022 props anywhere | Odds API docs; EndzoneAPI docs and skills; ledger of 16 sources; Kaggle searches | High | One-off pull to `data/odds/`; rebuild the record bands at real lines and add CLV | M | new |

### Theme 4. When props post and how lines move (Q11, track E)

**Posting** ([`A1_line_movement_2026.py`](../backtests/A1_line_movement_2026.py); azcal snapshots, Sunday/Monday
games only):
- Week 2: Tuesday 2026-09-15 at 19:24Z, props on 3 of 15 games (146 quotes); Wednesday 09-16, all 15 games (673
  quotes); Thursday, 678 quotes. Inference: the Tuesday file holds only games that returned data, so "not posted yet"
  is the likely reason.
- Pinnacle posted 110 player-markets vs FanDuel's 168 (week 5: 114 vs 176), about two thirds of FanDuel's players.
- [Steezanomics](https://steezanomics.com/learn/do-nfl-player-prop-lines-move-during-the-week/) (2026 week 2): only
  about a quarter of yardage props were posted by Wednesday noon; longest-reception props first appeared Thursday.
- Limits start low and rise into the weekend (C).

**How much lines move:**
- Own 1e: receiving yards Tue to Thu (3 games), 58% of book lines moved, median 2 yds (n=77); Wed to Thu (week 5), only
  13% moved (n=479). Receptions lines moved on 1-3% of props; their price moved 2+ points on 11-35%.
- [LFG](https://lfgsports.ai/player-prop-line-movement/) (2026 weeks 1-5, 1,373 props, 7 US books): 70% of yardage lines
  moved open to close, median about 2 yds.
- Steezanomics (one week): 79% of receiving-yards lines moved Wed to Sun, about 3 yds.
- Own 1c: 63% of receiving-yards closes differed from the open.
- Receptions lines rarely change; the price moves instead (own 1c and 1e, Steezanomics).

**Moves are informative but mostly priced in by the close:**

| Source | Sample | Result |
| --- | --- | --- |
| LFG | 1,373 props | Side moved toward won 55% at the open, 52% at the close (rec yds 58% / 53%) |
| EndzoneAPI 2025 ([sports-data-hq](https://github.com/sports-data-hq/nfl-props-backtest/blob/main/README.md)) | leaders only | Line up: over 53.8% (n=442); line down: over 47.5% (n=362) |
| Own 1c | 2026 wks 2-3 | Rose: 50.9% over at the open; fell: 42.0% |
| Own 1e | mid-week book pairs | Up: 61% over at the early line (n=82); down: 47.8% (n=23) |

Taken together: betting early pays only if you can predict the move, and the engine's leans predicted the move in the
wrong direction in week 2 (1c: model CLV -0.5).

| # | Finding | Evidence | Confidence | Apply to the system | Effort | Status |
| --- | --- | --- | --- | --- | --- | --- |
| A1-7 | Receptions lines rarely move (price moves); receiving-yards lines move often and the move is informative | Own 1c, 1e; LFG; Steezanomics; EndzoneAPI | Medium | Log the line and price when a play is logged, then the close; grade CLV in "My plays" | S | new |

### Theme 5. Injuries, practice reports and inactives (Q11)

**What the final report already settles** ([`A1_injury_timing.py`](../backtests/A1_injury_timing.py); nflverse
injuries + PFR snaps, 2021-2025 regular season):

| Final status | All positions: played | QB/RB/WR/TE: played |
| --- | --- | --- |
| Out | 0.1% (n=5,348) | 0.1% (n=1,619) |
| Doubtful | 0.5% (n=761) | 0.4% (n=263) |
| Questionable | 66.6% (n=7,146) | 65.5% (n=2,150; 61-70% by season) |

A1's bottom line: the only real uncertainty left after Friday is about 25 Questionable skill players a week, and it
resolves at inactives.

**What Questionable means, by position and role** ([`A2_injury_status.py`](../backtests/A2_injury_status.py),
[`A2_injury_qb.py`](../backtests/A2_injury_qb.py); played = any snap in PFR snap counts, regular season 2021-2026):
- QB/RB/WR/TE Questionable played 61-70% by season (2021 0.698, 2022 0.684, 2023 0.634, 2024 0.610, 2025 0.651, 2026
  0.638 so far).
- **QBs Questionable played only 36% (206 cases)**, far below WR 70%, RB 65%, TE 69%. Split by role going in (played =
  any offensive snap): starting QBs (50%+ of snaps so far, 2+ games) played 45% (134); backups 28% (25); QBs with
  fewer than 2 earlier games that season, early-season starters included, 17% (47). Starter rates by season run
  25%-56% on 20-28 cases each (noisy).
- Regulars (40%+ snaps so far) at the other positions play more often than the pooled rates: RB 72% (281), WR 74%
  (659), TE 76% (240). Players below 40% of snaps play 52-54%.
- Team habits: team-level Questionable play rates range 49%-83% pooled, but the year-to-year correlation is only
  0.18-0.44: mostly noise, not a stable team trait.
- When a Questionable skill player plays, his role is nearly intact: offensive snap share vs his own season average so
  far (players averaging 40%+), median ratio 0.96 (DNP last day, 109), 0.97 (Limited, 628), 0.93 (Full, 177); means
  0.89-0.92. Not on the report: median 1.01 (3,022).
- Round 2 already tested "Questionable / DNP / Limited" as prop features and dropped them (passed alone in one market on
  46 games, none survived jointly).

**Parts differ: Questionable play rate by last practice day.** The two scripts cover different seasons (A1 2021-2025;
A2 2021-2026, 2026 to date), and A2 says A1's script agrees. The Full figure differs slightly; neither part reconciles
it.

| Last practice day (Questionable QB/RB/WR/TE) | A1 (2021-2025) | A2 (2021-2026) |
| --- | --- | --- |
| Did not practice | 45.4% played (n=339) | 45% |
| Limited | 67.5% (n=1,362) | 67% |
| Full | 74.7% (n=411) | 76% |

**Parts differ: what Doubtful means.** A1 notes that some secondary sources say Doubtful means "about 75% sit"; in the
data 99.5% sat (A1) and 0-1% played (A2). Both parts' own checks agree; the disagreement is with the secondary
sources.

**What nflverse has and when** (A2-F5; [injuries dictionary](https://nflreadr.nflverse.com/articles/dictionary_injuries.html),
[nflverse-rosters](https://github.com/nflverse/nflverse-rosters),
[data schedule](https://nflreadr.nflverse.com/articles/nflverse_data_schedule.html)):
- `load_injuries` (2009 on; repo has 2021-2026): one row per player-week with `report_primary_injury`, `report_status`
  (Out / Doubtful / Questionable / blank; a few "Note"), `practice_primary_injury`, `practice_status` (DNP / Limited /
  Full). Source: the NFL API via nflverse's private `nflapi` package.
- **Only the last practice day survives**; the Wednesday and Thursday statuses are overwritten.
- **`date_modified` was dropped in 2025**: 2024 rows carry it (all non-null); the 2025 and 2026 files have no such
  column, so there is no timestamp for when a status was posted.
- Refresh: once a day (07:00 UTC dispatch). The system refreshes injuries every 6 hours, which can't beat the source.

**Parts differ (detail): when Friday's report reaches the system.** A1: "Friday statuses reach the system by Saturday
about 3 a.m. ET" (nflverse data schedule, A). A2: the rosters/injuries/depth-charts workflow is dispatched by an
external cron because the GitHub schedule ("every day at 7:07 AM UTC") is commented out after it fired ~10 hours late;
update times are the jobs' schedules, so actual arrival can lag. Both: Sunday inactives never reach nflverse before
kickoff.

**Official timing** (secondary sources, grade C; the league's policy page didn't surface):
- Practice reports run Wednesday to Friday for a Sunday game.
- **Parts differ (detail):** A1: the final game-status report is due Friday about 4 p.m. ET; Thursday teams file
  Wednesday. A2: due Friday by 4:00 PM ET, Saturday for Monday games
  ([Splash Sports](https://splashsports.com/blog/nfl-pickem-injury-reports-inactives), [Quartz](https://qz.com/nfl-injury-report-questionable-doubtful-out)).
  The two are compatible (one names the Thursday case, the other the Monday case).
- Doubtful exists only on the final report. Probable was dropped (2016) because about 95% of Probable players played.
- Inactives are announced 90 minutes before kickoff
  ([NFL.com](https://www.nfl.com/news/pulse-of-the-packers-matthew-golden-banged-up-but-green-bay-primed-to-bounce-back), B).
- No 2026 injury-report rule change found
  ([NFL-NFLPA joint statement, Aug 26, 2026](https://media.nfl.com/football-information/2026/news/joint-statement-from-the-nfl-and-nflpa);
  [NFP IR notes, Oct 23, 2026](https://www.nationalfootballpost.com/2026/10/23/nfl-injured-reserve-rules)).

**Feeds for inactives and practice news** (source matrix, injury and news feeds):
- Inactives at T-90 reach this system only through club sites and news (e.g.
  [newyorkjets.com](https://newyorkjets.com/news/jets-vs-dolphins-nfl-game-inactives-11-29-2026)); ESPN feeds are
  excluded. The news-check step in CLAUDE.md is the only route.
- `russellkt/practice-report-archive` (CC BY 4.0) captures the NFL.com practice report twice a day Wednesday-Saturday
  since Sep 9, 2026 and assembles Wed/Thu/Fri series per player, with capture timestamps. It can't be backfilled, so
  it's 2026-only: too short for a two-direction test now, but a free point-in-time feed for display and for building
  history (`research/data_cache/A2_practice_archive/README.md`). Caveat: it is derived by scraping nfl.com, whose terms
  bar systematic retrieval; the repo's author argues the filing is a public fact. Reading the repo is not scraping
  nfl.com, but flag it to the owner.
- Sleeper is weak (Inactive rarely set, practice participation essentially empty); RotoWire posts inactive notes
  15-30 minutes after the lists but needs a contract; SportsDataIO/Sportradar are quote-based; MySportsFeeds not
  checked.

**Sportsbook void rules:** FanDuel voids a player prop if the player is inactive or plays no snap
([FanDuel](https://support.fanduel.com/s/article/What-happens-to-my-prop-bet-if-a-player-is-inactive-or-injured));
DraftKings needs one snap; Bovada differs ([Action Network](https://www.actionnetwork.com/education/prop-betting-rules-what-happens-if-player-doesnt-play), C).

**Cost of acting on the Friday report vs at inactives** (both parts; inference from the numbers above):
- On a Questionable player's own prop, about a third don't play and books typically void the prop; if he plays, expect
  ~90-96% of his usual snaps (A2: "a ~4-10% snap cut"). A1: waiting until the 90-minute inactives costs only line
  movement.
- On his teammates' props, you're betting before the vacated volume is known: acting on Friday means pricing a
  30-35% chance the volume frees up. A1: the vacated-targets and vacated-carries features only switch on once he's
  ruled out. A2-F0: the backtested value of vacated targets depends on knowing who actually sat, but a
  Friday-knowable version that adds reserve-list regulars also passes (Theme 6).
- How fast books reprice after news: unmeasured in both parts. A1: guides say the player's own props are pulled at once
  and teammates' props lag (C/D). A2: only grade-D blog claims that props reprice slower than spreads
  ([example](https://nflbettingwebsite.com/articles/nfl-injury-reports/)). We have no Sunday snapshots.
- A measurable follow-up (A1): The Odds API historical snapshots at kickoff minus 3 h vs minus 60 min on games with a
  Questionable WR/RB would cost about 20 credits per game-market.

**Parts differ: Doubtful in the vacated-volume features.** A1-8 says to treat Doubtful as out in `extra.py` vacated
volume and to "check current handling". A2-F0 states that the live vacated features already count regulars listed
Out or Doubtful on the final report (or ruled out by a `--out` override), so that check is answered in A2.

| # | Finding | Evidence | Confidence | Apply to the system | Effort | Status |
| --- | --- | --- | --- | --- | --- | --- |
| A1-8 | After Friday only Questionable is uncertain (about 1/3 of skill players sit; 55% after a DNP Friday); Doubtful means out (99.5%) | Own 1f (n=7,146); secondary sources say otherwise for Doubtful | High | News check at T-90 for Questionable players and their teammates; treat Doubtful as out in `extra.py` vacated volume (A2-F0: already counted) | S | partly (news check exists) |
| A1-9 | nflverse injuries update daily at 07:00 UTC; inactives never arrive before kickoff | nflverse schedule (A); A1_injury_timing note | High | Keep the manual news step; say so in reports | S | already have (manual) |
| A2-F5 | The injury file keeps only the last practice day and has had no timestamp since 2025. Questionable regulars play 72-76% (starting QBs 45%), keeping about 96% of their snaps (median). The practice archive has had Wed-Fri progression since Sep 2026 | Own checks (`A2_injury_status.py`, `A2_injury_qb.py`); injuries dictionary; nflverse-rosters workflow; practice-report-archive README | High on the file's contents, the lost timestamp and the play rates (thousands of player-weeks); medium on the QB rates (206 cases, 134 starters); medium-low on official deadlines (C only) | Injuries/checks section of the NFL prop report (`pickcheck/nfl/props.py`): show a Questionable player's base rate by role (starting QB 45%; RB/WR/TE regular 72-76%) and by last practice day for skill players (DNP 45%, Limited 67%, Full 76%); show the archive's progression when it has the player; keep the T-90 inactives check. None changes the verdict (round 2 dropped status features) | S display / M for a "chance he plays" line | have (injuries); new (rates, archive) |
| A2-F12 | Inactives (T-90) reach this system only through club sites and news (ESPN excluded); nflverse can't deliver them before kickoff | Club inactives posts; nflverse timing; FanDuel void rule; nfl_mcp 2026 check | High (official timing, FanDuel rule); medium (Sleeper); low (MySportsFeeds, line speed) | Add to the CLAUDE.md news step for NFL props: at T-90 read club-site inactives for both teams and re-run with `--out` for any regular ruled out; read the practice archive's progression for any Questionable player. No paid feed | S | partly have (manual news check); T-90 re-run rule and archive new |

### Theme 6. Live features rebuilt or added from free player data (own tests; Q3, Q7, Q11)

All four tests use the house harness: fit 2022-23 -> test 2024-25 and the reverse; gain = Brier x 10,000 at the
stand-in line (so they measure fit against the player's average, not against book prices; see Theme 1).

**A2-F0. Vacated targets and carries, rebuilt from what was knowable at the time**
([`A2_vacated_pit.py`](../backtests/A2_vacated_pit.py), [`A2_vacated_pit2.py`](../backtests/A2_vacated_pit2.py), run
2026-11-30; 7,774 receiver-games, 3,876 rusher-games). The live features in `pickcheck/nfl/extra.py` count regulars
listed Out or Doubtful on the final injury report, or ruled out by `--out`. Round 1 validated them differently
(`research/nfl_tests.py`): a regular (12%+ of team targets or 20%+ of carries so far, 2+ games) counted as vacated if
he had no row in that week's player stats, which is hindsight.
- Who the hindsight-vacated regulars were (2022-2025; target regulars 1,315 / carry regulars 839): on a reserve list
  and not on the injury report 475 / 331; Out on the final report 377 / 158; played but had no target or carry (the
  outcome leak) 188 / 57; Questionable, then didn't play 132 / 75; Doubtful 54 / 33; inactive, not on the report
  43 / 57; practice squad, cut or off the roster 21 / 79; listed active, not on the report, no stats row 25 / 49.
  Weekly roster status from `load_rosters_weekly` (cached in `research/data_cache/A2_rosters_weekly/`).

| Version (when it's knowable) | Rec yds | Receptions | Rush yds (carries) |
| --- | --- | --- | --- |
| Hindsight: no stats row (round 1) | +10.83 / +10.73 | +8.30 / +5.76 | +12.11 / +12.47 |
| No offensive snap (inactives, T-90) | +10.74 / +9.33 | +10.20 / +6.31 | +11.62 / +10.10 |
| Out/Doubtful + Questionable who sat (inactives) | +9.81 / +6.78 | +7.58 / +5.18 | +13.26 / +14.11 |
| **Out/Doubtful only (Friday; the live rule)** | **+7.97 / -0.36 (fail)** | **+5.41 / +0.02 (fail)** | +9.42 / +10.92 |
| Friday + reserve list / off the roster | +12.62 / +6.08 | +11.20 / +6.45 | +7.95 / +8.65 |

- Strengths (b) for the Friday + reserve version: +0.45 / +0.58 (rec yds), +0.44 / +0.46 (receptions), the same range
  as round 1's fitted coefficients (0.40-0.45 rec yds, 0.19-0.44 receptions; live `keep` 0.43 and 0.27). The feature is
  active on 2,434 receiver-games, against 1,319 for the Out/Doubtful-only rule and 3,258 for hindsight.
- Reading: the "played but no stat" leak is small (the no-snap version keeps almost all of round 1's gain). The live
  receiving rule leaves out mainly reserve-list regulars, whose share still frees up targets. Adding them restores the
  gain both ways. Rushing is fine as it is; adding reserve-list backs doesn't help there.
- Caveats: `load_rosters_weekly` doesn't document when in the week its status is captured, so "knowable on Friday" is an
  approximation. For a player not on the report the script also requires "no offensive snap" (outcome information):
  harmless for reserve-list players, a small leak for elevated practice-squad regulars who played (not counted), and an
  undercount of traded regulars. The "Questionable who sat" row (first script) defines "sat" as no stats row, so it
  carries the same small leak. The strengths were fit on the same 2022-2025 seasons as the record bands (audit weakness
  4).

**A2-F1. PFR weekly pressure counts as a free 2026 pressure source**
([`A2_pfr_pressure.py`](../backtests/A2_pfr_pressure.py); [nflverse-pfr](https://github.com/nflverse/nflverse-pfr),
[PFR definitions](https://www.pro-football-reference.com/about/advanced_stats.htm)).
`load_pfr_advstats(stat_type="pass", summary_level="week")` gives per QB-game `times_pressured`, `times_hurried`,
`times_hit`, `times_blitzed`, `times_sacked`, bad throws and drops, 2018 on, **including the current season** (the
2026 file had week 12's Thanksgiving games on Nov 29); the defensive file adds per-defender pressures. nflverse
dispatches the PFR job every 6 hours in season (external cron). PFR doesn't say who charts these.
- Opponent pressure rate = pressures the defense generated / the offenses' dropbacks, season to date, earlier weeks
  only (same construction as round 1's participation `f_press`). Agreement with participation `was_pressure`:
  team-game correlation 0.52, season-to-date 0.61 (0.46-0.55 by season); PFR's rate runs lower (mean 0.21 vs 0.30).
- Alone, passing yards: +5.16 / +2.19, b +0.36 / +0.53, 1,727 QB-games; z-scored +6.82 / +3.60. Fails for receiving
  yards (-2.0 / -2.9) and receptions (-1.0 / -0.3).
- Joint with blitz, play action, QB change and no-huddle: drop-one +4.32 (test 2024-25) and +3.04 (test 2022-23), same
  sign. The participation version in the same harness: +10.77 / +18.31.
- Direction: the factor is `exp(defense's PFR pressure rate so far - 2018-2025 mean)` with b positive in both fits, so
  against defenses that have pressured more, passing yards are scaled slightly UP (round 1's participation version has
  the same sign, b +0.87 / +0.81). A2's reading (inference, untested): it corrects the engine's own opponent adjustment,
  which already marks good pass defenses down; not evidence that pressure helps passing. Worth a verifier's look.
- Round 1 tried QB hits + sacks from play-by-play as the proxy and it failed; PFR's charted pressures are a different,
  better proxy.

**A2-F2. ff_opportunity expected volume** ([`A2_ff_opportunity.py`](../backtests/A2_ff_opportunity.py),
[`A2_ff_opportunity_joint.py`](../backtests/A2_ff_opportunity_joint.py); [ffopportunity](https://github.com/ffverse/ffopportunity)).
Per player-game expected and actual stats from xgboost/tidymodels models trained on nflverse play-by-play 2006-2020 and
applied play by play, so 2022-2025 predictions are out of sample. Inputs are listed in
`research/data_cache/A2_ff_opportunity/src/ep_preprocess.R`.
- "Luck" (expected so far / actual so far) fails everywhere (receiving yards +0.2 / +0.0, receptions -2.7 / -12.5,
  rushing +1.3 / -0.4, passing -7.9 / +6.9).
- Expected per game so far vs the engine's mean: fails for receiving yards (-3.8 / -0.7), receptions (-1.4 / -1.5) and
  passing yards (-4.4 / +4.1); passes for rushing yards (+2.91 / +1.77, b +0.17 / +0.16, 3,769 player-games).
- Joint, rushing yards, with snap trend, vacated carries and bye: drop-one +1.73 / +4.07, same-sign coefficients
  (0.26 / 0.20).
- Split by position (decided after seeing the pooled result: exploratory): **QB rushing +21.65 / +8.56** (528 / 506
  test games, b 0.27 / 0.46); RB rushing -4.67 / +2.52 (fails).

**A2-F3. FTN first-read target share** ([`A2_first_read.py`](../backtests/A2_first_read.py), `A2_first_read.json`;
[FTN dictionary](https://nflreadr.nflverse.com/articles/dictionary_ftn_charting.html),
[nflreadr #325](https://github.com/nflverse/nflreadr/issues/325)).
- FTN codes `read_thrown` per pass. The nflverse dictionary says "0" = first read, "1" = second, "2" = third+, CHK
  checkdown, DES designed, SD scramble drill. **The data contradict the dictionary**: on targeted passes "1" is 53-58%
  every season 2022-2026 and "0" is 0.1-1.6% (own check; 55.1% of targeted passes 2022-2025 coded "1"). nflreadr #325
  and at least two downstream projects flag the same conflict and treat "1" as the dominant (first) read; the hhavynn
  data contract finds code "1" 50-60% of targets and "0" about 2%, mostly on run plays.
- Feature = (first-read share of team first-read targets so far + 0.03) / (target share so far + 0.03); 10th-90th
  percentile 0.46-1.37.
- First read ("1") only: fails (receiving yards +0.19 / +0.42, b +0.04 / +0.03, under the 0.5 bar; receptions
  -0.05 / +0.00). First read + designed ("1" or "DES"): passes the letter of the rule alone for receiving yards
  (+1.05 / +1.00, b +0.09 / +0.11, 7,583 player-games) but fails for receptions (+0.56 / -5.70); joint with snap trend
  and vacated targets, drop-one only +0.18 / +0.60.
- Reading: the engine's target share already carries what first-read share knows; first-read share also stabilizes no
  faster than target share (Theme 7). So Fantasy Points' paid first-read data is unlikely to add much to this engine
  (inference, not tested on their data). A public research PR ([hhavynn/fantasy #62](https://github.com/hhavynn/fantasy/pull/62),
  C) found FTN first-read features "improved points error modestly" in WRs and RBs, not TEs, but on a different model
  without a target-share base.

| # | Finding | Evidence | Confidence | Apply to the system | Effort | Status |
| --- | --- | --- | --- | --- | --- | --- |
| A2-F0 | Built from Friday-knowable data, the live vacated-targets rule (Out/Doubtful) fails one direction (rec yds +7.97 / -0.36). Adding reserve-list and off-roster regulars passes (+12.62 / +6.08; receptions +11.20 / +6.45). Vacated carries pass as built. The "played, no stat" leak is small | Own tests (two scripts, large samples, strengths close to the live ones) | Medium-high; roster-status timing is the soft spot | In the vacated block of `nfl/extra.py` (receiving yards and receptions only), also count regulars whose current weekly roster status is not ACT or INA (a current-season `load_rosters_weekly` loader in `nfl/data.py`); refit `f_vac` in `calibration/nfl_extra.json` (drop-one, with snap trend). For Questionable regulars, a T-90 `--out` re-run turns the inactives gain into a live one | S-M | new (a gap in a live feature; round 1 and 2 never tested the live definition) |
| A2-F1 | PFR weekly pressure rate passes for passing yards, alone and next to the four live features (drop-one +4.3 / +3.0), at about a quarter to a third of participation pressure's value | Own test; nflverse-pfr workflow | Medium (one season-pair split each way; the sign needs a verifier) | `nfl/extra.py` passing features, a `pfr_pass_week_<season>` loader next to the snap counts in `nfl/data.py`, `passyd.keep` in `calibration/nfl_extra.json` | S-M | new |
| A2-F2 | ff_opportunity expected rushing yards helps QB rushing (+21.7 / +8.6) and fails for everything else | Own tests; ffopportunity code read (A) | Medium-low for QBs (split chosen after the pooled look; needs a confirmatory run, e.g. 2021 or 2026 once played); high that it adds nothing elsewhere | QB branch of rushing yards in `nfl/extra.py`, after a confirmatory run; cache `ff_opportunity_<season>` weekly in `nfl/data.py` | S | new |
| A2-F3 | FTN first-read share adds nothing over target share; `read_thrown` codes contradict the dictionary | Own test and code check; nflreadr #325; hhavynn contract | Medium (clean test; one feature form) | None (don't add it to `nfl/extra.py`). Any later FTN feature that uses `read_thrown` should state which code it treats as the first read | none | tested, failed (new test; not in the round 1 or 2 lists) |

### Theme 7. 2026 coverage gaps: participation, routes, matchup data, paid sources (Q3, Q7)

**A2-F7. Participation: 2026 timing, route proxy, stabilization**
([participation dictionary](https://nflreadr.nflverse.com/articles/dictionary_participation.html),
[data schedule](https://nflreadr.nflverse.com/articles/nflverse_data_schedule.html),
[nflreadr NEWS](https://github.com/nflverse/nflreadr/blob/main/NEWS.md)).
- When 2026 arrives: participation from 2023 on is FTN's and is provided "after all post-season games are completed. It
  does not update during the season!" The 2025 file was announced live about Feb 10, 2026 (nflverse maintainer's post,
  seen via search; single source). Expect 2026 around February 2027. License CC-BY-SA 4.0, credit "FTN Data via
  nflverse". Pre-2023 data was NGS's (that source died during 2023).
- Fields: `offense_players` / `defense_players`, formation, personnel, defenders in box, number of pass rushers,
  `time_to_throw`, `was_pressure`, `route` (primary receiver's route), `defense_man_zone_type`,
  `defense_coverage_type`; `ngs_air_yards` is NA from 2024.
- Route participation proxy ([`A2_route_proxy.py`](../backtests/A2_route_proxy.py)): "dropback participation" vs PFR
  offensive snap share, 2022-2025, season-to-date correlation 0.98 WR, 0.96 TE, 0.95 RB (per game 0.95 / 0.93 / 0.90).
  For next-game target share, target share so far is the best single predictor (r 0.67 WR, 0.72 TE, 0.53 RB); adding
  dropback participation adds nothing for WRs (R^2 0.4478 -> 0.4479) or RBs and a sliver for TEs (0.517 -> 0.522).
  Targets per dropback-on-field (a TPRR proxy) was the weakest. Caveat: being on the field on a dropback is not running
  a route (TEs and RBs block), so this understates true route data a little.
- How fast each free volume metric stabilizes ([`A2_stabilization.py`](../backtests/A2_stabilization.py)): split-half
  (odd vs even of a player's first 8 games at 30%+ snaps, 2022-2025), Spearman-Brown to games needed for reliability
  0.7:

  | Metric | WR (459) | TE (274) | RB (207) |
  | --- | --- | --- | --- |
  | Snap share (PFR) | 1.4 g | 1.0 g | 1.5 g |
  | Dropback participation (~route participation, participation file) | 1.6 g | 0.7 g | 1.4 g |
  | Target share | 2.3 g | 1.9 g | 4.4 g |
  | First-read share (FTN "1") | 2.9 g | 2.7 g | 12.0 g |
  | Air-yards share | 3.9 g | 3.3 g | 25.2 g |
  | Targets per dropback on field (~TPRR) | 5.1 g | 7.7 g | 10.1 g |
  | Yards per target | 45 g | 119 g | 70 g |

  Among regulars, role (snaps, routes) is readable after 1-2 games and target share after 2-4; TPRR takes 5-10 games,
  and yards per target basically never stabilizes within a season (efficiency needs heavy shrinkage, which the engine
  does). Caveat: restricted to 30%+-snap regulars, which narrows the spread and lowers reliabilities; the ranking is the
  point. Outside sources agree on the order: target share is the stickiest usage stat year to year
  ([SumerSports](https://sumersports.com/the-zone/sticky-football-stats-predictive-nfl-metrics/), ~0.70 for WRs); an older
  [Football Perspective](https://www.footballperspective.com/yards-per-route-run-yards-per-target-and-targets-per-route-run/)
  study found TPRR the most stable route stat year to year (R^2 0.41 vs 0.08 for yards per target).
- Free 2026 substitutes found: pressure, PFR weekly (A2-F1, tested); team blitz, FTN (already live); team man/zone and
  NGS pressure, Next Gen Trends (A2-F4, manual only); routes run, sites like Fantasy Life's Utilization Report,
  StatRankings, Dynatyze, HeatRadar publish 2026 route counts, but each either charts its own or doesn't say where the
  numbers come from (C), and none offers a licensed bulk download found; first-read share, FTN `read_thrown` (A2-F3).

**A2-F4. Next Gen Stats files vs the NGS site, and the new free Next Gen Trends**
([NFL.com](https://www.nfl.com/news/go-beyond-the-box-score-with-nfl-next-gen-trends-powered-by-aws),
[SVG](https://www.sportsvideo.org/2026/11/12/aws-nfl-launch-next-gen-trends-opening-in-season-tracking-data-to-fans/),
[NFL terms](https://www.nfl.com/legal/terms/), [subscription terms](https://www.nfl.com/legal/subscriptions_terms)).
- nflverse NGS (`load_nextgen_stats`, 2016 on): updated nightly 3-5 AM ET in season (07:07 UTC). A player appears in a
  week only if he met NGS's volume minimum, which caused round 1's selection-leak trap. Round 1 tested separation, YAC
  over expected, RYOE, CPOE, time to throw and stacked boxes; all dropped. The system shows NGS in the analytics panel
  only.
- Next Gen Trends (launched about Nov 12, 2026): free team pages with blitz rate, pressure rate with and without a
  blitz, man vs zone and press rates, personnel, play selection, run schemes and a weekly table, updated after each
  week's games, with league percentile ranks; 28 dimensions per team, built on 75+ AWS models. SVG calls it the first
  time in-season NGS data has been free to all fans. It is the only free 2026 source found for team man/zone and NGS
  pressure rates.
- Catch: NFL.com terms limit use to personal, non-commercial purposes and bar "systematic retrieval ... to create or
  compile ... a collection, compilation, database" without written consent; the subscription terms (Sep 2026) also bar
  scraping and bypassing robot exclusions. So it is usable by hand (the owner reading a team page, or a screenshot sent
  to Claude), not as an automated feed. No history before 2026, so a feature built on it can't be backtested the house
  way; the participation file (2022-2025) is the backtest stand-in for the same quantities.
- NFL Pro (part of NFL+ Premium): 95+ NGS player and team stats plus All-22; price last seen as $14.99/month in an old
  article (not current, unverified); personal-use terms; no export confirmed.
- Big Data Bowl (Kaggle): free NGS player tracking for selected weeks of past seasons; research only.

**A2-F11. Paid and other player-data sources** (rows in the source matrix; vendor pages:
[PFF](https://www.pff.com/subscribe), [PFF API](https://developer.pff.com/), [FTN Data](https://www.ftndata.com/pricing),
[Fantasy Points](https://www.fantasypoints.com/data), [SIS](https://pro.sisdatahub.com/Home/FAQ),
[PFR terms](https://www.sports-reference.com/termsofuse.html), [PFR bot limit](https://www.sports-reference.com/bot-traffic.html)).
For this engine the paid data that could matter is in-season pressure and coverage (FTN API with participation, PFF Pro),
since round 1 showed pressure is worth +15 / +23 and the free PFR proxy recovers about a third of it. Routes and
first-read data look less valuable here (A2-F3, F7). Test before paying: the cheapest test is PFF Pro ($199.99) or FP
Data ($200) for one season's history, rebuilt into the house harness; the FTN API ($3,000) is the only one whose fields
match the backtest data exactly.

| # | Finding | Evidence | Confidence | Apply to the system | Effort | Status |
| --- | --- | --- | --- | --- | --- | --- |
| A2-F4 | Next Gen Trends (free since Nov 12, 2026) is the only free 2026 team man/zone and NGS pressure source; terms bar automated use | NFL's own pages plus SVG; NFL terms | High (what it shows, the terms); low (NFL Pro price, an old article) | For passing-yards picks, the news check can read the opponent's Next Gen Trends page (blitz, pressure, man/zone) as display-only context. It can't change the verdict: no pre-2026 history to backtest, and round 1 dropped every NGS feature it tested | S (manual) / L (automated: blocked by terms) | new (manual only); NGS files: have (panel only) |
| A2-F7 | 2026 participation arrives only after the postseason (about Feb 2027). Free route proxies add nothing over target share. Usage stabilizes before efficiency | nflverse schedule page; own checks (`A2_route_proxy.py`, `A2_stabilization.py`); SumerSports; Football Perspective | High (timing; the Feb 10, 2026 date rests on one search snippet of an X post); medium (checks: own, one proxy, regulars only) | Nothing live now. When the 2026 file lands, rerun round 1's pressure feature on 2022-2026 in `research/nfl_tests.py`. Keep PFR pressure (A2-F1) for in-season use. Don't add free route counts to `nfl/yards.py` | S (rerun when the file lands) | participation: research only (2022-2025 on disk); route proxy and stabilization: new checks, no change |
| A2-F11 | Paid: in-season pressure/coverage (FTN API, PFF Pro) is the paid data most likely to matter; routes and first-read less so | Vendor pages (PFF, FTN, SIS, the FP list price, PFR); round 1; A2-F1 | High on prices and terms where the vendor page was read; low on the Reception Perception price (not found), NFL Pro price (old article), PFF's weekly timing and the FP price conflict. The "what would matter" reading is inference, not a test on vendor data | Nothing until a test. If the owner wants to try one, CLAUDE.md's account/payment rule applies (explain service, cost, limits and catch before asking). Map IDs via `load_rosters_weekly` (pff and sportradar ids), then rerun the pressure feature in `research/nfl_tests.py` | M-L (purchase, ID mapping, harness rebuild) | new; none used |

### Theme 8. Point-in-time, freshness and data-quality traps in the free data

**A2-F6. Depth charts and weekly rosters** ([depth-charts dictionary](https://nflreadr.nflverse.com/articles/dictionary_depth_charts.html),
[nflreadr NEWS](https://github.com/nflverse/nflreadr/blob/main/NEWS.md)).
- Until 2024, NFL-sourced weekly depth charts. **From 2025 the source is ESPN** (nflreadr 1.5.0 NEWS: "the data source
  had to be changed from NFL Data Exchange to ESPN"; `update-depth-charts.R` calls `nflverse.espn::espn_depth_charts`),
  with a new structure (`dt` ISO timestamp, `pos_grp`, `pos_abb`, `pos_slot`, `pos_rank`, `espn_id`, `gsis_id`). Each
  daily pull is appended with a new timestamp, so 2025+ is genuinely point-in-time. Own check of the 2026 file: 326
  snapshots from Mar 22 to Nov 29, 2026, median gap 0.95 days, 2.8% of rows without a gsis_id.
- Owner-rule question: the 2025+ depth charts are ESPN data redistributed by nflverse. The README allows
  "sportsdataverse's open files on GitHub", and reading a GitHub release isn't touching espn.com, but the content is
  ESPN's. Needs the owner's call before use.
- Evidence it helps: hhavynn/fantasy #62 (C) tested "depth-chart change" features from the timestamped nflverse depth
  charts and rejected them; all the value was in the static pregame tier, 53% of it from backup QBs. Combined with FTN
  first-read it was no better than depth alone. Consistent with this system's finding that snap trend + vacated volume
  already carry role changes.
- Weekly rosters (`load_rosters_weekly`, 2002 on): per team-week status codes, IDs for many providers, daily at 7 AM
  UTC. Useful as an ID map; the INA status is post hoc, not a pre-game inactives feed.

**A2-F8. FTN charting: fields, timing, license** ([nflverse-ftn](https://github.com/nflverse/nflverse-ftn),
[FTN dictionary](https://nflreadr.nflverse.com/articles/dictionary_ftn_charting.html)).
- Fields: hash, QB location, backfield count, box count, no-huddle, motion, play action, screen, RPO, trick play, QB out
  of pocket, interception-worthy, throwaway, read thrown, catchable, contested, created reception, drop, QB sneak,
  blitzers, pass rushers, QB-fault sack, `date_pulled`.
- Timing: nflverse polls FTN every 6 hours Sep-Feb; nflreadr's original note said "within 48 hours after a game". Own
  check of the 2026 `date_pulled`: week 9 pulled Nov 12 00:01 UTC, week 10 Nov 18 18:01, week 11 Nov 26 00:01 (Tuesday
  night to Wednesday after the Sunday games); week 12's five Thanksgiving-weekend games already on Nov 29. hhavynn #62
  measured 40-71 hours after a week's last game in 2026. So FTN data is in by Wednesday: fine for Sunday, tight for
  Thursday games.
- `date_pulled` is overwritten on rebuilds: every week of the 2025 file shows the same 2026-09-22 20:52 UTC. Added
  2026-11-30: in the 2026 file, weeks 1-8 already carry re-pull dates (Oct 5 - Nov 4), so even within a season only the
  latest few weeks show when they first landed (values as of Nov 29 in `research/data_cache/A2_ftn_date_pulled_2026.csv`).
- License: CC-BY-SA 4.0, credit "FTN Data via nflverse"; share-alike applies to published derivatives (the owner's
  private use is unaffected; a published board built on it needs the credit and license).
- Paid FTN Data (CSV $599; API $3,000/yr private, $5,000/yr commercial, participation for skill positions, charting back
  to 2019) is the one route to 2026 routes/pressure/coverage from the same source as the backtest data.

**A2-F9. Weather** ([`A2_weather_fields.py`](../backtests/A2_weather_fields.py);
[Open-Meteo Previous Runs](https://open-meteo.com/en/docs/previous-runs-api),
[Historical Forecast](https://open-meteo.com/en/docs/historical-forecast-api), [Open-Meteo](https://open-meteo.com/)).
- NWS (api.weather.gov) is what the system uses live: forecast only, free, no key.
- The schedule's numeric `wind` coverage for outdoor/open games: 2014-2021 94-100%, **2022 51%**, 2023 79%, 2024-2025
  97-98%, **2026 38% (none after week 4)**. The play-by-play `weather` text parses for 95-100% of games 2022-2026.
  Agreement where both exist: exact 93-100% in 2014-2020 and 2023-2026, but only 11-13% in 2021-2022 (mean gap 2.6-3.2
  mph, r 0.67-0.75): two different measurements in those seasons. 15+ mph games in 2022: 13 numeric vs 20 with text
  filled in; 2026: 0 vs 8.
- `nfl_weather.json` says its backtests "use actual kickoff wind from nflverse"; if that was the numeric field, 2022
  was half-missing, which may explain part of the receiving factor's season drift (audit weakness 5). Refits should
  fill from the text.
- Open-Meteo (free for non-commercial use, no key, CC BY 4.0): Historical Forecast API (stitched past model runs, about
  2022 on) and Previous Runs API (the value predicted 1-7 days before the valid time, most models archived from January
  2024). The only free source found that answers "what did the forecast say on Friday", needed to test whether forecast
  wind (what the system acts on) is as predictive as observed wind (what it was fitted on). Not reachable from this
  container, so untested.

**A2-F10. nflverse inventory and freshness.** The dataset-by-dataset inventory (what, grain, history, in-season
update, point-in-time caveats, uses) is folded into the source matrix's nflverse rows. Sources: the nflverse schedule
page, nflreadr loaders/dictionaries/NEWS, the GitHub Action files (cached in `research/data_cache/A2_nflverse_docs/`),
[hhavynn's freshness audit](https://github.com/hhavynn/fantasy/blob/main/fantasy-intel/docs/research/savant_data_coverage.md)
(B) and own checks on `data/nfl/`. Update times are the jobs' schedules; an external cron dispatches several of them,
so actual arrival can lag. A local download time wouldn't catch a stalled upstream job, because `pickcheck/nfl/data.py`
re-downloads on its own schedule whether or not the upstream file changed.

| # | Finding | Evidence | Confidence | Apply to the system | Effort | Status |
| --- | --- | --- | --- | --- | --- | --- |
| A2-F6 | Depth charts are ESPN-sourced and timestamped from 2025; outside evidence says they add little beyond backup QBs | nflreadr NEWS; workflow code; own check; hhavynn #62 (C) | High (source change, timestamps); low (value: one C outside test, though it agrees with the system's results) | Nothing until the owner rules on ESPN-sourced data. If allowed: a display-only depth rank in the checks section of `nfl/props.py`, and test the backup-QB case only, using 2025-2026 timestamped snapshots against `extra._starter`. Weekly rosters: ID crosswalk and reserve-list status (A2-F0's follow-up) | S display / M test | not used |
| A2-F8 | FTN lands Tue-Wed after a week. `date_pulled` is overwritten, even within 2026 (weeks 1-8) | Dictionary; workflow file; own checks of `date_pulled`; hhavynn #62 | High | Already live (blitz, play action, no-huddle in `nfl/extra.py`). Cautions: for a Thursday game the previous week may not be in yet (40-71 hours after Monday night runs from Wednesday afternoon to Thursday night); never use `date_pulled` as a point-in-time stamp in backtests; CC-BY-SA credit on anything published | S | have (caveats new) |
| A2-F9 | Schedule wind is missing for 49% of outdoor 2022 games and for 2026 after week 4; the play-by-play text fills it; Open-Meteo archives past forecasts | Own check; Open-Meteo docs | High (coverage, disagreement); medium-low (the drift link is an inference, no refit run) | Refit `calibration/nfl_weather.json` with kickoff wind filled from the play-by-play text, then compare factors by season. `nfl/weather.py` unchanged live (NWS forecast). Open-Meteo needs api.open-meteo.com allowed on the `refactored-sniffle` environment (owner approval) and a non-commercial use check, then a forecast-vs-observed wind test for 2024-2026 | S (refit) / M (Open-Meteo incl. the environment change) | new (NWS live: have) |
| A2-F10 | nflverse inventory: timing, history and point-in-time traps; several jobs depend on an external cron | Workflow files, dictionaries, own checks | High | Phase 2 reference; a freshness line in the NFL report showing the latest week in each input file (injuries, snap counts, FTN, player stats) against the current week | S | inventory; the freshness line is new |

## Where the parts differ (summary)

The parts mostly cover different ground (A1 prices, A2 player data). Where they touch the same question:

| Topic | A1 says | A2 says | Reading |
| --- | --- | --- | --- |
| Questionable QB/RB/WR/TE play rate by last practice day | DNP 45.4% (n=339), Limited 67.5% (n=1,362), Full 74.7% (n=411); 2021-2025 | DNP 45%, Limited 67%, Full 76%; 2021-2026 (2026 to date); says A1 agrees | Different season ranges; only Full differs; not reconciled in either part |
| Questionable, pooled | 65.5% of skill players played (n=2,150; 61-70% by season): "one in three don't play" | Same 61-70% range by season, but QBs only 36% (starting QBs 45%); RB/WR/TE regulars 72-76% | Compatible; A2's position split shows the pooled figure hides a large QB difference |
| Doubtful in the live vacated features | Treat Doubtful as out in `extra.py` vacated volume; "check current handling" (A1-8) | The live rule already counts regulars listed Out or Doubtful (A2-F0) | A2 answers A1's check |
| When the Friday report reaches the system | By Saturday about 3 a.m. ET (nflverse schedule, A) | Daily 07:00 UTC dispatch by an external cron; the GitHub schedule was disabled after firing ~10 h late, so arrival can lag | Same schedule; A2 adds the lag risk |
| Game-status report deadline | Friday about 4 p.m. ET (C); Thursday teams file Wednesday | Friday by 4:00 PM ET, Saturday for Monday games (C) | Compatible; both secondary sources only |
| Acting on Friday vs at inactives | Waiting until inactives costs only line movement; vacated features switch on only once a player is ruled out | For teammates, acting Friday prices a 30-35% chance the volume frees up; a Friday-knowable vacated version (with reserve-list regulars) passes; a T-90 `--out` re-run captures the inactives gain | Complementary |
| How fast props reprice after news | Unmeasured; guides say a player's own props are pulled at once and teammates' lag (C/D) | Unmeasured; only grade-D claims that props reprice slower than spreads | Both: no measured study; needs timestamped prop prices |
| SportsDataIO | Odds: $99/mo per league, personal use, next-day (third-party listing, C); props history via sales | Injuries/depth charts: quote-based; NFL trial scope limited (vendor docs, A) | Different products; both shown in the matrix |
| Search budget | This run used 25 web searches; the first attempt's count not recorded | Nov 30 continuation used none; E1 reports the shared ~200 budget as used up | Not a conflict |

## Open questions

Each says why it's still open and what would settle it. Origin in brackets.

**Prices and real lines**
1. [A1] Does the engine beat the market at real lines in 2023-2025 (thousands of player-games), and in rushing and
   passing yards, where the 2026 samples have nothing? Needs the paid one-month pull; the free samples cover receiving
   markets in 2026 weeks 2-11 only.
2. [A1] With the live extras on (snap trend, vacated targets, weather), does the engine add value at real lines? Not
   tested: the extras run in `nfl/extra.py`, outside `yards.py`. (A2-F0's change to vacated targets would also need
   this test.)
3. [A1] EndzoneAPI's exact price per game and per market after its 2026-11-01 change, and how its 2023-2025 "close"
   was captured. Check with `estimate_only` on a free key before choosing it over The Odds API.
4. [A1] Whether The Odds API's free-tier book list for NFL props includes Pinnacle at all hours (the docs say Pinnacle
   "may incur a delay").
5. [A1] Why the over rate at closes was 44.6-45.5% in 2026 weeks 2-3 (lines set high early in the season?) vs
   47.7-50% across 2023-2025 (drburke, EndzoneAPI). One single-source number, not checked.
6. [A1] SportsGameOdds' free-tier book list (Pinnacle?) and historical depth; OpticOdds and OddsJam prices
   (quote-only).

**Injuries, news and timing**
7. [A1, A2-F12] How fast US books reprice a player's and his teammates' props after inactives or news: unmeasured, no
   measured study found. Needs Sunday 5-minute historical snapshots (timestamped prop prices; A1, E2).
8. [A2-F5, F12] A primary source for the injury-report deadlines (Friday 4:00 PM ET; Saturday for Monday games). Only
   secondary sources were found; the league's policy page didn't surface.
9. [A2-F5] Questionable starting QBs (45%, 134 cases) vary from 25% to 56% by season on 20-28 cases each. Whether it's
   stable enough to show as one number is open; pooling 2021-2026 is the best available.

**Player-data features**
10. [A2-F0] Joint and combined versions not run: whether the Friday + reserve-list vacated-targets version keeps its
    gain next to snap trend (drop-one), and whether adding Questionable-who-sat at T-90 on top beats either version
    alone. One more harness run settles both, before `f_vac` is changed.
11. [A2-F0] When `load_rosters_weekly` captures its weekly status. "Knowable by Friday" assumes it's before kickoff.
    Snapshotting the current-season file daily for two or three weeks and comparing against reserve moves would settle
    it.
12. [A2-F1] The sign: higher opponent pressure scales passing yards UP in both fits (and in round 1's participation
    version). The reading that it corrects the engine's own opponent adjustment is untested; a refit with the engine's
    opponent factor removed, or with pressure interacted with it, would settle it.
13. [A2-F1] Who charts PFR's pressures, and whether the definition changed during 2018-2026 (searched Nov 29, found
    nothing). Matters for the feature's stability across seasons.
14. [A2-F2] A confirmatory QB-only ff_opportunity test on data not used to choose the split: 2021 as a test season,
    or 2026 once complete.
15. [A2-F3] FTN's own meaning of the `read_thrown` codes; whether nflreadr #325 is resolved couldn't be checked (403
    "not enabled" on that repo). It matters little for F3: under the dictionary's reading, code "0" covers about 1% of
    targets, too few for a share feature, and the dominant code "1" failed.
16. [A2-F9] Forecast vs observed wind: is forecast wind (what the system acts on) as predictive as kickoff wind (what it
    was fit on)? Needs Open-Meteo's Previous Runs API, whose host isn't allowed here. Separately: does a refit with
    text-filled wind shrink the receiving factor's season drift? Not run (S).

**Access, licences and paid data**
17. [A2-F4] Licensed access to Next Gen Trends: whether NFL will offer an export or past seasons is unknown. Until it
    does, nothing built on it can be backtested.
18. [A2] Owner rulings needed (data rules): nflverse's 2025+ depth charts are ESPN content (F6); the practice-report
    archive is derived from automated captures of nfl.com (F5); the PFR snap counts the system already uses, and the
    PFR advanced stats F1 would add, come from an nflverse job that uses a scraping-proxy key (F10, F11).
19. [A2-F11] Does paid in-season pressure recover the participation-level gain (+10.8 / +18.3 drop-one)? Needs a
    purchase and an ID-mapped rebuild. Prices still unverified: PFF+ $99.99 vs $119.99; Fantasy Points $200 vs
    included for subscribers; NFL+ Premium; Reception Perception; the terms of MySportsFeeds' free tier.

## Time-sensitive

**Prices and markets (A1)**
- Polymarket US: the global event endpoint reportedly returned 404 after 2026-10-21; NFL props are on Polymarket US
  only (C, unverified).
- Prediction-market legality:
  - Kalshi: Nevada injunction. The 4th Circuit (Maryland, 2026-11-18) and 6th Circuit (Ohio, 2026-09-25) ruled
    against it. New York TRO denied 2026-11-23, hearing early January 2027
    ([Covers](https://www.covers.com/industry/kalshi-sports-event-contracts-continue-new-york-november-23-2026)). CFTC
    proposed rule 2026-10-09.
  - ProphetX: Connecticut cease-and-desist 2026-09-10; Ohio order October 2026.
  - Novig: excluded in AZ, MI, NV, UT.
- Pinnacle: settled-fixtures endpoints reportedly reached end of life 2026-11-01 (C). The API stays closed to the
  public.
- Vendor terms: EndzoneAPI's prop-history credit pricing changed for accounts created after 2026-11-01. PrizePicks
  terms updated 2026-10-19 (no automated access).
- Public repos: the azcal/mbm-nfl and snap-judgment snapshots could vanish. Copies are in `research/data_cache/A1_*`
  and `research/data_cache/snapjudgment_fd_quotes_2025/`.

**Player data, injuries and weather (A2)**
- 2026 participation file: expected around February 2027 (2025's went live about Feb 10, 2026). When it lands, rerun
  round 1's pressure feature on 2022-2026 and compare it with the PFR proxy (A2-F1, F7).
- Next Gen Trends: launched about Nov 12, 2026, so its contents, URLs and terms may change. Manual use only; recheck
  the terms before relying on it.
- Practice-report archive: captures since Sep 9, 2026 can't be backfilled; if the repo goes away the 2026 Wed/Thu/Fri
  history goes with it. Cached here: only the README and the week-of-Nov-25 `progression.json`
  (`research/data_cache/A2_practice_archive/`). Mirroring its `data/` folder weekly needs GitHub access to that repo,
  which this session doesn't have.
- FTN `date_pulled`: in the 2026 file, weeks 1-8 have already been overwritten by re-pulls. The values as of Nov 29
  (weeks 9-12 still look like first pulls) are saved in `research/data_cache/A2_ftn_date_pulled_2026.csv`; the next
  rebuild will overwrite the rest.
- nflverse source changes: depth charts switched to ESPN in 2025 and could switch again; the injury file lost
  `date_modified` in 2025; the rosters/injuries/depth-chart and PFR jobs run from an external cron with the GitHub
  schedule disabled. If it stops, files go stale without an error; the freshness line (A2-F10) would show it.
- 2026 schedule wind: the numeric wind is empty after week 4 (as of Nov 29). nflverse may backfill it, so recheck before
  any 2026 weather refit and fill from the play-by-play text either way (A2-F9).
- Vendor prices are as of Nov 29, 2026 (PFF, FTN Data, Fantasy Points, SIS). PFF had a Black Friday 2026 promo on PFF+,
  end date not found; PFF+ doesn't include the API, which needs PFF Pro. Recheck before any purchase.
- Injury-report rules: no 2026 change found (NFL-NFLPA joint statement, Aug 26, 2026; NFP IR notes, Oct 23, 2026).
  Recheck in the 2027 offseason.
- Sleeper API: free with no key today; its terms could change (weak source anyway).

## Search log and limits

- A1: resumed after a cut-off. The first attempt logged 41 sources and two scripts; the resumed run added about 30
  sources, five own-data tests and three public real-line datasets, and used 25 web searches (the first attempt's count
  was not recorded). Nothing was refused.
- A2: the Nov 29 attempt's search count wasn't recorded (cut off by a usage limit). The Nov 30 continuation made no web
  searches (E1 reports the shared ~200 budget as used up). Two GitHub API reads were refused (403 "not enabled for this
  session"): `nflverse/nflreadr` issue 325 and `russellkt/practice-report-archive`. Own runs that day:
  `A2_vacated_pit2.py`, `A2_injury_qb.py` (new) and the FTN `date_pulled` snapshot. Nothing in `pickcheck/`, `app/`
  or `logs/` was changed.
- This merge: no web searches, no new tests, no new claims; the part files are unchanged.

## How this track answers the audit questions

- **Q1 (historical prop lines with timestamps, for real-line backtests and CLV):** no free 2022-2025 prop history
  exists. Three free 2026/2025 samples (PropLine CC BY closes, azcal mid-week snapshots, snap-judgment FanDuel) were
  enough to show that the engine doesn't beat the no-vig market at real lines and that its leans had negative CLV
  (Theme 1). For 2023-2025: one month of The Odds API historical ($59; exact close timestamp, 10 books, 5 markets) or
  EndzoneAPI ($19; coarser close). 2022 is impossible at real lines (Theme 3; A1-1, A1-2, A1-5).
- **Q2 (best free or cheap current prop odds feed; sharpest books):** The Odds API free tier (500 credits a month, 1
  credit per pick across up to 10 books incl. Pinnacle, BetOnline, exchanges and DFS); the $30 plan removes the limit.
  No book is the sharp one on NFL props: use the median no-vig price across 3+ books; Pinnacle may move first but its
  closes aren't more accurate and it posts fewer players (Theme 2; A1-3, A1-4, A1-10).
- **Q3 (volume metrics beyond target share + snap trend; 2026 route source; stabilization):** first-read share adds
  nothing over target share (A2-F3); a dropback-participation route proxy correlates 0.95-0.98 with snap share and adds
  nothing for WRs and RBs, a sliver for TEs (A2-F7); TPRR (proxy) is the weakest. Stabilization: snaps and route
  participation 1-2 games, target share 2-4, TPRR 5-10, yards per target not within a season. 2026 routes arrive only
  with the participation file (about February 2027) or from paid sources; free route sites are unlicensed or unsourced
  (C). Related: the live vacated-targets rule has a reserve-list gap (A2-F0), and ff_opportunity helps QB rushing only
  (A2-F2).
- **Q7 (matchup effects that survive out of sample and are free for 2026):** pass rush: PFR weekly pressure is a free
  current-season proxy that passes for passing yards, at about a quarter to a third of the participation version's
  value, with a sign that needs a verifier (A2-F1). Man/zone and coverage: the only free 2026 source is Next Gen Trends
  (team level, manual only, no history, terms bar automation; A2-F4); otherwise paid (FTN Data API with participation,
  PFF Pro, Fantasy Points; A2-F11). This track ran no out-of-sample test of man/zone or slot/outside effects; the
  related sources logged in `A_sources.csv` (a PFF study finding QB man/zone splits mostly noise; SumerSports on WR vs
  man stability; Reception Perception) are background only.
- **Q11 (injury and news timing vs line moves; Friday report vs inactives):** props post Tuesday night to Wednesday;
  practice reports Wednesday to Friday; game status Friday about 4 PM ET; nflverse injuries once a day (07:00 UTC
  dispatch, so Friday's report arrives Saturday); inactives 90 minutes before kickoff, reachable only via club sites
  and news. Out and Doubtful are settled on Friday; about a third of Questionable skill players sit (starting QBs play
  45%), and those who play keep about 96% of their snaps (median). The cost of acting Friday is a void on the player's
  own prop and, for teammates, pricing a 30-35% chance the volume frees up; a T-90 `--out` re-run captures the
  inactives gain (A2-F0). How fast books reprice after news is unmeasured (Themes 4-5; A1-7, A1-8, A1-9, A2-F5,
  A2-F12).
