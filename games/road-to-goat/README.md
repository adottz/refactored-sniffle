# Road to GOAT

A soccer career game: an interactive story with an in-game phone, on top of a real match and season engine. Plain scripts, no build step. Open `index.html` to play.

| File | What it holds |
| --- | --- |
| `data.js` | Leagues, clubs, coaches, rivals, nations and the GOAT ladder (checked December 2026; ratings are estimates) |
| `engine.js` | Season calendar, matches, growth, transfers, awards. `S` is the whole save |
| `story.js` | Story cards, chats, feeds, scripted events, the live narrator's prompts and rules |
| `art.js` | All drawings (SVG): player, kits, badges, scenes |
| `ui.js`, `style.css` | Screens, saving, match play |

Published as a claude.ai artifact with the `sample` (live narrator, web lookup), `db`, `user` and `ui` capabilities. Without them it falls back to the built-in story and saves in the browser. Saves are keyed by slot, so keep old `S` fields loadable when you change the engine.
