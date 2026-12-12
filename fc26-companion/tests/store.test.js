// The store that keeps the career, against a stand-in for the artifact database (tests/fake-db.js)
// that keeps the documented rules. Each test is one person's device, or two devices on one account.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore, toDocs, fromDocs, diffDocs, canon, cidOf, MSG } from '../src/ui/store.js';
import { fakeServer, device, memoryStorage, checkPath, tick } from './fake-db.js';
import { sample } from './helpers.js';

const FAST = { slow: 60, readLimit: 150, writeSlow: 1000, firstRetry: 10, maxRetry: 40, writePause: 2, retryLater: 20, maxRetryLater: 60 };
const REC = (uid) => `fc26-companion:account:v1:${uid}`;
const LS_KEY = 'fc26-companion:career:v1';

const open = (dev, { before, timing = FAST } = {}) => {
  const claude = dev.claude();
  if (before) before(dev.ctl);
  const statuses = [];
  const results = [];
  const store = createStore((s) => statuses.push(s), { storage: dev.storage, claude, events: dev.events, document: null, timing });
  store.load((r) => results.push(r));
  return { store, statuses, results, ctl: dev.ctl, last: () => statuses.at(-1), sure: () => results.find((r) => r.sure) };
};
async function until(fn, ms = 4000) {
  const t0 = Date.now();
  while (!fn()) {
    if (Date.now() - t0 > ms) throw new Error('timed out');
    await tick(3);
  }
}
const settled = async (page) => { await until(() => page.sure()); return page.sure(); };
const same = (a, b) => assert.equal(canon(strip(a)), canon(strip(b)));
const strip = (s) => ({ ...s, sample: undefined, posts: s.posts || [], replies: s.replies || [], fixtures: s.fixtures || [], choices: s.choices || {} });
const ids = (s) => s.matches.map((m) => m.id).sort();
const shift = (date, days) => new Date(Date.parse(`${date}T12:00:00Z`) + days * 864e5).toISOString().slice(0, 10);
const addMatch = (s, id, date) => { s.matches.push({ ...structuredClone(s.matches[0]), id, date }); return s; };
const recordOf = (dev) => JSON.parse(dev.storage.getItem(REC(dev.uid)) || 'null');
const closeAll = (...pages) => pages.forEach((p) => { p.store.close(); p.ctl.dead = true; });

test('the career becomes small documents, one collection per season, and comes back the same', () => {
  const s = sample();
  s.replies = [{ id: 'r-1', ref: 'm06', post: 'm06:s:fan-ft-0', to: null, toUser: 'Fans', toText: 'What a night.', text: 'Thank you!', at: '2026-10-21T23:10:00Z', platform: 'x', tone: 'kind', heat: 0, topic: 'fans', funny: false, apology: false, quote: 'Thank you!', by: 'quick' }];
  const docs = toDocs(s);
  const cid = cidOf(s);
  assert.equal(cid, '20261021');
  const paths = [...docs.keys()];
  for (const p of paths) checkPath(`data/users/u_x/${p}`, true);
  assert.deepEqual(paths.filter((p) => !p.includes('/')).sort(), ['career', `s~${cid}~2026-27`, `s~${cid}~2027-28`]);
  // Every entry lies in the season of its game; answers and posts go with their game.
  for (const m of s.matches) assert.ok(docs.has(`s~${cid}~${m.date < '2027-07-01' ? '2026-27' : '2027-28'}/items/m~${m.id}`), m.id);
  const where = (id) => paths.find((p) => p.endsWith(`/items/m~${id}`)).split('/')[0];
  for (const k of Object.keys(s.choices)) assert.ok(paths.includes(`${where(k.split(':')[0])}/items/c~${k}`), k);
  for (const p of s.posts) assert.ok(paths.includes(`${where(p.ref)}/items/p~${p.id}`), p.id);
  assert.ok(paths.includes(`${where('m06')}/items/r~r-1`), 'a reply goes with its game');
  same(fromDocs(docs), s);
  // Equal documents compare equal whatever order their fields come back in.
  assert.equal(canon({ b: 1, a: { d: [1, { y: 1, x: 2 }], c: 2 } }), canon({ a: { c: 2, d: [1, { x: 2, y: 1 }] }, b: 1 }));
  // Nothing to write when nothing changed; one document when one match changed.
  assert.equal(diffDocs(docs, toDocs(s)).size, 0);
  s.matches[3].note = 'Changed.';
  assert.deepEqual([...diffDocs(docs, toDocs(s)).keys()], [`s~${cid}~2026-27/items/m~${s.matches[3].id}`]);
});

test('a long career keeps every collection small and every document within the limits', () => {
  const s = sample();
  const base = s.matches[0];
  s.matches = [];
  s.choices = {};
  s.posts = [];
  for (let y = 2026; y < 2038; y++) {
    for (let i = 0; i < 58; i++) {
      const id = `m${y}x${i}`;
      s.matches.push({ ...structuredClone(base), id, date: shift(`${y}-08-10`, i * 5), note: 'A long note about the game. '.repeat(8) });
      for (const k of ['flash', 'mixed', 'presser']) s.choices[`${id}:${k}`] = { answers: { q1: 'a', q2: 'b', q3: 'c' } };
      if (i % 3 === 0) s.posts.push({ id: `p${y}x${i}`, ref: id, type: 'carousel', platform: 'instagram', caption: 'Big night. '.repeat(10) });
    }
  }
  const docs = toDocs(s);
  const top = [...docs.keys()].filter((p) => !p.includes('/'));
  assert.equal(top.length, 1 + 12);
  const perSeason = new Map();
  for (const [p, j] of docs) {
    checkPath(`data/users/u_x/${p}`, true);
    assert.ok(Buffer.byteLength(j) < 256 * 1024, p);
    if (p.includes('/items/')) perSeason.set(p.split('/')[0], (perSeason.get(p.split('/')[0]) || 0) + 1);
  }
  assert.ok(Math.max(...perSeason.values()) < 400, `largest season: ${Math.max(...perSeason.values())} documents`);
  assert.ok(Buffer.byteLength(docs.get('career')) < 64 * 1024);
  same(fromDocs(docs), s);
});

test('first visit: nothing saved, then a career saved privately and read back on this and another device', async () => {
  const server = fakeServer();
  const phone = device(server);
  const a = open(phone);
  const r = await settled(a);
  assert.equal(r.state, null);
  assert.equal(a.results.length, 1, 'no copy on a new device, so one answer');
  assert.equal(a.last().text, MSG.empty);
  assert.equal(a.store.mode, 'account');
  const s = sample();
  await a.store.save(s);
  assert.equal(a.last().text, MSG.account);
  assert.ok(server.paths('u_owner').length > 40);
  assert.ok([...server.docs.keys()].every((p) => p.startsWith('data/users/u_owner/')), 'everything is in the private space');
  assert.deepEqual(server.overlaps, []);
  closeAll(a);

  // Same device: the copy shows at once, then the account confirms it.
  const b = open(phone);
  await settled(b);
  assert.equal(b.results.length, 2);
  assert.equal(b.results[0].sure, false);
  same(b.results[0].state, s);
  same(b.results[1].state, s);
  assert.equal(b.results[1].unsaved, false);
  const before = server.writes('u_owner').length;
  await b.store.save(b.results[1].state);
  assert.equal(server.writes('u_owner').length, before, 'saving what was loaded writes nothing');

  // Another device: no copy, the account's career.
  const laptop = device(server);
  const c = open(laptop);
  const rc = await settled(c);
  assert.equal(c.results.length, 1);
  same(rc.state, s);
  closeAll(b, c);
});

test('a change writes only what it touches; moving or deleting a game moves or deletes its posts and answers', async () => {
  const server = fakeServer();
  const phone = device(server);
  const a = open(phone);
  await settled(a);
  const s = sample();
  await a.store.save(s);
  const cid = cidOf(s);
  const count = () => server.writes('u_owner').length;

  let n = count();
  s.matches[2].note = 'Edited after the game.';
  await a.store.save(s);
  assert.deepEqual(server.writes('u_owner').slice(n).map(([v, p]) => [v, p.split('/').slice(3).join('/')]), [['set', `s~${cid}~2026-27/items/m~${s.matches[2].id}`]]);

  n = count();
  addMatch(s, 'm99', '2028-08-20');
  await a.store.save(s);
  assert.deepEqual(server.writes('u_owner').slice(n).map(([v, p]) => [v, p.split('/').slice(3).join('/')]), [
    ['set', 'career'], ['set', `s~${cid}~2028-29`], ['set', `s~${cid}~2028-29/items/m~m99`],
  ]);

  // m06 has a post, a reply and answers; moved a season on, they all move with it.
  const m06 = s.matches.find((m) => m.id === 'm06');
  assert.ok(s.posts.some((p) => p.ref === 'm06'));
  s.replies = [{ id: 'r-6', ref: 'm06', post: 'm06:s:fan-ft-0', to: null, text: 'Thank you!', tone: 'kind', heat: 0 }];
  const keys = Object.keys(s.choices).filter((k) => k.startsWith('m06:'));
  assert.ok(keys.length);
  m06.date = '2027-08-15';
  await a.store.save(s);
  const after = server.paths('u_owner');
  assert.ok(after.includes(`s~${cid}~2027-28/items/m~m06`));
  assert.ok(!after.includes(`s~${cid}~2026-27/items/m~m06`));
  assert.ok(after.includes(`s~${cid}~2027-28/items/r~r-6`) && !after.includes(`s~${cid}~2026-27/items/r~r-6`), 'the reply moves with its game');
  for (const k of keys) assert.ok(after.includes(`s~${cid}~2027-28/items/c~${k}`) && !after.includes(`s~${cid}~2026-27/items/c~${k}`), k);

  // Deleting a game the way the app does: the game, its posts, replies and answers.
  s.matches = s.matches.filter((m) => m.id !== 'm06');
  s.posts = s.posts.filter((p) => p.ref !== 'm06');
  s.replies = (s.replies || []).filter((r) => r.ref !== 'm06');
  for (const k of keys) delete s.choices[k];
  await a.store.save(s);
  assert.ok(!server.paths('u_owner').some((p) => p.includes('m06')));
  assert.ok(server.paths('u_owner').includes(`s~${cid}~2026-27`), 'season markers stay');
  assert.deepEqual(server.overlaps, []);
  closeAll(a);
});

test('an unconfirmed read is never taken for "nothing saved", and the page recovers once the account answers', async () => {
  const server = fakeServer();
  const first = device(server);
  const a = open(first);
  await settled(a);
  await a.store.save(sample());
  closeAll(a);

  const phone = device(server);
  const b = open(phone, { before: (c) => { c.fromCache = true; } });
  await until(() => b.last()?.kind === 'wait');
  assert.equal(b.last().text, MSG.slow);
  assert.equal(b.results.length, 0, 'nothing to show yet, and certainly not "no career"');
  assert.equal(b.store.ready, false);
  const writes = server.writes('u_owner').length;
  b.ctl.fromCache = false;
  phone.online();
  const r = await settled(b);
  same(r.state, sample());
  assert.equal(b.store.ready, true);
  assert.equal(server.writes('u_owner').length, writes, 'reading wrote nothing');
  closeAll(b);
});

test('a read that never answers counts as unreachable, and the page keeps asking', async () => {
  const server = fakeServer();
  const a = open(device(server));
  await settled(a);
  await a.store.save(sample());
  closeAll(a);
  const phone = device(server);
  const b = open(phone, { before: (c) => { c.hang = true; } });
  await until(() => b.last()?.kind === 'wait');
  b.ctl.hang = false;
  phone.online();
  same((await settled(b)).state, sample());
  closeAll(b);
});

test('changes made while the account cannot be reached are kept, then merged with changes from another device', async () => {
  const server = fakeServer();
  const phone = device(server);
  const a = open(phone);
  await settled(a);
  await a.store.save(sample());
  closeAll(a);

  // The laptop adds a game.
  const laptop = device(server);
  const l = open(laptop);
  const fromLaptop = (await settled(l)).state;
  addMatch(fromLaptop, 'mLaptop', '2027-10-20');
  await l.store.save(fromLaptop);
  closeAll(l);

  // The phone opens while its account cannot be reached: its copy shows, and a game is added.
  const b = open(phone, { before: (c) => { c.fromCache = true; } });
  await until(() => b.results.length === 1);
  assert.equal(b.results[0].sure, false);
  assert.ok(!ids(b.results[0].state).includes('mLaptop'));
  const onPhone = structuredClone(b.results[0].state);
  addMatch(onPhone, 'mPhone', '2027-10-25');
  onPhone.choices['mPhone:mixed'] = { answers: { q1: 'a' } };
  const writes = server.writes('u_owner').length;
  await b.store.save(onPhone);
  assert.equal(b.last().text, MSG.keptHere);
  assert.equal(server.writes('u_owner').length, writes, 'nothing written before the account answers');
  const rec = recordOf(phone);
  assert.ok(rec.ops.some(([p]) => p.endsWith('/items/m~mPhone')), 'the change is kept on the device');

  b.ctl.fromCache = false;
  phone.online();
  const r = await settled(b);
  assert.equal(r.unsaved, true);
  assert.ok(ids(r.state).includes('mLaptop') && ids(r.state).includes('mPhone'), 'both games');
  assert.deepEqual(r.state.choices['mPhone:mixed'], { answers: { q1: 'a' } });
  await b.store.save(r.state);
  closeAll(b);

  const c = open(device(server));
  const all = (await settled(c)).state;
  assert.ok(ids(all).includes('mLaptop') && ids(all).includes('mPhone'));
  assert.equal(all.matches.length, sample().matches.length + 2);
  assert.deepEqual(server.overlaps, []);
  closeAll(c);
});

test('a change whose save failed survives the page being closed, and is saved next time', async () => {
  const server = fakeServer();
  const phone = device(server);
  const a = open(phone);
  await settled(a);
  const s = sample();
  await a.store.save(s);
  a.ctl.writeError = () => 'unavailable';
  addMatch(s, 'mLate', '2027-10-30');
  a.store.save(s);
  await until(() => a.last()?.text === MSG.retry);
  assert.equal(a.last().kind, 'error');
  closeAll(a);
  assert.ok(!server.paths('u_owner').some((p) => p.endsWith('m~mLate')));

  const b = open(phone);
  const r = await settled(b);
  assert.ok(b.results[0].sure === false && ids(b.results[0].state).includes('mLate'), 'the copy has it');
  assert.ok(ids(r.state).includes('mLate') && r.unsaved);
  await b.store.save(r.state);
  assert.ok(server.paths('u_owner').some((p) => p.endsWith('m~mLate')));
  closeAll(b);
});

test('a write that fails once for a passing reason is tried again at once', async () => {
  const server = fakeServer();
  const a = open(device(server));
  await settled(a);
  a.ctl.writeError = (path, verb, attempt) => (attempt === 1 ? 'unavailable' : null);
  await a.store.save(sample());
  assert.ok(!a.statuses.some((x) => x.kind === 'error'));
  assert.equal(a.last().text, MSG.account);
  same(fromDocs(new Map(server.paths('u_owner').map((p) => [p, canon(server.body('u_owner', p))]))), sample());
  closeAll(a);
});

test('a career gone from the account is saved back from this device; one deleted on purpose is not', async () => {
  const server = fakeServer();
  const phone = device(server);
  const a = open(phone);
  await settled(a);
  await a.store.save(sample());
  closeAll(a);

  server.docs.clear(); // lost
  const b = open(phone);
  const r = await settled(b);
  assert.ok(r.state && r.unsaved);
  await b.store.save(r.state);
  assert.equal(b.last().text, MSG.moved);
  assert.ok(server.paths('u_owner').length > 40);
  closeAll(b);

  // Deleted on the laptop: the phone's copy does not bring it back.
  const l = open(device(server));
  await settled(l);
  assert.equal(await l.store.clear(), true);
  assert.deepEqual(server.paths('u_owner'), ['career']);
  assert.equal(server.body('u_owner', 'career').deleted, true);
  closeAll(l);
  const writes = server.writes('u_owner').length;
  const c = open(phone);
  const rc = await settled(c);
  assert.equal(c.results[0].sure, false, 'the copy showed first');
  assert.equal(rc.state, null);
  assert.equal(rc.note, 'deleted');
  assert.equal(recordOf(phone), null, 'the copy is gone too');
  assert.equal(server.writes('u_owner').length, writes);
  closeAll(c);
});

test('when another device replaced the career, its career wins over changes made here while unreachable', async () => {
  const server = fakeServer();
  const phone = device(server);
  const a = open(phone);
  await settled(a);
  await a.store.save(sample());
  closeAll(a);

  const b = open(phone, { before: (c) => { c.fromCache = true; } });
  await until(() => b.results.length === 1);
  const edited = structuredClone(b.results[0].state);
  addMatch(edited, 'mOffline', '2027-10-25');
  await b.store.save(edited);

  const l = open(device(server));
  await settled(l);
  const other = { ...sample(), seed: 777, player: { ...sample().player, name: 'Kai Okafor' } };
  await l.store.save(other);
  closeAll(l);

  b.ctl.fromCache = false;
  phone.online();
  const r = await settled(b);
  assert.equal(r.note, 'replaced');
  assert.equal(r.state.player.name, 'Kai Okafor');
  assert.ok(!ids(r.state).includes('mOffline'));
  closeAll(b);
});

test('replacing the career from this device removes the old one; restoring an older backup of it removes what it lacks', async () => {
  const server = fakeServer();
  const a = open(device(server));
  await settled(a);
  const s = sample();
  await a.store.save(s);
  const oldCid = cidOf(s);

  const older = structuredClone(s);
  older.matches = older.matches.slice(0, 10);
  const kept = new Set(older.matches.map((m) => m.id));
  older.posts = older.posts.filter((p) => kept.has(p.ref));
  older.choices = Object.fromEntries(Object.entries(older.choices).filter(([k]) => kept.has(k.split(':')[0])));
  await a.store.save(older);
  const c1 = open(device(server));
  same((await settled(c1)).state, older);
  closeAll(c1);

  const other = { ...sample(), seed: 99, matches: sample().matches.slice(0, 3), posts: [], choices: {} };
  await a.store.save(other);
  assert.ok(!server.paths('u_owner').some((p) => p.startsWith(`s~${oldCid}~`)), 'nothing of the old career is left');
  const c2 = open(device(server));
  same((await settled(c2)).state, other);
  closeAll(a, c2);
});

test('a viewer whose access cannot save is told so, and the career stays on the device', async () => {
  const server = fakeServer();
  const viewer = device(server, { uid: 'u_viewer', canWrite: false });
  const a = open(viewer);
  const r = await settled(a);
  assert.equal(r.state, null);
  assert.equal(a.store.mode, 'browser');
  assert.equal(a.last().text, MSG.refused);
  assert.equal(server.log.filter(([, , u]) => u === 'u_viewer').length, 0, 'no reads or writes at all');
  await a.store.save(sample());
  assert.equal(recordOf(viewer).local, true);
  closeAll(a);
  const b = open(viewer);
  same((await settled(b)).state, sample());
  closeAll(b);
});

test('when the platform does not say, a refused write moves the career to the device with a clear word', async () => {
  const server = fakeServer();
  const viewer = device(server, { uid: 'u_v2', canWrite: false, can: null });
  const a = open(viewer);
  assert.equal((await settled(a)).state, null);
  assert.equal(a.store.mode, 'account');
  await a.store.save(sample());
  assert.equal(a.store.mode, 'browser');
  assert.equal(a.last().text, MSG.refused);
  assert.equal(recordOf(viewer).local, true);
  assert.deepEqual(server.paths('u_v2'), []);
  closeAll(a);
  const b = open(viewer);
  const r = await settled(b);
  same(r.state, sample());
  assert.equal(r.unsaved, true);
  await b.store.save(r.state);
  assert.equal(b.store.mode, 'browser');
  closeAll(b);
});

test('deleting everything reads the account afresh, removes every entry, and leaves only a "deleted" note', async () => {
  const server = fakeServer();
  const phone = device(server);
  const a = open(phone);
  await settled(a);
  await a.store.save(sample());
  // An entry another device saved after this page loaded, and a stray season of an old career.
  server.docs.set('data/users/u_owner/s~20261021~2027-28/items/m~mOther', { id: 'mOther', date: '2027-09-01' });
  server.docs.set('data/users/u_owner/s~555~2025-26', { cid: '555', season: '2025-26' });
  server.docs.set('data/users/u_owner/s~555~2025-26/items/m~old', { id: 'old' });
  assert.equal(await a.store.clear(), true);
  assert.deepEqual(server.paths('u_owner'), ['career']);
  assert.equal(server.body('u_owner', 'career').deleted, true);
  assert.equal(recordOf(phone), null);
  assert.equal(a.last().text, MSG.empty);
  // A new career replaces the note.
  const fresh = { ...sample(), seed: 4242, matches: [], events: [], posts: [], choices: {} };
  await a.store.save(fresh);
  assert.equal(server.body('u_owner', 'career').deleted, undefined);
  const b = open(device(server));
  same((await settled(b)).state, fresh);
  assert.deepEqual(server.overlaps, []);
  closeAll(a, b);
});

test('starting over, restoring or deleting waits until the account has answered', async () => {
  const server = fakeServer();
  const a = open(device(server));
  await settled(a);
  await a.store.save(sample());
  closeAll(a);
  const b = open(device(server), { before: (c) => { c.fromCache = true; } });
  await until(() => b.statuses.length > 0);
  assert.equal(b.store.ready, false);
  assert.equal(await b.store.clear(), false);
  assert.ok(server.paths('u_owner').length > 40, 'nothing deleted');
  closeAll(b);
});

test('a career kept in this browser before the account could be used moves across once', async () => {
  const server = fakeServer();
  const storage = memoryStorage();
  storage.setItem(LS_KEY, JSON.stringify(sample()));
  const phone = device(server, { storage });
  const a = open(phone);
  const r = await settled(a);
  same(r.state, sample());
  assert.equal(r.unsaved, true);
  await a.store.save(r.state);
  assert.equal(a.last().text, MSG.moved);
  assert.equal(storage.getItem(LS_KEY), null);
  assert.ok(server.paths('u_owner').length > 40);
  closeAll(a);
});

test('without the platform the career is kept in this browser; with no storage the page says it cannot save', async () => {
  const storage = memoryStorage();
  const statuses = [];
  const results = [];
  const page = createStore((s) => statuses.push(s), { storage, claude: null, events: null, document: null, timing: FAST });
  await page.load((r) => results.push(r));
  assert.equal(page.mode, 'browser');
  assert.equal(statuses.at(-1).text, MSG.browser);
  await page.save(sample());
  same(JSON.parse(storage.getItem(LS_KEY)), sample());
  const again = createStore(() => {}, { storage, claude: null, events: null, document: null, timing: FAST });
  const got = [];
  await again.load((r) => got.push(r));
  same(got[0].state, sample());

  const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); }, removeItem() { throw new Error('denied'); } };
  const s2 = [];
  const none = createStore((s) => s2.push(s), { storage: broken, claude: null, events: null, document: null, timing: FAST });
  await none.load(() => {});
  assert.equal(none.mode, 'memory');
  await none.save(sample());
  assert.equal(s2.at(-1).text, MSG.notSaved);
});

test('a full account still takes deletions, and says so', async () => {
  const server = fakeServer();
  const a = open(device(server));
  await settled(a);
  const s = sample();
  await a.store.save(s);
  const existing = new Set(server.docs.keys());
  a.ctl.writeError = (path, verb) => (verb === 'set' && !existing.has(path) ? 'quota_exceeded' : null);
  const gone = s.matches.slice(0, 2).map((m) => m.id);
  s.matches = s.matches.slice(2);
  s.posts = s.posts.filter((p) => !gone.includes(p.ref));
  for (const k of Object.keys(s.choices)) if (gone.includes(k.split(':')[0])) delete s.choices[k];
  addMatch(s, 'mNew', '2027-10-28');
  await a.store.save(s);
  assert.equal(a.last().text, MSG.full);
  const paths = server.paths('u_owner');
  for (const id of gone) assert.ok(!paths.some((p) => p.endsWith(`m~${id}`)), id);
  assert.ok(!paths.some((p) => p.endsWith('m~mNew')));
  a.ctl.writeError = null;
  await a.store.save(s);
  assert.ok(server.paths('u_owner').some((p) => p.endsWith('m~mNew')));
  assert.equal(a.last().text, MSG.account);
  closeAll(a);
});

test('when the page loses the store, saving stops, and the change is saved the next time the page opens', async () => {
  const server = fakeServer();
  const phone = device(server);
  const a = open(phone);
  await settled(a);
  const s = sample();
  await a.store.save(s);
  a.ctl.writeError = () => 'revoked';
  addMatch(s, 'mAfter', '2027-10-28');
  await a.store.save(s);
  assert.equal(a.last().text, MSG.halted);
  const n = server.writes('u_owner').length;
  s.matches[0].note = 'Another change.';
  await a.store.save(s);
  assert.equal(server.writes('u_owner').length, n);
  assert.equal(await a.store.clear(), false, 'cannot delete either');
  closeAll(a);
  const b = open(phone);
  const r = await settled(b);
  assert.ok(ids(r.state).includes('mAfter') && r.state.matches[0].note === 'Another change.');
  await b.store.save(r.state);
  assert.ok(server.paths('u_owner').some((p) => p.endsWith('m~mAfter')));
  closeAll(b);
});

test('a burst of changes is saved in one pass, one write at a time per document', async () => {
  const server = fakeServer();
  const a = open(device(server));
  await settled(a);
  const s = sample();
  await a.store.save(s);
  a.ctl.writeDelay = 15;
  const n = server.writes('u_owner').length;
  for (let i = 0; i < 6; i++) { s.matches[0].note = `Draft ${i}`; a.store.save(s); }
  await a.store.save(s);
  assert.ok(server.writes('u_owner').length - n <= 2, `${server.writes('u_owner').length - n} writes`);
  assert.equal(server.body('u_owner', `s~${cidOf(s)}~2026-27/items/m~${s.matches[0].id}`).note, 'Draft 5');
  assert.deepEqual(server.overlaps, []);
  closeAll(a);
});

test('a store that stops answering mid-load leaves the page on its copy, saying so', async () => {
  const server = fakeServer();
  const phone = device(server);
  const a = open(phone);
  await settled(a);
  await a.store.save(sample());
  closeAll(a);
  const b = open(phone, { before: (c) => { c.readError = 'revoked'; } });
  await until(() => b.last()?.text === MSG.lostHere);
  assert.equal(b.results.length, 1);
  assert.equal(b.results[0].sure, false);
  assert.equal(b.store.ready, false);
  const edited = structuredClone(b.results[0].state);
  addMatch(edited, 'mKept', '2027-10-25');
  await b.store.save(edited);
  assert.ok(recordOf(phone).ops.some(([p]) => p.endsWith('m~mKept')));
  closeAll(b);
});
