// Match numbers beyond the basics (from the game's post-match screens, read from a screenshot or
// typed in), season totals, and career milestones. Everything here is a fact the player logged:
// nothing is estimated or made up.
import { round } from './util.js';
import { result, roleGroup, isCleanSheet, compInfo, seasonOf, baseMinute } from './career.js';

// The player's own numbers. kind: int (a count), pct (0-100), dec (two decimals), km (one decimal).
export const PLAYER_STATS = [
  { id: 'shotsOnTarget', label: 'Shots on target', kind: 'int', max: 40 },
  { id: 'xg', label: 'Expected goals (xG)', kind: 'dec', max: 10 },
  { id: 'passes', label: 'Passes', kind: 'int', max: 300 },
  { id: 'passAccuracy', label: 'Pass accuracy (%)', kind: 'pct' },
  { id: 'keyPasses', label: 'Key passes', kind: 'int', max: 40 },
  { id: 'dribbles', label: 'Dribbles completed', kind: 'int', max: 60 },
  { id: 'dribbleSuccess', label: 'Dribble success (%)', kind: 'pct' },
  { id: 'tackles', label: 'Tackles won', kind: 'int', max: 40 },
  { id: 'tackleSuccess', label: 'Tackle success (%)', kind: 'pct' },
  { id: 'interceptions', label: 'Interceptions', kind: 'int', max: 40 },
  { id: 'possWon', label: 'Possession won', kind: 'int', max: 80 },
  { id: 'possLost', label: 'Possession lost', kind: 'int', max: 100 },
  { id: 'distance', label: 'Distance covered (km)', kind: 'km', max: 20 },
  { id: 'sprint', label: 'Distance sprinted (km)', kind: 'km', max: 10 },
  { id: 'fouls', label: 'Fouls committed', kind: 'int', max: 20 },
  { id: 'offsides', label: 'Offsides', kind: 'int', max: 20 },
];

// Team match facts, as [your side, the opponent].
export const TEAM_STATS = [
  { id: 'possession', label: 'Possession (%)', kind: 'pct' },
  { id: 'shots', label: 'Shots', kind: 'int', max: 60 },
  { id: 'shotsOnTarget', label: 'Shots on target', kind: 'int', max: 40 },
  { id: 'xg', label: 'Expected goals (xG)', kind: 'dec', max: 10 },
  { id: 'passes', label: 'Passes', kind: 'int', max: 1500 },
  { id: 'passAccuracy', label: 'Pass accuracy (%)', kind: 'pct' },
  { id: 'tackles', label: 'Tackles', kind: 'int', max: 100 },
  { id: 'corners', label: 'Corners', kind: 'int', max: 30 },
  { id: 'fouls', label: 'Fouls', kind: 'int', max: 40 },
  { id: 'offsides', label: 'Offsides', kind: 'int', max: 20 },
];

const PS = new Map(PLAYER_STATS.map((s) => [s.id, s]));
const TS = new Map(TEAM_STATS.map((s) => [s.id, s]));

// "87%", "10,4 km", " 12 " -> a number in range for its kind, or null.
export function statValue(def, x) {
  if (x === '' || x == null || typeof x === 'boolean') return null;
  const s = String(x).trim().replace(',', '.').replace(/[^0-9.\-]/g, '');
  if (!s || s === '.' || s === '-') return null;
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) return null;
  if (def.kind === 'pct') return n > 100 ? null : Math.round(n);
  if (def.kind === 'dec') return n > def.max ? null : round(n, 2);
  if (def.kind === 'km') return n > def.max ? null : round(n, 1);
  return n > def.max ? null : Math.round(n);
}

export function normalizeStats(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    const def = PS.get(k);
    if (!def) continue;
    const n = statValue(def, v);
    if (n != null) out[k] = n;
  }
  return Object.keys(out).length ? out : null;
}

export function normalizeTeam(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    const def = TS.get(k);
    if (!def || !Array.isArray(v)) continue;
    const a = statValue(def, v[0]);
    const b = statValue(def, v[1]);
    if (a == null && b == null) continue;
    out[k] = [a, b];
  }
  return Object.keys(out).length ? out : null;
}

// Anything else the screens showed ("Crosses: 3"): short labelled text, kept as written.
export function normalizeExtra(raw) {
  if (!Array.isArray(raw)) return null;
  const out = [];
  for (const x of raw) {
    const label = String(x?.label ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
    const value = String(x?.value ?? '').replace(/\s+/g, ' ').trim().slice(0, 24);
    if (label && value && !out.some((o) => o.label.toLowerCase() === label.toLowerCase())) out.push({ label, value });
    if (out.length >= 12) break;
  }
  return out.length ? out : null;
}

// What a box takes, for the form's messages: "a whole number from 0 to 300", "0 to 100".
export function rangeText(def) {
  if (def.kind === 'pct') return 'a percentage from 0 to 100';
  if (def.kind === 'km') return `a distance in km from 0 to ${def.max}`;
  if (def.kind === 'dec') return `a number from 0 to ${def.max}, such as 1.25`;
  return `a whole number from 0 to ${def.max}`;
}

// Boxes on the form with something in them that is not a number in range, as sentences. An empty
// box is fine: every number here is optional.
export function statInputProblems(d) {
  const errs = [];
  const filled = (x) => x !== '' && x != null && String(x).trim() !== '';
  for (const def of PLAYER_STATS) {
    const x = d?.stats?.[def.id];
    if (filled(x) && statValue(def, x) == null) errs.push(`${def.label.replace(/ \(.*\)$/, '')}: enter ${rangeText(def)}.`);
  }
  for (const def of TEAM_STATS) {
    const pair = d?.team?.[def.id];
    if (!Array.isArray(pair)) continue;
    if (pair.some((x) => filled(x) && statValue(def, x) == null)) errs.push(`Match facts, ${def.label.replace(/ \(.*\)$/, '').toLowerCase()}: enter ${rangeText(def)}.`);
  }
  const extra = Array.isArray(d?.extra) ? d.extra : [];
  if (extra.some((x) => filled(x?.label) !== filled(x?.value))) errs.push('Each other number needs a name and a value.');
  return errs;
}

// Numbers that do not fit together ("6 shots on target from 4 shots"), as sentences for the form.
export function statProblems(m) {
  const errs = [];
  const st = m.stats || {};
  if (st.shotsOnTarget != null && m.shots != null && st.shotsOnTarget > m.shots) errs.push('Shots on target cannot be more than shots.');
  if (st.sprint != null && st.distance != null && st.sprint > st.distance) errs.push('Distance sprinted cannot be more than distance covered.');
  const t = m.team || {};
  if (t.possession && t.possession[0] != null && t.possession[1] != null && Math.abs(t.possession[0] + t.possession[1] - 100) > 2) errs.push('The two possession figures should add up to 100.');
  if (t.shotsOnTarget && t.shots) for (const i of [0, 1]) {
    if (t.shotsOnTarget[i] != null && t.shots[i] != null && t.shotsOnTarget[i] > t.shots[i]) { errs.push('A side cannot have more shots on target than shots.'); break; }
  }
  return errs;
}

export const hasNumbers = (m) => !!(m && (m.stats || m.team || m.extra));

// What the numbers say, as short plain facts for reports and the match screen. Only what was
// logged, only where it stands out; never more than `max` sentences. The first names the player,
// the rest use the pronoun ("Peralta completed 91% of 54 passes. He made 6 dribbles.").
export function statFacts(m, v, max = 2) {
  const st = m.stats || {};
  const out = [];
  if (st.passes != null && st.passAccuracy != null && st.passes >= 15) {
    const kp = st.keyPasses >= 2 ? `, with ${st.keyPasses} key passes` : '';
    out.push({ w: st.passAccuracy >= 90 ? 3 : 2, t: `completed ${st.passAccuracy}% of ${st.passes} passes${kp}.` });
  } else if (st.keyPasses >= 3) out.push({ w: 2, t: `made ${st.keyPasses} key passes.` });
  if (st.dribbles >= 3) out.push({ w: st.dribbles >= 5 ? 3 : 2, t: `completed ${st.dribbles} dribbles${st.dribbleSuccess != null ? ` (${st.dribbleSuccess}% success)` : ''}.` });
  const def = (st.tackles || 0) + (st.interceptions || 0);
  if (def >= 4) {
    const parts = [st.tackles ? `won ${st.tackles} ${st.tackles === 1 ? 'tackle' : 'tackles'}` : '', st.interceptions ? `made ${st.interceptions} ${st.interceptions === 1 ? 'interception' : 'interceptions'}` : ''].filter(Boolean);
    out.push({ w: def >= 7 ? 3 : 2, t: `${parts.join(' and ')}.` });
  } else if (st.possWon >= 6) out.push({ w: 2, t: `won the ball back ${st.possWon} times.` });
  if (st.distance >= 11) out.push({ w: st.distance >= 12 ? 2 : 1, t: `covered ${st.distance} km${st.sprint ? `, ${st.sprint} km of it at a sprint` : ''}.` });
  if (st.xg != null && m.goals?.length && st.xg < 0.5 * m.goals.length) out.push({ w: 2, t: `scored from chances worth ${st.xg} expected goals.` });
  return out.sort((a, b) => b.w - a.w).slice(0, max).map((x, i) => `${i === 0 ? v.surname : v.He || v.surname} ${x.t}`);
}

// Extra rows for a TV studio's stats graphic: the logged numbers that matter most for the
// player's role, at most `max` of them ("Passes", "31 (87%)").
const GRAPHIC_ORDER = {
  att: ['shotsOnTarget', 'xg', 'dribbles', 'keyPasses', 'passes'],
  mid: ['passes', 'keyPasses', 'dribbles', 'possWon', 'tackles'],
  def: ['tackles', 'interceptions', 'possWon', 'passes'],
  gk: ['passes'],
};
export function graphicRows(m, max = 3) {
  const st = m.stats || {};
  const rows = [];
  for (const id of GRAPHIC_ORDER[roleGroup(m.position)] || GRAPHIC_ORDER.att) {
    if (rows.length >= max || st[id] == null) continue;
    const def = PS.get(id);
    if (id === 'passes') rows.push(['Passes', st.passAccuracy != null ? `${st.passes} (${st.passAccuracy}%)` : String(st.passes)]);
    else if (id === 'dribbles') rows.push(['Dribbles', String(st.dribbles)]);
    else if (id === 'xg') rows.push(['xG', st.xg.toFixed(2)]);
    else rows.push([def.label, String(st[id])]);
  }
  if (rows.length < max && st.distance != null) rows.push(['Distance', `${st.distance} km`]);
  return rows;
}

// The team picture in one line ("Barcelona had 64% of the ball and 18 shots to 7").
export function teamLine(m, ourName, theirName) {
  const t = m.team || {};
  const bits = [];
  if (t.possession?.[0] != null) bits.push(`${t.possession[0]}% of the ball`);
  if (t.shots?.[0] != null && t.shots?.[1] != null) bits.push(`${t.shots[0]} shots to ${t.shots[1]}`);
  if (t.xg?.[0] != null && t.xg?.[1] != null) bits.push(`an expected-goals count of ${t.xg[0]} to ${t.xg[1]}`);
  if (!bits.length) return null;
  const last = bits.pop();
  return `${ourName} had ${bits.length ? `${bits.join(', ')} and ${last}` : last} against ${theirName}.`;
}

// ---------- seasons ----------

export function seasonsOf(state) {
  return [...new Set(state.matches.map((m) => seasonOf(m.date)))].sort();
}

// Totals and averages for a list of matches (one season, one competition or the whole career).
export function totals(matches, position) {
  const played = matches.filter((m) => m.played);
  const rated = played.filter((m) => m.rating != null);
  const sumOf = (f) => played.reduce((n, m) => n + (f(m) || 0), 0);
  const withStat = (k) => played.filter((m) => m.stats?.[k] != null);
  const minutes = sumOf((m) => m.minutes);
  const goals = sumOf((m) => m.goals.length);
  const assists = sumOf((m) => m.assists.length);
  const passGames = withStat('passes').filter((m) => m.stats.passAccuracy != null);
  const passes = passGames.reduce((n, m) => n + m.stats.passes, 0);
  const completed = passGames.reduce((n, m) => n + (m.stats.passes * m.stats.passAccuracy) / 100, 0);
  const statSum = (k) => withStat(k).reduce((n, m) => n + m.stats[k], 0);
  const back = ['gk', 'def'].includes(roleGroup(position));
  return {
    apps: played.length,
    starts: played.filter((m) => m.started).length,
    minutes,
    goals,
    assists,
    rating: rated.length ? round(rated.reduce((n, m) => n + m.rating, 0) / rated.length, 2) : null,
    ratedGames: rated.length,
    motm: played.filter((m) => m.motm).length,
    yellow: sumOf((m) => m.yellow),
    red: played.filter((m) => m.red).length,
    shots: sumOf((m) => m.shots),
    cleanSheets: back ? played.filter((m) => isCleanSheet(m)).length : null,
    saves: roleGroup(position) === 'gk' ? sumOf((m) => m.saves) : null,
    minsPerGoal: goals ? Math.round(minutes / goals) : null,
    passes: passGames.length ? passes : null,
    passAccuracy: passes ? Math.round((completed / passes) * 100) : null,
    keyPasses: withStat('keyPasses').length ? statSum('keyPasses') : null,
    dribbles: withStat('dribbles').length ? statSum('dribbles') : null,
    tackles: withStat('tackles').length ? statSum('tackles') : null,
    interceptions: withStat('interceptions').length ? statSum('interceptions') : null,
    distance: withStat('distance').length ? round(statSum('distance'), 1) : null,
    results: { W: played.filter((m) => result(m) === 'W').length, D: played.filter((m) => result(m) === 'D').length, L: played.filter((m) => result(m) === 'L').length },
  };
}

// Totals split by competition, biggest first.
export function byCompetition(matches, position) {
  const groups = new Map();
  for (const m of matches) {
    const ci = compInfo(m);
    const key = ci.isIntl ? 'Internationals' : ci.short || (m.comp === 'league' ? 'League' : m.comp === 'cup' ? 'Cup' : m.comp === 'friendly' ? 'Friendlies' : m.comp);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(m);
  }
  return [...groups.entries()].map(([name, ms]) => ({ name, ...totals(ms, position) })).filter((g) => g.apps).sort((a, b) => b.apps - a.apps);
}

// Per-game averages of the numbers from the game's screens, for the games that logged each one.
// Pass accuracy is weighted by passes where both were logged, so a 5-pass cameo counts for little.
export function statAverages(matches) {
  const played = matches.filter((m) => m.played && m.stats);
  const out = [];
  for (const def of PLAYER_STATS) {
    const games = played.filter((m) => m.stats[def.id] != null);
    if (!games.length) continue;
    let avg;
    if (def.id === 'passAccuracy') {
      const both = games.filter((m) => m.stats.passes != null && m.stats.passes > 0);
      const passes = both.reduce((n, m) => n + m.stats.passes, 0);
      avg = passes ? both.reduce((n, m) => n + m.stats.passes * m.stats.passAccuracy, 0) / passes : games.reduce((n, m) => n + m.stats.passAccuracy, 0) / games.length;
    } else {
      avg = games.reduce((n, m) => n + m.stats[def.id], 0) / games.length;
    }
    out.push({ id: def.id, label: def.label.replace(/ \(.*\)$/, ''), kind: def.kind, avg: def.kind === 'pct' ? Math.round(avg) : round(avg, def.kind === 'dec' ? 2 : 1), games: games.length });
  }
  return out;
}

// Personal bests in a list of matches, each with the game it came in (the first time, on a tie).
export function bests(matches) {
  const ms = matches.filter((m) => m.played).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const out = [];
  const top = (id, label, f, fmt = String, min = 1) => {
    let best = null;
    for (const m of ms) {
      const v = f(m);
      if (v != null && v >= min && (!best || v > best.v)) best = { v, m };
    }
    if (best) out.push({ id, label, value: fmt(best.v), date: best.m.date, matchId: best.m.id, opponent: best.m.opponent });
  };
  top('rating', 'Best match rating', (m) => m.rating, (v) => v.toFixed(1), 1);
  top('goals', 'Most goals in a game', (m) => m.goals.length);
  top('assists', 'Most assists in a game', (m) => m.assists.length);
  top('contrib', 'Most goals and assists in a game', (m) => m.goals.length + m.assists.length, String, 2);
  // The longest run of games in a row with a goal, ending at its last game.
  let run = 0;
  let bestRun = null;
  for (const m of ms) {
    run = m.goals.length ? run + 1 : 0;
    if (run >= 2 && (!bestRun || run > bestRun.v)) bestRun = { v: run, m };
  }
  if (bestRun) out.push({ id: 'scoring-run', label: 'Longest scoring run', value: `${bestRun.v} games`, date: bestRun.m.date, matchId: bestRun.m.id, opponent: bestRun.m.opponent, ending: true });
  return out;
}

// ---------- milestones ----------
// Firsts and round numbers, each with the game it came in. Counted across the whole career, in
// date order; a milestone reached twice in one game (a hat-trick taking the total past 10) counts once.
export function milestones(state) {
  const out = [];
  const ms = [...state.matches].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const add = (id, label, m, detail = '') => { if (!out.some((x) => x.id === id)) out.push({ id, label, date: m.date, matchId: m.id, opponent: m.opponent, detail }); };
  let apps = 0;
  let goals = 0;
  let assists = 0;
  let motm = 0;
  let intl = 0;
  const gk = roleGroup(state.player.position) === 'gk';
  for (const m of ms) {
    if (!m.played) continue;
    const ci = compInfo(m);
    apps += 1;
    const g = m.goals.length;
    const a = m.assists.length;
    if (apps === 1) add('first-app', 'First appearance', m);
    if (m.started && !out.some((x) => x.id === 'first-start')) add('first-start', 'First start', m);
    if (g && !goals) add('first-goal', 'First goal', m, firstGoalDetail(m));
    if (a && !assists) add('first-assist', 'First assist', m);
    if (g === 2) add('first-brace', 'First two-goal game', m);
    if (g >= 3) add('first-hat-trick', 'First hat-trick', m);
    if (m.motm && !motm) add('first-motm', 'First Player of the Match', m);
    if ((m.rating ?? 0) >= 9) add('rating-9', 'A 9+ rating', m, `rated ${m.rating}`);
    if (ci.isUCL) add('first-ucl', 'Champions League debut', m);
    if (ci.isUCL && g) add('first-ucl-goal', 'First Champions League goal', m);
    if (ci.isIntl && !intl) add('first-cap', 'First international cap', m);
    if (ci.isIntl && g) add('first-intl-goal', 'First international goal', m);
    if (ci.final) add('first-final', 'First final', m);
    if ((gk || roleGroup(m.position) === 'def') && isCleanSheet(m)) add('first-clean-sheet', 'First clean sheet', m);
    for (const n of [10, 25, 50, 100, 150, 200, 300, 500]) if (goals < n && goals + g >= n) add(`goals-${n}`, `${n} goals`, m);
    for (const n of [10, 25, 50, 100, 150]) if (assists < n && assists + a >= n) add(`assists-${n}`, `${n} assists`, m);
    for (const n of [50, 100, 200, 300, 500]) if (apps === n) add(`apps-${n}`, `${n} appearances`, m);
    goals += g;
    assists += a;
    motm += m.motm ? 1 : 0;
    intl += ci.isIntl ? 1 : 0;
  }
  return out;
}

function firstGoalDetail(m) {
  const first = [...m.goals].sort((a, b) => (baseMinute(a) ?? 999) - (baseMinute(b) ?? 999))[0];
  return first && baseMinute(first) != null ? `${first.added ? `${first.min - first.added}+${first.added}` : first.min}'` : '';
}

// The next round number to aim for, for Home ("3 more for 25 goals").
// `from` is the round number before it, so a meter can show the way from one to the next.
export function nextTarget(t) {
  const step = (n, steps) => {
    const i = steps.findIndex((x) => x > n);
    return i < 0 ? null : { n: steps[i], from: i ? steps[i - 1] : 0 };
  };
  const g = step(t.goals, [1, 5, 10, 25, 50, 100, 150, 200, 300, 500]);
  const a = step(t.assists, [1, 5, 10, 25, 50, 100, 150]);
  const options = [g && { what: 'goals', n: g.n, left: g.n - t.goals, from: g.from }, a && { what: 'assists', n: a.n, left: a.n - t.assists, from: a.from }].filter(Boolean);
  return options.sort((x, y) => x.left - y.left)[0] || null;
}
