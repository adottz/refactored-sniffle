# pickcheck

Give it a pick. It answers **YES or NO** and shows the data behind the answer: the team or player numbers, the model's
projection, the chance the pick wins, and how that model has done on past seasons it never saw.

```
python -m pickcheck "Lions -3 vs Bears"
python -m pickcheck "Jalen Brunson over 26.5 points"
python -m pickcheck "Arsenal v Man City BTTS yes"
python -m pickcheck "nhl Maple Leafs ML"
python -m pickcheck "Ja'Marr Chase anytime TD"
```

## The rule

**YES = the books and the model both give the pick's side 55%+ (pushes set aside), and every check passes.** With no
price to compare, the model alone needs 60%+. Anything else is NO. The number shown is the **real chance**: three parts the
books' no-vig chance, one part the model (Dec 22, 2026; see "The big rebuild" below for the record behind both).

A check fails (automatic NO) when something the projection depends on isn't true: the player is Out or Doubtful
on the official injury report, the listed starting QB is Out, the game has already started.

The verdict is about whether the pick hits, not about the price. A YES on a heavy favorite's moneyline still says
nothing about whether -400 is worth paying.

## What the data found (every number is out of sample: each game predicted only from earlier games)

| Market | Test | Result |
| --- | --- | --- |
| NFL spreads | 2018-2025, vs closing lines | Coin flip. When the team-data model disagreed with the closing spread by 3+ points, its side covered **48.0% of 769 games**. |
| NFL totals | same | Model 3+ points off the closing total: 50.7% of 738. |
| NFL moneyline | 2022-2025 | Calibrated: said 60-65% → won 65.6%; 65-70% → 71.3%; 70-80% → 75.6%; 80%+ → 90.7%. |
| NBA spreads / totals | 2022-23 to 2025-26, 4,230 games with lines | Model 3+ off the spread: 50.8% of 1,859; 5+ off the total: 49.1% of 1,646. |
| NBA moneyline | 4,926 games | Said 60-65% → won 63.8%; 65-70% → 69.4%; 70-80% → 77.5%; 80%+ → 86.9%. |
| NHL moneyline | 2024-25 to 2026-27, 3,023 games | Said 60-65% → 60.6%; 65-70% → 70.4%; 70-80% → 76.2%. |
| MLB moneyline | calibrated on 2025, tested on 2026 (2,430 games) | Said 55-60% → won 56.8%; 60-65% → 63.8%. Totals: no skill over a flat rate (no park/weather/bullpen yet), so they come out near 50%. |
| NHL anytime goal | 107,424 skater-games | Brier 0.120 vs 0.129 for a flat rate; within ~1 point in every band of 1,000+. |
| Soccer 1X2 / totals | 23,659 matches, 22 leagues, 2023-24 to 2026-27, vs closing prices | The best blend puts **0% weight** on the team-data model. When it disagreed with the closing price by 8+ points (1,952 matches) it gave its side 51%, the market 40%, and it happened **36%**. |
| NBA props | 2025-26, 16,025 player-games | Brier ~0.24 vs 0.25 coin flip at a stand-in line (the player's season average). Small edge; book lines are sharper than averages. |
| NFL props | 2022-2025 | Anytime TD: Brier 0.156 vs 0.170 flat (15,827 player-games). Yardage: Brier 0.228-0.239 at stand-in lines. |

What that means:

1. **Spreads and totals at the book's number are coin flips.** Public team data does not beat closing lines in the
   NFL, NBA or soccer. The book's line is the most predictive single number there is, so for game markets the final
   chance blends the model with the line using weights fit on past seasons. That weight comes out near zero for the
   model in every sport tested, and the report shows the model's own read next to it either way.
2. **Win probabilities are reliable.** When the data says a team wins 70% of the time, it wins about 70%.
3. **Props carry more uncertainty.** There's no free history of book prop lines, so prop models are tested
   against the player's own average as a stand-in line. Treat their hit-rate tables as a ceiling.

## Weather, DVP and the analytics panel (added Nov 27, 2026)

| Idea | Test | Result | Used? |
| --- | --- | --- | --- |
| Wind 10-19 mph, NFL totals | outdoor games 2006-2025 vs the closing total | Unders 55.3% of 1,133 games vs 47.9% in calm games; better out-of-sample in 3 of 3 splits | Yes: total -1.9 |
| Wind 20+ mph | same | Overs 52.5%: already priced | No |
| Wind 15+ mph, passing / receiving yards | 2022-2025 vs the yardage engine | Passing 13% under projection (103 QB-games, every season); receiving 11% under (weaker year to year) | Yes: x0.92 / x0.93 |
| Rain at kickoff, NFL totals | 2014-2025 | Unders 58% (67 games) and 76% (63 games) in two eras vs 51% dry; passing yards 10% under | Yes, only within 6 hours of kickoff at 70%+ |
| Snow | 2014-2025 | Flips between eras (tiny samples) | No |
| NBA defense vs position (DVP) | 2024-25 and 2025-26, actual minutes held fixed | Helps points, rebounds, assists, but only at ~20% strength; nothing for threes or blocks | Yes, at tested strength |
| NBA pace | same | Helps rebounds, assists, steals, turnovers | Yes |
| NBA home / back-to-back per player | same | Mixed, sometimes worse | No (shown in the panel) |
| NFL defense vs position (WR/TE/RB) | 2022-23 fit, 2024-25 test | Worse for WRs and RB receptions, flat elsewhere | No (shown, labeled) |

Every NFL and NBA prop now shows an **Analytics** panel: usage (target/air-yards/snap/red-zone share in the NFL; FGA, 3PA,
FTA, assists per 36 and the minutes trend in the NBA), efficiency, defense vs position with rank, pace, opponent run/pass
defense, implied team points, home/away and back-to-back splits, recent meetings, consistency (std dev, range), and the line
against his average and median ("line on the median" is flagged as the coin-flip zone).

**News:** confirmed news goes in as an override (`--out`, `--minutes`, `--qb`, with `--source`); every override is logged in
`logs/overrides.jsonl` with the verdict, so news-driven changes can be graded once there are enough of them.

## Research round: 15 prop ideas that held up (Nov 27, 2026)

Ideas came from betting-model write-ups, fantasy analytics sites, sports-science papers and the nflverse data
dictionaries. Each was rebuilt from data available before the game, fit on one season (pair) and scored on the other,
in both directions. To count, it had to help in **both** directions **and** keep helping when fit together with the
other survivors (drop-one test). Scripts: `research/`.

| # | Sport | Idea | Market | Out-of-sample evidence (both directions) |
| --- | --- | --- | --- | --- |
| 1 | NBA | First game back after missing 3+ games: about -3.2 minutes (second game -0.9) | minutes | minutes error on those games 6.1 -> 5.6-5.7 |
| 2 | NBA | Moved into the starting lineup +2.3 min; moved to the bench -2.7 min | minutes | drop-one positive both ways |
| 3 | NBA | Last game was a 20+ point blowout: give back ~11% of the minutes it cut | minutes | drop-one positive both ways |
| 4 | NBA | Player-specific minutes spread (some players' minutes are steadier) | all | log-likelihood of minutes improved |
| 5 | NBA | Shot-attempt volume trend (last 5 vs last 25 games, per minute) | points | +9.9 / +11.1 (it absorbed "recent scoring form") |
| 6 | NBA | 3-point-attempt volume trend | threes | +3.4 / +3.1 |
| 7 | NBA | Recent assist form (last-5 assist rate) | assists | +16.4 / +9.9 |
| 8 | NBA | Depleted opponent (its missing players' on/off value) | points, rebounds | +2.8 / +1.1, +1.3 / +1.1 |
| 9 | NFL | Snap-share trend (last 2 games vs season) | rec yards, receptions, rush yards | +10 / +11, +10 / +8, +15 / +21 |
| 10 | NFL | Vacated targets (regulars with 12%+ share out) | rec yards, receptions | +9 / +9, +10 / +10 |
| 11 | NFL | Vacated carries (backs with 20%+ of carries out) | rush yards | +4.8 / +5.2 with the others in (+12 alone) |
| 12 | NFL | Opponent blitz rate (FTN charting) | pass yards | +7 / +4 |
| 13 | NFL | Team play-action rate (FTN charting) | pass yards | +3.5 / +4.7 |
| 14 | NFL | QB change (new starter vs last game: fewer yards than projected) | pass yards | +7.4 / +12.4 |
| 15 | NFL | Team no-huddle rate (fewer passing yards than projected) | pass yards | +4.7 / +1.5 |

Round 2 (Nov 29) added coming off a bye (rush yards), the QB's own spread (pass yards) and the totals shape; see below.

Gains are x10,000 in log-likelihood (NBA rates) or Brier at the stand-in line (NFL). All 15 are live in the prop
checks and listed in each report ("Projected minutes", "Rate adjustments (tested)", "Tested adjustments").

**Tested and dropped:** NFL: WOPR / air-yards share, depth of target, NGS separation, YAC over expected, rush yards
over expected, completion % over expected, time to throw, pass rate over expected (team and opponent), defenders in the
box, catchable-ball rate, man coverage, cold weather, divisional games, prime time, big plays allowed, opponent EPA
allowed, injury counts (DBs, pass rushers, linemen), receiver drop / catchable / contested / created-catch rates,
motion, screens, RPO rate, opponent pass rushers, short week, indoor and the QB's targets out (both only held up next to
a pressure feature that has no 2026 data), stacked boxes and recent rushing form (absorbed by vacated carries).
Opponent pressure rate is genuinely predictive (+15 / +23) but the data that measures it stops at 2025, and the
play-by-play proxy (QB hits + sacks) failed. NBA: opponent 3PA / FTA / assists / FG% allowed, rebound chances,
teammates' hot shooting and vacated assists (dropped in the joint test), vacated shots and rebounds, home court,
altitude, rest, 3 games in 4 nights, opponent on a back-to-back, foul-prone players, revenge games, size mismatch and
rebound competition (the old framework's C87 / C91 / C96), and the threes attempts x make-rate breakdown.

Two traps found and fixed during testing: a selection leak (Next Gen Stats lists a player only in weeks he met a volume
minimum, which made "stacked boxes" look like +220 until fixed to +2-7) and a step size too coarse to detect small effects.

## NFL research round 2 (Nov 29, 2026): ideas the first round never tried

Same rules as round 1. Each idea is a pre-game number built only from earlier weeks. It's fit on 2022-23 and scored on
2024-25, then the reverse. It has to help in both directions, then keep helping next to the live features (drop-one),
and be active in at least 100 player-games. Scripts: `research/nfl_tests2.py`, `research/nfl_joint2.py`,
`research/nfl_td_tests.py`, `research/nfl_dist.py`.

**Kept (live in the prop and game checks):**

| Idea | Market | Evidence (both directions) |
| --- | --- | --- |
| Coming off a bye (13+ days rest) | rushing yards | +4.3 / +4.8 alone, +2.6 / +2.5 with the others in; about +13% |
| The QB's own game-to-game variation vs the engine's (scales the spread of the distribution) | passing yards | whole-distribution score +25 / +19, Brier at off-median lines +4.3 / +6.3 |
| Total-points spread grows with the closing total (about 12.7 points at a 37 total, 13.7 at 52), smoothed key numbers | game totals | log-likelihood and alternate-total Brier better in both directions |

**Tested and dropped:**
- *Player props:* listed Questionable, did not practice or limited in practice (only one market passed alone, on 46
  games, and none survived the joint test); first game back after missing games; teammates returning (target or carry
  competition back); the opponent's defensive backs, front seven or his own linemen out weighted by snap share (round 1's
  counts failed too); his game-script sensitivity x the spread; neutral pace; the head referee; the opponent coming off a
  bye; the body clock (West/Mountain teams at a 1 PM ET road game); opponent yards after catch allowed; player-specific
  spread for receivers and backs.
- *Anytime TD:* end-zone target share, inside-the-5 share, Questionable tag, coming off a bye. The engine's inside-10
  share, overall share and team implied points already carry them.
- *Spreads and totals, against the closing line:* rest edge, bye, body clock, turnover luck (a team's turnover margin so
  far) and the referee's totals history all failed. At the market's own number, the closing line can't be beaten with this
  data, so an NFL spread or total at that number will come out near 50%. The margin's shape (a spread that grows with the
  total) didn't beat the current shape either.

**A third leak trap, caught:** the referee feature first passed for receiving yards (+2.7 / +4.3). Its league average
had been computed from every season, so it quietly carried a season-level drift. Rebuilt strictly from earlier games, it
failed (+0.7 / +0.2) and was dropped.

## Soccer upgrade (Nov 28, 2026): stat markets and Premier League player props

**Corners, cards, shots and shots on target** (match total, team total, handicap; all 22 leagues). Each league gets
for-and-against ratings, refit before every matchday. Counts are negative binomial. Fit on 2023-24 and 2024-25,
tested on 2025-26 and 2026-27 (about 8,600-9,300 matches per stat):

| Stat | Kept of the team differences | Match total Brier (league average) | Team total Brier (league average) |
| --- | --- | --- | --- |
| Corners | 70% | 0.2125 (0.2132) | 0.2107 (0.2203) |
| Cards | 55% + referee factor | 0.1880 (0.1923) | 0.2217 (0.2267) |
| Shots | 84% | 0.1969 (0.2071) | 0.1973 (0.2199) |
| Shots on target | 81% | 0.2147 (0.2196) | 0.2087 (0.2245) |

The referee factor (his earlier matches, shrunk) improved card log-likelihood on 4,048 test matches with a named
referee, so it's on. Corner totals barely beat the league average: treat a corners verdict as close to a coin flip
unless the chance is well clear of 50%. There's no line history for these markets in the data, so the model is graded on
results, not against prices.

**Premier League player props** (anytime goal, 2+ goals, to assist, goal or assist, to be carded) from the official
Fantasy Premier League API. The model is team expected goals from the match prices × his share of his team's xG / xA while
he's on the pitch (pulled toward his position) × expected minutes. Cards use his booking rate per 90 × this match's
expected cards for his team (referee and opponent) compared with his usual matches. Fit on gameweeks 3-6 of 2026-27,
tested on gameweeks 7-11 (1,519 player-games where he played):

| Market | Brier | Position average | His own hit rate | With the lineup known |
| --- | --- | --- | --- | --- |
| Anytime goal | 0.0615 | 0.0638 | 0.0644 | 0.0604 |
| 2+ goals | 0.0049 | 0.0052 | | 0.0049 |
| To assist | 0.0635 | 0.0642 | 0.0655 | 0.0621 |
| Goal or assist | 0.1034 | 0.1090 | | 0.0995 |
| To be carded | 0.1206 | 0.1226 | 0.1248 | 0.1195 |

What the test turned up:
- Forwards get about **2x the FPL assists their xA suggests**, in both halves of the season. FPL counts rebounds and won
  penalties as assists. A per-position assist scale fixes it.
- Card chances came out too spread. A tested compression (fit on the first half) fixed the bands at both ends.
- The match card context (referee, opponent) helps a little: Brier 0.1206 with it, 0.1212 without.
- Knowing the lineup helps every market, so re-run with `--lineup start|bench` once lineups are out (about an hour
  before kickoff).
- A player's own hit rate ("he's scored in 7 of 11") predicted worse than just using his position's average. The model
  beats both.
- It's one season of data, so the top bands are thin (anytime goal at 40%+: 18 player-games).

Premier League player shots and shots on target aren't modeled: FPL has no per-player shot counts, and FBref / Understat are off limits.

**La Liga player props (Nov 28-29, 2026)** use per-player box scores from Highlightly's free Football API: minutes,
started or sub, shots, shots on target, key passes, goals, assists, cards and xG. The key is a network secret on the
environment, and the free plan covers the current season. The model has the same design as the Premier League one, plus
two new markets. Shots and shots on target are the team's expected shots (on target) in this match, from the tested stats
model, x his share of them while he's on the pitch x expected minutes, as a negative binomial. Confirmed lineups are read
from Highlightly about an hour before kickoff. Walk-forward over all 134 matches so far, fit on rounds 3-7 and tested on
rounds 8-13 (1,827 player-games):

| Market | Brier | Position average | His own hit rate | With the lineup known |
| --- | --- | --- | --- | --- |
| Anytime goal | 0.0670 | 0.0707 | 0.0694 | 0.0652 |
| To assist | 0.0505 | 0.0524 | 0.0534 | 0.0511 |
| Goal or assist | 0.0999 | 0.1079 | | 0.0979 |
| Shots on target over 0.5 / 1.5 / 2.5 | 0.1528 / 0.0443 / 0.0146 | 0.1631 / 0.0487 / 0.0149 | 0.1568 / 0.0461 | 0.1466 / 0.0441 |
| Shots over 0.5 / 1.5 / 2.5 / 3.5 | 0.2109 / 0.1409 / 0.0840 / 0.0406 | 0.2283 / 0.1607 / 0.0969 / 0.0462 | 0.2173 / 0.1493 | 0.1999 / 0.1333 |
| To be carded | 0.1312 | 0.1316 | 0.1332 | 0.1309 |

- **Recalibration:** fit on the early rounds, and kept only where it improved the later ones (goal, goal or assist, shots
  on target over 0.5, shots over 0.5 / 1.5). It mainly pulls in the top end, which ran hot before.
- **Cards:** they beat the position average only by a hair.
- **No-verdict rule:** a market that ever fails to beat the position average gets no verdict.

`python -m pickcheck.soccer.highlightly --pull` keeps the box scores current. Each played match is one of the 100 daily
requests. Then `python -m pickcheck.soccer.players_hl --validate` re-runs the test. API-Football was tried first and
dropped: its free plan stops at the 2024 season.



## Market, parlay and tracking tools (Dec 14, 2026)

Live prices come from The Odds API (free plan, 500 credits a month; the key is a network secret on the environment).
One market for one game costs 1 credit and covers every US book; repeats within 20 minutes are cached and free.

| Command | What it does | Cost |
| --- | --- | --- |
| `python -m pickcheck "<pick>" --live` | Adds a live-market section: each book's line and prices, the market's no-vig chance (median of the books' own no-vig chances), off-market books, the model's gap in points (10+ flagged), the 0.25 blend, a model-vs-market ladder at the posted lines, and where each side puts the "even" line. `--exchanges` adds Kalshi/Novig-type exchange prices and a fuller ladder. | 1 credit (+1 with exchanges) |
| `python -m pickcheck.parlay "leg" "leg" "leg" --market --price=+600` | Each leg's model, market and blended chance; how legs from the same game are linked; the chance all legs hit (model / market / blend), the book's price-implied chance, and the chance without the weakest leg. Prices can be typed into a leg: `"Curry over 23.5 points @ -111/-115"`. | 1 credit a leg with `--market` |
| `python -m pickcheck.corr --sport nba --a "Player:stat" --b "Player:stat"` | The link between two same-game outcomes (also `"game:total"`, `"game MEM:spread"`). | free |
| `python -m pickcheck.scan --sport nba` (or `nfl`) | Every posted player line for today's games, model vs market at the same line: where they lean the same way, and 10+ point disagreements (warnings). Saved to `logs/scans/` for grading. | 1 credit per game per stat (cap `--max-credits`, default 12) |
| `python -m pickcheck.clv` (`--close` before games) | Did the market move toward or away from each pick logged with `--live`/`--market`, up to the close? | 1 credit per pick market with `--close` |
| `python -m pickcheck.grade --scans` / `--picks` / single pick | Grades from box scores. `--scans` prints the real-line record: model vs market vs blend at the books' own lines (Brier, log loss, calibration). | free |
| `python -m pickcheck.splits --sport nba --player "..." --stat pts --line 19.5 --without "Teammate"` | With/without teammates (current team, this season and last), opponent defense thirds, rest, venue, recent form, hit rate vs the line. Context for the write-up, not a verdict input. | free |
| `python -m pickcheck.findname "<garbled name>" [--team MEM]` | Closest current players for a voice-typed name. | free |
| `python -m pickcheck.odds ...` | The raw price table for one market (books, exchanges, ladder). | 1 credit |

**How same-game links are measured** (`pickcheck/corr.py`). Each player's stat is compared with his average over his
previous games (15 in the NBA, 8 in the NFL; a QB's average uses his starts only), and game results with the closing
total and spread. The link between two legs is the correlation of those leftovers in games where both happened, from
the pair's own shared games blended with every similar pair league-wide (same position, similar volume, same
relationship), weighted n_pair : 30. The joint chance uses a Gaussian copula (checked against the exact two-leg formula:
within 0.1 points). Typical sizes found: a QB's passing yards and his WR1's receiving yards +0.28 to +0.38; QB passing
yards and the game total +0.27; a RB's rushing yards and his team covering +0.25; two receivers on one team 0.00;
NBA teammates' points -0.08 (Brunson/Towns) to +0.11 league-wide; a player's points and the game total +0.26 to +0.32;
opposing stars' points +0.08; a player's points and threes +0.80. Outside published numbers are scarce; the direction
matches what exists (QB-WR1 strongest, NBA teammates weak or negative). Two legs on the same player's same stat
(over 23.5 and over 28.5 points) are treated as one number deciding both.

**Checked by an independent review (Dec 14).** Fixed: names must agree on the last name and first name (a shared first
name, "Aaron Rodgers" vs "Aaron Jones", no longer passes when grading or pricing); games are found by both teams'
identity and the date ("NE" used to match "Tennessee"); prices are averaged in chance space (-105 and +100 give -102,
not "-2"); the books' consensus no longer mixes in exchange quotes; a failed live pull can't cost the verdict; the same
line scanned twice is graded once. Known limits: NBA links to game totals and spreads are measured on 2024-25 and
2025-26 (the free closing-line file stops in January 2026), so this season's games don't feed those pairs; the stale
price filter checks the vig, not how old a quote is; legs whose links can't be squared with each other are rescaled
rather than solved exactly.

**First real-line look at the NBA model** (Dec 14 scan, 130 points lines, not graded yet): the model's over chance
averaged **2.8 points below** the books' no-vig chance (below on 88 of 130), about 0 for lines under 10, -3.4 for 10-20
and -5.3 for 20+. So against real lines the NBA model leans under, most of all on high scorers. Whether the model or the
market is right is what `pickcheck.grade --scans` will show as scans accumulate; until then, read a model under-lean on a
star as partly this offset. The NFL scan (33 lines) showed no clear lean; its biggest gaps were missing-news cases
(a player back in a role the data hasn't seen, a receiver just off injured reserve), which is what the warnings are for.

## Write-up data for NBA props: `--insights` (Dec 15, 2026)

`python -m pickcheck "<pick>" --insights` (or `python -m pickcheck.nba.insights "<pick>"`) adds what a detailed write-up
is built from, all knowable before tip-off (`pickcheck/nba/insights.py`):

- **Who's out:** every teammate on the official injury report (status, reason, games missed in a row) and the player's
  with/without split for each, this season first (games, average, median, hit rate vs the line, minutes, usage%, shots,
  the last games' numbers), plus "without all of them".
- **Player profile** (play-by-play): where his points come from (threes, inside 10 ft, mid-range, free throws,
  transition, spot-up jumpers as a catch-and-shoot stand-in, share assisted), threes (corner share, spot-up share), and
  his rebound mix (offensive/defensive, per 36, share of his team's).
- **Opponent defense**, season and last 10, ranked 1 = allows the most: points, defensive rating, pace, what it allows to
  his position, fast-break and transition points, paint points, shots and FG% inside 10 ft, threes and 3P% (above the
  break, corners), spot-up jumpers made and their share, free throws, assists, offensive rebounds, and for rebound props
  the opponent's own missed shots and missed threes (the rebound chances). Each metric knows which way it pushes the stat.
- **Similar players vs this opponent** this season (same position, similar average): how many cleared this line, how
  many beat their own average, the best and worst games.
- **Splits:** season, last 10, last 5, home and away with usage, and **talking points** ranked by strength x sample size,
  each tagged FOR or AGAINST the pick (both sides always shown).

Checked against the owner's two example write-ups (Dec 15): Vassell 13/25 over 11.5 at 11.9 a game, 3/4 without Fox on
13 shots, Cleveland 2nd-most points and transition points allowed over the last 10, 9.9 at home vs 14.5 on the road;
Henderson 7/7 over 2.5 rebounds without Lillard (6 and 5 in two), 3/3 without Holiday: all reproduced from our data.
Style guide: `docs/writeup_style.md`.

## NBA blowout risk from the book's spread (Dec 15, 2026)

Found by a blind test (Wendell Carter Jr. over 7.5 rebounds, Dec 14: the model said NO at 58%, he had 7 in 26 minutes
in a 32-point win). The minutes model's blowout term used the game model's own margin, pooled for starters and bench,
and came out ~0 (starters lose minutes in blowouts, the bench gains, so they cancel). `research/nba_tests8_blowout.py`
tested the book's closing spread instead, starters and bench apart, with an extra drop for starters past an 8-point
spread. Fit on one season, scored on the other, both directions (33,500 player-games with closing spreads):

| Version | Minutes MAE gain (x1000) | On games that became 20+ blowouts |
| --- | --- | --- |
| Model margin, starters/bench apart | +3.3 / +1.6 | +9.2 / +4.5 |
| Book spread, starters/bench apart | +7.9 / +7.5 | +21.8 / +26.5 |
| **Book spread + starter kink (live)** | **+8.9 / +8.3** | **+24.7 / +27.6** |

Live size: a starter loses about 0.5 minutes at a 10-point spread and 1 minute at 14.5; bench players gain about as
much. `--live` pulls the spread itself (1 more credit); `--spread "ORL -9.5"` sets it for past games or tests; without
one the game model's margin stands in and the report says so. It shades minutes, it can't foresee a 32-point night.
The props calibration was fit before this change; the shift is small (Carter's chance moved 59% -> 56% at -14.5).

## Dec 18, 2026: the first real-line record, three model changes, the Pro app

**Real-line record** (`python -m pickcheck.grade --scans`; Dec 14 scan, 158 book lines, graded from box scores):

| | Lines | Brier model | Brier market | Brier blend | Model's side when 10+ apart |
| --- | --- | --- | --- | --- | --- |
| All | 158 | 0.256 | 0.246 | 0.246 | 13 of 33 |
| NBA points | 125 | 0.258 | 0.246 | 0.248 | 7 of 23 |
| NFL (rec, rec yds, rush yds) | 33 | 0.251 | 0.244 | 0.237 | 6 of 10 |

The market was sharper than the model, and on NBA points a 10+ point disagreement went the market's way 16 times in 23.
Small sample (Brier gaps under ~0.005 are noise below several hundred lines), and that scan predates the changes below.
Every `pickcheck.scan` (and every Pro build) adds to it. The grader now breaks the record down by sport and stat.

**Model changes, each tested out of sample in both directions (fit one season, score the other, then swap):**

| Change | Gain | Where |
| --- | --- | --- |
| Minutes: WHO is missing. Missing teammates' minutes split by whether they started their last game and whether they play this player's position group (`research/nba_tests12_posmin.py`) | minutes MAE x1000 +5.5 / +8.9; +16.5 / +24.2 when 20+ teammate minutes are missing | `calibration/nba_props.json` extra.minutes (old one kept as minutes_v2) |
| Assists: opponent's assists allowed per game (A1) | +2.5 / +2.8 (log-lik x1e4/row) | `pickcheck/nba/env.py`, extra.env |
| Points: transition share x opponent's transition points allowed (P1) | +2.3 / +1.0 | same |

A missing starter's minutes push a teammate's minutes about 2.4x as much as a missing bench player's; same position adds
a bit more. A1 and P1 were first measured by an agent on a bare base (+9/+10 and +5/+3); re-tested on top of the live
model (`research/nba_tests10_onlive.py`), most of that turned out to be in DVP and pace already, so the live strengths are
small (a few percent on the mean).

**Tested and not adopted:**
- Vacated usage: do a player's per-minute numbers rise when teammates sit (`research/nba_tests11_vacated.py`)? Not for
  points, rebounds or threes, which fail one direction. Same-position vacated assists passed at +2.4/+1.7, but it was
  the best of 9 tries and wasn't re-checked with A1, so it isn't adopted. The gain from teammates sitting is in minutes,
  not per-minute rates.
- Extra weight on the existing assist opponent factor fails on the live base.
- NFL player-style x opponent-weakness interactions (`research/nfl_tests_style.py`): deep share x deep completions
  allowed, YAC x YAC allowed, QB deep share, explosive runs, short targets. None passed; the two "passes" had the wrong
  sign and the opponent number alone explained them.
- Round 3, all on top of the live models (Dec 18 afternoon):
  - Rebounding matchups (`research/nba_tests14_rebounds.py`): the opponent's offensive and defensive rebound rates,
    OREB share x opponent OREB% allowed, and position rebounds allowed. All about 0 on the live base (best +0.3 / -0.6),
    though on a bare base they look strong (+6 to +12). The live opponent factor, DVP and pace already carry them.
  - Three-point matchups (`research/nba_tests15_threes.py`): corner, spot-up and above-the-break share x the opponent's
    allowance, 3PA rate x 3PA allowed, and 3P% allowed. None passed; the best was spot-up +0.6 / +3.7, which fails one
    direction.
  - Schedule fatigue (`research/nba_tests13_fatigue.py`):
    - Back-to-backs, 3-in-4, road back-to-backs, the opponent on a back-to-back, and rest difference, for minutes and
      per-minute rates.
    - The minutes "passes" fail the joint check, and starters on back-to-backs get worse. Only bench players gain on
      night two (about +1 min), and the model nearly has it already.
    - One rate pass, 3-in-4 on threes (+2.2 / +1.3), is 1 of about 30 tests. It isn't adopted until a third season
      confirms it.

**Fixes:**
- The official NBA injury report parser read "Team" from a reason such as "Not With Team", so every page-1 player lost
  his team and the automatic injury check could miss him. It now reads the header line only, and keeps wrapped reasons
  whole. Checked: 133/133 rows, 24/24 teams.
- NFL write-up data (`pickcheck/nfl/insights.py`, built by an agent, reviewed by another):
  - a past `--date` no longer sees later games in the implied-total percentiles;
  - a stale week's own status says it is stale;
  - a QB is "with" only in games he started.
- G League / two-way players no longer get with/without splits in the NBA write-up data.

## Pickcheck Pro (Dec 18, 2026)

`app/pro/index.html` with four data files beside it, published as its own artifact (phone-first):
- `data.json`: the board, plus `nba.corr`, the same-game links the slip uses (below);
- `players.json`: every player's simulated distributions and last 15 games, for the line lab and the trends;
- `cards.json`: the write-up data per line, loaded when a player page opens;
- `shots.json`: shot charts. It holds each board player's shots this season (zones, plus the last 300 as dots), every
  defense's FG% allowed by zone with ranks, and the league's zones. All from play-by-play shot locations.

`python -m pickcheck.pro` builds all four. It costs 2 credits for every NBA game's spread/total plus 1 per stat per
game for the lines (about 38 for points, rebounds and assists on a 12-game night), and takes ~8 minutes (about 2 of
them measuring the slip's same-game links).

| Tab | What it shows |
| --- | --- |
| Tonight | the headline is how many lines have **both the model and the market at 60%+**. Below it, every line tonight on one chance scale (the model's chance for its likelier side) with a draggable bar (55-75%): how many lines clear it, how many the market agrees with, and how the model's sides at that bar have done on graded real lines. Then what changed since the last build (status changes, 5+ point moves), the both-agree list, minutes boosts and the game tiles |
| Visuals (Dec 18 night) | team-colored spotlight cards for the lines where the model and the market both say 60%+ (swipe; each with a chance ring, the simulated distribution and last-10 hits); matchup posters for every NBA and NFL game with implied points side by side; player and team heroes in team colors; **court shot charts** (his zones vs the league with made/missed dots, and the opponent's FG% allowed by zone with ranks); a defense heat grid (every metric, every team tonight); a calibration chart on Record; **share images** (a PNG card for any line or the slip, saved with the downloads capability or by pressing and holding) |
| Interactive (Dec 19) | **every chart answers a tap** (hover on a computer). The line lab's histogram is a slider: drag across it (or tap, or use the arrow keys) and the line, the bars, his last-15 dots, both chances and the summary move live; tap a bar for that outcome's share of the 40,000 games, a dot for that game's box score; the nearby-lines ladder sets the line too (keyboard as well). **Minutes what-if**: a slider from 16 below to 10 above his projected minutes scales the simulated games at the same per-minute rate (fewer minutes thin them, more add a Poisson of extra production) and shows both sides' chance with the change from the model's minutes; it's a rough guide, since the full model also moves usage and pace. Taps also open: the game behind any game-by-game bar, the lines in any column of the 60% chart (with links), his FG% and shot share in any court zone with what the opponent allows there (rank of 30), a calibration bubble, a defense heat-grid cell. New charts: **model vs market** (every line's chance of the over, model across and market up; shaded where both say 60%+; tap a dot, then open its lab) on Props and every game page; **tonight's teams** on an offense/defense map with lines joining opponents; each team's **rotation minutes** (season vs the last 5 team games, Out and Doubtful struck through); **My picks: chance vs result** (graded picks by their stated chance, won and lost rows, YES filled). Chances under 0.5% or over 99.5% read <1% and >99% |
| Layout (Dec 19) | every long page shows its headline first, with 16px text and nothing under 13px. **Sub-tabs**: player pages (Line lab, Games, Shots, Write-up), game pages (Lines, Injuries, Defense), team pages (Rotation, Last 5, Defense, Lines) and NFL (Games, Player lines). **Folds** that open on tap: what moved, minutes boosts, who gains, the injury report by game, the minutes what-if, the lab's groups and the record's tables. Props are slim rows, 40 at a time, with a List/Map switch; Tonight's games and Teams are scoreboard lists. Props went from 37 phone screens to 6, Injuries from 26 to 3 |
| Game page | the official injury report, **who gains** (teammates' minutes/points/rebounds/assists this season with vs without each out regular), both defenses side by side (season and last 10, ranked), the model-vs-market map for the game's lines, every line in the game |
| Teams | tonight's teams ranked by net rating, with the offense/defense map; each team page has its record, last 5, rotation minutes chart and table, defense profile and tonight's lines |
| Props | every posted points/rebounds/assists line: the model's and the market's chance on the leaning side, YES at 60%+, a "10+ apart" warning, projection, minutes, last-10 sparkline; filter and sort (model and market agree first), or only the lines at a bar picked on Tonight |
| Player page | the **line lab**: any stat, any line, from the player's 40,000 simulated games (with the same calibration as the CLI). Tap a side to pick it, then add it to the slip, track it, or ask Claude about it. Below: game-by-game charts (combined stats stack their parts: points, rebounds, assists), minutes, a news check (web search) and the full write-up data |
| Slip | a tray at the bottom once a leg is added (NBA from any line lab, NFL at posted lines). When NBA legs share a game, the chance all hit **counts their same-game links** (simulated together, below), with the independent number beside it; otherwise it's the product. Also: the market's chance for the same when every line is posted, the chance leg by leg, the slip without each leg, and the weakest leg (the one whose removal helps most). Each link is shown signed for the sides picked (hit together, pull apart, barely linked) with a bar. Track all legs, or ask Claude about the slip. Kept in the viewer's browser until 4 hours after each game starts |
| Ask | an analyst that uses the viewer's Claude with tools over the app's data (find a player, check any line, write-up data, game report, the board, the record, the slip); verdict first, then the write-up, Against and Flips if |
| My picks | tracked picks (the artifact's database, collection `picks`, only the owner writes): pending ones with their chance now, graded ones with the data's calls right-wrong and hits vs what the chances expected, and the chance-vs-result dot chart |
| Injuries | the report by game with who gains |
| Defense | any of 12 metrics as ranked bars for tonight's teams (season or last 10) |
| NFL | the week's games: line, implied totals, NWS weather, last-game starters, skill-player injuries, defense ranks, sourced news; player lines with their own pages |
| Record | the real-line record (Brier, calibration, by sport and stat, 10+ apart) and Claude's verdicts |
| Lab | every test on file, live or not, with both directions' gains |

**Same-game links (Dec 19).** Each build runs `slip_corr` in `pickcheck/pro.py`: for every game, the 24 lines furthest
from 50% get pairwise links from `pickcheck.corr.pair_r`, the parlay checker's measure (residual correlations from past
games, shrunk toward the pooled pairs). Any other same-game pair uses the pooled average for its relationship and stats.
They are saved in `data.json` as `nba.corr`. The slip then draws the legs together (a Gaussian copula: 60,000 draws with
a fixed seed, so a slip always shows the same number), flipping a link's sign for each under leg. On the Dec 18 board
(3,312 measured pairs in 12 games):
- **The same player's stats move together:** points and rebounds +0.27, assists and rebounds +0.21, assists and points
  +0.16.
- **Across players the links are small:** a teammate's assists and points +0.075, two teammates' points -0.02 (they
  share the shots), and every opponent pair within ±0.025.
- 19% of all pairs reach |r| 0.1 or more; the extremes were +0.55 and -0.35.

So two overs on one player lift a slip the most. Mixing an over with an under on the same player cuts it.

The first real-line check of the 60% bar (Dec 14, 125 NBA lines): the model's sides at 60%+ hit 11 of 24, when it had
said 64% on average. Lines where both the model and the market said 60%+ hadn't come up yet in that sample. The chart
on Tonight recounts this from `record.pairs` (every graded line) on every build.

NFL player lines for the next games: `--nfl-props-hours 34 --nfl-credits 10`, at 1 credit per stat per game for
passing, rushing and receiving yards and receptions. They come with write-up pages, and the next builds keep that week's
lines.

Each build also saves its scan to `logs/scans/`, so the real-line record grows. Other options:
- `--reuse-lines`: rebuild everything but the lines, at no credit cost.
- `--rerun`: the same lines with the model re-run on the newest injury report, also free.
- `--stats pts`: fewer credits.
- `--cards 0`: skip the write-up cards, which is fast.

**Daily update (since Dec 19, 2026).** A scheduled task fires at 4:07 PM ET every day into a dedicated cloud session
("Pickcheck Pro daily runner"), which has this repo attached so it can push. Each run checks credits, then grades
yesterday's lines and the pending picks in My picks. It builds that day's NBA board within the credit budget:
- points, rebounds and assists through Dec 31;
- points only from January on the free plan, unless 1,000+ credits show a paid plan;
- always 40 credits kept for pick checks in chat.

It then updates the app and pushes the day's scan, so the real-line record keeps growing. Games that tip before about
4 PM ET (weekend afternoons, Christmas) miss that day's board. Each run uses the owner's Claude plan, roughly a dollar of
usage at list prices; the odds data is the only real cost.

Republish the artifact with the same file path and all four files, with absolute paths (relative ones fail):
`files: {"data.json": "/home/user/refactored-sniffle/app/pro/data.json", "players.json": "…/players.json", "cards.json": "…/cards.json", "shots.json": "…/shots.json"}`.
Leave `capabilities` out so they stay as they are. In a fresh container, fetch the four published files first with the
Artifact tool's `read` (`paths: ["data.json", "players.json", "cards.json", "shots.json"]`) and copy them into `app/pro/`.

## Pickcheck NFL (Dec 19, 2026)

The owner asked for an NFL app with the same layout as Pickcheck Pro, for the Bears at Bills Saturday game. It is a
separate artifact, https://claude.ai/artifact/QTmN2rGfXxAfPmcdoS3kam: `app/nfl/index.html` with `data.json`,
`players.json` and `cards.json` beside it (all three gitignored). The page started as a copy of `app/pro/index.html`, so
the NBA app the daily runner republishes can't break from NFL changes. Keep the two in step by hand when a feature
should reach both.

`python -m pickcheck.pro_nfl --hours 3 --credits 8` builds it: this week's games from `pro.nfl_board` (spread, total,
implied points, NWS weather, roof, last-game QBs, the injury report, defense ranks), fresh posted lines for the games
starting within `--hours` (1 credit per stat per game for passing, rushing and receiving yards and receptions: 4 per
game), the model at every line with its 40,000 simulations captured, and the write-up cards. `--reuse-lines` re-runs the
newest saved NFL scan for free. About 4 minutes for one game.

What carries over from Pro, in NFL terms:
- **Line lab** on every player page, for the markets his position has: QB passing yards, attempts, completions,
  rushing yards and carries; RB rushing yards, carries, receiving yards and receptions; WR and TE receiving yards and
  receptions. Yardage histograms are binned (2, 5 or 10 yards a bar, edges on the line); the stepper and arrow keys move
  10 passing yards, 5 rushing or receiving yards, or 1 for counts. The model's own calibration is applied per player
  (the RB rushing-yards and carries Platt fits are the ones the model uses; the rest are raw).
- Game-by-game charts of the stat and of the volume that feeds it (targets, carries or attempts, with the projection),
  and a fold with the projection inputs, game script, opponent factor and the tested adjustments.
- Game pages with the weather and QBs, team pages with record, points for and against (ranks of 32), last 5 and the
  skill players' targets plus carries (season vs last 3), the defense board on the 8 NFL metrics (season and last 4
  games; pressure rate counts as the defense's strength), the slip, Ask (NFL tools and rules), My picks (its own
  `picks` database, sport `NFL`), the NFL real-line record and the NFL lab entries.
- Spread shown as the book's line (home -3 = favored by 3); nflverse's `spread_line` is the home margin, so the
  builder flips it.

**Same-game links, NFL (Dec 19 board, 780 pairs).** Every posted line is linked (the NBA builder's 24 most decisive
lines would leave the QBs out). A QB's passing yards and a teammate's receiving yards +0.26 on average (Allen and
Kincaid +0.39, Williams and Odunze +0.31); passing yards and a teammate's receptions +0.21; passing yards and his own
team's rushing yards -0.20 (Allen and Cook -0.33); a receiver's catches and yards +0.77; two teammates' receiving yards
about 0; opponents within ±0.06.

## Apps round 3 (Dec 20, 2026): Ask for several picks, bet cards, touchdowns, soccer, more analytics

The owner's asks: "I couldn't ask multiple things", "NFL doesn't have touchdown props", "build a soccer one too", "put
more analytics", "after each search show the betting card, then the reasoning, then all the analytics", "review each
pick you said yes or no to and improve", and "add the top five league soccer".

**Ask (all three apps; one shared module).** `app/shared/ask.js` and `app/shared/analytics.js` (with their CSS) are
injected into `app/pro`, `app/nfl` and `app/soccer` between `/* ASK-BEGIN */ ... /* ASK-END */` and
`/* AN-BEGIN */ ... /* AN-END */` by `python3 app/shared/inject.py`: edit the shared file, then run it. Each page defines
its own config above the markers (`SP`, `STATCODES`, `ASK_PH`, `askSugs()`, `rules()`, the tools, `AN`, `betArt`).
- Type one pick or a whole slip (one per line, or "and" / commas), or attach a screenshot of a bet slip (when the viewer
  allows images). A quick parse splits it into picks against the board's names; each pick then runs on Opus 5.5 at high
  effort, two at a time, with an optional news search first. New questions queue while one runs; Stop and New
  conversation are there.
- Several picks: a verdict list first (each pick's chance and YES/NO), the chance all of them hit, "Add all to slip" and
  "Track all". Each pick then opens to its **bet card** (team colors, the model's chance ring with the market's when the
  posted line matches, projection, game-by-game bars, last-10 hits), the **write-up** (VERDICT line, the case, Against,
  Flips if) and **the analytics** below. One pick shows the same without the list.
- When the model says 60%+ and the market doesn't agree, the card shows the real-line record for that situation (from
  `record.real_lines`), so a lone model YES isn't read as a sure thing.

**Three analytics on every player (and in Ask).**
- Hit-rate grid at the lab's line: last 5, 10, 20, season, vs this opponent, home, away, plus favored and underdog by the
  closing line where the log has it (NFL); this game's venue, opponent and role are outlined.
- Role and opportunity, season vs recent: NBA minutes, usage, FGA, 3PA, FTA; NFL snap share, target share, air-yards
  share, WOPR (1.5 x target share + 0.7 x air-yards share), carry share, red-zone and inside-10 looks, touchdowns, aDOT,
  yards per target, catch rate, yards per carry, yards per attempt, completion rate (ratios of sums); soccer minutes,
  xG and xA (a game and per 90), share of team xG and xA, FPL threat and creativity per 90, shots and shots on target
  per 90 and share of team shots on target (La Liga).
- What the opponent allows to his position (NBA G/F/C, NFL QB/RB/WR/TE, soccer team totals), season and recent, rank 1
  = allows the most. NFL position DVP stays display-only (it made predictions worse in testing).

**NFL anytime touchdowns.** `--td-credits` pulls `player_anytime_td` (1 credit a game). Most books post only "Yes", so
the market's chance is the Yes price divided by the median Yes+No total of the books that post both (1.10 if fewer than
three do), flagged as estimated. The model is the TD engine (`nfl/td.py`: team implied points x his share of the team's
plays inside the 10, his usage share and last season's TD share; walk-forward 2022-2025); every player page has a
touchdown lab. `--reuse-lines` now merges every saved scan with games still
to come (yards and touchdowns kept apart; a later pull of the same line wins). It used to take the newest file, which
could be the touchdown scan.

**Pickcheck Soccer** (https://claude.ai/artifact/WgVd9egFsPxxFhNdVuRz3n; `app/soccer/index.html` with `data.json`,
`players.json`, `cards.json`, gitignored). `python -m pickcheck.pro_soccer` builds it for free in about 20 seconds:
- Premier League player props (FPL data, the tested players model): anytime goal, 2+ goals, assist, goal or assist,
  carded; one gameweek at a time; FPL injury news; set-piece duties.
- La Liga player props (Highlightly box scores, the tested `players_hl` model): the same plus shots and shots on target,
  only at lines that beat the baselines in testing. No injury feed for La Liga: a player counts only if he played in one
  of his team's last 3 matches, and the page says to check the news. Keep the box scores current with
  `python -m pickcheck.soccer.highlightly --pull` (100 requests a day).
- Every match market for the Premier League, La Liga, Serie A, Bundesliga and Ligue 1 (result, double chance, goals
  over/under, both score, team goals, corners, cards; model, market and blended chances), a Form tab (last 5, goals for
  and against, both-score, 3+ goals and clean-sheet rates, home and away; season vs last 5) and each team's defensive
  ranks within its own league.
- Premier League layer (Dec 27, 2026): US books' player props with their cut taken out, shots, shots on target, tackles and keeper saves, chance if
  he starts or not, match previews (mismatches, likely elevens, missing players, referee), attack v defense by rank, score grid, table by points
  and by xG, same-match links for the slip. How it's built and what was tested: CLAUDE.md, "Pickcheck Soccer". Since then the page is edited directly.
- At first the page was the NFL page converted by `app/shared/mk_soccer.py` (`cp app/nfl/index.html app/soccer/index.html &&
  python3 app/shared/mk_soccer.py && python3 app/shared/inject.py`); every replacement must match exactly, so a failed
  one is reported instead of silently skipped. Serie A, Bundesliga and Ligue 1 player props need a paid player-stats
  source.

**The review (Dec 20).** Tracked picks: the one YES (Vinícius goal or assist, 60.5%) lost; the NO calls were right 8 times
in 13 graded (Thiago 2+ shots on target, Dec 19, is still pending: no permitted source shows his count yet). The
real-line record, 833 lines Dec 14-19 (NBA 701, NFL 132): Brier model 0.2590, market 0.2496, blend 0.2506, coin 0.2500.
The model's 60%+ side hit 48.4% (190 lines; it said 65% on average); with the market at 55%+ too, 55.0% (80); with both
at 60%+, 43.8% (32). When they disagreed, the market's side won 56.7%. Overs ran hot (NBA assists overs hit 59.8% of 179,
NFL receiving-yards overs 65.5% of 58) and the model leaned under on those, so its receiving-yards side hit 32.8%.
Every bet card now shows this per-stat record. `python -m pickcheck.grade --scans --fit` fits a logistic recalibration
(logit market, logit model, intercept), leave-one-day-out, and keeps it only if it beats the market out of sample. It
doesn't yet (NBA 0.2507 vs 0.2500; NFL 0.2779 vs 0.2436), so nothing changed in the chances; the apps show the record
instead. The YES rule (60%+) stays until the owner decides; the proposal is to require the market's agreement.

**NFL analytics, round 2 (Dec 20, afternoon).** `pickcheck/nfl_more.py` adds, from the play-by-play and FTN charting
already on disk (free, about 3 seconds; `python -m pickcheck.nfl_more` enriches the last build, and `pro_nfl` runs it
on every build):
- An Advanced stats card on every player (Matchup tab and in Ask), season with his rank at his position (minimum 25
  targets, 40 carries or 120 dropbacks to be ranked) and his last 3 games. Receivers: targets, catches and yards a game,
  YAC and YAC over expected per catch, EPA and first downs per target, deep (20+ air yards), end-zone, red-zone and
  3rd-down targets, 20+ yard catches, catchable-target, drop and contested rates, target share when leading or trailing
  by 7+. Backs: carries and yards a game, success rate, 10+ yard runs, stuff rate, EPA a carry, first downs, inside-5
  carries, the long run, carry share when leading or trailing. QBs: dropbacks, attempts and yards a game, EPA a
  dropback, CPOE, air yards an attempt, deep attempts, sack and hit rates, play-action rate, TD and INT rates,
  scrambles.
- A "By situation" hit-rate grid under the main one: dome or outdoors, division game, vs top-10 / middle / bottom-10
  pass or run defense (EPA allowed that season), short week, off a bye, cold (40°F or less), wind 15+ mph; this game's
  situation is outlined (weather from the NWS forecast on the board).
- A Matchup tab on game pages: each offense vs the other defense on plays a game, pass rate over expected, neutral pass
  rate, EPA a play, a dropback and a run, success rate, explosive plays, red-zone TD rate, 3rd-down rate and sack rate,
  ranks of 32, the better-ranked side in green. The Ask's tools return all of it.
- A League leaders board on the Teams tab: the top 10 at QB, RB, WR and TE for the main advanced stats (same volume
  minimums as the ranks), names linked to their pages when they're on today's board.
- `--no-links` builds without the slip's same-game links (minutes faster on a full slate); `--links-only` adds them to
  the last build for free (19,057 pairs for 12 games took 10 minutes).

**The YES rule, from Dec 20.** The owner left it to Claude ("whatever you want"), so YES now needs the model at 60%+
AND, when a price is known, the market at 55%+ on the same side; with no price it's the model at 60%+, flagged as model
only. On the real-line record that's the difference between 48.4% (the model's 60%+ calls alone) and 55.0% (with the
market at 55%+). Everywhere: `common.Verdict` (`MARKET_AT`, `PICKCHECK_MARKET_AT`), the apps' `verdictOf`, the Ask rules.

**Reporters (Dec 20).** A news check per game in all three apps, on the viewer's Claude with web search: what the
coaches said about the plan and rotation, players whose role changed (up or down), injuries and lineups, anything else
that changes how a team plays, each with its source and time. Send one from a game's Reporter tab or all of them from
Tonight ("Send reporters to every game", two at a time). Results stay on the device for the day and appear on the game
page, the player's Write-up tab and bet card, as a news flag on his Props row, and inside the Ask's write-up prompt.

**Results and the cold-kind check (Dec 20).** The owner asked to see how each call the apps made turned out, but
"only for the ones that are close to the actual real line, because there's no point in a -1000 pick". So:
- Only close lines count: books priced near even, the market's no-vig chance 35% to 65% (about -185 to +185). Soccer has
  no book prices here, so it's the model's chance in that range. `pickcheck.grade.CLOSE`.
- A Results tab in all three apps: each day's close lines with the side the model leaned, its chance, the market's, the
  call under today's YES rule and what happened (✓ / ✗); YES calls or every close line; then the record by kind of call
  (market-backed YES, model-only, model 60%+ with the market against, under 60%) and by stat and side, last 28 days.
- Soccer lines are graded now too: every soccer build saves its close lines (`logs/scans/soccer_*.json`); the grader
  reads FPL's gameweek data (Premier League) and the cached Highlightly box scores (La Liga). Players who didn't play are
  voided.
- The cold-kind check: a kind (sport, stat, side) with 20+ close lines whose record is clearly under 50% (the 90% upper
  bound below it) gets its YES paused: the apps and the command line say NO with the reason, until it recovers. It runs
  on every build. At the start: NFL receiving-yards unders (the model's side hit 27% of 41) and NBA assists unders (37% of
  86). On the same record, market-backed YES calls went 37-31 in the NBA (54%; the model said 65%) and 4-2 in the NFL.
- `python -m pickcheck.grade --results` prints it all and saves `calibration/kinds.json`, which the command line reads.

**Daily runner.** The scheduled task's prompt can only be changed from its own conversation. `docs/runner_prompt.md` has
the new version (adds `--fit`, the images capability for bet-slip screenshots, and the free soccer rebuild).

## Dec 22, 2026: reporters for game plans, two model corrections, better front pages

Asked for after a night when the app leaned LeBron over 5.5 rebounds (58%) and under 6.5 assists: he finished with 5 and 9.

**Reporters** (`app/shared/ask.js`) look for what the coaches said, each side's plan and role changes, not injuries, on
Opus 5.6 with web search. Saved notes (`logs/reporter/`) ship with a build.

**Two corrections to the model**, both walk-forward and both live in the scans, the apps and typed picks:

| what | where | on graded real lines (Brier, lower is better) |
|---|---|---|
| daily self-check: this season's projections against what happened, by size | `nba/selfcheck.py` | NBA .2558 -> .2542 with the lean; the books .2497 |
| the shared lean against the books, taken out per stat (prices only, no results) | `lean.py` | NFL .2592 -> .2550; the books .2451 |

The books are still sharper than the model in both sports, so a YES still needs both. YES calls on the graded lines: NBA
51-38 before, 54-40 with the corrections; NFL 24-16 before, 22-13 after (small samples). What failed: reading a player's role from the
prices on his other stats, and a separate trust weight per stat (`research/lines_results_dec22.json`). Re-run the tests with
`python research/lean_tests.py` and `python research/nba_tests16_selfcheck.py`; the first also scores the Dec 21 board's old
and new chances, saved before grading (`research/newmodel_20261221.json`).

**Commands**

- `python -m pickcheck.pro_nfl --week`: free, between game days. The coming NFL week with matchups, mismatches, weather,
  injuries and reporter notes, no player lines. It stops when saved lines still have games to come.
- The front pages lead with the YES calls ranked by how calls of that kind have done, last night's record and the game plans.

**Who's at quarterback** (`nfl/data.py expected_qb`, measured by `research/nfl_expected_qb.py` on 1,438 team-games). The last
game's leading passer starts the next one 90.5% of the time; when he and that game's starter are two players, he gets the next
start 63% of the time and the starter 20%. The schedule file's listed starter is carried forward, so it goes stale when a
quarterback changes; it's used only when it was changed for this week. The app and the CLI name both when they disagree.
In week 16 of 2026, 12 of 32 teams expected a quarterback with under half of the season's dropbacks, so the mismatch list and
the Matchup tab now rate the passing with him: Jacksonville is 9th on the season and about 27th with Quinn Ewers.

Fixed: the NFL board read the injury file without downloading it, so a fresh container showed nobody hurt.

## The big rebuild (Dec 22, 2026)

The owner gave full control of the apps for a night ("full reins, do anything, just make it better"). What changed, with what
it rests on. Everything on the pages is `app/shared/stage.js` and `stage.css` unless a file is named.

**One honest number.** The real chance is three parts books, one part model, in log-odds (`pricing.blend`). On 1,537 graded
real lines (Dec 14-20):

| the real chance said | lines | average said | hit |
|---|---|---|---|
| 50-53% | 840 | 51.3% | 50.8% |
| 53-56% | 378 | 54.4% | 50.8% |
| 56-60% | 209 | 57.7% | 59.8% |
| 60-64% | 77 | 61.6% | 57.1% |
| 64%+ | 33 | 66.4% | 63.6% |

Every row is inside its 90% range. The model alone wasn't close: where it said 70%, 50% hit. The real chance ties the books' own
number (Brier .2501 and .2497 in the NBA, .2451 both in the NFL); it doesn't beat it.

**The YES rule: the books and the model both at 55%+ on the same side.** 234 graded lines at 60.7% (NBA 99-74, NFL 43-18), against
137 at 58.4% under the old rule. It was chosen from those lines, so `research/yes_rule_tests.py` keeps scoring it on new ones,
starting with the Dec 21 board (`research/yes_rule_prereg_20261222.json`, saved before any of its games were graded).

**Every book's own number** (`books.py`). A pull already returns each book's line, so it costs nothing extra. Pick your sportsbook
once and every call shows the chance at its number. The book that sticks out isn't a bargain: 195 NBA numbers like that should
have hit 59% and hit 52% (`research/books_tests.py`).

**Late news** (`latenews.py`, `research/late_news.py`). `pro --rerun` runs the model again on the newest injury report, free, at the
lines already pulled. The books' saved number hasn't heard the news, so it's moved too: the model's own change, times how much
of the news the books couldn't have known (all of it for a surprise scratch, half for a Questionable). On 120 graded lines whose
teammate was newly out, the over hit 62% while the old number said 50%; moving it took the Brier score from .2526 to .2428. The
re-run saves its own scan, and the Results tab grades the last version shown before the game.

**Also new:** You vs the model (ten lines a day, settled by the next build), the slip builder with "run 100 nights", the in-game check
(`research/nba_live_calc.py`: fit before Dec 1, checked on about 14,000 quarter breaks since), lines run both ways for a
questionable teammate, players you follow, jerseys in team colors, a dock at the bottom.

**The nightly plan** (`python -m pickcheck.nightly`, free) reads the schedules and the credit counter and prints which board to
build, how much football to pull, when to refresh before tip-off and whether tomorrow needs a morning board. When credits are
short it drops points first: books post points near 50/50, so in 423 close points lines none ever made a YES, while every NBA
call has come from rebounds and assists.

## The app (Nov 28, 2026)

`app/index.html` is a phone-first page published as a private claude.ai artifact. It has NBA, NFL and Premier League
slates, and a line calculator for every player stat and game line: type the book's line and it gives YES/NO, the chance
and the reasons (the deciding numbers, what pushed it up or down, form against that line, what would flip it, the main
risk). Each check also shows how that model has done. It doesn't re-estimate anything in the browser: it reads
`app/board.json`, which `python -m pickcheck.board` builds with the same code as the CLI. Every player's full simulated
distribution is stored there, along with each game's score distributions, the calibrations and the backtest bands.

```
python -m pickcheck.board                  # NBA today + tomorrow, NFL next 4 days, Premier League next 4 days (~15 min, NFL is most of it)
python -m pickcheck.board --sports nba     # one sport; the others are kept from the last build
```

Then republish the artifact with the same file path and `files: {"board.json": "app/board.json"}`. "My plays" keeps
saved picks in the artifact's own database: only the owner writes, and Claude logs and grades plays there too.

## Your old NBA framework, tested on 29,622 player-games (2024-25 and 2025-26)

| Idea | What the data says |
| --- | --- |
| F22 blowout risk | Real but tiny: starters in expected 12+ point blowouts played **0.75 fewer minutes**. Not worth −15%. |
| C5 star out / injury cascade | Real, through **minutes**: starters gained **+3.0 minutes** with 50+ teammate minutes out. Per-minute scoring didn't rise (+1.8% at most). |
| Minutes projection | Ran 1.8 minutes high for bench players, 0.6 low for starters. |

The first two plus the starter/bench correction are now in the NBA prop model as one minutes adjustment. It improved
9 of 11 stats out of sample, so it's switched on. The rest of the V4.8-V5.4 "correlations" had r-values that were never computed
from data, so they're not used.

## Sports and markets

| Sport | Game markets | Player props | Data |
| --- | --- | --- | --- |
| NFL | spread, moneyline, total, team total | rec yards, receptions, rush yards, pass yards, anytime TD | nflverse play-by-play, schedules + current lines, injuries; National Weather Service forecast |
| NBA | spread, moneyline, total, team total | points, rebounds, assists, threes, steals, blocks, turnovers, PRA, P+R, P+A, R+A | sportsdataverse box scores (GitHub), official NBA injury report |
| NHL | moneyline, puck line, total, team total | anytime goal, shots on goal | NHL API box scores, MoneyPuck shot file (once a day), ledger history 2021-2025 |
| Soccer | win, draw, double chance, draw no bet, Asian handicap, total, team total, BTTS; corners, cards, shots, shots on target (match, team, handicap) | Premier League and La Liga: anytime goal, 2+ goals, to assist, goal or assist, to be carded; La Liga also shots and shots on target | football-data.co.uk (22 European leagues), Fantasy Premier League API, Highlightly (free key) |
| MLB | moneyline, run line, total, team total | not built yet (needs a game-log backtest before Opening Day) | MLB Stats API: schedules, probable pitchers, date-range pitching |

## Data rules

- Never ESPN (robots.txt blocks AI agents). sportsdataverse's open files on GitHub are fine.
- MoneyPuck: only the current-season shot file, at most once a day; credit MoneyPuck.com.
- No FBref or Understat scraping. No routing around a refusal (cdn.nba.com refuses automated reads, so it isn't used).
- One plain request at a time with an honest User-Agent; finished seasons and finished games are cached forever.

## Setup

```
pip install -r requirements.txt
python -m pickcheck "Lions -3 vs Bears" --date 2026-11-26
```

The first run downloads what it needs into `data/` (about 300 MB for NFL play-by-play, much less for the others).
Network access needs these hosts: github.com and its release-asset host, raw.githubusercontent.com,
api-web.nhle.com, statsapi.mlb.com, football-data.co.uk, fantasy.premierleague.com, soccer.highlightly.net (key as a network secret), api.weather.gov, ak-static.cms.nba.com,
peter-tanner.com (MoneyPuck's download host).

## Rebuilding the backtests

```
python -m pickcheck.nfl.backtest          # NFL game model (about 40 s)
python -m pickcheck.nba.backtest          # NBA game model
python -m pickcheck.nba.props --validate  # NBA props (about 10 min)
python -m pickcheck.nhl.backtest          # NHL games, goals, shots
python -m pickcheck.soccer.backtest       # soccer, 22 leagues (about 1 min)
python -m pickcheck.soccer.stats          # corners, cards, shots, shots on target (a few minutes)
python -m pickcheck.soccer.players --validate   # Premier League player props, walk-forward this season (seconds)
python -m pickcheck.mlb.game              # MLB game model, 2024-2026
```

Each writes its record to `pickcheck/calibration/*.json`, which the reports read.

## Layout

```
pickcheck/
  __main__.py   parse.py   report.py   common.py   teams.py   board.py (the app's data)
  nfl/   data, game (ratings + QB), check, backtest, props, yards (ledger engine), td (ledger engine)
  nba/   data (box scores, injury report), game, check, backtest, props
  nhl/   data (box scores + MoneyPuck), model + players (ledger engine), check, backtest
  soccer/ data, model (Poisson + Dixon-Coles), check, backtest, stats (corners/cards/shots), players (Premier League props),
          highlightly + players_hl (La Liga props), apifootball (unused: free plan lacks the current season)
  mlb/    data (MLB Stats API), game (runs + starting pitcher), check
  calibration/   backtest records and fitted parameters (committed)
app/             index.html (the app); board.json is built, not committed
data/            downloads and caches (not committed)
```
