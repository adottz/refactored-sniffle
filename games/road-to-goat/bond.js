// Road to GOAT: love that turns into a life. Asking, ending it, a wedding on a Wednesday, a child, and the woman on the second floor with no sign on her door.
const HERH = 'her|him|them|us|each other|my (?:girl\\w*|boy\\w*|wife|husband|partner|love|fianc\\w*|shorty|baby)', loveSaid = t => !!ch('love') && new RegExp('\\b(?:' + HERH + '|' + nzz(nm1('love')).replace(/[^a-z]/g, '') + ')\\b', 'i').test(nzz(t)), herIs = () => PRN('love').s === 'she', wifeR = () => ({ she: 'Your wife', he: 'Your husband' })[PRN('love').s] || 'Married to you';
const LVS = {
  end: [
    () => `You'd planned to do it on Sunday. You do it on Thursday, in the kitchen, next to the dishwasher, because {lov} asks you what's wrong and you can't find a lie that fits.
[{lov}] "Is it somebody else?" says {lov}.
No. It'd be easier if it was.
[{lov}] "Then I don't get it," {lovs} says. {Lovs}'s still holding a plate. {Lovs} dries it, both sides, and puts it back in the right place. That's the bit you're going to remember.
By nine there's two bags in the hall. You offer to carry them. {Lovs} looks at you like you've offered to help hide the body.
It's the same apartment as yesterday. You can hear the fridge.`,
    () => `You do it in the car, outside {lovp} place, with the engine running, like a coward, so it can't take long.
It takes two hours.
[{lov}] "You want to know something?" says {lov} near the end, with a red nose. "I can't stand football. I never could. I learned the offside rule in a *bathroom*, for you."
You both laugh. It's the worst part of the whole thing.
{Lovs} gets out. {Lovs} leaves your hoodie on the seat, folded.`
  ],
  yes: [
    () => `You had a plan. There was a boat in it, and a guy with a violin. Then it rained, and the violin's got a fever, and you can't hold it in for one more minute. So you do it at a gas station.
[{lov}] "Why are you on the floor?" says {lov}. {Lovs}'s got a sandwich in one hand.
You tell {lovo} why you're on the floor.
{Lovs} looks at the ring. {Lovs} looks at you. {Lovs} looks at the man at pump four, who's stopped filling his van and has got both hands over his mouth.
[{lov}] "Yes," says {lov}. "Yes. Obviously yes. Get *up*, your knee, you've got a match on Saturday."
The man at pump four pays for your gas. He won't hear a word about it. He's crying more than either of you.`,
    () => `You've had the box in your sock drawer for nineteen days. You've scored with it in the drawer. You've lost with it in the drawer.
It isn't a big night. It's a Monday, and you're both on the floor, doing a shelf, and there's one screw left over.
[{lov}] "There's always one," says {lov}, and holds out {lovp} hand for it.
You put the ring in the hand.
It goes really quiet. {Lovs} closes the hand. {Lovs} opens it again, like it might have been the screw.
[{lov}] "You absolute *bastard*," {lovs} says, and {lovp} whole face goes. "Yes. I'm in my *socks*. Yes."
The shelf never gets finished. It's still leaning there a year later, and nobody's allowed to touch it.`
  ],
  no: [
    () => `[{lov}] "No," says {lov}. Then, fast: "Not *no*. Get up. Please get up. Not like this."
You get up. There's gravel in your knee.
[{lov}] "I've seen you for eleven days since the summer," {lovs} says. "I counted. I'm not marrying a guy off the television. Ask me when I know what you're like on a Tuesday."
{Lovs} shuts the box, and puts it back in your pocket, and does the zip up. {Lovs} leaves the hand there for a second, flat, on top of it.
[{lov}] "Ask me again, though," says {lov}.`
  ],
  shrink: [
    () => `There's no sign on the door. That's on purpose. Two chairs that don't match, a box of tissues, and a plant that's doing better than you are.
[Psychologist] "What do you want me to call you?" she says. "What does your mother call you?"
You tell her. Nobody in this city's ever said it out loud.
You talk about Saturday for twenty minutes, because that's easy. She lets you. Then she says, "And when did you last sleep?" You open your mouth, and nothing comes out, and it goes on not coming out.
She doesn't say anything. She moves the box three centimetres.`,
    () => `You're there to talk about your finishing. That's what you've told everybody. That's what you've told *her*.
[Psychologist] "Who was the first person who ever said that you were good?" she says.
It takes you fifty minutes to answer. You start in the wrong place. You start with a coach, and you end up on a staircase, seven years old, in a wet coat, waiting for somebody.
[Psychologist] "Same time next week," she says. She's written one word down. You can read upside down. You learned that in contract meetings.
It says *stairs*.`,
    () => `You're late, and you say sorry, and you say it again. She lets you say it four times.
[Psychologist] "Who taught you to do that?" she says.
"What?"
[Psychologist] "Say sorry before anybody's angry."
You laugh. She doesn't. You look at the plant for a while. It's got a new leaf since last time, a really bright one, all curled up.
You leave lighter. You couldn't say what she did. You sleep nine hours, and you wake up angry with somebody, and it's the right person for once.`
  ]
};
const wedYes = () => { const x = fresh1('lvy', LVS.yes)(), sh = /shelf/.test(x); return { n: `The player asked ${lov1()} to marry them and the answer was yes. They are engaged.`, bg: sh ? 'bedroom' : 'ride', w: sh ? 'A Monday, on the floor' : 'A gas station, in the rain', fx: { mor: 14, cash: -Math.round(Math.min(18e3, S.cash * .4)) }, fact: `You asked ${lov1()} to marry you, and it was a yes`, msg: ['mom', 'WAIT. WAIT. Say that again. I\'m sitting down. SAY IT AGAIN'], news: S.fame > 45 ? ['{last1} is engaged', sh ? 'The news came from the player\'s own mother, in a comment under a completely different photo. The player\'s people have confirmed it.' : 'The news came from a man at a gas station, who posted one blurry picture and the words "I PAID FOR THEIR GAS". The player\'s people have confirmed it.'] : undefined, t: x, do: () => { trust('love', 12, 'You asked'); ch('love').role = 'Engaged to you'; S.eng = 1; later('w_wed', 7); } }; };
SAYS.push(['split', t => {
  const c = ch('love'); if (!c || !adult() || /\b(?:club|agent|coach|team|don'?t|not|never)\b/i.test(t)) return; const who = `(?:${{ she: 'her', he: 'him' }[PRN('love').s] || 'them'}|my (?:girl\\w*|boy\\w*|wife|husband|partner|fianc\\w*|love|shorty)|${nzz(nm1('love')).replace(/[^a-z]/g, '')})\\b`; if (!new RegExp(`\\b(?:break(?:ing)?|broke|split(?:ting)?)(?: it| things)? up(?=\\s*(?:$|[.,!])|\\s+with ${who})|\\b(?:end|finish|call off)(?:ing)? (?:it|things|everything) with ${who}|\\b(?:dump|leave|leaving|divorce|divorcing) ${who}(?! (?:alone|a|an|some|the|at|in|on|out|with|to|there|here|be))`, 'i').test(nzz(t))) return; const n = nm1('love'), x = fresh1('lve', LVS.end)();
  return { n: `The player has just ended the relationship with ${c.n}. It is over, for good.`, bg: /dishwasher/.test(x) ? 'kitchen' : 'ride', w: /dishwasher/.test(x) ? 'Thursday, the kitchen' : 'Two hours, in a parked car', fx: { mor: -10 }, fact: `You ended it with ${n}`, msg: ['mom', `I liked ${PRN('love').o}. I'm not saying anything. I'm just saying I liked ${PRN('love').o}.`], news: S.fame > 55 ? ['{last1} single again', 'Friends say that there was no third person and no big fight. The player trained as normal this morning. Two photographers were waiting at the gate.'] : undefined, t: x, end: () => { byeLove(); delete S.eng; } };
}], ['wed', t => {
  if (!ch('love') || !adult() || !/\b(?:propos(?:e|ing) to|marry|get(?:ting)? married|engagement ring|get engaged|pop the question|put a ring on|(?:our|my|the) wedding)\b/i.test(t) || /\b(?:friend|cousin|brother|sister|mom|mum|mother|coach|agent)'?s?\b/i.test(t)) return; if (/^Your (?:wife|husband)|^Married/.test(ch('love').role)) return { n: `They are already married.`, bg: 'bedroom', w: 'Home', fx: { mor: 4 }, tr: ['love', 3, 'You asked again'], t: `[{lov}] "We're already married," says {lov}, with a toothbrush in {lovp} mouth.
You know. You just wanted to see if you'd get the same answer.
{Lovs} thinks about it. {Lovs} takes the toothbrush out.
[{lov}] "Yeah, okay," {lovs} says.` }; if (S.eng) { later('w_wed', 1); return { n: 'They are engaged. The wedding is next week, on a Wednesday.', bg: 'kitchen', w: 'The calendar on the fridge', fx: { mor: 3 }, t: `The problem's the calendar. League, cup, league, somebody's testimonial, league. {lov}'s standing in front of it with a red pen.
[{lov}] "There," says {lov}. {Lovs} puts one small cross on a Wednesday. "You've got training till eleven and a meeting at two."
"That's three hours."
[{lov}] "How long do you need to say yes?" says {lov}.` }; }
  if (!askOnce('wed')) return; return trOf(ch('love')) > 54 ? wedYes() : { gd: [{ op: 'wed' }], n: `The player asked ${lov1()} to marry them. The answer was: not yet. Not enough time together.`, bg: 'street', w: 'Under a street light', fx: { mor: -4 }, tr: ['love', 4, 'You asked too early, but you asked'], t: LVS.no[0]() };
}], ['affair', t => ch('love') && adult() && !S.cht && /\bcheat(?:ing|ed|s)? on\b|\b(?:have|start) an affair\b|\bsneak(?:ing)? around\b|\bside (?:chick|piece)\b/i.test(t) ? { sc: 'w_bar' } : undefined], ['shrink', t => /\b(?:therap(?:y|ist)|psycholog\w+|counsell?\w+|shrink|professional help)\b/i.test(t) ? { n: 'The player has talked to the club’s psychologist, alone and in private. It helped.', bg: 'papers', w: 'Second floor. No sign on the door', fx: { mor: askOnce('shrink') ? 8 : 1 }, t: fresh1('lvs', LVS.shrink)() } : undefined], ['baby', t => {
  if (!ch('love') || !adult() || !/\b(?:have|want|get|make|try for|trying for|expecting)\b.{0,14}\b(?:baby|babies|kids?|child(?:ren)?|son|daughter|family)\b|\bpregnan\w+\b|\bbecome a (?:dad|father|mother|mom|parent)\b/i.test(t) || /\b(?:with the kids|kids? (?:at|in)|kids'? )\b/i.test(t)) return; if (S.bby) return { n: 'A child is already on the way.', bg: 'bedroom', w: 'Home', fx: { mor: 4 }, t: `[{lov}] "There's one *coming*," says {lov}. {Lovs} takes your hand and puts it where you can feel it.
Nothing. Nothing. You're both holding your breath like idiots.
Then something about the size of a thumb kicks you, once, hard, on the inside of the left.
[{lov}] "Left foot," says {lov}.` }; if (!herIs()) return { n: `The player and ${lov1()} have talked about having children one day. They both want it.`, bg: 'kitchen', w: 'Midnight, the kitchen', fx: { mor: 6 }, tr: ['love', 6, 'You said it out loud first'], fact: `You and ${lov1()} want children one day`, t: `You say it with your back turned, to a pan, because it's easier.
It goes so quiet that you've got to look.
[{lov}] "I've had names since I was *nine*," says {lov}. {Lovs}'s got {lovp} phone out already. There's a list. There's four names on it, and one of them's crossed out, very hard, with a year next to it.
"What happened there?"
[{lov}] "I met one," says {lov}.
You sit on the floor with the phone between you till the pan burns. You don't fix anything. You just keep adding names.` }; return { sc: 'w_baby' };
}]);
// ---------- a wedding on a Wednesday ----------
WEEK('w_wed', { nx: 1, n: 'Twelve chairs', k: 'love', who: 'love', bg: 'chapel', w: 'A Wednesday, ten past one', c: () => !!ch('love') && !!S.eng }, () => `It's a town hall on a Wednesday, because Saturdays belong to the league. You've got an hour and ten between recovery and the team meeting.
You said twelve chairs. There's nineteen people, and {f1}'s standing on a radiator.
[{lov}] "You're sweating," says {lov} out of the corner of {lovp} mouth.
"I had sprints."
[Registrar] "Does anybody here know of any reason," says the registrar, and there's a cough at the back, and the whole room turns round and looks at {f2}.
[{f2}] "I've got a *cough*," says {f2}.`, [
  ['Read what you wrote on the card', { mor: 14 }, 14, `You get the card out. You look at the card, and you look at {lov}, and you put the card back.
"I've been on one road since I was six," you say. "Everybody on it wanted something. You're the only one who ever just asked if I'd eaten."
Nobody breathes. The registrar's writing something down that isn't for the form.
[{lov}] "I do," says {lov}. "I know it isn't my turn yet. I do."
By ten past two you're in the meeting, in a suit, with rice in your hair, looking at how somebody defends corners. Nobody says a word about it. There's a toaster on your chair. It's got twenty-five signatures on it.`, { do: () => { ch('love').role = wifeR(); S.wed = S.y; delete S.eng; }, fact: () => `You married ${nm1('love')} on a Wednesday, between training and a team meeting`, msg: ['mom', 'I cried on the registrar. I have apologized. You looked like your grandfather.'], why: 'You put the card away' }],
  ['Skip the words. Just kiss', { mor: 11, aura: 2 }, 9, `You can't do it. You've done ninety thousand people and a penalty, and you can't do nineteen and a sentence. So you skip to the end.
[Registrar] "Not *yet*," says the registrar.
Nobody hears him. {f1}'s made a noise you've never heard from {f1o} before, and the radiator's come off the wall.
There's water everywhere. Your mother's got her shoes in her hand. {lov}'s laughing so much that {lovs} has to hold on to your jacket to sign.
You pay for the radiator. You pay for the floor. You'd pay for it twice.`, { do: () => { ch('love').role = wifeR(); S.wed = S.y; delete S.eng; fx({ cash: -4200 }); }, fact: () => `You married ${nm1('love')}, and {f1} broke the town hall`, msg: ['mom', 'My shoes are RUINED. Best day of my life.'] }],
  ['Call it off till summer, and do it big', { mor: 5, fame: 9, aura: 4, cash: -160000 }, -4, `You do it in June, and you do it properly. Properly means a magazine. It means four hundred people, and you know about sixty of them.
There's a swan. Nobody can tell you who ordered the swan.
You see {lov} twice all night, both times over somebody's shoulder. The second time {lovs} points at {lovp} feet. No shoes. Then at the kitchen door.
That's where the pictures from that day are, the real ones. You, {lov}, {f1}, and a tray of the tiny food, on the back step, with a swan. {f2} took them. They were never in the magazine.`, { do: () => { ch('love').role = wifeR(); S.wed = S.y; delete S.eng; }, fact: () => `You married ${nm1('love')} in front of four hundred people and a swan`, news: ['Four hundred guests, one swan', 'The wedding of the summer cost more than some clubs in this league spend on players. The food was "very small", a guest said.'], tw: ['whose swan was that'], why: 'You see each other twice all night' }]
]);

// ---------- a child ----------
const KIDN = { f: ['Luna', 'Maya', 'Sofía', 'Amara', 'Nina', 'Elena'], m: ['Mateo', 'Noah', 'Elías', 'Kai', 'Leo', 'Adrián'] }, kid1 = () => S.kid?.n || 'the baby', kidH = k => ({ f: { s: 'she', o: 'her', p: 'her' }, m: { s: 'he', o: 'him', p: 'his' } })[S.kid?.g || S.bbg || 'f'][k], kidY = () => S.kid ? S.y - S.kid.y : 0, kidN2 = i => { const l = KIDN[S.bbg || 'f'], h = hsh(S.cid + 'kid'); return l[(h + i * 2 + 1) % l.length]; };
Object.assign(TK, { kid1, kids: () => kidH('s'), kido: () => kidH('o'), kidp: () => kidH('p') });
WEEK('w_baby', { n: 'Two lines', k: 'love', who: 'love', bg: 'bedroom', w: 'Thursday, twenty to seven in the morning', tg: /\b(pregnan\w+|have a baby|want a baby)\b/i, c: () => adult() && !!ch('love') && herIs() && trOf(ch('love')) > 62 && !S.bby && !S.kid && S.tot.ap > 30 }, () => `{lov}'s sitting on the edge of the bath with the light off. There's something on the sink, face down, and a timer going on her phone.
[{lov}] "Don't turn it over," says {lov}. "There's forty seconds."
So you sit down next to her. It's a very narrow bath. You can feel her shoulder going up and down.
You've had forty-second conversations with referees that ruined your week. You've never had one like this.
[{lov}] "Say what you want it to be," she says. "Quick. Before it's real. Then nobody can say afterwards that they always knew."`, [
  ['"Two lines. I want two lines"', { mor: 16 }, 16, `[{lov}] "Me too," says {lov}. She says it so fast that it's nearly on top of yours.
The timer goes. Neither of you moves. It's a stupid little song, and it plays right to the end.
You turn it over together, one finger each.
Two.
You drive to training. You don't remember the drive. You do the rondo, you do the shape, you do the finishing. Somebody asks if you're okay, because you've been standing by the water bottles for five minutes with one hand on the top of your head.
"Yeah," you say. "I'm good."
You're not allowed to say anything for twelve weeks. You last till lunch. You tell {kit}. He puts down a whole basket of socks.`, { do: () => { S.bby = 1; S.bbg = hf(hsh(S.cid + S.y), 3) < .5 ? 'f' : 'm'; later('w_baby2', 6); }, fact: '{lov} and you are having a baby', why: 'You said it before it was real' }],
  ['"One. Please. I\'m not ready"', { mor: -2 }, -4, `She doesn't look at you. She nods, though.
[{lov}] "Okay," says {lov}. "Thank you for not lying."
The timer goes. She turns it over.
One.
Neither of you says anything. You'd thought you'd feel lighter. She puts it in the bin, and then she takes it out again, wraps it in tissue, a lot of tissue, and puts it back in.
[{lov}] "It's fine," says {lov}. "It's fine. It's good."
You make coffee. You make hers too strong. She drinks all of it. You think about it at the weirdest moments for about a year: on buses, mostly.`, { do: () => { S.bby = 0; S.lv.nob = S.y; }, fact: 'You told {lov} that you weren\'t ready for a child', why: 'You told her the truth' }],
  ['Say nothing. Take her hand', { mor: 9 }, 9, `You find her hand in the dark. It's freezing.
You don't say it. You don't trust your voice. She looks at the hand, and then at you, and whatever's on your face, she reads all of it.
[{lov}] "Oh," says {lov}. "*Oh.* You idiot. You do."
The timer goes.
Two lines. The second one's so faint that you've both got to hold it up to the window, and argue about it, and go to the pharmacy with a cap on, and do three more. There's four of them in a row on the sink by eight o'clock, like a back line.
You're late for training. It's the first time ever. You get fined. You pay it in cash, with a grin, and nobody can work out what's wrong with you.`, { do: () => { S.bby = 1; S.bbg = hf(hsh(S.cid + S.y), 3) < .5 ? 'f' : 'm'; later('w_baby2', 6); }, fact: '{lov} and you are having a baby', why: 'She read it off your face' }]
]);
WEEK('w_baby2', { nx: 1, n: 'Weather', k: 'love', who: 'love', bg: 'physio', w: 'Room 3, ten in the morning', c: () => S.bby === 1 && !!ch('love') }, () => `It's a grey triangle with some weather in it. Then the woman moves her wrist two millimetres, and there's a hand.
[{lov}] "That's a *hand*," says {lov}.
You've got sprints right now. You told them it was the dentist.
[Sonographer] "Strong legs," says the woman with the scanner. She's got no idea who you are. "Look at that. Kicking already."
Your phone's going in your pocket. It's been going for a while. It's the club.
[Sonographer] "I can see what it is, by the way," she says. "If you want to know what it is."`, [
  ['"Tell us"', { mor: 9 }, 8, () => `[Sonographer] "It's a ${S.bbg === 'm' ? 'boy' : 'girl'}," she says.
{lov} doesn't say anything. She's got hold of your ear. You don't know why it's your ear. It's what was nearest.
[{lov}] "Look at ${S.bbg === 'm' ? 'him' : 'her'}," says {lov}.
You look at ${S.bbg === 'm' ? 'him' : 'her'}. ${S.bbg === 'm' ? 'He' : 'She'} turns ${S.bbg === 'm' ? 'his' : 'her'} back on you both, and shows you a spine like a string of beads.
You ring the club back from the car park. You tell them the truth. There's a long gap, and then a really loud noise, and it takes you a second to get that you're on speaker, and that it's all of them.`, { do: () => { S.bby = 2; S.bbk = 1; later('w_born', 14); }, fact: () => `It's a ${S.bbg === 'm' ? 'boy' : 'girl'}`, grp: ['pal', () => `the dentist. THE DENTIST. he told us it was the dentist`] }],
  ['"No. Let it be a surprise"', { mor: 8 }, 6, `[Sonographer] "You're my first ones this week," she says. She's pleased. She writes it on a piece of paper anyway, folds it over twice, and gives it to you. "In case you can't stand it."
You put it in your shinpad. Left leg.
It's in there for five months. You play with it. You score with it. Twice you get as far as unfolding the first fold.
[{lov}] "You've looked," says {lov}, every Sunday.
You haven't looked. You swear to God you haven't looked. The kit man's looked. He walks around with a face like a safe.`, { do: () => { S.bby = 2; later('w_born', 14); }, fact: 'You play with a folded piece of paper in your left shinpad' }],
  ['Take the call from the club', { mor: 1, mgr: 3 }, -14, `It's about a photo shoot. It's about whether you can do Thursday instead of Friday.
"Yeah," you say. "Thursday. Fine. Yeah."
When you turn round, the screen's black. The woman's wiping the gel off, very thoroughly, not looking at either of you.
[{lov}] "She waved," says {lov}. She's sitting up. She's doing her buttons. "They said that sometimes they do that. She put her hand up and she *waved*."
You say sorry in the car. You say it at the lights. You move the photo shoot, and you move everything after it, and you never miss one again. It doesn't matter. There was one with a wave in it.`, { do: () => { S.bby = 2; S.bbg = 'f'; S.bbk = 1; later('w_born', 14); }, fact: 'You were on the phone when your daughter waved', why: 'It was about a photo shoot' }]
]);
const nameK = (i, more) => [() => `"${i === 2 ? S.bbg === 'm' ? np1('coach0') : HERM() : kidN2(i)}"`, { mor: 6 }, 5, () => { const n = i === 2 ? S.bbg === 'm' ? np1('coach0') : HERM() : kidN2(i); return more(n); }, { do: () => { S.kid = { n: i === 2 ? S.bbg === 'm' ? np1('coach0') : HERM() : kidN2(i), g: S.bbg || 'f', y: S.y, s: S.s }; S.bby = 0; later('w_kid', 16); }, fact: () => `Your ${S.bbg === 'm' ? 'son' : 'daughter'} ${S.kid?.n || ''} was born`, news: [() => `A ${S.bbg === 'm' ? 'son' : 'daughter'} for {last1}`, () => `${S.kid?.n || 'The baby'} arrived in the night. Everybody is well. The club has already made a shirt. It has no number on it yet.`], msg: ['mom', () => `${S.kid?.n || ''}. ${S.kid?.n || ''}. ${S.kid?.n || ''}. I'm just saying it. I've been saying it all morning to the wall.`] }];
const HERM = () => 'Ximena Luz Carmen Rosa Alma Irene'.split(' ')[hsh(S.cid + 'gm') % 6], NAMES3 = () => [nameK(0, n => `[{lov}] "${n}," says {lov}. She tries it out quietly, twice, on the top of a head the size of an orange.
Nobody cries. That's the sign.
So that's ${S.bbg === 'm' ? 'him' : 'her'}. ${n}. Three kilos two hundred. You've lifted trophies that weighed more, and none of them ever made you check that the door was locked.`), nameK(1, n => `You'd both had it on your list. You'd both crossed it out, because you thought the other one hated it.
[{lov}] "${n}," says {lov}. "Yeah. Look at that face. That's a ${n}."
You sit there till it gets light, with ${n} on your chest, in a hospital gown that doesn't close at the back. Somebody comes to weigh the baby. You don't give ${S.bbg === 'm' ? 'him' : 'her'} back straight away. You've got to be asked twice.`), nameK(2, n => `[{lov}] "Where's that from?" says {lov}.
You tell her where it's from. It's from ${S.bbg === 'm' ? 'a cold pitch, and a man with a whistle who drove you home every night for four years and never once said that you were good' : 'your mother\'s mother. She walked to work in the dark, forty years, and she had one good coat'}.
{lov} thinks about it for a while.
[{lov}] "Hello, ${n}," she says to the blanket. "You've got a lot to live up to. Take your time."`)];
WEEK('w_born', { nx: 1, n: 'Minute eighty-one', k: 'love', who: 'love', bg: 'tunnel', w: 'The eighty-first minute', c: () => S.bby === 2 && !!ch('love') }, () => `You only find out because of a board. The fourth official's holding up your number, and you've been good, you've been really good, and you're about to lose your mind.
Then you see {kit}. He's on the touchline with a phone over his head, in both hands, like a man in a flood.
[{kit}] "It's *now!*" shouts {kit}.
It's a long way to the bench. The clock says eighty-one. There's fifty thousand people wondering why you've stopped.`, [
  ['Run. Boots and all', { mor: 10, fans: 4 }, 12, [() => `You don't shake a hand. You go straight down the tunnel, past the showers, past a man with a tray of sandwiches, out of a fire door, in full kit, studs on concrete.
There's a steward with a moped. He looks at you. He takes his helmet off and gives it to you.
You get there with grass on your knees. A midwife makes you put blue bags over your boots.
[{lov}] "You *stink*," says {lov}. She's got hold of your hand, and you've broken two fingers in your life, and it was nothing like this. "Did we win?"
You don't know. You honestly don't know.
And then there's a noise. You've stood in front of eighty thousand people, and you've never heard anything as loud as that.
It's ${S.bbk ? `the ${S.bbg === 'm' ? 'boy' : 'girl'} with the spine like beads` : `a ${S.bbg === 'm' ? 'boy' : 'girl'}. It said so in your shinpad the whole time`}. {Lovs} looks up at you.
[{lov}] "So?" says {lov}. "What do we call ${S.bbg === 'm' ? 'him' : 'her'}?"`, NAMES3()], { news: ['Where did he go?', 'The player left the pitch in the 81st minute, did not sit down, and was next seen on the back of a steward\'s moped. The club has now explained why. The whole ground sang about it for ten minutes.'] }],
  ['Shower first. You can\'t meet somebody like this', { mor: -5 }, -12, [() => `Six minutes. You're six minutes. You wash your hands twice, because of the grass. You put on a clean shirt.
You miss it by four.
There's a midwife in the corridor with her hands folded, and she tells you that everything's fine, everybody's fine, in that voice.
[{lov}] "You're *clean*," says {lov}. She isn't angry. It'd be easier. She's got something on her chest, in a towel, with one eye open. The eye looks at you.
You've got a clean shirt on. You'd give the shirt, and the house, and the left foot, for those four minutes.
[{lov}] "Come here," says {lov} after a while. "Come on. You smell ridiculous. Help me with a name."`, NAMES3()], { fact: 'You had a shower first, and missed it by four minutes', why: 'Four minutes' }],
  ['Take the phone. Ask her what she wants', { mor: 8 }, 10, [() => `You take the phone off {kit}. There's fifty thousand people behind you, and you've got a finger in your other ear.
[{lov}] "How long's left?" says {lov}. She's breathing like a sprinter.
"Nine. Plus whatever."
[{lov}] "Are we winning?"
"One up."
[{lov}] "Then go and *defend* it," says {lov}, "and then come here, and don't you dare stop for a fucking interview."
You've never defended like that. You head one off the line. On the whistle you don't stop, you just keep going, through the corner flag, through the gate, into the back of somebody's taxi.
You make it with eleven minutes to spare. She's got your hand. She doesn't give it back for an hour, and when she does, there's somebody in it.
[{lov}] "We've got a name to do," says {lov}.`, NAMES3()], { fact: 'You headed one off the line, and then you went to have a baby' }]
]);
WEEK('w_kid', { nx: 1, n: 'Eleven seconds', k: 'love', who: () => ch('love') ? 'love' : 'mom', bg: 'hotel', w: 'An away hotel, the night before', c: () => !!S.kid }, () => ch('love') ? `You see it on a hotel bed. Eleven seconds, filmed the tall way.
{Kid1} lets go of the sofa. {Kids} stands there with {kidp} arms out, like a drunk on a boat. Then one foot. Then the other one. Then {kids} sits down, hard, and looks straight into the camera, amazed.
[{lov}] "GO ON!" somebody's screaming behind it. "GO *ON!*"
It's 9.41 in the evening. You play it eleven times. You're on a bed with six pillows, four hundred miles away, in club pyjamas.
[{lov}] "Did you see?" says {lov} on the phone. She's out of breath. "Did you see it?"` : `You get {kid1} on Sundays. That's what the paper says, the one with the stamps on it. Sundays, and half of July.
You've put a rail on the bed. You've bought the wrong size of everything. You've got a hotel tonight, and a match tomorrow, and a video on your phone that somebody sent you without a word.
{Kid1} lets go of a sofa. It isn't your sofa. One foot. Then the other. Then {kids} sits down, hard, and looks into the camera, amazed.
[Mom] "Did you see it?" says your mother on the phone. "I've got it too. I got it at the same time as you."`, [
  ['"I saw it. I saw it eleven times"', { mor: 3 }, 6, () => `Neither of you says anything for a bit. You can hear {kid1} in the background, hitting a pan with something.
[${ch('love') ? '{lov}' : 'Mom'}] "You'll be there for the next one," comes down the line.
There's a match every three days till May. You both know what the next one is. It's a birthday.
You take the video with you. You watch it in the tunnel, with your thumb over the sound, when everybody else has got their headphones on. You run out with it in your head. You run like somebody who's just found out what feet are for.`, { do: () => later('w_kid2', 12), fact: '{Kid1} took {kidp} first steps while you were in a hotel' }],
  ['Get a car. Be there for breakfast', { mor: 9, fit: -8, mgr: -4 }, 12, () => `Four hundred miles. You're there at ten past four. You sit on the floor next to the cot, in the dark, in a club tracksuit, and you wait.
At six there's a hand on the bars. Then a face. {Kid1} looks at you like you're a delivery.
"Go on," you whisper. "Do it for me."
{Kids} doesn't do it. {Kids} throws a rabbit at you. {Kids} doesn't do it for two hours, and then you've got to leave, and you're at the door with your shoes in your hand when somebody bangs into the back of your knees and holds on.
You're back for the team talk. You haven't slept. You've got jam on your collar, and nobody's ever played worse and minded less.`, { do: () => later('w_kid2', 12), fact: 'You drove four hundred miles in one night to see {kid1} walk' }],
  ['Tell the coach you need to be home more', { mor: 5, mgr: -2 }, 8, () => `He's in the hotel corridor in his socks, with the tablet.
You show him the eleven seconds. You didn't plan to. You just hold the phone out.
{coach} watches it. He watches it again. He gives you the phone back.
[{coach}] "Mondays," he says. "You don't come in on Mondays. Do your recovery at home." He's already walking off. "And no stairs."
It's the only thing you ever ask him for that has nothing to do with football. You put a gate on the stairs. You're home on Mondays.`, { do: () => { later('w_kid2', 12); S.lv.mon = 1; }, fact: 'You are home on Mondays' }]
]);
WEEK('w_kid2', { nx: 1, n: 'Row four', k: 'love', who: () => ch('love') ? 'love' : 'mom', bg: 'walk', w: 'After the whistle, still in your kit', c: () => !!S.kid && awayM() === false }, () => `They've let the families down onto the grass. {Kid1}'s in a shirt that goes to the ankles, with your number on it, and headphones like a pilot.
{Kids} looks at the stand. All of it, all the way up, with {kidp} mouth open. There's still thousands of them up there.
[{f1}] "Give {kido} a ball," says {f1}. "Go on. *Give {kido} a ball.*"
Somebody rolls one over. It's as high as {kidp} knees. It goes quiet in the bottom rows. Everybody's looking. You know that quiet. You know exactly what it does to a person.`, [
  ['Let it happen', { mor: 9, fans: 6 }, 5, `{Kid1} runs at it, misses, sits down, gets up, and falls on it. The ball goes about four metres. It goes over the line.
You've scored in this ground. It was never that loud. It's *never* been that loud.
{Kid1} looks round to see who did something. Then {kids} gets it. You can see it arrive. It goes up through the shoes and into the face, and you know that look, because there's a picture of you with it, on your mother's fridge.
"Oh no," you say.
[{f1}] "Oh *yes*," says {f1}.`, { fact: '{Kid1} scored in front of the whole stand', tw: ['WE\'VE SIGNED THE KID. HERE WE GO'] }],
  ['Pick {kido} up and carry {kido} off', { mor: 6 }, 8, `You get there first. You pick {kido} up, and you turn {kidp} face into your neck, and you walk.
They clap. They think it's sweet. A few of them go "aww".
[{f1}] "Why'd you do that?" says {f1} in the tunnel. "They loved it."
"Yeah," you say.
{Kid1}'s got one hand in your collar. {Kids}'s already asleep. {Kids}'s got no idea what {kids} nearly got.
You'll let {kido} find out if {kids} likes it. There's a wall at home with nobody watching it.`, { fact: 'You carried {kid1} off the pitch before anybody could clap for {kidp} feet', why: 'You know what that quiet does' }]
]);
SCENES.push(PSC.get('w_baby'));
// Whatever the answer was: this makes it a yes.
GO.wed = () => { if (!ch('love')) return { no: 'There is nobody to ask yet. Meet somebody first, or add somebody under People.' }; if (!adult()) return { no: 'That waits for your 18th birthday. You can change your age right here.' }; ch('love').tr = Math.max(ch('love').tr || 0, 70); return { w: `${nm1('love')} says yes.`, run: () => { sayScene(wedYes(), ''); save(); draw(1); } }; };
