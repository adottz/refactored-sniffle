// Road to GOAT: how your country runs while you play. Who is on the list, what a cap does, what they pay you, what the reporters want to know, and the page where you can ring them yourself.

const ntMe = () => S.p.n.toLowerCase().replace(/[^a-z0-9]/g, '') + S.p.num, ntKey = () => { const sl = SLOTS[S.s]; return sl?.t === 'I' ? S.y + '-' + sl.w : ntWin()?.k; }, ntOn = () => { const k = ntKey(); return !!k && S.cu?.[k] === 1 && !!ntS().my; };
const ntGod = () => gOn() && !!S.god.cu;

// ---------- the rule: once, and only while it does not count ----------
function ntSwNo(n) {
  if (gOn()) return ''; const N = ntS(), z = Object.keys(N.c).find(k => k !== n && N.c[k].ca); if (!z) return ''; const c = N.c[z], of = natThe(z); if (N.sw && N.sw !== n) return 'You have already changed countries once. Nobody gets a second one'; if (N.sw === n) return '';
  if (c.fin) return `You played at a tournament for ${of}. That one is for life`; if (c.ca > 3) return `${c.ca} games that count for ${of}. Three is the limit`; if (c.la >= 21) return `You were ${c.la} when you played one that counts for ${of}`; if (S.y - c.ly < 3) return `Three years have to pass since your last one that counted for ${of}`; return '';
}
const ntTied = n => { const c = ntc(n); return !!c.ca; };

// ---------- on the list ----------
const ntGo = n => { const k = ntKey(); if (k) S.cu = { [k]: 1 }; ntLog(n, 'go'); };
function ntPull(n) { const k = ntKey(), c = ntc(n); if (k) S.cu = { [k]: 0 }; c.m = clamp(c.m - 4 - (c.pl || 0) * 2, 0, 100); c.pl = (c.pl || 0) + 1; ntLog(n, 'pull'); { const z = ntFree(); z && ntQ(z, n, 1); } if (c.pl > 2 && ntM(n) > .6) { const b = BUF.off; BUF.off = 1; ntS().now = n; paper(tf('Again'), tf(`That's the third time {last}'s been tired the week {nat} play. {fed} says it's a coincidence. He's asked us to write down how he said it.`.replace('He\'s asked', '{Feds}\'s asked').replace('how he said', 'how {feds} said')), { o: `${natAdj(n)} press`, y: 'o' }); BUF.off = b; } }
function ntRet(n) { const N = ntS(), c = ntc(n), k = ntKey(); c.st = 'shut'; c.why = 'done'; c.at = prNow(); if (N.my === n) N.my = ''; N.rt = 1; if (k) S.cu = { [k]: 0 }; ntLog(n, 'ret'); fact(tf(`You retired from international football after ${gNp(c.ca + c.fr, 'game')} for {nat}`)); c.pb = prNow() + 1; }
const ntOff = n => { const k = ntKey(); if (k) S.cu = { [k]: 0 }; };

// Before every pair of international dates, about a week ahead, exactly once: who is on whose list.
function ntRound() {
  const N = ntS(), w = ntWin(); if (!w || N.wk === w.k || S.ps || N.rt || S.over) return 0; const left = SLOTS.slice(S.s, w.i).filter(x => x.t === 'L').length; if (left > 1) return 0; N.wk = w.k; for (const k in N.c) if (N.c[k].st === 'wait' && prNow() - (N.c[k].at || 0) > 9) N.c[k].st = 'open'; S.cu = { [w.k]: 0 }; const n0 = prNow(), hurt = S.p.inj > left + 1 && !ntGod();
  if (N.my) {
    const n = N.my, c = ntc(n); N.now = n; if (hurt) { fedId(n); msg('n_fed_' + n, tf(ntBy({ a: `They told me about it. I've lit a candle. It's one of those with batteries.`, u: `Healing vibes only! 🦅`, b: `The whole street's rubbing its own leg.`, c: `Get well. Next one's in the calendar.`, d: `He says get well. He says get well *quickly*.` }))); return 0; }
    if (!ntGod() && ntWant(n) + rnd() * 3 + 2.5 < 0) { ntNowQ('nt_drop', n); return 1; } S.cu[w.k] = 1; if (c.ca + c.fr === 0) return 0;
    const z = natL().find(x => x !== n && ntc(x).st !== 'shut' && !(ntc(x).nx > n0) && !ntc(x).tw && !ntSwNo(x) && ntWant(x) > -1); if (z && !c.ca && chance(.5)) { ntc(z).tw = 1; fedId(z); ntNowQ('nt_two', z); }
    if ((c.ls = (c.ls || 0) + 1) > 3 && chance(.72)) { fedId(n); msg('n_fed_' + n, tf(ntBy({ a: `{nx1} and {nx2}. I've got the car running. The other window's gone as well now`, u: `You're IN! {Nx1} + {nx2} 🦅 Please complete the pillow survey`, b: `{Nx1}! {Nx2}! The street says hello. The dog says hello.`, c: `Monday. Noon. {Nx1}, {nx2}.`, d: `Monday. Black bag.` }))); return 0; }
    ntNowQ(bigC() && w.w < 30 && c.ca + c.fr > 2 && n0 - (N.ham || -200) > 150 && chance(.4) ? (N.ham = n0, 'nt_ham') : 'nt_list', n); return 1;
  }
  if (hurt) return 0; const l = natL().filter(n => { const c = ntc(n); return !/^(shut|left|wait)$/.test(c.st) && !((c.nx || 0) > n0) && !ntSwNo(n) && (ntGod() || ntWant(n) + rnd() * 3 > 0); }).sort((a, b) => (b === S.p.nat) - (a === S.p.nat)); if (!l.length) return 0;
  ntNowQ('nt_call', l[0]); if (l[1]) N.nxt = { n: l[1], at: n0 + ri(1, 2) }; return 1;
}
// Runs once after every date in the calendar. Most of the time there is nothing to do.
function ntStep() {
  if (S.ps || S.over) return; const N = ntS(), f1 = typeof dOn === 'function' && dOn() && nxF1(), sl = SLOTS[f1 && SLOTS[f1.i].t === 'I' ? f1.i : S.s]; ntTick(); if (S.q.some(q => q.t === 'nt')) return; if (ntRound()) return;
  if (sl?.t === 'I' && !SK.on) {
    const n = N.my || N.now, c = ntc(n); if (ntOn()) { N.now = n; if (!sl.r && !c.cp) { c.cp = 1; ntNowQ('nt_camp', n); return; } if (sl.r && !c.md && ntOth(n)) { c.md = 1; ntNowQ('nt_mid', n); return; } }
    else if (!sl.r && S.p.inj < 2 && N.fr !== S.y + '-' + sl.w) { N.fr = S.y + '-' + sl.w; const z = !N.q.some(x => /free/.test(x.id)) && chance(natL().some(x => ntc(x).r) ? .85 : .45) && ntFree(); if (z) { N.now = N.now || S.p.nat; ntNowQ(z, N.now); return; } }
  }
  if (!S.q.length) ntDue();
}
// The clubs send you to a tournament or they don't. Your country has to ask.
function ntTour() {
  const N = ntS(), T = n => S.tr.find(t => !t.club && t.t.includes(n)), l = (N.my ? [N.my] : natL()).filter(n => T(n) && !/^(shut|left)$/.test(ntc(n).st) && !ntSwNo(n)); if (N.rt) return; const t0 = l.find(n => gT(T(n).k)); if (t0) { S.p.inj = 0; S.mytour = T(t0).k; if (S.p.nat !== t0 || !N.my) ntYes(t0, { q: 1, tour: 1 }); return; }
  const n = l.find(n => ntGod() || ntWant(n) + 1 > 0 && S.p.inj < 3); if (n) { const c = ntc(n); if (!N.my && c.st === 'no' && c.why !== 'late' && c.r > 1 && c.m < 30) return; N.tr = T(n).k; fedId(n); ntNowQ('nt_tour', n); return; }
  if (N.my && T(N.my)) S.q.push({ t: 'snub', k: T(N.my).k }); else if (N.my && S.tr.some(t => !t.club)) S.q.push({ t: 'noqual' });
}

// ---------- what a cap does ----------
function ntPlayed(M) {
  const f = M.fx, n = S.p.nat, N = ntS(), c = ntc(n), tie = f.comp === 'T' || /Qualif/.test(f.name || ''); if (!f.nat || f.comp === 'F') return; N.my = N.my || n; c.st = 'in'; if (tie) { c.ca++; c.la = age(); c.ly = S.y; if (f.comp === 'T') c.fin = 1; if (c.ca === 1 && natL().length > 1) { fact(tf(`You played one that counts for ${natThe(n)}. From now on it's them`)); M.tied = 1; } } else c.fr++;
  const p = NTPAY[ntKd(n)], v = Math.round(p[0] + (M.win > 0 ? p[1] : 0)), d = c.deal; S.cash += v; M.np = v; if (d?.per) { S.cash += d.fee; M.np += d.fee; } c.m = clamp(c.m + 1 + (M.r - 6.6) * 2 + M.s.g * 2, 0, 100); if (NAT[n].conf !== DATA.leagues[lgOf(S.club)]?.conf && f.rd === 'Second match') S.p.fit = clamp(S.p.fit - 8, 15, 100);
}
// A contract with a phone company runs out like any other.
const ntPay1 = () => { const N = S.nt; if (!N) return; for (const n in N.c) { const d = N.c[n].deal; if (!d || d.per) continue; if (N.my === n) S.cash += Math.round(d.fee / 38); else if (!d.off) { d.off = 1; const b = BUF.off; BUF.off = 1; ch('agent') && msg('agent', `${d.b} have taken you down. all eleven floors. they did the ears last`); BUF.off = b; } } };
// Caps are worth something: a player who has been stamped costs more. Up to fifteen per cent, less for a small country.
const ntVal = () => { const N = S?.nt; if (!N?.my) return 1; const c = N.c[N.my]; return 1 + clamp(((c?.ca || 0) * 1.4 + (c?.fr || 0) * .7) * .012, 0, .15) * clamp(NR(N.my) / 80, .7, 1.1); };

// ---------- what they want to know about it in the press room ----------
PRTOP.nt = [`{Offi1} is waiting for you with a page of notes, and she never has notes. "They're going to ask you about {nat}," she says. "All of them. I've counted eleven flags." She hands you a sentence she's written for you. It's a very good sentence. You fold it up and put it in your sock.`, `There's a camera in there you haven't seen before, with a sticker from {nat} on it. The man behind it has slept in the airport. You can tell by which side of his hair is flat. "They're not angry," says {offi1}, at the door. "He's just come a long way to hear it."`];
PRTI.nt = 'You said no'; PRQN.nt = 4; PRTI.nat = 'Another flag'; PRTOPIC.unshift(['nt', /\b(?:national (?:team|side|squad)|my country|for (?:my|the) country|call(?:ed)?[- ]?up|international|federation|d(?:ominican)?s? republic|dominican|usa|usmnt|america)\b/i]);
const ntHotN = () => { const h = S.nt?.hot; return h ? h.n : ''; }, ntPrQ = f => () => { const n = ntHotN(); if (!n) return false; ntS().now = n; return f ? f(n) : true; };
PQ('nt1', 'nt', 'r_old', ntPrQ(), () => tf(`Why don't you want to play for {nat}?`), [
  [`"I play for money. That's all I do."`, { aura: 7, fame: 3, fans: -1 }, `It goes so quiet that you can hear somebody put the lid on a pen. He looks at what he's written down. He reads it back to you, slowly, to be sure. You nod.

"Thirty-one years," he says. "You're the first one who's *said* it."`, ['"I play for money"', () => 'NO CASH, NO CAP'], { h: 3, fu: 'nt1b', do: () => ntTold('money') }],
  [`"It's sixty games a year. Somebody's got to look after these legs."`, { mgr: 3, fans: 1 }, `He looks over his glasses, over the table, at the legs. "They look all right to me," he says. But he writes it down.`, '"Somebody has got to look after these legs"', { do: () => ntTold('legs') }],
  [`"I told them. I didn't tell them so they'd tell *you*."`, { aura: 4 }, `"No," he says. "They told me for free." It gets a laugh. It isn't your laugh.`, '"I told them. Not you"', { h: 1 }]
]);
PQ('nt1b', 'fu', 'r_num', 0, `So there's a number. What is it?`, [
  [`"There's always a number."`, { aura: 4, fame: 2 }, `He nods at that. He's a man who's always thought so. He draws a line under it with a ruler. He's brought a *ruler*.`, '"There is always a number"', { h: 1 }],
  [`"You couldn't afford the question."`, { aura: 5, fans: -2, fame: 2 }, `He looks in his jacket. He actually looks. He finds eleven euros and a mint, and he puts them on the table in front of you, and that's the photo, that's the one they all use.`, ['Eleven euros and a mint', 'SOLD! FOR €11 AND A MINT'], { h: 2 }],
  [`"They never named one. That's sort of the point."`, { fans: 2, mor: 1 }, `He stops writing. He hadn't thought of it that way round. You can see him thinking of it that way round.`, '"They never named one"']
]);
PQ('nt2', 'nt', 'r_far', ntPrQ(n => ntHer(n)), `My mother asked me to ask you why.`, [
  [`"Tell her I'm sorry. She isn't the one I said no to."`, { fans: 6, mor: 2 }, `It's a bad line, and there's a delay on it. You can hear somebody in the background asking what you said.`, '"Tell her I am sorry"', { do: () => { ntS().now = ntHotN(); ntMood(8); } }],
  [() => tf(ntKd(ntHotN()) === 'a' ? `"Tell her they pay a hundred dollars a day."` : `"Tell her it's a job. She'll understand a job."`), { aura: 4, fans: -2 }, `She tells her. You can hear it, in the language you got shouted at in as a kid. Then there's a long bit where nobody says anything. "She says she'd have done it for the bus fare," says the reporter.`, '"Tell her it is a job"', { h: 2, do: () => ntTold('money') }],
  [`"What's she cooking?"`, { fans: 5, aura: 1 }, `She asks. It takes a while. It's got plantains in it, and you find out about the plantains in detail, live, in front of forty people, from a woman who never wanted to be on the phone.

"She still wants to know why," says the reporter, at the end.`, 'What she is cooking']
]);
PQ('nt3', 'nt', 'r_riv', ntPrQ(), () => tf(`If {nat} had paid double, which hand would you have put on your heart?`), [
  [`"Whichever one was free."`, { aura: 5, fans: 1 }, `He'd had the next question ready. He has to look for it. With him, that's as good as a goal.`, '"Whichever one was free"', { h: 1 }],
  [`"I'd have needed the other one to count."`, { aura: 6, fame: 3, fans: -3 }, `Somebody at the back drops a coffee. {Offi1} has closed her eyes.`, ['"I would have needed the other one to count"', 'HAND ON WALLET'], { h: 3, do: () => ntTold('money') }],
  [`"Do they ask you that? When you change newspapers?"`, { aura: 4, team: 1 }, `He's changed newspapers three times. Everybody in the room knows that. You didn't, but nobody's ever going to believe you.`, 0, { h: 1 }]
]);
PQ('nt4', 'nt', 'r_club', ntPrQ(), () => tf(`The people upstairs must be sending you flowers.`), [
  [`"Fruit. It was fruit."`, { fans: 4, aura: 1 }, `It's true, so nobody believes it. By tonight there'll be a pineapple on every seat in the north stand. You don't know that yet.`, 'The pineapple'],
  [`"I didn't ask anybody here. I told them."`, { aura: 3, mgr: 1 }, `At the back, {dir} is looking at his shoes and almost smiling.`, '"I did not ask, I told them"'],
  [`"They'd have let me go. I didn't want to."`, { mgr: 2, fans: -1 }, `That's the end of the story where it's somebody else's fault. She crosses out two lines.`]
]);
PQ('nt5', 'nt', 'r_num', ntPrQ(n => !!ntOth(n) && ntc(ntOth(n)).st === 'open'), () => tf(`{Oth} are watching this. What do you say to them?`), [
  [`"They know where I live."`, { aura: 4, fame: 2 }, `He writes it down. He looks up {oth}'s next two matches. He writes those down as well, right underneath.`, () => tf('"They know where I live"'), { h: 1, do: () => { const o = ntOth(ntHotN()); if (o && !ntc(o).n) ntS().nxt = { n: o, at: prNow() + 1 }; } }],
  [`"Same price."`, { aura: 5, fans: -2 }, `"Same price as *what*?" he says. "They didn't pay you."

"Exactly," you say.`, '"Same price"', { h: 2, do: () => ntTold('money') }],
  [`"Hi, Mom."`, { fans: 6, mor: 2 }, `You wave at the camera. Forty people turn round and look at the camera. It's a very small camera.`, 'Hi, Mom']
]);
PQ('nt6', 'nt,any', 'r_old', () => S.nt?.saw && prNow() - S.nt.saw < 12 && !!ntHotN(), () => { ntS().now = ntHotN(); return tf(`They played without you. Did you watch?`); }, [
  [`"Yes."`, { fans: 3, mor: -1 }, `He waits for the rest of it. He's good at waiting. But there isn't any more, and in the end he's the one who nods.`, '"Yes"'],
  [`"With the sound off."`, { fans: 2, aura: 3 }, `He writes it down like that, four words, and he doesn't put anything next to it. On Sunday it's the only headline on his page.`, '"With the sound off"'],
  [`"I had a thing."`, { fans: -3, aura: 1 }, `"What sort of a thing?" he says.

A melon, a sofa, a dentist. You can't remember which one you told whom.`, '"I had a thing"', { h: 1 }]
]);
PQ('nt7', 'nat', 'r_num', () => !!S.nt?.my && natL().length > 1, () => { ntS().now = S.nt.my; return tf(`You could've played for {oth}. Why {nat}?`); }, [
  [`"They asked first."`, { fans: 3, aura: 1 }, `"That's *it*?" he says. He'd left half a page free.`, '"They asked first"'],
  [`"Because my mother would've changed the locks."`, { fans: 7, mor: 2 }, `It isn't even a joke. You've seen her with a screwdriver.`, 'His mother and the locks'],
  [`"Read the contract."`, { aura: 5, fans: -4, fame: 2 }, `They laugh. Then they look at each other. Then one of them goes out to make a phone call.`, ['"Read the contract"', 'FLAG FOR SALE'], { h: 3, do: () => { ntS().money = 1; } }]
]);
PQ('nt8', 'nat', 'r_old', () => !!S.nt?.my, `Do you know the words?`, [
  [`"All of them. Even the verse nobody sings."`, { fans: 6, aura: 2 }, `He asks for the verse. You give him the verse, spoken, without any music. It's a strange verse. It's got a lot of blood in it. When you look up, one of the cameramen's got his cap off.`, 'The verse nobody sings'],
  [`"I know when to move my mouth."`, { fans: 2, aura: 3 }, `"That's more than most of them," he says.`, '"I know when to move my mouth"'],
  [`"I'll learn them if we win."`, { aura: 3, fans: -3 }, `He writes down the date. He always writes down the date.`, '"I will learn them if we win"', { h: 1 }]
]);
// What you say in there is the first thing they get to read about it at home.
function ntTold(why) { const N = ntS(), n = ntHotN(); if (!n) return; const c = ntc(n), n1 = N.now; N.now = n; if (why === 'money') { N.money = 1; c.why = 'money'; c.m = clamp(c.m - 6, 0, 100); } const b = BUF.off; BUF.off = 1; for (let i = 0; i < Math.max(1, ntLoud(n) - 1); i++) ntSay(n, why === 'money' ? 'm' : 'n', i); BUF.off = b; N.now = n1; }
// Does a conference about this happen today? Only if somebody has heard of it.
function ntPress(n, go1) { const N = S.nt; if (!N) return 0; if (N.hot && n - N.hot.at < 9 && n > N.hot.at) { N.now = N.hot.n; if (go1('nt', 30, .35 + ntM(N.hot.n) * .3 + S.fame * .003)) { N.hot.done = 1; return 1; } } if (N.hot && n - N.hot.at > 24) delete N.hot; const c = N.my && N.c[N.my]; if (c && c.pub && c.pub === c.at && n - c.at < 9 && go1('nat', 200, .5)) return 1; return 0; }

// ---------- your countries, on one page ----------
const NTST = { open: ['Has not rung', 'mut'], in: ['You play for them', 'ok'], no: ['You said no', 'no'], late: ['You said: later', 'mut'], wait: ['Waiting for your answer', 'mut'], left: ['You left', 'no'], shut: ['The door is shut', 'no'] };
const ntMd = m => m > 80 ? 'They\'d name a street after you' : m > 60 ? 'They like you' : m > 42 ? 'They are waiting' : m > 26 ? 'It hurt them' : m > 12 ? 'They\'ve stopped saying your name' : 'Nobody there picks up when it\'s you';
const ntTx = n => { const w = ntWant(n), c = ntc(n); return c.st === 'in' ? (ntOn() ? 'You\'re on the next list.' : 'They look again before the next break.') : w > 0 ? 'Good enough for them today.' : w > -5 ? 'Close. A few good weeks and they\'ll ring.' : w > -12 ? 'Not yet. They keep your name in a drawer.' : 'A long way off. Nobody there has a file on you.'; };
function ntPage() {
  const N = ntS(), l = natL(), w = ntWin(), H = N.h.slice(-8).reverse(), ev = { yes: 'You said yes to', no: 'You said no to', left: 'You left', pull: 'You pulled out for', go: 'On the list for', ret: 'You retired from' };
  return `<p class="mut" style="margin-bottom:14px">${l.length > 1 ? `You can play for ${l.map(n => esc(natThe(n))).join(' or ')}. Both of them can ring you, and you can say no to both.` : `You can play for ${esc(natThe(l[0]))}. They can ring you, and you can say no.`}</p>${l.map(n => { const c = ntc(n), s = NTST[c.st], caps = c.ca + c.fr, no = ntSwNo(n); return `<section class="card p ntc${N.my === n ? ' on' : ''}"><div class="row sp"><div class="row">${flag(n, 40)}<div><h3>${esc(NAT[n].n)}</h3><span class="mut sm">${esc(s[0])}${c.why === 'money' && c.st !== 'in' ? ', for the money' : ''}</span></div></div><b class="ntn">${caps}<small>${caps === 1 ? 'cap' : 'caps'}</small></b></div><div class="ntb" role="img" aria-label="${esc(ntMd(c.m))}"><i style="width:${Math.round(c.m)}%"></i></div><p><b>${esc(ntMd(c.m))}.</b> ${esc(ntTx(n))}${c.deal && N.my === n ? ` ${esc(c.deal.b)} pay you ${money(c.deal.fee)} ${c.deal.per ? 'a game' : 'a year'}.` : ''}</p>${caps ? `<p class="mut sm">${c.ca ? `${gNp(c.ca, 'game')} that count${c.ca === 1 ? 's' : ''}, ${c.fr} ${c.fr === 1 ? 'friendly' : 'friendlies'}.` : `Only friendlies so far. You're not tied to them yet.`}</p>` : ''}${no && N.my !== n ? `<p class="mut sm">${esc(no)}.</p>` : ''}<div class="row wrap">${N.my === n ? `${w && ntOn() ? `<button class="btn alt" data-a="ntpull" data-v="${n}">Pull out of the next one</button>` : ''}<button class="btn alt" data-a="ntret" data-v="${n}">Stop playing for them</button>` : no ? '' : `<button class="btn" data-a="ntring" data-v="${n}">Ring them</button>${c.st === 'open' || c.st === 'wait' ? `<button class="btn alt" data-a="ntsno" data-v="${n}">Tell them no</button>` : ''}`}</div></section>`; }).join('')}${H.length ? `<h2 style="margin:22px 0 4px">What happened</h2>${H.map(h => `<div class="fxr">${flag(h.n, 24)}<div class="grow"><b>${esc(ev[h.k] || '')} ${esc(natThe(h.n))}</b><div class="mut sm">${esc({ money: 'You play for money', legs: 'Your legs', other: 'You were waiting for somebody else', late: 'The club came first', none: 'You gave no reason' }[h.why] || '')}${h.why ? ', ' : ''}${esc(seasonName(h.y))}, you were ${h.a}</div></div></div>`).join('')}` : ''}<p class="mut sm" style="margin-top:14px">Friendlies don't tie you to a country. The first match that counts does. After that you can change once in your life: at most three of those matches, all of them before you turned 21, none at a tournament, and three years ago.</p>`;
}
const ntStart = (id, n) => { if (pend() >= 0) return toast('Finish what is on the table first.'); if (S.ps) return toast('Not during preseason. Nobody rings anybody in July.'); snap({ k: 'say', v: 'nat' }); shut(); closeOver(); U.tab = 'story'; ntS().now = n; fedId(n); ntNowQ(id, n); go(); };
Object.assign(A, {
  ntring(n) { const c = ntc(n), d = prNow(); if (c.rg === d) return toast('You rang them today. Let them breathe.'); c.rg = d; ntStart('nt_back', n); },
  ntsno(n) { const c = ntc(n); c.st = 'open'; c.n = Math.max(0, c.n - 1); ntStart('nt_call', n); },
  ntpull(n) { ntStart('nt_list', n); }, ntret(n) { ntStart('nt_ret', n); }, ntpg() { shut(); closeOver(); U.tab = 'season'; U.seg = 'nat'; draw(1); }
});

// ---------- typed: "I reject the national team", "I want to play for the USA" ----------
const NTW = /\b(?:national (?:team|side|squad)|international (?:team|duty|football|soccer)|my country|the (?:call[- ]?up|federation|selecci[oó]n))\b/i;
const ntName = t => { const l = natL(), hit = n => new RegExp(`(?:^|[^\\p{L}])(?:${[NAT[n].n, natAdj(n), n === 'USA' ? 'usa|us|u\\.s\\.a?\\.?|united states|states|america|usmnt' : '', n === 'DOM' ? 'dr|d\\.r\\.?|republica dominicana|república dominicana|dominicana' : '', n].filter(Boolean).join('|')})(?:$|[^\\p{L}])`, 'iu').test(t); return l.find(n => hit(n)) || ''; }, ntOther = t => Object.keys(NAT).find(n => !natL().includes(n) && new RegExp(`(?:^|[^\\p{L}])(?:${NAT[n].n}|${natAdj(n)})(?:$|[^\\p{L}])`, 'iu').test(t)) || '';
SAYS.splice(1, 0, ['nat', t => {
  if (t.length > 260 || S.ps) return; const n = ntName(t), w = NTW.test(t), no = /\b(?:reject|refus\w*|declin\w*|turn(?:ed|ing)? (?:down|it down|them down)|say(?:ing)? no|said no|don'?t want to (?:play|go|join)|not (?:play\w*|going|joining)|won'?t (?:play|go|join)|quit|leave|pull(?:ing)? out|withdraw|drop out|retire from|done with|stop playing)\b/i.test(t), yes = /\b(?:(?:want|wanna|like|love|choose|choosing|pick|decide|decided|going) (?:to )?(?:play|represent|join|go|switch|start)?\b|switch|change (?:to|country|countries|national)|represent|(?:ring|call|phone|text|contact) (?:up )?(?:the|them|my)?|say yes|accept|join)\b/i.test(t), pl = /\b(?:play(?:ing)? for|represent|switch|national|call|join|choose|federation)\b/i.test(t);
  if (!w && !(n && pl)) return; if (/\b(?:coach|score|won|win|against|versus|vs)\b/i.test(t) && !no) return; const N = ntS(), z = n || N.my || (N.hot?.n) || S.p.nat;
  if (no) return N.my === z ? { run: () => { const pull = ntOn() && !/\b(?:retire|quit|for good|forever|never|leave|stop|done)\b/i.test(t); ntS().now = z; fedId(z); ntNowQ(pull ? 'nt_list' : 'nt_ret', z); } } : ntc(z).st === 'shut' ? { n: 'They know', t: `You've told ${natThe(z)} already. You can't be more told than that.` } : { run: () => { ntc(z).st = 'open'; ntS().now = z; fedId(z); ntNowQ('nt_call', z); } };
  if (yes || n && n !== N.my) { const o = !n && ntOther(t); if (o && !gOn()) return { n: 'Wrong passport', t: `You've got no papers for ${natThe(o)}. No grandmother, no street, nothing. You'd need somebody to have been born there, and nobody was.` }; if (N.my === z) return { n: 'You already do', t: `You play for ${natThe(z)}. There's a shirt with your name on it in a cupboard over there.` }; const k = ntSwNo(z); if (k) return { n: 'The rule', t: `${k}. It's the same rule for everybody, and it's a very old one.` }; return { run: () => { ntS().now = z; fedId(z); ntNowQ('nt_back', z); } }; }
}]);

// ---------- one line for the narrator ----------
function ntFact() { const N = S.nt; if (!N) return undefined; const l = natL(); return { can_play_for: l.map(n => NAT[n].n), plays_for: N.my ? NAT[N.my].n : N.rt ? 'nobody, retired from international football' : 'nobody yet, it is the player\'s own decision', said: l.filter(n => ntc(n).r || ntc(n).st === 'in').map(n => `${NAT[n].n}: ${NTST[ntc(n).st][0]}${ntc(n).why ? ', reason given: ' + ({ money: 'the player plays for money', legs: 'legs and travel', other: 'waiting for the other country', late: 'not now, the club first', none: 'no reason', done: 'finished with it' }[ntc(n).why] || '') : ''}${ntc(n).pub ? ' (public)' : ' (not public, only the federation, family, agent and close friends know)'}`), rule: 'Never decide for the player which country to play for.' }; }

// ---------- where a country plays, and who comes ----------
const NTGR = Object.fromEntries(`ENG|Wembley|90,FRA|Stade de France|80,GER|Olympiastadion, Berlin|74,ESP|La Cartuja, Seville|70,ITA|San Siro|75,POR|Estádio da Luz|64,NED|Johan Cruyff Arena|55,BEL|King Baudouin Stadium|50,SCO|Hampden Park|51,IRL|Aviva Stadium|51,WAL|Cardiff City Stadium|33,NIR|Windsor Park|18,DEN|Parken|38,SWE|Strawberry Arena|50,NOR|Ullevaal|27,FIN|Olympic Stadium, Helsinki|36,POL|National Stadium, Warsaw|58,AUT|Ernst-Happel-Stadion|50,SUI|St. Jakob-Park|38,CRO|Poljud|34,MEX|Azteca|83,USA|TQL Stadium, Cincinnati|26,CAN|BMO Field|28,BRA|Maracanã|78,ARG|El Monumental|85,URU|Centenario|60,COL|Metropolitano, Barranquilla|46,PAR|Defensores del Chaco|42,CHI|Estadio Nacional, Santiago|48,PER|Estadio Nacional, Lima|45,ECU|Rodrigo Paz Delgado|41,VEN|Monumental, Maturín|52,BOL|Municipal, El Alto|25,DOM|Félix Sánchez, Santo Domingo|27,JAM|Office, Kingston|35,HON|Olímpico, San Pedro Sula|37,GUA|Cementos Progreso|17,CRC|Estadio Nacional, San José|35,PAN|Rommel Fernández|32,SLV|Cuscatlán|53,CUB|Pedro Marrero|28,NCA|Estadio Nacional, Managua|20,TRI|Hasely Crawford|27,CUW|Ergilio Hato|10,SUR|Franklin Essed|4,MAR|Moulay Abdellah, Rabat|69,SEN|Abdoulaye Wade|50,EGY|Cairo International|75,ALG|Nelson Mandela|40,NGA|Godswill Akpabio|30,GHA|Accra Sports Stadium|40,CIV|Alassane Ouattara|60,CMR|Olembe|60,TUN|Radès|60,RSA|FNB Stadium|94,JPN|Saitama Stadium|63,KOR|World Cup Stadium, Seoul|66,AUS|Stadium Australia|83,IRN|Azadi|78`.split(',').reduce((a, x) => { if (/^[A-Z]{3}\|/.test(x)) a.push(x); else a[a.length - 1] += ',' + x; return a; }, []).map(x => { const [k, n, c] = x.split('|'); return [k, [n, +c]]; }));
const NTUS = [['TQL Stadium, Cincinnati', 26], ['Lumen Field, Seattle', 66], ['Q2 Stadium, Austin', 21], ['Lincoln Financial Field, Philadelphia', 67], ['Geodis Park, Nashville', 30], ['Mercedes-Benz Stadium, Atlanta', 71]];
const ntGr = n => n === 'USA' ? NTUS[(hsh([S.y, SLOTS[S.s]?.w || 0, S.cid || 1].join()) >>> 0) % 6] : NTGR[n] || [`National stadium, ${NAT[n]?.n || n}`, clamp(Math.round(12 + (NR(n) - 55) * 1.1), 9, 48)];
// A country that lives for something else leaves the seats empty. A name on the list sells some of them.
const ntFull = f => clamp(.16 + ntM(f.h) * .8 + clamp((NR(f.a) - 74) * .012, -.06, .2) + (f.h === S.p.nat ? S.fame * .002 * (1.2 - ntM(f.h)) : 0) + (/Qualif/.test(f.name || '') ? .08 : 0), .12, 1.06);
// Somebody from the national team, the same one all year, because the ones from your club are somewhere else tonight.
const ntPal = () => { const N = ntS(), k = S.p.nat + S.y; if (N.pl?.[0] !== k) { const l = natSquad(S.p.nat).filter(p => p.pos !== 'GK' && p.n !== S.p.n && (p.n || '').length > 2); N.pl = [k, l.length ? sn(l[(hsh(k + (S.cid || '')) >>> 0) % Math.min(l.length, 12)].n) : ntCap0().n.split(' ').pop()]; } return N.pl[1]; };
