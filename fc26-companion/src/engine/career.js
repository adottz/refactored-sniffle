// Career state: the player, the club history, matches and events the owner logs after
// playing FC 26. Everything else in the companion is derived from this.
import { REG, club as regClub, findClubByName, fold } from './registry.js';
import { normalizeStats, normalizeTeam, normalizeExtra } from './stats.js';
import { ageOn, slug, uid, clamp } from './util.js';
import { normalizeReply } from './vocab.js';

export const SCHEMA_VERSION = 1;

export const POSITIONS = [
  ['ST', 'Striker', 'att'], ['CF', 'Centre-forward', 'att'], ['LW', 'Left winger', 'att'], ['RW', 'Right winger', 'att'],
  ['CAM', 'Attacking midfielder', 'mid'], ['LM', 'Left midfielder', 'mid'], ['RM', 'Right midfielder', 'mid'],
  ['CM', 'Central midfielder', 'mid'], ['CDM', 'Defensive midfielder', 'mid'],
  ['LB', 'Left-back', 'def'], ['RB', 'Right-back', 'def'], ['LWB', 'Left wing-back', 'def'], ['RWB', 'Right wing-back', 'def'],
  ['CB', 'Centre-back', 'def'], ['GK', 'Goalkeeper', 'gk'],
].map(([id, label, group]) => ({ id, label, group }));

export function roleGroup(pos) {
  const p = POSITIONS.find((x) => x.id === pos);
  return p ? p.group : 'att';
}
export function positionLabel(pos) {
  const p = POSITIONS.find((x) => x.id === pos);
  return p ? p.label : pos;
}

export const COMPETITIONS = [
  { id: 'league', label: 'League' },
  { id: 'cup', label: 'Domestic cup' },
  { id: 'ucl', label: 'Champions League' },
  { id: 'uel', label: 'Europa League' },
  { id: 'uecl', label: 'Conference League' },
  { id: 'intl-friendly', label: 'International friendly' },
  { id: 'intl-comp', label: 'International: qualifier or Nations League' },
  { id: 'intl-tournament', label: 'International tournament' },
  { id: 'world-cup', label: 'World Cup' },
  { id: 'friendly', label: 'Club friendly' },
];

export const EURO_STAGES = ['League phase', 'Knockout play-offs', 'Round of 16', 'Quarter-finals', 'Semi-finals', 'Final'];
export const CUP_STAGES = ['Early round', 'Round of 16', 'Quarter-finals', 'Semi-finals', 'Final'];
export const TOURNAMENT_STAGES = ['Group stage', 'Round of 32', 'Round of 16', 'Quarter-finals', 'Semi-finals', 'Final'];

export const GOAL_TYPES = [
  ['tap-in', 'Tap-in'], ['header', 'Header'], ['one-on-one', 'One-on-one'], ['long-range', 'Long-range'],
  ['volley', 'Volley'], ['solo', 'Solo run'], ['chip', 'Chip'], ['free-kick', 'Free kick'], ['penalty', 'Penalty'],
  ['rebound', 'Rebound'], ['bicycle', 'Overhead kick'], ['other', 'Other'],
].map(([id, label]) => ({ id, label }));

export const OPP_LEVELS = [
  { id: 'top', label: 'Top side', tier: 'elite' },
  { id: 'strong', label: 'Strong', tier: 'big' },
  { id: 'average', label: 'Average', tier: 'mid' },
  { id: 'weak', label: 'Weak', tier: 'lower' },
];

export const EVENT_TYPES = [
  { id: 'transfer', label: 'Transfer or loan' },
  { id: 'bid', label: 'Transfer interest or bid' },
  { id: 'callup', label: 'National team call-up' },
  { id: 'award', label: 'Award' },
  { id: 'trophy', label: 'Trophy won' },
  { id: 'injury', label: 'Injury' },
  { id: 'return', label: 'Back from injury' },
  { id: 'contract', label: 'New contract' },
  { id: 'sponsor', label: 'Sponsorship deal' },
  { id: 'captain', label: 'Named captain' },
];

export const START_STATUS = [
  { id: 'academy', label: 'Academy prospect', fame: 6 },
  { id: 'young', label: 'Young first-team player', fame: 13 },
  { id: 'pro', label: 'Established professional', fame: 26 },
  { id: 'intl', label: 'International regular', fame: 42 },
];

// ---------- career creation ----------

export function makeClub(input) {
  if (!input) return null;
  if (input.id && !String(input.id).startsWith('custom:')) {
    const c = regClub(input.id);
    if (c) return { id: c.id, name: c.name, short: c.short, league: c.league, tier: c.tier, custom: false };
  }
  const name = String(input.name || 'My Club').trim();
  return {
    id: input.id && String(input.id).startsWith('custom:') ? input.id : `custom:${slug(name)}`,
    name,
    short: String(input.short || name).trim(),
    league: REG.leagues.has(input.league) ? input.league : 'other',
    tier: REG.tiers[input.tier] ? input.tier : 'mid',
    country: input.country || '',
    custom: true,
  };
}

export function newCareer(input = {}) {
  const p = input.player || {};
  return {
    version: SCHEMA_VERSION,
    seed: input.seed ?? Math.floor(Math.random() * 2 ** 31),
    createdAt: input.createdAt || new Date().toISOString().slice(0, 10),
    player: {
      name: String(p.name || 'Alex Moreno').trim(),
      mediaName: String(p.mediaName || '').trim(),
      birthDate: p.birthDate || '2007-03-14',
      nation: p.nation || 'DO',
      nationName: p.nationName || '',
      depth: p.depth ?? null,
      position: p.position || 'ST',
      foot: p.foot || 'Right',
      number: p.number ?? 9,
      pronoun: ['he', 'she', 'they'].includes(p.pronoun) ? p.pronoun : 'he',
      startStatus: START_STATUS.some((s) => s.id === p.startStatus) ? p.startStatus : 'young',
    },
    club: makeClub(input.club || { id: 'dortmund' }),
    matches: [],
    events: [],
    choices: {},
    posts: [],
    fixtures: [],
    settings: { officialPosts: true, ...(input.settings || {}) },
  };
}

// ---------- matches ----------

const num = (x, d = 0) => (x === '' || x == null || Number.isNaN(Number(x)) ? d : Number(x));
const optNum = (x) => (x === '' || x == null || Number.isNaN(Number(x)) ? null : Number(x));

// Minutes as FC 26 shows them: "67", or "90+3" and "45+2" in stoppage time. Kept as the minute
// count (93) plus the added part (3), so the writing can say "stoppage time" and show 90+3.
// Returns null for anything that is not a minute.
export function parseMinute(x) {
  if (x === '' || x == null) return null;
  if (typeof x === 'number') return Number.isFinite(x) && x >= 0 && x <= 130 ? { min: Math.max(1, Math.round(x)), added: 0 } : null;
  const s = String(x).trim().replace(/['’′]/g, '');
  const plus = s.match(/^(\d{1,3})\s*\+\s*(\d{1,2})$/);
  if (plus) {
    const base = Number(plus[1]);
    const added = Number(plus[2]);
    if (base < 1 || base > 120 || base + added > 130) return null;
    return { min: base + added, added };
  }
  if (!/^\d{1,3}(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return n <= 130 ? { min: Math.max(1, Math.round(n)), added: 0 } : null;
}
// "90+3" or "67" for display; the minute before stoppage time is added on.
export const minuteLabel = (x) => (x?.min == null ? '' : x.added ? `${x.min - x.added}+${x.added}` : String(x.min));
export const baseMinute = (x) => (x?.min == null ? null : x.min - (x.added || 0));
// Only a knockout tie can go to extra time: a cup round (whether a cup has it depends on the cup),
// a European knockout round, a tournament knockout round. Never a league game, a league phase,
// a group stage, a qualifier or a friendly.
export function canGoToExtraTime(m) {
  const stage = m.stage || '';
  if (m.comp === 'cup') return true;
  if (m.comp === 'ucl' || m.comp === 'uel' || m.comp === 'uecl') return !!stage && stage !== 'League phase';
  if (m.comp === 'intl-tournament' || m.comp === 'world-cup') return !!stage && stage !== 'Group stage';
  return false;
}
// A game that went to extra time: one that could, where the player was on for more than 95
// minutes or a minute is past 100 without being stoppage time.
export const wentToExtraTime = (m) => canGoToExtraTime(m) &&
  ((m.minutes ?? 0) > 95 || [...m.goals, ...m.assists].some((x) => !x.added && x.min > 100));

// A stored minute keeps its added part; a typed "90+3" brings its own.
function minuteOf(x) {
  const pm = parseMinute(x.min);
  if (!pm) return { min: null };
  const kept = Number(x.added);
  const added = pm.added || (Number.isInteger(kept) && kept > 0 && pm.min - kept >= 1 ? Math.min(kept, 30) : 0);
  return added ? { min: pm.min, added } : { min: pm.min };
}

// A shoot-out score is kept only when it can have happened: a level score in a game that can go
// to penalties, two whole numbers, and a winner.
function shootOut(raw, score) {
  const p = raw.pens;
  if (!Array.isArray(p) || p.length !== 2 || score[0] !== score[1]) return null;
  const [a, b] = p.map(Number);
  if (![a, b].every((x) => Number.isInteger(x) && x >= 0 && x <= 30) || a === b) return null;
  return canGoToExtraTime({ comp: raw.comp, stage: raw.stage || '' }) ? [a, b] : null;
}

export function normalizeMatch(raw = {}) {
  const goals = (raw.goals || []).map((g) => ({
    ...minuteOf(g),
    type: GOAL_TYPES.some((t) => t.id === g.type) ? g.type : 'other',
    assist: g.assist ? String(g.assist).trim() : '',
  }));
  const assists = (raw.assists || []).map((a) => ({ ...minuteOf(a), scorer: a.scorer ? String(a.scorer).trim() : '' }));
  const played = raw.played !== false;
  const started = played && raw.started !== false;
  const minutes = played ? clamp(num(raw.minutes, started ? 90 : 20), 1, 120) : 0;
  const score = [num(raw.score?.[0]), num(raw.score?.[1])];
  return {
    id: raw.id || uid('m'),
    date: raw.date,
    comp: COMPETITIONS.some((c) => c.id === raw.comp) ? raw.comp : 'league',
    stage: raw.stage || '',
    home: raw.home !== false,
    opponent: String(raw.opponent || 'Opponent').trim(),
    oppLevel: OPP_LEVELS.some((o) => o.id === raw.oppLevel) ? raw.oppLevel : null,
    score,
    ht: raw.ht && raw.ht[0] !== '' && raw.ht[0] != null ? [num(raw.ht[0]), num(raw.ht[1])] : null,
    pens: shootOut(raw, score),
    played,
    started,
    minutes,
    position: raw.position || '',
    goals: played ? goals : [],
    assists: played ? assists : [],
    rating: played ? optNum(raw.rating) : null,
    shots: optNum(raw.shots),
    saves: optNum(raw.saves),
    yellow: played ? num(raw.yellow) : 0,
    red: played ? !!raw.red : false,
    redMin: optNum(raw.redMin),
    penMissed: played ? num(raw.penMissed) : 0,
    motm: played ? !!raw.motm : false,
    moments: played ? (raw.moments || []).filter((m) => REG.fame.virality.moments[m]) : [],
    broadcaster: raw.broadcaster || '',
    kickoff: raw.kickoff || '',
    note: raw.note ? String(raw.note).slice(0, 280) : '',
    // Numbers from the game's post-match screens, only when some were logged.
    ...numbersOf(raw, played),
  };
}
function numbersOf(raw, played) {
  const stats = played ? normalizeStats(raw.stats) : null;
  const team = normalizeTeam(raw.team);
  const extra = normalizeExtra(raw.extra);
  return { ...(stats ? { stats } : {}), ...(team ? { team } : {}), ...(extra ? { extra } : {}) };
}

export function normalizeEvent(raw = {}) {
  const e = { id: raw.id || uid('e'), date: raw.date, type: raw.type, note: raw.note ? String(raw.note).slice(0, 280) : '' };
  switch (raw.type) {
    case 'transfer':
      e.to = makeClub(raw.to || {});
      e.loan = !!raw.loan;
      e.fee = raw.fee ? String(raw.fee).slice(0, 40) : '';
      break;
    case 'bid':
      e.club = raw.club ? makeClub(raw.club) : null;
      e.status = ['interest', 'bid', 'rejected', 'accepted'].includes(raw.status) ? raw.status : 'interest';
      e.fee = raw.fee ? String(raw.fee).slice(0, 40) : '';
      break;
    case 'callup':
      e.team = raw.team === 'u21' ? 'u21' : 'senior';
      e.competition = raw.competition ? String(raw.competition).slice(0, 60) : '';
      break;
    case 'award':
      e.name = String(raw.name || 'Player of the Month').slice(0, 60);
      break;
    case 'trophy':
      // A trophy won with the team that has no final in the log: a league title, a super cup.
      e.name = String(raw.name || 'League title').trim().slice(0, 60) || 'League title';
      break;
    case 'injury':
      e.weeks = clamp(num(raw.weeks, 2), 0, 52);
      e.detail = raw.detail ? String(raw.detail).slice(0, 60) : '';
      break;
    case 'contract':
      e.years = clamp(num(raw.years, 4), 1, 6);
      break;
    case 'sponsor':
      e.brand = String(raw.brand || '').slice(0, 40);
      break;
    default:
      break;
  }
  return e;
}

// Kick-off in minutes after midnight: the time logged, or a usual time (European and
// international games in the evening, others mid-afternoon).
export function kickoffMinutes(m) {
  if (m.kickoff && /^\d{1,2}:\d{2}$/.test(m.kickoff)) {
    const [h, mi] = m.kickoff.split(':').map(Number);
    return h * 60 + mi;
  }
  const ci = compInfo(m);
  if (ci.isEuro || ci.isIntl) return 20 * 60;
  // No time logged: Monday-to-Friday domestic games are evening games across Europe's leagues;
  // a weekend game is taken as an afternoon one.
  const wd = new Date(`${m.date}T12:00:00Z`).getUTCDay();
  return wd >= 1 && wd <= 5 ? 20 * 60 : 16 * 60;
}
// "Tonight" is for a game that kicked off at 5pm or later. European club games are always played
// in the evening, so a time logged for one is taken as the viewer's own clock.
export const isEvening = (m) => compInfo(m).isEuro || kickoffMinutes(m) >= 17 * 60;

export function result(m) {
  if (m.score[0] > m.score[1]) return 'W';
  if (m.score[0] < m.score[1]) return 'L';
  if (m.pens) return m.pens[0] > m.pens[1] ? 'W' : 'L';
  return 'D';
}

export function compInfo(m) {
  const c = m.comp;
  const stage = m.stage || '';
  const isEuro = c === 'ucl' || c === 'uel' || c === 'uecl';
  const isIntl = c.startsWith('intl') || c === 'world-cup';
  const knockout = (isEuro && stage && stage !== 'League phase') || (c === 'cup' && stage !== 'Early round' && !!stage) ||
    ((c === 'intl-tournament' || c === 'world-cup') && stage && stage !== 'Group stage');
  const final = stage === 'Final';
  const semi = stage === 'Semi-finals';
  let weightKey = 'league1';
  if (c === 'league') weightKey = 'league1';
  else if (c === 'cup') weightKey = final ? 'cupFinal' : 'cup';
  else if (c === 'ucl') weightKey = final ? 'uclFinal' : semi ? 'uclSemi' : knockout ? 'uclKnockout' : 'uclLeague';
  else if (c === 'uel') weightKey = 'uel';
  else if (c === 'uecl') weightKey = 'uecl';
  else if (c === 'intl-friendly') weightKey = 'intlFriendly';
  else if (c === 'intl-comp') weightKey = 'intlCompetitive';
  else if (c === 'intl-tournament') weightKey = 'intlTournament';
  else if (c === 'world-cup') weightKey = 'worldCup';
  else if (c === 'friendly') weightKey = 'friendly';
  const comp = REG.competitions.get(c);
  return {
    type: c, stage, isEuro, isIntl, isUCL: c === 'ucl', knockout: !!knockout, final, semi,
    isLeague: c === 'league', isCup: c === 'cup', weightKey,
    name: comp ? comp.name : null, short: comp ? comp.short : null,
  };
}

// How strong the opponent was: the strength picked on the form wins (a club can be stronger or
// weaker in your save than in real life), then a known club's size, then a guess from the competition.
export function opponentTier(m) {
  const lvl = OPP_LEVELS.find((o) => o.id === m.oppLevel);
  if (lvl) return lvl.tier;
  const c = findClubByName(m.opponent);
  if (c) return c.tier;
  return m.comp === 'ucl' ? 'big' : 'mid';
}
export const isTopOpponent = (m) => ['giant', 'elite'].includes(opponentTier(m));

// ---------- derived views ----------

export function sortedEntries(state) {
  const es = state.events.map((e, i) => ({ kind: 'event', date: e.date, item: e, order: i }));
  const ms = state.matches.map((m, i) => ({ kind: 'match', date: m.date, item: m, order: i }));
  return [...es, ...ms].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.kind === b.kind ? a.order - b.order : a.kind === 'event' ? -1 : 1));
}

export function clubAt(state, date) {
  let c = state.club;
  const moves = state.events.filter((e) => e.type === 'transfer' && e.date <= date).sort((a, b) => (a.date < b.date ? -1 : 1));
  for (const mv of moves) c = mv.to;
  return c;
}

// The opponent is the player's own side: their club on the day, or their country in an
// international.
export function isOwnSide(state, m) {
  const opp = fold(m.opponent || '');
  if (!opp) return false;
  if (String(m.comp).startsWith('intl') || m.comp === 'world-cup') {
    const n = nationInfo(state);
    return [n.name, n.id, state.player.nationName].some((x) => x && fold(x) === opp);
  }
  const c = clubAt(state, m.date);
  if (!c) return false;
  const known = findClubByName(m.opponent);
  if (known && known.id === c.id) return true;
  return [c.name, c.short].some((x) => x && fold(x) === opp);
}

export function clubHistory(state) {
  const moves = state.events.filter((e) => e.type === 'transfer').sort((a, b) => (a.date < b.date ? -1 : 1));
  return [state.club, ...moves.map((m) => m.to)];
}

export function seasonOf(date) {
  const [y, m] = date.split('-').map(Number);
  const start = m >= 7 ? y : y - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

export function mediaName(state) {
  const p = state.player;
  if (p.mediaName) return p.mediaName;
  const parts = p.name.split(/\s+/);
  return parts.length > 1 ? parts.slice(1).join(' ') : parts[0];
}
export function firstNameOf(state) {
  return state.player.name.split(/\s+/)[0];
}

export function pronouns(state) {
  const p = state.player.pronoun;
  if (p === 'she') return { he: 'she', him: 'her', his: 'her', He: 'She', His: 'Her', hes: "she's", Hes: "She's", is: 'is', has: 'has', was: 'was', does: 'does', himself: 'herself', es: 'a', esDemonymArticle: 'la' };
  if (p === 'they') return { he: 'they', him: 'them', his: 'their', He: 'They', His: 'Their', hes: "they're", Hes: "They're", is: 'are', has: 'have', was: 'were', does: 'do', himself: 'themself', es: 'o', esDemonymArticle: 'el' };
  return { he: 'he', him: 'him', his: 'his', He: 'He', His: 'His', hes: "he's", Hes: "He's", is: 'is', has: 'has', was: 'was', does: 'does', himself: 'himself', es: 'o', esDemonymArticle: 'el' };
}

export function ageAt(state, date) {
  return ageOn(state.player.birthDate, date);
}

export function nationInfo(state) {
  const n = REG.nations.get(state.player.nation);
  if (n) return { ...n, depth: state.player.depth ?? n.depth, known: true };
  const name = state.player.nationName || state.player.nation || 'your country';
  return { id: state.player.nation, name, demonym: name, language: 'en', depth: state.player.depth ?? 0.5, outlets: [], writers: [], known: false, sources: [] };
}

// A game that gives league points: league games, the European league phase, international
// qualifiers and tournament group games. Knockout ties and friendlies do not.
export function isPointsGame(m) {
  const ci = compInfo(m);
  if (ci.isLeague) return true;
  if (ci.isEuro) return !ci.knockout;
  if (ci.type === 'intl-comp') return true;
  if (ci.type === 'intl-tournament' || ci.type === 'world-cup') return !ci.knockout;
  return false;
}

export function isCleanSheet(m) {
  return m.played && m.score[1] === 0 && m.minutes >= 60;
}

export function isPotm(m) {
  return !!m.motm;
}

// Decisive in the UEFA sense is a judgement; the companion uses goal involvement in a win.
export function isDecisive(m) {
  if (!m.played) return false;
  const r = result(m);
  const g = m.goals.length;
  const a = m.assists.length;
  const margin = m.score[0] - m.score[1];
  if (r === 'W' && g > 0 && g >= margin) return true;
  if (r === 'W' && g + a >= 2) return true;
  if (r === 'D' && g > 0) return true;
  if (roleGroup(m.position) === 'gk' && r !== 'L' && (m.saves || 0) >= 5) return true;
  return false;
}

// When every goal the team scored was the player's, the last one is the winner.
export function winnerGoal(m) {
  if (result(m) !== 'W' || !m.goals.length) return null;
  if (m.score[0] - m.score[1] !== 1) return null;
  if (m.goals.length !== m.score[0]) return null;
  const withMin = m.goals.filter((g) => g.min != null);
  if (withMin.length !== m.goals.length) return m.score[0] === 1 ? m.goals[0] : null;
  return withMin.slice().sort((a, b) => a.min - b.min).at(-1);
}

export function computeStats(matches) {
  const played = matches.filter((m) => m.played);
  const rated = played.filter((m) => m.rating != null);
  const s = {
    apps: played.length,
    starts: played.filter((m) => m.started).length,
    minutes: played.reduce((t, m) => t + m.minutes, 0),
    goals: played.reduce((t, m) => t + m.goals.length, 0),
    assists: played.reduce((t, m) => t + m.assists.length, 0),
    avgRating: rated.length ? rated.reduce((t, m) => t + m.rating, 0) / rated.length : null,
    motm: played.filter((m) => m.motm).length,
    hatTricks: played.filter((m) => m.goals.length >= 3).length,
    cleanSheets: played.filter(isCleanSheet).length,
    // Games the team kept a clean sheet in but the player was on for under an hour: they do not
    // count, so "no clean sheets" would read wrong right after one of them.
    shortCleanSheets: played.filter((m) => m.score[1] === 0 && m.minutes < 60).length,
    saves: played.reduce((t, m) => t + (m.saves || 0), 0),
    yellows: played.reduce((t, m) => t + m.yellow, 0),
    reds: played.filter((m) => m.red).length,
    wins: played.filter((m) => result(m) === 'W').length,
  };
  s.minutesPerGoal = s.goals ? Math.round(s.minutes / s.goals) : null;
  return s;
}

export function goalDrought(matches) {
  // consecutive played matches without a goal, most recent first
  let n = 0;
  for (let i = matches.length - 1; i >= 0; i--) {
    const m = matches[i];
    if (!m.played) continue;
    if (m.goals.length) break;
    n += 1;
  }
  return n;
}

export function validateState(state) {
  const errors = [];
  if (!state || typeof state !== 'object') return ['No career data.'];
  if (!state.player || !state.player.name) errors.push('Player name is missing.');
  if (!state.player?.birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(state.player.birthDate)) errors.push('Birth date must be YYYY-MM-DD.');
  if (!state.club) errors.push('Club is missing.');
  for (const m of state.matches || []) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(m.date || '')) errors.push(`Match v ${m.opponent}: date must be YYYY-MM-DD.`);
    const n = m.goals.length;
    if (n > m.score[0]) errors.push(`Match v ${m.opponent} on ${m.date}: you logged ${n} goal${n === 1 ? '' : 's'}, but your team scored ${m.score[0]}.`);
    else if (m.assists.length > m.score[0] - n) errors.push(`Match v ${m.opponent} on ${m.date}: more assists than your teammates' goals.`);
  }
  for (const e of state.events || []) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date || '')) errors.push('An event has no date (YYYY-MM-DD).');
    if (e.type === 'bid' && !e.club) errors.push(`Transfer news on ${e.date}: the club is missing.`);
  }
  return errors;
}

// Upgrade older saves (none yet) and fill defaults.
export function migrate(state) {
  if (!state) return state;
  const s = { ...state };
  s.version = SCHEMA_VERSION;
  s.matches = (s.matches || []).map(normalizeMatch).map((m) => (m.position ? m : { ...m, position: s.player?.position || 'ST' }));
  s.events = (s.events || []).map(normalizeEvent);
  s.choices = s.choices || {};
  s.posts = s.posts || [];
  // The player's replies on social media (engine/threads.js); a broken one is dropped.
  s.replies = (Array.isArray(s.replies) ? s.replies : []).map(normalizeReply).filter(Boolean);
  s.fixtures = fixturesOf(s);
  delete s.upcoming;
  s.settings = { officialPosts: true, ...(s.settings || {}) };
  s.club = makeClub(s.club);
  return s;
}

// ---------- the calendar ----------

// A game on the owner's calendar before it is played (engine/calendar.js): typed in, or read by
// Claude from pictures of the game's calendar ("picture"). Null without a date or an opponent.
export function normalizeFixture(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(raw.date || '')) ? String(raw.date) : '';
  const opponent = String(raw.opponent ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
  if (!date || !opponent) return null;
  const k = String(raw.kickoff || '').trim();
  return {
    id: String(raw.id || uid('m')).slice(0, 80),
    date,
    comp: COMPETITIONS.some((c) => c.id === raw.comp) ? raw.comp : 'league',
    stage: typeof raw.stage === 'string' ? raw.stage.slice(0, 40) : '',
    opponent,
    home: raw.home !== false,
    kickoff: /^([01]\d|2[0-3]):[0-5]\d$/.test(k) ? k : '',
    from: raw.from === 'picture' ? 'picture' : 'hand',
  };
}

export const fixtureOrder = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.kickoff || '').localeCompare(b.kickoff || ''));

// The calendar as saved, with the one "next fixture" of earlier versions moved onto it. A game
// that has been logged (the match took the fixture's id) is no longer on it.
function fixturesOf(s) {
  const list = (Array.isArray(s.fixtures) ? s.fixtures : []).map(normalizeFixture).filter(Boolean);
  const old = s.upcoming ? normalizeFixture({ ...s.upcoming, id: s.upcoming.id || 'next' }) : null;
  if (old && !list.some((f) => f.id === old.id)) list.push(old);
  const logged = new Set(s.matches.map((m) => m.id));
  const seen = new Set();
  return list.filter((f) => !logged.has(f.id) && !seen.has(f.id) && seen.add(f.id)).sort(fixtureOrder);
}
