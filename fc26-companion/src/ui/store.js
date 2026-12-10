// Where the career is kept. In the published artifact: the viewer's own private space in the
// artifact's database (data/users/<id>/), one document per match, event, answer and post, so a
// save never rewrites the whole career. Elsewhere (a local file, signed out): this browser's
// storage, which can be cleared, so the Career screen always offers a backup copy.

const LS_KEY = 'fc26-companion:career:v1';
const TIMEOUT = 10000;
const okId = (id) => String(id).replace(/[^A-Za-z0-9_\-.:@+]/g, '_').slice(0, 180);

const withTimeout = (p, ms = TIMEOUT) => Promise.race([p, new Promise((resolve) => setTimeout(() => resolve('timeout'), ms))]);

function toDocs(state) {
  const docs = new Map();
  docs.set('career', {
    version: state.version, seed: state.seed, createdAt: state.createdAt, player: state.player, club: state.club,
    settings: state.settings || {}, upcoming: state.upcoming || null, sample: !!state.sample,
    order: { m: state.matches.map((x) => x.id), e: state.events.map((x) => x.id), p: (state.posts || []).map((x) => x.id) },
  });
  for (const m of state.matches) docs.set(`m~${okId(m.id)}`, m);
  for (const e of state.events) docs.set(`e~${okId(e.id)}`, e);
  for (const p of state.posts || []) docs.set(`p~${okId(p.id)}`, p);
  for (const [k, v] of Object.entries(state.choices || {})) docs.set(`c~${okId(k)}`, { key: k, v });
  return docs;
}

function fromDocs(list) {
  const by = new Map(list.map((d) => [d.id, d.data]));
  const core = by.get('career');
  if (!core) return null;
  const pick = (prefix, order) => {
    const items = list.filter((d) => d.id.startsWith(prefix)).map((d) => d.data);
    const pos = new Map((order || []).map((id, i) => [id, i]));
    return items.sort((a, b) => (pos.get(a.id) ?? 1e9) - (pos.get(b.id) ?? 1e9));
  };
  const choices = {};
  for (const d of list) if (d.id.startsWith('c~') && d.data?.key) choices[d.data.key] = d.data.v;
  const { order, ...rest } = core;
  return { ...rest, matches: pick('m~', order?.m), events: pick('e~', order?.e), posts: pick('p~', order?.p), choices };
}

export function createStore(onStatus = () => {}) {
  let col = null;
  let mode = 'memory';
  let saved = new Map(); // doc id -> JSON last written
  let chain = Promise.resolve();
  let pending = 0;
  const status = (text, kind = 'ok') => onStatus({ mode, text, kind });

  const lsGet = () => {
    try { return JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch { return null; }
  };
  const lsSet = (state) => {
    try { localStorage.setItem(LS_KEY, JSON.stringify(state)); return true; } catch { return false; }
  };

  async function connect() {
    const cl = typeof window !== 'undefined' ? window.claude : null;
    if (!cl?.use) return false;
    try {
      const db = await withTimeout(cl.use('db'));
      if (!db || db === 'timeout') return false;
      const user = await withTimeout(cl.use('user'));
      const id = user && user !== 'timeout' ? await user.id?.() : null;
      if (!id) return false;
      col = db.collection(`data/users/${id}`);
      return true;
    } catch {
      return false;
    }
  }

  // Returns { state, sure }: sure is false when nothing could be read for certain, so the page
  // must not treat "nothing found" as "nothing saved".
  async function load() {
    if (await connect()) {
      try {
        const snap = await withTimeout(col.get());
        if (snap === 'timeout') {
          mode = 'browser';
          status('Your saved career could not be reached. Reload the page to try again; until then, changes stay in this browser only.', 'warn');
          return { state: lsGet(), sure: false };
        }
        mode = 'account';
        const list = snap.docs.filter((d) => d.exists).map((d) => ({ id: d.id, data: d.data() }));
        saved = new Map(list.map((d) => [d.id, JSON.stringify(d.data)]));
        const state = fromDocs(list);
        if (!state) {
          // A career kept in this browser before the account could be used moves across once.
          const local = lsGet();
          if (local?.player && !local.sample && Array.isArray(local.matches)) {
            status('Your career from this browser is now saved privately in your Claude account.');
            return { state: local, sure: true, unsaved: true };
          }
        }
        status(state ? 'Saved privately in your Claude account.' : 'Nothing saved yet. Your career will be saved privately in your Claude account.');
        return { state, sure: !snap.metadata?.fromCache };
      } catch {
        col = null;
      }
    }
    const state = lsGet();
    let ok = false;
    try { localStorage.setItem(`${LS_KEY}:probe`, '1'); localStorage.removeItem(`${LS_KEY}:probe`); ok = true; } catch { ok = false; }
    mode = ok ? 'browser' : 'memory';
    status(ok ? 'Saved in this browser only. Copy a backup from the Career screen now and then.' : 'This view cannot save. Copy a backup from the Career screen before you leave.', ok ? 'warn' : 'error');
    return { state, sure: true };
  }

  function save(state) {
    lsSet(state);
    if (mode !== 'account' || !col) {
      if (mode === 'memory') status('Not saved: this view cannot keep data. Copy a backup from the Career screen.', 'error');
      return Promise.resolve();
    }
    const docs = toDocs(state);
    const writes = [];
    for (const [id, body] of docs) {
      const json = JSON.stringify(body);
      if (saved.get(id) !== json) writes.push([id, body, json]);
    }
    const removes = [...saved.keys()].filter((id) => !docs.has(id));
    if (!writes.length && !removes.length) return chain;
    pending += 1;
    status('Saving…', 'busy');
    chain = chain.then(async () => {
      try {
        for (const [id, body, json] of writes) {
          await col.doc(id).set(JSON.parse(json));
          saved.set(id, json);
        }
        for (const id of removes) {
          await col.doc(id).delete();
          saved.delete(id);
        }
        pending -= 1;
        if (!pending) status('Saved privately in your Claude account.');
      } catch (e) {
        pending -= 1;
        const code = e?.code;
        status(code === 'quota_exceeded'
          ? 'Your account storage for this page is full. Copy a backup, then delete old entries.'
          : 'Could not save to your account just now. The change is kept in this browser; it will be saved with your next change.', 'error');
      }
    });
    return chain;
  }

  async function clear() {
    try { localStorage.removeItem(LS_KEY); } catch { /* nothing kept */ }
    if (mode === 'account' && col) {
      const ids = [...saved.keys()];
      chain = chain.then(async () => {
        for (const id of ids) {
          try { await col.doc(id).delete(); saved.delete(id); } catch { /* left for next time */ }
        }
      });
      await chain;
    }
  }

  return { load, save, clear, get mode() { return mode; } };
}
