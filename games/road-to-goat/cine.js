// Road to GOAT: cinema. A story card is played as a scene, one beat at a time: the place, then whoever is talking, full screen.
// Tap to go on, tap the left edge to go back, answer with a button or in your own words. The text also stays in the story feed.
const cineEl = $('#cine'); let CN = null;       // CN: { q: [{ c: card } or { v: live answer }], i, b, rv, end }
const cineMode = () => LS.get('rtg_sty') !== 'feed', cineUp = () => !!CN;

// ---------- one card, taken apart into beats ----------
const BEATW = 34;
// Cuts a paragraph at the ends of sentences, never inside somebody's quote.
function chunk(t, n = BEATW, keep) {
  const s = (t.match(/[^.!?…]+(?:[.!?…]+["”’)]*|$)\s*/g) || [t]).reduce((l, x) => { if (l.length && /^[\p{Ll}\d]/u.test(x)) l[l.length - 1] += x; else l.push(x); return l; }, []), o = []; let a = '';
  for (const x of s) { const open = ((a.match(/["“”]/g) || []).length % 2) === 1; if (a && !open && words(a + x) > n) { o.push(a.trim()); a = ''; } a += x; }
  if (a.trim()) { if (!keep && o.length && words(a) < 6) o[o.length - 1] += ' ' + a.trim(); else o.push(a.trim()); } return o;
}
function textBeats(t, pr, keep) {
  const o = []; String(t || '').split(/\n+/).forEach(p => { if (!p.trim()) return; const m = SAY.exec(p); if (m) return chunk(p.slice(m[0].length), BEATW, keep).forEach(x => o.push({ k: 'say', n: m[1], t: x })); const q = pr && /^\s*["“]/.test(p); chunk(p, BEATW, keep).forEach(x => o.push(q ? { k: 'say', n: 'Reporter', t: x } : { k: 'nar', t: x })); }); return o;
}
function beatsOf(z) {
  if (z.v) return textBeats(z.v.t, 0, 1); if (z.bt) return z.bt; const c = z.c, o = [], nw = (c.x || []).find(x => x.k === 'who' && x.nw && ch(x.id)); if (c.sb) o.push({ k: 'score' });
  const sp = z.pre && /^["“]/.test(z.pre); if (sp) o.push({ k: 'say', n: 'you', t: z.pre, me: 1 }); textBeats(c.t, c.pr && !c.pq, z.live).forEach(b => o.push(b)); (c.fp || []).forEach(x => o.push({ k: 'fp', x })); if (c.t2) textBeats(c.t2, 0, z.live).forEach(b => o.push(b)); if (z.pre && !sp) { const b = o.find(b => b.k === 'nar' || b.k === 'say'); if (b) b.pre = z.pre; }
  if (nw && !z.live) { const i = o.findIndex(b => b.k === 'say' && !b.me && person2(b.n).v === nw.id); o.splice(i >= 0 ? i : o.length, 0, { k: 'meet', id: nw.id }); } return z.bt = o;
}
// What you said or did right before this card.
const preOf = c => { const p = S.story[S.story.indexOf(c) - 1]; return p?.me ? p.t : p?.ch && !/^Let it pass$/.test(p.ch) ? p.ch : ''; };

// ---------- faces ----------
let RN = null; const realName = n => { if (!RN) { RN = new Set(); for (const k in PL) if (isReal(k)) { RN.add(nzz(PL[k].n)); RN.add(nzz(sn(PL[k].n))); } } return RN.has(nzz(n)) || realCoach(n) || S.mgr.real && nzz(n) === nzz(S.mgr.n); };
// Who is speaking, as a picture that fills the screen. Real players are their shirt, invented people have a face.
function figOf(n, y = 0) {
  if (/^(your )?(mother|mum|mama|mommy)$/i.test(n) && ch('mom')) n = ch('mom').n; const z = nzz(n), c = S.chat.find(x => !x.grp && (nzz(x.n) === z || nzz(x.n.split(' ')[0]) === z || nzz(sn(x.n)) === z)), shirt1 = (p, r) => ({ k: 'p' + p.k, n: sn(p.n), r, h: kit('shirt', S.club, numOf(p) || '', sn(p.n), 0), sh: 1 }), big = id => px(id, 'big');
  if (z === nzz(S.p.n) || z === nzz(first()) || z === 'you') return isKidT(y) ? { k: 'mek' + kidMe(), n: 'You', r: `${age() - y} years old`, h: big(kidMe()), lk: 'me~kid' } : { k: 'me', n: 'You', h: px(myFace()), lk: 'me' };
  if (c && !isMate(c)) { if (isRealC(c)) return { k: 'gaffer', n: sn(c.n), r: 'Head coach', h: px('bench'), pl: 1 }; const pic = thenPic(c, y), kd = pic !== picOf(c); return { k: c.id + pic, n: c.n.split(' ')[0], r: kd ? `${clamp(age() - y + hsh(c.n) % 2, 5, 14)} years old` : c.role, h: big(pic), id: c.id, lk: c.id + (kd ? '~kid' : '') }; }
  const rp = !c && / /.test(n) && Object.entries(S.npc || {}).find(([, p]) => nzz(p.n) === z); if (rp) return { k: 'x' + rp[1].pic, n: /^(r_|tab$)/.test(rp[0]) ? rp[1].n : rp[1].n.split(' ')[0], r: /^(r_|tab$)/.test(rp[0]) ? outOf(rp[0]) : rp[1].r, h: big(rp[1].pic), lk: '#' + rp[0] }; const p = findP(c ? c.n : n) || findP(n.split(' ').pop()); if (p) return isReal(p.k) ? shirt1(p, posT(p)) : { k: 'g' + p.k, n: sn(p.n), r: POSN[p.pos], h: pAv(p, 'big') }; if (c) return { k: c.id, n: c.n.split(' ')[0], r: c.role, h: kit('shirt', S.club, '', sn(c.n), 0), sh: 1 };
  // Children nobody knows never get a face: you see the place instead.
  if (CHILD.test(z) || S.lv?.wn && z === nzz(S.lv.wn)) return { k: '', n };
  // Somebody you are only just meeting already has the face they will have in your phone.
  const nk = Object.entries(S.npc || {}).find(([, p]) => p === npcAt(n)); if (nk) return { k: 'x' + nk[1].pic, n: nk[1].n.split(' ')[0], r: nk[1].r, h: big(nk[1].pic), lk: '#' + nk[0] };
  const L = S.lv || {}, face = (key, mk, r) => { const id = castOf(key, mk); return { k: 'x' + key + id, n: L.agn === n || L.lovn === n ? n.split(' ')[0] : n, r, h: big(id), lk: '@' + nzz(key) }; }; if (L.agn === n) return face(n, () => guessPic({ id: 'agent', n, role: 'Your agent' })); if (L.lovn === n) return face(n, () => guessPic({ id: 'love', n, role: 'Somebody you just met' })); if (realName(n)) return { k: '', n };
  const an = f => face(anon(n), () => natLook(f, NAT0(), n)), fm = isFem(n);
  if (/^(the|a|an) /.test(z)) { if (/\b(woman|lady|mother|examiner|saleswoman|teacher|nurse|landlady|lawyer|judge)\b/.test(z)) return an(pickH(/yellow|sales|lawyer/.test(z) ? WOMEN : MOMS, z)); if (/\b(man|driver|salesman|watchmaker|farmer|waiter|porter|barman|guard|neighbour|vendor|baker|priest|cop|officer|detective|bouncer|dealer|photographer)\b/.test(z)) return an(pickH(DADS.concat(BOSSES), z)); if (!/report|journal|press|presenter|physio|doctor|scout|director|chairman|assistant/.test(z)) return { k: '', n }; }
  if (/report|journal|press|presenter/.test(z)) return face(anon(n), () => pickH(['jo1', 'g5', 'f12', 'g9'], z)); if (/^mrs\b/.test(z)) return face(n, () => pickH(MOMS, z)); if (/physio|doctor|doc\b|^dr\b/.test(z)) return face(anon(n), () => 'ph1'); if (z === 'player care') return face(n, () => pickH(WOMEN, z)); if (S.kmn && z === nzz(S.kmn)) return face(n, () => KMPIC, 'Kit man'); if (/driver|kit man|barman|waiter|security|guard|taxi|old man|neighbour|vendor|baker|cop\b|officer|detective|bouncer|photographer|paparazz/.test(z)) return an(pickH(DADS.concat(['co1', 'co3']), z)); if (/old woman|landlady|nurse|teacher|reception/.test(z)) return an(pickH(MOMS, z)); if (/scout|director|chairman|assistant/.test(z)) return an(pickH(BOSSES, z)); if (/fan|kid|boy|girl|voice|crowd|everybody|squad|somebody|stranger|unknown/.test(z)) return { k: '', n };
  return face(n, () => { const u = used(), l = (fm ? WOMEN : MEN).filter(f => !u.has(f)); return natLook(pickH(l.length ? l : fm ? WOMEN : MEN, z), '', n); });
}
// Most strangers are from the country you play in.
const NAT0 = () => LGNAT[lgOf(S.club)] || '';
const CHILD = /\b(little one|smallest|kids?|child|children|boy|girl|baby|twins|milo)\b/, KMPIC = 'da1', pickH = (l, s) => l[hsh(s) % l.length];

// Where a line of narration takes you: a place it names, or somebody you know who walks into it.
const GOES = [[/\b(dressing room|showers)\b/i, 'dressing'], [/\b(in|down|into|of) the tunnel\b/i, 'tunnel'], [/\btreatment (room|bench|table)\b/i, 'physio'], [/\b(training (pitch|ground)|sprinklers?)\b/i, 'train'], [/\b(windscreen|dashboard|the taxi|in the car|your car|the car stops|motorway)\b/i, 'car'], [/\b(the kitchen|the fridge)\b/i, 'kitchen'], [/\b(on|off) the (team )?bus\b/i, 'bus'], [/\b(restaurant|the waiter|a waiter)\b/i, 'dinner'], [/\b(airport|arrivals|departures|on the plane)\b/i, 'airport'], [/\b(press room|the microphones)\b/i, 'press'], [/\b(the whole (ground|stadium)|the stands|the crowd|sixty thousand)\b/i, 'crowd'], [/\b(the beach|the waves)\b/i, 'beach']];
function goesTo(z, i) { const b = beatsOf(z); for (let j = i; j >= 0; j--) { if (b[j].k !== 'nar') continue; const g = GOES.find(g => g[0].test(b[j].t)); if (g) return g[1]; } return null; }
const walksIn = (t, y = 0) => { const h = t.slice(0, 46), c = S.chat.find(c => !c.grp && !isRealC(c) && !isMate(c) && c.id !== 'elias' && new RegExp('(^|[^\\p{L}])' + c.n.split(' ')[0].replace(/\W/g, '.') + '(?!\\p{L})', 'u').test(h)); if (c) { const pic = thenPic(c, y); return { k: c.id + pic, h: px(pic, 'big') }; } const np = Object.values(S.npc || {}).find(x => new RegExp('(^|[^\\p{L}])' + x.n.split(' ')[0].replace(/\W/g, '.') + '(?!\\p{L})', 'u').test(h)); if (np) return { k: 'x' + np.pic, h: px(np.pic, 'big') }; if (y && isKidT(y) && /\b(?:that is|that's|it is|it's|there is|there's) you\b|\byou are (?:\w+|\d+)(?: years old)?[.,]/i.test(t)) return { k: 'mek' + kidMe(), h: px(kidMe(), 'big') }; return S.kmn && !ch('kitm') && h.includes(S.kmn) ? { k: 'x' + nzz(S.kmn), h: px(castOf(S.kmn, () => KMPIC), 'big') } : null; };

const lkBtn = v => `<button class="c-lk" data-a="look1" data-v="${esc(v)}" aria-label="Change how they look">${ic('pen', 15)}Look</button>`;
// ---------- opening, moving on, closing ----------
const reduce = still;
function cineOpen(q, o = {}) {
  if (!q.length || !S) return; shut(); clearTimeout(nbT); nbT = 0; NQ.length = 0; $('#ban').className = ''; CN = { q, i: 0, b: o.b || 0, fx: [], ...o }; cineEl.hidden = false;
  cineEl.innerHTML = `<div class="c-amb" aria-hidden="true"></div><div class="c-pic" aria-hidden="true"></div><div class="c-gr" aria-hidden="true"></div><div class="c-top"><div class="c-sg" aria-hidden="true"></div><div class="c-bt"><button data-a="cx" aria-label="Close the scene">${ic('x', 24)}</button><span class="c-wh grow"></span>${TTS ? `<button data-a="cvo" aria-label="Read aloud" aria-pressed="${LS.get('rtg_cv') === '1'}">${ic('vol', 22)}</button>` : ''}<button data-a="cau" aria-pressed="${LS.get('rtg_au') === '1'}">Auto</button><button data-a="csk">Skip</button></div></div><div class="c-fl" role="status"></div><div class="c-box"><div class="c-in"></div></div>`; document.documentElement.classList.add('incine'); requestAnimationFrame(() => cineEl.classList.add('on')); paintBeat(); cineEl.focus({ preventScroll: true });
}
function cineClose(quick) {
  if (!CN) return; const fq = U.fq; U.fq = null; clearTimeout(CN.au); clearTimeout(CN.tk); if (U.cspoke) { TTS?.stop?.(); U.cspoke = 0; } CN = null; document.documentElement.classList.remove('incine'); cineEl.classList.remove('on'); const e = cineEl; if (quick || reduce()) { e.hidden = true; e.innerHTML = ''; } else setTimeout(() => { if (!CN) { e.hidden = true; e.innerHTML = ''; } }, 260); if (S && U.gaf) { const r = U.gaf; U.gaf = 0; if (!U.busy) return gdAfter(r); } if (S && $('#pane')) draw(); if (S && fq) return full(fq); if (U.rq && !quick) { const [id, w] = U.rq; U.rq = null; setTimeout(() => { if (S && !CN && over.hidden) ringIn(id, w); }, 1200); }
}
// New cards join the scene that is running, or start one.
function cineAdd(l) {
  l = l.filter(c => !CN?.q.some(z => z.c === c)).map(c => ({ c, pre: preOf(c) })); if (!CN) return l.length && cineOpen(l); const cur = cItem(); if (cur?.v?.dead) { CN.q.splice(CN.i, 1, ...l); if (!CN.q.length) return cineClose(); if (!CN.q[CN.i]) { CN.i = CN.q.length - 1; return endCard(); } CN.b = 0; CN.adv = 0; return paintBeat(); }
  CN.q = CN.q.filter(z => !z.v?.dead).concat(l); if ((CN.adv || CN.end) && CN.i < CN.q.length - 1) { CN.adv = CN.end = 0; CN.i++; CN.b = 0; paintBeat(); } else segs();
}
// The live narrator: the scene is on screen while it is being written.
function cineLive(v, say) { if (!cineMode()) return; const z = { v, say }; if (!CN) return cineOpen([z]); CN.q.push(z); if (CN.adv || CN.end) { CN.adv = CN.end = 0; CN.i = CN.q.length - 1; CN.b = 0; paintBeat(); } }
function cineFeed(v) { const z = CN && cItem(); if (z?.v !== v) return; const b = beatsOf(z); if (CN.wt) { if (b.length) { CN.wt = 0; paintBeat(); } return; } const x = b[CN.b]; if (x && x.t !== CN.shown) growText(x); segs(); }
// Written to the end: the live scene turns into a normal card, and you stay on the line you were reading.
function cineDone(v, c) { const z = CN?.q.find(z => z.v === v); if (!z) return; z.c = c; z.live = 1; delete z.v; if (z === cItem()) { const b = beatsOf(z); if (CN.wt || CN.b >= b.length) { CN.wt = 0; CN.b = clamp(CN.b, 0, b.length - 1); paintBeat(); } else { if (b[CN.b].t !== CN.shown) growText(b[CN.b]); if (c.o) paintBeat(1); segs(); } } }
const cineDead = v => { v.dead = 1; setTimeout(() => { if (CN?.q.some(z => z.v === v)) cineAdd([]); }, 500); };
const cItem = () => CN?.q[CN.i], cBeat = () => { const z = cItem(); return z && beatsOf(z)[CN.b]; };
const revOn = () => CN.rv && CN.rv.end > now();
function cineNext(force) {
  if (!CN) return; clearTimeout(CN.au); if (CN.end) return; if (!force && revOn()) return cineFull(); const z = cItem(); if (!z) return cineClose(); const b = beatsOf(z);
  if (CN.b < b.length - 1) { CN.b++; return paintBeat(); } if (z.v || z.c?.o) return nudge(); if (CN.i < CN.q.length - 1) { CN.i++; CN.b = 0; return paintBeat(); } endCard();
}
function cineBack() { if (!CN || CN.end) return; clearTimeout(CN.au); if (CN.b > 0) CN.b--; else if (CN.i > 0) { CN.i--; CN.b = beatsOf(cItem()).length - 1; } else return; CN.wt = 0; paintBeat(1); }
const nudge = () => { const o = cineEl.querySelector('.c-o,.resp'); if (!o) return; o.classList.remove('nud'); void o.offsetWidth; o.classList.add('nud'); };
function cineFull() { CN.rv = null; paintBeat(1); }

// ---------- painting ----------
function segs() { const e = cineEl.querySelector('.c-sg'); if (!e || !CN) return; const z = cItem(), n = z.v ? Math.max(6, beatsOf(z).length + 1) : beatsOf(z).length; e.innerHTML = CN.end ? '' : [...Array(Math.min(n, 24))].map((_, i) => `<i class="${i < CN.b ? 'dn1' : i === CN.b ? 'on' : ''}"></i>`).join(''); }
// Crossfades the picture. key says what is on screen, so nothing blinks while one person keeps talking.
function setPic(key, html, cls) {
  const P = cineEl.querySelector('.c-pic'), A1 = cineEl.querySelector('.c-amb'); if (CN.pk === key) return; CN.pk = key; const d = document.createElement('div'); d.className = 'c-ly ' + (cls || ''); d.innerHTML = html; P.append(d); d.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('on'))); setTimeout(() => { while (P.children.length > 1 && P.lastChild === d) P.firstChild.remove(); }, 750);
  const im = d.querySelector('img'); if (im) { const am = () => { if (im.isConnected && CN) A1.style.backgroundImage = `url("${im.src}")`; }; im.dataset.fc ? im.addEventListener('load', am) : am(); } else A1.style.backgroundImage = `url("${IMG('tunnel')}")`;
}
const cardPic = c => { const s = c.shot || SHOTS(c) || c.bg || CN.bg || 'pent'; return [s, scene(s, c.cl || (c.sb && NAT[c.sb[0]] && NAT[c.sb[3]] ? S.p.nat : S.club), { v: hsh(c.t || '') % 2 })]; };
const capSp = t => esc(t);
function paintBeat(noAnim) {
  if (!CN) return; const z = cItem(); if (!z) return cineClose(); clearTimeout(CN.tk); CN.tm = 0; cineEl.classList.remove('fin1'); const box = cineEl.querySelector('.c-in'), c = z.c, b = beatsOf(z)[CN.b], T = now(), pc = noAnim ? 0 : pace(); segs(); const wh = cineEl.querySelector('.c-wh'), when1 = c ? c.w : z.v?.hdr?.when || ''; cineEl.classList.toggle('sayon', b?.k === 'say'); cineEl.querySelector('[data-a=csk]').hidden = false;
  if (!b) {      // waiting for the first line
    if (!z.v) return cineNext(1); CN.wt = 1;
    const h = z.v?.hdr; if (h?.bg && !CN.pk) setPic('bg' + h.bg, scene(h.bg)); else if (!CN.pk) setPic('w', scene(bgNow()));
    if (box.dataset.w !== '1') { box.dataset.w = '1'; box.innerHTML = `${z.say ? `<p class="c-me">${esc(z.say)}</p>` : ''}<div class="resp"><i></i>The world is responding</div>`; } CN.rv = null; return;
  }
  box.dataset.w = ''; const lead = beatsOf(z).findIndex(b => !b.me && b.k !== 'score'), first1 = CN.b === lead; if (first1 && c?.fx?.length && !noAnim) flashFx(c); wh.textContent = first1 && b.k === 'nar' ? '' : when1; const bg = c ? cardPic(c) : [z.v.hdr?.bg || bgNow(), null]; const g2 = goesTo(z, CN.b); if (g2 && g2 !== bg[0]) { bg[0] = g2; bg[1] = null; } if (!bg[1]) bg[1] = scene(bg[0]); CN.bg = bg[0]; let n = '', t = b.t || '', cl = 'nar', foot = '';
  if (b.k === 'score') { setPic('s' + CN.i, bg[1]); box.innerHTML = `<div class="c-w">${esc(c.w)}</div>${board(c.sb)}${c.sg?.some(Boolean) ? `<div class="sg"><span>${esc(c.sg[0])}</span><span>${esc(c.sg[1])}</span></div>` : ''}<p class="c-hint">Tap to go on</p>`; CN.rv = null; return arm(6); }
  if (b.k === 'meet') { const p = ch(b.id); if (!p) return cineNext(1); setPic('m' + b.id + picOf(p), px(picOf(p), 'big'), 'face'); box.innerHTML = `<div class="c-meet"><span>New in your life</span><h2>${esc(p.n)}</h2><p>${esc(p.role)}</p>${lkBtn(b.id)}</div><p class="c-hint">Tap to go on</p>`; CN.rv = null; return arm(7); }
  if (b.k === 'fp') { setPic('bgpapers', scene('papers')); box.innerHTML = `${fpH(b.x)}<p class="c-hint">Tap to turn the page</p>`; box.parentNode.scrollTop = 0; CN.rv = null; return arm(words(b.x.h + ' ' + b.x.b) + 3); }
  if (b.k === 'say') { const f = figOf(b.n, pastOf(c)); if (f.h) setPic(f.k + (f.sh ? CN.bg : ''), f.sh ? `<div class="c-shb">${scene(CN.bg)}</div><div class="c-sh">${f.h}</div>` : f.h, f.sh ? 'shirt1' : f.pl ? '' : 'face'); else setPic('bg' + bg[0], bg[1]); n = `<div class="c-n${/ /.test(f.n) && f.r ? ' two' : ''}"><b>${esc(f.n)}</b>${f.r ? `<span>${esc(f.r)}</span>` : ''}${f.lk ? lkBtn(f.lk) : ''}</div>`; cl = b.n === 'Unknown' ? 'sms' : 'say1'; if (cl === 'sms') t = t.replace(/^\s*["“](.*)["”]\s*$/s, '$1'); }
  else { const w = b.k === 'nar' && walksIn(t, pastOf(c)); w ? setPic(w.k, w.h, 'face') : setPic('bg' + bg[0], bg[1]); }
  const nW = words(t); CN.shown = t; const s = pc && t ? schedule(nW, T + (CN.b ? 90 : 420), pc) : null; CN.rv = s ? { s, end: s[s.length - 1] + 220 } : null; const last1 = c && !c.me && CN.b === beatsOf(z).length - 1, op = last1 && c.o, dl = CN.rv ? Math.max(0, Math.round(CN.rv.end - T)) : 0;
  box.innerHTML = `${first1 && b.k === 'nar' && when1 ? titleOf(c, when1) : ''}${b.pre || first1 && z.say ? `<p class="c-me sm1">${esc(b.pre || z.say)}</p>` : ''}${n}<div class="c-t ${cl}${t.length > 210 ? ' lng' : ''}" aria-live="polite">${txt(t, s, T)}</div>${op ? optsH(c, dl) : ''}${foot}`; box.parentNode.scrollTop = 0; cineEl.classList.toggle('choice', !!op); if (op) startTm(c, dl); sayAloud(b, op); if (!op) arm(nW, dl);
}
const bgNow = () => { const c = S.story.slice().reverse().find(x => !x.me && (x.shot || x.bg || x.sc)); return c ? c.shot || c.bg || c.sc : 'tunnel'; };
const txt = (t, s, T) => para(t, { i: 0, s: s || undefined, now: T, nm: new Map(), used: new Set() });
const growText = x => { const e = cineEl.querySelector('.c-t'), T = now(), n = words(x.t), p = pace(), r = CN.rv = CN.rv || { s: Array(words(CN.shown)).fill(0), end: 0 }; while (r.s.length < n) r.s.push(p ? Math.max(T, (r.s[r.s.length - 1] || 0) + p) : 0); r.end = r.s[r.s.length - 1] + 220; CN.shown = x.t; if (e) e.innerHTML = txt(x.t, p ? r.s : null, T); };
const titleOf = (c, w) => { if (c?.ti) return `<div class="c-ch"><span>${esc(c.ti[0])}</span><h2>${esc(c.ti[1])}</h2><p>${esc(w)}</p></div>`; const s = c?.sn && !c.sn[1].length && sceneOf(c.sn[0]), a = s && s.n; return a ? `<div class="c-ch"><span>${esc(s.arc ? ARCS[s.arc].n : cap1(tf(s.lab) || 'Preseason'))}</span><h2>${esc(c.nm || val(s.n))}</h2><p>${esc(w)}</p></div>` : `<div class="c-w">${esc(w)}</div>`; };
function optsH(c, dl) {
  const d = i => dl ? ` style="animation-delay:${dl + i * 90}ms"` : '', k = dl ? ' blk' : '', T = timed(c); return `<div class="c-o">${T ? `<div class="c-tm${k}"${d(0)}><i style="animation-duration:${T[0]}s;animation-delay:${dl}ms"></i></div>` : ''}${c.o.map((o, i) => `<button class="${/^["“]/.test(o) ? 'sp' : ''}${c.lk?.[i] ? ' lk' : ''}${k}"${d(i)} data-a="cpick" data-v="${i}">${c.lk?.[i] ? `<em>${ic('lock', 17)}${esc(c.lk[i])}</em>` : ''}${esc(o)}</button>`).join('')}<form id="sayc" class="cmp${k}"${d(c.o.length)}><textarea id="sayt" rows="1" maxlength="1500" aria-label="Answer in your own words" placeholder="Or say it your way"></textarea><button type="submit" aria-label="Say it">${ic('send')}</button></form></div>`;
}

// ---------- timed answers ----------
const timed = c => c.tm && LS.get('rtg_tm') !== '0' && !CN?.notm ? c.tm : null;
function startTm(c, dl) { const T = timed(c); if (!T) return; const C0 = CN; CN.tk = setTimeout(() => { if (CN !== C0 || cItem().c !== c || !c.o) return; if (document.hidden || !sheetEl.hidden) return startTm(c, 0); toast('You say nothing.'); A.cpick(T[1], null, 1); }, dl + T[0] * 1000 + 250); }
document.addEventListener('focusin', e => { if (e.target.id === 'sayt' && CN) { clearTimeout(CN.tk); CN.notm = 1; cineEl.querySelector('.c-tm')?.remove(); } });
document.addEventListener('visibilitychange', () => { if (!CN || CN.end) return; if (document.hidden) { clearTimeout(CN.tk); clearTimeout(CN.au); } else if (cItem()?.c?.o && cineEl.querySelector('.c-tm')) paintBeat(1); });

// ---------- by itself, and read aloud ----------
const autoOn = () => LS.get('rtg_au') === '1', cvOn = () => TTS && LS.get('rtg_cv') === '1';
function arm(n, dl = 0) { clearTimeout(CN.au); if (!autoOn() || cvOn() && CN.rv) return; const C0 = CN, k = CN.i + '.' + CN.b; CN.au = setTimeout(() => { if (CN === C0 && k === CN.i + '.' + CN.b && !CN.end && sheetEl.hidden) cineNext(1); }, dl + 900 + n * 215); }
function sayAloud(b, op) {
  if (U.cspoke) { TTS?.stop?.(); U.cspoke = 0; } if (!cvOn() || !b.t) return; const c = b.k === 'say' && S.chat.find(x => !x.grp && nzz(x.n.split(' ')[0]) === nzz(b.n.split(' ')[0])), v = c && !isRealC(c) ? voiceOf(c) : 'buttery', C0 = CN, k = CN.i + '.' + CN.b; U.cspoke = 1; speak(b.t.replace(/["“”]/g, ''), v)?.then(() => { if (CN === C0 && k === CN.i + '.' + CN.b && autoOn() && !op) cineNext(1); });
}

// ---------- what your answer did ----------
const FXD = new WeakSet(); function flashFx(c) {
  if (FXD.has(c)) return; FXD.add(c); const e = cineEl.querySelector('.c-fl'), T = c.fx.filter(f => /^tr:/.test(f[3] || '')), o = c.fx.filter(f => f[3] && !/^tr:/.test(f[3])).sort((a, b) => Math.abs(parseFloat(b[1])) - Math.abs(parseFloat(a[1]))).slice(0, 3); if (!e) return;
  e.innerHTML = `${T.slice(0, 1).map(f => { const p = ch(f[3].slice(3)); return p ? `<div class="c-rm">${cav(p, 'xs')}<span><b>${esc(f[0])} ${Math.abs(parseFloat(f[1])) > 4 ? 'will remember that' : f[2] ? 'liked that' : 'noticed that'}</b></span><em class="${f[2] ? 'up' : 'dn'}">${f[1]}</em></div>` : ''; }).join('')}${o.length ? `<div class="c-ch2">${o.map(f => `<span>${f[0]} <b class="${f[2] ? 'up' : 'dn'}">${f[1]}</b></span>`).join('')}</div>` : ''}`; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); snd('type');
}
function endCard() {
  const cs = CN.q.map(z => z.c).filter(Boolean), F = new Map(); cs.forEach(c => (c.fx || []).forEach(f => { if (!f[3]) return; const o = F.get(f[3]) || { n: f[0], k: f[3], d: 0, v: 0 }; o.d += parseFloat(String(f[1]).replace(/[^\d.+-]/g, '')) || 0; o.v = f[4]; o.t = f[1]; o.c = (o.c || 0) + 1; F.set(f[3], o); })); const X = cs.flatMap(c => (c.x || []).filter(x => !/^(who|god)$/.test(x.k))), G = cs.flatMap(c => (c.x || []).filter(x => x.k === 'god' && S.story.includes(c)).map(x => gdwH(c, x))), lc = cs[cs.length - 1], A2 = cs.map(c => c.sn && sceneOf(c.sn[0])).find(s => s?.arc);
  if (!F.size && !X.length && !A2 && !S.ps && !G.length) return cineClose(); CN.end = 1; segs(); cineEl.classList.remove('choice', 'sayon'); cineEl.classList.add('fin1'); cineEl.querySelector('.c-wh').textContent = ''; cineEl.querySelector('[data-a=csk]').hidden = true; const rows = [...F.values()].filter(o => o.k === 'cash' || Math.round(o.d)).sort((a, b) => /^tr:/.test(b.k) - /^tr:/.test(a.k) || Math.abs(b.d) - Math.abs(a.d)).slice(0, 7);
  const f = U.pf, me = f && (f.nat ? S.p.nat : S.club), op = f && (f.h === me ? f.a : f.h);
  cineEl.querySelector('.c-in').innerHTML = `<div class="c-end">${A2 ? arcEndH(A2) : ''}${rows.length ? `<h2>What changed</h2>${rows.map(o => { const tr = /^tr:/.test(o.k), p = tr && ch(o.k.slice(3)), v0 = clamp(o.v - o.d, 0, 100), up = o.d > 0; return `<button class="c-r" data-a="${tr ? 'who' : 'stat'}" data-v="${esc(tr ? o.k.slice(3) : o.k)}">${p ? cav(p, 'xs') : `<span class="c-i">${ic(SIC[o.k] || 'up', 18)}</span>`}<span class="grow">${esc(tr ? o.n : o.n)}</span>${o.k === 'cash' ? '' : `<i style="--a:${Math.round(v0)};--v:${Math.round(o.v)}" class="${up ? 'u' : 'd'}"></i>`}<em class="${up ? 'up' : 'dn'}">${o.k === 'cash' ? (o.c > 1 ? '' : o.t) || o.t : (up ? '+' : '') + Math.round(o.d)}</em></button>`; }).join('')}` : ''}${X.length ? `<h2>Your phone</h2>${X.slice(0, 4).map(x => xcard(x, 1)).join('')}` : ''}${lc?.mk ? `<div class="chips">${aiOn() ? `<button class="btn alt" data-a="retell">${ic('pen', 18)}Tell it like a story</button>` : ''}${U.lm ? `<button class="btn alt" data-a="report">${ic('table', 18)}Match report</button>` : ''}${S.med?.m.length ? `<button class="btn alt" data-a="app" data-v="tv">${ic('tv', 18)}On TV</button>` : ''}</div>` : ''}<div class="c-go">${G.join('')}${S.ps && !f && pend() < 0 && !psFree() ? `<button class="btn" data-a="psgo">Go on</button>` : ''}${f && pend() < 0 ? `<button class="btn" data-a="play">Play ${esc(tname(op))}</button>` : ''}<button class="btn ${(f || S.ps && !psFree()) && pend() < 0 ? 'alt' : ''}" data-a="cx">Back to your day</button>${(p => p ? `<button class="btn alt" data-a="tlx" data-v="${esc(p.pt)}">${ic('redo', 18)}Play it differently</button>` : '')(cs.find(c => c.pt && c.pt !== '?' && tlE(c.pt)))}</div></div>`; cineEl.querySelector('.c-box').scrollTop = 0;
}
const SIC = { aura: 'star', fame: 'live', mgr: 'mic', team: 'team', fans: 'heart', mor: 'sun', fit: 'bolt', cash: 'bag' };

// ---------- hands ----------
const LEAVE = new Set(['openc', 'ring', 'app', 'visit', 'play', 'write', 'sim', 'report', 'retell', 'tab', 'arcs', 'train1', 'undo', 'again', 'tlg', 'tlgod']);
Object.assign(A, {
  cx: () => cineClose(), csk() { if (!CN) return; const z = cItem(); if (z.v) return cineClose(); if (z.c?.o && CN.b >= beatsOf(z).length - 1) return cineAll(); let i = CN.i; while (i < CN.q.length - 1 && !CN.q[i].c?.o) i++; CN.i = i; const y = cItem(); if (y.c?.o) { CN.b = beatsOf(y).length - 1; return paintBeat(1); } endCard(); if (CN) CN.end = 1; },
  cau(v, b) { const on = !autoOn(); LS.set('rtg_au', on ? '1' : '0'); b.setAttribute('aria-pressed', on); if (on && CN && !CN.end) arm(words(cBeat()?.t || ''), CN.rv ? Math.max(0, CN.rv.end - now()) : 0); else clearTimeout(CN?.au); },
  cvo(v, b) { const on = !cvOn(); LS.set('rtg_cv', on ? '1' : '0'); b.setAttribute('aria-pressed', on); if (on && cBeat()) sayAloud(cBeat(), 1); else { TTS?.stop?.(); U.cspoke = 0; } },
  cpick(v, b, late) {
    const c = CN && cItem().c; if (!c?.o) return; if (c.lk?.[+v]) return toast(c.lk[+v]); const i = S.story.indexOf(c); if (i < 0) return cineClose(); clearTimeout(CN.tk); CN.adv = 1; if (!late) buzz(); A.opt(String(v), { dataset: { i: String(i) } }); if (CN && c.o) CN.adv = 0;
  },
  cineat(v) { const i = +v, c = S.story[i]; if (!c) return; if (c.o) return cineOpen([{ c, pre: preOf(c) }], { b: Math.max(0, beatsOf({ c, pre: preOf(c) }).length - 1) }); cineOpen(chainOf(i).map(c => ({ c, pre: preOf(c) }))); }
});
// Skip at a question: the scene plays itself to the end, and you see what came of it.
function cineAll() {
  const c = cItem()?.c; if (!c?.o || U.busy) return; showAll(); snap({ k: 'opt0' }); const i0 = S.story.indexOf(c) + 1; let k = c, n = 0; BUF.off = 1; while (k?.o && n++ < 14) { if (k.pq) { prSkip(k); k = S.story[S.story.length - 1]; continue; } const a = k.sn ? sceneOf(k.sn[0]).auto || 0 : 0, l = k.o.map((o, i) => i).filter(i => !k.lk?.[i]), r = chooseEvent(k, l.includes(a) ? a : l[0] ?? 0); if (r?.no) { const j = l.find(i => i !== a); if (j === undefined || chooseEvent(k, j)?.no) break; } k = S.story[S.story.length - 1]; } BUF.off = 0;
  const l = S.story.slice(i0).filter(x => !x.me); l.forEach(x => { NEWC.delete(x); REV.delete(x); }); CN.q = CN.q.concat(l.map(x => ({ c: x, pre: '' }))); CN.i = CN.q.length - 1; CN.b = Math.max(0, beatsOf(cItem()).length - 1); save(); endCard(); if (CN) CN.end = 1;
}
const buzz = () => { try { navigator.vibrate?.(12); } catch { } };
FORMS.sayc = () => { const t = $('#sayt')?.value.trim(); if (!t || !CN || U.busy) return; CN.adv = 1; send(t); };
// Press and hold: the scene runs until it needs you, or until you let go.
{ let t = 0, iv = 0, on = 0; const off = () => { clearTimeout(t); clearInterval(iv); if (on) { cineEl.classList.remove('ff'); setTimeout(() => { on = 0; }, 60); } };
  cineEl.addEventListener('pointerdown', e => { if (!CN || CN.end || e.target.closest('button,textarea,form,input,label')) return; clearTimeout(t); t = setTimeout(() => { if (!CN || CN.end) return; on = 1; cineEl.classList.add('ff'); buzz(); iv = setInterval(() => { const z = CN && !CN.end && cItem(); if (!z || z.v || z.c?.o && CN.b >= beatsOf(z).length - 1) return off(); cineNext(1); if (CN) CN.rv = null; }, 230); }, 420); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(k => cineEl.addEventListener(k, off)); cineEl.addEventListener('pointermove', e => { if (!on && Math.hypot(e.movementX || 0, e.movementY || 0) > 9) clearTimeout(t); }); cineEl.addEventListener('click', e => { if (on) { e.stopImmediatePropagation(); e.preventDefault(); } }, true); cineEl.addEventListener('contextmenu', e => { if (on) e.preventDefault(); }); }
{ let x0 = 0, y0 = 0, mv = 0; cineEl.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; mv = 0; }, { passive: true }); cineEl.addEventListener('touchend', e => { if (!CN || CN.end || e.target.closest('button,textarea,form')) return; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6) { mv = 1; dx < 0 ? cineNext(1) : cineBack(); } else if (dy > 110 && Math.abs(dy) > Math.abs(dx) * 1.8 && !cineEl.querySelector('.c-box').scrollTop) { mv = 1; cineClose(); } }, { passive: true });
  cineEl.addEventListener('click', e => { if (!CN || e.target.closest('button,textarea,form,input,label')) return; if (mv) { mv = 0; return; } if (CN.end) return; const w = cineEl.clientWidth; if (e.clientX < w * .22 && !revOn()) cineBack(); else cineNext(); }); }
document.addEventListener('keydown', e => { if (!CN || !sheetEl.hidden || !over.hidden || e.metaKey || e.ctrlKey || /TEXTAREA|INPUT|SELECT/.test(e.target.tagName)) return; const c = !CN.end && cItem()?.c; if (e.key === 'Escape') { cineClose(); e.preventDefault(); } else if (e.key === 'ArrowLeft') cineBack(); else if (/^[1-9]$/.test(e.key) && c?.o?.[+e.key - 1] !== undefined && cineEl.querySelector('.c-o')) A.cpick(+e.key - 1); else if ((e.key === ' ' || e.key === 'ArrowRight' || e.key === 'Enter') && e.target.tagName !== 'BUTTON') { e.preventDefault(); cineNext(); } });
