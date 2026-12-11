// Line banks for simulated broadcasts. Voices are roles, not impressions: each real panellist
// is mapped (people.json sim.voice) to the part they publicly play on a desk: host, technician,
// skeptic, enthusiast, goalkeeper, reporter. Lines are original writing about the owner's
// fictional career. No catchphrases, no copied dialogue, nothing about real players beyond the
// verified benchmarks, nothing about anyone's private life.
//
// Tokens: {surname} {name} {club} {opp} {comp} {score} {fixture} {resultPhrase} {resultVs} {age} {goalsWord}
// {GoalsWord} {perfLine} {statLine} {typesLine} {leagueLine} {seasonLine} {he} {him} {his} {He}
// {His} {hes} {Hes} {is} {has} {was} {does} {p} (the person being addressed) {sk} {en} {te} {kp}
// (first names of desk roles) {claim} (an earlier claim, as quoted), {minute}, {nation}, {demonym}.
//
// An entry is a line, or { t, when } where `when` reads the facts of the game (broadcast.js,
// factsOf): the player's position (att mid def gk outfield), what happened (scored, involved,
// cs, win, draw, loss, shootout, good, big, poor, top, points...), the show (prog, ucl, night,
// today) and what the speaker has said on air in this career (whoWeeks: about this player for
// weeks; whoDoubted: has doubted the player before). whoPos and toPos are the positions the
// speaker or the person addressed played, set in people.json only where the cited sources
// show it, so nobody claims a playing career they did not have. Lines that call the player
// young, or mention tonight or a night, are filtered automatically by age and kick-off.

export const BANK = {
  host: {
    // A final has its own openings: the trophy won or lost comes first.
    openBig: [
      { t: 'Welcome back. {club} {resultVs} {opp}, and there is only one place to start: {name}. {PerfLine}.', when: (f) => !f.final },
      { t: 'We will get to the rest of tonight, but we have to begin with {surname}. {PerfLine} against {opp}.', when: (f) => !f.final },
      { t: '{age} years old, {perfLine}, on a Champions League night against {opp}. That is where we begin.', when: (f) => f.ucl && !f.final },
      { t: '{fixture}, and the conversation in this studio during the second half was about one player. {surname}: {perfLine}.', when: (f) => f.prog !== 'sky-mnf' && !f.final },
      { t: '{club} have won {comp}, and there is only one place to start: {name}. {PerfLine} in the final against {opp}.', when: (f) => f.final && f.win },
      { t: 'Champions of Europe. {fixture} in the final, and {surname} was at the heart of it: {perfLine}.', when: (f) => f.final && f.win && f.ucl },
      // A level final with no shoot-out logged (an older entry): say the score, not who won.
      { t: '{fixture} in the final, and there is only one place to start: {name}. {PerfLine}.', when: (f) => f.final && f.draw },
    ],
    openGood: [
      { t: 'Welcome back. {club} {resultVs} {opp}, and {surname} was in the middle of it: {perfLine}.', when: (f) => !f.final },
      { t: '{club} get the job done against {opp}, {score}. {surname} played {his} part: {perfLine}.', when: (f) => f.win && !f.shootout && !f.final },
      { t: 'A good night for {club}, {score} against {opp}, and a good one for {surname} too: {perfLine}.', when: (f) => f.win && !f.shootout && !f.final },
      { t: '{fixture}, and a point that {surname} had a big part in: {perfLine}.', when: (f) => f.draw && f.points && f.involved },
      { t: '{club} {resultVs} {opp}. {surname} was one of the bright spots: {perfLine}.', when: (f) => (f.draw || f.loss) && !f.final },
      { t: '{club} are through on penalties against {opp}, and {surname} had a big say in it: {perfLine}.', when: (f) => f.shootout && f.win && f.involved && !f.final },
      { t: '{club} have won {comp}: {fixture}. {surname} played {his} part in the final: {perfLine}.', when: (f) => f.final && f.win },
      { t: '{club} {resultVs} {opp} in the final. {surname} was one of the bright spots: {perfLine}.', when: (f) => f.final && f.loss },
      { t: '{fixture} in the final, and {surname} was in the middle of it: {perfLine}.', when: (f) => f.final && f.draw },
    ],
    openPoor: [
      { t: '{club} {resultVs} {opp}, and for the first time in a while the questions are about {surname}.', when: (f) => f.goodRun && !f.final },
      { t: 'A quiet night for {surname} against {opp}: {statLine}. After everything that has been said about {him} this season, the desk has views.', when: (f) => f.stage >= 3 && !f.final },
      { t: '{fixture}. {surname} did not get going tonight: {statLine}. We will get into it.', when: (f) => !f.final },
      { t: '{club} {resultVs} {opp}, and it was a difficult night for {surname}: {statLine}.', when: (f) => !f.final },
      { t: '{club} have won {comp}, {fixture}, even if the final was not one {surname} will remember for {his} own game: {statLine}.', when: (f) => f.final && f.win },
      { t: '{club} {resultVs} {opp} in the final, and it was a difficult day for {surname} too: {statLine}.', when: (f) => f.final && f.loss },
      { t: '{fixture} in the final, and a difficult day for {surname}: {statLine}.', when: (f) => f.final && f.draw },
    ],
    openNeutral: [
      { t: '{club} {resultVs} {opp}. {surname} played {minutes} minutes, and we will come to {him} shortly.', when: (f) => !f.final },
      { t: 'Plenty to talk about from {fixture}. We will start with the result and come to {surname} after.', when: (f) => !f.final },
      { t: 'Welcome back. {fixture} is our first stop.', when: (f) => !f.final },
      { t: '{club} have won {comp}: {fixture}. {surname} played {minutes} minutes in the final, and we will come to {him} shortly.', when: (f) => f.final && f.win },
      { t: '{club} {resultVs} {opp} in the final. We will start with the result and come to {surname} after.', when: (f) => f.final && f.loss },
      { t: '{fixture} in the final. We will start with the result and come to {surname} after.', when: (f) => f.final && f.draw },
    ],
    openLossGood: [
      { t: '{club} {resultVs} {opp}, but {surname} did {his} part: {perfLine}. Small consolation tonight.', when: (f) => !f.final },
      { t: 'A defeat for {club} against {opp}, on a night when {surname} did more than most: {perfLine}.', when: (f) => !f.shootout && !f.final },
      { t: 'Out on penalties against {opp}, and hard on {surname}: {perfLine}.', when: (f) => f.shootout && !f.final },
      { t: 'Beaten on penalties in the final, and hard on {surname}: {perfLine}.', when: (f) => f.shootout && f.final },
      { t: 'Beaten in the final by {opp}, and hard on {surname}: {perfLine}.', when: (f) => f.final && !f.shootout },
    ],
    // Match of the Day introduces each game before its highlights. No time of day: weekend games
    // kick off at different times.
    motd: [
      { t: '{fixture} next, and a game {surname} will remember: {perfLine}.', when: (f) => f.big },
      { t: 'Next, {fixture}. {surname} was the one everybody was talking about afterwards: {perfLine}.', when: (f) => f.big },
      { t: '{fixture} next. {surname} played {his} part: {perfLine}.', when: (f) => f.good && (f.win || f.draw) && !f.big },
      { t: 'Next, {fixture}, and a good game for {surname}: {perfLine}.', when: (f) => f.good && (f.win || f.draw) && !f.big },
      { t: '{fixture} next. A defeat for {club}, but not much of it was down to {surname}: {perfLine}.', when: (f) => f.loss && f.good },
      { t: '{fixture} next, and a difficult one for {surname}: {statLine}.', when: (f) => f.poor },
      { t: 'Next, {fixture}. Not {surname}\'s day: {statLine}.', when: (f) => f.poor },
      { t: '{fixture} next. {surname} played {minutes} minutes.', when: (f) => f.q === 'neutral' },
    ],
    askEnthusiast: [
      '{p}, start us off. What did you make of {him} tonight?',
      { t: '{p}, I saw you on your feet during that second half. Go on.', when: (f) => f.secondHalf && f.good && !f.loss && !f.modest },
      { t: '{p}, a hard result. What did you make of {him}?', when: (f) => f.loss },
      { t: '{p}, you have been talking about this player for weeks. Is this the night you were waiting for?', when: (f) => f.toWeeks && f.big },
      { t: '{p}, you are the one who always backs {him}. Still backing {him}?', when: (f) => f.toBefore && f.poor },
    ],
    // After the player's interview: the desk reacts to how it sounded.
    ivBold: [
      { t: '{p}, that sounded like it was aimed at somebody on this desk.', when: (f) => f.toDoubted },
      '{p}, a confident answer. What did you make of it?',
      { t: '{p}, no shortage of belief there.', when: (f) => f.good },
    ],
    ivCalm: [
      { t: 'Very measured.', when: (f) => !f.loss },
      { t: 'Honest words, after a hard result.', when: (f) => f.loss },
      'Calm and clear. No fuss.',
    ],
    askSkeptic: [
      { t: '{p}, you have been the one holding back. Still holding back?', when: (f) => f.toDoubted && f.good && !f.loss },
      { t: '{p}, somebody has to be the voice of caution. Is it you again?', when: (f) => f.toBefore && f.good && !f.loss },
      { t: '{p}, a good performance in a defeat. How do you see it?', when: (f) => f.good && f.loss },
      '{p}, what did you see that the rest of us might be missing?',
      { t: '{p}, a difficult one for {him}. What did you see?', when: (f) => f.poor },
    ],
    askTechnician: [
      '{p}, take us through it. What is {he} actually doing?',
      { t: '{p}, you watch the movement more than the finish. What did you see?', when: (f) => f.outfield && f.scored },
      { t: '{p}, from a forward\'s point of view, what stands out?', when: (f) => f.toPos === 'forward' && f.outfield },
      { t: '{p}, what did you see from {him}?', when: (f) => f.def || f.gk },
    ],
    askTechnicianPoor: [
      '{p}, what went wrong for {him} tonight?',
      { t: '{p}, how do you read a night like that for a young forward?', when: (f) => f.att },
      { t: '{p}, how do you read a night like that for a young player?', when: (f) => f.mid || f.def || f.gk },
      '{p}, where did it go wrong?',
    ],
    askKeeper: [
      { t: '{p}, you spent a career trying to stop finishes like these. Where do they rank?', when: (f) => f.scored && f.toPos === 'goalkeeper' },
      '{p}, from the goalkeeper\'s side of it, what did you see?',
      { t: '{p}, one goalkeeper watching another. How did {he} do?', when: (f) => f.gk && f.toPos === 'goalkeeper' },
    ],
    revisitIntro: [
      'Before we move on, a bit of housekeeping. {p}, on this desk you said {claim}.',
      'We keep the receipts on this show. {p}, a while back you said {claim}.',
      '{p}, I have to bring this up. You told us {claim}.',
    ],
    predictionsIntro: [
      'Quick predictions before kick-off. {p}?',
      'Let us get everyone on the record. {p}, how does tonight go?',
      { t: 'Before we go to the stadium: does {surname} score tonight? {p}?', when: (f) => f.predMode === 'goal' },
      { t: 'Before we go to the stadium: do {club} keep a clean sheet tonight? {p}?', when: (f) => f.predMode === 'clean' },
      'On the record, please. {p}, {surname} tonight?',
    ],
    predictionsAsk: [
      '{p}?',
      'And you, {p}?',
      '{p}, your call?',
    ],
    predictionsCheck: [
      'Before kick-off we put everyone on the record. Let us see how that went.',
      'Time to look back at what this desk said before kick-off.',
      'Predictions check. Some of you will want to skip this part.',
    ],
    debate: {
      overhyped: [
        'Here is the question people are asking at home: is {surname} overhyped? {sk}, you first.',
        'The noise around {surname} has been loud for a while. After tonight, is it too loud? {sk}?',
      ],
      'elite-young': [
        'Big question, then. Is {surname}, at {age}, already one of the elite young players in Europe? {en}?',
        'Elite young player, yes or no? {en}, I know which way you are going.',
      ],
      breakout: [
        'Where has this come from? A year ago most people watching this could not have picked {surname} out. {te}?',
        'Let us talk about the rise. {surname} has gone from {seasonStart} to this. {te}, how?',
      ],
      'transfer-saga': [
        'And there is the other conversation around {surname}: {transferLine}. Does all that noise affect a young player? {kp}?',
        'And there is the other conversation around {surname}: {transferLine}. How much does that noise get to a player? {kp}?',
        { t: 'We cannot ignore the transfer talk: {transferLine}. Should {he} stay where {hes} playing every week? {sk}?', when: (f) => f.regular },
        'We cannot ignore the transfer talk: {transferLine}. Stay or go, {sk}?',
      ],
      'record-age': [
        'Let us put the age in context, because the record books make it remarkable.',
        'Some context on the age, from the record books.',
      ],
      'big-game': [
        { t: 'This is now a pattern: {surname} turns up against the best sides. {te}, is that something you can teach?', when: (f) => f.priorBig >= 1 },
        { t: 'Big opponent, big performance, again. {te}, what is it about these nights and {surname}?', when: (f) => f.priorBig >= 1 },
        { t: 'A top side, and {surname} did not look out of place. If anything, the opposite. {te}, what does a night like this tell you?', when: (f) => f.priorBig === 0 },
        { t: 'The first time {surname} has really done it against one of the best sides. {te}, what does a night like this tell you?', when: (f) => f.priorBig === 0 && f.involved },
      ],
      drought: [
        '{surname} has now gone {droughtN} games without a goal. {sk}, how worried should {club} be?',
        '{droughtN} games now without a goal for {surname}. {sk}, is it the player or the team around {him}?',
      ],
      'new-club': [
        'New club, new expectations. {surname} is {newClubGamesText} into life at {club}. {te}, how is {he} settling?',
        '{NewClubGamesText} in at {club} for {surname}. {te}, how long should a move like that take to settle?',
      ],
      'national-wave': [
        'There is a whole country watching this one. {surname} is {demonym}, and at home this is big news. {en}?',
        'Not many {demonym} players get nights like this. {en}, what does it mean back home?',
      ],
    },
    close: [
      { t: 'That is where we will leave it. {surname} is back in action {nextHint}, and we will be watching.', when: (f) => !f.final },
      { t: 'Plenty to come back to. Thanks to all of you. We will see you on the next matchday.', when: (f) => !f.final },
      { t: 'We will pick that argument up next time, I am sure. Thanks for watching.', when: (f) => f.argued && !f.final },
      { t: 'That is the Champions League season over. Thanks for watching, and we will see you when it is back.', when: (f) => f.final && f.ucl },
      { t: 'And that is the final. Thanks to all of you for watching this season.', when: (f) => f.final },
    ],
    htOpen: [
      { t: 'Half-time. {club} {htPhrase}, and {surname} has already {htLine}.', when: (f) => f.htKnown },
      { t: 'Into the break. {club} {htPhrase}, and once again it is {surname} who has {htLine}.', when: (f) => f.htKnown && (f.scored ? f.scoredBefore : f.assistedBefore) },
      { t: 'That is the break. {htScore}. Let us talk about {surname}.', when: (f) => f.htKnown },
      { t: 'Half-time, and {surname} has already {htLine}. Let us talk about it.', when: (f) => f.htKnown === false },
    ],
    // A final is the only game that night and a semi-final has one tie a night; the league phase
    // and the early knockout rounds have several.
    preOpen: [
      { t: 'Welcome to UCL Today. {club} face {opp} tonight, and plenty of the build-up has been about {surname}.', when: (f) => !f.final },
      { t: 'Good to have you with us. {club} against {opp} is our main game, and {surname} is a big part of the story.', when: (f) => f.manyGames },
      { t: 'Welcome in. {club} play {opp} tonight, and we will start with {surname}.', when: (f) => !f.final },
      { t: 'Welcome to UCL Today, on the day of the Champions League final. {club} against {opp}, and plenty of the build-up has been about {surname}.', when: (f) => f.final },
      { t: 'Welcome to the final. {club} against {opp} for the trophy, and {surname} is a big part of the story.', when: (f) => f.final },
      { t: 'Welcome to UCL Today. A semi-final tonight, {club} against {opp}, and we will start with {surname}.', when: (f) => f.semi },
    ],
    // Only when no spotlight follows: the spotlight gives the numbers itself.
    preOpenForm: [
      { t: 'Welcome in. {club} play {opp} tonight. A lot to get through, starting with the form of {surname}: {formLine}.', when: (f) => !f.final },
      'Welcome in. {club} against {opp} tonight, and {surname} comes into it with {formLine}.',
      { t: 'Welcome to the Champions League final. {club} against {opp}, and {surname} comes into it with {formLine}.', when: (f) => f.final },
    ],
    preOpenQuiet: [
      { t: 'Welcome to UCL Today. {club} take on {opp} tonight; we will look at both teams after this.', when: (f) => !f.final },
      { t: 'Hello and welcome. {club} against {opp} is one of tonight\'s games, and we will get to it shortly.', when: (f) => !f.final && !f.semi },
      { t: 'Welcome in. Plenty of games tonight, {club} against {opp} among them.', when: (f) => f.manyGames },
      { t: 'Welcome to UCL Today on the day of the final: {club} against {opp}, with the trophy waiting at the end of it.', when: (f) => f.final },
      { t: 'Welcome to UCL Today. One semi-final tonight, {club} against {opp}, and a place in the final for the winners.', when: (f) => f.semi },
    ],
    spotlightIntro: [
      'Let us take a closer look at {surname}. {SeasonLine}.',
      'The numbers first, then the debate. {surname}: {seasonLine}.',
      'Our player spotlight tonight: {name}, {age}, {nationLine}. {SeasonLine}.',
    ],
    youngTalentIntro: [
      'Every season someone young forces their way into the conversation. This season, one of those names is {surname}.',
      { t: 'A name that keeps coming up on this show: {surname}, {age} years old. Let us look at why.', when: (f) => f.whoBefore },
      { t: '{surname} was barely mentioned at the start of the season. That has changed quickly.', when: (f) => f.month >= 10 || f.month <= 6 },
    ],
  },

  technician: {
    att: {
      header: [
        { t: 'Look at the timing. {surname} does not arrive early; {he} waits for the cross to be committed and then attacks the space in front of the defender. Young strikers usually go too soon and end up standing still.', when: (f) => f.att },
        { t: 'It is not the header that impresses me, it is the run before it. A step towards the back post to take the defender with {him}, then across. That is a striker\'s movement.', when: (f) => f.att || f.mid },
        { t: 'Defenders who attack the ball like that at set pieces are worth goals every season. Look at the starting position: {he} {is} moving before the delivery, and nobody picks {him} up.', when: (f) => f.def || f.gk },
        'Watch the eyes. On the ball all the way, and still steering it at the last moment. That is very difficult to do.',
      ],
      'tap-in': [
        'People will say it was a tap-in. Fine. Ask yourself why nobody else was there. {surname} read the rebound before the shot was even taken.',
        'Being in the right place is a skill. Watch {him} slow down when everyone else speeds up, and the ball comes to {him}.',
      ],
      'long-range': [
        'The technique is the thing: head over the ball, ankle locked, almost no backlift to give the keeper a clue. That does not happen by accident.',
        'Everybody sees the strike. I see the touch before it: out of {his} feet, half a yard, and now the shot is on.',
      ],
      penalty: [
        'In that moment, with that noise, you need a clear head. {surname} picked a side and did not change {his} mind. That is maturity.',
        'People think penalties are simple. Walk up there in a game like this and tell me it is simple. Composed.',
      ],
      'free-kick': [
        'Over the wall and down again. You practise that a thousand times to score it once in a game like this.',
        'The free kick is about repetition and nerve. The repetition you can see in the technique; the nerve you can see in the run-up.',
      ],
      solo: [
        'What I like is the decision at the end. A lot of players beat three men and then shoot from anywhere. {surname} kept going until the angle was right.',
        'The first touch takes {him} past one, the change of pace takes {him} past the second, and then calm. That is the hardest part: calm after the sprint.',
      ],
      volley: [
        'Watch the body shape before the ball arrives. Already open, already balanced. The volley is easy when the preparation is right.',
        'To hit it first time like that you have to decide before the ball comes. No hesitation.',
      ],
      chip: [
        'To chip a keeper you need to know where the keeper is before the ball arrives. One look, and {surname} knew.',
        'Cheeky? No. It is the right finish. The keeper came, so you go over. Simple, if you have the touch.',
      ],
      'one-on-one': [
        'One on one, the keeper wants you to decide early. {surname} waited and made the keeper decide first.',
        'Look at the head. Up, up, then down at the last moment. That is how you finish one on one.',
      ],
      rebound: [
        { t: 'Strikers follow in. Always. It is the most boring advice in football and it got {club} a goal tonight.', when: (f) => f.att },
        'The first shot is saved, and {surname} is the only one still moving. That is not luck. That is a habit.',
      ],
      bicycle: [
        'You cannot coach that. What you can coach is the bravery to try it, and {he} had it.',
        'Most players would not even think of it. With the ball behind you, you need total belief in your technique to try that in a game like this.',
      ],
      other: [
        { t: 'Different goals, same thing underneath: {he} {is} always ready. The ball arrives and {he} {has} already decided.', when: (f) => f.goals >= 2 },
        'Look at how calm {he} {is} when the chance arrives. No rush, no panic, and the finish is the easy part.',
        'The finish looks simple. Getting into that position is the hard part, and {he} made it look easy.',
      ],
      assist: [
        'The assist is the part I would show young players. {He} {has} seen the pass before receiving the ball. One touch to set, one to play.',
        { t: 'Everybody will talk about the goal. I want to talk about the pass. That is a striker thinking like a playmaker.', when: (f) => f.att },
        { t: 'Everybody will talk about the goal. I want to talk about the pass: the weight, the timing, all of it right.', when: (f) => f.mid || f.def || f.gk },
      ],
      noGoalGood: [
        'No goal, but watch {him} without the ball. {He} pulled the centre-back out again and again, and the space {he} left is where {club} did damage.',
        'Sometimes the best thing a forward does is not on the stats sheet. This was one of those games.',
      ],
      // An ordinary game: no goal, nothing much either way.
      neutral: [
        'Quiet. {opp} gave {him} nothing to run into, and {he} never really found a way round it.',
        'Not {his} game in front of goal. The movement was there; the service was not.',
        'For a forward, some games are about patience. This was one of them, and the chance never came.',
      ],
      poor: [
        'It was a difficult night and I am not going to pretend otherwise. The decisions in the final third were not there: shooting when the pass was on, passing when the shot was on.',
        'When it is not going for you, do the simple things. {surname} kept looking for the difficult one.',
        'The body language worried me more than the numbers. At this level you cannot let the last mistake decide the next action.',
      ],
      hatTrick: [
        { t: 'Three goals, three different ways: {typesLine}. That is what I look at. It tells you {he} can hurt you in many ways.', when: (f) => f.goals === 3 && f.types === 3 },
        { t: 'A hat-trick is not luck. One goal can be luck. Three means you kept getting into the right places.', when: (f) => f.goals === 3 },
        { t: '{GoalsWord} in one game. One goal can be luck. That many means you kept getting into the right places, again and again.', when: (f) => f.goals >= 4 },
      ],
    },
    mid: {
      good: [
        { t: 'Watch where {he} receives the ball: half-turned, already facing forward. That buys {club} a second every time, and a second is everything at this level.', when: (f) => !f.modest },
        { t: 'The numbers will say {statLine}. What I saw was a player who decides the tempo. When {he} wanted it quick, it was quick.', when: (f) => !f.modest },
        // A goal or an assist on an otherwise ordinary night.
        { t: 'The pass for the goal was the moment: {he} saw it before anybody else. The rest of the game, {opp} gave {him} very little time on the ball.', when: (f) => f.modest && f.assisted },
        { t: 'The goal was the moment. Apart from that, {opp} kept {him} at arm\'s length, and {he} will want more of the ball next time.', when: (f) => f.modest && f.scored },
      ],
      neutral: [
        'A quiet one for {him}. {opp} closed the space between the lines, and {he} had to work for every touch.',
        'Not much went through {him}. That happens; the good ones keep it simple on days like that, and {he} did.',
        'Tidy, without really hurting {opp}. I want to see {him} take more risks in the final third.',
      ],
      poor: [
        { t: 'Too many touches tonight. In midfield, against a side like {opp}, the extra touch is the one that gets you caught.', when: (f) => f.top },
        'It happens. But a midfielder has to keep showing for the ball, and on a bad night that matters even more.',
        'Not {his} night. A second late on the ball, again and again, and in midfield a second is everything.',
      ],
    },
    def: {
      good: [
        { t: 'I spent my career trying to get past defenders like this. The positioning is the thing: {he} is never square, always half a step ahead of the runner.', when: (f) => f.whoPos === 'forward' && !f.modest },
        'What I like is what {he} does with the ball. Defenders who can pass a line change how you attack them.',
        { t: 'Look at how often {he} {is} first to the ball. That is reading the game, not pace.', when: (f) => !f.modest },
        { t: 'Not a lot to do, and {he} did it without fuss. A clean sheet is a clean sheet.', when: (f) => f.modest && f.cs },
      ],
      neutral: [
        { t: 'A steady game. Nothing spectacular, no big mistakes, and for a defender that is not nothing.', when: (f) => f.conceded <= 1 },
        { t: '{opp} scored, and {he} will look at the goals again. Most of the time, though, the positions were right.', when: (f) => f.conceded >= 1 },
        'Not {his} busiest game. The hard part for a defender is staying switched on when there is little to do.',
      ],
      poor: [
        'Defending is concentration, ninety minutes of it. There were moments in this game where the concentration went.',
        'Not {his} best game. The positioning was a fraction off, and at this level a fraction is enough.',
        { t: 'When you are a defender, one lapse is what people remember. This time there were a couple, and {opp} punished one.', when: (f) => f.conceded > 0 },
      ],
    },
    gk: {
      good: [
        { t: 'As a forward I hated keepers who stayed big and waited. That is what {he} did all night.', when: (f) => f.whoPos === 'forward' && !f.modest && f.saves >= 2 },
        'The saves you see. What I watch is the starting position: always set, always square to the ball. That makes the striker\'s job very hard.',
        { t: '{opp} had their chances, and every time the shot came, {surname} was set. Nothing got past {him}.', when: (f) => f.cs && f.saves >= 2 },
        { t: 'A quiet game for {him}, and the clean sheet is what counts. Nothing came that {he} could not handle.', when: (f) => f.cs && f.saves <= 2 },
      ],
      neutral: [
        { t: 'Hard to blame {him} for the goals. The question is whether {he} could have got closer to one of them.', when: (f) => f.conceded >= 1 },
        'Not much to do, and what came {his} way, {he} dealt with. That is a goalkeeper\'s game sometimes.',
      ],
      poor: [
        'Keepers are judged on one moment. This time one moment went wrong. It happens to everybody; what matters is the next game.',
        'It was not {his} night. A couple of decisions coming off the line were not right, and at this level you get punished.',
      ],
    },
    ivCalm: [
      { t: 'That is the right attitude. The talking is done on the pitch.', when: (f) => !f.loss },
      { t: 'You can hear how much it hurts. That is a good sign: {he} cares.', when: (f) => f.loss },
      'No drama, just football. I like that.',
    ],
    comparisonCaution: [
      'I do not like comparisons. Let {him} be {surname}. The day you compare {aAge} to a legend, you put weight on {his} shoulders that {he} did not ask for.',
      'Everybody will reach for a name from the past. Do not. Let {him} build {his} own name.',
    ],
    standard: [
      { t: 'The talent is obvious. The next level is doing this in February, away from home, when nobody is talking about you.', when: (f) => f.good && f.month !== 2 },
      'I want to see what {he} {does} next week. One night is a moment. A season is a career.',
    ],
    // Answers to the debate questions, one bank per question.
    breakoutTake: [
      'It has not come from nowhere. You can see the work in {his} game: the decisions, the habits. Now everybody else can see it too.',
      'From the outside it looks sudden. It never is. {He} {has} been doing the right things for a long time, and now the stage is big enough for people to notice.',
    ],
    bigGameTake: [
      { t: 'You cannot teach it, but you can prepare for it. The best players want these nights, and {he} wants them.', when: (f) => f.priorBig >= 1 },
      { t: 'Some of it is character. On nights like this you either grow or you shrink, and {he} grows.', when: (f) => f.priorBig >= 1 },
      { t: 'That {he} {is} not afraid of the stage. One night is one night, but you cannot fake that.', when: (f) => f.priorBig === 0 },
      { t: 'That {he} belongs at this level. The next step is doing it again, and then again.', when: (f) => f.priorBig === 0 },
    ],
    newClubTake: [
      { t: 'A move takes time: new teammates, new demands from the coach. From what I see, {he} {is} settling quicker than most.', when: (f) => f.good },
      { t: 'It takes time. New teammates, new ideas, a new way of playing. A night like this is part of it, and {he} will be better for it.', when: (f) => f.poor || f.q === 'neutral' },
      'Give it time. The first weeks at a new club are about learning what the coach wants, and the football follows.',
    ],
    sagaTake: [
      { t: 'The noise is part of it now. The best answer is the one {he} gave tonight: play.', when: (f) => f.good },
      'It can affect you. You read things, people talk to you. The best players learn to switch it off on the pitch.',
    ],
    droughtTake: [
      'Strikers go through this. The worry is when you stop getting the chances, not when you stop scoring them.',
      'I have seen this so many times. One goes in off {his} knee, and suddenly {he} {is} scoring every week again.',
    ],
    overhypedTake: [
      'Overhyped is the wrong word. Expectations moved faster than {he} did. That is not the same thing.',
      'You do not become a bad player in one night. But {he} has to understand that now people will judge every game.',
    ],
    eliteYoungTake: [
      'For me the quality is elite. The consistency is not there yet, and that is normal at {ageYears}.',
      'Elite? The ability, yes. The habits, we will see. Habits are what keep you there.',
    ],
    preview: [
      'What I want to see from {surname} tonight is the movement in the box early on. If {he} gets the centre-backs turning, {club} will have chances.',
      'Against {opp} the space will be small. {surname} has to be patient. Young players want the ball every minute; sometimes the best thing is to wait.',
      'Watch where {surname} starts {his} runs tonight. Out wide, one against one with a full-back, is where {opp} will have to change something.',
      'The first twenty minutes will tell us a lot. If {surname} gets touches in the box early, {his} confidence does the rest.',
      '{opp} will try to deny {him} the ball between the lines. The question is whether {he} has the patience to come and find it.',
    ],
    // The same preview for a midfielder, a defender and a goalkeeper.
    previewMid: [
      'What I want to see from {surname} tonight is how {he} receives under pressure. {opp} will press, and the midfielder who can turn out of it changes the game.',
      'Watch {surname} between the lines. If {he} can take the ball on the half-turn, {club} can play through {opp} instead of around them.',
      'In midfield, nights like this are about tempo. {surname} has to decide when to speed it up and when to slow it down.',
    ],
    previewDef: [
      { t: 'As a forward, the defenders I hated were the ones who never let you turn. That is the test for {surname} tonight.', when: (f) => f.whoPos === 'forward' },
      'For {surname} it starts with the starting position. Get that right against {opp} and you rarely have to sprint.',
      'Watch {surname} when the ball goes wide. A defender who stays half-turned sees the ball and the runner at the same time.',
    ],
    previewGk: [
      { t: 'As a forward, I always tested a young goalkeeper early: a shot from distance, a cross under pressure. Expect {opp} to do the same to {surname}.', when: (f) => f.whoPos === 'forward' },
      'With a goalkeeper I watch the first cross. Come and claim it cleanly, and the whole back line relaxes.',
      '{surname} could have long spells with nothing to do tonight. The hard part for a goalkeeper is staying switched on for the one moment that matters.',
    ],
    // Revisits depend on what was claimed: praise that came true or not, doubt that came true or not.
    praiseRight: [
      { t: 'I said it and I will say it again: the details were there. This was the proof.', when: (f) => !f.loss && !f.modest },
      { t: 'I am happy to be right, but I am happier for {him}.', when: (f) => !f.loss },
      { t: 'The quality was there, as I thought. It was not enough for {club} tonight.', when: (f) => f.loss },
      { t: 'I was right about {him}. Nobody here is celebrating that result, though.', when: (f) => f.loss },
    ],
    praiseWrong: [
      'Not tonight. I said the next step, not the last one. I still believe it.',
      'I got that one wrong. It does not change what I see in {him}.',
    ],
    praiseWrongTonight: [
      'Not tonight. I would make the same call again.',
      'I got that one wrong. It does not change what I see in {him}.',
    ],
    doubtRight: [
      'I said it with respect, and tonight showed why. {He} will learn from it.',
      'It was not a criticism. It was a reading of the game, and it was right.',
    ],
    // A doubt about tonight that came true, when the player still had a good game.
    doubtRightTonight: [
      { t: 'I said it with respect, and tonight showed why. {He} will learn from it.', when: (f) => !f.good },
      { t: 'It was not a criticism. It was a reading of the game, and it was right.', when: (f) => !f.good },
      { t: 'No goal, as I thought. But the rest of {his} game was excellent, and that matters more.', when: (f) => f.good && !f.scored && f.claimType === 'score-next' },
      { t: 'Right on that one, but {he} played well. I will not pretend otherwise.', when: (f) => f.good },
      'A reading of the game, nothing more.',
    ],
    doubtWrong: [
      'I was wrong. Good. I like being wrong about young players in that direction.',
      'I was wrong, and happily so. {He} answered it on the pitch.',
      'That one is on me. {He} did it and I did not think {he} would yet.',
    ],
    predictYes: [
      '{He} scores. The chances will come.',
      'One goal for {surname}, at least.',
      '{He} scores. {He} {is} getting into the right places too often not to.',
      'A goal for {surname}. The service has been too good lately.',
    ],
    predictNo: [
      'I think {opp} will keep {him} off the scoresheet tonight. That is no criticism, it is respect for {opp}.',
      'No goal for {surname}, I think. {opp} defend well as a unit.',
      'No goal tonight. {opp} will put two players on {him} whenever {he} turns.',
    ],
    // A midfielder: a goal or an assist. A defender or goalkeeper: a clean sheet.
    predictInvolvedYes: [
      '{surname} gets a goal or an assist tonight. {He} {is} arriving in the box more and more.',
      'An assist for {surname}, at least. The passes {he} {has} been playing between the lines will find somebody tonight.',
    ],
    predictInvolvedNo: [
      'I do not see {surname} deciding this one in the final third. {His} job tonight is to control the game.',
      'Nothing in front of goal for {surname}, I think. It will be a game for the players at either end.',
    ],
    predictCleanYes: [
      'Clean sheet tonight. {club} have been well organised at the back, and {surname} is a big part of that.',
      'I think {club} keep {opp} out. The way {surname} reads the game, I do not see many clear chances.',
    ],
    predictCleanNo: [
      '{opp} will score. They have too much quality in the final third to be kept out for ninety minutes.',
      'Not a clean sheet, no. {opp} will find a way through at some point. The question is how often.',
    ],
  },

  skeptic: {
    // After a good game: the voice of caution.
    ivBold: [
      { t: 'Good. I like a player with a bit of edge. Now do it again.', when: (f) => f.win && (f.scored || f.big) },
      { t: 'Confidence is great. Results are better.', when: (f) => !f.win },
      { t: 'Fair enough. Play like that and you can say what you like.', when: (f) => f.good && f.win },
      { t: 'Bold. I hope the football keeps up with the words.', when: (f) => !f.good },
    ],
    ivCalm: [
      { t: 'Good answer. No excuses, no noise.', when: (f) => !f.loss },
      { t: 'The right answer. Now the reaction has to come on the pitch.', when: (f) => f.loss },
    ],
    doubt: [
      { t: 'I am not getting carried away. One night. I want to see {him} do it against a side that defends properly.', when: (f) => (f.att || f.mid) && !f.strong && !f.loss },
      { t: 'Great finish, great night. But I want to see the work without the ball too, because at this level that is what gets found out.', when: (f) => f.scored && f.outfield },
      { t: 'I would want to see that against a back four that is organised. {opp} made it easy at times.', when: (f) => (f.att || f.mid) && !f.strong },
      { t: 'The league form tells you more than one Champions League night. {leagueLine}.', when: (f) => f.ucl && f.att },
      { t: 'Nice on the ball, I will give {him} that. I want to see {him} do the other half of the job too: winning it back, tracking runners.', when: (f) => f.mid },
      { t: 'A clean sheet is a team effort. I want to see {him} do it when {club} are under pressure for ninety minutes.', when: (f) => (f.def || f.gk) && f.cs },
      { t: 'Good, fine. But at the back you are judged over a season, not one game. Ask me again in a couple of months.', when: (f) => f.def || f.gk },
      { t: 'Good saves. But I want to see {him} command the box when the crosses come in, because that is where keepers get found out.', when: (f) => f.gk },
      'Good. Now do it again. That is the bit that tells you something.',
    ],
    doubtAgainstTop: [
      'I will judge {him} when {he} {has} done it against a top side. That is the test, and {he} {has} not passed it yet.',
      'Do it against one of the big sides and I will be the first to say so.',
    ],
    grudging: [
      { t: 'I have been hard on {him}, so I will say it: against {opp}, on this stage, that is a serious performance.', when: (f) => f.whoDoubted && f.ucl },
      { t: 'You cannot argue with that. I wanted to see it against a top side, and {he} {has} done it.', when: (f) => f.whoDoubted },
      { t: 'Fair play. When I am wrong I am wrong. That was top level.', when: (f) => f.whoDoubted },
      'Against {opp}, that is a serious performance. No arguments from me.',
      'That is the level. Against a side like {opp}, you cannot ask for much more.',
    ],
    concede: [
      'I said {claim}. {He} {has} answered that. I will take that one on the chin.',
      'Yeah, I said that. I was wrong, and I am glad to say so.',
    ],
    doubleDown: [
      'I said {claim}, and tonight did not change my mind.',
      'Still waiting. I said it then and I am saying it now.',
    ],
    poor: [
      { t: 'This is what worries me: when it goes wrong, {he} drifts out of the game. At this level you have to affect it even when you are not at your best.', when: (f) => f.outfield },
      '{StatLine}. That is not good enough at this level, whatever {his} age.',
      'Nobody is saying {hes} a bad player. I am saying this level does not wait for anybody.',
      { t: 'For a goalkeeper the margins are tiny. On a day like this, one moment is all anybody remembers.', when: (f) => f.gk && f.conceded > 0 },
    ],
    neutral: [
      'Fine. Nothing more than that, and at this level fine does not last long.',
      'Steady, nothing more. {He} will want more from a game like that.',
    ],
    overhypedYes: [
      'The hype has run ahead of the player. That is not {his} fault, it is ours, but somebody has to say it.',
      { t: 'There is a lot of noise around {him} for {seasonGoalsText} in {seasonAppsText}.', when: (f) => f.att || f.mid },
      { t: 'A lot of noise around {him}, and then a game like this. A goalkeeper is judged on the days it goes wrong.', when: (f) => f.gk },
      { t: 'A lot of noise around {him}, and then a game like this. A defender is judged on the bad days, not the good ones.', when: (f) => f.def },
    ],
    eliteYoungWait: [
      'Elite is doing it for five years. Ask me again in May.',
      'Elite young player? Good young player. Elite is a word we hand out far too easily on this show.',
    ],
    breakoutTake: [
      'Let us calm down. It is a good season, not a career. Do it again next year and we will talk.',
      'I like {him}. But a breakout season is the easy bit. The second one is when defenders have worked you out.',
    ],
    bigGameTake: [
      { t: 'Fine, {he} turns up on the big nights. The test is turning up on the ordinary ones as well.', when: (f) => f.priorBig >= 1 },
      { t: 'It is a pattern now, I will give {him} that. Big players do it in the big games.', when: (f) => f.priorBig >= 1 },
      { t: 'Once is a good night. Do it again against a side like this and then we can talk about a big-game player.', when: (f) => f.priorBig === 0 },
      { t: 'I enjoyed it. Now I want to see it in the next big game, and the one after that.', when: (f) => f.priorBig === 0 },
    ],
    sagaTake: [
      { t: 'Stay. Play every week, get another season in the legs, then move. A young player sitting on a bench at a bigger club learns nothing.', when: (f) => f.regular },
      'I would not be in a rush. Moves go wrong when players go too early, and you do not always get a second chance.',
    ],
    droughtTake: [
      '{droughtN} games is long enough for people to start asking questions, and {he} will hear them. That is the test now.',
      'Worried? Not yet. But a striker is judged on goals, and {droughtN} games without one is a run {he} needs to end soon.',
    ],
    defLens: {
      good: [
        { t: 'As a defender, what I liked was the body position: never square, always showing the attacker the way {he} wanted.', when: (f) => f.whoPos === 'defender' },
        'That is proper defending. Not the last-ditch stuff that gets on the highlights, the positioning that means you do not need it.',
      ],
      poor: [
        { t: 'As a defender, I look at the goal and I look at {him}. Too far from the runner. That is a basic.', when: (f) => f.whoPos === 'defender' && f.conceded > 0 },
        'You cannot switch off for a second at this level, and tonight was not {his} night.',
        'The basics were not there: the distances, the starting positions. {He} will not enjoy watching it back.',
      ],
    },
    preview: [
      'This is a proper test for {surname}. {opp} will not give {him} the room {he} {has} been getting.',
      'Everyone wants to talk about {surname}. I want to see how {he} copes when the game is not going {his} way.',
      'I want to see {surname} do the ugly stuff tonight: pressing, tracking back, winning the second ball.',
      { t: 'Good players have good nights. Very good players do it against sides like {opp}. Let us see.', when: (f) => f.top },
      'All the talk this week has been about {surname}. That kind of build-up can weigh on a young player.',
    ],
    previewDef: [
      'I know how this goes for a young defender. One mistake on a night like this gets replayed all week. {surname} has to be switched on for ninety minutes, not eighty-five.',
      'Big test for {surname}. {opp} will run at {him} early and see if {he} can handle it.',
      'Defending at this level is concentration and communication. I want to hear {surname} talking from the first minute.',
    ],
    previewGk: [
      'Big nights find goalkeepers out. I want to see {surname} dominate {his} box, not stay stuck on {his} line.',
      'It is not the saves you expect that make a goalkeeper on nights like this. It is the one you do not see coming.',
    ],
    banterReply: [
      'Somebody has to keep {en} grounded.',
      'I am the only one here doing the job properly.',
    ],
    // A good game in a defeat: credit, and the result.
    lossGood: [
      { t: '{He} did {his} bit. But {club} lost, and in games like this the best players drag a team over the line.', when: (f) => !f.modest },
      { t: 'One good moment on a bad night for {club}. I do not think {he} will be happy with the rest of it.', when: (f) => f.modest },
      { t: 'The assist was good. The rest of it, {he} will want to watch back.', when: (f) => f.modest && f.assisted && !f.scored },
      { t: 'Fair play to {him} for the goal. It still ended in defeat, and that is what {he} will remember.', when: (f) => f.scored },
      'Individually, fine. But nobody in that dressing room will be talking about their own game.',
      'Credit to {him}. But a defeat is a defeat, and {he} will know that better than anyone.',
    ],
    praiseRight: [
      'I can be generous too, you know.',
      'See? I do say nice things sometimes.',
    ],
    praiseWrong: [
      'There you go. I gave {him} the benefit of the doubt and look what happened.',
      'That is what I get for being generous.',
    ],
    praiseWrongTonight: [
      { t: 'There you go. I gave {him} the benefit of the doubt and look what happened.', when: (f) => !f.good },
      { t: 'That is what I get for being generous.', when: (f) => !f.good },
      { t: 'No goal, so I was wrong. {He} still had a very good game.', when: (f) => f.good && !f.scored },
      'Wrong on that one. Fair enough.',
    ],
    doubtRight: [
      'Told you.',
      'I said it, and I take no pleasure in it. Well, a bit.',
    ],
    doubtRightTonight: [
      { t: 'Told you.', when: (f) => !f.good },
      { t: 'I said it, and I take no pleasure in it. Well, a bit.', when: (f) => !f.good },
      { t: 'I said {he} would not score, and {he} did not. I will give {him} the assists, though.', when: (f) => f.good && f.assisted && !f.scored && f.claimType === 'score-next' && !f.claimInvolved },
      { t: 'Right about the goal. Wrong about the game: {he} was very good.', when: (f) => f.good && !f.scored && f.claimType === 'score-next' },
      { t: '{opp} scored, as I said. Not much {he} could do about it, though.', when: (f) => f.good && f.claimType === 'clean-sheet' },
      'I got that one right. It happens.',
    ],
    doubtWrong: [
      { t: 'Good performance. No arguments from me tonight.', when: (f) => !f.loss && !f.modest },
      'Yeah, I said that. I was wrong, and I am glad to say so.',
      { t: 'Fair enough, {he} proved me wrong there. Shame about the result.', when: (f) => f.loss },
    ],
    predictYes: [
      'I will go with {surname} to score. Do not get used to it.',
      'Fine. {surname} scores. There, I said it.',
      'I think {he} scores, and I think you will all remind me of it.',
    ],
    predictNo: [
      '{opp} keep {him} off the scoresheet.',
      'Not tonight. {opp} will have done their homework on {him}.',
      'No goal. This is a step up from what {he} {has} been facing.',
      '{opp} have been here before. I cannot see {him} scoring.',
    ],
    predictInvolvedYes: [
      'Fine, I will say {surname} gets an assist. There, I said something nice.',
      '{surname} sets one up. I can see {him} finding a pass or two tonight.',
    ],
    predictInvolvedNo: [
      'Nothing from {surname} in the final third tonight. This is a step up.',
      '{opp} will take {him} out of the game. No goal, no assist.',
    ],
    predictCleanYes: [
      'I will say clean sheet. Do not get used to me being this positive.',
      '{club} keep it tight tonight. I can see them keeping {opp} out.',
    ],
    predictCleanNo: [
      '{opp} score. Teams at this level always get a chance or two, and they will take one.',
      'No clean sheet. {opp} will have done their homework on {surname}.',
    ],
  },

  enthusiast: {
    good: [
      'I love watching {him} play. {He} plays with no fear, and you cannot teach that.',
      { t: 'At {ageYears}, doing that on this stage? Come on. That is special.', when: (f) => f.ucl && f.youngish },
      { t: 'I have been saying it for weeks. Now everybody can see it.', when: (f) => f.whoWeeks && !f.loss && !f.modest },
      { t: 'What I like most is the freedom. When young players play without fear, you get nights like this.', when: (f) => f.outfield && !f.loss && !f.modest },
      { t: 'Gutted for {him}. {He} did everything {he} could, and on another day that is enough.', when: (f) => f.loss },
      { t: 'Nobody in that dressing room will be pointing at {surname}. {He} gave everything.', when: (f) => f.loss },
      { t: 'That is a goalkeeper who wants the big moments. Some of those saves were outstanding.', when: (f) => f.gk && f.saves >= 3 },
      { t: 'Nobody got past {him}. When a defender plays like that, the whole team grows.', when: (f) => f.def && f.cs },
      { t: 'That is why I get so excited about {him}. You saw it. Everybody saw it.', when: (f) => !f.modest },
      { t: 'Not {his} best game, but look at the moment. When it mattered, {he} made the difference.', when: (f) => f.modest && f.involved && f.win },
      { t: 'Not a perfect night for {him}, but {he} still produced something. Good players find a way.', when: (f) => f.modest && f.involved },
    ],
    ivBold: [
      'I love it. Let {him} talk.',
      'That is what you want: a player who believes in {himself}.',
    ],
    // A quiet game: the enthusiast is not worried.
    quiet: [
      'Not {his} day, but I am not worried. Players like {him} have quiet games.',
      { t: 'A short run-out. Give {him} more minutes and you will see more.', when: (f) => f.mins < 30 && !f.started },
    ],
    defend: [
      { t: 'Hold on. {Hes} {ageYears}. One bad game and we are writing {him} off? Not on my watch.', when: (f) => f.youngish },
      'Hold on. One bad game and we are writing {him} off? Not on my watch.',
      'Everybody has an opinion when it goes wrong. I want to see how {he} responds next time out.',
      'Even the very best have nights like this. What matters is the reaction.',
    ],
    banter: [
      '{sk} would find something wrong with a clean sheet.',
      '{sk}, you are allowed to enjoy football, you know.',
      'Look at {sk}\'s face. You know I am right.',
    ],
    eliteYoungYes: [
      'For me, yes. Elite young player. I am not waiting until May.',
      'Yes. Easy. Look at the games {he} {has} turned up in.',
    ],
    overhypedNo: [
      { t: 'Overhyped? {Hes} {ageYears}, with {seasonGoalsText} this season. What exactly are we expecting?', when: (f) => (f.att || f.mid) && f.youngish && f.scoredBefore },
      'No chance. Bad nights are part of it. The ceiling has not changed because of ninety minutes.',
      { t: 'One bad game does not undo {seasonLine}.', when: (f) => f.involvedBefore },
      'Overhyped is a word for people who only watch the highlights. Watch {him} every week and you see the player.',
      { t: 'Goalkeepers make mistakes in front of everybody. That does not make {him} overhyped, it makes {him} a goalkeeper.', when: (f) => f.gk },
    ],
    breakout: [
      'This is what this competition does: one night, and the whole of Europe knows the name.',
      { t: 'I have been telling people about {him} for months. Now everybody knows.', when: (f) => f.whoMonths },
      'A year from now we will look back at this season as the start of it. I am convinced.',
    ],
    sagaTake: [
      'Wherever {he} ends up, {he} will be fine. Players like this find a way.',
      { t: 'Look at the way {he} played tonight. Does that look like somebody distracted by transfer talk?', when: (f) => f.good },
    ],
    droughtTake: [
      'Goals come in runs. {He} {is} still getting into the positions, and the goals will come.',
      'Strikers have spells like this. I would still want {him} in my team every week.',
    ],
    preview: [
      'If {he} gets one early, watch out. That is when {he} {is} at {his} best.',
      'I cannot wait to watch {him} against {opp}. This is the kind of night that suits {him}.',
      'Give {him} the ball and get out of the way. That is my tactical analysis.',
      'I have been looking forward to this one all week, mainly because of {surname}.',
      { t: 'Big crowd, big opponent, young player with no fear. I like it.', when: (f) => f.top },
    ],
    previewMid: [
      'Give {him} the ball and let {him} run the game. That is my tactical analysis.',
      'I love watching {surname} in there. Never hides, always wants the ball.',
    ],
    previewDef: [
      { t: 'As a defender myself, I love watching {surname}. Reads the game, never panics.', when: (f) => f.whoPos === 'defender' },
      { t: 'Big crowd, big opponent, young defender with no fear. I like it.', when: (f) => f.top },
      'I like {surname} on nights like this. Calm, reads it early, never panics.',
    ],
    previewGk: [
      'A young goalkeeper on a night like this? I would be nervous. {surname} will not be.',
      'I have a good feeling about {surname} tonight. Big saves on big nights.',
    ],
    praiseRight: [
      { t: 'What did I tell you? I said it.', when: (f) => !f.loss },
      { t: 'I am taking a lap of honour for that one.', when: (f) => !f.loss && !f.modest },
      { t: 'I called it, but I am not celebrating. Not with that result.', when: (f) => f.loss },
      { t: 'At least I got one thing right tonight. Shame about the result.', when: (f) => f.loss },
    ],
    praiseWrong: [
      'Fine, I got that one wrong. I will still back {him} next time.',
      'Not my finest prediction. I am still on the bandwagon, though.',
    ],
    doubtRight: [
      'I hate being right about that one.',
      'Sometimes I wish I was wrong. That was one of those times.',
    ],
    doubtRightTonight: [
      { t: 'I hate being right about that one.', when: (f) => !f.good },
      { t: 'Sometimes I wish I was wrong. That was one of those times.', when: (f) => !f.good },
      { t: 'Right, but who cares? {He} was brilliant anyway.', when: (f) => f.good },
      'I will take being right, I suppose.',
    ],
    doubtWrong: [
      'Best thing about being wrong: {he} proved me wrong. Love it.',
      'Wrong, and I have never been happier about it.',
    ],
    predictYes: [
      '{surname} scores tonight.',
      '{surname} to score. I am not even thinking about it.',
      '{He} scores. Maybe two.',
      'Goal for {surname}. Write it down.',
    ],
    predictNo: [
      'I will be careful tonight: no goal for {surname}. It hurts me to say it.',
      'My heart says {he} scores, my head says {opp} are too good. I am going with my head, just this once.',
    ],
    predictInvolvedYes: [
      '{surname} gets an assist. Maybe a goal as well. I am feeling generous.',
      'Goal or assist for {surname}. Easy.',
    ],
    predictInvolvedNo: [
      'I will be careful tonight: {opp} keep {him} quiet. It hurts me to say it.',
      'Not tonight for {surname}, I think. {opp} will be all over {him}.',
    ],
    predictCleanYes: [
      'Clean sheet. I have a feeling about this one.',
      'Nobody is getting past {surname} tonight. Clean sheet, write it down.',
    ],
    predictCleanNo: [
      'My heart says clean sheet, my head says {opp} score at least once. Head wins, just this once.',
      'I would love to say clean sheet. I just think {opp} will find a way at some point.',
    ],
  },

  keeper: {
    // From the goalkeeper's side, by the type of the first goal the player scored.
    finish: {
      early: [
        { t: 'From a goalkeeper\'s point of view, the one that hurts is the early strike: hit before the keeper could set the feet. Nothing you can do.', when: (f) => f.whoPos === 'goalkeeper' },
        'The keeper is not set when that is hit, and that is the point. {surname} took the shot before the keeper was ready.',
      ],
      wait: [
        { t: 'As a keeper, the striker you fear is not the one who hits it hardest. It is the one who waits. {surname} waited.', when: (f) => f.whoPos === 'goalkeeper' },
        'The keeper wants the striker to commit first. {surname} did not, and once the keeper moves, it is over.',
      ],
      close: [
        'From that close, the keeper has no chance. The work was done before the ball arrived.',
        'Nothing a keeper can do from there. The only question is who gets there first, and it was {surname}.',
      ],
      header: [
        'Headers like that are a keeper\'s nightmare: the ball changes direction late and there is no time to adjust.',
        'With a header from that close, the keeper can only react. Get the direction right, like {surname} did, and there is no chance.',
      ],
      'free-kick': [
        { t: 'As a keeper you set your wall and you trust it. When the ball goes over and dips like that, there is nothing left to do.', when: (f) => f.whoPos === 'goalkeeper' },
        'Over the wall and dipping. The keeper has to wait to see it, and by then it is too late.',
      ],
      penalty: [
        'Penalties are a guessing game for the keeper until the taker gives something away. {surname} gave nothing away.',
        'The run-up gave nothing away and the placement was right. Against a penalty like that, the keeper needs luck.',
      ],
      other: [
        'For a keeper, the worst finishes are the ones you do not see coming. That was one of them.',
        'The keeper is beaten by the decision more than the strike. {surname} picked the spot early and hit it.',
      ],
    },
    mentality: [
      { t: 'What I look at on these nights is the mentality. Big games are won by people who want the responsibility when it matters. {surname} wanted it.', when: (f) => f.good && !f.loss },
      { t: 'It hurts, but what I saw was the mentality. {He} wanted the responsibility when it mattered, and that does not go away with the result.', when: (f) => f.good && f.loss },
      { t: 'I have played in nights like this. You cannot fake it. Either you want the responsibility or you hide. {He} wanted it.', when: (f) => f.good && f.whoPos },
    ],
    gkGood: [
      { t: 'The saves {he} made were the ones that mattered. Set early, strong hands, no fuss.', when: (f) => f.saves >= 1 },
      { t: 'Goalkeepers get remembered for mistakes. There were none, and the saves that mattered were made.', when: (f) => f.saves >= 1 && f.conceded <= 1 },
      { t: 'A clean sheet, and nothing about it was lucky. {He} {was} in the right place every time.', when: (f) => f.cs },
      'Calm, all game. That spreads to the defenders in front of {him}.',
    ],
    gkPoor: [
      'Every goalkeeper has had a night like that. The test is the next training session, not the next game.',
      'It was not {his} day. A goalkeeper has to forget it quickly, and the good ones do.',
    ],
    sagaTake: [
      'It gets to everybody a little. The ones who last are the ones who can leave it in the dressing room.',
      { t: 'The best thing {he} can do is what {he} did tonight: play, and let other people do the talking.', when: (f) => f.good },
    ],
    preview: [
      'Nights like this are about the mentality. I want to see who wants the ball when it gets difficult.',
      'From the goal you can tell who is nervous in the first five minutes. I will be watching for that.',
      'Experience matters on these nights. The young ones have to learn it on the pitch.',
    ],
    previewGk: [
      { t: 'As a goalkeeper I watch the young ones in the warm-up. The first catch, the first kick, the body language. It tells you how {he} {is} feeling.', when: (f) => f.whoPos === 'goalkeeper' },
      'On nights like this a goalkeeper has to be loud. Organise, talk, take charge. I want to hear {surname} from up here.',
    ],
  },

  whiparound: {
    scene: [
      'I am down by the pitch, and the {side} supporters are still here, still singing.',
      { t: 'The atmosphere has not dropped since the final whistle. There is one name being sung, and you can guess whose it is.', when: (f) => f.big },
      'Plenty of noise still at this end of the ground. The {side} fans know what they have just seen.',
    ],
    sceneLoss: [
      'A subdued end here. The {side} supporters are filing out quietly.',
      'It has gone very quiet on the {side} side of the ground.',
    ],
    goalCall: [
      'Goal in {matchName}! {surname} for {club}, {minuteText}.',
      'We have to go to {matchName}: {surname} has scored, {minuteText}.',
    ],
    goalCallNoMin: [
      'Goal in {matchName}! {surname} for {club}.',
      'We have to go to {matchName}: {surname} has scored.',
    ],
    assistCall: [
      'Goal in {matchName} for {club}, {minuteText}, and it is {surname} who sets it up.',
      'Goal for {club} in {matchName}, {minuteText}. {surname} with the assist.',
    ],
    assistCallNoMin: [
      'Goal in {matchName} for {club}, and it is {surname} who sets it up.',
      'Goal for {club} in {matchName}. {surname} with the assist.',
    ],
    interviewLead: [
      'I grabbed {surname} on the way off the pitch.',
      'We managed a couple of questions with {surname} after the game.',
    ],
  },

  // Former forwards on a highlights or studio panel. Not written in the first person about their
  // own careers: the registry does not record every pundit's playing position.
  striker: {
    neutral: [
      { t: 'A quiet one. The movement was there at times; the end product was not.', when: (f) => f.att || f.mid },
      'Nothing much happened around {him}. That is a team thing as much as a player thing.',
      { t: 'Not a lot to judge from {minutes} minutes off the bench.', when: (f) => f.mins < 30 && !f.started },
    ],
    good: [
      { t: 'I love that. Proper centre-forward play: in the right place, and the finish is decided before the ball arrives.', when: (f) => f.att && f.scored },
      { t: 'Movement first, finish second. The movement is what gets you the chance; most people only see the finish.', when: (f) => f.scored && f.outfield },
      { t: 'That is the bit you cannot coach: wanting it more than the defender. {He} wanted it.', when: (f) => f.att || f.mid },
      { t: 'What I liked was the work without the ball. {He} kept pulling defenders around, and that made room for everybody else.', when: (f) => (f.att || f.mid) && !f.scored },
      { t: 'Every time {club} needed somebody to take the ball, {surname} wanted it.', when: (f) => f.mid },
      { t: 'Forwards want to get at a defender and turn them. Nobody managed that against {surname}.', when: (f) => f.def },
      { t: 'From a striker\'s point of view, that is the kind of goalkeeper you hate playing against: never goes down early, makes you beat {him}.', when: (f) => f.gk },
      'Good performance. {He} did the simple things well, and at this level that wins you games.',
    ],
    poor: [
      { t: 'Strikers have days like that. What you do not want is to stop getting into the positions. {He} kept getting there, which is the good news.', when: (f) => f.att },
      { t: 'Too many touches in the box. In there you have to be ruthless: one touch and shoot.', when: (f) => f.att || f.mid },
      { t: 'Not a good day. {He} will look at the goals and know {he} could have done better with at least one of them.', when: (f) => (f.def || f.gk) && f.conceded > 0 },
      'One to forget. The best thing {he} can do is get the next game played.',
    ],
  },

  // Studio analysts (a former player or a journalist): tactics and roles, never the speaker's
  // own playing career.
  analyst: {
    good: [
      { t: 'Tactically, {club} are getting {him} the ball in the areas {he} likes, and {he} {is} doing the rest.', when: (f) => (f.att || f.mid) && !f.loss },
      { t: 'No consolation in the result, but {club} found {him} in the right areas all game, and {he} did {his} part.', when: (f) => (f.att || f.mid) && f.loss },
      { t: 'Look at the shape when {club} win it back: {surname} is the first option every time. The whole team plays through {him} now.', when: (f) => (f.mid || (f.att && f.involved)) && f.regular && !f.modest },
      { t: 'What strikes me is how {club} have built around {him}. That is a big statement about how they rate {him}.', when: (f) => f.outfield && f.regular && !f.intl },
      { t: 'Look at how high {club} can hold the line with {him} in there. {He} reads it early, and the whole back four steps up with {him}.', when: (f) => f.def },
      { t: 'The calm on the ball is what I like. {club} can build from the back because {he} does not panic under pressure.', when: (f) => f.def },
      { t: '{club} can play out from the back because {he} {is} so comfortable with the ball at {his} feet. That changes how the whole team starts its attacks.', when: (f) => f.gk },
      { t: 'The clean sheet is the headline, but look at the positioning. {He} {is} set every time the shot comes, and that is why the saves look easy.', when: (f) => f.gk && f.cs },
    ],
    poor: [
      { t: 'The issue was the supply as much as the player. {Club} could not get {him} the ball where {he} wanted it.', when: (f) => f.att || f.mid },
      { t: 'It is a team problem first. But at this level the best players solve team problems on their own now and again.', when: (f) => f.outfield },
      { t: 'Defensively it was not good enough, and {he} will know it. The distances between {him} and the next defender were too big for too long.', when: (f) => f.def },
      { t: 'For a goalkeeper the decisions are everything. A couple of them were wrong, and at this level that costs you.', when: (f) => f.gk },
    ],
    // A quiet game: no praise and no inquest.
    neutral: [
      'A quiet game for {surname}: {statLine}. Some games pass you by, and this was one of them.',
      { t: 'Not much of the ball for {surname}, and {club} did not play through {him} the way they usually do.', when: (f) => f.outfield && f.regular && f.mins >= 45 },
      { t: 'A steady game in goal: {statLine}. Nothing to fault, not much to praise.', when: (f) => f.gk },
      { t: 'Solid at the back without standing out: {statLine}.', when: (f) => f.def },
      { t: '{minutes} minutes off the bench, and not much time to change the game.', when: (f) => f.mins < 30 && !f.started },
    ],
    role: [
      { t: 'On the screen you can see what we mean: the runs, the angles, and the numbers that come with them, {seasonLine}.', when: (f) => f.good && (f.att || f.mid) },
      { t: 'On the screen you can see what we mean: the positions, the timing, and what it adds up to, {seasonLine}.', when: (f) => f.good && (f.def || f.gk) },
      'Put it in context: {seasonLine}.',
    ],
  },

  newsreporter: {
    transfer: [
      'The news here is {transferLine}. We will keep you updated through the day.',
      'This has just come in: {transferLine}.',
    ],
    transferFollowUp: [
      'There is movement on the story we have been following: {transferLine}.',
      'An update on a story we have been following: {transferLine}.',
    ],
  },

  // El Chiringuito's presenter opens; the show runs late at night, sometimes the day after the game.
  debatehost: {
    open: [
      'Good evening, and welcome. There is only one subject at this table: {surname}.',
      'Good evening. {club} {resultVs} {opp}, and the debate is open: {surname}.',
      { t: 'Welcome. We have been talking about {surname} for weeks, and there is more to talk about.', when: (f) => f.whoWeeks },
      { t: 'Good evening. One name at this table, and everybody knows which one: {surname}.', when: (f) => f.stage >= 3 },
    ],
  },
  // El Chiringuito's panel: fictional panellists described only by allegiance (the 2026-27 panel is
  // not confirmed), so no real person says these. f.rivalOpp: the opponent is the rival panellist's
  // own club. f.panelDoubted / f.panelWeeks: the rival has been on earlier shows about this player
  // (for two weeks or more). No "tonight": the show can air the day after the game.
  chiringuito: {
    homePos: [
      { t: 'This is a player for the next ten years. Write it down.', when: (f) => f.youngish && !f.loss },
      'That is a {side} player. That is what this shirt asks for.',
      { t: 'What else does {he} have to do? Tell me. What else?', when: (f) => f.panelDoubted },
      { t: 'You heard the stadium at the end. The people know what they are watching.', when: (f) => f.home && f.win },
      { t: 'Nobody in Spain has anything like this right now. Nobody.', when: (f) => f.big },
      { t: 'I want to see the people who doubted {him} come on this show and apologise.', when: (f) => f.panelDoubted && f.good && !f.loss },
      { t: 'A draw, fine. But without {surname} it is a defeat.', when: (f) => f.draw && f.involved },
      { t: 'The result hurts, but do not touch {surname}. {He} was the best thing about {club}.', when: (f) => f.loss },
      { t: '{GoalsWord}, and people still want to argue with me. Incredible.', when: (f) => f.goals >= 2 },
      { t: 'Look at the numbers: {seasonLine}. And some people still have doubts.', when: (f) => f.panelDoubted && (f.scoredBefore || f.assistedBefore) },
      { t: 'Nobody got past {him}. Nobody. That is a defender.', when: (f) => f.def && f.cs },
      { t: 'Without {him} in goal, {club} do not get that result. It is that simple.', when: (f) => f.gk && f.good && !f.loss },
      { t: 'I have watched football for a long time. Players like this do not come along every year.', when: (f) => f.good && !f.loss },
      { t: 'Do not ask me about the result. Ask me about {surname}, and I will tell you {he} {was} the only one who turned up.', when: (f) => f.loss && f.involved },
    ],
    homeNeg: [
      'Everyone has a bad day. I am not going to burn {him} for one game.',
      { t: 'The problem was not {surname}, it was the system. {He} {was} isolated all game.', when: (f) => (f.att || f.mid) && !f.win },
      { t: 'Give {him} the ball where {he} wants it and you will see a different player.', when: (f) => f.att || f.mid },
      { t: 'I will not hear it. {He} {has} given this club too much already this season.', when: (f) => f.involvedBefore },
      { t: 'Tired. {He} {has} started nearly every game lately. Rest {him} and you will see.', when: (f) => f.regular },
      { t: 'A goalkeeper can have a bad day like anyone. One bad day does not change what {he} {is}.', when: (f) => f.gk },
      { t: 'Defending is the whole team. Do not put that on {surname} alone.', when: (f) => f.def },
      { t: 'You want to talk about one bad game? Fine. Then we talk about the good ones too.', when: (f) => f.involvedBefore || f.goodRun },
    ],
    rivalPos: [
      { t: 'One game. Let us see {him} do it in {bigGame}.', when: (f) => !f.rivalOpp && !f.provenTop },
      'Good, fine. But you are already talking about {him} like a legend. Calm down.',
      { t: 'Against {opp}? Please.', when: (f) => !f.top && !f.rivalOpp && f.win },
      { t: 'Every time {he} scores, this table acts like it has never seen a goal.', when: (f) => f.scored },
      { t: 'Wait until {he} plays against a real defence.', when: (f) => !f.strong && !f.rivalOpp && (f.att || f.mid) && !f.loss },
      { t: 'A goal in a defeat. Is that what we celebrate at this table now?', when: (f) => f.scored && f.loss && !f.rivalOpp },
      { t: 'I only have one thing to say about this game, and it is the score.', when: (f) => f.rivalOpp && f.loss },
      { t: 'I am not talking about {surname}. I want to talk about the referee.', when: (f) => f.rivalOpp && f.win },
      { t: 'Nice goal. Shame about the result.', when: (f) => f.scored && !f.win },
      { t: 'A goalkeeper making saves. That is the job. Do you want a medal for it?', when: (f) => f.gk },
      'I will say it: a good game. One good game. Let us not get carried away.',
      { t: 'It hurts me to say it, but {he} was the best player on the pitch.', when: (f) => f.rivalOpp && f.big },
    ],
    rivalNeg: [
      { t: 'I have been saying it for weeks: {surname} is overrated.', when: (f) => f.panelWeeks },
      { t: 'Where is the great star now? Nowhere.', when: (f) => f.stage >= 3 },
      { t: 'All that noise, and this is what we get.', when: (f) => f.stage >= 3 },
      { t: 'Invisible. Completely invisible.', when: (f) => f.att || f.mid },
      { t: 'And that is the goalkeeper {club} want to build around?', when: (f) => f.gk },
      'A bad game is a bad game. I am only saying what everybody saw.',
      { t: 'Tell me one thing {he} did well. One. I am waiting.', when: (f) => f.outfield },
      { t: 'I told you last time and you laughed. Who is laughing now?', when: (f) => f.panelDoubted },
    ],
    neutral: [
      'Both of you are exaggerating, as usual.',
      { t: 'The truth is in the middle: a very good player who still has a lot to prove.', when: (f) => f.youngish || f.stage <= 3 },
      { t: 'What I see is a young player under a lot of pressure. Be careful.', when: (f) => f.young },
      'Calm down, both of you. One game does not make a player, and one game does not finish one.',
      'The numbers say {seasonLine}. That is the only fact at this table.',
      { t: 'Next week you will both say the opposite. I know you.', when: (f) => f.panelWeeks },
    ],
  },
};

// Lines that use a panellist's own verified career facts (benchmarks.json panellistFacts).
// Only the named person ever says these.
export const PERSONAL = {
  'micah-richards': [
    'I made my England debut at 18, and I remember how quickly the noise arrives. {He} looks completely at home in it.',
  ],
  'jamie-carragher': [
    'I played 737 games for one club. You earn the big words over years, not nights.',
  ],
  'thierry-henry': [
    'I won this competition with Barcelona in 2009, years into my career. Do not rush {him}.',
  ],
  'peter-schmeichel': [
    'I won this competition in 1999. Big nights reward the players who stay calm the longest.',
  ],
};
