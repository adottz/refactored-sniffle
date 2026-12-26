// Road to GOAT: the days after you said it. The press officer, the coach, a sponsor, the other lot's pizzas, and what the papers make of it.
const stZ = () => S.storm || S.stl?.[0] || { k: '', q: '', t: '' };
Object.assign(TK, { pq: () => { const z = stZ(), q = z.q || ''; return q.length > 64 ? q.slice(0, 62).trim() + '…' : q || 'that'; }, stx: () => { const z = stZ(); return z.c ? tname(z.c) : z.who || 'them'; }, spb: () => S.spon?.length ? BR[S.spon[0].i][0] : 'Volt Boots', hw: () => rpHot(stZ().q || ''), mil: () => compact(stoN1({ p: 40, h: 40, ...stZ() })) });
const byS = (o, d) => { const k = stZ().k; return val(o[k] ?? o[Object.keys(o).find(z => z.split(' ').includes(k))] ?? d ?? o._); };

// ---------- what they text you ----------
// Friends, by kind. {q} your words, {w1} the worst one of them.
const STCR = {
  sw: [`you put “{w1}” on the INTERNET 💀💀`, `my mom follows you. my MOM`, `say it again but louder. I'm recording`, `we're reading it out loud in the barbershop. standing ovation`], out: [`wait. are you leaving?? you tell THEM before you tell US?`, `my phone's melting. I've never met half these people`, `where we going. I'll pack. I don't care where`], riv: [`somebody just put my address under your post. do I get security`, `they're in MY dms now. I'm winning`, `you woke up a whole city bro`],
  clb: [`bro they PAY you`, `delete that. I'm serious. for once I'm serious`], coa: [`you're not playing saturday 😭`, `you got a death wish`], mat: [`ain't he like three lockers down from you`, `film tomorrow. I'm begging. film ALL of it`], ref: [`that's a fine. how much is a fine. we splitting it?`], fan: [`nah. nah that one's not it`, `them people drive all night for you. take that down`], flex: [`must be nice`, `so lunch is on you. for life. it's in writing now`, `my landlord liked your post. MY LANDLORD`], pty: [`you ain't invite me`, `who's that behind you. WHO is that behind you`, `don't you have a game like tomorrow`],
  hot: [`put a shirt on 😭`, `my sister's asking questions. block my sister`, `the comments. don't read the comments. I read ALL the comments`], goat: [`you said it with your chest tho`, `ok goat. it's trash day. your turn`], vow: [`you better. I've told people`, `I put forty on it. don't play with me`], sad: [`I'm outside. open the door`, `call me. don't text me back. call me`], ret: [`WHAT`, `pick up. pick UP`], pol: [`you know my uncle's about to call you now`, `well. you said it`], cry: [`what's that mean`, `you good?`, `three different people sent me that. what is it`], per: [`you know that man's got statues`, `he's not gonna answer. that's what makes it worse`], nay: [`so it's public now`, `my pops saw it. he put the paper down real slow`], leak: [`wasn't me`, `ok who talked`, `I'm just saying. there were four of us in there`], hat: [`stop reading them. I'll read them. I'll tell you the good ones`], sry: [`who wrote that for you`], apa: [`you do tho. you was crying in the car`, `delete that, they're going to be outside my house`], _: [`you're on the front page of everything. even the weather`, `my group chat's just you now`]
};
const STSQ = {
  apa: ['some of us care', 'say that in here. tomorrow. with the door shut'],
  sw: ['who gave him the wifi password', '“{w1}” is going on the fines list', 'my wife read it to me in bed. thank you for that'], out: ['so who gets the locker', 'at least tell us before you tell them 😅'], riv: ['they are going to kick you. only you. thank you', 'I have to go home through their part of town. today'], clb: ['careful, brother', 'see you tomorrow. early'], coa: ['he is in at seven. just so you know', 'good luck 🫡'], fan: ['not the fans. never', 'we fix it on saturday. together'], flex: ['dinner is on him. forever', 'he is paying the fines now also'], pty: ['he starts the running tomorrow. in front', 'you smell like it still'], goat: ['morning, goat. you are in goal today', 'the goat can carry the balls'], vow: ['now we all have to run for it 😂', 'ok, but then you pass it to me once'], ret: ['very funny', 'call me'], leak: ['heads down. we go again', 'nobody talks outside. nobody'], sad: ['we are here. any hour', 'breakfast at mine tomorrow. not a question'], _: ['put the phone away, we have a match', 'he is trending again']
};
const STAG = {
  apa: [`you don't care. ok. you know who does? the man who signs the BONUS`],
  sw: [`Two boot companies have just asked me what it means. I said "hello".`, `“{q}”. ok. I'm not your mother. your mother's going to be your mother in about four minutes`], out: [`WHO told you to post that. there was a plan. the plan had a DATE`, `that just cost us the surprise. it might've earned us two million. I'm not happy. I'm a bit happy`], stay: [`"not leaving". lovely. do you know what I ask for when they think you might? MORE`], riv: [`well, that's one club I can stop ringing`], clb: [`I'm sitting in a car park with my head on the wheel. call me`, `they've got a clause for that. page 41. I'll read it to you. it'll take a while`], coa: [`he picks the TEAM. he picks it on FRIDAY. with a PEN`], fan: [`that's the only one I can't fix with a phone`], flex: [`the tax people follow you as well, by the way. blue tick and everything`, `great watch. it's also evidence`], pty: [`tell me that's juice`], goat: [`put it in the contract next time, not on the internet`], vow: [`if you score, I've got a shoe company. if you don't, I've got a funny shoe company`], ret: [`I've had nine calls. one from my wife. what have you DONE`], pol: [`you've got four sponsors. two of them vote. guess how`], per: [`his people have rung my people. I'm my people`], hot: [`an underwear brand. serious money. I'm just the messenger`], leak: [`before I open my mouth: is it true?`], cry: [`what is that. is that a code. I've got three sporting directors asking me what a "wave emoji" costs`], mat: [`you sit next to him till June. think about that`]
};
const STMO = {
  apa: [`You do care. I saw your face. Why do you write that.`],
  sw: [`I read what you wrote. I know that word. I taught you not to know that word.`, `Your aunt called. The one from church. She called to PRAY.`], out: [`You're moving? I bought plants for that window.`], riv: [`Be nice. Those people have mothers.`], clb: [`Those people gave you a job. Take it down and wash your face.`], coa: [`He's your boss. I've had eleven bosses. You say it in the car.`], fan: [`Somebody's grandfather paid for that ticket. Think about it. Then fix it.`], flex: [`How much was that watch. No. Don't tell me. I'll have to lie down.`], pty: [`What time is that picture. I can see the clock behind you. I raised you with clocks.`], hot: [`I have seen the photo. Mrs. Rosario has seen the photo. The whole building has seen the photo. Put a shirt on.`], ret: [`Call me right now.`], sad: [`I'm awake. I'm always awake. Call me.`], pol: [`You're allowed to think. Just think with a jacket on.`], leak: [`Is it true? I don't want to know. Is it true?`], goat: [`The best in the world still hasn't called me since Sunday.`]
};
// The papers: small first, then the front page. {q} your words.
const STPP = {
  apa: [[`“{q}”`, `Nineteen words in the whole paper today, and those are the ones people are reading. We went to the ground this morning. There was a man there, taking down his own flag.`]],
  sw: [[`“{q}”`, `Those are the words. We've counted the letters, and we've had to cover some of them. {Club} haven't said anything, and they've been saying it since midnight.`], [`One word, and a wet weekend`, `It was up for a while. By then a radio station had set it to music.`]], out: [[`SUITCASE`, `“{q}”, and nothing else. Is it a move? Is it a boot? A man who drives a van says he's kept Tuesday free.`]], riv: [[`HE STARTED IT`, `“{q}”. In {stx} they've read it standing up.`]], clb: [[`FROM INSIDE THE HOUSE`, `“{q}”. That's about the people who pay him. They've read it. We know, because we rang, and nobody could talk.`]], coa: [[`ONE OF THEM PICKS THE TEAM`, `“{q}”. {coach} doesn't have a phone at the table. Somebody told him at the cheese.`]], mat: [[`LOCKER 9 v LOCKER 10`, `“{q}”. They've got training at ten. They've got it together.`]], ref: [[`OPEN YOUR EYES`, `“{q}”. The referees' committee can read, and has.`]], fan: [[`TO THE PEOPLE WHO SING`, `“{q}”. The people who sing have asked us to pass on a message. We can't print it either.`]], flex: [[`HOW MUCH?`, `We've zoomed in on the wrist. It's a two-bedroom flat with parking.`]], pty: [[`LAST ORDERS`, `“{q}”. There was a clock on the wall. There's always a clock on the wall.`]],
  hot: [[`HOT WATER`, `{last} has taken a photograph of {last}. {mil} people have had a look, among them this newspaper, twice.`]], goat: [[`SAYS WHO? SAYS HIM`, `“{q}”. We've asked four former winners. Two laughed. One asked who's asking.`]], vow: [[`IT'S IN WRITING`, `“{q}”. We've kept the space on the front page.`]], ret: [[`IS HE SERIOUS?`, `“{q}”. {last} is {age}. The club's phone was off the hook at eleven, and somebody had put a cushion on it.`]], pol: [[`{last} says something`, `It's about politics, it's short, and by breakfast both sides were sure what it meant.`]], per: [[`HE NAMED HIM`, `“{q}”, about {stx}. There's been no answer. There won't be.`]], cry: [[`WHAT DOES IT MEAN?`, `“{q}”. We've had a priest, a code-breaker and his barber look at it. The barber thinks it's nothing.`]], leak: [[`Who was there?`, `{q}. Nobody's denied it. Nobody's picked up.`]], nay: [[`No, thank you`, `“{q}”. That's a country he's talking about.`]], sad: [[`{first}`, `He wrote something last night, and people have been kind. We'd like it to stay that way.`]], prs: [[`“{q}”`, `He said it slowly, into forty microphones. He'll have heard himself.`]], _: [[`“{q}”`, `He wrote it himself. You can tell by the spelling.`]]
};
const STPF = [[`“{q}”`, `Three days, {mil} posts, one sentence. {Club} have called a meeting, and then another one to talk about the first. We asked for {last}. We were given a glass of water.`], [`The sentence that ate the week`, `“{q}”. A baker in {CT0} has iced it on a cake. There's a petition for it, and one against. They've got the same number of signatures.`]];
TK.CT0 = () => CT();

// ---------- the press officer ----------
SCN('st_off', { n: () => byS({ sw: 'Read it to me', out: 'Eleven people with candles', riv: 'She came to my wedding', flex: 'A printout', pty: "Tell me it's an old one", hot: 'With a flame', ret: 'Are you retiring', pol: 'Four phone numbers', cry: 'I sat on it' }, 'Stay there'), bg: () => homeBG?.() || 'bedroom', w: 'Twenty minutes later' }, () => byS({
  sw: `Your phone's been going round in a circle on the edge of the sink for four minutes.

[{offi1}] "Read it to me," says {offi1}.

You read it to her.

[{offi1}] "Again," she says. "I'd like to hear it when it isn't funny."`,
  out: `{offi1} doesn't say hello.

[{offi1}] "There's eleven people outside the training ground with candles," she says. "It's raining. They've got umbrellas for the *candles*. You wrote that in four seconds. I've got till midnight to write nine hundred words that say you didn't."`,
  riv: `[{offi1}] "They've rung," says {offi1}. "Them. Their press office. She's called Pilar, I've known her for fourteen years, she came to my wedding. She rang to ask if you're all right in the *head*."

You can hear her opening a window.`,
  flex: `[{offi1}] "The women in the canteen have asked for a raise," says {offi1}. "This morning. They brought a printout. You're on the printout. They've drawn an arrow to your wrist."`,
  pty: `[{offi1}] "Tell me it's an old one," says {offi1}. "Tell me that's from the summer."

You look at it. It's from forty minutes ago. You're still in it.`,
  hot: `[{offi1}] "My mother sent it to me," says {offi1}. "My *mother*. She's seventy-one. She put a flame."`,
  ret: `[{offi1}] "Are you retiring?" says {offi1}.

"No," you say.

[{offi1}] "Good," she says. "Then why have I got a minister on the other line?"`,
  pol: `[{offi1}] "I'm not going to ask you what you think," says {offi1}. "You're allowed to think. I'm going to read you four phone numbers, and you're going to guess which one of them pays for your boots."`,
  cry: `[{offi1}] "What does it mean?" says {offi1}.

"Nothing," you say. "I sat on it."

It's quiet for a long time.

[{offi1}] "I've got a television crew at the gate," she says, "because you *sat* on it."`,
  goat: `[{offi1}] "They want to know if you mean it," says {offi1}. "I said it's irony. They want to know if you know what irony is."`,
  sad: `She doesn't ask about the post. She asks where you are, and if there's anybody with you.

[{offi1}] "I can keep them away from you till Monday," says {offi1}. "All of them. You don't have to explain it to anybody. That's what I'm for."`,
  _: `[{offi1}] "Where are you?" says {offi1}.

"Home."

[{offi1}] "Stay there. Don't open the door. Don't open the *phone*. “{pq}”," she reads out, in the voice people use for a rash. "I've been doing this for nineteen years. Do you know what I wanted to be? I wanted to be a vet."`
}), [
  [() => byS({ sad: `"I'll take it down"` }, `"Fine. It's gone."`), 0, 6, () => { const l = byS({ sad: `It's gone. Under it there were nine thousand people being nice to you, and you'd read about forty of them.

[{offi1}] "Sleep," says {offi1}. "I've got it."` }, 0); return l || `It takes one thumb. You tell her.

[{offi1}] "Good," says {offi1}. "Now it's only on four hundred thousand phones."`; }, { do: () => { const Z = S.storm; if (Z?.key) pDel(Z.key, 1); if (Z) { Z.res = 'del'; Z.h *= .72; } auFx({ boss: 6, brand: 3, online: -3, ultra: -1 }, 'You took it down when they asked'); }, rx: /\b(?:delete|take it down|took it down|gone|remove|fine|ok(?:ay)?|sorry)\b/i }],
  [() => byS({ sad: `"Leave it. It's true."` }, `"It stays up"`), () => stZ().k === 'sad' ? { mor: 3, fans: 3 } : { aura: 4 }, -5, () => byS({ sad: `It stays up. In the morning there's a letter at the training ground from a man in his fifties. It's a page and a half. He's never told anybody, he says. He's telling you.` }, `You can hear her take the lid off a pen.

[{offi1}] "Right," says {offi1}. "Then you don't touch anything else tonight. No hearts. No dots. If you like a photograph of a *dog*, I'll know."`), { do: () => { const Z = S.storm; if (Z) { Z.res = 'mad'; if (Z.k !== 'sad') Z.h = Math.min(100, Z.h + 9); } if (stZ().k !== 'sad') auFx({ ultra: 4, online: 5, boss: -6, brand: -4 }, "You wouldn't take it down"); }, rx: /\b(?:stays?|leave it|keep it|no|won'?t|not deleting|never|why)\b/i }],
  [`"Tell them I was hacked"`, 0, -2, () => `She breathes out through her nose.

[{offi1}] "Hacked," she says. "By whom? By somebody with your thumb and your sense of humour?" But she's already typing it.`, { roll: () => stZ().k === 'cry' ? .6 : .33, do: () => { const Z = S.storm; if (Z?.key) pDel(Z.key, 1); }, w: `Nobody believes it. It works anyway. That's what's strange about "hacked". It isn't a reason, it's a door, and everybody's happy to go through it and have their dinner.`, wx: { do: () => { const Z = S.storm; if (Z) { Z.res = 'del'; Z.h *= .45; } }, fx: 0 }, l: `It holds for fifty minutes. Then El Búho puts your last nine posts next to each other on a screen the size of a garage. It's the same spelling mistake in all nine.

"Chat," he says. "The hacker's been here since *August*."`, lx: { do: () => { const Z = S.storm; if (Z) { Z.res = 'mad'; Z.h = Math.min(100, Z.h + 16); } auFx({ online: -8, press: -9, casual: -5, boss: -3 }, 'You said you were hacked'); acOp('buho', -4); } }, rx: /\bhack\w*|wasn'?t me|somebody else|my (?:cousin|friend|brother)|stolen\b/i }],
  [`"I'll say sorry"`, { mgr: 3, aura: -2 }, 5, () => `You write it on the notes app, black on white, like everybody else who's ever been sorry. {Offi1} changes one comma. You read it out loud before you press the button, and it sounds like somebody else. It sounds like somebody you'd quite like to have dinner with once.`, { do: () => { const Z = S.storm; if (Z?.key) pDel(Z.key, 1); if (Z) { Z.res = 'sry'; Z.h *= .55; } BUF.off = 1; myPost('chirp', byS({ sw: `That's not a word for this badge. I'm sorry. My mom's already spoken to me.`, fan: `I was wrong. You were there before me and you'll be there after me. I'm sorry.`, clb: `I was angry and I was wrong. This club gave me everything. Sorry.`, mat: `I've said sorry to him. Now I'm saying it here.`, coa: `That's a conversation for a room with a door. I'm sorry.` }, `I got that one wrong. Sorry. Back to work.`), {}); BUF.off = 0; }, rx: /\b(?:sorry|apolog\w+|my bad|my fault)\b/i }],
  [`"I'll post it again. Bigger."`, { aura: 6, mgr: -4 }, -9, () => `You hang up. You post it again, in capitals.

It takes her six seconds to ring back. You watch it ring. You'd never noticed that her photo's a horse. She's in the middle of being happy, on a horse.`, { c: 1, do: () => { const Z = S.storm, q = Z?.q; if (Z) Z.res = 'mad'; if (q) { BUF.off = 1; const R = myPost('chirp', q.toUpperCase(), {}); BUF.off = 0; if (S.storm) S.storm.h = Math.min(100, Math.max(S.storm.h, 40) + 14); void R; } auFx({ ultra: 6, online: 9, boss: -10, brand: -8, press: 3 }, 'You posted it again, in capitals'); }, lk: () => /^(sad|leak)$/.test(stZ().k), why: () => 'You doubled down', rx: /\b(?:again|bigger|capitals?|caps|double|repost|louder)\b/i }]
]);

// ---------- the coach ----------
// Real coaches keep it short and clean in here, whatever you wrote.
SCN('st_coa', { n: () => byS({ sw: "He's put his glasses on", out: 'Here, or on the internet', coa: 'Two chairs', pty: 'A stopwatch', leak: 'A closed door', ret: 'How old are you' }, 'He knows'), bg: 'backroom', w: 'His office, before training', who: 'gaffer', c: () => !!S.mgr }, () => byS({
  sw: `{coach}'s had it printed. He's put his glasses on for it.

[{coach}] "I know what it means," he says. "I've been in football a long time. What I don't know is who you were talking to."`,
  out: `The door's open. That's how you know it's you he's waiting for.

[{coach}] "Are you here," says {coach}, "or are you on the internet?"`,
  coa: `There's two chairs. He's never had two chairs.

[{coach}] "You told {mil} people," says {coach}. "I'm one. I'm at the end of the corridor. It would've been quicker."`,
  pty: `He isn't in his office. He's on the pitch, at half past eight, with a stopwatch and nine cones, and he's brought you a bib.

[{coach}] "How was it?" says {coach}. He sounds interested. "Good music?"`,
  ret: `[{coach}] "How old are you?" says {coach}.

You tell him.

[{coach}] "Then you can't retire," he says. "You haven't started." He slides a cup of coffee across the desk. "What was it about?"`,
  mat: `He's got both your magnets in his hand, yours and {pal}'s, and he's clicking them together. They're the kind that push each other away.

[{coach}] "I need these two on the same side by Saturday," says {coach}. "Tell me how."`,
  fan: `[{coach}] "I can protect you from the press," says {coach}. "I can protect you from the referee. From them," and he points at the wall, and behind the wall there's a car park, and behind that there's the ground, "I can't."`,
  leak: `He shuts the door. He's not a man who shuts doors.

[{coach}] "I don't need to know if it's true," says {coach}. "I need to know if it'll be true next week."`,
  _: `There's a page on his desk, folded so that only one line's showing. He turns it round for you.

“{pq}”

[{coach}] "So," says {coach}. "Explain it to me. I've got four minutes."`
}), [
  [`"It won't happen again"`, { mgr: 5, aura: -1 }, 4, () => `He looks at you to see if there's anything behind it. There seems to be something behind it.

[{coach}] "Good," he says. He puts the paper in the drawer. He doesn't throw it away. You notice that.`, { rx: /\b(?:won'?t happen|sorry|my bad|my fault|never again|understood|yes (?:coach|boss|mister))\b/i }],
  [`"It's my phone"`, { aura: 4, mgr: -6 }, -5, () => `[{coach}] "It is," says {coach}. "And the bench is mine." He says it quite gently, like somebody comparing shoes.`, { do: () => { S.bnch = prNow(); }, why: 'He says the bench is his', rx: /\b(?:my phone|my life|my business|free|whatever|so what|don'?t care)\b/i }],
  [`"Is any of it stopping me from playing?"`, { mgr: -1, aura: 3 }, 0, () => { const m = S.sm.slice(0, 4).filter(x => x.mi), r = m.length ? m.reduce((a, x) => a + x.r, 0) / m.length : 6.5; return r > 7 ? `He's got the numbers on another piece of paper. He looks at that one for longer.

[{coach}] "No," he says. "That's what annoys me."` : `He's got the numbers on another piece of paper. He turns that one round as well.

[{coach}] "Something is," says {coach}.`; }, { do: () => { const m = S.sm.slice(0, 4).filter(x => x.mi), r = m.length ? m.reduce((a, x) => a + x.r, 0) / m.length : 6.5; bump('mgr', r > 7 ? 4 : -4); }, rx: /\b(?:playing|on the pitch|goals?|numbers|stats|still (?:play|score))\b/i }],
  [`"Then make me run"`, { mgr: 7, fit: -9, team: 3 }, 5, () => `He looks at the clock. He looks at your shoes.

You run till your ears ring. He doesn't shout once. When you're bent over with your hands on your knees he puts a bottle of water down next to your foot. He's taken the top off.

[{coach}] "Now it's finished," says {coach}.`, { att: 'phy', why: 'You ran it off', rx: /\b(?:run|laps?|punish\w*|train|sprint)\b/i }]
]);

// ---------- the ones behind the goal ----------
SCN('st_fan', { n: 'A man with a thermos', bg: 'ultras', w: 'The gate, after training', c: () => !awayM?.() }, () => byS({
  out: `Three of them, at the gate. They haven't got masks on or flares or anything. The one in the middle's about sixty, and he's holding a thermos.

He knocks on your window with one knuckle, the way you'd knock on a bathroom door.

"We made a song," he says. "It's got four verses. Do we stop singing it?"`,
  fan: `Three of them, at the gate. The one in the middle's about sixty. He knocks on your window with one knuckle.

He's got his season tickets with him. All of them, in a cigar box. The oldest one's the colour of tea.

"Forty-one," he says. "I wanted you to see what forty-one looks like."`,
  _: `Three of them, at the gate, in the rain. The one in the middle's about sixty, with a thermos. He waits till your window's all the way down.

"“{pq}”," he says. He's learnt it by heart. He says it with no expression at all, like a man reading a parking ticket. "You're going to have to help me with that one."`
}), [
  [`Get out and stand in the rain with them`, { fans: 9, aura: 3 }, 0, () => `He pours you a cup. It isn't coffee.

You're there an hour. Nobody films it. He tells you about 1974, and a goalkeeper who had the flu. When you go, he puts his hand flat on the roof of your car, twice, and you can feel it in the seat.`, { do: () => { const Z = S.storm; if (Z) Z.h *= .5; aud('ultra', 16, 'You got out of the car and stood in the rain with them'); kn('kind', 'You stood in the rain at the gate for an hour with three supporters', { n: 9, r: .5, h: 24, g: 1 }); }, why: 'You got out of the car', rx: /\b(?:get out|stand|talk|listen|rain|sit|coffee|with them)\b/i }],
  [`"I was wrong. Tell them that from me."`, { fans: 5, aura: -1 }, 0, () => `"No," he says. "You tell them. Saturday. You know where we stand." He screws the lid back on. "Everybody knows where we stand."`, { do: () => { S.shv = S.shv || 0; later('st_fan2', 1); }, rx: /\b(?:wrong|sorry|apolog\w+|tell them)\b/i }],
  [`"I pay for my own mistakes. You pay for your ticket."`, { aura: 6, fans: -12 }, 0, () => `He nods slowly. He puts the lid back on the thermos, and it takes him a while, he's got something wrong with his thumb.

"All right," he says.

That's all. On Saturday there's a hole in the stand, the size of about four thousand people, for the first eleven minutes. Then they come in. They don't look at you.`, { do: () => aud('ultra', -16, 'What you said to them at the gate'), news: ['Eleven minutes', `They stayed outside for the first eleven minutes. Four thousand empty places, and on each of them a photocopy of one sentence.`], rx: /\b(?:ticket|my business|don'?t care|who are you|job)\b/i }],
  [`Wind the window up`, { fans: -8, mor: -2 }, 0, `He steps back so you don't go over his foot. In the mirror you can see him still standing there with the cup in his hand. He'd already poured it.`, { do: () => aud('ultra', -9, 'You wound the window up'), rx: /\b(?:window|drive|leave|ignore|go|nothing)\b/i }]
]);
SCN('st_fan2', { n: 'You know where we stand', bg: 'stands', w: 'Saturday, after the whistle', c: () => !S.ps }, `The others are going down the tunnel. You're not.

It's sixty metres to the fence behind the goal. It's longer than it looks from the middle. Halfway there it goes quiet, and you can hear your own studs.`, [
  [`Take the shirt off and give it to him`, { fans: 10, aura: 4 }, 0, `He's there, with the thermos. He holds it up by the shoulders to look at the size, like his wife's going to ask.

"It'll shrink," he says.

Then somebody starts the song. It's got four verses. You hadn't known it had four.`, { do: () => { aud('ultra', 18, 'You walked over to the fence'); const Z = S.storm; if (Z) Z.h *= .4; }, post: ['stands', 'Verse four.'] }],
  [`Say it into the megaphone`, { fans: 7, aura: 3 }, 0, `They hand you the megaphone. It smells of forty years of cigarettes.

"I was wrong," you say. It comes out like a train announcement. There's a second of nothing. Then a man right at the top shouts, "*What?*", and eleven thousand people fall about, and it's over. It's just over.`, { do: () => { aud('ultra', 14, 'You said it into the megaphone'); const Z = S.storm; if (Z) Z.h *= .4; } }],
  [`Stop at the edge of the box and clap`, { fans: 2 }, 0, `It's eighteen yards short. You can see them measure it.

They clap back. It's the kind of clapping you do for a waiter.`, 0]
]);

// ---------- the other lot ----------
SCN('st_riv', { n: 'Forty-one pizzas', bg: () => homeBG?.() || 'street', w: 'Your door, a quarter to nine', c: () => !!stZ().c }, () => tf(`The first one's a mistake, you think. The second one's got anchovies.

By nine there's a queue of scooters down to the corner, eleven of them, with their lights on. Forty-one pizzas. Somebody's paid for none of them. On every lid there's the same thing in marker pen: “{pq}”.

The boy at the front's about seventeen. He's from ${''}the wrong part of town, you can hear it. He's trying very hard not to laugh.`), [
  [`Pay, and ring every bell in the building`, { cash: -640, fans: 5, mor: 6, aura: 4 }, 0, `It costs six hundred and forty euros, and it's the best party that staircase has ever had. The woman from the ground floor hasn't spoken to anybody since the lift. She has three slices with ham.

{F1} films it. By midnight they're furious over there. They'd wanted you to be cold and cross.`, { do: () => { aud('online', 9, 'You fed the whole building with their pizzas'); aud('rival', -4); const Z = S.storm; if (Z) Z.h *= .7; }, post: ['party', 'Thank you for dinner. More cheese next time.'], rx: /\b(?:pay|eat|share|neighbou?rs?|party|feed)\b/i }],
  [`Send them on to their training ground`, { aura: 7, cash: -900, fans: 6 }, 0, () => `It takes one phone call and a bit extra for petrol. At half past nine, forty-one pizzas pull up at the gate of ${tname(stZ().c || rivalOf(S.club))}, with the scooters in a line, hooting.

You've written on the lids as well. Same words. Your handwriting's better.`, { do: () => { const c = stZ().c; aud('ultra', 10, 'Forty-one pizzas, return to sender'); aud('rival', 10, 'The pizzas'); if (c) feudUp(c, 9); acMany('riv', 2, { q: stZ().q, x: tname(c || 'them') }); }, news: ['RETURN TO SENDER', `Forty-one pizzas crossed the city twice last night. They were cold by the end. Nobody minded.`], rx: /\b(?:send|return|their|training ground|back to)\b/i }],
  [`"How much do they give you for this?"`, { mor: 3, aura: 2 }, 0, `"Two euros a drop," he says. He looks at his shoes. "I support them," he says. "Sorry."

"What's your name?" you say. He tells you. He asks if you'd sign his helmet. On the inside, so nobody sees.`, { do: () => { kn('kind', 'You signed the inside of a delivery boy\'s helmet, and he supports the other lot', { n: 3, r: .5, h: 20, g: 1 }); }, rx: /\b(?:how much|name|kid|boy|talk)\b/i }],
  [`Turn the lights off and lie on the floor`, { mor: -4, aura: -4 }, 0, `You lie on the kitchen floor in the dark. The bell goes for an hour and ten minutes. At some point you realise that you're hungry.`, { rx: /\b(?:ignore|lights?|hide|floor|nothing|wait)\b/i }]
]);

// ---------- the people who pay for your boots ----------
SCN('st_spo', { n: 'Brand values', bg: 'lawyer', w: 'A call with cameras on', c: () => (S.spon || []).length > 0 }, () => tf(`There's five of them, in one window, round one laptop. The woman in the middle's got a slide up. It says OUR VALUES. Underneath there's four words, and none of them's the one you used.

"First of all, we love the energy," she says, for {spb}. "We do. We *love* it." She presses a key. It's your post, very big. Somebody's put a pink circle round it. "It's just that our other ambassador's a bear."`), [
  [`"A bear"`, { aura: 3, mor: 2 }, 0, `"A cartoon bear," she says. "He's called Benny. He's very big in Austria."

There's a pause in which everybody in that window waits for you not to laugh. You nearly make it.

They keep you. They put it in writing that you and Benny won't be in the same picture.`, { do: () => { aud('brand', -3, 'You laughed about the bear'); fact(tf('{spb} have a clause that keeps you out of pictures with a cartoon bear called Benny')); }, rx: /\bbear|benny|what\b/i }],
  [`"I'll do two free shoots, and we forget it"`, { fit: -4 }, 0, `She looks at the others. The others look at the bear.

It's two days in a studio, holding a shoe like it's a baby bird. In one of the pictures you're really smiling. It's the one they don't use.`, { do: () => aud('brand', 11, 'Two free shoots'), rx: /\b(?:free|shoot|sorry|make it up|fix|forget)\b/i }],
  [`"Then sell shoes to people who swear. There's more of them."`, { aura: 6, fame: 2 }, 0, () => `It's quiet for a very long time. Somebody in the back row's writing something down.`, { roll: () => clamp(.3 + S.fame / 160, .3, .8), w: `On Monday there's a new slide. It says REAL. You get a bit more money, and a pair of boots with an asterisk on the tongue.`, wx: { do: () => { const s = S.spon?.[0]; if (s) s.w = Math.round(s.w * 1.3); aud('brand', 9, 'They made a boot out of it'); } }, l: `On Monday there's an email. It's got the word "journey" in it. It isn't your journey any more.`, lx: { do: () => { if (S.spon?.length) S.spon.shift(); aud('brand', -10, 'You lost one of them'); } }, rx: /\b(?:swear|real|more of them|sell|young)\b/i }],
  [`"Take your logo off me, then"`, { aura: 5, mor: 1 }, 0, `She'd had a slide for that as well. She'd really hoped not to need it.`, { do: () => { if (S.spon?.length) S.spon.shift(); aud('brand', -12, 'You walked out on a sponsor'); aud('ultra', 4); }, why: 'You dropped a sponsor', rx: /\b(?:logo|quit|done|leave|cancel|bye|drop)\b/i }]
]);

// ---------- the one you named ----------
SCN('st_mate', { n: 'Three pegs down', bg: 'dressing', w: 'The dressing room, ten to ten', c: () => !!stZ().who }, () => tf(`They've all found something to do with their laces.

${sn(stZ().who || S.pals[0])} isn't doing his laces. He's sitting under his peg with his hands on his knees and his phone face up next to him. It's your post. He's turned the brightness all the way up.

[${sn(stZ().who || S.pals[0])}] "Is it about Tuesday?" he says.`), [
  [`"Yeah. It's about Tuesday."`, { team: 5, mgr: 2 }, 0, `So you talk about Tuesday. It takes four minutes. It was about a pass, and who should've been where, and it turns out you were both right about different halves of it.

Somebody throws a sock. It's all right. There's a noise a dressing room makes when it's all right again.`, { do: () => { const Z = S.storm; if (Z) Z.h *= .6; aud('boss', 3); }, rx: /\b(?:yes|yeah|tuesday|pass|talk|training)\b/i }],
  [`"I was angry. It wasn't for you to read like that."`, { team: 8, aura: -1 }, 0, `He turns the phone over.

He doesn't say it's fine. He says you're on his side in the rondo. From him, that's a whole letter.`, { do: () => { const Z = S.storm; if (Z) { Z.h *= .5; if (Z.key) pDel(Z.key, 1); } }, rx: /\b(?:sorry|angry|wrong|my bad|my fault|apolog\w+)\b/i }],
  [`"Read it again. I meant it."`, { team: -10, aura: 5, mgr: -4 }, 0, `He stands up. He's not going to do anything. He just wants to be standing up.

[{coach}] "Out," says {coach}, from the door. "Both of you. Two balls. One goal. Don't come back in till one of you's laughing."

It takes an hour and three quarters.`, { do: () => { const Z = S.storm; if (Z) Z.h = Math.min(100, Z.h + 8); }, att: 'sho', rx: /\b(?:meant it|again|true|so what|facts?)\b/i }]
]);

// ---------- when it isn't funny ----------
SCN('st_sad', { n: "Somebody's at the door", bg: () => homeBG?.() || 'bedroom', w: 'That same night', auto: 0 }, () => tf(`You've put the phone in a drawer. It's still talking in there.

Then it's the door. ${crewN() ? `It's {f1}, with a bag from the all-night place, and wet hair. {F1s} didn't ring first. {F1s} never rings first when it's real.

[{f1}] "I read it," says {f1}. "I'm not going to make you talk. I got the good chips."` : `It's the old woman from the ground floor, in a dressing gown, with a pan.

"I don't have the internet," she says. "But I've got ears. You've been walking up and down since eleven."`}`), [
  [`Say it out loud`, { mor: 9 }, 6, `It doesn't come out in the right order. It takes till two.

Nothing's different after it. The things are all still there. But they're out on the table now, next to the crumbs, and they're smaller than they were in the dark.`, { do: () => { const Z = S.storm; if (Z) { Z.h *= .4; Z.res = 'sry'; } aud('casual', 4, 'You said when it was bad'); fact('You said out loud that it was a bad week, and somebody stayed till two'); }, rx: /\b(?:talk|tell|say|tired|alone|sad|cry|out loud|truth)\b/i }],
  [`"Just sit here for a bit"`, { mor: 6, fit: 3 }, 5, `So you sit. There's a film on with the sound off. A man's looking for a horse.

You fall asleep before he finds it. In the morning there's a blanket on you that you don't own.`, { do: () => { const Z = S.storm; if (Z) Z.h *= .5; }, rx: /\b(?:sit|stay|film|tv|quiet|nothing|eat|chips)\b/i }],
  [`Ask the club for somebody to talk to`, { mor: 8, mgr: 2 }, 3, `It's one phone call. You'd thought there'd be a form.

She's got a room at the end of the corridor with two chairs and a plant, and it turns out that half the building knows where it is. {ground} holds the door for you on your way out. He's early for his.`, { do: () => { S.shrink = 1; const Z = S.storm; if (Z) Z.h *= .5; fact('You talk to the club psychologist on Wednesdays. So does the head groundsman.'); }, rx: /\b(?:help|doctor|therapist|psycholog\w*|professional|club|somebody to talk)\b/i }],
  [`"I'm fine"`, { mor: -3 }, -2, () => crewN() ? tf(`{F1s} looks at you. {F1s} looks at the drawer.

[{f1}] "Okay," says {f1}. And {f1s} puts the bag down in the kitchen anyway, and sits on the stairs outside for a bit, where {f1s} thinks you can't hear.`) : `She looks at you. She looks at the drawer.

"Okay," she says. And she leaves the pan on the floor inside the door, and sits on the stairs outside for a bit, where she thinks you can't hear her.`, { do: () => later('st_sad2', 2), rx: /\b(?:fine|ok(?:ay)?|good|leave me|go home|nothing)\b/i }]
]);
TK.Vet = () => vet();
SCN('st_sad2', { n: 'Still fine', bg: 'carpark', w: 'The car park, after training' }, () => tf(`Everybody's gone. You've been sitting in the car with the engine off for twenty-five minutes. You didn't decide to.

There's a knock. It's {kit}, the kit man, with a bag of shirts.

[{kit}] "I had a fella here once who was fine," he says. "Eleven months, he was fine." He puts the bag down. "Move over."`), [
  [`Move over`, { mor: 9 }, 0, `He doesn't say anything clever. He talks about washing powder for a bit. Then he stops talking, and you start.`, { do: () => fact('You sat in the car with {kit} the kit man, and in the end you said it'.replace('{kit}', TK.kit())) }],
  [`"Who was it?"`, { mor: 5 }, 0, `[{kit}] "Me," he says.`, 0]
]);

// ---------- it's on a T-shirt ----------
SCN('st_shirt', { n: 'Fifteen euros', bg: 'street', w: 'Outside the ground, a week and a half later', c: () => !!stZ().q && stZ().k !== 'sad' }, () => tf(`He's got a blanket on the pavement, by the metro. Scarves. Lighters. And shirts: black ones, white letters.

“{pq}”

It's got your number on the back. He's spelt everything right. There's a line of people, and none of them's looked up yet.

"Fifteen," says the man. "Two for twenty-five." Then he looks up.`), [
  [`Buy one. Wear it in the tunnel on Saturday.`, { aura: 9, fame: 4, mgr: -4, cash: -15 }, 0, `The camera finds you by the third step. You don't look at it. You just happen to have your jacket open.

By full time the man with the blanket's got no shirts left, and you've got a letter from the league.`, { do: () => { aud('online', 10, 'You wore your own sentence in the tunnel'); aud('ultra', 8); aud('boss', -7); const Z = S.storm; if (Z) Z.h = Math.min(100, Z.h + 14); act('shirt', 'You wore your own words in the tunnel'); }, post: ['walk', 'Size L.'], why: 'You wore it in the tunnel', rx: /\b(?:buy|wear|one|tunnel|want)\b/i }],
  [`"Give me half and I'll sign them"`, { cash: 1400, aura: 4, mor: 4 }, 0, `He thinks about it for as long as it takes to say "yes".

You sit on the kerb for forty minutes with a marker pen. A girl of about six asks if you're the man from the shirt. You say you are. She says it's a bad word. You say you know.`, { do: () => { aud('casual', 5, 'You sat on the kerb and signed them'); fact('A man with a blanket by the metro sells shirts with your sentence on them, and you get half'); }, rx: /\b(?:half|sign|deal|cut|split|percent)\b/i }],
  [`"Does it come in children's sizes?"`, { mor: 4, fans: 3 }, 0, `"With *that* on it?" he says.

He's shocked. He's really shocked. He looks at you like you're the one with the blanket.`, { rx: /\b(?:size|kids?|child\w*|small)\b/i }],
  [`Ring the club's lawyer`, { aura: -4, fans: -4 }, 0, `Two men in jackets come and roll up the blanket with everything in it. He doesn't argue. He asks if he can keep one.

On Saturday there's four blankets.`, { do: () => aud('ultra', -5, 'You sent the lawyers after a man with a blanket'), rx: /\b(?:lawyer|police|stop|sue|legal|close)\b/i }]
]);

// ---------- and then somebody asks ----------
const stK = (...k) => () => { const z = stoN(10); return !!z && k.includes(z.k) && !!z.q; };
Object.assign(PRTOP, { st: [`{Offi1} walks in front of you, not next to you. It's never good when she walks in front. "One question about it," she tells the room. Forty hands go up. They've all got the same question.`, `They've put it on the screen behind you. Your own sentence, two metres high. You've got to sit under it.`, `It's full. There's a man in here from a cooking programme.`], fm: [`They're not here about the league. You can tell because they've brought photographers.`, `There's a chair missing. Somebody's standing on it to film you coming in.`] });
Object.assign(PRTI, { st: 'About what you wrote', fm: 'They want to know how' }); Object.assign(PRQN, { st: 3, fm: 2 });
PQ('st1', 'st', 'r_old', stK('sw', 'riv', 'goat', 'hat', 'per', 'flex', 'cry', 'nay'), () => `“${TK.pq()}”. You wrote that ${S.storm ? 'on ' + (act0().find(a => a.k === 'post')?.w || 'Tuesday') : 'this week'}. Would you write it again?`, [
  [`"With better spelling"`, { aura: 5, fans: 4 }, `It gets a laugh out of row two. Row one doesn't laugh. Row one writes down *with better spelling*.`, `"With better spelling"`, { h: 1 }], [`"No. I'd have gone to bed."`, { mgr: 4, fans: 3, aura: 1 }, `{Offi1} lets go of the back of the chair. You hadn't noticed she was holding it.`, `"I'd have gone to bed"`], [`"I'd write it on the wall behind you"`, { aura: 7, mgr: -5, fans: 2, fame: 2 }, `He turns round to look at the wall. It's quite a nice wall.`, [`"I'd write it on the wall"`, () => `NO REGRETS`], { h: 3 }]
]);
PQ('st2', 'st', 'tab', stK('sw', 'riv', 'coa', 'clb', 'mat', 'fan', 'per', 'pty', 'cry', 'hot'), () => `It was twenty to two in the morning. Were you alone?`, [
  [`"Me and my thumb"`, { aura: 3, fans: 3, mor: 1 }, `"Which one?" says {tab1}. She really wants to know which one.`, [`"Me and my thumb"`, 'THE THUMB SPEAKS']], [`"Were you? You were awake as well."`, { aura: 6, fans: 4 }, `The whole room says "ooh". She doesn't mind. She's writing down that the whole room said "ooh".`, [`"You were awake as well"`, 'WHO WAS WITH HIM?'], { h: 1 }], [`"I'm not talking about my nights"`, { aura: 1, fans: -1 }, `"Nights," writes {tab1}. She puts a line under the *s*.`, ['No comment on his nights', () => `NIGHTS. PLURAL`], { h: 1 }]
]);
PQ('st3', 'st', 'r_club', stK('out', 'stay', 'clb'), () => `The supporters would love to hear it from you: are you happy here?`, [
  [`"I'm happy here"`, { fans: 7, mgr: 3 }, `{Carm} beams. It goes on the website in nine seconds. It'd been on the website for an hour already.`, `"I'm happy here"`, { do: () => { aud('ultra', 8, 'You said you were happy here'); const Z = S.storm; if (Z) Z.h *= .7; } }], [`"Ask me when the window's shut"`, { aura: 4, fans: -8, fame: 3 }, `The smile stays where it is. Everything behind it gets up and leaves.`, [`"Ask me when the window's shut"`, 'THE DOOR IS OPEN'], { h: 3, do: () => aud('ultra', -9, "You wouldn't say you were happy") }], [`"Who wrote that question?"`, { aura: 4, mor: 1 }, `She turns the card over to look. {Offi1}'s studying the ceiling.`, [`"Who wrote that question?"`, 'WHO WROTE IT?'], { h: 1 }]
]);
TK.Carm = () => npc('r_club').n.split(' ')[0];
PQ('st4', 'st', 'r_old', stK('coa', 'apa'), () => `Has ${S.mgr.n} read it?`, [
  [`"He read it to me. Slowly."`, { mgr: 4, fans: 3 }, `The old man nearly smiles. It gets as far as one side.`, `"He read it to me. Slowly."`, { do: () => { const Z = S.storm; if (Z) Z.h *= .7; } }], [`"He picks the team. I pick my words."`, { aura: 5, mgr: -4 }, `"Not very well," says somebody. "Neither of you."`, [`"He picks the team, I pick my words"`, () => `${last()} v THE BOSS, ROUND 2`], { h: 2 }], [`"We've spoken. It's in there and it's staying in there."`, { mgr: 5, team: 3 }, `He puts his pencil behind his ear. He's not going to get more than that, and he knows good carpentry when he sees it.`, `"It stays in there"`]
]);
PQ('st5', 'st', 'r_num', stK('vow', 'goat'), () => `You wrote it down. Do you know how often that works?`, [
  [`"Once is enough"`, { aura: 6, fans: 4 }, `"Twenty-one per cent," he says. "Once," you say.`, `"Once is enough"`, { vow: 'goal', h: 1 }], [`"No, and don't tell me"`, { fans: 3, mor: 2 }, `He'd got the number ready. He closes the laptop on it, gently, like it's asleep.`, `"Don't tell me"`], [`"Do you know how often I do?"`, { aura: 7, team: -2 }, `He does, as it happens. He turns the screen round. You'd both thought it would be higher.`, [`"Do you know how often I do?"`, 'MAN v MACHINE'], { h: 1 }]
]);
PQ('st6', 'st', 'tab', stK('flex', 'pty', 'hot', 'leak'), () => `There's children with your name on their backs. What do you say to them?`, [
  [`"Go to bed"`, { aura: 4, fans: 5, mor: 1 }, `It's the first time you've seen {tab1} laugh. She's got a gap in her teeth. She covers it up straight away.`, [`"Go to bed"`, 'GO TO BED, SAYS NIGHT OWL']], [`"That I'm {age}, and I get things wrong"`, { fans: 6, mgr: 3, aura: -1 }, `Nobody's got a follow-up for that. You can see them looking for one.`, `"I get things wrong"`, { do: () => { const Z = S.storm; if (Z) Z.h *= .6; } }], [`"Ask their parents what they were doing at my age"`, { aura: 5, fans: 1, fame: 1 }, `There's a silence with a lot of people in it remembering something.`, [`"Ask their parents"`, 'BLAMES THE PARENTS'], { h: 2 }]
]);
PQ('st7', 'st', 'r_riv', () => { const z = stoN(10); return !!z && z.k === 'riv' && !!z.c; }, () => `Do you want to say it to their faces? I'm from there.`, [
  [`"I'll say it with my left foot"`, { aura: 6, fans: 7 }, `He writes it down in capitals. He's pressing so hard that the pencil goes.`, [`"I'll say it with my left foot"`, () => `BRING IT`], { fd: 8, h: 2 }], [`"It was a joke. You've got jokes over there, haven't you?"`, { fans: 4, aura: 3 }, `"We've got one," he says. "You've just told it."`, `"You've got jokes over there, haven't you?"`, { fd: 4, h: 1 }], [`"No. I'll see them in the spring."`, { aura: 3, mgr: 3 }, `He looks almost sad. He'd brought a second pencil.`, `"I'll see them in the spring"`]
]);
PQ('st8', 'st', 'r_far', stK('sad'), () => `How are you?`, [
  [`"Better. Thank you for asking it like that."`, { mor: 5, fans: 6 }, `She doesn't write anything down. She closes the notebook with the pen inside it.`, `"Better"`, { do: () => { const Z = S.storm; if (Z) Z.h *= .5; } }], [`"Some days"`, { mor: 3, fans: 5 }, `Somebody at the back nods, a big man with a tripod. He nods for quite a while.`, `"Some days"`], [`"Can we do football?"`, { mor: 1 }, `"We can do football," she says. And you do football.`, 0]
]);
PQ('st9', 'st', 'r_old', stK('ref'), () => `It'll cost you. Was it worth the money?`, [
  [`"Tell me how much, and I'll tell you"`, { aura: 5, fans: 5, cash: -8e3 }, `"Eight thousand," he says. You think about it. "Yes," you say. {Offi1} lies down on the inside. You can see it happen.`, [`"Yes"`, 'WORTH EVERY CENT'], { h: 1 }], [`"He's got a hard job"`, { mgr: 5, aura: -1 }, `You say it with your teeth together. It's a good sentence. It's got no fingerprints on it.`, `"He's got a hard job"`], [`"Ask his optician"`, { aura: 5, fans: 6, cash: -14e3 }, `That one gets its own invoice.`, [`"Ask his optician"`, 'SPECSGATE'], { h: 2 }]
]);
// When you can't stop scoring, they want to know how. Everybody wants to know how.
const prFm = () => { const L = S.sm.filter(m => m.mi > 15).slice(0, 5); return L.reduce((a, m) => a + m.g * 1.2 + m.as * .7 + Math.max(0, m.r - 7) * .8, 0); };
PQ('fm1', 'fm', 'r_old', p => p.g > 0, () => { const g = S.sm.filter(m => m.mi).slice(0, 5).reduce((a, m) => a + m.g, 0); return `${cap1(NWDS[g] || g)} in five. What have you changed?`; }, [
  [`"My mattress"`, { mor: 3, fans: 4 }, `It's a joke. By Thursday a mattress company's written to you. By Friday it's written again.`, `"My mattress"`, { do: () => aud('brand', 3, 'A mattress company has written to you') }], [`"Nothing. That's the secret."`, { mgr: 3, aura: 3 }, `He underlines *nothing*. He's got very little space left in that notebook, and he gives it a whole line.`, `"Nothing"`], [`"They've stopped passing it behind me"`, { aura: 4, team: -4, fans: 1 }, `Two of them are listening in the corridor. You can hear one of them stop chewing.`, [`"They've stopped passing it behind me"`, () => `BLAMES HIS TEAM-MATES`], { h: 2 }]
]);
PQ('fm2', 'fm', 'r_far', p => p.r > 7.2, () => `They stopped the traffic for it back home. Did you know that?`, [
  [`"Who's 'they'?"`, { mor: 4, fans: 4 }, `She's got it on her phone. It's a bus, and the driver's standing on the step with both arms up, and behind him there's eleven cars, and nobody's hooting.`, `They stopped the traffic`], [`"Tell them to go home, it's a school night"`, { fans: 6, aura: 2 }, `She writes it down in the other language. It's longer in the other language.`, `"It's a school night"`], [`"I'd have stopped it myself"`, { aura: 4 }, `She laughs. "I'll tell them," she says.`, `"I'd have stopped it myself"`]
]);
PQ('fm3', 'fm', 'r_num', () => sum('g') > 3, () => `At this rate you finish on ${Math.round(sum('g') / Math.max(1, sum('ap')) * 48)}. Do you count them?`, [
  [`"Somebody else does it for me. It's you."`, { fans: 3, aura: 3 }, `He goes a bit pink. He'd never thought of it as *for* you.`, `"Somebody else counts them"`], [`"Every one"`, { aura: 5, team: -2 }, `"Which was the best?" he says. "The next one," you say, and there's a groan from the whole room, a happy one. It's such an old line. You'd always wanted to use it.`, `"Every one"`], [`"At this rate I'll need a longer bath"`, { fans: 3, mor: 2 }, `He types *bath*. He looks at it. He puts a question mark after it.`, 0]
]);
PQ('fm4', 'fm', 'tab', () => S.fame > 40, () => `There's a queue of clubs. Which of them has the nicest weather?`, [
  [`"I've got an umbrella and a contract"`, { fans: 6, mgr: 3 }, `{Tab1} writes down *umbrella*. She'll do something terrible with that.`, [`"I've got an umbrella and a contract"`, 'RAIN CHECK']], [`"You'd have to ask my agent about the weather"`, { aura: 3, fans: -4, fame: 2 }, `Forty people hear the same thing in it. It isn't about the weather.`, [`"Ask my agent about the weather"`, 'SUNNY SPELLS'], { h: 2 }], [`"It's nice here on Saturdays"`, { fans: 5 }, `It's a good answer. {Offi1} mouths "thank you".`, `"It's nice here on Saturdays"`]
]);
