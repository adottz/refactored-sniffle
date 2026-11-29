# E2: Markets and betting strategy (Track E, part 2 of 2: STRATEGY)

Run date 2026-11-29 (NFL 2026 week 12). Scope: how much to trust the model against the market, timing, limits and
account longevity, CLV as the skill metric, staking, bankroll and variance, and the tools serious prop bettors use.
Sources graded A (primary data, reproducible code or peer review), B (credible analyst with a transparent method),
C (plausible, unverified), D (tout or opinion). Every number below is either from a cited source or from a script
saved in research/backtests/ (named where used). "Own inference" marks reasoning that is mine, not a source's.

Context that shapes everything here:
- The system has no prop odds feed, no historical prop lines and no bet log with closing prices (audit, section 6).
- A provisional plays card already exists (research/plays_card.py, research/bets_log.csv): 50/50 log-odds blend of model and
  no-vig market, EV(blend) >= +3% at the best named price, |model - fair| > 12 points = warning (no play), quarter Kelly
  capped 1u per play and 2u per game, same-team same-direction plays halved. This file evaluates those rules against the
  evidence and proposes replacements where the evidence says so.
- Owner rule (CLAUDE.md): pick replies must not talk EV, +EV, price or value. Anything below that touches prices belongs to
  the research plays card and the bet log, not to the pick-reply format, unless the owner changes that rule.

(Working draft; findings are added as the research proceeds.)

---

## Findings

### F1. Give the market most of the weight: the 50/50 blend in plays_card.py is too trusting (Q9)
**What.** When a public-data model and a liquid market disagree, the market is right far more often. Every out-of-sample
test I found that estimates the model's weight next to the closing price puts it near zero for game lines, and the one
open test on player props does too.

**Evidence.**
- Open, leakage-controlled study (RasmusCodes/sports-quant, Nov 2026, read raw from GitHub; grade A as reproducible code,
  not peer reviewed): in a forecast-encompassing regression (outcome on the log-odds of the close and the model), the NBA
  ensemble's weight next to the Kalshi close is -0.10 (SE 0.17) on 1,556 games; the NFL models' weights next to de-vigged
  sportsbook closing moneylines are not significant on 3,685 games (smallest p 0.27). On **NBA player-points props**
  (Kalshi, 16,041 held-out closing prices, 728 games) the player model's weight is **0.02 (SE 0.05)** once props on players
  who did not play are scored the way the market settles them. A walk-forward model+market combination "collapses onto the
  price" and bet only 122 of 1,265 eligible games.
  https://github.com/RasmusCodes/sports-quant (paper/paper.md)
- This repo's own backtests (README, "What the data found"): the best blend for NFL/NBA spreads and totals and for soccer
  1X2 puts close to zero weight on the team-data model; for soccer it is exactly 0% (23,659 matches). Grade A (own data).
- Practitioner view, same direction: The Logic of Sports Betting (Miller and Davidow) argues a number you think is off
  has usually been seen by many others ("picked over"), strongest in the most-bet markets; it also says props are the
  books' weak spot (too many markets to price, low limits). Read via summaries only (philoonbooks.wordpress.com,
  tradematesports.com); grade B for the book, C for the summaries.
- Competing view (grade C, vendor): Unabated's "market-based prop projections" suggest starting with only a 10-20% market
  weight next to one projection source. That advice is for blending third-party DFS projections (FantasyPros, numberFire),
  its own worked example still shows a 21.8% "edge" after blending, and Unabated itself says the numbers are "not meant to
  be a source of truth". I don't think it transfers to a betting decision.
  https://unabated.com/post/introducing-market-based-prop-projections
- Own data check (research/backtests/E2_disagreement.py, week-12 quotes, no outcomes): on 57 two-way yardage/reception
  props the production model sits a mean 7.8 points from the de-vigged market (SD 10.0 points; 23% of props more than 10
  points away, 17.5% more than 12). On 27 anytime-TD props it sits a mean 7.0 points from the exchange price (SD 10.3).
  If market and model errors are independent, the model's precision weight is w = s_mkt^2 / E[(model - fair)^2]. With a
  market error of 4-5 points (the gap between the sharpest and softest NFL prop closes in Chanchani's 12,624-prop sample
  implies a soft book's closing error of at least ~4.2 points: sqrt(0.2492 - 0.2474)), w comes out about 0.15-0.23; with a
  Pinnacle-grade market error of 2-3 points it is 0.04-0.08. Own inference, rough, labelled as such.

**Confidence.** High that the model deserves well under 50% weight; medium on the exact number (0.1-0.25 for NFL props).

**How it applies.** research/plays_card.py: set W_MODEL to 0.2 (provisional), not 0.5. Consequence, worked out: with
w = 0.2 and a fair price of 50%, a +3% EV at -110 needs a raw model chance of about 69%, which the 12-point warning rule
then blocks. So at the consensus price almost nothing qualifies; plays come only where the best available price is better
than the fair consensus (line shopping, stale lines). That is what sports-quant found ("mostly abstains"), and it is the
honest answer: on props, the model's job is mostly to veto bad prices and to confirm off-market ones, not to originate
edges at fair prices. Replace the fixed weight with a fitted one once 300+ logged props have a closing price
(encompassing regression: outcome ~ offset(logit fair_close) + logit(model) - logit(fair_close); see F4).

**Effort.** S (one constant), M for the fitted weight. **Status vs system.** Partly have (a 50/50 blend exists in the research
plays card; production verdict has no market input at all).

### F2. Sizing the correlated exposure: same-game prop outcomes after the engine's projection (staking caps)
**What.** How much two props in the same game move together once the engine's own projection is accounted for. This is
what a per-game or per-player cap should be based on.

**Evidence (own data, research/backtests/E2_correlation.py; grade A, reproducible).** Walk-forward engine predictions
2022-2025 joined to team and game; residual = normal score of the PIT; binary = over the engine's own median line.
Same sign in 2022-23 and 2024-25 for every pair:

| Pair (same game) | n pairs | residual corr | phi (over median) 2022-23 / 2024-25 |
| --- | --- | --- | --- |
| Same player: receptions x receiving yards | 5,344 | 0.80 | 0.59 / 0.59 |
| QB passing yards x his receiver's receiving yards | 4,916 | 0.37 | 0.26 / 0.25 |
| QB passing yards x his receiver's receptions | 4,916 | 0.30 | 0.21 / 0.20 |
| QB passing yards x opposing QB passing yards | 790 | 0.10 | 0.07 / 0.09 |
| QB passing yards x his RB's rushing yards | 2,133 | -0.09 | -0.07 / -0.05 |
| Two receivers on the same team (rec yds) | 5,815 | -0.01 | -0.01 / -0.02 |
| RB rushing yards x same-team receiver rec yds | 6,250 | -0.04 | 0.00 / -0.03 |
| RB rushing yards x opposing QB passing yards | 2,119 | -0.01 | -0.04 / -0.01 |

Joint (simultaneous) Kelly for two same-direction bets at -110 (same script): per-bet stake relative to single-bet Kelly is
0.90 at phi 0.1, 0.83 at phi 0.2, 0.77 at 0.3, 0.66 at 0.5, 0.59 at 0.7.

**Confidence.** High for the sign and rough size (two eras agree closely); medium for transfer to market lines (the market's
projection may already absorb some of the shared game-script signal, which would lower these numbers).

**How it applies.** research/plays_card.py rule 7 halves every same-team same-direction pair. The data say:
- same player, receptions and receiving yards (or any two yardage markets of one player): treat as ONE position (cap the
  pair at the single-play cap); halving is not enough;
- QB passing yards with his own receiver's yards or catches, same direction: scale each by about 0.8;
- two receivers on the same team, a receiver with his own RB, or props across the two teams: no cut needed;
- a QB over/under with his opponent's QB in the same direction: about 0.9 (small).
The audit's weakness 6 (props treated as independent) matters for parlays, not for straight-bet staking once these caps
are in. **Effort.** S. **Status.** New (the existing halving rule is a guess; this replaces it with measured numbers).
