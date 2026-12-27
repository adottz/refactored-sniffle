// Road to GOAT: everything you do gets a reaction. Who is watching, what they think of you, what you post, and how long it follows you around.

// ---------- who is watching ----------
// Seven crowds that never agree. The hard core, everybody else and the internet together are what the game calls "Fans".
const AUD = {
  ultra: ['The hard core', 'Behind the goal. They stand, they sing, they remember.'], casual: ['Everybody else', 'Season tickets, families, the man who fixes your boiler.'], online: ['The internet', 'Never been to a game. Has seen all of them.'],
  rival: ['The other lot', 'How much they hate you. It isn\'t always bad news.'], boss: ['Upstairs', 'The board, the owner, the people who sign things.'], press: ['The press', 'What they write when you\'re not in the room.'], brand: ['Sponsors', 'They love you till Tuesday.']
}, AUW = { ultra: .45, casual: .35, online: .2 };
const au0 = () => { const A = S.au = S.au || {}; if (A.ultra === undefined) { const f = S.rel.fans; Object.assign(A, { ultra: f, casual: clamp(f * .75 + 14, 5, 95), online: clamp(34 + S.aura * .3, 5, 95), rival: clamp(S.fame * .35, 2, 70), boss: clamp(S.rel.mgr * .5 + 28, 10, 90), press: 52, brand: clamp(32 + S.fame * .35, 10, 90) }); } S.auw = S.auw || {}; return A; };
let AUX = 0;
// One crowd changes its mind. "Fans" moves with it.
function aud(k, d, why) { const A = au0(); if (!isFinite(d) || !d || A[k] === undefined) return; const v0 = A[k]; A[k] = clamp(v0 + (d > 0 ? d * clamp((104 - v0) / 40, .2, 1) : d), 0, 100); if (why) S.auw[k] = [String(why).slice(0, 120), Math.round(d), prNow()]; }
// Several at once, with the chips for the story card.
function auFx(o, why, more) {
  const f = { ...(more || {}) }; let s = 0; for (const k in o) { aud(k, o[k], why); if (AUW[k]) s += AUW[k] * o[k]; } if (Math.abs(s) >= .5) f.fans = (f.fans || 0) + s; AUX = 1; const r = fx(f); AUX = 0; for (const k of ['ultra', 'online', 'boss', 'brand', 'rival', 'press']) { const v = Math.round(o[k] || 0); if (Math.abs(v) > 3) r.push([{ ultra: 'Ultras', online: 'Internet', boss: 'Upstairs', brand: 'Sponsors', rival: 'Rivals', press: 'Press' }[k], (v > 0 ? '+' : '') + v, k === 'rival' ? false : v > 0]); } return r;
}
// Anything else that moves "Fans" or the coach moves these crowds a little as well.
const auSync = (k, v) => { if (AUX || !S.au) return; if (k === 'fans') for (const z in AUW) aud(z, v * .8); else if (k === 'aura') aud('online', v * .4); else if (k === 'mgr') aud('boss', v * .15); };
const auLv = v => v > 84 ? 4 : v > 64 ? 3 : v > 42 ? 2 : v > 22 ? 1 : 0;
const AUQ = {
  ultra: [`They turn round when you warm up. All of them. They show you their backs.`, `They read your name out quicker than the others.`, `They haven't made a song for you yet. They've got the tune.`, `You've got a song. It isn't suitable for children.`, `There's a man with your face on his back. Not a shirt. His back.`],
  casual: [`They know your name now, and they say it like something they've stepped in.`, `"He's all right," they say, "if he'd just get on with it."`, `They'd know you if you had the shirt on.`, `People you've never met tell people you've never met that they've met you.`, `Your number's the first one to sell out. It's the size for a six-year-old that goes first.`],
  online: [`Every clip of you starts two seconds before you lose the ball.`, `You're a joke format. Somebody's making money out of it.`, `Half of it's love, and the other half has a cartoon for a face.`, `They defend you against people who haven't said anything.`, `You could post a spoon. You'd get two million for the spoon.`],
  rival: [`They'd have to look you up.`, `They've got a joke about you. It's not very good.`, `They boo you in the warm-up. It's a start.`, `They've got a song about you, with a second verse.`, `There's a pub over there with your face on the floor, where you walk in.`],
  boss: [`They've asked what you'd cost to move.`, `Your name comes up under "any other business".`, `They think you're an asset. They say it with that word.`, `They ask how your mother is, and somebody writes the answer down.`, `They've built next year's brochure round you. Nobody's told you.`],
  press: [`They've got a drawer with your name on it, and it isn't full of nice things.`, `They ring everybody else first.`, `You give them a line now and then. They give you a comma.`, `They like you. You're good for eleven hundred words.`, `They stand up when you come in. They'd deny it.`],
  brand: [`Somebody's deleted your number.`, `"We'll circle back," they say. They're not circling.`, `They'd like to see another six months of you.`, `There's three of them who want the same Thursday.`, `There's a woman whose whole job is saying no to people who want you.`]
};

// ---------- what you did ----------
const act0 = () => S.acts = S.acts || [];
// Writes down that you did something, so the coach, the internet and your mother can come back to it.
function act(k, t, o = {}) { const l = act0(); l.unshift({ k, t: String(t || '').slice(0, 160), at: prNow(), w: when(), ...o }); if (l.length > 34) l.length = 34; if (!o.quiet && !SK.on) acAct(k, o); return l[0]; }
const did = (k, n = 9) => act0().find(a => a.k === k && prNow() - a.at <= n);

// ---------- who knows what ----------
// st: 0 only the people who were there, 1 a stranger has seen it, 2 a rumour, 3 it has been in the papers, 4 confirmed, 9 not true and out there.
const KST = { 0: ['Secret', 'Only the people who were there'], 1: ['Somebody saw you', 'It\'s on one phone'], 2: ['Rumour', 'People are saying it'], 3: ['Reported', 'It\'s been in the papers'], 4: ['Confirmed', 'Everybody knows, and you said so yourself'], 9: ['Not true', 'It\'s out there anyway'] };
const knL = () => S.kn = S.kn || [];
// n strangers saw it, risk how badly it wants to get out, h how big it would be, w who was there, a good thing (g) can get out as well.
function kn(k, t, o = {}) {
  const L = knL(), n = prNow(), z = { id: (S.knn = (S.knn || 0) + 1), k, t: tf(t).slice(0, 200), at: n, st: o.st || 0, w: (o.w || []).filter(Boolean), ...(typeof dnow === 'function' && !S.ps ? { dt: dnow() } : {}), n: o.n || 0, r: o.r ?? .1, h: o.h ?? 30, ...(o.g ? { g: 1 } : {}), ...(o.d ? { d: o.d } : {}), ...(o.c ? { c: o.c } : {}) };
  L.unshift(z); if (L.length > 30) { const i = L.map((x, j) => [x.st === 0 ? 1e4 - x.h : n - x.at < 6 ? 0 : 5e3 + n - x.at, j]).sort((a, b) => b[0] - a[0])[0][1]; if (i) L.splice(i, 1); else L.length = 30; } return z;
}
const knF = id => knL().find(f => f.id === id), knK = (k, n = 99) => knL().find(f => f.k === k && prNow() - f.at <= n), knPub = f => f.st > 1 && f.st < 9, knows = (who, f) => !!f && (knPub(f) || f.w.includes(who));
// Somebody is told. Returns true the first time.
const knTell = (f, who) => { if (!f || knows(who, f)) return false; f.w.push(who); return true; };
// How private your life is: a gate and a driver keep more in than a flat over a bar.
const knWall = () => clamp(1.1 - ({ villa: .4, pent: .35, loft: .2, town: .15, condo: .2, house: .1 }[homeK()] || 0) - (S.sec ? .3 : 0) - (S.prr ? .1 : 0), .3, 1.2);
const KNSRC = {
  pal: f => `Somebody who was at the table. There were only four of you at the table.`, bar: f => `A barman, three hundred euros, and a receipt.`, phone: f => `A stranger's phone. You're in the background, and you're the only thing in focus.`, staff: f => `Somebody at the training ground. They always say "somebody at the training ground".`, door: f => `The doorman. You tipped him, too.`, driver: f => `A taxi driver on the radio at six in the morning, doing your voice.`
};
// A secret gets out: who talked, where it lands, who minds.
function knOut(f, how) {
  if (!f || knPub(f) && f.st >= 3) return 0; const w = f.w.map(ch).filter(c => c && !isRealC(c) && !/^(mom|love)$/.test(c.id)), rat = w.filter(c => trOf(c) < 38).sort((a, b) => trOf(a) - trOf(b))[0]; f.src = how || (rat && chance(.55) ? 'pal' : f.n > 6 ? 'phone' : f.k === 'night' ? pick(['bar', 'door', 'driver', 'phone']) : pick(['staff', 'phone', 'driver'])); if (f.src === 'pal' && rat) f.rat = rat.id; f.st = Math.max(f.st, f.h > 26 ? 3 : 2); f.out = prNow(); (KNP[f.k] || KNP._)(f); return 1;
}
// What the outside world does with it. Other files add their own kinds.
const KNP = {
  _: f => { const g = f.g; chirp('Mixed Zone', 'mixedzone', tf(g ? `Nice story going round about {last}. Nobody's asked us to share it. ${f.t}` : `Being shared a lot tonight: ${f.t}`)); if (f.h > 34) paper(g ? `He never said a word` : `The night nobody mentioned`, tf(`${f.t}. ${KNSRC[f.src]?.(f) || ''}`), fpMk('tab', '', '')); if (g) auFx({ casual: 6, ultra: 4, online: 6, press: 3, boss: 2 }, f.t, { fame: 1 }); else { storm('leak', { q: '', t: f.t, h: f.h, kn: f.id }); } }
};
// After every match day: what was a secret yesterday may not be one today. It needs somebody who saw it.
function knTick() {
  const n = prNow(); for (const f of knL()) { if (f.st > 1 || n === f.at || n - f.at > 40) continue; const rat = f.w.map(ch).some(c => c && !isRealC(c) && c.id !== 'mom' && trOf(c) < 30), p = f.r * (.35 + S.fame / 90) * knWall() * (f.n ? 1 + Math.min(1, f.n / 30) : rat ? 1 : .12) * (f.st ? 1.7 : 1) * (n - f.at > 6 ? .35 : 1); if (!chance(clamp(p, 0, .85))) continue; if (!f.st && f.n && chance(.4)) { f.st = 1; continue; } knOut(f); break; }
}

// ---------- when it blows up ----------
// S.storm = { id, k what kind, q your words, t what people call it, h heat now 0-100, p the most it ever was, at, key the post, res what you did about it, n how often you fed it }
const stoN = (min = 9) => S.storm && S.storm.h >= min ? S.storm : null, stoLv = (h = S.storm?.h || 0) => h >= 64 ? 4 : h >= 42 ? 3 : h >= 26 ? 2 : h >= 12 ? 1 : 0;
const STLV = ['Quiet', 'People are talking', 'Trending', 'It\'s everywhere', 'It\'s on the news'];
// How loud anything you do is: nobody hears a nobody, and a big badge has thin walls.
const loud = () => .34 + S.fame / 100 * .82 + (bigC() ? .16 : 0);
function storm(k, o = {}) {
  const raw = (o.h ?? 30) * (o.raw ? 1 : loud()), h = clamp(raw, 0, 100), Z = S.storm, n = prNow(); if (h < 5) return null;
  if (Z && Z.h > 8 && (Z.k === k || Z.h >= h)) { Z.h = clamp(Z.h + h * (Z.k === k ? .5 : .28), 0, 100); Z.p = Math.max(Z.p, Z.h); Z.n = (Z.n || 1) + 1; if (o.q && Z.k === k) { Z.q2 = Z.q2 || Z.q; Z.q = o.q; Z.key = o.key || Z.key; } Z.at2 = n; if (stoLv(Z.h) > (Z.sl || 0)) stoStep(Z); return Z; }
  const id = (S.ston = (S.ston || 0) + 1); S.storm = { id, k, q: String(o.q || '').slice(0, 90), t: String(o.t || '').slice(0, 160), h, p: h, at: n, key: o.key, c: o.c, who: o.who, kn: o.kn, n: 1, rk: ri(1, 9) }; stoStep(S.storm); return S.storm;
}
// Each time it gets bigger, new people notice. Every step happens once.
function stoStep(Z) {
  const l = stoLv(Z.h), was = Z.sl || 0; Z.sl = l; if (SK.on) return; const K = STK[Z.k] || {};
  if (l >= 1 && was < 1) { acStorm(Z); if (crewN() && chance(.8)) { const t = stoL(STCR, Z); if (t) csay(cr1(ri(0, Math.min(2, crewN() - 1))), t); } }
  if (l >= 2 && was < 2) { if (ch('agent') && !did('agst', 2) && STAG[Z.k]) { msg('agent', stF(pick(STAG[Z.k]), Z)); act('agst', '', { quiet: 1 }); } const h = STPP[Z.k] || STPP._; stoPaper(Z, h); if (STQ1(Z)) stoQ('st_off', 0); }
  if (l >= 3 && was < 3) { if (ch('mom') && STMO[Z.k]) msg('mom', stF(pick(STMO[Z.k]), Z)); if (K.next) for (const x of K.next) if (chance(x[1])) stoQ(x[0], x[2] ?? 1); if (ch('squad') && chance(.7)) { const t = stoL(STSQ, Z); if (t) gsay(lp(), t); } }
  if (l >= 4 && was < 4) { stoPaper(Z, STPF, 1); if (chance(.6)) stoQ('st_shirt', 3); }
}
const stoQ = (id, n) => { if (!sceneOf(id)) return; if (S.q.some(q => q.id === id) || (S.lat || []).some(x => x.id === id)) return; if (n) later(id, n); else S.q.push({ t: 'sc', id }); };
const STQ1 = Z => !Z.kn || Z.k !== 'leak';
const stoL = (T, Z) => { const l = T[Z.k] || T._; return l ? stF(fresh1('sl' + (T === STCR ? 'c' : 's') + (T[Z.k] ? Z.k : ''), l), Z) : ''; };
// Puts your own words into somebody else's mouth.
// What you wrote stays the way you wrote it. Only the papers put stars in it.
const stQ = t => UNCUT() ? PRSP.reduce((x, [r, y]) => x.replace(r, y), String(t).replace(SLUR, m => m[0] + '***').replace(/\s+/g, ' ').trim()) : prSpell(t);
const stF = (t, Z) => tf(String(t).replace(/\{q\}/g, Z.q || Z.t || '').replace(/\{x\}/g, Z.c ? tname(Z.c) : Z.who || 'them')).replace(/\{w1\}/g, rpHot(Z.q || ''));
function stoPaper(Z, T, big) { const x = pick(Array.isArray(T[0]) ? T : [T]), b0 = BUF.off; BUF.off = 1; const F = fpMk(big ? 'r_old' : 'tab', stars(stF(x[0], Z)), stars(stF(x[1], Z))); paper(F.h, F.b, F); BUF.off = b0; aud('press', 1); }
// It cools down on its own. Slowly, if you keep blowing on it.
function stoTick() { const Z = S.storm; if (!Z) return; if (typeof tmOn === 'function' && tmOn('pr')) Z.h *= .86; if (Z.at2 !== prNow() && Z.at !== prNow()) Z.h *= Z.res === 'sry' ? .42 : Z.res === 'mad' ? .74 : .6; if (Z.h < 9) { if (Z.p > 40 && !Z.done) { Z.done = 1; Z.h = 0; if (chance(.5)) { const t = pick(STEND); chirp(t[0], t[1], stF(t[2], Z)); } } if (prNow() - Z.at > 8) { S.stl = [{ k: Z.k, q: Z.q, t: Z.t, p: Math.round(Z.p), at: Z.at, res: Z.res }, ...(S.stl || [])].slice(0, 14); delete S.storm; } } }
const STEND = [['Mixed Zone', 'mixedzone', `Nobody's asked about it in three days. We've checked.`], ['Block 112', 'block112', `we've moved on. we've not forgotten. there's a list`], ['Matchday Marta', 'martamatchday', `anyway. who's got a spare for Saturday`]];

// ---------- the home screen: what is going on right now ----------
const NOWS = [];   // other files push () => null or { p priority, i icon, h head, t text, a action, v value, hot }
function nowH() {
  if (S.over) return ''; const l = []; for (const f of NOWS) { try { const z = f(); if (z) l.push(...[].concat(z)); } catch (e) { console.error(e); } } if (!l.length) return ''; l.sort((a, b) => b.p - a.p);
  return `<section class="sec now"><div class="row sp"><h2>Right now</h2><button class="lk1" data-a="talk">What they say about you</button></div>${l.slice(0, U.now2 ? 9 : 3).map(z => `<button class="nw${z.hot ? ' hot' : ''}" data-a="${z.a}" data-v="${esc(z.v ?? '')}"><span class="nw-i">${z.img || ic(z.i, 21)}</span><span class="grow"><b>${esc(z.h)}</b><small>${esc(z.t)}</small></span>${z.r ? `<em>${esc(z.r)}</em>` : ic('fwd', 18)}</button>`).join('')}${l.length > 3 && !U.now2 ? `<button class="lk1" data-a="now2">${l.length - 3} more</button>` : ''}</section>`;
}
A.now2 = () => { U.now2 = 1; draw(); };
NOWS.push(() => { const Z = stoN(12); return Z && { p: 40 + Z.h, hot: 1, i: 'live', h: Z.q ? `“${Z.q.length > 44 ? Z.q.slice(0, 42).trim() + '…' : Z.q}”` : Z.t, t: `${STLV[stoLv(Z.h)]}${stoLv(Z.h) > 1 ? `, number ${Z.rk} in ${cityNat(CT()) ? natThe(cityNat(CT())) : 'the country'}` : ''}. ${compact(stoN1(Z))} posts`, a: Z.key ? 'thr' : 'talk', v: Z.key || '' }; });
const stoN1 = Z => Math.round(Z.p ** 2.35 * (4 + S.fol / 9e5) * (1.1 - Z.h / 400));
NOWS.push(() => { const N = S.nt; if (!N) return; const q = N.q?.find(z => /^nt_(call|dl|tour|list)$/.test(z.id)), n = natL().filter(k => ntc(k).st === 'wait')[0]; if (n) return { p: 58, i: 'flag2', img: flag(n, 34), h: cap1(natThe(n)), t: `They're waiting for your answer.`, a: 'ntpg' }; if (N.my && ntWin() && ntOn()) return { p: 24, img: flag(N.my, 34), h: tname(N.my), t: `You're on the next list.`, a: 'ntpg' }; });
