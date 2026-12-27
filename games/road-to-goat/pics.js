// Road to GOAT: photos. Portraits of invented people, places, and shirts painted in any club's colours on the fly.
// Real footballers and coaches never get a face here: they are shown by their club shirt or a place.
const HAVE = new Set('f1 f2 f3 f4 f5 f6 f7 f8 f9 f10 f11 f12 f13 f14 f15 f16 f17 f18 f19 g1 g2 g3 g4 g5 g6 g7 g8 g9 y1 y2 y3 y4 y5 y6 y7 y8 y9 y10 y11 y12 y13 y14 y15 y16 y17 mo1 mo2 mo3 mo4 da1 da2 ag1 ag2 co1 co2 co3 co4 jo1 ph1 title cup plate medal ride watch villa tunnel dressing train press pent dinner car jet court physio studio party gold flares kitchen beach street net bench bus airport papers tv market chapel mosque music boxing ward shelter barber carpark classroom lake stands bedroom morn mornh k1 k2 k3 k4 k5 k6 condo studiof townh villa2 hotel tenem paps police hospital grave lawyer backroom ultras busjam faceoff bait cleared tifo tennis courtside nyc malecon club boat'.split(' '));
// A face can carry a recipe: g1 is the portrait as drawn, g1_5_0 the same person with skin 5 and hair 0 (x = as drawn).
const fcOwn = id => /^(data|blob):/.test(id), fcB = id => { id = String(id ?? ''); return fcOwn(id) ? id : id.split('_')[0]; }, FCE = id => FACES[fcB(id)], fcR = id => { const [f, s, h] = String(id ?? '').split('_'); return { f, s: s > '' && s !== 'x' ? +s : -1, h: h > '' && h !== 'x' ? +h : -1 }; }, fcId = r => r.s < 0 && r.h < 0 ? r.f : `${r.f}_${r.s < 0 ? 'x' : r.s}_${r.h < 0 ? 'x' : r.h}`;
const IMG = id => fcOwn(id) ? id : 'img/' + (PLACES[id] && !HAVE.has(id) ? PLACES[id].find(x => HAVE.has(x)) || 'flares' : fcB(id)) + '.webp';
// Portrait: [gender, skin tone 0-5, what you see]. The description helps the live narrator pick one for a new person.
const FACES = {
  f1: ['f', 3, 'big dark curls, gold hoops, candlelit restaurant'], f2: ['f', 5, 'long braids, camel coat, neon street'], f3: ['f', 2, 'brown updo, sunglasses, old-town balcony'], f4: ['f', 1, 'black bob, grey scarf, snow'], f5: ['f', 0, 'red hair, freckles, denim jacket, beach'], f6: ['f', 2, 'long dark hair, car at night'], f7: ['f', 3, 'dark updo, black turtleneck, rainy window over the city'],
  f8: ['f', 2, 'sun-streaked waves, laughing, beach bar'], f9: ['f', 5, 'short natural hair, black blazer, gallery'], f10: ['f', 0, 'blonde, navy turtleneck, foggy harbour'], f11: ['f', 3, 'long dark braid, mustard sweater, bookshop'], f12: ['f', 1, 'dark bob, red lipstick, trench coat, cafe'], f13: ['f', 4, 'curly bun, freckles, headphones, night train'],
  f14: ['f', 4, 'nurse, messy dark bun, scrubs, hospital corridor'], f15: ['f', 5, 'short bleached hair, headphones, DJ, red lights'], f16: ['f', 2, 'black fringe, tattooed neck and arms, grey t-shirt'], f17: ['f', 3, 'big curly dark hair, hoops, yellow shirt, sunny street'], f18: ['f', 0, 'auburn waves, round glasses, green coat, café'], f19: ['f', 1, 'sleek black hair, cream blazer, gallery'],
  g1: ['m', 3, 'fresh fade, grey hoodie, basketball court'], g2: ['m', 5, 'short twists, laughing, barbershop'], g3: ['m', 2, 'messy dark hair, stubble, leather jacket, bar'], g4: ['m', 3, 'dark curls, denim jacket, rooftop'], g5: ['m', 1, 'glasses, black turtleneck, music studio'], g6: ['m', 0, 'light brown hair, scarf, rainy street'],
  g7: ['m', 5, 'long dreadlocks, denim shirt, music studio'], g8: ['m', 2, 'slick hair, bomber jacket, taco stand'], g9: ['m', 5, 'round glasses, cream sweater, bookshelves'],
  mo1: ['f', 2, 'mother, dark hair up, apron, steaming kitchen'], mo2: ['f', 4, 'mother, short natural hair, purple coat, church'], mo3: ['f', 0, 'mother, greying blonde hair, cardigan'], mo4: ['f', 1, 'mother, short black hair, small restaurant'], da1: ['m', 2, 'father, moustache, work jacket, garage'], da2: ['m', 4, 'father, grey beard, flat cap'],
  ag1: ['m', 1, 'agent, navy suit, on the phone, hotel lobby'], ag2: ['f', 1, 'agent, black blazer, office at night'], jo1: ['f', 1, 'journalist, notebook, press room'], ph1: ['m', 2, 'physio, grey polo, treatment room'], co1: ['m', 2, 'coach, shaved head, beard, training pitch'], co2: ['m', 0, 'coach, glasses, ginger hair, green parka'], co3: ['m', 5, 'coach, beard, black overcoat, dugout'], co4: ['m', 2, 'coach, bald, white moustache, tracksuit'],
  k1: ['m', 3, 'a kid with big loose curls'], k2: ['m', 3, 'a kid with a short fade'], k3: ['m', 3, 'a kid with a round afro'], k4: ['f', 3, 'a kid with two curly puffs'], k5: ['m', 3, 'a kid with straight hair in the eyes'], k6: ['f', 3, 'a kid with a long braid'],
  y1: ['m', 3, 'curly fade'], y2: ['m', 5, 'buzz cut'], y3: ['m', 2, 'wavy dark hair'], y4: ['m', 5, 'short dreads'], y5: ['m', 1, 'light brown hair'], y6: ['m', 1, 'textured black hair'], y7: ['m', 2, 'bleached buzz cut'], y8: ['m', 5, 'short afro'], y9: ['m', 2, 'tight curls and beard'], y10: ['m', 4, 'cornrows'], y11: ['m', 3, 'thick black hair and beard'], y12: ['m', 3, 'long curls in a bun, moustache'], y13: ['m', 3, 'long loose curls, moustache'], y14: ['m', 3, 'long curls tied back, moustache'], y15: ['m', 3, 'half-up long curls, moustache'], y16: ['m', 3, 'long curls in a bun, thin beard'], y17: ['m', 3, 'long curls with a headband, moustache']
};
const FID = p => Object.keys(FACES).filter(k => p.test(k) && HAVE.has(k)), YOUNG = FID(/^y/), WOMEN = FID(/^f/), MEN = FID(/^g/), MOMS = FID(/^mo/), DADS = FID(/^da/), BOSSES = FID(/^co/), TALKERS = FID(/^(ag|jo|ph)/);
const SKINS = ['#f4cbab', '#e6b48c', '#d09a6d', '#b07a4e', '#825033', '#57331f'];
const FCC = new Map(), FCX = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const px = (id, cls = '', alt = '') => { let u = IMG(id), w = ''; if (!fcOwn(String(id)) && /_/.test(id)) { const k = id + (/\bav\b/.test(cls) && !/\b(?:xl|big)\b/.test(cls) ? '@s' : ''); u = FCC.get(k) || FCX; if (u === FCX) w = ` data-fc="${esc(k)}"`; } return `<img class="px ${cls}" src="${esc(u)}"${w} alt="${esc(alt)}" ${w ? '' : 'loading="lazy" '}decoding="async">`; };

// ---------- you ----------
// Old saves described a drawn face: hair and skin pick the closest portrait.
const faceFrom = (l = {}) => { const h = l.h ?? 1, s = l.s ?? 3; return h === 6 ? 'y4' : h === 5 ? 'y10' : h === 4 ? 'y8' : (l.c ?? 0) > 3 && s < 4 ? 'y7' : s > 3 ? (h ? 'y4' : 'y2') : l.b === 2 ? (s > 2 ? 'y11' : 'y9') : s < 2 ? ((l.c ?? 0) > 0 ? 'y5' : 'y6') : h === 3 || h === 7 ? 'y3' : 'y1'; };
const myFace = () => S.p.face === 'own' ? FMEM[S.cid] || LS.get('rtg_me_' + S.cid) || S.p.face0 || 'y1' : S.p.face || (S.p.face = faceFrom(S.p.look));
const myTone = () => S.p.tone ?? FACES[S.p.face]?.[1] ?? S.p.look?.s ?? 3;
const meAv = (cls = '') => px(myFace(), 'av ' + cls);

// ---------- everybody else ----------
const FEM = /^(ana|maria|mia|lena|luna|emma|ella|eva|zoe|chloe|noor|noa|ines|carmen|raquel|isabel|miriam|ruth|grace|alice|jade|jasmine|yasmin|destiny|brooke|paige|faith|hope|skye?|riley|aaliyah|beatriz|abigail|rachel|megan|lauren|kaitlyn|kate|jane|rose|claire|nicole|michelle|charlotte|margot|camille|solange|ingrid|astrid|freya|siobhan|niamh|mercedes|dolores|pilar|consuelo|rocio|belen|flor|sol|nour|mom|mum|mama|grandma|abuela|aunt|tia|ashley|brittany|kimberly|jennifer|scarlett|harper|madison|addison|avery|taylor|quinn|jordyn|kylie|kelly|holly|molly|lily|ruby|emily|amy|daisy|lucy|sophie|sofie|zoey|chelsea|courtney|savannah|val|vale)$/, MALE = /^(luca|nicola|andrea|joshua|noah|elijah|ezra|dakota|mustafa|musa|isa|costa|garcia|issa|moussa|sacha|sasha|mika|kai|mattia|elia|tobia|juma|kobina|yaya|dre|tito|nico|leo|theo)$/;
const isFem = n => { const f = nzz(n || '').split(/[\s-]/)[0]; return FEM.test(f) || isFemN((n || '').split(' ')[0]) || !MALE.test(f) && /(a|ia|elle|ette|ine|lyn|lynn|isse|ah|ie|ey)$/.test(f) && !/(ey|ie)$/.test(f) || /(elle|ette|lynn?|ina|isha|esha)$/.test(f); };
const used = () => new Set(S.chat.map(c => c.pic).concat(Object.values(S.npc || {}).map(n => n.pic), Object.values(S.cast || {}), myFace()).map(fcB));
// First guess for a contact's photo. Family looks like you, everybody else like where they are from. You can change anybody.
const FAMLY = /\b(mom|mum|mother|mama|dad|father|stepdad|brother|sister|twin|cousin|aunt|uncle|grand\w*|abuel[ao]|ti[ao]|son|daughter|nephew|niece)\b/;
function guessPic(c) {
  const r = nzz(c.role + ' ' + (c.d || '')), h = hsh(c.n + c.id), t = S ? myTone() : 3, u = used(), near = l => { const z = l.filter(x => !u.has(x)); return z.length ? z : l; }, tn = l => near(l).slice().sort((a, b) => Math.abs(FACES[a][1] - t) - Math.abs(FACES[b][1] - t))[0], pk = l => { const z = near(l); return z[h % z.length]; }, w = nzz(c.role), L = S && readLook((c.d || '') + '. ' + (c.role || '')) || {};
  const fin = f => { const s = L.s ?? (S && FAMLY.test(w) && !/step/.test(w) ? clamp(skMe() + [0, 0, 0, -1, 1][h % 5], 0, 7) : -1), q = L.h ?? -1; return FBASE[f] ? fcId({ f, s: s === skN(f) ? -1 : s, h: q }) : f; };
  if (c.id === 'mom' || /\b(mom|mother|aunt|grandma|abuela|tia)\b/.test(r)) return fin(tn(MOMS)); if (/\b(dad|father|uncle|grandfather|abuelo|tio)\b/.test(r)) return fin(tn(DADS)); const f = isFem(c.n);
  if (/\bagent\b/.test(r)) return f ? 'ag2' : 'ag1'; if (/\b(journalist|reporter|press|media|presenter)\b/.test(w)) return 'jo1'; if (/\b(physio|doctor)\b/.test(w)) return 'ph1'; if (/\bcoach\b/.test(w)) return pk(BOSSES);
  if (/\b(brother|sister|cousin|childhood|twin|block|best friend)\b/.test(r)) { const l = near(/sister/.test(r) || f && !/brother/.test(r) ? WOMEN : MEN).slice().sort((a, b) => Math.abs(FACES[a][1] - t) - Math.abs(FACES[b][1] - t)); return fin(l[h % Math.min(3, l.length)]); } return fin(pk(f ? WOMEN : MEN));
}
const realCoach = n => Object.values(DATA.coaches || {}).some(x => (Array.isArray(x) ? x[0] : x) === n || String(x).split('|')[0] === n);
const findP = n => { if (!S || !n) return null; const k = S.club + S.y + '.' + S.s; if (!findP.c || findP.k !== k) { findP.k = k; findP.c = new Map(); squadOf(S.club).concat(S.cap ? natSquad(S.p.nat) : []).forEach(p => { if (!findP.c.has(p.n)) findP.c.set(p.n, p); if (!findP.c.has(sn(p.n))) findP.c.set(sn(p.n), p); }); } return findP.c.get(n) || null; };
// A footballer: real ones by their shirt, generated ones by a portrait.
const pAv = (p, cls = '', c) => isReal(p.k) ? kit('mini', c || clubOfP(p.k) || S.club, numOf(p) || '', sn(p.n), 0, 'av ' + cls, 176, 176) : px(mug(p.k || p.n, p.nat), 'av ' + cls);
const picOf = c => c.pic === 'own' ? LS.get('rtg_c_' + S.cid + '_' + c.id) || (c.pic = guessPic({ ...c, pic: 0 })) : c.pic || (c.pic = guessPic(c));
const isMate = c => c.k || c.id === 'pal' || /^f\d/.test(c.id);
// Real people in your phone: team-mates and most head coaches. They text, they never get a face or a voice.
const isRealC = c => isMate(c) ? (p => p ? isReal(p.k) : true)(findP(c.n)) : c.id === 'gaffer' ? !!S.mgr.real : false;
function cav(c, cls = '') {
  if (c.id === 'crew') return crewAv(cls); if (c.grp) return kit('mini', S.club, S.p.num, onBack(), 0, 'av ' + cls, 176, 176); if (c.pic && !isMate(c)) return px(picOf(c), 'av ' + cls);
  if (isMate(c)) { const p = findP(c.n); return p ? pAv(p, cls) : kit('mini', S.club, '', sn(c.n), 0, 'av ' + cls, 176, 176); } if (c.id === 'gaffer' && isRealC(c)) return px('bench', 'av ' + cls); return px(picOf(c), 'av ' + cls);
}
const ABS = ['flares', 'street', 'net', 'court', 'tunnel', 'beach', 'papers', 'bus', 'party', 'pent', 'train', 'dressing', 'airport'];
// A round picture for any name in a feed: you, your people, players, or an account with a picture of a place.
const ini = (n, s = '') => { if (n === S.p.n || n === last()) return meAv('rd ' + s); const c = S.chat.find(x => x.n === n && !x.grp) || S.chat.find(x => !x.grp && !isMate(x) && x.n.split(' ')[0] === n); if (c) return cav(c, 'rd ' + s); const q = npcOn(n); if (q) return px(q.pic, 'av rd ' + s); const p = findP(n); if (p) return pAv(p, 'rd ' + s); if (CLUB[n]) return kit('mini', n, '', '', 0, 'av rd ' + s, 176, 176); return `<span class="av rd nob ${s}">${ic('user', 20)}</span>`; };
// Somebody the story brought in, who isn't in your phone.
const npcOn = n => { const p = typeof npcAt === 'function' ? npcAt(n) : null; return p && p.pic ? p : null; };

// ---------- shirts ----------
// Where the name and number sit in each photo: centre x, name y, number y, number size, tilt, shirt box.
const SHOT = {
  shirt: { w: 640, h: 640, x: 320, n: 150, u: 312, z: 232, b: [70, 40, 510, 640] }, mini: { f: 'shirt', w: 640, h: 640, x: 320, n: 0, u: 300, z: 350, b: [70, 40, 510, 640], cut: [62, 34, 516, 516] },
  arms: { w: 860, h: 860, x: 432, n: 432, u: 610, z: 236, b: [95, 310, 675, 600], s: 1 }, walk: { w: 864, h: 770, x: 436, n: 340, u: 486, z: 186, b: [195, 240, 475, 560], s: 1 }, slide: { w: 900, h: 750, x: 402, n: 308, u: 402, z: 128, b: [200, 236, 420, 520], s: 1, r: -.02 }
};
const IM = {}, KC = new Map(), getIm = n => IM[n] || (IM[n] = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'img/' + n + '.webp'; }));
// A new shirt every summer (nations: every second one). The colours are the club's; the cut belongs to the year.
const KITD = ['pin', 'hoop', 'yoke', 'sleeve', 'side', 'fade', 'slash', 'check', 'hem', 'plain'], kitY = (c, y = S?.y || 0) => y <= YEAR0 ? 0 : NAT[c] ? y - y % 2 > YEAR0 ? y - y % 2 : 0 : y, kitD = (c, y) => y ? KITD[(hsh(c + 'kit') + y * 3) % KITD.length] : '';
const kit = (shot, club, num, name, tone, cls = '', w = 0, h = 0, yr) => { const s = SHOT[shot], ky = yr ?? kitY(club); return `<canvas class="kt ${cls}" width="${w || s.w}" height="${h || s.h}" data-kit="${esc(JSON.stringify([shot, club, num, name, tone, ...(ky ? [ky] : [])]))}" role="img" aria-label="${esc((name ? name + ', ' : '') + tname2(club) + ' shirt' + (num ? ', number ' + num : ''))}"></canvas>`; };
const tname2 = c => NAT[c]?.n || c;
// What this year's designer did to it.
function kitCut(x, D, k, s, tn) {
  const [bx, by, bw, bh] = s.b, plain = !/[shvd]/.test(k.k), e = Math.min(bh, s.h - by), acc = a => { x.globalAlpha = a; x.fillStyle = k.c2; }; x.save();
  if (D === 'pin' && plain) { acc(.55); for (let i = 1; i < 16; i++) x.fillRect(bx + i * bw / 16 - bw * .003, by, bw * .006, bh); } else if (D === 'hoop' || D === 'pin') { x.fillStyle = tn + '.1)'; for (let i = 0; i < 9; i += 2) x.fillRect(0, by + i * e / 9, s.w, e / 9); }
  if (D === 'yoke') { acc(1); x.beginPath(); x.moveTo(0, 0); x.lineTo(s.w, 0); x.lineTo(s.w, by + e * .05); x.quadraticCurveTo(bx + bw / 2, by + e * .2, 0, by + e * .05); x.fill(); } if (D === 'sleeve') { acc(1); x.fillRect(0, 0, bx + bw * .13, by + e * .62); x.fillRect(bx + bw * .87, 0, s.w, by + e * .62); }
  if (D === 'side') { acc(1); [bx + bw * .15, bx + bw * .8].forEach(v => x.fillRect(v, by + e * .3, bw * .05, bh)); } if (D === 'fade') { const g = x.createLinearGradient(0, by + e * .35, 0, by + e); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, plain ? k.c2 : 'rgba(0,0,0,.45)'); x.globalAlpha = plain ? .8 : 1; x.fillStyle = g; x.fillRect(0, 0, s.w, s.h); }
  if (D === 'slash') { x.fillStyle = tn + '.12)'; for (let i = -3; i < 8; i += 2) { x.beginPath(); x.moveTo(bx + i * bw / 6, by); x.lineTo(bx + (i + 1) * bw / 6, by); x.lineTo(bx + (i + 3) * bw / 6, by + e); x.lineTo(bx + (i + 2) * bw / 6, by + e); x.fill(); } } if (D === 'check') { x.fillStyle = tn + '.1)'; const q = bw / 10; for (let i = 0; i < 10; i++) for (let j = 0; j < e / q; j++) if ((i + j) % 2) x.fillRect(bx + i * q, by + j * q, q, q); }
  if (D === 'hem') { acc(1); x.fillRect(bx, by + e * .8, bw, e * .02); x.fillRect(bx, by + e * .84, bw, e * .06); } x.restore();
}
async function paint(el) {
  const key = el.dataset.kit, ck = key + el.width; if (el.dataset.ok === ck) return; el.dataset.ok = ck; const [shot, club, num, name, tone, ky] = JSON.parse(key), s = SHOT[shot], f = s.f || shot;
  try {
    let o = KC.get(ck); if (!o) {
      const [base, sh, sk] = await Promise.all([getIm(f), getIm(f + '-k'), s.s ? getIm(f + '-s') : null]); try { await document.fonts.load('800 100px "Barlow Condensed"'); } catch { }
      const k = clubOf(club), mk = () => { const c = document.createElement('canvas'); c.width = s.w; c.height = s.h; return c; }, a = mk(), x = a.getContext('2d'), [bx, by, bw, bh] = s.b; x.fillStyle = k.c1; x.fillRect(0, 0, s.w, s.h); const D = kitD(club, ky), tn = lum(k.c1) > .32 ? 'rgba(10,12,24,' : 'rgba(255,255,255,'; x.fillStyle = k.c2; const n = D ? [9, 7, 11, 5, 13][(hsh(club + 's') + ky) % 5] : 9, sw = bw / n;
      if (k.k === 's') for (let i = 1; i < n; i += 2) x.fillRect(bx + i * sw, by, sw, bh); else if (k.k === 'h') { const m = D ? [11, 9, 7, 13][(hsh(club + 'h') + ky) % 4] : 11; for (let i = 1; i <= m; i += 2) x.fillRect(bx, by + i * bh / m, bw, bh / m); } else if (k.k === 'v') x.fillRect(s.x, 0, s.w, s.h); else if (k.k === 'd') { x.beginPath(); x.moveTo(bx + bw * .16, by); x.lineTo(bx + bw * .36, by); x.lineTo(bx + bw * .86, by + bh); x.lineTo(bx + bw * .62, by + bh); x.fill(); } else if (k.k === 'b') x.fillRect(bx, by + bh * .3, bw, bh * .11); if (D) kitCut(x, D, k, s, tn);
      const busy = /[shvd]/.test(k.k), ink = busy ? '#ffffff' : cr(k.c1, k.c2) > 3.4 ? k.c2 : onc(k.c1); x.save(); x.translate(s.x, 0); if (s.r) x.rotate(s.r); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; const wr = (t, y, z, m) => { x.font = `800 ${z}px "Barlow Condensed","Arial Narrow",sans-serif`; if (busy) { x.strokeStyle = '#101014'; x.lineWidth = z * .1; x.strokeText(t, 0, y, m); } x.fillStyle = ink; x.fillText(t, 0, y, m); };
      if (name && s.n) wr(String(name).toUpperCase(), s.n, s.z * .3, bw * .5); if (num) wr(String(num), s.u, s.z, bw * .62); x.restore();
      x.globalCompositeOperation = 'multiply'; x.drawImage(sh, 0, 0, s.w, s.h); if (lum(k.c1) < .06) { x.globalCompositeOperation = 'screen'; x.globalAlpha = .13; x.drawImage(sh, 0, 0, s.w, s.h); x.globalAlpha = 1; } x.globalCompositeOperation = 'destination-in'; x.drawImage(sh, 0, 0, s.w, s.h);
      o = mk(); const y = o.getContext('2d'); y.drawImage(base, 0, 0, s.w, s.h);
      if (sk) { const c = mk(), z = c.getContext('2d'); z.fillStyle = SKINS[tone ?? 3] || SKINS[3]; z.fillRect(0, 0, s.w, s.h); z.globalCompositeOperation = 'multiply'; z.drawImage(sk, 0, 0, s.w, s.h); z.globalCompositeOperation = 'destination-in'; z.drawImage(sk, 0, 0, s.w, s.h); y.drawImage(c, 0, 0); }
      y.drawImage(a, 0, 0); if (el.width < 400) { const c = document.createElement('canvas'); c.width = el.width; c.height = el.height; const q = s.cut || [0, 0, s.w, s.h]; const z = c.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(o, ...q, 0, 0, c.width, c.height); o = c; } KC.set(ck, o); if (KC.size > 90) KC.delete(KC.keys().next().value);
    }
    if (el.dataset.ok === ck) { el.getContext('2d').drawImage(o, 0, 0, el.width, el.height); el.classList.add('up'); }
  } catch { el.classList.add('no'); }
}
const FC0 = [], fcSoon = e => window.fcReady ? fcWant(e) : FC0.push(e);
new MutationObserver(l => { for (const m of l) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.dataset?.kit) paint(n); else if (n.dataset?.fc) fcSoon(n); else if (n.querySelectorAll) { n.querySelectorAll('canvas[data-kit]').forEach(paint); n.querySelectorAll('img[data-fc]').forEach(fcSoon); } } }).observe(document.documentElement, { childList: true, subtree: true });

// ---------- places ----------
const PLACES = { goal: ['slide', 'arms', 'net'], nation: ['nat'], trophy: ['cup', 'plate', 'gold'], medal: ['medal', 'gold'], award: ['gold'], train: ['train'], city: ['street', 'pent'], dinner: ['dinner'], plane: ['jet', 'airport'], party: ['party'], press: ['press'], home: ['kitchen'], flat: ['pent'], car: ['car', 'ride'], phone: ['bus'], beach: ['beach'], sign: ['shirt'], injury: ['physio'], bench: ['bench'], walk: ['walk'], tunnel: ['tunnel'], dressing: ['dressing'], tv: ['tv'], papers: ['papers'], court: ['court'], studio: ['studio'], crowd: ['flares'], bus: ['bus'], airport: ['airport'], net: ['net'], loss: ['bench', 'tunnel'],
  tennis: ['tennis', 'stands'], paddock: ['paddock', 'carpark'], runway: ['runway', 'studio'], courtside: ['courtside', 'court'], ring: ['ring', 'boxing'], carpet: ['carpet', 'paps'], stage: ['stage', 'music'], nyc: ['nyc', 'tenem', 'street'], malecon: ['malecon', 'beach'], boat: ['boat', 'beach'], beachclub: ['beachclub', 'beach'], club: ['club', 'party'], terrace: ['terrace', 'dinner'], casino: ['casino', 'party'], shop: ['shop', 'market'], late: ['late', 'street'], cage: ['cage', 'court'], block: ['tenem', 'street'] };
function scene(id, c, o = {}) {
  const l = (PLACES[id] || [HAVE.has(id) || SHOT[id] ? id : 'tunnel']).filter(x => SHOT[x] || x === 'nat' || HAVE.has(x)), p = l[(o.v || 0) % (l.length || 1)] || 'tunnel', cl = c || S?.club;
  if (p === 'nat') return `<div class="scn">${kit('arms', S.p.nat, S.p.num, onBack(), myTone())}</div>`; if (SHOT[p]) return `<div class="scn s-${p}">${kit(p, cl, S ? S.p.num : 10, S ? last() : 'YOU', S ? myTone() : 3)}</div>`; return `<div class="scn">${px(p)}</div>`;
}
// Which photo a prize gets: leagues a plate, cups a cup, the Ballon d'Or the golden ball, everything else a medal.
const prizePic = x => /Ballon/.test(x.n) ? 'gold' : x.t || x.k && x.k !== 'BO' ? DATA.leagues[x.k] ? 'plate' : 'cup' : 'medal';
const bgOf = id => { const l = (PLACES[id] || [id]).filter(x => HAVE.has(x)); return IMG(l[0] || 'tunnel'); };
