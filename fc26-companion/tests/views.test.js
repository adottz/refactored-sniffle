// Every screen, drawn for the sample career and for random ones: nothing may throw, and no
// programming value (undefined, NaN, [object Object]) may reach the page. This catches what the
// engine tests cannot see: a view or a picture that breaks on one kind of goal, event or post.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildWorld, previewUpcoming } from '../src/engine/world.js';
import { GOAL_TYPES, EVENT_TYPES, migrate } from '../src/engine/career.js';
import { nextFixture } from '../src/engine/calendar.js';
import { homeView, fameFigure } from '../src/ui/views/home.js';
import { statsView, statsFigures } from '../src/ui/views/stats.js';
import { saveLive } from '../src/engine/interviews.js';
import { liveRecord, LIVE_PLAN } from '../src/engine/ai.js';
import { matchdayView } from '../src/ui/views/matchday.js';
import { showsView } from '../src/ui/views/shows.js';
import { feedView } from '../src/ui/views/feed.js';
import { logView, trophyIdeas } from '../src/ui/views/log.js';
import { mediaView } from '../src/ui/views/media.js';
import { careerView } from '../src/ui/views/career.js';
import { phoneView, clock, whenListed, newestLine, dayLabel } from '../src/ui/views/phone.js';
import { phoneFor, phoneUnread, markRead } from '../src/engine/phone.js';
import { cabinetFor, BADGE_GROUPS } from '../src/engine/cabinet.js';
import { cabinetView, trophyShape, nearlyThere, latestBadges } from '../src/ui/views/cabinet.js';
import { wrappedFor, wrappedSeasons, seasonDone } from '../src/engine/wrapped.js';
import { wrappedView } from '../src/ui/views/wrapped.js';
import { fmtDate } from '../src/ui/util.js';
import { goalDiagram, fameChart, ratingChart, contribChart, valueChart } from '../src/ui/pictures.js';
import { valueHistory } from '../src/engine/value.js';
import { chantsFor } from '../src/engine/chant.js';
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
      fixture: { date: '2026-08-23', comp: 'league', home: '1' },
      fixread: {},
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
    phone() {
      if (this.phWorld !== this.world || this.phChoices !== this.state.choices) {
        this.ph = phoneFor(this.state, this.world);
        this.phWorld = this.world;
        this.phChoices = this.state.choices;
      }
      return this.ph;
    },
    cabinet() {
      if (this.cabWorld !== this.world) {
        this.cab = cabinetFor(this.state, this.world);
        this.cabWorld = this.world;
      }
      return this.cab;
    },
    value() {
      if (this.vWorld !== this.world) {
        this.v = valueHistory(this.state, this.world);
        this.vWorld = this.world;
      }
      return this.v;
    },
    chants() {
      if (this.chWorld !== this.world) {
        this.ch = chantsFor(this.state, this.world);
        this.chWorld = this.world;
      }
      return this.ch;
    },
    wrapped(season) {
      const seasons = wrappedSeasons(this.world);
      const s = seasons.includes(season) ? season : seasons[seasons.length - 1];
      return s ? wrappedFor(this.state, this.world, s, { cabinet: this.cabinet(), phone: this.phone(), value: this.value(), chants: this.chants() }) : null;
    },
    wrapReady() {
      const done = wrappedSeasons(this.world).filter((x) => seasonDone(this.world, x));
      const s = done[done.length - 1];
      return s && !(this.state.settings?.wrapSeen || []).includes(s) ? s : '';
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
  if (nextFixture(app.state)) { ui.preview = true; draw('matchday preview', () => matchdayView(app)); ui.preview = false; }
  draw('shows', () => showsView(app));
  for (const b of world.bundles) for (const e of b.episodes) { ui.episodeId = e.id; draw(`episode ${e.id}`, () => showsView(app)); }
  if (app.previewData()?.pre) { ui.episodeId = 'preview'; draw('episode preview', () => showsView(app)); }
  ui.episodeId = null;
  for (const id of ['all', ...world.bundles.map((b) => b.id)]) { ui.feedBundle = id; draw(`feed ${id}`, () => feedView(app)); }
  for (const t of MEDIA_TABS) { ui.mediaTab = t; draw(`media ${t}`, () => mediaView(app)); }
  draw('career', () => careerView(app));
  // The phone: the chats, each chat with what is new marked, and the message requests.
  ui.tab = 'phone';
  ui.phoneThread = null;
  draw('phone', () => phoneView(app));
  const ph = app.phone();
  for (const t of ph.threads) {
    ui.phoneThread = t.id;
    ui.phoneSince = { thread: t.id, ts: ph.baseline };
    draw(`phone ${t.id}`, () => phoneView(app));
  }
  ui.phoneThread = 'requests';
  draw('phone requests', () => phoneView(app));
  Object.assign(ui, { tab: 'home', phoneThread: null, phoneSince: null });
  // The trophy cabinet: shut, every group open, and every badge's card in turn.
  ui.tab = 'cabinet';
  draw('cabinet', () => cabinetView(app));
  for (const [g] of BADGE_GROUPS) ui.open.add(`bg-${g}`);
  draw('cabinet open', () => cabinetView(app));
  for (const [g] of BADGE_GROUPS) ui.open.delete(`bg-${g}`);
  for (const x of app.cabinet().badges) { ui.badge = x.id; draw(`cabinet ${x.id}`, () => cabinetView(app)); }
  Object.assign(ui, { tab: 'home', badge: '' });
  // Season wrapped: every card of every season, and the latest season when none is chosen.
  ui.tab = 'wrapped';
  for (const season of [...wrappedSeasons(world), '']) {
    const n = app.wrapped(season)?.cards.length || 1;
    for (let i = 0; i < n; i++) { Object.assign(ui, { wrapSeason: season, wrapCard: i }); draw(`wrapped ${season || 'latest'} ${i}`, () => wrappedView(app)); }
  }
  Object.assign(ui, { tab: 'home', wrapSeason: '', wrapCard: 0 });
  // Stats for each season and the whole career, with its charts at a phone's and a tablet's width.
  const seasons = [...new Set(world.bundles.filter((b) => b.kind === 'match' && b.match.played).map((b) => b.season))];
  for (const season of [...seasons, 'all', '']) {
    ui.statsSeason = season;
    draw(`stats ${season || 'latest'}`, () => statsView(app));
    for (const W of [320, 700]) {
      draw(`ratings chart ${season || 'latest'} ${W}`, () => { const f = statsFigures(app); return f.ratings.points.length >= 2 ? ratingChart(W, 240, f.ratings).svg : ''; });
      draw(`contrib chart ${season || 'latest'} ${W}`, () => contribChart(W, 220, statsFigures(app).contrib).svg);
      draw(`value chart ${season || 'latest'} ${W}`, () => valueChart(W, 230, statsFigures(app).value).svg);
    }
  }
  ui.statsSeason = '';
  if (world.fame.history.length >= 2) for (const W of [320, 700]) draw(`fame chart ${W}`, () => fameChart(W, 220, fameFigure(app)));
  for (const mode of ['match', 'calendar', 'upcoming']) { ui.logMode = mode; draw(`log ${mode}`, () => logView(app)); }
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
    fixReader: { files: [], urls: [], busy: '', error: '' },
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

test('the calendar draws cleanly in every state, and points every screen at the next game', () => {
  const state = migrate(JSON.parse(readFileSync(new URL('./fixtures/career-dortmund-madrid.json', import.meta.url), 'utf8')));
  const app = appFor(state);
  app.ai = fakeAi();
  const clean = (name, html) => {
    assert.equal(typeof html, 'string', `${name} drew nothing`);
    const m = html.match(BAD);
    if (m) assert.fail(`${name} shows "${m[0]}": …${html.slice(Math.max(0, m.index - 80), m.index + 40)}…`);
    return html;
  };
  const cal = (name) => { app.ui.logMode = 'calendar'; return clean(name, logView(app)); };
  const redo = () => { app.world = buildWorld(app.state); app.pv = undefined; };

  // The calendar by month, the next game first and marked.
  let html = cal('calendar');
  assert.match(html, /Your calendar[\s\S]*6 games to come/);
  assert.match(html, /October 2027[\s\S]*November 2027/);
  assert.match(html, /Liverpool <span class="fx-next">Next<\/span>/);
  assert.match(html, /Home · Champions League, League phase · 21:00/);
  assert.match(html, /Away · LaLiga · 21:00/, 'Sevilla away, in LaLiga');
  assert.equal((html.match(/data-act="preview"/g) || []).length, 1, 'only the next game offers the build-up');
  assert.match(html, /data-from-fixture="f-sevilla"/);
  assert.doesNotMatch(html, /Logged so far/, 'the list of logged games is left to the other tabs');
  assert.match(cal('old mode name'), /Your calendar/, 'the old "upcoming" mode opens the calendar');
  app.ui.logMode = 'upcoming';
  assert.match(clean('upcoming', logView(app)), /Your calendar/);
  // Taking a game off asks first.
  app.ui.confirmFix = 'f-sevilla';
  assert.match(cal('confirm remove'), /Take Sevilla off your calendar\?[\s\S]*data-act="fix-del" data-id="f-sevilla"/);
  app.ui.confirmFix = '';
  // A game dated before the last one logged.
  app.state.fixtures = [...app.state.fixtures, { id: 'f-getafe', date: '2027-10-05', comp: 'league', stage: '', opponent: 'Getafe', home: true, kickoff: '', from: 'hand' }];
  redo();
  html = cal('a game not logged');
  assert.match(html, /Played but not logged[\s\S]*Getafe/);
  assert.match(clean('home, not logged', homeView(app)), /1 game on your calendar not logged/);
  assert.match(clean('match form, not logged', (app.ui.logMode = 'match', logView(app))), /Not logged yet: <b>Getafe<\/b>/);
  app.state.fixtures = app.state.fixtures.filter((f) => f.id !== 'f-getafe');
  redo();

  // The pictures: empty, two waiting, reading, an error.
  html = cal('reader, empty');
  assert.match(html, /Add games from pictures[\s\S]*Season of these games[\s\S]*Add pictures/);
  assert.match(html, /uses your own Claude usage/);
  assert.match(html, /<option value="2027-28" selected>/);
  app.ai.fixReader = { files: [{}, {}], urls: ['blob:a', 'blob:b'], busy: '', error: '' };
  assert.match(cal('reader, two pictures'), /data-act="shot-read" data-reader="fix"/);
  app.ai.fixReader.busy = 'thinking';
  assert.match(cal('reader, reading'), /id="fixread-busy"[\s\S]*data-act="shot-stop" data-reader="fix"|data-act="shot-stop" data-reader="fix"[\s\S]*id="fixread-busy"/);
  app.ai.fixReader = { files: [], urls: [], busy: '', error: 'Claude could not be reached just now.' };
  assert.match(cal('reader, error'), /could not be reached/);
  app.ai.fixReader.error = '';
  // What Claude read, waiting to be checked.
  app.ui.fixReading = {
    season: '2027-28',
    warnings: ['Claude noted: The last row was blurred.'],
    items: [
      { id: 'read-0', date: '2027-12-01', comp: 'ucl', stage: 'League phase', opponent: 'Napoli', home: true, kickoff: '21:00', from: 'picture', check: [], keep: true },
      { id: 'read-1', date: '2027-12-05', comp: 'league', stage: '', opponent: '', home: false, kickoff: '', from: 'picture', check: ['opponent', 'competition'], keep: false },
      { id: 'read-2', date: '2027-12-09', comp: 'league', stage: '', opponent: 'Getafe', home: true, kickoff: '', from: 'picture', check: ['venue'], keep: false },
    ],
  };
  html = cal('review');
  assert.match(html, /Claude found 3 games/);
  assert.match(html, /The last row was blurred/);
  assert.match(html, /Opponent not read \(A\)[\s\S]*Check the opponent, the competition[\s\S]*Name it/);
  assert.match(html, /Check home or away/);
  assert.match(html, /id="fxr-1" data-act-change="fixr-keep" data-i="1" disabled/, 'a game without an opponent cannot be ticked');
  assert.match(html, /Add 1 game/);
  app.ui.fixReading.items[0].keep = false;
  assert.match(cal('review, nothing ticked'), /data-act="fixr-add" disabled>Nothing ticked/);
  app.ui.fixReading = { season: '2027-28', warnings: ['Claude did not find a fixture list in these pictures.'], items: [] };
  assert.match(cal('review, nothing read'), /No games could be read[\s\S]*did not find a fixture list/);
  app.ui.fixReading = null;
  app.ai = fakeAi({ images: null, imagesOff: 'Claude cannot take pictures here.' });
  assert.match(cal('reader, pictures off'), /cannot take pictures[\s\S]*Add a game by hand/);
  app.ai = fakeAi();

  // The form: adding, checking a game from a reading, editing.
  assert.match(cal('form'), /Add a game by hand[\s\S]*Add to calendar/);
  app.drafts.fixture = { date: '2027-12-05', comp: 'league', home: '0', fromRead: 1, from: 'picture' };
  assert.match(cal('form, from a reading'), /Check this game[\s\S]*data-act="fix-cancel"/);
  app.drafts.fixture = { id: 'f-napoli', date: '2027-11-03', comp: 'ucl', stage: 'League phase', opponent: 'Napoli', home: '0', kickoff: '21:00' };
  html = cal('form, editing');
  assert.match(html, /Edit a game[\s\S]*Save changes/);
  assert.match(html, /<option value="League phase" selected>/);

  // The match form offers the next game, and says when it is logging one.
  app.ui.logMode = 'match';
  app.drafts.match = { date: '2027-10-16', comp: 'league', home: '1', score0: '0', score1: '0', played: true, started: true, minutes: '90', goals: [], assists: [], moments: [], position: 'ST' };
  assert.match(clean('match, offer', logView(app)), /Next on your calendar: <b>Liverpool<\/b>, home, Wed 20 Oct[\s\S]*data-act="fix-fill" data-id="m17"/);
  app.drafts.match = { ...app.drafts.match, opponent: 'Liverpool', fromFixture: 'm17' };
  assert.match(clean('match, linked', logView(app)), /Logging the game on your calendar: Liverpool, home, Wed 20 Oct[\s\S]*data-act="fix-unlink"/);

  // Home and Matchday.
  html = clean('home', homeView(app));
  assert.match(html, /Next: Liverpool \(home\)/);
  assert.match(html, /Then Sevilla \(A\) 24 Oct, Athletic \(H\) 31 Oct/);
  app.ui.preview = true;
  html = clean('matchday preview', matchdayView(app));
  assert.match(html, /<b>Next<\/b><span>Liverpool<\/span>/);
  assert.match(html, /data-from-fixture="m17">Log this match/);
  app.ui.preview = false;
  // An empty calendar.
  app.state.fixtures = [];
  redo();
  assert.match(cal('empty'), /Your calendar is empty/);
  assert.match(clean('home, empty calendar', homeView(app)), /No games on your calendar[\s\S]*data-mode="calendar"/);
  app.ui.preview = true;
  assert.match(clean('matchday preview, nothing', matchdayView(app)), /No games on your calendar/);
});

test('the phone: its chats, a chat with its new messages and quick replies, the requests, and Home', () => {
  const state = migrate(JSON.parse(readFileSync(new URL('./fixtures/career-dortmund-madrid.json', import.meta.url), 'utf8')));
  const app = appFor(state);
  const clean = (name, html) => {
    assert.equal(typeof html, 'string', `${name} drew nothing`);
    const m = html.match(BAD);
    if (m) assert.fail(`${name} shows "${m[0]}": …${html.slice(Math.max(0, m.index - 80), m.index + 40)}…`);
    return html;
  };
  const ph = app.phone();
  // The chats, newest first, the new ones counted, every screen labelled as simulation.
  const list = clean('phone', phoneView(app));
  assert.deepEqual([...list.matchAll(/data-act="ph-open" data-id="([^"]+)"/g)].map((m) => m[1]), ph.threads.map((t) => t.id));
  assert.match(list, /CAREER SIMULATION/);
  assert.match(list, /Simulated messages\. Everyone here is a fictional person/);
  assert.match(list, /class="ph-n">\d+<span class="vh"> new/);
  assert.match(list, /data-act="ph-all-read"/);
  assert.match(list, /data-act="ph-requests"[\s\S]*5\.6k from fans/);
  assert.match(list, /Familia[\s\S]*?class="ph-pre">(Mamá|Papá|Abuela|Hermanita): /);
  // The family chat opened with its new messages: the marker, who said what, voice notes, the
  // game of the day, and the quick replies.
  const fam = ph.threads.find((t) => t.id === 'family');
  Object.assign(app.ui, { tab: 'phone', phoneThread: 'family', phoneSince: { thread: 'family', ts: ph.baseline } });
  const chat = clean('family chat', phoneView(app));
  assert.match(chat, /id="ph-new"><span>\d+ new messages?</);
  assert.match(chat, /class="ph-who w-(mum|dad|gran|sis)">/);
  assert.match(chat, /class="vn-len"><span class="vh">Voice note, <\/span>\d+:\d\d/);
  assert.match(chat, /data-act="open-bundle" data-id="m16">Matchday: /);
  assert.ok(fam.reply, 'the family chat has a quick reply waiting');
  assert.match(chat, new RegExp(`data-act="ph-reply" data-key="${fam.reply.key}" data-i="0"`));
  assert.match(chat, /Show earlier messages \(\d+\)/, 'a long chat starts at its newest messages');
  app.ui.phoneLimit = 1000;
  assert.doesNotMatch(clean('family chat, all of it', phoneView(app)), /Show earlier messages/);
  app.ui.phoneLimit = 60;
  // Answering: the reply goes out, the family answers, and the options go.
  app.state = { ...app.state, choices: { ...app.state.choices, [fam.reply.key]: 0 } };
  const answered = clean('family chat, answered', phoneView(app));
  assert.match(answered, new RegExp(`class="bub out[^"]*"><p>${fam.reply.options[0].text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}<time>`));
  assert.doesNotMatch(answered, new RegExp(`data-key="${fam.reply.key}"`));
  // A one-to-one chat with a missed call; the requests.
  const mum = ph.threads.find((t) => t.id === 'mum' && t.messages.some((x) => x.kind === 'missed'));
  if (mum) {
    app.ui.phoneThread = 'mum';
    assert.match(clean('Mum', phoneView(app)), /class="ph-call"><span>📞 (Missed call|\d+ missed calls) · \d\d:\d\d/);
  }
  app.ui.phoneThread = 'requests';
  const req = clean('requests', phoneView(app));
  assert.match(req, /Fictional fans, not real accounts/);
  assert.equal((req.match(/class="ph-req"/g) || []).length, ph.requests.items.length);
  // A chat that is not there any more (its game deleted) falls back to the list.
  app.ui.phoneThread = 'unknown:gone';
  assert.match(clean('gone', phoneView(app)), /aria-label="Chats, newest first"/);
  // Home says what is new until it is read.
  const fresh = phoneUnread(app.phone(), app.state.settings?.phone);
  assert.ok(clean('home', homeView(app)).includes(`${fresh.total} new messages on your phone</b><span class="clamp2">${newestLine(fresh.newest).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')}</span>`));
  const famLast = fam.messages.filter((x) => x.from !== 'me').pop();
  assert.match(newestLine({ ...famLast, threadName: fam.name, group: true }), /^Familia · (Mamá|Papá|Abuela|Hermanita): ./);
  assert.match(newestLine({ kind: 'voice', secs: 34, threadName: 'Familia', group: true, who: 'Abuela' }), /^Familia · Abuela: 🎤 Voice note \(0:34\)$/);
  assert.equal(newestLine({ kind: 'missed', calls: 2, threadName: 'Mamá', group: false, who: 'Mamá' }), 'Mamá: 📞 2 missed calls');
  app.state = { ...app.state, settings: { ...app.state.settings, phone: markRead(app.phone(), app.state.settings?.phone) } };
  assert.doesNotMatch(homeView(app), /on your phone/);
  app.ui.phoneThread = null;
  assert.match(clean('all read', phoneView(app)), /No new messages\./);
  // Nothing logged yet.
  const empty = appFor(migrate({ ...state, matches: [], events: [], posts: [], replies: [], choices: {}, fixtures: [] }));
  empty.ui.tab = 'phone';
  assert.match(clean('empty phone', phoneView(empty)), /No messages yet/);
  // The phone's clock and dates.
  const at = (iso, hm) => Date.UTC(...iso.split('-').map((n, i) => Number(n) - (i === 1 ? 1 : 0))) / 60000 + hm;
  assert.equal(clock(at('2027-10-12', 0)), '00:00');
  assert.equal(clock(at('2027-10-12', 22 * 60 + 5)), '22:05');
  const now = at('2027-10-12', 23 * 60);
  assert.equal(whenListed(at('2027-10-12', 9 * 60 + 30), now), '09:30');
  assert.equal(whenListed(at('2027-10-11', 600), now), 'Yesterday');
  assert.equal(whenListed(at('2027-10-08', 600), now), 'Fri');
  assert.equal(whenListed(at('2027-09-19', 600), now), '19 Sept');
  assert.equal(whenListed(at('2026-10-21', 600), now), '21 Oct 2026');
  assert.equal(dayLabel('2027-10-12', '2027'), 'Tue 12 Oct');
  assert.equal(dayLabel('2026-08-29', '2027'), 'Sat 29 Aug 2026');
});

test('the trophy cabinet: the shelf, silverware by season, nearly there, the badge wall and its secrets, Home and Matchday', () => {
  const clean = (name, html) => {
    assert.equal(typeof html, 'string', `${name} drew nothing`);
    const m = html.match(BAD);
    if (m) assert.fail(`${name} shows "${m[0]}": …${html.slice(Math.max(0, m.index - 80), m.index + 40)}…`);
    return html;
  };
  const raw = JSON.parse(readFileSync(new URL('./fixtures/career-dortmund-madrid.json', import.meta.url), 'utf8'));
  const app = appFor(migrate(raw));
  app.ui.tab = 'cabinet';
  const cab = app.cabinet();
  // The sample has no silverware yet: the shelf keeps a space for the first trophy.
  let html = clean('cabinet', cabinetView(app));
  assert.match(html, /<h1 class="page">Trophy cabinet<\/h1>/);
  assert.match(html, /aria-label="The shelf is empty so far"/);
  assert.match(html, /<b>Your first trophy<\/b>/);
  assert.match(html, /<li class="slot-note"><p>Win a final and log it, or log a title you won as news, and it stands here\.<\/p><\/li>/);
  assert.match(html, /data-etype="trophy">Log a trophy<\/button>/);
  assert.ok(html.includes(`<span>Badges</span><b>${cab.earned}/${cab.total}</b>`));
  // Nearly there: the next badge of each counted kind, closest first.
  assert.deepEqual(nearlyThere(cab).map((x) => x.id), ['headers-5', 'goals-25', 'pens-5']);
  assert.match(html, /<b>1 more header<\/b><span>for Aerial threat<\/span>/);
  assert.match(html, /<b>10 more goals<\/b><span>for 25 goals<\/span>/);
  assert.deepEqual(latestBadges(cab).map((x) => x.id), ['cap', 'intl-goal', 'followers-1m']);
  // The wall: each group shut, with its count and its strip; a secret not found shows no name.
  for (const [g, label] of BADGE_GROUPS) assert.ok(html.includes(`data-id="bg-${g}">`) && html.includes(`<b>${label}</b>`), `group ${g}`);
  assert.match(html, /<b>Secret<\/b><span>0 of 9 found<\/span>/);
  assert.doesNotMatch(html, /Early bath|Get sent off|Walked out/);
  // A badge's card: under its row, in its group, which opens for it.
  app.ui.badge = 'hat-trick';
  html = clean('hat-trick', cabinetView(app));
  assert.match(html, /<details class="bd-group" data-id="bg-goals" open>/);
  assert.match(html, /<li class="bd on sel" id="bd-hat-trick">\s*<button class="bd-b" data-act="badge" data-id="hat-trick" aria-expanded="true" aria-controls="bd-detail">/);
  assert.ok(html.includes(`Earned ${fmtDate('2026-10-21')}, v Inter.`));
  assert.match(html, /data-act="open-bundle" data-id="m06">Open that matchday<\/button>/);
  assert.equal(html.match(/id="bd-detail"/g).length, 1);
  // One still to earn, with how far there is to go.
  app.ui.badge = 'headers-5';
  html = clean('headers', cabinetView(app));
  assert.match(html, /<p>Score 5 headers\.<\/p><div class="meter" role="img" aria-label="4 of 5"><i style="width:80%"><\/i><\/div><p class="muted small">4 of 5 so far: 1 more header\.<\/p>/);
  // A secret not found yet keeps its secret, even with its card open.
  app.ui.badge = 'red';
  html = clean('secret', cabinetView(app));
  assert.match(html, /<h4>Secret badge<\/h4><p class="bd-hint">Some nights end early\.<\/p><p class="muted small">A secret badge: /);
  assert.doesNotMatch(html, /Early bath|Get sent off/);
  app.ui.badge = '';
  // Home: the cabinet in brief. Stats: the way in.
  app.ui.tab = 'home';
  html = clean('home', homeView(app));
  assert.match(html, /<h2>Trophy cabinet<\/h2>/);
  assert.ok(html.includes(`<b>0 trophies</b> · <b>${cab.earned} of ${cab.total} badges</b>`));
  assert.match(html, /Nearly there:<\/span> 1 more header for Aerial threat/);
  assert.match(clean('stats', statsView(app)), /data-tab="cabinet">Trophies and badges<\/button>/);
  // Matchday: the badges a game earned, each one a way to its card.
  app.ui.bundleId = 'm06';
  html = clean('m06', matchdayView(app));
  assert.match(html, /<span class="kicker">Badges earned<\/span>/);
  assert.match(html, /data-act="badge-open" data-id="hat-trick"><span aria-hidden="true">🎩<\/span>Hat-trick<\/button>/);
  assert.doesNotMatch(html, /class="won"/);

  // A career with silverware: the finals won, a title logged as news, an award, and a treble.
  const fin = (id, date, comp, opponent, score, extra = {}) => ({ id, date, comp, stage: 'Final', opponent, home: true, score, played: true, started: true, minutes: 90, goals: [], assists: [], rating: 7.5, ...extra });
  raw.matches.push(
    fin('mf1', '2027-04-23', 'cup', 'Stuttgart', [1, 1], { pens: [4, 3], minutes: 120, goals: [{ min: 30, type: 'header' }] }),
    fin('mf2', '2027-05-29', 'ucl', 'PSG', [2, 1], { home: false, goals: [{ min: 88, type: 'volley' }], motm: true }),
  );
  raw.events.push({ id: 'et1', date: '2027-05-20', type: 'trophy', name: 'Bundesliga title' }, { id: 'ea1', date: '2027-06-01', type: 'award', name: 'Player of the Season' });
  const won = appFor(migrate(raw));
  won.ui.tab = 'cabinet';
  html = clean('silverware', cabinetView(won));
  assert.match(html, /aria-label="3 trophies and 1 award, oldest first"/);
  assert.deepEqual([...html.matchAll(/<span class="slot-cap"><b>([^<]+)<\/b><span>([^<]+)<\/span>/g)].map((m) => `${m[1]} ${m[2]}`), ['DFB-Pokal 2026-27', 'Bundesliga title 2026-27', 'Champions League 2026-27', 'Player of the Season 2026-27', 'The next one Space kept']);
  assert.match(html, /<h3>2026-27 <span class="tag-gold">The treble<\/span><\/h3>/);
  assert.match(html, /Beat Stuttgart on penalties \(4-3\) after 1-1 in the final\. You scored\./);
  assert.match(html, /<h3>Individual awards<\/h3>/);
  assert.match(html, /<b>Player of the Season<\/b>/);
  won.ui.bundleId = 'mf2';
  html = clean('final', matchdayView(won));
  assert.match(html, /<div class="won">.*<b>Champions League<\/b><span>Dortmund · 2026-27\. It is in your trophy cabinet\.<\/span>/s);
  assert.match(html, /data-id="treble"><span aria-hidden="true">🍾<\/span>The treble<\/button>/);
  won.ui.tab = 'home';
  assert.match(clean('home won', homeView(won)), /<div class="mini-shelf" aria-hidden="true">(<svg class="ta"[^]*?<\/svg>){4}<\/div>/);
  // Which drawing each kind of trophy gets.
  const shape = (t) => trophyShape({ from: 'news', ...t });
  assert.equal(shape({ name: 'Bundesliga title' }), 'plate');
  assert.equal(shape({ name: 'Premier League' }), 'plate');
  assert.equal(shape({ name: 'Super Cup' }), 'shield');
  assert.equal(shape({ name: 'Champions League' }), 'big');
  assert.equal(shape({ name: 'FA Cup' }), 'cup');
  assert.equal(shape({ name: 'Copa América' }), 'star');
  assert.equal(trophyShape({ from: 'final', comp: 'ucl', name: 'Champions League' }), 'big');
  assert.equal(trophyShape({ from: 'final', comp: 'cup', name: 'DFB-Pokal' }), 'cup');
  assert.equal(trophyShape({ from: 'final', comp: 'intl-tournament', name: 'International tournament' }), 'star');
  assert.equal(trophyShape({ kind: 'award', name: 'Player of the Month' }), 'medal');
  // Logging a trophy: the ideas follow the club on the date, and left empty it is the league title.
  assert.deepEqual(trophyIdeas(app.state, '2027-05-20'), ['Bundesliga title', 'DFB-Pokal', 'Super Cup']);
  assert.deepEqual(trophyIdeas(app.state, '2027-10-20'), ['LaLiga title', 'Copa del Rey', 'Super Cup']);
  Object.assign(app.ui, { tab: 'log', logMode: 'event' });
  app.drafts.event = { type: 'trophy', date: '2027-05-20' };
  html = clean('trophy form', logView(app));
  assert.match(html, /<input id="e-name" name="name" value="" placeholder="Bundesliga title"/);
  assert.match(html, /<input type="date" id="e-date" name="date" value="2027-05-20" required data-act-change="rerender">/);
  assert.match(html, /Left empty, it is logged as: Bundesliga title\./);
  app.drafts.event = { type: 'trophy', date: '2027-10-20', name: 'Super Cup' };
  assert.match(logView(app), /value="Super Cup" placeholder="LaLiga title"/);
  // A new career: nothing yet, and the first badges come with the first game.
  const empty = appFor(migrate({ ...raw, matches: [], events: [], posts: [], replies: [], choices: {}, fixtures: [] }));
  empty.ui.tab = 'cabinet';
  html = clean('empty cabinet', cabinetView(empty));
  assert.match(html, /Your first badges come with your first game/);
  assert.match(html, /<span>Badges<\/span><b>0\/\d+<\/b>/);
});

test('Season wrapped: one card at a time, the way through them, and where it is offered', () => {
  const clean = (name, html) => {
    assert.equal(typeof html, 'string', `${name} drew nothing`);
    const m = html.match(BAD);
    if (m) assert.fail(`${name} shows "${m[0]}": …${html.slice(Math.max(0, m.index - 80), m.index + 40)}…`);
    return html;
  };
  const raw = JSON.parse(readFileSync(new URL('./fixtures/career-dortmund-madrid.json', import.meta.url), 'utf8'));
  const app = appFor(migrate(raw));
  const w = app.wrapped('2026-27');
  const at = (i) => { Object.assign(app.ui, { tab: 'wrapped', wrapSeason: '2026-27', wrapCard: i }); return clean(`wrapped ${i}`, wrappedView(app)); };
  // The first card: a dialog over the page, the season's segments, and no way back yet.
  let html = at(0);
  assert.match(html, /^<div class="wrap-story" id="wrap-story" role="dialog" aria-modal="true" aria-label="2026-27 wrapped"><div class="st-frame t-pitch">/);
  assert.equal((html.match(/<i class="/g) || []).length, w.cards.length, 'a segment for each card');
  assert.match(html, /<i class="on"><\/i>/);
  assert.match(html, /<p class="vh">Card 1 of 15\.<\/p>/);
  assert.match(html, /<p class="st-big">2026-27<\/p>/);
  assert.match(html, /id="st-prev" data-act="wrap-prev" aria-label="Previous card" aria-describedby="st-card" disabled>/);
  assert.match(html, /id="st-next" data-act="wrap-next" aria-label="Next card" aria-describedby="st-card">/);
  assert.match(html, /<button class="st-btn" id="st-save" data-act="wrap-save">Save picture<\/button>/);
  assert.doesNotMatch(html, /id="st-go"/);
  // The goals: a bar for each way they went in.
  html = at(w.cards.findIndex((c) => c.kind === 'goals'));
  assert.match(html, /<div class="st-frame t-fire">/);
  assert.match(html, /<ul class="st-bars-chart" aria-label="How the goals went in"><li><span>Header<\/span><i style="width:100%" aria-hidden="true"><\/i><b>3<\/b><\/li>/);
  // The best game opens it; the media card opens the game everyone talked about.
  html = at(w.cards.findIndex((c) => c.kind === 'best'));
  assert.match(html, /<button class="st-btn" id="st-go" data-act="wrap-bundle" data-id="m12">Relive it<\/button>/);
  html = at(w.cards.findIndex((c) => c.kind === 'media'));
  assert.match(html, /data-act="wrap-bundle" data-id="[^"]+">See that game<\/button>/);
  assert.match(html, /<blockquote class="st-quote"><p>“DREIERPACK VON PERALTA”<\/p><span class="tag sim">Simulated headline<\/span><\/blockquote>/);
  // The last card: the tap zone closes; past the end, the last card stays.
  html = at(w.cards.length - 1);
  assert.match(html, /<p class="vh">Card 15 of 15\.<\/p>/);
  assert.match(html, /id="st-next" data-act="wrap-next" aria-label="Close"/);
  assert.equal(at(99), html);
  // Where saving is not possible, no save button.
  app.caps.downloads = false;
  assert.doesNotMatch(at(0), /st-save/);
  app.caps.downloads = null;
  // The latest season when none is chosen.
  app.ui.wrapSeason = '';
  app.ui.wrapCard = 0;
  assert.match(wrappedView(app), /aria-label="2027-28 wrapped"/);

  // Home offers the finished season until it has been watched; the season strip always has it.
  app.ui.tab = 'home';
  html = clean('home', homeView(app));
  assert.match(html, /<li class="wrap-need"><div><b>Your 2026-27 season, wrapped<\/b>.*?<button class="btn kit" id="wrap-open-need" data-act="wrap-open" data-season="2026-27">Watch<\/button><\/li>/);
  assert.ok(html.indexOf('wrap-need') < html.indexOf('Played a game?'), 'first in the list');
  assert.match(html, /id="wrap-open-strip" data-act="wrap-open" data-season="2027-28">Season wrapped<\/button>/);
  app.state = { ...app.state, settings: { ...app.state.settings, wrapSeen: ['2026-27'] } };
  html = clean('home seen', homeView(app));
  assert.doesNotMatch(html, /wrap-need/);
  assert.match(html, /id="wrap-open-strip"/);
  // Stats: the chosen season's story, none for the whole career.
  app.ui.tab = 'stats';
  app.ui.statsSeason = '2026-27';
  assert.match(clean('stats', statsView(app)), /<button class="btn kit sm" id="wrap-open-stats" data-act="wrap-open" data-season="2026-27">Watch 2026-27 wrapped<\/button>/);
  app.ui.statsSeason = 'all';
  assert.doesNotMatch(statsView(app), /wrap-open-stats/);

  // A career with no game yet: nothing to wrap, and a way back.
  const empty = appFor(migrate({ ...raw, matches: [], events: [], fixtures: [] }));
  empty.ui.tab = 'wrapped';
  html = clean('empty wrapped', wrappedView(empty));
  assert.match(html, /Nothing to wrap yet/);
  assert.match(html, /data-act="wrap-close">Back<\/button>/);
  assert.doesNotMatch(clean('empty home', homeView(empty)), /wrap-need|wrap-open-strip/);
});

test('market value, the career wire and the chants: Home, Matchday, Stats and the chart', () => {
  const clean = (name, html) => {
    assert.equal(typeof html, 'string', `${name} drew nothing`);
    const m = html.match(BAD);
    if (m) assert.fail(`${name} shows "${m[0]}": …${html.slice(Math.max(0, m.index - 80), m.index + 40)}…`);
    return html;
  };
  const raw = JSON.parse(readFileSync(new URL('./fixtures/career-dortmund-madrid.json', import.meta.url), 'utf8'));
  const app = appFor(migrate(raw));

  // Home: the value under the fame line, opening its Stats panel.
  let html = clean('home', homeView(app));
  assert.match(html, /<button class="mv" id="mv-open" data-act="value-open"><span>Simulated market value<\/span><b>€100M<\/b><\/button>/);
  // The wire: labelled simulated; the list once for screen readers and the keyboard, its copies hidden from both.
  const wire = html.match(/<section class="wire" id="wire"[\s\S]*?<\/section>/)?.[0];
  assert.ok(wire, 'the wire is on Home');
  assert.match(wire, /aria-label="Career wire \(simulated\)"/);
  assert.match(wire, /<p class="wire-tag"><b>Career wire<\/b><small>Simulated<\/small><\/p>/);
  const lists = wire.match(/<ul[^>]*>[\s\S]*?<\/ul>/g);
  assert.ok(lists.length >= 2 && lists.length % 2 === 0, 'an even number of lists, so the belt loops');
  assert.doesNotMatch(lists[0], /aria-hidden|tabindex/);
  for (const l of lists.slice(1)) {
    assert.match(l, /^<ul class="wire-copy" aria-hidden="true">/);
    assert.equal((l.match(/<button/g) || []).length, (l.match(/tabindex="-1"/g) || []).length, 'no copy takes the focus');
  }
  assert.match(lists[0], /<button class="wire-it" data-act="open-bundle" data-id="m16"><i>Full time<\/i><span>Dominican Republic 1-1 Panama: Peralta 1 goal, rated 7\.5<\/span><\/button>/);
  assert.match(lists[0], /<button class="wire-it" data-act="preview"><i>Next<\/i>/);
  assert.match(wire, /<button class="wire-pause" id="wire-pause" data-act="wire-pause" aria-pressed="false" aria-label="Pause the wire">/);
  app.state = { ...app.state, settings: { ...app.state.settings, wirePaused: true } };
  html = clean('home paused', homeView(app));
  assert.match(html, /<section class="wire paused" id="wire"/);
  assert.match(html, /aria-pressed="true" aria-label="Pause the wire"/);
  // The chant at the club the player is at now, or the newest; the other behind a toggle.
  assert.match(html, /<section class="chant" aria-label="Your chant">/);
  assert.match(html, /<p class="lyric">Wave the flag and sing it loud,<br>Peralta, Peralta, you make us proud,<br>/);
  assert.match(html, /Sung by the national team fans since 12 Oct\. First international goal, v Panama\. The fans are fictional/);
  assert.match(html, /<summary>Your other chant<\/summary>[\s\S]*Who’s that scoring\? Peralta!/);

  // Matchday: the value after the game, and the chant first sung there.
  app.ui.tab = 'matchday';
  app.ui.bundleId = 'm06';
  html = clean('matchday m06', matchdayView(app));
  assert.match(html, /<p class="delta mv-d">Simulated market value: <b>€16M<\/b> \(\+€7\.1M\)<\/p>/);
  assert.match(html, /<section class="chant born" aria-label="A new chant">[\s\S]*A new chant in the stands[\s\S]*<span class="tag sim">Simulated chant<\/span>[\s\S]*The Dortmund fans started singing it after this game\. Hat-trick v Inter\./);
  app.ui.bundleId = 'm07';
  assert.doesNotMatch(clean('matchday m07', matchdayView(app)), /class="chant/);
  app.ui.bundleId = 'e04';
  assert.match(clean('matchday e04', matchdayView(app)), /Simulated market value: <b>€105M<\/b> \(\+€50M\)<\/p>/);
  // After a fee, a change that is the market settling says so.
  const getafe = appFor(migrate(randomCareer(31337)));
  const settling = getafe.value().points.find((p) => p.settling);
  getafe.ui.bundleId = settling.id;
  assert.match(clean('matchday settling', matchdayView(getafe)), /\) · Settling after the move to Getafe<\/p>/);

  // Stats: the panel for the season on screen, its tiles, the chart and the table.
  app.ui.tab = 'stats';
  app.ui.statsSeason = '';
  html = clean('stats', statsView(app));
  assert.match(html, /<h2 id="value-h" tabindex="-1">Simulated market value<\/h2>/);
  assert.match(html, /Not the game&#39;s figure and not a real valuation\./);
  assert.match(html, /<span>Now<\/span><b>€100M<\/b><small>\+€45M this season<\/small>/);
  assert.match(html, /<span>Peak<\/span><b>€105M<\/b><small>Move to Real Madrid \(€110m\) · 1 Jul<\/small>/);
  assert.match(html, /<span>Biggest fall<\/span><b>−€6M<\/b><small>Lost 2-1 v Arsenal, rated 6\.1 · 15 Sept<\/small>/);
  assert.match(html, /<div class="fig chart" data-fig="value" tabindex="0" role="group" aria-label="Simulated market value after each game and piece of news, from €55M to €100M\./);
  const rows = html.match(/<details class="tview in" data-id="value-table">[\s\S]*?<\/details>/)[0].match(/<tr><td/g);
  assert.equal(rows.length, 5, 'one row for each entry this season');
  app.ui.statsSeason = '2026-27';
  assert.match(clean('stats 2026-27', statsView(app)), /<span>End of 26-27<\/span><b>€55M<\/b><small>\+€51M this season<\/small>/);
  app.ui.statsSeason = 'all';
  assert.match(clean('stats all', statsView(app)), /<span>Now<\/span><b>€100M<\/b><small>\+€96M since the start<\/small>/);
  const f = statsFigures(app).value;
  assert.equal(f.points.length, 21, 'where it started, then every entry');
  assert.deepEqual([f.points[0].label, f.points[0].v], ['Start', 4]);
  // The chart: an axis from zero, the peak named, the latest value at the end of the line.
  app.ui.statsSeason = '';
  const out = valueChart(360, 230, statsFigures(app).value);
  assert.equal(out.marks.length, 6);
  assert.match(out.svg, />Peak €105M<\/text>/);
  assert.match(out.svg, /font-weight="700" fill="var\(--ink\)">€100M<\/text>/);
  assert.match(out.svg, />0<\/text>/);
  assert.deepEqual(out.marks[1].tip, ['€105M', 'Move to Real Madrid (€110m)', '1 Jul · +€50M']);
  assert.deepEqual(valueChart(360, 230, { points: [{ v: 1, label: 'x', tip: [] }], fmt: String }), { svg: '', marks: [] });

  // A career with nothing logged: the value it starts from, no wire, no chant, no panel.
  const empty = appFor(migrate({ ...raw, matches: [], events: [], fixtures: [] }));
  html = clean('empty home', homeView(empty));
  assert.match(html, /id="mv-open"/);
  assert.doesNotMatch(html, /id="wire"|class="chant/);
  assert.doesNotMatch(clean('empty stats', statsView(empty)), /value-h/);
});
