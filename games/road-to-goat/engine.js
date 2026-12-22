// Road to GOAT: the simulation. No DOM in here, so it can be run and tested in Node.
// S is the whole save. Everything in it is plain JSON.
let S = null;
const CLUB = {}, NAT = {};
const ATT = ['pac', 'sho', 'pas', 'dri', 'def', 'phy', 'men'];
const ATTN = { pac: 'Pace', sho: 'Shooting', pas: 'Passing', dri: 'Dribbling', def: 'Defending', phy: 'Physical', men: 'Mentality' };
const GKN = { pac: 'Speed', sho: 'Reflexes', pas: 'Kicking', dri: 'Handling', def: 'Positioning', phy: 'Diving', men: 'Mentality' };
const POSN = { ST: 'Striker', W: 'Winger', AM: 'Attacking mid', CM: 'Midfielder', DM: 'Holding mid', FB: 'Full-back', CB: 'Centre-back', GK: 'Goalkeeper' };
const WT = {
  ST: { sho: .38, pac: .15, dri: .17, phy: .12, pas: .08, men: .10 }, W: { pac: .22, dri: .28, sho: .22, pas: .16, phy: .02, men: .10 },
  AM: { pas: .28, dri: .24, sho: .22, pac: .08, men: .18 }, CM: { pas: .32, dri: .18, def: .15, phy: .12, sho: .08, men: .15 },
  DM: { def: .34, pas: .22, phy: .20, men: .16, dri: .08 }, CB: { def: .45, phy: .24, men: .14, pas: .09, pac: .08 },
  FB: { def: .28, pac: .24, pas: .20, phy: .10, dri: .10, men: .08 }, GK: { sho: .30, phy: .22, def: .18, dri: .16, men: .09, pas: .05 }
};
const ARCH = {
  ST: { Poacher: { sho: 6, men: 3, pas: -5 }, 'Target man': { phy: 8, sho: 1, pac: -6 }, 'Complete forward': {} },
  W: { Speedster: { pac: 8, pas: -4, sho: -2 }, 'Inside forward': { sho: 6, pas: -4 }, Trickster: { dri: 7, phy: -6, def: -6 } },
  AM: { Playmaker: { pas: 6, sho: -4 }, 'Shadow striker': { sho: 6, pas: -4 }, Dribbler: { dri: 6, phy: -4 } },
  CM: { 'Box-to-box': { phy: 5, sho: 3, pas: -4 }, Metronome: { pas: 6, pac: -5 }, 'Ball carrier': { dri: 6, def: -4 } },
  DM: { Destroyer: { def: 5, phy: 4, pas: -6 }, 'Deep playmaker': { pas: 7, def: -4 }, Anchor: { men: 6, pac: -4 } },
  FB: { 'Wing-back': { pac: 5, pas: 4, def: -6 }, Defender: { def: 6, dri: -6 }, Inverted: { pas: 6, pac: -5 } },
  CB: { Stopper: { phy: 6, pas: -6 }, 'Ball-playing': { pas: 9, phy: -3 }, 'Fast cover': { pac: 9, phy: -3 } },
  GK: { 'Shot-stopper': { sho: 5, pas: -7 }, 'Sweeper-keeper': { pac: 9, pas: 7, phy: -4 }, Commander: { dri: 5, men: 5, pac: -5 } }
};
const YEAR0 = 2026;

(function build() {
  const add = (str, lg, fc) => str.trim().split(';').forEach(l => { const a = l.trim().split('|'); if (a[0]) CLUB[a[0]] = { n: a[0], r: +a[1], c1: '#' + a[2], c2: '#' + a[3], k: a[4], lg, conf: fc }; });
  for (const k in DATA.leagues) add(DATA.leagues[k].t, k, DATA.leagues[k].conf);
  for (const k in DATA.pool) add(DATA.pool[k], k, DATA.leagues[k].conf);
  for (const k in DATA.other) add(DATA.other[k], null, k);
  DATA.nations.replace(/\n/g, '').split(';').forEach(l => { const a = l.split('|'); NAT[a[0]] = { id: a[0], n: a[1], conf: a[2], r: +a[3], f: a[4], nm: a[5] }; });
})();

// ---------- small helpers ----------
function rnd() { if (!S) return Math.random(); let t = S.sd = (S.sd + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const pick = a => a[Math.floor(rnd() * a.length)], ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), chance = p => rnd() < p;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function gauss() { return Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.28318 * rnd()); }
function pois(l) { let k = 0, p = Math.exp(-l), s = p, u = rnd(); while (u > s && k < 14) { k++; p *= l / k; s += p; } return k; }
function wpick(o) { let t = 0; for (const k in o) t += o[k]; let u = rnd() * t; for (const k in o) if ((u -= o[k]) < 0) return k; return Object.keys(o)[0]; }
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; }
const logis = x => 1 / (1 + Math.exp(-x)), logit = p => Math.log(p / (1 - p));
const R = c => S.r[c] ?? CLUB[c]?.r ?? 65, NR = n => S.nr[n];
const need = r => r * .9 + 5;                       // overall you need to start at a club of strength r
const lgOf = c => { for (const k in S.lg) if (S.lg[k].includes(c)) return k; return null; };
const ovr = (p = S.p) => { const w = WT[p.pos]; let s = 0; for (const k in w) s += w[k] * p.a[k]; return Math.round(s); };
const age = () => S.y - S.p.by;
const genName = nm => { const [f, l] = DATA.names[nm]; return pick(f) + ' ' + pick(l.split(/ (?=[A-ZÀ-ŽŁÇŞa-z])/).reduce((o, w) => { if (o.length && /^(van|de|El|Al)$/.test(o[o.length - 1].split(' ').pop())) o[o.length - 1] += ' ' + w; else o.push(w); return o; }, [])); };
for (const k in DATA.names) DATA.names[k][0] = DATA.names[k][0].split(' ');
function value(o, a, pot = o) { let v = Math.exp((o - 60) * .165) * (a <= 20 ? 1.4 : a <= 25 ? 1.25 : a <= 28 ? 1 : a === 29 ? .8 : a === 30 ? .6 : a === 31 ? .45 : a === 32 ? .32 : a === 33 ? .2 : .1); if (a < 24) v *= 1 + clamp(pot - o, 0, 25) * .025; return v > 150 ? 150 + (v - 150) * .3 : v; }
const myValue = () => value(ovr(), age(), S.p.pot);
function wage(o, lg) { return 1.5 * Math.exp((o - 55) * .142) * (DATA.leagues[lg]?.m || .5); }
const money = v => { const s = v < 0 ? '-' : ''; v = Math.abs(v); return s + '€' + (v >= 1e9 ? (v / 1e9).toFixed(2) + 'bn' : v >= 1e6 ? (v / 1e6).toFixed(v < 1e7 ? 1 : 0) + 'm' : v >= 1e3 ? Math.round(v / 1e3) + 'k' : Math.round(v)); };
const compact = v => v >= 1e9 ? (v / 1e9).toFixed(1) + 'B' : v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(v < 1e4 ? 1 : 0) + 'K' : '' + Math.round(v);
const slast = n => n.split(' ').slice(1).join(' ') || n;

// ---------- calendar: one season is a list of slots ----------
const SLOTS = (function () {
  const br = [3, 8, 13, 32], E = { 4: 0, 6: 1, 9: 2, 11: 3, 15: 4, 17: 5, 23: 6, 24: 7, 27: 8, 28: 9, 30: 10, 31: 11, 34: 12, 35: 13, 37: 14, 38: 15 }, C = { 12: 0, 20: 1, 26: 2, 33: 3, 40: 4 }, X = [1, 5, 7, 14, 18, 19, 22, 29], o = [];
  let n = 0;
  for (let w = 0; w < 42; w++) {
    if (br.includes(w)) o.push({ t: 'I', w, d: 6, r: 0 }, { t: 'I', w, d: 10, r: 1 }); else o.push({ t: 'L', w, d: 0, r: n++ });
    if (w === 2) o.push({ t: 'WC', w, d: 2 }); if (w === 20) o.push({ t: 'WO', w, d: 1 }); if (w === 24) o.push({ t: 'WC', w, d: 1 });
    if (w === 10) o.push({ t: 'GALA', w, d: 2 });
    if (w in E) o.push({ t: 'E', w, d: 4, r: E[w] }); if (w in C) o.push({ t: 'C', w, d: 4, r: C[w] }); if (X.includes(w)) o.push({ t: 'X', w, d: 4, r: 38 + X.indexOf(w) });
  }
  o.push({ t: 'E', w: 42, d: 0, r: 16 }, { t: 'END', w: 42, d: 2 });
  for (let r = 0; r < 8; r++) o.push({ t: 'T', w: 43, d: 2 + r * 4, r });
  o.push({ t: 'ROLL', w: 48, d: 0 });
  return o;
})();
function slotDate(i = S.s, y = S.y) { const d = new Date(Date.UTC(y, 7, 15)); d.setUTCDate(d.getUTCDate() + (6 - d.getUTCDay() + 7) % 7 + SLOTS[i].w * 7 + SLOTS[i].d); return d; }
const fmtDate = d => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const windowOpen = () => { const w = SLOTS[S.s].w; return w <= 2 && !S.wc || (w >= 20 && w <= 24 && S.wo); };
const rounds = lg => { const n = S.lg[lg].length; return n >= 30 ? n - 1 : 2 * (n - 1); };
function roundAt(lg, sl) { const RR = rounds(lg); if (sl.t === 'X') return RR > 38 && sl.r < RR ? sl.r : -1; const m = Math.min(RR, 38), a = Math.floor(sl.r * m / 38), b = Math.floor((sl.r + 1) * m / 38); return b > a ? a : -1; }
function pairs(order, r) { const n = order.length, rr = r % (n - 1), a = [order[0]], o = []; for (let i = 0; i < n - 1; i++) a.push(order[1 + (i + rr) % (n - 1)]); for (let i = 0; i < n / 2; i++) { let h = a[i], w = a[n - 1 - i]; if ((i === 0 ? rr : i) % 2) [h, w] = [w, h]; if (r >= n - 1) [h, w] = [w, h]; o.push([h, w]); } return o; }

// ---------- scorelines ----------
function lam(rh, ra, neu) { const d = (rh - ra + (neu ? 0 : 2.4)) * .046; return [clamp(1.36 * Math.exp(d), .15, 5), clamp(1.36 * Math.exp(-d), .15, 5)]; }
function sim(rh, ra, neu) { const l = lam(rh, ra, neu); return [pois(l[0]), pois(l[1])]; }
function koWin(rh, ra, g) { if (g[0] !== g[1]) return g[0] > g[1] ? 0 : 1; const l = lam(rh, ra, 1), e = [pois(l[0] / 3), pois(l[1] / 3)]; g[0] += e[0]; g[1] += e[1]; if (e[0] !== e[1]) return e[0] > e[1] ? 0 : 1; g[2] = chance(.5 + (rh - ra) * .004) ? 0 : 1; return g[2]; }
const blank = ids => Object.fromEntries(ids.map(i => [i, [0, 0, 0, 0, 0, 0, 0]]));
function addRes(tb, h, a, g) { const H = tb[h], A = tb[a]; H[0]++; A[0]++; H[4] += g[0]; H[5] += g[1]; A[4] += g[1]; A[5] += g[0]; if (g[0] > g[1]) { H[1]++; A[3]++; H[6] += 3; } else if (g[0] < g[1]) { A[1]++; H[3]++; A[6] += 3; } else { H[2]++; A[2]++; H[6]++; A[6]++; } }
const rank = tb => Object.keys(tb).sort((x, y) => { const a = tb[x], b = tb[y]; return b[6] - a[6] || (b[4] - b[5]) - (a[4] - a[5]) || b[4] - a[4] || (x < y ? -1 : 1); });

// ---------- new career ----------
function newGame(o) {
  S = { v: 1, sd: (Date.now() ^ Math.random() * 1e9) | 0 }; if (o.seed) S.sd = o.seed;
  const T = { prodigy: [68, 95, 97], prospect: [62, 91, 95], underdog: [55, 87, 93], star: [82, 95, 98] }[o.talent || 'prospect'];
  const a = {}, w = WT[o.pos], tgt = T[0], arch = ARCH[o.pos][o.arch] || {};
  ATT.forEach(k => { a[k] = tgt + (w[k] >= .15 ? 3 : w[k] ? 0 : -16) + (arch[k] || 0) + ri(-2, 2); });
  const p = { n: o.name, nat: o.nat, by: YEAR0 - (o.age || 18), pos: o.pos, arch: o.arch, foot: o.foot || 'Right', h: o.h || 180, num: o.num || 10, look: o.look || {}, a, pot: ri(T[1], T[2]), home: o.home || '', inj: 0, sus: 0, fit: 100 };
  Object.assign(S, { p, mode: o.mode || 'earn', love: o.love || '', y: YEAR0, s: 0, club: o.club, wc: 0, wo: 0 });
  const d = tgt - ovr(p); ATT.forEach(k => a[k] = clamp(a[k] + d, 20, 99));
  S.r = {}; for (const c in CLUB) S.r[c] = CLUB[c].r;
  S.nr = {}; for (const n in NAT) S.nr[n] = NAT[n].r;
  S.lg = {}; for (const k in DATA.leagues) S.lg[k] = DATA.leagues[k].t.trim().split(';').map(l => l.trim().split('|')[0]);
  S.pool = {}; for (const k in DATA.pool) S.pool[k] = DATA.pool[k].split(';').map(l => l.split('|')[0]);
  S.st = DATA.stars.split(';').map(l => { const a = l.split('|'); return { n: a[0], nat: a[1], by: +a[2], pos: a[3], o: +a[4], p: +a[5], c: a[6] }; });
  S.fame = { prodigy: 30, prospect: 15, underdog: 5, star: 62 }[o.talent || 'prospect']; S.aura = { prodigy: 40, prospect: 30, underdog: 20, star: 60 }[o.talent || 'prospect'];
  S.rel = { mgr: 50, team: 50, fans: 45 }; S.mor = 70; S.form = [6.8]; S.cash = { prodigy: 6e4, prospect: 2e4, underdog: 4e3, star: 2e6 }[o.talent || 'prospect'];
  S.fol = { prodigy: 4e5, prospect: 4e4, underdog: 3e3, star: 9e6 }[o.talent || 'prospect'];
  S.train = 'all'; S.inten = 1; S.own = {}; S.tot = { ap: 0, g: 0, a: 0, cs: 0, xg: 0, mom: 0, yc: 0, rc: 0, nap: 0, ng: 0, na: 0, hat: 0 }; S.car = []; S.tro = []; S.aw = []; S.hist = []; S.rec = {}; S.off = []; S.q = []; S.natp = 0;
  S.mgr = mkMgr(o.club); S.age0 = o.age || 18;
  S.gala = { y: YEAR0, real: 1, l: DATA.gala26.map((n, i) => ({ n, c: S.st.find(x => x.n === n)?.c, sc: 100 - i * 6 })) };
  S.con = mkContract(o.club, 3, need(R(o.club)) + 3 < ovr() ? 'Star' : need(R(o.club)) - 3 < ovr() ? 'Starter' : 'Prospect');
  S.last = { tab: Object.fromEntries(Object.keys(S.lg).map(k => [k, S.lg[k].slice()])), cup: {}, win: { CL: 'Paris Saint-Germain' } }; S.q26 = {};
  startSeason(DATA.eu26);
  return S;
}
function mkMgr(c) { const real = S.y === YEAR0 && DATA.coaches[c]; const l = lgOf(c); return { n: real || genName(DATA.lgNames[l] || 'en'), real: !!real, st: pick(['Possession', 'High press', 'Counter-attack', 'Direct', 'Low block']) }; }
function mkContract(c, yrs, role, w) { return { w: Math.round((w || wage(ovr(), lgOf(c))) * 10) / 10, to: S.y + yrs, role, gb: 0, cl: 0 }; }
const zst = () => ({ ap: 0, st: 0, min: 0, g: 0, a: 0, xg: 0, xa: 0, sh: 0, sot: 0, kp: 0, dr: 0, tk: 0, sv: 0, cs: 0, yc: 0, rc: 0, rs: 0, mom: 0, ti: 0 });

function startSeason(eu) {
  S.s = 0; S.wc = 0; S.wo = 0; S.ord = {}; S.tb = {}; S.cup = {}; S.eu = {}; S.res = {}; S.tr = null; S.nat26 = 0; S.lost = [];
  for (const k in S.lg) { S.ord[k] = shuffle(S.lg[k]); S.tb[k] = blank(S.lg[k]); }
  for (const k in S.lg) if (k !== 'CHA') { let t = S.lg[k].slice(); if (k === 'ENG') t = t.concat(shuffle(S.lg.CHA)); else t = t.concat(S.pool[k] || [], []); while (t.length < 32) t.push('#' + t.length); let l = t.slice(0, 32); if (lgOf(S.club) === (k === 'ENG' ? 'CHA' : k) && !l.includes(S.club)) l[31] = S.club; S.cup[k] = { al: shuffle(l), rd: 0 }; }
  for (const k in DATA.conts) { const q = eu?.[k] ? eu[k].split(';') : qualify(k); S.eu[k] = { t: shuffle(q), tb: blank(q), al: null, seeds: null, l1: null, win: null, rd: 0 }; }
  S.ss = { L: zst(), C: zst(), E: zst(), I: zst() }; S.sm = [];
  S.st.forEach(x => { x.g = x.a = x.ap = 0; x.av = .62 + rnd() * .38; x.hot = .8 + rnd() * .45; });
  S.gen = {}; for (const k in S.lg) if (DATA.leagues[k].q >= .85 || k === lgOf(S.club)) S.gen[k] = S.lg[k].filter(c => !S.st.some(x => x.c === c && 'ST W'.includes(x.pos))).map(c => ({ n: genName(DATA.lgNames[k]), c, g: 0, a: 0, h: .6 + rnd() * .8 }));
}
function qualify(k) {
  const C = DATA.conts[k], got = new Set(), taken = k === 'EL' ? new Set(S.q26.CL) : new Set();
  const add = c => { if (c && !c.startsWith('#') && !taken.has(c) && got.size < C.size) got.add(c); };
  const L = S.last;
  if (k === 'CL') { add(L.win.CL); add(L.win.EL); }
  if (L.win[k]) add(L.win[k]);
  for (const l in DATA.leagues) { const D = DATA.leagues[l]; if (D.conf !== C.conf || !D.cl) continue; if (k === 'EL') { add(L.cup[l]); L.tab[l].slice(D.cl, D.el).forEach(add); } else L.tab[l].slice(0, D.cl).forEach(add); }
  const oth = Object.keys(CLUB).filter(c => !CLUB[c].lg && CLUB[c].conf === C.conf && !taken.has(c)).map(c => [c, R(c) + gauss() * 3]).sort((a, b) => b[1] - a[1]);
  for (const [c] of oth) add(c);
  if (got.size < C.size) for (const l in S.lg) if (DATA.leagues[l].conf === C.conf) S.lg[l].forEach(add);
  (S.q26 = S.q26 || {})[k] = [...got]; return [...got];
}

// ---------- your next fixture in a slot ----------
const euComp = c => { for (const k in S.eu) if (S.eu[k].t.includes(c)) return k; return null; };
const KO = { 8: 'Play-off, first leg', 9: 'Play-off, second leg', 10: 'Round of 16, first leg', 11: 'Round of 16, second leg', 12: 'Quarter-final, first leg', 13: 'Quarter-final, second leg', 14: 'Semi-final, first leg', 15: 'Semi-final, second leg', 16: 'Final' };
const CUPR = ['Round of 32', 'Round of 16', 'Quarter-final', 'Semi-final', 'Final'];
function myFixture(sl = SLOTS[S.s]) {
  const c = S.club, lg = lgOf(c);
  if (sl.t === 'L' || sl.t === 'X') { if (!lg) return null; const r = roundAt(lg, sl); if (r < 0) return null; const p = pairs(S.ord[lg], r).find(x => x.includes(c)); return { comp: 'L', name: DATA.leagues[lg].n, rd: 'Matchday ' + (r + 1), h: p[0], a: p[1] }; }
  if (sl.t === 'C') { const k = lg === 'CHA' ? 'ENG' : lg, C = S.cup[k]; if (!C || !C.al.includes(c)) return null; const i = C.al.indexOf(c), j = i ^ 1; return { comp: 'C', key: k, name: DATA.leagues[k].cup, rd: CUPR[sl.r], h: C.al[i & ~1], a: C.al[i | 1], ko: 1, neu: sl.r >= 4, fin: sl.r === 4 }; }
  if (sl.t === 'E') {
    const k = euComp(c); if (!k) return null; const E = S.eu[k], nm = DATA.conts[k].n;
    if (sl.r < 8) { const p = pairs(E.t, sl.r).find(x => x.includes(c)); return { comp: 'E', key: k, name: nm, rd: 'League phase, match ' + (sl.r + 1), h: p[0], a: p[1] }; }
    if (!E.al || (sl.r < 10 && DATA.conts[k].size < 36)) return null; const t = E.al.find(x => x.includes(c)); if (!t) return null;
    if (sl.r === 16) return { comp: 'E', key: k, name: nm, rd: 'Final', h: t[0], a: t[1], ko: 1, neu: 1, fin: 1 };
    const leg2 = sl.r % 2; return leg2 ? { comp: 'E', key: k, name: nm, rd: KO[sl.r], h: t[0], a: t[1], ko: 1, l1: [E.l1[E.al.indexOf(t)][1], E.l1[E.al.indexOf(t)][0]] } : { comp: 'E', key: k, name: nm, rd: KO[sl.r], h: t[1], a: t[0] };
  }
  if (sl.t === 'I') { if (!calledUp(sl)) return null; const n = S.p.nat, o = S.iopp?.[sl.w + '-' + sl.r] || natOpp(sl); return { comp: 'I', name: sl.w < 30 ? 'International' : 'Qualifier', rd: sl.r ? 'Second match' : 'First match', h: sl.r ? o : n, a: sl.r ? n : o, nat: 1 }; }
  if (sl.t === 'T') return tourFixture(sl);
  return null;
}
function calledUp(sl) { S.cu = S.cu || {}; const k = S.y + '-' + sl.w; if (!(k in S.cu)) { S.cu = {}; const gap = ovr() - (NR(S.p.nat) * .88 + 5); S.cu[k] = S.p.inj <= 1 && gap + (formAvg() - 6.9) * 3 + rnd() * 3 > 0 ? 1 : 0; if (S.cu[k] && !S.tot.nap && !S.first_cu) { S.first_cu = 1; S.q.push({ t: 'callup' }); } } return S.cu[k]; }
function natOpp(sl) { const me = NAT[S.p.nat], k = sl.w + '-' + sl.r; const l = Object.values(NAT).filter(n => n.id !== me.id && n.conf === me.conf && Math.abs(NR(n.id) - NR(me.id)) < 14); const o = (l.length ? pick(l) : pick(Object.values(NAT).filter(n => n.id !== me.id))).id; S.iopp = S.iopp || {}; if (Object.keys(S.iopp).length > 8) S.iopp = {}; S.iopp[k] = o; return o; }
function nextFixtures(n = 5) { const o = []; for (let i = S.s; i < SLOTS.length && o.length < n; i++) { const s = SLOTS[i]; if (s.t === 'L' || s.t === 'X' || (s.t === 'E' && s.r < 8) || i === S.s) { const f = myFixture(s); if (f) o.push({ i, f, d: slotDate(i) }); } } return o; }

// ---------- resolve a slot for the whole world ----------
function starRound(teams, w) {
  const set = new Set(teams);
  S.st.forEach(x => { if (!set.has(x.c) || !chance(x.av)) return; x.ap++; const e = Math.exp((R(x.c) - 82) * .012) * x.hot * w; const k = Math.exp((x.o - 85) * .055) * e; x.g += pois(({ ST: .6, W: .37, AM: .27, CM: .12, DM: .05 }[x.pos] || .05) * k); x.a += pois(({ ST: .15, W: .29, AM: .31, CM: .2, DM: .1 }[x.pos] || .05) * k); });
}
function resolveSlot(g) {   // g = [home, away, penWinner?] for your own match, if you had one
  const sl = SLOTS[S.s], fx = g ? S.fx : null, mine = (h, a) => fx && fx.h === h && fx.a === a;
  if (sl.t === 'L' || sl.t === 'X') for (const k in S.lg) {
    const r = roundAt(k, sl); if (r < 0) continue; const av = S.lg[k].reduce((s, c) => s + R(c), 0) / S.lg[k].length;
    pairs(S.ord[k], r).forEach(([h, a]) => addRes(S.tb[k], h, a, mine(h, a) ? g : sim(R(h), R(a))));
    starRound(S.lg[k], 1); S.gen[k]?.forEach(x => { x.g += pois(.36 * x.h * Math.exp((R(x.c) - av) * .035)); x.a += pois(.16 * x.h); });
  }
  if (sl.t === 'C') for (const k in S.cup) { const C = S.cup[k], w = []; for (let i = 0; i < C.al.length; i += 2) { const [h, a] = [C.al[i], C.al[i + 1]]; let u; if (mine(h, a)) u = g[2] ?? (g[0] > g[1] ? 0 : 1); else u = koWin(h[0] === '#' ? 60 : R(h), a[0] === '#' ? 60 : R(a), sim(h[0] === '#' ? 60 : R(h), a[0] === '#' ? 60 : R(a), sl.r === 4)); w.push(u ? a : h); } C.al = w; C.rd = sl.r + 1; if (w.length === 1) C.win = w[0]; }
  if (sl.t === 'E') for (const k in S.eu) {
    const E = S.eu[k], direct = DATA.conts[k].size < 36;
    if (sl.r < 8) { pairs(E.t, sl.r).forEach(([h, a]) => addRes(E.tb, h, a, mine(h, a) ? g : sim(R(h), R(a)))); starRound(E.t, .9); if (sl.r === 7) { const o = rank(E.tb); E.fin = o; if (direct) { E.seeds = o.slice(0, 8); E.al = null; E.po = o.slice(8, 16); E.al = E.seeds.map((c, i) => [c, E.po[7 - i]]); } else { E.seeds = o.slice(0, 8); E.al = o.slice(8, 16).map((c, i) => [c, o[23 - i]]); } } continue; }
    if (sl.r < 10 && direct) continue;
    if (!E.al) continue;
    starRound(E.al.flat(), .9);
    if (sl.r === 16) { const [h, a] = E.al[0]; const u = mine(h, a) ? g[2] ?? (g[0] > g[1] ? 0 : 1) : koWin(R(h), R(a), sim(R(h), R(a), 1)); E.win = u ? a : h; E.al = [[h, a]]; continue; }
    if (sl.r % 2 === 0) E.l1 = E.al.map(([s, l]) => mine(l, s) ? g.slice(0, 2) : sim(R(l), R(s)));
    else {
      const w = E.al.map(([s, l], i) => { const f = E.l1[i]; let u; if (mine(s, l)) { const t = [g[0] + f[1], g[1] + f[0]]; u = g[2] ?? (t[0] > t[1] ? 0 : 1); } else { const x = sim(R(s), R(l)); u = koWin(R(s), R(l), [x[0] + f[1], x[1] + f[0]]); } return u ? l : s; });
      if (sl.r === 9) E.al = E.seeds.map((c, i) => [c, w[7 - i]]); else { E.al = []; for (let i = 0; i < w.length / 2; i++) E.al.push([w[i], w[w.length - 1 - i]]); } E.l1 = null; E.rd = sl.r;
    }
  }
  if (sl.t === 'T') tourResolve(sl, g, mine);
  if (sl.t === 'WC') { if (sl.w > 10) S.wo = 0; else S.wc = 1; S.off = S.off.filter(o => o.t === 'renew'); }
  if (sl.t === 'WO') { S.wo = 1; genOffers(); }
  S.fx = null; tick(); S.s++;
}

// ---------- summer tournaments ----------
function tourField(k) {
  const by = (c, n) => Object.values(NAT).filter(x => x.conf === c).map(x => [x.id, NR(x.id) + gauss() * 2.2 + (x.id === S.p.nat ? clamp(S.natp, 0, 5) : 0)]).sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]);
  if (k === 'WC') return [...by('UEFA', 16), ...by('CAF', 10), ...by('AFC', 8), ...by('CONCACAF', 6), ...by('CONMEBOL', 7), 'NZL'];
  if (k === 'EURO') return by('UEFA', 24); if (k === 'COPA') return [...by('CONMEBOL', 10), ...by('CONCACAF', 6)]; if (k === 'AFCON') return by('CAF', 24); if (k === 'ASIA') return by('AFC', 24); if (k === 'GOLD') return by('CONCACAF', 16); if (k === 'NL') return by('UEFA', 4);
  const top = (cf, n, w) => { const l = Object.keys(CLUB).filter(c => CLUB[c].conf === cf && (lgOf(c) || !CLUB[c].lg)).sort((a, b) => R(b) - R(a)).slice(0, n); if (w && !l.includes(w)) l[n - 1] = w; return l; };
  return [...top('UEFA', 12, S.last.win.CL), ...top('CONMEBOL', 7, S.last.win.LIB), ...top('CONCACAF', 6, S.last.win.CCC), ...top('AFC', 7, S.last.win.ACL)];
}
function buildTours() {
  const y = S.y + 1, m = y % 4, ks = m === 2 ? ['WC'] : m === 0 ? ['EURO', 'COPA'] : m === 3 ? ['AFCON', 'ASIA', 'GOLD', 'NL'] : ['CWC'];
  S.tr = ks.map(k => { const t = tourField(k), club = k === 'CWC', str = x => club ? R(x) : NR(x), T = { k, y, club, t, al: null, win: null };
    if (k === 'NL') { T.al = [[t[0], t[3]], [t[1], t[2]]]; return T; }
    const n = t.length / 4, pots = [0, 1, 2, 3].map(i => shuffle(t.slice().sort((a, b) => str(b) - str(a)).slice(i * n, i * n + n))); T.g = []; for (let i = 0; i < n; i++) T.g.push(pots.map(p => p[i])); T.tb = blank(t); return T; });
  const me = S.tr.find(T => T.t.includes(T.club ? S.club : S.p.nat));
  S.mytour = null; if (me) { if (me.club) S.mytour = me.k; else { const gap = ovr() - (NR(S.p.nat) * .88 + 4); if (gap + (formAvg() - 6.9) * 3 > 0 && S.p.inj < 3) S.mytour = me.k; else S.q.push({ t: 'snub', k: me.k }); } }
  else if (ks.some(k => DATA.tours[k] && k !== 'CWC')) S.q.push({ t: 'noqual' });
}
const GP = [[0, 3, 1, 2], [3, 1, 2, 0], [0, 1, 2, 3]];
function tourFixture(sl) {
  const T = S.tr?.find(x => x.k === S.mytour); if (!T || T.win) return null; const me = T.club ? S.club : S.p.nat, b = { comp: 'T', key: T.k, name: DATA.tours[T.k].n, nat: !T.club, neu: 1 };
  if (T.g && sl.r < 3) { const g = T.g.find(x => x.includes(me)), q = GP[sl.r]; for (let i = 0; i < 4; i += 2) if (g[q[i]] === me || g[q[i + 1]] === me) return { ...b, rd: 'Group stage, match ' + (sl.r + 1), h: g[q[i]], a: g[q[i + 1]] }; }
  if (sl.r < 3 || !T.al) return null; const t = T.al.find(x => x.includes(me)); if (!t) return null; const n = T.al.length;
  return { ...b, rd: n === 1 ? 'Final' : n === 2 ? 'Semi-final' : n === 4 ? 'Quarter-final' : 'Round of ' + n * 2, h: t[0], a: t[1], ko: 1, fin: n === 1 };
}
function tourResolve(sl, g, mine) {
  (S.tr || []).forEach(T => {
    const st = x => T.club ? R(x) : NR(x);
    if (sl.r < 3) { if (!T.g) return; T.g.forEach(gr => { const q = GP[sl.r]; for (let i = 0; i < 4; i += 2) { const h = gr[q[i]], a = gr[q[i + 1]]; addRes(T.tb, h, a, mine(h, a) ? g : sim(st(h), st(a), 1)); } }); if (sl.r === 2) { const f = [], s = [], t = [], v = x => T.tb[x][6] * 1e4 + (T.tb[x][4] - T.tb[x][5]) * 50 + T.tb[x][4]; T.g.forEach(gr => { const o = gr.slice().sort((x, y) => v(y) - v(x)); f.push(o[0]); s.push(o[1]); t.push(o[2]); }); const tgt = T.t.length === 48 ? 32 : T.t.length === 16 ? 8 : 16; const srt = l => l.sort((x, y) => v(y) - v(x)); const o = [...srt(f), ...srt(s), ...srt(t)].slice(0, tgt); T.al = []; for (let i = 0; i < tgt / 2; i++) T.al.push([o[i], o[tgt - 1 - i]]); } return; }
    if (T.win || !T.al) return;
    const w = T.al.map(([h, a]) => { const u = mine(h, a) ? g[2] ?? (g[0] > g[1] ? 0 : 1) : koWin(st(h), st(a), sim(st(h), st(a), 1)); return u ? a : h; });
    if (w.length === 1) { T.win = w[0]; return; } T.last = T.al; T.al = []; for (let i = 0; i < w.length / 2; i++) T.al.push([w[i], w[w.length - 1 - i]]);
  });
}

// ---------- match moments ----------
// option: [label, kind, attribute, base chance, extra]  kinds: shot pass drib safe tkl int foul save
const MOM = {
  one: { t: ['You time the run and you are through. Only the keeper to beat.', 'The line breaks. One on one.'], xg: .37, o: [['Shoot', 'shot', 'sho'], ['Dribble round the keeper', 'drib', 'dri', .46, 'tap'], ['Square it for the open man', 'pass', 'pas', .74, .6]] },
  cut: { t: ['You cut inside. A yard of space, sixteen metres out.', 'The ball drops to you inside the box.'], xg: .2, o: [['Shoot', 'shot', 'sho'], ['One more touch', 'drib', 'dri', .42, 'one'], ['Slip in the runner', 'pass', 'pas', .5, .36]] },
  head: { t: ['The cross hangs in the air. You attack it.', 'Corner swings in toward your run.'], xg: .14, o: [['Head for goal', 'shot', 'phy'], ['Nod it down for a team-mate', 'pass', 'phy', .55, .26]] },
  edge: { t: ['Second ball falls to you, twenty-five metres out.', 'They back off. You have a sight of goal from range.'], xg: .065, o: [['Hit it', 'shot', 'sho'], ['Drive at them', 'drib', 'dri', .42, 'cut'], ['Thread it through', 'pass', 'pas', .4, .36], ['Keep the ball', 'safe', 'pas', .9]] },
  volley: { t: ['It drops over your shoulder. First time?', 'The clearance loops up and falls perfectly.'], xg: .11, o: [['Volley it', 'shot', 'sho'], ['Bring it down', 'drib', 'dri', .52, 'cut']] },
  tap: { t: ['Loose ball, open goal, bodies flying in.', 'The keeper spills it right at your feet.'], xg: .68, o: [['Finish it', 'shot', 'sho']] },
  pen: { t: ['Penalty. The stadium holds its breath. You have the ball.'], xg: .77, o: [['Take it', 'shot', 'men']] },
  fk: { t: ['Free kick, twenty-two metres, just left of centre. This is yours.'], xg: .085, o: [['Over the wall', 'shot', 'pas'], ['Whip it to the back post', 'pass', 'pas', .5, .2]] },
  thru: { t: ['You turn between the lines. A runner points to where he wants it.', 'Space opens and the back line is flat.'], o: [['Slide the through ball', 'pass', 'pas', .47, .38], ['Clip it over the top', 'pass', 'pas', .37, .46], ['Shoot from range', 'go', 'edge'], ['Play it wide', 'safe', 'pas', .88]] },
  cross: { t: ['You reach the byline with bodies arriving.', 'Overlap. You are in behind the full-back.'], o: [['Whip it across', 'pass', 'pas', .44, .25], ['Cut it back low', 'pass', 'pas', .37, .4], ['Go at goal', 'drib', 'dri', .36, 'cut'], ['Recycle it', 'safe', 'pas', .9]] },
  drib: { t: ['Isolated against the full-back. The crowd gets up.', 'You pick it up at speed with one man in front.'], o: [['Take them on', 'drib', 'dri', .47, 'cut'], ['Nutmeg', 'drib', 'dri', .33, 'one'], ['Burn them for pace', 'drib', 'pac', .45, 'cross'], ['Lay it off', 'safe', 'pas', .92]] },
  switch: { t: ['You have time on the ball and the far side is open.', 'Your team needs someone to set the tempo.'], o: [['Hit the diagonal', 'pass', 'pas', .55, .15], ['Carry it through midfield', 'drib', 'dri', .44, 'edge'], ['Keep it simple', 'safe', 'pas', .93]] },
  hold: { t: ['Long ball up to you, centre-back tight on your back.'], o: [['Hold it and lay off', 'pass', 'phy', .62, .14], ['Spin him', 'drib', 'phy', .36, 'one'], ['Win the foul', 'foul', 'men', .45]] },
  press: { t: ['Their centre-back takes a heavy touch.', 'They try to play out. You smell it.'], o: [['Sprint and press', 'drib', 'pac', .28, 'one'], ['Cut the passing lane', 'int', 'men', .5, .04], ['Hold the shape', 'safe', 'men', .95]] },
  tackle: { t: ['He runs straight at you.', 'Their playmaker turns and drives toward your box.'], o: [['Stand him up', 'tkl', 'def', .62, .17], ['Slide in', 'tkl', 'def', .54, .28, .2], ['Take the tactical foul', 'fouls', 'men', .97, .03]] },
  inter: { t: ['You read the pass before he plays it.', 'A ball into the channel. Step in or drop off?'], o: [['Step in', 'int', 'def', .5, .2], ['Drop and cover', 'int', 'men', .66, .11]] },
  aerial: { t: ['High ball into your box.', 'Their big man is attacking the free kick.'], o: [['Attack the ball', 'int', 'phy', .57, .19], ['Hold position and block him off', 'int', 'def', .6, .15]] },
  block: { t: ['He shapes to shoot from twelve metres.'], o: [['Throw yourself in front', 'int', 'def', .55, .3], ['Stay big, show him wide', 'int', 'men', .52, .22]] },
  track: { t: ['Counter-attack. Sixty metres to run and you are the one who can get there.'], o: [['Sprint back', 'int', 'pac', .54, .25], ['Trust your team-mates', 'safe', 'men', .6]] },
  build: { t: ['They press high. The ball is at your feet.'], o: [['Pass through the press', 'pass', 'pas', .56, .12], ['Carry it out', 'drib', 'dri', .5, 'switch'], ['Clear it', 'safe', 'def', .95]] },
  last: { t: ['You are the last man. He is quick.'], o: [['Go for the ball', 'tkl', 'def', .46, .5, .35], ['Shepherd him wide', 'int', 'pac', .54, .34]] },
  save: { t: ['Shot coming.', 'He pulls the trigger.', 'He gets half a yard and lets fly.'], o: [['Dive', 'save', 'sho']] },
  spen: { t: ['Penalty against you. He places the ball and will not look at you.'], xg: .77, o: [['Dive', 'save', 'men']] },
  sweep: { t: ['Ball over the top. You are out of your box already?'], o: [['Rush out', 'int', 'pac', .6, .45], ['Stay home and set yourself', 'go', 'save']] },
  claim: { t: ['Corner under the bar. Bodies everywhere.'], o: [['Come and claim it', 'int', 'dri', .62, .28], ['Punch', 'int', 'phy', .72, .13], ['Stay on the line', 'int', 'def', .55, .18]] },
  dist: { t: ['You have the ball in your hands and they are all upfield.'], o: [['Throw it early', 'pass', 'pas', .52, .16], ['Go long', 'pass', 'pas', .34, .26], ['Slow it down', 'safe', 'men', .97]] }
};
const MIX = {
  ST: { one: 13, cut: 16, head: 14, edge: 12, volley: 8, tap: 6, drib: 9, thru: 6, press: 6, hold: 8 }, W: { one: 8, cut: 13, edge: 9, drib: 22, cross: 18, thru: 8, press: 6, tap: 3, track: 6 },
  AM: { edge: 14, thru: 24, cut: 12, one: 6, drib: 14, switch: 8, press: 6, volley: 5, tap: 2 }, CM: { thru: 16, switch: 14, edge: 12, inter: 14, tackle: 12, drib: 10, press: 8, cut: 6 },
  DM: { tackle: 22, inter: 22, switch: 16, press: 10, edge: 6, aerial: 8, thru: 8, build: 8 }, FB: { tackle: 18, inter: 12, cross: 22, drib: 12, block: 8, track: 12, switch: 6 },
  CB: { tackle: 18, inter: 18, aerial: 20, block: 16, build: 14, head: 7, last: 9 }, GK: { save: 62, sweep: 10, claim: 14, dist: 12 }
};
const NMOM = { ST: 3.7, W: 4.1, AM: 4.2, CM: 4, DM: 3.8, FB: 4, CB: 3.8, GK: 3.6 };
const formAvg = () => S.form.reduce((a, b) => a + b, 0) / S.form.length;

function squad(fx) {
  const p = S.p; if (p.inj > 0) return { s: 'out', why: 'Injured' }; if (p.sus > 0 && !fx.nat) return { s: 'out', why: 'Suspended' };
  const st = fx.nat ? NR(p.nat) * .88 + 5 : need(R(S.club)), role = fx.nat ? 1 : { Star: 4, Starter: 2.4, Rotation: 0, Prospect: -.8 }[S.con.role] || 0;
  const x = ovr() - st + (fx.nat ? 0 : (S.rel.mgr - 50) / 9) + (formAvg() - 6.8) * 2 + role + (age() < 20 ? 1.2 : 0) - (p.fit < 55 ? 5 : 0) + (S.y === YEAR0 && S.s < 1 ? 1 : 0);
  // A named first-team player almost always makes the bench; it is minutes that have to be earned.
  return { x, p: logis(x / 2.4 + .3), b: fx.nat ? logis((x + 6) / 2.3) : Math.max(.78, logis((x + 6) / 2.3)) };
}
function mkMatch(fx) {
  S.fx = fx; const me = fx.nat ? S.p.nat : S.club, side = fx.h === me ? 0 : 1, q = squad(fx), str = x => x[0] === '#' ? 60 : fx.nat ? NR(x) : R(x);
  let st = q.s || (chance(q.p) ? 'start' : chance(q.b) ? 'bench' : 'out'); const deb = S.tot.ap === 0 && !S.car.length && !fx.nat && !q.s; if (deb && st === 'out') st = 'bench'; if (st === 'out' && !q.why) q.why = 'Not in the squad';
  const M = { fx, side, st, why: q.why, from: 0, to: 90, sc: [0, 0], min: 0, ev: [], log: [], pt: 0, bg: gauss() * .28 + clamp((ovr() - need(str(me))) * .02, -.4, .5), s: zst(), ti: 50, opp: str(side ? fx.h : fx.a), mine: str(me), me, them: side ? fx.h : fx.a, done: 0, eff: 0 };
  if (st === 'bench') { if (deb || chance(.68)) M.from = deb ? ri(52, 62) : ri(54, 80); else { M.from = M.to = 90; } } if (st === 'out') M.from = M.to = 0;
  if (st === 'start' && chance(.3)) M.to = ri(68, 88);
  const on = (M.to - M.from) / 90, l = lam(str(fx.h), str(fx.a), fx.neu), my = l[side], th = l[1 - side], P = S.p.pos;
  const df = 'CB FB DM GK'.includes(P), nm = on > 0 ? clamp(Math.round(NMOM[P] * on * (P === 'GK' ? .55 + th * .38 : .8 + my * .16) + gauss() * .8), on > .2 ? 1 : 0, 8) : 0;
  const att = { ST: .5, W: .42, AM: .42, CM: .27, DM: .16, FB: .2, CB: .08, GK: .02 }[P], dg = { CB: .4, FB: .26, DM: .3, CM: .14, GK: .72 }[P] || .05;
  l[side] = Math.max(my * .3, my - att * nm / 4.2 * clamp(my / 1.6, .5, 1.6)); if (on) l[1 - side] = th * (1 - dg * on) * (1 - clamp((ovr() - need(M.opp)) * .006, -.15, .15) * (df ? 1 : .3));
  [0, 1].forEach(s => { const n = pois(l[s]); for (let i = 0; i < n; i++) M.ev.push({ m: ri(2, 93), t: 'goal', s, w: scorer(s ? fx.a : fx.h, fx.nat) }); });
  const mix = { ...MIX[P] }; for (let i = 0; i < nm; i++) M.ev.push({ m: ri(M.from + 1, Math.max(M.from + 2, M.to - 1)), t: 'mom', k: wpick(mix) });
  if (on && P !== 'GK' && !df && S.con.role !== 'Prospect' && chance(.1 * on)) M.ev.push({ m: ri(M.from + 1, M.to - 1), t: 'mom', k: 'pen' });
  if (on && P !== 'GK' && S.p.a.pas >= 76 && !'CB'.includes(P) && chance(.2 * on)) M.ev.push({ m: ri(M.from + 1, M.to - 1), t: 'mom', k: 'fk' });
  if (on && P === 'GK' && chance(.11 * on)) M.ev.push({ m: ri(M.from + 1, M.to - 1), t: 'mom', k: 'spen' });
  for (let i = 0; i < 5; i++) M.ev.push({ m: ri(3, 92), t: 'txt', s: chance(my / (my + th)) ? side : 1 - side });
  M.ev.push({ m: 45, t: 'ht' }); if (M.from > 0 && on > 0) M.ev.push({ m: M.from, t: 'on' }); if (M.to < 90 && on > 0) M.ev.push({ m: M.to, t: 'off' });
  const pr = { on: 0, goal: 2, txt: 2, mom: 2, ht: 3, off: 4 }; M.ev.sort((a, b) => a.m - b.m || pr[a.t] - pr[b.t]);
  return M;
}
function scorer(c, nat) { const l = S.st.filter(x => nat ? x.nat === c : x.c === c); const g = !nat && Object.values(S.gen).flat().find(x => x.c === c); if (g && chance(.4)) return g.n; if (l.length && chance(.72)) return pick(l.concat(l.filter(x => x.pos === 'ST'))).n; if (nat) return genName(NAT[c].nm); const k = CLUB[c]?.lg; return genName(DATA.lgNames[k] || 'sl'); }
function mate(M) { const l = S.st.filter(x => M.fx.nat ? x.nat === M.me : x.c === M.me); return l.length && chance(.75) ? pick(l).n : scorer(M.me, M.fx.nat); }
// How your attribute compares with an average opponent, on the logit scale.
function edge(M, k) { const A = S.p.a[k]; return clamp((A - need(M.opp)) * .035 + (formAvg() - 6.9) * .12 + (S.mor - 60) * .003 - (S.p.fit < 60 ? (60 - S.p.fit) * .012 : 0) + (S.own.psych ? .05 : 0), -1.6, 1.9); }
function shotP(M, xg, k) { return clamp(logis(logit(xg) + (S.p.a[k] - 76) * .022 - (M.opp - 80) * .012 + (formAvg() - 6.9) * .1 + (S.mor - 60) * .003), .01, .95); }
const optP = (M, mo, o) => o[1] === 'shot' ? shotP(M, mo.xg, o[2]) : o[1] === 'save' ? 1 - clamp(logis(logit(mo.xg) - edge(M, o[2]) * .8), .03, .95) : o[1] === 'go' ? 0 : clamp(logis(logit(o[3]) + edge(M, o[2]) * (o[1] === 'safe' ? .5 : 1)), .04, .97);
function mkMom(k) { const D = MOM[k]; return { k, t: pick(D.t), xg: k === 'save' ? pick([.05, .08, .1, .14, .2, .3, .4]) : D.xg || 0, o: D.o, kx: (rnd() - .5) * .9, tx: (rnd() < .5 ? -1 : 1) * (.25 + rnd() * .68), ty: rnd() * .85 + .08 }; }
const say = (M, t, x = {}) => { const e = { m: M.min, t, ...x }; M.log.push(e); return e; };
function goalFor(M, w, me) { M.sc[M.side]++; say(M, me ? 'GOAL. ' + S.p.n + '!' : 'GOAL for ' + tname(M.me) + '. ' + w + '.', { g: 1, us: 1, me }); }
function goalAg(M, why) { M.sc[1 - M.side]++; say(M, 'Goal for ' + tname(M.them) + '. ' + why, { g: 1 }); }
const tname = x => NAT[x]?.n || (x?.[0] === '#' ? 'a lower-league side' : x);
const sigma = (k, st, pen) => clamp(.36 - (S.p.a[k] - 50) * .0052, .1, .4) * (st === 'power' ? 1.3 : st === 'chip' ? 1.1 : 1) * (pen ? .55 : 1);
// aim: {x:-1..1, y:0..1, st:'placed'|'power'|'chip'}; omit for auto-play.
function play(M, mo, i, aim) {
  const o = mo.o[i], s = M.s, kind = o[1]; let p = optP(M, mo, o), ok = chance(p), t = '', next = null, goal = 0; const T = tname(M.them);
  if (kind === 'go') return { t: '', next: mkMom(o[2]) };
  if (kind === 'shot') {
    s.sh++; s.xg += mo.xg; let land = null;
    if (aim) { const sg = sigma(o[2], aim.st, mo.k === 'pen'); land = { x: aim.x + gauss() * sg, y: Math.max(0, aim.y + gauss() * sg * .8) }; const on = Math.abs(land.x) < 1 && land.y < 1; const far = clamp(Math.hypot(land.x - mo.kx, (land.y - .35) * .8), 0, 1.25); const q = clamp(p * (.41 + .62 * far) * (aim.st === 'power' ? 1.22 : aim.st === 'chip' ? (mo.k === 'one' ? 1.4 : .7) : 1), .01, .97); ok = on && chance(q); land.on = on; }
    const on = land ? land.on : ok || chance(.4); if (on) s.sot++;
    if (ok) { goal = 1; s.g++; M.pt += .84; M.lastGoal = { k: mo.k, st: aim?.st, m: M.min }; goalFor(M, '', 1); t = pick(mo.k === 'edge' ? ['From distance! That is a screamer.', 'Top corner from way out. Unreal.'] : mo.k === 'pen' ? ['Sent the keeper the wrong way. Ice cold.'] : mo.k === 'fk' ? ['Up, over, in. The wall never moved.'] : mo.k === 'head' ? ['Bullet header. Net bulging.'] : ['Buried it.', 'Clinical. The keeper had no chance.', 'Off the post and in. You will take it.']); }
    else { M.pt += on ? .1 : -.1; if (mo.k === 'pen') { M.pt -= .7; t = on ? 'Saved! He guessed right.' : 'You have put it wide. Hands on heads.'; } else t = on ? pick(['Big save.', 'Straight at the keeper.', 'He gets fingertips to it.']) : pick(['Just wide.', 'Over the bar.', 'Dragged past the post.']); say(M, t); }
    return { ok, t, goal, land, p };
  }
  if (kind === 'pass') {
    if (ok) { s.kp++; s.xa += o[4]; M.pt += .16; M.ti += 7; if (chance(o[4])) { const w = mate(M); s.a++; M.pt += .6; goalFor(M, w + ', set up by ' + S.p.n); t = 'What a ball. ' + slast(w) + ' finishes it.'; return { ok, t, goal: 2, p, w }; } t = pick(['Perfect ball, but the finish is wasted.', 'You carve them open. The keeper saves it.', 'Great vision. The shot is blocked.']); }
    else { M.pt -= .09; M.ti -= 3; t = pick(['Cut out.', 'Overhit. Goal kick.', 'The defender reads it.']); if (mo.k === 'build' && chance(.2)) { goalAg(M, 'Your pass out was picked off.'); M.pt -= .6; t = 'Picked off, and they punish it.'; } }
  } else if (kind === 'drib') {
    if (ok) { s.dr++; M.pt += .17; M.ti += 4; t = pick(['Gone past him.', 'He is on the floor.', 'You ghost through.']); next = mkMom(o[4]); } else { M.pt -= .08; M.ti -= 3; t = pick(['Good tackle on you.', 'You run into traffic.', 'Lost it.']); }
  } else if (kind === 'safe') { if (ok) { M.pt += .05; M.ti += 2; t = pick(['Simple, sensible, keeps it moving.', 'Ball kept. The coach nods.']); } else { M.pt -= .12; t = 'Sloppy. Ball gone.'; } }
  else if (kind === 'foul') { if (ok) { M.pt += .12; t = 'You draw the foul. Free kick in a good spot.'; if (S.p.a.pas >= 72 && chance(.5)) next = mkMom('fk'); } else { M.pt -= .06; t = 'The referee waves play on.'; } }
  else if (kind === 'fouls') { M.pt += .02; M.ti += 3; t = 'You stop the attack at a cost.'; if (chance(.65)) { card(M); t += ' Yellow card.'; } }
  else if (kind === 'tkl' || kind === 'int') {
    if (ok) { s.tk++; M.pt += .24; M.ti += 7; t = pick(kind === 'tkl' ? ['Clean as a whistle.', 'Ball won. The crowd roars.'] : ['Read it perfectly.', 'Cleared. Danger over.']); }
    else { M.pt -= .17; M.ti -= 4; t = pick(['He gets away from you.', 'Half a second late.']); if (o[5] && chance(o[5])) { if (mo.k === 'last' && chance(.6)) { s.rc = 1; M.pt -= 1.4; M.to = M.min; t = 'Last man. Red card.'; say(M, 'Red card for ' + S.p.n + '.'); return { ok, t, p, red: 1 }; } card(M); t += ' Yellow card.'; } else if (chance(o[4])) { goalAg(M, 'They get in behind.'); M.pt -= .35; t += ' And they score.'; } }
  } else if (kind === 'save') {
    let q = p; if (aim) { const d = Math.hypot(aim.x - mo.tx, (aim.y - mo.ty) * .7); q = clamp(p * (1.42 - 1.05 * d), .02, .98); } ok = chance(q); s.sv += ok ? 1 : 0;
    if (ok) { M.pt += mo.k === 'spen' ? 1.3 : .2 + mo.xg * 1.1; t = pick(mo.xg > .25 ? ['What a save!', 'Strong hand. Unbelievable stop.'] : ['Held.', 'Comfortable in the end.', 'Tipped round the post.']); } else { goalAg(M, 'It beats you.'); M.pt -= mo.k === 'spen' ? .1 : clamp(.62 - mo.xg, .12, .6); t = 'It is in. Nothing you could do?'; } say(M, t); return { ok, t, p: q, land: { x: mo.tx, y: mo.ty, on: true } };
  }
  say(M, t); return { ok, t, next, p };
}
function card(M) { M.s.yc++; if (M.s.yc === 2) { M.s.rc = 1; M.to = M.min; M.pt -= 1.2; say(M, 'Second yellow. ' + S.p.n + ' is off.'); } }
const TXT = ['{t} pin them back.', '{t} hit the side netting.', 'Long spell of possession for {t}.', '{t} win a corner.', '{t} head one wide.', '{t} go close from distance.', 'Scrappy spell. {t} trying to slow it down.', 'The crowd wants more from {t}.'];
// Advance to the next event. Returns {type, mo?} or null when 90 minutes are done.
function step(M) {
  const e = M.ev.shift(); if (!e) return null; M.min = e.m;
  if (e.t === 'goal') { if (e.s === M.side) goalFor(M, e.w); else goalAg(M, e.w + '.'); return { type: 'goal', us: e.s === M.side }; }
  if (e.t === 'txt') { say(M, pick(TXT).replace('{t}', tname(e.s === M.side ? M.me : M.them))); return { type: 'txt', us: e.s === M.side }; }
  if (e.t === 'ht') { say(M, 'Half-time.'); return { type: 'ht' }; }
  if (e.t === 'on') { say(M, S.p.n + ' comes on.'); return { type: 'on' }; } if (e.t === 'off') { if (M.s.rc || M.min >= 90) return { type: 'txt' }; say(M, S.p.n + ' comes off.'); return { type: 'off' }; }
  if (M.s.rc || e.m > M.to) return { type: 'txt' }; return { type: 'mom', mo: mkMom(e.k) };
}
function autoMom(M, mo) { let n = 0; while (mo && n++ < 4) { let b = 0, bv = -9; mo.o.forEach((o, i) => { const p = optP(M, mo, o), v = o[1] === 'shot' ? p * 1.05 : o[1] === 'pass' ? p * (o[4] * .75 + .15) : o[1] === 'drib' ? p * .3 : o[1] === 'safe' ? .06 : o[1] === 'go' ? .03 : p * .24 - (1 - p) * (o[4] || 0) + .1; if (v + rnd() * .08 > bv) { bv = v; b = i; } }); mo = play(M, mo, b).next; } }
function autoPlay(M) { let e; while (e = step(M)) if (e.type === 'mom') autoMom(M, e.mo); }
// Extra time and penalties. Returns null if not needed.
function needsET(M) { const f = M.fx; if (!f.ko) return false; const t = agg(M); return t[0] === t[1]; }
const agg = M => { const l = M.fx.l1 || [0, 0]; return [M.sc[0] + l[0], M.sc[1] + l[1]]; };
function extra(M) { M.et = 1; const s = x => M.fx.nat ? NR(x) : x[0] === '#' ? 60 : R(x), l = lam(s(M.fx.h), s(M.fx.a), 1);[0, 1].forEach(i => { for (let n = pois(l[i] / 3); n > 0; n--) { M.min = ri(92, 119); if (i === M.side) goalFor(M, scorer(M.me, M.fx.nat)); else goalAg(M, scorer(M.them, M.fx.nat) + '.'); } }); M.min = 120; }
// Shootout: `mine` is the outcome of your own kick (true/false) or undefined if you are not taking one.
function shootout(M, mine) { const h = [[], []], k = () => chance(.76); let n = 0; const add = (s, i) => h[s].push(s === M.side && i === 2 && mine !== undefined ? mine : s !== M.side && S.p.pos === 'GK' && M.to >= 90 && M.st !== 'out' ? chance(.7) : k()); for (; n < 5; n++) { add(0, n); add(1, n); } const c = a => a.filter(Boolean).length; while (c(h[0]) === c(h[1])) { h[0].push(k()); h[1].push(k()); } M.pens = h; M.pw = c(h[0]) > c(h[1]) ? 0 : 1; return M.pw === M.side; }

function finish(M) {
  const s = M.s, mi = Math.max(0, M.to - M.from), us = M.sc[M.side], th = M.sc[1 - M.side], f = M.fx; let win = us > th ? 1 : us < th ? -1 : 0; if (f.fin || (f.ko && M.pw !== undefined)) win = M.pw !== undefined ? (M.pw === M.side ? 1 : -1) : win;
  M.done = 1; M.win = win; const D = 'CB FB DM GK'.includes(S.p.pos), P = S.p.pos; M.r = 0;
  if (mi > 0) {
    let r = 6.45 + M.bg + M.pt * (mi < 30 ? .8 : 1) + win * .28 + (D ? (th === 0 && mi > 60 ? (P === 'GK' || P === 'CB' ? .65 : .4) : -.14 * Math.max(0, th - 1)) : 0) - s.yc * .12;
    r = clamp(Math.round(r * 10) / 10, 3, 10); M.r = r; s.ap = 1; s.st = M.st === 'start' ? 1 : 0; s.min = mi; s.rs = r; s.cs = th === 0 && mi > 60 ? 1 : 0; s.mom = r >= 8.2 && win >= 0 && chance((r - 7.4) / 2) ? 1 : 0; s.ti = clamp(Math.round(M.ti + (win * 6)), 5, 99);
    const B = S.ss[f.comp === 'T' ? (f.nat ? 'I' : 'E') : f.comp]; for (const k in s) B[k] += s[k];
    const T = S.tot; if (f.nat) { T.nap++; T.ng += s.g; T.na += s.a; } T.ap++; T.g += s.g; T.a += s.a; T.cs += s.cs; T.xg += s.xg; T.mom += s.mom; T.yc += s.yc; T.rc += s.rc; if (s.g >= 3) T.hat++;
    S.form.push(r); if (S.form.length > 6) S.form.shift();
    const d = r - 6.75; if (!f.nat) { bump('mgr', clamp(d * 1.9, -4, 4)); bump('fans', clamp(d * 1.6 + s.g * .7, -4, 5)); } bump('team', clamp(d * .9 + s.a * .8, -2, 3)); bump('mor', clamp(d * 3 + win * 1.5, -7, 7));
    const big = f.fin ? 2.5 : f.comp === 'E' || f.comp === 'T' ? 1.5 : 1; bump('fame', (s.g * .55 + s.a * .3 + Math.max(0, d) * .35) * big * (S.fame > 85 ? .4 : S.fame > 65 ? .65 : 1)); bump('aura', clamp((d * .8 + s.g * .5 - s.rc * 4) * big, -4, 5) * (S.aura > 85 ? .4 : 1)); S.fol *= 1 + clamp(.002 + s.g * .007 * big + s.a * .003 + (r > 8 ? .004 : 0), 0, .06);
    S.p.fit = clamp(S.p.fit - mi * .3, 15, 100); M.inj = 0; if (chance((mi / 90) * .014 * (1 + Math.max(0, 78 - S.p.fit) / 18) * (S.own.physio ? .65 : 1) * (age() > 31 ? 1.4 : 1))) { S.p.inj = pick([2, 2, 3, 3, 4, 5, 7, 10, 18, 30]); M.inj = S.p.inj; S.q.push({ t: 'injury', n: S.p.inj }); }
    if (s.rc) S.p.sus = 3; if (f.nat) S.natp += win * .5 + (r > 7.5 ? .3 : 0);
    if (S.con.gb && s.g && !f.nat) S.cash += S.con.gb * 1e3 * s.g;
  } else { if (!f.nat && M.st === 'out' && !S.p.inj && !S.p.sus) { bump('mor', -1.5); } else if (M.st === 'bench') bump('mor', -.8); }
  if (S.p.sus > 0 && M.st === 'out' && !f.nat) S.p.sus--;
  S.sm.unshift({ d: S.s, c: f.comp, n: f.name, rd: f.rd, h: f.h, a: f.a, sc: M.sc.slice(), r: M.r, g: s.g, as: s.a, w: win, p: M.pw !== undefined ? 1 : 0, mi, st: M.st }); if (S.sm.length > 70) S.sm.pop();
  if (S.bet) settle(M); marks(M);
  const wasFin = f.fin, key = f.comp, k = f.key; const g = M.sc.slice(); if (M.pw !== undefined) g[2] = M.pw;
  resolveSlot(g);
  if (wasFin) { if (win > 0) trophy(key === 'C' ? DATA.leagues[k].cup : key === 'E' ? DATA.conts[k].n : DATA.tours[k].n, key === 'C' ? 'cup' : k); else S.lost.push(f.name); }
  return M;
}
function bump(k, v) { if (k in S.rel) S.rel[k] = clamp(S.rel[k] + v, 0, 100); else if (k === 'fit') S.p.fit = clamp(S.p.fit + v, 10, 100); else if (k === 'cash') S.cash += v; else if (k in S) S[k] = clamp(S[k] + v, 0, 100); }
function settle(M) { const b = S.bet; if (!M.s.min) return; b.done = M.s.g >= (b.g || 0) && M.s.a >= (b.a || 0) && (!b.w || M.win > 0); S.q.push({ t: 'bet', b }); if (b.done) { bump('aura', 5); bump('team', 3); } else { bump('aura', -3); bump('team', 1); if (b.cost) S.cash -= Math.min(S.cash * .1, b.cost); } S.bet = null; }
function marks(M) { const T = S.tot, s = M.s, r = S.rec; if (!s.min) return; const q = (k, t) => { if (!r[k]) { r[k] = 1; S.q.push({ t: 'mile', k, x: t }); } };
  if (T.ap === 1) q('debut', 'Professional debut'); if (T.g >= 1) q('g1', 'First senior goal'); if (s.g >= 3) q('hat', 'First hat-trick'); if (T.nap === 1) q('cap', 'First cap for ' + NAT[S.p.nat].n); [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000].forEach(n => { if (T.g >= n) q('g' + n, n + ' career goals'); }); r.best = Math.max(r.best || 0, M.r); r.mostg = Math.max(r.mostg || 0, s.g); }
function trophy(n, k) { S.tro.push({ y: S.y + 1, n, k, c: NAT_K(k) ? S.p.nat : S.club }); bump('fame', 6); bump('aura', 6); bump('fans', 8); bump('mor', 15); S.fol *= 1.12; S.q.push({ t: 'trophy', n, k }); }
const NAT_K = k => DATA.tours[k] && k !== 'CWC';

// ---------- life between matches ----------
function growth(a, o, pot) { const g = Math.max(0, pot - o); return a <= 20 ? Math.min(g * .3, 7) : a <= 23 ? Math.min(g * .27, 4) : a <= 26 ? Math.min(g * .2, 2.4) : a <= 29 ? Math.min(g * .15, 1.2) : a === 30 ? -.2 : a === 31 ? -.7 : a === 32 ? -1.3 : a === 33 ? -1.9 : a === 34 ? -2.6 : a === 35 ? -3.2 : -4; }
function tick() {
  const p = S.p, sl = SLOTS[S.s]; if (sl.t === 'WO' || sl.t === 'WC' || sl.t === 'GALA') return;
  const N = 62; let g = growth(age(), ovr(), p.pot), mins = ['L', 'C', 'E', 'I'].reduce((s, k) => s + S.ss[k].min, 0) / Math.max(1, (S.s + 1) * 62);
  const lift = 1 + (S.inten - 1) * .16 + (S.own.coach ? .12 : 0) + (S.own.chef ? .05 : 0);
  if (g > 0) g *= clamp(.62 + mins * .5, .6, 1.12) * lift * clamp(1 + (formAvg() - 6.9) * .12, .85, 1.18); else g *= clamp(1.12 - (S.own.physio ? .22 : 0) - (S.own.chef ? .14 : 0) - (S.own.coach ? .1 : 0), .5, 1.2);
  const w = WT[p.pos]; ATT.forEach(k => { const f = S.train === 'all' ? 1 : S.train === k ? 1 + 1.3 * (1 - (w[k] || 0)) : 1 - 1.3 * (w[S.train] || .05); let d = g / N * (g > 0 ? f : k === 'pac' || k === 'phy' ? 1.7 : k === 'men' || k === 'pas' ? .35 : 1); if (g <= 0 && S.train === k) d += .02 * lift; p.a[k] = clamp(p.a[k] + d, 20, 99); });
  p.fit = clamp(p.fit + 15 - S.inten * 1.8 + (S.own.physio ? 2 : 0) - (age() > 32 ? 2 : 0), 10, 100); if (p.inj > 0 && --p.inj === 0) S.q.push({ t: 'back' });
  S.mor += (62 - S.mor) * .03; if (sl.t === 'L') { S.cash += S.con.w * 1e3 * .55 + (S.spon || []).reduce((s, x) => s + x.w, 0) * 1e3; for (const k in S.own) S.cash -= (SHOP[k]?.up || 0); if (S.cash < 0) S.cash = 0; }
  if (S.inten > 1 && chance(.012)) { p.inj = Math.max(p.inj, 2); S.q.push({ t: 'injury', n: 2, tr: 1 }); }
}
const SHOP = {
  coach: { n: 'Personal coach', d: 'Attributes grow about 12% faster', c: 60e3, up: 2500 }, physio: { n: 'Private physio', d: 'Fewer injuries, slower ageing', c: 90e3, up: 3000 }, chef: { n: 'Private chef', d: 'Better growth, better recovery', c: 40e3, up: 1500 }, psych: { n: 'Sports psychologist', d: 'Calmer in big moments', c: 50e3, up: 1500 },
  boots: { n: 'Custom boots', d: 'Aura +4', c: 5e3, aura: 4 }, watch: { n: 'Luxury watch', d: 'Aura +6', c: 45e3, aura: 6 }, car: { n: 'Sports car', d: 'Aura +8, fame +2', c: 220e3, aura: 8, fame: 2 }, mom: { n: 'House for your mom', d: 'Morale +25, aura +10', c: 600e3, aura: 10, mor: 25 }, pent: { n: 'City penthouse', d: 'Aura +8, morale +10', c: 2.4e6, aura: 8, mor: 10 }, found: { n: 'Your own foundation', d: 'Fans +15, aura +12', c: 1.5e6, aura: 12, fans: 15 }, jet: { n: 'Private jet share', d: 'Aura +12, fame +4', c: 9e6, aura: 12, fame: 4 }, club: { n: 'Buy your hometown club', d: 'Aura +20, fans +10', c: 45e6, aura: 20, fans: 10 }
};
function buy(k) { const x = SHOP[k]; if (S.own[k] || S.cash < x.c) return false; S.cash -= x.c; S.own[k] = S.y;['aura', 'fame', 'mor', 'fans'].forEach(f => x[f] && bump(f, x[f])); return true; }

// ---------- transfers ----------
function clubFor(o, lo, hi, not = []) { const l = []; for (const k in S.lg) for (const c of S.lg[k]) { const d = need(R(c)) - o; if (c !== S.club && !not.includes(c) && d >= lo && d <= hi) l.push([c, k, DATA.leagues[k].q * (k === 'KSA' ? (age() > 29 ? 1.6 : .35) : 1) * (1.2 - Math.abs(d) * .06)]); } return l; }
function mkOffer(c, t = 'buy') { const k = lgOf(c), o = ovr(), v = myValue() * 1e6, d = o - need(R(c)); return { id: Math.floor(rnd() * 1e9), c, t, fee: t === 'loan' ? 0 : Math.round(v * (.9 + rnd() * .45) / 1e5) * 1e5, w: Math.round((t === 'loan' ? S.con.w : Math.max(S.con.w * .85, wage(o, k) * (.9 + rnd() * .3))) * 10) / 10, y: t === 'loan' ? 1 : age() > 31 ? ri(1, 2) : ri(3, 5), role: d > 3 ? 'Star' : d > -1.5 ? 'Starter' : d > -5 ? 'Rotation' : 'Prospect', gb: 0, cl: 0, pat: 3, cap: 1.12 + rnd() * .3 + (S.own.agent2 ? .12 : 0) }; }
function genOffers(extra = 0) {
  if (S.loan) return; const o = ovr() + (formAvg() - 6.9) * 2 + (S.fame - 40) * .03, x = ovr() - need(R(S.club)); let n = pois(clamp(.8 + x * .22 + (formAvg() - 6.9) * 1.2 + extra, .3, 4)); const used = S.off.map(z => z.c);
  for (let i = 0; i < n; i++) { const l = clubFor(o, -7, 3, used); if (!l.length) break; const c = wpick(Object.fromEntries(l.map(a => [a[0], a[2]]))); used.push(c); const f = mkOffer(c); if (x < -4 && age() < 23 && chance(.6)) { f.t = 'loan'; f.y = 1; f.fee = 0; } S.off.push(f); }
  if (x < -5 && age() < 23) for (let i = 0; i < 2; i++) { const l = clubFor(ovr(), -4, 1, used); if (l.length) { const c = pick(l)[0]; used.push(c); S.off.push(mkOffer(c, 'loan')); } }
  if (S.off.length) S.q.push({ t: 'offers', n: S.off.length });
}
function pitch0(c) { const d = ovr() + (S.fame - 40) * .04 + (formAvg() - 6.9) * 2 - need(R(c)), p = clamp(logis((d + 1.5) / 1.8), .02, .92); if (S.pitched === S.s + '-' + S.y) return { wait: 1 }; S.pitched = S.s + '-' + S.y; if (chance(p)) { S.off.push(mkOffer(c)); return { ok: 1, p }; } return { ok: 0, p }; }
// ask = {w, role, cl, gb}; the club answers yes, counters, or walks.
function negotiate(o, ask) { const R2 = { Prospect: 0, Rotation: 1, Starter: 2, Star: 3 }; let str = ask.w / o.w - 1 + (R2[ask.role] - R2[o.role]) * .1 + (ask.cl ? .05 : 0) + ask.gb / Math.max(1, o.w) * .22 - (o.gb / Math.max(1, o.w) * .22); if (str <= .001 || str < (o.cap - 1) * rnd()) { Object.assign(o, ask); o.agreed = 1; return 'yes'; } o.pat--; if (str > (o.cap - 1) * 2.4 || o.pat <= 0) { S.off = S.off.filter(x => x !== o); return 'walk'; } o.w = Math.round((o.w + (ask.w - o.w) * .35 * clamp(o.cap - 1, .1, .4) * 3) * 10) / 10; return 'counter'; }
function join(o) {
  const from = S.club; if (o.t === 'loan') { S.loan = { from, con: S.con, y: S.y }; S.con = { ...S.con, role: o.role }; } else { S.con = { w: o.w, to: S.y + o.y, role: o.role, gb: o.gb || 0, cl: o.cl || 0 }; if (o.t === 'buy') S.rec.fee = Math.max(S.rec.fee || 0, o.fee); S.cash += o.w * 1e3 * 6; }
  (S.moves = S.moves || []).push({ y: S.y, from, to: o.c, fee: o.fee, t: o.t }); setClub(o.c); S.off = []; bump('fame', R(o.c) > R(from) ? 5 : 1); S.fol *= 1 + clamp((R(o.c) - 70) * .006, 0, .2); S.q.push({ t: 'signed', c: o.c, from, fee: o.fee, k: o.t });
}
function setClub(c) { S.club = c; S.rel = { mgr: 55, team: 48, fans: 52 }; S.mgr = mkMgr(c); const k = lgOf(c); if (k && !S.gen[k]) S.gen[k] = S.lg[k].map(x => ({ n: genName(DATA.lgNames[k]), c: x, g: 0, a: 0, h: .6 + rnd() * .8 })); }
function renewOffer() { const o = mkOffer(S.club, 'renew'); o.w = Math.round(Math.max(S.con.w * 1.05, wage(ovr(), lgOf(S.club)) * (.95 + rnd() * .2)) * 10) / 10; o.y = age() > 31 ? 1 : ri(2, 4); return o; }
function acceptRenew(o) { S.con = { w: o.w, to: S.y + 1 + o.y, role: o.role, gb: o.gb || 0, cl: o.cl || 0 }; S.off = S.off.filter(x => x !== o); bump('mgr', 5); bump('fans', 6); S.q.push({ t: 'renewed' }); }

// ---------- season end and awards ----------
const sum = k => S.ss.L[k] + S.ss.C[k] + S.ss.E[k] + S.ss.I[k];
function endSeason() {
  const lg = lgOf(S.club), L = { tab: {}, cup: {}, win: {} }; for (const k in S.lg) L.tab[k] = rank(S.tb[k]); for (const k in S.cup) L.cup[k] = S.cup[k].win; for (const k in S.eu) L.win[k] = S.eu[k].win; S.last = L;
  const n0 = S.tro.length; if (lg && L.tab[lg][0] === S.club && S.ss.L.ap >= 5) trophy(DATA.leagues[lg].n, 'lg:' + lg);
  const mine = { n: S.p.n, me: 1, c: S.club, g: S.ss.L.g, a: S.ss.L.a };
  const aw = n => { S.aw.push({ y: S.y + 1, n }); S.q.push({ t: 'award', n }); bump('fame', 4); bump('aura', 4); };
  if (lg && S.ss.L.ap > 10) {
    const all = lgStars(lg), tg = Math.max(...all.map(x => x.g), 0), ta = Math.max(...all.map(x => x.a), 0), nm = DATA.leagues[lg].n, r = S.ss.L.rs / S.ss.L.ap;
    if (mine.g > 0 && mine.g >= tg) aw(nm + ' Golden Boot'); if (mine.a > 0 && mine.a >= ta) aw(nm + ' Playmaker award'); if (S.p.pos === 'GK' && S.ss.L.cs >= 16) aw(nm + ' Golden Glove');
    if (r >= 7.55 && S.ss.L.ap > 22 && chance((r - 7.35) * 2.2)) aw(nm + ' Player of the Season'); if (r >= 7.2 && S.ss.L.ap > 20) aw(nm + ' Team of the Season'); if (age() <= 21 && r >= 7.1 && S.ss.L.ap > 18) aw(nm + ' Young Player of the Season');
    const q = k => { const z = DATA.leagues[k]?.q || .5; return z >= .85 ? 2 : z >= .7 ? 1.5 : 1; }, best = Math.max(...S.st.map(x => x.g * .8 * q(lgOf(x.c)))); if (DATA.leagues[lg].conf === 'UEFA' && mine.g * q(lg) > best && mine.g > 18) aw('European Golden Shoe');
  }
  buildTours();
  S.pre = { L };
}
function lgStars(lg) { return S.st.filter(x => S.lg[lg].includes(x.c)).map(x => ({ n: x.n, c: x.c, g: Math.round(x.g * (euComp(x.c) ? .8 : 1)), a: Math.round(x.a * (euComp(x.c) ? .8 : 1)) })).concat(S.gen[lg] || []); }
function scorers(lg, k = 'g') { const l = lgStars(lg); if (lgOf(S.club) === lg) l.push({ n: S.p.n, me: 1, c: S.club, g: S.ss.L.g, a: S.ss.L.a }); return l.sort((a, b) => b[k] - a[k] || (a.me ? -1 : 1)); }
function ballon() {
  const L = S.last, tour = {}; (S.tr || []).forEach(T => { if (T.win && !T.club) tour[T.win] = T.k === 'WC' ? 26 : T.k === 'EURO' || T.k === 'COPA' ? 15 : T.k === 'NL' ? 5 : 8; });
  const team = (c, nat) => { const k = lgOf(c); return (L.win.CL === c ? 19 : 0) + (L.win.EL === c ? 5 : 0) + (k && L.tab[k][0] === c ? 9 * DATA.leagues[k].q : 0) + (k && L.cup[k === 'CHA' ? 'ENG' : k] === c ? 3 : 0) + (tour[nat] || 0); };
  const W = { ST: [1, .7], W: [1.12, .85], AM: [1.15, .9], CM: [1.3, 1], DM: [1.4, 1.1], FB: [1.6, 1.3], CB: [2, 1.4], GK: [3, 2] };
  const l = S.st.map(x => { const q = DATA.leagues[lgOf(x.c)]?.q || .5, w = W[x.pos] || [1, 1], base = 'CM DM CB GK FB'.includes(x.pos) ? 13 : 5; return { n: x.n, c: x.c, g: x.g, a: x.a, u: S.y - x.by <= 21, sc: (x.g * w[0] + x.a * w[1] * .8 + base) * (.35 + .65 * q) + (x.o - 80) * 1.1 + team(x.c, x.nat) }; });
  const ap = sum('ap'), r = ap ? sum('rs') / ap : 0, q = DATA.leagues[lgOf(S.club)]?.q || .5, w = W[S.p.pos], me = { n: S.p.n, me: 1, c: S.club, g: sum('g'), a: sum('a'), u: age() <= 21, sc: ap < 18 ? 0 : (sum('g') * w[0] + sum('a') * w[1] * .8 + ('CM DM CB GK FB'.includes(S.p.pos) ? 12 : 0) + sum('cs') * (S.p.pos === 'GK' || S.p.pos === 'CB' ? .8 : .1) + (r - 6.9) * 9) * (.35 + .65 * q) + (ovr() - 80) * 1.1 + team(S.club, S.p.nat) + (S.fame - 60) * .05 };
  l.push(me); l.sort((a, b) => b.sc - a.sc); const kopa = l.find(x => x.u); return { y: S.y + 1, l: l.slice(0, 30), kopa: kopa && { n: kopa.n, me: kopa.me, c: kopa.c }, mr: me.sc ? l.indexOf(me) + 1 : 0 };
}
function gala() { const G = S.gala; S.gala.done = 1; if (!G.real) { if (G.l[0].me) { S.aw.push({ y: G.y, n: "Ballon d'Or", k: 'BO' }); bump('fame', 12); bump('aura', 15); S.fol *= 1.25; S.p.pot = Math.min(99, S.p.pot + .5); } if (G.kopa?.me) { S.aw.push({ y: G.y, n: 'Kopa Trophy' }); bump('fame', 5); bump('aura', 5); } } return G; }

function rollover() {
  const L = S.last, lg = lgOf(S.club), pos = lg ? L.tab[lg].indexOf(S.club) + 1 : 0, y1 = S.y + 1;
  const T = S.tr?.find(x => x.k === S.mytour);
  S.gala = ballon(); const ap = sum('ap');
  S.car.push({ y: S.y, c: S.club, lg, pos, ap, g: sum('g'), a: sum('a'), cs: sum('cs'), xg: +sum('xg').toFixed(1), r: ap ? +(sum('rs') / ap).toFixed(2) : 0, o: ovr(), v: Math.round(myValue()), nap: S.ss.I.ap, ng: S.ss.I.g, bo: S.gala.mr, tr: S.tro.filter(t => t.y === y1).map(t => t.n), aw: S.aw.filter(t => t.y === y1).map(t => t.n), ln: S.loan ? 1 : 0 });
  S.hist.push({ y: S.y, L: Object.fromEntries(['ENG', 'ESP', 'ITA', 'GER', 'FRA', lg].filter(Boolean).map(k => [k, L.tab[k][0]])), CL: L.win.CL, T: (S.tr || []).filter(x => x.win).map(x => [x.k, x.win]) });
  // promotion and relegation
  const mv = (k, d) => { const out = L.tab[k].slice(-d), P = S.pool[k]; const up = P.map(c => [c, R(c) + gauss() * 3]).sort((a, b) => b[1] - a[1]).slice(0, d).map(x => x[0]); S.lg[k] = S.lg[k].filter(c => !out.includes(c)).concat(up); S.pool[k] = P.filter(c => !up.includes(c)).concat(out); return out; };
  const e3 = L.tab.ENG.slice(-3), ct = L.tab.CHA, po = pick([2, 2, 2, 3, 3, 4, 5, 6, 7]), up = [ct[0], ct[1], ct[po]]; S.lg.ENG = S.lg.ENG.filter(c => !e3.includes(c)).concat(up); S.lg.CHA = S.lg.CHA.filter(c => !up.includes(c)).concat(e3); L.tab.CHA = L.tab.CHA.filter(c => !up.includes(c));
  up.forEach(c => S.r[c] = Math.max(S.r[c], 74.5)); mv('CHA', 3); let down = e3.includes(S.club) ? 1 : up.includes(S.club) ? 2 : 0;
  for (const k in S.lg) { const d = DATA.leagues[k].down; if (k === 'ENG' || k === 'CHA' || !d) continue; if (mv(k, d).includes(S.club)) down = 1; }
  // clubs and nations drift
  for (const c in S.r) { const k = lgOf(c), i = k && L.tab[k] ? L.tab[k].indexOf(c) : -1, ex = k ? S.lg[k].slice().sort((a, b) => S.r[b] - S.r[a]).indexOf(c) : 0; S.r[c] = clamp(S.r[c] + (CLUB[c].r - S.r[c]) * .22 + gauss() * 1.1 + (i >= 0 ? clamp((ex - i) * .07, -.6, .6) : 0), 55, 95); }
  for (const n in S.nr) S.nr[n] = clamp(S.nr[n] + (NAT[n].r - S.nr[n]) * .2 + gauss() * .7, 55, 94);
  S.y++; S.natp *= .5;
  // rivals age, move, retire; new talents arrive
  S.st = S.st.filter(x => !(S.y - x.by >= 36 && chance(.45)) && !(S.y - x.by >= 41) && x.o >= 76 || (S.y - x.by < 23));
  S.st.forEach(x => { const a = S.y - x.by; x.o = Math.round(clamp(x.o + growth(a, x.o, x.p) * (.7 + rnd() * .6) * (a > 30 && x.o > 88 ? .75 : 1), 60, 97)); if (!lgOf(x.c) || chance(.09)) { const l = []; for (const k in S.lg) for (const c of S.lg[k]) { const d = R(c) - x.o; if (Math.abs(d + 1) < (a > 32 ? 12 : 4)) l.push([c, k === 'KSA' || k === 'MLS' ? (a > 31 ? 3 : .1) : DATA.leagues[k].q]); } if (l.length) { const o = x.c; x.c = wpick(Object.fromEntries(l)); if (o !== x.c && x.o > 84) (S.wire = S.wire || []).push([x.n, o, x.c]); } } });
  while (S.st.length < 78) { const n = pick(Object.values(NAT).filter(z => z.r > 76)), po = pick(['ST', 'ST', 'W', 'W', 'AM', 'CM', 'DM']), o = ri(74, 81), l = []; for (const k in S.lg) if (DATA.leagues[k].q > .7) l.push(...S.lg[k].filter(c => R(c) > 77)); S.st.push({ n: genName(n.nm), nat: n.id, by: S.y - ri(17, 20), pos: po, o, p: ri(86, 97), c: pick(l), new: 1 }); }
  if (S.wire) S.wire = S.wire.slice(-6);
  if (S.loan) { const l = S.loan; S.loan = null; S.con = l.con; setClub(l.from); S.q.push({ t: 'loanback', c: l.from }); }
  startSeason();
  if (S.mgr.real && chance(.3) || !S.mgr.real && chance(.25)) { S.mgr = mkMgr(S.club); S.mgr.real = false; if (DATA.coaches[S.club]) S.mgr.n = genName(DATA.lgNames[lgOf(S.club)] || 'en'); S.rel.mgr = 50; S.q.push({ t: 'newmgr' }); }
  S.rel.mgr += (52 - S.rel.mgr) * .3; S.off = []; S.p.fit = 100; if (S.p.inj) S.p.inj = Math.max(0, S.p.inj - 8); S.p.sus = 0;
  const homeless = !lgOf(S.club); if (down) S.q.push({ t: down === 1 ? 'down' : 'up' });
  if (S.con.to <= S.y || homeless) { const o = ovr(); let t = 0; S.free = 1; while (S.off.length < 4 && t++ < 40) { const l = clubFor(o, -9 - t * .3, 2 + t * .2, S.off.map(z => z.c)); if (l.length) { const f = mkOffer(wpick(Object.fromEntries(l.map(a => [a[0], a[2]])))); f.t = homeless && S.con.to > S.y ? 'buy' : 'free'; if (f.t === 'free') f.fee = 0; S.off.push(f); } } S.must = 1; if (!homeless) { const r = renewOffer(); r.stay = 1; S.off.unshift(r); } S.q.push({ t: 'must' }); }
  else { genOffers(age() < 23 ? .3 : 0); if (S.con.to - S.y === 1 && S.rel.mgr > 35) { S.off.push(renewOffer()); S.q.push({ t: 'renew' }); } else if (ovr() - need(R(S.club)) > 3 && wage(ovr(), lgOf(S.club)) > S.con.w * 1.5) { S.off.push(renewOffer()); S.q.push({ t: 'renew' }); } }
  S.q.push({ t: 'season' });
  if (age() >= 41) S.forced = 1;
}
function takeOffer(o) { if (o.t === 'renew') { if (o.stay) { S.must = 0; S.free = 0; S.off = []; } acceptRenew(o); } else { join(o); } S.must = 0; S.free = 0; }

function goat() { let p = 0; const c = {}; const add = (k, v) => { p += v; c[k] = (c[k] || 0) + v; }; S.aw.forEach(a => add('awards', a.k === 'BO' ? 120 : /Golden Shoe/.test(a.n) ? 35 : /Golden Boot|Player of the Season$/.test(a.n) && !/Young/.test(a.n) ? 14 : /Kopa/.test(a.n) ? 18 : 4)); S.tro.forEach(t => add('trophies', t.k === 'cup' ? 8 : t.k.startsWith('lg:') ? Math.round(22 * DATA.leagues[t.k.slice(3)].q) : DATA.conts[t.k]?.w || DATA.tours[t.k]?.w || 8)); add('numbers', S.tot.g * .35 + S.tot.a * .2 + S.tot.nap * .15 + (/CB|GK|DM|FB/.test(S.p.pos) ? S.tot.cs * .5 : 0)); add('aura', S.aura * .3 + S.fame * .3); return { p: Math.round(p), c }; }

// One press of "Continue": runs the world until something needs you.
// Returns {t:'match', fx} | {t:'scene'} | {t:'retire'}.
function advance() {
  for (let i = 0; i < 90; i++) {
    if (S.q.length) return { t: 'scene' }; if (S.must) return { t: 'must' };
    if (S.forced) return { t: 'retire' };
    const sl = SLOTS[S.s];
    if (sl.t === 'GALA') { S.s++; if (!S.gala.done) { S.q.push({ t: 'gala' }); return { t: 'scene' }; } continue; }
    if (sl.t === 'END') { endSeason(); S.s++; continue; }
    if (sl.t === 'ROLL') { rollover(); continue; }
    const fx = myFixture(sl); if (S.q.length) return { t: 'scene' }; if (fx) return { t: 'match', fx };
    resolveSlot();
  }
  return { t: 'idle' };
}
if (typeof module !== 'undefined') module.exports = {};
