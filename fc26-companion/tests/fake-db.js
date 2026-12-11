// A stand-in for the artifact database, keeping the rules its documentation states: the path
// grammar (documents have an even number of segments, collections an odd one; letters, digits and
// _ - . ~ : @ + only; at most 200 bytes a segment, 16 segments and 1000 bytes a path), bodies that
// are plain objects of at most 256 KiB and 32 levels, each viewer's data/users/<id> space private
// to them, writes refused below the Contributor level (invalid_argument), fields handed back in
// the store's own (sorted) order, and frozen snapshots. Each device gets its own view of the one
// server, which a test can make slow, unconfirmed or failing. Every write is checked for overlap
// with another write to the same document, which the documentation forbids.

const SEG = /^[A-Za-z0-9_\-.~:@+]+$/;

export function checkPath(path, wantDoc) {
  const parts = String(path).split('/');
  if (parts.length > 16 || Buffer.byteLength(path) > 1000) throw new TypeError(`path too long: ${path}`);
  for (const s of parts) {
    if (!SEG.test(s) || s === '.' || s === '..' || Buffer.byteLength(s) > 200) throw new TypeError(`bad segment "${s}" in ${path}`);
  }
  if ((parts.length % 2 === 0) !== wantDoc) throw new TypeError(`${wantDoc ? 'document' : 'collection'} path with ${parts.length} segments: ${path}`);
}

const sorted = (v) => (Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object'
  ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v);
const depth = (v) => (v && typeof v === 'object' ? 1 + Math.max(0, ...Object.values(v).map(depth)) : 0);
const frozen = (v) => {
  if (v && typeof v === 'object') { Object.freeze(v); Object.values(v).forEach(frozen); }
  return v;
};
const tick = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));
const fail = (code) => Object.assign(new Error(code), { code });

export function fakeServer() {
  const docs = new Map(); // full path -> body
  const log = []; // [verb, path, uid]
  const overlaps = [];
  const inflight = new Set();

  function view(uid, { canWrite = true } = {}) {
    // fromCache: true, or a function of the read's number; hang: reads never answer; readError: a
    // code; writeError(path, verb, attempt): a code or null; writeDelay: ms per write; dead: a
    // closed page, whose calls never answer.
    const ctl = { fromCache: false, hang: false, readError: null, writeError: null, writeDelay: 1, dead: false, reads: 0, attempts: new Map() };
    const own = (path) => path === `data/users/${uid}` || path.startsWith(`data/users/${uid}/`);
    const visible = (path) => !path.startsWith('data/users/') || own(path);
    const never = () => new Promise(() => {});
    const snap = (path, body, fromCache) => ({
      id: path.split('/').pop(),
      exists: body !== undefined,
      data: () => (body === undefined ? undefined : frozen(structuredClone(body))),
      metadata: { fromCache, hasPendingWrites: false },
    });

    function doc(path) {
      checkPath(path, true);
      const write = async (verb, body) => {
        if (ctl.dead) return never();
        const n = (ctl.attempts.get(path) || 0) + 1;
        ctl.attempts.set(path, n);
        if (inflight.has(path)) overlaps.push(path);
        inflight.add(path);
        try {
          await tick(ctl.writeDelay);
          const code = ctl.writeError?.(path, verb, n);
          if (code) throw fail(code);
          if (!own(path) || !canWrite) throw fail('invalid_argument');
          if (verb === 'set') {
            if (!body || typeof body !== 'object' || Array.isArray(body)) throw fail('invalid_argument');
            if (Buffer.byteLength(JSON.stringify(body)) > 256 * 1024 || depth(body) > 32) throw fail('invalid_argument');
            docs.set(path, sorted(structuredClone(body)));
          } else {
            docs.delete(path);
          }
          log.push([verb, path, uid]);
        } finally {
          inflight.delete(path);
        }
      };
      return Object.freeze({
        id: path.split('/').pop(),
        path,
        async get() {
          if (ctl.dead || ctl.hang) return never();
          await tick();
          return snap(path, visible(path) ? docs.get(path) : undefined, false);
        },
        set: (body) => write('set', body),
        delete: () => write('delete'),
      });
    }

    function collection(path) {
      checkPath(path, false);
      return Object.freeze({
        path,
        doc: (id) => doc(`${path}/${id}`),
        async get() {
          if (ctl.dead || ctl.hang) return never();
          await tick();
          if (ctl.readError) throw fail(ctl.readError);
          const n = ++ctl.reads;
          const cached = typeof ctl.fromCache === 'function' ? ctl.fromCache(n, path) : ctl.fromCache;
          log.push(['read', path, uid]);
          // An unconfirmed answer here is an empty cache: exactly what must never be taken for
          // "nothing stored".
          const depthOf = path.split('/').length + 1;
          const list = cached ? [] : [...docs.keys()]
            .filter((p) => p.startsWith(`${path}/`) && p.split('/').length === depthOf && visible(p))
            .sort();
          const out = list.map((p) => snap(p, docs.get(p), cached));
          return { docs: out, size: out.length, empty: !out.length, metadata: { fromCache: cached, hasPendingWrites: false }, docChanges: () => [] };
        },
      });
    }

    return { api: Object.freeze({ doc, collection }), ctl };
  }

  // Paths in one viewer's space, relative to it.
  const paths = (uid) => [...docs.keys()].filter((p) => p.startsWith(`data/users/${uid}/`)).map((p) => p.slice(`data/users/${uid}/`.length)).sort();
  const body = (uid, rel) => docs.get(`data/users/${uid}/${rel}`);
  const writes = (uid) => log.filter(([v, , u]) => v !== 'read' && u === uid);
  return { docs, log, overlaps, view, paths, body, writes };
}

// localStorage as a Map; `limit` makes large values fail as a full storage does.
export function memoryStorage(limit = Infinity) {
  const m = new Map();
  return {
    m,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem(k, v) {
      const s = String(v);
      if (s.length > limit) throw new Error('QuotaExceededError');
      m.set(k, s);
    },
    removeItem: (k) => { m.delete(k); },
  };
}

// One person's device: its own storage and its own view of the server. `can` is what the user
// capability says about writing (true, false or null for "not told").
export function device(server, { uid = 'u_owner', canWrite = true, can, storage = memoryStorage(), db = true, user = true } = {}) {
  const listeners = {};
  const dev = {
    uid,
    storage,
    views: [],
    events: { addEventListener: (t, f) => { (listeners[t] ||= []).push(f); } },
    online: () => (listeners.online || []).forEach((f) => f()),
  };
  // Each page load gets a fresh view (a fresh connection), as a reopened page would.
  dev.claude = () => {
    const v = server.view(uid, { canWrite });
    dev.views.push(v);
    dev.ctl = v.ctl;
    return {
      use: async (name) => {
        if (name === 'db') return db ? v.api : null;
        if (name === 'user') return user ? { id: async () => uid, can: async (n) => (n === 'data.write' ? (can === undefined ? canWrite : can) : false) } : null;
        return null;
      },
    };
  };
  return dev;
}

export { tick };
