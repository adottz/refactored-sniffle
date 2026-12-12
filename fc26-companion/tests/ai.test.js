// The parts of the companion that ask Claude: reading post-match screenshots into the match form,
// and live interviews answered in the player's own words. Claude is never called here: these
// tests check what would be sent, how an answer is taken in, and what the coverage makes of it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  screenshotPrompt, applyReading, mapCompetition, minuteText, interviewFacts, interviewRules, interviewTurns,
  cleanQuestion, spareQuestion, spareAsk, wrapPrompt, liveRecord, LIVE_PLAN, planFor, parseLiveReply, liveAskers, askerName,
  OFFICER_LINE, FICTIONAL_PRESS,
} from '../src/engine/ai.js';
import { normalizeLive, saveLive, removeLive, applyAnswer, LIVE_TONES } from '../src/engine/interviews.js';
import { PLAYER_STATS, TEAM_STATS } from '../src/engine/stats.js';
import { REG } from '../src/engine/registry.js';
import { migrate } from '../src/engine/career.js';
import { sample, variant, world, preview } from './helpers.js';

const state = () => migrate(sample());
const draft = (x = {}) => ({ date: '2026-10-21', comp: 'league', home: '1', score0: '0', score1: '0', played: true, started: true, minutes: '90', goals: [], assists: [], ...x });

// ---------- screenshots ----------

test('the screenshot prompt names the player, the side to look for and every number to read', () => {
  const p = screenshotPrompt(state(), '2026-10-21', 'ucl');
  assert.ok(p.includes('Adrián Peralta, shirt number 19, a striker'), p);
  assert.ok(p.includes('"Borussia Dortmund" or "Dortmund"'), 'the club as the game shows it');
  assert.ok(p.includes('the Dominican Republic'), 'the national team, for international games');
  assert.ok(/never guess/i.test(p), 'told never to guess');
  for (const s of [...PLAYER_STATS, ...TEAM_STATS]) assert.ok(p.includes(`${s.id} = `), `asks for ${s.id}`);
  // After the move to Madrid the side to look for is Real Madrid.
  assert.ok(screenshotPrompt(state(), '2027-09-19', 'league').includes('"Real Madrid"'));
  assert.ok(screenshotPrompt(state(), '2027-10-12', 'intl-comp').includes('This was an international: the player\'s side is the Dominican Republic.'));
});

test('competitions on screen map to the form\'s competitions', () => {
  const cases = {
    'UEFA Champions League': 'ucl', 'UEFA Europa League': 'uel', 'UEFA Conference League': 'uecl', 'Premier League': 'league', LALIGA: 'league',
    'LaLiga EA SPORTS': 'league', Bundesliga: 'league', 'Serie A Enilive': 'league', 'Ligue 1 McDonald\'s': 'league', 'Sky Bet Championship': 'league',
    'Emirates FA Cup': 'cup', 'Copa del Rey': 'cup', 'DFB-Pokal': 'cup', 'Coppa Italia': 'cup', 'Coupe de France': 'cup', 'Carabao Cup': 'cup',
    'International Friendly': 'intl-friendly', 'FIFA World Cup': 'world-cup', 'UEFA Nations League': 'intl-comp', 'World Cup Qualifiers': 'world-cup',
    'European Championship': 'intl-tournament', 'Club Friendly': 'friendly', 'Pre-season friendly': 'friendly',
  };
  for (const [shown, id] of Object.entries(cases)) assert.equal(mapCompetition(shown), id, shown);
  for (const x of [null, '', 42, 'Kick-off', 'Match Facts']) assert.equal(mapCompetition(x), null, String(x));
});

test('minutes are read as the game shows them', () => {
  assert.equal(minuteText('23'), '23');
  assert.equal(minuteText(67), '67');
  assert.equal(minuteText("90+2'"), '90+2');
  assert.equal(minuteText('45 + 1'), '45+1');
  assert.equal(minuteText('12 min'), '12');
  for (const bad of [null, '', true, 'HT', '0', '150', '12.5']) assert.equal(minuteText(bad), '', String(bad));
});

const reading = (x = {}) => ({
  fc: true, home: 'Borussia Dortmund', away: 'Inter', playerSide: null, score: [3, 1], halfTime: [1, 1], penalties: null, competition: 'UEFA Champions League',
  player: {
    found: true, rating: 9.4, minutes: 90, started: true,
    goals: [{ minute: '12', penalty: false, assist: 'Brandt' }, { minute: "47'", penalty: false, assist: null }, { minute: '81', penalty: true }],
    assists: [], shots: 6, saves: null, yellow: 0, red: false, motm: true,
    shotsOnTarget: 5, passes: 31, passAccuracy: '87%', distance: '10,8', dribbleSuccess: 140,
  },
  team: { possession: [58, 42], shots: [14, 6], shotsOnTarget: [7, 2] },
  other: [{ label: 'Crosses', value: '3' }, { label: 'crosses', value: '9' }, { label: 'Blocks', value: '' }],
  unclear: null,
  ...x,
});

test('a reading fills the form from the player\'s side, keeps what was typed and lists what is left', () => {
  const before = draft({ goals: [{ min: '47', type: 'long-range', assist: '' }] });
  const { draft: d, filled, missing, warnings } = applyReading(reading(), state(), before);
  assert.equal(d.opponent, 'Inter');
  assert.equal(d.home, '1');
  assert.deepEqual([d.score0, d.score1, d.ht0, d.ht1], ['3', '1', '1', '1']);
  assert.equal(d.comp, 'ucl');
  assert.equal(d.rating, '9.4');
  assert.equal(d.minutes, '90');
  assert.equal(d.motm, true);
  assert.equal(d.shots, '6');
  assert.deepEqual(d.goals, [
    { min: '12', type: 'other', assist: 'Brandt' },
    { min: '47', type: 'long-range', assist: '' },
    { min: '81', type: 'penalty', assist: '' },
  ], 'a goal typed in before keeps its type; a penalty is marked');
  assert.deepEqual(d.stats, { shotsOnTarget: '5', passes: '31', passAccuracy: '87', distance: '10.8' }, 'a percentage over 100 is dropped');
  assert.deepEqual(d.team, { possession: ['58', '42'], shots: ['14', '6'], shotsOnTarget: ['7', '2'] });
  assert.deepEqual(d.extra, [{ label: 'Crosses', value: '3' }]);
  assert.deepEqual(filled, ['Competition', 'Opponent', 'Venue', 'Score', 'Half-time score', 'Match rating', 'Minutes', 'Started', 'Your goals (3)', 'No assists', 'Shots', 'Player of the Match', 'Your numbers (4)', 'Match facts (3)', 'Other numbers (1)']);
  assert.ok(missing[0].startsWith('The date'), 'the screens never show the date');
  assert.ok(missing.includes('The stage, such as Round of 16'));
  assert.ok(missing.includes('How each goal was scored (header, volley...)'));
  assert.deepEqual(warnings, []);
  assert.equal(before.goals[0].type, 'long-range', 'the draft passed in is not changed');
});

test('an away game is turned round so the form reads your side first', () => {
  const r = reading({ home: 'Inter', away: 'BVB', score: [1, 3], halfTime: [1, 1], team: { possession: [42, 58], shots: [6, 14] } });
  const { draft: d } = applyReading(r, state(), draft());
  assert.equal(d.opponent, 'Inter');
  assert.equal(d.home, '0');
  assert.deepEqual([d.score0, d.score1], ['3', '1']);
  assert.deepEqual(d.team, { possession: ['58', '42'], shots: ['14', '6'] });
});

test('the names on screen outrank a wrong guess at the player\'s side', () => {
  const { draft: d } = applyReading(reading({ home: 'Inter', away: 'Dortmund', playerSide: 'home', score: [1, 3] }), state(), draft());
  assert.equal(d.home, '0');
  assert.deepEqual([d.score0, d.score1], ['3', '1']);
});

test('when the player\'s side cannot be told, the result is left alone and the form says why', () => {
  const { draft: d, warnings, filled } = applyReading(reading({ home: 'Team A', away: 'Team B' }), state(), draft({ opponent: 'Mainz' }));
  assert.equal(d.opponent, 'Mainz');
  assert.deepEqual([d.score0, d.score1], ['0', '0']);
  assert.ok(!('team' in d), 'team facts need a side');
  assert.ok(warnings[0].startsWith('Could not tell which side was yours in Team A v Team B'), warnings.join(' | '));
  assert.ok(filled.includes('Match rating'), 'the player\'s own numbers still count');
});

test('a reading that is not of FC screens, or misses the player, says so', () => {
  const notFc = applyReading({ fc: false, home: null, away: null }, state(), draft());
  assert.ok(notFc.warnings[0].includes('did not recognise'));
  const noPlayer = applyReading(reading({ player: { found: false, rating: 7 } }), state(), draft());
  assert.ok(noPlayer.warnings.some((w) => w.startsWith('Your own numbers were not in these screenshots')));
  assert.ok(!('stats' in noPlayer.draft) && noPlayer.draft.rating === undefined);
  const noted = applyReading(reading({ unclear: 'The second screen is blurred.' }), state(), draft());
  assert.ok(noted.warnings.includes('Claude noted: The second screen is blurred.'));
});

test('an international is read with countries, not clubs', () => {
  const r = reading({ home: 'Dominican Republic', away: 'Panama', competition: 'FIFA World Cup Qualifiers', score: [1, 1], halfTime: null, team: null, other: [] });
  const { draft: d } = applyReading(r, state(), draft({ date: '2027-10-12', comp: 'intl-comp' }));
  assert.equal(d.comp, 'world-cup', 'World Cup qualifiers are read as the World Cup');
  assert.equal(d.opponent, 'Panama');
  assert.equal(d.home, '1');
});

test('anything Claude might send back is taken in without breaking the form', () => {
  for (const junk of [null, undefined, 'text', 42, [], { player: 'yes' }, { player: [] }, { score: 'two-one', home: 5 }, { player: { goals: 'two', assists: [null, 7, { minute: {} }], rating: 'great', minutes: 500 } }, { team: [], other: {} }]) {
    const out = applyReading(junk, state(), draft());
    assert.ok(Array.isArray(out.missing) && out.missing.length, JSON.stringify(junk));
    assert.ok(Array.isArray(out.filled) && Array.isArray(out.warnings));
    assert.equal(typeof out.draft, 'object');
  }
  const odd = applyReading({ player: { found: true, goals: [null, '30'], assists: [7, { minute: {} }], rating: 'great', minutes: 500 } }, state(), draft()).draft;
  assert.deepEqual(odd.goals.map((g) => g.min), ['', '30']);
  assert.deepEqual(odd.assists.map((a) => a.min), ['7', '']);
  assert.equal(odd.rating, undefined);
  assert.equal(odd.minutes, '90', 'a minutes figure out of range is ignored');
});

// ---------- live interviews ----------

const ctxOf = (w, b, pre = false) => ({ m: b.match, v: b.vars, stories: pre ? b.preStories : b.stories, playerClub: b.playerClub, history: w.state.matches, events: w.state.events });

test('the interviewer is told the game, the player\'s night and the storylines, and nothing about real people', () => {
  const w = world(sample());
  const b = w.bundles.find((x) => x.id === 'm06');
  const iv = b.interviews.find((i) => i.kind === 'superflash');
  const facts = interviewFacts(w.state, ctxOf(w, b), iv);
  assert.ok(facts.includes('Game: Inter 1-3 Dortmund (away), UEFA Champions League, League phase, on 2026-10-21, an evening game.'), facts);
  assert.ok(facts.includes('Result: the player\'s side won 3-1'), facts);
  assert.ok(facts.includes("scored 3 (12' one-on-one; 47' long-range; 81' penalty)"), facts);
  assert.ok(facts.includes('The player scored a hat-trick.'));
  assert.ok(facts.includes('Season so far, including this game: 5 goals and 1 assist in 6 games.'));
  const people = [...REG.people.values()].map((p) => p.name);
  const rules = interviewRules(w.state, ctxOf(w, b), iv);
  for (const name of people) assert.ok(!rules.includes(name), `${name} is named in the briefing`);
  assert.ok(rules.includes('never fewer than 2 or more than 6'), 'a super-flash interview is short');
  assert.ok(!rules.includes('[TABLOID]'), 'one interviewer, so no tags');
  assert.ok(/rumour, an exclusive/.test(rules) && /never accuse anyone/.test(rules));
});

test('a press conference before the game knows nothing about the result', () => {
  const s = variant((x) => { x.choices['m12:presser'] = { answers: {} }; });
  const w = world(s);
  const b = w.bundles.find((x) => x.id === 'm12');
  const iv = b.interviews.find((i) => i.kind === 'presser');
  assert.ok(iv, 'the press conference is on');
  const facts = interviewFacts(w.state, ctxOf(w, b, true), iv);
  assert.ok(facts.includes('Next game: Dortmund v Bayern (at home), UEFA Champions League, Round of 16, on 2027-03-10. It has not been played yet, so there is no result.'), facts);
  assert.ok(!/Result:|scored 3|9\.6|Player of the Match|hat-trick/.test(facts), facts);
  assert.ok(facts.includes('Recent results, oldest first:'), facts);
  assert.ok(interviewRules(w.state, ctxOf(w, b, true), iv).includes('never about a result'));
  assert.equal(LIVE_PLAN.presser.min, 4);
});

test('an afternoon game is "today" in the questions', () => {
  const w = world(sample());
  const b = w.bundles.find((x) => x.id === 'm01');
  const iv = b.interviews[0];
  assert.ok(interviewRules(w.state, ctxOf(w, b), iv).includes('say "today", never "tonight"'));
  const ev = w.bundles.find((x) => x.id === 'm06');
  assert.ok(!interviewRules(w.state, ctxOf(w, ev), ev.interviews[0]).includes('never "tonight"'));
});

test('each call carries the briefing and the interview so far, ending on the player\'s turn', () => {
  const w = world(sample());
  const b = w.bundles.find((x) => x.id === 'm06');
  const iv = b.interviews.find((i) => i.kind === 'mixed');
  const first = interviewTurns(w.state, ctxOf(w, b), iv, []);
  assert.equal(first.length, 1);
  assert.ok(first[0].content.endsWith('Ask your first question.'));
  const turns = [{ q: 'How did that feel?', a: 'Unreal.', by: 'PRESS' }, { q: 'And the penalty?', a: 'Picked my spot.', by: 'TABLOID' }];
  const later = interviewTurns(w.state, ctxOf(w, b), iv, turns);
  assert.deepEqual(later.map((t) => t.role), ['user', 'assistant', 'user', 'assistant', 'user']);
  assert.equal(later[1].content, '[PRESS] How did that feel?', 'the question goes back with who asked it');
  assert.equal(later[3].content, '[TABLOID] And the penalty?');
  assert.ok(later[2].content.startsWith('The player answers: Unreal.') && later[2].content.endsWith('Ask your next question.'));
  assert.ok(later[4].content.endsWith('Ask your next question.'), 'not yet the minimum, so it cannot end');
  // From the minimum on, the interviewer may end it; the last question is announced.
  const more = (n) => Array.from({ length: n }, (_, i) => ({ q: `Q${i}?`, a: `A${i}.`, by: 'PRESS' }));
  const atMin = interviewTurns(w.state, ctxOf(w, b), iv, more(planFor(iv).min));
  assert.ok(atMin.at(-1).content.endsWith('Ask your next question, or reply END: if the interview has run its course.'));
  const nearMax = interviewTurns(w.state, ctxOf(w, b), iv, more(planFor(iv).max - 1));
  assert.ok(nearMax.at(-1).content.endsWith('Ask your last question.'));
});

test('the mixed zone has several reporters, with the awkward questions from fictional outlets only', () => {
  const w = world(sample());
  const b = w.bundles.find((x) => x.id === 'm06');
  const iv = b.interviews.find((i) => i.kind === 'mixed');
  assert.deepEqual(liveAskers(iv), ['PRESS', 'TABLOID', 'FUN']);
  const rules = interviewRules(w.state, ctxOf(w, b), iv);
  assert.ok(rules.includes('[TABLOID] for the reporter from The Late Whistle, a fictional tabloid'));
  assert.ok(rules.includes('[FUN] for the host of Big Game Pod, a fictional fan podcast'));
  assert.ok(rules.includes('OFFICER:') && rules.includes('never named'), 'the press officer is never named');
  for (const p of REG.people.values()) assert.ok(!rules.includes(p.name), `${p.name} is named in the briefing`);
  for (const o of REG.outlets.values()) assert.ok(o.name === iv.outletName || !rules.includes(`from ${o.name}`), `${o.name} would be asking the awkward questions`);
  assert.equal(askerName(iv, 'TABLOID'), 'The Late Whistle');
  assert.equal(askerName(iv, 'FUN'), 'Big Game Pod');
  assert.ok(Object.values(FICTIONAL_PRESS).every((x) => / fictional /.test(` ${x.what} `)));
});

test('a reply is read as a question with its asker, the end of the interview, or the press officer', () => {
  const mixed = { kind: 'mixed', questions: [] };
  const flash = { kind: 'flash', questions: [] };
  const panel = { kind: 'panel', panel: ['kate-scott', 'thierry-henry', 'jamie-carragher', 'micah-richards'], questions: [] };
  assert.deepEqual(parseLiveReply('[TABLOID] Was that celebration aimed at their fans?', mixed, 1), { type: 'question', q: 'Was that celebration aimed at their fans?', by: 'TABLOID' });
  assert.deepEqual(parseLiveReply('**[fun]** Pizza or pasta tonight?', mixed, 1), { type: 'question', q: 'Pizza or pasta tonight?', by: 'FUN' });
  assert.deepEqual(parseLiveReply('[SKY] What now?', mixed, 1), { type: 'question', q: 'What now?', by: 'PRESS' }, 'an unknown tag is the press');
  assert.deepEqual(parseLiveReply('What now?', mixed, 1), { type: 'question', q: 'What now?', by: 'PRESS' });
  assert.deepEqual(parseLiveReply('[PRESS] What now?', flash, 1), { type: 'question', q: 'What now?' }, 'one interviewer: no tag kept');
  assert.deepEqual(parseLiveReply('[MICAH] Ha! Who is your favourite on this desk?', panel, 2), { type: 'question', q: 'Ha! Who is your favourite on this desk?', by: 'MICAH' });
  assert.deepEqual(parseLiveReply('[PETER] Big night?', panel, 2), { type: 'question', q: 'Big night?', by: 'KATE' }, 'not on the desk tonight');
  // The end: only once the interview has its minimum of answers.
  assert.deepEqual(parseLiveReply('END: Thanks for your time.', mixed, 2), { type: 'invalid' });
  assert.deepEqual(parseLiveReply('END: Thanks for your time.', mixed, 3), { type: 'end', line: 'Thanks for your time.', by: 'PRESS' });
  assert.deepEqual(parseLiveReply('end - "Cheers."', flash, 3), { type: 'end', line: 'Cheers.' });
  assert.deepEqual(parseLiveReply('END: [KATE] Thank you for joining us.', panel, 4), { type: 'end', line: 'Thank you for joining us.', by: 'KATE' });
  // The press officer: after an answer, never on the desk; off-limits words are dropped.
  assert.deepEqual(parseLiveReply('OFFICER: That is enough, thank you.', mixed, 1), { type: 'officer', line: 'That is enough, thank you.' });
  assert.deepEqual(parseLiveReply('OFFICER: Sources say otherwise.', mixed, 1), { type: 'officer', line: OFFICER_LINE });
  assert.deepEqual(parseLiveReply('OFFICER: Enough.', mixed, 0), { type: 'invalid' });
  assert.deepEqual(parseLiveReply('OFFICER: Enough.', panel, 3), { type: 'invalid' });
  assert.deepEqual(parseLiveReply('[TABLOID] Sources say you want out. True?', mixed, 1), { type: 'invalid' });
  assert.deepEqual(parseLiveReply('', mixed, 1), { type: 'invalid' });
});

test('a question is shown only as a plain question, and never with a rumour, a source or an accusation', () => {
  assert.equal(cleanQuestion('  "What did you feel when the third one went in?"  '), 'What did you feel when the third one went in?');
  assert.equal(cleanQuestion('Reporter: How tired are you?'), 'How tired are you?');
  assert.equal(cleanQuestion('**Q1:** Where does this rank for you?'), 'Where does this rank for you?');
  for (const bad of [
    'Sources tell me Real Madrid have called your agent. True?', 'There are rumours of a rift with the coach. Comment?', 'Is it true, as reported exclusively, that you want out?',
    'I have heard you were unhappy at half-time. Were you?', 'Off the record, how bad is the dressing room?', 'What about the allegations against your teammate?',
    'Word is the club wants to sell you. Any truth in it?', 'Insiders say you fell out with the captain. Did you?', '', '   ',
  ]) assert.equal(cleanQuestion(bad), null, bad);
  const long = `${'You have had quite a season so far, with goals in big games and a lot of attention, '.repeat(2)}so how do you keep your feet on the ground? And what comes next for you after this season, with everything going on around the club and the squad?`;
  assert.ok(long.length > 280);
  assert.ok(cleanQuestion(long).endsWith('feet on the ground?'), 'cut after the first whole question');
  assert.equal(cleanQuestion('x'.repeat(400)), null, 'too long with nowhere to cut');
});

test('a question that cannot be used is replaced by the interview\'s own', () => {
  const iv = { kind: 'mixed', questions: [{ id: 'mz-stop', gate: true, text: 'Do you stop?' }, { id: 'a', text: 'Planned one?' }] };
  assert.equal(spareQuestion(iv, 0), 'Planned one?');
  assert.equal(spareQuestion(iv, 0, ['Planned one?']), 'How would you sum up your own game?');
  assert.equal(spareQuestion({ kind: 'presser', questions: [] }, 1), 'What do you expect from the opponent?');
  assert.deepEqual(spareAsk(iv, 0), { q: 'Planned one?', by: 'PRESS' }, 'in the mixed zone the press asks it');
  assert.deepEqual(spareAsk({ kind: 'flash', questions: [] }, 0), { q: 'How would you sum up your own game?' });
  const panel = { kind: 'panel', panel: ['kate-scott', 'thierry-henry', 'micah-richards'], questions: [{ id: 'f', text: 'Who is your favourite?', by: 'MICAH', options: [{ tone: 'pick' }] }, { id: 'o', text: 'How are you?', by: 'KATE', options: [{ tone: 'honest' }] }] };
  assert.deepEqual(spareAsk(panel, 0), { q: 'How are you?', by: 'KATE' }, 'the favourite question is not reused as a spare');
  assert.deepEqual(spareAsk(panel, 0, ['How are you?']), { q: 'What will you remember most about tonight?', by: 'KATE' });
  assert.ok(!spareAsk(panel, 3, ['How are you?']).q.includes('improve'), 'Jamie is not on this desk, so not his spare');
});

test('the wrap-up reads every answer, and the saved record keeps the player\'s words', () => {
  const turns = [{ q: 'Q one?', a: 'i rlly enjoyed it ngl' }, { q: 'Q two?', a: '   ' }, { q: 'Q three?', a: 'We go again.' }];
  const p = wrapPrompt(turns);
  assert.ok(p.includes('1. Q: Q one?\n   A: i rlly enjoyed it ngl'));
  assert.ok(p.includes('2. Q: Q three?'), 'an empty answer is not sent');
  for (const t of LIVE_TONES) assert.ok(p.includes(t));
  const rec = liveRecord(turns, { answers: [{ tone: 'honest', quote: 'I really enjoyed it, not going to lie.' }, { tone: 'smug', quote: 7 }] }, '2026-12-12T10:00');
  assert.deepEqual(rec.turns, [
    { q: 'Q one?', a: 'i rlly enjoyed it ngl', tone: 'honest', quote: 'I really enjoyed it, not going to lie.' },
    { q: 'Q three?', a: 'We go again.', tone: null, quote: 'We go again.' },
  ], 'an unknown tone has no effect; a missing quote is the answer as typed');
  assert.deepEqual(liveRecord(turns, null, 'x').turns.map((t) => t.tone), [null, null], 'a failed wrap-up still saves the answers');
});

test('a saved live interview is checked when it is read', () => {
  assert.equal(normalizeLive(null), null);
  assert.equal(normalizeLive({ turns: 'yes' }), null);
  assert.equal(normalizeLive({ turns: [{ q: '', a: 'x' }] }), null);
  const n = normalizeLive({ at: 5, turns: Array.from({ length: 20 }, (_, i) => ({ q: `Q${i}`, a: `A${i}`, tone: i % 2 ? 'fiery' : 'shouty', quote: i === 3 ? '' : undefined })) });
  assert.equal(n.turns.length, 16, 'at most 16 questions are kept');
  assert.deepEqual(n.turns.slice(0, 4).map((t) => [t.tone, t.quote]), [[null, 'A0'], ['fiery', 'A1'], [null, 'A2'], ['fiery', '']]);
  assert.equal(n.at, '5');
  // Who asked, how loud, what about: only known values.
  const x = normalizeLive({ turns: [{ q: 'Q', a: 'A', by: 'TABLOID', heat: 3, topics: ['referee', 'aliens', 'referee', 'fans'], funny: 'yes' }, { q: 'Q2', a: 'A2', by: 'tabloid!', heat: 7 }] });
  assert.deepEqual(x.turns[0], { q: 'Q', a: 'A', tone: null, quote: 'A', by: 'TABLOID', heat: 3, topics: ['referee', 'fans'] });
  assert.deepEqual(x.turns[1], { q: 'Q2', a: 'A2', tone: null, quote: 'A2' });
  // How it ended; a walk-out before any answer is kept, nothing else without answers is.
  const w = normalizeLive({ at: 'x', turns: [], end: { how: 'walkout', q: 'Do you even care?', by: 'TABLOID', rated: 'provocative' } });
  assert.deepEqual(w, { at: 'x', turns: [], end: { how: 'walkout', by: 'TABLOID', q: 'Do you even care?', rated: 'provocative' } });
  assert.equal(normalizeLive({ turns: [], end: { how: 'natural' } }), null);
  assert.equal(normalizeLive({ turns: [{ q: 'Q', a: 'A' }], end: { how: 'teleport' } }).end, undefined);
  assert.equal(normalizeLive({ turns: [{ q: 'Q', a: 'A' }], pick: 'MICAH' }).pick, 'MICAH');
  assert.equal(normalizeLive({ turns: [{ q: 'Q', a: 'A' }], pick: 'MUM' }).pick, undefined);
});

const LIVE = (tone, quote = 'We deserved that, and I told the lads it is only the start.') => ({
  at: '2026-12-12T10:00', turns: [
    { q: 'Three goals tonight: which one meant most?', a: 'the first one obviously', tone: 'honest', quote: 'The first one, obviously.' },
    { q: 'What did the coach say at half-time?', a: quote || 'something the papers would not print', tone, quote },
  ],
});

test('answers in the player\'s own words count like picked answers: quoted, toned and capped', () => {
  const base = sample();
  const s = saveLive(base, 'm06:superflash', LIVE('fiery'));
  assert.ok(s.choices['m06:superflash'].live, 'saved');
  assert.deepEqual(s.choices['m06:superflash'].answers, base.choices['m06:superflash']?.answers || {}, 'the set answers are kept underneath');
  const w = world(s);
  const b = w.bundles.find((x) => x.id === 'm06');
  const iv = b.interviews.find((i) => i.id === 'm06:superflash');
  assert.equal(iv.status, 'answered');
  assert.ok(iv.live && iv.live.turns.length === 2);
  assert.ok(iv.note.includes('Claude wrote the questions live'));
  assert.deepEqual(iv.quotes, ['The first one, obviously.', 'We deserved that, and I told the lads it is only the start.']);
  assert.equal(iv.live.turns[0].a, 'the first one obviously', 'the answer as typed stays on the card');
  // The papers and the TV coverage use the player's own words.
  const all = JSON.stringify({ a: b.articles, e: b.episodes, s: b.social });
  assert.ok(all.includes('The first one, obviously'), 'quoted somewhere in the coverage');
  // Tone carries the same effects as a picked answer: a fiery answer adds controversy.
  const calm = world(saveLive(base, 'm06:superflash', LIVE('humble'))).bundles.find((x) => x.id === 'm06');
  assert.ok(iv.effects.controversy > 0 && !(calm.interviews.find((i) => i.id === 'm06:superflash').effects.controversy > 0));
  assert.ok(b.fameAfter.controversy > calm.fameAfter.controversy);
  // The same career gives the same world.
  assert.deepEqual(world(s).bundles.find((x) => x.id === 'm06').articles, b.articles);
});

test('an answer the wrap-up would not print stays on the card but is never quoted', () => {
  const s = saveLive(sample(), 'm06:superflash', LIVE('fiery', ''));
  const iv = world(s).bundles.find((x) => x.id === 'm06').interviews.find((i) => i.id === 'm06:superflash');
  assert.deepEqual(iv.quotes, ['The first one, obviously.']);
  assert.equal(iv.live.turns.length, 2);
  assert.equal(iv.effects.controversy, undefined, 'the unprinted answer has no effect');
});

test('removing live answers brings back the set answers, and picking one keeps the live answers', () => {
  const base = sample();
  const s = saveLive(base, 'm06:superflash', LIVE('fiery'));
  const back = removeLive(s, 'm06:superflash');
  assert.deepEqual(back.choices['m06:superflash'], base.choices['m06:superflash']);
  assert.equal(removeLive(base, 'm06:superflash'), base, 'nothing to remove, nothing changed');
  const none = removeLive(saveLive({ ...base, choices: {} }, 'm05:mixed', LIVE('team')), 'm05:mixed');
  assert.ok(!('m05:mixed' in none.choices), 'no empty entry is left behind');
  const kept = applyAnswer(s, 'm06:superflash', 'q', 'o');
  assert.ok(kept.choices['m06:superflash'].live, 'a stray tap does not wipe the live answers');
  assert.equal(saveLive(base, 'm06:superflash', { turns: [] }), base, 'an empty record is not saved');
});

test('a press conference for the next fixture can be answered live too', () => {
  const s = variant((x) => { x.choices['m17:presser'] = { answers: {} }; });
  const w = world(s);
  const pv = preview(w);
  assert.ok(pv.presser, 'the next fixture has a press conference');
  const ctx = { m: pv.match, v: pv.vars, stories: pv.stories, history: w.state.matches, events: w.state.events };
  const facts = interviewFacts(w.state, ctx, pv.presser);
  assert.ok(facts.includes('Next game: Real Madrid v Liverpool (at home), UEFA Champions League, League phase, on 2027-10-20 at 21:00.'), facts);
  const saved = saveLive(s, 'm17:presser', { at: 'x', turns: [{ q: 'Ready?', a: 'Always ready.', tone: 'confident', quote: 'Always ready.' }] });
  assert.equal(preview(world(saved)).presser.status, 'answered');
});
