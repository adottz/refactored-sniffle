// The fans' chants (src/engine/chant.js): when the stands start singing, what they sing, and that
// the words fit the player (position, pronouns, shirt number) and never anyone else.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { migrate } from '../src/engine/career.js';
import { chantsFor, chantAt, sungNumber, CHANT_LABEL } from '../src/engine/chant.js';
import { sample, variant, world } from './helpers.js';
import { randomCareer } from './gen.js';

const chants = (raw) => {
  const s = migrate(raw);
  return chantsFor(s, world(s));
};
const league = (id, date, goals, extra = {}) => ({ id, date, comp: 'league', opponent: 'Mainz', home: true, score: [goals + 1, 0], played: true, started: true, minutes: 90, goals: Array.from({ length: goals }, (_, i) => ({ min: 20 + i * 10, type: 'header' })), assists: [], rating: 7.2, ...extra });
// A career of plain league games, without the sample's hat-tricks and internationals.
const plain = (games, change = () => {}) => variant((s) => {
  s.matches = games;
  s.events = [];
  s.fixtures = [];
  change(s);
});

test('shirt numbers are sung in words', () => {
  assert.deepEqual([9, 10, 19, 21, 99, 7].map(sungNumber), ['nine', 'ten', 'nineteen', 'twenty-one', 'ninety-nine', 'seven']);
  assert.deepEqual([0, 100, 'x', null, 4.5].map(sungNumber), ['', '', '', '', '']);
  assert.equal(CHANT_LABEL, 'Simulated chant');
});

test('the sample career: a hat-trick starts the Dortmund chant, a first international goal the national one', () => {
  const list = chants(sample());
  assert.equal(list.length, 2);
  const [club, nation] = list;
  assert.deepEqual([club.team, club.teamShort, club.bundleId, club.date, club.why], ['club', 'Dortmund', 'm06', '2026-10-21', 'Hat-trick v Inter']);
  assert.deepEqual(club.lines, ['Who’s that scoring? Peralta!', 'Who’s that soaring? Peralta!', 'Three past Inter and he wants more,', 'Sing it loud, Dortmund, Peralta’s the name!']);
  assert.deepEqual([nation.team, nation.bundleId, nation.why], ['nation', 'm16', 'First international goal, v Panama']);
  assert.deepEqual(nation.lines, ['Wave the flag and sing it loud,', 'Peralta, Peralta, you make us proud,', 'Spot kick, cool as you like, the keeper’s going the wrong way,', 'the Dominican star above the crowd!']);
  assert.equal(chantAt(list, 'm06'), club);
  assert.equal(chantAt(list, 'm07'), null);
  assert.deepEqual(chants(sample()), list, 'the same career always sings the same songs');
});

test('without a hat-trick the fans need a few games and enough to sing about, and a moment to start on', () => {
  // One goal a game: the fifth, in the fifth game, starts it.
  const five = chants(plain([1, 2, 3, 4, 5, 6].map((n) => league(`g${n}`, `2026-09-0${n}`, 1))));
  assert.equal(five.length, 1);
  assert.deepEqual([five[0].bundleId, five[0].why], ['g5', 'Fifth goal for Dortmund, v Mainz']);
  assert.match(five[0].lines.join(' '), /rises like a rocket and buries it with his head/, 'his favourite finish, the header, is in it');
  // Enough by the third game, but that game was quiet: the next goal starts it.
  const quiet = chants(plain([league('q1', '2026-09-01', 2), league('q2', '2026-09-02', 2), league('q3', '2026-09-03', 0), league('q4', '2026-09-04', 1)]));
  assert.deepEqual([quiet[0].bundleId, quiet[0].why], ['q4', 'Fifth goal for Dortmund, v Mainz']);
  // Two goals in three games is not enough yet.
  assert.deepEqual(chants(plain([league('n1', '2026-09-01', 1), league('n2', '2026-09-02', 0), league('n3', '2026-09-03', 1)])), []);
  // A new club's fans make their own song.
  const moved = chants(plain([league('a1', '2026-09-01', 3), league('a2', '2026-09-02', 1)], (s) => {
    s.events = [{ id: 't1', date: '2026-09-10', type: 'transfer', to: { id: 'real-madrid', name: 'Real Madrid', short: 'Real Madrid', league: 'laliga', tier: 'giant' }, fee: '€80m' }];
    s.matches.push(league('b1', '2026-09-20', 3, { opponent: 'Getafe' }));
  }));
  assert.deepEqual(moved.map((x) => [x.teamShort, x.bundleId]), [['Dortmund', 'a1'], ['Real Madrid', 'b1']]);
});

test('the words fit the player: pronouns, the shirt number, keepers and defenders', () => {
  const she = chants(variant((s) => { s.player.pronoun = 'she'; }));
  assert.equal(she[0].lines[2], 'Three past Inter and she wants more,');
  const they = chants(variant((s) => { s.player.pronoun = 'they'; }));
  assert.equal(they[0].lines[2], 'Three past Inter and they want more,');
  // A keeper: clean sheets and Player of the Match awards, sung as a keeper's song.
  const gk = chants(plain([1, 2, 3, 4, 5, 6].map((n) => league(`k${n}`, `2026-09-0${n}`, 0, { position: 'GK', saves: 5, motm: n % 2 === 0 })), (s) => { s.player.position = 'GK'; }));
  assert.equal(gk.length, 1);
  assert.match(gk[0].why, /^(Clean sheet number \d+|Player of the Match), v Mainz$|^Player of the Match v Mainz$/);
  assert.match(gk[0].lines.join(' '), /in the net|Hands like glue/);
  assert.match(gk[0].lines[2], /Fingertips|saves it with|stop the lot/);
  // A defender with no goals: a defender's song with a defender's line.
  const cb = chants(plain([1, 2, 3, 4, 5, 6, 7, 8].map((n) => league(`d${n}`, `2026-09-0${n}`, 0, { position: 'CB', motm: n % 2 === 0 })), (s) => { s.player.position = 'CB'; }));
  assert.equal(cb.length, 1);
  assert.match(cb[0].lines.join(' '), /at the back/);
  assert.match(cb[0].lines[2], /every header|strikers go/i);
});

test('random careers: four lines each, one chant per team, nothing left unfilled, nobody else named', () => {
  let n = 0;
  for (let i = 0; i < 40; i++) {
    const s = migrate(randomCareer(7000 + i * 104729, { tidy: i % 3 === 0 }));
    const w = world(s);
    const list = chantsFor(s, w);
    const ids = new Set(w.bundles.map((b) => b.id));
    assert.equal(new Set(list.map((x) => x.key)).size, list.length, `${i}: one chant per team`);
    for (const c of list) {
      n += 1;
      assert.equal(c.lines.length, 4);
      assert.ok(ids.has(c.bundleId), `${i}: born at a game that exists`);
      for (const ln of [...c.lines, c.why]) assert.ok(ln && !/undefined|NaN|null|\{|\}|\[object/.test(ln), `${i}: ${ln}`);
      // The only other name a chant may carry is the opponent the hat-trick was against.
      const b = w.bundles.find((x) => x.id === c.bundleId);
      const opp = b.match.opponent;
      if (b.match.goals.length < 3) assert.ok(!c.lines.some((ln) => ln.includes(opp) && !c.teamName.includes(opp)), `${i}: ${opp} is sung about`);
    }
  }
  assert.ok(n >= 40, `only ${n} chants in 40 careers`);
});
