// Road to GOAT: the press room. Invented reporters who remember you, questions that know what really happened, headlines that cut your sentence in half.
// PQ(id, kinds, who asks, when it fits, question, answers). An answer: [what you say, effects, what happens, headline or [headline, tabloid version], extra].
// Extra: fu a follow-up question, fd bad blood with the club it is about, vow a promise that gets checked at the next match, h how hot the room gets, do.
Object.assign(NPS, {
  r_old: ['Reporter, thirty-one years', 'm', ['da2', 'co4', 'g9']], r_num: ['Reporter, numbers', 'm', ['g5', 'g9', 'g6']], r_club: ['Works for the club channel', 'f', ['f13', 'f4', 'f11']],
  r_far: ['Reporter, from home', 'f', ['f2', 'f1', 'f9']], r_riv: ['Reporter, from the other side', 'm', ['g8', 'g3', 'co2']], offi: ['Press officer', 'f', ['f7', 'f12', 'jo1']]
});
Object.assign(TK, { offi: () => npc('offi').n, offi1: () => np1('offi'), rold: () => npc('r_old').n, rold1: () => np1('r_old') });
const PQS = new Map(), PQ = (id, k, by, c, q, a) => PQS.set(id, { id, k: k.split(' '), by, c, q, a });

// ---------- who they write for ----------
const OUTL = { es: ['La Libreta', 'Radio Rondo', 'Grada Alta'], en: ['The Notebook', 'Radio Touchline', 'Row Z'], it: ['Il Quaderno', 'Radio Bandierina', 'Terzo Anello'], de: ['Das Notizheft', 'Radio Eckfahne', 'Block Ost'], fr: ['Le Cahier', 'Radio Corner', 'Virage Est'], pt: ['O Bloco', 'Rádio Bandeirinha', 'Bancada Norte'], nl: ['Het Schrift', 'Radio Hoekvlag', 'Vak Zuid'], tr: ['Defter', 'Radyo Korner', 'Kale Arkası'], ar: ['Al Kurras', 'Radio Al Zawiya', 'Al Saff Al Akhir'] };
const outOf = k => { const l = OUTL[DATA.lgNames[lgOf(S.club)]] || OUTL.en; return k === 'tab' ? 'The Late Edition' : k === 'r_club' ? 'Club TV' : k === 'r_far' ? homeNick().replace(/^the /i, '') + ' Weekly' : k === 'r_riv' ? l[2] : k === 'r_num' ? l[1] : l[0]; };
// The first time you see somebody you get a good look at them. After that a glance does it.
const REPS = {
  r_old: [() => `The first hand up's an old one. {rold}, ${outOf('r_old')}. He's had the same chair in row one for thirty-one years. No laptop. There's a pencil behind his ear, and he's never once smiled at a footballer.`, ["Row one. The pencil.", "The old man doesn't put his hand up any more. He looks up, and everybody else waits.", "Row one clears its throat."]],
  r_num: [() => `The next one doesn't look at you. He looks at his laptop, and the laptop looks at you. ${npc('r_num').n}, ${outOf('r_num')}.`, ["The laptop, second row.", "He scrolls while he's talking to you.", "Second row. You can see yourself in his glasses, in numbers."]],
  r_club: [() => `Big microphone, big smile, your badge on both. ${npc('r_club').n} works for the club's own channel, which means the same people pay her that pay you.`, ["The microphone with your badge on it.", "Club TV. You could do this one asleep."]],
  r_far: [() => `There's somebody at the back you don't know. Then she opens her mouth, and you do. That's home. ${npc('r_far').n}, ${outOf('r_far')}. She paid for the flight herself.`, ["Somebody at the back says your name the way they say it at home.", "The one from home's got a hand up. She's holding it with the other hand."]],
  r_riv: [() => `He isn't one of the usual ones. ${npc('r_riv').n}, ${outOf('r_riv')}. He's driven three hours to sit here and not clap.`, ["Same jacket, wrong city.", "The one from up the road's come to be rude to you."]],
  tab: [() => `One of them's standing up. {tab}, The Late Edition. No notes. She's looking at you like you're a menu.`, ["The Late Edition's by the door, where she can see your hands.", "{offi1} already has a hand over the microphone. It's The Late Edition.", "She waits until it's quiet. She's good at that."]],
  kid: [() => `Then there's a boy with a pass round his neck that reaches his knees. He won it. He's nine. Somebody lowers the microphone, and then lowers it again.`, ["Then there's a small hand up. Somebody won a competition."]]
};
const repSay = k => { const S1 = S.prs, l = REPS[k]; if (!S1.met) S1.met = []; const first1 = !S1.met.includes(k); if (first1) S1.met.push(k); return tf(first1 ? l[0]() : fresh1('rp' + k, l[1])); }, repN = k => k === 'kid' ? 'The boy' : npc(k).n;

// ---------- what they know ----------
function pcx() {
  const m = S.sm[0] || {}, nat = !!NAT[m.h], me = m.h === (nat ? S.p.nat : S.club) ? 0 : 1, nf = nextFixtures(1)[0]?.f, nx = nf && (nf.h === (nf.nat ? S.p.nat : S.club) ? nf.a : nf.h), L = S.sm.slice(0, 40), last5 = L.filter(x => x.mi && x.c !== 'F').slice(0, 5), av = last5.length ? last5.reduce((a, x) => a + x.r, 0) / last5.length : 0, D = depth(), i = L.findIndex(x => x.st === 'start' && x.c !== 'F');
  const lg = lgOf(S.club), T = lg && S.tb[lg], rk = T ? rank(T) : [], pos = rk.indexOf(S.club) + 1, pl = T ? T[S.club][0] : 0, gap = pos === 1 ? T[S.club][6] - T[rk[1]][6] : 0;
  return { m, op: m.h ? tname(me ? m.h : m.a) : '', us: m.sc?.[me] ?? 0, th: m.sc?.[1 - me] ?? 0, d: (m.sc?.[me] ?? 0) - (m.sc?.[1 - me] ?? 0), g: m.g || 0, as: m.as || 0, mi: m.mi || 0, r: m.r || 0, home: me === 0, nf, nx: nx ? tname(nx) : '', nh: nf && nf.h === (nf.nat ? S.p.nat : S.club), nr: nf && !nf.nat && nx ? riv(S.club, nx).v : 0, av, riv: D.riv ? sn(D.riv.n) : '', ro: D.riv?.o || 0, bn: i < 0 ? L.filter(x => x.c !== 'F').length : i, lg, pos, pl, gap, tg: sum('g'), ap: sum('ap') };
}
// What the transfer window did to your own club, from what the game really moved.
const wmv = (dir, d = 1) => (S.trn || []).filter(t => !t.ret && t.y === S.y && (dir > 0 ? t.to : t.from) === S.club).sort((a, b) => b.o - a.o)[d - 1];
const nxDay = () => { const f = nextFixtures(1)[0]; return f ? new Date(f.d).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' }) : 'Saturday'; };
// Papers print stars.
const stars = t => String(t).replace(/\b(f)(uck)(\w*)/gi, (_, a, b, c) => a + '***' + c).replace(/\b(s)(hit)(\w*)/gi, (_, a, b, c) => a + '***' + c).replace(/\b(c)(unt)\b/gi, '$1***').replace(/\b(b)(itch)(\w*)/gi, (_, a, b, c) => a + '****' + c).replace(/\b(a)(sshole)\b/gi, '$1******').replace(/\b(p)(uta)(\w*)/gi, (_, a, b, c) => a + '***' + c);

// ---------- after a win ----------
PQ('w1', 'win', 'r_old', p => p.d > 1, 'When did you know?', [
  ['"When their left-back tied his laces for the third time."', { aura: 4, fans: 3 }, `He doesn't laugh. He writes it down word for word and underlines *laces*.`, 'Won by the laces'],
  ['"When he blew the whistle."', { mgr: 3, team: 2 }, `Behind you {offi1} breathes out. It's the right answer. It's been the right answer since 1950.`],
  ['"Tuesday."', { aura: 6, mgr: -2 }, `Somebody at the back says *oof*. It's quiet for about a second. Then they all type at once.`, ['"Tuesday"', p => `${last()} KNEW ON TUESDAY`], { h: 1 }]
]);
PQ('w2', 'win hat', 'r_num', p => p.av > 7 && S.sm.length > 5, p => `You're averaging ${p.av.toFixed(1)} over your last five. Is that form or is that luck?`, [
  ['"What do you think?"', { aura: 2, mor: 1 }, `"I think it's going to regress," he says. "To what?" you say.

Neither of you has any idea what the other one's talking about. It's the nicest chat you've had all week.`],
  ['"If it\'s luck, I\'ve been lucky since I was six."', { aura: 4, fans: 3 }, `He types it. He even looks up for it.`, '"Lucky since I was six"'],
  ['"It\'s Monday to Friday."', { mgr: 5, team: 1 }, `There's a column for that, apparently. He fills it in.`]
]);
PQ('w3', 'win hat', 'tab', p => p.g > 0, "People are saying this team's just you. Fair?", [
  ['"There\'s eleven of us. Count them."', { team: 6, mgr: 2 }, `She counts them. She does it out loud, on her fingers, and stops at one, and smiles.`],
  ['"Which people?"', { aura: 4, team: 2 }, `"People," says {tab1}.

"Give me one name," you say.

She hasn't got one. She's got a deadline in eleven minutes and now she's got this instead.`, ['"Which people?"', () => `${last()} IN PRESS ROOM ROW`], { h: 1 }],
  ['"Some weeks."', { aura: 6, team: -8, fans: 1 }, `You hear it come out. You'd like to have it back.`, ['"Some weeks"', 'ONE-MAN BAND'], { h: 2, fu: 'w3b' }]
]);
PQ('w3b', 'fu', 'r_old', 0, 'Did you mean that?', [
  ['"No. It was a joke, and it was a shit one."', { team: 6, aura: -1, mgr: 1 }, `He nods. He crosses something out. It's the kindest thing anybody does for you all day.`],
  ['"I meant some weeks."', { aura: 3, team: -5 }, `"Right," he says, and sharpens the pencil, in there, into his own hand.`, '"I meant it"', { h: 1 }],
  ['"Write what you like. You\'re going to."', { aura: 3, mgr: -2 }, `"I write what people say, son," he says. "It's usually enough."`, 0, { h: 1 }]
]);
PQ('w4', 'win hat any', 'r_far', () => far() && S.sm.length > 1, 'They had it up on a bedsheet on {st} last night, off somebody\'s projector. The whole block was out. What do you say to them?', [
  ['"That I can hear them."', { mor: 6, fans: 3 }, `She doesn't write that down. She's got to look at the ceiling for a second first.`, '"I can hear them"'],
  ['"Give my cousin his projector back."', { fans: 6, mor: 3 }, `She laughs so loud the microphone gives up. It's the first time today anybody's laughed because something was funny.`, '"Give him his projector back"'],
  ['"Go to bed. Some of you have got work."', { fans: 4, aura: 2 }, `"You sound like my mother," she says. "I sound like mine," you say.`]
]);
PQ('w5', 'win hat', 'r_club', 0, "And how happy are you, out of ten?", [
  ['"Seven."', { aura: 2, mgr: 2 }, `"Seven!" she says. "Amazing." She's got four minutes to fill and you've given her a number.`],
  ['"Is there food after this?"', { fans: 6, aura: 1 }, `That's the clip. Two million people watch you ask a woman if there's food. There is. It's pasta. It's always pasta.`, '"Is there food?"'],
  ['"Ask me when I\'ve slept."', { mor: 2 }, `She asks what you're going to dream about. You tell her sleep.`]
]);
PQ('w6', 'win', 'r_old', p => p.pl > 24 && p.pos === 1 && p.gap > 5, p => `${cap1(NWDS[p.gap] || String(p.gap))} points clear. Are you going to say the word, or do I have to?`, [
  ['"You say it."', { mgr: 3, aura: 2 }, `"I'm seventy-one," he says. "I don't jinx things."`],
  ['"Champions."', { aura: 6, fans: 6, mgr: -5 }, `{offi1} shuts her eyes. Somewhere in this building there's a coach with this on in the background.`, ['"Champions"', () => `${last()}: IT'S OVER`], { h: 1, vow: 'win' }],
  ['"What word?"', { team: 3, mgr: 4 }, `He nearly smiles. It gets as far as one side.`]
]);
PQ('w7', 'win', 'r_riv', p => S.crb && S.crb.aw === 1 && S.sm[0]?.sc && p.nr < 2, "You've got a lot to say when you're winning.", [
  ['"You\'ve got a lot to ask when I\'m winning."', { aura: 5, fans: 3 }, `Somebody behind him goes "ooh". It's a grown man with a mortgage.`],
  ['"I\'ll come back when we lose. Same chair."', { mgr: 2, fans: 3 }, `He writes the date down. He'll hold you to it, that one.`],
  ['"Next."', { aura: 2, fame: 1 }, `{offi1} says "Next" at exactly the same time, and for a second you're a double act.`, 0, { h: 1 }]
]);
PQ('w8', 'win', 'r_num', p => p.g === 0 && p.as === 0 && p.mi > 60, p => `No goal, no assist, ${p.r.toFixed(1)}. What did you actually do out there?`, [
  ['"Ran."', { mgr: 5, team: 3 }, `"How far?" he says. You don't know. He does. He tells you, and it's further than you thought.`],
  ['"Ask the man who was marking me. He\'s in the bath."', { aura: 5, fans: 3 }, `The room likes that one. He types it into the wrong column.`, '"He\'s in the bath"'],
  ['"Won."', { team: 4, aura: 2 }, `It's a good word. It doesn't need any others.`]
]);

// ---------- after a defeat ----------
PQ('l1', 'loss', 'r_old', 0, 'What got said in there?', [
  ['"Nothing. That\'s how you know."', { mgr: 2, aura: 1 }, `He nods. He's stood outside enough of those doors.`],
  ['"That stays in there."', { team: 7, mgr: 4 }, `Two of your lot are listening from the corridor. One of them leaves you the last banana.`],
  ['"You\'d have to bleep it."', { fans: 3, aura: 3, mgr: -5 }, `Everybody laughs. You laugh. It's a funny room, for a funeral.`, ['"You\'d have to bleep it"', 'WAR IN THE DRESSING ROOM'], { h: 2 }]
]);
PQ('l2', 'loss', 'r_old', 0, 'Whose fault was that?', [
  ['"Mine."', { team: 8, mgr: 3, fans: 4, mor: -4 }, `It wasn't. Not really. {pal} looks at you for a long time on the way home and doesn't bring it up.`, '"Mine"'],
  [p => p.th > 1 ? '"Watch the second goal and you tell me."' : '"Watch the goal and you tell me."', { team: -9, aura: 1 }, `He will, he says. So will everybody. There's a man in your dressing room who's watching it already.`, ['"Watch the goal"', () => `${last()} POINTS THE FINGER`], { h: 2 }],
  ['"Theirs. They were better."', { mgr: 3, fans: -2 }, `It's true, and it's no use to anybody.`]
]);
PQ('l3', 'loss', 'tab', 0, 'Is it true somebody threw something in the dressing room?', [
  ['"A towel. That\'s what they\'re for."', { team: 4, aura: 2 }, `"At who?" she says. "At the basket," you say. It was not at the basket.`],
  ['"Come in and look."', { aura: 4, mgr: -2 }, `"Can I?" says {tab1}. She's got her bag on her shoulder already.`],
  ['"Who told you that?"', { team: -5 }, `And now she knows it's true. You both watch it land. "Thank you," she says, and she means it.`, ['What was thrown?', 'THROWN: INSIDE THE BUST-UP'], { h: 1 }]
]);
PQ('l4', 'loss draw', 'r_num', p => p.mi > 45 && p.r < 6.5 && !S.sm.some((x, i) => i && x.mi && x.c !== 'F' && x.r < p.r), p => `${p.r.toFixed(1)}. That's your worst of the season.`, [
  ['"I know. I was there."', { mgr: 3, fans: 3 }, `He stops typing. You don't think anybody's ever just said yes to him before.`, '"I know. I was there"'],
  ['"Then it goes up from here."', { mor: 2 }, `"Statistically," he says. You nearly hug him.`],
  ['"Do you ever go outside?"', { aura: 4, fans: 5, fame: 1 }, `He thinks about it properly. "Tuesdays," he says.`, '"Do you ever go outside?"', { h: 1 }]
]);
PQ('l5', 'loss draw', 'r_old', p => p.home, 'They whistled you off. Did you hear it?', [
  ['"They paid. They can whistle."', { fans: 7 }, `"Twenty-eight euros, the cheap seats," he says. "Then it's cheap," you say.`, '"They paid"'],
  ['"I play better angry."', { aura: 4, fans: 1 }, `He looks at you over his glasses. "You'll be marvellous on Saturday, then," he says.`],
  ['"They could try it louder. We nearly woke up."', { aura: 4, fans: -7, fame: 2 }, `It was funny in your head. It's a lot less funny with a full stop after it.`, ['"Louder"', () => `${last()} TURNS ON THE FANS`], { h: 2 }]
]);
PQ('l6', 'loss', 'r_club', 0, "It's a tough one! What do you take from it?", [
  ['"The bus."', { aura: 4, fans: 4, mgr: -1 }, `Her smile stays where it is. Her eyes go and stand in the corridor.`, '"The bus"'],
  ['"That I don\'t want to feel like this again."', { fans: 4, mgr: 3 }, `She puts the microphone down a bit. For a second she isn't working.`],
  ['"We go again."', { mgr: 2 }, `It's what you say. Everybody in the room could've said it with you. One or two of them move their lips.`]
]);
PQ('l7', 'loss', 'tab', p => S.sm.filter(x => x.c !== 'F').slice(0, 3).length === 3 && S.sm.filter(x => x.c !== 'F').slice(0, 3).every(x => x.w < 0), 'Three in a row. Has he lost you?', [
  ['"We lost three matches. We didn\'t lose him."', { mgr: 8, team: 4 }, `She writes that one down slowly. It's no good to her at all.`, '"We didn\'t lose him"'],
  ['"Ask him."', { mgr: -8, aura: 1 }, `Two words. You could've said any two words in the world.`, ['"Ask him"', 'HAS THE BOSS LOST THEM?'], { h: 2 }],
  ['"We\'re the ones with the boots on."', { mgr: 5, team: 2, fans: 3 }, `Row one makes a note. It's the kind of line he likes.`]
]);
PQ('d1', 'draw', 'r_old', 0, 'A point won, or two lost?', [
  ['"Ask me in May."', { mgr: 2, aura: 1 }, `He turns to a page near the back of the notebook and writes *May*, and your name. He's got a few of those.`],
  ['"Two. Don\'t let anybody tell you different."', { fans: 5, mgr: -1 }, `"Nobody was going to," he says.`, '"Two lost"'],
  ['"I\'ve had dates like that."', { fans: 4, aura: 3 }, `It takes the room a second. Then it takes the whole room.`, '"I\'ve had dates like that"']
]);

// ---------- three goals ----------
PQ('h1', 'hat', 'r_club', 0, "Three! Where's the ball going?", [
  ['"My mom\'s. Next to the rice cooker."', { fans: 7, mor: 4 }, `Eleven hours later there's a photo of a shelf, a rice cooker, and an empty space with a doily on it.`, '"Next to the rice cooker"'],
  ['"The kit man\'s holding it hostage. I owe him money."', { team: 5, fans: 3 }, `Off camera, {kit} holds up a number of fingers. It's gone up.`],
  [() => S.tot.hat > 1 ? '"With the others."' : '"I\'m going to have to buy a shelf."', { aura: 6, fame: 3 }, `She does a big "wow" at the camera. You can hear yourself being unbearable. It's rather nice.`]
]);
PQ('h2', 'hat', 'r_old', 0, "Keep one, give two back. Which one?", [
  ['"The ugly one. I had to work for the ugly one."', { aura: 3, team: 3, mgr: 2 }, `He puts a little star next to that. You can see it from here.`, '"I\'d keep the ugly one"'],
  ['"I\'m not giving anything back."', { aura: 5, fans: 4 }, `"No," he says. "I wouldn't, either."`],
  ['"The first. After that I was just enjoying myself."', { aura: 5, fans: 2, team: -1 }, `Somewhere there's a goalkeeper hearing that on a bus.`, '"I was just enjoying myself"', { h: 1 }]
]);

// ---------- when you don't play ----------
PQ('b1', 'bench', 'r_old', p => p.bn > 2, p => `${numw(p.bn)} matches now since you started one. How are you sleeping?`, [
  ['"On my side."', { aura: 4, fans: 2 }, `He waits. That's how he does it, he waits. You wait as well. You're better at it than most.`],
  ['"Badly."', { fans: 6, mor: 2 }, `It's very quiet for a room full of people with phones. He nods, and doesn't ask the next one.`, '"Badly"'],
  ['"Ask him."', { mgr: -8, fame: 2, fans: 2 }, `Everybody in the room knows who *him* is. {offi1} drops her pen on purpose.`, ['"Ask him"', () => `${last()} GOES TO WAR`], { h: 2 }]
]);
PQ('b2', 'bench', 'tab', p => p.riv, p => `${p.riv} plays. You don't. Are you better than him?`, [
  ['"He\'s playing, so no."', { mgr: 5, team: 6 }, `She puts her pen away. There's nothing for her here.`],
  ['"I think so. If I didn\'t, I\'d be in the wrong job."', { aura: 5, team: -1, fans: 3 }, `It's a fair answer. You can already see it with the second half missing.`, ['"If I didn\'t, I\'d be in the wrong job"', '"I\'M BETTER THAN HIM"'], { h: 1 }],
  ['"Put us both out there and count."', { aura: 5, team: -5, mgr: -3, fans: 3 }, `"Count what?" says {tab1}. "Anything," you say.`, ['"Count"', p => `${last()} CALLS OUT ${p.riv.toUpperCase()}`], { h: 2 }]
]);
PQ('b3', 'bench', 'r_num', p => S.sm.filter(x => x.c !== 'F').length > 4, () => { const l = S.sm.filter(x => x.c !== 'F').slice(0, 6), n = l.reduce((a, x) => a + x.mi, 0); return `${n} minutes in the last ${l.length} matches. What can anybody do with ${n} minutes?`; }, [
  ['"Warm up. I\'m very warm."', { fans: 6, aura: 3 }, `He's laughing before he's finished typing it. It's on a T-shirt by Friday.`, '"I\'m very warm"'],
  ['"More than he thinks."', { aura: 3, mgr: -4, fans: 3 }, `He doesn't ask who *he* is. He just presses enter.`, ['"More than he thinks"', () => `${last()} BLASTS COACH`], { h: 1 }],
  ['"Learn."', { mgr: 5 }, `It's one word and it costs you something. {coach} hears about it before you're back in the car.`]
]);
PQ('b4', 'bench', 'tab', () => !S.loan, 'Do you want out?', [
  ['"I want to play."', { aura: 2, mgr: -1 }, `That's what you said. You said four words. Remember that, because you're about to see what happens to them.`, ['"I want to play"', () => `${last()} WANTS OUT`], { h: 1 }],
  ['"I\'ve just found a decent baker. I\'m not going anywhere."', { fans: 6, mgr: 3 }, `By the evening there's a queue outside the baker's.`, '"I\'ve found a decent baker"'],
  [() => ch('agent') ? '"Ask {agent}."' : '"I don\'t know yet."', { aura: 2, mgr: -4, fame: 3, fans: -3 }, () => ch('agent') ? `She's got the number. She's always had the number. Eleven minutes later {agent} rings you, shouting, and you can hear the smile through the shouting.` : `It's honest. You can feel honest costing you money.`, ['The door\'s open', () => `${last()}: I COULD GO`], { h: 1 }]
]);
PQ('b5', 'bench win loss draw', 'r_old', p => p.m.st === 'bench' && p.mi > 0 && p.g > 0, p => `${p.mi} minutes, one goal. Is that a message?`, [
  ['"It\'s a goal. If I want to send a message I\'ve got a phone."', { aura: 4, mgr: 3, fans: 3 }, `He likes that. He writes it down and then reads it to himself, moving his lips.`, '"I\'ve got a phone"'],
  ['"Did he get it?"', { aura: 6, fans: 5, mgr: -4 }, `The room makes the noise a playground makes.`, ['"Did he get it?"', 'MESSAGE SENT'], { h: 1 }],
  ['"I was cold. I wanted to do something."', { fans: 4, team: 3 }, `It's more true than they think.`]
]);

// ---------- the night before something big ----------
PQ('f1', 'final', 'r_old', 0, "I've done nineteen of these. All I ever remember is the quiet in the tunnel. What do you think you'll remember?", [
  ['"My mother\'s hat."', { fans: 5, mor: 5 }, `"What sort of hat?" he says. It's a very big hat. You show him with your hands. That's the picture they use.`, '"My mother\'s hat"'],
  ['"Lifting it."', { aura: 6, mor: 4 }, `He holds your eye for a bit. "That's what the other lot said yesterday," he says.`, '"Lifting it"', { h: 1 }],
  ['"I\'ll tell you tomorrow night."', { mgr: 3, mor: 3 }, `"I'll be in row one," he says.`]
]);
PQ('f2', 'final riv', 'r_riv', p => p.nx, "They say they've got a plan for you.", [
  ['"Is it a good one?"', { aura: 4, fans: 3 }, `He's not allowed to say. He looks like he'd love to say.`],
  ['"So did the last lot. Ask them how it went."', { aura: 6, fans: 4 }, `He's got a face on him now. He'll be delighted with that all the way home.`, ['"Ask them how it went"', p => `${last()} LAUGHS AT ${p.nx.toUpperCase()}`], { h: 1, fd: 8 }],
  ['"Then I\'ll need one as well."', { mgr: 5 }, `{offi1} gives you half a nod. It's the most she's ever given anybody.`]
]);
PQ('f3', 'final riv', 'tab', p => p.nx && !S.vw && S.p.pos !== 'GK', 'Are you going to score?', [
  ['"Yes."', { aura: 6, fans: 4, fame: 3 }, `One word. There's a cartoonist in the second row who's drawing already.

You've done it now.`, ['"Yes"', () => `${last()}: I WILL SCORE`], { h: 1, vow: 'goal' }],
  ['"I\'m going to try not to fall over."', { team: 4, fans: 4 }, `She waits for the real answer. That was it.`],
  ['"We\'re going to win. I don\'t mind who scores."', { team: 6, aura: 3, fans: 3 }, `*Going to win.* You can see two of them put a circle round it.`, ['"We\'re going to win"', 'IN THE BAG'], { vow: 'win' }]
]);
PQ('q1', 'riv', 'r_riv', p => p.nf && !p.nh && !p.nf.neu, p => `You're coming to ours on ${nxDay()}. Nervous?`, [
  ['"I\'ve ordered earplugs."', { fans: 5, aura: 3 }, `He nearly likes you for that. He fights it off.`, '"I\'ve ordered earplugs"'],
  ['"I hope they\'ve learned the words. They mumble."', { aura: 6, fans: 7 }, `You can hear a whole city putting its fork down.`, ['"They mumble"', p => `${last()} WINDS UP ${p.nx.toUpperCase()}`], { h: 2, fd: 14 }],
  ['"It\'s the best ground in the country. I mean that."', { mgr: 2, fans: -6, aura: 1 }, `He's got nothing to write. He came all this way. Your own lot, on the other hand, have got plenty.`, ['"The best ground in the country"', 'WHOSE SIDE ARE YOU ON?'], { fd: -12 }]
]);
PQ('q2', 'riv', 'tab', p => p.nr > 2, p => `Do you hate ${p.nx}?`, [
  ['"I don\'t know them."', { mgr: 3 }, `"You will," she says.`],
  ['"My barber does. I\'d have to find a new barber."', { fans: 7, aura: 3 }, `The barber's got it framed by closing time.`, '"I\'d need a new barber"'],
  ['"Yes."', { fans: 10, aura: 4, mgr: -5, fame: 2 }, `{offi1} stands up. She sits down again. There's nothing you can do with a *yes*.`, ['"Yes"', '"I HATE THEM"'], { h: 2, fd: 18 }]
]);
PQ('q3', 'riv', 'r_old', p => p.nr > 3, "My father took me to my first one of these. Sixty-one years ago. Who told you what this match is?", [
  ['"A cab driver. He didn\'t let me out until I\'d got it."', { fans: 7, mor: 2 }, `"How long did it take?" he says. "Forty euros," you say.`, '"He didn\'t let me out"'],
  ['"Nobody has to tell you. You just look at people\'s faces."', { fans: 5, aura: 3, mgr: 2 }, `He takes his glasses off and cleans them. They were clean.`],
  ['"You just did."', { aura: 3, fans: 3 }, `It takes him a second. Then he writes his own sentence down, in his own notebook, and shakes his head.`]
]);

// ---------- what you did to them ----------
const bw = () => cap1(cb0().what);
PQ('k1', 'bait', 'r_riv', 0, () => `${bw()}. In front of all of them. What goes through your head?`, [
  ['"Nothing. It\'s lovely."', { aura: 5, fans: 4 }, `He looks at you like you've keyed his car.`, '"Nothing. It\'s lovely"', { h: 1, fd: 5 }],
  ['"That they\'d stopped singing."', { aura: 7, fans: 6, fame: 3 }, `There it is. You feel it go out of the room and down the wires.`, ['"They\'d stopped singing"', () => `${last()} MOCKS ${cbT().toUpperCase()}`], { h: 2, fd: 11 }],
  ['"That my mother was going to kill me. She rang. She did."', { fans: 5, mgr: 4 }, `Even he laughs. He hates himself for it.`, '"My mother rang"', { fd: -12 }]
]);
PQ('k2', 'bait', 'tab', 0, 'There were kids in that end.', [
  ['"They taught me two new words."', { aura: 6, fans: 4 }, `Half the room's laughing into its sleeve. The other half's typing.`, ['"They taught me two new words"', () => `${last()} BLAMES THE KIDS`], { h: 2, fd: 6 }],
  ['"Then I\'m sorry to the kids. Just the kids."', { mgr: 3, fans: 2 }, `"Just the kids," says {tab1}, writing. "Just the kids," you say.`, '"Just the kids"', { fd: -8 }],
  ['"Were they the ones with the flares?"', { aura: 4, fans: 3 }, `"Some of them," says somebody from the other side, very quietly.`, 0, { h: 1, fd: 4 }]
]);
PQ('k3', 'bait', 'r_old', 0, 'Would you do it again?', [
  ['"Twice."', { aura: 7, fans: 5, mgr: -5, fame: 2 }, `He puts the pencil down. "I'd like it on record," he says, "that I've missed this."`, ['"Twice"', '"I\'D DO IT TWICE"'], { h: 2, fd: 10 }],
  ['"I\'d score again. The rest just happens."', { aura: 3, mgr: 2 }, `"It doesn't, though, does it," he says. Not unkindly.`],
  ['"No. It was stupid. It was a lot of fun, and it was stupid."', { mgr: 6, aura: -1, fans: -2 }, `{offi1} looks at you like you've brought her flowers.`, '"It was stupid"', { fd: -14 }]
]);
PQ('k4', 'bait', 'tab', () => S.crb && S.crb.w < 0, 'You did all that. And then you lost.', [
  ['"I noticed."', { mgr: 1, aura: 2 }, `She lets you sit in it. It isn't comfortable in there.`],
  ['"Then I\'ve got it coming. They can send me what they like."', { fans: 3, mgr: 4 }, `They do. It takes your phone two days to get through it.`, '"I\'ve got it coming"', { fd: -14 }],
  ['"They\'ll remember me. They won\'t remember the score."', { aura: 5, team: -7, mgr: -5 }, `You hear a chair in the corridor. That was one of yours, getting up.`, ['"They won\'t remember the score"', () => `${last()} DOESN'T CARE`], { h: 2, fd: 8 }]
]);

// ---------- cards ----------
PQ('r1', 'red', 'r_old', 0, 'Was it a red?', [
  ['"Yes."', { mgr: 5, team: 5, fans: 2 }, `He waits for the *but*. There isn't one. He looks almost let down.`, '"Yes"'],
  ['"Ask the referee. He\'s the only one who saw it."', { aura: 4, fans: 4, mgr: -3, cash: -5e3 }, `It costs you five thousand euros. It's in an email by nine o'clock, with *kind regards* on it.`, ['"The only one who saw it"', () => `${last()} BLASTS REF`], { h: 1 }],
  ['"Slowed down, everything\'s a red. Try it with your breakfast."', { fans: 6, aura: 3 }, `Somebody does. It's got a hundred thousand views: a man buttering toast, very slowly, like a killer.`, '"Try it with your breakfast"']
]);
PQ('r2', 'red', 'tab', 0, 'Have you got a temper?', [
  ['"No."', { aura: 2 }, `You say it a bit loud.`, 0, { h: 1 }],
  ['"I\'ve got a mother with one. I\'m the calm one."', { fans: 6, mor: 1 }, `She'll ring about that too.`, '"I\'m the calm one"'],
  ['"I\'ve got a good one. I just left it in the wrong place."', { mgr: 3, aura: 3 }, `Row one writes that down as well. It's a good night for row one.`]
]);

// ---------- somebody else's place ----------
const spN = () => S.spot?.n ? sn(S.spot.n) : depth().riv ? sn(depth().riv.n) : pal();
PQ('s1', 'spot', 'r_old', 0, () => `That was ${spN()}'s place. Have you two talked?`, [
  ['"He shook my hand before I\'d got my boots off."', { team: 8, mgr: 3 }, `He writes it down, and he writes something next to it, and it's not about you. Good for him.`, '"He shook my hand"'],
  ['"It isn\'t his. It isn\'t mine either. It\'s the coach\'s."', { mgr: 6, team: 3 }, `You could print that on the wall of the training ground. Somebody probably will.`],
  ['"What do I say? Sorry I\'m good?"', { aura: 6, team: -7, fame: 2 }, `You were going for funny. In the corridor nobody's laughing.`, ['"Sorry I\'m good?"', 'NOT SORRY'], { h: 2 }]
]);
PQ('s2', 'spot', 'tab', 0, () => `So that's ${spN()} finished here, is it?`, [
  ['"You\'ve never seen him train."', { team: 8, aura: 1 }, `"No," she says. "Have you?" You get up at half past seven to watch him train. You don't tell her that.`, '"You\'ve never seen him train"'],
  ['"I hope he stays. I need somebody behind me who scares me."', { team: 5, mgr: 4, fans: 3 }, `It's the truest thing you say all day, and it's on page nineteen.`, '"He scares me"'],
  ['"That\'s not my problem."', { aura: 3, team: -8, mgr: -1 }, `Even {tab1} looks up.`, ['"Not my problem"', 'COLD'], { h: 2 }]
]);
PQ('s3', 'spot', 'r_num', p => p.ro > ovr() + 1, p => `He's ${anN(p.ro)}. You're ${anN(ovr())}. On paper he's better than you.`, [
  ['"Then play him on paper."', { aura: 7, fans: 5, team: -3 }, `It's very quiet, and then it isn't. You'll be hearing that one for years.`, ['"Then play him on paper"', 'PAPER TIGER'], { h: 1 }],
  ['"He might be. I\'m the one who\'s running."', { mgr: 4, fans: 3 }, `He looks for the running. He's got it. He nods.`],
  ['"Who does the paper?"', { fans: 3, aura: 2 }, `"Me," he says. Neither of you knows where to look.`]
]);

// ---------- people come and go ----------
PQ('c1', 'comp', 'tab', () => S.comp, () => `${S.comp.fee ? '€' + S.comp.fee + 'm' : 'A new man'}, and he plays where you play. How did they tell you?`, [
  ['"You just did."', { fans: 5, mgr: -4, aura: 2 }, `You can see it hit her that it's true. She's almost sorry. She writes it down anyway.`, ['"You just did"', 'KEPT IN THE DARK'], { h: 1 }],
  ['"I hope he\'s brought a coat. It\'s cold on that bench."', { aura: 7, fans: 5, team: -4, mgr: -2 }, `Big laugh. The biggest you've ever had in here. You can feel somebody's agent saving it.`, ['"I hope he\'s brought a coat"', () => `${last()} FREEZES OUT NEW BOY`], { h: 2 }],
  ['"Good. I was getting bored of being first in."', { mgr: 5, team: 3, aura: 2 }, `{coach} doesn't say anything about it. The next morning he's there before both of you.`, '"I was getting bored"']
]);
PQ('c2', 'comp', 'r_old', () => S.comp, () => `You're ${age()}, and they've just bought ${sn(S.comp.n)}. Do you feel that in your stomach?`, [
  ['"Yes."', { fans: 5, mor: 2, mgr: 1 }, `He nods for a while. "They usually say no," he says.`, '"Yes"'],
  ['"I had a big lunch."', { aura: 4, fans: 3 }, `"Fish?" he says. It was fish. How does he do that?`],
  ['"I felt it for a day. Then I went to training."', { mgr: 6, aura: 2 }, `He asks you what time. You tell him. He whistles.`, '"I felt it for a day"']
]);
PQ('g1', 'left', 'r_old', () => wmv(-1), () => `${sn(wmv(-1).n)}'s gone. How did you hear?`, [
  ['"On my phone. Same as you."', { fans: 5, mgr: -4 }, `He stops writing. He looks at the wall behind you, where the sponsors are. "They used to ring," he says.`, ['"On my phone"', 'NOBODY TOLD THEM'], { h: 1 }],
  ['"From him. He rang me from the car park."', { team: 5, mor: 1 }, `"What did he say?" That one you keep.`, '"He rang me from the car park"'],
  ['"His locker was empty. He\'d left one sock in it."', { fans: 5, aura: 2, mor: -1 }, `He writes *one sock*. It's the headline. He's been doing this for thirty-one years, and he knows a headline.`, 'One sock']
]);
PQ('g2', 'left', 'tab', () => wmv(-1), () => `First ${sn(wmv(-1).n)}. Who's next, you?`, [
  ['"Somebody has to turn the lights off. I\'m staying."', { fans: 8, mgr: 3 }, `You can hear a scarf being knitted.`, '"I\'m staying"'],
  ['"Ask me when the window\'s open."', { aura: 3, fans: -6, fame: 4, mgr: -4 }, `Your phone starts before you're off the chair.`, ['"Ask me when the window\'s open"', () => `${last()} OPENS THE DOOR`], { h: 1, do: () => { S.p.hyp = 1; } }],
  ['"I\'ve put a shelf up. I\'m not doing that twice."', { fans: 6, mor: 1 }, `It isn't even straight, that shelf.`, '"I\'ve put a shelf up"']
]);
PQ('n1', 'new', 'r_club', () => wmv(1), () => `${sn(wmv(1).n)}'s here! What's he like?`, [
  ['"He sat in the wrong seat on the bus. He knows now."', { team: 6, fans: 4 }, `{pal} had to be held back. He's still not over it.`, '"He knows now"'],
  ['"Ask me when he\'s passed to me."', { aura: 4, fans: 3 }, `Four days later in training he passes to you, points at you, and holds one finger up to the camera.`],
  ['"Quiet. Give him a week."', { team: 4, mgr: 2 }, `He's not quiet. He's just scared of {kit}. Everybody is, to start with.`]
]);
PQ('n2', 'new', 'r_old', () => wmv(1)?.fee > 30, () => `€${wmv(1).fee}m. Is anybody worth that?`, [
  ['"It\'s a number somebody wrote down. He still has to run."', { mgr: 3, team: 3, fans: 2 }, `"I've got a car like that," he says.`, '"He still has to run"'],
  ['"My mom\'s got a nurse next door who works nights. You tell me."', { fans: 8, aura: 3, mgr: -1 }, `He doesn't write that one down. He puts it in the column on Sunday, the whole of it, on its own, with nothing round it.`, '"You tell me"'],
  ['"He\'s cheap. Wait till you see my price."', { aura: 6, fame: 3, team: -2 }, `Laughter. {offi1} makes a small noise, like a kettle a long way off.`, ['"Wait till you see my price"', () => `${last()} WANTS MORE`], { h: 1 }]
]);

// ---------- your own future ----------
PQ('o1', 'rum', 'tab', () => S.off.some(o => o.t === 'buy'), () => `${S.off.find(o => o.t === 'buy').c}. Yes or no?`, [
  ['"No."', { fans: 9, mgr: 4 }, `That's it? That's it. She looks at the word like somebody's handed her a baby.`, '"No"'],
  ['"My phone\'s been broken since June."', { fans: 2, aura: 3, fame: 1 }, `It rings. It's in your pocket and it rings, and there are forty people in the room.`, '"My phone\'s broken"'],
  ['"If they ring, I\'ll pick up. I was raised properly."', { fans: -9, aura: 3, fame: 5, mgr: -4 }, `That's the sentence. Everything you've said since you were six comes second to that one now.`, ['"I\'ll pick up"', 'COME AND GET ME'], { h: 2 }]
]);
PQ('t1', 'con any', 'r_old', () => S.con.to - S.y <= 1 && !S.loan, 'Your contract runs out in {to}. Where\'s the pen?', [
  ['"Upstairs. It\'s always been upstairs."', { fans: 4, mgr: -2 }, `Upstairs hears about it at ten past six.`, ['"The pen\'s upstairs"', 'OFFER ME A DEAL'], { h: 1 }],
  ['"Give me yours. I\'ll sign now."', { fans: 9, aura: 2 }, `He holds the pencil out. He's not joking. You sign the back of his notebook, and he puts the date on it.`, '"Give me yours"'],
  ['"I\'m not in a hurry."', { aura: 3, fans: -6, fame: 2 }, `You're not. Everybody else is.`, ['"No hurry"', () => `${last()} STALLS`], { h: 1 }]
]);
PQ('o2', 'any rum', 'r_riv', () => S.fame > 45 && S.club.length && rivalOf(S.club), () => `Would you ever play for ${tname(rivalOf(S.club))}?`, [
  ['"I\'d rather sell fish."', { fans: 12, aura: 3 }, `A fish shop on the corner of the ground puts your name on the board. Monday's special.`, '"I\'d rather sell fish"', { fd: 9 }],
  ['"Never say never."', { fans: -13, fame: 4, aura: 1 }, `Nobody's ever said that sentence and been fine afterwards.`, ['"Never say never"', 'JUDAS IN WAITING'], { h: 2 }],
  ['"They\'ve never asked. It\'s a bit rude."', { fans: 4, aura: 4 }, `It gets a laugh in two cities, which is more than anybody else has managed.`]
]);

// ---------- your nights, your money, your people ----------
PQ('p1', 'pap', 'tab', 0, "There's a photograph. The clock behind you says ten to four.", [
  ['"That clock\'s been broken for years."', { fans: 6, aura: 4, mgr: -2 }, `By lunchtime somebody's been down there to check. It has. It really has. You didn't know that.`, '"The clock\'s broken"'],
  [() => `"I'm ${age()}. I play on ${nxDay()}. Judge me then."`, { aura: 5, mgr: 2, fans: 2 }, `You said it nice and calm, and now you'd better bloody play.`, '"Judge me then"', { vow: 'win' }],
  ['"Nice jacket, though."', { aura: 5, fame: 4, mgr: -6 }, `The jacket sells out. {coach} doesn't own a jacket like that. {coach} doesn't laugh about the jacket.`, ['"Nice jacket"', 'PARTY ANIMAL LAUGHS IT OFF'], { h: 1 }]
]);
PQ('a4', 'any pap', 'tab', () => S.things?.length || S.lv?.car, () => `You've got a lot of new things. ${cap1(TK.thing())}, for a start. What does your first coach say?`, [
  ['"He says one-touch."', { mgr: 3, aura: 3, fans: 4 }, `He watches it on the news, {coach0} does, and he says it again, to the television.`, '"He says one-touch"'],
  ['"He asks what it does to the gallon."', { fans: 4 }, `He does, as well. Every single time.`],
  ['"It\'s my money."', { aura: 2, fans: -4, fame: 2 }, `It is. It's never sounded worse.`, ['"It\'s my money"', 'MONEY, MONEY, MONEY'], { h: 1 }]
]);
PQ('a6', 'any', 'tab', () => crewN() > 1 && S.fame > 25, "Your friends live off you. Do you mind?", [
  ['"They fed me when I was nine. We\'re not even close to even."', { fans: 7, aura: 4, mor: 2 }, `{f1} rings that night and talks about football for forty minutes. Not a word about it. {F1s} rang, though.`, '"Not even close to even"', { do: () => crewL().slice(0, 3).forEach(c => trust(c.id, 5, 'What you said about them on television')) }],
  ['"Which ones? Give me names, I\'ll send them the bill."', { fans: 4, aura: 2 }, `Four people text you at the same time to say it isn't them.`],
  ['"Next question."', { aura: 1 }, `You say it too fast. She's got ears, {tab1}.`, ['"Next question"', 'THE HANGERS-ON'], { h: 1 }]
]);

// ---------- any other day ----------
PQ('a1', 'any', 'r_club', () => far() && !vCity0(), "You've been here a while now! Say something in {lang}!", [
  ['Say the only whole sentence you know', { fans: 9, team: 5, fame: 2 }, `It's a filthy sentence. {pal} taught you it. He told you it meant *thank you for the coffee*.

It's quiet for one second. Then the whole room's crying. The Late Edition's crying. {offi1} has got her head on the desk.`, 'Thank you for the coffee'],
  ['Say it badly, and say it anyway', { fans: 8, mor: 3 }, `You get two verbs wrong and somebody's gender. They clap. Actual reporters, clapping, with their actual hands.`, 'Getting there'],
  ['"I speak football."', { aura: 1, fans: -3 }, `Somewhere, somebody's language teacher turns the television off.`]
]);
const vCity0 = () => { const l = DIALECT[lgOf(S.club)]; return nativeL(l) || l === 'English'; };
PQ('a2', 'any', 'r_old', 0, "What do you do when you can't sleep?", [
  ['"Ring my mother. She can\'t either."', { fans: 6, mor: 3 }, `He puts the pencil down on that one.`, '"She can\'t either"'],
  ['"Walk. You\'d be surprised who\'s up."', { aura: 4, fans: 3 }, `"I wouldn't," he says. "I've seen you. I'm the one with the dog."`],
  ['"I sleep fine."', { aura: 1 }, `He looks at your eyes for a while. He doesn't write anything down.`]
]);
PQ('a3', 'any win', 'kid', 0, 'Are you ever scared?', [
  ['"Every time. Then I touch the ball, and it goes away."', { fans: 8, mor: 5 }, `He thinks about it. "Me too," he says. "But with maths."`, '"Then I touch the ball"'],
  ['"Of my mother."', { fans: 7, aura: 1 }, `He nods. He doesn't even smile. That's just a fact, to him.`, '"Of my mother"'],
  ['"Are you?"', { fans: 6, mor: 3 }, `"No," he says. Then: "Of the big dog at number twelve." You ask him what it's called. It's called Biscuit. You both agree that makes it worse.`, 'The big dog at number twelve']
]);
PQ('a5', 'any win hat', 'r_num', () => goatRk() < 60 && goatRk() > 1, () => `You're ${ord(goatRk())} on the all-time list now. You're ${age()}. How does that sound?`, [
  [() => `"Who's ${ord(goatRk() - 1)}?"`, { aura: 7, fame: 2, fans: 3 }, `He tells you. He's got it open. You nod like you're writing it down somewhere. You are.`, () => `"Who's ${ord(goatRk() - 1)}?"`],
  ['"My mom\'s had me first since I was four."', { fans: 7, mor: 2 }, `"That's not peer-reviewed," he says. It's the first joke he's ever made. The whole second row turns round to look at him.`],
  ['"Take me off it. Ask me when I\'m thirty-five."', { mgr: 5, team: 4 }, `He says he can't, it's automatic. Everything's automatic, to him.`, '"Ask me when I\'m thirty-five"']
]);
PQ('a7', 'any', 'r_old', () => S.p.pos !== 'GK' && S.sm.length > 6, "Who's the hardest one you've played against?", [
  ['"There was a guy at {crt}. Forty years old. Jeans."', { fans: 7, aura: 4 }, `By the next morning they've found him. He's sixty now. He says he remembers you, and that you never passed.`, 'Forty years old, jeans'],
  ['"Whoever\'s next."', { mgr: 3 }, `"That's what they tell you to say," he says. "It is," you say. You both let it go.`],
  ['"My own left foot."', { fans: 4, team: 3 }, `It's been in the job longer than you have, he says.`]
]);
PQ('a8', 'any', 'tab', () => S.fame > 20, "What's on your phone that you wouldn't want me to see?", [
  ['"Your number."', { aura: 6, fans: 5 }, `It gets the big laugh. She laughs as well. She's writing while she's doing it.`, '"Your number"'],
  ['"Nine hundred photos of the same dog."', { fans: 6 }, `"Whose dog?" she says. That's how good she is. She's still working.`],
  ['Put it face down on the table', { aura: 1, fame: 2 }, `Everybody in the room looks at the back of your phone. It buzzes.`, ['What\'s on the phone?', () => `WHAT'S ${last()} HIDING?`], { h: 1 }]
]);
PQ('a9', 'any', 'r_club', 0, 'Three words for this team!', [
  ['"Loud. Hungry. Late."', { team: 6, fans: 3 }, `It's on the wall of the dressing room by Thursday. Somebody's underlined *late* and put {pal2}'s name next to it.`, 'Loud. Hungry. Late.'],
  ['"Ask me later."', { aura: 3, fans: 3 }, `She counts them on her fingers. She's delighted. That *is* three.`],
  ['"I only know two, and you can\'t say either on here."', { aura: 3, fans: 5, mgr: -2 }, `{offi1} says "Cut" to a live broadcast.`]
]);
PQ('a10', 'any loss draw', 'r_far', () => far(), 'Your old coach says you were never the best one at {crt}. Is that right?', [
  ['"I was the third best. The first one\'s driving a bus."', { fans: 8, aura: 3, mor: -1 }, `She knows him. Of course she does. She writes the number of the bus.`, 'The first one\'s driving a bus'],
  ['"He says that to everybody. It\'s how he does it."', { fans: 4, mor: 3 }, `"He said you'd say that," she says.`],
  ['"He was right. Then I stayed out later."', { aura: 5, mgr: 3 }, `You did. There was one light. It went off at eleven, and you stayed out later than that.`, '"Then I stayed out later"']
]);
PQ('a11', 'any', 'r_riv', () => S.feud && Object.values(S.feud).some(v => v > 25), "There are places you can't get a taxi now. Is it worth it?", [
  ['"I like walking."', { aura: 6, fans: 4 }, `He's got one of those faces that goes red from the bottom up.`, '"I like walking"', { h: 1 }],
  ['"Depends on the taxi."', { fans: 3, aura: 2 }, `You've met one of those drivers. You're not telling him that.`],
  ['"Some days, no."', { fans: 4, mor: 1, mgr: 1 }, `He'd got the next question ready. He doesn't ask it.`, '"Some days, no"']
]);
PQ('a12', 'any', 'r_old', () => S.lv?.kid, 'There\'s a baby in your house now. What\'s it done to your game?', [
  ['"I get to training early. It\'s quieter."', { fans: 7, team: 3 }, `Every man over thirty in the room laughs, and it's a very tired laugh.`, '"It\'s quieter"'],
  ['"I run faster on the way home."', { fans: 6, mor: 3 }, `He takes his glasses off again. It's getting to be a habit.`, '"I run faster on the way home"'],
  ['"Nothing. Football\'s football."', { aura: 1 }, `He's got three of his own. He looks at you for a while, waiting for you to catch up.`]
]);

// ---------- back, up, over ----------
PQ('i1', 'inj', 'r_old', 0, "All those weeks. What does a man do all day?", [
  ['"Jigsaws. Don\'t tell anybody."', { fans: 7, team: 3 }, `Nine hundred and ninety-nine pieces. You tell him about the last one. By Monday you've been sent four hundred last pieces.`, 'Jigsaws'],
  ['"Watched somebody else do my job."', { aura: 2, mor: 2, mgr: 2 }, `He nods. Nobody types for a second.`, '"Somebody else did my job"'],
  ['"Learned every crack in the physio\'s ceiling."', { fans: 4 }, `"How many?" says the laptop. Two hundred and six. You didn't have to think about it.`]
]);
PQ('y1', 'nat', 'r_far', 0, () => `${NAT[S.p.nat].n}. What did your mother say?`, [
  ['"Nothing. She hung up. Then I heard her through the window."', { fans: 9, mor: 5 }, `From the other end of a phone, from the other end of an ocean. She writes it down. She's going to ring her own mother after this, you can tell.`, 'She hung up'],
  ['"She asked if it\'s paid."', { fans: 6, aura: 1 }, `It got her the headline and your mother a week of phone calls.`, '"Is it paid?"'],
  ['"That it was about time."', { aura: 5, mor: 2 }, `That's what she said. You were there. She was already ironing the flag.`, '"About time"']
]);
PQ('y2', 'nat', 'r_old', () => S.p.nat !== 'ESP' && NR(S.p.nat) < 80, () => `Nobody gives ${natThe(S.p.nat)} a chance. Do you?`, [
  ['"Nobody gave me one either."', { aura: 6, fans: 5, mor: 3 }, `Pencil. Underlined. Twice.`, '"Nobody gave me one either"'],
  ['"We\'re coming to eat and to dance. If you want the ball you can ask."', { fans: 7, aura: 4 }, `He's still laughing about it at the coffee machine, all on his own.`, '"You can ask for the ball"'],
  ['"One. That\'s all you need."', { mgr: 2, mor: 3 }, `"One," he says, writing it. He draws a little circle round it.`]
]);
PQ('e1', 'rec', 'r_num', () => S.tot.g > 9, () => `${S.tot.g} career goals. Do you remember all of them?`, [
  ['"All of them. Try me."', { aura: 6, fans: 4 }, `He tries you. Minute, foot, which end. You get every single one, and halfway through, the room stops typing and just watches.`, '"Try me"'],
  ['"I remember the misses."', { mgr: 5, aura: 3 }, `There's no column for that. He makes one.`, '"I remember the misses"'],
  ['"I\'ve got you for that."', { fans: 4, aura: 1 }, `He's so pleased he goes pink.`]
]);
PQ('z1', 'tro', 'r_old', 0, "Right. It's three hours later. What do you feel?", [
  ['"My feet."', { fans: 6, aura: 2 }, `They're in a bucket. There's a bucket under the table. You lift one out to show him.`, '"My feet"'],
  ['"Like ringing people I haven\'t rung for years."', { fans: 7, mor: 4 }, `"Do it," he says. "Don't wait. I'm telling you, don't wait." He's not asking questions any more.`, '"I want to ring people"'],
  ['"Like doing it again."', { aura: 6, mgr: 4 }, `He shuts the notebook. "There it is," he says.`, '"Again"']
]);
PQ('z2', 'tro', 'tab', 0, "Where's the party?", [
  [() => adult() ? '"Follow the noise."' : '"My room. There\'s crisps."', { aura: 4, fans: 4, fame: 2 }, () => adult() ? `She does. She's good at her job. There's a picture of you at six in the morning with a traffic cone, and you look like a king.` : `It's the best party you've ever been to. There were crisps.`, () => adult() ? '"Follow the noise"' : 'There\'s crisps'],
  ['"Wherever the kit man falls asleep."', { team: 6, fans: 4 }, `He fell asleep at nine. In the cup.`, '"Wherever he falls asleep"'],
  ['"I\'m going home. I want to put it on the kitchen table."', { fans: 7, mor: 4 }, `You can't take the real one home. Nobody's told you that yet. You find out in the car park.`]
]);
PQ('m1', 'boss', 'r_old', 0, 'New coach. Everybody starts from nothing. Does that suit you?', [
  ['"Ask me when the first team sheet goes up."', { mgr: 3, aura: 1 }, `"I'll be in the car park," he says. "I can read it through the window."`],
  ['"I\'ve started from nothing before. It\'s got better showers this time."', { aura: 5, fans: 5, mgr: 2 }, `It's a good one. You see him decide to finish the column with it.`, '"Better showers this time"'],
  ['"The last one knew what I could do."', { mgr: -5, fans: 1 }, `You only meant what you said. It doesn't matter what you meant.`, ['"The last one knew"', () => `${last()} ALREADY UNHAPPY`], { h: 1 }]
]);
// The first time ever.
PQ('x1', 'first', 'r_old', 0, "I don't know you. One sentence. Go on.", [
  [() => `"${first()}. ${homeNick().replace(/^the /i, 'The ')}. You'll know me by May."`, { aura: 7, fans: 5, mgr: -1 }, `He writes the date next to it. That's what he does with those. Then he checks, in May, he always checks.`, '"You\'ll know me by May"', { h: 1 }],
  ['"I\'m the one who\'s sweating."', { fans: 7, team: 3 }, `They laugh. It isn't at you. It's a big difference, and you find out what it feels like, up there, for the first time.`, '"The one who\'s sweating"'],
  ['"My mother can do it in one sentence. I need a match."', { fans: 6, mgr: 4 }, `He looks at you for a bit longer than he needs to. "Fair," he says. He's never said that to anybody, somebody tells you later.`, '"I need a match"']
]);
// You rang them.
PQ('ow1', 'own', 'r_old', 0, "Thirty-one years, and nobody's ever called one of these himself. So. What is it?", [
  ['"I\'m not going anywhere. I wanted to say that with my own mouth."', { fans: 9, mgr: 3 }, `He waits for the second half. There isn't one. "That's it?" he says. "You got us out of bed for good news?"`, '"I\'m not going anywhere"'],
  ['"I\'m the best thing in this building, and I\'d like to be paid like it."', { aura: 7, fame: 4, mgr: -5, team: -5, fans: -2 }, `Forty pens. You can hear them. It sounds like rain on a tent.`, ['"The best thing in this building"', () => `PAY ME, SAYS ${last()}`], { h: 3 }],
  ['"Nothing. I like the chairs."', { aura: 4, fans: 3, mgr: -1 }, `He looks at his chair. He's had it for thirty-one years. "They're terrible chairs," he says.`, '"I like the chairs"']
]);
PQ('ow2', 'own', 'tab', 0, "You called us. Nobody calls us. Is somebody ill, is somebody pregnant, or are you leaving?", [
  ['"None of the three. I\'m tired of reading what I think. I thought I\'d tell you."', { aura: 5, fans: 6, mgr: 2 }, `"That's going to put a lot of people out of work," says {tab1}. She's one of them.`, '"I\'m tired of reading what I think"'],
  [() => crewL().length ? `"You wrote that my friends live off me. Say it now. I'm sitting here."` : `"You wrote that I was finished. Say it now. I'm sitting here."`, { aura: 7, fans: 5, team: 3, fame: 2 }, `It goes so quiet that you can hear the lights. She doesn't look away. She does put her pen down, though, and nobody's ever seen her do that.`, ['"Say it now"', () => `${last()} THREATENS REPORTER`], { h: 2 }],
  ['"Pregnant. It\'s the kit man."', { team: 7, fans: 6, mgr: -1 }, `Somewhere below you, through two floors, a man shouts "WHAT?"`, '"It\'s the kit man"']
]);
PQ('ow3', 'own', 'r_num', 0, "The last player who called his own press conference was gone eleven days later. Is that a coincidence?", [
  ['"What\'s the average?"', { aura: 4, fans: 4 }, `He looks. He actually looks. "Eleven," he says. "It only happened once."`, '"What\'s the average?"'],
  ['"I\'ll be here in eleven days. I\'ll bring cake."', { fans: 7, team: 3 }, `He puts it in his calendar. You see him do it. You're going to have to buy a cake.`, '"I\'ll bring cake"'],
  ['"Ask upstairs. I only work here."', { mgr: -4, fame: 3, fans: -5, aura: 2 }, `*Upstairs* gets three phone calls before you've finished the sentence.`, ['"I only work here"', () => `${last()}: ASK UPSTAIRS`], { h: 3, fu: 'fut' }]
]);
const natThe = n => (x => /^(?:Dominican Republic|United |Netherlands|Czech Republic|Ivory Coast|Central African|DR Congo|Gambia|Philippines|USA|Republic )/.test(x) ? 'the ' + x : x)(NAT[n].n), anN = n => `${/^(?:8|11$|18$)/.test(n) ? 'an' : 'a'} ${n}`;
const goatRk = () => { try { return goatMe().a.r || 999; } catch { return 999; } };

// ---------- when an answer opens a door ----------
PQ('fuc', 'fu', 'r_old', 0, 'Does he know you think that?', [
  ['"He does now."', { mgr: -4, aura: 5, fans: 1 }, `Somebody at the back whistles, two notes, going down.`, ['"He does now"', () => `${last()} v THE BOSS`], { h: 1 }],
  ['"I\'m not talking about him. I\'m talking about me."', { mgr: 4 }, `"Then talk about you," he says. It's not a trick. He really wants to know.`],
  ['"His door\'s four metres from mine. I\'ll go and tell him."', { mgr: 3, aura: 2, team: 2 }, `You do, as well. It takes you two days to do four metres.`, '"His door\'s four metres from mine"']
]);
PQ('fub', 'fu', 'tab', 0, "So you're saying he isn't good enough.", [
  ['"I\'m saying I am."', { aura: 5, team: -2, fans: 2 }, `It's exactly the same sentence with the light on the other side. She takes it.`, '"I\'m saying I am"', { h: 1 }],
  ['"No. He\'s very good. That\'s why it\'s annoying."', { team: 7, mgr: 3, fans: 3 }, `It gets round the dressing room before you do. Somebody's moved your towel to the good hook.`, '"He\'s very good. It\'s annoying"'],
  ['"You\'re saying it. I was here. I heard you."', { aura: 4 }, `"I'm only asking," she says. She's never only asked anything in her life.`]
]);
PQ('fuh', 'fu', 'r_riv', 0, "That's a big word. Do you want to swap it for a smaller one?", [
  ['"No. That one fits."', { fans: 6, aura: 3, mgr: -3 }, `He nods, slowly, like a man who's just been told the price.`, ['"That one fits"', 'NO WAY BACK'], { h: 1, fd: 8 }],
  ['"I hate losing to them. You can have that one."', { mgr: 4, fans: 2 }, `He takes it. He doesn't look happy with the change.`, 0, { fd: -8 }],
  ['"Dislike. On Saturdays. Between three and five."', { fans: 5, aura: 3 }, `There's a scarf with that on it by the weekend. It's got the kick-off time wrong.`, '"Between three and five"']
]);
PQ('fut', 'fu', 'tab', 0, "So that's a yes.", [
  ['"It\'s a no with good manners."', { fans: 7, mgr: 3 }, `She looks at her own notes like they've let her down.`, '"A no with good manners"'],
  ['"It\'s a yes to picking up a phone."', { fans: -5, fame: 4, aura: 1 }, `Somewhere a sporting director you've never met puts his sandwich down.`, ['"A yes to the phone"', 'IT\'S A YES'], { h: 1 }],
  ['"Write \'maybe\'. You\'re going to write \'yes\' anyway."', { aura: 5, fans: -2, fame: 2 }, `"I am," says {tab1}. You've got to hand it to her.`, ['"Write maybe"', 'YES'], { h: 1 }]
]);
PQ('fuy', 'fu', 'tab', 0, "And if you don't?", [
  ['"Then you\'ve got Sunday\'s headline as well. You\'re welcome."', { aura: 5, fans: 2 }, `She says thank you. She's got lovely manners. It's the scariest thing about her.`],
  ['"Then I\'ll come back in here, and you can laugh."', { fans: 5, mgr: 2 }, `Forty people make a note of the date.`, '"You can laugh"'],
  ['"I didn\'t say *if*."', { aura: 6, fans: 3, mgr: -1 }, `No. You didn't. It's in the book now, and it's in ink.`, ['"I didn\'t say if"', 'NO IFS'], { h: 1 }]
]);
PQ('fus', 'fu', 'r_club', 0, "We're live, by the way!", [
  ['"Sorry, Mom."', { fans: 9, mor: 1 }, `The switchboard gets two hundred complaints, and one woman who only wants to say that you were brought up properly, and that you eat too fast.`, '"Sorry, Mom"'],
  ['"Good."', { aura: 6, mgr: -4, fans: 3, cash: -5e3 }, `Five thousand euros. That's the going rate for one word. You've had worse deals.`, ['"Good"', 'FOUL-MOUTHED AND PROUD'], { h: 2 }],
  ['"Then bleep it. That\'s what the button\'s for."', { aura: 3, fans: 4 }, `The man with the button's on his break. You find that out later. So does he.`]
]);
// What you said last time does not go away.
PQ('mm', 'mem', 'r_old', () => prOldQ(), () => { const z = prOldQ(); return `In ${z.w} you sat there and told me: “${z.t}”. I looked it up. Do you still think that?`; }, [
  ['"Every word."', { aura: 5, fans: 3, mgr: 1 }, `He ticks it. There's a box. All these years there's been a box, and you didn't know.`, () => `Still: “${S.prx?.mt || ''}”`, { do: () => prOldUse() }],
  ['"Who said that? What an idiot."', { fans: 7, mor: 2 }, `The old man laughs. He really does. The second row turns round to see where the noise is coming from.`, '"What an idiot"', { do: () => prOldUse() }],
  ['"I was tired. I\'m less tired now."', { mgr: 4, team: 2 }, `"It gets worse," he says, "and then it gets better." You don't know if he means the tiredness.`, 0, { do: () => prOldUse() }]
]);
PQ('vy', 'vyes', 'tab', () => S.vwd?.ok, () => `You said “${S.vwd.t}”. And then you went and did it. What do you want me to write?`, [
  ['"The same as last time. Bigger."', { aura: 7, fans: 4 }, `She does. It takes up the whole page. There's hardly any room for the price.`, ['"Bigger"', 'TOLD YOU'], { do: () => { delete S.vwd; } }],
  ['"That I was scared to death."', { fans: 8, mor: 3 }, `"Were you?" says {tab1}. For once there's nothing behind it.`, '"I was scared to death"', { do: () => { delete S.vwd; } }],
  ['"That I got lucky. Then I\'ll say it again next week."', { fans: 5, mgr: 3, aura: 2 }, `Big laugh. {Offi1} laughs too, and then hears it properly, and stops.`, 0, { do: () => { delete S.vwd; } }]
]);
PQ('vn', 'vno', 'tab', () => S.vwd && !S.vwd.ok, () => `“${S.vwd.t}”. Those were your words. Shall I read them again?`, [
  ['"Read them again. Slowly."', { fans: 6, aura: 3, mgr: 1 }, `She reads them again. She does it slowly. You look straight at her the whole way through, and by the end it's her who looks away.`, '"Read them again"', { do: () => { delete S.vwd; } }],
  ['"I was wrong. Next Saturday I\'ll try to be less wrong."', { mgr: 5, fans: 4 }, `Row one nods. It's a very small nod. It could be a crick in the neck.`, '"I was wrong"', { do: () => { delete S.vwd; } }],
  ['"Does it make you happy, this?"', { aura: 2, fans: 2, team: 2 }, `She thinks about it. "It pays the rent," says {tab1}.`, ['"Does it make you happy?"', 'TOUCHY'], { h: 1, do: () => { delete S.vwd; } }]
]);

// ---------- where it happens ----------
const PRROOM = [`Forty chairs, and every one of them's got somebody in it. The little red light's on.`, `It's hot in there. Somebody's eaten something with garlic. The man at the back puts his hand up before you've sat down.`, `Somebody's put a bottle of water in front of you with the label facing the cameras. You turn it round. A hand comes in from the side and turns it back.`, `{Offi1} stops you at the door. "Short answers," she says. "No jokes about money. And I'm begging you, not the referee."`, `You can hear them from the corridor. Then the door opens, and it's like somebody's pulled the plug out.`, `The table's got a cloth on it that goes down to the floor. It's so nobody can see your knee going.`];
const PRMIX = [`Mixed zone. It's a metre of carpet and a rope, and there's eleven phones under your chin.`, `You've got one shoe on. They don't care, they're on air in nine seconds.`, `A cameraman's walking backwards in front of you all the way to the bus. You could tell him about the step.`, `Your hair's still wet. The bus has its engine running. Between you and the bus there's a wall of microphones.`, `You keep your hood up. It doesn't work. It's never worked. It's got your number on it.`];
const PRTOP = {
  own: [`"You want to *what*?" says {offi1}, on the phone. It takes her fifty minutes to fill the room. Half of them have come in slippers. {Dir} is standing at the back with both arms folded, and nobody's ever seen {dir} at one of these.`, `You ring round yourself. You've got four numbers. The first one hangs up, because it can't be you. An hour later there's a queue outside, and {offi1} comes down the corridor at a run, with one earring in.`],
  first: [`{Offi1} meets you outside the door. "First time?" she says. She does up your top button, looks at it, and undoes it again. "They can smell it. Don't drink the water too fast."

Then there's a chair, and a table, and a lot of light, and behind the light there's people.`],
  bench: [`They don't normally ask for the ones who didn't play. {Offi1}'s got on the face she wears for bad news. "They want you," she says. "I told them there's nothing to say. They said that's what they want."`, `You've had a shower and you didn't need one. That's the first thing they'll notice.`],
  final: [`There's people in here from countries you couldn't find on a map. They've had to bring chairs in from the canteen, and there's a man sitting on a crate of oranges.`],
  bait: [`It's so full they're sitting on the floor. At the side they've put a television with you on it, frozen, right in the middle of it. Somebody's having a lot of fun with the pause button.`],
  red: [`Nobody says anything when you come in. One of them holds the door for you. They're being nice, and that's worse.`],
  spot: [`You can tell what it's about before you've sat down. They've got both your names written on the same page, with a line in the middle.`],
  comp: [`There's a new face on the wall outside, next to yours, still wet at the corners. Now you know what the first question is.`],
  left: [`Somebody's already taken a photo down in the corridor. There's a clean square on the wall where it was. They all walked past it on the way in.`],
  new: [`They've still got the flowers on the table from yesterday, when they sat somebody else behind it. There's a card in them. It isn't for you.`],
  rum: [`{Offi1} says, "They're going to ask you about it." "About what?" you say. She just looks at you.`],
  pap: [`Nobody looks you in the eye. They all look at the same phone, and then they put it away, and then they look at you.`],
  inj: [`You walk in, and that's the first news of the day. Two of them look at your legs. One of them looks at your legs and writes.`],
  nat: [`It's the same room with a different flag in it. Somebody's ironed it. You can see the creases.`],
  tro: [`Somebody's put you on a chair. You smell of beer and grass. Your socks have gone. You've no idea who's got your socks.`],
  boss: [`They've changed the name on the door overnight. You can still see the glue from the old one.`],
  vyes: [`They're smiling. All of them. It's unsettling. It's like walking into a room full of dentists.`],
  vno: [`She's in the front row today. She never sits in the front row.`]
};
const PRTI = { own: 'You called them', first: 'First press conference', bench: 'They want to know why', final: 'The day before', riv: 'The day before', bait: 'They want to talk about it', red: 'After the red card', spot: 'Two names on one page', comp: 'The new man', left: 'An empty square', new: 'New faces', rum: 'Yes or no', con: 'The pen', pap: 'There\'s a photograph', inj: 'Back', nat: 'Another flag', tro: 'Three hours later', boss: 'A new name on the door', vyes: 'You said so', vno: 'You said so' };
const PRQN = { own: 3, first: 3, win: 3, loss: 3, draw: 2, hat: 3, bench: 3, final: 4, riv: 3, bait: 4, red: 2, spot: 3, comp: 3, left: 3, new: 3, rum: 3, con: 3, pap: 3, st: 3, fm: 2, inj: 2, nat: 3, rec: 2, tro: 2, boss: 2, any: 3, vyes: 2, vno: 2 }, PREVE = /^(final|riv|bench|spot|comp|left|new|rum|con|boss|any|nat|nt|inj|pap|first|own|st)$/;
const prNow = () => S.y * 90 + S.s, prs0 = () => { const p = S.prs = S.prs || {}; p.ask = p.ask || {}; p.said = p.said || []; return p; };
// A quote from at least two months ago, one that was worth writing down.
const prOldQ = () => (S.prs?.said || []).find(z => prNow() - z.at > 11 && !z.used && z.t.length < 90), prOldUse = () => { const z = prOldQ(); if (z) z.used = 1; };
const pressOk = (k, gap) => { const n = prNow(), p = S.prs || {}; return n - (p.at ?? -99) >= 3 && n - (p[k] ?? -99) >= gap; };
const prFit = (id, p, gap = 60) => { const q = PQS.get(id), a = S.prs.ask[id]; if (a !== undefined && prNow() - a < gap) return 0; try { return !q.c || !!q.c(p); } catch { return 0; } };
// What else is going on around you at the moment. It comes up whether you like it or not.
function prAlso(p) {
  const n = prNow(), o = []; if (S.nt?.hot && n - S.nt.hot.at < 14) o.push('nt'); if (stoN(16)) o.push('st'); if (S.vwd) o.push(S.vwd.ok ? 'vyes' : 'vno'); if (S.spot && n - S.spot.at < 8) o.push('spot'); if (S.comp && n - S.comp.at < 8) o.push('comp'); if (S.pap0 && n - S.pap0 < 5) o.push('pap'); if (S.off.some(x => x.t === 'buy')) o.push('rum'); if (S.wnd && n - S.wnd < 6) { if (wmv(-1)) o.push('left'); if (wmv(1)) o.push('new'); } if (S.con.to - S.y <= 1 && !S.loan) o.push('con'); if (prOldQ()) o.push('mem'); return o;
}
function prList(k, n, p) {
  const P1 = k => shuffle([...PQS.values()].filter(q => q.k.includes(k) && prFit(q.id, p)).map(q => q.id)), l = [], add = (z, m) => { for (const id of z) if (l.length < n && m-- > 0 && !l.includes(id)) l.push(id); };
  if (k === 'first') { add(['x1'], 1); add(P1(p.d > 0 ? 'win' : p.d < 0 ? 'loss' : 'draw').filter(id => PQS.get(id).by !== 'tab'), 1); add(P1('any').filter(id => PQS.get(id).by === 'tab' || id === 'a4'), 1); } else { const m1 = P1(k); add(m1.length || k === 'any' ? m1 : shuffle([...PQS.values()].filter(q => q.k.includes(k) && prFit(q.id, p, 7)).map(q => q.id)), n > 3 ? 3 : n > 2 ? 2 : 1); for (const x of prAlso(p)) if (x !== k) add(P1(x), 1); add(P1('any'), 1); add(P1(k), n); add(P1('any'), n); }
  const t = l.filter(id => PQS.get(id).by === 'tab' && id !== l[0]), o = l.filter(id => !t.includes(id)); if (k === 'first' && o.includes('x1')) { o.splice(o.indexOf('x1'), 1); o.unshift('x1'); } return o.concat(t);
}

// ---------- sitting down ----------
function press(k, o = {}) {
  // What isn't about tonight waits for the noon before the next match.
  if (dOn() && S.dt && PREVE.test(k) && !o.fl && !o.now && dkind() === 'after') { const N = nxF1(), P = prs0(), d = N ? Math.max(dnow() + 1, dnum(N.d) - 1) : dnow() + 2; (S.dq = S.dq || []).push({ d, k: 'q', q: { t: 'press', k } }); P.at = P[k] = prNow(); return 1; }
  const P = prs0(), p = pcx(), l = prList(k, o.n || PRQN[k] || 3, p); if (!l.length) return 0; P.at = P[k] = prNow(); P.n = (P.n || 0) + 1; delete P.q;
  const eve = PREVE.test(k), sit = eve || /^(hat|bait|red|tro|vyes|vno)$/.test(k) || chance(.35), w = o.fl ? 'By the pitch, two minutes after the whistle' : k === 'tro' ? 'Later that night' : k === 'final' || k === 'riv' ? `The press room, ${nxDay() === 'Monday' ? 'Sunday' : 'the day before'}` : eve ? `The press room, ${dOn() && S.dt ? dyName(dnow()) : 'Friday'}, noon` : sit ? 'The press room, after the match' : 'The way to the bus, after the match';
  S.prx = { n: P.n, k, l, i: 0, m: l.length, w, h: 0, s: [], fx: {}, sit: sit && !o.fl ? 1 : 0, ...(o.fl ? { fl: 1 } : {}) }; const T = PRTOP[k], T0 = tf(o.fl ? fresh1('ptfl', PRFLASH) : T ? fresh1('pt' + k, T) : fresh1(sit ? 'prr' : 'prm', sit ? PRROOM : PRMIX)); prAsk(l.shift(), T0, [], 1); return 1;
}
const PRUP = ["That's enough. Get up.", 'Stand up. The microphone comes with you.', 'Look at {offi1} until she ends it'], PRNO = ['Keep walking', 'Point at the bus and keep walking', 'Put your headphones on'];
function prAsk(id, lead, out, one) {
  const X = S.prx, q = PQS.get(id), p = pcx(); S.prs.ask[id] = prNow(); X.i++; if (id === 'mm') X.mt = prOldQ()?.t; const o = q.a.map(a => tf(val(a[0], p))); if (X.i > 1) o.push(tf(PRUP[(X.n + X.i) % 3])); else if (!X.sit) o.push(PRNO[X.n % 3]);
  tell(`${lead}\n${repSay(q.by)}\n[${repN(q.by)}] "${tf(val(q.q, p))}"`, X.w, null, { bg: 'press', shot: X.i === 1 ? 'press' : undefined, pr: X.k, pq: id, pn: X.n, o, fx: out, ti: one ? [X.fl ? 'Flash interview' : X.sit ? 'Press conference' : 'Mixed zone', PRTI[X.k] || (X.k === 'win' || X.k === 'hat' ? 'After a win' : X.k === 'loss' ? 'After a defeat' : X.k === 'draw' ? 'After a draw' : 'Ask me anything')] : undefined });
}
const prQ1 = t => { const m = /["“]([^"”]{2,})["”]/.exec(t); return m ? m[1].trim().replace(/[.,]$/, '') : ''; };
// One answer goes into the notebook: what you said, how they will print it, and what it does to the room.
function prTake(X, t, hd, x, by) {
  const q = prQ1(t) || (x.typed ? t : ''), p = pcx(), h = val(hd, p), z = { t: stars(q).slice(0, 140), h: stars(Array.isArray(h) ? val(h[0], p) : h || ''), b: stars(Array.isArray(h) ? val(h[1], p) : '').toUpperCase(), n: (x.h || 0) + (x.typed ? .4 : 0), k: x.tone, by }; X.h += x.h || 0; X.s.push(z); if (x.fd) { X.fd = (X.fd || 0) + x.fd; feudUp(x.fc || (/^(k\d|w7)$/.test(x.id) ? cb0().c : /^o2$/.test(x.id) ? rivalOf(S.club) : p.nf ? (p.nf.h === (p.nf.nat ? S.p.nat : S.club) ? p.nf.a : p.nf.h) : ''), x.fd); }
  if (x.vow && !S.vw && p.nf && !p.nf.nat) { S.vw = { k: x.vow, t: z.t || z.h.replace(/^["“]|["”]$/g, ''), y: S.y, s: S.s }; X.vow = 1; } if (z.t && (z.h || x.h || x.vow)) { const L = S.prs.said; if (!L.some(o => o.t === z.t)) L.unshift({ t: z.t, at: prNow(), w: today().toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' }) }); if (L.length > 14) L.length = 14; }
}
function choosePress(c, i) {
  const X = S.prx, q = c.pq && PQS.get(c.pq), a = q?.a[i], p = pcx(); c.ch = c.o[i]; delete c.o; if (!X || X.n !== c.pn || !q) { tell(`{Offi1} says that's all, thank you, and it is.`.replace('{Offi1}', cap1(TK.offi1())), c.w, null, { bg: 'press' }); return {}; }
  if (!a) return prEnd(X.i === 1 ? 'past' : 'walk'); const x = { ...(a[4] || {}), id: c.pq }, f = val(a[1], p), out = fx(f); prSum(X, f); const lead = tf(val(a[2], p)); prTake(X, c.ch, a[3], x, q.by); x.do?.(); return prNext(lead, out, x.fu || PRFU[c.pq + i]);
}
const PRFU = { l71: 'fuc', b12: 'fuc', b22: 'fub', b31: 'fuc', q22: 'fuh', q11: 'fuh', o12: 'fut', g21: 'fut', f30: 'fuy', w61: 'fuy' }, prSum = (X, f) => { for (const k in f || {}) X.fx[k] = (X.fx[k] || 0) + (+f[k] || 0); };
const PRHOT = [[6, `{Offi1}'s standing up now. She's still smiling. It's only holding on at one side.`], [4, `Under the table, {offi1}'s foot finds yours.`], [2, `They've stopped looking at their phones.`]];
function prNext(lead, out, fu) {
  const X = S.prx; if (fu && !X.fu && prFit(fu, pcx())) { X.fu = 1; prAsk(fu, lead, out); return {}; } const hot = PRHOT.find(z => X.h >= z[0] && (X.hs || 0) < z[0]); if (hot) { X.hs = hot[0]; lead += '\n' + tf(hot[1]); } if (X.h > 6 && X.i > 2) return prEnd('cut', lead, out); while (X.l.length && !prFit(X.l[0], pcx())) X.l.shift(); if (!X.l.length) return prEnd('', lead, out); prAsk(X.l.shift(), lead, out); return {};
}

// ---------- getting out of there ----------
const PROUT = {
  '': [`"Last one, thank you," says {offi1}. Chairs. Somebody's already reading your sentence into a phone, and it's not quite your sentence any more.`, `{Offi1} gets up, so you get up. The little red light goes off. It's surprising how fast a room can stop being interested in you.`, `And that's it. In the corridor {offi1} gives you one thumb, sideways.`, `You get up. The one with the laptop's still typing. You'd give a lot of money to see what.`],
  cut: [`"That's enough. Thank you, everybody," says {offi1}, and she puts her hand over the microphone like it's a dog that bites.

You can hear your own shoes all the way down the corridor. "Well," says {offi1}, at the end of it. And then, after a while: "Well."`, `The lights go out. It's not a power cut. It's {offi1}, by the door, with her hand on the switch, smiling at forty people in the dark.`],
  walk: [`You get up. The microphone's still clipped to your shirt. It comes with you, and then it doesn't, and there's a noise like a gunshot in forty pairs of headphones.

Nobody follows you. That's how you know it was good for them.`, `You push the chair in. You've been brought up properly. Then you walk out, past the coats, through the wrong door, and you stand for a minute and a half in a cupboard full of flags.`, `You take the bottle of water with you. You don't know why. It's in every picture: you, the door, and the bottle.`],
  past: [`You keep your eyes on the bus. They call your first name, and then your last name, and then a word you'll pretend you didn't hear.

The driver shuts the door behind you. "Quick," he says. "I've seen quicker."`, `Eleven phones follow you for nine metres. You've got nothing for them. You've never noticed how loud nine metres can be.`]
};
// The front page: { o who prints it, y how it looks, h headline, b text, p picture }.
const PRB = {
  r_old: [() => `Thirty-one years in this chair, and I've heard most things. I hadn't heard that one.`, z => `${last()} drank half a glass of water, and said it as if somebody had asked for the time.`, z => `There was a pause after it. I've been to weddings with shorter ones.`, z => `I wrote it down, and then I looked at it for a while. It's a better sentence than any of mine.`, z => `That's how you answer when nobody's told you yet that it costs money.`, z => `You could hear the air conditioning. We'd all forgotten there was any.`, () => `I've sat across from people twice that age who couldn't find a sentence in an hour. This one took a second and a half.`],
  tab: [z => `Those were the words. We've got them on tape. At ${S.club} nobody picked up the phone last night, and it rang eleven times.`, z => `"It wasn't what was said, it was the *face*," says somebody who was sitting quite far away.`, z => `A friend says it was a joke. We asked the friend to repeat it without laughing.`, z => `${last()} tried to explain it afterwards. You'll find that on page 31, under the tide tables.`, z => `The dressing room is split, according to one source. A second source says there's just a door in the way.`, z => `The club asked us not to print this. We thought about it in the lift.`, z => `Body language expert: "That's the face of somebody with nothing in the fridge."`],
  r_num: [z => `The answer lasted 1.4 seconds. The season average is nine.`, z => `Six minutes and eleven seconds at the microphone. "Football" twice, "mother" three times.`, z => `Heart rate can't be measured from the second row. We tried.`],
  r_club: [z => `WATCH: ${first()} has a chat with us about feeling good!`, z => `Nine things we learned from ${first()} today. Number six will make you smile.`],
  r_far: [z => `They turned the sound up in the barber's. Nobody in there got a straight line for an hour.`, z => `That's how we say it here. They'll have to get used to it.`, z => `The player's mother told this paper she'd rather not say anything. She then said quite a lot.`],
  r_riv: [z => `We've printed it in full. Cut it out. Bring it with you.`, z => `Remember the name. Remember the seat number. Be polite to the children.`, z => `We'd have printed the photo the right way up, but look at it.`],
  walk: [z => `The microphone lasted longer than the interview. The club say there was a bus. Our photographer has a picture of the bus. It's got its engine off.`, z => `The chair was pushed in, very neatly. In thirty-one years I've never seen that. The rest I've seen.`]
};
// The tabloid's own idea of what you meant, by the kind of thing you typed.
const PRBT = {
  sw: [() => `Children were watching. One of them is four, and can now say it.`, () => `We counted. We ran out of little stars and had to borrow some from the horoscopes.`],
  ref: [() => `The referee was at a wedding last night and couldn't be reached for comment. He danced.`, () => `An optician in ${CT()} has offered a free test. He won't say who for.`],
  out: [() => `There's a suitcase in the hall. We haven't seen it. But everybody's got a hall.`, () => `A removal firm in ${CT()} refused to confirm that it owns a van.`],
  stay: [() => `A friend of a friend has seen a suitcase.`, () => `That's what they all say. We've got a drawer full of what they all say.`],
  coa: [() => `One office. One chair. According to our man by the coffee machine, one of them is getting uncomfortable.`, () => `They passed each other in the corridor at ten past nine. Nobody said good morning. It was ten past nine at night.`],
  coa2: [() => `"Carries the cones without being asked," says a source who used to carry the cones.`],
  goal: [() => `A bakery round the corner's taking bets in croissants.`, () => `We've kept the space on Monday's front page free. It can say one of two things.`],
  win: [() => `The bus for the parade hasn't been booked yet. We rang and asked. They sounded worried.`, () => `The other lot have it on the wall already. In colour.`],
  riv: [() => `Up the road they're not laughing. Up the road they've bought paint.`, () => `"We'll be there," said a man on the phone, and then he breathed for a bit.`],
  goat: [() => `The mirror at the training ground could not be reached for comment.`, () => `We asked eleven people in the street. Nine agreed. Two were in a hurry.`],
  sorry: [() => `It looked real. Our expert looked at it four times.`, () => `A single tear? Or the air conditioning? Page 4.`],
  fam: [() => `Is somebody missing somebody? A taxi driver says ${last()} asked how far the airport is. Everybody asks that.`],
  team: [() => `So they needed a truce. Nobody had told us there was a war.`],
  no: [() => `Two words. We've had a lip-reader on it since midnight. She says it's two words.`, () => `Silence is an answer. We've turned it up as loud as it goes.`],
  q: [() => `Who's asking the questions round here? Not us, for once.`],
  long: [() => `It went on so long that our reporter needed a second pen. We've printed the good bit.`]
};
const fpMk = (k, h, b) => ({ o: outOf(k), y: k === 'tab' ? 't' : k === 'r_riv' ? 'r' : k === 'r_club' ? 'c' : 'o', h, b }), fpB = k => { const l = PRB[k] || PRB.r_old; return fresh1('pb' + k, l)(); }, qq = t => `“${t}”`;
function prPages(X, how) {
  const L = X.s.filter(z => z.h).sort((a, b) => b.n - a.n), o = []; if (how === 'walk') { o.push(fpMk('tab', `${last()} STORMS OUT`, PRB.walk[0]())); if (!L.length) o.push(fpMk('r_old', 'The chair was pushed in', PRB.walk[1]())); }
  const t = L.find(z => z.b), s1 = L.find(z => z !== t) || t; if (t && o.length < 2 && (how !== 'walk' || t.n > 1)) o.push(fpMk('tab', t.b, PRBT[t.k] ? fresh1('pbt' + t.k, PRBT[t.k])() : fpB('tab'))); if (s1) { const k = s1.by === 'tab' || s1.by === 'kid' ? 'r_old' : s1.by === 'r_riv' && !((X.fd || 0) > 6) ? 'r_old' : s1.by; o.unshift(fpMk(k, s1.h.replace(/^"([\s\S]*)"$/, '“$1”'), fpB(k))); } if ((X.fd || 0) > 10 && o.length < 3 && !o.some(z => z.y === 'r')) o.push(fpMk('r_riv', L[0] && L[0].t ? qq(L[0].t) : 'Noted.', fpB('r_riv')));
  return o.slice(0, 3);
}
const PRMORN = [`Ten to seven. Your phone's already warm.`, `There's a kiosk on the corner. This morning you're in the window of it.`, `{Kit}'s put the papers on your chair, folded so your face is on top. He does that for two kinds of day.`, `You read them standing up in the kitchen, with the fridge open.`, `{F1} sends you a photo of a photo of you. {F1s}'s drawn a hat on it.`, `The man in front of you in the queue for coffee's reading about you. He turns the page. He turns it back.`];
const PRQUIET = [`Page nineteen, eleven lines, and your name spelt wrong. That's what a good interview looks like.`, `Nothing in the papers. {Offi1} sends you a thumb. You've never had a thumb from her before.`, `They used your picture for the weather. That's it. That's all of it.`, `You look for yourself in the paper and find a lawnmower. {Offi1}'s delighted.`];
const PRAFT = [
  [X => (X.fx.mgr || 0) <= -7, `{coach}'s got the page folded in four in his back pocket when you come in. You can see the top half of your own head. He doesn't bring it up. He puts you with the under-nineteens for the warm-up.`, `The first thing {coach} does at training is read out the date. Then he looks at you. "Good," he says. "We're in the present." That's all. It's enough.`],
  [X => (X.fx.mgr || 0) >= 7, `{coach} taps the page as he walks past your chair. Twice, with one finger. From him that's a speech.`],
  [X => (X.fx.team || 0) <= -7, `It goes quiet when you come into the dressing room. Then it goes normal, a bit too quickly. Somebody's stuck it on the fridge.`],
  [X => (X.fx.team || 0) >= 8, `Somebody's stuck it on your locker. Somebody else has drawn a halo on it. You leave it up.`],
  [X => (X.fx.fans || 0) <= -8, `At the lights a man winds his window down, looks at you, and winds it up again. That's three hundred thousand people, that man.`],
  [X => (X.fx.fans || 0) >= 12, `The baker won't take your money. "Not today," he says. He's got it taped to the till.`],
  [X => X.vow, () => `They've put a clock on a website. It counts down to ${nxDay()}, twenty to nine. There's nothing else on the page.`, `You said it. It's got a full stop after it now. Everybody you meet today says it to you, in your own voice, with their eyebrows up.`],
  [X => (X.fd || 0) > 10, `By noon somebody's put your house number on a forum. By one it's been taken down. By two there's a man outside your gate in the wrong colours, eating a sandwich.`],
  [X => X.h > 3, `By noon it's on the radio. By one it's a phone-in. By two there's a man in a van next to you at the lights, shouting your own sentence at you.`, `There's a woman on breakfast television explaining what you meant. She's very good. You nearly believe her.`],
  [() => 1, () => `Nobody'll remember it by ${nxDay()}. That's the whole idea.`, `You read it twice. The second time it's about somebody else.`, `You cut one of them out. You've got a shoebox. You'd never tell anybody about the shoebox.`]
];
const PRGRP = ["“{q}” is going on the wall", "who wrote that for you", "“{q}”. ok mr president", "I saw it. the whole physio room saw it", "he practises in the mirror, I have seen it", "it was on in the taxi. the driver turned it UP", "“{q}” 😭😭", "next time let me sit next to you"], PRCRW = ["“{q}” 💀💀💀", "you said that with your whole mouth??", "bro they put you next to the horoscopes", "my uncle's got it as his ringtone", "nah who dressed you", "“{q}”. on the wall. framed", "the whole block's saying it. my grandma's saying it", "you sweat a lot on tv ngl"];
function prEnd(how, lead = '', out = []) {
  const X = S.prx; delete S.prx; if (typeof stPress === 'function') stPress(X, how); if (how === 'walk') { out = fx({ aura: 4, fame: 3, mgr: -4, fans: X.h > 2 ? 2 : -1 }); X.h += 2; prSum(X, { mgr: -4 }); } else if (how === 'past') out = fx({ fans: -2, mor: 2, fame: -1 });
  const bye = tf(fresh1(X.fl && !how ? 'pofl' : 'po' + how, X.fl && !how ? PRFEND : PROUT[how])); tell(lead ? `${lead}\n${bye}` : bye, X.w, null, { bg: 'press', fx: out, pn: X.n }); if (how === 'past' || X.fl && X.h < 2) return {};
  const F = prPages(X, how), fine = X.h > 6 ? Math.max(2e3, Math.round(S.con.w * 250 / 500) * 500) : 0, aft = PRAFT.filter(z => z[0](X)).slice(0, X.h > 3 ? 2 : 1).map(z => { const l = z.slice(1); return tf(l.length > 1 ? fresh1('pf' + String(l[0]).slice(0, 12), l) : l[0]); }); if (fine) aft.push(tf(`{dir} rings at nine and reads it to you, slowly, like a doctor. "That's ${money(fine)}," he says. "I counted the words. Per word it's a bargain."`));
  const q = X.s.filter(z => z.t && z.h).sort((a, b) => b.n - a.n)[0]?.t || ''; const b0 = BUF.off; BUF.off = 1; F.forEach(z => paper(z.h, z.b, z)); BUF.off = b0; tell(F.length ? tf(fresh1('pm', PRMORN)) : tf(fresh1('pq', PRQUIET)), 'The next morning', null, { bg: F.length ? 'papers' : 'kitchen', shot: F.length ? 'papers' : 'kitchen', pn: X.n, fp: F.length ? F : undefined, t2: F.length ? aft.join('\n') : undefined, fx: fine ? fx({ cash: -Math.min(S.cash, fine) }) : [] });
  if (F.length) { const sh = q && words(q) < 9 ? q : ''; const pk = (k, l) => fresh1(k, l.filter(t => sh || !t.includes('{q}'))).replace('{q}', sh); if (chance(.75)) gsay(S.pals[chance(.5) ? 0 : 1], pk('pg', PRGRP)); if (crewN() && chance(.8)) csay(cr1(X.n % Math.min(3, crewN())), pk('pc', PRCRW)); if (sh && X.h > 1) chirp('Mixed Zone', 'mixedzone', `${last()}: “${sh}”`); }
  return {};
}
// Skipping a press conference: somebody else says something about one match at a time.
function prSkip(c) { const X = S.prx; if (c?.o) { c.ch = 'Let {offi1} do the talking'.replace('{offi1}', TK.offi1()); delete c.o; } delete S.prx; tell(tf(`{Offi1} says you've got a bus to catch. You haven't. It's the nicest thing anybody's done for you all week.`), c?.w || X?.w || when(), null, { bg: 'press' }); return {}; }

// ---------- your own words ----------
// What a typed answer sounds like to a room full of reporters. First match wins; f effects, r what happens, b the tabloid's version, h heat.
const PRNEG = /\b(?:not|never|no|don'?t|doesn'?t|won'?t|can'?t|why|wrong|bench\w*|disrespect\w*|explain|blame|fault|hate|trash|clown|lie[sd]?|lying|respect me|play me|ask him)\b/i;
const PRTONE = [
  ['sw', t => /\b(?:fuck\w*|motherf\w*|shit\w*|bitch\w*|asshole\w*|bullshit|put[ao]s?|puta madre|mierda|coño|joder|cabr[oó]n\w*|carajo|cunt|bastards?)\b/i.test(t), { fans: 5, aura: 4, mgr: -3, fame: 2 }, [`It goes out live. You see it arrive on {offi1}'s face about half a second after it's left your mouth.`, `Somewhere there's a man in headphones who's just thrown them across a van.`, `Row one writes it down with the little stars already in it. He's been doing this a long time.`, `There's a silence, and then somebody at the back claps. Once. He regrets it straight away.`], () => `${last()} LOSES IT LIVE ON AIR`, 2, 'fus'],
  ['ref', t => /\b(?:refs?|referees?|linesm[ae]n|var|blind|robbed|robbery|rigged|whistle)\b/i.test(t), { fans: 5, aura: 3, mgr: -2, cash: -5e3 }, [`You can hear the fine being typed. It's five thousand euros, and it's in your inbox before you're in the car.`, `Three of them nod. One of them's not supposed to.`, `{Offi1} puts a cross on her list. It's a list of things she asked you not to say. It's a short list.`], () => `${last()} SLAMS REF`, 1],
  ['out', t => /\b(?:i (?:want|need|have) to (?:leave|go)|want out|leav(?:e|ing) (?:here|this|the club|in|soon)|i'?m (?:leaving|gone|out)|transfer|another club|sell me|time to move|new challenge)\b/i.test(t) && !/\bnot (?:leaving|going)\b|\bnever leav/i.test(t), { fans: -9, fame: 5, mgr: -5, aura: 2 }, [`You can feel forty people stop breathing so they don't miss the next word.`, `Nobody types. For one second nobody types. Then it's like rain on a tin roof.`], () => `GET ME OUT`, 3, 'fut'],
  ['stay', t => /\b(?:i'?m stay\w*|stay(?:ing)? (?:here|forever|for life)|not (?:going|leaving)|never leav\w*|love this (?:club|city|place|badge)|this is home|my home|retire here)\b/i.test(t), { fans: 9, mgr: 3, aura: 2 }, [`It isn't what she wanted. She'll have to print it anyway.`, `Row one looks at you over his glasses, and puts a date next to it. He's got a drawer full of those.`], () => `STAYING. FOR NOW`, 0],
  ['coa', t => (/\b(?:coach|manager|gaffer|mister|boss)\b/i.test(t) || nzz(t).includes(nzz(TK.coach()))) && PRNEG.test(t), { mgr: -8, aura: 4, fame: 3, fans: 2 }, [`Everybody in the room looks at the door, as if he might be behind it.`, `It's so quiet you can hear a pen being put down.`], () => `${last()} v THE BOSS`, 2, 'fuc'],
  ['coa2', t => /\b(?:coach|manager|gaffer|mister|boss)\b/i.test(t) || nzz(t).includes(nzz(TK.coach())), { mgr: 7, team: 2 }, [`{Offi1} nods along like it's a song she knows.`, `He'll have heard that by the time you've got your coat on. He'll act like he hasn't.`], () => `TEACHER'S PET`, 0],
  ['goal', t => /\b(?:i(?:'m| am|'ll| will)?|ima|gonna|going to)\b.{0,16}\b(?:scor\w+|bag|hat[- ]?trick|two goals|three goals)\b/i.test(t) && !/\b(?:scored|last|yesterday|tonight was)\b/i.test(t), { aura: 6, fans: 4, fame: 3 }, [`You've done it now. There's a man in the second row drawing it already.`, `Forty people write the same sentence at the same time. It sounds like somebody frying something.`], () => `"I WILL SCORE"`, 1, 'fuy', 'goal'],
  ['win', t => /\b(?:we(?:'re| are|'ll| will)?|gonna|going to)\b.{0,14}\b(?:win|beat|smoke|destroy|cook|finish|kill|bury|batter|champions?)\b/i.test(t), { aura: 5, fans: 5, team: 2 }, [`*Going to.* You can see two of them put a circle round it.`, `{Offi1} looks at the ceiling. There's nothing on the ceiling.`], () => `IN THE BAG`, 1, 'fuy', 'win'],
  ['riv', t => /\b(?:trash|garbage|small club|tiny|scared of (?:me|us)|cry(?:ing)?|hate (?:them|those|that)|clowns?|bums?|overrated|mid|washed|farmers?|joke of a|easy)\b/i.test(t), { fans: 7, aura: 5, mgr: -3, fame: 3 }, [`You can hear a whole city putting its fork down.`, `The one from the other side writes it in capitals. You can see it from here.`], p => p.nx ? `${last()} LAUGHS AT ${p.nx.toUpperCase()}` : `NO RESPECT`, 2, 'fuh', 0, 10],
  ['goat', t => /\b(?:goat|greatest|best (?:in|on|there|ever|player)|better than|nobody can|no one can|unstoppable|the king|i'?m him|special one|generational)\b/i.test(t), { aura: 7, fame: 4, team: -4, fans: 2 }, [`Nobody laughs. That's the strange part. You look round for somebody laughing.`, `The laptop types it in. It gives an answer. He doesn't tell you what.`, `"Can I use that?" says somebody. "It's yours," you say. It'll never be theirs, though, that one. It'll be yours till you die.`], () => `"I'M THE BEST"`, 1],
  ['sorry', t => /\b(?:sorry|apolog\w+|my fault|my bad|on me|i was wrong|i messed up|i fucked up)\b/i.test(t), { mgr: 5, fans: 4, team: 4, aura: -1 }, [`They've all got the next question ready. Nobody asks it. It doesn't fit any more.`, `Row one takes his glasses off. "Thank you," he says. You don't think he's ever said that in here.`], () => `SORRY`, 0],
  ['fam', t => /\b(?:mom|mother|mama|mami|family|brother|sister|dad|father|grandm\w+|abuela|the block|my people|back home|my city)\b/i.test(t) || nzz(t).includes(nzz(homeNick())), { fans: 7, mor: 4, aura: 1 }, [`The room goes a bit soft at the edges. Everybody in here's got somebody.`, `The one from home isn't writing. She's just listening, with her mouth a bit open.`], () => `HOMESICK?`, 0],
  ['team', t => /\b(?:team|the boys|the lads|the guys|together|we all|all of us|team-?mates?|squad)\b/i.test(t), { team: 7, mgr: 3 }, [`Two of yours are listening from the corridor. You hear one of them say "Ooh," very quietly, like somebody watching a cake come out.`, `It's the right answer. It'll be on page nineteen. You'll find out in the dressing room that somebody read page nineteen.`], () => `DRESSING-ROOM TRUCE`, 0],
  ['no', t => /^\W*(?:no comment|next(?: question)?|pass|no|nah|nope|skip|whatever|i don'?t know|idk|nothing|ask (?:somebody|someone) else)\W*$/i.test(t), { aura: 2, fans: -1 }, [`"No what?" she says. "No, thank you," you say.`, `They wait. You wait. Somebody's phone plays a bit of a song, and stops.`], () => `WHAT'S ${last()} HIDING?`, 1],
  ['q', t => /\?\s*$/.test(t), { aura: 4, fans: 2 }, [`He isn't used to being on that end of it. He looks at his own notebook, like it might know.`, `"I ask the questions," somebody says. It gets a laugh. You just keep looking, and then it doesn't.`], () => `${last()} IN PRESS ROOM ROW`, 1],
  ['long', t => words(t) > 45, { fans: 6, mgr: 2, aura: 2 }, [`Nobody interrupts. You keep waiting for somebody to interrupt. When you stop, the old man's pencil goes on for another ten seconds.`, `It's the longest anybody's talked in here since the last coach resigned. You drink the whole bottle of water after it.`], () => `THE SPEECH`, 0],
  ['short', t => words(t) < 4, { aura: 4, fame: 1 }, [`They wait for the rest. There's no rest. You can see it dawning on them, from the front row to the back.`, `The microphones stay up for a moment, in case there's more coming.`], () => ``, 0],
  ['', () => 1, { aura: 2, fans: 3, mor: 1 }, [`Pens. For a while it's only pens.`, `Somebody asks you to say it again for the radio. You say it again. It's better the second time, and only the second one gets used.`, `The old man looks up when you've finished. He's got a way of looking at you like you're a match he hasn't made his mind up about.`, `{Offi1} tilts her head. That's not a no.`], () => ``, 0]
];
const SLUR = /\b(?:n[i1!]+gg?(?:er|a|uh)s?|f[a@]gg?(?:ot)?s?|maric[oó]n(?:es)?|sp[i1]cs?|k[i1]kes?|ch[i1]nks?|sudacas?|tr[a@]nn(?:y|ies)|ret[a@]rd(?:ed|s)?)\b/gi, prClean = t => stars(String(t).replace(SLUR, m => m[0] + '***')).replace(/\s+/g, ' ').trim();
// The sentence they will print: the shortest one that says it, never longer than a headline.
const PRSP = [[/\bi\b/g, 'I'], [/\bim\b/gi, "I'm"], [/\bive\b/gi, "I've"], [/\b(do|ca|wo|did|does|is|are|was|were|could|should|would|has|have|ai)nt\b/gi, "$1n't"], [/\b(that|they|you|he|she|what|who|there)(s|re)\b/gi, (m, a, b) => /^(?:thats|theyre|youre|hes|shes|whats|whos|theres)$/i.test(m) ? a + "'" + b : m], [/\bu\b/gi, 'you'], [/\bur\b/gi, 'your'], [/\bbc\b|\bcuz\b/gi, 'because'], [/\bidk\b/gi, "I don't know"], [/\bgon\b/gi, 'gonna']], prSpell = t => PRSP.reduce((x, [r, y]) => x.replace(r, y), prClean(t));
function prCut(t) { t = prSpell(t); const l = (t.match(/[^.!?\n]+[.!?]*/g) || [t]).map(x => x.trim()).filter(Boolean), w = x => PRTONE.slice(0, 13).some(z => { try { return z[1](x); } catch { return 0; } }) ? 0 : 1, z = l.filter(x => words(x) < 15).sort((a, b) => w(a) - w(b) || words(b) - words(a))[0] || l[0] || ''; const o = words(z) > 14 ? z.split(' ').slice(0, 12).join(' ') + '…' : z; return cap1(o.replace(/^["“']+|["”']+$/g, '').replace(/[.,]$/, '')); }
// The two or three words out of the middle that sound worst on their own.
function prSnip(t) { const l = prSpell(t).replace(/["“”]/g, '').split(' ').filter(Boolean), i = l.findIndex(x => /^(?:never|hate|nobody|always|best|money|scared|leave|worst|better|don'?t|can'?t|won'?t|not|only|finished|tired)\W*$/i.test(x)); const z = i < 0 ? l.slice(0, 4) : l.slice(Math.max(0, i - (/^(?:not|don'?t|can'?t|won'?t|never)/i.test(l[i]) ? 0 : 1)), i + 4); return z.join(' ').replace(/[^\p{L}\p{N}*'’]+$/u, '').toUpperCase(); }
function prRead(t) { const p = pcx(), z = PRTONE.find(z => { try { return z[1](t); } catch { return 0; } }), c = prCut(t), sn1 = prSnip(t), b = z[4](p); return { k: z[0], r: tf(fresh1('pty' + z[0], z[3])), f: { ...z[2] }, h: qq(c), b: b || (sn1.length > 6 ? `"${sn1}"` : ''), n: z[5], fu: z[6], vow: z[7], fd: z[8] }; }
function prTyped(t, c, R) {
  const X = S.prx, q = PQS.get(c.pq); c.ch = t; delete c.o; const out = fx(R.f); prSum(X, R.f); prTake(X, qq(prCut(t)), [R.h || qq(prCut(t)), R.b || ''], { h: R.n, vow: R.vow, fd: R.fd, typed: 1, tone: R.k, id: '' }, q.by); (q.a[0][4] || {}).do && /^(mm|vy|vn)$/.test(c.pq) && q.a[0][4].do(); save();
  if (R.ask) { X.fu = 1; return prAsk1(R, out, q.by); } prNext(R.r, out, R.fu); save(); draw(1);
}
// A follow-up Claude thought of, about exactly what you typed.
function prAsk1(R, out, by) { const X = S.prx; X.i++; tell(`${R.r}\n[${repN(by)}] "${R.ask}"`, X.w, null, { bg: 'press', pr: X.k, pq: 'ai', pn: X.n, o: (R.ans || []).slice(0, 3).concat(tf(PRUP[X.n % 3])), fx: out }); save(); draw(1); }
PQ('ai', 'fu', 'r_old', () => 0, '', []);
async function pressSay(t, c) {
  const X = S.prx; if (!X || X.n !== c.pn || !PQS.has(c.pq)) { c.ch = t; delete c.o; tell(tf(`{Offi1} says that's all, thank you.`), c.w, null, { bg: 'press' }); save(); return draw(1); }
  if (!aiOn()) return prTyped(t, c, prRead(t)); const S0 = S, keep = c.o; U.busy = 1; const v = U.live = { raw: '', t: '', hdr: null, s: [] }; c.ch = t; delete c.o; draw(1); cineLive(v, t); let R = null; const last2 = X.i >= X.m;
  try {
    const p = pcx(), r = await askQ(`You write one moment of a press conference in "Road to GOAT", an interactive soccer life story, in second person present tense.
${RULES}
THE PLAYER: ${JSON.stringify({ name: S.p.n, age: age(), club: S.club, last_match: p.op ? `${p.us}-${p.th} against ${p.op}, ${p.g} goals, rating ${p.r}` : 'none yet', next_match: p.nx || undefined, coach: S.mgr.n, home: homeName() })}
WHO ASKS: ${JSON.stringify(repN(PQS.get(c.pq).by) + ', ' + outOf(PQS.get(c.pq).by))} (an invented reporter). The press officer is ${JSON.stringify(npc('offi').n)}, invented, a woman, dry.
THE SCENE SO FAR: ${JSON.stringify(bare(c.t).slice(-900))}
WHAT THE PLAYER JUST SAID TO THE MICROPHONES, WORD FOR WORD: ${JSON.stringify(t.slice(0, 1200))}
Judge it the way a real press room would. Reply with only this JSON:
{"react":"2 or 3 short concrete sentences: what happens in the room because of exactly these words. Dry, specific, no moral, no praise, nobody explains the meaning","headline":"how a serious paper prints it: the player's own words, shortened, in quotes, 9 words at most","tabloid":"HOW A TABLOID TWISTS IT, 6 WORDS AT MOST, CAPITALS","heat":0,"fx":{"aura":0,"fans":0,"mgr":0,"team":0,"fame":0,"mor":0},"promise":"none","against_club":false${last2 ? '' : ',"follow_up":"one short, sharp follow-up question from the same reporter that quotes or twists what the player said, or an empty string if the answer was harmless","answers":["three","short spoken","answers the player could give"]'}}
heat is 0 to 3: 0 harmless, 1 a raised eyebrow, 2 tomorrow's back page, 3 a scandal. fx numbers go from -9 to 9: mgr is what the coach thinks, team the dressing room. promise is "goal" if the player promised to score in the next match, "win" if the player promised to win it, else "none". against_club is true if the next opponent was insulted.`, 40000);
    if (S !== S0) return; if (str(r?.react, 700)) { const f = {}; ['aura', 'fans', 'mgr', 'team', 'fame', 'mor'].forEach(k => { const x = Math.round(lim(r.fx?.[k], 9)); if (x) f[k] = x; }); const L = prRead(t); R = { r: str(r.react, 700).replace(/\*\*?([^*\n]+)\*\*?/g, '$1'), f, h: prClean(str(r.headline, 90)) || L.h, b: prClean(str(r.tabloid, 60)).toUpperCase() || L.b, n: clamp(Math.round(+r.heat || 0), 0, 3), vow: /^(goal|win)$/.test(r.promise) ? r.promise : 0, fd: r.against_club ? 9 : 0, ask: !last2 && !X.fu ? str(r.follow_up, 200).replace(/"/g, '') : '', ans: (Array.isArray(r.answers) ? r.answers : []).map(a => `"${str(a, 90).replace(/["“”]/g, '')}"`).filter(a => a.length > 4) }; }
  } catch { } finally { if (S === S0) { U.busy = 0; U.live = null; } }
  if (S !== S0) return; if (CN) { CN.q = CN.q.filter(z => z.v !== v); if (!CN.q.some(z => z.c === c)) CN.q.push({ c, pre: preOf(c) }); CN.i = CN.q.findIndex(z => z.c === c); CN.b = beatsOf(cItem()).length - 1; CN.wt = 0; CN.adv = 1; } c.o = keep; prTyped(t, c, R || prRead(t));
}

// ---------- promises, and when the phone at the club rings ----------
function prVow(M) {
  const V = S.vw; if (!V || M.fx.nat || M.fx.comp === 'F') return; if (!M.s.min && V.k === 'goal') { if (prNow() - V.y * 90 - V.s > 4) delete S.vw; return; } delete S.vw; const ok = V.k === 'goal' ? M.s.g > 0 : M.win > 0, T = V.t; S.vwd = { t: T, ok: ok ? 1 : 0, k: V.k, at: prNow() };
  if (ok) { fx({ aura: 5, fans: 3 }); const z = fpMk('tab', `"${T.toUpperCase()}"`, `It's the same page as last week. We didn't have to change anything. We've just left out the question mark.`); paper(z.h, z.b, z); } else { fx({ aura: -4, fans: -1 }); const z = fpMk('tab', V.k === 'goal' ? `"${T.toUpperCase()}" NO.` : 'WHICH BAG?', `We've put it in a frame. It's over the coffee machine. It'll look nice there until the next one.`); paper(z.h, z.b, z); chirp('Mixed Zone', 'mixedzone', `Reminder: “${T}”`); }
}
// After a match: who wants to talk to you, and what about. Returns 1 when you are in front of the microphones.
function prAfter(M) {
  const s = M.s, P = prs0(), n = prNow(), gap = n - (P.at ?? -99), nat = M.fx.nat; prVow(M); if (S.pap0 && n - S.pap0 > 6) delete S.pap0; const nf = nextFixtures(1)[0]?.f, go1 = (k, g, c) => n - (P[k] ?? -99) >= g && chance(c) && press(k);
  if (S.y === YEAR0 && !P.n && s.min && S.sm.length > 1 && !nat) return press('first'); if (S.crb?.at === n && gap > 0 && go1('bait', 3, .75)) return 1; if (s.rc && go1('red', 4, .6)) return 1; if (s.g > 2 && go1('hat', 4, .75)) return 1; if (nat) return 0; if (gap > 1 && ntPress(n, go1)) return 1;
  if (nf?.fin && !nf.nat && go1('final', 1, .9)) return 1; if (gap > 1 && stoN(26) && go1('st', 5, .34 + S.storm.h / 160)) return 1; if (gap < 3) return prMore(M, n, gap, go1); if (S.vwd && go1(S.vwd.ok ? 'vyes' : 'vno', 3, .8)) return 1; if (S.spot && n - S.spot.at < 8 && go1('spot', 18, .6)) return 1; if (S.comp && n - S.comp.at < 8 && go1('comp', 18, .6)) return 1; if (S.pap0 && go1('pap', 10, .6)) return 1; if (S.wnd && n - S.wnd < 6 && (wmv(-1) && go1('left', 18, .4) || wmv(1) && go1('new', 18, .35))) return 1;
  if (nf && !nf.nat && nf.comp !== 'F' && riv(S.club, nf.h === S.club ? nf.a : nf.h).v > 2.4 && go1('riv', 7, .4)) return 1; if (M.st !== 'start' && !S.p.inj && S.sm.slice(0, 3).every(x => x.st !== 'start') && go1('bench', 11, .35)) return 1; if (S.off.some(o => o.t === 'buy') && go1('rum', 9, .4)) return 1; if (S.con.to - S.y <= 1 && !S.loan && go1('con', 20, .2)) return 1;
  return prMore(M, n, gap, go1);
}

// "I do an interview": you can always walk in there yourself, and you can bring your sentence with you.
const PRASK = /\b(?:press ?conference|presser|(?:do|give|have|hold|call|want|wanna do|take) (?:an? |the |some )?(?:quick |big |live )?interviews?|(?:talk|speak|say something|go|answer) to (?:the |some |all the )?(?:press|media|reporters?|journalists?)|(?:talk|speak) with (?:the |some )?(?:press|media|reporters?|journalists?)|face the (?:press|media|reporters?)|(?:tell|told) (?:the |some |all the )?(?:press|media|reporters?|journalists?|cameras?))\b/i, PRASKX = /\b(?:skip|dodge|avoid|ignore|no more|don'?t (?:do|give|talk|speak|want)|not (?:doing|talking|giving)|refuse|cancel)\b/i;
const PRTOPIC = [['con', /\b(?:contract|deal|wages?|salary|renew\w*|extension)\b/i], ['rum', /\b(?:transfer|leav\w+|rumou?rs?|another club|future)\b/i], ['red', /\b(?:red card|sent off|sending[- ]off)\b/i], ['new', /\b(?:new (?:signing|guy|player|team-?mate))\b/i], ['left', /\b(?:who left|he left|sold)\b/i], ['spot', /\b(?:starting spot|my spot|his spot|took his|starting place)\b/i], ['bench', /\b(?:bench|not (?:playing|starting))\b/i], ['pap', /\b(?:photos?|pictures?|paparazzi)\b/i], ['boss', /\bnew (?:coach|manager)\b/i], ['inj', /\b(?:injur\w+|knee|recovery)\b/i], ['final', /\bfinal\b/i]];
function pressNow(t = '') {
  if (pend() >= 0) return toast('Finish what is on the table first.'); const P = prs0(), k0 = PRTOPIC.find(z => z[1].test(t))?.[0], p = pcx(), ok = k => [...PQS.values()].some(q => q.k.includes(k) && prFit(q.id, p, 7)), m = S.sm[0], k = k0 && ok(k0) ? k0 : k0 && ok('own') ? 'own' : S.crb && prNow() - S.crb.at < 2 && ok('bait') ? 'bait' : m && ok(m.w > 0 ? 'win' : m.w < 0 ? 'loss' : 'draw') && prNow() - (P.at ?? -99) > 0 ? (m.w > 0 ? 'win' : m.w < 0 ? 'loss' : 'draw') : ok('own') ? 'own' : 'any';
  if ((P.day || [])[0] === dkey() && P.day[1] > 1) { toast('They have all gone home for today.'); return; } P.day = [dkey(), (P.day || [])[0] === dkey() ? P.day[1] + 1 : 1]; const x = /(?:\b(?:that|say(?:ing)?)\b|[:,])\s+["“]?(.{12,})$/i.exec(t)?.[1]?.replace(/["”]$/, ''); if (!press(k)) return; save(); draw(1); if (x && words(x) > 3) { const c = S.story[pend()]; if (c) setTimeout(() => { if (S && S.story[pend()] === c) pressSay(x, c); }, cineMode() && !calm() ? 900 : 60); }
}
SAYS.splice(1, 0, ['press', t => t.length < 420 && PRASK.test(t) && !PRASKX.test(t) ? { run: () => { if (pend() < 0) S.story.push({ me: 1, t, i: S.s, y: S.y }); pressNow(t); } } : undefined]);
A.prnow = () => { snap({ k: 'say', v: 'press' }); shut(); closeOver(); U.tab = 'story'; pressNow(); };
