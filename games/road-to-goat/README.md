# Road to GOAT

A soccer career game: an interactive story with an in-game phone, on top of a real match and season engine. Plain scripts, no build step. Serve the folder and open `index.html` to play.

Every script shares one global scope and `index.html` sets the load order, so a top-level name can exist only once across all files.

| File | What it holds |
| --- | --- |
| `data.js`, `squads.js` | Leagues, clubs, coaches, nations, the GOAT ladder; real squads as listed in December 2026 |
| `world.js`, `people.js` | Squads for clubs without a real list, transfers of team-mates, dressing-room messages |
| `engine.js` | Season calendar, growth, contracts, transfers, awards. `S` is the whole save |
| `match.js`, `moments.js`, `matchui.js` | The match engine, your moments in it, and the match screens |
| `story.js`, `scenes.js`, `talk.js`, `acts.js` | Written story: events, branching scenes, replies per person, answers to whatever is typed |
| `bio.js`, `start.js`, `begin.css` | How a life begins: reads a biography in plain words (age, people, club, wishes, who does the contracts), the creation screens, and what the world makes of it |
| `pre.js`, `summer.js` | The summer: the calendar of steps from the last night at home to the first match, friendlies, the tour, later summers, birthdays |
| `city.js`, `town.js` | The old city scenes, kept so that earlier saves still open, and what changes when you move to another club or city |
| `face.js`, `img/y*m.webp` | The character designer: skin, face and hair (`y12` to `y17` are the long curly ones), hair colour, own photo. The `y*m` pictures are masks (left half skin, right half hair) for repainting `y*.webp`. Also reads skin and hair words out of the biography |
| `mine.js` | What the player decides: what you call your mother, your people and friends, the "You decide" page (make it happen, make it true, more or less of something, chapters), house parties and what they cost |
| `say.js` | Typed sentences that really do something (number, position, transfers, buying, places, skipping time), questions and feelings |
| `arcs.js` | The chapter engine. Its own six storylines are retired: a save that is in one can finish it, new ones come from `runs.js` |
| `cine.js`, `cine.css` | Cinema mode: plays any story card as full-screen beats with faces, choices, timed answers and an end card |
| `hub.js` | The home screen, header, tab bar, season overview, and what people remember about you |
| `games.js` | The goal in perspective (canvas), swipe shooting, real-time saves, and the training games |
| `live.js` | The live narrator (streamed), sounds, dictation. There are no phone calls or voices: everybody texts |
| `feed.js`, `tabs.js`, `phone.js`, `ui.js` | Story feed, season and legacy, the phone, saving and everything else on screen |
| `pics.js`, `art.js`, `img/` | Photos, shirts painted in club colours, badges |
| `tv.js`, `media.js` | TV shows and newspapers, loaded only when opened |
| `past.js`, `skip.js` | The timeline (play on from any earlier moment) and skipping by days, matches, dates or years |
| `god.js`, `godui.js`, `fate.js` | God mode: typed orders and the page with sliders, and how a decided result is played out |
| `cast.js`, `bond.js`, `homes.js` | One fixed, editable face per person (grown and as a kid), the friend group, and where you live |
| `vox.js`, `names.js` | How people talk by country or borough, the swearing switch, and invented names by country |
| `goat.js`, `real.js`, `trade.js`, `moves.js` | The GOAT points, ratings on the FC 27 scale, transfer windows and coaches, and the scenes they cause |
| `days.js`, `runs.js`, `weeks.js`, `weeks2.js` | Preseason scenes, long street storylines and the scenes between matches |
| `heat.js`, `crowd.js`, `crowd2.js`, `after.js`, `press.js` | Rivalries, stadium noise and baiting, the match report, and press conferences |
| `natl.js` to `natl4.js` | National teams that call you, wait for you, or get told no |
| `react.js`, `acc.js`, `post.js`, `storm.js`, `cre.js`, `echo.js` | What the world makes of what you do: seven crowds, facts and who knows them, storms, creators, comments, the press officer, and meters that find their own level |
| `day.js`, `club.js` | The day: morning to night, the calendar, clashes; the training ground you walk round and your standing in the dressing room |
| `out.js`, `outing.js`, `trips.js`, `spots1.js`, `spots2.js`, `places.js` | Going out: venues, outfits, being spotted, flying to other cities, and the places you type your way into |
| `rel.js` | Dating: several people at once, what each one knows, wants and does about it |
| `world2.js`, `cards.js` | The football world without you, a personal rival, a coach under pressure; injuries, offers and milestones played as scenes |
| `biz.js` | Money by the week, staff (PR, lawyer, accountant, security, assistant), investments, contract talks at a table |
| `md.js`, `tools/morning.py` | The day of a match (`S.md`): kick-off times, the steps from waking up to the dressing room, a scene or one line for each, and the clock in between. The morning pictures |
| `worth.js` | Transfer values: `mvOf` for everybody, `mvMe` and `mvWhy` for you, the line over time (`S.mvh`), the Values page |
| `truth.js` | What is true right now: the clock (texting and calls use up the day), where everybody lives and what time it is there, what you said you would do (`S.prm`) and who is on the way (`S.arr`). `facts()` hands it to every prompt |
| `txt.js` | Texting: who answers now, later or not at all, how a conversation ends, suggested replies, who may write to you first and how often (`txMay`, `txMayG`), the check that nobody texts from a home they don't live in, and the chat prompts |
| `late.js`, `fresh.js`, `god2.js` | Five sizes of fame, getting older, life after football; preseason decisions and birthdays; god mode for life off the pitch |

## Rebuilding parts

- `tools/pics.py <folder>` cuts the generated picture sheets into `img/`. A new picture also needs its name in `HAVE` (`pics.js`).
- `tools/keeper.py` renders the goalkeepers and the goal backdrop.
- The place pictures (market, chapel, mosque, studio, boxing gym, ward, shelter, barber, car park, classroom, lake, stands, bedroom) are 3D scenes rendered in Blender.
- `tools/build-squads.py` writes `squads.js` from saved squad lists. `tools/build-media.sh` builds `media.js`.

## How a chapter works

`ARCS` in `arcs.js` holds each chapter: when it can start (`c`), its episodes (`eps`) and endings (`ends`). An episode is a scene tree like those in `scenes.js`. An option is `[label, effects, trust, next, lock]`; `next` can carry `fl` (flags for later episodes), `rm` (what the person remembers), `mini` (a game, with `w` and `l` branches) and `end`. Progress lives in `S.arc[id]` as `{ e, f, at, log, end }`. Typed answers go through `myWords` in `live.js`: the live narrator writes a short reaction and picks the closest road, so a chapter can never be derailed.

Load order matters: `arcs.js` and `games.js` come after `ui.js`, and `pre.js`, `summer.js`, `city.js`, `town.js`, `say.js`, `start.js`, `mine.js` come after those, in that order. `face.js` comes after `ui.js`.

## How the summer and the city work

`S.ps = { k, l, i, d }` is the summer: `l` is a list of steps (a scene, a free day or a friendly), `i` is where you are, `d` is days until matchday one. Scenes are written with `SCN(id, { n, who, bg, w }, text, options)`; `{coach}`, `{pal}`, `{barber1}` and the other tokens in `TK` are filled in when the scene plays.

`SPOT` in `town.js` holds the places. Each has story steps (`s`), waiting days between them (`gap`), what a step needs (`g`), and short visits for afterwards (`r`). Progress is in `S.lv`. `moveWorld()` swaps the people who belong to a club or a city when you transfer and brings them back when you return.

`doIt(text)` in `say.js` checks typed text against the rules in order. A rule returns what is now true (`n`), a scene text for when there is no narrator (`t`), effects, or something to run.

## Rules the game keeps

- Real players and coaches appear by shirt or place, never with a face, and only in light football moments. People with faces are invented adults.
- Before the 18th birthday there is no dating, nightclub, smoking or betting, whatever the biography says (`adult()`, `NOT18`). House parties and drinking exist, unglamorous, with a price (fitness, the coach, the family) and no brands or instructions. Text about hurting yourself opens a page with help lines instead of a scene (`HURT`).
- Trophies, badges and shirts are generic. About 330 ratings follow published FC 27 numbers, the rest are this game's own estimates.
- Squads are real for the top divisions of England, Spain, Italy, Germany and France (except Le Mans) and 12 other big clubs. Everybody else is generated.

## Publishing

It runs as a claude.ai artifact with the `sample`, `db`, `user`, `ui` and `dictation` capabilities. Each is optional: without `sample` the written story answers, without `db` saves stay in the browser. Send every script, `style.css`, `cine.css`, `begin.css`, `index.html` and all of `img/`. Saves are keyed by slot, so keep old `S` fields loadable when the engine changes.
