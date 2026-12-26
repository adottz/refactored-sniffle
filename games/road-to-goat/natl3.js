// Road to GOAT: what comes after the call. The deal, the man in rice, your mother's kitchen, the first camp, the form with one box, the free week, the summer.

// People who only exist because of a country.
const ntP = (k, g, role, ps, n = ntN()) => { const N = S.npc = S.npc || {}; if (!N[k]) { const u = used(), nm = nmNew(NAT[n].nm, n, g); N[k] = { n: nm, r: role, pic: natLook(ps.find(p => !u.has(p) && HAVE.has(p)) || ps[0], n, nm), nat: n }; } return N[k]; };
const ntCap0 = () => ntP('cap_' + ntN(), 'm', `Captain of ${natThe(ntN())}`, ['g9', 'g6', 'g4', 'g2'], ntN()), ntBall = () => ntP('ball_' + ntN(), 'm', 'He looks after the balls', ['da1', 'g5', 'co2', 'da2'], ntN());
Object.assign(TK, { cap: () => ntCap0().n, cap1: () => ntCap0().n.split(' ')[0], ball1: () => ntBall().n.split(' ')[0], don1: () => { const N = S.npc = S.npc || {}, n = ntDon(); if (!N.don) N.don = { n, r: 'He is in rice', pic: natLook(['g7', 'co1', 'co3', 'da1'].find(p => !used().has(p) && HAVE.has(p)) || 'co1', ntN(), n), nat: ntN() }; return n; }, nsp: () => NTSP[ntN()] || 'the weather' });

// ---------- somebody pays for it ----------
const ntPaid = (n, fee, x = {}) => { const c = ntc(n); c.deal = { b: x.b || ntBr(n)[0], fee, y: S.y + 1, ...x }; S.cash += x.now ?? Math.round(fee * .4); };
SCF('nt_deal', { n: 'Eleven floors high', k: 'money', nx: 1, who: () => ch('agent') ? 'agent' : '', bg: 'hotel', w: () => ch('agent') ? 'A hotel lobby, three days later' : 'A hotel lobby. You came alone', c: () => !/^(in|shut)$/.test(ntc(ntN()).st) }, () => `There's a plant in this lobby that's bigger than you, and under it there's a man from {ntb}. {Ntbs}. He's got a laptop, and on the laptop there's you.

You've never stood like that. You've never owned that shirt. You're eleven floors high, on the side of {ntbw}, and you're looking at something wonderful that's just behind the photographer.

${ch('agent') ? `[{agent}] "{ntf} a year," says {agent}, so you don't have to ask.` : `He turns the laptop round. There's a number in the corner of your forehead. {ntf} a year.`}

The man's brought his own pens. "There's only the one condition," he says. "You'd have to actually *play* for them."`, () => [
  [() => `"Where do I sign?"`, { fame: 2, fans: -1 }, 7, () => `On the line with the little yellow sticker. It takes less time than getting out of the car did.

${tf(ntBy(NTY2))}

The man packs up his pens. He counts them. "You won't believe it when you see it," he says. "The *ears* alone."`, { do: () => { ntPaid(ntN(), ntFee()); ntYes(ntN()); }, lk: () => ntSwNo(ntN()), why: 'Paid to play', fact: () => tf('{ntb} pay you {ntf} a year, because you play for {nat}'), rx: /\b(?:sign|yes|deal|ok|sure|done|where|pen)\b/i }],
  [`"Eleven floors. That's a lot of me. Double it."`, () => S.dl ? { aura: 4, fame: 2 } : { mor: -2 }, () => S.dl ? 8 : -1, () => S.dl ? `He looks at the laptop. He looks at you. He looks at the *plant*, as if the plant's got a say in it.

He goes and stands by the revolving door, with his phone and his finger in his other ear. He goes round twice by accident.

"One and a half," he says when he's back, "and you do one with a dog." You shake on the dog.` : `He closes the laptop halfway. It goes dark on your face first.

"There's a boxer," he says. "He'd do it for the ${NTBR[ntN()] ? 'phones' : 'thing itself'}." He leaves you a pen, though. He says to think about it, and he says till when, and it's five o'clock.`, { do: () => { if (roll1(.35 + S.fame * .005 + (ch('agent') ? .12 : 0))) { ntPaid(ntN(), Math.round(ntFee() * 1.5)); if (!ntSwNo(ntN())) ntYes(ntN()); } else { const c = ntc(ntN()); c.st = 'late'; c.nx = prNow() + 5; } }, why: 'You asked for double', rx: /\b(?:double|more|twice|not enough|raise|higher)\b/i }],
  [`"And if I break my leg out there?"`, { mor: 2 }, 3, () => `Nobody's ever asked him that. He writes it down, and then he looks at it as if somebody else has written it.

It costs you a fifth of the money and an hour under the plant. But there's a line in it now, near the bottom, in proper language: if you go down for {nat}, {ntb} keep paying till you're up.

${ch('agent') ? `[{agent}] "Where did you *learn* that?" says {agent}, in the car. You learned it from a kid at the academy with a knee. He works in a car wash.` : `You learned that from a kid at the academy with a knee. He works in a car wash now.`}`, { do: () => { ntPaid(ntN(), Math.round(ntFee() * .8), { ins: 1 }); ntYes(ntN()); }, lk: () => ntSwNo(ntN()), why: 'You asked the right question', rx: /\b(?:injur\w*|break|broken|hurt|leg|knee|insurance)\b/i }],
  [`"I'm for sale. That isn't."`, { aura: 5, mor: 2, fans: 2 }, () => ch('agent') ? -9 : 0, () => `You stand up. It's a low sofa. It takes a moment.

The man from {ntb} looks at the laptop, at the eleven floors, the shirt, the ears. "Would've been nice, though," he says. He means it. He turns it off one floor at a time.${ch('agent') ? `

{agent} doesn't say a word until the ring road. Then: "I'd like you to know what that sentence cost." {Ags} tells you what that sentence cost.` : ''}`, { do: () => ntStay('none'), fact: () => tf('{ntb} offered you {ntf} a year to play for {nat}. You told them you were for sale and the flag wasn\'t'), rx: RXN }]
]);
SCF('nt_rice', { n: 'The man in rice', k: 'money', nx: 1, who: '', bg: 'carpark', w: 'After training, by the bins', c: () => !/^(in|shut)$/.test(ntc(ntN()).st) }, () => `It's a rental, and it's parked where nobody parks. He gets out of the back, so there must be a driver, but he opens the door himself. White suit. Nine hours in a plane and there isn't a crease in it. He hasn't got a suitcase. He's got ten kilos of rice, with a ribbon on.

[{don1}] "My father had one bicycle," says {don1}. "I've got four hundred lorries. And I'm sixty-eight, and I've never seen us win anything. Not a cup. Not a *coin toss*."

He puts the rice in your arms. It's heavier than you'd think.

[{don1}] "{fed1} pays what {fed1} pays," he says. "He's a good man, he hasn't got anything. I'll put five thousand on top. Every game, in your hand. And he doesn't need to know about it, because then he'd have to be ashamed."`, () => [
  [`"Five a game. Fine. I'm in."`, { mor: 4 }, 6, () => `He doesn't shake your hand. He holds it, with both of his, and he looks at it as if there's something written on it.

[{don1}] "Win," he says. "You don't have to win much. Just the *once*."

You've got ten kilos of rice and no bag. {Pal} drives past, slows down, looks, and drives on.`, { do: () => { ntPaid(ntN(), 5e3, { b: ntDon(), per: 1, now: 0 }); ntYes(ntN()); ntQ('nt_rich', ntN(), 1); }, lk: () => ntSwNo(ntN()), why: 'Five thousand a game', rx: RXY }],
  [`"Put it in a pot. All twenty-three of us, the same."`, { aura: 5, team: 3 }, 8, () => `He looks at you for a long time. Then he laughs, and it turns out he's got a gold tooth, all the way at the back, that he probably doesn't show to everybody.

[{don1}] "You'll be poor," he says. "You'll be poor and they'll carry you on a *door*."

It's two hundred and seventeen dollars each. The goalkeeper buys a fridge.`, { do: () => { ntPaid(ntN(), 217, { b: ntDon(), per: 1, now: 0, pot: 1 }); const c = ntc(ntN()); ntYes(ntN()); c.m = clamp(c.m + 14, 0, 100); }, lk: () => ntSwNo(ntN()), why: 'The same for everybody', fact: () => tf('You had {don1}\'s money shared out between all twenty-three players of {nat}. The goalkeeper bought a fridge'), rx: /\b(?:all of us|everybody|share|split|the team|the others|same)\b/i }],
  [`"Twenty. And I want it on Fridays."`, () => S.dl ? { aura: 3, mor: 3 } : { aura: -1 }, () => S.dl ? 2 : -4, () => S.dl ? `He takes the rice back out of your arms. You think that's it. Then he gives it to the driver, and he gives you a better one.

[{don1}] "Twelve," he says. "On Fridays. My father would've liked you. He'd have counted his bicycle afterwards."` : `He's very polite about it. He takes the rice back.

[{don1}] "I thought you were hungry," says {don1}. "You're only expensive." The door shuts without a sound. It's a good rental.`, { do: () => { if (roll1(.4)) { ntPaid(ntN(), 12e3, { b: ntDon(), per: 1, now: 0 }); if (!ntSwNo(ntN())) ntYes(ntN()); ntQ('nt_rich', ntN(), 1); } else ntStay('money'); }, rx: /\b(?:more|twenty|double|not enough|raise)\b/i }],
  [`Give him the rice back`, { aura: 2 }, -2, `[{don1}] "No, no," he says. "The rice is yours. The rice was never the offer."

He gets back in. The window comes down a hand's width.

[{don1}] "I'll be seventy in two years," he says. "I'm only telling you."

You've got ten kilos of rice. You eat it till April.`, { do: () => ntStay('money'), fact: () => tf('A man in a white suit flew nine hours to ask you to play for {nat}. You kept the rice and said no'), rx: RXN }]
]);
SCF('nt_rich', { n: 'I close the shop for this', k: 'mates', nx: 1, who: '', bg: 'bus', w: () => 'On the bus with {nat}', c: () => ntS().my === ntN() && /[ab]/.test(ntKd()) && ntc(ntN()).deal?.per && !ntc(ntN()).deal.pot && ntc(ntN()).fr + ntc(ntN()).ca > 0 }, () => `It's a quiet bus. It isn't a tired quiet.

{cap} comes down the aisle, holding on to the seats. He's captain because he's the one who books the bus. He sits down next to you, and he looks straight ahead, like people do in church.

[{cap1}] "I've got a hardware shop," says {cap1}. "I close it when I'm here. A hundred a day, and the shop's shut, so it's about minus forty." He lets that go past. "{Don1}'s driver talks. He's my cousin. So I'm only asking you, I'm not asking *loud*. What do you get?"

Nobody's turned round. That's how you know they're all listening.`, () => [
  [`Tell him the number`, { mor: -1 }, 2, () => `You tell him. You say it quietly. It goes through the bus anyway, back to front, like a dropped coin.

He nods. He keeps nodding for a while.

[{cap1}] "Good," says {cap1}. "No. Good. Somebody should." He gets up. "You take the corners tonight, then. For that money you take the *corners*."`, { do: () => { const c = ntc(ntN()); c.m = clamp(c.m - 2, 0, 100); }, rx: /\b(?:thousand|five|twelve|truth|tell)\b/i }],
  [`"The same as you"`, { mor: -3 }, 0, () => `[{cap1}] "The same as me," says {cap1}. He looks at you now. He looks at your shoes, your watch, he has a good look round. "That's nice. Then I'm not going to say anything about it."

He doesn't. He never says a word about it, not that night, not at breakfast, not in all the years he books that bus.`, { do: () => { const c = ntc(ntN()); c.m = clamp(c.m - 14, 0, 100); }, rm: () => 0, fact: () => tf('You told {cap1}, the captain of {nat}, that you got the same as him. He knew it was a lie'), rx: /\b(?:same|nothing|a hundred|don'?t know)\b/i }],
  [`"Too much. From tonight it goes in the middle."`, { aura: 4, mor: 4 }, 0, () => `You ring {don1} from the bus, on speaker, because it's that kind of night. It takes him a while to understand it. Then you hear him tell somebody, and you hear the somebody put down a fork.

The left-back starts it. He's got a terrible voice. By the second verse the driver's joined in, and he's got the good one.

[{cap1}] "Two hundred and seventeen," says {cap1}, who's worked it out on his hand. "I could open on *Sundays*."`, { do: () => { const c = ntc(ntN()); c.deal = { ...c.deal, fee: 217, pot: 1 }; c.m = clamp(c.m + 18, 0, 100); }, why: 'The same for everybody', rx: /\b(?:share|split|middle|everybody|all of us|too much)\b/i }],
  [`"I scored more goals than your shop's got screws"`, { aura: 3 }, 0, () => `It's a good line. It's wasted on a bus.

[{cap1}] "It's a *big* shop," says {cap1}. He gets up, holding on to the seats. "Eleven thousand screws. I count them in January."`, { do: () => { const c = ntc(ntN()); c.m = clamp(c.m - 9, 0, 100); } }]
]);

// ---------- the ones who were there first ----------
SCF('nt_fam', { n: "I'm not saying anything", k: 'fam', nx: 1, who: 'mom', bg: 'phone', w: 'Sunday, her kitchen, on video', c: () => ch('mom') && /^(no|shut)$/.test(ntc(ntN()).st) }, () => `She's put you on the counter, against the sugar. You can see the ceiling and half a pot.

[Mom] "Your uncle was here," says [Mom]. "He had two coffees. He didn't say anything. He just sat there and had two coffees *at* me."

You wait.

[Mom] "I'm not saying anything either," she says.

Then she says it for eleven minutes. It's got your grandfather in it. It's got a radio in it, on a kitchen chair, in the yard, with a coat hanger for an aerial, and nine people round it, and it was only ever {nsp}, but whenever they played the anthem they stood up. For a *radio*.

[Mom] "But I'm not saying anything," she says. The lid goes back on the pot.`, () => [
  [`"Did you want me to go?"`, { mor: 1 }, 5, () => [`The camera moves. There's her chin, and then there's all of her.

[Mom] "I wanted you to *want* to," she says. "That's a different thing. That one I can't cook for."`, [
    [`"Then I'll ring them"`, { mor: 5 }, 8, () => `[Mom] "Don't do it for me," she says.

"I'm not," you say.

[Mom] "Do it a *little* bit for me," she says. You can hear that she's already got the other phone in her hand. ${tf(ntBy(NTY2))}`, { do: () => ntYes(ntN()), lk: () => ntSwNo(ntN()), why: 'For her. A little bit', rx: RXY }],
    [`"I don't, Mom. I'm sorry."`, { mor: -3 }, 4, `[Mom] "Don't be sorry," she says. "Be *sure*."

She asks if you're eating. You hold up the plate. She looks at it for longer than you'd look at a plate.`, { fact: () => tf('You told your mother that you don\'t want to play for {nat}. She said: don\'t be sorry, be sure'), rx: RXN }],
    [`"Not now. But I'll tell you before I tell them."`, { mor: 2 }, 7, `[Mom] "Before the *agent*?" she says.

"Before the agent."

She's very pleased with that. She turns the pot off. It turns out the pot was empty.`, { do: () => { ntc(ntN()).nx = Math.min(ntc(ntN()).nx || 999, prNow() + 8); }, rx: RXL }]
  ]], { rx: /\b(?:did you|do you|want me to|you want)\b/i }],
  [`"They pay a hundred dollars a day, Mom"`, { aura: 1 }, -5, () => `[Mom] "I cleaned an office for *nine*," she says. "On the hour. With you in a chair."

It isn't an argument. She's just telling you what things used to cost.

You talk about the weather for a bit. She lets you. She's got plenty of weather.`, { lk: () => ntKd() === 'a' ? '' : 'It pays more than that', rm: () => 'told her what they pay', rx: RXM }],
  [`"My legs hurt, Mom"`, { mor: 2 }, 2, `It's the only sentence that ever works.

[Mom] "Which one?" she says. "*Which* one? Show me. Hold the phone down. That's not a leg, that's a *stick*. Are they rubbing it? Who's rubbing it?"

By the time she's finished with your legs there's nobody left in the kitchen who's thinking about a flag. That was the idea. You feel a bit bad about it, on the stairs.`, { rx: /\b(?:legs?|tired|hurt|pain|rest)\b/i }],
  [`"It's my name on the shirt. It's my call."`, { aura: 2 }, -7, `[Mom] "It's *my* name on the shirt," she says. "I gave it to you. I spelled it for the lady."

She doesn't hang up. She says she's got something on the stove, and the picture goes to the ceiling, and it stays the ceiling for a while, and then it goes.`, { rm: () => 'told her whose name it is', rx: /\b(?:my (?:call|life|name|choice|decision)|not your|stay out)\b/i }]
]);
SCF('nt_doc', { n: 'A basket of fruit', k: 'mates', nx: 1, who: '', bg: 'physio', w: 'The day after it got round', c: () => /^(no|shut)$/.test(ntc(ntN()).st) && bigC() }, () => `There's a basket of fruit in your place in the dressing room. It's got cellophane on it. There's a *pineapple*.

The club doctor's never been this nice to you. He's holding the door. {Dir} is standing behind him, looking at your legs like a man looking at a car he's just had back.

[{dir1}] "${ntAway() ? 'Two flights over an ocean, and a pitch nobody\'s looked at' : 'Two matches, on somebody else\'s grass'}," says {dir}. "And you said no. We noticed that." He straightens the pineapple. "We *appreciate* that."`, () => [
  [`"How much do you appreciate it?"`, () => S.dl ? { cash: Math.round(S.con.w * 2e3), aura: 3 } : { aura: 1, mgr: -1 }, 0, () => S.dl ? `The doctor suddenly has to look at something in the corridor.

[{dir1}] "I said it with *fruit*," says {dir}.

"I'm allergic to fruit," you say.

He looks at you for a while. It's two weeks' wages in the end, and he calls it a *readiness bonus*, and he takes the pineapple with him.` : `[{dir1}] "Eleven pieces," says {dir}. "And a pineapple." He looks at you, and it isn't unfriendly. It's how you'd look at a dog that's just said a word. "I'll remember you asked."`, { do: () => roll1(.45 + S.aura * .003), why: 'You asked', fact: () => S.dl ? 'The club paid you two weeks\' wages extra for staying home from the national team. They call it a readiness bonus' : 0, rx: RXM }],
  [`"I didn't do it for you"`, { aura: 3, mor: 1 }, 0, `[{dir1}] "No," says {dir}. "But it *arrived* here."

He leaves the basket. You eat a banana, because it's there. It's an excellent banana. That's the annoying part.`, { rx: /\b(?:not for you|didn'?t do it|for me|for myself)\b/i }],
  [`"Then play me on Sunday"`, { mgr: 3, mor: 2 }, 0, `[{dir1}] "I buy the players," says {dir}. "I don't hang them up." But he says it in the direction of the office at the end, where the light's on, and he says it a bit louder than you'd need to.`, { rx: /\b(?:play me|start me|sunday|minutes|start)\b/i }],
  [`Take the basket to the kitchen`, { team: 3, mor: 1 }, 0, `{Food} is for lunch. But there's a pineapple in the middle of the long table, with a knife in it, and a queue. {Pal} gets the top. He wears it.`, { rx: /\b(?:share|kitchen|give|team)\b/i }]
]);
SCF('nt_fan', { n: 'The next chair', k: 'mates', nx: 1, who: '', bg: 'barber', w: 'Friday, at {barber1}\'s', c: () => ['no', 'shut'].includes(ntc(ntN()).st) && ntc(ntN()).pub }, () => { const z = ntBy({ a: `"Is he the one who said no to us?" the man in the next chair asks {barber1}, in the mirror. He's got a cap from {nat} on his knee, with a bat on it.

{barber1} keeps cutting. He's got your ear between two fingers.

"I didn't know we *had* one," he says. "A team. I only know since you don't want to be on it."`, u: `"I coach under-nines," says the man in the next chair, to {barber1}, in the mirror. "In Ohio. I'm here for a conference." He's holding on to both arms of the chair. "I've got eleven kids with *his* number on. What do I tell them?"

{barber1} looks at you. {barber1} is going to stay out of this. He's got scissors in his hand and he's going to stay out of it.` }) || `"I'm not going to say anything," says the man in the next chair, to {barber1}, in the mirror. He's from {nat}. You can tell. It's on his jacket, on his phone, and round his neck.

{barber1} keeps cutting.

"My father drove eleven hours to see us lose," he says. "*Eleven*. And he got lost on the way, and he was happy. That's all. I said I wasn't going to say anything."`; return z; }, () => [
  [`"I play for money"`, { aura: 3 }, 0, () => `He thinks about it. {barber1} takes the opportunity to do your neck.

"So do I," he says. "I've got a taxi. I don't drive it for *fun*." He turns his head a bit, and gets it turned back. "But when they play the song on the radio, I pull over."`, { rx: RXM }],
  [`"Would you go? For what they pay?"`, { mor: 1 }, 0, () => `"Me?" he says. "I'd go for the *sandwich*." He laughs, and then he's stopped laughing. "I'd go in goal. I'd go and *hold the coats*."

Nobody says anything for a while. There's just the scissors.`, { rx: /\b(?:would you|you go|you play)\b/i }],
  [`Pay for his haircut`, { cash: -25, fans: 2, aura: 1 }, 0, `You do it on the way out, so he can't argue. {barber1} tells you afterwards that he argued anyway. He argued with *{barber1}*. He left the money on the counter, and a tip, and he'd written on the note: *for the bus*.`, { rx: /\b(?:pay|buy|on me)\b/i }],
  [`"Ask me again in a year"`, 0, 0, `"I'll be here," he says. "It grows back."`, { do: () => { const c = ntc(ntN()); c.m = clamp(c.m + 4, 0, 100); }, rx: RXL }]
]);

// ---------- on the list, off the list ----------
const NTLS = [
  () => ntBy({ a: `[{fed1}] "I've put you eleventh," says {fed}. "Not because of anything. I just like how it looks in the middle." {Nx1}, then {nx2}. He's got the car keys in his hand, you can hear them.`, u: `*Your presence is requested!* says the portal. You still can't get in, so somebody's sent you a screenshot of it. {Nx1}, then {nx2}. There's a survey about pillows.`, b: `He doesn't say hello any more. He just reads out the list, all of it, with his hand on his heart, you can hear it on the microphone. You're ninth. "{nx1}!" shouts somebody behind him. "And {nx2}!"`, c: `*Monday. Noon. {Nx1}, {nx2}.* That's the whole message. He's got it down to five words and he's working on it.`, d: `You're on the website at noon again. {Pal}'s stopped reading it out. He just points at you with his fork. {Nx1}, then {nx2}.` }),
  () => `The bus here left you on the kerb at one in the morning. It's ten past nine now, and there's a message from {fed}. {Nx1}, and then {nx2}. Your left calf's got an opinion about it, and it had it before you opened your eyes.`,
  () => `{fed} rings while you're in the shower, and then again while you're in the shower. Third time, you answer with shampoo in one eye. {Nx1}, {feds} says. Then {nx2}. {Feds} asks what the noise is. You say it's water. {Feds} says that's good, that's good for you.`,
  () => `It's on your phone, on {pal}'s phone, and on the television over the coffee machine, and still {fed} rings you personally. "So that you've *heard* it," {feds} says. {Nx1}. {Nx2}. Your name. You'd thought it'd stop feeling like something, and it nearly has.`
];
SCF('nt_list', { n: 'The list', k: 'mates', nx: 1, who: () => fedId(ntN()), bg: () => homeBG(), w: 'Ten days before', c: () => ntS().my === ntN() }, () => tf(fresh1('nl' + ntKd(), NTLS)), () => [
  [`"See you there"`, { mor: 2 }, 2, () => tf(pick(ntBy({ a: [`[{fed1}] "I've cleaned the car," he says.`, `[{fed1}] "Bring socks," he says. "There's been a thing with the socks."`], u: [`You get a thumbs up, a flag, an eagle, and a link to a form about your allergies.`, `[{fed1}] "*Love* that," she says.`], b: [`The street gets told. You can hear the street being told.`, `[{fed1}] "He's coming," says {fed}, away from the phone, very calmly. Then a lot of people who aren't calm.`], c: [`He's already hung up. He'd ticked you before you said it.`, `A tick. A good one.`], d: [`[{fed1}] "Yes," says {fed}. "I know."`, `A black bag's downstairs before you've put the phone away.`] }))), { do: () => ntGo(ntN()), rx: RXY }],
  [`"I'm cooked. Leave me out of this one."`, { mgr: 2 }, -3, () => ntBy({ a: `[{fed1}] "Then sleep," he says. "Sleep properly. Not on a bus." He doesn't rub you out. He puts a little moon next to your name.`, u: `[{fed1}] "Rest is *part* of the pathway," says {fed}. It's on the pillow survey as well.`, b: `He covers the phone. He comes back. "I've told them it's your *calf*," he whispers. "Limp a bit, if somebody films you."`, c: `[{fed1}] "Noted," he says. He's got a stamp for it. You can hear the stamp.`, d: `[{fed1}] "He'll want to know if you're tired or if you're *tired*," she says. You say it's the first one. She writes down the other one.` }), { do: () => ntPull(ntN()), why: 'You pulled out', rx: /\b(?:tired|rest|cooked|skip|leave me out|not this|injur\w*|sleep|no|nah|pass)\b/i }],
  [`"I'm done with it. Not just this one."`, 0, 0, () => [`The line goes quiet. Somewhere behind {fedo} a door shuts.

[{fed1}] "Done," says {fed}. "Done like tired, or done like *done*?"`, [
    [`"Like tired. Forget it. I'll be there."`, { mor: -1 }, 1, `[{fed1}] "I didn't hear anything," says {fed}. That's worth something. There's people who would have.`, { do: () => ntGo(ntN()) }],
    [`"Done like done"`, { mor: 2, aura: 1 }, -6, () => ntBy(NTRT), { do: () => ntRet(ntN()), rx: /\b(?:done|yes|over|finished|retire)\b/i }]
  ]], { rx: /\b(?:done|quit|retire|never again|last)\b/i }]
]);
const NTRT = { a: `He doesn't say anything for so long that you think it's the line.

[{fed1}] "I'm going to leave it empty," he says. "I'm not doing it to be difficult. I just haven't got anybody else."`, u: `[{fed1}] "Wow," says {fed}. "OK. *Wow.* There's a farewell package. There's a jacket." The jacket comes in the post. It's a very good jacket. It says *Always* on the inside.`, b: `He asks you to say it again, slowly, because he's going to have to say it to them, and he wants to get it right. You say it again. He gets it right. You can hear that he gets it right.`, c: `[{fed1}] "Then I need it in writing," he says. "And I need the bag back." You send the bag back. There's a sock in it. He sends you the sock.`, d: `[{fed1}] "Nobody's *done*," says {fed}. "They stop being asked." And then, after a while: "You were good, though. He wanted me to say that. He'd never say it himself."` };
SCF('nt_drop', { n: 'You read it twice', k: 'mates', nx: 1, who: () => fedId(ntN()), bg: 'carpark', w: 'Noon', c: () => ntS().my === ntN() }, () => `Twenty-three names. You read it from the top, and then you read it from the bottom, because sometimes that helps.

You aren't on it.

There's a message from {fed}. *Nothing personal. He wants to look at a few others. Keep going.* It's got the same comma in it as the one everybody else must've got.`, () => [
  [`"Four days off. Fine by me."`, { mor: 1 }, -1, `You say it out loud, in the car, to nobody. It nearly sounds right. You say it again.`, { do: () => { const z = ntFree(); z && ntQ(z, ntN(), 1); }, rx: /\b(?:fine|good|rest|off|whatever|don'?t care)\b/i }],
  [`Ring {fedo} and ask what's missing`, { mgr: 1, mor: 1 }, 3, `[{fed1}] "Honestly?" says {fed}. "Somebody's in better form, and he asked me the same thing last time." There's a pause. "Then he went and did it."`, { do: () => { const c = ntc(ntN()); c.m = clamp(c.m + 4, 0, 100); }, rx: /\b(?:why|ask|ring|call|what'?s missing)\b/i }],
  [`Post the list with a clown on it`, { fame: 2, fans: 1, aura: -1 }, -12, () => `It's up for nine minutes. Nine minutes is a very long time. ${ntM(ntN()) > .7 ? 'It\'s on television by the tenth.' : 'Four people see it, and one of them\'s {fed}.'}`, { do: () => { const c = ntc(ntN()); c.m = clamp(c.m - 16, 0, 100); chirp(S.p.n, ntMe(), '🤡'); }, rx: /\b(?:clown|post|joke|idiots?)\b/i }]
]);
SCF('nt_ham', { n: 'Which leg?', k: 'mates', nx: 1, who: '', bg: 'physio', w: 'Two days before you fly', c: () => ntS().my === ntN() && bigC() && ntOn() }, () => `The club doctor's got a hand on the back of your thigh. He's humming.

"Does that hurt?" he says.

"No," you say.

He looks at the door. {Dir} is in the door, reading a poster about teeth.

"What about if I say that it does?" says the doctor. "It's a friendly. It's {nx1}. ${ntAway() ? 'It\'s eleven hours in seat 4A.' : 'It\'s a wet Tuesday.'} And then there's a game here on Saturday that *isn't* a friendly." He hums a bit more. "I'm only saying what I feel. I feel something. I've got very sensitive hands."`, () => [
  [`"Which leg?"`, { mgr: 4 }, 0, () => `"Clever boy," says the doctor. It's the left. You limp to the car, because {dir}'s looking, and halfway across the car park you swap legs by mistake.

{fed} is very kind about it. {Feds} asks which one. You say the right.`, { do: () => { ntPull(ntN()); const c = ntc(ntN()); if (chance(.35)) { c.m = clamp(c.m - 15, 0, 100); ntQ('nt_leg', ntN(), 4); } }, why: 'A hamstring', rx: /\b(?:which|left|right|ok|yes|fine)\b/i }],
  [`"There's nothing wrong with my leg"`, { mgr: -2, aura: 3 }, 0, `"No," says the doctor. He takes the hand away. "There isn't." He says it to {dir}, really. {Dir}'s got to the end of the teeth.`, { do: () => ntGo(ntN()), rx: RXN }],
  [`"Put it in writing"`, { aura: 5, mgr: -1 }, 0, `The humming stops.

Nobody's ever seen a man fold up a stethoscope that fast. "You know what?" he says. "I think it's gone." You ask him if he's sure. You say you've still got a bit of a *feeling*. He's already in the corridor.`, { do: () => ntGo(ntN()), rx: /\b(?:writ\w+|paper|sign|record)\b/i }]
]);
SCF('nt_leg', { n: 'The other leg', k: 'mates', nx: 1, who: () => fedId(ntN()), bg: 'phone', w: 'Sunday, after the match', c: () => ntS().my === ntN() }, () => `{fed} has sent you two photos. In the first one you're limping to the car, on Tuesday, on your left. In the second one you're limping to the car, on Tuesday, on your right. It's the same car. There's four minutes between them.

There's no message with it. There's just the two photos.`, () => [
  [`"The club made me"`, { mgr: -2 }, 3, `The dots go on and off for a while.

[{fed1}] "They always do," writes {fed}. "Next time, let them. But *tell* me. I'll limp with you."`, { do: () => { const c = ntc(ntN()); c.m = clamp(c.m + 10, 0, 100); }, rx: /\b(?:club|doctor|made me|sorry)\b/i }],
  [`"It moves around"`, { aura: 2 }, -3, () => `[{fed1}] "It *moves*," writes {fed}. Then nothing. Then, twenty minutes later: "I read it out in the office. The printer had to sit down."`, { rx: /\b(?:moves|both|weird)\b/i }],
  [`Leave it on read`, { mor: -1 }, -7, `Two blue ticks and a hamstring.`]
]);

// ---------- the first camp ----------
SCF('nt_camp', { n: () => ntBy({ a: 'It has got a mound in it', u: 'What does the crest mean to you?', b: 'Four kilometres', c: 'Noon', d: 'The long table' }), k: 'mates', nx: 1, who: '', bg: () => ntBy({ a: 'airport', u: 'studio', b: 'airport', c: 'bus', d: 'dinner' }), w: () => `Your first camp with {nat}`, c: () => ntS().my === ntN() }, () => ntBy({
  a: `He's at the airport himself, with your name on a piece of cardboard, although you're the only one who's come through that door in ten minutes. The car's got a bin bag for a window. When he goes round a corner it breathes in.

The pitch is a baseball field. There's a hill in the middle of it. {ball1}, who looks after the balls, has walked round it with a bag of flour and drawn a line where he thinks it stops.

[{ball1}] "You go *round* it," says {ball1}. "Or you go over it, if you're running. Don't stand on it. If you stand on it, it's baseball."

There's a shirt on your chair with your name on the back. When you hold it up to the light there's another name under yours. It's been ironed off. You can still read it.`,
  u: `It's a plane with your initials on the headrest. It's a hotel with a floor that's just for you lot, a man who only does ankles, and another one who only does *sleep*.

And then you're on a stool, in front of a white wall, with powder on your nose, and four people behind a camera.

"So what does the crest mean to you?" says the one with the clipboard. "Just be yourself." Behind her head there's a screen, and on the screen it says: IT MEANS EVERYTHING. (PAUSE.) (LOOK DOWN.)`,
  b: `The door of the plane opens, and there's this noise. You think it's the engine. It isn't the engine.

It's four kilometres to the hotel. They've put on a bus with no roof. {fed} stands next to you, holding on to your sleeve and crying at people he knows. There's a man running alongside with a baby. He isn't holding it up to you. He just didn't have time to put it down.

You've been moving for an hour and you can still see the plane.`,
  c: `You're there at five to. There's twenty men in the lobby, all of them looking at the clock over the desk, and {fed} is standing under it with a list.

At noon he shuts the glass door. At a minute past there's a man on the other side of it with a suitcase, waving. {fed} looks at him through the glass, and turns a page.

[{fed1}] "New ones sing," he says, without looking up. "At dinner. On a chair. It's in the schedule."`,
  d: `It's one long table, and it's quieter than you'd think.

They've all got their place. Nobody tells you. You only find out when you've put your hand on the back of a chair and eleven forks stop.

There's men at this table who've won all of it, twice. You've had them on a wall. One of them's peeling an orange, in one go, without looking. There's three empty chairs: one next to him, one at the end by the kitchen door, and one that everybody's very carefully not looking at.`
}), () => ntBy({
  a: () => [
    [`Go and stand on the mound`, { aura: 3, mor: 3 }, 0, `You go up. It's only half a metre. You can see everything from there: the flour line, the bus, the sea, a goat. Behind you, somebody whistles, and somebody else goes *strike one*.

[{ball1}] "Now it's baseball," says {ball1}, shaking his head. But he throws you one. You hit it with your forehead, over the fence, and twenty-two men go completely mad.`, { do: () => ntMood(8), fact: 'Your first camp was on a baseball field. You stood on the mound and headed one over the fence' }],
    [`"Who pays for the balls?"`, () => ({ cash: -3e3, aura: 2, mor: 2 }), 0, `[{ball1}] "We've got nine," says {ball1}. "Eight. One's a bit of a *shape*."

You do it on your phone, standing there, sixty of them. Bibs as well, because there's only the one colour, and it's nearly the colour of the shirts. {ball1} asks you what you want for it. He says he hasn't got anything, he's got a dog.

On the Friday they come. He opens every single box himself. He won't let anybody help.`, { do: () => ntMood(16), why: 'Sixty balls', fact: () => tf('You bought {nat} sixty balls. {ball1}, who looks after them, opened every box himself') }],
    [`"Whose name's under mine?"`, { mor: 2, team: 1 }, 0, () => `They all look at a small man by the fence, tying his shoe.

[{cap1}] "He's forty-one," says {cap1}. "He's played there since there was a *team*. He ironed it off himself. He said he wanted it done properly."

You go over. You ask him what you should know. He thinks about it for a long time.

"The sun," he says. "In the second half it's in *that* corner. So go to the other one."`, { do: () => ntMood(11), fact: 'The shirt they gave you had another man\'s name under yours. He had ironed it off himself' }],
    [`"I don't play on that"`, { aura: 1, mgr: 1 }, 0, `Nobody says anything. {ball1} looks at his flour.

[{cap1}] "No," says {cap1}. "I wouldn't either, if I was you." He goes back to his hardware shop voice. "But if I was you I'd have said it on the *phone*."`, { do: () => { ntMood(-18); } }]
  ],
  u: () => [
    [`Read what it says on the screen`, { fame: 3, mor: -1 }, 0, `You do it in one. You even look down. "Oh my *God*," says the one with the clipboard, and she's got a hand on her chest. "That was so real."

It gets four million views. {F1} sends it back to you eleven times, one time with sad music.`, { do: () => ntMood(6) }],
    [`"Eight thousand. Eighteen if we win."`, { aura: 6, fans: 2, fame: 2 }, 0, `Four heads come out from behind the camera, one after the other.

"We could *use* that?" says the sound man.

"We can't use that," says the clipboard. Somebody uses it. It isn't on the official channel. It's on every other one.`, { do: () => { ntMood(-4); ntS().money = 1; }, fact: 'Asked what the crest means to you, you told the camera what it pays', rx: RXM }],
    [`"Ask me when I've earned one"`, { fans: 4, aura: 2, mor: 2 }, 0, `It isn't on the screen. There's a bit of a silence. The man on the lamp nods, very slowly, and the lamp nods with him.

"...Can you do that again," says the clipboard, "but look *down*?"`, { do: () => ntMood(9) }],
    [`Ask the crew what it means to *them*`, { team: 2, mor: 3 }, 0, `Nobody's ever turned it round. They look at each other. And then the one with the cable, who hasn't said a word all day, says his father took the oath in a gymnasium in Queens, in a suit he'd borrowed from a dead man, and cried so hard he had to sign twice.

It's very quiet in there. The red light's still on.

"*That's* the video," says the clipboard.`, { do: () => ntMood(12) }]
  ],
  b: () => [
    [`Get off and walk`, { fans: 6, aura: 3, fit: -4 }, 0, `You're down before anybody can stop you. It closes over your head like water. There's hands, and there's a lot of names, somebody puts something sweet in your mouth, somebody's kissing your ear. You lose a shoe.

It takes till midnight. Some time after ten you're holding the baby.`, { do: () => ntMood(18), fact: () => tf('You got off the bus in {natn} and walked the last four kilometres. You lost a shoe and held a baby') }],
    [`Stay up there and wave till your arm goes`, { fans: 3, mor: 3 }, 0, `Three hours. You find out that there's nine different ways of waving, and that everybody does number six in the end, the one from the elbow. Next to you {fed}'s run out of tears and is just making the face.`, { do: () => ntMood(9) }],
    [`"What happens if we lose?"`, { aura: 1, mor: 1 }, 0, `{fed} waves at somebody's grandmother.

[{fed1}] "Then it's *quiet*," he says, without stopping. "You don't want to hear it quiet."`, { do: () => ntMood(5) }],
    [`Go downstairs and put your headphones on`, { mor: 1, fans: -4 }, 0, `There's a noise-cancelling button. It doesn't.

Later there's a photo, a bus full of people waving and one dark window. Nobody's written anything under it.`, { do: () => ntMood(-10) }]
  ],
  c: () => [
    [`Sing something filthy, very well`, { team: 4, aura: 3 }, 0, `By the second verse the cook's come out. By the third, {fed} has put his pen down. It turns out that he knows the words. It turns out he knows *worse* words.`, { do: () => ntMood(12) }],
    [`Sing what your mother sings when she's cleaning`, { team: 3, mor: 4 }, 0, `You don't know where it came from. It's just what was in there. You only know half of it, so you sing the half twice.

Nobody bangs on the table. When you get down off the chair, the biggest man in the room's looking for something in his bag, and he's looking for quite a while.`, { do: () => ntMood(12) }],
    [`Open the glass door for the one who's late`, { team: 5, mgr: 1, aura: 2 }, 0, `It's heavier than it looks. The lobby stops breathing.

[{fed1}] "Two for the chair, then," says {fed}, and writes it down.

You do a duet. It's terrible. He tells people about it for ten years, the one who was late, and in his version there's always more snow.`, { do: () => ntMood(8) }],
    [`"I don't sing"`, { aura: 2, team: -4 }, 0, `[{fed1}] "Everybody sings," he says.

You sit there till ten, you and the chair. In the end you go up to bed, and the chair stays there, in the middle of the room, and it's still there at breakfast.`, { do: () => ntMood(-8) }]
  ],
  d: () => [
    [`Sit down next to the orange`, { aura: 5, mor: 2 }, 0, `Eleven forks, in the air.

He peels it to the end. Then he breaks it, and he puts half of it on your plate, and he still hasn't looked at you. The forks go down again.

That's it. That's the whole ceremony. Nobody tells you what it was, and nobody ever sits in that chair again when you're in the building.`, { do: () => ntMood(12), fact: () => tf('At your first dinner with {nat} you sat down next to the man with the orange. He gave you half') }],
    [`The one by the kitchen door`, { team: 3, mor: 1 }, 0, `It's drafty, and you get hit in the back with a tray eleven times. But you're the first one the cook sees, every time she comes out. You've never eaten like that in your life.

On the last night, one of the big ones walks the whole length of the table with his plate. "Budge up," he says. "Is it true about the potatoes?"`, { do: () => ntMood(10) }],
    [`"Whose is that one?"`, { aura: 2 }, 0, `Nobody answers. It goes on for a while. Then the one with the orange says a name. It's somebody who stopped in the summer. It's somebody you had as a *poster*.

"He used to cut my meat up," he says. "When I'd done my hand." He looks at it. "Go on. Sit in it. Somebody's got to."`, { do: () => ntMood(12) }],
    [`Take the plate up to your room`, { mor: -1, aura: 1, team: -3 }, 0, `You eat it on the bed with the television on. It's still very good. At half past nine there's a knock, and there's nobody there, there's just an orange, on the carpet, peeled.`, { do: () => ntMood(-5) }]
  ]
}));
// Two countries: too much of the one over here, too much of the other one over there.
SCF('nt_mid', { n: 'From where from?', k: 'mates', nx: 1, who: '', bg: 'dinner', w: () => `Second night with {nat}`, c: () => ntS().my === ntN() && !!ntOth() && ntc(ntN()).fr + ntc(ntN()).ca > 0 }, () => { const b = NAT[ntOth()]; return `The one across from you's got a mouth full of rice. "So where are you from?" he says.

You say it. {home}.

"No," he says. "Where are you *from* from?"

It's a normal question. He isn't being anything. It's just that you've had it your whole life, on both sides. Over there they say you're from here. And here there's been a name for you since Monday, and it's *${tf('{Otha}')}*, and it's on the tape over your peg.

They've all stopped eating. They'd like to know as well.`; }, () => [
  [`"From the bus between the two"`, { aura: 3, team: 4, mor: 2 }, 0, `He thinks about it. He's got a grain of rice on his chin. "Which *line*?" he says.

You tell him which line. It goes on for an hour. It turns out there's nine of them at that table who were born somewhere else, and nobody'd ever counted.`, { do: () => ntMood(8) }],
  [`"From wherever they're paying"`, { aura: 5, team: -2 }, 0, `It gets a laugh. It's a good laugh. It goes on half a second less than you'd thought.

In the morning there's new tape over your peg. It says CASH. You leave it up. It's better than the other one.`, { do: () => ntMood(-3), rx: RXM }],
  [`Tell them what your building was like`, { mor: 3, team: 3 }, 0, () => `You don't say where. You say there was a radiator that knocked at six in the morning, and somebody on the third floor who fried fish on a Monday, and your mother shouting your whole name out of a window, all of it, first, middle and last, so that you'd know it was serious.

"Oh," he says. He's put his spoon down. "From *there*."`, { do: () => ntMood(9) }],
  [`"Ask me that again and I'll put you in the rice"`, { aura: 3, team: -1 }, 0, `"From *there*, then," he says, and he passes you the salt.`, { do: () => ntMood(1) }]
]);

// ---------- the other one, and the form ----------
SCF('nt_two', { n: "You haven't signed anything", k: 'mates', nx: 1, who: () => fedId(ntN()), bg: 'car', w: 'Wednesday, a number you know better than you should', c: () => !!ntS().my && ntS().my !== ntN() && !ntSwNo(ntN()) && ntc(ntN()).st !== 'shut' }, () => ntBy({
  a: `He's not angry. He's just had an idea, in the car, and he had to pull over.

[{fed1}] "You've played *friendlies*," says {fed}. "For {oth}. I've looked it up. That doesn't count. That's like when you try shoes." A lorry goes past him. "You can still give them back."`,
  u: `[{fed1}] "Hey! Super quick one," says {fed}. There's a slide. There's always a slide. This one says NOT CAP-TIED, and it's got a little padlock on it, and the padlock's open. "So technically? You've only been on, like, a *date* with them."`,
  b: `[{fed1}] "We've spoken to a lawyer," says {fed}. "He's my nephew. He says a friendly isn't a marriage." Behind him somebody shouts that it isn't even an *engagement*.`,
  c: `[{fed1}] "Article nine," says {fed}. "You've played matches for {oth} that don't bind you. That's a door. It shuts the first time you play one that does." You hear him turn it over. "I'm only telling you that it's a door."`,
  d: `[{fed1}] "He's been told that you're *technically* available," says {fed}. She says it like you'd say that a church is technically a building. "He doesn't ask twice. This is me, not asking twice."`
}), () => [
  [`"Then I'm giving the shoes back"`, { aura: 2, fans: -2, fame: 3 }, 8, () => ntBy(NTY2), { do: () => ntYes(ntN()), lk: () => ntSwNo(ntN()), why: 'You changed countries', fact: () => tf('You left {oth} for {nat} before it counted'), rx: RXY }],
  [`"I'm where I am"`, { mor: 2, aura: 1 }, -3, () => `There's a breath. It's a grown-up one.

[{fed1}] "I had to ask," says {fed}. "I'd have asked myself about it at night."`, { do: () => { const c = ntc(ntN()); c.st = 'no'; c.nx = prNow() + 60; c.m = clamp(c.m - 4, 0, 100); }, rx: RXN }],
  [`"What's it worth to you?"`, { aura: 3 }, 1, () => `[{fed1}] "Now you sound like one of *theirs*," says {fed}. ${/[ab]/.test(ntKd()) ? `But {feds}'s already thinking about somebody. You can hear {fedo} thinking about somebody. He's in rice.` : `But {feds} doesn't hang up. Somebody will be in touch, {feds} says. Somebody always is.`}`, { do: () => { const c = ntc(ntN()); c.st = 'wait'; c.at = prNow(); ntQ(/[ab]/.test(ntKd()) ? 'nt_rice' : 'nt_deal', ntN(), 1); }, rx: RXM }],
  [`Tell your own federation that they rang`, { aura: 2 }, -5, () => { const o = ntS().my; return `You just mention it. You mention it like the weather.

An hour later there's a man at your hotel with a new contract for your room, on a higher floor, with a bath. He says it's a coincidence. He's got a *fruit basket*, and he says that's a coincidence too.`; }, { do: () => { const c = ntc(ntS().my); c.m = clamp(c.m + 6, 0, 100); S.cash += 5e3; } }]
]);
SCF('nt_sw', { n: 'One box', k: 'mates', nx: 1, who: () => ch('agent') ? 'agent' : fedId(ntN()), bg: 'lawyer', w: 'An office with a fan in it', c: () => !ntSwNo(ntN()) && ntS().my !== ntN() }, () => `It's one sheet. It's in three languages, and you can read one of them, and you wish you couldn't.

There's your name. There's *from* and there's *to*. And right at the bottom there's a box, and next to the box it says: *I understand that this can only be done once.*

Somebody's put a pen there for you. The fan goes round. Every time it comes past, the paper lifts up a little, as if it'd like to leave.`, () => [
  [`Tick it`, { fame: 4, aura: 1, mor: 1 }, 5, () => `It's a small box. You'd have thought there'd be a sound.

${tf(ntBy(NTY2))}`, { do: () => { const N = ntS(); N.sw = ntN(); ntYes(ntN()); }, why: 'Once, and never again', fact: () => tf('You signed the one form there is, and changed countries for good. You play for {nat} now'), rx: RXY }],
  [`Put the pen down`, { mor: 1 }, -2, `The fan comes round. The paper lifts up.

"You can take it with you," says the man behind the desk. "People do. I had one who carried it round for eleven years. In his *wallet*. He showed me. You couldn't read it any more."`, { rx: RXN }]
]);
const ntMood = d => { const c = ntc(ntN()); c.m = clamp(c.m + d, 0, 100); };

// ---------- your free week ----------
SCF('nt_free1', { n: 'Nine pegs', k: 'mates', nx: 1, who: '', bg: 'dressing', w: 'The training ground, in the break', c: () => !ntOn() }, () => `There's nine of you left.

Everybody else is on a plane. Their boots are gone and their pegs are empty, and it echoes in here, you hadn't known that it echoes. There's the third keeper. There's two kids from the academy who keep saying sorry. There's a left-back with a groin, and a man of thirty-six who retired from all that years ago and has brought *cards*.

[{kit}] "Best two weeks of the year," says {kit}. He's got his feet up on a crate of somebody else's shinpads. "No socks."`, () => [
  [`Stay behind every day and hit them till it's dark`, { fit: -5, mgr: 4, mor: 2 }, 0, `The academy kids collect the balls. On Thursday one of them asks if he can try. On Friday you're the one collecting.

On Monday, when they all come back with their jet lag and their flags, you hit one in training that doesn't make a sound until it's in. {Pal} looks at you. "Who the *hell* have you been playing with?" he says.

"Kids," you say.`, { att: 'sho', fact: 'You spent an international break at the training ground with nine others and two academy kids, hitting them until it got dark', rx: /\b(?:train|work|stay|practice|extra)\b/i }],
  [`Deal me in`, () => ({ cash: S.dl ? 900 : -600, team: 3, mor: 3 }), 0, () => S.dl ? `He's played with everybody you ever had on a wall, and he tells you things, over cards, in the voice of a man reading out a recipe. You learn more in four afternoons than in two years. And you take nine hundred off him.

"Beginner," he says.` : `You learn two things that week. One is what *really* happened in a tunnel in 2014. The other: never play cards with a man who's been in hotels for nineteen years. It's six hundred. He writes you a receipt.`, { do: () => roll1(.45), rx: /\b(?:cards?|deal|play|sit)\b/i }],
  [`Go home and sleep till Thursday`, { fit: 12, mor: 3 }, 0, `You hadn't known you could. You wake up, and it's light, or it's light again. There's a line on your face from the pillow that's still there at training.`, { rx: /\b(?:sleep|home|rest|bed)\b/i }],
  [`Get on a plane yourself. Not that one.`, { mor: 6, fit: -3 }, 0, () => `Four days. You look at the board as if it's a menu.`, { do: () => ntNowQ('nt_free2', ntN()), rx: /\b(?:plane|fly|travel|trip|away|vacation|holiday)\b/i }]
]);
SCF('nt_free2', { n: 'Four days', k: 'party', nx: 1, who: '', bg: 'airport', w: 'The break. Everybody else has got a flag on', c: () => !ntOn() }, () => `Four days with nothing in them. You can't remember when you last had four days with nothing in them.

There's men in this airport in national-team tracksuits, pulling identical bags. One of them nods at you. "Injured?" he says.

"No," you say. He doesn't know where to put that.

{F1} is on the phone. {F1}'s already found a flight. {F1s} found it before you *had* four days.`, () => [
  [() => `{home}`, { mor: 9, fit: -4, cash: -2400 }, 0, () => `Nobody's told them you're coming. You stand on the corner like somebody who's waiting for a bus.

It takes four minutes. A window goes up. Then you hear your name, and it's got all three of your names in it.

You sleep in a bed that stops at your shins. Somebody's kept your cup. On the second night you're on the court where it started, and there's a kid there, nine, ten, who takes the ball off you twice, and he hasn't got a clue who you are, and he tells you to pass it.`, { fact: () => `You spent an international break back in ${homeName()}, while everybody else was playing for their country`, rx: /\b(?:home|bronx|new york|back)\b/i }],
  [`Somewhere with a sea in it`, { mor: 6, fit: 9 }, 0, `You do nothing. You're very bad at it on the first day and a bit better on the second. On the third day a man brings you a fish and asks what you do, and you say you're between things.

There's a television over the bar. It's got a match on. You move your chair, so that you're looking at the water.`, { do: () => { S.cash -= 3800; if (chance(.4 + S.fame * .004)) { S.pap0 = prNow(); paper(`${last().toUpperCase()} HAS GOT HIS FEET UP`, `The rest of them are playing for their country. ${last()} is playing with a straw.`, { o: 'The Daily Whistle', y: 't' }); } }, rx: /\b(?:beach|sea|sun|island|ibiza|miami)\b/i }],
  [`Stay. Watch it. On your own sofa, with the sound off.`, { mor: -2, aura: 1 }, 0, () => `${ntM(ntN()) < .4 ? `You have to look for it. It's on channel eight hundred and four, after the ${NTSP[ntN()] || 'weather'}, and the man who's doing the commentary is also the one who sells the drinks. You can hear him give change.` : `It's on every channel. They show the bench, and they stay on it a bit longer than they need to, and there's a gap on it. It isn't *your* gap. It's just a gap. You know what they're doing.`}

They stand there for the song. You know the song. You find out how much of it you know.

You turn it off after ten minutes. You turn it on again after twelve.`, { do: () => { ntS().saw = prNow(); }, fact: () => tf('You watched {nat} play without you, on your own sofa, with the sound off'), rx: /\b(?:watch|tv|sofa|couch|stay)\b/i }],
  [`Wherever {f1} says. No questions.`, { mor: 7, fit: -9, aura: 2 }, 0, () => `It's got a boat in it, a karaoke machine, a man called Speedy and a goat. You aren't sure about the order.

You're back on the Monday with a stamp on your hand that won't come off, and sunburn in the shape of somebody else's sunglasses. The coach looks at the hand. He looks at the face.

"Quiet week?" he says.`, { do: () => { S.cash -= 5200; fact('A free international week with the crew: a boat, a karaoke machine, a man called Speedy and a goat'); }, rx: /\b(?:party|crew|boys|friends|whatever|club)\b/i }]
]);

// ---------- a whole summer of it ----------
const NTTR = {
  a: `He doesn't ring. He's at the door. He's *at your door*, on another continent, in a tie, with the list in a plastic sleeve so that nothing happens to it.

[{fed1}] "We're going to {nttr}," says {fed}. "*Us.* I had to sit down on the plane, and I was already sitting down."`,
  u: `It's a proper video this time. There's a drone in it. It flies over a cornfield and a bridge and a kid with a ball, there's your name, and there's an eagle.

[{fed1}] "So that's the *teaser*," says {fed}. "{Nttr}. Twenty-six guys. We start on the tenth."`,
  b: `You can't hear him. You can hear a car horn, somebody's trumpet, a lot of pots. He's holding the phone up. He's holding it up so that you know.

[{fed1}] "{Nttr}," shouts {fed}. "*{Nttr}!*" Then he drops it.`,
  c: `[{fed1}] "{Nttr}," says {fed}. "Twenty-six men. Up to six weeks. Bring a book." There's the pen. There's a bit more air in it than usual. "I've waited for this one," he says. "I don't say that normally."`,
  d: `They do it live, on television, on a stage, with a light on him. He's got twenty-six cards. He turns them over one by one, and he doesn't hurry. You watch it standing up, in your kitchen, with a spoon in your hand.

He gets to nineteen. He looks into the camera. He says your name.

You don't know where the spoon is.`
};
SCF('nt_tour', { n: () => DATA.tours[ntS().tr]?.n || 'The tournament', k: 'mates', nx: 1, who: () => fedId(ntN()), bg: () => ntBy({ a: 'home', b: 'phone', c: 'phone', d: 'kitchen', u: 'phone' }), w: 'May', c: () => ntc(ntN()).st !== 'shut' }, () => ntBy(NTTR), () => [
  [`"I'm in"`, { mor: 9, fame: 3 }, 8, () => ntBy({ a: `He nods. He keeps nodding. Then he takes the list out of its sleeve, there on your doormat, and asks if you've got a pen, because he'd like you to be the one who writes it.`, u: `[{fed1}] "I'm going to *cry*," says {fed}, in the voice of somebody who's looking for the right slide for it.`, b: `He's found the phone again. You say it. He repeats it to a street.`, c: `[{fed1}] "Good," he says. And then he does something that he's never done. He says it again. "Good."`, d: `It's in the sink. It was in the sink the whole time. Your phone's ringing, and the other one, and somebody's leaning on the doorbell and not letting go.` }), { do: () => { ntYes(ntN(), { tour: 1, q: 1 }); S.mytour = ntS().tr; }, lk: () => ntSwNo(ntN()), why: 'A tournament', rx: RXY }],
  [`"What does it pay?"`, 0, -2, () => [() => tf(ntBy({ a: `[{fed1}] "Everything we get," says {fed}. "We've put it to a vote. It's divided by twenty-six, and one for {ball1}."`, u: `[{fed1}] "So the tournament pool's *significant*," says {fed}. It's the first number with a comma in it that they've stayed on.`, b: `[{fed1}] "The government's giving you all a *car*," says {fed}. "It's the same car. It's twenty-six of the same car."`, c: `[{fed1}] "It depends how far you get," says {fed}. "Like everything."`, d: `[{fed1}] "Four hundred thousand each, if you win it," says {fed}. "Nobody's ever remembered the number afterwards."` })), [
    [`"Then I'd better win it"`, { aura: 4, mor: 5 }, 5, `[{fed1}] "That's the idea," says {fed}. It's the closest you've come to hearing {fedo} laugh.`, { do: () => { ntYes(ntN(), { tour: 1, q: 1 }); S.mytour = ntS().tr; }, lk: () => ntSwNo(ntN()), rx: RXY }],
    [`"I make that by lying on a beach"`, { aura: 4, fans: -6, fame: 4 }, -14, () => ntBy(NTPN), { do: () => { ntNo(ntN(), 'money', { q: 1 }); ntPub(ntN(), 'me'); }, why: 'You play for money', rx: RXN }]
  ]], { rx: RXM }],
  [`"I need a summer. My body needs a summer."`, { fit: 20, fans: -3, mor: -2 }, -8, () => ntBy({ a: `He looks at his shoes. They're his good shoes.

[{fed1}] "I'll write that you said you're sorry," says {fed}.

You hadn't said it. You say it now.`, u: `[{fed1}] "I'm going to need a *minute*," says {fed}. All the other windows go dark at once.`, b: `You say it twice, because of the pots. And then, slowly, one after the other, the pots stop.`, c: `[{fed1}] "There's four years between them," says {fed}. "I'm only saying that so you've heard it."`, d: `He goes on to number twenty. You see it on the repeat, afterwards: the card with your name on, face down, on the edge of the table, and his hand on it.` }), { do: () => { ntNo(ntN(), 'legs', { q: 1 }); ntPub(ntN()); ntQ('nt_couch', ntN(), 2); }, why: 'You want a summer', rx: /\b(?:no|rest|summer|tired|body|legs|nah|holiday|skip)\b/i }]
]);
SCF('nt_couch', { n: 'It\'s on in every bar', k: 'party', nx: 1, who: '', bg: 'beach', w: 'June, a town with a sea', c: () => !S.mytour }, () => `You picked a place with nobody in it. It's got one bar, and the bar's got one television, and the television's been out on the pavement since the opening match, with an extension lead running through the fish shop.

Everybody's there. Everybody. The priest's got a shirt on over the other shirt.

You're holding a melon. You only came down for a melon.

"*You*," says the man from the fish shop. He looks at the television. He looks at you. He looks at the television again, as if you've fallen out of it. "What are you doing *here*?"`, () => [
  [`"Same as you. Sit down, it's starting."`, { mor: 4, fans: 3 }, 0, `Somebody brings a crate. You sit on the crate. By half-time you've explained offside with olives, by the end there's an old woman holding on to your arm, and she's got nails like a hawk.

It's the best seat you've had all year. You think about that on the hill, with your melon.`, { rx: /\b(?:watch|sit|same)\b/i }],
  [`"I play for money. They don't pay for June."`, { aura: 4, fans: -2 }, 0, `He translates it for the priest. The priest thinks about it.

"He says you should've asked *him*," says the fish man. "He's been doing it for nothing for forty years. He says the food's all right."`, { rx: RXM }],
  [`Go back up the hill with the melon`, { mor: -4, fit: 4 }, 0, `You can hear it from up there. You don't need the television. You know the sound of a corner. You know the sound of a miss. There's one sound, later on, when it's dark already, and you stand there with a knife in your hand and half a melon, and you don't need anybody to tell you what that was.`, { fact: 'You spent the summer of a tournament on a hill with a melon, listening to it' }]
]);

// ---------- you ring them ----------
const NTBK = {
  y: { a: `It doesn't even ring. He picks up before it rings.

[{fed1}] "I was just looking at it," says {fed}. "The phone."`, u: `You get put on hold. The music on hold's your own highlights, with a guitar. Then: "Oh my *God*," says {fed}. "Hi."`, b: `[{fed1}] "Say it again," says {fed}. "Not to me. Wait. *Wait.*" You can hear a window going up.`, c: `[{fed1}] "I've got your form here," says {fed}. "I never filed it. I'm not a man who doesn't file things."`, d: `[{fed1}] "I wondered which day it'd be," says {fed}. "I had Thursday."` },
  m: { a: `It rings for a while. When he picks up, he doesn't say your name. He says *yes?*, like you'd say it to the gas man.`, u: `You get somebody called Kyle. Kyle's going to pass it on. You ring again on Thursday, and you get Kyle.`, b: `[{fed1}] "I know who it is," says {fed}. It's quiet where he is. You've never heard it quiet where he is.`, c: `[{fed1}] "Yes," says {fed}. He lets it stand there, on its own.`, d: `[{fed1}] "He's in a meeting," says {fed}. "He's been in it since you said no."` },
  n: { a: `*The number you have dialled.* You try it again. You try it with a one in front. He's got a new number. He didn't tell you.`, u: `*You've been removed from this workspace.*`, b: `It gets picked up. Nobody says anything. You can hear the street. Somebody puts the phone down on a table, very carefully, and goes away, and leaves you there with the street.`, c: `[{fed1}] "The list's full," says {fed}. "It's full until about 2040."`, d: `[{fed1}] "Who?" says {fed}. She isn't being rude. It's how they do it.` }
};
const ntHot = n => { const c = ntc(n); return c.m >= 38 && c.st !== 'shut' ? 'y' : c.m >= 14 ? 'm' : 'n'; };
SCF('nt_back', { n: 'You ring them', k: 'mates', nx: 1, who: () => fedId(ntN()), bg: () => homeBG(), w: 'You do it standing up', c: () => ntS().my !== ntN() }, () => { const w = ntWant(ntN()) > -5; return ntBy(NTBK[ntHot(ntN())]) + (ntHot(ntN()) === 'n' ? '' : !w ? `

[{fed1}] "I'll be honest with you," says {fed}. "There's {n1} better than you at the moment. In your position. Without counting the injured ones."`.replace('{n1}', numw(clamp(Math.round(-ntWant(ntN()) / 2) + 2, 3, 19))) : ''); }, () => { const h = ntHot(ntN()), w = ntWant(ntN()) > -5; return h === 'n' ? [
  [`Say it in public. In front of everybody.`, { fame: 2, aura: -2, mor: 1 }, 0, () => `You do it on your own phone, in the car, in one go, and you don't look at it again before you post it. *I said no. I was wrong about some of it. I'd like to be asked again.*

It's the "some of it" that does it, people say later. Nobody would've believed all of it.`, { do: () => { const c = ntc(ntN()); c.m = clamp(c.m + 28, 0, 100); if (c.st === 'shut') { c.st = 'no'; c.r = 2; } c.nx = prNow() + 4; post('phone', 'I said no. I was wrong about some of it. I\'d like to be asked again.'); }, fact: () => tf('You told everybody in public that you were wrong to say no to {nat}'), rx: /\b(?:sorry|apolog\w*|public|post|wrong)\b/i }],
  [`Hang up`, { mor: -2 }, 0, `Some doors you only hear shut when you go back to them.`]
] : [
  [`"I want to play"`, () => h === 'y' && w ? { mor: 6 } : { mor: -1 }, () => h === 'y' ? 8 : 3, () => h === 'y' && w ? ntBy(NTY2) : !w ? `[{fed1}] "Good," says {fed}. "Then you know what to do about it. We watch. We've always watched." And {feds} tells you a goal of yours, in detail, that you'd thought nobody had seen.` : `[{fed1}] "Now you want to," says {fed}. There's a long bit where nobody says anything, and you don't fill it, and that's probably the best thing you do all week. "Play well on Sunday. Then ring me again. And then I'll have to pick *up*."`, { do: () => { const c = ntc(ntN()); if (h === 'y' && w) ntYes(ntN()); else { c.m = clamp(c.m + 14, 0, 100); c.st = c.st === 'shut' ? 'no' : c.st; c.nx = prNow() + 4; } }, lk: () => ntSwNo(ntN()), why: 'You rang them yourself', rx: RXY }],
  [`"I'd play. If there was something in it."`, { aura: 2 }, -2, () => /[ab]/.test(ntKd()) ? `[{fed1}] "There's a man," says {fed}, after a while. "He's in rice."` : `[{fed1}] "I'll give your number to somebody," says {fed}. You can hear {fedo} holding the phone a bit further away.`, { do: () => { const c = ntc(ntN()); c.st = 'wait'; c.at = prNow(); ntQ(/[ab]/.test(ntKd()) ? 'nt_rice' : 'nt_deal', ntN(), 1); }, lk: () => ntSwNo(ntN()), rx: RXM }],
  [`"Wrong number"`, { mor: -1 }, -3, `[{fed1}] "No, it isn't," says {fed}.`]
]; });
SCF('nt_ret', { n: 'The last one', k: 'mates', nx: 1, who: () => fedId(ntN()), bg: 'dressing', w: 'You write it on your phone', c: () => ntS().my === ntN() }, () => `*After ${ntc(ntN()).fr + ntc(ntN()).ca} games.* You've got that far. You've had that far since ten o'clock.

There's a photo you want to put with it. It's the first one. Your ears are enormous.`, () => [
  [`Three lines and the photo`, { fans: 3, mor: 1 }, 4, () => ntBy(NTRT), { do: () => { post('nation', 'It was an honour. I mean the bus as well.'); ntRet(ntN()); }, rx: /\b(?:post|send|photo|honou?r|thank)\b/i }],
  [`"I play for money, and I've got enough caps"`, { aura: 4, fans: -5, fame: 2 }, -8, () => ntBy(NTRT), { do: () => { chirp(S.p.n, ntMe(), 'I play for money, and I\'ve got enough caps.'); ntRet(ntN()); }, rx: RXM }],
  [`Delete it`, { mor: 3 }, 1, `You delete it. You keep the photo. You put it on the fridge.`, { rx: RXN }]
]);

SCF('nt_free3', { n: 'They have taken the grass', k: 'mates', nx: 1, who: '', bg: 'stands', w: 'Thursday, an empty stadium', c: () => !ntOn() }, () => `You've got a key card for the building and nothing to do, so you go and look at the ground. You've never seen it with nobody in it.

There's no pitch. There's a hole where the pitch was, the size of the pitch, and eleven lorries.

[{ground1}] "Every time there's a break," says {ground1}, who's looked after the grass for twenty-six years. "They play four concerts on it, and then they ask me why it's *tired*." There's a strip of the new one over his arm, like a towel. A metre of that costs more than your first car. "Do you want to lay a bit? You've got to kneel."`, () => [
  [`Kneel down`, { mor: 5, aura: 1 }, 0, `It's cold, it's heavy, and it smells of a field in another country, because that's where it was on Tuesday. He shows you how you push it up against the next one, so that there's no line. You do four metres. He does forty.

[{ground1}] "That bit's yours," he says. It's left of the box, at the north end. "If you slip there, it's your own fault."`, { fact: () => 'You laid four metres of the new pitch yourself, on your knees, left of the box at the north end', rx: /\b(?:yes|kneel|sure|ok|lay|help|let'?s)\b/i }],
  [`"What's under it?"`, { aura: 2, mor: 2 }, 0, `[{ground1}] "Sand," he says. "Pipes. And a boot."

He shows you. They found it in 2011, under the penalty spot, size thirty-nine, with somebody's initials burnt into the sole. Nobody's ever rung about it.

"You'd think you'd notice," he says. "Walking home."`, { rx: /\b(?:under|what'?s|below|find|found)\b/i }],
  [`Lie down where the centre spot would be`, { mor: 5, fit: 3 }, 0, `It's damp. You look up, and there's a rectangle of sky with eighty thousand seats round it, and all of them are folded up.

Somewhere a lorry's going backwards. You stay there for a while.

[{ground1}] "Everybody does that," says {ground1}, when you get up. He doesn't say who. "They all think they're the first one."`, { rx: /\b(?:lie|sit|centre|center|middle)\b/i }],
  [`Post a picture of the hole`, { fans: 2, fame: 1, mgr: -3 }, 0, `*New office*, you write. It's got two hundred thousand likes when you get to the car, and there's a call from the club when you get home. There's a *contract*, it turns out, about who's allowed to show the grass.`, { post: ['stands', 'New office'], rx: /\b(?:post|picture|photo|story|pic)\b/i }]
]);
SCF('nt_free4', { n: 'Eleven seconds', k: 'mates', nx: 1, who: 'gaffer', bg: 'classroom', w: 'The break, nine in the morning', c: () => !ntOn() && !S.p.inj }, () => `[{coach}] "Sit," says {coach}. He's got two weeks, nine players and a projector, and he isn't a man who can sit at home.

It's one clip. It's you. It's eleven seconds long, from a match you won, on a night you remember as a good one. ${gkp() ? `You come for a cross, you don't get there, and you stop.` : dfp() ? `Your man goes past you, and you stop.` : `You lose the ball on the edge of the box, and you stop.`}

He plays it again. You stop again.

By the sixth time you can't look at anything else. You're standing there with your hands on your hips, as if somebody's coming to collect you.`, () => [
  [`"Play it again"`, { mgr: 5, mor: 1 }, 0, `He plays it again. He plays it until you've stopped seeing a footballer and you're just seeing a man who's stopped.

Then the light goes on. Outside he's put down a strip of white tape, four metres of it, from where you were standing to where you should've been.

[{coach}] "That's all," he says. "I'm not asking for five."`, { att: 'def', why: 'Four metres of tape', rx: /\b(?:again|once more|show me|one more)\b/i }],
  [`"We won that one"`, { mgr: -4, aura: 3 }, 0, `[{coach}] "We did," he says. "Do you want to know how many we'd have won without those eleven seconds?"

He's got a number. Of course he's got a number.`, { rx: /\b(?:won|win|result|three points)\b/i }],
  [`"I was tired"`, { mgr: 1, mor: -1 }, 0, `[{coach}] "He's tired," he says. He's pointing at somebody who's running past you on the wall, with grey in his beard, after your ball. "He's thirty-four. He's got a bad back." He plays it one more time, only for the beard.`, { rx: /\b(?:tired|legs|cooked|exhausted)\b/i }],
  [`"Show me somebody who does it right"`, { mgr: 3, mor: 2 }, 0, `He's been hoping you'd say that. The second clip's ready. It's in black and white, and nobody in it has got a name on his back. A man loses the ball. You've never seen anybody that angry about four metres.

[{coach}] "He sold insurance," he says. "On weekdays."`, { att: 'men', rx: /\b(?:show|who|right|how|example)\b/i }]
]);
// One of the free weeks you have not had for a while. Nothing, if you have had them all: then it is just a quiet week.
const ntFree = () => { const N = ntS(), F = N.fs = N.fs || {}, n = prNow(), l = shuffle(['nt_free1', 'nt_free2', 'nt_free3', 'nt_free4']).filter(k => n - (F[k] || -999) > 230 && (k !== 'nt_free4' || !S.p.inj)); if (!l[0]) return ''; F[l[0]] = n; return l[0]; };
