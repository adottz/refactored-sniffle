// Road to GOAT: the live layer. Claude writing the story as you watch, phone calls with a voice, sound, and speaking instead of typing.

// ---------- the narrator, streamed ----------
const BGS = ['street', 'pent', 'dinner', 'kitchen', 'party', 'car', 'beach', 'court', 'studio', 'tv', 'papers', 'press', 'train', 'dressing', 'tunnel', 'physio', 'bench', 'bus', 'jet', 'airport', 'flares', 'net', 'gold', 'goal'];
const freePics = () => { const u = used(); return Object.keys(FACES).filter(k => HAVE.has(k) && !/^(y|mo|da|ag|co)/.test(k) && !u.has(k)); };
function livePrompt(text, fxr, kind) {
  const con = S.chat.filter(c => !c.grp).map(c => ({ name: c.n, who: c.role, about: (c.d || '').slice(0, 140), trust_0_100: Math.round(trOf(c)), real_person: isRealC(c) || undefined, lately: c.m.slice(-3).map(m => (m.me ? 'you: ' : 'them: ') + m.t.slice(0, 90)) }));
  return `You narrate "Road to GOAT", an interactive soccer life story, in second person present tense. The player lives inside it, so every reply is a real scene they can see, hear and smell.
${RULES}
- ${fxr ? `The next match has not been played yet: ${tname(fxr.h)} v ${tname(fxr.a)}, ${fxr.name}. The player can write matches. If their text says what HAPPENS in that match (a score, a goal, a result, "we win", "I score twice"), write it their way as a full match scene and fill "match" with the final numbers. The player's side is ${tname(fxr.nat ? S.p.nat : S.club)}. Use real team-mates from STATE as scorers. If the text is only a hope, a plan, a promise, a bet or talk about the match, leave "match" null and never state a result.` : 'No match is waiting. "match" must be null.'}
- Never state a signed transfer, a trophy or the result of any other future match. Turn those into plans, talks and tension.
HOW TO WRITE
- 3 to 6 paragraphs, 170 to 300 words. Start inside the moment. Follow exactly what the player did and make it matter, then let somebody answer them.
- Name the real place: the club's city, a street or quarter, the weather, the light, food, music, what hands are doing. One strange small detail beats three big ones.
- Put real conversation in it. Every spoken line goes on its own line like this: [First name] "What they say." Use the exact first name from PEOPLE, or [${first()}] only for words the player typed. Each person has their own rhythm and their own opinion, and they do not always agree with the player.
- End on something open: a question, a look, a message, a door. Never decide the player's next move for them.
- Keep to what STATE, PEOPLE and REMEMBERED say. Bring back old details when they fit.
STATE: ${JSON.stringify(facts())}
PEOPLE IN THE PLAYER'S LIFE: ${JSON.stringify(con)}
STORY SO FAR (latest last): ${JSON.stringify(S.story.slice(-8).map(c => (c.me ? 'PLAYER: ' : c.w + ': ') + bare(c.t || '').slice(0, 520) + (c.ch ? ' PLAYER ANSWERED: ' + c.ch : '')))}
${kind === 'open' ? `The player wrote this about themselves: ${JSON.stringify(S.bio)}\nWrite the opening scene: day one at ${S.club}, number ${S.p.num}, using the details they gave.` : kind === 'match' ? `This match has just been played: ${JSON.stringify(S.sm[0])}. In "gl" each entry is [minute, side 0 home or 1 away, scorer, , assist] and "*" is the player. ${JSON.stringify(text)}\nTell it as a scene: the walk out, the moments that decided it, the dressing room after. Keep every number exactly right and invent no extra goals. "match" must be null and every fx 0.` : `PLAYER NOW: ${JSON.stringify(text.slice(0, 900))}`}
OUTPUT, in exactly this order:
1. One line of JSON: {"when":"day and time of day, place","bg":"one of ${BGS.join('|')}","with":"full name of the main person in the scene from PEOPLE, or empty","meet":null}
   When the scene brings in somebody new who will matter, "meet" is {"name":"First Last","role":"short, like Bookshop owner","about":"one sentence, an adult","pic":"id"} with an id from: ${freePics().map(k => k + ' = ' + (FACES[k][0] === 'f' ? 'woman, ' : 'man, ') + FACES[k][2]).join('; ')}. Use it at most once every few scenes, only for invented people, never for a real footballer or coach.
2. The scene, as plain text.
3. A line with only ===
4. One line of JSON: {"why":"under 9 words: why the player feels different now","fx":{"aura":0,"fame":0,"mgr":0,"team":0,"fans":0,"mor":0,"fit":0,"cash":0},"trust":[{"name":"","d":0}],"texts":[{"from":"name from PEOPLE","text":"a text that arrives afterwards"}],"call":null or {"from":"invented person from PEOPLE","about":"why they ring right now"},"post":null or {"by":"who, or empty for the player","caption":""},"fan":null or "one funny fan reaction","news":null or {"head":"","body":"one or two sentences"},"facts":["lasting thing to remember, only if truly new"],"bet":null or {"goals":1,"assists":0,"win":false,"label":"short"},"ideas":["three","short next moves","under 8 words each, first person not needed"],"match":null${fxr ? ' or {"us":2,"them":0,"goals":1,"assists":0,"minutes":[67],"scorers":["team-mate who scored"],"their_scorers":[],"rating":8.4,"won_if_level":true,"red":false}' : ''}}
Each fx from -8 to 8 (cash in euros, -50000 to 20000), 0 when nothing changed. Trust d from -12 to 12. At most 2 texts. Most of the optional fields stay null most of the time.`;
}
// Takes the answer apart, also while it is still arriving.
function cut(raw, done) {
  let t = raw.replace(/^\s*```\w*\s*/, '').replace(/^\s+/, ''), hdr = null, wait = false; if (t[0] === '{') { const n = t.indexOf('\n'); if (n < 0) { if (!done) return { hdr, t: '', wait: true }; } const l = n < 0 ? t : t.slice(0, n); try { hdr = JSON.parse(l); } catch { try { hdr = JSON.parse(l.slice(0, l.lastIndexOf('}') + 1)); } catch { hdr = {}; } } t = n < 0 ? '' : t.slice(n + 1); }
  const m = /\n\s*(?:={3,}|-{3,}|\*{3,})\s*(?:\n|$)/.exec(t) || /\n\s*(?=\{\s*"(?:why|fx|trust)")/.exec(t), body = m ? t.slice(0, m.index) : t, tail = m ? t.slice(m.index + m[0].length) : ''; let b = body.replace(/\n\s*={1,}\s*$/, '').replace(/\*\*?([^*\n]+)\*\*?/g, '$1').replace(/^#+\s*/gm, ''); if (!done && !m) b = b.replace(/\n?\s*\[[^\]\n]*$/, '').replace(/\n\s*\{[^\n]*$/, ''); let d = null; if (done && tail) { const a = tail.indexOf('{'), z = tail.lastIndexOf('}'); try { d = JSON.parse(tail.slice(a, z + 1)); } catch { d = {}; } }
  return { hdr, t: b.trim(), d, wait };
}
function openHdr(h) {
  const o = { when: str(h?.when, 70), bg: BGS.includes(h?.bg) ? h.bg : null }; const w = h?.with && S.chat.find(c => !c.grp && (nzz(c.n) === nzz(h.with) || nzz(c.n.split(' ')[0]) === nzz(String(h.with).split(' ')[0]))); const m = h?.meet, n = str(m?.name, 28);
  if (n && !w && !S.chat.some(c => nzz(c.n) === nzz(n)) && !findP(n) && nzz(n) !== nzz(S.p.n) && S.chat.length < 40) { const id = 'n' + Date.now().toString(36); BUF.off = 1; addChar({ id, n, role: str(m.role, 50) || 'Somebody new', d: (str(m.about, 200) || 'Just met.') + ' An adult.', pic: FACES[m.pic] && HAVE.has(m.pic) ? m.pic : undefined, tr: 46, at: S.y * 100 + S.s }); BUF.off = 0; o.id = id; o.nw = 1; picOf(ch(id)); }
  else if (w && !S.story.slice(-5).some(c => c.x?.some(x => x.k === 'who' && x.id === w.id))) o.id = w.id; return o;
}
async function tellLive(text, f, kind) {
  U.busy = 1; const v = U.live = { raw: '', t: '', hdr: null, s: [] }, S0 = S, lm = S.story[S.story.length - 1]; draw(1); cineLive(v, lm?.me ? lm.t : lm?.ch && !lm.o ? lm.ch : ''); snd('type'); const c = new AbortController(); let k = setTimeout(() => c.abort(), 95000), tick = 0, painted = 0;
  const feed = (raw, done) => {
    v.raw = raw; const z = cut(raw, done); if (z.hdr && !v.hdr) { v.hdr = openHdr(z.hdr); } v.t = z.t; const n = words(strip(z.t)), p = pace() || 0, T = now(); while (v.s.length < n + 2) v.s.push(Math.max(T, (v.s[v.s.length - 1] || 0) + p)); if (!done) cineFeed(v); return z;
  };
  const paint = () => { tick = 0; const e = $('#live'); if (!e || U.live !== v || U.tab !== 'story') return; const first1 = !painted && (v.hdr || v.t); e.outerHTML = liveH(); if (first1) { painted = 1; backdrop(); } };
  try {
    const r = await AI(livePrompt(text, f, kind), { cache: false, modelTier: 'default', signal: c.signal, onText: ({ text: t }) => { if (S !== S0) return c.abort(); feed(t, false); if (!tick) tick = setTimeout(paint, 90); } }); if (S !== S0) throw { code: 'gone' };
    const z = feed(typeof r === 'string' ? r : r.text, true); if (words(z.t) < 25) throw { code: 'bad' }; return commit(z, v, f, kind);
  } catch (e) {
    if (S === S0 && e?.code !== 'gone') { const z = cut(e?.text || v.raw, true); if (words(z.t) > 90 && !/not_granted|capability/.test(e?.code || '')) { z.t = z.t.slice(0, Math.max(z.t.lastIndexOf('.'), z.t.lastIndexOf('"')) + 1); return commit({ ...z, d: z.d || {} }, v, null, kind); } if (v.hdr?.nw) S.chat = S.chat.filter(x => x.id !== v.hdr.id); } cineDead(v); throw e;
  } finally { clearTimeout(k); clearTimeout(tick); U.busy = 0; U.live = null; }
}
function commit(z, v, f, kind) {
  const d = z.d || {}, h = v.hdr || {}, e = {}; if (kind !== 'match') { ['aura', 'fame', 'mgr', 'team', 'fans', 'mor', 'fit'].forEach(k => { const x = lim(d.fx?.[k], 8); if (x) e[k] = x; }); const cash = clamp(+d.fx?.cash || 0, -5e4, 2e4); if (cash) e.cash = Math.max(-S.cash, cash); }
  const out = fx(e); (Array.isArray(d.trust) ? d.trust : []).slice(0, 3).forEach(t => { const c = S.chat.find(c => !c.grp && nzz(c.n.split(' ')[0]) === nzz(str(t?.name, 40).split(' ')[0])), x = Math.round(lim(t?.d, 12)); if (c && x) { const q = trust(c.id, x, str(d.why, 90)); if (q) out.push(q); } });
  tell(z.t.slice(0, 3200), h.when || when(), null, { ai: 1, bg: h.bg || undefined, shot: h.bg || undefined, x: h.id ? [{ k: 'who', id: h.id, nw: h.nw }] : undefined, fx: out, why: str(d.why, 90) || undefined, lead: kind === 'match' ? 'm' : undefined }); U.stay = 1; const c = S.story[S.story.length - 1], T = now(); cineDone(v, c); if (pace() && v.s.length) { REV.set(c, { t0: v.s[0], s: v.s, end: Math.max(T, v.s[v.s.length - 1]) + 150 }); }
  (Array.isArray(d.facts) ? d.facts : []).slice(0, 2).forEach(x => fact(str(x, 160))); (Array.isArray(d.texts) ? d.texts : []).slice(0, 2).forEach(m => { const n = nzz(str(m?.from, 60)), p = S.chat.find(x => !x.grp && (nzz(x.n) === n || nzz(x.n.split(' ')[0]) === n.split(' ')[0])); if (p && str(m.text, 400)) msg(p.id, str(m.text, 400)); });
  if (str(d.post?.caption, 200)) post(h.bg && SCENEID[h.bg] || 'city', str(d.post.caption, 200), str(d.post.by, 40) === S.p.n ? '' : str(d.post.by, 40)); if (str(d.fan, 220)) fanChirp(str(d.fan, 220)); if (str(d.news?.head, 110)) paper(str(d.news.head, 110), str(d.news.body, 400)); const mt = f && d.match && isFinite(d.match.us) ? d.match : null;
  if (!mt && d.bet && !S.bet && (d.bet.goals || d.bet.assists || d.bet.win)) S.bet = { g: clamp(Math.round(+d.bet.goals || 0), 0, 5), a: clamp(Math.round(+d.bet.assists || 0), 0, 5), w: d.bet.win ? 1 : 0, t: str(d.bet.label, 60) || 'The bet', cost: 1e4 };
  S.ideas = (Array.isArray(d.ideas) ? d.ideas : []).map(x => str(x, 60)).filter(Boolean).slice(0, 3); if (d.call && !mt) { const n = nzz(str(d.call.from, 40)).split(' ')[0], p = S.chat.find(x => !x.grp && nzz(x.n.split(' ')[0]) === n); if (p && !isRealC(p)) { const r = REV.get(c); setTimeout(() => ringIn(p.id, str(d.call.about, 200)), Math.max(1500, (r ? r.end - T : 0) + 2500)); } }
  return mt;
}
const SCENEID = { goal: 'goal', street: 'city', pent: 'flat', dinner: 'dinner', kitchen: 'home', party: 'party', car: 'car', beach: 'beach', train: 'train', gold: 'award', jet: 'plane', airport: 'plane' };
const strip = t => String(t || '').replace(/^\s*\[([^\]\n]{1,40})\]\s*:?\s*/gm, '');

// ---------- sending what you type ----------
function send(t) {
  t = t.trim(); if (!t || U.busy) return; showAll(); snap({ k: 'say', v: t }); U.draft = ''; const s = $('#say'); if (s) s.value = ''; const i = pend(); let c0 = null; if (i >= 0) { c0 = S.story[i]; if (c0.sn && EPS.has(c0.sn[0]) && !(U.pf && wordsMatch(t))) { S.ideas = null; return myWords(t, c0); } if (aiOn() || !c0.sn) { c0.ch = t; delete c0.o; } } S.ideas = null;
  if (i < 0) S.story.push({ me: 1, t, i: S.s, y: S.y }); const f = U.pf; if (aiOn()) return tellLive(t, f).then(m => { if (m && f && U.pf === f) wrote(f, m, 1); else { save(); draw(1); } }).catch(e => { if (e?.code === 'gone') return; fail(e); local(t, f, c0); }); local(t, f, c0);
}
// Which answer is closest to what was typed.
function closest(t, c) {
  const w = new Set(nzz(t).split(/\W+/).filter(x => x.length > 3)), n = nodeAt(c).o; return n.map((o, i) => [nzz(val(o[0])).split(/\W+/).filter(x => w.has(x)).length + (/\b(yes|sure|ok|si|love|thank|sorry|right)\b/i.test(t) && !i ? .5 : 0) + (/\b(no|not|never|later|busy)\b/i.test(t) && i === n.length - 1 ? .7 : 0), i]).filter(x => !c.lk?.[x[1]]).sort((a, b) => b[0] - a[0])[0][1];
}
// The scene goes on down that road, but with your own words in it, and with whatever somebody said back to them.
function road(c, i, t, back) {
  const go1 = () => { chooseScene(c, i); c.ch = t; const k = EPS.get(c.sn[0])?.arc, l = k && S.arc[k]?.log; if (l?.length) l[l.length - 1][1] = t.slice(0, 90); const z = S.story[S.story.length - 1]; if (back) z.t = back + '\n' + z.t; save(); draw(1); }, gm = nodeAt(c).o[i][3]?.mini;
  if (!gm) return go1(); if (CN) paintBeat(1); playGame(gm[0], { story: 1, ...val(gm[1]) }, r => { U.mres = r.w ? 'w' : 'l'; if (CN) CN.adv = 1; go1(); });
}
// Your own words inside a chapter. Claude lets somebody in the scene answer them, then the written story goes on from there.
async function myWords(t, c) {
  if (!aiOn()) return road(c, closest(t, c), t); const S0 = S, n = nodeAt(c), ok = n.o.map((o, i) => i).filter(i => !c.lk?.[i]), keep = { o: c.o, lk: c.lk }; let i = -1, back = ''; U.busy = 1; const v = U.live = { raw: '', t: '', hdr: null, s: [] }; const so = S.story.filter(x => x.sn?.[0] === c.sn[0]).slice(-5).map(x => bare(x.t) + (x.ch ? '\nTHE PLAYER: ' + x.ch : '')).join('\n'); c.ch = t; delete c.o; delete c.lk; draw(1); cineLive(v, t);
  try {
    const r = await askQ(`You help narrate a chapter of "Road to GOAT", an interactive soccer life story, in second person present tense. The chapter is already written. The player was offered answers and used their own words instead.
${RULES}
THE SCENE SO FAR: ${JSON.stringify(so.slice(-3500))}
THE PLAYER, IN THEIR OWN WORDS: ${JSON.stringify(t.slice(0, 600))}
THE ROADS THE STORY CAN TAKE: ${JSON.stringify(ok.map((k, j) => { const z = n.o[k][3], y = z.mini ? z.w : z; return { road: j + 1, meaning: bare(val(n.o[k][0])), goes_on_with: bare(val(y.t)).slice(0, 420) }; }))}
Pick the road whose meaning is closest to what the player said or did. Then write "back": 1 to 3 short lines, 60 words at most, in which the people in the scene react to exactly what the player wrote, and which lead straight into the start of that road without repeating it. Spoken lines go on their own line like this: [First name] "What they say." Only people who are in the scene speak. Never put words in the player's mouth, never reveal anything the scene has not revealed yet, and never settle anything. If the player wrote something that could not happen here, let the scene shrug it off with humour.
Reply with only this JSON: {"road":1,"back":""}`, 40000); if (S !== S0) return; const k = ok[Math.round(+r?.road) - 1]; if (k !== undefined) { i = k; back = str(r.back, 700).replace(/\*\*?([^*\n]+)\*\*?/g, '$1'); }
  } catch { } finally { if (S === S0) { U.busy = 0; U.live = null; } }
  if (S !== S0) return; Object.assign(c, keep); if (!keep.lk) delete c.lk; delete c.ch; if (CN) { CN.q = CN.q.filter(z => z.v !== v); if (!CN.q.some(z => z.c === c)) CN.q.push({ c, pre: preOf(c) }); CN.i = CN.q.findIndex(z => z.c === c); CN.b = beatsOf(cItem()).length - 1; CN.wt = 0; CN.adv = 1; } road(c, i < 0 ? closest(t, c) : i, t, back);
}
// Without Claude: a written match, then a scene that fits, then a shorter answer.
function local(t, f, c0) {
  const m = f && wordsMatch(t); if (m) return wrote(f, m, 0); if (c0?.o && c0.sn) return road(c0, closest(t, c0), t);
  if (/\b(call|ring|phone|facetime|llam)\w*\b/i.test(t)) { const c = S.chat.find(c => !c.grp && !isRealC(c) && nzz(t).split(/\W+/).includes(nzz(c.n.split(' ')[0]))) || (/\b(mom|mum|mama)\b/i.test(t) ? ch('mom') : /agent/i.test(t) ? ch('agent') : null); if (c) { save(); draw(1); return A.ring(c.id); } }
  const id = findScene(t); if (id) startScene(id); else offline(t); save(); draw(1);
}
// Life between matches: a scene without moving the calendar.
function life(label) { shut(); snap({ k: 'life', v: label }); if (aiOn()) { S.story.push({ me: 1, t: label, i: S.s, y: S.y }); return tellLive(`${label}. Skip ahead and show me one interesting scene from my life between matches, with my people, and leave me something to react to.`, null).then(() => { save(); draw(1); }).catch(e => { if (e?.code === 'gone') return; fail(e); beat(label); }); } beat(label); }
function beat(label) { const k = S.y + '|' + S.s; if (S.lf?.[0] !== k) S.lf = [k, 0]; S.lf[1]++; const id = S.lf[1] < 4 && Math.random() < .72 && findScene(); if (id) startScene(id); else if (S.lf[1] > 4 || !runEvent()) tell(air('home') + '\n' + pick(['Nothing dramatic happens. You eat, you stretch, you watch a match you are not in and shout at the television anyway.', 'You answer messages, ice your ankle and fall asleep before ten with one sock on.', `You and ${sn(S.pals[0])} kill two hours on the sofa arguing about the best goal ever scored. Neither of you changes your mind.`]), label, null, { shot: 'pent' }); save(); draw(1); }

// ---------- sound ----------
let AC, noiseB, ringT; const sndOn = () => LS.get('rtg_snd') !== '0';
function ac() { if (!sndOn()) return null; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return navigator.userActivation && !navigator.userActivation.hasBeenActive ? null : AC; } catch { return null; } }
const tone = (a, f, t, d, g = .08, ty = 'sine', f2) => { const o = a.createOscillator(), v = a.createGain(), T = a.currentTime + t; o.type = ty; o.frequency.setValueAtTime(f, T); if (f2) o.frequency.exponentialRampToValueAtTime(f2, T + d); v.gain.setValueAtTime(0, T); v.gain.linearRampToValueAtTime(g, T + .012); v.gain.exponentialRampToValueAtTime(.0001, T + d); o.connect(v).connect(a.destination); o.start(T); o.stop(T + d + .05); };
const hiss = (a, d, g, f, q, atk = .25) => { if (!noiseB) { noiseB = a.createBuffer(1, a.sampleRate * 3, a.sampleRate); const b = noiseB.getChannelData(0); let l = 0; for (let i = 0; i < b.length; i++) { l = .97 * l + .03 * (Math.random() * 2 - 1); b[i] = l * 6; } } const s = a.createBufferSource(), v = a.createGain(), k = a.createBiquadFilter(), T = a.currentTime; s.buffer = noiseB; s.loop = true; k.type = 'bandpass'; k.frequency.value = f; k.Q.value = q; v.gain.setValueAtTime(.0001, T); v.gain.linearRampToValueAtTime(g, T + atk); v.gain.linearRampToValueAtTime(g * .7, T + d * .6); v.gain.linearRampToValueAtTime(.0001, T + d); s.connect(k).connect(v).connect(a.destination); s.start(T); s.stop(T + d + .1); };
function snd(k) { const a = ac(); if (!a) return; ({ ding: () => { tone(a, 1180, 0, .16, .05); tone(a, 1570, .09, .25, .05); }, type: () => tone(a, 330, 0, .25, .03, 'triangle', 520), whistle: () => { [0, .22].forEach((t, i) => { tone(a, 2350, t, i ? .55 : .16, .045, 'square', 2290); tone(a, 2470, t, i ? .55 : .16, .03, 'sine'); }); }, goal: () => { hiss(a, 4.2, .5, 760, .5, .12); hiss(a, 4.6, .4, 380, .6, .3); tone(a, 96, .02, .5, .2, 'sine', 52); }, ooh: () => hiss(a, 1.5, .28, 520, .8, .18), kick: () => tone(a, 150, 0, .12, .25, 'sine', 48), crowd: () => hiss(a, 6, .1, 460, .4, 1.5), pick: () => tone(a, 620, 0, .09, .04, 'triangle'), hang: () => { tone(a, 480, 0, .16, .06); tone(a, 360, .18, .26, .06); } }[k] || (() => { }))(); }
const ringOn = out => { clearInterval(ringT); const go = () => { const a = ac(); if (!a) return; if (out) tone(a, 425, 0, 1.1, .04); else [0, .14, .28, .42].forEach((t, i) => tone(a, i % 2 ? 1245 : 988, t, .13, .055, 'triangle')); }; go(); ringT = setInterval(go, out ? 3200 : 1500); }, ringOff = () => clearInterval(ringT);

// ---------- voice ----------
let TTS = null, DICT = null; const spkOn = () => TTS && LS.get('rtg_spk') !== '0', voiceOf = c => { const f = FACES[picOf(c)]?.[0] !== 'm', h = hsh(c.n) % 2; return c.id === 'mom' ? 'rounded' : f ? ['airy', 'glassy'][h] : ['buttery', 'rounded'][h]; };
const speak = (t, v) => { if (!TTS) return Promise.resolve(); return TTS.speak(t, { voice: v }).catch(e => { if (e?.code === 'not_granted') { TTS = null; draw(); } }); };
A.listen = v => { const c = S.story[+v]; if (!TTS || !c) return; if (U.spk === +v) { U.spk = null; TTS.stop?.(); return draw(); } showAll(); U.spk = +v; draw(); const L = c.t.split(/\n+/).filter(x => x.trim()).map(p => { const m = SAY.exec(p), w = m && S.chat.find(z => !z.grp && nzz(z.n.split(' ')[0]) === nzz(m[1].split(' ')[0])); return { text: m ? (w && !isRealC(w) ? '' : m[1] + ': ') + p.slice(m[0].length) : p, voice: w && !isRealC(w) ? voiceOf(w) : 'buttery' }; }); TTS.speak(L).catch(e => { if (e?.code === 'rate_limited') toast('The voice needs a short break. Try again in a minute.'); else if (e?.code === 'not_granted') TTS = null; }).finally(() => { if (U.spk === +v) { U.spk = null; if (S) draw(); } }); };
async function voices() { if (!window.claude?.use) return; claude.use('tts').then(t => { TTS = t; if (t && S) draw(); }).catch(() => { }); claude.use('dictation').then(d => { DICT = d; if (!d) return; d.onPartial(({ text }) => { const e = $('#' + U.dt); if (e) e.value = (U.db + ' ' + text).trim(); }); d.onFinal(({ text }) => { U.db = (U.db + ' ' + text).trim(); const e = $('#' + U.dt); if (e) { e.value = U.db; e.dispatchEvent(new Event('input', { bubbles: true })); } }); d.onState(({ state }) => { U.rec = state === 'listening'; document.querySelectorAll('[data-a=dict]').forEach(b => b.classList.toggle('rec', U.rec)); }); if (S) dock(); }).catch(() => { }); }
A.dict = v => { if (!DICT) return; if (U.rec) return DICT.stop(); U.dt = v; U.db = $('#' + v)?.value || ''; DICT.start().catch(e => { if (e?.code === 'not_granted') { DICT = null; dock(); } }); };

// ---------- phone calls ----------
// Only invented people pick up. Real players and coaches never get a voice.
const CALLS = {
  mom: [
    { a: 'She rings while you are still in your coat', t: ['Are you sitting down? Sit down. It is nothing bad. Why does everybody think it is bad?', 'The neighbour, the one with the dog, he says you are walking differently on the television. Are you hurt? Tell me the truth.'], o: [
      ['"I am fine. It is the new boots."', { mor: 2 }, 1, { t: ['New boots. I will tell the dog man. He will be very relieved, he has lost sleep over it.', 'And you? Not the leg. You. Are you happy there?'], o: [['"Most days."', { mor: 4 }, 3, { t: ['Most days is good. Most days is more than your father and I ever asked for.', 'Alright. Go. Wear a hat. I love you, do not say it back in front of people if you are with people.'] }], ['"I miss home."', { mor: 5 }, 4, { t: ['I know you do. I left your light on in the hall. It is silly, nobody is using it.', 'Come on a Sunday. Any Sunday. I will pretend I did not cook.'] }]] }],
      ['"A bit. It is sore."', { mor: 1, fit: 4 }, 3, { t: ['I knew it. I KNEW it. The dog man is never wrong.', 'Listen to your mother. You tell the doctor tomorrow, the real number, and you put ice, and you do not play the hero for people who will have forgotten by Tuesday.'] }]
    ] },
    { a: 'Sunday call', t: ['I have you on the loud speaker. Your aunt is here. Say hello to your aunt.', 'She wants to know if you have met anybody. I told her it is none of her business. So. Have you met anybody?'], o: [
      ['"Mom. I am on the loud speaker."', { mor: 4 }, 2, { t: ['She has gone to the kitchen. She has not gone to the kitchen, she is standing here with her hand over her mouth.', 'We are only happy for you, whoever it is. Bring them. Tell them we have chairs.'] }],
      ['"There is somebody."', { mor: 5 }, 3, { t: ['There is SOMEBODY!', 'Your aunt has dropped a plate. It is fine. It was an ugly plate. Tell me everything, slowly, from the beginning, and do not skip what they eat.'] }]
    ] }
  ],
  love: [
    { a: 'Late, and whispering', t: ['Hey. Did I wake you? Good. I mean, not good. I just wanted to hear a voice that is not mine.', 'Tell me one thing about your day that nobody else knows.'], o: [
      ['"I was scared today, for about a minute."', { mor: 5 }, 6, { t: ['Of what?', 'No, do not tell me. Just, thank you. You always tell me the shiny things. I like that one more.', 'Sleep on your side. You snore on your back. I have recordings.'] }],
      ['"I ate your yoghurt and put the lid back."', { mor: 5 }, 3, { t: ['That was YOU? I accused my flatmate. I made a speech. I used the word betrayal.', 'You owe her flowers. You owe me a yoghurt. Come here tomorrow and be sentenced.'] }],
      ['"Can we talk tomorrow? Early session."', { mgr: 1, mor: -2 }, -4, { t: ['Yeah. Sure. Of course.', 'It is always early session, though, isn\'t it. Goodnight.'] }]
    ] },
    { a: 'From somewhere windy', t: ['I am outside your ground. Do not be weird about it. I was walking and my feet went here.', 'There is a man selling scarves with your face on them and you look like a potato. I bought two.'], o: [
      ['"Stay there. I am coming down."', { mor: 7, fit: -1 }, 7, { t: ['You are not. You have dinner with the team. You are not coming down.', 'Is that you? Is that you RUNNING? You are wearing one shoe!'] }],
      ['"Hold it up to the camera. I need to see the potato."', { mor: 5, aura: 1 }, 4, { t: ['Look at it. Look at the eyebrows. Who hurt this artist?', 'I am going to wear it every single day and you are going to have to live with that.'] }]
    ] }
  ],
  agent: [
    { a: 'Three missed calls, then this one', t: ['Do not say anything, just listen. Are you alone? You sound like you are in a lift.', 'Somebody has offered us a boot deal. Good money, ugly boots. I am looking at them now. They are the colour of a cough sweet.'], o: [
      ['"How ugly, and how much?"', { cash: 12000, fame: 2 }, 3, { t: ['Very, and very.', 'One shoot, one post, and you never have to wear them after dark. I will tell them yes in a disappointed voice, that is worth another ten per cent.'] }],
      ['"No. I only put my name on things I would wear."', { aura: 5, fans: 2 }, 2, { t: ['You know, my mother told me to go into dentistry.', 'Fine. I will say no. And I will be honest with you, I did not want to look at those boots for two years either.'] }]
    ] },
    { a: 'From a taxi, somewhere noisy', t: ['Quick one. A journalist is writing that you are unhappy. Are you unhappy? If you are, tell me before you tell your face.', 'I can kill it, or I can let it breathe. If it breathes, the club gets nervous. Nervous clubs are generous.'], o: [
      ['"Kill it. I am happy here."', { fans: 3, mgr: 3 }, 2, { t: ['Consider it dead. I will send them a photo of you smiling. Do you have one? Send me one where the smile reaches the eyes.'] }],
      ['"Let it breathe for one day."', { aura: 3, mgr: -4, fame: 2 }, 5, { t: ['There you are. I was wondering when you would turn up.', 'One day. Then I deny it beautifully. Do not answer the coach if he calls. Actually, do answer. Sound tired.'] }]
    ] }
  ],
  x: [
    { a: 'Out of nowhere', t: ['Okay, first of all, you answered. I had a whole voicemail prepared, it had a middle part and everything.', 'I am at the place on the corner, the one with the bad chairs. Everybody here is watching your match on repeat. How are you, really?'], o: [
      ['"Tired. Good tired."', { mor: 4 }, 4, { t: ['Good tired is the best one. I have only had it twice and one of them was moving a piano.', 'Come by when you can. I will save you a bad chair.'] }],
      ['"Put me on speaker, let me talk to them."', { fans: 4, aura: 2, mor: 3 }, 3, { t: ['Everybody! EVERYBODY. Shut up. It is him. Yes, really.', 'They are singing. Can you hear that? The man with the soup is crying. You have ruined this restaurant.'] }],
      ['"Not a good time."', { mor: -1 }, -5, { t: ['No, no, of course. I will do the voicemail after all.', 'Look after yourself, superstar.'] }]
    ] },
    { a: 'With a favour to ask', t: ['Do not laugh. I have to give a speech on Saturday and I wrote one thing about you and it sounds like a card from a petrol station.', 'What is something true about you that is not football? You have ten seconds.'], o: [
      ['"I still sleep with the hall light on."', { mor: 4 }, 6, { t: ['That is it. That is the speech.', 'I am not going to say it is you. Everybody is going to know it is you. Thank you.'] }],
      ['"I make excellent rice."', { mor: 3 }, 3, { t: ['You make rice that you can cut with a knife. I have eaten it. I have a scar.', 'I am putting it in. Bye. BYE.'] }]
    ] }
  ]
};
const cl2 = c => CALLS[c.id] || CALLS.x;
function ringIn(id, why) { const c = ch(id); if (CN) { U.rq = [id, why]; return; } if (!c || !gameEl.hidden || U.call || !over.hidden || !sheetEl.hidden || isRealC(c) || U.busy) return; $('#ban').className = ''; U.call = { id, st: 'in', why, log: [], o: [] }; callUI(); ringOn(); U.call.k = setTimeout(() => { if (U.call?.st === 'in') A.cno(1); }, 22000); }
A.ring = id => { const c = ch(id); shut(); cineClose(1); if (!c || U.call) return; if (isRealC(c)) return toast(`${c.n.split(' ')[0]} only answers texts.`); closeOver(); U.call = { id, st: 'out', log: [], o: [] }; callUI(); ringOn(1); U.call.k = setTimeout(() => { if (U.call?.st !== 'out') return; if (trOf(c) < 30 && Math.random() < .6) { ringOff(); U.call.st = 'end'; U.call.log = [{ t: 'It rings out.' }]; callUI(); setTimeout(() => { hangUp(1); toast(c.n.split(' ')[0] + ' did not pick up.'); }, 1400); return; } pickUp(); }, 2300 + Math.random() * 1200); };
A.cyes = () => { if (U.call?.st === 'in') pickUp(); };
A.cno = late => { const q = U.call; if (!q) return; if (q.st === 'in') { const c = ch(q.id); ringOff(); clearTimeout(q.k); U.call = null; closeOver(); const t = trust(q.id, -2); BUF.off = 1; msg(q.id, q.id === 'mom' ? 'I called. You did not pick up. I am not worried. I am a little worried.' : q.id === 'love' ? 'missed you just now. call me when you can' : 'Tried you. Ring me back when you are free.'); BUF.off = 0; note({ img: cav(c, 'rd'), h: 'Missed call', t: c.n, go: () => A.openc(q.id) }); save(); draw(); return; } hangUp(); };
function pickUp() { const q = U.call, c = ch(q.id); ringOff(); clearTimeout(q.k); snd('pick'); q.st = 'on'; q.t0 = Date.now(); q.f = []; callUI(); q.iv = setInterval(() => { const e = $('#ctm'); if (e) e.textContent = clk(q); }, 1000); if (aiOn()) return callAI(''); const l = cl2(c), u = S.cl2 = S.cl2 || [], z = l.map((_, i) => i).filter(i => !u.includes(c.id + i)), i = pick(z.length ? z : l.map((_, i) => i)); u.push(c.id + i); if (u.length > 8) u.shift(); sayCall(l[i].t, l[i].o || [], l[i]); }
const clk = q => { const s = Math.floor((Date.now() - q.t0) / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
// They speak line by line: the words appear, and are read out where a voice is available.
async function sayCall(lines, o, node) { const q = U.call, c = q && ch(q.id); if (!q) return; q.o = []; q.busy = 0; for (const t of lines) { if (U.call !== q || q.st !== 'on') return; q.log.push({ t, at: now() }); callUI(); const read = 700 + words(t) * (spkOn() ? 330 : 210); await Promise.race([spkOn() ? Promise.all([speak(t, voiceOf(c)), new Promise(r => setTimeout(r, 900))]) : new Promise(r => setTimeout(r, read)), new Promise(r => { q.skip = r; setTimeout(r, read * 2.4); })]); } if (U.call !== q || q.st !== 'on') return; q.node = node; q.o = o; if (!o.length) { q.done = 1; callUI(); q.k = setTimeout(() => { if (U.call === q) hangUp(); }, 2600); } else callUI(); }
A.csay = v => { const q = U.call; if (!q || q.busy || !q.o[+v]) return; const o = q.o[+v]; answer(typeof o === 'string' ? o : o[0].replace(/^"|"$/g, ''), Array.isArray(o) ? o : null); };
function answer(t, o) { const q = U.call; TTS?.stop?.(); q.log.push({ me: 1, t }); q.o = []; if (o) { q.f = q.f.concat(fx(o[1])); if (o[2]) { const z = trust(q.id, o[2]); if (z) q.f.push(z); } callUI(); return void setTimeout(() => sayCall(o[3].t, o[3].o || [], o[3]), 500); } if (aiOn()) return callAI(t); const n = q.node?.o, z = n && n[hsh(t) % n.length]; if (z) return answer2(z); sayCall([pick(['Mm. I hear you.', 'Ha. Only you would say it like that.', 'Say that again when I see you, I want to look at your face.'])], []); }
const answer2 = o => { const q = U.call; q.f = q.f.concat(fx(o[1])); if (o[2]) { const z = trust(q.id, o[2]); if (z) q.f.push(z); } callUI(); setTimeout(() => sayCall(o[3].t, o[3].o || [], o[3]), 500); };
FORMS.callf = () => { const t = $('#callt').value.trim(), q = U.call; if (!t || !q || q.busy || q.st !== 'on' || q.done) return; answer(t.slice(0, 300), null); };
async function callAI(t) {
  const q = U.call, c = ch(q.id); q.busy = 1; callUI(); try {
    const r = await askQ(`You are ${c.n} on a phone call with ${S.p.n} in the soccer career story "Road to GOAT". You are: ${c.role}. ${c.d} You are an invented adult. Trust in ${S.p.n}: ${Math.round(trOf(c))} of 100.
${RULES}
- Never claim a future match result, a signed transfer or a trophy.
STATE: ${JSON.stringify(facts())}
RECENT STORY: ${JSON.stringify(S.story.slice(-5).map(x => bare(x.t || '').slice(0, 320)))}
YOUR LAST TEXTS: ${JSON.stringify(c.m.slice(-6).map(m => (m.me ? S.p.n : c.n) + ': ' + m.t))}
${q.st === 'on' && !q.log.length ? (q.why ? `You are the one ringing. Why: ${q.why}` : U.call.log.length ? '' : `${S.p.n} is the one ringing, or you had a reason to ring: pick something real from the story.`) + ' Open the call.' : 'CALL SO FAR: ' + JSON.stringify(q.log.map(m => (m.me ? S.p.n : c.n) + ': ' + m.t)) + `\n${S.p.n} just said: ${JSON.stringify(t)}`}
Talk the way people really talk on the phone: background noise, a joke, a pause, something specific. 1 to 3 short spoken lines. ${q.log.length > 7 ? 'Bring the call to a natural goodbye now and set "end" to true.' : ''}
Reply with only this JSON: {"say":["line","line"],"replies":["three short","things ${first()} could say back","with different attitudes"],"end":false,"fx":{"mor":0,"aura":0,"mgr":0},"trust":0,"fact":null}. fx from -4 to 4, trust from -6 to 6.`, 40000); if (U.call !== q) return; const l = (Array.isArray(r?.say) ? r.say : [r?.say]).map(x => str(x, 400)).filter(Boolean).slice(0, 3); if (!l.length) throw { code: 'bad' }; const e = {};['mor', 'aura', 'mgr'].forEach(k => { const v = lim(r.fx?.[k], 4); if (v) e[k] = v; }); q.f = q.f.concat(fx(e)); const d = Math.round(lim(r.trust, 6)); if (d) { const z = trust(q.id, d); if (z) q.f.push(z); } if (str(r.fact, 160)) fact(str(r.fact, 160)); sayCall(l, r.end ? [] : (Array.isArray(r.replies) ? r.replies : []).map(x => str(x, 120)).filter(Boolean).slice(0, 3), null);
  } catch (e) { if (U.call !== q) return; fail(e); const l = cl2(c); q.busy = 0; if (!q.log.length) sayCall(l[0].t, l[0].o, l[0]); else sayCall(['Hello? You are breaking up. I will text you, okay?'], []); }
}
function hangUp(quiet) {
  const q = U.call; if (!q) return; clearTimeout(q.k); clearInterval(q.iv); ringOff(); TTS?.stop?.(); U.call = null; closeOver(); if (quiet) return; snd('hang'); const c = ch(q.id), said = q.log.filter(l => !l.me); if (!c || !said.length) return draw(); const f = {}; (q.f || []).forEach(x => { const k = x[3]; if (f[k]) { f[k][5] += parseFloat(x[1]); f[k][4] = x[4]; } else f[k] = [...x.slice(0, 5), parseFloat(x[1])]; });
  const n = c.n.split(' ')[0], my = q.log.filter(l => l.me).pop(), t = `${my ? `[${n}] "${said[0].t}"\n[${first()}] "${my.t}"\n[${n}] "${said[said.length - 1].t}"` : `[${n}] "${said[0].t}"\nYou hang up before the end of the sentence.`}\n${pick(['The line goes quiet and you hold the phone to your ear for a second longer than you need to.', 'You put the phone down on the table and the room comes back.', 'The screen goes dark and you see your own face in it, smiling a little.', 'You walk to the window with the phone still in your hand.'])}`;
  U.tab = 'story'; tell(t, `Call with ${n}, ${clk(q)}`, null, { bg: 'pent', x: [], fx: (q.f || []).length ? Object.values(f).map(x => x[3] === 'cash' ? x.slice(0, 5) : [x[0], (x[5] > 0 ? '+' : '') + Math.round(x[5]), x[5] > 0, x[3], x[4]]).filter(x => x[3] === 'cash' || x[1] !== '0') : [], why: 'You picked up the phone' }); c.m.push({ t: `Call, ${clk(q)}`, call: 1, w: when() }); c.at = S.y * 100 + S.s; save(); draw(1);
}
A.chang = () => hangUp(); A.cskip = () => { TTS?.stop?.(); U.call?.skip?.(); };
A.cspk = () => { LS.set('rtg_spk', spkOn() ? '0' : '1'); if (!spkOn()) TTS?.stop?.(); callUI(); };
function callUI() {
  const q = U.call; if (!q) return; const c = ch(q.id), n = c.n, keep = $('#callt')?.value || '', foc = document.activeElement?.id === 'callt', T = now(); over.hidden = false; const pic = cav(c, 'cp');
  over.innerHTML = `<div class="call ${q.st}"><div class="cbg">${cav(c)}</div><div class="ctop"><p>${q.st === 'in' ? 'Incoming call' : q.st === 'out' ? 'Calling' : q.st === 'end' ? 'No answer' : `<span id="ctm">${clk(q)}</span>`}</p><h1>${esc(n)}</h1><p>${esc(c.role)}</p></div><div class="cpw">${pic}</div>${q.st === 'on' ? `<div class="cap" data-a="cskip" aria-live="polite">${q.log.slice(-5).map((l, i, L) => l.me ? `<p class="u">${esc(l.t)}</p>` : `<p>${i === L.length - 1 ? para(l.t, { i: 0, s: schedule(words(l.t), l.at, spkOn() ? 190 : 110), now: T, used: new Set() }) : esc(l.t)}</p>`).join('')}${q.busy ? '<p class="typing"><i></i><i></i><i></i></p>' : ''}</div><div class="cact">${q.o.map((o, i) => `<button data-a="csay" data-v="${i}">${esc((Array.isArray(o) ? o[0] : o).replace(/^"|"$/g, ''))}</button>`).join('')}${q.o.length || aiOn() && !q.done && !q.busy ? `<form id="callf" class="cmp"><textarea id="callt" rows="1" maxlength="300" aria-label="Say something" placeholder="Say it your way">${esc(keep)}</textarea><button type="submit" aria-label="Say it">${ic('send')}</button></form>` : ''}</div><div class="crow">${TTS ? `<button data-a="cspk" aria-label="Voice" aria-pressed="${!!spkOn()}">${ic(spkOn() ? 'vol' : 'mute', 26)}</button>` : ''}<button class="no" data-a="chang" aria-label="Hang up">${ic('hang', 30)}</button></div>` : `<div class="crow big">${q.st === 'end' ? '' : `<button class="no" data-a="${q.st === 'in' ? 'cno' : 'chang'}" aria-label="${q.st === 'in' ? 'Decline' : 'Hang up'}">${ic('hang', 32)}</button>`}${q.st === 'in' ? `<button class="yes" data-a="cyes" aria-label="Answer">${ic('call', 30)}</button>` : ''}</div>`}</div>`; const cp = $('.cap'); if (cp) cp.scrollTop = 1e6; if (foc) $('#callt')?.focus({ preventScroll: true });
}
// Somebody rings now and then after a match.
function maybeCall() { if (!S || S.must || pend() >= 0 || U.call) return; const l = S.chat.filter(c => !c.grp && !isRealC(c) && !isMate(c) && c.id !== 'gaffer' && trOf(c) > 34), k = S.y * 90 + S.s; if (!l.length || k - (S.cat ?? -99) < 5 || !chance(.4)) return; S.cat = k; const c = pick(l), r = REV.get(S.story[S.story.length - 1]); setTimeout(() => { if (S && U.tab === 'story' && (over.hidden || CN)) ringIn(c.id); }, Math.max(2600, (r?.end || 0) - now() + 3000)); }
