// Road to GOAT: a world that does not stand still. Windows that change teams, coaches who come and go, rumours that sometimes come true,
// a new shirt every summer, and what all of it does to your place in the side.

// ---------- coaches ----------
// S.cch[club number] = [name, formation, style, since]. Only changes are stored: everybody else still has the coach of December 2026.
const CREAL = new Set(Object.values(DATA.coaches)), REALC = n => CREAL.has(n);
const coach0 = c => S.cch?.[CI[c]]?.[0] || DATA.coaches[c] || nameBy(DATA.lgNames[CLUB[c]?.lg] || 'en', hf(c, 'co1'), hf(c, 'co2'));
const coachOf = c => c === S.club && S.mgr ? S.mgr.n : coach0(c);
const chSet = (c, n, f, st) => { (S.cch = S.cch || {})[CI[c]] = [n, FORM[f] ? f : formOf(c), STYLES[st] ? st : styleOf(c), S.y]; };
const stamp = () => S.y * 90 + S.s;
// Somebody goes, somebody comes. The one who goes waits for a phone call; now and then he gets one.
function coachNew(c, o = {}) {
  const out = coachOf(c), r = R(c), f0 = c === S.club ? S.mgr.f : formOf(c), F = S.cfree = (S.cfree || []).filter(x => stamp() - x.at < 260), near = x => !(lgOf(x) === lgOf(c) && r > 84 && R(x) > 84) && (CLUB[x]?.conf === CLUB[c].conf || CLUB[x]?.lg === 'KSA' || CLUB[x]?.lg === 'MLS'), z = F.filter(x => x.n !== out && Math.abs(x.r - r) < 8 && x.c !== c && riv(x.c, c).v < 4 && near(x.c)), used = new Set([out, ...F.map(x => x.n)]); let n = o.n || '', from = '';
  if (!n && z.length && chance(.55)) { const x = pick(z); n = x.n; S.cfree = F.filter(y => y !== x); }
  if (!n && !o.deep && chance(.4)) { const l = []; for (const k in S.lg) if (DATA.leagues[k].q > .5 && DATA.leagues[k].conf === CLUB[c].conf) S.lg[k].forEach(x => { const d = r - R(x); if (x !== c && x !== S.club && d > 1.5 && d < 11 && riv(x, c).v < 4 && !(k === lgOf(c) && r > 84 && R(x) > 84)) l.push(x); }); if (l.length) { from = pick(l); n = coachOf(from); } }
  for (let i = 0; !n && i < 12; i++) { const g = genName(DATA.lgNames[chance(.62) ? CLUB[c].lg : pick(['ESP', 'ITA', 'GER', 'POR', 'ARG', 'NED', 'FRA'])] || 'en'); if (!used.has(g)) n = g; }
  const f = chance(.4) ? f0 : pick(['4-3-3', '4-2-3-1', '4-2-3-1', '4-4-2', '3-4-2-1', '3-5-2']); chSet(c, n, f, pick(Object.keys(STYLES))); if (!o.quiet) S.cfree.push({ n: out, r, c, at: stamp() }); if (S.cfree.length > 26) S.cfree.shift(); if (S.wx?.[c]) delete S.wx[c];
  (S.cgs = S.cgs || []).unshift({ c, out, in: n, from, f0, f1: f, y: S.y, s: S.s, sk: o.sk ? 1 : 0 }); S.cgs.length = Math.min(S.cgs.length, 46);
  if (from) coachNew(from, { deep: 1, quiet: 1 }); if (c === S.club) { S.mgr = mkMgr(c); S.rel.mgr = 50; const g = typeof ch === 'function' && S.chat && ch('gaffer'); if (g) { g.n = S.mgr.n; g.m = []; g.un = 0; if (S.rem) delete S.rem.gaffer; } S.q.push({ t: 'newmgr', out, sk: o.sk ? 1 : 0, from }); } return n;
}
// Summer: about one bench in five changes hands; more of them where it went wrong.
function coachSummer() {
  const L = S.last; for (const k in S.lg) S.lg[k].forEach(c => { const l = L.tab[k], i = l ? l.indexOf(c) : -1, ex = S.lg[k].slice().sort((a, b) => R(b) - R(a)).indexOf(c), d = i < 0 ? 0 : i - ex, since = S.cch?.[CI[c]]?.[3] ?? YEAR0 - 1; if (S.y - since < 1 && d < 6) return; let p = .13 + clamp(d * .028, -.09, .3) + (R(c) > 86 ? .03 : 0); if (c === S.club && S.mgr.set) p = 0; if (c === S.club && S.loan) p *= .5; if (chance(p)) coachNew(c, { sk: d > 3 ? 1 : 0 }); });
}

// ---------- one deal ----------
// Moves a player without rebuilding every squad in the world.
function mv1(k, c) { cached(); const a = clubOfP(k); if (base(k).c === c) delete S.pc[k]; else S.pc[k] = CI[c]; if (MV[a]) MV[a] = MV[a].filter(x => x !== k); if (S.pc[k] !== undefined) (MV[c] = MV[c] || []).push(k); PC.delete(k); if (ST[k]) ST[k].c = c; }
const FEEX = { GK: .45, CB: .8, FB: .78, DM: .85, CM: .95, AM: 1, W: 1.05, ST: 1.05 };
const feeOf = (p, w) => p.age > 33 || p.age > 28 && chance(w ? .03 : .16) ? 0 : (v => v > 20 ? Math.round(v) : Math.max(.5, Math.round(v * 2) / 2))(value(p.o, p.age, p.p) * (FEEX[p.pos] || 1) * (.72 + rnd() * .5));
let TW = null;     // the window that is running: { cl: clubs, x: elevens before it, u: who has moved, o: the log, by: players by position, lx: starters each club has lost }
const LQ = c => DATA.leagues[lgOf(c)]?.q || .5, twCap = c => c === S.club ? TW.w ? 1 : 3 : TW.w ? 1 : R(c) > 87 ? 2 : 3;
const twX = c => { let s = TW.x.get(c); if (!s) TW.x.set(c, s = new Set(lineup(squadOf(c), c === S.club ? S.mgr.f : formOf(c), 0, c).filter(Boolean).map(p => p.k))); return s; };
const twLog = (k, p, from, to, x) => { TW.u.add(k); const z = { k, n: p.n, pos: p.pos, o: p.o, from, to, fee: feeOf(p, TW.w), a: p.age, ...x }; if (twX(from).has(k)) { z.x = 1; TW.lx[from] = (TW.lx[from] || 0) + 1; } TW.o.push(z); return z; };
const twFree = (k, from) => !TW.u.has(k) && !(from === S.club && TW.safe.has(person(k).n)) && !((TW.lx[from] || 0) >= twCap(from) && twX(from).has(k)), RIVX = (a, b) => riv(a, b).v > 4 || riv(a, b).v > 3 && lgOf(a) === lgOf(b);
// How odd it would be for him to go from a to b: nobody of twenty-five leaves a big league for the sunshine.
const twFar = (p, a, b) => { const g = LQ(a) - LQ(b); return g < .12 ? 0 : p.age > 32 ? -.6 : p.age > 29 ? g * 8 : g * (p.o > 79 ? 34 : 18); };
// k goes to C. The man he pushes out goes to a third club, and that club's man fills the hole k left behind. So every squad stays whole.
function deal(k, C, o = {}) {
  const p = person(k), A = clubOfP(k); if (A === C || !CLUB[C]) return null; let b = null, bd = 1e9;
  for (const j of keysOf(C)) { if (!twFree(j, C)) continue; const q = person(j); if (q.pos !== p.pos || ST[j] && !(o.big && q.o <= p.o + 1)) continue; const d = Math.abs(q.o - Math.min(p.o - 2.5, need(R(C)) - 1.5)) - (q.age > 31 ? 1.5 : 0) + (S.inj?.[j] ? 3 : 0) + (q.o > p.o ? (q.o - p.o) * 2.5 : 0) + (twX(C).has(j) ? q.age > 30 ? .5 : 2.6 : 0) + (q.age < 28 && q.o > need(R(C)) - 1.5 ? 3.5 : 0) + rnd() * 1.6; if (d < bd) { bd = d; b = j; } }
  if (!b || bd > (o.must ? 40 : 8)) return null; const B = person(b), tA = Math.min(p.o - 1, need(R(A)) + 1); let D = '', d = null, best = 1e9;
  for (let i = 0; i < 70; i++) { const z = pick(TW.cl); if (z === A || z === C || RIVX(z, C)) continue; const f1 = Math.abs(need(R(z)) + .5 - B.o) * 1.25 + twFar(B, C, z); if (f1 > best) continue; for (const j of keysOf(z)) { if (!twFree(j, z) || ST[j]) continue; const q = person(j); if (q.pos !== p.pos || A === 'Athletic Club' && q.nat !== 'ESP') continue; const f = f1 + Math.abs(q.o - tA) + (q.age > 31 ? 1.5 : 0) + (RIVX(z, A) ? 4 : 0) + twFar(q, z, A) + (R(z) > R(A) + 2 && twX(z).has(j) ? 5 : 0); if (f < best) { best = f; D = z; d = j; } } }
  const z = twLog(k, p, A, C, { m: 1, ...o.x }); mv1(k, C); if (d && best < 9) { const q = person(d); twLog(b, B, C, D); twLog(d, q, D, A); mv1(b, D); mv1(d, A); } else { twLog(b, B, C, A); mv1(b, A); } return z;
}

// ---------- one window ----------
const twWant = (k, C, top) => {
  const p = person(k), A = clubOfP(k), d = R(C) - R(A), key = twX(A).has(k); if (A === C || !twFree(k, A) || RIVX(A, C) && !chance(.02)) return 0; if (A === S.club && !top) return 0; const far = twFar(p, A, C); if (far > 1.6) return 0;
  return (key ? d > 5 ? 1 : d > 2.5 ? .6 : d > 0 ? .14 : d > -2 ? .05 : 0 : d > -3 ? 1 : p.age > 30 || p.o < need(R(A)) - 2 ? .5 : .15) * (TW.w && key ? .35 : 1);
};
function twShop(C, n, o = {}) {   // a club looks at its own eleven and buys where it hurts
  for (let i = 0; i < n; i++) {
    const f = C === S.club ? S.mgr.f : formOf(C), xi = lineup(squadOf(C), f, 0, C), nd = need(R(C)); const s = xi.map((p, j) => p ? [nd + 2 - p.o + (p.age > 31 ? 2.5 : p.age > 29 ? 1 : 0) + rnd() * 4 - (TW.u.has(p.k) ? 9 : 0), p, FORM[f][j][0]] : null).filter(Boolean).sort((a, b) => b[0] - a[0])[0]; if (!s) return; const [, was, pos0] = s, pos = o.pos || (was.pos === 'GK' || pos0 === 'GK' ? 'GK' : was.pos);
    let k = null, bv = -1e9; const pool = TW.by[pos] || []; for (let t = 0; t < 90; t++) { const j = pick(pool), p = person(j); if (p.o < was.o + .5 - (o.w ? 1 : 0) || p.o > nd + 6 || p.age > 31 || C === 'Athletic Club' && p.nat !== 'ESP' || !chance(twWant(j, C))) continue; const v = p.o + (p.p - p.o) * .25 + rnd() * 4 - (p.age > 28 ? 1.5 : 0) + (lgOf(clubOfP(j)) === lgOf(C) ? .8 : 0); if (v > bv) { bv = v; k = j; } } if (k) deal(k, C, { big: 1 });
  }
}
function windowRun(w) {     // Bilbao only signs its own, so it stays out of the market
  cached(); const cl = []; for (const k in S.lg) if (DATA.leagues[k].q > .3 || k === lgOf(S.club)) S.lg[k].forEach(c => (c !== 'Athletic Club' || c === S.club) && cl.push(c)); const cur = S.y * 2 + (w ? 1 : 0), me = S.club, by = {}; TW = { cl, w, lx: {}, x: new Map(), u: new Set((S.mvk || []).flat()), o: [], by, safe: new Set() };
  cl.forEach(c => { if (!DATA.squads[c]) return; keysOf(c).forEach(k => { const p = person(k); (by[p.pos] = by[p.pos] || []).push(k); }); }); const avg = c => { const l = lineup(squadOf(c), c === me ? S.mgr.f : formOf(c), 0, c).filter(Boolean); return l.reduce((a, p) => a + p.o, 0) / (l.length || 1); };
  const pals = S.pals || [], mine = S.palw || []; pals.forEach(n => { if (mine.includes(n) ? !chance(.12) : !chance(w ? .08 : .3)) TW.safe.add(n); }); const big = cl.slice().sort((a, b) => R(b) - R(a)).slice(0, 26), LG = lgOf(me) ? S.lg[lgOf(me)] : [], T = [...new Set([...big, ...LG])], A0 = Object.fromEntries(T.map(c => [c, avg(c)])); T.forEach(twX); if (me) twX(me);
  // what the papers said would happen, sometimes happens
  (S.rum || []).forEach(r => { if (r.done) return; if (stamp() - r.at > 60) { r.done = 2; return; } if (chance(r.p || .42) && CLUB[r.to] && twFree(r.k, clubOfP(r.k)) && clubOfP(r.k) !== r.to) { const p = person(r.k), z = deal(r.k, r.to, { big: 1, ...(r.cm && r.to === me ? { x: { cm: 1 } } : {}) }); r.done = z ? 1 : 2; if (z && r.cm && r.to === me && !(S.comp && S.y - S.comp.y < 2)) S.comp = { n: p.n, k: r.k, o: p.o, fee: z.fee, from: z.from, y: S.y, at: stamp() + 1 }; } else r.done = 2; });
  // your club: somebody for your position, the man you pushed out, and whatever else it needs
  if (!S.loan || w) twMine(w);
  // the stars who have outgrown their clubs, and the old ones who go where it is warm
  S.st.slice().forEach(x => { if (x.c === me && TW.safe.has(x.n)) return; const a = S.y - x.by, over = x.o - need(R(x.c)), up = R(x.c) > 88 ? .022 : over > 3.5 ? .3 : over > 2 ? .13 : .02, old = a > 34 ? .3 : a > 32 && over < 2 ? .16 : 0; if (TW.u.has(x.k) || !chance((w ? a > 33 ? .5 : .18 : 1) * (up + old))) return; const l = {}; for (const c of cl) { const k = lgOf(c), d = R(c) - x.o, far = k === 'KSA' || k === 'MLS'; if (c === x.c || RIVX(c, x.c)) continue; if (old ? far && a > 33 || LGNAT[k] === x.nat && d > -14 || d > -5 && d < 2 && LQ(c) > .7 && LQ(x.c) > .7 : LQ(c) > (a < 30 || x.o > 82 ? .84 : .6) && d > -4 && d < 6 && R(c) > R(x.c) + .5) l[c] = (far ? 1.2 : LQ(c) ** 2) * (LGNAT[k] === x.nat ? 2 : 1); } const c = Object.keys(l).length ? wpick(l) : ''; if (c) deal(x.k, c, { big: 1, x: { star: 1 } }); });
  // the clubs with money
  shuffle(T).forEach(c => { if (c === me || c === 'Athletic Club') return; const nc = (S.cgs || []).some(g => g.c === c && g.y === S.y), rich = S.rich?.[CI[c]]; const n = w ? chance(R(c) > 85 ? .42 : .25) ? 1 : 0 : Math.min(5, pois(1.15) + (R(c) > 85 ? 1 : 0) + (nc && chance(.5) ? 1 : 0) + (rich ? 2 : 0)); twShop(c, n, { w }); });
  // everybody else
  const N = TW.o.length + (w ? 14 : 42); for (let i = 0; i < 260 && TW.o.length < N; i++) { const A = pick(cl); if (A === me || !DATA.squads[A] && !chance(.2)) continue; const l = keysOf(A).filter(k => twFree(k, A) && !ST[k]); if (!l.length) continue; const k = pick(l), p = person(k); if (p.age < 19 || p.age > 35 || twX(A).has(k) && chance(w ? .7 : .35)) continue; let C = '', bd = 5; for (let j = 0; j < 9; j++) { const z = pick(cl); if (z === A || z === me || RIVX(z, A)) continue; const d = Math.abs(need(R(z)) + (p.age < 23 ? 2 : 0) - p.o) + (lgOf(z) === lgOf(A) ? 0 : .7) + twFar(p, A, z) + rnd() * 1.5; if (d < bd) { bd = d; C = z; } } if (C) deal(k, C); }
  // a better team is a better team
  T.forEach(c => { const d = avg(c) - A0[c]; if (S.r[c] !== undefined) S.r[c] = clamp(S.r[c] + clamp(d * .4, -1.2, 1.4), 55, 95); });
  T.concat(me).forEach(c => { const xi = new Set(lineup(squadOf(c), c === me ? S.mgr.f : formOf(c), 0, c).filter(Boolean).map(p => p.k)); TW.o.forEach(z => { if (z.to === c && xi.has(z.k)) z.xi = 1; }); }); NSQ = {};
  const imp = z => (z.from === me || z.to === me ? 200 : 0) + (T.includes(z.to) || T.includes(z.from) ? 24 : 0) + (z.xi ? 12 : 0) + (z.x ? 8 : 0) + (z.star ? 14 : 0) + z.o + z.fee * .12; S.mvk = [TW.o.map(z => z.k), ...(S.mvk || [])].slice(0, 3); const out = TW.o.sort((a, b) => imp(b) - imp(a)).slice(0, w ? 30 : 84).map(z => ({ ...z, y: S.y, ...(w ? { w: 1 } : {}) })); TW = null; return out;
}
// Your own club. S.comp: they bought somebody for your position. S.spot: the man whose place you took.
function twMine(w) {
  const me = S.club, D = depth(), rv = D.riv, o = ovr(), nd = need(R(me)), sp = S.spot && S.y - S.spot.y < 2 && person(S.spot.k), pos = S.p.pos; if (sp && clubOfP(S.spot.k) === me && twFree(S.spot.k, me) && chance(w ? .34 : .62)) { const l = {}; TW.cl.forEach(c => { const d = Math.abs(need(R(c)) - sp.o); if (c !== me && d < 4 && !RIVX(c, me) && twFar(sp, me, c) < 1.6) l[c] = LQ(c) / (1 + d); }); if (Object.keys(l).length) { const z = deal(S.spot.k, wpick(l), { big: 1, must: 1, x: { sp: 1 } }); if (z) S.spot.gone = z.to; } }
  if (pos !== 'GK' || chance(.4)) if (chance((w ? .06 : .2) * (o < nd + 1 ? 1.5 : o > nd + 5 ? .4 : 1)) && !(S.comp && S.y - S.comp.y < 2)) { let k = null, v0 = -99; (TW.by[pos] || []).forEach(j => { const p = person(j); if (p.o < Math.max(nd - .5, o - 1) || p.o > Math.max(nd, o) + 6 || p.age > 30 || me === 'Athletic Club' && p.nat !== 'ESP' || !chance(twWant(j, me) * 2)) return; const v = p.o + rnd() * 5; if (v > v0) { v0 = v; k = j; } }); if (k) { const z = deal(k, me, { big: 1, must: 1, x: { cm: 1 } }); if (z) S.comp = { n: z.n, k, o: z.o, fee: z.fee, from: z.from, y: S.y, at: stamp() + 1 }; } }
  twShop(me, w ? chance(.45) ? 1 : 0 : ri(1, 3), { w }); if (!w) for (let i = 0, n = ri(1, 2); i < n * 6 && n > 0; i++) { const l = keysOf(me).filter(k => twFree(k, me) && !ST[k]); if (!l.length) break; const k = pick(l), p = person(k), c = pick(TW.cl); if (c === me || RIVX(c, me) || Math.abs(need(R(c)) - p.o) > 2.5 || twFar(p, me, c) > 1.6) continue; if (deal(k, c)) n--; }
}
// Everything that happens to football between two seasons, or in January.
function worldWindow(w) { if (!w) coachSummer(); const l = windowRun(w); S.wnd = stamp() + (w ? 0 : 1); logMoves(l); return l; }
