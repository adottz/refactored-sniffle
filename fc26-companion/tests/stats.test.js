// Match numbers from the game's own screens: how they are read from the form, checked, kept with
// the match, written into the coverage, and added up for the Stats screen and the milestones.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  statValue, normalizeStats, normalizeTeam, normalizeExtra, statProblems, statInputProblems, statFacts, teamLine,
  graphicRows, totals, byCompetition, milestones, nextTarget, seasonsOf, PLAYER_STATS, TEAM_STATS, hasNumbers,
  statAverages, bests,
} from '../src/engine/stats.js';
import { normalizeMatch, migrate } from '../src/engine/career.js';
import { variant, world, sample } from './helpers.js';

const def = (id) => PLAYER_STATS.find((s) => s.id === id);

test('numbers are read the way the game and people write them', () => {
  assert.equal(statValue(def('passes'), '34'), 34);
  assert.equal(statValue(def('passAccuracy'), '88%'), 88);
  assert.equal(statValue(def('passAccuracy'), '87.6'), 88);
  assert.equal(statValue(def('distance'), '10,7 km'), 10.7);
  assert.equal(statValue(def('xg'), '1.236'), 1.24);
  assert.equal(statValue(def('passes'), ' 12 '), 12);
  for (const bad of ['', null, undefined, true, 'abc', '-3', '.', '-']) assert.equal(statValue(def('passes'), bad), null, String(bad));
  assert.equal(statValue(def('passAccuracy'), '140'), null, 'a percentage over 100');
  assert.equal(statValue(def('passes'), '301'), null, 'more passes than the box allows');
  assert.equal(statValue(def('distance'), '25'), null, 'further than anyone runs');
});

test('the numbers kept with a match drop what is empty, unknown or out of range', () => {
  assert.deepEqual(normalizeStats({ passes: '34', passAccuracy: '88%', distance: '10,7 km', bogus: 5, tackles: '-1', dribbles: '' }), { passes: 34, passAccuracy: 88, distance: 10.7 });
  assert.equal(normalizeStats({ bogus: 1 }), null);
  assert.equal(normalizeStats(null), null);
  assert.deepEqual(normalizeTeam({ possession: ['58', '42'], shots: [14, ''], corners: ['', ''], fake: [1, 2], xg: 'x' }), { possession: [58, 42], shots: [14, null] });
  assert.equal(normalizeTeam({ shots: ['', ''] }), null);
  assert.deepEqual(normalizeExtra([{ label: ' Crosses ', value: '3' }, { label: 'crosses', value: '4' }, { label: 'Blocks', value: '' }, { label: 'Through balls', value: '2' }]), [{ label: 'Crosses', value: '3' }, { label: 'Through balls', value: '2' }]);
  assert.equal(normalizeExtra(Array.from({ length: 20 }, (_, i) => ({ label: `N${i}`, value: '1' }))).length, 12);
  assert.equal(normalizeExtra('Crosses 3'), null);
});

test('a match keeps its numbers only when some were logged, and only played games keep the player\'s own', () => {
  const base = { date: '2026-09-01', opponent: 'Mainz', score: [1, 0] };
  const plain = normalizeMatch(base);
  assert.ok(!('stats' in plain) && !('team' in plain) && !('extra' in plain), 'a match with no numbers has no number fields');
  assert.equal(hasNumbers(plain), false);
  const full = normalizeMatch({ ...base, stats: { passes: '40' }, team: { possession: [55, 45] }, extra: [{ label: 'Crosses', value: '2' }] });
  assert.deepEqual(full.stats, { passes: 40 });
  assert.deepEqual(full.team, { possession: [55, 45] });
  assert.equal(hasNumbers(full), true);
  const benched = normalizeMatch({ ...base, played: false, stats: { passes: '40' }, team: { possession: [55, 45] } });
  assert.ok(!('stats' in benched), 'no player numbers for a game the player missed');
  assert.deepEqual(benched.team, { possession: [55, 45] }, 'the team facts still count');
  // A saved career opens the same way twice.
  const again = migrate({ ...sample(), matches: [full] }).matches[0];
  assert.deepEqual(again.stats, full.stats);
  assert.deepEqual(again.team, full.team);
});

test('numbers that cannot go together are pointed out', () => {
  assert.deepEqual(statProblems(normalizeMatch({ date: '2026-09-01', score: [1, 0], shots: 2, stats: { shotsOnTarget: 3 } })), ['Shots on target cannot be more than shots.']);
  assert.deepEqual(statProblems(normalizeMatch({ date: '2026-09-01', score: [1, 0], stats: { distance: 9, sprint: 9.5 } })), ['Distance sprinted cannot be more than distance covered.']);
  assert.deepEqual(statProblems(normalizeMatch({ date: '2026-09-01', score: [1, 0], team: { possession: [60, 30] } })), ['The two possession figures should add up to 100.']);
  assert.deepEqual(statProblems(normalizeMatch({ date: '2026-09-01', score: [1, 0], team: { possession: [51, 50] } })), [], 'rounding is allowed for');
  assert.deepEqual(statProblems(normalizeMatch({ date: '2026-09-01', score: [1, 0], team: { shots: [4, 9], shotsOnTarget: [5, 2] } })), ['A side cannot have more shots on target than shots.']);
  assert.deepEqual(statProblems(normalizeMatch({ date: '2026-09-01', score: [1, 0] })), []);
});

test('the form says which box holds something that is not a number', () => {
  assert.deepEqual(statInputProblems({ stats: { passes: '', dribbles: '4' }, team: { possession: ['', ''] } }), []);
  assert.deepEqual(statInputProblems({ stats: { passes: 'lots' } }), ['Passes: enter a whole number from 0 to 300.']);
  assert.deepEqual(statInputProblems({ stats: { passAccuracy: '120' } }), ['Pass accuracy: enter a percentage from 0 to 100.']);
  assert.deepEqual(statInputProblems({ team: { possession: ['55', 'x'] } }), ['Match facts, possession: enter a percentage from 0 to 100.']);
  assert.deepEqual(statInputProblems({ extra: [{ label: 'Crosses', value: '' }] }), ['Each other number needs a name and a value.']);
  assert.deepEqual(statInputProblems({ extra: [{ label: '', value: '' }] }), [], 'an empty row is ignored');
});

const v = { surname: 'Peralta', He: 'He' };

test('the coverage mentions only numbers that stand out, best first, never more than asked', () => {
  const m = normalizeMatch({ date: '2026-09-01', score: [3, 1], goals: [{ min: 12 }, { min: 50 }], stats: { passes: 54, passAccuracy: 91, keyPasses: 3, dribbles: 6, dribbleSuccess: 75, distance: 11.6, sprint: 2.4, xg: 0.7, tackles: 1 } });
  const two = statFacts(m, v, 2);
  assert.deepEqual(two, ['Peralta completed 91% of 54 passes, with 3 key passes.', 'He completed 6 dribbles (75% success).']);
  const all = statFacts(m, v, 9);
  assert.ok(all.includes('He scored from chances worth 0.7 expected goals.'), all.join(' | '));
  assert.ok(all.includes('He covered 11.6 km, 2.4 km of it at a sprint.'), all.join(' | '));
  assert.equal(all.length, 4, 'one tackle is not worth a sentence');
  const quiet = normalizeMatch({ date: '2026-09-01', score: [0, 0], stats: { passes: 8, passAccuracy: 60, dribbles: 1, distance: 9.1 } });
  assert.deepEqual(statFacts(quiet, v), [], 'nothing stands out, so nothing is said');
  const defender = normalizeMatch({ date: '2026-09-01', score: [0, 0], stats: { tackles: 5, interceptions: 3 } });
  assert.deepEqual(statFacts(defender, v), ['Peralta won 5 tackles and made 3 interceptions.']);
});

test('the team picture reads as one sentence, and only from facts on both sides', () => {
  const m = normalizeMatch({ date: '2026-09-01', score: [2, 1], team: { possession: [64, 36], shots: [18, 7], xg: [2.1, 0.6] } });
  assert.equal(teamLine(m, 'Barcelona', 'Sevilla'), 'Barcelona had 64% of the ball, 18 shots to 7 and an expected-goals count of 2.1 to 0.6 against Sevilla.');
  const one = normalizeMatch({ date: '2026-09-01', score: [2, 1], team: { shots: [18, null] } });
  assert.equal(teamLine(one, 'Barcelona', 'Sevilla'), null);
  assert.equal(teamLine(normalizeMatch({ date: '2026-09-01', score: [2, 1], team: { possession: [41, 59] } }), 'Barcelona', 'Sevilla'), 'Barcelona had 41% of the ball against Sevilla.');
});

test('the studio graphic adds the numbers that matter for the player\'s role', () => {
  const st = { shotsOnTarget: 4, xg: 1.3, dribbles: 5, keyPasses: 2, passes: 40, passAccuracy: 85, tackles: 6, interceptions: 2, possWon: 9, distance: 10.2 };
  assert.deepEqual(graphicRows(normalizeMatch({ date: '2026-09-01', score: [1, 0], position: 'ST', stats: st })), [['Shots on target', '4'], ['xG', '1.30'], ['Dribbles', '5']]);
  assert.deepEqual(graphicRows(normalizeMatch({ date: '2026-09-01', score: [1, 0], position: 'CM', stats: st })), [['Passes', '40 (85%)'], ['Key passes', '2'], ['Dribbles', '5']]);
  assert.deepEqual(graphicRows(normalizeMatch({ date: '2026-09-01', score: [1, 0], position: 'CB', stats: st })), [['Tackles won', '6'], ['Interceptions', '2'], ['Possession won', '9']]);
  assert.deepEqual(graphicRows(normalizeMatch({ date: '2026-09-01', score: [1, 0], position: 'GK', stats: { passes: 30, distance: 5.1 } })), [['Passes', '30'], ['Distance', '5.1 km']]);
  assert.deepEqual(graphicRows(normalizeMatch({ date: '2026-09-01', score: [1, 0] })), []);
});

test('a logged match puts its numbers in the report, the analysis and the studio graphic', () => {
  const s = variant((x) => {
    x.club = { id: 'arsenal' };
    const m = x.matches.find((y) => y.id === 'm06');
    m.shots = 6;
    m.stats = { passes: '54', passAccuracy: '91%', keyPasses: 3, dribbles: 6, dribbleSuccess: 75, shotsOnTarget: 5, xg: 1.1 };
    m.team = { possession: [58, 42], shots: [17, 8], xg: [2.6, 0.9] };
  });
  const b = world(s).bundles.find((x) => x.id === 'm06');
  const bbc = b.articles.find((a) => a.id === 'm06:bbc');
  assert.ok(bbc, 'a BBC report for an Arsenal hat-trick');
  assert.ok(bbc.body.includes('Arsenal had 58% of the ball, 17 shots to 8 and an expected-goals count of 2.6 to 0.9 against Inter.'), bbc.body.join(' | '));
  assert.ok(bbc.body.some((p) => p.startsWith('Peralta completed 91% of 54 passes')), bbc.body.join(' | '));
  const graphic = b.episodes.flatMap((e) => e.segments).map((sg) => sg.graphic).find((g) => g?.kind === 'stats' && g.title.endsWith('Inter'));
  assert.ok(graphic, 'a studio graphic for the game');
  assert.deepEqual(graphic.rows.slice(-3), [['Shots on target', '5'], ['xG', '1.10'], ['Dribbles', '6']]);
});

test('logging no numbers changes nothing in the coverage', () => {
  const before = world(sample());
  const after = world(variant((x) => { x.matches[3].extra = [{ label: '', value: '' }]; x.matches[3].stats = {}; }));
  assert.deepEqual(after.bundles.map((b) => b.articles.map((a) => a.body)), before.bundles.map((b) => b.articles.map((a) => a.body)));
  assert.equal(after.fame.fame, before.fame.fame);
});

const games = [
  { date: '2026-08-20', comp: 'league', score: [2, 0], goals: [{ min: 10 }], rating: 7.5, stats: { passes: 40, passAccuracy: 80, dribbles: 3, distance: 10 } },
  { date: '2026-08-27', comp: 'league', score: [1, 1], started: false, minutes: 25, rating: 6.5, stats: { passes: 10, passAccuracy: 100 } },
  { date: '2026-09-03', comp: 'ucl', stage: 'League phase', score: [3, 2], goals: [{ min: 5 }, { min: 60 }, { min: 88 }], assists: [{ min: 70 }], rating: 9.2, motm: true },
  { date: '2026-09-10', comp: 'cup', stage: 'Early round', score: [0, 1], played: false },
  { date: '2027-08-15', comp: 'league', score: [1, 0], goals: [{ min: 30 }], rating: 7.9 },
].map((x, i) => normalizeMatch({ id: `g${i}`, opponent: `Team ${i}`, position: 'ST', ...x }));

test('season totals add up what was logged, with pass accuracy weighted by passes', () => {
  const t = totals(games.slice(0, 4), 'ST');
  assert.equal(t.apps, 3, 'a game the player missed is not an appearance');
  assert.equal(t.starts, 2);
  assert.equal(t.minutes, 90 + 25 + 90);
  assert.equal(t.goals, 4);
  assert.equal(t.assists, 1);
  assert.equal(t.motm, 1);
  assert.equal(t.rating, 7.73);
  assert.equal(t.passes, 50);
  assert.equal(t.passAccuracy, 84, '(32 + 10) completed of 50');
  assert.equal(t.dribbles, 3);
  assert.equal(t.tackles, null, 'never logged is not zero');
  assert.equal(t.cleanSheets, null, 'clean sheets are counted for defenders and goalkeepers');
  assert.deepEqual(t.results, { W: 2, D: 1, L: 0 });
  assert.equal(t.minsPerGoal, 51);
  assert.equal(totals(games.slice(0, 1), 'CB').cleanSheets, 1);
  const by = byCompetition(games.slice(0, 4), 'ST');
  assert.deepEqual(by.map((g) => [g.name, g.apps, g.goals]), [['League', 2, 1], ['Champions League', 1, 3]]);
  assert.deepEqual(seasonsOf({ matches: games }), ['2026-27', '2027-28']);
});

test('milestones mark the firsts and the round numbers, each once, in the game they came in', () => {
  const s = { player: { position: 'ST' }, matches: games };
  const ms = milestones(s);
  const at = (id) => ms.find((x) => x.id === id)?.matchId;
  assert.equal(at('first-app'), 'g0');
  assert.equal(at('first-goal'), 'g0');
  assert.equal(ms.find((x) => x.id === 'first-goal').detail, "10'");
  assert.equal(at('first-hat-trick'), 'g2');
  assert.equal(at('first-assist'), 'g2');
  assert.equal(at('first-motm'), 'g2');
  assert.equal(at('first-ucl'), 'g2');
  assert.equal(at('first-ucl-goal'), 'g2');
  assert.equal(at('rating-9'), 'g2');
  assert.equal(at('first-brace'), undefined, 'a hat-trick is not a two-goal game');
  assert.equal(new Set(ms.map((x) => x.id)).size, ms.length, 'each milestone once');
  // Ten goals: reached in the game that takes the total past it.
  const many = Array.from({ length: 6 }, (_, i) => normalizeMatch({ id: `h${i}`, date: `2026-10-${String(i + 1).padStart(2, '0')}`, opponent: 'X', score: [2, 0], goals: [{ min: 10 }, { min: 20 }] }));
  const ten = milestones({ player: { position: 'ST' }, matches: many });
  assert.equal(ten.find((x) => x.id === 'goals-10')?.matchId, 'h4');
  assert.deepEqual(nextTarget(totals(many, 'ST')), { what: 'assists', n: 1, left: 1, from: 0 });
  assert.deepEqual(nextTarget({ goals: 23, assists: 2 }), { what: 'goals', n: 25, left: 2, from: 10 });
  assert.equal(nextTarget({ goals: 600, assists: 200 }), null, 'past every round number');
});

test('per-game averages count only the games that logged each number', () => {
  const av = statAverages(games);
  const get = (id) => av.find((x) => x.id === id);
  assert.deepEqual(get('passes'), { id: 'passes', label: 'Passes', kind: 'int', avg: 25, games: 2 });
  assert.equal(get('passAccuracy').avg, 84, 'weighted by passes: 42 of 50');
  assert.equal(get('dribbles').avg, 3);
  assert.equal(get('distance').avg, 10);
  assert.equal(get('tackles'), undefined, 'never logged, so not shown');
  assert.deepEqual(statAverages(games.filter((m) => !m.stats)), []);
});

test('personal bests name the game they came in, the first one on a tie', () => {
  const b = bests(games);
  const get = (id) => b.find((x) => x.id === id);
  assert.deepEqual([get('rating').value, get('rating').matchId], ['9.2', 'g2']);
  assert.deepEqual([get('goals').value, get('goals').matchId], ['3', 'g2']);
  assert.deepEqual([get('assists').value, get('assists').matchId], ['1', 'g2']);
  assert.deepEqual([get('contrib').value, get('contrib').matchId], ['4', 'g2']);
  // Runs count appearances: g3 was missed (not played), so g2 and g4 are two in a row; g1 broke the first.
  assert.deepEqual([get('scoring-run').value, get('scoring-run').matchId], ['2 games', 'g4']);
  const run = bests([...games, normalizeMatch({ id: 'g5', date: '2027-08-22', opponent: 'Team 5', score: [1, 0], goals: [{ min: 3 }] })]).find((x) => x.id === 'scoring-run');
  assert.deepEqual([run.value, run.matchId], ['3 games', 'g5']);
  assert.equal(bests(games.slice(0, 2)).find((x) => x.id === 'scoring-run'), undefined, 'one goal is not a run');
  assert.deepEqual(bests([]), []);
});

test('every stat id is unique, and the team list knows what a percentage is', () => {
  assert.equal(new Set(PLAYER_STATS.map((s) => s.id)).size, PLAYER_STATS.length);
  assert.equal(new Set(TEAM_STATS.map((s) => s.id)).size, TEAM_STATS.length);
  assert.equal(TEAM_STATS.find((s) => s.id === 'possession').kind, 'pct');
});
