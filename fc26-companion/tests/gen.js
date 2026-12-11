// Random careers for the stress test and for reading through by hand
// (node tests/gen.js <seed> prints one season's coverage as text).
import { makeRng } from '../src/engine/rng.js';
import { REG } from '../src/engine/registry.js';
import { newCareer, POSITIONS, COMPETITIONS, GOAL_TYPES, OPP_LEVELS, EURO_STAGES, CUP_STAGES, TOURNAMENT_STAGES } from '../src/engine/career.js';
import { buildWorld } from '../src/engine/world.js';
import { addDays } from '../src/engine/util.js';

const CLUB_IDS = [...REG.clubs.keys()];
const NATIONS = [...REG.nations.keys(), 'JM'];
const OPPONENTS = ['Sevilla', 'Brentford', 'Union Berlin', 'Lens', 'Torino', 'Ajax', 'Benfica', 'Celtic', 'Real Madrid', 'Barcelona', 'Bayern Munich', 'Arsenal', 'Inter', 'PSG', 'Mexico', 'Brazil', 'Haiti', 'Japan', 'Galatasaray', 'Sporting CP'];
const MOMENTS = Object.keys(REG.fame.virality.moments);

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
  for (let i = 0; i < n; i++) {
    date = addDays(date, r.int(3, 9));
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
      const type = r.pick(['transfer', 'bid', 'callup', 'award', 'injury', 'return', 'contract', 'sponsor', 'captain']);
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
        name: 'Player of the Month',
        weeks: r.int(1, 12),
        detail: r.chance(0.5) ? 'hamstring' : '',
        years: r.int(1, 6),
        brand: r.chance(0.5) ? 'Northwind Boots' : '',
      });
      date = addDays(date, 1);
    }
  }
  state.upcoming = { id: 'next', date: addDays(date, 4), comp: r.pick(['league', 'ucl', 'cup', 'intl-comp']), opponent: r.pick(OPPONENTS), home: r.chance(0.5) };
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


// Print one random season as plain text: node tests/gen.js <seed> [position] [pronoun] [clubId]
if (import.meta.url === `file://${process.argv[1]}`) {
  const [seed = '1', position, pronoun, clubId] = process.argv.slice(2);
  const state = randomCareer(Number(seed), { position, pronoun, club: clubId ? { id: clubId } : undefined });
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
