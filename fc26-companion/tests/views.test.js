// Every screen, drawn for the sample career and for random ones: nothing may throw, and no
// programming value (undefined, NaN, [object Object]) may reach the page. This catches what the
// engine tests cannot see: a view or a picture that breaks on one kind of goal, event or post.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildWorld, previewUpcoming } from '../src/engine/world.js';
import { GOAL_TYPES, EVENT_TYPES } from '../src/engine/career.js';
import { homeView } from '../src/ui/views/home.js';
import { matchdayView } from '../src/ui/views/matchday.js';
import { showsView } from '../src/ui/views/shows.js';
import { feedView } from '../src/ui/views/feed.js';
import { logView } from '../src/ui/views/log.js';
import { mediaView } from '../src/ui/views/media.js';
import { careerView } from '../src/ui/views/career.js';
import { goalDiagram } from '../src/ui/pictures.js';
import { randomCareer } from './gen.js';

const BAD = /\bundefined\b|\bNaN\b|\[object Object\]/;
const MEDIA_TABS = ['now', 'people', 'outlets', 'programmes', 'sources'];

// The same app object main.js builds, without the browser around it.
function appFor(state) {
  const club = state.club;
  return {
    state,
    world: buildWorld(state),
    ui: { tab: 'home', bundleId: null, preview: false, episodeId: null, showProgram: '', showBundle: '', feedPlatform: 'all', feedBundle: '', feedLimit: 60, logMode: 'match', mediaTab: 'now', mediaQuery: '', open: new Set(), confirmDelete: '', formErrors: [] },
    drafts: {
      // A match draft with one goal of every type, so every row of the form is drawn.
      match: { date: '2026-08-16', comp: 'league', home: '1', score0: String(GOAL_TYPES.length), score1: '0', played: true, started: true, minutes: '90', goals: GOAL_TYPES.map((g, i) => ({ min: String(5 + i * 7), type: g.id, assist: '' })), assists: [{ min: '88', scorer: '' }], moments: [], yellow: '0', penMissed: '0', position: state.player.position },
      event: { type: 'transfer', date: '2026-08-20' },
      upcoming: { date: '2026-08-23', comp: 'league', home: '1' },
      player: { ...state.player, number: String(state.player.number ?? ''), clubId: club.custom ? 'custom' : club.id, clubName: club.custom ? club.name : '', clubLeague: club.league, clubTier: club.tier },
      post: {},
    },
    status: { mode: 'memory', text: 'Saved in this browser only.', kind: 'warn' },
    caps: { downloads: null },
    pv: undefined,
    previewData() {
      if (this.pv === undefined) this.pv = previewUpcoming(this.world);
      return this.pv;
    },
  };
}

// Every screen a user can reach, by name.
function drawAll(app) {
  const out = [];
  const { ui, world } = app;
  const draw = (name, fn) => {
    let html;
    try { html = fn(); } catch (e) { assert.fail(`${name} threw: ${e.stack.split('\n').slice(0, 3).join(' | ')}`); }
    out.push([name, html]);
  };
  draw('home', () => homeView(app));
  for (const b of world.bundles) { ui.bundleId = b.id; draw(`matchday ${b.id}`, () => matchdayView(app)); }
  if (app.state.upcoming?.date) { ui.preview = true; draw('matchday preview', () => matchdayView(app)); ui.preview = false; }
  draw('shows', () => showsView(app));
  for (const b of world.bundles) for (const e of b.episodes) { ui.episodeId = e.id; draw(`episode ${e.id}`, () => showsView(app)); }
  if (app.previewData()?.pre) { ui.episodeId = 'preview'; draw('episode preview', () => showsView(app)); }
  ui.episodeId = null;
  for (const id of ['all', ...world.bundles.map((b) => b.id)]) { ui.feedBundle = id; draw(`feed ${id}`, () => feedView(app)); }
  for (const t of MEDIA_TABS) { ui.mediaTab = t; draw(`media ${t}`, () => mediaView(app)); }
  draw('career', () => careerView(app));
  for (const mode of ['match', 'upcoming']) { ui.logMode = mode; draw(`log ${mode}`, () => logView(app)); }
  ui.logMode = 'event';
  for (const t of EVENT_TYPES) { app.drafts.event = { type: t.id, date: '2026-08-20' }; draw(`log event ${t.id}`, () => logView(app)); }
  return out;
}

function checkCareer(state) {
  const screens = drawAll(appFor(state));
  for (const [name, html] of screens) {
    assert.equal(typeof html, 'string', `${name} drew nothing`);
    const m = html.match(BAD);
    if (m) assert.fail(`${name} shows "${m[0]}": …${html.slice(Math.max(0, m.index - 80), m.index + 40)}…`);
  }
  return screens.length;
}

test('every goal type draws a highlight diagram', () => {
  for (const g of [...GOAL_TYPES.map((x) => x.id), undefined, 'not-a-type']) {
    for (const side of ['left', 'right', undefined]) {
      const svg = goalDiagram({ goalType: g, side, seed: 'm01:0' });
      assert.ok(svg.includes('marker-end'), `${g} (${side}) has no shot line`);
      assert.doesNotMatch(svg, BAD, `${g} (${side})`);
    }
  }
});

test('every screen of the sample career draws cleanly', () => {
  const state = JSON.parse(readFileSync(new URL('./fixtures/career-dortmund-madrid.json', import.meta.url), 'utf8'));
  assert.ok(checkCareer(state) > 50);
});

// FC26_VIEW_CAREERS=100 npm test draws more.
const COUNT = Number(process.env.FC26_VIEW_CAREERS) || 16;
for (let i = 0; i < COUNT; i++) {
  const seed = 5000 + i * 104729;
  const tidy = i % 2 === 0;
  test(`every screen draws cleanly: random career ${i + 1} (seed ${seed}${tidy ? ', tidy' : ''})`, () => {
    checkCareer(randomCareer(seed, { tidy }));
  });
}
