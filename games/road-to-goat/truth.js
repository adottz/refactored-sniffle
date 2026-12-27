// Road to GOAT: what is true right now. What time it is, where everybody is, what you said you would do, and who is on the way.
// The live narrator, the chats and the built-in story all read it from here, so a plan stays a plan until it has happened.

// ---------- the clock ----------
// A day has four parts (day.js): morning, afternoon, evening, and after that it's night. Part 4 here is match day, before the match.
// S.tk = { k the day, p the part, m minutes of it that are gone }. Texting and calling cost minutes, and enough minutes cost you the afternoon.
const TKS = [570, 870, 1140, 1400, 660], TKL = [240, 240, 250, 190, 240];
const tkP = () => U.pf && atMatch() || dkind() === 'match' ? 4 : Math.min(3, dyPart());
const tkS = () => { const k = dyK(), p = tkP(); return S.tk?.k === k && S.tk.p === p ? S.tk : S.tk = { k, p, m: 0 }; };
// On a match day the day itself says what time it is (md.js), and the evening after one starts when you've showered.
const tkB = p => { if (p === 4) { const m = mdO(); if (m) return m.t; } return p === 2 && S.mko && !S.ps && dkind() === 'after' ? clamp(S.mko + 130, 1140, 1380) : TKS[p]; }, tkLn = p => { if (p === 4) { const m = mdO(); if (m?.l.length) return Math.max(5, mdEnd(m) - m.t - 5); } return p === 2 ? Math.max(10, 1390 - tkB(2)) : TKL[p]; };
const tkMin = () => { const z = tkS(); return tkB(z.p) + z.m; }, tkAbs = () => dnow() * 1440 + tkMin(), tkEnd = () => { const z = tkS(); if (z.p === 4) { const m = mdO(); if (m?.l.length) return m.i >= m.l.length; } return z.p > 2 && z.m >= tkLn(z.p); };
const hm2 = m => { m = (Math.round(m) % 1440 + 1440) % 1440; return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); }, tkClk = () => hm2(tkMin());
// Every message carries when it was sent.
const stp = () => { try { return { w: when(), d: dnow(), h: tkMin() }; } catch { return { w: when() }; } };
function tkAdd(n) {
  const z = tkS(), L = tkLn(z.p); if (z.p === 4) { if (z.m < L && z.m + n >= L && mdNx() && !SK.on) toast(`${MDN[mdNx()[0]][0]} in five minutes.`); z.m = Math.min(L, z.m + n); return; }
  if (z.p === 3) { z.m = Math.min(L, z.m + n); if (z.m >= 100 && !z.nt) { z.nt = 1; if (S.slp?.d !== dnow()) dyLate(1); toast('It\'s one in the morning. You\'ll feel that tomorrow.'); } return; }
  if (z.m + n < L) { z.m += n; return; } const c = calTaken(dnow(), z.p);
  if (c && (c.late || 0) < 3) { if (!c.late) toast(`${c.n}: you said ${calLine(c)}. Go, or you'll miss it.`); c.late = (c.late || 0) + 1; z.m = L - 1; return; }
  if (c) { calMiss(c, 0); toast(`You missed it: ${c.n}`); } const p = z.p; dyTo(p + 1); const y = dyS(); if (!y.l[p]) y.l[p] = 'On your phone'; if (tkP() !== p) toast(`The ${['morning', 'afternoon', 'evening'][p]}'s gone. You spent it on your phone.`);
}
const agoT = d => { const n = dnow() - d; return !isFinite(n) || n < 0 ? '' : !n ? 'today' : n === 1 ? 'yesterday' : n < 14 ? n + ' days ago' : n < 60 ? Math.round(n / 7) + ' weeks ago' : Math.round(n / 30) + ' months ago'; };
const dayT = d => { const n = d - dnow(); return n === 0 ? 'Today' : n === -1 ? 'Yesterday' : dday(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }); };

// ---------- where everybody is ----------
// People from your old life are at home. People you met here are here. Whoever you date has a city of their own.
const whHome = c => c.id === 'mom' || !/^n/.test(c.id) && !c.rl && c.id !== 'agent' && c.id !== 'love' && (CREWR.test(c.role || '') || FAMR.test(c.role || '') || /^p\d/.test(c.id));
const whBase = c => c.rl ? c.rl.c || cyClub() : whHome(c) ? cyHome() : cyClub();
const whIn = c => !!c && (LV().with || []).includes(c.id), whGst = c => !!c && (S.arr || []).some(a => a.k === 'visit' && a.st === 'here' && a.w.includes(c.id)), whHere = c => whIn(c) || whGst(c);
const whRoad = c => (S.arr || []).find(a => a.st === 'road' && a.w.includes(c.id)), whCity = c => whHere(c) ? cyClub() : whBase(c), whNear = c => whCity(c) === cyMe() || whHome(c) && nearT() && !tripOn();
const tzL = ([a, o]) => a > 35 && a < 60 && o > -5 && o < 20 && !(a > 49.9 && o < 1.8) ? 1 : Math.round(o / 15), whTz = c => whNear(c) ? 0 : tzL(cyLL(whCity(c))) - tzL(cyLL(cyMe()));
const whMin = c => ((tkMin() + whTz(c) * 60) % 1440 + 1440) % 1440;
// free, work or asleep, on their own clock.
function whAv(c) {
  if (c.grp) return c.id === 'crew' && crewN() && crewL().every(x => whAv(x) === 'asleep') ? 'asleep' : 'free'; const h = whMin(c) / 60, s = hsh(c.id + '|' + dnow()), wd = wdn(dnow()), o = vOld(c), b = c.id === 'agent' ? [26, 6] : c.id === 'gaffer' ? [23.5, 6] : o ? [22.8, 6] : [24.7 + s % 3 * .5, 7.5], x = h < 9 ? h + 24 : h;
  if (x >= b[0] && x < b[1] + 24) return 'asleep'; return !isMate(c) && !/^(agent|gaffer)$/.test(c.id) && wd % 6 && h >= 9 && h < 17 && (s >>> 4) % 5 < 2 ? 'work' : 'free';
}
function whLine(c) {
  const n = c.n.split(' ')[0], r = whRoad(c), t = whNear(c) ? '' : ` It is ${hm2(whMin(c))} there.`; if (isMate(c) || c.id === 'gaffer') return 'At the club with the player on working days, has his own home.';
  if (whIn(c)) return `LIVES WITH THE PLAYER.`; if (whGst(c)) return 'STAYING WITH THE PLAYER for a few days as a guest.'; return `Lives in ${cyN(whBase(c))}, in a place of ${isHer(c) ? 'her' : 'his'} own. Does NOT live with the player and is not at the player's place.${t}${r ? ` ${n} ${r.k === 'move' ? 'is going to move in' : 'is coming to visit'} and arrives ${dyWhen(r.d)} (${dshort(dday(r.d))}). Not there yet.` : ''}`;
}
const DKT = { after: 'the night after a match', rec: 'recovery day', off: 'day off', train: 'training day', tac: 'training day, two days before a match', last: 'the day before a match', match: 'MATCH DAY, the match has not been played yet', rehab: 'injured, treatment day', camp: 'away with the national team', free: 'no football today' };
const nowT = () => `${today().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}, ${tkClk()}. ${cap1(S.ps && !(U.pf && atMatch()) ? 'preseason' : U.pf && atMatch() ? `match day, ${tname(U.pf.h)} v ${tname(U.pf.a)}. NOT PLAYED YET. ${mdSay()}` : DKT[dkind()] || '').replace(/\.$/, '')}. The player is in ${cyN(cyMe())}${tripOn() ? ', on a trip' : ''}.`;
const whHomeT = () => { const l = withL(), g = S.chat.filter(whGst), s = LV().since; return `The player lives ${V(HMT[homeK()][1]).replace(/\byour\b/g, 'their')} in ${CT()}${s ? `, since ${agoT(s) || 'recently'}` : ''}. Living there: the player${l.length ? ' and ' + listy(l.map(c => c.n)) : homeK() === 'host' ? ' and the host family' : homeK() === 'digs' ? ' and other young players' : ' ALONE'}. Guests right now: ${g.length ? listy(g.map(c => c.n)) : 'none'}.`; };
// What everybody could know: results, papers, the timeline. For fans and strangers.
const pubF = () => ({ right_now: nowT(), player: `${S.p.n}, ${age()}, ${posT(S.p)}, number ${S.p.num} at ${S.club}`, season: `${sum('ap')} games, ${sum('g')} goals, ${sum('a')} assists`, last_results: S.sm.slice(0, 3).map(m => `${tname(m.h)} ${m.sc[0]}-${m.sc[1]} ${tname(m.a)}, ${m.mi ? `played ${m.mi} min, ${m.g} goals, rating ${m.r?.toFixed?.(1)}` : 'did not play'}`), next_match: (N => N ? `${tname(N.f.h)} v ${tname(N.f.a)}, ${dyWhen(dnum(N.d))}` : 'none')(nxF1()), in_the_papers: S.news.slice(0, 4).map(n => `${n.h} (${n.w})`), being_talked_about: S.storm ? S.storm.q || S.storm.t : undefined, fame: Math.round(S.fame) + ' of 100', followers: compact(S.fol) });

// ---------- what you said you would do ----------
// S.prm: { i, k kind, w who, t your words, d the day you said it, due, st open|set|done|broke|off, n how often they asked }
const VWK = {
  move: { n: w => `${w} moving in with you`, b: 'Sort it out', o: 'Nothing\'s arranged yet', d: 6 }, visit: { n: w => `${w} coming to stay`, b: 'Sort it out', o: 'No tickets yet', d: 6 }, money: { n: w => `Money or a present for ${w}`, b: 'Send it', o: 'Not sent yet', d: 3 },
  tickets: { n: w => `Match tickets for ${w}`, b: 'Leave them at the gate', o: 'Not on the list yet', d: 8 }, meet: { n: w => `Seeing ${w}`, b: 'Plan it', o: 'No day yet', d: 5 }, other: { n: w => `What you told ${w}`, b: 'Open', o: 'Still open', d: 12 }
};
const vwL = () => S.prm = S.prm || [], vwO = i => vwL().find(x => x.i === i), vwOpen = c => vwL().filter(x => x.st === 'open' && VWK[x.k] && x.w.some(ch) && (!c || x.w.includes(c.id) || c.id === 'crew' && x.w.some(i => crewL().some(z => z.id === i)))), vwNm = w => listy(w.map(ch).filter(Boolean).map(c => c.id === 'mom' ? 'Mom' : c.n.split(' ')[0]));
const VWR = [
  ['move', /\bmov(?:e|ing) (?:you|y'?all|u|them|everybody|everyone|(?:all )?(?:of )?(?:you|the (?:boys|guys|crew)))\b.{0,24}\b(?:in|out here|over here|with me)\b|\b(?:come|gonna|going to|can|wanna|want to|should|could) (?:come )?(?:live|move in) with me\b|\b(?:you|y'?all|u|guys)\b.{0,22}\bmov(?:e|ing) in\b|\bmov(?:e|ing) in with me\b|\broom for (?:you|y'?all) (?:in|at) my\b/i],
  ['visit', /\bfly(?:ing)? (?:you|y'?all|u|them|everybody)\b|\b(?:come|coming) (?:out here|and see me|see me|visit(?: me)?|stay with me)\b|\bvisit me\b|\b(?:book|get|send)(?:ing)? (?:you|y'?all|u)\b.{0,16}\b(?:flights?|plane|ticket (?:out|over))\b/i],
  ['tickets', /\btickets?\b.{0,30}\b(?:game|match|saturday|sunday|you|y'?all)\b|\b(?:get|got|leave|put) (?:you|y'?all|u)\b.{0,20}\b(?:tickets?|on the list|seats?)\b/i],
  ['money', /\b(?:send|sending|give|lend|wire|cash ?app|venmo|zelle|pay|buy|buying|get)(?:ing)? (?:you|u|y'?all|your)\b.{0,30}(?:[$€£]|\d|\b(?:money|bread|cash|some|rent|bills?|car|house|phone|watch|shoes|something|present|gift)\b)|\bi got your (?:rent|bills?)\b/i]
], VWF = /\b(?:i'?m (?:gonna|going to|gon|about to|buying|sending|moving|flying|getting|putting)|i(?:'| wi)ll|ill|ima|imma|i'?ma|gonna|going to|let me|i want|i wanna|we'?re|you can|you could|wanna|should|come|promise|i got|(?:you|y'?all|guys)(?:'?re| are)? moving)\b/i;
function vwRead(t, c) {
  if (/\b(?:not|never|don'?t|won'?t|can'?t|ain'?t|isn'?t|stop)\b/i.test(t) || !VWF.test(t) && !/^\s*(?:come|move)\b/i.test(t)) return null; const k = VWR.find(x => x[1].test(t))?.[0]; if (!k) return null;
  if (/^(?:gaffer|agent|squad)$/.test(c.id) || isRealC(c)) return null; return vwAdd(k, vwWho(t, c), t);
}
const vwWho = (t, c) => c.id === 'crew' ? (l => { const n = nzz(t).split(/[^\p{L}]+/u), z = l.filter(x => n.includes(nzz(x.n.split(' ')[0]))); return (z.length ? z : l).map(x => x.id); })(crewL()) : [...new Set([c.id, ...(/\b(?:you guys|y'?all|all of you|everybody|everyone|the (?:boys|guys|crew)|you two|both of you)\b/i.test(t) && crewL().includes(c) ? crewL().map(x => x.id) : [])])];
function vwDue(k, t) { const d = dnow(), w = wdn(d); return /\b(?:tonight|today|right now|later)\b/i.test(t) ? d : /\btomorrow\b/i.test(t) ? d + 1 : /\bweekend|saturday\b/i.test(t) ? d + ((6 - w + 7) % 7 || 7) : /\bnext week\b/i.test(t) ? d + 7 : /\bnext month\b/i.test(t) ? d + 30 : d + VWK[k].d; }
function vwAdd(k, w, t, what) {
  if (!VWK[k]) k = 'other'; w = w.filter(ch); if (!w.length) return null; if (k === 'move') { const L = LV(); if (homeK() !== 'mom') L.with = (L.with || []).filter(i => !w.includes(i)); w = w.filter(i => !whRoad(ch(i))); if (!w.length) return null; S.mem = S.mem.filter(m => !w.some(i => m === `${ch(i).n.split(' ')[0]} lives with you now`)); }
  const o = vwL().find(x => x.st === 'open' && x.k === k && x.w.some(i => w.includes(i))); if (o) { o.w = [...new Set(o.w.concat(w))]; o.t = String(t).slice(0, 110); return o; }
  const z = { i: 'v' + (S.vwn = (S.vwn || 0) + 1), k, w, t: String(t).slice(0, 110), d: dnow(), due: vwDue(k, t), st: 'open', n: 0, ...(what ? { x: String(what).slice(0, 80) } : {}) }; S.prm.push(z); while (S.prm.length > 30) S.prm.splice(Math.max(0, S.prm.findIndex(x => x.st !== 'open')), 1); return z;
}
const vwN = o => o.x ? cap1(o.x) : VWK[o.k].n(vwNm(o.w));
function vwDone(k, id, quiet) { const o = vwL().find(x => x.st === 'open' && x.k === k && x.w.includes(id)); if (!o) return 0; o.st = 'done'; if (!quiet) for (const i of o.w) trust(i, 3, `You said it, and you did it: ${vwN(o)}`); return o; }
const vwFacts = () => { const l = vwL().filter(x => x.st === 'open' && VWK[x.k] && x.w.some(ch)).slice(-8).map(o => `${agoT(o.d)} the player told ${vwNm(o.w)}: "${o.t}". ONLY SAID, NOT DONE: ${VWK[o.k].o.toLowerCase()}.`), a = (S.arr || []).filter(x => x.st === 'road').map(x => `${vwNm(x.w)} ${x.k === 'move' ? 'will move in with the player' : 'will come to stay'} ${dyWhen(x.d)}, ${dshort(dday(x.d))}. Arranged, but NOT THERE YET.`), b = vwL().filter(x => x.st === 'broke' && dnow() - x.d < 60).slice(-3).map(o => `The player told ${vwNm(o.w)} "${o.t}" ${agoT(o.d)} and never did it.`); return l.concat(a, b); };

// ---------- sorting it out ----------
const HMR = { mom: 0, host: 0, digs: 0, hotel: 0, shared: 0, studio: 0, flat: 1, condo: 2, loft: 3, town: 4, house: 4, pent: 4, villa: 4 }, vwRoom = () => Math.max(0, HMR[homeK()] - withL().filter(c => c.id !== 'love').length);
const vwDays = w => { const l = w.map(ch).filter(Boolean); return l.every(c => whNear(c)) ? 2 : l.some(c => flyH(cyClub(), whBase(c)) > 5) ? 6 : 4; }, vwFare = w => w.map(ch).filter(Boolean).reduce((s, c) => s + (whNear(c) ? 0 : Math.round(flyH(cyClub(), whBase(c)) * 95 / 10) * 10), 0);
// Sends for somebody. They pack, they travel, and on that day they are there. Not before.
function arrSet(k, w, n, long) { w = w.filter(i => ch(i) && !whIn(ch(i))); if (!w.length) return null; S.arr = (S.arr || []).filter(a => !(a.st === 'road' && a.w.some(i => w.includes(i)))); const d = dnow() + (n ?? vwDays(w)), a = { i: 'a' + (S.vwn = (S.vwn || 0) + 1), k, w, d, b: d + (long || 4), st: 'road' }; S.arr.push(a); vwL().forEach(o => { if (o.st === 'open' && o.k === k && o.w.some(i => w.includes(i))) o.st = 'set'; }); return a; }
const vwAt = o => { const c = o.w.map(ch).filter(Boolean)[0]; return c; };
A.vw = i => {
  const o = vwO(i); if (!o || o.st !== 'open') return toast('That\'s settled.'); const N = vwNm(o.w), K = VWK[o.k], q = `<p class="vwq">“${esc(o.t)}”</p><p class="mut sm">You said that ${esc(agoT(o.d))}. They remember.</p>`, b = (v, l, alt, dis) => `<button class="btn ${alt ? 'alt ' : ''}wide" data-a="vwgo" data-v="${o.i}|${v}" ${dis ? 'disabled' : ''}>${l}</button>`; let h = '';
  if (o.k === 'move' || o.k === 'visit') {
    const r = vwRoom(), f = gOn() ? 0 : vwFare(o.w), n = vwDays(o.w), m = o.k === 'move', big = !m || r >= o.w.length; h = `<p style="margin-top:12px">${big ? `${m ? `There's room: you live ${esc(V(HMT[homeK()][1]))}.` : 'They\'d sleep at yours.'} They need a few days to ${m ? 'pack up their life' : 'get off work'}.${f ? ` Flights are ${eur(f)}.` : ''}` : `You live ${esc(V(HMT[homeK()][1]))}. ${r ? `There's room for ${r === 1 ? 'one' : r}, not for ${o.w.length}.` : 'There\'s no room for anybody.'} You need a bigger place first.`}</p><div class="stack" style="margin-top:14px">${big ? b(n, `${m ? 'Move them in' : 'Fly them over'}, ${esc(dyWhen(dnow() + n))}`, 0, S.cash < f) + b(14, 'In two weeks', 1, S.cash < f) + (gOn() ? b(0, 'God mode: they\'re here now', 1) : '') : '<button class="btn wide" data-a="homes">Find a bigger place</button>'}`;
  } else if (o.k === 'money') h = `<div class="stack" style="margin-top:14px">${[200, 1000, 5000, 25000].map((x, j) => b(x, `Send ${eur(x)}`, j, S.cash < x)).join('')}`; else if (o.k === 'tickets') h = `<div class="stack" style="margin-top:14px">${b(1, 'Put the names on the list')}`; else if (o.k === 'meet') h = `<div class="stack" style="margin-top:14px">${b(1, 'Pick a place and a day')}`; else h = `<div class="stack" style="margin-top:14px">${b(1, 'I\'ve done it')}`;
  sheet(vwN(o), `${q}${h}${b('x', 'Take it back', 1)}</div>`);
};
A.vwgo = v => {
  const [i, x] = v.split('|'), o = vwO(i), c = o && vwAt(o); shut(); if (!o || !c || o.st !== 'open') return; const say = (id, t) => { BUF.off = 1; try { msg(id, t, 0, 1); } finally { BUF.off = 0; } };
  if (x === 'x') { o.st = 'off'; for (const z of o.w) { trust(z, o.k === 'move' ? -7 : -3, `You took it back: ${vwN(o)}`); } say(c.id, vwSay('off', o.k, c)); }
  else if (o.k === 'move' || o.k === 'visit') { if (!gOn()) fx({ cash: -vwFare(o.w) }); const a = arrSet(o.k, o.w, +x); if (a && !+x) { a.now = 1; plTick(1); } else if (a) { for (const z of o.w) { trust(z, 5, o.k === 'move' ? 'You sent for them' : 'You flew them over'); } say(c.id, vwSay('set', o.k, c).replace('{d}', dyWhen(a.d))); toast(`${vwNm(a.w)}: ${dyWhen(a.d)}.`); } }
  else if (o.k === 'money') { const m = +x; if (S.cash < m) return toast('You haven\'t got that.'); fx({ cash: -m }); vwDone('money', c.id, 1); trust(c.id, m > 4000 ? 7 : 4, `You sent ${eur(m)}, like you said`); fact(`You sent ${c.n.split(' ')[0]} ${eur(m)}`); say(c.id, vwSay('got', m > 4000 ? 'big' : 'small', c)); }
  else if (o.k === 'meet') return A.outw(c.id);
  else if (o.k === 'tickets') { vwDone('tickets', c.id); say(c.id, vwSay('got', 'tickets', c)); } else vwDone(o.k, c.id);
  save(); draw();
};
// The line at the top of a chat, and the card on the home screen.
const vwBar = c => vwOpen(c).filter(o => o.k !== 'other').slice(-2).map(o => `<button class="vwb" data-a="vw" data-v="${o.i}"><span><b>${esc(vwN(o))}</b><small>You said it ${esc(agoT(o.d))}. ${esc(VWK[o.k].o)}</small></span><em>${VWK[o.k].b}</em></button>`).join('') + (S.arr || []).filter(a => a.st === 'road' && (a.w.includes(c.id) || c.id === 'crew' && a.w.some(i => crewL().some(z => z.id === i)))).map(a => `<div class="vwb"><span><b>${esc(vwNm(a.w))}: here ${esc(dyWhen(a.d))}</b><small>${a.k === 'move' ? 'Moving in with you' : 'Coming to stay'}</small></span></div>`).join('');
NOWS.push(() => { if (!S) return; const o = vwOpen().filter(x => x.k !== 'other').sort((a, b) => a.due - b.due)[0], a = (S.arr || []).find(x => x.st === 'road' && x.d - dnow() < 3), l = []; if (o) l.push({ p: 30 + (o.due <= dnow() ? 16 : 0), img: cav(vwAt(o)), h: vwN(o), t: `You said it ${agoT(o.d)}. ${VWK[o.k].o}.`, a: 'vw', v: o.i }); if (a) l.push({ p: 28, img: cav(vwAt(a)), h: `${vwNm(a.w)} ${a.w.length > 1 ? 'arrive' : 'arrives'} ${dyWhen(a.d)}`, t: a.k === 'move' ? 'Moving in with you.' : 'Staying a few days.', a: 'openc', v: a.w[0] }); return l; });

// ---------- what they say about it ----------
const vwT = c => /^(mom|love)$/.test(c.id) ? c.id : tkOf(c) === 'old' ? 'mom' : tkOf(c) === 'bf' ? 'bf' : 'x';
const VWS = {
  heard: {
    move: { bf: ['wait. in YOUR place? for real? when', 'don\'t play with me. i\'ll tell my landlord tonight', 'ok but i\'m not sleeping on a couch. i need a door that closes. when though', 'you serious? cause i\'ll quit my job. i hate my job. what day'], mom: ['Move? And who looks after the apartment? When were you thinking?', 'Is there a real kitchen? Then we can talk about it. When?', 'I\'d have to tell your aunt. She\'ll want to come as well. What month are we talking about?'], love: ['are you asking me or telling me', 'okay. wait. like with my own drawer, or like with my name on the door?', 'say that again when it isn\'t a text. but keep going. when'], x: ['That\'s a big thing to put in a text. When?', 'You mean it? I\'d have to sort out a lot. When?'] },
    visit: { bf: ['say a date and i\'ll ask for the days off', 'i\'ve got no passport. i\'m lying. i\'ve got a passport. when', 'who\'s paying. ok then i\'m packing. when'], mom: ['I\'m not sleeping in a hotel. When?', 'I\'ll have to ask for the days at work. Give me a date.'], love: ['which days. i\'ve got a job, unlike some people', 'yes. when. and i\'m not sharing you with eleven men'], x: ['I\'d like that. Tell me when.', 'Send me a date and I\'ll see if I can get away.'] },
    money: { bf: ['you don\'t gotta do that. (thank you)', 'i\'m paying you back. write it down', 'ok. don\'t tell the others'], mom: ['Keep it. I managed before you had money.', 'Put it in the bank. If you send it I\'ll only put it in the bank for you.'], love: ['i don\'t need that. it\'s sweet. i don\'t need it', 'careful, i\'ll get used to it'], x: ['You really don\'t have to.', 'I\'ll pay you back. I mean that.'] },
    tickets: { bf: ['how many. be honest how many can you get', 'not the ones behind the pole again'], mom: ['Somewhere I can see your face.', 'Not next to the loud ones.'], love: ['do i have to wear the shirt', 'yes. and somewhere warm'], x: ['Really? I\'d love that.', 'You\'d do that? Two, if you can.'] }
  },
  set: { move: { bf: ['{d}?? ok. ok. i gotta sell a couch', 'told my boss. he said good luck, i said i don\'t need it. {d}'], mom: ['{d}. I\'m bringing my own pots. Don\'t argue.', 'Fine. {d}. I\'ve started a list.'], love: ['{d}. okay. i\'m looking at my whole life in boxes', '{d}. clear half the wardrobe. HALF'], x: ['{d} it is. I\'ve started packing.'] }, visit: { bf: ['{d}. i\'m bringing one bag and no plan', 'got the ticket. window seat. i\'m a rich man\'s friend. see you {d}'], mom: ['{d}. I\'ll bring food. They won\'t stop me.', 'I\'ve got the ticket. I printed it twice. {d}.'], love: ['{d}. be at the airport. not your driver. you', 'counting. {d}'], x: ['Got it. See you {d}.'] } },
  off: { move: { bf: ['i already told people man', 'ok. it\'s cool. (it\'s not that cool)'], mom: ['I hadn\'t unpacked the suitcase from the wardrobe yet. It\'s fine.'], love: ['right. okay. good to know'], x: ['Oh. Okay. No, I understand.'] }, x: { bf: ['ok lol. forget it then', 'say less. next time don\'t say it'], mom: ['It\'s fine. You\'re busy.'], love: ['mm. okay'], x: ['No problem. It was only an idea.'] } },
  got: { big: { bf: ['bro. BRO. that\'s too much. i\'m not sending it back though'], mom: ['There\'s money in my account and I didn\'t put it there. What did you do?'], love: ['what is this. no. what IS this'], x: ['I\'ve just seen it. I don\'t know what to say.'] }, small: { bf: ['got it. you\'re a real one', 'it came through. i owe you'], mom: ['It came. I\'ve put it away for you.'], love: ['got it. dinner\'s on me then'], x: ['It\'s arrived. Thank you.'] }, tickets: { bf: ['we\'re gonna be so loud. you\'re gonna be embarrassed'], mom: ['I\'ve ironed the shirt already.'], love: ['i\'ll wave. don\'t look for me. look for me'], x: ['Thank you. We\'ll be there.'] } },
  ask: {
    move: { bf: ['so are we doing the moving in thing or was that just talk', 'my landlord\'s asking if i\'m staying. what do i tell him', 'yo. you said i\'m moving in. i\'m not trying to be that guy. but'], mom: ['You said something about me moving. I haven\'t told anybody. Was it only a sentence?', 'Do I give notice here or not? I need to know, my heart.'], love: ['you said "move in" and then you said nothing. so', 'were you serious about living together. it\'s ok if not. it\'s not ok but it\'s ok'], x: ['You mentioned me moving in. Should I still be thinking about that?'] },
    visit: { bf: ['i asked for the days off and you never sent a date', 'so am i flying out or what'], mom: ['I looked at the flights. They\'re not getting cheaper. Do you still want me to come?'], love: ['which days did we say. oh right. we didn\'t'], x: ['Is the visit still on? No pressure.'] },
    money: { bf: ['hey. that thing you said you\'d send. no stress. a little stress'], mom: ['Nothing came. I\'m not asking. I\'m only saying, in case the bank did something.'], love: ['you don\'t have to send anything, but don\'t say you will and then not'], x: ['I didn\'t want to ask. Did you still want to help with that?'] },
    tickets: { bf: ['we got tickets or not. i told people'], mom: ['Did you ask about the tickets? Your aunt keeps asking me.'], love: ['am i coming to the game or am i watching it on the couch'], x: ['Did the tickets work out?'] }, meet: { bf: ['so when are we linking. you said this week'], mom: ['You said you\'d come by.'], love: ['you said we\'d see each other. when'], x: ['Still want to meet up?'] }
  },
  brk: { bf: ['forget it. i shouldn\'t have told people', 'it\'s cool. you got a lot going on. i get it. i don\'t, but i get it'], mom: ['I\'ve put the suitcase back. Don\'t worry about it.', 'It\'s all right. You say things when you\'re happy. Your grandfather was the same.'], love: ['you know what, don\'t say things like that if they\'re just sentences'], x: ['Let\'s just forget it, okay?'] },
  eve: { move: { bf: ['last night in my room. it echoes. see you tomorrow', 'everything i own is in four bags. that\'s kinda sad. see you tomorrow'], mom: ['Three suitcases. One of them is food. Tomorrow.'], love: ['i\'ve given my keys back. so you\'d better be home tomorrow'], x: ['All packed. See you tomorrow.'] }, visit: { bf: ['flight\'s at six in the morning. i\'m not sleeping, i\'m just gonna stay up'], mom: ['I\'m at the airport already. I know it\'s tomorrow. I wanted to see the gate.'], love: ['tomorrow. wear the grey one'], x: ['See you tomorrow. I\'ve checked in.'] } },
  bye: { bf: ['landed. my bed feels like a dog bed now', 'back home. thanks for having me man'], mom: ['I\'m home. There\'s food in your freezer. It has labels. READ the labels.'], love: ['home. it\'s too quiet here. that\'s your fault'], x: ['Home safe. Thank you for everything.'] }
};
function vwSay(a, k, c) { const Z = VWS[a], T = Array.isArray(Z.bf) ? Z : Z[k] || Z.x, y = vwT(c), l = T[y] || T.x || T.bf; return fresh1('vw' + a + (T === Z ? '' : k) + y, l); }

// ---------- a new day ----------
// Runs once for every date: people arrive, people leave, and people ask what happened to the thing you said.
function plTick(force) {
  if (!S?.p || !S.chat) return; const d = dnow(); if (!force && S.plt === d) return; const first1 = S.plt === undefined; S.plt = d; txDrop(); const q = SK.on, L = LV(), in1 = [];
  for (const a of S.arr || []) {
    a.w = a.w.filter(ch); if (!a.w.length) { a.st = 'off'; continue; }
    if (a.st === 'road' && a.d <= d) { a.st = 'here'; in1.push(a); if (a.k === 'move') { L.with = [...new Set((homeK() === 'mom' ? [] : L.with || []).concat(a.w))].slice(-4); if (a.w.includes('mom')) L.mm = 1; for (const i of a.w) fact(`${ch(i).n.split(' ')[0]} moved in with you on ${dshort(dday(d))}`); } }
    else if (a.st === 'road' && a.d === d + 1 && !q && !a.ev) { a.ev = 1; const c = ch(a.w[0]); msg(c.id, vwSay('eve', a.k, c), 0, 1); }
    else if (a.st === 'here' && a.k === 'visit' && a.b <= d) { a.st = 'off'; const c = ch(a.w[0]); if (!q) msg(c.id, fresh1('vwbye' + vwT(c), VWS.bye[vwT(c)]), 0, 1); fact(`${vwNm(a.w)} stayed with you for a few days in ${today().toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' })}`); }
  }
  S.arr = (S.arr || []).filter(a => a.st === 'road' || a.st === 'here' && a.k === 'visit'); if (in1.length && !q) { S.pli = in1[0]; if (!S.q.some(x => x.id === 'pl_in')) S.q.push({ t: 'sc', id: 'pl_in' }); } if (q || first1) return;
  let n = 0; for (const o of vwL()) {
    if (!VWK[o.k]) o.st = 'off'; if (o.st !== 'open' || !o.w.some(ch)) continue; if (o.k === 'meet' && (S.outs || []).some(x => x.d >= o.d && x.w?.some(i => o.w.includes(i)))) { o.st = 'done'; continue; } if (o.k === 'other') { if (d - o.d > 21) o.st = 'off'; continue; } if (n || d <= o.due) continue; const c = ch(o.w.find(ch)), gap = d - (o.at || o.due); if (o.n && gap < 5) continue; o.at = d; n = 1;
    if (o.n++ < 2) { msg(c.id, vwSay('ask', o.k, c), 0, 1); trust(c.id, -1); } else { o.st = 'broke'; msg(c.id, vwSay('brk', '', c), 0, 1); for (const i of o.w) trust(i, o.k === 'move' ? -8 : -4, `You said it and never did it: ${vwN(o)}`); fact(`You told ${vwNm(o.w)}: "${o.t.slice(0, 60)}". It never happened`); }
  }
}
DAYH.push(() => plTick());
SCF('pl_in', { n: 'The door', who: () => S.pli?.w?.[0] || '', bg: () => homeBG(), w: 'Your place, the afternoon' }, () => {
  const a = S.pli || { w: [], k: 'visit' }, l = a.w.map(ch).filter(Boolean), c = l[0], n = c ? c.n.split(' ')[0] : 'They', b = l[1]?.n.split(' ')[0], mv = a.k === 'move'; if (!c) return 'The bell goes. By the time you get to the door there\'s nobody there.';
  if (c.id === 'mom') return `The bell goes twice, short. You know that ring.\n\n${mv ? 'Three suitcases, a plant, and a pot wrapped in a towel. She\'s carried the pot on her lap the whole way.' : 'One suitcase, and a bag that smells of home from two metres.'}\n\n[Mom] "You look thin," she says. She hasn't taken her coat off. She's looking past you at the kitchen. "Where's your good knife?"`;
  return `The bell goes, and goes again, and then somebody just leans on it.\n\n${l.length > 1 ? `${listy(l.map(x => x.n.split(' ')[0]))} are in the hall with ${mv ? 'everything they own. It isn\'t a lot, and one of the bags is a bin bag' : 'one bag each and no jacket for the weather'}.` : `${n}'s in the hall with ${mv ? 'two bags, a lamp and no plan for the lamp' : 'one bag, and eyes like a night flight'}.`}\n\n[${n}] "So this is it," says ${n}, and walks past you, and turns round once in the middle of the room.${b ? `\n\n[${b}] "Which one's mine?" ${b} shouts. ${cap1(prn(l[1], 's'))}'s already down the corridor.` : ''}`;
}, () => { const a = S.pli || { w: [], k: 'visit' }, l = a.w.map(ch).filter(Boolean), c = l[0], n = c ? c.n.split(' ')[0] : 'They', mv = a.k === 'move', all = d => { for (const x of l) trust(x.id, d); }; return [
  [mv ? `Hand over the keys` : `Show them round`, { mor: 6 }, 0, () => mv ? `You had them cut on Tuesday. ${n} turns the key over like there might be something written on the back.\n\n[${n}] "I've never had one that was only mine," says ${n}.\n\nNobody says anything for a second. Then somebody asks what the wifi is.` : `It takes nine minutes. ${n} wants to know what everything cost, and then doesn't want to know.\n\n[${n}] "And you just live here," says ${n}. "Like it's normal."`, { do: () => all(4), why: mv ? 'They live here now' : 'Somebody from before' }],
  [`"There are rules."`, { mgr: 1 }, 0, () => `You've got three. Quiet after eleven. No strangers. Nobody posts the address.\n\n[${n}] "Okay, coach," says ${n}.\n\nIt's a joke. It's also a little bit not a joke.`, { do: () => all(-1), why: 'Your place, your rules' }],
  [`Order too much food`, { mor: 5, fit: -2 }, 0, () => `You eat it on the floor, out of the boxes, because it feels wrong to use the table. ${n} tells the one about the bus again. You know it by heart. You laugh in all the right places, and you mean it.\n\nIt's one in the morning before anybody looks at a clock.`, { do: () => { all(3); dyLate(1); }, why: 'Like before, with better food' }]
]; });
