# How to use this repo (for Claude)

The owner sends a pick (typed, or a screenshot of a bet slip). Answer YES or NO and show the data behind it.
The owner's instruction: straight data and analytics. **No EV, no +EV, no price or value talk.** Don't add opinions
the data doesn't support.

## When a pick comes in

**Use the `/pick` skill (`.claude/skills/pick/SKILL.md`): it runs this whole section in order.** Mem0 (connector) holds
the owner's rules, roster changes and Claude's record by sport: read it once at the start of a chat, update it after
grading. Garbled or voice-typed names: `python -m pickcheck.findname "<name>" [--team MEM] [--sport nba|nfl]` lists
the closest current players (NBA/NFL) from this season's data; never fix a name from memory.

**New tools (Dec 14, 2026; README "Market, parlay and tracking tools"):** `--live` on any NBA/NFL/NHL/MLB pick (live
market, ladder, gap warning; 1 credit), `python -m pickcheck.parlay` for parlays (same-game links, joint chance),
`pickcheck.splits` (with/without teammates), `pickcheck.scan` (slate: model vs posted lines), `pickcheck.clv` (line
movement since the pick), `pickcheck.grade` (box-score grading; `--scans` = the real-line record). Credits: 500 a month;
check with `python -m pickcheck.odds --credits` and say what a step costs before any pull bigger than a few credits.

**Dec 18, 2026 (README "Dec 18" and "Pickcheck Pro"):**
- The first real-line record (158 lines): the market was sharper than the model, and on NBA points a 10+ point
  disagreement went the market's way 16 times in 23. Say so whenever they disagree.
- The minutes model now weighs WHO is missing (starters and same position count more).
- Two small opponent features are live (assists allowed; transition).
- `--insights` covers NFL props too.
- `python -m pickcheck.pro` builds the Pro app's data. It costs about 38 credits on a 12-game NBA night; `--reuse-lines` is free.

1. Run it: `python -m pickcheck "<pick as typed>"`. Add `--sport nfl|nba|nhl|mlb|soccer` when the team name is
   ambiguous (Detroit, LA, Kings...), `--date YYYY-MM-DD` for a game that isn't the team's next one.
   Check the parse first with `--parse-only` if the wording is unusual; structured form:
   `python -m pickcheck --sport nfl --market spread --team DET --opp CHI --line -3`
   Markets: spread, moneyline, total, team_total, prop (with --player --stat --side --line);
   soccer also win, draw, double_chance, dnb, handicap, btts, and corners / cards / shots / shots on target for a match or team
   ("Arsenal v Man City over 9.5 corners", "Arsenal -1.5 corners"). Premier League player props: "Haaland to score",
   "Saka to assist", "Rice to be carded", "Wirtz goal or assist", "Haaland 2+ goals" (start with `epl` if the name is ambiguous).
   La Liga player props (Highlightly data, free key on the environment): the same markets plus shots and shots on target
   ("Vinicius goal or assist", "Mbappe over 1.5 shots on target"); the confirmed lineup is read automatically about an
   hour before kickoff. La Liga cards get no verdict (they didn't beat a simple average in testing). Keep the La Liga box
   scores current: `python -m pickcheck.soccer.highlightly --pull` (100 requests a day; each played match is one).
2. **News check (every pick, every sport).** Before trusting the run, check the last 24-48 hours of news on the player and
   both teams: injuries, game-time decisions, minutes limits, starting lineup changes, starting QB / goalie / pitcher.
   Prefer official team/league sources and established beat reporters. X, Instagram, TikTok and Reddit can't be opened
   here; screenshots the owner sends can.
   - The agent is the saved `scout` agent (`.claude/agents/scout.md`: Haiku, web search only, fixed report format).
   - **Every pick gets its own background agent (owner, Nov 30, 2026).** Several picks: launch them in parallel, one per
     pick (picks from the same game can share one). Its job is only facts: (a) news/status for everyone involved, and
     (b) the current line and both sides' prices from 2-3 named books, with times. About 10-15 searches each. Agents
     report facts, not opinions on the pick; the system and the write-up decide.
   - Prices: `python -m pickcheck.odds --sport nba --team MEM --player "Name" --stat pts --line 21.5 --side over`
     (The Odds API, free plan, 500 credits a month; 1 credit per market per game, all US books; key is a network
     secret on the environment, x-api-key header). It prints the `--odds` string to use. The scout then covers news only.
   - When a price comes back, run with `--odds "<pick price>/<other side price>"` so the market's no-vig chance shows
     next to the model's.
   - **What the coach said and the game plan matter more to the owner than injury lists (Dec 21, 2026).** Look for each
     coach by name plus the opponent or "postgame" / "press conference", and work their words into the write-up with the
     outlet and day. Quotation marks only for words a source shows inside quotation marks.
   - Confirmed news that changes an input -> re-run with an override and say so:
     `--out "Name, Name"` (players out), `--minutes 24` (NBA minutes limit for the player), `--qb "PIT=Name"` (NFL starter),
     `--lineup start|bench` (soccer player prop once the lineup is out; it sharpens every soccer prop market),
     always with `--source "<outlet, time>"`. Every override is logged to `logs/overrides.jsonl` (commit it) so news-driven
     changes can be graded later.
   - Unconfirmed or narrative news (game plans, "expect more touches", rumors) goes in a short "News (unverified)" note and
     does NOT change the verdict.
3. Reply with the VERDICT line first (YES/NO and the chance), then the sections that drove it:
   projection, the key team or player numbers, form, injuries/checks, and the "how this model has done" record.
   The record table: one line at most in the reply (owner, Dec 15: "drop what's not important").
   **Always explain WHY in plain words (owner's request), for YES and NO alike:**
   - The deciding numbers: projection vs the line (how far apart), and the chance it hits.
   - What pushed it up and what pulled it down (minutes/role, usage trend, matchup/DVP, pace, injuries and vacated
     volume, weather, the tested adjustments), each with its size.
   - Form context: hit rate vs this line (season / last 10 / last 5), median vs line, consistency.
   - What would flip it (e.g. a teammate ruled out, a different line, a QB change) and the main risk.
   - For a NO, say which it is: "too close" (neither side reaches 55%), "the books like it, our model doesn't" (NBA 49% of 110, NFL
     54% of 39), "only our model likes it" (NBA 45% of 108, NFL 55% of 124), or "the data leans the other way".
   **Write-up depth (owner, Dec 15, 2026: supersedes the length rules below).** Long and data-dense, modeled on the
   owner's two examples in `docs/writeup_style.md` (read it before writing). For every NBA or NFL prop run
   `python -m pickcheck "<pick>" --live --insights` and build the write-up from its sections: who's out (with/without
   splits, games missed), the player's profile (points mix, transition, spot-up/catch-and-shoot stand-in, rebound mix),
   the opponent's defense ranks on what feeds this stat (season and last 10), similar players vs this opponent, splits
   (home/away with usage), and the FOR/AGAINST talking points. Drop what doesn't move the call (no backtest table, no
   model internals). Every number from the output, with its sample size.
   **Write-up (owner's request, Nov 30, 2026; every sport, YES and NO):** after the verdict line, a short write-up in a
   sharp bettor's voice, creative in how it's told but factual in every number (owner's example: a Brandon Miller points
   write-up covering minutes after an injury, usage, hit rate in comparable games, pace and opponent ranks, where the line
   sits). No fixed template; cover what actually drove the call: role/opportunity and news, form vs this line (with
   sample sizes), matchup and context, and the market's chance when a price is known. Then **"Against:"** the best case
   for the other side and **"Flips if:"** what would change it.
   Rules: be as willing to write a strong NO as a YES; only use splits knowable before the game (never filter on the
   player's own in-game usage/minutes); no hype the numbers don't support; no EV or "value" words; if the model and the
   market disagree by 10+ points, say so plainly (real-line tests, Nov 2026: the model alone doesn't beat book lines).
4. Several picks: run each one and give a short verdict list first, then the details.
5. If a run fails (player not found, no game, a data source down), say exactly what failed. Don't guess numbers.

## When the owner has to do something (accounts, API keys, payments)

Owner's request (Nov 28, 2026): explain these plainly and up front, before asking. Say:
- what the service is and why the system needs it;
- that they need to create an account there, with the exact steps (where to sign up, where the key is shown,
  which key: e.g. the API-Football dashboard key, not a RapidAPI key);
- what it costs and its limits, **including any catch you know of or suspect** (e.g. API-Football's free plan only
  covers seasons 2022-2024, not the current season);
- what it unlocks once it works, and how the key is stored (a network secret on the environment; Claude never sees it).
Recommend paying only when the data can't come from a free permitted source, and offer to test whether it helps first.

## Ground rules baked into the system

- Focus (owner, Nov 2026): NFL and NBA player props and spreads.
- Weather (NFL): National Weather Service forecast; wind 10-19 mph lowers totals, 15+ mph lowers passing/receiving yards;
  rain counts only within 6 hours of kickoff. All tested on past seasons (README).
- DVP: used for NBA rebounds/assists/points/steals/turnovers at the tested strengths; NFL position DVP is display-only
  (it made out-of-sample predictions worse).
- Research round (Nov 27, 2026): 15 extra prop features live (README table); scripts in research/ rerun every test.
- NFL round 2 (Nov 29, 2026): coming off a bye (rushing yards), the QB's own game-to-game spread (passing yards) and a
  total-points spread that grows with the closing total are live; about 25 other ideas failed (README). At the market's own
  spread or total, nothing tested beats the closing line: say so when an NFL spread or total comes out near 50%.
- **The number is the REAL CHANCE** (Dec 22, 2026): three parts the books' no-vig chance, one part the model, in log-odds
  (`pricing.blend`). On 1,537 graded real lines it's honest within the noise at every level (said 54.4%, hit 50.8%; 57.7%, 59.8%;
  61.6%, 57.1%; 66.4%, 63.6%). It ties the books' own number, it doesn't beat it. The model alone isn't honest: where it said 70%,
  50% hit. Lead with the real chance; the model is a second opinion.
- **YES = the books AND the model both at 55%+ on the same side** (Dec 22, 2026; the owner gave Claude full control of the
  apps). Graded: 234 lines, 60.7% (NBA 57%, NFL 70%), against 137 at 58.4% under the old rule (model 60%+, books 55%+). It was
  picked from those same lines: `python research/yes_rule_tests.py` scores it on new ones (pre-registered from Dec 21). With no
  price, YES is the model alone at 60%+ and the write-up says nothing confirms it. Env `PICKCHECK_MODEL_AT`,
  `PICKCHECK_MARKET_AT`, `PICKCHECK_YES_AT` (no price); change them only if the owner asks.
- Game markets blend the model with the book's line using backtested weights: the backtests showed the line is the
  best single predictor in every sport. Say so plainly if asked why a spread came out 50/50.
- Data rules: never ESPN; MoneyPuck only the current-season shot file, max once a day; no FBref/Understat; never route
  around a block (cdn.nba.com refuses automated reads, so it isn't used).
- Environment: the cloud environment `refactored-sniffle` allows the data hosts. Dependencies: `pip install -r requirements.txt`.

## Working on the apps (Dec 27, 2026: read before touching a live app)

- **This repo is public.** Never commit the owner's bets, results, money, messages or anything else personal, and keep them out of
  commit messages and docs too. They live only in the NBA app's private db and in the chat.
- **The app tools were renamed.** Where these docs, the /pick skill or a scheduled task say `Artifact` or `ArtifactData`, use the
  claude-artifacts tools (ToolSearch loads the ones that aren't listed):
  - read: `read_file` with `slug` and `paths` (saves the files here; copy them into `app/<app>/`); `list_files` gives the live version and
    a hash per file;
  - update: `publish_files` with `slug`, `base_version` (from `get_artifact`), a short `label` and
    `files: [{"as": "data.json", "path": "/home/user/refactored-sniffle/app/pro/data.json"}, ...]`. Only the files named change; the title,
    icon and capabilities stay. If the version has moved, somebody else updated it (usually the daily runner): look at what changed,
    then send again on the new version;
  - db: `db_list`, `db_query`, `db_get`, `db_write`.
  - Slugs: NBA `b009170f-68df-4e04-bf02-f9c6ef1c88a3`, NFL `bdfedddb-c99c-4bc9-9dd0-f04b797d82d2`, soccer
    `f05caafa-3eed-474f-b8ff-7ea2343f0ba5`. To the owner an app is "updated", never "published": it's private to them.
- **Test before updating a page**, with the live data files beside it: `node app/tests/sweep.js` opens every page of the three apps at
  phone size (50 s; errors, overflow, NaN). The bet importer: `bets_gen.js` once (25 s), then `bets_run.js slow` and `fast`.

## The app (owner's phone view)

- Published artifact from `app/index.html` with `app/board.json` beside it (link in the session that built it; find it with
  the Artifact tool's `list`). Refresh when asked: `python -m pickcheck.board`, then republish the same file path with
  `files: {"board.json": "app/board.json"}` (keep `capabilities` as they are).
- "My plays" lives in the artifact's db, collection `plays`: fields at, sport, pick, game, gameDate, verdict, chance (0-1),
  player, stat, side, line, result (pending/won/lost/push/void), note, src ("claude" for plays you log), key.
  Since Dec 18, 2026 new plays go to Pickcheck Pro's `picks` instead (below). Its 16 plays were copied there, so the
  old app's list is history.

## Pickcheck Pro (the owner's nightly board)

- The artifact https://claude.ai/artifact/NjnLYT8GWk5TgKbv1o8GFc: `app/pro/index.html` with four data files beside it
  (all gitignored):
  - `data.json`: the board, plus `nba.corr` (same-game links for the slip, from `slip_corr`; adds ~2 minutes to a build);
  - `players.json`: each player's simulated distributions and last 15 games;
  - `cards.json`: write-up data per line;
  - `shots.json`: shot charts (board players' shots this season, each defense's zones allowed, league zones);
- Rebuild: `python -m pickcheck.pro`, then republish the same file path with all four files as ABSOLUTE paths
  (relative ones fail): `files: {"data.json": "/home/user/refactored-sniffle/app/pro/data.json", "players.json": ".../players.json", "cards.json": ".../cards.json", "shots.json": ".../shots.json"}`.
  Leave `capabilities` out so they stay as stored: db (rule: `picks` read view, write owner), sample with web search,
  user, downloads (share images).
  - `--rerun`: a free re-run of the model on the newest injury report, at the lines already pulled. Run it before tip-off.
    Games under way keep their numbers. When a rotation player's status changed after the pull, the books' old number is
    moved for it (`pickcheck/latenews.py`) and the line is flagged "late news". It saves its own scan, and the Results tab
    grades that last version. It refuses an injury report that doesn't cover the night.
  - `--reuse-lines`: a free refresh of injuries, cards and the NFL board, keeping the model's chances.
  - `--nfl-props-hours 34 --nfl-credits 10`: the next NFL games' player lines (1 credit per stat per game).
- **Daily update.** The scheduled task "Pickcheck Pro daily board" (`trig_01HYBFszdtNLhjECRKbKoE8m`) fires at 4:07 PM ET every
  day into the session "Pickcheck Pro daily runner" (`session_01VAHTYVSTVjt1Ero8ePfvpY`), which has the repo attached with push
  access to this branch. `docs/runner_prompt.md` is a copy of what it runs. Each run:
  - `python -m pickcheck.nightly` (free): the plan. It counts tonight's games and the credits, and says which board command to
    run, when to refresh before tip-off, and whether tomorrow needs an early board. 40 credits always stay in reserve.
  - grades last night's scans and every pending pick in `picks`;
  - collects coach notes for the bigger games (`logs/reporter/nba_<date>.json`), builds the board, updates the app;
  - between football game days, rebuilds the football week ahead (free);
  - commits `logs/` and pushes, then schedules itself a free `--rerun` about 20 minutes before the evening's first tips and, when
    tomorrow has a game before 4:30 PM ET (Christmas, New Year's Eve, weekends), a morning board.
- **Credits:** rebounds first, then assists, then points. Books post points near 50/50, so no points line has ever made a YES (0 of
  423 close lines); every NBA call has come from rebounds and assists. The planner adds stats only while the month's remaining
  games stay covered. The free 500 a month gives rebounds for every game plus football; the ~$30 plan gives everything, every
  night. The owner plans to buy it if the free credits don't reset on Jan 1.
- Pull before working here, since the runner pushes daily. Fresh scheduled sessions can't push (the git proxy only serves repos
  attached to the session), so the task always fires into the same one.
- Fresh container: fetch the published data files first (Artifact `read`, the URL above,
  `paths: ["data.json", "players.json", "cards.json", "shots.json"]`) and copy them into `app/pro/`.
- What's in it:
  - Tonight (rebuilt Dec 22, 2026): an arena with the YES calls as jerseys hung from the rafters (best real chance first),
    late news, last night's record, your guys, the slip builder, You vs the model, game plans, then every game. On a
    day-old board the labels say which day it is. A dock at the bottom (Tonight, Lines, Ask, Picks, More) and an NBA/NFL switch.
  - "His lines, side by side" on every player's page and `compare_lines` in the Ask: which of a player's lines is the best
    one, or that none is a YES (after the owner's LeBron question, Dec 21).
  - Charts and the ladder are colored by the side picked (green = that side), and a line 10+ points from the books shows
    what calls like that have really done.
  - Player pages: a team-colored hero with the chance ring, court shot charts (his zones vs the league, the opponent's
    zones allowed) and an Image button that draws a share card (PNG).
  - Ask: an analyst running on the viewer's Claude, with tools over the app's data, including the slip.
  - Player line labs: any stat and any line. Drag the line across the histogram (or tap, or use arrow keys). Pick a
    side, then add it to the slip, track it, or ask about it. A minutes what-if slider rescales the simulated games at
    the same per-minute rate. It's a rough guide, not the model: for the real number, re-run with `--minutes`.
  - Every chart answers a tap (hover on a computer): game-by-game bars, the 60% chart's columns, court zones,
    calibration bubbles, heat-grid cells. Model-vs-market scatter on Props and game pages; an offense/defense map on
    Teams; rotation minutes (season vs last 5) on team pages; chance vs result on My picks.
  - The slip tray: the chance all legs hit. When NBA legs share a game it counts their measured same-game links (a
    Gaussian copula over `nba.corr`), with the independent number beside it. It also shows the slip without each leg.
    It's kept in the viewer's browser.
  - My picks, Teams, NFL, Injuries, Defense, Record, Lab.
  - Layout (owner, Dec 19: "space it out"): sub-tabs on player/game/team/NFL pages, folds for the long sections, slim
    Props rows 40 at a time, 16px text and nothing under 13px. Keep new sections in a fold or a tab, not stacked open.
  - Same-game links measured Dec 18: a player's own stats move together (pts+reb +0.27, ast+reb +0.21, ast+pts
    +0.16). Across players they're small (teammates' ast+pts +0.075, teammates' pts -0.02, opponents within ±0.025).
    Say so when a slip stacks one player's overs.
- **Log the owner's picks to Pro's My picks** (ArtifactData, collection `picks`), not the old app.
  - Fields:
    - sport, date (game date, ET), game, player, team, opp, stat, side, line, pick;
    - chance: the model's chance for the pick's own side;
    - market, verdict;
    - src: `claude` for plays you log, `app` for the owner's taps;
    - result: pending, won, lost, push or void;
    - actual, note, at;
    - test: true for blind tests, which leaves them out of the record.
  - Doc id: the slug of "date player stat side line"; the 16 old plays keep their old ids.
  - Grade the next morning from box scores (`python -m pickcheck.grade` or a reliable recap): set result and actual, and
    say the source in `note`. `result` is the pick as written (won = it hit); the page works out whether the call was right.
- It shows chances only. Never add price or value talk to it.

## Pickcheck NFL (the owner's NFL app, Dec 19, 2026)

- The artifact https://claude.ai/artifact/QTmN2rGfXxAfPmcdoS3kam: `app/nfl/index.html` with `data.json`, `players.json`,
  `cards.json` beside it (gitignored). Same layout as Pro, NFL data. The page is its own copy of
  the Pro page: change both when a feature should reach both (`app/shared/` reaches both by itself).
- Rebuild: `python -m pickcheck.pro_nfl --hours H --credits N --td-credits T` (fresh lines for games starting within
  H hours: 1 credit per stat per game, 4 per game, plus 1 per game for anytime touchdowns up to T) or `--reuse-lines`
  (free: every saved NFL scan with games still to come, yards and touchdowns, a later pull of a line winning). Rerun with
  `--reuse-lines`, never the credit flags again: the cap only counts fresh pulls. Then republish the same file path
  with the three files as ABSOLUTE paths and leave `capabilities` out: db (`picks` read view, write owner), sample with
  web search and images, user, downloads. Commit the new `logs/scans/nfl_*.json`.
- Anytime TD: most books post only "Yes"; the market's chance is then estimated (Yes price / the median Yes+No total of
  the books posting both) and the page says so. The model is `nfl/td.py` (team implied points x his inside-10, usage and
  last season's TD shares).
- Advanced stats, situations and offense-vs-defense come from `pickcheck/nfl_more.py` (free; runs inside every build;
  `python -m pickcheck.nfl_more` re-runs it on the last build). A full Sunday slate is ~60 credits and the build takes
  20+ minutes: use `--no-links` when kickoff is close, then `python -m pickcheck.pro_nfl --links-only` (free) and republish.
- A free `--reuse-lines` re-run after the inactives changes nothing: the injury feed is nflverse's (the Friday final
  report), which doesn't carry game-day inactives (checked Dec 20, 3 PM: every chance the same). For inactives, the
  Reporters in the app read the latest news.
- Player lines cost 4-5 credits a game: the game-day board pulls them on its own (below), and otherwise build it when the
  owner asks for a game.
- **Who's at quarterback (Dec 22, 2026).** `nfl/data.py expected_qb`: a starter the coach named or the beat expects (the `starters`
  map in `logs/reporter/nfl_<season>_w<week>.json`: team -> name, sure, note, source, url, time) beats everything; otherwise last
  game's leading passer, unless the schedule's listed starter was changed for this week. When the sources disagree the app and
  the CLI name both. The schedule file carries its
  listing forward and goes stale exactly when a quarterback changes, so never quote it alone. When the expected starter
  has under half of the team's season dropbacks, the season's passing rank is mostly somebody else's: the app shows how
  the passing rates with him (`nfl_more.qb_form`, the game model's own rating). A typed pick prints the `--qb` to add.
- Log the owner's NFL picks to this app's `picks` (same fields as Pro, sport `NFL`).

## Pickcheck Soccer (the owner's soccer app, Dec 20, 2026)

- The artifact https://claude.ai/artifact/WgVd9egFsPxxFhNdVuRz3n: `app/soccer/index.html` with `data.json`,
  `players.json`, `cards.json` (gitignored). Free: `python -m pickcheck.pro_soccer` (about 20 s; no Odds API credits),
  then republish the same file path with the three files as ABSOLUTE paths, `capabilities` left out.
- Player props: Premier League (FPL; goals, 2+ goals, assists, goal or assist, cards) and La Liga (Highlightly box
  scores; the same plus shots and shots on target, only lines that beat the baselines in testing). La Liga has no injury
  feed: a player is listed only if he played in one of his team's last 3 matches; say to check the news. Keep La Liga
  current with `python -m pickcheck.soccer.highlightly --pull` (100 requests a day). Serie A, Bundesliga and Ligue 1:
  match markets and form only (player data needs a paid source: explain cost and catch first, per the account rules).
- La Liga props show the model only (no book prices pulled). Premier League close lines save the books' chance too, for grading.
- **Premier League layer (Dec 27, 2026; `soccer/epl_more.py`, `soccer/epl_lines.py`).** Order for an update:
  1. `python -m pickcheck.soccer.highlightly --pull --league "Premier League" --team <each side playing>` (free; 100 requests a day shared
     with La Liga; run it in the foreground or with run_in_background, a detached `&` dies);
  2. `python -m pickcheck.soccer.epl_lines --hours 14 --max-credits 15`: the books' player props, 5 credits a match (scorer, shots on target,
     shots, assists, cards); saved to `logs/scans/eplbook_*.json`, so rebuilds are free;
  3. coach notes in `logs/reporter/soccer_<date>.json` (keys like "2026-12-27 CHE@COV"); 4. `pro_soccer`; 5. sweep; 6. the app update.
  - US books post only the yes side: each book's cut is estimated (one power per book and market, set on regular starters) and taken out.
    A market with a cut past `MAX_K` (2+ shots so far) is left to our model alone. **The real chance here is half books, half model**
    (`W_MODEL`, and `MK_W` in the page), not 3 to 1: the prices are one-sided and nothing is graded yet. Revisit once there are 100+ graded lines.
  - Tested on Premier League games (`research/epl_props_tests.py`): shots on target 1+/2+/3+, shots 2+/3+/4+, tackles 2+ and keeper saves beat both
    baselines; 1+ shot and 3+ tackles don't and are never listed. A keeper's own past saves don't help. Nobody listed as doubtful is a YES.
  - Each prop carries the model's chance if he starts and off the bench (`ms`, `mb`). Same-match links for the slip: `research/epl_links.py`.
- The page was first made from the NFL page by `app/shared/mk_soccer.py` (don't rerun it: it would undo the layer above); changes go straight
  into `app/soccer/index.html`. Log the owner's soccer picks to this app's `picks` (same fields, sport `Soccer`); the
  older soccer picks (Vinícius, Thiago) stay in Pro's.

## Daily NFL updates; soccer only when asked (owner, Dec 21, 2026)

- **Soccer: "Only update it when I tell you to."** The daily refresh (`trig_01HTe4oyukT629JFniTkGFLn`) is turned off; don't
  rebuild or publish the soccer app, or pull box scores, unless the owner asks. When asked: `highlightly --pull`, then
  `pro_soccer`, then the app update (above).
- "Pickcheck NFL game-day board" (`trig_01WXtL4HATwepR3uZyHjGUF3`), 11:43 AM ET, in the main chat since Dec 27
  (session_01VAHTYV5Ba6JfHVWqgtdEtn): only on days with NFL games in the next 12 hours; 5 credits a game, pulling only as
  many games as fit after a 40-credit reserve and tonight's NBA board (`python -m pickcheck.nightly` prints the command).
- Between game days the daily runner keeps the football app on the coming week, free: `python -m pickcheck.pro_nfl --week`
  (45 s; games, matchups, mismatches, weather, injuries, reporter notes, no player lines), then the NFL app update. It
  stops by itself when saved lines still have games to come, so it can't replace a game-day board: if it says so, skip it.
- Mondays: the runner's report ends with a short "where we can do better" note from `grade --results`. Tuesdays: it collects
  the football week's coach notes and announced quarterbacks (coaches talk on Mondays).
- "Pickcheck morning results" (`trig_01JcRQniCMNxJisdSXTTpdb4`), 8:12 AM ET every day, in the daily runner's session: last night's
  calls graded and on the front page by breakfast (`pro --record-only`; free). Set up by Claude on Dec 22, 2026, under the owner's
  "full reins"; the owner can pause it like any scheduled task.

## Shared page code and the Ask (Dec 20, 2026)

- `app/shared/ask.js` (multi-pick Ask, bet cards, the queue, screenshots) and `app/shared/analytics.js` (hit-rate grid,
  role table, matchup vs position), with their CSS, are injected into all three pages by `python3 app/shared/inject.py`;
  `app/shared/stage.js` (Dec 22, 2026: everything in "The Dec 22 rebuild" below) goes into the NBA and NFL pages only.
  Edit the shared file, run it, and the pages change together; each page's own config sits above the markers (`STG` for stage.js).
- **Everything on Claude in the apps runs on Opus 5.6** (`ASKM` in ask.js; owner, Dec 21, 2026): the Ask, the reporters and
  every search at high effort, reading picks and bet-slip screenshots at low effort. When the viewer's account can't use it,
  the answer says so. Several picks: verdict list, chance all hit, then each pick's bet card, write-up and analytics.
- A question about a coach, a game plan or the news searches the web first (`PLANQ`), then answers with the app's numbers
  and shows its sources. The search box hands anything that isn't a name to the Ask.
- **Reporters are for game plans and what the coaches said, not injury reports** (owner, Dec 21, 2026, after they came back
  with injuries). One per game (Game plan tab, or a tap on the front page's list), one per player (Write-up tab), one per
  pick in the Ask. They look up who coaches each side, search that name, and return quotes, each side's plan, role changes and who it
  touches, every item with its source and day. `repClean` drops injury-only items, ESPN, and links the search didn't
  return. Notes stay on that device for the day and show as "plan ↑/↓" on Props rows and in the Ask's prompt.
- A build ships saved notes: `logs/reporter/<sport>_*.json` ({"at", "games": {game id or "2026-12-22 NY@CLE": notes}}), the
  same shape; the page shows whichever is newer. When writing them here: WebSearch works, the news sites themselves can't
  be opened, so put words in quotation marks only when two searches show the same words, and paraphrase the rest.
- `mk_soccer.py` no longer matches the NFL page (its docstring lists the five rules to fix first).

## You vs the app: the owner's real bets (Dec 22, 2026)

- In the NBA app only (More, or the card on My picks): `app/shared/bets.js` + `.css`, injected between the BETS markers. The owner
  is on a phone and has far too many bets to type or screenshot; Pikkit has no public API, so they scroll the settled bets while
  screen recording and pick the video. The page cuts it into stills on the phone (one per half screen of scroll), Claude reads
  them (Opus 5.6, low effort, 5 pictures a call, two at a time, only after a tap), the owner checks the list, then it saves.
- Saved to the app's db, collection `bets` (owner only: read and write), 120 bets a doc. It isn't `picks`: imported bets never
  enter the app's own record. Any sport. Never store stakes, payouts or balances.
- The page: record by number of legs, by kind, by player, parlays that missed by one leg, and legs on the app's YES against legs it
  didn't call (`appOn`, from the graded close lines, which go back two weeks; the call is stamped on the leg when it's saved).
  Under 20 of a kind says "too few to judge". The Ask reads it with `my_bets`.
- Tested on made-up histories (`app/tests/`): 58 of 58 bets at a slow scroll. **A fast scroll loses bets**: 49 and 42 of 58 came through
  whole in two tests at 1,500 px/s, and in the second one 13 were missing with no warning at all (Dec 27). Tell the owner to scroll slowly.
  Not yet proven on a real phone.
- A recording sent in the chat instead: `research/pikkit_video/README.md` (scripts that read real Pikkit screens; work outside the repo).

## Results and paused kinds (Dec 20, 2026)

- Owner: grade the apps' calls, but only lines "close to the actual real line" (no -1000 picks). Close = the market's
  chance 35-65% (soccer: the model's). The Results tab in each app shows each day's close lines with ✓ / ✗, the record
  by kind of call and by stat and side. `python -m pickcheck.grade --results` prints it.
- A kind with 20+ close lines and a record clearly under 50% has its YES paused (apps and CLI say NO with the reason)
  until it recovers; since Dec 22, 2026 also when 20+ YES calls have shown they aren't 55% shots (90% upper bound under
  55%). NBA assists unders were paused through Dec 21 and came back Dec 22 (YES-type calls 27 of 58, so still weak); `kinds.json` has the current list. Say so in write-ups when a pick falls in a paused kind. The Results tab's
  "What to trust right now" lists each kind.
- Scans save what the model expected (`mean`, `min_proj`), so each miss says why: by a hair, a different workload, or
  production.
- Soccer builds save their close lines to `logs/scans/soccer_*.json` (commit them with the other scans); they're graded
  from FPL (Premier League) and the Highlightly box scores (La Liga).

## The Dec 22 rebuild (the owner: "full reins, do anything, make it a billion times better")

Dream up features, never numbers: every number on the pages comes from the data. What it added, all in `app/shared/stage.js` + `.css`
unless a file is named:
- **One honest number.** `anchorPlayers()` moves each player's simulated games onto the real chance at his posted line, so the
  lab, the ladder, the slip and the Ask all show the same chance. The rule in words for the Ask is `ruleText()`.
- **Every book's own number** (`pickcheck/books.py`; rows carry `bk` and `ladder`), "my book" (kept in the app's `prefs`), and the
  chance at each one. A number that sticks out from the other books is not a bargain (NBA: 52% of 195, where a gap that size
  should have hit 59%).
- The two-host show was removed the same day (owner: "no point of it"). Don't bring it back. `show.json` and
  `show.mp3` no longer exist, so leave them out of every app update. The daily board task's saved prompt matches
  `docs/runner_prompt.md` again (Dec 22, 2026).
- **You vs the model**: ten big-name lines a day, over or under, settled from the next build's results (`duel` in the app's db).
- **Slip builder** and "run 100 nights": the likeliest legs, one per game, the chance all hit, how slips built that way have done.
- **In-game check** (NBA points, rebounds, assists): what he has at the end of a quarter -> the chance from there. Checked on 14,000
  real quarter breaks (`research/nba_live_calc.py`).
- **What if he sits**: lines with a questionable teammate, run both ways (`both_ways` in `pro.py`).
- **Late news** (`pickcheck/latenews.py`): on 120 graded lines whose teammate was ruled out after the line was posted, the over hit
  62% and the books' old number had said 50% (`research/late_news.py`). Books move within minutes, so say to check the number.
- Your guys (follow a player), jerseys drawn in team colors, the dock, the More sheet.
- Tried and dropped: correcting each stat from its own past results (made predictions worse), chasing the odd-number book.

## Two model corrections (Dec 22, 2026; after the app leaned LeBron rebounds over assists and was wrong on both)

- `nba/selfcheck.py`: a daily walk-forward check of this season's NBA projections by size; rates are scaled by how
  projections of that size have come in (points and assists always, rebounds only when they've drifted).
- `lean.py`: the average gap between the model and the books on a stat is a bias, not a hundred opinions, so it's taken out
  of every line of that stat (this slate plus two weeks at half weight; prices only, never results). `scan` measures it and
  saves `calibration/lean.json`; typed picks use the saved one for 10 days. `model_raw` keeps the untouched chance.
- Graded real lines, Brier: NFL .2592 -> .2550, NBA .2558 -> .2542. **The books are still sharper (.2451, .2497)**, so the YES
  rule stands. Tests: `python research/lean_tests.py` (it also scores the Dec 21 board's old and new chances, saved before
  grading), `research/nba_tests16_selfcheck.py`; the ideas that failed are in `research/lines_results_dec22.json` and the Lab.
- LeBron himself barely moves with either: that call was a normal miss. Say so if asked; don't claim it's fixed.

## Keeping it current

- Data refreshes itself (current seasons every few hours; finished games cached forever).
- Rebuild the records about once a month in season (commands in README.md) and commit `pickcheck/calibration/`.
- The first run in a fresh container re-downloads data into `data/` (not committed): NFL play-by-play takes ~1 minute,
  NHL box scores ~3 minutes the first time.
