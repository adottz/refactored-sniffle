---
name: pick
description: The owner's whole pick routine. Use whenever the owner sends a pick, a parlay or a bet slip (typed, voice-typed with garbled names, or a screenshot), asks "yes or no" on a player prop, spread or total in any sport, asks what looks good on today's slate, or asks to grade past picks. Resolves the player against current rosters, runs the model with the live market (ladder, gaps), sends one cheap scout agent for news, analyzes parlays with same-game links, writes the YES/NO write-up, logs it to the app, tracks line movement, and keeps the Mem0 record current.
---

# /pick — one pick, start to finish

CLAUDE.md has the full rules (verdict format, write-up voice, overrides, data rules). This is the routine that applies
them. Budget matters: the owner is on a phone with tight usage, so do each step once, run the model inline, and use
exactly one `scout` agent per pick (picks from the same game share one). Never launch research workflows or extra agents
unless the owner asks.

## Slate questions ("what looks good today?", building parlay legs)
Tonight's board is usually built already: read it from the NBA or NFL app first (free: Artifact `read`, path "data.json"; the
YES calls are lines with books and model both at 55%+, paused kinds left out). No board yet: `python -m pickcheck.scan --sport
nba` (rebounds; 1 credit per game, cap 12; `--stats reb,ast` for two) or `--sport nfl` (4 credits per game). Points lines have
never made a YES (books post them near 50/50), so don't spend credits scanning them. Present it as data, not picks; the owner
chooses. Scans are saved to logs/scans/ and graded the next morning with `pickcheck.grade --scans`.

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

## 3. Find the game, run the model with the live market (inline)
```
python -m pickcheck "<pick>" --parse-only            # check the read: player, stat, side, line, game
python -m pickcheck "<pick>" --live --insights        # verdict + live market + write-up data (NBA and NFL props; 1-2 credits)
python -m pickcheck "<pick>" --live --exchanges       # + Kalshi/Novig ladder when the line isn't posted or the gap is big (+1 credit)
```
- `--live` shows each book's line and prices, the market's no-vig chance (median of the books), off-market books, the
  model's gap in points (10+ is flagged as a warning), the 0.25 blend, a model-vs-market **ladder** at the posted lines
  (this replaces running nearby lines by hand) and where each side puts the "even" line. It also logs the pick for
  line-movement tracking. Add `--sport` when the team name is ambiguous, `--date YYYY-MM-DD` for a later game.
- NBA props: `--live` also pulls the game's spread for blowout risk in the minutes (+1 credit). For a past game or a
  blind test, pass it yourself: `--spread "ORL -9.5"` (without one, the model's own margin stands in).
- Blind tests of past games (owner's rule): run with `--date`, never look at the result before the verdict, keep
  news to pre-game reports, log the pick as a TEST (kept apart from the record).
- No `--live` for soccer player props (not mapped): the scout finds those prices.
- If the owner's line isn't posted, quote the market between the posted lines (shown) and the most-posted line.
- If a run fails, report exactly what failed (player not found, no game, a source down). Don't guess numbers.
- The model's standing lean against the books is measured on every slate and taken out (`pickcheck/lean.py`, Dec 22, 2026), so
  don't explain a NO with it.

## 4. Context tools (free; use what the pick needs)
```
python -m pickcheck.splits --sport nba --player "Cedric Coward" --stat pts --line 19.5 --without "Ty Jerome"
python -m pickcheck.splits --sport nfl --player "DK Metcalf" --stat rec_yds --line 45.5 --without "Aaron Rodgers"
python -m pickcheck.odds --sport nba --team MEM --player "..." --stat pts      # the raw price table if needed (1 credit)
python -m pickcheck.odds --credits                                             # free: credits left this month
```
- Use splits when a teammate is out or doubtful (with/without), and for the write-up's form context (opponent defense
  thirds, rest, home/away). Samples are small: quote games counts; never let a split override the verdict.

## 5. One scout for news (background, same time as step 3)
Launch the `scout` agent (`subagent_type: "scout"`; if that type isn't listed yet in this session, use
`general-purpose` with `model: "haiku"` and paste the instructions from `.claude/agents/scout.md`). Prompt it with:
today's date, the pick, both teams, the game date/time, the market, and either "prices: already have them, skip
section 3" (when --live worked) or "prices: needed". One agent per pick; picks from the same game share one. Don't wait
idle: run step 3 while it works.
A general-purpose agent can reach the session tools: add to its prompt "Report only in your final reply. Never message
other sessions (no send_message / @parent)." Its status lines otherwise reach the parent chat, which asked for that to
stop (Dec 18).

## 5b. Fold in prices and news
- Price from the scout only (no --live) → re-run with `--odds "<pick price>/<other side price>"`. Either way quote the
  market's no-vig chance next to the model's. If they differ by 10+ points, say plainly that the model alone hasn't
  beaten book lines in real-line tests and the gap is a warning, not an edge (Mem0 "RESEARCH FINDING").
- Confirmed news that changes an input → re-run with the override and `--source "<outlet, time>"`:
  `--out "Name, Name"`, `--minutes 24` (NBA), `--qb "PIT=Name"` (NFL game picks), `--lineup start|bench` (soccer).
- Unconfirmed/narrative news → a short "News (unverified)" line; it does not change the verdict.
- Screenshots the owner sends of X posts count as sources ("owner's screenshot of <reporter>, <time>").

## 5c. Parlays (any time the owner combines legs)
```
python -m pickcheck.parlay "leg 1" "leg 2" "leg 3" --market --price=+600
python -m pickcheck.parlay "Curry over 23.5 points @ -111/-115" "Steelers +6 vs Jaguars @ -110/-110"   # prices typed in
```
- Gives each leg's model / market / blend chance, the measured link between legs from the same game (and whether, as
  bet, they help or work against each other), the chance all legs hit, the book's price-implied chance, and the chance
  without the weakest leg. Quote the market and blend rows as the realistic ones. Each leg still gets its own verdict
  and write-up; the parlay section goes after the verdict list.
- Same-game legs that work against each other (e.g. a WR under with his team covering) are worth flagging plainly.

## 6. Reply (CLAUDE.md step 3 is the rulebook; `docs/writeup_style.md` is the target style)
Several picks: a one-line verdict list first (`YES 63% — Name over 21.5 pts`), then each write-up.
Each pick:
1. **VERDICT** — YES/NO and the REAL CHANCE (three parts books, one part model; the run prints it). YES needs the books and the
   model both at 55%+ on that side; with no price, the model alone at 60%+, and say nothing confirms it (since Dec 22, 2026). For a
   NO: "too close", "the books like it, our model doesn't", "only our model likes it", or "the data leans the other way".
2. **Write-up** — long and data-dense like the owner's examples in `docs/writeup_style.md`: thesis first; who's out
   with with/without splits (game by game, this season first, games missed); the opponent's ranks on what feeds this
   stat (season and last 10) tied to the player's profile (transition, spot-up, rebound mix); similar players vs this
   opponent with names and averages; season/L10/L5 and home/away (with usage); model vs market (and the ladder). All
   from `--insights`; nothing invented; sample sizes everywhere. Bullets are fine. No backtest table, no internals.
3. **Against:** the best case for the other side. **Flips if:** what would change it.
4. The "how this model has done" record table from the run.
Never: EV, +EV, "value", hype, or splits that use the player's own in-game minutes/usage.

## 7. Log it (every pick, YES or NO)
My picks in the app for the pick's sport: `ArtifactData`, collection `picks`, url by sport (since Dec 20, 2026):
- NBA (and NHL, MLB): Pickcheck Pro `https://claude.ai/artifact/NjnLYT8GWk5TgKbv1o8GFc`;
- NFL: Pickcheck NFL `https://claude.ai/artifact/QTmN2rGfXxAfPmcdoS3kam`;
- Soccer: Pickcheck Soccer `https://claude.ai/artifact/WgVd9egFsPxxFhNdVuRz3n` (older soccer picks stay in Pro's).
Log every pick in the message with one `batch` per app (the old app's `plays` list is history).

Doc id: the slug of "date player stat side line", e.g. `2026-12-18-jalen-brunson-pts-over-25-5`.

Fields:
- `at`: UTC ISO time.
- `sport`: "NBA", "NFL", "Soccer", "NHL" or "MLB".
- `date`: the game date, ET.
- `game`, `player`, `team`, `opp`, `stat`, `side`, `line`.
- `pick`: as the owner wrote it.
- `chance`: 0-1, for the pick's own side.
- `market`: the no-vig chance for that side, or null.
- `verdict`, `result: "pending"`.
- `note`: the projection and the one-line why.
- `src: "claude"`.
- `test: true`: only for blind tests, which stay out of the record.

If the owner says which picks they actually bet, put "bet" in the note. Overrides were logged to
`logs/overrides.jsonl` by pickcheck: commit and push it on the working branch with any other changes.

## 7b. Before games: closing snapshot (when picks were checked earlier the same day)
`python -m pickcheck.clv --close` within ~3 hours of the start pulls a fresh snapshot for every logged pick (1 credit per
pick market), then reports whether the market moved toward or away from each pick. Mention it in the follow-up.

## 8. Grading and the running record (when results are in, or the owner asks "how did we do")
1. `python -m pickcheck.grade --sport nba --player "..." --stat pts --line 21.5 --side over --date YYYY-MM-DD` (NBA/NFL,
   from the system's box scores; `--picks` grades everything logged by --live). Other sports: a reliable recap (not ESPN).
   `python -m pickcheck.grade --scans` updates the real-line record from saved slate scans: report it when asked how
   the model is doing against real lines.
2. `ArtifactData update` each pending pick in each app's `picks` (Pro, NFL, Soccer; urls in section 7), the owner's own
   app-tracked ones (`src: "app"`) included. Set:
   - `result` (won/lost/push/void), for the pick as written;
   - `actual` (the stat);
   - `graded_at`;
   - `note` with the stat line and its source.
   The page works out whether each call was right.
3. Update the sport's Mem0 record memory (`mcp__Mem0__search_memories` "CLAUDE RECORD - <SPORT>", then
   `mcp__Mem0__update_memory` with the new totals). Keep YES and NO calls counted separately, and the bets the owner
   actually placed separately. If no record memory exists for that sport, `add_memory` one (`infer: false`,
   metadata `{category: "record", sport}`).
4. New roster surprise or a new owner rule → update the matching Mem0 memory the same way (`roster_changes`,
   `owner_rules`). Store short exact text with `infer: false`.
