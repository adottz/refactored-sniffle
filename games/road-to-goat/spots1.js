// Road to GOAT: what happens there. The big nights: tennis, races, courtside, shows, fights, concerts, red carpets.

// ---------- the door ----------
SCF('o_id', { n: 'Date of birth', bg: 'club', w: 'Half past midnight, on the wrong side of a rope' }, () => tf(`There's a rope, a door, and a man the size of the door.

[Doorman] "Date of birth," he says.

You give him one. It isn't yours. He looks at your face, and then over your shoulder at the bus stop. There's a poster on it, two metres high. It's you.

[Doorman] "You're {age}," he says. "It says so on the bus stop."`), () => [
  [`"Come on. Just tonight."`, { mor: -1 }, 0, `[Doorman] "I've got a mortgage," he says. "And I've got money on you Saturday. Go home."\n\nBehind you the whole queue's got its phones out. You wave. It's all you can think of.`, { do: () => oHot(16, 'You tried to get into a club and got sent home'), why: 'Not old enough' }],
  [`Sign something for his kid, and go`, { mor: 1, fans: 1 }, 0, `He's got a pen. He had it ready. It's for a girl called Vera, who's eight, and who apparently already knew you'd be stupid enough to try.`, { why: 'Not old enough, but no hard feelings', do: oLow }]
]);
SCF('o_21', { n: 'Twenty-one', bg: 'club', w: 'Midnight, at a door in the States' }, () => tf(`You play in front of eighty thousand people. You pay tax. You could be sent to war.

[Doorman] "Twenty-one," he says, and points at the sign. He's bored. He's said it eleven thousand times. "You're ${age()}."`), () => [
  [`"Do you know who I am?"`, { aura: -3 }, 0, `[Doorman] "No," he says.\n\nHe really doesn't. A guy behind you does, and he's filming, and he's laughing so hard that his phone's shaking.`, { do: () => oHot(34, 'You asked a doorman in the States if he knew who you were, and he didn\'t'), why: 'Never ask that question', rx: /who i am|know me/i }],
  [() => celMet('rap') ? `Ring {c_rap1}` : `Slip him two hundred`, () => celMet('rap') ? {} : { cash: -200 }, 0, () => celMet('rap') ? tf(`Four minutes later a side door opens and there's a hand in it, with four rings on it.

[${celN('rap')}] "He's with me, he drinks Coke, and if he drinks anything else I'll fire myself," says {c_rap1}.

You drink eleven Cokes. You're awake till Tuesday.`) : `He puts it in his pocket and looks at the sign again.\n\n[Doorman] "Still twenty-one," he says. "Thanks, though."`, { do: () => { if (celMet('rap')) { celSee('rap'); oLt(4); } else oHot(12, 'You tried to buy your way into a club'); } }],
  [`Go and eat instead`, { mor: 3 }, 0, () => tf(`You end up on a kerb with {ofd} at two in the morning, dressed for a room you never saw. ${oWn() ? '{ow1} gets sauce on the good shirt.' : 'You get sauce on the good shirt.'}

It's a better night than the one in there. That's what you tell everybody. It's nearly true.`), { do: () => { oLt(1.5); oLow(); }, rx: /eat|food|leave|walk/i }]
]);

// ---------- tennis ----------
OUT('o_ten1', 'tennis', { n: 'New balls', bg: 'tennis', w: 'Second row, first set' }, () => tf(`The rule is, you don't move while they're playing. Nobody told you. You've got a tray with two coffees on it, you're halfway along the row, and it's gone completely silent.

Fourteen thousand people are looking at you. So's the player. {c_ten1}'s bouncing the ball at the baseline, and she's stopped bouncing it.

[Umpire] "*When you're ready*, sir," says the loudspeaker.${oWn() ? `

{ow1}'s pretending not to know you.` : ''}`), () => [
  [`Bow, properly, with the tray`, { aura: 3, fame: 1 }, 0, () => tf(`The coffee slides. It doesn't go. There's a noise from fourteen thousand people like one big breath out, and then they clap.

{c_ten1} shakes her head. Then she serves an ace, down the middle, and on the way to the towel she looks up at your row.

[{c_ten}] "He's quieter than he looks," she says to the ball boy, and the microphone picks it up.`), { do: () => { celSee('ten'); oHot(18, 'You stopped a tennis match with two coffees, and bowed', 1); }, why: 'The clip\'s got four million views by the third set', rx: /bow|joke|wave|laugh/i }],
  [`Sit down on the stairs, right where you are`, { mor: 1 }, 0, () => tf(`You sit on concrete for nineteen minutes. An usher of about seventy sits down next to you. She's got a sweet for you. She says the last person who did that was a king, and he was ruder about it.`), { do: () => { celSee('ten'); oLow(); }, rx: /sit|stairs|down|quiet/i }],
  [`"Sorry! Sorry. Play on."`, { aura: -1 }, 0, () => tf(`It comes out much louder than you wanted. In four languages, on four channels, somebody says who you are and what you're not very good at.

After the match there's a note at your seat. *You're forgiven. It was 40-15 anyway. S.*`), { do: () => { celSee('ten'); S.cel.ten.note = 1; }, rx: /sorry|play/i }]
]);
OUT('o_ten2', 'tennis', { n: 'The tunnel under Court One', bg: 'tennis', w: 'An hour after the last ball', c: () => adult() || celMet('ten') }, () => tf(`Somebody with a headset takes you downstairs, because that's what they do with famous people: they move them about. And there's {c_ten1}, sitting on a box of water with one shoe off and ice on her foot. She lost. 7-6 in the third.

${celMet('ten') ? `[{c_ten}] "The coffee man," she says.` : `[{c_ten}] "They told me a footballer wants to meet me," she says. "Nobody asked me if I want to meet a footballer."`}

She doesn't say it unkindly. She says it like the time.`), () => [
  [`"I didn't ask either. I'll go."`, {}, 0, () => tf(`[{c_ten}] "No. Sit," she says, and moves the ice. "Everybody who's come in here has told me I was amazing. I lost. What did you see?"

You tell her: she stopped coming to the net after the double fault.

She looks at you for quite a while.

[{c_ten}] "Give me your phone," she says. She types a number in it. She saves herself as *net*.`), { do: () => { celSee('ten'); celJoin('ten', 58); }, who: 'n_cel_ten', why: 'You told her the truth when everybody else said "amazing"', fact: 'Signe Halvorsen gave you her number after losing. She saved herself as "net"', rx: /go|leave|didn'?t|ask/i }],
  [`Take the other shoe off as well. Yours.`, { mor: 2 }, 0, () => tf(`You've got nine toenails. You show her. It's not your best line, but it's true.

She laughs, once, like a cough. She's got eight. You sit there on two boxes of water and compare feet, two people with very good shoes and terrible feet, until somebody comes to tell her that her car's outside.

[{c_ten}] "Win on Saturday," she says. "One of us should."`), { do: () => { celSee('ten'); celJoin('ten', 62); }, who: 'n_cel_ten', why: 'You compared feet', fact: 'You and Signe Halvorsen compared toenails under Court One', rx: /shoe|foot|feet|toe|show/i }],
  [`"You were amazing out there."`, {}, 0, () => tf(`[{c_ten}] "Thank you," she says, exactly the way you say it to people. You know that voice. You use it every Saturday.

The woman with the headset takes you back upstairs.`), { do: () => celSee('ten'), rx: /amazing|great|good|well played/i }]
], );
OUT('o_ten3', 'tennis', { n: 'The big screen', bg: 'tennis', w: 'Between the second and the third set' }, () => tf(`They put you on the big screen. You find out because you look up at the score and there's a face on it with ham in its mouth.

It stays on you. It's still on you. There's a noise in the crowd${S.fame > 45 ? ', half of it for you, and half of it from people who support somebody else' : ', mostly people asking each other who that is'}.`), () => [
  [`Point at {ow1}`, { mor: 2 }, 0, () => tf(`The camera swings. {ow1} freezes, and then, very slowly, does a little wave like the Queen. That's the clip. Not you. Nobody remembers that you were even there. {ow1} gets recognised in a pharmacy the next day.`), { lk: () => !oWn() && 'You\'re on your own', do: () => trust(oW1()?.id, 5, 'You put them on the big screen'), rx: /point|friend|them|her|him/i }],
  [`Swallow. Slowly. Look into the lens.`, { aura: 3 }, 0, `Eleven thousand people watch you eat a piece of ham as if it's a decision. Somebody whistles. It's on the internet before the next serve, in black and white, with French music on it.`, { do: () => oHot(12, 'You ate a piece of ham on the big screen, very slowly', 1), rx: /swallow|eat|look|stare/i }],
  [`Hide behind the programme`, { mor: 1 }, 0, `The programme's got a photo of a tennis player on the front. So now there's a man in the second row with somebody else's face. It holds. People like it more than they'd have liked you.`, { do: oLow, rx: /hide|programme|duck|cover/i }]
]);

// ---------- racing ----------
OUT('o_race1', 'race', { n: 'Nine words', bg: 'paddock', w: 'In the garage, forty minutes before the start' }, () => tf(`They give you headphones the size of two loaves of bread. A car's in bits on the floor, and eleven people are putting it back together without talking.

{c_drv1}'s sitting on a tyre, eating a banana. He looks at you.

[{c_drv}] "Football," he says.

"Yes."

[{c_drv}] "Hm."

That might have been the interview.`), () => [
  [`Sit on the other tyre. Say nothing.`, { mor: 2 }, 0, () => tf(`You sit there for eleven minutes. He finishes the banana. He folds the skin, twice, like a letter, and puts it in a mechanic's pocket.

[{c_drv}] "Everybody talks before the start," he says. He stands up. "You're good."

That's four. He's used up half of today on you. He comes third, and when they ask him about his weekend he says: "Quiet. Nice."`), { do: () => { celSee('drv'); celJoin('drv', 62); }, who: 'n_cel_drv', fact: 'You sat next to Teemu Rautala for eleven minutes without saying anything. It made you friends', rx: /sit|nothing|quiet|silent/i }],
  [`"Are you scared?"`, {}, 0, () => tf(`The mechanics stop. Only for a second. You don't ask that in here, apparently.

[{c_drv}] "Are you?" he says. "Before a penalty?"

"Yes."

[{c_drv}] "But you hit it."

"Yes."

[{c_drv}] "Then you know," he says, and he puts his helmet on, and that's the end of him for two hours.`), { do: () => { celSee('drv'); celJoin('drv', 56); }, who: 'n_cel_drv', rx: /scared|afraid|fear|nervous/i }],
  [`"Can I have a go?"`, { aura: 1 }, 0, () => tf(`It's the first time anybody's seen him laugh this season. A man with a camera drops it.

They let you sit in it. You get in. You don't get out. It takes four mechanics, a spanner and {c_drv1}'s banana hand to get a footballer's thighs out of a racing car, and it's all on film.`), { do: () => { celSee('drv'); oHot(22, 'You got stuck in a racing car, and four mechanics had to pull you out', 1); }, why: 'Your thighs are trending', rx: /drive|go|try|sit in/i }]
]);
OUT('o_race2', 'race', { n: 'The boat next to the track', bg: 'boat', w: 'Lap thirty-one', c: () => adult(), ct: ['mco', 'mia', 'dxb'] }, () => tf(`Nobody on this boat's watching the race. There's a man asleep. There's a woman on the phone selling a building. There's a waiter with oysters, and a guy in a white suit who's come straight at you.

[Man in white] "I've got a coin," he says. "Not *a* coin. A *coin*. Digital. We put your face on it. You post it once. Four hundred thousand, tonight, in anything you like."

He's got very good teeth. They're all the same tooth.`), () => [
  [`"Send it to my agent."`, { aura: 1 }, 0, () => tf(`[Man in white] "Agents slow things down," he says.

"That's what I pay ${ch('agent') ? 'for' : 'nobody for, and I still know that'}."

He goes and finds a tennis player instead. Four months later the coin's worth nothing, and the tennis player's apologising on a sofa with a lawyer next to him.`), { why: 'Four hundred thousand, and you said no', rx: /agent|no|lawyer|send/i }],
  [`Post it. It's four hundred grand.`, { cash: 4e5, aura: -4 }, 0, `It takes nine seconds. The money's there before the chequered flag.\n\nBy Wednesday it's gone up eleven times. By Friday there's a man in your messages who put his daughter's school money in it because of your face.`, { do: () => { oHot(58, 'You sold a digital coin to your fans, and it was worthless by Friday'); aud('casual', -8, 'People lost money because of a post of yours'); aud('brand', -10, 'The coin'); storm('flex', { q: '', t: 'You sold your fans a coin that was worthless by Friday', h: 48 }); later('o_coin', 3); }, why: 'Somebody paid for it, and it wasn\'t you', rx: /post|yes|deal|money|do it|sure/i }],
  [`"How many people lose their money?"`, { mor: 1 }, 0, `He keeps the smile on. It just stops being attached to anything.\n\n[Man in white] "It's a *community*," he says.\n\nYou go up to the top deck. From there you can see about four seconds of the race every minute and a half. They're a good four seconds.`, { rx: /lose|scam|fake|how many|who pays/i }]
]);
SCF('o_coin', { n: 'School money', bg: 'phone', w: 'A message you\'ve read four times', nx: 1 }, () => `It's from a man called Wim. He drives a school bus. There's a photo of a girl of about ten in your shirt.\n\n*I'm not angry,* it says. *I'd just like to understand if you knew.*`, () => [
  [`Pay him back. Pay all of them back.`, { mor: 4 }, 0, () => tf(`It takes your bank eleven days and one lawyer who sighs a lot. Two thousand three hundred people. It costs more than you got.

Wim writes back: *Thank you. She's allowed to wear the shirt again.*`), { do: () => { S.cash = Math.max(0, S.cash - Math.min(S.cash * .5, 52e4)); aud('casual', 14, 'You paid them all back'); aud('press', 8); aud('brand', 6); aud('online', 7); }, fact: 'You paid back every fan who lost money on the coin', lk: () => S.cash < 2e5 && 'You haven\'t got it any more', rx: /pay|refund|give|back/i }],
  [`"I didn't know. I should've asked."`, { mor: -2 }, 0, `It's true. It's not enough, and he's too polite to say so. *OK,* he writes. *Thank you for answering.*\n\nYou see a school bus on the way to training. You see one every day now.`, { do: () => aud('casual', 2), rx: /sorry|didn'?t|know|asked/i }],
  [`Leave it unanswered`, { mor: -4 }, 0, `It stays there, at the top, because you can't make yourself delete it. After a week it says *seen* under it. He knows, then.`, { do: () => aud('casual', -4, 'You never answered the people who lost money'), rx: /ignore|leave|nothing|delete/i }]
]);
OUT('o_race3', 'race', { n: 'Waving the flag', bg: 'paddock', w: 'On a small metal balcony, one lap to go', c: () => S.fame > 40 }, () => tf(`They've given you the flag. It's heavier than you'd think. There's a small man next to you called Aldo whose entire job is telling people when to wave it.

[Aldo] "Not before," he says. "In 1998 somebody waved it before."

He doesn't say what happened in 1998. He just looks at the track.`), () => [
  [`Wait for Aldo`, { aura: 2, fame: 1 }, 0, `They come round the last corner like something being torn. Aldo's hand comes down on your arm. *Now.*\n\nYou wave it. It goes through your whole body. You've scored goals that felt like less. Aldo pats you, twice, on the back, and he's already folding it.`, { do: () => oHot(10, 'You waved the chequered flag', 1), rx: /wait|aldo|listen/i }],
  [`Wave it like you've just scored`, { aura: 3, fans: 1 }, 0, `You do the whole thing: both arms, up on the rail, screaming. The winner sees you before he sees the line. He says on the radio, very calmly: "There's a crazy man on the balcony."\n\n[Aldo] "It was the right lap," says Aldo. "It's the only nice thing I can say."`, { do: () => { oHot(18, 'You climbed on the rail with the chequered flag and screamed', 1); }, rx: /wave|scream|shout|crazy|celebrate/i }]
]);

// ---------- courtside ----------
OUT('o_hoop1', 'hoops', { n: 'Keep your feet in', bg: 'courtside', w: 'Second quarter, close enough to smell the shoes' }, () => tf(`A man of two metres eleven's coming straight at you. He's chasing a loose ball, and he isn't going to stop, because you can't stop that much person.

You've got a drink in one hand${oWn() ? ` and {ow1} on the other side` : ''}.`), () => [
  [`Catch him`, { aura: 3 }, 0, () => tf(`You catch him. It's like catching a wardrobe. You go over backwards, chair and all, and the two of you end up on the floor with somebody's nachos.

[{c_bal}] "You good?" he says, on top of you.

"I play Saturday," you say, from underneath.

[{c_bal}] "Not *under* somebody, I hope," says {c_bal1}, and pulls you up with one hand like a coat. He finds you after the game. He wants your shirt. He's never had to ask anybody for one before.`), { do: () => { celSee('bal'); celJoin('bal', 60); oHot(20, 'Two metres eleven of basketball player landed on you, and you caught him', 1); if (chance(.12)) { bump('fit', -9); } else bump('fit', -2); }, who: 'n_cel_bal', fact: 'Malik Oyelaran landed on you courtside, and you caught him', rx: /catch|hold|hug|arms/i }],
  [`Save the drink`, { mor: 2 }, 0, `You lift it over your head with one arm and lean out of the way. He goes past you into the third row like a bus. Not one drop. The whole block stands up, for you, not for him.\n\nThe next day it's got music on it. *Priorities.*`, { do: () => { celSee('bal'); oHot(14, 'You saved your drink and let a basketball player go past into row three', 1); }, rx: /drink|save|dodge|lean/i }],
  [`Dive on {ow1}`, { mor: 2 }, 0, () => tf(`You don't think about it. You're across {ow1} before he lands. He takes your shoe with him.

Nobody says anything for a second. Then {ow1}'s voice, from somewhere under your arm: "I had a *whole hot dog*."`), { lk: () => !oWn() && 'You came alone', do: () => { trust(oW1()?.id, 9, 'You threw yourself on top of them when a giant came flying'); oHot(16, `You threw yourself in front of ${tf('{ow1}')} when a basketball player came flying`, 1); }, rx: /dive|protect|cover|jump/i }]
]);
OUT('o_hoop2', 'hoops', { n: 'The kiss cam', bg: 'courtside', w: 'Time-out, third quarter', c: () => adult() && oWn() > 0, wt: 1.3 }, () => { const D = oD(); return tf(D ? `There's a pink heart on the big screen, and inside it there's you, and next to you there's {odt}.

Eighteen thousand people are going "ooooh". {Ods}'s stopped chewing.${oD2().length > 1 ? `

On your other side, {od2}'s stopped chewing as well.` : ''}` : `There's a pink heart on the big screen, and in it there's you and {ow1}.

Eighteen thousand people are going "ooooh". {ow1} looks at the screen, then at you.

"Bro," says {ow1}. "No. *No.* My mother watches this."`); }, () => oD() ? [
  [() => `Look at {odt} first. Ask.`, { mor: 4 }, 0, () => tf(`You raise your eyebrows. {Ods} looks at the screen, looks at you, takes hold of your face with mustard on {odp} thumb, and does it for you.

It's a good one. It's got eighteen thousand witnesses. You come up with mustard on your ear, and the noise is ridiculous.`), { do: () => { trust(oD().id, 7, 'You kissed on a screen the size of a house'); if (oD().rl) { oD().rl.a = clamp(oD().rl.a + 8, 0, 100); oD().rl.kn = 1; } oHot(36, `You kissed ${tf('{odt}')} on the big screen in front of eighteen thousand people`, 0); if (typeof rlPub === 'function') rlPub(oD(), 3); }, why: 'Everybody knows now', rx: /ask|kiss|look|yes/i }],
  [`Kiss the mascot`, { aura: 2 }, 0, () => tf(`There's a man-sized raccoon next to you. You go for it. The place falls down.

{odt} laughs with everybody else. Then, when the screen's gone back to the score: "So I'm less than a raccoon. Good to know." ${isHer(oD()) ? 'She' : 'He'}'s joking. You check. You're nearly sure.`), { do: () => { trust(oD().id, -2, 'You kissed a raccoon instead'); if (oD().rl) oD().rl.f = clamp((oD().rl.f || 0) + 6, 0, 100); oHot(12, 'You were on the kiss cam, and you kissed the mascot', 1); }, rx: /mascot|raccoon|joke/i }],
  [`Hand over the camera. Shake your head.`, {}, 0, () => tf(`You put your palm up. The screen goes to somebody else, two pensioners, who go for it like it's 1962.

{odt} watches them.

"Is it the screen," {ods} says, "or is it me?"`), { do: () => { trust(oD().id, -5, 'You put your hand over the camera so nobody would see you together'); if (oD().rl) oD().rl.f = clamp((oD().rl.f || 0) + 12, 0, 100); oHot(14, 'You blocked the kiss cam', 0); }, why: 'You didn\'t want to be seen together', rx: /no|hand|hide|shake|block/i }]
] : [
  [`On the forehead. For the mother.`, { mor: 4, fans: 1 }, 0, () => tf(`You take {ow1}'s head in both hands and plant one in the middle. Eighteen thousand people lose their minds.

{ow1}'s phone goes. It's a voice message. You can hear it from where you are. It's just a woman laughing, for forty seconds.`), { do: () => { trust(oW1().id, 6, 'The kiss cam'); oHot(12, `You were on the kiss cam with ${tf('{ow1}')}, and you went for the forehead`, 1); }, rx: /forehead|kiss|yes/i }],
  [`Fall off your chair`, { mor: 2 }, 0, `You go down like you've been shot. You've had practice; it's your job. The referee, who's standing right there, blows his whistle and gives you a technical.`, { do: () => oHot(9, 'You got a technical foul at a basketball game. You weren\'t playing', 1) }]
]);

// ---------- fashion ----------
OUT('o_fash1', 'fashion', { n: 'Row one', bg: 'runway', w: 'Eleven minutes, if you\'re lucky' }, () => tf(`Your chair's got your name on it. The chair next to it's got a man of seventy-one on it, no socks, asleep. You think he's asleep.

[{c_des}] "The hem," he says, with his eyes shut. "The third one. Terrible. I made it."

It's {c_des}. It's his show. He's sitting in the audience of his own show.`), () => [
  [`"Then why's it in?"`, { aura: 1 }, 0, () => tf(`[{c_des}] "So I can sit here and suffer," he says. He opens one eye. It goes down you and up you again, slowly, like a man reading a bill. "${(z => z > 6.9 ? 'You dressed yourself?' : 'Who did this to you?')(fitScore(plO(S.o.id), S.o.fit, 0))}"

He takes your sleeve between two fingers. He turns it a centimetre. You swear to God it's better.

[{c_des}] "Come to the studio," he says. "Bring the shoulders."`), { do: () => { celSee('des'); celJoin('des', 58); S.stx = clamp((S.stx || 0) + 1, -3, 10); }, who: 'n_cel_des', fact: 'Corso Belfiore fixed your sleeve by one centimetre and told you to bring your shoulders to his studio', rx: /why|then|ask/i }],
  [`Clap for the third one. Loudly.`, { mor: 2 }, 0, () => tf(`You're the only person in the room clapping. Four hundred people turn round. In fashion you don't clap till the end. Nobody told you.

And then, because you're famous and they don't know any better, eleven others start as well.

[{c_des}] "Barbarians," says {c_des1}, delighted. The hem sells out in two days.`), { do: () => { celSee('des'); oHot(12, 'You clapped in the middle of a fashion show, and half the room joined in', 1); acAct('fitx', { sure: 1 }); }, rx: /clap|cheer/i }],
  [`Tell him you don't understand any of it`, { mor: 1 }, 0, () => tf(`[{c_des}] "Good," he says. "I don't understand football. A man runs, he falls, he cries. It's the same thing. It's just trousers."

You talk for the rest of the show about your mothers. His had a sewing machine in the kitchen. He's still got it. He won't let anybody dust it.`), { do: () => { celSee('des'); celJoin('des', 64); }, who: 'n_cel_des', fact: 'Corso Belfiore and you talked about your mothers through his whole show', rx: /understand|honest|don'?t|truth/i }]
]);
OUT('o_fash2', 'fashion', { n: 'Can you walk?', bg: 'runway', w: 'Behind the curtain, six minutes before', c: () => S.fame > 52 || celMet('des') }, () => tf(`Somebody's gone home with food poisoning. There's a rail with one outfit on it, and it's your size. There's a woman with eleven pins in her mouth.

[Woman with pins] "Can you walk?" she says round them.

You've got a hundred and ten caps' worth of opinions about how you run. Nobody's ever asked you about walking.`), () => [
  [`"Show me where."`, {}, 0, () => tf(S.dyr ? `Forty metres. White light. You can't see a single face, only knees. You do what you do when you walk up for a penalty: slow, ugly, don't look at anybody.

At the end there's a wall of cameras going off like rain on a tin roof. You stop. You count to two. You turn.

[Woman with pins] "*Again tomorrow,*" she says when you come back. She's taken the pins out to say it.` : `You're fine for thirty-eight metres. At thirty-nine there's a cable.

You don't fall. It'd have been better if you'd fallen. You do a kind of a skip, with the arms, like somebody's grandfather getting off a bus, and six hundred cameras get it from six hundred sides.`), { do: () => { S.dyr = chance(clamp(.45 + S.aura / 180, .3, .9)) ? 1 : 0; if (S.dyr) { bump('aura', 6); bump('fame', 2); aud('brand', 9, 'You walked in a fashion show'); S.stx = clamp((S.stx || 0) + 2, -3, 10); oHot(16, 'You walked in a fashion show, and you were good', 1); } else { bump('aura', -3); bump('fame', 2); aud('online', 4); oHot(26, 'You tripped over a cable on a catwalk', 1); } }, why: () => S.dyr ? 'You walked, and it worked' : 'There was a cable', rx: /yes|show|walk|sure|do it|let'?s/i }],
  [`"I've got a match on Saturday. No."`, { mgr: 1 }, 0, `She looks at your legs, sadly, like somebody looking at a good piece of cloth that belongs to somebody else. "What a waste," she says, and goes to find a waiter.\n\nThe waiter's brilliant. He's in Vogue in March.`, { rx: /no|match|can'?t/i }]
]);
SCF('o_deal', { n: 'They like how you stand', bg: 'lawyer', w: 'Your agent, with a folder', who: 'agent', nx: 1, c: () => !!ch('agent') }, () => { const f = Math.round(clamp(6e4 + S.fame * S.fame * 55, 6e4, 9e5) / 1e4) * 1e4; S.dlx = f; return tf(`{Agent} puts a folder on the table, and then a second one on top.

[{Agent}] "Fashion house. Three photo days, one party, their jacket when you walk into the ground. ${eur(f)}," says {agent}. "They don't want the footballer. They said that twice. They like how you *stand*."`); }, () => [
  [`"Done."`, {}, 6, () => tf(`[{Agent}] "You didn't ask what the jacket looks like," says {agent}.

You look at the second page.

It's got feathers on it. Not many. But they're feathers.`), { do: () => { S.cash += S.dlx || 1e5; aud('brand', 10, 'You signed with a fashion house'); aud('ultra', -3, 'Feathers'); bump('aura', 4); acAct('con', { x: 'fashion house' }); }, why: 'You signed. There are feathers', fact: 'You signed with a fashion house. The jacket has feathers on it', rx: /done|yes|deal|sign/i }],
  [`"Twice that, or no feathers."`, {}, 3, () => tf(S.dyr ? `They cry a bit, in Italian, and then they pay it. *And* they take the feathers off. {Agent} doesn't say well done. {Agent} just orders the good wine.` : `They think about it over the weekend. Then they sign a Brazilian. He's got shoulders like a coat hanger, and he never asked about the feathers.`), { do: () => { S.dyr = chance(.45 + (S.stx || 0) * .03) ? 1 : 0; if (S.dyr) { S.cash += (S.dlx || 1e5) * 2; aud('brand', 7, 'You made a fashion house pay double'); bump('aura', 4); } }, why: () => S.dyr ? 'Double, and no feathers' : 'They signed somebody else', rx: /twice|double|more|no feathers/i }],
  [`"I'm a footballer. Tell them thanks."`, { mgr: 1 }, -2, () => tf(`{Agent} closes the folder. It takes a while. There's a lot of money in it.

[{Agent}] "You can be two things," says {agent}. "Everybody you've got a poster of was two things."`), { do: () => aud('ultra', 3, 'You turned down the catwalk'), rx: /no|football|thanks|pass/i }]
]);

// ---------- the gala ----------
OUT('o_gala', 'gala', { n: 'The staircase', bg: 'carpet', w: 'First Monday in May, forty-one steps', cd: 300 }, () => tf(`There are forty-one steps. There's a woman at the bottom with a list, and a woman halfway up with a comb. On each side there are two hundred photographers, and they've all got the same word in their mouths, and it's your name, in eleven versions. None of them's right.

At step nineteen {c_old}'s standing still. She's eighty-one. She's wearing something with a train as long as a bus, and she's out of breath, and she'd rather die than say so.`), () => [
  [`Give her your arm, and say it's *you* who's nervous`, { aura: 5, fame: 2, mor: 3 }, 0, () => tf(`[{c_old}] "You're a terrible liar," she says, and takes the arm.

It takes you four minutes to do twenty-two steps. Nobody's ever taken so long. She tells you, without moving her lips, which of the people above you owe her money.

That's the picture. Not the jacket, not the stairs. An old woman laughing, and your arm.`), { do: () => { celSee('old'); celJoin('old', 72); oHot(24, 'You walked Odile Brancourt up the stairs at the museum gala', 1); aud('casual', 9, 'You gave her your arm'); aud('online', 7); }, who: 'n_cel_old', fact: 'You walked Odile Brancourt, 81, up the stairs of the museum gala. She told you who owed her money', rx: /arm|help|nervous|hand/i }],
  [`Stop next to her. Block the cameras.`, { aura: 2 }, 0, () => tf(`You've got a back like a door. You stand in front of her and fiddle with your cuff for a full minute, until she's got her breath.

[{c_old}] "Which one are you?" she says from behind you.

"The footballer."

[{c_old}] "There's one every year," she says. "You're the first one who's been useful."`), { do: () => { celSee('old'); celJoin('old', 68); }, who: 'n_cel_old', rx: /block|stand|cameras|wait/i }],
  [`Run up the stairs, two at a time`, { aura: 1, fame: 2 }, 0, `You get to the top before anybody's got you in focus. There's a noise from the photographers like air going out of something.\n\nIt becomes a thing. *The {last}.* By Thursday kids are doing it on the steps of the library.`, { do: () => oHot(15, 'You ran up the stairs at the museum gala', 1), rx: /run|fast|sprint|two at a time/i }]
]);

// ---------- fight night ----------
OUT('o_fight1', 'fight', { n: 'Ringside', bg: 'ring', w: 'Round seven' }, () => tf(`On television it's a sport. From here it's a sound. It's like somebody dropping wet towels on a kitchen floor, over and over.

There's a drop of blood on your ${FITS[S.o.fit].f > 2 ? 'shirt front' : 'shoe'}. It isn't yours. {c_box1}'s in the corner right above you with one eye shut, and he's looking down, straight at you, while they work on it.

[{c_box}] "How bad's it look?" he says.`), () => [
  [`"Bad. He's dropping his left, though."`, { aura: 2 }, 0, () => tf(`[{c_box}] "Say that again."

"When he throws the right. The left goes down here."

The bell goes. It takes {c_box1} forty seconds. The left goes down, and then the rest of the man goes down after it.

At two in the morning there's a knock at your hotel door. It's him, with a face like a map and two burgers. "You're my cousin now," he says. "That's just how it works."`), { do: () => { celSee('box'); celJoin('box', 70); oHot(18, 'A boxer asked you for advice in the seventh round, and it worked', 1); }, who: 'n_cel_box', fact: 'You told Dre "Church" Whitlock that the other man was dropping his left. He won in the eighth. You\'re cousins now', rx: /left|drop|bad|hands/i }],
  [`"You look beautiful."`, { mor: 2 }, 0, () => tf(`He laughs. It hurts him. The whole corner looks at you as if you'd thrown something in the ring.

He wins on points, by nothing, by a hair. In the interview, with a towel on his head: "Some soccer player told me I was beautiful. So shout out to him."`), { do: () => { celSee('box'); celJoin('box', 60); oHot(12, 'You told a bleeding boxer that he looked beautiful', 1); }, who: 'n_cel_box', rx: /beautiful|good|fine|great/i }],
  [`Look at the floor`, { mor: -2 }, 0, `You look at your shoes. You've seen men break their legs, and you went on playing. This is different. Nobody here's surprised by it.\n\nYou don't sleep much. It's the sound.`, { do: oLow, rx: /floor|away|leave|nothing/i }]
]);
OUT('o_fight2', 'fight', { n: 'Two rows behind you', bg: 'ring', w: 'Between the undercard and the main event', c: () => adult() && S.fame > 25 && !!rivalOf(S.club) }, () => tf(`He's had about nine. He's wearing ${rivalOf(S.club)}'s scarf, at a boxing match, indoors.

[Man with a scarf] "Oi. OI. ${last()}. Your *mother*—"

He finishes the sentence. It's not a very original sentence. But it's got your mother in it${oWn() ? `, and {ow1}'s already standing up` : ''}, and there are about sixty phones up.`), () => [
  [`Turn round and hit him`, { aura: 3, fame: 1 }, 0, `It isn't like in the ring. It's quick and stupid, and you get him on the ear. Your hand hurts more than his ear does.\n\nSecurity's got you by the belt before you've worked out if it felt good. For about one second, it did.`, { do: () => { oHot(74, 'You hit a man at a boxing match'); aud('ultra', 7, 'He had the other lot\'s scarf on'); aud('boss', -14, 'You hit somebody in public'); aud('brand', -16, 'You hit somebody in public'); aud('casual', -7); bump('mgr', -7); oPay(6e3); if (ch('mom')) later('o_mitt', 1); storm('leak', { t: 'You hit a man at a boxing match', h: 62 }); }, why: 'Sixty phones. All of them were filming', rx: /hit|punch|swing|fight|slap/i }],
  [`"She says hi. She remembers you."`, { aura: 5, mor: 3 }, 0, `There's half a second of nothing. Then the whole block goes up. People are holding on to each other. The man's own friend has got his head in his hands.\n\nHe sits down. He takes the scarf off, slowly, and puts it in his pocket. It's the loudest cheer of the night, and there's a world title on after it.`, { do: () => { oHot(24, 'A man shouted about your mother at the boxing, and you told him she remembered him', 1); aud('ultra', 9, 'The line about your mother'); aud('online', 9); aud('rival', 8); }, msg: ['mom', 'I remember WHO? Who is this man? I don\'t know this man. Why am I on the internet?'], rx: /says hi|remember|joke|mother|mom/i }],
  [`Hold {ow1} back`, {}, 0, () => tf(`It takes both arms. {ow1}'s feet are off the ground.

"He's nobody," you're saying into {ow1}'s ear. "He's nobody, he's nobody, he goes home to nothing."

You're not sure who you're saying it to. After a minute {ow1} says: "OK. Put me down. People are looking at my socks."`), { lk: () => !oCr().length && 'Nobody\'s with you', do: () => { trust(oCr()[0].id, 7, 'You held them back at the boxing'); aud('boss', 3, 'You walked away from it'); aud('press', 4); }, rx: /hold|back|calm|stop|away/i }]
]);
SCF('o_mitt', { n: 'On the kitchen table', who: 'mom', bg: 'kitchen', w: 'The next day, on the phone', nx: 1, c: () => !!ch('mom') }, () => tf(`She doesn't start with hello.

[Mom] "I saw it," she says. "Everybody at work saw it. Twice. In slow motion."

There's a tap running. She turns it off.

[Mom] "What did he say?"

You don't want to tell her.

[Mom] "What did he say about me?"`), () => [
  [`Tell her`, {}, 4, () => tf(`You say it. It's quieter in your mouth than it was in his.

She thinks about it.

[Mom] "That's all?" she says. "I've had worse than that at the *bus stop*. Mi amor, if you hit everybody who says that about me you'll have no hands left, and then what do we eat?"`), { rx: /tell|say|truth/i }],
  [`"Something I didn't like."`, {}, 1, `[Mom] "Then you've got it from your father," she says. She doesn't say if that's good.\n\nShe turns the tap on again. It's how you know you're forgiven. Not completely. About a tap's worth.`, { rx: /nothing|didn'?t|something/i }]
]);

// ---------- concerts ----------
OUT('o_gig1', 'gig', { n: 'Come up here', bg: 'stage', w: 'Halfway through the big one', c: () => S.fame > 22 }, () => { const k = /rap/.test(plN(plO(S.o.id))) || plN(plO(S.o.id)).includes(celN('rap')) ? 'rap' : 'sing'; S.gk = k; return tf(k === 'rap' ? `The beat stops. Fourteen thousand people go on for one line without it, and then they stop as well.

[{c_rap}] "Hold on. Hold on. Champ. Is that… lights. LIGHTS. Put the light on him," says {c_rap1}, and there's a white circle, and you're in it. "Get up here."` : `The band stops. She's standing at the front with her hand over her eyes like somebody looking for a boat.

[{c_sing}] "Mira quién está ahí," says {c_sing1} into the microphone. "¡No! Don't hide. I SEE you. Somebody push him."

Somebody pushes you.`); }, () => [
  [`Get up there and dance`, { aura: 2, fame: 2 }, 0, () => tf(S.dyr ? `You're not good. But you're not *bad*, and you're not ashamed, and that turns out to be the whole trick. By the second chorus there's fourteen thousand people doing what your feet are doing.

[{c_${S.gk}}] "OK!" ${S.gk === 'rap' ? 'he' : 'she'}'s shouting. "OK! He can MOVE!"` : `You start on the wrong beat. You notice. You try to get on to the right one, and it's like trying to get on a moving bus.

Fourteen thousand people love you for it, the way you love a dog in a jumper.`), { do: () => { celSee(S.gk); celJoin(S.gk, 60); S.dyr = chance(.5 + S.aura / 300) ? 1 : 0; if (S.dyr) bump('aura', 3); oHot(S.dyr ? 18 : 24, S.dyr ? 'You danced on stage in front of fourteen thousand people, and you could do it' : 'You danced on stage in front of fourteen thousand people, on the wrong beat', 1); }, why: () => S.dyr ? 'You can dance' : 'You can\'t dance', rx: /dance|get up|go up|yes/i }],
  [`Take the microphone`, { aura: 1 }, 0, () => tf(`It's heavier than you think. Everything you say comes back at you half a second later from the other end of the building.

You've got nothing. You've got absolutely nothing. So you say the name of your street.

There's a silence. And then, right up at the back, under the roof, four people go *mental*.`), { do: () => { celSee(S.gk); celJoin(S.gk, 64); aud('casual', 4, 'You shouted out your street'); oHot(14, 'You took the microphone and shouted out your old street', 1); }, fact: 'You got pulled on stage and all you could think of was the name of your street', rx: /mic|sing|say|speak/i }],
  [`Shake your head. Point at your legs. Match on Saturday.`, { mgr: 1 }, 0, () => tf(`They boo you. It's a friendly boo.

[{c_${S.gk}}] "He's got WORK," ${S.gk === 'rap' ? 'says {c_rap1}. "Respect. I haven\'t had a job since I was nineteen."' : 'says {c_sing1}. "Look at him. My mother would *love* him."'}

The light goes away. It's very dark afterwards, and people you can't see keep patting you on the back.`), { do: () => celSee(S.gk), rx: /no|legs|match|sit/i }]
]);
OUT('o_gig2', 'gig', { n: 'The corridor with the fruit', bg: 'backroom', w: 'Backstage, twenty to one', c: () => adult() }, () => { const k = plN(plO(S.o.id)).includes(celN('rap')) ? 'rap' : 'sing'; S.gk = k; return tf(k === 'rap' ? `Backstage there's a bowl of fruit nobody's allowed to touch and eleven men who all say they're the manager. {c_rap1}'s on the floor with his back against a flight case. He's got a bag of peas on his knee.

[{c_rap}] "Tore it in Denver," he says. "I jump off that thing every night on one leg. Don't tell them. If I stop, sixty people go home." He looks at your knees. "Who fixes yours?"` : `Backstage there's a bowl of fruit nobody's allowed to touch. {c_sing1}'s got her shoes in her hand and an old woman's doing something to her hair that looks like it hurts.

[{c_sing}] "Mami, this is the football one," she says.

The old woman looks at you in the mirror. She's got four pins in her mouth. She says something in Spanish that's got the word *flaco* in it, and points at a plate with a cloth over it.`); }, () => S.gk === 'rap' ? [
  [`Give him your physio's number`, { mor: 1 }, 0, () => tf(`He types it with one thumb. Then he looks at you for a while.

[{c_rap}] "People give me a lot of stuff back here, champ," he says. "Mostly it's stuff I've got to give back."

He knows your name now. You can tell, because he's stopped calling you champ about halfway through the sentence.`), { do: () => { celSee('rap'); celJoin('rap', 68); }, who: 'n_cel_rap', fact: 'Tremont Ace jumps off the stage every night on a torn knee. You gave him your physio', rx: /physio|number|help|doctor/i }],
  [`"Stop jumping."`, { aura: 1 }, 0, () => tf(`[{c_rap}] "You going to stop tackling?"

"No."

[{c_rap}] "Right," he says, and moves the peas. You sit down next to him. Somebody brings two bottles of water. That's the after-party. That's what it actually looks like.`), { do: () => { celSee('rap'); celJoin('rap', 62); }, who: 'n_cel_rap', rx: /stop|rest|jump/i }]
] : [
  [`Eat. All of it.`, { mor: 4 }, 0, () => tf(`It's rice and beans and something that's been in a pot since the morning. You've had two Michelin stars this year, and they can go and lie down.

The old woman watches every forkful.

[{c_sing}] "You passed," says {c_sing1} when the plate's empty. "Last week an actor said he doesn't do *carbs*. She's still talking about him."`), { do: () => { celSee('sing'); celJoin('sing', 70); }, who: 'n_cel_sing', fact: 'Reina Caldero\'s mother fed you backstage, and you ate all of it', rx: /eat|food|plate|yes/i }],
  [`"You were better on the slow one."`, { aura: 1 }, 0, () => tf(`The pins stop.

[{c_sing}] "Say that again," she says.

"The slow one. You weren't doing anything with your arms. It was better."

She looks at her mother. Her mother shrugs, the kind of shrug that's been saying it for eleven years.

[{c_sing}] "I hate you," says {c_sing1}. "Give me your number."`), { do: () => { celSee('sing'); celJoin('sing', 64); }, who: 'n_cel_sing', fact: 'You told Reina Caldero that the slow one was better. Her mother agreed', rx: /better|slow|honest|truth/i }]
]);

// ---------- red carpets ----------
OUT('o_film1', 'film', { n: 'Seven minutes of clapping', bg: 'carpet', w: 'In a cinema, in the dark, two hours in' }, () => tf(`It's a film about a man and a horse. The horse dies. It's been dying since quarter past eight.

On your left there's {c_act1}, who's *in* it. He's crying. On your right ${oWn() ? `{ow1}'s asleep, with {ow1}'s mouth open` : 'there\'s an ambassador, asleep'}. The lights come up, and two thousand people stand and clap, and they don't stop. Four minutes. Five.

[{c_act}] "Was it good?" says {c_act1} out of the corner of his mouth, bowing. "I can never tell. Be honest."`), () => [
  [`"The horse was amazing."`, { aura: 2 }, 0, () => tf(`He looks at you. He goes on clapping. His shoulders start.

[{c_act}] "The horse was a *nightmare*," he says. "He bit me. That's not my hand in the last scene."

He laughs till he has to sit down. In the papers it says he was overcome with emotion.`), { do: () => { celSee('act'); celJoin('act', 66); }, who: 'n_cel_act', fact: 'You told Jonah Prewitt the horse was amazing. It bit him', rx: /horse/i }],
  [`"I cried."`, { mor: 1 }, 0, () => tf(`[{c_act}] "Really?" he says. His eyes go wet again. "Really? Where?"

You didn't cry. Now you've got to pick a scene. You pick the one with the bridge. There wasn't a bridge. He nods for a long time.

[{c_act}] "They cut the bridge," he says. "How did you *know*?"`), { do: () => { celSee('act'); }, rx: /cried|cry|good|great|loved/i }],
  [`"It's forty minutes too long."`, {}, 0, () => tf(`Two thousand people clapping. Him, not clapping.

[{c_act}] "Thank you," says {c_act1}. "*Thank* you. I've been saying it for a year." He turns to the man on his other side, who's the director. "HE says it's too long."

The director looks at you the way the horse must've looked at Jonah.`), { do: () => { celSee('act'); celJoin('act', 60); oHot(14, 'You told a film director at his own premiere that it was forty minutes too long', 0); }, who: 'n_cel_act', rx: /long|boring|bad|honest/i }]
]);
OUT('o_film2', 'film awards', { n: 'Who are you wearing?', bg: 'carpet', w: 'Eleven metres of red, four hundred cameras' }, () => tf(`There's a woman with a microphone shaped like a stick of rock. She does eleven people a minute.

[Woman with a microphone] "And WHO is this! Who are you WEARING?"

It takes you a second to understand that she means the clothes.`), () => [
  [`"My own. I ironed it."`, { aura: 3, fans: 2 }, 0, `She doesn't have a card for that. She turns her cards over. There's nothing on the back.\n\n[Woman with a microphone] "He IRONED it," she tells the camera.\n\nEleven designers paid eleven million to be on that carpet. The next day everybody's talking about an iron.`, { do: () => oHot(14, 'They asked who you were wearing, and you said you\'d ironed it yourself', 1), rx: /iron|own|mine|me/i }],
  [`"{coach}. He picked it. He picks everything."`, { mgr: 1, team: 1 }, 0, () => tf(`It gets a laugh in the row of photographers, and they never laugh.

On Monday there's a photo of you on the wall of the dressing room, and under it somebody's written the price of everything. {coach} walks past it. He stops. He takes the pen and corrects the shoes.`), { do: () => oHot(9, 'You said your coach had picked your clothes', 1), rx: /coach|gaffer|boss/i }],
  [`Ask her who *she's* wearing`, { mor: 1, aura: 2 }, 0, `Nobody's ever asked her. She stops. She actually looks down.\n\n[Woman with a microphone] "It's my sister's," she says, in a completely different voice. "She doesn't know."\n\nThen the voice comes back, and she's got nine seconds left, and there's a film star behind you.`, { do: () => { aud('press', 6, 'You asked her back'); }, rx: /you|she|her|ask/i }]
]);
OUT('o_awd', 'awards', { n: 'The envelope', bg: 'stage', w: 'Third hour, category nine', cd: 300 }, () => tf(`They've asked you to read out a name. That's all. You open the envelope, you read the name, you clap, you go home.

You're on the stage. There's a camera on a crane coming at you like a bird. You open it. It says {c_sing} on it. That's good. It also says, in biro, underneath: *joint with* {c_rap}. They hate each other. Everybody in the room knows they hate each other.

Nobody's told you which one to say first.`), () => [
  [`Say {c_sing1} first`, {}, 0, () => tf(`She's up the steps in a second with her shoes in her hand. He comes up slowly, clapping, with a face like a closed shop.

[{c_rap}] "Alphabetical," he says into the microphone. "It's alphabetical, right? C comes before… no, A comes before C, champ."

She kisses you on both cheeks. He shakes your hand for about four seconds too long.`), { do: () => { celSee('sing'); celJoin('sing', 66); celSee('rap'); const c = celC('rap'); if (c) trust(c.id, -8, 'You said her name first'); oHot(16, 'You read out Reina Caldero\'s name first, and Tremont Ace noticed', 1); }, who: 'n_cel_sing', rx: /reina|her|singer|she/i }],
  [`Say {c_rap1} first`, {}, 0, () => tf(`[{c_rap}] "THAT'S my guy," he shouts from table four. He's knocked a chair over.

She comes up after him, smiling with just the teeth. When she takes her half of the trophy she leans in.

[{c_sing}] "Mi mamá *fed* you," she says, very softly. "Or she would've."`), { do: () => { celSee('rap'); celJoin('rap', 68); celSee('sing'); const c = celC('sing'); if (c) trust(c.id, -9, 'You said his name first'); oHot(16, 'You read out Tremont Ace\'s name first, and Reina Caldero noticed', 1); }, who: 'n_cel_rap', rx: /ace|tremont|him|rapper|he/i }],
  [`Hold it up to the camera and let it read itself`, { aura: 5, fame: 2 }, 0, () => tf(`You turn it round. The crane comes in. On the screen behind you, eleven metres high: both names, and the biro.

For one second it's dead quiet. Then the two of them look at each other across the room, and she starts laughing, and he can't help it, and they come up from both sides at once.

They make a song together in the spring. You get four per cent for "peace negotiations". It's a joke. The four per cent isn't.`), { do: () => { celSee('sing'); celJoin('sing', 64); celSee('rap'); celJoin('rap', 64); S.cash += 4e4; aud('brand', 6); oHot(20, 'You settled a feud with an envelope', 1); }, fact: 'You held up the envelope with both names on it, and ended the feud between Reina Caldero and Tremont Ace', rx: /show|camera|hold|both|turn/i }]
]);
OUT('o_art1', 'art', { n: 'Untitled (Ball)', bg: 'studio', w: 'Hall three, stand forty-one' }, () => tf(`It's a football. It's on a white box, under a light. There's a card: *Untitled (Ball), 2026. Leather, air. €340,000.*

There's a man next to it dressed like a widow.

[Man in black] "It's about waiting," he says.

It's a bit flat.`), () => [
  [`Kick it`, { aura: 4, fame: 2 }, 0, `You don't decide to. Your foot does. It goes past an American, over a sculpture of a fridge, and hits a wall with a noise like a door.\n\nNobody breathes. The man in black's got both hands on his face. Then he takes them away, and he's *smiling*.\n\n[Man in black] "Now it's finished," he whispers. He changes the card. It's €900,000 now. You're the artist's collaborator.`, { do: () => { oHot(26, 'You kicked a work of art across an art fair, and it doubled in price', 1); aud('online', 8); aud('brand', 5); }, fact: 'You kicked a €340,000 football across an art fair. It\'s worth €900,000 now', rx: /kick|shoot|volley/i }],
  [`"It needs air."`, { mor: 2 }, 0, `[Man in black] "It *has* air," he says. "It's on the card."\n\nYou press it with your thumb. An alarm goes off. A small dent stays in it.\n\nHe looks at the dent for a long time. "No," he says to the security man. "Leave it. Leave it like that."`, { rx: /air|flat|pump/i }],
  [`Buy it`, { cash: -34e4, aura: 2 }, 0, `You put it in the hall at home. The cleaner puts it away. You find it in the cupboard with the umbrellas. In the summer your cousin's kids are playing with it in the street, and it's the most use anybody's ever had out of it.`, { lk: () => S.cash < 5e5 && 'It costs €340,000', do: () => aud('press', -3), why: 'You bought a football for €340,000', fact: 'You paid €340,000 for a football. It\'s in the cupboard with the umbrellas', rx: /buy|take it|pay/i }]
]);

// ---------- streets full of people ----------
OUT('o_carn1', 'carnival parade', { n: 'On somebody\'s shoulders', bg: 'street', w: 'Four in the afternoon, in the middle of it' }, () => tf(oc({ nyc: `The whole avenue's one flag. There's a truck with a speaker on it the size of a bathroom, and a grandmother on a folding chair in the middle of the road, and nobody's asking her to move.

A kid's on his father's shoulders. He sees you. He points. He doesn't say your name. He just screams, one long note, like a kettle.`, sdo: `Here come the devils. Mirrors, horns, teeth as long as your finger, and each one's got a bladder on a string, and they *swing* it.

You've already been hit twice. The first one said sorry. The second one said "you missed against ${sn(S.lastO || 'the big one')}".`, lon: `There's a steel band on a lorry and a policeman who's dancing with one shoulder, the one his sergeant can't see. Somebody's put a plate of jerk in your hand. You've been carried two streets without using your feet.

And then somebody recognises you, and it goes through the crowd like wind through corn.`, rio: `It's nine in the morning. You've been awake since yesterday. There's a man dressed as a shower. With water.

He looks at you. He looks again. He turns the shower off.

"*Não acredito*," says the shower.` }) || `Drums, dust, a hundred thousand people. Somebody's recognised you.`), () => [
  [`Take your sunglasses off and get in the middle`, { mor: 5, fans: 3, aura: 2 }, 0, () => tf(`You last an hour and ten minutes. You lose a shoe, your voice and, for a while, {ow1}.

You've got glitter in places where there's no reason for glitter. You've been kissed by four grandmothers. On the film you're in the middle of a circle, terrible, happy, with your arms up. It's the only video of you this year where you don't look as if you know there's a camera.`.replace(', for a while, you', ', for a while, your phone')), { do: () => { oHot(16, 'You were in the middle of the street with everybody else, dancing, with one shoe', 1); aud('casual', 7, 'You were in the middle of it with everybody'); bump('fit', -3); }, rx: /middle|dance|join|glasses|in/i }],
  [`Swap shirts with somebody`, { mor: 3, fans: 2 }, 0, () => tf(`He's about fifty. He's called Ramiro, he fixes lifts, and his shirt's been through a day. He puts yours on like it's made of glass.

You wear his till the evening. In the pocket there's a bus ticket and half a cough sweet. You eat the sweet. It's been that kind of day.`), { do: () => aud('casual', 5, 'You swapped shirts with a man who fixes lifts'), rx: /shirt|swap|give/i }],
  [`Hood up, and watch from a doorway`, { mor: 2 }, 0, `There's a woman in the doorway already. She gives you half her step. Neither of you says anything. It goes past you for two hours, all of it, and nobody wants a thing from you.\n\n"Better from here," she says when you get up. She knew all the time.`, { do: oLow, rx: /hood|watch|door|hide/i }]
]);
OUT('o_ball1', 'ball', { n: 'The one from the soccer', bg: 'stands', w: 'Fourth inning, behind third base' }, () => tf(`It's not like anything you play in. There's a band on the roof of the dugout. A man's selling beer out of a bucket and marking the score on his arm. Four thousand people are watching the game and eight thousand are watching each other.

A guy of about sixty turns round. He looks at your legs.

[Man in a blue cap] "You're the one from the *soccer*," he says. "My nephew's got your poster. I told him: what does he hit?"`), () => [
  [`"Show me how to hit."`, { mor: 3 }, 0, () => tf(`It takes about nine seconds for the whole block to be involved. Somebody's got a broom handle. Somebody's throwing you bottle tops. *Bottle tops.* That's how they learn it here, and you can't touch one of them. You miss eleven.

The twelfth one you hit. It goes about four metres. The band plays for it.

And then there's a shadow over you, and it's {c_slg}, in his kit, leaning on the rail between two innings.

[{c_slg}] "Primo," says {c_slg1}. "Lower the hands."`), { do: () => { celSee('slg'); celJoin('slg', 68); aud('casual', 5, 'You tried to hit bottle tops with a broom handle'); oHot(12, 'You missed eleven bottle tops with a broom handle, and hit the twelfth', 1); }, who: 'n_cel_slg', fact: 'Radhamés Concepción taught you to hit bottle tops with a broom handle', rx: /show|hit|teach|try/i }],
  [`"I hit people. It's allowed."`, { aura: 2 }, 0, `He laughs with his whole stomach. He tells the row behind. The row behind tells the row behind that.\n\nBy the seventh inning a stranger brings you a beer from somebody forty metres away who just wants to look at you.`, { do: () => oHot(8, 'You told a baseball fan what you hit', 1), rx: /people|legs|kick|joke/i }],
  [`"One day you'll come and watch *us*."`, {}, 0, `[Man in a blue cap] "For how long?" he says.\n\n"Ninety minutes."\n\n[Man in a blue cap] "And how many points?"\n\n"One. Sometimes none."\n\nHe takes his cap off. He puts his hand on your shoulder, like at a funeral.`, { rx: /watch|come|us|football/i }]
]);
OUT('o_pitch', 'pitch', { n: 'Eighteen metres', bg: 'stands', w: 'Ten past seven, on a small hill of dirt', cd: 300 }, () => tf(`Forty thousand people. One ball, the size of an orange. There's a guy in a mask eighteen metres away, and he gives you a thumbs-up, and it doesn't help.

You've taken penalties in front of twice as many. With your *foot*.`), () => [
  [`Throw it. Hard.`, {}, 0, { mini: ['reflex', () => ({ title: 'Throw it', how: 'Let go in the green.' })], w: () => tf(`It goes straight. It goes *straight*. It hits the glove with a crack, and for a second there's nothing, and then the Bronx makes a noise you've only heard them make at other people.

[Man in a mask] "You throw like that and you play *soccer*?" he says, and he means it as an insult to soccer.`), l: () => tf(`It leaves your hand at a strange moment. It goes up. It keeps going up. It comes down behind a man who's holding a very large foam finger, and he's not even near the plate.

Forty thousand people say "ohhh", kindly, the way you say it when a child drops an ice cream.`), wx: { do: () => { bump('aura', 6); bump('fame', 3); oHot(20, 'You threw a perfect first pitch in the Bronx', 1); aud('casual', 8, 'The pitch'); }, why: 'A strike' }, lx: { do: () => { bump('fame', 2); bump('aura', -2); oHot(24, 'You threw a first pitch in the Bronx that hit a man with a foam finger', 1); }, why: 'It hit a man with a foam finger' } }, { rx: /throw|hard/i }],
  [`Put it down and *kick* it`, { aura: 4, fame: 2 }, 0, `You put it on the dirt. There's a sort of murmur. You take three steps back, like you've got all day.\n\nIt's a tiny ball, and it's hard as a stone, and you get it just right. It goes over the man in the mask, over the umpire, and into the net behind home plate, dead centre. The place comes apart.\n\nYour big toe's purple for a week. You tell the physio it was a door.`, { do: () => { oHot(22, 'They gave you the first pitch, and you kicked it', 1); aud('online', 9); aud('casual', 6); bump('fit', -4); }, fact: 'You kicked the first pitch in the Bronx', rx: /kick|foot|volley/i }],
  [`Give it to {ow1}`, { mor: 4 }, 0, () => tf(`{ow1} looks at the ball. "Me?" {ow1} says. "*Me*?"

It's a horrible throw. It bounces twice. {ow1} walks off that hill like somebody who's just been made king of something, and doesn't wash that hand till Thursday.`), { lk: () => !oWn() && 'You came alone', do: () => trust(oW1().id, 12, 'You gave them the first pitch'), rx: /give|friend|let/i }]
]);
OUT('o_dyck', 'dyckman', { n: 'He needs a name', bg: 'court', w: 'Third quarter, on the fence with everybody' }, () => tf(`Four thousand people on a playground. They're on the fences, on the roofs of cars, up a tree. The man with the microphone walks up and down the line, and he hasn't breathed since the first quarter.

[MC] "Yo. YO. Hold up. Is that… is that the SOCCER man? Come here. Come here! What do they call you uptown? 'Cause you can't be on my court with no NAME."`), () => [
  [() => `"${(S.nick || homeNick()).replace(/^the /i, 'The ')}."`, { aura: 2 }, 0, () => tf(`[MC] "Nah," he says. The whole fence says it with him: "NAHHH."

[MC] "That's what your *mother* calls you. You run all day, you don't touch nobody with your hands, you live in Europe…" He's walking round you. "You're *Duty Free*."

It takes one second. It takes the rest of your life to get rid of it. By the last quarter there's a kid on the tree screaming it.`), { do: () => { oHot(14, 'They gave you a name at Dyckman: Duty Free', 1); aud('casual', 4); if (!S.nick2) S.nick2 = 'Duty Free'; }, fact: 'At Dyckman they call you Duty Free', rx: /name|call me|nick/i }],
  [`"Give me one."`, { mor: 2 }, 0, `He puts the microphone down. That never happens. He looks at you for a good five seconds, and it's gone quiet, four thousand people, a motorbike, a baby.\n\n[MC] "*Ninety Plus Three*," he says.\n\nYou don't know if it's a compliment. The fence does. The fence goes crazy.`, { do: () => { oHot(14, 'They gave you a name at Dyckman: Ninety Plus Three', 1); aud('online', 5); }, fact: 'At Dyckman they call you Ninety Plus Three', rx: /give|you pick|choose|you tell/i }],
  [`Take the ball off him and go for the basket`, { aura: 3 }, 0, `You haven't dribbled with your hands since school. It hits your foot. So you keep it there. Four touches, up on the knee, over the point guard's head, and you *head* it at the rim.\n\nIt goes in. It goes IN. There's a man on top of a van who falls off the van.`, { do: () => { oHot(24, 'You headed a basketball into the basket at Dyckman', 1); aud('online', 10); bump('fit', -2); }, fact: 'You headed a basketball into the hoop at Dyckman. A man fell off a van', rx: /ball|basket|shoot|dunk|play/i }]
]);
OUT('o_strm', 'streams', { n: 'One round', bg: 'ring', w: 'Seventy thousand people, a stadium, a ring', cd: 300 }, () => tf(`They usually play football in here. Tonight two people who are famous for playing video games are hitting each other very slowly, and it's the loudest thing you've ever heard.

El Búho's got the microphone, and a dressing gown.

[El Búho] "There's a hole in the programme," he shouts. "My cousin's got the flu. ONE ROUND. Who's got the balls? *That one.* That one in the second row, he's got the balls!"

It's you. Of course it's you.`), () => [
  [`Get in the ring`, { aura: 4, fame: 3 }, 0, () => tf(`He's called Kike and he's got nine million followers and no neck. Three minutes is a very long time. You don't hit him hard. You've got insurance people. He hits you *quite* hard.

At the end he can't breathe, you can't see out of one side, and you're holding each other up like two drunks at a wedding.

On Monday {coach} looks at your eye. He looks for a long time. "Was it for charity?" he says at last. "Say it was for charity."`), { do: () => { oHot(44, 'You boxed a round against a streamer in front of seventy thousand people', 1); bump('mgr', -6); aud('online', 14, 'You got in the ring'); aud('boss', -9, 'You boxed. You\'re worth more than the ring'); bump('fit', -10); acOp?.('buho', 14); }, why: 'Eleven million people watched it live', rx: /ring|yes|fight|get in|let'?s/i }],
  [`Take the microphone: "I've got a real job on Saturday."`, { aura: 2 }, 0, `Seventy thousand people go "ooooooh".\n\n[El Búho] "He's got a REAL JOB," he says. "He runs after a BALL. For MONEY. I LOVE him."\n\nHe sends his cousin's boxing shorts to the training ground. They've got your name on them, spelled wrong, in gold.`, { do: () => { oHot(10, 'You told seventy thousand people you had a real job', 1); aud('online', 5); acOp?.('buho', 6); }, rx: /job|no|mic|can'?t/i }]
]);
