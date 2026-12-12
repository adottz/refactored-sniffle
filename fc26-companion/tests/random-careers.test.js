// Random careers (40 by default): every nation in the registry plus one that is not, registry and custom
// clubs in every league, all positions and pronouns, transfers, loans, injuries and bids, and
// answers picked at random. Nothing may crash, every text must read cleanly, and the
// real-people rules must hold on every item.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REG } from '../src/engine/registry.js';
import { SIM, RUMOR } from '../src/engine/labels.js';
import { buildWorld, previewUpcoming } from '../src/engine/world.js';
import { strings } from './helpers.js';
import { randomCareer } from './gen.js';
import { canGoToExtraTime, isEvening } from '../src/engine/career.js';

const realNames = new Set([...REG.people.values()].flatMap((p) => [p.name, p.formerly].filter(Boolean)));

const BROKEN = [
  [/\{\w+\}/, 'an unfilled template token'],
  [/\bundefined\b|\bNaN\b|\[object Object\]|\bnull\b/, 'a programming value'],
  [/\s,|\s\./, 'a space before punctuation'],
  [/\.\s*\./, 'a doubled full stop'],
  [/\s{2,}/, 'a double space'],
  // Letters in any language, so "portería a cero" is not read as "a a".
  [/(?<![\p{L}\p{N}_])([\p{L}\p{N}_]+) \1(?![\p{L}\p{N}_])/iu, 'a doubled word'],
];

// Internal keys (ids, references, codes) are never shown to the reader.
const NOT_SHOWN = /\.(id|matchId|ref|key|program|outlet|byline|interviewer|platform|kind|phase|rel|tone|mainTone|network|lang|basis|status|postType|flair|situation|reach|who|gate|cast\[\d+\]|sources\[\d+\]|tones\[\d+\])$/;

// FC26_CAREERS=500 npm test runs a longer batch. Every other career is tidy (what the log form
// accepts); the rest are rough, the way an old or hand-edited backup might be.
const COUNT = Number(process.env.FC26_CAREERS) || 40;
for (let i = 0; i < COUNT; i++) {
  const seed = 1000 + i * 7919;
  const tidy = i % 2 === 1;
  test(`random career ${i + 1} (seed ${seed}${tidy ? ', tidy' : ''})`, () => {
    const state = randomCareer(seed, { tidy });
    const w = buildWorld(state);
    const pv = previewUpcoming(w);
    const all = [...w.bundles.flatMap((b) => strings({ episodes: b.episodes, articles: b.articles, social: b.social, interviews: b.interviews, commentary: b.commentary, timeline: b.timeline }, b.id)), ...strings(pv, 'preview')];
    for (const { path, text } of all) {
      if (NOT_SHOWN.test(path)) continue;
      for (const [re, what] of BROKEN) {
        // User-entered names may legitimately repeat a word ("Real Real"); only engine text is checked for doubles.
        if (what === 'a doubled word' && /^(Harbour Town|Teammate)$/.test(text)) continue;
        assert.ok(!re.test(text), `${what} in ${path}: ${text}`);
      }
    }
    // Extra time is only ever mentioned for a game that could have had it.
    for (const b of w.bundles) {
      if (!b.match || canGoToExtraTime(b.match)) continue;
      for (const { path, text } of strings({ episodes: b.episodes, articles: b.articles, social: b.social, interviews: b.interviews, commentary: b.commentary, timeline: b.timeline }, b.id)) {
        assert.ok(!/extra time|extra-time/i.test(text), `extra time in a ${b.match.comp} ${b.match.stage || ''} game, ${path}: ${text}`);
      }
    }
    // "Tonight" only after an evening kick-off, and never on CBS's US afternoon shows.
    for (const b of w.bundles) {
      if (!b.match) continue;
      const evening = isEvening(b.match);
      for (const { path, text } of strings({ episodes: b.episodes, articles: b.articles, social: b.social, interviews: b.interviews, timeline: b.timeline }, b.id)) {
        if (!evening) assert.ok(!/(?<!back )\btonight\b/i.test(text), `"tonight" after an afternoon game, ${path}: ${text}`);
        // Nor "Not his night", "A tough night. What went wrong?" or "Noche gris": the shown lines
        // (not schedule notes such as "Match of the Day on Saturday night", or "late-night" shows).
        const shown = /\.(text|textEn|title|headline|headlineEn|translation|a|q)$|\.(body|quotes)\[\d+\]$/.test(path);
        if (!evening && shown) {
          const t = text.replace(/late-night/gi, '');
          assert.ok(!/\bnights?\b|\bnoche\b|\bAbend\b|\bsoirée\b|\bserata\b/i.test(t.replace(/Monday Night Football/g, '')), `evening wording after an afternoon game, ${path}: ${text}`);
        }
      }
      // The studio is in the US afternoon; the pitch-side interview is at the stadium, at night.
      for (const ep of b.episodes.filter((x) => ['ucl-today', 'golazo-show'].includes(x.program))) {
        for (const sg of ep.segments) {
          for (const l of sg.lines.filter((x) => !x.interview)) {
            assert.ok(!/(?<!back )\btonight\b|good evening/i.test(l.text), `evening words on a US afternoon show, ${b.id} ${ep.program} ${sg.title}: ${l.text}`);
          }
        }
      }
    }
    for (const b of w.bundles) {
      assert.ok(b.fameAfter.fame >= 0 && b.fameAfter.fame <= 100, `${b.id}: fame ${b.fameAfter.fame}`);
      for (const [k, v] of Object.entries(b.fameAfter.followers)) assert.ok(Number.isFinite(v) && v >= 0, `${b.id}: ${k} followers ${v}`);
      for (const x of [...b.episodes, ...b.articles, ...b.social, ...b.interviews]) assert.ok(x.labels.includes(SIM), `${b.id}: ${x.id} unlabelled`);
      for (const p of b.social) {
        assert.ok(!realNames.has(p.account.name), `${b.id}: post under a real name ${p.account.name}`);
        if (p.labels.includes(RUMOR)) assert.equal(p.account.fictional, true, `${b.id}: rumour from ${p.account.name}`);
        if (p.account.fictional) assert.equal(p.account.handle ?? null, null);
      }
    }
  });
}
