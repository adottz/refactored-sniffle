// Road to GOAT: everyone else in football. Real squads, ages, transfers, line-ups, national teams.
// A slot is a place in world football. It starts as a real player. When that player retires, a youngster takes the slot,
// so squads keep their size and balance for a whole career. The save only stores what changed: moves, retirements, injuries.
const CK = Object.keys(CLUB), CI = Object.fromEntries(CK.map((c, i) => [c, i]));     // club numbers used in saves: only ever add clubs at the end
const LGNAT = { ENG: 'ENG', CHA: 'ENG', ESP: 'ESP', ITA: 'ITA', GER: 'GER', FRA: 'FRA', POR: 'POR', NED: 'NED', TUR: 'TUR', MLS: 'USA', KSA: 'KSA', BRA: 'BRA', ARG: 'ARG', MEX: 'MEX' };
function hsh(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 13; return h >>> 0; }
const hf = (s, i) => hsh(s + '/' + i) / 4294967296, hg = (s, i) => (hf(s, i) + hf(s, i + 'b') + hf(s, i + 'c')) * 2 - 3;   // 0..1, and roughly -3..3 around 0
const PL = {}, HOME = {}, BYF = { 'Barış Alper Yılmaz': 2000 };      // a wrong birth year in the squad file; the key stays as it was
(function () {
  const F = { D: ['CB', 'FB', 'CB', 'FB'], M: ['CM', 'DM', 'CM', 'AM'], A: ['ST', 'W', 'W', 'ST'] };
  for (const c in DATA.squads) { let i = 0; HOME[c] = DATA.squads[c].split(';').map(l => { const a = l.split('|'), k = hsh(a[0] + a[3]).toString(36); PL[k] = { k, n: a[0], pos: F[a[1]] ? F[a[1]][i++ % 4] : a[1], num: +a[2], by: BYF[a[0]] || +a[3], o: +a[4], nat: a[5], c }; return k; }); }
})();
const GT = 'GK GK FB FB FB CB CB CB CB DM DM CM CM CM AM AM W W W W ST ST ST'.split(' ');
const homeKeys = c => HOME[c] || (HOME[c] = CLUB[c] ? GT.map((_, i) => 'g' + CI[c] + '.' + i) : []);
const oldNm = () => !!S && !S.nv;
function nameBy(pool, a, b) { const [f, l] = nmList(DATA.names[pool] ? pool : 'en', oldNm()); return f[Math.floor(a * f.length)] + ' ' + l[Math.floor(b * l.length)]; }
function base(k) {
  if (PL[k]) return PL[k]; const [ci, i] = k.slice(1).split('.').map(Number), c = CK[ci], pos = GT[i], lg = CLUB[c].lg || '', r = CLUB[c].r * .9 + 5, first = GT.indexOf(pos) === i || (GT.indexOf(pos) === i - 1 && 'FB CB W CM'.includes(pos));
  const pool = DATA.lgNames[lg] || { UEFA: 'sl', CONMEBOL: 'es', CONCACAF: 'es', AFC: 'ar' }[CLUB[c].conf] || 'en', loc = hf(k, 1) < .72;
  return PL[k] = { k, n: nameBy(loc ? pool : pick2(['pt', 'es', 'fr', 'wa', 'sl', 'en'], hf(k, 2)), hf(k, 3), hf(k, 4)), pos, num: i + 1, by: YEAR0 - 19 - Math.floor(hf(k, 5) * 15), o: Math.round(r + (first ? 1 : -4) + hg(k, 6)), nat: '', c, gen: 1, ln: loc ? LGNAT[lg] || '' : '' };
}
const pick2 = (a, u) => a[Math.floor(u * a.length)];

let PC = new Map(), PCY = '', MV = null, ST = {}, PLO = null;      // caches, rebuilt whenever the season or the save changes
function fresh() { if (PLO !== oldNm()) { PLO = oldNm(); for (const k in PL) if (PL[k].gen) delete PL[k]; } PC = new Map(); PCY = S.y + '|' + S.cid; ST = {}; S.st.forEach(x => { if (x.k) ST[x.k] = x; }); MV = {}; for (const k in S.pc) (MV[CK[S.pc[k]]] = MV[CK[S.pc[k]]] || []).push(k); NSQ = {}; }
const cached = () => { if (!MV || PCY !== S.y + '|' + S.cid) fresh(); };
const retAge = (k, g, pos) => (pos === 'GK' ? 37 : 34) + Math.floor(hf(k, 'r' + g) * 4);
// Your number is yours: whoever had it takes the first free one.
function numOf(p) { if (!S?.p || !p.num || p.num !== S.p.num || p.k === 'me' || p.me || clubOfP(p.k) !== S.club) return p.num || 0; const u = new Set(squadOf(S.club).map(x => x.num)); let n = 14; while (u.has(n) || n === S.p.num) n++; return n; }
function person(k) {
  cached(); let p = PC.get(k); if (p) return p;
  const x = ST[k], b = base(k), Y = S.y;
  if (x) p = { k, n: x.n, pos: x.pos, o: x.o, p: x.p, by: x.by, nat: x.nat, star: 1 };
  else {
    let g = 0, by = b.by, n = b.n, nat = b.nat || b.ln, start = YEAR0, o = b.o, a0 = YEAR0 - by; const peak = a0 > 31 ? Math.min(b.o + Math.min(6, (a0 - 31) * 1.3), 91) : b.o + (a0 <= 19 ? 9 : a0 <= 21 ? 5 : a0 <= 23 ? 2 : 0);
    let pot = b.o + clamp((98 - b.o) / 22, .3, 1) * Math.max(0, a0 <= 19 ? 10 + hg(k, 'p') * 3 : a0 <= 21 ? 6 + hg(k, 'p') * 2.4 : a0 <= 23 ? 3.5 + hg(k, 'p') * 1.6 : a0 <= 26 ? 1.4 + hg(k, 'p') : 0);
    let ret = S.rt?.[k] || Math.max(by + retAge(k, 0, b.pos), YEAR0 + 1 + (hf(k, 'q') < .5 ? 1 : 0));
    while (Y >= ret) { g++; start = ret; const s = k + '#' + g; by = ret - 18 - Math.floor(hf(s, 1) * 3); const N = NAT[b.nat] || Object.values(NAT)[Math.floor(hf(s, 7) * 60)]; nat = b.gen ? b.ln : N.id; n = nameBy(b.gen ? DATA.lgNames[CLUB[b.c].lg] || 'es' : N.nm, hf(s, 2), hf(s, 3)); pot = clamp(peak + 1 + hg(s, 4) * 2.2, 55, 94); o = Math.min(pot - 11 + hg(s, 5) * 1.6, 78); ret = by + retAge(k, g, b.pos); }
    for (let y = start; y < Y; y++) { const a = y - by; o += growth(a, o, pot) * (.75 + hf(k + y, 'g') * .5); }
    o += S.po?.[k] || 0; p = { k, n, pos: b.pos, o: Math.round(clamp(o, 45, 99)), p: Math.round(pot), by, nat, num: g ? 0 : b.num, g };
  }
  p.age = Y - p.by; if (!x || !p.num) p.num = p.g ? 2 + Math.floor(hf(k + p.g, 'n') * 60) : S.pc?.[k] !== undefined && CK[S.pc[k]] !== b.c ? 2 + Math.floor(hf(k + S.pc[k], 'n') * 48) : b.num; PC.set(k, p); return p;
}
const clubOfP = k => S.pc?.[k] !== undefined ? CK[S.pc[k]] : base(k).c;
const keysOf = c => { cached(); return homeKeys(c).filter(k => S.pc[k] === undefined || CK[S.pc[k]] === c).concat((MV[c] || []).filter(k => base(k).c !== c)); };
const squadOf = c => keysOf(c).map(person).sort((a, b) => b.o - a.o);
const isReal = k => !!PL[k] && !PL[k].gen && !person(k).g;
let NSQ = {};
function natSquad(n) {
  cached(); if (NSQ[n]) return NSQ[n]; const l = []; for (const c in DATA.squads) homeKeys(c).forEach(k => { if (PL[k].nat === n || ST[k]?.nat === n) { const p = person(k); if (p.nat === n) l.push(p); } });
  S.st.forEach(x => { if (x.nat === n && x.k[0] === 'g') l.push(person(x.k)); }); l.sort((a, b) => b.o - a.o); const q = { GK: 3, CB: 4, FB: 4, DM: 3, CM: 4, AM: 3, W: 5, ST: 4 }, o = [], r = (NR(n) || 70) * .88 + 5;
  for (const pos in q) { const z = l.filter(p => p.pos === pos).slice(0, q[pos]); for (let i = z.length; i < Math.max(2, q[pos] - 1); i++) { const k = 'n' + n + pos + i + '.' + Math.floor((S.y - YEAR0 + hf(n + pos, i) * 8) / 8); z.push({ k, n: nameBy(NAT[n].nm, hf(k, 1), hf(k, 2)), pos, o: Math.round(Math.min(z[z.length - 1]?.o ?? 99, r + (i ? -2.5 : 0) + hg(k, 3))), by: S.y - 21 - Math.floor(hf(k, 4) * 11), nat: n, num: 0, fill: 1 }); } o.push(...z); }
  let u = 1; o.forEach(p => { p.nn = p.pos === 'GK' && u > 1 ? 11 + u : u; u++; }); return NSQ[n] = o.sort((a, b) => b.o - a.o);
}
const clubP = p => p.fill ? '' : clubOfP(p.k);

// ---------- transfers between other clubs ----------
function move(k, c) { if (base(k).c === c) delete S.pc[k]; else S.pc[k] = CI[c]; MV = null; }
// Two players in the same position change places, so every squad stays playable.
function swapIn(k, c, min) { const p = person(k), from = clubOfP(k); let b = null, bd = 99; keysOf(c).forEach(j => { if (ST[j]) return; const q = person(j); if (q.pos !== p.pos) return; const d = Math.abs(q.o - Math.min(p.o - 1.5, need(R(from)))) + (S.inj?.[j] ? 3 : 0); if (d < bd) { bd = d; b = j; } }); if (!b || bd > (min || 99)) return null; move(k, c); move(b, from); cached(); return b; }
function market(n) {
  const T = ['ENG', 'ESP', 'ITA', 'GER', 'FRA', 'POR', 'NED', 'TUR', 'KSA', 'CHA'], W = [1, 1, 1, 1, .9, .45, .45, .4, .25, .5], cl = []; T.forEach((l, i) => S.lg[l].forEach(c => cl.push([c, W[i] * (HOME[c]?.[0]?.[0] === 'g' || !DATA.squads[c] ? .25 : 1)]))); const pickC = () => { for (;;) { const x = pick(cl); if (chance(x[1])) return x[0]; } }, out = [];
  for (let i = 0; i < n * 6 && out.length < n; i++) {
    const from = pickC(), l = keysOf(from).filter(k => !ST[k] && !(S.mvd || {})[k]); if (!l.length) continue; const k = pick(l), p = person(k), gap = p.o - need(R(from)); if (p.age < 19 || p.age > 34 || Math.abs(gap) < 1.5 && chance(.6)) continue;
    let c = null, bd = 5; for (let j = 0; j < 7; j++) { const z = pickC(); if (z === from) continue; const d = Math.abs(need(R(z)) + (p.age < 23 ? 2 : 0) - p.o) + (lgOf(z) === lgOf(from) ? 0 : .7) + rnd() * 1.5; if (d < bd) { bd = d; c = z; } } if (!c || !swapIn(k, c, 6)) continue;
    (S.mvd = S.mvd || {})[k] = 1; out.push({ k, n: p.n, pos: p.pos, o: p.o, from, to: c, fee: p.age > 32 ? 0 : Math.round(value(p.o, p.age, p.p) * (.75 + rnd() * .5) * 2) / 2 });
  }
  S.mvd = {}; return out;
}
function logMoves(l) { S.trn = l.concat(S.trn || []).slice(0, 118); }

// ---------- line-ups ----------
const out4 = k => (S.inj?.[k] || 0) > S.y * 100 + S.s;
const fitP = (pos, slot) => pos === slot ? 0 : FIT[pos]?.[slot] ?? (pos === 'GK' || slot === 'GK' ? 60 : 13);
// l: people, c: the club, if it is one. First the eleven the real coach picks (this season only), then natural positions on the right side of the pitch, then whoever is good enough to play out of position.
function lineup(l, f, noise = 0, c) {
  const sl = FORM[f], W = c && wishOf(c, f), FX = S.wx?.[c]?.f === f ? S.wx[c].k : null, xi = Array(11).fill(null), v = l.map(p => [p, p.o + (noise ? gauss() * noise : 0)]).sort((a, b) => b[1] - a[1]), use = new Set(), put = (i, x) => { if (xi[i]) use.delete(xi[i][0].k); xi[i] = x; use.add(x[0].k); }, at = (x, i) => FX?.[i] === x[0].k ? 0 : W?.[i] === x[0].k ? 0 : fitX(x[0], sl[i]);
  sl.forEach((_, i) => { const w = FX?.[i] ? v.find(x => x[0].k === FX[i]) : W?.[i] && !(FX && FX.includes(W[i])) ? v.find(x => x[0].k === W[i]) : null; if (w && !use.has(w[0].k)) { w[1] += FX?.[i] ? 40 : noise > 3 ? 1.5 : 8; put(i, w); } });
  v.forEach(x => { if (use.has(x[0].k)) return; const o = sl.map((_, j) => j).filter(j => !xi[j] && !at(x, j)); if (!o.length) return; const i = o.length < 2 || sideOf(x[0]) ? o[0] : o.map(j => [j, Math.max(0, ...v.filter(y => y !== x && !use.has(y[0].k) && sideOf(y[0]) && !at(y, j)).map(y => y[1]))]).sort((a, b) => a[1] - b[1])[0][0]; put(i, x); });
  const best = i => { let b = null, bv = -99; v.forEach(x => { if (use.has(x[0].k)) return; const q = x[1] - at(x, i); if (q > bv) { bv = q; b = x; } }); return [b, bv]; };
  sl.forEach((_, i) => { const [b, q] = best(i); if (b && (!xi[i] || q > xi[i][1] - at(xi[i], i) + 2.5)) put(i, b); }); return xi.map(x => x && x[0]);
}
// How a side plays belongs to the coach: it stays until he goes.
const formOf = c => S?.cch?.[CI[c]]?.[1] || FORMOF[c] || pick2(['4-3-3', '4-2-3-1', '4-2-3-1', '4-4-2', '3-4-2-1', '3-5-2'], hf(c, 'f'));
const styleOf = c => S?.cch?.[CI[c]]?.[2] || (R(c) > 84 ? pick2(['Possession', 'High press', 'High press', 'Counter-attack'], hf(c, 's')) : pick2(Object.keys(STYLES), hf(c, 's')));
const mySlots = f => { const l = FORM[f].map((s, i) => [i, fitX(S.p, s)]), m = Math.min(...l.map(x => x[1])); return l.filter(x => x[1] === m).map(x => x[0]); };
// The players in front of you or behind you for your place.
function depth(nat) {
  const l = (nat ? natSquad(S.p.nat) : squadOf(S.club)).filter(p => !out4(p.k)), f = nat ? '4-3-3' : S.mgr.f || formOf(S.club), sl = mySlots(f), xi = lineup(l, f, 0, nat ? '' : S.club), riv = sl.map(i => xi[i]).filter(Boolean).sort((a, b) => a.o - b.o);
  return { f, spots: sl.length, xi, riv: riv[0], pen: fitP(S.p.pos, FORM[f][sl[0]][0]), list: l.filter(p => p.pos === S.p.pos && !(sideOf(p) * sideOf(S.p) < 0) || riv.includes(p)).slice(0, 7) };
}
