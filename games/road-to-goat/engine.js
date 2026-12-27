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
// How old you are today. Careers with a birthday count it to the day; older saves count by season.
const age = () => { const b = S.p.bd; if (!b) return S.y - S.p.by; const d = typeof dayNow === 'function' ? dayNow() : slotDate(S.ps ? undefined : Math.min(S.s, SLOTS.length - 1)); return d.getUTCFullYear() - S.p.by - ((d.getUTCMonth() + 1) * 100 + d.getUTCDate() < b[0] * 100 + b[1] ? 1 : 0); };
// One key per day you can live through, preseason days included.
const dkey = () => S.y + '|' + S.s + (S.ps ? 'p' + S.ps.i : '');
const LN = {}, lastNames = l => LN[l] || (LN[l] = l.split(/ (?=[A-ZÀ-ŽŁÇŞa-z])/).reduce((o, w) => { if (o.length && /^(van|de|El|Al)$/.test(o[o.length - 1].split(' ').pop())) o[o.length - 1] += ' ' + w; else o.push(w); return o; }, []));
// Two lists of invented names: the short one that careers begun before names.js keep, and the long one for everybody else.
for (const k in DATA.names) DATA.names[k][0] = DATA.names[k][0].split(' ');
for (const k in DATA.names2) { const z = DATA.names2[k], o = DATA.names[k]; DATA.names2[k] = [[...new Set(o[0].concat(z[0].split(' ')))], [...new Set(lastNames(o[1]).concat(lastNames(z[1])))]]; }
const nmList = (nm, old) => old ? [DATA.names[nm][0], lastNames(DATA.names[nm][1])] : DATA.names2[nm];
const genName = nm => { const [f, l] = nmList(nm); return pick(f) + ' ' + pick(l); };
function value(o, a, pot = o) { let v = Math.exp((o - 60) * .165) * (a <= 20 ? 1.4 : a <= 25 ? 1.25 : a <= 28 ? 1 : a === 29 ? .8 : a === 30 ? .6 : a === 31 ? .45 : a === 32 ? .32 : a === 33 ? .2 : .1); if (a < 24) v *= 1 + clamp(pot - o, 0, 25) * .025; return v > 150 ? 150 + (v - 150) * .3 : v; }
const myValue = () => mvMe();
function wage(o, lg) { return 1.5 * Math.exp((o - 55) * .142) * (DATA.leagues[lg]?.m || .5); }
const money = v => { const s = v < 0 ? '-' : ''; v = Math.abs(v); return s + '€' + (v >= 1e9 ? (v / 1e9).toFixed(2) + 'bn' : v >= 1e6 ? (v / 1e6).toFixed(v < 1e7 ? 1 : 0) + 'm' : v >= 1e3 ? Math.round(v / 1e3) + 'k' : Math.round(v)); };
const compact = v => v >= 1e9 ? (v / 1e9).toFixed(1) + 'B' : v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(v < 1e4 ? 1 : 0) + 'K' : '' + Math.round(v);
const slast = n => n.split(' ').slice(1).join(' ') || n;

// ---------- calendar: one season is a list of slots ----------
const SLOTS = (function () {
  const br = [3, 8, 13, 32], E = { 4: 0, 6: 1, 9: 2, 11: 3, 15: 4, 17: 5, 23: 6, 24: 7, 27: 8, 28: 9, 30: 10, 31: 11, 34: 12, 35: 13, 37: 14, 38: 15 }, C = { 12: 0, 20: 1, 26: 2, 33: 3, 40: 4 }, X = [1, 5, 7, 14, 18, 19, 22, 29], o = [];
  let n = 0;
  for (let w = 0; w < 42; w++) {
    if (br.includes(w)) o.push({ t: 'I', w, d: -1, r: 0 }, { t: 'I', w, d: 3, r: 1 }); else o.push({ t: 'L', w, d: 0, r: n++ });
    if (w === 2) o.push({ t: 'WC', w, d: 2 }); if (w === 20) o.push({ t: 'WO', w, d: 1 }); if (w === 24) o.push({ t: 'WC', w, d: 1 });
    if (w === 10) o.push({ t: 'GALA', w, d: 2 });
    if (w in E) o.push({ t: 'E', w, d: 4, r: E[w] }); if (w in C) o.push({ t: 'C', w, d: 4, r: C[w] }); if (X.includes(w)) o.push({ t: 'X', w, d: 4, r: 38 + X.indexOf(w) });
  }
  o.push({ t: 'E', w: 42, d: 0, r: 16 }, { t: 'END', w: 42, d: 2 });
  for (let r = 0; r < 8; r++) o.push({ t: 'T', w: 43, d: 2 + r * 4, r });
  o.push({ t: 'ROLL', w: 48, d: 0 });
  return o;
})();
function slotDate(i, y = S.y) { if (i === undefined) { if (S.ps) { const d = slotDate(0, y); d.setUTCDate(d.getUTCDate() - S.ps.d); return d; } i = S.s; } const d = new Date(Date.UTC(y, 7, 15)); d.setUTCDate(d.getUTCDate() + (6 - d.getUTCDay() + 7) % 7 + SLOTS[i].w * 7 + SLOTS[i].d); return d; }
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
  const tl = o.talent || 'prospect', yr = o.age || 18, T = [tgtOf(tl, yr), ...potOf(tl, yr)];
  const a = {}, w = WT[o.pos], tgt = T[0], arch = ARCH[o.pos][o.arch] || {};
  ATT.forEach(k => { a[k] = tgt + (w[k] >= .15 ? 3 : w[k] ? 0 : -16) + (arch[k] || 0) + (o.adj?.[k] || 0) + ri(-2, 2); });
  const p = { n: o.name, nat: o.nat, by: o.bd ? byOf(yr, o.bd) : YEAR0 - yr, bd: o.bd, pos: o.pos, arch: o.arch, foot: o.foot || 'Right', h: o.h || 180, num: o.num || 10, look: o.look || {}, face: o.face, tone: o.tone, a, pot: ri(Math.round(T[1]), Math.round(T[2])), home: o.home || '', inj: 0, sus: 0, fit: 100 };
  Object.assign(S, { p, dif: o.dif || 'real', v: 2, nv: 2, rv: RV, cid: o.cid || 0, pc: {}, rt: {}, inj: {}, tm: {}, trn: [], love: o.love || '', y: YEAR0, s: 0, club: o.club, wc: 0, wo: 0 });
  const d = tgt - ovr(p); ATT.forEach(k => a[k] = clamp(a[k] + d, 20, 99));
  S.r = {}; for (const c in CLUB) S.r[c] = CLUB[c].r;
  S.nr = {}; for (const n in NAT) S.nr[n] = NAT[n].r;
  S.lg = {}; for (const k in DATA.leagues) S.lg[k] = DATA.leagues[k].t.trim().split(';').map(l => l.trim().split('|')[0]);
  S.pool = {}; for (const k in DATA.pool) S.pool[k] = DATA.pool[k].split(';').map(l => l.split('|')[0]);
  S.st = DATA.stars.split(';').map(l => { const a = l.split('|'); return { n: a[0], nat: a[1], by: +a[2], pos: a[3], o: +a[4], p: +a[5], c: a[6] }; }); tieStars();
  S.fame = { prodigy: 30, prospect: 15, underdog: 5, gen: 42, star: 62 }[tl]; S.aura = { prodigy: 40, prospect: 30, underdog: 20, gen: 48, star: 60 }[tl];
  S.rel = { mgr: 50, team: 50, fans: 45 }; S.mor = 70; S.form = [6.8]; S.cash = { prodigy: 6e4, prospect: 2e4, underdog: 4e3, gen: 9e4, star: 2e6 }[tl];
  S.fol = { prodigy: 4e5, prospect: 4e4, underdog: 3e3, gen: 1.3e6, star: 9e6 }[tl];
  S.train = 'all'; S.inten = 1; S.own = {}; S.tot = { ap: 0, g: 0, a: 0, cs: 0, xg: 0, mom: 0, yc: 0, rc: 0, nap: 0, ng: 0, na: 0, hat: 0 }; S.car = []; S.tro = []; S.aw = []; S.hist = []; S.rec = {}; S.off = []; S.q = []; S.natp = 0;
  if (typeof outNow === 'function') outNow(); S.mgr = mkMgr(o.club); S.age0 = o.age || 18;
  S.gala = { y: YEAR0, real: 1, l: DATA.gala26.map((n, i) => ({ n, c: S.st.find(x => x.n === n)?.c, sc: 100 - i * 6 })) };
  S.con = mkContract(o.club, 3, need(R(o.club)) + 3 < ovr() ? 'Star' : need(R(o.club)) - 3 < ovr() ? 'Starter' : 'Prospect');
  S.last = { tab: Object.fromEntries(Object.keys(S.lg).map(k => [k, S.lg[k].slice()])), cup: {}, win: { CL: 'Paris Saint-Germain' } }; S.q26 = {};
  startSeason(DATA.eu26);
  return S;
}
function mkMgr(c) { const n = coach0(c); return { n, real: REALC(n), st: styleOf(c), f: formOf(c) }; }
function mkContract(c, yrs, role, w) { return { w: Math.round((w || wage(ovr(), lgOf(c))) * 10) / 10, to: S.y + yrs, role, gb: 0, cl: 0 }; }
const GAW = ['BOOT', 'PLAY', 'GLOVE', 'POTS', 'SHOE'], zst = () => ({ ap: 0, st: 0, min: 0, g: 0, a: 0, xg: 0, xa: 0, sh: 0, sot: 0, kp: 0, dr: 0, tk: 0, sv: 0, cs: 0, yc: 0, rc: 0, rs: 0, mom: 0, ti: 0 });

function startSeason(eu) {
  S.s = 0; S.wc = 0; S.wo = 0; S.ord = {}; S.tb = {}; S.cup = {}; S.eu = {}; S.res = {}; S.tr = null; S.nat26 = 0; S.lost = [];
  for (const k in S.lg) { S.ord[k] = shuffle(S.lg[k]); S.tb[k] = blank(S.lg[k]); }
  for (const k in S.lg) if (k !== 'CHA') { let t = S.lg[k].slice(); if (k === 'ENG') t = t.concat(shuffle(S.lg.CHA)); else t = t.concat(S.pool[k] || [], []); while (t.length < 32) t.push('#' + t.length); let l = t.slice(0, 32); if (lgOf(S.club) === (k === 'ENG' ? 'CHA' : k) && !l.includes(S.club)) l[31] = S.club; S.cup[k] = { al: shuffle(l), rd: 0 }; }
  for (const k in DATA.conts) { const q = eu?.[k] ? eu[k].split(';') : qualify(k); S.eu[k] = { t: shuffle(q), tb: blank(q), al: null, seeds: null, l1: null, win: null, rd: 0 }; }
  S.ss = { L: zst(), C: zst(), E: zst(), I: zst() }; S.sm = [];
  S.st.forEach(x => { x.g = x.a = x.ap = x.lg = x.la = x.eg = 0; x.av = .72 + rnd() * .28; x.hot = .85 + rnd() * .35; }); S.tm = {}; S.pm = null;
  S.gen = {}; for (const k in S.lg) if (DATA.leagues[k].q >= .85 || k === lgOf(S.club)) genFor(k); gSeason();
}
// The best scorers each club has outside the tracked stars, so league charts are full of real names.
function genFor(k) { S.gen[k] = S.lg[k].flatMap(c => squadOf(c).filter(p => !ST[p.k] && 'ST W AM'.includes(p.pos)).sort((a, b) => b.o + SG[b.pos] * 14 - a.o - SG[a.pos] * 14).slice(0, 2).map(p => ({ k: p.k, c, g: 0, a: 0, lg: 0, la: 0, h: +(.8 + rnd() * .45).toFixed(2) }))); }
// Every tracked star sits in a squad slot. Stars at clubs without a real squad list take over a generated slot.
function tieStars() {
  const taken = new Set(); S.st.forEach(x => { if (x.k && base(x.k)) taken.add(x.k); }); ST = {};
  S.st.forEach(x => { if (x.k) return; const nm = nzz(x.n), l = homeKeys(x.c).filter(k => !taken.has(k)), hit = l.find(k => nzz(base(k).n) === nm) || Object.keys(PL).find(k => !taken.has(k) && !PL[k].gen && nzz(PL[k].n) === nm && Math.abs(PL[k].by - x.by) < 2) || l.find(k => k[0] === 'g' && base(k).pos === x.pos) || l.find(k => base(k).pos === x.pos) || l[l.length - 1]; if (!hit) return; x.k = hit; taken.add(hit); if (base(hit).c !== x.c) S.pc[hit] = CI[x.c]; });
  S.st = S.st.filter(x => x.k); MV = null;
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
    const leg2 = sl.r % 2; return leg2 ? { comp: 'E', key: k, name: nm, rd: KO[sl.r], h: t[0], a: t[1], ko: 1, ...(E.l1 ? { l1: [E.l1[E.al.indexOf(t)][1], E.l1[E.al.indexOf(t)][0]] } : {}) } : { comp: 'E', key: k, name: nm, rd: KO[sl.r], h: t[1], a: t[0] };
  }
  if (sl.t === 'I') { if (!calledUp(sl)) return null; const n = S.p.nat, o = ntOpp(n, sl.w, sl.r); return { comp: 'I', name: sl.w < 30 ? 'International' : 'Qualifier', rd: sl.r ? 'Second match' : 'First match', h: sl.r ? o : n, a: sl.r ? n : o, nat: 1 }; }
  if (sl.t === 'T') return tourFixture(sl);
  return null;
}
// You are only on the list if your country asked and you said yes (natl.js asks).
function calledUp(sl) { return S.cu?.[S.y + '-' + sl.w] === 1 && ntS().my && S.p.inj <= 1 ? 1 : 0; }
// What is coming up: every league date, and of the cups only the round whose pairs are known by now.
function nextFixtures(n = 5) {
  const o = S.ps ? psFixtures(n) : []; let c = 0, e = -1; for (let i = S.s; i < SLOTS.length && o.length < n; i++) {
    const s = SLOTS[i]; let ok = /^[LXI]$/.test(s.t) || i === S.s || s.t === 'T' && s.r < 3; if (s.t === 'C' && !c) { c = 1; ok = ok || s.w - SLOTS[Math.min(S.s, SLOTS.length - 1)].w < 5; }
    if (s.t === 'E') { if (s.r < 8) ok = true; else { const k = euComp(S.club); if (e < 0 && !(k && DATA.conts[k].size < 36 && s.r < 10)) e = s.r; ok = ok || s.r === e || e < 16 && s.r === (e | 1); } }
    if (ok) { const f = myFixture(s); if (f) o.push({ i, f, d: slotDate(i) }); }
  } return o;
}

// ---------- resolve a slot for the whole world ----------
const SG = { ST: .33, W: .19, AM: .16, CM: .085, DM: .04, FB: .03, CB: .04, GK: 0 }, SA = { ST: .1, W: .17, AM: .2, CM: .13, DM: .06, FB: .09, CB: .02, GK: 0 };
let TRK = null;      // club -> tracked players, rebuilt for every slot
function trackers() { TRK = {}; S.st.forEach(x => (TRK[x.c] = TRK[x.c] || []).push([x, x.pos, x.o, x.hot, x.av])); for (const k in S.gen) S.gen[k].forEach(x => { if (ST[x.k]) return; const p = person(x.k); (TRK[x.c] = TRK[x.c] || []).push([x, p.pos, p.o, x.h, .85]); }); }
// Shares a club's goals out between its players, so scoring charts add up with the results.
function credit(c, n, cp) {
  const l = TRK[c]; if (!l) return; const nd = need(R(c)), on = l.filter(t => chance(t[4]) && !out4(t[0].k)); on.forEach(t => { if ('ap' in t[0]) t[0].ap++; }); if (!n) return;
  const sh = on.map(t => Math.min(.43, SG[t[1]] * Math.exp((t[2] - nd) * .028 + (t[2] - 82) * .012) * t[3])), as = on.map(t => SA[t[1]] * Math.exp((t[2] - nd) * .035) * t[3]), a0 = sh.reduce((a, b) => a + b, 0), b0 = as.reduce((a, b) => a + b, 0), ka = a0 > .9 ? .9 / a0 : 1, kb = b0 > .68 ? .68 / b0 : 1;
  for (let i = 0; i < n; i++) { let u = rnd(), w = -1; for (let j = 0; j < on.length; j++) if ((u -= sh[j] * ka) < 0) { w = j; add1(on[j][0], 'g', cp); break; } u = rnd(); for (let j = 0; j < on.length; j++) if ((u -= as[j] * kb) < 0) { if (j !== w) add1(on[j][0], 'a', cp); break; } }
}
function add1(x, k, cp) { x[k]++; if (cp === 'L') x['l' + k] = (x['l' + k] || 0) + 1; else if (cp === 'E' && k === 'g') x.eg = (x.eg || 0) + 1; }
// Your own matches are played out in full, so their scorers come from the match itself.
function track(k, g, a, cp) { const l = [ST[k], ...Object.values(S.gen).map(z => z.find(x => x.k === k))].filter(Boolean); const x = l[0]; if (!x) return; if ('ap' in x) x.ap++; for (; g > 0; g--) add1(x, 'g', cp); for (; a > 0; a--) add1(x, 'a', cp); }
// The league is won on the night nobody can catch you any more, not on a date in June.
function titleNight() {
  const lg = lgOf(S.club), tb = lg && S.tb[lg]; if (!tb || S.ttl === S.y || !tb[S.club] || S.ss.L.ap < 5 && !gT('lg')) return; const n = rounds(lg), me = tb[S.club], l = rank(tb); if (l[0] !== S.club || me[0] < n / 2) return;
  const left = n - me[0]; if (l.slice(1).some(c => tb[c][6] + 3 * (n - tb[c][0]) > me[6] || left && tb[c][6] + 3 * (n - tb[c][0]) === me[6])) return; S.ttl = S.y; S.ttr = left; trophy(DATA.leagues[lg].n, 'lg:' + lg);
}
function resolveSlot(g) {   // g = [home, away, penWinner?] for your own match, if you had one
  const sl = SLOTS[S.s], fx = g ? S.fx : null, mine = (h, a) => fx && fx.h === h && fx.a === a; cached(); trackers();
  const pl = (h, a, cp, neu) => { if (mine(h, a)) return g; const q = gScore(h, a, sim(strOf(h), strOf(a), neu), cp); credit(h, q[0], cp); credit(a, q[1], cp); return q; };
  if (sl.t === 'L' || sl.t === 'X') for (const k in S.lg) {
    const r = roundAt(k, sl); if (r < 0) continue;
    pairs(S.ord[k], r).forEach(([h, a]) => addRes(S.tb[k], h, a, pl(h, a, 'L')));
  }
  if (sl.t === 'L' || sl.t === 'X') titleNight();
  if (sl.t === 'C') for (const k in S.cup) { const C = S.cup[k], w = []; for (let i = 0; i < C.al.length; i += 2) { const [h, a] = [C.al[i], C.al[i + 1]]; let u; if (mine(h, a)) u = g[2] ?? (g[0] > g[1] ? 0 : 1); else u = koWin(strOf(h), strOf(a), pl(h, a, 'C', sl.r === 4)); w.push(u ? a : h); } C.al = w; C.rd = sl.r + 1; if (w.length === 1) C.win = w[0]; }
  if (sl.t === 'E') for (const k in S.eu) {
    const E = S.eu[k], direct = DATA.conts[k].size < 36;
    if (sl.r < 8) { pairs(E.t, sl.r).forEach(([h, a]) => addRes(E.tb, h, a, pl(h, a, 'E'))); if (sl.r === 7) { const o = gUp(k, rank(E.tb)); E.fin = o; if (direct) { E.seeds = o.slice(0, 8); E.al = null; E.po = o.slice(8, 16); E.al = E.seeds.map((c, i) => [c, E.po[7 - i]]); } else { E.seeds = o.slice(0, 8); E.al = o.slice(8, 16).map((c, i) => [c, o[23 - i]]); } } continue; }
    if (sl.r < 10 && direct) continue;
    if (!E.al) continue;
    if (sl.r === 16) { const [h, a] = E.al[0]; const u = mine(h, a) ? g[2] ?? (g[0] > g[1] ? 0 : 1) : koWin(R(h), R(a), pl(h, a, 'E', 1)); E.win = u ? a : h; E.al = [[h, a]]; continue; }
    if (sl.r % 2 === 0) E.l1 = E.al.map(([s, l]) => pl(l, s, 'E').slice(0, 2));
    else {
      const w = E.al.map(([s, l], i) => { const f = E.l1[i]; let u; if (mine(s, l)) { const t = [g[0] + f[1], g[1] + f[0]]; u = g[2] ?? (t[0] > t[1] ? 0 : 1); } else { const x = pl(s, l, 'E'); u = koWin(R(s), R(l), [x[0] + f[1], x[1] + f[0]]); } return u ? l : s; });
      if (sl.r === 9) E.al = E.seeds.map((c, i) => [c, w[7 - i]]); else { E.al = []; for (let i = 0; i < w.length / 2; i++) E.al.push([w[i], w[w.length - 1 - i]]); } E.l1 = null; E.rd = sl.r;
    }
  }
  if (sl.t === 'T') tourResolve(sl, g, mine);
  if (sl.t === 'WC') { if (sl.w > 10) S.wo = 0; else S.wc = 1; S.off = S.off.filter(o => o.t === 'renew'); }
  if (sl.t === 'WO') { S.wo = 1; genOffers(); worldWindow(1); S.q.push({ t: 'moves', w: 1 }); }
  S.fx = null; tick(); S.s++; ntStep(); if (typeof wkStep === 'function') wkStep();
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
  S.tr = ks.map(k => { const t = gField(k, tourField(k)), club = k === 'CWC', str = x => club ? R(x) : NR(x), T = { k, y, club, t, al: null, win: null };
    if (k === 'NL') { T.al = [[t[0], t[3]], [t[1], t[2]]]; return T; }
    const n = t.length / 4, pots = [0, 1, 2, 3].map(i => shuffle(t.slice().sort((a, b) => str(b) - str(a)).slice(i * n, i * n + n))); T.g = []; for (let i = 0; i < n; i++) T.g.push(pots.map(p => p[i])); T.tb = blank(t); return T; });
  S.mytour = null; const me = S.tr.find(T => T.club && T.t.includes(S.club)); if (me) S.mytour = me.k; else ntTour();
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
    if (sl.r < 3) { if (!T.g) return; T.g.forEach(gr => { const q = GP[sl.r]; for (let i = 0; i < 4; i += 2) { const h = gr[q[i]], a = gr[q[i + 1]]; addRes(T.tb, h, a, mine(h, a) ? g : gScore(h, a, sim(st(h), st(a), 1), T.k)); } }); if (sl.r === 2) { const f = [], s = [], t = [], v = x => T.tb[x][6] * 1e4 + (T.tb[x][4] - T.tb[x][5]) * 50 + T.tb[x][4]; T.g.forEach(gr => { const o = gr.slice().sort((x, y) => v(y) - v(x)); f.push(o[0]); s.push(o[1]); t.push(o[2]); }); const tgt = T.t.length === 48 ? 32 : T.t.length === 16 ? 8 : 16; const srt = l => l.sort((x, y) => v(y) - v(x)); const o = [...srt(f), ...srt(s), ...srt(t)].slice(0, tgt); T.al = []; for (let i = 0; i < tgt / 2; i++) T.al.push([o[i], o[tgt - 1 - i]]); } return; }
    if (T.win || !T.al) return;
    const w = T.al.map(([h, a]) => { const u = mine(h, a) ? g[2] ?? (g[0] > g[1] ? 0 : 1) : koWin(st(h), st(a), gScore(h, a, sim(st(h), st(a), 1), T.k)); return u ? a : h; });
    if (w.length === 1) { T.win = w[0]; return; } T.last = T.al; T.al = []; for (let i = 0; i < w.length / 2; i++) T.al.push([w[i], w[w.length - 1 - i]]);
  });
}

// ---------- form ----------
const formAvg = () => S.form.reduce((a, b) => a + b, 0) / S.form.length;
function bump(k, v) { if (k in S.rel) S.rel[k] = clamp(S.rel[k] + v, 0, 100); else if (k === 'fit') S.p.fit = clamp(S.p.fit + v, 10, 100); else if (k === 'cash') S.cash += v; else if (k in S) S[k] = clamp(S[k] + v, 0, 100); }
function settle(M) { const b = S.bet; if (!M.s.min) return; b.done = M.s.g >= (b.g || 0) && M.s.a >= (b.a || 0) && (!b.w || M.win > 0); S.q.push({ t: 'bet', b }); if (b.done) { bump('aura', 5); bump('team', 3); } else { bump('aura', -3); bump('team', 1); if (b.cost) S.cash -= Math.min(S.cash * .1, b.cost); } S.bet = null; }
function marks(M) { const T = S.tot, s = M.s, r = S.rec; if (!s.min) return; const q = (k, t) => { if (!r[k]) { r[k] = 1; S.q.push({ t: 'mile', k, x: t }); if (/^g\d{2}/.test(k)) S.recb = S.y * 90 + S.s; } };
  if (T.ap === 1) q('debut', 'Professional debut'); if (T.g >= 1) q('g1', 'First senior goal'); if (s.g >= 3) q('hat', 'First hat-trick'); if (T.nap === 1) q('cap', 'First cap for ' + NAT[S.p.nat].n); [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000].forEach(n => { if (T.g >= n) q('g' + n, n + ' career goals'); }); r.best = Math.max(r.best || 0, M.r); r.mostg = Math.max(r.mostg || 0, s.g); }
function trophy(n, k) { S.tro.push({ y: S.y + 1, n, k, c: NAT_K(k) ? S.p.nat : S.club }); bump('fame', 6); bump('aura', 6); bump('fans', 8); bump('mor', 15); S.fol *= 1.12; S.q.push({ t: 'trophy', n, k }); if (typeof onTrophy === 'function') onTrophy(n, k); }
const NAT_K = k => DATA.tours[k] && k !== 'CWC';

// ---------- life between matches ----------
function growth(a, o, pot) { const g = Math.max(0, pot - o); return a <= 20 ? Math.min(g * .3, 7) : a <= 23 ? Math.min(g * .27, 4) : a <= 26 ? Math.min(g * .2, 2.4) : a <= 29 ? Math.min(g * .15, 1.2) : a === 30 ? -.2 : a === 31 ? -.7 : a === 32 ? -1.3 : a === 33 ? -1.9 : a === 34 ? -2.6 : a === 35 ? -3.2 : -4; }
function tick() {
  const p = S.p, sl = SLOTS[S.s]; if (sl.t === 'L') ntPay1(); if (sl.t === 'WO' || sl.t === 'WC' || sl.t === 'GALA') return;
  const N = 62; let g = growth(age(), ovr(), p.pot), mins = ['L', 'C', 'E', 'I'].reduce((s, k) => s + S.ss[k].min, 0) / Math.max(1, (S.s + 1) * 62);
  const lift = 1 + (S.inten - 1) * .16 + (S.own.coach ? .12 : 0) + (S.own.chef ? .05 : 0);
  if (g < 0 && gA('peak')) g = 0; if (g > 0) g *= clamp(.62 + mins * .5, .6, 1.12) * lift * clamp(1 + (formAvg() - 6.9) * .12, .85, 1.18); else g *= clamp(1.12 - (S.own.physio ? .22 : 0) - (S.own.chef ? .14 : 0) - (S.own.coach ? .1 : 0), .5, 1.2);
  const w = WT[p.pos]; ATT.forEach(k => { const f = S.train === 'all' ? 1 : S.train === k ? 1 + 1.3 * (1 - (w[k] || 0)) : 1 - 1.3 * (w[S.train] || .05); let d = g / N * (g > 0 ? f : k === 'pac' || k === 'phy' ? 1.7 : k === 'men' || k === 'pas' ? .35 : 1); if (g <= 0 && S.train === k) d += .02 * lift; p.a[k] = clamp(p.a[k] + d, 20, 99); });
  p.fit = gA('fresh') ? 100 : clamp(p.fit + 15 - S.inten * 1.8 + (S.own.physio ? 2 : 0) - (age() > 32 ? 2 : 0), 10, 100); if (p.inj > 0 && --p.inj === 0) S.q.push({ t: 'back' });
  S.mor += (62 - S.mor) * .03; if (sl.t === 'L' && typeof payWeek === 'function') payWeek(); else if (sl.t === 'L') { S.cash += S.con.w * 1e3 * .55 + (S.spon || []).reduce((s, x) => s + x.w, 0) * 1e3; for (const k in S.own) S.cash -= (SHOP[k]?.up || 0); if (S.lv) S.cash -= homeCost(); if (S.cash < 0) S.cash = 0; }
  if (S.inten > 1 && !S.noinj && chance(.012)) { p.inj = Math.max(p.inj, 2); S.q.push({ t: 'injury', n: 2, tr: 1 }); }
}
const SHOP = {
  coach: { n: 'Personal coach', d: 'Attributes grow about 12% faster', c: 60e3, up: 2500 }, physio: { n: 'Private physio', d: 'Fewer injuries, slower ageing', c: 90e3, up: 3000 }, chef: { n: 'Private chef', d: 'Better growth, better recovery', c: 40e3, up: 1500 }, psych: { n: 'Sports psychologist', d: 'Calmer in big moments', c: 50e3, up: 1500 },
  boots: { n: 'Custom boots', d: 'Aura +4', c: 5e3, aura: 4 }, watch: { n: 'Luxury watch', d: 'Aura +6', c: 45e3, aura: 6 }, car: { n: 'Sports car', d: 'Aura +8, fame +2', c: 220e3, aura: 8, fame: 2 }, mom: { n: 'House for your mom', d: 'Morale +25, aura +10', c: 600e3, aura: 10, mor: 25 }, pent: { n: 'City penthouse', d: 'Aura +8, morale +10', c: 2.4e6, aura: 8, mor: 10 }, found: { n: 'Your own foundation', d: 'Fans +15, aura +12', c: 1.5e6, aura: 12, fans: 15 }, jet: { n: 'Private jet share', d: 'Aura +12, fame +4', c: 9e6, aura: 12, fame: 4 }, club: { n: 'Buy your hometown club', d: 'Aura +20, fans +10', c: 45e6, aura: 20, fans: 10 }
};
function buy(k) { const x = SHOP[k]; if (S.own[k] || S.cash < x.c) return false; S.cash -= x.c; S.own[k] = S.y;['aura', 'fame', 'mor', 'fans'].forEach(f => x[f] && bump(f, x[f])); if (typeof onBuy === 'function') onBuy(k, x); return true; }

// ---------- transfers ----------
// Clubs look near home first: another continent only rings now and then before thirty.
const REGN = k => k === 'KSA' ? 'KSA' : /MLS|BRA|ARG|MEX/.test(k) ? 'AM' : 'EU', nearK = k => { const m = lgOf(S.club); return !m ? 1 : k === m || /ENG|CHA/.test(k) && /ENG|CHA/.test(m) ? 1.7 : REGN(k) === REGN(m) || age() > 29 ? 1 : .3; };
function clubFor(o, lo, hi, not = []) { const l = []; for (const k in S.lg) for (const c of S.lg[k]) { const d = need(R(c)) - o; if (c !== S.club && !not.includes(c) && d >= lo && d <= hi) l.push([c, k, DATA.leagues[k].q * nearK(k) * (k === 'KSA' ? (age() > 29 ? 1.6 : .35) : 1) * (1.2 - Math.abs(d) * .06)]); } return l; }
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
  const from = S.club; if (o.t === 'loan') { S.loan = { from, con: S.con, y: S.y }; S.con = { ...S.con, role: o.role }; } else { S.con = { w: o.w, to: S.y + o.y, role: o.role, gb: o.gb || 0, cl: o.cl || 0 }; S.mvw = o.t === 'buy' ? `${S.club} to ${o.c}, ${money(o.fee)}` : ''; if (o.t === 'buy') S.rec.fee = Math.max(S.rec.fee || 0, o.fee); S.cash += o.w * 1e3 * 6; }
  (S.moves = S.moves || []).push({ y: S.y, from, to: o.c, fee: o.fee, t: o.t }); setClub(o.c); S.off = []; bump('fame', R(o.c) > R(from) ? 5 : 1); S.fol *= 1 + clamp((R(o.c) - 70) * .006, 0, .2); S.q.push({ t: 'signed', c: o.c, from, fee: o.fee, k: o.t }); if (typeof onMove === 'function') onMove(from, o.c);
}
function setClub(c) { if (S.club && S.club !== c && S.mgr) chSet(S.club, S.mgr.n, S.mgr.f, S.mgr.st); S.club = c; S.rel = { mgr: 55, team: 48, fans: 52 }; S.mgr = mkMgr(c); const k = lgOf(c); S.tm = {}; if (k && !S.gen[k]) genFor(k); }
function renewOffer() { const o = mkOffer(S.club, 'renew'); o.w = Math.round(Math.max(S.con.w * 1.05, wage(ovr(), lgOf(S.club)) * (.95 + rnd() * .2)) * 10) / 10; o.y = age() > 31 ? 1 : ri(2, 4); return o; }
function acceptRenew(o) { S.con = { w: o.w, to: S.y + 1 + o.y, role: o.role, gb: o.gb || 0, cl: o.cl || 0 }; S.off = S.off.filter(x => x !== o); bump('mgr', 5); bump('fans', 6); S.q.push({ t: 'renewed' }); if (typeof onDeal === 'function') onDeal(o); }

// ---------- season end and awards ----------
const sum = k => S.ss.L[k] + S.ss.C[k] + S.ss.E[k] + S.ss.I[k];
function endSeason() {
  const lg = lgOf(S.club); if (lg && gT('lg')) gFirst(lg); for (const k in gOn() && S.god.own || {}) if (k.startsWith('lg:')) gFirst(k.slice(3), S.god.own[k][0]); const L = { tab: {}, cup: {}, win: {} }; for (const k in S.lg) L.tab[k] = rank(S.tb[k]); for (const k in S.cup) L.cup[k] = S.cup[k].win; for (const k in S.eu) L.win[k] = S.eu[k].win; S.last = L;
  const n0 = S.tro.length; if (lg && S.ttl !== S.y && L.tab[lg][0] === S.club && (S.ss.L.ap >= 5 || gT('lg'))) trophy(DATA.leagues[lg].n, 'lg:' + lg);
  const mine = { n: S.p.n, me: 1, c: S.club, g: S.ss.L.g, a: S.ss.L.a };
  const aw = n => { S.aw.push({ y: S.y + 1, n }); S.q.push({ t: 'award', n }); bump('fame', 4); bump('aura', 4); };
  if (lg && (S.ss.L.ap > 10 || GAW.some(gT))) {
    if (gT('BOOT')) { [...S.st, ...(S.gen[lg] || [])].forEach(x => { if (S.lg[lg].includes(x.c) && (x.lg || 0) >= mine.g) x.lg = Math.max(0, mine.g - 1); }); for (const k in S.tm) if (S.tm[k][4] >= mine.g) S.tm[k][4] = Math.max(0, mine.g - 1); } if (gWho('BOOT')) { const k = gWho('BOOT'), l = lgStars(lg), top = Math.max(mine.g, ...l.map(x => x.g)) + 1, z = ST[k] || (S.gen[lg] || []).find(x => x.k === k); if (S.tm[k]) S.tm[k][4] = top; else if (z) z.lg = top; } const all = lgStars(lg), tg = Math.max(...all.map(x => x.g), 0), ta = Math.max(...all.map(x => x.a), 0), nm = DATA.leagues[lg].n, r = S.ss.L.rs / S.ss.L.ap;
    if (mine.g > 0 && mine.g >= tg || gT('BOOT')) aw(nm + ' Golden Boot'); if (mine.a > 0 && mine.a >= ta || gT('PLAY')) aw(nm + ' Playmaker award'); if (S.p.pos === 'GK' && S.ss.L.cs >= 16 || gT('GLOVE')) aw(nm + ' Golden Glove');
    if (r >= 7.55 && S.ss.L.ap > 22 && chance((r - 7.35) * 2.2) || gT('POTS')) aw(nm + ' Player of the Season'); if (r >= 7.2 && S.ss.L.ap > 20) aw(nm + ' Team of the Season'); if (age() <= 21 && r >= 7.1 && S.ss.L.ap > 18) aw(nm + ' Young Player of the Season');
    const q = k => { const z = DATA.leagues[k]?.q || .5; return z >= .85 ? 2 : z >= .7 ? 1.5 : 1; }, best = Math.max(...S.st.map(x => x.g * .8 * q(lgOf(x.c)))); if (DATA.leagues[lg].conf === 'UEFA' && mine.g * q(lg) > best && mine.g > 18 || gT('SHOE')) aw('European Golden Shoe');
  }
  buildTours();
  S.pre = { L };
}
function lgStars(lg) {
  const o = [], seen = new Set(), add = (k, n, c, g, a) => { if (seen.has(k)) return; seen.add(k); o.push({ k, n, c, g: g || 0, a: a || 0 }); };
  S.st.forEach(x => { if (S.lg[lg].includes(x.c)) add(x.k, x.n, x.c, x.lg, x.la); }); (S.gen[lg] || []).forEach(x => add(x.k, person(x.k).n, x.c, x.lg, x.la)); if (lgOf(S.club) === lg) for (const k in S.tm) add(k, person(k).n, S.club, S.tm[k][4], S.tm[k][5]); return o;
}
function scorers(lg, k = 'g') { const l = lgStars(lg); if (lgOf(S.club) === lg) l.push({ n: S.p.n, me: 1, c: S.club, g: S.ss.L.g, a: S.ss.L.a }); return l.sort((a, b) => b[k] - a[k] || (a.me ? -1 : 1)); }
function ballon() {
  const L = S.last, tour = {}; (S.tr || []).forEach(T => { if (T.win && !T.club) tour[T.win] = T.k === 'WC' ? 26 : T.k === 'EURO' || T.k === 'COPA' ? 15 : T.k === 'NL' ? 5 : 8; });
  const team = (c, nat) => { const k = lgOf(c); return (L.win.CL === c ? 19 : 0) + (L.win.EL === c ? 5 : 0) + (k && L.tab[k][0] === c ? 9 * DATA.leagues[k].q : 0) + (k && L.cup[k === 'CHA' ? 'ENG' : k] === c ? 3 : 0) + (tour[nat] || 0); };
  const W = { ST: [1, .7], W: [1.12, .85], AM: [1.15, .9], CM: [1.3, 1], DM: [1.4, 1.1], FB: [1.6, 1.3], CB: [2, 1.4], GK: [3, 2] };
  const l = S.st.map(x => { const q = DATA.leagues[lgOf(x.c)]?.q || .5, w = W[x.pos] || [1, 1], base = 'CM DM CB GK FB'.includes(x.pos) ? 13 : 5; return { n: x.n, k: x.k, c: x.c, g: x.g, a: x.a, u: S.y - x.by <= 21, sc: (x.g * w[0] + x.a * w[1] * .8 + base) * (.35 + .65 * q) + (x.o - 80) * 1.1 + team(x.c, x.nat) }; });
  const ap = sum('ap'), r = ap ? sum('rs') / ap : 0, q = DATA.leagues[lgOf(S.club)]?.q || .5, w = W[S.p.pos], me = { n: S.p.n, me: 1, c: S.club, g: sum('g'), a: sum('a'), u: age() <= 21, sc: ap < 18 ? 0 : (sum('g') * w[0] + sum('a') * w[1] * .8 + ('CM DM CB GK FB'.includes(S.p.pos) ? 12 : 0) + sum('cs') * (S.p.pos === 'GK' || S.p.pos === 'CB' ? .8 : .1) + (r - 6.9) * 9) * (.35 + .65 * q) + (ovr() - 80) * 1.1 + team(S.club, S.p.nat) + (S.fame - 60) * .05 };
  if (gT('BO')) me.sc = Math.max(me.sc, ...l.map(x => x.sc)) + 6; l.push(me); const bk = !gT('BO') && gWho('BO'); if (bk) { let z = l.find(x => x.k === bk); if (!z) { const p = person(bk); l.push(z = { n: p.n, k: bk, c: clubOfP(bk), g: ri(24, 38), a: ri(8, 18), u: p.age <= 21, sc: 0 }); } z.sc = Math.max(...l.map(x => x.sc)) + 6; } l.sort((a, b) => b.sc - a.sc); const kopa = gT('KOPA') ? me : l.find(x => x.u); return { y: S.y + 1, l: l.slice(0, 30), kopa: kopa && { n: kopa.n, me: kopa.me, c: kopa.c }, mr: me.sc ? l.indexOf(me) + 1 : 0 };
}
function gala() { const G = S.gala; S.gala.done = 1; if (!G.real) { if (G.l[0].me) { S.aw.push({ y: G.y, n: "Ballon d'Or", k: 'BO' }); bump('fame', 12); bump('aura', 15); S.fol *= 1.25; S.p.pot = Math.min(99, S.p.pot + .5); } if (G.kopa?.me) { S.aw.push({ y: G.y, n: 'Kopa Trophy' }); bump('fame', 5); bump('aura', 5); } } return G; }

function rollover() {
  const L = S.last, lg = lgOf(S.club), pos = lg ? L.tab[lg].indexOf(S.club) + 1 : 0, y1 = S.y + 1;
  const T = S.tr?.find(x => x.k === S.mytour);
  S.gala = ballon(); goatYear(); gRoll(); const ap = sum('ap'); if (typeof wrapUp === 'function') S.wrap = wrapUp();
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
  S.y++; S.natp *= .5; if (gA('ageless')) S.p.by++;
  // stars age, move and retire; the best young players in the world take their places
  const news = []; S.st = S.st.filter(x => { const a = S.y - x.by, go = a >= 36 && chance(.45) || a >= 41; if (go) { S.rt[x.k] = S.y; news.push({ n: x.n, from: x.c, ret: 1, o: x.o, y: S.y, a, num: base(x.k)?.num || 0 }); } return !go && (x.o >= 76 || a < 23); }); fresh();
  S.st.forEach(x => { const a = S.y - x.by; x.o = Math.round(clamp(x.o + growth(a, x.o, x.p) * (.7 + rnd() * .6) * (a > 30 && x.o > 88 ? .75 : 1), 60, 97)); }); fresh();
  S.st.forEach(x => { const a = S.y - x.by; if (lgOf(x.c)) return; const l = []; for (const k in S.lg) for (const c of S.lg[k]) { const d = R(c) - x.o; if (c !== x.c && Math.abs(d + 1) < (a > 32 ? 12 : 4)) l.push([c, k === 'KSA' || k === 'MLS' ? (a > 31 ? 3 : .1) : DATA.leagues[k].q]); } if (!l.length) return; const o = x.c, c = wpick(Object.fromEntries(l)); if (!swapIn(x.k, c)) move(x.k, c); x.c = c; cached(); news.push({ k: x.k, n: x.n, pos: x.pos, o: x.o, from: o, to: c, fee: a > 32 ? 0 : Math.round(value(x.o, a, x.p) * (.8 + rnd() * .4)), y: S.y, star: 1 }); });
  logMoves(news); cached();
  if (S.st.length < 80) { const l = []; for (const k in S.lg) if (DATA.leagues[k].q > .55) S.lg[k].forEach(c => keysOf(c).forEach(q => { if (ST[q]) return; const p = person(q); if (p.age <= 23 && p.age >= 18) l.push([p.p + (p.o - 75) * .5 + ('ST W AM'.includes(p.pos) ? 1.5 : 0), p, c]); })); l.sort((a, b) => b[0] - a[0]); l.slice(0, 80 - S.st.length).forEach(([, p, c]) => S.st.push({ k: p.k, n: p.n, nat: NAT[p.nat] ? p.nat : S.p.nat === 'ESP' ? 'FRA' : 'ESP', by: p.by, pos: p.pos, o: p.o, p: clamp(p.p + ri(1, 5), 84, 97), c, new: 1 })); fresh(); }
  for (const k in S.inj) if (S.inj[k] < S.y * 100) delete S.inj[k];
  if (S.loan) { const l = S.loan; S.loan = null; S.con = l.con; setClub(l.from); S.q.push({ t: 'loanback', c: l.from }); }
  startSeason(); worldWindow(0); S.q.push({ t: 'moves' });
  S.rel.mgr += (52 - S.rel.mgr) * .3; S.off = []; S.p.fit = 100; if (S.p.inj) S.p.inj = Math.max(0, S.p.inj - 8); S.p.sus = 0;
  const homeless = !lgOf(S.club); if (down) S.q.push({ t: down === 1 ? 'down' : 'up' });
  if (S.con.to <= S.y || homeless) { const o = ovr(); let t = 0; S.free = 1; while (S.off.length < 4 && t++ < 40) { const l = clubFor(o, -9 - t * .3, 2 + t * .2, S.off.map(z => z.c)); if (l.length) { const f = mkOffer(wpick(Object.fromEntries(l.map(a => [a[0], a[2]])))); f.t = homeless && S.con.to > S.y ? 'buy' : 'free'; if (f.t === 'free') f.fee = 0; S.off.push(f); } } S.must = 1; if (!homeless) { const r = renewOffer(); r.stay = 1; S.off.unshift(r); } S.q.push({ t: 'must' }); }
  else { genOffers(age() < 23 ? .3 : 0); if (S.con.to - S.y === 1 && S.rel.mgr > 35) { S.off.push(renewOffer()); S.q.push({ t: 'renew' }); } else if (ovr() - need(R(S.club)) > 3 && wage(ovr(), lgOf(S.club)) > S.con.w * 1.5) { S.off.push(renewOffer()); S.q.push({ t: 'renew' }); } }
  S.q.push({ t: 'season' });
  if (age() >= 41) S.forced = 1; else psStart('next');
}
function takeOffer(o) { if (o.t === 'renew') { if (o.stay) { S.must = 0; S.free = 0; S.off = []; } acceptRenew(o); } else { join(o); } S.must = 0; S.free = 0; }

function goat() { let p = 0; const c = {}; const add = (k, v) => { p += v; c[k] = (c[k] || 0) + v; }; S.aw.forEach(a => add('awards', a.k === 'BO' ? 120 : /Golden Shoe/.test(a.n) ? 35 : /Golden Boot|Player of the Season$/.test(a.n) && !/Young/.test(a.n) ? 14 : /Kopa/.test(a.n) ? 18 : 4)); S.tro.forEach(t => add('trophies', t.k === 'cup' ? 8 : t.k.startsWith('lg:') ? Math.round(22 * DATA.leagues[t.k.slice(3)].q) : DATA.conts[t.k]?.w || DATA.tours[t.k]?.w || 8)); add('numbers', S.tot.g * .35 + S.tot.a * .2 + S.tot.nap * .15 + (/CB|GK|DM|FB/.test(S.p.pos) ? S.tot.cs * .5 : 0)); add('aura', S.aura * .3 + S.fame * .3); return { p: Math.round(p), c }; }

// Your birthday comes round once a year, wherever you are.
function bday() { if (!S.p.bd) return 0; const a = age(); if (S.bdn === undefined) S.bdn = a; if (a <= S.bdn) return 0; S.bdn = a; S.q.push({ t: 'bday', n: a }); return 1; }
// One press of "Continue": runs the world until something needs you.
// Returns {t:'match', fx} | {t:'scene'} | {t:'retire'}.
function advance() {
  mvTick(); for (let i = 0; i < 90; i++) {
    if (S.ps) plTick(); if (S.q.length) return { t: 'scene' }; if (S.must) return { t: 'must' };
    if (S.forced) return { t: 'retire' }; if (bday()) return { t: 'scene' };
    if (S.ps) { const r = psNext(); if (r) return r; continue; }
    const sl = SLOTS[S.s], wt = typeof dayWait === 'function' && dayWait(S.s); if (wt && /^(GALA|END|ROLL)$/.test(sl.t)) return { t: 'idle', day: 1 };
    if (sl.t === 'GALA') { S.s++; if (!S.gala.done) { S.q.push({ t: 'gala' }); return { t: 'scene' }; } continue; }
    if (sl.t === 'END') { endSeason(); S.s++; if (SK.on) return { t: 'end' }; continue; }
    if (sl.t === 'ROLL') { rollover(); continue; }
    if (sl.t === 'I' && !sl.r && ntRound()) return { t: 'scene' }; const fx = myFixture(sl); if (S.q.length) return { t: 'scene' }; if (fx) return { t: 'match', fx }; if (wt) return { t: 'idle', day: 1 };
    resolveSlot();
  }
  return { t: 'idle' };
}
// Saves from the first version have no squads, moves or injuries yet.
function migrate() {
  if (S.v >= 2) return; S.pc = {}; S.rt = {}; S.inj = {}; S.tm = {}; S.trn = []; S.dif = 'real'; S.cid = S.cid || 1; S.st.forEach(x => { x.lg = Math.round((x.g || 0) * .8); x.la = Math.round((x.a || 0) * .8); x.eg = 0; }); tieStars(); if (!S.mgr.f) S.mgr.f = formOf(S.club);
  S.gen = {}; for (const k in S.lg) if (DATA.leagues[k].q >= .85 || k === lgOf(S.club)) genFor(k); S.v = 2; fresh();
}
if (typeof module !== 'undefined') module.exports = {};
