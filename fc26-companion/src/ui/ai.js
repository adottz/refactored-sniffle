// Asking Claude from the page, through the platform's "sample" capability: reading the game's
// post-match screens into the match form, reading fixture lists onto the calendar, live
// interviews answered in the player's own words, and reading the player's replies on social
// media (with the fans' answers to them).
// Every call is made on a tap and spends the viewer's own Claude usage; the first one asks the
// viewer to allow it. Pictures go to Claude only when the owner taps Read, and are never saved.
//
// What can survive a reload of the page lives in app.drafts.live and app.ui.reading (plain data);
// what cannot (pictures, the controllers that stop a call) lives here.
import { screenshotPrompt, applyReading, interviewTurns, parseLiveReply, spareAsk, wrapPrompt, liveRecord, planFor, replyPrompt, replyResult, fixturesPrompt, readFixtures } from '../engine/ai.js';
import { readReply, cleanFanLine } from '../engine/threads.js';
import { REG } from '../engine/registry.js';

// Answers that turn Claude off for the rest of this visit. The page never asks again.
const HIDE = new Set(['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed']);
const said = (x) => String(x ?? '').replace(/\s+/g, ' ').trim();

// What went wrong, in words for the owner. '' when there is nothing to say (they pressed Stop).
export function problemText(e, task) {
  const code = e?.code;
  if (code === 'cancelled') return '';
  if (code === 'rate_limited') {
    return e.reason === 'usage_limit'
      ? 'You have reached your Claude usage limit for now. Try again once it resets.'
      : 'Claude has had too many requests from this page. Wait a minute, then try again.';
  }
  if (code === 'session_expired') return 'Your Claude sign-in has run out. Sign in again, then try again.';
  if (code === 'image_rejected') return 'Claude could not open one of the pictures. Use JPEG, PNG or WebP files under 20 MB, or take the picture again.';
  if (code === 'prompt_too_large') return 'That is too much to send at once. Try fewer pictures.';
  const pictures = task === 'read' || task === 'fixtures';
  if (code === 'refused') return task === 'read' ? 'Claude would not read these pictures. Check they are the game\'s post-match screens.' : task === 'fixtures' ? 'Claude would not read these pictures. Check they show your fixtures.' : task === 'reply' ? 'Claude would not read that reply, so it was judged on this device.' : 'Claude would not go on with this. Try a different answer.';
  if (code === 'empty_completion') return pictures ? 'Claude sent back nothing. Try again with fewer pictures.' : 'Claude sent back nothing.';
  if (code === 'invalid_json') return pictures ? 'Claude\'s reading came back in a form the app cannot use.' : 'Claude\'s write-up came back in a form the app cannot use.';
  if (['invalid_request', 'transform_error', 'queue_overflow'].includes(code)) {
    console.error('Claude request', e);
    return 'The request to Claude could not be sent.';
  }
  return 'Claude could not be reached just now.';
}

// A picture Claude cannot take as it is (another format, or too large): redrawn as a JPEG, at most
// 2400 pixels on its long side, which is still sharper than what Claude is sent.
async function toJpeg(file) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * scale));
  c.height = Math.max(1, Math.round(bmp.height * scale));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close?.();
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('encode'))), 'image/jpeg', 0.9));
}

// hooks: changed() draws the page again; saveLive(id, record) keeps a finished interview;
// focus(id) puts the cursor in a box once the page is drawn; busyText(id, text) updates one line.
export function createAi(app, hooks) {
  const ai = {
    fn: null,        // the platform's sample function, once it has answered
    ready: false,    // whether the platform has answered, with the function or with nothing
    off: '',         // why Claude is off for this visit, once a call has said so
    imagesOff: '',   // why reading pictures is off, once a call has said so
    images: null,    // what pictures this view can send: { maxCount, maxInputBytes, mediaTypes }
    reader: { files: [], urls: [], busy: '', ctl: null, error: '' },    // the post-match screens
    fixReader: { files: [], urls: [], busy: '', ctl: null, error: '' }, // pictures of fixtures
    live: { busy: '', ctl: null, error: '', failed: '', confirm: '' },
    reply: { busy: false, ctl: null, error: '' },
  };

  // Turns the feature off when a call says Claude cannot be used here. True when it did.
  function hide(e) {
    if (e?.code === 'images_unavailable') {
      ai.images = null;
      ai.imagesOff = 'Claude cannot take pictures here, so reading the screens is off. Type the numbers into the form instead.';
      ai.clearFiles();
      return true;
    }
    if (!HIDE.has(e?.code)) return false;
    ai.fn = null;
    ai.off = e.code === 'not_granted'
      ? 'Claude was not allowed for this page, so its features are off for this visit. Everything else works as before.'
      : 'Claude is not available here, so its features are off. Everything else works as before.';
    return true;
  }

  // JSON from Claude. Older viewer apps have no sample.json: the plain answer is read instead.
  async function askJson(input, opts) {
    if (typeof ai.fn.json === 'function') return ai.fn.json(input, opts);
    const { text } = await ai.fn(input, opts);
    const a = text.indexOf('{');
    const b = text.lastIndexOf('}');
    try {
      return JSON.parse(a >= 0 && b > a ? text.slice(a, b + 1) : text);
    } catch {
      throw Object.assign(new Error('unreadable'), { code: 'invalid_json', text });
    }
  }

  ai.start = async () => {
    let fn = null;
    try { fn = await window.claude?.use?.('sample'); } catch { fn = null; }
    ai.ready = true;
    if (typeof fn !== 'function') { hooks.changed(); return; }
    ai.fn = fn;
    try {
      const lim = await fn.limits();
      ai.images = lim?.images && lim.images.maxCount > 0 && Array.isArray(lim.images.mediaTypes) ? lim.images : null;
    } catch {
      ai.images = null;
    }
    hooks.changed();
  };

  // ---------- reading the post-match screens ----------
  ai.canRead = () => !!(ai.fn && ai.images);

  const trayOf = (which) => (which === 'fix' ? ai.fixReader : ai.reader);

  ai.addFiles = async (list, which = 'match') => {
    const r = trayOf(which);
    const lim = ai.images;
    if (!lim) return;
    const picked = [...(list || [])].filter((f) => f && f.size);
    const room = Math.max(0, lim.maxCount - r.files.length);
    const notes = [];
    for (const f of picked.slice(0, room)) {
      const name = f.name ? `“${f.name}”` : 'A picture';
      let blob = f;
      if (!lim.mediaTypes.includes(f.type) || f.size > lim.maxInputBytes) {
        try { blob = await toJpeg(f); } catch { blob = null; }
        if (!blob) { notes.push(`${name} could not be opened here. Use a JPEG or PNG.`); continue; }
      }
      if (blob.size > lim.maxInputBytes) { notes.push(`${name} is too large to send.`); continue; }
      r.files.push(blob);
      r.urls.push(URL.createObjectURL(blob));
    }
    if (picked.length > room) notes.push(`Claude reads up to ${lim.maxCount} pictures at a time, so ${picked.length - room === 1 ? 'one was' : `${picked.length - room} were`} left out.`);
    r.error = notes.join(' ');
    hooks.changed();
  };

  ai.removeFile = (i, which = 'match') => {
    const r = trayOf(which);
    if (r.busy || !r.files[i]) return;
    URL.revokeObjectURL(r.urls[i]);
    r.files.splice(i, 1);
    r.urls.splice(i, 1);
    r.error = '';
    hooks.changed();
  };

  ai.clearFiles = (which = 'match') => {
    const r = trayOf(which);
    r.ctl?.abort();
    r.urls.forEach((u) => URL.revokeObjectURL(u));
    Object.assign(r, { files: [], urls: [], error: '' });
  };

  ai.read = async (again = false) => {
    const r = ai.reader;
    if (!ai.canRead() || !r.files.length || r.busy) return;
    const d = app.drafts.match;
    const which = d.id || '';
    const ctl = new AbortController();
    Object.assign(r, { busy: 'thinking', ctl, error: '' });
    hooks.changed();
    try {
      // The same pictures read again within five minutes are answered from the last reading,
      // unless the owner asks for a fresh one.
      const reading = await askJson(screenshotPrompt(app.state, d.date, d.comp), {
        images: r.files,
        signal: ctl.signal,
        modelTier: 'default',
        cache: again ? { gcTime: 300000, refresh: true } : { gcTime: 300000 },
        onText: () => {
          if (r.busy !== 'thinking') return;
          r.busy = 'writing';
          hooks.busyText('read-busy', 'Writing down what the screens show…');
        },
      });
      if ((app.drafts.match.id || '') !== which) {
        r.error = 'The form moved to another match while Claude was reading, so nothing was filled in.';
        return;
      }
      const out = applyReading(reading, app.state, app.drafts.match);
      app.drafts.match = out.draft;
      app.ui.reading = { filled: out.filled, missing: out.missing, warnings: out.warnings };
      if (out.draft.stats || out.draft.team || out.draft.extra) app.ui.open.add('f-more');
      hooks.scrollTo('reading');
    } catch (e) {
      if (!hide(e)) r.error = problemText(e, 'read');
    } finally {
      r.busy = '';
      r.ctl = null;
      hooks.changed();
    }
  };

  ai.stopRead = (which = 'match') => trayOf(which).ctl?.abort();

  // ---------- reading fixtures onto the calendar ----------
  // Nothing goes on the calendar here: the games wait in app.ui.fixReading for the owner to check.
  ai.readFixtures = async (again = false) => {
    const r = ai.fixReader;
    if (!ai.canRead() || !r.files.length || r.busy) return;
    const season = app.drafts.fixread?.season || '';
    const ctl = new AbortController();
    Object.assign(r, { busy: 'thinking', ctl, error: '' });
    hooks.changed();
    try {
      const reading = await askJson(fixturesPrompt(app.state, season), {
        images: r.files,
        signal: ctl.signal,
        modelTier: 'default',
        cache: again ? { gcTime: 300000, refresh: true } : { gcTime: 300000 },
        onText: () => {
          if (r.busy !== 'thinking') return;
          r.busy = 'writing';
          hooks.busyText('fixread-busy', 'Writing down the games…');
        },
      });
      const out = readFixtures(reading, app.state, season);
      app.ui.fixReading = { season, items: out.fixtures, warnings: out.warnings };
      hooks.scrollTo('fix-reading');
    } catch (e) {
      if (!hide(e)) r.error = problemText(e, 'fixtures');
    } finally {
      r.busy = '';
      r.ctl = null;
      hooks.changed();
    }
  };

  // ---------- live interviews ----------
  // The interview and what the interviewer may know about it, wherever it is on screen.
  function find(id) {
    const history = app.world.bundles.filter((b) => b.kind === 'match').map((b) => b.match);
    const events = app.world.bundles.filter((b) => b.kind === 'event').map((b) => b.event);
    const pv = app.previewData ? app.previewData() : null;
    if (pv?.presser?.id === id) return { iv: pv.presser, ctx: { m: pv.match, v: pv.vars, stories: pv.stories, history, events, fallout: pv.talk } };
    for (const b of app.world.bundles) {
      const iv = b.interviews.find((x) => x.id === id);
      if (iv) return { iv, ctx: { m: b.match, v: b.vars, stories: iv.kind === 'presser' ? b.preStories : b.stories, playerClub: b.playerClub, history, events, fallout: b.talkBefore } };
    }
    return null;
  }
  ai.planFor = (iv) => planFor(iv);
  ai.canLive = () => !!ai.fn;
  const now = () => new Date().toISOString();
  const answeredCount = (s) => s.turns.filter((t) => said(t.a)).length;

  ai.liveStart = (id) => {
    if (!ai.fn || ai.live.busy) return;
    if (app.drafts.live && app.drafts.live.ivId !== id) ai.live.ctl?.abort();
    app.drafts.live = { ivId: id, turns: [], answer: '', end: null };
    Object.assign(ai.live, { error: '', failed: '', confirm: '' });
    ai.ask();
  };

  // The next question: Claude's, checked; one of the interview's own when Claude's cannot be used.
  // Claude may instead end the interview (once it has its minimum of answers), or the club's press
  // officer may step in after an answer.
  ai.ask = async () => {
    const s = app.drafts.live;
    const found = s && find(s.ivId);
    if (!found) { app.drafts.live = null; hooks.changed(); return; }
    if (!ai.fn) return;
    const L = ai.live;
    const ctl = new AbortController();
    Object.assign(L, { busy: 'ask', ctl, error: '', failed: '' });
    hooks.changed();
    let next = null;
    let stop = null;
    try {
      const { text } = await ai.fn(interviewTurns(app.state, found.ctx, found.iv, s.turns), { modelTier: 'quick', cache: false, signal: ctl.signal });
      const r = parseLiveReply(text, found.iv, answeredCount(s));
      if (r.type === 'question') next = { q: r.q, ...(r.by ? { by: r.by } : {}) };
      else if (r.type === 'end') stop = { how: 'natural', line: r.line, ...(r.by ? { by: r.by } : {}) };
      else if (r.type === 'officer') stop = { how: 'officer', line: r.line };
      else next = spareAsk(found.iv, s.turns.length, s.turns.map((t) => t.q));
    } catch (e) {
      // A cancelled interview, or one started since, owns the state now: leave it alone.
      if (L.ctl !== ctl) return;
      if (e?.code === 'cancelled') L.failed = 'stopped';
      else if (!hide(e)) { L.error = problemText(e, 'ask'); L.failed = 'ask'; }
    } finally {
      if (L.ctl === ctl) { L.busy = ''; L.ctl = null; }
    }
    if (app.drafts.live !== s) return;
    if (stop) {
      s.end = stop;
      hooks.changed();
      ai.wrap();
      return;
    }
    if (next) {
      s.turns.push({ ...next, a: '' });
      hooks.focus('live-answer');
    }
    hooks.changed();
  };

  // A planned question in place of Claude's, when Claude cannot be reached.
  ai.usePlanned = () => {
    const s = app.drafts.live;
    const found = s && find(s.ivId);
    if (!found || ai.live.busy) return;
    s.turns.push({ ...spareAsk(found.iv, s.turns.length, s.turns.map((t) => t.q)), a: '' });
    Object.assign(ai.live, { error: '', failed: '' });
    hooks.focus('live-answer');
    hooks.changed();
  };

  ai.send = () => {
    const s = app.drafts.live;
    const found = s && find(s.ivId);
    if (!found || ai.live.busy) return;
    const last = s.turns[s.turns.length - 1];
    const text = said(s.answer).slice(0, 600);
    if (!last || last.a) return;
    if (!text) {
      ai.live.error = 'Type your answer first, or tap Finish to end the interview here.';
      hooks.changed();
      return;
    }
    last.a = text;
    s.answer = '';
    ai.live.error = '';
    // The longest this kind of interview runs: the interviewer wraps it up.
    if (answeredCount(s) >= planFor(found.iv).max) { s.end = { how: 'natural' }; ai.wrap(); }
    else if (!ai.fn) ai.wrap();
    else ai.ask();
  };

  // Walking out on the question in front of you. Asked once to be sure: it makes headlines.
  ai.walkOut = (sure = false) => {
    const s = app.drafts.live;
    const found = s && find(s.ivId);
    if (!found || ai.live.busy) return;
    const last = s.turns[s.turns.length - 1];
    if (!last || last.a) return;
    if (!sure) { ai.live.confirm = 'walkout'; hooks.changed(); return; }
    ai.live.confirm = '';
    s.turns.pop();
    s.answer = '';
    s.end = { how: 'walkout', q: last.q, ...(last.by ? { by: last.by } : {}) };
    // Nothing answered: nothing for Claude to write up. The question is rated by who asked it.
    if (!answeredCount(s)) { hooks.saveLive(s.ivId, liveRecord([], null, now(), s.end, found.iv)); return; }
    ai.wrap();
  };

  // The end: how each answer came across, how loud it was, and how the papers would print it.
  // Kept only once saved.
  ai.wrap = async () => {
    const s = app.drafts.live;
    const found = s && find(s.ivId);
    if (!s || ai.live.busy) return;
    // An answer typed but not sent counts: Finish means "that's my answer, and that's the end".
    const last = s.turns[s.turns.length - 1];
    if (last && !last.a && said(s.answer)) { last.a = said(s.answer).slice(0, 600); s.answer = ''; }
    if (!answeredCount(s)) { ai.cancel(true); return; }
    if (!s.end) s.end = { how: 'player' };
    if (!ai.fn || !found) { ai.live.failed = 'wrap'; hooks.changed(); return; }
    const L = ai.live;
    const ctl = new AbortController();
    Object.assign(L, { busy: 'wrap', ctl, error: '', failed: '', confirm: '' });
    hooks.changed();
    try {
      const wrap = await askJson(wrapPrompt(s.turns, s.end, found.iv), { modelTier: 'default', signal: ctl.signal });
      if (app.drafts.live !== s || L.ctl !== ctl) return;
      L.busy = '';
      L.ctl = null;
      hooks.saveLive(s.ivId, liveRecord(s.turns, wrap, now(), s.end, found.iv));
    } catch (e) {
      if (app.drafts.live !== s || L.ctl !== ctl) return;
      L.failed = 'wrap';
      if (e?.code !== 'cancelled' && !hide(e)) L.error = problemText(e, 'wrap');
    } finally {
      // Only the interview this call belongs to: a cancelled one, or one started since, is left alone.
      if (L.ctl === ctl) {
        L.busy = '';
        L.ctl = null;
        hooks.changed();
      }
    }
  };

  // Saves the answers as typed, with no tone and no heat: when the write-up cannot be done.
  ai.saveAsTyped = () => {
    const s = app.drafts.live;
    const found = s && find(s.ivId);
    if (!s || ai.live.busy) return;
    hooks.saveLive(s.ivId, liveRecord(s.turns, null, now(), s.end || { how: 'player' }, found?.iv || null));
  };

  ai.stopLive = () => ai.live.ctl?.abort();

  // ---------- replies on social media ----------
  // How a reply comes across, and the fans' answers to it: Claude's reading when Claude can be
  // used, the device's own otherwise (or when the call fails). Returns null when it was stopped.
  // ctx: { b, p, comment, text, answers }.
  const realNames = () => [...REG.people.values()].flatMap((x) => [x.name, x.name.split(/\s+/).slice(-1)[0]]).filter((n) => n && n.length >= 4);
  ai.readReply = async (ctx) => {
    const R = ai.reply;
    const names = [app.state.player.name, app.state.player.mediaName, ctx.b?.club?.name, ctx.b?.club?.short, ctx.b?.match?.opponent].filter(Boolean);
    // Answering the rival supporters' own post: talk about "fans" is about them.
    const rival = !ctx.comment && ctx.p?.account?.kind === 'rival';
    const quick = readReply(ctx.text, { names, opp: ctx.b?.match?.opponent || '', rival });
    const mapped = (r) => (rival && r.topic === 'fans' ? { ...r, topic: 'rival' } : r);
    const own = { ...quick, by: 'quick' };
    delete own.unsafe;
    if (!ai.fn) return own;
    const ctl = new AbortController();
    Object.assign(R, { busy: true, ctl, error: '' });
    hooks.changed();
    try {
      const out = await askJson(replyPrompt(app.state, ctx), { modelTier: 'quick', cache: false, signal: ctl.signal });
      const banned = realNames();
      const got = replyResult(out, quick, (x) => cleanFanLine(x, banned), ctx.text);
      return { ...mapped(got), by: 'claude' };
    } catch (e) {
      if (e?.code === 'cancelled') return null;
      if (!hide(e)) R.error = problemText(e, 'reply');
      return own;
    } finally {
      if (R.ctl === ctl) { R.busy = false; R.ctl = null; }
      hooks.changed();
    }
  };
  ai.stopReply = () => ai.reply.ctl?.abort();

  ai.cancel = (sure = false) => {
    const s = app.drafts.live;
    if (!s) return;
    if (!sure && s.turns.some((t) => t.a)) { ai.live.confirm = 'cancel'; hooks.changed(); return; }
    ai.live.ctl?.abort();
    app.drafts.live = null;
    Object.assign(ai.live, { busy: '', ctl: null, error: '', failed: '', confirm: '' });
    hooks.changed();
  };

  return ai;
}
