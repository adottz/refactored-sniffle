// The owner's calendar: games entered before they are played, typed in one at a time or read by
// Claude from pictures of the game's calendar (engine/ai.js reads them, the owner checks them
// before anything is added). Games can be added at any point in the season: a Champions League
// draw, a cup tie, a rearranged date.
//
// The next game gets the build-up coverage on Matchday. Logging it takes it off the calendar, and
// the logged match keeps the fixture's id, so what the studio predicted before the game is
// remembered after it. A game dated on or before the last one logged is past: the Log screen
// offers to log it or take it off.
import { findClubByName, fold } from './registry.js';
import { normalizeFixture, fixtureOrder } from './career.js';
import { daysBetween } from './util.js';

// More than a season's games, whatever a reading says.
export const CALENDAR_MAX = 120;
// A game in the game can move a few days (television picks, a cup replay): the same opponent
// within this many days is the same game.
export const SAME_GAME_DAYS = 3;

export const sortFixtures = (list) => [...(list || [])].sort(fixtureOrder);

// The date of the last match logged; '' before the first.
export function lastLogged(state) {
  let last = '';
  for (const m of state?.matches || []) if (m.date > last) last = m.date;
  return last;
}

export function upcomingFixtures(state) {
  const last = lastLogged(state);
  return sortFixtures((state?.fixtures || []).filter((f) => f.date > last));
}

export function pastFixtures(state) {
  const last = lastLogged(state);
  return last ? sortFixtures((state?.fixtures || []).filter((f) => f.date <= last)) : [];
}

export const nextFixture = (state) => upcomingFixtures(state)[0] || null;

// Two names for the same side: "Man City" and "Manchester City", "Panamá" and "Panama",
// "Liverpool" and "Liverpool FC".
const CLUB_WORDS = /\b(fc|cf|afc|sc|ac|club|football)\b/g;
const bare = (x) => fold(x).replace(CLUB_WORDS, ' ').replace(/\s+/g, ' ').trim();
// A club the registry knows, under any of its names, with or without "FC".
export const knownClub = (name) => (name ? findClubByName(name) || findClubByName(bare(name)) : null);

export function sameSide(a, b) {
  if (!a || !b) return false;
  if (fold(a) === fold(b)) return true;
  const ca = knownClub(a);
  const cb = knownClub(b);
  if (ca && cb) return ca.id === cb.id;
  const x = bare(a);
  return x.length >= 3 && x === bare(b);
}

const near = (a, b) => Math.abs(daysBetween(a, b)) <= SAME_GAME_DAYS;

// The fixture a match was, when it was on the calendar: the same opponent, a few days either way;
// the closest date wins.
export function fixtureFor(state, match) {
  if (!match?.opponent || !/^\d{4}-\d{2}-\d{2}$/.test(String(match.date || ''))) return null;
  const hits = (state?.fixtures || []).filter((f) => sameSide(f.opponent, match.opponent) && near(f.date, match.date));
  return hits.sort((a, b) => Math.abs(daysBetween(a.date, match.date)) - Math.abs(daysBetween(b.date, match.date)))[0] || null;
}

// New games onto the calendar. One already there (the same opponent, a few days either way) is
// updated in place and keeps its id, so reading the same pictures twice adds nothing twice.
export function mergeFixtures(list, adds) {
  const out = (list || []).map((f) => ({ ...f }));
  let added = 0;
  let updated = 0;
  let same = 0;
  for (const raw of adds || []) {
    const a = normalizeFixture(raw);
    if (!a) continue;
    const i = out.findIndex((f) => f.id === a.id || (sameSide(f.opponent, a.opponent) && near(f.date, a.date)));
    if (i >= 0) {
      // A kick-off time or a stage already on the calendar is kept when the new reading has none.
      const next = { ...a, id: out[i].id, kickoff: a.kickoff || out[i].kickoff, stage: a.stage || out[i].stage };
      if (['date', 'comp', 'stage', 'opponent', 'home', 'kickoff'].some((k) => out[i][k] !== next[k])) updated += 1;
      else same += 1;
      out[i] = { ...next, from: out[i].from };
    } else {
      out.push(a);
      added += 1;
    }
  }
  const sorted = sortFixtures(out);
  return { list: sorted.slice(0, CALENDAR_MAX), added, updated, same, dropped: Math.max(0, sorted.length - CALENDAR_MAX) };
}

// "Liverpool (H)", "at Liverpool": how a fixture reads in a list.
export const venueShort = (f) => (f.home ? 'H' : 'A');
