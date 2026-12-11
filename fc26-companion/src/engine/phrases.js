// Shared phrase builders: turn a logged match into the facts the writing needs.
import { result, compInfo, roleGroup, computeStats, pronouns, mediaName, firstNameOf, isCleanSheet, winnerGoal, positionLabel, wentToExtraTime } from './career.js';
import { REG, league as regLeague } from './registry.js';
import { cap, listJoin, ordinal, ageOn, aOrAn } from './util.js';

const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
export const numWord = (n) => NUM[n] ?? String(n);

const TYPE_PHRASE = {
  'tap-in': 'a tap-in', header: 'a header', 'one-on-one': 'a one-on-one finish', 'long-range': 'a long-range strike',
  volley: 'a volley', solo: 'a solo goal', chip: 'a chip', 'free-kick': 'a free kick', penalty: 'a penalty',
  rebound: 'a rebound', bicycle: 'an overhead kick', other: 'a goal',
};
export const typePhrase = (t) => TYPE_PHRASE[t] || 'a goal';

export function goalsWord(n) {
  if (n === 0) return 'no goals';
  if (n === 1) return 'a goal';
  if (n === 3) return 'a hat-trick';
  return `${numWord(n)} goals`;
}

export function compName(m, club) {
  const ci = compInfo(m);
  if (ci.isEuro) return ci.short;
  if (ci.isLeague) return regLeague(club.league).name === 'Other league' ? 'the league' : regLeague(club.league).name;
  if (ci.isCup) return regLeague(club.league).cup;
  if (m.comp === 'intl-friendly') return 'an international friendly';
  if (m.comp === 'intl-comp') return 'a competitive international';
  if (m.comp === 'intl-tournament') return 'the tournament';
  if (m.comp === 'world-cup') return 'the World Cup';
  return 'a friendly';
}

// The competition as a title, the way a match thread names it: "UEFA Champions League", "LaLiga",
// "International Friendly".
const TITLE = { 'intl-friendly': 'International Friendly', 'intl-comp': 'International', 'intl-tournament': 'International Tournament', 'world-cup': 'FIFA World Cup', friendly: 'Club Friendly' };
export function compTitle(m, club) {
  const ci = compInfo(m);
  if (ci.name) return ci.name;
  const lg = regLeague(club.league);
  if (ci.isLeague) return lg.id === 'other' ? 'League' : lg.name;
  if (ci.isCup) return lg.id === 'other' ? 'Cup' : lg.cup;
  return TITLE[m.comp] || 'Friendly';
}

// The competition as it reads after "in": "the Champions League", "the Bundesliga", but "LaLiga", "Serie A".
const NO_THE = new Set(['LaLiga', 'Serie A', 'Ligue 1']);
export function compIn(m, club) {
  const name = compName(m, club);
  if (/^(the|a|an) /.test(name)) return name;
  if (name === 'EFL Championship') return 'the Championship';
  if (name === 'Domestic cup') return 'the cup';
  return NO_THE.has(name) ? name : `the ${name}`;
}

export function perfLine(m) {
  const g = m.goals.length;
  const a = m.assists.length;
  const group = roleGroup(m.position);
  const parts = [];
  const cs = isCleanSheet(m);
  const saves = (n) => (n === 1 ? 'one save' : `${numWord(n)} saves`);
  // A goalkeeper's clean sheet comes first, even with an assist; saves when nothing else stands out.
  if (group === 'gk' && cs) parts.push(!g && !a && m.saves ? `a clean sheet and ${saves(m.saves)}` : 'a clean sheet');
  const win = winnerGoal(m);
  if (g === 1 && win && m.score[0] - m.score[1] === 1) {
    const p = minutePhase(win, wentToExtraTime(m));
    parts.push(p === 'stoppage' ? 'the winner in stoppage time' : p === 'extra' ? 'the winner in extra time' : p === 'ht-stoppage' ? 'the winner just before half-time' : win.min != null ? `the winner in the ${ordinal(win.min)} minute` : 'the winner');
  }
  else if (g) parts.push(goalsWord(g));
  if (a) parts.push(a === 1 ? 'an assist' : `${numWord(a)} assists`);
  if (group === 'gk' && !cs && !g && !a && m.saves) parts.push(saves(m.saves));
  // A defender's clean sheet is part of the story whatever else happened.
  if (group === 'def' && cs) parts.push('a clean sheet');
  if (!parts.length && m.rating != null) parts.push(`${aOrAn(m.rating.toFixed(1))} ${m.rating.toFixed(1)} match rating`);
  if (!parts.length) parts.push(`${m.minutes} minutes`);
  let s = listJoin(parts);
  if (m.motm) s += ', and Player of the Match';
  return s;
}

export function statLine(m) {
  const bits = [];
  const group = roleGroup(m.position);
  if (m.rating != null) bits.push(`${aOrAn(m.rating.toFixed(1))} ${m.rating.toFixed(1)} rating`);
  bits.push(`${m.minutes} minutes`);
  if (group === 'gk') {
    if (m.saves != null) bits.push(`${numWord(m.saves)} save${m.saves === 1 ? '' : 's'}`);
    if (isCleanSheet(m)) bits.push('a clean sheet');
  } else if (m.shots != null) bits.push(`${numWord(m.shots)} shot${m.shots === 1 ? '' : 's'}`);
  const g = m.goals.length;
  const a = m.assists.length;
  if (g) bits.push(goalsWord(g));
  if (a) bits.push(a === 1 ? 'one assist' : `${numWord(a)} assists`);
  if (!g && !a && group !== 'gk') bits.push(group === 'def' && isCleanSheet(m) ? 'a clean sheet' : 'no goal or assist');
  return listJoin(bits);
}

export function typesLine(m) {
  return listJoin(m.goals.map((g) => typePhrase(g.type)));
}

// The score with the player's side first ("2-3"), for templates that put it between the two
// teams ("Dortmund 2-3 Real Madrid"). Running text uses resultPhraseOf, which says it winner first.
export function scoreText(m) {
  return `${m.score[0]}-${m.score[1]}`;
}

// A shoot-out as it is said, winner first: "4-3 on penalties".
export function pensText(m) {
  return m.pens ? `${Math.max(m.pens[0], m.pens[1])}-${Math.min(m.pens[0], m.pens[1])} on penalties` : '';
}

// "won 2-1", "drew 1-1", "lost 3-2" (a defeat is said winner first), and a shoot-out as
// "won 4-3 on penalties after a 1-1 draw".
export function resultPhraseOf(m) {
  const [a, b] = m.score;
  if (m.pens && a === b) return `${m.pens[0] > m.pens[1] ? 'won' : 'lost'} ${pensText(m)} after a ${a}-${b} draw`;
  return a > b ? `won ${a}-${b}` : a < b ? `lost ${b}-${a}` : `drew ${a}-${b}`;
}

// The same, ready to put before the opponent's name: "won 2-1 against", "drew 1-1 with",
// "lost 3-1 to", "won 4-3 on penalties after a 1-1 draw with".
export function resultVsOf(m) {
  const [a, b] = m.score;
  if (m.pens && a === b) return `${resultPhraseOf(m)} with`;
  return a > b ? `${resultPhraseOf(m)} against` : a < b ? `${resultPhraseOf(m)} to` : `${resultPhraseOf(m)} with`;
}

// The match the way a scoreboard shows it: home side first, and the shoot-out in the same order.
export function homeAway(m, clubShort) {
  const pens = m.pens ? (m.home ? [m.pens[0], m.pens[1]] : [m.pens[1], m.pens[0]]) : null;
  return m.home
    ? { home: clubShort, away: m.opponent, hs: m.score[0], as: m.score[1], pens }
    : { home: m.opponent, away: clubShort, hs: m.score[1], as: m.score[0], pens };
}

// "Dortmund 1-1 Real Madrid (3-4 on penalties)".
export function fixtureText(m, clubShort) {
  const h = homeAway(m, clubShort);
  return `${h.home} ${h.hs}-${h.as} ${h.away}${h.pens ? ` (${h.pens[0]}-${h.pens[1]} on penalties)` : ''}`;
}

// Where a goal or assist came: 'first' (the first minute), 'normal', 'ht-stoppage' (45+2),
// 'stoppage' (90+3, or a plain 93 when there was no extra time) or 'extra' (extra time).
// Takes a goal or assist ({ min, added }) or a bare minute.
export function minutePhase(x, extraTime = false) {
  const min = x != null && typeof x === 'object' ? x.min : x;
  const added = x != null && typeof x === 'object' ? x.added || 0 : 0;
  if (min == null) return null;
  if (added) {
    const base = min - added;
    return base <= 45 ? 'ht-stoppage' : base <= 90 ? 'stoppage' : 'extra';
  }
  if (min > 90) return extraTime ? 'extra' : 'stoppage';
  return min <= 1 ? 'first' : 'normal';
}

export function minuteText(x, extraTime = false) {
  const min = x != null && typeof x === 'object' ? x.min : x;
  switch (minutePhase(x, extraTime)) {
    case null: return 'in this game';
    case 'stoppage': return 'in stoppage time';
    case 'ht-stoppage': return 'just before half-time';
    case 'extra': return 'in extra time';
    case 'first': return 'inside the first minute';
    default: return `${min} minutes in`;
  }
}

export function ageYD(age) {
  if (!age) return '';
  return `${age.years} years and ${age.days} day${age.days === 1 ? '' : 's'}`;
}

// Country names that take "the" in English running text.
const THE_NATIONS = new Set(['Dominican Republic', 'United States', 'Netherlands', 'Czech Republic', 'Ivory Coast', 'Republic of Ireland', 'Central African Republic', 'Gambia', 'Philippines', 'United Arab Emirates', 'Democratic Republic of the Congo']);
export const nationThe = (name) => (THE_NATIONS.has(name) ? `the ${name}` : name);

// The national team as the side the player represents in an international match.
export function nationalTeam(nation) {
  return { id: `nt-${nation.id}`, name: nation.name, short: nation.name, league: 'intl', tier: 'mid', national: true, custom: true };
}

const minutesText = (n) => `${n} minute${n === 1 ? '' : 's'}`;

// "9 goals and 2 assists in 11 games"; "no goals" rather than "0 goals".
// A season in numbers, by position: goalkeepers are counted in clean sheets, defenders in clean
// sheets when they have no goals or assists to show.
export function seasonNumbers(st, group = 'att') {
  const n = (k, one, many) => (st[k] === 0 ? `no ${many}` : `${st[k]} ${st[k] === 1 ? one : many}`);
  const games = `in ${st.apps} game${st.apps === 1 ? '' : 's'}`;
  // A clean sheet counts from an hour on the pitch. With none to count but a clean-sheet game the
  // player came on in, "no clean sheets" would jar: the minutes say it plainly instead.
  const cs = !st.cleanSheets && st.shortCleanSheets ? minutesText(st.minutes) : n('cleanSheets', 'clean sheet', 'clean sheets');
  if (group === 'gk') return `${listJoin([cs, st.goals ? n('goals', 'goal', 'goals') : '', st.assists ? n('assists', 'assist', 'assists') : ''])} ${games}`;
  if (!st.goals && !st.assists) return group === 'def' ? `${cs} ${games}` : `no goals or assists ${games}`;
  return `${n('goals', 'goal', 'goals')} and ${n('assists', 'assist', 'assists')} ${games}`;
}

// The full variable set used by templates for one match.
// How a pundit sums up the latest logged transfer news.
const SAGA_VERB = { interest: 'are interested in', bid: 'have made a bid for', rejected: 'have had a bid turned down for', accepted: 'have had a bid accepted for' };

export function matchVars(state, m, x) {
  const { club, history, seasonMatches, age, nation, stories = [], eco } = x;
  const pr = pronouns(state);
  const res = result(m);
  const st = computeStats(seasonMatches.filter((s) => s.played));
  const lgMatches = seasonMatches.filter((s) => s.played && s.comp === 'league');
  const lgStats = computeStats(lgMatches);
  const recent = history.filter((h) => h.played).slice(-5);
  const recentG = recent.reduce((t, h) => t + h.goals.length, 0);
  const recentA = recent.reduce((t, h) => t + h.assists.length, 0);
  const recentCS = recent.filter(isCleanSheet).length;
  const recentShortCS = recent.filter((h) => h.score[1] === 0 && h.minutes < 60).length;
  const recentMinutes = recent.reduce((t, h) => t + (h.minutes || 0), 0);
  const group = roleGroup(m.position || state.player.position);
  const sn = seasonNumbers(st, group);
  const surname = mediaName(state);
  const pl = perfLine(m);
  const sl = statLine(m);
  const story = (t) => stories.find((s) => s.type === t);
  const drought = story('drought');
  const newClub = story('new-club');
  const saga = story('transfer-saga');
  const rec = story('record-age');
  const ci = compInfo(m);
  const callups = x.callups || 0;
  const v = {
    ...pr,
    name: state.player.name,
    surname,
    first: firstNameOf(state),
    // At internationals {club} is the national team, in running text ("the Dominican Republic").
    club: club.national ? nationThe(club.name) : club.short,
    Club: cap(club.national ? nationThe(club.name) : club.short),
    clubFull: club.name,
    // The team as a plain name before a noun, with no article: "the {side} fans" reads
    // "the Dominican Republic fans", where {club} would double the article.
    side: club.national ? club.name : club.short,
    opp: m.opponent,
    comp: compIn(m, club),
    stage: m.stage || '',
    score: scoreText(m),
    fixture: fixtureText(m, club.short),
    resultPhrase: resultPhraseOf(m),
    resultVs: resultVsOf(m),
    pens: pensText(m),
    resultWord: res === 'W' ? 'won' : res === 'D' ? 'drew' : 'lost',
    goals: m.goals.length,
    goalsWord: goalsWord(m.goals.length),
    GoalsWord: cap(goalsWord(m.goals.length)),
    assists: m.assists.length,
    minutes: m.minutes,
    rating: m.rating != null ? m.rating.toFixed(1) : '',
    perfLine: pl,
    PerfLine: cap(pl),
    statLine: sl,
    StatLine: cap(sl),
    typesLine: typesLine(m),
    age: age ? age.years : '',
    ageYears: age ? age.years : '',
    ageYD: ageYD(age),
    seasonGoals: st.goals,
    seasonAssists: st.assists,
    seasonApps: st.apps,
    seasonGoalsText: st.goals === 0 ? 'no goals' : `${st.goals} goal${st.goals === 1 ? '' : 's'}`,
    seasonAppsText: `${st.apps} game${st.apps === 1 ? '' : 's'}`,
    seasonLine: `${sn} this season`,
    SeasonLine: cap(`${sn} this season`),
    seasonNumbers: sn,
    seasonCleanSheets: st.cleanSheets,
    seasonSaves: st.saves,
    group,
    aAge: age ? `${aOrAn(age.years)} ${age.years}-year-old` : 'a young player',
    leagueLine: lgStats.apps ? `In the league ${surname} has ${lgStats.goals} goal${lgStats.goals === 1 ? '' : 's'} in ${lgStats.apps} game${lgStats.apps === 1 ? '' : 's'}` : `${surname} has barely played in the league`,
    formLine: (() => {
      const games = `in ${recent.length} game${recent.length === 1 ? '' : 's'}`;
      const cs = !recentCS && recentShortCS ? minutesText(recentMinutes) : `${recentCS ? recentCS : 'no'} clean sheet${recentCS === 1 ? '' : 's'}`;
      if (group === 'gk' || (group === 'def' && !recentG && !recentA)) return `${cs} ${games}`;
      if (!recentG && !recentA) return `no goals or assists ${games}`;
      return `${recentG ? recentG : 'no'} goal${recentG === 1 ? '' : 's'} and ${recentA ? recentA : 'no'} assist${recentA === 1 ? '' : 's'} ${games}`;
    })(),
    nation: nation.name,
    demonym: nation.demonym,
    nationLine: callups ? `a ${nation.demonym} international` : `from ${nationThe(nation.name)}`,
    position: positionLabel(m.position || state.player.position).toLowerCase(),
    droughtN: drought ? drought.facts.matches : '',
    newClubGames: newClub ? newClub.facts.games : '',
    newClubGamesText: newClub ? `${numWord(newClub.facts.games)} game${newClub.facts.games === 1 ? '' : 's'}` : '',
    NewClubGamesText: newClub ? cap(`${numWord(newClub.facts.games)} game${newClub.facts.games === 1 ? '' : 's'}`) : '',
    transferLine: saga ? `${saga.facts.club} ${SAGA_VERB[saga.facts.status] || SAGA_VERB.interest} ${surname}` : '',
    recordLine: rec ? recordLine(rec, surname, pr) : '',
    nextHint: 'next time out',
    seasonStart: 'a name few people knew',
    matchName: `${homeAway(m, club.short).home} v ${homeAway(m, club.short).away}`,
    htScore: m.ht ? (() => { const h = homeAway(m, club.short); return m.home ? `${h.home} ${m.ht[0]}-${m.ht[1]} ${h.away}` : `${h.home} ${m.ht[1]}-${m.ht[0]} ${h.away}`; })() : '',
    fixtureDe: (() => { const h = homeAway(m, club.short); return `${h.home} - ${h.away} ${h.hs}:${h.as}`; })(),
    fixtureIt: (() => { const h = homeAway(m, club.short); return `${h.home}-${h.away} ${h.hs}-${h.as}`; })(),
    nationThe: nationThe(nation.name),
    NationThe: cap(nationThe(nation.name)),
    playerClub: x.playerClub ? x.playerClub.short : club.short,
    htPhrase: m.ht ? (m.ht[0] > m.ht[1] ? `lead ${m.ht[0]}-${m.ht[1]}` : m.ht[0] < m.ht[1] ? `trail ${m.ht[0]}-${m.ht[1]}` : `are level at ${m.ht[0]}-${m.ht[1]}`) : 'at the break',
    competition: compTitle(m, club),
    league: regLeague(club.league).name,
    stageName: eco ? eco.stage : '',
  };
  return v;
}

export function recordLine(rec, surname, pr) {
  const age = rec.facts.age;
  const raul = REG.benchmarks.uclHatTricks.find((b) => b.id === 'raul');
  const rooney = REG.benchmarks.uclHatTricks.find((b) => b.id === 'rooney');
  const you = `${surname} is ${ageYD(age)} old.`;
  if (rec.facts.youngest) {
    return `The youngest Champions League hat-trick in the record books belonged to Raúl: 18 years and 113 days, in 1995. ${you} In this career, that record has just gone.`;
  }
  if (rec.facts.beats.length) {
    const names = rec.facts.beats.map((id) => REG.benchmarks.uclHatTricks.find((b) => b.id === id)).filter(Boolean);
    const list = listJoin(names.map((b) => `${b.name} (${b.days != null ? `${b.years} years ${b.days} days` : `aged ${b.years}`})`));
    return `${you} That is younger than ${list} were for their Champions League hat-tricks. Raúl still holds the record at 18 years and 113 days.`;
  }
  if (rec.facts.debut) return `${you} A hat-trick on Champions League debut puts ${pr.him} alongside Wayne Rooney (18 years 340 days, 2004) and Erling Haaland (19, 2019), who both did it.`;
  return `${you} The youngest Champions League hat-trick is still Raúl's: 18 years and 113 days, in 1995.`;
}
