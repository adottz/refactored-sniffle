// The trophy cabinet and the badges: what the career has won and its landmarks, worked out from
// the games and news the owner logged. A final won is a trophy (the cup named from the club's
// league in the registry); a league title or anything else won without a logged final is logged
// as "Trophy won". Awards are individual honours. Badges are the collectible side: firsts, goals of
// every kind, big moments, round numbers, fame, life events, and a few secret ones for the
// trouble a career can get into. Nothing here is a real-world fact.
import { REG } from './registry.js';
import { compInfo, result, roleGroup, isCleanSheet, winnerGoal, isTopOpponent, seasonOf } from './career.js';

export const BADGE_GROUPS = [
  ['firsts', 'Firsts'], ['goals', 'Goals'], ['moments', 'Big moments'], ['career', 'Career'], ['life', 'Fame and life'], ['secret', 'Secret'],
];

const B = (group, id, icon, name, how, extra = {}) => ({ group, id, icon, name, how, ...extra });
export const BADGES = [
  B('firsts', 'debut', '👟', 'Debut', 'Play your first game.'),
  B('firsts', 'starter', '📋', 'Starting XI', 'Start a game.'),
  B('firsts', 'first-goal', '⚽', 'Off the mark', 'Score your first goal.'),
  B('firsts', 'first-assist', '🎯', 'Provider', 'Set up your first goal.'),
  B('firsts', 'first-potm', '⭐', 'Player of the Match', 'Be named Player of the Match.'),
  B('firsts', 'ucl-debut', '✨', 'Champions League night', 'Play in the Champions League.'),
  B('firsts', 'ucl-goal', '🌟', 'Champions League goal', 'Score in the Champions League.'),
  B('firsts', 'cap', '🧢', 'Capped', 'Play for your country.'),
  B('firsts', 'intl-goal', '🌍', 'For your country', 'Score for your country.'),
  B('firsts', 'final', '🎟️', 'Big occasion', 'Play in a final.'),

  B('goals', 'brace', '✌️', 'Brace', 'Score twice in one game.'),
  B('goals', 'hat-trick', '🎩', 'Hat-trick', 'Score three in one game.'),
  B('goals', 'four', '🔥', 'Four-goal haul', 'Score four in one game.'),
  B('goals', 'goals-10', '🔟', 'Double figures', 'Score 10 goals.', { count: 'goals', of: 10 }),
  B('goals', 'goals-25', '🥉', '25 goals', 'Score 25 goals.', { count: 'goals', of: 25 }),
  B('goals', 'goals-50', '🥈', 'Half-century', 'Score 50 goals.', { count: 'goals', of: 50 }),
  B('goals', 'goals-100', '🥇', 'Centurion', 'Score 100 goals.', { count: 'goals', of: 100 }),
  B('goals', 'goals-200', '👑', 'Living legend', 'Score 200 goals.', { count: 'goals', of: 200 }),
  B('goals', 'pens-5', '🥅', 'Spot-kick specialist', 'Score 5 penalties.', { count: 'pens', of: 5 }),
  B('goals', 'headers-5', '🗼', 'Aerial threat', 'Score 5 headers.', { count: 'headers', of: 5 }),
  B('goals', 'free-kick', '🌀', 'Dead-ball artist', 'Score a free kick.', { type: 'free-kick' }),
  B('goals', 'bicycle', '🤸', 'Acrobat', 'Score an overhead kick.', { type: 'bicycle' }),
  B('goals', 'long-range', '🚀', 'From distance', 'Score from long range.', { type: 'long-range' }),
  B('goals', 'solo', '🏃', 'Solo run', 'Score after a run on your own.', { type: 'solo' }),
  B('goals', 'chip', '🪶', 'Cheeky chip', 'Score with a chip.', { type: 'chip' }),
  B('goals', 'volley', '💥', 'Sweet volley', 'Score a volley.', { type: 'volley' }),

  B('moments', 'late-winner', '⏱️', 'Late, late show', 'Score a winner in the 85th minute or later.'),
  B('moments', 'final-goal', '🎆', 'Scored in a final', 'Score in a final.'),
  B('moments', 'ko-goal', '🗡️', 'Knockout blow', 'Score in a European knockout game.'),
  B('moments', 'top-side', '🦁', 'Big-game player', 'Score against a top side.'),
  B('moments', 'derby', '⚔️', 'Derby hero', 'Score in a derby.'),
  B('moments', 'birthday', '🎂', 'Birthday goal', 'Score on your birthday.'),
  B('moments', 'rating-9', '💎', 'Near perfect', 'Get a 9.0 rating or better.'),
  B('moments', 'rating-10', '💯', 'Perfect 10', 'Get a 10 rating.'),
  B('moments', 'streak-5', '📈', 'On fire', 'Score in five games in a row.'),
  B('moments', 'celebration', '🕺', 'Signature celebration', 'Show off a new celebration.'),

  B('career', 'apps-50', '🎽', '50 games', 'Play 50 games.', { count: 'apps', of: 50 }),
  B('career', 'apps-100', '🏟️', '100 games', 'Play 100 games.', { count: 'apps', of: 100 }),
  B('career', 'apps-200', '🏛️', '200 games', 'Play 200 games.', { count: 'apps', of: 200 }),
  B('career', 'assists-10', '🧠', 'Playmaker', 'Set up 10 goals.', { count: 'assists', of: 10 }),
  B('career', 'assists-25', '🪄', 'Creator', 'Set up 25 goals.', { count: 'assists', of: 25 }),
  B('career', 'assists-50', '🎼', 'Conductor', 'Set up 50 goals.', { count: 'assists', of: 50 }),
  B('career', 'potm-5', '🌠', 'Star player', 'Be Player of the Match 5 times.', { count: 'motm', of: 5 }),
  B('career', 'potm-10', '☄️', 'Main event', 'Be Player of the Match 10 times.', { count: 'motm', of: 10 }),
  B('career', 'potm-25', '🌌', 'Box office', 'Be Player of the Match 25 times.', { count: 'motm', of: 25 }),
  B('career', 'cs-10', '🧱', 'Brick wall', 'Keep 10 clean sheets.', { count: 'cs', of: 10, roles: ['gk', 'def'] }),
  B('career', 'cs-25', '🛡️', 'Shutout specialist', 'Keep 25 clean sheets.', { count: 'cs', of: 25, roles: ['gk', 'def'] }),
  B('career', 'saves-8', '🧤', 'Shot stopper', 'Make 8 saves in one game.', { roles: ['gk'] }),
  B('career', 'trophy', '🏆', 'Silverware', 'Win a trophy.'),
  B('career', 'double', '🥂', 'The double', 'Win two trophies in one season.'),
  B('career', 'treble', '🍾', 'The treble', 'Win three trophies in one season.'),

  B('life', 'stage-3', '📣', 'Breakout star', 'Become a Breakout star.'),
  B('life', 'stage-4', '📺', 'International name', 'Become an Established international player.'),
  B('life', 'stage-5', '🌐', 'Global superstar', 'Become a Global superstar.'),
  B('life', 'followers-1m', '📱', 'Million club', 'Pass a million followers on one app.'),
  B('life', 'followers-10m', '🛰️', 'Ten million', 'Pass ten million followers on one app.'),
  B('life', 'viral', '🌪️', 'Gone viral', 'Have a moment trend online.'),
  B('life', 'award', '🏅', 'Award winner', 'Win an individual award.'),
  B('life', 'captain', '©️', 'Armband', 'Be named captain.'),
  B('life', 'transfer', '✈️', 'Big move', 'Complete a transfer.'),
  B('life', 'comeback', '🩹', 'Comeback', 'Come back from an injury.'),
  B('life', 'sponsor', '🏷️', 'Brand deal', 'Sign a sponsorship deal.'),

  B('secret', 'red', '🟥', 'Early bath', 'Get sent off.', { secret: true, hint: 'Some nights end early.' }),
  B('secret', 'walkout', '🚪', 'Walked out', 'Walk out of an interview.', { secret: true, hint: 'Not every interview gets to its last question.' }),
  B('secret', 'explosive', '🌶️', 'Main character', 'Say something explosive in public.', { secret: true, hint: 'Say the quiet part out loud.' }),
  B('secret', 'fined', '💸', 'Fined', 'Get fined or charged for something you said.', { secret: true, hint: 'Words can cost money.' }),
  B('secret', 'media-ban', '🤐', 'No comment', 'Get kept away from the press by your club.', { secret: true, hint: 'Say too much, and the club does the talking for a while.' }),
  B('secret', 'sorry', '📝', 'Statement issued', 'Say sorry in public.', { secret: true, hint: 'Some things need a statement.' }),
  B('secret', 'blunder', '🙈', 'Hide the tape', 'Make an error that leads to a goal.', { secret: true, hint: 'Everyone has a moment they would rather forget.' }),
  B('secret', 'big-miss', '😬', 'How did that not go in?', 'Miss a big chance.', { secret: true, hint: 'The goal was open. Somehow.' }),
  B('secret', 'touchline', '😤', 'Heated', 'Have a heated moment on the pitch.', { secret: true, hint: 'Tempers, meet touchline.' }),
];

// Finals that bring a trophy, and what each is called when the registry has no name for it.
const TROPHY_COMPS = { cup: null, ucl: null, uel: null, uecl: null, 'intl-tournament': 'International tournament', 'world-cup': 'World Cup' };

// The club season a trophy counts in. A national team's year counts with the club season it
// ends (a summer tournament final in July belongs to the season just finished), so "2026-27" and
// the summer of 2027 make one season for a double or a treble.
const summerSeason = (date) => {
  const [y, m] = date.split('-').map(Number);
  const start = m >= 8 ? y : y - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
};
const groupOf = (season, date) => (/^\d{4}$/.test(season) ? summerSeason(date) : season);

// A trophy's name as two logs of it would match: "the LaLiga title" and "LaLiga".
const trophyKey = (name) => String(name).toLowerCase().replace(/^the\s+/, '').replace(/\b(title|trophy|winners?|champions?)\b/g, '').replace(/[^\p{L}\p{N}]+/gu, '');

function finalTrophy(b) {
  const m = b.match;
  const ci = compInfo(m);
  const name = m.comp === 'cup' ? REG.leagues.get(b.playerClub?.league)?.cup || 'Domestic cup' : ci.short || TROPHY_COMPS[m.comp] || 'Trophy';
  const g = m.goals.length;
  const a = m.assists.length;
  const how = m.pens ? `on penalties (${m.pens[0]}-${m.pens[1]}) after ${m.score[0]}-${m.score[1]}` : `${m.score[0]}-${m.score[1]}`;
  const role = !m.played ? 'You did not get on.'
    : g >= 3 ? 'A hat-trick in the final.'
      : winnerGoal(m) ? 'You scored the winner.'
        : g === 2 ? 'Two goals in the final.'
          : g === 1 ? 'You scored.'
            : a ? (a === 1 ? 'You set up a goal.' : `You set up ${a} goals.`) : '';
  const detail = [`Beat ${m.opponent} ${how} in the final.`, role, m.motm ? 'Player of the Match.' : ''].filter(Boolean).join(' ');
  const season = ci.isIntl ? b.date.slice(0, 4) : b.season || seasonOf(b.date);
  return {
    id: `${b.id}:trophy`, name, from: 'final', comp: m.comp, date: b.date, bundleId: b.id,
    season, group: groupOf(season, b.date), team: (ci.isIntl ? b.club : b.playerClub || b.club)?.short || '', detail,
  };
}

// Everything in the cabinet, and every badge with what earned it or how close it is.
export function cabinetFor(state, world) {
  const role = roleGroup(state.player.position);
  const defs = BADGES.filter((d) => !d.roles || d.roles.includes(role));
  const bday = /^\d{4}-\d{2}-\d{2}$/.test(state.player.birthDate || '') ? state.player.birthDate.slice(5) : null;
  const got = new Map();
  const earn = (id, b, detail = '') => { if (!got.has(id)) got.set(id, { date: b.date, bundleId: b.id, detail }); };
  const n = { apps: 0, goals: 0, assists: 0, motm: 0, pens: 0, headers: 0, cs: 0 };
  let streak = 0;
  let maxFollowers = 0;
  const trophies = [];
  const honours = [];
  for (const b of world.bundles) {
    if (b.kind === 'match') {
      const m = b.match;
      const ci = compInfo(m);
      const vs = `v ${m.opponent}`;
      if (ci.final && result(m) === 'W' && m.comp in TROPHY_COMPS) trophies.push(finalTrophy(b));
      if (m.played) {
        const g = m.goals.length;
        const a = m.assists.length;
        const types = new Set(m.goals.map((x) => x.type));
        n.apps += 1;
        n.goals += g;
        n.assists += a;
        n.motm += m.motm ? 1 : 0;
        n.pens += m.goals.filter((x) => x.type === 'penalty').length;
        n.headers += m.goals.filter((x) => x.type === 'header').length;
        if (role === 'gk' || role === 'def') n.cs += isCleanSheet(m) ? 1 : 0;
        streak = g ? streak + 1 : 0;
        earn('debut', b, vs);
        if (m.started) earn('starter', b, vs);
        if (g) earn('first-goal', b, vs);
        if (a) earn('first-assist', b, vs);
        if (m.motm) earn('first-potm', b, vs);
        if (ci.isUCL) earn('ucl-debut', b, vs);
        if (ci.isUCL && g) earn('ucl-goal', b, vs);
        if (ci.isIntl) earn('cap', b, vs);
        if (ci.isIntl && g) earn('intl-goal', b, vs);
        if (ci.final) earn('final', b, vs);
        if (g >= 2) earn('brace', b, vs);
        if (g >= 3) earn('hat-trick', b, vs);
        if (g >= 4) earn('four', b, `${g} goals ${vs}`);
        for (const d of defs) if (d.type && types.has(d.type)) earn(d.id, b, vs);
        const win = winnerGoal(m);
        if (win && win.min != null && win.min - (win.added || 0) >= 85) earn('late-winner', b, `${win.added ? `${win.min - win.added}+${win.added}` : win.min}' ${vs}`);
        if (ci.final && g) earn('final-goal', b, vs);
        if (ci.isEuro && ci.knockout && g) earn('ko-goal', b, vs);
        if (g && isTopOpponent(m)) earn('top-side', b, vs);
        if (g && [...(b.stories || []), ...(b.preStories || [])].some((s) => s.type === 'derby')) earn('derby', b, vs);
        if (g && bday && m.date.slice(5) === bday) earn('birthday', b, vs);
        if ((m.rating ?? 0) >= 9) earn('rating-9', b, `${m.rating} ${vs}`);
        if ((m.rating ?? 0) >= 10) earn('rating-10', b, vs);
        if (streak >= 5) earn('streak-5', b, `up to ${vs}`);
        if (role === 'gk' && (m.saves || 0) >= 8) earn('saves-8', b, `${m.saves} saves ${vs}`);
        const mo = new Set(m.moments || []);
        if (mo.has('celebration')) earn('celebration', b, vs);
        if (m.red) earn('red', b, vs);
        if (mo.has('blunder')) earn('blunder', b, vs);
        if (mo.has('miss')) earn('big-miss', b, vs);
        if (mo.has('touchline')) earn('touchline', b, vs);
        for (const d of defs) if (d.count && n[d.count] >= d.of) earn(d.id, b, vs);
      }
    } else {
      const e = b.event;
      if (e.type === 'trophy') trophies.push({ id: `${b.id}:trophy`, name: e.name, from: 'news', date: b.date, bundleId: b.id, season: seasonOf(b.date), group: seasonOf(b.date), team: b.club?.short || '', detail: '' });
      if (e.type === 'award') {
        honours.push({ id: `${b.id}:award`, name: e.name, date: b.date, bundleId: b.id, season: seasonOf(b.date), team: b.club?.short || '' });
        earn('award', b, e.name);
      }
      if (e.type === 'transfer') earn('transfer', b, `to ${e.to?.short || e.to?.name || 'a new club'}`);
      if (e.type === 'captain') earn('captain', b, b.club?.short || '');
      if (e.type === 'return') earn('comeback', b);
      if (e.type === 'sponsor') earn('sponsor', b);
    }
    // Fame, followers, what trended, and the trouble.
    const after = b.kind === 'match' ? `after the game v ${b.match.opponent}` : '';
    const stage = b.fameAfter?.stage?.id || 1;
    for (const s of [3, 4, 5]) if (stage >= s) earn(`stage-${s}`, b, after);
    const f = b.fameAfter?.followers || {};
    maxFollowers = Math.max(maxFollowers, f.instagram || 0, f.x || 0, f.tiktok || 0);
    if (maxFollowers >= 1e6) earn('followers-1m', b, after);
    if (maxFollowers >= 1e7) earn('followers-10m', b, after);
    if ((b.trending || []).length) earn('viral', b, after);
    for (const x of b.incidents || []) {
      if (x.kind === 'walkout') earn('walkout', b, after);
      if ((x.heat || 0) >= 3) earn('explosive', b, after);
    }
    for (const x of b.notices || []) {
      if (x.kind === 'fine' || x.kind === 'charge') earn('fined', b, after);
      if (x.kind === 'ban') earn('media-ban', b, after);
      if (x.kind === 'apologised') earn('sorry', b, after);
    }
  }

  // A trophy logged as news that is also a final in the log, the same season, is one trophy.
  const finals = new Set(trophies.filter((t) => t.from === 'final').map((t) => `${t.season}|${trophyKey(t.name)}`));
  const won = trophies.filter((t) => t.from === 'final' || !finals.has(`${t.season}|${trophyKey(t.name)}`) || !trophyKey(t.name));
  won.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const perSeason = new Map();
  for (const t of won) {
    perSeason.set(t.group, (perSeason.get(t.group) || 0) + 1);
    const at = { date: t.date, id: t.bundleId };
    earn('trophy', at, t.name);
    if (perSeason.get(t.group) >= 2) earn('double', at, `in ${t.group}`);
    if (perSeason.get(t.group) >= 3) earn('treble', at, `in ${t.group}`);
  }

  const badges = defs.map((d) => {
    const e = got.get(d.id) || null;
    return { ...d, earned: e, progress: !e && d.count ? { n: n[d.count], of: d.of } : null };
  });
  const byBundle = {};
  for (const x of badges) if (x.earned) (byBundle[x.earned.bundleId] ||= []).push(x.id);
  return {
    trophies: won, honours, motm: n.motm, badges, byBundle,
    earned: badges.filter((x) => x.earned).length, total: badges.length,
    secretsFound: badges.filter((x) => x.secret && x.earned).length, secrets: badges.filter((x) => x.secret).length,
  };
}

// The badges a game or piece of news earned, in catalog order.
export const badgesOf = (cab, bundleId) => (cab.byBundle[bundleId] || []).map((id) => cab.badges.find((x) => x.id === id)).filter(Boolean);
