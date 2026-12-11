// Line banks for simulated broadcasts. Voices are roles, not impressions: each real panellist
// is mapped (people.json sim.voice) to the part they publicly play on a desk: host, technician,
// skeptic, enthusiast, goalkeeper, reporter. Lines are original writing about the owner's
// fictional career. No catchphrases, no copied dialogue, nothing about real players beyond the
// verified benchmarks, nothing about anyone's private life.
//
// Tokens: {surname} {name} {club} {opp} {comp} {score} {age} {goalsWord} {perfLine} {statLine}
// {typesLine} {leagueLine} {seasonLine} {he} {him} {his} {He} {His} {hes} {Hes} {is} {has} {was}
// {does} {p} (the person being addressed) {sk} {en} {te} {kp} (first names of desk roles)
// {claim} (an earlier claim, as quoted), {minute}, {nation}, {demonym}.

export const BANK = {
  host: {
    openBig: [
      'Welcome back. {club} {resultPhrase} against {opp}, and there is only one place to start: {name}. {PerfLine}.',
      'We will get to the rest of tonight, but we have to begin with {surname}. {PerfLine} against {opp}.',
      '{age} years old, {perfLine}, on a Champions League night against {opp}. That is where we begin.',
      '{club} {score} {opp}, and the conversation in this studio during the second half was about one player. {surname}: {perfLine}.',
    ],
    openGood: [
      'Welcome back. {club} {resultPhrase} against {opp}, and {surname} was in the middle of it: {perfLine}.',
      '{club} get the job done against {opp}, {score}. {surname} played {his} part: {perfLine}.',
      'A good night for {club}, {score} against {opp}, and another one for {surname}: {perfLine}.',
    ],
    openPoor: [
      '{club} {resultPhrase} against {opp}, and for the first time in a while the questions are about {surname}.',
      'A quiet night for {surname} against {opp}: {statLine}. After everything that has been said about {him} this season, the desk has views.',
      '{club} {score} {opp}. {surname} did not get going tonight: {statLine}. We will get into it.',
    ],
    openNeutral: [
      '{club} {resultPhrase} against {opp}, {score}. {surname} played {minutes} minutes and we will come to {him} shortly.',
      'Plenty to talk about from {club} against {opp}. We will start with the result, {score}, and come to {surname} after.',
      'Welcome back. {club} {score} {opp} is our first stop.',
    ],
    openLossGood: [
      '{club} lost {score} to {opp}, but {surname} did {his} part: {perfLine}. Small consolation tonight.',
      'A defeat for {club}, {score} against {opp}, on a night when {surname} did more than most: {perfLine}.',
    ],
    askEnthusiast: [
      '{p}, start us off. What did you make of {him} tonight?',
      '{p}, I saw you on your feet during that second half. Go on.',
      '{p}, you have been talking about this player for weeks. Is this the night you were waiting for?',
    ],
    askSkeptic: [
      '{p}, you have been the one holding back. Still holding back?',
      '{p}, somebody has to be the voice of caution. Is it you again?',
      '{p}, what did you see that the rest of us might be missing?',
    ],
    askTechnician: [
      '{p}, take us through it. What is {he} actually doing?',
      '{p}, you watch the movement more than the finish. What did you see?',
      '{p}, from a forward\'s point of view, what stands out?',
    ],
    askTechnicianPoor: [
      '{p}, what went wrong for {him} tonight?',
      '{p}, how do you read a night like that for a young forward?',
    ],
    askKeeper: [
      '{p}, you spent a career trying to stop finishes like these. Where do they rank?',
      '{p}, from the goalkeeper\'s side of it, what did you see?',
    ],
    askAnalyst: [
      '{p}, where does {he} fit in the way {club} play?',
      '{p}, what is the tactical story here?',
    ],
    askStriker: [
      '{p}, a striker\'s view on that, please.',
      '{p}, you scored a few of those in your time. What do you make of it?',
    ],
    revisitIntro: [
      'Before we move on, a bit of housekeeping. {p}, on this desk you said {claim}.',
      'We keep the receipts on this show. {p}, a while back you said {claim}.',
      '{p}, I have to bring this up. You told us {claim}.',
    ],
    predictionsIntro: [
      'Quick predictions before kick-off. {p}?',
      'Let us get everyone on the record. {p}, how does tonight go?',
      'Before we go to the stadium: does {surname} score tonight? {p}?',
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
        'We cannot ignore the transfer talk: {transferLine}. Should {he} stay where {hes} playing every week? {sk}?',
      ],
      'record-age': [
        'Let us put the age in context, because the record books make it remarkable.',
        'Some context on the age, from the record books.',
      ],
      'big-game': [
        'This is now a pattern: {surname} turns up against the best sides. {te}, is that something you can teach?',
        'Big opponent, big performance, again. {te}, what is it about these nights and {surname}?',
      ],
      drought: [
        '{surname} has now gone {droughtN} games without a goal. {sk}, how worried should {club} be?',
        '{droughtN} games now without a goal for {surname}. {sk}, is it the player or the team around {him}?',
      ],
      'new-club': [
        'New club, new expectations. {surname} is {newClubGames} games into life at {club}. {te}, how is {he} settling?',
        '{newClubGames} games in at {club} for {surname}. {te}, how long should a move like that take to settle?',
      ],
      'national-wave': [
        'There is a whole country watching this one. {surname} is {demonym}, and at home this is big news. {en}?',
        'Not many {demonym} players get nights like this. {en}, what does it mean back home?',
      ],
    },
    close: [
      'That is where we will leave it. {surname} is back in action {nextHint}, and we will be watching.',
      'Plenty to come back to. Thanks to all of you. We will see you on the next matchday.',
      'We will pick that argument up next time, I am sure. Thanks for watching.',
    ],
    htOpen: [
      'Half-time. {club} {htPhrase}, and {surname} has already {htLine}.',
      'Into the break. {club} {htPhrase}, and once again it is {surname} who has {htLine}.',
      'That is the break. {htScore}. Let us talk about {surname}.',
    ],
    preOpen: [
      'Welcome to UCL Today. Tonight {club} face {opp}, and plenty of the build-up has been about {surname}.',
      'Good to have you with us. {club} against {opp} is our main game, and {surname} is a big part of the story.',
      'Welcome in. {club} play {opp} tonight, and we will start with {surname}.',
    ],
    // Only when no spotlight follows: the spotlight gives the numbers itself.
    preOpenForm: [
      'Welcome in. {club} play {opp} tonight. A lot to get through, starting with the form of {surname}: {formLine}.',
      'Good evening. {club} against {opp} tonight, and {surname} comes into it with {formLine}.',
    ],
    preOpenQuiet: [
      'Welcome to UCL Today. {club} take on {opp} tonight; we will look at both teams after this.',
      'Good evening. {club} against {opp} is one of tonight\'s games, and we will get to it shortly.',
      'Welcome in. Plenty of games tonight, {club} against {opp} among them.',
    ],
    spotlightIntro: [
      'Let us take a closer look at {surname}. {SeasonLine}.',
      'The numbers first, then the debate. {surname}: {seasonLine}.',
      'Our player spotlight tonight: {name}, {age}, {nationLine}. {SeasonLine}.',
    ],
    youngTalentIntro: [
      'Every season someone young forces their way into the conversation. This season, one of those names is {surname}.',
      'A name that keeps coming up on this show: {surname}, {age} years old. Let us look at why.',
      '{surname} was barely mentioned at the start of the season. That has changed quickly.',
    ],
  },

  technician: {
    att: {
      header: [
        'Look at the timing. {surname} does not arrive early; {he} waits for the cross to be committed and then attacks the space in front of the defender. Young strikers usually go too soon and end up standing still.',
        'It is not the header that impresses me, it is the run before it. A step towards the back post to take the defender with {him}, then across. That is a striker\'s movement.',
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
        'Strikers follow in. Always. It is the most boring advice in football and it got {club} a goal tonight.',
      ],
      bicycle: [
        'You cannot coach that. What you can coach is the bravery to try it, and {he} had it.',
      ],
      other: [
        'Different goals, same thing underneath: {he} {is} always ready. The ball arrives and {he} {has} already decided.',
      ],
      assist: [
        'The assist is the part I would show young players. {He} {has} seen the pass before receiving the ball. One touch to set, one to play.',
        'Everybody will talk about the goal. I want to talk about the pass. That is a striker thinking like a playmaker.',
      ],
      noGoalGood: [
        'No goal, but watch {him} without the ball. {He} pulled the centre-back out again and again, and the space {he} left is where {club} did damage.',
        'Sometimes the best thing a forward does is not on the stats sheet. Tonight was one of those nights.',
      ],
      poor: [
        'It was a difficult night and I am not going to pretend otherwise. The decisions in the final third were not there: shooting when the pass was on, passing when the shot was on.',
        'When it is not going for you, do the simple things. {surname} kept looking for the difficult one.',
        'The body language worried me more than the numbers. At this level you cannot let the last mistake decide the next action.',
      ],
      hatTrick: [
        'Three goals, three different ways: {typesLine}. That is what I look at. It tells you {he} can hurt you in many ways.',
        'A hat-trick is not luck. One goal can be luck. Three means you kept getting into the right places.',
      ],
    },
    mid: {
      good: [
        'Watch where {he} receives the ball: half-turned, already facing forward. That buys {club} a second every time, and a second is everything at this level.',
        'The numbers will say {statLine}. What I saw was a player who decides the tempo. When {he} wanted it quick, it was quick.',
      ],
      poor: [
        'Too many touches tonight. In midfield, against a side like {opp}, the extra touch is the one that gets you caught.',
        'It happens. But a midfielder has to keep showing for the ball, and on a bad night that matters even more.',
      ],
    },
    def: {
      good: [
        'I spent my career trying to get past defenders like this. The positioning is the thing: {he} is never square, always half a step ahead of the runner.',
        'What I like is what {he} does with the ball. Defenders who can pass a line change how you attack them.',
      ],
      poor: [
        'Defending is concentration, ninety minutes of it. Tonight there were moments where the concentration went.',
      ],
    },
    gk: {
      good: [
        'As a forward I hated keepers who stayed big and waited. That is what {he} did all night.',
      ],
      poor: [
        'Keepers are judged on one moment. Tonight one moment went wrong. It happens to everybody; what matters is the next game.',
      ],
    },
    comparisonCaution: [
      'I do not like comparisons. Let {him} be {surname}. The day you compare {aAge} to a legend, you put weight on {his} shoulders that {he} did not ask for.',
      'Everybody will reach for a name from the past. Do not. Let {him} build {his} own name.',
    ],
    standard: [
      'The talent is obvious. The next level is doing this in February, away from home, when nobody is talking about you.',
      'I want to see what {he} {does} next week. One night is a moment. A season is a career.',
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
      'Watch where {surname} starts {his} runs tonight. If {he} drifts wide and gets a full-back one against one, {opp} will have to change something.',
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
      'As a forward, the defenders I hated were the ones who never let you turn. That is the test for {surname} tonight.',
      'For {surname} it starts with the starting position. Get that right against {opp} and you rarely have to sprint.',
      'Watch {surname} when the ball goes wide. A defender who stays half-turned sees the ball and the runner at the same time.',
    ],
    previewGk: [
      'As a forward, I always tested a young goalkeeper early: a shot from distance, a cross under pressure. Expect {opp} to do the same to {surname}.',
      'With a goalkeeper I watch the first cross. Come and claim it cleanly, and the whole back line relaxes.',
      '{surname} could have long spells with nothing to do tonight. The hard part for a goalkeeper is staying switched on for the one moment that matters.',
    ],
    // Revisits depend on what was claimed: praise that came true or not, doubt that came true or not.
    praiseRight: [
      'I said it and I will say it again: the details were there. Tonight was proof.',
      'I am happy to be right, but I am happier for {him}.',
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
      'I think {opp} will keep {him} quiet tonight. That is no criticism, it is respect for {opp}.',
      'A quiet one for {surname}, I think. {opp} defend well as a unit.',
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
    doubt: [
      'I am not getting carried away. One night. I want to see {him} do it against a side that defends properly.',
      'Great finish, great night. But I want to see the work without the ball too, because at this level that is what gets found out.',
      'I would want to see that against a back four that is organised. {opp} made it easy at times.',
      'The league form tells you more than one Champions League night. {leagueLine}.',
    ],
    doubtAgainstTop: [
      'I will judge {him} when {he} {has} done it against a top side. That is the test, and {he} has not passed it yet.',
    ],
    grudging: [
      'I have been hard on {him}, so I will say it: against {opp}, on this stage, that is a serious performance.',
      'You cannot argue with that. I wanted to see it against a top side, and {he} {has} done it.',
      'Fair play. When I am wrong I am wrong. That was top level.',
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
      'This is what worries me: when it goes wrong, {he} drifts out of the game. At this level you have to affect it even when you are not at your best.',
      '{StatLine}. That is not good enough at this level, whatever {his} age.',
      'Nobody is saying {hes} a bad player. I am saying this level does not wait for anybody.',
    ],
    overhypedYes: [
      'The hype has run ahead of the player. That is not {his} fault, it is ours, but somebody has to say it.',
      'There is a lot of noise around {him} for {seasonGoalsText} in {seasonAppsText}.',
    ],
    eliteYoungWait: [
      'Elite is doing it for five years. Ask me again in May.',
      'Elite young player? Good young player. Elite is a word we hand out far too easily on this show.',
    ],
    defLens: {
      good: [
        'As a defender, what I liked was the body position: never square, always showing the attacker the way {he} wanted.',
        'That is proper defending. Not the last-ditch stuff that gets on the highlights, the positioning that means you do not need it.',
      ],
      poor: [
        'As a defender, I look at the goal and I look at {him}. Too far from the runner. That is a basic.',
        'You cannot switch off for a second at this level, and tonight was not {his} night.',
      ],
    },
    preview: [
      'Tonight is a proper test for {surname}. {opp} will not give {him} the room {he} {has} been getting.',
      'Everyone wants to talk about {surname}. I want to see how {he} copes when the game is not going {his} way.',
      'I want to see {surname} do the ugly stuff tonight: pressing, tracking back, winning the second ball.',
      'Good players have good nights. Very good players do it against sides like {opp}. Let us see.',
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
    praisePlain: [
      'Good performance. No arguments from me tonight.',
      'I have nothing to moan about there, which annoys me.',
    ],
    praiseRight: [
      'I can be generous too, you know.',
      'See? I do say nice things sometimes.',
    ],
    praiseWrong: [
      'There you go. I gave {him} the benefit of the doubt and look what happened.',
    ],
    doubtRight: [
      'Told you.',
      'I said it, and I take no pleasure in it. Well, a bit.',
    ],
    doubtWrong: [
      'Good performance. No arguments from me tonight.',
      'Yeah, I said that. I was wrong, and I am glad to say so.',
    ],
    predictYes: [
      'I will go with {surname} to score. Do not get used to it.',
      'Fine. {surname} scores. There, I said it.',
      'I think {he} scores, and I think you will all remind me of it.',
    ],
    predictNo: [
      '{opp} keep {him} quiet.',
      'Not tonight. {opp} will have done their homework on {him}.',
      'No goal. This is a step up from what {he} {has} been facing.',
      '{opp} have been here before. I cannot see {him} scoring.',
    ],
    predictInvolvedYes: [
      'Fine, I will say {surname} gets an assist. There, I said something nice.',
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
      'At {ageYears}, doing that on this stage? Come on. That is special.',
      'I have been saying it for weeks. Now everybody can see it.',
      'What I like most is the freedom. When young players play without fear, you get nights like this.',
    ],
    defend: [
      'Hold on. {Hes} {ageYears}. One bad game and we are writing {him} off? Not on my watch.',
      'Everybody has an opinion when it goes wrong. I want to see how {he} responds at the weekend.',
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
      'Overhyped? {Hes} {ageYears}, with {seasonGoalsText} this season. What exactly are we expecting?',
      'No chance. Bad nights are part of it. The ceiling has not changed because of ninety minutes.',
    ],
    breakout: [
      'A year ago most people had not heard of {him}. Now look at {him}. That is what this competition does.',
    ],
    preview: [
      'I think {surname} scores tonight. I just do.',
      'I cannot wait to watch {him} against {opp}. This is the kind of night that suits {him}.',
      'Give {him} the ball and get out of the way. That is my tactical analysis.',
      'I have been looking forward to this one all week, mainly because of {surname}.',
      'Big crowd, big opponent, young player with no fear. I like it.',
    ],
    previewMid: [
      'Give {him} the ball and let {him} run the game. That is my tactical analysis.',
      'I love watching {surname} in there. Never hides, always wants the ball.',
    ],
    previewDef: [
      'As a defender myself, I love watching {surname}. Reads the game, never panics.',
      'Big crowd, big opponent, young defender with no fear. I like it.',
    ],
    previewGk: [
      'A young goalkeeper on a night like this? I would be nervous. {surname} will not be.',
      'I have a good feeling about {surname} tonight. Big saves on big nights.',
    ],
    praiseRight: [
      'What did I tell you? I said it.',
      'I am taking a lap of honour for that one.',
    ],
    praiseWrong: [
      'Fine, I got that one wrong. I will still back {him} next time.',
      'Not my finest prediction. I am still on the bandwagon, though.',
    ],
    doubtRight: [
      'I hate being right about that one.',
    ],
    doubtWrong: [
      'Best thing about being wrong: {he} proved me wrong. Love it.',
    ],
    predictYes: [
      '{surname} scores tonight.',
      '{surname} to score. I am not even thinking about it.',
      '{He} scores. Maybe two.',
      'Goal for {surname}. Write it down.',
    ],
    predictNo: [
      'I will be careful tonight: {opp} keep {him} quiet. It hurts me to say it.',
      'My heart says {he} scores, my head says {opp} are too good. I am going with my head, just this once.',
    ],
    predictInvolvedYes: [
      '{surname} gets an assist. Maybe a goal as well. I am feeling generous.',
      'Goal or assist for {surname}. Easy.',
    ],
    predictInvolvedNo: [
      'I will be careful tonight: {opp} keep {him} quiet. It hurts me to say it.',
    ],
    predictCleanYes: [
      'Clean sheet. I have a feeling about this one.',
      'Nobody is getting past {surname} tonight. Clean sheet, write it down.',
    ],
    predictCleanNo: [
      'My heart says clean sheet, my head says {opp} score at least once. Head wins, just this once.',
    ],
  },

  keeper: {
    // From the goalkeeper's side, by the type of the first goal the player scored.
    finish: {
      early: [
        'From a goalkeeper\'s point of view, the one that hurts is the early strike: hit before the keeper could set the feet. Nothing you can do.',
      ],
      wait: [
        'As a keeper, the striker you fear is not the one who hits it hardest. It is the one who waits. {surname} waited.',
      ],
      header: [
        'Headers like that are a keeper\'s nightmare: the ball changes direction late and there is no time to adjust.',
      ],
      'free-kick': [
        'As a keeper you set your wall and you trust it. When the ball goes over and dips like that, there is nothing left to do.',
      ],
      penalty: [
        'Penalties are a guessing game for the keeper until the taker gives something away. {surname} gave nothing away.',
      ],
      other: [
        'The placement is what beats the keeper. Low, inside the post. Very hard to save.',
      ],
    },
    mentality: [
      'What I look at on these nights is the mentality. Big games are won by people who want the ball when it matters. {surname} wanted it.',
      'I have played in nights like this. You cannot fake it. Either you want the responsibility or you hide. {He} wanted it.',
    ],
    gkGood: [
      'The saves {he} made were the ones that mattered. Set early, strong hands, no fuss.',
      'Goalkeepers get remembered for mistakes. Tonight there were none, and the saves that mattered were made.',
    ],
    gkPoor: [
      'Every goalkeeper has had a night like that. The test is the next training session, not the next game.',
    ],
    preview: [
      'Nights like this are about the mentality. I want to see who wants the ball when it gets difficult.',
      'From the goal you can tell who is nervous in the first five minutes. I will be watching for that.',
      'Experience matters on these nights. The young ones have to learn it on the pitch.',
    ],
    previewGk: [
      'As a goalkeeper I watch the young ones in the warm-up. The first catch, the first kick, the body language. It tells you how {he} {is} feeling.',
      'On nights like this a goalkeeper has to be loud. Organise, talk, take charge. I want to hear {surname} from up here.',
    ],
  },

  whiparound: {
    scene: [
      'I am down by the pitch, and the {side} supporters are still here, still singing.',
      'The atmosphere has not dropped since the final whistle. There is one name being sung, and you can guess whose it is.',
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
    ],
    assistCallNoMin: [
      'Goal in {matchName} for {club}, and it is {surname} who sets it up.',
    ],
    interviewLead: [
      'I grabbed {surname} on the way off the pitch.',
      'We managed a couple of questions with {surname} after the game.',
    ],
  },

  striker: {
    good: [
      'I love that. Proper centre-forward play: in the right place, and the finish is decided before the ball arrives.',
      'Movement first, finish second. The movement is what gets you the chance; most people only see the finish.',
      'That is the bit you cannot coach: wanting it more than the defender. {He} wanted it.',
    ],
    poor: [
      'Strikers have nights like that. What you do not want is to stop getting into the positions. {He} kept getting there, which is the good news.',
      'Too many touches in the box. In there you have to be ruthless: one touch and shoot.',
    ],
  },

  analyst: {
    good: [
      'Tactically, {club} are getting {him} the ball in the areas {he} likes, and {he} is doing the rest.',
      'Look at the shape when {club} win it back: {surname} is the first option every time. The whole team plays through {him} now.',
      'What strikes me is how {club} have built around {him}. That is a big statement about how they rate {him}.',
    ],
    poor: [
      'The issue was the supply as much as the player. {Club} could not get {him} the ball where {he} wanted it.',
      'It is a team problem first. But at this level the best players solve team problems on their own now and again.',
    ],
    role: [
      'On the screen you can see what we mean: the runs, the angles, and the numbers that come with them, {seasonLine}.',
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
    general: [
      'Plenty of reaction here to {surname} after the weekend.',
    ],
  },

  debatehost: {
    open: [
      'Good evening. Tonight there is only one subject: {surname}.',
      'Good evening. {club} {resultPhrase} and the debate is open: {surname}.',
    ],
    question: [
      'Let us get to it. {question}',
    ],
  },

  radiohost: {
    open: [
      'Good evening. We have a guest tonight who has had quite a week: {name}. Thank you for joining us.',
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
