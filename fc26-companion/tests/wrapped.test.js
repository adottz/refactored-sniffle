// Season Wrapped (src/engine/wrapped.js): the story cards a season becomes, their numbers, the
// cards that only some seasons get, and the picture a card is saved as (src/ui/wrapped-picture.js,
// drawn here on a stand-in canvas that records what is written where).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { migrate } from '../src/engine/career.js';
import { saveLive } from '../src/engine/interviews.js';
import { cabinetFor } from '../src/engine/cabinet.js';
import { phoneFor } from '../src/engine/phone.js';
import { valueHistory } from '../src/engine/value.js';
import { chantsFor } from '../src/engine/chant.js';
import { wrappedFor, wrappedSeasons, seasonDone, compact } from '../src/engine/wrapped.js';
import { paintCard, wrapLines, TONES, PIC_W, PIC_H } from '../src/ui/wrapped-picture.js';
import { sample, variant, world, strings } from './helpers.js';
import { randomCareer } from './gen.js';

const BAD = /\bundefined\b|\bNaN\b|\[object Object\]/;
const live = (turns, end = null) => ({ at: '2026-12-12T10:00', turns, ...(end ? { end } : {}) });
function wrap(raw, season) {
  const s = migrate(raw);
  const w = world(s);
  return wrappedFor(s, w, season, { cabinet: cabinetFor(s, w), phone: phoneFor(s, w), value: valueHistory(s, w), chants: chantsFor(s, w) });
}
const card = (wr, kind) => wr.cards.find((c) => c.kind === kind);
const kinds = (wr) => wr.cards.map((c) => c.kind);

// The trophies of the cabinet test: a treble in 2026-27, a double in 2027-28.
const withTrophies = () => variant((s) => {
  const final = (id, date, comp, opponent, score, extra = {}) => ({ id, date, comp, stage: 'Final', opponent, home: true, score, played: true, started: true, minutes: 90, goals: [], assists: [], rating: 7.5, ...extra });
  s.matches.push(
    final('mf1', '2027-04-23', 'cup', 'Stuttgart', [1, 1], { pens: [4, 3], minutes: 120, goals: [{ min: 30, type: 'header' }] }),
    final('mf2', '2027-05-29', 'ucl', 'PSG', [2, 1], { home: false, goals: [{ min: 88, type: 'volley' }], assists: [{ min: 20 }], rating: 9.1, motm: true }),
    final('mf3', '2028-04-18', 'cup', 'Sevilla', [3, 0], { goals: [{ min: 12, type: 'tap-in' }, { min: 50, type: 'penalty' }, { min: 77, type: 'chip' }] }),
  );
  s.events.push({ id: 'et1', date: '2027-05-20', type: 'trophy', name: 'Bundesliga title' });
});
// The trouble of the cabinet test: a red card, a walk-out, and an answer about the coach.
function withTrouble() {
  let raw = variant((s) => {
    s.matches.find((m) => m.id === 'm08').red = true;
    s.matches.find((m) => m.id === 'm09').moments = ['blunder'];
  });
  raw = saveLive(raw, 'm06:mixed', live([], { how: 'walkout', rated: 'fair', q: 'Is it true you only care about money?', by: 'TABLOID' }));
  return saveLive(raw, 'm10:mixed', live([{ q: 'What about the coach?', a: 'the coach has no idea what he is doing', tone: 'fiery', quote: 'The coach has no idea what he is doing.', heat: 3, topics: ['coach'], by: 'TABLOID' }]));
}

test('follower counts are written the way the rest of the app writes them', () => {
  assert.deepEqual([950, 7400, 73000, 738300, 2800000, 12400000, 1500000000].map(compact), ['950', '7.4k', '73k', '738k', '2.8M', '12M', '1.5B']);
});

test('the seasons: each one with a game played in it, finished once a later season has a game', () => {
  const s = migrate(sample());
  const w = world(s);
  assert.deepEqual(wrappedSeasons(w), ['2026-27', '2027-28']);
  assert.equal(seasonDone(w, '2026-27'), true);
  assert.equal(seasonDone(w, '2027-28'), false);
  assert.equal(wrappedFor(s, w, '2030-31'), null, 'a season with no game has nothing to wrap');
  assert.equal(wrappedFor(s, world(migrate(variant((x) => { x.matches = []; x.events = []; }))), '2026-27'), null);
});

test('the sample season: the cards in order, with the season\'s own numbers', () => {
  const wr = wrap(sample(), '2026-27');
  assert.equal(wr.done, true);
  assert.deepEqual(kinds(wr), ['intro', 'games', 'goals', 'assists', 'best', 'opponent', 'moments', 'chant', 'rating', 'fame', 'value', 'media', 'phone', 'badges', 'outro']);
  assert.equal(new Set(wr.cards.map((c) => c.id)).size, wr.cards.length, 'each card has its own id');
  for (const c of wr.cards) assert.ok(TONES[c.tone] && c.kicker, `${c.kind} has a tone the screen and the picture know, and a kicker`);
  const intro = card(wr, 'intro');
  assert.equal(intro.kicker, 'Season wrapped');
  assert.equal(intro.line, 'Adrián Peralta');
  assert.equal(intro.sub, 'Borussia Dortmund');
  const games = card(wr, 'games');
  assert.equal(games.big, '12');
  assert.equal(games.line, '972 minutes. That is 16 hours of football.');
  assert.equal(games.sub, '11 starts, 1 from the bench. With you on the pitch: won 7, drew 3, lost 2.');
  const goals = card(wr, 'goals');
  assert.equal(goals.big, '12');
  assert.deepEqual(goals.bars[0], { label: 'Header', n: 3 });
  assert.equal(goals.sub, 'Favourite finish: header.');
  const best = card(wr, 'best');
  assert.equal(best.big, 'v Bayern');
  assert.equal(best.line, '4-1: 3 goals, rated 9.6.');
  assert.equal(best.sub, 'Champions League · 10 Mar 2027 · Player of the Match');
  assert.equal(best.bundleId, 'm12');
  assert.equal(card(wr, 'opponent').big, 'Inter');
  assert.deepEqual(card(wr, 'moments').list.map((x) => x.text), ['Hat-trick', 'Knockout blow', 'Champions League goal', 'Off the mark', 'Dead-ball artist']);
  assert.equal(card(wr, 'rating').big, '7.56');
  const fame = card(wr, 'fame');
  assert.equal(fame.big, '+738k');
  assert.equal(fame.line, 'From Unknown prospect to Established international player.');
  assert.deepEqual(fame.list[0], { text: 'Instagram', sub: '+599k · 605k now' });
  const media = card(wr, 'media');
  assert.equal(media.big, '252');
  assert.deepEqual(media.quote, { text: 'DREIERPACK VON PERALTA', label: 'Simulated headline' });
  assert.ok(media.bundleId);
  const chant = card(wr, 'chant');
  assert.equal(chant.line, 'The Dortmund fans made you a song.');
  assert.deepEqual(chant.quote.lines, ['Who’s that scoring? Peralta!', 'Who’s that soaring? Peralta!', 'Three past Inter and he wants more,', 'Sing it loud, Dortmund, Peralta’s the name!']);
  assert.equal(chant.quote.label, 'Simulated chant');
  assert.equal(chant.sub, 'First sung on 21 Oct. Hat-trick v Inter.');
  assert.equal(chant.bundleId, 'm06');
  const value = card(wr, 'value');
  assert.equal(value.kicker, 'Simulated market value');
  assert.deepEqual([value.big, value.line], ['€55M', 'Up from €4M at the start of the season.']);
  assert.deepEqual(value.list.map((x) => [x.text, x.sub]), [['Biggest rise +€18M', 'Hat-trick v Bayern · 10 Mar'], ['Biggest fall −€1M', 'Drew 0-0 v Leverkusen, rated 6.4 · 8 Nov']]);
  assert.match(value.note, /not a real valuation/);
  assert.equal(card(wr, 'phone').sub, 'Biggest fan: Mamá (22 messages).');
  assert.equal(card(wr, 'badges').line, 'Earned this season.');
  assert.match(card(wr, 'outro').sub, /career simulation/);
  assert.deepEqual(wrap(sample(), '2026-27'), wr, 'a season always wraps the same way');
});

test('a season still going says so, from the first card to the last', () => {
  const wr = wrap(sample(), '2027-28');
  assert.equal(wr.done, false);
  assert.equal(card(wr, 'intro').kicker, 'Season wrapped, so far');
  assert.equal(card(wr, 'intro').sub, 'Real Madrid · Dominican Republic');
  assert.equal(card(wr, 'outro').kicker, 'So far');
  assert.ok(!card(wr, 'assists'), 'fewer than two assists get no card');
  assert.equal(card(wr, 'chant').line, 'Your country\'s fans made you a song.', 'the club chant came last season: this one is the national team\'s');
  const value = card(wr, 'value');
  assert.deepEqual([value.big, value.line, value.list[0].text, value.list[0].sub], ['€100M', 'Up from €55M at the start of the season.', 'Peak €105M', 'Move to Real Madrid (€110m) · 1 Jul']);
  const none = wrappedFor(migrate(sample()), world(migrate(sample())), '2027-28');
  assert.ok(!card(none, 'value') && !card(none, 'chant'), 'without the value and the chants, no cards for them');
});

test('trophies come near the end, after the moments, which never give them away', () => {
  const wr = wrap(withTrophies(), '2026-27');
  assert.deepEqual(kinds(wr).slice(-3), ['silverware', 'badges', 'outro']);
  const cups = card(wr, 'silverware');
  assert.equal(cups.big, '3');
  assert.equal(cups.line, 'The treble.');
  assert.deepEqual(cups.list.map((x) => [x.text, x.sub]), [
    ['DFB-Pokal', 'Beat Stuttgart on penalties (4-3) after 1-1 in the final. You scored.'],
    ['Bundesliga title', '20 May 2027'],
    ['Champions League', 'Beat PSG 2-1 in the final. You scored. Player of the Match.'],
  ]);
  assert.ok(cups.list.every((x) => x.trophy?.name === x.text));
  const moments = card(wr, 'moments').list.map((x) => x.text);
  assert.ok(!moments.some((x) => /treble|double|silverware/i.test(x)), `the moments spoil the ending: ${moments}`);
  assert.equal(card(wr, 'badges').line, 'And these along the way.');
  const next = wrap(withTrophies(), '2027-28');
  assert.equal(card(next, 'silverware').line, 'Copa del Rey.');
});

test('a season with trouble in it gets a card for it', () => {
  assert.ok(!card(wrap(sample(), '2026-27'), 'trouble'), 'no trouble, no card');
  const wr = wrap(withTrouble(), '2026-27');
  const tr = card(wr, 'trouble');
  assert.equal(tr.big, '5');
  assert.equal(tr.unit, 'things to explain');
  assert.deepEqual(tr.list.map((x) => x.text), ['Walked out of 1 interview', '1 answer that made headlines', 'Sent off once', 'Fined or charged once', 'Kept away from the press once']);
  assert.ok(kinds(wr).indexOf('trouble') > kinds(wr).indexOf('media'));
  assert.match(card(wr, 'badges').sub, /^\d+ secret ones among them\.$/);
});

test('keepers get clean sheets; a short season is worded for what it was', () => {
  const gk = wrap(variant((s) => {
    s.player.position = 'GK';
    for (const m of s.matches) { m.position = 'GK'; m.goals = []; m.assists = []; }
    s.matches.find((m) => m.id === 'm09').saves = 9;
  }), '2026-27');
  assert.ok(!card(gk, 'goals'));
  assert.deepEqual([card(gk, 'clean').big, card(gk, 'clean').line, card(gk, 'clean').sub], ['3', 'In 12 games.', '9 saves along the way.']);
  assert.equal(card(gk, 'best').line, '4-1: rated 9.6.');
  const tiny = wrap(variant((s) => {
    s.matches = [{ ...s.matches[0], started: false, minutes: 20, goals: [{ min: 80, type: 'tap-in' }], assists: [], score: [1, 0], rating: 7.1 }];
    s.events = [];
    s.fixtures = [];
  }), '2026-27');
  assert.deepEqual([card(tiny, 'games').big, card(tiny, 'games').unit, card(tiny, 'games').line], ['1', 'game', '20 minutes on the pitch.']);
  assert.match(card(tiny, 'games').sub, /^From the bench\./);
  assert.deepEqual([card(tiny, 'goals').unit, card(tiny, 'goals').line], ['goal', 'In 1 game.']);
  assert.ok(!card(tiny, 'rating'), 'one rated game is no average');
});

test('random careers: every season wraps, with no programming value in any card', () => {
  for (let i = 0; i < 12; i++) {
    const s = migrate(randomCareer(4200 + i * 104729, { tidy: i % 3 === 0 }));
    const w = world(s);
    const cab = cabinetFor(s, w);
    const phone = phoneFor(s, w);
    const value = valueHistory(s, w);
    const chants = chantsFor(s, w);
    const ids = new Set(w.bundles.map((b) => b.id));
    for (const season of wrappedSeasons(w)) {
      const wr = wrappedFor(s, w, season, { cabinet: cab, phone, value, chants });
      assert.ok(wr && wr.cards.length >= 4, `${season} wraps`);
      assert.deepEqual([kinds(wr)[0], kinds(wr).at(-1)], ['intro', 'outro']);
      for (const c of wr.cards) {
        assert.ok(TONES[c.tone] && c.kicker, `${season} ${c.kind}`);
        assert.ok(c.big === null || typeof c.big === 'string', `${season} ${c.kind} big is text`);
        if (c.bundleId) assert.ok(ids.has(c.bundleId), `${season} ${c.kind} opens a game that exists`);
        for (const { path, text } of strings(c)) assert.ok(!BAD.test(text), `${season} ${c.kind} ${path}: ${text}`);
      }
    }
  }
});

// A stand-in for a canvas's 2D context: text is measured at half its font size a letter, and
// every piece of text is recorded with where it was written.
function fakeCtx() {
  const texts = [];
  const size = (f) => Number(/(\d+(?:\.\d+)?)px/.exec(f)?.[1] || 10);
  const ctx = {
    font: '10px sans-serif', letterSpacing: '0px', fillStyle: '', globalAlpha: 1, textAlign: 'left', textBaseline: 'alphabetic',
    texts,
    measureText(t) { return { width: [...String(t)].length * size(this.font) * 0.5 }; },
    fillText(t, x, y, maxW) {
      const w = Math.min(this.measureText(t).width, maxW ?? Infinity);
      const x0 = this.textAlign === 'right' ? x - w : x;
      texts.push({ t: String(t), x0, x1: x0 + w, y, size: size(this.font) });
    },
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
  };
  for (const k of ['fillRect', 'beginPath', 'moveTo', 'arcTo', 'arc', 'closePath', 'fill', 'save', 'restore', 'translate', 'scale']) ctx[k] = () => {};
  return ctx;
}

test('a card as a picture: everything inside the frame, nothing over the foot, and labelled a simulation', () => {
  const seasons = [wrap(sample(), '2026-27'), wrap(sample(), '2027-28'), wrap(withTrophies(), '2026-27'), wrap(withTrouble(), '2026-27')];
  const s = migrate(randomCareer(31337));
  const w = world(s);
  for (const season of wrappedSeasons(w)) seasons.push(wrappedFor(s, w, season, { cabinet: cabinetFor(s, w), phone: phoneFor(s, w), value: valueHistory(s, w), chants: chantsFor(s, w) }));
  for (const wr of seasons) {
    for (const c of wr.cards) {
      const ctx = fakeCtx();
      const out = paintCard(ctx, c, { season: wr.season, player: 'Adrián Peralta' });
      const where = `${wr.season} ${c.kind}`;
      assert.ok(out.scale >= 0.5, `${where} shrank too far`);
      const foot = ctx.texts.filter((x) => x.y >= 1790);
      assert.deepEqual(foot.map((x) => x.t), ['FC 26 CAREER COMPANION', 'A career simulation made from the games logged. Not real football news.'], where);
      for (const x of ctx.texts) {
        assert.ok(x.x0 >= 0 && x.x1 <= PIC_W, `${where}: "${x.t}" runs off the side`);
        assert.ok(x.y > 0 && x.y <= PIC_H, `${where}: "${x.t}" is off the picture`);
        if (!foot.includes(x)) assert.ok(x.y < 1740, `${where}: "${x.t}" runs into the foot`);
        assert.ok(!BAD.test(x.t), `${where}: ${x.t}`);
      }
      if (c.kind !== 'intro') assert.ok(ctx.texts.some((x) => x.t === `${wr.season} WRAPPED`), `${where} names the season`);
      if (c.big != null) assert.ok(ctx.texts.some((x) => x.t === c.big || c.big.includes(x.t)), `${where} shows its number`);
      if (c.quote) assert.ok(ctx.texts.some((x) => x.t === c.quote.label.toUpperCase()) && /^Simulated /.test(c.quote.label), `${where} labels the quote as simulated`);
      // A chant keeps its lines: each starts a line of its own on the picture.
      if (c.quote?.lines) for (const ln of c.quote.lines) assert.ok(ctx.texts.some((x) => ln.startsWith(x.t) && x.t.length >= Math.min(ln.length, 8)), `${where}: "${ln}" starts a line`);
    }
  }
});

test('the picture breaks long text into lines that fit, and keeps a long word whole', () => {
  const ctx = fakeCtx();
  ctx.font = '20px x';
  assert.deepEqual(wrapLines(ctx, 'one two three four', 80), ['one two', 'three', 'four']);
  assert.deepEqual(wrapLines(ctx, 'Unbelievably-long-word here', 50), ['Unbelievably-long-word', 'here']);
  assert.deepEqual(wrapLines(ctx, '', 50), []);
});
