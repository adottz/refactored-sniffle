// Road to GOAT: what happens there. The places that are always open: dinner, clubs, roofs, shops, the cage, the bodega, the old street.

// ---------- dinner ----------
OUT('o_din1', 'din', { n: 'The next table', bg: 'dinner', w: 'Between the bread and whatever comes after the bread' }, () => tf(`The man at the next table's been looking at you since the olives. He's cutting his meat very small. In the end he puts the knife down.

[Man at the next table] "I pay for that," he says. He means you. "I pay for the season ticket, I pay for the television, my boy's got the shirt. So I pay for your fish."

His wife's looking at the ceiling like it's a film.`), () => [
  [`"Then you choose the wine."`, { aura: 3 }, 0, `It takes him a second. Then he waves the waiter over, and he takes it *very* seriously; he asks about the year. He sends over something that costs eleven euros and tastes like a fence.\n\nYou drink it. You raise the glass. His wife's laughing so hard that she's had to turn her chair round.`, { do: () => { oDr(1); aud('casual', 4, 'You let a fan pick your wine'); oHot(9, 'A fan said he paid for your dinner, so you let him choose the wine', 1); }, rx: /wine|choose|drink|joke/i }],
  [`Pay for his table on the way out. Say nothing.`, { mor: 2 }, 0, `You're in the car when he comes running out with the bill in his hand and his napkin still in his collar. He knocks on the window. He's furious.\n\n[Man at the next table] "Now I can't *complain* any more!" he says.`, { do: () => { oPay(140); aud('casual', 6, 'You paid for his dinner'); aud('press', 2); }, why: 'You took his only hobby', rx: /pay|bill|his table/i }],
  [`"You want your money back? Get in line."`, { aura: 1 }, 0, `He nods. He nods for quite a while. He picks the knife up again.\n\nIt's in a fan forum by midnight. He's written it up very fairly, which is worse. Four hundred replies. Two hundred and ten of them are on your side.`, { do: () => { oHot(26, 'You told a fan in a restaurant to get in line for his money back'); aud('ultra', -3); aud('online', 1); }, rx: /money|line|back|leave me/i }]
]);
OUT('o_din2', 'din', { n: 'The whole room\'s bill', bg: 'dinner', w: 'Eleven at night, coffee', c: () => oCr().length > 0 }, () => tf(`The waiter puts the bill in the middle of the table. It's face down. It's thick.

Nobody looks at it. {ow1} starts looking for something in a jacket. ${oWn() > 1 ? '{ow2} has to go to the toilet, suddenly. ' : ''}There's a silence, and it's got a shape. Every silence like this for a year's had the same shape, and it's you.`), () => [
  [`Take it. Like always.`, {}, 0, () => tf(`You don't even turn it over. You put the card on it and go on talking.

"I had you next time," says {ow1}.

"I know."

There's been about forty next times. You wouldn't swap one of them. You just noticed it tonight, that's all.`), { do: () => { oPay(620); trust(oCr()[0].id, 2); }, rx: /pay|take|always|card/i }],
  [`Turn it over. "Six hundred and twelve. Who had the lobster?"`, { mor: 1 }, 0, () => tf(`"It was *there*," says {ow1}.

"It was in a tank."

"It was looking at me."

You split it. {ow1} pays a hundred and four euros in fives and coins and one gift card, and for the rest of the night walks around like a man who owns a building.`), { do: () => { oPay(300); trust(oCr()[0].id, 5, 'You let them pay their own share, for once'); }, why: 'They paid. It mattered', rx: /split|who|half|share|lobster/i }],
  [`Leave the table and see what happens`, { mor: 2 }, 0, () => tf(`You stand outside in the cold for nine minutes. Through the window you can see {owl}, and a conversation with a lot of hands in it. A shoe comes off. There's money in the shoe.

{ow1} comes out holding the receipt up like a cup. "PAID," {ow1} says. "Paid it. Frame it. I want it *framed*."`), { do: () => trust(oCr()[0].id, 4, 'You made them pay for once'), rx: /leave|outside|wait|go/i }]
]);
OUT('o_din3', 'din', { n: 'He knows who\'s in the corner', bg: 'dinner', w: 'Half past nine, table by the kitchen', c: () => S.fame > 30 }, () => { const r = rivalOf(S.club); return tf(`The waiter bends down as if you'd asked him about the fish.

[Waiter] "In the corner, behind the plant," he says. "Two men. One of them's the sporting director of ${r ? tname(r) : 'the other lot'}. The other one asked me what you drink."

You don't look. You *really* don't look. There's a plant, and there's an ear next to it.`); }, () => [
  [`Order something ridiculous, loudly`, { aura: 2 }, 0, `"And a raw egg," you say. "In a glass. Like always."\n\nBehind the plant a pen's moving.\n\nThree weeks later there's a line in a scouting report that somebody leaks: *Unusual diet. Ask about eggs.*`, { do: () => { did('eggs'); aud('online', 3); }, fact: 'A rival club\'s scouting report says you drink raw eggs. You made it up in a restaurant', rx: /order|egg|joke|loud/i }],
  [`Send them a bottle, with a note: *Not for sale. Cheap, though.*`, { aura: 3 }, 0, () => tf(`The plant shakes. When you leave, the older one raises his glass, two centimetres, like a man who's bought a lot of things that weren't for sale.

{Agent} rings the next morning before eight. "What did you *do* last night?" says {agent}. "My phone's melting."`.replace(/\n\n\{Agent\}[\s\S]*/, m => ch('agent') ? m : '')), { do: () => { oPay(180); act('tapw', '', { quiet: 1 }); aud('boss', -3, 'You sent a rival\'s director a bottle'); kn('spot', 'A rival club\'s director had dinner two tables from you, and you sent him a bottle', { n: 12, r: .5, h: 40, st: 2 }); }, rx: /bottle|note|send|drink/i }],
  [`Tell the club before somebody else does`, { mgr: 1 }, 0, `You send one line to the press officer from the toilet. The answer comes back before you've washed your hands: *Thank you. Finish your fish.*\n\nIt's the shortest night's work anybody at the club's had all year.`, { do: () => aud('boss', 5, 'You told them before they heard'), rx: /club|tell|press officer/i }]
]);
OUT('o_dinm', 'din', { n: 'She\'s wearing the coat', bg: 'dinner', w: 'Early, because she eats at seven', c: () => oHas('mom'), wt: 9, cd: 60 }, () => tf(`She's got the good coat on, and she won't give it to the man. She's been in places where you don't give your coat to the man.

[Mom] "Forty-one," she says. She's reading the menu from the right. "For *chicken*. Is it a famous chicken?"

"Mom."

[Mom] "I'm asking. Did it play for somebody?"`), () => [
  [`"Order what you want. I mean it."`, { mor: 3 }, 0, `She orders the soup. It's the cheapest thing on there. Then she looks at you, and at the soup, and she calls him back.\n\n[Mom] "And the chicken," she says, like somebody jumping off a roof.\n\nShe eats all of it. She says it's dry. She asks if she can have the box.`, { do: () => trust('mom', 4, 'She had the famous chicken'), rx: /want|order|mean it|whatever/i }],
  [`Ask her what she did with the first money you sent`, { mor: 4 }, 0, `She folds the napkin. She unfolds it.\n\n[Mom] "I paid the electric," she says. "And then I sat down on the kitchen floor, and I put every light on. All of them. In the day."\n\nThe waiter comes, sees something, and goes away again. He's good at his job.`, { do: () => trust('mom', 6, 'She told you about the lights'), fact: 'With the first money you sent, your mother paid the electricity bill and put every light on in the day', rx: /money|first|ask|sent/i }],
  [`Tell her you're tired. Really tired.`, {}, 0, () => tf(`She doesn't say anything clever. She moves her chair round to your side of the table, like you're six, and cuts your meat.

There's a table of bankers watching. You let her. You eat it.`), { do: () => { bump('mor', 6); trust('mom', 5, 'You told her you were tired'); }, rx: /tired|sad|hard|truth/i }]
]);
OUT('o_din4', 'din', { n: 'Him again', bg: 'dinner', w: 'Half past ten, a full room', c: () => S.fame > 18 }, () => tf(`There's a guy going from table to table with a phone on a stick. He's reviewing the place. He's got a ring light. You can see it coming towards you across the room, like a small, stupid moon.

[Guy with a ring light] "NO WAY. Guys. GUYS. Look who's here. Rate the lamb, bro. Out of ten. For the people."

You've got lamb in your mouth.`), () => [
  [`"Four."`, { mor: 1 }, 0, `The kitchen door opens. The chef's a very small woman with very big forearms. She looks at you across eleven tables.\n\nThe next day the restaurant's put a sign in the window: *FOUR OUT OF TEN.* There's a queue round the block. She sends you a lamb. A whole one.`, { do: () => { oHot(14, 'You gave a restaurant\'s lamb four out of ten, and now there\'s a queue round the block', 1); aud('online', 4); }, rx: /four|bad|number|\b[1-6]\b/i }],
  [`"Turn it off, please. I'm eating."`, {}, 0, `He keeps filming for one second too long. Everybody in the room sees the second.\n\nHe posts it anyway. The title's *HE WAS SO RUDE???* The comments are on your side, for once: eleven hundred people telling him what you'd wanted to tell him.`, { do: () => { oHot(12, 'You asked a food blogger to stop filming you while you ate', 1); aud('casual', 2); }, rx: /off|stop|please|eating/i }],
  [`Take the stick. Review *him*.`, { aura: 3 }, 0, `"The jacket's a six. The shoes are asking for help. The light's *lovely*." You walk round him once. "Very dry. Bit salty. Seven."\n\nHe's so happy that he can't speak. It's the only time that's happened. It's the most watched thing he's ever made.`, { do: () => { oHot(16, 'You took a food blogger\'s camera and reviewed him', 1); aud('online', 8); }, rx: /review|stick|him|take/i }]
]);
OUT('o_dind', 'din roof', { n: 'Phones face down', bg: 'dinner', w: 'A small table, a candle that keeps going out', c: () => !!oD() && oWn() === 1, wt: 5, cd: 45 }, () => tf(`${pick([`{Ods} orders for both of you, and doesn't ask.`, `{Ods}'s twenty minutes late and doesn't say sorry. {Ods} says "I couldn't find anything that was good enough", and it takes you a second to realise that's a compliment.`, `The candle goes out. {odt} lights it with a lighter {ods} says {ods} hasn't got.`])}

[{odt}] "Rule," {ods} says. "Phones face down. First one to touch it pays."

You put yours down. It starts to shake. It walks across the table on its own, four centimetres, five. You're both looking at it.`), () => [
  [`Leave it. Let it fall on the floor.`, { mor: 4 }, 0, () => tf(`It goes over the edge. It lies there, face down, buzzing at a stranger's shoes.

[{odt}] "OK," {ods} says. It's quiet, and it's got a different sound to everything before it. "OK. Hi."

It was your agent. It was the agent eleven times. It was about boots.`.replace(/It was your agent[\s\S]*$/, m => ch('agent') ? m : 'It was a man about a boiler. Eleven times.')), { do: () => { trust(oD().id, 8, 'You let the phone fall on the floor'); if (oD().rl) { oD().rl.a = clamp((oD().rl.a || 0) + 9, 0, 100); } oLow(); }, why: 'You let it ring', rx: /leave|ignore|floor|let/i }],
  [`Turn it over. Just to look.`, {}, 0, () => tf(`It's ${typeof rlOther === 'function' && rlOther(oD()) ? `a picture. It's from ${rlOther(oD())}. It's a picture of a pizza, with one slice gone, and *guess who's sorry now*` : 'Rico, or somebody like him, asking how long you boil an egg'}.

[{odt}] "Expensive egg," {ods} says, and waves for the menu. {Ods} orders a second dinner, to take away.`.replace('Rico, or somebody like him,', crewL()[0] ? nm1(crewL()[0].id) : 'your cousin').replace('Expensive egg', typeof rlOther === 'function' && rlOther(oD()) ? 'Good pizza?' : 'Expensive egg')), { do: () => { oPay(190); trust(oD().id, -3, 'You looked at your phone'); const n = typeof rlOther === 'function' && rlOther(oD()); if (n && oD().rl) { oD().rl.j = clamp((oD().rl.j || 0) + 14, 0, 100); if (typeof rlHint === 'function') rlHint(oD(), n); } }, rx: /look|phone|check|turn/i }],
  [`Ask {odo} something nobody's asked {odo} this year`, { mor: 2 }, 0, () => tf(`You ask what {ods} wanted to be when {ods} was nine.

{Ods} doesn't laugh it off. {Ods} looks at the candle. It takes a while. "A person who's *invited*," {ods} says. Then: "Don't use that."

You don't use it. You remember it, though.`), { do: () => { trust(oD().id, 6, 'You asked a real question'); if (oD().rl) { oD().rl.a = clamp((oD().rl.a || 0) + 7, 0, 100); oD().rl.sec = 'wanted to be somebody who gets invited'; } oLow(); }, fact: () => oD() && `When ${nm1(oD().id)} was nine, all ${prn(oD(), 's')} wanted was to be a person who gets invited`, rx: /ask|question|dream|nine|child/i }]
]);
OUT('o_din2d', 'din club roof', { n: 'Table for three', bg: 'dinner', w: 'Your idea', c: () => oD2().length > 1, wt: 12, cd: 40 }, () => tf(`You brought both of them. At the time, in the shower, it seemed like something a grown man could do.

{odt}'s on your left. {od2}'s on your right. They've said hello. They've said they love each other's shoes. Now they're both looking at you, with the same face, like two people waiting for a bus that's late.

[{od2}] "So," says {od2}. "How do you two know each other?"`), () => [
  [`"I see both of you. I didn't want anybody finding out from a phone."`, { aura: 3 }, 0, () => tf(`Nobody drops anything. A waiter comes, understands the whole thing in half a second, and leaves the bread.

[{odt}] "That's either the most honest thing anybody's ever said to me," {odt} says, "or the laziest."

[{od2}] "Both," says {od2}.

They look at each other. They start laughing. It's not at you, exactly. It isn't *not* at you.`), { do: () => { for (const c of oD2()) { trust(c.id, 1, 'You told them both, at one table'); if (c.rl) { c.rl.x = Math.max(c.rl.x || 0, 1); c.rl.j = clamp((c.rl.j || 0) + 8, 0, 100); c.rl.kn = 1; } } oHot(30, 'You had dinner with two dates at the same table'); }, why: 'It\'s out in the open', rx: /both|truth|honest|see you|seeing/i }],
  [`"She's my cousin."`, { mor: -3, aura: -4 }, 0, () => tf(`[{odt}] "Whose cousin?" says {odt}.

You point. You point at the wrong one. Or the right one. They both turn and look at your finger.

[{od2}] "He had his tongue in my mouth on Tuesday," says {od2}, quite calmly, to the waiter. "So. *Close* family."

They leave together. They leave in the same taxi. You can hear them from the kerb.`), { do: () => { for (const c of oD2()) { trust(c.id, -16, 'You said they were your cousin'); if (c.rl) { c.rl.f = clamp((c.rl.f || 0) + 34, 0, 100); c.rl.lie = 1; c.rl.st = 'cool'; } } oHot(46, 'Your two dates left the restaurant together, without you'); }, why: 'They\'re friends now. That\'s worse', rx: /cousin|friend|sister|lie/i }],
  [`Go to the toilet, and out of the window`, { aura: -5 }, 0, () => tf(`It's a small window. You're a big person. There's a moment, half in, half out, over a bin, when you see yourself from outside, and it's not good.

A cook's smoking next to the bin. He looks at you. He doesn't say anything. He gives you a hand down.

In the morning there's one message, from a new group. The group's called *the window*. You're in it. They both are.`), { do: () => { for (const c of oD2()) { trust(c.id, -12, 'You climbed out of a toilet window'); if (c.rl) c.rl.f = clamp((c.rl.f || 0) + 26, 0, 100); } oHot(52, 'You climbed out of a restaurant window to get away from two dates'); aud('online', 8); }, why: 'There\'s a photo of your legs', rx: /window|run|toilet|leave|escape/i }]
]);

// ---------- clubs and roofs ----------
OUT('o_clb1', 'club', { n: 'The sparklers', bg: 'party', w: 'Ten to two, the table in the corner' }, () => { S.dlx = [900, 2400, 6200][S.cash > 5e6 ? 2 : S.cash > 4e5 ? 1 : 0]; return tf(`There's a bottle coming. There's a fire on top of it, and four people are carrying it over their heads like a saint, and one of them's holding a sign with your name on it. In lights.

You didn't order it.

[Waitress] "It's from the table by the wall," she shouts. "They say you'll know."

By the wall there's a man of about forty in a very white shirt. He puts his hand on his heart. You've never seen him in your life.`); }, () => [
  [`Send it back`, { aura: 2 }, 0, `The fire goes back across the room over everybody's heads. The hand comes off the heart.\n\nTwo months later you see him on the news, with a jacket over his wrists. In the footage behind him, on a wall, there's a row of framed photos. It's him, with his arm round eleven people you know. You aren't one of them.`, { do: () => { aud('boss', 3); did('nobottle'); }, fact: 'A man in a white shirt sent you a bottle, and you sent it back. Two months later he was on the news in handcuffs', rx: /back|no|refuse|return/i }],
  [`Go over and find out what he wants`, {}, 0, `[Man in a white shirt] "Nothing!" he says. "*Nothing.* I'm a fan."\n\nHis arm's round your shoulder. Somebody's taking a picture. It's a really good picture. That's what he wanted.\n\nIt's on his wall by Monday, and on a policeman's desk by June.`, { do: () => { oDr(1); oHot(20, 'There\'s a photo of you with a man nobody can quite explain'); later('o_wall', 7); }, why: 'He got his picture', rx: /go|ask|talk|want|who/i }],
  [`Drink it. It's free.`, { mor: 3 }, 0, () => tf(`Nothing's free, and that isn't champagne; it's a loan. But it's two in the morning, the bass is in your ribs, and ${oWn() ? '{ow1}\'s standing on the sofa with the sign' : 'the whole room\'s singing your song'}.

You wake up at noon with the sign in your bed. It's still flashing.`), { do: () => { oDr(3); oLt(5); oHot(22, 'You were out till five with a bottle with your name on it in lights'); if (chance(.5)) later('o_wall', 6); }, rx: /drink|free|party|take/i }]
]);
SCF('o_wall', { n: 'Two people in plain clothes', bg: 'lawyer', w: 'A small room, a glass of water, a photograph', nx: 1 }, () => tf(`They're very polite. They say you're not in any trouble, and they say it twice.

[Inspector] "Do you know this man?" he says.

It's the picture. It's you, and the white shirt, and the arm. You look like brothers.

[Inspector] "He says you do."`), () => [
  [`"I met him for forty seconds. He bought me a bottle."`, {}, 0, `He writes it down. It takes him longer than it took you to say it.\n\n[Inspector] "You'd be surprised how many people met him for forty seconds," he says. He turns the page. He's got a whole folder of arms.\n\nHe asks you to sign something at the end. You reach for the pen, and it's a shirt. It's for his nephew.`, { why: 'You told them the truth, and that was the end of it', do: () => aud('boss', -3, 'The police asked you about a photo'), rx: /met|bottle|truth|seconds|don'?t know/i }],
  [`"I want my lawyer."`, { aura: 1 }, 0, () => tf(`It's the right thing to say, and it makes the room four degrees colder.

{law1} comes. {law1} costs six hundred an hour, and it takes {law1} three hours to say "he met him for forty seconds".`), { do: () => { S.cash = Math.max(0, S.cash - 1800); aud('press', -3); }, rx: /lawyer|nothing|rights/i }]
]);
OUT('o_clb2', 'club', { n: 'He wants to try you', bg: 'party', w: 'Three in the morning, by the toilets', c: () => S.fame > 15 }, () => tf(`He's big, and he's had enough to think he's bigger. He's got two friends, and they've both got a phone out already. That's not an accident.

[Big guy] "You're not even that good," he says. He puts one finger on your chest. "My little brother's better than you. Say something. *Say* something."

The red light on the phone's on.`), () => [
  [`"Is he? What position?"`, { aura: 3 }, 0, `It isn't what he'd got ready. "Left back," he says.\n\n"Left foot?"\n\n[Big guy] "Yeah." He's thinking about it. "Yeah, he's… he's actually really good, man. He's got nobody to take him to training. I work nights."\n\nThe phones go down. It's boring now. You end up on the stairs for forty minutes talking about a boy called Yunus.`, { do: () => { aud('casual', 3); later('o_yun', 5); oLow(); }, fact: 'A guy who wanted to fight you in a club has a little brother called Yunus, a left back with nobody to take him to training', rx: /position|brother|ask|which|calm/i }],
  [`Move his finger. Slowly.`, { aura: 2 }, 0, `You take it like something you've found in your soup, and put it back next to his leg.\n\nHe swings. He misses you, he hits the hand dryer, and the hand dryer comes *on*. It's the only sound on the video: a big man holding his wrist, and warm air.`, { do: () => oHot(28, 'A man tried to hit you in a club, and hit a hand dryer', 1), rx: /move|hand|push|finger/i }],
  [`Hit him first`, { mor: -2 }, 0, () => tf(S.dyr ? `He goes down like a deckchair. It's four seconds of film. In the full version, the one you never see online, he had his finger on you for a minute and a half.

{coach} watches it with the sound off. "How's the hand?" he says. It isn't concern. He needs to know if you can take throw-ins.` : `You catch him on the forehead. The forehead's the hardest thing people have got. You hear it before you feel it.

Third metacarpal. The doctor at A&E's a ${tname(rivalOf(S.club) || S.club)} fan. He's *so* gentle.`), { do: () => { S.dyr = chance(.6) ? 1 : 0; oHot(76, 'You knocked a man down in a nightclub'); bump('mgr', -9); aud('boss', -15, 'You hit a man in a club'); aud('brand', -14, 'The video'); aud('ultra', 4); if (!S.dyr) { bump('fit', -14); } storm('leak', { t: 'You hit a man in a nightclub', h: 66 }); dyFine?.(2); }, why: () => S.dyr ? 'Four seconds of film' : 'You broke a bone in your own hand', rx: /hit|punch|fight|swing/i }]
]);
SCF('o_yun', { n: 'Yunus, left back', bg: 'cage', w: 'A Tuesday, by the fence at the training ground', nx: 1 }, () => tf(`There's a big guy at the gate in a security jacket, straight off a night shift, and next to him there's a kid of about eleven with his socks pulled up over his knees. The guy can't look at you.

[Big guy] "I said a lot of stuff that night," he says to the ground.

The kid looks up at you.

[Yunus] "He told Mom you were *friends*," says Yunus.`), () => [
  [`"We are. Show me your left foot."`, { mor: 4, fans: 1 }, 0, `He's *good*. He isn't "good for eleven". He's got that thing where the ball seems to want to be there. You watch for four minutes, and then you go and get the man who runs the academy out of a meeting.\n\nThe brother sits down on the kerb. He puts the hood up. His shoulders are going.`, { do: () => { aud('boss', 4, 'You found them a left back'); aud('casual', 4); S.yunus = S.y; }, fact: 'Yunus, 11, left back, got into the academy because his brother tried to fight you in a club', rx: /show|foot|yes|friends|play/i }],
  [`Give the kid your boots, and wish him luck`, { mor: 1 }, 0, `They're four sizes too big. He carries them away in front of him with both hands, like a cake.\n\nThe brother turns round at the corner. He nods. It's a long way to nod.`, { rx: /boots|give|luck|sign/i }]
]);
OUT('o_clb3', 'club home', { n: 'What\'s in the bathroom', bg: 'party', w: 'Four in the morning, a queue for one door', c: () => adult(), cd: 160 }, () => tf(`There's a line outside the bathroom, and nobody in it needs the bathroom.

Somebody you half know has got you by the elbow. He's talking very fast. He's got a tooth he keeps touching with his tongue.

[Half a friend] "It's clean, it's *clean*, it's gone in two days, they never test on a Monday, ask anybody. Come on. You've been so *boring* since you signed."`), () => [
  [`"They test on Mondays."`, { aura: 1 }, 0, () => tf(`[Half a friend] "Who told you?"

"The guy with the cup."

He laughs. Then he looks at you, and for a second there's nobody driving behind his eyes at all. He goes in without you. The door shuts. The queue moves up one.

They did test on the Monday. It was somebody else's name on the list. You peed in a cup anyway, just to see how it felt.`), { do: () => did('noc'), why: 'You said no', rx: /no|test|monday|never/i }],
  [`One. Just one.`, { mor: 4 }, 0, () => `For forty minutes you're the most interesting man in the city, and so's everybody else.\n\nThen it's six o'clock, and it's light, and you're in a kitchen with nine people you don't like, explaining your childhood to a fridge. You lie on your bed with your heart going like someone running up stairs. You count the days to Monday. You count them again.`, { do: () => { oDr(3); oLt(6); bump('fit', -13); S.dirty = dnow(); later('o_cup', 1); }, why: 'Now you wait for Monday', rx: /one|yes|just|ok|sure/i }],
  [`Get him out of the queue. Take him home.`, { mor: 1 }, 0, `It takes an hour. He's angry in the taxi, and he cries on the bridge, and outside his mother's building he hugs you for much too long.\n\nShe opens the door in a dressing gown. She doesn't ask who you are. She looks like somebody who's opened that door before.`, { do: () => { oLt(5); oLow(); }, fact: 'You took a guy home to his mother at five in the morning instead of going into that bathroom', rx: /home|help|out|leave|taxi/i }]
]);
SCF('o_cup', { n: 'The man with the cup', bg: 'physio', w: 'Monday, ten past nine', nx: 1 }, () => tf(`He's sitting outside the dressing room with a small blue case on his knees. He's got a nice face. He's got a list with three names on it, and he's holding it so you can't see.

Your mouth's so dry that your tongue makes a noise.`), () => [
  [`Walk past him like it's nothing`, {}, 0, () => tf(S.dyr ? `[Man with a case] "Morning," he says.

"Morning."

He's looking at the door behind you. It's not you. It's the reserve goalkeeper, and he's twenty, and he's got nothing in him but milk.

You sit in the shower with the water on for a quarter of an hour. You don't tell anybody. There isn't anybody you could tell who wouldn't look at you differently afterwards.` : `[Man with a case] "Ah," he says, and stands up, and says your name. All of it, with the middle one.

It takes nine days. You know before they tell you, because it's the president who rings, not a secretary. A month, they say. "In view of the substance, and that it was out of competition, and that you've agreed to a course." One word on every screen in the country, and it's not your name.`), { do: () => { S.dyr = chance(.7) ? 1 : 0; S.dirty = 0; if (S.dyr) bump('mor', -4); else { S.p.sus = (S.p.sus || 0) + 4; bump('mor', -14); bump('mgr', -16); aud('boss', -28, 'The test'); aud('brand', -34, 'The test'); aud('ultra', -14, 'The test'); aud('casual', -20, 'The test'); aud('press', -8); kn('spot', 'You failed a drugs test after a night out', { st: 4, n: 90, h: 92 }); paper(`${last()} banned for a month after failed test`, `The club has confirmed that the player tested positive for a banned recreational substance out of competition. ${last()} has accepted the sanction and will take part in a treatment programme.`); } }, why: () => S.dyr ? 'It wasn\'t your name on the list. This time' : 'You failed the test. A one-month ban', fact: () => S.dyr ? 'You nearly got caught by a drugs test after a night out' : 'You failed a drugs test after a night out, and were banned for a month', rx: /walk|past|nothing|normal/i }],
  [`Tell {coach} before the man says a name`, { mor: -3 }, 0, () => tf(`You say it in the corridor, in one breath.

He doesn't shout. You'd prepared for shouting.

[{coach}] "Sit," he says. He shuts the door. He takes his watch off and puts it on the table, and you're in there for an hour, and he tells you about a boy he had in his second job, who could play, who could *really* play. He never says how it ended. He says it by putting the watch back on.

Your name wasn't on the list.`), { do: () => { S.dirty = 0; bump('mgr', -6); dyBench(1); act('told', '', { quiet: 1 }); }, why: 'He knows. He hasn\'t told anybody', fact: () => `You told ${sn(S.mgr.n)} what you took. He never told anybody`, rx: /tell|coach|truth|admit|confess/i }]
]);
OUT('o_clbd', 'club roof', { n: 'The DJ\'s got a request', bg: 'party', w: 'Half past two' }, () => tf(`The music cuts. It just stops, in the middle, and four hundred people groan.

[DJ] "I've got a message from somebody at the bar," says the DJ. "It says: *Tell ${last()} he owes me a dance from ${oc({ nyc: 'the eighth grade', '*': 'last season' })}.*"

There's a spotlight. It's looking for the bar. It finds an enormous man of about sixty in a waistcoat. It's the cloakroom attendant. He's waving.`), () => [
  [`Dance with him`, { aura: 4, mor: 4 }, 0, `He's *light*. He's light like a balloon. He used to do this for money, on ships. He turns you, he dips you, and there's a noise from the crowd you've only ever heard for goals.\n\n[Man in a waistcoat] "You lead with your chest," he says in your ear. "It's a mistake. In life also."`, { do: () => { oHot(18, 'You danced with the cloakroom man in front of the whole club, and he dipped you', 1); aud('online', 6); }, rx: /dance|yes|him|go/i }],
  [`Send {ow1}`, { mor: 3 }, 0, () => tf(`{ow1} doesn't want to. {ow1} *really* doesn't want to. Four minutes later nobody can get {ow1} off the floor, and the two of them have got a routine.

They still write to each other. You find that out months later.`), { lk: () => !oWn() && 'You came alone', do: () => trust(oW1().id, 5, 'You sent them to dance with the cloakroom man'), rx: /send|friend|you go/i }],
  [`Find the back door`, {}, 0, `Behind you the crowd's gone "awwww". It's raining outside. There's a kitchen boy sitting on a crate with a cigarette, and he moves up.\n\nYou sit there for a bit. It's the best quarter of an hour of the night.`, { do: oLow, rx: /door|leave|hide|no/i }]
]);
OUT('o_roof1', 'roof', { n: 'Somebody\'s ex, somebody\'s boss', bg: 'pent', w: 'Midnight, twelve floors up' }, () => tf(`Everybody up here knows somebody. That's how you get up here. A woman with short grey hair and a very good jacket's leaning on the rail next to you, not looking at you.

[Woman in a good jacket] "They're going to sell your best friend in the team," she says, to the view. "In the window. It's done. I did the paper."

She drinks.

[Woman in a good jacket] "I shouldn't drink," she says.`), () => [
  [`"Which one?"`, {}, 0, () => { const p = squadOf(S.club).filter(x => x.o > 74 && x.n !== S.p.n)[4]; return `She turns round. She looks at you properly for the first time, and you can see it go through her, floor by floor, like a lift.\n\n[Woman in a good jacket] "Oh God," she says. "You're *him*. I thought you were the other one."\n\nShe leaves without her drink. She doesn't say a name. You lie awake and go through the whole dressing room, bed by bed.`; }, { do: () => { kn('spot', 'Somebody at the club told you on a roof that a team-mate\'s going to be sold', { st: 0, n: 1, r: .1, h: 10 }); }, fact: 'A lawyer on a roof told you a team-mate would be sold. She thought you were somebody else', rx: /which|who|name/i }],
  [`"I didn't hear that."`, { aura: 2 }, 0, `[Woman in a good jacket] "No," she says. "You didn't."\n\nShe puts a card on the rail, under your glass, so it won't blow away. *Employment and image rights.* On the back she's written: *I owe you one.*`, { do: () => { act('owed', '', { quiet: 1 }); }, fact: 'A lawyer who said too much on a roof owes you a favour', rx: /didn'?t hear|nothing|forget|quiet/i }],
  [`Tell the dressing room in the morning`, { team: 1 }, 0, () => tf(`By eleven o'clock everybody's rung their agent. By noon the sporting director's standing in the middle of the room with his hands up.

[{dirp}] "*Who* said it?" he says.

Nobody looks at you. That's how he knows.`), { do: () => { aud('boss', -8, 'You told the dressing room what you\'d heard on a roof');  }, rx: /tell|team|dressing|warn/i }]
]);

// ---------- shops ----------
OUT('o_shop1', 'shop', { n: 'The one behind the curtain', bg: 'market', w: 'By appointment', c: P => !/colmado/i.test(plN(P)) }, () => tf(`They've closed the shop for you. There are four people and one sofa, and nobody's told you a price.

[Shop assistant] "There's another one," she says. "We don't show it." She looks at the curtain. She lets that hang there. "There are three. One's in a museum. One's on a man who's in prison."

It's a coat. It's just a coat. You put it on, and your back goes straight on its own.`), () => [
  [`"I'll take it."`, { aura: 3 }, 0, () => tf(`She says the number very quietly, like the name of an illness.

It's ${eur(Math.min(S.cash, 41e3))}.

You wear it out of the shop. ${oWn() ? '{ow1} walks four metres behind you, "so I don\'t have to stand next to the *coat*".' : 'A bus driver opens his window at the lights just to look at it.'} It's 24 degrees.`), { do: () => { oPay(41e3); WDR().fur = 1; S.stx = clamp((S.stx || 0) + 1, -3, 10); act('buy', 'a coat', { quiet: 1 }); }, lk: () => S.cash < 6e4 && 'It costs €41,000', why: 'You bought the coat', fact: 'There are three of that coat: one in a museum, one on a man in prison, and yours', rx: /take|buy|yes|mine/i }],
  [`"How much?"`, {}, 0, `It's the wrong question. You can feel it land. Four people breathe in.\n\n[Shop assistant] "Forty-one," she says.\n\n"Euros?"\n\nShe laughs. She thinks you're joking. You take the coat off like it's hot, and on the way out you buy one pair of socks. They're ninety euros. They've got a small bird on them.`, { do: () => oPay(90), rx: /how much|price|cost/i }],
  [`Buy {ow1} something instead`, { mor: 3 }, 0, () => tf(`{ow1} touches a jacket with one finger, looks at the label, and puts both hands in both pockets.

"No," says {ow1}. "No, man. I'd never sit down again."

You buy it anyway. Two years later, at somebody's funeral, {ow1}'s wearing it. It still looks new. {ow1} never did sit down in it.`), { lk: () => !oWn() ? 'You came alone' : S.cash < 5e3 && 'You haven\'t got enough', do: () => { oPay(3200); trust(oW1().id, 7, 'You bought them the jacket'); }, rx: /friend|them|instead|for/i }]
]);
OUT('o_shop2', 'shop', { n: 'Forty kids and a window', bg: 'market', w: 'Trying on trousers', c: () => S.fame > 28 }, () => tf(`It starts with one nose on the glass. When you come out of the changing room there are forty. When you've got one leg in the trousers there are two hundred, and the manager's holding the door with his back.

[Shop manager] "Are you," he says, with his cheek against the glass, "are you *anybody*?"`), () => [
  [`Go out there and sign`, { fans: 4, mor: 2 }, 0, `It takes an hour and fifty. You sign shirts, arms, a bus pass, a baby's sock, and a school report with four fails on it: "so my dad can't throw it away".\n\nYou've still got the security tag on the trousers. You find out when you walk back in and the whole shop screams.`, { do: () => { oHot(8, 'Two hundred kids blocked a street, and you signed for all of them', 1); aud('casual', 6, 'You signed for nearly two hours'); bump('fit', -1); }, rx: /sign|out|go|yes/i }],
  [`Out through the stockroom`, {}, 0, `There's a corridor, then a lift with a mattress in it, then a car park. A girl of about nine's sitting on the ramp. She didn't go round the front with the others.\n\n[Girl on the ramp] "My brother said you'd come out here," she says. "He does deliveries."\n\nYou sign her cast. She doesn't run. She walks back up that ramp like a queen.`, { do: () => { aud('casual', -2); oLow(); }, rx: /back|stock|leave|escape/i }],
  [`Buy ice cream for the whole street`, { cash: -1100, fans: 3, mor: 3 }, 0, `There's a van on the corner. You buy the van. Not the ice cream: the *van*, everything in it, for the afternoon. The man takes his hat off and gets in the queue himself.\n\nIt goes round the world, that picture: two hundred kids, one lamp post, and you on the bonnet with a cone.`, { do: () => { oHot(14, 'You bought an ice cream van and gave it to two hundred kids', 1); aud('casual', 9, 'The ice cream van'); aud('brand', 5); }, rx: /ice cream|buy|everybody|treat/i }]
]);

// ---------- the cage, the gym, the barber, the late window ----------
OUT('o_cage1', 'cage', { n: 'Next goal wins', bg: 'cage', w: 'Dark, four lights, two of them work' }, () => tf(oc({ nyc: `They know who you are. They act like they don't, and that's how you know.

[Kid with a gold tooth] "You're with *them*," he says, and points at the four worst players in the borough. One's wearing jeans. "First to five. Losers buy at the store. And don't come here with that *European* shit."`, lon: `[Guy in a parka] "Boss man. BOSS man. You playing or you posing?" he says.

You're playing. They give you the bin side. The ball's flat, and the ground's got glass in it, and nobody passes to you for six minutes, on purpose.`, '*': `Nobody asks for a photo. Somebody throws you a bib. It's wet.

[Guy in goal] "You're with them," he says. They've got one shoe that's a sandal. "First to five. Losers buy the drinks. And no diving, eh? This isn't television."` })), () => [
  [`Play for real`, { mor: 3 }, 0, { mini: ['slalom', () => ({ title: 'Next goal wins', how: 'Drag the ball through them.' })], w: () => tf(`You take the first one, the second one, and then there's a kid of about fifteen who isn't scared of you, and that's rare. You put it through his legs. The fence goes *mad*.

He gets it out of the net himself. He throws it at your chest, hard.

"Again," he says.`), l: () => tf(`The kid's about fifteen. He's got one eyebrow. He waits. They never wait. You go left, and he's already there, and he takes it off you like it's his, and there's a noise from the fence like a football ground.

It's on four hundred thousand phones by the morning. *HE GOT COOKED.* You bought the drinks.`), wx: { do: () => { oHot(14, 'You played in the cage and put it through everybody', 1); aud('online', 5); bump('fit', -3); }, why: 'You won' }, lx: { do: () => { oHot(24, 'A fifteen-year-old took the ball off you in the cage', 1); aud('online', 3); bump('aura', -2); bump('fit', -3); }, why: 'You got cooked by a kid with one eyebrow' } }, { rx: /play|real|win|let'?s/i }],
  [`Play in goal`, { mor: 2, fans: 1 }, 0, `It's the smart thing. Nobody's going to break your leg in goal. You let in eleven. One of them's from a dog.\n\n"He's human!" somebody's shouting. "He's HUMAN!" They're so happy about it. They carry you to the shop.`, { do: () => aud('casual', 3), rx: /goal|keeper|safe/i }],
  [`Just watch. The kid with one eyebrow's special.`, { mor: 1 }, 0, `You sit on the wall and don't say a word for an hour. He does something with the outside of his foot that you've never seen, and you've seen everything.\n\nYou ask him where he learned it.\n\n[Kid with one eyebrow] "Here," he says. As if it was a stupid question. It was.`, { do: () => { oLow(); act('kidcage', '', { quiet: 1 }); }, rx: /watch|sit|look/i }]
]);
OUT('o_gym1', 'gymb', { n: '"Again"', bg: 'boxing', w: 'Eleven rounds in, it feels like. It\'s two.' }, () => tf(`He's about seventy. He's got hands like two old shoes. He's holding the pads, and he's only got one word.

[Old trainer] "Again," he says.

Your arms are gone. You didn't know arms could *go*. There's a girl of about sixteen on the next bag, and she hasn't stopped since you came in, and she's looking at you with something very close to pity.`), () => [
  [`Again`, { mor: 3 }, 0, () => tf(`You don't know how long. There's a point where you stop thinking about ${S.sm[0] ? 'the last match' : 'the first match'}, and a point after that where you stop thinking.

He takes the pads off. He looks at you.

[Old trainer] "You're angry at somebody," he says. It's the first sentence. "Come Thursday. We'll find out who."`), { do: () => { bump('fit', 3); S.p.a.phy = clamp(S.p.a.phy + .15, 20, 99); oLow(); }, why: 'A bit stronger', rx: /again|more|hit/i }],
  [`Ask the girl to spar`, { mor: 2 }, 0, `She looks at the old man. He shrugs.\n\nYou don't remember all of it. You remember thinking "she's small". You remember a glove, from quite close, and then the ceiling. There's a fan on it. It's very slow.\n\n[Girl on the bag] "Sorry," she says. "You dropped your hands."`, { do: () => { oHot(18, 'A sixteen-year-old put you on the floor in a boxing gym', 1); bump('fit', -3); }, fact: 'A sixteen-year-old girl knocked you down in a boxing gym', rx: /girl|spar|her|fight/i }],
  [`Pay for the new roof`, { cash: -18e3 }, 0, `You see the bucket. Then you see the other buckets.\n\nHe doesn't say thank you. He looks at the cheque, and folds it, and puts it in his shoe.\n\n[Old trainer] "Again," he says. But he's holding the pads a bit higher. That's how he says it.`, { lk: () => S.cash < 4e4 && 'Costs €18,000', do: () => { aud('casual', 3); }, fact: 'You paid for a boxing gym\'s new roof. The old trainer put the cheque in his shoe', rx: /roof|pay|money|cheque/i }]
]);
OUT('o_barb1', 'barb', { n: 'Nineteen opinions', bg: 'barber', w: 'Saturday, with a towel round your neck' }, () => { return tf(`You can't move. He's got a razor on your neck. That's when they always start.

[Man in the next chair] "He's overrated," he says, to the mirror.

[Barber] "He's *sitting there*," says the barber.

[Man in the next chair] "I'm saying it to his face. In the mirror. ${S.tro.length ? `${cap1(String(numw(S.tro.length)).toLowerCase())} trophies, and how many of them was him?` : 'What\'s he won? Tell me one thing he\'s won.'}"

It's gone quiet. Nineteen people. Eleven chairs. One razor.`); }, () => [
  [`"Tell him the numbers," to the barber`, { aura: 2 }, 0, () => tf(`He knows them. He knows *all* of them. He stops with the razor in the air and does the lot: goals, assists, the one in the rain, the one that got ruled out that was never offside.

"${S.tot.g} goals," he finishes. "And that's with *that* haircut. Now he's got mine."

The man in the next chair says nothing for a while. "My wife likes him," he says at last. It's as close as he's going to get.`), { rx: /number|tell|stats|goals/i }],
  [`"He's right. Ask me again in May."`, { aura: 3 }, 0, `There's a noise like a whole room putting down its bag.\n\n[Man in the next chair] "See, *that*," he says. He's sat up. There's hair on his nose. "That's what I'm talking about. THAT I can support."\n\nHe pays for your cut. He tells everybody on the street that he's known you for years.`, { do: () => { aud('casual', 4, 'What you said at the barber\'s'); aud('ultra', 3); }, rx: /right|may|agree|wait/i }],
  [`"What do *you* do for a living?"`, { mor: -1 }, 0, `[Man in the next chair] "I drive an ambulance," he says.\n\nNobody laughs. That's worse. The barber turns the clippers back on and doesn't look at you in the mirror for the rest of the cut.\n\nIt's the best haircut you've ever had. You can't enjoy it at all.`, { do: () => aud('casual', -2), rx: /what do you|job|living|you do/i }]
]);
OUT('o_late1', 'late', { n: 'Extra sauce', bg: 'street', w: 'Ten to four, under a light that buzzes' }, () => tf(oc({ nyc: `The cat's on the bread. Nobody moves the cat.

[Man behind the counter] "Chopped cheese, ketchup mayo, hot sauce, no tomato," he says. He hasn't looked up. You haven't been in for ${S.y > 1 ? 'two years' : 'months'}. "You got thin, bro. They don't *feed* you out there?"`, sdo: `There's a radio, a sea, and a woman with a knife the size of an oar.

[Woman at the cart] "¿Completo?" she says.

"Completo."

[Woman at the cart] "You're the one who plays for money," she says. She isn't being rude. She's just trying to remember where she's seen you.`, '*': `Two nurses, a taxi driver, a man in half a wedding suit. Nobody looks twice at anybody. That's the rule at this hour.

[Man at the hatch] "Everything on it?" he says.

You nod. You've eaten in places with stars on the door this year, and your hands are actually shaking a bit.` })), () => [
  [`Eat it standing up, like everybody`, { mor: 4 }, 0, () => tf(`It goes down your wrist and into your sleeve. ${FITS[S.o.fit].f > 2 ? 'You\'re in a jacket that cost more than the van.' : ''}

The taxi driver holds out a napkin without a word. You're all just people with sauce on them.`), { do: () => { bump('fit', -1); oLow(); }, rx: /eat|stand|yes/i }],
  [`Pay for everybody who's in the queue`, { mor: 2, fans: 1 }, 0, `[Taxi driver] "What for?" he says.\n\n"I don't know."\n\nHe thinks about it. "All right," he says. "Then I'll have the large."\n\nThe man in half a wedding suit starts to cry a little. It turns out that it's *his* wedding suit. It turns out that it was today.`, { do: () => { oPay(90); aud('casual', 2); }, rx: /pay|everybody|round/i }],
  [`Tell the person next to you the truth about your week`, { mor: 3 }, 0, `She's a nurse. She's got eleven hours behind her and chilli on her chin. She listens to all of it: the coach, the money, the thing you can't say to anybody at the club.\n\n[Nurse] "That sounds shit," she says. She chews. "I had two die."\n\nShe doesn't mean it as a competition. She gives you half her chips.`, { do: oLow, fact: 'You told a nurse at a food van all about your week, and she told you about hers', rx: /truth|talk|tell|week/i }]
]);
SCF('o_after', { n: () => ({ club: 'After the club', roof: 'After the roof' })[S.o?.aft] || 'After', bg: 'street', w: 'Quarter to five', nx: 1, c: () => !!S.o }, () => tf(`${oWn() ? '{ow1} says it\'s round the corner. {ow1}\'s been saying it for twenty minutes.' : 'You said you were going home. You said it to a taxi, and the taxi\'s gone.'}

It's {opl}, and it's open, and the light coming out of it's the colour of old teeth. You've had enough. You know you've had enough. That's never been the question.

${/^(last|tac|train|rec)$/.test(dkAt(dnow() + 1)) ? 'There\'s training in the morning. "The morning" is this one.' : 'There\'s nothing tomorrow. There\'s nothing at all tomorrow.'}`), () => [
  [`Eat, then bed`, { mor: 2 }, 0, `You eat it on the kerb with your shoes off. There's a street sweeper coming, the machine with the brushes. The driver slows down, lifts the brush, goes round you, and puts it down again.\n\nYou're home by half past five.`, { do: () => { oLt(3.5); oLow(); }, rx: /eat|bed|home|sleep/i }],
  [`Eat, then the next place`, { mor: 3 }, 0, () => tf(`The next place is somebody's kitchen. The place after that's a roof, and it's light, and there are birds. ${oWn() ? '{ow1}\'s asleep in a bath with a hat on.' : 'You\'re explaining offside to a woman with an accordion.'}

You see a kid with a school bag on the way home. He sees you. You both look away.`), { do: () => { oLt(6.5); oDr(2); if (chance(cyKnown(S.o.ct) * .6)) oHot(38, 'You were still out at seven in the morning'); }, why: 'You didn\'t go to bed', rx: /next|more|party|stay/i }],
  [`Walk home, all of it, on your own`, { mor: 3 }, 0, `Fifty minutes. The shutters are down, the bakers are up. You go past a poster of yourself on a bus stop. Somebody's drawn glasses on you. They're good glasses.\n\nYou stand there for a bit, the two of you.`, { do: () => { oLt(4); oLow(); }, rx: /walk|alone|own/i }]
]);
SCF('o_gaf', { n: 'He\'s got the newspaper', who: 'gaffer', bg: 'dressing', w: 'Ten o\'clock, his office, the door shut', nx: 1, c: () => !!S.outs?.length }, () => { const o = S.outs[0]; return tf(`It's open on his desk. It's you, ${o.at === 'out' ? 'out' : 'at ' + o.at}. It's not a bad picture.

[{coach}] "Explain it to me," he says. "I'm old. ${o.nt ? 'It says here what time it was.' : 'It says here where it was.'} And I look at my programme, and it says here what day it is."

He turns the paper round so you can read it. He's underlined the date.`); }, () => [
  [`"I'm in bed by eleven every other night. Check."`, {}, 0, () => tf(did('late', 4) || (S.dyl?.d || 0) > dnow() - 5 ? `[{coach}] "I did," he says.

He opens a drawer. There's another newspaper in it.` : `[{coach}] "I did," he says. He shuts the paper. "It's true. That's why we're talking, and I'm not shouting."

He gives you the paper back. "The jacket's nice," he says when you're at the door. You'll never know if he meant it.`), { do: () => { const b = (S.dyl?.d || 0) > dnow() - 5; bump('mgr', b ? -4 : 1); if (b) dyBench(1); }, rx: /bed|every|check|sleep/i }],
  [`"I'm sorry. Won't happen before a match again."`, { mgr: 2 }, 0, `[{coach}] "Everybody says 'again'," he says. "It's a very small word for how much work it does."\n\nBut he folds the paper. He throws it in the bin. He misses. You pick it up and put it in for him, and he nearly smiles.`, { do: () => { S.prr2 = dnow(); }, why: 'You promised', rx: /sorry|again|promise|won'?t/i }],
  [`"What I do with my evening's my business."`, { aura: 3 }, 0, () => tf(`[{coach}] "Yes," he says. "And who plays on Saturday is mine."

He picks up his pen. He's got the team sheet there. You watch him find your name, and you watch him look at it, and he's in no hurry whatsoever.`), { do: () => { bump('mgr', -9); if (chance(.7)) dyBench(1); aud('boss', -3); }, why: 'He\'s got a business as well', rx: /business|my life|private|free time/i }]
]);

// ---------- walks, helping out, a house party, the old street ----------
OUT('o_walk1', 'walk', { n: 'The man who swims every day', bg: 'walk', w: 'Early, hardly anybody' }, () => tf(oc({ lon: `Fog. You can hear a dog, but you can't see it.

There's a woman on the bench with a flask. She moves her bag so you can sit down.

[Woman on the bench] "Husband's down there," she says, and nods at the fog. "He comes up here to shout at God. I bring the tea."

Somewhere below you, faintly, a man's shouting.`, sdo: `The sun's going down and everybody's come to watch it, as if it was new. Dominoes, hair being plaited, a baby asleep on a motorbike.

An old man's fishing off the wall with no rod, just the line round his finger. He looks at your shoes.

[Man with a line] "You're from *here*," he says. "But you walk like you've got to be somewhere."`, '*': `It's cold. There's nobody here but a man of about eighty in swimming trunks. He's folding his clothes very neatly on a wall.

[Man in trunks] "Every day," he says. "Since she died." He looks at you, at the hood. "You're famous, aren't you? You've got the walk. Like somebody's behind you."` })), () => [
  [`Sit down for a bit`, { mor: 5 }, 0, `You don't talk about football. You don't talk about much. There's a boat, or there isn't. It gets light, or it gets dark.\n\nWhen you look at your phone it's been an hour and a half, and nobody's died, and the world's still got all its legs.`, { do: () => { bump('fit', 2); oLow(); }, rx: /sit|stay|quiet|bit/i }],
  [`"How do you do it? Every day?"`, { mor: 3 }, 0, () => tf(oc({ sdo: `[Man with a line] "Do what?" he says. "I'm holding a string."`, lon: `[Woman on the bench] "Oh, I don't," she says. "I do *today*. He's the one who does every day. Look what it's done to him."`, '*': `[Man in trunks] "I don't," he says. "I do today. Then I put my trousers on."

He goes in up to the neck without making a sound. You think about it before every penalty for a year: *then I put my trousers on.*` })), { do: () => { S.p.a.men !== undefined && (S.p.a.men = clamp(S.p.a.men + .12, 20, 99)); oLow(); }, rx: /how|why|every day|ask/i }],
  [`Hood up, keep walking`, { mor: 2 }, 0, `Four kilometres. Nobody says your name once. By the end you've stopped listening for it.`, { do: () => { bump('fit', 1); oLow(); }, rx: /walk|hood|keep|go on/i }]
]);
OUT('o_help1', 'help', { n: 'Hairnet', bg: 'market', w: 'A Thursday, in an apron' }, () => tf(`There are no cameras. You checked. There's a hairnet, and it isn't optional.

[Woman with a ladle] "One scoop," she says. "Not two. If you give two, forty people get none. You look like a two."

There's a man in the line in a very clean, very old suit. He's holding his tray like a waiter. When he gets to you he looks at your face, then at the pan, and he says, quietly: "Please don't say you know me."

You do. He taught you maths.`.replace('He taught you maths.', () => cyMe() === cyHome() ? 'He taught you maths.' : 'He used to do the kit at your first club here. You\'ve seen the photo in the corridor.')), () => [
  [`One scoop. "Next, please."`, { mor: -1 }, 0, `He nods. He's grateful, and it's horrible.\n\nYou find out his address from the woman with the ladle. She doesn't ask what for. From then on there's a box outside his door every first of the month. It never says who from.`, { do: () => { aud('casual', 1); S.cash = Math.max(0, S.cash - 2400); oLow(); }, fact: 'A man you used to know stood in the food line and asked you not to say so. You send him a box every month, with no name on it', rx: /one|next|nothing|scoop/i }],
  [`Two scoops`, {}, 0, `The woman with the ladle sees it. She sees everything. She doesn't say a word until you're washing up.\n\n[Woman with a ladle] "I had to turn a kid away," she says. "At the end. We were one short."\n\nYou go out and buy eleven hundred euros' worth of rice. It's what you can do. It doesn't un-turn him.`, { do: () => { S.cash = Math.max(0, S.cash - 1100); bump('mor', -2); }, rx: /two|more|extra/i }],
  [`Take your apron off, and sit down with him`, { mor: 4 }, 0, () => tf(`He's embarrassed for about two minutes. Then he corrects your grammar.

You stay till they stack the chairs. He tells you what happened, and it wasn't one thing, it was six small ones. "You always think it's a cliff," he says. "It's *stairs*."`), { do: () => { oLow(); aud('casual', 2); }, fact: 'You had lunch at a food bank with a man from your past. "You always think it\'s a cliff," he said. "It\'s stairs"', rx: /sit|eat|join|with him/i }]
]);
OUT('o_home1', 'home', { n: () => adult() ? 'Your place' : 'Somebody told somebody', bg: 'party', w: 'Your own front door, one in the morning' }, () => tf(`You asked twelve people. There are about ninety.

There's somebody asleep in your bath. There's a man you've never seen before cooking eggs, and he asks *you* where the salt is. ${oWn() ? '{ow1}\'s on the stairs with a clipboard. You don\'t own a clipboard.' : ''}

And there's a knock, and it's {nb}, from next door, in a dressing gown, holding a ruler.

[{nb}] "This," {nb} says, "is how far my *pictures* have moved."`.replace(/\{nb\}(?=, from next door)/, 'the neighbour').replace(/\{nb\}/g, 'the neighbour').replace('[the neighbour]', '[The neighbour]')), () => [
  [`"Come in. What are you drinking?"`, { mor: 4 }, 0, `Half an hour later the dressing gown's on the kitchen table, dancing. It's the best thing that's happened in that building since the lift.\n\nFrom then on there's jam outside your door. It's terrible jam. You eat it.`, { do: () => { oDr(2); oLt(4); aud('casual', 1); }, fact: 'Your neighbour came to complain about your party and ended up dancing on the kitchen table', rx: /in|drink|join|come/i }],
  [`Turn it off. Everybody out.`, { mor: -1 }, 0, () => tf(`It takes forty minutes to get ninety people out of a door. Somebody's taken your toaster. Somebody's left a shoe, a cello, and a very small dog.

The dog belongs to the egg man. He comes back for it at six. You have eggs.`), { do: () => { oLt(2); bump('mgr', 1); }, rx: /out|off|stop|end/i }],
  [`Turn it up`, { aura: 2 }, 0, () => tf(`The police come at three. They're very nice. One of them's a fan. The other one's writing.

It's a €600 fine, a broken window, a red-wine map of Africa on the sofa, and a clip of you on the balcony conducting ninety people with a frying pan.`), { do: () => { oDr(3); oLt(6); oPay(600); oHot(44, 'The police came to a party at your house at three in the morning'); aud('boss', -6, 'The police at your door'); bump('fit', -4); }, why: 'There\'s a clip with a frying pan', rx: /up|louder|party|more/i }]
]);
OUT('o_blk1', 'block', { n: () => cap1(homeName().replace(/^The /, 'the ')), bg: 'street', w: 'Late afternoon, your own street', cd: 120 }, () => tf(`It's smaller. It gets smaller every time. The wall you used to shoot against comes up to your chest.

They've painted you on the side of the building on the corner. It's three floors high. The nose isn't yours.

[Old neighbour] "We did a collection," she shouts from the window, from behind the same net curtain. "The painter's cousin did the nose!"

Under the picture there are six guys, and you know five of them. They were always there. They're *still* there. One of them stands up.`), () => [
  [`Hug him first. All of them.`, { mor: 5 }, 0, () => tf(`It's awkward for exactly as long as it takes somebody to say something terrible about your left foot.

You sit on the step till the street lights come on. They tell you who's married, who's inside, who's dead. They say it in that order, like a menu. When you go, the one who stood up says: "You don't have to come back, you know." He means it as a present.`), { do: () => { aud('casual', 6, 'You sat on the step'); S.vow?.k === 'home' && (S.vow.done = 1); oLow(); }, why: 'You sat on the step', fact: 'You sat on the old step till the street lights came on', rx: /hug|sit|stay|talk/i }],
  [`"Who needs something?"`, { mor: 1 }, 0, () => tf(`You mean it well. You see it land wrong while it's still in the air.

"Nothing," says the one who's standing. "We're good, man." He sits down again.

That night there's a message from a number you don't know. *My son needs glasses. I didnt want to say it in front of them.* And then, an hour later: *forget it.* You don't forget it.`), { do: () => { S.cash = Math.max(0, S.cash - 900); aud('casual', 2); }, fact: 'You asked the guys on your old street who needed something. Only one wrote, at night: his son needed glasses', rx: /need|money|help|pay/i }],
  [`Pay the painter's cousin to fix the nose`, { mor: 3 }, 0, `He's nineteen. He's been hiding from you for a year. He goes up the ladder with the whole street shouting instructions.\n\n"LEFT!" "More *left*!" "That's his FATHER'S nose!"\n\nWhen he comes down it's worse. It's so much worse. You tell him it's perfect. The whole street goes along with it. It's there to this day.`, { do: () => { S.cash = Math.max(0, S.cash - 400); aud('casual', 7, 'You let them fix the nose'); oHot(8, 'There\'s a mural of you on your old street, and the nose keeps getting worse', 1); }, fact: 'There\'s a three-floor mural of you on your old street. The nose has been fixed. It\'s worse', rx: /nose|paint|mural|fix/i }]
]);
OUT('o_blk2', 'block walk', { n: 'Closed for good', bg: 'street', w: 'Outside the shop on the corner', c: () => cyMe() === cyHome(), cd: 400 }, () => tf(`There's a sheet of paper on the shutter. *Closed after 31 years. Thank you.* No signature. Everybody knows whose it is.

He used to let you pay on Friday. There was a book. He never once said the number out loud in front of anybody.

He's inside, taking down the shelves. He sees you through the gap.

[Man in the shop] "You owe me four eighty," he says.`), () => [
  [`Pay it. Exactly four eighty.`, { mor: 3 }, 0, `You count it out in coins on the counter. He counts it again. He gets the book out, and he finds the page, and draws a line through your mother's name with a ruler.\n\nThen he tears out the page and gives it to you. It isn't four eighty. It was never four eighty. It's *hundreds*.`, { do: () => { trust('mom', 3); }, fact: 'The shop on your old corner closed. The man gave you the page with your mother\'s name on it. It had never been four eighty', rx: /pay|four|coins|exactly/i }],
  [`"What's the rent?"`, {}, 0, () => tf(`It's €2,900 a month. It used to be €700. A company's bought the row.

You could buy the row. You actually could. You ring somebody in the morning, and it takes until spring, and he complains about every single thing the lawyer does.

He's opened again. You still pay on Fridays. He insists.`), { lk: () => S.cash < 6e5 && 'You haven\'t got that kind of money yet', do: () => { S.cash -= 42e4; S.biz0 = 'shop'; aud('casual', 12, 'You saved the shop'); aud('casual', 6); aud('press', 5); }, why: 'You bought the building for €420,000', fact: () => `You bought the row of shops on your old street, so the corner shop could stay`, rx: /rent|buy|save|how much/i }],
  [`Help him carry the shelves`, { mor: 2 }, 0, `They're heavier than they look. There's a square on the wall where each one was, whiter than the rest.\n\nBehind the last one there's a photo that fell down in about 2015. It's a school team. You're in the front row, squinting, with your laces undone. He looks at it, and looks at you.\n\n[Man in the shop] "Tie your *laces*," he says.`, { do: oLow, rx: /help|carry|shelves/i }]
]);

// ---------- money, water, sand ----------
OUT('o_cas1', 'casino', { n: 'Red', bg: 'party', w: 'No clocks, no windows', c: () => adult() }, () => { S.dlx = Math.round(clamp(S.cash * .04, 200, 4e5) / 100) * 100; return tf(`There's an old lady with a system. She's writing in a tiny notebook. She's been here since yesterday, and she's got one chip.

You said you'd only watch. The ball goes round. It sounds like a coin in a washing machine. It's been black six times, and something in your head's saying what it's said to everybody who's ever stood here.

[Croupier] "Sir?"`); }, () => [
  [() => `${eur(S.dlx)} on red`, {}, 0, () => tf(S.dyr ? `Red.

It isn't joy. It's more like being *right*. Your whole skin's right. You pick it up, and it's heavy, and the old lady looks at you over her glasses.

[Old lady with a notebook] "Oh, you poor thing," she says.` : `Black.

It doesn't hurt. That's the strange thing. It's just gone, like something that dropped off a bridge. And straight away, before the ball's even stopped, there's the voice: *it can't be black eight times.*`), { do: () => { S.dyr = chance(.486) ? 1 : 0; S.cash = Math.max(0, S.cash + (S.dyr ? 1 : -1) * S.dlx); if (S.o) S.o.sp = (S.o.sp || 0); S.gmb = (S.gmb || 0) + 1; bump('mor', S.dyr ? 5 : -5); if (S.gmb > 2) later('o_cas2', 2); if (S.dlx > 5e4) oHot(26, `You put ${eur(S.dlx)} on red`); }, why: () => S.dyr ? `You won ${eur(S.dlx)}` : `You lost ${eur(S.dlx)}`, rx: /red|bet|play|all/i }],
  [`Give the chip to the old lady`, { mor: 3 }, 0, `[Old lady with a notebook] "I can't take that," she says, and takes it.\n\nShe puts it on seventeen. It comes up seventeen.\n\nShe doesn't move a muscle. She writes it down in her tiny notebook, and shuts it, puts on her coat, and goes home. The whole table watches her go. That's the system. *Go home.*`, { do: () => { oPay(100); }, fact: 'You gave an old lady a chip. She won on seventeen, and went home. That was her system', rx: /give|lady|her/i }],
  [`Leave. Now, while your feet still do it.`, { mor: 1 }, 0, `It's four in the afternoon outside. You'd have sworn it was night. You stand there blinking on the pavement with all your money.\n\nBehind you, through the door, just before it shuts: a cheer. It was red.`, { do: () => { S.gmb = Math.max(0, (S.gmb || 0) - 1); oLow(); }, rx: /leave|no|go|out/i }]
]);
SCF('o_cas2', { n: 'A man you owe nothing', who: 'pal', bg: 'phone', w: 'Eleven at night, a number you\'ve started to recognise', nx: 1, c: () => (S.gmb || 0) > 2 }, () => `It's the host. That's what they call him, *the host*. He's sent a photo of a suite. There's a fruit basket, and a car waiting downstairs, and your name on a cake.\n\n*Everything's taken care of. We miss you!*\n\nYou've got the jacket on. You don't remember putting it on.`, () => [
  [`Take the jacket off. Block the number.`, { mor: 2 }, 0, `There's another number under it. You block that. There's an app. You delete the app. It asks if you're sure, and it asks again, and it offers you two hundred euros of free play.\n\nThat's what does it. Two hundred euros. *That's* what they think it takes.`, { do: () => { S.gmb = 0; }, fact: 'You stopped gambling the night a casino sent you a cake', why: 'You stopped', rx: /block|off|delete|stop|no/i }],
  [`Tell somebody`, { mor: 4 }, 0, () => tf(`You ring ${crewL()[0] ? nm1(crewL()[0].id) : 'your mother'}. You say it as a joke. There's a long gap on the line, and it's not a joke-sized gap.

"How much?" says the phone.

You say it. It's the first time you've heard it.

"OK," says the phone. "OK. Give me your card. I'm serious. I'm coming over, and you're giving me your card."`), { do: () => { S.gmb = 0; const c = crewL()[0] || ch('mom'); if (c) trust(c.id, 7, 'You told them about the casino'); }, why: 'Somebody else has got your card now', fact: 'You told somebody about the gambling, and they took your card', rx: /tell|call|help|friend|mom/i }],
  [`Get in the car`, { mor: -3 }, 0, () => { const v = Math.round(S.cash * .12 / 1e3) * 1e3; return `The cake's quite good.\n\nYou lose ${eur(v)}. It takes until ten past six. On the way out he shakes your hand with both of his, and he knows your mother's name.`; }, { do: () => { S.cash = Math.max(0, S.cash - Math.round(S.cash * .12 / 1e3) * 1e3); S.gmb++; dyLate(5, 1); later('o_cas2', 5); if (chance(.35)) kn('night', 'You lost a fortune in one night at a casino', { st: 2, n: 14, r: .6, h: 58 }); }, why: 'You lost more than most people earn in ten years', rx: /car|go|play|suite/i }]
]);
OUT('o_boat1', 'boat', { n: 'Whose boat is it?', bg: 'boat', w: 'Two hours out, flat blue water' }, () => tf(`${S.o.sp > 9e3 ? 'You paid for it, and you still feel like a guest.' : 'You\'re not sure whose boat it is. You\'ve asked four people. They all thought it was yours.'}

There's a slide on the side of it. ${oWn() ? '{ow1}\'s been down it nineteen times. {ow1}\'s wearing a captain\'s hat. The captain isn\'t.' : 'There are nine people you don\'t know asleep in the sun.'}

And there's a glint on the rocks, there, and again. It's a lens. It's always a lens.`), () => [
  [`Wave. Then moon them.`, { aura: 1, mor: 3 }, 0, `It's on page four, with a small black square over it. The headline's about your *form*.\n\nThe kit man cuts it out and sticks it to your peg. It stays there till somebody's kids come in.`, { do: () => { oHot(30, 'You showed a photographer your backside from a boat'); aud('online', 7); aud('brand', -3); }, rx: /wave|moon|show|arse|ass/i }],
  [`Lie flat till he's gone`, {}, 0, () => tf(`Forty minutes on hot wood with your face on a cleat. ${oWn() ? '{ow1} brings you a sandwich, crawling, like in a war film.' : 'A steward crawls over with a sandwich.'}

It's oddly nice. You can hear the water under your ear. It doesn't know who you are.`), { do: oLow, rx: /lie|hide|flat|down|below/i }],
  [`Jump in and swim over to him`, { aura: 3 }, 0, `It's further than it looks. You come up next to his rock like a seal. He nearly falls in.\n\n[Photographer] "How did you…" he says. He's about sixty. He's got a flask and a folding chair and a bad knee.\n\nHe tells you who rang him. It's somebody on the boat. He's so impressed that he actually *tells* you.`, { do: () => { bump('fit', 1); aud('press', 5); }, fact: 'A photographer on a rock told you who on the boat had called him', rx: /swim|jump|him|over/i }]
]);
OUT('o_bea1', 'beach', { n: 'Sunbed politics', bg: 'beach', w: 'Four in the afternoon, a bass drum, sand in everything' }, () => tf(`A sunbed here costs what a car cost where you grew up. You've got two. There's a bucket with ice in it, and a man whose whole job is to come and look at the ice.

At the next bed there's a guy you know. Everybody knows him. He plays for ${rivalOf(S.club) ? tname(rivalOf(S.club)) + '\'s' : 'another'} under-21s, he's got a chain down to his belly button, and he's telling eleven people how he finished you last season. He never played against you. He hasn't seen you.`), () => [
  [`Lie there and listen to all of it`, { mor: 3 }, 0, `It's a *great* story. You're terrible in it. You fall over twice. You cry in the tunnel.\n\nWhen he's finished, you clap. Slowly. He turns round. You watch the blood go out of him from the top down, like a drink through a straw.\n\n"What happened then?" you say. "Did he ever play again?"`, { do: () => { oHot(16, 'You lay on the next sunbed while a young player told everybody how he\'d finished you', 1); aud('online', 7); aud('rival', 4); }, rx: /listen|lie|wait|clap/i }],
  [`Football, now, on the sand. Him against you.`, { aura: 2 }, 0, `He can't say no. There are eleven people looking at him.\n\nIt's five minutes, and it isn't kind. He's quick, but it's sand, and you grew up on worse. At the end he's sitting in the sea with the chain in his mouth.\n\nYou give him a hand up. "Keep telling it," you say. "It's a good story."`, { do: () => { bump('fit', -2); oHot(14, 'You played a young rival one against one on the beach', 1); }, rx: /play|sand|football|now|against/i }],
  [`Go for a swim, and leave it`, { mor: 3 }, 0, `The water's warm for ten metres, and then it's *cold*, and it takes your whole head off and puts it back on clean.\n\nWhen you come out he's gone. There's a note on your towel, in a beach bar's biro. *Sorry. I didn't see you.* And then, smaller: *You're my favourite player.*`, { do: () => { bump('fit', 1); oLow(); }, rx: /swim|leave|sea|water|ignore/i }]
]);

// ---------- when nothing in particular happens. Something always does. ----------
const GARR = {
  din: [`They give you the table by the wall, the one where you can see the door. You didn't ask for it.`, `It smells of garlic and other people's money.`], club: [`The bass gets to you before the door does.`, `Inside it's hot, dark, and all one song.`], roof: [`You can see the whole city from up here. It looks like it's behaving itself.`, `Heaters, blankets, somebody laughing at nothing.`], shop: [`It's so quiet that you can hear your shoes.`], cage: [`Concrete, a fence, a ball going *thud*.`], late: [`There's a light, a hatch, and a smell that makes your knees go.`], walk: [`Nobody. Wind. A dog with a stick that's too big for the gate.`], casino: [`It's ten in the evening in here. It's always ten in the evening in here.`], gymb: [`Leather, sweat, a bell.`], barb: [`Hot towel. Bad radio.`], help: [`Aprons on a hook. A list. Your name's on it, spelled wrong.`], home: [`It starts at ten. By eleven you don't know who's in your kitchen.`], block: [`Same step. Same crack in it.`],
  tennis: [`It's so green that it looks switched on.`], race: [`You feel it in your teeth first.`], hoops: [`The floor's so shiny that you can see yourself in it, upside down.`], fashion: [`Everybody's wearing sunglasses. It's indoors, and it's dark.`], gala: [`There are steps. There are always steps.`], fight: [`Smoke, lights, four thousand men who all think they could've been one.`], gig: [`It's black, and then there's a scream, and it's the whole building.`], film: [`A red carpet, wet at the edges.`], awards: [`Eleven hundred people at round tables, all looking over each other's shoulders.`], art: [`White walls. A fridge. You don't know if it's art or a fridge.`], beach: [`Salt, coconut, somebody else's music.`], boat: [`It's bigger than your school.`], carnival: [`The street's *moving*. Not the people. The street.`], parade: [`Flags out of every window, and a horn that hasn't stopped since breakfast.`], ball: [`A band on the roof, and peanuts under your shoes.`], pitch: [`It's enormous, and it's green, and nobody's running.`], dyckman: [`You hear it three blocks before you see it.`], streams: [`Seventy thousand people screaming at two men who are famous for sitting down.`]
};
const GHK = [
  ['His hat', c => 1, `A kid's come up. He's about seven. He doesn't say anything. He's holding out a hat, and there's a pen in it, and behind him there's a father pretending he had nothing to do with it.`, [
    [`Sign it. Ask him his name.`, { mor: 2, fans: 1 }, `"Matteo," he whispers. "With two."\n\n"Two what?"\n\nHe doesn't know. He looks at his father. You write *Matteo, with two.* He walks off reading it.`, 0, /sign|name|yes/i], [`Put the hat on. Give him yours.`, { mor: 3, aura: 1 }, `It doesn't fit. It sits on top of your head like an egg cup. You wear it all night, wherever you are, with whatever you're wearing. It's in every picture.`, () => oHot(8, 'You swapped hats with a seven-year-old, and wore his all night', 1), /swap|hat|give/i], [`"Not now, buddy."`, { mor: -2 }, `He says "OK." That's all he says. He puts the pen back in the hat, very carefully.\n\nIt's nothing. It's the only thing about the evening that you remember.`, () => aud('casual', -2), /no|not now|busy/i]]],
  ['A free drink with a bill', () => adult(), `There's a woman at your elbow with a phone. She isn't filming. She's *already filmed*. She turns the screen round, and it's you, ten minutes ago, with your finger in your nose.\n\n[Woman with a phone] "Two thousand," she says. She's quite friendly about it.`, [
    [`"Post it. Tag me."`, { aura: 4 }, `She wasn't ready for that. She looks at the video. She looks at you.\n\nYou post it yourself, before she can. *Scouting.* It gets more likes than your last goal.`, () => { oHot(12, 'Somebody tried to sell you a video of you picking your nose, so you posted it yourself', 1); aud('online', 7); }, /post|tag|go ahead|don'?t care/i], [`Pay her`, { cash: -2000, mor: -2 }, `She deletes it in front of you. She's very professional about it. She even shows you the bin, and that it's empty.\n\nIt's up by morning. It was never the only one.`, () => { oHot(24, 'There\'s a video of you with your finger in your nose'); }, /pay|money|ok/i], [`"What do you need it for? The money."`, { mor: 1 }, `[Woman with a phone] "Rent," she says. It comes out before she can dress it up.\n\nYou give her a shirt out of your bag instead. Signed. It goes for three thousand one hundred. She sends you a picture of the receipt from the landlord. You didn't ask for one.`, 0, /why|need|what for/i]]],
  ['Wrong table', c => S.fame > 20, `There's a man coming over with his arms open. He hugs you. He *lifts* you. "TOMÁS!" he shouts in your ear.\n\nYou're not Tomás. He's crying a bit.\n\n[Man with open arms] "Eleven years," he says. "You haven't changed."`, [
    [`Be Tomás`, { mor: 4 }, `You're Tomás for forty minutes. You forgive him for the thing with the boat. You ask about Lucía. Lucía's fine; she's got twins.\n\nSomewhere out there there's a man called Tomás who's been forgiven, and he doesn't know.`, () => oLow(), /be|tomas|hug|yes/i], [`"I'm not Tomás. But sit down."`, { mor: 2 }, `He looks at you, and looks, and then he gets it, and his hand goes to his mouth.\n\n[Man with open arms] "You're the *footballer*," he says. He's disappointed. He's so disappointed that you buy him a drink.`, () => oPay(20), /not|sit|footballer/i], [`Get security`, {}, `They're very quick. They've got him by both arms before you've finished the sentence, and he's still smiling, and he's still calling you Tomás.\n\nYou can't eat after that.`, () => bump('mor', -3), /security|help|off/i]]],
  ['The other lot', () => S.fame > 15 && !!rivalOf(S.club), () => `Eight of them. Matching jackets. ${rivalOf(S.club) ? tname(rivalOf(S.club)) : 'The other lot'}. It's somebody's birthday, and they've seen you.\n\nThey start singing. It's about you. It rhymes. Somebody's actually worked on it.`, [
    [`Conduct`, { aura: 3 }, `You get up on a chair and bring in the second verse. They don't *have* a second verse. There's a panic. The birthday boy makes one up, and it's filthy, and everybody in the place is crying with laughter, you as well.`, () => { oHot(12, 'Rival fans sang a song about you, and you stood on a chair and conducted', 1); aud('rival', 7); aud('ultra', -1); }, /conduct|sing|chair|join/i], [`Send eight glasses of milk over`, { aura: 4 }, `The waiter carries them on one tray. He's having the best night of his life.\n\nThe singing stops. The birthday boy looks at the milk. He stands up. He drinks it down in one, with his eyes on you, and bangs the glass on the table.\n\nRespect. It's a strange kind, but it's respect.`, () => { oPay(16); oHot(10, 'You sent eight rival fans a glass of milk each', 1); aud('rival', 5); aud('ultra', 4); }, /milk|send|drinks/i], [`Leave before the chorus`, { mor: -1 }, `They cheer when the door shuts. You can hear it down the street, and then you can still hear it in your head at home. It's catchy. That's the problem. By Monday you're humming it in the shower, and the dressing room's gone quiet.`, () => aud('rival', -1), /leave|go|ignore/i]]],
  ['A face from before', () => 1, () => `Somebody's looking at you the way you look at a word you can't remember. Then it comes, for both of you, at the same second.\n\nIt's the kid from the trial. The other one. There were two of you left at the end, and one place.\n\n[Guy with a tray] "Hey," he says. He's working here.`, [
    [`"You were better than me that day."`, { mor: 2 }, `He puts the tray down.\n\n[Guy with a tray] "I know," he says. And then he laughs, and it's a real one. "I *know* I was. I tell everybody. Nobody believes me."\n\nYou write it on the back of a bill. *He was better than me. * You sign it. He frames it. You see it there years later, over the till.`, 0, /better|you were|honest/i], [`Ask him what happened after`, { mor: 1 }, `A knee. Then a girl, then a kid. Then the girl went. "The knee got better," he says. "The rest's still out injured."\n\nHe tells it well. He's told it a lot. He asks about your life, and you find yourself complaining about a *hotel*, and stop in the middle.`, 0, /what|happened|after|ask/i], [`Leave a tip that's a mistake`, {}, `Three thousand. You put the glass on it and go.\n\nHe catches you two streets away. He's been running. He holds it out, and he isn't angry, he's just shaking his head.\n\n[Guy with a tray] "Come back and *eat*," he says. "If you want to do something. Come back and say my name."`, () => 0, /tip|money|leave/i]]],
  ['It\'s only the weather', () => 1, () => `The lights go out. All of them, the whole street. There's a second of nothing, and then everybody says "oooooh", like children.\n\nNobody knows who you are in the dark.`, [
    [`Stay exactly where you are`, { mor: 5 }, `People find candles. Somebody's got a guitar; there's always one. A woman you can't see tells you about her divorce, and you tell her about your left knee. She thinks you're a postman.\n\nWhen the lights come back on she looks at you, and says "oh, for God's *sake*".`, () => oLow(), /stay|sit|wait/i], [`Sing`, { mor: 3, aura: 1 }, `You can't sing. It's dark. It doesn't matter.\n\nBy the second line there are forty people. By the chorus it's the street.`, () => aud('casual', 2), /sing|song/i], [`Slip out while nobody can see`, { mor: 2 }, `You walk home through a city with no lights on. You can see stars. You didn't know there were any here.\n\nYou're nearly at your door when it all comes back, window by window, and somebody shouts your name from a balcony.`, () => oLow(), /leave|slip|out|home/i]]],
  ['Four Santas', () => (m => m === 11)(dday(dnow()).getUTCMonth()), `Four men dressed as Santa come in. One's bleeding from the ear. They sit down and don't say a word. You all look at them.\n\n[Second Santa] "Don't ask," says the second Santa.`, [
    [`Ask`, { mor: 4 }, `It takes them forty minutes. There's a reindeer in it. The reindeer's *real*.\n\nYou've paid for every drink before they get to the bit with the lake.`, () => oPay(60), /ask|what/i], [`Don't ask`, { mor: 1 }, `You nod. They nod. One of them raises his glass to you, and his beard falls in it.\n\nYou think about it for years.`, 0, /don'?t|nod|leave/i]]],
  ['A mother', () => S.fame > 12, `A woman of about fifty sits down across from you. She doesn't ask if it's free.\n\n[Woman in a raincoat] "My son's got your poster," she says. "He's stopped going to school. He says you left at sixteen. He says *you* didn't need it."\n\nShe isn't crying. She's done that already. "So," she says. "What do I tell him?"`, [
    [`Ring him. Now, on her phone.`, { mor: 3 }, `"Yo," says a voice. "Mom, I *said*…"\n\n"It's not your mom."\n\nYou don't give a speech. You tell him the number: how many of the kids from your year got a contract. Then you tell him what the others are doing. There's a long quiet.\n\n[Woman in a raincoat] "He's never quiet," she says, with her hand on the phone.`, () => { aud('casual', 3); }, /call|ring|phone|talk to/i], [`"Tell him I can't do my own taxes."`, { mor: 1 }, `She thinks about it.\n\n[Woman in a raincoat] "Is that true?"\n\n"I've got a man. If he robs me, I won't know for ten years."\n\nShe writes it down. She actually writes it down. She gets up, does up the raincoat, and shakes your hand like a teacher.`, 0, /tax|tell him|truth/i], [`"I don't know. I'm sorry."`, {}, `[Woman in a raincoat] "No," she says after a bit. "Well. At least you didn't sign something."`, () => bump('mor', -2), /don'?t know|sorry/i]]]
];
const ghk = () => { const o = S.o || {}, l = GHK.filter(h => h[1]()), s = S.ghs = S.ghs || []; if (!o.gh) { const f = l.filter(h => !s.includes(h[0])), h = pick(f.length ? f : l); o.gh = h[0]; s.unshift(h[0]); if (s.length > 5) s.length = 5; } return GHK.find(h => h[0] === o.gh) || GHK[0]; };
SCF('o_gen', { n: () => ghk()[0], bg: () => plO(S.o?.id)?.im || 'street', w: () => { const P = plO(S.o?.id); return P ? `${plN(P)}, ${cyN(P.ct)}` : 'Out'; }, nx: 1 }, () => { const P = plO(S.o?.id), h = ghk(); return tf(`${pick(GARR[P?.k] || GARR.walk)}\n\n${val(h[2])}`); }, () => ghk()[3].map(a => [a[0], a[1], 0, () => tf(val(a[2])), { do: a[3] ? () => a[3]() : undefined, rx: a[4] }]));
