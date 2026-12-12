// The calendar: games entered before they are played (engine/calendar.js), the pictures Claude
// reads onto it (engine/ai.js), and how a logged game comes off it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { migrate, normalizeFixture } from '../src/engine/career.js';
import { nextFixture, upcomingFixtures, pastFixtures, fixtureFor, mergeFixtures, sameSide, knownClub, lastLogged, CALENDAR_MAX } from '../src/engine/calendar.js';
import { fixturesPrompt, readFixtures, fixtureDate, mapStage, seasonYears } from '../src/engine/ai.js';
import { toDocs, fromDocs, cidOf } from '../src/ui/store.js';
import { sample, world, preview } from './helpers.js';

const fx = (over) => normalizeFixture({ id: `f-${over.opponent}`, comp: 'league', home: true, ...over });

test('a fixture is kept tidy, and the old single next fixture moves onto the calendar', () => {
  assert.equal(normalizeFixture({ date: '2027-10-20' }), null, 'no opponent');
  assert.equal(normalizeFixture({ opponent: 'Liverpool' }), null, 'no date');
  assert.equal(normalizeFixture({ date: '20/10/2027', opponent: 'Liverpool' }), null, 'a date the form would not give');
  const f = normalizeFixture({ id: 'x', date: '2027-10-20', opponent: '  Liverpool   FC ', comp: 'nonsense', home: false, kickoff: '25:00', from: 'somewhere', extra: 1 });
  assert.deepEqual(f, { id: 'x', date: '2027-10-20', comp: 'league', stage: '', opponent: 'Liverpool FC', home: false, kickoff: '', from: 'hand' });
  assert.equal(normalizeFixture({ date: '2027-10-20', opponent: 'Liverpool', kickoff: '21:00' }).kickoff, '21:00');
  assert.ok(normalizeFixture({ date: '2027-10-20', opponent: 'Liverpool' }).id, 'an id is given');

  // A career saved by an earlier version: its one next fixture is now the first game on the calendar.
  const old = sample();
  delete old.fixtures;
  old.upcoming = { id: 'm17', date: '2027-10-20', comp: 'ucl', stage: 'League phase', opponent: 'Liverpool', home: true };
  const s = migrate(old);
  assert.equal('upcoming' in s, false);
  assert.deepEqual(s.fixtures.map((x) => [x.id, x.opponent, x.comp]), [['m17', 'Liverpool', 'ucl']]);
  // ...unless that game was already logged (the match took the fixture's id).
  const logged = sample();
  delete logged.fixtures;
  logged.upcoming = { id: 'm16', date: '2027-10-12', comp: 'intl-comp', opponent: 'Panama', home: true };
  assert.deepEqual(migrate(logged).fixtures, []);
  // Broken or repeated games are dropped; the rest come back in date order.
  const messy = sample();
  messy.fixtures = [fx({ opponent: 'Valencia', date: '2027-11-22' }), { date: 'soon' }, fx({ opponent: 'Sevilla', date: '2027-10-24' }), fx({ opponent: 'Valencia', date: '2027-11-22' })];
  assert.deepEqual(migrate(messy).fixtures.map((x) => x.opponent), ['Sevilla', 'Valencia']);
});

test('the next game, the games to come and the ones played but not logged', () => {
  const s = migrate(sample());
  assert.equal(lastLogged(s), '2027-10-12');
  assert.equal(nextFixture(s).opponent, 'Liverpool');
  assert.deepEqual(upcomingFixtures(s).map((f) => f.opponent), ['Liverpool', 'Sevilla', 'Athletic', 'Napoli', 'Atlético', 'Valencia']);
  assert.deepEqual(pastFixtures(s), []);
  // A game dated before the last one logged is past: logged later, or taken off.
  s.fixtures.push(fx({ opponent: 'Getafe', date: '2027-10-05' }));
  assert.deepEqual(pastFixtures(s).map((f) => f.opponent), ['Getafe']);
  assert.equal(nextFixture(s).opponent, 'Liverpool', 'a past game is never the next one');
  // A new career: every game is to come.
  const fresh = { matches: [], fixtures: [fx({ opponent: 'Sevilla', date: '2027-10-24' }), fx({ opponent: 'Getafe', date: '2027-10-05' })] };
  assert.equal(nextFixture(fresh).opponent, 'Getafe');
  assert.deepEqual(pastFixtures(fresh), []);
  assert.equal(nextFixture({ matches: [], fixtures: [] }), null);
});

test('a logged game is matched to its fixture by opponent and date, under any of its names', () => {
  assert.ok(sameSide('Man City', 'Manchester City'));
  assert.ok(sameSide('Liverpool', 'Liverpool FC'));
  assert.ok(sameSide('Panamá', 'Panama'));
  assert.ok(sameSide('Atletico', 'Atlético Madrid'));
  assert.ok(!sameSide('Inter', 'Milan'));
  assert.ok(!sameSide('Real Madrid', 'Real Betis'));
  assert.ok(!sameSide('LIV', 'Liverpool'), 'an abbreviation is left for the owner to check');
  assert.equal(knownClub('FC Barcelona').short, 'Barcelona');
  const s = migrate(sample());
  assert.equal(fixtureFor(s, { opponent: 'Liverpool FC', date: '2027-10-21' })?.id, 'm17', 'a day late in the game');
  assert.equal(fixtureFor(s, { opponent: 'Liverpool', date: '2027-10-30' }), null, 'too far from the date');
  assert.equal(fixtureFor(s, { opponent: 'Napoli', date: '2027-10-20' }), null, 'another opponent');
  // Two games against the same side: the closer date wins.
  s.fixtures.push(fx({ id: 'cup', opponent: 'Sevilla', date: '2027-10-27', comp: 'cup' }));
  assert.equal(fixtureFor(s, { opponent: 'Sevilla', date: '2027-10-26' }).id, 'cup');
});

test('games added twice are updated, not repeated, and the calendar has a limit', () => {
  const list = migrate(sample()).fixtures;
  const out = mergeFixtures(list, [
    { date: '2027-10-21', opponent: 'Liverpool FC', comp: 'ucl', stage: 'League phase', home: true },
    { date: '2027-12-01', opponent: 'Napoli', comp: 'ucl', stage: 'League phase', home: true },
    { date: 'bad', opponent: 'Nobody' },
  ]);
  assert.equal(out.added, 1, 'Napoli in December is a new game');
  assert.equal(out.updated, 1, 'Liverpool moved a day');
  const liv = out.list.find((f) => f.id === 'm17');
  assert.equal(liv.date, '2027-10-21');
  assert.equal(liv.kickoff, '21:00', 'a kick-off time already on the calendar is kept');
  assert.equal(out.list.length, list.length + 1);
  assert.deepEqual(out.list.map((f) => f.date), [...out.list.map((f) => f.date)].sort(), 'in date order');
  // The same game again changes nothing.
  const again = mergeFixtures(out.list, [{ date: '2027-12-01', opponent: 'Napoli', comp: 'ucl', stage: 'League phase', home: true }]);
  assert.deepEqual([again.added, again.updated, again.same], [0, 0, 1]);
  // More than a season's worth is cut at the limit.
  const many = Array.from({ length: CALENDAR_MAX + 10 }, (_, i) => ({ date: `2028-${String(1 + Math.floor(i / 28)).padStart(2, '0')}-${String(1 + (i % 28)).padStart(2, '0')}`, opponent: `Club ${i}` }));
  const full = mergeFixtures([], many);
  assert.equal(full.list.length, CALENDAR_MAX);
  assert.equal(full.dropped, 10);
});

test('the next game on the calendar gets the build-up, and logging it keeps what was said before it', () => {
  const s = sample();
  const pv = preview(world(s));
  assert.equal(pv.fixture.id, 'm17');
  assert.equal(pv.match.opponent, 'Liverpool');
  // Take Liverpool off: the build-up moves to the next game.
  s.fixtures = s.fixtures.filter((f) => f.id !== 'm17');
  const pv2 = preview(world(s));
  assert.equal(pv2.fixture.opponent, 'Sevilla');
  assert.equal(pv2.match.home, false);
  // No games: no build-up.
  s.fixtures = [];
  assert.equal(preview(world(s)), null);
});

test('calendar games are saved with the season they are played in', () => {
  const s = migrate(sample());
  s.fixtures.push(fx({ id: 'f-feb', opponent: 'Getafe', date: '2028-02-10' }));
  const docs = toDocs(s);
  const cid = cidOf(s);
  for (const f of s.fixtures) assert.ok(docs.has(`s~${cid}~2027-28/items/f~${f.id}`), f.id);
  assert.equal(JSON.parse(docs.get('career')).upcoming, undefined);
  const back = fromDocs(docs);
  assert.deepEqual(back.fixtures, s.fixtures);
});

test('dates, stages and seasons from a reading', () => {
  assert.deepEqual(seasonYears('2027-28'), [2027, 2028]);
  assert.equal(seasonYears('2027'), null);
  assert.equal(fixtureDate('2027-10-20', '2027-28'), '2027-10-20');
  assert.equal(fixtureDate('10-20', '2027-28'), '2027-10-20', 'autumn is the first year');
  assert.equal(fixtureDate('--02-14', '2027-28'), '2028-02-14', 'spring is the second');
  assert.equal(fixtureDate('2027-02-30', '2027-28'), '', 'no such day');
  assert.equal(fixtureDate('20 October', '2027-28'), '');
  assert.equal(fixtureDate(null, '2027-28'), '');
  assert.equal(mapStage('MD3', 'ucl'), 'League phase');
  assert.equal(mapStage('Quarter-final', 'ucl'), 'Quarter-finals');
  assert.equal(mapStage('Round of 16', 'cup'), 'Round of 16');
  assert.equal(mapStage('Group B', 'world-cup'), 'Group stage');
  assert.equal(mapStage('Final', 'league'), '', 'a league has no stages');
  assert.equal(mapStage(null, 'ucl'), '');
});

test('a reading becomes games to check, and nothing the pictures did not show', () => {
  const s = migrate(sample());
  const reading = {
    fc: true,
    unclear: 'The last row was blurred.',
    fixtures: [
      { date: '2027-10-20', opponent: 'Liverpool FC', home: true, competition: 'UEFA Champions League', stage: 'MD3', kickoff: '21:00', sure: true },
      { date: '10-24', opponent: '@ Sevilla', home: null, competition: 'LALIGA EA SPORTS', stage: null, kickoff: '18.30', sure: true },
      { date: '2027-10-31', opponent: null, home: false, competition: null, stage: null, kickoff: null, sure: false },
      { date: '2027-11-02', opponent: 'Real Madrid', home: true, competition: 'LaLiga', sure: true },
      { date: '2027-02-30', opponent: 'Getafe', home: true },
      { date: '2028-08-10', opponent: 'Napoli', home: false, competition: 'Champions League', stage: 'Quarter-final' },
      { date: '2027-11-07', opponent: 'Atleti', home: true, competition: 'LaLiga', sure: false },
      { date: '2027-10-20', opponent: 'Liverpool', home: true, competition: 'UEFA Champions League' },
      'nonsense',
    ],
  };
  const out = readFixtures(reading, s, '2027-28');
  const by = (name) => out.fixtures.find((f) => f.opponent === name);
  assert.deepEqual(out.fixtures.map((f) => f.opponent), ['Liverpool', 'Sevilla', '', 'Atlético', 'Napoli'], 'in date order, known clubs by their usual name, the repeat and our own club left out');
  assert.deepEqual(out.fixtures.map((f) => f.id), ['read-0', 'read-1', 'read-2', 'read-3', 'read-4']);
  const liv = by('Liverpool');
  assert.deepEqual([liv.comp, liv.stage, liv.home, liv.kickoff, liv.from, liv.keep, liv.check], ['ucl', 'League phase', true, '21:00', 'picture', true, []]);
  const sev = by('Sevilla');
  assert.deepEqual([sev.date, sev.comp, sev.home, sev.kickoff], ['2027-10-24', 'league', false, '18:30'], '"@" is away, the year from the season');
  const blank = out.fixtures.find((f) => !f.opponent);
  assert.equal(blank.keep, false, 'a crest that could not be named waits for the owner');
  assert.ok(blank.check.includes('opponent') && blank.check.includes('competition'));
  assert.ok(by('Atlético').check.includes('opponent'), 'a name Claude was unsure of is flagged');
  assert.ok(by('Napoli').check.includes('date'), 'a date outside the season is flagged');
  assert.equal(by('Napoli').stage, 'Quarter-finals');
  assert.ok(out.warnings.some((w) => /own club/.test(w)));
  assert.ok(out.warnings.some((w) => /no date/.test(w)));
  assert.ok(out.warnings.some((w) => /outside the 2027-28 season/.test(w)));
  assert.ok(out.warnings.includes('Claude noted: The last row was blurred.'));
  // Not a fixture list at all.
  assert.deepEqual(readFixtures({ fc: false, fixtures: [] }, s, '2027-28'), { fixtures: [], warnings: ['Claude did not find a fixture list in these pictures.'] });
  assert.deepEqual(readFixtures('garbage', s, '2027-28').fixtures, []);
  assert.deepEqual(readFixtures(null, s, '2027-28').fixtures, []);
});

test('the instructions for reading fixtures name the club, the season and the rule on crests', () => {
  const s = migrate(sample());
  const p = fixturesPrompt(s, '2027-28');
  assert.match(p, /EA SPORTS FC 26 Player Career/);
  assert.match(p, /"Real Madrid"/);
  assert.match(p, /the Dominican Republic/);
  assert.match(p, /from July to December is in 2027, and from January to June in 2028/);
  assert.match(p, /name the club only if you recognise the crest with certainty/);
  assert.match(p, /never add a game, a date or an opponent that is not shown/);
  assert.doesNotMatch(p, /Peralta/, 'the player\'s name is not needed to read a fixture list');
});
