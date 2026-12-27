// Road to GOAT: the training ground, and what you are to the people in it.
Object.assign(NPS, { ana: ['Video analyst', 'm', ['y9', 'y5', 'y3', 'y11']], acad: ['Academy kid', 'm', ['y7', 'y13', 'y12', 'y14']], cook: ['Cook at the training ground', 'f', ['mo3', 'mo1', 'mo2', 'mo4']], fitc: ['Fitness coach', 'm', ['g4', 'co1', 'g6', 'co4']] });
Object.assign(TK, { ana1: () => np1('ana'), acad1: () => np1('acad'), acad: () => npc('acad').n, cook1: () => np1('cook'), fitc1: () => np1('fitc'), slv: () => STG[stg()][0].toLowerCase() });

// ---------- what you are here ----------
// Eight rungs. S.sl = { c club, v rung, at when it last moved }. It moves one rung at a time, and it can go down.
const STG = [['New prospect', 'Your peg\'s next to the door. You carry the balls in, and nobody\'s asked you to.'], ['Young first-team player', 'They know your name. They still say it like a question.'], ['Rotation player', 'You\'re in the team when somebody\'s tired. You know who\'s tired.'], ['Regular starter', 'You look at the team sheet from the top now, not from the bottom.'], ['Important player', 'When you\'re out, somebody asks why.'], ['Superstar', 'There\'s a man whose whole job is your calendar.'], ['Club leader', 'When it goes quiet in there, they look at you.'], ['Club legend', 'They\'ll name something after you. You\'re hoping it isn\'t the car park.']];
const slCar = () => { let ap = sum('ap'), y = 1, g = sum('g'); (S.car || []).filter(l => l.c === S.club).forEach(l => { ap += l.ap || 0; g += l.g || 0; y++; }); return { ap, y, g, t: (S.tro || []).filter(t => t.c === S.club || t.c === undefined && y > 1).length }; };
function slWant() {
  const C = slCar(), l = S.sm.filter(m => m.h === S.club || m.a === S.club).slice(0, 10), st = l.filter(m => m.st === 'start').length, d = ovr() - need(R(S.club)); let v = 0;
  if (C.ap > 2) v = 1; if (C.ap > 7 && (st > 1 || l.filter(m => m.mi).length > 5)) v = 2; if (C.ap > 11 && st > 5) v = 3; if (v > 2 && C.ap > 24 && d > -1) v = 4; if (v > 3 && S.fame > 66 && d > 2.5) v = 5;
  if (v > 2 && C.ap > 85 && C.y > 2 && S.rel.team > 60 || S.capt && C.ap > 30) v = Math.max(v, 6); if (C.ap > 190 && C.y > 5 && (C.t > 3 || C.g > 90) && S.rel.fans > 62) v = 7; return v;
}
const stg = () => { if (!S) return 0; if (!S.sl || S.sl.c !== S.club) S.sl = { c: S.club, v: Math.min(slWant(), S.fame > 70 ? 4 : 2), at: prNow() }; return S.sl.v; };
function slStep() { if (S.over || S.ps) return; const was = stg(), w = slWant(), L = S.sl; if (w === was || prNow() - L.at < (w > was ? 4 : 9) || w < was && (was === 7 || was === 6 && S.rel.team > 45)) return; L.v += w > was ? 1 : -1; L.at = prNow(); if (SK.on) return; fact(`${S.club}: you're now ${/^[AEIOU]/.test(STG[L.v][0]) ? 'an' : 'a'} ${STG[L.v][0].toLowerCase()}`); later(w > was ? 'sl_up' + L.v : 'sl_dn', 1); }
// What it takes to get to the next one, in words.
const slNext = () => { const v = stg(), C = slCar(); return ['Get on the pitch three times', 'Eight games, and be in most of the squads', 'Start six out of ten', '25 games here, and be as good as the men next to you', 'Be better than this team, and be known by people who don\'t like football', '85 games over three seasons, and a dressing room that likes you. Or the armband', '190 games, six seasons, and things in the cabinet', ''][v] + (v > 2 && v < 7 ? `. You\'re on ${C.ap} game${C.ap === 1 ? '' : 's'}` : ''); };
// The coach listens a bit longer to some people.
const slBonus = () => [-.06, -.03, 0, .03, .07, .13, .16, .2][stg()];

SCN('sl_up1', { n: 'They\'ve printed it', k: 'mates', nx: 1, who: '', bg: 'dressing', w: 'Monday, before anybody\'s in', c: () => stg() === 1 }, `There used to be a strip of tape over your peg, with your name on it in biro. {Kit}'s handwriting. He'd spelled it wrong, and you never said.

It's gone. There's a plate there now. It's plastic, it's got two screws, and it's spelled right.

{Kit}'s behind you with a screwdriver. "Don't make a thing of it," he says. "They come off as easy as they go on."`, [
  [`Ask him for the old bit of tape`, { mor: 5 }, 0, `He's already got it stuck to the inside of his cupboard. There's a whole row of them in there. Thirty-odd names. You know nine of them. You've got four of them on old shirts.

"That's the ones who asked," says {kit}.`, { do: () => { S.tape = 1; bump('team', 2); }, why: '"That\'s the ones who asked"', fact: '{kit} keeps the tape with your name on it inside his cupboard, with thirty others', rx: /tape|old|keep/i }],
  [`"Put four screws in it."`, { aura: 5 }, 0, `He looks at you for a long time over the top of his glasses. Then he goes and gets two more screws.

It's on the group before you've got your boots on. *FOUR SCREWS.* That's you now. That's going to be you for a while.`, { grp: [() => S.pals[0], 'morning four screws'], why: 'You\'re called Four Screws now', fact: 'The dressing room called you Four Screws for a while', rx: /four|screw|stay/i }]
]);
SCN('sl_up2', { n: 'The good towels', k: 'mates', nx: 1, who: '', bg: 'dressing', w: 'After training', c: () => stg() === 2 }, `There's two kinds of towel. You hadn't known that. There's the ones in the basket, and then there's a cupboard.

Today there's one from the cupboard on your peg. It's so thick that you can't get it round you. Nobody says anything. {Pal} just looks at it, and looks at you, and lifts his eyebrows.`, [
  [`Walk round in it like a king`, { team: 5, mor: 4 }, 0, `Somebody bows. Somebody holds the train. {Coach} comes in to say something about pressing, sees it, and goes out again.`, { why: 'Somebody held the train', rx: /king|walk|wear/i }],
  [`Give it to the kid by the door, where you used to sit`, { team: 4, aura: 3 }, 0, `He holds it as if it was a baby. "Is it *mine*?" says {acad1}.

"For today," you say. That's what somebody should've said to you.`, { do: () => { S.kidw = (S.kidw || 0) + 1; }, why: 'It\'s what somebody should\'ve said to you', fact: 'You gave your first good towel to {acad1} from the academy', rx: /kid|give|door/i }]
]);
SCN('sl_up3', { n: 'Seat fourteen', k: 'mates', nx: 1, who: '', bg: 'bus', w: 'The team bus, away', c: () => stg() === 3 }, `Everybody's got a seat. It isn't written down anywhere. You've been at the front, with the kit bags and the man who does the parking.

You get on and somebody's in your place. It's {acad1}. First time with the squad, tie done up like a noose. He starts to jump up.

From the back row: "Oi. *Here.*" There's a gap. It's seat fourteen, and there's nobody in it, and they're all looking out of the windows, very hard.`, [
  [`Go and sit in fourteen`, { team: 7 }, 0, `The seat's warm. It's been somebody's for six years. He was sold in the summer. He's left half a packet of mints and a phone number with no name on it.

You eat a mint.`, { why: 'You ate one of his mints', fact: 'You\'ve got seat fourteen on the bus now. The man who had it was sold in the summer and left his mints', rx: /sit|go|fourteen|back/i }],
  [`Sit down next to {acad1}`, { mor: 3, aura: 2 }, 0, `[{acad1}] "You don't have to," he says. His knee's going like a sewing machine.

"Shut up," you say, and you give him one of your headphones. From the back somebody throws a mint at your head. It's allowed. You'll go there tomorrow.`, { do: () => { S.kidw = (S.kidw || 0) + 1; bump('team', 3); }, why: 'You gave him one of your headphones', fact: 'You sat next to {acad1} on his first away trip instead of going to the back of the bus', rx: /next to|kid|stay|him/i }]
]);
SCN('sl_up4', { n: 'What do you think?', k: 'mates', nx: 1, who: 'gaffer', bg: 'classroom', w: 'Before the meeting. The door\'s half open', c: () => stg() === 4 }, `He's got the board up and the pen in his mouth. He sees you go past.

[{coach}] "You," says {coach}. "Two minutes."

There's eleven magnets. He's moved them so many times that there's a groove. He points at the left side of it. In all this time he's told you a thousand things. He's never once asked you one.

[{coach}] "If you were them," says {coach}, "where would you hurt us?"`, [
  [`Show him. Even though it's your side`, { mgr: 8 }, 0, `You move the magnet. It's behind *you*. It's the space you leave when you're pleased with yourself.

He doesn't say anything for a bit. Then he says "Yes", very quietly, as if you'd both been keeping it from somebody.

On Saturday there's a man behind you. He wasn't there before.`, { do: () => tgUp('men', .4), why: 'It\'s the space you leave when you\'re pleased with yourself', fact: '{coach} asked you where you\'d hurt your own team, and you pointed behind yourself', rx: /show|my side|me|honest|behind/i }],
  [`"Down the other side."`, { mgr: 2, team: -2 }, 0, `[{coach}] "Hm," he says. He's got a very neutral *hm*.

It's what you'd have said if somebody was filming it. He puts the pen back in his mouth. "Thanks." The two minutes were about forty seconds.`, { why: 'A very neutral *hm*', rx: /other|right|left/i }]
]);
SCN('sl_up5', { n: 'Everything\'s free', k: 'drama', nx: 1, who: '', bg: 'dressing', w: 'A Tuesday', c: () => stg() === 5 }, `It's the coffee that does it. You ask for a coffee and four people stand up.

It's been coming on for weeks. Somebody carries your bag. Somebody laughs before you've got to the end. There's a woman called Marta who tells you where you are tomorrow. You told a joke on Monday that was *really bad*, and grown men held on to each other.

{Pal}'s watching you from the other bench with a biscuit. He isn't laughing. He's the only one.`, [
  [`"Say it."`, { team: 6, mor: 2 }, 0, `[{pal}] "Your joke was *awful*," says {pal}.

It's like somebody's opened a window. "Thank you," you say. You mean it so much that it comes out all wrong. He throws you the other half of the biscuit.`, { do: () => { if (ch('pal')) trust('pal', 8, 'He told you the joke was awful'); }, why: '"Your joke was awful"', fact: 'When you got famous {pal} was the one who told you that your joke was awful', rx: /say|truth|what|tell me/i }],
  [`Drink the coffee`, { aura: 5, team: -5 }, 0, `It's a really good coffee. There's a little biscuit on the side with your number on it. They've had them *made*.

{Pal} gets up and goes out to train. It's the first time he's gone without you.`, { do: () => { if (ch('pal')) trust('pal', -5, 'He went out without you'); S.big = 1; }, why: 'It\'s the first time he went without you', rx: /coffee|drink|enjoy|nothing/i }],
  [`Carry your own bag. And {kit}'s`, { team: 8, aura: 2 }, 0, `[{kit}] "What do you want?" says {kit}, suspiciously.

You carry it to the van. You carry the next one. By the fourth one there's a line behind you, and there's a man in it who cost ninety million with a bucket of studs.`, { do: () => aud('boss', 3, 'You carried the bags'), why: 'A man who cost ninety million, with a bucket of studs', rx: /bag|carry|own/i }]
]);
SCF('sl_up6', { n: 'The bonus sheet', k: 'drama', nx: 1, who: '', bg: 'dressing', w: 'Thursday, the door shut, twenty-five men', c: () => stg() === 6 }, `They've shut the door. {Kit}'s been sent out for a walk.

It's the bonuses. The club's sent a sheet. If you win everything there is, the players get a share, and the share's a third smaller than last year. And right at the bottom, in smaller letters: *Staff: not applicable.* That's the physios. That's the cook. That's {kit}.

They talk for ten minutes, all at once. Then it stops. It's a funny kind of quiet, and it takes you a second to work out what's wrong with it.

They're all looking at you.`, () => [
  [`"I'll go up. And I'm not coming down without the staff on it."`, { team: 12, mgr: 2 }, 0, () => S.dl ? `It takes three hours and most of a bottle of the owner's water. {Dir} says "with respect" fourteen times. You count.

You come down with a new sheet. *Staff: yes.* You don't say anything. You just put it on the table in the canteen, and you go and queue up for your soup. {Cook1} looks at it. She turns round and does something with the pans for a really long time.` : `It takes three hours, and you lose. They'll give it to *you*. They won't give it to the cook. "It's a precedent," says {dir}. He says it as if it was a disease.

You tell the room. Nobody speaks. Then {pal} puts his hand up. "Two per cent each," he says. "From us. To them. Who's in?" Twenty-five hands.`, { do: () => { S.dl = chance(clamp(.35 + S.fame / 200, .3, .8)) ? 1 : 0; aud('boss', S.dl ? -5 : -2, 'The bonus sheet'); }, why: () => S.dl ? '*Staff: yes*' : 'Twenty-five hands', fact: 'You went up to the board about the bonuses, for the staff too', rx: /go up|staff|fight|i'?ll/i }],
  [`"We take it. We win first, and then we ask."`, { mgr: 5, team: -4 }, 0, `It's sensible. You can hear how sensible it is. Somebody at the back says "Right" and starts to tie his boots.

{Dir} rings you that evening to thank you. You hadn't told him. So that's somebody in there who tells him things. That's worth knowing.`, { do: () => { aud('boss', 8, 'You took the sheet'); S.mole = 1; }, why: 'Somebody in there tells him things', fact: 'Somebody in your dressing room tells {dir} what gets said', rx: /take it|win first|accept|later/i }],
  [`"Give me the pen. Mine goes to the kitchen."`, { team: 9, aura: 5, mor: 3 }, 0, `You write it on the bottom. It isn't legal. It isn't even straight.

But it's signed, and then the pen goes round. It comes back to you with nineteen names on it. {Cook1} frames it. It's still there, between the hygiene certificate and the calendar.`, { do: () => { S.cash = Math.max(0, S.cash - Math.round(S.con.w * 1e3)); aud('casual', 6, 'The pen'); }, why: 'Between the hygiene certificate and the calendar', fact: 'You gave your bonus to the kitchen, and nineteen of them signed under you', rx: /pen|mine|kitchen|give/i }]
]);
SCN('sl_up7', { n: 'The wall by gate nine', k: 'mates', nx: 1, who: '', bg: 'tenem', w: 'A Sunday, eight in the morning, nobody about', c: () => stg() === 7 }, `There's a man up a ladder at gate nine. He's been there since Thursday, they said, and don't tell anybody.

It's eleven metres high. It's you. It's the back of your head, and your arm going up, and forty thousand little dots that turn out to be faces when you get close. He's done them one at a time.

"I've got to put a date under it," he shouts down. "When you came. And then there's a dash." He's got the brush in his mouth. "What do I put after the dash?"`, [
  [`"Leave it empty."`, { fans: 10, mor: 6 }, 0, `He nods. He'd hoped so. He does the dash very carefully, and it's the longest dash you've ever seen.

You go past it every other week. You never look up. You always look up.`, { do: () => aud('ultra', 15, 'The wall'), why: 'The longest dash you\'ve ever seen', fact: 'There\'s a wall at gate nine with you on it, eleven metres high. After the dash it\'s empty', rx: /empty|nothing|leave/i }],
  [`"Put in the first one. The one who came before me."`, { fans: 7, aura: 5 }, 0, `He knows which one you mean. He climbs down. He's got to sit down for a second.

If you look for it, it's there. Third row, on the left: an old man in a flat cap, with his arms up. He's the only one who isn't a dot.`, { do: () => aud('ultra', 12, 'The old man on the wall'), why: 'He\'s the only one who isn\'t a dot', fact: 'You had somebody else painted into your own wall at gate nine', rx: /first|before|old|someone/i }]
]);
SCN('sl_dn', { n: 'The other cupboard', k: 'drama', nx: 1, who: '', bg: 'dressing', w: 'An ordinary Tuesday', c: () => 1 }, () => `Nobody tells you. Nobody ever tells you. It's just a normal towel.

You look at it for a bit. Your peg's still yours. But the talk goes *round* you now, like water round a chair. When you sat down at lunch there was a gap on one side, and nobody moved up to fill it.

{Kit} doesn't look at you. That's how you know that he knows.`, [
  [`Stay out an hour after training. Every day. Say nothing`, { fit: -4, mgr: 5 }, 0, `By Thursday there's another one out there with you. By the next Tuesday it's four. Nobody's said a word about it.

On the second Friday the towel's as thick as a carpet. {Kit}'s whistling.`, { do: () => { tgUp(S.p.pos === 'GK' ? 'sho' : 'dri', .3); trust('gaffer', 4, 'An hour after training, every day'); S.sl.at = prNow() - 3; }, why: '{kit}\'s whistling', rx: /hour|train|stay|work/i }],
  [`"Am I finished here?"`, { mor: 2 }, 0, `You ask it out loud, in the shower, to nobody. It echoes.

[{pal2}] "Are you playing *badly* at the moment?" says {pal2}'s voice from the next one along. "Yes. Are you finished? Pass me the shampoo."`, { do: () => bump('team', 3), why: '"Pass me the shampoo"', rx: /finished|done|over|why/i }],
  [`Tell somebody with a microphone`, { aura: 2, team: -8 }, 0, `"A lack of respect," you say. You'd practised it in the car.

It's a big headline. The towel's gone altogether now. There's just a peg.`, { do: () => { storm('coa', { q: 'A lack of respect', t: 'You said you weren\'t getting any respect', h: 40 }); trust('gaffer', -9, 'You told a microphone'); }, why: 'There\'s just a peg', rx: /press|microphone|respect|tell/i }]
]);

// ---------- the training ground ----------
function tgUp(a, v) { if (S.p.a?.[a] === undefined) return; S.p.a[a] = clamp(S.p.a[a] + v, 20, 99); }
const TGP = { room: ['The dressing room', 'dressing', 'Who\'s in, and what they\'re on about'], ball: ['The pitch', 'train', 'Extra work, one drill at a time'], gym: ['The gym', 'boxing', 'Stronger. Tired'], vid: ['The video room', 'classroom', 'You, from above, eleven times'], table: ['The treatment table', 'physio', 'Legs back'], cant: ['The canteen', 'dinner', 'Where you sit says everything'], door: [() => `${sn(S.mgr.n)}'s door`, 'backroom', 'Knock, and ask'], kid: ['The academy pitch', 'court', 'They\'ve all got your number on']};
const tgS = () => S.tgd?.d === dnow() ? S.tgd : S.tgd = { d: dnow(), l: [] };
function tgShut(k) { if (S.ps ? psFree() : dOn()) { const d = dkind(); if (d === 'match') return 'It\'s match day'; if (d === 'camp') return 'You\'re with your country'; if (typeof tripOn === 'function' && tripOn()) return 'You\'re not even in the city'; if (!dyWork(d) && !/^(gym|table|ball)$/.test(k)) return 'Everybody\'s got the day off'; } const z = tgS(); return z.l.includes(k) ? 'Been there today' : z.l.length > 2 ? 'That\'s enough for one day' : S.p.inj && /^(gym|kid)$/.test(k) ? 'Not while you\'re injured' : ''; }
const TGS = { room: ['tg_r1', 'tg_r2', 'tg_r3', 'tg_r4', 'tg_r5', 'tg_r6'], gym: ['tg_g1', 'tg_g2', 'tg_g3'], vid: ['tg_v1', 'tg_v2'], table: ['tg_p1', 'tg_p2'], cant: ['tg_c1', 'tg_c2', 'tg_c3'], door: ['tg_d1'], kid: ['tg_k1', 'tg_k2', 'tg_k3'] };
A.tgr = () => {
  if (U.busy) return; const v = stg(), w = S.must ? 'You haven\'t got a club' : '';
  sheet('The training ground', `<div class="slb"><div class="row sp"><b>${STG[v][0]}</b><span class="mut sm">${v + 1} of 8</span></div><i class="slm" aria-hidden="true">${STG.map((_, i) => `<b class="${i <= v ? 'on' : ''}"></b>`).join('')}</i><p>${esc(STG[v][1])}</p>${v < 7 ? `<p class="mut sm">To be ${/^[aeiou]/i.test(STG[v + 1][0]) ? 'an' : 'a'} ${STG[v + 1][0].toLowerCase()}: ${esc(slNext().replace(/^[A-Z]/, m => m.toLowerCase()))}.</p>` : ''}</div><div class="ptg">${Object.entries(TGP).map(([k, x]) => { const s = w || tgShut(k); return pTile('tgo', k, pic1(x[1]), typeof x[0] === 'function' ? x[0]() : x[0], s || x[2], s || pend() >= 0 ? 'disabled' : ''); }).join('')}</div>`);
};
A.tgo = k => {
  if (k === 'ball') return A.train1(); shut(); if (!canGo0() || tgShut(k)) return; const l = TGS[k].filter(id => sceneOk1(id)); if (!l.length) return toast('Nobody there.'); snap({ k: 'day' }); const z = tgS(); if (dOn() && !z.l.length) { if (dyWork(dkind())) dyTo(1, 'Training ground'); else dyUse(1, 'Training ground'); } z.l.push(k); startScene(fresh1('tg_' + k, l)); save(); draw(1);
};
const sceneOk1 = id => { const s = sceneOf(id); try { return !!s && (!s.c || !!s.c()); } catch { return false; } };

SCN('tg_r1', { n: 'The speaker', k: 'mates', who: '', bg: 'dressing', w: 'Twenty past ten' }, () => `There's one speaker, and twenty-five men who'd die for it.

${stg() < 2 ? 'The rule is that you don\'t touch it until you\'ve played ten games. You know that. Everybody knows that. It\'s on right now, and it\'s *terrible*.' : 'It\'s supposed to go round. It hasn\'t gone round since August.'}

It's got a bit where a man just says "yeah". He's been saying it for four minutes.`, [
  [() => `Unplug it, and put on something from ${homeNick()}`, { aura: 3 }, 0, () => S.dl ? `It's so quiet that you hear the plug hit the floor. Then the bass comes in.

Somebody's foot goes. Then somebody's head. By the chorus {coach}'s in the doorway with his arms crossed, and one finger's going, just the one, against his elbow.` : `The bass comes in. Nobody moves. A man with a hundred caps gets up, walks over, unplugs you, and plugs the other one back in.

"Yeah," says the speaker.`, { do: () => { S.dl = chance(clamp(.25 + stg() * .1 + S.rel.team / 300, .1, .92)) ? 1 : 0; bump('team', S.dl ? 7 : -3); }, why: () => S.dl ? 'One finger, against his elbow' : '"Yeah," says the speaker', rx: /unplug|music|my song|put on|change/i }],
  [`Say "yeah" at exactly the same time as the man`, { team: 6 }, 0, `The first time nobody notices. The third time there's two of you. By the end it's the whole room, twenty-five men, dead serious, putting on their socks.

*Yeah.*

It's before every home match now. Nobody outside's ever going to understand it.`, { do: () => { S.yeah = 1; }, why: '*Yeah*', fact: 'Before home matches the whole dressing room says "yeah" together. You started it', rx: /yeah|sing|join|say/i }],
  [`Headphones`, { mor: 2, team: -1 }, 0, `You put them on. There's nothing playing. You just like it when they think there is.

You hear quite a lot like that.`, { why: 'You hear quite a lot like that', rx: /headphone|ignore|nothing/i }]
]);
SCF('tg_r2', { n: 'The fines board', k: 'mates', who: '', bg: 'dressing', w: 'By the showers', c: () => S.sm.length > 1 }, () => `It's a whiteboard with everybody's name on it, and numbers. Late: fifty. Phone at the table: a hundred. *Posting before the bus has left: 200.* There's one that just says WHISTLING, and nobody'll tell you.

You're on there. You're on there *four times*. The treasurer's {pal2}. He's got a little notebook and no mercy at all.

[{pal2}] "Four hundred and fifty," says {pal2}. "Cash. Or the wheel."

There's a wheel. It's off a child's bike. Somebody's glued pieces of paper on it.`, () => [
  [`The wheel`, { mor: 4 }, 0, () => S.dl ? `It goes round for ever. It goes past SING. It goes past WASH SOMEBODY ELSE'S CAR. It goes *tick*, *tick*, and it stops on a tiny little slice that says ALL FORGIVEN.

The noise is unbelievable. {Pal2} wants to check it for magnets.` : `*Tick. Tick.* DRIVE THE KIT VAN.

It's a real van. It's got a hundred and ninety thousand kilometres on it. You do the airport run on Friday in a cap, and a family from Lyon asks you to put their pushchair in the back. You do it. They tip you two euros.`, { do: () => { S.dl = chance(.4) ? 1 : 0; bump('team', S.dl ? 4 : 7); }, why: () => S.dl ? 'He checked it for magnets' : 'They tipped you two euros', fact: () => S.dl ? 0 : 'You lost on the fines wheel and drove the kit van to the airport. A family tipped you two euros', rx: /wheel|spin|gamble/i }],
  [`Pay it. In coins`, { cash: -450, team: 3 }, 0, `You go to the bank for it. The lady behind the glass asks if you've got a *shop*.

It weighs four kilos. You pour it on his bench, into his boots, very slowly. He's got to count it, because he's the treasurer. He's finding ten-cent pieces till the spring.`, { why: 'He\'s finding ten-cent pieces till the spring', rx: /pay|coins|money|cash/i }],
  [`"What's the one for whistling?"`, {}, 0, `It goes completely quiet.

Somebody shuts a locker. "Who *told* him?" says a voice from the showers.

It's five hundred and fifty now.`, { do: () => { S.cash = Math.max(0, S.cash - 550); bump('team', 4); }, why: 'It\'s five hundred and fifty now', rx: /whistl|what/i }]
]);
SCN('tg_r3', { n: 'Piggy in the middle', k: 'mates', who: '', bg: 'train', w: 'The rondo, a quarter to eleven' }, () => `Eight round the outside, two in the middle. If you lose it, you go in. That's all there is. Men have stopped speaking over it.

You've been in there for six minutes. ${stg() < 2 ? 'It\'s because you\'re new. They\'re passing it through your legs, and there\'s a man at the side *counting*.' : 'It should be {pal3}. It was *his* touch. Everybody saw it, and everybody\'s suddenly very interested in the sky.'}

Through the legs again. "*Olééé.*"`, [
  [`Slide in. Take the ball, and whatever's behind it`, { aura: 3, mgr: 2 }, 0, `You get the ball. You also get {pal3}, a water bottle, and the assistant's shoe.

There's a second when it could go either way. Then {pal3} spits out some grass and starts to laugh. "Finally," he says. "*Finally.* I thought they'd bought a waiter."`, { do: () => bump('team', chance(.7) ? 5 : -3), why: '"I thought they\'d bought a waiter"', rx: /slide|tackle|kick|foul/i }],
  [`Stop dead, and look up at the sky too`, { team: 6 }, 0, `They all look. You take the ball out from under his foot and walk off with it.

It's the oldest one there is. It's embarrassing. It works on nine professional footballers and a goalkeeping coach.`, { do: () => tgUp('men', .12), why: 'The oldest one there is', rx: /sky|look|trick|stop/i }],
  [`Keep running`, { fit: -4, mgr: 4 }, 0, `Seven minutes. Eight. Nobody's laughing any more. They're a bit embarrassed for themselves. At nine you get a toe on it.

{Coach}'s got his notebook out. You don't look, but you see him look at his watch and write down a number.`, { do: () => { tgUp('phy', .15); trust('gaffer', 2, 'Nine minutes in the middle'); }, why: 'He wrote down a number', rx: /run|keep|work|chase/i }]
]);
SCF('tg_r4', { n: 'Tie him up', k: 'mates', who: '', bg: 'dressing', w: 'After the shower. Feet up', c: () => stg() > 0 }, () => { const r = (S.rum || []).find(x => x.to && x.n); return `Someone's reading the transfer page out loud in a newsreader's voice. It's the best part of the week.

"${r ? `${r.n}, to ${r.to}` : `A mystery man, to ${rivalOf(S.club) || 'the neighbours'}`}," he reads. "A *done deal*. A source close to the player's *dog*."

Everybody's got a theory. Someone's cousin works at the airport. Then it goes round the room, one at a time, the way it always does: if you could only play with *one* of them again, out of everybody you've ever played with. Who?

It gets to you.`; }, () => [
  [() => `"${pl0()}. But he'd have to pay me."`, { team: 6 }, 0, `He throws a wet sock at you. He's bright red. He doesn't look at you for the rest of the afternoon. In the spring somebody opens his locker by mistake, and there it is on a yellow note, with the date.`, { do: () => { if (ch('pal')) trust('pal', 7, 'You picked him'); }, why: 'On a yellow note, with the date', rx: /pal|him|pay/i }],
  [`Somebody nobody's ever heard of. From your old street`, { mor: 5 }, 0, `You tell them about the left foot. You tell them about the fence, and the bin lids, and what happened after. You'd only meant to say a name.

Nobody makes a joke. {Kit}'s stopped folding.

"What was he called?" somebody says. You say it. It's strange to hear it in here.`, { do: () => { bump('team', 4); if (cr1(0)) trust(cr1(0).id, 3, 'You talked about the old street in the dressing room'); }, why: 'It\'s strange to hear it in here', fact: 'You told the dressing room about somebody from your old street who never made it', rx: /street|friend|home|nobody/i }],
  [`"Me."`, { aura: 5, team: 2 }, 0, `It rains socks. It rains *everything*. There's a shin pad.`, { why: 'There was a shin pad', rx: /\bme\b|myself|i would/i }]
]);
SCN('tg_r5', { n: 'Third cubicle', k: 'drama', who: '', bg: 'dressing', w: 'Everybody else has gone', c: () => stg() > 0 && (S.kidw || 0) < 6 }, `You've forgotten your watch. That's the only reason you go back.

There's somebody in the third cubicle. He's trying to be quiet, and he's really bad at it. You can see his boots under the door. They're a size too big. There's a sock in the toe.

It's {acad1}. They posted the list for next year this afternoon.`, [
  [`Sit down on the floor on your side of the door`, { mor: 2 }, 0, `You don't say anything. After a while neither does he. It's cold, tiles are.

[{acad1}] "I told my mum that I was already on it," says the door.

"I know a club," you say. "It's got a hill behind one of the goals. You'd play *every week*." There's a really long sniff. The lock turns.`, { do: () => { S.kidw = (S.kidw || 0) + 1; S.kidout = prNow(); later('tg_hill', 14); }, why: 'He\'d told his mum he was already on it', fact: 'You sat on a toilet floor with {acad1} on the day the academy let him go, and found him a club with a hill behind the goal', rx: /sit|floor|stay|talk/i }],
  [`Leave the watch. Leave`, { mor: -3 }, 0, `You pull the door shut without it clicking. It's kinder. You tell yourself that it's kinder.

The next morning the watch's on your peg. It's been wiped.`, { why: 'It\'s been wiped', rx: /leave|go|quiet/i }],
  [`Go upstairs and ask {coach} why`, { mgr: -2, aura: 2 }, 0, `[{coach}] "He's small," says {coach}. "He'll always be small. I've got forty of them, and I've got two shirts." He takes his glasses off. "You think I *sleep*?"

He writes a number down on the back of a team sheet. It's a man he knows, in the third division. "Say it came from you," he says.`, { do: () => { S.kidw = (S.kidw || 0) + 1; S.kidout = prNow(); later('tg_hill', 14); trust('gaffer', 3, 'You came up about the kid'); }, why: '"Say it came from you"', fact: '{coach} found a club for {acad1}. He told you to say that it came from you', rx: /coach|ask|upstairs|why/i }]
]);
SCN('tg_hill', { n: 'The hill', k: 'mates', nx: 1, who: '', bg: 'phone', w: 'Sunday, a video with bad wind', c: () => !!S.kidout }, `It's eleven seconds long. There's a hill, with sheep on it. There's about two hundred people, and one of them's got a drum.

He's so *small*. He goes past one. He goes past another one, and that man's got a beard. It goes in off the post, and the whole hill comes down on top of him, and the last thing you see is a sheep, running.

[{acad1}] *they want me for two years,* he writes. *I've still got the sock in*`, [
  [`"Take it out. They'll fit now."`, { mor: 9 }, 0, `He sends you a picture of the sock. It's on a nail in his room.`, { do: () => { delete S.kidout; }, why: 'It\'s on a nail in his room', fact: '{acad1}, the one the academy let go, scored on the hill and got two years', rx: /sock|take|proud|out/i }],
  [`Send him real boots. In his size`, { mor: 7, cash: -600 }, 0, `You ring his mum for the size. She thinks it's somebody selling something. She hangs up twice.

The third time she lets you talk, and then she doesn't say anything, and then it's a seven and a half.`, { do: () => { delete S.kidout; }, why: 'It\'s a seven and a half', fact: 'You sent {acad1} boots in his own size', rx: /boots|send|buy/i }]
]);
SCN('tg_r6', { n: 'Who told them?', k: 'drama', who: '', bg: 'dressing', w: 'Eight chairs in a circle', c: () => stg() > 2 && !S.moled }, () => `It was in the paper. The line-up, two days early. Not nearly right. *Right.* It's the third time.

[{coach}] "It's one of you," says {coach}. He isn't even angry. He puts his phone in a bucket, and he pushes the bucket into the middle. "I'm going to have a coffee. I'd like a name."

${S.mole ? 'You\'ve known since the bonus sheet that somebody in here talks.' : 'Nobody looks at anybody.'} Next to the door there's a young man from the media department, and he's gone the colour of a candle.`, [
  [`Tell each of them a different line-up`, { team: 3, aura: 3 }, 0, `It takes you till Thursday. Eight people, eight elevens. You've got them written on your arm.

On Friday it's in the paper: a left back who's been in Portugal since Monday. You only told that one to one person. It's the candle. He's got a sister at the paper. He's twenty-three, and he can't look up.`, { do: () => { S.moled = 1; delete S.mole; trust('gaffer', 9, 'You found the leak'); tgUp('men', .3); }, why: 'A left back who\'s been in Portugal since Monday', fact: 'You found the man who leaked the line-ups by telling eight people eight different teams', rx: /different|trap|trick|test/i }],
  [`"It wasn't any of us. Look at the door."`, { team: 5 }, 0, `Everybody looks at the door. The candle goes out. He just *leaves*, he doesn't even take his jacket.

You were right. You also said it in front of everybody. {Pal} gives him his jacket, two days later, in a car park. He says that he cried.`, { do: () => { S.moled = 1; delete S.mole; trust('gaffer', 5, 'You pointed at the door'); bump('mor', -2); }, why: 'He didn\'t even take his jacket', rx: /door|not us|him|media/i }],
  [`Put your own phone in the bucket`, { team: 6 }, 0, `It goes *clonk*. Then another one. By the time {coach}'s back there's twenty-five phones in there, and they're all buzzing, and it sounds like a hive.

They stay in there till Saturday. You win. It might not be the phones. They go in the bucket every week now, just in case.`, { do: () => { S.moled = 1; trust('gaffer', 4, 'Your phone went in first'); aud('online', -3, 'You vanished for two days'); }, why: 'It sounds like a hive', fact: 'The whole squad puts its phones in a bucket before matches. Yours went in first', rx: /phone|bucket|mine/i }]
]);
SCF('tg_g1', { n: 'One more plate', k: 'mates', who: '', bg: 'boxing', w: 'The gym, mirrors on three sides' }, `[{pal2}] "I'm not saying you're weak," says {pal2}. "I'm saying that I've got an aunt."

There's a bar on the rack. There's a lot on it. There's more on it than there was when you came in, and he's whistling. {Fitc1} the fitness coach's got his back turned, and you can tell from his shoulders that he's listening.`, () => [
  [`Lift it`, { fit: -4 }, 0, () => S.dl ? `It doesn't move. It doesn't move. Something in your ear goes *pop*. It moves.

You hold it up there for as long as it takes to say, in full, "Tell your aunt." Then you drop it, and a man in the office below rings the police.` : `It goes up as far as your chest, and it likes it there. It stays.

You lie under it. "Take your time," says {pal2}. He's filming it. It takes both of them to get it off you, and the aunt's seen it by lunch. She's sent an arm.`, { do: () => { S.dl = chance(clamp((S.p.a.phy - 40) / 55, .12, .9)) ? 1 : 0; tgUp('phy', S.dl ? .35 : .2); bump('team', S.dl ? 4 : 5); }, why: () => S.dl ? '"Tell your aunt"' : 'She sent an arm', rx: /lift|do it|yes|bar/i }],
  [`"Your aunt can have it. I'm doing legs."`, { fit: -2, team: 2 }, 0, `[{fitc1}] "*Thank* you," says {fitc1}, to the ceiling.

He gives you a thing with a rope and a sledge. It hasn't got any mirrors near it. Nobody films it. On Saturday, in the eighty-eighth minute, you get to a ball that isn't yours.`, { do: () => tgUp('pac', .25), why: 'You get to a ball that isn\'t yours', rx: /legs|no|aunt|run/i }]
]);
SCN('tg_g2', { n: 'Ten to seven', k: 'mates', who: '', bg: 'boxing', w: 'Dark outside. One light on' }, `You thought you'd be the first.

There's a bike going. {Fitc1}'s on it. He's sixty-one. He's got a towel round his neck and a picture on the handlebars, and he takes it down when he sees you, but not fast enough. It's a hospital picture. It's an X-ray of a hip.

[{fitc1}] "They want to give me a new one," says {fitc1}. "I said after the season." He's been saying it for four seasons.`, [
  [`Get on the bike next to him`, { fit: 5 }, 0, `You don't talk. It's forty minutes. He beats you. He beats you on *one hip*.

[{fitc1}] "Tomorrow?" he says.`, { do: () => { tgUp('phy', .15); tgUp('men', .15); S.hip = 1; }, why: 'He beat you on one hip', fact: 'You ride the bike at ten to seven with {fitc1}, who needs a new hip and won\'t get one', rx: /bike|ride|next to|join/i }],
  [`"Have it done. I'll drive you."`, { mor: 4 }, 0, `[{fitc1}] "Who'd shout at you?" he says.

"You can shout from the *bed*." He goes on pedalling. He goes on for a good minute. Then you see him look at the picture again, upside down, on the floor.

He has it done in the winter. He shouts from the bed. He's got a nurse holding the phone.`, { do: () => { S.hip = 2; bump('team', 3); }, why: 'He shouts from the bed', fact: 'You talked {fitc1} into getting his hip done. He shouted at training from the hospital bed, by phone', rx: /done|drive|operat|hospital/i }]
], 0);
SCN('tg_g3', { n: 'The mirror', k: 'mates', who: '', bg: 'boxing', w: 'Four in the afternoon', c: () => S.fame > 40 }, `There's a film crew in the gym. It's for the club channel, or a drink, or both. They want you on the ropes with your top off, and they've got a man with a *spray bottle*. It's sweat. It comes in a bottle.

Behind him eleven people have stopped pretending to do weights.`, [
  [`"I'll make my own. Give me ten minutes."`, { aura: 5, fit: -3 }, 0, `It takes six. You go at those ropes until the man with the bottle puts it away in his bag.

The take they use is the one where you're bent over with your hands on your knees and a string of spit hanging off your chin. It's the best advert they've ever had. Your mother hates it.`, { do: () => { tgUp('phy', .15); aud('brand', 6, 'The gym film'); aud('casual', 3); }, why: 'Your mother hates it', rx: /own|real|ten minutes|sweat/i }],
  [`Spray {pal} with it`, { team: 7 }, 0, `He had it coming. It's his turn next, and then it's everybody's. The floor's like an ice rink. The drink people are under a table.

They use all of it. They don't show the drink once.`, { do: () => aud('online', 8, 'The spray bottle'), why: 'The drink people were under a table', rx: /spray|pal|throw/i }]
], 0);
SCN('tg_v1', { n: 'Eleven times', k: 'drama', who: '', bg: 'classroom', w: 'The video room, curtains shut' }, () => `It's four seconds long. You lose the ball. That's allowed. And then you *walk*.

{Ana1} the analyst plays it again. He's got a little red pen, and he draws a circle round you, walking. He draws an arrow to the man you should've been running after. That man's in the penalty area now. He's got time to do his hair.

Again. There's a clock up in the corner. Eight times. Nine. The whole squad's in here. Nobody eats a crisp.`, [
  [`"That's not tired. That's lazy. That's on me."`, { mgr: 7, team: 4 }, 0, `{Ana1}'s got his finger on the button. He takes it off.

[{coach}] "Lights," says {coach}. That's it. That's the whole meeting. In the corridor somebody hits you on the back of the head, quite hard, and it's *nice*.`, { do: () => tgUp('men', .3), why: 'That was the whole meeting', fact: 'You said "that\'s lazy, that\'s on me" about your own clip, in front of everybody', rx: /lazy|on me|my fault|sorry|mine/i }],
  [`"Play the bit before. Where I'd run that forty times."`, { aura: 3 }, 0, () => S.p.fit < 60 || chance(.5) ? `{Ana1} does. He's got it all, he's got *everything*. Forty-one. He counts them out loud, he can't help it, he loves numbers.

[{coach}] "Forty-one," says {coach}. He looks at you, and he looks at {fitc1}. "Then it's *our* fault." You train for an hour less on Thursday.` : `{Ana1} does. It's twenty-two. He says it very quietly. He's sorry about it.

[{coach}] "Twenty-two," says {coach}. "It *felt* like forty, I'm sure."`, { do: () => tgUp('phy', .1), why: 'He counted them out loud', rx: /before|forty|play the|ran/i }],
  [`Laugh`, { mgr: -9, team: -3 }, 0, `It just comes out. It's the circle. It's got a little hat on it.

Nobody else laughs. He plays it eleven times. Then he plays it eleven times more, and for the second eleven everybody else is allowed to go.`, { do: () => trust('gaffer', -5, 'You laughed'), why: 'Then he played it eleven times more', rx: /laugh|smile|joke/i }]
], 0);
SCF('tg_v2', { n: 'His left shoulder', k: 'mates', who: '', bg: 'classroom', w: 'Late. Just you, a screen, and somebody\'s crisps', c: () => !!nextFixtures(1)[0] }, () => `[{ana1}] "I'm not supposed to have a favourite," says {ana1}. "But look at *this*."

It's ${opN()}. It's their full back. He's done nothing. He's just standing there. {Ana1}'s nearly off his chair.

[{ana1}] "He drops his left shoulder. *Every time.* Before he's even decided. I've got nineteen of them." He's got them on a spreadsheet. He's got them in colours. It's half past eight, and there's four empty cups. Nobody's asked him to do this. "It isn't in the report. They said it's too small."`, () => [
  [`Watch all nineteen`, { mor: 1 }, 0, `It's gone ten when you leave. You see left shoulders on the metro. You see them when you shut your eyes.`, { do: () => { tgUp('men', .25); S.shl = prNow(); later('tg_shl', 1); }, why: 'You see them when you shut your eyes', fact: '{ana1} the analyst showed you a full back who drops his left shoulder', rx: /watch|all|show|yes/i }],
  [`"You should be the one telling {coach}."`, { team: 2 }, 0, `[{ana1}] "I'm on a year's contract," he says. "I'm on a *chair*."

You take the laptop, and you take him, by the sleeve. {Coach}'s got his coat on. He watches three of them, standing up. He watches the other sixteen sitting down.

{Ana1}'s in the front row on Friday. They've given him a *pointer*.`, { do: () => { S.anap = 1; trust('gaffer', 4, 'You brought him the analyst'); tgUp('men', .15); }, why: 'They\'ve given him a pointer', fact: 'You dragged {ana1} the analyst into the coach\'s office by the sleeve. He\'s in the front row now', rx: /coach|tell|you should|show him/i }]
]);
SCN('tg_shl', { n: 'Nineteen and one', k: 'mates', nx: 1, who: '', bg: 'classroom', w: 'Monday. The light\'s on', c: () => !!S.shl }, () => { const m = S.sm[0], g = m?.g || m?.as || m?.a1; return g ? `He's there before you. He's got it up on the big screen, frozen.

It's the shoulder. It's going down. And there's you, and you're already *gone*, you've gone before he's moved, and it looks like magic. There's sixty thousand people who think that it's magic.

[{ana1}] "Twenty," says {ana1}. He can hardly speak.` : `He's there before you. He's got it up on the big screen, frozen.

The shoulder goes down, and you go. And the ball bobbles. It hits a bit of grass, and it's gone.

[{ana1}] "You *saw* it, though," says {ana1}. "You saw it. That's not in any of the numbers."`; }, [
  [`"Who's next?"`, { mgr: 2, mor: 4 }, 0, `He's been waiting for somebody to say that since he was eleven. He's got a folder. It's called WHO'S NEXT.`, { do: () => { delete S.shl; tgUp('men', .25); }, why: 'The folder\'s called WHO\'S NEXT', rx: /next|who|more/i }],
  [`Give him your shirt from it`, { team: 3, mor: 5 }, 0, `He puts it on over his jumper. He's wearing it when he goes home, and when he comes back, and on Wednesday somebody's got to have a word.`, { do: () => { delete S.shl; }, why: 'He wore it till Wednesday', rx: /shirt|give/i }]
]);
SCN('tg_p1', { n: 'Face down', k: 'mates', who: '', bg: 'physio', w: 'The table by the window' }, `There's a hole in the table for your face. All you can see is the floor, and shoes.

You get to know people by their shoes. White clogs: {doc1}. Brown ones with a split: {kit}. Then there's a pair that you *don't* know, very shiny. They stop right by your head, and they think that you're asleep.

"…not in January," say the shoes. "He'll be told in the summer. Nobody say anything."`, [
  [`Snore`, {}, 0, `It's a really good snore. It's got a whistle in it.

"…the left side, then," say the shoes, "if the medical's all right." They go. You lie there with your legs all warm. You don't know who *he* is. You go through the whole squad, one at a time, and you do it again, and you're in it both times.`, { do: () => { bump('fit', 9); kn('shoe', 'You heard two men in shiny shoes say that somebody goes in the summer', { st: 0, n: 1, r: .1, h: 14 }); }, why: 'You\'re in it both times', fact: 'You heard shiny shoes by the treatment table say that somebody will be told in the summer', rx: /snore|sleep|listen|quiet/i }],
  [`"Told *what*?"`, { aura: 3 }, 0, `The shoes jump. They really do, both of them, three centimetres.

"The… *catering*," say the shoes. They go off very fast. {Doc1}'s hands haven't stopped. "It isn't you," says {doc1}, somewhere above. "And I never said that. Breathe out."`, { do: () => { bump('fit', 9); aud('boss', -2, 'You made the shoes jump'); }, why: '"It isn\'t you. And I never said that"', rx: /what|told|who|say/i }],
  [`Sleep. Really sleep`, { fit: 16, mor: 3 }, 0, `When you wake up it's dark, and there's a blanket, and there's a note stuck to your forehead. *TURN OFF THE LIGHT.* Everybody signed it.`, { why: 'Everybody signed it', rx: /sleep|rest|nothing/i }]
], 0);
SCN('tg_p2', { n: 'Cold', k: 'mates', who: '', bg: 'physio', w: 'Six degrees. Up to the neck' }, `Eight minutes. It's a steel tub with a clock over it, and the clock's been broken since the spring, so somebody has to count.

The one in the other tub's {riv}. You want the same shirt. You've known each other for months, and you've never been alone in a room. Now you're both naked to the waist and blue.

One minute.`, [
  [`"What would you do, if it was you? If you were {coach}?"`, { team: 3 }, 0, `He thinks about it till minute four. His teeth are going.

"I'd play *me*," says {riv}. "And I'd bring you on at sixty, and I'd be scared to death the whole time." He starts to laugh, and it hurts, so then you both do.

You get out at eleven minutes. Neither of you'd wanted to be first.`, { do: () => { bump('fit', 11); S.rvr = (S.rvr || 0) + 1; }, why: 'Neither of you wanted to be first', fact: 'You and {riv} sat in ice for eleven minutes because nobody wanted to get out first', rx: /what would|coach|if|ask/i }],
  [`Say nothing. Don't get out first`, { fit: 12, aura: 3 }, 0, `Eight minutes. Ten. Fourteen. You can't feel your own name.

{Doc1} comes in with a clipboard, looks at the two of you, and pulls out both plugs.`, { do: () => { if (chance(.2)) bump('fit', -8); tgUp('men', .1); }, why: '{doc1} pulled out both plugs', rx: /nothing|stay|first|silent/i }]
], 0);
SCN('tg_c1', { n: 'Not on the list', k: 'mates', who: '', bg: 'dinner', w: 'The canteen, a quarter past one' }, `It's chicken. It's always chicken. It's been weighed. There's a card next to it with your name on it, and a number of grams.

{Cook1} looks left. She looks right. Then her hand comes up from under the counter with a bowl in it, with a plate over the top, and she pushes it across as if it was a gun.

It's {dear}. It's what your mother makes. It *smells* like it. "I rang her," says {cook1}. "She's very strict."`, [
  [`Eat it in the store cupboard`, { mor: 10, fit: -2 }, 0, `You're sitting on a sack of rice, in the dark, with a spoon. The door opens.

It's {fitc1}. He looks at you. He looks at the bowl. He comes in, and shuts the door behind him, and gets a spoon out of his sock.`, { do: () => { S.ckr = 1; if (ch('mom')) trust('mom', 3, 'The cook rang her'); }, why: 'He had a spoon in his sock', fact: '{cook1} the cook rang your mother for the recipe. You ate it in the store cupboard with {fitc1}', rx: /eat|cupboard|hide|yes/i }],
  [`"Make it for everybody."`, { team: 8, mor: 4 }, 0, `It takes her till Thursday to get it past {doc1}. They do it with *steamed* something.

It's still good. Twenty-five men with a hundred and forty countries' worth of grandmothers have an argument about what goes in it. It's the loudest lunch there's ever been. It's every second Thursday now, and it's somebody else's mother each time.`, { do: () => { S.ckr = 2; aud('boss', 2); }, why: 'It\'s somebody else\'s mother each time', fact: 'Every second Thursday the canteen cooks a dish from somebody\'s mother. It started with yours', rx: /everybody|all|team|share/i }]
], 0);
SCN('tg_c2', { n: 'Table six', k: 'drama', who: '', bg: 'dinner', w: 'One tray, eight tables' }, () => `It's the longest walk in football. It's nine metres, with a tray.

By the window: the ones with the medals. In the middle: the Spanish speakers, the French speakers, the ones with children. Table six, by the bins, is for the ones who've just come, and the ones who are just going.

${stg() < 3 ? 'There\'s one chair free by the window. *One.* It\'s got a jacket on it.' : 'There\'s a new one on table six. He\'s been here for nine days. He\'s reading the back of a yoghurt.'}`, [
  [() => stg() < 3 ? `Move the jacket` : `Sit down opposite the yoghurt`, {}, 0, () => stg() < 3 ? S.dl ? `You put it on the back of the chair, very gently, and you sit down on it.

There's a fork that's stopped in the air. Then its owner moves the bread twenty centimetres to the left, so that you can reach.` : `"That's taken," says the jacket's owner. He's nice about it. That's the bad part.

You walk nine metres back. It's a different nine metres.` : `[{pal3}] "It's got cultures in it," he'd been reading. He looks up at you as if you'd come to arrest him.

He doesn't say much. He eats like somebody's timing it. When you get up, he gets up too. "Tomorrow?" he says. He's got the yoghurt lid in his hand. He's folded it into a boat.`.replace(/^\[[^\]]*\] /, ''), { do: () => { S.dl = chance(clamp(.3 + S.rel.team / 160, .2, .85)) ? 1 : 0; if (stg() < 3) { bump('team', S.dl ? 7 : -3); bump('aura', S.dl ? 3 : 0); } else bump('team', 8); }, why: () => stg() < 3 ? S.dl ? 'He moved the bread' : 'It\'s a different nine metres' : 'He\'d folded the lid into a boat', rx: /sit|jacket|window|opposite|move/i }],
  [`Pull two tables together`, { team: 6, aura: 2 }, 0, `It makes a noise like a ship. Everybody's looking. You go back for another one.

By the third one people are helping. There's one table now, and it goes round a corner. {Coach} comes in for his soup. He stands there with his tray, and he hasn't got anywhere to sit where he can't hear anybody.

It lasts three weeks. Then somebody moves one back.`, { do: () => trust('gaffer', 2, 'One table'), why: 'It lasted three weeks', fact: 'You pushed all the canteen tables together. It lasted three weeks', rx: /table|together|push|pull/i }],
  [`Take it out to the car`, { mor: -2 }, 0, `It's nice in the car. It's quiet. You've got the seat right back.

There's three other people in three other cars. You don't wave.`, { why: 'You don\'t wave', rx: /car|alone|leave|out/i }]
], 0);
SCN('tg_c3', { n: 'Somebody\'s phone', k: 'drama', who: '', bg: 'dinner', w: 'Coffee, five to two', c: () => !!stoN(18) }, () => `It goes quiet from the left to the right, like somebody turning down a radio.

They've all seen it. *{pq}.* It's on nine phones, and they've all turned them face down at the same time, and that's *worse*.

{Pal2}'s stirring a coffee that hasn't got anything in it.`, [
  [`"Come on, then. Read it out."`, { team: 6, aura: 4 }, 0, `Nobody wants to. Then {pal} stands up on a chair. He does it in a voice. He does the *comments*. He does a woman from Leeds, and she's magnificent.

By the end {doc1}'s crying into a napkin. Whatever it was, it's smaller. It's about the size of a joke.`, { do: () => { if (S.storm) S.storm.h = Math.max(4, S.storm.h - 12); }, why: 'It\'s about the size of a joke', rx: /read|come on|out loud|laugh/i }],
  [`"It's shit, and I'm sorry you've got to answer for it."`, { team: 9 }, 0, `It's what they were waiting for. Somebody pushes the sugar over. "They asked me about it for ten minutes," says {pal2}. "I said that you snore."`, { do: () => { if (S.storm) S.storm.h = Math.max(4, S.storm.h - 8); trust('gaffer', 2, 'You said sorry to them'); }, why: '"I said that you snore"', rx: /sorry|shit|my fault|apolog/i }],
  [`"What are you all looking at?"`, { aura: 3, team: -8 }, 0, `At their coffee. They're all looking at their coffee. They look at it until you've gone.`, { why: 'They looked at it until you\'d gone', rx: /what|looking|fuck|problem/i }]
], 0);
const tgSt = () => S.sm.filter(m => m.h === S.club || m.a === S.club).slice(0, 5).filter(m => m.st === 'start').length;
SCF('tg_d1', { n: 'Come', k: 'drama', who: 'gaffer', bg: 'backroom', w: 'His door. You knock twice' }, () => fresh1('tgd', [`[{coach}] "Come," he says. Not *in*. Just "come".

He's got his shoes off. There's a hole in one of the socks. He sees you see it. There's a plant on the window sill, and it's been dying since you got here.

[{coach}] "If it's about the parking, no," says {coach}.`, `He's on the phone. He points at the chair. He says "yes" eleven times in three languages, and he puts the phone down as if it was hot.

[{coach}] "My barber," says {coach}. "He thinks you should shoot more." He rubs his eyes. "What do *you* want?"`, `The light's off. He's in there, though. He's got a match on without the sound, and you can see it going on in his glasses.

[{coach}] "Shut the door," says {coach}. "You're letting the noise in."`]), () => [
  tgSt() < 3 && !S.p.inj ? [`"Why aren't I playing?"`, {}, 0, () => { const g = S.rel.mgr, d = depth().riv ? ovr() - depth().riv.o : 1; return g < 35 ? `[{coach}] "Because I don't trust you," says {coach}. It's not nasty. He says it like the time. "I'd *like* to. You could help me with that."

He holds up fingers. Be early. Track back. Don't tell your phone things. "It's three," he says. "It isn't thirty."` : d < -1 ? `He turns the screen round. It's you and {riv}, side by side, in numbers. You look for one that's green on your side. You find it. It's the one for *shirt number*.

[{coach}] "When there's four of them," says {coach}, "I won't need you to knock."` : `[{coach}] "Because he's played well," says {coach}, "and you've played well, and I've got one shirt." He looks tired. "Do you know what I say to him, when he comes in here? I say *you*. I say *have you seen how he trains*."

It's Saturday that he tells the press he's got two number ones. It's Tuesday that you start.`; }, { do: () => { const g = S.rel.mgr; trust('gaffer', g < 35 ? 3 : 4, 'You knocked and you asked'); tgUp('men', .1); S.prom2 = { at: prNow(), s: S.sm.length }; }, why: 'You knocked and you asked', rx: /why|playing|start|bench|minutes/i }] : [`"What do you want me to be better at?"`, { mgr: 4 }, 0, () => { const a = Object.entries(S.p.a).sort((x, y) => x[1] - y[1])[0][0], N = (S.p.pos === 'GK' ? GKN : ATTN)[a].toLowerCase(); return `He doesn't even have to think. That's a bit rude.

[{coach}] "${cap1(N)}," says {coach}. He draws it on the back of a gas bill. It's twenty minutes, every day, after everybody's gone. "Don't tell them it was me," he says. "They'll all want one."`; }, { do: () => { const a = Object.entries(S.p.a).sort((x, y) => x[1] - y[1])[0][0]; tgUp(a, .5); }, why: 'He drew it on the back of a gas bill', rx: /better|improve|want me|learn|work on/i }],
  !S.pkt && S.p.pos !== 'GK' && stg() > 2 ? [`"I want the penalties."`, { aura: 2 }, 0, () => S.dl ? `[{coach}] "Who takes them now?" says {coach}, though he knows.

He gives you a ball. He walks you out there in his socks. It's raining. "One," he says. He stands in the goal himself, with his glasses on, and doesn't move, and looks you right in the eye.

You put it in. He picks it out of the net, and throws it to you, and that's how it's decided.` : `[{coach}] "So does he," says {coach}, "and he hasn't missed since a year last March." He writes your name on a yellow note. He sticks it *under* the other yellow notes.`, { do: () => { S.dl = chance(clamp(.2 + slBonus() * 2 + (S.rel.mgr - 45) / 90 + (S.p.a.sho - 74) / 60, .05, .85)) ? 1 : 0; if (S.dl) S.pkt = S.club; }, why: () => S.dl ? 'In his socks, in the rain' : 'Under the other yellow notes', fact: () => S.dl ? '{coach} gave you the penalties. He stood in goal himself, in his socks' : 0, rx: /penalt/i }] : [`"Who's the plant?"`, { mor: 2, mgr: 3 }, 0, `[{coach}] "It was my wife's," says {coach}. "She gave it to me when I got my first job. She said, *when it dies, come home*." He looks at it. "I give it coffee."

You bring it back a proper pot on Thursday. You don't say anything about it. Neither does he. It's got one new leaf, and he's turned that side to the door.`.replace("It was my wife's", 'It was a present').replace('She gave it to me when I got my first job. She said, *when it dies, come home*.', 'From my first job. The groundsman there gave it to me. He said, *when it dies, stop*.'), { do: () => trust('gaffer', 5, 'You bought the plant a pot'), why: 'He\'s turned that side to the door', fact: '{coach}\'s got a dying plant from his first job. You bought it a pot', rx: /plant|how are you|okay/i }],
  S.p.fit < 72 ? [`"I'm tired. Leave me out on Saturday."`, { fit: 9 }, 0, `He puts his pen down. He looks at you as if you'd said it in another language.

[{coach}] "Do you know how many of them tell me that?" says {coach}. "None. They tell me *after*. On a stretcher." He rubs your name off the board with his thumb. "Go home. Don't be clever. Sleep."`, { do: () => { dyBench(1); trust('gaffer', 3, 'You told him before the stretcher'); }, why: 'They tell him after, on a stretcher', fact: 'You told {coach} that you were tired, and he took you off the board with his thumb', rx: /tired|rest|leave me out|off/i }] : [`"Nothing. I wanted to say thanks."`, { mgr: 3 }, 0, `He waits for the rest of it. There isn't a rest of it.

[{coach}] "Are you *leaving*?" says {coach}.`, { do: () => trust('gaffer', 3, 'You came in to say thanks'), why: '"Are you *leaving*?"', rx: /thank|nothing|hello/i }]
]);
SCF('tg_k1', { n: 'Under elevens', k: 'mates', who: '', bg: 'court', w: 'The small pitch behind the big one' }, () => `There's about thirty of them, and they come at you like water.

Six of them are wearing your number. There's one who isn't. He's standing on his own by the post with his arms crossed. He's got {pal}'s.

"Pal's better than you," he says. He's about nine. He's got a tooth missing.`.replace(/Pal's better/, tf('{pal}\'s better')), () => [
  [`"One against one. First to three."`, { mor: 7 }, 0, () => S.dl ? `You let him have the first. He sees that you let him, and he's *furious*. So you don't let him have the second.

Three-two. To you. He kicks the post. He comes back and holds out his hand, very stiff, like a businessman. "He's still better," he says.` : `He goes left. You go right. He's through your legs, and he's *gone*, and there's twenty-nine children on the floor.

Three-two. To him. His dad's got it all on his phone. It's got nineteen million.`, { do: () => { S.dl = chance(.6) ? 1 : 0; aud('casual', S.dl ? 4 : 11, S.dl ? 'You played a nine-year-old and won' : 'A nine-year-old put it through your legs'); if (!S.dl) aud('online', 9, 'A nine-year-old put it through your legs'); }, why: () => S.dl ? 'He held out his hand, like a businessman' : 'It\'s got nineteen million', fact: () => S.dl ? 0 : 'A nine-year-old with a missing tooth beat you three-two behind the big pitch', rx: /one against|play|three|bet/i }],
  [`Get {pal} on the phone. "Tell him."`, { team: 4, mor: 4 }, 0, `[{pal}] "Who's this?" says {pal}. "Oh. *You.* I've heard about you." The boy's mouth's open. You can see the gap. "Listen. He's better than me at one thing. I'm not going to say what, he's standing next to you, he'll be unbearable."

The boy looks up at you with completely different eyes.`, { do: () => { if (ch('pal')) trust('pal', 4, 'You rang him from the kids\' pitch'); aud('casual', 4); }, why: 'He looked at you with different eyes', rx: /phone|call|ring|tell/i }]
]);
SCF('tg_k2', { n: 'A car for his dad', k: 'drama', who: '', bg: 'carpark', w: 'The academy gate, after school' }, `{Acad}'s waiting by your car. He's seventeen. He's the best one they've got, and everybody's told him so, and he's stopped sleeping.

[{acad1}] "There's a man," says {acad1}. "He says I don't need to tell the club. He says I just sign, and he'll sort out my dad. My dad's not had work since…" He looks at his shoes. "It's a *car*. It's outside our house. It's got a ribbon on it."`, () => [
  [`"Get in. We're giving it back."`, { aura: 3 }, 0, `It's a silver one. It *has* got a ribbon on it. His dad's standing next to it with the keys in his hand, and he can't look at any of you.

You drive it back yourself. You park it across the man's gate, sideways, and you put the keys through the letter box. ${stg() > 2 ? 'On Monday there\'s a job going in the kit room. {Kit} says he\'s *always* needed somebody.' : 'It\'s a long walk home, the three of you. His dad talks about football the whole way.'}`, { do: () => { S.kidw = (S.kidw || 0) + 1; aud('boss', 5, 'You gave back the car'); act('kidcar', 'You gave back a car that an agent had given a kid\'s father', { quiet: 1 }); }, why: 'Sideways, across the man\'s gate', fact: 'An agent gave {acad1}\'s father a car to get his signature. You drove it back and parked it across the man\'s gate', rx: /back|return|get in|no/i }],
  [`"What's your dad want?"`, { mor: 2 }, 0, `Nobody's asked him that. He really thinks about it.

[{acad1}] "To drive me to training," he says. "Himself."

You know about cars. You find one. It's nineteen years old, and it's green, and there's no ribbon. He drives it like it's made of glass. They're the first ones there every morning.`, { do: () => { S.kidw = (S.kidw || 0) + 1; S.cash = Math.max(0, S.cash - 2400); }, why: 'They\'re the first ones there every morning', fact: 'You bought {acad1}\'s father an old green car so that he could drive him to training', rx: /dad|father|what does|want/i }],
  [() => ch('agent') ? `"Ring {agent}. I'll vouch for you."` : `"Read it before you sign it."`, {}, 0, () => ch('agent') ? `[{agent}] "How old?" says {agent}. "Is he any good? I'm joking. How old?"

{Agent} sends a lawyer round to the house, for nothing. The man with the ribbon's gone by six. "He'll remember that," says {agent}. "In four years. When he's worth sixty million." You both let that sit there for a bit.` : `He'd never thought that you could. You sit on the bonnet and you read it together. It's nine pages. On page seven there's a number, and it's *thirty-five per cent*, until he's thirty.

[{acad1}] "Of *what*?" says {acad1}. "Of you," you say.`, { do: () => { S.kidw = (S.kidw || 0) + 1; if (ch('agent')) trust('agent', 5, 'You sent them the kid'); }, why: () => ch('agent') ? '"When he\'s worth sixty million"' : '"Of *you*"', rx: /agent|read|vouch|lawyer|sign/i }]
]);
SCN('tg_k3', { n: 'What did you have to give up?', k: 'mates', who: '', bg: 'classroom', w: 'The academy classroom, thirty plastic chairs', c: () => stg() > 2 }, `They do it once a term. Somebody from the first team comes, and says *work hard*, and signs things.

There's a girl at the back with her hand up. She's had it up for ages. She's got a plaster on her chin.

"What did you have to give up?" she says. "They always say you've got to give things up. They never say *what*."

The teacher starts to say something. You shake your head.`, [
  [`Tell her. All of it`, { mor: 3 }, 0, `You'd thought it'd be a short list.

The birthdays. A friend, a real one. You don't know when, it wasn't one day. Being bored. Being *bad* at something, with nobody watching. Your mother's face, in between, all the years in between, when it changed and you weren't there.

It's really quiet. The girl's writing it down. She puts a line under it, and she looks at it.

"OK," she says.`, { do: () => { aud('casual', 6, 'What you told the kids'); tgUp('men', .2); }, why: '"OK," she says', fact: 'A girl at the academy asked what you had to give up, and you told her all of it', rx: /tell|all|truth|honest/i }],
  [`"What are *you* giving up?"`, { mor: 4 }, 0, `"Tuesdays," she says at once. "And crisps. And my brother says *him*, but he's joking." She thinks. "He's sort of joking."

She plays on Saturday mornings on the small pitch. You didn't mean to go and look. You've been twice.`, { do: () => { S.kidw = (S.kidw || 0) + 1; }, why: 'He\'s sort of joking', fact: 'There\'s a girl at the academy with a plaster on her chin who gave up Tuesdays. You go and watch her sometimes', rx: /you|giving up|ask/i }],
  [`"Nothing. I'd have paid them."`, { aura: 3, fans: 2 }, 0, `They all laugh. She doesn't. She looks at you for a bit longer, and then she writes something down, and you can see from here that it isn't what you said.`, { why: 'It isn\'t what you said', rx: /nothing|paid|worth/i }]
], 0);
DAYH.push((d, q) => { if (S.sl && !q && dkind(d) === 'train') slStep(); });
