// What the player's words and actions set off. A walk-out, a controversial answer in a live
// interview or on the UCL Today desk, the press officer stepping in, or a heated reply on social
// media becomes an incident with a heat: 1 lively, 2 controversial, 3 explosive. The world reacts
// in proportion: fame, controversy, sentiment and reputation move (within a cap per game),
// fictional accounts and a fictional tabloid talk about it, a club or disciplinary step may
// follow, and reporters bring it up at the next games.
//
// Guardrails: every word here is a template, except the player's own words as the wrap-up
// printed them (an answer it would not print is never repeated). Only fictional accounts and the
// fictional tabloid react; real people never post. Club and disciplinary steps are career
// simulation, never a statement by a real club, league or person, and never name anyone.
import { SIM, RUMOR, ACCOUNT_FICTIONAL, ACCOUNT_SIM_THREAD } from './labels.js';
import { FICTIONAL, fanAccount, rivalAccount, supportersAccount, freshFanName } from './fictional.js';
import { compInfo, result } from './career.js';
import { fill, daysBetween } from './util.js';
import { rngFor } from './rng.js';

const FA = Object.fromEntries(FICTIONAL.map((a) => [a.id, a]));
const RSOCCER = { id: 'rsoccer', name: 'r/soccer', fictional: true, kind: 'community' };

// The fictional tabloid that asks the awkward questions in the mixed zone (engine/ai.js) and
// writes up the fallout. Not a real paper.
export const TABLOID = { id: 'late-whistle', name: 'The Late Whistle', fictional: true };
export const TABLOID_NOTE = 'Simulated article from a fictional tabloid. Not a real paper.';

// What one incident does, by heat, before the topic and the reaction adjust it.
const BY_HEAT = {
  1: { fame: 0.3, controversy: 0.03 },
  2: { fame: 0.9, controversy: 0.12, sentiment: -0.03, rep: -0.2 },
  3: { fame: 1.6, controversy: 0.25, sentiment: -0.08, rep: -0.6 },
};
// How the player's own fans take a topic: criticising them is worst; hitting back at a rival or
// the pundits goes down well at home, less so with everyone else.
const TOPIC_MOOD = {
  fans: { sentiment: -0.05 }, teammates: { sentiment: -0.03 }, coach: { sentiment: -0.03 }, club: { sentiment: -0.03 },
  transfer: { sentiment: -0.03, fame: 0.2 }, referee: { rep: -0.15 }, rival: { sentiment: 0.02, rep: -0.1 }, opponent: { sentiment: 0.01, rep: -0.05 },
  pundits: { sentiment: 0.01 }, media: { sentiment: 0.01 },
};
const WALK = {
  fair: { fame: 0.6, controversy: 0.1, sentiment: -0.04, rep: -0.3 },
  provocative: { fame: 0.4, controversy: 0.05, sentiment: 0.01, rep: -0.05 },
  silly: { fame: 0.5, controversy: 0.02, sentiment: 0.02 },
};
const REPLY = {
  2: { fame: 0.4, controversy: 0.08, sentiment: -0.04, rep: -0.15 },
  3: { fame: 0.9, controversy: 0.2, sentiment: -0.1, rep: -0.5 },
};
// The most one game's fallout can move, whatever was said.
export const FALLOUT_CAP = { sentiment: [-0.15, 0.05], fame: [0, 2.5], controversy: [0, 0.45], rep: [-1, 0.3] };
// How long people keep talking about it: reporters ask about it at games in this window.
export const TALK_DAYS = 14;

// The incidents in one game's interviews and the player's replies on its posts. Set answers are
// left to the existing coverage (a fiery answer is quoted, walking through the mixed zone noticed).
export function incidentsOf(interviews, replies = []) {
  const out = [];
  for (const iv of interviews || []) {
    if (!iv.live) continue;
    const base = { iv: iv.id, ivKind: iv.kind, outletName: iv.outletName || '', named: !!iv.interviewer };
    iv.live.turns.forEach((t, i) => {
      if (!(t.heat >= 1)) return;
      out.push({ ...base, kind: 'answer', heat: t.heat, topics: t.topics || [], funny: !!t.funny, quote: t.quote || '', q: t.q, by: t.by || null, turn: i });
    });
    const end = iv.live.end;
    if (end?.how === 'walkout') out.push({ ...base, kind: 'walkout', heat: end.rated === 'fair' ? 2 : 1, rated: end.rated || 'fair', q: end.q || '', by: end.by || null, topics: [] });
    if (end?.how === 'officer') out.push({ ...base, kind: 'officer', heat: 1, line: end.line || '', topics: [] });
  }
  // A reply is quoted only as it could be printed (r.quote, "" when it could not); a deleted
  // one still counts, because people took screenshots.
  for (const r of replies || []) {
    if (!(r.heat >= 2)) continue;
    out.push({ kind: 'reply', heat: Math.min(3, r.heat), topics: r.topic ? [r.topic] : [], quote: r.quote || '', to: r.toText || '', toUser: r.toUser || '', reply: r.id, funny: !!r.funny, deleted: !!r.deleted });
  }
  return out;
}

function add(sum, eff, k = 1) {
  for (const [key, v] of Object.entries(eff)) sum[key] = (sum[key] || 0) + v * k;
}

// The effects of a game's incidents, capped; follower gains on top (people follow a story).
export function falloutEffects(incidents, followers = {}) {
  const sum = {};
  for (const x of incidents) {
    if (x.kind === 'walkout') add(sum, WALK[x.rated] || WALK.fair);
    else if (x.kind === 'officer') add(sum, { fame: 0.3, controversy: 0.05, rep: -0.1 });
    else if (x.kind === 'reply') add(sum, REPLY[x.heat] || REPLY[2]);
    else {
      const e = { ...BY_HEAT[x.heat] };
      // A joke that lands is enjoyed, even when it bites.
      if (x.funny) {
        if (x.heat === 1) e.sentiment = 0.02;
        else e.sentiment = (e.sentiment || 0) / 2;
      }
      add(sum, e);
      if (x.heat >= 2) for (const t of x.topics) if (TOPIC_MOOD[t]) add(sum, TOPIC_MOOD[t]);
    }
  }
  const out = {};
  for (const [k, [lo, hi]] of Object.entries(FALLOUT_CAP)) if (sum[k]) out[k] = Math.round(Math.min(hi, Math.max(lo, sum[k])) * 1000) / 1000;
  const top = Math.max(0, ...incidents.map((x) => x.heat));
  if (top >= 2) {
    const k = top >= 3 ? 0.012 : 0.005;
    out.followers = { x: Math.round((followers.x || 0) * k), tiktok: Math.round((followers.tiktok || 0) * k * 0.8) };
  }
  return out;
}

// ---------- the words ----------
const TOPIC_WORDS = {
  referee: 'the referee', coach: 'the coach', teammates: 'teammates', fans: 'the fans', club: 'the club', transfer: 'the future',
  opponent: '{opp}', rival: '{opp}', pundits: 'the pundits', media: 'the media', team: 'the team', self: '', game: '', silly: '', other: '',
};
const topicOf = (x) => x.topics.find((t) => TOPIC_WORDS[t]) || null;
// What a reply was about, in words, when it was not simply a row with fans ("" then).
const replyAbout = (x, topic, opp) => (topic && topic !== 'fans' && (opp || !TOPIC_WORDS[topic].includes('{opp}')) ? fill(TOPIC_WORDS[topic], { opp }) : '');

// Where the player said it, as a post would put it.
function whereSaid(x) {
  if (x.kind === 'reply') return 'in the replies';
  switch (x.ivKind) {
    case 'mixed': return 'in the mixed zone';
    case 'presser': return 'in the press conference';
    case 'panel': return 'on UCL Today';
    case 'radio': return 'on the radio';
    case 'feature': return 'in a sit-down interview';
    default: return x.outletName ? `to ${x.outletName}` : 'after the game';
  }
}

const FANS = {
  1: {
    funny: ['{surname} is box office 😂', 'Give {him} a podcast.', 'The way {he} said that with a straight face.', 'Media training could never.'],
    plain: ['Confidence. Love it.', '{He} believes it. So do I.', 'Bold. I like it.', 'That will be on a banner by the weekend.'],
  },
  2: ['{He} {is} not wrong though.', 'Finally someone says it.', 'Not a good look, {surname}.', 'Keep that in the dressing room.', 'Media training needed. Urgently.', 'Love the honesty. Hate the timing.'],
  3: ['{He} did NOT just say that.', '{surname} is in serious trouble after this.', 'The club will not let that slide.', 'Someone take {his} phone and {his} microphone.', 'This is going to be everywhere by the morning.', 'I have never seen a player say that in public.'],
  referee: ['{He} will get punished for that.', 'Every word true, but {he} will pay for it.'],
  fans: ['Talking about us like that? Out of order.', 'We sing {his} name every week and this is the thanks.'],
  coach: ['The coach will not enjoy reading that.', 'That is a conversation for the training ground, not for the public.'],
  club: ['Biting the hand that feeds.', 'Bold to say that about the club paying your wages.'],
  teammates: ['Throwing teammates under the bus is never it.', 'Not the way to talk about your teammates.'],
  transfer: ['Agent is already on the phone.', 'So {he} wants out. Noted.'],
  rival: ['{opp} fans in shambles 😂', 'Say it louder for the {opp} fans at the back.'],
  opponent: ['{opp} fans in shambles 😂', 'Say it louder for the {opp} fans at the back.'],
  pundits: ['{He} has been waiting all season to say that to the pundits.', 'The studios will be fuming 😂'],
  media: ['{He} has been waiting all season to say that.', 'Journalists in tears tonight 😂'],
  silly: ['This is the content I pay my internet bill for.', '{surname} should do every press conference from now on.'],
};
const WALK_FANS = {
  fair: ['Just answer the question 🤦', 'Walking out on a normal question? Come on.', 'Media training. Now.', 'Not a good look at all.'],
  provocative: ['Good. That question was out of order.', 'Fair play to {him}, I would have walked too.', 'The Late Whistle deserved that.', 'Some questions do not deserve an answer.'],
  silly: ['Walked out over THAT question 😂', 'The most dramatic exit of the season 😂', 'Not {surname} storming off over a silly question 😭'],
};
const REPLY_FANS = {
  2: ['Log off, {surname} 😭', 'Who is running {his} account?', 'The screenshot is already everywhere.', 'The media team will be thrilled 🙃'],
  3: ['{surname} has lost it in the replies.', 'Delete that before the club sees it.', 'The club will be on the phone to {him} tonight.', 'That reply is going to cost {him}.'],
  // Only when it was a row with fans.
  argue: ['Never argue with fans online. Never.', 'Arguing with fans now? Come on.'],
};
// A reply's fan lines: the heat's, the row's when it was one, and the topic's.
const replyFans = (x, topic) => [...REPLY_FANS[x.heat >= 3 ? 3 : 2], ...(!topic || topic === 'fans' ? REPLY_FANS.argue : []), ...(topic && FANS[topic] ? FANS[topic] : [])];
const RIVAL = ['Big words from {surname}. We will see.', 'Lot of talking from {surname} lately.', 'Imagine saying that and then playing us next.', 'Someone screenshot this for later.'];
const HEADLINES = {
  walkFair: ['{SURNAME} STORMS OUT', 'NO COMMENT: {SURNAME} WALKS', 'MIC DROP: {SURNAME} QUITS INTERVIEW'],
  walkProvocative: ['{SURNAME} WALKS OUT ON US', 'TOUCHY: {SURNAME} STORMS OFF', 'ONE QUESTION TOO MANY FOR {SURNAME}'],
  walkSilly: ['{SURNAME} QUITS OVER SNACK QUESTION', 'MIC DROP OVER A SILLY QUESTION', '{SURNAME} NOT IN THE MOOD'],
  referee: ['{SURNAME} FURY AT REF', 'REF RAGE: {SURNAME} LETS RIP', '{SURNAME} IN HOT WATER OVER REF'],
  coach: ['{SURNAME} SNIPES AT BOSS', 'DUGOUT DRAMA: {SURNAME} SPEAKS OUT', 'TROUBLE AT THE TOP?'],
  club: ['{SURNAME} HITS OUT AT CLUB', 'CLUB CRISIS: {SURNAME} SPEAKS OUT'],
  teammates: ['{SURNAME} SLAMS TEAMMATES', 'DRESSING ROOM DRAMA'],
  fans: ['{SURNAME} TURNS ON FANS', 'FANS FUME AT {SURNAME}'],
  transfer: ['{SURNAME} EYES EXIT', 'IS {SURNAME} ON THE WAY OUT?'],
  rival: ['{SURNAME} WINDS UP {OPP}', 'WAR OF WORDS'],
  opponent: ['{SURNAME} WINDS UP {OPP}', 'WAR OF WORDS'],
  pundits: ['{SURNAME} HITS BACK AT CRITICS', 'TAKE THAT, PUNDITS'],
  media: ['{SURNAME} BLASTS THE PRESS', 'NO MORE MR NICE GUY'],
  reply: ['{SURNAME} IN ONLINE ROW WITH FANS', 'LOG OFF, {SURNAME}'],
  other: ['{SURNAME} SPEAKS OUT', 'WHAT HAS {SURNAME} SAID NOW?', 'OUTSPOKEN {SURNAME}'],
};

const pick = (rng, list) => list[Math.floor(rng.next() * list.length)];
const metric = (rng, followers, k) => {
  const likes = Math.max(5, Math.round(followers * 0.004 * k * rng.lognormal(0.6)));
  return { likes, reposts: Math.round(likes * rng.float(0.1, 0.25)), replies: Math.round(likes * rng.float(0.04, 0.1)), views: Math.round(likes * rng.float(40, 90)) };
};
const post = (base) => ({ labels: base.rumor ? [SIM, RUMOR] : [SIM], accountLabel: ACCOUNT_FICTIONAL, ...base });
const short = (q, n = 140) => {
  if (q.length <= n) return q;
  const cut = q.lastIndexOf(' ', n - 1);
  return `${q.slice(0, cut > 20 ? cut : n - 1)}…`;
};

// The main incident: the loudest, a walk-out before an answer of the same heat.
const ORDER = { walkout: 0, answer: 1, reply: 2, officer: 3 };
function rank(incidents) {
  return incidents.slice().sort((a, b) => b.heat - a.heat || ORDER[a.kind] - ORDER[b.kind]);
}

// The posts, the tabloid page and the club or disciplinary steps that follow one game's incidents.
// ctx: { state, m, v (phrase variables), club (the side the player played for), bundleId, stage }.
export function falloutCoverage(ctx, incidents) {
  const { state, m, v, club, bundleId } = ctx;
  const out = { posts: [], articles: [], notices: [], headline: null, trending: [] };
  if (!incidents.length) return out;
  const rng = rngFor(state.seed, bundleId, 'fallout');
  const ranked = rank(incidents);
  const main = ranked[0];
  const top = main.heat;
  const opp = m?.opponent || '';
  const V = { ...v, opp, SURNAME: v.surname.toUpperCase(), OPP: opp.toUpperCase() };
  const id = (k) => `${bundleId}:f:${k}`;
  const fan = fanAccount(club);
  const taken = new Set();
  const topic = topicOf(main);
  const where = whereSaid(main);
  const mood = (main.kind === 'walkout' ? WALK_FANS[main.rated] : main.kind === 'reply' ? replyFans(main, topic) : null);
  const k = top === 3 ? 4 : top === 2 ? 2.2 : 1.2;

  // 1. The aggregator relays it. A quote is repeated only as the wrap-up printed it.
  let relay;
  if (main.kind === 'walkout') {
    const asker = main.by === 'TABLOID' ? ' after a question from The Late Whistle' : main.by === 'FUN' ? ' after a question from the Big Game Pod' : '';
    const quoteQ = main.q && main.ivKind !== 'panel' && (main.by === 'TABLOID' || main.by === 'FUN' || !main.named);
    relay = main.ivKind === 'panel'
      ? `${v.surname} has walked off the UCL Today set mid-interview.`
      : `${v.surname} walked out of ${v.his} interview ${where}${asker}.${quoteQ ? ` The question: "${short(main.q, 120)}"` : ''}`;
  } else if (main.kind === 'reply') {
    // What it was about, unless it was a row with fans (then that is the story).
    const about = replyAbout(main, topic, opp);
    if (main.deleted) {
      relay = main.quote
        ? `${v.surname} has deleted this reply${about ? ` about ${about}` : ' to a fan'}, but not before the screenshots: "${short(main.quote)}"`
        : `${v.surname} has deleted a reply${about ? ` about ${about}` : ' to a fan'} that was too strong to print. The screenshots are everywhere.`;
    } else if (main.quote) {
      relay = about ? `${v.surname} on ${about}, in the replies: "${short(main.quote)}"` : `${v.surname} is arguing with fans in the replies: "${short(main.quote)}"`;
    } else {
      relay = about ? `${v.surname} has caused a storm in the replies with comments about ${about} that are too strong to print.` : `${v.surname} is arguing with fans in the replies. The screenshots are everywhere.`;
    }
  } else if (main.quote) {
    const on = topic && TOPIC_WORDS[topic] && (opp || !TOPIC_WORDS[topic].includes('{opp}')) ? ` on ${fill(TOPIC_WORDS[topic], { opp })}` : '';
    relay = `${top === 3 ? '🚨 ' : ''}${v.surname}${on} ${where}: "${short(main.quote, 200)}"`;
  } else {
    relay = `${top === 3 ? '🚨 ' : ''}${v.surname} has caused a storm with comments ${where} that are too strong to print.`;
  }
  out.posts.push(post({ id: id('relay'), platform: 'x', phase: 'after', at: 58, rel: 'ft', account: FA.relayroom, text: relay, metrics: metric(rng, FA.relayroom.followers * 0.3, k * 1.4), viral: top >= 3 }));
  if (ranked.some((x) => x.kind === 'officer') && main.kind !== 'officer') {
    out.posts.push(post({ id: id('officer'), platform: 'x', phase: 'after', at: 61, rel: 'ft', account: FA.relayroom, text: `The interview was cut short by a club press officer straight after ${v.surname}'s answer.`, metrics: metric(rng, FA.relayroom.followers * 0.2, k) }));
  }

  // 2. The fans: a few of them, split the way a real timeline splits.
  // Lines about the opponent only when there is one (a reply under news has none).
  const fanLines = (mood || [
    ...(top === 1 ? (main.funny ? FANS[1].funny : FANS[1].plain) : FANS[top]),
    ...(top >= 2 && topic && FANS[topic] ? FANS[topic] : []),
    ...(main.funny && top >= 2 ? FANS.silly : []),
  ]).filter((t) => opp || !t.includes('{opp}'));
  const nFans = top === 3 ? 3 : top === 2 ? 2 : 1;
  const chosen = [];
  // The first fan talks about what it was about, when there is a topic to talk about.
  const lead = top >= 2 && topic && FANS[topic] ? FANS[topic].filter((t) => opp || !t.includes('{opp}')) : [];
  for (let i = 0; i < nFans && chosen.length < fanLines.length; i++) {
    let t = pick(rng, i === 0 && lead.length ? lead : fanLines);
    for (let j = 0; j < 6 && chosen.includes(t); j++) t = pick(rng, fanLines);
    if (chosen.includes(t)) continue;
    chosen.push(t);
    const acct = i === 0 ? fan : { ...fan, id: `fan-f-${i}`, name: freshFanName(rng, taken), followers: Math.round(rng.lognormal(1) * 900), kind: 'fan' };
    out.posts.push(post({ id: id(`fan-${i}`), platform: 'x', phase: 'after', at: 62 + i * 6, rel: 'ft', account: acct, text: fill(t, V), metrics: metric(rng, Math.max(acct.followers, 800), k) }));
  }

  // 3. Rival supporters enjoy it.
  if (opp && (top >= 2 || topic === 'rival' || topic === 'opponent')) {
    const rv = rivalAccount(opp);
    out.posts.push(post({ id: id('rival'), platform: 'x', phase: 'after', at: 80, rel: 'ft', account: rv, text: fill(pick(rng, RIVAL), V), metrics: metric(rng, rv.followers, k) }));
  }

  // 4. The meme account and the clip that goes round.
  if (top >= 2 || main.funny || main.kind === 'walkout') {
    const memeText = main.kind === 'walkout'
      ? `${v.surname} leaving the interview like: [video]`
      : main.quote ? `Nobody:\n\n${v.surname} ${where}: "${short(main.quote, 90)}"` : main.kind === 'reply' ? `${v.surname} typing that reply like: [photo]` : `${v.surname} ${where} tonight: [video]`;
    out.posts.push(post({ id: id('meme'), platform: 'x', phase: 'after', at: 75, rel: 'ft', account: FA.stoppage, text: memeText, media: { kind: 'photo', caption: 'Meme image' }, metrics: metric(rng, FA.stoppage.followers, k * 1.2) }));
    out.posts.push(post({
      id: id('clip'), platform: 'tiktok', phase: 'next', at: 240, rel: 'ft', account: FA.stoppage,
      text: main.kind === 'walkout' ? `${v.surname} walks out 😭 #football #${v.surname.replace(/\s+/g, '')}` : `${v.surname} really said this ${where} 😭 #football`,
      media: { kind: 'video', caption: main.kind === 'reply' ? 'Screenshot video' : 'Interview clip' },
      metrics: { views: Math.round(FA.stoppage.followers * rng.float(0.3, 1.5) * (top >= 3 ? 3 : top >= 2 ? 1.5 : 1) * rng.lognormal(0.6)), likes: 0 },
      viral: top >= 3,
    }));
  }

  // 5. A Reddit thread for anything controversial.
  if (top >= 2) {
    const title = main.kind === 'walkout'
      ? `${v.surname} walks out of ${v.his} interview ${where}`
      : main.quote ? `${v.surname} ${where}: "${short(main.quote, 150)}"` : `${v.surname} under fire after comments ${where}`;
    const pool = [...(mood || FANS[top]), ...(topic && FANS[topic] ? FANS[topic] : [])].filter((t) => opp || !t.includes('{opp}'));
    const comments = [];
    for (let i = 0; i < 4 && pool.length; i++) {
      const t = pool.splice(Math.floor(rng.next() * pool.length), 1)[0];
      comments.push({ user: freshFanName(rng, taken), flair: pick(rng, [club.short, opp || 'Neutral', 'Neutral']), text: fill(t, V), likes: Math.round(rng.lognormal(1) * 260) });
    }
    out.posts.push(post({
      id: id('reddit'), platform: 'reddit', phase: 'after', at: 95, rel: 'ft', account: RSOCCER, title, flair: 'Quotes', accountLabel: ACCOUNT_SIM_THREAD,
      metrics: { likes: Math.round(900 * k * rng.lognormal(0.5)) }, comments,
      communityNote: 'Simulated thread in a real community. Usernames and comments are fictional.',
    }));
  }

  // 6. Supporters want an apology; the rumour accounts smell a transfer.
  if (top >= 2 && topic === 'fans' && !club.national) {
    const sup = supportersAccount(club);
    out.posts.push(post({ id: id('supporters'), platform: 'x', phase: 'next', at: 600, rel: 'ft', account: sup, text: `We expect an apology from ${v.surname}. Supporters who travel every week deserve better than that.`, metrics: metric(rng, sup.followers, 2) }));
  }
  if (top >= 2 && topic === 'transfer' && !club.national) {
    out.posts.push(post({ id: id('itk'), platform: 'x', phase: 'next', at: 700, rel: 'ft', account: FA.whisperline, rumor: true, text: `After those comments, expect clubs to be watching ${v.surname}'s situation closely. More to follow.`, metrics: metric(rng, FA.whisperline.followers, 2) }));
  }

  // 7. The tabloid back page (fictional paper).
  if (top >= 2 || (main.kind === 'walkout' && main.rated !== 'silly')) {
    const key = main.kind === 'walkout' ? `walk${main.rated[0].toUpperCase()}${main.rated.slice(1)}`
      : main.kind === 'reply' ? (replyAbout(main, topic, opp) && HEADLINES[topic] ? topic : 'reply')
        : topic && HEADLINES[topic] ? topic : 'other';
    const headline = fill(pick(rng, HEADLINES[key] || HEADLINES.other), V);
    const res = m ? result(m) : null;
    const game = m ? `${res === 'W' ? 'the win over' : res === 'D' ? 'the draw with' : 'the defeat to'} ${opp}` : 'the latest news';
    const body = [];
    if (main.kind === 'walkout') {
      body.push(`${v.name} walked out of ${v.his} interview ${where} after ${game}.`);
      if (main.by === 'TABLOID' && main.q) body.push(`Our reporter had asked: "${short(main.q, 200)}" ${v.He} did not answer.`);
      else body.push(`${v.He} left without answering the question.`);
      body.push(main.rated === 'fair' ? 'It was hardly a difficult one.' : 'Clearly the truth hurts.');
    } else if (main.kind === 'reply') {
      const about = replyAbout(main, topic, opp);
      body.push(about ? `${v.name} took to social media after ${game}, and ${v.he} had something to say about ${about}.` : `${v.name} got into a row with fans online after ${game}.`);
      body.push(main.quote ? `${v.His} reply: "${short(main.quote, 220)}"` : `${v.His} reply cannot be printed here, but the screenshots have been shared thousands of times.`);
      if (main.deleted) body.push(`${v.He} has since deleted it. Too late.`);
    } else {
      body.push(`${v.name} was in no mood to hold back ${where} after ${game}.`);
      if (main.quote) body.push(`"${short(main.quote, 260)}"`);
      else body.push('What followed cannot be printed in a family newspaper.');
    }
    if (ranked.some((x) => x.kind === 'officer')) body.push('A club press officer brought the interview to an early end.');
    body.push(top >= 3 ? 'Expect consequences.' : 'Watch this space.');
    out.articles.push({
      id: id('tabloid'), kind: 'tabloid', outlet: null, outletName: TABLOID.name, fictionalOutlet: true, lang: 'en',
      headline, body, byline: null, bylineLabel: 'The Late Whistle sports desk (fictional)',
      labels: [SIM], note: TABLOID_NOTE, phase: 'next', at: 600, rel: 'ft',
    });
    out.headline = headline;
  }

  // 8. What the club or the disciplinary side does (career simulation; no one is named or quoted).
  const notice = (kind, title, text) => out.notices.push({ id: id(`n-${kind}`), kind, title, text, labels: [SIM] });
  const ci = m ? compInfo(m) : { isIntl: false };
  if (ranked.some((x) => x.kind === 'officer')) notice('officer', 'Press officer stepped in', 'The club\'s press officer ended the interview after your answer.');
  for (const x of ranked) {
    if (x.kind === 'walkout' && x.rated === 'fair') notice('warning', 'A word from the media team', 'The club\'s media team was not happy: walking out on a fair question makes the story about you, not the game.');
    if (x.heat < 2 || x.kind === 'walkout') continue;
    const tp = topicOf(x);
    if (tp === 'referee' && x.heat >= 3) notice('charge', 'Disciplinary charge', `Your comments about the referee are expected to bring a disciplinary charge${ci.isIntl ? '' : ' and a fine'}.`);
    else if (tp === 'referee') notice('warning', 'Comments noted', 'Your comments about the referee have been noted. Another outburst could mean a charge.');
    if (['coach', 'club', 'teammates'].includes(tp) && !ci.isIntl) notice('fine', x.heat >= 3 ? 'Club fine: two weeks\' wages' : 'Club fine', `The club has fined you for your comments about ${TOPIC_WORDS[tp]}.`);
    if (tp === 'fans') notice('apology', 'Apology demanded', 'Supporters want an apology for what you said about them.');
    if (tp === 'transfer') notice('unsettled', 'Talk of a move', 'Your comments have started talk that you want to leave.');
    if (x.kind === 'reply' && x.heat >= 3) notice('warning', 'Told to stay off social media', 'The club has asked you to stay off social media for a few days.');
  }
  if (top >= 3 && !ci.isIntl) notice('ban', 'Off media duties', 'The club is keeping you away from the written press and the press room for your next game.');
  // One of each kind.
  const seen = new Set();
  out.notices = out.notices.filter((n) => (seen.has(n.kind) ? false : seen.add(n.kind)));

  // 9. What is trending: the player's name with the story, for the Feed.
  const n = Math.round((top >= 3 ? 60000 : top >= 2 ? 18000 : 4000) * rng.lognormal(0.4));
  const tag = main.kind === 'walkout' ? `${v.surname} walkout` : main.kind === 'reply' ? `${v.surname} replies` : topic && ['referee', 'coach', 'fans', 'transfer'].includes(topic) ? `${v.surname} ${topic === 'transfer' ? 'future' : topic}` : v.surname;
  out.trending.push({ tag, posts: n, heat: top });
  return out;
}

// One incident in a line, for the screen ("What you said in the mixed zone about the referee: ...").
export function incidentLine(x, opp = '') {
  if (x.kind === 'walkout') return x.ivKind === 'panel' ? 'You walked off the UCL Today set.' : `You walked out of the interview ${whereSaid(x)}${x.by === 'TABLOID' ? ' on The Late Whistle' : x.by === 'FUN' ? ' on the Big Game Pod' : ''}.`;
  if (x.kind === 'officer') return 'The club\'s press officer stepped in and ended the interview.';
  if (x.kind === 'reply') return `Your reply${x.toUser ? ` to ${x.toUser}` : ' to a fan'}${x.quote ? `: “${short(x.quote, 160)}”` : ' (too strong for the papers to print)'}${x.deleted ? ', since deleted' : ''}.`;
  const tp = topicOf(x);
  const about = tp && TOPIC_WORDS[tp] && (opp || !TOPIC_WORDS[tp].includes('{opp}')) ? ` about ${fill(TOPIC_WORDS[tp], { opp })}` : '';
  return x.quote ? `What you said ${whereSaid(x)}${about}: “${short(x.quote, 160)}”` : `What you said ${whereSaid(x)}${about} (too strong to print).`;
}

// What reporters may bring up at a later game, in plain sentences (engine/ai.js interview facts).
export function talkFacts(talk) {
  return talk.map((x) => {
    const when = x.opp ? `after the game against ${x.opp} on ${x.date}` : `on ${x.date}`;
    if (x.kind === 'walkout') return `${cap1(when)}, the player walked out of an interview${x.ivKind === 'panel' ? ' on the UCL Today desk' : ''}.`;
    if (x.kind === 'reply') {
      const about = replyAbout(x, topicOf(x), x.opp);
      return `${cap1(when)}, ${about ? `the player's reply on social media about ${about} caused a stir` : 'the player argued with fans in the replies on social media'}${x.quote ? `: "${short(x.quote, 160)}"` : '.'}`;
    }
    const tp = topicOf(x);
    const about = tp && TOPIC_WORDS[tp] ? ` about ${fill(TOPIC_WORDS[tp], { opp: x.opp })}` : '';
    return `${cap1(when)}, the player's comments${about} caused a stir${x.quote ? `: "${short(x.quote, 160)}"` : '.'}`;
  });
}
const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// The incidents people are still talking about on a date: the last TALK_DAYS days.
export function stillTalking(history, date) {
  return history.filter((x) => x.date < date && daysBetween(x.date, date) <= TALK_DAYS);
}
