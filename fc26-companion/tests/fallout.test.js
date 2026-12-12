// What the player's words set off (engine/fallout.js), and the UCL Today desk talking to the player.
// The world is rebuilt from a saved live interview, as the page does after the write-up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { saveLive, applyAnswer } from '../src/engine/interviews.js';
import { REG, canAppear } from '../src/engine/registry.js';
import { compInfo } from '../src/engine/career.js';
import { FALLOUT_CAP, falloutEffects, incidentsOf, talkFacts } from '../src/engine/fallout.js';
import { SIM, RUMOR } from '../src/engine/labels.js';
import { sample, world, preview } from './helpers.js';

const realNames = new Set([...REG.people.values()].flatMap((p) => [p.name, p.formerly].filter(Boolean)));
const live = (turns, end = null) => ({ at: '2026-12-12T10:00', turns, ...(end ? { end } : {}) });
const hot = (heat, topics, quote = 'The referee was a disgrace tonight.', extra = {}) => ({ q: 'Was it a penalty?', a: quote.toLowerCase(), tone: 'fiery', quote, heat, topics, by: 'TABLOID', ...extra });
const bundle = (w, id) => w.bundles.find((x) => x.id === id);
const fallout = (b) => [...b.social, ...b.articles].filter((x) => x.id.includes(':f:'));

test('a calm interview sets nothing off', () => {
  const base = world(sample());
  const w = world(saveLive(sample(), 'm06:mixed', live([{ q: 'How was it?', a: 'Good night.', tone: 'team', quote: 'Good night.', heat: 0, topics: ['game'] }])));
  const b = bundle(w, 'm06');
  assert.deepEqual(b.incidents, []);
  assert.deepEqual(b.notices, []);
  assert.equal(fallout(b).length, 0);
  assert.equal(bundle(base, 'm06').incidents.length, 0, 'set answers are left to the usual coverage');
});

test('an explosive answer about the referee blows up: posts, a back page, a charge, a media ban', () => {
  const base = world(sample());
  const w = world(saveLive(sample(), 'm06:mixed', live([hot(3, ['referee'])], { how: 'officer', line: 'That is enough for today.' })));
  const b = bundle(w, 'm06');
  assert.deepEqual(b.incidents.map((x) => [x.kind, x.heat]), [['answer', 3], ['officer', 1]]);
  // The world reacts: fictional accounts only, labelled; the quote as the wrap-up printed it.
  const posts = b.social.filter((p) => p.id.includes(':f:'));
  assert.ok(posts.length >= 6, `expected a storm of posts, got ${posts.length}`);
  for (const p of posts) {
    assert.ok(p.account.fictional, `${p.id} is not from a fictional account`);
    assert.ok(!realNames.has(p.account.name), `${p.id} is posted under a real name`);
    assert.equal(p.account.handle ?? null, null);
    assert.ok(p.labels.includes(SIM));
    for (const c of p.comments || []) assert.ok(!realNames.has(c.user));
  }
  assert.ok(posts.some((p) => p.text?.includes('"The referee was a disgrace tonight."')), 'the quote is relayed');
  assert.ok(posts.some((p) => p.platform === 'reddit') && posts.some((p) => p.platform === 'tiktok'));
  const tab = b.articles.find((a) => a.kind === 'tabloid');
  assert.ok(tab && tab.outletName === 'The Late Whistle' && tab.fictionalOutlet && tab.byline === null);
  assert.ok(tab.labels.includes(SIM) && /fictional tabloid/.test(tab.note));
  // What the club and the disciplinary side do: career simulation, nobody named.
  const kinds = b.notices.map((n) => n.kind);
  for (const k of ['officer', 'charge', 'ban']) assert.ok(kinds.includes(k), `no ${k} notice`);
  for (const n of b.notices) {
    assert.ok(n.labels.includes(SIM));
    for (const name of realNames) assert.ok(!n.text.includes(name), `${name} named in a notice`);
  }
  // The picture moves, more than the tone alone would, and within the caps.
  const b0 = bundle(base, 'm06');
  assert.ok(b.fameAfter.controversy > b0.fameAfter.controversy + 0.2);
  assert.ok(b.fameAfter.rep < b0.fameAfter.rep);
  assert.ok(b.fameAfter.followers.x > b0.fameAfter.followers.x, 'people follow a story');
  // The next club game: no mixed zone, a note saying why, and the reporters ask about it.
  const next = w.bundles.find((x) => x.kind === 'match' && x.date > b.date && !compInfo(x.match).isIntl);
  assert.ok(!next.interviews.some((i) => i.kind === 'mixed'), 'kept away from the written press');
  assert.ok(next.notices.some((n) => n.kind === 'served'));
  const asked = next.interviews.flatMap((i) => i.questions.map((q) => q.id));
  if (next.interviews.length) assert.ok(asked.some((id) => id.startsWith('falloutQuote')), `no question about it: ${asked}`);
  assert.ok(next.talkBefore.some((t) => t.includes('caused a stir')), 'Claude is told what people are talking about');
});

test('walking out on a tabloid question: news, but the fans understand', () => {
  const s = saveLive(sample(), 'm06:mixed', live([], { how: 'walkout', q: 'Do you even care about this club?', by: 'TABLOID', rated: 'provocative' }));
  const w = world(s);
  const b = bundle(w, 'm06');
  const iv = b.interviews.find((i) => i.id === 'm06:mixed');
  assert.equal(iv.status, 'walked');
  assert.deepEqual(iv.walkout, { q: 'Do you even care about this club?', by: 'TABLOID', rated: 'provocative', after: 0 });
  assert.deepEqual(b.incidents.map((x) => [x.kind, x.heat, x.rated]), [['walkout', 1, 'provocative']]);
  const relay = b.social.find((p) => p.id.endsWith(':f:relay'));
  assert.match(relay.text, /walked out of .* interview in the mixed zone after a question from The Late Whistle\. The question: "Do you even care about this club\?"/);
  assert.ok(b.articles.some((a) => a.kind === 'tabloid' && /Our reporter had asked/.test(a.body.join(' '))));
  // Not the old "walked through the mixed zone" story: this one has its own.
  assert.ok(!b.social.some((p) => p.id.endsWith(':s:walk-agg')));
  assert.ok(!b.articles.some((a) => a.body.join(' ').includes('walked through the mixed zone without stopping')));
  // A walk-out on a fair question is worse.
  const fair = world(saveLive(sample(), 'm06:mixed', live([], { how: 'walkout', q: 'How did you feel?', by: 'PRESS', rated: 'fair' })));
  const bf = bundle(fair, 'm06');
  assert.ok(bf.notices.some((n) => n.kind === 'warning'));
  assert.ok(bf.fameAfter.sentiment < b.fameAfter.sentiment);
});

test('each topic brings its own consequence', () => {
  const notices = (topic) => bundle(world(saveLive(sample(), 'm06:mixed', live([hot(2, [topic], 'Something strong.')]))), 'm06').notices.map((n) => n.kind);
  assert.ok(notices('coach').includes('fine'));
  assert.ok(notices('fans').includes('apology'));
  assert.ok(notices('transfer').includes('unsettled'));
  assert.ok(!notices('pundits').length, 'hitting back at the pundits is only talk');
  // Transfer talk sets off the rumour accounts, labelled as rumour, fictional only.
  const b = bundle(world(saveLive(sample(), 'm06:mixed', live([hot(2, ['transfer'], 'Maybe it is time for a new challenge.')]))), 'm06');
  const itk = b.social.find((p) => p.id.endsWith(':f:itk'));
  assert.ok(itk && itk.labels.includes(RUMOR) && itk.account.fictional);
});

test('a joke that lands is enjoyed', () => {
  const funny = falloutEffects([{ kind: 'answer', heat: 1, topics: ['silly'], funny: true }]);
  const bold = falloutEffects([{ kind: 'answer', heat: 1, topics: ['self'], funny: false }]);
  assert.ok(funny.sentiment > 0 && !(bold.sentiment > 0));
});

test('however much is said, one game moves the picture only so far', () => {
  const many = Array.from({ length: 12 }, () => ({ kind: 'answer', heat: 3, topics: ['fans', 'referee'], funny: false }));
  const eff = falloutEffects([...many, { kind: 'walkout', heat: 2, rated: 'fair' }, { kind: 'reply', heat: 3, topics: [] }], { x: 1000, tiktok: 1000 });
  for (const [k, [lo, hi]] of Object.entries(FALLOUT_CAP)) assert.ok(eff[k] >= lo && eff[k] <= hi, `${k} ${eff[k]}`);
  assert.equal(eff.sentiment, FALLOUT_CAP.sentiment[0]);
});

test('heated replies on social media count too', () => {
  const s = { ...sample(), replies: [{ id: 'r1', ref: 'm06', post: 'm06:s:fan-ft-0', to: null, text: 'Stop crying, you never support us anyway', at: '2026-10-21T23:00', tone: 'rude', heat: 3, topic: 'fans' }] };
  const b = bundle(world(s), 'm06');
  assert.deepEqual(b.incidents.map((x) => [x.kind, x.heat]), [['reply', 3]]);
  assert.ok(b.notices.some((n) => n.kind === 'apology'));
  assert.ok(b.notices.some((n) => n.kind === 'warning' && /social media/.test(n.text)));
  assert.match(b.social.find((p) => p.id.endsWith(':f:relay')).text, /arguing with fans in the replies/);
  assert.deepEqual(incidentsOf([], [{ id: 'r2', heat: 1, text: 'cheers' }]), [], 'a friendly reply is no incident');
});

test('reporters remember: what was said comes up in plain words', () => {
  const t = talkFacts([
    { date: '2026-10-21', opp: 'Inter', kind: 'walkout', ivKind: 'mixed', heat: 1, topics: [], quote: '' },
    { date: '2026-10-21', opp: 'Inter', kind: 'answer', ivKind: 'mixed', heat: 3, topics: ['referee'], quote: 'The referee was a disgrace.' },
  ]);
  assert.deepEqual(t, [
    'After the game against Inter on 2026-10-21, the player walked out of an interview.',
    'After the game against Inter on 2026-10-21, the player\'s comments about the referee caused a stir: "The referee was a disgrace."',
  ]);
});

// ---------- the UCL Today desk ----------

test('on a big Champions League night the UCL Today desk talks to the player', () => {
  const w = world(sample());
  const nights = w.bundles.filter((b) => b.interviews.some((i) => i.kind === 'panel'));
  assert.ok(nights.length >= 1, 'the sample has Player of the Match nights in the Champions League');
  const roster = REG.programs.get('ucl-today');
  const onShow = new Set([...roster.host, ...roster.regulars, ...(roster.occasional || [])]);
  for (const b of nights) {
    assert.ok(compInfo(b.match).isUCL);
    const iv = b.interviews.find((i) => i.kind === 'panel');
    for (const id of iv.panel) assert.ok(canAppear(id, 'broadcast') && onShow.has(id), `${id} is not cleared for the desk`);
    const tags = iv.questions.map((q) => q.by);
    assert.equal(tags[0], 'KATE', 'the host welcomes the player');
    for (const t of ['THIERRY', 'JAMIE', 'MICAH']) assert.ok(tags.includes(t), `${t} asks nothing`);
    for (const q of iv.questions) for (const name of realNames) assert.ok(!q.text.includes(name), `${name} is named in a question`);
    const fav = iv.questions.find((q) => q.by === 'MICAH');
    assert.ok(fav && fav.options.every((o) => o.tone === 'pick' && o.pick));
    assert.ok(fav.options.some((o) => o.pick === 'ALL'));
    if (!compInfo(b.match).knockout) assert.ok(!fav.options.some((o) => o.pick === 'PETER'), 'Schmeichel is on the desk only on knockout nights');
    // Not answered yet: the show says the desk is waiting.
    const post = b.episodes.find((e) => e.program === 'ucl-today' && e.kind === 'post');
    const seg = post.segments.find((s) => s.title === 'On the desk');
    assert.ok(seg.lines.some((l) => l.who === 'system' && l.pending === iv.id));
  }
});

test('the favourite pick is just for fun, and the desk reacts to it on air', () => {
  const s0 = sample();
  const w0 = world(s0);
  const b0 = w0.bundles.find((b) => b.interviews.some((i) => i.kind === 'panel'));
  const iv0 = b0.interviews.find((i) => i.kind === 'panel');
  const fav = iv0.questions.find((q) => q.by === 'MICAH');
  const micah = fav.options.find((o) => o.pick === 'MICAH');
  let s = applyAnswer(s0, iv0.id, fav.id, micah.id);
  const w = world(s);
  const b = bundle(w, b0.id);
  const iv = b.interviews.find((i) => i.kind === 'panel');
  assert.equal(iv.pick, 'MICAH');
  assert.deepEqual(iv.effects, {}, 'naming a favourite moves nothing');
  assert.ok(!iv.quotes.includes(micah.text), 'and the papers do not quote it');
  assert.equal(b.fameAfter.fame, b0.fameAfter.fame);
  const seg = b.episodes.find((e) => e.program === 'ucl-today' && e.kind === 'post').segments.find((x) => x.title === 'On the desk');
  const text = seg.lines.map((l) => l.text).join(' | ');
  assert.ok(seg.lines.some((l) => l.who === 'player' && l.text === micah.text));
  assert.match(text, /Micah Richards throws both arms in the air, laughing\.|Correct answer!/);
  assert.ok(seg.lines.some((l) => l.act && l.who === 'micah-richards'), 'a stage direction from the desk');
  // Answer every question: the desk thanks the player at the end.
  for (const q of iv.questions.filter((x) => x.by !== 'MICAH')) s = applyAnswer(s, iv.id, q.id, q.options[0].id);
  const done = bundle(world(s), b0.id).episodes.find((e) => e.program === 'ucl-today' && e.kind === 'post').segments.find((x) => x.title === 'On the desk');
  assert.match(done.lines.at(-1).text, /^Thank you for joining us/);
});

test('live on the desk: every answer as the papers would print it, and walking off the set', () => {
  const w0 = world(sample());
  const b0 = w0.bundles.find((b) => b.interviews.some((i) => i.kind === 'panel'));
  const id = `${b0.id}:panel`;
  const turns = [
    { q: 'Welcome to the desk! How are you feeling?', a: 'buzzing', tone: 'confident', quote: 'Buzzing.', by: 'KATE', heat: 0 },
    { q: 'Ha! Go on then, who is your favourite up here?', a: 'carra obviously', tone: 'confident', quote: 'Carra, obviously.', by: 'MICAH', heat: 1, funny: true },
    { q: 'What about that celebration?', a: 'something rude', tone: 'fiery', quote: '', by: 'JAMIE', heat: 2, topics: ['opponent'] },
  ];
  const s = saveLive(sample(), id, { at: 'x', turns, end: { how: 'walkout', q: 'Was that aimed at their fans?', by: 'JAMIE', rated: 'fair' }, pick: 'JAMIE' });
  const b = bundle(world(s), b0.id);
  const iv = b.interviews.find((i) => i.kind === 'panel');
  assert.equal(iv.pick, 'JAMIE');
  assert.match(iv.note, /Claude wrote the desk's questions live/);
  const seg = b.episodes.find((e) => e.program === 'ucl-today' && e.kind === 'post').segments.find((x) => x.title === 'On the desk');
  const said = seg.lines.filter((l) => l.who === 'player').map((l) => l.text);
  assert.deepEqual(said, ['Buzzing.', 'Carra, obviously.'], 'the unprintable answer is not aired');
  assert.ok(seg.lines.some((l) => l.act && /moves the conversation on/.test(l.text)));
  assert.ok(seg.lines.some((l) => l.who === 'jamie-carragher' && /Finally\. Someone with a bit of sense/.test(l.text)), 'the desk reacts to the pick');
  assert.ok(seg.lines.some((l) => l.act && /leaves the desk/.test(l.text)));
  assert.ok(!seg.lines.some((l) => /^Thank you for joining us/.test(l.text)), 'no thank-you after a walk-off');
  // Every line is spoken by the player, the desk or the app.
  const ep = b.episodes.find((e) => e.program === 'ucl-today' && e.kind === 'post');
  for (const l of seg.lines) assert.ok(l.who === 'player' || l.who === 'system' || ep.cast.includes(l.who), JSON.stringify(l));
  assert.ok(b.incidents.some((x) => x.kind === 'walkout' && x.ivKind === 'panel'));
  assert.match(b.social.find((p) => p.id.endsWith(':f:relay')).text, /walked off the UCL Today set/);
});

test('the next fixture\'s press room hears about it, or is closed after something explosive', () => {
  // The press conference is on for the next fixture (Real Madrid v Liverpool, 2027-10-20).
  const on = (s) => ({ ...s, choices: { ...s.choices, [`${s.fixtures[0].id}:presser`]: { answers: {} } } });
  const s = on(saveLive(sample(), 'm16:mixed', live([hot(2, ['coach'], 'The coach got it wrong today.')])));
  const pv = preview(world(s));
  assert.ok(pv.presser.questions[0].id.startsWith('falloutQuote'), 'the first question in the press room is about it');
  assert.ok(pv.talk.some((t) => t.includes('caused a stir')));
  // Something explosive at the last club game: no press room. (m16 is an international, so it
  // brings no club ban; m15 was the last club game.)
  const s3 = on(saveLive(sample(), 'm15:mixed', live([hot(3, ['coach'], 'The coach is clueless.')])));
  s3.fixtures = [{ ...s3.fixtures[0], date: '2027-10-15' }, ...s3.fixtures.slice(1)];
  const pv3 = preview(world(s3));
  assert.equal(pv3.presser, null, 'no press room for the next game');
  assert.ok(pv3.banned);
});
