// Road to GOAT: fate. What you have decided about matches, trophies and other clubs, and how the football world bends to it.
// S.god: off. fix {m, t}: the next match. plans [{m, opp, key, fin}]: a match that is still to come. on {win 1|-1, goals, assists, rating, start, cards, fresh, clean}: every match.
// tro {key: 's' this season | 'a' every season}. own {key: [who, 's'|'a']}: a trophy that goes to somebody else. fate {club: 1 wins everything | -1 loses everything}. cu: always called up.
const gOn = () => typeof S !== 'undefined' && !!S?.god && !S.god.off, gA = k => gOn() && S.god.on?.[k] || 0, gT = k => gOn() && S.god.tro?.[k] || 0, gFate = c => gOn() && S.god.fate?.[c] || 0;
const NATK = k => !!DATA.tours[k] && k !== 'CWC';
// The competition a match of this club belongs to, as a key for S.god.own.
const gCk = (c, cp) => { const l = lgOf(c); return cp === 'L' ? 'lg:' + l : cp === 'C' ? 'cup:' + (l === 'CHA' ? 'ENG' : l) : cp === 'E' ? euComp(c) : cp; };
const gOwn = (c, cp) => { const O = gOn() && S.god.own; if (!O) return 0; const x = O[gCk(c, cp)]; return x && x[0] === c ? 1 : 0; }, gWho = k => gOn() && S.god.own?.[k]?.[0] || null;

// ---------- one match ----------
// A trophy you decided on means that no match on the way can be the end of it. 1: you go through. .5: you do not lose. A league is won by winning most of them.
const gMust = fx => { if (fx.comp === 'L' && gT('lg')) return hf(S.cid + '.' + S.y + '.' + S.s, 'lg') < .7 ? 1 : .5; const k = fx.comp === 'C' ? 'cup' : fx.key; return !/[CET]/.test(fx.comp) || !gT(k) ? 0 : fx.comp === 'E' && !fx.ko ? .5 : 1; };
const gFits = (p, fx) => { if (p.left) return true; const me = fx.nat ? S.p.nat : S.club, op = fx.h === me ? fx.a : fx.h; return (!p.opp || p.opp === op) && (!p.key || (p.key === 'cup' ? fx.comp === 'C' : p.key === 'lg' ? fx.comp === 'L' : fx.key === p.key)) && (!p.fin || !!fx.fin); };
const gPl = fx => { const l = S.god.plans || []; return l.find(p => !p.left && gFits(p, fx)) || l.find(p => p.left); }, gFix = fx => S.god.fix || gPl(fx), gUsed = fx => { const G = S.god; if (!G) return; if (G.fix) delete G.fix; else { const p = gPl(fx); if (p?.left > 1) p.left--; else if (p) G.plans = G.plans.filter(x => x !== p); } };
// Goals or assists you want by the end of the season, spread over the league matches that are left.
const gSea = (k, fx) => { const t = S.god.on?.['s' + k], lg = lgOf(S.club), tb = lg && S.tb[lg][S.club]; if (!t || fx.nat || !tb) return 0; const r = Math.max(0, t - sum(k)) / Math.max(1, rounds(lg) - tb[0]); return Math.floor(r) + (hf(S.cid + '.' + S.y + '.' + S.s, 's' + k) < r % 1 ? 1 : 0); };
const gStart = fx => { if (!gOn()) return 0; const F = gFix(fx)?.m, A = S.god.on || {}; if (F?.bench) return -1; return F && (F.goals || F.assists || F.red || F.yellow || F.start) || A.start || A.goals || A.assists || A.sg || A.sa ? 1 : 0; };
// ex: the whole score is known. one: only for this match. Otherwise it is the least that has to happen, and the rest is open.
function gPlan(fx) {
  if (!gOn()) return null; const G = S.god, F = gFix(fx), A = G.on || {}; if (F) return { ...F.m, one: 1, ex: F.m.us !== undefined ? 1 : 0 };
  const me = fx.nat ? S.p.nat : S.club, op = fx.h === me ? fx.a : fx.h, must = gMust(fx), cp = fx.comp === 'T' ? fx.key : fx.comp, up = gFate(op) < 0 || gFate(me) > 0 || gOwn(me, cp), dn = gFate(op) > 0 || gFate(me) < 0 || fx.ko && gOwn(op, cp), res = A.win || (must === 1 || up ? 1 : must || (dn ? -1 : undefined));
  const g = Math.max(A.goals || 0, gSea('g', fx)), a = Math.max(A.assists || 0, gSea('a', fx)); if (A.us !== undefined) return { us: Math.max(A.us, g + a), them: A.them, goals: g || undefined, assists: a, rating: A.rating || 0, ex: 1 };
  return res !== undefined || g || a || A.rating || A.clean ? { res, goals: g, assists: a, rating: A.rating || 0, clean: A.clean } : null;
}
const GSHOT = { one: 5, cut: 7, head: 3, edge: 3, volley: 3, tap: 2, pen: 1.3, fk: 1.2 }, GPASS = { thru: 5, cross: 4, counter: 3, corner: 1.2 };
const gKind = l => { if (S.p.pos === 'GK') return l === GPASS ? 'dist' : pick(['pen', 'head', 'fk']); const mix = MIX[S.p.pos] || {}, w = {}; for (const k in l) w[k] = l[k] * (mix[k] ? 1 + mix[k] / 6 : .4); return wpick(w); };
// Puts the plan into the list of events. Your own goals come as moments you still play yourself.
function gBuild(M) {
  if (S.god?.redt === S.sm.length + 1) { M.ev.push({ m: ri(18, 58), t: 'rc', s: 1 - M.side }); M.ev.sort((a, b) => a.m - b.m); } const P = gPlan(M.fx); if (!P) return M; M.god = P; { const F = gFix(M.fx); if (F?.t) { M.gt = F.t; say(M, toYou(F.t), { you: 1 }); } } if (P.ex && P.goals === undefined && M.st !== 'out') { const w = { ST: .36, W: .28, AM: .24, CM: .12, DM: .06, FB: .06, CB: .05, GK: 0 }[S.p.pos] * (M.st === 'start' ? 1 : .45); let n = 0; for (let i = P.us - (P.scorers?.length || 0) - (P.assists || 0); i > 0; i--) n += chance(w); P.goals = n; } const us = M.side, th = 1 - us, on = M.st !== 'out' && M.to > M.from, used = new Set(), mins = (P.minutes || []).filter(x => x > 0 && x <= 120), late = Math.max(0, ...mins); let E = M.ev;
  const at = (v, lo, hi) => { let m = clamp(Math.round(+v || ri(lo, hi)), lo, hi), n = 0; while (used.has(m) && n++ < 120) m = m >= hi ? lo : m + 1; used.add(m); return m; };
  if (on && (P.goals || P.assists || P.ex)) M.nocard = 1; if (on && (P.goals || P.assists) && M.to < 90) { M.to = 90; E = E.filter(e => e.t !== 'off'); } if (on && late > 94 && M.fx.ko) { M.to = 120; E.push({ m: 90, t: 'et' }); }
  const lo = Math.min(88, M.from + 1), hi = M.to > 90 ? 119 : 90, sc = (P.scorers || []).slice(), g = on ? Math.min(P.goals || 0, P.ex ? P.us : 12) : 0, a = on ? Math.min(P.assists || 0, P.ex ? P.us - g : 12) : 0, open = shuffle(E.filter(e => e.t === 'mom')), cut = new Set(open.slice(clamp(open.length - g - a, P.ex ? 1 : 2, 6)));
  E = E.filter(e => !cut.has(e)); let last = 0; if (P.ex) E.forEach(e => { if (e.t === 'sh') e.no = 1; }); if (P.clean) E.forEach(e => { if (e.t === 'sh' && e.s === th) e.no = 1; });
  for (let i = 0; i < g; i++) { const m = at(mins[i], lo, hi); last = Math.max(last, m); E.push({ m, t: 'mom', k: m > 92 && m < 96 ? 'cut' : gKind(GSHOT), sure: 1 }); }
  for (let i = 0; i < a; i++) { const m = at(mins[g + i], lo, hi); last = Math.max(last, m); E.push({ m, t: 'mom', k: gKind(GPASS), sure: 2, n: sc.shift() }); }
  if (P.ex) { for (let i = g + a; i < P.us; i++) E.push({ m: at(0, 3, 89), t: 'g', s: us, n: sc.shift() }); for (let i = 0; i < P.them; i++) E.push({ m: at(0, 3, 89), t: 'g', s: th, n: P.their_scorers?.[i] }); } else if (P.res !== undefined) [57, 74, 86].forEach(m => E.push({ m, t: 'gk' }));
  if (on && (P.red || P.yellow)) E.push({ m: at(+P.red > 1 ? P.red : 0, Math.min(89, Math.max(lo, last + 1, 25)), 90), t: P.red ? 'mrc' : 'myc' }); M.ev = E; sortEv(M); return M;
}
// How far you are ahead, over both legs.
const lead = M => { const t = agg(M); return t[M.side] - t[1 - M.side]; };
// May this side still score? Nothing breaks what has been decided.
function gHold(M, s) {
  const P = M.god; if (!P) return false; if (P.ex) return true; const d = lead(M), z = M.min > 70; if (s !== M.side) return !!P.clean || (P.res === 1 ? d <= -1 || z && d <= 1 : P.res === .5 ? d <= -1 || z && d <= 0 : P.res === 0 ? d <= -2 || M.min > 80 && d <= 0 : false);
  return P.res === -1 ? d >= 1 || z && d >= -1 : P.res === 0 ? d >= 2 || M.min > 80 && d >= 0 : false;
}
const gStop = M => { const P = M.god; return !!P && (P.one && P.goals !== undefined && M.s.g >= P.goals || gHold(M, M.side)); };
// A moment that is already decided shows only the ways that lead there.
function gSure(mo, e, M) { mo.sure = e.sure; const l = mo.o.filter(o => e.sure === 1 ? /shot|drib|go/.test(o[1]) : o[1] === 'pass'); if (l.length) mo.o = l; mo.who = e.who || e.n && M.T[M.side].on.find(p => p && !p.me && !p.out && nzz(p.n).includes(nzz(e.n))) || undefined; return mo; }
function gStep(M, e) {
  const q = { type: 'txt', quiet: 1 }; if (e.t === 'gk') { const P = M.god, d = lead(M), us = M.side, z = M.min > 70; if (P && !P.ex) { const s = P.res === 1 && d < (z ? 1 : 0) || P.res === .5 && d < 0 && z || P.res === 0 && d < 0 && z ? us : P.res === -1 && d > (z ? -1 : 0) || P.res === 0 && d > 0 && z ? 1 - us : -1; if (s >= 0) { M.ev.push({ m: Math.min(90, M.min + ri(1, 9)), t: 'g', s }); sortEv(M); } } return q; }
  if (e.t === 'et') { M.et = 1; say(M, 'Level after ninety. Extra time.', { c: 'ht' }); return { type: 'txt' }; } const on = !M.s.rc && M.min <= M.to && M.T[M.side].on.some(p => p?.me && !p.out);
  if (e.t === 'mrc') { if (!on) return q; sentOff(M, 'Red card for ' + S.p.n + '.'); return { type: 'card', us: true }; } if (e.t === 'myc') { if (!on) return q; M.nocard = 0; card(M, 1); M.nocard = 1; say(M, `${S.p.n} goes in late and goes into the book.`, { us: 1, c: 'yc', you: 1 }); return { type: 'card', us: true }; }
}
// Time is up and it is not what you decided? Then it happens now. The last word is yours if you are still on the pitch.
function gLate(M) {
  const P = M.god; if (!P || P.ex || P.res === undefined || (M.glt = (M.glt || 0) + 1) > 4) return false; const d = lead(M), us = M.side, base = M.et ? 120 : 90, on = !M.s.rc && M.to >= base && M.T[us].on.some(p => p?.me && !p.out); let n = P.res === 1 ? 1 - d : P.res === .5 ? -d : P.res === 0 ? Math.abs(d) : 1 + d, s = P.res === -1 || P.res === 0 && d > 0 ? 1 - us : us; if (n <= 0) return false;
  for (let i = 0; i < n; i++) { const m = base + 1 + i; if (s === us && i === n - 1 && on && !(P.one && P.goals !== undefined)) { M.ev.push({ m, t: 'mom', k: S.p.pos === 'GK' ? 'head' : 'cut', sure: 1 }); M.to = m; } else M.ev.push({ m, t: 'g', s }); } sortEv(M); return true;
}
// A shootout that is already decided: the winners do not miss, the others do from the third kick on.
function gPk(M, n) { const P = M.god; if (!P) return; const w = P.won_if_level ?? (P.res > 0 ? true : P.res < 0 ? false : undefined); if (w === undefined) return; return (n.s === M.side) === !!w ? true : M.pens[n.s].length >= 2 ? false : undefined; }

// ---------- everybody else ----------
const gForce = (q, w) => { let [x, y] = q; if (w > 0 && x <= y) { if (y > 1) y = ri(0, 1); x = y + (chance(.35) ? 2 : 1); } else if (w < 0 && y <= x) { if (x > 1) x = ri(0, 1); y = x + (chance(.35) ? 2 : 1); } else if (!w && x !== y) x = y = Math.min(x, y); return [x, y]; };
// Clubs that win or lose everything, and rivals who drop points when the league is yours.
function gScore(h, a, q, cp) {
  if (!gOn()) return q; const lh = cp === 'L' && hf(h + S.y + '.' + S.s, 'o') < .3, la = cp === 'L' && hf(a + S.y + '.' + S.s, 'o') < .3, fh = gFate(h) || !lh && gOwn(h, cp), fa = gFate(a) || !la && gOwn(a, cp); if (fh !== fa) return gForce(q, fh > fa ? 1 : -1); const lg = cp === 'L' && gT('lg') && lgOf(S.club), tb = lg && S.tb[lg]; if (!tb?.[h] || !tb[a] || !tb[S.club]) return q;
  const left = rounds(lg) - tb[S.club][0], me = tb[S.club][6], cap = me + (left > 14 ? 5 : left > 6 ? 2 : left > 2 ? 0 : -2), no = c => c !== S.club && tb[c][6] + 3 > cap && tb[c][0] > 2, nh = no(h), na = no(a); if (!nh && !na) return q; if (nh && na) return gForce(q, 0); const draw = c => tb[c][6] + 1 <= cap;
  return nh ? q[0] < q[1] ? q : draw(h) && chance(.5) ? gForce(q, 0) : gForce(q, -1) : q[1] < q[0] ? q : draw(a) && chance(.5) ? gForce(q, 0) : gForce(q, 1);
}
// The last word on a table you decided to win: results are turned until it adds up.
function gFirst(lg, c = S.club) { const tb = S.tb[lg]; if (!tb?.[c]) return; for (let n = 0; n < 120 && rank(tb)[0] !== c; n++) { const m = tb[c], t = tb[rank(tb)[0]]; if (m[3]) { m[3]--; m[1]++; m[6] += 3; m[4] += 2; } else if (m[2]) { m[2]--; m[1]++; m[6] += 2; m[4]++; } else if (t[1]) { t[1]--; t[3]++; t[6] -= 3; t[5] += 2; } else m[4]++; } }
const gUp = (k, o) => { const i = o.indexOf(S.club); if (gT(k) && i > 7) { o.splice(i, 1); o.splice(ri(4, 7), 0, S.club); } return o; };
const gSwap = (o, a, b) => { const A = JSON.stringify(a), B = JSON.stringify(b), Z = '"\u0001"'; return JSON.parse(JSON.stringify(o).split(A).join(Z).split(B).join(A).split(Z).join(B)); };
const gWeak = (l, st) => l.filter(c => c !== S.club && c !== S.p.nat).sort((a, b) => st(a) - st(b))[0];
// Puts your side into a competition, or back into it. 'in': it is in now. 'over': already finished this season. 'next': not being played now.
function gEnter(k, c = S.club) {
  if (k === 'cup') { const lg = lgOf(c), C = S.cup[lg === 'CHA' ? 'ENG' : lg]; if (!C) return 'next'; if (C.win) return 'over'; if (!C.al.includes(c)) C.al[C.al.indexOf(gWeak(C.al, strOf))] = c; return 'in'; }
  const E = S.eu[k]; if (E) { if (E.win) return 'over'; const l = E.al ? E.al.flat().concat(E.seeds && S.s < SLOTS.findIndex(s => s.t === 'E' && s.r === 10) ? E.seeds : []) : E.t; if (l.includes(c)) return 'in'; const x = gWeak(l, R); if (E.t.includes(c)) S.eu[k] = gSwap(E, c, x); else S.eu = gSwap(S.eu, c, x); return 'in'; }
  const i = (S.tr || []).findIndex(T => T.k === k), T = S.tr?.[i]; if (!T || SLOTS[S.s].t !== 'T') return 'next'; if (T.win) return 'over'; const me = T.club ? S.club : S.p.nat, l = T.al ? T.al.flat() : T.t; if (!l.includes(me)) S.tr[i] = gSwap(T, me, gWeak(l, T.club ? R : NR)); S.mytour = k; if (!T.club && ntS().my !== me) ntYes(me, { q: 1, tour: 1 }); return 'in';
}
// The next summer tournament: your side is there, and so are you.
const gField = (k, t) => { const me = k === 'CWC' ? S.club : S.p.nat; if (gT(k) && !t.includes(me)) { const cf = k === 'CWC' ? CLUB[me]?.conf : NAT[me]?.conf, i = t.map((c, j) => [(k === 'CWC' ? CLUB[c]?.conf : NAT[c]?.conf) === cf, j]).filter(x => x[0]).pop()?.[1] ?? t.length - 1; t[i] = me; } return t; };
// A new season: what was meant for the old one is done, what is for every season goes on.
function gRoll() { const G = S.god, old = k => !DATA.tours[k] || (S.tr || []).some(T => T.k === k); if (!G) return; if (G.on) { delete G.on.sg; delete G.on.sa; } for (const k in G.tro || {}) if (G.tro[k] === 's' && old(k)) delete G.tro[k]; for (const k in G.own || {}) if (G.own[k][1] === 's' && old(k)) delete G.own[k]; }
function gSeason() { if (!gOn()) return; for (const k in S.god.tro || {}) if (S.eu[k]) gEnter(k); for (const k in S.god.own || {}) if (S.eu[k] && lgOf(S.god.own[k][0])) gEnter(k, S.god.own[k][0]); }
