// Road to GOAT: yours to decide. What you call your mother, who your friends are, what the story has more or less of, what happens next, and the house parties.

// ---------- one mother ----------
// Everything is written with "Mom". On screen it becomes the word you use at home, and on the way in it turns back.
const MOMK = ['Mom', 'Mum', 'Ma', 'Mama', 'Mami', 'Mamá', 'Grandma', 'Abuela', 'Auntie'], GRAN = /^(Grandma|Abuela)$/;
function momT(t) {
  const k = typeof S !== 'undefined' && S?.momk; if (!k || k === 'Mom' || !/mom|mother/i.test(t)) return t; t = t.replace(/(?<![\p{L}])Mom(?![\p{L}])/gu, k).replace(/(?<![\p{L}])MOM(?![\p{L}])/gu, k.toUpperCase());
  const w = GRAN.test(k) ? 'grandmother' : k === 'Auntie' ? 'aunt' : ''; return w ? t.replace(/\bmother\b/g, w).replace(/\bMother\b/g, w[0].toUpperCase() + w.slice(1)) : t;
}
const momIn = t => { const k = S?.momk; return !k || k === 'Mom' || typeof t !== 'string' ? t : t.replace(new RegExp('(?<![\\p{L}])' + k + '(?![\\p{L}])', 'gu'), 'Mom'); };
// The narrator hears the word you use, and the game reads its answer as "Mom" again.
function momAI(s) {
  if (!s) return s; const back = r => { try { return typeof r === 'string' ? momIn(r) : r && typeof r === 'object' ? JSON.parse(momIn(JSON.stringify(r))) : r; } catch { return r; } }, o1 = o => o?.onText ? { ...o, onText: x => o.onText({ ...x, text: momIn(x.text) }) } : o;
  const f = (p, o) => Promise.resolve(s(momT(p), o1(o))).then(back); f.json = (p, o) => Promise.resolve(s.json(momT(p), o)).then(back); return f;
}
const isMomR = r => /^(?:(?:my|his|her|their|your|the)\s+)?(?:own\s+|birth\s+|single\s+)?(?:mom|mum|mother|mama|mami|mamá|madre|mam|ma|mommy|mummy)\b(?!\s*(?:-?in-?law|of|figure|['’]s))/i.test(String(r).trim()), isGranR = r => /^(?:(?:my|his|her|their|your|the)\s+)?(?:grandmother|grandma|granny|nana|abuela|nan)\b/i.test(String(r).trim()), isAuntR = r => /^(?:(?:my|his|her|their|your|the)\s+)?(?:aunt|auntie|tia|tía)\b/i.test(String(r).trim());
const momWord = n => /^(mom|mum|mother|mama|mami|mamá|ma|madre|grandma|grandmother|abuela|auntie|aunt|nana|granny)$/i.test(String(n).trim());
const REL1 = { dad: /\b(dad|father|papa|papi|padre)\b/i, uncle: /\b(uncle|tio|tío)\b/i, aunt: /\b(aunt|auntie|tia|tía)\b/i, brother: /\bbrother\b/i, sister: /\bsister\b/i, cousin: /\bcousin\b/i };
// The people list before a career starts: your mother is one person, and so is everybody else.
function tidyP(m) {
  const gone = /\b(?:my|his|her|their|the) (?:mom|mum|mother|mama|mami)\b[^.]{0,24}\b(?:died|passed(?: away)?|is dead|left (?:us|him|her|them|me|when)|walked out|is gone)\b|\b(?:lost|never knew|never met) (?:my|his|her|their) (?:mom|mum|mother)\b/i.test(m.bio || ''), gr = m.ppl.find(p => isGranR(p.r)), au = m.ppl.find(p => isAuntR(p.r));
  if (gone && !m.momk) m.momk = au && !gr ? 'Auntie' : 'Grandma'; if (!m.momk) { const w = /\b(?:my|his|her|their) (mami|mama|mum|ma)\b/i.exec(m.bio || ''); if (w) m.momk = w[1][0].toUpperCase() + w[1].slice(1).toLowerCase(); }
  if (!m.momn) { const w = /(?<!\p{L})(?:mother|mom|mum|mama|mami)\s*(?:'s name is|is called|is named|named|called|:|,|=)?\s+(\p{Lu}[\p{L}'’-]{2,20})(?!\p{L})/u.exec(m.bio || ''); if (w && !NOTNAME.test(w[1]) && !gone) m.momn = w[1]; }
  const k = m.momk || 'Mom', me = p => GRAN.test(k) ? isGranR(p.r) : k === 'Auntie' ? isAuntR(p.r) : isMomR(p.r) || isMomR(p.n) && !/friend/i.test(p.r), seen = new Set();
  m.ppl = m.ppl.filter(p => {
    if (isMomR(p.r) && gone) return false; if (me(p)) { if (!momWord(p.n) && !m.momn) m.momn = p.n; if (p.d && !m.momd) m.momd = p.d; if (p.tr && !m.momtr) m.momtr = p.tr; return false; }
    if (m.agk === 'fam' && REL1[m.agr]?.test(p.r) && (!m.agent || nzz(m.agent.split(' ')[0]) === nzz(p.n.split(' ')[0]))) { m.agent = p.n; return false; }
    const f = nzz(p.n), one = /^(?:my |his |her )?(?:dad|father)\b/i.test(p.r) ? 'dad' : ''; if (seen.has(f) || one && seen.has('#' + one)) return false; seen.add(f); if (one) seen.add('#' + one); return true;
  });
}
const momRole = () => S.momn ? 'Family. ' + S.momn : 'Family';
// Careers that already have two mothers get one back.
function oneMom() {
  const M = ch('mom'); if (!M) return; const gr = GRAN.test(S.momk || ''), l = S.chat.filter(c => c !== M && !c.grp && !c.k && /^(p|c|n|w)/.test(c.id) && (gr ? isGranR(c.role) : isMomR(c.role) || momWord(c.n) && !/friend/i.test(c.role) && !isGranR(c.role) && !isAuntR(c.role))); if (!l.length) return;
  for (const c of l) { if (!momWord(c.n) && !S.momn) S.momn = c.n; M.d = (c.d || '').replace(/\s*(Family or friend, never a romance\. Honest with you\.|An adult\.)/g, '').trim().slice(0, 160) + ' ' + M.d; M.m = c.m.concat(M.m).slice(-40); M.un += c.un || 0; } M.role = /agent/.test(M.role) ? M.role : momRole(); S.chat = S.chat.filter(c => !l.includes(c)); if (U.chat && !ch(U.chat)) { U.chat = null; U.scr = 'chats'; }
}

// ---------- your friends ----------
// S.palw: team-mates you chose. S.palx: team-mates you want to keep out of it. Nobody is a friend until you say so.
const PALD = n => S.palw?.includes(n) ? { role: 'Team-mate and close friend', d: 'Your closest friend in the squad. Friendly, competitive, always up for a bet or extra finishing practice.', tr: 68 } : { role: 'Team-mate', d: 'Has the peg next to yours. You are not friends yet. That is up to you.', tr: 46 };
function palSync() {
  const c = ch('pal'), n = S.pals[0]; if (!c) return addChar({ id: 'pal', n, ...PALD(n) }); if (c.n !== n) { if (c.m.some(m => m.me)) S.chat.push({ ...c, id: 'f' + S.y + S.s + ri(10, 99), role: S.palx?.includes(c.n) ? 'Team-mate' : /friend/.test(c.role) ? 'Old team-mate and friend' : 'Team-mate' }); const o = S.chat.find(x => x !== c && x.n === n && !x.grp); if (o) S.chat = S.chat.filter(x => x !== o); Object.assign(c, { n, m: o ? o.m : [], un: 0, ...PALD(n) }, o?.tr > 46 ? { tr: o.tr } : {}); }
  else { const z = PALD(n); if (c.role !== z.role) Object.assign(c, { role: z.role, d: z.d, tr: S.palw?.includes(n) ? Math.max(trOf(c), 62) : Math.min(trOf(c), 52) }); }
}
A.fri = n => {
  S.palx = (S.palx || []).filter(x => x !== n); const on = S.palw?.includes(n); if (!on && (S.palw || []).length >= 4) return toast('Four close friends in one dressing room is the limit.'); S.palw = on ? S.palw.filter(x => x !== n) : [n, ...(S.palw || [])]; S.pals = pickPals(); palSync();
  const c = S.chat.find(x => x.n === n && !x.grp); if (c && c.id !== 'pal') Object.assign(c, on ? { role: 'Team-mate at ' + S.club, tr: Math.min(trOf(c), 52) } : { role: 'Team-mate and friend', tr: Math.max(trOf(c), 60) }); fact(on ? `You and ${n} are team-mates, nothing more` : `You chose ${n} as a friend in the dressing room`); if (!on) gsay(n, pick(['who is coming for food after training. my treat', 'saved a seat on the bus. do not make it weird', 'cards at the back of the bus. bring money you do not need'])); save(); draw(); A.circle(1);
};
A.palx = n => { const on = S.palx?.includes(n); S.palx = on ? S.palx.filter(x => x !== n) : [...(S.palx || []), n]; if (!on) { S.palw = (S.palw || []).filter(x => x !== n); fact(`You keep your distance from ${n}`); } S.pals = pickPals(); palSync(); save(); draw(); A.circle(1); };
const RELS = ['Best friend', 'Friend from the block', 'Friend from school', 'Big brother', 'Little brother', 'Big sister', 'Little sister', 'Twin', 'Cousin', 'Dad', 'Stepdad', 'Grandmother', 'Grandfather', 'Uncle', 'Aunt', 'First coach', 'Teacher', 'Mentor', 'Neighbour', 'Rival', 'Used to be a friend', 'Barber'], CLOSE = [['92', 'Would do anything'], ['76', 'Close'], ['60', 'Good'], ['42', 'Complicated'], ['20', 'Bad blood']], clKey = v => CLOSE.slice().sort((a, b) => Math.abs(a[0] - v) - Math.abs(b[0] - v))[0][0];
A.circle = k => {
  const P = S.chat.filter(c => !c.grp && !isMate(c) && c.id !== 'gaffer'), L = squadOf(S.club).filter(p => p.age >= 18).sort((a, b) => (S.palw || []).includes(b.n) - (S.palw || []).includes(a.n) || b.o - a.o);
  sheet('Your people', `<p class="mut">You decide who is close to you. The story follows it.</p><h3 class="cr-h">Family and friends</h3><div class="stack">${P.map(c => `<button class="li pl0" data-a="edp" data-v="${esc(c.id)}">${cav(c)}<span class="grow"><b>${esc(c.n)}</b><p>${esc(c.role)}. ${TRW(trOf(c))}</p></span>${ic('pen', 18)}</button>`).join('')}</div><button class="btn alt wide" style="margin-top:10px" data-a="edp" data-v="">${ic('plus', 20)}Add somebody</button>
<h3 class="cr-h">In the dressing room</h3><p class="mut sm">Tap a name to make him a friend. Tap the cross to keep him out of your story.</p><div class="crs">${L.map(p => { const w = S.palw?.includes(p.n), x = S.palx?.includes(p.n); return `<div class="${w ? 'on' : x ? 'no' : ''}"><button data-a="fri" data-v="${esc(p.n)}" aria-pressed="${!!w}">${esc(sn(p.n))}<small>${w ? 'Friend' : x ? 'Kept out' : POSN[p.pos]}</small></button><button data-a="palx" data-v="${esc(p.n)}" aria-pressed="${!!x}" aria-label="Keep ${esc(sn(p.n))} out of my story">${ic('x', 16)}</button></div>`; }).join('')}</div>`, k);
};
// One form for everybody: change them, add them, or let them go.
A.edp = id => {
  const c = id && ch(id), mom = id === 'mom', ag = id === 'agent'; sheet(c ? c.n : 'Somebody new', `<form id="edf" class="stack" data-i="${esc(id || '')}">${mom ? `<div><h3>What do you call her?</h3><div class="pk" id="ed-k">${MOMK.map(k => `<button type="button" data-a="edk" data-v="${k}" aria-pressed="${(S.momk || 'Mom') === k}">${k}</button>`).join('')}</div></div>` : ''}<label>${mom ? 'Her real name' : 'Name'}<input type="text" id="ed-n" maxlength="28" autocomplete="off" value="${esc(mom ? S.momn || '' : c ? c.n : '')}" ${mom ? 'placeholder="Optional"' : 'required'}></label>${mom || ag ? '' : `<label>Who they are to you<input type="text" id="ed-r" maxlength="50" list="ed-l" autocomplete="off" value="${esc(c ? c.role : '')}" placeholder="Best friend"><datalist id="ed-l">${RELS.map(r => `<option value="${r}">`).join('')}</datalist></label>`}<label>What they are like<textarea id="ed-d" rows="3" maxlength="240" placeholder="Loud, loyal, always broke">${esc(c ? descOf(c).replace(NOTE1, '').trim() : '')}</textarea></label><div><h3>How things are between you</h3><div class="pk" id="ed-t">${CLOSE.map(([v, n]) => `<button type="button" data-a="edt" data-v="${v}" aria-pressed="${clKey(c ? trOf(c) : 76) === v}">${n}</button>`).join('')}</div></div>${c && !isRealC(c) ? `<button type="button" class="btn alt wide" data-a="pics" data-v="${esc(id)}">${ic('cam', 20)}Change the face</button>` : ''}<button class="btn wide">Save</button>${c && !mom && !ag ? `<button type="button" class="lnk" data-a="bye" data-v="${esc(id)}">Take them out of your life</button>` : ''}</form>`);
};
const NOTE1 = /\s*(?:Family or friend, never a romance\.(?: Honest with you\.)?|An adult\.)/g, prs = (v, b) => b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); A.edk = prs; A.edt = prs;
FORMS.edf = f => {
  const id = f.dataset.i, n = $('#ed-n').value.trim(), d = $('#ed-d').value.trim(), r = $('#ed-r')?.value.trim(), t = +($('#ed-t [aria-pressed=true]')?.dataset.v || 60); let c = id && ch(id);
  if (!c) { if (!n) return; if (isMomR(r) && !S.momk) { S.momn = momWord(n) ? S.momn : n; c = ch('mom'); if (c) { c.role = momRole(); if (d) c.d = d; } } else { c = { id: 'c' + Date.now().toString(36), n, role: r || 'Friend', d: d || 'Easy to talk to.', tr: t, at: S.y * 100 + S.s }; addChar(c); fact(`${n} is in your life: ${r || 'friend'}`); } }
  else if (id === 'mom') { S.momk = $('#ed-k [aria-pressed=true]')?.dataset.v || 'Mom'; S.momn = n; c.role = /agent/.test(c.role) ? c.role : momRole(); c.d = d || c.d; c.tr = Math.abs(trOf(c) - t) > 8 ? t : c.tr; oneMom(); }
  else { const on = trOf(c); if (n && n !== c.n) { fact(`${c.n} is called ${n}`); c.n = n; } if (r) c.role = r; c.d = d ? d + ((c.d || '').match(NOTE1) || []).join('') : c.d; if (clKey(on) !== String(t)) c.tr = t; }
  save(); draw(); A.circle();
};

// ---------- you are the writer ----------
const DIAL = { fam: ['Family', 'Home, dinners, phone calls'], mates: ['The dressing room', 'Team-mates, jokes, the bus'], party: ['Parties and nights out', 'With the mornings after'], love: ['Romance', 'Meeting somebody'], drama: ['Drama and rivals', 'Fights, rumours, bad headlines'], money: ['Money and fame', 'Deals, cars, sponsors'] }, dialV = k => S.dial?.[k] ?? 1;
const EVC = { fam: 'hood momcooks letter', party: 'party', love: 'love', drama: 'hater rumour rival shirtfight rest dinnerclash loss latetext', money: 'brand invest agentcall boot pod mural', mates: 'late veteran crossbar song rank tactic chef roomie nutmeg swap keeperbet bet capt' }, SCC = { mom: 'fam', love: 'love', pal: 'mates', agent: 'money' }, ARC1 = { caller: 'drama', left: 'drama', page: 'money', two: 'love', kit: 'mates' };
const catS = s => s.id === 'someone' ? 'love' : s.id === 'club' || s.bg === 'party' ? 'party' : SCC[s.who] || '', catE = e => Object.keys(EVC).find(k => EVC[k].split(' ').includes(e.id)) || '';
// Picks by chance, but the way you set it: nothing of what you switched off, three times as much of what you want more of.
const pickD = (l, f) => { const z = l.filter(x => dialV(f(x)) > 0), w = []; (z.length ? z : l).forEach(x => { for (let i = dialV(f(x)) > 1 ? 3 : 1; i--;) w.push(x); }); return pick(w); };
const controls = () => ({ player_is_the_author_and_decided: S.canon?.length ? S.canon : undefined, wants_more_of: Object.keys(DIAL).filter(k => dialV(k) > 1).map(k => DIAL[k][0]).join(', ') || undefined, never_show: Object.keys(DIAL).filter(k => !dialV(k)).map(k => DIAL[k][0]).concat(S.noinj ? 'injuries to the player' : []).join(', ') || undefined, friends_the_player_chose: S.palw?.length ? S.palw : undefined, keep_out_of_the_story: S.palx?.length ? S.palx : undefined });
A.steer = k => sheet('You decide', `<form id="stf" class="stack"><label>What happens next?<textarea id="st-t" rows="3" maxlength="600" placeholder="Dame moves in with me. My dad shows up after six years.">${esc(U.stt || '')}</textarea></label><button class="btn wide">Make it happen now</button><button type="button" class="btn alt wide" data-a="canon">Make it true from now on</button><p class="mut sm">Now gives you a scene. True goes into your story and stays. Match results and trophies you play or write in the match.</p></form>
${S.canon?.length ? `<h3 class="cr-h">You decided</h3><div class="stack">${S.canon.map((t, i) => `<div class="li pl0"><span class="grow"><p>${esc(t)}</p></span><button class="btn alt" data-a="canx" data-v="${i}" aria-label="Take this back">${ic('x', 18)}</button></div>`).join('')}</div>` : ''}
<h3 class="cr-h">What the story is made of</h3><div class="stack">${Object.keys(DIAL).map(d => { const L = d === 'love' && !adult(); return `<div class="dlr"><span class="grow"><b>${DIAL[d][0]}</b><p class="mut sm">${L ? 'From your 18th birthday' : DIAL[d][1]}</p></span><div class="pk">${['None', 'Some', 'More'].map((n, i) => `<button type="button" data-a="dial" data-v="${d}.${i}" aria-pressed="${!L && dialV(d) === i}" ${L ? 'disabled' : ''}>${n}</button>`).join('')}</div></div>`; }).join('')}<div class="dlr"><span class="grow"><b>Injuries</b><p class="mut sm">Off means your body never lets you down</p></span><div class="pk"><button type="button" data-a="dial" data-v="inj.0" aria-pressed="${!!S.noinj}">Off</button><button type="button" data-a="dial" data-v="inj.1" aria-pressed="${!S.noinj}">On</button></div></div></div>
<div class="g2" style="margin-top:18px"><button class="btn alt" data-a="circle">Your people</button><button class="btn alt" data-a="arcs">Chapters</button></div><form id="wsf" class="stack" style="margin-top:18px"><label>Rules for this story<textarea id="ws-t" rows="4" maxlength="1600" placeholder="Keep it slow. My block stays in it. Let me decide everything.">${esc(prof().wish || '')}</textarea></label><button class="btn alt wide">Save the rules</button></form>`, k);
A.dial = v => { const [k, i] = v.split('.'); if ($('#st-t')) U.stt = $('#st-t').value; if (k === 'inj') { if (+i) delete S.noinj; else { S.noinj = 1; S.p.inj = 0; } } else (S.dial = S.dial || {})[k] = +i; save(); A.steer(1); };
A.canx = i => { const t = S.canon.splice(+i, 1)[0]; S.mem = S.mem.filter(x => x !== t.slice(0, 160)); save(); A.steer(1); };
const canon = t => { S.canon = (S.canon || []).filter(x => x !== t).concat(t.slice(0, 240)).slice(-12); fact(t); }, FIX1 = /\b(win|won|winning|score[ds]?|lose|lost|beat) (?:the |a |my |us )?(?:\w+ )?(?:match|game|final|league|cup|title|trophy|ballon|champions|world cup|treble)\b/i;
A.canon = () => { const t = $('#st-t').value.trim(); if (t.length < 4) return toast('Write what should be true first.'); if (HURT.test(t)) return hurtSheet(); if (!adult() && NOT18.test(t)) return toast('That part waits for your 18th birthday.'); if (FIX1.test(t)) return toast('Results and trophies are played or written in the match.'); canon(t); U.stt = ''; save(); A.steer(1); toast('It is part of your story now.'); };
// "My dad shows up and I let him in" becomes "Your dad shows up and you let him in".
const toYou = t => cap1(t.trim().replace(/\b(i'm|i am)\b/gi, 'you are').replace(/\bi was\b/gi, 'you were').replace(/\bi've\b/gi, 'you have').replace(/\bi'll\b/gi, 'you will').replace(/\bi'd\b/gi, 'you would').replace(/\bmyself\b/gi, 'yourself').replace(/\bmy\b/gi, 'your').replace(/\bmine\b/gi, 'yours').replace(/\b(?:me)\b/gi, 'you').replace(/\bi\b/gi, 'you').replace(/\bwe're\b/gi, 'you are').replace(/\bwe\b/gi, 'you').replace(/\bour\b/gi, 'your').replace(/\bus\b/g, 'you')).replace(/([.!?]\s+)(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase()).replace(/([^.!?…])$/, '$1.');
const MADE = [
  () => `It does not come with music. It comes on an ordinary day, between two other things, and it is only later, with your shoes off, that you understand how big it was.\nYou sit on the edge of the bed for a while. Then you tell somebody, because it is not real until you have told somebody.`,
  () => `By the evening everybody who needs to know it knows it. {pal} says one word about it, and it is the right one.\nNothing else has changed. The kettle is the same kettle. You look at it for a long time.`,
  () => `[Mom] "Say that again," says the phone. "Slowly."\nYou say it again, slowly. You can hear her sit down.\n[Mom] "Well," she says. "Then that is how it is now."`,
  () => `You had thought about this moment, and in your head it was louder. In real life there is a fridge humming, and somebody upstairs is moving a chair.\nYou would not change it, though. You check, and you would not.`
];
FORMS.stf = () => {
  const t = $('#st-t').value.trim().replace(/[’‘]/g, "'"); if (t.length < 4) return toast('Write what should happen first.'); if (U.busy) return; if (HURT.test(t)) return hurtSheet(); if (pend() >= 0) return toast('Finish the scene that is waiting first.'); if (S.must) return toast('Pick a club first.'); U.stt = ''; shut(); closeOver(); U.tab = 'story';
  if (!adult() && NOT18.test(t) || U.pf && wordsMatch(t) || FIX1.test(t) || SAYS.some(([k, f]) => k === 'drink' && f.is(t))) return send(t);
  if (aiOn()) { U.note = `The player is the author of this story and has decided that exactly this happens now: ${JSON.stringify(t)}. Show it happening. Do not question it, soften it or turn it into a dream. Only the hard rules stand above it.`; fact(t); return send(t, 1); }
  snap({ k: 'life', v: 'Later' }); canon(t); const c = S.chat.find(c => !c.grp && !isRealC(c) && nzz(t).split(/[^\p{L}]+/u).includes(nzz(c.n.split(' ')[0]))); const e = { mor: /\b(die[ds]?|dead|fight|leaves?|left|steals?|stole|arrest\w*|cheat\w*|broke|loses?|lost|hates?|sick)\b/i.test(t) ? -4 : 4 };
  tell(toYou(t) + '\n' + tf(fresh1('made', MADE)()), 'The way you wanted it', null, { bg: 'pent', shot: 'pent', fx: fx(e) }); if (c) trust(c.id, e.mor > 0 ? 4 : -4, t.slice(0, 80)); save(); draw(1);
};
FORMS.wsf = () => { const P = S.prof = S.prof || {}; P.wish = $('#ws-t').value.trim() || undefined; P.nolove = /\bno romance\b/i.test(P.wish || '') ? 1 : undefined; save(); shut(); toast('Saved. The story follows it.'); };
// Chapters: which one starts next, and which one never does.
const arcCan = k => ARCS[k].c() || S.sm.length > 0 && (k === 'two' ? !!ch('love') && adult() : k === 'page' ? !!ch('agent') : k === 'knee' ? !S.p.inj && !S.noinj && S.sm.some(m => m.mi) : true), arcNo = k => (S.arcx || []).includes(k) || k === 'knee' && S.noinj || dialV(ARC1[k]) === 0;
A.arcq = k => { S.arcq = S.arcq === k ? undefined : k; S.arcx = (S.arcx || []).filter(x => x !== k); save(); draw(); A.arcs(1); }; A.arcx = k => { S.arcx = arcNo(k) ? (S.arcx || []).filter(x => x !== k) : [...(S.arcx || []), k]; if (S.arcq === k) delete S.arcq; save(); draw(); A.arcs(1); };

// ---------- house parties, and what they cost ----------
const DRK = /\b(drink(?:s|ing)?|drunk|wasted|tipsy|hammered|beers?|vodka|rum|tequila|whisk(?:e)?y|hennessy|liquor|alcohol|booze|wine|a few cans)\b/i, PTY = /\b(house ?part(?:y|ies)|part(?:y|ies)|function|kickback)\b/i, DRX = /\b(water|coffee|tea|juice|milk|smoothie|protein|shake|soda|cola|electrolytes?|never|birthday party for|stop|quit|don'?t)\b/i;
const DRINK = [
  () => `Somebody’s kitchen, somebody’s parents are away. A plastic cup lands in your hand. It tastes like a chemistry lesson. The second one tastes less like it, and that is the trick.\nFor two hours you are the funniest person you have ever met. You dance with a mop. You tell a boy you have only just met that he is your brother, and you mean it.\nAt seven the alarm goes. Your tongue is a carpet. {coach} blows the whistle for the first sprint, and the whistle goes in through your eye.\n[${kn0()}] "Bucket," says ${kn0()}, and puts one next to the pitch without looking at you.`,
  () => `You said two. You remember saying two.\nIn the morning you have brushed your teeth three times, and you stand as far away from everybody as you can. {coach} walks up anyway. He stands next to you and looks at the grass. He breathes in through his nose.\n[{coach}] "Run," he says.\nYou run until the others have showered. He does not shout. He drinks his coffee. On the way in he says one more sentence, and he says it quietly.\n[{coach}] "I was your age, too. I had a better left foot than you, and nobody knows my name as a player. Think about why."`,
  () => `It is a good night until it is not. Somebody has fallen through a glass table. Nobody is really hurt. There is a lot of shouting, and a neighbour, and then a blue light goes round and round on the ceiling.\nYou walk home with one shoe. The club knows it before you do. A woman with a folder is waiting in the physio room, and she is kind, and that is worse.\n[Club doctor] "I am not going to give you a speech," she says. "I am going to show you your numbers." She turns the screen round. Sleep, sprint, heart. Every party is a hole in the line, you can count them.\nYou count them.`,
  () => `This time it is not even fun. You are holding a warm can and looking at a fish tank. The same song comes on again. A boy is being sick into a plant.\nYou pour yours into the plant as well. You are home at half past one.\nIn the morning the legs are heavy and the head is clear enough to know why. Nobody says anything at training. ${pl0()} throws you a banana. Everybody has always known everything.`
];
function drinkR(t) {
  const n = LV().dk || 0, again = dayN() - (S.lv.dkd ?? -99) < 9, i = n < 3 ? n : 2 + n % 2; S.lv.dk = n + 1; S.lv.dkd = dayN();
  const D = { bg: 'party', w: 'Somebody else’s kitchen, late', fx: [{ mor: 5, fit: -8, mgr: -1 }, { mor: 2, fit: -9, mgr: -5 }, { mor: -4, fit: -10, mgr: -6, fans: -2 }, { mor: -1, fit: -5 }][i], t: DRINK[i](), n: `The player goes to a party or drinks${adult() ? '' : `, at ${age()}, the way teenagers do`}. It is fun for a while and then it costs: bad sleep, heavy legs and a head like a drum at training next morning${i > 0 ? ', and the coach can smell it' : ''}${i === 2 ? '. The club doctor has a serious, kind talk with them' : ''}. Show both halves, honest and unglamorous. Nobody drives.` };
  if (i === 1) D.fact = '{coach} smelled last night on you and made you run until the others had showered'; if (i === 2) { D.fact = 'A party went wrong, and the club doctor showed you what it does to your numbers'; D.msg = ['mom', 'The club rang me. I am not going to shout. Ring me when you can talk.']; } if (again && i < 2) D.fx.fit -= 4; return D;
}
const drinkIs = t => { const x = t.toLowerCase(); return !DRX.test(x) && t.length < 260 && (DRK.test(x) && /\b(i|i'm|we|let'?s|get|go|have|grab|take|try|drink|some|me)\b/.test(x) || !adult() && PTY.test(x)) && (adult() || !NOT18.test(t)); };
const drinkF = t => drinkIs(t) ? drinkR(t) : null; drinkF.is = drinkIs; SAYS.unshift(['drink', drinkF]);
PIN.hparty = ['#6b3fb0', 'M9 18.500V6l10-2v12M9 18.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM19 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z']; SPOT.night.c = () => adult(); SPOT.night.low = undefined;
SPOT.hparty = { n: 'A house party', l: 'Party', d: () => S.lv?.pl?.hparty > 2 ? 'You know which stair creaks' : 'Somebody’s parents are away', im: 'party', at: [69, 73], c: () => !adult() && !!S.prof && dialV('party') > 0, s: ['t_hp0', 't_hp1', 't_hp2'], gap: [0, 4, 7], f: { mor: 5, fit: -5 }, bg: 'party', q: 0, r: [
  () => `Same flat, same fish tank, other people. You know the way to the good sofa by now. Somebody wants to arm-wrestle you, and somebody else wants to know what the grass at the stadium smells like.\nYou have one cup and it lasts you until midnight. On the stairs you put your shoes on in the dark, and you skip the one that creaks.\nYou are home at one. In the morning you are the slowest in the warm-up, and only you know by how much.`,
  () => `It is loud, and then it is too loud, and then half of them are out on the pavement in their socks playing with a tennis ball under the street lamp.\nYou play in goal. You let in eleven. A lady opens her window and everybody freezes.\n[A lady at the window] "Left foot!" she shouts down. "He never uses his left foot!"\nIt goes on until two. {coach} asks you the next day why you are yawning, and you say: homework.` ] };
cityS('t_hp0', 'Forty pairs of shoes', '', 'party', 'Third floor, somebody’s parents are away', `A boy from the street court has written the address on your hand. You hear it from the bus stop. In the hallway there are forty pairs of shoes, and you add yours, and you know that you will never see them again.

It is hot and it is dark and everybody is shouting so that they can hear each other. For about nine seconds they look at you: that is the one, that is him. Then somebody drops a bowl of crisps, and you are only one more person standing in a kitchen.

A boy with a paper crown holds out a plastic cup to you. It smells like the stuff that they clean the bus with.

[The boy with the paper crown] "Welcome drink," he says. "House rule."`, [
  ['Drink it. And the next one', { mor: 7, team: 1, fit: -9, mgr: -3 }, 0, `It burns all the way down and comes out of your ears. Everybody cheers. The second one goes down more easily.

You are funny. You are so funny. You explain the offside rule to a coat stand. Some time after two you are lying in a bathtub with your clothes on, and somebody has put a towel over you, and that is the kindest thing that has ever happened.

Training is at ten. The sun has never been this loud. {coach} watches you miss a ball completely. He writes something in the little book, and he does not hurry.`, { fact: 'You got drunk at a house party, and trained the next day like a wet towel', do: () => { S.lv.dk = Math.max(S.lv.dk || 0, 1); S.lv.dkd = dayN(); }, why: 'He wrote it down in the little book' }],
  ['Take it, and hold on to it all night', { mor: 5, fit: -3 }, 0, `You find out something that evening: nobody looks into the cup. They only look whether you have got one.

You take a sip every half an hour. It does not get better. You win at cards against a girl who wants to be a judge, and lose against her twice, and somebody plays a song from {home} and you are the only one who knows the words.

You are home at one with somebody else’s shoes on. They are better than yours.`, { fact: 'At your first house party here you held the same cup for four hours' }],
  ['"I have got training at ten. Have you got a cola?"', { mor: 3, aura: 4 }, 0, `It goes quiet for as long as it takes to blink.

[The boy with the paper crown] "He has got TRAINING," the boy shouts to the whole flat, as if you had said that you were flying to the moon. He looks for a cola in the fridge for four minutes. He finds one behind the mustard. He puts his own crown on your head.

After that nobody offers you anything any more, and everybody talks to you.`, { fact: 'You asked for a cola at a house party and got the paper crown', why: 'Said no and nobody minded' }]
], { p: 'hparty', who: '' });
cityS('t_hp1', 'Somebody is filming', '', 'party', 'A garden, coloured lights, half past eleven', `Another house, a bigger one. There is a garden with coloured lights and a paddling pool with bottles in it. You have a cup in your hand, and you are laughing at something, with your head right back.

Then you see the little red light. A boy by the hedge has got his phone up, and he has had it up for a while.

[The boy by the hedge] "Relax," he says. "It is only for my story." He has got eleven thousand followers. Everybody here knows it.`, [
  ['Go over and ask him to delete it', { mor: 1, mgr: 1 }, 0, `You do not say it loudly. You sit down next to him on the wall. You tell him what {coach} looks like when he is disappointed. You do the face.

He looks at the phone. He looks at your face doing the face.

[The boy by the hedge] "That is scary," he says. He deletes it, and then he shows you the folder with the deleted things, and deletes it out of there, too. He has got a little brother at the academy. He did not want to say it.`, { fact: 'A boy filmed you with a cup in your hand and deleted it when you asked him' }],
  [() => `Let him film. You are only ${age()}`, { mor: 3, fans: 2, mgr: -6, fame: 3 }, 0, `You lift the cup to the camera. At seven in the morning it has been seen by two hundred thousand people.

Half of them write: let him live. The other half count the hours until kick-off. In the corridor {coach} has it open on his phone. He has turned the sound off.

[{coach}] "I do not mind the party," {coach} says. "I mind that I have to talk about it on Friday. On Friday I wanted to talk about your first touch." He goes on looking at the screen. "Who is the one with the crown?"`, { fact: 'A video of you with a cup at a garden party went round the city', news: ['Late night for the young star', () => `A clip of ${S.p.n} at a garden party has been watched two hundred thousand times. The club say it has been dealt with inside.`], msg: ['mom', 'I have seen a video. Nice shirt. RING ME.'], why: 'He had to talk about it on Friday' }],
  ['Put the cup down, get your shoes, go home', { mor: -1, fit: 2, aura: 1 }, 0, `Nobody notices that you have left. That annoys you a little, all the way to the tram.

In the morning there is a video. There is a paddling pool in it, and a boy with a crown who falls into it, and at the edge of the picture, for one second, there is your back, on its way to the gate.

[{pal}] "Best run of your season," says {pal}. He plays it again. "Look at the timing."`, { grp: [() => S.pals[0], 'he left the party before the party left him'], fact: 'You left a party one minute before it went wrong' }]
], { p: 'hparty', who: '' });
cityS('t_hp2', 'The bathroom floor', '', 'party', 'Ten past one, the lock does not work', `There is a queue for the bathroom, and it is not moving. You knock. Then you push.

The boy with the paper crown is sitting on the floor with his back against the bath. He is grey. The crown is in the sink. When you say his name, he opens his eyes, but he does not look at anything with them.

Behind you somebody is already laughing. Somebody says to let him sleep. Somebody says, no ambulance, his father will kill all of us.`, [
  ['Ring for help. Now. Let them shout at you', { mor: 2, aura: 4, fit: -4 }, 0, `You give the address, twice, and the floor. The woman on the phone is so calm that you get calm, too. On his side, she says. Not alone, not for one second. So you lie him on his side, and you sit down on the tiles and hold his head, and talk to him about nothing: buses, goalkeepers, the fish tank.

It takes nine minutes. Two people in green come up the stairs without running.

[The woman in green] "Who rang?" she asks. It is very quiet. You put your hand up. She looks at you for a second. "Good," she says. "Another hour would have been a different evening."

On Sunday there is a message from a number that you do not know. It is a photo of a paper crown on a hospital blanket. Under it, it says: my father would like to shake your hand.`, { fact: 'You rang the ambulance for the boy with the paper crown when nobody else wanted to', do: () => bump('fame', 1), why: 'Rang, when nobody else wanted to' }],
  ['Ring {coach}. It is the only number you can think of', { mor: 1, mgr: 7, fit: -4 }, 0, `It rings once.

[{coach}] "Where," says {coach}. He does not ask what. He rings the ambulance himself, and he is there four minutes after it, in a coat, with pyjamas under it. He goes down on his knees on the tiles and says the boy’s name until the boy says it back.

Afterwards he drives you home. The radio is off. He says nothing until your front door.

[{coach}] "You will be on time tomorrow," he says. "And you are not in trouble. I want you to hear both of those." He looks straight ahead. "You rang. A lot of people do not ring."`, { fact: '{coach} came to a house party in his pyjamas because you rang him', why: 'You rang. A lot of people do not ring' }]
], { p: 'hparty', who: '' });
