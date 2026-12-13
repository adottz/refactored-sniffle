// The career wire (src/engine/ticker.js): Home's news ticker. What runs on it and in what order,
// that rumours and the bare player-ratings pieces stay off it, that a walk-out puts the fallout
// on it, that the next game always closes it, and that every item opens something that exists.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { migrate } from '../src/engine/career.js';
import { saveLive } from '../src/engine/interviews.js';
import { valueHistory } from '../src/engine/value.js';
import { chantsFor } from '../src/engine/chant.js';
import { cabinetFor } from '../src/engine/cabinet.js';
import { wireItems, WIRE_LABEL, WIRE_NOTE } from '../src/engine/ticker.js';
import { RUMOR, SIM } from '../src/engine/labels.js';
import { sample, variant, world } from './helpers.js';
import { randomCareer } from './gen.js';

const ACTS = new Set(['open-bundle', 'tab', 'preview']);
function wire(raw, opts = {}) {
  const s = migrate(raw);
  const w = world(s);
  return { s, w, items: wireItems(s, w, { value: valueHistory(s, w), chants: chantsFor(s, w), cabinet: cabinetFor(s, w), ...opts }) };
}

test('the sample: the last result first, then the papers, the value, the chant, the story, the badges, the next game', () => {
  const { items } = wire(sample());
  assert.deepEqual(items.map((x) => x.tag), ['Full time', 'Headline', 'Headline', 'Headline', 'Value', 'Chant', 'Story', 'Badge', 'Badge', 'Next']);
  const text = items.map((x) => x.text);
  assert.equal(text[0], 'Dominican Republic 1-1 Panama: Peralta 1 goal, rated 7.5');
  assert.deepEqual(text.slice(1, 4), ['Adrián Peralta scores for the Dominican Republic', 'Goal for Adrián Peralta with the national team!', 'Peralta scores in El Clásico']);
  assert.equal(text[4], 'Simulated market value €100M');
  assert.equal(text[5], 'New in the stands for the national team: “Wave the flag and sing it loud”');
  assert.equal(text[6], 'National pride');
  assert.equal(text.at(-1), 'Liverpool (H), Wed 20 Oct 21:00 · Champions League');
  assert.ok(!text.some((x) => / v Panama$/.test(x)), 'the player-ratings piece, whose headline is only the fixture, stays off');
  assert.deepEqual(items[0].open, { act: 'open-bundle', id: 'm16' });
  assert.deepEqual(items.at(-1).open, { act: 'preview' });
  assert.equal(WIRE_LABEL, 'Career wire');
  assert.match(WIRE_NOTE, /simulated coverage\. Not real football news\./);
});

test('a walk-out puts the fallout on the wire: the headline, what is trending, and the club', () => {
  const raw = saveLive(sample(), 'm16:mixed', { at: '2026-12-12T10:00', turns: [], end: { how: 'walkout', rated: 'fair', q: 'Is it true you only care about money?', by: 'TABLOID' } });
  const { items } = wire(raw);
  const by = (tag) => items.filter((x) => x.tag === tag).map((x) => x.text);
  assert.ok(by('Headline').some((x) => /QUITS INTERVIEW|walk/i.test(x)), by('Headline').join(' | '));
  assert.match(by('Trending')[0], /^Peralta walkout, \d+(\.\d)?K posts$/);
  assert.deepEqual(items.find((x) => x.tag === 'Trending').open, { act: 'tab', tab: 'feed', bundle: 'm16' });
  assert.equal(by('Club').length, 1);
});

test('rumours never run on the wire, and a long wire still ends with the next game', () => {
  const s = migrate(sample());
  const w = world(s);
  const last = w.bundles.at(-1);
  const rumour = { ...last.articles[0], id: 'x-rumour', kind: 'transfer', labels: [SIM, RUMOR], headline: 'Peralta wants out', headlineEn: 'Peralta wants out' };
  const w2 = { ...w, bundles: [...w.bundles.slice(0, -1), { ...last, articles: [rumour, ...last.articles] }] };
  const items = wireItems(s, w2, { value: valueHistory(s, w), chants: chantsFor(s, w), cabinet: cabinetFor(s, w) });
  assert.ok(!items.some((x) => /wants out/.test(x.text)));
  const short = wireItems(s, w, { value: valueHistory(s, w), chants: chantsFor(s, w), cabinet: cabinetFor(s, w), limit: 4 });
  assert.deepEqual(short.map((x) => x.tag), ['Full time', 'Headline', 'Headline', 'Next']);
  // No calendar: no next game. Nothing logged and nothing on the calendar: an empty wire.
  assert.ok(!wire(variant((x) => { x.fixtures = []; })).items.some((x) => x.tag === 'Next'));
  assert.deepEqual(wire(variant((x) => { x.matches = []; x.events = []; x.fixtures = []; })).items, []);
});

test('random careers: every item has words, a known action, and opens what exists', () => {
  for (let i = 0; i < 25; i++) {
    const { w, items } = wire(randomCareer(3100 + i * 7919, { tidy: i % 3 === 0 }));
    const ids = new Set(w.bundles.map((b) => b.id));
    assert.ok(items.length <= 12);
    assert.equal(new Set(items.map((x) => x.text.toLowerCase())).size, items.length, `${i}: no item twice`);
    for (const it of items) {
      assert.ok(it.tag && it.text && !/undefined|NaN|null|\[object/.test(it.text), `${i}: ${it.tag} ${it.text}`);
      assert.ok(ACTS.has(it.open?.act), `${i}: ${it.tag} opens something`);
      if (it.open.act === 'open-bundle') assert.ok(ids.has(it.open.id), `${i}: ${it.tag} opens a game that exists`);
    }
    const next = items.findIndex((x) => x.tag === 'Next');
    assert.ok(next === -1 || next === items.length - 1, `${i}: the next game closes the wire`);
  }
});
