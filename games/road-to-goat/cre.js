// Road to GOAT: when the internet turns up in person. The creators' own scenes, their pages in your phone, and what everybody says about you.
const WKN = (id, m, t, o) => { SCN(id, m, t, o); const s = PSC.get(id), i = SCENES.findIndex(z => z.id === id); if (m.nx) return; if (i < 0) SCENES.push(s); else SCENES[i] = s; };
const ac1 = id => acWho(id).split(' ')[0]; Object.assign(TK, { teo: () => 'Teo', kitc: () => ac1('kit'), hater: () => ac1('ovr'), haterf: () => acWho('ovr'), charo: () => 'Charo', rick: () => 'Rick', dimn: () => ac1('dim'), fanch: () => acN('fan') });
const acKnown = (id, d) => { acC(id); acOp(id, d || 0); return 'ac_' + id; }, acSeen = (id, n) => (S.acx?.[id]?.n || 0) >= n;

// ---------- the one who found you first ----------
SCN('cr_teo', { n: 'Nine minutes and four seconds', bg: () => homeBG(), w: 'Eleven at night, three weeks before the season', who: () => cr1(0)?.id }, () => tf(`${crewN() ? `{F1} sends you a link. There's no message with it. Then the same link again. Then again.` : `Somebody at the club sends you a link with no message.`}

It's a video. *NOBODY IS TALKING ABOUT THIS KID.* You're the picture on the front of it, with your mouth open, and there's a red arrow pointing at your head in case anybody misses you.

It's a skinny guy in a hoodie, filming himself on a night bus. He's put together every second of you that he could find. The court behind {st}. A youth game somebody's dad filmed with his thumb over half of it. Eleven seconds through a fence.

"Look at this," he says, and he stops the picture. "He looks over his shoulder here. Then here. *Here.* Three times, before he's even got it. Nobody taught him that. You get that from playing with grown men who don't like you."

He's {age}, he says. He's just signed for ${S.club}. If you know a scout, wake him up.

It's got four hundred and twelve views.`), [
  [`Comment: "who filmed the one at the court"`, { mor: 4, fame: 1 }, 0, () => tf(`He answers in eleven seconds. All in capitals. Then he films himself reading your comment out loud on the bus, and an old man behind him wakes up and claps because everybody else is making noise.

That one's got forty thousand by the morning.`), { do: () => { acKnown('teo', 14); S.teo = 1; S.fol += 9e3; later('cr_teo2', 9); }, why: 'You answered him', rx: /\b(?:comment|who filmed|write (?:under|back)|answer|reply)\b/i }],
  [`Send it to [Mom]`.replace('[Mom]', 'Mom'), { mor: 5 }, 0, () => tf(`She watches it four times. You know because she tells you each time.

Then she makes an account. It takes her an hour and ten minutes. She writes one comment under it: *That is my son. You are too thin. Who is feeding you.*

It's got more likes than the video.`), { do: () => { acKnown('teo', 10); S.teo = 1; act('momc', '', { quiet: 1 }); later('cr_teo2', 9); fact(`Your mother has an account now. Her first comment was under a video about you: "You are too thin. Who is feeding you."`); }, who: 'mom', rx: /\b(?:mom|mami|mother|mum|family)\b/i }],
  [`Write to him: "Take out 6:40"`, { aura: 1, mor: -1 }, 0, () => tf(`At 6:40 there's nine seconds of you at fourteen. You've lost, and you shove a smaller kid into the fence, and you walk off. You don't look back to see if he gets up.

You'd forgotten. You'd really forgotten, until you saw the back of your own head walking away.

It's gone by midnight. He doesn't ask why. *no one saw*, he writes. *I've still got it but no one saw*`), { do: () => { acKnown('teo', 6); S.teo = 2; kn('shove', 'At fourteen you shoved a smaller kid into a fence and walked off, and somebody has it on film', { w: ['ac_teo'], h: 44, r: .05 }); later('cr_teo2', 9); }, fact: 'There are nine seconds of film of you at fourteen shoving a smaller kid into a fence. {teo} took them out of his video. He still has them', rx: /\b(?:take (?:it|that|out)|remove|cut|delete|private|dm|message)\b/i }],
  [`Watch it again and don't touch anything`, { mgr: 1, mor: 2 }, 0, () => tf(`You watch the bit with the shoulder. You've never seen yourself do it. You do it now, on the couch, to check. Left. Right. Left.

On Thursday there's a new one: *HE'S SEEN IT. I KNOW HE'S SEEN IT.* It's eleven minutes long and there's nothing in it.`), { do: () => { acOp('teo', 4); S.teo = 1; later('cr_teo2', 12); }, rx: /\b(?:nothing|ignore|watch|leave it|again)\b/i }]
]);
WKN('cr_teo2', { n: 'I FOUND HIM FIRST', bg: 'carpark', nx: 1, w: 'The gate, after training', c: () => S.fame > 22 && !S.ps }, () => tf(`There's a guy at the gate in a hoodie. It says I FOUND HIM FIRST, in white, with your number on the back. He's had it made. It's already coming off at the F.

It's {teo}. He's thinner than on the bus. He's come fourteen hours on another one.

"I don't want anything," says {teo}. "I just wanted to see if you were *tall*." He looks at you. "${S.p.h > 185 ? `Okay. Okay, you're tall.` : `Okay. You're normal.`}" He's got a microphone in his hand the size of a lighter. His fingers are blue.

"Have you eaten?" you say.

He thinks about it as if it's a trick.`), [
  [`Take him for something to eat`, { mor: 5, cash: -40 }, 0, () => tf(`He eats like somebody who's been told it's about to be taken away. Two plates. Then he asks if you'd mind saying three things into the lighter.

You say them. He doesn't cut anything. It's got the noise of the fryer on it, and a woman shouting "Nineteen!", and eleven million people listen to it by the end of the month.

He sends you a picture of his mom's new fridge.`), { do: () => { acKnown('teo', 22); S.teo = 3; S.fol += 6e4; aud('online', 7, 'You bought a kid with a microphone two plates of food'); later('cr_teo3', 26); }, who: 'ac_teo', why: 'You asked him if he had eaten', fact: '{teo} came fourteen hours on a bus to see if you were tall. You took him for something to eat', rx: /\b(?:eat|food|dinner|hungry|plate|come with)\b/i }],
  [`"Get in. Three questions, till the lights."`, { fame: 2, aura: 2 }, 0, () => tf(`He uses the first one on "is this your actual car". He uses the second one on "is it, though".

The third one's good. He asks who the first person was who told you that you weren't. You say a name. You hadn't said that name out loud in years.

You let him out at the station. He forgets the hoodie on your back seat. It's still there in June.`), { do: () => { acKnown('teo', 14); S.teo = 3; later('cr_teo3', 26); }, who: 'ac_teo', rx: /\b(?:get in|car|questions?|interview|lights)\b/i }],
  [`One picture, and go`, { mor: 1 }, 0, () => tf(`It's a good picture. He says thank you four times. In the mirror you can see him still standing there, looking at it, in the rain, with his fourteen hours back.`), { do: () => { acKnown('teo', 3); S.teo = 3; later('cr_teo3', 26); }, rx: /\b(?:picture|photo|selfie|sign|autograph)\b/i }],
  [`Have security move him along`, { aura: -2, fans: -2 }, 0, () => tf(`They're polite about it. He's polite about it as well. He keeps saying "no, of course, of course".

He doesn't post anything that night. He's posted every night for four years.`), { do: () => { acOp('teo', -34); S.teo = 4; aud('online', -6, 'The kid with the hoodie got moved along'); later('cr_teo3', 26); }, rx: /\b(?:security|move|go away|leave|ignore|drive)\b/i }]
]);
WKN('cr_teo3', { n: 'Twenty thousand', bg: 'phone', nx: 1, w: 'Ten past two in the morning', c: () => !!S.teo && S.fame > 34 }, () => tf(knK('shove', 999) ? `{Teo} never calls. He's calling.

"Somebody's offered me twenty," he says. "Thousand. For 6:40." He's whispering. He lives with his mom. "I said I haven't got it. They said everybody's got it. They said they'll go to thirty."

You can hear a fridge.

"I'm not asking you for anything," he says. "I just didn't want you to hear it from them."` : `{Teo} never calls. He's calling.

"There's a betting company," he says. "They want me to say your name every day for a month. Just your name, and then a number. It's forty thousand. My mom cleans *offices*, man." He's whispering. "I said I'd ask you. They laughed. They said nobody asks."`), []);
{
  const s = PSC.get('cr_teo3'), A1 = optsN([
    [`"Do what you want with it"`, { aura: 3, mor: 2 }, 0, () => tf(`It's quiet for so long that you look at the screen to see if he's gone.

"I deleted it," he says. "Just now. While you were talking."

You'll never know if that's true. You'll find out one day, or you won't.`), { do: () => { acKnown('teo', 20); const f = knK('shove', 999); if (f) { f.r = .01; } }, who: 'ac_teo' }],
    [`Send him thirty-one`, { cash: -31e3 }, 0, () => tf(`He sends it back. All of it, in nine separate payments, because of the limit on his card.

*im not that*, he writes.`), { do: () => { acKnown('teo', 6); fx({ cash: 31e3 }); } }],
    [`Find the kid from the fence`, { mor: 6, fans: 5, aura: 3 }, 0, () => tf(`It takes {f1} two days. He's twenty now. He puts in kitchens. He remembers it better than you do: he remembers what *shoes* you had on.

You post it yourself in the end, the whole nine seconds, and then one of the two of you, today, by the same fence. He's a lot bigger than you.

He made you stand on the inside.`), { do: () => { acKnown('teo', 14); const f = knK('shove', 999); if (f) { f.st = 4; f.g = 1; } aud('casual', 9, 'You found the kid from the fence'); aud('press', 7); }, post: ['street', 'I was fourteen and I was wrong. This is Danny. He puts in kitchens and he could throw me over this.'], fact: 'You found the kid you shoved into a fence at fourteen. He puts in kitchens now' }],
    [`Ring a lawyer`, { cash: -6e3, aura: -1 }, 0, () => tf(`She writes him a letter with a lot of white space at the top. He signs it. He signs it with a little heart on the *i*, like he signs everything, and he never makes another video about you.`), { do: () => { acOp('teo', -30); const f = knK('shove', 999); if (f) f.r = .02; } }]
  ]), A2 = optsN([
    [`"Take it. Say it like you're reading a train timetable."`, { mor: 4, aura: 1 }, 0, () => tf(`So he does. Every day for a month: your name, and a number, in the voice of a man at a station. It becomes a thing. People set it as their alarm.

His mother stops cleaning offices in April.`), { do: () => { acKnown('teo', 18); fact('{teo} said your name every day for a month like a train timetable, and his mother stopped cleaning offices'.replace('{teo}', 'Teo')); }, c: 1 }],
    [`"Not those people. I'll find you something else."`, { mgr: 1, cash: -2e3 }, 0, () => tf(`You ring somebody who rings somebody. He films the club's under-tens on Saturdays now, for a proper wage, with a proper microphone. One of the under-tens looks over his shoulder three times.

*NOBODY IS TALKING ABOUT THIS KID*, says {teo}.`), { do: () => { acKnown('teo', 24); aud('boss', 3, 'You got a kid with a hoodie a job'); }, who: 'ac_teo' }],
    [`"What's my cut?"`, { cash: 1e4, aura: 1, fans: -2 }, 0, () => tf(`He laughs. Then he works out that you aren't.

You get ten thousand. He gets thirty. It's fair, probably. He doesn't call at ten past two any more.`), { do: () => { acOp('teo', -16); } }]
  ]);
  Object.defineProperty(s, 'o', { get: () => knK('shove', 999) ? A1 : A2 });
}

// ---------- the table ----------
WKN('cr_kit', { n: 'Minute sixty-one', k: 'mates', bg: 'kitchen', w: 'A message, and then a kitchen', c: () => S.sm.filter(m => m.mi > 45).length > 4 && !S.ps && acSeen('kit', 1) && S.p.pos !== 'GK' }, () => tf(`*sorry to bother you*, she writes. It's the woman with the salt shaker. *it's about minute 61. it's been annoying me for nine days*

She lives over a dry cleaner's. The table's just a table. There's a whole match on it: a pepper mill, eleven sugar cubes, a corkscrew for the centre-forward.

She picks up the salt. "You," says {kitc}, and she puts it down on the right. She moves the corkscrew, the sugar, a lemon. She puts the salt down again. It's on the right. "You always open up to the right," she says. "Always. I've got forty-four of them. I thought you had a bad hip."

You look at the salt.

There was a wall on the left. At home, on the court. If you turned left you got the wall.`), [
  [`Tell her about the wall`, { mor: 4 }, 0, () => tf(`She sits down. She's got a hand over her mouth. She gets up, finds the bread board, and stands it on its side, along the left of the table.

"There," she says. She takes it away again.

You stay till one. She moves the lemon, you move the salt. Left. Left. Left. It feels like writing with the wrong hand. On Thursday, in the rondo, {pal} says, "What the *hell* was that?" and it's the nicest thing anybody's said to you since August.`), { do: () => { for (const k of ['pas', 'dri']) S.p.a[k] = clamp(S.p.a[k] + .9, 20, 99); acKnown('kit', 20); S.wal = 1; }, who: 'ac_kit', why: 'You turned left', fact: 'You always turned right on the ball, because at home there was a wall on the left. A woman with a salt shaker saw it', rx: /\b(?:wall|left|home|tell|court|truth)\b/i }],
  [`"Who else have you shown this to?"`, { aura: 1 }, 0, () => tf(`"Nobody," she says. "You're the first person who's been in here for a year."

She takes the salt off the table and puts it in her pocket. You believe her. You practise it on your own, in the car park, with a kerb.`), { do: () => { S.p.a.dri = clamp(S.p.a.dri + .5, 20, 99); acKnown('kit', 8); kn('left', 'You only ever turn to the right on the ball', { w: ['ac_kit'], h: 28, r: .02 }); }, who: 'ac_kit', rx: /\b(?:who else|shown|secret|anybody)\b/i }],
  [`"Post it. Let them all see."`, { fans: 5, aura: 4 }, 0, () => tf(`Nine million people watch a salt shaker turn the wrong way.

On Saturday their right-back's standing exactly where you'd normally go. He's smiling. He's seen it too.

So you go left. You nearly fall over. But you go.`), { do: () => { acKnown('kit', 14); aud('online', 6, 'You let her show the whole world your weak side'); S.p.a.dri = clamp(S.p.a.dri + .4, 20, 99); }, tw: ['he told her to POST his own weakness. on purpose. who does that'], rx: /\b(?:post|publish|show (?:them|everybody)|go ahead)\b/i }],
  [`"It's a salt shaker"`, { aura: 2, mor: -1 }, 0, () => tf(`"Yes," says {kitc}.

She posts it on Sunday. She's fair about it. On the next three weekends, three different full-backs stand on your right like people waiting for a bus.`), { do: () => { acOp('kit', -16); S.rgt = prNow(); aud('online', -3); }, rx: /\b(?:salt|leave|stupid|joke|waste)\b/i }]
]);

// ---------- one in the morning ----------
WKN('cr_buho', { n: 'Directo a la una', k: 'party', bg: () => homeBG(), w: 'Ten past one in the morning', tg: /\b(?:stream|twitch|live ?stream|el b[uú]ho|go live)\b/i, c: () => acSeen('buho', 1) && S.fame > 24 }, () => tf(`You can't sleep. Your phone's lying face down and there's light coming out from under it.

It's El Búho. He's a big man in a small room, with an owl mask pushed up on top of his head like a hat, and he's had your face paused on the screen behind him for forty minutes. There's three hundred thousand people in there with him.

"Chat," he says. "CHAT. Somebody must have his number. Out of three hundred thousand, *one* of you has to be his cousin."

There's a silence. You can see him read something.

Your phone rings.${nxIn1() ? `

There's a match tomorrow.` : ''}`), [
  [`Pick up`, { fame: 4, fans: 3 }, 0, () => [tf(`"¿Sí?" you say.

He falls off the chair. You hear it twice, once in your ear and once on the screen, half a second later.

"He's *awake*," he says from the floor. The chat's going so fast that it's just grey. He climbs back up. He's put the mask on, out of respect. "One question. Only one, he's working. Who's the worst dressed man at ${S.club}?"`), [
    [`"Me. I've got a coat with a fringe."`, { fans: 5, mor: 3 }, 0, () => tf(`"With a FRINGE," says the owl. He's crying. You can see it running out from underneath.

You're on for an hour and ten minutes. By the end you've shown them the coat.`), { do: () => { acOp('buho', 16); aud('online', 9, 'You showed three hundred thousand people your coat with the fringe'); S.p.fit = clamp(S.p.fit - 5, 20, 100); if (nxIn1()) { kn('late', 'You were on a stream at two in the morning, the night before a match', { st: 3, n: 300, h: 36 }); storm('pty', { t: 'You were live at two in the morning, the night before a match', h: 26, raw: 1 }); } }, post: ['home', 'The fringe stays.'] }],
    [`"{pal}. It's not even close."`, { team: 3, fans: 3 }, 0, () => tf(`By the time you hang up there's a poll. By breakfast {pal}'s lost it with ninety-one per cent.

He's waiting for you in the dressing room. He's in a white fur hat. He's got one for you.`), { do: () => { acOp('buho', 12); aud('online', 6); }, grp: [() => S.pals[0], '91 per cent. NINETY ONE. I sleep with my shutters down now'] }],
    [`"I've got training at nine. Good night, owl."`, { mgr: 3, aura: 3 }, 0, () => tf(`"He's going to *sleep*," El Búho says to the camera, very quietly. "Chat. Shh. He's going to sleep." And he turns the lights off, and three hundred thousand people sit there in the dark for a whole minute, whispering.

It's the most watched minute he's ever had.`), { do: () => { acOp('buho', 14); aud('online', 7, 'You said good night to an owl'); } }]
  ]], { rx: /\b(?:pick up|answer|yes|hello|s[ií]|take it)\b/i }],
  [`Let it ring and watch him`, { mor: 3, mgr: 1 }, 0, () => tf(`It rings for a minute and a half. He's got it on the speakers. Three hundred thousand people are listening to your phone ring, and you're one of them.

Then he sighs, and hangs up. "He's asleep," he says. "He's a professional. I'm a grown man with an owl on my head."

He looks so sad about it that you nearly call back.`), { do: () => acOp('buho', 3), rx: /\b(?:ring|watch|ignore|sleep|don'?t)\b/i }],
  [`Send forty kebabs to his flat`, { cash: -380, fans: 4, aura: 5 }, 0, () => tf(`It's on his own stream. The bell goes. He looks at the door, he looks at the camera, he looks at the door.

He comes back in with a man on a scooter and forty kebabs. There's a note on the top one. He reads it out: *Go to bed. {l}.*

He eats one, in silence, with the mask on. It's not made for that.`.replace('{l}', last())), { do: () => { acOp('buho', 18); aud('online', 10, 'Forty kebabs, live, at two in the morning'); }, why: 'Forty kebabs', rx: /\b(?:food|kebabs?|pizza|send|order)\b/i }],
  [`Change your number`, { mor: -2 }, 0, () => tf(`It's one form, and you have to tell forty people. You tell thirty-nine.

On Sunday night the old number rings live in front of half a million. An old woman in another town picks up. She's got a lovely voice. She's on every week now.`), { rx: /\b(?:change|number|block)\b/i }]
]);

// ---------- the one who hates you ----------
WKN('cr_ovr', { n: 'Pump four', k: 'drama', bg: 'carpark', w: 'A petrol station, twenty to three in the morning', c: () => acSeen('ovr', 3) && S.fame > 28 && acS('ovr').op < 45 && !S.hatr }, () => tf(`It took ${crewN() ? '{f1}' : 'somebody at the club'} nine minutes. The man behind Overrated Daily uses the same password hint everywhere, and it's the name of a dog.

He's called {haterf}. He's {hag}. He works nights here. He was at the same trial as you: three hundred and eleven kids, four places. He got to the last six. You were number four.

He's behind the glass, with a blanket round his legs. There's a phone against the till. You can see your own face on it, upside down.

"Pump?" he says into the little microphone. He doesn't look up.`.replace('{hag}', age() < 20 ? 'nineteen' : 'your age')), [
  [`"Four. And it wasn't a tap-in."`, { mor: 4, aura: 3 }, 0, () => tf(`He looks up.

It takes about as long as it takes to fill a small car. Then he puts his hand over the phone, as if that helps.

"The defender fell over," says {hater}, through the speaker.

"He fell over because I went left."

"He fell over because it was *wet*."

You stand there till four. You've got a coffee from the machine on your side and he's got one on his. He knows every game you've ever played. He knows them better than your mother does. A lorry driver has to knock on the glass to pay.`), { do: () => { acKnown('ovr', 30); S.hatr = 1; later('cr_ovr2', 5); }, who: 'ac_ovr', why: 'You argued about it till four', fact: '{haterf} runs Overrated Daily from a petrol station at night. He was at the same trial as you and went out in the last six', rx: /\b(?:four|tap-?in|goal|talk|argue|pump)\b/i }],
  [`"Say it to my face"`, { aura: 5 }, 0, () => tf(`He goes white. Then he goes red. Then he leans into the microphone.

"Your first touch's shit when you've got your back to goal," he says. The speaker turns it into a train announcement. "You always take it with the outside. You've got two seconds and you use one of them to look good."

Nobody at ${S.club} has said that to you. Three people there are paid to.

"What else?" you say.`), { do: () => { acKnown('ovr', 18); S.hatr = 1; S.p.a.dri = clamp(S.p.a.dri + .6, 20, 99); later('cr_ovr2', 5); }, who: 'ac_ovr', att: 'sho', rx: /\b(?:face|say it|coward|come out)\b/i }],
  [`Post his name`, { aura: 3, fame: 3, fans: 2 }, 0, () => tf(`You do it from the car. His name, his picture, the pumps behind him. It takes four seconds.

By breakfast there's eleven thousand people in his messages. By lunch the petrol station's said that he doesn't work there. On Wednesday there's a post on his private page, for nineteen friends: *it's ok. I would of done the same.*

It's the *would of* that gets you.`), { do: () => { S.hatr = 3; acOp('ovr', -20); acS('ovr').off = 1; aud('online', 5, 'You posted who runs Overrated Daily'); aud('casual', -8, 'A kid at a petrol station lost his job'); aud('press', -5); storm('leak', { t: `You put a petrol station kid's name on the internet`, h: 30 }); later('cr_ovr3', 4); }, why: 'He lost his job', fact: 'You posted the name of the kid behind Overrated Daily, and he lost his job', rx: /\b(?:post|name|expose|photo|picture|dox)\b/i }],
  [`Pay for four. Leave two tickets under the wiper fluid.`, { mor: 3, fans: 1 }, 0, () => tf(`You don't say who you are. He doesn't say that he knows.

On Saturday the seats are empty till ten minutes in. Then there's one person in them, with a petrol company fleece on, and his arms folded, and he keeps them folded for eighty minutes.

That night there's a post. One word. *fine.*`), { do: () => { acKnown('ovr', 24); S.hatr = 2; later('cr_ovr2', 5); }, rx: /\b(?:pay|tickets?|leave|nothing|drive)\b/i }]
]);
WKN('cr_ovr2', { n: "Don't say I said", bg: 'phone', nx: 1, who: 'ac_ovr', w: 'The night before a match', c: () => !!ch('ac_ovr') && !S.ps }, () => tf(`{Hater} writes at midnight. He's on his break.

*their left back*, he writes. *he turns slow to his right. he had an ankle in october nobody talks about it. go at his right. dont say i said*

A minute later there's a new post on Overrated Daily. It's you, missing an open goal in the rain, with a violin on it.

*business is business*, he writes.`), [
  [`"What do I owe you?"`, { mor: 3 }, 5, () => tf(`*a hat trick would ruin me*, he writes. *so. one goal. max*`), { do: () => { S.p.a.dri = clamp(S.p.a.dri + .4, 20, 99); S.tip = prNow(); } }],
  [`"Come and do this for a living"`, { mgr: 2, mor: 4 }, 9, () => tf(`It takes you three weeks to get him a meeting. He wears the fleece. He's brought a folder.

They've got a room at the club with no windows, and six people who watch other teams all day. Now there's seven. He never puts the account down. *it keeps me honest*, he says. On his first pay day he posts a picture of a coat with a price tag, and then of you, and he writes: *one of these is worth it.*`), { do: () => { S.hatr = 4; acOp('ovr', 24); ch('ac_ovr').role = 'Match analyst. Still hates you online'; fact(tf('You got {haterf} a job watching other teams for the club. He still runs Overrated Daily at night')); aud('press', 4); } }],
  [`Leave him on read`, { aura: 1 }, -6, () => tf(`Their left-back turns slowly to his right. You notice it in the seventieth minute.`), 0]
]);
WKN('cr_ovr3', { n: 'His mother', bg: 'dressing', nx: 1, w: 'The players\' entrance', c: () => S.hatr === 3 }, () => tf(`She's been there since six. The security man's given her his chair.

She's got a work coat on, with a name badge, and she's holding a phone she obviously doesn't know how to use. "You're ${first()}," she says. "I'm {haterf}'s mother."

She doesn't shout. You'd been ready for that.

"He doesn't come out of his room," she says. "He's not a bad boy. He makes jokes. He made jokes about *me*." She holds the phone out to you with both hands. "Can you make it stop? He says you can make it stop."`), [
  [`Make it stop`, { fans: 4, mor: 2, aura: -2 }, 0, () => tf(`You sit down on the step next to her and you do it there, with her watching. You say that you were wrong. You say he was right about the first touch. You ask eleven million people to leave him alone.

Most of them do.

"Is that it?" she says. "It's that small?" She means the button.`), { do: () => { S.hatr = 2; const z = acS('ovr'); delete z.off; acKnown('ovr', 34); aud('casual', 8, 'You sat on the step with his mother and made it stop'); const Z = S.storm; if (Z) Z.h *= .5; }, why: 'You made it stop' }],
  [`Give her money`, { cash: -2e4, mor: -3 }, 0, () => tf(`She looks at it. She looks at it like it's in another language.

"I've got a job," she says. She gives it back, and the chair back, and says thank you to the security man, and goes to it.`), { do: () => acOp('ovr', -8) }],
  [`"He started it"`, { mor: -5, aura: -3 }, 0, () => tf(`"Yes," she says. "He's nineteen."

You've got training. It's ten past nine. You're a professional.`), { do: () => { kn('hater', `His mother stood outside for three hours and asked you to make it stop, and you said he had started it`, { n: 3, r: .35, h: 40 }); } }]
]);

// ---------- eight minutes after the whistle ----------
WKN('cr_fan', { n: 'Eight minutes after the whistle', k: 'drama', bg: 'flares', w: 'The car park exit, twenty to midnight', c: () => S.sm[0]?.w < 0 && S.sm[0].mi > 30 && prNow() - (S.fanc || -99) > 40 }, () => { S.fanc = prNow(); return tf(`They've got a microphone with the channel's name on it, and a light on a stick. {Fanch}. There's nine of them, and the one holding the microphone's a woman of about sixty in a scarf that used to be white. Everybody calls her {charo}. She's been crying. She isn't hiding it.

There's no barrier. There's just her, standing in front of your car.

"Say something," says {charo}, through the glass. "I don't care what. I've come four hundred kilometres. *Say* something."`); }, [
  [`Get out and stand there`, { fans: 6, aura: 3 }, 0, () => [tf(`It's cold. Nobody's got a question. They'd got everything ready except you actually getting out.

"Did you want it?" says {charo} in the end. "Because from up there it didn't look like you wanted it."`), [
    [`"I haven't been able to eat since the second goal"`, { fans: 6, mor: 1 }, 0, () => tf(`She looks at you. She puts the microphone under her arm. She goes into her bag, and it's a sandwich, wrapped in foil, half of one.

"Omelette," she says.

You eat it there, in the light, on camera, with nine people watching you chew. It's the best thing they've ever filmed.`), { do: () => { acOp('fan', 26); aud('ultra', 9, 'You ate half of Charo\'s sandwich in the car park'); fact('After a defeat you ate half of Charo\'s omelette sandwich in a car park, on camera'); } }],
    [`"Up there you can see everything. Tell me."`, { fans: 5, mgr: 1 }, 0, () => tf(`She tells you. It takes four minutes. She's right about the left side. She's right about the throw-ins. She's wrong about the goalkeeper, but she's got her reasons, they go back to 1996.

"Thank you," you say.

"Drive carefully," says {charo}.`), { do: () => { acOp('fan', 20); aud('ultra', 7); }, att: 'def' }],
    [`"No. Not tonight. Not enough."`, { fans: 2, aura: 2, team: -2 }, 0, () => tf(`Nobody says anything. One of them turns the light off.

It's what they came to hear. It isn't what they wanted to hear. She nods, and she gets out of the way of the car.`), { do: () => { acOp('fan', 10); aud('ultra', 4); storm('prs', { q: 'Not tonight. Not enough.', h: 22, raw: 1 }); } }]
  ]], { rx: /\b(?:get out|stand|talk|answer|stop|window)\b/i }],
  [`Take the microphone and ask *her* something`, { aura: 5, fans: 3 }, 0, () => tf(`"What's it like?" you say. "Up there. When we play like that."

She's held that microphone for eleven years, and nobody's ever pointed it at her. Her mouth opens.

"My husband used to drive," she says.

That's all she gets out. You give her the microphone back. You drive her to the station. She keeps the scarf on.`), { do: () => { acOp('fan', 24); aud('casual', 6, 'You asked Charo what it was like'); }, why: 'You asked her', rx: /\b(?:ask|microphone|her|what'?s it like)\b/i }],
  [`Drive round her`, { fans: -7, mor: -2 }, 0, () => tf(`It's four seconds of your brake lights. They play it at the start of every show till March.`), { do: () => { acOp('fan', -22); aud('ultra', -8, 'You drove round Charo'); }, rx: /\b(?:drive|round|leave|go|ignore)\b/i }]
]);

// ---------- eleven operations ----------
WKN('cr_nan', { n: 'Eleven operations', k: 'mates', bg: 'studio', w: 'A radio station, midnight', c: () => acSeen('nan', 2) && S.fame > 26 }, () => tf(`"That boy," said Nando Prieto on the radio on Tuesday, "has got the feet of a pianist. And the lungs of a pianist. And if you kick him, he makes the noise of a piano."

It's his show. It's been his show for twenty-two years. He rang the club himself and said you should come and say something back, if you'd got anything.

The studio's the size of a lift. He's got a heater on each knee. He's enormous. He doesn't get up, and he makes it look like manners.

"Sit," he says. A red light goes on. He moves the microphone out of his own way. "So. You've come to tell me that football's changed."`), [
  [`"Show me the knees"`, { mor: 3, fans: 4 }, 0, () => tf(`He looks at the red light. He looks at you. On live radio, a very large man rolls up his trousers.

Nobody can see it. You have to describe it for them. You do your best. "It's like a road map," you say. "It's like somebody dropped a plate."

"Lisbon," he says, pointing. "Glasgow. *That* one was my own goalkeeper."

He's laughing. He's got a laugh like furniture. When the light goes off he shows you how to stand so that nobody can move you. It takes ten seconds. It took him nineteen years.`), { do: () => { acKnown('nan', 30); for (const k of ['phy', 'def']) S.p.a[k] = clamp(S.p.a[k] + .7, 20, 99); }, who: 'ac_nan', fact: 'Nando Prieto showed you his knees on live radio, and then how to stand so nobody can move you', rx: /\b(?:knees?|show me|operations?|scars?)\b/i }],
  [`"It has. We've got physios now."`, { aura: 4, fans: 2 }, 0, () => tf(`"We had one," says Nando. "He had a bucket."

It goes on for an hour. He says you're soft, you say he's slow. He says that he could still mark you. You say "with what?" The lines are full till two in the morning, and every single caller's on his side.

He walks you to the door. It takes a while. "Good," he says. "You bite."`), { do: () => { acKnown('nan', 18); aud('casual', 4, 'You bit back at Nando Prieto'); }, who: 'ac_nan', rx: /\b(?:changed|physio|soft|old|slow|now)\b/i }],
  [`"You're right about the lungs"`, { mgr: 4, aura: -1 }, 0, () => tf(`He'd had an hour's worth of argument ready. He looks at his notes. He turns them over.

"Stairs," he says in the end. "Every day. Till you hate the stairs. Then a week more."

There's a hundred and ninety-two of them up to the top of the ground. You hate them by Wednesday.`), { do: () => { acKnown('nan', 20); S.p.a.phy = clamp(S.p.a.phy + 1, 20, 99); S.p.fit = clamp(S.p.fit + 4, 20, 100); }, who: 'ac_nan', rx: /\b(?:right|lungs|agree|true)\b/i }],
  [`"What did you ever win?"`, { aura: 5, fans: -5 }, 0, () => tf(`It's very quiet in there. You can hear both heaters.

"Nothing," says Nando. "I lost two finals. In the second one I played an hour on a broken foot, because if I came off we had nobody." He leans in to the microphone. "We'll take a song," he says.

He doesn't look at you while it's on. It's a long song.`), { do: () => { acOp('nan', -26); aud('ultra', -7, 'You asked Nando Prieto what he ever won'); aud('press', -5); storm('prs', { q: 'What did you ever win?', h: 30, raw: 1 }); }, rx: /\b(?:win|won|trophies|nothing|ever)\b/i }]
]);

// ---------- something for something ----------
WKN('cr_rad', { n: 'Something for something', k: 'drama', bg: 'phone', w: 'A number you don\'t know', c: () => S.fame > 30 && !S.ps && prNow() - (S.radc || -99) > 60 }, () => { S.radc = prNow(); const f = knL().find(z => !z.g && z.st < 2 && z.n > 0); S.radf = f?.id; return tf(`"I'll be quick," says a man's voice. "You know the account. Transfer Radar. I've never lied about you, I'd like you to remember that."

He's outside somewhere. You can hear a tram.

"I've been sent a picture. ${f ? `${f.t}. That one.` : adult() ? `You, a wall, four in the morning, and you're not standing up very well.` : `You, a bench, two in the morning, on a school night, with a bag of chips. You look about nine.`} I don't want to use it. It's not my kind of thing." The tram goes past. "But I've got to put *something* out tonight. So. Have you got something I'd like better?"`); }, [
  [`Tell him the club wants to talk about a new contract`, { mgr: -3 }, 0, () => tf(`It isn't true yet. By eleven it's got two hundred thousand likes, so it is now.

{Dir} rings at eight in the morning. "Who told him?" says {dir}. You say you've no idea. "Funny," says {dir}. "Nor have I. And I'd have to be there."

The picture never comes out. It's in a drawer somewhere, and the drawer's got your name on it.`), { do: () => { acOp('rad', 14); const f = knF(S.radf); if (f) { f.w.push('rad'); f.r = Math.max(.03, f.r * .4); } else kn('photo', adult() ? 'There is a photo of you against a wall at four in the morning' : 'There is a photo of you on a bench at two in the morning on a school night', { n: 2, r: .12, h: 32 }); chirp('Transfer Radar', 'radar', `EXCL: ${S.club} and ${last()} to open talks over a new contract. More to follow. (There's always more to follow.)`); S.contalk = 1; aud('boss', -4, 'Somebody told the Radar about contract talks'); }, rx: /\b(?:contract|deal|renew|club|tell him)\b/i }],
  [`Give him something completely made up`, { mor: 4, aura: 2 }, 0, () => { const L = { es: 'German', en: 'Italian', de: 'English', it: 'English', fr: 'Spanish', pt: 'English' }[natLang(S.club)] || 'English'; return tf(`"I'm learning ${L}," you say.

There's a silence like somebody holding a winning ticket. "How long for?" he says.

"Since the summer. Twice a week. She's called Frau Müller, or whatever they're called there."

By midnight you've got a new club. You've also got a new house, on a lake. ${ch('agent') ? `{Agent} rings at one. "Three sporting directors," says {agent}. "THREE. Why do they think you're learning ${L}?" There's a pause. "*Are* you learning ${L}?"` : `Three sporting directors ring your number before breakfast. One of them speaks very slowly.`}`); }, { do: () => { acOp('rad', -6); kn('false', 'You are learning a new language because you are moving abroad', { st: 9, n: 99, h: 30, r: 0 }); chirp('Transfer Radar', 'radar', `EXCL: ${last()} has been taking language lessons since the summer. Twice a week. Draw your own conclusions. We've drawn ours.`); aud('ultra', -4, 'They think you are learning a language to leave'); S.lang9 = 1; later('cr_rad2', 3); }, why: 'You made it up', rx: /\b(?:made up|lie|fake|invent|false|language|plant)\b/i }],
  [`"Print it"`, { aura: 5, mor: 1 }, 0, () => tf(`"Sorry?" he says.

"Print it. Spell my name right."

The tram comes back the other way. "It's out of focus, actually," he says. "To be honest with you. It could be anybody. It could be a coat."

He's got nothing. He'd had nothing since hello. He sounds like a man who'd like to sit down.`), { do: () => { acOp('rad', 4); aud('press', 5, 'You told somebody to print it'); const f = knF(S.radf); if (f && chance(.4)) knOut(f, 'phone'); }, rx: /\b(?:print|publish|go ahead|don'?t care|do it)\b/i }],
  [`"You know this call's recorded, right?"`, { aura: 4 }, 0, () => tf(`It isn't. You've got one bar of battery.

He hangs up so quickly that you can hear him drop it.

Next day there's a post on the Radar about standards in journalism. It's quite moving.`), { do: () => { acOp('rad', -22); aud('press', -4); }, rx: /\b(?:record\w*|lawyer|police|blackmail|crime|illegal)\b/i }]
]);
WKN('cr_rad2', { n: 'Frau Müller', bg: 'airport', nx: 1, w: 'Arrivals, a Tuesday', c: () => !S.ps }, () => tf(`You've gone to pick up a suitcase that got lost. There's sixty people at the barrier. They're cheering.

They think you've landed. They've got a scarf for you, from a club you've played against twice. There's a brass band. One man's lifting up a small boy, and the small boy's got your name on his back. In felt-tip.

A camera comes towards you with a light on it. "Say something!" somebody shouts. "Say something in our language!"`), [
  [`Take the scarf. Say "one beer, please"`, { fame: 5, fans: -6, aura: 5 }, 0, () => tf(`It's the only thing you know how to say. It comes out perfectly.

You can hear the roar from the taxi rank. By dinner it's on every channel in two countries, and {co} has seen it, because {coach} has got a television in the kitchen like everybody else.`.replace('{co}', '{coach}')), { do: () => { storm('out', { q: 'One beer, please', h: 50, raw: 1 }); aud('ultra', -8, 'You took another club\'s scarf at the airport'); } }],
  [`Tell the boy the truth`, { mor: 4, fans: 3 }, 0, () => tf(`You squat down. You tell him there's been a mistake, and that it's yours, and that it was a joke, and that it wasn't a very good one.

He thinks about it. "Can you sign it anyway?" he says.

You sign it. Under your name, in felt-tip, you write: *not this year.* His dad frames it. You know, because he sends you a photo every birthday.`), { do: () => { aud('casual', 5, 'You told a boy at the airport the truth'); aud('ultra', 4); const f = knK('false'); if (f) f.st = 4, f.t = 'You made up the language lessons as a joke on a gossip account'; } }],
  [`Pull your hood up and get the suitcase`, { mor: 2 }, 0, () => tf(`You walk past sixty people holding up your own face. Not one of them looks at you. They're all looking at the door.

You've got to go past them again on the way out, with the suitcase. The band's still playing.`), 0]
]);

// ---------- nine years old ----------
WKN('cr_ine', { n: 'You do not look to the left', k: 'fam', bg: 'dressing', w: 'On your chair, before training', c: () => S.sm.filter(m => m.mi).length > 5 && !S.ps && acSeen('ine', 1) }, () => tf(`{Kit} hands you the post himself. "That one you read," he says.

It's a drawing. It's you. You've got eleven fingers, and hair like a fire. Next to it, in green pencil, in capitals, somebody's pressed so hard that you can read it from the back:

*YOU DO NOT LOOK TO THE LEFT. PLEASE LOOK TO THE LEFT. INÉS (9). MY DAD SAYS HELLO.*

You turn it over. There's a pitch on the back, with arrows. It's quite a good pitch.`), [
  [`Ask if she'd like to walk out with you`, { mor: 5, fans: 3 }, 0, () => tf(`The club finds a shirt. It goes down to her knees.

Her dad's on the phone for nine minutes trying to say thank you. In the background there's a small voice. "Ask him if he's *looked*," it says.`), { do: () => { acKnown('ine', 14); later('cr_ine2', 2); }, why: 'You asked her', rx: /\b(?:walk out|mascot|invite|ask|come|tunnel)\b/i }],
  [`Write back: "Which left?"`, { mor: 4 }, 0, () => tf(`It takes a week. *YOUR LEFT*, says the answer. *IT IS WHERE YOU PUT YOUR WATCH.*

You don't wear one. You start wearing one.`), { do: () => { acKnown('ine', 12); S.p.a.pas = clamp(S.p.a.pas + .4, 20, 99); later('cr_ine2', 8); }, fact: 'Inés (9) wrote that you do not look to the left. It is where you put your watch', rx: /\b(?:write|answer|reply|which)\b/i }],
  [`Tape it up inside your locker`, { mor: 5, team: 2 }, 0, () => tf(`Between the shin pads and the mirror. {Pal} leans over to read it. He reads it twice.

"She's right," says {pal}.`), { do: () => { acKnown('ine', 8); later('cr_ine2', 10); }, rx: /\b(?:tape|locker|keep|hang|wall)\b/i }]
]);
WKN('cr_ine2', { n: "Where you put your watch", bg: 'tunnel', nx: 1, w: 'The tunnel, four minutes before kick-off', c: () => !S.ps && !S.p.inj }, () => tf(`Her hand's cold and a bit sticky. The shirt goes down to her knees. All the other kids are looking at the lights, or at their shoes, or they're crying.

Inés is looking at the other team. She's looking at their right-back.

"Him," she says. "He's scared of you."

"How do you know?"

"He's tied his laces *four times*," says Inés.`), [
  [`"What else?"`, { mor: 6, aura: 2 }, 0, () => tf(`She thinks about it. The music starts. The whole line jumps, and she doesn't.

"You're squeezing," she says.

You let go a little. "Sorry," you say.

"It's OK," says Inés. "I'm nervous too." And she isn't, not even slightly, and she's nine, and she's lied to you to be nice.`), { do: () => { S.mor = clamp(S.mor + 4, 0, 100); S.inw = prNow(); acOp('ine', 10); fact('Inés (9) walked out with you and told you the right-back was scared. He had tied his laces four times'); } }],
  [`"Do you want to tell him?"`, { aura: 4, fans: 4 }, 0, () => tf(`She does. She leans out of the line and looks up at him, all the way up.

"You're going to have a bad day," she tells him, quite kindly.

It's on a camera. It's got more views by half-time than the match.`), { do: () => { acOp('ine', 12); aud('casual', 6, 'Inés told their right-back he was going to have a bad day'); aud('online', 7); S.inw = prNow(); }, tw: ['a nine year old just told a grown man he\'s going to have a bad day and he SAID SORRY TO HER'] }]
]);

// ---------- home, two countries of it ----------
WKN('cr_rick', { n: 'The garage', k: 'fam', bg: 'phone', w: 'A video call. It\'s noon there', c: () => natL().includes('USA') && S.fame > 18 && !S.ps }, () => { const c = ntS().c?.USA, no = c && /^(no|late|shut)$/.test(c.st), pub = no && ntPub1('USA'); S.rkq = pub ? 1 : 0; return tf(`It's a garage in Ohio. There's a flag, a chest freezer, and a man in a cap with his arms by his sides, like he's having his passport photo taken. SOCCER DAD RICK, it says on a bed sheet behind him.

"Okay," says Rick. "Okay. Hi. My wife says I've got twenty minutes till the dryer's done."

He's a gutter salesman. He's got eighty-one thousand listeners. He asks you good questions, better than most of the ones with ties: about buses, about shoes, about what your mom did on Sundays.

He was in Trinidad in 2017, he says, the night they didn't make the World Cup. He sat in the stand for two hours after the whistle.

Then he takes his cap off. ${pub ? `"I'm not going to ask why you said no," he says. "I'm going to ask if you were *sure*."` : c && c.st === 'yes' || S.p.nat === 'USA' ? `"A guy with a broom sat down next to me," he says. He looks into the camera. "You're not going to do that to me again, are you?"` : `"I gotta ask," he says. "And you can hang up. Are you going to play for us?"`}`); }, [
  [`"I play for money. That's all I do."`, { aura: 4 }, 0, () => tf(`He nods. He keeps on nodding.

"Well, that's honest," says Rick. "I sell gutters." He puts his cap back on. "I'd have done it for nothing, though," he says. "I'd have *paid*." Somewhere behind him a dryer goes off.

He doesn't cut it out. He puts it at the start.`), { do: () => { acKnown('rick', -10); aud('casual', -3, '"I play for money", in a garage in Ohio'); const c = S.nt?.c?.USA; if (c) c.m = clamp(c.m - 6, 0, 100); storm('nay', { q: "I play for money. That's all I do.", h: 26 }); (S.prs || prs0()).said?.unshift({ t: "I play for money. That's all I do", at: prNow(), w: slotDate().toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' }) }); }, rx: /\b(?:money|paid|pay|cash|business)\b/i }],
  [`"I want to"`, { mor: 4, fans: 3 }, 0, () => tf(`He looks at something next to the camera. He's got his hand flat on the freezer.

"Give me a second," says Rick. He walks out of the picture. You can hear a garage door go up, and a man on a street in Ohio saying "*HE WANTS TO*" to nobody. A dog answers.`), { do: () => { acKnown('rick', 24); const c = S.nt?.c?.USA; if (c) c.m = clamp(c.m + 14, 0, 100); }, who: 'ac_rick', rx: /\b(?:want to|yes|yeah|i will|of course|love to)\b/i }],
  [`"I've got two flags, Rick"`, { mor: 2, aura: 2 }, 0, () => tf(`"I know," he says. "I looked it up. I looked up the food." He holds something green up to the camera. "Is this a plantain? My wife says it's a banana that's given up."

You tell him what to do with it. He writes it down. It's the most listened-to bit.`), { do: () => { acKnown('rick', 12); }, who: 'ac_rick', rx: /\b(?:two|both|flags?|half|dominican)\b/i }],
  [`"What did you do for those two hours?"`, { mor: 3 }, 0, () => tf(`"Looked at the grass," says Rick. "They'd put the sprinklers on. We'd *lost the World Cup*, and somebody'd put the sprinklers on."

Neither of you says anything for a bit. It's a good silence. He leaves it in.`), { do: () => { acKnown('rick', 18); }, who: 'ac_rick', rx: /\b(?:what did you|two hours|stand|trinidad|tell me)\b/i }]
]);
const ntPub1 = k => { const h = S.nt?.hot; return !!h && (h.k === k || h.n === k) || !!S.nt?.c?.[k]?.pub; };
WKN('cr_dim', { n: 'Bottom of the ninth', k: 'fam', bg: 'phone', w: 'Live on the radio, from there', c: () => natL().includes('DOM') && S.fame > 16 }, () => tf(`"*¡Y lo tenemos en línea!*" shouts somebody. "The one with the SOCCER!"

It's Dímelo Deporte. It's four men and a fan. You're on the air in every barbershop between Haina and Higüey, and in the background there's a baseball game on, because there's always a baseball game on.

"Mi hermano," says {dimn}. "Explain it to my mother. She's listening. Ninety minutes, nobody wins, and everybody goes home *happy*?"`), [
  [`Explain it like baseball`, { mor: 5, fans: 3 }, 0, () => tf(`"It's nine innings," you say, "but nobody sits down, and you're only allowed to hit it with your foot, and if it's a tie everybody argues about it till Tuesday."

There's a pause. "*Mami*," says {dimn}. "Did you get that?"

"He sounds thin," says a woman's voice.`), { do: () => { acKnown('dim', 18); const c = S.nt?.c?.DOM; if (c) c.m = clamp(c.m + 5, 0, 100); }, rx: /\b(?:baseball|explain|innings?|like)\b/i }],
  [`"Who's winning?"`, { mor: 4 }, 0, () => tf(`"Licey," they say, all four of them, and one of them in tears.

The interview's over. Nobody says so. You're just four men and a fan and you, listening to a baseball game. In the end somebody says "*¿Tú 'tá ahí?*" and you say "*Claro*", and that goes on a T-shirt.`), { do: () => { acKnown('dim', 26); }, who: 'ac_dim', rx: /\b(?:winning|score|licey|game|who)\b/i }],
  [`"Tell her I've eaten"`, { mor: 4, fans: 2 }, 0, () => tf(`"She doesn't believe you," says {dimn}.

On Friday there's a parcel. It's been to customs, and customs has had some of it.`), { do: () => { acKnown('dim', 20); }, rx: /\b(?:eaten|food|her|mother|tell)\b/i }]
]);

// ---------- half past ten, two men shouting ----------
WKN('cr_deb', { n: 'Special or overrated', k: 'mates', bg: 'tv', w: 'Half past ten, live', c: () => acSeen('teo', 3) && acSeen('ovr', 3) && S.fame > 32 && !acS('ovr').off }, () => tf(`They've each got half of the screen. On the left, on a bus, there's {teo}. On the right there's a black square that says OVERRATED DAILY, with a voice coming out of it. Across the top: *SPECIAL OR OVERRATED?* It's about you. There's four hundred thousand people in there.

"He's {age}," says {teo}. "He's {age} and he sees it before it happens."

"He's had ${sum('ap') > 1 ? sum('ap') + ' games' : 'one game'}," says the black square, "and he's seen ${String(numw(sum('g'))).toLowerCase()} goals happen."

Your phone buzzes. It's {teo}: *CALL IN. PLEASE. IM DYING UP HERE*
It buzzes again. It's a number you haven't got: *call in. ill go easy on you. (i wont)*`), [
  [`Call in for the other side`, { fans: 6, aura: 4, mor: 3 }, 0, () => tf(`"He's right," you say. "I can't head it."

The black square doesn't say anything for four seconds. It's never not said anything.

"He *can't* head it," you say. "Have you seen the one in ${MONTHN()}? I was closer to the corner flag than to the ball." You go on for six minutes. You take yourself to pieces. You bring up something from when you were eleven.

"Okay, stop," says the black square. "Stop it. This isn't fun."`), { do: () => { acOp('ovr', 22); acOp('teo', -3); aud('online', 12, 'You called in and argued against yourself'); } }],
  [`Call in and say nothing. Just breathe.`, { mor: 4, aura: 3 }, 0, () => tf(`"Who's that?" says {teo}. "Who's on the line?"

You breathe.

"It's him," says the black square. "That's him. I'd know that breathing anywhere. He breathes like that in the sixtieth minute."

You hang up. They talk about it for an hour and a half.`), { do: () => { acOp('teo', 6); acOp('ovr', 6); aud('online', 8, 'You rang in and breathed'); } }],
  [`Send them both a photo of your dinner`, { mor: 3 }, 0, () => tf(`It's rice. They stop. You can see {teo} looking at his phone, and hear the other one looking at his.

"Is that *burnt*?" says the black square.

They agree about something for the first time. It's the rice.`), { do: () => { acOp('teo', 5); acOp('ovr', 8); aud('online', 5); }, post: ['dinner', 'For the panel.'] }],
  [`Turn it off and go to bed`, { mgr: 2, fit: 4 }, 0, () => tf(`You sleep nine hours. In the morning there's three hundred messages. "Special" won, by forty votes. ${crewN() ? `Thirty-nine of them were {f1}.` : `Your mother's got four accounts.`}`), 0]
]);
const MONTHN = () => { const m = S.sm.find(x => x.mi && x.d !== undefined); return m ? slotDate(m.d).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' }) : 'October'; };

// ---------- their page in your phone ----------
A.acc = id => {
  if (!acR(id)) return; const z = acS(id), L = S.chirp.filter(c => c.v === id).slice(0, 5), c = ch('ac_' + id), can = pend() < 0 && !S.must && !U.busy, sc = { teo: 'cr_teo2', kit: 'cr_kit', buho: 'cr_buho', nan: 'cr_nan', rick: 'cr_rick', dim: 'cr_dim', ine: 'cr_ine' }[id], sOk = sc && sceneOf(sc) && (!sceneOf(sc).c || sceneOf(sc).c()) && !(S.scs || []).includes(sc) && S.fame > 12;
  sheet(acN(id), `<div class="pf">${acPic(id, 'xl')}<div><p class="rl">@${esc(acH(id))}<i class="vck" aria-label="Verified">${ic('check', 13)}</i></p><p>${esc(acR(id)[3])}</p></div></div><div class="aum"><i style="--v:${Math.round(z.op)}"></i></div><p class="sm"><b>${acMood(z.op)}.</b> ${z.bl ? 'You have blocked them.' : ''}</p>${L.length ? `<h3 style="margin:16px 0 2px">What they wrote</h3>${L.map(p => `<button class="chi lk0" data-a="thr" data-v="${esc(keyOf(p))}"><p>${esc(p.t)}</p><span class="mut sm">${esc(p.w || '')}${p.w ? ', ' : ''}${compact(p.l)} likes</span></button>`).join('')}` : '<p class="mut" style="margin-top:14px">They haven\'t written about you lately.</p>'}<div class="stack" style="margin-top:16px">${sOk && can ? `<button class="btn wide" data-a="acgo" data-v="${sc}">${{ teo: 'Meet him', kit: 'Ask her what she sees', buho: 'Go on his stream', nan: 'Go on his radio show', rick: 'Go on his podcast', dim: 'Call the show', ine: 'Read her letter' }[id]}</button>` : ''}<div class="g2">${c ? `<button class="btn alt" data-a="openc" data-v="ac_${id}">Message</button>` : `<button class="btn alt" data-a="acdm" data-v="${id}">Message</button>`}<button class="btn alt" data-a="acat" data-v="${id}">Post about them</button></div><button class="lk1" data-a="acbl" data-v="${id}">${z.bl ? 'Unblock' : 'Block'}</button></div>`);
};
A.acgo = id => { shut(); closeOver(); U.tab = 'story'; snap({ k: 'say', v: sceneOf(id)?.id }); startScene(id); (S.lat || []).splice(0, 1e3, ...(S.lat || []).filter(x => x.id !== id)); save(); draw(1); };
A.acdm = id => { acC(id); save(); A.openc('ac_' + id); };
A.acat = id => { A.compose('chirp'); const t = $('#gcap'); if (t) { t.value = '@' + acH(id) + ' '; t.focus(); } };
A.acbl = id => { const z = acS(id); if (z.bl) { delete z.bl; toast('Unblocked.'); } else { z.bl = 1; acOp(id, -14); const t = { ovr: `BLOCKED. I'm having it framed. it's going over the TV`, buho: `chat he's blocked me. ME. (he turns the camera round and there's already a candle)`, teo: `he's blocked me. I found him FIRST`, nan: `I don't know what "blocked" is. My grandson says it's bad.`, fan: `blocked by our own player. put it on the banner`, ine: `Inés says that's all right. She's still got the drawing.` }[id] || `He's blocked us. We take that as a comment.`; BUF.off = 1; chirp(acN(id), acH(id), t); S.chirp[0].v = id; BUF.off = 0; aud('online', -2, `You blocked ${acN(id)}`); toast('Blocked. They noticed.'); } save(); A.acc(id); draw(); };

// ---------- what they say about you ----------
const AUI = { ultra: 'flares', casual: 'stands', online: 'phone', rival: 'ultras', boss: 'cup', press: 'press', brand: 'studio' }, knAge = f => { const n = prNow() - f.at; return n < 1 ? 'this week' : n < 5 ? 'a few weeks ago' : n < 20 ? 'a while ago' : 'a long time ago'; };
const auWho = k => k === 'ultra' ? 'the hard core' : k === 'casual' ? 'everybody else' : AUD[k][0].toLowerCase();
A.talk = () => {
  const L = au0(), W = S.auw || {}, Z = stoN(9), out = knL().filter(f => f.st > 0 || prNow() - f.at < 60).slice(0, 12), sec = out.filter(f => f.st === 0), pub = out.filter(f => f.st > 0);
  const aRow = k => { const v = Math.round(L[k]), w = W[k]; return `<div class="au"><div class="row sp"><b>${AUD[k][0]}</b><em class="num">${v}</em></div><div class="aum${k === 'rival' ? ' rv' : ''}"><i style="--v:${v}"></i></div><p>${AUQ[k][auLv(v)]}</p>${w && w[1] ? `<p class="mut sm"><span class="${(w[1] > 0) !== (k === 'rival') ? 'up' : 'dn'}">${w[1] > 0 ? '+' : ''}${w[1]}</span> ${esc(w[0])}</p>` : ''}</div>`; };
  const kRow = f => `<div class="knr"><span class="knp k${f.st}">${KST[f.st][0]}</span><p>${esc(f.t)}.</p><p class="mut sm">${f.st === 0 ? `Knows: ${esc(f.w.map(id => ch(id)?.n.split(' ')[0] || (acR(id) ? acN(id) : '')).filter(Boolean).join(', ') || (f.n ? 'a few strangers' : 'only you'))}.${f.n ? ` ${f.n > 20 ? 'A lot of people' : 'Some people'} saw it.` : ''}` : f.st > 1 && f.src ? esc(KNSRC[f.src]?.(f) || '') : KST[f.st][1] + '.'}</p>${f.st > 0 && f.st < 4 || f.st === 9 ? `<div class="row wrap">${f.dn ? `<span class="mut sm">You denied it.</span>` : `<button class="lk1" data-a="knd" data-v="${f.id}">Deny it</button>`}<button class="lk1" data-a="knc" data-v="${f.id}">${f.st === 9 ? 'Say it isn\'t true' : 'Say it\'s true'}</button></div>` : f.st === 0 ? `<button class="lk1" data-a="knt" data-v="${f.id}">Tell it yourself</button>` : ''}</div>`;
  sheet('What they say about you', `${Z ? `<button class="nw hot" data-a="${Z.key ? 'thr' : 'app'}" data-v="${Z.key || 'chirp'}"><span class="nw-i">${ic('live', 21)}</span><span class="grow"><b>${esc(Z.q ? `“${Z.q}”` : Z.t)}</b><small>${STLV[stoLv(Z.h)]}. ${compact(stoN1(Z))} posts.</small></span></button>` : ''}<div class="aul">${['ultra', 'casual', 'online', 'boss', 'press', 'brand', 'rival'].map(aRow).join('')}</div><h3 class="tlkh">The accounts</h3><div class="acl">${ACC.filter(a => acOk(a[0]) && (acS(a[0]).n || a[0] === 'fan' || a[0] === 'teo')).sort((a, b) => acS(b[0]).op - acS(a[0]).op).map(a => `<button data-a="acc" data-v="${a[0]}">${acPic(a[0], 'rd')}<b>${esc(acN(a[0]))}</b><small>${acMood(acS(a[0]).op)}</small></button>`).join('')}</div>${pub.length ? `<h3 class="tlkh">What's out there</h3>${pub.map(kRow).join('')}` : ''}${sec.length ? `<h3 class="tlkh">What isn't</h3><p class="mut sm" style="margin:-4px 0 6px">Nobody outside knows these yet.</p>${sec.map(kRow).join('')}` : ''}<button class="btn alt wide" style="margin-top:18px" data-a="compose" data-v="chirp">Say something yourself</button>`);
};
// Deny it, own it, or get in first.
A.knd = id => { const f = knF(+id); if (!f) return; f.dn = 1; const lie = f.st !== 9; BUF.off = 1; chirp(S.p.n, ntMe(), pick(['Not true.', 'Never happened. Next.', "Don't believe everything you read."])); S.chirp[0].me = 1; BUF.off = 0; if (lie) { f.lie = 1; f.r += .15; f.h = Math.min(90, f.h + 12); aud('casual', 3, 'You denied it'); } else { f.st = 9; aud('press', 2, 'You said it was not true'); } act('deny', `You denied it: ${f.t}`); toast(lie ? 'Denied. It had better not come out now.' : 'Denied.'); save(); A.talk(); draw(); };
A.knc = id => { const f = knF(+id); if (!f) return; const no = f.st === 9; f.st = no ? 4 : 4; if (no) f.t = 'It isn\'t true that ' + f.t.charAt(0).toLowerCase() + f.t.slice(1); BUF.off = 1; chirp(S.p.n, ntMe(), no ? 'I made that up. Sorry. I was bored.' : f.g ? 'Yeah. It was nothing.' : pick(["It's true. I'm not going to hide from it.", 'Yes. It was me. Moving on.'])); S.chirp[0].me = 1; BUF.off = 0; if (!no) { aud('press', 5, 'You just said it was true'); aud('casual', f.lie ? -7 : 4, f.lie ? 'You denied it first and then it was true' : 'You owned up'); const Z = S.storm; if (Z?.kn === f.id) { Z.res = 'sry'; Z.h *= .6; } } act('own', `You said it was true: ${f.t}`); save(); A.talk(); draw(); };
A.knt = id => { const f = knF(+id); if (!f) return; shut(); A.compose('chirp'); const t = $('#gcap'); if (t) t.value = f.t.replace(/\bYou\b/g, 'I').replace(/\byou\b/g, 'I').replace(/\byour\b/g, 'my') + '.'; f.st = 4; aud('press', 3, 'You told it before they could'); save(); };

// ---------- how much they want you ----------
// A quiet week, and nobody waits for you. Goals, a derby or something you wrote, and there's a queue.
const PRFLASH = [`They've got you by the sleeve before you've got your breath back. There's a board behind you with forty logos on it, and a man with an earpiece who's only listening to the earpiece.`, `One boot in your hand, a bottle in the other. The microphone's got a foam ball on it the size of a grapefruit.`, `"You're on in five," somebody says, and wipes your forehead with a towel that isn't yours. "Four. Look at *me*, not at the camera. Three."`, `You've been picked. You don't know what for. A woman in a big coat walks you backwards to a cross on the grass and holds you there by both shoulders.`, `The stadium's still singing behind you. You have to put a finger in one ear to hear him.`], PRFEND = [`"Back to the studio," he says, and he's gone. He's already got somebody else by the sleeve.`, `"Thank you. Go and have a shower," she says. It's not clear if that's still the interview.`, `The light goes off. They take the towel back.`, `There's a statue-shaped thing with a sponsor's name on it. They give it to you, take a picture, and take it away again.`];
function prWant(M) {
  const s = M.s, h = prFm(), Z = stoN(20), gap = prNow() - (prs0().at ?? -99); let w = s.min ? .12 + S.fame / 260 : .03; if (s.g) w += .16; if (s.g > 1) w += .12; if (s.a > 1) w += .08; if (M.r > 8) w += .1; if (h > 4) w += .12; if (h > 7) w += .12; if (Z) w += .1 + Z.h / 260; if (s.min && M.win < 0 && M.r < 6 && S.fame > 40) w += .1; if (S.pap0) w += .05; return clamp(w, 0, .82) * (gap < 2 ? .22 : gap < 3 ? .55 : gap < 5 ? .9 : 1.15);
}
