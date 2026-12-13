// The simulated market value (src/engine/value.js): how money is written, how a typed fee is read,
// the sample career's value from start to now, the market settling after a fee, and random careers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { migrate } from '../src/engine/career.js';
import { valueHistory, valueAt, valueSpan, money, moneyDelta, feeMillions, VALUE_LABEL, VALUE_NOTE } from '../src/engine/value.js';
import { sample, variant, world } from './helpers.js';
import { randomCareer } from './gen.js';

const history = (raw) => {
  const s = migrate(raw);
  return valueHistory(s, world(s));
};

test('money is written the way football writes it, and a change is signed', () => {
  assert.deepEqual([0.75, 0.02, 0.4, 1, 4, 4.5, 9.96, 62.4, 99.6, 182].map(money), ['€750k', '€25k', '€400k', '€1M', '€4M', '€4.5M', '€10M', '€62M', '€100M', '€180M']);
  assert.deepEqual([null, NaN, Infinity].map(money), ['–', '–', '–']);
  assert.deepEqual([0, 0.01, 0.03, 5, -0.3, -12.4, null].map(moneyDelta), ['±€0', '±€0', '+€25k', '+€5M', '−€300k', '−€12M', '–']);
});

test('a fee typed as text is read in millions of euros, or not at all', () => {
  const read = (x) => feeMillions(x);
  assert.equal(read('€80M'), 80);
  assert.equal(read('€110m'), 110);
  assert.equal(read('35m'), 35);
  assert.equal(read('EUR 12.5 million'), 12.5);
  assert.equal(read('£45 million'), 52.7, 'pounds at a rough rate');
  assert.equal(read('$100m'), 92, 'dollars at a rough rate');
  assert.equal(read('€750k'), 0.8);
  assert.equal(read('60,000,000'), 60);
  for (const x of ['undisclosed', 'free', '', null, '€1.2bn']) assert.equal(read(x), null, `${x} is no fee`);
});

test('the sample career: from €4M to €100M, peaking with the move to Real Madrid', () => {
  const vh = history(sample());
  assert.equal(vh.start, 4);
  assert.equal(vh.now, 100);
  assert.equal(vh.points.length, 20, 'a value after every game and every piece of news');
  assert.deepEqual([vh.peak.id, vh.peak.value, vh.peak.why], ['e04', 105, 'Move to Real Madrid (€110m)']);
  assert.deepEqual([vh.up.id, vh.up.delta], ['e04', 50]);
  assert.deepEqual([vh.down.id, vh.down.delta, vh.down.why], ['m14', -6, 'Lost 2-1 v Arsenal, rated 6.1']);
  const inter = valueAt(vh, 'm06');
  assert.deepEqual([inter.before, inter.value, inter.delta, inter.why], [8.9, 16, 7.1, 'Hat-trick v Inter']);
  assert.equal(valueAt(vh, 'nope'), null);
  // Every change is the step from the value before it.
  let before = vh.start;
  for (const p of vh.points) {
    assert.ok(Math.abs(p.value - before - p.delta) < 0.002, `${p.id}: ${before} + ${p.delta} is not ${p.value}`);
    before = p.value;
  }
  // A season: where it stood before the first entry, the peak, and the biggest rise and fall.
  const span = valueSpan(vh, (p) => p.date >= '2027-07-01');
  assert.deepEqual([span.points.length, span.from, span.to, span.change, span.peak.id, span.up.id, span.down.id], [5, 55, 100, 45, 'e04', 'e04', 'm14']);
  assert.equal(valueSpan(vh, () => false), null);
  assert.equal(VALUE_LABEL, 'Simulated market value');
  assert.match(VALUE_NOTE, /Not the game's figure and not a real valuation/);
});

test('what a valuation looks at: age, position, and a poor night', () => {
  const base = history(sample()).now;
  assert.ok(history(variant((s) => { s.player.birthDate = '1994-03-01'; })).now < base, 'older is worth less');
  assert.ok(history(variant((s) => { s.player.position = 'GK'; for (const m of s.matches) m.position = 'GK'; })).now < base, 'a keeper is worth less');
  // A goal on a poor night: the rating is named, since it is why the value fell.
  const vh = history(variant((s) => { s.matches.find((m) => m.id === 'm15').rating = 5.4; }));
  assert.equal(valueAt(vh, 'm15').why, 'Scored but rated 5.4 v Barcelona');
});

test('after a fee the market settles: those changes are put down to the move, not to the games', () => {
  const s = migrate(randomCareer(31337));
  const vh = valueHistory(s, world(s));
  const settling = vh.points.filter((p) => p.settling);
  assert.ok(settling.length >= 2);
  for (const p of settling) assert.match(p.why, /^Settling after the move to /);
  assert.ok(!vh.up.settling && !vh.down.settling, 'the biggest rise and fall are real ones');
  // A loan carries no fee to settle from.
  const loan = migrate(variant((x) => { x.events.find((e) => e.type === 'transfer').loan = true; }));
  const lv = valueHistory(loan, world(loan));
  assert.ok(!lv.points.some((p) => p.settling));
  assert.match(lv.points.find((p) => p.id === 'e04').why, /^Loan to Real Madrid/);
});

test('random careers: a finite value after every entry, a reason for every change', () => {
  for (let i = 0; i < 25; i++) {
    const s = migrate(randomCareer(900 + i * 7919, { tidy: i % 4 === 0 }));
    const w = world(s);
    const vh = valueHistory(s, w);
    assert.equal(vh.points.length, w.bundles.length);
    assert.ok(Number.isFinite(vh.start) && vh.start > 0);
    for (const p of vh.points) {
      assert.ok(Number.isFinite(p.value) && p.value >= 0.025 && p.value <= 400, `${i} ${p.id}: ${p.value}`);
      assert.ok(Number.isFinite(p.delta), `${i} ${p.id} delta`);
      assert.ok(typeof p.why === 'string' && p.why && !/undefined|NaN|null/.test(p.why), `${i} ${p.id}: ${p.why}`);
      assert.ok(!/undefined|NaN/.test(money(p.value) + moneyDelta(p.delta)));
    }
  }
});
