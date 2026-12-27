// Road to GOAT: the other places you can type your way into. A first visit is a scene, after that it's a place you go.
const PLX = { dogs: ['Mud', 'shelter'], kids: ['Nineteen under-nines', 'train'], teach: ['Chapter one', 'classroom'], drive: ['Clutch', 'car'], studio: ['Take nine', 'music'], quiet: ['The back row', 'chapel'], ground: ['Forty lights', 'stands'], water: ['Too cold', 'lake'], market: ['Row C', 'market'] };
const plx = k => (S.plv = S.plv || {})[k] || 0;
SCN('px_dogs', { n: 'Mud', nx: 1, who: '', bg: 'shelter', w: 'Behind the bus depot, forty-one dogs', c: () => 1 }, `The noise is unbelievable. The woman who runs it's got a cigarette behind each ear and a bite on her arm that she hasn't noticed.

"They don't care who you are," she says. "It's very good for people like you."

There's one at the end that isn't barking. He's got three legs and half a tail, and he's looking at the wall. "Four years," she says. "He bit a priest."`, [
  [`Sit down in there with him`, { mor: 6 }, 0, `It takes an hour. Your arse goes numb. He doesn't look at you once.

When you get up to go he puts his chin on your shoe. He does it like somebody putting down a very heavy bag.

She takes one of the cigarettes out and lights it. "Shit," she says. "I'd bet money against that."`, { do: () => { S.pdog = 1; }, why: 'He put his chin on your shoe', fact: 'There\'s a dog with three legs at the shelter behind the bus depot. He bit a priest. He likes you', rx: /sit|stay|him|with/i }],
  [`"What do you need?"`, { cash: -8e3, mor: 3, fans: 1 }, 0, `"A boiler," she says. "And a new arm."

You buy the boiler. She sends you a photo of forty-one dogs lying on one warm floor. There's a priest in the background. He's brought biscuits. He's keeping his distance.`, { do: () => aud('casual', 3, 'The boiler at the dog shelter'), why: 'Forty-one dogs on one warm floor', rx: /need|help|money|pay/i }]
]);
SCN('px_kids', { n: 'Nineteen under-nines', nx: 1, who: '', bg: 'train', w: 'The far pitch, Thursday, five o\'clock', c: () => 1 }, `Their coach has got the flu. That's what you've been told. You find out later that he's hiding.

There's nineteen of them. One's crying, one's got no shoes, and one's telling you, very seriously, that you were *shit* on Saturday. His dad says so.`, [
  [`"Your dad's right. Show me what I should've done."`, { mor: 5, fans: 2 }, 0, `He shows you. It's a dragback, a spin, and a fall. He gets up and does it again. By the end there's nineteen of them doing it.

The dad's by the fence, with his hood up. He's never been so ashamed in his life. You wave.

You try it on Saturday. You fall over. Nineteen children go *mental*.`, { do: () => aud('casual', 5, 'You trained the under-nines'), why: 'Nineteen children went mental', fact: 'You took the under-nines for training. One of them told you that you\'d been shit, and he showed you what to do instead', rx: /right|show|dad/i }],
  [`Blow the whistle. "Everybody run"`, { mor: 1 }, 0, `They run. In nineteen directions.

You get eighteen of them back. There's a very bad four minutes. He was up a tree.`, { why: 'He was up a tree', rx: /run|whistle|drill/i }]
]);
SCN('px_teach', { n: 'Chapter one', nx: 1, who: '', bg: 'classroom', w: 'A classroom over a pharmacy, seven in the evening', c: () => 1 }, () => `There's you, a nurse, two brothers who lay tiles, and a man of eighty who's in love.

"We don't do *the pen is on the table*," says the teacher. "What do you need to say this week?"

The nurse needs *does it hurt*. The brothers need *you still owe us*. They all look at you.`, [
  [`"Pass me the fucking ball."`, { team: 4, mor: 4 }, 0, `She writes it on the board. She underlines the verb.

There's three ways of saying it. There's one for a friend, there's one for a stranger, and there's one that could get you hit. You learn the third one. The old man writes it down as well. You never find out why.`, { do: () => { const L = LV(); L.lang = (L.lang || 0) + 1; }, why: 'She underlined the verb', fact: 'You\'ve started language lessons over a pharmacy. The first thing you learned was "pass me the fucking ball"', rx: /ball|pass|swear/i }],
  [`"I'm fine. I'm just quiet."`, { mgr: 2, mor: 2 }, 0, `She teaches you to say it. You say it on Friday, to somebody who asks.

He puts down what he's carrying. He didn't know you could *talk*.`, { do: () => { const L = LV(); L.lang = (L.lang || 0) + 1; }, why: 'He didn\'t know you could talk', rx: /fine|quiet|tired|how/i }]
]);
SCN('px_drive', { n: 'Clutch', nx: 1, who: '', bg: 'car', w: 'A car park, a very small red car', c: () => 1 }, `You can hit a ball sixty metres onto somebody's chest. You can't get a Fiat out of a car park.

It dies. It jumps, and it dies. The instructor's got his hand on the roof, flat, like he's holding it on.

"My wife's a fan of yours," he says. It dies. "She'll be so disappointed."`, [
  [`"Again."`, { mor: 4 }, 0, `Eleven agains. On the twelfth it *goes*. It goes straight past the trolleys, out of the gate, and into real traffic, with a bus in it.

You're both screaming. It's the best thing that's happened to you in weeks.`, { do: () => { S.plv.drv = 1; }, why: 'You were both screaming', fact: 'You\'re learning to drive in a very small red car. The instructor\'s wife is a fan', rx: /again|try|go/i }],
  [`"Don't tell her."`, { aura: 1 }, 0, `He zips his mouth. It's round the city by six. There's a drawing of it.

*L* plates come down off the top tier on Saturday. Hundreds of them.`, { do: () => { S.plv.drv = 1; aud('ultra', 4, 'The L plates'); }, why: 'Hundreds of L plates', rx: /tell|secret|wife/i }]
]);
SCN('px_test', { n: 'Page four of the test', nx: 1, who: '', bg: 'car', w: 'Tuesday, nine sharp, an examiner with a clipboard', c: () => 1 }, () => `She doesn't like football. She tells you that before you've got your belt on.

It goes well. It goes really well. Then there's a red light, and a van next to you, and four men in it who *do* like football. They've got the window down. They've got a song about you. It isn't a nice one.

She's got her pen on the paper. "Are those people with you?" she says.`, [
  [`Look straight ahead. Both hands`, { mor: 6 }, 0, `It's the longest red light in the world. It's got a second verse.

It goes green. You mirror, you signal, you go. She ticks something. She ticks it quite hard.

"I know the song," she says when she gives you the paper. "My son sings it in the bath."`, { do: () => { LV().lic = 1; }, why: 'It had a second verse', fact: 'You passed your driving test with four men in a van singing a song about you at the lights', rx: /ahead|ignore|drive|hands/i }],
  [`Sing it back`, { aura: 5, mor: 3 }, 0, () => S.dl ? `She puts her pen down. She looks at you for so long that the light goes green, and red, and green.

"You signalled while you were singing," she says. "Nobody *signals*." You've passed.` : `She gets out. She just gets out, at the lights, and walks.

You've got to do it again in a month. You ring a taxi from the car.`, { do: () => { S.dl = chance(.5) ? 1 : 0; if (S.dl) LV().lic = 1; }, why: () => S.dl ? 'Nobody signals' : 'She got out at the lights', rx: /sing|back|window/i }]
]);
SCN('px_studio', { n: 'Take nine', nx: 1, who: () => cr1(0)?.id || '', bg: 'music', w: 'A basement, two in the morning', c: () => 1 }, () => `It smells of weed and somebody's trainers. There's a sofa that you shouldn't sit on.

${cr1(0) ? '[{f1}] "Just get in the booth, bro," says {f1}. "It\'s four lines."' : '"Just get in the booth," says the man on the spinning chair. "It\'s four lines."'}

You put the headphones on. You can hear yourself *breathe*. You can hear yourself swallow. You've never been so naked in your life, and you've got a coat on.`, [
  [`Rap about the money`, { aura: 2 }, 0, `Four lines. Two of them rhyme "Bentley" with "gently".

There's a silence. Somebody coughs. "It's *hard*," says the man on the chair, and he can't look at you.

It leaks on Thursday. The other lot play it when you warm up.`, { do: () => aud('rival', 6, 'Bentley and gently'), why: '"Bentley" and "gently"', fact: 'There\'s a recording of you rapping. You rhymed Bentley with gently. The other fans play it when you warm up', rx: /money|rap|car|flex/i }],
  [`Say something true`, { mor: 6 }, 0, `You don't rap it. You just say it. It's about the stairs, and the smell of them, and who used to sit on the third one.

Nobody says a word. The man stops spinning.

You ask them to delete it. They say they have. On your birthday somebody gives you a USB stick with a bow on it.`, { why: 'The man stopped spinning', fact: 'You recorded something true about the stairs at home, once, at two in the morning. It\'s on a USB stick', rx: /true|real|home|say/i }],
  [`"I'll do the ad-libs."`, { mor: 4, aura: 1 }, 0, `*Yuh.* *Skrrt.* *Mamá.* You're incredible at it. You do nineteen songs.

You're on an album. It goes gold in one country. It's Finland.`, { why: 'It went gold in Finland', rx: /ad.?lib|back|noise/i }]
]);
SCN('px_quiet', { n: 'The back row', nx: 1, who: '', bg: () => LV().pr === 'm' ? 'mosque' : 'chapel', w: 'A weekday, nobody in it', c: () => 1 }, `You're not sure what you're doing here. You take your cap off. You put it back on. You take it off.

There's an old man asleep three rows down. There's a woman with a mop. It's the only room you've been in for a month where nobody's got their phone out.`, [
  [`Ask for something`, { mor: 4 }, 0, `It isn't about football. It surprises you. It comes out in the language that you were small in.

When you open your eyes the woman's moved the bucket, so that you won't trip.`, { why: 'It wasn\'t about football', rx: /ask|pray|please/i }],
  [`Say sorry for something`, { mor: 5, aura: 1 }, 0, `You know which thing. It takes a while to get to it, there's a queue in front of it.

"You done?" says the woman with the mop. It isn't rude. She's just got to do under your feet.`, { why: 'There was a queue in front of it', rx: /sorry|confess|forgive/i }],
  [`Just sit`, { mor: 5, fit: 3 }, 0, `Forty minutes. The old man snores. A bus goes past, and all of the glass hums.

You've got nineteen missed calls when you come out. Not one of them's important.`, { why: 'Nineteen missed calls, and not one important', rx: /sit|quiet|nothing|rest/i }]
]);
SCN('px_ground', { n: 'Forty lights', nx: 1, who: '', bg: 'stands', w: 'The stadium, a Monday, a side door', c: () => 1 }, `There's nobody in it. It's bigger with nobody in it.

They've got lamps on wheels over the grass, forty of them, purple, like a very expensive cannabis farm. The groundsman's on his knees in the middle. He doesn't look up. "Get off the six-yard box," he says.`, [
  [`Lie down on the centre spot`, { mor: 6 }, 0, `It's warm. You hadn't expected it to be warm. You can see all of the seats at once, and every one of them's folded up like it's waiting for you to say something.

He comes and stands over you. "They all do that," he says. "The good ones cry."`, { why: '"The good ones cry"', fact: 'You lay down on the centre spot of the empty stadium on a Monday. The groundsman says that the good ones cry', rx: /lie|centre|center|middle/i }],
  [`Go up to the worst seat in the place`, { mor: 4, fans: 3 }, 0, `It's behind a pillar. You can see one corner flag and half of a goal. You sit there for a while.

There's a name scratched into the seat, and under it *1974–*. There's no second number.

You run to that corner on Saturday, when you get the chance. Nobody in the good seats understands it.`, { do: () => aud('ultra', 6, 'The seat behind the pillar'), why: '*1974–*', fact: 'You sat in the worst seat in the ground. Somebody\'s had it since 1974', rx: /seat|up|top|worst/i }]
]);
SCN('px_water', { n: 'Too cold', nx: 1, who: () => cr1(0)?.id || '', bg: 'lake', w: 'The water, seven in the morning, somebody\'s bad idea', c: () => 1 }, () => `It was funny last night. Now it's six degrees, and you're standing in your pants.

${cr1(0) ? '[{f1}] "You first," says {f1}.\n\n"It was *your* idea."\n\n[{f1}] "I\'m not insured," {f1} says.' : 'There\'s a man of about seventy already in it. He\'s doing the crossword.'}

There's a woman walking a dog. She's seen who it is. She's sat down to watch.`, [
  [`Jump`, { mor: 6, fit: 4 }, 0, `Everything that you've ever thought about goes away. There isn't room for it.

You come up, and the noise that comes out of you isn't a word. The woman gives you a six. The dog gives you nothing.`, { why: 'The woman gave you a six', rx: /jump|dive|in\b|go/i }],
  [`Push somebody in and leave`, { mor: 4 }, 0, () => cr1(0) ? `{F1} doesn't speak to you for a day and a half. Then there's a fish in your car.

You don't find the fish till Thursday.` : `There's nobody to push. You push the air. The man looks up from his crossword.

"Seven letters," he says. "*Coward.*" It's six. You're home before you've counted it.`, { do: () => { if (cr1(0)) trust(cr1(0).id, 2, 'The fish'); }, why: () => cr1(0) ? 'You didn\'t find the fish till Thursday' : 'It\'s six letters', rx: /push|leave|run/i }]
]);
SCN('px_market', { n: 'Row C', nx: 1, who: '', bg: 'market', w: 'The market, Saturday, too early', c: () => 1 }, `You wanted one onion. You've got a queue.

A man gives you a ham. A woman gives you her baby. "Hold that," she says, and gets her phone out. The baby looks at you. You look at the baby. You can both tell that this wasn't discussed.

The onion man hasn't said anything. He's got a rival scarf nailed up over the scales. "Four euros," he says. It's *one onion*.`, [
  [`Pay the four euros`, { mor: 3 }, 0, `He puts it in a drawer. He doesn't put it with the other money.

You go back every week. It's four euros every week. When you do your hamstring there's a box outside your door, with forty onions in it, and a note. *Now we're even,* it says. *Get well slowly.*`, { do: () => aud('rival', -3, 'The onion man'), why: '*Get well slowly*', fact: 'The onion man at the market supports the other lot. He charges you four euros for one onion', rx: /pay|four|ok|fine/i }],
  [`"For four euros I want it to beat me at home as well."`, { aura: 5, fans: 2 }, 0, `Nothing. Not a thing on his face. Then his shoulders start.

He has to sit down on a crate. The whole of row C's laughing. The baby's laughing. It's been sick on you.`, { do: () => { aud('rival', 5, 'The onion joke'); aud('online', 4, 'The onion joke'); }, why: 'The baby was sick on you', rx: /beat|joke|home|laugh/i }]
]);
// Back again, without Claude there to write it: short, and never the same one twice in a row.
const PLR = {
  dogs: ['He\'s at the gate before you are. Three legs, and he beats you to the end of the field every time. You don\'t let him. You tell people you do.', 'Two of them have gone to a house with a garden. The end cage is still his. She\'s put your name on it, under his, like a doctor\'s.'],
  kids: ['Rain. Nineteen of them, sideways. You lose nine-eight to a team with a dog in it, and you\'re properly annoyed about it until about ten at night.', 'The one with no shoes has got shoes. Somebody\'s left them on his peg, in his size. Everybody\'s looking at you. You\'re looking at a cone.'],
  teach: ['Today it\'s the past. *I was, you were, he was.* The old man\'s in love with somebody who can only talk about the past, so he\'s delighted.', 'You dream in it. You wake up and you\'ve no idea what anybody said, but you\'d *won*.', 'The butcher answers you without slowing down. You\'re so happy that you forget what you came for.'],
  drive: ['A roundabout. You go round it nine times. He doesn\'t say a word. He\'s eating a sandwich. On the ninth he says, "This is where I live."', 'You drive out to where the road runs out, and you sit on the bonnet. It\'s only a car park. It\'s got a really good sky.'],
  studio: ['Nobody records anything. You eat noodles on the sofa you shouldn\'t sit on, and you argue till four about who\'d win a fight between two dead singers.', 'Somebody\'s made a beat out of the noise your knee does. It\'s quite good. You want a percentage.'],
  quiet: ['The old man\'s awake today. He nods at the place next to him. You don\'t talk. When he goes he pats your knee twice, like you\'d pat a horse.', 'It\'s raining, and there\'s eleven people in here, all of them only because it\'s raining. It still works.'],
  ground: ['He lets you do a line. You do it. It isn\'t straight. He looks at it for a long time, and then he paints over it, and he doesn\'t say anything about it until April.', 'You go up behind the pillar again. There\'s a cushion on the seat now. You put it back exactly how it was.'],
  water: ['It\'s warmer. That\'s a lie. It\'s five degrees. The man with the crossword has saved you eleven down.', 'You stay in for four minutes. You can\'t feel your face, and nobody can ask you anything. You\'d stay for longer if you could.'],
  market: ['"Four euros," says the onion man. You\'ve got it ready, in coins. He counts it. He *counts* it.', 'A woman tells you, for twenty minutes, what\'s wrong with your left foot. She sells fish. She\'s right.']
};
function plxSay(k) {
  const V1 = plx(k), D = (n, t, bg, f) => ({ n, w: PLX[k][0], bg, fx: f || {}, t }); if (!mvLeft() && atMatch()) return D('It\'s match day', `You've got your coat on. You've got one hand on the door. Then you look at the clock, and you remember what day it is.

The bus goes in an hour.`, 'street'); if (!mvLeft()) return D('It\'s late and everything\'s shut', `By the time you get there the lights are off. A guy's pulling the shutter down with a hook. He looks at you, he looks at his watch, and he shakes his head.`, 'street', { mor: -1 });
  const L = LV(); if (k === 'teach' && V1 && nativeL()) return D('You speak it already', 'You sit at the back. You\'ve spoken it since you were two. She asks you to read, and you read, and the nurse says that it isn\'t fair.', 'classroom', { mor: 2 });
  const test = k === 'drive' && plx('drv') && !L.lic && age() >= 18; if (V1 && !test && aiOn()) { mvUse(1, PLX[k][0]); if (k === 'teach') L.lang = Math.min(4, (L.lang || 0) + 1); return; }
  mvUse(1, PLX[k][0]); S.plv[k] = V1 + 1; if (test) return { sc: 'px_test' }; if (!V1) return { sc: 'px_' + k }; if (k === 'teach') L.lang = Math.min(4, (L.lang || 0) + 1); return D('Back at the same place: ' + PLX[k][0], fresh1('px' + k, PLR[k]), k === 'quiet' && L.pr === 'm' ? 'mosque' : PLX[k][1], { mor: 3 });
}
