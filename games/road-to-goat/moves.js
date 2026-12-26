// Road to GOAT: what a transfer window does to you. The page after every window, the man whose place you took, the man they bought to take yours,
// the friend with the bin bag, and the rumours on your phone.

// ---------- what changed ----------
const wnL = w => (S.trn || []).filter(m => m.y === S.y && !!m.w === !!w), wnFee = m => m.ret ? 'Retired' : m.fee ? `€${m.fee}m` : 'Free', wnWhen = w => w ? `January ${S.y + 1}` : `Summer ${S.y}`;
const wnCgs = w => (S.cgs || []).filter(g => g.y === S.y && (w ? g.s > 0 : !g.s));
// The clubs that will not look the same on Saturday.
function wnLook(w) {
  const T = {}, at = c => T[c] = T[c] || { c, i: [], o: [], g: null }; wnL(w).forEach(m => { if (m.ret) return; if (m.xi) at(m.to).i.push(m); if (m.x) at(m.from).o.push(m); }); wnCgs(w).forEach(g => { const t = at(g.c); t.g = t.g || g; });
  const v = t => t.i.length + t.o.length * .5 + (t.g ? 1.2 : 0), z = t => v(t) + (R(t.c) - 80) * .16 + (lgOf(t.c) === lgOf(S.club) ? .8 : 0); return Object.values(T).filter(t => t.c !== S.club && CLUB[t.c] && v(t) >= (w ? 1 : 2)).sort((a, b) => z(b) - z(a)).slice(0, w ? 4 : 7);
}
// What the papers think will happen. Written once in August, held against everybody in May.
function wnPred() { const k = lgOf(S.club); if (!k) return null; if (S.prd?.y !== S.y) { const l = S.lg[k].map(c => [c, R(c) + hf(c, 'prd' + S.y) * 2.4]).sort((a, b) => b[1] - a[1]).map(x => x[0]); S.prd = { y: S.y, k, p: l.indexOf(S.club) + 1, l: l.slice(0, 6) }; } return S.prd; }
const KITT = { pin: "Pinstripes. You look like a man who sells pensions.", hoop: "Hoops. You only see them from close up, and by then it's too late.", yoke: "Somebody's dipped the shoulders in paint.", sleeve: "The sleeves don't match. That's the design.", side: "A stripe down each side, like the trousers of a hotel porter.", fade: "It fades towards the bottom, as if somebody washed it wrong.", slash: `Slashes. The brochure calls it "movement".`, check: "Squares. From the top tier it's a tablecloth.", hem: "Two bands above the hem, so you know where you end.", plain: "Plain. It's the first one in years that nobody's angry about." };
const PRDT = p => p === 1 ? `They've all got you first. So the only thing you can do now is disappoint them.` : p === 2 ? `Second. It's the position people give you when they want to be polite.` : p < 5 ? `${cap1(ord(p))}. Good enough for a nice trip in the week and a quiet summer.` : p < 9 ? `${cap1(ord(p))}. Nobody's even bothered to insult you.` : p < 14 ? `${cap1(ord(p))}. One of them's spelled your name wrong.` : `${cap1(ord(p))}. One paper's already written the obituary. It's quite good.`;

// ---------- what it means for you ----------
function wnMe() {
  const D = depth(), r = D.riv, d = ovr() - (r?.o || 0), C = S.comp, G = S.spot; if (C && C.y === S.y && prNow() - C.at < 3 && clubOfP(C.k) === S.club) return `${C.fee ? `€${C.fee}m for a man who plays where you play.` : `A man who plays where you play, and he didn't cost them a cent.`} Nobody rang you first.`;
  if (G?.gone && clubOfP(G.k) !== S.club && !G.told) return `${sn(G.n)}'s gone to ${G.gone}. The shirt's yours now. So is everything that comes with it.`; if (!r) return `There's nobody else for your position. That's either trust or bad planning.`;
  return d >= 6 ? `Nobody they've bought plays where you play. It's the nicest thing a club can say to you without saying it.` : d >= 1 ? `The place is yours. ${sn(r.n)}'s behind you, and he's got a chair with a very good view of your mistakes.` : d >= -2 ? `It's you or ${sn(r.n)}. It'll be a Thursday that decides it, not a Saturday.` : `${sn(r.n)}'s ahead of you. Everybody knows it, and he's the only one who's nice about it.`;
}
const wnLast = n => { const l = (DATA.goats || '').split('\n').find(x => x.startsWith(n + '|')); return l ? l.split('|')[4] : ''; };
const wnP = (m, inn) => `<button class="wd-p${inn ? '' : ' out'}" data-a="pl" data-v="${m.k}">${pAv(person(m.k), '', inn ? m.to : m.from)}<em>${m.ret ? 'Retired' : inn ? 'In' : 'Out'}</em><b>${esc(sn(m.n))}</b><small>${m.pos}, ${m.o}</small><small>${m.ret ? '' : `${inn ? 'from' : 'to'} ${esc(inn ? m.from : m.to)}`}</small><strong>${wnFee(m)}</strong></button>`;
function wnBars() { const D = depth(), l = [meRow(), ...D.list].sort((a, b) => b.o - a.o).slice(0, 4); if (!l.some(p => p.me)) l[l.length - 1] = meRow(); return l.map(p => `<div class="vs1 ${p.me ? 'u' : ''}">${p.me ? meAv('rd') : pAv(p, 'rd')}<span class="grow"><b>${esc(p.me ? S.p.n : p.n)}</b><i style="--v:${clamp((p.o - 40) / 60 * 100, 4, 100)}"></i></span><strong>${p.o}</strong></div>`).join(''); }
// ---------- the page ----------
function windowPage(q) {
  const w = q.w ? 1 : 0, l = wnL(w), my = l.filter(m => !m.ret && (m.to === S.club || m.from === S.club)), i = my.filter(m => m.to === S.club).sort((a, b) => b.o - a.o), o = my.filter(m => m.from === S.club).sort((a, b) => b.o - a.o), all = l.filter(m => !m.ret), sum1 = all.reduce((a, m) => a + (m.fee || 0), 0), net = i.reduce((a, m) => a + m.fee, 0) - o.reduce((a, m) => a + m.fee, 0), ret = l.filter(m => m.ret), k = clubOf(S.club), X = myXI(), nw = new Set(i.map(m => m.k)), big = all.filter(m => !my.includes(m)).sort((a, b) => (b.fee + (b.o > 85 ? (b.o - 85) * 6 : 0)) - (a.fee + (a.o > 85 ? (a.o - 85) * 6 : 0))).slice(0, w ? 5 : 8), L = wnLook(w), cg = wnCgs(w).filter(g => g.c !== S.club).sort((a, b) => R(b.c) - R(a.c)).slice(0, 6), P = w ? null : wnPred(), ky = kitY(S.club), D0 = ky && kitD(S.club, ky), bn = sum1 > 999 ? `€${(sum1 / 1e3).toFixed(1)}bn` : `€${Math.round(sum1)}m`;
  const lead = my.length ? `${i.length ? `${NWDS[i.length] ? cap1(NWDS[i.length]) : i.length} in` : 'Nobody in'}, ${o.length ? `${NWDS[o.length] || o.length} out` : 'nobody out'}${Math.abs(net) > 14 ? `, €${Math.abs(Math.round(net))}m ${net > 0 ? 'lighter' : 'richer'}` : ''}. ${w ? 'And a coach who says he never wanted anybody.' : 'And the same smell of coffee and bus in the corridor.'}` : w ? `Nobody came and nobody went. {Dir} kept his phone in a drawer for four weeks.` : `Your club has bought nobody and sold nobody. There's a word for that. It's either "trust" or "debt".`;
  const S1 = (h, b, c = '') => b ? `<section class="wd-s ${c}"><h2>${h}</h2>${b}</section>` : '';
  over.hidden = false; over.innerHTML = `<div class="wd" style="--k1:${k.c1};--k2:${k.c2};--ki:${onc(k.c1)}"><div class="wd-h">${px(w ? 'airport' : 'papers')}<div><small>${wnWhen(w)}</small><h1>${w ? 'January is over' : 'The window is shut'}</h1><p>${esc(tf(lead))}</p></div></div>
  ${S1(esc(S.club), my.length ? `<div class="wd-r">${i.map(m => wnP(m, 1)).join('')}${o.map(m => wnP(m, 0)).join('')}</div>` : '')}
  ${S1('What it means for you', `<p class="wd-l">${esc(wnMe())}</p>${wnBars()}`)}
  ${S1('The team on paper', `${xiSVG(X, { c1: k.c1, c2: k.c2 }, { ov: 1, nw })}<p class="wd-n">${esc(S.mgr.n)}, ${X.f}.${nw.size && X.on.some(p => p && nw.has(p.k)) ? ' The ones with a plus are new.' : ''}</p>`)}
  ${D0 ? S1("This year's shirt", `<div class="wd-k">${kit('shirt', S.club, S.p.num, onBack(), 0, '', 560, 560)}<span>${kit('shirt', S.club, S.p.num, onBack(), 0, '', 300, 300, kitY(S.club, S.y - 1))}<small>Last year's</small></span></div><p class="wd-l">${esc(KITT[D0])} €${95 + (hsh('p' + S.y + S.club) % 9) * 5} in the club shop. Your name's €${15 + (S.y - YEAR0) * 2} extra.</p>`) : ''}
  ${S1(w ? 'Teams that changed' : 'You won\'t recognise them', L.map(t => `<button class="wd-c" data-a="cl" data-v="${esc(t.c)}">${badge(t.c, 44)}<span class="grow"><b>${esc(t.c)}</b>${t.i.length ? `<span>In: ${esc(listy(t.i.map(m => sn(m.n)).slice(0, 4)))}</span>` : ''}${t.o.length ? `<span class="mut">Gone: ${esc(listy(t.o.map(m => sn(m.n)).slice(0, 4)))}</span>` : ''}${t.g ? `<span>New coach: ${esc(t.g.in)}${t.g.f0 !== t.g.f1 ? `. ${t.g.f0} is now ${t.g.f1}` : ''}</span>` : ''}</span>${ic('fwd', 18)}</button>`).join(''))}
  ${S1('The money', big.length ? `<p class="wd-n">${bn} changed hands${w ? ' in four weeks' : ''}.</p>${big.map(m => `<button class="wd-d" data-a="pl" data-v="${m.k}">${badge(m.from, 30)}${ic('fwd', 15)}${badge(m.to, 30)}<span class="grow"><b>${esc(m.n)}</b><small>${m.pos}, ${m.o}, ${m.a || ''}</small></span><strong>${wnFee(m)}</strong></button>`).join('')}` : '')}
  ${S1('New men in the dugout', cg.map(g => `<div class="wd-d">${badge(g.c, 30)}<span class="grow"><b>${esc(g.in)}</b><small>${esc(g.c)}${g.from ? `, from ${esc(g.from)}` : ''}. ${esc(sn(g.out))} ${g.sk ? 'was sacked' : 'has left'}</small></span></div>`).join(''))}
  ${S1('Boots on the nail', ret.map(m => `<div class="wd-d">${kit('mini', m.from, m.num || '', sn(m.n), 0, 'av rd', 176, 176)}<span class="grow"><b>${esc(m.n)}</b><small>${m.a ? m.a + '. ' : ''}${esc(wnLast(m.n) || m.from)}</small></span></div>`).join(''))}
  ${P ? S1("The papers' table", `<ol class="wd-t">${P.l.slice(0, P.p > 6 ? 4 : 6).map((c, j) => `<li class="${c === S.club ? 'us' : ''}"><b>${j + 1}</b>${badge(c, 26)}<span>${esc(c)}</span></li>`).join('')}${P.p > 6 ? `<li class="us"><b>${P.p}</b>${badge(S.club, 26)}<span>${esc(S.club)}</span></li>` : ''}</ol><p class="wd-l">${esc(PRDT(P.p))}</p>`) : ''}
  <div class="wd-go"><button class="btn wide" data-a="wdgo">${q.re ? 'Close' : w ? 'Back to work' : 'Into the new season'}</button></div></div>`; over.scrollTop = 0;
}
// The page is closed. Now it reaches the dressing room.
A.wdgo = () => {
  const q = U.full; U.full = null; closeOver(); if (!q || q.re) return draw(); const l = wnL(q.w), i = l.filter(m => m.to === S.club), o = l.filter(m => m.from === S.club && !m.ret), gone = o.filter(m => (S.pals || []).includes(m.n)).sort((a, b) => ((S.palw || []).includes(b.n) ? 9 : 0) - ((S.palw || []).includes(a.n) ? 9 : 0) || b.o - a.o)[0], star = i.filter(m => m.k !== S.comp?.k && (m.fee > 44 || m.o >= need(R(S.club)) + 1)).sort((a, b) => b.o - a.o)[0];
  S.fwd = gone ? { n: gone.n, k: gone.k, to: gone.to } : S.fwd; S.wls = star ? { n: star.n, k: star.k, fee: star.fee, from: star.from } : S.wls; const f = l.filter(m => !m.ret && m !== gone).sort((a, b) => b.fee - a.fee);
  f.slice(0, 3).reverse().forEach(m => chirp('Transfer Radar', 'radar', `DONE: ${m.n}, ${m.from} to ${m.to}${m.fee ? `, around €${m.fee}m` : ', free transfer'}.`)); if (f[0]) paper(`${sn(f[0].n)} to ${f[0].to}`, f.slice(0, 4).map(m => `${m.n} moves from ${m.from} to ${m.to}${m.fee ? ` for around €${m.fee}m` : ' on a free transfer'}.`).join(' '), { o: outOf('r_old'), y: 'o' });
  newRoom(); const nx = [], C = S.comp && prNow() - S.comp.at < 3 && !S.comp.st, G = S.spot?.gone && !S.spot.told; if (C) nx.push('cp_tv'); if (G) nx.push('sp_gone'); if (gone) nx.push('fw_1'); if (star) nx.push('wl_1');
  if (nx.length) { S.q.unshift({ t: 'sc', id: nx[0] }); nx.slice(1).forEach((id, j) => wnLate(id, j)); } else if (i.length || o.length) tell(`${i.length ? `${i.length > 1 ? cap1(NWDS[Math.min(i.length, 9)] || 'Many') + ' new names' : 'One new name'} over the pegs: ${listy(i.map(m => sn(m.n)).slice(0, 4))}.` : 'No new names over the pegs.'} ${o.length ? `${o.length > 1 ? cap1(NWDS[Math.min(o.length, 9)] || 'Many') + ' pegs' : 'One peg'} with nothing on ${o.length > 1 ? 'them' : 'it'}, and everybody looks somewhere else when they walk past.` : ''} ${squadLine()}`, q.w ? 'The dressing room, first of February' : 'The dressing room, first day back', 'dressing', { app: 'squad' });
  save(); go();
};
// In the summer a scene goes into one of the free days before the season. In winter it comes a match later.
// Pointing at a bedsheet comes with a bill.
function moveAfter(M) {
  spotWatch(M); if (S.shv && !M.fx.nat && M.fx.comp !== 'F') { if (M.s.g) { fx({ fans: 9, aura: 6, mor: 5 }); tell(tf(`You score, and you run straight past the corner flag, past {pal}, past everybody, and you stop underneath the bedsheet. You look up at it. You look at them.\n\nIt comes down. Slowly, one corner first. A man in the front row folds it up, very neatly, the way you'd fold it at home, and he puts it under his arm.\n\nThen they sing your name. It still isn't a song. But it's a start.`), `${when()}, behind the goal`, 'crowd', { why: 'The bedsheet came down', shot: 'stands' }); fact('You scored under the bedsheet for the man whose place you took, and they took it down'); delete S.shv; } else if (M.s.min) { fx({ fans: -4, aura: -4 }); fanChirp('he pointed at the sheet. he pointed at the goal. he then pointed at nothing for ninety minutes'); delete S.shv; } }
}
function wnLate(id, j = 0) { const P = S.ps; if (!P) return later(id, 1 + j); const d = Math.max(3, (P.l[P.i + 1]?.d ?? 20) - 3 - j * 4); let i = P.l.findIndex((x, n) => n > P.i && x.d < d); if (i < 0) i = P.l.length; P.l.splice(i, 0, { d, sc: id }); }
A.wnd = v => { shut(); U.full = { t: 'moves', w: +v || 0, re: 1 }; windowPage(U.full); };

// ---------- the man whose place you took ----------
const spP = () => S.spot && person(S.spot.k), regN = () => S.car.reduce((a, c) => a + (c.c === S.club ? c.ap : 0), 0);
function spotWatch(M) {
  const f = M.fx; if (f.nat || f.comp === 'F' || S.p.pos === 'GK' && !depth().riv) return; const l = S.sm.filter(m => (m.h === S.club || m.a === S.club) && m.c !== 'T'), st = l.map(m => m.st === 'start'), G = S.spot, n = prNow(); if (G && !G.gone && clubOfP(G.k) !== S.club) { delete S.spot; return; }
  if (G && G.on && !S.p.inj && st.length > 2 && !st[0] && !st[1] && l[0].mi < 60) { G.on = 0; if (!G.gone) later('sp_back', 1); return; } if (G && !G.on && st[0] && st[1]) G.on = 1;
  if ((!G || n - G.at > 45) && st.length > 4 && st.slice(0, 4).filter(Boolean).length > 2 && st[0] && regN() < 42 && l.slice(4, 14).filter(m => m.st === 'start').length <= Math.max(1, Math.min(l.length - 4, 10) * .4)) { const r = depth().riv; if (r && r.o > 60 && !(S.spd || []).includes(r.k)) { S.spot = { n: r.n, k: r.k, at: n, y: S.y, on: 1 }; S.spd = [r.k, ...(S.spd || [])].slice(0, 6); later('sp_1', 1); } }
}
const spNext = () => { later('sp_2', 3); later('sp_3', 6); }, homeN1 = () => { const f = nextFixtures(1)[0]?.f; return !!f && !f.nat && f.h === S.club; };
Object.assign(TK, { spn: () => S.spot ? sn(S.spot.n) : 'the other one', cmn: () => S.comp ? sn(S.comp.n) : 'the new one', wsn: () => S.wls ? sn(S.wls.n) : 'the new one', fwn: () => S.fwd ? sn(S.fwd.n) : pl0(), fwt: () => S.fwd?.to || 'another club', spt: () => S.spot?.gone || 'another club', rmn: () => S.rmx ? sn(S.rmx.n || '') : pl0(), rmt: () => S.rmx?.to || 'another club', brb: () => np1('barber') });
SCN('sp_1', { n: 'Eleven names on A4', k: 'mates', who: '', bg: 'dressing', w: 'Friday, after training', c: () => S.spot && !S.spot.gone && clubOfP(S.spot.k) === S.club }, `There's a sheet of A4 on the wall by the physio's door. It's got eleven names on it. One of them's yours. None of them's {spn}'s.

The first time, everybody said *rotation*. The second time, two people said it. Nobody's saying it now.

He comes round the corner with his wash bag. He stops in front of it, and he reads it the way you read a letter from the bank: all the way to the bottom, and then back up to the top, to see if it's got any better.

Then he notices that you're standing there.`, [
  ['Look him in the eye and nod', { team: 3, aura: 2 }, 0, () => `He nods back. It's a small one. There's a whole career in it.

He hangs his jacket up. He sits down under his name, and he does his laces, slowly, double knots, like a man who's playing tomorrow.

[{spn}] "Left foot," he says, without looking up.

"What?"

[{spn}] "The one you'll be up against. He only looks quick. If you go on his left foot, he's a tree." He pulls the knot tight. "Took me two years to find that out."`, { do: spNext, fact: 'You took {spn}\'s place in the side. He nodded, and then he told you how to beat the man you were up against', why: 'He gave you two years in one sentence' }],
  ['"It could be you again next week"', { mor: -2, team: 1 }, 0, `It comes out wrong. You knew it would, and you said it anyway.

[{spn}] "It could," he says.

He pats you on the chest with the wash bag, twice, and he walks round you.

In the shooting drill he's the one who sets you up. Every ball he plays goes to your bad foot. Every single one, and they're perfect. It takes you ten minutes to get it. He isn't punishing you.

He's getting you ready.`, { do: spNext, fact: 'You took {spn}\'s place. He spent a training session playing every ball to your weaker foot, to get you ready', why: 'Every ball on your bad foot, on purpose' }],
  ['Headphones on. Look at the floor', { mor: -3, team: -3 }, 0, `There's nothing playing in them. You can hear everything.

You hear him put the bag down. You hear him say good morning to {kit}. And then you don't hear anything at all for a bit, and that's the worst one.

Later you find your boots by the door. Somebody's cleaned them. You ask {kit}. {Kit} says it wasn't him.

You never do find out. But you look at the floor less after that.`, { do: spNext, fact: 'When {spn} saw he had lost his place to you, you hid behind your headphones. Somebody cleaned your boots that day', why: 'You heard all of it' }]
]);
SCN('sp_2', { n: 'Seven in the morning', k: 'mates', who: '', bg: 'train', w: 'Tuesday, seven in the morning', c: () => S.spot && !S.spot.gone && clubOfP(S.spot.k) === S.club }, `You thought you'd be the first. You've brought your own coffee and everything.

There's one light on in the gym. {Spn}'s in there. There's a dark patch on the back of his shirt the shape of a country, so he's been in there a while.

He sees you in the mirror. He doesn't stop.

[{spn}] "Morning," he says to the mirror.`, [
  ['Take the machine next to his', { fit: 3, mgr: 3, team: 2 }, 0, `Neither of you says anything for fifty minutes. It's the loudest silence you've ever been in. He puts five kilos on. You put five kilos on. He puts another five on. You *look* at five kilos.

On Wednesday you come at half past six. He's there. On Thursday you come at six, and you sit in the car park with the engine running, because the gate's shut, and there's another car there with the engine running.

He rolls his window down.

[{spn}] "This is stupid," says {spn}.

"Yeah."

[{spn}] "Same time tomorrow?"`, { fact: 'You and {spn} are fighting for one place, so you turn up at the gym earlier and earlier. The two of you ended up in the car park at six, waiting for the gate', why: 'Six in the morning, two cars' }],
  ['Go and have breakfast', { mor: 2, mgr: -2 }, 0, `Eggs. Toast. The good yoghurt, while there's still some left.

At nine {coach} comes in for his coffee. He looks at your plate. He looks at the clock.

[{coach}] "Seen {spn}?"

"In the gym."

[{coach}] "Mm," says {coach}.

It's the shortest thing he's said to you all season. You leave the toast.`, { why: '"Mm" is not a word you want from a coach' }],
  ['"What are you doing it for?"', { mor: 1, team: 3, aura: 1 }, 0, `He lets go of the bar. It bangs. He thinks about it, properly, with his hands on his hips.

[{spn}] "My first year here," he says, "there was somebody in my position. Better than me. He was in here at seven, every day, on his own. I thought, look at him, he's scared."

He picks the bar up again.

[{spn}] "He wasn't scared," he says. "He just liked it."

You take the machine next to his.`, { fact: '{spn} told you why he is in the gym at seven: the man whose place he took used to do it too', why: 'He just liked it' }]
]);
SCN('sp_3', { n: 'A bedsheet', k: 'drama', who: '', bg: 'stands', w: 'Before kick-off, looking up from the warm-up', c: () => S.spot && !S.spot.gone && clubOfP(S.spot.k) === S.club && S.sm[0]?.st === 'start' && homeN1() }, () => `It's up behind the goal. It's a real bedsheet; you can see the flowers on it from down here.

*WE DON'T FORGET {SPN}.*

They're singing it too. It's a good song. It's better than yours. You haven't got one.

He's fifty metres away, doing his stretches with the subs. He's got his back to it, and he's gone red all the way down his neck.`.replace('{SPN}', sn(S.spot?.n || '').toUpperCase()), [
  ['Clap the bedsheet', { fans: 6, team: 3 }, 0, `You do it with your hands over your head, so they can see it at the back.

It takes a second. The singing gets a bit uneven. Four thousand people have come here to be angry with you, and you've just agreed with them.

Somebody starts laughing. Then they sing his song again, all of it. And at the end, after the last line, where there's normally a clap, somebody shouts your name. One person. It's probably a joke.

You'll take it.`, { fact: 'The fans held up a bedsheet for {spn}, the man whose place you took, and you applauded it', why: 'Hard to boo a man who agrees with you' }],
  ['Point at the sheet. Then at the goal', { aura: 7, fans: -2, mgr: -1 }, 0, `The whistling starts at the front and rolls backwards, right up under the roof. It's quite beautiful, if you like that kind of thing.

{Pal}'s standing next to you with a ball under his arm.

[{pal}] "You know you've got to score now," he says.

"I know."

[{pal}] "I'm only saying. There's no other way out of this."`, { do: () => { S.shv = prNow(); }, fact: 'Your own fans held up a bedsheet for {spn}. You pointed at it, and then at the goal', why: 'There is only one way out of that' }],
  ['Fetch him. Stand under it together', { team: 7, fans: 5, mor: 2 }, 0, `[{spn}] "No," says {spn}. "No, no. Absolutely not."

He comes. You've got him by the sleeve.

So there's the two of you, on the edge of the box, under a sheet with flowers on it, and the whole end doesn't know what to sing. They try his. They try yours, which isn't a song, so it's just your name, four times.

[{spn}] "I'll kill you," he says, and he's waving at them.

It's on the front page of both papers. It's the same picture. He's got it on his fridge; his kid drew hats on it.`, { post: ['walk', 'Two for one shirt.'], fact: 'The fans held up a bedsheet for {spn}, so you dragged him under it and the two of you waved', why: 'One picture, both papers' }]
]);
SCN('sp_back', { n: 'The other way round', k: 'mates', who: '', bg: 'bench', w: 'The sheet by the physio\'s door', c: () => S.spot && !S.spot.gone && clubOfP(S.spot.k) === S.club && !S.p.inj }, `You start at the bottom this time. It's what you do when you already know.

{Spn}'s fourth from the top. You're under the line, with the ones who bring their own cushion.

He's standing next to you. You can hear him breathing through his nose. He could say anything he likes. He's earned it.

[{spn}] "Bus leaves at four," says {spn}.`, [
  ['Tell him what you\'d want to be told', { team: 6, mgr: 3, mor: -1 }, 0, `"The one you're up against," you say. "He goes to sleep after a corner. Eight, ten seconds. Every time."

He looks at you for quite a long time.

[{spn}] "I told you about the left foot," he says.

"You did."

[{spn}] "So that's one each."

He writes it on the back of his hand, in biro. *Corners. 8 sec.* He's still got it on there on Monday.`, { fact: '{spn} got his place back, and you told him how to beat the man he was up against. You are even', why: 'One each' }],
  ['Ask {coach} what you did wrong', { mgr: 2, mor: -3 }, 0, `[{coach}] "Nothing," says {coach}.

That's worse. You could've done something about something.

[{coach}] "You were good for six weeks," he says. "Then you started playing like a man who's got a place." He holds the door open for you. "He's been playing like a man who's lost one. It's a better way to play. Go and do that."

It's a horrible thing to say. You think about it all the way home, and it's completely right.`, { fact: 'You lost your place to {spn} again. {coach} said you had started to play like a man who has a place', why: 'You could have done something about something' }],
  ['Nod. Go to the gym. Seven o\'clock', { fit: 2, mgr: 4, aura: 2 }, 0, `One light. Your own coffee.

You do an hour. You do the one with the five kilos, and then the other five kilos.

At eight the door goes. It's {spn}, with a towel round his neck. He's got a match on Saturday and he should be in bed.

He takes the machine next to yours. He doesn't say anything.

He's smiling, though. You can see it in the mirror.`, { fact: 'You lost your place to {spn} and went to the gym at seven the next morning. He came and took the machine next to you', why: 'It is your turn to be the first one in' }]
]);
SCN('sp_gone', { n: 'The warm peg', k: 'mates', who: '', bg: 'dressing', w: 'Early. Nobody else is in yet', c: () => S.spot?.gone }, () => `The peg by the radiator's empty. It's the good one, the *warm* one, and as long as anybody can remember it's been {spn}'s.

He's been and gone. He came at six, so he wouldn't have to do it with people watching. He signed for {spt} at eleven.

There's a bit of white tape left on the wood with half his number on it. And on the bench there's a pair of shin pads with a note stuck to them.

*They bring luck until about February.*

[{kit}] "He said it's yours," says {kit}. "The peg. If you want it."`, [
  ['Move your things across', { aura: 3, mor: 3, team: -1 }, 0, `It takes one trip. You haven't got that much.

It *is* warm. It goes right through the back of your shirt. You sit there and you look at the room from where he's been looking at it all these years. You can see the door from here. You can see everybody's face when they come in.

So that's how he always knew.

[{kit}] "Suits you," says {kit}. He peels the tape off with his thumbnail. He doesn't throw it away; he folds it up and puts it in his shirt pocket.`, { do: () => { S.spot.told = 1; bag('Shin pads that bring luck until February', 'From {spn}'.replace('{spn}', sn(S.spot.n)))(); }, fact: '{spn} left for {spt} and gave you the warm peg by the radiator, and his shin pads', why: 'You can see everybody\'s face from there' }],
  ['Leave it empty', { team: 5, fans: 2, mor: 1 }, 0, `Nobody says anything about it. By Thursday it's a rule.

A new lad comes in, hangs his jacket on it, and eleven people say "*no*" at exactly the same time.

In November the radiator breaks. The whole room's freezing. {Pal} looks at the peg.

[{pal}] "He's done that," says {pal}. "He's rung somebody."`, { do: () => { S.spot.told = 1; }, fact: '{spn} left for {spt}. His warm peg stays empty, and that was your idea', why: 'By Thursday it was a rule' }],
  ['Ring him', { mor: 3, team: 2 }, 0, `He picks up in the car. You can hear the indicator.

[{spn}] "Is it warm?" says {spn}.

"What?"

[{spn}] "The peg."

You put your hand on it. "Yeah."

[{spn}] "Good. That's good." The indicator stops. "First week here they've put me next to the toilets," he says. "I'm the new one. At my age. I had to *sing*."

"What did you sing?"

He tells you. You have to sit down.`, { do: () => { S.spot.told = 1; }, fact: 'You rang {spn} after he had left for {spt}. They had made him sing', why: 'He is the new one now' }]
]);

// ---------- the man they bought ----------
SCN('cp_tv', { n: 'With the sound off', k: 'drama', who: '', bg: 'barber', w: 'Thursday, half a haircut', c: () => S.comp && clubOfP(S.comp.k) === S.club }, () => `The telly's on above the mirrors with the sound off. There's a man on it holding up a shirt. It's your shirt. It's your grass he's standing on, and that's {dir} next to him, with the smile he keeps for the bank.

[{brb}] "Isn't that where you play?" says {brb}.

It's {cmn}. *${S.comp.fee ? '€' + S.comp.fee + 'm' : 'FREE TRANSFER'},* it says along the bottom. Then it says his position. It's the same word as yours.

{Brb}'s stopped cutting. You've got one side done.`, [
  ['Get up. Go. Half a haircut', { mgr: 5, fit: -4, aura: 1 }, 0, `You drive out to the training ground with one side done and the cape still round your neck.

There's nobody there. There's {kit}, sorting socks.

[{kit}] "What happened to *you*?" says {kit}.

You tell him. He puts the socks down. He goes and switches the floodlights on for you, one row after the other.

It's ten past nine when {coach} comes across the car park with his keys in his hand. He stops. He looks at the hair. He looks at the balls in the net.

[{coach}] "Ten o'clock tomorrow," he says. "Like everybody else."

But he stays there for another five minutes.`, { do: () => { S.comp.st = 1; cpNext(); }, fact: 'They bought {cmn} for your position. You saw it on the barber\'s television, and you were on the training pitch an hour later with half a haircut', why: 'He stayed for another five minutes' }],
  ['Ring {dir}', { mor: -3, aura: 2 }, 0, () => [`[{dir}] "I was just about to ring you," says {dir}.

Nobody in the history of football's ever been just about to ring you.

"You've bought a man for my position."

[{dir}] "I've bought a man for *the* position," he says. "You're borrowing it."

You can hear glasses. They're having a drink on it.

"How long have you known?"

He does the sum. You can hear him doing it.

[{dir}] "${S.s > 0 ? 'November' : 'March'}," he says.`, [
    [() => `"You sat next to me at dinner in ${S.s > 0 ? 'December' : 'April'}"`, { aura: 3, mor: 1 }, 0, `It's a long, clean silence.

[{dir}] "The fish was good," says {dir}.

You hang up. {Brb}'s standing there with the scissors, and he's heard every word, and he's a professional, so he looks at the ceiling.

[{brb}] "Shorter at the back?" he says.`, { do: () => { S.comp.st = 1; cpNext(); }, fact: '{dir} knew for months that they were buying {cmn} for your position. He sat next to you at dinner and talked about the fish', why: '"The fish was good"' }],
    ['"Then I\'ll give it back when somebody takes it"', { aura: 6, mgr: 2 }, 0, `The glasses stop.

[{dir}] "That," says {dir} slowly, "is exactly what I told the board you'd say."

You don't know if it's true. He's paid not to let you know.

{Brb} does the other side. He makes them match. He doesn't charge you.`, { do: () => { S.comp.st = 1; cpNext(); }, fact: 'You told {dir} you would give your place back when {cmn} takes it', why: 'The glasses stopped' }]
  ]]],
  ['Text him: "Welcome. Bring boots"', { team: 4, aura: 2, fans: 1 }, 0, `It's read straight away. He's typing. He stops. He's typing again.

*See you Monday,* writes {cmn}. *Save me a seat that isn't yours*

{Brb} does the other side. He makes them match.

[{brb}] "He's a good player," he says.

"I know he's a good player."

[{brb}] "I'm only saying."

He's got the razor on the back of your neck, so you leave it there.`, { do: () => { S.comp.st = 1; cpNext(); }, fact: 'They bought {cmn} for your position. You texted him: "Welcome. Bring boots"', why: '"Save me a seat that isn\'t yours"' }]
]);
function cpNext() { wnLate('cp_day', 0); later('cp_off', S.ps ? 5 : 6); later('cp_end', S.ps ? 15 : 14); }
SCN('cp_day', { n: 'Twenty-six handshakes', k: 'mates', who: '', bg: 'dressing', w: 'Monday, half past nine', c: () => S.comp && clubOfP(S.comp.k) === S.club }, `{Cmn} goes round the whole room. He shakes every hand, all twenty-six, and he says his name every time, as if anybody needed it. The physios. The man who does the washing.

It takes about four minutes. For four minutes everybody's extremely interested in their own boots.

Then he gets to you. You're last. He's done that on purpose, or he hasn't.

[{cmn}] "So it's you," says {cmn}.

It's so quiet you can hear somebody's tape come off the roll.`, [
  ['"It\'s me. Where do you want to lose?"', { aura: 3 }, 0, { mini: ['slalom', { title: 'One against one', how: 'Drag the ball past him. Everybody\'s watching and pretending they aren\'t.' }], w: `You go past him once. Once is enough. The whole lot of them make the same noise.

He puts his hands on his knees, and he laughs, out loud, and it's a nice laugh, which annoys you.

[{cmn}] "Again," he says.

He wins the next four. But {pal} was only filming the first one.`, l: `He takes it off you as if he'd lent it to you. Then he gives it back, and that's worse.

[{cmn}] "Again?" says {cmn}.

You do it again. You do it for forty minutes, till your shirt's black, till {coach} comes over and says, "If you've both quite finished."

It's the best session you've had in a year. You'd rather die than tell anybody.`, wx: { do: () => { bump('mgr', 4); bump('team', 3); }, fact: 'On {cmn}\'s first day you went past him once, with everybody watching', why: '{pal} was only filming the first one' }, lx: { do: () => { bump('mgr', 2); bump('fit', -4); }, fact: 'On {cmn}\'s first day he took the ball off you for forty minutes. It was the best session you have had in a year', why: 'Forty minutes, till your shirt was black' } }],
  ['"Welcome. Sit there, under the clock"', { team: 5, mor: 1 }, 0, `It's the seat nobody takes. It's the only one in the room you can't see the clock from, so you never know if you're late.

He finds out on Thursday.

On Friday he's sitting in *your* seat. He's got his legs stretched out. He's looking at the clock.

[{cmn}] "This one's better," says {cmn}.

So you stand there for a bit. Then you go and sit under the clock.

You're late for the warm-up.`, { fact: 'On {cmn}\'s first day you gave him the worst seat in the room. On the Friday he was in yours', why: 'He found out on Thursday' }],
  ['Shake it. Hold on a bit too long', { aura: 3, team: -2, mor: -1 }, 0, `He lets you. He's got all day. He looks you in the eye, quite friendly, and at some point you realise that you're the one who can't let go now without it meaning something.

{Kit} comes in with the bibs.

[{kit}] "Shall I ring a priest?" says {kit}.

That does it. {Pal}'s laughing so much he's got to sit down. {Cmn}'s laughing. You're laughing, a bit.

He's got a very strong hand.`, { fact: 'On {cmn}\'s first day you shook his hand for much too long. {kit} asked if he should ring a priest', why: 'You could not let go without it meaning something' }]
]);
SCN('cp_off', { n: 'One place', k: 'drama', who: 'gaffer', bg: 'backroom', w: 'Thursday, two o\'clock, his office', c: () => S.comp && clubOfP(S.comp.k) === S.club && !S.p.inj }, `There's one chair too many in {coach}'s office. You take one, {cmn} takes one, and then all three of you keep looking at the third.

[{coach}] "I've got one place," says {coach}. "I've got two of you. I'm not going to act as if that's a problem. It's only ever a problem for one of you at a time."

There's a piece of paper on the desk. It's folded in half.`, [
  ['"Whoever\'s better on Thursday plays on Saturday"', { mgr: 5, fit: -3, team: 2 }, 0, `[{cmn}] "Fine by me," says {cmn}. He's already standing up.

It turns into a thing. Thursdays, half past eleven, the small pitch. Four against four, and you're never on the same side.

By the third week the kitchen staff bring chairs. By the fifth somebody's got odds. {Kit} swears blind it isn't him.

And you're fitter than you've ever been in your life, and so's he, and nobody's written that down anywhere, but that was the plan.

It wasn't your plan. You look at {coach}. He's eating an apple.`, { fact: 'You and {cmn} play for the place every Thursday, four against four. The kitchen staff bring chairs', why: 'Thursdays at half past eleven' }],
  ['"Play us both"', { mgr: 2, team: 4 }, 0, `[{coach}] "Where?" says {coach}.

He's got a little board with magnets on it. You move one. {Cmn} moves one. {Coach} moves the first one back. For ten minutes nobody talks; it's just three grown men pushing magnets.

[{cmn}] "And who runs back?" says {cmn}.

You both look at the magnet.

[{coach}] "Twenty minutes on Saturday," says {coach}. "If it looks like a car crash, I'll say it was your idea."`, { fact: 'You asked {coach} to play you and {cmn} together. He gave it twenty minutes', why: 'Three men and some magnets' }],
  ['Ask what\'s on the paper', { aura: 3, mor: 2 }, 0, `He pushes it across the desk. You unfold it.

*Milk. Light bulbs. Something for the dog.*

[{coach}] "The other side," says {coach}.

There's nothing on the other side.

[{coach}] "Exactly," he says. "I haven't decided. So stop looking for it on my desk, the pair of you, and go outside."`, { fact: 'You asked {coach} what was on the paper: who plays, you or {cmn}. It was a shopping list', why: 'It was a shopping list' }]
]);
const cpWon = () => S.sm.filter(m => m.h === S.club || m.a === S.club).slice(0, 8).filter(m => m.st === 'start').length > 4;
SCN('cp_end', { n: () => cpWon() ? 'The other side' : 'The water bottle', k: 'mates', who: '', bg: 'physio', w: 'The ice baths, two of them, next to each other', c: () => S.comp && !S.comp.end && clubOfP(S.comp.k) === S.club && S.sm.length > 7 }, () => cpWon() ? `You've been in for a minute and a half and you can't feel your legs. {Cmn} gets into the other one. He doesn't make a sound. That's how you know it hurts.

You've started. He hasn't, not really, not for weeks. Nobody's mentioned it. There's a kind of politeness in a dressing room that's like a closed door.

[{cmn}] "I've asked him to try me on the other side," he says. He's saying it to the tap.

"You hate the other side."

[{cmn}] "I hate sitting down," says {cmn}.` : `{Cmn}'s been playing. You haven't, not really, not for weeks.

And that's not even the worst of it. The worst of it is that he's good. You've looked for something. You've watched it all twice, late, with the sound off, looking for something.

He gets into the ice bath next to yours. He puts a bottle of water on the edge, on your side, without a word, because he's seen that you've forgotten yours.

You'd like to hate him so much. He isn't giving you anything to work with.`, [
  [() => cpWon() ? '"I\'ll show you. Stay behind tomorrow"' : 'Drink the water', { team: 6, mor: 3 }, 0, () => cpWon() ? `It's got a different angle, the other side. It's like writing with the wrong hand.

You stay out there for an hour. You show him where the ball comes from. He shows you something with his hip that you've never seen before and that you're going to steal on Saturday.

[{cmn}] "You know I'm still after yours," he says on the way in.

"I know."

[{cmn}] "Just so you know."

He holds the door open for you.` : `It's cold. It's just water.

"How do you do the one with the hip?" you say.

He looks at you. He's trying to work out if it's a trick.

Then he shows you, in the ice, up to his chest in it, with both hands, water everywhere, and {kit} shouting from next door that somebody's got to mop that up. You try it on Thursday. It works on everybody but him.`, { do: () => { S.comp.end = 1; bump('mgr', 2); }, fact: () => cpWon() ? 'You kept your place ahead of {cmn}. He asked to play on the other side, and you showed him how' : '{cmn} took your place. In the ice bath you asked him to show you his trick with the hip, and he did', why: 'He showed you the one with the hip' }],
  [() => cpWon() ? '"They paid all that and you\'re asking *me*?"' : '"Enjoy it. I\'m coming back for it"', { aura: 6, team: -1, mor: 2 }, 0, () => cpWon() ? `He turns his head. It's the only bit of him that still moves.

[{cmn}] "I'm not asking you," he says. "I'm telling you, so you don't read it on your phone."

He stands up. It pours off him.

[{cmn}] "That's more than anybody did for you," says {cmn}.

And that's true. You think about the barber's. You stay in there a good while longer than you should.` : `He leans his head back on the edge. He shuts his eyes.

[{cmn}] "I'd be worried if you weren't," says {cmn}.

There's no needle in it at all. He means it. It's quite possibly the nicest thing anybody's said to you since August.

You're so angry you stay in for eleven minutes. The physio writes it up on the board. It's a record.`, { do: () => { S.comp.end = 1; }, fact: () => cpWon() ? 'You kept your place ahead of {cmn}, and you let him know it. He told you himself that he was changing sides, so that you would not read it on your phone' : '{cmn} took your place. You told him you are coming back for it, and he said he would be worried if you were not', why: () => cpWon() ? 'More than anybody did for you' : 'Eleven minutes in the ice' }],
  [() => cpWon() ? 'Say nothing. Pass him the towel' : 'Get out. Go and see {coach}', { mgr: 3, team: 2 }, 0, () => cpWon() ? `He takes it. He puts it round his neck.

You sit there, the two of you, looking at the wall. There's a poster on it about washing your hands.

[{cmn}] "What did you do with your hair that day?" he says after a while. "{Kit} told me."

So you tell him about the half a haircut. He laughs so hard that he goes under.` : `You leave wet footprints all the way down the corridor. You're in his office in a towel. He looks at the footprints before he looks at you.

[{coach}] "Well?" says {coach}.

"What do I have to do?"

He's got a list. He's had it for weeks. It's in the top drawer, it's got your name on it, and there's three things on it.

[{coach}] "I've been waiting for you to come and ask," he says. "Sit down. No. Don't sit down. You're wet."`, { do: () => { S.comp.end = 1; }, fact: () => cpWon() ? 'You kept your place ahead of {cmn}. You passed him the towel and told him about the half a haircut' : '{cmn} took your place. You went to {coach} in a towel and asked what you have to do. He had a list ready', why: () => cpWon() ? 'A poster about washing your hands' : 'There were three things on the list' }]
]);

// ---------- hello and goodbye ----------
SCN('wl_1', { n: 'Where do you want it?', k: 'mates', who: '', bg: 'dressing', w: 'His first day', c: () => S.wls && clubOfP(S.wls.k) === S.club }, () => `They've put him next to you. {Kit} had to move a radiator.

{Wsn}.${S.wls.fee ? ` €${S.wls.fee}m.` : ''} There were ${S.wls.fee > 70 ? 'thirty' : 'nine'} thousand people here on Tuesday to watch him hold up a shirt, and there's a bakery in {nb} that's already named something after him.

He's sitting there in his socks, looking at the floor. He looks like anybody looks on a first day.

[{wsn}] "One question," says {wsn}. "Where do you want it?"

It takes you a second. He means the ball.`, [
  ['"To feet. Always to feet"', { team: 4, mor: 2 }, 0, `He nods. He doesn't write it down. You think, he'll forget that.

Eleven minutes into training there's a ball. It comes through six pairs of legs, along the ground, and it stops, it actually *stops*, on your right foot, like a dog that's been told to.

He's forty metres away. He's already turned round and he's walking.

[{pal}] "Oh, we're going to have *fun*," says {pal}.`, { do: () => { S.lnk = { k: S.wls.k, n: S.wls.n, w: 'to feet' }; }, fact: 'On {wsn}\'s first day he asked you where you want the ball. To feet, you said', why: 'It stopped on your foot like a dog' }],
  ['"In behind. Early. Don\'t look, just hit it"', { team: 3, aura: 3 }, 0, `[{wsn}] "How early?"

"Before you know I'm there."

That makes him smile.

The first four go into the car park. {Kit} makes a list of the cars. The fifth one comes down over your shoulder in the exact place where you're about to be, and for a moment nobody on that pitch says anything.

[{wsn}] "Earlier?" he shouts across.`, { do: () => { S.lnk = { k: S.wls.k, n: S.wls.n, w: 'in behind, early' }; }, fact: 'On {wsn}\'s first day he asked you where you want the ball. In behind and early, you said. The first four went into the car park', why: 'Four cars, one pass' }],
  ['"Where do *you* want it?"', { team: 6, mor: 2, mgr: 1 }, 0, `He looks up. It's the first time he's looked up since he came in.

[{wsn}] "Nobody's asked me that since I was about twelve," says {wsn}.

He takes your water bottle and his own, and a roll of tape, and he puts them on the floor. That's you. That's me. That's the one who thinks he's marking us. You're down there on your knees, the two of you, pushing a roll of tape about, when {coach} walks in.

{Coach} looks at it for a moment. He moves the tape ten centimetres to the left, and he walks out again.`, { do: () => { S.lnk = { k: S.wls.k, n: S.wls.n, w: 'worked out on the dressing-room floor' }; }, fact: 'On {wsn}\'s first day the two of you worked out a move on the dressing-room floor with two bottles and a roll of tape', why: 'Ten centimetres to the left' }]
]);
SCN('fw_1', { n: 'The bin bag', k: 'mates', who: '', bg: 'carpark', w: 'The players\' car park, a Monday', c: () => S.fwd }, `You'd think there'd be a ceremony. There's a bin bag.

{Fwn}'s got everything in it. Boots, flip-flops, a framed photo with a crack in the glass, half a bottle of somebody else's shampoo. It's {fwt}. He heard yesterday at lunch. The plane's at four.

[{fwn}] "I was going to write something in the group," says {fwn}. "Then I thought, no. They'll only send me that sticker."

He's got the bag in one hand. He's got a whole other arm free, and neither of you knows what you're supposed to do with it.`, [
  ['Hug him. Bin bag and all', { mor: 2, team: 3 }, 0, `The bag splits.

So you're on your knees in the car park, the two of you, collecting flip-flops. The shampoo's gone under {coach}'s car.

[{fwn}] "Leave it," says {fwn}.

"That's a good shampoo."

[{fwn}] "It's *yours*," he says.

You look at it. It's yours. You've been looking for that since March.`, { do: () => fwKeep(), fact: '{fwn} left for {fwt} with a bin bag. It split when you hugged him. It had your shampoo in it', why: 'It was your shampoo' }],
  ['Drive him to the airport', { mor: 3, fit: -2 }, 0, `You take the long way. He doesn't say anything, and he knows it's the long way.

He plays the song, the terrible one, the one he's had on in that dressing room every single morning for as long as you've been there. You've begged him. You've hidden the cable. You know every word, and you sing every word, with the windows down.

At departures he pulls something out from under the seat. It's the fines box. It rattles.

[{fwn}] "Eleven hundred," says {fwn}. "Don't let {pal2} near it."

The car's very quiet on the way back. You put the song on again.`, { do: () => fwKeep(1), fact: 'You drove {fwn} to the airport the day he left for {fwt}. He gave you the fines box and told you who not to trust with it', why: 'You put the song on again' }],
  ['"You owe me two hundred"', { aura: 2, team: 2, mor: 1 }, 0, `[{fwn}] "I owe you a hundred and fifty," says {fwn}.

"Two hundred. The thing with the pigeon."

[{fwn}] "The pigeon was a *draw*."

You're both shouting. {Kit}'s come out to look. It goes on for ten minutes, and it's the best goodbye anybody could've thought of, because at the end he's got to run for the taxi and there's no time left for the other one.

There's an envelope in your locker on Tuesday. It's got a hundred and fifty in it, and a drawing of a pigeon.`, { do: () => { fwKeep(); S.cash += 150; }, fact: '{fwn} left for {fwt} still arguing about the pigeon. He paid you a hundred and fifty of the two hundred', why: 'The pigeon was a draw' }]
]);
function fwKeep(box) { const n = S.fwd.n, c = S.chat.find(x => x.n === n && !x.grp); if (!c) { BUF.off = 1; addChar({ id: 'm' + S.fwd.k, k: S.fwd.k, n, role: 'Used to play with you, now at ' + S.fwd.to, d: 'An old team-mate. Friendly football talk and old jokes.', tr: 70 }); BUF.off = 0; } else c.role = 'Used to play with you, now at ' + S.fwd.to; if (box) S.fbox = 1; }

// ---------- rumours ----------
// S.rum = [{ k, to, at, p, me, cm }]. Some come true in the next window (trade.js), some never had a word of truth in them.
const RUMT = [(n, a, b) => `${b} have asked about ${n}. ${a} said no. ${b} asked again.`, (n, a, b) => `Hearing ${n} to ${b} is more than talk. People close to it say "advanced". People close to it always say "advanced".`, (n, a, b) => `${n}'s people were seen in a hotel in ${b}'s city today. They ordered for four.`, (n, a, b) => `${a} want to keep ${n}. ${b} want to know how much it costs to stop wanting that.`, (n, a, b) => `${n} to ${b}: personal terms no problem. Everything else is a problem.`, (n, a, b) => `${b} have cleared a locker. I'm hearing ${n}.`];
function rumour(o = {}) {
  const w = S.s > 6 && S.s < 20 ? 1 : 0, l = [], me = S.club, seen = new Set((S.rum || []).map(r => r.k)); cached(); S.st.forEach(x => { const a = S.y - x.by, d = x.o - need(R(x.c)); if (x.c && x.c !== me && !seen.has(x.k) && x.o > 81 && a < 33) l.push([x.k, 1 + Math.max(0, d)]); }); squadOf(me).forEach(p => { if (!seen.has(p.k) && p.age > 18) l.push([p.k, (S.pals.includes(p.n) ? 3 : 1) * (p.o > need(R(me)) ? 1.6 : .8)]); });
  const cm = o.cm || !S.comp && chance(.16), P = squadOf(me), pool = cm ? S.st.filter(x => x.c && x.c !== me && x.pos === S.p.pos && x.o >= ovr() - 2 && x.o < ovr() + 7 && S.y - x.by < 31 && !RIVX(x.c, me) && R(x.c) < R(me) + 1.5 && !seen.has(x.k)) : []; let k, to; if (pool.length) { k = pick(pool).k; to = me; } else { if (!l.length) return null; k = o.k || wpick(Object.fromEntries(l)); const p = person(k), A = clubOfP(k), c = []; for (const g in S.lg) if (DATA.leagues[g].q > .8 || p.age > 32) S.lg[g].forEach(x => { const d = need(R(x)) - p.o; if (x !== A && x !== me && !RIVX(x, A) && d > -5 && d < 4 && R(x) > R(A) - (p.age > 30 ? 9 : 2)) c.push([x, R(x) - 60]); }); if (!c.length) return null; to = wpick(Object.fromEntries(c)); }
  const p = person(k), A = clubOfP(k), r = { k, n: p.n, from: A, to, at: stamp(), p: to === me ? .4 : .34, ...(to === me && p.pos === S.p.pos ? { cm: 1 } : {}) }; S.rum = [r, ...(S.rum || []).filter(x => stamp() - x.at < 60)].slice(0, 8); chirp('Transfer Radar', 'radar', RUMT[hsh(k + S.s) % RUMT.length](p.n, A, to)); if (w || chance(.5)) paper(`${sn(p.n)}: ${to}?`, pick([`One source says it's done. Another says it's nonsense. It's the same source.`, `${A} deny it. ${to} deny it. The man himself liked a photo of the beach.`, `It's a matter of price, says somebody who doesn't have to pay it.`]), { o: outOf('tab'), y: 't' });
  if (A === me && S.pals.includes(p.n)) { S.rmx = r; if (prNow() - (S.rmd || -99) > 40) { S.rmd = prNow(); later('rm_pal', 1); } } else if (r.cm && !S.comp && prNow() - (S.rmd || -99) > 30) { S.rmx = r; S.rmd = prNow(); later('rm_cm', 1); } return r;
}
// Your own name on the front page. Nobody has asked you anything.
function rumourMe() {
  if (S.loan || age() < 17 || S.fame < 24 || S.rme && stamp() - S.rme.at < 70) return 0; const l = clubFor(ovr() + 1, -4, 4, [S.club]).map(a => a[0]).filter(c => !RIVX(c, S.club) || chance(.3)); if (!l.length) return 0; const to = l.sort((a, b) => R(b) - R(a))[ri(0, Math.min(3, l.length - 1))]; S.rme = { to, at: stamp() }; S.rmx = { n: S.p.n, to, me: 1 }; chirp('Transfer Radar', 'radar', `${S.p.n} to ${to}: agreement on personal terms, I'm told. Clubs still talking.`); later('rm_me', 1); return 1;
}
SCN('rm_pal', { n: 'Four rows in front', k: 'mates', who: '', bg: 'busjam', w: 'On the bus', c: () => S.rmx && !S.rmx.me && clubOfP(S.rmx.k) === S.club }, () => `It goes down the bus like a cold. One phone first, then the one next to it, then they've all got it.

*${sn(S.rmx?.n || '').toUpperCase()} TO ${(S.rmx?.to || '').toUpperCase()}: TALKS.*

He's four rows in front of you. He's got his headphones on, and he isn't listening to anything. You can see the little light on them, and it's off.`, [
  ['Go and sit next to him', { team: 4, mor: 1 }, 0, `He takes one side off.

"Is it true?"

[{rmn}] "I found out from my cousin," says {rmn}. "My cousin found out from a *taxi driver*."

You look out of the window for a bit, the both of you. It's a motorway. There's nothing to see on it.

[{rmn}] "Do you know what's strange?" he says. "I looked up what the houses cost."

He puts the headphones back on. He gives you one side.`, { fact: 'The whole bus read that {rmn} is going to {rmt}. He had heard it from his cousin. He had already looked up what the houses cost', why: 'He had looked up the houses' }],
  ['Put it in the group', { team: 3, aura: 1 }, 0, `*who's getting his parking space,* you write.

It takes eight seconds. Then it's all of them at once. {Pal2} wants the space. {Kit} wants the slippers. Somebody's already put the coffee machine up for auction.

Four rows in front there's a pair of shoulders that starts to shake.

[{rmn}] "I'm still HERE," he shouts, without turning round.

[{pal2}] "For now," says {pal2} from the back.`, { grp: [() => S.pals[1], 'i have measured the parking space. my car fits'], fact: 'When the papers wrote that {rmn} is going to {rmt}, you put his parking space up for auction in the group', why: 'For now' }],
  ['Leave him be', { mor: -1, mgr: 1 }, 0, `You look at the back of his head for three hours.

At the hotel he's the last one off. He stops next to you on the steps with his bag.

[{rmn}] "You were the only one who didn't ask," says {rmn}.

You can't tell if that's a thank you. He goes in. The doors shut behind him, and they open again, because there's nobody there.`, { fact: 'When the papers wrote that {rmn} is going to {rmt}, you were the only one on the bus who did not ask', why: 'The only one who did not ask' }]
]);
SCN('rm_me', { n: 'A house with a pool', k: 'drama', who: '', bg: 'kitchen', w: 'Ten past seven in the morning', c: () => S.rmx?.me && !S.must }, () => `You're going to {rmt}. It says so on your phone. It says you've agreed terms, it says what they are, and it says you've already looked at a house with a pool.

You're in your kitchen. You're eating cereal out of a saucepan.

There's eleven missed calls. Four of them are ${ch('mom') ? 'your mother' : 'your family'}. One's a man who sells pools.`, [
  ['Post a photo of the saucepan', { fans: 5, mor: 2, fame: 2 }, 0, `*Big news. We're out of bowls.*

That's all. That's the whole post.

It's got two million likes by the time you've washed up the saucepan. Somebody's made a song out of it. At training there's a stack of bowls on your peg, forty of them, different sizes, and nobody's saying a word.

[{dir}] "I had a heart attack at quarter past seven," says {dir}. "And another one at twenty past, for a different reason."`, { post: ['kitchen', "Big news. We're out of bowls."], fact: 'The papers had you going to {rmt}. You posted a photo of your saucepan: "Big news. We are out of bowls"', why: 'Forty bowls on your peg' }],
  ['Say nothing. All day', { aura: 5, fans: -3 }, 0, `You don't post. You don't answer. You train, you shower, you drive past forty microphones with the window up.

By four o'clock {dir}'s standing by your car. He's got no jacket on. It's raining.

[{dir}] "I'm not asking," says {dir}.

You don't say anything.

[{dir}] "I'm just wondering," he says, and the water's running down his nose, "if you'd have a minute this week. To talk about a number."`, { do: () => rmPay(), fact: 'The papers had you going to {rmt}, and you said nothing at all for a day. By four o\'clock {dir} was standing in the rain by your car, wanting to talk about a number', why: 'Nothing is the most expensive thing you can say' }],
  ['Like it. By accident', { aura: 7, fans: -6, mgr: -3, fame: 3 }, 0, `Your thumb slips. That's your story. You undo it after four minutes, which is about three minutes and fifty seconds longer than an accident.

There's a screenshot. There's a hundred thousand screenshots.

[{coach}] "Did your thumb slip?" says {coach} at training.

"My thumb slipped."

[{coach}] "Mm," he says. "Mine slips too. When I'm writing the team sheet."

There's a number you don't know on your phone that night. It starts with *their* country code.`, { do: () => rmCall(), fact: 'The papers had you going to {rmt}. You liked the post for four minutes, by accident', why: 'About three minutes fifty too long' }]
]);
function rmPay() { if (S.loan || S.off.some(o => o.t === 'renew')) return; const o = renewOffer(); o.w = Math.round(o.w * 11) / 10; S.off.push(o); S.q.push({ t: 'renew' }); }
function rmCall() { const c = S.rmx?.to; if (!c || !CLUB[c] || S.off.some(o => o.c === c)) return; const o = mkOffer(c, S.loan ? 'loan' : 'buy'); S.off.push(o); if (windowOpen()) S.q.push({ t: 'offers', n: 1 }); }
SCN('rm_cm', { n: 'Your position, in bold', k: 'drama', who: '', bg: 'dinner', w: 'Under the table, at lunch', c: () => S.rmx?.cm && clubOfP(S.rmx.k) !== S.club && !S.comp }, () => `*{club} want {rmn}.*

It's got a photo of him, and a photo of {dir} getting out of a car, and an arrow between them. And underneath, in bold, there's what he plays.

It's what you play.

{Pal}'s reading it too. He's got his phone under the table like a boy at school. He sees that you've seen it, and he starts to talk very fast about the soup.`, [
  ['Ask {coach} to his face', { mgr: 4, aura: 2 }, 0, `[{coach}] "Do you read everything?" says {coach}.

"Only the bits in bold."

He puts his fork down.

[{coach}] "I get asked for a list," he says. "Every window. I write down who I want. Your position's empty on it." He picks the fork up. "It's empty because I think it's taken. You've got till the window to make me look clever."

The soup's cold. It's still the best lunch you've had in weeks.`, { do: () => rmCool(.5), fact: 'The papers said {club} want {rmn} for your position. {coach} told you your position is empty on his list, because he thinks it is taken', why: 'Empty, because it is taken' }],
  ['Send it to {rmn}: "Looks like we\'re flatmates"', { team: 1, aura: 4, fame: 1 }, 0, `Two minutes. Then:

*I read it at the dentist's,* writes {rmn}. *I couldn't even say anything*

And then: *Is the coffee any good there?*

You look at the machine. It's got a sign on it, OUT OF ORDER, and somebody's written underneath, *like you*.

*Terrible,* you write. *Don't come*`, { fact: 'The papers said {club} want {rmn} for your position. You wrote to him yourself and told him the coffee is terrible', why: '"Terrible. Don\'t come"' }],
  ['Train. Say nothing. Train', { fit: -4, mgr: 5 }, 0, `Extra finishing. Extra running. The extra thing with the rubber bands that nobody does because it makes you look like a man being robbed.

Nobody says anything to you about it, and you don't say anything to anybody.

On the Friday there's a note on your peg, in {coach}'s handwriting. It's one line.

*I read the paper too. Keep going.*`, { do: () => rmCool(.35), fact: 'The papers said {club} want {rmn} for your position. You trained twice a day and said nothing. {coach} left a note on your peg: keep going', why: 'He reads the paper too' }]
]);
const rmCool = p => { const r = (S.rum || []).find(x => x.k === S.rmx?.k && x.cm); if (r) r.p *= p; };
