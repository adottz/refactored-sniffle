# Handoff: working on Road to GOAT

Read `README.md` first (files, systems, rules). This is the rest: how to change it without breaking it.

## State (27 December 2026)
- Everything asked for so far is built, tested and live. Branch: `claude/nifty-ramanujan-n6tt64`. No pull request unless asked for.
- Live game: artifact slug `b9eef80d-66eb-404e-b120-88320905b87c`, last updated version `1798357400-2782`.

## Updating the live game
1. `list_files` on the slug: it gives the live version and a hash per file. Compare with the local files.
2. `publish_files` with that `base_version` and only new or changed files (`js`, `css`, `index.html`, `img/`). README, HANDOFF and `tools/` stay out. Patch mode keeps the rest.
3. Say "updated", not "published": it is private to its owner.
4. A new script also needs its tag in `index.html` (order matters, all scripts share one scope).

## Testing (`tools/test/`)
- `node dupall.js` (no top-level name twice), `node lint.js` (11 known findings: `module`, `FCM`), `node --check` on every edited file.
- `./batch.sh "conn=run.js cases/conn.js {\"cut\":60}" "a=monkey3.js a 45"` runs up to four at once. Output in `/tmp/rtg-test`.
- `run.js <case> '{"cut":600,"start":{...}}'` runs `T(name, fn)` in the real page (`ok say ans wait to fresh0`). The default player is 17; `S.p.by = 2004` makes an adult.
- `monkey3.js a..e <secs>` taps at random. `multi.js <width> <dark 1|0> <film|feed> <prefix> <list.json>` takes screenshots. `python3 sheet.py out.png <height> names...` joins them, from inside the folder with the pictures.
- `tools/bundle.py <out.html>` packs the game into one file (no cloud saves or live writing there).

## Traps
- `S` is null while scripts load. `S.tm` is the engine's team-mate stats, `S.wed` is a year: check a key is free before using it.
- Scene effects: the whole `fx` may be a function `() => ({ cash: ... })`, a single key may not.
- The last `SCN` with an id wins. Answers are an array; scenes that build answers use `SCF`.
- Season slots 0 to 89, END is 80, ROLL is 89.
- Old saves must keep loading: `city.js`, `town.js` and the old chapters in `arcs.js` stay for them.
- CSS class `mt` belongs to the match screen, `.full` uses the club colour. Touch targets at least 44px, check 360px wide.

- Truth: nobody goes into `S.lv.with` from a plan. Use `arrSet()` (they arrive on a day) or `moveHome(k, { late: 1 })`. New messages need `...stp()` for date and time, new facts from the model go through `factOk()`.
- `msg(id, t, raw, must)` can be refused: one unasked text a day, and people you never answer write less and less. Pass `must` only for a direct answer to something the player just did.
- `c.n` never holds emoji, `c.nn` is the name as saved in the phone. An open chat is redrawn without touching the text box (`draw()` in feed.js).
- Match day (`md.js`): the version of each scene is stored in `S.md.v`, because answers are built again after a reload. `S.md.st` fixes start, bench or out once the team sheet is up. New scenes go in `MDS`, one-liners in `MDL`; `cases/md.js` reads every one.
- Texting tests: `cases/msg.js`, `cases/txt.js` (built-in answers) and `cases/txa.js '{"ai":1}'` (scripted model).

## Tone
Second person, present tense, short concrete sentences, contractions, dark humour, swearing by default (there is a switch). No whimsy. People talk like where they are from. No slurs.

## Limits
- No explicit sex: fade out. Romance, clubs, gambling only from 18 and only with invented adults.
- Real players and coaches only in light, harmless football lines. Creators, celebrities and federation people are invented. No scandal about real clubs. No official crests, photos or EA material. Do not fetch EA's site (it forbids automated use).
- Self-harm text opens the help page (`HURT`).

## Known gaps
- Never tested: one career played from start to forced retirement, the live-written parts with the real model, a real iPhone.
- A match closed halfway is not saved.
- Small: `FC Twente` rating 76 (78 intended); `setNum` breaks when `S.ps` is null; god mode cannot split one fee over several signings.
