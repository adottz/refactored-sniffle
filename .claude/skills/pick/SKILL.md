---
name: pick
description: The owner's whole pick routine. Use whenever the owner sends a pick or bet slip (typed, voice-typed with garbled names, or a screenshot), asks "yes or no" on a player prop, spread or total in any sport, or asks to grade past picks. Resolves the player against current rosters, runs the model at the real line and nearby lines, sends one cheap scout agent for news and prices, writes the YES/NO write-up, logs it to the app, and keeps the Mem0 record current.
---

# /pick — one pick, start to finish

CLAUDE.md has the full rules (verdict format, write-up voice, overrides, data rules). This is the routine that applies
them. Budget matters: the owner is on a phone with tight usage, so do each step once, run the model inline, and use
exactly one `scout` agent per pick (picks from the same game share one). Never launch research workflows or extra agents
unless the owner asks.

## 0. Memory (first pick of a chat only)
`mcp__Mem0__get_memories` (page_size 20) once. It holds the owner's rules, roster changes, and Claude's record by sport.
If Mem0 is down, say so in one line and carry on from CLAUDE.md.

## 1. Read the pick
- Screenshot / bet slip: copy every leg exactly (player, stat, over/under, line, price, book). A parlay is graded leg by
  leg; each leg gets its own verdict.
- Voice-typed names come out garbled ("Thai drones" = Ty Jerome). Never fix a name from memory.
- If a leg can't be read (cut off, blurry), say which one and ask about that leg only; run the rest.

## 2. Resolve the player and team (from data, not memory)
```
python -m pickcheck.findname "<name as typed>" [--sport nba|nfl]
python -m pickcheck.findname "<name as typed>" --team MEM --sport nba   # when the team/opponent is known or guessable
python -m pickcheck.findname --team MEM --sport nba                     # whole current roster
```
- Pick the candidate that fits the name, sound, team and position. If the top two are close, or the match is below
  ~0.7 with no team given, say which player you assumed in the reply ("read 'Thai drones' as Ty Jerome, MEM").
- Soccer, NHL and MLB: pickcheck's own parser matches names; if it fails, say so and ask.
- A player on a team you didn't expect: trust the data, and add it to the Mem0 roster memory (step 8).

## 3. Find the game and run the model (inline)
```
python -m pickcheck "<pick>" --parse-only            # check the read: player, stat, side, line, game
python -m pickcheck "<pick>"                          # the verdict at the owner's line
```
- Add `--sport` when the team name is ambiguous, `--date YYYY-MM-DD` when it isn't the team's next game.
- **Nearby lines:** books post different numbers, so also run one step either side of the owner's line
  (NBA points/PRA ±1, rebounds/assists/threes ±1, NFL yards ±5 (passing ±10), receptions/attempts ±1, soccer and NHL
  0.5 steps, spreads ±1, totals ±1.5). Report them as a short ladder: line → chance.
- If a run fails, report exactly what failed (player not found, no game, a source down). Don't guess numbers.

## 4. Prices (inline, The Odds API: free plan, 500 credits a month)
```
python -m pickcheck.odds --sport nba --team MEM --player "Ty Jerome" --stat pts --line 21.5 --side over
python -m pickcheck.odds --sport nfl --team KC --game spreads --side KC        # game markets: spreads / totals / h2h
python -m pickcheck.odds --credits                                             # free: credits left this month
```
- Prints every US book's line and both prices, the line most books post, and the ready-made `--odds "SIDE/OTHER"` string
  (median price at the owner's line) with the market's no-vig chance.
- Cost: 1 credit per market per game (all books at once); the event list and `--credits` are free; repeats within
  20 minutes are cached and free. Never loop over many games or markets without the owner asking.
- If the owner's line isn't posted, run the model at the line most books post too, and say so.
- Soccer: only EPL/La Liga game markets are mapped (`--sport epl|laliga --game ...`); soccer player prices come from the
  scout. If the API fails (no key, out of credits, market not offered), say so and let the scout find prices.

## 5. One scout for news (background, same time as steps 3-4)
Launch the `scout` agent (`subagent_type: "scout"`; if that type isn't listed yet in this session, use
`general-purpose` with `model: "haiku"` and paste the instructions from `.claude/agents/scout.md`). Prompt it with:
today's date, the pick, both teams, the game date/time, the market, and either "prices: already have them, skip
section 3" (when step 4 worked) or "prices: needed". One agent per pick; picks from the same game share one. Don't wait
idle: run steps 3-4 while it works.

## 5b. Fold in prices and news
- Price found → re-run with `--odds "<pick price>/<other side price>"`; quote the market's no-vig chance next to the
  model's. If they differ by 10+ points, say plainly that the model alone hasn't beaten book lines in real-line tests and
  the gap is a warning, not an edge (NFL props especially: Mem0 "RESEARCH FINDING").
- Confirmed news that changes an input → re-run with the override and `--source "<outlet, time>"`:
  `--out "Name, Name"`, `--minutes 24` (NBA), `--qb "PIT=Name"` (NFL game picks), `--lineup start|bench` (soccer).
- Unconfirmed/narrative news → a short "News (unverified)" line; it does not change the verdict.
- Screenshots the owner sends of X posts count as sources ("owner's screenshot of <reporter>, <time>").

## 6. Reply (CLAUDE.md step 3 is the rulebook)
Several picks: a one-line verdict list first (`YES 63% — Name over 21.5 pts`), then each write-up.
Each pick:
1. **VERDICT** — YES/NO and the chance (YES needs 60%+). For a NO: "close but short of 60%", "coin flip", or "the data
   leans the other way".
2. **Write-up** — sharp bettor's voice, every number factual: projection vs line, role/minutes and news, form vs this line
   (season / last 10 / last 5 with sample sizes, median vs line), matchup and pace, the market's chance if a price came
   back, the nearby-line ladder.
3. **Against:** the best case for the other side. **Flips if:** what would change it.
4. The "how this model has done" record table from the run.
Never: EV, +EV, "value", hype, or splits that use the player's own in-game minutes/usage.

## 7. Log it (every pick, YES or NO)
App db (`ArtifactData`, url `https://claude.ai/artifact/1Xomet9cAS1aXCEqWmz1Wt`, collection `plays`), one `batch` for
all picks in the message. Doc id like `dec14-jerome-pts`. Fields:
`at` (UTC ISO), `sport` ("NBA"/"NFL"/"Soccer"/"NHL"/"MLB"), `pick`, `game`, `gameDate`, `verdict`, `chance` (0-1),
`player`, `stat`, `side`, `line`, `result: "pending"`, `note` (projection and the one-line why; market chance if known),
`src: "claude"`, `key` (`<sport>|<date>|<player>|<stat>|<side>`).
If the owner says which picks they actually bet, put "bet" in the note. Overrides were logged to
`logs/overrides.jsonl` by pickcheck: commit and push it on the working branch with any other changes.

## 8. Grading and the running record (when results are in, or the owner asks "how did we do")
1. Find the result in a box score or reliable recap (not ESPN). NBA/NFL: the system's own box-score data after it
   refreshes is best.
2. `ArtifactData update` each play: `result` (won/lost/push/void), `graded_at`, and `note` with the stat line and source.
3. Update the sport's Mem0 record memory (`mcp__Mem0__search_memories` "CLAUDE RECORD - <SPORT>", then
   `mcp__Mem0__update_memory` with the new totals). Keep YES and NO calls counted separately, and the bets the owner
   actually placed separately. If no record memory exists for that sport, `add_memory` one (`infer: false`,
   metadata `{category: "record", sport}`).
4. New roster surprise or a new owner rule → update the matching Mem0 memory the same way (`roster_changes`,
   `owner_rules`). Store short exact text with `infer: false`.
