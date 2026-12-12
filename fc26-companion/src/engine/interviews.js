// Interviews the player actually gets, decided by the competition's access rules (never
// unlimited access): super-flash and flash after Champions League games, the mixed zone,
// pre-match press conferences, and occasional feature interviews. Real journalists ask the
// questions only where the registry allows it; otherwise the reporter is unnamed.
import { SIM, SIM_INTERVIEW_NOTE, SIM_INTERVIEW_NOTE_UNNAMED, SIM_LIVE_NOTE, SIM_PANEL_NOTE, SIM_PANEL_LIVE_NOTE } from './labels.js';
import { canAppear, outlet, person, REG } from './registry.js';
import { result, compInfo, isDecisive, roleGroup, isCleanSheet, isPointsGame, ageAt } from './career.js';
import { interviewersFor, mainRightsHolder } from './context.js';
import { fill, pickLine } from './util.js';
import { stageOf } from './fame.js';
import { rngFor } from './rng.js';

// ---------- answer tones and their effects ----------
// What an answer does to the public picture. One interview counts as one impression (its
// answers are averaged), and world.js caps what a single night of interviews can move.
const TONES = {
  humble: { label: 'Humble', effects: { sentiment: 0.02, rep: 0.2 } },
  team: { label: 'Team first', effects: { sentiment: 0.015 } },
  confident: { label: 'Confident', effects: { fame: 0.25, sentiment: 0.005, controversy: 0.02 } },
  honest: { label: 'Honest', effects: { rep: 0.25, sentiment: 0.01 } },
  deflect: { label: 'Keep it short', effects: {} },
  fiery: { label: 'Fire back', effects: { fame: 0.6, controversy: 0.12, rep: -0.2, sentiment: -0.01 } },
  walk: { label: 'Walk through without stopping', effects: { sentiment: -0.02 } },
  // Naming a favourite on the UCL Today desk: a bit of fun, no effect.
  pick: { label: 'Your pick', effects: {} },
};
// The most one night of interviews can change, whatever was said.
export const NIGHT_CAP = { sentiment: [-0.05, 0.04], fame: [-0.5, 0.8], rep: [-0.5, 0.5], controversy: [-0.1, 0.2] };
export const toneLabel = (t) => TONES[t]?.label || t;
// The tones an answer in the player's own words can have (walking past is not an answer).
export const LIVE_TONES = ['humble', 'team', 'confident', 'honest', 'deflect', 'fiery'];
// What an answer in the player's own words is about, as the wrap-up reads it, and how much noise
// it makes (engine/vocab.js).
import { TOPICS, HEAT_WORDS } from './vocab.js';
export { TOPICS, HEAT_WORDS };
// How the question a player walked out on came across.
export const WALK_RATED = ['fair', 'provocative', 'silly'];
// How a live interview ended: the interviewer wrapped up, the player finished it, the player
// walked out, or the club's press officer stepped in.
export const END_HOW = ['natural', 'player', 'walkout', 'officer'];
// Who asked: a tag per asker in an interview with several (see engine/ai.js).
const TAG = /^[A-Z]{3,8}$/;
// The most questions a live interview keeps.
export const LIVE_MAX_TURNS = 16;
// The UCL Today desk by the tag its questions carry (a panel chat, below). Peter Schmeichel
// joins on knockout nights, as on the show.
export const DESK_TAGS = { KATE: 'kate-scott', THIERRY: 'thierry-henry', JAMIE: 'jamie-carragher', MICAH: 'micah-richards', PETER: 'peter-schmeichel' };
// Who the player named as their favourite on the desk: one of the desk, or all of them.
export const PANEL_PICKS = [...Object.keys(DESK_TAGS), 'ALL'];

function opt(id, tone, text) {
  return { id, tone, text, effects: TONES[tone].effects };
}

// ---------- question banks ----------
// Each entry: [question, [ [tone, answer, when?], ... ], when?]
// `when` keeps a question or answer to nights it fits (a list means all of them): goals2, goal1,
// scored, nogoal, hat, pen (every goal a penalty), notpen, good, poor, att, notatt, attacking
// (attacker or midfielder), gk, notgk, def, back (goalkeeper or defender), cs (clean sheet),
// saves3, win, notwin, points (a game for league points), tie (a knockout tie), friendly, home,
// away, young (23 or under), notyoung.
const Q = {
  bigWin: [
    ['What does a night like this mean to you?', [
      ['humble', 'It means a lot, but it is for the whole team. My teammates made it easy for me tonight.'],
      ['confident', 'I knew before the game I would get chances. When they come, I take them.', 'scored'],
      ['confident', 'I felt sharp from the warm-up. I knew they would test me, and I was ready.', 'gk'],
      ['confident', 'I wanted the ball in every big moment tonight. That is the player I want to be.', ['notgk', 'nogoal']],
      ['honest', 'Honestly, I am still taking it in. I have dreamed about nights like this since I was a kid.'],
      ['deflect', 'I am happy we won. Now we go again.', 'win'],
      ['deflect', 'I am happy with my own game. The result could have been better.', 'notwin'],
    ]],
    ['Talk us through the goals.', [
      ['humble', 'The movement was the team\'s work. I was just at the end of it.'],
      ['confident', 'I watched how their centre-backs stepped up. I knew the space would be there behind them.', 'attacking'],
      ['confident', 'I knew I could win the ball in the air at set pieces. Tonight they went in.', 'back'],
      ['honest', 'The first one I meant. The second one, I will be honest, I just hit it and hoped.'],
      ['deflect', 'I will watch them back tonight. Right now I just want to enjoy it with the team.'],
    ], 'goals2'],
    ['Talk us through the goal.', [
      ['humble', 'The move was the team\'s work. I was just at the end of it.'],
      ['confident', 'I had seen the space earlier in the game. When it opened again, I knew where to be.'],
      ['honest', 'I just hit it and hoped, if I am honest. Sometimes that is football.'],
      ['deflect', 'I will watch it back tonight. Right now I just want to enjoy it with the team.'],
    ], ['goal1', 'notpen']],
    ['You took the penalty. What goes through your mind?', [
      ['confident', 'Nothing. I picked my spot before I put the ball down.'],
      ['honest', 'Nerves, if I am honest. You never feel completely calm.'],
      ['humble', 'The team won the penalty. I just had to finish the job.'],
      ['deflect', 'It went in. That is what matters.'],
    ], ['goal1', 'pen']],
    ['When did you feel it was going to be your night?', [
      ['honest', 'After the first one, everything felt a bit easier. That does not happen often.', 'scored'],
      ['honest', 'After my first save. When the first one goes well, the game comes to you.', 'gk'],
      ['honest', 'After my first few touches. Everything felt easy, and that does not happen often.', ['notgk', 'nogoal']],
      ['humble', 'I never think like that. You can play well for an hour and still lose.'],
      ['confident', 'From the warm-up. I felt sharp.'],
    ], 'good'],
    ['How much of tonight comes from the work nobody sees?', [
      ['humble', 'All of it. The staff do so much that people never see.'],
      ['honest', 'A lot. I stayed behind after training this week to work on my finishing.', 'scored'],
      ['honest', 'A lot. I stayed behind after training this week with the goalkeeping coach.', 'gk'],
      ['honest', 'A lot. I stayed behind after training this week to work on the details.', ['notgk', 'nogoal']],
      ['deflect', 'We work every day. Tonight it showed.'],
    ]],
    ['Talk us through the big save.', [
      ['humble', 'The defenders did the hard work. I just had to stay big and stay on my feet.'],
      ['confident', 'I had studied where their forwards like to finish. I trusted it.'],
      ['honest', 'There was a bit of luck in it too. You need that as a goalkeeper.'],
      ['deflect', 'It is my job. I will watch it back tomorrow.'],
    ], ['gk', 'saves3']],
    ['What does a clean sheet on a night like this mean to you?', [
      ['team', 'It belongs to the whole team. Everyone defended, from the front to the back.'],
      ['confident', 'That is what I am here for. I want one every game.'],
      ['honest', 'People notice the goals, but for me a clean sheet is the best part of the night.'],
      ['deflect', 'Good for the team. Next game.'],
    ], ['back', 'cs']],
    ['What will you do with the match ball?', [
      ['honest', 'It is going to my mum. She has been waiting for this longer than me.'],
      ['humble', 'I will get the boys to sign it. It belongs to them too.'],
      ['deflect', 'I have not thought about it yet.'],
    ], 'hat'],
    ['You were involved in almost everything tonight. Where does that come from?', [
      ['humble', 'The team found me in good positions. I tried to give the ball back in better ones.'],
      ['confident', 'I want the ball in the big moments. Tonight it went my way.'],
      ['honest', 'It was one of those nights when everything feels easy. They do not happen often.'],
    ], ['nogoal', 'notgk']],
  ],
  win: [
    ['A good result. How did you feel out there?', [
      ['team', 'We were together from the first minute. That is what I am proudest of.'],
      ['honest', 'I felt good, but I know I can do more. I want more from myself.'],
      ['deflect', 'Three points, that is what matters.', 'points'],
      ['deflect', 'We won. That is what matters.', 'notpoints'],
    ]],
  ],
  loss: [
    ['A tough night. What went wrong?', [
      ['honest', 'We were not good enough, and I include myself in that. I have to do more.'],
      ['team', 'We win together and we lose together. We will look at it and come back stronger.'],
      ['deflect', 'It is too early to say. We need to look at it calmly.'],
      ['fiery', 'I am angry. That cannot happen again, and I will say it inside the dressing room too.'],
    ]],
  ],
  lossScored: [
    ['You scored, but it was not enough. How do you feel?', [
      ['team', 'The goal means nothing if we lose. I would swap it for a point.'],
      ['honest', 'Mixed. Happy to score, but we gave them too much.'],
      ['deflect', 'Disappointed. That is all.'],
    ]],
  ],
  draw: [
    ['Do you see that as a point gained or two dropped?', [
      ['honest', 'Two dropped. We had the chances to win it.'],
      ['team', 'We showed character. A point away from home is not nothing.', 'away'],
      ['team', 'We showed character and kept going until the end.', 'home'],
      ['deflect', 'We take the point and move on.'],
    ], 'points'],
    ['It is level. How do you see the tie now?', [
      ['honest', 'It is open. We had the chances to take a lead into the next game.'],
      ['team', 'We showed character. There is still everything to play for.'],
      ['deflect', 'Nothing is decided. We go again.'],
    ], 'tie'],
    ['A draw tonight. What did you take from the game?', [
      ['honest', 'Useful minutes. We know what we need to work on.'],
      ['team', 'Good work from everyone. That is what these games are for.'],
      ['deflect', 'It was a good test.'],
    ], 'friendly'],
  ],
  pundits: [
    ['Some of the pundits have questioned whether you are ready for this level. What do you say to that?', [
      ['humble', 'They are entitled to their opinion. I just try to improve every day.'],
      ['confident', 'I think tonight answered that.', 'good'],
      ['confident', 'One game does not change what I can do. Judge me at the end of the season.', 'poor'],
      ['honest', 'It is fair to ask questions. I am young, I still have a lot to learn.', 'young'],
      ['honest', 'It is fair to ask questions. I know what I can do, and I keep working.', 'notyoung'],
      ['fiery', 'Some of them have made up their minds already. I play for my coach and my teammates, not for them.'],
    ]],
  ],
  hype: [
    ['There is a lot of attention on you right now. How do you handle it?', [
      ['humble', 'I try not to read too much. My family keeps me grounded.'],
      ['honest', 'It is new for me, I will not lie. Sometimes it is a lot.'],
      ['confident', 'I enjoy it. Pressure means people expect things from you, and I expect things from myself.'],
      ['deflect', 'I focus on football. The rest is noise.'],
    ]],
  ],
  record: [
    ['Your age has come up a lot tonight. Do records matter to you?', [
      ['humble', 'It is nice, but records are for later. I want to win things with this club.'],
      ['confident', 'Of course they matter. I want to break as many as I can.'],
      ['honest', 'I did not even know until someone told me after the game. It is a bit surreal.'],
    ]],
  ],
  transfer: [
    ['There has been a lot of talk about your future. Are you staying?', [
      ['deflect', 'I have a contract here and I am focused on this season.'],
      ['honest', 'It is flattering when big clubs talk about you. But right now I am here and happy.'],
      ['confident', 'I want to play at the very top. That is no secret.'],
      ['team', 'My head is here, with my teammates. My agent deals with everything else.'],
    ]],
  ],
  nation: [
    ['People back home are following every game. What does that mean to you?', [
      ['humble', 'It means everything. I hope young kids back home see that it is possible.'],
      ['honest', 'I feel it. Every message from home gives me energy.'],
      ['confident', 'I want to put my country on the map in this sport.'],
    ]],
  ],
  // A short run off the bench with no goal or assist.
  cameo: [
    ['You came on late. What did you want to bring to the game?', [
      ['team', 'Energy and pressing. The coach wanted fresh legs, and I tried to give that.'],
      ['honest', 'I wanted to make an impact and I did not manage it. I will keep pushing for minutes.'],
      ['deflect', 'Whatever the coach asks for. I am ready whenever I am needed.'],
    ]],
    ['How hard is it to come into a game with so little time left?', [
      ['honest', 'It is hard, you have to be switched on from the first touch. But it is part of the job.'],
      ['humble', 'Every minute is a chance. I just want to help whenever the coach calls on me.'],
      ['confident', 'I want to play more, and I think I showed in those minutes that I can.'],
    ]],
  ],
  quiet: [
    ['It was a quieter night for you. How do you assess your own game?', [
      ['honest', 'Not my best. I know it, and I will work to change it.'],
      ['team', 'My job tonight was to help the team in different ways. I tried to do that.'],
      ['deflect', 'Some games are like that. Next one.'],
    ]],
  ],
  newClub: [
    ['How are you settling in at your new club?', [
      ['humble', 'Everyone has been welcoming. I am still learning how we play.'],
      ['confident', 'I feel at home already. I came here to win.'],
      ['honest', 'It is a big change, a new city, a new language at times. But I am enjoying it.'],
    ]],
  ],
  preview: [
    ['How are you feeling ahead of tomorrow?', [
      ['confident', 'Good. These are the games you want to play in.'],
      ['humble', 'We respect them a lot. We have prepared well and we are ready.'],
      ['deflect', 'Like any other game. We prepare the same way.'],
    ]],
    ['What do you expect from their defence?', [
      ['honest', 'They are very organised. We will need patience, and I will need to be clinical when the chance comes.'],
      ['confident', 'Every defence has spaces. We have studied where theirs are.'],
      ['deflect', 'You will see tomorrow.'],
    ], 'att'],
    ['What do you expect from their attack?', [
      ['honest', 'They have players who can hurt you in one moment. We have to stay concentrated for the whole game.'],
      ['confident', 'We know their patterns. If we do our jobs, they will not get much.'],
      ['deflect', 'You will see tomorrow.'],
    ], 'notatt'],
  ],
  // Written-press fallbacks, for when the night's main questions were already asked on TV.
  press: [
    ['What did the coach tell you before the game?', [
      ['team', 'To be brave and keep it simple. We did that for long spells.'],
      ['honest', 'To be patient. I was not always patient, but I tried.'],
      ['deflect', 'That stays in the dressing room.'],
    ]],
    ['What is next for you and the team?', [
      ['team', 'The next game. That is how we think here.'],
      ['confident', 'Winning things. That is why we are all here.'],
      ['deflect', 'Rest, recover, go again.'],
    ]],
    ['How is your relationship with the fans here?', [
      ['humble', 'They have been incredible with me from day one. I want to give them more nights like this.', 'good'],
      ['humble', 'They have been patient with me. I owe them better than tonight.', 'poor'],
      ['honest', 'They are demanding, and that is fair. It pushes me.'],
      ['deflect', 'I just want to make them happy.'],
    ]],
  ],
  // After a walk-out or answers that made headlines at a recent game (engine/fallout.js).
  falloutWalk: [
    ['You walked out of an interview after your last game. What happened?', [
      ['honest', 'I was frustrated and I let it show. I should have stayed and answered.'],
      ['humble', 'I owe the reporters an apology. It was not my best moment.'],
      ['fiery', 'I did not like the question. I would do the same again.'],
      ['deflect', 'That is in the past. I am here to talk about this game.'],
    ]],
  ],
  falloutReply: [
    ['Your reply to a fan online made a lot of headlines. Do you regret it?', [
      ['honest', 'I should not have replied like that. The frustration was real, but the words were wrong.'],
      ['humble', 'Yes. I reacted when I should have put the phone down. Lesson learned.'],
      ['fiery', 'No. People say what they want to me every day. Sometimes I answer.'],
      ['deflect', 'I am staying off my phone for a while. My football can do the talking.'],
    ]],
  ],
  falloutQuote: [
    ['What you said after your last game made a lot of headlines. Do you regret it?', [
      ['honest', 'Maybe the words were wrong, but the feeling was real.'],
      ['humble', 'Yes. I said things in the heat of the moment that should have stayed inside the dressing room.'],
      ['fiery', 'No. I meant every word.'],
      ['deflect', 'I said what I had to say. Now I let my football do the talking.'],
    ]],
  ],
  // UCL Today: the desk talks to the player after a big night (panelChat below). Each bank is
  // one panellist's kind of question: the host's welcome and goodbye, the technician's detail,
  // the sceptic's challenge. Light and professional, as the real desk is with its guests.
  panelOpen: [
    ['Welcome to the desk. What a night. How are you feeling?', [
      ['humble', 'Tired, happy and a bit overwhelmed. Thank you for having me.'],
      ['confident', 'Like I could play another ninety minutes. Nights like this are why I play.'],
      ['honest', 'Honestly, my legs are gone. But it is the best kind of tired.'],
      ['deflect', 'Good, good. Happy with the win.', 'win'],
      ['deflect', 'Good. Happy with my own game, less with the result.', 'notwin'],
    ]],
    ['You have come straight from the pitch to join us. Have you had a chance to take it in?', [
      ['honest', 'Not really. My phone has not stopped buzzing and I have not dared to look at it.'],
      ['humble', 'Not yet. I just want to get back in there and celebrate with the boys.', 'win'],
      ['humble', 'Not yet. Right now I am thinking about what we could have done better as a team.', 'notwin'],
      ['confident', 'I took it in out there. That is where I enjoy it most.'],
    ]],
  ],
  panelTech: [
    ['Talk me through the goal. What did you see before you shot?', [
      ['confident', 'I saw the keeper shift his weight early, so I went the other way.'],
      ['honest', 'Not much, honestly. I just knew I had to hit the target.'],
      ['humble', 'I saw my teammate\'s run first. The defender followed him and the space opened for me.'],
    ], ['goal1', 'notpen']],
    ['The penalty: did you know where it was going before you put the ball down?', [
      ['confident', 'Before I even picked the ball up. I never change my mind.'],
      ['honest', 'I changed my mind twice on the walk up. Do not tell the keeper.'],
      ['deflect', 'I will keep that one to myself. I might need it again.'],
    ], ['goal1', 'pen']],
    ['You scored more than once tonight. Which one did you enjoy most?', [
      ['honest', 'The first, because it settled my nerves.'],
      ['confident', 'The last one. I had pictured that one before the game.'],
      ['humble', 'None of them on their own. The win is what I will remember.', 'win'],
      ['humble', 'None of them, honestly. I would swap them all for a better result.', 'notwin'],
    ], 'goals2'],
    ['What were you looking for when you dropped into those pockets between the lines?', [
      ['confident', 'Their midfielders were slow to turn. Every time I got there, I knew I could face forward.'],
      ['honest', 'Time on the ball. When I get it there, I can hurt teams.'],
      ['team', 'The coach asked me to link the play. That is where the team needed me.'],
    ], ['attacking', 'nogoal']],
    ['You read the game so well tonight. What were you watching for?', [
      ['confident', 'Their striker likes to drift onto the shoulder. I stayed a step ahead of him all night.'],
      ['honest', 'The runners from midfield, mostly. They are the ones who hurt you.'],
      ['team', 'We defended as a unit. My job was easy with the players around me.'],
    ], 'def'],
    ['Talk me through your best save. Were you guessing?', [
      ['confident', 'No guessing. I had studied where he likes to finish.'],
      ['honest', 'A little bit, yes. Sometimes a goalkeeper needs the luck.'],
      ['humble', 'The defenders made him shoot from a hard angle. I just had to stay big.'],
    ], 'gk'],
  ],
  panelChallenge: [
    ['Where can you still get better? Be honest with us.', [
      ['honest', 'My decisions in the final third. I still rush things.', 'attacking'],
      ['honest', 'My passing out from the back. I still play it safe too often.', 'back'],
      ['humble', 'Everywhere. I am a long way from where I want to be.'],
      ['confident', 'Doing this every week. If I do, nobody will stop us.'],
      ['deflect', 'I will leave that to the coach.'],
    ]],
    ['I was not sure about you at the start of the season. Have I got it wrong?', [
      ['confident', 'You have. But I like proving people wrong.'],
      ['humble', 'You were right to wait. One night does not make a season.'],
      ['honest', 'Maybe you were right back then. I have worked hard since.'],
      ['fiery', 'You should watch more of our games.'],
    ]],
    ['There was a spell in the second half when you went quiet. What happened there?', [
      ['honest', 'I ran out of legs for ten minutes. It happens.'],
      ['team', 'We changed shape and I had a different job for a while.'],
      ['fiery', 'Quiet? I was still the best player on the pitch.'],
      ['deflect', 'We won the game. That is what matters.', 'win'],
    ], 'notgk'],
  ],
  panelClose: [
    ['Before we let you go, a message for the fans who travelled tonight?', [
      ['humble', 'Thank you. We heard you the whole game.'],
      ['confident', 'Keep coming. There are more nights like this ahead.'],
      ['team', 'This one is for you. We felt you behind us.', 'win'],
      ['team', 'We owe you one. We will make it up to you.', 'notwin'],
    ], 'away'],
    ['Before we let you go, what do you want to say to the fans tonight?', [
      ['humble', 'Thank you. The noise in there tonight was something else.'],
      ['confident', 'Get used to it. There are more nights like this ahead.'],
      ['team', 'This one is for you. We felt you behind us.', 'win'],
      ['team', 'We owe you one. We will make it up to you.', 'notwin'],
    ], 'home'],
  ],
  featureBackground: [
    ['Take us back to the beginning. When did you first believe you could play at this level?', [
      ['honest', 'Honestly? Not until quite recently. There were years I was not sure it would happen.'],
      ['humble', 'I never thought about levels. I just loved playing, and the people around me pushed me.'],
      ['confident', 'Since I was a kid. I always believed. Maybe I was the only one.'],
    ]],
    ['What is the hardest part of the life you have now?', [
      ['honest', 'Being away from family. People see the games, not the quiet evenings.'],
      ['humble', 'Nothing is hard compared to what my family did for me to get here.'],
      ['deflect', 'Football is a privilege. I do not complain.'],
    ]],
  ],
};

// Questions about a running topic rather than tonight's game: not repeated at consecutive games.
export const TOPIC_KEYS = new Set(['pundits', 'nation', 'hype', 'transfer', 'newClub', 'record', 'falloutWalk', 'falloutQuote', 'falloutReply']);

// cx (from nightCx) describes the night, so questions and answers fit what happened.
function fits(when, cx) {
  if (!when || !cx) return true;
  if (Array.isArray(when)) return when.every((w) => fits(w, cx));
  switch (when) {
    case 'goals2': return cx.goals >= 2;
    case 'hat': return cx.goals >= 3;
    case 'goal1': return cx.goals === 1;
    case 'scored': return cx.goals >= 1;
    case 'nogoal': return cx.goals === 0;
    case 'pen': return !!cx.pen;
    case 'notpen': return !cx.pen;
    case 'good': return cx.good;
    case 'poor': return !cx.good;
    case 'att': return cx.att;
    case 'notatt': return !cx.att;
    case 'attacking': return !!cx.attacking;
    case 'gk': return !!cx.gk;
    case 'notgk': return !cx.gk;
    case 'def': return !!cx.def;
    case 'back': return !!(cx.gk || cx.def);
    case 'cs': return !!cx.cs;
    case 'saves3': return (cx.saves || 0) >= 3;
    case 'win': return cx.res === 'W';
    case 'notwin': return cx.res !== 'W';
    case 'points': return !!cx.points;
    case 'notpoints': return !cx.points;
    case 'tie': return !cx.points && !cx.friendly;
    case 'friendly': return !!cx.friendly;
    case 'home': return !!cx.home;
    case 'away': return !cx.home;
    case 'young': return !!cx.young;
    case 'notyoung': return !cx.young;
    default: return true;
  }
}

// What the questions and answers may assume about the player's night.
function nightCx(state, m, extra = {}) {
  const group = roleGroup(m.position || state.player.position);
  const ci = compInfo(m);
  const age = ageAt(state, m.date)?.years;
  return {
    goals: m.goals.length, assists: m.assists.length, good: true,
    att: group === 'att', attacking: group === 'att' || group === 'mid', gk: group === 'gk', def: group === 'def',
    cs: isCleanSheet(m), saves: m.saves ?? 0, pen: m.goals.length > 0 && m.goals.every((g) => g.type === 'penalty'),
    res: m.played ? result(m) : null, points: isPointsGame(m), friendly: ci.type === 'friendly' || ci.type === 'intl-friendly', home: !!m.home,
    young: age != null && age <= 23,
    ...extra,
  };
}

function buildQuestions(key, rng, n = 2, cx = null, asked = null) {
  const bank = (Q[key] || []).filter(([text, , when]) => fits(when, cx) && !(asked && asked.has(`${key}-${hashQ(text)}`)));
  // An answer's id comes from its words, so a saved answer never points at a different one when
  // answers are added, filtered or reordered (an edited answer just reads as unanswered).
  return rng.sample(bank, Math.min(n, bank.length)).map(([text, answers]) => ({
    id: `${key}-${hashQ(text)}`,
    text,
    options: answers.filter(([, , when]) => fits(when, cx)).map(([tone, t]) => opt(`${tone}-${hashQ(t)}`, tone, t)),
  }));
}
function hashQ(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h.toString(36).slice(0, 5);
}

function pickInterviewer(rng, ids) {
  const ok = ids.filter((id) => canAppear(id, 'interviewer'));
  return ok.length ? rng.pick(ok) : null;
}

// ---------- which interviews happen ----------

export function matchInterviews(ctx) {
  const { state, m, eco, stories, fsAfter, bundleId } = ctx;
  const out = [];
  if (!m.played) return out;
  const ci = compInfo(m);
  const res = result(m);
  const decisive = isDecisive(m);
  const stage = stageOf(fsAfter.fame).id;
  const g = m.goals.length;
  const has = (t) => stories.some((s) => s.type === t);
  const goodNight = g >= 2 || (g >= 1 && m.assists.length >= 1) || (m.rating ?? 0) >= 8.3 || m.motm;

  // A short run off the bench with nothing to show for it: the questions are about the minutes.
  const cameo = !m.started && (m.minutes || 0) < 30 && !g && !m.assists.length;
  const contextKeys = () => {
    if (cameo) return res === 'L' ? ['cameo', 'loss'] : ['cameo'];
    if (res === 'L') return g ? ['lossScored', 'loss'] : ['loss'];
    if (goodNight) return ['bigWin'];
    if (res === 'D') return ['draw'];
    if ((m.rating ?? 6.5) < 6.4 && !g && !m.assists.length) return ['quiet'];
    return ['win'];
  };
  const extraKeys = () => {
    const ks = [];
    if (has('record-age')) ks.push('record');
    if (has('overhyped') || ctx.openDoubts > 0) ks.push('pundits');
    if (has('transfer-saga')) ks.push('transfer');
    if (has('new-club')) ks.push('newClub');
    if (has('national-wave') || (eco.nation.depth >= 0.85 && stage >= 2)) ks.push('nation');
    if (stage >= 3 && has('breakout')) ks.push('hype');
    return ks;
  };

  const cx = nightCx(state, m, { good: goodNight || res === 'W' });
  // Different reporters ask different things: a question asked once tonight is not asked again,
  // and a topic question asked at either of the last two games waits for another night.
  const asked = new Set(ctx.recentAsked || []);
  const assemble = (kind, base, pre = []) => {
    const id = `${bundleId}:${kind}`;
    const qr = rngFor(state.seed, id, 'questions');
    const keys = [...contextKeys(), ...extraKeys()];
    const max = kind === 'mixed' ? 3 : 2;
    const qs = [];
    const take = (k, n) => {
      const got = buildQuestions(k, qr, n, cx, asked);
      got.forEach((q) => asked.add(q.id));
      qs.push(...got);
    };
    // A walk-out or a controversial answer in the last fortnight: the second question is about it.
    const fb = falloutKey(ctx.recentFallout);
    take(keys[0], keys[0] === 'bigWin' && !fb ? 2 : 1);
    if (fb) take(fb, 1);
    for (const k of keys.slice(1)) {
      if (qs.length >= max) break;
      take(k, 1);
    }
    if (qs.length < 2 && keys[0] === 'bigWin') take('bigWin', 2 - qs.length);
    if (qs.length < 2 && res === 'W' && keys[0] !== 'bigWin' && keys[0] !== 'cameo') take('win', 1);
    if (!qs.length) take(keys[0], 1);
    if (!qs.length) take('press', 1);
    return finalize(state, { id, matchId: m.id, kind, questions: [...pre, ...qs.slice(0, max)], ...base });
  };

  // Champions League: super-flash with the main rights holder of the club's country
  if (ci.isUCL && (decisive || m.motm)) {
    const rh = mainRightsHolder(eco);
    let interviewer = null;
    let outletId = rh.outlet ? rh.outlet.id : null;
    let outletName = rh.name;
    if (outletId === 'tnt-sports' && m.broadcaster === 'amazon-prime') {
      outletId = 'amazon-prime';
      outletName = outlet('amazon-prime').name;
    }
    if (outletId) interviewer = pickInterviewer(rngFor(state.seed, bundleId, 'superflash-who'), interviewersFor(outletId).filter((p) => person(p).sim.voice === 'pitchside' || person(p).category === 'broadcast_reporter'));
    out.push(assemble('superflash', {
      title: 'Super-flash interview, pitch-side',
      outlet: outletId,
      outletName,
      interviewer,
      interviewerLabel: interviewer ? null : `${outletName} pitch-side reporter (no individual reporter verified, so unnamed)`,
      phase: 'after', at: 2, rel: 'ft',
      access: 'UEFA rules: a player with a decisive influence on the result gives at least one super-flash interview to the main rights holder of the club\'s country.',
      sources: ['uefa-art80', 'yahoo-ucl-tv-2627'],
    }));
  }

  // CBS (US rights holder) asks for one of its unilateral interviews when there is a story
  if (ci.isUCL && (m.motm || (decisive && stage >= 2) || has('record-age'))) {
    const cbs = pickInterviewer(rngFor(state.seed, bundleId, 'cbs-who'), ['nico-cantor']);
    out.push(assemble('flash', {
      title: 'Flash interview for CBS Sports (UCL Today)',
      outlet: 'cbs-sports',
      outletName: 'CBS Sports',
      interviewer: cbs,
      interviewerLabel: cbs ? null : 'CBS Sports reporter',
      phase: 'after', at: 9, rel: 'ft',
      access: m.motm
        ? 'UEFA rules: the Player of the Match gives at least four interviews; each club also gives two to every other unilateral rights holder, such as CBS in the US.'
        : 'UEFA rules: each club gives two interviews to every other unilateral rights holder; CBS asked for you.',
      sources: ['uefa-art80', 'pplus-ucltoday'],
    }));
  }

  // Domestic post-match interview with the live broadcaster
  if (!ci.isEuro && !ci.isIntl && (decisive || m.motm) && stage >= 2) {
    const lg = eco.league;
    const live = m.broadcaster && outlet(m.broadcaster) ? outlet(m.broadcaster) : null;
    const name = live ? live.name : lg.live?.length ? 'the live broadcaster' : 'the broadcaster';
    out.push(assemble('flash', {
      title: `Post-match interview${live ? `, ${live.name}` : ''}`,
      outlet: live ? live.id : null,
      outletName: name,
      interviewer: null,
      interviewerLabel: `${live ? live.name : 'Broadcaster'} reporter (no individual reporter verified, so unnamed)`,
      phase: 'after', at: 4, rel: 'ft',
      access: lg.id === 'pl'
        ? 'Premier League broadcasters agree interviewees in advance and name a shortlist of five by the 40th minute.'
        : lg.id === 'laliga'
          ? 'Under LaLiga\'s 2017 players\' guide, the broadcaster asks for one relevant player per team about 10 minutes before the end.'
          : 'Post-match interview with the broadcaster.',
      sources: lg.id === 'pl' ? ['gbn-pl-access'] : lg.id === 'laliga' ? ['laliga-guide-2017'] : [],
    }));
  }

  // UCL Today: the desk talks to the player of the night
  const pc = panelChat(ctx);
  if (pc) out.push(pc);

  // Mixed zone (written press): offered whenever the player played, unless the club has kept
  // the player away from the press after something explosive (engine/fallout.js).
  if (!ctx.mediaBan) {
    // Club correspondents cover club games; at internationals only the nation's own writers are there.
    const pool = (ci.isIntl ? (eco.nation.writers || []) : [...eco.people.reporters, ...eco.people.writers]).filter((p) => canAppear(p, 'interviewer'));
    const interviewer = pool.length ? rngFor(state.seed, bundleId, 'mixed-who').pick(pool) : null;
    const mz = assemble('mixed', {
      title: 'Mixed zone',
      outlet: interviewer ? person(interviewer).roles[0].org : null,
      outletName: interviewer ? outlet(person(interviewer).roles[0].org)?.name : 'Written press',
      interviewer,
      interviewerLabel: interviewer ? null : `Reporters from the written press (none in the registry covers this ${ci.isIntl ? 'national team' : 'club'}, so unnamed)`,
      phase: 'after', at: 40, rel: 'ft',
      access: ci.isUCL
        ? 'UEFA rules: several players who played walk the whole mixed zone; the first section is for broadcasters and club media, then the written press.'
        : 'Players pass through the mixed zone; nobody is obliged to stop for the written press.',
      sources: ci.isUCL ? ['uefa-art80'] : !ci.isIntl && !ci.isEuro && eco.league.id === 'pl' ? ['gbn-pl-access'] : [],
      canWalk: true,
    }, [{
      id: 'mz-stop',
      text: 'Reporters call your name as you come through. Do you stop?',
      options: [opt('stop-0', 'team', 'Stop and talk.'), opt('walk-0', 'walk', 'Keep walking, headphones on.')],
      gate: true,
    }]);
    out.push(mz);
  }
  return out;
}

// Feature interviews: at most one of each per season, when the career is big enough.
export function featureInterview(ctx, kind) {
  const { state, m, bundleId } = ctx;
  const rng = rngFor(state.seed, bundleId, kind);
  const cx = nightCx(state, m);
  if (kind === 'football-interview') {
    const who = canAppear('kelly-somers', 'interviewer') ? 'kelly-somers' : null;
    return finalize(state, {
      id: `${bundleId}:feature`, matchId: m.id, kind: 'feature',
      title: 'The Football Interview (BBC One)', outlet: 'bbc-sport', outletName: 'BBC Sport', interviewer: who,
      interviewerLabel: who ? null : 'BBC presenter',
      phase: 'next', at: 1500, rel: 'ft',
      access: 'A long-form sit-down interview, arranged with the club.',
      sources: ['goal-ff-cancelled'],
      questions: buildQuestions('featureBackground', rng, 2, cx).concat(buildQuestions('hype', rng, 1, cx)),
    });
  }
  if (kind === 'larguero') {
    const who = canAppear('manu-carreno', 'interviewer') ? 'manu-carreno' : null;
    return finalize(state, {
      id: `${bundleId}:radio`, matchId: m.id, kind: 'radio',
      title: 'El Larguero (Cadena SER): phone interview', outlet: 'cadena-ser', outletName: 'Cadena SER', interviewer: who,
      interviewerLabel: who ? null : 'Cadena SER presenter',
      phase: 'after', at: 180, rel: 'ft',
      access: 'Late-night radio; players sometimes call in after big nights. Translated from Spanish.',
      sources: ['wiki-larguero'],
      questions: buildQuestions('bigWin', rng, 1, cx).concat(buildQuestions('featureBackground', rng, 1, cx)),
    });
  }
  return null;
}

// UCL Today: on a big Champions League night the desk talks to the player, as the real show does
// with players and coaches after games (registry/programs.json, ucl-today guests). The host
// welcomes and says goodbye, the technician asks about the detail, the sceptic challenges, and
// Micah Richards asks who the player's favourite on the desk is. The player's answer to that is
// a pick (no effect on the career); the desk reacts to it on the show (broadcast.js).
const FAV_QUESTIONS = [
  'Most important question of the night: who is your favourite on this desk?',
  'Before you go, I have to ask. Who is your favourite pundit up here? Be honest.',
];
const FAV_ANSWERS = [
  ['KATE', 'Kate. Somebody has to keep you lot in line.'],
  ['THIERRY', 'Thierry. I grew up trying to copy him in the garden.'],
  ['JAMIE', 'Jamie, just to see the look on your face, Micah.'],
  ['MICAH', 'Micah. You asked the question, so I trust you.'],
  ['PETER', 'Peter. Goalkeepers have to stick together.', 'gk'],
  ['PETER', 'Peter. I would not dare say anyone else with him sitting there.', 'notgk'],
  ['ALL', 'All of you. I am not getting into trouble tonight.'],
];
// Who sits on the desk tonight, by tag: everyone cleared for simulated broadcasts, with the
// goalkeeper only on knockout nights.
export function panelTags(ci) {
  return Object.entries(DESK_TAGS).filter(([t, id]) => (t !== 'PETER' || ci.knockout) && canAppear(id, 'broadcast')).map(([t]) => t);
}

export function panelChat(ctx) {
  const { state, m, bundleId, fsAfter } = ctx;
  const ci = compInfo(m);
  if (!ci.isUCL || !m.played) return null;
  const g = m.goals.length;
  const goodNight = g >= 2 || (g >= 1 && m.assists.length >= 1) || (m.rating ?? 0) >= 8.3 || m.motm;
  const stage = stageOf(fsAfter.fame).id;
  // The desk wants the player of the night: Player of the Match, two goals or more, or a very
  // good night from someone already well known.
  if (!(m.motm || g >= 2 || (goodNight && (stage >= 3 || ci.final)))) return null;
  const tags = panelTags(ci);
  if (!tags.includes('KATE')) return null;
  const id = `${bundleId}:panel`;
  const rng = rngFor(state.seed, id, 'questions');
  const cx = nightCx(state, m, { good: true });
  const qs = [];
  const add = (key, by) => {
    if (tags.includes(by)) qs.push(...buildQuestions(key, rng, 1, cx).map((q) => ({ ...q, by })));
  };
  add('panelOpen', 'KATE');
  add('panelTech', 'THIERRY');
  add('panelChallenge', 'JAMIE');
  if (tags.includes('MICAH')) {
    const text = rng.pick(FAV_QUESTIONS);
    const options = FAV_ANSWERS.filter(([t, , when]) => (t === 'ALL' || tags.includes(t)) && fits(when, cx))
      .map(([t, a]) => ({ id: `pick-${hashQ(a)}`, tone: 'pick', text: a, effects: {}, pick: t }));
    qs.push({ id: `panelFav-${hashQ(text)}`, text, options, by: 'MICAH' });
  }
  add('panelClose', 'KATE');
  return finalize(state, {
    id, matchId: m.id, kind: 'panel',
    title: 'UCL Today: on the desk with the panel',
    outlet: 'cbs-sports', outletName: 'CBS Sports',
    interviewer: null,
    panel: tags.map((t) => DESK_TAGS[t]),
    interviewerLabel: 'The UCL Today desk',
    phase: 'after', at: 32, rel: 'ft',
    access: 'Players and coaches often join the UCL Today desk live after games, and the panel asks the questions. Micah Richards likes to ask guests who their favourite pundit is.',
    sources: ['pplus-ucltoday', 'goal-raya-micah', 'sb-raya-favourite', 'sk-tchouameni-kate'],
    questions: qs,
  });
}

// Which follow-up about recent fallout reporters ask, if any.
function falloutKey(recent) {
  const fb = recent || [];
  if (fb.some((x) => x.kind === 'walkout')) return 'falloutWalk';
  if (fb.some((x) => x.heat >= 2 && x.kind !== 'reply')) return 'falloutQuote';
  return fb.some((x) => x.heat >= 2) ? 'falloutReply' : null;
}
function falloutQuestion(recent, rng, cx) {
  const key = falloutKey(recent);
  return key ? buildQuestions(key, rng, 1, cx) : [];
}

export function pressConference(ctx) {
  const { state, m, bundleId } = ctx;
  const rng = rngFor(state.seed, bundleId, 'presser');
  const ci = compInfo(m);
  // Before the game: only the player's role and age count, never how the game went.
  const cx = nightCx(state, m, { goals: 0, assists: 0, cs: false, saves: 0, pen: false, res: null });
  return finalize(state, {
    id: `${bundleId}:presser`, matchId: m.id, kind: 'presser',
    title: ci.isUCL ? 'Pre-match press conference (day before)' : 'Pre-match press conference',
    outlet: null, outletName: 'Press room', interviewer: null,
    interviewerLabel: 'Reporters in the press room (unnamed)',
    phase: 'before', at: -1440,
    access: ci.isUCL ? 'UEFA rules: each club holds a press conference the day before, with the head coach and one player. The club chose you.' : 'The club put you up for the press conference.',
    sources: ci.isUCL ? ['uefa-art79'] : [],
    // Something the player said or did recently comes up first (engine/fallout.js).
    questions: [...falloutQuestion(ctx.recentFallout, rng, cx), ...buildQuestions('preview', rng, 2, cx)],
  });
}

function finalize(state, iv) {
  const choice = state.choices?.[iv.id] || null;
  const live = normalizeLive(choice?.live);
  if (live) return finalizeLive(iv, live);
  const answers = choice?.answers || {};
  const walked = iv.questions.some((q) => q.gate && answers[q.id] && answers[q.id].startsWith('walk'));
  const sum = {};
  const picked = [];
  for (const q of iv.questions) {
    const a = answers[q.id];
    if (!a) continue;
    const o = q.options.find((x) => x.id === a);
    if (!o) continue;
    picked.push({ q: q.text, a: o.text, tone: o.tone, gate: !!q.gate, ...(q.by ? { by: q.by } : {}), ...(o.pick ? { pick: o.pick } : {}) });
    if (q.gate && o.tone !== 'walk') continue; // stopping to talk is not itself an impression
    if (o.tone === 'pick') continue; // naming a favourite pundit is just for fun
    for (const [k, v] of Object.entries(o.effects)) sum[k] = (sum[k] || 0) + v;
    if (q.gate && o.tone === 'walk') break;
  }
  const counted = picked.filter((p) => (!p.gate || p.tone === 'walk') && p.tone !== 'pick').length;
  const effects = {};
  for (const [k, v] of Object.entries(sum)) effects[k] = Math.round((v / counted) * 10000) / 10000;
  // Answering a reporter's question means you stopped, even if "Do you stop?" was skipped.
  const stopped = picked.some((p) => !p.gate);
  const answeredAll = iv.questions.every((q) => answers[q.id] || (walked && !q.gate) || (q.gate && stopped));
  const quotes = picked.filter((p) => !p.gate && p.tone !== 'pick').map((p) => p.a);
  const tones = picked.filter((p) => !p.gate && p.tone !== 'pick').map((p) => p.tone);
  return {
    ...iv,
    labels: [SIM],
    note: iv.kind === 'panel' ? SIM_PANEL_NOTE : iv.interviewer ? SIM_INTERVIEW_NOTE : SIM_INTERVIEW_NOTE_UNNAMED,
    status: walked ? 'walked' : answeredAll ? 'answered' : picked.length ? 'partial' : 'pending',
    picked,
    quotes,
    tones,
    effects,
    mainTone: dominantTone(tones),
    pick: picked.find((p) => p.pick)?.pick || null,
    walkout: null,
  };
}

// An interview answered in the player's own words (a live interview with Claude asking). Each
// answer counts like a picked answer of the same tone, so the effects follow the same rules and
// the same nightly cap. An answer the wrap-up would not print (quote "") stays on the card but
// is not quoted anywhere. How loud each answer was (heat), a walk-out and the press officer
// stepping in are kept for the fallout (engine/fallout.js), which has its own effects.
function finalizeLive(iv, live) {
  const picked = live.turns.filter((t) => t.quote).map((t) => ({ q: t.q, a: t.quote, tone: t.tone, gate: false, live: true, ...(t.by ? { by: t.by } : {}), ...(t.heat != null ? { heat: t.heat } : {}) }));
  const toned = picked.filter((p) => p.tone);
  const sum = {};
  for (const p of toned) for (const [k, v] of Object.entries(TONES[p.tone].effects)) sum[k] = (sum[k] || 0) + v;
  const effects = {};
  for (const [k, v] of Object.entries(sum)) effects[k] = Math.round((v / toned.length) * 10000) / 10000;
  const tones = toned.map((p) => p.tone);
  const walked = live.end?.how === 'walkout';
  return {
    ...iv,
    labels: [SIM],
    note: iv.kind === 'panel' ? SIM_PANEL_LIVE_NOTE : SIM_LIVE_NOTE,
    // Walking out before answering anything is not an answered interview.
    status: walked && !live.turns.length ? 'walked' : 'answered',
    live: { at: live.at, turns: live.turns, ...(live.end ? { end: live.end } : {}) },
    walkout: walked ? { q: live.end.q || '', by: live.end.by || null, rated: live.end.rated || null, after: live.turns.length } : null,
    picked,
    quotes: picked.map((p) => p.a),
    tones,
    effects,
    mainTone: dominantTone(tones),
    pick: live.pick || null,
  };
}

const clip = (x, n) => String(x ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
// A saved live interview, checked whenever it is read: at most LIVE_MAX_TURNS questions, plain
// text, known tones, topics and heat. A walk-out before the first answer is kept (no answers).
export function normalizeLive(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.turns)) return null;
  const turns = raw.turns.slice(0, LIVE_MAX_TURNS).map((t) => {
    const out = {
      q: clip(t?.q, 300),
      a: clip(t?.a, 600),
      tone: LIVE_TONES.includes(t?.tone) ? t.tone : null,
      quote: typeof t?.quote === 'string' ? clip(t.quote, 400) : clip(t?.a, 400),
    };
    if (typeof t?.by === 'string' && TAG.test(t.by)) out.by = t.by;
    if (Number.isInteger(t?.heat) && t.heat >= 0 && t.heat <= 3) out.heat = t.heat;
    const topics = Array.isArray(t?.topics) ? [...new Set(t.topics.filter((x) => TOPICS.includes(x)))].slice(0, 3) : [];
    if (topics.length) out.topics = topics;
    if (t?.funny === true) out.funny = true;
    return out;
  }).filter((t) => t.q && t.a);
  const e = raw.end && typeof raw.end === 'object' && END_HOW.includes(raw.end.how) ? raw.end : null;
  const end = e ? {
    how: e.how,
    ...(e.line ? { line: clip(e.line, 200) } : {}),
    ...(typeof e.by === 'string' && TAG.test(e.by) ? { by: e.by } : {}),
    ...(e.how === 'walkout' && e.q ? { q: clip(e.q, 300) } : {}),
    ...(e.how === 'walkout' && WALK_RATED.includes(e.rated) ? { rated: e.rated } : {}),
  } : null;
  if (!turns.length && end?.how !== 'walkout') return null;
  const pick = PANEL_PICKS.includes(raw.pick) ? raw.pick : null;
  return { at: clip(raw.at, 30), turns, ...(end ? { end } : {}), ...(pick ? { pick } : {}) };
}

function dominantTone(tones) {
  if (!tones.length) return null;
  const c = {};
  tones.forEach((t) => (c[t] = (c[t] || 0) + 1));
  return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0];
}

export function applyAnswer(state, interviewId, questionId, optionId) {
  const choices = { ...(state.choices || {}) };
  const cur = choices[interviewId] || { answers: {} };
  choices[interviewId] = { ...cur, answers: { ...(cur.answers || {}), [questionId]: optionId } };
  return { ...state, choices };
}

// Saves an interview answered in the player's own words; it takes the place of any set answers
// picked before (they are kept, and come back if the live answers are removed).
export function saveLive(state, interviewId, record) {
  const live = normalizeLive(record);
  if (!live) return state;
  const choices = { ...(state.choices || {}) };
  choices[interviewId] = { answers: {}, ...(choices[interviewId] || {}), live };
  return { ...state, choices };
}

export function removeLive(state, interviewId) {
  const choices = { ...(state.choices || {}) };
  const cur = choices[interviewId];
  if (!cur?.live) return state;
  const { live, ...rest } = cur;
  if (Object.keys(rest.answers || {}).length) choices[interviewId] = rest;
  else delete choices[interviewId];
  return { ...state, choices };
}

export { TONES };
