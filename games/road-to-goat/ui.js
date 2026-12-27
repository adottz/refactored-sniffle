// Road to GOAT: the interface core. Saves, new career, story, time, writing matches.
// What is on screen lives in U. The career itself is S (engine.js). Screens: tabs.js, phone.js, matchui.js.
const $ = s => document.querySelector(s), app = $('#app'), over = $('#over'), sheetEl = $('#sheet');
const U = { tab: 'story', scr: 'home', seg: 'over', lg: null, chat: null, busy: 0, slot: 1, pf: null, pm: null, mk: null, draft: '', nego: {}, ai: true, metas: {}, wire: null, snaps: [], w: null };
const A = {};      // every button on the page: data-a="name" runs A.name(data-v, element)
const LS = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } }, del(k) { try { localStorage.removeItem(k); } catch { } } };
let DBX = null, UIDX = null, LIVE = false, READY = false;
const wide = () => innerWidth >= 980;
let tt; const toast = t => { const e = $('#toast'); e.textContent = momT(String(t)); e.className = 'on'; clearTimeout(tt); tt = setTimeout(() => e.className = '', 2800); };

// ---------- saving: this browser at once, the player's own cloud slot shortly after ----------
let dirty = 0, writing = 0, timer;
const cidOf = d => { try { const s = typeof d.j === 'string' ? JSON.parse(d.j) : d; return s.cid || s.p.n; } catch { return ''; } };
const pack = () => { if (!S.cid) { S.cid = Math.random().toString(36).slice(2, 10); fresh(); } let j = JSON.stringify(S); while (JSON.stringify(j).length > 225000 && S.story.length > 25) { S.story.splice(0, 10); j = JSON.stringify(S); } return { j, at: Date.now(), n: S.p.n, c: S.club, y: S.y, num: S.p.num, o: ovr() }; };
function save() { if (!S || SK.on) return; const pt = tlMark(), d = pack(); if (pt) tlPut(pt, d.j); if (!LS.set('rtg_s' + U.slot, JSON.stringify(d)) && !DBX && !U.full1) { U.full1 = 1; toast('This browser is out of space, so this career is not being saved.'); } LS.set('rtg_last', U.slot); U.metas[U.slot] = d; dirty = d; clearTimeout(timer); timer = setTimeout(push, 2500); }
async function push() { if (!DBX || !UIDX || !READY || !dirty || writing) return; const d = dirty, k = U.slot; dirty = 0; writing = 1; try { await DBX.doc('data/users/' + UIDX + '/slot' + k).set(d); LIVE = true; } catch (e) { LIVE = false; } writing = 0; if (dirty) timer = setTimeout(push, 2500); }
function loadMetas() { for (const k of [1, 2, 3]) { try { const d = JSON.parse(LS.get('rtg_s' + k)); if (d?.j) U.metas[k] = d; } catch { } } }
async function cloud() {
  if (!window.claude?.use) { aiState = 'off'; return; }
  claude.use('sample').then(s => { AI = momAI(s); aiState = s ? 'on' : 'off'; if (S) dock(); else if (U.mk) { readMk(); make(); } }).catch(() => aiState = 'off');
  try {
    const [d, u] = await Promise.all([claude.use('db'), claude.use('user')]); if (!d || !u) return; const id = await u.id(); if (!id) return; DBX = d; UIDX = id;
    // Nothing is written until the stored saves have really been read, so a slow start can never overwrite them.
    const q = await d.collection('data/users/' + id).get(); if (q.metadata?.fromCache) return; const was = U.slot;
    for (const x of q.docs) {
      const m = /^slot([123])$/.exec(x.id), v = m && { ...x.data() }; if (!v?.j) continue; const k = +m[1], mine = U.metas[k];
      if (S && k === was && cidOf(v) !== cidOf(S)) { const free = [1, 2, 3].find(z => !U.metas[z] && !q.docs.some(y => y.id === 'slot' + z)); U.metas[k] = v; LS.set('rtg_s' + k, JSON.stringify(v)); if (!free) { UIDX = null; toast('All three cloud saves are in use, so this career stays in this browser.'); break; } U.slot = free; save(); continue; }
      if (S && k === was && v.at > U.opened) { U.metas[k] = v; load(k); toast('Loaded your latest save.'); continue; }
      if (!mine || v.at > mine.at) U.metas[k] = v;
    }
    READY = true; LIVE = true; tlPush(); if (S) { save(); tlCloud(); } else if (!U.mk) title();
  } catch { }
}
// A save can hold a question from a scene that has been rewritten since. The words stay in your story, the old answers go.
function tidy() {
  const has = id => id === '@list' || !!sceneOf(id);
  S.story.forEach(c => { if (!c.sn) return; let ok = 0; try { const n = nodeAt(c); ok = !!n && (!c.o || n.o?.length === c.o.length); } catch { } if (ok) return; for (const k of ['sn', 'o', 'lk', 'tm']) delete c[k]; });
  S.q = (S.q || []).filter(q => q.t !== 'sc' || has(q.id)); if (S.lat) S.lat = S.lat.filter(x => has(x.id)); for (const k in S.arc || {}) if (!ARCS[k]) delete S.arc[k];
}
// Opens a saved career. Saves from the first version get real squads and a real dressing room here.
function open1(j) { const s = JSON.parse(j); if (!s?.p) throw 0; const old = !(s.v >= 2); S = s; if (old) { migrate(); S.pals = []; newRoom(); S.old1 = 1; } else fresh(); tidy(); realFix(); nmAll(); if (S.club && !S.wat) S.wat = wat0(); oneMom(); faceBack(); }
function load(k) { try { open1(U.metas[k].j); U.slot = k; U.opened = U.metas[k].at; LS.set('rtg_last', k); LS.set('rtg_s' + k, JSON.stringify(U.metas[k])); U.pf = U.pm = null; U.snaps = []; U.tab = 'story'; U.scr = 'home'; theme(); shell(); go(1); if (S.old1) { delete S.old1; sheet('Your career got bigger', `<p>${esc(S.club)} now have their real squad, with a dressing-room chat and a fight for your place.</p><p style="margin-top:8px">You no longer pick between earning it and writing it. Every match can be played, written or simmed, and you can write a single moment in the middle of a match.</p><button class="btn wide" style="margin-top:14px" data-a="shut">Carry on</button>`); } } catch (e) { console.error(e); S = null; toast('That save could not be opened.'); title(); } }

// ---------- take it back, do it again ----------
function snap(again) { const j = JSON.stringify(S); U.snaps.push({ j, again }); if (U.snaps.length > 5) U.snaps.shift(); if (again && /^(say|life)$/.test(again.k)) typedPt(again.v, j); }
function undo() { const z = U.snaps.pop(); if (!z) return null; S = JSON.parse(z.j); U.fq = U.full = null; S.sd = (S.sd ^ Date.now()) | 0; fresh(); U.pf = U.pm = U.lm = null; closeOver(); theme(); go(1); return z; }

// ---------- colours follow the club ----------
const autoLook = () => LS.get('rtg_look') === 'auto';
const isDark = () => { if (!autoLook()) return true; const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches; };
function theme(c = S?.club) {
  const k = clubOf(c), D = isDark(), st = document.documentElement.style, tint = [k.c1, k.c2].find(x => { const v = hex(x); return Math.max(...v) - Math.min(...v) > 60; }) || '#3b4a6b'; document.documentElement.classList.toggle('dk', D); const bg = D ? mix('#0b0d13', tint, .11) : '#f1f1f3';
  // At night the whole screen takes a little of the club's colour.
  for (const [n, a] of [['--bg', .055], ['--card', .13], ['--card2', .22], ['--line', .26]]) if (D) st.setProperty(n, mix({ '--bg': '#0a0c12', '--card': '#151922', '--card2': '#222836', '--line': '#2b3242' }[n], tint, a * .8)); else st.removeProperty(n);
  let a = [k.c1, k.c2].find(x => cr(x, bg) >= 3.6); if (!a) { const sat = h => { const v = hex(h); return Math.max(...v) - Math.min(...v); }; a = sat(k.c2) > sat(k.c1) ? k.c2 : k.c1; for (let i = 0; i < 9 && cr(a, bg) < 3.8; i++) a = mix(a, isDark() ? '#ffffff' : '#000000', .16); } st.setProperty('--c1', k.c1); st.setProperty('--c2', k.c2); const wh = isDark() && lum(k.c1) > .72, hd = wh ? lum(k.c2) < .72 && cr(k.c2, '#101011') > 1.6 && lum(k.c2) < .4 ? k.c2 : '#26262b' : k.c1; st.setProperty('--hd', hd); st.setProperty('--ohd', onc(hd)); st.setProperty('--on', onc(k.c1)); st.setProperty('--ac', a); st.setProperty('--ona', cr('#ffffff', a) > cr('#141414', a) ? '#ffffff' : '#141414'); const sa = h => { const v = hex(h); return Math.max(...v) - Math.min(...v); }; let q = [a, k.c1, k.c2].find(x => sa(x) > 60) || (D ? '#8fc3ff' : '#1b5fae'); for (let i = 0; i < 12 && cr(q, D ? mix('#0a0c12', tint, .05) : '#ffffff') < (D ? 7 : 5); i++) q = mix(q, D ? '#ffffff' : '#000000', .13); st.setProperty('--qt', q); }
new MutationObserver(() => { if (S) theme(); else if (U.mk) theme(U.mk.club); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { if (S) theme(); else if (U.mk) theme(U.mk.club); });

// ---------- sheets that slide up from the bottom ----------
function sheet(t, html, keep) { const y = keep ? $('.shb')?.scrollTop || 0 : 0; if (!keep) U.back = document.activeElement; sheetEl.hidden = false; sheetEl.innerHTML = `<div class="shade" data-a="shut"></div><div class="sh${keep ? ' still' : ''}" role="dialog" aria-modal="true" aria-label="${esc(t)}"><div class="shh"><h2>${esc(t)}</h2><button data-a="shut" aria-label="Close">${ic('x')}</button></div><div class="shb">${html}</div></div>`; $('.shb').scrollTop = y; if (!keep) $('.shh button').focus({ preventScroll: true }); }
function shut() { sheetEl.hidden = true; sheetEl.innerHTML = ''; U.w = null; if (U.hold) { U.hold = 0; if (M && MT.ph === 'run' && !over.hidden) loop(300); } if (U.back?.isConnected) U.back.focus({ preventScroll: true }); U.back = null; }
A.shut = shut;

// ---------- title ----------

// Reads a biography without any help: name, age, position, number, club, country, home town, people.
const DEM = 'american USA,dominican DOM,puerto rican USA,spanish ESP,spaniard ESP,french FRA,english ENG,british ENG,scottish SCO,welsh WAL,irish IRL,portuguese POR,german GER,dutch NED,italian ITA,belgian BEL,croatian CRO,norwegian NOR,turkish TUR,danish DEN,swiss SUI,swedish SWE,polish POL,serbian SRB,argentin(?:e|ian|ean) ARG,brazilian BRA,uruguayan URU,colombian COL,ecuadorian ECU,paraguayan PAR,chilean CHI,peruvian PER,venezuelan VEN,moroccan MAR,senegalese SEN,ivorian CIV,nigerian NGA,egyptian EGY,algerian ALG,cameroonian CMR,ghanaian GHA,japanese JPN,korean KOR,australian AUS,saudi KSA,mexican MEX,canadian CAN,jamaican JAM,honduran HON,haitian HAI,guatemalan GUA,salvadoran SLV,costa rican CRC,panamanian PAN,cuban CUB,nicaraguan NCA'.split(',').map(x => { const i = x.lastIndexOf(' '); return [new RegExp('\\b' + x.slice(0, i) + '\\b', 'i'), x.slice(i + 1)]; });
const POSW = [['GK', /\b(goal ?keeper|goalie|keeper|portero|gk)\b/i], ['CB', /\b(cent(?:re|er)[- ]?back|cb|defender)\b/i], ['FB', /\b(full[- ]?back|wing[- ]?back|(?:left|right)[- ]back|lb|rb)\b/i], ['DM', /\b(defensive mid\w*|holding mid\w*|cdm|number 6)\b/i], ['AM', /\b(attacking mid\w*|playmaker|cam|number ten)\b/i], ['CM', /\b(midfielder|cm|central mid\w*)\b/i], ['W', /\b(winger|wing|lw|rw|extremo)\b/i], ['ST', /\b(striker|forward|number nine|cf|st|delantero)\b/i]];
const NICK = { barca: 'Barcelona', 'barça': 'Barcelona', madrid: 'Real Madrid', 'man city': 'Manchester City', city: 'Manchester City', 'man united': 'Manchester United', 'man utd': 'Manchester United', psg: 'Paris Saint-Germain', bayern: 'Bayern Munich', juve: 'Juventus', milan: 'AC Milan', spurs: 'Tottenham', atletico: 'Atlético Madrid', dortmund: 'Borussia Dortmund', roma: 'AS Roma', miami: 'Inter Miami', leverkusen: 'Bayer Leverkusen', porto: 'FC Porto' };
function bioParse(t) {
  const o = {}, W = "[A-ZÀ-Ý][\\p{L}'’-]+", clubs = Object.values(DATA.leagues).flatMap(l => l.t.trim().split(';').map(x => x.trim().split('|')[0])), q = ' ' + nzz(t) + ' ';
  let c = clubs.filter(x => q.includes(nzz(x))).sort((a, b) => b.length - a.length)[0]; if (!c) { const n = Object.keys(NICK).sort((a, b) => b.length - a.length).find(x => new RegExp('\\b' + nzz(x) + '\\b').test(q)); c = n && NICK[n]; } if (!c) c = clubs.map(x => [x, nzz(x).split(' ').filter(w => !/^(fc|sc|ac|as|afc|cf|cd|ca|sv|vfb|vfl|tsg|fsv|rb|rc|sl|ud|sd|us|ss|ssc|1\.|st\.?|\d+|de|do|da|del|the|city|united|town|hotspur|club|real|sporting|athletic|atletico|borussia|eintracht|inter|new|west|north|red|bayer|union)$/.test(w)).join(' ')]).filter(([, k]) => k.length > 4 && new RegExp(`${t.length < 42 ? '\\b' : '\\b(?:at|for|to|join\\w*|by|with|club:?)\\s+(?:the\\s+)?(?:\\w{2,3}\\.? )?'}${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(q)).sort((a, b) => b[1].length - a[1].length)[0]?.[0]; if (c && CLUB[c]) { o.club = c; o.lg = Object.keys(DATA.leagues).find(k => DATA.leagues[k].t.split(';').some(x => x.trim().split('|')[0] === c)); if (!o.lg) delete o.club; }
  // Names are taken until the first ordinary word, so all-lowercase typing works as well.
  const STOP = /^(and|who|plays?|playing|is|wants?|for|at|number|with|a|an|my|dating|dates|born|in|he|she|they|im|i'm|i|that|trying|but|winger|striker|midfielder|defender|goalkeeper|keeper|forward|from|his|her|someone|nobody|up|around|to|of|on|was|has|had|the|year|yr|years|old|best|friend|cousin|brother|sister|agent|girlfriend|boyfriend|wife|husband|kid|new|loves?|since|because|y|de|soy|es)$/i, cap1 = x => x.replace(/(^|[\s'-])(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase()), grab = (re, n) => { const m = new RegExp(re + "\\s+((?:the\\s+)?[\\p{L}'’.-]+(?:\\s+[\\p{L}'’.-]+){0,3})", 'iu').exec(t); if (!m) return; const w = m[1].split(/\s+/), o = []; for (const x of w) { if (STOP.test(x) && !(o.length === 0 && /^the$/i.test(x))) break; o.push(x.replace(/[.,]+$/, '')); if (/[.,]$/.test(x) || o.length >= n + (/^the$/i.test(o[0]) ? 1 : 0)) break; } const r = o.join(' '); return r && !/^the$/i.test(r) ? cap1(r) : undefined; };
  const nm = grab("\\b(?:my name is|name is|name's|called|me llamo)", 3) || new RegExp(`^\\s*(${W}(?:\\s+${W}){1,2})`, 'u').exec(t)?.[1] || new RegExp(`\\b(?:I am|I'm|Im|Soy)\\s+(${W}(?:\\s+${W}){1,2})`, 'u').exec(t)?.[1]; if (nm && !clubs.some(x => nzz(x) === nzz(nm)) && !Object.values(NAT).some(x => x.n === nm)) o.name = nm.slice(0, 28);
  const a = /\b(1[89]|2[01])\b(?!\s*(?:goals|million))/.exec(t); if (a) o.age = +a[1]; const n = /(?:#|number\s+|no\.?\s*|shirt\s+|wears\s+)(\d{1,2})\b/i.exec(t); if (n && +n[1] > 0) o.num = +n[1]; const p = POSW.find(x => x[1].test(t)); if (p) o.pos = p[0];
  const d = DEM.find(x => x[0].test(t)) || Object.values(NAT).filter(x => q.includes(' ' + nzz(x.n))).map(x => [0, x.id])[0]; if (d) o.nat = d[1]; const h = grab('\\b(?:raised in|grew up in|born in|out of|from)', 2); if (h && !CLUB[h] && !/^nothing/i.test(h)) o.home = h.slice(0, 30);
  const L = grab('\\b(?:girlfriend|boyfriend|wife|husband|dating|dates|partner|in love with|love interest)(?: is| named| called|,)?', 1), who = r => grab(`\\b(?:${r})(?: is| named| called|,)?`, 2); if (L) o.love = L.slice(0, 24); const G = grab('\\bagent(?: is| named| called|,)?', 2); if (G) o.agent = G.slice(0, 24);
  o.ppl = [['Best friend', 'best friend'], ['Cousin', 'cousin'], ['Brother', 'brother'], ['Sister', 'sister'], ['Childhood friend', 'childhood friend'], ['Rival', 'rival']].map(([r, x]) => ({ r, n: who(x) })).filter(x => x.n && x.n !== L).slice(0, 4);
  if (/\b(underdog|nobody|from nothing|unknown|released|trial)\b/i.test(t)) o.talent = 'underdog'; else if (/\b(superstar|best in the world|already a star|ballon)\b/i.test(t) && !/want|dream|become/i.test(t)) o.talent = 'star'; else if (/\b(prodigy|wonderkid|phenom|next messi|generational)\b/i.test(t)) o.talent = 'prodigy'; if (/\bleft[- ]foot/i.test(t)) o.foot = 'Left'; return o;
}
// ---------- shell ----------
function shell() { app.innerHTML = `<header id="head"></header><div id="main"><div id="bgp" aria-hidden="true" hidden></div><section class="pane" id="pane"></section><aside id="side"></aside></div><div id="dock"></div><nav id="nav" aria-label="Game sections"></nav>`; draw(1); }
A.showall = () => { if (showAll()) draw(); };
const today = () => typeof dayNow === 'function' ? dayNow() : S.ps ? slotDate() : slotDate(Math.min(S.s, SLOTS.length - 1)), dshort = d => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

// ---------- story ----------

// ---------- flow ----------
function go(quiet) {
  if (!S || U.full && !over.hidden && !CN) return; if (dOn()) daySync(); for (let i = 0; i < 14; i++) { if (pend() >= 0 || U.fq) break; const r = advance(); if (r.t === 'scene') { const q = S.q.shift(), h = handle(q); if (h.full) { save(); if (CN) { U.fq = h.full; return draw(1); } full(h.full); return; } if (pend() >= 0 || h.stop) break; continue; } if (r.t === 'live') { U.pf = null; theme(); save(); openLive(); return; } if (r.t === 'match') { U.pf = r.fx; break; } if (r.t === 'must') { U.pf = null; if (!S.off.length) { S.off = [renewOffer()]; S.off[0].stay = 1; } break; } if (r.t === 'retire') { retire(1); return; } if (r.day) U.pf = nxF1()?.f || null; break; }
  if (U.pf && S.q.length && pend() < 0) U.pf = null; mdAuto(); theme(); save(); draw(1); if (S.gsc && pend() < 0 && !U.fq && !S.must && !S.over) { const t = S.gsc; delete S.gsc; setTimeout(() => { if (S && !U.busy && pend() < 0) gPlayS(t); }, 60); }
}
// The line-up for the next match is decided once, so opening and closing the preview changes nothing.
const nextM = f => { const k = dkey() + '|' + S.club + '|' + f.h + '|' + (S.dt || 0); if (!U.pm || U.pm.k !== k || U.pm.M.done || U.pm.M.min) U.pm = { k, M: mkMatch(f) }; const M1 = U.pm.M, b = mdB(); if ((M1.mdb || 0) !== b) { M1.bg += b - (M1.mdb || 0); M1.mdb = b; } return M1; };
const fin = M => { const d = S.s; finish(M); dayAfterM(M, d); U.lm = M; U.pm = null; if (M.fx.comp !== 'F') medAdd(M, d); return M; };
function simOne(f) { const M = nextM(f); autoPlay(M); return fin(M); }
const bigOne = f => f.comp !== 'F' && (f.fin || f.ko && !/Round of 32/.test(f.rd) || !f.nat && R(f.h === S.club ? f.a : f.h) > 88 || f.comp === 'T');
A.time = () => timeSheet(); A.life = v => life(v);
A.jump = v => skipTo({ w1: { weeks: 1 }, m1: { months: 1 }, five: { matches: 5 }, ps: { to: 'start' }, big: { to: 'big' }, season: { to: 'end' } }[v] || { date: v });
function historySheet() {
  const T = S.tro.concat(S.aw).sort((a, b) => b.y - a.y), sm = S.sm.slice(0, 12); sheet('Your history', `<h3>This season</h3>${sm.map((m, i) => mrow(m, i)).join('') || '<p class="mut">No matches yet.</p>'}${S.car.length ? `<h3 style="margin-top:18px">Seasons</h3>${S.car.slice().reverse().map(c => `<div class="fxr">${badge(c.c, 26)}<div class="grow"><b>${seasonName(c.y)}, ${esc(c.c)}</b><div class="mut sm">${c.ap} games, ${c.g} goals, ${c.a} assists${c.pos ? ', ' + ord(c.pos) : ''}</div></div><b>${c.o}</b></div>`).join('')}` : ''}${T.length ? `<h3 style="margin-top:18px">Honours</h3>${T.slice(0, 30).map(t => `<div class="fxr"><b class="grow">${esc(t.n)}</b><span class="mut">${t.y}</span></div>`).join('')}` : ''}${S.mem.length ? `<h3 style="margin-top:18px">Moments the story remembers</h3>${S.mem.slice().reverse().slice(0, 14).map(m => `<p class="chi">${esc(m)}</p>`).join('')}` : ''}`);
}
A.hist = historySheet;

// ---------- typing your story ----------
function wrote(f, m, told, txt) { U.pm = null; if (!atMatch()) { toMatch(1); f = U.pf || f; } const d = S.s, M = writtenMatch(f, m); dayAfterM(M, d); const bk = txt ? baitWords(M, txt) : ''; snd(m.us > m.them ? 'goal' : 'whistle'); U.lm = M; if (f.comp !== 'F') medAdd(M, d); U.pf = null; afterMatch(M, bk, told); go(); }
A.undo = () => { if (undo()) toast('Taken back.'); };
A.again = () => { const z = undo(); if (!z?.again) return; const { k, v } = z.again; if (k === 'say') send(v); else if (k === 'life') life(v); else if (k === 'skip') skipTo(v); else if (k === 'sim') A.sim(); else if (k === 'opt') { A.opt(v[1], { dataset: { i: v[0] } }); } else if (k === 'write') { U.w = v; A.wgo(); } };
A.edit = () => { const c = S.story[S.story.length - 1]; if (!c || c.me) return; sheet('Edit the story', `<form id="ed" class="stack"><textarea id="edt" rows="9" maxlength="1600" aria-label="Story text">${esc(c.t)}</textarea><button class="btn wide">Save</button><p class="mut sm">This changes the words. Scores and stats stay as they are. To change those, take it back.</p></form>`); };

// ---------- writing a match ----------
const W0 = () => ({ us: 2, th: 1, g: 1, a: 0, sc: [], red: 0, pk: 1, t: '', on: 0 });
function writeSheet(keep) {
  const f = U.pf; if (!f) return; const w = U.w = U.w || W0(), me = f.nat ? S.p.nat : S.club, op = f.h === me ? f.a : f.h, l = (f.nat ? natSquad(S.p.nat) : squadOf(S.club)).filter(p => !out4(p.k) && 'ST W AM CM'.includes(p.pos)).slice(0, 10), st = (k, lab, v) => `<div class="stp"><span>${lab}</span><button type="button" data-a="wst" data-v="${k}-" aria-label="Less: ${lab}">−</button><b>${v}</b><button type="button" data-a="wst" data-v="${k}+" aria-label="More: ${lab}">+</button></div>`, rest = Math.max(0, w.us - w.g);
  sheet('Write the match', `<form id="wf" class="stack"><p class="mut">${esc(tname(f.h))} v ${esc(tname(f.a))}. ${esc(f.name)}, ${esc(f.rd)}.</p><label>In your own words<textarea id="wt" rows="4" maxlength="900" placeholder="We go one down, I score a free kick in the 74th, then set up ${esc(l[0] ? sn(l[0].n) : 'the winner')} in stoppage time. 2-1.">${esc(w.t)}</textarea></label><p class="mut sm">Write as much or as little as you like. ${aiOn() ? 'It becomes a full match scene, with your score.' : 'The score, your goals and any names you mention are read from it.'}</p><h3>Or set the numbers</h3><div class="card p">${st('us', tname(me), w.us)}${st('th', tname(op), w.th)}${st('g', 'Your goals', w.g)}${st('a', 'Your assists', w.a)}</div>${rest ? `<div><h3>Who else scores? <span class="mut">${w.sc.length} of ${rest}</span></h3><div class="pk">${l.map(p => { const n = w.sc.filter(x => x === p.n).length; return `<button type="button" data-a="wsc" data-v="${esc(p.n)}" aria-pressed="${n > 0}">${esc(sn(p.n))}${n > 1 ? ' ×' + n : ''}</button>`; }).join('')}</div></div>` : ''}${f.ko && w.us === w.th ? `<div class="pk"><button type="button" data-a="wpk" data-v="1" aria-pressed="${w.pk === 1}">We win on penalties</button><button type="button" data-a="wpk" data-v="0" aria-pressed="${w.pk === 0}">We lose on penalties</button></div>` : ''}<button class="btn wide">Make it happen</button></form>`, keep);
}
A.write = () => { if (!U.pf || pend() >= 0 || !toMatch()) return; closeOver(); U.w = null; writeSheet(); };
A.wst = v => { const w = U.w, k = v.slice(0, -1), d = v.endsWith('+') ? 1 : -1; w.t = $('#wt').value; w.on = 1; w[k] = clamp(w[k] + d, 0, k === 'g' ? 9 : 12); if (k === 'g' && w.us < w.g + w.a) w.us = w.g + w.a; if (k === 'a' && w.us < w.g + w.a) w.us = w.g + w.a; if (k === 'us') { w.g = Math.min(w.g, w.us); w.a = Math.min(w.a, w.us - w.g); } w.sc = w.sc.slice(0, Math.max(0, w.us - w.g)); writeSheet(1); };
A.wsc = v => { const w = U.w, r = w.us - w.g; w.t = $('#wt').value; w.on = 1; if (w.sc.length >= r) { const i = w.sc.lastIndexOf(v); if (i >= 0) w.sc.splice(i, 1); else { w.sc.shift(); w.sc.push(v); } } else w.sc.push(v); writeSheet(1); };
A.wpk = v => { U.w.t = $('#wt').value; U.w.pk = +v; U.w.on = 1; writeSheet(1); };
A.wgo = () => {
  const w = U.w, f = U.pf; if (!w || !f) return; if ($('#wt')) w.t = $('#wt').value.trim(); if (!w.t && !w.on) w.on = 1; const p = w.t ? wordsMatch(w.t, 1) : null, num = { us: w.us, them: w.th, goals: w.g, assists: w.a, scorers: w.sc, won_if_level: w.pk === 1 }, m = w.on || !p ? num : p; if (w.on && p?.minutes) m.minutes = p.minutes; if (w.on && p?.red) m.red = true;
  shut(); snap({ k: 'write', v: w }); S.ideas = null; if (!w.t) return wrote(f, m, 0); S.story.push({ me: 1, t: w.t, i: S.s, y: S.y }); draw(1); if (!aiOn()) return wrote(f, m, 0, w.t);
  tellLive(`This is how the match goes: ${w.t}${w.on ? ` Final numbers, use exactly these: ${tname(f.nat ? S.p.nat : S.club)} ${w.us}, opponents ${w.th}, my goals ${w.g}, my assists ${w.a}${w.sc.length ? ', other scorers ' + w.sc.join(', ') : ''}.` : ''}`, f).then(z => { wrote(f, w.on ? { ...num, minutes: z?.minutes, rating: z?.rating, red: z?.red } : z || m, 1, w.t); }).catch(e => { if (e?.code === 'gone') return; fail(e); wrote(f, m, 0, w.t); });
};
// Reads a dictated match out of plain words, clause by clause: who scores, how many, who sets up whom, the score, the minutes.
// force: the player said this is the match, so it is never treated as a plan.
const NUMW = { a: 1, an: 1, one: 1, un: 1, uno: 1, another: 1, two: 2, dos: 2, both: 2, twice: 2, couple: 2, three: 3, tres: 3, four: 4, cuatro: 4, five: 5, cinco: 5, six: 6 }, NW = '\\d|an?|one|un|uno|another|two|dos|both|twice|couple|three|tres|four|cuatro|five|cinco|six';
const NICKP = { vini: 'vinicius', rodry: 'rodrygo', jude: 'bellingham', trent: 'alexander-arnold', valve: 'valverde', cama: 'camavinga', ode: 'odegaard', mo: 'salah', kdb: 'de bruyne', lewy: 'lewandowski', rapha: 'raphinha', kvara: 'kvaratskhelia' }, AMBN = /^(will|mark|grant|chase|rich|white|rice|cash|stones|young|long|burn|wood|king|walker|gray|ball|banks|power|cross|high|bright|best|may|fall|rob|art|bono|costa|mount|pickford)$/;
function wordsMatch(t, force) {
  const q0 = ' ' + nzz(t).replace(/[’`´]/g, "'").replace(/\s+/g, ' ') + ' ', num = x => NUMW[x] || +x || 0, hasS = /\d\s*[-–:]\s*\d/.test(q0); if (!force && !hasS && /\b(will|gonna|going to|hope|want|promise|bet|if|plan|tomorrow|should|could|dream|imagine|ready for|can'?t wait|next (game|match|week))\b/.test(q0)) return null;
  const squad = !U.pf ? [] : U.pf.nat ? natSquad(S.p.nat) : squadOf(S.club), al = []; squad.forEach((p, i) => { const l = nzz(sn(p.n)), fn = nzz(p.n.split(' ')[0]), v = [l]; if (l.includes('-')) v.push(l.split('-')[1]); if (fn.length > 3 && squad.filter(x => nzz(x.n.split(' ')[0]) === fn).length === 1) v.push(fn); for (const k in NICKP) if (NICKP[k] === l) v.push(k); v.forEach(a => { if (a.length > 1 && (!AMBN.test(a) || new RegExp('\\b' + a[0].toUpperCase() + a.slice(1)).test(t))) al.push([a, i]); }); });
  let q = q0; al.sort((a, b) => b[0].length - a[0].length).forEach(([a, i]) => { q = q.replace(new RegExp("(?<![a-z0-9@])" + a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "(?:'s)?(?![a-z])", 'g'), `@${i}@`); });
  q = q.replace(/\b(i'?m|i|me|myself|yo)\b/g, '@me@').replace(/\bmy (goal|winner|free kick|penalty|header|volley|strike)/g, '@me@ score'); for (let i = 0; i < 4; i++) q = q.replace(/(@\w+@)\s*(?:,|and|y|e|&)\s*(@\w+@)(?=\s+(?:both|each|all|score|get|got|net|bag|with)|\+|\s*(?:,|and|y|&)\s*@)/g, '$1+$2');
  // ---- goals and assists ----
  let g = 0, a = 0; const as1 = [], oth = [], mins = [], all = [], add = (w, n, l) => { for (let i = 0; i < n; i++) if (w === 'me') g++; else l.push(squad[+w].n); };
  const SC = /\b(scor(?:e|es|ed|ing)|net(?:s|ted)|equali[sz]e[sd]?|finish(?:es|ed)?|convert(?:s|ed)?|tap(?:s|ped)? (?:it )?in|head(?:s|ed)? (?:it |one )?(?:home|in)|bur(?:y|ies|ied)|(?:win|wins|won) it|marc[oaó]|met[eoi]|anot[oaó])\b/, FAN = /\b(curl|volley|smash|slot|chip|dink|rip|blast|explode|bang|roof|thunder|drill|rifle|lash|bend|bent|fire|hit)\w* .{0,30}?\b(in|home|top|corner|net|bins|goal|screamer|banger|worldie|winner|past the keeper)\b/, GT = new RegExp(`\\b(?:get|gets|got|bag|bags|bagged|hit|hits|grab|grabs|grabbed|have|has|had|with|hago|hace)\\b (?:\\w+ )?(?:(${NW}) (?:goals?|goles|of them|back|late)|(${NW})(?= *$| (?:we|in|at|too|as|and|to|each)\\b)|(?:the|a|an) (?:\\w+ )?(?:winner|equali[sz]er|goal|opener|penalty|tap in|header|free kick)|un gol)`), NO = new RegExp(`(?:\\b(${NW}) )(?:\\w+ )?(?:goals?|goles|gol|bangers?|screamers?|worldies?)\\b`), AV = /\b(assist(?:s|ed)?(?! *(?:,|$|too|as well|in the))|set(?:s|ting)? (?:\w+ |@\w+@ )?up|cross(?:es|ed)? (?:it )?(?:to|for)|pass(?:es|ed)? (?:it )?to|feeds?|fed|finds?|found|plays? (?:\w+ )?in|slides? (?:\w+ )?in|tees? (?:\w+ )?up|squares? (?:it )?(?:to|for)|asisto|asiste)\b/, AN = new RegExp(`\\b(${NW}) assists?\\b`);
  let carry = null, last = null; q.split(/[.;!?\n]/).forEach(sen => {
    let plain = 0, fancy = 0; sen.split(/,|\b(?:then|but|while|before|luego|pero)\b|\band\b|\by\b|(?=\bwe\b)|(?=\bthey\b)|(?=\bganamos\b)|(?=\bperdemos\b)/).forEach(c => {
      if (!c || !c.trim()) return; const who = i => [...c.slice(0, i).matchAll(/@\w+@(?:\+@\w+@)*/g)].pop()?.[0].match(/\w+/g), after = i => /@\w+@(?:\+@\w+@)*/.exec(c.slice(i))?.[0].match(/\w+/g), team = /^\s*(we|they|ganamos|perdemos)\b/.test(c), hs = /hat[- ]?trick|triplete/.test(c) ? 3 : /\b(brace|doblete)\b/.test(c) ? 2 : 0, av = AV.exec(c), an = AN.exec(c), sv = SC.exec(c), gt = GT.exec(c), no = NO.exec(c), fa = FAN.exec(c); if (team && !/@/.test(c)) { carry = last = null; return; }
      const g0 = g; if (av && !(an && an.index <= av.index)) { const s = who(av.index) || carry, z = after(av.index), n = /\b(twice|both)\b/.test(c) ? 2 : 1; if (z?.includes('me') && !s?.includes('me')) { g += n; plain++; } else if (s?.includes('me')) { a += n * (z?.length || 1); z?.forEach(w => add(w, n, as1)); } else z?.forEach(w => add(w, n, oth)); }
      else if (hs || sv || gt || no) { const ix = Math.min(...[hs ? c.search(/hat|brace|doblete|triplete/) : undefined, sv?.index, gt?.index, no?.index].filter(x => typeof x === 'number')), s = who(ix + 1) || carry || (hs || /\b(marco|meto|anoto|hago)\b/.test(c) ? ['me'] : null) || (team ? null : after(0)); let n = hs || num(no?.[1]) || num(gt?.[1] || gt?.[2]) || 0; if (!n && sv) n = num(new RegExp(`^ *(?:\\w+ )??(${NW})\\b(?! ?(?:yards?|metres?|meters?|min|m\\b|st|nd|rd|th|'|[-–:] ?\\d))`).exec(c.slice(sv.index + sv[0].length))?.[1]) || 1; (s || []).forEach(w => add(w, n || 1, oth)); if (s?.includes('me')) plain++; last = s; }
      else if (last && /^ *(?:the )?\d+(?:st|nd|rd|th|')/.test(c)) last.forEach(w => add(w, 1, oth));
      else if (fa) { const s = who(fa.index) || carry; if (s?.includes('me')) fancy++; else s?.forEach(w => add(w, 1, oth)); }
      if (an) { const s = who(an.index) || carry; if (!s || s.includes('me')) a += num(an[1]); } else if (/@me@.*\bassist *(,|$|too|as well|in the)/.test(c)) a++;
      const mm = []; for (const m of c.matchAll(/(\d{1,3})\s*\+\s*(\d)\b|(\d{1,3})(?:'|st|nd|rd|th)(?!\w| ?(?:goal|half|place|title|season|match|game|assist|time|yard))|\bminute (\d{1,3})|(\d{1,3}) ?min(?:ute)?s? (?:left|to go)/g)) mm.push(m[1] ? Math.min(120, +m[1] + +m[2]) : m[5] ? 90 - m[5] : +(m[3] || m[4])); if (/last minute|stoppage|injury time|at the death|last kick/.test(c)) mm.push(ri(91, 94)); const ok = mm.filter(x => x > 0 && x <= 120); all.push(...ok); if (g > g0 || fa && (who(fa.index) || carry)?.includes('me')) mins.push(...ok);
      const l = who(c.length); if (l) carry = l;
    }); if (!plain && fancy) g++;
  });
  // ---- the score ----
  const part = [], fin = []; for (const m of q0.matchAll(/(?<!\d)(\d{1,2})\s*(?:[-–:]|to|a)\s*(\d{1,2})(?![\d+'])/g)) { if (+m[1] > 15 || +m[2] > 15) continue; const b = q0.slice(Math.max(0, m.index - 22), m.index), e = q0.slice(m.index + m[0].length, m.index + m[0].length + 22); (/\b(go|goes|went|are|were|going) (?:\w+ )?(up|down|ahead|behind)( by)? *$|\b(down|trailing|from|half-?time|at half|at the break|leading|start)( at)? *$/.test(b) || /^ *(down|up)?,? *(at half|at the break|at ht|half-?time|ht\b|then |early|after \d)/.test(e) ? part : fin).push([+m[1], +m[2]]); }
  const lose = /\b(lose|lost|defeat|beaten|we go out|knocked out|perdemos|perdimos)\b|\b(get|got|getting|are) (\w+ )?(cooked|smoked|battered|destroyed|thrashed|humbled|spanked|killed)\b/.test(q0), draw = /\b(draw|drew|level at the end|finish(es)? level|share the points|empatamos|empate|tie)\b/.test(q0), win = /\b(win|won|wins|beat|victory|comeback|we go through|ganamos|ganar)\b|\bwe (?!get|got|are|were)(\w+ )?(smash|cook|destroy|batter|thrash|spank|smoke|kill|demolish)/.test(q0) && !/\b(lose|lost)\b/.test(q0), L = fin[fin.length - 1]; const named = as1.concat(oth);
  if (!L && !g && !a && !named.length && !lose && !draw && !win) return null; let h, l; const mine = g + Math.max(a, named.length), dn = Math.max(0, ...part.map(p => Math.min(p[0], p[1]) === 0 && /\bthey (go|are|went)|\bdown|behind|trailing|from/.test(q0) ? Math.max(...p) : 0), /\b(one|1)[- ](nil )?down\b/.test(q0) ? 1 : 0, /\b(two|2) down\b/.test(q0) ? 2 : 0);
  if (L) { h = Math.max(...L); l = Math.min(...L); if (lose && !win || !win && L[0] < L[1] && g + a <= L[0]) [h, l] = [l, h]; h = Math.max(h, Math.min(12, g + a)); }
  else { h = Math.max(mine, win ? 1 : 0); l = draw ? (h = Math.max(h, dn)) : lose ? h + (chance(.6) ? 1 : 2) : ri(0, Math.max(0, h - 1)); if (!draw && !lose && /winner|win it|to win/.test(q0)) { h = Math.max(h, dn + 1); l = h - 1; } else if (!draw && !lose && dn) { h = Math.max(h, win ? dn + 1 : dn); l = Math.max(dn, l); } if (force && !mine && !win && !draw && !lose) h = l = 0; }
  const pk = /\b(on|in|after|win|won|lose|lost)\b[^.]{0,20}\b(penalties|pens|the shootout|penales)/.test(q0); a = Math.min(a, h - g);
  return { us: h, them: l, goals: g, assists: a, minutes: mins.length ? mins : g === 1 && all.length === 1 ? all : mins, scorers: named.slice(0, Math.max(0, h - g)), red: /@me@[^.]{0,25}(red card|sent off)|@me@ see red\b/.test(q), won_if_level: pk ? !lose : lose ? false : true };
}

// ---------- live narrator plumbing ----------
const aiOn = () => aiState === 'on' && AI && U.ai;
const askQ = (p, ms = 45000) => { const c = new AbortController(), k = setTimeout(() => c.abort(), ms); return AI.json(p, { cache: false, modelTier: 'default', signal: c.signal }).finally(() => clearTimeout(k)); };
function fail(e) { const c = e?.code; if (c === 'not_granted' || c === 'capability_disabled') { aiState = 'off'; toast('Live narrator is off. The built-in story takes over.'); } else if (c === 'rate_limited') toast('Live narrator is resting. The built-in story answered this one.'); else toast('The live narrator missed that. The built-in story answered.'); }

// ---------- actions ----------
Object.assign(A, {
  load: v => load(+v), tab(v) { U.tab = v; if (v === 'chats') { U.scr = 'chats'; U.chat = null; } if (v === 'phone' && /chat/.test(U.scr)) U.scr = 'home'; draw(v === 'story'); if (v !== 'story') $('#pane').scrollTop = 0; if (v === 'story') U.read = 0; },
  opt(v, e) { const i = +e.dataset.i, c = S.story[i]; if (!c?.o) return; if (c.lk?.[+v]) return toast(c.lk[+v]); const gm = c.sn && nodeAt(c).o[+v][3]?.mini; if (gm && !U.mres) return playGame(gm[0], { story: 1, ...val(gm[1]) }, r => { U.mres = r.w ? 'w' : 'l'; if (CN) CN.adv = 1; A.opt(v, { dataset: { i: String(S.story.indexOf(c)) } }); }); showAll(); snd('pick'); snap({ k: 'opt', v: [i, v] }); const r = chooseEvent(c, +v); if (r?.no) { U.snaps.pop(); return toast(r.no); } go(); }, go: () => go(),
  sim() { if (!U.pf || pend() >= 0 || !toMatch()) return; showAll(); snap({ k: 'sim' }); const m = simOne(U.pf); snd(m.win > 0 ? 'goal' : 'whistle'); U.pf = null; afterMatch(m, ''); afterBeat(m); go(); },
  idea(v, e) { send(e.textContent); },
  retell() { const c = S.story[S.story.length - 1]; if (!c?.mk || U.busy) return; snap(0); c.mk = 0; tellLive('Notes: ' + bare(c.t), null, 'match').then(() => { save(); draw(1); }).catch(e => { if (e?.code === 'gone') return; c.mk = 1; fail(e); draw(1); }); },
  menu() { sheet('Menu', `<div class="stack"><button class="btn wide" data-a="god">${ic('bolt', 20)}God mode</button><button class="btn alt wide" data-a="circle">${ic('user', 20)}Your people</button>${adult() && !prof().nolove ? `<button class="btn alt wide" data-a="dates">${ic('heart', 20)}Dating</button>` : ''}<button class="btn alt wide" data-a="time">${ic('ff', 20)}Move time on</button><button class="btn alt wide" data-a="past">${ic('undo', 20)}Go back in time</button><button class="btn alt wide" data-a="hist">${ic('story', 20)}Your history</button><button class="btn alt wide" data-a="looks">${ic('user', 20)}Change your look</button><button class="btn alt wide" data-a="appm" data-v="set">${ic('gear', 20)}Settings and saves</button><button class="btn alt wide" data-a="title">Save and go to the title screen</button></div><p class="mut sm" style="margin-top:12px">${LIVE ? 'Saved to your account.' : 'Saved in this browser.'}</p>`); },
  appm(v) { shut(); closeOver(); A.app(v); }, close: () => closeOver(), title() { if (S) { save(); push(); } S = null; U.mk = null; U.pf = U.pm = U.lm = null; U.snaps = []; shut(); closeOver(); cineClose(1); document.documentElement.removeAttribute('style'); title(); },
  retire: () => retire(0), unret() { S.over = 0; closeOver(); go(); }
});
function closeOver() { over.hidden = true; over.innerHTML = ''; }

// ---------- events ----------
const FORMS = {
  cmp: () => send($('#say').value),
  ed() { const c = S.story[S.story.length - 1], t = $('#edt').value.trim(); if (t) { c.t = t; c.mk = 0; save(); } shut(); draw(1); }, wf: () => A.wgo()
};
document.addEventListener('click', e => { ac(); const b = e.target.closest('[data-a]'); if (b) { if (b.disabled) return; if (CN && LEAVE.has(b.dataset.a)) cineClose(1); A[b.dataset.a]?.(b.dataset.v, b); return; } if (S && e.target.closest('.st .tx, .st .shot') && showAll()) return draw(); const g = e.target.closest('#goal'); if (g && aim) aimAt(g, e); });
document.addEventListener('submit', e => { e.preventDefault(); FORMS[e.target.id]?.(e.target); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!sheetEl.hidden) shut(); return; } if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && /^(say|ctext|wmt)$/.test(e.target.id)) { e.preventDefault(); e.target.form.requestSubmit(); } });
// Sending keeps the keyboard up.
document.addEventListener('mousedown', e => { if (e.target.closest?.('#cf button[type=submit]')) e.preventDefault(); });
document.addEventListener('input', e => { const t = e.target; if (t.id === 'say') U.draft = t.value; if (t.id === 'ctext') { U.cd = t.value; t.style.height = 'auto'; t.style.height = Math.min(120, Math.max(46, t.scrollHeight + 2)) + 'px'; } if (t.id === 'm-name' && $('#pn')) $('#pn').textContent = t.value || 'Your name'; if (t.id === 'm-num' && $('#pnum')) $('#pnum').textContent = t.value; if (t.id === 'm-name' || t.id === 'm-num') { clearTimeout(U.mkt); U.mkt = setTimeout(() => { const b = $('.mkb'); if (!U.mk) return; const n = $('#m-name') ? $('#m-name').value.trim() : U.mk.name; if (b) { b.innerHTML = kit('shirt', U.mk.club, clamp(+($('#m-num')?.value || U.mk.num) || 10, 1, 99), n ? sn(n) : '', 0); } }, 260); } if (t.id === 'n-w') $('#nw').textContent = money(+t.value * 100); });
const CHG = { lgsel(t) { U.lg = t.value; draw(); } };
document.addEventListener('change', e => { const f = CHG[e.target.id] || CHG[e.target.dataset?.c]; if (f) f(e.target); });
let ww = wide(); addEventListener('resize', () => { if (S && ww !== wide()) { ww = wide(); draw(); } });
addEventListener('pagehide', () => { if (S) save(); });
