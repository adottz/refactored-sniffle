// Road to GOAT: the long storylines, in the grown-up voice. Everybody who does something wrong here is invented.
// Written with ARC (arcs.js). S.dbt is what happened with the envelope on the last night (days.js).
const dbt = () => S.dbt || (S.dbt = { t: 'fence' }), fD = () => fl('debt'), lendIn = () => joinN('lend', 'Lends money at home. Has kept a notebook on you since you were a child. Never raises his voice.', 20);
const endD = () => { const f = fD(); return f.read ? 'street' : f.tape && f.cops ? 'wire' : f.truth && !f.tape ? 'his' : f.tape || f.even ? 'even' : 'paid'; };
const crSafe = i => cr1(i) || cr1(0) || ch('mom'), idF = i => () => crSafe(i)?.id;

// ---------- 1: what you owe ----------
ARC('debt', { n: 'What You Owe', bg: 'backroom', tag: 'A man from home has kept a notebook on you since you were a kid. Now he wants to talk about it.', c: () => S.sm.length > 1,
  gist: () => tf('{lend}, a loan shark from {home}, has written down everything he ever paid for the player since childhood and treats the player as an investment. {f1} secretly owes him money. He wants inside information, not cash.'),
  ends: {
    paid: ['Paid in full', 'He tore the page out himself. Some nights you still look at who is parked outside.', { mor: 6 }, { men: 1 }],
    wire: ['The witness', 'Six years of files, and the last page was you. Some people at home do not say hello any more.', { mor: 4, fans: 3, aura: 4 }, { men: 2 }],
    street: ['Out loud', 'You read it with the door open. After that nobody was scared of a notebook.', { aura: 8, fans: 6 }, { men: 2 }],
    even: ['Careful men', 'You have your copy, he has his. Neither of you has blinked yet.', { aura: 4, mor: 2 }, { men: 1 }],
    his: ['His', 'You sent him one name on a Friday night. He printed it out. He never asked for money again.', { mor: -9, aura: -4 }, { men: -1 }]
  } }, [
  ['Squared paper', { bg: 'backroom', w: 'Tuesday, ten to midnight, your bedroom', g: 0 }, () => `Your phone buzzes on the floor by the bed. It's a photo. No text.

It's a page from a school notebook. Squared paper, old ink, and at the top there's your name. Under that there's a list.

*Fence, July. Put in 100, took out 340.*
*Boots, 60. Bus to the trial, 22. Boots again, 75.*
*Dentist, 210.*

It goes on. It goes all the way down, years and years of it, in the same tiny handwriting. The last line's from this summer.

${dbt().t === 'back' ? `*Envelope, 900. Returned. Noted.*` : dbt().t === 'no' ? `*Envelope, 900. Refused by him, taken by his mother.*` : `*Envelope, 900.*`}

Then the phone rings.

[{lend}] "I'm not calling to ask you for anything," he says. "I just thought you should see it. A man should know what he cost."

In the background somebody's laughing. You'd know that laugh anywhere. That's {f1}.`, [
    ['"What\'s the total? I\'ll send it tonight"', { aura: 1 }, 0, `[{lend}] "See, that's what I like. No stories," he says.

He doesn't give you a number. You ask again. You can hear him turn a page.

[{lend}] "Eleven per cent," he says. "Of you. As long as it goes. But there's no hurry." A spoon in a cup. "Get some sleep. You've got training at ten."

You never told him you've got training at ten.`, { fl: { ask: 1 }, do: lendIn, fact: '{lend} wants eleven per cent of you, for as long as it goes', why: 'He does not want his money back' }],
    ['"Put {f1} on the phone"', { mor: -2 }, 0, `The laughing stops.

[{lend}] "{F1}'s a good kid," he says. "Good kids need things sometimes."

"How much?"

[{lend}] "Ask {f1o}. I don't talk about other people's business. That's why they trust me."

You call {f1}. It rings out. You call again. At ten past three there's a text.

*its not what you think*`, { fl: { f1: 1 }, do: lendIn, fact: 'You heard {f1} laughing in the background when {lend} called', why: 'You know that laugh' }],
    ['Hang up. Block him', { mor: 1, aura: 1 }, 0, `One second. Done. You turn the phone round and you lie there, very pleased with yourself.

Four minutes later there's a call from your mom.

[Mom] "Why is {lend} calling me in the middle of the night?" she says.

She's trying to sound angry. She's whispering.

[Mom] "He said to tell you he's proud of you."`, { fl: { mom: 1 }, do: lendIn, fact: 'You blocked {lend}, and four minutes later he called your mother', why: 'He has got all the numbers' }],
    ['"You bought a kid some boots. That doesn\'t make you my father"', { aura: 5, mor: -1 }, 0, `The line's quiet for so long you check if he's still there.

[{lend}] "No," he says. "Your father I bought a car."

You sit up.

[{lend}] "Ask your mother about the car," says {lend}. He doesn't sound angry. He sounds tired. "Good night, champ."`, { fl: { car: 1 }, do: lendIn, fact: '{lend} says he once bought your father a car. Your mother has never mentioned it', why: 'Your father I bought a car' }]
  ]],
  ['Nine thousand', { bg: 'kitchen', w: 'Seven in the morning, your kitchen', who: idF(0) }, () => `${withL().some(c => c.id === cr1(0)?.id) ? `{F1}'s sitting in your kitchen in the dark, coat on, bag packed.` : `Somebody's leaning on your doorbell. It's {f1}. Backpack, no coat, a whole night of not sleeping all over {f1p} face.`}

[{f1}] "Nine thousand," {f1} says. "Don't say anything yet. It was four. It was two months of my mom's rent. Then it was my cousin's bail. Then it was just the thing itself. You pay it and it *grows*, {@bro}."

"Why didn't you tell me?"

[{f1}] "Because you'd have paid it," {f1s} says, like that's obvious.

{F1s} picks at a thread on {f1p} sleeve.

[{f1}] "He doesn't even ask for the money any more. He asks about you. Who you're with, what time you sleep, who's got a bad knee. Normal shit. I thought it was *normal*. I thought he just missed you."

It gets very quiet in that kitchen.

"What did you tell him?" you say.`, [
    ['"I\'ll pay it. All of it, right now"', { mor: 1 }, 6, `You do it on your phone, sitting on the floor. Nine thousand. There's a field for a note, and you leave it empty.

{F1} is crying with no noise, the way you do when you grew up in two rooms.

Four minutes later the phone buzzes. It's all come back.

*Not necessary,* he writes.

So now you both know. It was never about the nine thousand.`, { fl: { pay: 1 }, fact: 'You tried to pay {f1}\'s nine thousand, and {lend} sent it straight back', why: 'He sent it back' }],
    ['"Every single thing you told him. Start at the beginning"', { aura: 2, mgr: 1 }, 2, `It takes an hour and ten minutes. You write it down. Dates, names, whose hamstring, which bus, who had a fight with who.

{F1} remembers everything. {F1s}'s always remembered everything. {F1s} should've been a lawyer.

At the end there's one full page in front of you, in your own small handwriting, on squared paper, because that's what was in the drawer.

You both look at it.

[{f1}] "That looks just like his," {f1} says.`, { fl: { list: 1 }, fact: 'You wrote down everything {f1} ever told {lend}. It filled a page', why: 'Now you have got a page, too' }],
    ['"Get out. I mean it. Get out of my house"', { mor: -5, aura: 1 }, -14, `{F1s} nods. {F1s} nods like {f1s}'s been waiting for it since the airport.

[{f1}] "Okay," {f1} says. "Okay. You're right."

The door closes so carefully you don't even hear it.

There's a plastic bag on the counter. You think it's rubbish. It's bread from the place on the corner at home, the good one, two days old, wrapped in a T-shirt so it wouldn't get crushed.`, { fl: { cut: 1 }, fact: 'You threw {f1} out over nine thousand. {F1} had brought you bread from home', why: 'Bread from home, wrapped in a T-shirt' }],
    ['"You sold me. For nine grand. You could\'ve at least asked for ten"', { mor: 2 }, 5, `Nothing. Then a noise comes out of {f1o}, half a sob and half a laugh, and then it's both of you, holding on to a kitchen counter at seven in the morning.

[{f1}] "I'm so sorry," {f1} says into your shoulder. "I'm so fucking sorry, {@bro}."

"I know."

[{f1}] "He's not going to stop."

"I know."`, { fl: { ok: 1 }, fact: '{f1} told you about the nine thousand, and you made a joke, because somebody had to', why: 'Somebody had to make the joke' }]
  ]],
  ['Eight words', { bg: 'dressing', w: 'Friday, five to seven, the training ground', g: 2 }, () => `The team for tomorrow goes up at eight. Right now nobody outside this building knows it. There's people who'd pay a lot of money for that hour.

Every August a man in a grey suit comes and shows you slides about it. *One message,* the last slide says. *That's all it takes.*

*Evening,* writes {lend}. *${gkp() ? `One small thing. You in goal tomorrow?` : `One small thing. Who's in goal tomorrow?`}*

You're still reading it when the next one comes in. It's a photo, taken from a car. You know that door. You know that light over the door. That's ${cw2('{f2}, taking out the trash', 'your mom, looking for her keys')}.

*Nice and quiet here,* he writes.`, [
    ['Send him the name', { mor: -7, aura: -3 }, 0, `You type it. One surname. You look at it for a while, and you press send, and it makes that little *whoosh*.

He sends a thumbs up.

That's it. The ceiling doesn't come down. You play on Saturday, and somebody passes you the ball, and you think: you don't know. You have no idea who you're passing to.

On Monday there's four thousand in your account, from a company that sells tiles.`, { fl: { truth: 1 }, do: () => { fx({ cash: 4000 }); }, fact: 'You told {lend} who was in goal the night before a match, and a company that sells tiles paid you four thousand', why: 'One surname, on a Friday night' }],
    ['Send him the wrong name', { aura: 4, mor: -2 }, 0, `You type the wrong one. You even add *not 100% sure*, which is a nice touch.

On Saturday the team comes out, and you look at the goalkeeper, and he looks back at you like, *what?*

After the match there's one message.

*Well. Everybody makes mistakes.*

And under it, a minute later:

*Not me, though.*`, { fl: { lie: 1 }, fact: 'You gave {lend} the wrong goalkeeper on purpose. He lost a lot of money', why: 'It cost him, and he knows who cost him' }],
    ['Go down the hall and show it to the integrity officer', { mgr: 5, team: 2, mor: 1 }, 0, `You didn't even know the club had one. She's in a room next to the boiler: ex-police, reading glasses on a string, a plant that's seen better days.

She reads it twice. She reads the page with your name on it. Then she gets up and closes the blinds.

[Integrity officer] "You know how many players have come through that door in eleven years?" she says. "One. You."

She slides a notepad over.

[Integrity officer] "Don't answer him. Start with the fence."`, { fl: { club: 1 }, fact: 'You showed the club\'s integrity officer everything about {lend}. You were the first player who ever came', why: 'The first one in eleven years' }],
    ['Don\'t answer. Send him a photo of the clock', { aura: 3 }, 0, `Eight o'clock. You take a photo of the team sheet on the wall, with the clock over it, and three hundred thousand other people get it at the same moment he does.

*There you go,* you write.

He doesn't answer for two days.

*Funny,* he writes on Sunday. *Your father was funny too.*`, { fl: { mock: 1 }, fact: 'You sent {lend} the line-up at the exact minute everybody else got it', why: 'He got it with everybody else' }]
  ]],
  ['Two ribs', { bg: 'hospital', w: '4.12 a.m.', g: 2, who: () => cw2(cr1(1)?.id, cr1(0)?.id) }, () => `The phone. Twelve past four.

${S.vow?.k === 'home' ? `You promised you'd always pick up. You pick up.` : `Nobody calls at twelve past four with good news.`}

${cw2(`It's {f1}, and {f1s}'s crying.

[{f1}] "It's {f2}," {f1} says. "They got {f2}. We're at the hospital. They didn't even *take* anything, he had his phone in his hand, they didn't even take the fucking *phone*."`, `It's your mom, and she's using her calm voice.

[Mom] "It's {f1}," she says. "I'm at the hospital. Sit down first. Are you sitting?"`)}

${withL().some(c => c.id === cw2(cr1(1)?.id, cr1(0)?.id)) ? 'Two days at home, for a birthday. Two *days*.\n\n' : ''}Two ribs. A wrist. Eleven stitches over the eye. Three guys outside the laundromat, half past one. They knew the name. One of them held the door open for an old lady while the other two worked.

"Did they say anything?"

There's a long breath.

${cw2(`[{f1}] "They said to tell you good luck on Sunday."`, `[Mom] "They said to tell you good luck on Sunday."`)}`, [
    ['Get on a plane. Right now', { mgr: -7, fit: -6 }, 12, () => `You don't ask anybody. You leave a note on a door.

Nineteen hours later you're in a plastic chair next to a bed. {${cw2('F2', 'F1')}} looks like somebody drew a face on a pillow. One eye opens.

[{${cw2('f2', 'f1')}}] "You've got a game," {${cw2('f2', 'f1')}} says through a split lip. "You dumbass. You've got a *game*."

You say you know.

The nurse wants a selfie. You say no. Then you see she's been on her feet since yesterday, too, and you take the selfie.`, { fl: { fly: 1 }, fact: 'You flew home without permission after your friend was beaten up because of you', news: ['Absent without leave', '{last} missed training yesterday. The club spoke of "a private matter" and did not say whether there would be a fine.'], why: 'Nineteen hours for one plastic chair' }],
    ['"Who was it? Give me names"', { aura: 2 }, 3, [() => `[${cw2('{f1}', '{old}')}] "We know where they drink," says ${cw2('{f1}', '{old}, who has taken the phone')}.

There's other voices in the background now. You know all of them. Somebody says *tonight*.

They're waiting for you to say something. You're on the other end of a phone in {city}, barefoot on cold tiles, and you know that whatever you say next is going to happen.`, [
      ['"Then go"', { mor: -9, aura: 3 }, 2, `You hang up. You sit on the edge of the bath until it gets light.

It's on the local news before lunch. A bar, four guys with bats, one in custody. A nineteen-year-old lost an eye. They show his school photo.

He was the one who held the door.

*Done,* somebody writes.

You're sick twice. You play on Sunday. You play really well, that's the worst thing, you play the best game of your life.`, { fl: { rev: 1 }, fact: 'You said "then go". A nineteen-year-old lost an eye', why: 'He was the one who held the door' }],
      ['"No. Nobody goes anywhere. Swear it"', { mor: -1, team: 1 }, 4, `"Easy for *you* to say," somebody says in the back.

"Yeah," you say. "It is. Swear it anyway."

It takes twenty minutes. You use up everything you've got, every sleepover, every dead grandmother. You can hear them getting quieter one by one.

"Okay," somebody says in the end, and you can hear something heavy being put down on a table. "Okay. We swear."`, { fl: { calm: 1 }, fact: 'You talked your friends out of going after the three guys. It took twenty minutes', why: 'Something heavy went back on the table' }]
    ]]],
    ['Call the police. Not the ones on the corner. The ones downtown', { mgr: 1, mor: -1 }, 2, `They put you through four times. Then there's a woman eating something.

[{cop}] "{cop}, organised crime," she says. "Who's this?"

You tell her. She stops chewing.

[{cop}] "We've had a file on {lend} for six years," she says. "It's this thick. You know what's not in it? Anybody willing to say it with their own name."

You can hear a chair being pulled up.

[{cop}] "How old are you?" she says. "Never mind. Talk."`, { fl: { cops: 1 }, do: () => joinN('cop', 'Detective, organised crime. Six years on one file. Eats at her desk, never lies to you.', 58), fact: 'You called {cop}, a detective who has had a file on {lend} for six years', why: 'Nobody else ever gave their name' }],
    ['Send him thirty thousand', { mor: -3 }, 1, `This time it doesn't come back.

*Received,* he writes. *That's for the hospital.*

You read that again. You just paid the man who did it, for having done it.

*The eleven per cent is separate,* he writes. *Obviously.*`, { fl: { paid: 1 }, do: () => { fx({ cash: -30000 }); }, fact: 'You paid {lend} thirty thousand after his people broke your friend\'s ribs', why: 'You paid him for the ribs he broke' }]
  ]],
  ['The folding table', { bg: 'backroom', w: 'Thirty hours off, {home}', g: 3, who: 'n_lend' }, () => `You pay cash for the ticket. You don't tell the club, and you don't tell your mom.

The bell over the door of the phone shop still sounds the same. You used to buy gum here.

He's behind the folding table. Coffee, notebook, white shirt. He's got old. Nobody told you he got old.

[{lend}] "Sit," he says. "You're letting the heat out."

There's a chair on your side. You know whose chair that is. Everybody on {st} has sat in that chair.${fD().rev ? `

There's plywood where the window used to be. He sees you looking.

[{lend}] "That boy with the eye," he says. "I pay for his school now. Somebody has to."` : ''}

[{lend}] "You think I'm a bad man," says {lend}, "and I paid for your *teeth*."`, [
    ['Put your phone on the table, face up, recording', { aura: 4 }, 0, () => `He looks at it. He looks at the little red number counting up.

You're sure he's going to stop. He doesn't. That's the thing: nobody's ever asked him. He's been waiting for thirty years for somebody to ask him.

He talks for eleven minutes. Names. Amounts. Who sends the boys, and what it costs, and how he always felt bad about the boys.

[{lend}] "You won't use that," he says at the end. "You're from here."

${fD().cops ? `There's a grey car across the street with a woman in it, eating a sandwich.` : `The bell over the door sounds exactly the same on the way out.`}`, { fl: { tape: 1 }, fact: '{lend} talked for eleven minutes with your phone recording on the table', why: 'Nobody had ever asked him' }],
    ['"Every line on that page, times ten. Then you tear it out"', { mor: 1 }, 0, () => `You put the bag on the table. Sixty thousand. It's not that much, when you look at it. It's about as big as a loaf of bread.

He counts it. He takes his time. Then he turns back the pages, all the way, to old ink, and he tears it out along the wire, slowly, so it doesn't rip.

${fD().truth ? `Then he takes out his phone and turns it round. It's a screenshot. One surname, sent by you, a Friday, 18.57.

[{lend}] "This one I keep," he says.` : `He holds it out. When you take it he doesn't let go right away.

[{lend}] "I had a boy," he says. "He'd be your age."

You're out on the street before you breathe again.`}`, { fl: { full: 1 }, do: () => { fx({ cash: -60000 }); }, fact: 'You put sixty thousand on {lend}\'s table and he tore out your page', why: 'He tore it out slowly, so it would not rip' }],
    ['Open the notebook and read it. Out loud. With the door open', { aura: 7, mor: 2 }, 0, `He puts his hand on it. You look at his hand. He's seventy years old. He takes it away.

You start at A.

You read like you're in church. Names, amounts, dates. Who's behind. Whose ring he's got in the drawer. After the first page there's a woman standing in the door with her shopping. After the third there's nine people. Then you can't see the street any more.

"Two hundred," somebody says. "He told me he had it from *you*."

"He told *me* that."

{lend} is sitting very straight. He's looking at his coffee. In thirty years nobody on {st} ever told anybody else. That was the whole business.

You get as far as M. You don't need the rest.`, { fl: { read: 1 }, fact: 'You read {lend}\'s notebook out loud with the door open, from A to M', why: 'The whole business was that nobody talked' }],
    ['"I\'ve got a page on you, too"', { aura: 3 }, 0, `You unfold it. Dates, names, every question he ever asked {f1}, in your handwriting, on squared paper.

He puts his glasses on. He reads it to the end. He's a careful reader.

[{lend}] "This is good work," he says, and he means it. That's what gives you goosebumps. "You'd have been wasted on a football."

"There's three copies."

He folds it along your folds and gives it back.

[{lend}] "Then we're both careful men," he says. "And careful men leave each other alone."`, { lk: () => !fD().list && tf('You never made {f1} write it all down'), fl: { even: 1 }, fact: 'You showed {lend} your own page about him. There are three copies', why: 'There are three copies' }]
  ]],
  ['The empty shop', { bg: 'street', w: 'Three weeks later, {home}', g: 3, who: idF(0) }, () => { const f = fD(); return `${f.truth && !f.tape && !f.read ? `It's quiet. Weeks of quiet. Then on a Friday, five to seven, it buzzes.

*Evening,* he writes. *One small thing.*

You look at it for a long time. There's a screenshot under it. You don't have to open it. You know what it is.

{F1} is on the couch next to you. {F1s}'s seen your face.

[{f1}] "Is it him?" {f1} says.` : f.tape && f.cops ? `They came at six in the morning. {Cop1} wouldn't tell you the day, she only said not to go near a phone. {F1} filmed it from a roof. An old man in a white shirt, walking to a car, with somebody's hand on his head so he doesn't bump it.

He'd put a tie on. He must've known.

There's paint on your mother's building now. One word. It's not a long word.

[{f1}] "Half the block wants to kiss you," {f1} says, "and the other half won't look at my mom at the bakery."` : f.read ? `The phone shop's empty. Nobody arrested anybody. Nobody had to. The week after you read it, eleven people walked in there together, and he looked at them, and he understood that he was just an old man with a book.

He lives with his sister now, two hours away. {F1} saw him at the bus station with one suitcase. {F1s} held the door for him. {F1s} doesn't know why.

[{f1}] "It's for rent," {f1} says. "The shop. It's cheap. Nobody wants it."` : f.tape ? `You've still got the recording. It's eleven minutes and nine seconds long and it's called *Untitled 4*. He knows you've got it. You know he knows.

He hasn't called once.

[{f1}] "So what do you do with it?" says {f1}.` : `No calls. No photos. It took you a week to notice, and another week to believe it.

Then a kid on a bike brings something to your mom's door. It's an envelope, no name. There's a tooth in it. A milk tooth, on cotton wool.

*Found this at the dentist's,* it says. *2.10. Paid.*

[{f1}] "What the *fuck*," {f1} says, very quietly.`}`; }, [
    [() => fD().truth && !fD().tape && !fD().read ? 'Answer him' : fD().read ? 'Rent it. Put a barber\'s chair in it, or a ring, or a desk with somebody who helps people with forms' : 'Take {f1} and walk the whole street, end to end, slowly', { aura: 2, fans: 3 }, 4, () => fD().truth && !fD().tape && !fD().read ? `It's just a surname. It's only a surname. It takes four seconds.

*Whoosh.*

You don't tell {f1}. You say it was your mom.` : fD().read ? `{Old} runs it. He says he's not good with people, and then on the first day there's a queue.

You pay the rent. Nobody knows that except your bank. There's a nail in the wall where the notebook used to hang, and {old} won't let anybody take it out.` : `Some people say hello. Some people find something to look at in their bags. An old man takes his hat off to you, and you don't know which of the two that is.

At the corner there's a kid on a bike.

"You need anything?" he asks you. He's nine. "You need somebody to take something somewhere?"

"No," you say. "Go play."`, { end: endD, do: () => { if (fD().read) { fx({ cash: -40000 }); joinN('old', 'From the old block. Runs the shop you rent there. Says he is not good with people.', 80); } }, why: 'It has to end somehow' }],
    [() => fD().tape && !fD().cops ? 'Take the tape downtown. Ask for organised crime' : 'Throw the phone in the river', { mor: 3 }, 3, () => fD().tape && !fD().cops ? `The woman who comes down to get you is eating something.

[{cop}] "{cop}," she says. "Is that about parking?"

You press play. After forty seconds she sits down on the stairs, right there. After two minutes she stops eating.

[{cop}] "I've been on this man six years," she says when it's over. "How long did it take you?"

"Eleven minutes," you say. "I grew up there."` : `It makes a very small noise.

You stand on the bridge with {f1}, looking at the place where it went in.

[{f1}] "You know it's all in the cloud, right?" {f1} says after a while.

"Shut up," you say. And then you're laughing, both of you, hanging over the railing like two idiots, and for a minute you're {yr} again.`, { end: () => fD().tape ? 'wire' : endD(), why: 'Something had to go in the river' }],
    ['Go up and ask your mom what she knew', { mor: 2 }, 3, () => `She's peeling something. She doesn't stop peeling.

[Mom] "I knew about the boots," she says. "I knew about the dentist. You had an abscess, you were screaming, it was the twenty-eighth of the month. What was I supposed to do? Let you scream?"

She puts the knife down.

[Mom] "I paid him back every cent of that," your mother says. "Every *cent*. It took me two years. He never crossed it out. I saw it in his book once, and I said, you have to cross that out. And he smiled at me."

It gets dark. Neither of you turns the light on.`, { end: endD, fact: 'Your mother had paid {lend} back for the dentist years ago. He never crossed it out', why: 'He never crossed it out' }]
  ]]
]);

// ---------- 2: somebody is talking ----------
// Whoever trusts you least is the one who sold it. With one friend it is the boy who had the other bed.
const leakC = () => ch(fl('leak').who) || cr1(0) || ch('mom'), leakN = () => leakC().n.split(' ')[0], leakP = k => prn(leakC(), k), leakPick = () => { const l = crewL().slice().sort((a, b) => trOf(a) - trOf(b)); return l.length > 1 ? l[0].id : ch('n_room') ? 'n_room' : l[0]?.id; };
Object.assign(TK, { lk: leakN, lks: () => leakP('s'), lko: () => leakP('o'), lkp: () => leakP('p') });
// Writes a flag before the text is read.
const fl0 = id => arcS(id).f, nmGran = () => ({ es: 'Altagracia', pt: 'Conceição', it: 'Assunta', fr: 'Yvette', de: 'Hannelore', nl: 'Neeltje', en: 'Dorothy', wa: 'Abena', ar: 'Khadija', tr: 'Nezihe', sl: 'Milica', no: 'Solveig', gr: 'Eleni', jp: 'Haruko', kr: 'Sun-ja' })[NAT[prof().her || S.p.nat]?.nm] || 'Rosa';
const inno = () => crewL().find(c => c.id !== fl('leak').who) || ch('mom');
TK.inn = () => inno().n.split(' ')[0];
ARC('leak', { n: 'Four People Knew', bg: 'papers', tag: 'Somebody close to you is selling your life by the line.', ok: () => crewN() > 0, c: () => crewN() > 0 && S.sm.length > 6,
  gist: () => tf('Private things about the player keep appearing in {tab}\'s stories. The one who sells them is {lk}, a friend, out of hurt and money trouble.'),
  ends: {
    chairs: ['An empty chair', 'You still set the table for one too many sometimes. Nobody says anything.', { mor: -6, aura: 3 }, { men: 2 }],
    blood: ['Paid back in dishes', 'It took a year of small things. Then one day somebody made the joke about it.', { mor: 9, team: 2 }, { men: 1 }],
    double: ['Fed by hand', 'You fed her eleven lies in one spring. The last one cost her the job.', { aura: 7, mor: -2 }, { men: 1 }]
  } }, [
  ['The last stall on the left', { bg: 'papers', w: 'Thursday, breakfast', g: 0 }, () => `The press officer sends you a link with no comment. That's a comment.

*HE THROWS UP BEFORE EVERY GAME*

It's true. That's the problem. Every match, twenty minutes before, last stall on the left, with the tap running so nobody hears. You've never told a soul.

Okay. You've told four.

You sit on the edge of the bed and you count them on your fingers. ${cw3('{F1}. {F2}. {F3}. Your mom.', cw2('{F1}. {F2}. Your mom. {Room}, back when you shared a room.', '{F1}. Your mom. {Room}, back when you shared a room. The guy who cleans the toilets.'))} And with every finger you hate yourself a little more.

At the bottom it says who wrote it. {tab}.`, [
    ['Write to all of them. "Which one of you was it?"', { mor: -4 }, 0, () => `Nobody answers for six minutes. You can see that they've all read it.

[{inn}] "are you serious right now," writes {inn}.

[Mom] "I am going to pretend I did not get this," your mom writes, and turns her phone off.

{Lk} writes nothing. {Lk} writes nothing for so long that you think: well, that's what I'd do too, if somebody asked me that.`, { fl: { open: 1 }, do: () => { fl0('leak').who = leakPick(); crewL().forEach(c => trust(c.id, -3)); }, fact: 'Somebody told the press you throw up before games. You asked all your friends at once which one it was', why: 'You accused four people to find one' }],
    ['Tell nobody. Tell each of them a different lie', { aura: 3 }, 0, () => `You make a list. It feels disgusting, and you're good at it.

{F1}: you're buying a boat. ${cw2(`{F2}: you've had your heart broken by a dentist. `)}${cw3(`{F3}: you've gone vegan. `)}Your mom: nothing. You can't do it. You write "Mom" and you cross it out.

You drop them in, one a day, in the middle of other things. Like coins in a well.

Then you wait to hear which one splashes.`, { fl: { trap: 1 }, do: () => { fl0('leak').who = leakPick(); }, fact: 'You told every friend a different lie to find out who talks to the press', why: 'One lie each' }],
    ['Call {tab1}', { aura: 1, mor: -1 }, 0, () => `She picks up on the first ring.

[{tab}] "I don't give up sources," she says before you've said a word. "But you've got nice manners, so I'll tell you one thing for free."

You can hear her light something.

[{tab}] "It wasn't for the money," says {tab1}. "Not the first time. That's all you get."`, { fl: { tab: 1 }, do: () => { fl0('leak').who = leakPick(); }, fact: '{tab} said the person who talks about you did not do it for the money, not the first time', why: 'Not for the money. Not the first time' }],
    ['Post a photo of the bucket', { fans: 6, aura: 4 }, 0, () => `It's a red bucket. You put your number on it with tape. *Never miss a warm-up,* you write.

By lunch there's nine thousand people in the comments who throw up before job interviews. By the weekend there's a guy outside the stadium selling little red buckets.

You laugh about it all day. Then it's night, and you've stopped laughing, and somebody still told her.`, { fl: { joke: 1 }, do: () => { fl0('leak').who = leakPick(); }, post: ['dressing', 'never miss a warm-up'], fact: 'You turned the story about throwing up before games into a red bucket. Somebody still told it', why: 'You made it yours' }]
  ]],
  ['Eleven seconds of audio', { bg: 'tv', w: 'Sunday night, after the match', g: 2, pl: 1, who: () => leakC().id }, () => `It's not a story this time. It's a sound file.

They play it on a talk show with your face on the big screen. It's August. It's your voice. It's you at three in the morning, in the camp, with snot in your nose.

*"I can't do this. I swear to God. I want to go home, {@bro}. I just want to go home."*

Four grown men in suits listen to it with their heads on one side. One of them says *concerning*.

You remember recording it. You remember who you sent it to. You sent it to ${cw2('the group. It\'s one of them. There\'s nobody else left', '{f1}. Only {f1}')}.

${cw2('', `And you remember {room} in the other bed, not sleeping.\n\n`)}The phone's going crazy. Your coach, your mom, forty-one others. You don't pick up. You open the group and look at the little round pictures.${fl('leak').trap ? `

And on the ticker under the talk show, in yellow letters: ${['*sources: he is buying a BOAT*', '*sources: secret heartbreak with a DENTIST*', '*sources: he has gone VEGAN*'][Math.max(0, crewL().findIndex(c => c.id === fl('leak').who))] || '*sources: MORE TO COME*'}. You know exactly who got that one.` : ''}`, [
    [() => 'Call {lk}', { mor: -1 }, -2, () => `It rings six times. You know {lks}'s looking at it. You can feel {lko} looking at it.

[{lk}] "Hey," {lk} says.

"Hey."

That's it. That's all either of you says, for maybe a minute. You can hear a TV in the background. It's the same show.

[{lk}] "I didn't know they'd *play* it," says {lk}.`, { fl: { right: 1 }, fact: 'It was {lk} who sold your voice message to a talk show', why: 'You knew before it rang' }],
    [() => 'Call {inn}', { mor: -3 }, 0, () => `[{inn}] "Go on," {inn} says. "Say it."

You say it.

You've known {inn} most of your life, and you've never heard a silence like that one. It's got a floor and it's got walls.

[{inn}] "I went to the *hospital* with you," {inn} says. "When you broke your arm. I was seven. I ran next to the fucking *ambulance*."

The line's dead. Two minutes later there's a text, and it isn't from {inn}. It's from {lk}.

*it wasnt them. it was me. dont do this to them*`, { fl: { wrong: 1 }, do: () => { trust(inno().id, -14); }, fact: 'You accused {inn}, and it was {lk} who had sold you out', why: 'You asked the wrong one' }],
    ['Go on the show. Tonight. In what you\'re wearing', { aura: 8, fans: 7, mgr: -4 }, 0, () => `Slippers. You walk into the studio in slippers. Somebody tries to put a microphone on you and gives up.

"That's me," you say into the camera. "Every word. I was scared, and it was three in the morning, and I called somebody I trusted. You ever done that? No? Then I feel sorry for you."

One of the suits says something about *resilience*.

"I'm still here," you say. "That's what happened next. You want to play that?"

It's been seen thirty million times by breakfast. {Lk} saw it too. {Lk} writes one word. *sorry*. That's how you know.`, { fl: { show: 1 }, news: ['In slippers', '{last} walked into a live studio last night in slippers, after a private recording of the player in tears had been broadcast. "I was scared," {last} said. "I called somebody I trusted. You ever done that?" The channel has since apologised.'], fact: 'You walked into a live studio in slippers and said yes, that is me crying', why: 'Thirty million people saw you in slippers' }]
  ]],
  ['Fourteen calls', { bg: 'bench', w: 'Tuesday, neither here nor there', g: 1, who: () => leakC().id }, () => `You meet halfway, at a petrol station, because neither of you wanted to do it at home. Two paper cups on a concrete table. Trucks.

{Lk}'s lost weight. {Lk}'s wearing the jacket you gave {lko}, and you can see {lks} only noticed that just now.

[{lk}] "The first time I didn't even get paid," {lk} says. "I was angry. She called, and she was nice, and I was so fucking *angry*."

"At what?"

{Lk} takes {lkp} phone out and pushes it across the table. It's the call list. It's your name, fourteen times, in one week. Red arrows. None of them longer than zero seconds.

[{lk}] "My grandma died," says {lk}. "On the ninth. I called you fourteen times."

You remember that week. You'd scored. Everybody was calling.

[{lk}] "The second time I got paid," {lk} says. "I'm not going to lie to you about that one."`, [
    ['"I didn\'t see it. I\'m so sorry. I didn\'t see it"', { mor: -2 }, 9, () => `[{lk}] "I know you didn't," {lk} says. "That's what I'm *telling* you."

A truck leaves. Another one comes.

You ask what she was called. You've eaten at her table maybe two hundred times and you only ever called her Grandma.

[{lk}] "Altagracia," says {lk}, and then neither of you can talk for a bit.`.replace('Altagracia', nmGran()), { fl: { sorry: 1 }, fact: '{lk} called you fourteen times the week {lkp} grandmother died, and you never noticed', why: 'Fourteen red arrows' }],
    ['"That\'s not a reason. That\'s an excuse"', { aura: 3, mor: -3 }, -8, () => `[{lk}] "Yeah," {lk} says after a while. "It's both."

{Lk} turns the cup round and round.

[{lk}] "You know what's funny?" {lks} says. "She asked me what you're like. That reporter. And I talked for an *hour*, and it was all good stuff. And she said: that's lovely, but can you give me something I can use?"`, { fl: { hard: 1 }, fact: 'You told {lk} that a dead grandmother was no excuse for selling you out', why: 'It was both' }],
    ['"How much did she pay you?"', { aura: 1 }, 0, () => `[{lk}] "Twelve hundred."

"For the *audio*?"

[{lk}] "For everything."

You can't help it. You start to laugh. It's not a nice laugh.

"I make that before *lunch*," you say. And you watch it land, and you'd give a lot more than twelve hundred to have it back.`, { fl: { price: 1 }, do: () => trust(leakC().id, -5), fact: '{lk} sold your worst night for twelve hundred, and you laughed at the price', why: 'You said the worst possible thing' }]
  ]],
  ['One more story', { bg: 'street', w: 'A week later', g: 2, who: () => leakC().id }, () => `{Lk} forwards you a message. No comment.

*Hi love,* writes {tab1}. *Big one. Is it true he's signed somewhere else? I can do five thousand for a yes. Need it by ten.*

Under that {lk}'s written: *what do you want me to say*

Five thousand. You think about your friend's kitchen, and that window that doesn't close. You think about {tab1} and her nice eyes and that cigarette.

It's twenty to ten.`, [
    ['"Tell her yes. Tell her it\'s a done deal. Tell her it\'s Greenland"', { aura: 6 }, 3, () => `She doesn't run Greenland. She's not stupid. But the next one's better, and the one after that is a work of art. A secret twin. A religious phase. A fight with a famous chef who doesn't exist.

{Lk} is unbelievable at it. {Lk} should be writing films.

The money goes to a cat shelter, in {tab1}'s name.

In spring she goes live with the twin. There's a birth certificate. {Lk} made it in the library.

She doesn't work there any more.`, { end: 'double', fact: 'You and {lk} fed {tab} eleven false stories. The twin cost her the job', why: 'There was a birth certificate' }],
    ['"Say no. And come home, okay? Just come here"', { mor: 5 }, 14, () => `{Lk} gets there on a Friday with one bag, and stands in the hall like somebody who's come to read the meter.

There isn't a speech. There's dishes. {Lk} washes every dish in that place for about a month, and you let {lko}, because you both understand what that is.

It's {inn} who says it in the end. Months later, at dinner, somebody burns the rice.

[{inn}] "Careful," says {inn}. "That's going to be in the paper."

Nobody breathes. And then {lk} laughs first.`, { end: 'blood', do: () => { LV().with = [...new Set([...(LV().with || []), leakC().id])].slice(-4); }, fact: 'You took {lk} back after the leak. It took a month of dishes and one joke', why: 'It took a month of dishes' }],
    ['"I don\'t care what you say. We\'re done"', { mor: -5, aura: 2 }, -30, () => `*ok,* {lk} writes.

And then, a while later: *for what its worth i said no.*

You believe it. That's the shitty part. You read it on the bus, in the dark, with your forehead against the glass, and you believe every word, and you still don't write back.

You take the picture out of the group. It asks if you're sure. It always asks if you're sure.`, { end: 'chairs', do: () => { const c = leakC(); c.role = c.role.replace(/^(best )?friend/i, m => 'Used to be your ' + m.toLowerCase()); LV().with = (LV().with || []).filter(x => x !== c.id); crewSync(); }, fact: 'You ended it with {lk}. {Lk} had turned down the last story anyway', why: 'You did not write back' }]
  ]]
]);

// ---------- 3: the strip ----------
const rmN = () => ch('n_room')?.n.split(' ')[0] || np1('room');
ARC('needle', { n: 'The Strip', bg: 'physio', tag: 'The boy who had the other bed plays for nobody now, and he does not sleep.', ok: () => !!ch('n_room'), c: () => !!ch('n_room') && S.sm.length > 4,
  gist: () => tf('{room}, the room-mate who was cut in preseason, plays in a lower league with a ruined ankle and is addicted to painkillers. He is ashamed and he lies about it.'),
  ends: {
    ninety: ['Ninety days', 'He counts them out loud. He coaches nine-year-olds on Wednesdays and shouts at none of them.', { mor: 10, team: 2 }, { men: 2 }],
    floor: ['The bathroom floor', 'He lived. He never played again. You both know whose name was on the strip.', { mor: -10 }, { men: 1 }],
    quiet: ['No signal', 'He is alive. His father told you. He does not pick up when it is you.', { mor: -5, aura: 1 }, { men: 1 }]
  } }, [
  ['Third tier', { bg: 'bedroom', w: '2.40 a.m., your bedroom', g: 0, who: 'n_room' }, () => `*you up,* writes {room}.

You are now.

He plays for a club by the sea, three divisions down. The dressing room's a shipping container. They won on Saturday, in front of four hundred people and a dog. He tells you all of it, very fast, with no commas. He's funny. He's always been funny.

[{room}] "Listen. Stupid question," he says when you finally call. "You got anything left from that knock in autumn? The good ones. The ones the doc gives you."

You've got a strip of them in the bathroom. You took two. They made the ceiling very soft.

[{room}] "It's just till Friday," says {room}. "It's just the ankle."`, [
    ['"How many are you taking?"', { mgr: 1 }, 2, `[{room}] "Wow," he says. "Okay. Doctor."

"How many?"

You can hear the sea. He's outside. It's twenty to three in the morning and he's standing outside in the wind.

[{room}] "Not that many," says {room}. "Six." A wave comes in. "It used to be six."`, { fl: { asked: 1 }, fact: '{room} asked you for your painkillers in the middle of the night. It used to be six a day', why: 'It used to be six' }],
    ['"I\'ll post them tomorrow"', { mor: 1 }, 5, `[{room}] "You're a legend," he says. He says it four times. You can hear his whole body relax.

In the morning you put the strip in an envelope, inside a birthday card, because it feels funny. It's got a dog in a hat on it.

Your name's printed on the back of the strip. You notice that at the postbox. You put it in anyway.`, { fl: { sent: 1 }, fact: 'You posted {room} your own painkillers, in a birthday card with a dog on it', why: 'Your name was printed on the strip' }],
    ['"No, man. I can\'t do that"', { mor: -1 }, -3, `[{room}] "Yeah. No. Course," he says. "Forget it. Forget I asked."

He talks for another ten minutes, about nothing, very cheerful. He asks about your mom.

It's only when you've hung up that you think: he never once asked how you are. He always asks how you are.`, { fl: { no: 1 }, fact: 'You said no when {room} asked for your painkillers. He was very cheerful about it', why: 'He was much too cheerful' }],
    ['"Get on a train. Come and stay with me"', { mor: 3 }, 6, `There's a long gap with only sea in it.

[{room}] "I've got training," says {room}.

"You've got training in a *container*."

He laughs. Then he doesn't.

[{room}] "Ask me again on Friday," he says.`, { fl: { home: 1 }, fact: 'You told {room} to come and stay. He said to ask again on Friday', why: 'Ask me again on Friday' }]
  ]],
  ['The watch', { bg: 'studiof', w: 'A Saturday, your place', g: 2, who: 'n_room' }, () => `He comes for the weekend. He's got one bag, and he keeps his jacket on.

He's thin. He's thin the way people are thin in photos you find later. But he makes your friends laugh till they cry, he does the whole thing with the tissues, the voice, everything, and at midnight you think: he's fine. Look at him. He's *fine*.

On Sunday he's gone before breakfast. There's a note on the fridge with a drawing on it.

So's your watch. Gone. It wasn't expensive. It was your grandfather's.

And there's four hundred missing from the jar in the kitchen. Not all of it. He left two hundred. He *counted*.`, [
    ['Call him. "Keep the money. Bring me back the watch"', { mor: -2 }, 3, `He doesn't say *what watch*. You were so scared he was going to say *what watch*.

[{room}] "It's in a shop," he says. "It's in a window. I walk past it every day. I'll get it back, I swear on my…" He stops. He can't find anything left to swear on.

You find the shop yourself. It costs you nine hundred. The man says there's been a young guy every day at four, just looking.`, { do: () => { fx({ cash: -900 }); }, fl: { watch: 1 }, fact: '{room} stole your grandfather\'s watch, sold it, and went to look at it every day at four', why: 'Every day at four, just looking' }],
    ['Call his father', { mgr: 1 }, -6, `[{room}'s father] "I was going to call *you*!" he says. He's so happy. "He says you're helping him. He says he's got a trial in the spring."

There's no trial in the spring.

You could leave it there. You look at the empty hook where the watch used to be.

You tell him. It takes about a minute. It's very quiet on the other end, and then he says, in a completely different voice, "Thank you for telling me", and then there's a noise like somebody sitting down on the floor.`, { fl: { dad: 1 }, fact: 'You told {room}\'s father about the pills', why: 'He thought there was a trial in the spring' }],
    ['Say nothing. Change the lock', { mor: -4, aura: 1 }, -4, `The locksmith's very quick. He's got a joke about it. You laugh.

In the evening {room} writes: *sorry i left early. best weekend in ages.*

You look at that for a long time.

*Same,* you write.`, { fl: { lock: 1 }, fact: '{room} stole from you, and you both pretended he had not', why: 'You both pretended' }]
  ]],
  ['Blue', { bg: 'cleared', w: 'Wednesday, 1.15 a.m.', g: 2, who: 'n_room' }, () => `He's on your doorstep. No bag this time. It's raining and he hasn't noticed.

[{room}] "Can I use your bathroom?" says {room}, very politely, like you're strangers.

You let him in. You put the kettle on. You hear the tap, and then for a while you don't hear anything.

You say his name through the door.

You say it again.

It's not locked. He's on the floor between the bath and the wall, folded up small, and his lips are the wrong colour. He's breathing. It's very slow. You count, and you get to nine before the next one comes.`, [
    ['Call an ambulance. Now', { mor: -2 }, 10, `You've got the phone on speaker on the tiles. The woman's voice is so calm you could kiss her.

[Emergency line] "Put him on his side," she says. "That's it. Tip his head back. Now tell me every time he breathes. Out loud. Don't stop."

"Now," you say. "Now." It's four minutes. It's the longest match you've ever played. "Now. *Come on.* Now."

Then there's boots on the stairs and blue light all over your ceiling, and a man kneels down in the wet and says to you, "You did good. Let go of him. You can let go of him now."`, { bg: 'hospital', fl: { fast: 1 }, fact: 'You counted {room}\'s breaths out loud for four minutes until the ambulance came', why: 'You counted every breath' }],
    ['Call the club doctor. Keep it quiet', { mgr: -2, mor: -6 }, 4, `He picks up. He's awake straight away.

[Club doctor] "Why are you calling *me*?" he says. "Hang up. Hang up and call an ambulance, you idiot!"

You lost ninety seconds. You'll be able to say that number in your sleep: ninety.

They get there. They work on him on your bath mat. One of them asks you how long he's been like that, and you say "I don't know", and you do know.`, { bg: 'hospital', fl: { slow: 1 }, fact: 'You called the club doctor first when {room} was dying in your bathroom. It cost ninety seconds', why: 'Ninety seconds' }],
    ['Get him under the cold water. Shout at him', { mor: -7, fit: -3 }, 5, `It's what they do in films. It doesn't do anything. He's so *heavy*. The water's running over both of you and he's looking at something behind you that isn't there.

It's your phone that saves him. You sit on it, it calls the last number, and it's your mom.

[Mom] "CALL AN AMBULANCE!" she screams through your back pocket. "NOW! I'm calling one! Which floor? WHICH FLOOR ARE YOU?"`, { bg: 'hospital', fl: { slow: 1 }, fact: 'Your mother called the ambulance for {room}, from another city, through your back pocket', why: 'She shouted through your back pocket' }]
  ]],
  ['Visiting hours', { bg: 'hospital', w: 'Friday, visiting hours', g: 1, who: 'n_room' }, () => `He's grey, and he's alive, and he's furious.

[{room}] "You should've let me sleep," he says to the wall.

There's a doctor outside with a folder. There's a place, she says, by a lake. Ninety days, no phone. They've got one bed, from Monday. It costs what it costs. He's got to want it, and he's got to sign it himself.${fl('needle').sent ? `

Then she holds up a little plastic bag. There's an empty strip in it, with a name on the back.

[Doctor] "I've got to ask you about this," she says. It's your name.` : ''}

He won't look at you.

[{room}] "My dad's telling people it was food poisoning," says {room}.`, [
    ['"I\'m paying. You\'re signing. I\'ll drive you there myself"', { mor: 3 }, 8, () => `He says no till Sunday night.

On Monday at six in the morning he's standing in front of the hospital in the clothes he came in, with a plastic bag. You drive four hours. He puts his feet up on the dashboard and he criticises every single song.

At the gate he stops.

[{room}] "What if I'm not funny any more?" he says. "Without it."

You think about that.

"You're not *that* funny now," you say.

He laughs so hard he's got to hold on to the car. Then he goes in.`, { do: () => { fx({ cash: -25000 }); }, end: () => fl('needle').sent && fl('needle').slow ? 'floor' : 'ninety', bg: 'lake', fact: 'You paid for {room}\'s ninety days and drove him there yourself', say: [['n_room', 'day 1. a man here thinks hes a horse. hes winning']], why: 'You drove him to the gate' }],
    ['Sit there. Don\'t say anything clever', { mor: 1 }, 10, () => `You sit there for two hours. You eat his jelly. The light goes round the room.

[{room}] "You still throw up before games?" he says after a long time.

"Every one."

[{room}] "Good," says {room}. He's crying, but only on one side. "Good. Don't ever tell anybody you're not scared."

A while later he puts out his hand, palm up, on the blanket. It takes you a second. He wants the pen.`, { do: () => { fx({ cash: -25000 }); }, end: () => fl('needle').sent && fl('needle').slow ? 'floor' : 'ninety', fact: '{room} signed for ninety days after you sat with him for two hours and ate his jelly', why: 'You did not say anything clever' }],
    ['"I can\'t do this any more, man"', { mor: -4 }, -20, () => `He nods at the wall.

[{room}] "No," he says. "I get it. I wouldn't either."

You make it to the lift. You make it to the car. You sit in it for forty minutes with the key in your hand.

When you go back up the bed's already empty and there's a nurse taking the sheets off.

[Nurse] "He signed himself out," she says. "Are you family?"`, { end: 'quiet', fact: 'You told {room} you could not do it any more. When you went back up, the bed was empty', why: 'The bed was already empty' }]
  ]]
]);

// ---------- 4: eleven seconds ----------
Object.assign(NPS, { pap: ['Your father', 'm', ['da1', 'da2', 'co3']] });
const hotC = () => cr1(crewN() - 1) || ch('mom'), hotP = k => prn(hotC(), k);
Object.assign(TK, { hot: () => hotC().n.split(' ')[0], hots: () => hotP('s'), hoto: () => hotP('o'), hotp: () => hotP('p') });
const CEND = `

The guy in the silver jacket's on the floor. He isn't moving, and then he is, and that's worse. There's a tooth on the tiles.

The music stops. It's so quiet you can hear a phone, and you look up, and there's a girl on the stairs with her arm out straight and a little red light.

She's got it pointed at *you*.`;
ARC('case', { n: 'Eleven Seconds', bg: 'police', tag: 'One night out, one man on the floor, and a video that starts too late.', ok: () => crewN() > 0, c: () => crewN() > 0 && S.sm.length > 10,
  gist: () => tf('After a night out a man was seriously hurt. {hot}, the player\'s friend, did it, but an eleven-second video makes it look like the player. {hot} already has a record.'),
  ends: {
    mine: ['Your name on it', 'You took it for him. He has never mentioned it, and he has never been late again.', { mor: -3, mgr: -6, fans: -4, team: 3 }, { men: 1 }],
    his: ['Eight months', 'Visits are on Sundays between two and four. You have learned to eat out of a vending machine.', { mor: -8, fans: 2 }, { men: 2 }],
    both: ['Orange vests', 'Two hundred hours in a park, side by side. The old ladies know you by name now.', { mor: 6, fans: 5, mgr: 2 }, { men: 2 }]
  } }, [
  ['Silver jacket', { bg: 'party', w: 'Saturday night, after the win', g: 0, pl: 1, who: () => hotC().id }, () => `${adult() ? `You won. There's a place with no sign on the door and {hot} knows the guy who knows the guy. The bass comes up through the soles of your shoes.` : `You won. It's somebody's cousin's birthday, a whole house, three floors, and the bass comes up through the soles of your shoes.`}

It's a good night. For two hours it's just a really good night.

Then there's a guy in a silver jacket. He's been saying your name for twenty minutes, over and over, like it's a joke he can't get to work. Now he's right behind you.

"Hey. Superstar. Your mom still clean toilets?"

It goes very slowly after that. You see {hot} put {hotp} drink down. You see {hot} put it down *carefully*.`, [
    ['Get in between them', { team: 1 }, 5, () => `You've got one hand on silver jacket's chest and one hand on {hot}, and you're saying something, you're saying *it's fine, it's fine, it's nothing*.

Something goes past your ear. It's a bottle. It's {hot}'s arm, over your shoulder.

It makes a noise like stepping on a cup.` + CEND, { fl: { btw: 1 }, fact: 'You stood between {hot} and a man in a silver jacket, and the bottle went over your shoulder', why: 'It went right past your ear' }],
    ['Hit him', { aura: 2, mgr: -3, mor: -3 }, 3, () => `It's not a decision. Your hand's just already there.

He goes back into a table, and he laughs, he's actually *laughing*, and he gets one knee under himself. And then {hot}'s past you with a bottle, and it's over in one second.

It makes a noise like stepping on a cup.` + CEND, { fl: { swing: 1 }, fact: 'You hit a man in a silver jacket for what he said about your mother. {hot} did the rest', why: 'You hit first' }],
    ['Take {hot} by the neck and go. Now', { mgr: 1 }, 2, () => `You make it to the door. You've got cold air on your face. You're saying *forget him, he's nobody, forget him*.

{Hot} says, "I left my jacket."

It takes you four seconds to understand that {hots} wasn't wearing a jacket. You run.` + CEND, { fl: { left: 1 }, fact: 'You had already got {hot} out of the door when {hots} went back in', why: '"I left my jacket"' }]
  ]],
  ['Fourteen million', { bg: 'papers', w: 'Sunday, 11 a.m.', g: 1, who: 'agent' }, () => `Eleven seconds. It starts with you standing over him. It ends with you looking straight into the camera, with somebody's blood on your sleeve.

There's nothing before it. There's no bottle. There's no {hot}.

Fourteen million people have seen it, and it's not lunchtime yet.

${ch('agent') ? '{agent} has got three phones going.' : 'You\'ve got two phones and both of them are ringing.'} A sponsor's "pausing". The club wants a statement by noon, and they've already written it for you. *I deeply regret my behaviour.* The guy's called something, he's got a name, they're saying it on the radio. His jaw's broken in three places.

He drives a school bus.

There's one message from {hot}. It just says *pls*.`, [
    ['Sign what the club wrote', { mgr: 2, fans: -5, mor: -4 }, 1, () => `*I deeply regret my behaviour.* It goes out at 11.58.

By five past twelve it means: it was me. You hadn't thought of that. You read it again, and it's so obvious. ${ch('agent') ? '{agent} hadn\'t thought of it either. {agent} sits down.' : 'You sit down on the floor, next to the phone.'}

Somebody's hung a school bus made of cardboard on the training ground gate.`, { fl: { sorry: 1 }, news: ['"I deeply regret my behaviour"', '{last} has apologised after a video appeared to show the player standing over an injured man in the early hours of Sunday. Police have asked witnesses to come forward.'], fact: 'You apologised for something {hot} did, because the club had already written it', why: 'An apology is a confession' }],
    ['Find the girl with the phone', { aura: 3, mor: -1 }, 2, () => `It takes ${cw2('your friends', 'you')} nine hours. She's nineteen, she's scared to death, and she's sitting on her grandmother's balcony with the blinds down.

"I sold the end," she says. "They only wanted the end. They gave me three hundred."

She's still got the rest. A minute and forty. You watch it once. You can see everything. You can see {hot}'s *face*.

She sends it to you. She deletes hers.

So now there's one copy in the world, and it's in your pocket, and it weighs about a thousand pounds.`, { fl: { clip: 1 }, fact: 'You have the only full video of that night. It shows {hot} with the bottle', why: 'One copy in the whole world' }],
    ['Post one line. "It wasn\'t me"', { aura: 1, fans: -2 }, -3, `*Sure,* says the internet.

*then who*, says the internet.

And there it is. Four hundred thousand people start looking at the other faces in the room. By evening they've got {hot}'s name. They've spelled it wrong. By midnight they've spelled it right.

*WHY WOULD YOU WRITE THAT,* {hot} texts you. *WHY.*`, { fl: { deny: 1 }, tw: ['"it wasnt me" ok so who is the one in the white shirt. zoom in. ZOOM IN'], fact: 'You wrote "It wasn\'t me", and within hours the internet had {hot}\'s name', why: 'Then who?' }]
  ]],
  ['Interview room 2', { bg: 'police', w: 'Tuesday, 9 a.m.', g: 1, who: () => hotC().id }, () => `There's a table that's screwed to the floor.

Your lawyer's called {law}. She's got a run in her tights and she's never lost anything that mattered. She told you in the corridor: say your name, say your birthday, and then shut your mouth.

[{cop}] "Nobody thinks you're a bad kid," says the detective. She's nice. She got you a water. "I've watched it forty times. You know what's bothering me? Your hands. There's nothing on your hands."

She turns the laptop round. Second nine. It's true. They're clean.

[{cop}] "So who are we protecting?" she says.

{Hot}'s got a record. A stupid thing, {hots} was sixteen. One more and {hots} goes in, that's not a maybe. {Hot} told you that at four in the morning, with a towel over {hotp} head.`, [
    ['"It was me"', { mor: -4, aura: 2 }, 10, `{law1} makes a noise like a tyre.

The detective doesn't write anything. She just looks at you.

[{cop}] "With what?" she says.

"What?"

[{cop}] "What did you hit him with?"

You open your mouth. You say: "A glass." It was a bottle. You can see her decide not to hear it.

[{cop}] "Whoever it is," says the detective, "I hope they'd do it for you."`, { fl: { took: 1 }, fact: 'You told the police it was you. You got the weapon wrong, and the detective heard it', why: 'It was a bottle' }],
    ['"It was {hot}"', { mor: -7 }, -22, `It's three words. They don't even taste of anything.

She writes it down. {law1} breathes out. It's the right thing to do, everybody in the room knows it is, there's a man drinking his food through a straw.

They pick {hoto} up at half past four. {Hots}'s eating cereal. ${'{Hots}'} doesn't ask who said it.

You find out later that {hots} told them, in the car: *it's okay. I'd have said it, too.* You don't know if that's true. You think it was meant to be kind.`, { fl: { told: 1 }, fact: 'You told the police it was {hot}. It was true', why: 'It was true. It did not help' }],
    ['"I want to see him first. The man"', { mor: -1, team: 1 }, 2, () => `{law1} says absolutely not. You go anyway. You take the stairs.

He's smaller without the jacket. His mouth's wired shut, so he writes, on a little whiteboard with a rabbit on it. It's his daughter's.

*I WAS BEING AN ASSHOLE,* he writes.

He wipes it off with his sleeve.

*DIDNT DESERVE A BOTTLE THO.*

"No," you say.

*MY KID HAS YOUR POSTER,* he writes. He looks at it for a while, and then he adds: *HAD.*`, { bg: 'hospital', fl: { vis: 1 }, fact: 'You went to see the man from that night. He wrote on his daughter\'s whiteboard. She had your poster', why: 'HAD' }]
  ]],
  ['Four in the morning', { bg: 'kitchen', w: 'The night before the hearing', g: 2, who: () => hotC().id }, () => `${fl('case').told ? `They let {hoto} out till the hearing. You didn't think {hots}'d come here. But there's somebody on your doorstep at four in the morning, and you'd know that way of standing anywhere.` : `{Hot}'s in your kitchen. Neither of you has slept since Saturday.`}

There's a bag by the door. It's packed. A toothbrush, a book, thick socks.

[{hot}] "My uncle says take socks," {hot} says. "He says everybody forgets socks."

You put water on. You don't know why, nobody wants tea.

[{hot}] "I keep hearing it," says {hot}. "The noise. I'm in the shower and I hear it. I'm not… I'm not that *guy*, {@bro}. Am I that guy?"`, [
    ['"No. But you did it. So we walk in there and say it, together"', { mor: 3 }, 6, `{Hot} looks at the bag for a long time.

[{hot}] "Together," {hots} says.

"I was there. I said nothing for ten days. That's mine."

It's getting light. {Hots} takes the socks out of the bag, looks at them, and puts them back in.

[{hot}] "Just in case," {hots} says.`, { fl: { tog: 1 }, fact: 'You and {hot} decided to walk into the hearing together', why: 'Ten days of saying nothing. That was yours' }],
    ['"I\'ve got a club and a lawyer. You\'ve got socks. It\'s mine"', { mor: -2, aura: 3 }, 9, `[{hot}] "No," {hot} says. "No. No, no, no."

But {hots}'s crying, and it's from relief, and you can both hear that it is.

You unpack the bag. You put the toothbrush in your bathroom, next to yours.

[{hot}] "I'll never," {hot} starts, and can't get to the end of it. "I'll never…"

"I know," you say. "Drink your fucking tea."`, { fl: { mine: 1 }, fact: 'You told {hot} you would take the blame. {Hots} cried from relief', why: 'You had a club. He had socks' }],
    ['"Go home. Get some sleep. I can\'t help you with this"', { mor: -4 }, -8, `{Hots} nods, and picks up the bag, and then puts it down again to tie {hotp} shoe. It takes a really long time.

[{hot}] "Remember when you broke that window?" {hot} says from down there. "The big one. And I said it was me."

You remember. You were ten. {Hot} couldn't sit down for two days.

[{hot}] "I'm not saying anything," says {hot}. "I'm just saying I remember."`, { fl: { cold: 1 }, fact: 'When you were ten you broke a window and {hot} took the blame. {Hot} still remembers', why: 'He still remembers the window' }]
  ]],
  ['All rise', { bg: 'lawyer', w: 'Courtroom 4', g: 1, who: () => hotC().id }, () => { const f = fl('case'); return `Thirty people, brown walls, one fly. The man with the wired jaw's in the second row with a woman and a little girl. The little girl's looking at you, and only at you.

[Judge] "Who wants to start?" says the judge. She's got a cold.

${f.clip ? `You've got a minute and forty in your pocket. {law1} knows. She's been looking at your pocket since the lift.` : f.vis ? `He's got the whiteboard on his knees. He sees you looking and he turns it round. It's blank. He's just holding it.` : `Your knees are jumping. You put your hands on them. They're clean, she said. Your hands are clean.`}`; }, [
    [() => fl('case').tog || fl('case').told ? 'Stand up next to {hot}' : 'Stand up. Tell all of it, from the beginning', { aura: 2 }, 8, `You tell it. The jacket, what he said, the bottle, the eleven seconds, the ten days. When you get to the ten days your voice goes.

{Hot} stands up, too. Nobody told {hoto} to.

[{hot}] "It was me," {hot} says. "He never touched him. I want to say sorry to the little girl."

The judge blows her nose. She looks at a paper for a very long time. The man in the second row's writing something. He holds it up.

*ENOUGH,* it says.

Two hundred hours. Both of you. The city parks department.

In the corridor the little girl comes up and looks at you like she's thinking about it.

"You can have your poster back," she says, "when you're *finished*."`, { end: 'both', fact: 'You and {hot} told the whole truth in court. Two hundred hours in the parks, together', news: ['Two hundred hours', '{last} was not the one who struck the blow. That was the surprise in courtroom 4, where a friend stood up and took responsibility. The judge gave both of them two hundred hours of community service. The victim had asked for it.'], why: 'ENOUGH, it said on the whiteboard' }],
    ['"It was me, Your Honour"', { mor: -2 }, 12, `You say it clearly. You practised.

{law1} closes her folder. The detective's at the back wall. She shakes her head once, and she leaves.

A fine. A suspended sentence. Three matches. The word *disgraceful*, twice.

{Hot}'s sitting right behind you. You can hear {hoto} breathing through {hotp} mouth. You don't turn round. If you turn round it was all for nothing.

Outside there's forty cameras, and you walk through the middle of them, and somebody spits.`, { end: 'mine', do: () => { S.p.sus = Math.max(S.p.sus || 0, 3); }, fact: 'You took the blame in court for what {hot} did', news: ['Guilty', '{last} was given a suspended sentence and a heavy fine yesterday for the assault that shocked the league. The player showed no emotion. The club has announced a three-match internal ban.'], why: 'You did not turn round' }],
    ['Say nothing. Let {law1} play the video', { mor: -5, fans: 3 }, -18, `A minute and forty. They play it on a screen on wheels, like at school.

You watch the judge's face, because you can't watch the other thing. You can tell exactly which second it is from her face.

The woman in the second row's put her hand over the little girl's eyes.

[{hot}] "Okay," {hot} says quietly, behind you. "Okay."

Eight months. {Hots} asks if {hots} can get {hotp} bag. It's already packed.

You didn't have the video? They had it. They always had it. {Cop1} just wanted to see what you'd do.`, { end: 'his', do: () => { hotC().role = hotC().role.replace(/^/, 'Inside until summer. '); }, fact: '{hot} got eight months. The police had had the full video the whole time', why: 'They always had it' }]
  ]]
]);

// ---------- 5: your father ----------
const papX = () => { const x = npc('pap'); if (!x.n.endsWith(last())) x.n = x.n.split(' ')[0] + ' ' + last(); return x; }, papIn = tr => { papX(); return joinN('pap', 'Your father. Left when you were six. Says there was a reason.', tr); };
Object.assign(TK, { pap: () => papX().n.split(' ')[0] });
const noDad = () => !S.chat.some(c => /\b(dad|father|papa|papi|pops|stepdad)\b/i.test(c.role || '') && c.id !== 'n_pap') && prof().agr !== 'dad' && !(/\b(dad|father|papi|pops)\b/i.test(S.bio || '') && !/\b(?:dad|father|papi|pops)\b[^.]{0,60}\b(?:left|walked out|gone|disappeared|never)\b|\bnever (?:knew|met)\b[^.]{0,20}\b(?:dad|father)\b/i.test(S.bio || ''));
ARC('blood', { n: 'Row Twenty', bg: 'stands', tag: 'There is a man at the gate. He has got your ears.', ok: noDad, c: () => noDad() && S.sm.length > 14,
  gist: () => tf('The player\'s father, {pap}, who left when the player was six, has turned up at the training ground. The mother does not want him near the player.'),
  ends: {
    seat: ['Row twenty', 'He comes to every home game. He brings his own sandwiches. You have never once talked about it.', { mor: 7 }, { men: 2 }],
    door: ['The other side of the road', 'He was standing there in the rain when you drove past. You turned the wipers up.', { mor: -3, aura: 4 }, { men: 2 }],
    sold: ['Twenty thousand', 'He cried on television. He had practised it, you could tell. You would have paid him more.', { mor: -8, aura: 2 }, { men: 1 }]
  } }, [
  ['Your ears', { bg: 'carpark', w: 'Wednesday, the gate, after training', g: 0 }, () => `There's always people at the gate. Shirts, pens, babies. You do ten minutes and then you go.

He's at the end, on his own. No shirt, no pen. Fifty, maybe. A jacket that used to be good. He's got a plastic folder under his arm to keep it dry.

He's got your ears.

It's so stupid. That's what you see. You've looked at those ears in the mirror your whole life and thought, where the hell did I get those?

[{pap}] "You got tall," he says.

You were six.`, [
    ['"Get in the car"', { mor: -1 }, 0, `You drive. You don't know where you're driving. He holds the folder on his knees with both hands.

[{pap}] "Nice car," he says after a while.

You pull over so hard he hits his shoulder on the door.

"*Nice car*?" you say.

He looks out of the window. His neck's going red. Yours does that, too.

[{pap}] "I practised something else," says {pap}. "I had a whole thing."`, { fl: { car: 1 }, do: () => papIn(34), fact: 'Your father, {pap}, turned up at the training ground after eleven years. He said "nice car"'.replace('eleven years', 'all those years'), why: 'He had a whole thing prepared' }],
    ['Sign something for him like for everybody else', { aura: 4, mor: -3 }, 0, `You take the pen off the kid next to him. You write your name on the plastic folder. Your surname. *His* surname.

"Who's it for?" you say.

His mouth opens and nothing comes out of it.

You're in the car, you're on the motorway, you're nearly home, when your hands start.`, { fl: { sign: 1 }, do: () => papIn(22), fact: 'Your father turned up at the gate, and you signed his folder like he was a fan', why: '"Who is it for?"' }],
    ['Walk straight past him', { mor: -3, aura: 1 }, 0, `You don't even slow down. You're so proud of that, for about a hundred metres.

In the mirror he's still standing there. He's not waving, he's not shouting. He bends down and puts the folder on the wall, carefully, and puts a stone on it so it doesn't blow away.

You turn the car round at the second roundabout. He's gone. The folder's there.

It's you. It's every article, cut out, from when you were twelve. The scissors went wrong sometimes.`, { fl: { fold: 1 }, do: () => papIn(30), fact: 'Your father left a folder at the gate with every article ever written about you', why: 'A stone on it, so it would not blow away' }]
  ]],
  ['Two coffees', { bg: 'dinner', w: 'Sunday, a café by the motorway', g: 2, who: 'n_pap' }, () => `You picked it because nobody you know would ever come here.

He's put on a tie. He orders for both of you, and then he sees your face and says, "Sorry. Sorry. What do you drink?"

[{pap}] "I'm not here for money," says {pap}. "I know that's what you think. I'd think it."

He turns the sugar round and round.

[{pap}] "I owed somebody," he says. "At home. You know who. I'm not going to say it in here. It was a car, and then it was the *interest* on the car. And he said to me, very friendly: you've got a boy who can play. I like that boy."

He looks up. His eyes are wet, and you hate that, because you don't know if you should believe it.

[{pap}] "So I left," he says. "He said if I was gone he'd forget about it."`, [
    ['"He never forgot about anything. He kept a page on me"', { mor: 1 }, 6, `He puts the cup down. It misses the saucer.

[{pap}] "What do you mean, a page?" says {pap}.

You tell him. The boots. The bus. The dentist. He listens with his mouth a little bit open, and with every line he gets older, you can actually see it, like a film.

[{pap}] "So it was for nothing," he says at the end. Not to you.

You've been waiting for years to watch him feel like that. It's not as good as you thought.`, { fl: { page: 1 }, fact: 'Your father says he left so that {lend} would leave you alone. {lend} never did', why: 'It was for nothing' }],
    ['"You could have written. One time"', { mor: -2 }, 3, `[{pap}] "I did."

"No, you didn't."

[{pap}] "Every birthday," he says. "Ask your mother."

The waitress wants to know if everything's all right over here.

It's really not.`, { fl: { mom: 1 }, fact: 'Your father says he wrote to you every birthday. You never saw one letter', why: 'Ask your mother' }],
    ['Pay for both coffees and leave', { aura: 3, mor: -2 }, -6, `He's still talking when you stand up. You put a fifty on the table. It's way too much. It's meant to be.

At the door you look back, you don't know why. He's folding it up very small, and he's giving it to the waitress.

[{pap}] "It's from my son," you hear him say.`, { fl: { cold: 1 }, fact: 'You left your father with a fifty on the table. He gave it to the waitress', why: '"It is from my son"' }]
  ]],
  ['The shoebox under the bed', { bg: 'kitchen', w: 'Late, on the phone or at the table', g: 2, who: 'mom' }, () => `You weren't going to tell her. You've got a face that tells her.

[Mom] "Where is he?" she says.

Not *who*. Not *what are you talking about*.

[Mom] "He's got a nerve," your mother says. "He's got a *nerve*. Years, and I did it all. The fevers. The shoes. I did your *shaving*, I watched a video. And now you're on the television, he's got a tie on?"

She's not shouting. You wish she'd shout.

"He says he wrote," you say.

It's like you've switched something off. She sits down.

[Mom] "Eleven," she says after a very long time. "There were eleven letters. They're under the bed. I was going to give them to you."

[Mom] "I was always just about to."`, [
    ['"How could you *do* that?"', { mor: -5 }, -8, `[Mom] "How could I," she repeats.

She gets up and she starts to clean something that's already clean.

[Mom] "You stopped asking when you were nine," she says with her back to you. "You'd finally stopped. You were *laughing* again. And then this letter comes. And I thought, not today. Let him have today."

She wrings out the cloth.

[Mom] "I thought that eleven times," she says.`, { fl: { hurt: 1 }, fact: 'Your mother hid eleven letters from your father under her bed', why: 'She thought "not today" eleven times' }],
    ['Go round to her side and hold her', { mor: 3 }, 12, `She's so small. When did she get so small?

She fights it for about four seconds. She's got her fists against your chest. Then she lets go, and you just stand there in the light of the fridge, you've got no idea how long.

[Mom] "He's got your ears," she says into your shirt. "I used to look at you sleep, and I was so *angry* at those ears."

You laugh. You both do. It's terrible.`, { fl: { held: 1 }, fact: 'Your mother told you about the eleven letters, and you held her in the light of the fridge', why: 'She was so angry at those ears' }],
    ['Read them. All of them. Tonight', { mor: -1 }, 2, `They're short. He's got awful handwriting. He gets your age wrong in one of them.

The first ones are full of promises. The middle ones are about the weather. In the ninth one there's a twenty in it, folded long, and he's written: *for ice cream.*

The last one's one line.

*I saw you on television. You run like your mother.*

You put them back in the order they were in. It's getting light. She's sitting on the stairs. She's been there the whole time.`, { fl: { read: 1 }, fact: 'You read all eleven of your father\'s letters in one night. The last one says you run like your mother', why: 'You run like your mother' }]
  ]],
  ['Make-up', { bg: 'tv', w: 'Thursday, 9 p.m.', g: 2, who: 'n_pap' }, () => `{pap} calls you at five. It's the first time he's ever called you first.

[{pap}] "They've offered me twenty thousand," he says. "That woman. {tab}. For an hour. Just to talk. They'd do make-up and everything."

There's a noise behind him. It's a launderette. He's calling you from a launderette.

[{pap}] "I told her I'd think about it," he says. "I wanted to ask you first."

You wait.

[{pap}] "It's a lot of money," says your father. "For somebody like me."`, [
    ['"I\'ll give you thirty not to"', { mor: -3 }, -6, `You can hear him breathing.

[{pap}] "I didn't call for that," he says.

"I know."

[{pap}] "I *didn't*."

"I know. What's your account number?"

It takes him a long time. And then he reads it to you. He reads it slowly, one number at a time, and by the end you're both crying, and he's still reading out numbers.`, { do: () => { fx({ cash: -30000 }); }, fl: { bought: 1 }, fact: 'You paid your father thirty thousand not to go on television. He read you the number, digit by digit', why: 'One number at a time' }],
    ['"Do what you want. It\'s your life"', { aura: 1, mor: -2 }, 0, () => fl('blood').cold || fl('blood').sign ? `He does it.

You watch it with the sound off. They've put him in a blue shirt. He's good at it, that's the thing. He finds the camera every time. When he wipes his eyes he does it with one knuckle, and you think: I do that. I do *exactly* that.

They show a photo of you at six on his shoulders. You've never seen it before. He never told you he had it.` : `At nine you put the television on. There's a chair. There's {tab1} with her legs crossed. The other chair's empty.

[{tab}] "Our guest has decided not to come," says {tab1}, smiling so hard you can hear it.

The doorbell goes at half past. He's standing there with a bag of laundry.

[{pap}] "They wanted me to say she kept you from me," he says. "Your mother. They'd *written* it down for me."`, { do: () => { if (fl('blood').cold || fl('blood').sign) fl0('blood').tv = 1; else fl0('blood').stay = 1; }, why: 'You let him choose' }],
    ['"If you go in there, I never want to see you again"', { aura: 2 }, 3, `[{pap}] "Okay," he says straight away. "Okay. Good. Then I won't."

He sounds so relieved. It hadn't crossed your mind that somebody might just want you to *say* something. To put your foot down. Like a, well.

[{pap}] "What are you doing Saturday?" your father says.

"I've got a match."

[{pap}] "I *know* you've got a match," he says.`, { fl: { stay: 1 }, fact: 'You forbade your father to go on television. He sounded relieved', why: 'He just wanted somebody to say it' }]
  ]],
  ['Seat fourteen', { bg: 'stands', w: 'Saturday, the warm-up', g: 1, who: 'n_pap' }, () => `You find the seat without looking for it. Row twenty, near the stairs. He's got a paper bag on his knees.

He's bought the ticket himself. You can tell, because it's a terrible seat.

Four rows behind him, a bit to the left, there's your mom. She's seen him. She's looking at the back of his head like she's trying to set it on fire.

He hasn't seen her. He's only looking at you. He half puts his hand up, and then he thinks better of it, and turns it into scratching his ear.

Your ear.`, [
    ['Scratch yours', { mor: 6 }, 10, `He sees it. You see him see it.

He looks down into the paper bag for a really long time. Then he takes out a sandwich, and he turns round to offer half to the person next to him, and he looks straight up into your mother's face.

You can't hear what they say. You've got a match to play. But when you look up at half-time there's two of them in row twenty, with one empty seat in between, and the paper bag's standing on it.`, { end: () => fl('blood').tv ? 'sold' : 'seat', fact: 'Your parents sat in row twenty with one empty seat and a paper bag between them', why: 'You scratched your ear' }],
    ['Look away. Play', { aura: 3, mor: -2 }, -8, `You play like somebody's chasing you. You run eleven kilometres. You don't look up once.

At the end the seat's empty. There's a paper bag on it. The cleaner's holding it out to you like, *yours?*

It's a sandwich. He cut the crusts off. You used to not eat the crusts. When you were six.

You're allowed not to forgive somebody. {Law1} told you that once, about something else. She's right. You eat the sandwich in the car.`, { end: () => fl('blood').tv ? 'sold' : 'door', fact: 'Your father left you a sandwich with the crusts cut off', why: 'When you were six you did not eat the crusts' }],
    ['Send somebody up with a better seat', { mor: 4, aura: 2 }, 6, `It takes a steward ten minutes to find him. You watch from the centre circle. You watch the steward point, down, down there, the good ones, the leather ones.

Your father shakes his head. He points at the seat he's in. He says something and the steward laughs.

You ask the steward about it later.

[Steward] "He said he can see your feet from there," the steward says. "He said everybody down there only sees the ball."`, { end: () => fl('blood').tv ? 'sold' : 'seat', fact: 'Your father would not take a better seat. From row twenty he can see your feet', why: 'He can see your feet from there' }]
  ]]
]);

// ---------- 6: the corner of the ground ----------
ARC('stand', { n: 'Block F', bg: 'stands', tag: 'You know that noise. Everybody on the pitch knows that noise.', ok: () => skMe() >= 3, c: () => skMe() >= 3 && S.sm.length > 12,
  gist: () => 'The player was racially abused by a section of the crowd at an away match (the club is not named). It is treated seriously. The abuser who was identified is nineteen.',
  ends: {
    walk: ['Forty minutes', 'They finished the match on a Tuesday morning, with nobody in the stands. You could hear the birds.', { aura: 9, team: 6, fans: 4 }, { men: 2 }],
    meet: ['Six in the morning', 'He did not turn into an angel. But he looked at you when he said it, and he said it.', { mor: 5, fans: 3 }, { men: 2 }],
    play: ['Two-nil', 'You scored both. You never told anybody what you heard before the second one.', { aura: 6, mor: -5 }, { men: 1, sho: 1 }]
  } }, [
  ['The corner', { bg: 'faceoff', w: 'An away match, the 34th minute', g: 0, pl: 1 }, `You go over to take the corner. You put the ball down.

It starts low. There's maybe forty of them, right behind the flag, close enough that you can see what they had for lunch. It's a noise. It's the noise. They do it with their mouths, and they do it with their arms.

You know what it is. You've known what it is since you were seven years old.

A banana lands next to the ball. It isn't even peeled. Somebody went to a shop, and stood in a queue, and *paid* for that.

The assistant referee's three metres away. He's looking very hard at his flag.`, [
    ['Pick up the ball and walk to the referee', { aura: 4, team: 2 }, 0, `He's a small man with a big watch.

[Referee] "I didn't hear anything," he says.

"Come and stand there with me."

[Referee] "I can only act on what I *hear*."

You hold the ball under your arm. It's funny, it's only a ball, but there's no match without it. It gets quieter and quieter. The whole ground's looking at you, and somebody starts to whistle, and then a lot of people do.

Your captain comes over. He doesn't say anything. He just stands next to you, and folds his arms. And then there's two of you. And then there's seven.`, { fl: { ref: 1 }, fact: 'You held the ball under your arm until the referee came to the corner with you', why: 'There is no match without the ball' }],
    ['Eat the banana. Then take the corner', { aura: 8, fans: 3 }, 0, `You peel it. You take your time. You look right at them, and you take a bite.

It goes dead quiet in that corner. They didn't have a plan for that.

Then you put the ball down again and you put it on somebody's head.

It's a poster within the hour. Everybody tells you how *cool* you were. How *classy*.

At night you brush your teeth for eleven minutes, and it doesn't go away.`, { fl: { ate: 1 }, tw: ['he ATE it. looked them dead in the eye and ate it. I have goosebumps on my goosebumps'], fact: 'You ate the banana they threw at you, looked at them, and took the corner', why: 'They did not have a plan for that' }],
    ['Don\'t let them see you heard it', { mor: -6 }, 0, `You take the corner. It's a good one.

You jog back. Your legs feel like somebody else's. {pal} looks at you, a question, and you shake your head: nothing. It's nothing.

You're thirty-four minutes into a match and you've got fifty-six to go, and every time the ball goes near that flag your stomach gets there first.

Nobody asks you about it afterwards. You can see that they all heard it. You can see them deciding to wait until you say something.`, { fl: { quiet: 1 }, fact: 'They made that noise at you from behind the corner flag, and you told nobody', why: 'Everybody heard it. Nobody said it' }]
  ]],
  ['Part of the game', { bg: 'tv', w: 'The next day', g: 1, who: 'mom' }, () => `The statement says *a small minority*. It says *condemn* twice. The fine's as much as you earn before breakfast.

On television there's a man with a nice tan who used to play. "I got called all sorts," he says. "You've got to have thick skin. It's part of the game. And with respect, he does *provoke* them."

You didn't do anything. You put a ball down.

Your mom calls. She's not crying. That's how you know how bad it is.

[Mom] "I told you what to do when they do that," she says. "When you were seven. You remember what I told you?"

You remember. She'd said: *you be twice as good, and you don't give them your face.*

[Mom] "I was wrong," your mother says. "I've been thinking about it all night. That was the wrong thing to tell a child."`, [
    ['Write something. Your own words, no press officer', { aura: 5, fans: 5 }, 5, `It takes you till four. You throw away everything with a big word in it.

*I was seven the first time,* you write. *I went home and asked my mom if it comes off in the bath.*

*I'm not telling you this so you feel sorry for me. I'm telling you because there's a seven-year-old who heard it on TV yesterday, and today he's got school.*

You put your phone in the fridge, you don't know why, and you go to bed.

In the morning there's a photo from a school. It's a whole class. They've all written your number on their hands.`, { fl: { wrote: 1 }, news: ['"I asked my mom if it comes off in the bath"', 'At four in the morning {last} published nine sentences without the help of a press officer. By noon they had been read out in parliament, in schools, and by at least one bus driver over the loudspeaker.'], fact: 'You wrote that when you were seven you asked your mother if it comes off in the bath', why: 'Nine sentences at four in the morning' }],
    ['Call the man with the tan. Live, on his show', { aura: 6, mgr: -2 }, 2, `They put you through. Of course they do.

"What did I do?" you say.

"Well, listen, son, with respect, I'm only…"

"No, I'm asking. You said I provoke them. I put a ball down. How should I put it down? I'd like to know, I've got another game on Wednesday."

There's four seconds of nothing on national television. You can hear his chair.

"I think," says the man with the tan, "that perhaps I expressed myself…"

"Take your time," you say. "I'm not going anywhere."`, { fl: { live: 1 }, tw: ['"how should I put it down?" I have never heard a man\'s soul leave through a CHAIR before'], fact: 'You called a pundit live on air and asked him how you should have put the ball down', why: '"How should I put it down?"' }],
    ['Turn everything off. Sleep at a friend\'s', { mor: 4, fit: 3 }, 4, () => `Nobody mentions it. That's the good thing about {bf}. {Bfs} opens the door, looks at you, and goes back to the game with the second controller held up behind {bfp} back.

You lose nine in a row. At some point there's rice.

[{bf}] "You want to talk about it?" {bf} says at two in the morning, not looking at you.

"No."

[{bf}] "You want me to go over there and kill forty people?"

"Yeah," you say. "Maybe Thursday."`, { fl: { rest: 1 }, fact: 'The night after that match you slept at {bf}\'s and lost nine games in a row', why: 'Nine games and some rice' }]
  ]],
  ['Nineteen', { bg: 'papers', w: 'Ten days later', g: 2 }, `They found one of them. Forty people, nine cameras, and they found *one*.

There's a photo. You wanted him to be a monster. You were ready for a monster. He's nineteen. He's got spots. He works in a bakery.

He's lost his job, and somebody's put a brick through his mother's kitchen window.

There's a letter. It's from her. It's four pages long and it's mostly about how he was as a baby.

The league wants a photo. You and him, shaking hands, in front of a logo. It'd be *so* powerful, says a woman with a tablet.`, [
    ['"No photo. But I\'ll meet him. Alone"', { aura: 3 }, 0, `[Woman with the tablet] "Alone," she says. "Without *anyone*?"

"Without a logo."

She writes that down like it's a dietary requirement.`, { fl: { meet: 1 }, fact: 'You agreed to meet the boy from the stands, with no cameras', why: 'Without a logo' }],
    ['"No"', { aura: 4 }, 0, `[Woman with the tablet] "It could really help him to…"

"I know who it'd help."

She waits for the rest of the sentence. There isn't a rest.

You keep the letter from the mother, though. You don't know what to do with it. It's in the drawer with the batteries.`, { fl: { no: 1 }, fact: 'You refused to shake hands with the boy from the stands for a photo', why: 'You know who it would help' }],
    ['Pay for his mother\'s window', { mor: 2, fans: 1 }, 0, `You do it through {law1}, with no name on it.

Three days later there's a parcel. It's bread. A whole loaf, still a bit warm in the middle, and a piece of paper with flour on it.

*He made this,* it says. *He said I shouldn't tell you.*

You stand in the kitchen with a loaf of bread from a boy who made that noise at you. You have absolutely no idea what to do with it.`, { do: () => { fx({ cash: -400 }); }, fl: { win: 1, meet: 1 }, fact: 'You paid for the window of the boy\'s mother. He baked you a loaf of bread', why: 'A loaf of bread you did not know what to do with' }]
  ]],
  ['The same corner', { bg: 'cleared', w: 'The cup. The same ground', g: 3, pl: 1, who: 'pal' }, () => `The draw did that. There's people who say balls don't have a sense of humour.

There's a banner now, with the league's logo on it. *RESPECT.* It's hanging right over block F.

${fl('stand').meet ? `You met him last week. The back door of a bakery, six in the morning, because that's when he finishes. He'd put a clean shirt on. He couldn't look at you, and then he did.

"Everybody was doing it," he said. And then: "No. That's not… *I* did it. I did it. I'm sorry."

You nodded. You didn't say *it's okay*. It isn't. He seemed to know that.

` : ''}Sixty-first minute. You go over to take the corner. You put the ball down.

It starts low.

You look back. The whole team's looking at you. The other team is, too. {pal} has already got one hand on his armband of tape, like he's going to pull it off.

[{pal}] "Say it," he calls. "Whatever you say. We're with you."`, [
    ['Walk', { aura: 5 }, 5, `You don't wave your arms. You don't take your shirt off. You just turn round and you walk, and you hear studs behind you. Ten pairs. And then you hear more, and you look, and it's *theirs*. All of them. Twenty-two men walking off a pitch.

And then something happens in the stands. It starts at the other end. People are booing. They're not booing you. They're turned round, thirty thousand of them, with their backs to the pitch, and they're booing block F.

You sit in the dressing room for forty minutes. Nobody turns the music on.

There's a knock. It's the small referee with the big watch.

[Referee] "I heard it," he says. "I want you to know I heard it."`, { end: 'walk', news: ['Twenty-two men', 'In the 61st minute {last} turned round and walked. Both teams followed. What came next will be shown for years: thirty thousand people with their backs to the pitch, whistling at forty.'], fact: 'You walked off, and both teams walked with you, and the whole ground turned its back on block F', why: 'You heard studs behind you' }],
    [() => fl('stand').meet ? 'Look for him. He\'s there' : 'Take the corner. Then score', { aura: 3 }, 2, () => fl('stand').meet ? `Third row. Clean shirt. He's nineteen and he's as white as flour.

He's standing up. He's turned round. He's got his back to you and his arms out wide, and he's shouting at them. You can't hear what. You can see his neck. There's a man twice his size with a finger in his face, and he doesn't sit down.

Somebody hits him. He doesn't sit down.

And then there's another one standing. And a woman. And an old guy with a flask.

It stops. It just stops, like a machine that somebody unplugged.

You take the corner. Your hands are shaking so much you have to put the ball down three times.` : `You put it on a head, and it goes in, and you run. Not to the bench. To block F.

You stop in front of them. You don't do anything. You put your hands behind your back, and you stand there, and you look at them one by one. You let them have a really good look at your face.

You get a yellow card for it. Of course you do.

Nine minutes later you score again. You don't even celebrate that one. You just point at the scoreboard, and then you hold up two fingers, and then you turn them round.`, { end: () => fl('stand').meet ? 'meet' : 'play', do: () => { if (!fl('stand').meet) S.feudN = 1; }, fact: () => fl('stand').meet ? 'The boy from the bakery stood up against his own block, and did not sit down when they hit him' : 'You scored twice in front of block F and let them have a good look at your face', why: 'You put the ball down again' }]
  ]]
]);
