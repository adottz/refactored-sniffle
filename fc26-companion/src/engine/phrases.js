// Shared phrase builders: turn a logged match into the facts the writing needs.
import { result, compInfo, roleGroup, computeStats, pronouns, mediaName, firstNameOf, isCleanSheet, winnerGoal, positionLabel } from './career.js';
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
  const win = winnerGoal(m);
  if (g === 1 && win && m.score[0] - m.score[1] === 1) parts.push(win.min != null ? `the winner in the ${ordinal(win.min)} minute` : 'the winner');
  else if (g) parts.push(goalsWord(g));
  if (a) parts.push(a === 1 ? 'an assist' : `${numWord(a)} assists`);
  if (!g && !a) {
    if (group === 'gk' && isCleanSheet(m)) parts.push(m.saves ? `a clean sheet and ${numWord(m.saves)} saves` : 'a clean sheet');
    else if (group === 'gk' && m.saves) parts.push(`${numWord(m.saves)} saves`);
    else if (group === 'def' && isCleanSheet(m)) parts.push('a clean sheet');
  }
  if (!parts.length && m.rating != null) parts.push(`${aOrAn(m.rating.toFixed(1))} ${m.rating.toFixed(1)} match rating`);
  if (!parts.length) parts.push(`${m.minutes} minutes`);
  let s = listJoin(parts);
  if (m.motm) s += ', and Player of the Match';
  return s;
}

export function statLine(m) {
  const bits = [];
  if (m.rating != null) bits.push(`${aOrAn(m.rating.toFixed(1))} ${m.rating.toFixed(1)} rating`);
  bits.push(`${m.minutes} minutes`);
  if (m.shots != null) bits.push(`${numWord(m.shots)} shot${m.shots === 1 ? '' : 's'}`);
  const g = m.goals.length;
  const a = m.assists.length;
  if (!g && !a) bits.push('no goal or assist');
  else bits.push(listJoin([g ? goalsWord(g) : '', a ? (a === 1 ? 'one assist' : `${numWord(a)} assists`) : ''].filter(Boolean)));
  return listJoin(bits);
}

export function typesLine(m) {
  return listJoin(m.goals.map((g) => typePhrase(g.type)));
}

export function scoreText(m) {
  let s = `${m.score[0]}-${m.score[1]}`;
  if (m.pens) s += ` (${m.pens[0]}-${m.pens[1]} on penalties)`;
  return s;
}

export function homeAway(m, clubShort) {
  return m.home ? { home: clubShort, away: m.opponent, hs: m.score[0], as: m.score[1] } : { home: m.opponent, away: clubShort, hs: m.score[1], as: m.score[0] };
}

export function fixtureText(m, clubShort) {
  const h = homeAway(m, clubShort);
  return `${h.home} ${h.hs}-${h.as} ${h.away}`;
}

export function minuteText(min) {
  if (min == null) return 'in this game';
  if (min > 90) return 'in stoppage time';
  if (min <= 1) return 'inside the first minute';
  return `${min} minutes in`;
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

// "9 goals and 2 assists in 11 games"; "no goals" rather than "0 goals".
export function seasonNumbers(st) {
  const n = (k, one, many) => (st[k] === 0 ? `no ${many}` : `${st[k]} ${st[k] === 1 ? one : many}`);
  const games = `in ${st.apps} game${st.apps === 1 ? '' : 's'}`;
  if (!st.goals && !st.assists) return `no goals or assists ${games}`;
  return `${n('goals', 'goal', 'goals')} and ${n('assists', 'assist', 'assists')} ${games}`;
}

// The full variable set used by templates for one match.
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
    opp: m.opponent,
    comp: compIn(m, club),
    stage: m.stage || '',
    score: scoreText(m),
    fixture: fixtureText(m, club.short),
    resultPhrase: res === 'W' ? `won ${scoreText(m)}` : res === 'D' ? `drew ${scoreText(m)}` : `lost ${scoreText(m)}`,
    resultWord: res === 'W' ? 'won' : res === 'D' ? 'drew' : 'lost',
    goals: m.goals.length,
    goalsWord: goalsWord(m.goals.length),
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
    seasonLine: `${seasonNumbers(st)} this season`,
    SeasonLine: cap(`${seasonNumbers(st)} this season`),
    seasonNumbers: seasonNumbers(st),
    aAge: age ? `${aOrAn(age.years)} ${age.years}-year-old` : 'a young player',
    leagueLine: lgStats.apps ? `In the league ${surname} has ${lgStats.goals} goal${lgStats.goals === 1 ? '' : 's'} in ${lgStats.apps} game${lgStats.apps === 1 ? '' : 's'}` : `${surname} has barely played in the league`,
    formLine: `${recentG} goal${recentG === 1 ? '' : 's'} and ${recentA} assist${recentA === 1 ? '' : 's'} in ${recent.length} game${recent.length === 1 ? '' : 's'}`,
    nation: nation.name,
    demonym: nation.demonym,
    nationLine: callups ? `a ${nation.demonym} international` : `from ${nationThe(nation.name)}`,
    position: positionLabel(m.position || state.player.position).toLowerCase(),
    droughtN: drought ? drought.facts.matches : '',
    newClubGames: newClub ? newClub.facts.games : '',
    transferLine: saga ? (saga.facts.status === 'bid' ? `${saga.facts.club} have made a bid for ${surname}` : `${saga.facts.club} are interested in ${surname}`) : '',
    recordLine: rec ? recordLine(rec, surname, pr) : '',
    nextHint: 'next time out',
    seasonStart: 'a name few people knew',
    matchName: `${homeAway(m, club.short).home} v ${homeAway(m, club.short).away}`,
    htScore: m.ht ? `${club.short} ${m.ht[0]}-${m.ht[1]} ${m.opponent}` : '',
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
