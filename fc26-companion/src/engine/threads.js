// Reply threads on the feed: what fans say under each post and to each other, the player's own
// replies, and how people answer them. Everyone who replies is a fictional fan with an invented
// username (never an @handle); real people never post or reply here, and club, competition and
// community accounts never answer. The player's replies are their own words, kept in the career
// (state.replies) with how they came across: Claude's reading when it was used, otherwise a
// quick reading on the device (readReply). Heated replies become incidents (engine/fallout.js);
// kind ones win a little goodwill (replyEffects); the fan who was answered may post a screenshot
// (replyPosts).
//
// Threads are drawn when a post is shown (threadOf), from the career's seed and the post's id,
// so the same post always has the same replies and building the world stays quick.
import { SIM, ACCOUNT_FICTIONAL } from './labels.js';
import { freshFanName } from './fictional.js';
import { result, isPointsGame, ageAt, isEvening, pronouns, mediaName } from './career.js';
import { moodOf } from './social.js';
import { REPLY_TONES } from './vocab.js';
import { fill, dayWords } from './util.js';
import { rngFor } from './rng.js';

export { REPLY_TONES, REPLY_TONE_WORDS, REPLY_MAX, normalizeReply } from './vocab.js';

// ---------- who can be answered, and who answers back ----------
// Fictional accounts with a voice answer the player; news, stats, club, competition and
// community accounts never do.
const ANSWERS = new Set(['fan', 'rival', 'nationfans', 'supporters', 'meme', 'itk', 'creator', 'edits']);
export const answersBack = (account) => !!account && !account.player && !account.official && ANSWERS.has(account.kind);
// Any post in a game's coverage takes a reply, except the player's own (reply to its comments).
export const canReplyTo = (p) => !!p && !p.account?.player && !p.preview;

// ---------- what kind of post it is ----------
// From the post's id (`<game>:s:<key>`, `<game>:f:<key>`, `<game>:r:<reply>`) and its account.
export function vibeOf(p, b) {
  const a = p.account || {};
  const [, part, key = ''] = String(p.id).split(':');
  const m = b?.match;
  const mood = m && m.played ? moodOf(m) : 'mixed';
  if (a.player) return 'mine';
  if (part === 'r') return 'shot';
  if (part === 'f') return p.platform === 'reddit' ? 'reddit' : `fallout${Math.min(3, Math.max(1, p.heat || (p.viral ? 3 : 2)))}`;
  if (p.platform === 'reddit') return 'reddit';
  if (p.platform === 'youtube') return 'yt';
  if (p.platform === 'tiktok') return a.kind === 'meme' ? 'meme' : 'tt';
  if (b?.kind === 'event') return a.kind === 'itk' || p.rumor ? 'rumor' : `news-${b.event?.type || 'other'}`;
  if (a.official) {
    if (/^club-xi/.test(key)) return 'lineup';
    if (/^club-goal/.test(key)) return 'goal';
    if (/^ucl-potm/.test(key)) return 'pos';
    return 'club';
  }
  if (key === 'agg-lineup') return 'lineup';
  if (key === 'agg-ht') return 'live';
  if (key === 'agg-ft') return 'ft';
  if (/itk/.test(key) || a.kind === 'itk') return 'rumor';
  if (/^relay-\d/.test(key)) return 'papers';
  if (/^quote/.test(key)) return key === 'quote-rival' ? 'rival' : 'quote';
  if (/^walk/.test(key)) return 'walk';
  if (/^stats/.test(key) || a.kind === 'stats') return 'stats';
  if (key === 'fan-pre') return 'pre';
  if (/^fan-(goal|assist)/.test(key)) return 'goal';
  if (a.kind === 'meme') return 'meme';
  if (a.kind === 'rival') return 'rival';
  if (a.kind === 'nationfans') return 'nation';
  if (a.kind === 'supporters') return 'supporters';
  if (key === 'ucl-today-react') return 'show';
  return mood;
}

// ---------- the words ----------
// A line is a string, or { t, when } used only when when(f) holds for the game (factsOf). Lines
// on posts from before kick-off never assume the result.
const X = {
  pre: ['Come on!', 'Big game. Nervous already.', "Let's have it.", 'Feeling good about this one.', 'Not confident at all 😬', 'Need a performance today.', "Can't wait.", 'Matchday nerves.'],
  lineup: [{ t: 'Finally. {surname} from the start.', when: (f) => f.started }, { t: 'Why is {surname} on the bench? 🤦', when: (f) => !f.started }, 'Strong team.', 'Happy with that.', 'Interesting selection.', "Let's go."],
  goal: ['GET IN!!!', 'What a moment.', '{surname} 🔥🔥', 'Scenes.', 'Told you all.', "I'm screaming.", 'Never in doubt.', 'Get in there!'],
  live: ['Keep going.', "Second half, let's go.", 'Tense one.', 'Long 45 minutes ahead.', 'Need more from us.'],
  ft: [
    { t: 'Massive win.', when: (f) => f.win }, { t: 'Get in!', when: (f) => f.win }, { t: 'Deserved.', when: (f) => f.win },
    { t: 'Should have won that.', when: (f) => f.draw }, { t: 'A point is a point.', when: (f) => f.draw && f.points },
    { t: 'Not good enough.', when: (f) => f.loss }, { t: 'Gutted.', when: (f) => f.loss },
    { t: '{surname} best on the pitch for me.', when: (f) => f.best }, { t: 'What a game from {surname}.', when: (f) => f.mood === 'pos' },
    { t: 'Quiet one for {surname}.', when: (f) => f.mood !== 'pos' && !f.involved && !f.gk },
  ],
  stats: ['Numbers do not lie.', '{surname} is quietly having a season.', 'Underrated.', { t: 'And {he} {is} only {ageYears}.', when: (f) => f.young }, 'Stat padding 😂', 'Love these numbers.', 'Now do it against the big teams.', 'Put some respect on the name.'],
  pos: ['Facts.', "Couldn't agree more.", "Calm down, it's one game 😂", 'Been saying this for months.', '{surname} is the real deal.', { t: 'And {he} {is} only {ageYears}!', when: (f) => f.young }, 'Best player we have, easily.', 'Different class.', 'Bit early for that, but yeah.'],
  neg: ['Bit harsh.', 'Fair, to be honest.', 'Every week with you.', 'Did we watch the same game?', { t: '{Hes} {ageYears}. Give {him} time.', when: (f) => f.young }, 'Everyone has off days.', 'About time someone said it.', 'Harsh but true.'],
  mixed: ['Agree.', 'Decent, not more.', 'Fair assessment.', 'Bit harsh.', 'Room to improve.', 'We go again.', 'Next one.'],
  rival: ['Bitter 😂', 'Obsessed.', 'Check the table.', 'Living rent free.', 'Cope.', 'You lot never learn 😂', "We'll see who's laughing in May.", 'Ignore them.', { t: 'Did you watch the game? {surname} ran the show.', when: (f) => f.mood === 'pos' }],
  meme: ['😂😂😂', "I'm crying", 'Stop 😭', 'The accuracy.', { t: 'Not the {opp} defence 😭', when: (f) => f.opp }, 'Who made this 💀', 'This account is undefeated.', 'Sending this to everyone.'],
  rumor: ['Source?', 'Made up.', 'Not again 😴', 'Trust me bro 😂', 'Clickbait.', '{He} {is} going nowhere.', 'Every week a new club.', 'Please be fake.'],
  quote: ['{He} {is} not wrong.', 'Love the passion.', 'Not a good look.', 'Media training needed.', 'Said what we were all thinking.', 'Keep it in the dressing room.', 'Big words. Back them up.'],
  walk: ['Fair enough.', 'Should have stopped.', 'Leave {him} alone.', 'Not a big deal.', 'Would have liked to hear from {him}.'],
  fallout1: ['😂😂', 'Box office.', 'Love it.', 'Give {him} a podcast.', 'Iconic.'],
  fallout2: ['{He} {is} not wrong though.', 'Not the time or the place.', 'Media training needed. Urgently.', 'Finally someone says it.', 'Keep it in the dressing room.', 'Bold.'],
  fallout3: ['{He} did not just say that 😳', 'Someone take {his} phone.', 'This is going everywhere.', 'There will be consequences for that.', 'Unbelievable.', 'Wow. Just wow.'],
  club: [
    { t: 'What a performance!', when: (f) => f.win }, { t: 'Proud of this team.', when: (f) => f.win }, { t: 'Get in!', when: (f) => f.win },
    { t: 'We go again.', when: (f) => !f.win }, { t: 'Not good enough.', when: (f) => f.loss }, { t: 'Should have won that.', when: (f) => f.draw },
    { t: '{surname} best on the pitch.', when: (f) => f.best }, "Let's go!", { t: 'Up the {club}!', when: (f) => !f.national },
  ],
  nation: ['Proud.', 'Representing 🙌', 'So proud.', 'What a story.', 'Keep going!', 'Inspiring the next generation.'],
  supporters: ['Well said.', 'Exactly this.', 'Speak for yourself.', 'Hear hear.', 'Totally agree.', 'Bit dramatic.'],
  papers: ['Framing it.', 'Back page material.', 'They love {him} now.', 'Buying ten copies.', 'Every paper the same story 😂'],
  show: ['Best segment of the night.', 'The desk loves {him}.', 'Great show tonight.', 'Could watch that all day.'],
  yt: ['Great breakdown.', 'Spot on.', 'Disagree with half of this 😂', 'Underrated channel.', 'Finally someone explains it properly.', 'Watched it twice.'],
  tt: ['The edit 🔥', 'Song name?', 'Watched this ten times.', '😮‍💨', 'Goosebumps.', 'Edit of the year.'],
  shot: ['😂😂', 'No way.', 'Screenshot of the year.', 'This app has everything.'],
  'news-transfer': ['Big move.', 'Good luck!', 'Excited for this.', 'Wow.', 'Did not see that coming.'],
  'news-bid': ['Not for sale.', 'Here we go again.', 'Please no.', 'Take the money?', 'Hands off.'],
  'news-callup': ['Deserved!', 'About time.', 'Proud.', 'So happy for {him}.'],
  'news-award': ['Deserved!', 'Well earned.', 'Congrats!', 'Nobody else came close.'],
  'news-injury': ['Get well soon.', 'Gutted.', 'Huge blow.', 'Come back stronger.'],
  'news-contract': ['Great news!', 'Get it signed 🙌', 'Love it.', 'Best news all week.'],
  'news-sponsor': ['Nice.', 'Fresh.', 'Clean.', 'Need those.'],
  'news-other': ['Big news.', 'Wow.', 'Interesting.', 'Okay then.'],
};
// Fans answering each other under a comment, by what the comments under that kind of post are
// like: hype before and during a game, praise, criticism, jokes, opinions on a video.
const UNDER = {
  hype: { agree: ['Same.', 'Come on!', "Let's go!", '100%.', 'This.', 'Big time.'], push: ['Calm down, it has not started yet 😂', 'Bit early for that.'] },
  praise: { agree: ['Facts.', 'This.', '100%.', "Couldn't agree more.", 'Said this all season.', 'Exactly.'], push: ['Calm down 😂', 'Bit much.', "Relax, it's one game.", 'Let {him} do it against a top side first.'] },
  critical: { agree: ['Facts.', 'Harsh but fair.', 'Exactly.', 'Someone had to say it.'], push: ['Bit harsh.', 'Did we watch the same game?', 'Every week with you.', 'Hard disagree.'] },
  funny: { agree: ['😂😂', "I'm crying", 'Stop 😭', 'Why is this so accurate', 'The accuracy 💀'], push: ['Not even funny 😂', 'Seen better.'] },
  video: { agree: ['Facts.', 'This.', 'Spot on.', 'Agreed.'], push: ['Not really.', 'Hard disagree.'] },
  mixed: { agree: ['Fair.', 'Agree.', 'This.'], push: ['Bit harsh.', 'Not really.'] },
  reddit: ['This.', 'Bold take.', 'Found the {club} fan', 'Flair checks out', 'Least biased r/soccer user 😂', 'Username checks out', 'Hard agree.'],
};
const STANCE = {
  pre: 'hype', lineup: 'hype', live: 'hype', goal: 'hype', ft: 'praise', club: 'praise', pos: 'praise', stats: 'praise', nation: 'praise', show: 'praise', papers: 'praise',
  neg: 'critical', rival: 'critical', quote: 'critical', walk: 'critical', supporters: 'critical', rumor: 'critical', fallout2: 'critical', fallout3: 'critical',
  meme: 'funny', tt: 'funny', fallout1: 'funny', shot: 'funny', yt: 'video', mixed: 'mixed', mine: 'praise',
};
const stanceOf = (vibe, f) => (vibe === 'club' && f.loss ? 'critical' : STANCE[vibe] || (vibe.startsWith('news') ? 'hype' : 'mixed'));
// The fan or account the player answered, answering back.
const BACK = {
  kind: ['{SURNAME} REPLIED 😭😭 I can die happy', 'No way you replied. Thank you!!', 'Framing this. Legend.', 'Made my year, honestly. Thank you {surname}!', 'Okay I take it all back. Class.'],
  calm: ['Fair enough.', 'Appreciate the reply.', 'Respect for answering.', 'Okay, fair.'],
  banter: ['Okay that was funny 😂', 'Fair play, you got me 😂', 'I walked into that one 😭', 'Not {surname} cooking me in the replies 😂'],
  confident: ['Back it up on the pitch then 👀', 'Love the confidence. Prove it.', 'Big words. I hope you are right.', 'Screenshotting this for later.'],
  defensive: ['Just saying what I saw, no need to get upset.', 'Touched a nerve, clearly.', 'I pay to watch you. I can have an opinion.', 'Relax, it was one comment.'],
  rude: ['Wow. Did not expect that from you.', 'Screenshotted. Enjoy.', 'Imagine talking to a fan like that.', 'And people wonder why fans turn.'],
  abusive: ['Reported.', 'Screenshotted and sent to the club.', 'A professional footballer saying that to a fan. Unbelievable.', 'This is going everywhere.'],
};
const BACK_BY = {
  rival: { kind: ['Respect. Still hope you lose next time.', 'Fair play. Classy.'], calm: ['We will see.'], banter: ['😂 alright, that one was good.', 'Fine. You win this round.'], confident: ['We will see.', 'Big talk. See you on the pitch.'], defensive: ['Touched a nerve 😂', 'Living rent free.'], rude: ['Rattled 😂', 'Living rent free.'], abusive: ['Rattled. Screenshotted.', 'Enjoy the fallout.'] },
  itk: { any: ['Time will tell.', 'Noted. We stand by it.', 'Trust the process.', 'Interesting response.'] },
  meme: { any: ['😂😂', 'We are honoured.', '{surname} in our replies 😭', 'Pinning this.'] },
  creator: { any: ['Appreciate you watching!', 'Fair point, might do a follow-up.', '{surname} in the comments 😂'] },
  edits: { any: ['Thank you 🙏', 'More edits coming.', '{surname} saw my edit 😭'] },
};
// Other fans reacting to the player's reply.
const ON_YOU = {
  kind: ['This is why we love {him}.', 'Class act.', '{surname} always makes time for the fans ❤️', 'Imagine getting a reply from {surname}. Jealous.', 'Humble. Love to see it.', 'Wholesome.'],
  calm: ['Fair response.', 'Nothing wrong with that.', 'Calm and classy.', 'Good answer.'],
  banter: ['The replies are undefeated 😂', 'Someone give {him} a podcast 😭', 'Media team did not sign off on this 😂', 'Ratio 😂', 'Banter merchant {surname}.'],
  confident: ['Confidence. Love it.', 'Let {him} cook.', 'Big words. Back them up.', 'Mentality.', 'This will age well or very badly.'],
  defensive: ['Ignore them, {surname}.', 'Never argue with fans online.', 'Log off 😭', 'Who is running this account?', 'Rattled.', 'Fair response, to be honest.'],
  rude: ['Log off, {surname} 😭', 'Delete this.', 'PR team in shambles.', 'Not a good look.', 'The screenshot is already everywhere.', 'Never argue with fans online. Never.'],
  abusive: ['{surname} has lost it in the replies.', 'Delete that before the club sees it.', 'This is not okay.', 'Someone take {his} phone.', 'That reply is going to cost {him}.'],
  apology: ['Fair play for apologising.', 'Takes a big person to say sorry.', 'Apology accepted.', 'Moving on.'],
};
// Other fans on what a heated reply was about (the first of them, after the one answered).
const ON_TOPIC = {
  transfer: ['Wait, what? 😳', 'Is {he} leaving??', 'Please tell me this is a joke.', 'Not like this.', 'Did {he} just announce it in the replies?'],
  referee: ['Fine incoming 😬', 'Say it louder 😂', 'Brave. Very brave.', 'The disciplinary panel is typing…'],
  coach: ['Training is going to be awkward tomorrow 😬', 'Not the way to handle it.', 'Sort it out in private.'],
  teammates: ['Throwing teammates under the bus? Not a good look.', 'The group chat after this 😬', 'Keep it in the dressing room.'],
  fans: ['We pay to watch you.', 'Remember who sings your name.', 'Unfollowed.', 'Never thought I would see this.'],
  club: ['The board will not like this.', 'Biting the hand that feeds.', 'Bold.'],
  opponent: ['{opp} fans in shambles 😂', 'Bulletin board material.'],
  rival: ['{opp} fans in shambles 😂', 'Bulletin board material.'],
  pundits: ['The studios will be fuming 😂', 'Pundits in tears tonight.'],
  media: ['Journalists in tears tonight 😂', 'The papers will love this.'],
};
// The fan answered, when the reply hinted at a move.
const BACK_TOPIC = {
  transfer: ['Wait, are you serious??', 'Please do not leave 😭', 'Did you just announce that in the replies?'],
};
// A fan posting a screenshot of the player's reply.
const SHOT = {
  kind: ['{SURNAME} REPLIED TO ME 😭😭 Best day of my life', 'Still shaking. {surname} actually replied to me.', 'Woke up to a reply from {surname}. Not changing my profile picture ever again.'],
  calm: ['{surname} replied to me. That is it, that is the post.'],
  banter: ['{surname} really came for me in the replies 😂', 'Got cooked by {surname} 😭'],
  confident: ['{surname} told me to watch this space. Watching. 👀', 'Asked {surname} for more and got this. Love it.'],
  defensive: ['{surname} did not like my comment 😬', 'Imagine {surname} replying to a fan like this.'],
  rude: ['This is how {surname} talks to fans. Wow.', 'Imagine {surname} replying to a fan like this. Screenshot for the record.'],
  abusive: ['This is how {surname} talks to fans. Disgraceful.', 'Sent this to the club. Unacceptable from {surname}.'],
};
const SHOT_ON = {
  good: ['Jealous!!', 'Framing this.', 'Living the dream.', 'Congrats 😂', 'Peak social media.'],
  bad: ['Yikes.', 'Not a good look from {surname}.', 'The club will not like this.', 'Wow.', 'Delete your account, {surname} 😭'],
};
// What the reply box offers to start from, by the kind of post.
const SUGGEST = {
  pos: ['Thank you ❤️', 'More to come.', 'Just getting started 😤', "Couldn't do it without you lot."],
  neg: ["Fair. I'll be better.", 'We go again.', 'Watch the game again 😂', 'Talk is cheap.'],
  mixed: ['We go again.', 'Next one.', 'Appreciate the support.', 'Not my best. Back to work.'],
  rival: ['See you next time 😉', 'Check the scoreboard.', 'Respect.', 'Keep talking.'],
  rumor: ['Not true.', 'Happy where I am.', '😂', 'Made up.'],
  meme: ['😂😂😂', 'Who made this 😭', 'Fair.', 'Okay this is funny.'],
  quote: ['I stand by it.', 'I said what I said.', 'Taken out of context.', 'I apologise. I was emotional.'],
  club: ['Proud of this team.', "Let's go! 💪", 'Thank you for the support.', 'We go again.'],
  news: ['Thank you all ❤️', 'Exciting times.', 'Back soon 💪', 'Grateful.'],
};

// ---------- the game, for the lines ----------
function factsOf(state, b) {
  const m = b?.match;
  const v = b?.vars || {};
  if (!m || !m.played) return { match: !!m, opp: m?.opponent || '', national: !!b?.club?.national, club: v.club || b?.club?.short || '' };
  const res = result(m);
  const age = ageAt(state, m.date)?.years ?? 25;
  const inv = m.goals.length + m.assists.length;
  return {
    match: true, opp: m.opponent, win: res === 'W', draw: res === 'D', loss: res === 'L', points: isPointsGame(m),
    young: age <= 21, started: !!m.started, involved: inv > 0, best: !!m.motm || (m.rating ?? 0) >= 8,
    gk: m.position === 'GK', mood: moodOf(m), club: v.club || b.club?.short || '', national: !!b.club?.national,
  };
}
const fits = (x, f) => typeof x === 'string' || !x.when || x.when(f);
const textOf = (x) => (typeof x === 'string' ? x : x.t);
function varsOf(state, b) {
  const v = b?.vars || {};
  const surname = v.surname || mediaName(state);
  const age = ageAt(state, b?.date || state.createdAt);
  return { ...pronouns(state), ageYears: age?.years ?? '', ...v, surname, SURNAME: surname.toUpperCase(), opp: b?.match?.opponent || v.opp || '', club: v.club || b?.club?.short || '' };
}
// One fitting line from a bank, not one already in `said`.
function line(rng, bank, f, v, said, day) {
  const ok = (bank || []).filter((x) => fits(x, f) && (f.opp || !textOf(x).includes('{opp}')));
  for (let i = 0; i < 8 && ok.length; i++) {
    const t = fill(textOf(ok[Math.floor(rng.next() * ok.length)]), v);
    if (said.has(t)) continue;
    said.add(t);
    return day ? dayWords(t) : t;
  }
  return null;
}
const likesFor = (rng, base, k = 1) => Math.max(1, Math.round(base * k * rng.lognormal(0.8)));

// ---------- the thread under a post ----------
// { comments: [{ id, user, text, likes, flair?, replies: [...], you?, reply? }], vibe }.
// Comments the post already has keep their order and get ids; X, TikTok and YouTube posts without
// any get replies from fans; fans answer each other under the top ones; then the player's
// replies to this post (replies) go in, each with how people answered it.
export function threadOf(state, b, p, replies = []) {
  const rng = rngFor(state.seed, p.id, 'thread');
  const v = varsOf(state, b);
  const f = factsOf(state, b);
  const day = !!(b?.match && !isEvening(b.match));
  const vibe = vibeOf(p, b);
  const said = new Set();
  const taken = new Set((p.comments || []).map((c) => c.user));
  const postLikes = p.metrics?.likes || p.metrics?.views / 40 || 50;
  const comments = (p.comments || []).map((c, i) => ({ ...c, id: `${p.id}~${i}`, replies: [] }));
  comments.forEach((c) => said.add(c.text));
  if (!comments.length && p.platform !== 'reddit') {
    const n = Math.min(5, 1 + (postLikes >= 30) + (postLikes >= 300) + (postLikes >= 3000) + (p.viral ? 1 : 0));
    const bank = X[vibe] || X[vibe.split('-')[0]] || X.mixed;
    for (let i = 0; i < n; i++) {
      const t = line(rng, bank, f, v, said, day);
      if (!t) break;
      comments.push({ id: `${p.id}~${comments.length}`, user: freshFanName(rng, taken), text: t, likes: likesFor(rng, postLikes, 0.02 / (i + 1)), replies: [] });
    }
  }
  // Fans answering each other under the first comments: mostly agreeing, now and then not.
  const deep = p.platform === 'reddit' ? 2 : 1;
  const under = UNDER[stanceOf(vibe, f)];
  comments.slice(0, deep + 1).forEach((c, ci) => {
    if (!rng.chance(ci === 0 ? 0.7 : 0.45)) return;
    const k = p.platform === 'reddit' ? 1 + Math.floor(rng.next() * 3) : 1 + (rng.chance(0.35) ? 1 : 0);
    for (let j = 0; j < k; j++) {
      const r = rng.next();
      const bank = p.platform === 'reddit' && r < 0.4 ? UNDER.reddit : r < 0.75 ? under.agree : under.push;
      const t = line(rng, bank, f, v, said, day);
      if (!t) continue;
      c.replies.push({ id: `${c.id}~${c.replies.length}`, user: freshFanName(rng, taken), text: t, likes: likesFor(rng, c.likes || 10, 0.15), ...(p.platform === 'reddit' ? { flair: rng.pick([f.club || 'Neutral', f.opp || 'Neutral', 'Neutral']) } : {}) });
    }
  });
  // The player's replies, oldest first. A reply to a comment, or to anyone answering it, goes
  // under that comment with the answers to it; a reply to the post starts its own branch. Where
  // each item sits, so a later reply to it lands in the same branch:
  const where = new Map();
  for (const c of comments) {
    where.set(c.id, c);
    for (const x of c.replies) where.set(x.id, c);
  }
  for (const r of replies.filter((x) => x.post === p.id)) {
    const react = replyReactions(state, b, p, r, { taken, said });
    const answers = [...(react.back ? [react.back] : []), ...react.fans];
    const mine = { id: r.id, you: true, reply: r, user: state.player.name, text: r.deleted ? '' : r.text, likes: react.likes };
    const branch = r.to ? where.get(r.to) : null;
    if (branch) {
      branch.replies.push(mine, ...answers);
      branch.open = true;
      for (const x of [mine, ...answers]) where.set(x.id, branch);
    } else {
      const top = { ...mine, replies: answers, lost: !!r.to };
      comments.unshift(top);
      where.set(top.id, top);
      for (const x of answers) where.set(x.id, top);
    }
  }
  return { comments, vibe };
}

// ---------- how people answer the player's reply ----------
const PLATFORM_FOLLOWERS = { x: 'x', instagram: 'instagram', tiktok: 'tiktok', youtube: 'x', reddit: 'x' };
export function replyReactions(state, b, p, r, { taken = new Set(), said = new Set() } = {}) {
  const rng = rngFor(state.seed, r.id, 'react');
  const v = varsOf(state, b);
  const f = factsOf(state, b);
  const day = !!(b?.match && !isEvening(b.match));
  const tone = REPLY_TONES.includes(r.tone) ? r.tone : 'calm';
  const heat = Math.max(0, Math.min(3, Number(r.heat) || 0));
  const followers = b?.fameAfter?.followers?.[PLATFORM_FOLLOWERS[p.platform] || 'x'] || 2000;
  const rate = { kind: 0.003, calm: 0.0015, banter: 0.004, confident: 0.003, defensive: 0.004, rude: 0.006, abusive: 0.008 }[tone];
  const seen = (p.metrics?.likes || (p.metrics?.views || 0) / 40 || 0) * 0.15;
  const likes = Math.max(3, Math.round((followers * rate + seen) * rng.lognormal(0.5) * (p.platform === 'reddit' ? 0.05 : 1)));
  // Who was answered: the commenter, or the account behind the post when it has a voice.
  const toUser = r.to ? r.toUser : answersBack(p.account) ? p.account.name : null;
  let back = null;
  if (toUser) {
    const own = typeof r.back === 'string' && r.back ? r.back : null;
    const byKind = !r.to && BACK_BY[p.account?.kind];
    const bank = heat >= 2 && BACK_TOPIC[r.topic] ? BACK_TOPIC[r.topic] : byKind ? byKind[tone] || byKind.any || BACK[tone] : BACK[tone];
    const t = own || line(rng, bank, f, v, said, day);
    if (t) back = { id: `${r.id}~back`, user: toUser, text: t, likes: Math.max(1, Math.round(likes * rng.float(0.05, 0.3))), back: true };
  }
  taken.add(toUser || '');
  const n = heat >= 3 ? 4 : heat >= 2 ? 3 : 2 + (rng.chance(0.4) ? 1 : 0);
  const fans = [];
  const own = Array.isArray(r.fans) ? r.fans.filter((x) => typeof x === 'string' && x) : [];
  const lead = r.apology ? ON_YOU.apology : heat >= 2 && ON_TOPIC[r.topic] ? ON_TOPIC[r.topic] : null;
  for (let i = 0; i < n; i++) {
    const t = own[i] || (own.length ? null : line(rng, lead && i === 0 ? lead : ON_YOU[tone], f, v, said, day));
    if (!t) continue;
    fans.push({ id: `${r.id}~${i}`, user: freshFanName(rng, taken), text: t, likes: Math.max(1, Math.round(likes * rng.float(0.01, 0.12) / (i + 1))) });
  }
  return { likes, back, fans };
}

// The reply box's suggestions for a post.
export function replySuggestions(p, b) {
  const vibe = vibeOf(p, b);
  if (vibe.startsWith('news')) return SUGGEST.news;
  if (vibe.startsWith('fallout') || vibe === 'quote' || vibe === 'walk') return SUGGEST.quote;
  if (['goal', 'stats', 'papers', 'show', 'nation', 'yt', 'tt', 'shot'].includes(vibe)) return SUGGEST.pos;
  if (['lineup', 'pre', 'live', 'ft'].includes(vibe)) return SUGGEST.club;
  return SUGGEST[vibe] || SUGGEST.mixed;
}

// ---------- reading a reply on the device ----------
const RX = {
  kind: /\b(thanks?|thank you|thx|appreciate|love (you|u|ya|this|it)|means (a lot|everything)|respect|cheers|grateful|proud|we go again|together|bless|legend|congrats|well done)\b|❤|🙏|💙|💚|💛|🤍|🤝|🫶/i,
  sorry: /\b(sorry|apologi[sz]e|apologies|my bad|i was wrong|out of line|emotional|shouldn'?t have said)\b/i,
  funny: /😂|🤣|😭|💀|😆|😅|\b(lol|lmao|haha+|hehe|jk|joking|banter)\b/i,
  confident: /\b(i'?m the best|best (player|in the world|in the league)|goat|world class|too good|unstoppable|ballon|nobody (can|stops)|no one (can|stops)|watch (this|me)|told you|just getting started|levels|on fire|can'?t stop me)\b/i,
  // Answering back: mild (cheeky) and hard (telling a fan where to go).
  mild: /\b(watch the game|did you (even )?watch|you don'?t know|stick to|talk less|who asked|nobody asked|ratio|stay mad|cope|seethe)\b/i,
  hard: /\b(shut up|get a life|go outside|touch grass|keep crying|stop crying|clown|haters?|you'?re blocked|block(ed|ing)? you|keyboard warrior|mind your own)\b/i,
  // Insults: harsh words about something, and personal ones about someone.
  harsh: /\b(pathetic|trash|garbage|useless|clueless|embarrassing|shameful|disgrace(ful)?)\b/i,
  personal: /\b(idiot|stupid|moron|dumb|loser|muppet|fraud)\b/i,
  profane: /\b(f+u+c+k+\w*|sh[i1]t\w*|b[i1]tch\w*|c[u*]nt\w*|bastard\w*|dickhead\w*|wank\w*|prick\w*|piss off|bollocks|assholes?|arseholes?|motherf\w*|stfu|wtf)\b/i,
  threat: /\b(kill|hurt you|smash your|find you|come for you|watch your back|i know where)\b/i,
  accuse: /\b(cheat(s|ed|ing|er|ers)?|corrupt(ion)?|(is|are|was|so) bent|bent (ref|refs|referee|officials?)|fix(ed|ing)? (the )?(game|match|result)|rigged|bribe[ds]?|paid off|on the take|racist)\b/i,
  criticise: /\b(ruined|robbed|shocking|awful|terrible|horrible|blame|fault|worst|incompetent|biased|clueless|hopeless|a joke|no idea)\b/i,
};
const TOPIC_RX = [
  ['referee', /\b(ref|refs|referee|referees|officials?|var|linesman|linesmen|whistle)\b/i],
  ['coach', /\b(coach|manager|gaffer|boss|tactics|formation|subbed|substituted|benched|dropped me|team selection)\b/i],
  ['fans', /\b(fans|supporters|you lot|booed|booing|boo boys|crowd|plastic|glory hunters?)\b/i],
  ['transfer', /\b(transfer|next club|new club|bigger club|my future|want(s|ed)? (a|to) move|leav(e|ing) (the club|this club|in the summer|in january)|sign(ing)? for|release clause|exit)\b/i],
  ['club', /\b(the club|this club|board|owners?|chairman|director|contract|wages|hierarchy)\b/i],
  ['teammates', /\b(team ?mates?|the lads|the boys|nobody passes|no one passes|never pass(es)? (to me|the ball)|our defen[cs]e|defenders|our keeper|midfield)\b/i],
  ['pundits', /\b(pundits?|studio|commentators?|experts?)\b/i],
  ['media', /\b(media|journalists?|press|papers?|reporters?|tabloids?|clickbait)\b/i],
  ['rival', /\b(rivals?|derby)\b/i],
];
// Ordinary words that start a sentence with a capital letter.
const STARTERS = new Set(('the a an i we you he she they it this that these those my our your his her their what why how when where who which '
  + 'watch thanks thank sorry stop shut next just not no yes yeah nah never always imagine keep get go come talk some all every if but and so '
  + 'love proud big good bad great well lol lmao haha okay ok fair respect cheers let let\'s don\'t can\'t won\'t didn\'t isn\'t wasn\'t only '
  + 'still maybe honestly mate bro guys lads ref referee refs fans coach boss manager club board people everyone nobody someone thats im '
  + 'one two three four five six seven eight nine ten first last again back see wait relay give take tell enjoy hope wish happy sad').split(' '));
const COMMON = new Set(['I', 'I\'m', 'I\'ll', 'I\'ve', 'I\'d', 'VAR', 'UCL', 'OK', 'Ok', 'GOAT', 'MOTM', 'LOL', 'LMAO', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'God', 'Champions', 'League', 'Europe', 'Cup']);

// A quick reading of a reply without Claude: tone, heat (0 calm to 3 explosive), topic, whether
// it is funny or an apology, and how a paper could print it ("" when it swears, threatens,
// accuses anyone, or may name someone). ctx: { names: words that are fine (the player, clubs),
// opp: the opponent's name, rival: true when answering the rival supporters' own post }.
export function readReply(text, ctx = {}) {
  const t = String(text || '').trim();
  const has = (k) => RX[k].test(t);
  const letters = t.replace(/[^A-Za-z]/g, '');
  const shouting = letters.length >= 10 && letters.replace(/[^A-Z]/g, '').length / letters.length > 0.7;
  const opp = String(ctx.opp || '').toLowerCase();
  let topic = (TOPIC_RX.find(([, rx]) => rx.test(t)) || [])[0] || (opp && t.toLowerCase().includes(opp) ? 'opponent' : null);
  // Answering rival supporters: "you lot" and "your fans" are them, not the player's own fans.
  if (ctx.rival && topic === 'fans') topic = 'rival';
  const target = ['referee', 'coach', 'fans', 'club', 'teammates'].includes(topic);
  let tone = 'calm';
  let heat = 0;
  const up = (h) => { heat = Math.max(heat, h); };
  if (has('sorry') || has('kind')) tone = 'kind';
  if (has('funny')) { tone = 'banter'; up(1); }
  if (has('confident')) { if (tone !== 'banter') tone = 'confident'; up(1); }
  if (has('mild')) { tone = has('funny') ? 'banter' : 'defensive'; up(1); }
  if (topic === 'transfer') up(2);
  if (has('criticise') && target) { tone = 'defensive'; up(2); }
  if (has('hard')) { tone = 'defensive'; up(2); }
  // Insulting your own fans is the worst of it; insulting a person who is a target, too.
  if (has('harsh')) { tone = 'rude'; up(target && topic === 'fans' ? 3 : 2); }
  if (has('personal')) { tone = 'rude'; up(target ? 3 : 2); }
  if (has('profane')) { tone = heat >= 2 || target ? 'abusive' : 'rude'; up(target ? 3 : Math.max(2, heat + 1)); }
  if (has('accuse') || has('threat')) { tone = 'abusive'; up(3); }
  // Shouting in capitals turns a lively reply into a row.
  if (shouting && heat >= 1) up(2);
  heat = Math.min(3, heat);
  if (!topic) topic = heat >= 1 && has('confident') ? 'self' : 'other';
  const apology = has('sorry') && heat <= 1;
  // A capitalised word that is not a known name or an ordinary first word may be a person. A
  // heated reply that may name someone, or that is about people (teammates, the coach, the
  // other side, pundits, reporters), is not printed: on the device there is no telling whether
  // it is about a real person.
  const ok = new Set([...(ctx.names || []).flatMap((n) => String(n).split(/\s+/)), ...COMMON]);
  const word = (w) => w.replace(/[^A-Za-z']/g, '');
  const maybeName = t.split(/(?<=[.!?])\s+/).some((sen) => sen.split(/\s+/).some((w, i) => {
    const x = word(w);
    return /^[A-Z][a-z]{2,}/.test(x) && !ok.has(x) && !(i === 0 && STARTERS.has(x.toLowerCase()));
  }));
  const aboutPeople = ['teammates', 'coach', 'opponent', 'rival', 'pundits', 'media'].includes(topic);
  const unsafe = has('accuse') || has('threat');
  const unprintable = unsafe || has('profane') || (heat >= 2 && (maybeName || aboutPeople));
  return { tone, heat, topic, funny: has('funny') && heat <= 2, apology, quote: unprintable ? '' : t, unsafe };
}

// ---------- what replies do to the career ----------
// Calm and kind replies: a little goodwill and attention, capped per game. Heated ones are
// incidents (engine/fallout.js).
export function replyEffects(replies) {
  let sentiment = 0;
  let fame = 0;
  let controversy = 0;
  let rep = 0;
  for (const r of replies || []) {
    if (r.apology) { sentiment += 0.04; rep += 0.1; continue; }
    if (r.heat >= 2) continue;
    if (r.tone === 'kind') { sentiment += 0.01; fame += 0.03; } else if (r.heat === 1) {
      fame += 0.08;
      controversy += 0.01;
      if (r.funny || r.tone === 'banter') sentiment += 0.01;
    }
  }
  const out = {};
  if (sentiment) out.sentiment = Math.min(0.05, +sentiment.toFixed(3));
  if (fame) out.fame = Math.min(0.3, +fame.toFixed(3));
  if (controversy) out.controversy = Math.min(0.03, +controversy.toFixed(3));
  if (rep) out.rep = Math.min(0.2, +rep.toFixed(2));
  return out;
}

// A fan the player answered posts a screenshot: always for a kind reply or a heated one, often
// for the rest. ctx: { state, b: { id, kind, match, vars, club, fameAfter }, social (its posts) }.
export function replyPosts(ctx, replies) {
  const { state, b, social } = ctx;
  const out = [];
  const v = varsOf(state, b);
  const f = factsOf(state, b);
  const day = !!(b.match && !isEvening(b.match));
  for (const r of replies || []) {
    const p = social.find((x) => x.id === r.post);
    if (!p) continue;
    const rng = rngFor(state.seed, r.id, 'shot');
    const toUser = r.to ? r.toUser : answersBack(p.account) && ['fan', 'nationfans'].includes(p.account.kind) ? p.account.name : null;
    if (!toUser) continue;
    const tone = REPLY_TONES.includes(r.tone) ? r.tone : 'calm';
    const chance = tone === 'kind' || r.heat >= 2 ? 1 : tone === 'banter' ? 0.7 : 0.4;
    if (!rng.chance(chance)) continue;
    const said = new Set();
    const text = line(rng, SHOT[tone], f, v, said, day);
    if (!text) continue;
    const followers = b.fameAfter?.followers?.x || 5000;
    const likes = Math.max(20, Math.round(followers * (r.heat >= 2 ? 0.01 : 0.003) * rng.lognormal(0.6)));
    const good = tone === 'kind' || tone === 'calm' || tone === 'banter' || tone === 'confident';
    const shot = {
      id: `${b.id}:r:${r.id}`, platform: 'x', phase: b.kind === 'event' ? 'event' : 'after', at: 170, rel: 'ft',
      account: { fictional: true, id: `fan-r-${r.id}`, name: toUser, handle: null, kind: 'fan', followers: Math.round(400 + rng.next() * 3000) },
      text, media: { kind: 'photo', caption: r.deleted ? 'Screenshot of your reply (since deleted)' : 'Screenshot of your reply' },
      metrics: { likes, reposts: Math.round(likes * rng.float(0.1, 0.3)), replies: Math.round(likes * rng.float(0.03, 0.08)), views: Math.round(likes * rng.float(40, 90)) },
      viral: r.heat >= 3, labels: [SIM], accountLabel: ACCOUNT_FICTIONAL, about: r.id,
      comments: [],
    };
    const bank = good ? SHOT_ON.good : SHOT_ON.bad;
    const taken = new Set([toUser]);
    for (let i = 0; i < 2; i++) {
      const t = line(rng, bank, f, v, said, day);
      if (t) shot.comments.push({ user: freshFanName(rng, taken), text: t, likes: Math.max(1, Math.round(likes * rng.float(0.01, 0.06))) });
    }
    out.push(shot);
  }
  return out;
}

// ---------- Claude's reactions, checked ----------
// A fan line Claude wrote is used only when it keeps to the rules: short, no handles or links,
// no rumours or sources, nobody named but the player (`names` are words that may not appear:
// real people from the registry).
const NO_GO = /@|https?:|www\.|\.com\b|#|\b(sources?|exclusive|insider|reportedly|according to|told me|i hear|i'?m hearing|here we go|dm me|leak(ed|s)?|confirmed)\b/i;
export function cleanFanLine(text, names = []) {
  let t = String(text ?? '').replace(/\s+/g, ' ').trim().replace(/^["'“”‘’]+|["'“”‘’]+$/g, '');
  if (!t || t.length > 140) return '';
  if (NO_GO.test(t) || RX.profane.test(t) || RX.threat.test(t) || RX.accuse.test(t)) return '';
  const low = t.toLowerCase();
  if (names.some((n) => n && low.includes(String(n).toLowerCase()))) return '';
  return t;
}
