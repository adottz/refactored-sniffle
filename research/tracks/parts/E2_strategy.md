# E2: Markets and betting strategy (Track E, part 2 of 2: STRATEGY)

Accessed 2026-11-29 (season 2026, week 12). Resumed from an earlier attempt that was cut off. Its three backtests
(research/backtests/E2_disagreement.py, E2_correlation.py, E2_power_kelly.py, with outputs next to them) were re-read
and kept. No searches had been recorded, so all the web work starts here.

New in this pass:
- research/backtests/E2_blend_threshold.py (+ .json): blend weight, break-even gaps, how fast the weight can be
  learned, Kelly fraction.
- research/backtests/E2_news_timing.py (+ .json, .log): the cost of acting on the Friday report vs at inactives.

Every number marked "own test" reproduces from those scripts (`python -I research/backtests/<name>.py` from the repo
root).

**Grades:**
- A = primary data, or reproducible with code or peer review.
- B = credible analyst or bettor with a transparent method.
- C = plausible but unverified.
- D = tout or opinion.

Sources and grades are in E2_sources.csv. "Single-source" means one external source and no own check.

**Owner-rule note.** CLAUDE.md tells verdict text to avoid EV, price and value talk. Sections 1, 5 and 8 are about the
research plays card (research/plays_card.py), which the mission asked to price. If any of this reaches the owner-facing
verdict, phrase it as "the model's chance vs the market's chance" and leave out EV words. This conflict is flagged for
the final report, not resolved here.

## Contents
1. Blending toward the market (Q9)
2. Timing and injury news (Q11)
3. Limits and account longevity
4. CLV as the main skill metric
5. Staking and correlated exposure
6. Bankroll and variance
7. What serious prop bettors use that this system could borrow (Q12)
8. Proposed provisional edge threshold and staking rule

Then: Open questions, Time-sensitive.

---

## 1. How much to trust the model against the market (Q9)

### 1.1 Against liquid markets, public-data models earn close to zero weight; against thin markets a strong model earns about half
**Evidence:**
- **sports-quant** (Nov 2026 research note with code; grade A; one team, so treat as single-source).
  - Against Kalshi closing NBA moneylines, the best ensemble's forecast-encompassing weight is -0.10 (SE 0.17).
  - Against devigged NFL sportsbook closes (3,685 games), no model's weight is significant.
  - On NBA points props (Kalshi; 15,965 held-out props, scored the way Kalshi settles them), the player model's weight is
    0.022 (SE 0.047), and every prop trading rule lost money (-4% to -13%).
  - Its one apparent props edge came from scoring props on players who sat out as losses. Kalshi settles those at a
    pre-game fair price.
  - Source: research/data_cache/E2_sports_quant/paper.md, sections 5-9.
- **This repo** (README):
  - The soccer blend puts 0% weight on the team model against closing prices.
  - NFL spreads and totals at the closing number are coin flips.
  - The fitted game-line model weight is "near zero ... in every sport tested."
- **Data Golf** ("How sharp are bookmakers?" Parts I and II; grade B). This is a specialist golf model in thinner
  markets (matchups).
  - Realised ROI sat slightly under halfway between blind betting and the model's expected ROI, which implies a
    model/market blend of about 45-55.
  - Part II (2021-22) found optimal weights near 50/50.
  - The model still needed about a 5% model-EV threshold to profit, with profits peaking at 8%. Blind betting returned
    -5.9%.
  - Pinnacle's expected ROI tracked its actual ROI about 1:1. DraftKings' relationship was only weakly positive.
- **Egidi, Pauli & Torelli** (Statistical Modelling 2018; grade A). In a Bayesian convex mix of model and
  bookmaker-implied scoring rates, the weight estimated from the data came out comparable for both sources (EPL).
- **Unabated** (market-based prop projections; grade B). Advises starting with a 10-20% weight on its market-derived
  projection when blending with one outside projection, and warns against treating either as truth. That is advice
  about combining projections, not a fitted weight.

**Reading:**
- The weight a model earns depends on how efficient the market is and how good the model is.
- It is about 0 for public-data models against liquid closes (game lines, exchange NBA props).
- It is about 0.5 for a top specialist model against retail books in thin markets.
- NFL yardage props at US retail books sit in between. This system's prop model has never been scored at a book line
  (the audit's biggest gap), so it has earned no more than the middle of that range.

**Confidence:** high for the two ends. Medium-low for where NFL props fall (no study measures it).

**Status vs system:**
- Game lines already blend toward the close (already have).
- Props: no blend in production. The research plays card uses W_MODEL = 0.5.

### 1.2 What a 50/50 blend assumes, and what week 12 says (own test)
**The error model:**
- Truth p. Market m = p + e_m. Model q = p + e_q, with independent errors.
- The best estimate is p = m + w (q - m), with w = var(e_m) / var(q - m).
- So a 50/50 blend assumes the model is **as accurate as the market**.

**Week 12 (E2_disagreement.json, 57 two-way yardage and receptions props):**
- The model sat an SD of **10.0 points** from the no-vig price.
- The mean gap was -2.9 points (the model leans under).
- 23% of props were more than 10 points apart.
- If the market's own error SD on a prop is 3, 4.5 or 7 points, the implied w is 0.09, 0.20 or 0.49.
- Only 12 of the 57 had a named book's two-way price, and no prop had two named books at the same line. So the
  cross-book spread, the usual estimate of the market's error, couldn't be computed.

**Break-even gaps (own test, E2_blend_threshold.json part 1).** How far the model must sit from a 50/50 fair price
before a bet has positive true EV:

| Price | Break-even win rate | w = 0.15 | w = 0.2 | w = 0.3 | w = 0.5 |
| --- | --- | --- | --- | --- | --- |
| -114 / -114 | 53.3% | 21.8 pts | 16.4 | 10.9 | 6.5 |
| -110 | 52.4% | 15.9 | 11.9 | 7.9 | 4.8 |
| -105 | 51.2% | 8.1 | 6.1 | 4.1 | 2.4 |
| +100 less 2% of winnings (ProphetX-style) | 50.5% | 3.4 | 2.5 | 1.7 | 1.0 |
| 50c + 0.07·P·(1-P) taker fee (Kalshi-style) | 51.75% | 11.7 | 8.7 | 5.8 | 3.5 |

**The week-12 card, re-scored (part 2):**
- The card rule (w = 0.5, blended EV >= 3%, |gap| <= 12) made 4 plays at -114.
- Their true EV is negative unless w >= 0.3: -1.8% at w = 0.2, +0.2% at w = 0.3, +4.1% at w = 0.5.
- At -114, no rule with w <= 0.33 makes any play at all.
- At -105, w = 0.25 with EV >= 2% makes 6 plays, and their true EV is positive for any w >= 0.15.

**Implication:** with no evidence that NFL props are 50%-model-weight markets, **the price paid matters more than the
model**. The controllable edge is mostly in getting -105 or exchange prices instead of -114.

**Confidence:** medium (the arithmetic is exact; the w range is an assumption).
**Effort:** S (constants in plays_card.py). **Status:** new (tested here).

### 1.3 The blend weight can be learned from line moves about 10x faster than from results (own test + 2 sources)
**Method:**
- Log three numbers for **every priced prop**, not just the bets, so there's no selection: the model chance q, the
  bet-time fair price m, and the closing fair price c.
- If the close is unbiased given what the model knew, then E[c - m | gap] = w · gap. So the slope of (c - m) on (q - m)
  estimates w with no outcomes needed.

**Own test (part 3; simulated with the week-12 gap spread and w = 0.2):**

| Props logged | 100 | 200 | 500 | 1,000 | 2,000 |
| --- | --- | --- | --- | --- | --- |
| SE from line moves (move noise 3-5 pts) | 0.039-0.054 | 0.028-0.040 | 0.017-0.024 | 0.012-0.018 | 0.009-0.012 |
| SE from results | 0.50 | 0.35 | 0.22 | 0.16 | 0.11 |

About 200 logged props pin w to about ±0.035. That's two or three NFL weeks of the slate the fast lane already prices.
Pinning it from results would take several thousand.

**External support:**
- sports-quant (A): on Kalshi NBA game prices, the T-24h model-vs-price gap predicted 0.17 of the log-odds gap closing
  by tip-off (SE 0.02).
- Buchdahl (B, Pinnacle book review of *Monte Carlo or Bust*): price movement showed significance in as few as 65 bets,
  where results needed "many thousands."
- Data Golf (B): Bet365 closes moved 5.3% of the way toward Data Golf's odds where they disagreed by 15%+ (2019-20), and
  more in 2021-22.

**Caveats:**
- The close must be a good price: a multi-book no-vig consensus, an exchange mid, or Pinnacle where it posts props.
  Chanchani's 12,624 NFL prop closes rank Pinnacle sharpest, ahead of ESPN BET, BetMGM and DraftKings, though the gaps
  are small.
- The slope only measures what the market learns by the close. If prop closes are themselves beatable, w is
  understated. Peabody calls Super Bowl props a rare case where the close can be worse than the open. Cross-check
  against results once there are 1,000+.

**Application:**
- A closing snapshot (0-15 min before kickoff) for every priced prop, added to research/bets_log.csv or a new
  research/clv_log.csv.
- A weekly regression. Set W_MODEL in plays_card.py to the fitted slope, bounded to [0, 0.5].

**Effort:** M (needs a closing-price capture each Sunday; The Odds API free tier is about 84 credits per Sunday snapshot
of six prop markets, per a developer's estimate; A1 owns the data-source question). **Status:** new.

### 1.4 Blend in log-odds, and keep the big-gap filter (medium)
- **Log-odds blending.** Log-odds averaging is the standard way to pool probability forecasts (Satopää et al., IJF 2014,
  grade A). Their work also shows that when the forecasters hold *different* information, the best pool is more extreme
  than the average. This model's information is mostly public, so plain shrinkage is the safer default.
  plays_card.py already blends in log-odds (keep).
- **The big-gap filter.** In week 12, 10 props had gaps over 12 points. At least 4 had an identified model blind spot:
  - Brissett: BAL volume anchored on the Lamar era.
  - Jefferson: the change to Cousins isn't modelled for receivers.
  - Richardson: no recent starts.
  - Evans: Questionable.
  
  A linear blend treats the biggest gaps as the biggest edges. When the model sometimes blunders, the true edge
  *falls* past some gap. So keep the |gap| > 12 no-play rule unless verified news explains the gap (plays_card.py WARN;
  already have). This is my inference; it can be tested once CLV logs exist: check whether the slope flattens for
  |gap| > 12.

## 2. Timing: openers vs closers, and news (Q11)

### 2.1 Prop prices get more accurate toward kickoff; early prices are softer but come with lower limits (medium)
**Evidence:**
- **sports-quant** (A; NBA game markets on Kalshi). Log loss improves steadily from listing to tip-off: 0.6028 at the
  open, 0.5815 at T-24h, 0.5760 at T-6h, 0.5727 at the close. Opening prices were too compressed toward 50%
  (calibration slope 1.25-1.28). Bets placed 24h out beat the close by +1.06 points (CI +0.72 to +1.40), less than the
  taker fee.
- **LFG Sports** (C; vendor analysis, single source). NFL 2026 weeks 1-5, 1,373 yardage props at seven books:
  - 70% of yardage props moved during the week (85% of passing lines), with a median shift of about 2 yards.
  - The side the line moved toward won 55% against the opener but only 52% against the close.
- **Peabody** (B; The Volume podcast, about 2023; VSiN). The close is normally the best predictor. Super Bowl props are a
  rare exception, and a number that drops sharply during the week was probably mispriced. He now says there's less
  value in openers than before: he lets the market develop and targets mispriced props, alt lines and game-script spots.
- **Against:** on NFL game lines in 2002-2011, the opener's MSE was slightly lower than the close's, but not
  significantly (Szalkowski & Nelson, arXiv 1211.4000; grade B).
- **Limits are lowest at the open:** Miller & Davidow say books put lower limits and higher hold on weaker markets.
  Industry guides say limits rise through the week (C).

**Confidence:** medium. The direction (close > open) has an A source on exchange game markets and a C source on NFL
props. The size for NFL props is unknown.

**Application:**
- Betting earlier only pays if the model's edge is information the market hasn't yet priced, and that's exactly what
  the CLV slope (1.3) measures.
- Until then, price twice:
  1. Saturday morning, after the final report is in nflverse.
  2. Sunday at inactives.
- Log both so the log can show which time beats the close.

**Effort:** S. **Status:** new.

### 2.2 When news reaches the system vs the market (high, own reading of primary files)
**Timeline:**
- Final game-status reports are due Friday by 4:00 p.m. ET for Sunday games (Splash Sports summary of NFL policy; C).
  Inactives are due 90 minutes before kickoff.
- nflverse refreshes injuries **once a day at 07:00 UTC** (nflverse workflow file, A). So the Friday report reaches the
  system on Saturday at about 2-3 a.m. ET.
- Sunday inactives never reach nflverse before kickoff (A1_injury_timing.py docstring).

**Consequence:**
- For news after Friday afternoon, the system is behind the market until Saturday morning.
- For game-day news it's behind entirely, unless the owner or Claude applies an override (`--out`, `--qb`).
- Repricing speed at books (claimed 5-15 minutes for stars, 30-90 for depth players; C, unsourced) is unverified.

**Status:** already have the override mechanism. The prop path for `--qb` was fixed this run (audit item 12).

### 2.3 Acting on the Friday report costs little on average for teammates' props; a probability-weighted Questionable rule recovers part of it (own test, new)
**Setup (E2_news_timing.json):**
- Production engine's walk-forward predictions 2022-2025, scored at the stand-in line, Brier gain x10^4 against no
  vacated-volume adjustment.
- Production strengths throughout: rec yds f_vac^0.43, receptions ^0.271, RB rush yds f_vac_car^0.28.
- Information sets compared:
  - **friday** (what the live code does): regulars listed Out or Doubtful.
  - **weighted:** friday plus each Questionable regular's share × P(sits). P(sits) comes from **earlier seasons only**,
    by last practice status: DNP about 0.47-0.58, Limited about 0.23-0.26, Full about 0.09-0.19.
  - **at_inactives:** friday plus the Questionable regulars who actually sat.

| Market (rows with a Questionable regular teammate) | n | friday | weighted | at inactives |
| --- | --- | --- | --- | --- |
| Receiving yards | 3,971 | +5.0 / +6.1 | **+11.7 / +10.1** | +14.0 / +7.8 |
| Receptions | 3,971 | +1.6 / +1.7 | **+3.5 / +2.9** | +4.2 / +3.8 |
| RB rushing yards | 461 | +0.3 / +16.8 | **+12.2 / +28.3** | +32.5 / +58.4 |

(Each cell is 2022-23 / 2024-25.)

**Results:**
- On all rows, weighted beats friday in both eras for all three markets: +1.65/+0.84 (rec yds), +0.45/+0.26
  (receptions), +1.16/+0.91 (RB rush yds). That passes the house both-direction rule, with 3,971 and 461 active cases.
- **The cost of acting Friday is small in probability terms.**
  - Across props with a Questionable regular teammate, the Friday price differs from the inactives-informed price by a
    mean 0.6 points (rec yds) and 1.0 point (RB rush yds).
  - When that teammate actually sat, the gap was 1.9 points (1,259 rec-yds cases) and 2.7 points (173 RB cases).
  - Weighting cuts those to 1.1 and 1.8.
  - These sizes come from the model's tested strengths. The market may move more than that on the same news (unknown).
- **For the player's own prop**, a DNP usually costs nothing: FanDuel voids props on an inactive player or one who
  never plays a snap, and DraftKings needs at least one play (both house rules, A).
- **The remaining risk is "active but limited."** Questionable skill players who played took about 8-11% fewer snaps
  than their own average (mean ratio 0.89-0.92; A2_injury_status.json). That's Track A's number.

**Limits of this test:**
- One-at-a-time only. The joint drop-one with f_snap is not done.
- The strengths were fitted with hindsight participation, the research definition.

**Application:**
- In pickcheck/nfl/extra.py, count Questionable regulars at share × P(sits | last practice status). Recompute the table
  each season from earlier seasons only. Run the joint test first.
- On the plays card, a play that hinges on a Questionable teammate waits for inactives. Others can go Saturday.

**Effort:** S. **Status:** new. A related idea was tested before and failed: the player's *own* Questionable tag and
practice status (round 2). This is the teammate side, which round 2 didn't test.

## 3. Limits and account longevity

### 3.1 Books limit the accounts that beat the close, and most limits are partial (high)
**Evidence:**
- **Massachusetts Gaming Commission**, meeting materials of 30 Sep 2025 (A):
  - Across all MA operators, "players who consistently beat the closing line are more likely to have a lower stake
    factor."
  - 0.64% of accounts were limited.
  - Very few limited players had VIP status.
  - SBC Americas (B): about 58% of limited accounts could still bet 1-24% of the default, and about 12.7% were cut
    below 1%.
  - In Dec 2025 the MGC voted 5-0 to advance a rule requiring operators to tell bettors they're limited and why. Its
    2026 effective date isn't confirmed from a primary source.
- **Kaunitz et al.** (A): a consensus-odds value strategy made 8.5% on 265 real-money bets over five months. Books
  "severely" limited the accounts within weeks of real betting.
- **Miller & Davidow** (B, book excerpt): books set higher hold and lower limits on weaker markets, and props are weak
  markets.
- **Circa** CEO Derek Stevens (Yahoo, B): won't offer props where Circa must be "so conservative" that it means a $100
  limit. Circa keeps a narrow prop menu.
- **Peabody** (C, secondhand quote): at US books the best longevity strategy is to look like a recreational bettor.

**Implication:**
- CLV is both the skill signal and the thing that gets an account limited. A system that produces real CLV will shrink
  its own limits at retail books.
- Exchanges and prediction markets (ProphetX, Novig, Kalshi) earn fees rather than taking the other side. Whether they
  restrict winners wasn't found in any source (unknown).
- InGame (B, Aug 2026): prediction markets now let originators such as Peabody and ETR's prop model scale. ETR: "Our
  business is now exclusively combo RFQs."

**Confidence:** high that CLV-beaters get limited. Unknown for exchange behaviour.

**Application:**
- Track stake limits per book in the bet log (a "max allowed" column) so CLV can be read against them.
- Route the sharpest plays to exchanges when they quote the prop.

**Effort:** S. **Status:** new.

## 4. CLV as the main skill metric

### 4.1 CLV shows skill in hundreds of bets; results take thousands (high; own test + Buchdahl)
**Own test (E2_power_kelly.json; -110, one-sided 5%, 80% power):**

| True edge | Bets needed to show it by ROI | By CLV, if the fair chance moves 4 / 6 / 10 pts SD to the close |
| --- | --- | --- |
| +2% | 14,017 | 91 / 203 / 564 |
| +3% | 6,221 | 41 / 91 / 251 |
| +5% | 2,231 | 15 / 33 / 91 |

- A bettor with a true +3% edge is still behind after 100 bets 38% of the time, after 300 bets 29%, after 1,000 bets
  16%, and after 3,000 bets 4%.
- Buchdahl (B) reaches the same order of magnitude: "as few as 65 bets" by price movement against "many thousands" by
  results, and he wouldn't interpret a results record before 1,000+ bets.
- Wisdom of the Crowd (A/B): realised yields tracked yields expected from Pinnacle's margin-free prices in the original
  sample. But his live 2022-24 run returned only 0.69% on 3,061 selections, below expectation. He suggested Pinnacle
  had become a bit less sharp. So "beat the fair close" predicts returns only as well as the close is fair.
- No peer-reviewed study links CLV to long-run ROI across bettors. Claims of "r > 0.95" on betting-education sites cite
  nothing (D; ignored).

**Application:**
- A whole NFL season of props at this system's volume (3-5 plays a week, about 50-90 a season) says nothing by ROI.
- A CLV report says something within the season.

**Status:** new (no CLV exists in the system).

### 4.2 How to compute prop CLV when the line and the juice both move (method; medium)
1. **Reference close.**
   - Best: the no-vig (power) consensus of the named books' closing two-way prices at the same line, or an exchange
     mid. Use Pinnacle where it posts the prop.
   - Pikkit (B) offers four benchmarks (best available, no-vig fair, custom books, same book) and calls no-vig the
     strictest.
   - Data Golf: a soft book's close tracks outcomes only weakly. So don't use the bet's own retail book as the close.
2. **Line moved.** Translate the closing fair chance to the bet's line through the engine's own distribution:
   fair_close(L_bet) = fair_close(L_close) + [P_model(over L_bet) - P_model(over L_close)].
   - E1's walk-forward slopes give the size: about 0.48 points per passing yard, 1.0-1.3 points per receiving yard at
     50-70 yard lines, about 1.15 per rushing yard for backs at 40-60, and about 10 points per reception across an
     integer (research/backtests/E1_skew_lines.json).
   - If the close has an alternate-line ladder at the bet's line, use that directly.
3. **Juice moved.** Devig the closing pair. CLV in probability = fair_close(L_bet) - fair_at_bet (the market moved
   toward the bet). CLV in return = d_bet × fair_close(L_bet) - 1 (the expected ROI if the close is right). Report both.
4. **Report.** Mean CLV with its SE, t, the share of bets with positive CLV, and the split by market and by time
   placed. Add the w slope from 1.3, computed on all priced props.

**Effort:** M. **Status:** new.

## 5. Staking and correlated exposure

### 5.1 Use a fraction of Kelly on the blended (shrunk) chance, not on the raw model (high)
**Evidence:**
- **Baker & McHale** (Decision Analysis 2013, A): plugging estimated probabilities into Kelly over-bets. A shrinkage
  factor improves out-of-sample growth.
- **Uhrin, Šourek, Hubáček & Železný** (arXiv 2107.08827, A): with uncertain probabilities, full Kelly and max-Sharpe
  were "infeasible in almost all practical scenarios." Tuned fractional Kelly was the most suitable.
- **Crane** (Sep 2026, B, not peer reviewed). Gives a fraction from a stop loss E hit with probability π:
  α = 2 ln(1-E) / (ln(1-E) + ln π).
  - **Own check:** E = 0.5, π = 0.10 gives α = 0.463 (his "46% Kelly" example). E = 0.5, π = 0.05 gives 0.376.
  - With a 2x overstated edge these halve to 0.23 and 0.19, inside his "15-23%" range.
  - Monte Carlo at -110 with a true +3% edge: P(ever falling to half the bankroll) is 0.504 at full Kelly (formula
    0.5), 0.119 at half (0.125), and 0.006 at quarter (0.008). (E2_blend_threshold.json part 4.)
- **Own test** (E2_power_kelly.json): with a true +2% edge,
  - full Kelly on an edge overstated 2x grows at about zero; at 3x it shrinks the bankroll;
  - quarter Kelly stays at 75%+ of the best growth up to a 3x overstatement, and only reaches zero at 4x.
- **Walsh & Joshi** (MLwA 2024, B): selecting models by calibration, not accuracy, decided whether Kelly betting made or
  lost money. Their ROI levels look implausibly high, so use the direction only.
- **sports-quant:** quarter Kelly with 2%-per-bet and 15%-per-day caps still drew down 66-88%, because the probability
  was biased. **Caps don't rescue a biased chance; shrinking toward the market does.**

**Stake sizes:** at -110, full Kelly is about 1.1% of bankroll per 1% of true edge (2.2% at +2%, 3.3% at +3%).

**Rule:** quarter Kelly on the blended chance, capped at 1% of bankroll per play.

**Status:** already have (the plays card uses quarter Kelly, cap 1u), but on a 50/50 blend. Change the blend (1.2).

### 5.2 Size correlated plays from measured correlations, not "same team" (own test + 1 independent source; high)
**Own test (E2_correlation.json).** Correlation of the engine's own residuals: normal-scored PIT, and phi of "over the
engine median." Regulars only, 2022-23 and 2024-25 separately, the same sign in both:

| Pair | n | Residual corr (z) | phi (over/over) | Joint-Kelly stake per bet vs single |
| --- | --- | --- | --- | --- |
| Same player: receptions × rec yds | 5,344 | 0.80 | 0.59 | about 0.62-0.66 (treat as one position) |
| QB pass yds × own receiver rec yds | 4,916 | 0.37 | 0.25 | about 0.80 |
| QB pass yds × own receiver receptions | 4,916 | 0.30 | 0.21 | about 0.83 |
| QB pass yds × opposing QB pass yds | 790 | 0.10 | 0.075 | about 0.93 |
| QB pass yds × own RB rush yds | 2,133 | -0.09 | -0.06 | 1 (a mild hedge) |
| Two receivers, same team (rec yds) | 5,815 | -0.01 | -0.01 | 1 |
| RB rush yds × own receiver rec yds | 6,250 | -0.04 | -0.02 | 1 |
| RB rush yds × opposing QB pass yds | 2,119 | -0.01 | -0.02 | 1 |

- **Independent check:** ETParlays (C), 4 seasons and about 22,000 player-weeks. QB over and WR1 over landed together
  1.35x as often as independence predicts (1.30-1.41), WR2 1.23x, and **two same-team receivers 0.997x**.
- So the "receivers on one team cannibalise each other" story isn't in the data, before or after the model.

**Application** (plays_card.py, which now halves any same-team, same-direction pair):
- Same player, two markets in one direction: bet only the stronger one.
- QB plus his own receiver in the same direction: ×0.8 each.
- Everything else: no haircut.
- Keep a per-game cap of 2% of bankroll, and add a per-slate cap of about 10%.
- Anytime TD pairs and same-game parlays were not tested.

**Effort:** S. **Status:** partially have; this refines it.

## 6. Bankroll and variance (own test; high)
**Own test** (E2_power_kelly.json, 20,000 simulated runs): flat 1% stakes, 300 bets at -110, true +3% edge:
- Mean result +9.0 units, but a 30% chance of being behind.
- 10th to 90th percentile: -11.7 to +30.3 units.
- Median worst drawdown 15 units; 90th percentile 26 units.
- A 25% chance of a drawdown of 20+ units.

**Rules that follow:**
- Re-size the unit from the current bankroll once a week (not daily, so one Sunday's correlated slate doesn't compound).
- Judge the system on CLV and calibration, not on a season's P&L.
- Pause on a CLV signal (mean CLV below 0 with t < -2 after 100+ bets), not on a drawdown alone. A 20-unit drawdown
  happens to a real +3% edge one time in four.

**Status:** new.

## 7. What serious prop bettors use that this system could borrow (Q12)

| Practice or tool | Who (grade) | This system | Borrow? |
| --- | --- | --- | --- |
| Model every prop, bet only where your number differs from the board | Peabody (B) | Has the model; prices a slate via research/plays_run.py | Already have |
| Simulate to the median and price alt lines from the distribution | Unabated props simulator (B); Unabated "biggest mistake" (B) | Full simulated distribution | Already have |
| No-vig consensus anchored on sharp books | Unabated line, OddsJam (C), Data Golf (B), Chanchani (B) | Power devig, median across quotes | Add sharp-book weighting (Pinnacle > others) when quotes exist (E1 owns devig) |
| Price shopping across many books and exchanges | Unabated "3 easy steps" (B); everyone | Best named price | Already have; add exchanges (ProphetX 2% of winnings, Novig 0 pre-game; C) |
| Bet tracker with CLV against a no-vig close | Pikkit (B) | research/bets_log.csv has closing columns, all empty | **Add the closing capture and CLV report (4.2)** |
| Market-implied projection (back out the mean from the book's median line) | Unabated (B) | None | Add: invert the fair chance at the line through the engine's shape to get a "market mean," and show model mean vs market mean in the analytics panel (data, no EV words) |
| Learn how much to trust the model from line moves | sports-quant (A), Data Golf (B), Buchdahl (B) | None | **Add (1.3)** |
| Hold back or delay bets to protect limits | Peabody (B) | n/a | Owner's call; track limits (3.1) |
| Pick'em apps | PropsEdge, Upside (C): per-leg break-even about 54-58% (about -119 per leg on PrizePicks) | Excluded from pricing | Keep excluded; at 54%+ per leg they need a bigger gap than -110 books |

## 8. Proposed provisional edge threshold and staking rule (use until the CLV log has 200+ priced props)

**Inputs:**
- Model chance q from production.
- Fair chance m: power-devigged two-way quotes at the same line, median across named books. An exchange mid is
  preferred where one exists. One-sided quotes give no fair chance.
- Best available price d across named books and exchanges.

**Rules:**
1. **Blend:** p = logistic(0.25·logit(q) + 0.75·logit(m)).
   - The weight 0.25 sits between the evidence for liquid markets (about 0) and a specialist model in thin markets
     (about 0.5; 1.1). This model has never been scored at a book line.
2. **Play** when d·p - 1 >= +2% at the best price, and |q - m| <= 12 points unless verified news explains the gap.
   - At a 50/50 fair price this means:

     | Price | Gap needed |
     | --- | --- |
     | -114 | 17 pts (beyond the cap, so no play) |
     | -110 | 13.7 pts (beyond the cap) |
     | -105 | 9.0 pts |
     | +100 less 2% | 6.1 pts |

   - These plays keep a positive true EV for any true w above about 0.14 at -105 and about 0.08 at +100-less-2%
     (E2_blend_threshold.json parts 1-2).
   - **In plain terms: at standard -110 / -114 juice, this model's disagreement alone isn't enough. Plays come from
     reduced-juice books and exchanges.**
3. **Owner's 60% YES:** separate from this rule. A 60% model chance against a 50/50 market blends to 52.5%, which is
   break-even at -110.
4. **Anytime TD:** no plays until there are two-way exchange prices. Week 12 had the model 5.0 points below exchange
   prices on average (SD 10.3, n = 27), and the sportsbooks' one-way prices 3.2 points above the exchanges'.
5. **Stake:** quarter Kelly on p, capped at 1% of bankroll per play.
   - Correlation multipliers from 5.2: same player in two markets, take one; QB plus own receiver, ×0.8 each.
   - At most 2% per game and about 10% per slate.
6. **Timing:** price Saturday morning and again at inactives. A play that depends on a Questionable teammate waits for
   inactives (2.3).
7. **Update:** after 200+ priced props with closes, replace 0.25 with the fitted CLV slope (bounded [0, 0.5]). After 100+
   bets, report mean CLV with its t. After 1,000+ props, check the blend against results.

**Confidence:** medium. Every step is either arithmetic on stated assumptions or a published practice. The one weak link
is the starting weight 0.25, and the rule is built to learn it quickly.
**Effort:** S for 1-6 (plays_card.py constants), M for 7 (the closing capture).

---

## Open questions
- **The market's own error on NFL props.**
  - Unknown: week 12 had no prop with two named books at the same line.
  - Needs: a closing capture across 3+ books, from the odds feed A1 is evaluating.
- **Do NFL prop closes beat openers, and by how much?**
  - One C-grade vendor sample (LFG) and A-grade evidence from exchange game markets point to yes.
  - No independent NFL-props study was found. The first weeks of the CLV log answer it for this slate.
- **Do exchanges (ProphetX, Novig, Kalshi) restrict winning accounts, and how deep are their NFL prop books?**
  - No source found (unknown).
  - Fees came only from affiliate reviews (C), apart from the Kalshi formula (sports-quant, A).
- **Does the weighted-Questionable rule (2.3) survive the joint drop-one with f_snap?** Not run. It's cheap to run in
  the nfl_joint2.py style.
- **How fast do US books reprice teammates' props after inactives?** Only unsourced claims (C): 5-15 minutes for stars,
  30-90 minutes for depth players. Logging the quotes at inactives would measure it.
- **What is the TD model's weight against two-way exchange TD prices?** Not testable without TD "no" prices.
- **CLV vs long-run ROI across bettors.**
  - No peer-reviewed cross-bettor study found.
  - The best evidence is single-strategy (Buchdahl, Kaunitz, sports-quant, Data Golf).
  - The MGC data show books act as if CLV predicts profit.

## Time-sensitive
- The Massachusetts limit-disclosure rule: advanced Dec 2025. A 2026 effective date (reported as June 1, 2026) wasn't
  confirmed from a primary source.
- Exchange fees change often:
  - ProphetX 2% of net winnings on straights.
  - Novig no pre-game fee.
  - Kalshi taker fee 0.07·P·(1-P) per contract.
  - All as of Nov 2026, per reviews.
- The Odds API free tier: 500 credits a month (about 84 per Sunday snapshot of six prop markets, a developer's
  estimate). Check before building on it.
- The nflverse injury refresh time (07:00 UTC daily) is from the 2026-09-16 workflow list. If nflverse changes it, the
  Saturday pricing time in 2.2 and 8 moves with it.
- The week-12 numbers (gap SD 10 points, the 57 props) are one slate. Re-run E2_disagreement.py and
  E2_blend_threshold.py on each new priced slate.
- Search budget: this part used 47 WebSearch calls. None was refused.
