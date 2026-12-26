// Road to GOAT: after the whistle. What winding up a whole city does to the rest of your week, and the match report itself.
const cb0 = () => S.crb || { c: S.club, what: 'what you did', sc: '1-0', st: 'the ground', aw: 1, n: 3, k: 'own' }, cbT = () => tname(cb0().c);

SCN('cr_tun', { n: 'The tunnel', bg: 'tunnel', w: 'Full time, plus six minutes' }, () => `The tunnel's four metres wide and there are sixty people in it. A bottle hits the wall next to your head and opens like an egg.

[Man with the lanyard] "You think that was clever?" He's got a lanyard, no neck, and a vein you could hang a coat on. ${cb0().aw === 1 ? '"In our house? In front of our *kids*?"' : '"They saved up for that ticket. All of them. And you do *that*?"'}

Behind him there's a door. Behind the door there's everybody else he works with.`, [
  ['"It was quite clever."', { aura: 5, team: 3, mgr: -3 }, 0, `You see him do the sum. It takes half a second. Then he's coming, lanyard first, and eleven people come out of that door, and nine of yours come out of the other one.

It lasts forty seconds. Nobody lands anything. You lose a flip-flop. Somebody loses a tooth that was loose anyway, and a physio sprays the lot of you in the eyes.

By midnight there are four angles of it.`, { do: () => feudUp(cb0().c, 8), tw: ['angle 3 is the one. watch the physio'], news: ['Forty seconds in the tunnel', 'Both clubs say nothing happened. There are four videos of it.'] }],
  [() => cb0().aw !== 1 ? '"They got their money\'s worth."' : '"Your kids did the rude ones."', { aura: 4, mor: 2 }, 0, () => cb0().aw !== 1 ? `He opens his mouth. Behind him somebody laughs and turns it into a cough.

[Man with the lanyard] "...It was forty-five euros," he says. He's gone quiet. "For *that* seat. Behind a pillar."

[You] "Behind a pillar?"

[Man with the lanyard] "Behind a fucking pillar," he says. You both think about that. Then he remembers who you are.` : `He opens his mouth. Behind him somebody laughs and turns it into a cough.

[Man with the lanyard] "...That was my youngest," he says. He's gone quiet. "He's nine." He looks at the floor. "He's very good at it."

You both think about that. Then he remembers who you are, and somebody pulls you away by the hood.`, { do: () => feudUp(cb0().c, -4) }],
  ['Hands up. Keep walking', { mgr: 4, team: 1 }, 0, `You put your hands up and you keep walking, and you don't look at him, and it's the longest twelve metres in football. Something hits you between the shoulder blades.

It's a sandwich. You've had worse sandwiches.`, { do: () => feudUp(cb0().c, -5) }],
  ['Go through that door', { aura: 7, mor: 3, mgr: -2 }, 0, `You go straight past him and through the door.

It's the laundry. There are two women in there folding towels, and they've got the match on the radio.

[First woman] "It's *him*," says one of them.

[Second woman] "Sit down, love," says the other. "You look terrible."

You're in there for ten minutes. They give you half a croissant. Outside, sixty people are still looking for you.`, { fact: 'You hid from sixty people in a laundry and got half a croissant.' }]]);

SCN('cr_msgs', { n: 'Eleven thousand', bg: 'bedroom', w: 'Home, after midnight' }, () => `Eleven thousand messages since the whistle. You read the first two hundred, which is a mistake.

*I hope your knee goes*, writes a man whose picture is him holding a baby. *Rat.* *RAT.* Somebody's sent only a drawing of a rat. Somebody's grandmother has written you four paragraphs, with perfect commas, and every one of them is about hell.

And there's one with no words. It's a photo of your front door.`, [
  ['Answer the man with the baby', { aura: 3, mor: 3 }, 0, `*Nice baby*, you write.

It takes him four seconds. *omg*, he writes. *OMG HE ANSWERED. Bro I love you. Don't listen to me bro I'm an idiot. Can you say hi to Marcos.*

You say hi to Marcos. Marcos is eight months old.`, { do: () => feudUp(cb0().c, -3) }],
  ['Send the photo of the door to the club', { mor: -2, mgr: 1 }, 0, `The man who does security for the club used to do something else, somewhere hot. He looks at the picture for a long time.

[Head of security] "Taken from a car," he says. "Passenger side. He's tall."

He's at your place within the hour with a toolbox and a boy who doesn't talk. By three there's a camera over the door and a lock that sounds like a safe.

[Head of security] "They never come," he says on the step. "The ones who come don't send you a picture."

He seems to think that helps.`, { fact: 'Somebody photographed your front door after a match. The club put in a camera and a new lock.', do: () => { S.lock = 1; } }],
  [() => crewL().length > 1 ? 'Read them out to {crew}' : 'Read them out to {f1}', { mor: 5 }, 0, () => `You do them in voices, on a call. By the third one nobody can breathe.

[{f1}] "Do the grandmother again," {f1s} says. "Do the bit with the lake of fire."

You do the bit with the lake of fire. You don't read them the one with the door.`],
  ['Put the phone in the fridge', { fit: -3, mor: -2 }, 0, `Behind the milk, face down. You lie there and listen to the street.

A car goes past, slowly. It's just a car. It's just a car for about three hours.`]]);

SCN('cr_cab', { n: 'The taxi', bg: 'car', w: 'Midweek, about eleven at night' }, () => `He looks at you in the mirror before the first light. He looks again at the second one. There's a ${cbT()} scarf hanging off that mirror.

[Taxi driver] "No," he says. "No. It's not." He turns all the way round. The light's green. "It fucking *is*."

The doors lock. They just do that when he puts it in gear. Probably.`, [
  ['"Go on. Say it."', { aura: 2 }, 0, [`He says it. He says it for eleven minutes: his father, his father's father, a bicycle he sold for a ticket in 1994. He uses words for you that you'd have to look up. He nearly cries at a roundabout.

Then he stops outside a bar that isn't on the way to anything.

[Taxi driver] "Two minutes," he says. "They're never going to believe me."`, [
    ['Go in', { aura: 6, mor: 4 }, 0, () => `Nine men, one television, and a dartboard with your face on it. It goes so quiet you can hear the fridge.

[Taxi driver] "That's him," says the driver. "That's the son of a bitch."

Nobody moves. Then the barman puts a ${age() < 18 ? 'Coke' : 'beer'} on the counter, and next to it he puts three darts.

[Barman] "You first," he says.

You get yourself right in the eye.`, { do: () => feudUp(cb0().c, -14), fact: () => `In a ${cbT()} bar, you threw a dart at your own face and hit the eye.`, tw: ['my uncle has just sent me a photo from his bar and I need everyone to sit down'] }],
    ['"Drive."', { mor: -1, mgr: 1 }, 0, `He looks at the bar. He looks at you. He drives.

When you get out he won't take the money.

[Taxi driver] "I'm not having your money in my car," he says. You leave it on the seat. In the morning it's in your letterbox, in an envelope, with the change counted out.`]]]],
  ['Get out at the next light', { fit: -2, aura: 2 }, 0, `[You] "Open the door."

[Taxi driver] "It's raining," he says.

[You] "Open it."

He opens it. You do the last three kilometres on foot in good shoes, and he's next to you the whole way, window down, going at your speed. He doesn't say a thing. He just wants you to know he's dry.`],
  ['"I get that a lot. I\'m in insurance."', { mor: 4 }, 0, `He thinks about that all the way home.

[Taxi driver] "You want to sue him," he says when you get out. "With *that* face."`]]);

SCN('cr_shirt', { n: 'Two for twenty', bg: 'market', w: 'A Saturday, the square behind the station' }, () => `There's a man selling you on a blanket. Twelve each, two for twenty. It's you against ${cbT()}, ${cb0().what}, black and white on a T-shirt, and under it the score. *${cb0().sc}.*

They've given you somebody else's nose.

[Man on the blanket] "Very popular," he says without looking up. "Real cotton." He looks up. He looks at the blanket. You can see him working out how fast he can fold.`, [
  ['"Two for twenty, you said?"', { mor: 4, fans: 3, cash: -20 }, 0, `You put one on over your jacket and walk home in it. Nobody looks at you twice.

There are three others on the same street.`],
  ['Sit down and sign them', { fans: 5, aura: 2 }, 0, `You sit down on the blanket next to him and you sign all forty. He puts the price up while you're doing it. Twenty. Thirty-five. Sixty.

[Man on the blanket] "Don't stop," he says out of the side of his mouth. "I've got a daughter in dental school."`],
  [() => ch('agent') ? 'Ring {agent}' : 'Take a photo of the blanket. Ring the club', () => ({ cash: Math.round(4000 + S.fame * 900), fans: -2 }), 0, () => `${ch('agent') ? `"How much is he asking?" says {agent}. "Twelve? *Twelve?*"` : `"How much is he asking?" says the woman from the club shop. "Twelve? *Twelve?*"`}

By Thursday it's in the window for forty-five, in a box, and a slice of that's yours. You go past the station again in the evening. He's still there. He's fixed the nose.

He's asking ten.`]]);

SCN('cr_file', { n: 'Three men and a jug', bg: 'lawyer', w: 'A Tuesday, the league\'s offices' }, () => `Three men, one jug of water, and a screen on wheels with you on it. They've paused it on the worst frame there is. ${S.file?.k === 'flag' ? "Your mouth's open, you've got both hands on the pole, and you look like somebody who's just discovered a country." : "Your shoulder's just arrived. His feet have just left the ground."}

[Chairman] "Is this you?" asks the one in the middle.

[{law}] "Don't answer that," says {law}.

It's got your name on the back.`, [
  ['"It\'s me. I\'m sorry."', { cash: -30000, fans: -1, mgr: 2 }, 0, `They'd set aside two hours. It takes four minutes. Thirty thousand, and a letter for the file.

The one on the left looks disappointed. He'd brought a laser pointer.`, { do: () => { delete S.file; } }],
  ['"It\'s me. I\'d do it again."', { aura: 7, fans: 7, mgr: -5 }, 0, `{law} puts her forehead down on the table, quite gently.

Two matches.

On the way out the one on the left, the one with the laser pointer, shakes your hand and doesn't say why.`, { do: () => { S.p.sus = Math.max(S.p.sus || 0, 2); delete S.file; }, news: [() => `Two matches for ${last()}`, () => `The league calls it "conduct likely to provoke". Asked if there was any regret, ${S.p.n} said no.`] }],
  ['Let {law} do the talking', () => S.dl ? { cash: -12000, aura: 3 } : { cash: -32000, mgr: -2 }, 0, () => S.dl ? `${S.file0 === 'flag' ? `[{law}] "Show me the rule," says {law}, "about flags."

They look. There's a rule about balloons. There's one about trumpets. There's half a page about animals. They turn the pages for eleven minutes and the jug's empty.

By Friday there's a rule about flags. It isn't named after you officially.` : `[{law}] "Show me the rule," says {law}, "that says he has to let himself be hit."

They look. They look for eleven minutes, and the jug's empty. The one in the middle closes the folder.

[Chairman] "He could have moved to the side," he says.

[{law}] "He's a footballer," says {law}. "Moving to the side costs extra."`}` : `She's brilliant. She's brilliant for forty minutes. She quotes a case from 1961.

One match, and twenty thousand, and a talk about children.

[{law}] "We won that," {law} tells you in the lift. She sends the bill the same afternoon.`, { do: () => { S.file0 = S.file?.k; S.dl = chance(.55) ? 1 : 0; if (!S.dl) S.p.sus = Math.max(S.p.sus || 0, 1); delete S.file; } }]]);

SCN('cr_own', { n: 'Cable ties', bg: 'carpark', w: 'The next morning, training ground gate' }, () => `They've hung it on the fence during the night. It's straight, it's neat, they've used cable ties.

*YOU CAN'T HEAR US? LISTEN BETTER.*

There are eleven of them standing in front of it with their arms folded. The one in the middle's got a grey beard and a flask. The security man looks at you through the windscreen and tips his head: in through the back?`, [
  ['Get out of the car', { fans: 8, mor: 2, aura: 2 }, 0, `[You] "Go on," you say. "I'm listening."

It isn't what you think. He doesn't shout.

[Grey beard] "My brother had the seat next to mine for thirty-one years," he says. He unscrews the flask. "He'd have had a stroke if he'd seen that." He thinks. "He did have a stroke. Not that day."

He gives you the lid. It's coffee, mostly.

[Grey beard] "Do it to *them*," he says. "Do it to them till their ears bleed. Never to us."`, { fact: 'An old man with a flask told you never to cup your ear at your own fans.' }],
  ['In through the back', { fans: -4, mgr: 1 }, 0, `You go in through the back, past the bins.

There's a photographer, of course. The gate, the beard, the empty road. It's a better picture than anything you could've said.`],
  ['Do it again, through the car window', { aura: 5, fans: -9, mgr: -5 }, 0, `Four kilometres an hour, window down, hand behind your ear. You hold it all the way past them.

The flask hits the back window. It's a good flask. It doesn't break, and it doesn't break the window either, and it lies there in the road between you.`, { news: ['Again', () => `${last()} drives past the club's own fans with a hand behind one ear. The club has no comment. The club has been asked four times.`] }],
  ['Let the club write something', { fans: 3 }, 0, `The woman from the press office writes it. It's got the word *passion* in it twice.

Nobody believes a word of it and everybody calms down. You've noticed that's how it works.`]]);

// ---------- the match as a story ----------
const WXL = { rain: ['Rain, the thick kind, hanging in the floodlights.', "It's rained since noon. The ball skids and stops, skids and stops."], cold: ["You can see everybody's breath. Half the bench has a blanket on.", "It's the kind of cold that gets into the metal of the studs."], warm: ["It's still warm when the lights come on. Half the ground's in short sleeves.", 'The heat sits on the grass and nobody moves until they have to.'], sun: ['Low sun, long shadows, the whole left side of the pitch in the dark.', "Clear, dry, quick grass. There aren't any excuses in weather like that."], x: ['The lights buzz for a minute before they get bright.', 'Grey sky, wet grass, a wind that keeps changing its mind.'] };
const wxk = w => /rain|storm|shower|wet/i.test(w[0]) ? 'rain' : w[1] < 7 ? 'cold' : w[1] > 23 ? 'warm' : /sun|clear/i.test(w[0]) ? 'sun' : 'x';
const GTALE = {
  pen: ['You put it on the spot and turn it until the valve faces you. Four steps. The noise goes away. You hear your own foot.', "You've decided before you put the ball down. You don't change it. That's the whole trick, and it's a horrible one."], fk: ['Four men in the wall, one of them already turning his face. You look at the corner you\'re not going to use.', "You know it's in by the sound it makes leaving your boot."], head: ['You lose your marker by standing still while he runs, and the cross finds your forehead.', "You're in the air longer than he is. That's all it is."],
  x: ['The ball comes across you half a second late, and that\'s exactly the half second you needed.', "You don't remember deciding. You remember the net moving.", 'One touch out of your feet, one look up, and the keeper\'s already leaning the wrong way.', "It bobbles, it sits up, and for once in your life you don't think at all.", 'You hear somebody scream your name from the left, use him as a lie, and go the other way.', "It isn't pretty. It goes in off your shin, and nobody's ever going to ask you about the shin."]
};
function matchTale(M, t) {
  const f = M.fx, h = heatOf(f), hot1 = h.v >= 2.7, home = homeG(M), aw = awayG(M), a = [], my = M.gl.filter(g => g.me), k = M.lastGoal?.k || '', w = M.win, sub = M.st === 'bench', att = M.att.toLocaleString('en-GB'), p1 = f.nat ? ntPal() : sn(S.pals[0]), cx = f.nat ? 'The coach' : S.mgr.n;
  const O = f.comp === 'F' ? ['Friendly. Everybody says it doesn\'t matter and everybody tackles like it does.', `${cx} watches it from the stand with a notebook.`] : hot1 && aw ? [`${M.stad}. ${att} people, and they've all brought something to throw.`, "They've been at you since the bus. By kick-off you've stopped hearing it, the way you stop hearing a fridge.", `The noise at ${M.stad} doesn't come at you. It's already there, and you walk into it.`] : hot1 && home ? [`${M.stad}, full an hour before kick-off, people standing on the stairs.`, "You can hear them from the dressing room. The water in the bottles is moving.", `${att} people, and every one of them has told somebody they'd be there.`] : hot1 ? [`${M.stad}. Half of it yours, half of it theirs, and a strip of police down the middle.`, 'Nobody ate. Nobody said they hadn\'t eaten.']
    : home ? [`${M.stad}, ${att} in. ${p1} slaps the wall twice on the way out, like always, and you do it after him.`, `Home. ${att} people, one song, a lot of coffee.`, `${cx} says one sentence in the dressing room and walks out. It's enough.`] : ["The away end's been singing since the warm-up. There aren't many of them and it doesn't matter.", "Small dressing room, cold floor, one shower that works. You've played in worse. You've lived in worse.", `${M.stad}, ${att} people, and a man in row four who never shuts up.`];
  a.push(`${fresh1('wx' + wxk(M.wx), WXL[wxk(M.wx)])} ${fresh1('mo' + (f.comp === 'F' ? 'f' : hot1 ? 'h' : 'n') + (home ? 1 : aw ? 2 : 3), O)}${sub ? ' ' + fresh1('sb', ["You start it on the bench, in a coat that's two sizes too big, moving your toes so they don't go dead.", "You start on the bench between a goalkeeper who never stops talking and a bag of balls.", "Bench. Bib on, laces done up twice, watching the man in your place and counting his mistakes. There aren't many.", `You start on the bench. ${cx} looks along the row once in the first ten minutes, and you sit up straight like you're in school.`, "Bench again. You run up and down the line with four other people who all think they should be playing."]) : ''}`);
  a.push(t); if (my.length) { const g = fresh1('mg' + (/pen/.test(k) ? 'p' : /fk/.test(k) ? 'f' : /head|cross|corner/.test(k) ? 'h' : 'x'), /pen/.test(k) ? GTALE.pen : /fk/.test(k) ? GTALE.fk : /head|cross|corner/.test(k) ? GTALE.head : GTALE.x); a.push(g + ' ' + fresh1('mr', ['Then the sound arrives, a beat late.', `${p1} gets to you first and says something in your ear that you're never going to repeat to your mother.`, "You run with no plan at all and finish up under nine people and somebody's elbow.", `There's a man in row three with his shirt off. It's ${M.wx[1]} degrees.`, 'For two seconds you see it very clearly, every face. Then they all land on you.'])); }
  const V = hot1 && f.comp !== 'F' ? w > 0 ? aw ? ["The bus has to wait fifty minutes until the police have cleared the road. Nobody minds. Somebody's got a speaker.", "They're still singing at you when you come out. It isn't a nice song. It's the best song you've ever heard."] : home ? ["Nobody goes home. At half past eleven they're still out there, and the man who does the lights has given up and left them on.", "You drive home with the windows down, through people. Somebody kisses the car."] : ['Your voice is gone. So is everybody else\'s. The whole party happens in whispers.'] : w < 0 ? home ? ["The ground empties in eleven minutes. You never knew plastic seats could be that loud.", "You go home the long way. There's a man in your shirt sitting on a kerb, and you put your hood up."] : ["They sing you all the way to the bus, and then they sing at the bus."] : ["Nobody won and it still feels like somebody stole something."]
    : w > 0 ? ["Afterwards the music's too loud and nobody turns it down. Somebody's poured a beer into your boots. You sit there in your socks, hair wet, grinning at the floor like an idiot.", `${cx} goes round the room and touches every shoulder once. On yours the hand stays a second longer.`, "You're last in the shower. Through the wall you can still hear them singing on the way to the trains.", "The bus smells of pizza and feet. Somebody's already asleep with his mouth open, and somebody's already filming it."]
      : w < 0 ? ['Nobody speaks. Tape comes off ankles in long, loud strips. A phone rings and gets switched off without a look.', 'You sit with a towel over your head and play it again. Half a step late. You play it again. Half a step late.', `${cx} opens his mouth, looks at the room and closes it again. "Nine o'clock," he says.`, "In the car park somebody holds out a pen anyway. You sign. \"Shit game,\" he says. \"I know,\" you say. \"Thanks, though,\" he says.", "The kit man collects the shirts and doesn't do his joke. Yours is so heavy he needs both hands."]
        : ["The dressing room can't decide what it feels. Half of them are icing something and the other half are arguing about a throw-in.", "You walk off next to the man who's been marking you. Neither of you is happy. That's how you know it was fair.", `${p1} throws his tape at the bin and misses. "That," he says, "was the whole match."`, "On the way out you pass the scoreboard. Somebody's already switched it off."];
  a.push(fresh1('ve' + (hot1 ? 'h' : '') + w + (hot1 ? home ? 1 : 2 : ''), V)); return a.map(crT).join('\n');
}

// ---------- the one line about your match ----------
// What happened to you, in a sentence or two. The score is always in it.
function mLine(M) {
  const f = M.fx, s = M.s, us = M.sc[M.side], th = M.sc[1 - M.side], T = tname(M.them), sc = us + '-' + th, d = us - th, ag = `${sc} against ${T}`, mine = M.gl.filter(g => g.me), m1 = mine.map(g => g.m + "'").join(', '), o1 = mine.length ? ord(mine[mine.length - 1].m) : '', g = s.g, a = s.a, p1 = f.nat ? ntPal() : sn(S.pals[0]), cx = f.nat ? 'The coach' : S.mgr.n, home = homeG(M), aw = awayG(M), asn = sn(M.gl.find(x => x.am)?.n || 'He'), ours = scLine(M, M.side), back = /CB|FB|DM/.test(S.p.pos), co = cx;
  if (M.st === 'out') return `${fresh1('st', ["You watch it from the stand with your hood up, next to a man eating sunflower seeds.", "Tracksuit, row nine. Every time somebody misses, the camera comes looking for you.", "You sit behind the bench in a club coat and feel every tackle in your own legs.", "You watch it on the dressing-room screen with the kit man, who talks to it like it owes him money."])} ${M.why}. ${tname(M.me)} ${us}, ${T} ${th}.${ours ? ' ' + ours + (us === 1 ? ' with the goal.' : ' with the goals.') : ''}`;
  if (!s.min) { const r = depth(f.nat).riv; return `${fresh1('bn', ["Ninety minutes with your bib on.", "You warm up three times and sit down three times.", `${co} looks along the bench, gets to you, and sends on somebody else.`, "Your boots are as clean at the end as they were at the start.", r ? `${sn(r.n)} plays all of it, in your position. You catch yourself hoping for a bad touch, and you don't like yourself much for it.` : "You never take the bib off.", "The board goes up three times. It's never your number."])} ${ag}${ours ? ', ' + ours + ' on the scoresheet' : ''}. ${fresh1('bx', ["You drive home with the radio off.", "You run on the empty pitch afterwards until somebody turns the lights off. Then you run a bit more.", "You're first in on Monday. He sees you. He doesn't say anything, but he sees you.", `${p1} sits next to you on the way back and doesn't try to say anything, which is why you like him.`, "You've got nineteen messages asking what happened. Nothing happened. That's what happened.", ''])}`.trim(); }
  const N1 = numw(g), dec = g && d === 1 && M.gl.filter(x => x.s === M.side).pop()?.me, late = dec && mine[mine.length - 1].m > 85, fin = f.fin && d !== 0;
  if (g >= 3) return fresh1('g3', [`${N1} goals, ${m1}. ${T} stop asking who's marking you and start asking each other. ${sc}.`, `${N1}. After the last one a few of their own people clap, the old ones, in the good seats. ${ag}.`, `You sign the match ball with a borrowed pen, and your hand's shaking so much it looks like somebody else's name. ${N1} goals, ${m1}. ${sc}.`, `The first one's relief. The second one's fun. After the third there's one second of nothing, and then the loudest thing you've ever been the cause of. ${ag}.`, `They change the man who's on you twice, and it doesn't help either of them. ${N1} for you, ${sc} at the end.`, `${N1} goals. Their captain shakes your hand and says one word, and it isn't a nice word, and it's the best thing anybody says to you all week. ${sc}.`]);
  if (late) return fresh1('win', [`${mine[mine.length - 1].m} minutes gone and the ball drops to you. That's all it does, it drops. ${sc}. You don't see what you did next until you're on the bus.`, `It's a draw. Everybody's decided. Then it comes to you. ${ag}, and the whole bench lands on your back.`, `Everybody in the ground knows it's going to you, including the two men whose job it is to stop it going to you. ${ag}.`, `One minute left, one chance, no legs. It turns out you don't need legs. ${ag}.`]);
  if (dec) return fresh1('win1', [`Yours is the one that wins it. The ${o1} minute, ${ag}.`, `${ag}, and the one is yours, in the ${o1} minute. You spend the rest of it kicking the ball as far away as it'll go.`, `You get the winner in the ${o1} minute, and then it's the longest half-hour of anybody's life. ${sc}.`.replace("half-hour", mine[mine.length - 1].m > 70 ? 'twenty minutes' : 'half-hour'), `Somebody has to win it. In the ${o1} minute it turns out to be you. ${ag}.`]);
  if (g === 2) return fresh1('g2', [`Two goals (${m1}), and after the second one ${aw ? "you can hear your own bench" : "you can't hear anything"}. ${ag}.`, `Two, and it should've been four. You'll think about the other two. ${sc}.`, `One with each foot, and you only meant the first one like that. Nobody's asking. ${ag}.`, `${m1}. Two different runs, the same centre-back, the same face on him. ${sc}.`, `Two. The third one rolls past the post and takes its time about it, and you lie there and laugh. ${ag}.`]);
  if (g === 1) return fresh1('g1' + (d < 0 ? 'l' : ''), d < 0 ? [`You score, and it doesn't help. ${ag}. You run back with the ball under your arm, and when you turn round nobody's following.`, `You get a goal out of it and nothing else. ${ag}. You couldn't tell anybody how you celebrated. You didn't.`, `Yours comes in the ${o1} minute, and for a bit it looks like it means something. ${ag}.`] : [`One chance, one goal. That's the job. ${ag}.`, `You score in the ${o1} minute and then you run like somebody's chasing you. ${ag}.`, M.gl[0]?.me ? `You open it in the ${o1} minute, and you can see their whole plan go out of the window. ${ag}.` : `You get yours in the ${o1} minute. It isn't pretty. It's in. ${ag}.`, `Half a step later and it's nothing. You aren't half a step later. ${ag}.`, `${ag}. Yours comes in the ${o1} minute, and ${p1} gets there first and nearly breaks your neck.`, `They leave you alone for one second all night. One. ${ag}.`]);
  if (a) return fresh1('as', [`No goal, but the pass that opens ${T} up is yours${a > 1 ? `, and so's the next one` : ''}. ${sc}.`, `${asn} points at you after he scores. Everybody saw it anyway. ${ag}.`, `You see the gap before ${asn} does and put it there, and for half a second you think you've given the ball away. ${ag}.`, `${asn} gets the headline. You get the hug. ${ag}.`, `The pass of the night's yours. You'll watch it back more often than you'll admit. ${ag}.`]);
  if (S.p.pos === 'GK' && d >= 0 && !th) return fresh1('gk0', [`Nothing gets past you. ${s.sv ? `${numw(s.sv)} save${s.sv > 1 ? 's' : ''}` : 'Not one shot worth the name'}, no goals. ${ag}.`, `Your shirt's as clean as your sheet. ${ag}.`, `A clean one. You shout so much your voice goes before your legs do. ${ag}.`]);
  if (fin) return d > 0 ? `${ag}. You don't score it and you don't make it, and in ten years nobody's going to ask. You were on the pitch.` : `${ag}. You walk past the thing on its stand on the way to get the wrong medal, and you don't look at it.`;
  if (d > 0) return fresh1('w', [f.comp === 'L' ? `Not your night for headlines. A good night for the table. ${ag}.` : `Not your night for headlines. Nobody in the room gives a damn. ${ag}.`, `You run, you close, you kick somebody, you win. ${sc}. Nobody's going to remember your part except the man who picks the team.`, d > 2 ? `${sc}. It's over by the hour, and you spend the rest of it keeping the ball and trying not to look like you're enjoying it.` : `${sc}. Ugly, tight, and yours. There's somebody else's blood on your sock.`, `No goal, no assist, and ${p1} still comes to you first at the whistle. ${ag}.`, back && !th ? `Nobody says your name all night, which in your position is a love song. ${ag}.` : `You win your battles and leave the shouting to other people. ${ag}.`, `${T} come at you for twenty minutes and find nothing but legs. ${sc}.`]);
  if (d < 0) return fresh1('l', [`${T} are better in the bits that count. ${sc}.`, `Nothing falls for you. ${sc}, and it's a long tunnel.`, `${co} says nothing at full time, which is worse. ${ag}.`, `You chase it ${s.min > 70 ? 'for an hour and a half' : 'till the whistle'} and it doesn't want you. ${ag}.`, `${ag}. You're the last one off the pitch, and you couldn't say why.`, d < -2 ? `It gets away from you early and it keeps on going. ${sc}. Nobody touches the music.` : `You have one good moment, and the linesman's got his flag up. ${ag}.`]);
  return fresh1('d', [`${sc} with ${T}. Nobody goes home happy, which is the whole idea of a draw.`, `One of those. ${sc}, ${M.X.sh[M.side]} shots, a lot of hands on heads.`, `You both have chances to win it, and you both treat them like a trap. ${sc}.`, `${T} celebrate the draw. That tells you something. ${sc}.`, us ? `${sc}. You've been in worse arguments. You've also won some.` : `Nil-nil. There's a man behind the dugout who's been asleep since the hour, and you can't blame him.`]);
}
// What goes under the big picture at the end.
function endL(M) {
  const v = hx(M).v, aw = awayG(M), H = v >= 2.7, l = M.st === 'out' ? ["You're allowed to look. That's all you're allowed.", "It's worse from up here."] : !M.s.min ? ["Clean boots.", "Nobody asked you to take the bib off."] : M.fx.fin && M.win > 0 ? ["Nobody can take this one back.", "Somebody's going to have to carry that thing home."] : M.fx.fin && M.win < 0 ? ["Confetti. Wrong colour.", "Second. It's a word."] : M.win > 0 ? H ? aw ? ["Forty stewards see you to the tunnel.", "They hate you. It's wonderful.", "The quiet's the best part."] : ["They won't let you go in.", "Nobody's going home tonight."] : ["Three points and a voice gone.", "They sing you all the way in.", "One for the good drawer."] : M.win < 0 ? H ? ["You can hear them through the wall.", "Don't look at your phone."] : ["A long walk to the tunnel.", "Nobody looks up.", "You'll think about this one on Tuesday."] : ["Nobody wanted that and everybody got it.", "A point, and an argument about it."];
  return l[hsh(M.stad + M.att) % l.length];
}
// The people with an opinion. They're made up, so they can swear.
function fanSay(M, sc, T) {
  const s = M.s, L1 = last(), f1 = k => fanChirp(fresh1('fc' + k, FCH[k]).replace(/\{l\}/g, L1).replace(/\{sc\}/g, sc).replace(/\{T\}/g, T).replace(/\{age\}/g, age()).replace(/\{n\}/g, String(numw(s.g)).toLowerCase()));
  if (s.g > 1) f1('g2'); else if (s.g) f1('g'); else if (s.min && M.r < 6.2) f1('bad'); else if (M.win > 0 && s.min) f1('win'); else if (M.win < 0) f1('loss'); else if (!s.min && M.st === 'bench' && chance(.4)) f1('bench');
}
const FCH = {
  g: ["{l} isn't normal. What a fucking finish.", "Give {l} whatever number's on the contract. Then add a zero.", "{age} years old. {age}. I can't even parallel park.", "My dad's watched this club for forty years. He just said \"oof\" and left the room.", "{l} shirt ordered. Rent can wait.", "I've watched the {l} goal eleven times and I'm at work", "whoever was marking {l} tonight, ring your mum", "not me crying in a kebab shop over a {l} goal"],
  g2: ["{n} goals. {n}. Somebody check {l}'s birth certificate.", "{l} with {n}. I've got no voice and a job interview at nine", "{T} still looking for {l}. try behind you mate", "{l} did that on purpose to me personally", "I said {l} was overrated in August. I'd like to apologise to nobody in particular"],
  bad: ["{l} was invisible today. I genuinely checked the team sheet.", "Bench him for one week. ONE. See if he wakes up.", "Long night for {l}. It happens.", "{l} kept looking for a pass that wasn't there. So did I mate", "Not worried about {l}. A bit worried about {l}. Shit.", "{l} played like he'd left the oven on"],
  win: ["{sc}. Take the points, get on the bus, say nothing.", "{sc} against {T}. My blood pressure would like a word.", "More {l} minutes please. That's it, that's the tweet.", "Every time {l} gets it the whole row stands up. I'm too old for this", "{T} were breathing through their arses by the hour. {sc}.", "Quietly good tonight, {l}. Loudly pissed tonight, me."],
  loss: ["{sc}. Going for a walk. Might not come back.", "We lost the midfield in the first ten minutes and it's still out there somewhere", "{sc}. Same shit, new week.", "Phone off till Monday.", "{sc} against {T} and I PAID for this", "my son asked if we can support somebody else and I had nothing"],
  bench: ["Free {l}. That's it.", "{l} warmed up for forty minutes. For what? FOR WHAT", "Two subs left and {l}'s sat there like he's waiting for a train."]
};
// The dressing room after a match. Real names say these, so they stay clean, and no line comes back for a long while.
const TALK = {
  hat: ["I passed to you once. I want half the ball", "three. and you missed an easier one than all of them", "everybody's signed it except you, get back in here", "somebody check his boots. officially", "does he get tomorrow off or do we all get tomorrow off"],
  gaveme: ["you're welcome", "watch the replay. not the finish, the PASS. ok now the finish", "I'm having that one framed", "next time you square it to me, that's the deal", "best pass of my life and he gets the song"],
  jab: ["one good pass and {who} wants a statue", "{who}'s going to bring this up at my funeral", "somebody take the phone off {who}", "{who}'s sent me the clip four times. I was THERE"],
  igave: ["that ball from {first}. I just had to stand there", "{first} I didn't even call for it. how", "dinner's on me, that pass was criminal", "I owe {first} one. a small one"],
  mygoal: ["what did you EAT", "my dad just rang to talk about YOUR goal. he's never rung about mine", "their keeper's still down there", "I was celebrating before you hit it", "he said \"watch this\". and then he did it", "nobody tell him how good that was. he's hard work already"],
  scored: ["three points and I'm picking the music. I don't make the rules", "I'd like to thank me", "it went in. ask no questions", "never in doubt (I was in doubt)", "told you I was due one", "it came off my shin and I'm telling nobody"],
  music: ["last time you had the speaker the physio left the building", "no. no no no", "if I hear that song again I'm leaving in January", "captain's vote: absolutely not"],
  win: ["ugly. don't care", "legs have gone. worth it", "that crowd was LOUD", "cards on the bus. bring cash", "physio's full. I got the last ice bath, sorry not sorry", "that's how you kill a game", "who's got my slides", "have a look at the table before you go to sleep"],
  big: ["{sc}. I nearly felt bad", "same again next week please", "their keeper asked me if we were finished", "my kids turned it off at half-time. rude"],
  late: ["my heart can't do that every week", "I've aged four years", "has anybody seen the coach? he was on the pitch", "no voice. typing only"],
  sheet: ["zero. nobody home", "that block's worth two goals and you all know it", "door shut, lights off, goodnight", "nothing gets in. nothing"],
  lose: ["Heads up. Nine tomorrow. We fix it together.", "Stay off your phones tonight. I mean it.", "The first one's on me. I should've closed that down.", "We were second to everything. That doesn't happen twice.", "Bad night, good group. See you in the morning.", "Watch it back tonight, so I don't have to talk for long tomorrow.", "It hurts. Good. It's supposed to.", "Those people paid for that. We owe them one."],
  draw: ["feels like a defeat", "one point. somebody tell me if that's good", "we had enough chances for three games", "how did that not go in. HOW", "video at nine. all of it. bring a pillow", "I hit the post so hard it's still ringing"],
  benched: ["your time's coming {first}. stay angry, stay quiet", "heard you shouting from the bench. that counts", "extra finishing tomorrow {first}? just us two", "everybody in here's sat where you sat tonight. everybody"],
  life: ["padel tomorrow, who wants to lose", "barber's at the ground at three", "whose car's blocking mine. AGAIN", "team dinner thursday. {who} isn't choosing the place", "found somewhere that does a proper breakfast, sending the pin", "who's eating my yoghurt. it's got my NAME on it", "airport at eight. actual eight, {who}", "there's one sock in the ice bath. claim it"],
  next: ["{op} next. phones away the night before, you know who you are", "been waiting for {op} all month", "{op}. bring shin pads. the big ones", "their left side's slow. just saying. {op}"]
};
const gtalk = (by, l, x = {}) => { const c = ch('squad'); if (!c || !by) return; const used = c.m.slice(-34).map(m => m.t), z = TALK[l].map(t => t.replace(/\{(\w+)\}/g, (_, k) => k === 'me' ? last() : k === 'first' ? first() : x[k] || '')).filter(t => !used.includes(t)); if (z.length) gsay(by, pick(z)); };
