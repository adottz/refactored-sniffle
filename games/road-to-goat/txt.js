// Road to GOAT: texting. Somebody has a phone in their hand and a life around it. They answer, they answer later, they leave it on read,
// and a conversation is over when one of you is done with it. It all takes time, on the game's clock (truth.js).

// ---------- one conversation ----------
// c.cv = { at the last thing said, n how often it went back and forth, end 1 when it's over, by who ended it }. An hour and a half of silence starts a new one.
const cvO = c => { const t = tkAbs(); if (!c.cv || t - c.cv.at > 95 || t < c.cv.at - 5) c.cv = { at: t, n: 0, end: 0 }; return c.cv; };
const cvMax = c => c.id === 'gaffer' ? 5 : c.id === 'agent' ? 9 : c.grp ? 12 : c.id === 'love' ? 15 : c.rl ? 11 : vOld(c) ? 10 : isMate(c) ? 9 : 6 + Math.round(trOf(c) / 14);
const BYER = /^\W*(?:ok(?:ay)?[, ]+|alright[, ]+|aight[, ]+|anyway[, ]+|well[, ]+|lol[, ]+)?(?:good ?night|night(?: night)?|gn|bye+|goodbye|ttyl|tty(?:l|s)|later|peace|cya|see (?:you|u|ya)(?: (?:later|soon|tomorrow|then|there|saturday|sunday|monday))?|talk (?:later|soon|tomorrow|to (?:you|u) (?:later|soon|tomorrow))|buenas noches|adi[oó]s|chao|ciao|hasta (?:luego|mañana))\b.{0,30}$|\b(?:i'?m (?:going to|gonna go to|off to) (?:bed|sleep)|going to (?:bed|sleep)|(?:i )?(?:gotta|got to|have to|need to|should) (?:go|run|sleep|bounce|dip)(?: now)?|i'?ll let (?:you|u) go|(?:talk|text|hit) (?:to )?(?:you|u) (?:later|tomorrow)|leaving it (?:there|here)|heading out|phone down|i'?m out)\W*$/i;
const ACKR = /^\W*(?:ok+|okay|k+|kk|bet|cool|word|facts|true|sure|fine|right|alright|aight|got (?:it|you)|gotchu|copy|say less|lol+|lmao+|ha(?:ha)+|yeah|yep|yup|yes|no|nah|nope|nice|great|perfect|deal|done|thanks|thank (?:you|u)|thx|ty|appreciate (?:it|you)|love (?:you|u|ya)(?: too)?|same|wow|damn|hm+|mm+|vale|dale|s[ií]|jaja\w*|will do|noted|understood)?(?:[, ]+(?:bro|man|coach|mom|ma|mami|boss|son|love|babe|cool|bet|lol))?[\s.!👍👌❤️🙏😂💀🔥😭🫡💯]*$/iu;
const HOTR = /\b(?:help|emergency|hospital|police|arrest\w*|accident|need you|sos|in trouble|got (?:jumped|robbed)|pregnant)\b/i;
const isQ = t => /\?/.test(t || '');
// You don't type question marks, so your questions are read by their words.
const isAsk = t => isQ(t) || /^\W*(?:(?:so|and|but|yo|bro|aight|ok|okay|wait|nah|man|coach|mom|ma)[, ]+)*(?:who|what|whats|what's|when|where|why|how|hows|which|can|could|do|does|did|is|are|am|should|would|will|wyd|wya|u|you) .|\b(?:what about|how about|tell me|let me know|lmk|wyd|wya|what'?s (?:up|good)|right)\W*$/i.test(t || '');

// ---------- people don't say what isn't so ----------
// Nobody texts from your couch who doesn't live there.
const LIER = /\b(?:in|at|on) your (?:place|crib|house|kitchen|living room|couch|sofa|apartment|condo|flat|spare room|guest room|balcony|shower|bed)\b|\b(?:i|we|he|she|they|\p{Lu}\p{L}+)\b.{0,28}\b(?:burn(?:ed|t)?|broke|ate|finished|cooked|spilled|clogged)\b.{0,30}\byour (?:\w+ )?(?:pots?|pans?|kitchen|stove|fridge|food|couch|sink|toilet|door|wall|rice)\b|\b(?:i'?m|we'?re|i|we) (?:already |just |all )*(?:moved in|unpack(?:ed|ing)|settled in|living (?:with you|here now|at yours))\b|\bour (?:place|kitchen|apartment|crib|couch|living room)\b|\b(?:come|coming|get|when are you) home\b.{0,30}\b(?:we|we'?re|dinner'?s)\b|\byour couch\b/iu;
// "Berto burned the pot": two friends in one kitchen, and it can only be yours.
const LIEP = /\b(?:burn(?:ed|t)?|broke|ate|finished|cooked|spilled|clogged|flooded)\b.{0,30}\bthe (?:\w+ )?(?:pots?|pans?|kitchen|stove|fridge|couch|sink|toilet|tv|microwave)\b/i, lieP = (t, c) => LIEP.test(t) && (/\bwe\b/i.test(t) || S.chat.some(x => x !== c && !x.grp && x.id !== 'mom' && x.id !== 'love' && nzz(t).split(/[^\p{L}]+/u).includes(nzz(x.n.split(' ')[0]))));
const NEARR = /\b(?:i'?m|we'?re) (?:outside(?! (?:the|a|my|of|with|this))|downstairs|at the door|in the lobby)\b|\bdownstairs in (?:ten|five|two)\b|\bten minutes away\b|\bside of the bed\b|\bin your hoodie\b/i;
const FUTR = /\b(?:when|if|once|gonna|going to|will|i'?ll|we'?ll|would|could|can|until|till|before|imagine|want|wanna|is there|does it|has it|how|remember)\b/i;
const txLie = (t, c) => { t = String(t || ''); if (!c || c.grp || isRealC(c) && c.id !== 'love') return false; if (!whHere(c) && (LIER.test(t) || lieP(t, c)) && !FUTR.test(t)) return true; return !whNear(c) && NEARR.test(t) && !FUTR.test(t); };
const txOk = (t, c) => !txLie(typeof t === 'string' ? t : t?.t, c);
// Something to remember has to be true as well, and still be true next month. Tonight's dinner is not a memory.
const FACTX = /\b(?:tonight|today|tomorrow|this (?:morning|afternoon|evening|week)|right now|by (?:mon|tues|wednes|thurs|fri|satur|sun)day|until then|keeps? (?:joking|asking|telling|disputing)|by voice|voice (?:call|note)|phone call|(?:wants?|asked for) a (?:photo|picture)|picture of (?:the|his|her) food)\b/i;
const factOk = f => !FACTX.test(f || '') && (!/\b(?:moved in|lives? with (?:you|the player)|living with (?:you|the player))\b/i.test(f || '') || S.chat.some(c => whIn(c) && nzz(f).includes(nzz(c.id === 'mom' ? 'mom' : c.n.split(' ')[0]))) || /\b(?:said|told|promised|offered|asked|wants?|will|going to)\b/i.test(f));

// ---------- what they answer ----------
const TX = { S: null, m: {} }, txX = id => { if (TX.S !== S) { TX.S = S; TX.m = {}; } return TX.m[id] = TX.m[id] || { n: 0, busy: 0, rest: [] }; };
const txOpen = id => U.chat === id && U.scr === 'chat' && (wide() || U.tab === 'chats');
const txMy = c => { for (let i = c.m.length - 1; i >= 0; i--) if (c.m[i].me) return c.m[i]; return null; };
// Everything you wrote since they last said something.
const txUn = c => { const l = []; for (let i = c.m.length - 1; i >= 0 && c.m[i].me; i--) l.unshift(c.m[i].t); return l.slice(-6).join('\n'); };
const txRead = c => c.m.forEach(m => { if (m.me && m.s !== 2) { m.s = 2; m.rd = tkMin(); m.rdd = dnow(); } });
const txCut = c => { while (c.m.length > (c.grp ? 60 : 44)) c.m.shift(); };
function sendChat(t, cid, cb) {
  const c = S.chat.find(x => x.id === (cid || U.chat)); t = String(t || '').trim(); if (!c || !t) return; if (HURT.test(t)) return hurtSheet(); const X = txX(c.id); txFlush(c, X); const V1 = cvO(c), last = c.m[c.m.length - 1];
  c.m.push({ me: 1, t, s: 1, ...stp() }); c.at = S.y * 100 + S.s; c.un = 0; c.lm = dnow(); c.sp = { n: 0, d: c.sp?.d ?? -99 }; txCut(c); if (!cid) { U.cd = ''; const i = $('#ctext'); if (i) i.value = ''; } if (last && !last.me && last.rq) delete last.rq;
  const vw = vwRead(t, c), n = ++X.n; clearTimeout(X.k); X.busy = 0; if (cb) X.cb = cb; tkAdd(1); V1.at = tkAbs(); if (!X.wt) V1.n++; X.wt = 1; const z = txPlan(c, t, last, V1); if (z.k !== 'go') { X.wt = 0; if (z.k === 'later') { c.pd = { at: tkAbs() + z.m, w: z.w }; } else { txRead(c); if (z.r) txMy(c).r = z.r; V1.end = 1; V1.by = V1.by || 'me'; } save(); draw(); return; }
  delete c.pd; save(); draw(); const S0 = S; X.k = setTimeout(() => { if (S !== S0 || X.n !== n) return; txRead(c); X.busy = 1; draw(); txGo(c, txUn(c) || t, { n, X, vw, end: z.end }); }, aiOn() ? 1100 : 700 + Math.random() * 600);
}
// Do they answer at all, and when? go: now. later: when they wake up or get off work. seen: they read it, and that's that.
function txPlan(c, t, last, v) {
  const a = whAv(c), hot = HOTR.test(t), bye = BYER.test(t), ack = ACKR.test(t), q = last && !last.me && isQ(last.t), lk = k => ({ k: 'seen', r: k }), em = () => { const h = hsh(t + c.m.length) % 10; return c.id === 'gaffer' ? (h < 6 ? '👍' : '') : /love|miss|❤/i.test(t) ? '❤️' : h < 4 ? '👍' : h < 6 && /lo+l|ha|😂|💀/.test(t) ? '😂' : h < 7 ? '❤️' : ''; };
  if (tkEnd()) return { k: 'later', m: 480, w: tkP() === 4 ? 'match' : 'asleep' }; if (a === 'asleep' && !hot && !(v.n > 1 && v.n < 9 && !v.end)) return { k: 'later', m: txWake(c), w: 'asleep' };
  if (bye) { if (v.end || !q && hsh(t + v.n) % 10 < 3) return lk(em()); return { k: 'go', end: 1 }; }
  if (v.end) { if (ack) return lk(em()); v.end = 0; delete v.by; if (v.n > cvMax(c) * 1.6 && !hot && !isAsk(t)) return { k: 'later', m: 50 + hsh(t) % 70, w: 'busy' }; return { k: 'go' }; }
  if (ack && !isAsk(t) && !q && (last && !last.me || v.n > 2)) { if (v.n > 1 || hsh(t + c.id) % 10 < 6) return lk(em()); }
  if (a === 'work' && v.n === 1 && !hot && !isAsk(t) && hsh(c.id + dnow() + tkP()) % 10 < 3) return { k: 'later', m: 45 + hsh(t) % 100, w: 'work' };
  return { k: 'go', end: v.n >= cvMax(c) && !isAsk(t) ? 1 : 0 };
}
const txWake = c => { if (c.id === 'crew') return Math.min(...crewL().map(txWake)); const m = whMin(c), w = (vOld(c) ? 390 : 480) + hsh(c.id + dnow()) % 70; return (w - m + 1440) % 1440 || 30; };
// Whatever was still being typed goes out before your next message.
function txFlush(c, X) { clearTimeout(X.pt); if (X.rest.length) { X.rest.forEach(m => c.m.push({ ...m, ...stp() })); X.rest = []; } X.busy = 0; }
function txDone(c, l, o) {
  const X = o.X, v = cvO(c), id = c.id, S0 = S; X.wt = 0; if (c.sp) c.sp.n = 0; if (o.r) { const m = txMy(c); if (m) m.r = o.r; } tkAdd(c.id === 'gaffer' || c.id === 'agent' ? 14 : l.length ? 6 + hsh((l[0]?.t || '') + c.m.length) % 9 : 2); v.at = tkAbs(); if (o.end || !l.length) { v.end = 1; if (!v.by) v.by = o.bye ? 'me' : id; } const cb = X.cb; X.cb = null;
  const put = m => { c.m.push({ ...m, ...stp() }); txCut(c); c.at = S.y * 100 + S.s; if (txOpen(id)) snd('ding'); else if (!cb) { c.un++; if (m === l[l.length - 1]) note({ img: cav(c, 'rd'), h: c.n, t: m.t, go: () => A.openc(id) }); } }, slow = txOpen(id) && l.length > 1 && !still() && pace();
  if (cb && l.length) cb(l); if (!slow) { l.forEach(put); X.busy = 0; save(); return draw(); } X.rest = l.slice(1); put(l[0]); save(); draw(); const step = () => { X.pt = setTimeout(() => { if (S !== S0 || !X.rest.length) { X.busy = 0; return; } put(X.rest.shift()); if (!X.rest.length) X.busy = 0; save(); draw(); if (X.rest.length) step(); }, 700 + Math.min(1500, (X.rest[0]?.t || '').length * 28)); }; step();
}
function txLocal(c, t, o) {
  const v = cvO(c), id = c.id; let l = [], r = ''; if (id === 'mom' || id === 'love') bump('mor', 1); if (id === 'gaffer') bump('mgr', .4); const M1 = x => ({ t: x, o: hsh(x) });
  if (o.vw && id !== 'crew' && VWS.heard[o.vw.k]) l = [M1(vMsg(vwSay('heard', VWS.heard[o.vw.k] ? o.vw.k : 'meet', c), c))]; else if (o.vw && VWS.heard[o.vw.k]) l = shuffle(crewL()).slice(0, 2).map(q => ({ by: q.n.split(' ')[0], t: vMsg(vwSay('heard', o.vw.k, q), q) }));
  else if (id === 'crew') { bump('mor', 1); l = crewSays(t).filter(([q, x]) => txOk(x, q)).map(([q, x]) => { trust(q.id, .5); return { by: q.n.split(' ')[0], t: vMsg(x, q), o: hsh(x) }; }); if (v.n > 1) l = l.slice(0, 2); } else if (c.grp) { bump('team', .5); l = squadSays(t); if (v.n > 1) l = l.slice(0, 2); } else { const w = offTalk(c, t); if (w.tr) trust(id, w.tr); l = w.m; if (v.n > 2 || o.end) l = l.slice(0, 1); }
  let end = o.end || l.some(m => BYER.test(m.t || '')); if (!end && v.n > 2 && !isQ(l[l.length - 1]?.t) && Math.random() < v.n / (cvMax(c) * 1.6)) end = 1; if (o.bye && l.length && isQ(l[l.length - 1].t)) { l = []; r = '❤️'; } l = l.map(m => ({ ...m, t: noCall(m.t) })); txDone(c, l, { X: o.X, end, r, bye: o.bye });
}
async function txGo(c, t, o) {
  const S0 = S, X = o.X, gone = () => S !== S0 || X.n !== o.n; o.bye = BYER.test(t) ? 1 : 0; if (!aiOn()) { setTimeout(() => { if (!gone()) txLocal(c, t, o); }, 500 + Math.random() * 900); return; }
  try {
    let bad = ''; for (let k = 0; k < 2; k++) {
      const r = await askQ(chatPrompt(c, t, { ...o, bad }), 60000); if (gone()) return; let l = txList(c, r); const L0 = l.length, w = m => c.id === 'crew' ? crewL().find(q => q.n.split(' ')[0] === m.by) : c, lies = l.filter(m => txLie(m.t, w(m)));
      if (lies.length && !k) { bad = lies.map(m => m.t).join(' / '); if (lies.length === L0) continue; } l = l.filter(m => !lies.includes(m)); const rx = RXOK.includes(r?.react) ? r.react : ''; if (!l.length && (L0 || !rx && !o.end && cvO(c).n < 2)) { if (!k) { bad = ''; continue; } throw { code: 'quiet' }; } if (!l.length && !rx && !r?.end) throw { code: 'bad' };
      const e = {};['mor', 'aura', 'mgr', 'team'].forEach(z => { const v = lim(r.fx?.[z], 4); if (v) e[z] = v; }); fx(e); const dt = Math.round(lim(r.trust, 6)); if (dt && !c.grp) trust(c.id, dt);
      if (r.fact && factOk(str(r.fact, 160)) && c.fd !== dnow()) { c.fd = dnow(); fact(str(r.fact, 160)); } if (r.plan && !o.vw) txPlanAi(c, t, r.plan); if (o.bye) l = l.filter(m => !isQ(m.t)).slice(0, 1); const end = o.end || r.end || l.length && BYER.test(l[l.length - 1].t) ? 1 : 0;
      if (l.length && !c.grp && !isRealC(c) && HAVE.has(r.photo) && BGS.includes(r.photo) && !(homeBG() === r.photo && !whHere(c))) l[0].img = r.photo; const rp = txRp(r.replies); if (rp.length && l.length && !end) l[l.length - 1].rp = rp; return txDone(c, l, { X, end, r: rx, bye: o.bye });
    }
  } catch (e) { if (gone()) return; if (e?.code !== 'quiet') fail(e); txLocal(c, t, o); }
}
const RXOK = ['❤️', '😂', '🔥', '👍', '😭', '💀', '🙏', '👀', '😮', '🫡'];
function txList(c, r) {
  const cw = c.id === 'crew' && crewL(), L = c.grp && !cw ? squadOf(S.club) : [], a = (Array.isArray(r?.msgs) ? r.msgs : []).map(x => c.grp ? { by: str(x?.from, 40), t: noCall(str(x?.text, 300)) } : { t: noCall(str(x?.text ?? x, 400)) }).filter(x => x.t && (!c.grp || x.by && nzz(x.by) !== nzz(S.p.n) && nzz(x.by) !== nzz(first()))).slice(0, c.grp ? 3 : 2);
  return !c.grp ? a : a.map(x => ({ t: x.t, by: cw ? (cw.find(q => nzz(q.n.split(' ')[0]) === nzz(x.by.split(' ')[0])) || cw[0]).n.split(' ')[0] : sn((L.find(p => nzz(p.n) === nzz(x.by)) || L.find(p => nzz(sn(p.n)) === nzz(x.by)))?.n || x.by) }));
}
function txPlanAi(c, t, p) { const k = str(p?.k, 12); if (!VWK[k] || /^(gaffer|squad)$/.test(c.id)) return; const n = (Array.isArray(p.who) ? p.who : []).map(x => nzz(str(x, 40).split(' ')[0])), w = S.chat.filter(z => !z.grp && !isRealC(z) && n.includes(nzz(z.n.split(' ')[0]))).map(z => z.id); vwAdd(k, w.length ? w : vwWho('', c), `${t} ${str(p.when, 20)}`.trim().slice(0, 110), k === 'other' ? str(p.what, 80) : ''); }

// ---------- answers that were kept waiting ----------
// Looks after every move of the clock. Whoever has woken up or got off work writes back now.
function txTick() {
  txLate();
  if (!S || SK.on || U.busy || !gameEl.hidden || S.over) return; const n = tkAbs(); let k = 0; for (const c of S.chat) { if (!c.pd) continue; if (c.pd.at - n > 4000) c.pd.at = n + 60; if (c.pd.at > n || k > 1) continue; const X = txX(c.id); if (X.busy || !(whAv(c) !== 'asleep') || tkEnd()) continue; const t = txUn(c); delete c.pd; if (!t) continue; k++; txRead(c); const v = cvO(c); v.n = 1; v.end = 0; delete v.by; X.busy = 1; txGo(c, t, { n: X.n, X, late: 1 }); }
}
const txPoll = () => { if (S?.mq?.length || S?.chat?.some(c => c.pd)) { clearTimeout(U.txk); U.txk = setTimeout(txTick, 900); } };

// ---------- three things you could say back ----------
// Only what fits this message. No filler, and nothing when there's nothing to say.
const RPNO = /^\W*(?:lo+l|lmao+|ha(?:ha)+h?|oh+|ok(?:ay)?|wow|damn|facts|bet|word|say less|you'?re (?:bugging|buggin|crazy|wild|wilding|tripping|insane|an idiot|not funny)|shut up|i hate you|stop it|no way|for real)?[\s.!?😂💀🔥👍❤️😭]*$/iu;
const txRp = l => (Array.isArray(l) ? l : []).map(x => str(x, 70)).filter(x => x && !RPNO.test(x)).filter((x, i, a) => a.findIndex(y => nzz(y) === nzz(x)) === i).slice(0, 3), sugOn = () => LS.get('rtg_sug') !== '0';
// A message the game sent by itself has no answers yet. They are written when you open it.
function txSug(c) {
  const m = c?.m[c.m.length - 1]; if (!m || m.me || m.call || m.rp || m.rq || !sugOn() || !aiOn() || c.cv?.end && c.cv.by || (m.d ?? 0) < dnow() - 3) return; m.rq = 1; const S0 = S; askQ(`Suggest what ${S.p.n} could text back in the soccer career game "Road to GOAT".
WHO WROTE: ${c.n}. ${c.role}. ${(c.d || '').slice(0, 160)}${c.grp ? '' : ' ' + whLine(c)}
RIGHT NOW: ${nowT()} ${whHomeT()}
WHAT THE PLAYER HAS SAID THEY WILL DO: ${JSON.stringify(vwFacts())}
LAST RESULT: ${JSON.stringify(pubF().last_results[0] || 'no match yet')}
CHAT: ${JSON.stringify(txHist(c, 8))}
HOW ${first()} TALKS: ${VOX[vMe()].n}. ${VOX[vMe()].ai}
${txRpR()}
Reply with only this JSON: {"replies":["...","...","..."]}`, 25000).then(r => { if (S !== S0) return; m.rq = 2; const l = txRp(r?.replies); if (l.length) m.rp = l; save(); if (txOpen(c.id)) draw(); }).catch(() => { if (S === S0) { m.rq = 2; if (txOpen(c.id)) draw(); } });
}
const txRpR = () => `"replies" are texts ${first()} would really send to answer THIS message: if it asks something, each one answers it, each differently. Use the names, days and things that were mentioned. 2 to 9 words. Never empty reactions like "lol", "haha", "you're bugging", "that's crazy", "say less", "facts". Never something that is not true in STATE. If the message needs no answer, give an empty list.`;
const QKW = [[/\bhow much\b/, [['More than I\'d say out loud', 'Why, what do you need?', 'Not enough yet']]], [/\bwhat (?:happened|'?s wrong|is wrong)\b|\byou (?:ok|okay|good|alright)\b/, [['I\'m good. Long day', 'Not really. Rough day', 'Nothing. I\'ll tell you later']]], [/\bhow (?:are|r) (?:you|u)\b|\bhow'?s (?:it|everything|life)\b/, [['Good. Tired', 'I\'ve been better', 'All good here. You?']]], [/\bwhen\b|\bwhat (?:time|day)\b|\bwhich day/, [['Tonight', 'Tomorrow', 'I\'ll let you know by Friday']]], [/\bwhy\b/, [['Long story', 'I had my reasons', 'I honestly don\'t know']]], [/\bwhere\b/, [['At home', 'Out. Why?', 'Just left training']]], [/\bwho\b/, [['Nobody you know', 'I\'ll tell you when I see you', 'Why do you ask?']]], [/\b(?:do|did|are|is|was|were|can|could|will|would|have|has|should|you) (?:you|u|i|we|it|that|he|she|they|coming|eating|sleeping|still)\b/, [['Yes', 'No', 'Not sure yet'], ['Yeah, I did', 'Not yet', 'I can\'t right now']]]];
function quick(c, t) {
  t = String(t || ''); if (BYER.test(t)) return []; const q = nzz(t), qs = isQ(t) || /^(?:yo |so |and |bro |hey )?(?:who|what|when|where|why|how|did|do|does|are|is|can|will|you \w+ing)\b/.test(q), h = hsh(t + c.id), k = c.id === 'crew' ? 'bf' : c.id === 'squad' ? 'pal' : tkOf(c), or = qs && /\b(\w[\w' ]{1,22}?),? or (\w[\w' ]{1,22}?)\?/.exec(t.split(/[.!]\s/).pop()), out = l => l.filter(x => adult() || !NOT18.test(x)).map(x => { const y = vDia(x, vMe()); return y[0].toUpperCase() + y.slice(1); });
  if (or && !/\b(?:what|not|no)$/i.test(or[2]) && words(or[1]) < 4) return out([or[1].trim(), or[2].trim(), 'Neither']); const w0 = qs ? QKW.findIndex(x => x[0].test(q)) : -1, l0 = QKW[w0]?.[1]; if (w0 > -1 && w0 < QKW.length - 1) return out(l0[h % l0.length]); const r = k === 'gaffer' ? null : (k === 'mom' || k === 'old') && QKO.find(x => x[0].test(q)) || QKR.find(x => x[0].test(q)); return r ? out(r[1][h % r[1].length]) : l0 ? out(l0[h % l0.length]) : [];
}

// ---------- the prompt ----------
const txWh = m => m.d === undefined ? m.w || '' : `${dayT(m.d)} ${hm2(m.h ?? 0)}`, txHist = (c, n) => c.m.slice(-n).map(m => `[${txWh(m)}] ${m.me ? S.p.n : m.by || c.n}: ${m.call ? '(' + m.t + ')' : m.t}${m.r ? ` (${m.me ? 'they' : 'player'} reacted ${m.r})` : ''}`);
function txHow(c, o) {
  const v = cvO(c), mx = cvMax(c), a = c.grp ? '' : whAv(c); return `THE CONVERSATION
- It is ${nowT()}
- Nothing in it has happened except what CHAT SO FAR and STATE say. The dates in front of the messages are real: if the player said "I'm gonna" an hour ago, it has NOT happened yet, and it cannot have happened overnight by itself. React to a plan like a person: ask when and how, doubt it, look forward to it, make conditions.
- Answer what was really written, with the one or two things a person would pick up on. Use what you know from STATE: names, days, places. If you do not understand it, say so. Do not repeat a joke, a question or a sentence pattern from CHAT SO FAR.
- Not every text needs an answer. If there is nothing left to say, "msgs" may be empty with a "react" (${RXOK.join(' ')}) and "end":true.
- This is exchange ${v.n} of the conversation. ${o.end ? 'It ends NOW: one last short text, no question, and "end":true. Have a normal reason if you need one (work, sleep, food, somebody at the door).' : v.n > mx * .6 ? 'It has gone on for a while. Let it run out soon, with a normal reason, and set "end":true.' : 'End it ("end":true) as soon as it has naturally run out. Do not keep it alive with a new question every time.'}${o.bye ? ' The player is saying goodbye. Say goodbye in a few words or only react. No question.' : ''}${o.late ? ' You read this late, because you were asleep or busy. You are answering now.' : ''}${a === 'work' ? ' You are at work right now, so be short.' : a === 'asleep' ? ' It is the middle of the night for you.' : ''}
${o.bad ? `- Your last try said something untrue about where you are: ${JSON.stringify(o.bad)}. You are not at the player's home. Write it again.\n` : ''}- ${txRpR()}
- "plan" only when the player just told you they WILL do something for or with you and it is not in STATE.plans_and_promises yet: {"k":"move|visit|money|call|tickets|meet|other","what":"short, in the second person: Get him a job at the club","who":["first names"],"when":"tomorrow"}. Otherwise null.
- "fact" is null in almost every reply. It is only for something that will still matter in a year and is already true, or for what was said ("You told Rico ..."). Never write a plan down as if it had happened.`;
}
const txRules = () => `${gOn() ? '- What the player says HAS HAPPENED in their life or career has happened. React to it, never argue about whether it is real. What they say they are GOING to do is still only a plan.' : '- Never claim a future match result, a signed transfer or a trophy.'}`;
function groupPrompt(c, text, o) {
  const crew = c.id === 'crew', l = crew ? crewL() : squadOf(S.club).slice(0, 18).map(p => p.n);
  return `${crew ? `This is "${c.n}", the private group chat of ${S.p.n} and the friends ${S.p.n} grew up with, in the soccer career game "Road to GOAT". They are not footballers. They knew ${first()} before the money.` : `This is the private group chat of the ${S.club} squad in the soccer career game "Road to GOAT". ${S.p.n} is a team-mate.`}
${RULES}
${txRules()}
${crew ? `- Whoever has something to say answers, often only one or two of them. They have their own lives (work, court dates, girlfriends, rent, dreams, jealousy), roast each other, talk to each other as well, and do not worship ${first()}.
- Only these people write: ${JSON.stringify(l.map(x => ({ name: x.n.split(' ')[0], who: x.role, about: descOf(x), where: whLine(x), right_now: whAv(x), closeness: Math.round(trOf(x)) + ' of 100', talks: VOX[vOf(x)].n + '. ' + VOX[vOf(x)].ai })))}` : `- One to three team-mates answer, each in a short, natural text with their own rhythm. Banter about football, food, music, travel and training. Nothing mean, nothing about private lives, money problems, politics or injuries that STATE does not list.
- Only these people can write, and this is where each of them is from: ${JSON.stringify(Object.fromEntries([...new Set(S.pals.concat(l))].slice(0, 18).map(n => [n, vMate(n)])))}
HOW PEOPLE TALK: ${JSON.stringify(Object.fromEntries([...new Set(S.pals.concat(l).slice(0, 18).map(vMate))].slice(0, 9).map(k => [k, VOX[k].ai])))}`}
STATE: ${JSON.stringify(facts())}
RECENT STORY: ${JSON.stringify(S.story.slice(-3).map(x => `[${agoT(x.dn) || x.w}] ` + bare(x.t || '').slice(0, 360)))}
${txHow(c, o)}
CHAT SO FAR: ${JSON.stringify(txHist(c, 18))}
${S.p.n} just wrote: ${JSON.stringify(text.slice(0, 600))}
Reply with only this JSON: {"msgs":[{"from":"${crew ? 'first name' : 'exact name'}","text":"..."}],"react":null,"end":false,"replies":[],"fx":{"mor":0,"aura":0,"team":0},"plan":null,"fact":null}. 0 to 3 short messages. Each fx value from -4 to 4.`;
}
function chatPrompt(c, text, o = {}) {
  if (c.grp) return groupPrompt(c, text, o); return `You are ${c.n}, texting with ${S.p.n} in the soccer career game "Road to GOAT". You are: ${c.role}. ${c.d}
WHERE YOU ARE: ${whLine(c)}
${c.rl && adult() ? rlFact(c) : ''}
${RULES}
${txRules()}
HOW YOU TALK (${VOX[vOf(c)].n}): ${VOX[vOf(c)].ai}
STATE: ${JSON.stringify(facts())}
RECENT STORY: ${JSON.stringify(S.story.slice(-4).map(x => `[${agoT(x.dn) || x.w}] ` + bare(x.t || '').slice(0, 420)))}
TRUST: ${Math.round(trOf(c))} of 100
WHAT YOU REMEMBER ABOUT THE PLAYER: ${JSON.stringify((S.rem?.[c.id] || []).map(x => `${x[0]} (${x[2]})`))}
${txHow(c, o)}
CHAT SO FAR: ${JSON.stringify(txHist(c, 18))}
They just wrote: ${JSON.stringify(text.slice(0, 600))}
Reply like a real person with a phone in one hand: ONE short message, 3 to 20 words, in your own voice. A second one only when it is really a separate thought. If they asked something, the first words answer it. You have your own day, your own problems and your own opinion, and you do not always agree, answer everything or say it nicely. Trust under 40 means cold, short or late; over 75 means you can say anything to them. No advice columns, no greetings, no "I'm proud of you" out of nowhere, nothing cute, no one-liners that sound written. ${isRealC(c) ? '' : 'Rarely, when you were asked or there is something to show, send a photo of where YOU are: "photo" is one of kitchen, street, dinner, car, beach, party, court, studio, papers, bus.'} Reply with only this JSON: {"msgs":["..."],"react":null,"end":false,"replies":[],"photo":null,"trust":0,"fx":{"mor":0,"aura":0,"mgr":0,"team":0},"plan":null,"fact":null}. Each fx value from -4 to 4.`;
}

// ---------- the screen ----------
A.cvend = () => { const c = ch(U.chat); if (!c) return; const v = cvO(c); v.end = 1; v.by = 'me'; const m = c.m[c.m.length - 1]; if (m) { delete m.rp; m.rq = 3; } save(); draw(); };
SCR.chat = c => {
  const X = txX(c.id), v = c.cv, L = c.m[c.m.length - 1], nw = !c.grp && !isMate(c) && c.id !== 'gaffer' && !whNear(c), over1 = v?.end && tkAbs() - v.at < 95, lab = m => m.d === undefined ? m.w : `${dayT(m.d)} ${hm2(m.h ?? 0)}`, brk = i => { const m = c.m[i], p = c.m[i - 1]; return !p || (m.d === undefined || p.d === undefined ? m.w !== p.w || m.d !== p.d : m.d !== p.d || (m.h ?? 0) - (p.h ?? 0) > 60); }, q = L && !L.me && !L.call && !X.busy && !over1 ? sugOn() ? L.rp || (L.rq === 1 || L.rq === 3 ? [] : quick(c, L.t)) : [] : null;
  return `<div class="ctx">${c.grp ? esc(c.role) : `${esc(c.role)}<br>${isMate(c) ? 'Bond' : 'Trust'} ${Math.round(trOf(c))}. ${TRW(trOf(c))}.${nw ? `<br>${esc(cap1(cyN(whCity(c))))}, ${hm2(whMin(c))} there` : ''}`}</div>${vwBar(c)}` + (c.m.length ? '' : `<p class="mut" style="text-align:center;margin-top:40px">Say something first.</p>`) + c.m.map((m, i) => (brk(i) ? `<div class="ctx">${esc(lab(m))}</div>` : '') + (m.call ? `<div class="ctx cl">${ic('call', 15)}${esc(m.t)}</div>` : `<div class="mrow ${m.me ? 'mine' : ''}">${c.grp && !m.me ? (c.m[i - 1]?.by !== m.by || brk(i) ? ini(m.by || '', 'xs') : '<span class="xsp"></span>') : ''}<button class="${m.me ? 'b2' : 'b1'} ${m.img ? 'ph' : ''}" data-a="rx" data-v="${i}" ${m.me ? 'tabindex="-1"' : 'title="React"'}>${m.by && (c.m[i - 1]?.by !== m.by || brk(i)) ? `<b class="by" style="color:${mix(HUE[hsh(m.by) % 7], isDark() ? '#ffffff' : '#000000', isDark() ? .45 : .15)}">${esc(m.by)}</b>` : ''}${m.img ? scene(m.img) : ''}${m.me ? esc(m.t) : emT(m.t)}${m.r ? `<i class="rxn">${m.r}</i>` : ''}</button></div>`)).join('')
    + (X.busy ? '<div class="b1 typing"><i></i><i></i><i></i></div>' : L?.me && L.s ? `<div class="rdm">${L.s === 2 ? `Read ${hm2(L.rd ?? 0)}` : `Delivered${c.pd ? { asleep: `. ${c.grp ? 'Everybody' : c.n.split(' ')[0]}'s asleep, it's ${hm2(c.id === 'crew' ? whMin(crewL()[0] || c) : whMin(c))}${nw ? ' there' : ''}`, work: `. ${c.n.split(' ')[0]}'s at work`, busy: `. ${c.n.split(' ')[0]}'s busy, back in a bit`, match: '. Your phone\'s in the bag till after the match' }[c.pd.w] || '' : ''}`}</div>` : '') + (q ? `<div class="qr">${q.map(z => `<button data-a="qs">${esc(z)}</button>`).join('')}<button class="qx" data-a="cvend">Leave it there</button></div>` : '') + (tkEnd() && tkP() === 3 && !S.ps && c.pd ? `<button class="btn alt wide" style="margin-top:14px" data-a="txbed">It's late. Go to sleep</button>` : '');
};
A.txbed = () => { if (!canGo0()) return; U.tab = 'story'; A.go(); };

// ---------- who writes to you first ----------
// People write when they have a reason and when it goes both ways. Somebody you never answer writes once, waits, tries again much later, and then stops.
// c.lm the day you last wrote to them, c.sp { d the day they last wrote first, n how many of those you left without a word }.
const txGap = c => { const a = c.lm === undefined ? 99 : dnow() - c.lm, n = c.sp?.n || 0, k = /^(mom|love)$/.test(c.id) ? .7 : trOf(c) > 75 ? 1 : trOf(c) > 45 ? 1.4 : 2.2; return Math.round(k * (n > 2 ? 45 : n > 1 ? 21 : n ? 9 : a < 2 ? 2 : a < 6 ? 4 : a < 20 ? 7 : 10)); };
const txBusy = c => !!c.pd || txX(c.id).busy || !!c.cv && dnow() * 1440 <= c.cv.at && tkAbs() - c.cv.at < 95;
function txMay(c, t) {
  if (c.grp || SK.on) return !SK.on; const d = dnow(), z = c.sp = c.sp || { n: 0, d: -99 }, D = S.spd?.d === d ? S.spd : S.spd = { d, n: 0 }; if (txBusy(c) || D.n || d - z.d < txGap(c)) return 0; D.n++; z.d = d; z.n++;
  if (whAv(c) === 'asleep') { (S.mq = S.mq || []).push({ id: c.id, t, d }); if (S.mq.length > 4) S.mq.shift(); return 0; } return 1;
}
// A group: a handful of lines when something happened, more often if you're part of it, and never while you're in the middle of one.
function txMayG(g) {
  if (SK.on) return 0; const d = dnow(), z = g.sp = g.sp || { d: -99, n: 0 }, a = g.lm === undefined ? 99 : d - g.lm; if (txBusy(g)) return 0; if (z.d === d) return z.n < (a < 4 ? 3 : 2) && ++z.n; if (d - z.d < (a < 3 ? 1 : a < 10 ? 3 : 6)) return 0; z.d = d; z.n = 1; return 1;
}
// What somebody wanted to say while you had the time wrong: it comes when they're up, or not at all.
function txLate() { if (!S.mq?.length) return; const d = dnow(); S.mq = S.mq.filter(q => { const c = ch(q.id); if (!c || d - q.d > 1 || txBusy(c)) return false; if (whAv(c) === 'asleep') return true; msg(c.id, q.t, 1, 1); if (txOpen(c.id)) c.un = 0; else note({ img: cav(c, 'rd'), h: c.nn || c.n, t: q.t, go: () => A.openc(c.id) }); save(); draw(); return false; }); }
const txDrop = () => { if (S.mq) S.mq = S.mq.filter(q => dnow() - q.d < 2); };

// ---------- clean words ----------
const noCall = t => String(t || '').replace(/\b(call|ring|phone|facetime) me\b/gi, (m, v) => v === v.toUpperCase() ? 'TEXT ME' : v[0] === v[0].toUpperCase() ? 'Text me' : 'text me').replace(/\b(I'll|I will|i'll|i will|Ill|ima|I'ma) (?:call|ring|phone|facetime) (you|u)\b/g, '$1 text $2').replace(/\b(?:pick up the phone|pick up when i call)\b/gi, 'answer me').replace(/\bTried you\. /g, '').replace(/\bvoice (?:note|message|memo)s?\b/gi, 'text').replace(/\ba quick call\b/gi, 'a minute');
// "Tony "Pictures first."" is Tony talking, also when the brackets went missing.
const SAYB = /^[ \t]*([\p{Lu}][\p{L}\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f'’.-]{1,24}(?: [\p{Lu}][\p{L}'’.-]{1,18})?)[ \t]*:?[ \t]*(?=["“][^\n]*["”])/gmu, NOTN = /^(?:He|She|They|You|It|Then|And|But|So|Now|No|Yes|The|Somebody|Nobody|Everybody|Behind|Outside|Inside|Next|Later)$/;
const sayFix = t => String(t || '').replace(SAYB, (m, n) => NOTN.test(n) ? m : `[${n}] `);
// A name in your phone may have hearts on it. Nobody says the hearts out loud.
const EMJ = /[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f]+/gu;
function nmFix(c) { if (!c || c.grp || !c.n) return ''; const n = c.n.replace(EMJ, '').replace(/\s+/g, ' ').trim(); if (n === c.n || n.length < 2) return ''; const w = c.n; c.nn = w; c.n = n; return w; }
function nmAll() {
  const R1 = []; for (const c of S.chat) { const a = c.n?.split(' ')[0], w = nmFix(c); if (w) R1.push([w, c.n], [a, c.n.split(' ')[0]]); } const f = t => R1.reduce((s, [a, b]) => a === b || !a ? s : s.split(a).join(b), t), old = S.nmv !== 1; if (R1.length || old) for (const c of S.story) for (const k of ['t', 't2', 'ch', 'why']) if (typeof c[k] === 'string') { c[k] = f(c[k]); if (k === 't' && c.ai) c[k] = sayFix(c[k]); }
  if (R1.length) { S.mem = S.mem.map(f); for (const c of S.chat) { c.role = f(c.role || ''); c.m.forEach(m => { if (m.t) m.t = f(m.t); if (m.by) m.by = f(m.by); if (m.rp) m.rp = m.rp.map(f); }); } crewSync(); }
  if (old) { S.nmv = 1; S.memd = S.memd || {}; S.mem = S.mem.filter(m => !FACTX.test(m) || S.canon?.includes(m)); if (S.ideas) S.ideas = S.ideas.filter(x => !/\bcall\b/i.test(x)); for (const c of S.chat) { c.m = c.m.filter(m => !m.call); const l = c.m.filter(m => m.me).pop(); if (l?.d !== undefined) c.lm = l.d; else if (l) c.lm = dnow() - 1; } if (S.story.some(c => c.sn?.[0] === 'p_house' && c.sn[1]?.[0] === 0) && crewL().some(whIn)) S.lwq = 1; }
}
// The first version of the condo came with your friends in it, whether you'd said so or not.
NOWS.push(() => { if (!S?.lwq) return; const l = crewL().filter(whIn); if (!l.length) return; return { p: 60, img: cav(l[0]), h: `${vwNm(l.map(c => c.id))} live with you?`, t: 'The game moved them in without asking. You decide.', a: 'lwq', v: '' }; });
A.lwq = v => {
  const l = crewL().filter(whIn), ids = l.map(c => c.id), N = vwNm(ids); if (!l.length) { delete S.lwq; return draw(); } if (!v) return sheet(`${N} live with you?`, `<p>When you picked the condo, the game put them in it without asking you. Leave it like that, or send them home and move them in when you want to.</p><div class="stack" style="margin-top:14px"><button class="btn wide" data-a="lwq" data-v="y">Yes, they live here</button><button class="btn alt wide" data-a="lwq" data-v="n">Not yet. I'll move them in myself</button></div>`);
  delete S.lwq; shut(); if (v === 'n') { LV().with = (LV().with || []).filter(i => !ids.includes(i)); S.mem = S.mem.filter(m => !l.some(c => m.includes(c.n.split(' ')[0])) || !/\b(?:condo|room|smoke alarm|stove|live|lives)\b/i.test(m)); fact(`You live ${homeW()}, on your own`); fact(`${N} stayed the first two nights in ${CT()} to help you settle in, and then flew home`); vwAdd('move', ids, 'y\'all can move in when i get my place'); toast(`${N} went home. Move them in whenever you want.`); } save(); draw();
};
