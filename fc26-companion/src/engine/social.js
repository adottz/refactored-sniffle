// The football internet around a match, platform by platform. Most posts are ordinary;
// a few travel. Real people never post here. Club and competition accounts appear only as
// "Simulated post" cards with factual in-career updates (a setting hides them); everything
// else comes from labelled fictional accounts or from the player's own posts.
import { SIM, RUMOR, ACCOUNT_FICTIONAL, ACCOUNT_SIM_POST, ACCOUNT_PLAYER, ACCOUNT_SIM_THREAD } from './labels.js';
import { FICTIONAL, fanAccount, fanChannel, rivalAccount, nationAccount, supportersAccount, fanName, freshFanName, officialClubAccount } from './fictional.js';
import { esClub } from './news.js';
import { REG } from './registry.js';
import { result, compInfo, roleGroup, isTopOpponent, isCleanSheet, isPointsGame, minuteLabel, wentToExtraTime } from './career.js';
import { fill, pickLine, pickWhere, clamp, ordinal } from './util.js';
import { engagementRate, stageOf } from './fame.js';
import { homeAway, minuteText } from './phrases.js';

const FA = Object.fromEntries(FICTIONAL.map((a) => [a.id, a]));
const TIER_RANK = { lower: 0, mid: 1, big: 2, elite: 3, giant: 4 };

// ---------- text banks ----------
// A line that assumes something about the game is { t, when }: it is used only when when(f) holds
// for the facts of this game (see gameFacts). Plain strings fit any game. Lines posted before
// kick-off only look at what is known then: the player's role and age, and the opponent.
const T = {
  fanPre: [
    { t: 'Big one tonight. {surname} to score first, calling it.', when: (f) => f.attacking },
    'If {surname} turns up, we win this.',
    'Nervous about this one. Need {surname} at {his} best.',
    'Matchday. Come on {club}.',
    'Team news in an hour. {surname} has to start. Let {him} cook.',
    { t: 'Big night for {surname} in goal. Keep it tight.', when: (f) => f.gk },
    { t: '{surname} and the back line need to be switched on tonight.', when: (f) => f.def },
  ],
  // After the game. Lines that react to a single moment live in fanLive, so the two never repeat.
  fanPos: [
    { t: '{surname} is on another level tonight.', when: (f) => !f.cameo },
    { t: 'What a sub. {surname} changed the game.', when: (f) => f.cameo && f.involved },
    { t: '{minutes} minutes on the pitch and {surname} still makes the difference.', when: (f) => f.cameo && f.involved && f.mins <= 20 },
    { t: 'Only {ageYears}. What a player {he} {is} going to be.', when: (f) => f.young },
    { t: 'Told everyone in August. {surname} is the real deal.', when: (f) => f.month !== 8 && f.stage <= 3 },
    { t: '{club}, give {him} whatever contract {he} wants.', when: (f) => !f.loss },
    { t: 'Not even close, {surname} was the best player on the pitch.', when: (f) => f.best },
    { t: 'Watching {surname} play is the most fun I have had all season.', when: (f) => f.outfield && f.month !== 8 && !f.cameo },
    { t: '{opp} will be having nightmares about {surname}.', when: (f) => f.attacking && f.involved && !f.loss },
    { t: 'What a night for {surname}. Remember this one.', when: (f) => (f.inv >= 2 || f.best) && !f.loss },
    { t: 'We lost, but {surname} was brilliant. Build the team around {him}.', when: (f) => f.loss && !f.cameo },
    { t: 'Gutted. {surname} deserved so much more from that.', when: (f) => f.loss },
    { t: 'Clean sheet, and {surname} made it look easy.', when: (f) => f.gk && f.cs },
    { t: '{surname} kept us in it tonight. What a keeper.', when: (f) => f.gk && f.saves >= 4 },
    { t: '{surname} did not give them a sniff all night.', when: (f) => f.def && f.cs },
    { t: 'Rock at the back tonight. {surname}.', when: (f) => f.def && f.conceded <= 1 },
  ],
  fanNeg: [
    { t: '{surname} was invisible tonight. Something has to change.', when: (f) => f.outfield && !f.involved && f.mins >= 45 },
    { t: 'All hype, no end product tonight.', when: (f) => f.attacking && !f.involved && f.stage >= 2 && !f.cameo },
    { t: 'Needs a rest. Looks completely out of ideas.', when: (f) => f.attacking && !f.involved && f.mins >= 45 },
    { t: 'Where was the work rate from {surname}?', when: (f) => f.outfield },
    'Not {his} night. Move on.',
    'Love {him} but that was rough.',
    { t: '{surname} will want at least one of those goals back.', when: (f) => f.gk && f.conceded >= 2 },
    { t: 'Tough night in goal for {surname}.', when: (f) => f.gk && f.conceded >= 1 },
    { t: '{surname} was caught out too often tonight.', when: (f) => f.def && f.conceded >= 1 },
  ],
  // During the match, when the player scores: reactions in the moment, never a verdict on the game
  fanLive: [
    { t: '{surname}!!! What a finish.', when: (f) => f.goalType !== 'penalty' },
    'GET IN. {surname}.',
    '{surname}! Of course it is {surname}.',
    { t: '{ageYears} years old. Ridiculous.', when: (f) => f.young },
    { t: 'That first touch. That finish. {surname}.', when: (f) => ['one-on-one', 'solo', 'chip', 'volley', 'long-range', 'tap-in', 'other'].includes(f.goalType) },
    { t: 'Somebody check on the {opp} defence.', when: (f) => f.goalType !== 'penalty' },
    { t: 'Ice cold from the spot. {surname}.', when: (f) => f.goalType === 'penalty' },
    { t: 'What a free kick from {surname}!', when: (f) => f.goalType === 'free-kick' },
    { t: 'What a header from {surname}!', when: (f) => f.goalType === 'header' },
  ],
  fanMixed: [
    { t: 'Quiet game from {surname} but the movement was there.', when: (f) => f.attacking && !f.involved && !f.cameo },
    { t: 'Decent shift. Not spectacular.', when: (f) => !f.cameo },
    { t: 'Not much time on the pitch for {surname} to make a difference.', when: (f) => f.cameo && !f.involved },
    { t: 'Off the bench and on the scoresheet. {surname} has to start the next one.', when: (f) => f.cameo && f.scored && !f.win },
    { t: 'At least {surname} gave us something. A point will have to do.', when: (f) => f.draw && f.involved && !f.cameo },
    { t: 'Nice goal from {surname}, but it changes nothing tonight.', when: (f) => f.loss && f.goals === 1 && !f.assists },
    { t: '{surname} scored and set one up, and we still lost. Says it all.', when: (f) => f.loss && f.goals >= 1 && f.assists >= 1 },
    { t: 'Two goals from {surname} and we still lost. Says it all.', when: (f) => f.loss && f.goals === 2 && !f.assists },
    { t: '{surname} did {his} bit. Not many others did.', when: (f) => f.loss && f.involved && !f.cameo },
    { t: 'Bit harsh on {surname}, the service was poor.', when: (f) => f.att && !f.involved },
    { t: 'Result matters more than how {surname} played tonight.', when: (f) => f.win },
    { t: 'Not much {surname} could do about the goal.', when: (f) => f.gk && f.conceded === 1 },
    { t: 'Quiet night for {surname} in goal. That is how we like it.', when: (f) => f.gk && f.cs && f.saves <= 2 },
    { t: 'Solid enough from {surname} at the back.', when: (f) => f.def && f.conceded <= 1 },
  ],
  rival: [
    { t: 'One good game and you lot think {surname} is the next big thing.', when: (f) => f.youngish && f.stage <= 3 },
    { t: 'Wait until {surname} plays a defence that actually defends.', when: (f) => f.attacking && f.involved && !f.topOpp },
    'Enjoy it. It will not last.',
    { t: 'Funny how {surname} only turns up against teams like {opp}.', when: (f) => f.involved && !f.topOpp },
    { t: 'One decent game in goal and suddenly {surname} is world class.', when: (f) => f.gk },
    { t: 'A clean sheet against {opp}. Hardly a test.', when: (f) => (f.gk || f.def) && f.cs && !f.topOpp },
  ],
  // Rival supporters after an ordinary game from the player
  rivalMixed: [
    'Is that it?',
    { t: 'Not much from {surname} tonight. Funny that.', when: (f) => f.attacking && !f.involved },
    { t: 'Lucky result for {club} tonight.', when: (f) => f.win },
    { t: '{surname} was fine. Just fine. Calm down, everyone.', when: (f) => f.stage >= 3 && !f.cameo },
  ],
  rivalNeg: [
    { t: 'And this is the player you were all comparing to legends?', when: (f) => f.stage >= 2 },
    '{surname} getting found out, as predicted.',
    { t: 'Quiet night for the wonderkid, then.', when: (f) => f.young },
    { t: 'Is that the keeper everyone was talking about?', when: (f) => f.gk && f.conceded >= 2 },
  ],
  memeGood: [
    { t: '{opp} defenders trying to track {surname} tonight: [photo: people chasing a bus]', when: (f) => f.attacking && f.involved },
    { t: '{surname} after being reminded {hes} only {ageYears}: [photo: a bored face]', when: (f) => f.young },
    { t: 'Me pretending I knew about {surname} before tonight: [photo: man nodding knowingly]', when: (f) => f.stage <= 3 },
    { t: '{opp} forwards after another {surname} save: [photo: a man staring at a wall]', when: (f) => f.gk && f.saves >= 3 },
  ],
  memeHatTrick: [
    '{surname} collecting the match ball like it is a parcel {he} ordered last week. [video]',
    { t: '{surname} at {ageYears} vs me at {ageYears}: [photo: a sofa]', when: (f) => f.young },
  ],
  memeMiss: [
    '{surname} from two yards: [photo: a rocket launching into space]',
    'The {side} fans after that miss: [photo: a crowd staring at the sky]',
  ],
  memeBlunder: [
    'The {side} back line after that mistake: [photo: a collapsing house of cards]',
  ],
  memeCelebration: [
    'Every park in the country tomorrow: the {surname} celebration. [video]',
  ],
  memeSkill: [
    '{surname} just did that to a professional defender. In {comp}. [video]',
  ],
  itk: [
    'Hearing {bigClub} had people at the game tonight to watch {surname}. More soon.',
    '{bigClub} have asked about {surname}\'s situation. Early stages.',
    'Told {surname} is on {bigClub}\'s list for the summer. Nothing advanced yet.',
  ],
  // Reacting to what the player said after the game (only to answers the owner chose)
  fanFiery: [
    'Fire from {surname} after that. Good.',
    'That quote is going to be everywhere by tomorrow.',
    'Not sure saying that in public helps, but I like the passion.',
    '{He} said what a lot of us were thinking.',
  ],
  rivalFiery: [
    'Lot of talking from {surname}. Let us see it every week.',
    'Bold words. Everyone will remember them.',
    'The ego on {surname} already.',
  ],
  // After the player walked through the mixed zone without stopping
  fanWalk: [
    { t: '{Hes} {ageYears}. Leave {him} alone after a night like that.', when: (f) => f.youngish && (f.loss || f.mood === 'neg') },
    { t: 'Should have stopped and fronted up, to be honest.', when: (f) => f.loss || f.mood === 'neg' },
    { t: 'No interviews tonight. Probably the right call.', when: (f) => f.loss || f.mood === 'neg' },
    { t: 'No interviews after a win like that? Would have loved to hear from {surname}.', when: (f) => f.win },
    { t: 'No words from {surname} tonight. Fair enough, let the football do the talking.', when: (f) => !f.loss && f.mood !== 'neg' },
  ],
  // Under an r/soccer goal clip
  goalClip: [
    { t: 'Filth.', when: (f) => f.goalType !== 'penalty' },
    { t: 'Ridiculous.', when: (f) => f.goalType !== 'penalty' },
    'Clinical.',
    { t: 'What a finish.', when: (f) => !['penalty', 'header'].includes(f.goalType) },
    { t: 'Wow.', when: (f) => f.goalType !== 'penalty' },
    { t: 'Composure.', when: (f) => f.goalType !== 'header' },
    { t: 'Ice cold.', when: (f) => f.goalType === 'penalty' },
    { t: 'Sent the keeper the wrong way.', when: (f) => f.goalType === 'penalty' },
    { t: 'What a header.', when: (f) => f.goalType === 'header' },
    { t: 'Bullet header.', when: (f) => f.goalType === 'header' },
    { t: 'Top bins.', when: (f) => ['free-kick', 'long-range'].includes(f.goalType) },
    { t: 'Keeper had no chance.', when: (f) => ['free-kick', 'long-range', 'volley'].includes(f.goalType) },
  ],
  // The r/soccer match thread: comments while the game is on, so they follow how it went for the player
  rsoccerLive: [
    { t: '{surname} is cooking tonight', when: (f) => f.started && f.mood === 'pos' && f.outfield },
    { t: 'This kid is {ageYears}??', when: (f) => f.mood === 'pos' && f.young },
    { t: '{opp} have no idea how to deal with {him}', when: (f) => f.mood === 'pos' && f.attacking },
    { t: 'Calm down everyone, it is one game', when: (f) => f.mood === 'pos' && f.stage <= 3 },
    { t: 'Remember when this sub said {he} was a flop', when: (f) => f.mood === 'pos' && f.stage >= 2 && f.prevBad },
    { t: '{surname} to a bigger club within two years, calling it now', when: (f) => f.mood === 'pos' && !f.topClub && !f.national },
    { t: '{surname} is keeping them in this', when: (f) => f.gk && f.saves >= 3 },
    { t: 'Another big save from {surname}', when: (f) => f.gk && f.saves >= 2 },
    { t: 'Quiet one from {surname} so far', when: (f) => f.started && f.mood !== 'pos' && f.outfield && !f.involved },
    { t: '{opp} have worked {surname} out', when: (f) => f.started && f.mood === 'neg' && f.attacking },
    { t: 'Long night for {surname}', when: (f) => f.started && f.mood === 'neg' },
    { t: '{surname} looks shaky tonight', when: (f) => f.started && f.mood === 'neg' && (f.gk || f.def) },
    { t: 'Waiting for {surname} to get involved', when: (f) => f.started && f.mood === 'mixed' && f.attacking && !f.involved },
    { t: 'Steady from {surname} so far', when: (f) => f.started && f.mood === 'mixed' },
    { t: 'Big test for {surname} tonight', when: (f) => f.started && f.topOpp },
    { t: 'What a difference {surname} has made since coming on', when: (f) => !f.started && f.involved },
    { t: 'Should have started {surname} tonight', when: (f) => !f.started && f.mood === 'pos' },
    'Good atmosphere for this one',
  ],
  rsoccerPost: [
    { t: '{surname} Player of the Match, not even close', when: (f) => f.best },
    'Some of these comments are going to age badly, one way or the other',
    { t: 'The {club} sub is going to be unbearable this week', when: (f) => f.win && f.mood === 'pos' },
    { t: '{Hes} {ageYears}. Let {him} develop before we crown {him}.', when: (f) => f.young && f.mood === 'pos' },
    { t: 'Hard to judge much off one game against this {opp} side', when: (f) => f.mood === 'pos' && !f.topOpp && !f.loss },
    { t: 'The movement for the goals is the bit people will miss on the highlights', when: (f) => f.attacking && f.inv >= 2 },
    { t: 'The movement for the goal is the bit people will miss on the highlights', when: (f) => f.attacking && f.inv === 1 },
    { t: '{surname} made the saves when it mattered', when: (f) => f.gk && f.saves >= 3 },
    { t: 'Clean sheet, and {surname} barely had to break sweat', when: (f) => f.gk && f.cs && f.saves <= 2 },
    { t: '{surname} was excellent at the back', when: (f) => f.def && f.conceded <= 1 && f.mood === 'pos' },
    { t: 'Fair result, honestly', when: (f) => f.draw },
    { t: 'Fair play to {surname}. That was a proper performance.', when: (f) => f.mood === 'pos' && !f.cameo },
    { t: 'What an impact off the bench from {surname}', when: (f) => f.mood === 'pos' && f.cameo && f.involved },
    { t: 'Rated {surname} before tonight, rate {him} even more now', when: (f) => f.mood === 'pos' && f.stage >= 2 },
    { t: 'Gutted for {surname}. Deserved more from that.', when: (f) => f.mood === 'pos' && f.loss },
    { t: 'Decent from {surname}, did the basics well', when: (f) => f.mood === 'mixed' && !f.cameo },
    { t: 'Solid enough. Nothing more, nothing less.', when: (f) => f.mood === 'mixed' && !f.cameo },
    { t: 'Not {surname}\'s best game, but the result is what matters', when: (f) => f.mood === 'mixed' && f.win && !f.cameo },
    { t: 'Not much service for {surname}, to be fair', when: (f) => f.mood === 'mixed' && f.attacking && !f.involved },
    { t: 'Took the goal well, quiet otherwise', when: (f) => f.mood === 'mixed' && f.scored && f.inv === 1 && f.rating != null && f.rating < 7 },
    { t: 'Bad result, but {surname} was one of the better ones', when: (f) => f.mood === 'mixed' && f.loss && (f.involved || (f.rating ?? 0) >= 6.8) },
    { t: 'Should have started. Changed things when {he} came on', when: (f) => f.mood === 'mixed' && f.cameo && f.involved },
  ],
  // A club fan channel's post-match video: the verdict in the title.
  podPos: [
    { t: '{surname} is elite!', when: (f) => f.best || f.inv >= 2 },
    { t: '{surname} was unreal', when: (f) => f.best },
    { t: 'The {surname} show', when: (f) => f.inv >= 2 && !f.cameo },
    { t: '{surname} off the bench!', when: (f) => f.cameo && f.involved },
    { t: '{surname} delivers again', when: (f) => f.involved && f.stage >= 3 },
    { t: 'What a performance from {surname}', when: (f) => !f.cameo },
    { t: 'Three points, and {surname} made the difference', when: (f) => f.win && f.points && f.involved },
    { t: '{surname} was class', when: (f) => !f.cameo },
  ],
  podMixed: [
    { t: 'Was {surname} good enough?', when: (f) => !f.cameo },
    { t: 'Player ratings: where does {surname} rank?', when: (f) => !f.cameo },
    { t: '{surname}: the positives and the negatives', when: (f) => !f.cameo },
    { t: 'A point is a point? Our verdict', when: (f) => f.draw },
    { t: 'Three points, but questions remain', when: (f) => f.win && !f.cameo },
    { t: 'Should {surname} have started?', when: (f) => f.cameo && f.stage >= 2 },
    { t: '{surname} off the bench: what the minutes tell us', when: (f) => f.cameo },
    { t: 'Three points, and a short run for {surname}', when: (f) => f.cameo && f.win },
  ],
  podNeg: [
    'What happened to {surname}?',
    { t: 'Something has to change', when: (f) => f.loss },
    { t: 'Is {surname} struggling?', when: (f) => f.stage >= 2 },
    'Player ratings: a tough one for {surname}',
    { t: 'Not good enough. Honest reaction', when: (f) => f.loss || f.draw },
  ],
  rsoccerPostNeg: [
    { t: '{surname} looked lost out there', when: (f) => f.outfield },
    { t: 'Hype train just hit a wall', when: (f) => f.stage >= 2 },
    'Everyone has bad games. Relax.',
    { t: 'This is why you do not overhype young players', when: (f) => f.youngish },
    { t: '{surname} should have done better for at least one of those goals', when: (f) => f.gk && f.conceded >= 2 },
    'Rough one. On to the next.',
  ],
};

// A Spanish-language national fan account (for example Dominicanos en Europa) posts in Spanish at
// national-team games, with an English translation. Lines are [Spanish, English]; a gendered line
// is { he: [...], she: [...] } and a they/them player gets only the neutral ones. A line with a
// condition is { pair: [...], when } (or a gendered one with when).
const T_ES = {
  fanPre: [
    ['Hoy juega la selección. ¡Vamos con todo!{flag}', "The national team plays today. Let's give it everything!"],
    ['Día de selección. Que {surname} salga de titular y que se note.', 'National team day. {surname} has to start, and make it count.'],
    ['Nervios hoy. Necesitamos a {surname} en su mejor versión.', 'Nervous today. We need {surname} at {his} best.'],
    ['Si {surname} aparece hoy, ganamos.', 'If {surname} turns up today, we win.'],
  ],
  fanLive: [
    ['¡GOOOL de {surname}!{flag}', 'GOAL from {surname}!'],
    ['¡{surname}! ¡Gol de la selección!', '{surname}! Goal for the national team!'],
    { pair: ['{ageYears} años y marcando con la selección. Increíble.', '{ageYears} years old and scoring for the national team. Incredible.'], when: (f) => f.young },
    ['¡ESO, {surname}! ¡Vamos!', "That's it, {surname}! Come on!"],
    { pair: ['¡Penal convertido por {surname}! Con mucha frialdad.', 'Penalty scored by {surname}! Ice cold.'], when: (f) => f.goalType === 'penalty' },
  ],
  fanPos: [
    ['{surname} hoy fue otra cosa. Orgullo.', '{surname} was something else today. Proud.'],
    { pair: ['{ageYears} años. Lo que viene es grande.', '{ageYears} years old. Big things are coming.'], when: (f) => f.young },
    { he: ['Ese es nuestro jugador. Qué partidazo de {surname}.', "That's our player. What a game from {surname}."], she: ['Esa es nuestra jugadora. Qué partidazo de {surname}.', "That's our player. What a game from {surname}."] },
    ['Gracias, {surname}. Así se juega con esta camiseta.', "Thank you, {surname}. That's how you play in this shirt."],
    { pair: ['¡Qué partidazo de {surname} bajo los palos!', 'What a game from {surname} in goal!'], when: (f) => f.gk },
  ],
  fanNeg: [
    ['Hoy no fue el día de {surname}. A levantarse.', 'Not {surname}\'s day. Time to get back up.'],
    ['Esperábamos más de {surname} hoy.', 'We expected more from {surname} today.'],
    ['Partido para olvidar. Se aprende y se sigue.', 'One to forget. Learn from it and move on.'],
  ],
  fanMixed: [
    { pair: ['Partido discreto de {surname}, pero se movió bien.', 'A quiet game from {surname}, but the movement was good.'], when: (f) => f.attacking && !f.involved },
    ['Ni bien ni mal. Hay que seguir trabajando.', 'Neither good nor bad. Keep working.'],
    { pair: ['A {surname} casi no le llegó el balón hoy.', '{surname} hardly got the ball today.'], when: (f) => f.attacking && !f.involved },
    { pair: ['Poco trabajo para {surname} hoy, y eso es buena señal.', 'Not much work for {surname} today, and that is a good sign.'], when: (f) => f.gk && f.cs && f.saves <= 2 },
    { pair: ['{surname} cumplió atrás.', '{surname} did the job at the back.'], when: (f) => f.def && f.conceded <= 1 },
  ],
  fanFiery: [
    ['¡Así se habla, {surname}! Con carácter.', "That's how you talk, {surname}! With character."],
    ['Esa declaración va a dar que hablar.', 'That quote is going to get people talking.'],
    ['No sé si convenía decirlo en público, pero me gusta la actitud.', "Not sure it was wise to say that in public, but I like the attitude."],
  ],
  fanWalk: [
    { pair: ['Tiene {ageYears} años. Hay que darle espacio después de una noche así.', '{Hes} {ageYears}. Give {him} some space after a night like that.'], when: (f) => f.youngish && (f.loss || f.mood === 'neg') },
    { pair: ['Tenía que pararse y dar la cara.', 'Should have stopped and faced the press.'], when: (f) => f.loss || f.mood === 'neg' },
    { pair: ['Sin declaraciones hoy. Seguramente fue lo mejor.', 'No interviews today. Probably for the best.'], when: (f) => f.loss || f.mood === 'neg' },
    { pair: ['Sin declaraciones hoy. Que hable el fútbol.', 'No interviews today. Let the football do the talking.'], when: (f) => !f.loss && f.mood !== 'neg' },
  ],
};

// Comments under posts. `match` is false for a post that is not about a game.
const CMT = {
  en: {
    pos: ['What a player.', 'Unreal.', { t: 'Different level tonight.', when: (f) => f.match }, 'Best in the league soon.', 'Proud of you!', { t: 'That finish though.', when: (f) => f.scored }],
    mixed: ['We go again.', 'Next one.', { t: 'Take the point.', when: (f) => f.points && f.draw }, 'Could have been worse.'],
    neg: ['Bounce back.', { t: 'Not your night.', when: (f) => f.match }, 'Head up.', 'Disappointing.'],
    celebrateAfterLoss: ['Celebrating after that result?', 'Read the room.'],
  },
  es: {
    pos: [{ he: 'Qué jugador', she: 'Qué jugadora' }, 'Crack', { t: 'Vaya partido', when: (f) => f.match }, 'Fenómeno', 'Que no se vaya nunca'],
    mixed: ['A seguir', 'Se puede mejorar', 'Próximo partido'],
    neg: [{ t: 'Hoy no', when: (f) => f.match }, 'A seguir', 'Arriba ese ánimo'],
    celebrateAfterLoss: ['¿Celebrando después de perder?'],
  },
  de: {
    pos: [{ he: 'Was für ein Spieler', she: 'Was für eine Spielerin' }, { t: 'Weltklasse heute', when: (f) => f.match }, 'Stark!'],
    mixed: ["Weiter geht's", 'Da war mehr drin'],
    neg: ['Kopf hoch', { t: 'Heute leider nichts', when: (f) => f.match }],
    celebrateAfterLoss: ['Nach so einem Spiel?'],
  },
  fr: {
    pos: [{ he: 'Quel joueur', she: 'Quelle joueuse' }, { t: 'Phénoménal ce soir', when: (f) => f.match }, 'Magnifique'],
    mixed: ['On continue', 'Peut mieux faire'],
    neg: [{ t: 'Pas ton soir', when: (f) => f.match }, 'Courage'],
    celebrateAfterLoss: ['Après une défaite ?'],
  },
  it: {
    pos: [{ he: 'Che giocatore', she: 'Che giocatrice' }, 'Fenomeno', 'Spettacolo'],
    mixed: ['Si riparte', 'Si poteva fare di più'],
    neg: [{ t: 'Serata no', when: (f) => f.match }, 'Testa alta'],
    celebrateAfterLoss: ['Dopo una sconfitta?'],
  },
};

// Comments under the club's own post: about the team and the result, not one player. Nothing
// here assumes a men's or a women's side.
const CMT_TEAM = {
  en: {
    pos: ['What a performance.', 'Proud of this team.', 'Love this team.', { t: 'Massive three points.', when: (f) => f.points }, { t: 'That finish though.', when: (f) => f.scored }, 'Get in!'],
    mixed: ['We go again.', 'Next one.', { t: 'Take the point.', when: (f) => f.points }, { t: 'Should have won that.', when: (f) => !f.topOpp }, { t: 'Could have been worse.', when: (f) => f.topOpp || !f.home }],
    neg: [{ t: 'Not good enough.', when: (f) => !f.pens }, 'Bounce back.', 'Disappointing.', 'Tough one. On to the next.', { t: 'Penalties are cruel.', when: (f) => f.pens }],
  },
  es: {
    pos: ['¡Vamos!', 'Qué partidazo', 'Qué orgullo de equipo', { t: 'Tres puntos de oro', when: (f) => f.points }, 'Así sí'],
    mixed: ['A seguir', 'Se puede mejorar', { t: 'Un punto es un punto', when: (f) => f.points }],
    neg: ['Así no', 'A levantarse', 'Muy flojos hoy'],
  },
  de: {
    pos: ['Was für ein Spiel!', 'Stark!', { t: 'Drei Punkte!', when: (f) => f.points }],
    mixed: ["Weiter geht's", 'Da war mehr drin', { t: 'Ein Punkt ist ein Punkt', when: (f) => f.points }],
    neg: ['Kopf hoch', 'Das war zu wenig', 'Enttäuschend heute'],
  },
  fr: {
    pos: ['Quel match !', 'Fier de cette équipe', { t: 'Trois points précieux', when: (f) => f.points }, 'Allez !'],
    mixed: ['On continue', 'Peut mieux faire', { t: "Un point, c'est mieux que rien", when: (f) => f.points }],
    neg: ['Courage', 'Pas au niveau ce soir', 'Il faut réagir'],
  },
  it: {
    pos: ['Che partita!', 'Grande squadra', { t: "Tre punti d'oro", when: (f) => f.points }, 'Avanti così'],
    mixed: ['Si riparte', 'Si poteva fare di più', { t: 'Un punto è un punto', when: (f) => f.points }],
    neg: ['Testa alta', 'Così non va', 'Serata no'],
  },
};

// ---------- fitting lines to the game ----------
const txt = (x) => (typeof x === 'string' ? x : x.t);
const fitsGame = (x, f) => typeof x === 'string' || Array.isArray(x) || !x.when || x.when(f);
const noClub = (bank) => bank.filter((x) => !txt(x).includes('{club}'));

// What the lines may assume about this game and this player. A post that is not about a game
// gets { match: false } and only the lines without conditions.
function gameFacts(m, v, club, mood, stage) {
  const group = roleGroup(m.position);
  const res = result(m);
  const age = v.ageYears === '' || v.ageYears == null ? NaN : Number(v.ageYears);
  const inv = m.goals.length + m.assists.length;
  return {
    match: true, group, gk: group === 'gk', def: group === 'def', att: group === 'att', attacking: group === 'att' || group === 'mid', outfield: group !== 'gk',
    scored: m.goals.length > 0, goals: m.goals.length, assists: m.assists.length, openPlay: m.goals.some((g) => g.type !== 'penalty'), inv, involved: inv > 0,
    young: age <= 21, youngish: age <= 23,
    best: !!m.motm || (m.rating ?? 0) >= 8,
    cs: isCleanSheet(m), conceded: m.score[1], saves: m.saves ?? 0,
    win: res === 'W', draw: res === 'D', loss: res === 'L', pens: !!m.pens, mood, stage,
    // Minutes: a short run off the bench is a cameo, not "a proper performance".
    mins: m.minutes || 0, started: !!m.started, cameo: !m.started && (m.minutes || 0) < 30, rating: m.rating ?? null,
    points: isPointsGame(m), home: !!m.home,
    topOpp: isTopOpponent(m), topClub: ['giant', 'elite'].includes(club.tier), national: !!club.national,
    month: Number(String(m.date).slice(5, 7)),
  };
}

export const POST_TYPES = {
  carousel: { label: 'Match photos', platforms: ['instagram'], fit: { big: 1.25, win: 1.0, draw: 0.8, loss: 0.5, none: 0.7 }, suggest: ['Big night. Thank you for the support.', 'Proud of this team.', 'More to come.'] },
  reel: { label: 'Goal or skill clip', platforms: ['instagram', 'tiktok'], fit: { big: 1.4, win: 1.1, draw: 0.8, loss: 0.5, none: 0.6 }, suggest: ['Had to share this one.', 'Watch it again.'] },
  thanks: { label: 'Thank the fans', platforms: ['instagram', 'x'], fit: { big: 0.9, win: 0.9, draw: 1.0, loss: 1.15, none: 0.8 }, suggest: ['Thank you for travelling. We go again.', 'Your support means everything.'] },
  training: { label: 'Training clip', platforms: ['instagram', 'tiktok'], fit: { big: 0.7, win: 0.75, draw: 0.75, loss: 0.8, none: 0.95 }, suggest: ['Back to work.', 'Every day.'] },
  offpitch: { label: 'Off the pitch', platforms: ['instagram'], fit: { big: 0.8, win: 0.8, draw: 0.7, loss: 0.5, none: 0.85 }, suggest: ['Day off with the family.', 'Recharging.'] },
  reply: { label: 'Answer the critics', platforms: ['x', 'instagram'], fit: { big: 1.35, win: 1.0, draw: 0.6, loss: 0.4, none: 0.5 }, suggest: ['Let the football talk.', 'Some people talk. I play.'], controversy: true },
  national: { label: 'National pride', platforms: ['instagram', 'x'], fit: { big: 1.1, win: 1.0, draw: 0.95, loss: 0.9, none: 1.0 }, suggest: ['For my country.', 'Always proud of where I come from.'] },
  trend: { label: 'Join a trend', platforms: ['tiktok'], fit: { big: 1.0, win: 0.95, draw: 0.9, loss: 0.6, none: 0.95 }, suggest: ['Had to try this one.'] },
  sponsor: { label: 'Sponsored post', platforms: ['instagram'], fit: { big: 0.7, win: 0.65, draw: 0.6, loss: 0.45, none: 0.7 }, suggest: ['New season, new gear. #ad'] },
};

// ---------- helpers ----------
function labelFor(account, extra = []) {
  if (account.player) return { labels: [SIM, ...extra], accountLabel: ACCOUNT_PLAYER };
  if (account.official) return { labels: [SIM, ...extra], accountLabel: ACCOUNT_SIM_POST };
  // A real community (r/soccer) with fictional users and comments
  if (account.kind === 'community') return { labels: [SIM, ...extra], accountLabel: ACCOUNT_SIM_THREAD };
  return { labels: [SIM, ...extra], accountLabel: ACCOUNT_FICTIONAL };
}

function mk(base) {
  const { labels, accountLabel } = labelFor(base.account, base.rumor ? [RUMOR] : []);
  return { labels, accountLabel, ...base };
}

function xMetrics(rng, followers, importance = 1) {
  const likes = Math.max(3, Math.round(followers * 0.004 * importance * rng.lognormal(0.6)));
  return {
    likes,
    reposts: Math.round(likes * rng.float(0.08, 0.2)),
    replies: Math.round(likes * rng.float(0.02, 0.07)),
    views: Math.round(likes * rng.float(40, 90)),
  };
}
function igMetrics(rng, followers, rate, importance = 1) {
  const likes = Math.max(5, Math.round(followers * rate * importance * rng.lognormal(0.45)));
  return { likes, comments: Math.round(likes * rng.float(0.006, 0.018)) };
}

function langMix(eco) {
  const lgLang = eco.league.language || 'en';
  const natLang = eco.nation.language || 'en';
  return [lgLang, 'en', natLang].map((l) => (CMT[l] ? l : 'en'));
}

function makeComments(rng, used, mix, mood, n, v, extra = [], f = { match: false }, banks = CMT) {
  const out = [];
  const taken = new Set();
  // Lines that take the player's gender in that language; a they/them player only gets the neutral ones.
  const textOf = (x) => (typeof x === 'string' ? x : x.t || x[v.he] || null);
  const set = banks === CMT ? 'cmt' : 'cmt-team';
  for (let i = 0; i < n; i++) {
    const lang = rng.pick(mix) || 'en';
    const bank = banks[lang]?.[mood] || banks.en[mood] || banks.en.pos;
    const x = pickWhere(rng, bank, used, `${set}-${lang}-${mood}`, (y) => fitsGame(y, f) && textOf(y), 4);
    let text = x ? textOf(x) : null;
    if (extra.length && rng.chance(0.35)) text = rng.pick(extra);
    if (text) out.push({ user: freshFanName(rng, taken), text: fill(text, v), likes: Math.round(rng.lognormal(1.2) * 40) });
  }
  return out;
}

function bigClubFor(rng, club) {
  const mine = TIER_RANK[club.tier] ?? 1;
  const pool = [...REG.clubs.values()].filter((c) => c.id !== club.id && (TIER_RANK[c.tier] ?? 1) > Math.max(mine, 2));
  return pool.length ? rng.pick(pool) : null;
}

export function moodOf(m) {
  const res = result(m);
  const g = m.goals.length + m.assists.length;
  const r = m.rating ?? (g ? 7.5 : 6.5);
  const group = roleGroup(m.position);
  // The back line's good day is a clean sheet; a keeper's is also a string of saves in a game not lost.
  const backLine = group === 'gk' || group === 'def' || m.position === 'CDM';
  const backDay = backLine && isCleanSheet(m) && r >= 7.2;
  const gkStar = group === 'gk' && (m.saves || 0) >= 5 && res !== 'L';
  // Two goal involvements make a good day unless the team lost; three do even in a defeat.
  if (r >= 7.5 || g >= 3 || (g >= 2 && res !== 'L') || (g && res === 'W') || backDay || gkStar) return 'pos';
  // A short run off the bench with nothing to show for it says little either way.
  if (!m.started && (m.minutes || 0) < 30 && !g) return 'mixed';
  // A goal or an assist keeps a game from reading as a bad one; a defeat without either reads
  // badly unless the rating says the player did well.
  if ((r < 6.3 && !g) || (res === 'L' && !g && (m.rating == null || m.rating < 6.8))) return 'neg';
  return 'mixed';
}

// ---------- match feed ----------
export function matchSocial(ctx) {
  const { state, m, eco, vars: v, stories, rng, used, fsAfter, club, bundleId } = ctx;
  const posts = [];
  const ci = compInfo(m);
  const stage = stageOf(fsAfter.fame).id;
  const stageF = 1 + (stage - 1) * 0.6;
  const res = result(m);
  const mood = m.played ? moodOf(m) : 'mixed';
  const F = gameFacts(m, v, club, mood, stage);
  // "Remember when this sub said she was a flop" needs a bad game to remember.
  F.prevBad = (state.matches || []).some((x) => x.date < m.date && x.played && moodOf(x) === 'neg');
  // A line that fits this game (and, for goal reactions, this goal), rotating through the bank.
  const line = (bank, key, extra = {}) => {
    const x = pickWhere(rng, bank, used, key, (y) => fitsGame(y, { ...F, ...extra }));
    return x ? txt(x) : null;
  };
  const sampleFit = (bank, n, extra = {}) => rng.sample(bank.filter((y) => fitsGame(y, { ...F, ...extra })), n).map(txt);
  const regClub = REG.clubs.get(club.id) || null;
  const official = officialClubAccount(club, regClub);
  const showOfficial = state.settings?.officialPosts !== false && !ci.isIntl;
  const fan = club.national ? nationAccount(eco.nation) : fanAccount(club);
  const ha = homeAway(m, club.short);
  const id = (k) => `${bundleId}:s:${k}`;
  const importanceBase = (ci.isUCL ? 1.6 : ci.isEuro ? 1.2 : 1) * stageF;
  const mix = langMix(eco);
  const has = (t) => stories.some((s) => s.type === t);
  // The fan account's words: in Spanish (with a translation) when a Spanish-language national
  // fan account covers a national-team game, in English otherwise.
  const esFans = club.national && eco.nation.language === 'es';
  const flag = /^[A-Z]{2}$/.test(eco.nation.id) ? ` ${String.fromCodePoint(...[...eco.nation.id].map((c) => 0x1F1E6 + c.charCodeAt(0) - 65))}` : '';
  // Returns null when no line fits, and then nothing is posted.
  const fanSays = (key, bank, facts = {}) => {
    const vv = { ...v, flag };
    const ff = { ...F, ...facts };
    const esKey = key.replace(/Nt$/, '');
    if (esFans && T_ES[esKey]) {
      const pairOf = (x) => (Array.isArray(x) ? x : x.pair || x[v.he] || null);
      const x = pickWhere(rng, T_ES[esKey], used, `${esKey}-es`, (y) => fitsGame(y, ff) && pairOf(y));
      if (x) {
        const [es, en] = pairOf(x);
        return { text: fill(es, vv), lang: 'es', translation: fill(en, vv) };
      }
    }
    const x = pickWhere(rng, bank, used, key, (y) => fitsGame(y, ff));
    return x ? { text: fill(txt(x), vv) } : null;
  };

  // ----- before -----
  if (m.played) {
    posts.push(mk({
      id: id('agg-lineup'), platform: 'x', phase: 'before', at: -62, account: FA.relayroom,
      text: fill(m.started ? 'Team news: {surname} starts for {club} against {opp}.' : '{surname} on the bench for {club} against {opp}.', v),
      metrics: xMetrics(rng, FA.relayroom.followers * 0.2, importanceBase),
    }));
  }
  if (showOfficial && m.started) {
    posts.push(mk({
      id: id('club-xi'), platform: 'x', phase: 'before', at: -60, account: { ...official, handle: official.handleX },
      text: fill('Our starting XI to face {opp}.', v), media: { kind: 'graphic', caption: 'Starting XI graphic' },
      metrics: xMetrics(rng, official.followersX * 0.3, 1),
    }));
  }
  if (stage >= 2 || club.tier === 'giant') {
    const said = fanSays(club.national ? 'fanPreNt' : 'fanPre', club.national ? noClub(T.fanPre) : T.fanPre);
    if (said) posts.push(mk({ id: id('fan-pre'), platform: 'x', phase: 'before', at: -120, account: fan, ...said, metrics: xMetrics(rng, fan.followers, 1) }));
  }
  // Rumour: only from the fictional ITK account, only when a big performance or logged interest justifies it
  const saga = stories.find((s) => s.type === 'transfer-saga');
  const bigNight = m.goals.length >= 2 || (m.rating ?? 0) >= 8.5 || has('elite-young') || has('big-game');
  if ((saga && saga.facts.status === 'interest') || (stage >= 3 && bigNight && rng.chance(0.35))) {
    const target = saga ? { short: saga.facts.club } : bigClubFor(rng, club);
    if (target) {
      const text = fill(pickLine(rng, T.itk, used, 'itk'), { ...v, bigClub: target.short });
      posts.push(mk({ id: id('itk'), platform: 'x', phase: 'after', at: 75, rel: 'ft', account: FA.whisperline, text, rumor: true, metrics: xMetrics(rng, FA.whisperline.followers, 1.5) }));
      if (rng.chance(0.6)) {
        posts.push(mk({
          id: id('agg-itk'), platform: 'x', phase: 'after', at: 110, rel: 'ft', account: FA.relayroom, rumor: true,
          text: `Reports: ${target.short} monitoring ${v.surname} (via ${FA.whisperline.name}).`,
          metrics: xMetrics(rng, FA.relayroom.followers * 0.3, 2),
        }));
      }
    }
  }

  // ----- during: each logged goal and assist -----
  let seasonGoalNo = v.seasonGoals - m.goals.length;
  const goals = m.goals.slice().sort((a, b) => (a.min ?? 999) - (b.min ?? 999));
  goals.forEach((g, i) => {
    seasonGoalNo += 1;
    const at = g.min ?? 45 + i * 10;
    if (showOfficial) {
      posts.push(mk({
        id: id(`club-goal-${i}`), platform: 'x', phase: 'during', at, account: { ...official, handle: official.handleX },
        text: `GOAL! ${v.surname}${g.min != null ? ` ${minuteLabel(g)}'` : ''}${g.assist ? `, assisted by ${g.assist}` : ''}.`,
        metrics: xMetrics(rng, official.followersX * 0.25, 2 * importanceBase),
      }));
    }
    posts.push(mk({
      id: id(`stats-goal-${i}`), platform: 'x', phase: 'during', at: at + 1, account: FA.halfspace,
      text: `${v.surname}: ${ordinal(seasonGoalNo)} goal of the season${g.min != null ? `, ${minuteText(g, wentToExtraTime(m))}` : ''}.${i === 2 ? ` Hat-trick at ${v.ageYD} old.` : ''}`,
      metrics: xMetrics(rng, FA.halfspace.followers, importanceBase * (i === 2 ? 3 : 1)),
    }));
    if (i === 0 || i === 2) {
      const said = fanSays('fanLive', T.fanLive, { goalType: g.type });
      if (said) posts.push(mk({ id: id(`fan-goal-${i}`), platform: 'x', phase: 'during', at: at + 2, account: fan, ...said, metrics: xMetrics(rng, fan.followers, 1.5) }));
    }
    // r/soccer goal clip with one-word top comments
    if (ci.isUCL || ['giant', 'elite'].includes(club.tier) || stage >= 3) {
      posts.push(mk({
        id: id(`reddit-goal-${i}`), platform: 'reddit', phase: 'during', at: at + 1, account: { id: 'rsoccer', name: 'r/soccer', fictional: true, kind: 'community' },
        title: `${ha.home} vs ${ha.away}: ${v.surname} ${g.min != null ? `${minuteLabel(g)}'` : ''}`.trim(),
        flair: 'Media',
        metrics: { likes: Math.round(800 * importanceBase * rng.lognormal(0.7) * (i === 2 ? 3 : 1)) },
        comments: (() => { const taken = new Set(); return sampleFit(T.goalClip, 3, { goalType: g.type }).map((t) => ({ user: freshFanName(rng, taken), text: t, likes: Math.round(rng.lognormal(1) * 300) })); })(),
        communityNote: 'Simulated thread in a real community. Usernames and comments are fictional.',
      }));
    }
  });
  m.assists.forEach((a, i) => {
    if (i > 0) return;
    posts.push(mk({
      id: id(`fan-assist-${i}`), platform: 'x', phase: 'during', at: a.min ?? 60, account: fan,
      ...(esFans
        ? { text: fill(a.scorer ? `¡Qué pase de {surname} para ${a.scorer}!` : '¡Qué pase de {surname}!', v), lang: 'es', translation: fill(a.scorer ? `What a pass from {surname} for ${a.scorer}!` : 'What a pass from {surname}!', v) }
        : { text: fill(a.scorer ? 'What a ball from {surname} for ' + a.scorer + '.' : 'What a ball from {surname}.', v) }),
      metrics: xMetrics(rng, fan.followers, 1.2),
    }));
  });
  if (m.ht && m.played) {
    posts.push(mk({
      id: id('agg-ht'), platform: 'x', phase: 'during', at: 47, account: FA.relayroom,
      text: `HT: ${ha.home} ${m.home ? m.ht[0] : m.ht[1]}-${m.home ? m.ht[1] : m.ht[0]} ${ha.away}.`, metrics: xMetrics(rng, FA.relayroom.followers * 0.15, 1),
    }));
  }
  // r/soccer match thread for big games
  if (ci.isUCL || ['giant', 'elite'].includes(club.tier) || stage >= 3) {
    posts.push(mk({
      id: id('reddit-mt'), platform: 'reddit', phase: 'before', at: -55, account: { id: 'rsoccer', name: 'r/soccer', fictional: true, kind: 'community' },
      title: `Match Thread: ${ha.home} vs ${ha.away} | ${v.competition}`, flair: 'Match Thread',
      metrics: { likes: Math.round(300 * importanceBase * rng.lognormal(0.5)) },
      comments: m.played ? (() => { const taken = new Set(); return sampleFit(T.rsoccerLive, 3).map((t) => ({ user: freshFanName(rng, taken), text: fill(t, v), likes: Math.round(rng.lognormal(1) * 120) })); })() : [],
      communityNote: 'Simulated thread in a real community: match threads open no earlier than an hour before kick-off. Usernames and comments are fictional.',
    }));
  }

  // ----- after -----
  if (showOfficial) {
    posts.push(mk({
      id: id('club-ft'), platform: 'x', phase: 'after', at: 1, rel: 'ft', account: { ...official, handle: official.handleX },
      text: `Full-time. ${ha.home} ${ha.hs}-${ha.as} ${ha.away}.`, metrics: xMetrics(rng, official.followersX * 0.25, res === 'W' ? 1.5 : 0.8),
    }));
    posts.push(mk({
      id: id('club-ig'), platform: 'instagram', phase: 'after', at: 30, rel: 'ft', account: { ...official, handle: official.handleIg },
      text: clubIgText(m, ci, res), media: { kind: 'carousel', caption: 'Match photos' },
      metrics: igMetrics(rng, official.followersIg, 0.006, res === 'W' ? 1.3 : 0.8),
      comments: makeComments(rng, used, mix, res === 'W' ? 'pos' : res === 'D' ? 'mixed' : 'neg', 3, v, [], F, CMT_TEAM),
    }));
  }
  if (ci.isUCL && m.motm && state.settings?.officialPosts !== false) {
    const ucl = REG.competitions.get('ucl');
    posts.push(mk({
      id: id('ucl-potm'), platform: 'instagram', phase: 'after', at: 12, rel: 'ft',
      account: { id: 'ucl', name: 'UEFA Champions League', handle: ucl.handles.instagram.handle, official: true, kind: 'official' },
      text: `Player of the Match: ${v.name}.`, media: { kind: 'photo', caption: 'Player of the Match graphic' },
      metrics: igMetrics(rng, ucl.handles.instagram.followers, 0.004, 1),
      comments: makeComments(rng, used, mix, 'pos', 3, v, [], F),
    }));
  }
  if (m.played) {
    posts.push(mk({
      id: id('agg-ft'), platform: 'x', phase: 'after', at: 2, rel: 'ft', account: FA.relayroom,
      text: `FT: ${ha.home} ${ha.hs}-${ha.as} ${ha.away}. ${v.surname}: ${v.perfLine}.`, metrics: xMetrics(rng, FA.relayroom.followers * 0.25, importanceBase),
    }));
    posts.push(mk({
      id: id('stats-ft'), platform: 'x', phase: 'after', at: 6, rel: 'ft', account: FA.halfspace,
      text: `${v.surname} (${v.ageYears}) v ${v.opp}: ${v.statLine}. Season: ${v.seasonLine.replace(' this season', '')}.`,
      metrics: xMetrics(rng, FA.halfspace.followers, importanceBase),
    }));
    const fanBank = mood === 'pos' ? T.fanPos : mood === 'neg' ? T.fanNeg : T.fanMixed;
    const nFans = stage >= 3 ? 2 : 1;
    // Two fans never post the same words: when only one line fits, the second stays quiet.
    const saidFt = [];
    for (let i = 0; i < nFans; i++) {
      const acct = i === 0 ? fan : { ...fan, id: `fan-u-${i}`, name: fanName(rng), handle: null, followers: Math.round(rng.lognormal(1) * 900), kind: 'fan' };
      const bank = club.national ? noClub(fanBank) : fanBank;
      let said = null;
      if (i === 0 && esFans) said = fanSays(mood === 'pos' ? 'fanPos' : mood === 'neg' ? 'fanNeg' : 'fanMixed', bank);
      else {
        const x = pickWhere(rng, bank, used, `fan-${mood}${club.national ? '-nt' : ''}`, (y) => fitsGame(y, F) && !saidFt.includes(fill(txt(y), v)));
        said = x ? { text: fill(txt(x), v) } : null;
      }
      if (!said) continue;
      saidFt.push(said.text, ...(said.translation ? [said.translation] : []));
      posts.push(mk({ id: id(`fan-ft-${i}`), platform: 'x', phase: 'after', at: 4 + i * 7, rel: 'ft', account: acct, ...said, metrics: xMetrics(rng, Math.max(acct.followers, 800), 1) }));
    }
    // What the player said: a sharp answer travels; walking past reporters gets noticed.
    const ivs = ctx.interviews || [];
    // Live answers with a heat, and live walk-outs, have their own coverage (engine/fallout.js).
    const fired = ivs.flatMap((i) => (i.picked || []).filter((p) => p.tone === 'fiery' && !(p.live && p.heat != null)).map((p) => ({ p, i })))[0];
    const walkedIv = ivs.find((i) => i.status === 'walked' && !i.live);
    if (fired && stage >= 2) {
      const where = fired.i.kind === 'mixed' ? 'after the game' : `to ${fired.i.outletName}`;
      posts.push(mk({ id: id('quote-agg'), platform: 'x', phase: 'after', at: 55, rel: 'ft', account: FA.relayroom, text: `${v.surname} ${where}: "${fired.p.a}"`, metrics: xMetrics(rng, FA.relayroom.followers * 0.3, 2.2 * importanceBase) }));
      const said = fanSays('fanFiery', T.fanFiery);
      if (said) posts.push(mk({ id: id('quote-fan'), platform: 'x', phase: 'after', at: 70, rel: 'ft', account: fan, ...said, metrics: xMetrics(rng, fan.followers, 1.4) }));
      const rq = rivalAccount(m.opponent);
      posts.push(mk({ id: id('quote-rival'), platform: 'x', phase: 'after', at: 85, rel: 'ft', account: rq, text: fill(pickLine(rng, T.rivalFiery, used, 'rivalFiery'), v), metrics: xMetrics(rng, rq.followers, 1.2) }));
    }
    if (walkedIv && stage >= 2) {
      posts.push(mk({ id: id('walk-agg'), platform: 'x', phase: 'after', at: 50, rel: 'ft', account: FA.relayroom, text: `${v.surname} walked through the mixed zone without speaking to reporters after ${res === 'L' ? 'the defeat to' : res === 'D' ? 'the draw with' : 'the win over'} ${m.opponent}.`, metrics: xMetrics(rng, FA.relayroom.followers * 0.25, 1.5 * importanceBase) }));
      const said = fanSays('fanWalk', T.fanWalk);
      if (said) posts.push(mk({ id: id('walk-fan'), platform: 'x', phase: 'after', at: 65, rel: 'ft', account: fan, ...said, metrics: xMetrics(rng, fan.followers, 1) }));
    }
    // Rival supporters: when the opponent is a rival, or the player is big enough to attract them
    const derby = stories.find((s) => s.type === 'derby');
    if (derby || stage >= 3) {
      const rv = rivalAccount(m.opponent);
      const t = line(mood === 'neg' ? T.rivalNeg : mood === 'pos' ? T.rival : T.rivalMixed, `rival-${mood}`);
      if (t) posts.push(mk({ id: id('rival'), platform: 'x', phase: 'after', at: 15, rel: 'ft', account: rv, text: fill(t, v), metrics: xMetrics(rng, rv.followers, 1) }));
    }
    // Memes: hat-tricks, viral moments, misses and mistakes
    const vm = (ctx.viral || []).map((x) => x.moment);
    let meme = null;
    if (m.goals.length >= 3) meme = 'memeHatTrick';
    else if (vm.includes('miss')) meme = 'memeMiss';
    else if (vm.includes('blunder')) meme = 'memeBlunder';
    else if (vm.includes('celebration')) meme = 'memeCelebration';
    else if (vm.includes('skill') || vm.includes('screamer') || vm.includes('bicycle')) meme = 'memeSkill';
    else if (stage >= 3 && mood === 'pos' && rng.chance(0.4)) meme = 'memeGood';
    const memeText = meme ? line(T[meme], meme) : null;
    if (memeText) {
      posts.push(mk({ id: id('meme-x'), platform: 'x', phase: 'after', at: 20, rel: 'ft', account: FA.stoppage, text: fill(memeText, v), media: { kind: 'photo', caption: 'Meme image' }, metrics: xMetrics(rng, FA.stoppage.followers, vm.length ? 3 : 1.5) }));
    }
    // Your country's fans abroad
    if (!club.national && (eco.nation.depth >= 0.45 || stage >= 3)) {
      const na = nationAccount(eco.nation);
      const es = eco.nation.language === 'es';
      let text = null;
      if (m.goals.length >= 3) text = es ? `¡TRIPLETE de ${v.name}! Qué noche para ${eco.nation.id === 'DO' ? 'el fútbol dominicano 🇩🇴' : 'nuestro fútbol'}` : `Hat-trick for ${v.name}! What a night.`;
      else if (m.goals.length) text = es ? `¡Gol de ${v.name} con ${esClub(club)}!${eco.nation.id === 'DO' ? ' 🇩🇴' : ''}` : `${v.name} scores for ${club.short}!`;
      else if (m.assists.length) text = es ? `Asistencia de ${v.name} con ${esClub(club)} ante ${m.opponent}.${eco.nation.id === 'DO' ? ' 🇩🇴' : ''}` : `${v.name} with an assist for ${club.short} against ${m.opponent}.`;
      else if (F.gk && F.cs) text = es ? `${v.name} mantuvo su portería a cero con ${esClub(club)} ante ${m.opponent}.` : `${v.name} kept a clean sheet for ${club.short} against ${m.opponent}.`;
      else if (eco.nation.depth >= 0.85) text = es ? `${v.name} jugó ${m.minutes} minutos con ${esClub(club)} ante ${m.opponent}.` : `${v.name} played ${m.minutes} minutes for ${club.short} against ${m.opponent}.`;
      if (text) posts.push(mk({ id: id('nation'), platform: 'x', phase: 'after', at: 8, rel: 'ft', account: na, text, lang: es ? 'es' : 'en', translation: es ? nationTranslation(m, v, club, eco) : null, metrics: xMetrics(rng, na.followers, eco.nation.depth >= 0.85 ? 3 : 1) }));
    }
    // Reddit post-match thread
    if (ci.isUCL || ['giant', 'elite'].includes(club.tier) || stage >= 3) {
      const bank = mood === 'neg' ? T.rsoccerPostNeg : T.rsoccerPost;
      posts.push(mk({
        id: id('reddit-pmt'), platform: 'reddit', phase: 'after', at: 3, rel: 'ft', account: { id: 'rsoccer', name: 'r/soccer', fictional: true, kind: 'community' },
        title: `[Post Match Thread] ${ha.home} ${ha.hs}-${ha.as} ${ha.away} (${v.competition})`, flair: 'Post Match Thread',
        metrics: { likes: Math.round(600 * importanceBase * rng.lognormal(0.5)) },
        comments: (() => { const taken = new Set(); return sampleFit(club.national ? noClub(bank) : bank, 4).map((t) => ({ user: freshFanName(rng, taken), flair: rng.pick([club.short, m.opponent, 'Neutral']), text: fill(t, v), likes: Math.round(rng.lognormal(1) * 200) })); })(),
        communityNote: 'Simulated thread in a real community. Post-match threads carry line-ups, stats and scorers. Usernames and comments are fictional.',
      }));
    }
    // YouTube
    // A tactics channel does not make a video about a short run off the bench.
    if ((stage >= 3 || (ci.isUCL && (m.goals.length || m.motm))) && (!F.cameo || F.inv >= 2 || m.motm)) {
      posts.push(mk({
        id: id('yt-tactics'), platform: 'youtube', phase: 'next', at: 900, rel: 'ft', account: FA.pressingtrap,
        title: has('overhyped') ? `Is ${v.surname} overhyped? (An honest look at the numbers)` : analysisTitle(F, v),
        metrics: { views: Math.round(FA.pressingtrap.followers * rng.float(0.1, 0.6) * rng.lognormal(0.6)), likes: 0 },
      }));
    }
    if (['giant', 'elite', 'big'].includes(club.tier) && (stage >= 2 || m.goals.length)) {
      const pod = fanChannel(club);
      const said = line(mood === 'pos' ? T.podPos : mood === 'neg' ? T.podNeg : T.podMixed, `pod-${mood}`);
      const verdict = fill(said || (mood === 'pos' ? '{surname} is elite!' : mood === 'neg' ? 'What happened to {surname}?' : 'Was {surname} good enough?'), v);
      posts.push(mk({
        id: id('yt-fans'), platform: 'youtube', phase: 'after', at: 60, rel: 'ft', account: pod,
        title: `${ha.home} ${ha.hs}-${ha.as} ${ha.away} | ${verdict} | Post-match reaction`,
        metrics: { views: Math.round(pod.followers * rng.float(0.15, 0.5) * rng.lognormal(0.5)), likes: 0 },
      }));
    }
    // TikTok edits: only when there is something to edit
    const editWorthy = m.goals.length >= 2 || vm.length || (m.moments || []).some((x) => ['skill', 'screamer', 'bicycle', 'celebration'].includes(x));
    if (editWorthy) {
      const viral = vm.length > 0;
      posts.push(mk({
        id: id('tt-edit'), platform: 'tiktok', phase: 'next', at: 300, rel: 'ft', account: FA.ninetyedits,
        text: `${v.surname} vs ${v.opp} #football #${v.surname.replace(/\s+/g, '')}`,
        media: { kind: 'video', caption: 'Edit with music' },
        metrics: { views: Math.round(FA.ninetyedits.followers * (viral ? rng.float(1.5, 6) : rng.float(0.05, 0.6)) * rng.lognormal(0.8)), likes: 0 },
        viral,
      }));
    }
    if (vm.includes('celebration')) {
      posts.push(mk({
        id: id('tt-trend'), platform: 'tiktok', phase: 'next', at: 1440, rel: 'ft', account: FA.stoppage,
        text: `The ${v.surname} celebration is everywhere. #${v.surname.replace(/\s+/g, '')}Celebration`,
        media: { kind: 'video', caption: 'Trend compilation' },
        metrics: { views: Math.round(FA.stoppage.followers * rng.float(1, 4) * rng.lognormal(0.7)), likes: 0 },
        viral: true,
      }));
    }
    if (vm.includes('miss') || vm.includes('blunder')) {
      posts.push(mk({
        id: id('tt-meme'), platform: 'tiktok', phase: 'after', at: 90, rel: 'ft', account: FA.stoppage,
        text: fill(vm.includes('miss') ? 'How did {surname} miss this 😭' : 'This one will be replayed for years 😭', v),
        media: { kind: 'video', caption: 'Clip' },
        metrics: { views: Math.round(FA.stoppage.followers * rng.float(0.8, 3) * rng.lognormal(0.7)), likes: 0 },
        viral: true,
      }));
    }
  }

  // Simulated UCL Today debate travels: fictional fans react to the simulated broadcast, without quoting real people
  if (ctx.ucltDebate && stage >= 2) {
    posts.push(mk({
      id: id('ucl-today-react'), platform: 'x', phase: 'after', at: 70, rel: 'ft', account: { ...fan, id: 'fan-neutral', name: fanName(rng), handle: null, followers: 2300 },
      text: fill(rng.pick([
        'The UCL Today panel arguing about {surname} for ten minutes is the best thing on TV tonight.',
        'UCL Today did a whole segment on {surname}. We are so back.',
        'Watching the UCL Today debate about {surname} like it is a tennis match.',
      ]), v),
      note: 'Reacts to the simulated UCL Today episode in this companion.',
      metrics: xMetrics(rng, 9000, 2),
    }));
  }

  // Supporters' group after heavy defeats
  if (m.played && res === 'L' && m.score[1] - m.score[0] >= 3) {
    const sup = supportersAccount(club);
    posts.push(mk({ id: id('sup'), platform: 'x', phase: 'after', at: 45, rel: 'ft', account: sup, text: `Unacceptable tonight. The travelling fans deserved far more than that. ${v.club} need answers.`, metrics: xMetrics(rng, sup.followers, 1) }));
  }
  return posts;
}

function nationTranslation(m, v, club, eco) {
  if (m.goals.length >= 3) return `Hat-trick for ${v.name}! What a night for ${eco.nation.id === 'DO' ? 'Dominican football' : 'our football'}.`;
  if (m.goals.length) return `Goal for ${v.name} with ${club.short}!`;
  if (m.assists.length) return `An assist from ${v.name} for ${club.short} against ${m.opponent}.`;
  if (roleGroup(m.position) === 'gk' && isCleanSheet(m)) return `${v.name} kept a clean sheet for ${club.short} against ${m.opponent}.`;
  return `${v.name} played ${m.minutes} minutes for ${club.short} against ${m.opponent}.`;
}

// The club's own photo post after the game: no "three points" in a knockout tie.
function clubIgText(m, ci, res) {
  const points = isPointsGame(m);
  if (res === 'W') return points ? 'Three points.' : ci.final ? (ci.isUCL ? 'Champions of Europe.' : 'Winners.') : m.pens ? 'Through on penalties.' : 'Big win tonight.';
  if (res === 'D') return points ? (m.home ? 'Points shared.' : 'A point on the road.') : 'All to play for.';
  return 'We go again.';
}

// The tactics channel's video title follows what the player actually did.
function analysisTitle(f, v) {
  if (f.gk) return f.cs ? `How ${v.surname} shut out ${v.opp} | Goalkeeping analysis` : f.saves >= 4 ? `${v.surname}'s saves against ${v.opp}, explained | Goalkeeping analysis` : `${v.surname} in goal against ${v.opp} | Goalkeeping analysis`;
  if (f.def && !f.involved) return f.cs ? `How ${v.surname} shut down ${v.opp} | Tactical analysis` : `${v.surname}'s defending against ${v.opp}, explained | Tactical analysis`;
  if (f.involved && f.loss) return f.pens ? `How ${v.club} went out to ${v.opp} on penalties, and what ${v.surname} got right | Tactical analysis` : `Why ${v.club} lost to ${v.opp}, and what ${v.surname} got right | Tactical analysis`;
  if (f.involved && f.draw) return `${v.surname}'s game against ${v.opp}, explained | Tactical analysis`;
  if (f.involved) return `How ${v.surname} broke down ${v.opp} | Tactical analysis`;
  return f.mood === 'neg' ? `Why ${v.opp} kept ${v.surname} quiet | Tactical analysis` : `${v.surname}'s role against ${v.opp}, explained | Tactical analysis`;
}

// Newspaper front pages relayed by the aggregator the next morning.
export function relayFrontPages(ctx, articles) {
  const { rng, bundleId } = ctx;
  const fronts = articles.filter((a) => a.kind === 'frontpage' || a.kind === 'national').slice(0, 2);
  return fronts.map((a, i) => mk({
    id: `${bundleId}:s:relay-${i}`, platform: 'x', phase: 'next', at: 620 + i * 5, rel: 'ft', account: FA.relayroom,
    text: `Tomorrow's ${a.outletName}: "${a.headline}"${a.headlineEn && a.lang !== 'en' ? ` (${a.headlineEn})` : ''}`,
    media: { kind: 'photo', caption: 'Front page (simulated)' },
    metrics: xMetrics(rng, FA.relayroom.followers * 0.2, 1.5),
  }));
}

// ---------- the player's own posts ----------
export function playerPostOutcome(ctx, p) {
  const { rng, fs, m, eco, vars: v, sameDayIndex = 0 } = ctx;
  const t = POST_TYPES[p.type] || POST_TYPES.carousel;
  const platform = t.platforms.includes(p.platform) ? p.platform : t.platforms[0];
  const followers = fs.followers[platform === 'x' ? 'x' : platform] || fs.followers.instagram;
  let situation = 'none';
  if (m) {
    const res = result(m);
    const big = m.goals.length >= 2 || (m.goals.length && m.assists.length) || (m.rating ?? 0) >= 8.3;
    situation = res === 'L' ? 'loss' : big ? 'big' : res === 'W' ? 'win' : 'draw';
  }
  const fit = t.fit[situation];
  const repeat = sameDayIndex === 0 ? 1 : sameDayIndex === 1 ? REG.fame.postRepeatPenalty.second : REG.fame.postRepeatPenalty.third;
  const rate = engagementRate(followers) * (platform === 'x' ? 0.35 : platform === 'tiktok' ? 1.4 : 1);
  const draw = rng.lognormal(0.55);
  const likes = Math.max(3, Math.round(followers * rate * fit * repeat * draw));
  const viral = draw * fit > 2.6 && rng.chance(0.5);
  const views = platform === 'tiktok' || p.type === 'reel' ? Math.round(likes * rng.float(8, 20) * (viral ? 4 : 1)) : null;
  const gain = Math.round(likes * 0.02 * (viral ? 3 : 1));
  const effects = { followers: { [platform === 'x' ? 'x' : platform]: gain } };
  let mood = situation === 'loss' ? 'neg' : situation === 'draw' ? 'mixed' : 'pos';
  const facts = m ? { match: true, scored: m.goals.length > 0, points: isPointsGame(m), draw: result(m) === 'D' } : { match: false };
  const extra = [];
  if (situation === 'loss' && (p.type === 'carousel' || p.type === 'reel' || p.type === 'offpitch')) {
    effects.sentiment = -0.05;
    extra.push(...(CMT[eco.league.language]?.celebrateAfterLoss || CMT.en.celebrateAfterLoss));
  }
  if (p.type === 'thanks' && situation === 'loss') effects.sentiment = 0.03;
  if (t.controversy) {
    effects.controversy = situation === 'loss' ? 0.12 : 0.08;
    effects.sentiment = (effects.sentiment || 0) + (situation === 'big' ? 0.01 : -0.05);
    effects.fame = situation === 'big' ? 1 : 0.3;
  }
  if (p.type === 'national') effects.sentiment = (effects.sentiment || 0) + 0.01 * (eco.nation.depth >= 0.85 ? 3 : 1);
  if (viral) effects.fame = (effects.fame || 0) + 1.2;
  const mix = langMix(eco);
  return mk({
    id: `post:${p.id}`, platform, phase: 'after', at: p.at ?? 90, rel: 'ft',
    account: { id: 'player', name: v.name, handle: null, player: true, followers },
    text: p.caption || t.suggest[0], postType: p.type, media: { kind: p.type === 'reel' || platform === 'tiktok' ? 'video' : p.type === 'carousel' ? 'carousel' : 'photo', caption: t.label },
    metrics: { likes, comments: Math.round(likes * 0.012), views }, viral,
    comments: makeComments(rng, null, mix, mood, 4, v, extra, facts),
    effects, followerGain: gain, situation,
    reach: viral ? 'viral' : draw * fit * repeat >= 1.5 ? 'high' : draw * fit * repeat <= 0.6 ? 'low' : 'normal',
    why: `${t.label} after ${situation === 'none' ? 'no match' : situation === 'big' ? 'a big game' : `a ${situation}`}: fit x${fit.toFixed(2)}${repeat < 1 ? `, posted again the same day x${repeat}` : ''}. Quality and timing matter more than how often you post.`,
  });
}
