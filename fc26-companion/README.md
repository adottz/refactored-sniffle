# FC 26 career companion

A phone-first page to open after each match of an EA Sports FC 26 player career. You log what happened in
the game, and the companion builds the media world around your player: studio shows, interviews,
newspapers, social media and the matchday as it runs under the competition's media rules. Coverage grows
as the player becomes better known.

It is a fan-made companion. It is not made by or connected with EA Sports, UEFA, any broadcaster, any
outlet or anyone named in it. **Everything about your player is simulated and labelled as such.**

The page opens on a sample career (a made-up player, Adrián Peralta) so you can see it working. Start your
own from Home or Career.

## Using it after a match

1. **Log** the game: date, competition, opponent, score, minutes, the in-game rating, goals (minute and
   type, e.g. 67 or 90+3), assists, cards and any moments worth sharing. Kick-off time is optional. Left
   empty, European, international and weekday games are taken as evening kick-offs, and other weekend
   games as afternoon ones.
2. **Matchday** shows the media day in order, from the day before to the next morning: the
   press conference, the pre-match interview, the match, flash interviews, the press conference after the
   game, the mixed zone, the studio shows, the papers and the posts.
3. **Interviews** wait for your answers. Each question offers a few answers in different tones; what you
   pick is quoted in the papers and moves fan mood and fame a little. Walking past the reporters is allowed.
4. **Shows** are transcripts of simulated episodes. Pundits predict, disagree and later come back to what
   they said.
5. **Feed** is the reaction by platform (X, Instagram, TikTok, YouTube, Reddit). You can post as your player.
   Reach depends on your following on that platform, whether the kind of post suits the result, and how
   often you have posted that day. Celebrating after a defeat can turn fans against you.
6. **Next fixture** (on Log) gives the build-up before you play. Predictions made then are checked once
   you log the result.
7. **Events** (on Log): transfers and loans, interest and bids, call-ups, injuries, awards, contracts,
   sponsorships, the captaincy.
8. **Media** lists who covers you now and why, plus every real person, outlet and programme the companion
   uses, with its sources.

Fame runs from 0 to 100 through five stages: Unknown prospect, Promising young player (15), Breakout star
(35), Established international player (55) and Global superstar (75). It decides which media follow you.
Club media come first, then the league's national media, then international outlets and the big studio
shows. Your nationality brings in your home country's media (the Dominican Republic has its own outlets).

## What is real and what is simulated

Every card carries one or more of three labels:

- **CAREER SIMULATION**: made up from your career. Every show, interview, article and post about your player.
- **REAL-WORLD FACT**: checked against a dated source in the registry, such as a presenter's role, a
  programme's format or a record. Only these facts are shown as real.
- **UNVERIFIED RUMOR**: transfer talk from fictional accounts, after interest you logged or a big night. It
  is part of the simulation and may never come to anything.

The rules the generator follows:

- Real presenters, pundits and reporters appear only in three places, all labelled: simulated broadcasts,
  simulated interviews (as the interviewer) and simulated articles (as the byline). Each person stays in
  the role the sources show: a host hosts, an analyst analyses, a transfer reporter reports transfers.
- No real person posts on social media in the companion. Personal social handles are left empty, because
  none could be verified.
- Official club and competition accounts post only plain simulated updates (the starting line-up, the
  full-time score, match photos, Player of the Match) under their verified handles. Career settings can turn
  them off.
- Rumours come only from fictional accounts, and no real reporter carries a rumour. Transfer reporters
  appear only when you log transfer news, and report only what you logged.
- Nothing is presented as a real exclusive, a private conversation or something said on air. Nobody real
  is given an allegation.
- Where a programme's current line-up could not be confirmed, the people are fictional and say so.
  El Chiringuito's panellists, for example, are described only by which club they support.
- Fictional accounts and usernames have no handles and are marked "Fictional account".

## How the matchday follows the rules

The running order uses the rules that could be verified, and each step shows where it comes from:

- **Champions League**: UEFA's club competition regulations for 2026/27. Examples: the press
  conference the day before, the pre-match interview, the super-flash and flash interviews, and the press
  conference after the game, which starts no later than 20 minutes after the final whistle. The mixed zone
  is included.
- **Premier League**: the media access changes reported for 2025/26, the latest found.
- **LaLiga**: the league's players' guide and established practice.
- **Other competitions**: general practice, marked as such.

Each interview says which rule or practice gives the reporters access to you. The companion does not
invent access beyond that.

## Research and its limits

The registry (`registry/*.json`) was checked on 10 December 2026. It holds 50 people, 32 outlets,
16 programmes, 20 clubs, 7 national media scenes (England, Spain, Germany, France, Italy, the United States,
the Dominican Republic), UEFA's three club competitions and 133 sources. Notes with links are in
`research/notes.md`.

- Every fact comes from web searches. Direct page fetches were blocked in the environment it was built in,
  so most facts rest on search results that summarise the cited page. The notes mark items that have only
  one source.
- Facts that could not be confirmed stay uncertain and are not presented as established. Peter Schmeichel,
  for example, is listed as an occasional contributor to CBS's Champions League coverage (last confirmed
  March 2026), not as part of the regular UCL Today desk.
- Rosters, roles and rules change. Before relying on a fact, check its source in the Media tab.

## Saving your career

- **Opened in Claude** (the published page): your career is saved privately in your own Claude account.
  Each person who opens the page has a career of their own, so sharing the page shares the app, not your
  career. Each season is saved separately and only what changed is written, so a long career stays quick to save.
- **The copy on your device** shows as soon as the page opens, while your account answers. If the account
  cannot be reached (no signal, a slow connection), the status line says so: your changes are kept on the
  device and saved to your account once it answers, merged with anything you changed meanwhile on another
  device. If the career was replaced on the other device (a new career or a restored backup), that career
  wins and the page tells you. If it was deleted there, it is deleted here too and does not come back.
- Starting a new career, restoring a backup and deleting need your saved career to have answered first.
  Until it has, the page asks you to try again in a moment, so nothing is overwritten by mistake.
- **A page you can only view, or a page opened from a file**: the career is kept in this browser only, and
  browsers can clear that. The status line says which applies.
- **Backups**: Career → Copy backup gives you the whole career as text. Save backup file does the same as a
  file where the page can save files (on an iPhone the share sheet opens, so you can keep it in Files); where
  it cannot, the page says so. Restore from file, or paste a backup, takes it back. A backup that cannot be
  read is refused, and the current career stays as it is.

If a change ever cannot be applied, the career is put back as it was, nothing is saved, and the form keeps
what you typed. If a screen ever cannot be drawn, it says so and offers a way back. Your data is not touched.

## For developers

```sh
npm install                     # esbuild, for the build only
npm test                        # engine, registry, real-people rules, saving, random careers, every screen
FC26_CAREERS=300 npm test       # more random careers through the engine checks
FC26_VIEW_CAREERS=100 npm test  # more random careers drawn screen by screen
node build.mjs                  # writes dist/index.html, one self-contained page
```

- `src/engine/` is plain JavaScript with no DOM. The same career always gives the same coverage (seeded
  by the career and each entry), and adding a later match does not change the coverage of earlier ones.
- `src/ui/` draws the page. Views are functions that return HTML, so the tests can draw them without a browser.
- `src/ui/store.js` saves the career: one document for the career and one collection per season in the
  viewer's private space, written only where something changed, with a copy on the device. `tests/store.test.js`
  runs it against `tests/fake-db.js`, a stand-in that follows the platform's path, size and access rules.
- `registry/` holds the verified data. Every person, outlet, programme and rule needs sources and a date,
  and the tests refuse anything else.
- `dist/index.html` is committed. Rebuild it and commit it with any change to `src/` or `registry/`.
- `tests/gen.js <seed> <position> <pronoun> <club>` prints a whole generated career for reading through.
