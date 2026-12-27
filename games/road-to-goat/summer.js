// Road to GOAT: the scenes of the first summer, and the shorter ones of every summer after it. Written with SCN in pre.js.
// {word} is filled in from your life, see TK in pre.js. Nobody here says where you come from unless you did.
const byT = (o, d) => { const k = prof().tr?.find(t => t in o); return k ? o[k] : d; }, byL = (o, d) => { const k = (prof().li || []).find(t => t in o && (!LFE[t][2] || adult())); return k ? o[k] : d; }, bySit = (o, d = '') => o[prof().sit || 'signing'] ?? d;
const bag = (n, d) => () => { S.things = [{ n, d }, ...(S.things || []).filter(x => x.n !== n)].slice(0, 4); }, vow = k => () => { S.vow = { k, w: bfC().id, y: S.y }; }, conUp = o => () => { Object.assign(S.con, typeof o === 'function' ? o() : o); }, luck = (p, a, b) => () => { S.dl = chance(p) ? 1 : 0; val(S.dl ? a : b); }, lk2 = (a, b) => () => val(S.dl ? a : b);
const r1 = x => Math.round(x * 10) / 10, gkp = () => S.p.pos === 'GK', dfp = () => /CB|FB|DM/.test(S.p.pos);

// ---------- the last night ----------
const LEAVE1 = `In the morning nobody makes a speech. Your mother irons a shirt you are not going to wear. {way} is late, then it is there, and {bf} carries the bag as far as the door and will not put it down until you take it out of {bfp} hand.

[{bf}] "Go on. You are making it weird."

You find a seat on the left, because that is the side with the street on it. {st} goes past at the speed it always went past. It has no idea.`;
const VOW1 = [
  ['"My first goal is yours. I will point at the camera."', { mor: 3, aura: 2 }, 7, `{Bfs} holds out one finger, the small one, like you are both seven.

[{bf}] "Point properly. Not one of those little ones. I want my aunt to see it."

` + LEAVE1, { do: vow('goal'), fact: 'You promised {bf} your first goal', why: 'You said it out loud, so now it is real' }],
  ['"Every free day I get, I am on that road back here."', { mor: 4 }, 6, `[{bf}] "Every free day," {bfs} says. "You will have eleven a year and you will sleep through nine."

{Bfs} bumps your shoulder with {bfp} shoulder. It stays there.

[{bf}] "Two, then. Give me two."

` + LEAVE1, { do: vow('home'), fact: 'You promised {bf} to come home when you can', why: 'Two days a year. You can do two' }],
  ['"When I have my own place, there is a room in it with your name on."', { mor: 3 }, 8, `{Bfs} laughs, and then {bfs} does not.

[{bf}] "Do not say that if you are only saying it."

You say you are not only saying it. {Bfs} picks a stone out of {bfp} shoe for a long time.

` + LEAVE1, { do: vow('room'), fact: 'You promised {bf} a room in your first own place', why: 'Somebody is coming with you, later' }],
  [() => byT({ myst: 'Say nothing. Pass the ball', shy: 'Say nothing. Pass the ball', cocky: '"I promise you will be sick of my face by Christmas"', funny: '"I promise to get tickets. Bad ones. Behind a pillar"' }, '"I am not promising anything. I would hate to break it"'), { aura: 2, mor: 1 }, 3, `{Bfs} looks at you for a second, and then {bfs} nods, slowly, as if you had said something much longer.

[{bf}] "Good," {bfs} says. "That is how I know it is still you."

You play until the light goes and then a bit longer, by sound.

` + LEAVE1, { why: 'You left without owing anybody anything' }]
], COURT1 = `Later the two of you walk down to {crt}, because that is where you always end up. One light works. {bf} is on the wall with {bfp} feet hanging.

[{bf}] "So this is it. You go tomorrow and you come back as a poster." {Bfs} rolls the ball at you with {bfp} heel. "Promise me something. Anything. I collect them."`;
SCN('p_last', { n: 'The last night', who: () => bfC().id, bg: 'kitchen', w: 'Saturday night, {home}' }, () => `The suitcase is open on your bed. Your mother has taken three things out of it and put four others in. The window is up, and {home} comes in without knocking: {snd}.

[Mom] "I made {food}. You will sit down and eat it like a person, {dear}, and tomorrow you can go and be whatever it is they want."

{bf} is sitting on the kitchen counter, where nobody is allowed to sit, eating out of the pan. The radio plays {mus}.

${bySit({ academy: 'You have been going to {club} since your shirt came down to your knees. On Monday you go in through the other door, the one with the glass.', signing: 'On Monday you sign for {club}. They have already taken the photo. You blinked in all of them except one, and in that one you look furious.', trial: 'The letter from {club} is on the fridge under a magnet shaped like a lemon. It says "trial" twice, in bold. Five weeks. Nobody in the house has said the word out loud.', loan: 'On Monday you belong to {club} for a season. The paper from {par} calls it a temporary move, the way people talk about rain.', comeback: 'On Monday you go back to {club}, on both legs. Your mother has not mentioned the knee all day. She has only looked at it eleven times.' })}

There is room for one more thing in the bag.`, [
  ['The ball from {crt}, flat, with half the skin gone', { mor: 3 }, 3, [`You let the last air out of it with your thumb and it folds up like a hat. {bf} stops chewing.

[{bf}] "You are taking the ball. What are we supposed to play with, your picture?"

[Mom] "It smells," she says. She gives you a bag to put it in, and then a second bag for the first bag.

` + COURT1, VOW1], { do: bag('The flat ball', 'From home. Half the skin is gone. It goes on the shelf above every bed you sleep in') }],
  ['The photo off the fridge', { mor: 4 }, 2, [`It is the four of you on a beach, squinting. Your thumb is over a corner of it because you took it yourself. There is a pale square left on the fridge door where it used to be.

[Mom] "Leave the magnet," she says. Then she goes and does something at the sink with the tap running and nothing in it.

` + COURT1, VOW1], { do: bag('The photo off the fridge', 'Four people squinting on a beach. There is a pale square on a fridge door where it used to hang') }],
  [() => byL({ faith: 'The prayer card from the drawer with the candles', music: 'The headphones with one good ear', style: 'The good shoes. You never know', lux: 'The thin gold chain your grandmother left' }, 'The boots from last season, with the toe taped up'), { aura: 2, mor: 2 }, 2, [() => byL({ faith: `It has been folded in four so many times that it opens by itself. Your mother sees you do it. She does not say anything, she only fixes your collar, although you are wearing a T-shirt.`, music: `You wind the cable round your hand the way you have done it a thousand times. {bf} holds out a palm for them, listens on the bad side, and gives them back with great respect.`, style: `[{bf}] "Where exactly are you going to wear those?"\n\nYou say you will find somewhere. {Bfs} takes one, breathes on it, and polishes it on your curtain.`, lux: `It is thin enough to lose in one hand. Your mother does the clasp for you, at the back, and then she keeps her two hands on your neck a bit longer than a clasp needs.` }, `The tape is black, three layers. Every goal you scored in the spring went through that tape.\n\n[{bf}] "Those have seen things," {bfs} says.`) + '\n\n' + COURT1, VOW1], { do: () => byL({ faith: bag('A small prayer card', 'Folded in four. It opens by itself'), music: bag('Headphones with one good ear', 'You have never fixed them'), style: bag('The good shoes', 'Polished on a curtain by an expert'), lux: bag('A thin gold chain', 'Your grandmother’s. It goes under the shirt') }, bag('The taped boots', 'Black tape, three layers, every goal of the spring'))() }],
  [() => byT({ cocky: 'Nothing. Leave the space for the first trophy', humble: 'Nothing. Give {bf} the good jacket instead' }, 'Nothing. Zip it and sit on it'), { aura: 3 }, 1, [() => byT({ cocky: `[{bf}] "For the first WHAT?"\n\nYou say it again. {Bfs} looks at your mother. Your mother looks at the ceiling, where she keeps her patience.\n\n[Mom] "It can hold socks until then."`, humble: `{bf} says no three times and has it on by the second one. It is too long in the arms. {Bfs} walks up and down the hallway in it like a man who owns a hallway.` }, `It takes two of you. {bf} jumps on it from the bed and it closes with a sound like an animal giving up.`) + '\n\n' + COURT1, VOW1]]
]);

// ---------- the table ----------
const SIGN1 = `The pen is heavier than it needs to be. You sign four times, and by the third one your name has stopped looking like a word. Somebody opens a door, somebody takes a photo, and {dir} shakes your hand with both of {dirp}.

[{dir}] "Welcome to {club}. Lunch is until two. Do not take the last yoghurt, it belongs to a defender."`, dealR = (l = 0) => [
  ['Say nothing. Look at the paper until somebody else talks', { aura: 3 }, 0, lk2(`One second. Two. Somewhere a fridge hums. By nine {dir} is scratching the back of his neck, and by fourteen he pulls the paper back and crosses the number out himself.

[{dir}] "I hate it when they do that," he says to nobody.

It is {wage} a week now. ` + SIGN1, `One second. Two. By fourteen you notice that {dir} is enjoying it. He has done this for thirty years and he is better at being quiet than you are.

[{dir}] "Good try," he says, and he means it kindly. ` + SIGN1), { do: luck(.55, conUp(() => ({ w: r1(S.con.w * 1.2) })), 0), why: 'You let the silence do the talking' }],
  ['"Fine. But I will be back in this chair in a year."', { mgr: 2, aura: 2 }, 0, `[{dir}] "I hope so," he says. "It is much more expensive to be right about somebody. I like it when it happens."

He writes something in the margin, very small: a clause, one line, a talk every June. ` + SIGN1, { do: conUp(() => ({ w: r1(S.con.w * 1.04), to: Math.max(S.con.to, S.y + 3) })), fact: 'You told {dir} you would be back in his chair in a year', why: 'You left the door open' }],
  ['Stand up and put your jacket on', { aura: 4, mgr: -2 }, 0, lk2(`You are at the door with your hand on it when the chair scrapes behind you.

[{dir}] "Sit down. Sit down, please. You are making the plant nervous."

The new number is {wage} a week. He slides it across with one finger, as if it were hot. ` + SIGN1, `You are at the door with your hand on it. Nobody says anything. You look at the handle. It is a nice handle.

[{dir}] "It opens inwards," he says.

You come back and sit down, and to his credit he acts as if you had only gone to look at the view. ` + SIGN1), { do: luck(.42, conUp(() => ({ w: r1(S.con.w * 1.35) })), 0), why: 'You found out where the limit is' }]
];
TK.dirp = () => 'his';
SCN('p_deal', { n: 'The table', who: 'agent', bg: 'press', w: 'Monday 13 July, {city}' }, () => `A room with no windows and a very good carpet. On the wall there are eleven photos of people signing things. {dir} has taken his watch off and put it next to the paper, which is either politeness or a stopwatch.

${prof().agk === 'self' ? `He looks at the door behind you and waits. Then he understands that nobody else is coming through it.

[{dir}] "You came alone," he says. "That happens to me about once every ten years."` : prof().agk === 'fam' ? `{agent}, your {agr}, is wearing the suit from the wedding. There is a folder, and in the folder there is another folder, and everything has been underlined.

[{agent}] "We have some questions," {agent} says. "Forty-one."` : `{agent} lays two phones on the table, screens down, thinks about it, and adds a third.

[{agent}] "Lovely carpet," {agent} says. It sounds like a threat.`}${adult() ? '' : `

Your mother is here too. You are {age}, so the law wants a grown-up’s name under yours. She has brought her own pen from home, in case theirs is a trick.`}

[{dir}] "{wage} a week, until {to}. ${bySit({ loan: '{par} pay the other half and send their love. ', academy: 'It is four times what the academy paid you, if you count the sandwiches. ', comeback: 'We kept the number where it was before the knee. Not everybody in the building wanted that. ' }, 'It is a good paper. ')}You can sign it now and be at lunch by one. Or you can say something first."`, [
  ['Ask for more money', { mgr: -1 }, 2, [`You say a number. It comes out higher than you had planned, and once it is out there it just sits on the table between you.

{dir} does not laugh. He writes, turns the paper round, and pushes it back. It is a little better than before and a lot less than you said.`, dealR()], { do: conUp(() => ({ w: r1(S.con.w * 1.08) })) }],
  ['Ask for minutes, in writing', { mgr: 1, aura: 1 }, 1, [`[{dir}] "Minutes," he says. He puts the pen down. "Everybody asks me for money. Money I can write down. For minutes I have to walk down the corridor and talk to {coach}, and he will be eating."

He does walk down the corridor. He is gone for six minutes. When he comes back there is a new line on the paper, in handwriting that is not his: a place in the squad for every match you are fit for, if preseason goes well.`, dealR()], { do: conUp(() => ({ mn: 1, role: S.con.role === 'Prospect' ? 'Rotation' : S.con.role })), fact: 'Your contract says a place in the squad for every match you are fit for' }],
  [() => gkp() ? 'Ask for a bonus for every clean sheet' : dfp() ? 'Ask for a bonus for every goal. Nobody expects it from your position' : 'Ask for a bonus for every goal', { aura: 2 }, 1, [`[{dir}] "So you pay yourself," he says. He likes it. You can see that he likes it, and that he is annoyed about it.

He taps on a calculator with big buttons for a while. {gb} a time. Then he looks at your name at the top of the page, and taps a bit more, and sighs.`, dealR()], { do: conUp(() => ({ [gkp() ? 'csb' : 'gb']: Math.max(1, r1(S.con.w * .16)) })), why: 'Now every one of them pays' }],
  ['Sign it. You would have paid them', { mgr: 4, team: 1 }, 1, `You have the pen in your hand before he has finished the sentence.

[{dir}] "You did not read page four," he says.

You ask what is on page four.

[{dir}] "Nothing. I put it in to see who reads." ` + SIGN1, { why: 'You were at lunch by one' }]
]);
TK.gb = () => money((S.con.gb || S.con.csb || 1) * 1e3);

// ---------- the trial ----------
SCN('p_trial', { n: 'Five weeks', who: '', bg: 'papers', w: 'Monday 13 July, {city}' }, `They give you a training top without a number on it. Four of you got one. You sit on a bench outside an office, four pairs of clean boots in a row, and nobody looks at anybody.

The one on your left has a plaster on his thumb and is reading the fire instructions for the second time. He holds out the other hand without turning his head.

[{room}] "{room}. We share a room, I saw the list. I talk in my sleep. I am told it is mostly about pizza."

The door opens. {dir} has four folders and one chair.

[{dir}] "Five weeks. You train with them, you eat with them, you travel with them. On the twelfth of August {coach} tells me yes or no, and I tell you. Sometimes it is four times no." He looks along the bench. "Questions?"`, [
  ['"What did the last one who got a yes do?"', { mgr: 3 }, 0, `{dir} thinks about it. It is clearly not the question he had an answer ready for.

[{dir}] "He carried the goals," he says in the end. "Every day, after training, the small goals, back to the shed. Nobody asked him to. I do not think that is why. But I remember it."

By evening three of the four of you have offered to carry the goals. You did it without offering.`, { fact: 'The last trialist who got a contract carried the small goals back every day', why: 'You asked the only useful question' }],
  ['"Which of us do you think it is?"', { aura: 5, team: -1 }, 0, `Somebody breathes in. {room} covers his face with the fire instructions.

{dir} looks at you over his glasses for quite a long time.

[{dir}] "This morning? None of you," he says. "But now I know one name without looking at the folder. We will see if that is good."`, { why: 'He knows your name now' }],
  [() => byT({ shy: 'Shake your head, and shake hands with the other three', humble: 'No questions. Shake hands with the other three' }, 'No questions. Learn the names of the other three'), { team: 4, mor: 2 }, 0, `You go along the bench. A left-back from the north with a tattoo of his own dog. A midfielder who has been released by five clubs and has the scarves. And {room}, who shakes your hand again, because he liked it.

[{room}] "You know they are only taking one," he says quietly.

You say you know. He nods. He gives you half of a banana, and that is how that starts.`, { why: 'Four in a row on a bench, and you know all the names' }]
]);

// ---------- in front of the whole stadium ----------
SCN('p_show', { n: 'The presentation', who: '', bg: 'crowd', w: 'Monday evening, the stadium' }, `They have opened one stand, and then a second one, and now they are opening the third. For somebody walking out in a shirt with the price still inside it.

In the tunnel a man with a headset counts down from ten on his fingers. You can hear them on the other side of the curtain. It is not singing. It is just the sound of a very large number of people being in the same place because of you.

[{dir}] "Say hello, say you are happy, kick three balls into the stand," he says. "Do not try to do a trick. The last one who tried to do a trick is a coach now."

The curtain goes. The microphone is already on.`, [
  [() => talksLike() ? '"I did not come here for the weather."' : 'Say it in {lang}. You have practised one sentence for a week', { fans: 7, fame: 2 }, 0, () => talksLike() ? `It takes them half a second. Then it comes down from the top tier like something falling off a lorry.

You do not say anything else. You cannot, they will not let you. You kick the first ball into row forty and a man catches it with his face and holds it up, bleeding a bit, the happiest person in the city.` : `You get the first half right. In the second half you say, in front of thirty-one thousand people, that you are very happy to be a potato.

There is one second of silence. Then the biggest laugh you have ever heard, and it is warm, and it goes on, and by the time you have kicked the first ball away they have made a song out of it.`, { tw: ['31,000 of us singing about a potato in July. I love this club. I love this person'], why: 'You made them laugh before you made them cheer' }],
  ['Kiss nothing, promise nothing, applaud them', { fans: 3, mgr: 3 }, 0, `You turn all the way round, slowly, clapping with your hands over your head, one stand at a time, and you look at people and not at the lights.

It goes quiet in a good way. Somebody very old in the front row takes his cap off.

{coach} is standing at the end of the tunnel with his arms crossed. He has seen a lot of these. He says one word to his assistant, and the assistant writes it down.`, { why: 'You looked at the people' }],
  ['Try the trick', { aura: 3 }, 0, { mini: ['slalom', { title: 'The trick', how: 'Everybody is filming. Get to the end of it.' }], w: `Over your head, off the heel, on to the neck, down, and volleyed into the top tier. It cannot have taken three seconds.

The noise is stupid. {dir} has his hands on his head. You can read his lips, and he is saying the name of a man who is a coach now.`, l: `You get it over your head. You do not get it back. It bounces off your own shoulder, off a cameraman, and into the bucket with the flowers.

You bow. What else can you do. They stand up for that, all three stands, and in the morning it has been seen eleven million times.`, wx: { rm: 'The trick', why: 'Three seconds, one whole stadium' }, lx: { why: 'Eleven million views, wrong reason' } }]
]);

// ---------- the number ----------
const BACK1 = `{kit} heats the letters one at a time. He asks without looking up what goes on the back.`, BACKO = [
  [() => `"${last()}"`, { mor: 3 }, 0, `[{kit}] "Good. Short. Fits," he says.

You see it upside down first, and then he turns it round and holds it up against the lamp, and it is your family up there. All of them. Everybody who ever had to spell it on the phone.

You take a photo. You send it to one person. It has been seen before you have put the phone away.`, { do: () => { delete S.p.sh; }, msg: ['mom', 'I am looking at it. I have it very big on the screen. I am at the bus stop and I do not care'] }],
  [() => S.nick ? `"${S.nick}"` : `"${first()}. Everybody calls me that"`, { aura: 4, fans: 3 }, 0, () => `[{kit}] "${S.nick || first()}," he says. He tastes it. "They let you do that now. In my day you were a number and a shouted noise."

He presses it on anyway. It looks good, which annoys him. By the evening the club shop has already asked how to spell it.`, { do: () => { S.p.sh = (S.nick || first()).slice(0, 14); }, fact: () => `The back of your shirt says ${S.p.sh || first()}`, why: 'It is your name. You chose which one' }]
], NUMO = [
  [() => numOwner() ? `Go and ask {own} for the ${S.p.num}` : `Take the {num}`, { aura: 3 }, 0, () => numOwner() || S.nmo ? [lk2(`You find {ownx} in the corridor. You had a whole speech. You get as far as "I know this is".

He looks at you, and at the shirt over your arm, and shrugs with his whole body.

[{ownx}] "It is a number," he says. "Buy me a dinner. A real one, with a tablecloth."

` + BACK1, `You find {ownx} in the corridor. You had a whole speech. He listens to all of it, very politely, right to the end.

[{ownx}] "No," he says. He pats you on the shoulder. "But that was lovely."

{kit} has already put the {num} on the counter. "I started on it when you left the room," he says.

` + BACK1), BACKO] : [`He lays it on the counter and smooths it with the side of his hand.

[{kit}] "It has been in that drawer since the spring," he says. "The last one who wore it was afraid of it. You could see that from the laundry."

You put it on over your T-shirt. It weighs nothing.

` + BACK1, BACKO], { do: () => { const o = numOwner(); S.nmo = o ? sn(o.n) : ''; if (o) { S.dl = chance(.5 + S.aura * .004) ? 1 : 0; if (!S.dl) setNum(altNum()); } }, why: 'You asked for what you wanted' }],
  [() => `Take the ${altNum()} and make it famous`, { team: 4, mgr: 2 }, 0, [`{kit} stops what he is doing.

[{kit}] "Nobody has asked me for that one since 1998," he says. "He was a goalkeeper and he thought it was a joke."

He finds the two digits in a box under another box, blows the dust off them, and lays them on the shirt very straight.

` + BACK1, BACKO], { do: () => setNum(altNum()), fact: 'You picked a number nobody wanted', why: 'It is only famous if you make it famous' }],
  ['"Give me whatever is on top of the pile."', { team: 3, aura: 1 }, 0, [`[{kit}] "Thirty-one years," he says, "I have been waiting for somebody to say that."

He reaches behind him without looking. {num}. He holds it up, he looks at it, he looks at you, and it seems to fit.

` + BACK1, BACKO], { do: () => { if (numOwner()) setNum(altNum()); }, why: 'The kit man told everybody' }]
];
TK.ownx = () => S.nmo || 'him';
SCN('p_num', { n: 'The number', who: '', bg: 'dressing', w: 'Monday afternoon, the kit room' }, () => `Below the stand there is a room that smells of steam and glue, and in it there is {kit}. He has been here for thirty-one years. He folds shirts the way other people play the piano.

[{kit}] "Size?" he says. You tell him. He looks at you, and takes one size up. "You will grow. They all grow. It is the soup."

He runs his finger down a list in pencil. ${numOwner() ? `It stops at ${S.p.num}, and he sucks his teeth.

[{kit}] "That is {own}’s," he says. "Since before you had teeth."` : `It stops at ${S.p.num}. There is nothing written behind it.

[{kit}] "Free," he says. He sounds surprised.`}`, NUMO);

// ---------- first day ----------
SCN('p_first', { n: 'The middle', who: '', bg: 'train', w: 'Tuesday 14 July, 9 a.m.' }, () => `Blood, height, weight, teeth. A doctor you have never seen tells you to breathe on a mirror. By nine you have been stuck with four needles and photographed from the side like a criminal, and then a door opens and there is grass.

They are already in circles. That is how it works everywhere: a circle, a ball, two in the middle in bibs, and nobody stops when you walk up. {pal} moves half a step to the left. That is the whole welcome. It is a big one.

${S.y === 2026 ? 'Half the pegs inside are empty. The World Cup took those people in June and has not given them back yet. ' : ''}{pal2} rolls the ball under his foot and looks at your boots, then at you.

[{pal2}] "New one has to survive twelve," he says. "If not, you sing first."`, [
  ['Get in the circle', { fit: -2 }, 0, { mini: ['rondo', { title: 'The first circle', how: 'You always have the ball. Tap a team-mate to pass before the two in bibs get to you.' }], w: `Somewhere around ten they stop talking. Around twelve somebody says "olé", very quietly, and it is not for you, it is for the whole circle, and you are part of the circle.

{pal2} takes the ball out of the air and holds it.

[{pal2}] "Fine," he says. "You can stay until lunch."

{coach} is standing on the far side with his back half turned. He did not see it. His assistant did, and leans over, and says something short.`, l: `The ball goes between your legs so cleanly that for a moment you do not understand why they are all screaming.

{pal3} has fallen over. {pal2} is running in a small circle with his shirt over his head.

You put on the bib. It is wet and it is the wrong size, and you go in the middle like everybody else has gone in the middle, since the beginning of time.

[{pal}] "Everybody," {pal} says as you go past. "Everybody, on the first day. Mine is on video."`, wx: { roll: [1, { team: 5, mgr: 3, mor: 3 }, {}], why: 'You lasted twelve' }, lx: { roll: [1, { team: 3, mor: -1 }, {}], why: 'Nutmegged before breakfast' } }],
  ['Take the bib yourself and go straight in the middle', { team: 6, mgr: 2 }, 0, `There is a small pause. Nobody has ever done that.

[{pal2}] "What are you doing," he says.

You tell him you are going to end up there anyway, so you would like to get it over with. {pal3} laughs so hard that he misses the first pass, and by the rules, which are holy, that puts him in the middle and you out of it. It took nine seconds.`, { fact: 'On your first day you put the bib on yourself', why: 'You saved everybody the trouble' }],
  [() => byT({ cocky: '"Twelve? Make it twenty. And he sings if I do it"', funny: '"I should warn you, my singing is a weapon"', shy: 'Nod, and look at the ball' }, '"What do I get if I survive?"'), { aura: 4, team: 1 }, 0, () => byT({ cocky: `It goes very quiet, and then it goes very fast. You get to nineteen. Nineteen. You will think about the twentieth in the shower, and in bed, and probably at your wedding.\n\n[{pal2}] "Nineteen," he tells everybody at lunch, table by table. "After ordering twenty."`, funny: `[{pal}] "A weapon," {pal} says. "Good. We have a match against some farmers next week."\n\nYou survive eleven. They make you sing anyway, one line, there on the grass. A flock of birds leaves a tree. Nobody has ever been accepted into anything faster.`, shy: `You nod. You keep nodding for about eleven passes, never two touches, always the simple one, and somewhere in there they forget that you are new.\n\n[{pal}] "Does it talk?" somebody asks.\n\n"Just did," says {pal}.` }, `[{pal2}] "You get to stay," he says.\n\nYou get to twelve with nothing to spare. Your lungs are somewhere behind you on the grass. {pal2} holds out his fist without any expression at all, and you bump it, and that is that.`), { why: 'They will remember the first thing you said' }]
]);
SCN('p_knee', { n: 'The first tackle', who: '', bg: 'train', w: 'Tuesday 14 July, 9 a.m.' }, `Three hundred and thirty-one days. You know the corridor with your eyes closed: the bike, the ladder, the pool with the squeaky step. Dr. Kovac walks beside you with her coffee and does not say anything until the door.

[Dr. Kovac] "It is stronger than the other one now. I measured it. I need you to believe me with the leg, not with the head."

On the pitch they clap. It is embarrassing, and you will remember it when you are eighty. {pal} moves half a step to the left to let you into the circle, as if you had only been to the toilet.

Then the ball is loose, eleven minutes in, and {pal2} is coming for it, and so are you, and there is that half of a second you have been thinking about for three hundred and thirty-one days.`, [
  ['Go in. All of it', { fit: -3 }, 0, { mini: ['slalom', { title: 'Do not think about the knee', how: 'Slide a finger to run. Get through them and come out on the other side.' }], w: `Bone, leather, grass. You are on the floor and so is he, and the ball is under your foot.

Nobody moves. {pal2} looks at your knee as if it were a wasp.

You get up. You get up, and nothing hurts except the things that are supposed to hurt.

[{pal2}] "You are paying for that sock," he says. His voice is not completely steady. Behind the fence Dr. Kovac has drunk the whole coffee in one go.`, l: `He gets there first, a clean one, and you go over him and land on your hands.

The whole pitch stops breathing. You lie there and wait for it. It does not come. There is a beetle, walking over a blade of grass as if it were a bridge.

You start to laugh. You cannot stop. {pal2} is kneeling next to you, as white as paper, and you are lying on your back at {club} and laughing.`, wx: { roll: [1, { mor: 10, mgr: 4, team: 3 }, {}], why: 'The knee held' }, lx: { roll: [1, { mor: 7, team: 4 }, {}], why: 'It did not hurt' } }],
  ['Pull out of it', { mor: -4, mgr: -1 }, 0, `Your leg decides without you. {pal2} takes the ball and is gone, and nobody says anything, and that is worse than if they had.

Afterwards Dr. Kovac sits down next to you on the grass, in her good trousers.

[Dr. Kovac] "The first one is always like that," she says. "I have a list. There are some very big names on it. All of them went in the second time."

The second time is on Thursday. You go in.`, { fact: 'You pulled out of the first tackle after the injury, and went into the second', why: 'It took until Thursday' }],
  ['Let it run through your legs and turn him', { aura: 5, team: 2 }, 0, `You let it go. You just open the door and let it through, and turn on the bad leg, on the bad one, and he slides past you with his hands up like a man who has missed a train.

There is a noise from the others that you have not heard for eleven months.

[{pal}] "Oh, that is just rude," {pal} says.

{coach} has taken his hands out of his pockets. He puts them back in. But he took them out.`, { why: 'You turned on the bad leg' }]
]);

// ---------- where you live ----------
const homeAt = k => () => { moveHome(k, { force: 1, free: 1 }); };
SCN('p_house', { n: 'A key', who: '', bg: 'street', w: 'Wednesday 15 July, {nb}' }, () => `The lady from player care has three keys on a ring and a car full of brochures. She drives with her knees when she talks.

[Player care] "Most of you want the one with the pool," she says. "Then you ring me in November because the pool is green."

${adult() ? '' : `She taps the paper on the dashboard. Under eighteen, club rule: you live with a family, in the residence, or with your own people. She did not write the rule. She thinks it is a good rule.

`}${nearT() ? 'You could see your old street from the first one, if it were not for a church.' : 'The first one looks out on {wk}. Somebody on the ground floor is practising the trombone, or has a cow.'}

The second one belongs to {host}, who has one room free since her son moved out. She opens the door with flour up to her elbows and looks at your ankles.

[{host1}] "Too thin," she says to the lady from player care, as if you were a chicken.`, [
  ['The room at {host}’s', { mor: 5, fit: 2 }, 0, `It has a single bed, a desk with a compass hole in it, and a poster of a band that broke up before you were born. The window goes out to {nb}, all roofs and washing.

[{host1}] "Breakfast at seven. If you are late you tell me. If you are sad you also tell me, but after breakfast."

She puts a plate in front of you before you have sat down. You eat everything. She watches you do it, with her arms crossed, like a coach.`, { do: () => { homeAt('host')(); joinN('host', 'Rents you a room. Bakes at five in the morning, has opinions about sleep, worries out loud.', 62); }, fact: 'You rent a room from {host} in {nb}', why: 'Somebody will notice if you do not come home' }],
  [() => adult() ? 'The empty flat with the view, and a mattress on the floor' : 'The residence, a corridor of boys who all snore', { aura: 2, cash: 0 }, 0, () => adult() ? `White walls, one lamp, an echo. You stand in the middle of it and say your own name to hear what it sounds like here.

The mattress comes at six. You eat noodles on it, out of the pan, with a fork from the plane, and through the big window {city} switches itself on, one street at a time.

It is all yours. There is nobody in it at all.` : `Fourteen doors, two showers that work, a ping-pong table with a history. Your room has two beds. {room} is already on the one by the window.

[{room}] "I talk in my sleep," he says. "I am told it is mostly about pizza."

At ten a man called Mr. Osei turns the lights off from a box on the wall. At one minute past ten, fourteen phones light up.`, { do: () => homeAt(adult() ? 'flat' : 'digs')(), fact: () => adult() ? 'Your first own flat had a mattress on the floor and a view over the whole city' : 'You live in the club residence', why: 'A door with your own key' }],
  [() => nearT() ? 'None of them. You are staying at home' : 'Ring home and ask your mother to come for the first months', { mor: 6 }, 0, () => nearT() ? `[Player care] "Home," she says. She thinks about it at a red light. "You know, nobody ever says that."

So every evening it is {way}, and the same stairs, and the same bed, which has been too short since you were fourteen. On the first night your mother pretends she has not moved your pillow eleven times.` : `There is a silence on the line, and then a cupboard, and then another cupboard.

[Mom] "What is the weather there," she says. "Do they have a proper market? Never mind. I am already packing. Do not touch anything until I have cleaned it."

She lands two days later with one suitcase of clothes and one of food. By Sunday she knows more people in {nb} than you do.`, { do: homeAt('mom'), fact: () => nearT() ? 'You still live at home' : 'Your mother moved in with you for the first months', why: 'It smells like home, because it is' }]
]);

// ---------- eleven against eleven ----------
SCN('p_elev', { n: 'Eleven against eleven', who: '', bg: 'train', w: 'Saturday 18 July, 10 a.m.' }, () => `Shirts against bibs, forty-five minutes, a real referee. Nobody has said that it matters. {coach} is sitting on an upside-down crate, on his own, which is how you know that it matters.

The plane has twenty-six seats. There are thirty-one of you.

${gkp() ? `For half an hour not much happens. At the other end {riv} is in the other goal, and he has not had to dive yet. Then somebody loses it in midfield, and there is one man coming at you with the ball, on his own, and a second one running wide, and {coach} has stopped chewing.` : `For half an hour not much happens. Then you get it, near the line, with {riv} in front of you, in your position, in the other shirt, and there is space behind him, and he knows that you know.`}`, [
  [() => gkp() ? 'Come off your line, big, and make him decide' : dfp() ? 'Step in front of him and take it' : 'Take him on', { fit: -3 }, 0, { mini: [() => 0, {}], w: '', l: '' }],
  [() => gkp() ? 'Stay, wait, and talk your centre-backs into it' : 'Give it simple and move', { mgr: 4 }, 0, () => gkp() ? `"LEFT! Left! Wait. WAIT." You have never shouted at grown men before. They wait. They go left. The man with the ball looks for the other one, and the other one is standing in somebody’s shadow, and he looks at you, and you have not moved at all.

He passes it back. That is all that happens. It is the least exciting thing anybody will see today.

{coach} turns to his assistant. You see him hold up two fingers, a small gap between them, and close it.

You have no idea what that means. You think about it for the rest of the day.` : `One touch, and you go. One touch, and it comes back. It is so easy that nobody applauds, and it happens six times in ten minutes, and each time there is a man free where there was no man free before.

{coach} turns to his assistant. You see him hold up two fingers, a small gap between them, and close it.

You have no idea what that means. You think about it for the rest of the day.`, { why: 'The coach closed the gap between two fingers' }],
  ['Switch it sixty metres, first time', { aura: 3 }, 0, lk2(`You see him before you see him: {pal}, on the other side, on his own, waving with one arm like somebody on an island.

It is in the air for a long time. Everybody has time to turn round. It comes down on his foot like a cat.

Nobody says anything. {coach} stands up from the crate, looks at the place where you hit it, and sits down again.`, `You see him: {pal}, on the other side, on his own. You hit it. It is a very beautiful ball. It goes over {pal}, over the fence, and into the car park, and after a moment an alarm starts.

[{coach}] "Whose is the grey one?" he calls.

It is his. It is his car. He looks at the sky for some time. Then, and four people will swear to it later, he smiles.`), { do: () => { S.dl = chance(.35 + (S.p.a.pas || 60) / 260) ? 1 : 0; }, roll: [1, { mor: 2 }, {}], why: 'Sixty metres, in front of everybody' }]
]);
{ // The duel is a different game for a goalkeeper, and the list on the door ends every version of this scene.
  const E1 = `

After lunch there is a sheet of paper on the dressing room door. People walk up to it very slowly, as if they were only going past. Twenty-six names, in alphabetical order. Yours is on it, in pen, at the bottom, where somebody has added it by hand.`, s = PSC.get('p_elev'), d = s.o[0]; d[3] = { get mini() { return [gkp() ? 'reflex' : 'slalom', () => ({ title: gkp() ? 'One on one' : 'You and him', how: gkp() ? 'Tap where the ball is going before it gets there.' : 'Slide a finger to run. Leave him behind.' })]; }, w: { t: () => tf((gkp() ? `He goes left, you go left. He goes back, and you are already there, on one knee, with a hand out, and the ball hits it with a smack you can hear in the offices.

[{pal}] "That one was in," {pal} says to nobody.` : dfp() ? `You are in front of him before he has finished thinking about it, and then you are gone with it, forty metres, and when you look up there is nobody left to give it to but the goalkeeper.` : `Once, and he turns. Twice, and he falls. There is a sound that thirty men make when somebody sits down on the grass without wanting to, and they make it.`) + E1), x: { grp: [() => S.pals[2], 'who has the video. WHO has the video'] }, roll: [1, { mgr: 5, aura: 3, mor: 3 }, {}], why: 'You won the only duel that counted' }, l: { t: () => tf(`{riv} has been doing this for longer than you have. He does not even hurry. He just is where the ball is going, and then he is away, and you are looking at his number.

At the end he waits for you at the side.

[{riv}] "Show me less," he says. "You told me with your shoulder." He taps his own shoulder, twice, and goes to drink some water.` + E1), x: { fact: () => tf('{riv} told you that your shoulder gives you away') }, roll: [1, { mgr: 1, mor: -1 }, {}], att: 'dri', why: 'You lost it and learned something' } };
  [1, 2].forEach(i => { const o = s.o[i][3], t = o.t; o.t = () => t() + E1; });
}

// ---------- the night of the final ----------
SCN('p_final', { n: 'The biggest match in the world', who: '', bg: 'tv', c: () => S.y === 2026, w: 'Sunday 19 July, late' }, () => `They have dragged every sofa in the building into the canteen. Forty people, one screen, a fan that ticks. In New Jersey it is still light, and two teams are walking out for the World Cup final.

Nobody jokes. That is what you notice. {pal} has a biscuit in his hand that he forgot about ten minutes ago. {kit} is standing at the back with his cap against his chest, because of the anthems. All of the anthems.

{coach} is sitting on the floor. He is in slippers.

[{coach}] "Eleven of you will play in one of those," he says, without turning round. "I always look around the room and try to guess which ones. I am always wrong about two."`, [
  ['"Who are you wrong about?"', { mgr: 3, aura: 2 }, 0, `Now he does turn round.

[{coach}] "If I knew that," he says, "I would be a very rich man on a very small boat."

But his eyes stay on you a moment longer than the joke needs. Then the whistle goes, and nobody in that room says a word for forty-five minutes.`, { why: 'You asked, and he looked' }],
  ['Watch the player in your position. Only that one', { mgr: 2 }, 0, `You do not see a single goal properly. You see where that one player stands when the ball is on the other side. How often the head turns. Eleven times in one minute, you count it. When nothing is happening, that is when it happens.

At half-time you go out on the dark pitch and try it, on your own, turning your head at nobody. {pal} stands in the doorway with the biscuit and watches you, and does not ask.`, { att: 'men', fact: 'On the night of the 2026 final you counted how often one player turned his head', why: 'You watched it like homework' }],
  ['Ring home and watch it together, with the sound a second apart', { mor: 6 }, 2, `At home they are one second ahead of you. So everything that happens, you hear it first as your mother screaming.

[Mom] "OH! No. Wait. You will see it. You will see it now."

You see it now. You both scream, one second apart, for a hundred and something minutes. At the end neither of you hangs up. You can hear her washing the glasses.

[Mom] "The next one," she says. "In four years. How old are you then?"

You tell her. The tap stops running.`, { fact: 'You watched the 2026 final on the phone with your mother, one second apart', why: 'She was one second ahead the whole match' }]
]);

// ---------- away ----------
const SONGR = `There are two seconds of nothing at all, and then a spoon starts, on a glass, and then all the spoons.`;
SCN('p_plane', { n: 'The chair', who: '', bg: 'jet', w: () => `Tuesday 21 July, ${S.ps?.hm ? 'on the way to {tour}' : '{tour}'}` }, () => `Eleven hours, or it feels like eleven. ${S.ps?.hm ? `The little plane on the screen crawls over the water, and the dot at the end of the line is {tour}. You have looked at that dot since breakfast. You know what is under it. You know what the street under it sounds like.` : `Out of the window there is nothing, then clouds, then nothing. {pal3} has been asleep on your shoulder since the bread came.`}

Dinner is at a long table in a hotel. When the plates are gone it goes quiet, and one after the other they all begin to look at a chair.

It is a normal chair. {pal} turns it round, puts it in front of you, and wipes the seat with a napkin.

[{pal}] "House rules," {pal} says. "Everybody new. {coach} did it. {kit} did it, and he only came to mend a boiler."

Somebody hands you a spoon.`, [
  ['Something from home. {mus}, all of it', { team: 5, mor: 4 }, 0, `Half of them do not understand a word. It does not matter. You sing it the way it is sung in your kitchen, with your eyes closed and one hand up, and on the second verse your voice goes, and you let it go.

` + SONGR + `

[{pal2}] "My grandmother is going to want that one," he says afterwards. He has tears in his eyes. He says it is the pepper.`, { fact: 'You sang {mus} on the chair', grp: [() => S.pals[1], 'I have had that song in my head for nine hours and I do not know a single word of it'], why: 'You sang what they sing at home' }],
  ['The club song. In {lang}. You think you know it', { fans: 4, team: 4 }, 0, `You know the first verse. You know the last line. For what is in the middle, you have a strong feeling and a lot of confidence.

` + SONGR + `

{kit} has stood up. He is singing the real words, loudly, right at you, like a man helping somebody across a road. By the end you have all of them behind you, forty people and two waiters.`, { post: ['party', 'I know most of the words now'], why: 'Two waiters joined in' }],
  [() => byT({ shy: 'You cannot. You really cannot. Tap a rhythm on the table instead', funny: 'Conduct them. Make the whole table sing it for you', cocky: 'Stand on the table instead of the chair' }, 'Rap it. Badly. On purpose'), { aura: 3, team: 4 }, 0, () => byT({ shy: `You sit down on the chair. You shake your head. You start to tap with the spoon, only that, on your knee, then on the wood.\n\nIt is quite a good rhythm. {pal3} has a bottle. {pal} has two forks. In a minute there are forty people playing one song without a tune, and not one of them has noticed that you never sang.`, funny: `You give {pal2} the low part. You give the goalkeepers the bells. You tell {coach} that he comes in on four, and you wait, with the spoon in the air, and he looks at you, and he comes in on four.\n\n[{coach}] "That," he says when it is over, "never happened."`, cocky: `The table holds. The glasses do not. You do the whole thing up there, with a bread basket on your head, and you finish on one knee with your arms out.\n\n[{pal}] "I have nothing," {pal} says. "I have been here six years, and I have nothing to say to that."` }, `It rhymes about half of the time. You rhyme {pal2} with something that makes {pal2} leave the room, and come back, and shake your hand. You have a line about the soup.\n\n` + SONGR), { tw: ['somebody leaked the initiation song and I have watched it forty times'], why: 'The chair has been survived' }]
]);

SCN('p_homec', { n: 'Thirty-four tickets', who: () => bfC().id, bg: 'street', w: 'Saturday 25 July, {home}' }, `The team bus is not allowed into your street, so you get out at the corner and walk. Same wall, same crack in the same step. {snd}. It has been two weeks. It smells like the whole of your life.

They are on the stairs, all the way up. Cousins you have not seen since a funeral. A lady who once chased you with a broom. {bf} is on the top step in your number, drawn on with a marker, and {bfs} is trying very hard to look as if {bfs} had only been passing.

[{bf}] "So we counted," {bfs} says. "For {stad}. We need thirty-four."

The club gives you six.

[Mom] "The six are for family," she says. She looks up the stairs. Everybody on the stairs is suddenly family.`, [
  ['Buy the other twenty-eight yourself', { cash: -2600, fans: 3, mor: 5 }, 8, `It is most of what you have. The man on the phone asks if you want them together.

[{bf}] "Together?" {bfs} says, taking the phone out of your hand. "Sir. Have you ever heard us?"

There is a shout from the third floor, then the fourth, then it is in the street. Somebody puts a speaker in a window. The lady with the broom kisses you on the forehead and says she has always known.`, { fact: 'You bought twenty-eight tickets so that the whole staircase could come to {stad}', post: ['city', () => `34 of us tomorrow. ${homeName()}, be loud.`], why: 'The whole staircase is coming' }],
  ['Six. And {bf} decides who', { team: 1, aura: 1 }, 5, `[{bf}] "Oh, I hate you," {bfs} says.

It takes three hours and there are tears. {Bfs} does it properly, with a list, and reasons. Nobody under ten can sit on their own. The lady with the broom gets one, because of the broom.

Late, when the stairs are empty, {bfs} shows you the piece of paper. {Bfp} own name is not on it.

You give {bfo} yours, the one for the tunnel, with the photo pass. {Bfs} does not say anything clever at all.`, { fact: '{bf} gave away all six tickets and forgot {bfp} own', why: '{bf} left {bfp} own name off the list' }],
  ['Ask {coach} if they can watch training instead. All of them', { mgr: 2, fans: 5, mor: 3 }, 6, `You ask him in the lift, which is the only place he cannot walk away.

[{coach}] "How many?" he says.

You say thirty-four. The lift goes past two floors.

[{coach}] "Do they bring food?"

In the morning the club closes the last session to the press and opens it to one staircase. The food comes in eleven different boxes: {food}. {pal2} is seen dancing with your aunt. {coach} asks for the recipe and is told, politely, no.`, { fact: 'The whole staircase came to training, with eleven boxes of food', grp: [() => S.pals[1], 'your aunt has my number now. I did not give it to her'], why: '{coach} asked for the recipe' }]
]);

SCN('p_tour', { n: 'A free evening', who: 'pal', bg: 'city', w: 'Saturday 25 July, {tour}' }, () => `The staff have printed a sheet: be back at eleven, drink water, do not climb anything. Then they open the hotel door and {tour} hits you like a warm towel.

{pal} has a list. {pal2} has a different list. {pal3} only wants ice cream.${S.ps?.nr ? ' Home is close enough from here to smell it: {bf} has sent you three bus timetables since breakfast.' : ''}

${S.y === 2026 ? 'There are still flags on the balconies from the World Cup, and nobody has the heart to take them down. ' : ''}You walk. A boy on a corner is keeping a ball up in front of a hat with coins in it. He has not looked down once. He looks at the seven of you in your seven identical tracksuits, and he nods at the ball.

[A boy with a hat] "A tenner says you cannot take it off me," he says.`, [
  ['Take off the club jacket. Try', { aura: 2, team: 3 }, 0, { mini: ['rondo', { title: 'The boy with the hat', how: 'Keep it moving between your friends. He is quick.' }], w: `It takes all seven of you, and it is still close. When you finally have the ball at your feet there are two hundred people standing round, with their phones up, and nobody has recognised anybody.

You put a hundred in the hat. He picks it out, looks at it against the light, and gives you ninety back.

[A boy with a hat] "The bet was ten," he says.`, l: `He takes all of you. One after the other. {pal2} twice. He does something with his heel that {pal2} will still be talking about at Christmas.

[A boy with a hat] "Ten dollars," he says, holding out the hat. "Each."

You pay. You all pay. On the way back nobody speaks for three streets, and then {pal3} says, "There was a squirrel," very quietly, "and I missed it."`, wx: { fact: 'A boy with a hat in {tour} gave you ninety back', why: 'He gave you ninety back' }, lx: { fact: 'A boy with a hat in {tour} took ten off each of you', why: 'Seven professionals, one boy, seventy dollars' } }],
  ['Ask him who taught him', { mor: 4, fans: 2 }, 3, `[A boy with a hat] "The wall," he says. He points at it. It is a very normal wall. There is a round mark on it the size of a plate, worn right through the paint.

You stand and look at that mark, the seven of you, like people in a museum.

{pal} takes his jacket off and gives it to the boy. Then the rest of you do. When you get back to the hotel, seven people without jackets, the man with the clipboard opens his mouth and closes it again.`, { fact: 'In {tour} you saw a round mark on a wall, worn through the paint', why: 'There was a round mark on the wall' }],
  ['Go back early. Sleep, stretch, call home', { fit: 6, mgr: 3 }, 0, `The corridor is empty. The ice machine sings to itself. You do forty minutes on the floor with a rubber band, and when you come out for water, {coach} is there in his socks, looking for the ice machine too.

[{coach}] "Everybody is out," he says.

You say yes.

He fills his bucket. He fills yours. He does not say another word, and it feels like quite a long conversation.`, { why: 'The coach met you at the ice machine' }]
]);

SCN('p_block', { n: 'Somebody from before', who: '', bg: 'street', w: 'The same night, {home}' }, `He is sitting on the bonnet of a car that is not his, where he always sat. Four years older than you. He used to stop the older ones from taking your ball. Nobody ever asked him to.

[{old}] "Look at you," he says. "Tracksuit and everything. Come here."

He hugs you with one arm. There are three others behind him who do not hug you. You know two of them. Down the block somebody whistles twice, and one of the three gets up and walks round the corner without a word, and you know what that is, too. You have always known what that is.

[{old}] "I am not asking for anything," {old} says. "Only come and stand with us for five minutes. Let them see that you still do."`, [
  ['Stand with them. Five minutes, by the clock', { aura: 5, mgr: -1 }, 0, `You stand there. You talk about a goal you scored on that corner between a bin and a pram. He laughs with his whole face. For five minutes you are eleven.

A boy with a bicycle is watching from across the road. He is not looking at {old}. He is looking at you, standing next to {old}, and he is working something out.

You see it. {old} sees it as well.

[{old}] "Go," he says. He says it nicely. "Go on. And next time you come, bring that kid a ball or something. Do not bring me anything."`, { fact: 'A boy with a bicycle saw you stand with {old} on the corner', do: () => { S.oldc = 1; }, why: 'A boy on a bicycle was watching' }],
  ['"Come and walk with me instead."', { mor: 3, aura: 2 }, 0, `He looks at the others. He looks at the car. It takes him quite a long time to get off it.

You walk round the block, twice. He tells you he has a daughter now. She is two, she is called Luz, and she is afraid of balloons. He has a job interview on Monday, at the airport, bags, and he has not told anybody here, and now he has told you.

[{old}] "Do not make a face about it," he says.

You were not making a face. You ask what time on Monday.`, { do: () => { S.oldc = 2; joinN('old', 'From the old block. Used to stop the older ones from taking your ball. Has a daughter called Luz, and a job interview at the airport.', 58); }, fact: '{old} from the block has a job interview at the airport and has only told you', why: 'He told you about Monday' }],
  ['"I love you, man. I cannot be in that picture."', { mgr: 2, mor: -3 }, 0, `It lands. You see it land. One of the others says something, and {old} puts a hand out flat behind him without looking, and it goes quiet.

[{old}] "No," he says. "No, that is right. That is what I would have told you to say."

He knocks on the bonnet twice with his knuckles, like on a door. You are at the corner when he calls after you.

[{old}] "Score, though!"`, { fact: 'You told {old} you could not be in the picture, and he said it was right', why: 'It was the right thing, and it felt terrible' }]
]);

// ---------- the first questions ----------
const HEADQ = l => ({ news: [() => tf(l[0]), () => tf(l[1])] });
SCN('p_press', { n: 'Forty chairs', who: '', bg: 'press', w: 'Thursday 30 July, the press room' }, () => `The press officer has given you a card with three sentences on it. You have read it so often that they have stopped being words.

Forty chairs, one table, a bottle of water with the label turned to the camera. {coach} is on your left. He is drawing something on his paper: small circles, and arrows.

A woman in the second row does not put her hand up. She just starts, and the others let her.

[Reporter] "Simple one," she says. "There are ${ri(180, 240)} young players in this country who were called the next big thing. I have the list. Eleven of them still play. Why are you not number two hundred?"`, [
  ['"Can I see the list?"', { aura: 5, fame: 3 }, 0, `There is a laugh. She does not laugh. She takes a folded sheet out of her notebook, and it goes from hand to hand along the row, all the way up to you.

You read it. You really read it, and the room gets quieter and quieter. You know four of the names. One of them taught you to tie your boots.

You fold it up again and ask if you can keep it. She thinks about it. She nods.

{coach} has stopped drawing.`, { ...HEADQ(['“Can I keep it?”', '{last} was asked about two hundred forgotten talents, and asked for the list. Then came a silence that nobody in the room wanted to break. Whatever happens with the football, that was not an answer from a card.']), do: bag('The list', 'Two hundred names, once the next big thing. Eleven still play. You know four of them'), why: 'You asked for the list' }],
  [() => byT({ cocky: '"Because you will need a bigger list for what I am going to do"', humble: '"Maybe I am. I train at nine, ask me at eleven"', funny: '"I was told there would be questions about the food"' }, '"Ask me in ten years. I will still be here."'), { fame: 4, aura: 3 }, 0, () => byT({ cocky: `Pens, all at once, like rain on a tin roof. {coach} closes his eyes for a moment.\n\n[Reporter] "Bigger," she repeats, and writes it down, and underlines it. "All right. I have time."`, humble: `She looks up from her notebook. It takes her a moment, because she had already begun to write the other answer.\n\n[Reporter] "Which pitch?" she asks.\n\nOn Friday at nine she is standing behind the fence, in the rain, with a thermos.`, funny: `The room breaks. Even the cameraman. You wait for it to stop, and then you tell her, without the joke, that you do not know, and that it keeps you awake on Sundays.\n\nShe writes down the second part.` }, `[Reporter] "Ten years," she says. She takes out her phone, and types, and turns the screen to you. A date, in 2036, with your name in it and an alarm.\n\n"I will be there," she says. "Will you?"`), HEADQ(['{last} answers', 'It was only a preseason press conference, and it was the best one of the summer. {last} was asked the hardest question in the building and did not look at the card.'])],
  ['Read the first sentence on the card', { mgr: 3, aura: -2 }, 0, `"I am very happy to be here, and I will give everything for this shirt."

You hear yourself say it. It sounds like an announcement about a train.

[Reporter] "Thank you," she says, kindly, and crosses something out.

In the corridor {coach} walks next to you for a while.

[{coach}] "Next time, lose the card," he says. "I wrote those three sentences. In 2011."`, { why: 'He wrote the card himself, in 2011' }]
]);

// ---------- the other bed ----------
SCN('p_cut', { n: 'The other bed', who: '', bg: 'bedroom', w: 'Tuesday 4 August, the training camp' }, () => `You come back from the shower, and {room} is folding things. He is folding them very well. That is how you know.

${['trial'].includes(prof().sit) || S.lv?.home === 'digs' ? 'You have slept two metres away from him for weeks. You know about the pizza. You know the name of the girl on his phone, and that she is his sister, and that she is ill, and better now.' : 'They put you together for the camp, by the alphabet or by accident. He talks in his sleep, mostly about pizza. He taught you a card game that you are now almost sure he invented.'}

[{room}] "They were nice about it," he says to a sock. "He stood up when I came in. I thought, oh no. He is standing up."

There is a train at six. His boots are on the windowsill. He looks at them, and he does not pack them.`, [
  ['Pack the boots for him', { mor: 2, team: 2 }, 0, `You take them off the windowsill, knock the dirt out against the wall, and put them in on top, where they will be the first thing he sees.

He watches you do it. He sits down on the bed.

[{room}] "My mother is going to be so nice to me," he says, and that is when it goes.

You sit there next to him until quarter past five. You do not say anything useful. At the station he hugs you so hard that something clicks, and he gives you the cards. The whole pack.`, { do: () => { joinN('room', 'Shared a room with you in your first preseason and was let go. Plays in a lower league now, invents card games, writes at odd hours.', 74); bag('A pack of cards', 'From {room}. The rules are not written down anywhere'.replace('{room}', np1('room')))(); }, fact: '{room} was let go in your first preseason, and you packed his boots', msg: ['n_room', 'on the train. a man opposite is eating pizza. it is a sign'], why: 'He gave you the cards' }],
  ['Go and knock on {coach}’s door', { mgr: -3, team: 5, aura: 2 }, 0, `[{coach}] "No," he says, before you have opened your mouth.

You say it anyway. You say he runs more than anybody. You say he makes everybody better at breakfast. {coach} listens with his glasses in his hand.

[{coach}] "All that is true," he says. "I have twenty-six seats. If I find one more, somebody comes to this door for you. Do you understand what I am telling you?"

You understand it. He calls a friend while you are still standing there: second division, by the sea, a coach who likes runners. {room} takes a different train.`, { do: () => joinN('room', 'Shared a room with you in your first preseason. You knocked on the coach’s door for him, and he got a club by the sea.', 80), fact: 'You knocked on the door for {room}, and he found a club by the sea', msg: ['n_room', 'THERE IS A BEACH NEXT TO THE PITCH. there are goats ON the beach'], why: 'You knocked for somebody else' }],
  ['Say that it could just as well have been you', { mor: -2 }, 0, `[{room}] "Yes," he says. He is quiet for a bit. "I thought about that. I hoped it was you. For about one minute. I am sorry."

You tell him you hoped it was him, on the first day, on the bus.

He starts laughing. So do you. There are two grown people on two small beds, laughing, with a sock between them.

[{room}] "Well," he says, wiping his eyes. "One of us was right."`, { do: () => joinN('room', 'Shared a room with you in your first preseason and was let go. The most honest minute of the summer was his.', 70), fact: '{room} admitted he had hoped it would be you, for about one minute', why: 'One honest minute' }]
]);

// ---------- the list ----------
SCN('p_list', { n: 'The list', who: '', bg: 'dressing', w: 'Wednesday 12 August, 4 p.m.' }, () => `Twenty-five names, one page, one strip of tape. {coach} puts it up himself and walks away fast, the way you walk away from a firework.

Nobody runs. Everybody arrives at the same time.

You read it from the bottom, because you are a realist. Then you find it, with your number next to it, spelled right, and for a while you read the other names around it, just to see what it looks like in company.

${S.ps?.up ? `There is a small pencil cross beside yours. {pal} puts his finger on it.

[{pal}] "That is his handwriting," {pal} says. "He only does that with people he plans to play."` : S.con.role === 'Prospect' ? `[{pal}] "You are in," {pal} says. "Now comes the hard one. The other sheet has eleven."` : `[{pal}] "Never in doubt," says {pal}, who was sick in a bucket about it this morning.`}

The door to the office is open the width of a hand.`, [
  ['Go in and ask what is missing', { mgr: 6 }, 0, () => `He is not surprised to see you. He turns the screen round. It is you, eleven times, in eleven friendlies, always just after you have lost the ball.

[{coach}] "Here you walk," he says. "Here. Here you look at your boots. Here you run, and look what happens." In the last one you win it back.

He switches it off.

[{coach}] "I do not need you to be better. I need you to be that one," he says. "${S.ps?.up ? 'Then you start.' : 'Do that, and we will have this talk again with a different ending.'}"`, { att: 'men', fact: '{coach} showed you eleven clips of what you do right after losing the ball', why: 'You asked, and he had eleven clips ready' }],
  ['Take a photo of it and send it to everybody who ever drove you to training', { mor: 6, fans: 1 }, 2, `It takes a while, because it is a long list as well. A neighbour with a van. A bus driver who used to wait. Two coaches. One of them does not work with children any more, he sells windows, and he answers first. He sends one single word, and it is your name.

[Mom] "I have printed it," she writes. "I have printed it very big. The man in the shop asked me what it was for."`, { msg: [() => bfC().id, 'THE LIST. you are ON the LIST. I am running round the kitchen'], why: 'Everybody who ever drove you knows' }],
  [() => byT({ cocky: 'Take the pen and write "and the rest" underneath', fire: 'Look for {riv}’s name, and then look at him' }, 'Say nothing. Go out and do one more hour'), { aura: 4, team: -1 }, 0, () => byT({ cocky: `You have the pen for four seconds. {pal2} sees it. {pal2} screams. By dinner it is the wallpaper of the group chat.\n\nThe paper is gone in the morning. {kit} says he knows nothing about it. It is hanging in his room, framed, next to the boiler.`, fire: `He is two places above you. He has already found your name. You look at each other across eleven people for quite a long moment.\n\n[{riv}] "See you at ten," he says.\n\nYou are there at seven. So is he.` }, `The pitch is empty, the shadows are long. After ten minutes you hear a second pair of boots on the path, and then a third.\n\nNobody talks. You put the balls down in a row. Behind the glass on the first floor a light goes on, and it stays on until you have finished.`), { why: 'The list is only the beginning' }]
]);

// Not good enough for now: a loan, or a year of fighting for it.
const loansNow = n => { const u = []; S.off = []; let t = 0; while (S.off.length < n && t++ < 40) { const l = clubFor(ovr(), -4 - t * .2, 1.5 + t * .1, u.concat(S.club)); if (!l.length) continue; const c = wpick(Object.fromEntries(l.map(a => [a[0], a[2] * (nearK(a[1]) < 1 ? .15 : nearK(a[1]) > 1 ? 2 : 1)]))); u.push(c); const o = mkOffer(c, prof().sit === 'trial' ? 'free' : 'loan'); if (o.t === 'free') { o.fee = 0; o.y = 2; } S.off.push(o); }
  if (S.off.length < n) for (const c of Object.keys(CLUB).filter(c => lgOf(c) && c !== S.club && !u.includes(c)).sort((a, b) => R(a) - R(b)).slice(0, 14).sort(() => rnd() - .5).slice(0, n - S.off.length)) { const o = mkOffer(c, prof().sit === 'trial' ? 'free' : 'loan'); if (o.t === 'free') { o.fee = 0; o.y = 2; } S.off.push(o); } }, offL = i => () => S.off[i] ? `${S.off[i].c}, ${lgOf(S.off[i].c) ? DATA.leagues[lgOf(S.off[i].c)].n : 'abroad'}. ${{ Star: 'You would be the star', Starter: 'You would start', Rotation: 'You would play', Prospect: 'You would have to fight' }[S.off[i].role]}` : 'Whoever rings first', takeL = i => () => { const o = S.off[i] || S.off[0]; S.gone = S.club; if (o) { takeOffer(o); } };
TK.gone = () => S.gone || 'the old club';
const GO1 = `It goes fast after that. One bag, one car, one handshake with {kit}, who gives you a clean towel and says that you can bring it back. You look out of the rear window at {gone} until there is a bend in the road.

{club} have sent somebody to the station with your name on a piece of cardboard. It is spelled wrong. You keep the cardboard.`;
SCN('p_loan', { n: 'The office', auto: 1, who: 'agent', bg: 'press', w: 'Wednesday 12 August, 4 p.m.' }, `Your name is on the list. Then {coach} asks you to close the door behind you.

He has a bowl of nuts on his desk. He pushes it towards you. Nobody has ever been given good news with a bowl of nuts.

[{coach}] "You are on it because I like you," he says. "I also have to be honest. In your position I have three in front of you. You would sit next to me until spring and watch, and at your age that is a crime."

He turns a piece of paper round. There are three clubs on it.

[{coach}] "One season. You play every week, you come back, and you make me look stupid. Or you stay, and I promise you nothing."`, [
  ['"Who are the three?"', { mgr: 1 }, 1, [`He has written something beside each of them, in tiny letters. The way the coach talks. What the pitch is like in January. One of them just says "good soup".

[{coach}] "I rang all three myself," he says. "Take your time. Take until five."

It is ten to five.`, [
    [offL(0), { mor: 2 }, 1, GO1, { do: takeL(0), why: 'You went where you would play' }], [offL(1), { mor: 2 }, 1, GO1, { do: takeL(1), why: 'You went where you would play' }], [offL(2), { mor: 2 }, 1, GO1, { do: takeL(2), why: 'You went where you would play' }],
    ['"None of them. I am staying, and I will take the place from somebody"', { aura: 4, mgr: 2, mor: 2 }, 1, `He eats a nut. He chews it for a long time.

[{coach}] "I hoped you would say that," he says, "and I will still not play you on Saturday."

You are already at the door when he says the other thing.

[{coach}] "Ask {riv} how long he sat here."`, { do: () => { S.off = []; }, fact: 'You turned down a loan and told {coach} you would take somebody’s place', why: 'You stayed to fight for it' }]
  ]], { do: () => loansNow(3) }],
  ['"I am staying. I do not need to see the paper"', { aura: 4, mgr: 3 }, 0, `He turns the paper back round. He looks at it a last time himself, then he tears it in two, quite slowly, and drops it in the bin with the nutshells.

[{coach}] "Eight o'clock tomorrow," he says. "Not nine. Nine is for the ones who play."`, { do: () => { S.off = []; }, fact: 'You refused a loan without looking at the clubs', why: 'Eight o’clock, not nine' }]
]);

SCN('p_yes', { n: 'Yes or no', who: 'agent', bg: 'press', w: 'Wednesday 12 August, 4 p.m.' }, `The bench outside the office. There were four of you on it in July. Now there is you, and a lot of bench.

{room} went home last week. The one with the dog went the week before. You have looked at the fire instructions so often that you could run this building in an emergency.

The door opens. It is not {dir}. It is {coach}, with a mug that says WORLD’S OKAYEST GRANDPA, and he sits down next to you, on the bench, and looks at the wall as well.

[{coach}] "Four weeks ago I told him it would be four times no," he says. "I was quite sure of myself."

He drinks some tea.

[{coach}] "He is inside with a contract. I would like you to go in, before he starts to think about it."`, [
  ['Go in and sign it', { mor: 9, mgr: 4 }, 3, `Your hand shakes, so the first signature belongs to somebody else. {dir} gives you a second copy without a word.

{wage} a week. You would have done it for the training top.

When you come out, the bench is empty, but there is a shirt lying on it. {num}. There is a name on the back now. {kit} is walking away down the corridor, very slowly, so that you can catch him.`, { do: () => { S.con = mkContract(S.club, 3, ovr() - need(R(S.club)) > -3 ? 'Rotation' : 'Prospect'); official(); }, fact: 'You came on trial and got a contract after five weeks', news: [() => `${last()} earns it`, () => tf('Four came on trial in July. One stayed. {last} has signed for {club} after five weeks without a number on the training top.')], why: 'Four on the bench, and one yes' }],
  ['Ask him for one minute first, and ring home', { mor: 11 }, 5, `[Mom] "Tell me quickly," she says. "Do it like a plaster."

You tell her. There is no sound. Then there is a sound like a chair falling over, and a neighbour, and another neighbour.

{coach} is still on the bench. He can hear all of it. He holds up his mug to the phone.

You sign with ink on your thumb and your mother still on the line. {wage} a week. She asks {dir} if there is a proper heater in your room, and he writes that in the contract, too.`, { do: () => { S.con = mkContract(S.club, 3, ovr() - need(R(S.club)) > -3 ? 'Rotation' : 'Prospect'); official(); }, fact: 'Your first contract has a line in it about a proper heater, because of your mother', why: 'She was on the line when you signed' }]
]);
SCN('p_no', { n: 'Yes or no', who: 'agent', bg: 'press', w: 'Wednesday 12 August, 4 p.m.' }, `The bench outside the office. There were four of you on it in July. Now there is you, and a lot of bench.

{dir} comes out himself. He closes the door behind him, and he stands up very straight, and you remember what {room} said about that.

[{dir}] "It was close," he says. "I want you to know that. It was three against two, upstairs."

You ask which one {coach} was.

[{dir}] "Two," he says. "He was one of the two. He told me to give you this."

It is a sheet from the drawing pad: small circles, arrows, and three club names, with a phone number behind each. At the bottom it says: THEY ARE WRONG. SHOW THEM.`, [
  ['Read the three names', { mor: -4, aura: 2 }, 2, [`Three clubs. None of them has a museum. One of them has a stand with a tree growing through it.

All three want you by the weekend, he has written. All three have seen the friendlies.`, [[offL(0), { mor: 5 }, 1, GO1, { do: takeL(0), fact: 'You failed the trial at {gone} by three votes to two', why: 'Three against two' }], [offL(1), { mor: 5 }, 1, GO1, { do: takeL(1), fact: 'You failed the trial at {gone} by three votes to two', why: 'Three against two' }], [offL(2), { mor: 5 }, 1, GO1, { do: takeL(2), fact: 'You failed the trial at {gone} by three votes to two', why: 'Three against two' }]]], { do: () => loansNow(3) }],
  ['"Give me one more week."', { aura: 4 }, 2, lk2(`He opens his mouth to say no. Behind the door something falls over, quite loudly, like a mug.

[{coach}] "One more week!" somebody shouts from inside. "Make it a YEAR!"

{dir} looks at the door for a while.

[{dir}] "It is three against three now," he says, "because apparently he votes twice."

{wage} a week. A year. It is the smallest contract in the building, and you hold it with both hands.`, [`[{dir}] "If I could, I would," he says. He means it. That is the worst part.

He holds out the paper with the three names. The corridor is very long, and every door in it is closed.

You are at the end of it when you start to read.`, [[offL(0), { mor: 5 }, 1, GO1, { do: takeL(0), why: 'Three against two' }], [offL(1), { mor: 5 }, 1, GO1, { do: takeL(1), why: 'Three against two' }], [offL(2), { mor: 5 }, 1, GO1, { do: takeL(2), why: 'Three against two' }]]]), { do: luck(.38, () => { S.con = mkContract(S.club, 1, 'Prospect', Math.max(.5, wage(ovr(), lgOf(S.club)) * .5)); fact('The coach voted twice to keep you'); official(); }, () => loansNow(3)) }]
]);

// ---------- the night before ----------
SCN('p_eve', { n: 'The night before', who: () => bfC().id, bg: 'dressing', w: 'The night before matchday one' }, () => `{kit} lets you in, although he is not supposed to. The dressing room is dark, except for the one long lamp over the pegs, and under it the shirts are already hanging. Tomorrow’s shirts.

Yours is there. {num}. ${onBack()}. It moves a little in the air from the vent, as if it were practising.

You put {thing} on the shelf above it. It looks very small in here.

Five weeks ago you were sitting on your bed with a suitcase. ${(z => z?.g ? `Since then there have been ${numw(S.ps?.n || 1).toLowerCase()} friendlies and ${z.g === 1 ? 'one goal that counted for nothing, and that you have watched nineteen times' : numw(z.g).toLowerCase() + ' goals that counted for nothing, and you remember every one'}.` : 'Since then you have run further than you ever have in your life, for matches that counted for nothing.')(S.ps?.ss)} Tomorrow it counts.

Your phone lights up on the bench.

[{bf}] "are you awake. obviously you are awake. ${S.vow?.k === 'goal' ? 'remember. POINT PROPERLY' : S.vow?.k === 'room' ? 'I measured my bed btw. for the room' : S.vow?.k === 'home' ? 'you owe me two days' : 'I have cleaned my shoes to watch television'}"`, [
  ['"Awake. Sitting under my shirt like an idiot"', { mor: 6 }, 5, `[{bf}] "send a picture"

You send a picture. The dots come and go. They come and go again.

[{bf}] "ok," {bfs} writes in the end. "ok. I am not crying, there is just something wrong with the street"

{kit} coughs behind you. He is holding two keys and two cups of tea.

[{kit}] "Five minutes," he says. He sits down on the other side of the room and drinks his tea and does not look at you once, and it is closer to fifteen.`, { why: 'Somebody was awake with you' }],
  ['Put the shirt on. Only for a second', { aura: 4, mor: 3 }, 1, `It is cold for a moment and then it is not. You walk to the end of the tunnel in your socks. You stop at the line where the grass begins.

Sixty thousand empty seats. A sprinkler. Somewhere up there a plastic bag is having the time of its life.

You do not say anything. You do not make a promise. You only stand there, until you know where the wind comes from.`, { why: 'You know where the wind comes from now' }],
  ['Turn it off. Go to bed. Nine hours', { fit: 8, mgr: 1 }, 1, `You are asleep before the second hour of a film about penguins. You dream about nothing at all.

In the morning there is a message from every person you have ever met. You read exactly one of them, and it is the one from your mother, and it says: "Did you sleep?"

"Yes," you write.

[Mom] "Then we have already won," she writes.`, { why: 'Nine hours, no dreams' }]
]);

// ---------- every summer after that ----------
const HH = (id, m, t, o) => SCN(id, { lab: () => `Summer ${S.y}`, ...m }, t, o);
HH('h_hol0', { n: 'Two weeks', who: () => bfC().id, bg: 'beach', w: 'July, no boots' }, `For eleven months somebody has told you when to eat. Now it is noon, and you are lying on a towel, and nobody has told you anything since yesterday.

{bf} is next to you with a hat over {bfp} face.

[{bf}] "You are doing it again," {bfs} says from under the hat.

You were not doing anything. You were only looking at two boys down by the water who are playing with a ball, and the one on the left keeps opening his body too early.`, [
  ['Get up and show him', { mor: 5, fans: 3 }, 3, `It takes four minutes. He does it wrong, he does it wrong, he does it right, and his whole face changes. By three o'clock there are nineteen children, two fathers and a dog, and you are in goal, because somebody had to.

[{bf}] "Two weeks," {bfs} says when you come back, covered in sand. "You made it to day two."`, { why: 'Nineteen children, two fathers, one dog' }],
  ['Lie back down. You promised', { fit: 7, mor: 4 }, 6, `You put your own hat over your own face. The boys shout. The sea does its one trick, again and again.

[{bf}] "I am proud of you," {bfs} says after a while.

You were asleep. You sleep for three hours, and one half of you turns the colour of a lobster, and it is the best day of the year.`, { why: 'You did nothing, and you were good at it' }],
  ['Run. Six kilometres, along the water, before lunch', { fit: 4, mgr: 3, mor: -1 }, -2, `When you come back there is a plate with a second plate over it. The hat has not moved.

[{bf}] "I ate your fish," {bfs} says. "I want you to know it was the good fish."`, { why: 'The coach would be happy. The fish is gone' }]
]);
HH('h_hol1', { n: 'The old street', who: 'mom', bg: 'kitchen', w: 'July, {home}' }, `You have been in the house for six minutes and you have already been given a lightbulb to change.

Nothing has moved. {snd}. On the stove, {food}. The pencil marks on the door frame stop at the year you left, and next to them, lower down, there are new ones, in another colour.

[Mom] "Those are from the little one on the second floor," she says. "He saw yours, and he wanted one, too. He asks every week if he has caught up."

There is a knock. It is quite low down on the door.`, [
  ['Open it, and measure him yourself', { mor: 6, fans: 2 }, 4, `He stands against the frame so straight that he is nearly on his toes. You put the pencil flat on his head. One centimetre and a half since May.

[The little one] "How much is left?" he asks.

You show him with two hands. He looks at the gap for a while, like somebody looking at a mountain, and then he nods. All right. He can do that.`, { fact: 'The little one from the second floor measures himself against your marks on the door', why: 'One centimetre and a half' }],
  ['Fix everything that is broken in the house', { mor: 4, fit: -1 }, 7, `The tap. The drawer. The window that has whistled since 2014. By evening you have cement in your hair, and your mother is following you from room to room with a list that she says she has only just started.

[Mom] "You could pay somebody," she says.

You say you know.

She gives you the next lightbulb.`, { why: 'The window does not whistle any more' }],
  ['Take her somewhere she has never been', { cash: -4000, mor: 6, aura: 1 }, 9, `She does not want to go. She does not want to go for the whole flight. She stands in front of the sea, in her shoes, with her handbag, and says that it is quite big.

Then she takes off the shoes.

You have a picture of it. You have scored in front of a lot of people, and you have never been as proud of anything as of that picture.`, { fact: 'You took your mother to the sea, and she took her shoes off', why: 'She took her shoes off' }]
]);
HH('h_hol2', { n: 'A wedding', who: 'pal', bg: 'party', w: 'A Saturday in July' }, `Somebody’s cousin is getting married to somebody else’s cousin, and that is how four footballers have come to be at table nineteen, next to the kitchen, with paper flowers in their jackets.

[{pal}] "Nobody here knows who we are," {pal} whispers. He is delighted. "The man over there asked me if I do something with boats."

The band has a break. A very small, very old woman is walking straight across the empty dance floor towards your table. She is holding out her hand, and it is not a question.`, [
  ['Dance with her', { mor: 6, aura: 3 }, 3, `She leads. You have been pressed by some of the best midfielders on earth, and none of them had hands like that. She turns you twice, she stops you with one finger, she sends you away and calls you back.

At the end she pats your cheek.

"You have good feet," she says. "You should do something with that."`, { fact: 'A very old woman at a wedding told you to do something with your feet', why: '“You should do something with that”' }],
  ['Push {pal} forward', { team: 4, mor: 3 }, 4, `He goes like a man going to a penalty. She throws him about for three songs. When he comes back he is wet through, and he has a phone number, and it belongs to her physiotherapist.

[{pal}] "She is ninety-one," {pal} says when he can speak. "Ninety. One."`, { why: 'Three songs, one physiotherapist' }]
]);
HH('h_hol3', { n: 'Nobody rings', who: '', bg: 'lake', w: 'July, somewhere without signal' }, `The house has no number and no television. It has a table, a tree, and a boat that you have been told not to trust.

On the third day you stop reaching for the phone. On the fifth day you notice that you have been humming. On the sixth you write something on the back of a receipt, because there is no other paper: what you want from the next year. Only one line fits.`, [
  ['"Win something that has handles."', { aura: 4, mor: 3 }, 0, `You fold it small. It goes in the wallet, behind the card.

The boat sinks on the seventh day, very politely, in knee-deep water, with you in it.`, { fact: () => `In the summer of ${S.y} you wrote on a receipt: win something that has handles`, why: 'It is written down now' }],
  ['"Enjoy it more."', { mor: 8 }, 0, `It looks silly on paper. You nearly tear it up. You keep it.

In October, in the rain, on a bus, after a bad one, you will find it behind your card, with a coffee stain on it. You will laugh out loud, and somebody will ask you what is so funny.`, { fact: () => `In the summer of ${S.y} you wrote on a receipt: enjoy it more`, why: 'Three words on a receipt' }],
  ['"Be the one they look for when it is nil-nil."', { mgr: 3, aura: 3 }, 0, `It only fits if you write round the edge. You read it out loud to the tree.

You run every evening from then on, barefoot, along the wet part. Nobody sees it. That is the point of it.`, { fact: () => `In the summer of ${S.y} you wrote on a receipt: be the one they look for when it is nil-nil`, why: 'Barefoot, every evening, and nobody saw' }]
]);
const BK = [
  ['Win the first run', { mgr: 4, fit: 3 }, 0, `Two kilometres, once around the woods, the same run every year. You go from the front, and you do not look round, and at the gate you put your hand on the post and count. You get to eleven before anybody else arrives.

[{pal}] "I hope it hurts," says {pal}, lying on his back.

It does. You tell him it does not.`, { why: 'First at the gate' }],
  ['Run with the new ones at the back', { team: 6, mgr: 1 }, 0, `There are three of them. One has new boots, and blood in both. You drop back and run beside him, and tell him about the hill before it comes, and about the soup.

He does not say anything until the gate.

"I had your poster," he says then, to the ground, and walks off very fast on his bleeding feet.`, { why: 'You told them about the hill' }],
  ['Stop in the woods with {pal} and take the short cut', { team: 3, mor: 4, mgr: -2 }, 4, `There has always been a short cut. {pal} found it in his first year and has told exactly one person, and now that is you.

You come out behind the kit shed, brushing off leaves. {kit} is sitting there on a crate, with a stopwatch. He looks at the watch. He looks at you.

[{kit}] "New record," he says, and writes it down.`, { why: 'New record' }]
];
HH('h_back0', { n: 'The same gate', who: 'pal', bg: 'train', w: 'First day back' }, `The gate has been painted. Everything else is the same: the wet grass, the smell of coffee and liniment, {kit} with a clothes peg in his mouth. People hug who have been texting each other all summer.

{coach} has a tan that stops at his collar.

[{coach}] "Who brought a stomach back?" he says. He looks along the row, and forty people breathe in.`, BK);
HH('h_back1', { n: 'New faces', who: 'pal', bg: 'dressing', w: 'First day back' }, `There are pegs with no names on them, and there are names where other names used to be. You sit down in your place. It is good to have a place.

[{pal}] "Weigh me next to him," {pal} is telling the nutritionist. "Next to him I look like an athlete."

Outside a whistle goes, twice, in the way that means the woods.`, BK);
HH('h_back2', { n: 'The woods', who: 'pal', bg: 'train', w: 'First day back' }, `Nobody has ever found out who invented the run through the woods. {coach} says it was here when he came. {kit} says it was here before the club.

It is thirty degrees. Somebody has put out a table with cups of water at the end of it, and between you and the table there are the woods.

[{pal}] "I have written to my family," {pal} says.`, BK);

// ---------- birthdays ----------
SCN('b_18', { n: 'Eighteen', lab: 'Your birthday', who: () => bfC().id, bg: 'party', w: () => bdWords(S.p.bd) + ', all day' }, () => `At one minute past midnight your phone falls off the table by itself.

At breakfast there is a candle in a bread roll. {kit} has put a chair at the grown-ups’ end of the table, with a sign on it. {coach} shakes your hand, very formally, and gives you an envelope. It is a form. From today you can sign your own.

[Mom] "Eighteen," she says on the phone. "I was in labour for nineteen hours. I would like that mentioned in the interviews."

And in the evening {bf} is standing in front of the door. {Bfs} came on {way} and two trains, with a cake on {bfp} knees the whole way. Half of the cake has made it.

[{bf}] "So," {bfs} says. "You can legally do everything now. What do you want to do?"`, [
  ['"Dinner. Everybody. One long table"', { cash: -700, mor: 8, team: 4 }, 8, `They come in twos and threes. {pal} brings a plant. Somebody’s girlfriend brings somebody’s mother. In the end there are twenty-three of you at a table for twelve, and the owner has stopped writing things down.

At some point it goes quiet, because everybody is eating. You look down the table and count them, one after the other, and you think: remember this one.`, { fact: 'Your eighteenth birthday: twenty-three people at a table for twelve', post: ['dinner', '18.'], why: 'Twenty-three people at a table for twelve' }],
  ['"Out. Properly. Until they throw us out"', { cash: -900, mor: 6, fit: -9, mgr: -2 }, 6, `Your first club, legally. The man on the door looks at your card, looks at the date, and calls over a second man, so that he can look at it, too.

It is louder than you thought. {bf} dances like somebody putting out a fire. You have one drink, and it tastes like the inside of a battery, and you do not have a second one.

You are home at four. Training is at ten. Your legs send you a formal complaint, and {coach} looks at you once, in the warm-up, and knows everything.`, { fact: 'You went out on your eighteenth birthday, and {coach} could tell', why: 'The coach could tell by the warm-up' }],
  ['"Sign something. With my own name, and nobody next to me"', { aura: 4, mor: 5 }, 4, `You look for something to sign. There is only the form from the envelope: consent for the dentist.

You sign it at the kitchen table with great ceremony. {bf} takes photos from three angles. {Bfs} makes you shake hands with the lamp.

[{bf}] "Welcome to {club}," {bfs} says, in the voice of {dir}. "Do not take the last yoghurt."

You eat the half cake out of the box, with your hands, on the floor.`, { fact: 'The first thing you signed on your own was a form for the dentist', why: 'It was a form for the dentist' }]
]);
SCN('b_any', { n: 'Another year', lab: 'Your birthday', who: () => bfC().id, bg: 'dressing', w: () => bdWords(S.p.bd) }, () => `They wait until you have one leg in your shorts. Then the lights go out, and forty voices start, in four languages and at least six keys.

The cake has your face on it. It is a terrible likeness. {pal2} has already eaten an ear.

[{pal}] "${age()}," {pal} says. "${age() < 21 ? 'I have socks that are older than you.' : age() < 28 ? 'Best years now. That is what they told me. I am still waiting.' : age() < 33 ? 'From here on you warm up before the warm-up.' : 'We had a candle for every year. The fire brigade said no.'}"

There is a voice message from {bf}. It is four minutes long.`, [
  ['Listen to all four minutes', { mor: 6 }, 6, `It starts with singing, goes on with a story you had both agreed never to tell again, gets interrupted by a bus, and ends with something quite serious that {bfs} says very fast so that it will be over.

You listen to it twice. Then you save it, in the place where you keep the other ones.`, { why: 'Four minutes, twice' }],
  ['Cut the cake, and give {kit} the first piece', { team: 5, mor: 3 }, 0, `He takes it with both hands. He looks at it. He has got your left eye.

[{kit}] "Nobody has ever," he says, and then he goes and folds something.`, { why: 'The kit man got the eye' }],
  ['Say thank you, and go out and train', { mgr: 4, fit: 2 }, 0, `[{pal2}] "It is your BIRTHDAY," he calls after you, with his mouth full.

You put eleven balls down in a row. One for each year since the first club, and a few for luck. The last one goes in off the post, and you leave it lying there in the net, as a present.`, { why: 'The last one went in off the post' }]
]);
SCN('p_camp', { n: 'The village', who: 'pal', bg: 'lake', w: 'Saturday 25 July, a valley in Tyrol' }, `The training camp is a hotel, a pitch, and eleven mountains. In the morning there is fog, and in the evening there are cows, and in between you run.

On the third night there is a village party. The fire brigade has put up a tent. There is a brass band with two people in it who can play. {coach} says ten o'clock, and he says it in the voice that means half past ten.

{pal} wins a cake at a stall for throwing horseshoes, and nobody is more surprised than {pal}.

[An old man in a green hat] "You are the footballers," he says. "Good. We are one short for the tug of war."

On the other end of the rope stand eight farmers. One of them is wearing the rope like a belt.`, [
  ['Take the end of the rope', { team: 6, fit: -3 }, 3, `You last nine seconds. For the first three of them you honestly believe in it.

Then eleven professional footballers go through the mud on their stomachs, in a line, past a pram, past the band, and come to rest against the beer tent, where {coach} is standing with a glass of water.

He looks down at you.

[{coach}] "Again," he says, and puts down the glass, and takes the rope.`, { fact: 'You lost a tug of war to eight farmers in Tyrol, twice, the second time with {coach} on the rope', post: ['lake', 'Lost to eight farmers. Twice. They were better.'], why: 'The coach took the rope' }],
  ['Find out who can really play in that band', { mor: 5 }, 2, `It is the girl on the tuba, she is about twelve, and her grandfather, on something with buttons. When the others go for sausages, the two of them keep going, only for themselves. It is a completely different music.

{pal} puts down the cake. You sit on a bench made out of a log and listen until the mountains are gone and there are only the lights.

You think about it for a long time: how it sounded when nobody was asking for it.`, { fact: 'In a village tent you heard two people keep playing when nobody was listening', why: 'They kept playing when everybody had gone' }],
  ['Back to the hotel. Ice, stretch, bed', { fit: 6, mgr: 3 }, 0, `You can hear the band from your bed, two valleys away.

At half past ten, precisely, a herd of wet footballers comes up the stairs, whispering. Somebody falls over a plant. Through the wall you hear {pal} explaining the whole thing to a cake.

In the morning you are the only one with two working arms, and {coach} makes a small mark on his paper.`, { why: 'Two working arms' }]
]);

// ---------- the first minute of the film, when Claude is not writing it: built from what your biography said ----------
SCN('p_open', { n: () => first(), lab: () => `${homeName()}, ${Math.max(5, age() - 9)} years before`, who: '', bg: 'street', w: 'A long time ago, about six in the evening' }, () => { const y = Math.max(6, age() - 9), i = prof().idol?.[0], P = prof(), h = S.p.h; return `Listen first. {Snd}.

Then the ball. It is coming down {st} on its own, and nobody has called for it yet, and behind it, running, in shoes that belonged to somebody else last year, there is a child of ${y}.

That is you. ${h > 187 ? 'All knees. The neighbours say you will be tall. The neighbours do not know the half of it.' : h < 172 ? 'You are the smallest one, by a head, and you have stopped hearing it.' : 'There is nothing special about you yet, unless somebody gives you the ball.'} ${gkp() ? 'They put you in goal because you were late. You never came out again.' : byT({ shy: 'You have not said a word all afternoon. You have scored six.', cocky: 'You have told everybody the score before the match. You were wrong by one, in your own favour.', funny: 'You are doing the commentary as well, both voices.', fire: 'You have been sent home twice this week, and it is Wednesday.', calm: 'Everybody is shouting. You are not. You are looking at where the space will be.', work: 'The others went in an hour ago. You did not notice.', myst: 'Nobody could say later where you had learned it. You did not say, either.', lead: 'You are picking the teams, and you always pick the slow one first, so that he knows.', rebel: 'You were told to be in by five.' }, 'The others went in an hour ago. You did not notice.')} ${S.p.foot === 'Left' ? 'Everything you do comes out of the left foot, like handwriting.' : ''}

${i ? `On the wall over your bed there is a picture of {idol}, cut out of a newspaper, and the scissors went a bit wrong at the ear. ` : ''}A window opens on the third floor.

[Mom] "${first()}! Food! I am not saying it again!"

She has already said it four times. {bf} is sitting on the kerb with a plaster on each knee. {Bfs} looks up at the window, and then at you.

[{bf}] "Next goal wins," {bfs} says. "What do you get if you win?"`; }, [
  [() => prof().dream && prof().dream.length < 90 ? `"${prof().dream.replace(/^(he|she|they|i)\s+(wants?|dreams?)\s+(to|of)\s+/i, 'I will ').replace(/["“”.]+$/, '')}."` : '"All of it. Everything. The big cup, and then the other ones."', { aura: 4, mor: 2 }, 3, `{Bfs} does not laugh. That is the thing about {bfo}. {Bfs} thinks about it with {bfp} whole face.

[{bf}] "Okay," {bfs} says. "Then I get to say I was there."

You score. Of course you score. It goes in off the drainpipe.

Up on the third floor the window opens for the sixth time. Hold on to that sound: a window, a name, somebody who wants you to come and eat.

Then the years go past the way they do, all at once.`, { fact: 'When you were small you told {bf} exactly what you were going to win', why: 'You said it out loud on a kerb, years ago' }],
  ['"A house for her." You point at the window', { mor: 4, fans: 1 }, 2, `[{bf}] "With a lift," {bfs} says. "She hates the stairs."

With a lift, then. You shake hands on it, because it is serious.

You score. It goes in off the drainpipe, and the drainpipe makes a noise like a bell.

You run up all three floors without stopping. Hold on to that: the smell on the second landing, the light under the door, her voice.

Then the years go past the way they do, all at once.`, { fact: 'When you were small you promised your mother a house with a lift', why: 'A house with a lift. You shook hands on it' }],
  ['"Nothing. I just do not want to go in yet"', { mor: 3, team: 2 }, 4, `{Bfs} thinks that is the best answer anybody has ever given. You can see it.

So you play next goal wins, and then the next one, and it gets dark, and you play by the light of the shop, and then by ear.

She comes down in the end, in slippers. She does not shout. She stands there with her arms crossed for a while, and she watches you, and she lets you have one more.

Then the years go past the way they do, all at once.`, { fact: 'Your mother once came down in her slippers and let you have one more', why: 'She let you have one more' }]
]);
