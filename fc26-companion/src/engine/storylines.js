// Storylines: what the football world is talking about, detected from the logged career.
// Each one has a type, an intensity (0-1) and the facts that back it up, so the writing
// can say why a debate is happening.
import { computeStats, result, compInfo, isTopOpponent, goalDrought, roleGroup, ageAt, clubAt } from './career.js';
import { REG, derbyName } from './registry.js';
import { stageOf, hypeGap } from './fame.js';
import { ageCompare, mean, daysBetween } from './util.js';

export const STORY_TITLES = {
  'hat-trick': 'Hat-trick',
  'record-age': 'Record watch',
  'first-goal': 'First goal',
  'first-ucl-goal': 'First Champions League goal',
  'breakout': 'Breakout',
  'elite-young': 'Elite young player?',
  'overhyped': 'Overhyped?',
  'big-game': 'Big-game player',
  'drought': 'Goal drought',
  'slump': 'Loss of form',
  'hot-streak': 'Hot streak',
  'new-club': 'New club',
  'transfer-saga': 'Transfer talk',
  'national-wave': 'National pride',
  'comeback': 'Back from injury',
  'derby': 'Derby day',
  'red-card': 'Red card',
};

// History: played matches before and including `m` (chronological). fsBefore/fsAfter: fame states.
export function matchStorylines(state, m, history, fsBefore, fsAfter, eventsSoFar) {
  const out = [];
  const add = (type, intensity, facts = {}) => out.push({ type, title: STORY_TITLES[type], intensity: Math.min(1, intensity), facts });
  const age = ageAt(state, m.date);
  const ci = compInfo(m);
  const group = roleGroup(m.position);
  const g = m.goals.length;
  const res = result(m);
  const prev = history.slice(0, -1).filter((x) => x.played);
  const prevStats = computeStats(prev);
  const recent = history.filter((x) => x.played).slice(-5);
  const recentAvg = mean(recent.filter((x) => x.rating != null), (x) => x.rating);
  const stageB = stageOf(fsBefore.fame).id;
  const stageA = stageOf(fsAfter.fame).id;

  if (g >= 3) add('hat-trick', 1, { goals: g });

  if (g >= 3 && ci.isUCL && age) {
    const younger = REG.benchmarks.uclHatTricks.filter((b) => ageCompare(age, b) < 0);
    const youngest = REG.benchmarks.uclHatTricks.find((b) => b.id === 'raul');
    add('record-age', younger.length ? 1 : 0.6, {
      age,
      beats: younger.map((b) => b.id),
      youngest: ageCompare(age, youngest) < 0,
      debut: !prev.some((x) => x.comp === 'ucl'),
    });
  }

  if (g > 0 && prevStats.goals === 0) add('first-goal', 0.9, {});
  if (g > 0 && ci.isUCL && !prev.some((x) => x.comp === 'ucl' && x.goals.length)) add('first-ucl-goal', 0.85, {});

  const big = isTopOpponent(m) && (g > 0 || m.assists.length > 0 || (m.rating ?? 0) >= 8);
  if (big) {
    const priorBig = prev.filter((x) => isTopOpponent(x) && (x.goals.length || x.assists.length)).length;
    add('big-game', 0.5 + Math.min(0.4, priorBig * 0.15), { priorBig });
  }

  if (age && age.years <= 21 && stageA > stageB && stageA >= 3) add('breakout', 0.9, { stage: stageA });
  else if (age && age.years <= 21 && stageA === 3 && history.filter((x) => x.played).length <= 25) add('breakout', 0.5, { stage: stageA });

  const spectacular = (g >= 2 || (g >= 1 && m.assists.length >= 1) || (m.rating ?? 0) >= 8.8) && (ci.isUCL || isTopOpponent(m) || ci.knockout);
  if (age && age.years <= 21 && spectacular) add('elite-young', 0.85, { age });

  const gap = hypeGap(fsBefore);
  const poor = (m.rating != null && m.rating < 6.3) || (m.played && group === 'att' && g === 0 && m.assists.length === 0 && (m.rating ?? 6.5) < 6.6);
  if (poor && stageB >= 3 && (gap > 8 || (ci.isUCL && stageB >= 3))) add('overhyped', 0.6 + Math.min(0.4, gap / 40), { gap });

  if (group === 'att') {
    const d = goalDrought(history);
    if (d >= 5) add('drought', Math.min(1, d / 10), { matches: d });
  }
  if (recent.length >= 4 && recentAvg && recentAvg < 6.3) add('slump', 0.6, { avg: recentAvg });
  const streak = (() => {
    let n = 0;
    for (let i = history.length - 1; i >= 0; i--) {
      const x = history[i];
      if (!x.played) continue;
      if (x.goals.length || x.assists.length) n += 1;
      else break;
    }
    return n;
  })();
  if (streak >= 4) add('hot-streak', Math.min(1, streak / 7), { matches: streak });

  const club = clubAt(state, m.date);
  const lastMove = [...eventsSoFar].reverse().find((e) => e.type === 'transfer');
  if (lastMove && !compInfo(m).isIntl) {
    // Club games only: national-team matches are not games for the new club.
    const sinceMove = history.filter((x) => x.date >= lastMove.date && x.played && !compInfo(x).isIntl).length;
    if (sinceMove <= 5) add('new-club', 0.7, { club: club.short, games: sinceMove, from: lastMove.fromShort || '' });
  }
  // A bid stops being a live story once the player has moved since it.
  const recentBid = [...eventsSoFar].reverse().find((e) => e.type === 'bid' && daysBetween(e.date, m.date) <= 45 && !(lastMove && lastMove.date >= e.date));
  if (recentBid) add('transfer-saga', recentBid.status === 'bid' ? 0.8 : 0.5, { club: recentBid.club?.short || 'another club', status: recentBid.status });

  const lastInjury = [...eventsSoFar].reverse().find((e) => e.type === 'injury' || e.type === 'return');
  if (lastInjury && daysBetween(lastInjury.date, m.date) <= 30 && history.filter((x) => x.date > lastInjury.date && x.played).length <= 2) add('comeback', 0.6, {});

  if (ci.isIntl && state.player.depth !== 0.1) {
    const nat = REG.nations.get(state.player.nation);
    const depth = state.player.depth ?? nat?.depth ?? 0.5;
    if (depth >= 0.85 && (g || m.assists.length || stageA >= 3)) add('national-wave', 0.9, {});
  }

  const oppClub = [...REG.clubs.values()].find((c) => c.name.toLowerCase() === m.opponent.toLowerCase() || c.short.toLowerCase() === m.opponent.toLowerCase());
  const derby = oppClub ? derbyName(club.id, oppClub.id) : null;
  if (derby) add('derby', 0.7, { name: derby });
  if (m.red) add('red-card', 0.8, {});

  return out.sort((a, b) => b.intensity - a.intensity);
}

// Season-level summary for the home screen.
export function seasonStorylines(state, matches, fs) {
  const s = computeStats(matches.filter((x) => x.played));
  const out = [];
  const stage = stageOf(fs.fame);
  out.push({ type: 'stage', title: stage.name, text: `Fame ${Math.round(fs.fame)} of 100.` });
  if (s.goals) out.push({ type: 'numbers', title: 'Season so far', text: `${s.goals} goals and ${s.assists} assists in ${s.apps} games.` });
  return out;
}

export function leadStory(stories) {
  return stories[0] || null;
}

// Did ratings or results in a recent window turn? Used by debates.
export function formLine(history, n = 5) {
  const rec = history.filter((x) => x.played).slice(-n);
  const goals = rec.reduce((t, x) => t + x.goals.length, 0);
  const assists = rec.reduce((t, x) => t + x.assists.length, 0);
  const rated = rec.filter((x) => x.rating != null);
  const avg = rated.length ? mean(rated, (x) => x.rating) : null;
  const wins = rec.filter((x) => result(x) === 'W').length;
  return { n: rec.length, goals, assists, avg, wins };
}

// What the media know before kick-off: only the career up to the last game, never tonight's result.
export function preMatchStorylines(state, m, prevHistory, fsBefore, eventsSoFar) {
  const out = [];
  const add = (type, intensity, facts = {}) => out.push({ type, title: STORY_TITLES[type], intensity: Math.min(1, intensity), facts });
  const age = ageAt(state, m.date);
  const ci = compInfo(m);
  const played = prevHistory.filter((x) => x.played);
  const stage = stageOf(fsBefore.fame).id;
  let streak = 0;
  for (let i = played.length - 1; i >= 0; i--) {
    if (played[i].goals.length || played[i].assists.length) streak += 1;
    else break;
  }
  if (streak >= 4) add('hot-streak', Math.min(1, streak / 7), { matches: streak });
  if (roleGroup(m.position) === 'att') {
    const d = goalDrought(played);
    if (d >= 5) add('drought', Math.min(1, d / 10), { matches: d });
  }
  if (age && age.years <= 21 && stage >= 3) add('breakout', 0.6, { stage });
  const club = clubAt(state, m.date);
  const lastMove = [...eventsSoFar].reverse().find((e) => e.type === 'transfer');
  if (lastMove && !ci.isIntl) {
    const sinceMove = played.filter((x) => x.date >= lastMove.date && !compInfo(x).isIntl).length;
    if (sinceMove < 5) add('new-club', 0.7, { club: club.short, games: sinceMove, from: lastMove.fromShort || '' });
  }
  // A bid stops being a live story once the player has moved since it.
  const recentBid = [...eventsSoFar].reverse().find((e) => e.type === 'bid' && daysBetween(e.date, m.date) <= 45 && !(lastMove && lastMove.date >= e.date));
  if (recentBid) add('transfer-saga', recentBid.status === 'bid' ? 0.8 : 0.5, { club: recentBid.club?.short || 'another club', status: recentBid.status });
  const lastInjury = [...eventsSoFar].reverse().find((e) => e.type === 'injury' || e.type === 'return');
  if (lastInjury && daysBetween(lastInjury.date, m.date) <= 30 && played.filter((x) => x.date > lastInjury.date).length < 2) add('comeback', 0.6, {});
  if (ci.isIntl) {
    const nat = REG.nations.get(state.player.nation);
    const depth = state.player.depth ?? nat?.depth ?? 0.5;
    if (depth >= 0.85) add('national-wave', 0.7, {});
  }
  const oppClub = [...REG.clubs.values()].find((c) => c.name.toLowerCase() === m.opponent.toLowerCase() || c.short.toLowerCase() === m.opponent.toLowerCase());
  const derby = oppClub ? derbyName(club.id, oppClub.id) : null;
  if (derby) add('derby', 0.7, { name: derby });
  return out.sort((a, b) => b.intensity - a.intensity);
}

// The match as the media saw it before kick-off: fixture details only, no result.
export function preMatchView(m) {
  return { ...m, goals: [], assists: [], score: [0, 0], ht: null, pens: null, rating: null, motm: false, red: false, redMin: null, yellow: 0, penMissed: 0, moments: [], shots: null, saves: null };
}
