// Road to GOAT: week to week. What happens between two matches, when nobody's supposed to be looking.
// WEEK(id, { k: dial category, c: when, tg: words that ask for it, nx: only comes as a consequence }, text, answers). later(id, n) brings a scene back n matchdays on.
const WKS = [], later = (id, n = 2) => { (S.lat = (S.lat || []).filter(x => x.id !== id)).push({ id, at: S.y * 90 + S.s + n }); };
const dueS = () => { const n = S.y * 90 + S.s, L = S.lat || []; for (let i = 0; i < L.length; i++) if (L[i].at <= n) { const s = PSC.get(L[i].id); if (s && (s.c && !s.c() || typeof wdOk === 'function' && n - L[i].at < 4 && !wdOk(s))) { if (L[i].at < n - 12) L.splice(i--, 1); continue; } const id = L.splice(i, 1)[0].id; if (s) return id; i--; } return 0; };
function WEEK(id, m, t, o) { SCN(id, m, t, o); const s = PSC.get(id); if (!m.nx) WKS.push(s); return s; }
const roll1 = p => () => { S.dl = chance(p) ? 1 : 0; }, lov1 = () => ch('love') ? nm1('love') : S.exn || 'Somebody', lovP = k => ch('love') ? PRN('love')[k] : S['ex' + { s: 'g', o: 'o', p: 'p' }[k]] || { s: 'she', o: 'her', p: 'her' }[k], lost = n => S.sm.length >= n && S.sm.slice(0, n).every(m => m.w < 1), benched = n => S.sm.length >= n && S.sm.slice(0, n).every(m => m.st !== 'start') && !S.p.inj, awayM = () => S.sm[0] && S.sm[0].h !== S.club;
Object.assign(NPS, { cuz: ['Your cousin. Inside until next year', 'm', ['g5', 'g7', 'g9']], coach0: ['Your first coach', 'm', ['co4', 'da2', 'co3']], tee: ['Twelve. Ward four', 'm', ['k2', 'k4', 'k6']], lil: ['Twelve. From the block', 'm', ['k4', 'k2', 'k6']] });
Object.assign(TK, { lov: lov1, lovs: () => lovP('s'), lovo: () => lovP('o'), lovp: () => lovP('p'), cuz: () => np1('cuz'), coach0: () => np1('coach0'), tee: () => np1('tee'), lil: () => np1('lil'), ex: () => S.exn || 'your ex' });
const byeLove = () => { const c = ch('love'); if (!c) return; S.exn = c.n.split(' ')[0]; S.exg = PRN('love').s; S.exo = PRN('love').o; S.exp = PRN('love').p; S.chat = S.chat.filter(x => x !== c); if (S.lv?.with) S.lv.with = S.lv.with.filter(x => x !== 'love'); delete S.cht; delete S.chl; later('w_ex', 6); };

// ---------- nights ----------
WEEK('w_door', { n: 'Not them', k: 'party', who: () => cr1(0)?.id, bg: 'party', w: 'Saturday, ten past one', tg: /\b(night ?clubs?|clubbing|(?:to|hit|in|into) (?:a |the )?club(?! (?:shop|house|president|doctor))|night out|get (?:them|us|my boys) in)\b/i, c: () => adult() && crewN() > 0 && S.fame > 14 }, () => `There's sixty people in the queue and you're not in it. You haven't stood in a queue since you signed. That's the whole trick of being you now.

The doorman unhooks the rope. Then he looks over your shoulder, and he hooks it back up.

[Doorman] "You're good," he says. "Not them."

{f1} ironed that shirt on your floor, on a towel.${cw2(` {f2}'s already got one foot over the rope, and takes it back.`)}

[Doorman] "It's nothing personal," says the doorman. "It's the shoes."

Behind the glass somebody's seen you. There's a table. There's a bottle on it with a firework stuck in the top.`, [
  ['"Then it\'s not me either"', { mor: 4, mgr: 1 }, 9, () => `You walk. Nobody says a word for a whole block.

[{f1}] "They're *nice* shoes," says {f1}.

You end up on a bench at two in the morning with a paper bag of something fried. {F1} holds one shoe up to the street light and describes it like on TV, the stitching, the *heritage*, until a window goes up and somebody throws a cup of water.

There's one photo. It's out of focus. It's you with a chicken wing, crying laughing.

It gets more likes than your last goal.`, { why: 'You left with them', fact: 'A doorman would not let {crew} in because of the shoes, so you left too' }],
  ['Put two hundred in his hand', { cash: -200, aura: 2, fit: -6 }, -2, () => `It disappears into his jacket like it was never money. It turns out there's nothing wrong with the shoes.

Inside, {f1} stands against the wall all night with one drink. {F1s} holds it in front of {f1o} like a ticket.

[{f1}] "You see how they look at me?" {f1} says in the taxi. "Like I *stole* you."

You don't say anything. You'd seen it.`, { why: '"Like I stole you"' }],
  ['"Twenty minutes. I swear"', { fame: 2, mor: 2, fit: -9 }, -12, () => `It's not twenty minutes.

It's hands and teeth and somebody's perfume, and a man who keeps telling you he's in *property*. You look at your phone once. It's ten past four.

Outside there's nobody. There's a napkin under the wiper.

*took the night bus,* it says in {f1}'s handwriting. *tell the shoes i said hi*`, { why: 'It was not twenty minutes', fact: 'You left {f1} outside a club for three hours. {F1} took the night bus home' }]
]);
WEEK('w_morn', { n: 'The cone', k: 'party', who: '', bg: 'bedroom', w: 'Tuesday, 8.20 a.m.', tg: /\b(hung ?over|hangover|drunk|morning after)\b/i, c: () => adult() && S.sm.length > 1 }, () => `You wake up because somebody's breathing very loudly. It's you.

You're in the bath. There's no water in it. You've got one shoe on, and it isn't yours.

Training's in forty minutes. There's a traffic cone in the hall, and it's wearing your jacket.

Last night's coming back in pieces, and you don't like any of them. Somebody's birthday. A kebab. A *speech*. Oh God, you made a speech.`, [
  ['Cold shower, taxi, mouth shut', () => S.dl ? { fit: -10 } : { fit: -12, mgr: -6 }, 0, () => S.dl ? `First sprint, you think you're going to die. Second sprint, you *hope* so.

But nobody says anything. At the end you're flat on your back behind the goal, looking at the sky, and somebody puts a bottle of water down next to your head. There's two tablets fizzing in it.

By the time you've turned round there's only studs, walking away.` : `You make it to the third sprint. It's not even dramatic. You just stop, turn politely to one side, and you're sick on the five-metre line.

It goes so quiet you can hear the sprinklers.

[{coach}] "Go home," he says. "Come back tomorrow as a footballer."

They put the cone on the five-metre line. *Your* cone. You've got no idea how it got here.`, { do: roll1(.5), why: 'Forty minutes was never going to be enough' }],
  ['"It\'s my stomach"', { mgr: -1, fit: -3 }, 0, `The club sends a nurse. That's what clubs do now. She's at your door in nineteen minutes.

She steps round the cone. She looks at the bath. She takes your temperature, writes *stomach* in the box, and underlines it.

[Nurse] "I've got two boys," she says. "Drink all of that. This one's free. The next one I write down properly."

She stops in the hall on her way out and does up the top button on the cone.`, { why: 'She has got two boys' }],
  ['Ring him and tell him the truth', { mgr: 3, fit: 1, aura: 1 }, 0, `He listens to all of it. You even tell him about the cone.

[{coach}] "How old are you?" he says at the end.

You tell him.

[{coach}] "Then you've got about ten good years," he says, "and you've just spent one day of them in a bath. Six o'clock tonight. Alone. Bring water."

You do the whole session on an empty pitch, under one light. The fitness coach has brought a chair, a blanket and a sandwich, and he makes sure you see the sandwich.`, { att: 'phy', why: 'You told him before somebody else did' }]
]);
WEEK('w_table', { n: 'Fourteen people', k: 'party', who: '', bg: 'party', w: 'Friday, nearly three', tg: /\b(vip|bottle service|get a table|pop(?:ping)? bottles?)\b/i, c: () => adult() && S.fame > 26 && S.cash > 9000 }, `You came with two people. There's fourteen at the table.

You don't know any of them. One of them's got his arm round your neck and he's telling everybody a story about the two of you. It's a good story. It didn't happen.

Then the bill comes, in a little leather book, like a Bible.

Four thousand two hundred.

Suddenly everybody at the table needs the bathroom.`, [
  ['Pay it', { cash: -4200, mor: -3 }, 0, `You put the card in the book. The man with the arm says *legend*. He says it again, but he's already looking at the next table.

On the stairs the waitress stops you.

[Waitress] "They do it to all of you," she says. "They wait for one to come in. There was a striker in March, he paid nine. He was *crying*."

"Did they get his number?"

[Waitress] "They always get the number," she says.

In the taxi your phone lights up. *LEGEND!! same time next week??*`, { why: 'They do it to all of you' }],
  ['"I had two waters and a beer"', { cash: -40, aura: 4, fans: 2 }, 0, `You put forty on the table and get up.

"Cheap," somebody says. "Cheapest guy in the *league*, bro."

It's online before you've found your jacket. It's you, from below, counting out coins. Somebody's drawn a crown on you, and on the crown it says CHEAP.

Your mom sends you a photo of it at eight in the morning. She's had it printed.`, { msg: ['mom', 'It says here you are the cheapest man in the league. I have never been so proud'], why: 'Two waters and a beer', fol: .01 }],
  ['Leave through the kitchen', { mor: 4 }, 0, `There's steam and shouting, and a man your dad's age washing pots. He looks at you, and he looks at the door you came through, and he lifts his chin at the other one.

There's a bag of bottles in the way. You take one end of it, because it'd be weird not to.

[Man with the pots] "Left back," he says outside, and hits himself on the chest. "Me. Second division. Eleven years."

He dries his hand, gets his phone out and shows you. The picture's all squares. But you can see it: he was good. He was *really* good.

[Man with the pots] "And then," he says, and points at his knee, and shrugs.

You sit on the crates with him till his break's over. He's got a lot to say about your positioning. He's right about all of it.`, { att: 'men', fact: 'You met a former left back washing pots in a nightclub. He was right about your positioning', why: 'Eleven years, and then a knee' }]
]);
WEEK('w_weed', { n: 'The balcony', k: 'party', who: () => cr1(0)?.id, bg: 'condo', w: 'Wednesday, half past eleven at night', tg: /\b(weed|smoke|joint|blunt|get(?:ting)? high|420|spliff)\b/i, c: () => adult() && crewN() > 0 && !S.wd }, () => `You smell it on the stairs. By the time you've got the key in the door you know the whole story.

{f1}'s on your balcony with {f1p} feet up on the rail, looking at the city like it's a film.

[{f1}] "Relax," says {f1}. "It's a *balcony*. It's outside."

You get tested ten, twelve times a year. A man comes with a case. He doesn't ring first. And it stays in you for a month, they put that on a slide, there was a cartoon.

{F1} holds it out to you. {F1s}'s not pushing. Where you're from that's just manners.`, [
  ['Drop it in {f1p} drink', { mgr: 1, aura: 1 }, -2, () => `It goes *tss*.

[{f1}] "That was twenty," says {f1}.

"That was my *career*."

You both look at it, floating.

[{f1}] "Do they really stand there and watch you piss?" {f1} says after a while.

"He holds a lamp."

[{f1}] "He holds a *lamp*?"

That's it. That's the end of any sensible conversation. The neighbour bangs on the wall at one o'clock.`, { why: 'That was your career in a glass' }],
  ['Sit down next to {f1o}. Don\'t touch it', { mor: 4, mgr: -2 }, 5, () => `You sit in the smoke for an hour and go through everybody you went to school with. Who's got kids. Who's inside. Who's got kids *and* is inside.

It's a really good hour.

You wash your hair three times. On Thursday the physio's working on your neck, and his hands stop.

[Physio] "New shampoo?" he says.

He doesn't say anything else. He opens the window.`, { why: 'He opened the window' }],
  ['Take it. One time', { mor: 5, fit: -4 }, 3, () => `It's nice. That's the honest answer. For about an hour nobody in the world wants anything from you.

Then you look at your phone, and you count. Thirty days. That's four matches, maybe five. That's thirty mornings of listening for the doorbell.

[{f1}] "You okay?" says {f1}.

"Yeah," you say.

You don't sleep. At six there's a noise on the stairs, and you're standing in the hall in your underwear, not breathing, before you've even woken up.

It's the paper.`, { do: () => { S.wd = S.y * 90 + S.s; later('w_test', 1); }, fact: 'You smoked once with {f1}, and every morning since then you have listened for the doorbell', why: 'Thirty mornings' }]
]);
WEEK('w_test', { n: 'The man with the case', k: 'mates', who: '', bg: 'home', w: 'Seven a.m., your own front door', tg: /\b(drug test|doping)\b/i, c: () => adult() }, () => `He's grey, he's polite, and he's got a case. Doping control. You're allowed to put trousers on. You're not allowed to be out of his sight.

[Control officer] "Take your time," he says, and sits down on the edge of your bath with a clipboard.

${S.wd ? `Your heart's going so hard you think he must be able to see it through your shirt.

Thirty days, said the slide. You don't have to count. You've been counting every night.` : `There's a cup. There's a line on the cup. You've played in front of eighty thousand people, and you can't do *this*.

[Control officer] "It happens to everybody," he says. "Think of a river."`}`, [
  [() => S.wd ? 'Fill the cup' : 'Think of a river', () => S.wd ? S.dl ? { mor: -4 } : { mgr: -14, fans: -9, aura: -5, mor: -12 } : { mor: 3 }, 0, () => { const w = S.wd; delete S.wd; return w ? S.dl ? `He seals it. He writes a number on it. He shakes your hand.

You wait nineteen days for a letter. You don't eat. {coach} asks you twice if you're sick.

It's one page. *Negative.* You read it standing up in the hall, and then you're sitting down in the hall.

You don't tell anybody how close it was. You see him in your sleep, though. He's sitting on the edge of the bath, and he's got all the time in the world.` : `Eleven days. Then the phone, and it's not a nice voice.

They call it an *adverse finding*. It's such a small word for it. The club says *disappointed*. The league says two months. {tab} says **HIGH AND DRY** and she's got a photo of your balcony.

You train alone, at the far end, behind a hedge. They take your name off the door in the car park, with a little scraper. You didn't know it was a sticker.` : `You think of a river. You think of a river for forty minutes. He tells you about his daughter's wedding. He tells you about a goalkeeper, he can't say who, who sang.

In the end you both sing.

[Control officer] "Lovely," he says, and holds it up to the light like a wine.`; }, { do: () => { S.dl = chance(.45) ? 1 : 0; if (S.wd && !S.dl) { S.p.sus = Math.max(S.p.sus || 0, 6); paper('Two-month ban', tf('{last} has tested positive for cannabis. The player accepts the finding. {club} said they were "disappointed" and would offer support.')); fact('You were banned for two months after a doping test found cannabis'); } }, why: () => 'He did not ring first' }],
  [() => S.wd ? 'Don\'t open the door' : 'Drink three litres of water', () => S.wd ? { mgr: -5, mor: -5 } : { fit: -3 }, 0, () => S.wd ? `You lie on the floor in the hall so he can't see you through the glass. He rings for an hour. He's got a flask, you can hear him unscrew it.

Then something comes through the letter box. *Missed test: 1.* Three of those is two years.

[Control officer] "I know you're there," he says through the flap. He's not angry. "I can see your feet, son."` : `By quarter past eight you're the healthiest person alive. You can't stop. He's got to go out to his car for a second cup.

"It's too thin," he says, holding it up. "It's basically a *lake*. I've got to wait until you've had something to eat."

So he has breakfast with you. He has the good jam. He stays till eleven.`, { do: () => { if (S.wd) { S.mist = (S.mist || 0) + 1; delete S.wd; if (S.mist > 2) { S.mist = 0; S.p.sus = Math.max(S.p.sus || 0, 20); fact('Three missed doping tests. A long ban'); } else fact('You hid on your hall floor from the man with the case. That counts as one missed test'); } }, why: () => 'He could see your feet' }]
]);

// ---------- somebody ----------
const newLove = g => { const c = addPerson('love', g, 'Somebody you just met', pick(g === 'f' ? ['Intensive care nurse. Works nights, swears beautifully, falls asleep in the cinema.', 'Fixes violins for a living. Hates being photographed. Eats off your plate.', 'Junior lawyer, defends people nobody likes. Never loses an argument and never drops one.'] : ['Paramedic. Works nights, laughs at the wrong moments, always hungry.', 'Cook in a kitchen you can\'t afford to be late for. Burnt forearms, no patience, very kind.', 'Teaches history to fourteen-year-olds. Nothing you do can embarrass him.'])); c.tr = 48; S.lvg = g; return c; };
const metN = g => () => { newLove(g); const p = PRN('love'), n = nm1('love'); return `The other one gives up around midnight. The boat never gets settled.

[${n}] "You laugh at everything people say," says ${n}. "Did you know that? You've got a *work* laugh."

"I haven't laughed once."

[${n}] "I know," ${p.s} says. "That's why I'm still here."

You've got training. ${p.S}'s got a shift that starts at six. You both say so, several times, and nobody goes anywhere.

You kiss at a bus stop at ten to four, and it's a while before either of you notices that you're doing it underneath your own face. It's two metres high. It's selling *yoghurt*.

[${n}] "Oh, that's *horrible*," says ${n}, looking up at it. And does it again.`; };
WEEK('w_some', { n: 'Can a good person own a boat', k: 'love', who: '', bg: 'pent', w: 'Friday night, a roof', tg: /\b(somebody new|someone new|meet (?:a |some ?)(?:girl|guy|boy|one|body|woman|man)\w*|flirt\w*|shorty|tinder|dating app|find (?:me )?a (?:girl|boy)friend|new girl)\b/i, c: () => adult() && !ch('love') && !prof().nolove }, `It's a birthday, on a roof, and you don't know whose.

There's two people by the rail having a fight about whether a good person can own a boat. They're really going at it. Then both of them look at you at the same moment.

"You," says the woman. "Neutral judge. Can they?"

"Don't ask that one," says the man. "Look at the shoes. That's somebody who's *about* to own a boat."`, [
  ['Stay and argue with her', { mor: 6, fit: -5 }, 0, metN('f'), { who: 'love', fact: () => `You met ${nm1('love')} on a roof, in the middle of an argument about boats`, why: 'You have got a work laugh, apparently' }],
  ['Stay and argue with him', { mor: 6, fit: -5 }, 0, metN('m'), { who: 'love', fact: () => `You met ${nm1('love')} on a roof, in the middle of an argument about boats`, why: 'You have got a work laugh, apparently' }],
  ['"I\'ve got training." Go home', { mgr: 2, fit: 5 }, 0, `It's the most grown-up thing you've said all week.

You're in bed by midnight, sober, on a Friday, with your phone in the other room. Four streets away there's a party, and two people on it are still arguing about you.

You can't sleep anyway. You lie there and think about boats.`, { why: 'In bed by midnight on a Friday' }]
]);
WEEK('w_bar', { n: 'Room 411', k: 'love', who: '', bg: 'hotel', w: 'An away match, half past one at night', tg: /\b(cheat|hotel bar|affair|one night)\b/i, c: () => adult() && ch('love') && awayM() && trOf(ch('love')) > 30 && !S.cht }, () => `You can't sleep. You never can after an away match. The hotel bar's still open, and there's one person in it, reading an actual book.

[Stranger] "You're either a footballer or you're going to a funeral," the stranger says without looking up. It's the club suit.

You're good at this. That's the problem. It's easy, and it's warm, and nobody in the world knows where you are. Your phone's face down on the bar. The last thing on it is from nine o'clock, from {lov}: *night. dont forget the thing with my sister saturday x*

[Stranger] "I'm in 411," says the stranger after a while, and puts a bookmark in.`, [
  ['Go to your own room', { mor: 1 }, 4, () => `You lie on top of the covers with your shoes on, and you read that *x* about forty times.

Then you ring. It rings for ages.

[{lov}] "What's wrong?" says {lov}.

"Nothing."

[{lov}] "It's two in the morning."

"I know. What do I have to bring on Saturday?"

It's quiet for a long time. You can hear sheets.

[{lov}] "A salad," {lov} says. You can hear {lovo} smiling. "You absolute *freak*."`, { why: 'A salad' }],
  ['411', { mor: 3, aura: 1 }, 0, () => `There's a mirror in the lift. You look at your shoes the whole way up.



In the morning there's a thin line of light under the curtain, and you lie there and wait to feel something. What you feel is hungry.

The book's on the chair. You read the last page, because you can't help it. Everybody dies.

It's twenty to seven when you pull the door shut behind you. The corridor's empty. There's only a man at the far end with a camera bag, waiting for the lift, and he says good morning to you like you've done him a favour.`, { do: () => { S.cht = 1; npc('cam'); later('w_bar2', 2); }, fact: 'You did not go back to your own room after an away match. Somebody saw you', why: 'He said good morning like you had done him a favour' }],
  ['Stay and talk. Only talk', { mor: 4, fit: -5 }, -1, () => `You talk till four. You haven't talked like that to anybody in a year. Not about football, about whether you'd want to know the day you die.

"I'm with somebody," you say at some point.

[Stranger] "I know," says the stranger. "You've got a phone that's face down on a bar."

You say goodnight at the lift like two people in an old film.

It's only on the plane that you think about the man in the corner with the camera bag, and how long one drink had lasted him.`, { do: () => { S.cht = 2; npc('cam'); later('w_bar2', 2); }, fact: 'You talked to a stranger in a hotel bar until four in the morning. Nothing happened, and somebody photographed it', why: 'One drink, all night' }]
]);
WEEK('w_bar2', { nx: 1, n: 'Page seven', k: 'love', who: 'love', bg: 'papers', w: 'Thursday, the kitchen table', c: () => ch('love') && !!S.cht }, () => `{lov}'s sitting at the table with {lovp} coat still on. There's a newspaper. {Lovs}'s folded it so there's only one picture showing.

${S.cht === 1 ? `It's a corridor. It's twenty to seven, there's a clock on the wall. It's you, pulling a door shut very quietly, with your shoes in your hand. 411, it says, in little gold numbers.` : `It's you in a hotel bar. You're laughing at something, you've got your head right back. Somebody's hand is on the book, and it's about four centimetres from yours.`}

*READ ANYTHING GOOD?* says the headline. By {tab}.

[{lov}] "Page seven," says {lov}. "You look nice. The light's nice."`, [
  ['Tell the truth. All of it', () => S.cht === 1 ? { mor: -8 } : { mor: 2 }, () => S.cht === 1 ? -34 : 6, () => S.cht === 1 ? `It takes about a minute and a half. It's amazing how short it is.

{Lovs} doesn't shout. {Lovs} asks one question.

[{lov}] "Did you think about me?" says {lov}. "Before. In the lift."

"Yes."

[{lov}] "See, that's *worse*," says {lov}.

{Lovs} sleeps on the couch. No: you sleep on the couch. You're not going to be the one with the bed. You lie there for eleven nights, and on the twelfth there's a blanket on it that wasn't there before. It's not a good sign or a bad sign. It's a blanket.` : `You tell all of it, and it sounds exactly like a lie. Two people in a hotel bar till four, talking about *death*.

[{lov}] "What was the book?" says {lov}.

You tell {lovo}. You tell {lovo} what happens at the end.

{Lovs} looks at you for a really long time.

[{lov}] "Nobody'd make that up," {lovs} says at last. "It's too boring." And {lovs} takes {lovp} coat off.`, { do: () => { if (S.cht === 1 && ch('love')) later('w_two', 4); S.cht = 0; }, fact: () => S.dl === 9 ? '' : 'You told {lov} the truth about the hotel', why: 'A minute and a half' }],
  ['"It\'s nothing. You know what they\'re like"', { aura: -1, mor: -4 }, () => S.cht === 1 ? -16 : -9, () => S.cht === 1 ? `[{lov}] "Okay," says {lov}.

That's all. {Lovs} makes coffee. {Lovs} makes *you* a coffee, too. You stand there with it in your hand and you think: that was easy.

In the night you wake up, and {lovs}'s awake. {Lovs}'s lying on {lovp} side, looking at you, in the dark. You don't know for how long.

[{lov}] "Nothing," {lov} says. "Go back to sleep."` : `It *is* nothing. It really is. And it comes out of your mouth like something you'd learned on a course.

[{lov}] "You could have just told me who it was," says {lov}. "I'd have believed you. I *wanted* to."`, { do: () => { if (S.cht === 1) { S.chl = 1; later('w_two', 3); } S.cht = 0; }, why: 'That was too easy' }],
  ['"You\'re going to believe *them*?"', { mor: -5 }, () => S.cht === 1 ? -26 : -13, () => `You're loud. You can hear how loud you are. The neighbour's radio goes off.

[{lov}] "I haven't said anything," {lov} says. "I said the light was nice."

And that's true. {Lovs} hasn't accused you of one single thing. You've done it all by yourself.

You go out and drive around for two hours. When you come back the newspaper's been cut up. There's a shopping list written on the back of your face.`, { do: () => { if (S.cht === 1) later('w_two', 3); S.cht = 0; }, why: 'Nobody had accused you of anything yet' }]
]);
WEEK('w_two', { n: 'Two bags', k: 'love', nx: 1, who: 'love', bg: 'home', w: 'Sunday night, after the match', c: () => adult() && ch('love') }, () => `There's two bags in the hall. They're not big. That's what gets you. All that time, and it fits in two bags.

[{lov}] "I'm not angry," says {lov}. "I was angry for weeks. That was the good bit. That was when I still thought it'd go somewhere."

On the fridge there's a photo with only one magnet on it now. It's hanging crooked. You're both on it, squinting.

[{lov}] "I made a list," says {lov}. "Of times I ate dinner on my own. I stopped at forty."`, [
  ['"Stay. Please. Give me until summer"', () => S.dl ? { mor: 4 } : { mor: -9 }, () => S.dl ? 14 : 0, () => S.dl ? `{Lovs} stands there with a hand on one of the bags.

[{lov}] "What's different in summer?" says {lov}.

You haven't got an answer. You say that. You say, *I haven't got an answer, I just can't stand here and watch you put your coat on.*

{Lovs} doesn't unpack. {Lovs} leaves both bags right there, in the hall, and goes to bed.

You step over them every morning for nineteen days. On the twentieth they're gone, and for one second your heart stops. And then you hear the washing machine.` : `[{lov}] "That's sweet," says {lov}, and it's the worst word {lovs} could have picked.

{Lovs} kisses you on the side of the head, like you'd kiss a kid with a temperature.

You listen to the bags go down the stairs. One of them's got a broken wheel. You were always going to fix it.`, { do: () => { S.dl = chance(clamp((trOf(ch('love')) - 8) / 60, .08, .8)) ? 1 : 0; if (!S.dl) byeLove(); }, fact: () => ch('love') ? '{lov} nearly left you. The bags stood in the hall for nineteen days' : '{ex} left with two bags. One had a broken wheel you never fixed', why: 'Forty dinners' }],
  ['Carry the bags down', { mor: -8, aura: 1 }, 0, () => `You take the one with the broken wheel.

The taxi's got its lights on. The driver recognises you, and he turns the radio off, and you'll always be grateful for that.

[{ex}] "You were always so *nice*," {ex} says through the window. "That's the thing. I never had one single thing I could point at."

You stand on the kerb in your socks until the lights go round the corner.

It's the nicest thing anybody's ever said to you, and you can't sleep for a week.`, { do: byeLove, fact: '{ex} left. You carried the bags down in your socks', why: 'You were always so nice' }],
  ['"Fine. Go, then"', { mor: -7, aura: 2 }, 0, () => `[{ex}] "There it is," says {ex}. Almost like it's a relief.

The door doesn't slam. You'd have liked it to slam.

In the morning there's a key on the mat, with a bit of red thread on it, so you'd know which one it was. It was always so easy to mix them up.`, { do: byeLove, fact: '{ex} left, and you said "Fine"', why: 'You said "Fine"' }]
]);
WEEK('w_late', { n: 'Nine days', k: 'love', who: 'love', bg: 'home', w: 'A Wednesday, five to eight', c: () => adult() && ch('love') && PRN('love').s === 'she' && trOf(ch('love')) > 52 && S.y * 100 + S.s - (ch('love').at || 0) > 12 && !S.lte }, () => `She says it while you're brushing your teeth, so you've got a mouth full of foam.

[{lov}] "I'm late," says {lov}.

"For what?" you say.

She just looks at you in the mirror.

*Oh.*

[{lov}] "Nine days," she says.

There's a paper bag from the pharmacy on top of the washing machine. It's been there since Saturday. You've walked past it since Saturday. You'd thought it was vitamins.`, [
  ['Sit down on the edge of the bath with her', { mor: 3, mgr: -1 }, 13, () => `It takes three minutes. That's what it says on the box. You've had three minutes of extra time that felt shorter.

"If it's…" you say.

[{lov}] "I know."

"Whatever you want. You decide. I'm not going anywhere. I'm sitting on a *bath*."

She's got your hand and she's crushing it.

One line.

She breathes out like somebody coming up from under water. Then she's crying, and you don't know which kind it is, and neither does she.

[{lov}] "Are you relieved?" she says into your neck.

"Yeah. Are you?"

[{lov}] "Yeah," says {lov}.

And then neither of you throws the thing away. It lies on the washing machine for a week.`, { do: () => { S.lte = 1; }, fact: 'You and {lov} waited three minutes on the edge of a bath. One line', why: 'You sat down on the bath' }],
  ['"Are you sure?"', { mor: -2 }, -9, () => `There's a list of wrong things to say, and that's number one on it. It's in bold.

[{lov}] "Am I *sure*," says {lov}. "No, I just thought it'd be a fun thing to say."

She goes into the bathroom and locks the door. You sit on the floor on the other side of it with toothpaste drying on your chin.

After a long time a hand comes out underneath, and there's a little white stick in it. One line.

"I'm sorry," you say to the hand.

The hand gives you the finger. But it takes a second to go back in.`, { do: () => { S.lte = 1; }, fact: 'You asked {lov} "Are you sure?" through a mouth full of toothpaste. One line, in the end', why: 'Number one on the list' }],
  ['"I\'ve got training. Can we do this tonight?"', { mgr: 1, mor: -6 }, -22, () => `She nods. She holds the door for you. She even says *good luck*, and you're in the car before you hear it.

She sends you a photo at half past nine. You're standing in the tunnel, in your boots. It's a little white stick on a washing machine. One line.

And under it:

*youre off the hook*`, { do: () => { S.lte = 1; later('w_two', 5); }, fact: 'You went to training. {lov} did the test alone and wrote "youre off the hook"', why: 'You were in the car before you heard it' }]
]);
WEEK('w_dad', { n: 'The other end of the table', k: 'love', who: 'love', bg: 'dinner', w: 'Sunday lunch, {lov}\'s parents', c: () => adult() && ch('love') && trOf(ch('love')) > 44 && !S.fil }, () => `{lov}'s father drives the number 14 bus, and he's supported the other lot for fifty-one years. He's put his scarf on for it. To *lunch*.

He's cooked. He's given you the smallest piece. He watches you eat it.

[{lov}'s father] "What will you do after?" he says.

"After lunch?"

[{lov}'s father] "After your *knee*," he says.

[{lov}] "Dad," says {lov}.

[{lov}'s father] "Everybody's got a knee," says {lov}'s father. "I'm just asking the boy what's his plan."`, [
  ['"I haven\'t got one"', { mor: 1 }, 8, () => `He puts his fork down.

[{lov}'s father] "Thank you," he says. "The last one said *investments*."

He gets up, goes into the kitchen, and comes back with the pan. He gives you what's left in it. That's a lot. That was *his*.

At the door he takes the scarf off, folds it up, and for one insane second you think he's going to give it to you.

[{lov}'s father] "Don't be stupid," he says.`, { do: () => { S.fil = 1; }, fact: '{lov}\'s father drives the 14 bus, supports the other lot, and gave you his lunch', why: 'The last one said "investments"' }],
  ['"I\'ll drive the 14"', { aura: 3, mor: 2 }, 6, () => `It's dead quiet. {Lov} has stopped chewing.

[{lov}'s father] "You'd need a D licence," he says.

"I could get a D licence."

[{lov}'s father] "You'd never hold the timetable through the market. *Nobody* holds the timetable through the market."

He draws it for you, on the tablecloth, with the handle of a spoon. The market. The lights. The one stop with no shelter. It takes forty minutes. {Lov}'s mother cries a bit. She says he hasn't talked this much since the war memorial moved.`, { do: () => { S.fil = 1; }, fact: 'You told {lov}\'s father you would drive his bus one day. He drew you the route on the tablecloth', why: 'Nobody holds the timetable through the market' }],
  ['"Ask me again when I\'ve scored against your lot"', { aura: 5, mor: 1 }, -2, () => `He laughs. It's not a nice laugh. He points his knife at you, and there's a potato on it.

[{lov}'s father] "I'll be there," he says. "Row nine. I'll be the one *whistling*."

[{lov}] "That went well," says {lov} in the car.

"Did it?"

[{lov}] "He gave you a potato," she says.`.replace(', she says', () => `, {lovs} says`), { do: () => { S.fil = 1; }, fact: '{lov}\'s father will be in row nine, whistling', why: 'He gave you a potato' }]
]);
WEEK('w_ex', { n: 'Our time together', k: 'love', nx: 1, who: '', bg: 'papers', w: 'Friday, half past five', c: () => adult() && !!S.exn && !ch('love') }, () => `It's a number you don't know.

[{tab}] "Hi, love, it's {tab}," says the voice. "Just a courtesy call. We're running something tomorrow about you and {ex}. *Our time together.* It's quite sweet, actually. Mostly."

There's paper.

[{tab}] "It says you cry after defeats. It says you sleep with the light on. Do you want to say anything?"`, [
  ['"It\'s true. Both. Write it down"', { aura: 4, fans: 5, mor: 1 }, 0, () => `She doesn't say anything for a second. You can hear that she hasn't got a box for that.

[{tab}] "You don't want to… *deny* it?" says {tab1}.

"Why? It's true. It's a small light. It's shaped like a moon."

They run it anyway. It's page nineteen. By Sunday four other players have written about what *they* sleep with. A centre back with a broken nose has got a stuffed rabbit.

There's a bag on your doorstep on Monday. Thirty-one night lights.`, { fact: 'You told {tab} it was true: you cry after defeats and sleep with a light on', tw: ['so he sleeps with a little moon light on. i would die for this person'], why: 'There was no box for that' }],
  ['Ring {ex}', { mor: -2 }, 0, () => `[{ex}] "It wasn't me," {ex} says before you've said a word. "I swear on my mother. It was Bea. I told Bea *one* thing, I was drunk, and she's got rent."

You believe it.

[{ex}] "Did they put in the thing with the light?" says {ex}.

"Yeah."

[{ex}] "I'm so sorry about the light."

You don't hang up. ${S.exg === 'he' ? 'He' : 'She'} doesn't either. You both listen to nothing for a while, like you used to.`, { fact: '{ex} did not sell the story. It was a friend with rent to pay', why: 'You listened to nothing for a while, like you used to' }],
  ['"Print it, and you\'ll hear from my lawyer"', { cash: -6000, mgr: 1, aura: 1 }, 0, () => `{law1} writes a letter. It's a beautiful letter. It's got the word *forthwith* in it.

They don't print the story. They print the letter.

*WHAT IS {LAST} HIDING?*`.replace('{LAST}', () => last().toUpperCase()), { why: 'They printed the letter' }]
]);

// ---------- money ----------
WEEK('w_chain', { n: 'It sounds like rain', k: 'money', who: () => cr1(0)?.id, bg: 'market', w: 'Thursday, a door with no sign', tg: /\b(chains?|jewel\w*|diamonds?|iced? out|drip)\b/i, c: () => S.cash > 42e3 && !S.chn && crewN() > 0 }, () => `They have to buzz you through two doors. The jeweller's called Sonny. He's got a magnifying glass on a string and a baseball bat on two hooks, and he doesn't explain either of them.

He puts a black cloth on the counter and pours a chain on to it. It sounds like rain.

{f1} stops breathing.

[Sonny] "Thirty-eight," says Sonny. "For you, thirty-four."

It's heavy. It's *cold*, and then in about ten seconds it isn't, it's exactly as warm as you are.

You know what your mother makes in a year. You wish you didn't, right now.`, [
  ['Buy it', { cash: -34000, aura: 7, mor: 3 }, 1, () => `You wear it out of the shop. You wear it in the shower, to see.

[Mom] "What's that?" says your mother on the phone, with her nose right up against the screen.

"It's a chain."

[Mom] "How much?"

"Four hundred."

She's quiet for a while.

[Mom] "It's very nice," says your mother, in the voice she uses for the neighbour's cooking. "Don't wear it on the train."`, { do: () => { S.chn = 34; bag('The chain', 'Thirty-four thousand. It takes about ten seconds to get warm.')(); later('w_gun', 4); }, fact: 'You bought a chain for thirty-four thousand and told your mother it was four hundred', why: 'It got warm in ten seconds' }],
  [() => cw2('Three thin ones, for {crew}', 'A thin one, for {f1}'), { cash: -9600, mor: 4, team: 0 }, 10, () => `You didn't plan it. You just heard yourself say it.

Nobody says anything in the car. ${cw2(`{f2}'s looking out of the window with a hand flat on {f2p} chest, like in the national anthem.`, `{f1}'s looking out of the window with a hand flat on {f1p} chest, like in the national anthem.`)}

[{f1}] "My mom's going to ask who died," says {f1}, and has to cough.

You never see one of ${cw2('them', '{f1o}')} without it again. Not in the shower, not in the sea. Not in the hospital.`, { do: () => { S.chn = 3; crewL().slice(0, 3).forEach((c, i) => i && trust(c.id, 9)); bag('The thin chains', 'One each. Nobody has ever taken theirs off.')(); }, fact: 'You bought {crew} a thin gold chain each. Nobody has ever taken theirs off', why: 'You did not plan it' }],
  ['"Can you put it on the scale?"', { aura: 4, mor: 1 }, 2, () => `Sonny looks at you. He looks at {f1}. He takes his glass off and folds the string round it.

[Sonny] "Most people don't ask that," he says.

"My uncle sold scrap."

He puts it on the scale. He turns the scale round. You do the sum on your phone, and it's eleven thousand. It's eleven thousand of gold and twenty-three thousand of *Sonny*.

[Sonny] "You want a coffee?" says Sonny, with real respect.`, { fact: 'You asked a jeweller to put the chain on the scale. Nobody ever asks that', why: 'Your uncle sold scrap' }]
]);
WEEK('w_bail', { n: 'You have fifteen minutes', k: 'drama', who: () => cr1(0)?.id, bg: 'police', w: '3.12 a.m., an unknown number', tg: /\b(jail|bail|arrested|lock(?:ed)? up|police station)\b/i, c: () => crewN() > 0 && S.cash > 14e3 && S.sm.length > 3 && !S.bal }, () => `[{f1}] "Don't say my name," says {f1}. "They record it."

There's an echo. Somebody behind {f1o} is singing, very badly, the same line over and over.

[{f1}] "I was holding a bag," says {f1}. "That's *all*. I was holding a bag for somebody, for two minutes."

"What was in it?"

It's the longest silence you've ever paid for.

[{f1}] "I can't answer that on this phone," {f1} says.

Ten thousand and {f1s}'s out by breakfast. If not, it's Monday. It's Friday.`, [
  ['Send it. Now', { cash: -10000, mor: -1 }, 8, () => `You do it from the edge of the bath, with your thumb. It asks if you're sure you know this person.

{F1} rings at seven, from outside. You can hear birds.

[{f1}] "I'll pay you back," {f1} says.

"I know."

You both know. You both know it so hard that neither of you says anything for a bit.

[{f1}] "I asked whose bag it was," says {f1}. "He said: *don't worry, your friend's got money.*"`, { do: () => { S.bal = 1; }, fact: 'You paid ten thousand to get {f1} out. {F1s} was holding a bag for somebody who knew you had money', why: '"Your friend\'s got money"' }],
  ['Ring {law}', { cash: -2500, mor: -1 }, 4, () => `She answers like she's been sitting next to the phone.

[{law}] "Has {f1s} signed anything?" says {law1}. "No? Good. Tell {f1o} to be boring."

She's there at six, with wet hair. She's got {f1o} out by nine and it's cost a quarter of what they asked. She hands you a bill and a chewing gum.

[{law}] "It wasn't your bag," she says. "But you're the reason there was one. You know that? People like that don't pick a friend. They pick whose friend it is."`, { do: () => { S.bal = 1; npc('law'); }, fact: 'A lawyer called {law} got {f1} out. She said they had picked {f1o} because of you', why: 'They pick whose friend it is' }],
  ['"I can\'t. You\'ll have to sit it out"', { mor: -5, mgr: 1 }, -15, () => `You can hear {f1o} nodding. It's stupid, but you can.

[{f1}] "Yeah," {f1} says. "No, yeah. Monday's fine."

The voice cuts in that says you've got one minute left.

[{f1}] "What did you do today?" says {f1}, quickly. "Just tell me something normal."

You tell {f1o} about the canteen. You tell {f1o} it was fish.

[{f1}] "Fish," says {f1}, like it's the best thing in the wo

*This call has ended.*`, { do: () => { S.bal = 1; }, fact: 'You left {f1} in a cell until Monday. {F1s} asked you to say something normal', why: 'It was fish' }]
]);
WEEK('w_tax', { n: 'The red pen', k: 'money', who: '', bg: 'papers', w: 'Tuesday, an office with one plant', tg: /\b(tax|taxes|accountant|save money|invest\w*)\b/i, c: () => S.cash > 9e4 && !S.acc && S.s > 6 }, () => `She's got a red pen and a jar of boiled sweets. She's called Mrs Okafor, and she does the books for eleven players and one bishop.

[Mrs Okafor] "How much money do you have?" she says.

You tell her. You've got the number ready, you look at it most nights. ${money(S.cash)}.

She writes it down. She draws a line straight through it and writes another number next to it. It's about half.

[Mrs Okafor] "That's what you have," she says. "The rest isn't yours. You're just *carrying* it."

She pushes the jar across.

[Mrs Okafor] "Have one," she says. "People usually need one."`, [
  ['"What do I do?"', () => ({ cash: -Math.round(S.cash * .16), mor: 2 }), 0, `[Mrs Okafor] "Nothing," she says. "You do nothing, and you do it for ten years. You buy a very boring flat and let it to a very boring dentist."

It's the best advice anybody's given you all year, and you're annoyed for a week.

You put the red number up inside your locker. {pal2} asks if it's a phone number.`, { do: () => { S.acc = 1; }, fact: 'Mrs Okafor does your money now. She says do nothing for ten years, and buy a boring flat', why: 'You are just carrying it' }],
  ['"My cousin does it"', { mor: 1 }, 0, `[Mrs Okafor] "Does he," says Mrs Okafor.

She closes the folder. She puts the top back on the pen, and it goes *click*, and you'll remember that click.

[Mrs Okafor] "Take another sweet," she says. "For later."`, { do: () => { later('w_tax2', 16); }, why: '"For later"' }]
]);
WEEK('w_tax2', { n: 'For later', k: 'money', nx: 1, who: 'mom', bg: 'papers', w: 'A Thursday, registered post', c: () => !S.acc && S.cash > 2e4 }, () => `It's a grey envelope with a little window. It's always the ones with the window.

You read the number. You read it with your finger under it, like at school. ${money(S.cash * .42)}. Within fourteen days.

You ring your cousin. The number you have dialled is not available.

There's a boiled sweet in the pocket of that jacket. It's been there since the autumn.`, [
  ['Pay. Then ring Mrs Okafor', () => ({ cash: -Math.round(S.cash * .42), mor: -4 }), 0, `She picks up on the second ring.

[Mrs Okafor] "Fourteen days?" she says. "They always say fourteen. Bring the envelope. Bring *all* the envelopes, the ones in the drawer as well."

You hadn't said anything about a drawer.`, { do: () => { S.acc = 1; }, fact: 'Your cousin did your taxes, and then his number was not available. It cost you nearly half', why: 'It is always the ones with the window' }],
  ['Put it in the drawer', { mor: -2 }, 0, `It's a good drawer. It's deep.

It's in the paper nine days later. *TAXING TIMES.* There's a photo of you getting out of a car, and an arrow pointing at the car.

Then there's a second envelope. It's the same number, with a bit on top. They'd underlined the bit on top.`, { do: () => { fx({ cash: -Math.round(S.cash * .5), fans: -4, mgr: -2 }); S.acc = 1; }, fact: 'You put the tax letter in a drawer. The second one was bigger', why: 'It is a good drawer' }]
]);
WEEK('w_token', { n: 'Your face on a coin', k: 'money', who: '', bg: 'dinner', w: 'Monday, a very white office', tg: /\b(crypto|coin|token|nft)\b/i, c: () => S.fame > 32 && !S.tok }, () => `There's two of them, and they've got the same trainers.

[Man in white trainers] "It's not a coin," says one. "It's a *community*."

It's got your face on it. They've already made it. It spins. It's called **${last().slice(0, 4).toUpperCase()}**.

[Man in white trainers] "You post twice," says the other one. "Two-fifty up front. That's thousand."

You ask what it's for.

They look at each other.

[Man in white trainers] "What's a *dollar* for?" the first one says.`, [
  ['Sign. Post twice', { cash: 250000, fame: 3, aura: -2 }, 0, `You post twice. It takes eleven seconds. It's the easiest quarter of a million anybody ever made.

It goes up for nine days. People send you screenshots. There's a guy with a baby who's put in his *car*.

You ring the two of them, just to ask how it's going. A machine tells you the office is closed for the holidays. It's a Tuesday. It isn't a holiday.`, { do: () => { S.tok = 1; later('w_token2', 5); }, fact: 'You posted twice about a coin with your face on it, for two hundred and fifty thousand', why: 'Eleven seconds' }],
  ['"What happens to the people who buy it last?"', { aura: 5, mgr: 1, fans: 2 }, 0, `It's a really white room. You can hear the fridge.

[Man in white trainers] "That's a very… *negative* way of looking at it," says the first one.

"But what happens to them?"

The other one's started putting the cables back into his bag. He does it nicely, he winds them round his hand.

Two months later it's in the news, with another player's face on it. He's crying. You know him a bit. He's a nice guy. Nobody told him to ask.`, { do: () => { S.tok = 2; }, fact: 'You asked two men with a coin what happens to the people who buy last', why: 'Nobody told the other one to ask' }]
]);
WEEK('w_token2', { n: 'The man in the car park', k: 'money', nx: 1, who: '', bg: 'carpark', w: 'After training, by your car', c: () => S.tok === 1 }, `He's not a crazy person. That's the first thing you see. He's ironed his shirt.

He's got a piece of paper in a plastic sleeve. It's a graph. It goes up like a mountain, and then there isn't any more mountain.

[Man with the plastic sleeve] "I don't want an autograph," he says. "I just want to ask you one thing. Did you *know*?"

It's nineteen thousand. It was for a kitchen. He tells you about the kitchen. You'd rather he hit you.

[Man with the plastic sleeve] "I thought, he wouldn't," says the man. "I've watched you since you came. I thought, that one wouldn't."`, [
  ['"No. But I didn\'t ask, either"', { mor: -4, aura: 1 }, 0, `He nods for a long time.

[Man with the plastic sleeve] "Okay," he says. "Thank you for not saying something else."

He walks to the bus stop. He's still got the plastic sleeve, he doesn't know where to put it.

There's nine thousand others. You know that because you looked it up, that night, on the floor of the hall.`, { do: () => { S.tok = 3; }, fact: 'A man lost his kitchen money on the coin with your face on it. You told him you had not asked', why: 'That one wouldn\'t' }],
  ['Give it back. All of it, to all of them', () => ({ cash: -Math.min(250000, Math.max(0, S.cash)), fans: 9, aura: 8, mor: 6 }), 0, () => `{law1} says nobody's ever done that. She says it twice. She has to look up *how*.

It takes four months and a woman with a spreadsheet. It doesn't cover everybody. It covers him.

He sends you a photo. It's a kitchen. It's really ugly. It's *orange*. There's a woman standing in it with her arms folded, trying not to smile.`, { do: () => { S.tok = 3; }, fact: 'You gave back the quarter of a million from the coin. A man sent you a photo of an orange kitchen', news: ['{last} pays it back', 'In what lawyers call an unusual step, {last} has returned the full fee from a collapsed digital token to the people who lost money on it. "I put my face on it," the player said. "So it\'s mine."'], why: 'You put your face on it' }],
  ['Get in the car', { aura: -3, mor: -6 }, 0, `You lock the doors. It makes that noise, all four at once.

He doesn't bang on the window. You'd been ready for that. He steps back, so you can get out of the space. He even waves you out, he's looking behind you for cars. He's just a polite man.

You're on the motorway before you notice you've been driving in second gear.`, { do: () => { S.tok = 3; }, fact: 'A man lost his kitchen money on your coin. You locked the car doors, and he waved you out of the space', why: 'All four at once' }]
]);
WEEK('w_bets', { n: 'Responsibly', k: 'money', who: 'agent', bg: 'studio', w: 'Wednesday, a green room', tg: /\b(?:betting|gambling|casino) (?:ad|advert|sponsor|deal|brand|company|commercial)\w*\b/i, c: () => adult() && S.fame > 30 && !S.btb }, () => `Four hundred thousand. For one day. You've got to sit on a gold chair, throw a pair of dice at the camera and say *GAME ON*.

At the bottom, very small, it says *please play responsibly*.

You know somebody who plays. Everybody knows somebody. Yours was {old}, from home, who ran next to your bike when you learned. He lost the van. Then he lost the flat. He'd still text you every Saturday: *who u got.*

[Director] "Bigger," says the director. "Give me more *teeth*."`, [
  ['GAME ON', { cash: 400000, fame: 4, mor: -4, fans: -2 }, 0, `They use take thirty-one. You've got so many teeth.

It's on every bus. It's on your bus. It's on during your own matches, at half-time, *you*, on the gold chair, while the real you's downstairs with ice on your foot.

On Saturday there's a text from {old}.

*nice ad,* it says. *who u got*`, { do: () => { S.btb = 1; }, fact: 'You did a betting advert on a gold chair. {old}, who lost his flat to it, texted "nice ad"', why: 'So many teeth' }],
  ['Get off the chair', { mgr: 2, aura: 4, mor: 3 }, 0, () => `It's a strange walk, out of a studio, in somebody else's gold jacket. Nobody stops you. They think you're going to the toilet.

${ch('agent') ? `[{agent}] "Four. Hundred. *Thousand*," says {agent} on the phone. Then there's a long breath. "My dad," says {agent}. "It was dogs, with him. Come on, I'll pick you up."` : `You sit on a wall outside in a gold jacket and eat a banana from the catering. Four hundred thousand. You say it out loud a few times. It doesn't get any smaller.`}

You still have the jacket. You ring {old} from it.`, { do: () => { S.btb = 2; }, fact: 'You walked out of a betting advert worth four hundred thousand, in a gold jacket', why: 'You rang {old} from it' }]
]);
WEEK('w_rob', { n: 'Eleven minutes', k: 'drama', who: 'mom', bg: 'home', w: 'After the away match, midnight', tg: /\b(burglar\w*|robbed|break[- ]?in|stolen)\b/i, c: () => awayM() && S.fame > 30 && !S.brk && !(typeof tmOn === 'function' && tmOn('sec')) && !['hotel', 'digs', 'host', 'mom'].includes(homeK()) }, () => `The door's open. Not broken. Just open, like somebody's popped out for milk.

They knew you weren't there. *Everybody* knows you're not there, it's on television. There's a clock on it in the corner.

${withL().length ? `And {bf} was there. In the bathroom, with the door locked and one foot against the bath, holding a hairdryer like a gun. {Bfs} listened to them for eleven minutes. {Bfs} says they were really *quiet*. {Bfs} says one of them wiped his feet.` : `The neighbour's camera's got them. Two men and a wheelie bin. Eleven minutes. One of them holds the gate open for the other.`}

They've left the television. They've taken your watch and your passport${S.chn === 34 ? ` and the chain` : ''}. And a shirt. It was in a frame. It's the one from your first match, and it's still got the mud on it.

It's not worth anything. That's what you keep telling the policewoman. It's not *worth* anything.`, [
  ['New locks, cameras, a big dog', { cash: -14000, mor: -2 }, 0, `The dog's called Sultan. He's sixty kilos. The man says he's trained to go for the arm.

The first night, there's a noise at three. You come out with a golf club. Sultan's behind the couch. You can only see his back half, and it's shaking.

You sit down on the floor next to him. "I know," you say. "Me, too."

You sleep there, both of you. You sleep there for a week.`, { do: () => { S.brk = 1; if (S.chn === 34) delete S.chn; delete S.own.watch; LV().dog = LV().dog || 'Sultan'; }, fact: 'They broke into your home during an away match. You got a sixty-kilo dog called Sultan who is scared of the dark', why: 'It was on television that you were away' }],
  ['Ring {lend}. Ask if he\'s heard anything', { mor: -1, aura: 1 }, 0, () => `You don't want to. You've got your thumb on it for ten minutes.

[{lend}] "A shirt," says {lend}. "With mud on it."

You hear a pencil.

It takes nine days. It's on your doormat in the morning, in a plastic bag, folded the way they fold them in shops. Nobody's washed it, thank God.

There's a slip of squared paper pinned to the collar. There's no number on it. There's only a dash.

You'd have liked a number better.`, { do: () => { S.brk = 1; if (S.chn === 34) delete S.chn; delete S.own.watch; S.lfv = (S.lfv || 0) + 1; npc('lend'); }, fact: '{lend} got your stolen first shirt back in nine days. He has not said what it costs', why: 'You would have liked a number better' }],
  ['Move out', { mor: -3 }, 0, `You try. You really try. You put chairs against things. But you can feel it, there's been somebody in there who wiped his feet.

You walk through it one last time with the lights on. It's just rooms now.`, { do: () => { S.brk = 1; if (S.chn === 34) delete S.chn; delete S.own.watch; S.q.push({ t: 'sc', id: 'hm_pick' }); }, fact: 'After the break-in you could not sleep there any more, so you moved', why: 'One of them had wiped his feet' }]
]);

// ---------- family ----------
WEEK('w_scan', { n: 'It\'s probably nothing', k: 'fam', who: 'mom', bg: 'home', w: 'Thursday, on the phone', tg: /\b(mom|mum|mama|mother).{0,24}\b(sick|ill|hospital|doctor|health)\b/i, c: () => ch('mom') && !S.scn && S.sm.length > 4 && [8, 9, 10, 11].includes(today().getUTCMonth()) }, () => `She tells you about the neighbour's roof first. Then it's the price of eggs. Then it's a cousin you've never met who's getting married to a man with a *boat*.

[Mom] "And I've got to go in on Tuesday," says your mother, "because they saw something."

"Who saw something?"

[Mom] "On the picture. It's a shadow. It's probably nothing. How's your ankle?"

"Mom."

[Mom] "It's *probably nothing*," she says, and you know that voice. She used it when the electricity went off. She used it for a whole winter.

You've got a match on Tuesday.`, [
  ['Go with her. The match can wait', { mor: 2, mgr: 1, fit: -3 }, 12, () => `You go to {coach}'s door with a whole speech. You get as far as "my mom".

[{coach}] "Go," he says. "Why are you still standing here?"

It's a corridor with eleven chairs. She's put lipstick on. She's brought sandwiches for the *doctors*.

They're on in the corner, your team, with the sound off. You're not watching. She is.

[Mom] "They miss you on the left," says your mother, and she takes hold of your thumb. Not your hand. Just the thumb, like you used to hold hers.`, { bg: 'hospital', do: () => { S.scn = 1; later('w_scan2', 2); }, fact: 'You missed a match to sit next to your mother in a hospital corridor. She held your thumb', why: 'Eleven chairs' }],
  ['Pay for the best doctor in the country', { cash: -12000, mor: -1 }, 5, () => `He's got a view and a fish tank. He's called *Professor*. He'll see her on Friday, he's moved a minister.

[Mom] "What was wrong with the other one?" says your mother. "The other one's nice. She's called Denise. She's got a son in the navy."

"This one's the best, Mom."

[Mom] "I don't want the best," she says. "I want *you* to ring me on Tuesday and not on Wednesday."

You ring her on Tuesday. You ring her from the tunnel, with one boot on.`, { do: () => { S.scn = 1; later('w_scan2', 2); }, fact: 'You got your mother the best doctor in the country. She preferred Denise', why: 'She has got a son in the navy' }],
  ['"Okay. Tell me when you know"', { mor: -4 }, -4, () => `[Mom] "Of course," says your mother. "You've got your match. Eat something."

You're in the car when it hits you. She told you about the roof, and the eggs, and the boat. She'd been walking round and round it, for eleven minutes, waiting for you to ask.

You ring back. It's engaged. It's engaged for two hours. She's telling somebody. It just isn't you.`, { do: () => { S.scn = 1; later('w_scan2', 2); }, fact: 'Your mother walked round it for eleven minutes, waiting for you to ask', why: 'You did not ask' }]
]);
WEEK('w_scan2', { n: 'Denise', k: 'fam', nx: 1, who: 'mom', bg: 'hospital', w: 'Two weeks later', c: () => ch('mom') }, () => tfs(), [
  [() => S.scd ? 'Move her in with you. Tonight' : 'Pick her up and spin her round', () => S.scd ? { mor: -2, cash: -3000 } : { mor: 9 }, () => S.scd ? 12 : 8, () => S.scd ? `She says no eleven times. She says it while she's packing.

She takes your bedroom. She takes the good pan. Every third Thursday you drive her there, and you sit next to her for four hours, and there's a bag on a pole, and she knits. She's *terrible* at it. By February everybody at {club} has got a scarf, and not one of them's straight, and not one of them takes it off.

In spring there's a bell on the wall in that corridor, and she rings it so hard it comes off.` : `[Mom] "Put me *down*," she screams. "I've got a coat on!"

Denise is laughing. There's a man with a drip laughing. Your mother hits you with her handbag, and then she holds on to your sleeve the whole way to the car, she doesn't let go once, not even to look for the keys.

In the car she takes out the last sandwich and breaks it in half.

[Mom] "It's gone dry," she says, and starts to cry.`, { do: () => { if (S.scd) { LV().with = [...new Set([...(LV().with || []), 'mom'])].slice(-4); } }, fact: () => S.scd ? 'Your mother was ill for a winter and lived with you. In spring she rang the bell so hard it came off' : 'The shadow on your mother\'s scan was a rib', why: 'Denise is nice' }],
  [() => S.scd ? 'Ask Denise what you have to do' : 'Send Denise two tickets', () => S.scd ? { mor: 1, mgr: 1 } : { mor: 6, fans: 1 }, 7, () => S.scd ? `[Denise] "Nothing clever," says Denise. "Be there. Be boring. Talk about football. She'll want to feed you, let her."

So you ring every night at nine. You're boring. You tell her who's late and what was for lunch. Some nights she's asleep before you've finished, and you stay on the line and listen to her breathe.

It's a long winter. In spring there's a bell on a wall. She holds the phone up so you can hear it.` : `She comes with her son. He's in his uniform. He's got tears in his eyes before anybody's even kicked the ball.

[Mom] "That's Denise," your mother tells the whole row. "She *looked* at me."`, { fact: () => S.scd ? 'Your mother was ill for a winter. You rang every night at nine and were boring' : 'The shadow on your mother\'s scan was a rib. Denise came to a match', why: 'Be there. Be boring' }]
]);
function tfs() { if (S.scd === undefined) S.scd = chance(.3) ? 1 : 0; return S.scd ? `Denise has got short nails and a cardigan. She doesn't sit behind the desk. She pulls her chair round to your side, and that's how you know.

[Denise] "It's small," says Denise. "We've found it early, and it's the kind we're good at. It's going to be a horrible winter. And then it's going to be spring."

Your mother's nodding. She's got the bag of sandwiches on her knees, and she's nodding like somebody's giving her directions to the station.

[Mom] "Will I lose my hair?" she says.

[Denise] "Yes."

[Mom] "Well," your mother says after a while. "It was never very good hair."` : `Denise has got short nails and a cardigan. She turns the screen round, and there's a picture of the inside of your mother. You feel like you shouldn't look.

[Denise] "That," says Denise, "is a rib."

It's quiet.

[Mom] "A rib," your mother says.

[Denise] "You must've broken it once. It's healed a bit funny. Did you have a fall? Years ago?"

You look at your mother. Your mother looks at her sandwiches.

[Mom] "It was icy," she says.`; }
WEEK('w_cuz', { n: 'A call from a facility', k: 'fam', who: '', bg: 'backroom', w: 'Sunday, four o\'clock, like every Sunday', tg: /\b(cousin|prison)\b/i, c: () => S.sm.length > 3 && !S.sgn }, () => `*You have a call from an inmate. To accept, press one.*

It's {cuz}, your cousin. Nineteen months. He's got seven to go. You used to share a bed at Christmas, head to foot.

[{cuz}] "We watched it," {cuz} says. "Sixty guys, one TV. There's a guy in here for armed robbery, he's got your name on a *pillowcase*."

He tells you about the food. He tells you who's dead. He's cheerful in a way that makes your teeth hurt.

[{cuz}] "I told them we're cousins," he says. "Nobody believes me. They think I'm full of shit, primo."

Then he's quiet. In the background there's a door, and it goes on closing for a long time.

[{cuz}] "Could you do something?" says {cuz}. "When you score. Just, like, two fingers on the wrist. Like you're checking your pulse. So they *know*."`, [
  ['"Two fingers on the wrist"', { mor: 3, aura: 1 }, 0, `[{cuz}] "For real?" he says.

"For real."

He doesn't say anything. You can hear him put his hand over the phone, and then, far away, muffled, you can hear him tell somebody.

And you can hear sixty guys.`, { do: () => { S.sgn = 1; npc('cuz'); }, fact: 'You promised {cuz}, your cousin in prison, two fingers on the wrist when you score', why: 'So they know' }],
  ['"The club won\'t like it"', { mgr: 1, mor: -3 }, 0, `[{cuz}] "No, no," says {cuz} at once. "No, you're right. Forget it. That was dumb. Don't get in trouble because of me."

He asks about your mom. He asks if the boiler's fixed. You've still got four minutes, and neither of you can find anything to put in them.

[{cuz}] "It was just an idea," he says, just before it cuts off.`, { fact: '{cuz} asked you for a sign when you score. You said the club would not like it', why: 'It was just an idea' }],
  ['"Who\'s the guy with the pillowcase? Put him on"', { mor: 4, fans: 1 }, 0, `There's a noise like furniture falling over.

[Man on the phone] "Hello?" says a very deep voice, very shyly.

"I hear you've got my name on a pillowcase."

[Man on the phone] "It's spelled wrong," he whispers. "I ran out of case."

{cuz} comes back on. He's laughing so hard he can't talk. For the first time since he went in, he sounds like he used to, head to foot, under that blanket.`, { fact: 'You talked to an armed robber who has your name on a pillowcase. He ran out of case', why: 'Head to foot, under that blanket' }]
]);
WEEK('w_house', { n: 'The good chair', k: 'fam', who: 'mom', bg: 'townh', w: 'Home, two days off', tg: /\b(house for (?:my )?m\w+|buy (?:my )?m\w+ a (?:house|place)|mom.{0,10}house)\b/i, c: () => ch('mom') && S.cash > 72e4 && !S.own.mom }, () => `Four bedrooms. A garden. A dishwasher that talks. You've got the keys in your hand with a ribbon on them, like in the videos.

Your mother walks through it with her handbag held in front of her. She opens a cupboard. She closes it.

[Mom] "It's lovely," she says. "Who lives here?"

"You do, Mom."

She sits down on the stairs, in her coat.

[Mom] "And who's going to bang on the wall when I've got the radio on?" says your mother. "Thirty years that man's been banging on my wall. Who's he going to bang at?"`, [
  ['Give her the keys. She\'ll get used to it', () => ({ mor: 5, aura: 4 }), 4, `She does. It takes a year. For the first month she only uses one room, and she sleeps in it, too.

Then one Sunday you come round the corner, and there's shouting. There's eleven people in the garden. They've brought their own chairs. She's got the radio on the windowsill, up *full*.

And there's an old man on the lawn, banging on the fence with a stick, and he's got the biggest smile you've ever seen.`, { do: () => { buy('mom'); }, fact: 'You bought your mother a house. The neighbour who used to bang on her wall now bangs on her fence', why: 'He brought his own stick' }],
  ['Sell it. Buy the building she lives in', { cash: -700000, mor: 9, fans: 5, aura: 6 }, 9, `It's got nineteen flats and a lift that hasn't worked since you were born.

You don't tell her. The super does. She rings you up at work.

[Mom] "You're my *landlord*?" says your mother.

"Yeah."

[Mom] "Then the lift's broken," she says, "and there's damp on the third floor, and Mr Paulo can't pay till the fifteenth, so don't you start."

It's the best phone call of your life.`, { do: () => { S.own.mom = S.y; }, fact: 'You bought the whole building your mother lives in. She rang to say the lift was broken', news: ['{last} buys the block', 'The building where {last} grew up has a new owner. Rents will not go up, says a handwritten note in the hallway. Under it, in different handwriting: "The lift is being looked at. Be patient with him."'], why: 'You are her landlord' }],
  ['"What do you want, then?"', { cash: -900, mor: 5 }, 8, `She thinks about it. She thinks about it so long you hear the dishwasher say something in the other room.

[Mom] "A chair," says your mother. "A good one. With the thing for your feet. I've been standing up since 1998."

You buy her the best chair in the country. It takes four men. She sits down, and she pulls the lever, and her feet come up.

She doesn't say anything. She just closes her eyes. You stand there in the doorway with the keys in your pocket, and you watch her sit.`, { fact: 'You offered your mother a house. She wanted a good chair with the thing for your feet', why: 'She has been standing up since 1998' }]
]);
WEEK('w_fc', { n: 'The wrong name', k: 'fam', who: '', bg: 'ward', w: 'Home, a Sunday afternoon', tg: /\b(first coach|old coach|youth coach)\b/i, c: () => S.sm.length > 8 && !S.fcd }, () => `{coach0} taught you to use your left foot by hiding your right boot. He had a whistle and a van and nineteen kids, and he drove every single one of them home.

He's in a chair by a window now. He's got the whistle on. They let him keep it.

[{coach0}] "You're late," says {coach0}.

"Sorry, coach."

[{coach0}] "Where's your brother?"

You haven't got a brother. His daughter's behind him, and she shakes her head very slightly: *just go with it*.

[{coach0}] "He's got no left foot, that one," {coach0} says to the window. "But he *listens*. He'll go further than you, Danny. You mark my words."`, [
  ['"Yeah," you say. "He\'ll go further than me"', { mor: 2 }, 0, `[{coach0}] "I hid his boot," says {coach0}, and he starts to laugh, and it turns into coughing. "I hid his bloody *boot*."

"I know, coach."

[{coach0}] "Don't tell him."

You sit there until the light goes. On your way out his daughter stops you, and she's got something in a plastic bag. It's a boot. It's a child's boot, size 34. It's the right one.`, { do: () => { S.fcd = 1; later('w_fc2', 9); bag('A right boot, size 34', 'Your first coach hid it, so that you would use the left.')(); }, fact: '{coach0}, your first coach, did not recognise you. He told you about a boy with no left foot who listened', why: 'He still had the boot' }],
  ['Take a ball out of your bag', { mor: 4 }, 0, `You're not supposed to. There's a sign with a ball on it and a line through it.

You roll it to him. It bumps against his slipper.

He looks at it. And then his foot just does it. It puts the sole on top, rolls it back, and taps it to you, first time, dead straight, along the carpet. His face hasn't changed at all. It's only the foot that remembers.

You pass it back and forth for forty minutes. Nobody says a word. Somebody's grandmother's keeping score.

[{coach0}] "Left," he says once. You use the left.`, { do: () => { S.fcd = 1; later('w_fc2', 9); }, fact: 'Your first coach did not know you any more, but his foot did. You passed a ball for forty minutes', att: 'pas', why: 'Only the foot remembered' }]
]);
WEEK('w_fc2', { n: 'Nineteen kids', k: 'fam', nx: 1, who: '', bg: 'grave', w: 'A Saturday', c: () => S.fcd === 1 }, `It's on the same day as a match. It's always on the same day as a match.

His daughter's written it on a card, by hand. *He'd have said play, you idiot. So please don't feel you have to.*

Eleven o'clock, the little church behind the pitch. There's going to be a van. They found it. It still *drives*.`, [
  ['Go', { mgr: -1, mor: 4 }, 0, `There's nineteen of you. You count. There's a policeman, there's two teachers, there's one who came with a man in uniform who takes his handcuffs off at the door and puts them in his pocket.

You carry him. Six of you, and the other thirteen walk behind, in two lines, by height, like for a team photo.

At the end nobody knows what to do. And then somebody blows a whistle. It's his daughter. Three times.

And you all just start to clap.`, { do: () => { S.fcd = 2; }, fact: 'You carried your first coach. All nineteen kids came', why: 'Three times' }],
  ['Play. With his initials on your wrist', { aura: 3, mor: -1 }, 0, `You write them in biro. By half-time they've run.

You play the whole match on your left foot. Nobody notices. The commentator says you look *unbalanced* today.

In the evening there's a message with a photo. It's a coffin in the back of a van, and on the back door somebody's written with a finger in the dirt: **SUBS WARM UP.**

You laugh, and then it just goes on and turns into something else.`, { do: () => { S.fcd = 2; }, att: 'dri', fact: 'On the day of your first coach\'s funeral you played a whole match with your left foot', why: 'Nobody noticed' }]
]);

// ---------- the street ----------
WEEK('w_stop', { n: 'Whose car is this?', k: 'drama', who: '', bg: 'police', w: 'Thursday, 22.40, two streets from home', tg: /\b(pulled over|cops?|police)\b/i, c: () => adult() && skMe() >= 3 && S.sm.length > 5 && (S.own.car || S.cash > 6e4) }, `Blue light. You put both hands on top of the wheel before he's even out of his car. Your mother taught you that before she taught you to drive.

[Officer] "Whose car is this?" he says.

"Mine."

[Officer] "Right," he says. "Whose car is this *really*?"

It's the third time this month. You've started counting.

There's people on the pavement. A kid's got his phone up. The officer walks once round the car, very slowly, with his hand on it, the way you'd touch a horse.

It takes eleven minutes. Then the other one comes over, the young one, and bends down, and his whole face changes.

[Young officer] "Oh, *shit*," he says. "Mate. It's *you*." And he's already getting his phone out. "My brother's not going to believe this."`, [
  ['Do the photo', { mor: -4, aura: -2 }, 0, `You smile. You've got a good one, it goes on by itself.

[Officer] "You should've said," says the first one, and he's laughing, he slaps the roof. "You should've *said* something."

You drive two streets. You park. You sit there with the engine off, and your face is still doing it. It takes a while to make it stop.`, { why: 'You should have said something, he said', fact: 'The police stopped you for the third time in a month. Then they wanted a photo' }],
  ['"First write down why you stopped me"', { aura: 6, mor: 1 }, 0, `It goes quiet.

[Officer] "It's just routine," says the first one.

"Then it's a short word. Write it down."

He looks at the young one. The young one's looking at his shoes. There's nine people on the pavement now, and none of them's saying anything.

He writes. It takes him a long time, it's like he's never seen a pen. You read it out loud, slowly, into the kid's phone: "*Vehicle did not match driver.*"

It's on the news by eleven. All of them read it out. They all read it slowly.`, { news: ['"Vehicle did not match driver"', 'Four words on a police form have started a national argument. {last} was stopped two streets from home for the third time in a month, and asked for the reason in writing. The force says it is "reviewing the wording".'], fact: 'You made a policeman write down why he had stopped you: "Vehicle did not match driver"', why: 'It is a short word' }],
  ['"No photo. Am I free to go?"', { aura: 2, mor: -2 }, 0, `[Officer] "No need to be like that," says the first one.

You say it again. The same words, the same voice. Your mother taught you that, too: you be a *recording*.

"Am I free to go?"

You are. You drive the two streets at eleven kilometres an hour. At home you put your hands on the kitchen table, and they lie there, side by side, at ten and two.`, { fact: 'A policeman wanted a selfie after stopping you for nothing. You said no', why: 'Ten and two' }]
]);
WEEK('w_gun', { n: 'His hand is shaking', k: 'drama', who: '', bg: 'street', w: 'Tuesday, a side street, no lights', c: () => S.sm.length > 7 && !S.mug && (S.chn === 34 || S.own.watch || S.fame > 30) }, () => `He steps out from between two parked cars, and he's got a gun, and the first thing you think is: *that's so small.*

[Boy with the gun] "${S.chn === 34 ? 'The chain' : 'The watch'}," he says. "And the phone. Come on. *Come on.*"

He's got a scarf over his mouth. Over the scarf there's two eyes, and they're about sixteen years old. His hand's shaking more than yours. That's the bad part. Somebody whose hand's shaking like that doesn't have to *want* to.

There's nobody. There's a cat.`, [
  ['Give it to him. Slowly', { mor: -4 }, 0, () => `You say every single thing before you do it. *I'm lifting my hand. I'm opening it. It's a stupid clasp, give me a second.*

He takes it. He looks at it in his hand like he'd thought it'd be bigger.

[Boy with the gun] "Sorry," he says.

He actually says that. And then he runs, and he runs badly, on his heels. You catch yourself thinking: somebody should show him.

You sit down on the kerb. The cat comes over.`, { do: () => { S.mug = 1; if (S.chn === 34) delete S.chn; else delete S.own.watch; }, fact: 'A boy of about sixteen robbed you with a gun and said sorry', why: 'He said sorry' }],
  ['"Look at me. You know who I am?"', () => S.dl ? { aura: 6, mor: 3 } : { mor: -7, fit: -20 }, 0, () => S.dl ? `He looks. You pull your hood back.

It takes about three seconds, and then you see it land. His eyes fill up. It's like somebody's let the air out of him.

[Boy with the gun] "Oh no," he says. "Oh *no*. No, no. I've got your, you're on my…"

The gun's pointing at the ground. It's not even real. There's a bit of orange plastic on the end that he's coloured in with a pen.

"What's your name?" you say.

You walk him home. It's eleven minutes. His mother opens the door in a cleaner's uniform, and she looks at you, and she looks at him, and she knows straight away. They always know.` : `He looks. He doesn't know who you are. He doesn't watch football.

He thinks you're trying something. There's a movement, you never find out which one of you it was.

He hits you with it. Not a shot, he just swings, with all that metal, and he gets you over the ear, and the pavement comes up really slowly.

When you can see again there's only the cat.

They keep you in overnight. Concussion. Two weeks.`, { do: () => { S.dl = chance(.6) ? 1 : 0; S.mug = 1; if (!S.dl) { if (S.chn === 34) delete S.chn; else delete S.own.watch; if (!S.noinj) S.p.inj = Math.max(S.p.inj || 0, 2); } }, fact: () => S.dl ? 'A boy tried to rob you with a fake gun. You walked him home to his mother' : 'You told a robber who you were. He did not watch football', why: () => S.dl ? 'He had coloured in the orange bit' : 'He did not watch football' }],
  ['Run', () => S.dl ? { mor: 2, aura: 1 } : { fit: -9, mor: -2 }, 0, () => S.dl ? `It's not a decision, it's a start. Three metres, five, you're round the corner, you're over a wall you didn't know was there.

You lie behind some bins with your cheek in something wet. You're waiting for a bang. There's no bang. There's only somebody swearing, a long way off, in a voice that's just breaking.

They measured you in the summer. You've never been that fast. You'll never be that fast again.` : `You run. You get four steps.

It's not him that gets you, it's a kerb. You go down like a wardrobe. You hear him run up, and you put your arms over your head, and nothing happens.

[Boy with the gun] "Are you okay?" he says.

You look up. He's standing there with his gun hanging down. He holds a hand out. You're so confused you take it. He pulls you up. And then he takes the ${S.chn === 34 ? 'chain' : 'watch'}.`, { do: () => { S.dl = chance(.55) ? 1 : 0; S.mug = 1; if (!S.dl) { if (S.chn === 34) delete S.chn; else delete S.own.watch; } }, att: 'pac', fact: () => S.dl ? 'You ran from a boy with a gun. It was the fastest you have ever been' : 'A robber helped you up before he robbed you', why: 'It was not a decision' }]
]);
WEEK('w_diss', { n: 'It\'s a good song', k: 'drama', who: () => cr1(0)?.id, bg: 'music', w: 'Sunday, somebody\'s car', tg: /\b(diss|rap|song about me|beef|opps?)\b/i, c: () => crewN() > 0 && S.fame > 20 && !S.dss }, () => `[{f1}] "You're not going to like it," says {f1}, and turns it up.

It's a guy from the next block over. You were at school with him, he ate glue. He's made a song about you. It's three minutes long, and there's a *choir* on it.

It says you left. It says your boots are paid for by a bank. It says your mom had to go to the shop with a calculator. It rhymes your surname with something you didn't know it rhymed with.

Four million plays. That's the problem. It's really good.

[{f1}] "Say the word," {f1} says. "I'm serious. We know where he gets his hair cut."`, [
  ['Post yourself singing it. All of it, word for word', { aura: 8, fans: 5, mor: 3 }, 5, () => `You do it in the car. You do the *choir*. {F1}'s on the steering wheel with both hands. You know every word, you've even got the bit about the calculator, and on that line you point at the camera and nod, because it's true.

By midnight it's got eleven million.

At two there's a message from a number you haven't had since school.

*ok that was cold,* he writes. *how is ur mom*`, { do: () => { S.dss = 1; }, fol: .05, tw: ['HE KNOWS ALL THE WORDS. he did the CHOIR. this is the most disrespectful thing i have ever seen in my life'], fact: 'A guy from the next block made a song about you. You filmed yourself singing all of it', why: 'You did the choir' }],
  ['"Leave it with you"', { aura: 1, mor: -1 }, 3, () => `You say it like it's nothing. You say it while you're looking at your phone.

{F1} nods, and turns the music off.

It's only later, when you're brushing your teeth, that you hear the sentence again. *We know where he gets his hair cut.*

You ring. It goes straight to voicemail.`, { do: () => { S.dss = 2; later('w_diss2', 1); }, fact: 'A guy made a song about you. You told {f1} "Leave it with you"', why: 'You said it like it was nothing' }],
  ['"He ate glue. Let him have one good thing"', { mor: 3, mgr: 1 }, 2, () => `[{f1}] "He *did* eat glue," says {f1}, slowly, like it's all coming back.

You listen to it again. Then once more, for the bass.

By Wednesday you've got it in your head on the pitch. You catch yourself humming it while you're taking a corner. The full back asks what it is. It's catchy, he says.`, { do: () => { S.dss = 1; }, fact: 'A guy who used to eat glue made a very good song about you. You let him have it', why: 'It has got a good bass' }]
]);
WEEK('w_diss2', { n: 'The haircut', k: 'drama', nx: 1, who: () => cr1(0)?.id, bg: 'barber', w: 'Wednesday, a video', c: () => crewN() > 0 && S.dss === 2 }, () => `It's from a barber's. There's a guy in the chair with the cape round his neck, and one half of his head's done.

There's ${cw2('three', 'two')} people standing behind him. You can only see them in the mirror. One of them's got your old training top on.

Nobody hits him. Nobody even touches him. {f1} picks up the clippers and looks at them. Then {f1s} puts them down again and says something in his ear.

He's crying. He's got a *cape* on. He's twenty-one, he used to eat glue.

[{f1}] "We didn't do anything," says {f1} on the phone. "I just told him you liked the song."`, [
  ['Go to him. Pay for the haircut', { mor: 3, aura: 3 }, 1, `He opens the door on the chain. He's still only got half of it done. He's got a hat on, but you can see.

You don't know what to say, so you say, "It's a really good song."

[The guy who wrote it] "I know," he says. His chin's going.

You drive him to a barber on the other side of town. You sit in the next chair. You both look straight ahead, into the mirror, like two old men.

[The guy who wrote it] "What rhymes with *sorry*?" he says after a while.`, { do: () => { S.dss = 3; }, fact: 'Your friends scared a boy half to death in a barber\'s chair. You drove him somewhere else to finish the haircut', why: 'What rhymes with sorry?' }],
  ['"That was my name you used"', { aura: 2, mor: -2 }, -7, () => `[{f1}] "You *said*…" says {f1}.

"I know what I said."

[{f1}] "You said leave it with you."

"I know."

Neither of you says anything for a while. And you think about all the people in your life who'll do a thing just because you didn't look up from your phone.`, { do: () => { S.dss = 3; }, fact: 'You did not look up from your phone, and {f1} went to a barber\'s to scare somebody for you', why: 'You did not look up from your phone' }]
]);
WEEK('w_lil', { n: 'The pouch', k: 'fam', who: '', bg: 'court', w: 'Home, two days off', tg: /\b(youngin|little brother|mentor|help (?:a|the) (?:kid|young))\b/i, c: () => S.sm.length > 9 && !S.lls }, () => `He's twelve. He's got your number on his back, in tape. He's called {lil}, and he's better than you were. You watch him for a minute and a half and you know.

He's also got a pouch across his chest. Every ten minutes a car stops, and he jogs over. He's not selling lemonade.

[{lil}] "You're *him*," says {lil}.

"Who's that for?" you say, and point at the pouch.

He puts his hand flat on it, like it's got a heartbeat.

[{lil}] "Boots are ninety," he says. "You know how much a *delivery* is?"

You do know. They used to ask you, too.`, [
  ['Take him to the academy. Today, now', { cash: -6000, mor: 5, fans: 1 }, 0, `You drive him yourself. He's never been in a car where the windows go down by themselves. He does it for twenty minutes.

The academy man's got a clipboard and no time. Then {lil} takes the ball out of the air with the outside of his foot, and the man puts the clipboard down on the wet grass and forgets about it.

You pay for the year, and for the bus, and for the boots. He gives you the pouch to hold. You realise in the car that you've still got it.

You drop it off yourself. You know which door. Nobody says a word, they just look at you, and they remember.`, { do: () => { S.lls = 1; later('w_lil2', 10); }, fact: 'You took {lil}, twelve, with a pouch across his chest, straight to an academy and paid for the year', why: 'They used to ask you, too' }],
  ['Give him the ninety', { cash: -90, mor: 1 }, 0, `He counts it. He folds it, and he puts it in the pouch.

[{lil}] "Thanks," says {lil}. He means it. A car stops, and he's already running.

He runs really well. He runs up on his toes, like he doesn't weigh anything.`, { do: () => { S.lls = 2; later('w_lil2', 10); }, fact: 'You gave {lil}, twelve, ninety for boots. He put it in the pouch', why: 'He put it in the pouch' }],
  ['Play him. First to five. If you win, he takes it off', () => S.dl ? { mor: 5, aura: 2 } : { mor: 3, aura: -1 }, 0, () => S.dl ? `Five-four. You had to foul him. You're a professional footballer, and you had to pull a twelve-year-old's *shirt*.

He stands there with his hands on his knees. Then he lifts the thing over his head and holds it out to you by the strap, like it stinks.

[{lil}] "Again tomorrow?" says {lil}.

You've got a flight tomorrow. You move the flight.` : `Five-three. To him.

He doesn't even celebrate. He puts the ball under his arm and looks at you with a kind of pity.

[{lil}] "You're good," says {lil}. "You're just really *obvious*."

And then a car stops.

You're on the plane with your forehead on the window. You're still thinking about the third goal. You haven't told anybody about the car.`, { do: () => { S.dl = chance(.5) ? 1 : 0; S.lls = S.dl ? 1 : 2; later('w_lil2', 10); }, att: 'dri', fact: () => S.dl ? 'You beat {lil}, twelve, five-four. He took the pouch off' : '{lil}, twelve, beat you five-three and called you obvious', why: () => S.dl ? 'You had to pull his shirt' : 'You are just really obvious' }]
]);
WEEK('w_lil2', { n: '{lil}', k: 'fam', nx: 1, who: '', bg: 'street', w: 'Months later', c: () => !!S.lls }, () => S.lls === 1 ? `There's a video. It's nine seconds long. It's a small pitch in the rain.

A kid with your number on his back takes a ball out of the air with the outside of his foot. There's three of them round him. Then there aren't.

He runs to the camera, and he's shouting something, and you've got to turn it up.

[{lil}] "Was *THAT* obvious?" he's shouting. "Was that *OBVIOUS*?"` : `It's {old} who tells you. He tells you about the weather first.

{lil} was on the corner, it was a Thursday. A car stopped, and it wasn't the usual car. He's going to live. He's going to be fine, they say. It's his knee.

[{old}] "He had your shirt on," says {old}.

You hold on to the kitchen counter. *He runs up on his toes, like he doesn't weigh anything.*`, [
  [() => S.lls === 1 ? 'Send one back: "Little bit, yeah"' : 'Get on a plane', () => S.lls === 1 ? { mor: 8 } : { mor: -3, fit: -4, mgr: 1 }, 0, () => S.lls === 1 ? `You film it in the dressing room. You do his move, slowly, with a rolled-up sock, and you fall over. The whole room's in the picture.

He watches it four hundred times, his mother writes. She writes other things, too. She's not used to writing to people like you, she says, so she's sorry about the spelling.

You read it in the car park. You read it again at home.` : `He's got a room with another boy. His leg's in a frame. He's looking at the wall.

You sit down. You don't say *you'll be back*, because nobody's said that yet.

[{lil}] "The ninety was still in it," says {lil} to the wall. "They took the ninety."

You stay for two days. You play cards. He cheats, and it's really obvious, and you don't say so.

You pay for the knee. You pay for all of it. It's nothing, for you. That's the bit you can't stop thinking about.`, { do: () => { if (S.lls === 2) fx({ cash: -Math.min(40000, S.cash * .4) }); S.lls = 3; }, fact: () => S.lls === 3 && S.dl ? '{lil} sent you nine seconds of video from the academy' : 'You still think about {lil}', why: () => 'The outside of his foot' }]
]);

// ---------- the dressing room ----------
WEEK('w_song', { n: 'On the chair', k: 'mates', who: 'pal', bg: 'dressing', w: 'The team hotel, after dinner', tg: /\b(sing|initiation)\b/i, c: () => S.tot.ap < 14 && !S.sng }, () => `There's a chair. There's a spoon banging on a glass. There's twenty-six grown men, and every one of them's looking at you like it's feeding time.

[{pal2}] "Rules," says {pal2}. "On the chair. Whole song. No phone. And if it's bad," and he holds up a bread roll.

They've all got one. They've been *saving* them.`, [
  ['Something from home. Full voice', { team: 8, aura: 3 }, 4, `The first line comes out like somebody stepped on a cat. The first roll goes past your ear.

And then you think, fuck it. And you sing it how your mother sings it when she's mopping. You do the hands. You do the *hips*.

By the second chorus the kitchen's come out. There's a cook crying. Two of them are standing on tables, they don't know one word of it, they're just shouting the vowels.

Somebody buys you a beer. Somebody peels a bit of bread off your neck. That's it. You're in.`, { do: () => { S.sng = 1; }, fact: 'At your initiation you sang something from home, the way your mother sings it when she is mopping', why: 'You did the hips' }],
  ['The saddest ballad in the world. Eyes shut', { team: 6, mor: 4 }, 3, `You don't smile once. You hold the spoon with both hands. You hold the last note until something in your head goes *ping*.

It's completely silent. You open one eye. {pal3}'s got his hand over his mouth. His shoulders are going.

They don't throw the bread. They're not *able* to.

It's your song now. You'll have to sing it on every bus, in every country, until you retire.`, { do: () => { S.sng = 1; }, fact: 'Your initiation song was the saddest ballad in the world. Now you have to sing it on every bus', why: 'Something in your head went ping' }],
  ['"I don\'t sing"', { team: -3, aura: 2 }, -4, `[{pal2}] "Okay," says {pal2}.

He puts the chair back. He's really nice about it. Everybody goes on eating.

You think: that was easy.

You find out later, when you get into bed. It's all in there. It's twenty-six rolls, and somebody's *buttered* them.`, { do: () => { S.sng = 1; }, fact: 'You refused to sing at your initiation. There were twenty-six bread rolls in your bed', why: 'Somebody had buttered them' }]
]);
WEEK('w_kick', { n: 'Welcome', k: 'mates', who: '', bg: 'train', w: 'Wednesday, training, wet grass', tg: /\b(training (?:fight|bust)|kicked me|fight (?:a|my) team)\b/i, c: () => S.sm.length > 1 && !S.kck }, `He's nineteen, he's from the second team, he's up for one week, and somebody's told him to make an impression.

He makes it on your shin.

Two feet, off the ground, no ball anywhere. You go over him and land on your ear. It's gone quiet, that nice kind of quiet, when everybody wants to see.

[The new centre back] "Welcome," he says. He's *shaking*. He looks like he's going to be sick.

{coach} has got the whistle in his mouth. He doesn't blow it.`, [
  ['Get up and ask for the ball', { mgr: 5, team: 4, aura: 3 }, 0, `You don't even look at him. You've got mud in your teeth. You hold your hand out for the ball.

You go straight at him. He knows it. Everybody knows it. You put it through his legs so softly that he has time to look down and *watch*.

[{coach}] "Again," says {coach}.

You do it again. The third time he gets a toe on it, and you hit him on the back so hard he coughs.

He sits next to you at lunch. He's called Unai or Owen or something, nobody's quite sure. He eats like he's being timed.`, { do: () => { S.kck = 1; }, att: 'dri', fact: 'A boy from the second team kicked you to pieces. You put the ball through his legs three times', why: 'You asked for the ball' }],
  ['Do him back. Next ball', { aura: 4, mgr: -4, team: 1 }, 0, `You wait. You wait eleven minutes. That's the trick.

It's a fifty-fifty. You both know there isn't a ball in it.

He makes a noise like a door. And then you're both up, forehead to forehead, and you can smell the toothpaste on him, and {pal}'s got you round the waist from behind and he's just carrying you away like a rug.

[{coach}] "Good," says {coach}. "Now both of you. The hill."

You run it side by side. Around the ninth time he says sorry. Around the tenth you do.`, { do: () => { S.kck = 1; }, att: 'phy', fact: 'You and a boy from the second team kicked each other, and had to run the hill ten times, side by side', why: 'You waited eleven minutes' }],
  ['"Who told you to do that?"', { team: 2, mor: 1 }, 0, `He looks at the ground. He looks, very quickly, at the assistant coach's shoes.

[The new centre back] "I've got till Friday," he whispers. "I drive a *van*."

You get up. You pull him up with you, and you stay close, so it looks like a fight.

"Then stop diving in," you say into his ear. "I always go left when I'm angry. Make me angry and stand still."

On Friday he stands still. He takes it off you four times. {coach} writes something down.

He gets a year. He sends you a photo of the van. There's a FOR SALE sign on it.`, { do: () => { S.kck = 1; }, att: 'men', fact: 'You told a boy from the second team how to stop you. He got a contract and sold his van', why: 'He had till Friday' }]
]);
WEEK('w_fine', { n: 'The board', k: 'mates', who: '', bg: 'dressing', w: 'The last Friday of the month', tg: /\b(fined?|fines|(?:was|i'm|am|show up|come|came) late|overs(?:lept|leep))\b/i, c: () => S.sm.length > 5 && S.cash > 4000 }, () => `{pal2} runs the fines. He's got a laminated sheet and a tie on. No shirt. Just the tie.

[{pal2}] "Number ${S.p.num}," he says. "*Three* minutes late, the ninth. One hundred. Phone at the table, two hundred. Parking in the president's space: two hundred and fifty."

"It didn't have a sign."

[{pal2}] "It has a *statue*."

He turns the page.

[{pal2}] "And the shoes. There was a vote. It was unanimous. Fifty."

It's six hundred. It goes in a jar. At the end of the season they'll drink it, or give it to somebody who needs it, it depends how the season went.`, [
  ['Pay. And a thousand on top, for the shoes', { cash: -1600, team: 6, aura: 2 }, 5, `You put it in slowly, note by note, looking at him.

"That's in advance," you say. "I've bought *another* pair."

They're gold. They squeak. You wear them on Monday, and grown men have to go outside.

At the end of the year the jar buys the canteen ladies a week in the sun. Eleven of them. They send a photo. One of them's wearing the shoes.`, { fact: 'You paid the shoe fine in advance and turned up in gold ones. The jar sent eleven canteen ladies to the sea', why: 'They squeak' }],
  ['Appeal', { team: 4, mor: 3, cash: -350 }, 3, `You get three minutes. You're allowed one witness. You call the kit man.

[{kit}] "The clock in the corridor's four minutes fast," says {kit} under oath, with one hand on a bag of balls. "It's been fast since the flood."

There's uproar. They go out into the corridor to look. All of them. It's four minutes fast.

Every fine since the flood has to be paid back. {pal2} has taken his tie off. You've destroyed him.`, { fact: 'You appealed a fine and proved that the club\'s clock had been four minutes fast since the flood', why: 'It has been fast since the flood' }],
  ['"Double or nothing. Bin, from here, with an orange"', () => S.dl ? { team: 5, aura: 4 } : { team: 4, cash: -1200 }, 2, () => S.dl ? `It goes off the light, off the physio, and in.

Nobody makes a sound. And then somebody picks you up. They carry you out to the pitch, like that, in your socks, past a school class that's on a tour.

[Teacher] "And this," says the teacher, "is what they do all day."` : `It hits the president. He'd just come in to say hello.

He's got juice on his glasses. He takes them off, wipes them, puts them back on, and looks at the laminated sheet.

[President] "What does *that* cost?" he says.

It's a new line. It takes them ten minutes to agree on the wording.`, { do: roll1(.4), why: () => S.dl ? 'Off the light, off the physio, and in' : 'He had only come in to say hello' }]
]);
WEEK('w_thief', { n: 'Eighty, then two hundred', k: 'drama', who: '', bg: 'dressing', w: 'Monday, the lockers', c: () => S.sm.length > 6 && !S.thf }, () => `Money's been going. First it was eighty. Then two hundred, out of the goalkeeper's shoe. Nobody's said the word yet. They've just all started to take their wallets into the shower.

You come back for your charger. The lights are off.

It's Milo. He's the youngest of the kit men, he's been here since he was fifteen, he irons your number on. He's got his hand in somebody's jacket.

He looks at you. He doesn't take his hand out. It's like he's forgotten it's his.

[Milo] "I was going to put it back," says Milo. "I've put some of it back. I've got a *list*."

He has. It's in his pocket. It's got every name on it, and next to every name there's a number.`, [
  ['"How much do you need?"', { cash: -2600, mor: 3 }, 0, `It's a machine in a bar. It's called *Pharaoh's Gold*. It's got a sphinx that winks.

He tells you with his forehead against a locker. It's two thousand six hundred. He won nine hundred once. That was the worst thing that ever happened to him.

You put it all back together, before anybody comes in. Jacket, jacket, shoe. He reads out the list, you do the pockets. It's like some kind of terrible Christmas.

There's a room with coffee, on Thursdays, over a dentist's. You drive him. You wait in the car. He comes out after an hour and gets in and says: "There was a *judge* in there."`, { do: () => { S.thf = 1; }, fact: 'You caught Milo, the young kit man, stealing for a slot machine. You put it all back together and drove him to a meeting', why: 'He had a list' }],
  ['"You\'ve got till tomorrow to tell them. Or I will"', { team: 3, mor: -2, aura: 2 }, 0, `You don't sleep.

At nine he's standing on the bench. He's got his good shirt on. Twenty-five of them, and nobody's sitting down.

[Milo] "It was me," says Milo. He reads out the list. He reads out *every* name and every number, and his voice doesn't shake until he gets to the cook.

Nobody says anything for ages. Then the goalkeeper gets up. He takes his shoe off, he takes a note out of it, he goes over, and he puts it in Milo's top pocket.

[Goalkeeper] "Now you owe me two hundred and ten," he says. "So you'll have to stay."`, { do: () => { S.thf = 1; }, fact: 'Milo, the young kit man, stood on a bench and read out everybody he had stolen from', why: 'So you will have to stay' }],
  ['Close the door again. You didn\'t see anything', { mor: -4 }, 0, `They put a camera in. It takes four days.

You're in the car park when they walk him out. It's two men, and they're not even holding him. He's carrying an iron. It must be his own.

He sees you. He doesn't look angry. He gives you this little nod: *it's fine, I won't say you knew.*

On Saturday your number's on crooked.`, { do: () => { S.thf = 1; }, fact: 'You saw Milo stealing and said nothing. They walked him out with his iron under his arm', why: 'It is on crooked' }]
]);
WEEK('w_bench', { n: 'Number twenty-three', k: 'drama', who: 'agent', bg: 'bench', w: 'Monday', tg: /\b(bench(?:ed)?|not playing|starting spot|play more|playing time)\b/i, c: () => benched(3) }, () => `Three in a row. You know the bench now. You know there's a screw loose under the fourth seat. You've named a pigeon.

${ch('agent') ? `[{agent}] "I could have a coffee with {tab}," {agent} says, like the idea's only just walked in. "Nothing big. *Friends of the player are concerned.* That kind of thing."

"I haven't got friends who are concerned."

[{agent}] "You've got one now," says {agent}.` : `{tab} has written to you. She's very sweet. *I hear friends of yours are concerned,* she writes. *I'd love to help them be concerned.*`}`, [
  ['"Do it"', { fame: 4, mgr: -8, aura: 1, team: -3 }, 1, () => `It's in on Wednesday. *{LAST} CAMP: "HE'S WASTED THERE."*

You haven't got a *camp*. You've got a mom and a PlayStation.

On Thursday {coach} asks you to stay behind. He's got the paper. He's underlined one word, and it's not the one you thought. It's *he's*.

[{coach}] "Next time," he says, "knock. My door's got a handle on both sides."

You play twenty minutes on Saturday. You can feel every one of them being counted.`.replace('{LAST}', () => last().toUpperCase()), { fact: 'You let the papers say you were wasted at {club}. {coach} told you to knock next time', why: 'You have not got a camp' }],
  ['Knock on his door', () => S.dl ? { mgr: 6, mor: 3 } : { mgr: 2, mor: -2 }, 0, () => S.dl ? `You've got a speech. You've got three points and a conclusion.

[{coach}] "I was waiting for you to come," he says before you've sat down. "I was starting to think you liked it out there."

He turns the screen round. It's you. It's eleven little clips, and in every one of them you're standing still.

[{coach}] "Fix three of these," he says, "and you can throw the pigeon a party."

He *knows* about the *pigeon*.` : `He listens. He's fair. He says you're training well, and he says the other one's training better. He says it straight, he's got the numbers.

[{coach}] "What would you do?" he says. "If you were me?"

And you'd like to lie. But you've seen the other one train.

You sit in the car for a bit afterwards. It'd be so much easier if he was an asshole.`, { do: roll1(.55), att: 'men', why: () => S.dl ? 'He knows about the pigeon' : 'You have seen the other one train' }],
  ['Say nothing. Stay an hour longer. Every day', { fit: -7, mgr: 4, mor: -1 }, 0, `Week one, nobody notices. Week two, the man who does the lights stops asking when you'll be finished. He just leaves you one on.

It's you, forty balls and a wall. You hit the same spot until there's a mark. You hit the mark until there's a hole.

In week three {coach} walks past with his bag on his shoulder. He stops. He puts his finger in the hole.

He doesn't say anything. He goes home. On Saturday your name's on the sheet, and it's written in *pen*.`, { att: 'sho', fact: 'Three weeks on the bench. You hit one spot on the wall until there was a hole', why: 'He put his finger in the hole' }]
]);
WEEK('w_res', { n: 'The butcher', k: 'mates', who: '', bg: 'train', w: 'Friday, a second-team match, four hundred people', tg: /\b(second team|reserves|b team)\b/i, c: () => benched(2) && age() < 23 && !S.btc }, `They've sent you down for ninety minutes. *Rhythm*, they called it.

There's four hundred people and a dog. There's a burger van behind the goal, and when the wind turns you can't see the penalty spot.

Your man's thirty-four. He's a butcher, a real one, and he smells like it. He's got two kids, a van and eleven stitches. In the first minute he stands on your foot and leaves it there.

[The butcher] "What do you earn?" he says pleasantly.

You tell him, because you can't think of anything else.

[The butcher] "A *week*?" says the butcher.`, [
  ['Take the kicks. Do your job', { fit: -8, mgr: 6 }, 0, `He gets you eleven times. You count them in the bath, they're all different colours.

You score in the eighty-eighth. There's no noise. There's a dog barking, and one man goes "Well."

At the end the butcher holds his hand out. It's like shaking hands with a door.

[The butcher] "You didn't whinge," he says.

There's a parcel in your car when you get back to it. It's a kilo of the best steak you've ever eaten. There's a note in biro: *for the bruises. on the bruises, not in the mouth.*`, { do: () => { S.btc = 1; }, att: 'phy', fact: 'In a second-team match a butcher kicked you eleven times, and then gave you a kilo of steak', why: 'You did not whinge' }],
  ['Nutmeg him. Twice', { aura: 5, fit: -5, mgr: 1 }, 0, `The first one's an accident. He says "Oh," quite quietly.

The second one's not an accident. The whole burger queue goes *oooh*.

He catches you at the corner flag in the seventieth. There's no ball there. There's never been a ball there. You both fall into the van man's sauces.

[The butcher] "Worth it?" he says, on his back, with ketchup in his ear.

"Yeah."

[The butcher] "Yeah," says the butcher. "I'd have done it, too."`, { do: () => { S.btc = 1; }, att: 'dri', fact: 'You nutmegged a butcher twice. You both ended up in the sauces', why: 'There had never been a ball there' }]
]);
WEEK('w_bet', { n: 'Dinner for eleven', k: 'mates', who: 'pal', bg: 'dressing', w: 'Thursday, after training', tg: /\b(?:make a|team|stupid|lost? (?:a|the|my)) bet\b/i, c: () => adult() && !S.bet && !/CB|GK|DM/.test(S.p.pos) }, `{pal} throws a bib at your head.

[{pal}] "Saturday," he says. "You don't score, you pay dinner. For everybody. And not the canteen."

It's gone quiet. Eleven heads have come up. Somebody's already looking at a menu.`, [
  ['"Two. I\'ll score two"', { aura: 4, team: 2 }, 3, `There's a howl. {pal2} writes it on the tactics board, under the back four, and draws a box round it.

[{pal}] "Two, he says!" {pal} shouts down the corridor. "He says *two*!"

You hear it go from room to room, all the way to the laundry.`, { do: () => { S.bet = { g: 2, t: 'Two goals next match', cost: 8e3 }; }, why: 'It is on the tactics board' }],
  ['"One goal, and we win"', { aura: 2, team: 2 }, 2, `You shake on it. He spits in his hand first. You'd hoped he wouldn't.

[{pal}] "I'm going to have the lobster," {pal} says. "I don't even *like* lobster."`, { do: () => { S.bet = { g: 1, w: 1, t: 'Score and win', cost: 4e3 }; }, why: 'He does not even like lobster' }],
  ['"I\'ve seen you eat. No"', { team: 1, mgr: 1 }, 0, `There's a big sad noise from eleven grown men.

Somebody puts the menu away. He folds it really slowly, and he looks at you the whole time.`, { why: 'You have seen him eat' }]
]);
WEEK('w_cap', { n: 'A bit of elastic', k: 'mates', who: '', bg: 'dressing', w: 'Friday', c: () => S.rel.team > 70 && !S.capt && ovr() > need(R(S.club)) && S.tot.ap > 30 }, () => `The captain's got a cold. {coach} is standing in the middle of the room, and he's got the armband in his hand, and he's turning it inside out and back again.

He looks at ${sn(vet())}. He looks at you.

It's about as heavy as a sock. Everybody in this room's pretending to tie their boots.`, [
  ['Hold out your arm', { aura: 7, team: 4, fame: 3 }, 0, () => `He puts it on you himself. He gets it twisted, and he has to do it again.

[{coach}] "Don't give a speech," he says into your ear. "You'll want to. Don't."

You don't. In the tunnel you turn round, and there's ten people looking at the back of your head. You'd never noticed how *quiet* it is up here.

It leaves a red line on your arm. You keep looking at it, all evening, under the table.`, { do: () => { S.capt = 1; }, fact: 'You wore the armband at {club} for the first time. It left a red line on your arm', why: 'It is about as heavy as a sock' }],
  [() => `"Give it to ${sn(vet())}"`, { team: 8, aura: 3, mgr: 2 }, 0, () => `Nobody says anything. ${sn(vet())} stops with one boot on.

He gets up, takes the thing, and pulls it up over his elbow. Then he does something with his hand on the back of your neck, just quickly, on his way to the door.

It's the best pat on the neck you've ever had.`, { fact: () => `You were offered the armband at {club} and gave it to ${sn(vet())}`, why: 'With one boot on' }]
]);
WEEK('w_free', { n: 'Whose ball?', k: 'mates', who: '', bg: 'train', w: 'Thursday, last ten minutes', tg: /\bfree[- ]?kicks?\b/i, c: () => /ST|W|AM|CM/.test(S.p.pos) && S.sm.length > 2 && !S.fks }, () => `Two people have got their hand on the ball. One of them's you. The other one's ${taker()}, and he's been taking the free kicks here since before you could shave.

[{coach}] "Five each," says {coach}, and he looks at his watch. "I want to eat."

The wall's five plastic men. One of them's got a moustache. Nobody knows who drew it.`, [
  ['Five each', () => S.dl ? { aura: 5, team: 2, fit: -3 } : { aura: -1, team: 3, fit: -3 }, 0, () => S.dl ? `Four. Four out of five, and the last one knocks the moustache's head off.

He got three. He stands there for a second with his hands on his hips. Then he picks the ball up, wipes it on his shirt, and gives it to you.

"Don't lean back," he says. "You always lean back when you want it too much."

It's the best thing anybody's told you all season, and he's told you it for free.` : `Two. You put one over the fence. A car alarm goes off.

He gets four. He doesn't even take a run-up, he just sort of leans on them.

"Come tomorrow," he says when he walks past. "Seven. I'll show you what I do with the hip."

He does something with the *hip*.`, { do: () => { S.dl = chance(.5) ? 1 : 0; S.fks = S.dl ? 1 : 2; }, att: 'pas', fact: () => S.dl ? 'You won the free kicks, four out of five' : 'You lost the free kicks, and got a lesson at seven in the morning', why: () => S.dl ? 'The moustache lost his head' : 'It is something with the hip' }],
  ['Take your hand off the ball', { team: 5 }, 0, () => `"Next one's yours," says ${taker()}.

He puts it in the top corner, off the inside of the post. It makes that sound.

And you know what, you'd have hit it higher.`, { do: () => { S.fks = 2; }, att: 'men', why: 'You would have hit it higher' }]
]);
WEEK('w_swap', { n: 'Inside out', k: 'mates', who: '', bg: 'tunnel', w: 'The tunnel, ten minutes after', tg: /\bswap\b.{0,14}\bshirts?\b/i, c: () => { const m = S.sm[0]; return m && m.mi && !NAT[m.h] && CLUB[m.h] && CLUB[m.a] && R(m.h === S.club ? m.a : m.h) > 76; } }, () => { const m = S.sm[0], o = m.h === S.club ? m.a : m.h, p = squadOf(o).find(x => x.pos !== 'GK' && x.age > 19); S.tmp = p?.n; return `${p ? p.n : 'Their number ten'} is leaning on the wall with his shirt already off and inside out.

"Hey," he says. "${S.p.num}."

You used to *be* him. Not in real life. On the PlayStation, on {bf}'s floor, with a cushion under your knees. You know what his free kicks feel like in your thumbs.

He's holding it out. It's soaking.`; }, [
  ['Swap', { mor: 5 }, 0, `He pulls yours straight on. It's too tight on him. He looks at himself in the glass of the fire hose and laughs.

You carry his home in a plastic bag, on your knees, like soup.

{Bf} wants to smell it. You both smell it. It's *disgusting*. You hang it up.`, { fact: () => `You swapped shirts with ${S.tmp || 'their number ten'}, and carried it home on your knees like soup`, why: 'You used to be him on the PlayStation' }],
  ['Swap, and ask him one thing', { mor: 3 }, 0, `"How do you know he's coming?" you say. "Behind you. You never look."

He thinks about it. He looks up and down the corridor, like it's a secret.

"I look when it's *boring*," he says. "When the ball's far away. You all look at the ball. The ball's not going to kick you."

He shows you with four water bottles, on the floor, in his socks. Somebody has to come and get him. The bus is running.`, { att: 'men', fact: () => `${S.tmp || 'Their number ten'} told you: look when it is boring`, why: 'The ball is not going to kick you' }],
  ['"I can\'t. This one\'s promised"', { mor: 3, aura: 2 }, 0, `"Who to?"

"My mom."

He nods, dead serious. He puts his own shirt over your shoulder anyway.

"For her," he says. "Tell her sixty degrees. *Not* ninety."`, { msg: ['mom', 'Is this one CLEAN? Who is it? He sweats a lot. Nice boy?'], why: 'Sixty degrees, not ninety' }]
]);
WEEK('w_tape', { n: 'Frame by frame', k: 'mates', who: '', bg: 'classroom', w: 'Monday, the dark room', c: () => S.sm.length > 1 && S.sm[0].mi > 20 }, `[{coach}] "Stop," says {coach}, and the picture stops, and it's you.

It's a really bad picture of you. Your mouth's open. You're pointing at something. Behind you there's a man in the wrong shirt, completely on his own, with so much space he could've parked.

[{coach}] "What are you pointing at?" says {coach}.

Twenty-five people are waiting to hear.`, [
  ['"I haven\'t got a clue"', { mgr: 3, team: 4 }, 0, `There's a half-second when it could go either way.

Then somebody at the back makes a noise through his nose, and it goes round the whole dark room like a wave. Even {coach} has to look at his shoes.

[{coach}] "Then next time," he says, "point at the *man*."

It's a thing now. Somebody does it at breakfast. Somebody does it at a *funeral*.`, { att: 'men', why: 'Point at the man' }],
  ['"At him. I was telling somebody else to get him"', { mgr: -3, aura: 1, team: -2 }, 0, `[{coach}] "Who?" says {coach}.

You look round. Nobody's looking back. It's amazing how interesting a carpet can be.

He runs it on. The man in the wrong shirt gets the ball. He's got time to choose a corner.

[{coach}] "Again," says {coach}. "From the pointing."`, { why: 'It is amazing how interesting a carpet can be' }],
  ['Ask if you can stay and watch the rest', { mgr: 6, fit: -2 }, 0, `Everybody's gone. It's you and him and the little fan in the machine.

He doesn't say much. He stops it, he waits. He lets you find it. It takes you ages, and then you start seeing it a second *before*, it's like when you suddenly hear what they're singing.

It's dark when you come out. He throws you his car keys. "You drive," he says. "I want to see if you look in the mirrors."`, { att: 'men', why: 'You started seeing it a second before' }]
]);
WEEK('w_tired', { n: 'A guitar string', k: 'mates', who: '', bg: 'physio', w: 'Thursday', tg: /\b(play tired|exhausted|legs (?:are )?(?:gone|dead|sore|heavy))\b/i, c: () => S.p.fit < 62 }, () => `The physio's got two fingers on the back of your leg. He's stopped talking. He'd been telling you about his caravan.

[Physio] "Say something," he says.

"Like what?"

[Physio] "Anything. I want to hear if it hurts." And he presses.

You don't say anything. You make a sound like a kettle.

[Physio] "That's a guitar string," he says. "You're at ${Math.round(S.p.fit)}. You know what I'd say to a *horse* at ${Math.round(S.p.fit)}? Either I tell him or you do."`, [
  ['"Tell him. Three days off"', { fit: 20, mgr: -1 }, 0, `Three days. You sleep eleven hours, twice. You sit in a bath of ice and listen to a man talk about caravans, and you don't mind it any more. You even ask a question.

On Sunday you wake up and you've got legs. You'd forgotten. You run up the stairs just because they're there.`, { why: 'You ran up the stairs just because' }],
  ['"I\'m fine"', { fit: -3, aura: 1, mgr: 1 }, 0, `He doesn't argue. He peels off his gloves, writes something in a little green book, and turns it round so you can read it.

*Player says he is fine.* The date. The time.

[Physio] "Sign there," he says.`, { do: () => { if (!S.noinj && chance(.3)) later('w_pop', 1); }, why: 'He turned the book round' }]
]);
WEEK('w_pop', { n: 'Pop', k: 'mates', nx: 1, who: '', bg: 'physio', w: 'The first sprint of the day', c: () => !S.noinj && !S.p.inj && S.p.fit < 78 }, `You hear it before you feel it. It's like somebody's opened a can.

You don't even fall over. You just slow down, and you put your hand on the back of your leg, and it's *warm*.

The physio's already walking. He's not running. He's got the green book under his arm.

He doesn't say it. He's a really nice man. He sits down on the grass next to you.

[Physio] "So," he says. "Four berths. And a little awning."`, [
  ['"Tell me about the awning"', { mor: -4 }, 0, `Three weeks. He tells you about the awning. He tells you about the chemical toilet. You learn to walk up stairs, and then down them, that's harder.

On the last day you sign his little book. You write it yourself this time: *Player was not fine.*`, { do: () => { S.p.inj = Math.max(S.p.inj || 0, 3); }, fact: 'You said you were fine, and your hamstring went. Three weeks', why: 'Like somebody opening a can' }]
]);
