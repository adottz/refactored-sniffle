// Road to GOAT: the match. Real line-ups, shots with expected goals, cards, subs, ratings, extra time and penalties.
// Everything on screen comes from the same list of events, so the score, the shots and the player ratings always agree.
const PRE = /^(van|von|der|den|de|del|della|di|da|dos|du|el|al|ben|le|la|ter|ten|st\.|mac|san|af)$/i;
function sn(n) { if (!n) return ''; const w = n.replace(/\s+(Júnior|Junior|Jr\.?|Filho|Neto)$/i, '').split(' '); if (w.length < 2) return w[0]; if (/^[A-Z][a-z]+-[a-z]+$/.test(w[1]) && w.length === 2) return w[0]; let i = w.length - 1; while (i > 1 && PRE.test(w[i - 1])) i--; return w.slice(i).join(' '); }
const say = (M, t, x = {}) => { const e = { m: M.min, t, ...x }; M.log.push(e); return e; };
const tname = x => NAT[x]?.n || (x?.[0] === '#' ? /^#[A-Za-z ]{4}/.test(x) ? x.slice(1) : 'a lower-league side' : x);
const wsel = (l, f) => { let t = 0; const w = l.map(p => { const v = Math.max(0, f(p)); t += v; return v; }); let u = rnd() * t; for (let i = 0; i < l.length; i++) if ((u -= w[i]) < 0) return l[i]; return l[l.length - 1]; };
const strOf = (x, nat) => x[0] === '#' ? 60 : nat ? NR(x) : R(x);

// ---------- will you play? ----------
function squad(fx) {
  const p = S.p, gs = gStart(fx); if (gs) { p.inj = p.sus = 0; const D = depth(fx.nat); return { s: gs > 0 ? 'start' : 'bench', x: 9, D, riv: D.riv, p: 1, b: 1 }; } if (p.inj > 0) return { s: 'out', why: 'Injured' }; if (p.sus > 0 && !fx.nat) return { s: 'out', why: 'Suspended' };
  const D = depth(fx.nat), base = fx.nat ? NR(p.nat) * .88 + 5 : need(R(S.club)), riv = clamp(D.riv ? D.riv.o : base, base - 5, base + 3), role = fx.nat ? 1 : { Star: 4, Starter: 2.4, Rotation: 0, Prospect: -.8 }[S.con.role] || 0;
  const easy = !fx.nat && fx.comp === 'C' && strOf(fx.h === S.club ? fx.a : fx.h) < R(S.club) - 8;
  const x = ovr() - base * .5 - riv * .5 - D.pen * .3 + (fx.nat ? 0 : (S.rel.mgr - 50) / 9) + (formAvg() - 6.8) * 2 + role + (age() < 20 ? 1.2 : 0) - (p.fit < 55 ? 5 : 0) + (easy ? (S.con.role === 'Star' ? -1.5 : 3) : 0) + (S.y === YEAR0 && S.s < 1 ? 1 : 0);
  // A named first-team player almost always makes the bench; it is minutes that have to be earned.
  return { x, D, riv: D.riv, p: logis(x / 2.4 + .3), b: fx.nat ? logis((x + 6) / 2.3) : Math.max(.78, logis((x + 6) / 2.3)) };
}

// ---------- building the two teams ----------
const meP = () => ({ k: 'me', me: 1, n: S.p.n, pos: S.p.pos, o: ovr(), num: S.p.num });
const lower = c => GT.map((pos, i) => { const k = 'z' + c + '.' + i; return { k, n: nameBy(DATA.lgNames[lgOf(S.club)] || 'en', hf(k + S.y, 1), hf(k + S.y, 2)), pos, o: Math.round(58 + hg(k, 3) * 2), num: i + 1, fill: 1 }; });
function team(M, s, st) {
  const f0 = M.fx, c = s ? f0.a : f0.h, mine = s === M.side, l = (f0.nat ? natSquad(c) : c[0] === '#' ? lower(c) : squadOf(c)).filter(p => !out4(p.k)), f = f0.nat ? pick2(['4-3-3', '4-2-3-1', '3-4-2-1'], hf(c + S.y, 1)) : mine ? S.mgr.f || formOf(c) : formOf(c);
  const rot = f0.comp === 'C' && strOf(c, f0.nat) > strOf(s ? f0.h : f0.a, f0.nat) + 6 ? 3.4 : f0.fin || f0.ko ? .5 : 1.2, xi = lineup(l, f, rot, f0.nat ? '' : c), cp = p => ({ k: p.k, g: p.g, n: p.n, pos: p.pos, o: p.o, num: f0.nat ? p.nn : p.num, r: 0, from: 0 });
  const T = { c, f, sty: mine && !f0.nat ? S.mgr.st : styleOf(c), on: xi.map((p, i) => ({ ...cp(p), sl: i })), bench: [], off: [], subs: [], rc: 0 };
  if (mine && st === 'start') { const i = mySlots(f).sort((a, b) => T.on[a].o - T.on[b].o)[0]; T.bench.push(T.on[i]); T.on[i] = { ...meP(), sl: i, r: 0, from: 0 }; }
  const used = new Set(T.on.concat(T.bench).map(p => p.k)), rest = l.filter(p => !used.has(p.k)), g = rest.find(p => p.pos === 'GK'); T.bench.push(...(g ? [g] : []).concat(rest.filter(p => p !== g).slice(0, 8 - T.bench.length)).map(cp)); if (mine && st === 'bench') T.bench.push({ ...meP(), r: 0 });
  T.kn = T.on.filter(Boolean).reduce((a, p) => a + p.o, 0) / 11; return T;
}
function mkMatch(fx, w) {
  S.fx = fx; const me = fx.nat ? S.p.nat : S.club, side = fx.h === me ? 0 : 1, q = w ? { s: 'start' } : squad(fx), str = x => strOf(x, fx.nat), gs = !w && gStart(fx);
  let st = fx.mn && !w && !gs ? S.p.inj ? 'out' : fx.mn[0] ? 'bench' : 'start' : q.s || (chance(q.p) ? 'start' : chance(q.b) ? 'bench' : 'out'); const deb = S.tot.ap === 0 && !S.car.length && !fx.nat && !q.s && !fx.mn; if (deb && st === 'out') st = 'bench'; if (st === 'out' && !q.s && S.con.mn && !fx.nat) st = 'bench'; if (st === 'out' && !q.why) q.why = 'Not in the squad'; const ben = S.bnx > 0 && !fx.nat && !w && !gs && !fx.mn && st !== 'out'; if (ben) st = 'bench'; const fs1 = !w && !gs && mdForce(fx); if (fs1 && q.s !== 'out') { st = fs1; if (st === 'out' && !q.why) q.why = 'Not in the squad'; }
  const M = { fx, side, st, why: q.why, from: 0, to: 90, sc: [0, 0], min: 0, ev: [], log: [], pt: 0, bg: gauss() * .28 + clamp((ovr() - need(str(me))) * .02, -.4, .5), s: zst(), ti: 50, opp: str(side ? fx.h : fx.a), mine: str(me), me, them: side ? fx.h : fx.a, done: 0, gl: [], mo: Array(24).fill(0) };
  if (ben) M.pun = 1; if (st === 'bench') { if (ben) { if (chance(.22)) M.from = ri(80, 87); else M.from = M.to = 90; } else if (deb || chance(.68)) M.from = deb ? ri(52, 62) : ri(54, 80); else { M.from = M.to = 90; } } if (st === 'out') M.from = M.to = 0; if (st === 'start' && !w && !gs && chance(.3)) M.to = ri(66, 88); if (fx.mn && !w && !gs && st !== 'out') [M.from, M.to] = fx.mn; if (gA('cards') && !w) M.nocard = 1;
  M.T = [team(M, 0, st), team(M, 1, st)]; const h = hsh(fx.h + S.y + S.s);
  const sd = fx.neu ? finalAt(fx) : DATA.stadx[fx.h]; M.stad = fx.stad || fx.neu ? fx.stad || (sd ? sd[0] : 'Neutral ground') : fx.nat ? ntGr(fx.h)[0] : sd ? sd[0] : fx.h + ' stadium'; const cap = sd ? sd[1] * 1e3 : fx.nat && !fx.neu ? ntGr(fx.h)[1] * 1e3 * ntFull(fx) : fx.nat || fx.neu ? 62e3 : Math.max(4e3, (str(fx.h) - 55) * 1100); M.att = Math.round(cap * clamp((fx.nat || fx.neu ? .93 : .8) + (str(fx.a) - 74) * .008 + hf(h + '', 1) * .1 + (heatOf(fx).v - 1) * .06, .45, .995)); M.ref = nameBy(pick2(['en', 'es', 'it', 'de', 'fr', 'nl', 'pt'], hf(h + '', 2)), hf(h + '', 3), hf(h + '', 4));
  const mo = slotDate().getUTCMonth(), cf = (fx.nat ? NAT[fx.h] : CLUB[fx.h])?.conf, warm = cf === 'AFC' || cf === 'CONCACAF' || cf === 'CAF', south = cf === 'CONMEBOL', cold = !warm && (south ? mo > 4 && mo < 9 : mo > 9 || mo < 3), u = hf(h + '', 5), tmp = Math.round((cold ? 6 : south || mo > 4 && mo < 9 ? 21 : 14) + (warm ? 11 : 0) + hg(h + '', 6) * 3); M.wx = [u < .46 ? 'Clear' : u < .72 ? 'Cloudy' : u < .9 ? (tmp < 2 ? 'Snow' : 'Rain') : 'Wind', tmp];
  const on = (M.to - M.from) / 90, l = lam(str(fx.h), str(fx.a), fx.neu), my = l[side], th = l[1 - side], P = S.p.pos, df = 'CB FB DM GK'.includes(P);
  const nm = on > 0 ? clamp(Math.round(NMOM[P] * on * (P === 'GK' ? .55 + th * .38 : .8 + my * .16) + gauss() * .8), on > .2 ? 1 : 0, 8) : 0;
  const att = { ST: .5, W: .42, AM: .42, CM: .27, DM: .16, FB: .2, CB: .08, GK: .02 }[P], dg = { CB: .4, FB: .26, DM: .3, CM: .14, GK: .72 }[P] || .05;
  l[side] = Math.max(my * .3, my - att * nm / 4.2 * clamp(my / 1.6, .5, 1.6)); if (on) l[1 - side] = th * (1 - dg * on) * (1 - clamp((ovr() - need(M.opp)) * .006, -.15, .15) * (df ? 1 : .3));
  M.X = { sh: [0, 0], sot: [0, 0], xg: [0, 0], yc: [0, 0], rc: [0, 0], cor: [[], []], fo: [[], []] };
  const stb = { Possession: 6, 'High press': 3, 'Counter-attack': -5, Direct: -3, 'Low block': -7 }, pb = clamp((str(fx.h) - str(fx.a)) * .75, -17, 17) + (fx.neu ? 0 : 2) + (stb[M.T[0].sty] || 0) - (stb[M.T[1].sty] || 0) + gauss() * 3; M.pos = clamp(50 + pb, 24, 76);
  const E = M.ev, mins = (n, a = 2, b = 93) => [...Array(n)].map(() => ri(a, b));
  if (!w) [0, 1].forEach(s => shots(M, s, l[s], 2, 93));
  [0, 1].forEach(s => {
    M.X.cor[s] = mins(pois(2.2 + l[s] * 1.9)); M.X.fo[s] = mins(pois(11)); mins(pois(2.35), 12, 92).forEach(m => E.push({ m, t: 'yc', s })); if (chance(.03)) E.push({ m: ri(25, 88), t: 'rc', s }); if (chance(.07)) E.push({ m: ri(8, 80), t: 'inj', s });
    mins(2).forEach(m => E.push({ m, t: 'txt', s })); let n = ri(3, 5); const my1 = s === M.side; if (my1 && M.from > 0 && on > 0) n--; if (my1 && st === 'start' && M.to < 90) n--; if (chance(.25)) { E.push({ m: 46, t: 'sub', s }); n--; } while (n > 0) { const m = ri(57, 87), k = Math.min(n, chance(.45) ? 2 : 1); for (let i = 0; i < k; i++) E.push({ m, t: 'sub', s }); n -= k; }
  });
  if (!w) moments(M, nm, on, P, df); E.push({ m: 45, t: 'ht' }); if (M.from > 0 && on > 0) E.push({ m: M.from, t: 'on' }); if (st === 'start' && M.to < 90) E.push({ m: M.to, t: 'off' });
  sortEv(M); return w ? M : gBuild(M);
}
const PR = { on: 0, sh: 2, txt: 2, mom: 2, ht: 3, off: 4 }, sortEv = M => M.ev.sort((a, b) => a.m - b.m || (PR[a.t] ?? 1) - (PR[b.t] ?? 1));
function shots(M, s, l, a, b) {
  if (chance(.115 * l / 1.36)) { M.ev.push({ m: ri(a + 3, b - 2), t: 'sh', s, c: 'pen', x: .78 }); } const l2 = l * .935, n = l2 * 6 + 3.6 * (b - a) / 91, f = clamp(l2 / n / .114, .35, 1.6), C = { big: .12, box: .42, head: .16, far: .28, fk: .02 }, XG = { big: .36, box: .11, head: .085, far: .035, fk: .06 };
  for (let i = pois(n); i > 0; i--) { const c = wpick(C); M.ev.push({ m: Math.round(a + (b - a) * Math.pow(rnd(), .9)), t: 'sh', s, c, x: clamp(XG[c] * f * (.55 + rnd() * .9), .01, .85) }); }
}
function moments(M, nm, on, P, df) {
  const E = M.ev, mix = { ...MIX[P] }, sm = M.fx.nat ? {} : STYLEMIX[S.mgr.st] || {}; for (const k in sm) if (mix[k]) mix[k] *= sm[k]; const at = () => ri(M.from + 1, Math.max(M.from + 2, M.to - 1));
  for (let i = 0; i < nm; i++) { const k = wpick(mix); if ('one head pen tap'.includes(k)) mix[k] *= .5; E.push({ m: at(), t: 'mom', k }); }
  if (on && P !== 'GK' && !df && S.con.role !== 'Prospect' && chance((S.pkt === S.club ? .135 : .085) * on)) E.push({ m: at(), t: 'mom', k: 'pen' });
  if (on && P !== 'GK' && S.p.a.pas >= 76 && P !== 'CB' && chance(.17 * on)) E.push({ m: at(), t: 'mom', k: 'fk' });
  if (on && P === 'GK' && chance(.11 * on)) E.push({ m: at(), t: 'mom', k: 'spen' });
}

// ---------- people on the pitch ----------
const alive = (M, s) => M.T[s].on.filter(p => p && !p.out), outf = (M, s) => alive(M, s).filter(p => p.pos !== 'GK' && !p.me), keep = (M, s) => alive(M, s).find(p => p.pos === 'GK') || alive(M, s)[0];
const WS = { ST: 5.2, W: 3.2, AM: 2.7, CM: 1.5, DM: .7, FB: .55, CB: .35 }, WA = { ST: 1.4, W: 3, AM: 3.3, CM: 2.2, DM: 1, FB: 1.8, CB: .35 }, WH = { ST: 4, CB: 3, W: 1.2, AM: 1, CM: 1.3, DM: 1.4, FB: .8 };
const shooter = (M, s, c) => wsel(outf(M, s), p => ((c === 'head' ? WH : WS)[p.pos] || .5) * Math.exp((p.o - 80) * (c === 'pen' ? .16 : .045)));
const helper = (M, s, x) => wsel(outf(M, s).filter(p => p !== x), p => (WA[p.pos] || .4) * Math.exp((p.o - 80) * .04));
const cast = M => { const s = M.side, us = outf(M, s), th = outf(M, 1 - s), P = S.p.pos, wide = 'W FB'.includes(P), g = (l, f) => l.length ? wsel(l, f) : { n: 'someone', pos: 'CM', o: 70 }; const r = g(us, p => ({ ST: 5, W: 4, AM: 2, CM: .8 }[p.pos] || .1)), p = g(us.filter(x => x !== r), p => ({ AM: 5, CM: 4, W: 2, DM: 1.5, ST: 1 }[p.pos] || .3)), b = g(us.filter(x => x !== r && x !== p), p => ({ CB: 4, FB: 3, DM: 1.5 }[p.pos] || .1)); return { r, p, b, k: keep(M, 1 - s) || { n: 'the keeper' }, d: g(th, p => ({ CB: wide ? 1 : 5, FB: wide ? 5 : 1.5, DM: 1.2 }[p.pos] || .05)), m: g(th, p => ({ CM: 4, DM: 3, AM: 3 }[p.pos] || .1)), a: g(th, p => ({ ST: wide ? 1.5 : 5, W: wide ? 5 : 3, AM: 1.5 }[p.pos] || .05)) }; };
const fill = (t, C, M) => t.replace(/\{(\w+)\}/g, (_, k) => k === 'o' ? tname(M.them) : C[k] ? sn(C[k].n) : k === 't' ? C.tn || '' : '');
function mkMom(M, k, C) { const D = MOM[k]; C = C || cast(M); return { k, C, t: fill(pick(D.t), C, M), xg: k === 'save' ? pick([.05, .07, .1, .12, .16, .24, .34]) : D.xg || 0, o: D.o.map(o => [fill(o[0], C, M), ...o.slice(1)]), kx: (rnd() - .5) * .9, tx: (rnd() < .5 ? -1 : 1) * (.25 + rnd() * .68), ty: rnd() * .85 + .08 }; }

// ---------- odds ----------
const DIF = { casual: .3, real: 0, brutal: -.35 }, hard = () => DIF[S.dif] || 0;
function edge(M, k) { const A = S.p.a[k]; return clamp((A - need(M.opp)) * .033 + (formAvg() - 6.9) * .1 + (S.mor - 60) * .003 - (S.p.fit < 60 ? (60 - S.p.fit) * .012 : 0) + (S.own.psych ? .05 : 0) + hard(), -1.7, 1.7); }
function shotP(M, xg, k) { return clamp(logis(logit(xg) + (S.p.a[k] - 78) * .019 - (M.opp - 80) * .012 + (formAvg() - 6.9) * .08 + (S.mor - 60) * .003 + hard()), .01, .93); }
const optP = (M, mo, o) => mo.sure ? 1 : o[1] === 'shot' ? shotP(M, mo.xg, o[2]) : o[1] === 'save' ? 1 - clamp(logis(logit(mo.xg) - edge(M, o[2]) * .8), .03, .95) : o[1] === 'go' ? 0 : clamp(logis(logit(o[3]) + edge(M, o[2]) * (o[1] === 'safe' ? .5 : 1)), .04, .97);
const sigma = (k, st, pen) => clamp(.37 - (S.p.a[k] - 50) * .005 - hard() * .06, .1, .42) * (st === 'power' ? 1.3 : st === 'chip' ? 1.1 : 1) * (pen ? .55 : 1);

// ---------- goals and cards ----------
const mark = (M, s, v) => { const i = Math.min(23, Math.floor(M.min / 5)); M.mo[i] += s === M.side ? v : -v; };
function goal(M, s, by, as, x = {}) { M.sc[s]++; const G = { m: M.min, s, k: by.k, n: by.n, me: by.me, a: as?.k, an: as?.n, am: as?.me, ...x }; M.gl.push(G); by.r += by.me ? 0 : 1.05; if (as && !as.me) as.r += .6; const kp = keep(M, 1 - s); if (kp && !kp.me) kp.r -= .32; mark(M, s, .5); return G; }
const mySelf = M => alive(M, M.side).find(p => p.me) || { ...meP(), r: 0 };
function goalMe(M, how) { const as = rnd() < .72 && !/pen|fk|tap/.test(how) ? helper(M, M.side) : null; goal(M, M.side, mySelf(M), as, { how }); say(M, 'GOAL. ' + S.p.n + '!' + (as ? ' Set up by ' + sn(as.n) + '.' : ''), { g: 1, us: 1, me: 1, big: 1 }); }
function goalAg(M, by, t) { by = by || shooter(M, 1 - M.side, 'box'); goal(M, 1 - M.side, by, null); say(M, 'Goal for ' + tname(M.them) + '. ' + (t || sn(by.n) + ' scores.'), { g: 1, big: 1 }); }
function card(M) { if (M.nocard) return 0; M.s.yc++; M.X.yc[M.side]++; if (M.s.yc === 2) sentOff(M, 'Second yellow. ' + S.p.n + ' is off.'); return 1; }
function sentOff(M, t) { M.s.rc = 1; M.X.rc[M.side]++; M.T[M.side].rc++; M.to = M.min; M.pt -= 1.3; const p = mySelf(M); p.out = 1; say(M, t, { big: 1, c: 'rc' }); }

// ---------- playing a moment ----------
// aim: {x:-1..1, y:0..1, st:'placed'|'power'|'chip'}; omit for auto-play.
// aim.b is how much the swipe bent: it fools the keeper a little and costs a little accuracy.
function play(M, mo, i, aim) {
  const o = mo.o[i], s = M.s, kind = o[1], C = mo.C, F = l => fill(pick(l), C, M), us = M.side, on2 = x => mo.sure ? gSure(x, mo, M) : x; let p = optP(M, mo, o), ok = chance(p), t = '', next = null, goalN = 0;
  if (kind === 'go') return { t: '', next: on2(mkMom(M, o[2], C)) };
  if (kind === 'shot') {
    s.sh++; s.xg += mo.xg; M.X.sh[us]++; M.X.xg[us] += mo.xg; mark(M, us, .2); let land = null;
    if (aim) { const bn = Math.abs(aim.b || 0), sg = sigma(o[2], aim.st, mo.k === 'pen') * (1 + .28 * bn); land = { x: aim.x + gauss() * sg, y: Math.max(0, aim.y + gauss() * sg * .8) }; if (mo.sure) { land.x = clamp(land.x, -.9, .9); land.y = clamp(land.y, .05, .9); } const on = Math.abs(land.x) < 1 && land.y < 1, far = clamp(Math.hypot(land.x - mo.kx, (land.y - .35) * .8), 0, 1.2), q = clamp(p * (.45 + .63 * far) * (1 + .16 * bn) * (aim.st === 'power' ? 1.2 : aim.st === 'chip' ? (mo.k === 'one' || mo.k === 'lob' ? 1.4 : .7) : 1), .01, .95); ok = mo.sure ? true : on && !gStop(M) && chance(q); land.on = on; }
    else if (!mo.sure && gStop(M)) ok = false; else if (!ok) ok = chance(p * .2);   // no aiming in a simmed match, so average finishing is built in
    const on = land ? land.on : ok || chance(.4); if (on) { s.sot++; M.X.sot[us]++; }
    if (ok) { goalN = 1; s.g++; M.pt += .84; M.lastGoal = { k: mo.k, st: aim?.st, m: M.min }; goalMe(M, mo.k); t = F(GOALT[mo.k] || GOALT.x); }
    else { M.pt += on ? .1 : -.1; if (C.k && on) C.k.r += .15 + mo.xg; if (mo.k === 'pen') { M.pt -= .7; t = on ? fill('Saved! {k} guessed right.', C, M) : 'You have put it wide. Hands on heads.'; } else t = F(!land ? on ? SAVET : MISST : on ? Math.abs(land.x) > .4 ? SAVET.filter(x => !/^Straight/.test(x)) : SAVET : MISST.filter(x => /bar|Row Z/.test(x) === land.y >= 1)); say(M, t, { you: 1 }); }
    return { ok, t, goal: goalN, land, p };
  }
  if (kind === 'pass') {
    if (ok) { s.kp++; s.xa += o[4]; M.pt += .16; M.ti += 7; mark(M, us, .15); const w = mo.who || (mo.k === 'corner' && i === 1 ? C.b : mo.k === 'cross' && i === 1 || mo.k === 'counter' && i === 2 || mo.k === 'hold' || mo.k === 'build' ? C.p : C.r); if (mo.sure || !gHold(M, us) && chance(o[4])) { s.a++; M.pt += .6; M.X.sh[us]++; M.X.sot[us]++; M.X.xg[us] += o[4]; goal(M, us, w, mySelf(M)); say(M, 'GOAL for ' + tname(M.me) + '. ' + sn(w.n) + ', set up by ' + S.p.n + '.', { g: 1, us: 1, big: 1, as: 1 }); t = fill(pick(PASST.ast), { ...C, r: w }, M); return { ok, t, goal: 2, p, w: w.n }; } if (o[4] > .1) { M.X.sh[us]++; M.X.xg[us] += o[4] * .7; w.r -= .1; } t = o[4] > .1 ? fill(pick(PASST.good), { ...C, r: w }, M) : pick(['Right to feet. The move keeps going.', 'Picked out perfectly. They have to turn and run.']); }
    else { M.pt -= .09; M.ti -= 3; t = F(PASST.bad); if (mo.k === 'build' && chance(.18) && !gHold(M, 1 - us)) { goalAg(M, C.a.k ? C.a : null, 'Your pass out was picked off and ' + sn(C.a.n) + ' punished it.'); M.X.sh[1 - us]++; M.X.sot[1 - us]++; M.X.xg[1 - us] += .4; M.pt -= .6; t = fill('Picked off by {a}, and he punishes it.', C, M); return { ok, t, p, goal: -1 }; } }
  } else if (kind === 'drib') { if (ok) { s.dr++; M.pt += .17; M.ti += 4; mark(M, us, .12); if (mo.C.d?.k) C.d.r -= .12; t = F(DRIBT.good); next = on2(mkMom(M, o[4], { ...C, d: o[4] === 'one' || o[4] === 'tap' ? C.d : cast(M).d })); } else { M.pt -= .08; M.ti -= 3; if (C.d?.k) C.d.r += .1; t = F(DRIBT.bad); } }
  else if (kind === 'safe') { if (ok) { M.pt += .05; M.ti += 2; t = F(['Simple, sensible, keeps it moving.', 'Ball kept. The coach nods.', '{p} gives you a thumbs up.', 'No drama. Sometimes that is the job.']); } else { M.pt -= .12; t = F(['Sloppy. Ball gone.', '{m} nips in. That one is on you.']); } }
  else if (kind === 'foul') { if (ok) { M.pt += .12; t = fill('{d} brings you down. Free kick in a good spot.', C, M); if (S.p.a.pas >= 72 && chance(.45)) next = mkMom(M, 'fk', C); } else { M.pt -= .06; t = 'The referee waves play on.'; } }
  else if (kind === 'fouls') { M.pt += .02; M.ti += 3; t = fill('You stop {a} at a cost.', C, M); if (chance(.65) && card(M)) t += ' Yellow card.'; }
  else if (kind === 'tkl' || kind === 'int') {
    if (ok) { s.tk++; M.pt += .24; M.ti += 7; mark(M, us, .1); t = F(DEFT[kind]); }
    else { M.pt -= .17; M.ti -= 4; mark(M, 1 - us, .15); t = F(DEFT.bad); if (o[5] && !M.nocard && chance(o[5])) { if (mo.k === 'last' && chance(.6)) { sentOff(M, 'Red card for ' + S.p.n + '.'); return { ok, t: 'Last man. Red card.', p, red: 1 }; } card(M); t += ' Yellow card.'; } else if (chance(o[4]) && !gHold(M, 1 - us)) { M.X.sh[1 - us]++; M.X.sot[1 - us]++; M.X.xg[1 - us] += o[4]; goalAg(M, C.a.k ? C.a : null, sn(C.a.n) + ' gets in behind.'); M.pt -= .35; t += ' And they score.'; say(M, t, { you: 1 }); return { ok, t, p, goal: -1 }; } }
  } else if (kind === 'save') {
    let q = p; if (aim) { const d = Math.hypot(aim.x - mo.tx, (aim.y - mo.ty) * .7); q = clamp(p * (1.42 - 1.05 * d), .02, .98); } ok = chance(q) || gHold(M, 1 - us); s.sv += ok ? 1 : 0; M.X.sh[1 - us]++; M.X.sot[1 - us]++; M.X.xg[1 - us] += mo.xg; mark(M, 1 - us, .2);
    if (ok) { M.pt += mo.k === 'spen' ? 1.3 : .2 + mo.xg * 1.1; t = F(mo.xg > .2 ? GKT.big : GKT.ok); say(M, t, { you: 1 }); } else { t = F(GKT.goal); goalAg(M, C.a.k ? C.a : null); M.pt -= mo.k === 'spen' ? .1 : clamp(.62 - mo.xg, .12, .6); } return { ok, t, p: q, goal: ok ? 0 : -1, land: { x: mo.tx, y: mo.ty, on: true } };
  }
  say(M, t, { you: 1 }); return { ok, t, next, p };
}
// The player wrote what happens. r: goal assist good bad saved yellow red concede
function writeMom(M, mo, r, t) {
  const s = M.s, us = M.side, C = mo.C; M.wr = (M.wr || 0) + 1; let g = 0; t = t || '';
  if (r === 'goal') { s.sh++; s.sot++; const x = mo.xg || .2; s.xg += x; M.X.sh[us]++; M.X.sot[us]++; M.X.xg[us] += x; s.g++; s.wg = (s.wg || 0) + 1; M.pt += .84; M.lastGoal = { k: mo.xg ? mo.k : 'cut', m: M.min }; goalMe(M, mo.xg ? mo.k : 'cut'); t = t || fill(pick(GOALT[mo.k] || GOALT.x), C, M); g = 1; }
  else if (r === 'assist') { s.kp++; s.a++; s.xa += .35; s.wa = (s.wa || 0) + 1; M.pt += .76; M.X.sh[us]++; M.X.sot[us]++; M.X.xg[us] += .35; goal(M, us, C.r, mySelf(M)); say(M, 'GOAL for ' + tname(M.me) + '. ' + sn(C.r.n) + ', set up by ' + S.p.n + '.', { g: 1, us: 1, big: 1, as: 1 }); t = t || fill(pick(PASST.ast), C, M); g = 2; }
  else if (r === 'concede') { M.X.sh[1 - us]++; M.X.sot[1 - us]++; M.X.xg[1 - us] += .3; goalAg(M, C.a.k ? C.a : null); M.pt -= .4; t = t || 'They score.'; g = -1; }
  else if (r === 'red') { sentOff(M, 'Red card for ' + S.p.n + '.'); t = t || 'Red card. You walk.'; return { ok: 0, t, wr: 1, red: 1 }; }
  else if (r === 'yellow') { card(M); t = t || 'Yellow card.'; say(M, t, { you: 1 }); return { ok: 0, t, wr: 1 }; }
  else if (r === 'good') { if (S.p.pos === 'GK') s.sv++; else if ('CB FB DM'.includes(S.p.pos)) s.tk++; else s.dr++; M.pt += .25; M.ti += 6; t = t || 'It comes off exactly the way you saw it.'; say(M, t, { you: 1 }); return { ok: 1, t, wr: 1 }; }
  else { if (r === 'saved') { s.sh++; s.sot++; M.X.sh[us]++; M.X.sot[us]++; s.xg += mo.xg || .1; M.X.xg[us] += mo.xg || .1; } M.pt -= .06; t = t || 'It does not come off.'; say(M, t, { you: 1 }); return { ok: 0, t, wr: 1 }; }
  return { ok: g > 0 ? 1 : 0, t, goal: g, wr: 1, w: g === 2 ? C.r.n : undefined };
}

// ---------- the clock ----------
function subOut(M, s, p, who, why) {
  const T = M.T[s], sv = x => fitX(x, FORM[T.f][p.sl]) - x.o * .12, b = who || T.bench.filter(x => !x.me && (x.pos === 'GK') === (p.pos === 'GK')).sort((x, y) => sv(x) - sv(y))[0]; if (!b) return null; T.bench = T.bench.filter(x => x !== b); p.to = M.min; p.gone = 1; T.off.push(p); b.sl = p.sl; b.from = M.min; b.r = b.r || 0; T.on[p.sl] = b; T.subs.push({ m: M.min, off: p.n, on: b.n, inj: why }); return b;
}
// Advance to the next event. Returns {type, mo?, us?, quiet?} or null when time is up.
function step(M) {
  const e = M.ev.shift(); if (!e) return null; M.min = e.m; const s = e.s, us = s === M.side, T = M.T[s], gz = gStep(M, e); if (gz) return gz; if (e.t === 'cr' || e.t === 'crl') return { type: e.t };
  if (e.t === 'sh') {
    const rcs = T.rc, rco = M.T[1 - s].rc; if (rcs && chance(.35)) return { type: 'sh', quiet: 1 }; const x0 = shooter(M, s, e.c); if (!x0) return { type: 'sh', quiet: 1 }; const ast = e.c !== 'pen' && e.c !== 'fk' && chance(.76) ? helper(M, s, x0) : null, k = keep(M, 1 - s), d = wsel(outf(M, 1 - s), p => ({ CB: 4, FB: 2, DM: 2 }[p.pos] || .3));
    const q = clamp(logis(logit(e.x) + (x0.o - T.kn) * .018 + (rco ? .25 : 0)), .005, .92), X = M.X, C = { s: x0, as: ast, k, d, tn: tname(T.c) }, W = (l, o) => say(M, fill(pick(l), C, M), { us, ...o }); X.sh[s]++; X.xg[s] += e.x; mark(M, s, .12 + e.x);
    if (!e.no && !gHold(M, s) && chance(q)) { X.sot[s]++; goal(M, s, x0, ast, { c: e.c }); say(M, (us ? 'GOAL for ' : 'Goal for ') + tname(T.c) + '. ' + fill(pick(e.c === 'pen' ? CMT.goalP : e.c === 'head' && !ast ? CMT.goalH : e.c === 'far' || e.c === 'fk' ? CMT.goalF : ast ? CMT.goalA : CMT.goal), C, M), { g: 1, us, big: 1 }); return { type: 'goal', us }; }
    const u = rnd(), sv = u < .3; if (sv || e.c === 'pen' && u < .75) { X.sot[s]++; if (k && !k.me) k.r += .12 + e.x * .8; x0.r += .05; if (k?.me) { M.s.sv++; M.pt += .06 + e.x * .4; } }
    if (e.c === 'pen') { x0.r -= .8; W(CMT.penm, { big: 1 }); return { type: 'big', us }; } if (e.x > .24) { x0.r -= .22; W(CMT.big, { big: 1 }); return { type: 'big', us }; } if (chance(.3)) { W(sv ? CMT.sv : CMT.ms); return { type: 'sh', us }; } return { type: 'sh', us, quiet: 1 };
  }
  if (e.t === 'g') { const l = outf(M, s), by = (e.n && l.find(p => nzz(p.n).includes(nzz(e.n)))) || shooter(M, s, 'box'), as = e.am ? mySelf(M) : chance(.7) ? helper(M, s, by) : null; M.X.sh[s]++; M.X.sot[s]++; M.X.xg[s] += .25; goal(M, s, by, as); say(M, (us ? 'GOAL for ' : 'Goal for ') + tname(T.c) + '. ' + sn(by.n) + (e.am ? ', set up by ' + S.p.n : as ? ', set up by ' + sn(as.n) : '') + '.', { g: 1, us, big: 1, as: e.am }); return { type: 'goal', us }; }
  if (e.t === 'mg') { M.X.sh[M.side]++; M.X.sot[M.side]++; M.X.xg[M.side] += .3; M.lastGoal = { k: 'cut', m: M.min }; goalMe(M, 'cut'); return { type: 'goal', us: true }; }
  if (e.t === 'txt') { const p = wsel(outf(M, s), x => ({ CM: 3, AM: 3, W: 3, ST: 2, DM: 2 }[x.pos] || 1)); say(M, fill(pick(CMT.txt), { s: p, tn: tname(T.c) }, M), { us }); mark(M, s, .15); return { type: 'txt', us }; }
  if (e.t === 'yc' || e.t === 'rc') { const p = wsel(outf(M, s), x => ({ DM: 3, CB: 2.6, CM: 2, FB: 2 }[x.pos] || 1)); if (!p) return { type: 'txt', quiet: 1 }; const d = pick(outf(M, 1 - s)); if (e.t === 'yc' && !p.y) { p.y = 1; p.r -= .2; M.X.yc[s]++; say(M, fill(pick(CMT.yc), { s: p, d }, M), { us, c: 'yc' }); return { type: 'card', us }; } if (e.t === 'yc' && chance(.7)) return { type: 'txt', quiet: 1 }; p.out = 1; p.to = M.min; p.r -= 1.4; T.rc++; M.X.rc[s]++; say(M, fill(CMT.rc[p.y ? 1 : 0], { s: p, tn: tname(T.c) }, M), { us, c: 'rc', big: 1 }); return { type: 'card', us }; }
  if (e.t === 'inj' || e.t === 'sub') { const l = outf(M, s).filter(p => !p.from); if (!l.length || T.subs.length >= 5) return { type: 'txt', quiet: 1 }; const p = wsel(l, x => ({ ST: 3, W: 3.4, AM: 3, CM: 2, FB: 1.6, DM: 1.4 }[x.pos] || .5) * Math.exp((T.kn - x.o) * .05)), b = subOut(M, s, p, null, e.t === 'inj'); if (!b) return { type: 'txt', quiet: 1 }; if (e.t === 'inj' && p.k[0] !== 'z' && p.k[0] !== 'n' && (us || ST[p.k])) { S.inj[p.k] = S.y * 100 + S.s + ri(3, 16); M.hurt = (M.hurt || []).concat(p.n); } say(M, (e.t === 'inj' ? fill(CMT.inj[0], { s: p }, M) + ' ' : '') + `${sn(b.n)} on for ${sn(p.n)}.`, { us, c: 'sub' }); return { type: 'sub', us }; }
  if (e.t === 'ht') { say(M, `Half-time. ${tname(M.fx.h)} ${M.sc[0]}, ${tname(M.fx.a)} ${M.sc[1]}.`, { c: 'ht' }); return { type: 'ht' }; }
  if (e.t === 'on') { const S1 = M.T[M.side], me = S1.bench.find(p => p.me), sl = mySlots(S1.f).filter(i => !S1.on[i].out).sort((a, b) => S1.on[a].o - S1.on[b].o)[0] ?? 10, p = S1.on[sl]; if (me && !p.out) subOut(M, M.side, p, me); say(M, `${S.p.n} comes on for ${sn(p.n)}.`, { us: 1, c: 'sub', you: 1 }); return { type: 'on', us: true }; }
  if (e.t === 'off') { if (M.s.rc || M.min >= 90) return { type: 'txt', quiet: 1 }; const p = M.T[M.side].on.find(x => x?.me); let b; if (p) b = subOut(M, M.side, p); say(M, `${S.p.n} comes off${b ? '. ' + sn(b.n) + ' takes your place' : ''}.`, { us: 1, c: 'sub', you: 1 }); return { type: 'off', us: true }; }
  if (M.s.rc || e.m > M.to) return { type: 'txt', quiet: 1 }; const x = mkMom(M, e.k); return { type: 'mom', mo: e.sure ? gSure(x, e, M) : x };
}
const nzz = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function autoMom(M, mo) { let n = 0; while (mo && n++ < 4) { let b = 0, bv = -9; mo.o.forEach((o, i) => { const p = optP(M, mo, o), v = o[1] === 'shot' ? p * 1.3 + .04 : o[1] === 'pass' ? p * (o[4] * .62 + .06) : o[1] === 'drib' ? p * .24 : o[1] === 'safe' ? .06 : o[1] === 'go' ? .03 : p * .24 - (1 - p) * (o[4] || 0) + .1; if (v + rnd() * .12 > bv) { bv = v + rnd() * .02; b = i; } }); if (mo.sure) b = Math.max(0, mo.o.findIndex(o => o[1] === (mo.sure === 1 ? 'shot' : 'pass'))); mo = play(M, mo, b).next; } }
function autoPlay(M) { let e; const all = () => { do { while (e = step(M)) if (e.type === 'mom') autoMom(M, e.mo); } while (gLate(M)); }; all(); if (needsET(M) && !M.et) { extra(M); all(); } if (needsET(M)) shootout(M); return M; }

// ---------- extra time and penalties ----------
const agg = M => { const l = M.fx.l1 || [0, 0]; return [M.sc[0] + l[0], M.sc[1] + l[1]]; };
function needsET(M) { if (!M.fx.ko || M.pw !== undefined) return false; const t = agg(M); return t[0] === t[1]; }
function extra(M) { M.et = 1; const l = lam(strOf(M.fx.h, M.fx.nat), strOf(M.fx.a, M.fx.nat), 1);[0, 1].forEach(s => shots(M, s, l[s] / 3, 92, 120)); if (M.god?.ex) M.ev.forEach(e => { if (e.t === 'sh') e.no = 1; }); const on = M.to >= 90 && !M.s.rc && M.st !== 'out' && M.from < 90; if (on) { M.to = 120; M.ev.push({ m: ri(93, 118), t: 'mom', k: wpick(MIX[S.p.pos]) }); if (chance(.4)) M.ev.push({ m: ri(93, 118), t: 'mom', k: wpick(MIX[S.p.pos]) }); } M.ev.push({ m: 120, t: 'txt', s: chance(.5) ? 0 : 1 }); sortEv(M); M.min = 90; say(M, 'Level after ninety. Extra time.', { c: 'ht' }); }
// Penalties, one kick at a time. pkNext says who is up; pkTake records it.
function pkStart(M) { const me = M.to >= 90 && !M.s.rc && alive(M, M.side).some(p => p.me); M.pens = [[], []]; M.pf1 = chance(.5) ? 0 : 1; M.pl = [0, 1].map(s => { const l = outf(M, s).sort((a, b) => b.o + (WS[b.pos] || 0) - a.o - (WS[a.pos] || 0)); if (s === M.side && me && S.p.pos !== 'GK') l.splice(ovr() > M.T[s].kn + 1 ? 4 : 2, 0, mySelf(M)); return l; }); say(M, 'Penalties.', { c: 'ht' }); }
function pkNext(M) { const [a, b] = M.pens, c = x => x.filter(k => k.ok).length, left = x => Math.max(0, 5 - x.length); if (a.length === b.length && a.length >= 5 && c(a) !== c(b) || a.length <= 5 && b.length <= 5 && (c(a) > c(b) + left(b) || c(b) > c(a) + left(a))) { M.pw = c(a) > c(b) ? 0 : 1; return null; } const s = a.length === b.length ? M.pf1 : a.length < b.length ? 0 : 1, l = M.pl[s], p = l[M.pens[s].length % l.length]; return { s, p, me: p.me, save: s !== M.side && S.p.pos === 'GK' && alive(M, M.side).some(x => x.me) }; }
function pkTake(M, n, ok) { M.pens[n.s].push({ n: n.p.n, ok: ok ? 1 : 0, me: n.me }); }
const pkP = n => n.me ? clamp(.72 + (S.p.a.men - 75) * .006 + hard() * .1, .5, .93) : clamp(.75 + (n.p.o - 80) * .006, .6, .88) - (n.save ? clamp((S.p.a.sho - 70) * .004, 0, .12) : 0);
function shootout(M) { if (!M.pens) pkStart(M); let n; while (n = pkNext(M)) pkTake(M, n, gPk(M, n) ?? chance(pkP(n))); return M.pw === M.side; }

// ---------- full-time ----------
function rate(M) {   // ratings for all players, yours included
  const o = []; [0, 1].forEach(s => { const T = M.T[s], ag = M.sc[1 - s], d = M.sc[s] - ag; T.on.concat(T.off).filter(Boolean).forEach(p => { const mins = (p.to ?? (M.et ? 120 : 90)) - (p.from || 0); let r; if (p.me) r = M.r; else r = 6.5 + p.r + hg(p.k + S.s + S.y, 'r') * .28 + clamp((p.o - T.kn) * .025, -.2, .25) + Math.sign(d) * .22 + clamp(d, -3, 3) * .06 + (mins > 45 && 'GK CB FB DM'.includes(p.pos) ? (ag === 0 ? .55 : -.14 * Math.max(0, ag - 1)) : 0); p.rt = p.me ? r : clamp(Math.round((mins < 25 ? 6.4 + (r - 6.4) * .7 : r) * 10) / 10, 3.5, 10); p.min = mins; o.push(p); }); }); return o;
}
const mSoft = (k, v) => typeof soft === 'function' ? soft(k, v) : v;
function finish(M) {
  M.wd = when();
  const s = M.s, mi = Math.max(0, Math.min(M.et ? 120 : 90, M.to) - M.from), us = M.sc[M.side], th = M.sc[1 - M.side], f = M.fx; let win = us > th ? 1 : us < th ? -1 : 0; if (M.pw !== undefined) win = M.pw === M.side ? 1 : -1;
  if (S.bnx && !M.fx.nat && (M.pun || M.st === 'out' && !S.p.inj)) { if (!--S.bnx) delete S.bnx; } M.done = 1; M.win = win; const P = S.p.pos, D = 'CB FB DM GK'.includes(P), T = S.tot; M.r = 0;
  if (mi > 0) { let r = 6.45 + M.bg * Math.min(1, mi / 70) + M.pt * (mi < 30 ? .85 : 1) + win * .28 + (D ? (th === 0 && mi > 60 ? (P === 'GK' || P === 'CB' ? .65 : .4) : -.14 * Math.max(0, th - 1)) : 0) - s.yc * .12; if (M.wrt) r = M.wrt; if (M.god?.rating) r = M.god.one ? M.god.rating : Math.max(r, M.god.rating); M.r = clamp(Math.round(r * 10) / 10, 3, 10); }
  const all = rate(M), top = all.slice().sort((a, b) => b.rt - a.rt || (a.me ? -1 : 1))[0]; M.motm = top;
  if (mi > 0) {
    const r = M.r; s.ap = 1; s.st = M.st === 'start' ? 1 : 0; s.min = mi; s.rs = r; s.cs = th === 0 && mi > 60 ? 1 : 0; s.mom = top.me ? 1 : 0; s.ti = clamp(Math.round(M.ti + win * 6), 5, 99);
    const B = f.comp === 'F' ? S.ps.ss = S.ps.ss || zst() : S.ss[f.comp === 'T' ? (f.nat ? 'I' : 'E') : f.comp]; for (const k in s) B[k] = (B[k] || 0) + s[k];
    if (f.comp !== 'F') { if (f.nat) { T.nap++; T.ng += s.g; T.na += s.a; } T.ap++; T.g += s.g; T.a += s.a; T.cs += s.cs; T.xg += s.xg; T.mom += s.mom; T.yc += s.yc; T.rc += s.rc; if (s.g >= 3) T.hat++; T.wg = (T.wg || 0) + (s.wg || 0); T.wa = (T.wa || 0) + (s.wa || 0); if (M.wrm) T.wm = (T.wm || 0) + 1; }
    S.form.push(r); if (S.form.length > 6) S.form.shift();
    const d = r - 6.75; if (!f.nat) { bump('mgr', mSoft('mgr', clamp(d * 1.9, -4, 4))); bump('fans', mSoft('fans', clamp(d * 1.6 + s.g * .7, -4, 5))); } bump('team', mSoft('team', clamp(d * .9 + s.a * .8, -2, 3))); bump('mor', clamp(d * 3 + win * 1.5, -7, 7));
    const big = f.fin ? 2.5 : f.comp === 'F' ? .4 : f.comp === 'E' || f.comp === 'T' ? 1.5 : 1; bump('fame', mSoft('fame', (s.g * .8 + s.a * .4 + Math.max(0, d) * .5) * big)); bump('aura', mSoft('aura', clamp((d * .8 + s.g * .7 - s.rc * 4) * big, -4, 5))); S.fol *= 1 + clamp(.002 + s.g * .007 * big + s.a * .003 + (r > 8 ? .004 : 0), 0, .06);
    S.p.fit = gA('fresh') ? 100 : clamp(S.p.fit - mi * .3, 15, 100); M.inj = 0; if (f.comp !== 'F' && !S.noinj && chance((mi / 90) * .014 * (1 + Math.max(0, 78 - S.p.fit) / 18) * (S.own.physio ? .65 : 1) * (age() > 31 ? 1.4 : 1))) { S.p.inj = pick([2, 2, 3, 3, 4, 5, 7, 10, 18, 30]); M.inj = S.p.inj; S.q.push({ t: 'injury', n: S.p.inj }); }
    if (s.rc && f.comp !== 'F') S.p.sus = s.yc > 1 ? 1 : 3; if (f.nat) S.natp += win * .5 + (r > 7.5 ? .3 : 0); if (S.con.gb && s.g && !f.nat && f.comp !== 'F') S.cash += S.con.gb * 1e3 * s.g; if (S.con.csb && s.cs && !f.nat && f.comp !== 'F') S.cash += S.con.csb * 1e3;
    if (f.nat) ntPlayed(M); if (f.comp === 'L') { const m = slotDate().getUTCMonth(), Q = S.pm; if (Q && Q.m !== m) { month(Q); S.pm = null; } S.pm = S.pm || { m, n: 0, r: 0, g: 0, a: 0 }; S.pm.n++; S.pm.r += r; S.pm.g += s.g; S.pm.a += s.a; }
  } else { if (!f.nat && M.st === 'out' && !S.p.inj && !S.p.sus) { bump('mor', -1.5); } else if (M.st === 'bench') bump('mor', -.8); }
  gUsed(f); if (S.p.sus > 0 && M.st === 'out' && !f.nat) S.p.sus--;
  if (!f.nat && f.comp !== 'F') { all.forEach(p => { if (p.me || p.k[0] === 'z') return; const s1 = M.T[M.side].on.includes(p) || M.T[M.side].off.includes(p), g = M.gl.filter(x => x.k === p.k).length, a = M.gl.filter(x => x.a === p.k).length; if (s1) { const t = S.tm[p.k] = S.tm[p.k] || [0, 0, 0, 0, 0, 0]; t[0]++; t[1] += g; t[2] += a; t[3] = +(t[3] + p.rt).toFixed(1); if (f.comp === 'L') { t[4] += g; t[5] += a; } } track(p.k, g, a, f.comp); }); }
  S.sm.unshift({ d: S.s, c: f.comp, n: f.name, rd: f.rd, h: f.h, a: f.a, sc: M.sc.slice(), r: M.r, g: s.g, as: s.a, w: win, p: M.pw !== undefined ? 1 : 0, mi, st: M.st, gl: M.gl.map(x => [x.m, x.s, x.me ? '*' : sn(x.n), x.am ? '*' : x.an ? sn(x.an) : '']), wr: M.wrm ? 2 : M.wr ? 1 : undefined, mm: top.me ? '*' : sn(top.n) }); if (S.sm.length > 70) S.sm.pop(); S.sm.slice(24).forEach(x => { if (x.gl) x.gl = x.gl.filter(g => g[2] === '*' || g[4] === '*'); });
  if (f.comp === 'F') { psDone(M); return M; } if (S.bet) settle(M); marks(M); lifeAfter(M); const g = M.sc.slice(); if (M.pw !== undefined) g[2] = M.pw; resolveSlot(g);
  if (f.fin) { const k = f.key; if (win > 0) trophy(f.comp === 'C' ? DATA.leagues[k].cup : f.comp === 'E' ? DATA.conts[k].n : DATA.tours[k].n, f.comp === 'C' ? 'cup' : k); else S.lost.push(f.name); }
  return M;
}
function month(Q) { if (Q.n < 3) return; const r = Q.r / Q.n; if (r >= 7.45 && chance((r - 7.2) * 1.25)) { S.potm = (S.potm || 0) + 1; S.q.push({ t: 'potm', m: Q.m, g: Q.g, a: Q.a, r: +r.toFixed(2) }); bump('fame', 1.5); bump('aura', 2); } }
// Playing it your way: the final numbers are yours, the rest of the match is built around them.
function writtenMatch(f, m) {
  const M = mkMatch(f, 1), n = (v, hi = 12) => clamp(Math.round(+v || 0), 0, hi), s = M.s, us = M.side, A = [n(m.us, 15), n(m.them, 15)], g = Math.min(n(m.goals), A[0]), a = Math.min(n(m.assists), A[0] - g), used = new Set(), mn = (x, lo = 3, hi = 92) => { let v = n(x, 120) || ri(lo, hi); while (used.has(v)) v++; used.add(v); return v; }, mm = Array.isArray(m.minutes) ? m.minutes : [], sc = (Array.isArray(m.scorers) ? m.scorers : []).filter(x => typeof x === 'string' && !nzz(S.p.n).includes(nzz(x))), so = (Array.isArray(m.their_scorers) ? m.their_scorers : []).filter(x => typeof x === 'string');
  M.wrm = 1; for (let i = 0; i < g; i++) M.ev.push({ m: mn(mm[i]), t: 'mg' }); for (let i = 0; i < A[0] - g; i++) M.ev.push({ m: mn(), t: 'g', s: us, n: sc[i], am: i < a }); for (let i = 0; i < A[1]; i++) M.ev.push({ m: mn(), t: 'g', s: 1 - us, n: so[i] });
  [us, 1 - us].forEach((sd, i) => { for (let k = ri(5, 10) - A[i]; k > 0; k--) M.ev.push({ m: ri(2, 93), t: 'sh', s: sd, c: 'box', x: 1e-4, no: 1 }); }); M.ev = M.ev.filter(e => e.t !== 'rc'); s.g = g; s.a = a; s.wg = g; s.wa = a; s.sh = g + ri(1, 3); s.sot = Math.min(s.sh, g + 1); s.xg = +(g * .42 + .2).toFixed(2); s.xa = a * .4; s.kp = a + ri(0, 3); if (S.p.pos === 'GK') s.sv = n(m.saves, 15) || ri(2, 6);
  sortEv(M); let e; while (e = step(M)); [us, 1 - us].forEach(sd => { M.X.xg[sd] = Math.max(M.X.xg[sd], M.X.sh[sd] * .07); }); M.X.sh[us] += s.sh - g; M.X.sot[us] += s.sot - g;
  if (m.red) { M.s.rc = 1; M.X.rc[us]++; } else if (m.yellow) { M.s.yc = 1; M.X.yc[us]++; } const auto = 6.6 + g * .9 + a * .65 + (A[0] > A[1] ? .3 : A[0] < A[1] ? -.3 : 0); M.wrt = clamp(+m.rating || auto, 3, 10); S.p.inj = 0;
  if (needsET(M)) { if (m.won_if_level === true || m.won_if_level === false) { pkStart(M); while (pkNext(M)) { const k = pkNext(M), good = (k.s === us) === (m.won_if_level !== false); pkTake(M, k, k.me ? m.won_if_level !== false : good ? chance(.9) : M.pens[k.s].length < 2 ? chance(.5) : false); } if ((M.pw === us) !== (m.won_if_level !== false)) M.pw = m.won_if_level === false ? 1 - us : us; } else shootout(M); }
  return finish(M);
}
