// Road to GOAT: the big moments, played instead of announced. Debut, first goal, the scan, the drop, the day somebody rings with a number.
// handle(q) in story.js asks CARDQ first. Nothing here runs while you're skipping.
const CARDQ = {
  mile(q) { const id = { debut: 'mi_deb', g1: 'mi_g1', hat: 'mi_hat' }[q.k]; if (!id || !S.sm[0]) return 0; fact(q.x + ' (' + S.club + ', ' + seasonName() + ')'); if (q.k !== 'debut') chirp('Stat Attack', 'statattack', `${q.x} for ${S.p.n}.`); startScene(id); return { stop: 1 }; },
  injury(q) { S.ij = { n: Math.max(1, S.p.inj || q.n), tr: q.tr ? 1 : 0, at: prNow(), s: ri(0, 2) }; ijTalk(); startScene('in_1'); return { stop: 1 }; },
  back() { if (!S.ij || S.ij.n < 4) return 0; startScene('in_3'); return { stop: 1 }; },
  down() { fx({ mor: -15 }); startScene('dn_1'); return { stop: 1 }; }, up() { fx({ mor: 12, fans: 10 }); startScene('up_1'); return { stop: 1 }; },
  offers() { if (!ch('agent') || S.off.every(o => o.t === 'renew')) return 0; chirp('Transfer Radar', 'radar', `Interest in ${S.p.n} is real. ${pick(S.off).c} among those asking.`); startScene('of_1'); return { stop: 1 }; }
};
// What's actually wrong, in the doctor's words. Three of each size; only what happens to you.
const IJK = [[2, ['a dead leg', 'a bruised rib', 'an ankle that\'s been stood on']], [5, ['a small tear in the thigh', 'a calf strain', 'a sprained ankle']], [10, ['a proper tear in the hamstring', 'a damaged ankle ligament', 'a broken bone in the foot. A small one']], [99, ['a knee ligament', 'a tendon that needs an operation', 'a broken bone, and not a small one']]];
const ijW = () => { const J = S.ij || { n: 3, s: 0 }; return (IJK.find(x => J.n <= x[0]) || IJK[3])[1][J.s || 0]; }, ijN = () => nwl(S.p.inj || S.ij?.n || 1) + ' match' + ((S.p.inj || S.ij?.n || 1) === 1 ? '' : 'es');
Object.assign(TK, { ijw: ijW, ijn: ijN });
function ijTalk() { const n = S.ij.n, big = n > 5; if (n > 2) { paper(big ? `${last()} out for months` : `${last()} to miss about ${nwl(n)} matches`, tf(`The scan found ${ijW()}. {coach} was asked about it for eleven minutes. He used the word "blow" twice and looked at his watch once.`), { o: outOf(big ? 'qual' : 'tab') }); } if (ch('love') && n > 4) msg('love', 'I saw it happen live. are you ok?? call me when you can'); if (ch('agent')) msg('agent', big ? 'Don\'t read anything. Don\'t post anything. I\'ve got the insurance people on the other line. How are YOU' : 'Saw it. What did the doctor say, word for word?'); if (big && (S.spon || []).length) later('in_sp', 2); if (n > 2) later('in_2', n > 6 ? 3 : 1); }
// A price for coming back early: some of the time the body sends the bill.
const ijRisk = (p, add) => () => { S.dl = chance(p) ? 1 : 0; if (S.dl) S.p.inj = Math.max(1, Math.round((S.p.inj || 1) * .55)); else S.p.inj = (S.p.inj || 1) + add; };
SCF('in_1', { n: 'The scan', k: 'drama', who: '', bg: 'physio', w: () => S.ij?.tr ? 'The training ground, eleven in the morning' : 'The clinic, the same night', c: () => S.p.inj > 0 }, () => `${S.ij?.tr ? 'Nobody touched you. That\'s the worst kind. You were running, and then you were somebody holding on to a fence.' : 'You heard it before you felt it. You told everybody you were fine. You told them from a stretcher.'}

[{doc1}] "I'll say it slowly, because nobody listens the first time," says {doc1}. The screen's black and white. It looks like weather. "It's {ijw}. That's about {ijn}. If you do it *properly*."

The door opens a hand's width. It's {coach}. He doesn't ask how you are. He looks at {doc1}, and {doc1} holds up some fingers, and the door closes again.`, () => [
  [`"Properly, then. Tell me what to do."`, { mgr: 3 }, 0, `It's a sheet of paper with boxes on it. Six a.m. ice, eight a.m. pool, bed at ten. No stairs. No crying in the pool: it's bad for the filter. That's {doc1}'s joke. {Doc1}'s only got one.

You tick the first box with a pen that says GET WELL SOON.`, { do: () => { S.ij.h = 'ok'; aud('boss', 2, 'You did the rehab by the book'); }, why: 'Every box, every day', rx: /proper|by the book|what (?:do|should)|ok|rehab/i }],
  ...((S.p.inj || 1) > 2 ? [[`"How fast, if I don't care what it costs me?"`, { aura: 2 }, 0, `{Doc1} takes the glasses off. That's never good.

[{doc1}] "I'm going to write down that I said no," says {doc1}. "And then I'm going to show you the exercises, because you'll do them wrong on your own."`, { do: () => { S.ij.h = 'fast'; later('in_risk', 1); }, why: () => 'It\'s written down that they said no', rx: /fast|early|quick|don'?t care|sooner/i }]] : [[`"Put a needle in it. I'm playing."`, { aura: 4, team: 3 }, 0, `It takes four seconds. You don't look at it, you look at a poster about hand washing.

For ninety minutes you're nineteen metres tall. On Sunday morning you go down the stairs backwards, on your hands.`, { do: () => { S.p.inj = 0; bump('fit', -28); S.ij.h = 'jab'; if (chance(.45)) later('in_bill', 1); }, why: 'Down the stairs backwards', fact: 'You had an injection so that you could play', rx: /needle|jab|inject|play|fine/i }]]),
  [`"I want somebody else to look at it."`, () => ({ cash: S.cash > 2e4 ? -9e3 : -900 }), 0, `The second one's in a glass building with a fountain. He's got the same picture up. He turns his head to one side. He turns it to the other side.

${chance(.4) ? `"They've been careful," he says. "I'd say a bit less." You could kiss him. It says nine thousand euros on the way out, and you could kiss that, too.` : `"It's what they told you," he says. "But my chairs are nicer."`}

{Doc1} finds out by lunch. Doctors talk. {Doc1} doesn't mention it. {Doc1} *doesn't mention it* all week.`, { do: () => { S.ij.h = 'two'; if (chance(.4)) S.p.inj = Math.max(1, S.p.inj - ri(1, 2)); bump('mgr', -1); }, why: 'Doctors talk', rx: /second|somebody else|another doctor|opinion|specialist/i }]
]);
SCN('in_risk', { n: 'Day nine', k: 'drama', nx: 1, who: '', bg: 'train', w: 'A back pitch, no cones, no witnesses', c: () => S.p.inj > 0 && S.ij?.h === 'fast' }, `The sheet says *jog*. You've been jogging for four minutes, and you've never been so bored in your life.

There's a ball. Nobody's put it there. It's just *there*, eleven metres from an open goal, being round.

{Doc1}'s at the window on the first floor with a mug.`, [
  [`Hit it`, { mor: 4 }, 0, () => S.dl ? `Top corner. Nothing goes. Nothing *pulls*. You stand there and listen to your own leg, and it's got nothing to say.

Up at the window {doc1} hasn't moved. Then the hand goes to the blind, and very slowly pulls it down.` : `Top corner. It really was. You'll always have that.

You hear it go. It's like somebody tearing a letter in the next room. When you look up, the window's empty, and you can already hear the shoes on the stairs.`, { do: ijRisk(.55, 4), why: () => S.dl ? 'Your own leg had nothing to say' : 'Somebody tearing a letter in the next room', rx: /hit|shoot|kick|ball/i }],
  [`Jog past it`, { mgr: 2 }, 0, `It's the hardest thing you've done all year. You go past it nine times. You nod at it.

On the tenth lap there's somebody sitting on it. It's {doc1}, with two mugs. "I put it there," says {doc1}.`, { do: () => { S.p.inj = Math.max(1, S.p.inj - 1); trust('gaffer', 3, 'You ran past the ball'); }, why: 'It was a test, and you passed it', fact: '{doc1} left a ball in front of an open goal to see if you\'d shoot on a bad leg. You ran past it', rx: /jog|past|ignore|leave/i }]
]);
SCN('in_bill', { n: 'The bill', k: 'drama', nx: 1, who: '', bg: 'physio', w: 'Two days after, on the same table', c: () => S.ij?.h === 'jab' && !S.p.inj }, `[{doc1}] "It didn't hurt *then*," says {doc1}, "because I'd switched it off. That doesn't mean that nobody was home."

It was a small thing on Thursday. It isn't a small thing now.`, [
  [`"Worth it."`, { aura: 3, mor: -3 }, 0, `{Doc1} writes that down as well. {Doc1} asks you to sign it.`, { do: () => { S.p.inj = ri(3, 5); S.ij.n = S.p.inj; }, why: 'You signed it', rx: /worth|don'?t care|again/i }],
  [`"Don't let me do that again."`, { mgr: 2, mor: -4 }, 0, `[{doc1}] "You're going to *beg* me," says {doc1}. "It'll be a final." But there's a hand on your foot, just for a second, and it's very warm.`, { do: () => { S.p.inj = ri(2, 4); S.ij.n = S.p.inj; }, why: 'It\'ll be a final', rx: /don'?t let|sorry|stop|never/i }]
]);
SCN('in_2', { n: 'The wrong side of the glass', k: 'mates', nx: 1, who: '', bg: 'physio', w: 'The gym, day whatever', c: () => S.p.inj > 0 }, () => `The gym's got a window as long as a bus, and the pitch is on the other side of it. Somebody thought that'd be nice for the injured.

You can see them laughing. You can't hear at what. You've been doing the same thing with a rubber band for forty minutes.

Your phone's got ${chance(.5) ? 'an old friend' : cr1(0) ? '{f1}' : 'somebody from home'} on it. *bro ur not even playing. come out for ONE day.*`, [
  [`Turn the bike round so it faces the wall`, { fit: 4 }, 0, `You do two weeks of a wall. You know everything about it. There's a crack in it that looks like Portugal.

You come out of it with legs like a different person. The fitness coach measures them, and then measures them again on the other side.`, { do: () => { S.p.inj = Math.max(1, S.p.inj - 1); S.ij.w = 1; }, why: 'The crack that looks like Portugal', rx: /wall|bike|work|focus|train/i }],
  [`Go out for one day`, { mor: 9, fit: -3 }, 0, `It's a really good day. There's a boat in it at one point. You keep your foot up on a cushion the whole time, like a king.

The photo's from behind. You can see the cushion, and the boat, and four glasses. You can't see that two of them were water.`, { do: () => { kn('ijb', 'You were on a boat while you were injured', { st: 3, n: 6, r: 1, h: 30, src: 'pap' }); aud('ultra', -6, 'A boat, while you were injured'); aud('press', -3, 'A boat, while you were injured'); trust('gaffer', -4, 'The boat'); if (chance(.3)) S.p.inj++; }, why: 'Two of them were water', rx: /go out|boat|one day|yes|party/i }],
  [`Sit on the bench with them on Saturday, in a coat`, { team: 7 }, 0, `Nobody asked you to. You carry the water. You're terrible at it. You throw a bottle to the left back and hit a photographer.

{Pal} takes the armband off your chair, where nobody'd put one, and pretends to give it to you. It's a joke. It's mostly a joke.`, { do: () => { aud('ultra', 5, 'You carried the water when you were injured'); trust('gaffer', 4, 'You carried the water'); }, why: 'You hit a photographer with a bottle', fact: 'When you were injured you carried the water, badly', rx: /bench|water|coat|help|with them/i }]
]);
SCN('in_sp', { n: 'Clause nine', k: 'money', nx: 1, who: () => ch('agent') ? 'agent' : '', bg: 'lawyer', w: 'A call you nearly didn\'t take', c: () => S.p.inj > 2 && (S.spon || []).length > 0 }, () => `It's {spb}. They want to say first that they're *thinking* of you. There's a basket coming. It's got a pineapple in it.

Then there's a cough, and somebody new starts to talk, and he sounds like a man reading.

"Under clause nine, if the talent isn't visible for a period of…"`, [
  [`"Then let's make me visible. Film the rehab."`, { fame: 3 }, 0, `They *love* it. There's a crew in the pool on Monday. You're crying in episode two, a real one, you didn't know they were there.

It's the best thing they've ever made. Some boy in Leeds writes to you about his knee.`, { do: () => { aud('casual', 9, 'The rehab film'); aud('brand', 8, 'The rehab film'); trust('gaffer', -2, 'A film crew in the pool'); S.cash += Math.round((S.spon?.[0]?.w || 1) * 4e3); }, why: 'A boy in Leeds wrote about his knee', fact: 'They filmed your rehab. You cried in episode two, and you didn\'t know they were there', rx: /film|visible|video|document/i }],
  [`"Read me clause ten."`, { aura: 4 }, 0, `Paper. More paper.

"Clause ten," he says slowly, "says that you can leave, too."

"That's a nice clause," you say. The basket comes anyway. You keep the pineapple.`, { do: () => aud('brand', -3, '"Read me clause ten"'), why: 'You can leave, too', rx: /ten|read|leave|lawyer/i }]
]);
SCN('in_3', { n: 'First tackle back', k: 'mates', who: '', bg: 'train', w: 'Full training. Finally', c: () => 1 }, () => `Everybody's nice to you. That's how you know. They're going round you like a wet floor.

Your first touch goes to a man on the next pitch. Your second one's all right. Then the ball comes in between you and {pal2}, fifty-fifty, and {pal2} *slows down*.

You've been waiting for this for ${nwl(Math.max(4, S.ij?.n || 5))} matches. You've dreamed about it, and in the dream it always goes.`, [
  [`Go in with everything`, { mor: 6, team: 3 }, 0, `It makes a noise like a door. You're both on the floor. There's grass in your teeth. Nobody on the whole pitch moves.

You bend it. You bend it again. It's a leg. It's just a *leg*.

[{pal2}] "Good," says {pal2}, lying there. "Now I can stop being polite."`, { do: () => { delete S.ij; S.p.fit = Math.max(S.p.fit, 78); }, why: 'It\'s just a leg', rx: /everything|tackle|go in|hard/i }],
  [`Pull out of it`, { mor: -3, fit: 3 }, 0, `The ball just rolls off. Nobody says a word, and it's *loud*.

Afterwards {coach} walks with you as far as the gate. "It took me eight months," he says. That's all he says. You didn't even know that he'd had one.`, { do: () => { delete S.ij; trust('gaffer', 3, 'He told you how long it took him'); }, why: 'It took him eight months', rx: /pull|out|careful|slow/i }]
]);

// ---------- firsts ----------
const phn = () => S.sm[0]?.g ? 'Six hundred and twelve' : 'Four hundred and six';
SCF('mi_deb', { n: 'Off the bench, on the record', k: 'mates', who: '', bg: 'dressing', w: 'Your debut, an hour after', c: () => 1 }, () => `Everybody else is on the bus. You've still got one boot on.

It's a strange thing. You remember the smell. You remember a man in row three eating a sandwich, *looking right at you*, chewing. You couldn't say what the score was if they held a gun to you.

${phn()} messages. The battery's on four per cent. That's one call.`, () => [
  [`Mom`, { mor: 7 }, 0, () => `She doesn't say hello. She's just breathing. Behind her it sounds as if the whole building's in the kitchen.

[Mom] "You had your laces wrong," she says. And then she can't say anything, and somebody takes the phone out of her hand, and it's four people shouting, and then it goes black.`, { do: () => { if (ch('mom')) trust('mom', 4, 'You rang her first, with four per cent'); }, why: 'You rang her first, with four per cent', fact: 'After your debut you had battery for one call, and you rang your mother. She said your laces were wrong', rx: /mom|mum|mother|mama/i }],
  ...(cr1(0) ? [[`{F1}`, { mor: 6 }, 0, () => `[{f1}] "*SAY IT*," says {f1}. There's a car horn going. That's {f1} as well. "Say who you are! Say it, {@bro}, I'm in a car park, I've got the window down, there's a lady looking at me!"

You say it. You say your whole name, in an empty dressing room, with one boot on. {F1} screams it at the lady.`, { do: () => trust(cr1(0).id, 5, 'You rang me first'), why: '{f1} screamed your name at a lady in a car park', fact: 'After your debut you rang {f1} with four per cent. {f1} screamed your name at a lady in a car park', rx: /friend|bro|call him|call her/i }]] : []),
  [`Nobody. Sit there`, { mor: 4, aura: 3 }, 0, `It goes to three. It goes to two. You put it in the boot.

{Kit} comes in to turn off the lights. He sees you. He turns round and goes out again, and shuts the door, very quietly, and he lets you have ten more minutes.`, { why: '{kit} let you have ten more minutes', fact: 'After your debut you sat on your own in the dark until {kit} let you out', rx: /nobody|sit|alone|no one/i }]
]);
SCN('mi_g1', { n: 'The one they\'ll show at your funeral', k: 'mates', who: '', bg: 'crowd', w: 'Your first goal, that same night', c: () => 1 }, () => `You'd planned it since you were nine. The run, the slide, the hands. You'd practised it in a corridor.

And then it went in, and you forgot every bit of it. You ran the *wrong way*. You hugged a steward.

It's on every phone in the dressing room. They've found the angle where you can see your face, and they're playing it again. And again.`, [
  [`"Play it again."`, { team: 5, mor: 4 }, 0, `They play it again. By the ninth time somebody's doing the steward. By the tenth {pal}'s doing you.

It's their ringtone for a month: just that noise you made. You didn't know a person could make it.`, { why: 'The noise you made', fact: 'When you scored your first goal you ran the wrong way and hugged a steward', rx: /again|play|laugh|show/i }],
  [`Go and find the steward`, { fans: 5, mor: 4 }, 0, `He's called Benito, or he says he is. He's sixty-eight. He's been standing with his back to that pitch for thirty-one years. It's the job. You're not allowed to look.

"I didn't see it," he says. "I *felt* it." He's still got your sweat on his jacket. He says he isn't going to wash it.`, { why: 'He\'s not allowed to look', fact: 'You hugged a steward after your first goal. He\'d had his back to the pitch for thirty-one years', rx: /steward|find|man/i }],
  [`"That's one."`, { aura: 5 }, 0, `It's quiet for a second, as if they're checking whether you're joking.

[{coach}] "Good," says {coach} from the door. "Then you won't mind being in at eight."`, { do: () => trust('gaffer', 3, '"That\'s one"'), why: '"Then you won\'t mind being in at eight"', rx: /one|more|next|start/i }]
]);
SCF('mi_hat', { n: 'The ball under your shirt', k: 'mates', who: '', bg: 'dressing', w: 'Your first hat-trick', c: () => 1 }, `The referee wouldn't give it to you. He had it under his arm and he was *walking off with it*. You had to run after him.

It's gone round the room now. Everybody's signed it. The bus driver's signed it. Somebody's written WANKER on it, small, very neat, near the valve.

It's yours. It's a bit flat. You've got no idea where a thing like that goes.`, () => [
  [`Home, to Mom's`, { mor: 6 }, 0, `It goes on top of the television, on a plate, like a cake. She's found the word by the valve. She's turned it to the wall.

Your aunt asks what it's worth. "It's a *ball*," your mother says, and she moves it two centimetres away from her.`, { do: () => { S.hb = 'mom'; trust('mom', 5, 'The ball\'s on a plate'); }, why: 'It\'s on a plate, like a cake', fact: 'The ball from your first hat-trick is on a plate on your mother\'s television, with the word WANKER to the wall', rx: /home|mom|mum|mother/i }],
  [`To the kid by the fence, the one with your number on in pen`, { fans: 9, aura: 2 }, 0, `He doesn't say thank you. He doesn't say anything. He just folds himself round it, like a hedgehog.

His dad's looking at you. He mouths something. You're in the car before you work out what it was: *it says wanker on it.*`, { do: () => { S.hb = 'kid'; aud('casual', 9, 'You gave away the ball'); aud('ultra', 5, 'You gave away the ball'); }, why: 'He folded himself round it', fact: 'You gave the ball from your first hat-trick to a boy by the fence. It said WANKER by the valve', rx: /kid|boy|fence|give/i }],
  [`Keep it in the car. For the next one`, { aura: 5 }, 0, `It rolls about in the boot. Every time you turn left it hits the side, *dum*.

You could fix that. You don't. It's good to have somebody behind you, knocking.`, { do: () => { S.hb = 'car'; }, why: '*Dum*, every time you turn left', rx: /car|next|keep/i }]
]);

// ---------- down, and up ----------
SCN('dn_1', { n: 'The drop', k: 'drama', who: '', bg: 'tunnel', w: 'The last day, two hours after', c: () => 1 }, () => `They've turned the lights off, all but one. It's the green one, the one that says EXIT.

There's a woman still sitting up there in the west stand. She's got a flask. She's been coming for forty years and she isn't angry. You wish she was.

${ch('agent') ? '[{agent}] "Listen," says {agent} on the phone. "You\'re too good for next year. Everybody knows it. I can have you out by Friday. Just say it."' : 'There are two missed calls from numbers you don\'t know. You know what they want.'}

In the dressing room somebody's kicking a bin. He's been doing it for a while. There's no heart in it any more.`, [
  [`"I took them down. I'll take them back up."`, { fans: 14, aura: 5 }, 0, () => `You say it in the car park, to nine people and a dog. By morning it's painted on a bridge.

${ch('agent') ? '{Agent} doesn\'t speak to you for four days. ' : ''}In the contract there's a line about what happens to your money if you go down. You'd never read it. It says a quarter less.`, { do: () => { S.dnv = 'stay'; S.con.w = Math.round(S.con.w * .75 * 10) / 10; S.off = S.off.filter(o => o.t === 'renew' || S.must); aud('ultra', 22, 'You stayed when they went down'); if (ch('agent')) trust('agent', -8, 'You stayed'); }, why: 'It\'s painted on a bridge', fact: () => tf(`You stayed with ${S.club} after they were relegated`), news: ['"I\'LL TAKE THEM BACK UP"', () => tf('{last} stays, and tells nine people and a dog.')], rx: /stay|back up|take them/i }],
  [`"Friday's fine."`, { mor: -3, fans: -10 }, 0, `It's out before the bins have been emptied. You see it on a screen at a petrol station.

The woman with the flask's outside when you leave. She doesn't shout. She just looks at your bag. "It's all right, love," she says. That's the one you'll remember.`, { do: () => { S.dnv = 'go'; if (!S.loan) genOffers(1.6); aud('ultra', -20, 'You left when they went down'); if (ch('agent')) trust('agent', 5, 'Friday'); }, why: '"It\'s all right, love"', rx: /friday|out|leave|go/i }],
  [`Go up and sit next to the woman with the flask`, { mor: 4, fans: 5 }, 0, `It's tea. It's mostly rum. She lets you have the cup.

"Seventy-nine," she says. "That was worse. We had no *roof*." You sit there till the green light goes off as well. She never asks you what you're going to do.`, { do: () => { S.dnv = 'sat'; aud('ultra', 8, 'Somebody saw you up there with her'); }, why: '"That was worse. We had no *roof*"', fact: 'The night you went down you sat in the empty stand with a woman and drank her tea. It was mostly rum', rx: /sit|woman|flask|stand/i }]
]);
SCN('up_1', { n: 'Up', k: 'mates', who: '', bg: 'flares', w: 'The high street, or what\'s left of it', c: () => 1 }, () => `The bus can't get through. There's a man on every lamp post. There's a man on the *traffic lights*, and they're still working, and every ninety seconds he goes green.

{Pal}'s got the microphone. That was a mistake. Now it's coming down the bus, hand to hand, and everybody's looking at you.`, [
  [`Sing the one about the neighbours`, { fans: 10, aura: 4 }, 0, `You know two verses. Forty thousand people know the third. You're not going to be allowed to forget the third.`, { do: () => { aud('ultra', 14, 'The song on the bus'); aud('rival', 14, 'The song on the bus'); aud('boss', -3); }, why: 'The third verse', rx: /sing|song/i }],
  [`"I'm not going anywhere!"`, { fans: 12 }, 0, () => `It's the drink, and the smoke, and the man on the traffic lights. It just came *out*.

It's on a T-shirt by six o'clock. ${ch('agent') ? '{Agent} buys one and sends you a photo of it, with no words.' : ''}`, { do: () => { aud('ultra', 16, '"I\'m not going anywhere"'); if (ch('agent')) trust('agent', -4, 'The T-shirt'); S.vst = S.y; }, why: 'It\'s on a T-shirt', fact: 'You told a whole city from the top of a bus that you weren\'t going anywhere', rx: /not going|stay|love you/i }],
  [`Hand the microphone to the man on the traffic lights`, { fans: 7, mor: 6 }, 0, `It takes six people to get it up to him. He's got both arms round the pole. He thinks about it.

"I've got work tomorrow," he says, to forty thousand people. Then he goes green.`, { do: () => aud('casual', 8, 'The man on the traffic lights'), why: 'Then he goes green', rx: /man|lights|microphone|give/i }]
]);

// ---------- somebody rings with a number ----------
const ofL = () => S.off.filter(o => o.t !== 'renew'), ofB = () => ofL().slice().sort((a, b) => b.w - a.w)[0], ofR = () => ofL().slice().sort((a, b) => R(b.c) - R(a.c))[0];
SCF('of_1', { n: 'Twice in a row', k: 'money', who: 'agent', bg: 'car', w: 'A lay-by, hazard lights on', c: () => ofL().length > 0 && !!ch('agent') }, () => { const l = ofL(), b = ofB(), r = ofR(); return `{Agent} rings twice in a row. That only ever means money or a funeral.

[{agent}] "Are you sitting down? Pull over. I'm serious, pull *over*," says {agent}. "${l.length > 1 ? `I've got ${nwl(l.length)}. ${listy([...new Set(l.map(o => o.c))].slice(0, 4))}.` : `It's ${l[0].c}. In writing.`} ${b.t === 'loan' ? 'It\'s to play. It\'s not to get rich.' : `The money one's ${b.c}: ${money(b.w * 1e3)} a week.`}${r !== b ? ` The *football* one's ${r.c}.` : ''}"

The lorries make the whole car move.

[{agent}] "Before I say anything else," says {agent}, "what do *you* want?"`; }, () => [
  [`"Read them to me. Slowly."`, { mor: 3 }, 0, `[{agent}] "That's my favourite sentence," says {agent}. You can hear the glasses going on.

It takes twenty minutes. They're all in the Agent app when you get home, with little yellow notes on. One of the notes just says *lol*.`, { do: () => trust('agent', 3, 'You let them read it out'), why: 'One of the notes just says *lol*', rx: /read|slow|tell me|money|show/i }],
  [`"Which one would you take?"`, {}, 0, () => { const b = ofB(), r = ofR(), hon = trOf(ch('agent')) > 60; return hon && r !== b ? `There's a gap. A lorry goes by in it.

[{agent}] "${b.c}'s better for *me*," says {agent}. "I'd get a kitchen out of it. ${r.c}'s better for you." There's a sigh. "You'd better appreciate that. It was a *nice* kitchen."` : `[{agent}] "${b.c}," says {agent}, much too fast.

You both hear it. "It's a good *project*," says {agent}. You've never once heard that word mean anything except money.`; }, { do: () => { if (trOf(ch('agent')) > 60) trust('agent', 5, 'You asked, and got the truth'); }, why: () => trOf(ch('agent')) > 60 ? 'It was a nice kitchen' : '"It\'s a good *project*"', rx: /which|you (?:take|think)|advice|best/i }],
  ...(S.loan ? [] : [[() => `"Let ${S.club} hear about it. By accident."`, { aura: 2, fans: -4 }, 0, () => `[{agent}] "I'd *never*," says {agent}, delighted.

It's on the radio before you've turned the engine on. ${S.dl ? `Three days later {dir} wants to have a coffee. {Dir}'s got a folder. He'd like to talk about *your future*. There's a new number in the Agent app.` : `{Dir} walks past you in the corridor the next morning, whistling. He holds the door. "Good luck," he says. "Wherever it is."`}`, { do: () => { S.dl = chance(clamp(.35 + (S.rel.mgr - 40) / 120, .15, .8)) ? 1 : 0; if (S.dl && !S.off.some(o => o.t === 'renew')) { const o = renewOffer(); o.w = Math.round(o.w * 11.5) / 10; S.off.push(o); } aud('boss', S.dl ? -4 : -10, 'They know where the leak came from'); aud('ultra', -6, 'Your agent, and the radio'); paper(tf('{last}: four clubs, one phone'), tf(`People close to the player say that the player is "listening". The people close to the player were calling from a lay-by.`), { o: outOf('tab') }); kn('lkd', 'You had your own offers leaked to the press', { st: 0, n: 2, r: .3, h: 26, w: ch('agent') ? ['agent'] : [] }); }, why: () => S.dl ? 'It worked' : '"Wherever it is"', rx: /leak|hear|accident|press|club know/i }]]),
  [`"I'm happy here. Tell them that."`, { fans: 4, mor: 2 }, 0, () => S.must ? `[{agent}] "That's lovely," says {agent}, "but you haven't got a *contract*. You're happy in a car park." They're in the app. You're going to have to look at them.` : `It's quiet on the line for so long that you look at the screen.

[{agent}] "Do you know what I tell people I do for a living?" says {agent}. "I say I *sell* things."

The offers stay in the app until the window shuts. {Agent} calls it *for the scrapbook*.`, { do: () => { if (!S.must) { trust('agent', -3, 'You didn\'t want to hear it'); aud('ultra', 6, 'You told them you were happy'); trust('gaffer', 3, 'You didn\'t want to hear it'); } }, why: 'For the scrapbook', rx: /happy|stay|no\b|tell them/i }]
]);
KNP.lkd = f => { paper(tf('{last} leaked it'), tf('The call came from a lay-by. The number was still on the screen.'), { o: outOf('tab') }); aud('ultra', -8, 'The leak was yours'); aud('boss', -8, 'The leak was yours'); };
if (typeof NOWS !== 'undefined') NOWS.push(() => { const l = S.must ? [] : ofL(); return l.length && windowOpen() ? { p: 60, i: 'pen', h: l.length > 1 ? `${cap1(nwl(l.length))} clubs want you` : `${l[0].c} want you`, t: listy([...new Set(l.map(o => o.c))].slice(0, 3)), a: 'app', v: 'agent' } : 0; });
