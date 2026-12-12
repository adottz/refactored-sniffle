// Every screen, drawn for the sample career and for random ones: nothing may throw, and no
// programming value (undefined, NaN, [object Object]) may reach the page. This catches what the
// engine tests cannot see: a view or a picture that breaks on one kind of goal, event or post.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildWorld, previewUpcoming } from '../src/engine/world.js';
import { GOAL_TYPES, EVENT_TYPES } from '../src/engine/career.js';
import { homeView, fameFigure } from '../src/ui/views/home.js';
import { statsView, statsFigures } from '../src/ui/views/stats.js';
import { saveLive } from '../src/engine/interviews.js';
import { liveRecord, LIVE_PLAN } from '../src/engine/ai.js';
import { matchdayView } from '../src/ui/views/matchday.js';
import { showsView } from '../src/ui/views/shows.js';
import { feedView } from '../src/ui/views/feed.js';
import { logView } from '../src/ui/views/log.js';
import { mediaView } from '../src/ui/views/media.js';
import { careerView } from '../src/ui/views/career.js';
import { goalDiagram, fameChart, ratingChart, contribChart } from '../src/ui/pictures.js';
import { randomCareer } from './gen.js';

const BAD = /\bundefined\b|\bNaN\b|\[object Object\]/;
const MEDIA_TABS = ['now', 'people', 'outlets', 'programmes', 'sources'];

// The same app object main.js builds, without the browser around it.
function appFor(state) {
  const club = state.club;
  return {
    state,
    world: buildWorld(state),
    ui: { tab: 'home', bundleId: null, preview: false, episodeId: null, showProgram: '', showBundle: '', feedPlatform: 'all', feedBundle: '', feedLimit: 60, logMode: 'match', mediaTab: 'now', mediaQuery: '', open: new Set(), confirmDelete: '', formErrors: [], reading: null, statsSeason: '', confirmLive: '' },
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
  // Stats for each season and the whole career, with its charts at a phone's and a tablet's width.
  const seasons = [...new Set(world.bundles.filter((b) => b.kind === 'match' && b.match.played).map((b) => b.season))];
  for (const season of [...seasons, 'all', '']) {
    ui.statsSeason = season;
    draw(`stats ${season || 'latest'}`, () => statsView(app));
    for (const W of [320, 700]) {
      draw(`ratings chart ${season || 'latest'} ${W}`, () => { const f = statsFigures(app); return f.ratings.points.length >= 2 ? ratingChart(W, 240, f.ratings).svg : ''; });
      draw(`contrib chart ${season || 'latest'} ${W}`, () => contribChart(W, 220, statsFigures(app).contrib).svg);
    }
  }
  ui.statsSeason = '';
  if (world.fame.history.length >= 2) for (const W of [320, 700]) draw(`fame chart ${W}`, () => fameChart(W, 220, fameFigure(app)));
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

// The page's Claude features as the views see them (src/ui/ai.js), without a model behind them.
function fakeAi(over = {}) {
  return {
    fn: () => {},
    off: '',
    imagesOff: '',
    images: { maxCount: 4, maxInputBytes: 5000000, mediaTypes: ['image/jpeg', 'image/png', 'image/webp'] },
    reader: { files: [], urls: [], busy: '', error: '' },
    live: { busy: '', error: '', failed: '', confirm: '' },
    reply: { busy: false, error: '' },
    canRead() { return !!(this.fn && this.images); },
    canLive() { return !!this.fn; },
    planFor: (iv) => LIVE_PLAN[iv.kind] || LIVE_PLAN.flash,
    ...over,
  };
}

test('the screen reader and live interviews draw cleanly in every state', () => {
  const state = JSON.parse(readFileSync(new URL('./fixtures/career-dortmund-madrid.json', import.meta.url), 'utf8'));
  const app = appFor(state);
  const clean = (name, html) => {
    assert.equal(typeof html, 'string', `${name} drew nothing`);
    const m = html.match(BAD);
    if (m) assert.fail(`${name} shows "${m[0]}": …${html.slice(Math.max(0, m.index - 80), m.index + 40)}…`);
    return html;
  };
  const log = (name) => { app.ui.logMode = 'match'; return clean(name, logView(app)); };

  // The screen reader on Log.
  app.ai = fakeAi();
  assert.match(log('reader, empty'), /Fill it in from your screens/);
  app.ai.reader = { files: [{}, {}], urls: ['blob:a', 'blob:b'], busy: '', error: '' };
  assert.match(log('reader, two pictures'), /Read with Claude/);
  app.ai.reader.busy = 'thinking';
  assert.match(log('reader, reading'), /data-act="shot-stop"/);
  app.ai.reader.busy = '';
  app.ai.reader.error = 'Claude could not be reached just now.';
  assert.match(log('reader, error'), /could not be reached/);
  app.ai.reader.error = '';
  app.ui.reading = { filled: ['Score: 3-1', 'Your rating: 8.4'], missing: ['The date of the match (the screens do not show it)'], warnings: ['Check the minute of your second goal.'] };
  assert.match(log('reader, filled'), /Filled in from your screens[\s\S]*Still to add by hand/);
  app.ui.reading = { filled: [], missing: [], warnings: [] };
  assert.match(log('reader, nothing read'), /Nothing could be read/);
  app.ui.reading = null;
  app.ai = fakeAi({ images: null, imagesOff: 'Claude cannot take pictures here.' });
  assert.match(log('reader, pictures off'), /cannot take pictures/);
  app.ai = fakeAi({ fn: null, off: 'Claude was not allowed for this page.' });
  assert.match(log('reader, Claude off'), /not allowed/);

  // A live interview on Matchday, from the offer to the saved transcript.
  const b = app.world.bundles.find((x) => x.interviews.some((i) => i.status === 'pending' && i.kind !== 'panel'));
  const iv = b.interviews.find((i) => i.status === 'pending' && i.kind !== 'panel');
  app.ui.bundleId = b.id;
  const md = (name) => clean(name, matchdayView(app));
  assert.doesNotMatch(md('live, Claude off'), /Start the interview/);
  app.ai = fakeAi();
  assert.match(md('live, offer'), /Start the interview/);
  app.drafts.live = { ivId: iv.id, turns: [], answer: '' };
  app.ai.live = { busy: 'ask', error: '', failed: '', confirm: '' };
  assert.match(md('live, first question coming'), /Reading up on your game/);
  app.ai.live = { busy: '', error: '', failed: '', confirm: '' };
  app.drafts.live.turns = [{ q: 'How did the free kick feel?', a: 'Brilliant.' }, { q: 'And the week ahead?', a: '' }];
  const waiting = md('live, waiting for an answer');
  assert.match(waiting, /id="live-answer"/);
  assert.match(waiting, /Finish here/);
  assert.match(waiting, /Simulated interview/);
  app.ai.live = { busy: '', error: 'Claude could not be reached just now.', failed: 'ask', confirm: '' };
  assert.match(md('live, question failed'), /Use a planned question/);
  app.ai.live = { busy: 'wrap', error: '', failed: '', confirm: '' };
  assert.match(md('live, writing up'), /Writing it up/);
  app.ai.live = { busy: '', error: '', failed: 'wrap', confirm: '' };
  assert.match(md('live, write-up failed'), /Save my answers as typed/);
  app.ai.live = { busy: '', error: '', failed: '', confirm: 'cancel' };
  assert.match(md('live, confirm cancel'), /Throw away/);
  // Walking out: the button, the question to be sure, then the end of the chat.
  app.ai.live = { busy: '', error: '', failed: '', confirm: '' };
  assert.match(md('live, can walk out'), /data-act="live-walk"/);
  app.ai.live = { busy: '', error: '', failed: '', confirm: 'walkout' };
  assert.match(md('live, confirm walk-out'), /It will be news[\s\S]*Stay and answer/);
  app.ai.live = { busy: 'wrap', error: '', failed: '', confirm: '' };
  app.drafts.live.end = { how: 'walkout', q: 'And the week ahead?' };
  app.drafts.live.turns = app.drafts.live.turns.slice(0, 1);
  assert.match(md('live, walked out'), /You walked out without answering/);
  app.drafts.live.end = { how: 'officer', line: 'That is enough for today.' };
  assert.match(md('live, press officer'), /Club press officer[\s\S]*That is enough for today/);
  app.drafts.live.end = null;
  app.drafts.live.turns = [{ q: 'How did the free kick feel?', a: 'Brilliant.' }, { q: 'And the week ahead?', a: '' }];
  const other = b.interviews.find((i) => i.id !== iv.id && i.status === 'pending' && i.kind !== 'panel');
  if (other) assert.match(md('live, another interview going'), /another live interview going/);

  // Saved: the transcript, with the tone and how the papers quote it.
  app.ai.live = { busy: '', error: '', failed: '', confirm: '' };
  const turns = [{ q: 'How did the free kick feel?', a: 'brilliant, honestly' }, { q: 'And the week ahead?', a: 'one game at a time' }];
  app.state = saveLive(app.state, iv.id, liveRecord(turns, { answers: [{ tone: 'confident', quote: 'Brilliant, honestly.' }, { tone: 'humble', quote: '' }] }, '2026-12-12T10:00:00Z'));
  app.drafts.live = null;
  app.world = buildWorld(app.state);
  const saved = md('live, saved');
  assert.match(saved, /Quoted as: “Brilliant, honestly\.”/);
  assert.match(saved, /Not quoted/);
  assert.match(saved, /You · Confident/);
  assert.match(saved, /Remove my answers/);
  app.ui.confirmLive = iv.id;
  assert.match(md('live, confirm remove'), /Remove your typed answers\?/);
  app.ui.confirmLive = '';

  // The UCL Today desk: set questions from each panellist, and the live offer.
  const pb = app.world.bundles.find((x) => x.interviews.some((i) => i.kind === 'panel'));
  const panel = pb.interviews.find((i) => i.kind === 'panel');
  app.ui.bundleId = pb.id;
  const desk = md('panel, offer');
  assert.match(desk, /Go on the desk/);
  assert.match(desk, /<b>Kate Scott:<\/b>/);
  assert.match(desk, /<b>Micah Richards:<\/b> (Most important question of the night|Before you go, I have to ask)/);
  assert.match(desk, /With Kate Scott, Thierry Henry, Jamie Carragher and Micah Richards/);
  app.drafts.live = { ivId: panel.id, turns: [{ q: 'Welcome to the desk!', a: 'Thanks', by: 'KATE' }, { q: 'Who is your favourite?', a: '', by: 'MICAH' }], answer: '' };
  app.ai.live = { busy: '', error: '', failed: '', confirm: '' };
  const onDesk = md('panel, live');
  assert.match(onDesk, /Live on the desk/);
  assert.match(onDesk, /Walk off the set/);
  assert.match(onDesk, /class="lq desk"><span class="who">Micah Richards/);
  app.drafts.live = null;
  app.ui.bundleId = b.id;

  // Something explosive: the heat on the answer, and what happened next on Matchday.
  const hot = [{ q: 'Was it a penalty?', a: 'The referee was a joke tonight', by: 'TABLOID' }];
  app.state = saveLive(app.state, iv.id, liveRecord(hot, { answers: [{ tone: 'fiery', quote: 'The referee was a joke tonight.', heat: 3, topics: ['referee'] }] }, '2026-12-12T10:00:00Z', { how: 'officer', line: 'That is enough.' }, iv));
  app.world = buildWorld(app.state);
  const blown = md('live, explosive');
  assert.match(blown, /class="heat h3">Explosive/);
  assert.match(blown, /It has blown up/);
  assert.match(blown, /Disciplinary charge/);
  assert.match(blown, /Club press officer/);
});

test('reply threads, the reply box and notifications draw cleanly in every state', () => {
  const state = JSON.parse(readFileSync(new URL('./fixtures/career-dortmund-madrid.json', import.meta.url), 'utf8'));
  const app = appFor(state);
  app.ai = fakeAi();
  app.drafts.reply = {};
  const clean = (name, html) => {
    const m = html.match(BAD);
    if (m) assert.fail(`${name} shows "${m[0]}": …${html.slice(Math.max(0, m.index - 80), m.index + 40)}…`);
    return html;
  };
  app.ui.feedBundle = 'm06';
  const feed = (name) => clean(name, feedView(app));
  const plain = feed('feed, no replies');
  assert.match(plain, /data-act="reply-open" data-bundle="m06" data-post="m06:s:fan-ft-0"/);
  assert.match(plain, /class="av"/);
  assert.match(plain, /<span class="vh"> likes<\/span>/);
  assert.match(plain, /Notifications/);
  // The box under a post, then under a comment, in each state.
  app.ui.replyTo = { bundle: 'm06', post: 'm06:s:fan-ft-0', to: '' };
  const box = feed('reply box');
  assert.match(box, /id="f-reply"/);
  assert.match(box, /Reply to Dortmund Faithful/);
  assert.match(box, /this uses your Claude usage/);
  app.ai.reply = { busy: true, error: '' };
  assert.match(feed('reply box, posting'), /Posting your reply[\s\S]*data-act="reply-stop"/);
  app.ai.reply = { busy: false, error: '' };
  app.ui.replyError = 'Type your reply first.';
  assert.match(feed('reply box, error'), /Type your reply first/);
  app.ui.replyError = '';
  app.ai = fakeAi({ fn: null });
  assert.doesNotMatch(feed('reply box, no Claude'), /this uses your Claude usage/);
  app.ai = fakeAi();
  app.ui.replyTo = { bundle: 'm06', post: 'm06:s:fan-ft-0', to: 'm06:s:fan-ft-0~0' };
  assert.match(feed('reply box under a comment'), /Reply to topbins88[\s\S]*class="quoted"/);
  app.ui.replyTo = null;
  // Replies saved: a kind one, a heated one, and a deleted one; the delete question.
  const r = (id, over) => ({ id, ref: 'm06', post: 'm06:s:fan-ft-0', to: null, toUser: 'Dortmund Faithful', toText: '', text: 'Thank you', at: '2026-12-12T10:00:00Z', platform: 'x', tone: 'kind', heat: 0, topic: 'fans', funny: false, apology: false, quote: 'Thank you', by: 'quick', ...over });
  app.state = { ...app.state, replies: [r('r-v1', {}), r('r-v2', { to: 'm06:s:fan-ft-0~0', toUser: 'topbins88', text: 'Our fans are pathetic', tone: 'rude', heat: 3, quote: 'Our fans are pathetic' }), r('r-v3', { post: 'm06:s:rival', text: 'Gone', heat: 2, tone: 'rude', topic: 'rival', deleted: true })] };
  app.world = buildWorld(app.state);
  const saved = feed('feed with replies');
  assert.match(saved, /id="cm-r-v1"/);
  assert.match(saved, /class="heat h3">Rude · Explosive/);
  assert.match(saved, /You deleted this reply/);
  assert.match(saved, /answered you/);
  assert.match(saved, /data-act="goto-post"/);
  app.ui.confirmReplyDel = 'r-v2';
  assert.match(feed('confirm delete'), /People already have screenshots/);
  app.ui.confirmReplyDel = '';
  app.ui.feedBundle = 'all';
  feed('whole career with replies');
  app.ui.bundleId = 'm06';
  const md = clean('matchday with a heated reply', matchdayView(app));
  assert.match(md, /It has blown up/);
  assert.match(md, /Your reply to topbins88/);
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
