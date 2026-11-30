# E1: Markets and betting strategy, part 1 of 2: PRICING MECHANICS

Run date 2026-11-29 (NFL 2026, week 12). This is a resumed run. An earlier attempt left two backtests
(research/backtests/E1_devig_nfl.py and E1_skew_lines.py, with .json output) and two caches
(research/data_cache/E1_github_ladders and E1_implied_pkg), but no write-up. I kept both, re-read them, and used them
below. This run added research/backtests/E1_ladder_atd.py and E1_pass_skew.py (each with .json output).

**Grades.** A = primary data, or reproducible with code or peer review. B = credible analyst or bettor with a transparent
method. C = plausible but unverified. D = tout or opinion.

**Labels.**
- "Own data" means a script in research/backtests/ reproduces the number.
- "Own inference" means my reasoning, not a source's.
- "Single-source" means only one independent source makes the claim.

**Owner rule (CLAUDE.md).** Pick replies carry no EV, +EV, price or value talk. Everything here is for the research plays
card (research/plays_card.py), a future bet log, and for reading the market as an *input*: where the line sits, how to
translate a line, and how to turn a price into a fair chance. None of it is for the reply text.

**Overlap with other parts.**
- A1 covers odds feeds and prices: The Odds API, EndzoneAPI, PropLine, Kalshi API, and the PrizePicks ToS.
- E2 covers strategy: blend weight, CLV, Kelly, and correlation caps.
- P3 built and tested the count markets (attempts, completions, carries).

I cite them where they answer a question and don't redo their work.

---

## What to implement (short list)

| # | Change | Where | Effort | Evidence |
| --- | --- | --- | --- | --- |
| 1 | A `pricing.py` helper: American/decimal conversions, two-way de-vig (power by default, multiplicative shown), one-way de-vig (divide by 1.08 or fit to the team board), and break-even for pick'em and Kalshi fees | new `pickcheck/pricing.py` (or research first) | S | F3, F7, F9 |
| 2 | Report the market's fair chance next to the model's when a price is given, using the formulas below, **without EV words in the reply** | `nfl/props.py` report (research card first) | S | F3, F11 |
| 3 | A second "record" scored at a **median-type stand-in line** (floor(running median) + 0.5), next to the current mean-type one | `research/` harness, then `calibration/` bands | S | F4 |
| 4 | Line translator: move a chance from one line to another with the engine's own local slope (points per yard) | app line calculator (`board.py`), plays card | S | F5 |
| 5 | Alt-line and Kalshi "X+" pricing from the engine's quantiles. Trust it for receiving yards and receptions; shade passing 300+ overs and high-usage RB 50+ unders; skip QB rushing tails | `nfl/props.py` (alt lines) | M | F6 |
| 6 | Anytime-TD whole-board target: the expected number of distinct scorers = -0.18 + 0.098 x implied team points | TD engine check, one-way de-vig | S | F7 |
| 7 | Bet log with time-stamped price, book, and the closing price. Nothing in this part can be validated without it | app db `plays` + `research/bets_log.csv` | S | all |

---

## F1. Who makes NFL prop lines, and who is sharp on them (Q2)

**What.** NFL props are not one market. A few sources originate numbers; most books copy or buy them; and limits are small
everywhere. In 2025-2026 the exchanges and prediction markets (Kalshi, Novig, ProphetX, Polymarket US) became the
venues with the most accurate prop prices, by the two vendor tests that rank books on props.

**Evidence.**
- *Originators vs copiers.* Establish The Run (Aug 2023, B) reported these points:
  - FanDuel originates its own prop numbers.
  - DraftKings, Caesars and BetMGM "outsource their origination from the same place."
  - Caesars moves aggressively on action and allows sharp accounts at least $500 even on openers.
  - Pinnacle, Betcris and Circa make the market on main lines. No single book is the market maker for props, because
    the board is too big to price.

  https://establishtherun.com/understanding-the-current-ecosystem-of-nfl-player-props/
- *Who supplies the outsourced numbers.* Earnings+More (c. 2022-23, B, trade newsletter) quotes a SportCast executive
  saying DraftKings ran its player props from Swish Analytics and its same-game parlays from SportCast (an OpenBet
  company), and that the feeds did not talk to each other.

  https://earningsandmore.substack.com/p/same-game-changer

  Unabated (C on this point) says Pinnacle "doesn't even make their own prop lines" and outsources them to Swish. The
  Illinois Gaming Board lists Swish Analytics and SportCast as licensed suppliers (A, for the licence only).

  https://unabated.com/post/the-biggest-mistake-youre-making-when-betting-nfl-player-props ;
  https://igb.illinois.gov/sports-wagering/sports-vendors.html

  There is newer, independent support for a shared supplier, from court filings as reported (B, trade press):
  - Swish sued OddsJam and OpticOdds in Dec 2024 for scraping its odds. The complaint named FanDuel and bet365 among
    the platforms carrying Swish's proprietary odds.
  - The defendants' 2026 cross-complaint (an OpticOdds update dated Aug 5, 2026) alleges that Swish supplies "a common
    pricing algorithm to multiple sportsbooks."

  These are unproven allegations, but both sides' filings agree that several large books price from Swish.
  https://www.covers.com/industry/swish-analytics-files-lawsuit-accusing-competitors-of-misappropriating-odds-information ;
  https://opticodds.com/blog/opticodds-litigation-update ;
  https://readwrite.com/swish-analytics-lawsuits-oddsjam-opticodds-rotowire/

  This conflicts with ETR's 2023 "FanDuel originates its own." FanDuel may originate some markets and buy others.

  Own inference: a shared supplier means several books can be wrong together. A "consensus of 8 books" may be two or
  three independent opinions. Exchanges, Pinnacle (if it isn't on the same feed) and FanDuel's own moves are the
  independent votes.
- *Sharpness rankings on props.*
  - Chanchani (2024, B; 12,624 paired NFL prop closes from the 2023 season, OddsJam data) found Pinnacle sharpest, but
    the gaps were small: de-vigged closing Brier was about 0.2474 for Pinnacle and 0.2492 for DraftKings.
    https://shaanchanchani.github.io/articles/sportsbook-props
  - Upside.tools (2026, C: vendor, method partly described, 250,000+ props) gives Novig and Kalshi weight 7 each in its
    prop fair-value blend, DraftKings, ProphetX and Pinnacle 1.4, and FanDuel 1. It calls bet365 the weakest tested book
    on NFL props. A second Upside page lists a different preset (Novig 3, Kalshi 2.5, FanDuel 3, Pinnacle 1), so the
    weights are not stable. https://upside.tools/learning-center/sharpest-sportsbooks ;
    https://upside.tools/research/fair-odds-consensus-book-weights
  - PropLine's live 30-day report (C, via A1) has Polymarket US and Kalshi clearly beating the market average overall.
    For NFL, Pinnacle is "in line." https://prop-line.com/sportsbook-accuracy
  - Pikkit's line-influence study (Dec 2024, B, via A1) ranks Pinnacle first in NFL secondary markets, mostly props.
- *Pros moving to the exchanges.* Rufus Peabody said on Bloomberg's Big Take (2026, B) that up to a quarter of his bets
  are now on prediction markets. https://www.iheart.com/podcast/1308-big-take-84969425/episode/pro-betters-flock-to-prediction-markets-321428050/
- *Depth caveat.* Polymarket prop books are thin; one count found about $293K resting across 231 Chiefs-Raiders props,
  most never traded, with TD markets 2-5 cents wide. Kalshi's NFL books are deeper. A week-12 side-by-side found most
  matched lines within 1-2 cents after fees (C, single site).
  https://predictionmarketspicks.com/nfl/props/nyj-mia

**Confidence.**
- Medium that exchanges, Pinnacle and FanDuel are the best references in 2026.
- Low on the exact ranking, because the vendor tests disagree with each other and none is reproducible.
- High that no single book is "the" prop market.

**How it applies.** Build the market's fair chance (research/plays_card.py, and any future feed) in this order:
1. The exchange mid (Kalshi, Novig, ProphetX) where both sides have a quote.
2. Otherwise Pinnacle de-vigged.
3. Otherwise the median of the other books' de-vigged prices, counting the DraftKings/BetMGM/Caesars cluster as one vote
   and leaving bet365 out.

Kalshi's public market-data endpoints need no login (A1), so they are the cheapest sharp reference for anytime TD and
"X+ yards." **Effort** S once a feed exists. **Status** new (the system has no market input).

## F2. When props open, how limits grow, and what line moves mean

**What.**
- Main props post Tuesday through Thursday for Sunday games. Deeper markets (alts, kickers, defense) come later.
- Limits start small and grow toward kickoff.
- Lines move toward the result: the close is better informed than the open.

**Evidence.**
- *Posting days.* Lineups.com and BetSmart (C) say Tuesday-Wednesday. Covers and Sharp Football Analysis (C) say
  Wednesday-Thursday, after the first injury reports. All four say alternates and niche markets come closer to kickoff.
  One dated example has FanDuel posting week-1 2025 props first, with DraftKings minutes later. Sources:
  https://www.lineups.com/nfl/odds/player-props/ ; https://www.betsmart.co/articles/nfl-player-prop-betting-guide ;
  https://www.covers.com/guides/prop-betting
- *Limits.*
  - Unabated (C, practitioner): Pinnacle and Bookmaker hang about $250 on NFL props before game day and "maybe $500 or
    above" on game day.
  - ETR (B, 2023): Caesars allows at least $500 on openers.
  - A review (C) puts Circa at $500 at open and $2,500 at peak.
  - Lineups.com (C): limits "low at first and rise as the week goes on."

  Every one of these figures is anecdotal.
- *Moves carry information.* The Sports Data HQ 2025 backtest (B; 4,353 player-games, median close across books,
  public code; README read raw from GitHub):
  - When the line rose from open to close, the over hit 53.8% of 442 (CI 49.2-58.4).
  - When it fell, the over hit 47.5% of 362 (CI 42.4-52.7).
  - No move: 49.7% of 2,065.

  The README does not say plainly whether "over" is graded at the open or the close.
  https://github.com/sports-data-hq/nfl-props-backtest
- *Second sample, 2026 weeks 1-5* (lfgsports.ai, C; 1,373 props in 79 games; seen via search summary only, the page
  itself not read):
  - When a prop line moved, the side it moved toward won 55% graded at the open, but 52% graded at the close (break-even
    at -110 is 52.4%).
  - Receiving yards went from 58% at the open to 53% at the close.
  - The typical opener was posted about 89 hours before kickoff.

  Same direction as SDHQ: moves are informative, and most of the information is in the price by kickoff.
  https://lfgsports.ai/player-prop-line-movement/
- *Drift toward the model.* RasmusCodes' open study (A; NBA points props on Kalshi, via E2) found prices 24 hours out
  drifted toward the model before the close (+1.06 points, CI +0.72 to +1.40). That gain was smaller than fees.
  https://github.com/RasmusCodes/sports-quant

**Confidence.** Medium on the posting window and the direction of moves. Low on any limit figure.

**How it applies.**
- The best windows for a model with information the market lacks are early in the week (soft lines, low limits) and
  right after confirmed news (Friday status, Sunday inactives about 90 minutes before kickoff). That matches the
  CLAUDE.md news step.
- Log the time and price of every bet, and fetch the closing price. Beating the close is the early skill measure (E2).
- **Effort** S for logging. **Status** new.

## F3. Removing the vig: formulas, and which method to use (Q2, all markets)

**Formulas** (two-way market; o1 and o2 are decimal odds; r = 1/o; s = r1 + r2; margin M = s - 1):

| Method | Fair chance of side 1 | Notes |
| --- | --- | --- |
| Multiplicative ("basic") | p1 = r1 / s | the default in most calculators |
| Additive | p1 = r1 - M/2 | identical to **Shin** when there are two outcomes (implied package docs) |
| Power | p1 = r1^k, with k solving r1^k + r2^k = 1 | gives the favourite more of the margin back |
| Odds ratio (Cheung 2015) | logit p1 = logit r1 - c, with c making p1 + p2 = 1 | in between |
| Margin proportional to odds (Buchdahl, "wpo") | p1 = (2 - M*o1) / (2*o1) | equals additive for two outcomes in practice |

For converting American odds: decimal = 1 + A/100 if A > 0, else 1 + 100/|A|.

**Evidence on which is best.**
- Clarke, Kovalchik and Ingram (2017, A, peer reviewed; tennis, horse racing and greyhounds): multiplicative did worst.
  Power was as good as or better than Shin.
  https://www.sciencepublishinggroup.com/article/10.11648/j.ajss.20170506.12
- Štrumbelj (2014, International Journal of Forecasting, A; football): Shin beat basic normalisation and regression
  models. Its advantage shrinks as markets get bigger and more liquid.
  https://www.researchgate.net/publication/264349990_On_determining_probability_forecasts_from_betting_odds
- Buchdahl (2019, B; 13,401 NBA games, Pinnacle and bet365 openers): the equal-margin method (no favourite-longshot
  bias) did best. The methods that assume a longshot bias "assume it to be stronger than it actually is" for the NBA.
  https://football-data.co.uk/blog/nba_pinnacle_efficiency.php
- Chanchani (2024, B; NFL props): power was slightly better than multiplicative. Significance was not tested.
- A 2026 arXiv paper (B, preprint) proposes an "odds-only" method (OO-EPC, also in the implied package). By its own
  per-book tables, Shin and power significantly beat it for bet365, and power beat it for William Hill. The best
  method depends on the bookmaker. https://arxiv.org/html/2604.17194v1
- RasmusCodes (A, via E2): power was the best calibrated on NFL moneylines.
- **Own data** (research/backtests/E1_devig_nfl.py; nflverse closing moneylines, 5,280 NFL games, 2006-2025; median
  overround 2.5%):
  - All five methods score within 1.5 x 10^-4 log loss of each other. Every difference has a bootstrap CI spanning zero
    (power vs multiplicative -1.51, CI -7.17 to +4.40).
  - Multiplicative understates big favourites:

    | Favourite bucket | Favourites won | Multiplicative said | Power said | Additive said |
    | --- | --- | --- | --- | --- |
    | 70-80% | 75.6% | 74.7% | 75.7% | 75.4% |
    | 80%+ | 86.0% | 84.8% | 86.3% | 85.7% |

  - The calibration slope is 1.034 (SE 0.040): at most a weak favourite-longshot bias.
- **Own data, prop-sized prices** (same script): at -115/-105 the methods differ by under 0.1 point; at -130/+100 by
  0.3 points (53.1 to 53.4); at -200/+160 by 1.0 point; at -300/+230 by 1.7 points.
- **Own data, does unequal juice carry information?** On closing NFL totals and spreads with unequal juice (5,216 totals
  and 5,162 spreads, 2006-2025), the de-vigged chance did not beat a flat 50% (Brier change -1.0, CI -3.9 to +1.9 for
  totals; -1.2, CI -6.0 to +3.4 for spreads). It was worse in 2006-15 and slightly better in 2016-25. The nflverse file
  doesn't name the book.

**Confidence.** High that the method barely matters at normal prop prices (-140 to +120). Medium that power is the best
default.

**How it applies.**
- Use power as the default and show multiplicative next to it. For anything priced -110 to -130, just use
  multiplicative.
- For receptions at 2.5 and anytime TDs (-200 and longer), the method moves the fair chance about 1-2 points. Use power.
- Which book, and how stale its line is, matters far more than the method (F1).
- **Effort** S. **Status** new; plays_card.py uses multiplicative only (per E2's description).

## F4. Mean vs median: books set yardage lines near the median, and the house record uses a mean-type line (Q5)

**What.**
- Yardage outcomes are right-skewed: a few long games pull the average up.
- Lines sit near the median, so "projection above the line" from a mean projection over-picks overs.
- The house harness scores every NFL prop at the player's *average* so far, which is a mean-type line. That flatters the
  engine, because most of its confident calls are unders that a book line wouldn't offer.

**Evidence.**
- Unabated (C, vendor): books set lines at the median. Mean-based (DFS) projections bet "too many overs." The fix is to
  simulate and use the simulated median.
- Sports Data HQ 2025 (B, public code): at the median closing line across books, receiving yards averaged 54.5 against a
  49.1 line, but the median outcome was 46.0 and only 49.9% went over. Overs were 49.4% for receptions, 49.6% for
  rushing yards and 52.2% for passing yards. Always-over and always-under both lost 2-10%.
- dkaps6/imtiredofthis (B: a preregistered study, public code, results file read raw from GitHub, Nov 4, 2026):
  - Book main lines from 2024-2026, with 9,401 fit rows (2024), 7,851 held-out rows (2025) and 1,480 prospective rows
    (2026).
  - The book line behaves as "a near unbiased median." The share above the line was 0.497-0.561 in every
    line-quartile of every market (an earlier version of the same project put the realized over rate at 0.476-0.508).

  https://github.com/dkaps6/imtiredofthis (docs/research/PRISM_ALT_LINE_ANCHOR_RESULTS_V1.md;
  cached in research/data_cache/E1_alt_ladder_code)
- Over-shading claims: guides say books shade popular players' lines up (C/D). No source measured it for NFL props.
  SDHQ's 2025 closes show no clear over/under lean, while betlab's code comment (B, single-source) says 2025 overs on
  receptions and receiving yards hit 44-46% when priced 49-50%. That is unresolved here; it belongs to Track F.
- **Own data, engine skew** (E1_skew_lines.py A1; walk-forward 2022-2025, players with 3+ games):

  | Market | Engine mean minus median (median of rows) | Share of results above the engine mean |
  | --- | --- | --- |
  | Receiving yards | +6.1 yards | 36% |
  | RB rushing yards | +6.5 yards | 35% |
  | Passing yards | +8.1 yards | 46% |

  A line set at the mean is therefore about a 64% under for receivers and backs.
- **Own data, this week's book lines vs the engine** (E1_skew_lines.py B1; 271 lines captured from public previews on
  Nov 27-29, one week, descriptive):

  | Market | Book line minus engine median | Book line minus engine mean | Lines closer to the median than the mean |
  | --- | --- | --- | --- |
  | Receiving yards | +0.5 | -5.3 | 58% |
  | Passing yards | -5.5 | -12.6 | 66% |
  | Rushing yards | +3.5 | -1.7 | 50% |

  At book lines the engine leans under on receptions (mean P(over) 0.42) and rushing yards (0.45).
- **Own data, what the stand-in line does to the record** (E1_skew_lines.py A5):

  | Market | Over rate at the mean-type stand-in | Over rate at a median-type stand-in (floor(running median) + 0.5) | Share of 60%+ calls that are unders (mean-type) | Same (median-type) |
  | --- | --- | --- | --- | --- |
  | Receiving yards | 37% | 43% | 98% | 84% |
  | RB rushing | 38% | 42% | 95% | 73% |

  The engine still beats a base rate fit on the other seasons at both kinds of line. Receiving yards Brier: 0.2251 vs
  0.2342 at the mean-type line, and 0.2267 vs 0.2445 at the median-type line. Its hit rate on 60%+ calls is similar:
  68-69% (recyd) and 69-70% (RB rush). (A trap was caught and fixed here: building the running median from the weekly
  stats file drops zero-stat games and biases it upward.)

**Confidence.** High on the direction (several sources agree, plus my own data). Medium on how far real lines sit from
the engine median, since that comes from one week of captures.

**How it applies.**
- (a) Keep the simulated median as the reference in reports. The app already flags "line on the median" as the
  coin-flip zone.
- (b) Add a median-type stand-in record to the calibration bands and label which one is shown. The mean-type record
  mostly measures how well the engine calls unders at an average.
- (c) When the owner sends an over that sits below the player's average but at or above his median, say plainly that
  the average overstates it. That is plain data, not price talk.
- **Effort** S. **Status** partly have: the median is already shown, but the record bands use the mean-type line.

## F5. The value of a yard: translating a chance between lines and books (Q5)

**What.** How many points of chance one yard (or one catch) is worth near the middle of the distribution. You need
this to compare a 49.5 at one book with a 52.5 at another, or a pick'em number with a book line.

**Evidence (own data, E1_skew_lines.py A3/A4; E1_ladder_atd.py C2).** Slope at the engine median, in points of chance per
unit:

| Market | Median | By size of the median |
| --- | --- | --- |
| Passing yards | 0.48 per yard | 0.55 (under 200), 0.43 (240-280) |
| Receiving yards | 1.84 per yard | 2.12 (median under 30), 1.26 (30-50), 1.03 (50-70), 0.86 (70+) |
| RB rushing yards | 1.58 per yard | 2.12 (under 40), 1.15 (40-60), 0.97 (60-80), 0.83 (80+) |
| Receptions, one whole catch at the median | 30 points at k = 1 | 20 (k = 2), 19 (3), 17 (4), 16 (5), 14 (6) |

A3's "10 points per catch" was an artifact of reading a discrete count off quantiles; C2 replaces it.

Check against actual outcomes (share of results within +-k of the engine median, engine vs actual):

| Market | Band | Engine said | Happened |
| --- | --- | --- | --- |
| Receiving yards | +-8 | 48.2% | 48.9% |
| RB rushing | +-8 | 41.7% | 42.8% |
| Passing yards | +-15 | 14.3% | 16.1% (the engine is too spread in the middle) |
| QB rushing | +-4 | 30.9% | 24.8% (the engine is too tight; its 95% band holds only 85%) |

**Confidence.** High for receiving yards, receptions and RB rushing. Medium for passing. Low for QB rushing.

**How it applies.**
- Worked example: a receiver with a 45-yard median, and book A at 49.5 vs book B at 52.5. The chance differs by about
  3 x 1.3 = 4 points.
- A receptions line at 4.5 vs 5.5 differs by about 17 points, which is why receptions juice and line shopping matter
  most.
- Put the slope into the app's line calculator (pickcheck/board.py) so it shows "each yard is worth about X points
  here." **Effort** S. **Status** new.

## F6. Alternate-line ladders and Kalshi "X+" markets: turning a ladder into a distribution, and whether the engine can price one

**What.**
- Alt rungs ("60+ yards") are one-sided and carry more margin than the main line.
- Kalshi and Polymarket list the same thing as Yes/No contracts at fixed thresholds, with near-zero margin.
- A ladder is a set of survival probabilities P(X >= x). Cleaned, it is the market's whole distribution.

**Method** (from two public GitHub implementations read raw: mopsha/betlab-portfolio `props_market.py` and
azcal/mbm-nfl `props_market.py`, B, cached in research/data_cache/E1_github_ladders):
1. **Two-way rungs.** De-vig each rung as in F3.
2. **One-way rungs.** Shrink each rung's implied chance by that book's margin on the player's main line,
   p = (1/o) / (1 + m), using 7% when there is no main line. Alternatively apply the main line's power exponent,
   p = (1/o)^k.
3. **Clean the ladder.**
   - Drop rungs at a book's price floor (the same price as the rung before, e.g. BetMGM's 100+ and 125+).
   - Drop rungs outside 4-96%.
   - Drop books with odd ladders (betlab drops BetOnline, whose ladders "run far fatter than every other book's").
   - Force P(X >= x) to be non-increasing in x (isotonic regression; own addition).
4. **Fit a shape.** betlab bends the engine's draws, X -> L x (X/L)^gamma. That keeps P(over the main line L) fixed. It
   fits gamma per book on the logit error across rungs, then takes the median across books. azcal anchors the centre
   to the market (it solves the volume so the model's P(over consensus line) = the market's) and keeps the model's
   shape. Both treat "the market sets the centre, the model supplies the shape" as the default. azcal gives the reason:
   its week-1 audit found the model's shape right but its centre compressed.
5. **Kalshi.** Fair chance = mid of the Yes bid and ask. The taker fee (0.07 x contracts x P x (1-P), C, several fee
   guides; check Kalshi's own schedule) changes the break-even, not the fair chance. At 50 cents it adds 1.75 cents per
   contract, so the break-even is 51.75%.

**Independent evidence on anchoring** (dkaps6/imtiredofthis, B, preregistered; see F4):
- For pricing alt thresholds, a model-free table of P(result > f x book line), split by line quartile, beat a table
  anchored on the project's own projection.
  - The Brier was better by 0.013-0.019 on receptions, receiving yards and rushing yards on held-out 2025.
  - The result reproduced on 2026.
  - Their projection was "compressed" (too little volume for stars). Ours is not: F6 table below.
- Shape varies a lot with volume. At 0.6 x the line in rushing yards, the threshold cleared 60.9% for the lowest
  quartile (line about 8.5) and 90.4% for the highest (line about 69). One "percent of the line" rule is therefore
  wrong for alt lines.
- In their pipeline, a normal approximation was off by up to 45 points in the tails (a 3.9% claimed chance that
  happened 48.7% of the time on high-volume rush + rec yards).
- Their model added only 0.001-0.004 Brier beyond market + volume, in receiving markets.

**Own data: can the engine price alt lines?** (E1_ladder_atd.py C1; walk-forward 2022-2025; its own P(X >= milestone)
scored against outcomes.) The comparator is a normal curve with the engine's own median and interquartile range.

| Milestone | n | Engine said | Happened | Brier, engine | Brier, normal |
| --- | --- | --- | --- | --- | --- |
| Rec yds 25+ | 16,218 | 34.6% | 35.3% | 0.1561 | 0.1593 |
| Rec yds 50+ | 11,543 | 22.6% | 23.4% | 0.1376 | 0.1395 |
| Rec yds 75+ | 7,582 | 15.6% | 15.9% | 0.1146 | 0.1163 |
| Rec yds 100+ | 4,510 | 11.2% | 10.9% | 0.0905 | 0.0918 |
| Receptions 3+ | 14,867 | 36.7% | 38.3% | 0.1639 | 0.1673 |
| Receptions 5+ | 10,477 | 23.0% | 23.3% | 0.1395 | 0.1420 |
| Receptions 7+ | 6,993 | 13.2% | 13.0% | 0.0981 | 0.1000 |
| RB rush 25+ | 4,219 | 50.9% | 52.5% | 0.1620 | 0.1665 |
| RB rush 50+ | 3,727 | 32.6% | 34.7% | 0.1703 | 0.1728 |
| RB rush 75+ | 3,094 | 20.7% | 21.1% | 0.1414 | 0.1431 |
| RB rush 100+ | 2,399 | 13.4% | 12.8% | 0.1042 | 0.1057 |
| Pass 200+ | 1,542 | 61.5% | 64.2% | 0.2138 | 0.2142 |
| Pass 250+ | 1,542 | 39.1% | 38.9% | 0.2241 | 0.2243 |
| **Pass 300+** | 1,539 | **21.7%** | **16.9%** | 0.1364 | **0.1355** |

- For receiving yards and receptions the engine's shape beats the symmetric rule of thumb at every milestone, in both
  season pairs, and it is calibrated within about 1.5 points.
- **RB rushing for high-usage backs** (engine median 50+): at 50+ it said 62.3% and 66.4% happened, so the engine is
  about 4 points too low on their alt overs. At 25+ it said 86.4% and 89.9% happened.
- **Passing 300+ is over-priced** in both season pairs: 21.6% said vs 18.9% happened in 2022-23, and 21.8% vs 15.0% in
  2024-25. For QBs with a median under 230 it said 15.0% and 10.0% happened. Pass 200+ is under-priced by 2.7 points.
  The engine's passing distribution is too right-skewed: its mean is 8 yards above its median, while real outcomes have
  the mean 2.6 yards *below* the median.
- Low-usage receivers at 100+: said 5.9%, happened 5.4%. That is slightly fat, in the direction betlab reported ("our
  own tails were too fat for low-usage players"), but small.

**Own data: a skew fix for passing, tested and not adopted** (E1_pass_skew.py). I rescaled the engine quantiles above
the median by s_up and below by s_dn, fit on one season pair and scored on the other:
- It chose s_up 0.84 / s_dn 1.00 (fit 2022-23) and 0.76 / 1.00 (fit 2024-25).
- The whole-distribution score (CRPS) improved in both directions: +86 and +32 per 10,000. A symmetric rescale got only
  +48 and +22.
- But the Brier at 300+ improved one way (+32.8) and got worse the other (-31.1), because 300-yard games were rarer in
  2024-25 (15.0% vs 18.9%). The Brier at the stand-in line also got slightly worse both ways (-2.1, -13.7).
- It fails the house rule. Caveat: the validation file was written Nov 27, before round 2's QB spread scaling
  (extra.qb_spread), so this was measured without it.

**Confidence.** High that the engine prices receiving-yards and receptions alt lines well. Medium on the passing-300+
and RB-50+ biases (consistent in both halves, but no market comparison). Low on what any book's alt margin is (no ladder
data here).

**How it applies.**
- Expose alt lines and Kalshi milestones in nfl/props.py from the same quantiles.
- In the report, flag passing alt overs at 275+ ("the engine runs about 5 points high at 300+") and RB alt unders for
  feature backs.
- Don't give QB rushing alt-line verdicts.
- When a market ladder is available, adopt "market centre, engine shape" (azcal) for display. Keep the engine's own
  centre for the verdict, since the owner wants the data's read.
- **Effort** M. **Status** new.

## F7. Anytime TD: the one-way margin, and a whole-board target for de-vigging it

**What.**
- Anytime TD is quoted mostly one-way (Yes only), so the two-way formulas don't apply.
- Two practical routes: (1) the exchange's Yes/No (two-way, near-zero margin); (2) treat each team's whole board as one
  market whose fair chances must add up to the expected number of distinct TD scorers.

**Evidence.**
- **Own data, the board target** (E1_ladder_atd.py D1; nflverse play-by-play 2016-2025 regular season, 5,198
  team-games; offensive rushing and receiving TDs):
  - Distinct scorers = 0.846 x offensive TDs.
  - E[distinct scorers] = -0.18 + 0.098 x implied team points. The same fit came out of 2016-20 and 2021-25 (slopes
    0.0982 and 0.0983), with out-of-sample mean error +-0.004. It beat a flat mean (RMSE 1.05 vs 1.12).
  - It's stable across eras: 2.02 (2016-19), 2.06 (2020-23), 2.05 (2024-25).
  - By implied total: about 1.35 distinct scorers at 15.6 implied points, 1.96 at 21.7, 2.22 at 24.6, 2.54 at 27.4, and
    2.77 at 30.6.
- **Margin estimates on one-way ATD prices:**
  - Sports Data HQ 2025 (B; 1,484 player-games of the season's leaders, median closing price across books): mean
    implied (with margin) 39.1% vs scored 36.1%, ratio 1.081.
  - By price: -149 to +100 implied 54.1% vs scored 43.7% (229 games); +101 to +200, 39.9% vs 38.8% (614); +201 to +400,
    26.7% vs 24.3% (436); longer than +400, 15.2% vs 24.1% (79, too few).
  - **Own data**, this week's captures, sportsbook vs exchange price for the same player (E1_ladder_atd.py D2; 22
    players, 91 book quotes; descriptive only, since times differ and exchange asks carry a spread): book implied /
    exchange implied has a median of 1.063 (IQR 1.04-1.17), and the book was higher in 84% of quotes.
  - Book best quote vs the TD engine (E1_skew_lines.py B2; 52 players): ratio 1.10-1.14, larger for longshots under 20%
    (n = 7).
  - Unverified vendor claims of 20-40% one-way "hidden vig" were not supported by any of the data above.

**Formulas.**
- Simple: p_fair = p_book / 1.08, where p_book = 1/decimal odds.
- Whole board, for a team with implied points T: target D = 0.098 x T - 0.18. Use multiplicative, p_i = r_i x D /
  sum(r), or power, p_i = r_i^k with k solving sum(r_i^k) = D. The board must include every listed player of that team
  (QB rushing TDs count; passing TDs don't). Board margin = sum(r)/D - 1.

**Confidence.**
- High on the board target (large sample, both directions, stable across eras).
- Medium on a typical ATD margin of about 6-10% of the chance (two independent data sets agree). It is likely larger on
  short prices.

**How it applies.**
- pickcheck/nfl/td.py could check that the engine's per-team chances add up to D(T). That's a free consistency check,
  since the engine already uses implied points.
- The plays card should convert book ATD prices with /1.08 (or power on a full board), or better, use the exchange mid.
- **Effort** S. **Status** new.

## F8. Same-game parlays and correlation pricing

**What.** SGPs are priced by a joint model, not by multiplying legs. They carry about three to four times the margin of
straight bets.

**Evidence.**
- Illinois 2025 (B, trade press reporting IGB monthly data): parlay revenue $889.9M at an 18.3% hold for the year; seven
  months were at 20% or higher. https://www.ingame.com/illinois-december-2025-sportsbook-revenue/
- Straight-bet hold on -110 markets is about 4.5%. This week's two-way yardage props carried a median overround of
  6.5-6.9% (own data, E1_skew_lines.py B3).
- DraftKings priced SGPs with a separate engine (SportCast) from its props (Swish), around 2022-23 (Earnings+More, B).
- E2's own data: the residual correlation between a QB's passing yards and his receiver's receiving yards is 0.37
  (phi 0.25 on over/under the median); receptions and receiving yards for the same player 0.80; across teams about 0.
  research/backtests/E2_correlation.py

**Formula** (own inference, standard). The fair joint chance of two overs with fair chances pA and pB and residual
correlation rho:

P(A and B) = BVN(Phi^-1(pA), Phi^-1(pB); rho)

Here BVN is the bivariate normal CDF (scipy.stats.multivariate_normal) and Phi^-1 is the inverse standard normal CDF.
Then compare that joint chance with the SGP's offered price.

Example: pA = pB = 0.5 and rho = 0.37 give a joint of 0.31, against 0.25 if independent. A fair SGP price would be
about +220, not +300.

**Confidence.** High that SGP margins are large. Medium on the copula approximation for yardage pairs (E2's numbers are
measured).

**How it applies.** If the owner sends an SGP, the system can show each leg's chance and the joint chance from E2's
correlations, and say whether the legs move together. No price talk. **Effort** S-M. **Status** new (the audit's
weakness 6).

## F9. Pick'em apps (PrizePicks, Underdog): break-evens and how to compare their lines

**What.** Pick'em entries pay a fixed multiplier M for n correct picks. The per-pick break-even is p* = M^(-1/n). Lines
are single numbers with no price, so the only fair way to judge one is the chance at that number: from the engine, or
from a de-vigged book.

**Evidence.**
- *Underdog.* Standard payouts went to 3.5x for 2 picks and 6.5x for 3 on Feb 20, 2026 (Underdog's own post, seen via
  search results; A for the fact). The other tiers are 12x (4), 20x (5) and 35x (6) (C, guides).
  https://www.monster.bet/education/underdog-updated-payouts-2026 ; https://x.com/Underdog/status/2024891791212720461

  Break-evens (own arithmetic): 2-pick 53.5%, 3-pick 53.6%, 4-pick 53.7%, 5-pick 54.9%, 6-pick 55.3%.
- *PrizePicks.* The standard Power payouts are 3x (2 picks), 6x (3), 10x (4), 20x (5) and 37.5x (6), though tables vary
  by source (C). That gives break-evens of 57.7% (2-pick) and 54.7% (6-pick). The 5- and 6-pick Flex break-even is about
  54.2% (C).

  PrizePicks moved US play to a peer-to-peer "Arena" format on Aug 22, 2025 (C, several sites). PrizePicks Support says
  Arena payouts are "the exact same." Other sources say payouts can now depend on the pool, so the multiplier on the
  entry screen is the only reliable number.

  Demons and Goblins change the multiplier per pick. The rule: a Demon must raise the payout by at least
  1 / (chance retained). https://www.stokastic.com/articles/dfs-strategy/what-are-demons-and-goblins-at-prizepicks
- Comparison method (C, several sites): de-vig the book consensus at the pick'em number and pick only when it clears the
  break-even. A pick'em number that lags a moved book line is the usual source of an edge.

**Confidence.** High on the arithmetic. Medium on the current multipliers (they change; read the slip).

**How it applies.**
- The system's 60% YES bar is above every pick'em break-even (53.5-57.7%). So a calibrated YES at the pick'em number
  clears it, but the engine's record at real lines is unproven (F4).
- For a slip screenshot, report each leg's chance at the app's number, and the product for a Power or Standard entry.
  That's plain data.
- **Effort** S. **Status** new.

## F10. Softest prop markets, and the missing markets (Q10)

**What.** No source measures prop-market accuracy by market type for the NFL.

**Evidence.**
- Peabody (B, interviews): "less liquid markets … tend to carry more bias," and props the books "don't post every
  week" are softer, because they have less to go on. He also says these markets "do overreact" to one big game.
  https://www.iheart.com/podcast/1119-the-volume-78406522/episode/straight-fire-super-bowl-prop-148378416/
- Holds (C): 8-14% on obscure markets such as longest reception and first TD, vs 6-7% on main yardage props.
- Own data: this week's main yardage props had a 6.5-6.9% median overround.
- P3 (research/backtests/P3_count_markets.py) built pass attempts, completions and carries from the engine:
  - At the stand-in line the engine beats a Poisson-at-the-average and a coin flip in every season. Attempts Brier is
    0.224 vs 0.253 naive; carries 0.238 vs 0.247.
  - Calibration drifts at the extremes: when the engine says 70%+ on attempts, it hits 78%.
  - Platt recalibration helps carries only.

- Kickers (C): pricing guides treat kicking points as a derivative of the team total. A public fantasy kicker project
  (tdub29/Kicker-Analysis, README read raw; fantasy, not betting) settled on "kicker points regressed on implied team
  total" as its reference, after richer models showed no established advantage. Own inference: kicker props are mostly
  team-total risk, so the game model's near-zero edge on totals (README) suggests little room for the engine.
  https://github.com/tdub29/Kicker-Analysis

**Confidence.** Low on "which market is softest." Without line data it is unknown.

**How it applies.** Log the market type in the bet log and compare beat-the-close by market after about 100 bets each.
Longest reception and longest rush can be priced from the engine (the maximum of the per-catch draws), but the tail is
the riskiest part of the engine (F6), so test them before exposing them. **Effort** M. **Status** count markets built
(P3); longest-X and kicking not built.

## F11. Putting it together: the fair-price recipe for a pick that comes with a price

Own synthesis of F1-F9. For research and the plays card only, never in the reply text:
1. Get every available quote at the same line. Where lines differ, move them to one line with the F5 slope.
2. De-vig two-way quotes (power). For one-way ATD, use the exchange mid, else p/1.08, else the board fit (F7).
3. Combine: exchange mid > Pinnacle > median of the rest (the DK/MGM/Caesars cluster counts once; bet365 is left out).
4. Show the model's chance next to the market's. E2 covers how much weight to give each; the evidence says the market
   gets most of it.
5. Log the price, book, time and the closing price, so the system can measure itself (E2).

---

## Open questions
1. **Which book is sharpest on NFL props in 2026?** Unknown with reproducible evidence. The vendor tests (Upside,
   PropLine) disagree, and Chanchani's reproducible study is from the 2023 season and has no exchanges. It needs about
   a season of time-stamped closes across books (an EndzoneAPI or PropLine pull; see A1).
2. **Alt-line margins.** How much more margin a book's alt ladder carries than its main line wasn't measured (no ladder
   data). It is testable with one week of The Odds API `_alternate` markets.
3. **Do the engine's passing-300+ and RB-50+ biases hold against market ladders?** Unknown (no ladder or Kalshi
   history). Recheck after round 2's QB spread is folded into a rebuilt validation file.
4. **The ATD margin by price.** The SDHQ table hints that short-priced favourites (-149 to +100) are the most overpriced
   (54% implied, 44% scored, n = 229), the reverse of the usual longshot bias. That is one season. Unconfirmed.
5. **Line moves.** Is the SDHQ "results follow the move" graded at the open or the close? Unclear in its README. If at
   the close, the close under-reacts and there is a momentum signal; if at the open, it simply confirms the close is
   sharper.
6. **Who supplies DraftKings, BetMGM and Caesars props in 2026?** Unconfirmed (2022-23 sources say Swish, and ETR says
   the three share one source).
7. **PrizePicks Arena payouts.** Fixed or pool-dependent? The sources conflict.

## Time-sensitive
- Underdog's 3.5x / 6.5x payouts: since Feb 20, 2026; could change.
- PrizePicks Arena (peer-to-peer) format: since Aug 2025; state availability is changing.
- Kalshi and Polymarket legality is moving state by state (A1 lists the Nov 2026 rulings: a NY injunction hearing in
  early Jan 2027, the 4th Circuit in Maryland on Nov 18, 2026, a CFTC proposed rule on Oct 9, 2026). The exchange
  reference in F1 depends on it.
- Kalshi's fee schedule (reported effective July 2026) and maker fees on NFL series.
- The vendor sharpness rankings are rolling 30-day or season windows; recheck before using them as weights.
- Football-data.co.uk says its Pinnacle prices after Jul 23, 2025 are "systematically out of date." Don't use them for
  any Pinnacle test after that date.

## Search log and limits
- This run made 42 WebSearch calls. A 43rd was refused because the shared budget for this workflow (about 200 calls)
  is used up, so I stopped searching.
- The earlier, cut-off attempt left no record of its searches. Its two backtests and caches are kept.
- Not done because of the cap:
  - a second read of the lfgsports.ai line-movement page (its numbers are from the search summary only);
  - a second source for Peabody's "a quarter of his bets" quote;
  - a 2026 source naming DraftKings', BetMGM's and Caesars' prop supplier.
- Deep reads (raw files or several focused searches on one source):
  - implied package vignette
  - Sports Data HQ README
  - betlab props_market.py
  - mbm-nfl props_market.py
  - dkaps6 alt-line results doc and script
  - Kicker-Analysis README
  - Chanchani page source (E2's cache)
  - Unabated "biggest mistake"
  - Establish The Run ecosystem article
  - Earnings+More
  - Buchdahl NBA efficiency study
  - Upside sharpness weights
  - Underdog payouts
  - PrizePicks payouts and Arena
  - Swish lawsuits
  - Peabody interviews
  - Clarke 2017 and Štrumbelj 2014 abstracts
  - Kalshi fee guides
- Backtests: E1_devig_nfl and E1_skew_lines (earlier attempt, re-read, kept); E1_ladder_atd and E1_pass_skew (this
  run). Every number in this file marked "own data" reproduces from those scripts with
  `python -I research/backtests/<name>.py`.
