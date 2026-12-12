// The player's phone (engine/phone.js): texts from fictional people after games and news.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REG } from '../src/engine/registry.js';
import { migrate, clubHistory } from '../src/engine/career.js';
import { saveLive } from '../src/engine/interviews.js';
import { phoneFor, phoneUnread, markRead, kinOf, PHONE_NOTE } from '../src/engine/phone.js';
import { SIM } from '../src/engine/labels.js';
import { sample, variant, world } from './helpers.js';
import { randomCareer } from './gen.js';

const phoneOf = (raw) => {
  const state = migrate(raw);
  return { state, w: world(state), ph: phoneFor(state, world(state)) };
};
const all = (ph) => ph.threads.flatMap((t) => t.messages);
const realNames = [...new Set([...REG.people.values()].flatMap((p) => [p.name, p.formerly].filter(Boolean)))];
const live = (turns, end = null) => ({ at: '2026-12-12T10:00', turns, ...(end ? { end } : {}) });

test('the phone is the same every time for the same career', () => {
  const a = phoneOf(sample()).ph;
  const b = phoneOf(sample()).ph;
  assert.deepEqual(a, b);
  assert.ok(a.threads.length >= 5, `expected several threads, got ${a.threads.length}`);
  assert.ok(all(a).length >= 60, `expected a season of texts, got ${all(a).length}`);
  assert.equal(a.note, PHONE_NOTE);
});

test('only fictional people text the player, and every thread is labelled as simulation', () => {
  const careers = [sample(), variant((s) => { s.player.pronoun = 'she'; }), variant((s) => { s.player.pronoun = 'they'; })];
  for (const raw of careers) {
    const { ph } = phoneOf(raw);
    for (const t of ph.threads) {
      assert.ok(/^(family|mum|mate|agent|coach|media:.+|physio:.+|unknown:.+)$/.test(t.id), `unexpected contact ${t.id}`);
      assert.ok(t.labels.includes(SIM), `${t.id} is not labelled`);
      for (const name of realNames) assert.ok(!t.name.includes(name), `a contact is named after ${name}`);
      for (const x of t.messages) {
        for (const name of realNames) assert.ok(!x.text.includes(name), `${x.id} names ${name}: ${x.text}`);
        assert.ok(!/\{\w+\}/.test(x.text), `${x.id} has a blank left in it: ${x.text}`);
        if (x.kind === 'text') assert.ok(x.text.trim(), `${x.id} is an empty text`);
        if (x.kind === 'voice') assert.ok(x.secs > 0, `${x.id} is a voice note with no length`);
        if (x.kind === 'missed') assert.ok(x.calls >= 1, `${x.id} is a missed call with no calls`);
        assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(x.date), `${x.id} has no date`);
      }
    }
    for (const d of ph.requests.items) for (const name of realNames) assert.ok(d.user !== name && !d.text.includes(name), `a message request names ${name}`);
  }
});

test('the agent names another club only when its interest, a bid or a move was logged', () => {
  const { state, ph } = phoneOf(sample());
  const allowed = new Set();
  for (const c of clubHistory(state)) allowed.add(c.name).add(c.short);
  for (const e of state.events) if (e.club) allowed.add(e.club.name).add(e.club.short);
  const agent = ph.threads.find((t) => t.id === 'agent');
  assert.ok(agent, 'the agent texts in the sample career');
  for (const c of REG.clubs.values()) {
    for (const name of [c.name, c.short].filter((n) => n && n.length >= 4)) {
      if (allowed.has(name)) continue;
      const re = new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`);
      for (const x of agent.messages) assert.ok(!re.test(x.text), `the agent mentions ${name}: ${x.text}`);
    }
  }
});

test('messages are in time order and the family chat follows the games', () => {
  const { w, ph } = phoneOf(sample());
  for (const t of ph.threads) {
    for (let i = 1; i < t.messages.length; i++) assert.ok(t.messages[i].ts >= t.messages[i - 1].ts, `${t.id} is out of order at ${t.messages[i].id}`);
  }
  for (let i = 1; i < ph.threads.length; i++) assert.ok(ph.threads[i].last.ts <= ph.threads[i - 1].last.ts, 'threads are newest first');
  const fam = ph.threads.find((t) => t.id === 'family');
  const games = new Set(w.bundles.filter((b) => b.kind === 'match').map((b) => b.id));
  const covered = new Set(fam.messages.map((x) => x.bundle).filter((id) => games.has(id)));
  assert.ok(covered.size >= games.size * 0.7, `the family texts after most games (${covered.size} of ${games.size})`);
  // A hat-trick night fills the phone more than a quiet draw.
  const count = (id) => all(ph).filter((x) => x.bundle === id).length;
  const hat = w.bundles.find((b) => b.kind === 'match' && b.match.goals.length >= 3);
  const quiet = w.bundles.find((b) => b.kind === 'match' && b.match.played && !b.match.goals.length && !b.match.assists.length);
  assert.ok(count(hat.id) > count(quiet.id), `hat-trick ${count(hat.id)} vs quiet ${count(quiet.id)}`);
});

test('quick replies: the owner answers, the contact answers back, and the options go', () => {
  const base = phoneOf(sample());
  const open = base.ph.threads.filter((t) => t.reply);
  assert.ok(open.length >= 3, 'several threads offer quick replies');
  const choices = {};
  for (const t of open) {
    assert.match(t.reply.key, /^[^:]+:phone:.+/, 'kept with the game it answers');
    assert.ok(t.reply.options.length >= 2 && t.reply.options.length <= 3);
    choices[t.reply.key] = 0;
  }
  const after = phoneOf({ ...sample(), choices }).ph;
  for (const t of open) {
    const t2 = after.threads.find((x) => x.id === t.id);
    const mine = t2.messages.filter((x) => x.from === 'me');
    assert.equal(mine.length, 1, `${t.id}: one reply from the owner`);
    assert.equal(mine[0].text, t.reply.options[0].text);
    const i = t2.messages.indexOf(mine[0]);
    assert.ok(t2.messages.slice(i + 1).some((x) => x.from !== 'me'), `${t.id}: nobody answered back`);
    assert.equal(t2.reply, null, `${t.id}: the options should go once answered`);
  }
  // A choice that is not an option number changes nothing.
  const junk = phoneOf({ ...sample(), choices: { [open[0].reply.key]: 'lol' } }).ph;
  assert.deepEqual(junk.threads.map((t) => t.messages.length), base.ph.threads.map((t) => t.messages.length));
});

test('what is new: the latest game until the phone is opened, then what came after', () => {
  const { w, ph } = phoneOf(sample());
  const lastId = w.bundles[w.bundles.length - 1].id;
  const u0 = phoneUnread(ph, null);
  const fresh = all(ph).filter((x) => x.bundle === lastId && x.from !== 'me').length;
  assert.equal(u0.total, fresh);
  assert.ok(u0.total > 0 && u0.newest);
  const firstId = Object.keys(u0.byThread)[0];
  const s1 = markRead(ph, null, firstId);
  assert.equal(phoneUnread(ph, s1).byThread[firstId], undefined, 'that thread is read');
  assert.equal(phoneUnread(ph, s1).total, u0.total - u0.byThread[firstId]);
  const s2 = markRead(ph, s1);
  assert.equal(phoneUnread(ph, s2).total, 0, 'all read');
  assert.deepEqual(s2.read, {});
  // A new game after that: its texts are new.
  const more = sample();
  more.matches.push({ id: 'm99', date: '2027-10-30', comp: 'league', opponent: 'Sevilla', home: false, score: [3, 0], played: true, started: true, minutes: 90, goals: [{ min: 12, type: 'header' }, { min: 50, type: 'volley' }, { min: 77, type: 'penalty' }], assists: [], rating: 9.4, motm: true });
  more.fixtures = more.fixtures.filter((f) => f.id !== 'f-sevilla');
  const ph2 = phoneOf(more).ph;
  const u2 = phoneUnread(ph2, s2);
  assert.ok(u2.total > 0, 'the hat-trick at Sevilla brings new texts');
  assert.ok(all(ph2).filter((x) => x.ts > s2.base).every((x) => x.bundle === 'm99' || x.from === 'me'));
});

test('the family is named the way the player\'s country says it', () => {
  assert.equal(kinOf(migrate(sample())).mum, 'Mamá');
  assert.equal(kinOf(migrate(variant((s) => { s.player.nation = 'US'; }))).mum, 'Mom');
  assert.equal(kinOf(migrate(variant((s) => { s.player.nation = 'DE'; }))).gran, 'Oma');
  assert.equal(kinOf(migrate(variant((s) => { s.player.nation = 'GB-ENG'; }))).mum, 'Mum');
  assert.equal(kinOf(migrate(variant((s) => { s.player.nation = 'XX'; s.player.nationName = 'Atlantis'; }))).mum, 'Mum');
  const { ph } = phoneOf(sample());
  const fam = ph.threads.find((t) => t.id === 'family');
  assert.equal(fam.name, 'Familia');
  assert.ok(fam.messages.some((x) => x.who === 'Abuela'));
  // The little sister writes her parents' names the family's way, in lower case.
  for (const x of fam.messages.filter((m) => m.from === 'sis')) assert.ok(!/\b(mum|dad)\b/.test(x.text), `the sister says mum or dad: ${x.text}`);
});

test('pronouns: the best mate and the sister talk to and about the player the right way', () => {
  const words = (raw) => all(phoneOf(raw).ph).map((x) => x.text).join('\n');
  const he = words(sample());
  const she = words(variant((s) => { s.player.pronoun = 'she'; }));
  const they = words(variant((s) => { s.player.pronoun = 'they'; }));
  assert.ok(/\bbro\b/.test(he) && !/\bbro\b/.test(she) && !/\bbro\b/.test(they));
  assert.ok(!/my brother/.test(she) && !/my brother/.test(they));
  assert.ok(!/old man/.test(she) && !/old man/.test(they));
});

test('a birthday between two entries brings birthday texts on the day, with the right age', () => {
  const raw = variant((s) => { s.player.birthDate = '2008-11-15'; });
  const { ph } = phoneOf(raw);
  const bday = all(ph).filter((x) => x.beat.startsWith('bday-'));
  assert.ok(bday.length >= 3, 'the family, the mate and others say happy birthday');
  assert.ok(bday.every((x) => x.date.slice(5) === '11-15'), 'on the day itself');
  const years = new Set(bday.map((x) => x.date.slice(0, 4)));
  for (const y of years) {
    const mum = bday.find((x) => x.date.startsWith(y) && x.from === 'mum');
    assert.ok(mum && mum.text.includes(`${Number(y) - 2008} years old`), `Mum gets the age right in ${y}: ${mum?.text}`);
  }
});

test('a walk-out lights up the phone: the media officer, the agent, Mum and the mate', () => {
  const raw = saveLive(sample(), 'm06:mixed', live([], { how: 'walkout', rated: 'fair', q: 'Is it true you only care about money?', by: 'TABLOID' }));
  const { ph } = phoneOf(raw);
  const on = (id) => (ph.threads.find((t) => t.id === id)?.messages || []).filter((x) => x.bundle === 'm06');
  assert.ok(on('media:dortmund').some((x) => /walked out/i.test(x.text)), 'the media officer');
  assert.ok(on('agent').some((x) => /walking out/i.test(x.text)), 'the agent');
  assert.ok(on('mum').some((x) => x.kind === 'missed'), 'Mum calls');
  assert.ok(on('mate').some((x) => /walk/i.test(x.text)), 'the mate');
  const thread = ph.threads.find((t) => t.id === 'media:dortmund');
  assert.match(thread.about, /fictional person, not a real member of staff/);
});

test('a heated answer is quoted back only as the player said it', () => {
  const quote = 'That referee should never work again.';
  const raw = saveLive(sample(), 'm06:mixed', live([{ q: 'Was it a penalty?', a: quote.toLowerCase(), tone: 'fiery', quote, heat: 2, topics: ['referee'], by: 'TABLOID' }]));
  const { ph } = phoneOf(raw);
  const quoted = all(ph).filter((x) => x.text.includes('“'));
  for (const x of quoted) assert.ok(x.text.includes(`“${quote}”`), `a quote that is not the player's own: ${x.text}`);
  assert.ok(all(ph).some((x) => x.bundle === 'm06' && x.from === 'agent'), 'the agent has something to say');
});

test('news: a transfer, an injury and a call-up each reach the right people', () => {
  const raw = sample();
  raw.events.push({ id: 'e-inj', date: '2027-10-20', type: 'injury', weeks: 3, detail: 'hamstring' });
  raw.events.push({ id: 'e-back', date: '2027-11-10', type: 'return' });
  raw.fixtures = [];
  const { ph } = phoneOf(raw);
  const from = (bundle) => new Set(all(ph).filter((x) => x.bundle === bundle).map((x) => x.thread));
  const move = from('e04');
  for (const t of ['agent', 'family', 'mum', 'mate', 'coach', 'media:real-madrid']) assert.ok(move.has(t), `transfer: no text in ${t}`);
  const inj = from('e-inj');
  for (const t of ['mum', 'family', 'physio:real-madrid', 'agent']) assert.ok(inj.has(t), `injury: no text in ${t}`);
  assert.ok(from('e-back').has('physio:real-madrid'), 'the physio clears the return');
  const call = all(ph).filter((x) => x.bundle === 'e01' && x.thread === 'family');
  assert.ok(call.some((x) => x.text.includes('🇩🇴')), 'the call-up texts carry the flag');
  assert.ok(call.some((x) => x.text.includes('THE DOMINICAN REPUBLIC')), 'with the country named properly');
});

test('every message has its own id, and every quick reply answers one chat', () => {
  for (const state of [sample(), ...[11, 12, 13].map((seed) => randomCareer(seed * 7919))]) {
    const phone = phoneFor(state, world(state));
    const ids = new Set();
    const beatThread = new Map();
    for (const t of phone.threads) {
      for (const x of t.messages) {
        assert.ok(!ids.has(x.id), `two messages share the id ${x.id}`);
        ids.add(x.id);
        const k = `${x.bundle}:${x.beat}`;
        assert.equal(beatThread.get(k) ?? t.id, t.id, `${k} is in ${beatThread.get(k)} and ${t.id}`);
        beatThread.set(k, t.id);
      }
    }
    const keys = phone.threads.filter((t) => t.reply).map((t) => t.reply.key);
    assert.equal(new Set(keys).size, keys.length, 'two chats share a quick reply');
  }
});
