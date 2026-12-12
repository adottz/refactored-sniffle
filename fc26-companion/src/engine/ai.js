// What the page asks Claude, and how its answers are taken in. Two jobs: reading the game's
// post-match screenshots into the match form, and live interviews answered in the player's own
// words. Pure functions, tested in node; the page sends the prompts (src/ui/ai.js).
//
// Claude only ever sees the career the owner logged. The interviewer is told the facts of the
// game and nothing else. It writes as named real people only on the UCL Today desk, a labelled
// simulated broadcast, in the roles they have on the show; the awkward questions come only from
// fictional outlets. Every question is checked before it is shown (cleanQuestion): no rumours,
// sources, exclusives or accusations.
import { findClubByName, fold, person, REG } from './registry.js';
import {
  COMPETITIONS, GOAL_TYPES, clubAt, positionLabel, mediaName, nationInfo, isOwnSide, compInfo, ageAt, seasonOf, roleGroup,
  computeStats, minuteLabel, result, isEvening, isCleanSheet, EURO_STAGES, CUP_STAGES, TOURNAMENT_STAGES, normalizeFixture,
} from './career.js';
import { CALENDAR_MAX, sameSide, sortFixtures, knownClub } from './calendar.js';
import { seasonNumbers, nationThe } from './phrases.js';
import { PLAYER_STATS, TEAM_STATS, statValue } from './stats.js';
import { LIVE_TONES, TONES, TOPICS, DESK_TAGS, PANEL_PICKS, LIVE_MAX_TURNS, END_HOW, WALK_RATED } from './interviews.js';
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

// ---------- reading fixtures from pictures ----------
// The game's calendar or fixture list, a club's fixture graphic, or a photo of the TV: Claude lists
// the games, and the owner checks them on the Log screen before any goes on the calendar.

// The two years of a season: "2027-28" -> [2027, 2028].
export function seasonYears(season) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(season || ''));
  return m ? [Number(m[1]), Number(m[1]) + 1] : null;
}

export function fixturesPrompt(state, season) {
  const club = clubAt(state, '9999-12-31');
  const nat = nationInfo(state);
  const years = seasonYears(season) || seasonYears(seasonOf(new Date().toISOString().slice(0, 10)));
  const clubNames = [...new Set([club.name, club.short])].filter(Boolean).map((n) => `"${n}"`).join(' or ');
  return [
    'These pictures show upcoming football games from EA SPORTS FC 26 Player Career mode: the game\'s calendar or fixture list, a schedule screen, or a club\'s fixture graphic. Some may be photos of a TV.',
    `The player's club is ${clubNames}. Games of the national team, ${nationThe(nat.name)}, count as well.`,
    `The season is ${years[0]}-${String(years[1] % 100).padStart(2, '0')}: a date from July to December is in ${years[0]}, and from January to June in ${years[1]}, unless the picture shows a year.`,
    '',
    'List every game shown that the player\'s club (or the national team) plays. Read only what the pictures show: never add a game, a date or an opponent that is not shown.',
    'For the opponent, use the name as shown. If only an abbreviation is shown, give it as shown. If only a crest is shown, name the club only if you recognise the crest with certainty; otherwise give null and set sure to false.',
    'For home or away: a game listed as "v" or "vs", or with the player\'s club first or on the left, is at home; "@" or the player\'s club second is away. Use null if you cannot tell.',
    '',
    'Reply with only one JSON object with these fields:',
    '- fixtures: one entry per game, as {"date": "YYYY-MM-DD", "opponent": "name or null", "home": true, false or null, "competition": "the competition as shown, or null", "stage": "a round or stage as shown, such as League phase or Round of 16, or null", "kickoff": "HH:MM, 24-hour, or null", "sure": true if you read every part of this game clearly}.',
    '- fc: true if the pictures show football fixtures, false if not.',
    '- unclear: one short sentence about anything you could not read, or null.',
    '',
    'Example of the shape only (made-up values):',
    JSON.stringify({
      fc: true,
      fixtures: [
        { date: `${years[0]}-10-20`, opponent: 'Opponent FC', home: true, competition: 'League name', stage: null, kickoff: '21:00', sure: true },
        { date: `${years[0]}-10-24`, opponent: null, home: false, competition: null, stage: null, kickoff: null, sure: false },
      ],
      unclear: null,
    }),
  ].join('\n');
}

const STAGE_RULES = [
  [/league phase|league stage|matchday|\bmd ?\d|group/i, ['League phase', 'Group stage']],
  [/play-?off/i, ['Knockout play-offs']],
  [/round of 32|last 32/i, ['Round of 32']],
  [/round of 16|last 16|\br16\b|eighth/i, ['Round of 16']],
  [/quarter/i, ['Quarter-finals']],
  [/semi/i, ['Semi-finals']],
  [/\bfinal\b/i, ['Final']],
  [/round|qualif|early/i, ['Early round']],
];
export function stagesForComp(comp) {
  if (['ucl', 'uel', 'uecl'].includes(comp)) return EURO_STAGES;
  if (comp === 'cup') return CUP_STAGES;
  if (['intl-tournament', 'world-cup'].includes(comp)) return TOURNAMENT_STAGES;
  return [];
}
// A stage as shown ("Quarter-final", "MD3"), as one of the form's stages for that competition.
export function mapStage(text, comp) {
  const list = stagesForComp(comp);
  if (!list.length || !text || typeof text !== 'string') return '';
  for (const [re, names] of STAGE_RULES) {
    if (!re.test(text)) continue;
    const hit = names.find((n) => list.includes(n));
    if (hit) return hit;
  }
  return '';
}

const realDate = (y, mo, d) => {
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d;
};
// "2027-10-20", or a month and a day ("10-20") placed in the season: the form's date, or ''.
export function fixtureDate(x, season) {
  const s = String(x ?? '').trim();
  let y;
  let mo;
  let d;
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  if (m) [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  else if ((m = /^-{0,2}(\d{1,2})-(\d{1,2})$/.exec(s))) {
    const yrs = seasonYears(season);
    if (!yrs) return '';
    [mo, d] = [Number(m[1]), Number(m[2])];
    y = mo >= 7 ? yrs[0] : yrs[1];
  } else return '';
  if (!realDate(y, mo, d)) return '';
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

const kickoffOf = (x) => {
  const m = /^(\d{1,2})[:.h](\d{2})$/.exec(String(x ?? '').trim());
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return '';
  return `${m[1].padStart(2, '0')}:${m[2]}`;
};

// Claude's reading as games to check before they go on the calendar. Each keeps what needs a look
// (`check`): a crest that could not be named, a venue or a competition that was not shown, a date
// outside the season. A game without an opponent stays unticked until the owner names it.
export function readFixtures(reading, state, season) {
  const r = reading && typeof reading === 'object' && !Array.isArray(reading) ? reading : {};
  const warnings = [];
  const list = Array.isArray(r.fixtures) ? r.fixtures.slice(0, CALENDAR_MAX) : [];
  const yrs = seasonYears(season);
  const out = [];
  let own = 0;
  let undated = 0;
  let outside = 0;
  for (const raw of list) {
    const x = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const date = fixtureDate(x.date, season);
    if (!date) { undated += 1; continue; }
    let name = cleanName(x.opponent).replace(/^(vs?\.?|@|at)\s+/i, '').replace(/\s*\((h|a|home|away)\)$/i, '').trim();
    let home = x.home === true || x.home === false ? x.home : null;
    if (home == null && /^@/.test(cleanName(x.opponent))) home = false;
    if (/^(null|unknown|tbc|tbd|\?+)$/i.test(name)) name = '';
    let comp = mapCompetition(x.competition);
    const nationKnown = name && [...REG.nations.values()].find((n) => fold(n.name) === fold(name));
    if (!comp && nationKnown) comp = 'intl-comp';
    const check = [];
    if (!comp) { comp = 'league'; check.push('competition'); }
    if (name && isOwnSide(state, { comp, opponent: name, date })) { own += 1; continue; }
    const known = name && !nationKnown ? knownClub(name) : null;
    if (known) name = known.short;
    else if (nationKnown) name = nationKnown.name;
    const list2 = stagesForComp(comp);
    let stage = mapStage(x.stage, comp);
    if (list2.length && !stage) { stage = list2[0]; check.push('stage'); }
    if (!name) check.push('opponent');
    else if (x.sure === false) check.push('opponent');
    if (home == null) check.push('venue');
    if (yrs && seasonOf(date) !== season) { outside += 1; check.push('date'); }
    const f = normalizeFixture({ id: `read-${out.length}`, date, comp, stage, opponent: name || '?', home: home !== false, kickoff: kickoffOf(x.kickoff), from: 'picture' });
    if (!f) continue;
    if (!name) f.opponent = '';
    if (name && out.some((o) => o.opponent && sameSide(o.opponent, name) && o.date === date)) continue;
    out.push({ ...f, check: [...new Set(check)], keep: !!name });
  }
  if (r.fc === false && !out.length) warnings.push('Claude did not find a fixture list in these pictures.');
  if (own) warnings.push(`${own === 1 ? 'One game was' : `${own} games were`} listed against your own club and left out.`);
  if (undated) warnings.push(`${undated === 1 ? 'One game had' : `${undated} games had`} no date Claude could read, so ${undated === 1 ? 'it was' : 'they were'} left out. Add ${undated === 1 ? 'it' : 'them'} by hand.`);
  if (outside) warnings.push(`${outside === 1 ? 'One date is' : `${outside} dates are`} outside the ${season} season: check ${outside === 1 ? 'it' : 'them'}.`);
  if (typeof r.unclear === 'string' && r.unclear.trim()) warnings.push(`Claude noted: ${cleanName(r.unclear, 240)}`);
  return { fixtures: sortFixtures(out).map((f, i) => ({ ...f, id: `read-${i}` })), warnings };
}

// ---------- live interviews ----------

const KIND_TEXT = {
  superflash: 'a super-flash interview on the pitch straight after the final whistle, for television',
  flash: 'a flash interview in front of the sponsor board after the game, for television',
  mixed: 'the mixed zone after the game, where reporters from the written press stop players on their way to the team bus',
  radio: 'a late-night radio phone-in after the game',
  presser: 'the pre-match press conference, the day before the game, with reporters in the press room',
  feature: 'a long sit-down feature interview for television, the day after the game',
  panel: 'the UCL Today studio desk on CBS Sports after the game, where the player has joined the panel live on camera',
};
// How long each kind of interview runs: at least `min` answers before it may end, usually about
// `usual`, never more than `max`. Within that, the interviewer decides when it has run its course
// and follows up on anything worth chasing.
export const LIVE_PLAN = {
  superflash: { min: 2, usual: 3, max: 6 },
  flash: { min: 3, usual: 4, max: 8 },
  mixed: { min: 3, usual: 5, max: 10 },
  radio: { min: 3, usual: 5, max: 10 },
  presser: { min: 4, usual: 6, max: 12 },
  feature: { min: 5, usual: 8, max: 14 },
  panel: { min: 4, usual: 6, max: 10 },
};
export const planFor = (iv) => LIVE_PLAN[iv?.kind] || LIVE_PLAN.flash;

// The reporters who may ask the awkward questions: from fictional outlets only, never a real
// outlet or a real reporter (real ones ask professional questions).
export const FICTIONAL_PRESS = {
  TABLOID: { name: 'The Late Whistle', what: 'a fictional tabloid' },
  FUN: { name: 'Big Game Pod', what: 'a fictional fan podcast' },
};

// Who can ask in this interview, by tag: the mixed zone and the press room have several reporters,
// the UCL Today desk its panel. An interview with one interviewer has no tags.
export function liveAskers(iv) {
  if (iv.kind === 'panel') return (iv.panel || []).map((id) => Object.keys(DESK_TAGS).find((t) => DESK_TAGS[t] === id)).filter(Boolean);
  if (iv.kind === 'mixed' || iv.kind === 'presser') return ['PRESS', 'TABLOID', 'FUN'];
  return [];
}

// Who asked, in words for the screen.
export function askerName(iv, by) {
  if (iv.kind === 'panel') return person(DESK_TAGS[by] || DESK_TAGS.KATE)?.name || 'The desk';
  if (FICTIONAL_PRESS[by]) return FICTIONAL_PRESS[by].name;
  if (iv.interviewer) return person(iv.interviewer)?.name || 'Reporter';
  return 'Reporter';
}
export const askerIsFictional = (iv, by) => iv.kind !== 'panel' && !!FICTIONAL_PRESS[by];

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
  // What the player said or did at recent games that people are still talking about (engine/fallout.js).
  const talk = (ctx.fallout || []).slice(0, 3);
  if (talk.length) lines.push(`Still being talked about, from this career: ${talk.join(' ')}`);
  return lines.join('\n');
}

const askerText = (iv) => {
  if (iv.kind === 'presser') return 'reporters in the press room, one question at a time';
  if (iv.kind === 'mixed') return `reporters from the written press${iv.outletName && iv.outletName !== 'Written press' ? `, starting with ${iv.outletName}` : ''}`;
  return iv.outletName ? `a reporter for ${iv.outletName}` : 'a reporter';
};

// What every briefing says about facts, real people and the lines never crossed.
const SAFE = [
  'What you may use:',
  '- Only the facts below and what the player says. Invent nothing else: no other results, injuries, transfers, statistics, quotes, records or events.',
  '- Never present anything as your own information, a source, a rumour, an exclusive or something said in private, and never accuse anyone of anything.',
  '- Pointed questions are about the player\'s own game, words and attitude. Never insult the player, and never ask about their private life, family, looks or relationships.',
];

// The standing instructions, sent as the first turn of every call (the model keeps no memory
// between calls). The UCL Today desk has its own (panelRules).
export function interviewRules(state, ctx, iv) {
  if (iv.kind === 'panel') return panelRules(state, ctx, iv);
  const p = planFor(iv);
  const before = iv.kind === 'presser';
  const afternoon = !before && !isEvening(ctx.m);
  const many = liveAskers(iv).length > 0;
  return [
    'You write the questions for a SIMULATED football interview in a companion app for EA SPORTS FC 26. The user plays a fictional footballer in the game\'s Player Career mode and answers in their own words. The app labels the interview as a simulation.',
    `The setting: ${KIND_TEXT[iv.kind] || 'an interview after the game'}. The questions come from ${askerText(iv)}.`,
    '',
    'How to ask:',
    many
      ? '- One question per reply, starting with the tag of the reporter asking it, then the question only: no greeting, no names, no quotation marks, no notes. Like: [PRESS] What changed at half-time?'
      : '- One question per reply. Reply with the question only: no greeting, no names, no quotation marks, no notes.',
    many ? `- The tags: [PRESS] for the ${before ? 'reporters in the room' : 'reporters from the written press'}; [TABLOID] for the reporter from ${FICTIONAL_PRESS.TABLOID.name}, ${FICTIONAL_PRESS.TABLOID.what}; [FUN] for the host of ${FICTIONAL_PRESS.FUN.name}, ${FICTIONAL_PRESS.FUN.what}. Most questions are [PRESS], and [PRESS] asks first. [TABLOID] may ask one or two: cheeky, loaded or provocative, the kind of question that gets a reaction. [FUN] may ask one: light or off the wall (a favourite, a silly what-if, what the player will eat tonight).` : '',
    `- Usually about ${p.usual} questions, never fewer than ${p.min} or more than ${p.max}. Once the interview has run its course (after at least ${p.min} answers), reply END: and a short sign-off instead of a question, like: END: Thanks for your time.`,
    '- Under 30 words each, in the voice of a working sports reporter: specific, natural, sometimes pointed, never fawning. Cover different ground: a moment in the game, the player\'s own performance, the team, what comes next.',
    '- Follow up the way real reporters do. When the player says something bold, surprising, funny, controversial or vague, chase it: ask what they meant, whether they stand by it, or push back. Otherwise build on their last answer or move on. Never repeat a question.',
    '- If the player is rude, wild or goes off topic, stay professional yourself: react to what they said as a reporter would, or bring it back to football.',
    '- If an answer is abusive, or attacks the referee, a teammate, the coach or the club, the club\'s press officer (never named) may stop the interview: reply OFFICER: and the press officer\'s words, like: OFFICER: That is enough for today, thank you.',
    before ? '- The game has not been played: ask about the preparation, the opponent, form and expectations, never about a result.' : '',
    afternoon ? '- It was an afternoon game: say "today", never "tonight".' : '',
    '',
    ...SAFE,
    '- Do not mention real people (players, coaches, officials, journalists) unless they are named in the facts, and never talk about your own life or opinions.',
    '',
    'Facts from the player\'s career:',
    interviewFacts(state, ctx, iv),
  ].filter((x) => x !== '').join('\n');
}

// What each panellist does on the desk: the role they play on the real show (registry, onAir),
// never their words.
const DESK_ROLE = {
  KATE: 'the host: welcomes the guest, keeps it moving, mixes humour with professionalism, and says goodbye',
  THIERRY: 'asks about the detail: technique, movement and decisions',
  JAMIE: 'direct and challenging but fair: pushes the player on what could be better',
  MICAH: 'the joker of the desk, quick to laugh: asks the fun questions, and at some point asks who the player\'s favourite on the desk is',
  PETER: 'the goalkeeper\'s view: mentality and big nights',
};

// The UCL Today desk talking to the player. The real presenters appear only inside this labelled
// simulated broadcast, in the roles they have on the show; they keep it light, never cross the
// lines above, and never say anything about real people.
export function panelRules(state, ctx, iv) {
  const p = planFor(iv);
  const tags = liveAskers(iv);
  return [
    'You run a SIMULATED segment of UCL Today, the CBS Sports Champions League studio show, in a companion app for EA SPORTS FC 26. The user plays a fictional footballer in the game\'s Player Career mode. The player has just joined the desk live after the game and answers in their own words. The app labels the segment as a simulation: nothing in it was said on air.',
    '',
    'The desk tonight, by tag:',
    ...tags.map((t) => `- [${t}] ${person(DESK_TAGS[t])?.name}: ${DESK_ROLE[t]}.`),
    '',
    'How to run it:',
    `- One question per reply, starting with the tag of the panellist asking it, like: [${tags[0]}] Welcome to the desk. How are you feeling?`,
    '- A question may open with a short reaction from the same panellist to the last answer (a laugh, a "love that"), one sentence at most. The panellists may tease each other lightly; they are warm with the player.',
    `- ${tags[0] === 'KATE' ? 'Kate asks the first question, and everyone' : 'Everyone'} on the desk asks at least one.`,
    `- Usually about ${p.usual} questions, never fewer than ${p.min} or more than ${p.max}. Once the chat has run its course (after at least ${p.min} answers), reply END: and the host's short goodbye, like: END: [${tags[0]}] Thank you for joining us.`,
    '- Under 30 words a question. Light-hearted and warm, as the real desk is with its guests, with real football in it. Follow up when the player says something funny, bold or surprising.',
    '- Never quote or imitate anything these presenters have really said, no catchphrases, and nothing about their private lives or their real opinions of real players, coaches or clubs.',
    '',
    ...SAFE,
    '- Do not mention any other real people unless they are named in the facts.',
    '',
    'Facts from the player\'s career:',
    interviewFacts(state, ctx, iv),
  ].join('\n');
}

// The turns for the next question: the rules, then the interview so far. Questions are the
// assistant's turns (with the asker's tag, as asked); each answer is a user turn that also says
// what to do next.
export function interviewTurns(state, ctx, iv, turns) {
  const p = planFor(iv);
  const asked = turns.filter((t) => t.q);
  const out = [{ role: 'user', content: `${interviewRules(state, ctx, iv)}\n\nAsk your first question.` }];
  asked.forEach((t, i) => {
    out.push({ role: 'assistant', content: t.by ? `[${t.by}] ${t.q}` : t.q });
    const n = i + 1;
    const next = n + 1 >= p.max ? 'Ask your last question.'
      : n >= p.min ? 'Ask your next question, or reply END: if the interview has run its course.'
        : 'Ask your next question.';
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

// A sign-off or the press officer's words: one short plain line, or '' when it cannot be used.
function cleanLine(text) {
  let t = String(text ?? '').replace(/\s+/g, ' ').trim().replace(/^["“”'‘’]+|["“”'‘’]+$/g, '').trim();
  if (t.length > 200) t = t.slice(0, 200).replace(/\s+\S*$/, '').trim();
  return !t || OFF_LIMITS.test(t) ? '' : t;
}

// The asker's tag at the start of a reply, if it is one of this interview's.
function takeTag(text, iv) {
  const askers = liveAskers(iv);
  const m = /^\s*\**\s*\[([A-Za-z]{3,8})\]\s*\**\s*[:-]?\s*/.exec(text);
  const tag = m ? m[1].toUpperCase() : null;
  if (!askers.length) return { by: null, body: m ? text.slice(m[0].length) : text };
  return { by: tag && askers.includes(tag) ? tag : askers[0], body: m ? text.slice(m[0].length) : text };
}

export const OFFICER_LINE = 'That is enough for today. Thank you, everyone.';

// Claude's reply, read: the next question (with who asked it), the end of the interview with a
// sign-off, the press officer stepping in, or nothing usable (the caller then uses a planned
// question). The interview may only end once it has its minimum of answers; the press officer
// only steps in after an answer, and never on the UCL Today desk.
export function parseLiveReply(text, iv, answeredCount) {
  const raw = String(text ?? '').trim();
  const stop = /^\**\s*(END|OFFICER)\s*\**\s*[:.-]\s*/i.exec(raw);
  if (stop) {
    const kind = stop[1].toUpperCase();
    const { by, body } = takeTag(raw.slice(stop[0].length), iv);
    const line = cleanLine(body);
    if (kind === 'OFFICER') {
      if (iv.kind === 'panel' || answeredCount < 1) return { type: 'invalid' };
      return { type: 'officer', line: line || OFFICER_LINE };
    }
    if (answeredCount < planFor(iv).min) return { type: 'invalid' };
    return { type: 'end', line, ...(by ? { by } : {}) };
  }
  const { by, body } = takeTag(raw, iv);
  const q = cleanQuestion(body);
  if (!q) return { type: 'invalid' };
  return { type: 'question', q, ...(by ? { by } : {}) };
}

// When a question cannot be used: the interview's own planned questions, then plain ones.
const SPARE = {
  presser: ['How are you feeling ahead of the game?', 'What do you expect from the opponent?', 'How is the mood in the squad this week?', 'What would a good result mean for the team?', 'What has the coach asked of you this week?'],
  other: ['How would you sum up your own game?', 'What did the team do well?', 'What will you take from this game?', 'What is next for you and the team?', 'How are you feeling about your season so far?'],
  panel: [['KATE', 'What will you remember most about tonight?'], ['THIERRY', 'What did you see in their defence that you could exploit?'], ['MICAH', 'How are you going to celebrate tonight?'], ['JAMIE', 'What do you need to improve before the next game?']],
};
// The next spare question and who asks it.
export function spareAsk(iv, index, asked = []) {
  const askers = liveAskers(iv);
  const planned = (iv.questions || []).filter((q) => !q.gate && !q.options?.every((o) => o.tone === 'pick')).map((q) => [q.by || null, q.text]);
  const plain = iv.kind === 'panel' ? SPARE.panel.filter(([t]) => askers.includes(t)) : (iv.kind === 'presser' ? SPARE.presser : SPARE.other).map((t) => [null, t]);
  const all = [...planned, ...plain.filter(([, t]) => !planned.some(([, x]) => x === t))];
  const left = all.filter(([, t]) => !asked.includes(t));
  const [by, q] = left.length ? left[index % left.length] : plain.length ? plain[index % plain.length] : [null, SPARE.other[index % SPARE.other.length]];
  const tag = askers.length ? (by && askers.includes(by) ? by : askers[0]) : null;
  return tag ? { q, by: tag } : { q };
}
export const spareQuestion = (iv, index, asked = []) => spareAsk(iv, index, asked).q;

const said = (x) => String(x ?? '').replace(/\s+/g, ' ').trim();
// The questions that got an answer, in order: what the wrap-up reads and what is saved.
const answered = (turns) => turns.filter((t) => t.q && said(t.a));

// How a walked-out-on question is rated when there is no write-up to rate it.
export const walkRatedByTag = (by) => (by === 'TABLOID' ? 'provocative' : by === 'FUN' ? 'silly' : 'fair');

// The end of the interview: how each answer came across (one of the app's tones, which carry the
// effects on fame and reputation), each answer as a paper would quote it, how much noise it would
// make and what it was about (the fallout, engine/fallout.js), a walk-out and, on the UCL Today
// desk, who the player named as their favourite.
export function wrapPrompt(turns, end = null, iv = null) {
  const qa = answered(turns).map((t, i) => `${i + 1}. Q${t.by ? ` (${t.by})` : ''}: ${t.q}\n   A: ${t.a}`).join('\n');
  const walk = end?.how === 'walkout' && end.q;
  const panel = iv?.kind === 'panel';
  const picks = panel ? [...liveAskers(iv), 'ALL'] : [];
  const shape = ['"answers": [{"tone": "honest", "quote": "...", "heat": 0, "topics": ["game"], "funny": false}]'];
  if (walk) shape.push('"walkout": "fair"');
  if (panel) shape.push('"pick": null');
  return [
    'A footballer (a fictional player in a video game career) has just given this simulated interview. For each answer, return:',
    `- tone: exactly one of ${LIVE_TONES.join(', ')}. humble: gives the credit to others; team: puts the team first; confident: backs themself; honest: open about feelings or mistakes; deflect: short, gives little away; fiery: hits back, criticises or picks a fight.`,
    '- quote: the answer as a newspaper would print it. Fix spelling, capital letters and punctuation and write out text-speak, but keep the player\'s own words and meaning; for a long answer keep its most quotable one or two sentences, word for word. Never add words, claims, names or facts. Use "" only when the answer accuses a real, named person of wrongdoing, or is abusive or offensive.',
    '- heat: how much noise the answer would make. 0: nothing unusual. 1: lively (a bold claim, a cheeky joke, mild criticism). 2: controversial (criticises the coach, teammates, the club, the referee or the fans, angles for a transfer, mocks an opponent: the back pages would lead on it). 3: explosive (abusive or insulting, a personal attack, or something a club or league could punish).',
    `- topics: one to three of ${TOPICS.join(', ')}: what the answer is about.`,
    '- funny: true when the answer is a joke people would enjoy, otherwise false.',
    walk ? `The player then walked out instead of answering this question${end.by ? ` (${end.by})` : ''}: "${said(end.q)}". Rate it as "walkout": "fair" (a normal question), "provocative" (loaded, cheeky or pointed) or "silly" (off the wall).` : '',
    panel ? `This was a chat with the UCL Today desk. Return "pick": who the player named as their favourite on the desk, one of ${picks.join(', ')}, or null if they did not pick.` : '',
    `Reply with only JSON: {${shape.join(', ')}}, one entry per answer, in order.`,
    '',
    qa || '(The player walked out before answering anything.)',
  ].filter((x) => x !== '').join('\n');
}

// What is saved for the interview: each question with who asked it, the player's answer, its tone,
// quote, heat and topics, and how the interview ended. A wrap-up that failed or came back short
// leaves the tone and heat empty (no effect) and quotes the answer as typed.
export function liveRecord(turns, wrap, at, end = null, iv = null) {
  const list = Array.isArray(wrap?.answers) ? wrap.answers : [];
  const rec = {
    at: String(at || '').slice(0, 30),
    turns: answered(turns).slice(0, LIVE_MAX_TURNS).map((t, i) => {
      const w = list[i] && typeof list[i] === 'object' ? list[i] : {};
      const tone = LIVE_TONES.includes(w.tone) ? w.tone : null;
      const quote = typeof w.quote === 'string' ? said(w.quote).slice(0, 400) : null;
      const out = { q: said(t.q).slice(0, 300), a: said(t.a).slice(0, 600), tone, quote: quote ?? said(t.a).slice(0, 400) };
      if (t.by) out.by = t.by;
      if (Number.isInteger(w.heat) && w.heat >= 0 && w.heat <= 3) out.heat = w.heat;
      const topics = Array.isArray(w.topics) ? [...new Set(w.topics.filter((x) => TOPICS.includes(x)))].slice(0, 3) : [];
      if (topics.length) out.topics = topics;
      if (w.funny === true) out.funny = true;
      return out;
    }),
  };
  if (end && END_HOW.includes(end.how)) {
    const e = { how: end.how };
    if (end.line) e.line = said(end.line).slice(0, 200);
    if (end.by) e.by = end.by;
    if (end.how === 'walkout') {
      if (end.q) e.q = said(end.q).slice(0, 300);
      e.rated = WALK_RATED.includes(wrap?.walkout) ? wrap.walkout : walkRatedByTag(end.by);
    }
    rec.end = e;
  }
  if (iv?.kind === 'panel' && PANEL_PICKS.includes(wrap?.pick) && liveAskers(iv).concat('ALL').includes(wrap.pick)) rec.pick = wrap.pick;
  return rec;
}

// The tone in words, for the screen.
export const toneWord = (t) => TONES[t]?.label || '';

// ---------- replies on social media ----------
// The player answers a post or a comment in their own words. Claude reads how the reply comes
// across (tone, heat, topic) and how a paper could print it, and writes how ordinary fans answer
// it. Its fan lines go through cleanFanLine (engine/threads.js) before they are kept; anything that
// breaks the rules is dropped and a line from the app's own bank is used instead.
const ACCOUNT_KIND_TEXT = {
  fan: 'a fictional fan account', rival: 'a fictional rival fans\' account', nationfans: 'a fictional account following the player\'s country',
  supporters: 'a fictional supporters\' group', meme: 'a fictional meme account', itk: 'a fictional transfer-rumour account',
  creator: 'a fictional football creator', edits: 'a fictional edits account', aggregator: 'a fictional football news account', stats: 'a fictional stats account',
};
const whoPosted = (p) => {
  const a = p.account || {};
  if (a.official) return `${a.name}'s official account (a simulated post)`;
  if (a.kind === 'community') return `a thread on ${a.name} (simulated; usernames are invented)`;
  return `${a.name || 'an account'}, ${ACCOUNT_KIND_TEXT[a.kind] || 'a fictional account'}`;
};
const PLATFORM_TEXT = { x: 'X', instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', reddit: 'Reddit' };
export const REPLY_TONE_LIST = ['kind', 'calm', 'banter', 'confident', 'defensive', 'rude', 'abusive'];

// ctx: { b (the game or news the post belongs to), p (the post), comment ({ user, text } or null),
// text (the reply), answers (whether the one replied to can answer back), fallout (lines still
// being talked about) }.
export function replyPrompt(state, ctx) {
  const { b, p, comment, text } = ctx;
  const pl = state.player;
  const surname = mediaName(state);
  const club = b?.playerClub || b?.club || state.club;
  const lines = [
    'This is a football career game (EA Sports FC 26). The player is the user\'s own created footballer, and everyone else in these replies is a fictional fan with an invented username.',
    `Player: ${pl.name} (called ${surname}), ${pronounText(pl.pronoun)}, plays for ${club?.name || 'their club'}.`,
  ];
  const m = b?.match;
  if (m) {
    const v = b.vars || {};
    lines.push(`The game: ${v.fixture || `${club?.short} v ${m.opponent}`}, ${m.date}. ${v.resultPhrase ? `The player's side ${v.resultPhrase}.` : ''}${v.perfLine ? ` The player: ${v.perfLine}.` : ''}`.trim());
  } else if (b?.event) {
    const e = EVENT_FACT[b.event.type]?.(b.event);
    if (e) lines.push(`The news: ${e}`);
  }
  lines.push(`Platform: ${PLATFORM_TEXT[p.platform] || 'X'}.`);
  lines.push(`The post, by ${whoPosted(p)}: "${said(p.title || p.text || '').slice(0, 280)}"`);
  if (comment) lines.push(`The comment the player answered, by ${comment.user} (an ordinary fan): "${said(comment.text).slice(0, 240)}"`);
  const talk = (ctx.fallout || []).slice(0, 2);
  if (talk.length) lines.push(`Still being talked about: ${talk.join(' ')}`);
  lines.push(`The player's reply: "${said(text).slice(0, 300)}"`);
  const who = comment ? comment.user : ctx.answers ? p.account?.name : null;
  lines.push(
    '',
    'Return only JSON:',
    '{"tone": "calm", "heat": 0, "topic": "other", "funny": false, "apology": false, "quote": "...", "back": "...", "fans": ["...", "..."]}',
    `- tone: exactly one of ${REPLY_TONE_LIST.join(', ')}. kind: warm or grateful; calm: plain; banter: a joke or a cheeky dig; confident: backs themself; defensive: argues with the fan; rude: insults or belittles; abusive: abuse, threats or slurs.`,
    '- heat: how much noise the reply would make. 0: nothing unusual. 1: lively (banter, a bold claim, a cheeky joke). 2: controversial (arguing with fans, criticising the coach, teammates, the club, the referee or the fans, hinting at a move). 3: explosive (insults, abuse, threats, or accusing anyone of cheating or corruption).',
    `- topic: what the reply is about, one of ${TOPICS.join(', ')}.`,
    '- funny: true if most people would laugh. apology: true if the player says sorry.',
    '- quote: the reply as a newspaper would print it (star out swear words). Use "" if it insults or accuses a real, named person, or is abusive or offensive.',
    who ? `- back: one reply from ${who}, answering the player the way an ordinary fan would: delighted, embarrassed, cheeky or doubling down.` : '- back: "" (this account does not answer).',
    '- fans: two to four short replies from other ordinary fans reacting to what the player said, split the way a real reply section splits.',
    `Rules for back and fans: ordinary fans writing on ${PLATFORM_TEXT[p.platform] || 'X'}. Mention nobody by name except ${surname}: never name or quote other real people (players, coaches, referees, journalists, pundits or presenters). No rumours, no sources, no transfer claims, no exclusives, no private conversations, no accusations. Do not repeat the player's words if they insult or accuse anyone. No @handles, links or hashtags. No slurs or threats. Under 120 characters each. A few emoji are fine.`,
  );
  return lines.join('\n');
}

// What is kept from Claude's reading. Fields it got wrong fall back to `quick` (the device's own
// reading, engine/threads.js readReply); fan lines that break the rules are dropped.
// The printed quote is Claude's only when it is no longer than what was typed (give or take the
// stars), and never when the device found an accusation or a threat in it.
export function replyResult(out, quick, clean, text = '') {
  const o = out && typeof out === 'object' ? out : {};
  const tone = REPLY_TONE_LIST.includes(o.tone) ? o.tone : quick.tone;
  const heat = Number.isInteger(o.heat) && o.heat >= 0 && o.heat <= 3 ? o.heat : quick.heat;
  const topic = TOPICS.includes(o.topic) ? o.topic : quick.topic;
  let quote = quick.quote;
  if (typeof o.quote === 'string') {
    const q = said(o.quote).slice(0, 280);
    quote = !q ? '' : q.length <= said(text).length + 20 ? q : quick.quote;
  }
  if (quick.unsafe) quote = '';
  const res = { tone, heat, topic, funny: o.funny === true, apology: o.apology === true, quote };
  const back = typeof o.back === 'string' ? clean(o.back) : '';
  if (back) res.back = back;
  const fans = (Array.isArray(o.fans) ? o.fans : []).map((x) => clean(x)).filter(Boolean).slice(0, 4);
  if (fans.length) res.fans = fans;
  return res;
}
