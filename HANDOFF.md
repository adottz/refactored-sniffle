# Handoff (Dec 14, 2026)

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

## Next steps the owner liked (not built yet; ask before building)
1. Use the Mem0 memory connector (already connected) to store the owner's rules, roster changes and Claude's running
   record by sport, so new chats don't start blank.
2. A `/pick` skill (`.claude/skills/pick/SKILL.md`) holding the whole routine:
   - match a garbled name to a current roster;
   - find the game;
   - run the model at the real line and nearby lines;
   - one news/price agent;
   - the write-up;
   - log it.
3. A saved scout agent (`.claude/agents/`) on Haiku: web search only, about 10 searches, a fixed output (status,
   minutes news, line and prices at 2-3 books).
4. The free Odds API key (the-odds-api.com, 500 credits a month): stored as a network secret via the credential form.
   Check that signup doesn't require a card.
5. Screenshots stand in for X: the owner can send beat-reporter posts as images.
