// Road to GOAT: the first summer, told straight. These scenes replace the older ones with the same id (SCN keeps the last one written).
// {f1} {f2} {f3} are your own friends. {lend} is the man with the notebook: he comes back later, see runs.js.
Object.assign(NPS, { lend: ['Lends money. Keeps it all in one notebook', 'm', ['da2', 'co4', 'co2']], tab: ['Sells stories', 'f', ['f10', 'f4', 'f7']], law: ['Lawyer', 'f', ['f11', 'f9', 'f2']], cop: ['Detective', 'f', ['f13', 'f7', 'f12']], cam: ['Photographer', 'm', ['da1', 'co3', 'g9']] });
Object.assign(TK, { lend: () => np1('lend'), tab: () => npc('tab').n, tab1: () => np1('tab'), law: () => npc('law').n, law1: () => np1('law'), cop: () => npc('cop').n, cop1: () => np1('cop'), cam: () => np1('cam'), place: () => homeW(), yr: () => Math.max(6, age() - 9) });
const cw2 = (a, b = '') => crewN() > 1 ? val(a) : val(b), cw3 = (a, b = '') => crewN() > 2 ? val(a) : val(b), selfA = () => prof().agk === 'self', famA = () => prof().agk === 'fam';

// ---------- the shoebox ----------
const OPEN2 = () => `${gkp() ? `He shoots from three steps away. You don't see it. You put a hand where it has to be, and it hurts all the way up to your shoulder. The ball drops, {f1} smacks it the length of the street, and it's in.` : `You take it off somebody's toe, go left, go left again, and hit it before anybody's ready. It goes in under the shop shutter with a bang like a car door.`}

Half the fence goes crazy. The other half goes quiet. Then a big guy in work boots kicks the shoebox across the pavement and comes round the fence, straight at you.

"That was OUT! That little shit was OUT!"

You don't move. You'd like to say you were brave. You just can't feel your legs.

Somebody steps in front of you. It's {old}, from the corner building. He's twelve. He weighs about as much as a chair.

[{old}] "He's a kid, man," he says. "Go home."

Work boots looks at him. Then he looks past him, at {lend}, who hasn't moved, who's only taken the pencil from behind his ear. And he goes home.

{lend} counts the money. All of it, slowly. Then he pushes a twenty through the fence, folded long, so it comes out on your side like a ticket.

[{lend}] "That's yours. You earned it," he says. "I'll remember it."

He opens the notebook and writes something down. You figure it's the score.

[Mom] "${first()}! I'm counting to three!"

That was ${age() - Math.max(6, age() - 9)} years ago. You forgot about the notebook.

He didn't.`;
const O2X = () => ({ do: () => { npc('lend'); npc('old'); S.dbt = { t: 'fence' }; }, fact: () => tf(`When you were {yr}, {lend} from {st} bet on your street game, gave you twenty and wrote your name in his notebook`) });
SCN('p_open', { n: () => first(), lab: () => `${homeName()}, ${age() - Math.max(6, age() - 9)} years before`, who: '', bg: 'street', w: 'A long time ago, a Friday night in July' }, () => { const h = S.p.h; return `{Snd}.

Behind the fence there's nine grown men and a shoebox full of money. It's Friday, they got paid, and they're betting on a kids' game.

You're {yr}. Your shoes belonged to somebody else last year. ${h > 187 ? `You're all knees and elbows.` : h < 172 ? `You're the smallest one out here by a head.` : `Nobody looks at you twice until you've got the ball.`} ${gkp() ? `They stuck you in goal because you got here last. Nobody's scored on you since seven o'clock.` : byT({ shy: `You haven't said a word since four o'clock. You've got six goals.`, cocky: `You told everybody the score before the game. You were off by one.`, funny: `You've been doing the commentary all night, both voices.`, fire: `You've been sent home twice this week, and it's only Friday.`, calm: `Everybody's screaming. You're not.`, work: `The other kids went up an hour ago. You stayed.`, rebel: `You were supposed to be upstairs at eight.`, lead: `You picked the teams. You always pick the slow kid first, so he knows.` }, `You were supposed to be upstairs at eight.`)}

Next goal wins. There's four hundred on it, and that's somebody's rent.

[{f1}] "Don't look at them," {f1} says. "You look at them, you mess up."${cw2(`

[{f2}] "My uncle bet on the other guys," {f2} says. "So if you lose I get sneakers. I'm just being honest."`)}

A window goes up on the third floor.

[Mom] "${first()}! Upstairs! I'm not playing with you!"

She can see the game. She can't see the shoebox, and nobody's going to tell her.

One of the men isn't shouting. Clean white shirt, pencil behind his ear, a school notebook rolled up in his back pocket. That's {lend}. Everybody on {st} owes him something, and nobody's ever heard him raise his voice.

He comes right up to the fence and squats down, so he's as tall as you are.

[{lend}] "Hey, little man," he says. "I put a hundred on you. What are you going to do when you get it?"`; }, [
  [() => gkp() ? '"Nobody scores on me"' : '"Score. What else?"', { aura: 4 }, 0, () => `He doesn't laugh. Grown-ups always laugh. He just nods, like you told him the price of something.\n\n` + OPEN2(), { fact: () => O2X().fact(), do: () => O2X().do(), why: 'You told him, and then you did it' }],
  ['"What do I get if we win?"', { aura: 2, mor: 2 }, 0, () => `Now he smiles. He's got one gold tooth, way in the back.\n\n[{lend}] "Listen to this kid," he says over his shoulder. "Listen to him. He's already negotiating."\n\n` + OPEN2(), { fact: () => O2X().fact(), do: () => O2X().do(), why: 'Eight years old, and already asking what it pays' }],
  [() => gkp() ? '"Watch {f1}. {F1}\'s faster than all of them"' : '"Pass it, if {f1}\'s open"', { team: 4, mor: 1 }, 0, () => `He looks over at {f1}, then back at you. You can see him changing his mind about something.\n\n[{lend}] "Huh," he says. "A kid who shares. That's rare. That's worth more."\n\n` + OPEN2(), { fact: () => O2X().fact(), do: () => O2X().do(), why: 'You looked for your friend first' }],
  ['Don\'t answer. Go back and play', { aura: 3, mgr: 1 }, 0, () => `Your mom says you don't talk to {lend}. You're not sure why. So you turn round and you walk back on, and you can feel him watching the whole way.\n\n` + OPEN2(), { fact: () => O2X().fact(), do: () => O2X().do(), why: 'You did not talk to him. He liked that even more' }]
]);

// ---------- the last night ----------
const LEAVE2 = () => `\n\nSix in the morning. Your mom's ironed a shirt you're not going to wear. She does your collar anyway, then she does it again.

[Mom] "You call me every day," she says. "I don't care if it's one word."

${far() ? `{Way} pulls off, and you turn round in the seat. {Crew} on the curb, getting smaller.` : `The car pulls off, and you turn round in the seat. {Crew} on the curb, getting smaller. It's only across town. It doesn't feel like it.`} {F1} is running next to it for half a block, just to be stupid. ${cw2(`{F2} has a phone up and is filming the whole thing.\n\nRemember that video. Somebody's going to pay for it one day.`, `Then {f1} stops, and holds up one hand, and you go round the corner.`)}`;
const VOW2 = [
  [`"First goal's yours. I'll point at the camera"`, { mor: 3, aura: 2 }, 7, () => `[{f1}] "Point properly," {f1} says. "None of that shy shit. I want my aunt to see it."` + LEAVE2(), { do: vow('goal'), fact: 'You promised your friends your first goal', why: 'You said it out loud, so now it is real' }],
  [`"When I get a place, there's a room in it for ${'{f1}'}. For all of you"`, { mor: 4 }, 8, () => cw2(`[{f2}] "I want the one with a window," {f2} says, way too fast.\n\n[{f1}] "You're getting the couch."\n\n[{f2}] "I'll take the couch. I'll take the fucking *bathtub*, bro. Don't play with me."`, `[{f1}] "Don't say that if you don't mean it," {f1} says, and for once {f1s}'s not joking.`) + LEAVE2(), { do: vow('room'), fact: 'You promised your friends a room in your first own place', why: 'You are taking them with you' }],
  [`"Nothing changes. You call, I pick up. I don't care what time it is"`, { mor: 2, team: 2 }, 7, () => `Nobody says anything for a second.\n\n[{f1}] "You better," {f1} says. "Because I'm going to call at the worst fucking times."` + LEAVE2(), { do: vow('home'), fact: 'You promised your friends you always pick up', why: 'You will have to keep this one at four in the morning' }]
];
const GOBL = `\n\nThe bottle comes round again. Somebody's music dies because somebody's phone dies. It's almost two.\n\n[{f1}] "Say something, then," {f1} says. "Before you're famous and you talk like a commercial."`;
SCN('p_last', { n: 'The last night', who: () => cr1(0)?.id || bfC().id, bg: 'court', w: 'Saturday night, {home}' }, () => `Two suitcases, and one of them won't close. That's your whole life, and it's standing by the door upstairs while you sit out here at {crt} with the only people you'd call at four in the morning.

{Crew}. Same wall as always. Somebody's cousin bought beer. It's warm, and it's going round anyway.

[{f1}] "So tomorrow you're gone," {f1} says, "and I'm still sitting on this fucking wall."

${cw2(`[{f2}] "He's not dying. He's going to {club}."`, `You tell {f1o} it's {club}, not prison.`)}

${cw3(`[{f3}] "Same thing," says {f3}. "Nobody who leaves comes back the same."`, `[{f1}] "Same thing," {f1} says. "Nobody who leaves comes back the same."`)}

Then {f1} pulls an envelope out from under {f1p} shirt and drops it on your knee. It's thick.

[{f1}] "Two grand. It's from everybody," {f1s} says. "Don't make a speech."

You know what everybody makes. Everybody doesn't have two grand.`, [
  ['Take it. "I\'m paying this back times ten"', { mor: 3 }, 5, () => [`[{f1}] "Times ten," {f1} says. ${cw2(`"You heard that? That's twenty grand. {F2}, write that down."\n\n{F2} doesn't write it down. {F2} is looking at the envelope.`, `"I heard that. God heard that."`)}

You put it inside your jacket, on the side where your heart is, and it sits there like a brick.` + GOBL, VOW2], { do: () => { fx({ cash: 2e3 }); S.dbt = { t: 'took', n: 900 }; }, fact: 'Your friends gave you an envelope with two thousand in it the night before you left' }],
  ['"Where\'s this from?"', { aura: 1 }, 2, () => [`[{f1}] "From people who love you."

${cw2(`{F2} looks at the ground. {F2} has never been able to lie with a whole face.\n\n[{f2}] "Just tell him," {f2} says.`, `{F1} looks at the ground. That's how you know.`)}

[{f1}] "Fine. Eleven hundred's from us. My tax money, the barber, your neighbour with the bad hip. The other nine's from {lend}." {F1s} puts both hands up. "Don't look at me like that. He came to *me*. He said he always believed in you."`, [
    ['"Then he gets his nine hundred back. Tonight"', { aura: 4, mor: -1 }, 3, () => [`{F1} calls you four different kinds of idiot. Then {f1s} walks with you, because that's how it works.

There's a light on behind the phone shop. There's always a light on. {lend} is at a folding table with a coffee and the notebook, older now, same white shirt.

You put nine hundred down. He doesn't touch it. He holds up both hands, like you're the cops.

[{lend}] "That's a gift," he says. "I don't lend to family."

He turns pages, back, back, back, until he finds one. You see your own name at the top of it, in old ink.

[{lend}] "Safe flight," he says.

You leave the money on the table anyway. You're both pretending that settles it.` + GOBL, VOW2], { do: () => { fx({ cash: 1100 }); S.dbt = { t: 'back', n: 0, nb: 1 }; }, fact: 'You gave {lend} his nine hundred back, and saw your name in his notebook', bg: 'backroom', why: 'You would rather be broke than owe him' }],
    ['"Shit. Okay. But nobody takes a dollar from him again. Nobody"', { team: 1 }, 2, () => [`[{f1}] "I hear you," {f1} says.

${cw2(`[{f2}] "He hears you," says {f2}, "but does he *hear* you?"\n\n[{f1}] "Shut up, {f2}."`, `You've known {f1o} since you were four. That wasn't a yes.`)}

You count it once more. Twenties, mostly. One of them's folded long and thin, like a ticket.` + GOBL, VOW2], { do: () => { fx({ cash: 2e3 }); S.dbt = { t: 'knew', n: 900 }; }, fact: 'Nine hundred of your going-away money came from {lend}, and you knew it', why: 'You knew, and you kept it' }]
  ]]],
  ['Put it back in {f1p} hand. "Pay your rent"', { aura: 2, mor: 1 }, -2, () => [`{F1}'s face goes hard.

[{f1}] "What, our money's not good enough now? You're not even on the plane yet."

It takes a while to fix that. ${cw2(`{F2} fixes it, by falling off the wall.`, `You fix it by finishing the warm beer.`)} But the envelope goes back under the shirt, and you see {f1s}'s not relieved. {F1s} looks scared. You'll think about that later.` + GOBL, VOW2], { do: () => { S.dbt = { t: 'no', n: 900 }; }, fact: 'You turned down the envelope your friends had filled, and {f1} looked scared', why: 'You did not want their rent money' }]
]);

// ---------- the table ----------
const SIGN2 = () => `

You sign four times. By the third one your name's stopped looking like a word.${adult() ? '' : ` Your mom signs under you, with a pen she brought from home, because she doesn't trust theirs.`} Somebody opens a door, somebody takes a photo. You look about twelve in it.

${selfA() ? `[{dir}] "Get a lawyer," says {dir} in the lift. "Next time I won't be this nice."` : `[{agent}] "Don't buy a car this week," {agent} says in the lift. "Everybody buys a car the first week. Then they call me crying."`}

Your phone's got two hundred and eleven messages on it. You know about nine of those people.`;
SCN('p_deal', { n: 'The table', who: 'agent', bg: 'press', w: 'Monday 13 July, {city}' }, () => `Fourth floor. The carpet's so thick you can't hear yourself walk. Thirty-one pages, your name on every one of them.

{dir} runs the football side here. He buys people for a living. He took his watch off when you came in and put it on the table, facing him.

${selfA() ? `[{dir}] "No agent," he says. "You've got balls. Or nobody told you."` : famA() ? `{agent}, your {agr}, is wearing the suit from the wedding. There's a folder, and everything in it's underlined.\n\n[{agent}] "We've got questions," {agent} says. "Forty-one of them."` : `{agent} puts two phones on the table, thinks about it, and adds a third.\n\n[{agent}] "He needs this more than we do," {agent} told you in the car. "So you look bored. Can you look bored?"`}

[{dir}] "{wage} a week, until {to}. ${bySit({ loan: `{par} pays the other half. `, academy: `That's more in a week than the academy gave you in a year. `, comeback: `There's people upstairs who didn't want to do this, after the knee. I did. ` })}It's a fair paper," he says. "Sign it, or tell me what's wrong with it."

Last month you were counting coins for the bus.`, [
  [`Say a bigger number, and then shut up`, { mgr: -1, aura: 2 }, 2, () => `You say it. It's a stupid number. Then you shut your mouth, and it's the hardest thing you've done all year.

Nine seconds. You count them on his watch.

[{dir}] "Ten per cent," he says finally. "Because you didn't fill the silence. Most of them fill the silence."` + SIGN2(), { do: conUp(() => ({ w: r1(S.con.w * 1.1) })), why: 'You said a number and shut up' }],
  [`"I want it in writing that I'm in the squad when I'm fit"`, { mgr: 1, aura: 1 }, 1, () => `[{dir}] "Money I can write down," he says. "For that I've got to walk down the hall and ask."

He's gone six minutes. When he comes back there's a line at the bottom of page nine, in somebody else's handwriting. In the squad for every game you're fit for, if the summer goes well.

[{dir}] "He says if you're not ready in August he tears it out himself."` + SIGN2(), { do: conUp(() => ({ mn: 1, role: S.con.role === 'Prospect' ? 'Rotation' : S.con.role })), fact: 'Your contract says a place in the squad for every match you are fit for', why: 'Minutes, in writing' }],
  [() => gkp() ? `"Pay me for every clean sheet"` : `"Pay me for every goal"`, { aura: 2 }, 1, () => `[{dir}] "So if you're no good, I don't pay," he says. He likes that. He's annoyed about how much he likes it.

He types on a calculator with big buttons, looks at your name, types again. {gb} a time.

[{dir}] "I hope I regret this," he says.` + SIGN2(), { do: conUp(() => ({ [gkp() ? 'csb' : 'gb']: Math.max(1, r1(S.con.w * .16)) })), why: 'Now every one of them pays' }],
  [`"Flights for my people, once a month. All of them"`, { mor: 6, team: 1 }, 3, () => `[{dir}] "How many people?"

You count on your fingers. He watches you get to ${NWDS[crewN() + 2] || 'five'} and stops you.

[{dir}] "I've had players ask for a house, a horse and a personal bishop," he says. "Nobody's ever asked me for economy tickets for the guys from the corner."

He writes it in by hand.` + SIGN2(), { do: () => { S.con.fly = 1; }, fact: 'Your contract pays for your friends to fly in once a month', msg: [() => cr1(0)?.id || bfC().id, 'WAIT. they PAY for us to FLY??? I never even been on a plane {@bro}'], why: 'You put your friends in your contract' }],
  [`"Where do I sign?"`, { mgr: 4 }, 1, () => `You've got the pen in your hand before he's done talking.

[{dir}] "You didn't read page four," he says.

You ask what's on page four.

[{dir}] "Nothing. I put a page in there to see who reads." He caps his pen. "Read things, kid. In this building especially."` + SIGN2(), { why: 'You wanted it, and he saw it' }]
]);
SCN('p_trial', { n: 'Four boys, one shirt', who: '', bg: 'papers', w: 'Monday 13 July, {city}' }, `They give you a training top with no number on it. There's four of you on a bench outside the office. Four tops, four pairs of clean boots, and everybody in the building knows there's one contract.

Nobody talks. One of them's got a wedding ring and a kid on his lock screen. One of them slept in his car, you can smell it. The third one's {room}, and he's the only one who looks at you.

[{room}] "So we hate each other for five weeks," he says, "or what?"`, [
  ['"Five weeks. Then we get a beer"', { team: 3, mor: 2 }, 0, `[{room}] "Then *you* get the beer," {room} says. "Because I'm getting the contract."

You shake on it. The guy with the ring laughs, and then he stops, because he remembers what he's here for.

The door opens. {dir} doesn't come out, he just says a surname, and it's yours.

[{dir}] "Five weeks," he says. "I pay for the bed and the food. If you're better than what I've already got, we talk. If you're just good, go home and be good there."`, { fact: 'You came to {club} on trial with {room} and two others, for one contract', why: 'Four boys, one contract' }],
  ['"I\'m not here to make friends"', { aura: 4, team: -1 }, 0, `[{room}] "Good," {room} says after a second. "That makes it easier."

It doesn't, though. You can tell from how he turns his ring finger, where there isn't a ring.

The door opens. {dir} says your surname like he's reading it off a box.

[{dir}] "Five weeks," he says. "Better than what I've already got, or home. There's no third thing."`, { fact: 'You came to {club} on trial for one contract, with {room} and two others', why: 'You did not come here for company' }],
  ['Give the one who slept in his car your room key for an hour', { mor: 3, team: 4 }, 0, `He doesn't get it at first. Then he does, and he goes red up to the ears.

[{room}] "You're going to be terrible at this," says {room}. But he says it quietly, and he moves over on the bench.

The door opens. {dir} looks at the four of you, then at the three of you. He doesn't ask.

[{dir}] "Five weeks," he says. "Better than what I've already got. That's the whole deal."`, { fact: 'On the first day of your trial you gave your room key to a rival who had slept in his car', why: 'He was going to play against you after a shower' }]
]);

// ---------- the number ----------
const BACK2 = `

{kit} heats up the letters. He doesn't look at you.

[{kit}] "What goes on the back?" he asks.`, BACKP = [
  [() => `"${last()}"`, { fans: 2 }, 0, `He presses it on, peels off the paper, and hands it to you warm.

You take a photo and send it to one person. She's seen it before you've put the phone away.`, { do: () => { delete S.p.sh; }, msg: ['mom', `I'm at work. I'm looking at it in the bathroom. That's YOUR GRANDFATHER'S name on there`] }],
  [() => `"${S.nick || first()}"`, { aura: 3 }, 0, `[{kit}] "Your father know about this?" he says.

You say something about your father. He nods, and he presses it on, and he doesn't ask again.

It looks good. By tonight the club shop's already called to ask how to spell it.`, { do: () => { S.p.sh = (S.nick || first()).slice(0, 14); }, fact: () => `The back of your shirt says ${S.p.sh || first()}`, why: 'It is your name. You chose which one' }]
];
SCN('p_num', { n: 'The number', who: '', bg: 'dressing', w: 'Monday afternoon, the kit room' }, () => `Under the stand there's a room with no windows, a steam press, and {kit}. He's been here thirty-one years. He's seen four hundred players come through that door and he can tell you which ones cried.

[{kit}] "Number," he says. That's hello.

${(o => o ? `You say {num}. He keeps folding.\n\n[{kit}] "{Num} is {own}'s," he says. "Been his for a while. You want it, you go ask him. I don't do divorces."` : `You say {num}. He looks at a list on the wall that only he can read.\n\n[{kit}] "Free," he says. "Last guy who had it bought a nightclub. Before that, a guy who won everything there is. So it can go either way."`)(numOwner())}`, [
  [() => numOwner() ? 'Go and ask {own} for it' : 'Take {num}', { aura: 3 }, 0, () => S.nmo ? (S.dl ? [`{own} is eating. He finishes chewing before he looks up.

You ask. It gets quiet two tables away.

[{own}] "What'll you do with it?" he says.

You tell him. He looks at you for a while, and then he shrugs, like it's a jacket.

[{own}] "Then don't make it look bad," he says.` + BACK2, BACKP] : [`{own} is eating. He finishes chewing before he looks up.

[{own}] "No," he says. Then, because he's not a bad guy: "Ask me again when you've earned it."

Somebody at the next table laughs, and it isn't mean, and your ears are burning anyway. You take {num}.` + BACK2, BACKP]) : [`He writes your name next to it in pencil.

[{kit}] "I do it in pen in December," he says. "If you're still here."` + BACK2, BACKP], { do: () => { const o = numOwner(); S.nmo = o ? sn(o.n) : ''; if (o) { S.dl = chance(.5 + S.aura * .004) ? 1 : 0; if (!S.dl) setNum(altNum()); } }, why: 'You asked for what you wanted' }],
  [() => `"Give me {alt}. Nobody's ever done anything with {alt}"`, { aura: 2, fans: 1 }, 0, () => [`He stops folding.

[{kit}] "Nobody asks for that one," he says.

[{kit}] "I had a kid in here last year who cried because I gave him that one."

You tell him that's the point.` + BACK2, BACKP], { do: () => setNum(altNum()), fact: 'You picked a number nobody wanted', why: 'It is only famous if you make it famous' }],
  [`"Whatever's free. I didn't come here for a number"`, { team: 4, mgr: 1 }, 0, () => [`He looks at you properly for the first time.

[{kit}] "They all say that," he says. "Then they come back at night to touch it."

He throws you a shirt. {num}.` + BACK2, BACKP], { do: () => { if (numOwner()) setNum(altNum()); }, why: 'The kit man told everybody' }]
]);

// ---------- first day ----------
SCN('p_first', { n: 'Day one', who: '', bg: 'train', w: 'Tuesday 14 July, 9 a.m.' }, () => `Blood, heart, lungs, teeth. A doctor you've never met tells you you grind your jaw at night. By nine you've had four needles and signed three things you didn't read.

Then a door opens, there's grass, and thirty men who do this for a living look at you for about one second each.

Nobody's rude. It's worse. Nobody's anything.

{pal} is the only one who comes over.

[{pal}] "First pass, keep it simple," {pal} says. "Second one, show them why you're here."

Two in the middle, everybody else in a circle. {coach} blows once. Somebody rolls you the ball, and he hits it way too hard, on purpose.`, [
  ['Kill it dead and play', { fit: -2 }, 0, { mini: ['rondo', { title: 'The first circle', how: 'You always have the ball. Tap a team-mate to pass before the two in bibs get to you.' }], w: `It sticks to your foot. You move it. It comes back harder. You move it again.

Somewhere around ten they stop talking. Around fifteen somebody says "olé", low, and it isn't for you, it's for the whole circle, and you're in the circle.

Nobody says well done. But at the water bottles somebody makes room without looking, and you've been in enough rooms to know what that means.

[{pal}] "Okay," says {pal}. "Now do that every day for ten years."`, l: `Third pass. A boot comes out of nowhere and the ball's gone, and you're still looking at the spot where it used to be.

"Middle!" about nine people yell, very happy.

It takes you six minutes to get out of there. Six minutes is a long time. By the end your lungs taste like coins.

[{pal}] "Everybody, on the first day," {pal} says as you go past. "Mine's on video."`, wx: { roll: [1, { team: 5, mgr: 3, mor: 3 }, {}], why: 'They stopped talking' }, lx: { roll: [1, { team: 3, mor: -1 }, {}], why: 'Six minutes in the middle' } }],
  ['Let it run, turn, and go past the first man', { aura: 5, mgr: -2 }, 0, () => `You let it go between your legs and you're round him before he's shut his mouth.

It's a five-metre circle. Nobody does that in a five-metre circle.

There's a silence, and then somebody whistles, and then the next one who gets near you leaves his foot in. Not enough to hurt. Enough to say hello.

[{coach}] "Very nice," {coach} calls out. "Now do what I asked for."

You've got a bruise the size of a coin and thirty people who know your name.`, { roll: [1, { fit: -3, team: -1 }, {}], why: 'Now they all know your name' }],
  ['Give it simple and talk. Loud', { team: 4, mgr: 3 }, 0, () => `"Man on! Turn! Left, left, *left*!"

You've never yelled at grown men before. One of them's got a statue at home, probably. He looks at you, surprised, and then he goes left.

By the end your voice is gone. {coach} writes something down. It's one word, and he underlines it.

[{pal}] "You're loud," {pal} says in the tunnel. "Good. We've got enough quiet ones."`, { why: 'You yelled at grown men, and they listened' }]
]);
SCN('p_knee', { n: 'First tackle', who: '', bg: 'train', w: 'Tuesday 14 July, 9 a.m.' }, `Three hundred and thirty-one days. You know that corridor blind: the bike, the ladder, the pool, the bin you threw up in.

There's a guy at home in {home} who told everybody you were done. You've still got the screenshot.

The physio walks you to the door and stops there.

[Physio] "Medically you're fine," she says. "The rest of it's in your head, and I don't do heads."

First session with contact. Ten minutes in the ball breaks loose, and there's a man coming from the other side at full speed. He's not slowing down for you. That's a compliment.`, [
  ['Go in. All of it', { fit: -3 }, 0, { mini: ['slalom', { title: 'Don\'t think about the knee', how: 'Slide a finger to run. Get through them and come out on the other side.' }], w: `Bone, leather, grass. You're on the floor and so is he, and the ball's under your foot.

You wait for it. The click. The white light. You know exactly what it feels like, you've dreamed it every night for eleven months.

Nothing.

You get up. Nobody claps, because nobody knows. The physio's still at the door. She's got her back to the pitch, and she's wiping her face with her sleeve.`, l: `He gets there first, and he goes through you, and you hear somebody shout before you hit the ground.

You wait for it. The click. The white light.

Nothing. It just hurts like it hurts everybody.

You start laughing. {pal2} is kneeling next to you, white as paper, and you're flat on your back laughing like a crazy person.`, wx: { roll: [1, { mor: 10, mgr: 4, team: 3 }, {}], why: 'The knee held' }, lx: { roll: [1, { mor: 7, team: 4 }, {}], why: 'It hurt like it hurts everybody' } }],
  ['Pull out of it', { mor: -4, fit: 2 }, 0, `You see it, you know it, and your leg says no before you do. He takes the ball. He looks back at you, just for a second, and he looks away fast, because he saw it too.

Nobody says a word about it. That's how you know everybody saw.

[{coach}] "Tomorrow," {coach} says at the end, walking past. "Same drill. Same man."

You don't sleep much. In the morning you go in.`, { fact: 'You pulled out of your first tackle after the injury, and went in the next day', why: 'Everybody saw it. You went back in' }]
]);

// ---------- where you live: every kind of place, your call ----------
const hmDo = (k, who) => ({ do: () => { moveHome(k, { force: 1, free: 1, with: who ? who() : [] }); }, bg: homeBG0(k), why: 'You picked it yourself' }), homeBG0 = k => HMT[k][2], hmCr = () => crewL().map(c => c.id), hmOne = () => crewL().slice(0, 1).map(c => c.id);
const hmL = k => `${cap1(rentOf(k) ? eur(rentOf(k)) + ' a week' : 'free')}`;
SCN('p_house', { n: 'Where do you want to live?', who: '', bg: 'city', w: 'Wednesday 15 July, {city}' }, () => `The woman from player care drives with her knees. She's got a coffee in one hand and nine sets of keys in the other.

[Player care] "I've got everything," she says. "I had one who wanted a horse. I found him a place for the horse."

She parks in the middle of {nb} with two wheels on the pavement.

[Player care] "Nobody's going to put you anywhere," she says. "Not the club, not your mother. You tell me what you want, and I'll tell you what it costs."${adult() ? '' : `\n\nYou're {age}, so your mom has to co-sign. She's on the phone already. She's said "hm" four times.`}`, [
  [() => `"A condo. High up." ${hmL('condo')}`, { mor: 6 }, 0, () => moveT('condo', { sign: !adult() }), hmDo('condo', hmCr)],
  [() => `"A normal apartment, my own key." ${hmL('flat')}`, { mor: 4 }, 0, () => moveT('flat', { sign: !adult() }), hmDo('flat')],
  [() => `"A house. My people are coming with me." ${hmL('house')}`, { mor: 7 }, 0, () => moveT('house', { sign: !adult() }), hmDo('house', hmCr)],
  [() => `"Something small and cheap. I'm saving." ${hmL('studio')}`, { mor: 1, mgr: 2 }, 0, () => moveT('studio', { sign: !adult() }), hmDo('studio')],
  [() => nearT() ? `"I'm staying with my mom." Free` : `"My mom comes with me"`, { mor: 6 }, 3, () => nearT() ? moveT('mom', {}) : `There's a silence on the phone, and then a noise like a drawer being pulled all the way out.

[Mom] "I've got a bag packed since Tuesday," she says.

She lands two days later with one suitcase of clothes and one of food. By Sunday she knows the name of everybody in the building, and what's wrong with them.`, { do: () => moveHome(nearT() ? 'mom' : 'flat', { force: 1, free: 1, with: ['mom'] }), bg: 'kitchen', why: 'It smells like home, because it is' }],
  ['"Show me everything you\'ve got"', { mor: 2 }, 0, `[Player care] "Everything," she says, and she looks at you like you've made her week.

You see eleven places in four hours. A penthouse with a shark tank. A villa that belonged to a guy who's in prison. A flat over a bakery that smells so good you nearly cry.

[Player care] "Take the hotel tonight," she says. "Pick tomorrow. Pick next month, I don't care. It's your life, I just carry the keys."`, { do: () => { moveHome('hotel', { force: 1, free: 1 }); setTimeout(() => { if (S) { if (CN) cineClose(1); A.homes(); } }, 50); }, bg: 'hotel', why: 'You want to see it all first' }]
]);
SCN('p_movein', { n: 'Moving day', who: () => (withL().find(c => c.id !== 'mom') || bfC()).id, bg: () => homeBG(), w: 'Wednesday 15 July, {city}' }, () => `You already know where you live. You knew before you signed.

${moveT(homeK(), { sign: !adult() })}

It gets dark. There's a list of things you need, and you've bought none of them.`, [
  [() => withL().filter(c => c.id !== 'mom').length ? 'Food on the floor, everybody. First night counts' : 'Order way too much food and call home', { mor: 6 }, 4, () => (withL().filter(c => c.id !== 'mom').length > 1 ? cw2 : (a, b) => b)(`{F2} eats out of the lid. {F1} proposes a toast with a carton of juice, and the toast is mostly insults.

At some point it's three in the morning, there's four people asleep in one room of a place with too many rooms, and you're the only one awake. You lie there and you listen to them breathe.

You could get used to this. That's what scares you.`, `You eat on the floor with the phone leaning against a box, and {bf} eats on the other side, on a different floor.

[{bf}] "Turn me round," {bfs} says. "Show me the view. Show me everything. Damn."`), { why: 'First night in your own place' }],
  ['"House rules. Nobody brings anybody I don\'t know"', { mgr: 2, aura: 2 }, -1, () => `[{f1}] "Yes, *Dad*," says {f1}.

You write it on a piece of cardboard and tape it to the fridge. NO STRANGERS. NO FILMING. DISHES.

By Friday somebody's crossed out DISHES.`, { fact: 'Your place has three rules on the fridge: no strangers, no filming, dishes', why: 'Your name is on the lease' }],
  ['Go out alone and walk until you know the streets', { aura: 2, mor: 2 }, 0, `Two hours, no headphones. A pharmacy, a bar with one old man in it, a wall with your club's name on it, and under that, in different paint, what somebody thinks of your club.

Nobody knows you. You buy a water and the woman gives you the wrong change, and you don't say anything.

That's the last time that ever happens.`, { fact: 'You walked {nb} alone the night you moved in, and nobody knew you', why: 'The last night nobody knew your face' }]
]);

// ---------- the man in your position ----------
{ // The list on the door ends every version of this scene.
  const E1 = `

After lunch there's a sheet on the dressing room door. People walk up to it slowly, like they were just going past. The plane list. Twenty-six names. Yours is at the bottom, in pen. Somebody added it by hand.`;
  SCN('p_elev', { n: 'You or him', who: '', bg: 'train', w: 'Saturday 18 July, 10 a.m.' }, () => `Eleven against eleven, forty-five minutes, a real referee. Nobody's said it matters.

The plane to the tour has twenty-six seats. There are thirty-one of you.

${gkp() ? `For half an hour nothing happens. {riv} is in the other goal, and he hasn't had to dive yet. Then somebody loses it in midfield, and there's one man running at you with the ball, on his own, and a second one going wide.` : `For half an hour nothing happens. Then you get it, near the line, with {riv} in front of you. Your position. The other colour bib. There's space behind him, and he knows you know.`}

{coach} has stopped talking.`, [
    [() => gkp() ? 'Come off your line, big, and make him decide' : dfp() ? 'Step in front of him and take it' : 'Take him on', { fit: -3 }, 0, { mini: [() => 0, {}], w: '', l: '' }],
    [() => gkp() ? 'Stay, wait, and yell at your centre-backs' : 'Give it simple and move', { mgr: 4 }, 0, () => (gkp() ? `"LEFT! Left! Wait. WAIT!" They wait. They go left. The guy with the ball looks for the other one, and the other one's standing in somebody's shadow, and you haven't moved at all.

He passes it back. That's it. Least exciting thing anybody'll see today.` : `One touch and you go. One touch and it comes back. It's so easy nobody claps. It happens six times in ten minutes, and every time there's a man free where there wasn't one before.`) + `

{coach} turns to his assistant and says two words. You can't hear them. You think about it for the rest of the day.` + E1, { why: 'Two words to his assistant' }],
    ['Switch it sixty metres, first time', { aura: 3 }, 0, () => (S.dl ? `You see him before you see him: {pal}, other side, all alone, one arm up.

It's in the air a long time. Long enough for everybody to turn round. It drops on his foot like he'd ordered it.

Nobody says anything. {coach} looks at the place where you hit it from, and then at you, and then he writes.` : `You see him: {pal}, other side, all alone. You hit it beautifully. It goes over {pal}, over the fence, and into the car park, and after a second an alarm goes off.

[{coach}] "Whose is the grey one?" he calls.

It's his. Of course it's his. Four people will swear later that he smiled.`) + E1, { do: () => { S.dl = chance(.35 + (S.p.a.pas || 60) / 260) ? 1 : 0; }, roll: [1, { mor: 2 }, {}], why: 'Sixty metres, in front of everybody' }]
  ]);
  const d = PSC.get('p_elev').o[0]; d[3] = { get mini() { return [gkp() ? 'reflex' : 'slalom', () => ({ title: gkp() ? 'One on one' : 'You and him', how: gkp() ? 'Tap where the ball is going before it gets there.' : 'Slide a finger to run. Leave him behind.' })]; }, w: { t: () => tf((gkp() ? `He goes left, you go left. He cuts back and you're already there, on one knee, one hand out, and the ball hits it with a smack they can hear in the offices.

[{pal}] "That was in," says {pal}, to nobody.` : dfp() ? `You're in front of him before he's done thinking, and then you're gone with it, forty metres, and when you look up there's nobody left to give it to but the goalkeeper.` : `Once, and he turns. Twice, and he goes down. There's a noise thirty men make when somebody sits on the grass without wanting to. They make it.

You don't look back. You look at the bench.`) + E1), x: { grp: [() => S.pals[2], 'who has the video. WHO has the video'] }, roll: [1, { mgr: 5, aura: 3, mor: 3 }, {}], why: 'You won the only duel that counted' }, l: { t: () => tf(`{riv} reads it. He doesn't even hurry. He's just where the ball's going, and then he's gone, and you're looking at his number.

After the whistle he waits for you at the side.

[{riv}] "Show me less," he says. "You told me with your shoulder."

He taps his own, twice, and goes to get a drink. He didn't have to tell you that. You're not sure if it was kind or if he's just not worried about you.` + E1), x: { fact: () => tf('{riv} told you that your shoulder gives you away') }, roll: [1, { mgr: 1, mor: -1 }, {}], att: 'dri', why: 'You lost it and learned something' } };
}

// ---------- the night of the final ----------
SCN('p_final', { n: 'Everybody else\'s final', who: '', bg: 'tv', c: () => S.y === 2026, w: 'Sunday 19 July, late' }, () => `Every couch in the building's been dragged into the canteen. Forty people, one screen, no air. In New Jersey, Spain and Argentina walk out for the World Cup final.

Nobody's talking. Every single person in this room is thinking the same thing, and it's not "good luck to both teams".

It goes to extra time. When it goes in, one-nil, half the room's on its feet, and the other half's looking at the floor. A guy who's won everything there is to win gets up without a word and goes to bed.

[{pal2}] "Four years," says {pal2}. "You know how old I'll be in four years?"

He's not asking you. He's asking the TV.`, [
  ['"In four years I\'m on that pitch"', { aura: 4, mor: 2 }, 0, () => `It comes out louder than you meant. A few heads turn round.

[{pal2}] "With who?" he says.

"${NAT[S.p.nat].n}."

Somebody laughs. Somebody else doesn't. {pal2} looks at you for a while in the blue light, and then he pushes the bowl of chips over to you with his foot.

You go to bed, and you don't sleep, and you're not tired either.`, { fact: 'You told a whole canteen you would play the next World Cup', why: 'You said it in front of forty people' }],
  ['Go outside and run. Now', { fit: -2, mgr: 3 }, 0, `Half past midnight. The pitches are locked, so you do the car park. End to end, between the white lines, until you taste metal.

There's a light on, on the second floor. Somebody's standing at the window with a phone to his ear. You can't see who.

In the morning {coach} walks past you at breakfast.

[{coach}] "Sleep," he says. "You can run when I tell you."

But he saw.`, { att: 'phy', why: 'Somebody at the window saw you' }],
  ['Call home. They\'ll all be up', { mor: 5 }, 4, () => `Everybody's up. There's nine people in the kitchen and they're all yelling at the same screen you were.

[{bf}] "You see that? You SEE that? Tell me you saw that."

You saw it. You put the phone on the window sill and you just leave it there, on speaker, and you listen to them argue about the offside until your battery dies.`, { why: 'Nine people in one kitchen' }]
]);

// ---------- the chair ----------
SCN('p_plane', { n: 'The chair', who: '', bg: 'jet', w: () => `Tuesday 21 July, ${S.ps?.hm ? 'on the way to {tour}' : '{tour}'}` }, () => `First night away with the team. Dinner, forty people, white tablecloths. You've got a fork in your hand when it starts.

A spoon on a glass. Then another one. Then all of them.

You've been warned. New guys get up on a chair and sing. There's no way out of it, there's a guy here who won three league titles and did it with a fever.

[{pal}] "It's not about the voice," {pal} says. "It's about whether you die up there or not."

The chair's already standing in the middle of the room.`, [
  [() => `Sing the ${HRX().mus.split(',')[0]} your mom plays on Sundays`, { team: 5, mor: 4 }, 0, `First line, nobody knows it. Second line, nobody knows it. You close your eyes, because if you look at them you're going to stop.

By the chorus somebody's found the beat on the table. Then two of them. Then the kitchen door opens and there's a cook standing there with a towel over his shoulder, singing, and he knows *every* word.

You get off the chair and your shirt's stuck to your back. The cook hugs you like you owe him money.

[{pal2}] "That's on the bus playlist now," says {pal2}. "That's just a fact."`, { fact: 'You stood on the chair and sang what your mother plays on Sundays, and a cook knew every word', post: ['party', 'no comment'], why: 'You did not die up there' }],
  ['Rap. About them', { aura: 6, team: 1, mgr: -1 }, 0, () => `You've had since Tuesday to get ready, and you've been watching them.

You do {pal3}'s haircut. You do the guy who takes his own pillow. You do the physio's car. Every bar gets a bigger noise, and there's a moment where you look at {coach}, and everybody sees you look at him, and the whole room goes *oooooh*.

You think about it.

You get off the chair.

[{coach}] "Smart," says {coach}, and goes back to his fish.`, { grp: [() => S.pals[2], 'he had BARS for everybody. I need a lawyer'], fact: 'You got on the chair and roasted the whole squad, and stopped just before the coach', why: 'You stopped right before the coach' }],
  ['Sing badly on purpose. Go down in flames', { team: 6, aura: -1 }, 0, `It's so bad it's art. Somebody throws bread. By the second verse all forty of them are singing over you just to make it stop, and by the last one they're standing on their own chairs.

You bow. You get hit in the ear with a roll.

[{pal}] "He died," {pal} says, wiping his eyes. "He died, and he came back, and he died again."

You sleep like a stone that night. First time since you left.`, { why: 'You went down with the ship, and they loved it' }]
]);

// ---------- home, two weeks later ----------
SCN('p_homec', { n: 'Everybody needs something', who: () => bfC().id, bg: 'street', w: 'Saturday 25 July, {home}' }, () => `The tour lands in {tour}, and they let you out for one night. The bus can't get into your street, so you walk the last bit.

{Snd}. It's been two weeks. It smells the same. People come out onto the steps like you've been at war.

By the third building you've been asked for: eleven tickets, a job, a loan, a shirt for a kid with asthma, a word with "the owner", and money for a headstone.

[{bf}] "That last one's real," {bf} says in your ear. "The other ones, I don't know."

There's a guy filming. You've never seen him before in your life, and he's calling you cousin.`, [
  ['Say yes to all of it', { fans: 6, mor: 2, cash: -4000 }, 3, `You say yes. Yes, yes, of course, yes. By the corner you've got a list on your arm in somebody else's pen.

It feels so good. Nobody tells you how good it feels.

[{bf}] "You know that's how it starts, right?" {bf} says that night. "You said yes to a guy who's not even from *here*."

You buy forty tickets on your own card. You buy the headstone too. That one you never tell anybody about.`, { fact: 'You said yes to everybody on your street, and quietly paid for a headstone', why: 'You said yes to the whole street' }],
  ['"The headstone, yes. The rest of you: not like this"', { aura: 4, fans: -2 }, 5, `It gets quiet. Somebody behind you says "oh, okay, *superstar*", and somebody else laughs, and it isn't a nice laugh.

The old woman doesn't say thank you. She takes your face in both hands and looks at it like she's checking for something. Then she nods and goes back inside.

[{bf}] "Half of them are going to say you changed," says {bf}.

"And the other half?"

[{bf}] "The other half already did."`, { do: () => { fx({ cash: -1500 }); }, fact: 'The street asked you for everything, and you paid for one headstone and said no to the rest', why: 'You learned to say no at home first' }],
  ['Find the guy with the camera', { aura: 2 }, 2, () => `He keeps filming while you walk up. He's smiling.

[Guy with the camera] "Cousin!"

"What's my mother's name?" you say.

He's still smiling, but it's stopped moving.

[{bf}] "Give me the phone, *cousin*," says {bf}, very friendly, and holds out a hand. ${cw2(`{F2} is suddenly standing behind him. {F2} just happens to be standing there.`)}

He deletes it. He deletes the other forty, too. There's one of your mom at the bus stop. It's from Thursday.

You don't sleep that night. You were still in {city} on Thursday.`, { fact: 'A stranger on your street was filming your family before you even got there', why: 'He had a video of your mom at the bus stop' }]
]);
SCN('p_block', { n: 'The corner', who: '', bg: 'street', w: 'The same night, {home}' }, () => `{old} is sitting on the hood of a car that isn't his, where he always sat. He used to stop the older ones from taking your ball. When he was twelve he stood in front of a grown man for you.

He's twenty-one now, or something like that. There's two phones next to him, and one of them won't stop buzzing. He turns it over.

[{old}] "Look at you," he says. "They're feeding you. Good."

You sit down next to him. Across the street there's a light on behind the phone shop.

[{old}] "He asks about you," {old} says. He doesn't say who. He doesn't look at the light. "Every week. How's he playing, who's he with. Like a grandfather." He spits. "He's nobody's fucking grandfather."

A kid on a bike has stopped. He's looking at you, and then at {old}, and then at you, like he's doing a sum.`, [
  ['"You working for him?"', { mor: -1 }, 0, () => `He doesn't answer for so long that you know.

[{old}] "My daughter needs an inhaler every three weeks," he says. "You know who gave me the first one? Before the hospital, before her mother's church, before anybody?"

He looks at the light now.

[{old}] "Go back to {city}," he says. "Score some goals. And don't ever, *ever* let him do you a favour."`, { do: () => { S.oldc = 2; joinN('old', 'From the old block. When you were eight he stood between you and a grown man. Works for {lend} now, has a small daughter, and hates it.'.replace('{lend}', np1('lend')), 66); }, fact: '{old} from the block works for {lend} now, and warned you never to accept a favour from him', why: 'Never let him do you a favour' }],
  ['"Come with me. I mean it. I\'ll find you something"', { mor: 3, aura: 1 }, 0, () => `[{old}] "Doing what? Carrying your boots?"

"I don't know. Driving. Anything."

He laughs, and then he sees you're not laughing. The phone buzzes again on the hood.

[{old}] "I've got a record, {bro@me}," he says. "They don't give me a visa. They don't give me a *library card*."

He bumps your shoulder with his, hard, like when you were kids.

[{old}] "But you asked," he says. "You know how many people asked?"`.replace('{bro@me}', 'man'), { do: () => { S.oldc = 1; joinN('old', 'From the old block. When you were eight he stood between you and a grown man. You offered him a job, the only person who ever did.', 78); }, fact: 'You offered {old} from the block a way out, and he said nobody ever had before', why: 'You asked. Nobody else did' }],
  ['Give the kid on the bike your training top', { fans: 3, mor: 3 }, 0, () => `It comes down to his knees. He doesn't say thank you. He doesn't say anything, he just rides off standing up, as fast as he can, before you change your mind.

[{old}] "That kid runs messages for {lend}," {old} says after a while. "Since May."

He's nine. You're looking at the corner he went round.

[{old}] "Yeah," says {old}. "I know."`, { do: () => { S.oldc = 3; joinN('old', 'From the old block. When you were eight he stood between you and a grown man. Knows everything that happens on the corner.', 62); }, fact: 'The kid on the bike you gave your top to runs messages for {lend}', why: 'He is nine' }]
]);
SCN('p_tour', { n: 'One free night', who: 'pal', bg: 'city', w: 'Saturday 25 July, {tour}' }, () => `Curfew's at eleven. It's written on a sheet, with the word *NO* on it four times.

Then the hotel doors open and {tour} hits you in the face: heat, horns, meat smoke, somebody's music.

There's seven of you in caps, and it takes eleven minutes until the first person screams somebody's name. It isn't yours.

[{pal}] "Okay. Three choices," says {pal}. "Restaurant with a bodyguard. Court round the corner, there's guys playing for money. Or we split up, and nobody's ever seen us."`, [
  ['The court', { aura: 2, team: 3 }, 0, { mini: ['rondo', { title: 'Playing for money', how: 'Keep it moving between your friends. They\'re quick.' }], w: `Hundred on the floor, winner keeps the court. The kid in front of you is wearing two different shoes, and he's the best player there by a mile.

It takes all of you to beat him. When it's over there's two hundred people round the fence with their phones up, and he's bent over, hands on his knees, laughing.

You give him the money. All of it. He looks at it, and he looks at you, and he gives you half back.

[Kid] "I don't take charity," he says. "I take *half*."`, l: `Hundred on the floor, winner keeps the court. The kid in front of you is wearing two different shoes. He puts it through your legs before you've got your hands out of your pockets.

Two hundred people go insane. It's on the internet before you've turned round.

[Kid] "What do you do for work?" he asks {pal} afterwards, counting. He really doesn't know.

You all pay. Nobody says a word for three streets.

[{pal3}] "He asked us what we do for *work*," {pal3} says.`, wx: { fact: 'A kid in two different shoes in {tour} gave you half the money back', why: 'He does not take charity' }, lx: { fact: 'A kid in two different shoes in {tour} put it through your legs and took your money', why: 'He asked what you do for work' } }],
  ['The restaurant. Be a professional', { mgr: 3, fit: 3 }, 0, `Grilled fish, no salt. The bodyguard's got a neck like a fridge, and it turns out he cries at films.

At ten to eleven you're in the lobby. {coach} is sitting there with a newspaper he isn't reading.

[{coach}] "How was the court?" he says.

"We went to the restaurant."

He looks at your shoes. They're clean. He turns a page.

Three guys aren't on the team sheet on Tuesday. You're not one of them.`, { why: 'Clean shoes at ten to eleven' }],
  ['Go off on your own. Nobody\'s seen you', { mor: 3, aura: 1, mgr: -1 }, 0, () => `${adult() ? `You end up at a bar with four stools and a woman behind it who's never watched a match in her life. You tell her you sell printers. You build a whole life around it. You've got a boss called Gary.

It's the best conversation you've had in a month.

[Barwoman] "You're not a printer guy," she says when you pay. "Printer guys tip worse."` : `You end up on a plastic stool at a food stall, and the woman there's never watched a match in her life. You tell her you're here for a summer job, printers. You build a whole life around it. You've got a boss called Gary.

It's the best conversation you've had in a month.

[Woman at the stall] "You don't look like printers," she says, and gives you another skewer for free.`}

You get back at eleven twenty through the kitchen. A cook lets you in. You owe a cook, now.`, { fact: 'In {tour} you spent a night telling a stranger you sell printers', why: 'One night of being nobody' }]
]);
SCN('p_camp', { n: 'The mountain', who: 'pal', bg: 'lake', w: 'Saturday 25 July, a valley in Tyrol' }, () => `A hotel, a pitch, and nothing else for forty kilometres. No signal. That's on purpose.

Six o'clock, before breakfast, somebody bangs on every door with a pan. Up the mountain. Not a hill, the actual mountain. Yesterday two guys had to be driven down, and the kit man put a flag on each spot.

Two thirds of the way up it splits. There's a road, and there's a path that goes straight up between the rocks.

[{coach}] "The road's fine," {coach} says from a golf cart. "Nobody'll say anything if you take the road."`, [
  ['The path', { fit: -4, mgr: 5 }, 0, `There's a rope on the last bit, and your hands are bleeding a little, and then there isn't any more up.

Four of you made it. Nobody talks. You can hear your own blood. The whole valley's down there with the lights still on, and the hotel's the size of a matchbox.

[{pal}] "He says that every year," {pal} pants. "Nobody'll say anything." He lies down flat on the rock. "He writes *everything* down."`, { att: 'phy', why: 'Four of you took the path' }],
  ['Drop back and drag {pal2} up the road', { team: 6, mor: 2 }, 0, `He's got nothing left. You put his arm round your neck and you walk, and he tells you to leave him, like in a film, and you tell him to shut up.

It takes an hour. You come in last, by a lot. Everybody's sitting on the wall with bananas.

[{coach}] "Last," {coach} says, and makes a mark on his paper.

Later, at dinner, there's a seat free next to him, and he points at it with his fork.`, { why: 'You came in last with somebody on your shoulder' }],
  ['Find signal. You haven\'t heard from home in four days', { mor: 3, mgr: -2 }, 3, () => `There's one bar of it, on a cow fence, if you hold the phone over your head.

Sixty-one messages. Your mom, your mom, your mom. ${cw2(`The group, arguing about whose turn it is to pay for something. `)}And one from a number you don't know.

*Mountain air is good for the lungs. Eat meat.*

You look round. There's a cow.

You never posted where you are. Nobody posted where you are.`, { fact: 'Somebody you do not know knew exactly where the team was in the mountains', why: 'Somebody knew where you were' }]
]);

// ---------- forty microphones ----------
SCN('p_press', { n: 'Forty microphones', who: '', bg: 'press', w: 'Thursday 30 July, the press room' }, () => `The press officer gives you a card with three sentences on it. *Proud. Learn. One game at a time.*

[Press officer] "Say those," she says. "In any order. Then get out alive."

Forty chairs, forty people, forty phones on the table in front of you, all recording. The first ones are easy. Then a woman in the third row puts her hand up without looking up from her notebook.

[{tab}] "{tab}. Two questions," she says. "There's people who say you're here to sell shirts. And there's a man in {home} called {lend} who says he paid for your first boots. Is that true?"

You can hear the air conditioning.`, [
  ['"Who told you that name?"', { aura: 3, mor: -2 }, 0, `[{tab}] "So you know him," she says, and now she looks up. She's got nice eyes. That's the worst thing about her.

The press officer's hand is on the microphone. It's too late, it's been too late for four seconds.

[Press officer] "What did we say?" she asks you in the corridor. "What were the *three sentences*?"

It runs by six. No accusation, nothing you could sue over. Just your face, and his name, and a question mark.`, { news: ['Who is the man from the block?', () => tf('{last} was asked about an old acquaintance from {home} yesterday, and answered with a question of his own. The club declined to comment. The man in question said he is "very proud of the boy".')], do: () => { S.tabk = 1; }, fact: 'A reporter called {tab} asked you about {lend} at your first press conference, and you flinched', why: 'You flinched, and she saw it' }],
  ['"Come to the first game. Then tell me about shirts"', { aura: 5, fans: 3 }, 0, `It gets a laugh. Real one. Pens move.

[{tab}] "And the other question?"

"I had nine people buy me boots," you say. "One of them was a bus driver. You want his number?"

She writes something down. She's not laughing. She's not annoyed either. She looks like somebody who's got all the time in the world.`, { news: [() => 'Come to the first game', () => tf('{last} is {age}, has played no official minutes for {club}, and was not short of an answer yesterday. "Come to the first game," he told a reporter who asked if he had been signed to sell shirts. We will.')], do: () => { S.tabk = 2; }, fact: 'At your first press conference you told {tab} to come to the first game', why: 'You had an answer ready' }],
  ['Read the card', { mgr: 4, aura: -2 }, 0, `"I'm proud to be here. I want to learn. One game at a time."

The whole room breathes out. Forty people stop writing at once.

[Press officer] "*Perfect*," she whispers.

{tab} closes her notebook. On the way out she stops next to you, close, like she's going to ask the time.

[{tab}] "That was good," she says. "I almost believed it. Here's my card. Everybody calls me in the end."`, { do: () => { S.tabk = 3; bag('A reporter\'s card', 'Just a name and a number. She said everybody calls in the end')(); }, fact: '{tab}, a reporter, gave you her card and said everybody calls in the end', why: 'You said nothing, in three sentences' }],
  ['"He bet on me when I was a kid. For money. That\'s how it was there"', { fans: 5, mgr: -3, aura: 3 }, 0, () => `Nobody moves. The press officer's making a noise like a kettle.

"There were nine of them behind a fence. We were ${numw(Math.max(6, age() - 9)).toLowerCase()}. I got twenty bucks. I bought ice cream for everybody." You shrug. "You asked."

You can feel it land. It's not the story she wanted. It's better, and it's gone, because now everybody's got it.

That night your phone lights up. Unknown number. *You could have asked me first.*`, { news: ['"They bet on us. We were kids"', () => tf('It was meant to be a routine first press conference. Then {last} told forty reporters about the men behind the fence in {home}, the shoebox, and the twenty he spent on ice cream. Nobody asked another question for some time.')], do: () => { S.tabk = 4; if (S.dbt) S.dbt.pub = 1; }, fact: 'You told the press that grown men bet on your street games when you were a child', why: 'You told it before she could' }]
]);

// ---------- the other bed ----------
SCN('p_cut', { n: 'The other bed', who: '', bg: 'bedroom', w: 'Tuesday 4 August, the training camp' }, () => `You come out of the shower and {room} is packing.

He's folding everything. He's folding *socks*. That's how you know.

You've shared a room for three weeks. You know what he sounds like when he dreams. He's twenty, he's been a pro since he was sixteen, and his phone's lying face down on the bed, buzzing, buzzing, and he isn't looking at it.

[{room}] "Eleven minutes," he says. "That's how long it took. He was nice about it. He had a fucking *box of tissues* on the table."

He holds up a shoe and looks for the other one.

[{room}] "My dad's telling people at work I'm starting on Saturday."`, [
  ['Help him pack', { mor: -2, team: 2 }, 0, `You don't say anything. You find the shoe. It's under your bed.

It takes twenty minutes to pack up four years. At the end he sits on the suitcase to close it, and he starts to laugh, and then it isn't laughing.

You sit down next to him. You look at the wall. There isn't one thing you can say that isn't an insult, so you don't.

[{room}] "Don't let them do this to you," he says at the door. "Be so good it'd be embarrassing."

There's a strip of pills on the night table. For the ankle, he told you once. He comes back for them, and he doesn't look at you while he does it.`, { do: () => { joinN('room', 'Shared a room with you in your first preseason and was let go. Has a bad ankle, a proud father, and pills he does not talk about.', 72); S.rmk = 'help'; }, fact: '{room} was let go in your first preseason. He came back into the room for his pills and did not look at you', msg: ['n_room', `on the train. a guy opposite is wearing your shirt. YOUR shirt. it's already in shops`], why: 'Four years in one suitcase' }],
  ['Go down the hall and tell the coach he\'s wrong', { mgr: -3, team: 4, aura: 3 }, 0, `[{coach}] "Close the door," says {coach}.

You say it. All of it. That {room} was first out every morning. That he's better than two guys who are staying. It comes out faster and faster and at the end you're out of breath.

{coach} lets you finish.

[{coach}] "Everything you've said is true," he says. "Sit down."

You sit.

[{coach}] "It was him or you."

You're still sitting there when he turns off the lamp.`, { do: () => { joinN('room', 'Shared a room with you in your first preseason. You went to the coach for him. You never told him what the coach answered.', 80); S.rmk = 'coach'; }, fact: 'You went to {coach} for {room}, and heard that it had been him or you', why: 'It was him or you' }],
  ['"What did he say about me?"', { mor: -4 }, 0, `You hear yourself say it. You can't get it back.

He stops folding.

[{room}] "He didn't mention you," {room} says. He says it politely. That's what's so bad.

He finds the shoe himself. He shakes your hand at the door like you've sold him something.

You've got the room to yourself now. You wanted that, a week ago. You lie there and you look at the other bed until it gets light.`, { do: () => { joinN('room', 'Shared a room with you in your first preseason and was let go. The last thing you asked him that day was about yourself.', 38); S.rmk = 'me'; }, fact: 'When {room} was cut you asked him what the coach had said about you', why: 'You asked about yourself' }]
]);

// ---------- the list ----------
SCN('p_list', { n: 'Twenty-five names', who: '', bg: 'dressing', w: 'Wednesday 12 August, 4 p.m.' }, () => `One page, one strip of tape. {coach} puts it up himself and walks off without turning round.

Nobody runs. Everybody gets there at the same time.

You start at the bottom. You've always started at the bottom. And then there it is, your number, your name, spelled right.

${S.ps?.up ? `There's a small cross next to yours, in pencil.

[{pal}] "He only does that with people he's going to use," {pal} says.` : S.con.role === 'Prospect' ? `[{pal}] "You're in," {pal} says. "Now comes the hard one. The other sheet's got eleven."` : `[{pal}] "Told you," says {pal}, who hasn't eaten since yesterday.`}

Two guys are still reading. They've been reading for a while now. It's not a long list.`, [
  ['Knock on his door. "What am I missing?"', { mgr: 6 }, 0, () => `He turns the laptop round without a word. It's you. Eleven clips, eleven different games, always the second after you've lost the ball.

[{coach}] "Here you walk," he says. "Here. Here you complain. Here you look at your boots." Click. "Here you run."

In the last one you win it back.

[{coach}] "I don't need you to be better," he says. "I need that one, every time. ${S.ps?.up ? `Do it Saturday and you keep the shirt.` : `Then we'll have a different talk.`}"`, { att: 'men', fact: '{coach} showed you eleven clips of what you do right after losing the ball', why: 'You asked, and he had eleven clips ready' }],
  ['Send a photo of it to everybody who ever drove you to training', { mor: 6, fans: 1 }, 2, () => `It's a long list too. A neighbour with a van. A bus driver. Two coaches, and one of them sells windows now, and he answers first, and he just writes your name. That's all. Your name.

[Mom] "I printed it," she writes. "I printed it BIG. The man in the shop asked me what it's for and I told him to mind his business and then I told him."`, { msg: [() => bfC().id, `THE LIST. you're on the LIST. I'm at work I just screamed. they think somebody died`], why: 'Everybody who ever drove you knows' }],
  [() => byT({ cocky: 'Take the pen and draw a line under your name', fire: 'Find {riv}\'s name. Then look at him' }, 'Say nothing. Go out and do one more hour'), { aura: 4, team: -1 }, 0, () => byT({ cocky: `You've got the pen for four seconds. {pal2} sees it. {pal2} screams.

By dinner it's the picture of the group chat. By breakfast the paper's gone. {kit} says he doesn't know anything about it.

It's framed. It's hanging in his kitchen, next to four others. You find that out three years later.`, fire: `He's two lines above you. He's already found yours. You look at each other over eleven people's heads for a long time.

[{riv}] "See you at ten," he says.

You're there at seven. So's he.` }, `The pitch is empty and the shadows are long. After ten minutes you hear another pair of boots on the path. Then a third.

Nobody talks. You line the balls up. Behind the glass on the first floor a light goes on, and it stays on till you're done.`), { why: 'The list is only the beginning' }]
]);

// ---------- the night before ----------
SCN('p_eve', { n: 'The night before', who: () => cr1(0)?.id || bfC().id, bg: 'dressing', w: 'The night before matchday one' }, () => `{kit} lets you in. He's not supposed to.

The dressing room's dark except for one long lamp over the lockers, and the shirts are already hanging there. Yours is there. {num}. ${onBack()}.

Five weeks. ${(z => z?.g ? `${numw(S.ps?.n || 1)} friendlies, ${z.g === 1 ? 'one goal' : numw(z.g).toLowerCase() + ' goals'}, and none of it counts.` : `Four friendlies, and none of it counts.`)(S.ps?.ss)} Tomorrow it counts.

Your phone lights up the bench. It's the group.

[{f1}] "you up," {f1} writes. "stupid question. ${S.vow?.k === 'goal' ? `remember. POINT` : S.vow?.k === 'room' ? `I already told people I got a room` : `if you don't pick up after the game I'm flying over there and beating your ass`}"
${cw2(`
[{f2}] "my uncle bet on you again," writes {f2}. "on you this time. progress"`)}

And right under it, from a number you haven't saved:

*Big day tomorrow. I never miss one. {Lend}.*`, [
  ['"Who gave you this number?"', { aura: 2, mor: -2 }, 0, () => `Three dots. They go away. They come back.

*You did,* he writes. *When you were {yr}. You just didn't know what it was for.*

You read it six times. You turn the phone off, all the way off, and you put it in somebody else's locker.

{Kit} is standing in the door with his coat on.

[{kit}] "Bad news?" he says.

"No."

[{kit}] "Okay," says {kit}. He's been here thirty-one years. He turns off the lamp.`, { do: () => { if (S.dbt) S.dbt.eve = 'ask'; }, fact: '{lend} wrote to you the night before your first match, and you never gave him your number', why: 'You never gave him your number' }],
  ['Block it. Text the group back', { mor: 4 }, 5, () => `Blocked. Deleted. It takes one second.

*tomorrow,* you write to the group. *wear something nice. there's cameras*

[{f1}] "bro I'm watching it in my drawers," {f1} writes.

You laugh out loud in an empty dressing room, and it comes back off the tiles, and for a second it sounds like there's a lot of you.`, { do: () => { if (S.dbt) S.dbt.eve = 'block'; }, why: 'One second, and he was gone. For now' }],
  ['Don\'t answer anybody. Sit there until your hands stop', { aura: 3, mgr: 1 }, 0, `They're shaking. You hadn't noticed. You put them flat on your knees and you look at them like they belong to somebody else.

It takes eleven minutes.

Then you get up, and you touch the shirt once, on the number, and you go to bed, and you sleep nine hours like a dead man.`, { fact: 'The night before your first match your hands shook for eleven minutes', why: 'You waited until they stopped' }]
]);
