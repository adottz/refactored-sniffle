# Handoff (Dec 18, 2026)

Read this first, then CLAUDE.md. Work on branch `nfl-scout/2026-11-29` (pushed; not yet merged to main).

## Who the owner is and how to work with them
- Bets player props: NFL and NBA mostly, plus soccer, NHL and MLB. Sends picks typed, voice-typed (names come out
  garbled: "Thai drones" meant Ty Jerome) or as bet-slip screenshots.
- Phone only, no computer, money is tight. Keep usage low: inline checks for simple picks, one cheap agent per pick for
  news and prices, never the big multi-agent research runs without asking.
- Wants honesty, not a yes-man. Wants a YES/NO with a write-up for both (see CLAUDE.md step 3).
- Never trust memory for rosters (the last chat thought Ja Morant was still on Memphis; he was traded to Portland in
  2026). Resolve players and teams from the system's current data, and confirm with the news agent.
- Explain accounts, keys and costs plainly before asking (CLAUDE.md). The owner won't pay for data unless it's clearly
  worth it.

## The system
- `python -m pickcheck "<pick>"` for any sport (CLAUDE.md lists markets and overrides).
- `--odds "<pick price>/<other side>"` shows the market's no-vig chance and a 0.25-weight blend next to the model.
- New NFL markets: pass attempts, completions, rush attempts.
- Every NFL prop verdict now prints its record at real sportsbook lines.
- The app ("My plays" db) is described in CLAUDE.md.

## What the research found (Nov 29-30)
- **The NFL prop model has no edge over the books.** At real 2026 lines it does no better than their no-vig price, and
  at closing lines it is slightly worse:
  - Closes: Brier 0.262 vs 0.249 for the market.
  - Its 60%+ calls hit 53-57%.
  - The old record table looks good only because it scores at the player's average.
- Treat model-vs-market gaps of 10+ points as warnings, not edges.
- Details:
  - `research/backtests/P3_realline.md` and `research/tracks/A_data_sources.md`
  - `research/tracks/E_markets_strategy.md`: blend weight 0.25; plays only at reduced juice.
  - `research/00_system_audit.md`
- Week 12 NFL card: 1-2. Bet log in `research/bets_log.csv`.
- Kept on the branch:
  - The count markets.
  - The honest real-line record.
  - The `--odds` second opinion.
  - The QB-quality and QB-volume inputs are coded but dormant: no gain at real lines.
- Not done (stopped to save usage): research tracks B, C, F, G; the knowledge base; the final report.

## Last pick handled
- Dec 1: Ty Jerome (MEM) over 21.5 points vs PHI. **NO**: the model gave 52.7% vs the market's 50.3%.
- Threes over 2.5 and assists over 5.5 were also NO.

## Built Dec 14, 2026 (owner asked for next steps 1-3)
1. **Mem0 memory**: 9 memories stored (owner profile, verdict rules, account/money rules, the NFL no-edge finding,
   roster changes, record for NFL / NBA / soccer, where things live). Read once per chat; update after grading.
2. **`/pick` skill** (`.claude/skills/pick/SKILL.md`): the whole routine, from reading the slip and resolving names
   through the model at the line and nearby lines, one scout, the write-up, logging to the app, and grading + Mem0 record.
3. **`scout` agent** (`.claude/agents/scout.md`): Haiku, WebSearch only, ~10 searches, fixed report. Tested on
   Ty Jerome (MEM) Dec 14: correct status (Out, hamstring, ~3 weeks, Grizzlies Dec 10), honest "no line found".
   A new agent type may only appear after a session restart; until then the skill says to run `general-purpose` on
   Haiku with the scout instructions.
4. **`python -m pickcheck.findname`**: fuzzy + sound-alike name matching against this season's NBA/NFL players, with
   `--team` to narrow to a roster (badly garbled names need the team). Tested: gianis, jay morant, jamar chase, wemby,
   shay gilgeous, "thai drones" + MEM all resolve.

5. **The Odds API** (owner signed up Dec 14): key saved as a network secret for `api.the-odds-api.com`
   (x-api-key header). Free plan, 500 credits a month. Tested: NBA player points and NBA spreads both work on the free
   plan (1 credit each, 4-9 US books). `python -m pickcheck.odds` (see the /pick skill, step 4); 20-minute cache.

## Built Dec 14, 2026, round 2 (owner: "go crazy on the analytical and data side", parlay day)
6. `pickcheck/corr.py` + `pickcheck/parlay.py`: same-game links measured from past games (residuals vs pre-game averages,
   pair blended with league-wide similar pairs, n:30), Gaussian-copula joint chance (verified vs the exact formula),
   model / market / blend rows, book price-implied chance, chance without the weakest leg.
7. `--live` on pickcheck (`pickcheck/marketview.py`): market next to the model, ladder at posted lines, even-line,
   10+ gap warning, off-market books; `pickcheck/odds.py` rewritten around `lookup()` (per-book no-vig median, exchange
   region, stale-price filter, team matching by identity).
8. `pickcheck/clv.py`: every fresh price pull is logged (`logs/odds_snapshots.jsonl`), every --live pick too
   (`logs/picks.jsonl`); `--close` before games, then movement toward/away from each pick.
9. `pickcheck/scan.py`: model vs every posted line for a slate; saved to `logs/scans/` (committed).
   First NBA scan (130 lines): model over-chance 2.8 pts below the market on average, -5.3 on 20+ lines (ungraded).
10. `pickcheck/grade.py`: box-score grading for picks and scans; `--scans` = real-line record (Brier/log loss/calibration).
    Graded the old Ty Jerome (Dec 1) and Franz Wagner (Nov 28) NOs: all right; NBA record now 7-1 (app + Mem0 updated).
11. `pickcheck/splits.py`: with/without teammates, opponent defense thirds, rest, venue.
Research agents (Dec 14): no free NBA prop-line history before this season; Kalshi has NBA player-prop markets with
price history since Oct 2026 (api.elections.kalshi.com, not on the network allowlist; would need the owner's approval)
which would allow an ~8-week real-line test now. Published same-game correlation numbers are scarce; ours are measured.

Known model blind spot (found by the Dec 14 NFL scan): two-way players listed at a defensive position (Travis Hunter,
JAX, listed CB; 2+ catches in 3 of 12 games in 2026) get near-zero receiving chances (1% for over 1.5 catches vs the
market's 58%). Don't trust the model's receiving numbers for them; say so in the write-up.

## Built Dec 15, 2026
- Blind test (Wendell Carter Jr. over 7.5 reb, Dec 14): the model said NO at 58.2% and was right. It led to the
  blowout-risk fix: the book's spread, starters and bench apart (README).
- `--insights`: detailed write-up data in the owner's style (`docs/writeup_style.md`).
- DEN@POR checks: Jokic, Braun and Clingan, all NO coin flips.

## Built Dec 18, 2026 (owner: "go crazy ... build a crazy app ... add like 100 agents")
- **Agents (31 today):**
  - 27 news scouts (12 NBA, 15 NFL). The search index had almost nothing current, and the scouts used up the session's
    web-search budget. The official NBA injury report PDF beat them, so only 9 sourced NFL items were kept
    (`logs/news/`).
  - NFL write-up builder, reviewed by a code-review agent.
  - 5 research agents: environment features; vacated usage; minutes by position; NFL style; one re-test I ran myself on
    the live model.
- **Real-line record:** 158 lines, and the market beat the model (README "Dec 18").
- **Dec 15 picks graded:** Vassell W, Henderson W, Clingan W, Braun W, Jokic L. The NBA verdict record is now 8-5 (all
  NO). The stated chances were honest: about 5.2 overs expected, 5 hit. App db and Mem0 updated.
- **Live model changes:** minutes by who is missing (M4), A1 (assists), P1 (points). Not adopted: vacated usage, the
  NFL style interactions.
- **Fixes:** the injury report parser (Team column); the NFL insights leak and its QB with/without; G League players in
  the splits.
- **Pickcheck Pro** (`python -m pickcheck.pro`, `app/pro/`): the nightly board artifact. Its link is in Mem0's system
  memory.
- **Research round 3** (afternoon): rebounding matchups, three-point matchups and schedule fatigue. Nothing adopted.
  - Most matchup ideas look strong on a bare model but add ~0 on the live one.
  - 3-in-4 on threes passed once in ~30 tests; it needs a third season.
- **NFL player lines** for Saturday (SEA@PHI, CHI@BUF): 72 lines with write-up pages in the Pro app, for 8 credits.
  - 22 of the 72 are 10+ points from the market.
  - About 422 credits are left.
- **One-time follow-up:** 6:10 PM ET today, `python -m pickcheck.pro --rerun` and republish (free).
- **Parent chat (Dec 18):** general-purpose agents were sending status lines to it through the session tools. Agent
  prompts must now say "never message other sessions" (the /pick skill and scout.md were updated).
- **NFL:** this weekend is **Week 15**, not 16. The scout prompts said 16; nflverse and the team sites say 15.

## Next steps (ask first)
- Grade tonight's Pro scan tomorrow (`python -m pickcheck.grade --scans`: 463 more NBA lines across points, rebounds
  and assists). It is the first real test of the Dec 18 model changes at real lines.
- A full Pro build is ~38 credits. About 430 credits are left this month, so a daily build doesn't fit. Points only
  (`--stats pts`, about 14 credits) does fit on most nights.
- Kalshi history pull for an immediate NBA real-line test (needs the host approved).

## Done from the old list
4. (done above) The free Odds API key (the-odds-api.com, 500 credits a month): stored as a network secret via the credential form.
   Check that signup doesn't require a card.
5. Screenshots stand in for X: the owner can send beat-reporter posts as images.
