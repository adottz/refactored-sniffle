// Random careers for the stress test and for reading through by hand
// (node tests/gen.js <seed> prints one season's coverage as text).
import { makeRng } from '../src/engine/rng.js';
import { REG } from '../src/engine/registry.js';
import { newCareer, POSITIONS, COMPETITIONS, GOAL_TYPES, OPP_LEVELS, EURO_STAGES, CUP_STAGES, TOURNAMENT_STAGES, canGoToExtraTime, isOwnSide, clubAt, roleGroup } from '../src/engine/career.js';
import { buildWorld } from '../src/engine/world.js';
import { addDays } from '../src/engine/util.js';

const CLUB_IDS = [...REG.clubs.keys()];
const NATIONS = [...REG.nations.keys(), 'JM'];
const OPPONENTS = ['Sevilla', 'Brentford', 'Union Berlin', 'Lens', 'Torino', 'Ajax', 'Benfica', 'Celtic', 'Real Madrid', 'Barcelona', 'Bayern Munich', 'Arsenal', 'Inter', 'PSG', 'Mexico', 'Brazil', 'Haiti', 'Japan', 'Galatasaray', 'Sporting CP'];
const MOMENTS = Object.keys(REG.fame.virality.moments);
const CLUB_OPPONENTS = OPPONENTS.filter((o) => !['Mexico', 'Brazil', 'Haiti', 'Japan'].includes(o));
const NATION_OPPONENTS = ['Mexico', 'Brazil', 'Haiti', 'Japan', 'Spain', 'Morocco', 'Canada', 'Portugal', 'Dominican Republic', 'Jamaica'];
// Opponents the way a player would type them, league by league (names only, for test seasons).
const LEAGUE_OPPONENTS = {
  laliga: ['Sevilla', 'Real Betis', 'Villarreal', 'Real Sociedad', 'Athletic Club', 'Valencia', 'Girona', 'Celta Vigo', 'Osasuna', 'Getafe'],
  pl: ['Brentford', 'Brighton', 'Fulham', 'Crystal Palace', 'Everton', 'West Ham', 'Bournemouth', 'Wolves', 'Nottingham Forest'],
  bundesliga: ['Union Berlin', 'Stuttgart', 'Eintracht Frankfurt', 'Freiburg', 'Wolfsburg', 'Mainz', 'Hoffenheim', 'Werder Bremen'],
  seriea: ['Torino', 'Atalanta', 'Roma', 'Lazio', 'Fiorentina', 'Bologna', 'Genoa', 'Udinese'],
  ligue1: ['Lens', 'Lyon', 'Monaco', 'Lille', 'Nice', 'Rennes', 'Strasbourg', 'Nantes'],
  'efl-champ': ['Sheffield Wednesday', 'Middlesbrough', 'Norwich City', 'Coventry City', 'Hull City', 'Bristol City', 'Millwall', 'Watford'],
  other: ['Harbour Town', 'Northfield Athletic', 'CD Ribera', 'SV Kraichtal', 'Westgate Rovers', 'Union Calvera'],
};
const EURO_ONLY = ['Benfica', 'Sporting CP', 'Porto', 'Ajax', 'PSV', 'Celtic', 'Galatasaray', 'Club Brugge', 'Salzburg'];

// The season's European competition, by the size of the club: one at most.
function euroFor(r, tier) {
  if (tier === 'giant' || tier === 'elite') return 'ucl';
  if (tier === 'big') return r.chance(0.6) ? 'ucl' : 'uel';
  if (tier === 'mid') return r.pick(['uel', 'uecl', null, null]);
  return null;
}

// A match the log form would accept: the right kind of opponent, extra time and penalties only in
// knockout ties, goal minutes while the player was on the pitch, a half-time score that fits them,
// a rating that follows the game. Fixtures follow the calendar: European nights from September,
// cup rounds through the winter, international windows, friendlies in July; a lost knockout tie
// usually ends the run.
function tidyMatch(r, i, date, state, out, season) {
  const month = Number(date.slice(5, 7));
  const day = Number(date.slice(8, 10));
  const here = clubAt(state, date);
  if (season.club !== here.id) Object.assign(season, { club: here.id, euro: euroFor(r, here.tier) });
  const windowMonth = [9, 10, 11, 3, 6].includes(month);
  const intlCount = season.intl[date.slice(0, 7)] || 0;
  let comp;
  if (month === 6) comp = r.pick(['intl-friendly', 'intl-comp']);
  else if (month === 7) comp = 'friendly';
  else if (windowMonth && intlCount < 2 && r.chance(0.2)) comp = r.pick(['intl-friendly', 'intl-comp', 'intl-comp']);
  else {
    const pool = ['league', 'league', 'league', 'league', 'league'];
    if (!out.has('cup') && (month >= 10 || month <= 5)) pool.push('cup');
    // Eight league-phase games, then the knockout rounds.
    const lp = month >= 9 || month === 1;
    if (season.euro && !out.has(season.euro) && month !== 8 && (month >= 9 || month <= 5) && !(lp && (season.lp || 0) >= 8)) pool.push(season.euro, season.euro);
    comp = r.pick(pool);
  }
  if (comp.startsWith('intl')) season.intl[date.slice(0, 7)] = intlCount + 1;
  const euroStage = month >= 9 || month === 1 ? 'League phase' : month === 2 ? 'Knockout play-offs' : month === 3 ? 'Round of 16' : month === 4 ? (day < 20 ? 'Quarter-finals' : 'Semi-finals') : (day < 15 ? 'Semi-finals' : 'Final');
  const cupStage = month >= 8 ? 'Early round' : month === 1 ? 'Round of 16' : month === 2 ? 'Quarter-finals' : month <= 4 ? 'Semi-finals' : 'Final';
  const stage = ['ucl', 'uel', 'uecl'].includes(comp) ? euroStage : comp === 'cup' ? cupStage : '';
  const intl = comp.startsWith('intl');
  const league = LEAGUE_OPPONENTS[here.league] ? here.league : 'other';
  const known = [...REG.clubs.values()].filter((c) => c.id !== here.id);
  const domestic = [...known.filter((c) => c.league === league).map((c) => c.short), ...LEAGUE_OPPONENTS[league]];
  const abroad = [...known.filter((c) => c.league !== league).map((c) => c.short), ...EURO_ONLY,
    ...Object.entries(LEAGUE_OPPONENTS).filter(([k]) => k !== league && k !== 'other' && k !== 'efl-champ').flatMap(([, v]) => v.slice(0, 3))];
  const pool2 = intl ? NATION_OPPONENTS : ['ucl', 'uel', 'uecl', 'friendly'].includes(comp) ? abroad : domestic;
  const opponents = pool2.filter((o) => !isOwnSide(state, { comp, opponent: o, date }));
  // Both legs of a knockout tie are against the same side.
  const tieKey = stage && stage !== 'League phase' ? `${comp}:${stage}` : null;
  const opponent = (tieKey && season.ties[tieKey]) || r.pick(opponents);
  if (tieKey) season.ties[tieKey] = opponent;
  if (stage === 'League phase') season.lp = (season.lp || 0) + 1;
  const ko = canGoToExtraTime({ comp, stage });
  const s0 = r.pick([0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 4, 5]);
  const s1 = r.pick([0, 0, 1, 1, 1, 2, 2, 3, 4]);
  // A final is one game, so a level final always goes to penalties; other rounds may be a first leg.
  const final = stage === 'Final';
  const extra = ko && s0 === s1 && r.chance(final ? 0.7 : 0.5);
  const pens = ko && s0 === s1 && (final || extra || r.chance(0.3)) ? (() => { const a = r.int(2, 6); let b = r.int(1, 6); if (b === a) b = a - 1; return [a, b]; })() : null;
  const full = extra ? 120 : 90;
  const position = state.player.position;
  const group = roleGroup(position);
  const gk = group === 'gk';
  // A goalkeeper starts and plays the whole game, or sits on the bench.
  const played = r.chance(gk ? 0.85 : 0.92);
  const started = played && (gk || r.chance(0.8));
  const on = !played ? 0 : started ? 0 : r.int(55, full - 5);
  const off = !played ? 0 : started && !gk && r.chance(0.3) ? r.int(58, full - 4) : full;
  const minutes = played ? Math.min(full, off - on + (off === full ? r.int(0, 4) : 0)) : 0;
  // Goals and assists the way each position gets them: a centre-back scores a few a season.
  const G = { att: [0, 0, 0, 1, 1, 1, 2, 3], mid: [0, 0, 0, 0, 0, 1, 1, 2], def: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1], gk: [0] };
  const A = { att: [0, 0, 0, 1, 1, 2], mid: [0, 0, 0, 1, 1, 2], def: [0, 0, 0, 0, 0, 1], gk: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1] };
  const g = played ? Math.min(s0, r.pick(G[group])) : 0;
  const a = played ? Math.min(s0 - g, r.pick(A[group])) : 0;
  // A minute while on the pitch; now and then written as stoppage time.
  const minute = () => {
    if (r.chance(0.1)) return null;
    const m = r.int(on + 1, Math.max(on + 1, off));
    if (m === 45 && r.chance(0.5)) return `45+${r.int(1, 4)}`;
    if (m === 90 && r.chance(0.6)) return `90+${r.int(1, 6)}`;
    return m;
  };
  const goals = Array.from({ length: g }, () => ({ min: minute(), type: r.pick(GOAL_TYPES).id, assist: r.chance(0.3) ? 'Teammate' : '' }));
  const assists = Array.from({ length: a }, () => ({ min: minute(), scorer: r.chance(0.5) ? 'Teammate' : '' }));
  const base = (x) => (x.min == null ? null : typeof x.min === 'string' ? Number(x.min.split('+')[0]) : x.min);
  const firstHalf = [...goals, ...assists].filter((x) => base(x) != null && base(x) <= 45).length;
  const secondHalf = [...goals, ...assists].filter((x) => base(x) != null && base(x) > 45).length;
  const h0 = r.int(firstHalf, Math.max(firstHalf, s0 - secondHalf));
  const ht = r.chance(0.6) ? [h0, r.int(0, s1)] : null;
  const win = s0 > s1 || (pens && pens[0] > pens[1]);
  const rating = played && r.chance(0.9) ? Math.round(Math.min(10, Math.max(4.5, 6.4 + g * 0.9 + a * 0.5 + (win ? 0.3 : -0.2) + (gk && s1 === 0 ? 0.8 : 0) - (gk ? s1 * 0.25 : 0) + r.float(-1, 1))) * 10) / 10 : null;
  const red = played && r.chance(0.02);
  // Knocked out: a lost single game, or (two legs) most of the time.
  if (ko && !win && (final || pens || r.chance(0.6))) out.add(comp);
  if (final) out.add(comp);
  return {
    id: `m${String(i + 1).padStart(2, '0')}`,
    date, comp, stage, home: final ? r.chance(0.5) : r.chance(0.5), opponent,
    oppLevel: findLevel(r, opponent),
    score: [s0, s1], ht, pens, played, started, minutes, position, goals, assists, rating,
    shots: played && r.chance(0.5) ? r.int(g, g + 5) : null,
    saves: gk && played ? r.int(0, 8) : null,
    yellow: played && r.chance(0.12) ? 1 : 0,
    red, redMin: red ? r.int(on + 1, Math.max(on + 1, off)) : null,
    penMissed: played && !gk && r.chance(0.03) ? 1 : 0,
    motm: played && (rating ?? 0) >= 8 && r.chance(0.6),
    moments: played && r.chance(0.15) ? [r.pick(MOMENTS)] : [],
    // Usual kick-off times: European nights in the evening, league games through the day.
    kickoff: r.chance(0.5) ? r.pick(['ucl', 'uel', 'uecl'].includes(comp) ? ['18:45', '21:00'] : intl ? ['18:00', '20:45'] : kickoffsOn(date)) : '',
  };
}
// League kick-offs by day: Friday and Monday evenings, weekend afternoons, midweek evenings.
function kickoffsOn(date) {
  const wd = new Date(`${date}T12:00:00Z`).getUTCDay();
  if (wd === 1 || wd === 5) return ['20:00'];
  if (wd === 6) return ['12:30', '15:00', '17:30'];
  if (wd === 0) return ['14:00', '16:30'];
  return ['19:30', '20:00'];
}
// Known clubs carry their own level; others get one now and then.
const findLevel = (r, opponent) => (REG.clubs.size && [...REG.clubs.values()].some((c) => c.short === opponent || c.name === opponent) ? null : r.chance(0.6) ? r.pick(OPP_LEVELS).id : null);

export function randomCareer(seed, opts = {}) {
  const r = makeRng(seed);
  // Minutes the way people type them: mostly plain, sometimes missing, sometimes 45+2 or 90+3.
  const minute = () => (r.chance(0.15) ? null : r.chance(0.12) ? `${r.pick([45, 90, 90])}+${r.int(1, 6)}` : r.int(1, 120));
  const nation = opts.nation || r.pick(NATIONS);
  const custom = opts.club ? !opts.club.id : r.chance(0.3);
  const club = opts.club ? opts.club : custom
    ? { name: r.pick(['Harbour Town', 'Northfield Athletic', 'CD Ribera', 'SV Kraichtal']), league: r.pick(['efl-champ', 'other', 'pl', 'laliga']), tier: r.pick(['lower', 'mid', 'big']) }
    : { id: r.pick(CLUB_IDS) };
  const position = opts.position || r.pick(POSITIONS).id;
  const state = newCareer({
    seed,
    createdAt: '2026-07-01',
    player: {
      name: r.pick(['Luca Moreno', 'Ana Ventura', 'Kai Okafor', 'Sam Reyes', 'Jean-Luc Ndiaye', 'Mia Schröder']),
      birthDate: `${r.int(1996, 2009)}-0${r.int(1, 9)}-1${r.int(0, 9)}`,
      nation: nation === 'JM' ? 'JM' : nation,
      nationName: nation === 'JM' ? 'Jamaica' : '',
      depth: nation === 'JM' ? 0.9 : null,
      position,
      pronoun: opts.pronoun || r.pick(['he', 'she', 'they']),
      startStatus: r.pick(['academy', 'young', 'pro', 'intl']),
    },
    club,
  });
  let date = '2026-08-08';
  const n = r.int(8, 36);
  const out = new Set();
  const season = { club: null, euro: null, intl: {}, ties: {} };
  for (let i = 0; i < n; i++) {
    date = addDays(date, r.int(3, 9));
    if (opts.tidy) {
      state.matches.push(tidyMatch(r, i, date, state, out, season));
      tidyEvent(r, date, state);
      if (state.events.at(-1)?.date > date) date = state.events.at(-1).date;
      continue;
    }
    const comp = r.pick(COMPETITIONS).id;
    const stages = ['ucl', 'uel', 'uecl'].includes(comp) ? EURO_STAGES : comp === 'cup' ? CUP_STAGES : ['intl-tournament', 'world-cup'].includes(comp) ? TOURNAMENT_STAGES : [];
    const s0 = r.int(0, 5);
    const s1 = r.int(0, 4);
    const played = r.chance(0.92);
    const g = played ? Math.min(s0, r.pick([0, 0, 0, 1, 1, 2, 3])) : 0;
    const a = played ? Math.min(s0 - g, r.pick([0, 0, 1, 2])) : 0;
    state.matches.push({
      id: `m${String(i + 1).padStart(2, '0')}`,
      date,
      comp,
      stage: stages.length ? r.pick(stages) : '',
      home: r.chance(0.5),
      opponent: r.pick(OPPONENTS),
      oppLevel: r.chance(0.5) ? r.pick(OPP_LEVELS).id : null,
      score: [s0, s1],
      ht: r.chance(0.6) ? [Math.min(s0, r.int(0, 2)), Math.min(s1, r.int(0, 2))] : null,
      pens: s0 === s1 && stages.length && r.chance(0.3) ? [r.int(3, 5), r.int(2, 5)] : null,
      played,
      started: r.chance(0.8),
      minutes: r.int(10, 120),
      position,
      goals: Array.from({ length: g }, () => ({ min: minute(), type: r.pick(GOAL_TYPES).id, assist: r.chance(0.3) ? 'Teammate' : '' })),
      assists: Array.from({ length: a }, () => ({ min: minute(), scorer: r.chance(0.5) ? 'Teammate' : '' })),
      rating: r.chance(0.85) ? Math.round(r.float(4.5, 10) * 10) / 10 : null,
      shots: r.chance(0.5) ? r.int(0, 8) : null,
      saves: position === 'GK' ? r.int(0, 9) : null,
      yellow: r.chance(0.12) ? 1 : 0,
      red: r.chance(0.03),
      penMissed: r.chance(0.04) ? 1 : 0,
      motm: r.chance(0.15),
      moments: r.chance(0.2) ? [r.pick(MOMENTS)] : [],
      kickoff: r.chance(0.5) ? `${r.int(12, 21)}:${r.pick(['00', '15', '30', '45'])}` : '',
    });
    if (r.chance(0.18)) {
      const type0 = r.pick(['transfer', 'bid', 'callup', 'award', 'injury', 'return', 'contract', 'sponsor', 'captain']);
      // Every other award is a trophy instead, so the random streams stay as they were.
      const type = type0 === 'award' && state.events.length % 2 ? 'trophy' : type0;
      const target = r.chance(0.8) ? { id: r.pick(CLUB_IDS) } : { name: 'Harbour Town', league: 'other', tier: 'mid' };
      state.events.push({
        id: `e${String(state.events.length + 1).padStart(2, '0')}`,
        date: addDays(date, 1),
        type,
        to: target,
        loan: r.chance(0.2),
        club: target,
        status: r.pick(['interest', 'bid', 'rejected', 'accepted']),
        fee: r.chance(0.5) ? `€${r.int(5, 120)}m` : '',
        team: r.pick(['senior', 'u21']),
        competition: r.chance(0.5) ? 'Nations League' : '',
        name: type === 'trophy' ? 'League title' : 'Player of the Month',
        weeks: r.int(1, 12),
        detail: r.chance(0.5) ? 'hamstring' : '',
        years: r.int(1, 6),
        brand: r.chance(0.5) ? 'Northwind Boots' : '',
      });
      date = addDays(date, 1);
    }
  }
  if (opts.tidy) {
    const comp = r.pick(['league', 'league', 'ucl', 'cup']);
    const opponent = r.pick(CLUB_OPPONENTS.filter((o) => !isOwnSide(state, { comp, opponent: o, date: addDays(date, 4) })));
    state.fixtures = [{ id: 'next', date: addDays(date, 4), comp, stage: comp === 'ucl' ? 'League phase' : comp === 'cup' ? 'Early round' : '', opponent, home: r.chance(0.5) }];
  } else state.fixtures = [{ id: 'next', date: addDays(date, 4), comp: r.pick(['league', 'ucl', 'cup', 'intl-comp']), opponent: r.pick(OPPONENTS), home: r.chance(0.5) }];
  // Answer about two thirds of the interviews, sometimes walking past.
  const w0 = buildWorld(state);
  for (const b of w0.bundles) {
    for (const iv of b.interviews) {
      if (!r.chance(0.67)) continue;
      const answers = {};
      for (const q of iv.questions) answers[q.id] = r.pick(q.options).id;
      state.choices[iv.id] = { answers };
    }
  }
  return state;
}


// Events the log form would accept: a move or a bid involves another club, a call-up a real team.
function tidyEvent(r, date, state) {
  if (!r.chance(0.15)) return;
  const day = addDays(date, 1);
  const here = clubAt(state, day);
  const others = CLUB_IDS.filter((id) => id !== here?.id);
  const type0 = r.pick(['transfer', 'bid', 'bid', 'callup', 'award', 'injury', 'contract', 'sponsor', 'captain']);
  const type = type0 === 'award' && state.events.length % 2 ? 'trophy' : type0;
  const id = `e${String(state.events.length + 1).padStart(2, '0')}`;
  const target = { id: r.pick(others) };
  const e = { id, date: day, type };
  if (type === 'transfer') Object.assign(e, { to: target, loan: r.chance(0.2), fee: r.chance(0.5) ? `€${r.int(5, 120)}m` : '' });
  else if (type === 'bid') Object.assign(e, { club: target, status: r.pick(['interest', 'bid', 'rejected', 'accepted']), fee: r.chance(0.5) ? `€${r.int(5, 120)}m` : '' });
  else if (type === 'callup') Object.assign(e, { team: r.pick(['senior', 'u21']), competition: r.chance(0.5) ? 'Nations League' : '' });
  else if (type === 'award') e.name = 'Player of the Month';
  else if (type === 'trophy') e.name = r.pick(['League title', 'Super Cup']);
  else if (type === 'injury') Object.assign(e, { weeks: r.int(1, 8), detail: r.chance(0.5) ? 'hamstring' : '' });
  else if (type === 'contract') e.years = r.int(1, 6);
  else if (type === 'sponsor') e.brand = 'Northwind Boots';
  state.events.push(e);
  if (type === 'injury') state.events.push({ id: `e${String(state.events.length + 1).padStart(2, '0')}`, date: addDays(day, e.weeks * 7), type: 'return' });
}

// Print one random season as plain text: node tests/gen.js <seed> [position] [pronoun] [clubId] [--tidy]
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const tidy = args.includes('--tidy');
  const [seed = '1', position, pronoun, clubId] = args.filter((a) => a !== '--tidy');
  const state = randomCareer(Number(seed), { position, pronoun, club: clubId ? { id: clubId } : undefined, tidy });
  const w = buildWorld(state);
  const who = (x) => (x === 'player' ? state.player.name : typeof x === 'string' ? REG.people.get(x)?.name || x : x?.fictional || '?');
  const out = [`${state.player.name} (${state.player.pronoun}, ${state.player.position}, ${state.player.nation}) at ${state.club.name}`];
  for (const b of w.bundles) {
    const m = b.match;
    out.push('', `===== ${b.id} ${b.date} ${m ? `${m.comp} ${m.stage || ''} v ${m.opponent} ${m.score.join('-')} | ${m.played ? `${m.minutes}' g${m.goals.length} a${m.assists.length} r${m.rating ?? '-'}${m.motm ? ' motm' : ''}${m.red ? ' RED' : ''}` : 'unused'}` : `${b.event.type} ${b.event.status || ''} ${b.event.to?.name || b.event.club?.name || ''}`} | fame ${b.fameAfter.fame.toFixed(1)} ${b.fameAfter.stage.name}`);
    for (const ep of b.episodes) {
      out.push(`  [TV] ${ep.title}`);
      for (const sg of ep.segments) for (const l of sg.lines) out.push(`     ${who(l.who)}: ${l.text}`);
    }
    for (const a of b.articles) out.push(`  [PAPER] ${a.outletName}${a.byline ? ` (${who(a.byline)})` : ''}: ${a.headline}${a.headlineEn && a.lang !== 'en' ? ` [${a.headlineEn}]` : ''}`, ...(a.body || []).map((t) => `     ${t}`));
    for (const iv of b.interviews) {
      out.push(`  [INTERVIEW ${iv.kind}] ${iv.outletName || ''} ${iv.interviewer ? who(iv.interviewer) : iv.interviewerLabel || ''} (${iv.status})`);
      for (const q of iv.questions) out.push(`     Q: ${q.text}`, ...q.options.map((o) => `        - ${o.tone}: ${o.text}`));
    }
    for (const p of b.social) out.push(`  [${p.platform}] ${p.account.name}: ${p.title || p.text || ''}${p.translation ? ` [${p.translation}]` : ''}`, ...(p.comments || []).map((c) => `       > ${c.user}: ${c.text}`));
  }
  console.log(out.join('\n'));
}
