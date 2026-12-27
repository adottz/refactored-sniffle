// Road to GOAT: your own face. Skin and hair colour are painted onto a portrait with a mask (img/y1m.webp: left half skin, right half hair).
// The recipe { f: portrait, s: skin, h: hair } is saved with the career, the finished picture stays in this browser.
const SKT = [['Porcelain', [208, 157, 124], 0], ['Fair', [188, 130, 90], 1], ['Olive', [168, 114, 72], 2], ['Tan', [152, 94, 56], 2], ['Golden brown', [134, 82, 50], 3], ['Brown', [112, 68, 44], 4], ['Deep brown', [90, 56, 41], 5], ['Darkest', [68, 42, 33], 5]];
const HRC = [['Black', [22, 20, 21], [74, 68, 68]], ['Dark brown', [30, 19, 14], [112, 74, 50]], ['Brown', [48, 29, 18], [156, 104, 66]], ['Copper', [70, 28, 14], [206, 104, 52]], ['Blond', [94, 66, 34], [236, 196, 128]], ['Bleached', [128, 116, 92], [250, 240, 214]], ['Silver', [70, 74, 80], [214, 220, 226]], ['Red', [74, 12, 16], [214, 48, 46]], ['Blue', [14, 28, 74], [66, 124, 222]], ['Green', [10, 54, 34], [66, 184, 112]], ['Pink', [104, 30, 66], [246, 134, 182]]];
// Measured once per portrait: the middle of the lit skin, and the darkest and brightest hair.
const FBASE = { y1: [[151, 92, 55], 20, 56], y2: [[87, 56, 42], 20, 58], y3: [[179, 121, 78], 20, 84], y4: [[94, 60, 42], 18, 44], y5: [[186, 127, 84], 24, 100], y6: [[176, 118, 72], 19, 50], y7: [[168, 116, 72], 96, 186], y8: [[94, 64, 45], 22, 54], y9: [[156, 107, 65], 22, 66], y10: [[132, 88, 54], 21, 90], y11: [[129, 88, 55], 22, 60], y12: [[138, 92, 54], 10, 45], y13: [[138, 91, 53], 10, 40], y14: [[138, 92, 54], 10, 38], y15: [[137, 91, 53], 10, 41], y16: [[137, 91, 53], 10, 42], y17: [[136, 91, 53], 10, 39] };
'f1:138,69,35,24,58 f2:109,59,35,22,56 f3:168,101,65,29,69 f4:143,96,74,25,59 f5:171,107,72,43,100 f6:135,79,49,25,59 f7:95,51,28,12,46 f8:152,90,48,22,111 f9:118,70,43,25,59 f10:194,137,103,75,165 f11:163,98,54,18,52 f12:171,116,79,18,52 f13:152,91,48,20,54 f14:147,95,59,2,45 f15:126,68,40,22,58 f16:193,130,90,0,41 f17:173,106,61,2,42 f18:207,152,119,10,109 f19:205,141,94,0,34 g1:132,76,42,17,51 g2:92,56,34,17,51 g3:148,86,49,17,51 g4:127,76,46,17,51 g5:156,100,63,19,53 g6:151,96,61,23,107 g7:130,80,50,22,56 g8:181,114,73,18,121 g9:96,63,47,20,54 mo1:164,97,54,16,50 mo2:128,69,35,19,53 mo3:174,108,71,50,200 mo4:181,113,68,16,50 da1:160,95,54,18,67 da2:93,62,46,22,58 ag1:172,121,77,15,66 ag2:176,120,74,15,49 co1:162,108,68,91,125 co2:181,123,99,46,112 co3:113,72,54,21,55 co4:184,116,74,22,58 jo1:184,126,81,19,53 ph1:172,117,76,22,64 k1:175,98,51,12,92 k2:171,96,52,15,95 k3:165,91,47,16,102 k4:172,95,49,11,90 k5:181,105,58,15,95 k6:172,96,50,11,63'.split(' ').forEach(x => { const [k, v] = x.split(':'), n = v.split(',').map(Number); FBASE[k] = [n.slice(0, 3), n[3], n[4]]; });
// The long-haired ones come first in the row.
const LKF = () => [...YOUNG].sort((a, b) => (+b.slice(1) > 11) - (+a.slice(1) > 11));
const FIMGC = {}, faceImg = u => FIMGC[u] = FIMGC[u] || new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete FIMGC[u]; no(); }; i.src = u; });
async function paintFace(f, s, h, n = 420) {
  const [a, m] = await Promise.all([faceImg(IMG(f)), faceImg('img/' + f + 'm.webp')]), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = n; x.drawImage(m, 0, 0, m.width / 2, m.height, 0, 0, n, n); const A1 = x.getImageData(0, 0, n, n).data; x.drawImage(m, m.width / 2, 0, m.width / 2, m.height, 0, 0, n, n); const B = x.getImageData(0, 0, n, n).data; x.drawImage(a, 0, 0, n, n); const I1 = x.getImageData(0, 0, n, n), p = I1.data, [b, l0, l1] = FBASE[f], S1 = SKT[s]?.[1], H = HRC[h];
  for (let i = 0; i < p.length; i += 4) {
    const L = p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11, ks = S1 ? A1[i] / 255 : 0, kh = H ? B[i] / 255 : 0; if (ks < .02 && kh < .02) continue; let r = p[i], g = p[i + 1], z = p[i + 2];
    if (ks >= .02) { const q = L / (b[0] * .3 + b[1] * .59 + b[2] * .11), sat = (Math.max(r, g, z) - Math.min(r, g, z)) / (Math.max(r, g, z) || 1), k = ks * Math.min(1, Math.max(0, (q - .16) / .3)) * (sat < .2 && q > .75 ? .25 : 1), lift = q > 1 ? 1 + (q - 1) * .9 : q; r += (Math.min(255, S1[0] * lift * (r / b[0] / q) ** .8) - r) * k; g += (Math.min(255, S1[1] * lift * (g / b[1] / q) ** .8) - g) * k; z += (Math.min(255, S1[2] * lift * (z / b[2] / q) ** .8) - z) * k; }
    if (kh >= .02) { const t = Math.min(1.12, Math.max(0, (L - l0) / (l1 - l0))) ** .75; r += (H[1][0] + (H[2][0] - H[1][0]) * t - r) * kh; g += (H[1][1] + (H[2][1] - H[1][1]) * t - g) * kh; z += (H[1][2] + (H[2][2] - H[1][2]) * t - z) * kh; }
    p[i] = r; p[i + 1] = g; p[i + 2] = z;
  }
  x.putImageData(I1, 0, 0); return c.toDataURL('image/jpeg', .88);
}

// ---------- the designer: the same one before the story starts and later in the game ----------
const FMEM = {}, lkT = () => S ? S.p : U.mk, lkD = m => m.dz || { f: m.face === 'own' ? (YOUNG.includes(m.face0) ? m.face0 : 'y1') : m.face, s: -1, h: -1 }, lkOwn = m => m.face === 'own' && !m.dz;
const lkNow = m => m.face === 'own' ? m.own || (S ? myFace() : 'y1') : m.face;
const swH = (a, i, on, bg, t) => `<button type="button" class="sw" ${bg ? `style="background:${bg}"` : ''} data-a="${a}" data-v="${i}" aria-label="${t}" title="${t}" aria-pressed="${on}">${bg ? '' : ic('undo', 18)}</button>`;
function lookUI(m) {
  const D = lkD(m), own = lkOwn(m), sk = own ? SKT.findIndex(x => x[2] === m.tone) : D.s;
  return `<div class="lkw"><div class="lkp">${px(lkNow(m)).replace('<img', '<img id="lkp"')}</div><div class="lkc"><div><h3>Skin</h3><div class="pk sws" data-g="s">${own ? '' : swH('dzs', -1, sk < 0, '', 'As drawn')}${SKT.map((x, i) => swH('dzs', i, sk === i, `rgb(${x[1].map(v => Math.min(255, Math.round(v * 1.12))).join(',')})`, x[0])).join('')}</div></div>
<div><h3>Face and hair</h3><div class="lkf" data-g="f">${LKF().map(k => `<button type="button" data-a="dzf" data-v="${k}" aria-pressed="${!own && D.f === k}" aria-label="${esc(FACES[k][2])}">${px(k).replace('<img', `<img data-dz="${k}"`)}</button>`).join('')}</div></div>
<div ${own ? 'hidden' : ''} id="lkh"><h3>Hair colour</h3><div class="pk sws" data-g="h">${swH('dzh', -1, D.h < 0, '', 'As drawn')}${HRC.map((x, i) => swH('dzh', i, D.h === i, `linear-gradient(135deg,rgb(${x[2].join(',')}),rgb(${x[1].join(',')}))`, x[0])).join('')}</div></div>
<label class="btn alt wide" style="display:flex">${ic('cam', 20)}Use my own photo<input type="file" accept="image/*" data-c="fpic" hidden></label></div></div>`;
}
let lkN = 0;
// Small previews of every face wear the skin and hair you picked.
async function lkThumbs() {
  const m = lkT(); if (!m) return; const D = lkD(m), n = ++lkN; for (const e of document.querySelectorAll('[data-dz]')) { if (n !== lkN || !e.isConnected) return; const k = e.dataset.dz; try { const u = D.s < 0 && D.h < 0 ? IMG(k) : await paintFace(k, D.s, D.h, 150); if (n === lkN) e.src = u; } catch { } }
}
async function dzApply(m) {
  const D = m.dz; if (!D) return; const plain = D.s < 0 && D.h < 0, u = plain ? '' : await paintFace(D.f, D.s, D.h); if (m.dz !== D) return; if (SKT[D.s]) m.tone = SKT[D.s][2]; else delete m.tone;
  if (m === S?.p) { m.face0 = D.f; if (plain) { m.face = D.f; delete FMEM[S.cid]; LS.del('rtg_me_' + S.cid); } else { FMEM[S.cid] = u; LS.set('rtg_me_' + S.cid, u); m.face = 'own'; } } else { m.fset = 1; m.face0 = D.f; m.face = plain ? D.f : 'own'; if (plain) delete m.own; else m.own = u; }
  const e = $('#lkp'); if (e) e.src = plain ? IMG(D.f) : u; const t = $('.nbt .mkp img'); if (t && !S) t.src = plain ? IMG(D.f) : u;
}
async function dzSet(k, v) {
  const m = lkT(); if (!m) return; if (!S) readMk(); if (k === 's' && lkOwn(m)) { if (+v >= 0) m.tone = SKT[+v][2]; } else { const own = lkOwn(m), D = { ...lkD(m), [k]: k === 'f' ? v : +v }; m.dz = D; if (own) { const h = $('#lkh'); if (h) h.hidden = false; } }
  document.querySelectorAll(`[data-g="${k}"] button`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(v)))); try { await dzApply(m); } catch { toast('That picture did not load. Try once more.'); } if (S) { save(); draw(); } if (k !== 'f') lkThumbs();
}
Object.assign(A, { dzs: v => dzSet('s', v), dzf: v => dzSet('f', v), dzh: v => { dzSet('h', v); if (S) onLook('your hair'); } });
A.looks = k => { sheet('Your look', lookUI(S.p), k); lkThumbs(); };
// On another phone the picture is painted again from the recipe.
function faceBack() { const p = S?.p; if (p?.dz && p.face === 'own' && !LS.get('rtg_me_' + S.cid) && !FMEM[S.cid]) dzApply(p).then(() => { if (S?.p === p) draw(); }).catch(() => { }); }
// What the story says about how you look. Colours of hair, boots and cars are not skin.
const LKN = '(?!\\s+(?:hair|boots?|shoes?|shirt|car|suit|jacket|hoodie|tee|t-shirt|eyes|market|friday|belt|coffee|card|book|and white|jersey|kit|watch|cat|dog))';
function readLook(t) {
  const o = {}, h = re => new RegExp(re, 'i').test(t), am = "\\b(?:i'?m|i am|he'?s|he is|she is|she'?s|they are|is|as|skin(?: tone| colou?r)?\\s*(?:is|:)?|race\\s*:|ethnicity\\s*:|a|an|young|tall)\\s+(?:an?\\s+)?(?:young\\s+|tall\\s+|proud\\s+)?"; t = t.replace(/[’‘]/g, "'");
  if (h('\\b(very dark|darkest|really dark)[- ]skin')) o.s = 7; else if (h('\\bdark(?:er)?[- ](?:brown |black )?skin|\\bdark-skinned')) o.s = 6; else if (h('\\b(light|lighter)[- ]skin(?:ned)?\\b[^.]{0,20}\\bblack|\\blightskin')) o.s = 4; else if (h('\\b(brown|caramel|golden)[- ]skin')) o.s = 4; else if (h("\\bafro[- ]?(?:latin|dominican|cuban|brazilian|colombian|caribbean|american)|\\bmixed[- ]race|\\bbiracial|" + am + 'mixed\\b')) o.s = 4; else if (h('\\b(tan|tanned|olive)[- ]skin')) o.s = 3; else if (h('\\b(pale|fair|light|white)[- ]skin')) o.s = 1; else if (h("\\b(?:not|isn't|ain't) white\\b")) o.s = 4; else if (h(am + 'black\\b' + LKN) || h('(?:^|[.,;\\n]\\s*)(?:a )?black(?= with (?:dread|braid|a (?:fade|fro|buzz)|an afro|curl|twist|loc|corn|short|long|waves)| (?:kid|boy|man|guy|male)\\b|\\s*[.,;\\n]|\\s*$)') || h('\\b(?:i[^.]{0,40}|half|part|dominican|latino|american|proud) (?:and |half |part )?black\\b(?= with|,|\\.|$| and\\b(?! white))') || h('\\bblack (?:kid|boy|man|guy|teen\\w*|player|american|athlete|dude)\\b')) o.s = 5; else if (h(am + 'brown\\b' + LKN)) o.s = 4; else if (h(am + 'white\\b' + LKN) || h('\\bwhite (?:kid|boy|man|guy|teen\\w*|american|dude)\\b')) o.s = 1;
  const lg = h('\\blong\\b[^.]{0,25}\\b(?:hair|curls)|\\b(?:hair|curls)\\b[^.]{0,20}\\blong\\b|\\bman ?bun|\\bhair[^.]{0,20}\\bbun\\b|\\bbun\\b[^.]{0,15}\\bhair'), bd = h('\\bbeard'); const F = lg && !h('\\b(?:dread|locs|braid|corn ?row)') ? [h('\\b(?:head ?band)') ? 'y17' : h('half[- ]up') ? 'y15' : h('pony ?tail|tied back|slick') ? 'y14' : h('\\bbun\\b|\\bman ?bun|tied up|\\bup\\b') ? (bd ? 'y16' : 'y12') : h('\\b(?:straight|wavy)\\b') ? 'y3' : 'y13'] : [['y4', 'dreads?|dreadlocks|locs'], ['y10', 'corn ?rows|braids|braided'], ['y8', 'afro(?! ?-?(?:latin|dominican|cuban|brazil|colomb|carib|americ))|high top'], ['y2', 'buzz ?cut|shaved head|bald'], ['y1', 'fade|taper|waves\\b'], ['y9', 'beard[^.]{0,20}curl|curl[^.]{0,30}beard'], ['y11', 'beard'], ['y1', 'curly|curls'], ['y3', 'long hair|wavy']].find(x => h('\\b(?:' + x[1] + ')')); if (F) o.f = F[0];
  const C = [[5, 'bleach\\w*|platinum'], [4, 'blond\\w*'], [3, 'ginger|red[- ]?head|copper'], [7, '(?:dyed )?red hair|hair (?:dyed )?red'], [8, 'blue hair|hair (?:dyed )?blue'], [9, 'green hair'], [10, 'pink hair'], [6, 'silver hair|gr[ea]y hair']].find(x => h('\\b(?:' + x[1] + ')\\b')); if (C) o.h = C[0]; return Object.keys(o).length ? o : null;
}
