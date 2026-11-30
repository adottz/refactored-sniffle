# Track E: Markets and betting strategy (pricing, blending, timing, CLV, staking)

Merged 2026-11-30 from two parts. Both part files are kept unchanged:
- [`parts/E1_pricing.md`](parts/E1_pricing.md) (part 1, pricing mechanics; run 2026-11-29, NFL 2026 week 12)
- [`parts/E2_strategy.md`](parts/E2_strategy.md) (part 2, strategy; accessed 2026-11-29, week 12)

**Sources.** [`E_sources.csv`](E_sources.csv) merges E1_sources.csv (48 rows) and E2_sources.csv (55 rows), deduplicated by
URL with the better grade kept: 97 rows (A 20, B 42, C 35). Six sources appeared in both parts (Unabated "biggest
mistake", Chanchani, the two Peabody interviews, PropsEdge, LFG Sports). For those, the other part's claims and grade are
appended to the row's key_claims, so nothing was dropped.

**What this merge adds.** No new claims and no new numbers. Notes marked "Editor:" only point out where the two parts
disagree. Where a cached primary file or the code settles a disagreement, the note names it (section C).

**Grades.**
- A = primary data, or reproducible with code or peer review.
- B = credible analyst or bettor with a transparent method.
- C = plausible but unverified.
- D = tout or opinion.

**Labels.**
- "Own data" (E1) and "own test" (E2) mean the same thing: a script in research/backtests/ reproduces the number with
  `python -I research/backtests/<name>.py` from the repo root.
  - E1 scripts: E1_devig_nfl, E1_skew_lines, E1_ladder_atd, E1_pass_skew.
  - E2 scripts: E2_disagreement, E2_correlation, E2_power_kelly, E2_blend_threshold, E2_news_timing.
  - Each has a .json output next to it.
- "Own inference" means the part author's reasoning, not a source's.
- "Single-source" means one external source and no own check.

**Owner rule (CLAUDE.md): no EV talk in verdict text.** Pick replies carry no EV, +EV, price or value talk. Everything in
this track is for:
- the research plays card (research/plays_card.py), which the mission asked to price;
- a future bet log;
- reading the market as an *input*: where the line sits, how to translate a line, and how to turn a price into a fair
  chance.

None of it is for the reply text. If any of it reaches the owner-facing verdict, phrase it as "the model's chance vs the
market's chance" and leave out EV words. E2 flagged this conflict for the final report without resolving it, and this
merge doesn't resolve it either (see C10). Sections that use EV, Kelly or "play" language (E-11, E-14, E-22, E-25)
describe the research card only.

**Overlap with other tracks.** These are cited where they answer a question, and their work isn't redone here.
- A1 covers odds feeds and prices: The Odds API, EndzoneAPI, PropLine, the Kalshi API and the PrizePicks ToS. It also
  covers the injury-timing script (A1_injury_timing.py) and the Nov 2026 exchange rulings.
- A2 supplies the "Questionable but active" snap number (A2_injury_status.json).
- P3 built and tested the count markets (attempts, completions, carries).
- Track F owns the over/under bias question.
- Track A's merged file ([`A_data_sources.md`](A_data_sources.md)) reports the engine scored at real sportsbook lines.
  That bears on E-5, E-10 and E-14, but neither E part had those results. They aren't restated here; read them there.

---

## Executive summary

1. **Everything below depends on a bet and price log that doesn't exist yet.** The log needs the time-stamped price, the
   book and the closing price, recorded for every priced prop and not only the bets. Without it:
   - no threshold can be validated against book prices;
   - no CLV can be measured;
   - the blend weight can't be learned.

   About 200 logged priced props with closes would pin the model's weight to about ±0.035 (E-12).
2. **There's no single "sharp" NFL prop book** (E-1).
   - The best 2026 references are the exchanges (Kalshi, Novig, ProphetX), Pinnacle and FanDuel (medium confidence).
   - The exact ranking is not reproducible (low confidence).
   - Several large books may price from one supplier (Swish), so a multi-book "consensus" may hold only two or three
     independent opinions.
3. **The de-vig method barely matters at normal prop prices** (E-2). In own data on 5,280 NFL closing moneylines, all
   five methods scored within 1.5 x 10^-4 log loss of each other. Use power as the default. Method matters by about 1-2
   points only on short prices (receptions at 2.5, anytime TD at -200 and longer). Which book is quoted, and how stale
   its line is, matters far more.
4. **Book yardage lines sit near the median, and the house record uses a mean-type stand-in line** (E-5).
   - The engine's mean is 6-8 yards above its median.
   - At the mean-type line, 98% of 60%+ receiving-yards calls are unders.
   - The engine still beats a base rate at a median-type line. Add that record next to the current one.
5. **The engine prices alt lines well for receiving yards and receptions** (E-7).
   - It runs about 5 points high on passing 300+ and about 4 points low on 50+ overs for high-usage backs.
   - Its QB rushing tails can't be trusted.
   - A passing skew fix was tested and not adopted: it failed the both-directions rule.
6. **Anytime TD** (E-8):
   - The one-way margin is about 6-10% of the chance (p/1.08).
   - A whole-board target holds across eras: E[distinct scorers] = -0.18 + 0.098 x implied team points.
7. **How much weight the model gets against the market** (E-10, E-11, E-14):
   - Public-data models earn about 0 weight against liquid closes. A specialist model in thin markets earns about 0.5.
     NFL props are unmeasured.
   - The plays card's 50/50 blend assumes the model is as accurate as the market. The proposed provisional weight is
     0.25.
   - At standard -110 / -114 juice, the model's disagreement alone isn't enough. Plays come from reduced-juice books and
     exchanges.
8. **CLV shows skill in hundreds of bets; results take thousands** (E-19). A season at this system's volume (about 50-90
   plays) says nothing by ROI.
9. **News timing** (E-17, E-18):
   - nflverse refreshes injuries once a day at 07:00 UTC, so the Friday report reaches the system Saturday at about
     2-3 a.m. ET.
   - Sunday inactives never reach nflverse before kickoff.
   - Counting Questionable teammates by share x P(sits | last practice status) beat the current Friday rule in both
     eras for all three markets tested. The joint drop-one test is still to run.
10. **Staking and correlation** (E-22, E-23):
    - Stake quarter Kelly on the *blended* chance, capped at 1% per play.
    - Measured residual correlations: same player receptions x receiving yards 0.80; QB x his own receiver 0.37; two
      receivers on the same team about 0.
    - So haircut only those two pairs: take one of the same-player pair, and x0.8 each for QB plus own receiver.
11. **Ten cross-part disagreements were found** (section C).
    - Five are factual slips, settled by the code, a cached primary file or E1's own later script:
      - the plays card's de-vig method (it's power);
      - which sports-quant market the +1.06-point drift came from (NBA game markets);
      - the reception slope (E1's corrected table);
      - the cross-team correlation (E2's measured table);
      - the Underdog multipliers (E1's dated change).
    - The other five are differences of emphasis or use, with the stronger evidence named. They cover timing, pick'em
      vs the blend, one-way ATD, consensus construction, and the owner rule.

---

## What to implement (combined list)

Ordered so that prerequisites come first. "Owner OK" marks items that would put market-derived numbers into
owner-facing text. Under the owner rule those need the owner's decision first; until then they stay on the research card.

| # | Change | Where | Effort | Evidence | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | **Price and close log** for every priced prop, not only bets. Fields: time placed, book, line, price, model chance q, bet-time fair m, closing fair c (0-15 min before kickoff), market type, max stake allowed, time-of-pricing tag (Saturday / inactives). | app db `plays` + `research/bets_log.csv` (closing columns exist, all empty) or a new `research/clv_log.csv` | S (log), M (Sunday closing capture) | E-12, E-15, E-19, E-20, E-21, E-9; E1 implement #7 | new |
| 2 | `pricing.py` helper: American/decimal conversion; two-way de-vig (power default, multiplicative shown); one-way de-vig (divide by 1.08, or fit to the team board); break-evens for pick'em and Kalshi fees | new `pickcheck/pricing.py` (or research first) | S | E-2, E-8, E-3 | new |
| 3 | Plays-card constants: blend in log-odds with model weight 0.25 (not 0.5); play only when blended EV >= +2% at the best price and \|q - m\| <= 12 points unless verified news explains the gap; anytime TD only with two-way exchange prices | `research/plays_card.py` | S | E-11, E-13, E-14 | new (card now uses W_MODEL 0.5, EV_MIN 0.03) |
| 4 | Staking: quarter Kelly on the blended chance, cap 1% per play; same player in two markets take one; QB + own receiver x0.8 each; no other haircut; at most 2% per game and about 10% per slate; re-size the unit weekly | `research/plays_card.py` | S | E-22, E-23, E-25 | partly have (quarter Kelly, cap 1u, halves any same-team same-direction pair) |
| 5 | Weekly CLV report (mean CLV with SE and t, share positive, split by market and time placed) and the w slope regression; set W_MODEL to the fitted slope bounded [0, 0.5] after 200+ priced props | research script on item 1's log | M | E-12, E-19, E-20 | new |
| 6 | A second record scored at a **median-type stand-in line** (floor(running median) + 0.5), next to the current mean-type one, and label which is shown | `research/` harness, then `calibration/` bands | S | E-5 | new (median shown; bands use mean-type) |
| 7 | Line translator: move a chance between lines with the engine's local slope ("each yard is worth about X points here") | app line calculator (`pickcheck/board.py`), plays card | S | E-6 | new |
| 8 | Alt-line and Kalshi "X+" pricing from the engine's quantiles. Trust it for receiving yards and receptions; flag passing alt overs at 275+ and RB alt unders for feature backs; no QB rushing alt verdicts | `nfl/props.py` | M | E-7 | new |
| 9 | Anytime-TD board check: per-team engine chances should sum to D(T) = 0.098 x T - 0.18 | `pickcheck/nfl/td.py` check | S | E-8 | new |
| 10 | Count Questionable teammates at share x P(sits \| last practice status), recomputed each season from earlier seasons only; **run the joint drop-one with f_snap first** | `pickcheck/nfl/extra.py` (Phase 3, not this track) | S | E-18 | new (tested one-at-a-time) |
| 11 | Price twice: Saturday morning (after the final report is in nflverse) and Sunday at inactives; a play that hinges on a Questionable teammate waits for inactives | plays card workflow | S | E-16, E-17, E-18 | new |
| 12 | Route the sharpest plays to exchanges when they quote the prop; track stake limits per book | bet log + card | S | E-21 | new |
| 13 | Show the market's fair chance next to the model's when a price is given, without EV words. **Owner OK.** | `nfl/props.py` report (research card first) | S | E-2, E-4 | new |
| 14 | "Market mean": invert the fair chance at the line through the engine's shape and show model mean vs market mean (data, no EV words). **Owner OK.** | analytics panel | not stated | E-26 | new |
| 15 | Same-game parlay: show each leg's chance and the joint chance from measured correlations (BVN), and whether the legs move together; no price talk | report | S-M | E-24 | new (audit weakness 6); plain data per E1, see C10 |
| 16 | Pick'em slip: each leg's chance at the app's number and the product for a Power or Standard entry | report | S | E-3 | new; plain data per E1, see C10 |
| 17 | Longest reception and longest rush from the per-catch draws: test before exposing (riskiest part of the engine) | `nfl/props.py` | M | E-9 | not built (count markets built in P3) |
| 18 | Bankroll rules: judge on CLV and calibration, not a season's P&L; pause on mean CLV < 0 with t < -2 after 100+ bets, not on a drawdown alone | card / report | S | E-25 | new |

---

## Findings by theme

Each finding gives its origin in the parts (E1 F#, E2 §#). Cross-references use the E-numbers below.

### Theme 1. Pricing and de-vig

#### E-1. Who makes NFL prop lines, and who is sharp on them (Q2) [E1 F1]

**What.**
- NFL props are not one market. A few sources originate numbers, most books copy or buy them, and limits are small
  everywhere.
- In 2025-2026 the exchanges and prediction markets (Kalshi, Novig, ProphetX, Polymarket US) became the venues with the
  most accurate prop prices, by the two vendor tests that rank books on props.

**Evidence.**
- *Originators vs copiers.* Establish The Run (Aug 2023, B):
  - FanDuel originates its own prop numbers.
  - DraftKings, Caesars and BetMGM "outsource their origination from the same place."
  - Caesars moves aggressively on action and allows sharp accounts at least $500 even on openers.
  - Pinnacle, Betcris and Circa make the market on main lines. No single book is the market maker for props, because
    the board is too big to price.

  https://establishtherun.com/understanding-the-current-ecosystem-of-nfl-player-props/
- *Who supplies the outsourced numbers.*
  - Earnings+More (c. 2022-23, B, trade newsletter) quotes a SportCast executive: DraftKings ran its player props from
    Swish Analytics and its same-game parlays from SportCast (an OpenBet company), and the feeds did not talk to each
    other. https://earningsandmore.substack.com/p/same-game-changer
  - Unabated (graded C on this point in E1; the same article is B in E2 for its median and simulation advice) says
    Pinnacle "doesn't even make their own prop lines" and outsources them to Swish.
    https://unabated.com/post/the-biggest-mistake-youre-making-when-betting-nfl-player-props
  - The Illinois Gaming Board lists Swish Analytics and SportCast as licensed suppliers (A, for the licence only).
    https://igb.illinois.gov/sports-wagering/sports-vendors.html
  - Newer, independent support for a shared supplier comes from court filings as reported (B, trade press). Swish sued
    OddsJam and OpticOdds in Dec 2024 for scraping its odds; the complaint named FanDuel and bet365 among the platforms
    carrying Swish's proprietary odds. The defendants' 2026 cross-complaint (OpticOdds update dated Aug 5, 2026) alleges
    Swish supplies "a common pricing algorithm to multiple sportsbooks." These are unproven allegations, but both sides'
    filings agree that several large books price from Swish.
    https://www.covers.com/industry/swish-analytics-files-lawsuit-accusing-competitors-of-misappropriating-odds-information ;
    https://opticodds.com/blog/opticodds-litigation-update ;
    https://readwrite.com/swish-analytics-lawsuits-oddsjam-opticodds-rotowire/
  - This conflicts with ETR's 2023 "FanDuel originates its own." FanDuel may originate some markets and buy others.
  - Own inference: a shared supplier means several books can be wrong together. A "consensus of 8 books" may be two or
    three independent opinions. Exchanges, Pinnacle (if it isn't on the same feed) and FanDuel's own moves are the
    independent votes.
- *Sharpness rankings on props.*
  - Chanchani (2024, B; 12,624 paired NFL prop closes from the 2023 season, OddsJam data): Pinnacle sharpest, ahead of
    ESPN BET, BetMGM and DraftKings, but the gaps are small. De-vigged closing Brier was about 0.2474 for Pinnacle and
    0.2492 for DraftKings. https://shaanchanchani.github.io/articles/sportsbook-props (page source cached in
    research/data_cache/E2_shaan_props/page.tsx)
  - Upside.tools (2026, C: vendor, method partly described, 250,000+ props) gives Novig and Kalshi weight 7 each in its
    prop fair-value blend; DraftKings, ProphetX and Pinnacle 1.4; FanDuel 1. It calls bet365 the weakest tested book on
    NFL props. A second Upside page lists a different preset (Novig 3, Kalshi 2.5, FanDuel 3, Pinnacle 1), so the
    weights are not stable. https://upside.tools/learning-center/sharpest-sportsbooks ;
    https://upside.tools/research/fair-odds-consensus-book-weights
  - PropLine's live 30-day report (C, via A1) has Polymarket US and Kalshi clearly beating the market average overall.
    For the NFL, Pinnacle is "in line." https://prop-line.com/sportsbook-accuracy
  - Pikkit's line-influence study (Dec 2024, B, via A1) ranks Pinnacle first in NFL secondary markets, mostly props.
    https://pikkit.com/blog/which-sportsbooks-are-sharp-best-apps-sports-betting-2024
- *Pros moving to the exchanges.* Rufus Peabody on Bloomberg's Big Take (2026, B; single source, not second-sourced):
  up to a quarter of his bets are now on prediction markets.
  https://www.iheart.com/podcast/1308-big-take-84969425/episode/pro-betters-flock-to-prediction-markets-321428050/
- *Depth caveat.*
  - Polymarket prop books are thin. One count found about $293K resting across 231 Chiefs-Raiders props, most never
    traded, with TD markets 2-5 cents wide.
  - Kalshi's NFL books are deeper. A week-12 side-by-side found most matched lines within 1-2 cents after fees (C,
    single site). https://predictionmarketspicks.com/nfl/props/nyj-mia

**Confidence.**
- Medium that exchanges, Pinnacle and FanDuel are the best references in 2026.
- Low on the exact ranking (the vendor tests disagree and none is reproducible).
- High that no single book is "the" prop market.

**Application.** Build the market's fair chance (research/plays_card.py, and any future feed) in this order:
1. The exchange mid (Kalshi, Novig, ProphetX) where both sides have a quote.
2. Otherwise Pinnacle, de-vigged.
3. Otherwise the median of the other books' de-vigged prices, counting the DraftKings / BetMGM / Caesars cluster as one
   vote and leaving bet365 out.

Kalshi's public market-data endpoints need no login (A1), so they are the cheapest sharp reference for anytime TD and
"X+ yards." (Editor: E2's card rule takes a plain median across named books; see C7.)

**Effort** S once a feed exists. **Status** new (the system has no market input).

#### E-2. Removing the vig: formulas, and which method to use (Q2, all markets) [E1 F3]

**Formulas.** Two-way market; o1 and o2 are decimal odds; r = 1/o; s = r1 + r2; margin M = s - 1.

| Method | Fair chance of side 1 | Notes |
| --- | --- | --- |
| Multiplicative ("basic") | p1 = r1 / s | the default in most calculators |
| Additive | p1 = r1 - M/2 | identical to **Shin** when there are two outcomes (implied package docs) |
| Power | p1 = r1^k, with k solving r1^k + r2^k = 1 | gives the favourite more of the margin back |
| Odds ratio (Cheung 2015) | logit p1 = logit r1 - c, with c making p1 + p2 = 1 | in between |
| Margin proportional to odds (Buchdahl, "wpo") | p1 = (2 - M*o1) / (2*o1) | equals additive for two outcomes in practice |

American to decimal: decimal = 1 + A/100 if A > 0, else 1 + 100/|A|. Reference implementation: the implied R package
(A), https://cran.r-project.org/package=implied (vignette cached in research/data_cache/E1_implied_pkg).

**Evidence on which is best.**
- Clarke, Kovalchik and Ingram (2017, A, peer reviewed; tennis, horse racing and greyhounds): multiplicative did worst,
  and power was as good as or better than Shin.
  https://www.sciencepublishinggroup.com/article/10.11648/j.ajss.20170506.12
- Štrumbelj (2014, International Journal of Forecasting, A; football): Shin beat basic normalisation and regression
  models. Its advantage shrinks as markets get bigger and more liquid.
  https://www.researchgate.net/publication/264349990_On_determining_probability_forecasts_from_betting_odds
- Buchdahl (2019, B; 13,401 NBA games, Pinnacle and bet365 openers): the equal-margin method (no favourite-longshot bias)
  did best. Methods that assume a longshot bias "assume it to be stronger than it actually is" for the NBA.
  https://football-data.co.uk/blog/nba_pinnacle_efficiency.php
- Chanchani (2024, B; NFL props): power slightly better than multiplicative. Significance was not tested.
- A 2026 arXiv paper (B, preprint) proposes an "odds-only" method (OO-EPC, also in the implied package). By its own
  per-book tables, Shin and power significantly beat it for bet365, and power beat it for William Hill. The best method
  depends on the bookmaker. https://arxiv.org/html/2604.17194v1
- RasmusCodes / sports-quant (A, via E2): power was the best calibrated on NFL moneylines, and the de-vig method was
  immaterial at low overround (E2_sources.csv). https://github.com/RasmusCodes/sports-quant
- **Own data** (E1_devig_nfl.py; nflverse closing moneylines, 5,280 NFL games 2006-2025, median overround 2.5%;
  https://github.com/nflverse/nflverse-data):
  - All five methods score within 1.5 x 10^-4 log loss of each other. Every difference has a bootstrap CI spanning zero
    (power vs multiplicative -1.51, CI -7.17 to +4.40).
  - Multiplicative understates big favourites:

    | Favourite bucket | Favourites won | Multiplicative said | Power said | Additive said |
    | --- | --- | --- | --- | --- |
    | 70-80% | 75.6% | 74.7% | 75.7% | 75.4% |
    | 80%+ | 86.0% | 84.8% | 86.3% | 85.7% |

  - The calibration slope is 1.034 (SE 0.040): at most a weak favourite-longshot bias.
- **Own data, prop-sized prices** (same script). The methods differ by:
  - under 0.1 point at -115/-105;
  - 0.3 points at -130/+100 (53.1 to 53.4);
  - 1.0 point at -200/+160;
  - 1.7 points at -300/+230.
- **Own data, does unequal juice carry information?** On closing NFL totals and spreads with unequal juice (5,216 totals
  and 5,162 spreads, 2006-2025), the de-vigged chance did not beat a flat 50%:
  - Brier change -1.0 (CI -3.9 to +1.9) for totals, and -1.2 (CI -6.0 to +3.4) for spreads.
  - It was worse in 2006-15 and slightly better in 2016-25.
  - The nflverse file doesn't name the book.

**Confidence.** High that the method barely matters at normal prop prices (-140 to +120). Medium that power is the best
default.

**Application.**
- Use power as the default and show multiplicative next to it. For anything priced -110 to -130, multiplicative is fine.
- For receptions at 2.5 and anytime TDs (-200 and longer), the method moves the fair chance by about 1-2 points; use
  power.
- Which book, and how stale its line is, matters far more than the method (E-1).

**Effort** S. **Status** new as a shared helper. (Editor: E1 wrote that "plays_card.py uses multiplicative only (per
E2's description)". The code uses power; see C1.)

#### E-3. Pick'em apps (PrizePicks, Underdog): break-evens and how to compare their lines [E1 F9; E2 §7 row]

**What.** Pick'em entries pay a fixed multiplier M for n correct picks, so the per-pick break-even is p* = M^(-1/n).
Lines are single numbers with no price. The only fair way to judge one is the chance at that number, from the engine or
from a de-vigged book.

**Evidence.**
- *Underdog.*
  - Standard payouts went to 3.5x for 2 picks and 6.5x for 3 on Feb 20, 2026 (Underdog's own post, seen via search
    results; A for the fact). https://www.monster.bet/education/underdog-updated-payouts-2026 ;
    https://x.com/Underdog/status/2024891791212720461
  - The other tiers are 12x (4 picks), 20x (5) and 35x (6) (C, guides). https://www.lines.com/guides/how-does-underdog-fantasy-work/1603
  - Break-evens (E1's arithmetic): 2-pick 53.5%, 3-pick 53.6%, 4-pick 53.7%, 5-pick 54.9%, 6-pick 55.3%.
- *PrizePicks.*
  - Standard Power payouts are 3x (2 picks), 6x (3), 10x (4), 20x (5) and 37.5x (6), though tables vary by source (C).
    That gives break-evens of 57.7% (2-pick) and 54.7% (6-pick). The 5- and 6-pick Flex break-even is about 54.2% (C).
    https://propellerpicks.com/tools/prizepicks-payout-calculator/
  - PrizePicks moved US play to a peer-to-peer "Arena" format on Aug 22, 2025 (C, several sites). PrizePicks Support
    says Arena payouts are "the exact same" (https://x.com/PrizeSupport/status/1940485651767742568). Other sources say
    payouts can now depend on the pool, so the multiplier on the entry screen is the only reliable number.
  - Demons and Goblins change the multiplier per pick. A Demon must raise the payout by at least 1 / (chance retained).
    https://www.stokastic.com/articles/dfs-strategy/what-are-demons-and-goblins-at-prizepicks
- *E2's summary* (PropsEdge, Upside; C): per-leg break-even about 54-58%, about -119 per leg on PrizePicks.
  https://www.propsedge.io/blog/pick-em-app-payouts-compared ; https://upside.tools/research/prizepicks-119-pricing-explained
  (Editor: E2's PropsEdge row lists older multipliers; see C9.)
- *Comparison method* (C, several sites): de-vig the book consensus at the pick'em number and pick only when it clears
  the break-even. A pick'em number that lags a moved book line is the usual source of an edge.

**Confidence.** High on the arithmetic. Medium on the current multipliers (they change; read the slip).

**Application.**
- E1: the system's 60% YES bar is above every pick'em break-even (53.5-57.7%), so a calibrated YES at the pick'em
  number clears it. But the engine's record at real lines is unproven (E-5).
- E2: keep pick'em excluded from the plays card's pricing. At 54%+ per leg, they need a bigger gap than -110 books.
- (Editor: these two read differently once the model is blended toward the market; see C5.)
- For a slip screenshot, report each leg's chance at the app's number, and the product for a Power or Standard entry.
  That's plain data.

**Effort** S. **Status** new.

#### E-4. Putting it together: the fair-price recipe for a pick that comes with a price [E1 F11]

E1's synthesis of E-1 to E-8, for research and the plays card only, never in the reply text:
1. Get every available quote at the same line. Where lines differ, move them to one line with the E-6 slope.
2. De-vig two-way quotes (power). For one-way ATD, use the exchange mid, else p/1.08, else the board fit (E-8).
3. Combine: exchange mid > Pinnacle > median of the rest (the DK / MGM / Caesars cluster counts once; bet365 is left
   out).
4. Show the model's chance next to the market's. E-10 to E-14 cover how much weight to give each; the evidence says the
   market gets most of it.
5. Log the price, book, time and the closing price, so the system can measure itself (E-19, E-20).

**Effort** S per step once a feed exists. **Status** new.

### Theme 2. Mean vs median

#### E-5. Books set yardage lines near the median, and the house record uses a mean-type line (Q5) [E1 F4]

**What.**
- Yardage outcomes are right-skewed: a few long games pull the average up.
- Lines sit near the median, so "projection above the line" from a mean projection over-picks overs.
- The house harness scores every NFL prop at the player's *average* so far, which is a mean-type line. That flatters the
  engine, because most of its confident calls are unders that a book line wouldn't offer.

**Evidence.**
- Unabated (B in E2, C in E1; vendor): books set lines at the median, and mean-based (DFS) projections bet "too many
  overs." The fix is to simulate and use the simulated median.
  https://unabated.com/post/the-biggest-mistake-youre-making-when-betting-nfl-player-props
- Sports Data HQ 2025 (B, public code; README read raw):
  - At the median closing line across books, receiving yards averaged 54.5 against a 49.1 line. But the median outcome
    was 46.0, and only 49.9% went over.
  - Overs were 49.4% for receptions, 49.6% for rushing yards and 52.2% for passing yards.
  - Always-over and always-under both lost 2-10%.

  https://github.com/sports-data-hq/nfl-props-backtest
- dkaps6/imtiredofthis (B: a preregistered study with public code; results file read raw from GitHub, Nov 4, 2026):
  - Book main lines from 2024-2026, with 9,401 fit rows (2024), 7,851 held-out rows (2025) and 1,480 prospective rows
    (2026).
  - The book line behaves as "a near unbiased median." The share above the line was 0.497-0.561 in every line-quartile of
    every market. An earlier version of the same project put the realized over rate at 0.476-0.508.

  https://github.com/dkaps6/imtiredofthis (docs/research/PRISM_ALT_LINE_ANCHOR_RESULTS_V1.md; cached in
  research/data_cache/E1_alt_ladder_code)
- Over-shading claims:
  - Guides say books shade popular players' lines up (C/D). No source measured it for NFL props.
  - SDHQ's 2025 closes show no clear over/under lean.
  - betlab's code comment (B, single-source) says 2025 overs on receptions and receiving yards hit 44-46% when priced
    49-50%.
  - Unresolved here; it belongs to Track F.
- **Own data, engine skew** (E1_skew_lines.py A1; walk-forward 2022-2025, players with 3+ games):

  | Market | Engine mean minus median (median of rows) | Share of results above the engine mean |
  | --- | --- | --- |
  | Receiving yards | +6.1 yards | 36% |
  | RB rushing yards | +6.5 yards | 35% |
  | Passing yards | +8.1 yards | 46% |

  A line set at the mean is therefore about a 64% under for receivers and backs.
- **Own data, this week's book lines vs the engine** (E1_skew_lines.py B1; 271 lines captured from public previews on
  Nov 27-29; one week, descriptive):

  | Market | Book line minus engine median | Book line minus engine mean | Lines closer to the median than the mean |
  | --- | --- | --- | --- |
  | Receiving yards | +0.5 | -5.3 | 58% |
  | Passing yards | -5.5 | -12.6 | 66% |
  | Rushing yards | +3.5 | -1.7 | 50% |

  At book lines the engine leans under on receptions (mean P(over) 0.42) and rushing yards (0.45). (E2's week-12 gap
  test agrees on direction: mean gap -2.9 points, E-11.)
- **Own data, what the stand-in line does to the record** (E1_skew_lines.py A5):

  | Market | Over rate at the mean-type stand-in | Over rate at a median-type stand-in (floor(running median) + 0.5) | Share of 60%+ calls that are unders (mean-type) | Same (median-type) |
  | --- | --- | --- | --- | --- |
  | Receiving yards | 37% | 43% | 98% | 84% |
  | RB rushing | 38% | 42% | 95% | 73% |

  - The engine still beats a base rate fit on the other seasons at both kinds of line. Receiving-yards Brier: 0.2251 vs
    0.2342 at the mean-type line, and 0.2267 vs 0.2445 at the median-type line.
  - Its hit rate on 60%+ calls is similar at both: 68-69% (receiving yards) and 69-70% (RB rushing).
  - A trap was caught and fixed: building the running median from the weekly stats file drops zero-stat games and biases
    it upward.

**Confidence.** High on the direction (several sources agree, plus own data). Medium on how far real lines sit from the
engine median, since that comes from one week of captures.

**Application.**
- (a) Keep the simulated median as the reference in reports. The app already flags "line on the median" as the
  coin-flip zone.
- (b) Add a median-type stand-in record to the calibration bands and label which one is shown. The mean-type record
  mostly measures how well the engine calls unders at an average.
- (c) When the owner sends an over that sits below the player's average but at or above his median, say plainly that the
  average overstates it. That's plain data, not price talk (owner rule: see C10).
- E2 §7 adds a related display: a "market mean" backed out of the book's median line (E-26).

**Effort** S. **Status** partly have: the median is already shown, but the record bands use the mean-type line.

#### E-6. The value of a yard: translating a chance between lines and books (Q5) [E1 F5; used in E2 §4.2]

**What.** How many points of chance one yard (or one catch) is worth near the middle of the distribution. It's needed to
compare a 49.5 at one book with a 52.5 at another, a pick'em number with a book line, or a bet line with a moved closing
line (E-20).

**Evidence.** Own data, E1_skew_lines.py A3/A4 and E1_ladder_atd.py C2. Slope at the engine median, in points of chance
per unit:

| Market | Median | By size of the median |
| --- | --- | --- |
| Passing yards | 0.48 per yard | 0.55 (under 200), 0.43 (240-280) |
| Receiving yards | 1.84 per yard | 2.12 (median under 30), 1.26 (30-50), 1.03 (50-70), 0.86 (70+) |
| RB rushing yards | 1.58 per yard | 2.12 (under 40), 1.15 (40-60), 0.97 (60-80), 0.83 (80+) |
| Receptions, one whole catch at the median | 30 points at k = 1 | 20 (k = 2), 19 (3), 17 (4), 16 (5), 14 (6) |

A3's "10 points per catch" was an artifact of reading a discrete count off quantiles; C2 replaces it. (Editor: E2 §4.2
still quotes the A3 figure; see C3.)

Check against actual outcomes (share of results within ±k of the engine median, engine vs actual):

| Market | Band | Engine said | Happened |
| --- | --- | --- | --- |
| Receiving yards | ±8 | 48.2% | 48.9% |
| RB rushing | ±8 | 41.7% | 42.8% |
| Passing yards | ±15 | 14.3% | 16.1% (the engine is too spread in the middle) |
| QB rushing | ±4 | 30.9% | 24.8% (the engine is too tight; its 95% band holds only 85%) |

**Confidence.** High for receiving yards, receptions and RB rushing. Medium for passing. Low for QB rushing.

**Application.**
- Worked example: a receiver with a 45-yard median, with book A at 49.5 and book B at 52.5. The chance differs by about
  3 x 1.3 = 4 points.
- A receptions line at 4.5 vs 5.5 differs by about 17 points, which is why receptions juice and line shopping matter
  most.
- Put the slope into the app's line calculator (pickcheck/board.py) so it shows "each yard is worth about X points
  here."
- The same slopes translate a closing fair chance to the bet's line for CLV (E-20).

**Effort** S. **Status** new.

### Theme 3. Alt lines, anytime TD and other markets

#### E-7. Alternate-line ladders and Kalshi "X+" markets: turning a ladder into a distribution, and whether the engine can price one [E1 F6]

**What.**
- Alt rungs ("60+ yards") are one-sided and carry more margin than the main line.
- Kalshi and Polymarket list the same thing as Yes/No contracts at fixed thresholds, with near-zero margin.
- A ladder is a set of survival probabilities P(X >= x). Cleaned, it is the market's whole distribution.

**Method.** Taken from two public GitHub implementations read raw (B, cached in research/data_cache/E1_github_ladders):
mopsha/betlab-portfolio `props_market.py` (https://github.com/mopsha/betlab-portfolio) and azcal/mbm-nfl
`props_market.py` (https://github.com/azcal/mbm-nfl).
1. **Two-way rungs.** De-vig each rung as in E-2.
2. **One-way rungs.** Shrink each rung's implied chance by that book's margin on the player's main line,
   p = (1/o) / (1 + m), using 7% when there is no main line. Alternatively apply the main line's power exponent,
   p = (1/o)^k.
3. **Clean the ladder.**
   - Drop rungs at a book's price floor (the same price as the rung before, e.g. BetMGM's 100+ and 125+).
   - Drop rungs outside 4-96%.
   - Drop books with odd ladders. betlab drops BetOnline, whose ladders "run far fatter than every other book's."
   - Force P(X >= x) to be non-increasing in x with isotonic regression (E1's own addition).
4. **Fit a shape.**
   - betlab bends the engine's draws, X -> L x (X/L)^gamma, which keeps P(over the main line L) fixed. It fits gamma
     per book on the logit error across rungs, then takes the median across books.
   - azcal anchors the centre to the market: it solves the volume so the model's P(over consensus line) equals the
     market's, and keeps the model's shape.
   - Both treat "the market sets the centre, the model supplies the shape" as the default. azcal gives the reason: its
     week-1 audit found the model's shape right but its centre compressed.
5. **Kalshi.**
   - Fair chance = the mid of the Yes bid and ask.
   - The taker fee is 0.07 x contracts x P x (1-P). E1 sourced it from several fee guides (C; e.g.
     https://www.botforkalshi.com/blog/kalshi-fees-explained) and says to check Kalshi's own schedule; E2 cites the
     same formula from sports-quant (A).
   - The fee changes the break-even, not the fair chance. At 50 cents it adds 1.75 cents per contract, so the break-even
     is 51.75%.

**Independent evidence on anchoring** (dkaps6/imtiredofthis, B, preregistered; see E-5):
- For pricing alt thresholds, a model-free table of P(result > f x book line), split by line quartile, beat a table
  anchored on the project's own projection.
  - The Brier was better by 0.013-0.019 on receptions, receiving yards and rushing yards on held-out 2025.
  - The result reproduced on 2026.
  - Their projection was "compressed" (too little volume for stars). This engine's isn't (table below).
- Shape varies a lot with volume. At 0.6 x the line in rushing yards, the threshold cleared 60.9% of the time for the
  lowest quartile (line about 8.5) and 90.4% for the highest (line about 69). One "percent of the line" rule is
  therefore wrong for alt lines.
- In their pipeline, a normal approximation was off by up to 45 points in the tails: a 3.9% claimed chance happened 48.7%
  of the time on high-volume rush + rec yards.
- Their model added only 0.001-0.004 Brier beyond market + volume, in receiving markets.

**Own data: can the engine price alt lines?** (E1_ladder_atd.py C1; walk-forward 2022-2025; the engine's own
P(X >= milestone) scored against outcomes.) The comparator is a normal curve with the engine's own median and
interquartile range.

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

- **Receiving yards and receptions.** The engine's shape beats the symmetric rule of thumb at every milestone, in both
  season pairs, and it is calibrated within about 1.5 points.
- **RB rushing for high-usage backs** (engine median 50+):
  - At 50+ it said 62.3% and 66.4% happened, so the engine is about 4 points too low on their alt overs.
  - At 25+ it said 86.4% and 89.9% happened.
- **Passing 300+ is over-priced** in both season pairs:
  - 21.6% said vs 18.9% happened in 2022-23, and 21.8% vs 15.0% in 2024-25.
  - For QBs with a median under 230, it said 15.0% and 10.0% happened.
  - Pass 200+ is under-priced by 2.7 points.
  - The engine's passing distribution is too right-skewed. Its mean is 8 yards above its median, while real outcomes
    have the mean 2.6 yards *below* the median.
- **Low-usage receivers at 100+:** said 5.9%, happened 5.4%. That's slightly fat, in the direction betlab reported ("our
  own tails were too fat for low-usage players"), but small.

**Own data: a skew fix for passing, tested and not adopted** (E1_pass_skew.py). Engine quantiles above the median were
rescaled by s_up and below by s_dn, fit on one season pair and scored on the other.
- It chose s_up 0.84 / s_dn 1.00 (fit on 2022-23) and 0.76 / 1.00 (fit on 2024-25).
- The whole-distribution score (CRPS) improved in both directions: +86 and +32 per 10,000. A symmetric rescale got only
  +48 and +22.
- But the Brier at 300+ improved one way (+32.8) and got worse the other (-31.1), because 300-yard games were rarer in
  2024-25 (15.0% vs 18.9%).
- The Brier at the stand-in line also got slightly worse both ways (-2.1, -13.7).
- It fails the house rule.
- Caveat: the validation file was written Nov 27, before round 2's QB spread scaling (extra.qb_spread), so this was
  measured without it.

**Confidence.**
- High that the engine prices receiving-yards and receptions alt lines well.
- Medium on the passing-300+ and RB-50+ biases (consistent in both halves, but no market comparison).
- Low on what any book's alt margin is (no ladder data here).

**Application.**
- Expose alt lines and Kalshi milestones in nfl/props.py from the same quantiles.
- In the report, flag passing alt overs at 275+ ("the engine runs about 5 points high at 300+") and RB alt unders for
  feature backs.
- Don't give QB rushing alt-line verdicts.
- When a market ladder is available, adopt "market centre, engine shape" (azcal) for display. Keep the engine's own
  centre for the verdict, since the owner wants the data's read.

**Effort** M. **Status** new.

#### E-8. Anytime TD: the one-way margin, and a whole-board target for de-vigging it [E1 F7; E2 §8 rule 4]

**What.**
- Anytime TD is quoted mostly one-way (Yes only), so the two-way formulas don't apply.
- There are two practical routes:
  1. The exchange's Yes/No, which is two-way with near-zero margin.
  2. Treat each team's whole board as one market, whose fair chances must add up to the expected number of distinct TD
     scorers.

**Evidence.**
- **Own data, the board target** (E1_ladder_atd.py D1; nflverse play-by-play 2016-2025 regular season, 5,198 team-games;
  offensive rushing and receiving TDs):
  - Distinct scorers = 0.846 x offensive TDs.
  - E[distinct scorers] = -0.18 + 0.098 x implied team points.
    - The same fit came out of 2016-20 and 2021-25 (slopes 0.0982 and 0.0983), with out-of-sample mean error ±0.004.
    - It beat a flat mean (RMSE 1.05 vs 1.12).
  - It's stable across eras: 2.02 (2016-19), 2.06 (2020-23), 2.05 (2024-25).
  - By implied total: about 1.35 distinct scorers at 15.6 implied points, 1.96 at 21.7, 2.22 at 24.6, 2.54 at 27.4,
    and 2.77 at 30.6.
- **Margin estimates on one-way ATD prices:**
  - Sports Data HQ 2025 (B; 1,484 player-games of the season's leaders, median closing price across books): mean
    implied (with margin) 39.1% vs scored 36.1%, a ratio of 1.081. By price:

    | Price band | Implied | Scored | Player-games |
    | --- | --- | --- | --- |
    | -149 to +100 | 54.1% | 43.7% | 229 |
    | +101 to +200 | 39.9% | 38.8% | 614 |
    | +201 to +400 | 26.7% | 24.3% | 436 |
    | Longer than +400 | 15.2% | 24.1% | 79 (too few) |

  - **Own data**, this week's captures (E1_ladder_atd.py D2; 22 players, 91 book quotes; descriptive only, since times
    differ and exchange asks carry a spread): sportsbook vs exchange price for the same player. Book implied / exchange
    implied has a median of 1.063 (IQR 1.04-1.17), and the book was higher in 84% of quotes.
  - Book best quote vs the TD engine (E1_skew_lines.py B2; 52 players): ratio 1.10-1.14, larger for longshots under 20%
    (n = 7).
  - E2 §8 rule 4 (week 12): the model sat 5.0 points below exchange prices on average (SD 10.3, n = 27), and the
    sportsbooks' one-way prices were 3.2 points above the exchanges'.
  - Unverified vendor claims of 20-40% one-way "hidden vig" were not supported by any of the data above.

**Formulas.**
- Simple: p_fair = p_book / 1.08, where p_book = 1/decimal odds.
- Whole board, for a team with implied points T:
  - Target D = 0.098 x T - 0.18.
  - Use multiplicative, p_i = r_i x D / sum(r), or power, p_i = r_i^k with k solving sum(r_i^k) = D.
  - The board must include every listed player on that team. QB rushing TDs count; passing TDs don't.
  - Board margin = sum(r)/D - 1.

**Confidence.**
- High on the board target (large sample, both directions, stable across eras).
- Medium on a typical ATD margin of about 6-10% of the chance (two independent data sets agree). It is likely larger on
  short prices.

**Application.**
- pickcheck/nfl/td.py could check that the engine's per-team chances add up to D(T). That's a free consistency check,
  since the engine already uses implied points.
- The plays card should convert book ATD prices with /1.08 (or power on a full board), or better, use the exchange mid.
- E2 §8 rule 4: no anytime-TD *plays* until there are two-way exchange prices. (Editor: see C6 on using one-way
  conversions for display vs for plays.)
- The TD model's weight against two-way exchange TD prices is not testable without TD "No" prices (open question).

**Effort** S. **Status** new.

#### E-9. Softest prop markets, and the missing markets (Q10) [E1 F10]

**What.** No source measures prop-market accuracy by market type for the NFL.

**Evidence.**
- Peabody (B, interviews; https://www.iheart.com/podcast/1119-the-volume-78406522/episode/straight-fire-super-bowl-prop-148378416/
  and https://vsin.com/the-vsin-daily/inside-the-mind-of-sharpest-of-the-super-bowl-prop-sharps/):
  - "Less liquid markets … tend to carry more bias."
  - Props the books "don't post every week" are softer, because the books have less to go on.
  - These markets "do overreact" to one big game.
- Holds (C): 8-14% on obscure markets such as longest reception and first TD, vs 6-7% on main yardage props.
  (Editor: E1_sources.csv records the C sources as "player prop hold 8-14%, higher on obscure markets"
  (https://www.bettingonline.org/sports/football/nfl-player-props/) and "player props 9-15%", no method shown
  (https://marketmath.io/blog/sportsbook-hold-percentage). The own-data overround below is the firmer number.)
- Own data: this week's main yardage props had a 6.5-6.9% median overround (E1_skew_lines.py B3).
- P3 (research/backtests/P3_count_markets.py) built pass attempts, completions and carries from the engine:
  - At the stand-in line the engine beats a Poisson-at-the-average and a coin flip in every season. Attempts Brier is
    0.224 vs 0.253 naive; carries 0.238 vs 0.247.
  - Calibration drifts at the extremes: when the engine says 70%+ on attempts, it hits 78%.
  - Platt recalibration helps carries only.
- Kickers (C):
  - Pricing guides treat kicking points as a derivative of the team total.
  - A public fantasy kicker project (tdub29/Kicker-Analysis, README read raw; fantasy, not betting; cached in
    research/data_cache/E1_kicker_analysis) settled on "kicker points regressed on implied team total" as its
    reference, after richer models showed no established advantage. https://github.com/tdub29/Kicker-Analysis
  - Own inference: kicker props are mostly team-total risk, so the game model's near-zero edge on totals (README)
    suggests little room for the engine.

**Confidence.** Low on "which market is softest." Without line data it is unknown.

**Application.**
- Log the market type in the bet log, and compare beat-the-close by market after about 100 bets each (E-19).
- Longest reception and longest rush can be priced from the engine (the maximum of the per-catch draws). But the tail is
  the riskiest part of the engine (E-7), so test them before exposing them.

**Effort** M. **Status** count markets built (P3); longest-X and kicking not built.

### Theme 4. Blending with the market (Q9)

#### E-10. Against liquid markets, public-data models earn close to zero weight; against thin markets a strong model earns about half [E2 §1.1]

**Evidence.**
- **sports-quant** (Nov 2026 research note with code; A; one team, so treat as single-source; research/data_cache/E2_sports_quant/paper.md,
  sections 5-9; https://rasmuscodes.github.io/projects/sports-quant/ , https://github.com/RasmusCodes/sports-quant):
  - Against Kalshi closing NBA moneylines, the best ensemble's forecast-encompassing weight is -0.10 (SE 0.17).
  - Against de-vigged NFL sportsbook closes (3,685 games), no model's weight is significant.
  - On NBA points props (Kalshi; 15,965 held-out props, scored the way Kalshi settles them), the player model's weight
    is 0.022 (SE 0.047), and every prop trading rule lost money (-4% to -13%).
  - Its one apparent props edge came from scoring props on players who sat out as losses. Kalshi settles those at a
    pre-game fair price.
- **This repo** (README):
  - The soccer blend puts 0% weight on the team model against closing prices.
  - NFL spreads and totals at the closing number are coin flips.
  - The fitted game-line model weight is "near zero ... in every sport tested."
- **Data Golf**, "How sharp are bookmakers?" Parts I and II (B; https://datagolf.com/how-sharp-are-bookmakers ,
  https://datagolf.com/how-sharp-are-bookmakers-part-2). This is a specialist golf model in thinner markets (matchups).
  - Realised ROI sat slightly under halfway between blind betting and the model's expected ROI, which implies a
    model/market blend of about 45-55.
  - Part II (2021-22) found optimal weights near 50/50.
  - The model still needed about a 5% model-EV threshold to profit, with profits peaking at 8%. Blind betting returned
    -5.9%.
  - Pinnacle's expected ROI tracked its actual ROI about 1:1. DraftKings' relationship was only weakly positive.
- **Egidi, Pauli & Torelli** (Statistical Modelling 2018; A; https://arxiv.org/abs/1802.08848). In a Bayesian convex mix
  of model and bookmaker-implied scoring rates, the weight estimated from the data came out comparable for both sources
  (EPL).
- **Unabated** market-based prop projections (B; https://unabated.com/articles/introducing-market-based-prop-projections):
  - Start with a 10-20% weight on its market-derived projection when blending with one outside projection.
  - Don't treat either as truth.
  - That is advice about combining projections, not a fitted weight.

**Reading.**
- The weight a model earns depends on how efficient the market is and how good the model is.
- It is about 0 for public-data models against liquid closes (game lines, exchange NBA props).
- It is about 0.5 for a top specialist model against retail books in thin markets.
- NFL yardage props at US retail books sit in between. This system's prop model has never been scored at a book line
  (the audit's biggest gap), so it has earned no more than the middle of that range.

**Confidence.** High for the two ends. Medium-low for where NFL props fall (no study measures it).

**Status.**
- Game lines already blend toward the close (already have).
- Props: no blend in production. The research plays card uses W_MODEL = 0.5.

#### E-11. What a 50/50 blend assumes, and what week 12 says (own test) [E2 §1.2]

**The error model.**
- Truth p. Market m = p + e_m. Model q = p + e_q, with independent errors.
- The best estimate is p = m + w (q - m), with w = var(e_m) / var(q - m).
- So a 50/50 blend assumes the model is **as accurate as the market**.

**Week 12** (E2_disagreement.json; 57 two-way yardage and receptions props):
- The model sat an SD of **10.0 points** from the no-vig price.
- The mean gap was -2.9 points: the model leans under (as in E-5).
- 23% of props were more than 10 points apart.
- If the market's own error SD on a prop is 3, 4.5 or 7 points, the implied w is 0.09, 0.20 or 0.49.
- Only 12 of the 57 had a named book's two-way price, and no prop had two named books at the same line. So the
  cross-book spread, the usual estimate of the market's error, couldn't be computed.

**Break-even gaps** (own test, E2_blend_threshold.json part 1). How far the model must sit from a 50/50 fair price before
a research-card bet has positive true EV:

| Price | Break-even win rate | w = 0.15 | w = 0.2 | w = 0.3 | w = 0.5 |
| --- | --- | --- | --- | --- | --- |
| -114 / -114 | 53.3% | 21.8 pts | 16.4 | 10.9 | 6.5 |
| -110 | 52.4% | 15.9 | 11.9 | 7.9 | 4.8 |
| -105 | 51.2% | 8.1 | 6.1 | 4.1 | 2.4 |
| +100 less 2% of winnings (ProphetX-style) | 50.5% | 3.4 | 2.5 | 1.7 | 1.0 |
| 50c + 0.07·P·(1-P) taker fee (Kalshi-style) | 51.75% | 11.7 | 8.7 | 5.8 | 3.5 |

**The week-12 card, re-scored (part 2).**
- The card rule (w = 0.5, blended EV >= 3%, |gap| <= 12) made 4 plays at -114.
- Their true EV is negative unless w >= 0.3: -1.8% at w = 0.2, +0.2% at w = 0.3, +4.1% at w = 0.5.
- At -114, no rule with w <= 0.33 makes any play at all.
- At -105, w = 0.25 with EV >= 2% makes 6 plays, and their true EV is positive for any w >= 0.15.

**Implication.** With no evidence that NFL props are 50%-model-weight markets, **the price paid matters more than the
model**. The controllable edge is mostly in getting -105 or exchange prices instead of -114.

**Confidence** medium (the arithmetic is exact; the w range is an assumption). **Effort** S (constants in
plays_card.py). **Status** new (tested here).

#### E-12. The blend weight can be learned from line moves about 10x faster than from results (own test + 2 sources) [E2 §1.3]

**Method.**
- Log three numbers for **every priced prop**, not just the bets, so there's no selection: the model chance q, the
  bet-time fair price m, and the closing fair price c.
- If the close is unbiased given what the model knew, then E[c - m | gap] = w · gap. So the slope of (c - m) on (q - m)
  estimates w with no outcomes needed.

**Own test** (E2_blend_threshold.json part 3; simulated with the week-12 gap spread and w = 0.2):

| Props logged | 100 | 200 | 500 | 1,000 | 2,000 |
| --- | --- | --- | --- | --- | --- |
| SE from line moves (move noise 3-5 pts) | 0.039-0.054 | 0.028-0.040 | 0.017-0.024 | 0.012-0.018 | 0.009-0.012 |
| SE from results | 0.50 | 0.35 | 0.22 | 0.16 | 0.11 |

About 200 logged props pin w to about ±0.035. That's two or three NFL weeks of the slate the fast lane already prices.
Pinning it from results would take several thousand.

**External support.**
- sports-quant (A): on Kalshi NBA game prices, the T-24h model-vs-price gap predicted 0.17 of the log-odds gap closing
  by tip-off (SE 0.02).
- Buchdahl (B, Pinnacle review of *Monte Carlo or Bust*): price movement showed significance in as few as 65 bets, where
  results needed "many thousands."
  https://www.pinnacle.bet/en/betting-articles/educational/monte-carlo-or-bust-book-review/sha274ccu45t7n7b
- Data Golf (B): Bet365 closes moved 5.3% of the way toward Data Golf's odds where they disagreed by 15%+ (2019-20), and
  more in 2021-22.

**Caveats.**
- The close must be a good price: a multi-book no-vig consensus, an exchange mid, or Pinnacle where it posts props.
  Chanchani's 12,624 NFL prop closes rank Pinnacle sharpest, though the gaps are small (E-1).
- The slope only measures what the market learns by the close. If prop closes are themselves beatable, w is
  understated.
- Peabody calls Super Bowl props a rare case where the close can be worse than the open.
- Cross-check against results once there are 1,000+.

**Application.**
- Take a closing snapshot (0-15 min before kickoff) for every priced prop, added to research/bets_log.csv or a new
  research/clv_log.csv.
- Run a weekly regression, and set W_MODEL in plays_card.py to the fitted slope, bounded to [0, 0.5].

**Effort** M. It needs a closing-price capture each Sunday. The Odds API free tier is about 84 credits per Sunday
snapshot of six prop markets, per a developer's estimate (C; https://github.com/RJMurph10/gamblingnfl/pull/38); A1 owns
the data-source question. **Status** new.

#### E-13. Blend in log-odds, and keep the big-gap filter (medium) [E2 §1.4]

- **Log-odds blending.**
  - Log-odds averaging is the standard way to pool probability forecasts (Satopää et al., IJF 2014, A;
    https://www.sciencedirect.com/science/article/abs/pii/S0169207013001635).
  - Their work also shows that when the forecasters hold *different* information, the best pool is more extreme than
    the average. This model's information is mostly public, so plain shrinkage is the safer default.
  - plays_card.py already blends in log-odds (keep).
- **The big-gap filter.**
  - In week 12, 10 props had gaps over 12 points. At least 4 had an identified model blind spot:
    - Brissett: BAL volume anchored on the Lamar era.
    - Jefferson: the change to Cousins isn't modelled for receivers.
    - Richardson: no recent starts.
    - Evans: Questionable.
  - A linear blend treats the biggest gaps as the biggest edges. When the model sometimes blunders, the true edge
    *falls* past some gap.
  - So keep the |gap| > 12 no-play rule unless verified news explains the gap (plays_card.py WARN; already have).
  - This is E2's inference. It can be tested once CLV logs exist: check whether the slope flattens for |gap| > 12.

**Status** already have (log-odds blend, WARN = 0.12).

#### E-14. Proposed provisional edge threshold and staking rule, until the CLV log has 200+ priced props [E2 §8]

Research plays card only (owner rule).

**Inputs.**
- Model chance q from production.
- Fair chance m: power-de-vigged two-way quotes at the same line, median across named books. An exchange mid is
  preferred where one exists. One-sided quotes give no fair chance. (Editor: E-1 / E-4 build m with sharp-book ordering
  and a one-vote cluster; see C7. On one-sided ATD quotes, see C6.)
- Best available price d across named books and exchanges.

**Rules.**
1. **Blend:** p = logistic(0.25·logit(q) + 0.75·logit(m)). The weight 0.25 sits between the evidence for liquid markets
   (about 0) and a specialist model in thin markets (about 0.5; E-10). This model has never been scored at a book line.
2. **Play** when d·p - 1 >= +2% at the best price, and |q - m| <= 12 points unless verified news explains the gap. At a
   50/50 fair price this means:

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
   break-even at -110 (see C5).
4. **Anytime TD:** no plays until there are two-way exchange prices. Week 12 had the model 5.0 points below exchange
   prices on average (SD 10.3, n = 27), and the sportsbooks' one-way prices 3.2 points above the exchanges' (E-8).
5. **Stake:** quarter Kelly on p, capped at 1% of bankroll per play (E-22).
   - Correlation multipliers from E-23: same player in two markets, take one; QB plus own receiver, x0.8 each.
   - At most 2% per game and about 10% per slate.
6. **Timing:** price Saturday morning and again at inactives. A play that depends on a Questionable teammate waits for
   inactives (E-18).
7. **Update:**
   - After 200+ priced props with closes, replace 0.25 with the fitted CLV slope, bounded [0, 0.5] (E-12).
   - After 100+ bets, report mean CLV with its t.
   - After 1,000+ props, check the blend against results.

**Confidence** medium. Every step is either arithmetic on stated assumptions or a published practice. The one weak link
is the starting weight 0.25, and the rule is built to learn it quickly. **Effort** S for rules 1-6 (plays_card.py
constants), M for rule 7 (the closing capture). **Status** new (the card now runs W_MODEL 0.5, EV_MIN 0.03, WARN 0.12,
quarter Kelly, CAP_PLAY 1.0, CAP_GAME 2.0).

### Theme 5. Timing and news (Q11)

#### E-15. When props open, how limits grow, and what line moves mean [E1 F2]

**What.**
- Main props post Tuesday through Thursday for Sunday games. Deeper markets (alts, kickers, defense) come later.
- Limits start small and grow toward kickoff.
- Lines move toward the result: the close is better informed than the open.

**Evidence.**
- *Posting days.*
  - Lineups.com and BetSmart (C) say Tuesday-Wednesday. Covers and Sharp Football Analysis (C) say Wednesday-Thursday,
    after the first injury reports.
  - All four say alternates and niche markets come closer to kickoff.
  - One dated example has FanDuel posting week-1 2025 props first, with DraftKings minutes later.

  https://www.lineups.com/nfl/odds/player-props/ ; https://www.betsmart.co/articles/nfl-player-prop-betting-guide ;
  https://www.covers.com/guides/prop-betting
- *Limits.* Every figure here is anecdotal.
  - Unabated (C, practitioner): Pinnacle and Bookmaker hang about $250 on NFL props before game day, and "maybe $500 or
    above" on game day.
  - ETR (B, 2023): Caesars allows at least $500 on openers.
  - A review (C) puts Circa at $500 at open and $2,500 at peak.
    https://xclsvmedia.com/circa-sports-review-2026-vegas-sharpest-sportsbook-welcomes-winners/
  - Lineups.com (C): limits are "low at first and rise as the week goes on."
- *Moves carry information.* Sports Data HQ 2025 backtest (B; 4,353 player-games, median close across books, public
  code; README read raw from GitHub):
  - When the line rose from open to close, the over hit 53.8% of 442 (CI 49.2-58.4).
  - When it fell, the over hit 47.5% of 362 (CI 42.4-52.7).
  - No move: 49.7% of 2,065.
  - The README does not say plainly whether "over" is graded at the open or the close.

  https://github.com/sports-data-hq/nfl-props-backtest
- *Second sample, 2026 weeks 1-5* (lfgsports.ai, C; 1,373 props in 79 games; E1 saw it via a search summary only, not
  the page itself):
  - When a prop line moved, the side it moved toward won 55% graded at the open, but 52% graded at the close
    (break-even at -110 is 52.4%).
  - Receiving yards went from 58% at the open to 53% at the close.
  - The typical opener was posted about 89 hours before kickoff.
  - Same direction as SDHQ: moves are informative, and most of the information is in the price by kickoff.

  https://lfgsports.ai/player-prop-line-movement/ (E2's reading of the same source is in E-16)
- *Drift toward the model.* RasmusCodes' open study (A, via E2) found prices 24 hours out drifted toward the model before
  the close (+1.06 points, CI +0.72 to +1.40), a gain smaller than fees. https://github.com/RasmusCodes/sports-quant
  (Editor: E1 labelled this "NBA points props on Kalshi". The cached paper gives it for NBA game markets on Kalshi; see
  C2.)

**Confidence.** Medium on the posting window and the direction of moves. Low on any limit figure.

**Application.**
- E1: the best windows for a model with information the market lacks are early in the week (soft lines, low limits) and
  right after confirmed news (Friday status; Sunday inactives about 90 minutes before kickoff). That matches the
  CLAUDE.md news step. (Editor: E2 prefers pricing Saturday and at inactives until the log shows which time beats the
  close; see C4.)
- Log the time and price of every bet, and fetch the closing price. Beating the close is the early skill measure (E-19).

**Effort** S for logging. **Status** new.

#### E-16. Prop prices get more accurate toward kickoff; early prices are softer but come with lower limits (medium) [E2 §2.1]

**Evidence.**
- **sports-quant** (A; NBA game markets on Kalshi):
  - Log loss improves steadily from listing to tip-off: 0.6028 at the open, 0.5815 at T-24h, 0.5760 at T-6h, 0.5727 at
    the close.
  - Opening prices were too compressed toward 50% (calibration slope 1.25-1.28).
  - Bets placed 24h out beat the close by +1.06 points (CI +0.72 to +1.40), less than the taker fee.
- **LFG Sports** (C; vendor analysis, single source). NFL 2026 weeks 1-5, 1,373 yardage props at seven books:
  - 70% of yardage props moved during the week (85% of passing lines), with a median shift of about 2 yards.
  - The side the line moved toward won 55% against the opener but only 52% against the close.
- **Peabody** (B; The Volume podcast, about 2023; VSiN). Sources:
  https://www.iheart.com/podcast/1119-the-volume-78406522/episode/straight-fire-super-bowl-prop-148378416/ ;
  https://vsin.com/the-vsin-daily/inside-the-mind-of-sharpest-of-the-super-bowl-prop-sharps/
  - The close is normally the best predictor.
  - Super Bowl props are a rare exception, and a number that drops sharply during the week was probably mispriced.
  - He now says there's less value in openers than before. He lets the market develop and targets mispriced props, alt
    lines and game-script spots.
  - E2_sources.csv also holds older Peabody pieces: The Ringer 2022 and Covers, both B. He models every prop and bets
    the ones that differ. He bets mispriced openers at once but waits on some props until public money pushes the other
    side. https://www.theringer.com/2022/9/21/23363621/gamblers-super-bowl-props-rufus-peabody-nfl ;
    https://www.covers.com/industry/sharp-bettors-fire-early
- **Against:** on NFL game lines 2002-2011, the opener's MSE was slightly lower than the close's, but not significantly
  (Szalkowski & Nelson, arXiv 1211.4000; B). https://arxiv.org/pdf/1211.4000
- **Limits are lowest at the open:**
  - Miller & Davidow say books put lower limits and higher hold on weaker markets (see E-21).
  - Industry guides say limits rise through the week (C; E-15).

**Confidence** medium. The direction (close better than open) has an A source on exchange game markets and a C source on
NFL props. The size for NFL props is unknown.

**Application.**
- Betting earlier only pays if the model's edge is information the market hasn't yet priced. That is exactly what the
  CLV slope (E-12) measures.
- Until then, price twice and log both, so the log can show which time beats the close:
  1. Saturday morning, after the final report is in nflverse.
  2. Sunday at inactives.

**Effort** S. **Status** new.

#### E-17. When news reaches the system vs the market (high; own reading of primary files) [E2 §2.2]

**Timeline.**
- Final game-status reports are due Friday by 4:00 p.m. ET for Sunday games, and inactives are due 90 minutes before
  kickoff (Splash Sports summary of NFL policy; C). https://splashsports.com/blog/nfl-pickem-injury-reports-inactives
- nflverse refreshes injuries **once a day at 07:00 UTC** (nflverse workflow file, A; research/data_cache/E2_nflverse_workflows/workflows_main.md).
  So the Friday report reaches the system on Saturday at about 2-3 a.m. ET.
- Sunday inactives never reach nflverse before kickoff (A1_injury_timing.py docstring).

**Consequence.**
- For news after Friday afternoon, the system is behind the market until Saturday morning.
- For game-day news it's behind entirely, unless the owner or Claude applies an override (`--out`, `--qb`).
- Repricing speed at books (claimed 5-15 minutes for stars, 30-90 for depth players; C, unsourced) is unverified.

**Status** already have the override mechanism. The prop path for `--qb` was fixed this run (audit item 12).

#### E-18. Acting on the Friday report costs little on average for teammates' props; a probability-weighted Questionable rule recovers part of it (own test) [E2 §2.3]

**Setup** (E2_news_timing.json):
- The production engine's walk-forward predictions 2022-2025, scored at the stand-in line. Brier gain is x10^4, against
  no vacated-volume adjustment.
- Production strengths throughout: rec yds f_vac^0.43, receptions ^0.271, RB rush yds f_vac_car^0.28.
- Information sets compared:
  - **friday** (what the live code does): regulars listed Out or Doubtful.
  - **weighted:** friday, plus each Questionable regular's share x P(sits). P(sits) comes from **earlier seasons only**,
    by last practice status: DNP about 0.47-0.58, Limited about 0.23-0.26, Full about 0.09-0.19.
  - **at_inactives:** friday, plus the Questionable regulars who actually sat.

| Market (rows with a Questionable regular teammate) | n | friday | weighted | at inactives |
| --- | --- | --- | --- | --- |
| Receiving yards | 3,971 | +5.0 / +6.1 | **+11.7 / +10.1** | +14.0 / +7.8 |
| Receptions | 3,971 | +1.6 / +1.7 | **+3.5 / +2.9** | +4.2 / +3.8 |
| RB rushing yards | 461 | +0.3 / +16.8 | **+12.2 / +28.3** | +32.5 / +58.4 |

(Each cell is 2022-23 / 2024-25.)

**Results.**
- On all rows, weighted beats friday in both eras for all three markets: +1.65/+0.84 (rec yds), +0.45/+0.26
  (receptions), +1.16/+0.91 (RB rush yds). That passes the house both-direction rule, with 3,971 and 461 active cases.
- **The cost of acting Friday is small in probability terms.**
  - Across props with a Questionable regular teammate, the Friday price differs from the inactives-informed price by a
    mean 0.6 points (rec yds) and 1.0 point (RB rush yds).
  - When that teammate actually sat, the gap was 1.9 points (1,259 rec-yds cases) and 2.7 points (173 RB cases).
  - Weighting cuts those to 1.1 and 1.8.
  - These sizes come from the model's tested strengths. The market may move more than that on the same news (unknown).
- **For the player's own prop, a DNP usually costs nothing.** FanDuel voids props on an inactive player or one who never
  plays a snap, and DraftKings needs at least one play (both house rules, A).
  https://support.fanduel.com/s/article/Betting-football-with-FanDuel ;
  https://massgaming.com/wp-content/uploads/DraftKings-House-Rules-8.1.24.pdf ;
  https://www.actionnetwork.com/education/prop-betting-rules-what-happens-if-player-doesnt-play (B)
- **The remaining risk is "active but limited."** Questionable skill players who played took about 8-11% fewer snaps
  than their own average (mean ratio 0.89-0.92; A2_injury_status.json). That's Track A's number.

**Limits of this test.**
- It's one-at-a-time only. The joint drop-one with f_snap is not done.
- The strengths were fitted with hindsight participation (the research definition).

**Application.**
- In pickcheck/nfl/extra.py, count Questionable regulars at share x P(sits | last practice status). Recompute the table
  each season from earlier seasons only. Run the joint test first.
- On the plays card, a play that hinges on a Questionable teammate waits for inactives. Others can go Saturday.

**Effort** S. **Status** new. A related idea was tested before and failed: the player's *own* Questionable tag and
practice status (round 2). This is the teammate side, which round 2 didn't test.

### Theme 6. CLV as the main skill metric (and what it does to limits)

#### E-19. CLV shows skill in hundreds of bets; results take thousands (high; own test + Buchdahl) [E2 §4.1]

**Own test** (E2_power_kelly.json; -110, one-sided 5%, 80% power):

| True edge | Bets needed to show it by ROI | By CLV, if the fair chance moves 4 / 6 / 10 pts SD to the close |
| --- | --- | --- |
| +2% | 14,017 | 91 / 203 / 564 |
| +3% | 6,221 | 41 / 91 / 251 |
| +5% | 2,231 | 15 / 33 / 91 |

- A bettor with a true +3% edge is still behind 38% of the time after 100 bets, 29% after 300, 16% after 1,000 and 4%
  after 3,000.
- Buchdahl (B) reaches the same order of magnitude: "as few as 65 bets" by price movement, against "many thousands" by
  results. He wouldn't interpret a results record before 1,000+ bets.
  https://www.pinnacle.bet/en/betting-articles/educational/monte-carlo-or-bust-book-review/sha274ccu45t7n7b ;
  https://www.pinnacleoddsdropper.com/blog/closing-line-value--clv-demystified-by-expert-joseph-buchdahl (C)
- Wisdom of the Crowd (A/B):
  - Realised yields tracked the yields expected from Pinnacle's margin-free prices in the original sample.
  - But his live 2022-24 run returned only 0.69% on 3,061 selections, below expectation. He suggested Pinnacle had
    become a bit less sharp.
  - So "beat the fair close" predicts returns only as well as the close is fair.

  https://football-data.co.uk/The_Wisdom_of_the_Crowd_updated.pdf ; https://x.com/12Xpert/status/1798662163755925887
- No peer-reviewed study links CLV to long-run ROI across bettors. Claims of "r > 0.95" on betting-education sites cite
  nothing (D; ignored).

**Application.**
- A whole NFL season of props at this system's volume (3-5 plays a week, about 50-90 a season) says nothing by ROI.
- A CLV report says something within the season.
- E1 adds: log the market type, and compare beat-the-close by market after about 100 bets each (E-9).

**Status** new (no CLV exists in the system).

#### E-20. How to compute prop CLV when the line and the juice both move (method; medium) [E2 §4.2]

1. **Reference close.**
   - Best: the no-vig (power) consensus of the named books' closing two-way prices at the same line, or an exchange mid.
     Use Pinnacle where it posts the prop.
   - Pikkit (B) offers four benchmarks (best available, no-vig fair, custom books, same book) and calls no-vig the
     strictest. https://pikkit.com/blog/how-to-track-closing-line-value-clv-in-sports-betting
   - Data Golf: a soft book's close tracks outcomes only weakly. So don't use the bet's own retail book as the close.
2. **Line moved.** Translate the closing fair chance to the bet's line through the engine's own distribution:
   fair_close(L_bet) = fair_close(L_close) + [P_model(over L_bet) - P_model(over L_close)].
   - E2 gives the sizes from E1's walk-forward slopes (research/backtests/E1_skew_lines.json): about 0.48 points per
     passing yard, 1.0-1.3 points per receiving yard at 50-70 yard lines, about 1.15 per rushing yard for backs at
     40-60, and about 10 points per reception across an integer.
   - **Editor: use E-6's table instead** (E1_ladder_atd.py C2). A whole catch at the median is worth 30 points at k = 1
     down to 14 at k = 6. The "10 points" figure is the A3 artifact E1 withdrew. Receiving yards are 1.03 at 50-70 and
     1.26 at 30-50. See C3.
   - If the close has an alternate-line ladder at the bet's line, use that directly.
3. **Juice moved.** De-vig the closing pair, then report both:
   - CLV in probability = fair_close(L_bet) - fair_at_bet (the market moved toward the bet).
   - CLV in return = d_bet x fair_close(L_bet) - 1 (the expected ROI if the close is right).
4. **Report.**
   - Mean CLV with its SE and t, the share of bets with positive CLV, and the split by market and by time placed.
   - Add the w slope from E-12, computed on all priced props.

**Effort** M. **Status** new.

#### E-21. Books limit the accounts that beat the close, and most limits are partial (high) [E2 §3.1]

**Evidence.**
- **Massachusetts Gaming Commission**, meeting materials of 30 Sep 2025 (A):
  https://massgaming.com/wp-content/uploads/Meeting-Materials-9.30.25-OPEN.pdf
  - Across all MA operators, "players who consistently beat the closing line are more likely to have a lower stake
    factor."
  - 0.64% of accounts were limited, and very few limited players had VIP status.
  - SBC Americas (B): about 58% of limited accounts could still bet 1-24% of the default, and about 12.7% were cut below
    1%. https://sbcamericas.com/2025/09/30/mgc-data-limiting-bettors-ma/?amp= ; also Covers (B),
    https://www.covers.com/industry/massachusetts-limiting-sports-betting-prediction-markets-exchanges-sharps-box-september-2025
  - In Dec 2025 the MGC voted 5-0 to advance a rule requiring operators to tell bettors they're limited and why. Its
    2026 effective date isn't confirmed from a primary source.
    https://sbcamericas.com/2025/12/18/massachusetts-sportsbooks-limiting/
- **Kaunitz et al.** (A): a consensus-odds value strategy made 8.5% on 265 real-money bets over five months, and books
  "severely" limited the accounts within weeks of real betting. https://arxiv.org/pdf/1710.02824 ; code and data
  README cached in research/data_cache/E2_beatthebookie/README.md (https://github.com/Lisandro79/BeatTheBookie)
- **Miller & Davidow** (B, book excerpt): books set higher hold and lower limits on weaker markets, and props are weak
  markets. https://www.scribd.com/document/558620857/The-Logic-of-Sports-Betting ; review (C):
  https://philoonbooks.wordpress.com/2025/08/28/the-logic-of-sports-betting-by-ed-miller-and-matthew-davidow/
- **Circa** CEO Derek Stevens (Yahoo, B): Circa won't offer props where it must be "so conservative" that it means a $100
  limit, and it keeps a narrow prop menu. https://sports.yahoo.com/article/circa-sports-begins-rolling-tech-195800140.html
- **Peabody** (C, secondhand quote): at US books, the best longevity strategy is to look like a recreational bettor.
  https://howgamblingworks.substack.com/p/why-professional-gamblers-act-like

**Implication.**
- CLV is both the skill signal and the thing that gets an account limited. A system that produces real CLV will shrink
  its own limits at retail books.
- Exchanges and prediction markets (ProphetX, Novig, Kalshi) earn fees rather than taking the other side. Whether they
  restrict winners wasn't found in any source (unknown).
- InGame (B, Aug 2026): prediction markets now let originators such as Peabody and ETR's prop model scale. ETR: "Our
  business is now exclusively combo RFQs." https://www.ingame.com/prediction-markets-sports-betting-information/
- (E-1 adds that Peabody says up to a quarter of his bets are now on prediction markets; single source.)

**Confidence.** High that CLV-beaters get limited. Unknown for exchange behaviour.

**Application.**
- Track stake limits per book in the bet log (a "max allowed" column), so CLV can be read against them.
- Route the sharpest plays to exchanges when they quote the prop.

**Effort** S. **Status** new.

### Theme 7. Staking and correlation

#### E-22. Use a fraction of Kelly on the blended (shrunk) chance, not on the raw model (high) [E2 §5.1]

Research plays card only (owner rule).

**Evidence.**
- **Baker & McHale** (Decision Analysis 2013, A): plugging estimated probabilities into Kelly over-bets, and a shrinkage
  factor improves out-of-sample growth. https://pubsonline.informs.org/doi/10.1287/deca.2013.0271
- **Uhrin, Šourek, Hubáček & Železný** (arXiv 2107.08827, A): with uncertain probabilities, full Kelly and max-Sharpe
  were "infeasible in almost all practical scenarios." Tuned fractional Kelly was the most suitable.
  https://arxiv.org/pdf/2107.08827
- **Crane** (Sep 2026, B, not peer reviewed): gives a fraction from a stop loss E hit with probability π,
  α = 2 ln(1-E) / (ln(1-E) + ln π). https://researchers.one/articles/26.09.00001.pdf
  - **Own check:** E = 0.5, π = 0.10 gives α = 0.463 (his "46% Kelly" example). E = 0.5, π = 0.05 gives 0.376.
  - With a 2x overstated edge these halve to 0.23 and 0.19, inside his "15-23%" range.
  - Monte Carlo at -110 with a true +3% edge: P(ever falling to half the bankroll) is 0.504 at full Kelly (formula 0.5),
    0.119 at half (0.125), and 0.006 at quarter (0.008). (E2_blend_threshold.json part 4.)
- **Own test** (E2_power_kelly.json), with a true +2% edge:
  - Full Kelly on an edge overstated 2x grows at about zero; at 3x it shrinks the bankroll.
  - Quarter Kelly stays at 75%+ of the best growth up to a 3x overstatement, and only reaches zero at 4x.
- **Walsh & Joshi** (MLwA 2024, B): selecting models by calibration, not accuracy, decided whether Kelly betting made or
  lost money. Their ROI levels look implausibly high, so use the direction only. https://arxiv.org/pdf/2303.06021
- **sports-quant:** quarter Kelly with 2%-per-bet and 15%-per-day caps still drew down 66-88%, because the probability
  was biased. **Caps don't rescue a biased chance; shrinking toward the market does.**

**Stake sizes.** At -110, full Kelly is about 1.1% of bankroll per 1% of true edge (2.2% at +2%, 3.3% at +3%).

**Rule.** Quarter Kelly on the blended chance, capped at 1% of bankroll per play.

**Status** already have: the plays card uses quarter Kelly with a 1u cap, but on a 50/50 blend. Change the blend (E-11,
E-14).

#### E-23. Size correlated plays from measured correlations, not "same team" (own test + 1 independent source; high) [E2 §5.2]

**Own test** (E2_correlation.json). Correlation of the engine's own residuals: normal-scored PIT, and phi of "over the
engine median." Regulars only, 2022-23 and 2024-25 separately, with the same sign in both:

| Pair | n | Residual corr (z) | phi (over/over) | Joint-Kelly stake per bet vs single |
| --- | --- | --- | --- | --- |
| Same player: receptions x rec yds | 5,344 | 0.80 | 0.59 | about 0.62-0.66 (treat as one position) |
| QB pass yds x own receiver rec yds | 4,916 | 0.37 | 0.25 | about 0.80 |
| QB pass yds x own receiver receptions | 4,916 | 0.30 | 0.21 | about 0.83 |
| QB pass yds x opposing QB pass yds | 790 | 0.10 | 0.075 | about 0.93 |
| QB pass yds x own RB rush yds | 2,133 | -0.09 | -0.06 | 1 (a mild hedge) |
| Two receivers, same team (rec yds) | 5,815 | -0.01 | -0.01 | 1 |
| RB rush yds x own receiver rec yds | 6,250 | -0.04 | -0.02 | 1 |
| RB rush yds x opposing QB pass yds | 2,119 | -0.01 | -0.02 | 1 |

- **Independent check:** ETParlays (C), 4 seasons and about 22,000 player-weeks. QB over and WR1 over landed together
  1.35x as often as independence predicts (1.30-1.41); WR2 1.23x; **two same-team receivers 0.997x**.
  https://www.etparlays.com/nfl-prop-correlation-index
- So the "receivers on one team cannibalise each other" story isn't in the data, before or after the model.
- E2_sources.csv also lists Whitrow (A): simultaneous Kelly stakes must be solved jointly.
  https://rss.onlinelibrary.wiley.com/doi/abs/10.1111/j.1467-9876.2007.00594.x

**Application.** plays_card.py now halves any same-team, same-direction pair. Instead:
- Same player, two markets in one direction: bet only the stronger one.
- QB plus his own receiver in the same direction: x0.8 each.
- Everything else: no haircut.
- Keep a per-game cap of 2% of bankroll, and add a per-slate cap of about 10%.
- Anytime TD pairs and same-game parlays were not tested.

**Effort** S. **Status** partially have; this refines it.

#### E-24. Same-game parlays and correlation pricing [E1 F8]

**What.** SGPs are priced by a joint model, not by multiplying legs. They carry about three to four times the margin of
straight bets.

**Evidence.**
- Illinois 2025 (B, trade press reporting IGB monthly data): parlay revenue $889.9M at an 18.3% hold for the year, with
  seven months at 20% or higher. https://www.ingame.com/illinois-december-2025-sportsbook-revenue/ (October 2025 detail:
  https://www.ingame.com/illinois-october-2025-sportsbook-revenue/)
- Straight-bet hold on -110 markets is about 4.5%. This week's two-way yardage props carried a median overround of
  6.5-6.9% (own data, E1_skew_lines.py B3).
- DraftKings priced SGPs with a separate engine (SportCast) from its props (Swish), around 2022-23 (Earnings+More, B).
- E2's own data (E-23): the residual correlation between a QB's passing yards and his receiver's receiving yards is 0.37
  (phi 0.25 on over/under the median), and receptions with receiving yards for the same player is 0.80. E1 summarises
  cross-team pairs as "about 0". (Editor: E-23 has 0.10 for opposing QBs; see C8.)

**Formula** (E1's own inference, standard). The fair joint chance of two overs, with fair chances pA and pB and residual
correlation rho, is P(A and B) = BVN(Phi^-1(pA), Phi^-1(pB); rho).
- BVN is the bivariate normal CDF (scipy.stats.multivariate_normal), and Phi^-1 is the inverse standard normal CDF.
- Then compare that joint chance with the SGP's offered price.
- Example: pA = pB = 0.5 and rho = 0.37 give a joint of 0.31, against 0.25 if independent. A fair SGP price would be
  about +220, not +300.

**Confidence.** High that SGP margins are large. Medium on the copula approximation for yardage pairs (E2's numbers are
measured).

**Application.** If the owner sends an SGP, the system can show each leg's chance and the joint chance from E-23's
correlations, and say whether the legs move together. No price talk. Pikkit notes that SGPs have no CLV
(E2_sources.csv).

**Effort** S-M. **Status** new (the audit's weakness 6).

#### E-25. Bankroll and variance (own test; high) [E2 §6]

**Own test** (E2_power_kelly.json, 20,000 simulated runs): flat 1% stakes, 300 bets at -110, true +3% edge.
- Mean result +9.0 units, but a 30% chance of being behind.
- 10th to 90th percentile: -11.7 to +30.3 units.
- Median worst drawdown 15 units; 90th percentile 26 units.
- A 25% chance of a drawdown of 20+ units.

**Rules that follow.**
- Re-size the unit from the current bankroll once a week, not daily, so one Sunday's correlated slate doesn't compound.
- Judge the system on CLV and calibration, not on a season's P&L.
- Pause on a CLV signal (mean CLV below 0 with t < -2 after 100+ bets), not on a drawdown alone. A 20-unit drawdown
  happens to a real +3% edge one time in four.
- Related method sources in E2_sources.csv (B): Pinnacle's tipster-record t-test and Bayes-factor articles.
  https://www.pinnacle.com/betting-resources/en/betting-strategy/how-to-test-the-credibility-of-a-tipsters-record/k2s22nq86vuu67ba ;
  https://www.pinnacle.bet/betting-resources/en/educational/part-one-using-bayes-factor-to-assess-betting-skill/w9cjufmsghqdwkwj

**Status** new.

### Theme 8. Tools and practitioner practice (Q12)

#### E-26. What serious prop bettors use that this system could borrow [E2 §7, plus tools named in E1]

| Practice or tool | Who (grade) | This system | Borrow? |
| --- | --- | --- | --- |
| Model every prop, bet only where your number differs from the board | Peabody (B) | Has the model; prices a slate via research/plays_run.py | Already have |
| Simulate to the median and price alt lines from the distribution | Unabated props simulator (B, https://unabated.com/tools/core/props-simulator); Unabated "biggest mistake" (B) | Full simulated distribution | Already have (alt-line exposure is E-7) |
| No-vig consensus anchored on sharp books | Unabated line, OddsJam (C, https://intercom.help/actech/en/articles/17241980-oddsjam-positive-ev-betting-strategy-sharp-money-and-tool-breakdown), Data Golf (B), Chanchani (B) | Power de-vig, median across quotes | Add sharp-book weighting (Pinnacle > others) when quotes exist; E-1 / E-2 own the de-vig and ordering |
| Price shopping across many books and exchanges | Unabated "3 easy steps" (B, https://unabated.com/post/profitable-prop-betting-in-3-easy-steps); everyone | Best named price | Already have; add exchanges (ProphetX 2% of winnings, Novig 0 pre-game; C) |
| Bet tracker with CLV against a no-vig close | Pikkit (B, https://pikkit.com/closing-line-value) | research/bets_log.csv has closing columns, all empty | **Add the closing capture and CLV report (E-20)** |
| Market-implied projection (back out the mean from the book's median line) | Unabated (B) | None | Add: invert the fair chance at the line through the engine's shape to get a "market mean," and show model mean vs market mean in the analytics panel (data, no EV words; owner OK, C10) |
| Learn how much to trust the model from line moves | sports-quant (A), Data Golf (B), Buchdahl (B) | None | **Add (E-12)** |
| Hold back or delay bets to protect limits | Peabody (B) | n/a | Owner's call; track limits (E-21) |
| Pick'em apps | PropsEdge, Upside (C): per-leg break-even about 54-58% (about -119 per leg on PrizePicks) | Excluded from pricing | Keep excluded from the card; at 54%+ per leg they need a bigger gap than -110 books (E-3, C5) |

Exchange fee sources (C, affiliate reviews): https://www.sharpfootballanalysis.com/prediction-markets/prophetx/ ;
https://www.oddsshopper.com/articles/prediction-markets/prophetx-vs-novig ; https://predictionmarketspicks.com/nfl/novig
(the last also says Novig and Kalshi prices for the same prop can differ by several points). Pikkit's lack of a
Pinnacle-de-vig CLV option is noted in a review (C): https://www.pinnacleoddsdropper.com/blog/pikkit-pro-review

**Code and data tools named in E1:**
- The implied R package (A): de-vig methods incl. Shin, power, odds ratio and OO-EPC. Cached in
  research/data_cache/E1_implied_pkg.
- betlab-portfolio and mbm-nfl `props_market.py` (B): ladder cleaning and shape fitting (E-7). Cached in
  research/data_cache/E1_github_ladders.
- dkaps6/imtiredofthis (B): alt-line anchor study and script. Cached in research/data_cache/E1_alt_ladder_code.
- Kalshi public market-data endpoints (no login; A1).
- scipy.stats.multivariate_normal for the SGP joint chance (E-24).

---

## C. Contradictions between the parts

Each item says which evidence is stronger. "Settled" means the code, a cached primary file or E1's own later script
decides it. The merge resolved those by reading the file named; nothing was re-run.

| # | Topic | E1 says | E2 says | Stronger evidence | Settled? |
| --- | --- | --- | --- | --- | --- |
| C1 | Plays-card de-vig method | F3 status: "plays_card.py uses multiplicative only (per E2's description)" | §7: "Power devig, median across quotes" | **The code.** research/plays_card.py docstring line 9 ("power-method de-vig of each two-way quote, median across quotes") and lines 65-69 (median of `fair_over_power`). E2 is right. | Settled |
| C2 | Which market the sports-quant +1.06-point day-ahead drift is from | F2: "NBA points props on Kalshi" | §2.1 / §1.3: NBA game markets (moneylines) on Kalshi | **The cached paper** (research/data_cache/E2_sports_quant/paper.md). The abstract, Section 6 and the Section 9 table give +1.06 (CI +0.72 to +1.40) for the "Ensemble, Kalshi T-24h" game-market strategy. Its props result is the separate weight 0.022 (SE 0.047). E2 is right. | Settled |
| C3 | Points of chance per reception (and per receiving yard) | F5: one whole catch at the median = 30 points at k = 1, 20/19/17/16/14 at k = 2-6. "A3's '10 points per catch' was an artifact"; receiving yards 1.26 (30-50), 1.03 (50-70) | §4.2: "about 10 points per reception across an integer" and "1.0-1.3 points per receiving yard at 50-70 yard lines" (citing E1_skew_lines.json) | **E1 F5** (E1_ladder_atd.py C2 replaced A3). E2 quoted the superseded A3 number and merged two receiving-yard bands. Use E-6's table for CLV line translation. | Settled |
| C4 | When to bet | F2: the best windows are early in the week (soft lines, low limits) and right after confirmed news | §2.1: early betting pays only if the edge is information the market hasn't priced. Until the CLV log shows it, price Saturday morning and at inactives. | **E2's default.** sports-quant (A): day-ahead bets beat the close, but by less than fees (NBA exchange game markets). Peabody (B) now sees less value in openers. E1's window is an application, not a measured result. No source measured NFL props directly. Both parts agree on "right after confirmed news" and on logging the time, so the CLV log (E-19) will decide. | Open (testable) |
| C5 | Does the 60% YES clear pick'em break-evens? | F9: 60% is above every pick'em break-even (53.5-57.7%), so a calibrated YES clears it (but the record at real lines is unproven) | §8.3: a 60% model chance against a 50/50 market blends to 52.5%; §7: keep pick'em excluded from pricing | **E2 for any play decision.** The weight evidence (E-10: sports-quant A, repo README) says the model earns little weight against the market, and E1 itself flags the engine as unproven at real lines (E-5). E1's arithmetic holds only if the raw 60% is calibrated at real lines. Both agree that showing each leg's chance is plain data. | Open until the log exists |
| C6 | Fair chance from one-way ATD quotes | F7 / F11: use the exchange mid, else p/1.08, else the board fit | §8 inputs: "One-sided quotes give no fair chance"; rule 4: no ATD plays until two-way exchange prices | Different uses. **E1's /1.08** has two independent data sets behind it (SDHQ B, 1,484 player-games; own 91 quotes, descriptive): medium confidence, and the SDHQ by-price table shows it isn't flat. That's fine for display and research, **but E2's rule stands for plays**. | Reconciled by use |
| C7 | Building the market consensus | F1 / F11: exchange mid > Pinnacle > median of the rest, with DK / MGM / Caesars counted as one vote and bet365 left out | §8 inputs: power de-vig, median across named books, exchange mid preferred; §7: add Pinnacle weighting | **E1 is more specific.** The shared-supplier evidence is ETR B 2023, Earnings+More B and both sides' court filings B. "bet365 weakest" rests on Upside (C), and the rankings themselves are low confidence. Not a conflict of fact; E1's ordering refines E2's median. | Reconciled |
| C8 | Cross-team correlation | F8: "across teams about 0" | §5.2 table: QB pass yds x opposing QB pass yds 0.10 (phi 0.075, stake x0.93); RB rush x opposing QB -0.01 | **E2's measured table** (E2_correlation.py). E1 rounded. The opposing-QB pair is small but not zero. | Settled |
| C9 | Pick'em multipliers | F9: Underdog 3.5x (2) / 6.5x (3) since Feb 20, 2026; PrizePicks Power 6x for 3 picks (tables vary) | E2_sources.csv PropsEdge row: "3-pick 58.5% (PrizePicks) or 55.0% (Underdog 6x)" | **E1 for Underdog** (dated change, Underdog's own post seen via search, A for the fact). For the PrizePicks 3-pick tier, both parts' sources are C and disagree (6x vs 5x; propellerpicks notes "other sources list 5x for 3 picks"). Read the slip. E2's text uses only the 54-58% range, which holds either way. | Partly settled |
| C10 | Owner rule vs market numbers in the reply | Header: "None of it is for the reply text." But implement #2 targets the `nfl/props.py` report, F4(c) says to tell the owner the average overstates an over, and F9 reports slip legs: all "plain data, not price talk" | Owner note: phrase as "the model's chance vs the market's chance" with no EV words; "flagged for the final report, not resolved here" | **Not an evidence question:** it's the owner's call under CLAUDE.md ("No EV, no +EV, no price or value talk"). Until then, market-derived numbers stay on the research card (implement items 13-14 are marked "Owner OK"). | Owner decision |

**Grade differences (not disagreements of fact).**
- Unabated, "The biggest mistake you're making when betting NFL player props": graded C in E1 (vendor, anecdotal) and B
  in E2. E_sources.csv keeps B with E1's note appended. The specific claim that Pinnacle outsources props to Swish stays
  C (E-1).
- Kalshi taker fee formula: C in E1 (fee guides; "check Kalshi's own schedule"), but cited from sports-quant (A) in E2.
  sports-quant's pre-registered rule states Kalshi taker fees of 0.07 x P x (1 - P) per contract, rounded up per order.
  Same formula; the A source is the stronger.
- LFG Sports: C in both. E1 notes its numbers came from a search summary only. The two parts quote different details
  from it (E-15, E-16), and they don't conflict.

---

## How this track answers the audit questions

- **Q2: current prop odds feed and the sharpest books.**
  - The feed choice is A1's.
  - On sharpness: there's no reproducible 2026 ranking. Exchanges (Kalshi, Novig, ProphetX), Pinnacle and FanDuel are
    the best references, and the DK / MGM / Caesars cluster may count as one opinion (E-1).
  - Kalshi's public endpoints are the cheapest sharp reference for ATD and "X+".
  - De-vig with power. The method barely matters at normal prices (E-2).
  - The Odds API free tier costs about 84 credits per Sunday snapshot of six prop markets (E-12).
- **Q5: mean vs median, and alt lines.**
  - Lines sit near the median. The engine mean runs 6-8 yards above its median, and the house record's mean-type
    stand-in flatters the engine, so add a median-type record (E-5).
  - Translating a chance between lines uses the slopes in E-6.
  - The engine's quantiles price receiving-yards and receptions alt lines well. Passing 300+ runs high, feature-back
    RB 50+ runs low, and QB rushing tails are unreliable (E-7).
- **Q9: blending with the market.**
  - Public-data models earn about 0 weight against liquid closes, and about 0.5 for specialist models in thin markets.
    NFL props are unmeasured (E-10).
  - The 50/50 card blend assumes parity with the market (E-11).
  - Start at 0.25 in log-odds (E-13, E-14). Learn w from the close-minus-bet-time slope on about 200 logged priced props
    (E-12).
- **Q10: missing markets.**
  - No source measures softness by market type.
  - Peabody (B) says less-liquid and occasional markets are softer, and holds are higher on obscure markets (C).
  - P3's count markets beat naive baselines at the stand-in line.
  - Longest-X needs testing before exposure, and kickers look like team-total risk (E-9).
- **Q11: injury and news timing.**
  - Props post Tuesday-Thursday, limits grow toward kickoff, and moves are informative (E-15, E-16).
  - nflverse gets the Friday report on Saturday at about 2-3 a.m. ET, and never sees inactives before kickoff (E-17).
  - Acting Friday costs about 0.6-1.0 points on average, and 1.9-2.7 points when the teammate sat. A weighted-Questionable
    rule cuts that and passes both directions, with the joint test pending (E-18).
  - Own-prop DNPs are voided at FanDuel and DraftKings (E-18).
- **Q12: what practitioners with records do.**
  - Model every prop and bet only the differences.
  - Simulate to the median.
  - Anchor a no-vig consensus on sharp books, and shop prices across books and exchanges.
  - Track CLV against a no-vig close (E-19, E-20).
  - Stake fractional Kelly on a shrunk chance (E-22), sized from measured correlations (E-23).
  - Expect limits at retail books, and route to exchanges (E-21).
  - Table in E-26.

---

## Open questions (combined)

**Market reference**
1. **Which book is sharpest on NFL props in 2026?** (E1)
   - No reproducible evidence. The vendor tests (Upside, PropLine) disagree, and Chanchani's reproducible study is from
     the 2023 season, with no exchanges.
   - Needs about a season of time-stamped closes across books (an EndzoneAPI or PropLine pull; see A1).
2. **What is the market's own error on NFL props?** (E2)
   - Unknown: week 12 had no prop with two named books at the same line.
   - Needs a closing capture across 3+ books, from the odds feed A1 is evaluating.
3. **Who supplies DraftKings', BetMGM's and Caesars' props in 2026?** (E1) Unconfirmed. 2022-23 sources say Swish, and
   ETR says the three share one source.
4. **Do exchanges (ProphetX, Novig, Kalshi) restrict winning accounts, and how deep are their NFL prop books?** (E2)
   - No source found.
   - Fees came only from affiliate reviews (C), apart from the Kalshi formula (sports-quant, A).

**Timing and line moves**
5. **Do NFL prop closes beat openers, and by how much?** (E2)
   - One C-grade vendor sample (LFG) and A-grade evidence from exchange game markets point to yes.
   - No independent NFL-props study was found. The first weeks of the CLV log answer it for this slate.
6. **Is SDHQ's "results follow the move" graded at the open or the close?** (E1) Unclear in its README.
   - If at the close, the close under-reacts and there is a momentum signal.
   - If at the open, it simply confirms the close is sharper.
7. **How fast do US books reprice teammates' props after inactives?** (E2) Only unsourced claims (C): 5-15 minutes for
   stars, 30-90 minutes for depth players. Logging the quotes at inactives would measure it.
8. **When to bet: early week or Saturday/inactives?** (C4) The CLV log's split by time placed decides it.

**Engine against markets**
9. **Alt-line margins** (E1). How much more margin a book's alt ladder carries than its main line wasn't measured (no
   ladder data). Testable with one week of The Odds API `_alternate` markets.
10. **Do the engine's passing-300+ and RB-50+ biases hold against market ladders?** (E1) Unknown (no ladder or Kalshi
    history). Recheck after round 2's QB spread is folded into a rebuilt validation file.
11. **The ATD margin by price** (E1). The SDHQ table hints that short-priced favourites (-149 to +100) are the most
    overpriced (54% implied, 44% scored, n = 229), the reverse of the usual longshot bias. That's one season,
    unconfirmed.
12. **What is the TD model's weight against two-way exchange TD prices?** (E2) Not testable without TD "No" prices.
13. **Does the weighted-Questionable rule (E-18) survive the joint drop-one with f_snap?** (E2) Not run. It's cheap to
    run in the nfl_joint2.py style.

**Pick'em**
14. **PrizePicks Arena payouts: fixed or pool-dependent?** (E1) The sources conflict, and so does the 3-pick Power tier
    (C9).

**Evaluation**
15. **CLV vs long-run ROI across bettors** (E2).
    - No peer-reviewed cross-bettor study was found. The best evidence is single-strategy (Buchdahl, Kaunitz,
      sports-quant, Data Golf).
    - The MGC data show books act as if CLV predicts profit.
16. **Owner rule** (C10). May the reply show the market's fair chance or a "market mean" as plain data? That's the
    owner's decision.

## Time-sensitive (combined)

- **Pick'em.**
  - Underdog's 3.5x / 6.5x payouts: in place since Feb 20, 2026, and could change.
  - PrizePicks Arena (peer-to-peer) format: since Aug 2025. State availability is changing.
- **Exchange legality.** Kalshi and Polymarket legality is moving state by state, and the exchange reference in E-1
  depends on it. A1 lists the Nov 2026 rulings:
  - a NY injunction hearing in early Jan 2027;
  - the 4th Circuit in Maryland on Nov 18, 2026;
  - a CFTC proposed rule on Oct 9, 2026.
- **Exchange fees change often.** All as of Nov 2026, per reviews:
  - Kalshi taker fee 0.07·P·(1-P) per contract. The schedule was reported effective July 2026; check the maker fees on
    NFL series.
  - ProphetX: 2% of net winnings on straights.
  - Novig: no pre-game fee.
- **Vendor sharpness rankings** are rolling 30-day or season windows. Recheck before using them as weights.
- **Football-data.co.uk** says its Pinnacle prices after Jul 23, 2025 are "systematically out of date." Don't use them
  for any Pinnacle test after that date.
- **Massachusetts limit-disclosure rule:** advanced Dec 2025. A 2026 effective date (reported as June 1, 2026) wasn't
  confirmed from a primary source.
- **The Odds API free tier:** 500 credits a month, about 84 per Sunday snapshot of six prop markets (a developer's
  estimate). Check before building on it.
- **nflverse injury refresh time** (07:00 UTC daily) comes from the 2026-09-16 workflow list. If nflverse changes it,
  the Saturday pricing time in E-16 / E-14 moves with it.
- **One-slate numbers.** These are all from week 12 and are descriptive:
  - E2: the gap SD of 10 points and the 57 props. Re-run E2_disagreement.py and E2_blend_threshold.py on each new
    priced slate.
  - E1: the 271 captured lines and the 91 ATD book quotes.

## Search log and provenance

- **E1:** 42 WebSearch calls. A 43rd was refused because the shared workflow budget (about 200 calls) was used up at
  that point.
  - The earlier, cut-off attempt left no search record. Its two backtests (E1_devig_nfl, E1_skew_lines) and caches were
    kept.
  - Not done because of the cap:
    - a second read of the lfgsports.ai page (its numbers are from the search summary only);
    - a second source for Peabody's "a quarter of his bets" quote;
    - a 2026 source naming DraftKings', BetMGM's and Caesars' prop supplier.
  - Deep reads:
    - implied package vignette
    - Sports Data HQ README
    - betlab and mbm-nfl `props_market.py`
    - dkaps6 alt-line results doc and script
    - Kicker-Analysis README
    - Chanchani page source (E2's cache)
    - Unabated "biggest mistake"
    - ETR ecosystem article
    - Earnings+More
    - Buchdahl NBA efficiency study
    - Upside sharpness weights
    - Underdog payouts
    - PrizePicks payouts and Arena
    - Swish lawsuits
    - Peabody interviews
    - Clarke 2017 and Štrumbelj 2014 abstracts
    - Kalshi fee guides
- **E2:** 47 WebSearch calls, none refused. The earlier attempt's three backtests (E2_disagreement, E2_correlation,
  E2_power_kelly) were re-read and kept. New in E2: E2_blend_threshold and E2_news_timing.
  - Caches: research/data_cache/E2_sports_quant, E2_shaan_props, E2_nflverse_workflows, E2_beatthebookie.
- **This merge:** no web searches, and no scripts re-run. To settle C1 and C2 it read two files:
  - research/plays_card.py (lines 9, 11, 16, 28, 65-71);
  - research/data_cache/E2_sports_quant/paper.md (abstract; Sections 6 and 9).
- Every "own data" / "own test" number reproduces with `python -I research/backtests/<name>.py` from the repo root.
