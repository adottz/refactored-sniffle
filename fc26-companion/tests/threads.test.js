// Reply threads on the feed (engine/threads.js): what fans say under each post, the player's own
// replies and how people answer them, and what a reply sets off in the career.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  threadOf, replyReactions, readReply, replyEffects, replyPosts, cleanFanLine, answersBack, canReplyTo, vibeOf,
  replySuggestions, normalizeReply, REPLY_MAX,
} from '../src/engine/threads.js';
import { replyResult, replyPrompt } from '../src/engine/ai.js';
import { incidentLine, talkFacts } from '../src/engine/fallout.js';
import { migrate } from '../src/engine/career.js';
import { REG } from '../src/engine/registry.js';
import { SIM } from '../src/engine/labels.js';
import { sample, world } from './helpers.js';

const realNames = [...new Set([...REG.people.values()].flatMap((p) => [p.name, p.formerly].filter(Boolean)))];
const bundle = (w, id) => w.bundles.find((x) => x.id === id);
const post = (b, id) => {
  const p = b.social.find((x) => x.id === id);
  assert.ok(p, `no post ${id}`);
  return p;
};
// Every comment and answer in a thread, flattened.
const flat = (list) => list.flatMap((c) => [c, ...flat(c.replies || [])]);
// A reply as the page saves it (main.js sendReply), on the first fan's post after m06 by default.
const reply = (over = {}) => normalizeReply({
  id: 'r-t1', ref: 'm06', post: 'm06:s:fan-ft-0', to: null, toUser: 'Dortmund Faithful', toText: 'Peralta tonight.',
  text: 'Thank you ❤️', at: '2026-12-12T10:00:00Z', platform: 'x', tone: 'kind', heat: 0, topic: 'fans', quote: 'Thank you ❤️', by: 'quick',
  ...over,
});
const NAMES = { names: ['Adrián Peralta', 'Peralta', 'Dortmund', 'Borussia Dortmund'], opp: 'Inter' };
const withReplies = (replies) => {
  const s = sample();
  s.replies = replies;
  return s;
};

test('every thread is the same each time it is drawn, with unique ids and clean words', () => {
  const s = sample();
  const w = world(s);
  let n = 0;
  for (const b of w.bundles) {
    for (const p of b.social) {
      const t = threadOf(s, b, p, []);
      assert.deepEqual(threadOf(s, b, p, []), t, `${p.id} changes between draws`);
      const all = flat(t.comments);
      const ids = all.map((c) => c.id);
      assert.equal(new Set(ids).size, ids.length, `${p.id} has repeated ids`);
      for (const c of all) {
        n += 1;
        assert.ok(typeof c.text === 'string' && c.text.trim(), `${c.id} is empty`);
        assert.ok(!/[{}]|undefined|null|NaN|@|https?:/.test(c.text), `${c.id}: ${c.text}`);
        assert.ok(c.user && !realNames.includes(c.user), `${c.id} is written by ${c.user}`);
        for (const name of realNames) assert.ok(!c.text.includes(name), `${c.id} names ${name}`);
        assert.ok(Number.isInteger(c.likes) && c.likes >= 1, `${c.id} likes ${c.likes}`);
      }
      // Posts from before kick-off never assume the result.
      if (['pre', 'lineup'].includes(t.vibe)) {
        for (const c of all) assert.ok(!/\b(won|win|lost|draw|drew|deserved|gutted|points?|defeat|victory)\b/i.test(c.text), `${c.id} before kick-off: ${c.text}`);
      }
    }
  }
  assert.ok(n > 1000, `only ${n} comments in the sample career`);
});

test('a post with no comments of its own gets more replies the more it is liked', () => {
  const s = sample();
  const b = bundle(world(s), 'm06');
  const p = post(b, 'm06:s:fan-ft-0');
  const few = threadOf(s, b, { ...p, metrics: { likes: 5 } }, []).comments.length;
  const many = threadOf(s, b, { ...p, metrics: { likes: 50000 }, viral: true }, []).comments.length;
  assert.equal(few, 1);
  assert.equal(many, 5);
  // A Reddit thread keeps its own comments, with ids, and fans answer some of them.
  const rd = post(b, 'm06:s:reddit-pmt');
  const t = threadOf(s, b, rd, []);
  assert.equal(t.vibe, 'reddit');
  assert.deepEqual(t.comments.map((c) => c.text), rd.comments.map((c) => c.text));
  assert.deepEqual(t.comments.map((c) => c.id), rd.comments.map((_, i) => `${rd.id}~${i}`));
});

test('a reply to a post comes first, and the account and other fans answer it', () => {
  const s = sample();
  const b = bundle(world(s), 'm06');
  const p = post(b, 'm06:s:fan-ft-0');
  const r = reply();
  const t = threadOf(s, b, p, [r]);
  const top = t.comments[0];
  assert.equal(top.id, r.id);
  assert.ok(top.you && top.reply === r);
  assert.equal(top.user, s.player.name);
  assert.equal(top.text, 'Thank you ❤️');
  assert.ok(!top.lost);
  const back = top.replies.filter((x) => x.back);
  assert.equal(back.length, 1);
  assert.equal(back[0].user, p.account.name);
  const fans = top.replies.filter((x) => !x.back);
  assert.ok(fans.length >= 2 && fans.length <= 3, `${fans.length} fans`);
  for (const x of fans) assert.notEqual(x.user, p.account.name);
  // The rest of the thread is as it was.
  assert.deepEqual(t.comments.slice(1), threadOf(s, b, p, []).comments);
  // Replies on other posts, or other games, change nothing here.
  assert.deepEqual(threadOf(s, b, p, [reply({ post: 'm06:s:rival' })]).comments, threadOf(s, b, p, []).comments);
});

test('a reply to a comment goes under it; a reply to one of the answers stays in that branch', () => {
  const s = sample();
  const b = bundle(world(s), 'm06');
  const p = post(b, 'm06:s:fan-ft-0');
  const c = threadOf(s, b, p, []).comments[0];
  const r1 = reply({ id: 'r-t2', to: c.id, toUser: c.user, toText: c.text, text: 'Watch the game again 😂', tone: 'banter', heat: 1, funny: true, topic: 'other', quote: 'Watch the game again 😂' });
  const t1 = threadOf(s, b, p, [r1]);
  assert.ok(!t1.comments.some((x) => x.you), 'nothing of yours on top');
  const branch = t1.comments.find((x) => x.id === c.id);
  assert.ok(branch.open, 'the branch opens to show your reply');
  const i = branch.replies.findIndex((x) => x.id === r1.id);
  assert.ok(i >= 0 && branch.replies[i].you);
  const back = branch.replies[i + 1];
  assert.ok(back.back && back.user === c.user, 'the fan answers back');
  // Answering the fan's answer: the same branch, after it.
  const r2 = reply({ id: 'r-t3', to: back.id, toUser: back.user, toText: back.text, text: 'Fair play 😂', tone: 'banter', heat: 1, funny: true, topic: 'other' });
  const t2 = threadOf(s, b, p, [r1, r2]);
  const br2 = t2.comments.find((x) => x.id === c.id);
  const ids = br2.replies.map((x) => x.id);
  assert.ok(ids.indexOf(r2.id) > ids.indexOf(back.id));
  assert.ok(!t2.comments.some((x) => x.you));
  // A comment that is no longer there: the reply shows on top, marked.
  const r3 = reply({ id: 'r-t4', to: `${p.id}~99`, toUser: 'gone_fan', text: 'Okay.' });
  const t3 = threadOf(s, b, p, [r3]);
  assert.equal(t3.comments[0].id, r3.id);
  assert.ok(t3.comments[0].lost);
  // The player's own post takes replies to its comments.
  const own = post(b, 'post:p01');
  const oc = threadOf(s, b, own, []).comments[0];
  const r4 = reply({ id: 'r-t5', post: own.id, to: oc.id, toUser: oc.user, toText: oc.text, platform: own.platform });
  const t4 = threadOf(s, b, own, [r4]);
  assert.ok(t4.comments.find((x) => x.id === oc.id).replies.some((x) => x.id === r4.id));
});

test('club, competition, news, stats and community accounts never answer back', () => {
  const s = sample();
  const b = bundle(world(s), 'm06');
  ['m06:s:club-ft', 'm06:s:ucl-potm', 'm06:s:agg-ft', 'm06:s:stats-ft', 'm06:s:reddit-pmt'].forEach((id, i) => {
    const p = post(b, id);
    assert.equal(answersBack(p.account), false, id);
    const r = reply({ id: `r-o${i}`, post: id, toUser: p.account.name, platform: p.platform, text: 'Proud of this team.' });
    const t = threadOf(s, b, p, [r]);
    assert.equal(t.comments[0].id, r.id);
    assert.ok(!t.comments[0].replies.some((x) => x.back), `${id} answered`);
    assert.ok(t.comments[0].replies.length >= 2, 'fans still react');
  });
  for (const id of ['m06:s:fan-ft-0', 'm06:s:rival', 'm06:s:meme-x', 'm06:s:nation', 'm06:s:yt-tactics', 'm06:s:tt-edit']) assert.ok(answersBack(post(b, id).account), id);
  // The player's own post takes no reply of its own (its comments do), nor does a preview.
  assert.equal(canReplyTo(post(b, 'post:p01')), false);
  assert.equal(canReplyTo({ ...post(b, 'm06:s:fan-ft-0'), preview: true }), false);
  assert.equal(canReplyTo(post(b, 'm06:s:fan-ft-0')), true);
});

test('what kind of post it is decides what people say', () => {
  const s = sample();
  const b = bundle(world(s), 'm06');
  const want = {
    'm06:s:fan-pre': 'pre', 'm06:s:club-xi': 'lineup', 'm06:s:agg-ht': 'live', 'm06:s:agg-ft': 'ft', 'm06:s:club-goal-0': 'goal',
    'm06:s:ucl-potm': 'pos', 'm06:s:rival': 'rival', 'm06:s:meme-x': 'meme', 'm06:s:tt-trend': 'meme', 'm06:s:tt-edit': 'tt',
    'm06:s:yt-tactics': 'yt', 'm06:s:reddit-pmt': 'reddit', 'm06:s:nation': 'nation', 'm06:s:ucl-today-react': 'show', 'post:p01': 'mine',
    'm06:s:relay-0': 'papers', 'm06:s:stats-ft': 'stats',
  };
  for (const [id, vibe] of Object.entries(want)) assert.equal(vibeOf(post(b, id), b), vibe, id);
  assert.equal(vibeOf({ id: 'm06:r:r-1', account: { kind: 'fan' } }, b), 'shot');
  // The reply box offers a few starting points that fit.
  assert.ok(replySuggestions(post(b, 'm06:s:rival'), b).includes('Check the scoreboard.'));
  for (const p of b.social) {
    const list = replySuggestions(p, b);
    assert.ok(Array.isArray(list) && list.length >= 2 && list.length <= 4, p.id);
  }
});

test("Claude's answers are used when it wrote them", () => {
  const s = sample();
  const b = bundle(world(s), 'm06');
  const p = post(b, 'm06:s:fan-ft-0');
  const r = reply({ back: 'You replied! Thank you so much!', fans: ['Class act.', 'Wholesome stuff.'], by: 'claude' });
  const top = threadOf(s, b, p, [r]).comments[0];
  assert.equal(top.replies[0].text, 'You replied! Thank you so much!');
  assert.ok(top.replies[0].back);
  assert.deepEqual(top.replies.slice(1).map((x) => x.text), ['Class act.', 'Wholesome stuff.']);
});

test('fans react to what a heated reply was about', () => {
  const s = sample();
  const b = bundle(world(s), 'm06');
  const p = post(b, 'm06:s:fan-ft-0');
  const r = reply({ text: 'I want a move to a bigger club', tone: 'calm', heat: 2, topic: 'transfer', quote: 'I want a move to a bigger club' });
  const react = replyReactions(s, b, p, r);
  assert.match(react.back.text, /serious|leave|announce/);
  assert.match(react.fans[0].text, /what|leaving|joke|like this|announce/i);
  assert.equal(react.fans.length, 3);
  const r3 = reply({ text: 'Our fans are pathetic', tone: 'rude', heat: 3, topic: 'fans', quote: 'Our fans are pathetic' });
  assert.equal(replyReactions(s, b, p, r3).fans.length, 4);
});

test('a kind reply wins a little goodwill, and the fan posts a screenshot', () => {
  const base = bundle(world(sample()), 'm06');
  const s = withReplies([reply()]);
  const b = bundle(world(s), 'm06');
  const shot = b.social.find((x) => x.id === 'm06:r:r-t1');
  assert.ok(shot, 'no screenshot');
  assert.equal(shot.account.name, 'Dortmund Faithful');
  assert.ok(shot.account.fictional && shot.account.handle === null);
  assert.ok(shot.labels.includes(SIM));
  assert.equal(shot.about, 'r-t1');
  assert.equal(shot.media.caption, 'Screenshot of your reply');
  assert.equal(shot.comments.length, 2);
  assert.ok(b.timeline.items.some((x) => x.ref === shot.id), 'the screenshot is on the timeline');
  assert.ok(b.fameAfter.sentiment > base.fameAfter.sentiment);
  assert.deepEqual(b.incidents, []);
  assert.deepEqual(b.notices, []);
});

test('replies under news work the same way', () => {
  const base = world(sample());
  const e = base.bundles.find((x) => x.kind === 'event' && x.social.some((p) => p.account?.kind === 'nationfans'));
  assert.ok(e, 'the sample has news with a post from a fans account');
  const p = e.social.find((x) => x.account?.kind === 'nationfans');
  const s = withReplies([reply({ id: 'r-e1', ref: e.id, post: p.id, toUser: p.account.name })]);
  const w = world(s);
  const b = bundle(w, e.id);
  const shot = b.social.find((x) => x.id === `${e.id}:r:r-e1`);
  assert.ok(shot && shot.phase === 'event');
  const t = threadOf(s, b, post(b, p.id), s.replies);
  assert.equal(t.comments[0].id, 'r-e1');
  // A heated reply under news: fallout too, without a game to name.
  const s2 = withReplies([reply({ id: 'r-e2', ref: e.id, post: p.id, toUser: p.account.name, text: 'You lot are clowns', tone: 'defensive', heat: 2, topic: 'fans', quote: 'You lot are clowns' })]);
  const b2 = bundle(world(s2), e.id);
  assert.deepEqual(b2.incidents.map((x) => [x.kind, x.heat]), [['reply', 2]]);
  for (const x of [...b2.social, ...b2.articles]) assert.ok(!/against\s+(on|\.|,)/.test(JSON.stringify(x)), `${x.id} names no game`);
  const facts = talkFacts([{ date: e.date, opp: '', kind: 'reply', heat: 2, topics: ['fans'], quote: 'You lot are clowns' }]);
  assert.equal(facts[0], `On ${e.date}, the player argued with fans in the replies on social media: "You lot are clowns"`);
});

test('an explosive reply is an incident: relays, a back page, the club steps in', () => {
  const base = bundle(world(sample()), 'm06');
  const s0 = sample();
  const b0 = bundle(world(s0), 'm06');
  const p = post(b0, 'm06:s:fan-ft-0');
  const c = threadOf(s0, b0, p, []).comments[0];
  const r = reply({ id: 'r-x1', to: c.id, toUser: c.user, toText: c.text, text: 'Our fans are pathetic', tone: 'rude', heat: 3, topic: 'fans', quote: 'Our fans are pathetic' });
  const s = withReplies([r]);
  const w = world(s);
  const b = bundle(w, 'm06');
  assert.deepEqual(b.incidents.map((x) => [x.kind, x.heat, x.toUser]), [['reply', 3, c.user]]);
  const fo = [...b.social, ...b.articles].filter((x) => x.id.includes(':f:'));
  assert.ok(fo.length >= 8, `only ${fo.length} fallout items`);
  assert.equal(post(b, 'm06:f:relay').text, 'Peralta is arguing with fans in the replies: "Our fans are pathetic"');
  assert.ok(fo.some((x) => x.id === 'm06:f:supporters'), 'supporters want an apology');
  for (const x of fo.filter((y) => y.account)) {
    assert.ok(x.account.fictional && !realNames.includes(x.account.name), `${x.id} posted by ${x.account.name}`);
    assert.ok(x.labels.includes(SIM));
  }
  const tab = b.articles.find((a) => a.kind === 'tabloid');
  assert.ok(tab && tab.fictionalOutlet && /ROW WITH FANS|LOG OFF/.test(tab.headline));
  assert.ok(tab.body.some((x) => x.includes('"Our fans are pathetic"')));
  assert.deepEqual(b.notices.map((n) => n.kind).sort(), ['apology', 'ban', 'warning']);
  // The fan who was answered shares it; people react badly.
  const shot = post(b, 'm06:r:r-x1');
  assert.equal(shot.account.name, c.user);
  assert.ok(shot.viral);
  // The career moves: less liked, more talked about.
  assert.ok(b.fameAfter.sentiment < base.fameAfter.sentiment - 0.05);
  assert.ok(b.fameAfter.controversy > base.fameAfter.controversy + 0.1);
  assert.ok(b.fameAfter.rep < base.fameAfter.rep);
  // The next game: reporters bring it up.
  const i = w.bundles.indexOf(b);
  const next = w.bundles.slice(i + 1).find((x) => x.kind === 'match');
  assert.ok(next.interviews.flatMap((iv) => iv.questions.map((q) => q.id)).some((id) => id.startsWith('falloutReply')), 'no question about the reply');
  // The line on the screen.
  assert.equal(incidentLine(b.incidents[0]), `Your reply to ${c.user}: “Our fans are pathetic”.`);
});

test('deleting a heated reply hides it, but the screenshots and the story stay', () => {
  const s0 = sample();
  const b0 = bundle(world(s0), 'm06');
  const p = post(b0, 'm06:s:fan-ft-0');
  const r = reply({ id: 'r-x2', text: 'The ref was a disgrace', tone: 'rude', heat: 2, topic: 'referee', quote: 'The ref was a disgrace', deleted: true });
  const s = withReplies([r]);
  const b = bundle(world(s), 'm06');
  assert.equal(b.incidents.length, 1);
  assert.equal(post(b, 'm06:f:relay').text, 'Peralta has deleted this reply about the referee, but not before the screenshots: "The ref was a disgrace"');
  assert.match(post(b, 'm06:r:r-x2').media.caption, /since deleted/);
  assert.ok(b.articles.find((a) => a.kind === 'tabloid').body.some((x) => /since deleted it/.test(x)));
  const mine = threadOf(s, b, p, s.replies).comments[0];
  assert.equal(mine.id, 'r-x2');
  assert.equal(mine.text, '');
  assert.match(incidentLine(b.incidents[0]), /, since deleted\.$/);
});

test('a reply that cannot be printed is still a story, without the words', () => {
  const r = reply({ id: 'r-x3', text: 'The referee is corrupt', tone: 'abusive', heat: 3, topic: 'referee', quote: '' });
  const s = withReplies([r]);
  const b = bundle(world(s), 'm06');
  const all = JSON.stringify([...b.social, ...b.articles, b.notices]);
  assert.ok(!all.includes('corrupt'), 'the words are not repeated anywhere');
  assert.equal(post(b, 'm06:f:relay').text, 'Peralta has caused a storm in the replies with comments about the referee that are too strong to print.');
  assert.ok(b.notices.some((n) => n.kind === 'charge'));
});

test('saying sorry in the replies calms things down', () => {
  const hot = reply({ id: 'r-a1', text: 'Our fans are pathetic', tone: 'rude', heat: 3, topic: 'fans', quote: 'Our fans are pathetic' });
  const sorry = reply({ id: 'r-a2', post: 'm06:s:fan-ft-1', text: 'Sorry, I was emotional last night.', tone: 'kind', heat: 0, topic: 'fans', apology: true, quote: 'Sorry, I was emotional last night.' });
  const b1 = bundle(world(withReplies([hot])), 'm06');
  const b2 = bundle(world(withReplies([hot, sorry])), 'm06');
  const n = b2.notices.find((x) => x.kind === 'apologised');
  assert.ok(n && n.labels.includes(SIM));
  assert.match(n.text, /accepted the apology/);
  assert.ok(b2.fameAfter.sentiment > b1.fameAfter.sentiment);
  assert.ok(b2.fameAfter.rep > b1.fameAfter.rep);
  // On its own, an apology is just appreciated.
  const b3 = bundle(world(withReplies([sorry])), 'm06');
  assert.equal(b3.notices.find((x) => x.kind === 'apologised').text, 'Fans appreciated the apology.');
  // The first fan under it says so.
  const s = withReplies([sorry]);
  const t = threadOf(s, b3, post(b3, 'm06:s:fan-ft-1'), s.replies);
  assert.match(t.comments[0].replies.find((x) => !x.back).text, /apolog|sorry|Apology|Moving on/i);
});

test('replies move the career a little, capped per game', () => {
  const many = Array.from({ length: 20 }, () => ({ tone: 'banter', heat: 1, funny: true }));
  assert.deepEqual(replyEffects(many), { sentiment: 0.05, fame: 0.3, controversy: 0.03 });
  assert.deepEqual(replyEffects([{ tone: 'kind', heat: 0 }]), { sentiment: 0.01, fame: 0.03 });
  assert.deepEqual(replyEffects([{ tone: 'kind', heat: 0, apology: true }]), { sentiment: 0.04, rep: 0.1 });
  assert.deepEqual(replyEffects([{ tone: 'rude', heat: 3 }, { tone: 'defensive', heat: 2 }]), {}, 'heated replies are fallout');
  assert.deepEqual(replyEffects([]), {});
});

test('screenshots come only from fans who were answered', () => {
  const s = sample();
  const b = bundle(world(s), 'm06');
  const social = b.social;
  const ctx = { state: s, b: { id: 'm06', kind: 'match', match: b.match, vars: b.vars, club: b.club, fameAfter: b.fameAfter }, social };
  // The club's account and a Reddit thread: nobody to post one.
  assert.deepEqual(replyPosts(ctx, [reply({ id: 'r-s1', post: 'm06:s:club-ft', toUser: 'Borussia Dortmund' })]), []);
  assert.deepEqual(replyPosts(ctx, [reply({ id: 'r-s2', post: 'm06:s:reddit-pmt', toUser: 'r/soccer' })]), []);
  // A fan account; and a commenter, under their own invented name.
  const c = threadOf(s, b, post(b, 'm06:s:club-ft'), []).comments[0];
  const out = replyPosts(ctx, [reply({ id: 'r-s3' }), reply({ id: 'r-s4', post: 'm06:s:club-ft', to: c.id, toUser: c.user })]);
  assert.deepEqual(out.map((x) => [x.id, x.account.name]), [['m06:r:r-s3', 'Dortmund Faithful'], ['m06:r:r-s4', c.user]]);
});

test('the quick reading on the device', () => {
  const cases = [
    ['Thank you ❤️', 'kind', 0, 'Thank you ❤️'],
    ['Watch the game again 😂', 'banter', 1, 'Watch the game again 😂'],
    ['Just getting started', 'confident', 1, 'Just getting started'],
    ['The ref was a disgrace', 'rude', 2, 'The ref was a disgrace'],
    ['The referee is corrupt', 'abusive', 3, ''],
    ['Our fans are pathetic', 'rude', 3, 'Our fans are pathetic'],
    ['Saka never passes to me, it is a joke', 'defensive', 2, ''],
    ['Sorry, I was emotional last night', 'kind', 0, 'Sorry, I was emotional last night'],
    ['I want a move to a bigger club', 'calm', 2, 'I want a move to a bigger club'],
    ['SHUT UP AND WATCH THE GAME', 'defensive', 2, 'SHUT UP AND WATCH THE GAME'],
    ['This is shit', 'rude', 2, ''],
    ['I know where you live', 'abusive', 3, ''],
    ['Inter fans are crying 😂', 'banter', 1, 'Inter fans are crying 😂'],
    ['We go again.', 'kind', 0, 'We go again.'],
  ];
  for (const [text, tone, heat, quote] of cases) {
    const r = readReply(text, NAMES);
    assert.deepEqual([r.tone, r.heat, r.quote], [tone, heat, quote], text);
  }
  assert.equal(readReply('The referee is corrupt', NAMES).unsafe, true);
  assert.equal(readReply('The ref was a disgrace', NAMES).topic, 'referee');
  assert.equal(readReply('I want a move to a bigger club', NAMES).topic, 'transfer');
  assert.equal(readReply('Saka never passes to me, it is a joke', NAMES).topic, 'teammates');
  assert.equal(readReply('Sorry, I was emotional last night', NAMES).apology, true);
  assert.equal(readReply('Watch the game again 😂', NAMES).funny, true);
  // Ordinary words are not mistaken for insults or names.
  for (const text of ['Bent it into the top corner 😤', 'Easy does it. Next one.', 'Proud of the lads, cheers for the support.', 'Monday we go again in Europe.']) {
    const r = readReply(text, NAMES);
    assert.ok(r.heat <= 1, `${text}: heat ${r.heat}`);
    assert.equal(r.quote, text);
  }
});

test('saved replies are checked when the career loads', () => {
  const s = sample();
  s.replies = [
    reply({ id: 'r-ok' }), { id: 'r-no-post', ref: 'm06' }, null, 'text',
    { ...reply({ id: 'r-long' }), text: 'x'.repeat(400), heat: 9, tone: 'weird', topic: 'nope', by: 'someone', fans: ['a', 5, '', 'b', 'c', 'd', 'e'] },
  ];
  const m = migrate(s);
  assert.deepEqual(m.replies.map((r) => r.id), ['r-ok', 'r-long']);
  const long = m.replies[1];
  assert.equal(long.text.length, REPLY_MAX);
  assert.deepEqual([long.heat, long.tone, long.topic, long.by], [3, 'calm', 'other', 'quick']);
  assert.deepEqual(long.fans, ['a', 'b', 'c', 'd']);
  const s2 = sample();
  delete s2.replies;
  assert.deepEqual(migrate(s2).replies, []);
});

test('fan lines Claude writes keep to the rules', () => {
  const names = realNames.slice(0, 50);
  assert.equal(cleanFanLine('  "Class act."  ', names), 'Class act.');
  assert.equal(cleanFanLine('Peralta replied to me 😭', names), 'Peralta replied to me 😭');
  for (const bad of ['Follow @someone', 'See https://x.com/a', 'Sources say he is leaving', 'Here we go!', 'Exclusive: he is off', `${names[0]} would love this`,
    'What a fucking reply', 'The ref is corrupt', 'x'.repeat(141), '#Peralta', '', null, 'I know where you live']) {
    assert.equal(cleanFanLine(bad, names), '', String(bad));
  }
});

test("Claude's reading is checked against the device's", () => {
  const clean = (t) => cleanFanLine(t, []);
  // An accusation is never printed, whatever came back; broken lines are dropped.
  const quick = readReply('The referee is corrupt', NAMES);
  const o1 = replyResult({ tone: 'defensive', heat: 2, topic: 'referee', quote: 'The referee is corrupt', back: 'Sources say he is right', fans: ['Wow.', '@x', 'Delete this.'] }, quick, clean, 'The referee is corrupt');
  assert.equal(o1.quote, '');
  assert.equal(o1.back, undefined);
  assert.deepEqual(o1.fans, ['Wow.', 'Delete this.']);
  assert.deepEqual([o1.tone, o1.heat, o1.topic], ['defensive', 2, 'referee']);
  // Fields it got wrong fall back to the device's reading; a quote longer than what was typed is not used.
  const q2 = readReply('Watch the game again 😂', NAMES);
  const o2 = replyResult({ tone: 'shouty', heat: 7, topic: 'x', quote: 'Watch the game again, you absolute clowns, every single one of you' }, q2, clean, 'Watch the game again 😂');
  assert.deepEqual([o2.tone, o2.heat, o2.topic, o2.quote], [q2.tone, q2.heat, q2.topic, q2.quote]);
  // A quote with the swearing starred out is kept; nothing came back at all is the device's reading.
  const q3 = readReply('This is shit', NAMES);
  assert.equal(replyResult({ quote: 'This is s***' }, q3, clean, 'This is shit').quote, 'This is s***');
  const o4 = replyResult(null, q3, clean, 'This is shit');
  assert.deepEqual([o4.tone, o4.heat, o4.quote], [q3.tone, q3.heat, '']);
});

test('the prompt for reading a reply', () => {
  const s = sample();
  const b = bundle(world(s), 'm06');
  const club = post(b, 'm06:s:club-ft');
  const t1 = replyPrompt(s, { b, p: club, comment: null, text: 'Proud of this team.', answers: false, fallout: [] });
  assert.match(t1, /official account \(a simulated post\)/);
  assert.ok(t1.includes('- back: "" (this account does not answer).'));
  assert.ok(t1.includes('The player\'s reply: "Proud of this team."'));
  assert.match(t1, /Return only JSON/);
  const p = post(b, 'm06:s:fan-ft-0');
  const c = threadOf(s, b, p, []).comments[0];
  const t2 = replyPrompt(s, { b, p, comment: { user: c.user, text: c.text }, text: 'Cheers!', answers: true, fallout: ['After the game against Inter, the player walked out of an interview.'] });
  assert.ok(t2.includes(`- back: one reply from ${c.user}`));
  assert.ok(t2.includes(`by ${c.user} (an ordinary fan)`));
  assert.match(t2, /No rumours, no sources/);
  assert.match(t2, /Still being talked about: After the game against Inter/);
  for (const name of realNames) assert.ok(!t2.includes(name), `${name} in the prompt`);
});

test('telling rival supporters where to go is a row with them, not with your own fans', () => {
  const q = readReply('You lot are clowns, get a life', { ...NAMES, rival: true });
  assert.deepEqual([q.topic, q.heat], ['rival', 2]);
  assert.equal(readReply('You lot are clowns, get a life', NAMES).topic, 'fans', 'to your own fans it is about them');
  const r = reply({ id: 'r-rv', post: 'm06:s:rival', toUser: 'Inter Terrace Talk', text: 'You lot are clowns, get a life', tone: 'defensive', heat: 2, topic: 'rival', quote: 'You lot are clowns, get a life' });
  const b = bundle(world(withReplies([r])), 'm06');
  assert.ok(!b.notices.some((n) => n.kind === 'apology'), 'your own supporters want no apology');
  assert.ok(!b.social.some((p) => p.id === 'm06:f:supporters'));
  assert.equal(post(b, 'm06:f:relay').text, 'Peralta on Inter, in the replies: "You lot are clowns, get a life"');
});

test('notifications: answers, screenshots, mentions, milestones and what is trending', async () => {
  const { notifications } = await import('../src/engine/notify.js');
  const base = sample();
  const quiet = notifications(base, world(base), { bundleId: 'm06' });
  assert.ok(quiet.length >= 2, 'mentions and milestones without any replies');
  assert.ok(quiet.some((n) => n.kind === 'trending'), 'the viral night is trending');
  const s = withReplies([reply(), reply({ id: 'r-n2', post: 'm06:s:rival', toUser: 'Inter Terrace Talk', text: 'Check the scoreboard.', tone: 'confident', heat: 1, topic: 'rival', quote: 'Check the scoreboard.' })]);
  const w = world(s);
  const list = notifications(s, w, { bundleId: 'm06' });
  const kinds = list.map((n) => n.kind);
  for (const k of ['answer', 'replies', 'likes', 'shot', 'mention', 'own']) assert.ok(kinds.includes(k), `no ${k}: ${kinds}`);
  assert.equal(kinds[0], 'trending');
  const b = bundle(w, 'm06');
  const answer = list.find((n) => n.kind === 'answer' && n.who === 'Dortmund Faithful');
  assert.ok(answer && answer.post === 'm06:s:fan-ft-0' && answer.to === 'r-t1~back');
  // Every notification points at a post the feed shows, and every person in it is fictional.
  for (const n of list) {
    if (n.post) assert.ok(b.social.some((p) => p.id === n.post), `${n.id} points at ${n.post}`);
    if (n.who) assert.ok(!realNames.includes(n.who), `${n.id} from ${n.who}`);
    for (const name of realNames) assert.ok(!`${n.text} ${n.quote || ''}`.includes(name), `${n.id} names ${name}`);
    assert.ok(!/undefined|NaN|null/.test(`${n.text} ${n.quote || ''} ${n.detail || ''}`), n.text);
  }
  const mentions = list.filter((n) => n.kind === 'mention');
  for (const n of mentions) {
    const p = b.social.find((x) => x.id === n.post);
    assert.ok(p.account.fictional && !p.account.official && p.account.kind !== 'community');
  }
  // Newest first across the career, with a limit.
  const all = notifications(s, w, { limit: 12 });
  assert.equal(all.length, 12);
  assert.equal(all[0].bundle, w.bundles[w.bundles.length - 1].id);
});
