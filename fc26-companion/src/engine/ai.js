// What the page asks Claude, and how its answers are taken in. Two jobs: reading the game's
// post-match screenshots into the match form, and live interviews answered in the player's own
// words. Pure functions, tested in node; the page sends the prompts (src/ui/ai.js).
//
// Claude only ever sees the career the owner logged. The interviewer is told the facts of the
// game and nothing else, never writes as a named real person, and every question is checked
// before it is shown (cleanQuestion): no rumours, sources, exclusives or accusations.
import { findClubByName, fold, REG } from './registry.js';
import {
  COMPETITIONS, GOAL_TYPES, clubAt, positionLabel, mediaName, nationInfo, isOwnSide, compInfo, ageAt, seasonOf, roleGroup,
  computeStats, minuteLabel, result, isEvening, isCleanSheet,
} from './career.js';
import { seasonNumbers, nationThe } from './phrases.js';
import { PLAYER_STATS, TEAM_STATS, statValue } from './stats.js';
import { LIVE_TONES, TONES } from './interviews.js';
import { listJoin } from './util.js';

// ---------- reading screenshots ----------

const isIntlComp = (comp) => String(comp || '').startsWith('intl') || comp === 'world-cup';
const statUnit = (def) => (def.kind === 'pct' ? ' (a percentage, as a number: 88)' : def.kind === 'km' ? ' (km)' : '');
const plainLabel = (def) => def.label.replace(/ \(.*\)$/, '');

// The instructions sent with the screenshots. `date` and `comp` are what the form holds, so the
// player's side is the club they were at on that date (or their country, in an international).
export function screenshotPrompt(state, date, comp) {
  const club = clubAt(state, date || '9999-12-31');
  const p = state.player;
  const nat = nationInfo(state);
  const clubNames = [...new Set([club.name, club.short])].filter(Boolean).map((n) => `"${n}"`).join(' or ');
  const shown = [...new Set([p.name, mediaName(state)].filter(Boolean))].map((n) => `"${n}"`).join(' or ');
  const side = isIntlComp(comp)
    ? `This was an international: the player's side is ${nationThe(nat.name)}.`
    : `The player's club is shown as ${clubNames} (on international duty it would be ${nationThe(nat.name)}).`;
  return [
    'These are screenshots from EA SPORTS FC 26, taken after a match in Player Career mode. They can include the full-time result screen, Match Facts (team statistics), Player Ratings, and the player\'s own Player Performance screen, in any order. Some may be photos of a TV.',
    `The player is ${p.name}${p.number != null ? `, shirt number ${p.number}` : ''}, a ${positionLabel(p.position).toLowerCase()}. In the game the name may appear as ${shown}, or as an initial and surname. ${side}`,
    '',
    'Read only what the screenshots show. Never guess, estimate or work out a number that is not on screen: use null for anything you cannot see. The player\'s numbers must be the player\'s own, never the team\'s.',
    '',
    'Reply with only one JSON object with these fields:',
    '- fc: true if these are FC match screens, false if not.',
    '- home, away: the two team names as shown (the home side is the one listed first or on the left). playerSide: "home" or "away" for the player\'s side, or null if you cannot tell.',
    '- score: [home goals, away goals] at full time. halfTime and penalties (a shoot-out score): the same shape, or null.',
    '- competition: the competition name as shown, or null.',
    '- player: an object with',
    '  - found: true if the player\'s own numbers or name appear anywhere.',
    '  - rating: the player\'s match rating out of 10. minutes: minutes played. started: true or false, null if not shown.',
    '  - goals: one entry per goal the player scored, as {"minute": "23", "penalty": false, "assist": "name of the teammate who assisted, or null"}. Minutes as shown, such as "23" or "90+2"; null for a minute that is not shown.',
    '  - assists: one entry per goal the player assisted, as {"minute": "67", "scorer": "name or null"}.',
    '  - shots, saves (goalkeepers), yellow (0, 1 or 2), red (true or false), motm (true only if the player is shown as Player of the Match).',
    `  - when shown: ${PLAYER_STATS.map((d) => `${d.id} = ${plainLabel(d).toLowerCase()}${statUnit(d)}`).join('; ')}.`,
    `- team: match facts as [home, away] pairs, null when not shown: ${TEAM_STATS.map((d) => `${d.id} = ${plainLabel(d).toLowerCase()}`).join('; ')}.`,
    '- other: up to 8 more numbers shown for the player that have no field above, as [{"label": "Crosses", "value": "3"}].',
    '- unclear: one short sentence about anything you could not read, or null.',
    '',
    'Example of the shape only (made-up values):',
    JSON.stringify({
      fc: true, home: 'Home FC', away: 'Away FC', playerSide: 'home', score: [2, 1], halfTime: [1, 0], penalties: null, competition: 'League name',
      player: {
        found: true, rating: 8.1, minutes: 90, started: true, goals: [{ minute: '23', penalty: false, assist: 'Teammate' }, { minute: '90+2', penalty: true, assist: null }], assists: [],
        shots: 4, saves: null, yellow: 0, red: false, motm: true, shotsOnTarget: 3, passes: 31, passAccuracy: 87, distance: 10.8,
      },
      team: { possession: [58, 42], shots: [14, 6], shotsOnTarget: [7, 2] },
      other: [{ label: 'Crosses', value: '3' }], unclear: null,
    }),
  ].join('\n');
}

// The competition on screen, as one of the form's competitions (null when it cannot be told).
const COMP_RULES = [
  [/champions league/i, 'ucl'], [/europa league/i, 'uel'], [/conference league/i, 'uecl'],
  [/world cup/i, 'world-cup'],
  [/international friendl|intl\.? friendl/i, 'intl-friendly'],
  [/nations league|qualif/i, 'intl-comp'],
  [/\beuro(pean championship)?\b|copa am[eé]rica|africa cup|afcon|gold cup|asian cup/i, 'intl-tournament'],
  [/friendl/i, 'friendly'],
  [/\bcup\b|copa del rey|pokal|coppa|coupe|trophy|shield|supercopa|super ?cup|supercoppa|troph[eé]e/i, 'cup'],
  [/premier league|championship|laliga|la liga|bundesliga|serie a|ligue 1|\bleague\b|\bliga\b|eredivisie|primeira|mls/i, 'league'],
];
export function mapCompetition(text) {
  if (!text || typeof text !== 'string') return null;
  for (const [re, id] of COMP_RULES) if (re.test(text) && COMPETITIONS.some((c) => c.id === id)) return id;
  return null;
}

const cleanName = (s, max = 40) => (typeof s === 'string' || typeof s === 'number' ? String(s) : '').replace(/\s+/g, ' ').trim().slice(0, max);
// "23", "90+2", "45 + 1'", 67 -> the form's minute text; anything else -> ''.
export function minuteText(x) {
  if (x == null || typeof x === 'boolean') return '';
  const s = String(x).replace(/['’′\s]/g, '').replace(/min\.?$/i, '');
  if (!/^\d{1,3}(\+\d{1,2})?$/.test(s)) return '';
  const base = Number(s.split('+')[0]);
  return base >= 1 && base <= 120 ? s : '';
}
const pairOf = (x) => (Array.isArray(x) && x.length === 2 ? x : null);
const whole = (x, lo, hi) => {
  if (x == null || x === '' || typeof x === 'boolean') return null;
  const n = Number(x);
  return Number.isInteger(n) && n >= lo && n <= hi ? n : null;
};
const scorePair = (x) => {
  const p = pairOf(x);
  if (!p) return null;
  const a = whole(p[0], 0, 30);
  const b = whole(p[1], 0, 30);
  return a == null || b == null ? null : [a, b];
};
// A goal or an assist as the reading gives it: an object, or just the minute.
const goalOf = (g) => (g && typeof g === 'object' ? g : { minute: g });

// Takes Claude's reading into the match form's draft. Returns the new draft, what was filled
// (labels in form order), what is left to add by hand, and warnings to show beside them. Nothing
// is saved: the owner checks the form and logs the match as usual.
export function applyReading(reading, state, draft) {
  const d = JSON.parse(JSON.stringify(draft || {}));
  const filled = [];
  const warnings = [];
  const r = reading && typeof reading === 'object' && !Array.isArray(reading) ? reading : {};
  if (r.fc === false) warnings.push('Claude did not recognise these as FC 26 match screens, so check everything below.');

  const comp = mapCompetition(r.competition);
  if (comp) { d.comp = comp; filled.push('Competition'); }
  const intl = isIntlComp(d.comp);
  const date = d.date || '9999-12-31';
  const mine = (name) => !!cleanName(name) && isOwnSide(state, { comp: d.comp || 'league', opponent: cleanName(name), date });

  // Which side was the player's: what Claude saw, checked against the names on screen.
  let side = r.playerSide === 'home' || r.playerSide === 'away' ? r.playerSide : null;
  const homeMine = mine(r.home);
  const awayMine = mine(r.away);
  if (homeMine && !awayMine) side = 'home';
  else if (awayMine && !homeMine) side = 'away';
  const ours = (p) => (side === 'home' ? p : [p[1], p[0]]);

  if (side) {
    const opp = cleanName(side === 'home' ? r.away : r.home);
    if (opp) {
      const known = intl ? [...REG.nations.values()].find((n) => fold(n.name) === fold(opp)) : findClubByName(opp);
      d.opponent = known ? (intl ? known.name : known.short) : opp;
      filled.push('Opponent');
    }
    d.home = side === 'home' ? '1' : '0';
    filled.push('Venue');
    const sc = scorePair(r.score);
    if (sc) {
      [d.score0, d.score1] = ours(sc).map(String);
      filled.push('Score');
    }
    const ht = scorePair(r.halfTime);
    if (ht) {
      [d.ht0, d.ht1] = ours(ht).map(String);
      filled.push('Half-time score');
    }
    const pens = scorePair(r.penalties);
    if (pens && pens[0] !== pens[1]) {
      [d.pens0, d.pens1] = ours(pens).map(String);
      filled.push('Penalty shoot-out');
    }
  } else if (r.home || r.away) {
    warnings.push(`Could not tell which side was yours in ${[r.home, r.away].map((x) => cleanName(x)).filter(Boolean).join(' v ')}, so the opponent, venue and score are left for you.`);
  }

  const p = r.player && typeof r.player === 'object' && !Array.isArray(r.player) ? r.player : null;
  if (p && p.found !== false) {
    d.played = true;
    const rating = Number(String(p.rating ?? '').replace(',', '.'));
    if (p.rating != null && p.rating !== '' && rating >= 1 && rating <= 10) { d.rating = String(Math.round(rating * 10) / 10); filled.push('Match rating'); }
    const mins = whole(p.minutes, 1, 120);
    if (mins != null) { d.minutes = String(mins); filled.push('Minutes'); }
    if (p.started === true || p.started === false) { d.started = p.started; filled.push(p.started ? 'Started' : 'Came off the bench'); }
    if (Array.isArray(p.goals)) {
      const before = Array.isArray(d.goals) ? d.goals : [];
      d.goals = p.goals.slice(0, 10).map(goalOf).map((g, i) => {
        const min = minuteText(g.minute);
        // A goal typed in before reading keeps its type when it is the same goal.
        const kept = before.find((b) => min && minuteText(b.min) === min) || (!min ? before[i] : null);
        return { min, type: g.penalty === true ? 'penalty' : kept?.type || 'other', assist: cleanName(g.assist, 30) || kept?.assist || '' };
      });
      filled.push(d.goals.length ? `Your goals (${d.goals.length})` : 'No goals');
    }
    if (Array.isArray(p.assists)) {
      const before = Array.isArray(d.assists) ? d.assists : [];
      d.assists = p.assists.slice(0, 10).map(goalOf).map((a, i) => {
        const min = minuteText(a.minute);
        const kept = before.find((b) => min && minuteText(b.min) === min) || (!min ? before[i] : null);
        return { min, scorer: cleanName(a.scorer, 30) || kept?.scorer || '' };
      });
      filled.push(d.assists.length ? `Your assists (${d.assists.length})` : 'No assists');
    }
    const shots = whole(p.shots, 0, 60);
    if (shots != null) { d.shots = String(shots); filled.push('Shots'); }
    const saves = whole(p.saves, 0, 40);
    if (saves != null) { d.saves = String(saves); filled.push('Saves'); }
    const yellow = whole(p.yellow, 0, 2);
    if (yellow != null) { d.yellow = String(yellow); if (yellow) filled.push(yellow === 2 ? 'Two yellow cards' : 'Yellow card'); }
    if (p.red === true) { d.red = true; filled.push('Red card'); }
    if (p.motm === true) { d.motm = true; filled.push('Player of the Match'); }
    const stats = {};
    for (const def of PLAYER_STATS) {
      const n = statValue(def, p[def.id]);
      if (n != null) stats[def.id] = String(n);
    }
    const nStats = Object.keys(stats).length;
    if (nStats) { d.stats = { ...(d.stats || {}), ...stats }; filled.push(`Your numbers (${nStats})`); }
  } else if (p && p.found === false) {
    warnings.push('Your own numbers were not in these screenshots. Add the Player Performance screen, or type them in.');
  }

  if (r.team && typeof r.team === 'object' && side) {
    const team = {};
    for (const def of TEAM_STATS) {
      const pr = pairOf(r.team[def.id]);
      if (!pr) continue;
      const [a, b] = ours(pr).map((x) => statValue(def, x));
      if (a == null && b == null) continue;
      team[def.id] = [a == null ? '' : String(a), b == null ? '' : String(b)];
    }
    const nTeam = Object.keys(team).length;
    if (nTeam) { d.team = { ...(d.team || {}), ...team }; filled.push(`Match facts (${nTeam})`); }
  }
  if (Array.isArray(r.other)) {
    const seen = new Set();
    const extra = r.other.slice(0, 8).map((x) => ({ label: cleanName(x?.label), value: cleanName(x?.value, 24) }))
      .filter((x) => x.label && x.value && !seen.has(x.label.toLowerCase()) && seen.add(x.label.toLowerCase()));
    if (extra.length) { d.extra = extra; filled.push(`Other numbers (${extra.length})`); }
  }
  if (typeof r.unclear === 'string' && r.unclear.trim()) warnings.push(`Claude noted: ${cleanName(r.unclear, 240)}`);

  // What the screens never show, or did not show this time.
  const missing = ['The date of the match (the screens do not show it)'];
  if (!comp) missing.push('The competition');
  if (['cup', 'ucl', 'uel', 'uecl', 'intl-tournament', 'world-cup'].includes(d.comp)) missing.push('The stage, such as Round of 16');
  if ((d.goals || []).some((g) => !g.type || g.type === 'other')) missing.push('How each goal was scored (header, volley...)');
  if ((d.goals || []).some((g) => !g.min) || (d.assists || []).some((a) => !a.min)) missing.push('Any goal or assist minute the screens left out');
  if (p && p.found !== false && p.started !== true && p.started !== false) missing.push('Whether you started or came off the bench');
  if (side && !intl && !findClubByName(d.opponent || '')) missing.push('How strong the opponent is (they are not in the companion\'s list)');
  missing.push('Kick-off time and shareable moments, if you want them');
  return { draft: d, filled, missing, warnings };
}

// ---------- live interviews ----------

const KIND_TEXT = {
  superflash: 'a super-flash interview on the pitch straight after the final whistle, for television',
  flash: 'a flash interview in front of the sponsor board after the game, for television',
  mixed: 'the mixed zone after the game, where reporters from the written press stop players on their way to the team bus',
  radio: 'a late-night radio phone-in after the game',
  presser: 'the pre-match press conference, the day before the game, with reporters in the press room',
  feature: 'a long sit-down feature interview for television, the day after the game',
};
// How many questions each kind of interview has: a pitch-side chat is short, a feature is long.
export const LIVE_QUESTIONS = { superflash: 2, flash: 3, mixed: 3, radio: 3, presser: 4, feature: 5 };

const STATUS_TEXT = { interest: 'are reported to be interested in the player', bid: 'have made a bid for the player', rejected: 'had a bid for the player turned down', accepted: 'have had a bid for the player accepted' };
const STORY_FACT = {
  'hat-trick': () => 'The player scored a hat-trick.',
  'record-age': () => 'The player\'s age has come up because of Champions League hat-trick records.',
  'first-goal': () => 'It was the player\'s first goal of this career.',
  'first-ucl-goal': () => 'It was the player\'s first Champions League goal.',
  'big-game': (f, pre) => (pre ? 'The opponent is one of the strongest sides the team will face.' : 'The opponent was one of the strongest sides the team will face, and the player made a difference.'),
  'breakout': () => 'The player is a young talent whose profile is rising fast.',
  'elite-young': () => 'People are asking whether the player is one of the best young players around.',
  'overhyped': () => 'Some critics have questioned whether the player lives up to the hype.',
  'drought': (f) => `The player had gone ${f.matches} games without a goal.`,
  'slump': (f) => `The player's form has dipped: an average rating of ${Number(f.avg).toFixed(1)} over recent games.`,
  'hot-streak': (f) => `The player has a goal or an assist in each of the last ${f.matches} games.`,
  'new-club': (f) => `The player is new at ${f.club}${f.from ? `, having joined from ${f.from}` : ''}, with ${f.games} game${f.games === 1 ? '' : 's'} for the club so far.`,
  'transfer-saga': (f) => `${f.club} ${STATUS_TEXT[f.status] || STATUS_TEXT.interest} (logged in this career).`,
  'comeback': () => 'The player has just come back from injury.',
  'national-wave': () => 'People in the player\'s home country follow every game.',
  'derby': (f, pre) => `${pre ? 'The game is' : 'It was'} ${f.name}.`,
  'red-card': () => 'The player was sent off.',
};
const EVENT_FACT = {
  callup: (e) => `Called up to the ${e.team === 'u21' ? 'under-21s' : 'national team'}${e.competition ? ` for ${e.competition}` : ''}.`,
  award: (e) => `Won an award: ${e.name}.`,
  contract: (e) => `Signed a new ${e.years}-year contract.`,
  captain: () => 'Named club captain.',
  injury: (e) => `Was injured${e.detail ? ` (${e.detail})` : ''}, out for about ${e.weeks} week${e.weeks === 1 ? '' : 's'}.`,
  return: () => 'Came back from injury.',
};

const pronounText = (p) => (p === 'she' ? 'she/her' : p === 'they' ? 'they/them' : 'he/him');
const daysApart = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5);

// Everything the interviewer may know, as plain lines. ctx: { m, v (the match's phrase
// variables), stories, playerClub, history (the career's matches), events (its events) }.
export function interviewFacts(state, ctx, iv) {
  const { m, v, stories = [], history = [], events = [] } = ctx;
  const before = iv.kind === 'presser';
  const p = state.player;
  const nat = nationInfo(state);
  const playerClub = ctx.playerClub || clubAt(state, m.date);
  const ci = compInfo(m);
  const age = ageAt(state, m.date);
  const group = roleGroup(m.position || p.position);
  const lines = [];
  lines.push(`Player: ${p.name} (called ${mediaName(state)} in the press), ${age ? `aged ${age.years}, ` : ''}${positionLabel(m.position || p.position).toLowerCase()}, ${pronounText(p.pronoun)}, from ${nationThe(nat.name)}. Plays for ${playerClub.name}${ci.isIntl ? `; this game is for the ${nat.name} national team` : ''}.`);
  const where = m.home ? 'at home' : 'away';
  const compName = ci.isIntl ? COMPETITIONS.find((c) => c.id === m.comp)?.label : v.competition;
  const comp = `${compName || 'a game'}${m.stage ? `, ${m.stage}` : ''}`;
  if (before) {
    lines.push(`Next game: ${v.matchName} (${where}), ${comp}, on ${m.date}${m.kickoff ? ` at ${m.kickoff}` : ''}. It has not been played yet, so there is no result.`);
  } else {
    lines.push(`Game: ${v.fixture} (${where}), ${comp}, on ${m.date}, ${isEvening(m) ? 'an evening game' : 'an afternoon game'}.`);
    lines.push(`Result: the player's side ${v.resultPhrase}${m.ht ? `, after ${m.ht[0]}-${m.ht[1]} at half-time (player's side first)` : ''}.`);
    const mine = [];
    if (!m.played) mine.push('did not play');
    else {
      mine.push(m.started ? `started and played ${m.minutes} minutes` : `came off the bench and played ${m.minutes} minutes`);
      const kind = (g) => (g.type !== 'other' ? GOAL_TYPES.find((t) => t.id === g.type)?.label.toLowerCase() : '');
      if (m.goals.length) mine.push(`scored ${m.goals.length} (${m.goals.map((g) => [g.min != null ? `${minuteLabel(g)}'` : '', kind(g), g.assist ? `assisted by ${g.assist}` : ''].filter(Boolean).join(' ') || 'minute not logged').join('; ')})`);
      if (m.assists.length) mine.push(`${m.assists.length} assist${m.assists.length > 1 ? 's' : ''}${m.assists.some((a) => a.scorer) ? ` (for ${listJoin(m.assists.map((a) => a.scorer).filter(Boolean))})` : ''}`);
      if ((group === 'gk' || group === 'def') && isCleanSheet(m)) mine.push('kept a clean sheet');
      if (m.saves != null && group === 'gk') mine.push(`${m.saves} saves`);
      if (m.shots != null && group !== 'gk') mine.push(`${m.shots} shots`);
      if (m.rating != null) mine.push(`match rating ${m.rating.toFixed(1)} out of 10`);
      if (m.motm) mine.push('Player of the Match');
      if (m.yellow) mine.push(m.yellow === 2 ? 'two yellow cards' : 'a yellow card');
      if (m.red) mine.push('sent off');
      if (m.penMissed) mine.push(`missed ${m.penMissed === 1 ? 'a penalty' : `${m.penMissed} penalties`}`);
      const st = m.stats || {};
      const nums = PLAYER_STATS.filter((s) => st[s.id] != null).map((s) => `${plainLabel(s).toLowerCase()} ${st[s.id]}${s.kind === 'pct' ? '%' : s.kind === 'km' ? ' km' : ''}`);
      if (nums.length) mine.push(nums.join(', '));
    }
    lines.push(`The player's game: ${mine.join('; ')}.`);
    const t = m.team || {};
    const team = TEAM_STATS.filter((s) => t[s.id] && t[s.id][0] != null && t[s.id][1] != null).map((s) => `${plainLabel(s).toLowerCase()} ${t[s.id][0]}${s.kind === 'pct' ? '%' : ''} v ${t[s.id][1]}${s.kind === 'pct' ? '%' : ''}`);
    if (team.length) lines.push(`Match facts (player's side first): ${team.join(', ')}.`);
  }
  const storyLines = stories.map((s) => STORY_FACT[s.type]?.(s.facts || {}, before)).filter(Boolean).slice(0, 5);
  if (storyLines.length) lines.push(`Storylines: ${storyLines.join(' ')}`);
  const season = seasonOf(m.date);
  const prev = history.filter((x) => x.played && x.id !== m.id && x.date <= m.date);
  const inSeason = prev.filter((x) => seasonOf(x.date) === season);
  const games = before ? inSeason : [...inSeason, ...(m.played ? [m] : [])];
  if (games.length) lines.push(`Season so far${before ? '' : ', including this game'}: ${seasonNumbers(computeStats(games), group)}.`);
  const last = prev.slice(-5);
  if (before && last.length) lines.push(`Recent results, oldest first: ${last.map((x) => `${{ W: 'won', D: 'drew', L: 'lost' }[result(x)]} v ${x.opponent}${x.goals.length ? ` (the player scored ${x.goals.length})` : ''}`).join(', ')}.`);
  const recent = events.filter((e) => e.date <= m.date && daysApart(e.date, m.date) <= 30).map((e) => EVENT_FACT[e.type]?.(e)).filter(Boolean);
  if (recent.length) lines.push(`Recent news about the player, logged in this career: ${recent.join(' ')}`);
  return lines.join('\n');
}

const askerText = (iv) => {
  if (iv.kind === 'presser') return 'reporters in the press room, one question each';
  if (iv.kind === 'mixed') return `reporters from the written press${iv.outletName && iv.outletName !== 'Written press' ? `, starting with ${iv.outletName}` : ''}`;
  return iv.outletName ? `a reporter for ${iv.outletName}` : 'a reporter';
};

// The standing instructions, sent as the first turn of every call (the model keeps no memory
// between calls).
export function interviewRules(state, ctx, iv) {
  const n = LIVE_QUESTIONS[iv.kind] || 3;
  const before = iv.kind === 'presser';
  const afternoon = !before && !isEvening(ctx.m);
  return [
    'You write the questions for a SIMULATED football interview in a companion app for EA SPORTS FC 26. The user plays a fictional footballer in the game\'s Player Career mode and answers in their own words. The app labels the interview as a simulation.',
    `The setting: ${KIND_TEXT[iv.kind] || 'an interview after the game'}. The questions come from ${askerText(iv)}.`,
    '',
    'How to ask:',
    `- ${n} questions in all, one per reply. Reply with the question only: no greeting, no names, no quotation marks, no notes.`,
    '- Under 30 words each, in the voice of a working sports reporter: specific, natural, sometimes pointed, never fawning. Cover different ground: a moment in the game, the player\'s own performance, the team, what comes next.',
    '- After the first question, build on the player\'s last answer: pick up something they said, push back politely, or ask for the detail they left out. Never repeat a question.',
    before ? '- The game has not been played: ask about the preparation, the opponent, form and expectations, never about a result.' : '',
    afternoon ? '- It was an afternoon game: say "today", never "tonight".' : '',
    '',
    'What you may use:',
    '- Only the facts below and what the player says. Invent nothing else: no other results, injuries, transfers, statistics, quotes, records or events.',
    '- Do not mention real people (players, coaches, officials, journalists) unless they are named in the facts, and never talk about your own life or opinions.',
    '- Never present anything as your own information, a source, a rumour, an exclusive or something said in private, and never accuse anyone of anything.',
    '- If the player is rude, jokes or goes off topic, stay polite and bring it back to football.',
    '',
    'Facts from the player\'s career:',
    interviewFacts(state, ctx, iv),
  ].filter((x) => x !== '').join('\n');
}

// The turns for the next question: the rules, then the interview so far. Questions are the
// assistant's turns; each answer is a user turn that also asks for the next question.
export function interviewTurns(state, ctx, iv, turns) {
  const n = LIVE_QUESTIONS[iv.kind] || 3;
  const asked = turns.filter((t) => t.q);
  const out = [{ role: 'user', content: `${interviewRules(state, ctx, iv)}\n\nAsk your first question.` }];
  asked.forEach((t, i) => {
    out.push({ role: 'assistant', content: t.q });
    const next = i + 2 >= n ? 'Ask your last question.' : 'Ask your next question.';
    out.push({ role: 'user', content: `The player answers: ${t.a ? t.a : '(no answer)'}\n\n${next}` });
  });
  return out;
}

// Words a question must not contain: reporting rumours, sources, exclusives, private talk or
// accusations. A question with them is not shown; the interview's own planned question is used.
const OFF_LIMITS = /\b(sources?|exclusives?|exclusively|i(?:'ve| have)? heard|we(?:'ve| have)? heard|word is|reportedly|rumou?rs?|rumou?red|alleg(?:e|ed|edly|ation|ations)|off the record|privately|in private|leak(?:s|ed)?|insiders?|behind closed doors|whispers?|claims? that)\b/i;

// The question as it is shown: one question, plain text. null when it cannot be used.
export function cleanQuestion(text) {
  let t = String(text ?? '').replace(/\s+/g, ' ').trim();
  t = t.replace(/^\**\s*(?:q(?:uestion)?\s*\d*|reporter|interviewer)\s*[:.)-]\s*\**\s*/i, '');
  t = t.replace(/^["“”'‘’]+|["“”'‘’]+$/g, '').trim();
  if (!t) return null;
  if (t.length > 280) {
    const cut = t.slice(0, 280).lastIndexOf('?');
    if (cut < 20) return null;
    t = t.slice(0, cut + 1);
  }
  if (OFF_LIMITS.test(t)) return null;
  return t;
}

// When a question cannot be used: the interview's own planned questions, then plain ones.
const SPARE = {
  presser: ['How are you feeling ahead of the game?', 'What do you expect from the opponent?', 'How is the mood in the squad this week?', 'What would a good result mean for the team?', 'What has the coach asked of you this week?'],
  other: ['How would you sum up your own game?', 'What did the team do well?', 'What will you take from this game?', 'What is next for you and the team?', 'How are you feeling about your season so far?'],
};
export function spareQuestion(iv, index, asked = []) {
  const planned = (iv.questions || []).filter((q) => !q.gate).map((q) => q.text);
  const spare = iv.kind === 'presser' ? SPARE.presser : SPARE.other;
  const list = [...planned, ...spare.filter((s) => !planned.includes(s))].filter((q) => !asked.includes(q));
  return list.length ? list[index % list.length] : spare[index % spare.length];
}

const said = (x) => String(x ?? '').replace(/\s+/g, ' ').trim();
// The questions that got an answer, in order: what the wrap-up reads and what is saved.
const answered = (turns) => turns.filter((t) => t.q && said(t.a));

// The end of the interview: how each answer came across (one of the app's tones, which carry the
// effects on fame and reputation), and each answer as a paper would quote it.
export function wrapPrompt(turns) {
  const qa = answered(turns).map((t, i) => `${i + 1}. Q: ${t.q}\n   A: ${t.a}`).join('\n');
  return [
    'A footballer (a fictional player in a video game career) has just given this simulated interview. For each answer, return:',
    `- tone: exactly one of ${LIVE_TONES.join(', ')}. humble: gives the credit to others; team: puts the team first; confident: backs themself; honest: open about feelings or mistakes; deflect: short, gives little away; fiery: hits back, criticises or picks a fight.`,
    '- quote: the answer as a newspaper would print it. Fix spelling, capital letters and punctuation and write out text-speak, but keep the player\'s own words and meaning; for a long answer keep its most quotable one or two sentences, word for word. Never add words, claims, names or facts. Use "" only when the answer accuses a real, named person of wrongdoing, is abusive, or has nothing to do with football.',
    'Reply with only JSON: {"answers": [{"tone": "honest", "quote": "..."}]}, one entry per answer, in order.',
    '',
    qa,
  ].join('\n');
}

// What is saved for the interview: each question with the player's answer, its tone and quote.
// A wrap-up that failed or came back short leaves the tone empty (no effect) and quotes the
// answer as typed.
export function liveRecord(turns, wrap, at) {
  const list = Array.isArray(wrap?.answers) ? wrap.answers : [];
  return {
    at: String(at || '').slice(0, 30),
    turns: answered(turns).slice(0, 8).map((t, i) => {
      const w = list[i] && typeof list[i] === 'object' ? list[i] : {};
      const tone = LIVE_TONES.includes(w.tone) ? w.tone : null;
      const quote = typeof w.quote === 'string' ? said(w.quote).slice(0, 400) : null;
      return { q: said(t.q).slice(0, 300), a: said(t.a).slice(0, 600), tone, quote: quote ?? said(t.a).slice(0, 400) };
    }),
  };
}

// The tone in words, for the screen.
export const toneWord = (t) => TONES[t]?.label || '';
