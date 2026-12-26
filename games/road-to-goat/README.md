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
| `live.js` | The live narrator (streamed), phone calls, sounds, voices, dictation |
| `feed.js`, `tabs.js`, `phone.js`, `ui.js` | Story feed, season and legacy, the phone, saving and everything else on screen |
| `pics.js`, `art.js`, `img/` | Photos, shirts painted in club colours, badges |
| `tv.js`, `media.js` | TV shows and newspapers, loaded only when opened |

## Rebuilding parts

- `tools/pics.py <folder>` cuts the generated picture sheets into `img/`. A new picture also needs its name in `HAVE` (`pics.js`).
- `tools/keeper.py` renders the goalkeepers and the goal backdrop.
- `tools/build-squads.py` writes `squads.js` from saved squad lists. `tools/build-media.sh` builds `media.js`.

## Rules the game keeps

- Real players and coaches appear by shirt or place, never with a face, and only in light football moments. People with faces are invented adults.
- Trophies, badges and shirts are generic. Player ratings are this game's own estimates.
- Squads are real for the top divisions of England, Spain, Italy, Germany and France (except Le Mans) and 12 other big clubs. Everybody else is generated.

## Publishing

It runs as a claude.ai artifact with the `sample`, `db`, `user`, `ui`, `tts` and `dictation` capabilities. Each is optional: without `sample` the written story answers, without `db` saves stay in the browser. Send every script, `style.css`, `index.html` and all of `img/`. Saves are keyed by slot, so keep old `S` fields loadable when the engine changes.
