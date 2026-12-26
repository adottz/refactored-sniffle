// Road to GOAT: your timeline. Every scene, every match and everything you type leaves a point you can go back to and play on from.
// A point is the whole career at that moment, zipped. Points live outside the save, so going back never loses what came after:
// the old line stays as "another life" that you can return to.
const TLN = { cid: '', l: [], q: new Map(), bad: 0, mem: new Map(), f: 'all' }, PCAP = 180, PNEW = 45;
const tlK = c => 'rtg_p_' + c, tlP = () => 'data/users/' + UIDX + '/lists/past/', tlE = id => TLN.l.find(e => e.i === id);

// ---------- where points are kept: this device's database, the browser's small store if that is closed, and the player's own cloud ----------
let IDB1; const idb = () => IDB1 = IDB1 || new Promise(r => { try { const q = indexedDB.open('rtg', 1); q.onupgradeneeded = () => q.result.createObjectStore('past'); q.onsuccess = () => r(q.result); q.onerror = q.onblocked = () => r(null); setTimeout(() => r(null), 4000); } catch { r(null); } });
const idbDo = (m, ...a) => idb().then(d => d && new Promise(r => { try { const t = d.transaction('past', m === 'get' ? 'readonly' : 'readwrite'), q = t.objectStore('past')[m](...a); q.onsuccess = () => r(m === 'get' ? q.result : 1); q.onerror = t.onabort = () => r(undefined); } catch { r(undefined); } }));
const squeeze = (s, w) => new Response(s.pipeThrough(w));
const zip = async t => window.CompressionStream ? new Uint8Array(await squeeze(new Blob([t]).stream(), new CompressionStream('gzip')).arrayBuffer()) : null;
const unzip = async u => typeof u === 'string' ? u : squeeze(new Blob([u]).stream(), new DecompressionStream('gzip')).text();
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8190) s += String.fromCharCode.apply(null, u.subarray(i, i + 8190)); return btoa(s); }, unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const lsPts = c => { try { return Object.keys(localStorage).filter(k => k.startsWith('rtg_z_' + c + '.')); } catch { return []; } };
async function tlPut(id, j) {
  const c = TLN.cid; TLN.mem.set(id, j); if (TLN.mem.size > 10) TLN.mem.delete(TLN.mem.keys().next().value); let z = null; try { z = await zip(j); } catch { }
  if (!await idbDo('put', z || j, c + '.' + id) && z) { const l = lsPts(c); while (l.length > 11) LS.del(l.shift()); LS.set('rtg_z_' + c + '.' + id, b64(z)); }
  if (z && z.length < 170000) { TLN.q.set(c + '-' + id, { z: b64(z) }); tlPush(); }
}
async function tlGet(id) {
  if (TLN.mem.has(id)) return TLN.mem.get(id); const c = TLN.cid; let z = await idbDo('get', c + '.' + id); if (!z) { const s = LS.get('rtg_z_' + c + '.' + id); if (s) z = unb64(s); }
  if (!z && DBX && UIDX) try { const d = await DBX.doc(tlP() + c + '-' + id).get(), v = d?.exists && d.data(); if (v?.z) z = unb64(v.z); } catch { }
  try { return z ? await unzip(z) : null; } catch { return null; }
}
// One write at a time, with a breath in between. When the cloud says no, this device still has everything.
async function tlPush() {
  if (TLN.busy || !DBX || !UIDX || !READY) return; TLN.busy = 1;
  try { while (TLN.q.size) { const [k, d] = TLN.q.entries().next().value, r = DBX.doc(tlP() + k); if (d) await r.set(d); else await r.delete(); if (TLN.q.get(k) === d) TLN.q.delete(k); await new Promise(r => setTimeout(r, 700)); } TLN.bad = 0; }
  catch { if (++TLN.bad < 4) setTimeout(tlPush, 4e4 * TLN.bad); else TLN.q.clear(); } TLN.busy = 0;
}
let tlT; function tlSave() { const d = { at: Date.now(), l: TLN.l }, c = TLN.cid, s = JSON.stringify(d); LS.set(tlK(c), s); clearTimeout(tlT); tlT = setTimeout(() => { TLN.q.set(c, { j: s, at: d.at }); tlPush(); }, 5000); }
function tlOpen() { if (!S) return; if (TLN.cid === S.cid) return; TLN.cid = S.cid; TLN.l = []; TLN.mem.clear(); try { const d = JSON.parse(LS.get(tlK(S.cid))); if (Array.isArray(d?.l)) TLN.l = d.l; } catch { } tlCloud(); }
async function tlCloud() {
  if (!S || !DBX || !UIDX || TLN.got === S.cid) return; const c = TLN.got = S.cid; try { const d = await DBX.doc(tlP() + c).get(), v = d?.exists && JSON.parse(d.data().j); if (!v || TLN.cid !== c || !Array.isArray(v.l)) return; const h = new Set(TLN.l.map(e => e.i)), n = v.l.filter(e => e?.i && !h.has(e.i)); if (n.length) { TLN.l = TLN.l.concat(n).sort((a, b) => a.at - b.at); LS.set(tlK(c), JSON.stringify({ at: Date.now(), l: TLN.l })); if (U.tl) pastV(); } } catch { }
}
// A career that is deleted takes its points with it.
function tlDrop(cid) { if (!cid) return; let l = []; try { l = JSON.parse(LS.get(tlK(cid)))?.l || []; } catch { } LS.del(tlK(cid)); lsPts(cid).forEach(LS.del); idbDo('delete', IDBKeyRange.bound(cid + '.', cid + '.\uffff')); if (UIDX) { l.forEach(e => TLN.q.set(cid + '-' + e.i, null)); TLN.q.set(cid, null); tlPush(); } if (TLN.cid === cid) { TLN.cid = ''; TLN.l = []; } }

// ---------- leaving a point ----------
const tlId = () => Date.now().toString(36).slice(-7) + Math.floor(Math.random() * 1296).toString(36);
const tlWay = () => { const o = new Set(), by = new Map(TLN.l.map(e => [e.i, e])); let id = S?.pt; while (id && !o.has(id)) { o.add(id); id = by.get(id)?.p; } return o; };
function tlAdd(e, j) {
  tlOpen(); const id = tlId(), d = today(); TLN.l.push({ i: id, p: S.pt || '', y: S.y, s: S.s, u: d.toISOString().slice(0, 10), c: S.club, o: ovr(), a: age(), at: Date.now(), ...e }); S.pt = id; tlRes(); tlThin(); tlSave(); if (j) tlPut(id, JSON.stringify({ ...JSON.parse(j), pt: id })); return id;
}
// What came of it: the answer you gave, or the score.
function tlRes() {
  const w = tlWay(); TLN.l.slice(-14).forEach(e => { if (e.r || !w.has(e.i)) return; if (e.k === 's') { const i = S.story.findIndex(c => c.pt === e.i); if (i >= 0) { const r = chainOf(i).filter(z => z.ch).map(z => z.ch).join(' / '); if (r) e.r = r.slice(0, 90); } } else if (e.k === 'm' && e.y === S.y) { const m = S.sm.find(m => m.d === e.s && m.h === e.h && m.a === e.v); if (m) e.r = `${tname(m.h)} ${m.sc[0]}-${m.sc[1]} ${tname(m.a)}${m.g ? `, ${m.g} from you` : ''}${m.as ? `, ${m.as} set up` : ''}`; } });
}
// The newest stay, the big ones stay. Of the rest, the ones closest to their neighbours go first.
function tlThin() {
  const L = TLN.l; while (L.length > PCAP) { let b = -1, bv = 1e18; for (let i = 0; i < L.length - PNEW; i++) { const e = L[i], g = (Date.parse(L[i + 1]?.u || e.u) - Date.parse(L[i - 1]?.u || '2000-01-01')) / 864e5, v = (e.b ? 1e6 : { m: 3, s: 3, n: 40, y: 2 }[e.k] || 1) * (3 + Math.max(0, g)); if (v < bv) { bv = v; b = i; } } if (b < 0) return; const [x] = L.splice(b, 1); L.forEach(e => { if (e.p === x.i) e.p = x.p; }); idbDo('delete', TLN.cid + '.' + x.i); LS.del('rtg_z_' + TLN.cid + '.' + x.i); TLN.mem.delete(x.i); if (UIDX) TLN.q.set(TLN.cid + '-' + x.i, null); }
}
const BIGSC = /^(p_open|p_deal|p_first|p_knee|p_final|p_eve|p_list|b_18|h_|arc)/;
// Called on every save, before the career is written: is this a moment you have not been to yet?
function tlMark() {
  if (!S || S.over || U.nomark) return 0; if (!S.cid) { S.cid = Math.random().toString(36).slice(2, 10); fresh(); } tlOpen(); const p = pend(), c = p >= 0 ? S.story[p] : null, mt = !c && !!U.pf && atMatch(), k = c ? '' : mt ? 'm' + U.pf.h + U.pf.a + dkey() : 'd' + (S.ps || !S.dt ? dkey() : S.y + '|' + (S.dm || 0) + '|' + Math.floor((dnow() - (S.dm || 0)) / 7)); let id = 0;
  if (c) { if (c.pt || c.sn?.[1]?.length) return 0; const s = c.sn && sceneOf(c.sn[0]), w = s && whoOf(s); c.pt = '?'; id = tlAdd({ k: 's', t: cardLine(c).slice(0, 90), w: String(c.w || '').slice(0, 60), th: SHOTS(c) || c.bg || '', f: w && ch(w) && !isRealC(ch(w)) ? w : c.x?.find(x => x.k === 'who')?.id, b: s && (BIGSC.test(c.sn[0]) || s.arc) ? 1 : 0 }); c.pt = id; }
  else if (S.pmk !== k && !S.must) { const f = mt && U.pf; S.pmk = k; id = f ? tlAdd({ k: 'm', t: `${tname(f.h)} v ${tname(f.a)}`, w: `${f.name}, ${f.rd}`, h: f.h, v: f.a, b: f.fin || f.ko && !/Round of 32/.test(f.rd) || !S.tot.ap && f.comp !== 'F' ? 1 : 0 }) : tlAdd(!S.tot.ap && S.story.length < 3 ? { k: 'd', t: 'Day one', w: homeName(), b: 1 } : { k: 'd', t: S.ps ? 'A free day' : dyMark(), w: '' }); }
  return id;
}
const typedPt = (t, j) => { if (S && !S.over) tlAdd({ k: 'y', t: `“${String(t).slice(0, 80)}”`, w: 'Just before you wrote this' }, j); };

// ---------- going back ----------
// What you look like, how other people look and your god mode switches come with you. Everything else is as it was.
const CARRY = () => { const p = S.p; const g = S.god && { ...S.god }; if (g) { delete g.fix; g.plans = undefined; } return { p: { look: p.look, face: p.face, face0: p.face0, dz: p.dz, tone: p.tone }, S: { cast: S.cast, god: g } }; };
async function tlGo(id, then) {
  const e = tlE(id); if (!e || U.busy || TLN.go) return; TLN.go = 1; const tm = setTimeout(() => toast('Going back to ' + tlD(e, 1)), 500), j = await tlGet(id); clearTimeout(tm); TLN.go = 0; if (!j || !S) return toast('That moment is not on this device any more.');
  const last = S.pt && tlE(S.pt); if (!(last?.k === 'n' && last.n === S.story.length && last.y === S.y && last.s === S.s)) tlAdd({ k: 'n', t: 'Where you left off', w: 'Before you went back', n: S.story.length, b: 1 }, JSON.stringify(S));
  const K = CARRY(), chat = S.chat.map(c => [c.id, c.n, c.pic, c.lk]); try { cineClose(1); open1(j); } catch (x) { console.error(x); return toast('That moment could not be opened.'); }
  for (const k in K.p) if (K.p[k] !== undefined) S.p[k] = K.p[k]; for (const k in K.S) if (K.S[k] !== undefined) S[k] = K.S[k]; chat.forEach(([i, n, pic, lk]) => { const c = ch(i); if (c && c.n === n) { if (pic) c.pic = pic; if (lk) c.lk = lk; } });
  S.pt = id; S.sd = (S.sd ^ Date.now()) | 0; Object.assign(U, { fq: null, full: null, pf: null, pm: null, lm: null, snaps: [], read: 0, tab: 'story', scr: 'home', tl: 0, note: '' }); shut(); closeOver(); theme(); shell(); go(1); U.back2 = id; tlSave();
  if (then) return then(); const p = pend(); if (p >= 0 && cineMode()) { const c = S.story[p]; return cineOpen([{ c, pre: preOf(c) }]); } if (U.pf && e.k === 'm' && atMatch()) A.play(); else toast('You are back on ' + tlD(e, 1));
}
const tlD = (e, y) => new Date(e.u + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: y ? undefined : 'short', day: 'numeric', month: y ? 'long' : 'short', year: y ? 'numeric' : undefined, timeZone: 'UTC' });

// ---------- the page ----------
const tlIm = e => e.k === 'm' ? `<span class="tl-m">${crest(e.h, 30)}${crest(e.v, 30)}</span>` : e.f && ch(e.f) && !isRealC(ch(e.f)) ? cav(ch(e.f)) : e.th ? pic1(e.th) : pic1({ d: 'pent', y: 'phone', n: 'street' }[e.k] || 'walk');
const tlRow = (e, cls = '') => `<button class="tl-r ${cls}" data-a="tlx" data-v="${e.i}"><i></i><span class="s-t">${tlIm(e)}</span><span class="grow"><small>${tlD(e)}${e.w ? ', ' + esc(e.w) : ''}</small><b>${esc(e.t)}</b>${e.r ? `<em>${esc(e.r)}</em>` : ''}</span></button>`;
const TLF = [['all', 'Everything'], ['m', 'Matches'], ['s', 'Scenes'], ['big', 'Big ones'], ['lives', 'Other lives']];
function tlLeaves() { const w = tlWay(), par = new Set(TLN.l.map(e => e.p)); return TLN.l.filter(e => e.k === 'n' && !w.has(e.i) && !par.has(e.i)).reverse(); }
function pastV(more) {
  tlOpen(); tlRes(); if (more) U.tl += 40; const w = tlWay(), F = TLN.f, lv = tlLeaves(); let l = F === 'lives' ? [] : TLN.l.filter(e => w.has(e.i) && e.i !== S.pt && (F === 'all' ? 1 : F === 'big' ? e.b && e.k !== 'n' : e.k === F)).reverse(); const n = l.length; l = l.slice(0, U.tl); let y = 0, h = '';
  l.forEach(e => { const k = e.y; if (k !== y) { y = k; h += `<h3 class="tl-y">Season ${seasonName(k)}<span>${esc(e.c)}</span></h3>`; } h += tlRow(e); }); const old = !TLN.l.length || TLN.l[0].y > (S.car[0]?.y ?? S.y) || S.story.some(c => !c.pt && c.sn);
  const sc = over.hidden || U.full ? 0 : over.scrollTop; over.hidden = false; over.innerHTML = `<div class="tl"><div class="tl-h"><button data-a="tlc" aria-label="Close">${ic('x', 24)}</button><div class="grow"><h1>Your timeline</h1><p>Tap any moment to play on from it.</p></div></div><div class="seg">${TLF.map(([k, t]) => `<button data-a="tlf" data-v="${k}" aria-pressed="${F === k}">${t}${k === 'lives' && lv.length ? ' ' + lv.length : ''}</button>`).join('')}</div>${F === 'lives' ? lv.length ? `<p class="mut" style="margin:4px 0 14px">Every time you went back, the life you left was kept. Pick one up again where you stopped.</p>${lv.map(e => `<button class="tl-l" data-a="tlx" data-v="${e.i}">${badge(e.c, 40)}<span class="grow"><b>${esc(e.c)}, aged ${e.a}</b><small>Rated ${e.o}. You left it on ${tlD(e, 1)}</small></span>${ic('fwd', 18)}</button>`).join('')}` : '<p class="mut">You have only lived this one life so far. Go back to any moment and play it differently, and the old one is kept here.</p>' : `<div class="tl-now"><i></i><div class="grow"><small>You are here</small><b>${fmtDate(today())} ${today().getUTCFullYear()}</b></div><button class="btn alt" data-a="tlk">${ic('pin', 18)}Keep this moment</button></div>${h || '<p class="mut" style="padding:10px 0">Nothing here yet. Play a little and it fills up.</p>'}${n > l.length ? '<button class="btn alt wide" data-a="tlm">Further back</button>' : ''}${old && F !== 'm' ? oldH() : ''}`}</div>`; over.scrollTop = sc;
}
// Careers from before the timeline have scenes you can watch, but no saved moments to return to.
function oldH() { const l = S.story.map((c, i) => [c, i]).filter(([c, i]) => !c.me && !c.pt && !follows(i)).slice(-24).reverse(); return `${l.length ? `<h3 class="tl-y">Older scenes<span>Watch only, they were not kept as moments</span></h3>${l.map(([c, i]) => `<button class="tl-r old" data-a="cineat" data-v="${i}"><i></i><span class="s-t">${cardThumb(c)}</span><span class="grow"><small>${esc(c.w)}</small><b>${esc(cardLine(c))}</b></span></button>`).join('')}` : ''}<button class="btn alt wide" style="margin-top:16px" data-a="relive">${ic('redo', 19)}Live this life again from day one</button>`; }
const cpj = o => JSON.parse(JSON.stringify(o));
// Everything you told the game when this life began, ready to begin again.
function lifeMk() {
  if (S.mk0) return Object.assign(mk0(), cpj(S.mk0), { own: S.own ? '' : LS.get('rtg_me_' + S.cid) || FMEM[S.cid] || undefined, st: 'rev', src: [] }); const p = S.p, P = prof(), c0 = S.car[0], lg = Object.keys(DATA.leagues).find(k => S.lg[k]?.includes(c0?.c || S.club)) || 'ESP';
  return Object.assign(mk0(), { st: 'rev', name: p.n, nick: P.nick || S.nick || '', bio: S.bio || '', num: p.num, age: clamp(YEAR0 - p.by, 15, 35), bd: p.bd || [1, 1], h: p.h, nat: p.nat, her: P.her || '', home: p.home || '', pos: p.pos, pos2: p.pos2 || '', side: p.side, arch: p.arch, foot: p.foot, two: p.two || 0, look: p.look, face: p.face, fset: 1, dz: p.dz, tone: p.tone, own: LS.get('rtg_me_' + S.cid) || FMEM[S.cid] || undefined, dif: S.dif, agk: P.agk || 'pro', agr: P.agr || 'dad', tr: P.tr || [], li: P.li || [], idol: P.idol || [], wish: P.wish || '', dream: P.dream || '', nolove: P.nolove, sit: P.sit || 'signing', ac: P.ac || '', momk: S.momk || '', momn: S.momn || '', lg, club: c0?.c || S.club, ppl: S.chat.filter(c => !c.grp && !isRealC(c) && !isMate(c) && !/^(mom|gaffer|agent)$/.test(c.id)).slice(0, 10).map(c => ({ n: c.n, r: c.role, d: (c.d || '').replace(NOTE1, ''), tr: 70 })) });
}
Object.assign(A, {
  past() { if (!S || U.busy) return; shut(); cineClose(1); U.full = null; U.tl = 40; TLN.f = 'all'; pastV(); over.scrollTop = 0; }, tlc() { U.tl = 0; closeOver(); draw(); }, tlf(v) { TLN.f = v; U.tl = 40; pastV(); }, tlm() { pastV(1); },
  tlk() { sheet('Keep this moment', `<form id="tlk" class="stack"><label>Name it<input type="text" id="tlkn" maxlength="60" value="${esc(`${S.club}, ${dshort(today())}`)}"></label><button class="btn wide">Keep it</button></form>`); },
  tlx(v) {
    const e = tlE(v); if (!e) return; const i = S.story.findIndex(c => c.pt === e.i), life = !tlWay().has(e.i);
    sheet(e.k === 'n' ? 'The life you left' : tlD(e, 1), `<div class="tl-c"><span class="s-t">${tlIm(e)}</span><div><h3>${esc(e.k === 'n' ? `${e.c}, aged ${e.a}` : e.t)}</h3><p class="mut">${esc([e.w, e.k === 'n' ? tlD(e, 1) : `${e.c}, aged ${e.a}, rated ${e.o}`].filter(Boolean).join('. '))}</p></div></div>${e.r ? `<p class="tl-w">What happened: ${esc(e.r)}</p>` : ''}<div class="stack" style="margin-top:14px"><button class="btn wide" data-a="tlg" data-v="${e.i}">${ic('play', 20)}${life ? 'Go on with this life' : 'Play from here'}</button>${life ? '' : `<button class="btn alt wide" data-a="tlgod" data-v="${e.i}">${ic('bolt', 20)}Go back and change something first</button>`}${i >= 0 ? `<button class="btn alt wide" data-a="cineat" data-v="${i}">${ic('eye', 20)}Only watch it again</button>` : ''}</div><p class="mut sm" style="margin-top:12px">${life ? 'The life you are living now is kept too.' : 'Everything that came after stays safe under Other lives, and you can return to it whenever you want.'}</p>`);
  },
  tlg(v) { shut(); tlGo(v); }, tlgod(v) { shut(); tlGo(v, () => A.god()); },
  relive1() { const m = lifeMk(); save(); push(); shut(); closeOver(); cineClose(1); S = null; U.pf = U.pm = U.lm = null; U.snaps = []; U.mk = m; make(); $('.nb').scrollTop = 0; },
  relive() { sheet('Live this life again', `<p>The same person, the same family and friends, from the first evening. You can change anything on the way in.</p><p class="mut sm" style="margin-top:8px">The career you are playing now stays in its save.</p><button class="btn wide" style="margin-top:14px" data-a="relive1">Start again</button>`); }
});
FORMS.tlk = () => { const t = $('#tlkn').value.trim() || 'A moment'; const p = S.pt && tlE(S.pt); if (p && p.k !== 'n' && !p.kp && p.y === S.y && p.s === S.s && S.story[S.story.length - 1]?.pt === p.i) { Object.assign(p, { t, b: 1, kp: 1 }); tlSave(); } else tlAdd({ k: 'k', t, w: 'You kept this one', b: 1, kp: 1 }, JSON.stringify(S)); shut(); save(); if (U.tl) pastV(); toast('Kept.'); };
