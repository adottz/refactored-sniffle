// Road to GOAT: the summer. Five weeks before the first match: leaving home, signing, first training, a tour, four friendlies, the list.
// S.ps = { k: 'first'|'next', l: [steps], i: where you are, d: days until matchday one, to: tour city }. A step is a scene, a free day or a friendly.

// ---------- people who are not in your phone yet ----------
const NPS = {
  dir: ['Sporting director', 'm', ['co1', 'co3', 'co2']], host: ['Rents out one room', 'f', ['mo1', 'mo4', 'mo2', 'mo3']], room: ['Your room-mate', 'm', ['y2', 'y5', 'y1', 'y8', 'y6', 'y3', 'y10', 'y4', 'y11', 'y7']], old: ['From the block', 'm', ['g3', 'g8', 'g1']],
  barber: ['Barber', 'm', ['g2', 'g8', 'g1']], cafe: ['Runs the corner café', 'f', ['f12', 'f3', 'f1']], teach: ['Language teacher', 'f', ['f11', 'f7', 'f4']], drive: ['Driving instructor', 'm', ['co2', 'co4', 'da2']], prod: ['Producer', 'm', ['g7', 'g5']], dogs: ['Runs the shelter', 'f', ['f5', 'f13', 'f10']], box: ['Boxing trainer', 'm', ['da2', 'co4', 'co3']], nurse: ['Nurse on the children’s ward', 'f', ['f9', 'f7', 'f2']], market: ['Fish and vegetables, row C', 'f', ['mo4', 'mo1', 'mo3', 'mo2']], ground: ['Head groundsman', 'm', ['co4', 'da2', 'co2']], priest: ['Keeps the door open', 'f', ['mo2', 'mo3', 'mo1', 'mo4']], kids: ['Coaches the under-nines', 'm', ['g9', 'g6', 'g4']], uncle: ['Runs the court', 'm', ['g1', 'g4', 'g6']]
};
function npc(k) {
  const N = S.npc = S.npc || {}; if (N[k]) return N[k]; const [r, g, ps] = NPS[k], u = used(), nt = /^(old|uncle|lend|r_far)$/.test(k) ? prof().her || S.p.nat : k === 'room' ? pick(['ESP', 'SEN', 'ARG', 'NOR', 'GHA', 'CRO', 'BRA', 'FRA'].filter(n => n !== S.p.nat)) : LGNAT[lgOf(S.club)] || 'ENG', nm = /^(old|uncle|lend|room|r_far)$/.test(k) ? NAT[nt].nm : DATA.lgNames[lgOf(S.club)] || 'en'; let n = '';
  for (let i = 0; i < 40; i++) { n = nmNew(nm, prof().her, g); const f = nzz(n.split(' ')[0]); if (!squadOf(S.club).some(p => nzz(p.n).split(' ').includes(f)) && !S.chat.some(c => nzz(c.n.split(' ')[0]) === f) && !Object.values(N).some(x => nzz(x.n.split(' ')[0]) === f) && f !== nzz(first())) break; }
  const pic = natLook(ps.find(p => !u.has(p) && HAVE.has(p)) || ps[0], nt, n); return N[k] = { n, r, pic, nat: nt };
}
const np1 = k => npc(k).n.split(' ')[0];
// Somebody you met often enough gives you their number.
function joinN(k, d, tr = 56) { const id = 'n_' + k; if (ch(id)) return ch(id); const x = npc(k); BUF.off = 1; addChar({ id, n: x.n, role: x.r, d: d + ' An adult.', pic: x.pic, tr, at: S.y * 100 + S.s }); BUF.off = 0; return ch(id); }

// ---------- words that change with your life ----------
const bfN = () => bfC().n.split(' ')[0], bfP = k => (c => { const f = FCE(picOf(c))?.[0] !== 'm'; return f ? { s: 'she', S: 'She', o: 'her', p: 'her', P: 'Her' }[k] : { s: 'he', S: 'He', o: 'him', p: 'his', P: 'His' }[k]; })(bfC());
const nearT = () => { const h = HMX(), c = homeOf(CT()); return !!(h.to && c && h.to === c.to) || nzz(homeName()).includes(nzz(CT())); }, far = () => !nearT();
const TK = {
  club: () => S.club, first, last, home: homeName, nick: homeNick, city: CT, nb: NB, wk: WK, num: () => S.p.num, pal: () => sn(S.pals[0]), pal2: () => sn(S.pals[1]), pal3: () => sn(S.pals[2]), coach: () => sn(S.mgr.n), bf: bfN, bfs: () => bfP('s'), Bfs: () => bfP('S'), bfo: () => bfP('o'), bfp: () => bfP('p'), Bfp: () => bfP('P'),
  food: () => HRX().food, mus: () => HRX().mus, dear: () => HRX().dear, st: () => HMX().st, snd: () => HMX().sd, crt: () => HMX().ct, way: () => HMX().tr, kit: () => S.kmn || (S.kmn = KITMAN()), dir: () => npc('dir').n, host: () => npc('host').n, host1: () => np1('host'), room: () => np1('room'), old: () => np1('old'),
  f1: () => crF(0), f2: () => crF(1), f3: () => crF(2), f1s: () => prn(cr1(0), 's'), f1o: () => prn(cr1(0), 'o'), f1p: () => prn(cr1(0), 'p'), f1x: () => prn(cr1(0), 's') === 'she' ? 'herself' : 'himself', f2s: () => prn(cr1(1) || cr1(0), 's'), f2o: () => prn(cr1(1) || cr1(0), 'o'), f2p: () => prn(cr1(1) || cr1(0), 'p'), crew: () => listy(crewL().map(c => c.n.split(' ')[0])) || bfN(), crewn: () => NWDS[crewN() + 1] || 'two',
  tour: () => TOURS[S.ps?.to]?.n || CT(), stad: () => TOURS[S.ps?.to]?.s || 'the ground', wage: () => money(S.con.w * 1e3), to: () => S.con.to, agent: () => ch('agent') ? nm1('agent') : 'You', agr: () => ({ dad: 'dad', mom: 'mother' })[prof().agr] || prof().agr || 'uncle', lang: () => DIALECT[lgOf(S.club)] || 'the language', idol: () => prof().idol?.[0] || 'nobody in particular', pos: () => POSN[S.p.pos].toLowerCase(), age, thing: () => S.things?.[0]?.n.replace(/^(A|The) /, m => m.toLowerCase()) || 'your old boots', par: () => S.loan?.from || prof().par || 'your own club', alt: () => altNum(), own: () => (p => p ? sn(p.n) : 'somebody')(numOwner()), riv: () => (r => r ? sn(r.n) : 'the other one')(depth().riv)
};
// "Lucas's come out" is right on paper and wrong in the mouth: a name that ends in s gets the whole verb.
const NMP = 'been|come|gone|got|done|had|seen|taken|put|made|said|told|found|started|stopped|won|given|sent|brought|bought|rung|heard|asked|turned|moved|changed|looked|called|posted|tagged|eaten|fallen|sat|stood|let|lent|paid|peeled|kept|drawn|worked|decided|noticed|agreed|signed|scored|played|trained|slept|grown|become|begun|laid|led|met|caught|held|thought|spent|hung|ordered|parked', NMQ = 'left|written|read|known|broken|worn|fixed|packed|opened|closed|shut|cut|set|run|lost|hidden|forgotten|cooked|spelled|bet', NMG = 'laughing|standing|sitting|talking|looking|waiting|holding|going|coming|walking|eating|drinking|sleeping|asking|smiling|shouting|crying|singing|wearing|saying|trying|getting|doing|having|leaning|lying|staring|calling|ringing|texting|breathing|filming|stretching|counting|carrying|pulling|pushing|watching|showing|telling|taking|making|leaving|moving|putting|chewing|peeling|nodding|grinning|whistling|staying|sorting|folding|pointing|tapping|scrolling|typing|dancing|smoking|not|still|here|there|in|on|at|up|down|out|asleep|awake|ready|gone|alone|the one|the only|the first|the last|a|an', NMW = 'running|playing|reading|writing|driving|cooking|cutting|working|living|fighting|losing|winning|right|wrong|late|early|quiet';
const NMR = (() => { const A = "\\b([A-ZÀ-Ž][\\wÀ-ž]*[sxz])['’]s ((?:(?:just|already|never|always|only|even|finally|actually) )?", Z = "\\b(?!['’])", N = "(?= (?:his|her|the|an?|it|them|up|down|out|off|on|in|to|you|your|me|my|that|this|nobody|somebody|everything|one|two|three|all|with|from|for|both|some|about|again|and|at|by)\\b|[.,;:!?])"; return [new RegExp(`${A}(?:(?:${NMP})${Z}|(?:${NMQ})${N}))`, 'g'), new RegExp(`${A}(?:(?:${NMG})${Z}|(?:${NMW})${N}))`, 'g')]; })();
const nmS = t => /[sxz]['’]s /.test(t) ? t.replace(NMR[0], '$1 has $2').replace(NMR[1], '$1 is $2') : t;
const tf = s => { const t = typeof s === 'function' ? s() : s; return typeof t === 'string' ? nmS(t.replace(/\{(\w+)\}/g, (m, k, at) => TK[k] ? (/(^|[.!?]\s+|\n|\] "|^")$/.test(t.slice(Math.max(0, at - 4), at)) && !/^bf/.test(k) ? cap1 : String)(TK[k]()) : TK[k[0].toLowerCase() + k.slice(1)] ? cap1(TK[k[0].toLowerCase() + k.slice(1)]()) : m)) : t; };

// ---------- writing scenes short ----------
// SCN(id, { n title, who, bg, w when, c when it can happen, ch label }, text, answers). Answer: [label, effects, trust, result, extra].
// Result: text, or [text, more answers], or { mini: [game, options], w: result, l: result }. Extra: do, why, fact, msg, post, news, tw, grp, roll, att, lk, bg.
const PSC = new Map(), optsN = l => l.map(([lab, f, tr, r, x]) => [() => tf(lab), f, tr, nodeN(r, x), x?.lk, x?.rx]);
function nodeN(r, x = {}) {
  if (r?.mini) return { mini: [r.mini[0], () => ({ ...(typeof r.mini[1] === 'function' ? r.mini[1]() : r.mini[1]) })], w: nodeN(r.w, { ...x, ...r.wx }), l: nodeN(r.l, { ...x, ...r.lx }) }; const z = () => val(r), o = { t: () => { const y = z(); return tf(Array.isArray(y) ? y[0] : y); } }; if (Array.isArray(r)) o.o = optsN(r[1]); else if (typeof r === 'function') { let L = null, K = null; Object.defineProperty(o, 'o', { get() { const y = z(); if (!Array.isArray(y)) return undefined; if (K !== y[1]) { K = y[1]; L = optsN(K); } return L; } }); }
  const { do: d, why, roll, att, bg, w, rm, fl: f1, end, inj, rx, ...y } = x; if (d) o.do = d; if (f1) o.fl = f1; if (end) o.end = end; if (inj) o.inj = inj; if (why) o.why = why; if (roll) o.roll = roll; if (att) o.att = att; if (bg) o.bg = bg; if (rm) o.rm = rm; if (Object.keys(y).some(k => k !== 'lk')) o.x = { ...y, fact: y.fact && (() => tf(y.fact)) }; return o;
}
function SCN(id, m, t, o) { PSC.set(id, { id, any: 1, ...m, w: () => tf(m.w), t: () => tf(t), o: optsN(o) }); }

// ---------- the club's summer ----------
const TOURS = {
  nyc: { n: 'New York', s: 'Yankee Stadium', c: ['New York City FC', 'New York Red Bulls'] }, mia: { n: 'Miami', s: 'the stadium in Miami Gardens', c: ['Inter Miami', 'Orlando City'] }, lax: { n: 'Los Angeles', s: 'the Rose Bowl', c: ['LA Galaxy', 'LAFC', 'San Diego FC'] }, chi: { n: 'Chicago', s: 'Soldier Field', c: ['Chicago Fire', 'Columbus Crew'] }, hou: { n: 'Houston', s: 'the dome in Houston', c: ['Houston Dynamo', 'FC Dallas', 'Austin FC'] }, atl: { n: 'Atlanta', s: 'the big roof in Atlanta', c: ['Atlanta United', 'Charlotte FC'] }, tor: { n: 'Toronto', s: 'the ground by the lake', c: ['Toronto FC', 'CF Montréal'] },
  alp: { n: 'Tyrol', s: 'the village ground in the valley', c: ['Red Bull Salzburg', 'Sturm Graz', 'LASK'] },
  lon: { n: 'London', s: 'Craven Cottage', c: ['Fulham', 'Brentford', 'Crystal Palace'] }, man: { n: 'Manchester', s: 'a full ground in the rain', c: ['Everton', 'Leeds United', 'Aston Villa'] }, par: { n: 'Paris', s: 'the Stade Jean-Bouin', c: ['Paris FC', 'Lens', 'Lille'] }, ams: { n: 'Amsterdam', s: 'the Olympic Stadium', c: ['FC Utrecht', 'AZ', 'Club Brugge'] }, ber: { n: 'Berlin', s: 'the Olympiastadion', c: ['Union Berlin', 'RB Leipzig'] }, mad: { n: 'Madrid', s: 'the Metropolitano', c: ['Getafe', 'Rayo Vallecano', 'Real Betis'] }, lis: { n: 'Lisbon', s: 'the Restelo, above the river', c: ['Sporting CP', 'Benfica', 'Braga'] }, rom: { n: 'Rome', s: 'the Olimpico', c: ['Lazio', 'AS Roma', 'Fiorentina'] }, ist: { n: 'Istanbul', s: 'the Olympic stadium', c: ['Beşiktaş', 'Galatasaray', 'Trabzonspor'] },
  rio: { n: 'Rio de Janeiro', s: 'the Maracanã', c: ['Flamengo', 'Fluminense', 'Vasco da Gama'] }, bue: { n: 'Buenos Aires', s: 'the old ground in Avellaneda', c: ['Racing Club', 'Independiente', 'San Lorenzo'] }, bog: { n: 'Bogotá', s: 'El Campín', c: ['Atlético Nacional', 'Junior', 'LDU Quito'] }, sdq: { n: 'Santo Domingo', s: 'the Olympic stadium in Santo Domingo', c: [] }, mex: { n: 'Mexico City', s: 'the Azteca', c: ['Cruz Azul', 'Pumas UNAM', 'Club América'] },
  lag: { n: 'Lagos', s: 'the National Stadium in Surulere', c: [] }, dak: { n: 'Dakar', s: 'the new stadium in Diamniadio', c: [] }, cas: { n: 'Casablanca', s: 'the Mohammed V', c: [] }, cai: { n: 'Cairo', s: 'Cairo International', c: [] }, jnb: { n: 'Johannesburg', s: 'the big clay pot in Soweto', c: [] }, ryd: { n: 'Riyadh', s: 'the arena in Riyadh', c: ['Al-Hilal', 'Al-Nassr', 'Al-Shabab'] }, tok: { n: 'Tokyo', s: 'the National Stadium', c: ['Kawasaki Frontale', 'Vissel Kobe', 'Kashima Antlers'] }, syd: { n: 'Sydney', s: 'the stadium at Olympic Park', c: ['Melbourne City'] }
};
const cityKey = () => homeOf(CT())?.to || '', bigC = () => R(S.club) > 79.5;
function oppFor(lo, hi, not) { const me = lgOf(S.club), l = Object.keys(CLUB).filter(c => c !== S.club && !not.includes(c) && lgOf(c) !== me && R(c) >= lo && R(c) <= hi); return l.length ? pick(l) : pick(Object.keys(CLUB).filter(c => c !== S.club && !not.includes(c))); }
function psStart(k) {
  const P = prof(), me = R(S.club), used1 = [], op = (l, lo, hi) => { const z = (l || []).filter(c => CLUB[c] && c !== S.club && !used1.includes(c)), c = z.length ? pick(z) : oppFor(lo, hi, used1); used1.push(c); return c; }, fr = (d, f) => ({ d, fr: f }), sc = (d, id) => ({ d, sc: id }), free = (d, x = {}) => ({ d, free: 1, ...x });
  const cand = !bigC() && /UEFA|AFC/.test(CLUB[S.club].conf) ? ['alp'] : ['nyc', 'lax', 'mia', 'chi', 'tok', 'syd', 'hou', 'mex'].filter(t => t !== cityKey()), hk = HMX().to, to = k === 'first' && hk && hk !== cityKey() ? hk : pick(cand), T = TOURS[to], near = to === hk && hk !== cityKey(), hm = near && TOWNS.test(nzz(HMX().w?.[0] || '')), loc = ['Village XI', 'Farmers’ XI', 'Waiters’ XI'];
  const sel = '#' + T.n + ' Select'; let l;
  if (k === 'first') {
    const s = P.sit || 'signing', star = s === 'signing' && (S.fame > 45), app = [23, 45], half = [45, 90];
    l = [sc(35, 'p_open'), sc(35, 'p_last'), s === 'trial' ? sc(33, 'p_trial') : sc(33, 'p_deal'), ...(star ? [sc(33, 'p_show')] : []), sc(33, 'p_num'), sc(32, s === 'comeback' ? 'p_knee' : 'p_first'), sc(31, 'p_house'), free(30), ...(age() < 24 && S.fame < 55 ? [sc(29, 'cr_teo')] : []), sc(28, 'p_elev'), ...(S.y === 2026 ? [sc(27, 'p_final')] : []), sc(25, 'p_plane'), fr(23, { o: '#' + pick(loc), stad: 'a pitch with cows behind one goal', neu: 1, mn: half, n: 1 }), sc(21, hm ? 'p_homec' : to === 'alp' ? 'p_camp' : 'p_tour'), ...(hm && P.li?.includes('street') ? [sc(21, 'p_block')] : []), fr(20, { o: T.c.length ? op(T.c) : sel, stad: T.s[0].toUpperCase() + T.s.slice(1), neu: 1, mn: s === 'trial' ? [60, 90] : [0, 62], n: 2 }), free(19, { tour: 1 }), sc(16, 'p_press'), fr(14, { o: op(null, clamp(me - 3, 70, 87), clamp(me + 6, 76, 95)), stad: '', neu: 1, mn: [64, 90], n: 3 }), free(12), sc(11, 'p_cut'), free(9), fr(7, { o: op(null, me - 9, me - 2), h: 1, mn: [0, 60], n: 4 }), free(5), sc(3, '@list'), sc(1, 'p_eve')];
  } else {
    const v = (S.y - YEAR0) % 4; l = [sc(30, 'h_back' + v % 3), free(29), fr(24, { o: T.c.length && chance(.6) ? op(T.c) : op(null, me - 12, me - 4), stad: T.c.length ? T.s[0].toUpperCase() + T.s.slice(1) : '', neu: 1, mn: [0, 45], n: 1 }), free(16), fr(9, { o: op(null, me - 5, me + 5), h: 1, mn: [0, 72], n: 2 }), free(4)];
  }
  delete S.dt; S.dy = null; S.ps = { k, i: 0, d: l[0].d, l, to: k === 'first' ? to : T.c.length ? to : '', hm: hm ? 1 : undefined, nr: near && !hm ? 1 : undefined }; S.sm = [];
  // A number you asked for during the season is yours now, if nobody else wears it.
  const nw = S.lv?.num; if (k !== 'first' && nw) { delete S.lv.num; if (nw !== S.p.num && !squadOf(S.club).some(p => p.num === nw)) { const w = S.p.num; setNum(nw); fact(`You changed your number from ${w} to ${nw}, as it was written on the wall`); gsay(S.pals[0], `${kn0()} has ironed a ${nw} on ${last()}. the wall does not forget`); post('dressing', `#${nw}`); } }
}
// Transfers in the middle of summer keep the calendar and change the shirt.
const psFx = st => { const f = st.fr; let o = f.o; if (o === S.club) o = f.o = oppFor(R(S.club) - 8, R(S.club), []); return { comp: 'F', name: 'Preseason', rd: ['First', 'Second', 'Third', 'Last'][Math.min(3, f.n - 1)] + ' friendly', h: f.h || f.neu ? S.club : o, a: f.h || f.neu ? o : S.club, neu: f.neu ? 1 : 0, stad: f.stad || undefined, mn: psMins(f.mn) }; };
// Minutes in July are handed out by the coach: do well and you stay on, or start.
const psMins = m => { const q = S.rel.mgr; return m[0] && q > 63 ? [Math.max(0, m[0] - 20), m[1]] : !m[0] && q > 60 ? [0, Math.min(90, m[1] + 14)] : !m[0] && q < 40 ? [46, 90] : m; };
const psFixtures = n => S.ps.l.slice(S.ps.i).filter(s => s.fr).slice(0, n).map(s => { const d = slotDate(0); d.setUTCDate(d.getUTCDate() - s.d); return { i: -1, f: psFx(s), d }; });
const psFree = () => !!S?.ps?.l[S.ps.i]?.free && S.ps.at === S.ps.i, onTour = () => psFree() && !!S.ps.l[S.ps.i].tour;
function psNext() {
  const P = S.ps, st = P.l[P.i]; if (!st) { psEnd(); return S.q.length ? { t: 'scene' } : null; } if (P.d !== st.d) { const n = P.d - st.d; P.d = st.d; if (n > 0) S.p.fit = clamp(S.p.fit + n * 4, 10, 100); if (bday()) return { t: 'scene' }; } P.at = P.i;
  if (st.sc === 'p_open' && aiOn() && !P.noai) return { t: 'live' };
  if (st.sc) { P.i++; if (/^p_(first|knee)$/.test(st.sc) && prof().sit !== 'trial') official(); const id = st.sc === '@list' ? psJudge() : st.sc === 'p_house' && LV().pick ? 'p_movein' : st.sc; S.q.push({ t: 'sc', id }); return { t: 'scene' }; } if (st.fr) return { t: 'match', fx: psFx(st) }; if (!st.hi) { st.hi = 1; psMail(P.i); } return { t: 'idle', free: 1 };
}
function psDone(M) { const P = S.ps; P.i++; S.fx = null; if (M.s.min) { P.n = (P.n || 0) + 1; bump('mgr', clamp((M.r - 6.5) * 2.6, -3, 5)); } }
// What five weeks add up to: the coach looks at training, the friendlies and who else plays there.
function psJudge() {
  const P = S.ps, z = P.ss || zst(), avg = z.ap ? z.rs / z.ap : 6.6, gap = ovr() - need(R(S.club)), v = gap * .5 + (avg - 6.75) * 5 + (S.rel.mgr - 50) * .13, s = prof().sit; P.v = +v.toFixed(1);
  if (s === 'trial') return v > -4.2 ? 'p_yes' : 'p_no'; if (v < -5.5 && age() < 24 && !S.loan) return 'p_loan'; P.up = v > 1.5 && S.con.role !== 'Star' ? { Prospect: 'Rotation', Rotation: 'Starter', Starter: 'Star' }[S.con.role] : ''; if (P.up) S.con.role = P.up; return 'p_list';
}
function psEnd() {
  const P = S.ps, z = P.ss; S.ps = null; S.dt = SLN(0) - Math.max(0, P.d - 1); delete S.dm; S.dy = null; S.psr = { y: S.y, n: S.sm.length, g: z?.g || 0, a: z?.a || 0, r: z?.ap ? +(z.rs / z.ap).toFixed(1) : 0, sm: S.sm.slice(0, 4) }; S.sm = []; S.p.fit = Math.max(S.p.fit, 88); S.arcT = 0;
  if (P.k === 'first') fact(`Your first summer at ${S.club}: ${S.psr.n} friendlies, ${S.psr.g} goals${P.to ? `, a trip to ${TOURS[P.to].n}` : ''}`);
}
// Texts that arrive on free days, so the summer has other voices in it.
function psMail(i) {
  const b = bfC(), P = S.ps, f = P.k === 'first', n = P.l.slice(0, i + 1).filter(s => s.free).length; if (f) {
    if (n === 1) { msg(b.id, tf('so what is it like. do they have normal toilets')); msg('mom', tf('Did you find the shop with the good bread? Somebody at church says there is always one.').replace(/Somebody at church/, prof().li?.includes('faith') ? 'Somebody at church' : 'The neighbour')); }
    if (n === 2) { gsay(S.pals[1], 'free day. nobody get a tattoo'); msg('gaffer', 'Recovery at 10. After that the day is yours. Sleep.'); }
    if (n === 3) { msg('mom', 'You looked thin on the television. The television does not lie.'); chirp('Matchday Marta', 'martamatchday', tf('watched the friendly for {last} only. saw enough. sign me up')); } if (n === 4) { msg(b.id, tf('they were talking about you at {crt}. some kid is wearing your number. it is drawn on with a pen')); } if (n === 5) { gsay(S.pals[2], 'list goes up in two days. I have slept zero hours'); }
  } else if (n === 1) { gsay(S.pals[0], 'who else ate their whole body weight this summer'); msg('mom', 'New season, new socks. I have sent you socks.'); }
}
// The day the club tells the world.
function official() {
  if (S.ofc) return; S.ofc = 1; const s = prof().sit, n = S.p.num; chirp('Transfer Radar', 'radar', { academy: `${S.p.n} moves up from the academy to the first team at ${S.club}. Number ${n}.`, trial: `OFFICIAL: ${S.club} hand a contract to trialist ${S.p.n}. Number ${n}.`, loan: `OFFICIAL: ${S.p.n} joins ${S.club} on loan from ${S.loan?.from || 'abroad'}. Number ${n}.`, comeback: `${S.p.n} is back in training at ${S.club}. Eleven months.` }[s] || `OFFICIAL: ${S.p.n} signs for ${S.club}. Number ${n}.`);
  post('goal', s === 'comeback' ? 'Hello again.' : `New chapter. ${S.club}. #${n}`); gsay(S.pals[1], s === 'comeback' ? `look who is walking` : `everyone be nice to the new number ${n}`); gsay(S.pals[2], s === 'comeback' ? 'I put your peg back. nobody touched it. ok I touched it once' : 'the chair is waiting in the hotel. non negotiable');
  paper(s === 'comeback' ? `${last()} is back` : `${last()} gets the ${n} shirt`, `${s === 'loan' ? `${S.p.n} arrives on loan for ${seasonName()}.` : s === 'comeback' ? `${S.p.n} trained with the ball yesterday for the first time in eleven months.` : `${S.club} have handed ${S.p.n} a first-team number for ${seasonName()}.`} The club call it a long-term project. ${last()} looks in more of a hurry than that.`); msg('mom', s === 'comeback' ? 'How is the knee. Do not say fine. Say a number from one to ten.' : 'I saw the photo with the shirt. I am not crying, you are crying. Eat something.'); if (ch('love')) msg('love', `number ${n} huh. ok superstar. don't forget who used to beat you at penalties`);
}
// Claude writes the first minute of the film out of your biography.
function openLive() { tellLive('', null, 'open').then(() => { if (S?.ps) { S.ps.i++; S.ps.at = -1; } save(); draw(1); }).catch(e => { if (e?.code === 'gone' || !S?.ps) return; fail(e); S.ps.noai = 1; go(); }); }
A.psgo = () => { if (CN) cineClose(1); A.go(); };
A.go = () => { if (S?.ps && psFree() && pend() < 0 && !S.q.length) { S.ps.i++; } go(); };

// ---------- shirt numbers ----------
const numOwner = () => squadOf(S.club).find(p => p.num === S.p.num), altNum = () => { const u = new Set(squadOf(S.club).map(p => p.num)), n = S.ps?.n0 || S.p.num; return [n + 20, n + 30, n + 40, n + 50, 47, 39, 28].find(x => x < 100 && !u.has(x)) || [...Array(97)].map((_, i) => i + 2).find(x => !u.has(x)); }, setNum = n => { S.ps.n0 = S.ps.n0 || S.p.num; S.p.num = n; };
const onBack = () => S.p.sh || last();
// What Claude should know about you before it writes a line.
function profF() {
  const P = S.prof, L = S.lv || {}, A1 = adult(), ok = x => x && (A1 || !NOT18.test(x)); if (!P) return undefined; return { nickname: S.nick || undefined, heritage: P.her && NAT[P.her] ? NAT[P.her].n : undefined, birthday: S.p.bd && bdWords(S.p.bd), height_cm: S.p.h, foot: P.two ? 'both' : S.p.foot, academy: P.ac, how_they_came: SITS[P.sit]?.[0], contracts_done_by: P.agk === 'self' && !ch('agent') ? 'nobody, the player does it alone' : P.agk === 'fam' ? 'family: ' + P.agr : 'an agent', character: (P.tr || []).map(k => TRT[k][0]), life: (P.li || []).filter(k => A1 || !LFE[k][2]).map(k => LFE[k][0]), plays_like: P.idol?.length ? P.idol : undefined, what_they_want_most: ok(P.dream) ? P.dream : undefined, how_the_player_wants_this_story_told: (P.wish || '').split('\n').filter(ok).join('\n') || undefined, always_with_them: (S.things || []).map(t => t.n), promise: S.vow && { goal: 'the first goal is for ', home: 'comes home on free days, promised to ', room: 'a room in the first own place, promised to ' }[S.vow.k] + (S.chat.find(c => c.id === S.vow.w)?.n || 'an old friend'), lives: LIVEIN[L.home], speaks_the_local_language: L.lang === undefined ? undefined : ['no', 'a few words', 'a little', 'enough', 'well', 'like a local'][Math.min(5, L.lang)], driving_licence: L.lic ? 'yes' : undefined, dog: L.dog || undefined };
}
const daysW = n => n <= 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`;
function psNote() {
  const P = S.ps, l = P.l.slice(P.i), f = l.find(s => s.fr), x = f && psFx(f), o = x && tname(x.h === S.club ? x.a : x.h); if (P.k === 'first' && P.i < 2) return `${homeName()}. Five weeks until the first match.`; const n = l.find(s => s.d < P.d) || l[0], w = !psFree() && n ? '' : ''; return `${w}${f ? `${x.rd} ${daysW(P.d - f.d)}, against ${o}. ` : ''}The season starts ${daysW(P.d)}.`;
}
// The day itself. Eighteen opens the grown-up side of the story.
function birthday(n) {
  const b = bfC(); startScene(n === 18 ? 'b_18' : 'b_any'); msg('mom', n === 18 ? 'EIGHTEEN. I have the photo with the bucket on your head and I am ready to use it.' : `Happy birthday. ${n}. I remember the weather.`); if (b.id !== 'mom') msg(b.id, n === 18 ? 'legally a grown up. legally. I want to stress the word legally' : `${n}!! you are officially old. how is your back`); gsay(S.pals[0], `birthday in the building. ${n}. bring the cake INSIDE before kit man sees it`); fact(n === 18 ? 'Turned 18' : ''); if (n === 18) S.b18 = 1;
}
// Finds somebody from your world outside football by the name they speak under.
function npcAt(n) { const z = nzz(n || ''); if (!z) return null; return Object.values(S?.npc || {}).find(p => { const l = nzz(p.n); return l === z || l.split(' ')[0] === z || nzz(p.n.split(' ').slice(-1)[0]) === z && z.length > 3; }) || null; }
