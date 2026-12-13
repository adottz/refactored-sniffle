// The companion page: state, routing on the hash (#home, #matchday, #shows, #feed, #log,
// #stats, #phone, #cabinet, #wrapped, #media, #career), saving, and the forms. Views are plain functions that return HTML built
// from the world the engine derives from the career log.
import sampleCareer from '../../tests/fixtures/career-dortmund-madrid.json' with { type: 'json' };
import { buildWorld, previewUpcoming } from '../engine/world.js';
import { newCareer, normalizeMatch, normalizeEvent, normalizeFixture, migrate, validateState, makeClub, parseMinute, minuteLabel, canGoToExtraTime, isOwnSide } from '../engine/career.js';
import { nextFixture, fixtureFor, mergeFixtures, upcomingFixtures } from '../engine/calendar.js';
import { applyAnswer, saveLive, removeLive } from '../engine/interviews.js';
import { statInputProblems, statProblems } from '../engine/stats.js';
import { POST_TYPES } from '../engine/social.js';
import { normalizeReply, threadOf, answersBack } from '../engine/threads.js';
import { REG } from '../engine/registry.js';
import { phoneFor, phoneUnread, markRead, readSince } from '../engine/phone.js';
import { cabinetFor } from '../engine/cabinet.js';
import { wrappedFor, wrappedSeasons, seasonDone } from '../engine/wrapped.js';
import { valueHistory } from '../engine/value.js';
import { chantsFor } from '../engine/chant.js';
import { createStore } from './store.js';
import { createAi } from './ai.js';
import { stadium, fameChart, ratingChart, contribChart, valueChart, icon } from './pictures.js';
import { esc, today, newId, plural, fmtDay } from './util.js';
import { homeView, fameFigure } from './views/home.js';
import { matchdayView } from './views/matchday.js';
import { showsView } from './views/shows.js';
import { feedView } from './views/feed.js';
import { logView, stageOf, pensApply, defaultSeason, trophyIdeas } from './views/log.js';
import { mediaView } from './views/media.js';
import { careerView } from './views/career.js';
import { statsView, statsFigures } from './views/stats.js';
import { phoneView } from './views/phone.js';
import { cabinetView } from './views/cabinet.js';
import { wrappedView } from './views/wrapped.js';
import { cardPicture } from './wrapped-picture.js';

{
  const TABS = ['home', 'matchday', 'shows', 'feed', 'log', 'stats', 'phone', 'cabinet', 'wrapped', 'media', 'career'];
  const NAV = [['home', 'Home'], ['matchday', 'Matchday'], ['shows', 'Shows'], ['feed', 'Feed'], ['stats', 'Stats'], ['log', 'Log']];
  const SIDE = [...NAV, ['phone', 'Phone'], ['cabinet', 'Trophies'], ['media', 'Media'], ['career', 'Career']];
  const main = document.getElementById('main');
  const sampleState = () => migrate({ ...JSON.parse(JSON.stringify(sampleCareer)), sample: true });
  const NOT_READY = 'Your saved career has not answered yet. Starting a new career, restoring a backup or deleting needs it first, so try again in a moment.';

  const app = {
    state: null,
    world: null,
    ui: { tab: 'home', bundleId: null, preview: false, episodeId: null, showProgram: '', showBundle: '', feedPlatform: 'all', feedBundle: '', feedLimit: 60, logMode: 'match', mediaTab: 'now', mediaQuery: '', open: new Set(), confirmDelete: '', formErrors: [], reading: null, statsSeason: '', confirmLive: '', badge: '', newBadges: new Set(), wrapSeason: '', wrapCard: 0, wrapFrom: '', wrapFromId: '' },
    drafts: {},
    status: { mode: 'memory', text: 'Loading your career…', kind: 'busy' },
    caps: { downloads: null },
    pv: undefined,
    focusNext: '',
    previewData() {
      if (this.pv === undefined) this.pv = previewUpcoming(this.world);
      return this.pv;
    },
    // The phone, worked out again only when the coverage or a quick reply changes.
    phoneCache: null,
    phone() {
      if (!this.world) return null;
      const c = this.state?.choices || {};
      const sig = Object.keys(c).filter((k) => k.includes(':phone:')).sort().map((k) => `${k}=${c[k]}`).join('|');
      if (this.phoneCache?.world === this.world && this.phoneCache.sig === sig) return this.phoneCache.phone;
      let phone = null;
      try { phone = phoneFor(this.state, this.world); } catch (e) { console.error(e); }
      this.phoneCache = { world: this.world, sig, phone };
      return phone;
    },
    // The trophy cabinet and the badges, worked out again only when the world is.
    cabCache: null,
    cabinet() {
      if (!this.world) return null;
      if (this.cabCache?.world === this.world) return this.cabCache.cab;
      let cab = null;
      try { cab = cabinetFor(this.state, this.world); } catch (e) { console.error(e); }
      this.cabCache = { world: this.world, cab };
      return cab;
    },
    // The simulated market value and the fans' chants, worked out again only when the world is.
    valueCache: null,
    value() {
      if (!this.world) return null;
      if (this.valueCache?.world === this.world) return this.valueCache.v;
      let v = null;
      try { v = valueHistory(this.state, this.world); } catch (e) { console.error(e); }
      this.valueCache = { world: this.world, v };
      return v;
    },
    chantCache: null,
    chants() {
      if (!this.world) return [];
      if (this.chantCache?.world === this.world) return this.chantCache.list;
      let list = [];
      try { list = chantsFor(this.state, this.world); } catch (e) { console.error(e); }
      this.chantCache = { world: this.world, list };
      return list;
    },
    // Season wrapped: a season as story cards (the latest season when none is asked for), worked
    // out again only when the world, the cabinet or the phone is.
    wrapCache: null,
    wrapped(season) {
      if (!this.world) return null;
      const seasons = wrappedSeasons(this.world);
      const s = seasons.includes(season) ? season : seasons[seasons.length - 1];
      if (!s) return null;
      const cab = this.cabinet();
      const phone = this.phone();
      const c = this.wrapCache;
      if (c?.world === this.world && c.season === s && c.cab === cab && c.phone === phone) return c.w;
      let w = null;
      try { w = wrappedFor(this.state, this.world, s, { cabinet: cab, phone, value: this.value(), chants: this.chants() }); } catch (e) { console.error(e); }
      this.wrapCache = { world: this.world, season: s, cab, phone, w };
      return w;
    },
    // The latest finished season, while it has not been watched: Home offers it.
    wrapReady() {
      if (!this.world) return '';
      const done = wrappedSeasons(this.world).filter((x) => seasonDone(this.world, x));
      const s = done[done.length - 1];
      return s && !(this.state.settings?.wrapSeen || []).includes(s) ? s : '';
    },
  };

  // The saving status: errors, and word that the saved career cannot be reached, show on every
  // screen; the standing "this browser only" warning only on Home and Career, and never over the
  // sample (nothing on the sample is saved).
  function paintStatus() {
    const s = app.status;
    const el = document.getElementById('status-line');
    if (el) {
      const show = s.kind === 'error' || s.kind === 'wait' || (s.kind === 'warn' && !app.state?.sample && ['home', 'career'].includes(app.ui.tab));
      el.textContent = show ? s.text : '';
      el.className = `status-line s-${s.kind}`;
      el.hidden = !show;
    }
    const st = document.querySelector('#backup .status');
    if (st) { st.textContent = s.text; st.className = `status s-${s.kind}`; }
  }
  const store = createStore((s) => { app.status = s; paintStatus(); });

  // A short confirmation above the tab bar, read out by screen readers; it goes after a few seconds.
  let toastTimer = null;
  let toastAt = 0;
  function toast(text, ms = 5000) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = text;
    el.hidden = false;
    toastAt = Date.now();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; el.textContent = ''; }, ms);
  }
  // Word of a badge or trophy a change has just earned, added to what the change itself says
  // (its toast comes straight after the change is saved), or on its own.
  const listNames = (names) => (names.length <= 2 ? names.join(' and ') : `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`);
  function noteEarned(before) {
    const cab = app.cabinet();
    if (!before || !cab) return;
    const fresh = cab.badges.filter((x) => x.earned && !before.badges.has(x.id));
    const cups = cab.trophies.filter((t) => !before.trophies.has(t.id));
    const ready = app.wrapReady();
    const wrapNew = ready && !before.done.has(ready);
    if (!fresh.length && !cups.length && !wrapNew) return;
    for (const x of fresh) app.ui.newBadges.add(x.id);
    const parts = [];
    if (cups.length) parts.push(`Into the trophy cabinet: ${listNames(cups.map((t) => t.name))}.`);
    if (fresh.length) parts.push(`${fresh.length === 1 ? 'New badge' : `${fresh.length} new badges`}: ${listNames(fresh.map((x) => (x.secret ? `${x.name} (secret)` : x.name)))}.`);
    if (wrapNew) parts.push(`Your ${ready} season is wrapped: watch it from Home.`);
    const note = parts.join(' ');
    queueMicrotask(() => {
      const el = document.getElementById('toast');
      const just = el && !el.hidden && el.textContent && Date.now() - toastAt < 100;
      toast(just ? `${el.textContent} ${note}` : note, 8000);
    });
  }
  const earnedNow = () => {
    const cab = app.cabinet();
    const done = new Set(wrappedSeasons(app.world).filter((x) => seasonDone(app.world, x)));
    return cab ? { badges: new Set(cab.badges.filter((x) => x.earned).map((x) => x.id)), trophies: new Set(cab.trophies.map((t) => t.id)), done } : null;
  };

  // Claude, for the screenshot reader and live interviews. Shown only once the platform says it
  // can be used here; the screens that offer it are drawn again then.
  app.ai = createAi(app, {
    // Only once something is on screen, so an early answer never draws the sample over the career.
    changed: () => { if (app.drawn) render(); },
    focus: (id) => { app.focusNext = id; },
    scrollTo: (id) => scrollToEl(id),
    busyText: (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; },
    saveLive: (id, record) => {
      const typed = app.drafts.live;
      app.state = saveLive(app.state, id, record);
      app.drafts.live = null;
      app.ui.open.add(`${id}:t`);
      if (commit()) toast('Interview saved. The papers and shows now quote your answers.');
      else { app.drafts.live = typed; render(); } // not saved: the answers stay on screen
    },
  });

  // ---------- drafts ----------
  const lastDate = () => {
    const ds = [...(app.state?.matches || []), ...(app.state?.events || [])].map((x) => x.date).sort();
    return ds.length ? ds[ds.length - 1] : today();
  };
  const addDays = (d, n) => {
    const [y, m, dd] = d.split('-').map(Number);
    const t = new Date(Date.UTC(y, m - 1, dd + n));
    return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
  };
  const blankMatch = () => ({ date: addDays(lastDate(), app.state?.matches.length ? 4 : 0), comp: 'league', home: '1', score0: '0', score1: '0', played: true, started: true, minutes: '90', goals: [], assists: [], moments: [], yellow: '0', penMissed: '0', position: app.state?.player.position || 'ST' });
  const blankEvent = () => ({ type: 'transfer', date: lastDate() });
  // A game typed onto the calendar starts a few days after the last one on it.
  const blankFixture = () => {
    const ups = app.state ? upcomingFixtures(app.state) : [];
    return { date: addDays(ups.length ? ups[ups.length - 1].date : lastDate(), 4), comp: 'league', home: '1' };
  };
  const fixtureDraft = (f, extra = {}) => ({ id: f.id, date: f.date, comp: f.comp, stage: f.stage, opponent: f.opponent, home: f.home ? '1' : '0', kickoff: f.kickoff || '', from: f.from, ...extra });
  // The match form filled in from a game on the calendar; logging it takes the game off.
  const matchFromFixture = (f) => ({ ...blankMatch(), date: f.date, comp: f.comp, stage: f.stage, opponent: f.opponent, home: f.home ? '1' : '0', kickoff: f.kickoff || '', fromFixture: f.id });
  const playerDraft = (fresh) => {
    if (fresh) return { name: '', mediaName: '', birthDate: '', pronoun: 'he', nation: 'DO', position: 'ST', number: '9', foot: 'Right', startStatus: 'young', clubId: 'dortmund' };
    const p = app.state.player;
    const c = app.state.club;
    return { ...p, number: String(p.number ?? ''), clubId: c.custom ? 'custom' : c.id, clubName: c.custom ? c.name : '', clubLeague: c.league, clubTier: c.tier };
  };
  function resetDrafts() {
    app.drafts = { match: blankMatch(), event: blankEvent(), fixture: blankFixture(), fixread: { season: app.state ? defaultSeason(app) : '' }, player: playerDraft(!!app.state?.sample || app.ui.startOwn), post: {} };
  }

  // ---------- world ----------
  // The career as it last opened cleanly: a change that cannot be turned into coverage is undone
  // back to this, so a bad entry never leaves the app half-updated or unsaved without a word.
  let lastGood = null;
  function rebuild() {
    app.world = buildWorld(app.state);
    app.pv = undefined;
    lastGood = JSON.stringify(app.state);
  }
  // Applies a change to the career and saves it. Returns false when the change could not be
  // applied: the career is then put back as it was, nothing is saved, and the form keeps what was
  // typed so it can be fixed.
  function commit(after) {
    // What the cabinet held before, for word of anything the change earns. (A new career starts
    // with nothing in it, so starting one never announces anything.)
    const before = app.world ? earnedNow() : null;
    try {
      rebuild();
    } catch (e) {
      console.error(e);
      if (lastGood) { app.state = JSON.parse(lastGood); rebuild(); }
      app.ui.notice = 'That change could not be applied, so it was not saved. Your career is as it was before it.';
      render({ top: true });
      return false;
    }
    if (!app.state.sample) store.save(app.state);
    if (after) after();
    render();
    noteEarned(before);
    return true;
  }
  // Saves a change that leaves the coverage as it is (what has been read on the phone, a quick
  // reply there) without working the whole career out again.
  function keep() {
    lastGood = JSON.stringify(app.state);
    if (!app.state.sample) store.save(app.state);
  }
  const setPhoneRead = (read) => { app.state = { ...app.state, settings: { ...app.state.settings, phone: read } }; };
  const phoneNew = () => {
    const ph = app.phone();
    return ph ? phoneUnread(ph, app.state.settings?.phone).total : 0;
  };
  // Opens a chat: what was new in it is marked, then everything in it counts as read.
  function openChat(id) {
    const ph = app.phone();
    if (!ph?.threads.some((x) => x.id === id)) return;
    const saved = app.state.settings?.phone;
    Object.assign(app.ui, { phoneSince: { thread: id, ts: readSince(ph, saved, id) }, phoneThread: id, phoneLimit: 60, phoneJump: 'new' });
    setPhoneRead(markRead(ph, saved, id));
    keep();
    go('phone');
  }
  // Season wrapped. A finished season counts as watched once opened, so Home stops offering it.
  function markWrapSeen(season) {
    if (!season || !app.world || !seasonDone(app.world, season)) return;
    const seen = app.state.settings?.wrapSeen || [];
    if (seen.includes(season)) return;
    app.state = { ...app.state, settings: { ...app.state.settings, wrapSeen: [...seen, season].sort() } };
    keep();
  }
  // Back to the screen it was opened from, with the focus on the button that opened it.
  function closeWrap() {
    const from = app.ui.wrapFrom && app.ui.wrapFrom !== 'wrapped' && TABS.includes(app.ui.wrapFrom) ? app.ui.wrapFrom : 'home';
    if (app.ui.wrapFromId) app.focusNext = app.ui.wrapFromId;
    go(from);
  }
  // The next card (past the last one, it closes) or the one before.
  function wrapStep(d) {
    const w = app.wrapped(app.ui.wrapSeason);
    if (!w) { closeWrap(); return; }
    const i = Math.min(app.ui.wrapCard || 0, w.cards.length - 1) + d;
    if (i >= w.cards.length) { closeWrap(); return; }
    if (i < 0) return;
    app.ui.wrapCard = i;
    render();
  }

  // ---------- rendering ----------
  function navHtml() {
    const cur = app.ui.tab;
    const pending = app.world ? app.world.bundles.reduce((n, b) => n + b.interviews.filter((i) => i.status === 'pending' || i.status === 'partial').length, 0) : 0;
    const texts = phoneNew();
    const count = { matchday: pending, phone: texts };
    const item = ([k, l]) => `<a href="#${k}" class="nav-${k}${cur === k ? ' on' : ''}"${cur === k ? ' aria-current="page"' : ''}${k === 'phone' ? ' data-act="phone-home"' : ''}>${icon(k)}<span>${l}</span>${count[k] ? `<i class="badge">${count[k] > 99 ? '99+' : count[k]}<span class="vh"> new</span></i>` : ''}</a>`;
    document.getElementById('tabs').innerHTML = NAV.map(item).join('');
    document.getElementById('rail').innerHTML = SIDE.map(item).join('');
    // The phone in the top bar, with how many messages are new.
    const link = document.getElementById('phone-link');
    if (link) {
      link.classList.toggle('on', cur === 'phone');
      if (cur === 'phone') link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
      link.setAttribute('aria-label', texts ? `Phone, ${plural(texts, 'new message')}` : 'Phone');
      const badge = link.querySelector('.badge');
      if (badge) { badge.textContent = texts > 99 ? '99+' : String(texts); badge.hidden = !texts; }
    }
    const p = app.state.player;
    const stage = app.world?.fame ? REG.fame.stages.filter((s) => s.min <= app.world.fame.fame).pop() : null;
    const club = app.world?.bundles.length ? app.world.bundles.filter((b) => b.kind === 'match').pop()?.playerClub || app.state.club : app.state.club;
    document.getElementById('who').innerHTML = `<b>${esc(p.name)}</b><span>${esc(club?.short || '')}${stage ? ` · ${esc(stage.name)}` : ''}</span>`;
  }

  function view() {
    try {
      switch (app.ui.tab) {
        case 'matchday': return matchdayView(app);
        case 'shows': return showsView(app);
        case 'feed': return feedView(app);
        case 'log': return logView(app);
        case 'stats': return statsView(app);
        case 'media': return mediaView(app);
        case 'career': return careerView(app);
        case 'phone': return phoneView(app);
        case 'cabinet': return cabinetView(app);
        case 'wrapped': return wrappedView(app);
        default: return homeView(app);
      }
    } catch (e) {
      // A screen that cannot be drawn says so and offers a way out, instead of freezing the app.
      console.error(e);
      return `<section class="band narrow"><div class="panel" role="alert"><h2>This screen could not be drawn</h2>
        <p>Your career is safe: nothing has been lost or changed. Try another game or tab, or go back to Home.</p>
        <p class="muted small">${esc(String(e?.message || e))}</p>
        <button class="btn" data-act="recover">Go to Home</button></div></section>`;
    }
  }

  const figRO = new ResizeObserver((entries) => { for (const en of entries) drawFig(en.target); });
  function drawFig(el) {
    const W = Math.round(el.clientWidth);
    const H = Math.round(el.clientHeight);
    if (!W || !H) return;
    let inner = '';
    let marks = null;
    const kind = el.dataset.fig;
    if (kind === 'stadium') inner = stadium(W, H, { fame: app.world.fame.fame, stages: REG.fame.stages, seed: app.state.player.name });
    else if (kind === 'fame') inner = fameChart(W, H, fameFigure(app));
    else if (kind === 'ratings' || kind === 'contrib' || kind === 'value') {
      const f = statsFigures(app);
      const out = kind === 'ratings' ? ratingChart(W, H, f.ratings) : kind === 'value' ? valueChart(W, H, f.value) : contribChart(W, H, f.contrib);
      inner = out.svg;
      marks = out.marks;
    }
    el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${inner}</svg>${marks ? '<div class="tip" hidden></div>' : ''}`;
    if (marks) wireChart(el, marks);
  }

  // The hover layer of a Stats chart: the pointer (or a finger dragged across) and the arrow keys
  // pick the nearest game; a crosshair or band marks it, and the tooltip gives its numbers.
  function wireChart(el, marks) {
    el.marks = marks;
    if (el.dataset.wired) return;
    el.dataset.wired = '1';
    const show = (i) => {
      const ms = el.marks;
      if (!ms?.length) return;
      const k = Math.max(0, Math.min(ms.length - 1, i));
      const mk = ms[k];
      el.cur = k;
      const svg = el.querySelector('svg');
      const hair = svg?.querySelector('.xhair');
      const band = svg?.querySelector('.hotband');
      const hot = svg?.querySelector('.hot');
      if (hair) { hair.setAttribute('x1', mk.x); hair.setAttribute('x2', mk.x); hair.setAttribute('opacity', '1'); }
      if (band) { band.setAttribute('x', mk.x0); band.setAttribute('width', Math.max(0, mk.x1 - mk.x0)); band.setAttribute('opacity', '0.6'); }
      if (hot && Number(hot.getAttribute('r'))) { hot.setAttribute('cx', mk.x); hot.setAttribute('cy', mk.y); hot.setAttribute('opacity', '1'); }
      const tip = el.querySelector('.tip');
      if (!tip) return;
      tip.replaceChildren(...mk.tip.map((line, j) => {
        const s = document.createElement(j ? 'span' : 'b');
        s.textContent = line;
        return s;
      }));
      tip.hidden = false;
      // The tooltip sits above the game's mark, or below it when there is no room, never on it.
      const w = tip.offsetWidth;
      const h = tip.offsetHeight;
      const left = Math.max(0, Math.min(el.clientWidth - w, mk.x - w / 2));
      const above = mk.y - h - 14;
      tip.style.left = `${left}px`;
      tip.style.top = `${above >= 0 ? above : Math.min(mk.y + 14, el.clientHeight - h)}px`;
    };
    const hide = () => {
      el.querySelector('.tip')?.setAttribute('hidden', '');
      el.querySelectorAll('.xhair,.hotband,.hot').forEach((x) => x.setAttribute('opacity', '0'));
    };
    const nearest = (ev) => {
      const r = el.getBoundingClientRect();
      const x = ev.clientX - r.left;
      let best = 0;
      el.marks.forEach((mk, i) => { if (Math.abs(mk.x - x) < Math.abs(el.marks[best].x - x)) best = i; });
      return best;
    };
    el.addEventListener('pointermove', (ev) => show(nearest(ev)));
    el.addEventListener('pointerdown', (ev) => show(nearest(ev)));
    el.addEventListener('pointerleave', (ev) => { if (ev.pointerType === 'mouse') hide(); });
    el.addEventListener('focus', () => show(el.cur ?? el.marks.length - 1));
    el.addEventListener('blur', hide);
    el.addEventListener('keydown', (ev) => {
      const k = { ArrowRight: 1, ArrowLeft: -1 }[ev.key];
      if (k) { ev.preventDefault(); show((el.cur ?? el.marks.length - 1) + k); }
      else if (ev.key === 'Home') { ev.preventDefault(); show(0); }
      else if (ev.key === 'End') { ev.preventDefault(); show(el.marks.length - 1); }
      else if (ev.key === 'Escape') hide();
    });
  }

  function render({ top = false } = {}) {
    app.drawn = true;
    const active = document.activeElement;
    const focusId = active && main.contains(active) ? active.id : null;
    const sel = focusId && 'selectionStart' in active ? [active.selectionStart, active.selectionEnd] : null;
    const y = window.scrollY;
    navHtml();
    paintStatus();
    const banner = app.state.sample && !['home', 'career', 'wrapped'].includes(app.ui.tab) ? '<div class="sample slim">Sample career: nothing you change here is saved. <button class="btn sm" data-act="tab" data-tab="career">Start your own</button></div>' : '';
    // A notice waits until Season wrapped is closed.
    const notice = app.ui.notice && app.ui.tab !== 'wrapped' ? `<div class="sample notice" role="alert">${esc(app.ui.notice)} <button class="btn sm" data-act="dismiss-notice">OK</button></div>` : '';
    main.innerHTML = notice + banner + view();
    // Season wrapped covers the screen: the page behind it is out of reach until it closes.
    const story = document.getElementById('wrap-story');
    document.body.classList.toggle('story-on', !!story);
    for (const el of document.querySelectorAll('header.top, #rail, #tabs, #status-line')) el.inert = !!story;
    figRO.disconnect();
    main.querySelectorAll('[data-fig]').forEach((el) => figRO.observe(el));
    if (top) window.scrollTo(0, 0);
    else window.scrollTo(0, y);
    if (focusId) {
      const el = document.getElementById(focusId);
      if (el) {
        el.focus({ preventScroll: true });
        if (sel && 'setSelectionRange' in el) { try { el.setSelectionRange(sel[0], sel[1]); } catch { /* not a text field */ } }
      }
    }
    if (story) fitStory();
    // In Season wrapped the focus stays on the card (on the tap zone that goes on, at first).
    if (story && !story.contains(document.activeElement)) document.getElementById('st-next')?.focus({ preventScroll: true });
    // A chat just opened or answered: to its first new message, or to its newest.
    if (app.ui.tab === 'phone' && app.ui.phoneJump) {
      const to = app.ui.phoneJump;
      app.ui.phoneJump = '';
      const mark = to === 'new' && document.getElementById('ph-new');
      if (mark) mark.scrollIntoView({ block: 'start' });
      else if (app.ui.phoneThread) window.scrollTo(0, document.documentElement.scrollHeight);
    }
    // A badge opened from elsewhere: its card on the wall, in the middle of the screen.
    if (app.ui.tab === 'cabinet' && app.ui.badgeJump) {
      const id = app.ui.badgeJump;
      app.ui.badgeJump = '';
      const el = document.getElementById(`bd-${id}`);
      if (el) {
        el.scrollIntoView({ block: 'center' });
        el.querySelector('button')?.focus({ preventScroll: true });
      }
    }
    // A box that should take the cursor now (the answer box once the next question is in).
    if (app.focusNext) {
      // (Home's offer of a season goes once the season has been watched: the season strip's
      // button takes the focus instead.)
      const el = document.getElementById(app.focusNext) || (app.focusNext === 'wrap-open-need' ? document.getElementById('wrap-open-strip') : null);
      app.focusNext = '';
      if (el) {
        el.focus({ preventScroll: true });
        el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
    }
  }

  // The big figure of a Season wrapped card on one line: smaller until it fits, and over two lines
  // only when even the smallest size is too wide (a long club name).
  function fitStory() {
    const el = document.querySelector('.st-big');
    if (!el) return;
    el.style.fontSize = '';
    el.classList.remove('wrap');
    let size = parseFloat(getComputedStyle(el).fontSize);
    while (el.scrollWidth > el.clientWidth + 1 && size > 44) {
      size = Math.max(44, Math.floor(size * 0.92));
      el.style.fontSize = `${size}px`;
    }
    if (el.scrollWidth > el.clientWidth + 1) el.classList.add('wrap');
  }

  // Badges marked new stay marked until the cabinet has been seen and left.
  const leaving = (tab) => { if (app.ui.tab === 'cabinet' && tab !== 'cabinet') { app.ui.newBadges.clear(); app.ui.badge = ''; } };
  function go(tab, extra = {}) {
    leaving(tab);
    Object.assign(app.ui, { formErrors: [], confirmDelete: '' }, extra);
    if (app.ui.tab === tab && `#${tab}` === location.hash) { render({ top: true }); return; }
    app.ui.tab = tab;
    if (location.hash !== `#${tab}`) location.hash = tab;
    else render({ top: true });
  }
  window.addEventListener('hashchange', () => {
    const t = location.hash.slice(1);
    if (!TABS.includes(t)) return;
    // Back to the phone (the browser's back button) finds the chat that was open; the phone's
    // own buttons start at the list of chats.
    leaving(t);
    app.ui.tab = t;
    render({ top: true });
  });

  function scrollToEl(id) {
    requestAnimationFrame(() => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  }

  // ---------- forms ----------
  const FORMS = { 'f-match': 'match', 'f-event': 'event', 'f-fixture': 'fixture', 'f-fixread': 'fixread', 'f-player': 'player', 'f-post': 'post', 'f-reply': 'reply' };
  function setPath(obj, path, value) {
    const parts = path.split('.');
    let o = obj;
    for (let i = 0; i < parts.length - 1; i++) {
      const k = /^\d+$/.test(parts[i]) ? Number(parts[i]) : parts[i];
      if (o[k] == null) o[k] = /^\d+$/.test(parts[i + 1]) ? [] : {};
      o = o[k];
    }
    o[parts[parts.length - 1]] = value;
  }
  function syncForm(form) {
    const key = FORMS[form.id];
    if (!key) return;
    const d = app.drafts[key] || (app.drafts[key] = {});
    const moments = [];
    for (const el of form.elements) {
      if (!el.name) continue;
      if (el.name === 'moments') { if (el.checked) moments.push(el.value); continue; }
      setPath(d, el.name, el.type === 'checkbox' ? el.checked : el.value);
    }
    if (key === 'match') d.moments = moments;
  }
  // Show the penalty boxes as soon as the score is level in a game that can go to penalties.
  function afterSync(form) {
    if (form.id !== 'f-match') return;
    const row = form.querySelector('#m-pens');
    if (row) row.hidden = !pensApply(app.drafts.match);
  }

  const int = (v) => (v === '' || v == null ? null : Number(v));
  function matchFromDraft(d) {
    const errs = [];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date || '')) errs.push('Add the date of the match.');
    if (!String(d.opponent || '').trim()) errs.push('Add the opponent.');
    const s0 = int(d.score0);
    const s1 = int(d.score1);
    if (!Number.isInteger(s0) || !Number.isInteger(s1) || s0 < 0 || s1 < 0 || s0 > 30 || s1 > 30) errs.push('The score must be two whole numbers.');
    const played = d.played !== false;
    const goals = played ? (d.goals || []) : [];
    const assists = played ? (d.assists || []) : [];
    if (Number.isInteger(s0) && goals.length > s0) errs.push(`You logged ${plural(goals.length, 'goal')}, but your team scored ${s0}.`);
    else if (Number.isInteger(s0) && assists.length > s0 - goals.length) {
      const mates = s0 - goals.length;
      errs.push(`You logged ${plural(assists.length, 'assist')}, but your teammates scored ${mates ? `only ${mates}` : 'no goals'}.`);
    }
    const rating = d.rating === '' || d.rating == null ? null : Number(String(d.rating).replace(',', '.'));
    if (rating != null && (Number.isNaN(rating) || rating < 1 || rating > 10)) errs.push('The rating must be between 1 and 10.');
    const minutes = int(d.minutes);
    if (played && (minutes == null || minutes < 1 || minutes > 120)) errs.push('Minutes must be between 1 and 120.');
    const badMin = (x) => x.min !== '' && x.min != null && !parseMinute(x.min);
    if (goals.some(badMin)) errs.push('Goal minutes look like 67, or 90+3 in stoppage time.');
    if (assists.some(badMin)) errs.push('Assist minutes look like 67, or 90+3 in stoppage time.');
    // Hidden penalty boxes (a score that is not level, a game that cannot go to penalties) do not count.
    const hasPens = pensApply(d) && d.pens0 !== '' && d.pens0 != null && d.pens1 !== '' && d.pens1 != null && s0 === s1;
    if (hasPens) {
      const p0 = int(d.pens0);
      const p1 = int(d.pens1);
      if (!Number.isInteger(p0) || !Number.isInteger(p1) || p0 < 0 || p1 < 0 || p0 > 30 || p1 > 30) errs.push('The shoot-out score must be two whole numbers.');
      else if (p0 === p1) errs.push('A shoot-out cannot finish level. Check the penalty score.');
    }
    const h0 = int(d.ht0);
    const h1 = int(d.ht1);
    const htOk = Number.isInteger(h0) && Number.isInteger(h1) && Number.isInteger(s0) && Number.isInteger(s1);
    if (htOk && (h0 > s0 || h1 > s1)) errs.push('The half-time score cannot be higher than the final score.');
    else if (htOk) {
      // Each goal or assist is a different team goal, so each half's count fits that half's score.
      const half = (x) => { const pm = parseMinute(x.min); return pm ? (pm.min - (pm.added || 0) <= 45 ? 1 : 2) : 0; };
      const inHalf = (h) => {
        const g = goals.filter((x) => half(x) === h).length;
        const a = assists.filter((x) => half(x) === h).length;
        return { n: g + a, what: [g ? plural(g, 'goal') : '', a ? plural(a, 'assist') : ''].filter(Boolean).join(' and ') };
      };
      const first = inHalf(1);
      const second = inHalf(2);
      if (first.n > h0) errs.push(`You logged ${first.what} in the first half, but your team ${h0 ? `had only ${h0}` : 'had not scored'} at half-time.`);
      else if (second.n > s0 - h0) errs.push(`You logged ${second.what} after half-time, but your team ${s0 - h0 ? `scored only ${s0 - h0}` : 'did not score'} after the break.`);
    }
    const stage = stageOf(d);
    // A final is one game: a level score goes to a shoot-out.
    if (stage === 'Final' && Number.isInteger(s0) && s0 === s1 && !hasPens) errs.push('A final cannot end level. Add the penalty shoot-out score.');
    // Over 90 minutes means extra time, which only a knockout game has.
    if (played && minutes != null && minutes > 90 && minutes <= 120 && !canGoToExtraTime({ comp: d.comp, stage })) errs.push('More than 90 minutes only happens with extra time, in a knockout game. A full game is 90.');
    if (app.state && String(d.opponent || '').trim() && isOwnSide(app.state, { comp: d.comp, opponent: d.opponent, date: d.date })) {
      errs.push(String(d.comp).startsWith('intl') || d.comp === 'world-cup' ? 'The opponent is your own country. Check the opponent.' : 'The opponent is your own club on that date. Check the opponent, or the date of your transfer.');
    }
    // The optional numbers: a box with something in it that is not a number in range is named.
    if (played) errs.push(...statInputProblems(d));
    const raw = {
      id: d.id, date: d.date, comp: d.comp, stage, home: d.home !== '0', opponent: d.opponent, oppLevel: d.oppLevel || null,
      score: [s0, s1], ht: d.ht0 !== '' && d.ht0 != null && d.ht1 !== '' && d.ht1 != null ? [d.ht0, d.ht1] : null, pens: hasPens ? [Number(d.pens0), Number(d.pens1)] : null,
      played, started: played && d.started !== false, minutes, position: d.position, rating, shots: d.shots, saves: d.saves,
      yellow: Number(d.yellow || 0), red: !!d.red || Number(d.yellow) === 2, penMissed: d.penMissed, motm: !!d.motm, moments: d.moments || [], kickoff: d.kickoff || '', note: d.note || '',
      goals: goals.map((g) => ({ min: g.min, type: g.type, assist: g.assist })), assists: assists.map((a) => ({ min: a.min, scorer: a.scorer })),
      stats: d.stats, team: d.team, extra: d.extra,
    };
    if (errs.length) return { errs, match: null };
    const match = normalizeMatch(raw);
    // Numbers that do not fit together ("more shots on target than shots").
    const clash = statProblems(match);
    return clash.length ? { errs: clash, match: null } : { errs, match };
  }

  const clubFrom = (d, prefix, idKey) => {
    const id = d[idKey];
    if (!id) return null;
    if (id === 'custom') {
      const name = String(d[`${prefix}Name`] || '').trim();
      return name ? makeClub({ name, league: d[`${prefix}League`] || 'other', tier: d[`${prefix}Tier`] || 'mid' }) : null;
    }
    return makeClub({ id });
  };
  function eventFromDraft(d) {
    const errs = [];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date || '')) errs.push('Add the date.');
    const raw = { id: d.id, date: d.date, type: d.type || 'transfer', note: d.note };
    if (raw.type === 'transfer') {
      raw.to = clubFrom(d, 'to', 'toId');
      if (!raw.to) errs.push('Choose the new club, or type its name.');
      raw.loan = !!d.loan;
      raw.fee = d.fee;
    } else if (raw.type === 'bid') {
      raw.club = clubFrom(d, 'club', 'clubId');
      if (!raw.club) errs.push('Choose the club, or type its name.');
      raw.status = d.status || 'interest';
      raw.fee = d.fee;
    } else if (raw.type === 'callup') { raw.team = d.team || 'senior'; raw.competition = d.competition; }
    else if (raw.type === 'award') raw.name = d.name || 'Player of the Month';
    else if (raw.type === 'trophy') raw.name = String(d.name || '').trim() && d.name !== 'Player of the Month' ? d.name : trophyIdeas(app.state, d.date)[0];
    else if (raw.type === 'injury') { raw.weeks = d.weeks || 2; raw.detail = d.detail; }
    else if (raw.type === 'contract') raw.years = d.years || 4;
    else if (raw.type === 'sponsor') raw.brand = d.brand;
    return { errs, event: errs.length ? null : normalizeEvent(raw) };
  }

  const draftFromMatch = (m) => ({
    id: m.id, date: m.date, comp: m.comp, stage: m.stage, opponent: m.opponent, oppLevel: m.oppLevel || '', home: m.home ? '1' : '0',
    score0: String(m.score[0]), score1: String(m.score[1]), ht0: m.ht ? String(m.ht[0]) : '', ht1: m.ht ? String(m.ht[1]) : '',
    pens0: m.pens ? String(m.pens[0]) : '', pens1: m.pens ? String(m.pens[1]) : '', played: m.played, started: m.started, minutes: String(m.minutes || ''),
    position: m.position, rating: m.rating ?? '', shots: m.shots ?? '', saves: m.saves ?? '', yellow: String(m.yellow || 0), red: m.red, penMissed: String(m.penMissed || 0),
    motm: m.motm, moments: [...(m.moments || [])], kickoff: m.kickoff || '', note: m.note || '',
    goals: m.goals.map((g) => ({ min: minuteLabel(g), type: g.type, assist: g.assist || '' })), assists: m.assists.map((a) => ({ min: minuteLabel(a), scorer: a.scorer || '' })),
    stats: Object.fromEntries(Object.entries(m.stats || {}).map(([k, v]) => [k, String(v)])),
    team: Object.fromEntries(Object.entries(m.team || {}).map(([k, p]) => [k, p.map((v) => (v == null ? '' : String(v)))])),
    extra: (m.extra || []).map((x) => ({ label: x.label, value: x.value })),
  });
  const clubDraft = (c, prefix, idKey) => (c ? (c.custom ? { [idKey]: 'custom', [`${prefix}Name`]: c.name, [`${prefix}League`]: c.league, [`${prefix}Tier`]: c.tier } : { [idKey]: c.id }) : {});
  const draftFromEvent = (e) => ({ ...e, ...clubDraft(e.to, 'to', 'toId'), ...clubDraft(e.club, 'club', 'clubId'), weeks: e.weeks != null ? String(e.weeks) : undefined, years: e.years != null ? String(e.years) : undefined });

  function upsert(list, item) {
    const i = list.findIndex((x) => x.id === item.id);
    if (i >= 0) list[i] = item;
    else list.push(item);
  }

  const submit = {
    'f-match': () => {
      const d = app.drafts.match;
      // A match logged from the calendar takes the game's id, so what was said before it (the
      // preview's predictions) is remembered after it. One logged without the calendar's button
      // is matched by its opponent and date.
      const linked = !d.id && d.fromFixture ? (app.state.fixtures || []).find((f) => f.id === d.fromFixture) : null;
      let { errs, match } = matchFromDraft(linked ? { ...d, id: linked.id } : d);
      if (errs.length) { app.ui.formErrors = errs; render(); return; }
      const fx = linked || (!d.id ? fixtureFor(app.state, match) : null);
      if (fx && !linked) ({ match } = matchFromDraft({ ...d, id: fx.id }));
      const editing = !!d.id;
      upsert(app.state.matches, match);
      if (fx) app.state.fixtures = app.state.fixtures.filter((f) => f.id !== fx.id);
      app.ui.formErrors = [];
      if (!commit(() => { app.drafts.match = blankMatch(); app.ui.reading = null; app.ai.clearFiles(); app.ui.open.delete('f-more'); })) return;
      go('matchday', { bundleId: match.id, preview: false, focusIv: null });
      const b = app.world.bundles.find((x) => x.id === match.id);
      if (b) {
        const waiting = b.interviews.filter((i) => i.status === 'pending' || i.status === 'partial').length;
        toast(`${editing ? 'Changes saved' : 'Match logged'}: ${plural(b.episodes.length, 'show')}, ${plural(b.articles.length, 'paper')} and ${plural(b.social.length, 'post')}${waiting ? `, and ${plural(waiting, 'interview')} waiting for you` : ''}.`);
      }
    },
    'f-event': () => {
      const { errs, event } = eventFromDraft(app.drafts.event);
      if (errs.length) { app.ui.formErrors = errs; render(); return; }
      upsert(app.state.events, event);
      app.ui.formErrors = [];
      if (!commit(() => { app.drafts.event = blankEvent(); })) return;
      go('matchday', { bundleId: event.id, preview: false });
      toast('Logged. Its coverage is below.');
    },
    'f-fixture': () => {
      const d = app.drafts.fixture;
      const errs = [];
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date || '')) errs.push('Add the date.');
      if (!String(d.opponent || '').trim()) errs.push('Add the opponent.');
      if (!errs.length && isOwnSide(app.state, { comp: d.comp, opponent: d.opponent, date: d.date })) errs.push('That is your own side. Check the opponent.');
      if (errs.length) { app.ui.formErrors = errs; render(); return; }
      const f = normalizeFixture({ id: d.id || newId('m'), date: d.date, comp: d.comp, stage: stageOf(d), opponent: d.opponent, home: d.home !== '0', kickoff: d.kickoff || '', from: d.from || 'hand' });
      const list = app.state.fixtures || [];
      let note;
      if (d.id && list.some((x) => x.id === d.id)) {
        app.state.fixtures = list.map((x) => (x.id === d.id ? f : x));
        note = `Saved: ${f.opponent}, ${fmtDay(f.date)}.`;
      } else {
        const out = mergeFixtures(list, [f]);
        app.state.fixtures = out.list;
        note = out.updated ? `${f.opponent} was already on your calendar, so that game was updated.` : out.added ? `Added: ${f.opponent} (${f.home ? 'home' : 'away'}), ${fmtDay(f.date)}.` : `${f.opponent} is already on your calendar.`;
      }
      // A game checked from a reading is done with there.
      if (d.fromRead != null && app.ui.fixReading?.items?.[d.fromRead]) app.ui.fixReading.items.splice(d.fromRead, 1);
      if (app.ui.fixReading && !app.ui.fixReading.items.length) app.ui.fixReading = null;
      app.ui.formErrors = [];
      if (!commit(() => { app.drafts.fixture = blankFixture(); })) return;
      if (nextFixture(app.state)?.id === f.id) note += ' It is your next game: the build-up is on Matchday.';
      toast(note);
      scrollToEl('cal-h');
    },
    'f-player': () => {
      const d = app.drafts.player;
      const errs = [];
      if (!String(d.name || '').trim()) errs.push('Add the player\'s name.');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d.birthDate || '')) errs.push('Add the date of birth.');
      const nationKnown = REG.nations.has(d.nation);
      if (!nationKnown && !String(d.nationName || '').trim()) errs.push('Type the country.');
      const club = clubFrom(d, 'club', 'clubId');
      if (!club) errs.push('Choose the starting club, or type its name.');
      const fresh = app.state.sample || app.ui.startOwn;
      if (fresh && !store.ready) errs.push(NOT_READY);
      if (errs.length) { app.ui.formErrors = errs; render(); return; }
      const player = {
        name: String(d.name).trim(), mediaName: String(d.mediaName || '').trim(), birthDate: d.birthDate, pronoun: d.pronoun || 'he',
        nation: nationKnown ? d.nation : 'other', nationName: nationKnown ? '' : String(d.nationName).trim(), depth: nationKnown ? null : Number(d.depth ?? 0.5),
        position: d.position || 'ST', number: d.number === '' ? null : Number(d.number), foot: d.foot || 'Right', startStatus: d.startStatus || 'young',
      };
      if (fresh) {
        app.state = newCareer({ player, club });
        app.ui.startOwn = false;
        app.ui.loadError = null;
      } else {
        app.state = { ...app.state, player: { ...app.state.player, ...player }, club };
      }
      app.ui.formErrors = [];
      if (!commit(() => resetDrafts())) return;
      go(fresh ? 'log' : 'home', { logMode: 'match' });
    },
    'f-reply': () => { sendReply(); },
    'f-post': () => {
      const d = app.drafts.post;
      const ref = d.ref || app.world.bundles[app.world.bundles.length - 1]?.id;
      const type = POST_TYPES[d.type] ? d.type : 'carousel';
      const t = POST_TYPES[type];
      const platform = t.platforms.includes(d.platform) ? d.platform : t.platforms[0];
      const post = { id: newId('p'), ref, type, platform, caption: String(d.caption || '').trim() || t.suggest[0] };
      app.state.posts = [...(app.state.posts || []), post];
      if (!commit(() => { app.drafts.post = { ref }; })) return;
      app.ui.feedBundle = ref;
      app.ui.feedPlatform = 'all';
      app.ui.composeOpen = false;
      render();
      scrollToEl(`post-post:${post.id}`);
    },
  };

  // ---------- replies on social media ----------
  // The post (and the comment) the reply box is open on, as the screen shows them.
  function replyTarget() {
    const t = app.ui.replyTo;
    const b = t && app.world.bundles.find((x) => x.id === t.bundle);
    const p = b && b.social.find((x) => x.id === t.post);
    if (!p) return null;
    let c = null;
    if (t.to) {
      const mine = (app.state.replies || []).filter((r) => r.ref === b.id && r.post === p.id);
      const walk = (list) => { for (const x of list || []) { if (x.id === t.to) return x; const y = walk(x.replies); if (y) return y; } return null; };
      c = walk(threadOf(app.state, b, p, mine).comments);
      if (!c) return null;
    }
    return { b, p, c };
  }
  const REPLY_TOAST = [
    (r) => (r.tone === 'kind' ? 'Replied. Fans love it.' : 'Replied.'),
    () => 'Replied. People are enjoying that one.',
    () => 'Replied. That one is getting attention: see Matchday for the reaction.',
    () => 'Replied. That has blown up: the club and the papers have seen it. See Matchday for the fallout.',
  ];
  async function sendReply() {
    const target = replyTarget();
    const text = String(app.drafts.reply?.text || '').replace(/\s+/g, ' ').trim().slice(0, 280);
    if (!target) { app.ui.replyTo = null; render(); return; }
    if (!text) { app.ui.replyError = 'Type your reply first.'; render(); return; }
    if (app.ai.reply.busy) return;
    const { b, p, c } = target;
    app.ui.replyError = '';
    const rec = {
      id: newId('r'), ref: b.id, post: p.id, to: c ? c.id : null,
      toUser: c ? c.user : p.account?.name || '', toText: String(c ? c.text : p.title || p.text || '').slice(0, 240),
      text, at: new Date().toISOString(), platform: p.platform,
    };
    const read = await app.ai.readReply({ b, p, comment: c ? { user: c.user, text: c.text } : null, text, answers: c ? true : answersBack(p.account), fallout: b.talkBefore || [] });
    if (!read) { render(); return; } // stopped: the reply stays in the box
    const r = normalizeReply({ ...rec, ...read });
    app.state.replies = [...(app.state.replies || []), r];
    const note = app.ai.reply.error ? ` (${app.ai.reply.error})` : '';
    app.ai.reply.error = '';
    if (!commit(() => { app.drafts.reply = {}; app.ui.replyTo = null; })) return;
    toast(REPLY_TOAST[r.heat](r) + note);
    scrollToEl(`cm-${r.id}`);
  }
  function deleteReply(id, sure) {
    const r = (app.state.replies || []).find((x) => x.id === id);
    if (!r) return;
    if (!sure) { app.ui.confirmReplyDel = id; render(); return; }
    app.ui.confirmReplyDel = '';
    // A heated reply leaves its mark: hidden, but the screenshots and the fallout stay.
    if (r.heat >= 2) app.state.replies = app.state.replies.map((x) => (x.id === id ? { ...x, deleted: true } : x));
    else app.state.replies = app.state.replies.filter((x) => x.id !== id);
    if (commit()) toast(r.heat >= 2 ? 'Deleted. People had already taken screenshots.' : 'Reply deleted.');
  }

  // ---------- backup ----------
  const backupJson = () => JSON.stringify({ ...app.state, sample: undefined, exportedAt: today(), app: 'fc26-companion' }, null, 1);
  function restoreFrom(text) {
    if (!store.ready) { app.ui.backupMsg = NOT_READY; render(); return; }
    let data;
    try { data = JSON.parse(text); } catch { app.ui.backupMsg = 'That is not a backup: it could not be read.'; render(); return; }
    if (!data || typeof data !== 'object' || !data.player || !Array.isArray(data.matches)) { app.ui.backupMsg = 'That file is not a companion backup.'; render(); return; }
    const { exportedAt, app: _a, ...rest } = data;
    let state;
    let world;
    try {
      state = migrate({ ...rest, sample: false });
      world = buildWorld(state);
    } catch {
      // Never swap in a career the app cannot open: the current one stays as it is.
      app.ui.backupMsg = 'That backup could not be opened, so nothing was changed.';
      render();
      return;
    }
    const errs = validateState(state);
    if (errs.length) { app.ui.backupMsg = `Restored with warnings: ${errs.slice(0, 3).join(' ')}`; }
    else app.ui.backupMsg = `Restored: ${plural(state.matches.length, 'match', 'matches')} and ${plural(state.events.length, 'event')}.`;
    app.state = state;
    app.world = world;
    app.pv = undefined;
    lastGood = JSON.stringify(state);
    app.ui.startOwn = false;
    app.ui.loadError = null;
    resetDrafts();
    if (!app.state.sample) store.save(app.state);
    render();
  }

  // ---------- events ----------
  document.addEventListener('click', async (ev) => {
    const t = ev.target.closest('[data-act]');
    if (!t) return;
    const a = t.dataset.act;
    const ui = app.ui;
    switch (a) {
      case 'tab': {
        const extra = {};
        if (t.dataset.mode) extra.logMode = t.dataset.mode;
        if (t.dataset.bundle && t.dataset.tab === 'shows') { extra.showBundle = t.dataset.bundle; extra.episodeId = null; }
        if (t.dataset.bundle && t.dataset.tab === 'feed') extra.feedBundle = t.dataset.bundle;
        if (t.dataset.tab === 'career' && app.state.sample) { extra.startOwn = true; app.drafts.player = playerDraft(true); }
        if (t.dataset.tab === 'phone') extra.phoneThread = null;
        if (t.dataset.etype) app.drafts.event = { ...blankEvent(), type: t.dataset.etype };
        const fromFx = t.dataset.fromFixture && (app.state.fixtures || []).find((f) => f.id === t.dataset.fromFixture);
        if (fromFx) { app.drafts.match = matchFromFixture(fromFx); ui.reading = null; ui.formErrors = []; }
        go(t.dataset.tab, extra);
        break;
      }
      case 'open-bundle': go('matchday', { bundleId: t.dataset.id, preview: false }); break;
      // The market value on Home: to its panel on Stats, for the latest season.
      case 'value-open': app.focusNext = 'value-h'; go('stats', { statsSeason: '' }); break;
      // The career wire: stop it or start it again, where it is, and remember the choice.
      case 'wire-pause': {
        const on = !app.state.settings?.wirePaused;
        app.state = { ...app.state, settings: { ...app.state.settings, wirePaused: on } };
        keep();
        document.getElementById('wire')?.classList.toggle('paused', on);
        t.setAttribute('aria-pressed', String(on));
        break;
      }
      // A badge on the cabinet's wall: open its card under its row, or close it.
      case 'badge': {
        const id = t.dataset.id;
        ui.badge = ui.badge === id ? '' : id;
        render();
        if (ui.badge) {
          const el = document.getElementById('bd-detail');
          if (el) el.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        } else document.querySelector(`#bd-${CSS.escape(id)} button`)?.focus({ preventScroll: true });
        break;
      }
      // A badge from Matchday or the cabinet's latest list: to its card on the wall.
      case 'badge-open': {
        const g = app.cabinet()?.badges.find((x) => x.id === t.dataset.id)?.group;
        if (g) ui.open.add(`bg-${g}`);
        go('cabinet', { badge: t.dataset.id, badgeJump: t.dataset.id });
        break;
      }
      // Season wrapped.
      case 'wrap-open': {
        const season = t.dataset.season || '';
        markWrapSeen(season);
        go('wrapped', { wrapSeason: season, wrapCard: 0, wrapFrom: ui.tab === 'wrapped' ? ui.wrapFrom : ui.tab, wrapFromId: t.id || '' });
        break;
      }
      case 'wrap-next': wrapStep(1); break;
      case 'wrap-prev': wrapStep(-1); break;
      case 'wrap-close': closeWrap(); break;
      case 'wrap-bundle': go('matchday', { bundleId: t.dataset.id, preview: false }); break;
      case 'wrap-save': {
        const w = app.wrapped(ui.wrapSeason);
        const c = w?.cards[Math.min(ui.wrapCard || 0, w.cards.length - 1)];
        if (!c || ui.wrapSaving) break;
        ui.wrapSaving = true;
        t.disabled = true;
        t.textContent = 'Making the picture…';
        let msg = '';
        try {
          const dl = await window.claude?.use?.('downloads');
          if (!dl) throw Object.assign(new Error('unavailable'), { code: 'unavailable' });
          const data = await cardPicture(c, { season: w.season, player: app.state.player.name });
          await dl.save({ filename: `wrapped-${w.season}-${c.kind}.png`, data });
          msg = 'Picture saved.';
        } catch (e) {
          const code = e?.code;
          if (code === 'declined') msg = 'Not saved.';
          else if (code === 'rate_limited') msg = 'A save is already waiting for your answer. Try again in a moment.';
          else if (code === 'host_unavailable') {
            app.caps.downloads = false;
            msg = 'This app cannot save pictures. Take a screenshot of the card instead, or open the page in a browser.';
          } else if (['picture_failed', 'bad_request', 'transform_error', 'too_large', 'rejected_extension', 'extension_not_enabled'].includes(code)) {
            msg = 'The picture could not be made here. Take a screenshot of the card instead.';
          } else {
            app.caps.downloads = false;
            msg = 'Saving a picture is not available here. Take a screenshot of the card instead.';
          }
        }
        ui.wrapSaving = false;
        if (ui.tab === 'wrapped') render();
        toast(msg);
        break;
      }
      case 'preview': go('matchday', { preview: true }); break;
      case 'open-episode': go('shows', { episodeId: t.dataset.id }); break;
      case 'open-preview-episode': go('shows', { episodeId: 'preview' }); break;
      case 'close-episode': ui.episodeId = null; render({ top: true }); break;
      case 'goto-iv': {
        const id = t.dataset.iv;
        const b = app.world.bundles.find((x) => x.interviews.some((i) => i.id === id));
        if (b) {
          ui.open.add(`${id}:t`);
          go('matchday', { bundleId: b.id, preview: false, episodeId: null });
        } else if (nextFixture(app.state) && app.previewData()?.presser?.id === id) {
          go('matchday', { preview: true, episodeId: null });
        } else break;
        scrollToEl(`iv-${id}`);
        break;
      }
      case 'answer': {
        app.state = applyAnswer(app.state, t.dataset.iv, t.dataset.q, t.dataset.o);
        ui.open.add(`${t.dataset.iv}:t`);
        commit();
        break;
      }
      case 'show-prog': ui.showProgram = t.dataset.prog; render(); break;
      case 'show-bundle': ui.showBundle = t.dataset.bundle; render(); break;
      case 'feed-plat': ui.feedPlatform = t.dataset.plat; ui.feedLimit = 60; render(); break;
      case 'feed-more': ui.feedLimit = (ui.feedLimit || 60) + 60; render(); break;
      case 'notes-more': ui.notesLimit = (ui.notesLimit || 6) + 10; render(); break;
      case 'goto-post': {
        // A notification: show its game's feed, open the thread, and go to the post or the reply.
        ui.feedBundle = t.dataset.bundle;
        ui.feedPlatform = 'all';
        ui.feedLimit = 200;
        if (t.dataset.post) ui.open.add(`th:${t.dataset.post}`);
        render();
        const to = t.dataset.to && document.getElementById(`cm-${t.dataset.to}`) ? `cm-${t.dataset.to}` : `post-${t.dataset.post}`;
        scrollToEl(to);
        break;
      }
      case 'post-for': app.drafts.post = { ...app.drafts.post, ref: t.dataset.bundle }; go('feed', { feedBundle: t.dataset.bundle, composeOpen: true }); scrollToEl('compose'); break;
      case 'caption': app.drafts.post = { ...app.drafts.post, caption: t.dataset.text }; render(); break;
      case 'filter-papers': {
        const b = app.world.bundles.find((x) => x.id === ui.bundleId) || app.world.bundles[app.world.bundles.length - 1];
        const arts = b?.timeline?.items.filter((x) => x.kind === 'article') || [];
        arts.forEach((x) => ui.open.add(x.id));
        render();
        if (arts[0]) scrollToEl(`art-${arts[0].ref}`);
        break;
      }
      case 'log-mode': ui.logMode = t.dataset.mode; ui.formErrors = []; render(); break;
      case 'row-add': {
        const d = app.drafts.match;
        const list = t.dataset.list;
        d[list] = [...(d[list] || []), list === 'goals' ? { min: '', type: 'other', assist: '' } : list === 'extra' ? { label: '', value: '' } : { min: '', scorer: '' }];
        render();
        break;
      }
      case 'row-del': {
        const d = app.drafts.match;
        d[t.dataset.list] = (d[t.dataset.list] || []).filter((_, i) => i !== Number(t.dataset.i));
        render();
        break;
      }
      case 'clear-draft': {
        app.drafts[t.dataset.form] = t.dataset.form === 'match' ? blankMatch() : blankEvent();
        if (t.dataset.form === 'match') { ui.reading = null; app.ai.clearFiles(); ui.open.delete('f-more'); }
        ui.formErrors = [];
        render();
        break;
      }
      case 'cancel-edit': app.drafts.match = blankMatch(); app.drafts.event = blankEvent(); ui.reading = null; app.ai.clearFiles(); ui.formErrors = []; render(); break;
      case 'edit': {
        if (t.dataset.kind === 'match') {
          const m = app.state.matches.find((x) => x.id === t.dataset.id);
          if (m) {
            const nm = normalizeMatch(m);
            app.drafts.match = draftFromMatch(nm);
            ui.reading = null;
            app.ai.clearFiles();
            if (nm.stats || nm.team || nm.extra) ui.open.add('f-more'); else ui.open.delete('f-more');
            go('log', { logMode: 'match' });
          }
        } else {
          const e = app.state.events.find((x) => x.id === t.dataset.id);
          if (e) { app.drafts.event = draftFromEvent(normalizeEvent(e)); go('log', { logMode: 'event' }); }
        }
        break;
      }
      case 'confirm-delete': ui.confirmDelete = t.dataset.id; render(); break;
      case 'delete': {
        const id = t.dataset.id;
        if (t.dataset.kind === 'match') app.state.matches = app.state.matches.filter((x) => x.id !== id);
        else app.state.events = app.state.events.filter((x) => x.id !== id);
        app.state.posts = (app.state.posts || []).filter((p) => p.ref !== id);
        app.state.replies = (app.state.replies || []).filter((r) => r.ref !== id);
        const choices = { ...app.state.choices };
        for (const k of Object.keys(choices)) if (k.startsWith(`${id}:`)) delete choices[k];
        app.state.choices = choices;
        ui.confirmDelete = '';
        if (ui.bundleId === id) ui.bundleId = null;
        commit();
        break;
      }
      // The calendar.
      case 'fix-fill': {
        const f = (app.state.fixtures || []).find((x) => x.id === t.dataset.id);
        if (f) { app.drafts.match = { ...matchFromFixture(f), position: app.drafts.match.position || app.state.player.position }; ui.formErrors = []; render(); }
        break;
      }
      case 'fix-unlink': app.drafts.match = { ...app.drafts.match, fromFixture: null }; render(); break;
      case 'fix-edit': {
        const f = (app.state.fixtures || []).find((x) => x.id === t.dataset.id);
        if (!f) break;
        app.drafts.fixture = fixtureDraft(f);
        ui.formErrors = [];
        ui.logMode = 'calendar';
        render();
        scrollToEl('fix-form');
        break;
      }
      case 'fix-cancel': app.drafts.fixture = blankFixture(); ui.formErrors = []; render(); break;
      case 'fix-del-ask': ui.confirmFix = t.dataset.id; render(); break;
      case 'fix-del': {
        const f = (app.state.fixtures || []).find((x) => x.id === t.dataset.id);
        ui.confirmFix = '';
        if (!f) { render(); break; }
        app.state.fixtures = app.state.fixtures.filter((x) => x.id !== f.id);
        if (app.drafts.fixture?.id === f.id) app.drafts.fixture = blankFixture();
        if (commit()) toast(`${f.opponent} is off your calendar.`);
        break;
      }
      case 'fixr-edit': {
        const i = Number(t.dataset.i);
        const x = ui.fixReading?.items?.[i];
        if (!x) break;
        app.drafts.fixture = fixtureDraft(x, { id: undefined, fromRead: i, from: 'picture' });
        ui.formErrors = [];
        render();
        scrollToEl('fix-form');
        break;
      }
      case 'fixr-add': {
        const items = (ui.fixReading?.items || []).filter((x) => x.keep && x.opponent);
        if (!items.length) break;
        const out = mergeFixtures(app.state.fixtures || [], items.map(({ check, keep, id, ...f }) => ({ ...f, id: newId('m') })));
        app.state.fixtures = out.list;
        if (!commit(() => { ui.fixReading = null; app.ai.clearFiles('fix'); })) break;
        toast([
          out.added ? `${plural(out.added, 'game')} added to your calendar` : 'No new games',
          out.updated ? `${out.updated} already on it updated` : '',
          out.same ? `${out.same} already on it` : '',
          out.dropped ? `${out.dropped} left out (the calendar is full)` : '',
        ].filter(Boolean).join(', ') + '.');
        scrollToEl('cal-h');
        break;
      }
      case 'fixr-clear': ui.fixReading = null; render(); break;
      case 'dismiss-notice': app.ui.notice = ''; render(); break;
      // Out of a screen that could not be drawn: forget which game, episode or filter was open,
      // so going back to that tab starts from its list.
      case 'recover': go('home', { episodeId: null, bundleId: null, preview: false, feedBundle: '', showBundle: '', showProgram: '', feedPlatform: 'all', mediaTab: 'now', mediaQuery: '' }); break;
      case 'media-tab': ui.mediaTab = t.dataset.tab; ui.mediaQuery = ''; render(); break;
      case 'copy-backup': {
        const json = backupJson();
        try {
          await navigator.clipboard.writeText(json);
          ui.backupMsg = 'Backup copied. Paste it somewhere safe, such as a note.';
          ui.copyText = '';
        } catch {
          ui.backupMsg = 'Copying is blocked here, so the backup is shown below: select it all and copy.';
          ui.copyText = json;
        }
        render();
        break;
      }
      case 'save-backup': {
        try {
          const dl = await window.claude?.use?.('downloads');
          if (!dl) throw Object.assign(new Error('unavailable'), { code: 'unavailable' });
          await dl.save({ filename: 'fc26-career-backup.json', data: backupJson() });
          ui.backupMsg = 'Backup file saved. Keep it somewhere safe.';
        } catch (e) {
          const code = e?.code;
          if (code === 'declined') ui.backupMsg = 'Not saved.';
          else if (code === 'rate_limited') ui.backupMsg = 'A save is already waiting for your answer. Try again in a moment.';
          else if (code === 'host_unavailable') {
            app.caps.downloads = false;
            ui.backupMsg = 'This app cannot save files. To keep a backup file, open the page in a browser or on a computer; here, use Copy backup.';
          } else if (['bad_request', 'transform_error', 'too_large', 'rejected_extension', 'extension_not_enabled'].includes(code)) {
            ui.backupMsg = 'The backup file could not be made here. Use Copy backup instead.';
          } else {
            app.caps.downloads = false;
            ui.backupMsg = 'Saving a file is not available here. Use Copy backup instead.';
          }
        }
        render();
        break;
      }
      // Claude reading the post-match screens.
      case 'shot-read': if (t.dataset.reader === 'fix') app.ai.readFixtures(!!ui.fixReading); else app.ai.read(!!ui.reading); break;
      case 'shot-stop': app.ai.stopRead(t.dataset.reader === 'fix' ? 'fix' : 'match'); break;
      case 'shot-del': app.ai.removeFile(Number(t.dataset.i), t.dataset.reader === 'fix' ? 'fix' : 'match'); break;
      case 'shot-clear':
        if (t.dataset.reader === 'fix') { app.ai.clearFiles('fix'); ui.fixReading = null; } else { app.ai.clearFiles(); ui.reading = null; }
        render();
        break;
      // Live interviews.
      case 'live-start': ui.open.add(`${t.dataset.iv}:t`); app.ai.liveStart(t.dataset.iv); break;
      case 'live-send': app.ai.send(); break;
      case 'live-finish': app.ai.wrap(); break;
      case 'live-stop': app.ai.stopLive(); break;
      case 'live-next': app.ai.ask(); break;
      case 'live-planned': app.ai.usePlanned(); break;
      case 'live-typed': app.ai.saveAsTyped(); break;
      case 'live-cancel': app.ai.cancel(!!t.dataset.sure); break;
      case 'live-walk': app.ai.walkOut(!!t.dataset.sure); break;
      case 'live-keep': app.ai.live.confirm = ''; render(); break;
      case 'live-remove': {
        if (ui.confirmLive !== t.dataset.iv) { ui.confirmLive = t.dataset.iv; render(); break; }
        app.state = removeLive(app.state, t.dataset.iv);
        ui.confirmLive = '';
        if (commit()) toast('Your typed answers were removed.');
        break;
      }
      case 'live-remove-keep': ui.confirmLive = ''; render(); break;
      // Replies on social media.
      case 'reply-open': {
        if (app.ai.reply.busy) break;
        ui.replyTo = { bundle: t.dataset.bundle, post: t.dataset.post, to: t.dataset.to || '' };
        app.drafts.reply = {};
        ui.replyError = '';
        ui.open.add(`th:${t.dataset.post}`);
        app.focusNext = 'reply-text';
        render();
        break;
      }
      case 'reply-cancel': ui.replyTo = null; app.drafts.reply = {}; ui.replyError = ''; render(); break;
      case 'reply-chip': app.drafts.reply = { ...app.drafts.reply, text: t.dataset.text }; app.focusNext = 'reply-text'; render(); break;
      case 'reply-stop': app.ai.stopReply(); break;
      case 'reply-del': deleteReply(t.dataset.id, !!t.dataset.sure); break;
      case 'reply-keep': ui.confirmReplyDel = ''; render(); break;
      case 'stats-season': ui.statsSeason = t.dataset.season; render(); break;
      // The phone: the list of chats, a chat, quick replies, message requests.
      case 'phone-home': ev.preventDefault(); go('phone', { phoneThread: null, phoneJump: '' }); break;
      case 'ph-open': openChat(t.dataset.id); break;
      case 'ph-back': go('phone', { phoneThread: null, phoneJump: '' }); break;
      case 'ph-requests': go('phone', { phoneThread: 'requests', phoneJump: '' }); break;
      case 'ph-all-read': {
        const ph = app.phone();
        if (!ph) break;
        setPhoneRead(markRead(ph, app.state.settings?.phone));
        keep();
        render();
        toast('All messages marked as read.');
        break;
      }
      case 'ph-more': {
        // Earlier messages go in above: the page keeps its place.
        const h = document.documentElement.scrollHeight;
        ui.phoneLimit = (ui.phoneLimit || 60) + 100;
        render();
        window.scrollBy(0, document.documentElement.scrollHeight - h);
        break;
      }
      case 'ph-reply': {
        const key = String(t.dataset.key || '');
        const i = Number(t.dataset.i);
        if (!/^[^:]+:phone:/.test(key) || !Number.isInteger(i)) break;
        app.state = { ...app.state, choices: { ...(app.state.choices || {}), [key]: i } };
        const ph = app.phone();
        if (ph && ui.phoneThread) setPhoneRead(markRead(ph, app.state.settings?.phone, ui.phoneThread));
        keep();
        ui.phoneJump = 'end';
        render();
        break;
      }
      case 'restore-text': restoreFrom(document.getElementById('restore-text')?.value || ''); break;
      case 'confirm-reset': ui.confirmReset = !!t.dataset.on; render(); break;
      case 'reset': {
        if (!store.ready) { ui.backupMsg = NOT_READY; ui.confirmReset = false; render(); break; }
        if (!(await store.clear())) {
          ui.confirmReset = false;
          ui.notice = 'Deleting did not finish, so part of your career may still be saved in your account. Try again.';
          render({ top: true });
          break;
        }
        app.state = sampleState();
        ui.loadError = null;
        ui.confirmReset = false;
        ui.startOwn = true;
        ui.bundleId = null;
        rebuild();
        resetDrafts();
        go('career');
        break;
      }
      default: break;
    }
  });

  document.addEventListener('change', (ev) => {
    const el = ev.target;
    const form = el.closest('form');
    if (form && FORMS[form.id]) { syncForm(form); afterSync(form); }
    const a = el.dataset.actChange;
    if (!a) return;
    if (a === 'rerender' || a === 'post-type') render();
    else if (a === 'feed-bundle') { app.ui.feedBundle = el.value; app.ui.feedLimit = 60; render(); }
    else if (a === 'shots') {
      const files = [...(el.files || [])];
      el.value = '';
      if (files.length) app.ai.addFiles(files, el.dataset.reader === 'fix' ? 'fix' : 'match');
    }
    else if (a === 'fixr-keep') {
      const x = app.ui.fixReading?.items?.[Number(el.dataset.i)];
      if (x) { x.keep = el.checked && !!x.opponent; render(); }
    }
    else if (a === 'official') { app.state.settings = { ...app.state.settings, officialPosts: el.checked }; commit(); }
    else if (a === 'restore-file') {
      const f = el.files?.[0];
      if (!f) return;
      f.text().then(restoreFrom).catch(() => { app.ui.backupMsg = 'That file could not be read.'; render(); });
    }
  });

  let searchTimer = null;
  document.addEventListener('input', (ev) => {
    const el = ev.target;
    const form = el.closest('form');
    if (form && FORMS[form.id]) { syncForm(form); afterSync(form); return; }
    if (el.id === 'live-answer' && app.drafts.live) { app.drafts.live.answer = el.value; return; }
    if (el.id === 'media-q') {
      app.ui.mediaQuery = el.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(render, 200);
    }
  });

  document.addEventListener('submit', (ev) => {
    const form = ev.target;
    if (!submit[form.id]) return;
    ev.preventDefault();
    syncForm(form);
    submit[form.id]();
  });

  document.addEventListener('toggle', (ev) => {
    const d = ev.target;
    if (!(d instanceof HTMLDetailsElement)) return;
    if (d.dataset.id) { if (d.open) app.ui.open.add(d.dataset.id); else app.ui.open.delete(d.dataset.id); }
    // A badge group shut with a badge's card open in it: the card goes too.
    if (!d.open && d.classList.contains('bd-group') && d.querySelector('#bd-detail')) app.ui.badge = '';
    if (d.id === 'compose') app.ui.composeOpen = d.open;
    if (d.dataset.id === 'notes') app.ui.notesShut = !d.open;
  }, true);

  // The career wire with the keyboard: the belt stops (styles.css) and the item with the focus
  // comes to the start of the band, so it can be read.
  main.addEventListener('focusin', (ev) => {
    const it = ev.target.closest?.('.wire-it');
    if (it) it.scrollIntoView({ block: 'nearest', inline: 'start' });
  });

  // Season wrapped: the arrow keys go through the cards and Escape closes; on a phone, a swipe
  // sideways does the same as the arrows, and a swipe down closes.
  const inStory = () => app.ui.tab === 'wrapped' && !!document.getElementById('wrap-story');
  window.addEventListener('resize', () => { if (inStory()) fitStory(); });
  document.addEventListener('keydown', (ev) => {
    if (!inStory() || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    if (ev.key === 'ArrowRight') { ev.preventDefault(); wrapStep(1); }
    else if (ev.key === 'ArrowLeft') { ev.preventDefault(); wrapStep(-1); }
    else if (ev.key === 'Escape') { ev.preventDefault(); closeWrap(); }
  });
  let swipe = null;
  document.addEventListener('touchstart', (ev) => {
    swipe = inStory() && ev.touches.length === 1 && ev.target.closest?.('.st-stage') ? { x: ev.touches[0].clientX, y: ev.touches[0].clientY } : null;
  }, { passive: true });
  document.addEventListener('touchend', (ev) => {
    const s0 = swipe;
    swipe = null;
    if (!s0 || !inStory() || !ev.changedTouches.length) return;
    const dx = ev.changedTouches[0].clientX - s0.x;
    const dy = ev.changedTouches[0].clientY - s0.y;
    if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy) * 1.5) wrapStep(dx < 0 ? 1 : -1);
    else if (dy >= 90 && dy > Math.abs(dx) * 1.5) closeWrap();
  }, { passive: true });
  document.addEventListener('touchcancel', () => { swipe = null; }, { passive: true });

  // ---------- start ----------
  // The career the store found: this device's copy at once (when there is one), then what the
  // account confirms, usually the same career. When it is, the open screen and any form being
  // filled in stay as they are.
  function applyLoaded(res, hot = {}) {
    if (res.note === 'replaced') app.ui.notice = 'Changes made on this device while your account could not be reached were not applied: the career in your account had been replaced on another device, and that career is showing now.';
    else if (res.note === 'deleted') app.ui.notice = 'This career was deleted on another device, so it is gone from here too.';
    let loaded = null;
    let world = null;
    if (res.state?.player) {
      try {
        loaded = migrate({ ...res.state, sample: false });
        world = buildWorld(loaded);
      } catch (e) {
        console.error(e);
        // Keep the saved data untouched and say so, rather than leave a blank page.
        loaded = null;
        app.ui.loadError = 'Your saved career could not be opened, so the sample is showing. Your saved data has not been changed: restore a backup from Career, or start a new career to replace it.';
      }
    }
    if (loaded) {
      const same = !app.state.sample && String(app.state.seed) === String(loaded.seed);
      app.state = loaded;
      app.world = world;
      app.pv = undefined;
      lastGood = JSON.stringify(loaded);
      app.ui.loadError = null;
      app.ui.startOwn = false;
      if (!same) {
        resetDrafts();
        if (hot.drafts) app.drafts = { ...app.drafts, ...hot.drafts };
      }
      if (res.unsaved) store.save(app.state);
    } else if (!app.state.sample && (res.sure || app.ui.loadError)) {
      // The career that was showing is not in the account any more, or could not be opened.
      app.state = sampleState();
      rebuild();
      resetDrafts();
    }
    render();
  }

  // The platform's Share, Comment and "who is here" controls, drawn in the header. Each shows
  // only while the platform offers it.
  async function wirePlatformControls() {
    let ui = null;
    try { ui = await window.claude?.use?.('ui'); } catch { ui = null; }
    if (!ui) return;
    const wire = async (kind, id, fallback, toggle) => {
      const btn = document.getElementById(id);
      if (!btn || typeof ui[kind] !== 'function') return;
      let s = null;
      let ctl = null;
      try {
        ctl = await ui[kind]({
          at: btn,
          change(state) {
            s = state;
            btn.hidden = !state;
            if (!state) return;
            btn.setAttribute('aria-label', state.label || fallback);
            btn.title = state.disabled || state.description || state.label || fallback;
            btn.setAttribute(toggle ? 'aria-pressed' : 'aria-expanded', String(!!state.open));
            btn.setAttribute('aria-disabled', String(!!state.disabled));
            btn.classList.toggle('dot', !!state.badge);
            const count = btn.querySelector('.count');
            if (count) count.textContent = state.total > 1 ? String(state.total) : '';
          },
        });
      } catch {
        btn.hidden = true;
        return;
      }
      btn.addEventListener('click', () => { if (s && !s.disabled) ctl.set({ open: !s.open }).catch(() => {}); });
    };
    wire('people', 'people-btn', 'People here', false);
    wire('comment', 'comment-btn', 'Comment', true);
    wire('share', 'share-btn', 'Share', false);
  }

  function start(hot = {}) {
    const t = location.hash.slice(1);
    if (hot.ui) Object.assign(app.ui, hot.ui, { open: new Set(hot.ui.open || []), newBadges: new Set(Array.isArray(hot.ui.newBadges) ? hot.ui.newBadges : []) });
    if (TABS.includes(t)) app.ui.tab = t;
    app.state = sampleState();
    rebuild();
    resetDrafts();
    if (hot.drafts) app.drafts = { ...app.drafts, ...hot.drafts };
    // The sample shows only if no career has turned up after a moment, so a returning player
    // does not see it flash past.
    let drawn = false;
    const fallback = setTimeout(() => { if (!drawn) { drawn = true; render(); } }, 1200);
    let first = true;
    store.load((res) => {
      clearTimeout(fallback);
      drawn = true;
      applyLoaded(res, first ? hot : {});
      first = false;
    });
    // Draws again only once something is on screen, so the sample never shows ahead of the career.
    window.claude?.use?.('downloads').then((d) => { app.caps.downloads = !!d; if (drawn && ['career', 'wrapped'].includes(app.ui.tab)) render(); }).catch(() => {});
    app.ai.start();
    wirePlatformControls();
  }
  window.claude?.hot?.snapshot?.(() => ({ ui: { ...app.ui, open: [...app.ui.open], newBadges: [...app.ui.newBadges] }, drafts: app.drafts }));
  if (window.claude?.hot?.ready) window.claude.hot.ready(start);
  else start(window.claude?.hot?.data ?? {});
}
