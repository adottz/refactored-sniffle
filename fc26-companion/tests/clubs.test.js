// The club list: every 2026-27 club in the big five leagues, each found by the names people type,
// each with a source for its league, and the derbies between them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REG, fold, findClubByName, derbyName } from '../src/engine/registry.js';
import { opponentTier } from '../src/engine/career.js';
import { clubOptions } from '../src/ui/views/log.js';
import { variant, world } from './helpers.js';

test('every big five league has its full 2026-27 line-up, each club with a source', () => {
  const want = { pl: 20, laliga: 20, bundesliga: 18, seriea: 20, ligue1: 18 };
  const have = {};
  for (const c of REG.clubs.values()) have[c.league] = (have[c.league] || 0) + 1;
  assert.deepEqual(have, want);
  for (const c of REG.clubs.values()) {
    assert.ok(c.sources?.length, `${c.id} cites no source for its league`);
    assert.ok(c.name && c.short, `${c.id} has no name`);
  }
});

test('no two clubs answer to the same name, and no club takes the name of a country', () => {
  const seen = new Map();
  for (const c of REG.clubs.values()) {
    for (const n of new Set([c.name, c.short, c.id, ...(c.aliases || [])].map(fold))) {
      assert.ok(!seen.has(n), `"${n}" names both ${seen.get(n)} and ${c.id}`);
      seen.set(n, c.id);
    }
  }
  // International games use the same opponent box with country names.
  for (const nat of REG.nations.values()) assert.ok(!seen.has(fold(nat.name)), `${nat.name} is also a club name`);
});

test('clubs are found by the names people type', () => {
  const cases = {
    'Celta Vigo': 'celta', cologne: 'koln', Monchengladbach: 'gladbach', 'Mönchengladbach': 'gladbach', "Nott'm Forest": 'nottingham-forest',
    Depor: 'deportivo', 'Deportivo La Coruna': 'deportivo', malaga: 'malaga', 'Athletic Bilbao': 'athletic', HSV: 'hamburg', LOSC: 'lille',
    'Olympique Lyonnais': 'lyon', 'AS Roma': 'roma', 'Paris FC': 'paris-fc', PSG: 'psg', 'Brighton & Hove Albion': 'brighton',
    'Brighton and Hove Albion': 'brighton', 'Racing de Santander': 'racing', Alaves: 'alaves', 'Schalke 04': 'schalke', 'Spurs': 'tottenham',
  };
  for (const [typed, id] of Object.entries(cases)) assert.equal(findClubByName(typed)?.id, id, typed);
  // Relegated in 2025-26, or from another league: not in the list, so the form's strength picker decides.
  for (const typed of ['West Ham', 'Wolfsburg', 'Girona', 'Nantes', 'Pisa', 'Benfica']) assert.equal(findClubByName(typed), null, typed);
});

test('derbies join two clubs of the same league, each pair once', () => {
  const seen = new Set();
  for (const [a, b, name] of REG.derbies.pairs) {
    assert.ok(REG.clubs.has(a) && REG.clubs.has(b), `${name}: ${a} or ${b} is not in the club list`);
    assert.equal(REG.clubs.get(a).league, REG.clubs.get(b).league, `${name} crosses leagues`);
    const key = [a, b].sort().join('|');
    assert.ok(!seen.has(key), `${a} v ${b} is listed twice`);
    seen.add(key);
  }
  assert.equal(derbyName('everton', 'liverpool'), 'the Merseyside derby');
});

test('a derby is recognised however the opponent is typed', () => {
  const s = variant((x) => { x.matches[0].opponent = 'Schalke 04'; });
  const b = world(s).bundles.find((x) => x.id === s.matches[0].id);
  assert.ok(b.stories.some((st) => st.type === 'derby' && st.facts.name === 'the Revierderby'), 'no Revierderby story');
});

test('the strength picked on the form wins over a known club size', () => {
  assert.equal(opponentTier({ opponent: 'Sevilla', oppLevel: null, comp: 'league' }), 'big');
  assert.equal(opponentTier({ opponent: 'Sevilla', oppLevel: 'weak', comp: 'league' }), 'lower');
  assert.equal(opponentTier({ opponent: 'Elversberg', oppLevel: 'top', comp: 'league' }), 'elite');
  assert.equal(opponentTier({ opponent: 'Harbour Town', oppLevel: null, comp: 'league' }), 'mid');
  assert.equal(opponentTier({ opponent: 'Harbour Town', oppLevel: null, comp: 'ucl' }), 'big');
});

test('the club picker lists every club, league by league, A to Z', () => {
  const html = clubOptions('everton');
  const groups = [...html.matchAll(/<optgroup label="([^"]+)">(.*?)<\/optgroup>/g)].map((g) => [g[1], [...g[2].matchAll(/<option value="([^"]+)"/g)].map((o) => o[1])]);
  assert.deepEqual(groups.map((g) => g[0]), ['Premier League', 'LaLiga', 'Bundesliga', 'Serie A', 'Ligue 1']);
  assert.equal(groups.flatMap((g) => g[1]).length, REG.clubs.size);
  assert.deepEqual(groups[0][1].slice(0, 4), ['arsenal', 'aston-villa', 'bournemouth', 'brentford']);
  assert.deepEqual(groups[2][1].slice(0, 3), ['augsburg', 'leverkusen', 'bayern']);
  assert.match(html, /<option value="everton" selected>Everton<\/option>/);
  assert.match(html, /<option value="custom">Another club \(type its name\)<\/option>$/);
});
