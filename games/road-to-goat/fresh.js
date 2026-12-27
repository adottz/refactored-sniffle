// Road to GOAT: preseason decisions, the first day back and birthdays, told the way the rest of the story is told. Same ids as before, so these win.
const GO2 = `It takes an hour. One bag, one car. {Kit} gives you a clean towel and doesn't say anything, and you know that he does that for the ones he liked.

You look out of the back window at {gone} till there's a bend in the road.

{club} have sent a man with a sign. It's got your name on it, spelled like a cough medicine. You keep the sign.`;
const LO3 = (m, w, f) => [0, 1, 2].map(i => [offL(i), { mor: m }, 1, GO2, { do: takeL(i), why: w, ...(f ? { fact: f } : {}) }]);
const TRCON = () => { S.con = mkContract(S.club, 3, ovr() - need(R(S.club)) > -3 ? 'Rotation' : 'Prospect'); official(); };
SCN('p_show', { n: 'The presentation', who: '', bg: 'crowd', w: 'Monday evening, the stadium' }, `They'd opened one stand. Then they had to open another one. Now they're opening the third, and all you've done so far is get off a plane.

There's a man in a headset counting on his fingers. You can hear them through the curtain. They aren't singing. It's just *breathing*. It's a really, really big animal, and it's waiting for you.

[{dir}] "Say hello, kick three balls, wave," says {dir}. He's sweating through a very good suit. "Don't do a trick. The last one who did a trick sells kitchens."

The curtain goes. The microphone's already on.`, [
  [() => talksLike() ? '"I didn\'t come here for the weather."' : 'Say your one sentence in {lang}. You\'ve practised it all week', { fans: 7, fame: 2 }, 0, () => talksLike() ? `Half a second. Then it comes down off the top tier like something falling off a lorry.

You don't get to say anything else. You kick the first ball into row forty. A man catches it with his face. He holds it up, bleeding, the happiest person in the city.` : `The first half's perfect. In the second half you tell thirty-one thousand people that you're very happy to be a *potato*.

There's one second of nothing. Then it's the biggest laugh you've ever heard, and it's warm, and by the time you've kicked the first ball they've got a song about it.

They sing it for eleven years.`, { tw: ['31,000 of us singing about a potato on a monday. I love this club'], why: () => talksLike() ? 'A man caught it with his face' : 'You told them you were a potato' }],
  ['"I\'m here to win, and I\'m here to get paid."', { aura: 6, fans: -2 }, 0, `You can hear the headset man say "*oh, fuck*".

Two stands boo. The third one, the one with the flags, starts to laugh, and then it starts to clap. "At least he *said* it," says somebody, right at the front, quite loudly.

It's on the back page. It's on a T-shirt by Wednesday.`, { do: () => { aud('ultra', 7, '"I\'m here to get paid"'); aud('casual', -6, '"I\'m here to get paid"'); aud('press', 5); aud('brand', -3); }, why: '"At least he said it"', fact: 'On the day you were presented you told the whole stadium that you were there to win and to get paid', news: ['HERE TO GET PAID', 'The new signing took the microphone and said it out loud. Two stands booed. One of them clapped.'], rx: /money|paid|win/i }],
  ['Do the trick', { aura: 3 }, 0, { mini: ['slalom', { title: 'The trick', how: 'Everybody\'s filming. Get to the end of it.' }], w: `Over your head, off the heel, onto the neck, down, and *volleyed* into the top tier. It can't have taken three seconds.

The noise is stupid. {dir}'s got both hands on his head. You can read his lips. He's saying the name of a man who sells kitchens.`, l: `You get it over your head. You don't get it back. It goes off your own shoulder, off a cameraman, and into the flowers.

So you bow. What the hell else can you do? They *stand up* for that, all three stands. It's been seen eleven million times by breakfast.`, wx: { rm: 'The trick', why: 'Three seconds, one whole stadium' }, lx: { why: 'Eleven million views, wrong reason' } }]
]);
SCN('p_loan', { n: 'The office', auto: 1, who: 'agent', bg: 'press', w: 'Wednesday 12 August, 4 p.m.' }, `He asks you to close the door. That's it. That's the bad news. The rest of it's only details.

[{coach}] "Sit," says {coach}. He's got a bowl of nuts, and he pushes it over to your side. Nobody in history's ever been given good news with a bowl of nuts.

[{coach}] "There's three in front of you. You'd sit next to me till spring, and you'd learn what my coat smells like." He turns a piece of paper round. There's three clubs on it. "Go and play. Come back and make me look stupid. Or stay, and I'm promising you nothing."`, [
  ['"Who are the three?"', { mgr: 1 }, 1, [`He's written something next to every one of them, very small. How the coach talks. What the pitch is like in January. One of them only says *good soup*.

[{coach}] "I rang all three myself," he says. "Take till five."

It's ten to five.`, [...LO3(2, 'You went where you\'d play'),
    ['"None of them. I\'m taking somebody\'s place."', { aura: 4, mgr: 2, mor: 2 }, 1, `He eats a nut. He chews it for a very long time.

[{coach}] "I hoped you'd say that," he says. "I'm still not playing you on Saturday."

You've got your hand on the door when he says the other thing.

[{coach}] "Ask {riv} how long he sat here."`, { do: () => { S.off = []; }, fact: 'You turned down a loan and told {coach} that you\'d take somebody\'s place', why: 'You stayed to fight for it' }]
  ]], { do: () => loansNow(3) }],
  ['"I\'m staying. I don\'t need to see the paper."', { aura: 4, mgr: 3 }, 0, `He turns it back round. He looks at it one last time himself, and then he tears it in half, quite slowly, and drops it in with the nutshells.

[{coach}] "Eight o'clock tomorrow," he says. "Nine's for the ones who play."`, { do: () => { S.off = []; }, fact: 'You refused a loan without looking at the clubs', why: 'Nine\'s for the ones who play' }]
]);
SCN('p_yes', { n: 'Yes or no', who: 'agent', bg: 'press', w: 'Wednesday 12 August, 4 p.m.' }, `There were four of you on this bench in July. Now there's you, and there's a lot of bench.

{Room} went home last week. He left at night, so that nobody'd have to say anything. You've read the fire instructions so many times that you could burn this place down *professionally*.

The door opens. It isn't {dir}. It's {coach}, with a mug. He sits down next to you and looks at the wall as well.

[{coach}] "Four weeks ago I told them it'd be four times no," he says. He drinks some of it. "He's in there with a contract. I'd go in, before he starts thinking."`, [
  ['Go in and sign it', { mor: 9, mgr: 4 }, 3, `Your hand's shaking so much that the first one looks like somebody else's name. {dir} slides over a second copy. He's got a pile of them. It happens every time.

{wage} a week. You'd have done it for the training top.

When you come out, the bench is empty, and there's a shirt on it. {num}. There's a name on the back now. You sit down next to it for a bit.`, { do: TRCON, fact: 'You came on trial and got a contract after five weeks', news: [() => `${last()} earns it`, () => tf('Four came on trial in July. One stayed. {last} has signed for {club} after five weeks without a number on the training top.')], why: 'Four on the bench, and one yes' }],
  ['"One minute." Ring home first', { mor: 11 }, 5, `[Mom] "Tell me quickly," says Mom. "Like a plaster."

You tell her. There's nothing. Then there's a noise like a chair going over, and then a neighbour, and then *another* neighbour.

{coach}'s still on the bench. He can hear all of it. He lifts his mug to the phone.

You sign it with her still on the line. {wage} a week. She wants to know if there's a proper heater in your room. {dir} writes it into the contract. It's clause nine.`, { do: TRCON, fact: 'Your first contract has a clause in it about a proper heater, because of your mother', why: 'It\'s clause nine' }]
]);
SCN('p_no', { n: 'Yes or no', who: 'agent', bg: 'press', w: 'Wednesday 12 August, 4 p.m.' }, `There were four of you on this bench in July. Now there's you, and there's a lot of bench.

It's {dir} who comes out. He shuts the door behind him, and he stands up very straight, and you *know*. You know before he's got his mouth open.

[{dir}] "It was close," he says. "Three against two."

You ask which one {coach} was.

[{dir}] "One of the two. He said to give you this." It's a page off the tactics pad. There's little circles on it, and arrows, and three clubs with three phone numbers. At the bottom, in capitals, it says THEY'RE WRONG. SHOW THEM.`, [
  ['Read the three names', { mor: -4, aura: 2 }, 2, [`None of them's got a museum. One of them's got a tree growing through the stand.

*All three want you by the weekend*, he's written. *All three have seen you play.*`, LO3(5, 'Three against two', 'You failed the trial at {gone} by three votes to two')], { do: () => loansNow(3) }],
  ['"Give me one more week."', { aura: 4 }, 2, lk2(`He opens his mouth to say no. Behind the door something goes over. It sounds like a mug.

[{coach}] "One more week!" somebody shouts from inside. "Make it a YEAR!"

{dir} looks at the door.

[{dir}] "It's three all now," he says, "because apparently he votes twice."

{wage} a week, for a year. It's the smallest contract in the building. You hold it with both hands.`, [`[{dir}] "If I could, I would," he says. He means it. That's the shit part.

He holds out the page. The corridor's really long, and every door in it's shut. You're all the way down the end of it before you start to read.`, LO3(5, 'Three against two')]), { do: luck(.38, () => { S.con = mkContract(S.club, 1, 'Prospect', Math.max(.5, wage(ovr(), lgOf(S.club)) * .5)); fact('The coach voted twice to keep you'); official(); }, () => loansNow(3)) }]
]);

// ---------- the first day back ----------
const BK2 = [
  ['Go off at the front. Don\'t look round', { fit: 5, mgr: 4, team: -1 }, 0, `At four kilometres it's you and one of the under-eighteens. He's got blood coming through his boot. He won't stop. You won't stop.

You get him by a chest. You're both on your hands and knees in the car park, and he's being sick, and he's *smiling*.

"I had your poster," he says to the tarmac.`, { why: '"I had your poster," he said to the tarmac', rx: /front|race|hard|run/i }],
  ['Stay at the back with the one who\'s dying', { team: 6, mor: 3 }, 2, `It's {pal2}. He's a terrible colour. You run next to him and you tell him the worst joke you know, one line every hundred metres, so that he's got to get to the next tree to hear the end.

It takes thirty-four minutes. It isn't even a good end. He laughs so much that he gets a stitch, and they've got to send the cart.`, { why: 'They had to send the cart', rx: /back|help|slow|stay/i }],
  ['Tell them that you\'ve got a hamstring', { fit: -4, mgr: -4, mor: 3 }, 0, `The physio puts his thumb in it. "That one?" he says. "Or the other one? You were limping on the other one."

You do the run at six, on your own, in the dark, with a man on a bicycle behind you eating crisps.`, { why: 'You were limping on the other one', rx: /hamstring|injur|excuse|lie/i }]
];
SCN('h_back0', { n: 'The scales', who: 'pal', bg: 'train', w: 'First day back' }, `They've got the scales out in the corridor. In the *corridor*. There's a queue of grown men in their pants, holding their breath, and somebody's written last year's number next to every name.

[{pal}] "I've not eaten since Thursday," says {pal}.

{Coach} goes along the line. He doesn't say one word. He just looks at people's stomachs, and then he looks out of the window, at the hill.`, BK2);
SCN('h_back1', { n: 'Somebody else\'s peg', who: 'pal', bg: 'dressing', w: 'First day back' }, `There's pegs without a name on them. There's a pair of flip-flops still under one. Nobody's told {kit} where to send them.

There's three new ones by the door who don't know where to sit. Everybody can see it, and nobody says anything, because nobody said anything to *you*.

[{pal}] "Not there," says {pal} to the biggest one. "He bites." Outside there's a whistle, twice. That's the hill.`, BK2);
SCN('h_back2', { n: 'The hill', who: 'pal', bg: 'train', w: 'First day back' }, `It's thirty-four degrees. There's a table at the top of it with water on it. Between you and the table there's eight kilometres, and there's {coach}, on a golf cart, with an umbrella.

[{kit}] "Two years ago a Brazilian got a taxi," says {kit}. He says it like you'd say it about a war hero.

[{pal}] "I've written to my family," says {pal}.`, BK2);

// ---------- birthdays ----------
SCN('b_18', { n: 'Eighteen', lab: 'Your birthday', who: () => bfC().id, bg: 'party', w: () => bdWords(S.p.bd) + ', all day' }, () => `One minute past midnight, and your phone falls off the table on its own.

{Coach} shakes your hand at breakfast and gives you a form. From today you sign your own. There's a candle in a bread roll. {Pal2}'s given you a razor. "For when it happens," he says.

[Mom] "Nineteen *hours*," says Mom on the phone. "I'd like that mentioned in the interviews."

And in the evening {bf}'s at the door. {Bfs}'s been on {way} and two trains with a cake on {bfp} knees, and about half of the cake's made it.

[{bf}] "So you're legal," {bfs} says. "What are we doing?"`, [
  ['"Dinner. Everybody. One long table"', { cash: -700, mor: 8, team: 4 }, 8, `Twenty-three people at a table for twelve. Somebody's brought somebody's mother. The owner stopped writing things down at about ten.

At some point it goes quiet, because everybody's got their mouth full. You look down the table and you count them. You don't know why. You just want to have *counted* them.`, { fact: 'Your eighteenth birthday: twenty-three people at a table for twelve', post: ['dinner', '18.'], why: 'Twenty-three people at a table for twelve', rx: /dinner|table|everybody|eat/i }],
  ['"Out. Till they throw us out"', { cash: -900, mor: 6, fit: -9, mgr: -2 }, 6, `The man on the door looks at your card. He looks at the date. He calls another man over, so that he can look at it too.

{bf} dances like somebody putting out a fire. You've had two of something blue. There's a girl who tells you that you look like a footballer, and you say you get that a lot.

You're home at four. Training's at ten. You're sick behind the ball shed at ten past. {Coach} walks by. He hands you a towel. "Happy birthday," he says. "*Run*."`, { fact: 'You went out on your eighteenth birthday and were sick behind the ball shed at training', why: '"Happy birthday. Run"', rx: /out|club|party|drink/i }],
  ['"I want to sign something. On my own"', { aura: 4, mor: 5 }, 4, `There's only the form in the envelope. It's consent for the dentist.

You do it at the kitchen table, like it's a hundred million. {bf} films it from three sides. {Bfs} makes you shake hands with the lamp.

You eat what's left of the cake with your hands, on the floor. You've never read anything so carefully in your life. You're allowed to *refuse* the dentist. Nobody'd ever told you.`, { fact: 'The first thing you signed on your own was a form for the dentist', why: 'You were allowed to refuse the dentist', rx: /sign|own|contract/i }]
]);
const BANY = ['The lights go out while you\'ve got one leg in your shorts. Then there\'s forty voices, in four languages, and not one of them\'s got the tune.\n\nThe cake\'s got your face on it. It\'s a *crime*. {Pal2}\'s already had an ear.', 'You\'d hoped that they\'d forgotten. They hadn\'t. They\'ve put you in the ice bath, in your clothes, with a party hat on, and somebody\'s holding your phone up so that your mother can see.\n\n[Mom] "Hold him *under*," says Mom.', 'There\'s nothing. Nobody says a word all morning. You\'re too proud to say it. You drive home with a face like a slammed door.\n\nYour front door\'s open. There\'s forty pairs of shoes in the hall.'];
SCN('b_any', { n: 'Another year', lab: 'Your birthday', who: () => bfC().id, bg: () => ['dressing', 'physio', 'party'][age() % 3], w: () => bdWords(S.p.bd) }, () => `${BANY[age() % 3]}

[{pal}] "${age()}," says {pal}. "${age() < 21 ? 'I\'ve got socks that are older than you.' : age() < 28 ? 'It\'s all downhill at thirty. Enjoy your knees.' : age() < 33 ? 'You\'ll want to start warming up before the warm-up.' : 'We had a candle for every year. The alarm went off.'}"

There's a voice message from {bf}. It's four minutes long.`, [
  ['Listen to all of it, on your own, in the car', { mor: 6 }, 6, `It starts off as singing. Then it's the story that you both swore you'd never tell anybody. Then there's a bus. Then right at the end {bfs} says something serious, really fast, so that it'll be over.

You play that bit again. You don't write back. You send one heart. {Bfs} sends you a picture of a toilet.`, { why: 'Right at the end, really fast', rx: /listen|message|play/i }],
  ['Make a speech', { team: 4, aura: 3 }, 0, `"You're all wankers," you say, "and I'd die for about six of you."

It takes them a week and a half to work out who the six are. There's a *list*. Somebody's crying about it by Thursday.`, { why: 'There\'s a list of the six', fact: 'On your birthday you told the dressing room that you\'d die for about six of them. They\'re still arguing about who', rx: /speech|say|thank/i }],
  ['Say thanks, and go out and train', { mgr: 4, fit: 2 }, 0, `[{pal2}] "It's your *birthday*," he shouts after you, with his mouth full.

You put eleven balls down in a row. The last one goes in off the post. You leave it lying in the net, for yourself.`, { why: 'You left it in the net for yourself', rx: /train|work|gym|ball/i }]
]);
