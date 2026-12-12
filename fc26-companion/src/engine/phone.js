// The player's phone: texts, voice notes and missed calls from the people in the player's life,
// after every game and every piece of news, the way a phone fills up after a big night.
//
// Everyone here is fictional: a family group chat and a private thread with Mum (named the way the
// player's country says it), a best mate, an agent, the coach from the player's first club as a kid,
// the club's media officer and physio (a role at the club, never a real member of staff), the odd
// unknown number, and message requests from fictional fans. Never the real coach, teammates,
// officials or anyone else real, and nobody passes on a rumour, a source or a private conversation.
// The only words quoted back are the player's own, as the coverage printed them. The texts react only
// to what the owner logged: the agent names another club only when its interest or bid was logged.
//
// Same career in, same phone out: each game draws from its own seeded stream. The owner's quick
// replies are kept with the game they answer, in choices["<game id>:phone:<beat>"] (an option number).
import { rngFor } from './rng.js';
import {
  compInfo, result, roleGroup, nationInfo, kickoffMinutes, isEvening, isPointsGame, isCleanSheet, winnerGoal,
  ageAt, mediaName, firstNameOf, seasonOf,
} from './career.js';
import { findClubByName } from './registry.js';
import { fill, pickLine, parseDate, daysBetween, aOrAn, ordinal } from './util.js';
import { nationThe } from './phrases.js';
import { fanName } from './fictional.js';
import { SIM } from './labels.js';

export const PHONE_NOTE = 'Simulated messages. Everyone here is a fictional person in your career: nobody real sent them.';
const DAY = 1440;

// What the family is called on the phone, the way the player's country says it, and how Mum
// addresses the player. The texts themselves are in English.
const KIN = {
  en: { group: 'Family', mum: 'Mum', dad: 'Dad', gran: 'Gran', sis: 'Little sis', dear: 'love' },
  us: { group: 'Family', mum: 'Mom', dad: 'Dad', gran: 'Grandma', sis: 'Little sis', dear: 'sweetie' },
  es: { group: 'Familia', mum: 'Mamá', dad: 'Papá', gran: 'Abuela', sis: 'Hermanita', dear: 'mi amor' },
  de: { group: 'Familie', mum: 'Mama', dad: 'Papa', gran: 'Oma', sis: 'Schwesterchen', dear: 'Schatz' },
  fr: { group: 'Famille', mum: 'Maman', dad: 'Papa', gran: 'Mamie', sis: 'Petite sœur', dear: 'mon cœur' },
  it: { group: 'Famiglia', mum: 'Mamma', dad: 'Papà', gran: 'Nonna', sis: 'Sorellina', dear: 'tesoro' },
};
export function kinOf(state) {
  const n = nationInfo(state);
  if (n.id === 'US') return KIN.us;
  return KIN[n.language] || KIN.en;
}

// The flag of a country the registry knows (regional-indicator letters; England's own flag).
export function flagOf(n) {
  if (!n?.known) return '';
  if (n.id === 'GB-ENG') return '\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}';
  if (!/^[A-Z]{2}$/.test(n.id)) return '';
  return String.fromCodePoint(...[...n.id].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65));
}

function baseContacts(state) {
  const k = kinOf(state);
  const us = nationInfo(state).id === 'US';
  return {
    family: { id: 'family', name: k.group, avatar: '🏠', group: true, members: ['mum', 'dad', 'gran', 'sis'], about: `Group chat: ${k.mum}, ${k.dad}, ${k.gran} and ${k.sis}` },
    mum: { id: 'mum', name: k.mum, avatar: '❤️', about: 'Family' },
    mate: { id: 'mate', name: us ? 'Best friend' : 'Best mate', avatar: '🤝', about: 'Friends since school' },
    agent: { id: 'agent', name: 'Agent', avatar: '💼', about: 'Your agent' },
    coach: { id: 'coach', name: 'First coach', avatar: '🧢', about: 'Your coach at your first club, when you were a kid' },
  };
}
// The club's media officer and physio: a role at the club (or national team) on the day.
function clubContact(kind, club) {
  const nat = !!club.national;
  if (kind === 'media') return { id: `media:${club.id}`, name: `${nat ? 'Team media officer' : 'Media officer'} · ${club.short}`, avatar: '🎙️', about: `The ${nat ? 'national team' : 'club'}'s media officer: a fictional person, not a real member of staff` };
  return { id: `physio:${club.id}`, name: `Physio · ${club.short}`, avatar: '🩺', about: `A ${nat ? 'national team' : 'club'} physio: a fictional person, not a real member of staff` };
}

// ---------------------------------------------------------------- the words

// A script is a few lines in a row: [from, text], or { f, voice: seconds, t: transcript }, or
// { f, missed: calls }. {vars} come from phoneVars() and the game.
const FAM = {
  hattrick: [
    [['sis', 'HAT TRICK??????'], ['mum', '{FIRST}!!!!!! 😭😭😭😭'], ['dad', 'Three goals. I need to sit down.'], { f: 'gran', voice: 41, t: '…my darling! Three! I told the whole street, and the lady at the shop, and…' }],
    [['dad', "I've watched football my whole life. That's the best thing I've ever seen."], ['mum', "Your {dad} is crying. Don't tell him I told you."], ['dad', "I'm not."], ['sis', 'he is'], { f: 'gran', voice: 27, t: "…a hat-trick! Is that what they call it? Three goals!…" }],
    [['mum', 'THREE GOALS {dear}!!! 😭⚽️⚽️⚽️'], ['sis', "my phone has 200 notifications and they're all about you"], ['dad', 'Make sure you keep the match ball.'], ['sis', '{dadL} already cleared a shelf for it 💀']],
  ],
  brace: [
    [['mum', 'TWO GOALS!!! 😭😭'], ['dad', "Two. Should've been three 😉"], ['mum', '{dad}!!! Let them enjoy it'], ['sis', "ok you're officially the favourite child. for today"]],
    [['sis', 'two?? showing off now'], ['mum', 'So proud of you {dear} ❤️⚽️⚽️'], ['dad', 'Two goals. Clinical.']],
    [['dad', 'A brace. Good {night}.'], ['mum', 'I screamed so loud the neighbours came round 🙈'], ['sis', 'they stayed for the second half lol']],
  ],
  goalWin: [
    [['mum', 'GOOOOOL {dear}!!! ⚽️😭'], ['sis', '{mumL} has watched the replay 11 times'], ['mum', '12 ❤️']],
    [['dad', 'Good goal. Proud of you.'], ['sis', 'he screamed so loud the dog hid under the table'], ['dad', 'I celebrated a normal amount.']],
    [['mum', 'You scored!!! And we won!!! ❤️❤️'], ['dad', 'Goal and the win. Job done.']],
    [['sis', 'GOAL 🔥 i told all my friends that was my {sibling}'], ['mum', 'Everyone in the family group is sending the clip 😭❤️'], ['sis', 'this IS the family group {mumL}']],
    [['dad', '{score}. And you scored. Good {night}.'], ['mum', '❤️❤️❤️ Eat something before bed!']],
  ],
  goalDraw: [
    [['mum', 'A goal!!! ❤️ Shame about the result but so proud'], ['dad', 'You did your part. Good finish.']],
    [['sis', 'goal!! ok the draw is annoying but GOAL'], ['dad', 'Goals in tight games matter. Well done.']],
    [['dad', 'Good goal. A point is a point.'], ['mum', 'Proud of you {dear} ❤️⚽️']],
  ],
  goalLoss: [
    [['mum', 'You scored!! Sorry about the result {dear} ❤️'], ['dad', 'You did your job. Head up.']],
    [['dad', 'Good goal on a hard {night}. Proud of you.'], ['sis', 'the goal was so good tho 🫶']],
  ],
  assist: [
    [['mum', 'Was that your pass for the goal?? Your {dad} says it was!! 🙌'], ['dad', 'It was. Great assist.']],
    [['dad', "Great assist. People don't always see that work. I do."], ['mum', '❤️❤️']],
    [['sis', "an assist is basically a goal. i'm telling my friends it was a goal"], ['dad', 'It was an assist.'], ['sis', 'nobody asked {dadL}']],
  ],
  gkClean: [
    [['dad', "Clean sheet 🧤 That's the job."], ['mum', 'Nobody got past you {dear}!! ❤️']],
    [['mum', 'Every time they shot I closed my eyes 🙈 CLEAN SHEET!!'], ['sis', 'my {sibling} is a wall 🧱']],
  ],
  defClean: [
    [['dad', "Clean sheet. Nobody notices defenders until they make a mistake, and you didn't make one."], ['mum', '❤️🛡️']],
    [['mum', "They didn't score!!! Well done {dear} ❤️"], ['dad', 'Clean sheet. Good organising.']],
  ],
  win: [
    [['mum', 'Three points! Well done {dear} ❤️'], ['dad', 'Good win. Keep working.']],
    [['sis', 'we won!! (i only watched the second half)'], ['mum', 'Proud of you ❤️']],
    [['dad', 'Win. Good. Rest now.'], ['mum', 'And eat something!!']],
  ],
  winKO: [
    [['mum', 'Through to the next round!!! ❤️🙏'], ['dad', 'Knockout football. You win, you go on. Well done.']],
    [['sis', "we're THROUGH 🎉"], ['dad', 'Next round. Enjoy it tonight, then focus.']],
  ],
  draw: [
    [['mum', 'A point is a point ❤️ Proud of you'], ['dad', 'Tough game. You worked hard.']],
    [['dad', 'Draw. Not the worst result.'], ['sis', 'boring game but you looked good']],
  ],
  loss: [
    [['mum', "Proud of you whatever the score ❤️ Call me when you're on the bus"], ['dad', 'Tough one. Head up. You go again soon.']],
    [['sis', 'sorry about the game 🫂 want me to send you a meme'], ['mum', 'We love you {dear} ❤️']],
    [['dad', 'Bad nights happen. What matters is the next one.'], ['mum', '❤️❤️ Sleep well']],
  ],
  bench: [
    [['mum', "They didn't put you on? Your {dad} was shouting at the TV 🙄"], ['dad', "Be ready next time. Train like you're starting."]],
    [['sis', 'the camera showed you on the bench for 2 seconds and {mumL} screamed'], ['mum', 'You looked cold {dear}!! Wear a coat on the bench 😩']],
  ],
  cameo: [
    [['mum', 'So nice to see you get on!! ❤️'], ['dad', 'Every minute counts. Make the next ones count more.']],
    [['sis', 'you came on!! i saw you!!'], ['dad', 'Good to get minutes.']],
  ],
  red: [
    [['mum', 'What happened?? Are you ok??'], ['dad', "We'll talk tomorrow."], ['sis', '😬']],
    [['dad', 'Red card. Calm down, sleep, and we talk tomorrow.'], ['mum', 'Are you ok {dear}?? ❤️']],
  ],
  hurt: [
    [['mum', 'Are you hurt?? Please call me 😟'], ['dad', "Listen to the physio. Don't rush anything."]],
    [['sis', 'are you ok?? {mumL} is panicking'], ['mum', "I'm NOT panicking. Call me ❤️"]],
  ],
  finalWon: [
    [['mum', 'CHAMPIONS 🏆🏆🏆 {dear}!!!!!'], ['dad', "I've waited my whole life to see someone from this family lift a trophy."], ['sis', '{dadL} is crying for real this time'], { f: 'gran', voice: 52, t: "…my darling, a trophy! I'm so proud, the whole family is here, everybody say hello…" }],
    [['sis', 'WE WON {COMPCAPS} 🏆😭'], ['mum', "I can't breathe 😭😭❤️"], ['dad', 'Winners. Enjoy every second of tonight.']],
  ],
  finalLost: [
    [['mum', 'You were amazing to get there. Come home soon ❤️'], ['dad', 'Finals hurt. Remember this feeling. It will help you next time.']],
    [['dad', "Losing a final is the hardest thing in football. We're proud of you."], ['sis', 'sending you the biggest hug 🫂']],
  ],
};
// Before kick-off, by occasion.
const PRE = {
  final: [
    [['mum', "I haven't slept {dear}. Good luck ❤️🙏"], ['dad', 'Finals are for winning. Enjoy it, and play your game.'], ['sis', 'if you win i want the medal for a day'], { f: 'gran', voice: 19, t: '…good luck my darling, the whole family is watching…' }],
    [['dad', 'A final. Breathe, enjoy the walk out, then play your game.'], ['mum', "We're all in our shirts already ❤️🙏"], ['sis', 'bring the trophy home pls']],
  ],
  firstEver: [
    [['mum', 'First game!!! Good luck {dear} ❤️'], ['dad', 'Just play. Same as always.']],
    [['dad', 'Your first game. Enjoy it. You earned it.'], ['mum', "I'm so nervous and I'm not even playing 😭❤️"]],
  ],
  newClub: [
    [['mum', 'First game for {club}!!! Good luck {dear} ❤️'], ['dad', 'New shirt, same you. Just play.']],
    [['dad', 'First game for {club}. Make them glad they signed you.'], ['sis', 'wear the new shirt well 😌']],
  ],
  firstIntl: [
    [['dad', 'Wearing the shirt of your country {tonight}. {flag}'], ['mum', "We're so proud of you ❤️{flag}"], { f: 'gran', voice: 26, t: '…for your country! Make us proud, my darling…' }],
  ],
  uclKo: [
    [['dad', 'Champions League knockout {tonight}. Enjoy every minute of it.'], ['mum', '🙏🙏🙏❤️']],
    [['mum', "Big night {dear}! We're all watching ❤️🙏"], ['sis', 'the champions league music goes hard ngl']],
  ],
  derby: [
    [['dad', 'Derby day. Keep your head, whatever happens.'], ['sis', 'beat them pls my friends support them 😭']],
    [['mum', 'Derby {tonight}! Be careful out there {dear} 🙏'], ['dad', 'Big game. Stay calm, play simple.']],
  ],
  big: [
    [['mum', "Good luck {tonight} {dear} ❤️🙏 We'll all be watching"], ['dad', 'Enjoy it. Play your game.']],
    [['dad', 'Big one {tonight}. Enjoy it.'], ['mum', '🙏❤️']],
  ],
  opener: [
    [['mum', 'First game of the season! Good luck {dear} ❤️'], ['sis', 'new season new you 💅']],
    [['dad', 'New season. Start the way you mean to go on.'], ['mum', '❤️🙏']],
  ],
  normal: [[['mum', 'Good luck {tonight} ❤️']], [['dad', 'Good luck. Enjoy it.']], [['sis', 'score {tonight}?? 👀']], [['mum', 'Good luck {dear}! Did you eat?']]],
};
// The best mate on transfer news, by what was logged.
const BID_MATE = {
  interest: '{bidClub}??? 👀👀',
  bid: 'wait {bidClub} actually made a bid?? 😳',
  rejected: 'they said no to {bidClub}?? 😂 imagine',
  accepted: "so you're going to {bidClub}??? tell me before the internet does pls",
};
// A line about how the goal went in, from Dad or the sister.
const GOAL_TYPE_LINE = {
  header: [['dad', 'That header. All those hours in the garden 😤'], ['sis', 'a header?? with THAT head 💀']],
  'free-kick': [['dad', "Free kick. I've been telling you to practise those since you were ten."], ['sis', 'free kick?? who even are you']],
  penalty: [['dad', 'Penalty. Calm as you like.'], ['mum', "I couldn't watch the penalty 🙈 Your {dad} told me"]],
  'long-range': [['sis', 'from WHERE 😭'], ['dad', 'From distance. Clean strike.']],
  solo: [['dad', 'Beat how many on that run? I lost count.'], ['sis', 'the run 😮‍💨']],
  volley: [['dad', 'That volley. Clean as anything.'], ['sis', 'that volley 😮‍💨 actually unreal']],
  chip: [['sis', 'the chip 😭 so disrespectful i love it'], ['dad', 'A chip. Cheeky.']],
  bicycle: [['dad', 'AN OVERHEAD KICK. I have no words.'], ['sis', 'OVERHEAD KICK?????? 😱']],
  'tap-in': [['sis', 'tap-ins count double in this family'], ['dad', "Right place, right time. That's a skill."]],
  'one-on-one': [['dad', 'One-on-one and you kept your head. Good finish.'], ['sis', 'one on one and you just stayed calm?? i would have fainted']],
  rebound: [['dad', "Followed it in. That's how goals are scored."], ['sis', 'right place right time 😎']],
};
const POTM_LINE = [['dad', "Player of the Match. I'm framing it."], ['mum', 'PLAYER OF THE MATCH!!! 🏆❤️'], ['sis', 'player of the match?? ok fine you can be the favourite for a week']];
const LATE_LINE = [['mum', 'The winner {lateWhen}!!! My heart can’t take this {dear} 😭'], ['dad', "Late winner. That's character."]];
const UCL_LINE = [['dad', 'Champions League nights. Never take them for granted.'], ['mum', 'The Champions League music still gives me chills 😭❤️']];
const INTL_LINE = [['dad', 'For the country. {flag} Proud.'], ['mum', '{flag}{flag}{flag} ❤️']];
const MOMENT_LINE = {
  celebration: [['sis', "the celebration 💀 my friends are already copying it"], ['mum', 'What was that celebration {dear} 😂❤️']],
  skill: [['sis', 'that skill?? 🔥 where did that come from'], ['dad', 'Nice bit of skill. Do it when it helps the team.']],
  screamer: [['sis', 'that strike 🚀'], ['dad', 'What a strike.']],
  miss: [['dad', 'Forget the miss. The best players miss too. The next one goes in.'], ['mum', 'Everyone misses sometimes {dear} ❤️']],
  blunder: [['mum', 'Everyone makes mistakes {dear}. We love you ❤️'], ['dad', "One mistake doesn't make a game. Learn and move on."]],
  touchline: [['mum', 'Why were you so angry at the end?? Breathe {dear} 🙏'], ['dad', 'Keep your head. Always.']],
  fans: [['mum', 'The moment with the fans 🥹❤️'], ['sis', 'ok that moment with the fans was cute']],
};
const GRAN_GOAL = [
  { f: 'gran', voice: 34, t: '…my darling, I saw it! I saw the goal! Call your {granL}…' },
  { f: 'gran', voice: 22, t: '…GOAL! That was me shouting. The neighbour shouted too…' },
  ['gran', 'WELL DONE {FIRST}. LOVE {GRANCAPS}'],
];
const FAM_REPLIES = {
  base: [
    { t: '❤️ Love you all', back: [['mum', '❤️❤️❤️'], ['sis', 'ew. (love you too)']] },
    { t: 'Thanks 🙏', back: [['dad', '👍']] },
    { t: 'Stop sending the replay 😂', back: [['sis', 'never'], ['mum', "I'll send it to whoever I want 😤"]], needs: 'goal' },
  ],
  loss: [
    { t: '❤️', back: [['mum', '❤️']] },
    { t: 'Thanks, gutted', back: [['mum', 'Of course you are. Call me tomorrow ❤️']] },
    { t: 'We go again', back: [['dad', "That's the spirit."]] },
  ],
  red: [
    { t: "I'm ok, honestly", back: [['mum', 'Ok. Call me tomorrow anyway ❤️']] },
    { t: 'Sorry 😔', back: [['dad', 'Nothing to be sorry to us for. Learn from it.']] },
    { t: 'Can we not talk about it', back: [['sis', 'talk about what 👀'], ['mum', 'Ok {dear} ❤️']] },
  ],
  bench: [
    { t: "It's ok, next time", back: [['dad', "Train like you're starting."]] },
    { t: '😤', back: [['sis', 'use the anger. score next time']] },
    { t: 'Love you all', back: [['mum', '❤️❤️']] },
  ],
};

const MUM_PRIVATE = {
  red: [{ f: 'mum', missed: 2 }, ['mum', "Call me please. I just want to know you're ok ❤️"]],
  hurt: [{ f: 'mum', missed: 3 }, ['mum', 'Pick up!! Is it bad?? 😟']],
  walkout: [{ f: 'mum', missed: 1 }, ['mum', 'Why did you walk away from the interview? Were they rude to you? 😟']],
  heat: [['mum', '{dear}, what did you say in that interview? Your aunt keeps calling me 😩']],
  first: [['mum', "Your first goal. I recorded it on the TV with my phone. It's shaky, but it's ours ❤️"]],
  finalWon: [['mum', 'I hope you know how proud we are. Not because of the trophy. Because of you ❤️']],
  transfer: [['mum', 'Do you have enough blankets? Are you eating properly? Send me a picture of your fridge.']],
};
// Mum on her own on an ordinary night: comfort after a bad one, a word she keeps out of the group
// after a big one, and the everyday kind. Each is a list of scripts.
const MUM_MORE = {
  comfort: [
    [['mum', "I know you don't want to talk. Just send a heart so I know you're ok ❤️"]],
    [['mum', "Don't read the comments tonight. Promise me."]],
    [['mum', "You'll have days like this. Your {dad} still talks about his bad games, and he only played on Sundays 😅"]],
    [['mum', "Whatever they say on TV, you're still my favourite player ❤️"]],
  ],
  bench: [
    [['mum', 'Next time {dear}. Were you warm enough on the bench?']],
    [['mum', 'I watched the whole warm-up just to see you 🙈 Next time.']],
  ],
  proud: [
    [['mum', "I didn't want to say it in the group, but that's the best I've ever seen you play ❤️"]],
    [['mum', '{gran} had the sound up so loud the neighbours came round to watch 😂']],
    [['mum', "Remember to thank your teammates. Big nights are never one person's."]],
    [['mum', "I can't sleep. I keep watching it again on my phone 😭"]],
  ],
  care: [
    [['mum', 'Are you sleeping enough? You looked tired in the warm-up.']],
    [['mum', 'Eat something proper tonight, not just a protein bar.']],
    [['mum', 'Did you get the package I sent? There are socks in it. Wear them.']],
    [['mum', "Is it cold there? Wear the scarf. I don't care if it's not fashionable."]],
    [['mum', "Call {gran} this week. She's told the whole street you're famous."]],
    [['mum', 'Your old teacher stopped me at the shops to say she always knew you would make it 😂']],
    [['mum', "Your cousin's wedding is on a Saturday. I said you'd try. Don't be angry 🙈"]],
  ],
  // Before an away trip in Europe, and before the first game of an international break.
  travel: [
    [['mum', 'Text me when you land ✈️❤️']],
    [['mum', 'Safe flight {dear}. Text me when you get to the hotel.']],
  ],
  camp: [[['mum', 'Text me when you get to the camp ❤️{flag}']]],
};
const MUM_TRAVEL_REPLIES = [
  { t: 'Landed ✅', back: [['mum', '❤️ Good luck. Sleep early!']] },
  { t: 'At the hotel. Love you', back: [['mum', 'Love you more. Eat something!']] },
];
const MUM_REPLIES = [
  { t: "I'm fine {mum} ❤️", back: [['mum', 'Ok ❤️ Sleep well']] },
  { t: 'Call you tomorrow', back: [['mum', 'You had better 😤❤️']] },
  { t: 'Love you', back: [['mum', 'Love you more ❤️']] },
];

const MATE = {
  hattrick: ["HAT-TRICK {FIRST} 😭😭😭 I'm literally shaking", 'three?? THREE?? match ball is mine right', "a hat-trick... i'm telling everyone i taught you"],
  goal: ['{FIRST}!!! 🔥🔥', 'told the whole group chat you would score, I want credit', "GOAL 😤 that's my {bro}", 'saw the goal at the pub, the whole place went off', 'nah because that goal was CLEAN', 'different level {bro} 😤', 'i jumped so high i hit the lamp 😭', 'goal machine 🤖⚽️'],
  assist: ['the pass 😮‍💨 assist king', 'that assist was filthy {bro}', 'you did all the work and they get the goal? classic'],
  celebration: ["the celebration 💀💀 my little cousin's already doing it"],
  skill: ['that skill?? who taught you that. oh wait. me. in the park.'],
  screamer: ["from where?? 😭 that's not real"],
  bicycle: ['OVERHEAD KICK. are you serious 😭😭😭'],
  miss: ["how did you miss that 😭 I've watched it 30 times and I still don't know"],
  blunder: ["forget the mistake. ok I won't forget it but YOU should"],
  touchline: ['what happened at the end?? you looked fuming 😂'],
  fans: ['the moment with the fans 🥹 ok that was nice'],
  red: ['red card speedrun 💀 you ok tho?', 'what happened?? 😭 you ok'],
  loss: ["unlucky {bro}. you'll get them next time", "tough one. drinks on me when you're back. well, water. athlete."],
  bench: ['bench era 😭 jk your chance is coming', "they didn't bring you on?? criminal"],
  trending: ["you're trending {bro} I'm not even joking", "someone sent me your clip without knowing I know you 😭", 'my whole timeline is you rn'],
  walkout: ["THE WALKOUT 💀💀💀 it's everywhere", "you just walked off?? legend or villain, the internet can't decide"],
  walkSilly: ['that question was SO stupid, walking off was the right call 😂'],
  funny: ["“{quote}” I'm crying 😂😂", "“{quote}” 😂 that's going on a t-shirt"],
  heat: ["“{quote}”… {bro} 💀 you can't just say that", 'you said WHAT in the interview 😭'],
  reply: ['why are you fighting people in the comments 😭 log off', 'replying to randoms at this hour?? put the phone down'],
  deleted: ['screenshotted before you deleted it 📸 jk. or am I'],
  win: ['good win {bro} 👏', 'W 🔥'],
  finalWon: ["TROPHY!!! WE'RE CELEBRATING WHEN YOU'RE HOME 🏆", 'you won {compThe}?? my best mate won {compThe}??'],
  finalLost: ['gutted for you {bro}. proud of you though, honestly 🫂'],
  birthdayGoal: ['a goal on your birthday?? main character behaviour'],
  pre: ['scoring {tonight}? 👀', "big one {tonight} {bro}. score and I'll do your celebration at work tomorrow", "good luck {bro} 🙏 don't do anything stupid"],
};
const MATE_REPLIES = [
  { t: '😂😂😂', back: [['mate', '😂']] },
  { t: 'Thanks {bro}', back: [['mate', 'always 🤝']] },
  { t: "Can't talk, tired", back: [['mate', 'fair. sleep. legend 🐐']] },
];

const AGENT_REPLIES = [
  { t: 'Got it 👍', back: [['agent', 'Good. Rest well.']] },
  { t: 'Any interest from clubs?', back: [['agent', "There's always interest. Nothing I'd bring to you yet. Focus on the next game."]] },
  { t: 'Call me tomorrow', back: [['agent', "10am. Don't be late."]] },
];
const COACH_REPLIES = [
  { t: 'Thanks coach 🙏', back: [['coach', 'Proud of you.']] },
  { t: "Couldn't have done it without you", back: [['coach', 'You did the work. I just held the stopwatch.']] },
  { t: 'Still remember the cones 😂', back: [['coach', "Best drill ever invented. Don't let anyone tell you otherwise."]] },
];
const MEDIA_REPLIES = [
  { t: 'Sorry 🙏', back: [['media', "Thank you. We'll sort it together."]] },
  { t: 'I said what I said', back: [['media', 'I know. And now I have 40 emails. 😅']] },
  { t: 'Can we talk tomorrow?', back: [['media', '9:00, before training. Bring coffee.']] },
];
const PHYSIO_REPLIES = [
  { t: 'Thanks 🙏', back: [['physio', 'See you at 9.']] },
  { t: "It's fine honestly", back: [['physio', "That's what they all say. 9:00."]] },
  { t: 'Can I play next game?', back: [['physio', "Let's see how it settles. No promises."]] },
];

const COACH = {
  firstGoal: ['First of many. All those cones in the rain were worth it.', 'Your first goal. I remember your first one with us, too. Same smile, bigger stadium.'],
  firstUcl: ["A Champions League goal. I told everyone at the club {tonight}. They're putting your photo up in the clubhouse."],
  hattrick: ["Three goals. I coached you when your boots were bigger than you. Proud doesn't cover it.", "Another hat-trick. I've stopped being surprised. I haven't stopped being proud.", 'Three again. The kids at the club are asking if you were always this good. I tell them you were always this stubborn.'],
  drought: ['Goals come back. Keep getting into the box and keep your head calm. Same as always.'],
  red: ["You're better than that. Learn from it and move on."],
  comeback: ['Welcome back. One game at a time.'],
  breakout: ['People are starting to notice you. Keep your feet on the ground. Same habits.'],
  good: ['Good game. Keep working the way you are.', 'Watched it with the kids at the club. They all want to be you now. No pressure 😄'],
  callup: ['Your country. You worked for this since you were six. Enjoy every minute.'],
  captain: ['Captain. Lead the way you trained: first in, last out.'],
  transfer: ['New club, same you. Go and enjoy it.'],
  award: ['{award}. Still the hardest-working kid I ever coached.'],
  trophy: ['A winner\'s medal. From the cones in the rain to this. Proud of you.', 'Champions. Frame the medal, then go and win another one.'],
  debut: ['Proud of you. Remember where you started.'],
  birthday: ['Happy birthday. Still the hardest-working kid I ever coached.'],
};

const AGENT = {
  stageUp: ["Congratulations. As far as the media are concerned you're {aStage} now. My phone hasn't stopped. Your football comes first, I'll handle the rest.", "You're {aStage} now, according to the papers. I'm saying no to almost everything until the summer. Keep going."],
  bigNight: ['Big night. My phone has been ringing since full time. Keep your head down and keep doing exactly this.', "That's the kind of game that changes conversations. Enjoy it, then forget it."],
  heat: ['Saw the interview. Next time, call me before you say anything like that. Nothing on social media tonight.', "Don't read the comments. I'm handling the calls. We talk tomorrow."],
  heatTransfer: ["Please don't talk about your future in interviews. That's my job. Call me."],
  heatInside: ["Never criticise your own dressing room in public. Not even when you're right. Call me."],
  heatRef: ["If there's a charge, we deal with it. Say nothing else."],
  heatFans: ['The fans pay your wages. A sincere apology goes a long way. Want help with the words?'],
  walkFair: ['Walking out makes you the headline, not the game. Next time, give a boring answer and leave.'],
  walkOther: ['Honestly? Fair. But next time smile, say "next question" and walk off calmly.'],
  reply: ['Log off. Please. 🙏', "Whatever they said, they want a reaction. Don't give them one."],
  fine: ["The fine comes out of your wages, not mine 😅 Let's not make it a habit."],
  charge: ["We'll answer the charge properly. Leave it with me."],
  unsettled: ['Everyone is asking if you want to leave. Do you? Call me, not the press.'],
  finalWon: ['Winners get remembered. Enjoy tonight. We talk business another day.'],
  slump: ['Rough patch. Every player has one. Stop reading the ratings and watch the game back.'],
  drought: ["The goals will come. Don't force it, and don't read the noise."],
  milestone: ['{n} followers on {platform}. Brands notice numbers like that. Not yet though.'],
};

const MEDIA = {
  walkFair: ['You walked out?? Please call me before you speak to anyone else.'],
  walkSilly: ["I'll be honest, that question deserved it. But call me before you walk next time."],
  walkFictional: ["I've complained to their editor about that question. But we need to talk about walking out."],
  officer: ['Sorry I had to step in there. Let’s practise a few answers this week.'],
  heat: ['We need to talk about the interview. Tomorrow before training, 9:00.', 'Quick reminder for next time: "I\'ll leave that to the coach" is always an answer.'],
  warning: ["Formal word from the media team, I'm afraid. Let's keep the next one boring."],
  ban: ["Club decision: no press duties at the next game. I'll handle the requests."],
  offline: ['The club would like you off social media for a few days. Please. 🙏'],
  presser: ["You're in the press conference today, with the head coach. We meet 45 minutes before to go through likely questions.", 'Press conference today. Club tracksuit, and we go through the likely questions beforehand.'],
  welcome: ['Welcome to {club}! Media day tomorrow: photos, a short video for the club channels and your first interview. 9:30 at the training ground.'],
  captain: ["The armband means more media. I'll send you the schedule."],
  award: ['Congratulations! Could we film a short thank-you to the fans for the award, tomorrow after training?'],
  injury: ["I'll handle every media request while you recover. Focus on the rehab."],
};

const PHYSIO = {
  match: ["How's it feeling? Ice tonight: 20 minutes on, 20 off. Come in at 9 and we'll have a proper look."],
  injury: ['Rehab plan is in your inbox. Day one is tomorrow, 9:00. We get you back properly, not quickly.'],
  back: ['Cleared ✅ Ease in, and tell me straight away if anything feels off.'],
};

// Unknown numbers: a fan who got the number, an old teacher. Each is a script with the owner's
// possible replies.
const UNKNOWN = [
  { lines: ['is this {first}??', 'my cousin said this was your number 😭'], replies: [{ t: 'Who is this?', back: ["ok it's not you is it. sorry!! great game tho"] }, { t: 'Wrong number', back: ['sorry!! great game though 🙏'] }] },
  { lines: ["Hi! It's your old PE teacher. I always said you'd make it. (I said it to myself, but still.)"], replies: [{ t: 'No way! Hi! 😂', back: ['Proud of you. Keep going!'] }, { t: 'How did you get this number?', back: ["Your family gave it to me at the supermarket. Hope that's ok!"] }] },
  { lines: ['how much for the shirt you wore {tonight} 👀'], replies: [{ t: 'Not for sale 😂', back: ['worth a try. great game!!'] }, { t: 'Who is this?', back: ['a fan. a very big fan. sorry!!'] }] },
  { lines: ['I was the one with the sign behind the goal!! did you see it??'], replies: [{ t: 'I saw it! 🙌', back: ['NO WAY 😭😭 best day of my life'] }, { t: 'Who is this?', back: ['a fan with a sign 😅 sorry, a friend gave me your number'] }] },
];

// Message requests: fans in the DMs (fictional usernames).
const DM = {
  goal: ['that goal 🔥🔥🔥', 'goal of the season, no debate', 'I was there!! behind the goal!!', 'my little brother cried when you scored 🥹'],
  hattrick: ['HAT-TRICK HERO 🎩', "you're the reason I love football again", 'framing tonight forever'],
  loss: ['keep your head up, we know what you can do', 'next game. we go again 💪'],
  poor: ['you were invisible today tbh', 'not your day. it happens'],
  miss: ['what was that miss 💀', 'still thinking about that miss'],
  red: ['why the red 😭', 'we needed you out there'],
  walk: ['you were right to walk out', 'that walkout 😂 legend', 'walking out was disrespectful tbh'],
  heat: ['say sorry to the fans', 'you said what everyone was thinking', 'that interview 😭😭'],
  intl: ['all of {nationThe} is proud of you {flag}', 'proud of you from {nationThe} {flag}', 'representing us properly {flag}🙌'],
  generic: ['follow back pls 🙏', "my son wants your shirt for his birthday, he's 9 🥹", 'I named my dog after you', "you're way better than your rating in the game", "sign my shirt at the next away game? I'll be by the corner flag", "can you say hi to my little brother? he's your biggest fan", 'my whole school plays as you in the park', 'please reply, I have been waiting since your debut 😭', 'what boots do you wear? asking for my team', 'I got your name on my shirt this week 🙌', 'you replied to my cousin once and he still talks about it', 'are you coming to the fan day?? 🙏'],
};

const BIRTHDAY = [
  { at: 0, thread: 'family', lines: [['sis', 'HAPPY BIRTHDAY 🎉 I said it first, everyone else is late']] },
  { at: 450, thread: 'family', lines: [['mum', 'Happy birthday {dear}!!! {age} years old. I remember the day you were born like it was yesterday ❤️🎂'], ['dad', 'Happy birthday. Proud of you every day.'], { f: 'gran', voice: 48, t: '…(singing) Happy birthday to you… happy birthday dear {first}…' }], replies: 'family' },
  { at: 605, thread: 'mate', lines: [['mate', 'happy birthday {old} 🎂 getting on a bit now']], replies: 'mate' },
  { at: 660, thread: 'agent', lines: [['agent', "Happy birthday. A present is on its way. It's a watch. Don't tell anyone I'm generous."]], minStage: 2 },
  { at: 750, thread: 'coach', lines: [['coach', COACH.birthday[0]]], chance: 0.6 },
];

// ---------------------------------------------------------------- building

const dayStart = (date) => parseDate(date).getTime() / 60000;
const isoOfTs = (ts) => new Date(ts * 60000).toISOString().slice(0, 10);
const PLATFORM_NAME = { instagram: 'Instagram', x: 'X', tiktok: 'TikTok' };
const MILESTONES = [1e5, 1e6, 1e7, 1e8];
const round = (n) => (n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${+(n / 1e3).toFixed(1)}k` : String(n));
const lineOf = (x) => (Array.isArray(x) ? { f: x[0], t: x[1] } : x);

function phoneVars(state, extra = {}) {
  const k = kinOf(state);
  const n = nationInfo(state);
  const first = firstNameOf(state);
  const p = state.player.pronoun;
  return {
    dear: k.dear, mum: k.mum, dad: k.dad, gran: k.gran, sis: k.sis, GRANCAPS: k.gran.toUpperCase(),
    // How the little sister writes them, in lower case.
    mumL: k.mum.toLowerCase(), dadL: k.dad.toLowerCase(), granL: k.gran.toLowerCase(),
    first, FIRST: first.toUpperCase(), surname: mediaName(state),
    bro: p === 'he' ? 'bro' : p === 'she' ? 'girl' : 'mate',
    old: p === 'he' ? 'old man' : p === 'she' ? 'old lady' : 'old timer',
    sibling: p === 'he' ? 'brother' : p === 'she' ? 'sister' : 'sibling',
    flag: flagOf(n), nation: n.name, nationThe: nationThe(n.name), NATION: nationThe(String(n.name)).toUpperCase(),
    tonight: 'tonight', night: 'night',
    ...extra,
  };
}

// Everything the phone shows for a career: threads (newest first), each with its messages in time
// order and the owner's quick replies for the newest unanswered message; message requests; and the
// baseline for what counts as new before the phone is first opened.
export function phoneFor(state, world) {
  const contacts = baseContacts(state);
  const k = kinOf(state);
  const memberName = { mum: k.mum, dad: k.dad, gran: k.gran, sis: k.sis };
  const used = new Map();
  const beats = [];
  const requests = [];
  let reqCount = 0;
  let lastUnknown = -99;
  const bundles = world.bundles;
  const bday = /^\d{4}-\d{2}-\d{2}$/.test(state.player.birthDate || '') ? state.player.birthDate.slice(5) : null;

  bundles.forEach((b, bi) => {
    const rng = rngFor(state.seed, b.id, 'phone');
    const base = dayStart(b.date);
    const next = bundles[bi + 1];
    const nextGap = next ? daysBetween(b.date, next.date) : 99;
    const s0 = b.fameBefore?.stage?.id || 1;
    const s1 = b.fameAfter?.stage?.id || 1;
    let seq = 0;
    const keys = new Set();
    // A beat: some lines in one thread, the first `at` minutes after midnight on the bundle's date.
    // In a one-person thread every line is from the thread's contact. Its key is its own within the
    // bundle, so a quick reply answers that beat alone.
    const beat = (key0, thread, at, lines, vars, replies = null, club = b.club) => {
      let key = key0;
      for (let n = 2; keys.has(key); n++) key = `${key0}~${n}`;
      keys.add(key);
      let t = at;
      const msgs = [];
      lines.map(lineOf).forEach((x, i) => {
        if (i) t += x.gap ?? (x.voice ? rng.int(2, 6) : rng.int(1, 4));
        msgs.push({
          id: `${b.id}:ph:${key}:${i}`, thread, from: thread === 'family' ? x.f : thread, kind: x.voice ? 'voice' : x.missed ? 'missed' : 'text',
          text: x.t != null ? fill(x.t, vars) : '', secs: x.voice || 0, calls: x.missed || 0, ts: base + t, seq: seq++, bundle: b.id, beat: key,
        });
      });
      const opts = replies ? replies.filter((r) => !r.needs || vars[`has_${r.needs}`]).slice(0, 3) : null;
      beats.push({ key, thread, bundle: b.id, club, msgs, vars, replies: opts && opts.length ? opts : null });
    };
    const pickScript = (bank, name) => pickLine(rng, bank, used, `ph:${name}`) || [];
    const pickText = (bank, name) => pickLine(rng, bank, used, `ph:${name}`);
    const ctx = { state, b, bi, rng, beat, pickScript, pickText, nextGap, used };

    // The birthday, on the first entry on or after it.
    if (bday) {
      const prev = bundles[bi - 1];
      for (let y = Number((prev?.date || b.date).slice(0, 4)); y <= Number(b.date.slice(0, 4)); y++) {
        let d = `${y}-${bday}`;
        if (bday === '02-29' && !(y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0))) d = `${y}-02-28`;
        if (!(prev ? d > prev.date && d <= b.date : d === b.date)) continue;
        const age = ageAt(state, d)?.years;
        if (age == null) continue;
        const off = dayStart(d) - base;
        const vars = phoneVars(state, { age });
        for (const x of BIRTHDAY) {
          if (x.minStage && s0 < x.minStage) continue;
          if (x.chance && !rng.chance(x.chance)) continue;
          const replies = x.replies === 'family' ? FAM_REPLIES.base : x.replies === 'mate' ? MATE_REPLIES : null;
          beat(`bday-${y}-${x.thread}`, x.thread, off + x.at + (x.at ? rng.int(0, 40) : 1), x.lines, vars, replies);
        }
      }
    }

    if (b.kind === 'match') matchBeats(ctx);
    else eventBeats(ctx);

    // A new fame stage and follower milestones.
    const after = b.kind === 'match' ? kickoffMinutes(b.match) + 115 : 12 * 60;
    if (s1 > s0 && s1 >= 2) {
      const st = b.fameAfter.stage.name.toLowerCase();
      const vars = phoneVars(state, { aStage: `${aOrAn(st)} ${st}` });
      const at = after + rng.int(60, 140);
      beat('stage-agent', 'agent', at, [['agent', pickText(AGENT.stageUp, 'agent-stage')]], vars, AGENT_REPLIES);
      if (s1 >= 3) beat('stage-sis', 'family', at + rng.int(5, 30), [['sis', s1 >= 4 ? "people keep asking me for your autograph. i'm charging them" : 'my friends finally believe me that we are related 😌']], vars);
    }
    const f0 = b.fameBefore?.followers || {};
    const f1 = b.fameAfter?.followers || {};
    for (const plat of ['instagram', 'tiktok', 'x']) {
      const passed = MILESTONES.filter((n) => (f0[plat] || 0) < n && (f1[plat] || 0) >= n).pop();
      if (!passed) continue;
      const vars = phoneVars(state, { n: round(passed), platform: PLATFORM_NAME[plat] });
      const at = after + rng.int(50, 120);
      beat(`ms-${plat}`, 'family', at, [['sis', 'you just passed {n} on {platform} 😭 i want 1% commission']], vars);
      if (passed >= 1e6) beat(`ms-agent-${plat}`, 'agent', at + rng.int(30, 120), [['agent', pickText(AGENT.milestone, 'agent-ms')]], vars, AGENT_REPLIES);
      break;
    }

    // Message requests: fans in the DMs, more of them as the following grows.
    const total = (f1.instagram || 0) + (f1.x || 0) + (f1.tiktok || 0);
    reqCount = Math.max(reqCount, Math.round(total * 0.0015));
    if (s1 >= 2 || total >= 20000) {
      const v = phoneVars(state);
      const pool = dmPool(b, state);
      const n = Math.min(pool.length, rng.int(1, 2) + (b.kind === 'match' && b.match.goals.length >= 2 ? 1 : 0));
      for (const bank of rng.sample(pool, n)) {
        const text = fill(pickLine(rng, DM[bank], used, `ph:dm:${bank}`), v);
        requests.push({ id: `${b.id}:dm:${requests.length}`, user: fanName(rng), text, ts: base + after + rng.int(10, 240), bundle: b.id });
      }
    }

    // An unknown number now and then after a big night, never two close together.
    if (b.kind === 'match' && bi - lastUnknown >= 4) {
      const m = b.match;
      const big = m.goals.length >= 3 || (b.trending || []).length > 0 || (b.stories || []).some((s) => ['first-goal', 'first-ucl-goal', 'record-age'].includes(s.type)) || (s1 > s0 && s1 >= 3);
      if (big && rng.chance(0.55)) {
        lastUnknown = bi;
        const u = pickLine(rng, UNKNOWN, used, 'ph:unknown');
        const id = `unknown:${b.id}`;
        contacts[id] = { id, name: 'Unknown number', avatar: '❔', about: 'Not in your contacts' };
        const vars = phoneVars(state, { tonight: isEvening(m) ? 'tonight' : 'today' });
        beat('unknown', id, after + rng.int(120, 200), u.lines.map((t) => [id, t]), vars, u.replies.map((r) => ({ t: r.t, back: r.back.map((t) => [id, t]) })));
      }
    }
  });

  // The media officer and physio of the club (or national team) on the day.
  for (const bt of beats) {
    const kind = bt.thread.split(':')[0];
    if ((kind === 'media' || kind === 'physio') && !contacts[bt.thread]) contacts[bt.thread] = clubContact(kind, bt.club);
  }

  // The owner's replies, then the answers back.
  const msgs = [];
  for (const bt of beats) {
    msgs.push(...bt.msgs);
    const pickedRaw = state.choices?.[`${bt.bundle}:phone:${bt.key}`];
    const picked = Number.isInteger(pickedRaw) ? bt.replies?.[pickedRaw] : null;
    if (!picked) continue;
    const rr = rngFor(state.seed, bt.bundle, 'phone-reply', bt.key);
    let t = bt.msgs[bt.msgs.length - 1].ts + rr.int(1, 7);
    msgs.push({ id: `${bt.bundle}:ph:${bt.key}:me`, thread: bt.thread, from: 'me', kind: 'text', text: fill(picked.t, bt.vars), ts: t, seq: 1000, bundle: bt.bundle, beat: bt.key });
    picked.back.forEach((x, i) => {
      t += rr.int(1, 3);
      msgs.push({ id: `${bt.bundle}:ph:${bt.key}:back${i}`, thread: bt.thread, from: bt.thread === 'family' ? x[0] : bt.thread, kind: 'text', text: fill(x[1], bt.vars), ts: t, seq: 1001 + i, bundle: bt.bundle, beat: bt.key });
    });
  }

  // Threads, newest first, each with its messages in order and who said each.
  const byThread = new Map();
  for (const x of msgs) {
    if (!byThread.has(x.thread)) byThread.set(x.thread, []);
    byThread.get(x.thread).push(x);
  }
  const threads = [];
  for (const [id, list] of byThread) {
    const c = contacts[id] || { id, name: id, avatar: '💬' };
    list.sort((a, b2) => a.ts - b2.ts || (a.bundle === b2.bundle ? a.seq - b2.seq : 0));
    for (const x of list) {
      x.who = x.from === 'me' ? 'You' : c.group ? memberName[x.from] || x.from : c.name;
      x.date = isoOfTs(x.ts);
    }
    // Quick replies: the newest beat with options in the thread's latest game or news, unanswered.
    const last = list[list.length - 1];
    const mine = beats.filter((bt) => bt.thread === id && bt.bundle === last.bundle && bt.replies);
    const open = mine.length ? mine.reduce((p, bt) => (bt.msgs[0].ts >= p.msgs[0].ts ? bt : p)) : null;
    const answered = open && list.some((x) => x.from === 'me' && x.bundle === open.bundle && x.beat === open.key);
    const reply = open && !answered ? { key: `${open.bundle}:phone:${open.key}`, options: open.replies.map((r, i) => ({ i, text: fill(r.t, open.vars) })) } : null;
    threads.push({ ...c, messages: list, last, reply, labels: [SIM] });
  }
  threads.sort((a, b) => b.last.ts - a.last.ts);
  requests.sort((a, b) => b.ts - a.ts);
  const lastBundle = bundles[bundles.length - 1];
  const fresh = lastBundle ? msgs.filter((x) => x.bundle === lastBundle.id && x.from !== 'me').map((x) => x.ts) : [];
  return {
    threads,
    requests: { count: Math.max(reqCount, requests.length), items: requests.slice(0, 12) },
    // Before the owner first opens the phone, only the latest game's or news's messages are new.
    baseline: fresh.length ? Math.min(...fresh) - 1 : 0,
    note: PHONE_NOTE,
  };
}

// What is new: messages after what the owner has read in each thread. `saved` is settings.phone
// ({ base, read: { thread: ts } }), or nothing before the phone is first opened.
export function phoneUnread(phone, saved) {
  const byThread = {};
  let total = 0;
  let newest = null;
  for (const t of phone.threads) {
    const since = readSince(phone, saved, t.id);
    const fresh = t.messages.filter((x) => x.from !== 'me' && x.ts > since);
    if (!fresh.length) continue;
    byThread[t.id] = fresh.length;
    total += fresh.length;
    const top = fresh[fresh.length - 1];
    if (!newest || top.ts > newest.ts) newest = { ...top, threadName: t.name, group: !!t.group };
  }
  return { total, byThread, newest };
}

// The time up to which a thread has been read: messages after it are new.
export function readSince(phone, saved, threadId) {
  const base = Number.isFinite(saved?.base) ? saved.base : phone.baseline;
  return Math.max(base, Number(saved?.read?.[threadId]) || -Infinity);
}

// The reading state to save after opening a thread, or after "mark all read" (no thread).
export function markRead(phone, saved, threadId = null) {
  const base = Number.isFinite(saved?.base) ? saved.base : phone.baseline;
  if (!threadId) return { base: phone.threads.reduce((t, x) => Math.max(t, x.last.ts), base), read: {} };
  const read = { ...(saved?.read || {}) };
  const t = phone.threads.find((x) => x.id === threadId);
  if (t) read[threadId] = t.last.ts;
  // A thread read no further than the base needs no entry.
  for (const [id, ts] of Object.entries(read)) if (!(ts > base)) delete read[id];
  return { base, read };
}

// ---------------------------------------------------------------- after a game

function dmPool(b, state) {
  const out = ['generic'];
  if (b.kind !== 'match') return out;
  const m = b.match;
  if (m.goals.length >= 3) out.push('hattrick');
  else if (m.goals.length) out.push('goal');
  if (m.played && result(m) === 'L') out.push('loss');
  if (m.played && m.rating != null && m.rating < 6) out.push('poor');
  if ((m.moments || []).includes('miss')) out.push('miss');
  if (m.red) out.push('red');
  const inc = b.incidents || [];
  if (inc.some((x) => x.kind === 'walkout')) out.push('walk');
  else if (inc.some((x) => x.heat >= 2)) out.push('heat');
  if (compInfo(m).isIntl && nationInfo(state).known) out.push('intl');
  return out;
}

function matchBeats(ctx) {
  const { state, b, rng, beat, pickScript, pickText, nextGap } = ctx;
  const m = b.match;
  const ci = compInfo(m);
  const r = result(m);
  const g = m.goals.length;
  const a = m.assists.length;
  const group = roleGroup(m.position || state.player.position);
  const stories = new Set((b.stories || []).map((s) => s.type));
  const pre = new Set((b.preStories || []).map((s) => s.type));
  const moments = new Set(m.moments || []);
  const types = m.goals.map((x) => x.type);
  const win = winnerGoal(m);
  const winBase = win && win.min != null ? win.min - (win.added || 0) : null;
  const late = winBase != null && winBase >= 85;
  const cs = isCleanSheet(m);
  const inc = b.incidents || [];
  const heat = inc.reduce((h, x) => Math.max(h, x.heat || 0), 0);
  const walk = inc.find((x) => x.kind === 'walkout');
  const notices = new Set((b.notices || []).map((n) => n.kind));
  const trending = (b.trending || []).length > 0 || b.social.some((p) => p.viral && !p.account?.player);
  const stageUp = (b.fameAfter?.stage?.id || 1) > (b.fameBefore?.stage?.id || 1);
  const finalWon = ci.final && r === 'W';
  const finalLost = ci.final && r === 'L';
  const evening = isEvening(m);
  const ko = kickoffMinutes(m);
  const ft = ko + 115;
  const morning = () => (nextGap >= 2 ? DAY + rng.int(445, 600) : ft + rng.int(120, 170));
  const club = b.club;
  const compThe = b.vars?.comp || 'the competition';
  const vars = phoneVars(state, {
    tonight: evening ? 'tonight' : 'today', night: evening ? 'night' : 'day',
    opp: m.opponent, oppShort: findClubByName(m.opponent)?.short || m.opponent, score: `${m.score[0]}-${m.score[1]}`,
    compThe, COMPCAPS: compThe.replace(/^the /i, '').toUpperCase(), club: club.short,
    lateWhen: win?.added && winBase >= 90 ? 'in stoppage time' : winBase != null ? `in the ${ordinal(winBase)} minute` : '',
    has_goal: g > 0 || moments.size > 0,
  });
  const isBday = (state.player.birthDate || '').slice(5) === m.date.slice(5);
  const earlier = state.matches.filter((x) => x.date < m.date);

  // How big the night was: 0 ordinary to 3 enormous.
  let k = 0;
  if (g || a || (cs && (group === 'gk' || group === 'def')) || m.motm || moments.size || (ci.knockout && r === 'W')) k = 1;
  if (g >= 2 || stories.has('first-goal') || stories.has('first-ucl-goal') || (late && g) || m.red || trending || heat >= 2 || stageUp || finalLost || walk) k = 2;
  if (g >= 3 || finalWon || types.includes('bicycle') || heat >= 3 || stories.has('record-age') || (walk && walk.rated === 'fair')) k = 3;

  // ----- before kick-off -----
  const firstEver = !earlier.length;
  const newClubDebut = pre.has('new-club') && (b.preStories.find((s) => s.type === 'new-club')?.facts?.games || 0) === 0;
  const firstIntl = ci.isIntl && !earlier.some((x) => String(x.comp).startsWith('intl') || x.comp === 'world-cup');
  const seasonOpener = !earlier.some((x) => seasonOf(x.date) === seasonOf(m.date));
  const big = ci.final || ci.semi || (ci.isUCL && ci.knockout) || pre.has('derby');
  const preKind = ci.final ? 'final' : firstEver ? 'firstEver' : newClubDebut ? 'newClub' : firstIntl ? 'firstIntl' : ci.isUCL && ci.knockout ? 'uclKo'
    : pre.has('derby') ? 'derby' : big ? 'big' : seasonOpener ? 'opener' : rng.chance(0.22) ? 'normal' : null;
  if (preKind) beat('pre', 'family', ko - rng.int(80, 170), pickScript(PRE[preKind], `pre-${preKind}`), vars);
  if ((big || firstEver || newClubDebut) && rng.chance(0.6)) beat('pre-mate', 'mate', ko - rng.int(40, 120), [['mate', pickText(MATE.pre, 'mate-pre')]], vars);
  // Picked for the press conference the day before: the media officer's heads-up that morning.
  if ((b.interviews || []).some((iv) => iv.kind === 'presser')) beat('presser', `media:${club.id}`, ko - DAY - rng.int(90, 150), [['media', pickText(MEDIA.presser, 'media-presser')]], vars);
  // Mum before the trip: away in Europe, or off to the national team (the first game of the break).
  const prevGame = earlier.reduce((p, x) => (!p || x.date > p.date ? x : p), null);
  const sameBreak = ci.isIntl && prevGame && compInfo(prevGame).isIntl && daysBetween(prevGame.date, m.date) <= 7;
  if (ci.isIntl && !sameBreak && vars.flag && rng.chance(0.5)) beat('mum-travel', 'mum', ko - DAY - rng.int(240, 420), pickScript(MUM_MORE.camp, 'mum-camp'), vars, MUM_TRAVEL_REPLIES);
  else if (ci.isUCL && !m.home && rng.chance(0.45)) beat('mum-travel', 'mum', ko - DAY - rng.int(120, 300), pickScript(MUM_MORE.travel, 'mum-travel'), vars, MUM_TRAVEL_REPLIES);

  // ----- the family after the game -----
  let fam;
  if (!m.played) fam = pickScript(FAM.bench, 'fam-bench');
  else if (m.red) fam = pickScript(FAM.red, 'fam-red');
  else if (finalWon) fam = pickScript(FAM.finalWon, 'fam-final-won');
  else if (finalLost) fam = pickScript(FAM.finalLost, 'fam-final-lost');
  else if (g >= 3) fam = pickScript(FAM.hattrick, 'fam-hattrick');
  else if (g === 2) fam = pickScript(FAM.brace, 'fam-brace');
  else if (g === 1) fam = pickScript(r === 'W' ? FAM.goalWin : r === 'D' ? FAM.goalDraw : FAM.goalLoss, `fam-goal-${r}`);
  else if (a) fam = pickScript(FAM.assist, 'fam-assist');
  else if (cs && group === 'gk') fam = pickScript(FAM.gkClean, 'fam-gk');
  else if (cs && group === 'def') fam = pickScript(FAM.defClean, 'fam-def');
  else if (moments.has('injury')) fam = pickScript(FAM.hurt, 'fam-hurt');
  else if (!m.started && m.minutes < 25) fam = pickScript(FAM.cameo, 'fam-cameo');
  else fam = pickScript(r === 'W' ? (isPointsGame(m) ? FAM.win : FAM.winKO) : r === 'D' ? FAM.draw : FAM.loss, `fam-${r}`);
  fam = fam.slice();
  if (m.played && !m.red) {
    // A goal on the birthday, how the goal went in, a late winner, Player of the Match, the
    // occasion, a moment, Gran: each from someone other than whoever spoke last where the bank
    // allows it, and only a few, so the chat stays a chat.
    const cap = k >= 3 ? 4 : 3;
    let added = 0;
    const add = (opts) => {
      if (added >= cap || !opts?.length) return;
      const lastF = fam.length ? lineOf(fam[fam.length - 1]).f : '';
      const pool = opts.filter((x) => lineOf(x).f !== lastF);
      fam.push(rng.pick(pool.length ? pool : opts));
      added += 1;
    };
    if (isBday && g) add([['mum', 'A goal on your birthday!!! 🎂⚽️'], ['sis', 'a goal on your birthday?? the universe likes you']]);
    const special = types.find((t) => GOAL_TYPE_LINE[t]);
    if (g && g < 3 && special) add(GOAL_TYPE_LINE[special]);
    if (late && r === 'W' && g && win) add(LATE_LINE);
    if (m.motm) add(POTM_LINE);
    if (ci.isUCL && (g || ci.knockout) && rng.chance(0.5)) add(UCL_LINE);
    if (ci.isIntl && vars.flag && rng.chance(0.6)) add(INTL_LINE);
    const mo = ['celebration', 'skill', 'screamer', 'miss', 'blunder', 'touchline', 'fans'].find((x) => moments.has(x));
    if (mo) add(MOMENT_LINE[mo]);
    if (g && !fam.some((x) => lineOf(x).f === 'gran') && rng.chance(0.45)) add(GRAN_GOAL);
  }
  const famReplies = !m.played ? FAM_REPLIES.bench : m.red ? FAM_REPLIES.red : r === 'L' && !g ? FAM_REPLIES.loss : FAM_REPLIES.base;
  const famChance = k >= 1 ? 1 : !m.played ? 0.6 : r === 'W' ? 0.75 : 0.6;
  if (rng.chance(famChance)) beat('ft', 'family', ft + rng.int(4, 25), fam.slice(0, 8), vars, famReplies);

  // ----- Mum, on her own -----
  const firstGoal = stories.has('first-goal');
  let mum = null;
  if (m.red) mum = MUM_PRIVATE.red;
  else if (moments.has('injury')) mum = MUM_PRIVATE.hurt;
  else if (walk) mum = MUM_PRIVATE.walkout;
  else if (heat >= 2) mum = MUM_PRIVATE.heat;
  else if (firstGoal) mum = MUM_PRIVATE.first;
  else if (finalWon) mum = MUM_PRIVATE.finalWon;
  let mumAt = null;
  if (!mum) {
    if (m.played && r === 'L' && !g && !a && (m.rating == null || m.rating < 6.5) && rng.chance(0.6)) { mum = pickScript(MUM_MORE.comfort, 'mum-comfort'); mumAt = rng.int(40, 90); }
    else if (!m.played && rng.chance(0.4)) { mum = pickScript(MUM_MORE.bench, 'mum-bench'); mumAt = rng.int(10, 40); }
    else if (k >= 2 && rng.chance(0.4)) { mum = pickScript(MUM_MORE.proud, 'mum-proud'); mumAt = rng.int(80, 150); }
    else if (rng.chance(0.14)) { mum = pickScript(MUM_MORE.care, 'mum-care'); mumAt = rng.int(60, 140); }
  }
  // A red card or an injury she sees live; the interview only once it is out (the mixed zone is
  // about half an hour after the final whistle).
  if (mumAt == null) mumAt = mum === MUM_PRIVATE.red || mum === MUM_PRIVATE.hurt ? rng.int(2, 25) : mum === MUM_PRIVATE.walkout || mum === MUM_PRIVATE.heat ? rng.int(55, 95) : rng.int(60, 120);
  if (mum) beat('mum', 'mum', ft + mumAt, mum, vars, MUM_REPLIES);

  // ----- the best mate -----
  const mate = [];
  const fun = inc.find((x) => x.kind === 'answer' && x.funny && x.quote && x.quote.length <= 110);
  const hot = inc.find((x) => x.kind === 'answer' && x.heat >= 2 && x.quote && x.quote.length <= 110);
  const quote = walk ? '' : fun ? fun.quote : hot ? hot.quote : '';
  if (walk) mate.push(pickText(walk.rated === 'silly' ? MATE.walkSilly : MATE.walkout, 'mate-walk'));
  else if (fun) mate.push(pickText(MATE.funny, 'mate-funny'));
  else if (hot) mate.push(pickText(MATE.heat, 'mate-heat'));
  if (finalWon) mate.push(pickText(MATE.finalWon, 'mate-final'));
  else if (finalLost) mate.push(pickText(MATE.finalLost, 'mate-final-lost'));
  else if (g >= 3) mate.push(pickText(MATE.hattrick, 'mate-hattrick'));
  else if (g) mate.push(pickText(MATE.goal, 'mate-goal'));
  else if (a) mate.push(pickText(MATE.assist, 'mate-assist'));
  else if (m.red) mate.push(pickText(MATE.red, 'mate-red'));
  else if (!m.played) mate.push(pickText(MATE.bench, 'mate-bench'));
  else if (r === 'L') mate.push(pickText(MATE.loss, 'mate-loss'));
  const mo = types.includes('bicycle') ? 'bicycle' : ['screamer', 'celebration', 'skill', 'miss', 'blunder', 'touchline', 'fans'].find((x) => moments.has(x));
  if (mo && MATE[mo]) mate.push(pickText(MATE[mo], `mate-${mo}`));
  if (trending && !walk) mate.push(pickText(MATE.trending, 'mate-trending'));
  const myReplies = inc.filter((x) => x.kind === 'reply');
  if (myReplies.some((x) => x.deleted)) mate.push(pickText(MATE.deleted, 'mate-deleted'));
  else if (myReplies.length) mate.push(pickText(MATE.reply, 'mate-reply'));
  if (isBday && g) mate.push(pickText(MATE.birthdayGoal, 'mate-bday'));
  if (!mate.length && r === 'W' && m.played) mate.push(pickText(MATE.win, 'mate-win'));
  const mateChance = k >= 2 ? 0.95 : k === 1 ? 0.55 : 0.2;
  const aboutInterview = !!(walk || fun || hot);
  if (mate.length && rng.chance(mateChance)) beat('mate-ft', 'mate', ft + (aboutInterview ? rng.int(55, 100) : rng.int(8, 50)), mate.slice(0, 4).map((t) => ['mate', t]), { ...vars, quote }, MATE_REPLIES);

  // ----- the first coach, usually the next morning -----
  let coach = null;
  if (stories.has('first-ucl-goal')) coach = pickText(COACH.firstUcl, 'coach-ucl');
  else if (firstGoal) coach = pickText(COACH.firstGoal, 'coach-first');
  else if (g >= 3) coach = pickText(COACH.hattrick, 'coach-hattrick');
  else if (m.red) coach = pickText(COACH.red, 'coach-red');
  else if (stories.has('comeback') && m.played) coach = pickText(COACH.comeback, 'coach-comeback');
  else if ((b.stories.find((s) => s.type === 'drought')?.facts?.matches || 0) >= 6 && rng.chance(0.6)) coach = pickText(COACH.drought, 'coach-drought');
  else if (stories.has('breakout') && rng.chance(0.5)) coach = pickText(COACH.breakout, 'coach-breakout');
  else if (firstEver) coach = pickText(COACH.debut, 'coach-debut');
  else if (m.motm && rng.chance(0.25)) coach = pickText(COACH.good, 'coach-good');
  if (coach) beat('coach', 'coach', morning(), [['coach', coach]], vars, COACH_REPLIES);

  // ----- the agent -----
  const agent = [];
  const hotOne = inc.filter((x) => x.heat >= 2 && x.kind !== 'walkout').sort((x, y) => y.heat - x.heat)[0];
  if (walk) agent.push(pickText(walk.rated === 'fair' ? AGENT.walkFair : AGENT.walkOther, 'agent-walk'));
  if (hotOne) {
    const tp = (hotOne.topics || [])[0] || '';
    const bank = hotOne.kind === 'reply' ? AGENT.reply : tp === 'transfer' ? AGENT.heatTransfer : ['coach', 'club', 'teammates'].includes(tp) ? AGENT.heatInside : tp === 'referee' ? (notices.has('charge') ? null : AGENT.heatRef) : tp === 'fans' ? AGENT.heatFans : AGENT.heat;
    if (bank) agent.push(pickText(bank, `agent-heat-${tp || hotOne.kind}`));
  }
  if (notices.has('fine')) agent.push(pickText(AGENT.fine, 'agent-fine'));
  if (notices.has('charge')) agent.push(pickText(AGENT.charge, 'agent-charge'));
  if (notices.has('unsettled')) agent.push(pickText(AGENT.unsettled, 'agent-unsettled'));
  if (!agent.length) {
    if (finalWon) agent.push(pickText(AGENT.finalWon, 'agent-final'));
    else if ((g >= 3 || stories.has('record-age') || (ci.isUCL && g >= 2)) && !stageUp) agent.push(pickText(AGENT.bigNight, 'agent-big'));
    else if (stories.has('slump') && rng.chance(0.4)) agent.push(pickText(AGENT.slump, 'agent-slump'));
    else if (stories.has('drought') && rng.chance(0.25)) agent.push(pickText(AGENT.drought, 'agent-drought'));
  }
  if (agent.length) beat('agent', 'agent', ft + (walk || hotOne || notices.size ? rng.int(60, 120) : rng.int(30, 95)), agent.slice(0, 3).map((t) => ['agent', t]), vars, AGENT_REPLIES);

  // ----- the club's media officer -----
  const media = [];
  if (walk) media.push(pickText(walk.rated === 'fair' ? MEDIA.walkFair : (walk.by === 'TABLOID' || walk.by === 'FUN') && walk.rated === 'provocative' ? MEDIA.walkFictional : MEDIA.walkSilly, 'media-walk'));
  else if (inc.some((x) => x.kind === 'officer')) media.push(pickText(MEDIA.officer, 'media-officer'));
  else if (inc.some((x) => x.kind === 'answer' && x.heat >= 2)) media.push(pickText(MEDIA.heat, 'media-heat'));
  if (notices.has('warning') && !walk) media.push(inc.some((x) => x.kind === 'reply' && x.heat >= 3) ? pickText(MEDIA.offline, 'media-offline') : pickText(MEDIA.warning, 'media-warning'));
  if (notices.has('ban')) media.push(pickText(MEDIA.ban, 'media-ban'));
  if (media.length) beat('media', `media:${club.id}`, ft + rng.int(45, 90), media.slice(0, 3).map((t) => ['media', t]), vars, MEDIA_REPLIES);

  // ----- the physio -----
  if (moments.has('injury') && m.played) beat('physio', `physio:${club.id}`, ft + rng.int(30, 70), [['physio', pickText(PHYSIO.match, 'physio-match')]], vars, PHYSIO_REPLIES);
}

// ---------------------------------------------------------------- news

function eventBeats(ctx) {
  const { state, b, rng, beat, pickText } = ctx;
  const e = b.event;
  const noon = 12 * 60;
  const club = b.club;
  const vars = phoneVars(state, {
    club: club.short, award: e.name || 'the award', trophy: e.name || 'the trophy', years: e.years || '', fee: e.fee || '',
    bidClub: e.club?.short || e.club?.name || 'the club',
  });
  const fam = (lines, at = noon + rng.int(25, 90)) => beat('news', 'family', at, lines, vars, FAM_REPLIES.base);
  const one = (thread, text, at, replies) => beat(thread, thread, at, [[thread, text]], vars, replies);
  const media = (key, text, at) => { if (!club.national) beat(key, `media:${club.id}`, at, [['media', text]], vars); };
  switch (e.type) {
    case 'transfer':
      one('agent', e.loan ? 'The loan is done. Go and play every week.' : e.fee ? 'Done. {club}, {fee}. Now the work starts.' : 'Done. Welcome to {club}. Now the work starts.', noon - rng.int(30, 90), AGENT_REPLIES);
      fam(e.loan
        ? [['mum', 'On loan to {club}! Go and play every week ❤️'], ['dad', 'Games are what you need. Good move.'], ['sis', 'can i visit??']]
        : [['mum', 'A new city!! ❤️'], ['dad', '{club}. Proud of you. Work hard from day one.'], ['sis', 'can i visit?? i want to see the stadium']]);
      beat('mum', 'mum', noon + rng.int(100, 200), MUM_PRIVATE.transfer, vars, MUM_REPLIES);
      one('mate', 'you’re at {club}?? free tickets for life right', noon + rng.int(40, 150), MATE_REPLIES);
      one('coach', pickText(COACH.transfer, 'coach-transfer'), noon + rng.int(300, 480), COACH_REPLIES);
      media('welcome', pickText(MEDIA.welcome, 'media-welcome'), noon + rng.int(120, 240));
      break;
    case 'bid': {
      const line = {
        interest: "I've seen the reports about {bidClub}. It's early, and it's noise until it isn't. Say nothing, play well.",
        bid: '{bidClub} have made a bid. Let the clubs talk. You focus on the next game.',
        rejected: 'Your club turned down {bidClub}. That tells you what they think of you.',
        accepted: 'The clubs have agreed a fee. Now it’s about you. Call me tonight. No rush, but tonight.',
      }[e.status] || 'Let the clubs talk. You focus on the next game.';
      one('agent', line, noon + rng.int(5, 40), AGENT_REPLIES);
      if (e.status === 'accepted') fam([['dad', 'Big decision. Think about where you will play, not just the name.'], ['mum', 'Wherever you go, we come to watch ❤️']]);
      else if (e.status !== 'interest') fam([['mum', 'Are you moving?? Nobody tells me anything 😩'], ['sis', '{mumL} found out from the TV lol']]);
      if (rng.chance(0.6)) one('mate', BID_MATE[e.status] || BID_MATE.interest, noon + rng.int(30, 160), MATE_REPLIES);
      break;
    }
    case 'callup':
      if (e.team === 'senior') {
        fam([['dad', '{flag} Called up. I have no words. Proud.'], ['mum', 'PLAYING FOR {NATION} 😭😭{flag}'], { f: 'gran', voice: 33, t: "…for the national team! I'm telling the whole neighbourhood…" }, ['sis', 'can i have a shirt with your name 🥺']]);
        one('coach', pickText(COACH.callup, 'coach-callup'), noon + rng.int(240, 420), COACH_REPLIES);
        one('mate', 'INTERNATIONAL {FIRST} {flag}{flag}', noon + rng.int(30, 160), MATE_REPLIES);
      } else {
        fam([['mum', 'Under-21s! One step at a time {dear} ❤️{flag}'], ['dad', 'Good. Now earn the next one.']]);
      }
      break;
    case 'award':
      fam([['mum', '{award}!!! Where are you putting the trophy? NOT in a drawer.'], ['dad', 'Deserved.'], ['sis', 'can i hold it']]);
      one('agent', "{award}. Deserved. And it doesn't hurt at the negotiating table 😉", noon + rng.int(10, 60), AGENT_REPLIES);
      one('coach', pickText(COACH.award, 'coach-award'), noon + rng.int(300, 480), COACH_REPLIES);
      media('award', pickText(MEDIA.award, 'media-award'), noon + rng.int(60, 180));
      break;
    case 'trophy':
      fam(rng.pick([
        [['sis', 'CHAMPIONS?????'], ['mum', 'CHAMPIONS!!! 🏆😭❤️'], ['dad', 'Remember this feeling. You earned every bit of it.'], { f: 'gran', voice: 29, t: '…champions! I watched the whole thing standing up, my darling…' }],
        [['mum', '{trophy}!!! 🏆🏆🏆'], ['dad', "I've waited my whole life to see one of us lift a trophy."], ['sis', 'ok you can have the big bedroom when you visit'], ['mum', "Send us a picture with the medal, we're printing it"]],
      ]));
      one('mate', rng.pick(['CHAMPIONS 🏆 you are never letting me forget this are you', 'a winner’s medal?? at the party tonight I’m telling everyone I’m your agent']), noon + rng.int(20, 120), MATE_REPLIES);
      one('agent', 'Trophies change conversations. Enjoy tonight, we talk next week 🏆', noon + rng.int(60, 200), AGENT_REPLIES);
      one('coach', pickText(COACH.trophy, 'coach-trophy'), noon + rng.int(240, 420), COACH_REPLIES);
      media('trophy', 'Celebration plans are in your email. Bring a jacket: the bus is open-top 😅', noon + rng.int(60, 180));
      break;
    case 'injury':
      beat('mum', 'mum', noon + rng.int(5, 30), [{ f: 'mum', missed: 2 }, ['mum', 'How bad is it? Do you want me to come? I can be on a plane tomorrow ❤️']], vars, MUM_REPLIES);
      fam([['dad', "Rest. Listen to the physios. Don't rush back."], ['sis', 'get well soon 🩹 i made you a playlist']], noon + rng.int(60, 150));
      beat('physio', `physio:${club.id}`, noon + rng.int(30, 90), [['physio', pickText(PHYSIO.injury, 'physio-injury')]], vars, PHYSIO_REPLIES);
      one('agent', "Rest. Don't read anything online. Your place isn't going anywhere.", noon + rng.int(40, 120), AGENT_REPLIES);
      one('mate', 'injured?? 😭 want me to come over with snacks and the console', noon + rng.int(60, 240), MATE_REPLIES);
      media('injury', pickText(MEDIA.injury, 'media-injury'), noon + rng.int(90, 200));
      break;
    case 'return':
      fam([['mum', 'Back in training!!! Be careful {dear} ❤️'], ['dad', 'Ease in. No hero stuff in the first week.']]);
      beat('physio', `physio:${club.id}`, noon + rng.int(10, 60), [['physio', pickText(PHYSIO.back, 'physio-back')]], vars, PHYSIO_REPLIES);
      one('mate', '{FIRST} IS BACK 🐐', noon + rng.int(60, 200), MATE_REPLIES);
      break;
    case 'contract':
      one('agent', e.years ? 'Signed. {years} more years. Now let’s win something.' : 'Signed. Now let’s win something.', noon - rng.int(20, 60), AGENT_REPLIES);
      fam([['dad', 'Proud. Now save some of it.'], ['mum', '❤️❤️❤️'], ['sis', 'so... about my birthday present']]);
      one('mate', 'dinner is on you. forever.', noon + rng.int(60, 200), MATE_REPLIES);
      break;
    case 'sponsor':
      one('agent', 'Deal is signed. The photo shoot is on your day off, sorry 😅', noon - rng.int(10, 40), AGENT_REPLIES);
      fam([['sis', 'free stuff?? for me?? 🥺'], ['dad', "Don't let it distract you."]]);
      one('mate', 'are you going to be on billboards now 😭', noon + rng.int(60, 200), MATE_REPLIES);
      break;
    case 'captain':
      fam([['mum', 'The captain!!! 😭❤️'], ['dad', 'Captain. Lead by example, not by shouting.'], ['sis', 'does this mean you get to boss people around']]);
      one('coach', pickText(COACH.captain, 'coach-captain'), noon + rng.int(240, 420), COACH_REPLIES);
      media('captain', pickText(MEDIA.captain, 'media-captain'), noon + rng.int(60, 180));
      break;
    default:
      break;
  }
}
