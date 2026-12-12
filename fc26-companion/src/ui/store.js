// Where the career is kept.
//
// In the published page: the viewer's own private space in the artifact's database
// (data/users/<id>), which nobody else can read, the artifact's owner included. This device keeps
// a copy as well, so the career shows at once, and a change made while the account cannot be
// reached is kept here and saved once it answers. Nothing is ever written on top of a read the
// store has not confirmed. Without an account (the page opened as a file, signed out, or an
// access level that cannot save): this browser's storage, which can be cleared, so the Career
// screen always offers a backup copy.
//
// The private space holds one small collection per season, so every read stays well inside what
// the store reads whole, however long the career runs:
//   career                              player, club, settings, order of entries
//   s~<career>~2026-27                  a marker for each season that has entries
//   s~<career>~2026-27/items/m~<id>     a match; e~ an event, p~ a post, c~ the answers to one interview,
//                                       r~ a reply on social media, f~ a game on the calendar
// <career> is the career's own number, so two careers never mix. Deleting everything leaves a
// small "deleted" note in place of the career, so a copy on another device cannot bring it back.

import { seasonOf } from '../engine/career.js';

const LS_KEY = 'fc26-companion:career:v1'; // a career kept without an account
const recKey = (id) => `fc26-companion:account:v1:${id}`; // this device's copy of an account's career
// How long to wait before saying so, and between attempts; tests pass shorter ones.
const TIMING = { slow: 10000, readLimit: 15000, writeSlow: 15000, firstRetry: 2000, maxRetry: 60000, writePause: 500, retryLater: 15000, maxRetryLater: 120000 };
const MAX_BODY = 250000;
const HALT = ['revoked', 'not_granted', 'capability_disabled', 'capability_removed'];
const FINAL = ['invalid_argument', 'transform_error', 'quota_exceeded', 'resource_exhausted', ...HALT];

// JSON with object keys in order, so equal documents compare equal however the store orders them.
export const canon = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x)
  ? Object.fromEntries(Object.keys(x).sort().map((key) => [key, x[key]])) : x));
const okId = (id) => String(id).replace(/[^A-Za-z0-9_\-.:@+]/g, '_').slice(0, 180);
export const cidOf = (state) => String(state?.seed ?? '').replace(/[^A-Za-z0-9]/g, '').slice(0, 40) || '0';
const seasonKey = (date) => (/^\d{4}-\d{2}-\d{2}$/.test(String(date || '')) ? seasonOf(String(date)) : 'undated');
const isItem = (p) => p.includes('/items/');
const isMarker = (p) => p.startsWith('s~') && !isItem(p);
const cidOfPath = (p) => (p.startsWith('s~') ? p.split('~')[1] : null);
const careerCid = (docs) => {
  const j = docs.get('career');
  if (!j) return null;
  const c = JSON.parse(j);
  return c.deleted ? null : c.cid;
};

// The career as documents: relative path -> canonical JSON.
export function toDocs(state) {
  const cid = cidOf(state);
  const docs = new Map();
  docs.set('career', canon({
    cid, version: state.version, seed: state.seed, createdAt: state.createdAt, player: state.player, club: state.club,
    settings: state.settings || {},
    order: { m: state.matches.map((x) => x.id), e: state.events.map((x) => x.id), p: (state.posts || []).map((x) => x.id), r: (state.replies || []).map((x) => x.id), f: (state.fixtures || []).map((x) => x.id) },
  }));
  const seasonOfEntry = new Map();
  const put = (season, id, body) => {
    const marker = `s~${cid}~${season}`;
    if (!docs.has(marker)) docs.set(marker, canon({ cid, season }));
    docs.set(`${marker}/items/${id}`, canon(body));
  };
  for (const m of state.matches) { const s = seasonKey(m.date); seasonOfEntry.set(m.id, s); put(s, `m~${okId(m.id)}`, m); }
  for (const e of state.events) { const s = seasonKey(e.date); seasonOfEntry.set(e.id, s); put(s, `e~${okId(e.id)}`, e); }
  // Posts, replies and an interview's answers ("<game id>:<interview>") go with their game.
  for (const p of state.posts || []) put(seasonOfEntry.get(p.ref) || 'undated', `p~${okId(p.id)}`, p);
  for (const r of state.replies || []) put(seasonOfEntry.get(r.ref) || 'undated', `r~${okId(r.id)}`, r);
  for (const [k, v] of Object.entries(state.choices || {})) put(seasonOfEntry.get(String(k).split(':')[0]) || 'undated', `c~${okId(k)}`, { key: k, v });
  // A game on the calendar goes with the season it is played in.
  for (const f of state.fixtures || []) put(seasonKey(f.date), `f~${okId(f.id)}`, f);
  return docs;
}

// The career back from its documents; null when there is none (or it was deleted).
export function fromDocs(docs) {
  const raw = docs.get('career');
  if (!raw) return null;
  const core = JSON.parse(raw);
  if (core.deleted) return null;
  const prefix = `s~${core.cid}~`;
  const items = [];
  for (const [p, j] of docs) if (p.startsWith(prefix) && isItem(p)) items.push([p.slice(p.lastIndexOf('/') + 1), j]);
  const pick = (kind, order) => {
    const pos = new Map((Array.isArray(order) ? order : []).map((id, i) => [id, i]));
    return items.filter(([id]) => id.startsWith(kind)).map(([, j]) => JSON.parse(j))
      .sort((a, b) => (pos.get(a.id) ?? 1e9) - (pos.get(b.id) ?? 1e9));
  };
  const choices = {};
  for (const [id, j] of items) {
    if (!id.startsWith('c~')) continue;
    const d = JSON.parse(j);
    if (d.key) choices[d.key] = d.v;
  }
  const { order, cid, ...rest } = core;
  return { ...rest, matches: pick('m~', order?.m), events: pick('e~', order?.e), posts: pick('p~', order?.p), replies: pick('r~', order?.r), fixtures: pick('f~', order?.f), choices };
}

// What to write (path -> JSON) and delete (path -> null) to turn `base` into `docs`. Deletes only
// entries of this career (another device may still use a marker), and everything of `retired`, a
// career this device has just replaced.
export function diffDocs(base, docs, retired = null) {
  const ops = new Map();
  for (const [p, j] of docs) if (base.get(p) !== j) ops.set(p, j);
  const cid = careerCid(docs);
  for (const p of base.keys()) {
    if (docs.has(p)) continue;
    const c = cidOfPath(p);
    if (c && c === retired) ops.set(p, null);
    else if (c && c === cid && isItem(p)) ops.set(p, null);
  }
  return ops;
}

export function applyOps(base, ops) {
  const out = new Map(base);
  for (const [p, j] of ops) if (j == null) out.delete(p); else out.set(p, j);
  return out;
}

// The career first, so entries never exist without it; then season markers, then entries, then deletions.
const rank = ([p, j]) => (j == null ? (isItem(p) ? 3 : 4) : p === 'career' ? 0 : isItem(p) ? 2 : 1);
const ordered = (ops) => [...ops].sort((a, b) => rank(a) - rank(b));

// This device's storage (localStorage, unless a test passes its own). Reading it can throw in a
// sandboxed frame, so every use is guarded.
function deviceStorage(given) {
  const s = () => given ?? globalThis.localStorage;
  const self = {
    ok() {
      try { s().setItem(`${LS_KEY}:probe`, '1'); s().removeItem(`${LS_KEY}:probe`); return true; } catch { return false; }
    },
    get(k) {
      try { return JSON.parse(s().getItem(k) || 'null'); } catch { return null; }
    },
    // A copy that cannot be written whole is removed, so a stale one is never taken for the latest.
    set(k, v) {
      try { s().setItem(k, JSON.stringify(v)); return true; } catch { self.del(k); return false; }
    },
    del(k) {
      try { s().removeItem(k); } catch { /* nothing kept */ }
    },
  };
  return self;
}

const timed = (p, ms) => new Promise((resolve, reject) => {
  const t = setTimeout(() => resolve(null), ms);
  Promise.resolve(p).then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
});
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const MSG = {
  connecting: 'Opening your saved career is taking longer than usual…',
  opening: 'Opening your saved career…',
  account: 'Saved privately in your Claude account.',
  empty: 'Nothing saved yet. Your career will be saved privately in your Claude account.',
  moved: 'Your career is now saved privately in your Claude account.',
  saving: 'Saving…',
  stillSaving: 'Still saving: waiting for the connection. The change is kept on this device.',
  slowCopy: 'Your saved career cannot be reached right now, so the copy on this device is showing. Changes are kept here and saved to your account once it answers.',
  slow: 'Your saved career cannot be reached right now. This page keeps trying.',
  lostHere: 'Your saved career cannot be reached on this page. Changes are kept on this device and saved to your account the next time you open the page.',
  keptHere: 'Kept on this device for now. It will be saved to your account once it answers.',
  retry: 'Not saved to your account yet: the connection failed. The change is kept on this device and saving will try again.',
  full: 'Your account storage for this page is full. Copy a backup, then delete old entries.',
  tooBig: 'One entry could not be saved to your account. Copy a backup from the Career screen.',
  halted: 'Saving to your account stopped working on this page. Your changes are kept on this device and saved the next time you open the page.',
  refused: 'Your access to this page does not include saving to your account, so your career is kept in this browser only. Copy a backup from the Career screen now and then.',
  clearFailed: 'Deleting did not finish, so part of your career may still be saved. Try again.',
  browser: 'Saved in this browser only. Copy a backup from the Career screen now and then.',
  memory: 'This view cannot save. Copy a backup from the Career screen before you leave.',
  notSaved: 'Not saved: this view cannot keep data. Copy a backup from the Career screen.',
};

// opts (for tests): timing, storage, claude (the platform's window.claude), events (window), document.
export function createStore(onStatus = () => {}, opts = {}) {
  const T = { ...TIMING, ...opts.timing };
  const ls = deviceStorage(opts.storage);
  const events = opts.events ?? (typeof window !== 'undefined' ? window : null);
  const doc = opts.document ?? (typeof document !== 'undefined' ? document : null);
  let db = null;
  let base = '';
  let uid = null;
  let mode = 'starting'; // then 'waiting', 'account', 'browser' or 'memory'
  let confirmed = new Map(); // the account as last confirmed: path -> JSON
  let latest = null; // the career as it stands on this device
  let shown = new Map(); // while waiting: the documents of the copy the page opened with
  let carried = new Map(); // while waiting: changes from an earlier visit not yet in the account
  let localOnly = false; // this device's career has never reached the account (saving was refused)
  let halted = false;
  let closed = false;
  let moveBrowserCareer = false;
  let announce = false;
  let chain = Promise.resolve();
  let queued = false;
  let retryTimer = null;
  let retryDelay = 0;
  let wake = null;
  let onResult = () => {};
  const status = (text, kind = 'ok') => onStatus({ mode, text, kind });
  const tell = (res) => {
    try { onResult(res); } catch (e) { console.error(e); }
  };
  const ref = (p) => db.doc(`${base}/${p}`);

  function retiredCid(docs) {
    const was = careerCid(confirmed);
    return was && was !== careerCid(docs) ? was : null;
  }
  // What this device has that the account does not.
  function pendingOps(docs = latest ? toDocs(latest) : null) {
    if (!docs) return new Map();
    if (mode === 'account') return diffDocs(confirmed, docs, retiredCid(docs));
    const ops = new Map(carried);
    for (const [p, j] of diffDocs(shown, docs)) ops.set(p, j);
    return ops;
  }
  function persist(clean = false) {
    if (!uid) { if (latest) ls.set(LS_KEY, latest); return; }
    if (!latest) { ls.del(recKey(uid)); return; }
    ls.set(recKey(uid), { v: 1, state: latest, ops: localOnly || clean ? [] : [...pendingOps()], local: localOnly });
  }

  async function connect() {
    const cl = opts.claude ?? (typeof window !== 'undefined' ? window.claude : null);
    if (!cl?.use) return null;
    const slow = setTimeout(() => status(MSG.connecting, 'wait'), T.slow);
    try {
      const [d, user] = await Promise.all([cl.use('db'), cl.use('user')]);
      if (!d || !user) return null;
      const [id, canWrite] = await Promise.all([user.id(), typeof user.can === 'function' ? user.can('data.write') : null]);
      return id ? { db: d, id, canWrite } : null;
    } catch {
      return null;
    } finally {
      clearTimeout(slow);
    }
  }

  // Everything this page needs from the private space, confirmed by the store; null if it is not.
  async function readAccount(all = false) {
    const top = await timed(db.collection(base).get(), T.readLimit);
    if (!top || top.metadata?.fromCache) return null;
    const A = new Map();
    for (const d of top.docs) if (d.exists) A.set(d.id, canon(d.data()));
    const want = new Set([careerCid(A), latest ? cidOf(latest) : null].filter(Boolean));
    const seasons = [...A.keys()].filter((p) => isMarker(p) && (all || want.has(cidOfPath(p))));
    const reads = await timed(Promise.all(seasons.map((s) => db.collection(`${base}/${s}/items`).get())), T.readLimit);
    if (!reads || reads.some((r) => r.metadata?.fromCache)) return null;
    reads.forEach((r, i) => { for (const d of r.docs) if (d.exists) A.set(`${seasons[i]}/items/${d.id}`, canon(d.data())); });
    return A;
  }

  const pause = (ms) => new Promise((resolve) => {
    const done = () => { clearTimeout(t); if (wake === done) wake = null; resolve(); };
    const t = setTimeout(done, ms);
    wake = done;
  });
  function nudge() {
    if (wake) wake();
    if (mode === 'account' && !halted && !closed && retryTimer) { clearTimeout(retryTimer); retryTimer = null; kick(); }
  }
  if (typeof events?.addEventListener === 'function') events.addEventListener('online', nudge);
  if (typeof doc?.addEventListener === 'function') doc.addEventListener('visibilitychange', () => { if (!doc.hidden) nudge(); });

  // Keeps asking until the store answers in full; the page works from this device's copy meanwhile.
  async function readLoop() {
    let delay = T.firstRetry;
    const slow = setTimeout(() => { if (mode === 'waiting' && !closed) status(latest ? MSG.slowCopy : MSG.slow, 'wait'); }, T.slow);
    try {
      while (mode === 'waiting' && !closed) {
        let A = null;
        try {
          A = await readAccount();
        } catch (e) {
          if ((FINAL.includes(e?.code) && e.code !== 'resource_exhausted') || e instanceof TypeError) {
            status(MSG.lostHere, 'wait');
            return;
          }
        }
        if (closed) return;
        if (A) { settle(A); return; }
        await pause(delay * (1 + Math.random() / 2));
        delay = Math.min(delay * 2, T.maxRetry);
      }
    } finally {
      clearTimeout(slow);
    }
  }

  // The account has answered: decide which career to show, with this device's unsaved changes.
  function settle(A) {
    const acct = A.has('career') ? JSON.parse(A.get('career')) : null;
    const local = latest;
    const ops = local && !localOnly ? pendingOps() : new Map();
    const changed = !!local && (localOnly || ops.size > 0);
    let state = null;
    let unsaved = false;
    let note = '';
    if (acct && !acct.deleted) {
      if (changed && cidOf(local) === acct.cid) {
        state = fromDocs(applyOps(A, localOnly ? diffDocs(A, toDocs(local)) : ops));
        unsaved = true;
      } else {
        state = fromDocs(A);
        if (changed) note = 'replaced';
      }
    } else if (acct?.deleted) {
      // Deleted on purpose: a copy kept on this device does not bring it back.
      if (local) note = 'deleted';
    } else if (local) {
      // Nothing in the account (never saved, or lost): this device's career is saved to it.
      state = local;
      unsaved = true;
      announce = true;
    } else {
      const kept = ls.get(LS_KEY);
      if (kept?.player && !kept.sample && Array.isArray(kept.matches)) {
        // A career kept in this browser before the account could be used moves across once.
        state = kept;
        unsaved = true;
        moveBrowserCareer = true;
        announce = true;
      }
    }
    mode = 'account';
    confirmed = A;
    latest = state;
    localOnly = false;
    shown = new Map();
    carried = new Map();
    persist();
    status(state ? MSG.account : MSG.empty);
    tell({ state, unsaved, sure: true, note });
  }

  // Calls `cb` with { state, unsaved, sure, note } once or twice: at once with this device's copy
  // (sure: false) when there is one, then with the career the account confirms.
  async function load(cb) {
    if (cb) onResult = cb;
    const conn = await connect();
    if (!conn) {
      mode = ls.ok() ? 'browser' : 'memory';
      latest = ls.get(LS_KEY);
      status(mode === 'browser' ? MSG.browser : MSG.memory, mode === 'browser' ? 'warn' : 'error');
      tell({ state: latest, sure: true });
      return;
    }
    db = conn.db;
    uid = conn.id;
    base = `data/users/${uid}`;
    const rec = ls.get(recKey(uid));
    const copy = rec?.state?.player && Array.isArray(rec.state.matches) ? rec.state : null;
    if (conn.canWrite === false) {
      mode = ls.ok() ? 'browser' : 'memory';
      latest = copy;
      localOnly = true;
      status(MSG.refused, 'warn');
      tell({ state: latest, sure: true });
      return;
    }
    mode = 'waiting';
    latest = copy;
    localOnly = !!rec?.local;
    shown = latest ? toDocs(latest) : new Map();
    carried = new Map(Array.isArray(rec?.ops) ? rec.ops.filter((o) => Array.isArray(o) && typeof o[0] === 'string') : []);
    status(MSG.opening, 'busy');
    if (latest) tell({ state: latest, sure: false });
    await readLoop();
  }

  // One write, waited for in full (an abandoned write could land after a newer one). A transient
  // failure is tried once more after a short random pause.
  async function write(p, j) {
    if (j != null && j.length > MAX_BODY) throw Object.assign(new Error('too large'), { code: 'too_large' });
    const run = () => (j == null ? ref(p).delete() : ref(p).set(JSON.parse(j)));
    const slow = setTimeout(() => status(MSG.stillSaving, 'busy'), T.writeSlow);
    try {
      try {
        await run();
      } catch (e) {
        if (FINAL.includes(e?.code) || e instanceof TypeError) throw e;
        await sleep(T.writePause * (1 + Math.random() * 2));
        await run();
      }
    } finally {
      clearTimeout(slow);
    }
  }

  function refuse() {
    // A well-formed write was refused: this access level cannot save to the account.
    mode = ls.ok() ? 'browser' : 'memory';
    localOnly = true;
    persist();
    status(MSG.refused, 'warn');
  }
  function failed(e) {
    if (closed) return;
    const code = e?.code;
    if (code === 'invalid_argument' || code === 'transform_error') { refuse(); return; }
    if (HALT.includes(code)) { halted = true; persist(); status(MSG.halted, 'error'); return; }
    persist();
    status(MSG.retry, 'error');
    retryDelay = Math.min(retryDelay ? retryDelay * 2 : T.retryLater, T.maxRetryLater);
    retryTimer = setTimeout(() => { retryTimer = null; kick(); }, retryDelay * (1 + Math.random() / 5));
  }

  // Writes what differs between this device's career and the account, one write at a time. A
  // burst of changes becomes one pass.
  async function flush() {
    queued = false;
    if (mode !== 'account' || halted || closed || !latest) return;
    if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
    const docs = toDocs(latest);
    const ops = ordered(diffDocs(confirmed, docs, retiredCid(docs)));
    let problem = '';
    if (ops.length) status(MSG.saving, 'busy');
    for (const [p, j] of ops) {
      try {
        await write(p, j);
      } catch (e) {
        if (closed) return;
        // A full store still takes deletions and changes to existing documents: carry on with those.
        if (e?.code === 'quota_exceeded' || e?.code === 'too_large' || e instanceof TypeError) {
          problem = problem || (e?.code === 'quota_exceeded' ? MSG.full : MSG.tooBig);
          continue;
        }
        failed(e);
        return;
      }
      if (j == null) confirmed.delete(p); else confirmed.set(p, j);
    }
    if (problem) { persist(); status(problem, 'error'); return; }
    if (queued) return;
    retryDelay = 0;
    if (moveBrowserCareer) { ls.del(LS_KEY); moveBrowserCareer = false; }
    persist(true);
    status(announce ? MSG.moved : MSG.account);
    announce = false;
  }
  function kick() {
    if (!queued) {
      queued = true;
      chain = chain.then(flush).catch(() => {});
    }
    return chain;
  }

  function save(state) {
    latest = state;
    if (mode === 'starting') return Promise.resolve();
    persist();
    if (mode === 'browser' || mode === 'memory') {
      if (mode === 'memory') status(MSG.notSaved, 'error');
      return Promise.resolve();
    }
    if (mode === 'waiting') { status(MSG.keptHere, 'wait'); return Promise.resolve(); }
    if (halted) { status(MSG.halted, 'error'); return Promise.resolve(); }
    return kick();
  }

  // Deletes the career everywhere it is kept. Refused (false) while the account has not answered,
  // since what it holds cannot be known yet, and when saving has stopped working on this page. The
  // account is read afresh first, so entries saved from another device go too; a small "deleted"
  // note takes the career's place.
  async function clear() {
    if (mode === 'starting' || mode === 'waiting' || (mode === 'account' && halted)) return false;
    latest = null;
    ls.del(LS_KEY);
    if (uid) ls.del(recKey(uid));
    if (mode !== 'account') return true;
    const run = chain.then(async () => {
      let A = null;
      try { A = await readAccount(true); } catch { A = null; }
      if (!A) { status(MSG.clearFailed, 'error'); return false; }
      const doomed = [...A.keys()].filter((p) => p !== 'career').sort((a, b) => Number(isItem(b)) - Number(isItem(a)));
      try {
        for (const p of doomed) { await write(p, null); A.delete(p); }
        const note = canon({ deleted: true, at: new Date().toISOString().slice(0, 10) });
        await write('career', note);
        A.set('career', note);
        confirmed = A;
        status(MSG.empty);
        return true;
      } catch {
        confirmed = A;
        status(MSG.clearFailed, 'error');
        return false;
      }
    });
    chain = run.then(() => {}, () => {});
    return run;
  }

  // Stops this page's waiting and retrying (a page being left, or a test's device put away).
  function close() {
    closed = true;
    if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
    if (wake) wake();
  }

  return {
    load,
    save,
    clear,
    close,
    get mode() { return mode; },
    // Starting, restoring or deleting a career waits until the account has answered.
    get ready() { return mode !== 'starting' && mode !== 'waiting'; },
  };
}
