// Road to GOAT: football without you in it. Coaches lose their jobs, knees give way, a kid from nowhere scores four, somebody buys somebody.
// It all happens in the same world you play in: whoever is out is out of the side, whoever is sacked is gone, and the kid is really that good.
Object.assign(NPS, { ownr: ['Owns the club', 'm', ['da2', 'co3', 'co4', 'co1']], asst: ['Assistant coach', 'm', ['co1', 'co4', 'co3']] });
Object.assign(TK, { ownr: () => npc('ownr').n, ownr1: () => np1('ownr'), asst: () => npc('asst').n, asst1: () => np1('asst'), nem: () => S.nem?.n || 'him', nem1: () => S.nem ? sn(S.nem.n) : 'him', nemc: () => S.nem ? clubOfP(S.nem.k) || S.nem.c : 'the other lot', wco: () => S.wco?.out ? sn(S.wco.out) : 'the old coach', wcn: () => sn(S.mgr.n) });

// S.wv = [{ y, s, k kind, h one line, t the rest, c club, p player, b big }], the newest first
const nwl = n => thW(n);
function wv(k, h, o = {}) { S.wv = [{ y: S.y, s: S.s, k, h: vTok(h), t: o.t ? vTok(o.t) : '', c: o.c || '', p: o.p || '', b: o.b ? 1 : 0 }, ...(S.wv || [])].slice(0, 44); if (SK.on) return; if (o.b) paper(h, o.t || '', { o: outOf(o.y === 't' ? 'tab' : 'qual') }); else if (o.tw) chirp(o.tw[0], o.tw[1], h + (o.t && o.t.length < 120 ? ' ' + o.t : '')); }
const wvBig = () => Object.keys(S.lg).filter(k => DATA.leagues[k].q > .78 || k === lgOf(S.club)), wvSaid = (k, x, n) => (S.wv || []).some(z => z.k === k && (!x || z.c === x || z.p === x) && prNow() - (z.y * 90 + z.s) < n);
// How far below (or above) where a club ought to be: places in the table.
const wvGap = c => { const k = lgOf(c); if (!k || !S.tb[k]?.[c] || S.tb[k][c][0] < 7) return 0; return rank(S.tb[k]).indexOf(c) - S.lg[k].slice().sort((a, b) => R(b) - R(a)).indexOf(c); };
const wvLast = n => S.sm.filter(m => (m.h === S.club || m.a === S.club) && m.y !== undefined ? m.y === S.y : m.h === S.club || m.a === S.club).slice(0, n), wvPts = (c, k = lgOf(c)) => S.tb[k][c][6];
const WVE = {
  sack() {
    const l = []; for (const k of wvBig()) for (const c of S.lg[k]) { if (c === S.club || S.cgs?.some(g => g.c === c && g.y === S.y)) continue; const g = wvGap(c); if (g > 4) l.push([c, g]); } if (!l.length) return 0; const [c, g] = l.sort((a, b) => b[1] - a[1])[ri(0, Math.min(2, l.length - 1))], out = coachOf(c), at = rank(S.tb[lgOf(c)]).indexOf(c) + 1, n = coachNew(c, { sk: 1 });
    wv('sack', `${c} part with ${sn(out)}`, { c, b: R(c) > 80, t: `${ord(at)} in the table, ${g} places below where they thought they'd be. ${n} takes training tomorrow. ${pick(['He\'s asked for a whiteboard.', 'He\'s got a contract till the summer, and an option on his nerves.', 'The players found out from their phones.', 'The statement thanked everybody and was four lines long.'])}` }); return 1;
  },
  inj() {
    const l = S.st.filter(x => x.c && x.o > 81 && x.c !== S.club && !out4(x.k) && !(S.inj?.[x.k])); if (!l.length) return 0; const x = pick(l.sort((a, b) => b.o - a.o).slice(0, 40)), n = ri(3, 11); (S.inj = S.inj || {})[x.k] = S.y * 100 + S.s + n; if (MV) PC.delete(x.k); wv('inj', `${x.n} is out for about ${nwl(n)} matches`, { c: x.c, p: x.k, tw: ['Mixed Zone', 'mixedzone'], t: `${x.c} have to do it without him.` }); return 1;
  },
  injm() {
    const D = squadOf(S.club).filter(p => !out4(p.k) && p.pos !== 'GK').slice(0, 13); if (D.length < 9 || squadOf(S.club).filter(p => out4(p.k)).length > 2) return 0; const p = pick(D), n = ri(2, 7); (S.inj = S.inj || {})[p.k] = S.y * 100 + S.s + n; const same = p.pos === S.p.pos; wv('inj', `${p.n} is out for about ${nwl(n)} matches`, { c: S.club, p: p.k, tw: ['Mixed Zone', 'mixedzone'], t: same ? `That's your position. Somebody has to play there.` : `${S.club} have to move people around.` }); if (same && !SK.on && ch('pal')) msg('pal', pick([`you've seen it. don't smile in training. he's in the gym and he can see the pitch`, `your shirt this week I think. be normal about it`])); return 1;
  },
  kid() {
    if (S.y * 90 + S.s - (S.wkd || -99) < 16) return 0; const l = []; for (const k of Object.keys(S.lg)) for (const c of S.lg[k]) if (R(c) > 68 && c !== S.club) l.push(c); for (let i = 0; i < 14; i++) { const c = pick(l), p = squadOf(c).find(p => p.age < 21 && !isReal(p.k) && !p.star && p.pos !== 'GK' && !S.po?.[p.k]); if (!p) continue; (S.po = S.po || {})[p.k] = Math.round(clamp(R(c) - p.o + ri(1, 4), 3, 13)); PC.delete(p.k); S.wkd = S.y * 90 + S.s; const q = person(p.k); wv('kid', `Who's ${p.n}?`, { c, p: p.k, b: R(c) > 77, t: `${cap1(nwl(p.age))} years old. ${pick(['Two goals on his full debut', 'Started, because four people had a fever', 'Came on at half-time and didn\'t give the ball back', 'Ran the game against men with children older than him'])}. ${c} have already told everybody he isn't for sale, and nobody had asked yet.` }); if (!SK.on && acOk('teo') && S.fame > 25) chirp(acN('teo'), acH('teo'), `Everyone's asking me about ${p.n}. ${p.age}. Already a ${q.o}. ${age() < 23 ? `At the same age ${last()} was… let's say it's a conversation.` : 'I felt old for the first time today.'}`); return 1; } return 0;
  },
  race() {
    const k = pick(wvBig()), T = S.tb[k], r = rank(T); if (!T[r[0]] || T[r[0]][0] < 9 || wvSaid('race', r[0], 12)) return 0; const [a, b, c] = r, d = wvPts(a, k) - wvPts(b, k), left = 2 * (r.length - 1) - T[a][0], un = !T[a][3]; if (a === S.club) return 0; const L = DATA.leagues[k].n; wv('race', un ? `${a} still haven't lost` : d > 7 ? `${a} are running away with it` : d < 2 ? `Nothing between ${a} and ${b}` : `${a} lead ${L}`, { c: a, tw: ['Stat Attack', 'statattack'], t: `${L}: ${a} ${wvPts(a, k)}, ${b} ${wvPts(b, k)}, ${c} ${wvPts(c, k)}. ${left} to play.` }); return 1;
  },
  drop() {
    const k = pick(wvBig()), T = S.tb[k], r = rank(T), D = DATA.leagues[k].down; if (!D || !T[r[0]] || T[r[0]][0] < 12) return 0; const x = r.slice(-D).find(c => wvGap(c) > 3 && c !== S.club && !wvSaid('drop', c, 20)); if (!x) return 0; wv('drop', `${x} are in the bottom ${D === 3 ? 'three' : nwl(D)}${pick([', and it\'s not September any more', ' again', '. Somebody had to be'])}`, { c: x, b: R(x) > 79, t: `${T[x][0]} games, ${T[x][6]} points. ${pick(['The team bus took the back road out last night.', 'Three thousand stayed behind to sing. It wasn\'t a nice song.', 'The board says it has full confidence. It said it twice.'])}` }); return 1;
  },
  top() {
    const k = lgOf(S.club), l = k ? scorers(k, 'g').slice(0, 3) : []; if (l.length < 2 || l[0].g < 6 || wvSaid('top', '', 9)) return 0; const i = l.findIndex(x => x.me); wv('top', i === 0 ? `${last()} leads the scorers: ${l[0].g}` : `${l[0].n} leads the scorers: ${l[0].g}`, { c: l[0].c, tw: ['Stat Attack', 'statattack'], t: i === 0 ? `${l[1].n} has ${l[1].g}.` : i > 0 ? `${last()} has ${l[i].g}. We're watching.` : '' }); return 1;
  },
  whi() { return SK.on || (S.s > 38 && S.s < 60) ? 0 : (() => { const r = rumour(); if (!r) return 0; S.wv = [{ y: S.y, s: S.s, k: 'whi', h: `${r.n}: ${r.to}?`, t: `A rumour. Nobody's confirmed anything.`, c: r.to, p: r.k, b: 0 }, ...(S.wv || [])].slice(0, 44); return 1; })(); },
  me() { return SK.on ? 0 : rumourMe(); },
  misc() {
    const c = pick(S.lg[pick(wvBig())]); if (c === S.club) return 0; const [h, t] = pick([[`${c}'s bus breaks down on the motorway`, `The players pushed. Somebody filmed it. They won the next one.`], [`A dog on the pitch stops ${c} for six minutes`, `He beat three men and lay down on the penalty spot. He's been offered a season ticket.`], [`${c} lose the ball in the river`, `Four boys and a rowing boat got it back. They're keeping it.`], [`Floodlights out at ${c}`, `Forty minutes in the dark. Everybody held their phone up. People say it was the best part.`], [`A ${pick(['baker', 'postwoman', 'dentist', 'bus driver'])} wins the half-time crossbar challenge at ${c}`, `First try, in work shoes. She walked off as if she'd posted a letter.`]]); wv('misc', h, { c, tw: ['Mixed Zone', 'mixedzone'], t }); return 1;
  },
  nem() { return nemWeek(); }
};
const WVW = { sack: 2.2, inj: 1.3, injm: .7, kid: 1.6, race: 2.2, drop: 1.4, top: 1.6, whi: 2.6, me: .7, misc: .9, nem: 2.4 };
// Once per match day, whether you're watching or not. Some weeks there's nothing in the papers.
function worldWeek() {
  if (S.over || S.ps || S.s > 80 || !S.lg) return; cached(); coachHeat(); const n = chance(.16) ? 0 : chance(.3) ? 2 : 1, W = { ...WVW }; if (S.s < 9) W.sack = W.drop = 0; if (S.s < 5) W.race = W.top = 0; for (let i = 0, g = 0; i < n && g < 7; g++) { const k = wpick(W); W[k] = 0; let z = 0; try { z = WVE[k](); } catch (e) { console.error('world', k, e); } if (z) i++; }
}

// ---------- the one they compare you with ----------
// S.nem = { k player, n name, c first club, r respect 0-100, w you beat him, l he beat you }. Invented, your age, your position, and at the club you like least.
function nemWeek() {
  if (S.p.pos === 'GK') return 0; if (!S.nem) { if (S.fame < 26 || S.tot.ap < 8) return 0; const rv = rivalOf(S.club), to = rv && CLUB[rv] && lgOf(rv) ? rv : S.lg[lgOf(S.club)]?.find(c => c !== S.club); if (!to) return 0; const l = []; for (const k of Object.keys(S.lg)) for (const c of S.lg[k]) if (c !== S.club && l.length < 400) squadOf(c).forEach(p => { if (!isReal(p.k) && !p.star && p.pos === S.p.pos && Math.abs(p.age - age()) < 4) l.push(p); }); if (!l.length) return 0; const p = pick(l); if (clubOfP(p.k) !== to) mv1(p.k, to); (S.po = S.po || {})[p.k] = (S.po[p.k] || 0) + Math.round(ovr() + 1 - p.o); PC.delete(p.k); MV = null; S.nem = { k: p.k, n: p.n, c: to, r: 40, w: 0, l: 0, at: prNow() }; wv('nem', `${to} sign ${p.n}`, { c: to, p: p.k, b: 1, t: `${cap1(nwl(p.age))}. Your position. Your age, more or less. The shirt they gave him was the last one they had. "I've heard of ${last()}," he told the press. "He's good. We'll see."` }); later('wn_1', 2); return 1; }
  const N = S.nem, c = clubOfP(N.k), me = sum('g') + sum('a'), k = c && lgOf(c), z = k ? scorers(k, 'g').find(x => x.k === N.k || x.n === N.n) : null, g = z?.g || 0; if (prNow() - (N.lw || 0) < 5) return 0; N.lw = prNow(); const d = person(N.k).o - ovr(); if (Math.abs(d) > 2 && chance(.7)) { S.po[N.k] = (S.po[N.k] || 0) - Math.sign(d); PC.delete(N.k); }
  wv('nem', g > sum('g') ? `${N.n} has ${g}. ${last()} has ${sum('g')}` : `${N.n} or ${last()}?`, { c, p: N.k, tw: ['The Away End', 'awayend'], t: pick([`Pick one. You can only have one. Don't say both, that's a coward's answer.`, `One of them's going to win everything, and the other's going to make a documentary.`, `My son says him. My daughter says the other one. We eat in two rooms now.`]) }); return 1;
}
const nemOn = () => S.nem && clubOfP(S.nem.k) && clubOfP(S.nem.k) !== S.club;
// You've just played his team.
function nemAfter(M) { if (!nemOn() || M.fx.nat || ![M.fx.h, M.fx.a].includes(clubOfP(S.nem.k)) || !M.s?.min) return; const N = S.nem; if (M.win > 0) N.w++; else if (M.win < 0) N.l++; N.r = clamp(N.r + (M.s.g ? 7 : 2), 0, 100); N.m = { w: M.win, g: M.s.g, sc: M.sc[M.side] + '-' + M.sc[1 - M.side] }; later(N.n2 ? 'wn_3' : 'wn_2', N.n2 ? 3 : 1); }
SCN('wn_1', { n: 'We\'ll see', k: 'drama', who: '', bg: 'dressing', w: 'Before training, one phone, nine heads', c: () => nemOn() }, () => `Somebody's got his presentation on. {nem}. {nemc} have put him on a stage with smoke.

[Reporter] "People say you're the answer to ${last()}," says a voice in there.

[{nem1}] "Who asked the question?" he says. Then he smiles, and he's got a really good smile, and you hate that.

Nine heads turn round and look at you. Somebody's already got the peanut butter out. It's *that* kind of quiet.`, [
  [`"He's got nice teeth. I'll look at them on the way past."`, { aura: 5, team: 4 }, 0, `The room goes up. It's on a wall by lunch, in marker, with a drawing of teeth.

It's on *his* wall by dinner. Somebody always sends it.`, { do: () => { if (S.nem) S.nem.r = clamp(S.nem.r - 9, 0, 100); aud('rival', 9, 'What you said about his teeth'); aud('ultra', 4); }, why: 'It got back to him before the soup did', tw: [() => tf(`"I'll look at them on the way past." {last} on {nem}. SEASON STARTS NOW`)], fact: () => tf('You said you\'d look at {nem}\'s teeth on the way past'), rx: /teeth|past|joke|smile/i }],
  [`"He's good. I've watched him."`, { mgr: 3, aura: 1 }, 0, `Nobody knows what to do with that.

You have. You've watched every minute there is, at one in the morning, with the sound off. He goes left when he's scared. You don't tell anybody that. You've never told anybody anything so quietly.`, { do: () => { if (S.nem) { S.nem.r = clamp(S.nem.r + 12, 0, 100); S.nem.lft = 1; } }, why: 'He goes left when he\'s scared', fact: () => tf('You\'ve studied {nem}. He goes left when he\'s scared'), rx: /good|watched|respect|studied/i }],
  [`Take the phone, and turn it off`, { mor: -1, team: -1 }, 0, `It's his phone, whoever's it was. He says "mate". You put it in the bin with the tape.

You train like somebody's behind you. At the end the assistant looks at his numbers, and looks at you, and rubs one of them out and measures it again.`, { do: () => { bump('fit', -3); bump('mgr', 2); }, why: 'Nobody\'s ever run that fast in that drill', rx: /phone|off|bin|nothing/i }]
]);
SCN('wn_2', { n: 'Row E', k: 'drama', who: '', bg: 'carpark', w: 'An hour after the match, the away car park', c: () => nemOn() && !!S.nem.m }, () => `He's sitting on the kerb by row E with an ice bag on his shin. It's one of yours, that shin. You did that.

${S.nem.m?.w > 0 ? `You won ${S.nem.m.sc}. He watches you come over like you've come to collect something.` : S.nem.m?.w < 0 ? `They won. He could be insufferable about it. He's just sitting there.` : `Nobody won. You've both got the face for it.`}

[{nem1}] "They've got my car blocked in," says {nem1}. "Your lot. I think it's on purpose." He moves the ice. "Do you ever get sick of it? *You or me*?"`, [
  [`Sit down on the kerb`, { mor: 3 }, 0, `It's cold, and it's wet, and you sit down on it.

He's got a little brother who supports *you*. He tells you that like somebody confessing to a robbery. You tell him that your barber asks about him. It's twenty minutes. Nobody films it. When the van moves, he stands up and hits you on the shoulder, much too hard.

[{nem1}] "I'm still going to end you," he says.`, { do: () => { S.nem.r = clamp(S.nem.r + 24, 0, 100); S.nem.n2 = 1; }, why: 'His little brother supports you', fact: () => tf('You sat on a kerb with {nem} for twenty minutes. His little brother supports you'), rx: /sit|kerb|curb|yes|sick/i }],
  [`"No. I like it. It's me."`, { aura: 5 }, 0, `He laughs. He's really pleased. It's as if he'd been waiting for somebody to hand him something.

[{nem1}] "Good," says {nem1}. "*Good.* I was worried you'd be nice."`, { do: () => { S.nem.r = clamp(S.nem.r + 8, 0, 100); S.nem.n2 = 1; }, why: 'He was worried you\'d be nice', rx: /no|like|me|never/i }],
  [`Tell security to leave the van where it is`, { aura: 2 }, 0, `They're delighted. He's there till ten past one. He signs things. He signs a dog.

It's in the paper with a photo of him eating a sandwich on a bollard. He looks great in it. He looks like the good one.`, { do: () => { S.nem.r = clamp(S.nem.r - 22, 0, 100); S.nem.n2 = 1; aud('casual', -5, 'The business with the van'); aud('ultra', 6, 'The business with the van'); }, why: 'He looks like the good one', rx: /van|security|leave|block/i }]
]);
SCF('wn_3', { n: 'Unknown number', k: 'mates', who: '', bg: 'bedroom', w: 'Ten to one at night', c: () => nemOn() && S.nem.n2 && !S.nem.n3 }, () => (S.nem.r > 52 ? `It's a voice message. It's four seconds of somebody breathing, and then:

[{nem1}] "It's me. Don't say it out loud if somebody's there. They've offered me money to say something about you. An advert. I'd have to call you *old*. It's really a lot of money." There's a long gap. "I'm asking. I don't know why I'm asking."` : `It's a photo. It's a billboard, forty metres wide, and it's right opposite *your* training ground. It's him, with his arms crossed.

*THE NEXT ONE IS HERE.*

[{nem1}] "Do you like where they put it?" he writes. "I picked the street."`), () => S.nem?.r > 52 ? [
  [`"Take it. Say I'm ancient. Buy your brother something."`, { mor: 4, aura: 3 }, 0, `The advert's *so* funny. He helps an old man across a road. The old man's wearing your number.

You're in the second one. You ask for more money than he got, and you both know it, and he tells everybody.`, { do: () => { S.nem.n3 = 1; S.nem.r = clamp(S.nem.r + 14, 0, 100); S.cash += 9e4; aud('brand', 8, 'The advert with him'); aud('online', 7, 'The advert with him'); }, why: 'You\'re in the second one', fact: () => tf('You made an advert with {nem}. He helped you across a road'), rx: /take|yes|old|ancient|buy/i }],
  [`"Say it on the pitch instead."`, { aura: 2 }, 0, `[{nem1}] "Yeah," he says. "Yeah. That's what I thought you'd say."

He turns it down. Two hundred thousand. You find out from the agency. He never mentions it, so you never do.`, { do: () => { S.nem.n3 = 1; S.nem.r = clamp(S.nem.r + 9, 0, 100); }, why: 'He turned it down', rx: /pitch|no|don'?t/i }]
] : [
  [`Rent the one next to it`, { aura: 7, fame: 2 }, 0, `It costs you sixty thousand for one week. It's the same size. It's a photo of you, looking sideways, at *his*, with one eyebrow up. There's no writing on it at all.

People drive there. There's a man selling coffee between the two of you.`, { do: () => { S.nem.n3 = 1; S.cash = Math.max(0, S.cash - 6e4); aud('online', 14, 'The billboard'); aud('casual', 5, 'The billboard'); aud('rival', 6); }, why: 'One eyebrow, forty metres wide', lk: () => S.cash < 7e4 ? 'It costs €60,000' : '', fact: () => tf('You rented the billboard next to {nem}\'s. One eyebrow'), rx: /rent|billboard|next|buy/i }],
  [`Score, and point at it`, { mor: 2 }, 0, `You've got to score first. That's the bit nobody thinks about.

You cut the photo out and put it in your boot bag. You see it every day now: his arms, crossed.`, { do: () => { S.nem.n3 = 1; S.vowt = prNow(); bump('fit', 2); }, why: 'His arms, crossed, in your boot bag', rx: /score|point|goal/i }],
  [`"Nice street. You'll have a good view of us winning."`, { aura: 3 }, 0, `Three dots. No dots. Three dots.

[{nem1}] "ok that was good," he writes.`, { do: () => { S.nem.n3 = 1; S.nem.r = clamp(S.nem.r + 6, 0, 100); }, rx: /view|street|win/i }]
]);

// ---------- your own coach, when it goes wrong ----------
// S.csk = { h heat 0-100, st 0|1 asked in public|2 the owner has asked, v what you said }
function coachHeat() {
  if (S.loan || S.mgr?.set) return; const l = wvLast(6), pts = l.reduce((a, m) => a + (m.w > 0 ? 3 : m.w < 0 ? 0 : 1), 0), g = wvGap(S.club); if (l.length < 6 || S.tb[lgOf(S.club)]?.[S.club]?.[0] < 8) return; const K = S.csk = S.csk || { h: 10, st: 0 }; K.h = clamp(K.h + (pts < 5 ? 13 : pts < 7 ? 6 : pts > 12 ? -16 : -7) + (g > 4 ? 6 : g < 1 ? -5 : 0), 0, 100);
  if (K.h < 25 && K.st) { if (K.v === 'back' && !SK.on) trust('gaffer', 5, 'You backed him when it was cold'); delete S.csk; return; } if (K.h > 48 && !K.st) { K.st = 1; if (!SK.on) { later('wo_ask', 1); paper(`Two games?`, tf(`That's the number going round about {coach}'s future at {club}. ${pts} points from the last six. The club says there's nothing to say, and says it at length.`), { o: outOf('tab') }); } }
  if (K.h > 70 && K.st === 1) { K.st = 2; if (!SK.on && (S.fame > 34 || S.con.role === 'Star')) later('wo_own', 1); K.d = prNow() + 4; } if (K.st === 2 && prNow() >= (K.d || 0) && K.h > 60 && chance(K.v === 'back' ? .3 : K.v === 'out' ? .8 : .55)) coachGone();
}
function coachGone() { const real = S.mgr.real || REALC(S.mgr.n); S.wco = { out: S.mgr.n, real: real ? 1 : 0, v: S.csk?.v || '' }; delete S.csk; const n = coachNew(S.club, { sk: 1 }); wv('sack', tf(`{club} part with ${sn(S.wco.out)}`), { c: S.club, b: 1, t: `It took four lines on the website and nine minutes in an office. ${n} starts tomorrow.` }); if (S.wco.v === 'out' && !SK.on) kn('csk', `You told the owner that ${sn(S.wco.out)} had to go`, { st: 0, n: 3, r: .55, h: 40, w: [] }); }
KNP.csk = f => { paper(`WHO KNIFED THE COACH?`, tf(`${f.t}, three people at the club say. Two of them were in the room.`), fpMk('tab', '', '')); storm('leak', { t: f.t, h: 44, kn: f.id }); bump('team', -8); bump('mgr', -5); };
SCN('wo_ask', { n: 'Is he finished?', k: 'drama', who: '', bg: 'press', w: 'The mixed zone, a metal fence', c: () => S.csk?.st }, () => `Eleven arms come over the fence. They don't want the match. It's never the match.

[Reporter] "Has {coach} lost the dressing room?" somebody says.

There's a little red light on every one of those phones. Behind you the door's open. You don't know who's standing in it.`, [
  [`"We lose, and you ask about him. Ask about me. I was bad."`, { team: 5, aura: 3 }, 0, `It goes round the world in an hour. It's on in the physio's room when you get in. Nobody says anything. Somebody's peeled you an orange.

In the corridor {coach} goes past you. He doesn't stop. He just puts one hand on the back of your neck for a second, like you'd check a radiator.`, { do: () => { S.csk.v = 'back'; S.csk.h -= 8; trust('gaffer', 9, 'You took the blame in front of the cameras'); aud('ultra', 5, 'You took the blame'); aud('press', 4); }, why: 'You stood in front of him', news: ['"ASK ABOUT ME"', () => tf('{last} takes the blame for {club}\'s bad run and won\'t say a word about the coach.')], rx: /ask (?:about )?me|my fault|i was bad|we lose|behind him|support/i }],
  [`"I'm a player. I don't pick coaches."`, {}, 0, () => `It's a good answer. It's the one they teach you.

By six it's got a headline: *NO BACKING FOR COACH FROM ${last().toUpperCase()}.* You read it three times, looking for the place where you said that.`, { do: () => { S.csk.v = 'none'; trust('gaffer', -3, '"I don\'t pick coaches"'); }, why: 'You didn\'t say anything, and they printed it', rx: /player|don'?t pick|not my|no comment/i }],
  [`"Something has to change. Everybody can see it."`, { aura: 1, team: -3 }, 0, `The red lights don't move. It's gone so quiet that you can hear a man behind you swallow.

You turn round. It's the assistant. He's holding a bag of balls, and he's looking at you as if you'd been a different shape before.`, { do: () => { S.csk.v = 'out'; S.csk.h += 14; trust('gaffer', -16, 'What you said over the fence'); aud('press', 6, 'You gave them a headline'); aud('boss', -4); storm('coa', { q: 'Something has to change. Everybody can see it.', t: 'You said out loud that something has to change', h: 34 }); }, why: 'He was standing in the door', rx: /change|finished|yes|lost|has to go|sack/i }]
]);
SCN('wo_own', { n: 'The boat without water', k: 'drama', who: '', bg: 'dinner', w: 'The owner\'s house, a table for twenty, two chairs', c: () => S.csk?.st === 2 }, () => `{ownr} eats very slowly. Behind him there's a model of a yacht in a glass case. It's bigger than your first room.

[{ownr1}] "I don't understand football," says {ownr1}. "People tell me that every day. I understand *people*." He cuts something very small in half. "I've got a letter in the study. It's got {coach}'s name on it. It isn't signed."

He puts down the knife.

[{ownr1}] "You're in there with him every day. Do I sign it?"`, [
  [`"No. Give him till the spring."`, { mgr: 2 }, 0, `[{ownr1}] "Why?" he says.

You tell him why. It takes four minutes and it's the longest speech you've ever made to somebody holding a fork. He listens to the whole of it.

[{ownr1}] "That's either loyalty or fear," says {ownr1}. "I've never learned to tell them apart. Eat your fish."

The letter stays in the drawer. For now.`, { do: () => { S.csk.v = 'back'; S.csk.h -= 18; aud('boss', 4, 'You told the owner what you thought'); fact(tf('The owner asked you whether to sack {coach}. You said no')); }, why: 'The letter stays in the drawer', rx: /no|don'?t|time|spring|keep/i }],
  [`"Yes."`, { mor: -4 }, 0, `It's such a small word. It's hardly even a noise.

He nods. He pours you some water himself. He asks about your mother, and he knows her name.

On the way out you walk past the study. The light's on, and there's somebody already sitting in there with a pen.`, { do: () => { S.csk.v = 'out'; S.csk.h += 20; S.csk.d = prNow(); aud('boss', 6, 'You gave the owner a straight answer'); }, why: 'Three people know that you said it', rx: /yes|sign|sack|go/i }],
  [`"You asked the wrong person. I just run."`, { aura: 3 }, 0, `[{ownr1}] "Everybody says that to me," he says. "The gardener says it." He smiles. It's got no teeth in it. "You're the first one I don't believe."

You get the fish wrapped up to take home. It's in foil, in the shape of a swan.`, { do: () => { S.csk.v = S.csk.v || 'none'; aud('boss', -2, 'You wouldn\'t say'); }, why: 'A swan, with a fish in it', rx: /wrong|run|not my|ask/i }]
]);
SCN('wo_new', { n: 'A new face at the front', k: 'drama', who: 'gaffer', bg: 'dressing', w: 'Nine in the morning, day one', c: () => 1 }, () => `The old name's already off the door. You can see where it was: four screw holes, and a cleaner patch.

{coach} walks in with a rucksack on one shoulder, like a supply teacher. ${STYLES[S.mgr.st] ? `He writes one word on the board. *${S.mgr.st}.*` : 'He writes his name on the board.'} Nobody knows if you're allowed to sit down.

He goes round and shakes every hand. When he gets to yours, he keeps hold of it.

[{coach}] "Everybody starts at zero," says {coach}. "What do I need to know about you?"`, [
  [`"Play me and you'll find out."`, { aura: 4 }, 0, `[{coach}] "I've read that you'd say that," he says. He lets go.

He's written something down. You'd give a week's wages to know what.`, { do: () => trust('gaffer', chance(.5) ? 5 : -4, 'The first thing you said to him'), why: 'He wrote something down', rx: /play me|find out|watch/i }],
  [`"I want to learn it. All of it. Your way."`, { mgr: 5 }, 0, `He looks at you for a second to see if you mean it. Then he pulls a chair round, backwards, right there in front of everybody, and starts drawing on his own hand with a marker.

You're the first one he explains it to. Eleven people see that you're the first one.`, { do: () => { trust('gaffer', 7, 'You asked him to explain it'); bump('team', -1); }, why: 'You were the first one he explained it to', rx: /learn|your way|listen|teach/i }],
  [`"I miss the old one."`, { mor: 1, team: 3 }, 0, () => S.wco?.v === 'out' ? `It's out before you know it. Somebody behind you coughs. Somebody behind you *knows*.

[{coach}] "Do you?" says {coach}, quite gently.` : `Nobody breathes.

[{coach}] "Good," says {coach}. "I'd worry if you didn't." He shakes your hand again, properly. "Give me six weeks. Then tell me again."`, { do: () => trust('gaffer', S.wco?.v === 'out' ? -6 : 3, 'You said you missed the old one'), rx: /miss|old|before/i }]
]);

// ---------- where you see it ----------
const WVI = { sack: 'cup', inj: 'heart', kid: 'star', race: 'flag2', drop: 'down', top: 'ball', whi: 'call', misc: 'news', nem: 'user' }, wvRow = z => `<button class="fxr full1" ${z.p && person(z.p) ? `data-a="pl" data-v="${esc(z.p)}"` : `data-a="cl" data-v="${esc(z.c)}"`}>${z.c ? badge(z.c, 28) : ic(WVI[z.k] || 'news', 22)}<span class="grow"><b>${esc(z.h)}</b><span class="mut sm">${esc(z.t)}</span></span></button>`;
const worldStrip = () => { const l = (S.wv || []).filter(z => prNow() - (z.y * 90 + z.s) < 4).slice(0, 3); return l.length ? `<section class="sec"><div class="row sp"><h2>Elsewhere</h2><button class="lk1" data-a="wvall">All of it</button></div>${l.map(wvRow).join('')}</section>` : ''; };
A.wvall = () => { U.seg = 'world'; U.tab = 'season'; draw(); const p = $('#pane'); if (p) p.scrollTop = 0; };
const worldPage = () => { const l = (S.wv || []).slice(0, 26), N = S.nem, co = (S.cgs || []).filter(g => g.y === S.y).slice(0, 8); return (nemOn() ? `<h2>The one they compare you with</h2><button class="fxr full1" data-a="pl" data-v="${N.k}">${badge(clubOfP(N.k), 34)}<span class="grow"><b>${esc(N.n)}</b><span class="mut sm">${esc(clubOfP(N.k))}. You beat him ${N.w}, he beat you ${N.l}. ${N.r > 70 ? 'You\'d both die before you admitted you like each other' : N.r > 45 ? 'Respect, mostly' : 'He can\'t stand you'}.</span></span><b>${person(N.k).o}</b></button><div class="vs1 u" hidden></div><br>` : '') + (l.length ? `<h2>What's going on</h2>${l.map(wvRow).join('')}<br>` : '') + (co.length ? `<h2>Coaches who came and went</h2>${co.map(g => `<button class="fxr full1" data-a="cl" data-v="${esc(g.c)}">${badge(g.c, 28)}<span class="grow"><b>${esc(g.in)}</b><span class="mut sm">${esc(g.c)}. ${esc(sn(g.out))} ${g.sk ? 'was sacked' : 'left'}</span></span></button>`).join('')}<br>` : ''); };
const wvFacts = () => (S.wv || []).slice(0, 6).map(z => z.h + '. ' + z.t).concat(S.nem ? `The player's personal rival: ${S.nem.n} (${clubOfP(S.nem.k)}), an invented player. Respect ${Math.round(S.nem.r)} of 100.` : [], S.csk?.st ? `The club's coach is under pressure (${Math.round(S.csk.h)} of 100).` : []);
