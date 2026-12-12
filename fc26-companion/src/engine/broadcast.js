// Simulated broadcasts built from the career: UCL Today (pre-match, half-time, post-match),
// The Golazo Show cut-ins, TNT Sports / Prime Video for English clubs, Match of the Day,
// Monday Night Football, ESPN FC, El Chiringuito. Every episode is labelled as a fictional
// in-career broadcast. Panellists keep their public roles; they argue, predict, and get
// reminded later of what they said.
import { BANK, PERSONAL } from './voices.js';
import { SIM, FACT, SIM_BROADCAST_NOTE, ILLUSTRATIVE_NOTE } from './labels.js';
import { REG, person, program, canAppear, firstName, findClubByName } from './registry.js';
import { result, compInfo, roleGroup, isTopOpponent, opponentTier, isCleanSheet, isPointsGame, baseMinute, wentToExtraTime, isEvening } from './career.js';
import { fill, pickWhere, weekday, addDays, sentenceCase, listJoin, daysBetween, dayWords, todayWords } from './util.js';
import { stageOf } from './fame.js';
import { addClaim, unrevisited, markRevisited } from './memory.js';
import { minuteText, typePhrase } from './phrases.js';
import { graphicRows } from './stats.js';
import { DESK_TAGS } from './interviews.js';

// A line with nothing to say is dropped (seg filters it out).
const say = (who, text, extra = {}) => (text ? { who, text: sentenceCase(text), ...extra } : null);
const seg = (title, kind, lines, extra = {}) => ({ title, kind, lines: lines.filter(Boolean), ...extra });

function episode(base) {
  const prog = program(base.program);
  return {
    labels: [SIM],
    note: SIM_BROADCAST_NOTE,
    network: prog ? prog.network : null,
    programName: prog ? prog.name : base.program,
    sources: prog ? prog.sources : [],
    ...base,
    segments: base.segments.filter((s) => s && s.lines.length),
  };
}

// ---------- what a line may assume ----------
// A bank entry is a line or { t, when }: `when` reads these facts, so nobody praises a
// goalkeeper's finishing or calls a league game a Champions League night. Before kick-off
// (ctx.pre) only what is known before a game counts; at half-time (ctx.half) the first half.
const M_FACTS = new WeakMap();
function beforeFacts(m, ctx) {
  const v = ctx.v || {};
  const group = roleGroup(m.position);
  const ci = compInfo(m);
  const goalsBefore = (v.seasonGoals || 0) - m.goals.length;
  const assistsBefore = (v.seasonAssists || 0) - m.assists.length;
  // The player's last club games before this one, for "playing every week" and "a good run".
  const prev = (ctx.state?.matches || []).filter((x) => x.date < m.date && x.played).sort((a, b) => (a.date < b.date ? -1 : 1));
  const club5 = prev.filter((x) => !compInfo(x).isIntl).slice(-5);
  const last3 = prev.slice(-3);
  return {
    group, att: group === 'att', mid: group === 'mid', def: group === 'def', gk: group === 'gk', outfield: group !== 'gk',
    // A final is played at a neutral ground.
    top: isTopOpponent(m), league: m.comp === 'league', points: isPointsGame(m), home: !!m.home && !ci.final,
    // A strong side (Atlético, Napoli...) is no "team that does not defend", even when not one of the giants.
    strong: ['giant', 'elite', 'big'].includes(opponentTier(m)),
    knockout: !!ci.knockout, final: !!ci.final, semi: !!ci.semi, month: Number(String(m.date).slice(5, 7)), intl: !!ci.isIntl,
    // Several games the same night: a European league phase and the early knockout rounds.
    manyGames: ci.isEuro && ['League phase', 'Knockout play-offs', 'Round of 16', ''].includes(m.stage || ''),
    scoredBefore: goalsBefore > 0, assistedBefore: assistsBefore > 0, involvedBefore: goalsBefore + assistsBefore > 0,
    regular: club5.length >= 4 && club5.filter((x) => x.started).length >= 4,
    // A goal or an assist against a top side before tonight: the "has not done it against a top
    // side yet" doubt is then simply untrue.
    provenTop: prev.some((x) => isTopOpponent(x) && (x.goals.length || x.assists.length)),
    goodRun: last3.length >= 3 && last3.every((x) => x.goals.length || x.assists.length || (x.rating ?? 6.8) >= 6.5),
  };
}
function scoringFacts(goals, assists) {
  return {
    goals: goals.length, assists: assists.length, scored: goals.length > 0, assisted: assists.length > 0,
    involved: goals.length + assists.length > 0, pen: goals.some((g) => g.type === 'penalty'),
    types: new Set(goals.map((g) => g.type)).size,
  };
}
function matchFacts(m, ctx) {
  const key = ctx.pre ? 'pre' : ctx.half ? 'half' : 'post';
  let byM = M_FACTS.get(m);
  if (!byM) M_FACTS.set(m, (byM = {}));
  if (byM[key]) return byM[key];
  const f = beforeFacts(m, ctx);
  if (ctx.half) {
    // 45+2 is still the first half.
    Object.assign(f, scoringFacts(m.goals.filter((g) => g.min != null && baseMinute(g) <= 45), m.assists.filter((a) => a.min != null && baseMinute(a) <= 45)), { htKnown: !!m.ht });
  } else if (!ctx.pre) {
    const res = result(m);
    const q = quality(m);
    Object.assign(f, scoringFacts(m.goals, m.assists), {
      res, win: res === 'W', draw: res === 'D', loss: res === 'L', shootout: !!m.pens,
      cs: isCleanSheet(m), conceded: m.score[1], saves: m.saves || 0, motm: !!m.motm, mins: m.minutes || 0, started: !!m.started,
      q, good: ['big', 'good', 'lossGood'].includes(q), big: q === 'big', poor: q === 'poor',
      // A goal or an assist on an otherwise ordinary night (a low match rating): praise stays measured.
      modest: ['good', 'lossGood'].includes(q) && m.rating != null && m.rating < 6.8,
      secondHalf: [...m.goals, ...m.assists].some((x) => x.min != null && baseMinute(x) > 45),
    });
  }
  byM[key] = f;
  return f;
}

// What the speaker (ctx.who) and the person addressed (ctx.to) have said on air before: a pundit
// only says "I have been saying it for weeks" after weeks of saying it in this career.
function airFacts(ctx, id) {
  const a = id && ctx.mem?.aired?.[id];
  const date = ctx.m?.date || ctx.e?.date;
  const doubted = !!id && (ctx.mem?.claims || []).some((c) => c.by === id && c.matchId !== ctx.m?.id && claimPolarity(c) === 'doubt');
  return {
    pos: (id && person(id)?.sim?.played) || null,
    before: !!a,
    weeks: !!(a && date && a.n >= 2 && daysBetween(a.first, date) >= 14),
    months: !!(a && date && a.n >= 3 && daysBetween(a.first, date) >= 60),
    doubted,
  };
}

function factsOf(ctx) {
  const v = ctx.v || {};
  const age = v.ageYears === '' || v.ageYears == null ? NaN : Number(v.ageYears);
  const known = Number.isFinite(age);
  const prog = ctx.programId || '';
  const who = typeof ctx.who === 'string' ? ctx.who : null;
  const to = typeof ctx.to === 'string' ? ctx.to : null;
  const w = airFacts(ctx, who);
  const t = airFacts(ctx, to);
  const f = {
    prog, ucl: !!ctx.ci?.isUCL, stage: ctx.stage ?? 0, predMode: ctx.predMode || null,
    young: known && age <= 21, youngish: known && age <= 23, older: known && age > 23,
    // An evening game (a 5pm kick-off or later; European nights when no time is logged, Monday
    // Night Football live), and a show on the day of the game rather than the day after.
    night: (ctx.m ? isEvening(ctx.m) : !!ctx.ci?.isUCL) || (prog === 'sky-mnf' && !ctx.later),
    today: !ctx.later,
    argued: !!ctx.flags?.ucltDebate,
    // The story being debated: a first big night against a top side is not yet "a pattern".
    priorBig: ctx.story?.priorBig ?? null,
    who, whoPos: w.pos, whoBefore: w.before, whoWeeks: w.weeks, whoMonths: w.months, whoDoubted: w.doubted,
    to, toPos: t.pos, toBefore: t.before, toWeeks: t.weeks, toDoubted: t.doubted,
    // A show's own facts (El Chiringuito's panel history).
    ...(ctx.facts || {}),
  };
  return ctx.m ? Object.assign(f, matchFacts(ctx.m, ctx)) : f;
}

// Lines that call the player young are kept for players aged 23 or under; "tonight" needs a show
// on the day of the game; "a night like that" needs an evening game.
const YOUNG = /\byoung\b|\bkid\b|\bteenager\b|\bwonderkid\b/i;
const TONIGHT = /\btonight\b/i;
const NIGHT = /\bnights?\b/i;
const txt = (x) => (typeof x === 'string' ? x : x?.t);
function fits(x, f) {
  const t = txt(x);
  if (!t) return false;
  if (f.older && YOUNG.test(t)) return false;
  // A show the next day cannot say "tonight"; on the day, an afternoon game reads "today" (dayWords).
  if (TONIGHT.test(t) && !f.today) return false;
  if (NIGHT.test(t) && !f.night) return false;
  return typeof x === 'string' || !x.when || !!x.when(f);
}

function bankAt(voice, path) {
  let bank = BANK[voice];
  for (const k of path.split('.')) bank = bank?.[k];
  return Array.isArray(bank) && bank.length ? bank : null;
}

// Tests watch for a voice that had nothing fitting to say (debug.onMiss).
export const debug = { onMiss: null };

// The template for a voice, before the names go in (a debate needs it to see who is asked).
// Nobody says the same sentence twice on one matchday (banks can share a line); when every fitting
// line has been said, a repeat is better than silence.
function pickT(ctx, voice, path) {
  const bank = bankAt(voice, path);
  if (!bank) return null;
  const f = factsOf(ctx);
  const said = ctx.spoken;
  const speaker = typeof ctx.who === 'string' ? ctx.who : '';
  const fresh = (x) => !said || !said.has(`${speaker}|${txt(x)}`);
  let t = txt(pickWhere(ctx.rng, bank, ctx.used, `${voice}.${path}`, (x) => fits(x, f) && fresh(x)));
  if (!t) t = txt(pickWhere(ctx.rng, bank, ctx.used, `${voice}.${path}`, (x) => fits(x, f)));
  if (!t && debug.onMiss) debug.onMiss({ voice, path, facts: f });
  if (t && said) said.add(`${speaker}|${t}`);
  return t;
}

// Pick a line for a voice; vars include the person addressed ({p}) and desk first names.
// CBS's Champions League shows air in the US afternoon, and an afternoon game is "today" anywhere.
const US_AFTERNOON = new Set(['ucl-today', 'golazo-show']);
// After an afternoon game every evening word goes (dayWords); on CBS after an evening game only
// "tonight" does, since a Champions League night is still a night in Europe.
const local = (ctx, line) => {
  if (!line) return line;
  if (ctx.m && !isEvening(ctx.m)) return dayWords(line);
  return US_AFTERNOON.has(ctx.programId) ? todayWords(line) : line;
};
function L(ctx, voice, path, extra = {}) {
  const t = pickT(ctx, voice, path);
  return t ? local(ctx, fill(t, { ...ctx.v, ...ctx.deskNames, ...extra })) : null;
}

// A line said by `who`, optionally to `to`, chosen with what both have said on air before.
const S = (c, who, voice, path, extra = {}, to = null) => (who ? say(who, L({ ...c, who, to }, voice, path, extra)) : null);

// After a matchday, remember who talked about the player on air, once per matchday.
export function noteAired(mem, episodes, date) {
  const ids = new Set();
  for (const ep of episodes) for (const sg of ep.segments || []) for (const l of sg.lines || []) if (typeof l.who === 'string' && person(l.who)) ids.add(l.who);
  const aired = mem.aired || (mem.aired = {});
  for (const id of ids) {
    const a = aired[id] || (aired[id] = { n: 0, first: date, last: date });
    a.n += 1;
    a.last = date;
  }
}

// The host's opening line by the kind of night (quality below).
const OPEN_KEY = { big: 'openBig', good: 'openGood', poor: 'openPoor', neutral: 'openNeutral', lossGood: 'openLossGood' };

// The position-specific version of a bank when one exists: preview -> previewGk for a goalkeeper.
const ROLE_SUFFIX = { att: '', mid: 'Mid', def: 'Def', gk: 'Gk' };
function byRole(voice, path, group) {
  const key = `${path}${ROLE_SUFFIX[group] || ''}`;
  return Array.isArray(BANK[voice]?.[key]) ? key : path;
}

function personal(ctx, personId) {
  const bank = PERSONAL[personId];
  if (!bank || ctx.usedPersonal.has(personId)) return null;
  ctx.usedPersonal.add(personId);
  return local(ctx, fill(ctx.rng.pick(bank), ctx.v));
}

function quality(m) {
  if (!m.played) return 'absent';
  const res = result(m);
  const g = m.goals.length;
  const a = m.assists.length;
  const r = m.rating ?? (g ? 7.6 : 6.6);
  const group = roleGroup(m.position);
  const gkStar = group === 'gk' && (m.saves || 0) >= 5 && res !== 'L';
  // A short run off the bench with nothing to show for it gives a studio nothing to debate.
  if (!m.started && (m.minutes || 0) < 30 && !g && !a && !m.motm && !m.red) return 'absent';
  // A clean sheet is the back line's work: it makes a keeper's, a defender's or a holding
  // midfielder's game, unless the rating says otherwise.
  const backLine = group === 'def' || group === 'gk' || m.position === 'CDM';
  const cs = isCleanSheet(m) && backLine;
  if (res === 'L' && (g || a || r >= 7.6)) return 'lossGood';
  if (g >= 2 || (g && a) || r >= 8.5 || gkStar) return 'big';
  if (g || a || r >= 7.4 || (cs && r >= 6.5)) return 'good';
  if (r < 6.3 && !cs) return 'poor';
  return 'neutral';
}

function deskFor(progId, ci) {
  if (progId === 'ucl-today') {
    const d = { host: 'kate-scott', technician: 'thierry-henry', skeptic: 'jamie-carragher', enthusiast: 'micah-richards', reporter: 'nico-cantor' };
    if (ci.knockout && canAppear('peter-schmeichel', 'broadcast')) d.keeper = 'peter-schmeichel';
    for (const k of Object.keys(d)) if (!canAppear(d[k], k === 'reporter' ? 'interviewer' : 'broadcast')) delete d[k];
    return d;
  }
  return {};
}

function deskNames(d) {
  return { sk: firstName(d.skeptic), en: firstName(d.enthusiast), te: firstName(d.technician), kp: firstName(d.keeper || d.technician) };
}

const highlightGraphic = (m, ctx) => m.goals.map((g, i) => ({
  kind: 'highlight', goalType: g.type, minute: g.min, assist: g.assist || '', seed: `${ctx.bundleId}:${i}`,
  side: ['left', 'right', 'centre'][Math.floor(ctx.rng.next() * 3)], note: ILLUSTRATIVE_NOTE,
}));

function statsGraphic(ctx) {
  const { m, v } = ctx;
  const rows = [['Minutes', m.minutes]];
  if (m.rating != null) rows.push(['Match rating', m.rating.toFixed(1)]);
  rows.push(['Goals', m.goals.length], ['Assists', m.assists.length]);
  if (m.shots != null) rows.push(['Shots', m.shots]);
  if (m.saves != null) rows.push(['Saves', m.saves]);
  // The numbers logged from the game's own screens, when there are some.
  rows.push(...graphicRows(m, 3));
  return { kind: 'stats', title: `${v.surname} v ${v.opp}`, rows, foot: `Season: ${v.seasonLine.replace(' this season', '')}` };
}

function benchmarkGraphic(ctx, rec) {
  const rows = REG.benchmarks.uclHatTricks.filter((b) => b.days != null || b.id === 'haaland').map((b) => ({
    name: b.name, age: b.days != null ? `${b.years}y ${b.days}d` : `${b.years}`, detail: b.club ? `${b.club} v ${b.opponent}, ${b.date?.slice(0, 4) || ''}` : '', label: FACT, sources: b.sources,
  }));
  rows.push({ name: ctx.v.name, age: `${rec.facts.age.years}y ${rec.facts.age.days}d`, detail: `${ctx.v.club} v ${ctx.v.opp}`, label: SIM, you: true });
  rows.sort((a, b) => parseAge(a.age) - parseAge(b.age));
  return { kind: 'benchmark', title: 'Youngest Champions League hat-trick scorers', rows };
}
function parseAge(s) {
  const m = /^(\d+)y?\s*(\d+)?/.exec(s);
  return m ? Number(m[1]) * 365 + Number(m[2] || 182) : 99999;
}

// ---------- claims made on air ----------
function claimText(type, v) {
  switch (type) {
    case 'goal-vs-top': return { said: `${v.surname} still had to do it against a top side`, own: `${v.he} had not done it against a top side yet` };
    case 'consistency': return { said: `${v.surname} needed to do it in the league week in, week out`, own: `${v.he} had to prove it in the league` };
    case 'ucl-level': return { said: `the next step for ${v.surname} was doing it again on a Champions League night`, own: 'the next Champions League night would tell us more' };
    case 'score-next': return { said: `${v.surname} would score next time out`, own: `${v.he} would score next time` };
    default: return { said: '', own: '' };
  }
}

function makeClaim(ctx, by, type, extra = {}) {
  const t = claimText(type, ctx.v);
  return addClaim(ctx.mem, {
    by, program: ctx.programId, matchId: ctx.m.id, date: ctx.m.date, target: extra.target || 'next',
    said: extra.said || t.said, own: extra.own || t.own, test: { type, ...extra.test },
  });
}

// Was the claim a compliment or a doubt? A failed compliment and a failed doubt need very
// different answers on air.
export function claimPolarity(c) {
  const t = c.test || {};
  if (t.type === 'score-next' || t.type === 'clean-sheet') return t.negate ? 'doubt' : 'praise';
  if (t.polarity) return t.polarity === 'doubt' ? 'doubt' : 'praise';
  return t.type === 'goal-vs-top' || t.type === 'consistency' ? 'doubt' : 'praise';
}

function claimReply(ctx, c) {
  const voice = person(c.by)?.sim?.voice;
  const base = `${claimPolarity(c)}${c.status === 'right' ? 'Right' : 'Wrong'}`;
  // A prediction for tonight's game gets a reply about tonight when the voice has one.
  const key = c.target === 'this' && BANK[voice]?.[`${base}Tonight`] ? `${base}Tonight` : base;
  // What the claim was about: "would not score" can come true on a night of two assists.
  const cx = { ...ctx, who: c.by, facts: { ...(ctx.facts || {}), claimType: c.test?.type || null, claimInvolved: !!c.test?.involved } };
  if (voice === 'skeptic' && c.target !== 'this' && claimPolarity(c) === 'doubt') {
    return c.status === 'wrong' ? L(cx, 'skeptic', 'concede', { claim: c.own }) : L(cx, 'skeptic', 'doubleDown', { claim: c.own });
  }
  return ['skeptic', 'technician', 'enthusiast'].includes(voice) ? L(cx, voice, key) : null;
}

function revisitSegment(ctx, desk, resolvedNow) {
  const ids = Object.values(desk);
  const due = resolvedNow.filter((c) => ids.includes(c.by) && c.target !== 'this' && !c.revisited);
  if (!due.length) return null;
  const lines = [];
  for (const c of due.slice(0, 2)) {
    const p = firstName(c.by);
    lines.push(S(ctx, desk.host, 'host', 'revisitIntro', { p, claim: c.said }, c.by));
    lines.push(say(c.by, claimReply(ctx, c)));
    markRevisited(c, ctx.bundleId);
  }
  return seg('We said it on this show', 'revisit', lines, { claims: due.slice(0, 2).map((c) => ({ by: c.by, said: c.said, outcome: c.status, made: c.date })) });
}

function predictionsCheck(ctx, desk) {
  const preds = ctx.mem.claims.filter((c) => c.target === 'this' && c.matchId === ctx.m.id && c.program === 'ucl-today' && c.status !== 'open');
  if (!preds.length) return null;
  const lines = [say(desk.host, L(ctx, 'host', 'predictionsCheck'))];
  // Pundits who said the same thing are recapped together, then each answers for it.
  const groups = [];
  for (const c of preds) {
    if (c.status === 'void') continue;
    const g = groups.find((x) => x.said === c.said && x.status === c.status);
    if (g) g.claims.push(c);
    else groups.push({ said: c.said, status: c.status, claims: [c] });
  }
  for (const g of groups) {
    const names = g.claims.map((c) => firstName(c.by));
    const who = names.length === 1 ? `${names[0]} said` : names.length === 2 ? `${names[0]} and ${names[1]} both said` : `${listJoin(names)} all said`;
    lines.push(say(desk.host, `${who} ${g.said}. ${g.status === 'right' ? 'Correct.' : 'Not this time.'}`));
    for (const c of g.claims) {
      lines.push(say(c.by, claimReply(ctx, c)));
      markRevisited(c, ctx.bundleId);
    }
  }
  return seg('Predictions check', 'predictions', lines, { claims: preds.map((c) => ({ by: c.by, said: c.said, outcome: c.status })) });
}

// ---------- UCL Today ----------
export function ucltPre(ctx) {
  const { m, ci, stage, stories } = ctx;
  if (!ci.isUCL) return null;
  const desk = deskFor('ucl-today', ci);
  if (!desk.host) return null;
  // Before kick-off: lines may only assume what is known before a game.
  const c = { ...ctx, programId: 'ucl-today', deskNames: deskNames(desk), pre: true };
  // A final puts every player in it on the show.
  const big = stage >= 2 || ci.final || stories.some((s) => ['hot-streak', 'breakout', 'transfer-saga', 'national-wave'].includes(s.type));
  // A full spotlight is not a weekly feature: the first Champions League night, a fresh story,
  // or after two previews without one. Other weeks the player gets a mention and a prediction.
  const hist = ctx.mem.uclPre || (ctx.mem.uclPre = { n: 0, sinceSpot: 99 });
  const fresh = stories.some((s) => ['hot-streak', 'transfer-saga', 'new-club', 'national-wave', 'drought', 'record-age'].includes(s.type));
  const spotlight = big && (hist.n === 0 || fresh || hist.sinceSpot >= 2);
  hist.n += 1;
  hist.sinceSpot = spotlight ? 0 : hist.sinceSpot + 1;
  const group = roleGroup(m.position);
  const segs = [];
  // The spotlight gives the numbers, so the welcome only quotes form on other weeks.
  segs.push(seg('Welcome', 'intro', [S(c, desk.host, 'host', !big ? 'preOpenQuiet' : !spotlight && c.rng.chance(0.5) ? 'preOpenForm' : 'preOpen')]));
  if (spotlight) {
    const age = ctx.age?.years ?? 30;
    const spot = [S(c, desk.host, 'host', age <= 21 && stage <= 3 ? 'youngTalentIntro' : 'spotlightIntro')];
    spot.push(S(c, desk.technician, 'technician', byRole('technician', 'preview', group)));
    spot.push(S(c, desk.skeptic, 'skeptic', byRole('skeptic', 'preview', group)));
    spot.push(S(c, desk.enthusiast, 'enthusiast', byRole('enthusiast', 'preview', group)));
    const rows = group === 'gk'
      ? [['Games', ctx.v.seasonApps], ['Clean sheets', ctx.v.seasonCleanSheets], ['Saves', ctx.v.seasonSaves]]
      : group === 'def'
        ? [['Games', ctx.v.seasonApps], ['Clean sheets', ctx.v.seasonCleanSheets], ['Goals', ctx.v.seasonGoals], ['Assists', ctx.v.seasonAssists]]
        : [['Games', ctx.v.seasonApps], ['Goals', ctx.v.seasonGoals], ['Assists', ctx.v.seasonAssists]];
    segs.push(seg(age <= 21 && stage <= 3 ? 'Breakout young talent' : 'Player spotlight', 'spotlight', spot, { graphic: { kind: 'stats', title: `${ctx.v.surname} this season`, rows, foot: `Last five: ${ctx.v.formLine}` } }));
  } else if (desk.keeper) {
    segs.push(seg('The big nights', 'preview', [S(c, desk.keeper, 'keeper', byRole('keeper', 'preview', group))]));
  }
  // Predictions, recorded and checked after the match
  if (big && m.played !== undefined) {
    const lines = [];
    const streak = stories.some((s) => s.type === 'hot-streak');
    // What the desk predicts depends on the position: a goal for a forward (or anyone scoring
    // regularly), a goal or an assist for a midfielder, a clean sheet for a defender or goalkeeper.
    const mode = group === 'gk' ? 'clean' : group === 'att' || ctx.v.seasonGoals >= 3 ? 'goal' : group === 'mid' ? 'involved' : 'clean';
    c.predMode = mode;
    const v = ctx.v;
    const keeps = group === 'gk' ? `${v.surname} would keep a clean sheet` : `${v.club} would keep a clean sheet`;
    const PRED = {
      goal: { yes: 'predictYes', no: 'predictNo', claim: (yes) => ['score-next', yes ? `${v.surname} would score` : `${v.surname} would not score`, { negate: !yes }] },
      involved: { yes: 'predictInvolvedYes', no: 'predictInvolvedNo', claim: (yes) => ['score-next', yes ? `${v.surname} would score or set one up` : `${v.opp} would keep ${v.surname} quiet`, { negate: !yes, involved: true }] },
      clean: { yes: 'predictCleanYes', no: 'predictCleanNo', claim: (yes) => ['clean-sheet', yes ? keeps : `${v.opp} would score`, { negate: !yes }] },
    }[mode];
    const predict = (who, chanceYes) => {
      if (!who) return;
      const yes = c.rng.chance(chanceYes);
      const voice = person(who)?.sim?.voice;
      lines.push(S(c, desk.host, 'host', lines.length ? 'predictionsAsk' : 'predictionsIntro', { p: firstName(who) }, who));
      lines.push(S(c, who, voice, yes ? PRED.yes : PRED.no));
      const [type, said, test] = PRED.claim(yes);
      makeClaim(c, who, type, { target: 'this', said, test });
    };
    if (big) {
      predict(desk.enthusiast, 0.8);
      // Spotlight weeks ask the whole desk; other weeks two of them, taking turns.
      if (spotlight || hist.n % 2 === 0) predict(desk.skeptic, streak ? 0.5 : 0.3);
      if (spotlight || hist.n % 2 === 1) predict(desk.technician, 0.5);
      segs.push(seg('Predictions', 'predictions', lines));
    }
  }
  return episode({
    id: `${ctx.bundleId}:uclt-pre`, program: 'ucl-today', kind: 'pre', title: `UCL Today: ${ctx.v.matchName} preview`,
    date: m.date, phase: 'before', at: -60, cast: Object.values(desk), segments: segs,
  });
}

export function ucltHalfTime(ctx) {
  const { m, ci } = ctx;
  if (!ci.isUCL || !m.played) return null;
  // 45+2 is still the first half.
  const firstHalf = m.goals.filter((g) => g.min != null && baseMinute(g) <= 45);
  const firstHalfA = m.assists.filter((a) => a.min != null && baseMinute(a) <= 45);
  if (!firstHalf.length && !firstHalfA.length) return null;
  const desk = deskFor('ucl-today', ci);
  if (!desk.host) return null;
  const c = { ...ctx, programId: 'ucl-today', deskNames: deskNames(desk), half: true };
  const htLine = firstHalf.length ? (firstHalf.length === 1 ? 'scored' : `scored ${firstHalf.length === 2 ? 'twice' : firstHalf.length + ' times'}`) : 'set one up';
  const lines = [S(c, desk.host, 'host', 'htOpen', { htLine, htScore: ctx.v.htScore, htPhrase: ctx.v.htPhrase })];
  if (firstHalf.length) lines.push(S(c, desk.technician, 'technician', `att.${firstHalf[0].type}`) || S(c, desk.technician, 'technician', 'att.other'));
  lines.push(S(c, desk.enthusiast, 'enthusiast', 'good'));
  return episode({
    id: `${ctx.bundleId}:uclt-ht`, program: 'ucl-today', kind: 'halftime', title: 'UCL Today: half-time', date: m.date, phase: 'during', at: 48,
    cast: [desk.host, desk.technician, desk.enthusiast].filter(Boolean), segments: [seg('Half-time', 'halftime', lines)],
  });
}

export function ucltPost(ctx) {
  const { m, ci, stage, stories, interviews, resolvedNow } = ctx;
  if (!ci.isUCL) return null;
  const desk = deskFor('ucl-today', ci);
  if (!desk.host || !m.played) return null;
  const q = quality(m);
  if (q === 'absent') return null;
  const lead = stories[0];
  const notable = q !== 'neutral' || stage >= 3 || (lead && lead.intensity >= 0.8);
  if (!notable) return null;
  const c = { ...ctx, programId: 'ucl-today', deskNames: deskNames(desk) };
  const group = roleGroup(m.position);
  const top = isTopOpponent(m);
  const f = factsOf(c);
  const segs = [];
  segs.push(seg('Top of the show', 'intro', [S(c, desk.host, 'host', OPEN_KEY[q])], { graphic: statsGraphic(c) }));

  // Reaction: who goes first depends on the night. On an ordinary night the desk goes straight
  // to the analysis below.
  const react = [];
  if (q === 'big' || q === 'good' || q === 'lossGood') {
    if (desk.enthusiast) {
      react.push(S(c, desk.host, 'host', 'askEnthusiast', { p: firstName(desk.enthusiast) }, desk.enthusiast));
      react.push(S(c, desk.enthusiast, 'enthusiast', 'good'));
      const pl = (ctx.age?.years ?? 30) <= 21 ? personal(c, desk.enthusiast) : null;
      if (pl) react.push(say(desk.enthusiast, pl));
    }
    if (desk.skeptic) {
      react.push(S(c, desk.host, 'host', 'askSkeptic', { p: firstName(desk.skeptic) }, desk.skeptic));
      if (top && (m.goals.length || q === 'big')) react.push(S(c, desk.skeptic, 'skeptic', 'grudging'));
      else if (q === 'big' || q === 'good') {
        react.push(S(c, desk.skeptic, 'skeptic', 'doubt'));
        // "Not against a top side yet" only while it is true, and only for a player expected to score.
        if ((f.att || f.mid) && !top && !f.provenTop && !ctx.mem.claims.some((x) => x.by === desk.skeptic && x.status === 'open' && x.test.type === 'goal-vs-top')) {
          react.push(S(c, desk.skeptic, 'skeptic', 'doubtAgainstTop'));
          makeClaim(c, desk.skeptic, 'goal-vs-top', { test: { polarity: 'doubt', window: 2 } });
        }
        if (desk.enthusiast && c.rng.chance(0.6)) {
          react.push(S(c, desk.enthusiast, 'enthusiast', 'banter'));
          react.push(S(c, desk.skeptic, 'skeptic', 'banterReply'));
        }
      } else react.push(S(c, desk.skeptic, 'skeptic', 'lossGood'));
    }
  } else if (q === 'poor') {
    if (desk.skeptic) {
      react.push(S(c, desk.host, 'host', 'askSkeptic', { p: firstName(desk.skeptic) }, desk.skeptic));
      react.push(S(c, desk.skeptic, 'skeptic', group === 'def' ? 'defLens.poor' : 'poor'));
    }
    if (desk.enthusiast) {
      react.push(S(c, desk.host, 'host', 'askEnthusiast', { p: firstName(desk.enthusiast) }, desk.enthusiast));
      react.push(S(c, desk.enthusiast, 'enthusiast', 'defend'));
      makeClaim(c, desk.enthusiast, 'score-next', { said: `${ctx.v.surname} would bounce back next time out`, own: `${ctx.v.he} would bounce back`, test: { involved: true } });
    }
  }
  segs.push(seg('Reaction', 'reaction', react));

  // Technical breakdown
  const tech = [];
  if (desk.technician) {
    const te = desk.technician;
    tech.push(S(c, desk.host, 'host', q === 'poor' ? 'askTechnicianPoor' : 'askTechnician', { p: firstName(te) }, te));
    if (group === 'att' || m.goals.length) {
      if (m.goals.length >= 3) tech.push(S(c, te, 'technician', 'att.hatTrick'));
      for (const g of m.goals.slice(0, m.goals.length >= 3 ? 1 : 2)) tech.push(S(c, te, 'technician', `att.${g.type}`) || S(c, te, 'technician', 'att.other'));
      if (m.assists.length) tech.push(S(c, te, 'technician', 'att.assist'));
      if (!m.goals.length && !m.assists.length) tech.push(S(c, te, 'technician', q === 'poor' ? 'att.poor' : q === 'neutral' ? 'att.neutral' : 'att.noGoalGood'));
    } else {
      tech.push(S(c, te, 'technician', `${group}.${q === 'poor' ? 'poor' : q === 'neutral' ? 'neutral' : 'good'}`));
    }
    if (group === 'def' && q !== 'poor' && q !== 'neutral') tech.push(S(c, desk.skeptic, 'skeptic', 'defLens.good'));
  }
  segs.push(seg(m.goals.length ? 'The goals' : 'The performance', 'analysis', tech, { graphics: highlightGraphic(m, c) }));

  // Goalkeeper's view on big knockout nights
  if (desk.keeper && (m.goals.length || group === 'gk')) {
    const kp = desk.keeper;
    const kl = [S(c, desk.host, 'host', 'askKeeper', { p: firstName(kp) }, kp)];
    if (group === 'gk') kl.push(S(c, kp, 'keeper', q === 'poor' ? 'gkPoor' : 'gkGood'));
    else {
      const t = m.goals[0]?.type;
      const key = { header: 'header', 'free-kick': 'free-kick', penalty: 'penalty', 'long-range': 'early', volley: 'early', 'one-on-one': 'wait', chip: 'wait', solo: 'wait', 'tap-in': 'close', rebound: 'close' }[t] || 'other';
      kl.push(S(c, kp, 'keeper', `finish.${key}`));
    }
    // The mentality talk is praise: only after a good night.
    if (['big', 'good', 'lossGood'].includes(q)) kl.push(S(c, kp, 'keeper', 'mentality'));
    const pk = personal(c, kp);
    if (pk && c.rng.chance(0.5)) kl.push(say(kp, pk));
    segs.push(seg("The goalkeeper's view", 'keeper', kl));
  }

  // Record watch: verified benchmarks beside the player's age
  const rec = stories.find((s) => s.type === 'record-age');
  if (rec) segs.push(debate(c, desk, 'record-age', rec));

  // The debate. "Overhyped?" only after a poor night: not after a goal with a low rating.
  const debateType = ['overhyped', 'elite-young', 'breakout', 'big-game', 'transfer-saga', 'drought', 'new-club', 'national-wave']
    .find((t) => stories.some((s) => s.type === t) && (t !== 'overhyped' || q === 'poor'));
  if (debateType) {
    const d = debate(c, desk, debateType, stories.find((s) => s.type === debateType));
    if (d) {
      segs.push(d);
      ctx.flags.ucltDebate = debateType;
    }
  }

  // On location, with the interview if CBS got one
  const cbs = interviews.find((i) => i.outlet === 'cbs-sports' && i.kind === 'flash');
  if (desk.reporter) {
    const loc = [say(desk.host, `Let us go down to ${firstName(desk.reporter)}.`)];
    loc.push(S(c, desk.reporter, 'whiparound', result(m) === 'L' ? 'sceneLoss' : 'scene'));
    if (cbs) {
      loc.push(S(c, desk.reporter, 'whiparound', 'interviewLead'));
      if (cbs.picked.length) {
        for (const pk of cbs.picked) {
          loc.push(say(desk.reporter, pk.q, { interview: true }));
          loc.push(say('player', pk.a, { interview: true }));
        }
      } else loc.push(say('system', 'Your CBS interview is waiting for your answers on the Matchday screen.', { pending: cbs.id }));
    }
    segs.push(seg('On location', 'location', loc));
    // Desk reacts to the player's words
    if (cbs && cbs.mainTone && desk.skeptic) {
      const react2 = [];
      if (cbs.mainTone === 'fiery' || cbs.mainTone === 'confident') {
        react2.push(S(c, desk.host, 'host', 'ivBold', { p: firstName(desk.skeptic) }, desk.skeptic));
        react2.push(S(c, desk.skeptic, 'skeptic', 'ivBold'));
        react2.push(S(c, desk.enthusiast, 'enthusiast', 'ivBold'));
      } else if (cbs.mainTone === 'humble' || cbs.mainTone === 'honest' || cbs.mainTone === 'team') {
        react2.push(S(c, desk.host, 'host', 'ivCalm'));
        react2.push(desk.technician ? S(c, desk.technician, 'technician', 'ivCalm') : S(c, desk.skeptic, 'skeptic', 'ivCalm'));
      }
      if (react2.length) segs.push(seg('Reaction to the interview', 'reaction', react2));
    }
  }

  // On the desk: the player joins the panel (an interview of its own, answered on Matchday).
  const pnl = interviews.find((i) => i.kind === 'panel');
  if (pnl) {
    const sd = deskSegment(c, desk, pnl);
    if (sd) segs.push(sd);
  }

  const rv = revisitSegment(c, desk, resolvedNow);
  if (rv) segs.push(rv);
  const pc = predictionsCheck(c, desk);
  if (pc) segs.push(pc);

  // Forward-looking claims for the next show
  if ((q === 'big' || stories.some((s) => s.type === 'elite-young')) && desk.technician && !ctx.mem.claims.some((x) => x.by === desk.technician && x.status === 'open')) {
    makeClaim(c, desk.technician, 'ucl-level', { test: { polarity: 'praise' } });
  }
  segs.push(seg('Close', 'outro', [S(c, desk.host, 'host', 'close')]));

  return episode({
    id: `${ctx.bundleId}:uclt-post`, program: 'ucl-today', kind: 'post', title: `UCL Today: ${ctx.v.fixture}`,
    date: m.date, phase: 'after', at: 30, rel: 'ft', cast: Object.values(desk), segments: segs,
  });
}

// How the desk takes it when the player names a favourite. Original lines in the spirit of the
// real show's running joke (registry/programs.json, ucl-today guests); no real quote is reused.
// [who, 'say' | 'act', text]: an 'act' line describes what someone does, with {n} for their name.
const FAV_REACT = {
  MICAH: [['MICAH', 'act', '{n} throws both arms in the air, laughing.'], ['MICAH', 'say', 'Correct answer! And I did not even have to pay for that one.'], ['JAMIE', 'say', 'You only ask that question so you can win it.']],
  KATE: [['KATE', 'say', 'Thank you. A very sensible choice.'], ['MICAH', 'act', '{n} pretends to be heartbroken.'], ['MICAH', 'say', 'I asked the question and everything!']],
  THIERRY: [['THIERRY', 'act', '{n} smiles and nods.'], ['THIERRY', 'say', 'Clearly a player with taste.'], ['MICAH', 'say', 'Only because you are sitting right there, Thierry!']],
  JAMIE: [['MICAH', 'act', '{n} is in fits of laughter.'], ['JAMIE', 'say', 'Finally. Someone with a bit of sense.'], ['MICAH', 'say', 'That has never happened before. Never!']],
  PETER: [['PETER', 'say', 'Good choice. A very good choice.'], ['MICAH', 'act', '{n} cannot stop laughing.']],
  ALL: [['MICAH', 'say', 'Diplomatic! That is a politician\'s answer.'], ['KATE', 'say', 'Very wise. You will go far.']],
};

function favReaction(desk, pick) {
  const on = new Set(Object.values(desk));
  return (FAV_REACT[pick] || []).map(([tag, how, text]) => {
    const id = DESK_TAGS[tag];
    if (!id || !on.has(id)) return null;
    return how === 'act' ? { who: id, text: fill(text, { n: person(id).name }), act: true } : say(id, text);
  }).filter(Boolean);
}

// The panel's conversation with the player, as it went out: each question from whoever asked it,
// the answer as the papers would quote it, and the desk's reaction to the favourite pick. An
// answer that could not be aired is skipped, and the host moves the conversation on.
function deskSegment(c, desk, iv) {
  const on = new Set(Object.values(desk));
  const who = (tag) => (DESK_TAGS[tag] && on.has(DESK_TAGS[tag]) ? DESK_TAGS[tag] : desk.host);
  const lines = [say(desk.host, `${c.v.name} joins us now. Welcome to the desk.`)];
  if (iv.live) {
    const turns = iv.live.turns;
    const favAt = turns.reduce((at, t, i) => (t.by === 'MICAH' && /favou?rite/i.test(t.q) ? i : at), -1);
    turns.forEach((t, i) => {
      lines.push(say(who(t.by), t.q, { interview: true }));
      if (t.quote) lines.push(say('player', t.quote, { interview: true }));
      else lines.push({ who: desk.host, text: `${person(desk.host).name} moves the conversation on.`, act: true });
      if (i === favAt && iv.pick) lines.push(...favReaction(desk, iv.pick));
    });
    if (favAt < 0 && iv.pick) lines.push(...favReaction(desk, iv.pick));
    const end = iv.live.end;
    if (end?.how === 'walkout') {
      if (end.q) lines.push(say(who(end.by), end.q, { interview: true }));
      lines.push({ who: desk.host, text: `${c.v.name} takes the earpiece out and leaves the desk.`, act: true }, say(desk.host, 'Well. We will leave it there.'));
    }
  } else if (iv.picked.length) {
    for (const pk of iv.picked) {
      lines.push(say(who(pk.by), pk.q, { interview: true }));
      lines.push(say('player', pk.a, { interview: true }));
      if (pk.pick) lines.push(...favReaction(desk, pk.pick));
    }
  } else {
    lines.push(say('system', 'The desk wants a word with you: answer the panel on the Matchday screen.', { pending: iv.id }));
  }
  const walked = iv.live?.end?.how === 'walkout';
  if ((iv.picked.length || iv.live) && !walked) {
    lines.push(say(desk.host, result(c.m) === 'W' ? 'Thank you for joining us, and congratulations.' : 'Thank you for joining us. Not the result you wanted, but what a performance.'));
  }
  return seg('On the desk', 'panel', lines);
}

function debate(c0, desk, type, story) {
  const lines = [];
  if (!BANK.host.debate[type]) return null;
  const c = story ? { ...c0, story: story.facts } : c0;
  const tpl = pickT({ ...c, who: desk.host }, 'host', `debate.${type}`);
  if (!tpl) return null;
  lines.push(say(desk.host, local(c, fill(tpl, { ...c.v, ...c.deskNames }))));
  // Whoever the presenter turns to answers first.
  const addressed = /\{sk\}/.test(tpl) ? desk.skeptic : /\{en\}/.test(tpl) ? desk.enthusiast : /\{te\}/.test(tpl) ? desk.technician : /\{kp\}/.test(tpl) ? desk.keeper || desk.technician : null;
  const queue = [];
  const T = (who, voice, path) => who && queue.push([who, voice, path]);
  const flush = () => {
    queue.sort((a, b) => (b[0] === addressed) - (a[0] === addressed));
    for (const [who, voice, path] of queue.splice(0)) lines.push(S(c, who, voice, path));
  };
  switch (type) {
    case 'overhyped':
      T(desk.skeptic, 'skeptic', 'overhypedYes');
      T(desk.enthusiast, 'enthusiast', 'overhypedNo');
      T(desk.technician, 'technician', 'overhypedTake');
      if (desk.skeptic) makeClaim(c, desk.skeptic, 'consistency', { test: { polarity: 'doubt', window: 3 } });
      break;
    case 'elite-young':
      T(desk.enthusiast, 'enthusiast', 'eliteYoungYes');
      T(desk.skeptic, 'skeptic', 'eliteYoungWait');
      T(desk.technician, 'technician', 'eliteYoungTake');
      // The record segment already warned against comparisons; once a night is enough.
      if (!(c.stories || []).some((x) => x.type === 'record-age')) T(desk.technician, 'technician', 'comparisonCaution');
      if (desk.skeptic && !c.mem.claims.some((x) => x.by === desk.skeptic && x.status === 'open' && x.test.type === 'consistency')) {
        makeClaim(c, desk.skeptic, 'consistency', { test: { polarity: 'doubt', window: 3 } });
      }
      break;
    case 'record-age':
      lines.push(say(desk.host, c.v.recordLine, { fact: true }));
      T(desk.technician, 'technician', 'comparisonCaution');
      flush();
      return seg('Record watch', 'record', lines, { graphic: benchmarkGraphic(c, story) });
    // Each panellist answers the question that was asked, not a general verdict on the night.
    case 'breakout':
      T(desk.technician, 'technician', 'breakoutTake');
      T(desk.enthusiast, 'enthusiast', 'breakout');
      T(desk.skeptic, 'skeptic', 'breakoutTake');
      break;
    case 'big-game':
      T(desk.technician, 'technician', 'bigGameTake');
      T(desk.skeptic, 'skeptic', 'bigGameTake');
      break;
    case 'transfer-saga':
      T(desk.keeper || desk.technician, desk.keeper ? 'keeper' : 'technician', 'sagaTake');
      T(desk.skeptic, 'skeptic', 'sagaTake');
      T(desk.enthusiast, 'enthusiast', 'sagaTake');
      break;
    case 'drought':
      T(desk.skeptic, 'skeptic', 'droughtTake');
      T(desk.enthusiast, 'enthusiast', 'droughtTake');
      T(desk.technician, 'technician', 'droughtTake');
      break;
    case 'new-club':
      T(desk.technician, 'technician', 'newClubTake');
      T(desk.enthusiast, 'enthusiast', quality(c.m) === 'poor' ? 'defend' : 'good');
      break;
    case 'national-wave':
      T(desk.enthusiast, 'enthusiast', 'good');
      if (!(c.stories || []).some((x) => x.type === 'record-age')) T(desk.technician, 'technician', 'comparisonCaution');
      break;
    default:
      break;
  }
  flush();
  return seg('The debate', 'debate', lines, { motion: type });
}

// ---------- The Golazo Show: live whip-around cut-ins ----------
export function golazoCutIns(ctx) {
  const { m, ci } = ctx;
  if (!ci.isUCL || !m.played) return null;
  if (!canAppear('nico-cantor', 'broadcast')) return null;
  const c = { ...ctx, programId: 'golazo-show', deskNames: {} };
  // Goals and assists in the order they happened: 45+2 comes before 46, 90+3 before 91.
  const order = (x) => (x.min == null ? Infinity : baseMinute(x) * 100 + (x.added || 0));
  const moments = [...m.goals.map((x) => ({ x, goal: true })), ...m.assists.map((x) => ({ x, goal: false }))]
    .sort((a, b) => order(a.x) - order(b.x));
  const et = wentToExtraTime(m);
  const lines = moments.map(({ x, goal }) => {
    const bank = goal ? (x.min != null ? 'goalCall' : 'goalCallNoMin') : (x.min != null ? 'assistCall' : 'assistCallNoMin');
    return say('nico-cantor', L({ ...c, who: 'nico-cantor' }, 'whiparound', bank, { minuteText: minuteText(x, et) }), { at: x.min });
  });
  if (!lines.length) return null;
  return episode({
    id: `${ctx.bundleId}:golazo`, program: 'golazo-show', kind: 'live', title: 'The Golazo Show: live whip-around', date: m.date,
    phase: 'during', at: moments[0].x.min ?? 45, cast: ['nico-cantor'], segments: [seg('Live cut-ins', 'live', lines)],
  });
}

// ---------- TNT Sports / Prime Video (English clubs in the Champions League) ----------
export function ukUclCoverage(ctx) {
  const { m, ci, eco, interviews } = ctx;
  if (!ci.isUCL || eco.league.country !== 'GB-ENG' || !m.played) return null;
  const prime = m.broadcaster === 'amazon-prime';
  const c = { ...ctx, programId: prime ? 'prime-ucl' : 'tnt-ucl', deskNames: {} };
  const q = quality(m);
  if (q === 'absent') return null;
  const segs = [];
  const sf = interviews.find((i) => i.kind === 'superflash');
  if (prime) {
    const host = canAppear('gabby-logan', 'broadcast') ? 'gabby-logan' : null;
    const p1 = canAppear('wayne-rooney', 'broadcast') ? 'wayne-rooney' : null;
    const p2 = canAppear('daniel-sturridge', 'broadcast') ? 'daniel-sturridge' : null;
    if (!host) return null;
    const lines = [S(c, host, 'host', OPEN_KEY[q])];
    lines.push(S(c, p1, 'striker', q === 'poor' ? 'poor' : q === 'neutral' ? 'neutral' : 'good'));
    lines.push(S(c, p2, 'enthusiast', q === 'poor' ? 'defend' : q === 'neutral' ? 'quiet' : 'good'));
    segs.push(seg('Studio', 'analysis', lines, { graphics: highlightGraphic(m, c) }));
  } else {
    const host = c.rng.pick(['laura-woods', 'reshmin-chowdhury', 'lynsey-hipgrave'].filter((p) => canAppear(p, 'broadcast')));
    const pundit = canAppear('steven-gerrard', 'broadcast') ? 'steven-gerrard' : null;
    if (!host) return null;
    const lines = [S(c, host, 'host', OPEN_KEY[q])];
    lines.push(S(c, pundit, 'analyst', q === 'poor' ? 'poor' : q === 'neutral' ? 'neutral' : 'good'));
    segs.push(seg('Studio', 'analysis', lines, { graphics: highlightGraphic(m, c) }));
  }
  if (sf) {
    const lines = [];
    if (sf.picked.length) {
      for (const pk of sf.picked) {
        lines.push(say(sf.interviewer || 'reporter', pk.q, { interview: true, label: sf.interviewerLabel }));
        lines.push(say('player', pk.a, { interview: true }));
      }
    } else lines.push(say('system', 'Your pitch-side interview is waiting for your answers on the Matchday screen.', { pending: sf.id }));
    segs.unshift(seg('Pitch-side', 'interview', lines));
  }
  return episode({
    id: `${ctx.bundleId}:${prime ? 'prime' : 'tnt'}`, program: prime ? 'prime-ucl' : 'tnt-ucl', kind: 'post',
    title: prime ? 'Champions League on Prime Video' : 'Champions League on TNT Sports', date: m.date, phase: 'after', at: 5, rel: 'ft',
    cast: [], segments: segs,
  });
}

// ---------- Match of the Day / Match of the Day 2 ----------
export function motd(ctx) {
  const { m, eco, stage } = ctx;
  if (eco.league.id !== 'pl' || m.comp !== 'league' || !m.played) return null;
  const wd = weekday(m.date);
  if (wd !== 6 && wd !== 0) return null;
  const q = quality(m);
  if (q === 'neutral' && stage < 3) return null;
  if (q === 'absent') return null;
  const c = { ...ctx, programId: 'bbc-motd', deskNames: {} };
  const host = c.rng.pick(['mark-chapman', 'kelly-cates', 'gabby-logan'].filter((p) => canAppear(p, 'broadcast')));
  const pundits = c.rng.sample(['alan-shearer', 'wayne-rooney', 'micah-richards'].filter((p) => canAppear(p, 'broadcast')), 2);
  if (!host) return null;
  const lines = [S(c, host, 'host', 'motd')];
  for (const p of pundits) {
    const voice = person(p).sim.voice;
    if (voice === 'striker') {
      if (m.goals.length) lines.push(S(c, p, 'technician', `att.${m.goals[0].type}`) || S(c, p, 'striker', 'good'));
      else lines.push(S(c, p, 'striker', q === 'poor' ? 'poor' : q === 'neutral' ? 'neutral' : 'good'));
    } else lines.push(S(c, p, 'enthusiast', q === 'poor' ? 'defend' : q === 'neutral' ? 'quiet' : 'good'));
  }
  return episode({
    id: `${ctx.bundleId}:motd`, program: 'bbc-motd', kind: 'highlights', title: wd === 6 ? 'Match of the Day' : 'Match of the Day 2',
    date: m.date, phase: 'after', at: 360, rel: 'ft', cast: [host, ...pundits], segments: [seg(`${ctx.v.fixture}`, 'analysis', lines, { graphics: highlightGraphic(m, c) })],
  });
}

// ---------- Monday Night Football ----------
export function mnf(ctx) {
  const { m, eco, stage, stories } = ctx;
  if (eco.league.id !== 'pl' || m.comp !== 'league' || !m.played) return null;
  const wd = weekday(m.date);
  const q = quality(m);
  if (q === 'absent') return null;
  // Live on a Monday evening; a bank-holiday Monday afternoon game is not Monday Night Football.
  const live = wd === 1 && isEvening(m);
  const weekend = wd === 5 || wd === 6 || wd === 0;
  if (!live && !(weekend && stage >= 3 && (q === 'big' || q === 'poor'))) return null;
  const host = canAppear('dave-jones', 'broadcast') ? 'dave-jones' : null;
  const nev = canAppear('gary-neville', 'broadcast') ? 'gary-neville' : null;
  const car = canAppear('jamie-carragher', 'broadcast') ? 'jamie-carragher' : null;
  if (!host || (!nev && !car)) return null;
  const c = { ...ctx, programId: 'sky-mnf', deskNames: { sk: firstName(car), en: firstName(nev) }, later: !live };
  const names = [nev, car].filter(Boolean).map(firstName).join(' and ');
  const lines = [live ? S(c, host, 'host', OPEN_KEY[q]) : say(host, `${names}, we have to talk about ${ctx.v.surname} from the weekend.`)];
  lines.push(S(c, nev, 'analyst', q === 'poor' ? 'poor' : q === 'neutral' ? 'neutral' : 'good'));
  lines.push(S(c, nev, 'analyst', 'role'));
  if (car) {
    if (q === 'poor') lines.push(S(c, car, 'skeptic', roleGroup(m.position) === 'def' ? 'defLens.poor' : 'poor'));
    else if (isTopOpponent(m)) lines.push(S(c, car, 'skeptic', 'grudging'));
    else lines.push(S(c, car, 'skeptic', q === 'neutral' ? 'neutral' : 'doubt'));
  }
  const date = live ? m.date : addDays(m.date, (8 - wd) % 7 || 7);
  return episode({
    id: `${ctx.bundleId}:mnf`, program: 'sky-mnf', kind: live ? 'live' : 'review', title: live ? 'Monday Night Football' : 'Monday Night Football: at the touchscreen',
    date, phase: live ? 'after' : 'next', at: live ? 20 : 2880, rel: 'ft', cast: [host, nev, car].filter(Boolean),
    segments: [seg('At the touchscreen', 'analysis', lines, { graphics: highlightGraphic(m, c), touchscreen: true })],
  });
}

// ---------- ESPN FC ----------
export function espnFc(ctx) {
  const { m, stage, eco, ci } = ctx;
  if (!m.played) return null;
  const q = quality(m);
  if (q === 'absent') return null;
  const us = eco.nation.id === 'US';
  if (ci.isIntl && !us) return null;
  // A club friendly is not a studio debate.
  if (m.comp === 'friendly') return null;
  if (!((stage >= 3 && (q === 'big' || q === 'poor')) || (us && stage >= 2 && q !== 'neutral'))) return null;
  const host = canAppear('dan-thomas', 'broadcast') ? 'dan-thomas' : null;
  if (!host) return null;
  const sk = canAppear('craig-burley', 'broadcast') ? 'craig-burley' : null;
  const en = canAppear('julien-laurens', 'broadcast') ? 'julien-laurens' : null;
  // The show airs the day after the game.
  const c = { ...ctx, programId: 'espn-fc', deskNames: { sk: sk ? firstName(sk) : '', en: en ? firstName(en) : '' }, later: true };
  const third = roleGroup(m.position) === 'gk' && canAppear('shaka-hislop', 'broadcast') ? 'shaka-hislop' : c.rng.pick(['steve-nicol', 'gab-marcotti'].filter((p) => canAppear(p, 'broadcast')));
  const lines = [say(host, q === 'poor' ? `${ctx.v.surname} had a game to forget against ${ctx.v.opp}: ${ctx.v.statLine}. Is this a blip?` : `Let us talk about ${ctx.v.surname}: ${ctx.v.perfLine} against ${ctx.v.opp}.`)];
  lines.push(S(c, en, 'enthusiast', q === 'poor' ? 'defend' : 'good'));
  lines.push(S(c, sk, 'skeptic', q === 'poor' ? 'poor' : q === 'lossGood' ? 'lossGood' : isTopOpponent(m) ? 'grudging' : q === 'neutral' ? 'neutral' : 'doubt'));
  if (third) {
    const voice = person(third).sim.voice;
    if (voice === 'keeper') lines.push(S(c, third, 'keeper', q === 'poor' ? 'gkPoor' : 'gkGood'));
    else lines.push(S(c, third, 'analyst', q === 'poor' ? 'poor' : 'good'));
  }
  return episode({
    id: `${ctx.bundleId}:espnfc`, program: 'espn-fc', kind: 'review', title: `ESPN FC: ${ctx.v.fixture}`, date: addDays(m.date, 1), phase: 'next', at: 1320, rel: 'ft',
    cast: [host, en, sk, third].filter(Boolean), segments: [seg(`${ctx.v.surname}: the debate`, 'debate', lines)],
  });
}

// ---------- El Chiringuito (Spain) ----------
export function chiringuito(ctx) {
  const { m, eco, stage, club, ci } = ctx;
  if (eco.league.id !== 'laliga' || ci.isIntl || !m.played) return null;
  const q = quality(m);
  if (q === 'neutral' || q === 'absent') return null;
  // A promising player at one of the giants makes the table on a big night or a bad one; from the
  // breakout stage on, on any night with something to argue about.
  if (stage < 3 && !(club.tier === 'giant' && stage >= 2 && (q === 'big' || q === 'poor' || m.motm))) return null;
  if (!canAppear('josep-pedrerol', 'broadcast')) return null;
  // The show runs Sunday to Thursday, late: a Friday or Saturday game waits for Sunday.
  const wd = weekday(m.date);
  const date = [1, 2, 3, 4, 0].includes(wd) ? m.date : addDays(m.date, (7 - wd) % 7);
  const home = club.id === 'barcelona' ? 'Barcelona' : club.id === 'real-madrid' ? 'Real Madrid' : club.short;
  // The other side of the table: a Barcelona supporter for a Real Madrid player, a Real Madrid
  // supporter for everyone else.
  const rivalId = club.id === 'real-madrid' ? 'barcelona' : 'real-madrid';
  const rivalName = club.id === 'real-madrid' ? 'Barcelona' : 'Real Madrid';
  const P1 = { fictional: `Panellist (${home} supporter)` };
  const P2 = { fictional: `Panellist (${rivalName} supporter)` };
  const P3 = { fictional: 'Panellist (neutral)' };
  const bigGame = club.id === 'barcelona' || club.id === 'real-madrid' ? 'a Clásico' : club.id === 'atletico' ? 'a Madrid derby' : 'a big game';
  // Lines that belittle the opponent make no sense when the opponent is the rival in the chair.
  const rivalOpp = findClubByName(m.opponent)?.id === rivalId;
  // Earlier shows about this player at this club: the rival has been at it before.
  const hist = ctx.mem.chir && ctx.mem.chir.club === club.id ? ctx.mem.chir : (ctx.mem.chir = { club: club.id, shows: [] });
  const panelDoubted = hist.shows.length >= 1;
  const panelWeeks = hist.shows.length >= 2 && daysBetween(hist.shows[0], date) >= 14;
  hist.shows.push(date);
  const c = { ...ctx, programId: 'el-chiringuito', deskNames: {}, later: date !== m.date, facts: { rivalOpp, panelDoubted, panelWeeks } };
  const pos = q !== 'poor';
  const line = (path) => L(c, 'chiringuito', path, { bigGame });
  const lines = [
    S(c, 'josep-pedrerol', 'debatehost', 'open'),
    say(P1, line(pos ? 'homePos' : 'homeNeg')),
    say(P2, line(pos ? 'rivalPos' : 'rivalNeg')),
    say(P1, line(pos ? 'homePos' : 'homeNeg')),
    say(P3, line('neutral')),
  ];
  return episode({
    id: `${ctx.bundleId}:chiringuito`, program: 'el-chiringuito', kind: 'debate', title: `El Chiringuito: ${ctx.v.fixture}`, date, phase: date === m.date ? 'after' : 'next', at: date === m.date ? 150 : 2000, rel: 'ft',
    cast: ['josep-pedrerol'], translated: 'Translated from Spanish.',
    fictionalNote: 'The 2026-27 panel is not confirmed, so panellists are fictional and described only by allegiance.',
    segments: [seg('El debate', 'debate', lines)],
  });
}

// ---------- Events: Sky Sports News, Calciomercato ----------
export function eventBroadcasts(ctx) {
  const { e, v, rng, used } = ctx;
  const out = [];
  const clubs = [e.to, e.club, ctx.fromClub].filter(Boolean);
  const touchesPL = clubs.some((c) => c.league === 'pl');
  const touchesSerieA = clubs.some((c) => c.league === 'seriea');
  const c = { ...ctx, deskNames: {}, used: used || new Map() };
  const transferLine = e.type === 'transfer'
    ? `${v.surname} has completed ${e.loan ? 'a loan move' : 'a move'} to ${e.to.name}${e.fee ? `, a deal worth ${e.fee}` : ''}`
    : e.type === 'bid' && e.status !== 'interest' && e.club
      ? `${e.club.name} ${e.status === 'bid' ? 'have made a bid for' : e.status === 'rejected' ? 'have had a bid rejected for' : 'have had a bid accepted for'} ${v.surname}`
      : null;
  if (!transferLine) return out;
  // "The story we have been following" only when an earlier logged bid involved the same club.
  const storyClub = e.type === 'transfer' ? e.to : e.club;
  const followUp = (ctx.priorEvents || []).some((p) => p.type === 'bid' && p.club && p.club.id === storyClub.id);
  if (touchesPL) {
    const rep = rng.pick(['kaveh-solhekol', 'dharmesh-sheth', 'rob-dorsett'].filter((p) => canAppear(p, 'broadcast')));
    if (rep) {
      out.push(episode({
        id: `${ctx.bundleId}:ssn`, program: 'sky-sports-news', kind: 'news', title: `Sky Sports News: ${e.type === 'transfer' ? 'transfer news' : 'transfer talk'}`, date: e.date, phase: 'event', at: 0, cast: [rep],
        segments: [seg('Breaking', 'news', [say(rep, L({ ...c, v: { ...v, transferLine } }, 'newsreporter', followUp ? 'transferFollowUp' : 'transfer'))])],
      }));
    }
  }
  const month = Number(e.date.slice(5, 7));
  const inWindow = month === 7 || month === 8 || month === 1;
  if (touchesSerieA && inWindow && canAppear('gianluca-di-marzio', 'broadcast')) {
    out.push(episode({
      id: `${ctx.bundleId}:calciomercato`, program: 'calciomercato-loriginale', kind: 'news', title: `Calciomercato - L'Originale: ${v.surname}`, date: e.date, phase: 'event', at: 0,
      cast: ['gianluca-di-marzio'], translated: 'Translated from Italian.',
      segments: [seg('Trattative', 'news', [say('gianluca-di-marzio', `Tonight's news: ${transferLine}. ${e.type === 'transfer' ? 'The deal is done.' : 'We will follow every step.'}`)])],
    }));
  }
  return out;
}
