// The trophy cabinet and the badges (src/engine/cabinet.js): what earns each one, on which game,
// how finals and logged trophies become one cabinet, and the secret badges.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { migrate } from '../src/engine/career.js';
import { saveLive } from '../src/engine/interviews.js';
import { cabinetFor, badgesOf, BADGES, BADGE_GROUPS } from '../src/engine/cabinet.js';
import { sample, variant, world } from './helpers.js';
import { randomCareer } from './gen.js';

const cab = (raw) => {
  const s = migrate(raw);
  return cabinetFor(s, world(s));
};
const at = (c, id) => c.badges.find((x) => x.id === id)?.earned?.bundleId ?? null;
const live = (turns, end = null) => ({ at: '2026-12-12T10:00', turns, ...(end ? { end } : {}) });

test('the catalog: every badge has its own id, a known group, an icon, a name and how to earn it', () => {
  const ids = new Set();
  const groups = new Set(BADGE_GROUPS.map(([g]) => g));
  for (const b of BADGES) {
    assert.ok(!ids.has(b.id), `two badges are ${b.id}`);
    ids.add(b.id);
    assert.ok(groups.has(b.group), `${b.id} is in no group`);
    assert.ok(b.icon && b.name && /\.$/.test(b.how), `${b.id} is missing its icon, name or how`);
    if (b.count) assert.ok(Number.isInteger(b.of) && b.of > 1, `${b.id} counts to nothing`);
  }
  assert.ok(BADGES.filter((b) => b.secret).every((b) => b.group === 'secret' && /\.$/.test(b.hint || '')), 'a secret badge without its hint');
});

test('the sample career: each badge on the game that earned it, and progress towards the rest', () => {
  const c = cab(sample());
  assert.deepEqual(c.trophies, []);
  assert.deepEqual(c.honours, []);
  assert.equal(c.motm, 2);
  assert.equal(at(c, 'debut'), 'm01');
  assert.equal(at(c, 'starter'), 'm02', 'the debut was from the bench');
  assert.equal(at(c, 'first-goal'), 'm02');
  assert.equal(at(c, 'ucl-debut'), 'm04');
  assert.equal(at(c, 'ucl-goal'), 'm04');
  assert.equal(at(c, 'hat-trick'), 'm06');
  assert.equal(at(c, 'brace'), 'm06');
  assert.equal(at(c, 'goals-10'), 'm12', 'the tenth goal came in the hat-trick against Bayern');
  assert.equal(at(c, 'ko-goal'), 'm12');
  assert.equal(at(c, 'cap'), 'm16');
  assert.equal(at(c, 'transfer'), 'e04');
  assert.equal(c.badges.find((x) => x.id === 'transfer').earned.detail, 'to Real Madrid');
  assert.equal(at(c, 'final'), null);
  assert.equal(at(c, 'four'), null);
  assert.deepEqual(c.badges.find((x) => x.id === 'goals-25').progress, { n: 15, of: 25 });
  assert.equal(c.badges.find((x) => x.id === 'hat-trick').progress, null);
  assert.equal(c.earned, c.badges.filter((x) => x.earned).length);
  // What each game earned, in catalog order.
  const m06 = badgesOf(c, 'm06').map((x) => x.id);
  for (const id of ['first-potm', 'brace', 'hat-trick']) assert.ok(m06.includes(id), `m06 earned ${id}`);
  assert.deepEqual(m06, BADGES.filter((b) => m06.includes(b.id)).map((b) => b.id));
  assert.deepEqual(badgesOf(c, 'nothing'), []);
  // The same career, the same cabinet.
  assert.deepEqual(cab(sample()), c);
});

test('keepers and defenders get clean-sheet badges; strikers do not', () => {
  const st = cab(sample());
  assert.ok(!st.badges.some((x) => x.id.startsWith('cs-') || x.id === 'saves-8'));
  const gk = cab(variant((s) => {
    s.player.position = 'GK';
    for (const m of s.matches) m.position = 'GK';
    s.matches.find((m) => m.id === 'm09').saves = 9;
  }));
  assert.ok(gk.badges.some((x) => x.id === 'cs-10'));
  assert.equal(at(gk, 'saves-8'), 'm09');
  assert.ok(gk.badges.find((x) => x.id === 'cs-10').progress.n >= 1, 'clean sheets are counted');
});

test('finals won are trophies; a trophy logged as news counts once; a double and a treble', () => {
  const raw = variant((s) => {
    const final = (id, date, comp, opponent, score, extra = {}) => ({ id, date, comp, stage: 'Final', opponent, home: true, score, played: true, started: true, minutes: 90, goals: [], assists: [], rating: 7.5, ...extra });
    s.matches.push(
      final('mf1', '2027-04-23', 'cup', 'Stuttgart', [1, 1], { pens: [4, 3], minutes: 120, goals: [{ min: 30, type: 'header' }] }),
      final('mf2', '2027-05-29', 'ucl', 'PSG', [2, 1], { home: false, goals: [{ min: 88, type: 'volley' }], assists: [{ min: 20 }], rating: 9.1, motm: true }),
      final('mf3', '2028-04-18', 'cup', 'Sevilla', [3, 0], { goals: [{ min: 12, type: 'tap-in' }, { min: 50, type: 'penalty' }, { min: 77, type: 'chip' }] }),
      final('mf4', '2028-05-27', 'ucl', 'Inter', [0, 2], { home: false }),
      final('mf5', '2028-07-14', 'intl-tournament', 'Mexico', [1, 0], { played: false, started: false, minutes: 0 }),
    );
    s.events.push(
      { id: 'et1', date: '2027-05-20', type: 'trophy', name: 'Bundesliga title' },
      { id: 'et2', date: '2027-05-25', type: 'trophy', name: 'The DFB-Pokal' },
      { id: 'ea1', date: '2027-06-01', type: 'award', name: 'Golden Boy' },
    );
  });
  const c = cab(raw);
  assert.deepEqual(c.trophies.map((t) => [t.name, t.season, t.team, t.bundleId]), [
    ['DFB-Pokal', '2026-27', 'Dortmund', 'mf1'],
    ['Bundesliga title', '2026-27', 'Dortmund', 'et1'],
    ['Champions League', '2026-27', 'Dortmund', 'mf2'],
    ['Copa del Rey', '2027-28', 'Real Madrid', 'mf3'],
    ['International tournament', '2028', 'Dominican Republic', 'mf5'],
  ]);
  const t = (id) => c.trophies.find((x) => x.bundleId === id);
  assert.equal(t('mf1').detail, 'Beat Stuttgart on penalties (4-3) after 1-1 in the final. You scored.');
  assert.equal(t('mf2').detail, 'Beat PSG 2-1 in the final. You scored. Player of the Match.');
  assert.equal(t('mf3').detail, 'Beat Sevilla 3-0 in the final. A hat-trick in the final.');
  assert.equal(t('mf5').detail, 'Beat Mexico 1-0 in the final. You did not get on.');
  // A summer tournament counts with the club season it ends: the 2028 final belongs to 2027-28,
  // which makes that season (the Copa del Rey, then the tournament) a double too.
  assert.deepEqual(c.trophies.map((x) => x.group), ['2026-27', '2026-27', '2026-27', '2027-28', '2027-28']);
  assert.equal(at(c, 'trophy'), 'mf1');
  assert.equal(at(c, 'double'), 'et1');
  assert.equal(at(c, 'treble'), 'mf2');
  assert.equal(at(c, 'final'), 'mf1');
  assert.equal(at(c, 'final-goal'), 'mf1');
  assert.deepEqual(c.honours.map((h) => [h.name, h.season]), [['Golden Boy', '2026-27']]);
  assert.equal(at(c, 'award'), 'ea1');
});

test('secret badges come from the trouble a career gets into', () => {
  const before = cab(sample());
  assert.equal(before.secretsFound, 0);
  let raw = variant((s) => {
    s.matches.find((m) => m.id === 'm08').red = true;
    s.matches.find((m) => m.id === 'm09').moments = ['blunder'];
    s.matches.find((m) => m.id === 'm05').moments = ['miss', 'touchline'];
  });
  raw = saveLive(raw, 'm06:mixed', live([], { how: 'walkout', rated: 'fair', q: 'Is it true you only care about money?', by: 'TABLOID' }));
  raw = saveLive(raw, 'm10:mixed', live([{ q: 'What about the coach?', a: 'the coach has no idea what he is doing', tone: 'fiery', quote: 'The coach has no idea what he is doing.', heat: 3, topics: ['coach'], by: 'TABLOID' }]));
  const c = cab(raw);
  assert.equal(at(c, 'red'), 'm08');
  assert.equal(at(c, 'blunder'), 'm09');
  assert.equal(at(c, 'big-miss'), 'm05');
  assert.equal(at(c, 'touchline'), 'm05');
  assert.equal(at(c, 'walkout'), 'm06');
  assert.equal(at(c, 'explosive'), 'm10');
  assert.equal(at(c, 'fined'), 'm10', 'the club fines a player who goes after the coach');
  assert.equal(at(c, 'media-ban'), 'm10');
  assert.ok(c.secretsFound >= 7);
  assert.equal(c.secrets, BADGES.filter((b) => b.secret).length);
});

test('random careers: a cabinet for every career, in date order, with every count in range', () => {
  for (let i = 0; i < 12; i++) {
    const c = cab(randomCareer(7000 + i * 7919, { tidy: i % 2 === 0 }));
    let last = '';
    for (const t of c.trophies) {
      assert.ok(t.date >= last, 'trophies in date order');
      last = t.date;
      assert.ok(t.name && t.team !== undefined && t.season);
    }
    for (const b of c.badges) {
      if (b.earned) assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(b.earned.date) && b.earned.bundleId, `${b.id} earned on no date`);
      if (b.progress) assert.ok(b.progress.n < b.progress.of && b.progress.n >= 0, `${b.id} progress out of range`);
    }
    assert.ok(c.earned <= c.total);
  }
});
