// Road to GOAT: the cast. Everybody keeps one face through the whole career, anybody's face, skin and hair can be changed (also in the middle of a scene),
// flashbacks show you as kids, and your friends are a group with their own chat.

// ---------- painting faces that carry a recipe ----------
const FCQ = []; let fcRun = 0;
function fcWant(img) { if (!FCQ.includes(img)) FCQ.push(img); if (!fcRun) { fcRun = 1; fcGo(); } }
async function fcMake(k) { if (FCC.has(k)) return FCC.get(k); const [id, s] = k.split('@'), r = fcR(id); let u; try { u = FBASE[r.f] ? await paintFace(r.f, r.s, r.h, s ? 168 : 502) : IMG(id); } catch { return IMG(id); } FCC.set(k, u); if (FCC.size > 130) FCC.delete(FCC.keys().next().value); return u; }
async function fcGo() { while (FCQ.length) { const e = FCQ.shift(), k = e.dataset.fc; if (!k) continue; const u = await fcMake(k); if (e.dataset.fc === k) { e.src = u; e.removeAttribute('data-fc'); e.classList.add('fcin'); } } fcRun = 0; }

window.fcReady = 1; FC0.splice(0).forEach(fcWant);

// ---------- skin and hair that fit where somebody is from ----------
const TSK = [0, 1, 2, 4, 5, 6], skN = f => TSK[FACES[f]?.[1] ?? 3], skOf = id => { const r = fcR(id); return r.s >= 0 ? r.s : skN(r.f); };
const skMe = () => S.p.dz?.s >= 0 ? S.p.dz.s : TSK[myTone()] ?? 4;
// Skin tones and hair colours you meet in a country, from the many to the few.
const NLK = {};
`SEN CIV GHA NGA CMR MLI GUI BFA COD CGO GAB BEN TOG GAM SLE LBR NIG ANG KEN UGA RWA TAN ZAM ZIM MOZ BDI SSD EQG GNB HAI|566777|0
CPV MAD COM SDN MTN ETH SOM RSA NAM|456667|0
JAM TRI CUW SUR BRB GRN GUY SKN|4556677|0
DOM CUB PAN|334455566|0,1
PUR VEN COL ECU HON CRC|2233445566|0,1
BRA|112233445566|0,1,2
MEX PER BOL PAR SLV GUA NCA CHI|22333344|0,1
ARG URU|11112223|1,2,0
MAR ALG TUN EGY LBY PLE|22333445|0,1
KSA QAT UAE OMA BHR KUW YEM|2333446|0
IRN IRQ JOR SYR LBN TUR ISR UZB|1122233|0,1
JPN KOR CHN PRK TPE MGL HKG|1112|0
IND PAK BAN SRI NEP|33445|0
THA VIE IDN MAS PHI SGP|22333|0
ESP ITA GRE CYP MLT AND|11122223|1,0,2
POR|1122233456|1,0
FRA|1122334566677|0,1,2
ENG WAL|0111224566|1,2,4,0
SCO IRL NIR|0011126|2,3,1,4
NED BEL|0111234566|2,4,1,0
GER AUT SUI|01112235|2,1,4
USA CAN|1112234456677|1,0,2,4
AUS NZL|0111235|2,4,1
SWE NOR DEN FIN ISL|00111156|4,2,1
POL UKR RUS CZE SVK HUN BLR LTU LVA EST ROU MDA|0011112|2,1,4
CRO SRB BIH SVN MNE MKD ALB KOS BUL GEO ARM AZE|1111222|1,0,2`.split('\n').forEach(l => { const [n, s, h] = l.split('|'); n.split(' ').forEach(k => NLK[k] = [[...s].map(Number), h.split(',').map(Number)]); });
const nlk = n => NLK[n] || [[0, 1, 2, 3, 4, 5, 6], [0, 1, 2]];
// A made-up footballer: the same face every time, from his name and his country.
function mug(k, nat) { const h = hsh(String(k)), [sk, hr] = nlk(nat), s = sk[h % sk.length], l = s > 4 ? ['y2', 'y4', 'y8', 'y10', 'y1', 'y2', 'y8'] : s > 2 ? ['y1', 'y3', 'y6', 'y10', 'y11', 'y9', 'y13'] : ['y3', 'y5', 'y6', 'y5', 'y9', 'y3'], f = l[(h >>> 5) % l.length]; return fcId({ f, s: s === skN(f) ? -1 : s, h: s > 4 ? -1 : hr[(h >>> 9) % hr.length] }); }
// Somebody invented who is only passing through: a portrait plus the colours of the country they are from.
function natLook(f, nat, seed) { if (!nat || !FBASE[f]) return f; const h = hsh(f + seed), [sk, hr] = nlk(nat), s = sk[h % sk.length]; return fcId({ f, s: s === skN(f) ? -1 : s, h: /^(da|co|mo3|f5|f8|f10|ag2|jo1|g7)/.test(f) || s > 4 ? -1 : hr[(h >>> 7) % hr.length] }); }

// ---------- the register: one name, one face ----------
function castOf(n, mk) { const z = nzz(n), K = S.cast = S.cast || {}; if (!K[z]) { const l = Object.keys(K); if (l.length > 90) delete K[l[0]]; K[z] = mk(); } return K[z]; }
// People in a scene who have no name ("The driver") look the same for the length of that scene.
const anon = n => { const c = CN && cItem()?.c; return nzz(n) + ' #' + ((c?.sn?.[0] || c?.w || '') + (c?.y ?? '')); };

// ---------- the past ----------
const NWDS = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' '), nwOf = w => /^\d+$/.test(w) ? +w : /^an?$/i.test(w) ? 1 : NWDS.indexOf(String(w).toLowerCase());
// How many years back a card plays. 0 is now.
function pastOf(c) {
  if (!c) return 0; if (c.past) return c.past; const s = c.sn && sceneOf(c.sn[0]); if (s?.past) return val(s.past); if (c.pst !== undefined) return c.pst; const t = `${c.w || ''}. ${bare(c.t || '').slice(0, 130)}`; let y = 0, m = /\b(\d{1,2}|an?|[a-z]{3,9}) years? (?:ago|earlier|before)\b/i.exec(t); if (m) y = Math.max(0, nwOf(m[1])); else if ((m = /\b(?:when you (?:were|are)|you (?:were|are)|age|aged) (\d{1,2}|[a-z]{3,9})\b/i.exec(t)) && nwOf(m[1]) > 3 && nwOf(m[1]) < 16) y = Math.max(0, age() - nwOf(m[1])); else if (/\ba long time ago\b/i.test(c.w || '')) y = Math.max(0, age() - 9); return c.pst = y;
}
const KIDM = { y1: 'k2', y2: 'k2', y3: 'k5', y4: 'k3', y5: 'k5', y6: 'k5', y7: 'k2', y8: 'k3', y9: 'k1', y10: 'k3', y11: 'k2', y12: 'k1', y13: 'k1', y14: 'k1', y15: 'k1', y16: 'k1', y17: 'k1', g1: 'k2', g2: 'k3', g3: 'k5', g4: 'k1', g5: 'k5', g6: 'k5', g7: 'k3', g8: 'k2', g9: 'k3', f1: 'k4', f2: 'k6', f7: 'k4', f9: 'k4', f13: 'k4' }, HRN = { f5: 3, f8: 2, f10: 4, g6: 2, y5: 2, co2: 3 }, KIDS = ['k1', 'k2', 'k3', 'k5', 'k4', 'k6'];
function kidOf(id, kid) { const r = fcR(id), t = FACES[r.f]; return fcId({ f: kid || KIDM[r.f] || (t?.[0] === 'f' ? 'k6' : 'k2'), s: t ? skOf(id) : skMe(), h: [1, 2, 3, 4].includes(r.h) ? r.h : HRN[r.f] ?? 0 }); }
const meRec = () => { const p = S.p, f = p.face === 'own' ? p.dz?.f || p.face0 || 'y1' : fcB(p.face || 'y1'); return fcId({ f: FACES[f] ? f : 'y1', s: skMe(), h: p.dz?.h ?? -1 }); };
const kidMe = () => kidOf(meRec(), S.p.kid), YNGR = /\b(friend|brother|sister|twin|cousin|block|childhood|neighbou?r|school|rival)\b/i;
// The picture of a contact in a scene that plays years ago.
const thenPic = (c, y) => y && age() - y < 14 && YNGR.test(c.role) && !/^(mom|agent|n_)/.test(c.id) ? kidOf(picOf(c), c.kid) : picOf(c);
const isKidT = y => y > 0 && age() - y < 14;

// ---------- changing how somebody looks ----------
// Before the career starts the people are only rows in a form (%0, %1 … and %mom), and they already have their faces.
const mkSk = m => m.dz?.s >= 0 ? m.dz.s : TSK[m.tone ?? FACES[m.dz?.f || m.face]?.[1] ?? 3];
function mkPic(p, mom) {
  const m = U.mk; if (p.pic) return p.pic; const r = nzz(p.r || ''), t = m.tone ?? FACES[m.dz?.f || m.face]?.[1] ?? 3, L = readLook(`${p.d || ''}. ${p.r || ''}`) || {}, f = mom || /\b(sister|aunt|girl\w*|mother|grandm\w*|abuela|daughter|wife)\b/.test(r) || isFem(p.n || '') && !/\b(brother|uncle|dad|father|grandfather|abuelo|son)\b/.test(r), g = mom ? MOMS : /\b(dad|father|stepdad|uncle|grandfather|abuelo|tio)\b/.test(r) ? DADS : /\b(aunt|grandm\w*|abuela|tia)\b/.test(r) ? MOMS : f ? WOMEN : MEN, u = new Set(m.ppl.map(x => x.pic && fcB(x.pic)).concat(m.mompic ? fcB(m.mompic) : [])), l = g.filter(x => !u.has(x)), o = (l.length ? l : g).slice().sort((a, b) => Math.abs(FACES[a][1] - t) - Math.abs(FACES[b][1] - t)), f0 = o[mom ? 0 : hsh(p.n + r) % Math.min(3, o.length)], s = L.s ?? (mom || FAMLY.test(r) && !/step/.test(r) ? mkSk(m) : -1); return p.pic = fcId({ f: f0, s: s === skN(f0) ? -1 : s, h: L.h ?? -1 });
}
const momPic0 = () => { const m = U.mk; return m.mompic || (m.mompic = mkPic({ n: 'Mom', r: 'mother' }, 1)); };
const lkGet = w => w === '%mom' ? momPic0() : w[0] === '%' ? U.mk.ppl[+w.slice(1)] && mkPic(U.mk.ppl[+w.slice(1)]) : w === 'me' ? meRec() : w[0] === '@' ? S.cast?.[w.slice(1)] : w[0] === '#' ? S.npc?.[w.slice(1)]?.pic : picOf(ch(w)), lkNm = w => w === '%mom' ? U.mk.momk || 'Mom' : w[0] === '%' ? U.mk.ppl[+w.slice(1)]?.n : w === 'me' ? 'You' : w[0] === '@' ? cap1(w.slice(1).split(' #')[0]) : w[0] === '#' ? S.npc?.[w.slice(1)]?.n : ch(w)?.n;
function lkPut(w, id) { if (w === '%mom') U.mk.mompic = id; else if (w[0] === '%') { const p = U.mk.ppl[+w.slice(1)]; if (p) p.pic = id; } else if (w[0] === '@') S.cast[w.slice(1)] = id; else if (w[0] === '#') { const k = w.slice(1); S.npc[k].pic = id; const c = ch('n_' + k); if (c) c.pic = id; } else { const c = ch(w); if (!c) return; c.pic = id; c.lkd = 1; const k = w.startsWith('n_') && S.npc?.[w.slice(2)]; if (k) k.pic = id; } }
const LKG = [['f', 'Women'], ['g', 'Men'], ['mo', 'Older women'], ['da', 'Older men'], ['y', 'Young players']], LKSET = { f: () => WOMEN.concat(['ag2', 'jo1']), g: () => MEN.concat(['ag1', 'ph1']), mo: () => MOMS, da: () => DADS.concat(BOSSES), y: () => YOUNG };
const lkGrp = f => /^(f|ag2|jo1)/.test(f) ? 'f' : /^mo/.test(f) ? 'mo' : /^(da|co)/.test(f) ? 'da' : /^y/.test(f) ? 'y' : 'g';
function lkPage(keep) {
  const L = U.lk, id = lkGet(L.w); if (!id) return shut(); const kid = L.kid, own = fcOwn(id), r = own ? { f: 'g1', s: -1, h: -1 } : fcR(id), c = /^[@#%]/.test(L.w) || L.w === 'me' ? null : ch(L.w), nm = lkNm(L.w), g = L.g || lkGrp(r.f), l = kid ? KIDS : LKSET[g](), cur = kid ? fcB(L.w === 'me' ? kidMe() : kidOf(id, c?.kid)) : r.f, show = kid ? (L.w === 'me' ? kidMe() : kidOf(id, c?.kid)) : id;
  sheet(kid ? `${nm.split(' ')[0]} as a kid` : `How ${nm.split(' ')[0]} looks`, `<div class="lkw lk2"><div class="lkp">${px(show, 'big')}</div><div class="lkc">${L.w === 'me' ? '' : `<div><h3>Skin</h3><div class="pk sws">${SKT.map((x, i) => swH('lks', i, skOf(own ? 'g1' : id) === i && !own, `rgb(${x[1].map(v => Math.min(255, Math.round(v * 1.12))).join(',')})`, x[0])).join('')}</div></div>`}
<div><h3>Face</h3>${kid ? '' : `<div class="seg" role="group" style="margin:7px 0">${LKG.map(([k, n]) => `<button type="button" data-a="lkg" data-v="${k}" aria-pressed="${g === k}">${n}</button>`).join('')}</div>`}<div class="lkf">${l.map(k => `<button type="button" data-a="lkf" data-v="${k}" aria-pressed="${!own && cur === k}" aria-label="${esc(FACES[k][2])}">${px(own ? k : fcId({ f: k, s: r.s, h: r.h }), 'av')}</button>`).join('')}</div></div>
${L.w === 'me' ? '' : `<div><h3>Hair colour</h3><div class="pk sws">${swH('lkh', -1, r.h < 0, '', 'As drawn')}${HRC.map((x, i) => swH('lkh', i, r.h === i, `linear-gradient(135deg,rgb(${x[2].join(',')}),rgb(${x[1].join(',')}))`, x[0])).join('')}</div></div>`}
${c && !kid ? `<label class="btn alt wide" style="display:flex">${ic('cam', 20)}Use my own photo<input type="file" accept="image/*" data-c="cpic" data-i="${esc(L.w)}" hidden></label>` : ''}${kid && L.w === 'me' ? `<button type="button" class="btn alt wide" data-a="looks">${ic('user', 20)}Your look today</button>` : ''}<button type="button" class="btn wide" data-a="shut">Done</button></div></div><p class="mut sm" style="margin-top:10px">This face stays the same in every scene, chat and call.</p>`, keep);
}
// Repaints whatever is behind the sheet, the film included.
const lkSync = () => { if (!S) return U.mk && (readMk(), make()); save(); if (CN && !CN.end) { CN.pk = ''; paintBeat(1); } else if ($('#pane')) draw(); };
Object.assign(A, {
  look1: (v, el) => { if (!S && !U.mk) return; if (U.mk) readMk(); const [w, k] = String(v).split('~'); if (w === 'me' && !k) return A.looks(); U.lk = { w, kid: k === 'kid' ? 1 : 0 }; lkPage(); },
  lkg: v => { U.lk.g = v; lkPage(1); },
  lks: v => { const id = lkGet(U.lk.w), r = fcOwn(id) ? { f: 'g1', s: -1, h: -1 } : fcR(id); r.s = +v; lkPut(U.lk.w, fcId(r)); lkSync(); lkPage(1); },
  lkh: v => { const id = lkGet(U.lk.w), r = fcOwn(id) ? { f: 'g1', s: -1, h: -1 } : fcR(id); r.h = +v; lkPut(U.lk.w, fcId(r)); lkSync(); lkPage(1); },
  lkf: v => { const L = U.lk; if (L.kid) { if (L.w === 'me') S.p.kid = v; else if (ch(L.w)) ch(L.w).kid = v; } else { const id = lkGet(L.w), r = fcOwn(id) ? { f: v, s: -1, h: -1 } : fcR(id); r.f = v; if (/^y/.test(v) && r.s < 0 && !fcOwn(id)) r.s = skOf(id); lkPut(L.w, fcId(r)); } lkSync(); lkPage(1); },
  pics: id => A.look1(id)
});
// Your own colour changed: family you never touched by hand changes with you.
function famSync(old) { if (!S) return; const d = skMe() - old; if (!d) return; S.chat.forEach(c => { if (!c.lkd && c.pic && c.pic !== 'own' && FAMLY.test(nzz(c.role)) && !/step/i.test(c.role)) { const r = fcR(c.pic); r.s = clamp(skOf(c.pic) + d, 0, 7); c.pic = fcId(r); } }); }

// ---------- your friends are a group ----------
const CREWR = /\b(friend|cousin|brother|twin|block|crew|homie|childhood|neighbou?r)\b/i;
const crewL = () => S.chat.filter(c => !c.grp && !isMate(c) && !isRealC(c) && !/^(mom|agent|gaffer|love|journo|n_|dj|elias|kitm)/.test(c.id) && CREWR.test(c.role) && !/used to|old team|little|rival|god(father|mother)/i.test(c.role)).slice(0, 5);
// Everybody gets their turn at the front: which friend is {f1} depends on the scene, stays the same through all of it, and through its follow-ups.
const CRK = { w_gun: 'w_chain', w_test: 'w_weed' }, CRX = { id: '' }, crK = () => { const s = SCNK && sceneOf(SCNK), k = s?.arc || SCNK; return !k || /^p_|^case$/.test(k) ? '' : CRK[k] || k.replace(/\d+$/, ''); };
const crewN = () => crewL().length, cr1 = i => { const l = crewL(), n = l.length; if (n < 2 || i >= n) return l[i]; const k = crK(), r = CRX.id ? Math.max(0, l.findIndex(c => c.id === CRX.id)) : k ? hsh(k + (S.cid || '')) % n : 0; return l[(i + r) % n]; }, crF = i => (c => c ? c.n.split(' ')[0] : '')(cr1(i) || cr1(0) || ch('mom'));
const isHer = c => !!c && FCE(picOf(c))?.[0] === 'f', PRO = { s: ['he', 'she'], S: ['He', 'She'], o: ['him', 'her'], p: ['his', 'her'], P: ['His', 'Her'] }, prn = (c, k) => PRO[k][isHer(c) ? 1 : 0];
// The scene that is being told decides which friend is standing in it, so everybody gets their turn and nobody changes halfway through.
let SCNK = ''; const bfC = () => { const l = crewL(); return l.length ? l[hsh(SCNK + (S.cid || '')) % l.length] : S.chat.find(c => /^p\d/.test(c.id)) || ch('mom'); };
function crewSync() { const l = crewL(); let g = ch('crew'); if (l.length < 2) return g; if (!g) { addChar({ id: 'crew', grp: 1, n: S.crn || (l.length === 2 ? 'The three of us' : 'The block'), role: '', tr: 80 }); g = ch('crew'); } g.role = listy(l.map(c => c.n.split(' ')[0]).concat('you')); return g; }
// One of them writes in the group.
function csay(c, t) { const g = crewSync(); if (!g || !c) return c && msg(c.id, t); if (!txMayG(g)) return; t = noCall(vMsg(t, c)); buf({ k: 'crew', by: c.n.split(' ')[0], t }); g.m.push({ t, by: c.n.split(' ')[0], ...stp() }); if (g.m.length > 60) g.m.shift(); g.un++; g.at = S.y * 100 + S.s; }
const crewAv = cls => { const l = crewL().slice(0, 3); return `<span class="cav3 av ${cls}">${l.map(c => px(picOf(c), 'av')).join('')}</span>`; };
// What the group says back when Claude is not writing: they answer what you said, and they answer each other.
const CSAY = [
  [/\b(sad|tired|lonely|miss (?:you|y'?all|home)|stress(?:ed)?|hard|homesick|cry|scared|nervous)\b/i, [['what happened. talk to me', 'we got you. always', 'you want me to come? i\'ll come'], ['it\'s quiet here without you. don\'t tell anybody i said that', 'screenshotted', 'delete it'], ['you know you can just come home for a day right', 'nobody\'s mad at you here', 'i\'m a little mad at you. come home'], ['talk to that lady the club\'s got', 'my cousin talked to one. he stopped punching walls', 'he still punches walls', 'he punches them LESS']]],
  [/\b(won|win|scored|goal|hat ?trick|assist|debut|started)\b/i, [['I SAID IT. i said it at breakfast', 'he said nothing at breakfast. he was asleep', 'run it back. i need the clip'], ['ok but did you see HIS face after. dude was looking for his soul', 'my uncle cried. he\'s going to deny it', 'drinks on the rich one'], ['third time we\'re watching it', 'fourth. he went to the bathroom', 'the whole fucking block heard me'], ['light work', 'light work he says. you were on your KNEES praying', 'and it worked']]],
  [/\b(lost|lose|miss(?:ed)?|bench(?:ed)?|subbed|trash|bad game|played bad|sucks?)\b/i, [['shake it off. next one', 'who do we gotta talk to', 'you good though? for real'], ['you were trash. love you. go again', 'he wasn\'t trash. he was tired', 'he was a little bit trash'], ['turn the phone off and eat something', 'they\'re gonna talk shit regardless', 'let them'], ['i fought a guy at the bar over you tonight', 'he didn\'t fight anybody. he got told to sit down', 'i sat down AGGRESSIVELY']]],
  [/\b(fight|beef|hit|swing|snitch\w*|police|cops?|arrest(?:ed)?|trouble|jail|lawyer|blackmail\w*)\b/i, [['where are you', 'nobody touch anybody. where are you', 'on my way'], ['think about your contract before you do something stupid', 'he\'s right and i hate it when he\'s right', 'say the word though'], ['delete this chat', 'you\'re in this chat', 'delete ME then'], ['who', 'don\'t give him a name. he\'s going to do something with a name', 'i just want to talk to him']]],
  [/\b(girl|date|she|love|dating|crush|sex|hook(?:ed|ing)? up|text(?:ed)? me|broke up|cheat\w*)\b/i, [['WHO', 'name. first and last', 'he\'s lying, nobody texted him'], ['bring her to the block. if she survives my grandmother, marry her', 'your grandmother hates everybody', 'exactly'], ['does she know you snore', 'does she know about the toe', 'don\'t tell her about the toe'], ['be nice to this one', 'says the man who got dumped by voice note', 'it was a LONG voice note']]],
  [/\b(come|pull up|visit|fly|flight|ticket|link|hang|tonight|weekend|party|club|out)\b/i, [['say less. what time', 'i need like two hours and a haircut', 'who\'s paying for the flight'], ['i\'m already outside', 'he isn\'t outside. he\'s on my couch'], ['down. but nobody bring the guy from last time', 'the guy from last time\'s bringing the food', 'ok he can come'], ['last time we went out i lost a shoe', 'you lost a tooth', 'i lost a tooth AND a shoe']]],
  [/\b(money|broke|cash|pay|lend|loan|rent|buy|bought|rich)\b/i, [['don\'t ask him, he still owes me from march', 'that was a gift', 'it was a loan and you know it'], ['put it away. nobody here wants your money', 'speak for yourself', 'i want a LITTLE of his money'], ['must be nice', 'don\'t start', 'i\'m just saying it must be nice']]],
  [/\b(food|eat|eating|ate|hungry|dinner|cook\w*)\b/i, [['i\'m outside the spot right now you want me to eat yours', 'he\'d eat it over the phone', 'extra sauce. thinking of you'], ['do they even feed you over there', 'they give him LEAVES', 'free my boy']]],
  [/\b(coach|gaffer|mister)\b/i, [['leave them if they don\'t play you', 'don\'t give him ideas', 'i said what i said'], ['what\'d he say though. word for word', 'he always makes it sound worse', 'he always makes it sound BETTER'], ['bring him to the block. let him coach us', 'you can\'t run to the corner', 'which corner']]],
  [/\b(contract|transfer|agent|club|offer)\b/i, [['what does your mom say', 'his mom\'s the real agent', 'facts. ask his mom'], ['is it real money or football money', 'what\'s the difference', 'about six zeros']]]
], CSAYX = [['lol what', 'he typed that with his whole chest', 'nobody answer him'], ['facts', 'that\'s not a fact. that\'s an opinion with shoes on', 'you\'re both stupid'], ['you think you\'re famous', 'you are famous though', 'damn. he is'], ['i\'m at work', 'you don\'t have a job', 'i\'m at somebody ELSE\'s work'], ['i\'m not reading all that', 'it\'s one line', 'still'], ['who is this', 'he says that every time', 'new phone. who is this'], ['say that again when you\'ve slept', 'it\'s four in the afternoon', 'i know what i said']];
function crewSays(t) { const g = ch('crew'), used = new Set(g.m.slice(-30).map(m => m.o)), l = shuffle(crewL()), S1 = (CSAY.find(x => x[0].test(t) && (adult() || !/girl/.test(x[0].source))) || [0, CSAYX])[1], z = S1.filter(o => !o.some(x => used.has(hsh(x)))), o = (z.length ? z : S1)[Math.floor(Math.random() * (z.length || S1.length))]; return o.slice(0, l.length > 2 ? 4 : 2).map((x, i) => [l[i % l.length], x]); }
