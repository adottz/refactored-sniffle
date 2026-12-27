// Road to GOAT: the days between two matches. What day it is, what the day is for, what you said yes to, and what happens when you don't turn up.

// ---------- what day it is ----------
// S.dt is today as a number of days. The world only moves on to the next date in the calendar once that day has come.
const dnum = d => Math.round(+d / 864e5), dday = n => new Date(n * 864e5), wdn = n => dday(n).getUTCDay(), SLN = i => dnum(slotDate(i));
// The new season begins as soon as the last game of the summer is over.
const dueD = i => SLOTS[i].t === 'ROLL' ? Math.max(SLN(i - 1) + 1, dnum(slotDate(0, S.y + 1)) - 31) : SLN(i), dOn = () => !!S && !S.ps && !SK.on && !S.over;
function dayNow() { if (S.ps) return slotDate(); const i = Math.min(S.s, SLOTS.length - 1); if (SK.on || !S.dt) return slotDate(i); const m = dueD(i); return dday(S.dt < m && m - S.dt < 75 ? S.dt : m); }
const dnow = () => dnum(today()), dayWait = i => dOn() && !!S.dt && dnow() < dueD(i);
function daySync(d) { if (!S || S.ps || S.over) return; const m = dueD(Math.min(S.s, SLOTS.length - 1)); if (d) S.dt = Math.min(d, m); else if (!S.dt || S.dt > m + 2 || m - S.dt > 74) S.dt = m; }
const nxF1 = () => nextFixtures(1)[0] || null, atMatch = () => !!U.pf && (!!S.ps || (N => !!N && N.i === S.s && dnow() >= dnum(N.d))(nxF1()));

// ---------- what the day is for ----------
const natCamp = d => { const N = nxF1(); if (!N?.f.nat) return 0; return N.f.comp === 'T' || d >= SLN(SLOTS[N.i].r ? N.i - 1 : N.i) - 4 ? 1 : 0; };
// rec the morning after, off, train, tac two days before, last the day before, match, after the night of it, rehab, camp with your country, free nobody expects you anywhere
function dkind(d = dnow()) {
  if (S.ps) return psFree() ? 'free' : 'train'; const N = nxF1(), nd = N && dnum(N.d); if (d === S.dm) return 'after'; if (N && d === nd) return 'match'; if (natCamp(d)) return 'camp'; if (!N || nd - d > 26) return 'free';
  const p = S.dm && nd - S.dm < 40 ? S.dm : nd - 7, n = nd - p, k = d - p, r = nd - d, m = dday(d); if (m.getUTCMonth() === 11 && m.getUTCDate() === 24) return 'off'; if (S.p.inj > 1) return wdn(d) % 6 ? 'rehab' : 'off';
  return r === 1 ? 'last' : k === 1 ? 'rec' : n > 11 && k < 6 || n > 5 && k === 2 || n > 8 && !wdn(d) ? 'off' : r === 2 ? 'tac' : 'train';
}
const dyAway = () => { const N = nxF1(); return !!N && !N.f.neu && !N.f.nat && N.f.h !== S.club; }, dyWork = k => /^(rec|train|tac|last|rehab)$/.test(k);
// How much of today is gone: 0 the morning, 1 the afternoon, 2 the evening, 3 all of it.
const dyK = () => S.y + '|' + (S.ps ? 'p' + S.ps.i : dnow()), dyS = () => S.dy?.k === dyK() ? S.dy : S.dy = { k: dyK(), u: 0, l: [] }, dyX = d => S.dyx?.[d];
function dyFrom(d = dnow()) { const k = dkind(d); if (S.ps) return psFree() ? 0 : 1; if (typeof tripOn === 'function' && tripOn()) return 0; return k === 'match' ? 3 : k === 'after' ? S.dma ? 3 : 2 : k === 'camp' ? 2 : dyWork(k) && !dyX(d) ? 1 : 0; }
const dyPart = () => Math.max(dyS().u, dyFrom()), dyTop = () => S.trip && !S.ps && dnow() === S.trip.b ? 2 : 3, dyLeft = () => Math.max(0, dyTop() - dyPart()), dyMax = () => dyTop() - dyFrom();
function dyUse(n, lab) { const z = dyS(), p = dyPart(); if (lab) for (let i = p; i < Math.min(3, p + n); i++) z.l[i] = String(lab).slice(0, 40); z.u = Math.min(3, p + n); }
const dyOver = () => { const k = dkind(); return k === 'match' ? 'It\'s match day. After the match.' : k === 'camp' ? 'You\'re with the team. Not today.' : 'The day is over. Move on to tomorrow.'; }, dyMark = () => { const N = nxF1(); return N ? `Before ${tname(N.f.h === (N.f.nat ? S.p.nat : S.club) ? N.f.a : N.f.h)}` : 'Off season'; };
const dyTo = (p, lab) => { const z = dyS(); z.u = Math.max(z.u, p); if (lab) z.l[p] = String(lab).slice(0, 40); };

// ---------- what you said yes to ----------
// S.cal: { i, d the day, p the part of it, k kind, n title, w who asked, c the city, st ask|yes|no|miss|done, sc scene, x anything else }
const CALK = {}, CAL = () => S.cal = S.cal || [];
function calAdd(o) { const L = CAL(), id = 'k' + (S.caln = (S.caln || 0) + 1); L.push({ i: id, st: 'ask', p: 2, ...o }); L.sort((a, b) => a.d - b.d || a.p - b.p); const n = dnow(); while (L.length > 34 || L[0] && L[0].d < n - 9) L.shift(); return L.find(x => x.i === id); }
const calO = i => CAL().find(x => x.i === i), calYes = (d = dnow()) => CAL().filter(x => x.d === d && x.st === 'yes'), calDue = () => calYes().filter(x => x.p >= dyPart())[0], calTaken = (d, p) => CAL().find(x => x.d === d && x.p === p && x.st === 'yes');
const PARTN = ['Morning', 'Afternoon', 'Evening'], PARTT = ['in the morning', 'in the afternoon', 'at night'], dyWhen = d => { const n = d - dnow(); return n < 1 ? 'today' : n === 1 ? 'tomorrow' : n < 7 ? dday(d).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' }) : dshort(dday(d)); };
const calWhen = o => o.d === dnow() ? ['This morning', 'This afternoon', 'Tonight'][o.p] : cap1(dyWhen(o.d)) + ' ' + ['morning', 'afternoon', 'night'][o.p];
// You didn't go. How that feels depends on who was standing there.
function calMiss(o, how) { if (typeof tmMiss === 'function') how = tmMiss(o, how); o.st = 'miss'; const K = CALK[o.k]; if (K?.miss) return K.miss(o, how); if (o.w && ch(o.w)) trust(o.w, how ? -3 : -7, how ? `Cancelled: ${o.n}` : `Never turned up: ${o.n}`); }
A.calyes = i => { const o = calO(i); shut(); if (!o) return; const z = calTaken(o.d, o.p); if (z) return calClash(o, z); o.st = 'yes'; CALK[o.k]?.yes?.(o); toast(`${calWhen(o)}: ${o.n}`); save(); draw(); };
A.calno = i => { const o = calO(i); shut(); if (!o) return; const was = o.st; o.st = 'no'; const K = CALK[o.k]; if (was === 'yes') { if (K?.off) K.off(o); else calMiss(o, 1); o.st = 'no'; } else K?.no?.(o); save(); draw(); };
A.calgo = i => { const o = calO(i); shut(); if (!o || !canGo0()) return; if (CALK[o.k]?.open) return CALK[o.k].open(o); calGo(o); };
function calGo(o) { snap({ k: 'day' }); S.ideas = null; o.st = 'done'; dyTo(o.p); dyUse(1, o.n); const K = CALK[o.k]; if (K?.go) K.go(o); else if (o.sc) startScene(o.sc); save(); draw(1); }
function calClash(o, z) { sheet('You\'re already somewhere', `<p>${esc(calWhen(o))} there's already this: <b>${esc(z.n)}</b>.</p><div class="stack" style="margin-top:14px"><button class="btn wide" data-a="calswap" data-v="${o.i}">${esc(o.n)} it is</button><button class="btn alt wide" data-a="calno" data-v="${o.i}">Stay with ${esc(z.n)}</button></div>`); }
A.calswap = i => { const o = calO(i), z = o && calTaken(o.d, o.p); shut(); if (!o) return; if (z) { const K = CALK[z.k]; if (K?.off) K.off(z); else calMiss(z, 1); z.st = 'no'; } o.st = 'yes'; CALK[o.k]?.yes?.(o); save(); draw(); };
const calLine = o => { const c = o.w && ch(o.w); return `${o.p === 0 ? '10.30' : o.p === 1 ? '16.00' : '21.00'}${c ? ', ' + c.n.split(' ')[0] : ''}`; };
function calSheet(o, nx) {
  if (!o) return; const now1 = o.d === dnow(), K = CALK[o.k]; sheet(o.n, `<p class="mut">${esc(calWhen(o))}${o.d === dnow() ? '' : ', ' + dshort(dday(o.d))}${o.w && ch(o.w) ? `. ${esc(ch(o.w).n)}` : ''}</p>${K?.t ? `<p style="margin-top:9px">${esc(tf(K.t(o)))}</p>` : ''}<div class="stack" style="margin-top:14px">${o.st === 'ask' ? `<button class="btn wide" data-a="calyes" data-v="${o.i}">Say yes</button><button class="btn alt wide" data-a="calno" data-v="${o.i}">Say no</button>` : now1 ? `<button class="btn wide" data-a="calgo" data-v="${o.i}">Go</button>${nx ? `<button class="btn alt wide" data-a="calcx" data-v="${o.i}">Call it off and move on</button><button class="btn alt wide" data-a="calns" data-v="${o.i}">Just don't turn up</button>` : `<button class="btn alt wide" data-a="calno" data-v="${o.i}">Call it off</button>`}` : `<button class="btn alt wide" data-a="calno" data-v="${o.i}">Call it off</button>`}</div>`);
}
A.calo = i => calSheet(calO(i)); A.calcx = i => { const o = calO(i); shut(); if (o) { const K = CALK[o.k]; if (K?.off) K.off(o); else calMiss(o, 1); o.st = 'no'; } dayNext(1); }; A.calns = i => { const o = calO(i); shut(); if (o) calMiss(o, 0); dayNext(1); };

// ---------- the clock runs ----------
const DAYH = [];     // other files push d => {} : what they do when a new morning comes
// One night passes. Everything you said yes to and didn't go to counts, and then it's morning.
function dayNight(q) {
  const d = dnow(); for (const o of CAL()) if (o.d <= d) { if (o.st === 'yes') q ? calMiss(o, 1) : calMiss(o, 0); else if (o.st === 'ask') { o.st = 'gone'; CALK[o.k]?.gone?.(o); } }
  S.dt = d + 1; const D = S.dyx; if (D) for (const k in D) if (+k < d - 24) delete D[k]; dayCome(q);
}
function dayCome(q) {
  const d = S.dt, b0 = BUF.off; if (q) BUF.off = 1; try {
    knDay(); for (const f of DAYH) { try { f(d, q); } catch (e) { console.error('day', e); } } if (q) return;
    const L = (S.dq || []).filter(x => x.d <= d); if (L.length) { S.dq = S.dq.filter(x => x.d > d); if (!S.q.length) dayStory(L.filter(x => x.d > d - 3 || /^(sc|q)$/.test(x.k))); else S.dq = S.dq.concat(L.map(x => ({ ...x, d: d + 1 }))); }
  } finally { BUF.off = b0; }
}
// Something still happens before you're in bed: the club's man with the thermometer.
function dyEve() { if (S.dyv !== dnow()) return 0; delete S.dyv; dyTo(2); S.q.push({ t: 'sc', id: 'dy_visit' }); return 1; }
// Lets the days go by until the match is today. 1: here it is. 0: something came up on the way.
function toMatch(q) {
  if (!S || S.ps || atMatch()) return 1; const N = nxF1(); if (!N || S.must || pend() >= 0) return 0; const t = dnum(N.d);
  if (!q) { const L = CAL().filter(x => x.st === 'yes' && x.d < t && (x.d > dnow() || x.d === dnow() && x.p >= dyPart())); if (L.length) { calAll(L); return 0; } snap({ k: 'day' }); }
  const keep = q ? S.q.splice(0) : [];
  for (let g = 0; g < 80; g++) {
    if (!q && (S.q.length || pend() >= 0)) { go(); return 0; } if (q) keep.push(...S.q.splice(0)); const r = advance(); if (r.t === 'match') { U.pf = r.fx; if (dnow() >= dueD(S.s)) { S.q.push(...keep); if (!q) { mdAuto(); theme(); save(); draw(1); } return 1; } } else if (r.t === 'scene') { if (q) { keep.push(...S.q.splice(0)); continue; } go(); return 0; } else if (!r.day) { S.q.push(...keep); go(); return 0; } if (!q && dyEve()) { go(); return 0; } dayNight(q);
  }
  S.q.push(...keep); go(); return 0;
}
function calAll(L) { const n = L.length > 1; sheet('Before the match', `<p>You said yes to ${n ? 'these' : 'this'}.</p><div style="margin:12px 0">${L.map(o => `<button class="nw" data-a="calo" data-v="${o.i}"><span class="nw-i">${o.w && ch(o.w) ? cav(ch(o.w)) : ic(CALK[o.k]?.ic || 'clock', 21)}</span><span class="grow"><b>${esc(o.n)}</b><small>${esc(calWhen(o))}, ${esc(calLine(o))}</small></span>${ic('fwd', 18)}</button>`).join('')}</div><div class="stack"><button class="btn wide" data-a="daygo" data-v="${L[0].d}">Go there first</button><button class="btn alt wide" data-a="calmx" data-v="1">Call ${n ? 'them' : 'it'} off</button><button class="btn alt wide" data-a="calmx" data-v="0">Just don't turn up</button></div>`); }
A.calmx = v => { shut(); const N = nxF1(), t = N ? dnum(N.d) : 0; CAL().filter(x => x.st === 'yes' && x.d < t && x.d >= dnow()).forEach(o => { if (+v) { const K = CALK[o.k]; if (K?.off) K.off(o); else calMiss(o, 1); o.st = 'no'; } else calMiss(o, 0); }); if (toMatch()) draw(1); };
// Day by day until a date, or until somebody needs you.
function dayTo(t) { if (!dOn() || pend() >= 0 || S.must) return; const o = calDue(); if (o && o.d < t) return calSheet(o, 1); snap({ k: 'day' }); for (let g = 0; g < 80 && S && !S.ps && dnow() < t; g++) { if (S.q.length || pend() >= 0) break; const r = advance(); if (r.t === 'scene' || !r.day && r.t !== 'match') break; if (r.t === 'match') { U.pf = r.fx; if (dnow() >= dueD(S.s)) break; } if (calDue() && dnow() < t && g || dyEve()) break; dayNight(); } go(); }
function dayQuiet(t, o) { shut(); cineClose(1); closeOver(); snap({ k: 'skip', v: o }); for (let g = 0; g < 130 && S && !S.ps && dnow() < t; g++) { const r = advance(); if (r.t === 'match') { U.pf = r.fx; if (dnow() >= dueD(S.s)) break; } else if (!r.day) break; dayNight(1); } go(); toast(fmtDate(today())); }
A.daygo = v => { shut(); closeOver(); dayTo(+v); };
function dayNext(ok) { if (!ok) { const o = calDue(); if (o) return calSheet(o, 1); } snap({ k: 'day' }); if (!dyEve()) dayNight(); go(); const s = $('#pane'); if (s && U.tab === 'story') s.scrollTop = 0; }
{ const go0 = A.go; A.go = () => { if (dOn() && !U.busy && pend() < 0 && !S.q.length && !S.must && !U.fq && !(U.pf && atMatch())) return dayNext(); go0(); }; }
A.tomatch = () => { shut(); if (!U.busy && toMatch()) { draw(1); const s = $('#pane'); if (s) s.scrollTop = 0; } };

// ---------- what the week has in store ----------
const WDAY = /\b(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day\b/, dyName = d => dday(d).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' });
// When a scene can come. n the night of a match (na away, nl lost, nw won), h a hotel the night before, l the day before a match, b match day before kick-off, t a day with training, f days off, where you grew up.
const DYC = {
  w_bar: 'na', w_rob: 'na', w_swap: 'n', w_dms: 'nl', w_two: 'n', w_born: 'n', w_kid2: 'n', w_gas2: 'n', w_song: 'h', w_kid: 'h', w_lift2: 'b', w_house: 'f', w_lil: 'f', w_lil2: 'f', w_fc: 'f', w_kick: 't', w_thief: 't', w_bench: 't', w_res: 't', w_bet: 't', w_cap: 't', w_free: 't', w_tape: 't', w_tired: 't', w_ult: 't', w_nick: 't', w_fine: 't', w_late: 't', w_pop: 't', w_token2: 't',
  cr_ine: 't', cr_fan: 'n', cr_tun: 'n', cr_msgs: 'n', cr_ovr2: 'l', cr_ovr3: 'b', cr_ine2: 'b', cr_own: 't', cr_teo2: 't', sp_1: 't', sp_2: 't', sp_3: 'b', sp_back: 't', sp_gone: 't', cp_day: 't', cp_off: 't', cp_end: 't', wl_1: 't', fw_1: 't', rm_pal: 'l', rm_cm: 't', nt_leg: 'n', nt_rice: 't', nt_free1: 't', st_coa: 't', st_fan: 't', st_fan2: 'n', st_mate: 't', st_sad: 'n', st_sad2: 't',
  'arc.caller.1': 't', 'arc.caller.2': 'na', 'arc.caller.3': 'f', 'arc.caller.4': 'b', 'arc.left.1': 't', 'arc.left.4': 'f', 'arc.page.1': 't', 'arc.two.2': 'n', 'arc.knee.0': 't', 'arc.knee.2': 'b', 'arc.knee.4': 't', 'arc.kit.0': 't', 'arc.kit.1': 't', 'arc.kit.3': 'b', 'arc.kit.4': 'n', 'arc.debt.2': 't', 'arc.debt.4': 'f', 'arc.debt.5': 'f', 'arc.leak.1': 'n', 'arc.case.0': 'nw', 'arc.blood.0': 't', 'arc.blood.4': 'b', 'arc.stand.0': 'na', 'arc.stand.3': 'n'
}, PHONEW = /\b(phone|message|call|number|video|radio|online|everywhere|on air)\b/i, dyW = id => String(tf(val(sceneOf(id)?.w)) || '');
// Can this scene come on that day? A scene that says it's Thursday comes on a Thursday, and nobody's in your kitchen while you're in a hotel with your country.
function dyOk(id, d) {
  if (!sceneOf(id)) return 0; const k = dkind(d), t = DYC[id] || '', N = nxF1(), r = N ? dnum(N.d) - d : 99; if (/^[nbl]/.test(t) && !/^nt_/.test(id) && (t[0] === 'n' ? S.dmn : N?.f.nat)) return 0; if (t[0] === 'n') { const w = S.sm[0]?.w; return k !== 'after' ? 0 : t === 'na' ? S.dma : t === 'nl' ? +(w < 0) : t === 'nw' ? +(w > 0) : 1; }
  if (k === 'after') return 0; if (t === 'b') return +(k === 'match'); if (k === 'match') return 0; const l = dyW(id), w = WDAY.exec(l), T = typeof tripOn === 'function' && tripOn(d); if (w && dyName(d) !== w[0]) return 0; if (t === 'h') return +(k === 'camp' || k === 'last' && dyAway());
  if (t === 'l') return +(r === 1); if (t === 'f') return T ? +!!T.home : +(cityKey() === (HMX().to || '-') || /^(off|free)$/.test(k) && r > 2); if (k === 'camp' || T) return +(/^nt_/.test(id) || PHONEW.test(l)); return t === 't' ? +(dyWork(k) && !dyX(d)) : 1;
}
const wdOk = s => !dOn() || !S.dt || !!dyOk(s.id, dnow()), wdFix = w => dOn() && S.dt && typeof w === 'string' ? w.replace(WDAY, () => dyName(dnow())) : w;
// What was queued for tonight but belongs to a morning finds its own day.
const NIGHTW = /after the match|full time|whistle|final|stoppage|the night of|on the way home|tunnel|mixed zone|exit|podium|tonight/i, DAYW = /\b(morning|training|lunch|breakfast|afternoon|recovery|two days|next day|the day after|week|office|treatment|gym|physio)\b/i;
const dyLate1 = q => { const t = DYC[q.id]; if (!/^(nt|sc)$/.test(q.t)) return 0; if (t) return !dyOk(q.id, dnow()); if (q.t === 'nt') return 1; const w = dyW(q.id); return !NIGHTW.test(w) && (WDAY.test(w) || DAYW.test(w)); };
function dyFor(q, a, b) {
  const N = nxF1(), i = N?.f.nat && SLOTS[N.i].t === 'I' ? (SLOTS[N.i].r ? N.i - 1 : N.i) : -1, c = x => clamp(x, a, Math.max(a, b)); if (q.id === 'nt_camp' && i > -1) return c(SLN(i) - 4); if (q.id === 'nt_mid') return a; const s0 = /^nt_free/.test(q.id) ? c(a + 2) : a;
  for (let d = s0; d <= b + 1; d++) if (dyOk(q.id, d)) return d; return c(a + (q.t === 'nt' ? ri(0, 3) : 0));
}
// After a match the story picks its days. Some weeks have three things in them and some have none.
function dayPlan(M) {
  const a = dnow() + 1, N = nxF1(), b = N ? dnum(N.d) - 1 : a + 16, n = b - a + 1; S.dq = (S.dq || []).filter(x => x.d >= a || x.k === 'q'); if (S.must) return; if (n > 0) S.q = S.q.filter(q => { if (!dyLate1(q)) return true; S.dq.push({ d: dyFor(q, a, b), k: 'q', q }); return false; }); if (n < 1) return;
  const D = Array.from({ length: n }, (_, i) => a + i).filter(d => !S.dq.some(x => x.d === d)), put = (l, x) => { if (!l.length) return 0; const d = pick(l); if (D.includes(d)) D.splice(D.indexOf(d), 1); S.dq.push({ d, ...x }); return 1; }, can = id => D.concat(DYC[id] === 'b' && N ? b + 1 : []).filter(d => dyOk(id, d)); let c = 0;
  const e = S.arcT !== slot1() && arcReady(1); if (e && DYC[e.id]?.[0] !== 'n') { if (S.arcw?.[0] !== e.id) S.arcw = [e.id, prNow()]; const l = can(e.id); if (l.length ? chance(.8) : prNow() - S.arcw[1] > 5) c += put(l.length ? l : D, { k: 'arc' }); }
  for (const x of (S.lat || []).filter(x => x.at <= prNow() && DYC[x.id]?.[0] !== 'n' && (!sceneOf(x.id)?.c || sceneOf(x.id).c())).slice(0, n > 4 ? 2 : 1)) { const l = can(x.id); if (l.length || prNow() - x.at > 4) c += put(l.length ? l : D, { k: 'due', id: x.id }); }
  if (!M?.fx?.nat) for (const p of [c ? n > 5 ? .5 : .2 : n > 4 ? .88 : n > 2 ? .6 : .34, n > 5 ? .3 : 0, n > 9 ? .7 : 0, n > 9 ? .4 : 0]) if (chance(p)) dayEv(D, put); S.dq.sort((x, y) => x.d - y.d);
}
// A surprise for one of the free days: first the day, then something that can happen on it.
function dayEv(D, put) { const got = new Set((S.dq || []).map(x => x.id)); for (const d of shuffle(D.slice())) { const l = SCENES.filter(s => sceneOk(s) && !got.has(s.id) && dyOk(s.id, d)); if (l.length) return put([d], { k: 'ev', id: pickD(l, catS).id }); } return 0; }
function dayStory(L) {
  L.sort((x, y) => (y.k === 'q') - (x.k === 'q')); for (const x of L) { const s = x.id && sceneOf(x.id), ok = s && (!s.c || s.c()), e = x.k === 'arc' && S.arcT !== slot1() && arcReady(); let r = 0; if (x.k === 'q') { S.q.push(x.q); r = 1; } else if (x.k === 'arc') r = e && arcPlay(e); else if (x.k === 'due') { S.lat = (S.lat || []).filter(y => y.id !== x.id); r = ok && startScene(x.id); } else if (x.k === 'sc') r = ok && startScene(x.id); else r = ok && sceneOk(s) ? startScene(x.id) : runEvent(); if (r) { S.dq = S.dq.concat(L.filter(z => z !== x).map(z => ({ ...z, d: dnow() + 1 }))); return 1; } } return 0;
}
// The night of the match itself: a storyline, a promise that comes due, or somebody in the tunnel.
function dayNightSc() { const e = S.arcT !== slot1() && arcReady(); if (e && DYC[e.id]?.[0] === 'n' && dyOk(e.id, dnow())) return arcPlay(e); const id = dueS(); if (id) return startScene(id); const z = chance(.32) && findScene(); return z ? startScene(z) : 0; }
const daySc = (id, n = 1) => { if (S.ps || !S.dt) return S.q.push({ t: 'sc', id }); (S.dq = S.dq || []).push({ d: dnow() + n, k: 'sc', id }); };
// A stranger's photo needs a day or two, not a month.
function knDay() {
  const d = dnow(), n = prNow(); for (const f of knL()) { if (f.st > 1 || n - f.at > 40 || !f.dt || f.dt >= d) continue; const rat = f.w.map(ch).some(c => c && !isRealC(c) && c.id !== 'mom' && trOf(c) < 30), p = f.r * (.35 + S.fame / 90) * knWall() * (f.n ? 1 + Math.min(1, f.n / 30) : rat ? 1 : .12) * (f.st ? 1.7 : 1) * (d - f.dt > 9 ? .2 : d - f.dt > 3 ? .5 : 1) * .7; if (!chance(clamp(p, 0, .85))) continue; if (!f.st && f.n && chance(.4)) { f.st = 1; continue; } knOut(f); break; }
}

// ---------- after a match ----------
// Called when a match of yours is over: it's still the same night, and if you played away you're on a plane.
function dayAfterM(M, i) { if (S.ps) return; const f = M.fx; S.dm = SLN(i); S.dmn = f.nat ? 1 : 0; S.dma = f.neu || (f.nat ? 1 : f.h !== S.club) ? 1 : 0; S.dy = null; S.lateN = 0; }

// ---------- sleep ----------
// How late you got in (hours after midnight) and what was in the glass. Your legs know by the morning.
function dyLate(h, a = 0) { const L = S.slp = { d: dnow(), h, a, r: S.slp?.d === dnow() - 1 ? (S.slp.r || 0) + 1 : 0 }; bump('fit', -(h * 1.5 + a * 2.2 + L.r * 2)); return L; }
DAYH.push((d, q) => {
  const L = S.slp; if (!L || L.d !== d - 1) { if (L && L.d < d - 1) bump('fit', 1); return; } const k = dkind(d); if (q || !dyWork(k) || dyX(d) || typeof tripOn === 'function' && tripOn()) return; if (L.h < 2.5 && !L.a) return;
  if (!chance(clamp(.05 + L.h * .07 + L.a * .13 + (k === 'last' ? .12 : k === 'rec' ? -.08 : 0) + L.r * .12, 0, .8))) return; S.nls = (S.nls || []).filter(x => d - x < 60).concat(d); const n = S.nls.length; if (n > 2 && !did('dylt', 12)) { act('dylt', '', { quiet: 1 }); S.nls = [d]; return void S.q.push({ t: 'sc', id: 'dy_late' }); } if (n === 1) S.q.push({ t: 'sc', id: 'dy_smell' }); else { bump('mgr', -3); msg('gaffer', pick(['Your eyes were late this morning. The rest of you came on time.', 'Sleep. I am not asking.', 'I saw the numbers from today. Tell me you were ill.'])); }
});

// ---------- the morning, and how to get out of it ----------
const dyBack = n => { const l = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']; return l[n] || n; };
// S.dya = { a, b, w } the days you want off and what for. S.dyr is what came of it.
const dyAsk = () => S.dya || { a: dnow(), b: dnow() }, dyDays = () => { const z = dyAsk(), n = z.b - z.a + 1, w = d => d === dnow() ? 'today' : d === dnow() + 1 ? 'tomorrow' : dyName(d); return n < 2 ? w(z.a) : n === 2 ? `${w(z.a)} and ${w(z.b)}` : `from ${w(z.a)} till ${w(z.b)}`; };
Object.assign(TK, { dya: dyDays, dyc: () => dyAsk().w || 'something', dyn1: () => dyBack(dyAsk().b - dyAsk().a + 1) });
const dySet = (v, a, b) => { const D = S.dyx = S.dyx || {}; for (let d = a; d <= b; d++) if (dyWork(dkind(d))) D[d] = v; };
function dyTry(p) { const z = dyAsk(); let hard = 0; for (let d = z.a; d <= z.b; d++) { const k = dkind(d); hard += k === 'last' ? .55 : k === 'tac' ? .3 : k === 'rec' ? .02 : k === 'rehab' ? .1 : .12; } S.dyr = chance(clamp(p + (typeof slBonus === 'function' ? slBonus() : 0) + (S.rel.mgr - 50) / 85 + (formAvg() - 6.9) * .12 + S.fame / 500 - hard - (did('dyask', 4) ? .22 : 0), .03, .95)) ? 1 : 0; act('dyask', '', { quiet: 1 }); if (S.dyr) { dySet('off', z.a, z.b); z.ok = 1; } return S.dyr; }
const dyGo2 = [[`Go anyway`, { aura: 2 }, 0, `You say "OK." He's already back at the screen.\n\nIt's a strange thing, OK. It can mean anything.`, { do: () => { dySet('no', dyAsk().a, dyAsk().b); dyAsk().ok = 0; dyAsk().bad = 1; }, why: `He said no and you're going anyway` }], [`Leave it, and be on the grass at ten`, { mgr: 1 }, 0, `You leave it. You're on the grass at ten, and he doesn't look at you once. That's how you know he's noticed.`, { do: () => { S.dya = null; } }]];
SCF('dy_ask', { n: 'Ten to ten', who: 'gaffer', bg: 'classroom', w: () => `His office, ten to ten` }, () => tf(did('dyask', 10) ? `He sees you in the door and he looks at the calendar, not at you.

[{coach}] "Again," he says.

You want {dya} off.` : `The door's open. {coach}'s got last week's match on the screen with the sound off, and a coffee he's forgotten about.

[{coach}] "Quickly," he says.

You want {dya} off.`), () => [
  [`"It's family."`, {}, 0, () => S.dyr ? tf(`He presses pause. It's the first time you've ever seen him press pause.

[{coach}] "Go," he says. "{dya}. Not a day more. Say hello to your mother."

You say you will. Walking down the corridor, you work out how many people now have to know what the story is.`) : [tf(`[{coach}] "It was family last time," he says.

There wasn't a last time. Or there was, and he remembers it better than you do.

[{coach}] "Ten o'clock," he says. "On the grass."`), dyGo2], { do: () => { dyTry(.56); if (S.dyr) S.dyl = { d: dnow(), k: 'family' }; }, why: () => S.dyr ? `He gave you the time off. You said it was family` : 0 }],
  [`"I'm cooked. I need a day."`, {}, 0, () => S.dyr ? tf(`He gets your numbers up. Sprints, sleep, heart. He reads them the way other people read a menu.

[{coach}] "Fine," he says. "Feet up. If I see a photo of those feet anywhere, I'll be annoyed."`) : [tf(`He gets your numbers up. He turns the screen round so you can read them as well.

[{coach}] "These are the numbers of somebody who slept nine hours," he says. "Try again."`), dyGo2], { do: () => { dyTry(.18 + (S.p.fit < 72 ? .4 : S.p.fit < 82 ? .18 : 0)); if (S.dyr) S.dyl = { d: dnow(), k: 'tired' }; } }],
  [() => tf(dyAsk().w ? `"There's {dyc}. I want to go."` : `"I just want a day. No reason."`), {}, 0, () => S.dyr ? tf(`He looks at you for quite a long time.

[{coach}] "At least you asked," he says. "You know how many ask? They just get ill."

He waves you out with the coffee.`) : [tf(`[{coach}] "No," he says.

He waits, in case there's more. There isn't any more.

[{coach}] "I liked that you said it straight, though," he says. "Ten o'clock."`), dyGo2], { do: () => { dyTry(.32); bump('mgr', S.dyr ? 1 : 1.5); }, why: () => S.dyr ? 'You asked him straight, and he said yes' : 'He said no, but you asked him straight' }],
  [`"Forget it. It's nothing."`, {}, 0, `He's pressed play before you've finished the sentence.`, { do: () => { S.dya = null; } }]
]);
Object.assign(NPS, { doc: ['Club doctor', 'f', ['f9', 'f12', 'f3', 'f11']] }); Object.assign(TK, { doc: () => npc('doc').n, doc1: () => np1('doc') });
function dySick(p, w) { const z = dyAsk(), n = (S.sicks || []).filter(d => dnow() - d < 70).length; S.dyr = chance(clamp(p - n * .24, .05, .95)) ? 1 : 0; S.sicks = (S.sicks || []).filter(d => dnow() - d < 200).concat(dnow()); dySet('sick', z.a, z.b); z.ok = -1; S.dyl = { d: dnow(), k: 'ill', w, b: z.b }; if (!S.dyr) S.dyv = dnow(); }
SCF('dy_sick', { n: 'A very small voice', who: '', bg: () => S.trp ? 'airport' : homeBG(), w: () => S.trp ? 'Twenty to eight, in an airport toilet' : 'Ten to eight, still in bed' }, () => tf((S.sicks || []).some(d => dnow() - d < 70) ? `{doc1} picks up on the first ring.

[{doc1}] "What is it *this* time?" she says.` : S.trp ? `You ring {doc1} from the last cubicle, with your suitcase between your knees, because it's the only place without announcements.` : `You ring {doc1} lying down, because you read somewhere that it changes your voice.

[{doc1}] "You sound horizontal," the club doctor says. "What is it?"`), () => [
  [`"Stomach. Both ends."`, {}, 0, () => tf(S.dyr ? `There's a silence. Nobody has a follow-up question to that. That's why everybody uses it.

[{doc1}] "Water. Rice. Stay near a toilet," she says. "And {first}? Don't post anything. Ill people don't post."` : `[{doc1}] "Both ends," she says, writing it down. "Then I'll send Marcos round with something for both ends. He'll be there at six."`), { do: () => dySick(.8, 'stomach'), why: 'You called in sick. You\'re not sick' }],
  [`"Fever. Thirty-eight something."`, {}, 0, () => tf(S.dyr ? `[{doc1}] "Thirty-eight what?" she says.

"Four," you say. You don't know where the four came from. It's a good four.

[{doc1}] "Stay away from the others, then," she says. "I'll tell him."` : `[{doc1}] "Take it again," she says. "I'll wait."

She waits. You hold the phone and look at the ceiling for what you think is about as long as a thermometer.

[{doc1}] "Marcos has got a good one," she says. "He'll bring it over at six."`), { do: () => dySick(.62, 'fever'), why: 'You called in sick. You\'re not sick' }],
  [`"I just can't today. In the head."`, {}, 0, () => tf(`She doesn't say anything for a second. When she talks again she's put the other voice away.

[{doc1}] "All right," she says. "Then you don't. I'll tell him it's your stomach, he doesn't need the rest. Do you want somebody to ring you later, or do you want to be left alone?"

You say alone. She rings anyway, at four, about nothing.`), { do: () => { const z = dyAsk(); dySet('off', z.a, z.b); z.ok = 1; bump('mor', 5); joinN('doc', 'The club doctor. Tells the coach it\'s your stomach. An adult.', 58); trust('n_doc', 6); }, fact: 'You told the club doctor you couldn\'t face it that day, and she covered for you', why: 'You told her the truth' }],
  [`"Nothing. I'm on my way."`, {}, 0, `[Doctor] "Miraculous," she says.`, { do: () => { S.dya = null; } }]
]);
// Marcos is at the door with a thermometer.
SCF('dy_visit', { n: 'Marcos at the door', who: '', bg: 'phone', w: 'Six o\'clock' }, () => tf(typeof tripOn === 'function' && tripOn() ? `Your phone goes. It's a number at the club.

[Marcos] "Hi, it's Marcos from medical. I'm at your door," he says. "I've rung four times. I've got a thermometer and a soup."

You look out of the window. It isn't your window. It isn't even your country.` : `The bell goes. You look at the little screen next to the door.

It's Marcos from medical, with a thermometer in one hand and a soup in the other. He's looking straight into the camera. He's got a very honest face, and that's not helping.`), () => typeof tripOn === 'function' && tripOn() ? [
  [`"I'm at the pharmacy. Leave the soup."`, {}, 0, () => tf(S.dyr ? `[Marcos] "Oh! Good. Good," he says. "I'll leave it on the mat. There's a spoon."

He's a nice guy. That's the worst part. You think about the soup on the mat for the rest of the evening.` : `Behind you, somebody on a loudspeaker says the name of a city. It isn't the one you play in.

[Marcos] "OK," says Marcos, after a bit. "I'll… I'm just going to write *pharmacy*."

He writes *pharmacy*. But he also has a boss.`), { do: () => { S.dyr = chance(.5) ? 1 : 0; if (!S.dyr) { kn('sick', `You called in sick and you weren't at home`, { w: ['gaffer', 'n_doc'], h: 30, r: .06 }); daySc('dy_proof', Math.max(1, dyAsk().b - dnow() + 1)); } } }],
  [`"I'm not home. I lied. Don't tell them."`, {}, 0, () => tf(S.dyr ? `He doesn't say anything for a while. You can hear the soup.

[Marcos] "I never got an answer," he says. "I rang, nobody came, you were asleep. That's what I'll write."

You owe Marcos something now. You'll think about what a man like Marcos wants. It turns out to be a signed shirt for his sister, and it turns out she's forty-one.` : `[Marcos] "I can't do that," he says. He sounds sorrier than you do. "I've got two kids. I can't do that."`), { do: () => { S.dyr = chance(.58) ? 1 : 0; if (!S.dyr) { kn('sick', `You called in sick and you weren't at home`, { w: ['gaffer', 'n_doc'], h: 30, r: .06 }); daySc('dy_proof', Math.max(1, dyAsk().b - dnow() + 1)); } } }],
  [`Let it ring`, {}, 0, `It rings eleven times. Then there's a message, just a photo: your door, with a soup in front of it.`, { do: () => { if (chance(.45)) daySc('dy_proof', Math.max(1, dyAsk().b - dnow() + 1)); } }]
] : [
  [`Blanket round the shoulders, and open the door`, {}, 0, () => tf(S.dyr ? `You open it an inch and you cough. Nobody asked for a cough. It's your stomach that's bad.

[Marcos] "Oh, you look *awful*," he says, delighted, and he hands you the soup.` : `He puts the thing in your ear. It beeps. He looks at it. He looks at you. He looks at it again.

[Marcos] "Thirty-six four," he says. "That's… that's really healthy."

He leaves you the soup anyway.`), { do: () => { S.dyr = chance(.55 + S.p.a.men / 400) ? 1 : 0; if (!S.dyr) bump('mgr', -5); }, why: () => S.dyr ? 'Marcos believed you' : 'Thirty-six four' }],
  [`Don't move. Don't breathe`, {}, 0, `You stand behind your own door with your hand over your mouth. He rings again. He hums a bit. He puts something down on the mat, and he says to nobody, "There's a spoon."

You eat it at midnight. It's very good soup.`]
]);
const dyFine = f => { const v = Math.round(S.con.w * 1e3 * f / 500) * 500; return Math.max(500, v); };
function dyBench(n = 1) { S.bnx = Math.max(S.bnx || 0, n); }
// You weren't there, and nobody knew where you were.
SCF('dy_where', { n: () => (S.dyn || 0) > 1 ? 'Not again' : 'Twenty-three shirts', who: 'gaffer', bg: 'dressing', w: 'The training ground, twenty past nine' }, () => tf((S.dyn || 0) > 2 ? `Nobody says a word when you walk in. That's never happened before. There's always *somebody* saying a word.

Your peg's empty. There's no shirt on it, no boots under it. Just the hook.

[{kit}] "He's got them," says {kit}. "In his office. I'm sorry."

They're on his desk, your boots, one next to the other, like something the police have found.

[{coach}] "I'm listening," {coach} says.` : (S.dyn || 0) > 1 ? `This time he's waiting in the car park. He's got his hands in his coat and he's been there a while, because there's rain on his glasses.

[{coach}] "Give me something," he says. "Give me anything. I have to go in there and tell twenty-two people something."` : `There's somebody else's towel on your peg.

[{kit}] "He wants you," says {kit}, without looking up. "*Before* you change."

{coach}'s sitting on the edge of his desk with his arms folded.

[{coach}] "Yesterday. Half past ten," he says. "Twenty-three shirts on the wall. Twenty-two players."`), () => [
  [() => { const w = S.dyw; return w ? `"I was in ${w}. I should've asked."` : `"I didn't feel like it. I should've rung."`; }, { mgr: -3 }, 0, () => tf(`He breathes in through his nose. He nods, slowly, a few times.

[{coach}] "That costs you ${eur(dyFine(.3))}," he says. "The lie would have cost you more. Go and change."

At the door he says your name.

[{coach}] "Was it good, at least?" he says.

You say it was. He almost does something with his face.`), { do: () => { S.cash = Math.max(0, S.cash - dyFine(.3)); if ((S.dyn || 0) > 1) dyBench(1); }, why: 'You told him the truth' }],
  [`"My phone died. I overslept."`, {}, 0, () => tf(S.dyr ? `[{coach}] "Buy a clock," he says. "They're nine euros. They don't need charging."

By the afternoon there's one on your peg. It's shaped like a chicken. Nobody'll say who.` : `[{coach}] "Your phone was online at ten past eleven," he says.

He lets you stand there with that for a bit.

[{coach}] "${eur(dyFine(.5))}. And you sit on Saturday. Not because you weren't here," he says. "Because of that sentence."`), { do: () => { S.dyr = chance(.42 - ((S.dyn || 0) > 1 ? .3 : 0)) ? 1 : 0; if (S.dyr) bump('mgr', -3); else { bump('mgr', -9); S.cash = Math.max(0, S.cash - dyFine(.5)); dyBench(1); } }, why: () => S.dyr ? 'He bought it. Just' : 'He\'d looked up when you were last online' }],
  [`"It was family."`, {}, 0, () => tf(S.dyr ? `He stops. It's the one word in the building nobody argues with.

[{coach}] "Then you ring me," he says, a lot quieter. "At four in the morning, I don't care. You ring me."

He believes you. It sits in your stomach all day.` : `[{coach}] "I rang your mother," he says. "She was worried. We were on the phone for quite a while. She's a nice woman."

He looks at you.

[{coach}] "She's fine, by the way," he says. "Everybody's fine. ${eur(dyFine(.6))}, and you sit."`), { do: () => { S.dyr = chance((S.dyn || 0) > 1 ? .2 : .55) ? 1 : 0; if (S.dyr) { S.dyl = { d: dnow(), k: 'family' }; bump('mgr', -1); } else { bump('mgr', -11); S.cash = Math.max(0, S.cash - dyFine(.6)); dyBench(1); if (ch('mom')) msg('mom', 'Your boss rang me. Such a serious man. Why did he ask me if I\'m well? AM I WELL?'); } }, why: () => S.dyr ? 'You used the one word nobody argues with' : 'He\'d already rung your mother' }],
  [`Say nothing. Pick up your boots`, { mgr: -7, aura: 3 }, 0, () => tf(`You don't say anything. You look at a spot on the wall just next to his head.

[{coach}] "Good," he says after a while. "Then I don't have to either. You're with the kids till I say so."

You train with the under-nineteens. One of them asks if he can have a photo. In the middle of the session.`), { do: () => { dyBench((S.dyn || 0) > 1 ? 2 : 1); S.cash = Math.max(0, S.cash - dyFine(.4)); }, why: 'You gave him nothing' }]
]);
// He's got a picture, and it's got a date on it.
const dyPf = () => (S.kn || []).find(f => knPub(f) && f.dt && S.dyl && f.dt >= S.dyl.d - 1 && f.dt <= (S.dyl.b || S.dyl.d) + 1 && /spot|night|trip|date/.test(f.k));
SCF('dy_proof', { n: 'How\'s the stomach?', who: 'gaffer', bg: 'classroom', w: 'His office, the first morning back', c: () => !!S.dyl }, () => { const f = dyPf(), il = S.dyl?.k === 'ill'; return tf(`{coach} doesn't say good morning. ${f ? `He puts his phone down on the desk and turns it round with one finger.

It's you. *${f.t}.* The date's in the corner.` : `He's got a piece of paper in front of him with one line on it. You can read it upside down. *Rang four times. Not at home. Left soup.*`}

[{coach}] "${il ? S.dyl.w === 'fever' ? 'How\'s the temperature' : 'How\'s the stomach' : 'How\'s the family'}?" he says.`); }, () => [
  [`"Better. Thanks for asking."`, { aura: 5 }, 0, () => tf(`He looks at you. You look at him. Somewhere outside somebody's blowing up balls with a compressor.

[{coach}] "Good," he says. "Then you're fit enough to sit down. Two matches."`), { do: () => { bump('mgr', -10); dyBench(2); S.cash = Math.max(0, S.cash - dyFine(.7)); }, why: 'He turned the phone round and you smiled at it' }],
  [`"I lied. I wanted to go and I knew you'd say no."`, { mgr: -5 }, 0, () => tf(`[{coach}] "I would have," he says.

He takes the phone back and has another look at it himself.

[{coach}] "The fine goes to the kit room, they want a new coffee machine," he says. "And you sit on Saturday, because if you don't, there's four of them with a stomach next week. You understand that?"

You do, and that's the annoying thing about him.`), { do: () => { dyBench(1); S.cash = Math.max(0, S.cash - dyFine(.5)); if (chance(.6)) gsay(pl0(), 'who do we thank for the new coffee machine 👏👏'); }, why: 'You said it before he had to' }],
  [`"That's an old photo."`, {}, 0, () => tf(S.dyr ? `He holds it further away. He holds it closer. He's not good with phones, and today that's the best thing about him.

[{coach}] "Hm," he says. And after a while: "Get out."` : `[{coach}] "There's a clock on the wall behind you," he says. "In the photo. And a date. It's one of *those* clocks."

He gives you time to look at the clock.

[{coach}] "Three matches," he says. "One for being ill, one for not being ill, and one for the clock."`), { do: () => { S.dyr = chance(.16) ? 1 : 0; if (!S.dyr) { bump('mgr', -14); dyBench(3); S.cash = Math.max(0, S.cash - dyFine(1)); } }, why: () => S.dyr ? 'He held it further away' : 'There was a clock on the wall' }]
]);
SCF('dy_smell', { n: 'Breathe on me', who: '', bg: 'physio', w: 'The treatment room, half past nine' }, () => tf(`The physio's got your calf in both hands when he stops.

[Physio] "Breathe on me," he says.

"What?"

[Physio] "Breathe. On. Me."`), () => [
  [`Breathe on him`, { mgr: -1 }, 0, () => tf(`He shuts his eyes, like a man in a vineyard.

[Physio] "Four hours," he says. "And something with cherries in it."

He goes and gets the big bottle of water, and he stands there till it's empty.

[Physio] "I write *tight calf*," he says. "Once. You get one of these a year."`), { why: 'He wrote "tight calf"' }],
  [`"I had a mint."`, {}, 0, `[Physio] "You had a *packet* of mints," he says. "At nine in the morning. That's not a mint, that's a confession."

You do an hour on the bike with the window open. Every time you slow down he says "cherries".`, { do: () => bump('fit', 2) }],
  [`"I'm grown. Do the calf."`, { aura: 2, mgr: -3 }, 0, () => tf(`He does the calf. He does it with his elbow.

It's in {coach}'s notes by noon. Not what you did. What you said.`), { why: 'You told the physio to mind his own business' }]
]);
SCF('dy_late', { n: 'Three dots', who: 'gaffer', bg: 'classroom', w: 'After training, the analysis room' }, () => tf(`He's got a chart up. It's your sprints, eight weeks of them, a nice green line, and in it there are three red dots.

[{coach}] "I didn't put a name on it," {coach} says. "I just asked the analyst what they've got in common."

He clicks. Every dot has got a small moon next to it.

[{coach}] "So," he says. "Is it a phase or is it a person?"`), () => [
  [`"It's a phase. It's over."`, { mgr: 2 }, 0, `[{coach}] "I'll leave the chart up," he says. "In here. No name. We'll both know."

It's there every morning. The line stays green for nineteen days. It's the best nineteen days you've had, and you hate it.`, { do: () => { S.nls = []; bump('fit', 4); }, why: 'He left the chart up' }],
  [`"I score more after a night out. Look it up."`, {}, 0, () => tf(S.dyr ? `He looks it up. In front of you. It takes four minutes, and for all four he doesn't say anything.

[{coach}] "Hm," he says.

You're right. By about nought point three of a goal. He turns the screen off.

[{coach}] "I'm not putting that in the training plan," he says.` : `He looks it up. In front of you. It takes four minutes.

[{coach}] "It's the opposite," he says, and he turns the screen round so you can enjoy it as well.`), { do: () => { S.dyr = chance(.4) ? 1 : 0; bump('mgr', S.dyr ? 1 : -4); bump('aura', S.dyr ? 5 : -2); }, why: () => S.dyr ? 'You were right about the numbers' : 'He looked it up' }],
  [`"It's a person."`, { mor: 2 }, 0, `[{coach}] "Ah," he says. He sits down. He looks about ten years older and a lot nicer.

[{coach}] "Then tell the person," he says, "that I need you in bed by midnight, and I don't mind whose."`, { c: 1, why: 'You told him it was a person' }],
  [`"What I do at night's mine."`, { mgr: -6, aura: 4 }, 0, `[{coach}] "Yes," he says. "And who plays on Saturday is mine."

He puts the lights on. The chart's gone. So's your place.`, { do: () => dyBench(1), why: 'You said the night was yours. He said the team was his' }]
]);
// The hotel, the night before.
SCF('dy_curf', { n: 'Room 412', who: '', bg: 'hotel', w: 'The team hotel, ten to eleven' }, () => tf(`Curfew's in ten minutes. There's a man in a tracksuit on a chair at the end of the corridor, with a newspaper and no intention of reading it.

{room1} sticks his head round your door.

[{room1}] "There's a fire escape behind the ice machine," he says. "I'm not saying anything. I'm just telling you about the building."`), () => [
  [`Bed. Lights off. Phone in the other room`, { fit: 5, mgr: 1 }, 0, `You lie there and listen to the ice machine. At eleven the man in the tracksuit walks down the corridor and puts his ear against every door. You hear him smile at yours.`],
  [`Cards in his room till one`, { team: 4, fit: -3 }, 0, () => tf(`There are six of you on two beds, and the rules change every time somebody's losing. You're down four hundred euros and up one good friend.

[{room1}] "This is the best bit," {room1} says, dealing. "Nobody tells you. You think it's going to be the ninety minutes."`), { do: () => dyLate(1) }],
  [`The fire escape`, { aura: 4 }, 0, () => tf(S.dyr ? `Nine floors of metal stairs in trainers. The alley smells of fish. You walk round a city you've only ever seen through a bus window, and nobody knows you, and you eat something out of paper next to a river.

You're back at ten past two. The man in the tracksuit's asleep. You take the newspaper off his face and fold it.` : `Nine floors of metal stairs. At the bottom there's a door, and behind the door there's a man in a tracksuit with a second newspaper.

[Man in a tracksuit] "Everybody gets told about the ice machine," he says.`), { do: () => { S.dyr = chance(.6) ? 1 : 0; dyLate(S.dyr ? 2 : 0); if (S.dyr) { kn('night', 'You climbed out of the team hotel the night before a match', { w: ['n_room'], n: 2, r: .1, h: 40 }); bump('mor', 5); } else { bump('mgr', -8); dyBench(1); } }, why: () => S.dyr ? 'Nobody saw you go down the fire escape' : 'Everybody gets told about the ice machine' }]
]);
// Every morning: if you were missing yesterday, somebody has counted.
DAYH.push((d, q) => {
  const y = dyX(d - 1), here = !(typeof tripOn === 'function' && tripOn()); if (q) return; delete S.dyv; if (!here) return;
  if (S.dyl?.k && /ill|family|tired/.test(S.dyl.k) && !S.dyl.x && dyPf() && dyWork(dkind(d)) && d > (S.dyl.b || S.dyl.d)) { S.dyl.x = 1; bump('mgr', -2); S.q.push({ t: 'sc', id: 'dy_proof' }); return; }
  if (y === 'no' || S.dyno && dyWork(dkind(d)) && !dyX(d)) { delete S.dyno; if (!dyWork(dkind(d)) || dyX(d)) { S.dyno = 1; return; } S.dyn = (S.dyn || 0) + 1; S.q.push({ t: 'sc', id: 'dy_where' }); }
});
A.dymorn = v => {
  shut(); if (!canGo0()) return; if (v === 'go') { return A.tgr(); } snap({ k: 'day' }); S.dya = { a: dnow(), b: dnow() }; if (v === 'ask') startScene('dy_ask'); else if (v === 'sick') { startScene('dy_sick'); } else { dySet('no', dnow(), dnow()); toast('You turn over. The alarm goes off in another room, in another life.'); } save(); draw(1);
};
const canGo0 = () => { if (U.busy || !S || S.must) return 0; if (pend() >= 0) { toast('Somebody is waiting for your answer first.'); return 0; } return 1; };

// ---------- how the day looks ----------
const DYT = {
  after: () => { const m = S.sm[0], w = m?.w; return ['The night of the match', S.dma ? pick1('dya', ['The plane lands at ten past two. The whole row\'s asleep with its mouth open.', 'You\'re on a bus, then on a plane, then on another bus. Somebody\'s got crisps.', 'Home at three in the morning. The city\'s closed.']) : w > 0 ? pick1('dyw', ['You won. It\'s eleven at night and nobody\'s told you to go to bed.', 'Your phone\'s got four hundred messages on it, and all of them want to go somewhere.']) : w < 0 ? pick1('dyl', ['You lost. You could go home. You could also not go home.', 'Nobody\'s ringing. That\'s how you know the score.']) : 'A draw. Not enough to go out for, not bad enough to stay in for.']; },
  rec: () => ['Recovery', pick1('dyr', ['Bikes, a cold pool and a guy with strong thumbs. You\'re out by noon.', 'Twenty minutes in water with ice in it. After that, nothing.'])], off: () => ['A day off', pick1('dyo', ['No training. Nobody\'s expecting you anywhere.', 'The alarm\'s off. The whole day\'s yours.', 'Nothing in the diary, and the phone\'s charged.'])],
  train: () => ['Training day', pick1('dyt', ['Half past ten on the grass. After one, the day\'s yours.', 'Ball work, then the gym. You\'re done by one.'])], tac: () => ['Training day', tf(pick1('dyc', ['Set pieces and a screen. {coach} stops the tape eleven times. After one, you\'re free.', 'Eleven against eleven, and he keeps moving you two metres to the left. After one, you\'re free.']))],
  last: () => ['The day before', dyAway() ? 'A short session at eleven. The bus to the airport leaves at five, and then it\'s the hotel.' : 'A short session, then the list goes up. Curfew\'s at eleven.'], rehab: () => ['Treatment', 'Two hours on a table and forty minutes on a bike that goes nowhere.'], camp: () => ['With your country', tf(`Somebody else's pillow, somebody else's breakfast, and ${natAdj(S.p.nat)} flags on every door.`)],
  free: () => { const r = SLOTS.findIndex((s, j) => j >= S.s && s.t === 'ROLL'), n = nxF1(); return n ? ['No football', `The next match is ${dyWhen(dnum(n.d))}. Nobody's watching your legs.`] : ['Off season', r > -1 ? `First day back is ${dshort(dday(dueD(r)))}. Until then you belong to yourself.` : 'Until they ring, you belong to yourself.']; }, match: () => ['Match day', '']
};
// The same line all day long, a different one tomorrow.
const pick1 = (k, l) => l[(hsh(k + dnow()) >>> 3) % l.length];
const DYI = { after: 'moon', rec: 'plus', off: 'sun', train: 'ball', tac: 'ball', last: 'ball', rehab: 'plus', camp: 'pin', free: 'sun', match: 'ball' }, DYB = { after: ['street', 'car', 'bus'], rec: ['physio'], off: ['pent', 'street', 'court'], train: ['train', 'walk'], tac: ['train', 'classroom', 'walk'], last: ['tunnel', 'dressing'], rehab: ['physio'], camp: ['nation', 'hotel'], free: ['beach', 'pent', 'street'] };
function dayHero(W) {
  const d = dnow(), k = dkind(d), N = nxF1(), [h, t] = DYT[k](), T = typeof tripHero === 'function' && tripHero(), n = N ? dnum(N.d) - d : 0, op = N && tname(N.f.h === (N.f.nat ? S.p.nat : S.club) ? N.f.a : N.f.h), b = DYB[k] || ['street'];
  return W(T ? T.im : pic1(k === 'camp' ? 'nation' : b[(d >>> 0) % b.length]), `${fmtDate(today())}${T ? ', ' + esc(T.n) : ''}`, `<h1>${esc(T ? T.h : h)}</h1>`, `${esc(T ? T.t : t)}${N && k !== 'free' ? ` ${esc(cap1(op))} ${n < 1 ? 'today' : n === 1 ? 'tomorrow' : 'in ' + n + ' days'}.` : ''}`, `<button class="btn" data-a="go">Next day</button>${N ? `<button class="btn alt" data-a="tomatch">To the match</button>` : `<button class="btn alt" data-a="daygo" data-v="${dnow() + 7}">A week on</button>`}<button class="btn alt ico" data-a="time" aria-label="Skip further ahead">${ic('ff', 20)}</button>`);
}
// Seven days, and what's in them.
function dayStrip() {
  if (S.must || S.over) return ''; const PT = k => `<div class="dyp">${[0, 1, 2].map(p => dyCell(p, k)).join('')}</div>`; if (S.ps) return psFree() ? `<section class="sec dyw">${PT('free')}</section>` : ''; if (!S.dt) return ''; const d = dnow(), N = nextFixtures(3), mt = new Map(N.map(x => [dnum(x.d), x.f])), C = CAL().filter(o => o.st === 'yes' || o.st === 'ask'), tr = S.trip, k0 = dkind(d);
  const cell = x => { const f = mt.get(x), k = f ? 'match' : dkind(x), me = f && (f.nat ? S.p.nat : S.club), op = f && (f.h === me ? f.a : f.h), c = C.filter(o => o.d === x), T = tr && x >= tr.a && x <= tr.b, g = f ? crest(op, 24) : T ? ic('plane', 19) : c.some(o => o.st === 'yes') ? ic(CALK[c.find(o => o.st === 'yes').k]?.ic || 'clock', 19) : c.length ? '<u>?</u>' : dyWork(k) && !dyX(x) ? ic(k === 'rehab' || k === 'rec' ? 'plus' : 'ball', 17) : ic(k === 'camp' ? 'pin' : k === 'after' ? 'moon' : 'sun', 18); return `<button class="${x === d ? 'on ' : ''}${f ? 'dmt' : dyWork(k) && !dyX(x) && !T ? 'wk' : 'fr'}" data-a="dayx" data-v="${x}" aria-label="${esc(fmtDate(dday(x)))}${f ? ', ' + esc(tname(op)) : ''}"><small>${dyName(x).slice(0, 2)}</small><b>${dday(x).getUTCDate()}</b><i>${g}</i></button>`; };
  return `<section class="sec dyw"><div class="dyw-r">${Array.from({ length: 7 }, (_, i) => cell(d + i)).join('')}</div>${k0 === 'match' ? '' : PT(k0)}<button class="lk1" data-a="calp">Your calendar</button></section>`;
}
function dyCell(p, k) {
  const z = dyS(), at = dyPart(), o = calYes().find(x => x.p === p), T = typeof tripOn === 'function' && tripOn(), w = !T && p === 0 && dyWork(k), x = dyX(dnow()); let b = 'Free', t = ['Sleep in', 'What do you do?', 'What do you do?'][p], done = p < at;
  if (w) { b = k === 'rehab' ? 'Treatment' : k === 'rec' ? 'Recovery' : 'Training'; t = x === 'off' ? 'You\'ve got the day off' : x === 'sick' ? 'You\'re "ill"' : x === 'no' ? 'You\'re not there' : '10.30'; if (x) b = 'No training'; done = at > 0 && z.u > 0; } else if (k === 'after' && p < 2) { b = p ? 'The match' : 'Match day'; t = ''; done = 1; } else if (k === 'camp' && p < 2) { b = 'Camp'; t = 'With the team'; done = 0; }
  if (o && !done) { b = o.n; t = calLine(o); } else if (z.l[p]) { b = z.l[p]; t = 'Done'; done = 1; } else if (done && !w && !(k === 'after' && p < 2)) { b = 'Gone'; t = ''; } if (k === 'after' && p === 2 && S.dma) { b = 'On the way home'; t = ''; done = 1; }
  if (T && p === 2 && dnow() === T.b) { b = 'Flight home'; t = 'Back tonight'; done = 1; } if (!T && k === 'last' && p === 2 && dyAway() && !done && !o) { b = 'Team hotel'; t = 'Curfew at eleven'; } return `<button class="${done ? 'dn' : p === at ? 'nw1' : ''}" data-a="dypart" data-v="${p}" ${done && !(w && !z.u) ? 'disabled' : ''}><small>${PARTN[p]}</small><b>${esc(b)}</b>${t ? `<em>${esc(t)}</em>` : ''}</button>`;
}
A.dypart = v => {
  if (!canGo0()) return; const p = +v, k = dkind(), T = typeof tripOn === 'function' && tripOn(), o = calYes().find(x => x.p === p); if (o) return calSheet(o);
  if (!T && p === 0 && dyWork(k)) { const x = dyX(dnow()); if (x) return A.tray('out'); return sheet(k === 'rehab' ? 'Treatment' : 'Training', `<p>${esc(DYT[k]()[1])}</p><p class="mut sm" style="margin-top:8px">Your legs are at ${Math.round(S.p.fit)} of 100. If you do nothing here, you simply go.</p><div class="stack" style="margin-top:14px"><button class="btn wide" data-a="dymorn" data-v="go">Go in, and look around</button><button class="btn alt wide" data-a="dymorn" data-v="ask">Ask ${esc(sn(S.mgr.n))} for the day off</button><button class="btn alt wide" data-a="dymorn" data-v="sick">Ring in sick</button><button class="btn alt wide" data-a="dymorn" data-v="no">Just don't go</button></div>`); }
  if (!T && k === 'camp' && p < 2) return toast('You\'re with the team until dinner.'); if (!T && k === 'last' && p === 2 && dyAway()) { dyTo(2); dyUse(1, 'Team hotel'); snap({ k: 'day' }); startScene('dy_curf'); save(); return draw(1); } A.tray('out');
};
// One day, tapped on.
A.dayx = v => {
  const d = +v, n = dnow(), N = nextFixtures(4).find(x => dnum(x.d) === d), k = N ? 'match' : dkind(d), C = CAL().filter(o => o.d === d && /^(yes|ask)$/.test(o.st)), f = N?.f, me = f && (f.nat ? S.p.nat : S.club), op = f && (f.h === me ? f.a : f.h), tr = S.trip && d >= S.trip.a && d <= S.trip.b;
  sheet(fmtDate(dday(d)), `${f ? `<div class="fxr">${crest(op, 40)}<div class="grow"><b>${esc(cap1(tname(op)))}</b><div class="mut sm">${esc(f.name)}, ${esc(f.rd)}. ${f.neu ? 'Neutral ground' : f.h === me ? 'At home' : 'Away'}</div></div></div>` : `<p>${esc(tr && typeof tripDayT === 'function' ? tripDayT(d) : d === n ? DYT[k]()[1] : { rec: 'Recovery in the morning. The rest is yours.', off: 'No training. The day\'s yours.', train: 'Training at half past ten, free from one.', tac: 'Training at half past ten, free from one.', last: dyAway() ? 'A short session, then the plane and the team hotel.' : 'A short session, and an early night if you listen to anybody.', rehab: 'Treatment in the morning.', camp: 'You\'re with your country.', free: 'Nobody expects you anywhere.', after: DYT.after()[1] }[k] || '')}</p>${dyX(d) ? `<p class="mut sm" style="margin-top:6px">${{ off: 'He\'s given you this day off.', sick: 'You\'ve rung in sick.', no: 'You\'re not going to be there, and nobody knows yet.' }[dyX(d)]}</p>` : ''}`}${C.length ? `<div style="margin-top:14px">${C.map(calRow).join('')}</div>` : ''}${typeof dayxH === 'function' ? dayxH(d) : ''}${d > n ? `<button class="btn alt wide" style="margin-top:14px" data-a="daygo" data-v="${d}">${ic('ff', 19)}Move on to this day</button>` : ''}`);
};
const calRow = o => `<button class="nw${o.st === 'ask' ? ' hot2' : ''}" data-a="calo" data-v="${o.i}"><span class="nw-i">${o.w && ch(o.w) ? cav(ch(o.w)) : ic(CALK[o.k]?.ic || 'clock', 21)}</span><span class="grow"><b>${esc(o.n)}</b><small>${esc(calWhen(o))}${o.st === 'ask' ? '. They\'re waiting for an answer' : ''}</small></span>${ic('fwd', 18)}</button>`;
// The next six weeks on one page.
A.calp = () => {
  const n = dnow(), L = [], N = nextFixtures(12).filter(x => dnum(x.d) - n < 45); N.forEach(x => { const f = x.f, me = f.nat ? S.p.nat : S.club, op = f.h === me ? f.a : f.h; L.push([dnum(x.d), 1, `<div class="nw flat"><span class="nw-i">${crest(op, 34)}</span><span class="grow"><b>${esc(cap1(tname(op)))}</b><small>${esc(f.name)}. ${f.neu ? 'Neutral ground' : f.h === me ? 'At home' : 'Away'}</small></span></div>`]); });
  CAL().filter(o => o.d >= n && /^(yes|ask)$/.test(o.st)).forEach(o => L.push([o.d, 2, calRow(o)])); if (typeof calMore === 'function') calMore(n, 45).forEach(x => L.push(x)); L.sort((a, b) => a[0] - b[0] || a[1] - b[1]); let y = 0;
  sheet('Your calendar', L.length ? L.map(([d, , h]) => { const s = d !== y ? `<h3 class="caldy">${d === n ? 'Today' : d === n + 1 ? 'Tomorrow' : esc(fmtDate(dday(d)))}</h3>` : ''; y = d; return s + h; }).join('') : '<p class="mut">Nothing in it. It won\'t stay that way.</p>');
};
// The rows on the home screen: what's on today, and who wants an answer.
NOWS.push(() => { if (!dOn() && !S?.ps) return; const o = calDue(); return o && { p: 96, hot: 1, img: o.w && ch(o.w) ? cav(ch(o.w)) : '', i: CALK[o.k]?.ic || 'clock', h: o.n, t: `${calWhen(o)}, ${calLine(o)}`, a: 'calo', v: o.i }; });
NOWS.push(() => { if (!S || S.over) return; const n = dnow(), l = CAL().filter(o => o.st === 'ask' && o.d >= n).slice(0, 2); return l.map((o, i) => ({ p: 52 - i, img: o.w && ch(o.w) ? cav(ch(o.w)) : '', i: CALK[o.k]?.ic || 'mail', h: o.n, t: `${calWhen(o)}. They're waiting for an answer.`, a: 'calo', v: o.i })); });
