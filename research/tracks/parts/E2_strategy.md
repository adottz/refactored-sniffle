# E2: Markets and betting strategy (Track E, part 2 of 2: STRATEGY)

Accessed 2026-11-29 (season 2026, week 12). Resumed from an earlier cut-off attempt. Its three backtests
(research/backtests/E2_disagreement.py, E2_correlation.py, E2_power_kelly.py, outputs next to them) were re-read and
kept. No searches had been recorded, so the web work starts here. New in this pass: research/backtests/E2_blend_threshold.py
(+ .json). Every number marked "own test" reproduces from those scripts.

Grades: A = primary data or reproducible code / peer review; B = credible analyst or bettor with a transparent method;
C = plausible but unverified; D = tout or opinion. Sources and grades are in E2_sources.csv.

Sections: 1 blending toward the market (Q9) | 2 timing and injury news (Q11) | 3 limits and account longevity |
4 CLV as the skill metric | 5 staking and correlated exposure | 6 bankroll and variance | 7 practitioner tools (Q12) |
8 proposed provisional rule | Open questions | Time-sensitive

---

## 1. How much to trust the model against the market (Q9)

### 1.1 Finding: against liquid markets, public-data models earn close to zero weight; the market must carry most of it
- **Evidence.**
  - sports-quant (Nov 2026 research note with code, grade A, single team): against Kalshi closing NBA moneylines the best
    ensemble's forecast-encompassing weight is -0.10 (SE 0.17). Against devigged NFL sportsbook closes (3,685 games) no
    model weight is significant. On NBA player-points props (Kalshi, 15,965 held-out props, scored as Kalshi settles them)
    the player model's weight is 0.022 (SE 0.047), and every prop trading rule lost money (-4% to -13%). Its one apparent
    props edge came from scoring DNP props as losses; Kalshi settles those at a pre-game fair price.
    (research/data_cache/E2_sports_quant/paper.md, sections 5-9.)
  - This repo's own backtests (README): the soccer blend puts 0% weight on the team model against closing prices; NFL
    spreads and totals at the closing number are coin flips, and the fitted game-line weight is "near zero for the model in
    every sport tested".
  - Buchdahl's Wisdom of the Crowd (football-data.co.uk, grade A/B): Pinnacle's margin-free prices predicted realised
    yield well enough to build a betting method on them. Betting Pinnacle's own prices returned about what the margin
    implied (-3.08% yield on 44,673 bets against an average disadvantage of 2.37%). The method's live record later faded
    (0.69% yield on 3,061 selections, 2022-24, per his own post).
  - Kaunitz, Zhong & Kreiner (arXiv 1710.02824, code public, grade A): consensus odds as the fair price were enough to profit
    against off-market books: 8.5% on 265 real-money bets over five months. They were limited within weeks.
- **Confidence:** high for game markets and liquid exchange props, medium for NFL yardage props at US books. Those are
  less liquid and carry more hold, so the market's error is probably bigger there. No study measures it for NFL props.
- **Status vs system:** game lines already blend toward the close (already have). Props have no blend in production. The
  research plays card (research/plays_card.py) uses a 50/50 log-odds blend (W_MODEL = 0.5).

### 1.2 Finding: what the 50/50 blend implicitly assumes, and what week 12 says about it (own test)
- In a simple error model (truth p, market m = p + e_m, model q = p + e_q, independent errors), the best estimate is
  p = m + w (q - m), with w = var(e_m) / var(q - m). A 50/50 blend assumes the model is **as accurate as the market**.
- Week 12 gives var(q - m): the model sat a median-free SD of **10.0 points** from the no-vig price on 57 two-way props
  (mean -2.9 points, i.e. leaning under; 23% of props more than 10 points apart). research/backtests/E2_disagreement.json.
  - If the market's own error SD on a prop is 3 / 4.5 / 7 points, the implied w is 0.09 / 0.20 / 0.49.
  - Only 12 of the 57 had a named book's two-way price, and none had two named books at the same line. The cross-book
    spread that would estimate the market's error couldn't be computed.
- **Break-even gaps (own test, E2_blend_threshold.json part 1).** At -114 both ways (the price most week-12 quotes
  carried), the model must sit **16 points** from fair if w = 0.2, **11 points** if w = 0.3, and **6.5 points** if
  w = 0.5. At -105 those fall to 6.1 / 4.1 / 2.4. At an exchange price of +100 less 2% commission they fall to
  2.5 / 1.7 / 1.0.
- **Week-12 card, re-scored (part 2).** The card rule (w = 0.5, EV >= 3%, |gap| <= 12) made 4 plays at -114. Their true
  EV is negative unless w >= 0.3 (-1.8% at w = 0.2, +0.2% at w = 0.3, +4.1% at w = 0.5). At -114, no rule with
  w <= 0.33 makes any play at all. At -105, w = 0.25 with EV >= 2% makes 6 plays, with true EV positive for w >= 0.15.
- **Implication:** with no evidence that NFL yardage props are 50% model-weight markets, the price paid matters more
  than the model. Most of the controllable edge is in getting -105 or exchange prices instead of -114.
- **Confidence:** medium (the arithmetic is exact; the w range is an assumption).
- **Effort:** S (constants in plays_card.py). **Status:** tested here (new).

### 1.3 Finding: the blend weight can be learned from line moves about 10x faster than from results
- **Method.** Log the model chance q, the bet-time fair price m and the closing fair price c for **every priced prop**,
  not only the bets, so there's no selection. If the close is unbiased given what the model knew, E[c - m | gap] =
  w * gap, so the slope of (c - m) on (q - m) estimates w with no outcomes needed.
- **Own test (part 3, simulated with week-12 gap spread and w = 0.2):**

  | Props logged | 100 | 200 | 500 | 1,000 |
  | --- | --- | --- | --- | --- |
  | CLV-slope SE (move noise 3-5 pts) | 0.04-0.05 | 0.03-0.04 | 0.02 | 0.01-0.02 |
  | Outcome-slope SE | 0.50 | 0.35 | 0.22 | 0.16 |

  Roughly 200 logged props, two or three NFL weeks of the slate the fast lane already prices, pin w to about ±0.035.
  Results would need several thousand.
- **External support.** sports-quant measured the same thing on Kalshi NBA game prices: the T-24h model-price gap
  predicted 0.17 of the log-odds gap closing by tip-off (SE 0.02). Buchdahl used price movement (not results) to show
  significance in as few as 65 bets (Pinnacle book review of *Monte Carlo or Bust*).
- **Caveats.**
  - The close must be a decent price: a multi-book consensus, an exchange mid, or a sharp book. One retail book's close
    carries its own shading.
  - The slope measures only what the market learns by the close. If the close itself is beatable (props are less
    efficient than sides), w is understated. Cross-check with outcomes once there are 1,000+.
- **Application:**
  - A new research/clv_log.py (or extend research/bets_log.csv) that records q, m (book, line, both prices, timestamp)
    for every priced prop and a closing snapshot 0-15 minutes before kickoff.
  - A weekly regression; set W_MODEL in plays_card.py from the fitted slope, with a floor of 0 and a cap of 0.5.
- **Effort:** M (needs a closing-price capture each Sunday). **Status:** new.

## 2. Timing: openers vs closers, and news (Q11)
(in progress)

## 3. Limits and account longevity
(in progress)

## 4. CLV as the main skill metric
(in progress)

## 5. Staking and correlated exposure
(in progress)

## 6. Bankroll and variance
(in progress)

## 7. What serious prop bettors use that this system could borrow (Q12)
(in progress)

## 8. Proposed provisional edge threshold and staking rule
(in progress)

## Open questions
(in progress)

## Time-sensitive
(in progress)
