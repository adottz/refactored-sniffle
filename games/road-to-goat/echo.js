// Road to GOAT: where the game itself sets things off. Buying, moving, signing, winning, getting hurt: somebody notices, and somebody has something to say.

// ---------- where every number wants to be ----------
// Fame, aura and how people feel about you follow what you do on the pitch. A good week lifts them, a scene can shake them, and then they slowly go back to what you're worth.
const LVT = {
  fame: () => { const T = S.tot, f = S.form.length ? formAvg() : 6.7; return 8 + (R(S.club) - 60) * .75 + (ovr() - 60) * .9 + clamp((f - 6.6) * 8, -4, 12) + Math.min(14, Math.sqrt(T.g + T.a * .6 + T.cs * .4) * 1.35) + Math.min(15, S.tro.length * 1.6) + Math.min(18, S.aw.length * 2.4) + (S.storm ? S.storm.h * .08 : 0); },
  aura: () => 39 + S.fame * .32 + (S.form.length ? clamp((formAvg() - 6.7) * 8, -8, 12) : 0),
  fans: () => { const a = sum('ap'); return 48 + (a > 2 ? clamp((sum('rs') / a - 6.65) * 32, -20, 24) + Math.min(9, sum('g') * .4) : 0) + Math.min(8, (S.car || []).filter(x => x.c === S.club).length * 2.5) + Math.min(6, S.tro.length * 1.2); },
  team: () => 54 + Math.min(12, (S.car || []).filter(x => x.c === S.club).length * 3) + (S.form.length ? clamp((formAvg() - 6.7) * 8, -6, 9) : 0),
  mgr: () => 50 + (S.form.length ? clamp((formAvg() - 6.65) * 26, -24, 26) : 0) + (S.con.role === 'Star' ? 8 : S.con.role === 'Starter' ? 4 : 0)
}, LVR = { fame: .034, aura: .05, fans: .032, team: .024, mgr: .02 };
const lvGoal = k => { let v = 50; try { v = LVT[k](); } catch { } return clamp(v + (S.lvb?.[k] || 0), 3, 98); };
function lvDrift() { if (S.ps || S.over) return; if (!S.lvv) { S.lvv = 1; if (S.tot.ap > 12) for (const k in LVT) { const d = statV(k) - lvGoal(k); if (d > 0) lvBias(k, d * .55); } } for (const k in LVT) { const v = statV(k), d = lvGoal(k) - v; bump(k, d * LVR[k] * (d > 0 ? .6 : 1)); } }
const lvBias = (k, d) => { S.lvb = S.lvb || {}; S.lvb[k] = clamp((S.lvb[k] || 0) + d, -90, 90); };
// Set by hand in god mode: that's where it stays from now on.
function lvHold(k) { if (!LVT[k]) return; if (S.lvb) delete S.lvb[k]; let v = 50; try { v = LVT[k](); } catch { } lvBias(k, statV(k) - v); S.lvv = 1; }
// The higher it already is, the harder it gets.
const soft = (k, v) => v > 0 ? Math.max(Math.min(.5, v), v * clamp(k === 'fame' ? (106 - S.fame) / 52 : (102 - statV(k)) / 34, .14, 1)) : v;

// ---------- after every match day ----------
function wkStep() {
  if (S.p.inj) S.injm = Math.max(S.injm || 0, S.p.inj); else if (S.injm) { if (S.injm > 2) S.injb = prNow(); delete S.injm; }
  const b0 = BUF.off; if (SK.on) BUF.off = 1; try { knTick(); stoTick(); if (!SK.on) acTick(); lvDrift(); auDrift(); if (typeof worldWeek === 'function') worldWeek(); } finally { BUF.off = b0; }
}
// Left alone, everybody slowly goes back to thinking about something else.
function auDrift() { const A = au0(); for (const k in A) { const m = k === 'rival' ? clamp(S.fame * .4, 4, 60) : k === 'online' ? 34 + S.aura * .32 : k === 'press' ? 52 : k === 'brand' ? 30 + S.fame * .45 : k === 'boss' ? S.rel.mgr * .5 + 28 : S.rel.fans; A[k] += (clamp(m, 2, 98) - A[k]) * (k === 'ultra' || k === 'casual' ? .07 : .045); } }
// A quiet week on the internet: one of them says something about you anyway, or nobody does.
function acTick() {
  if (S.ps || chance(.78 - S.fame / 400)) return; const n = prNow(), r = []; if (S.p.inj > 1 && n - (S.inq || -99) > 5) { S.inq = n; return void acMany('inj', 1, {}); }
  if (S.y === YEAR0 && S.tot.ap < 3 && !did('acnew', 9)) { act('acnew', '', { quiet: 1 }); return void acSay('teo', 'new', {}); } if (S.con.to - S.y <= 1 && chance(.2)) r.push(['rad', 'con']); void r;
}

// ---------- what you buy, where you live, who you sign for ----------
const MINE1 = { watch: 'watch', car: 'car', pent: 'penthouse', jet: 'jet', club: 'club', mom: 'house for your mother', found: 'foundation' };
function onBuy(k, x) {
  if (SK.on || !S.story) return; const big = x.c > 9e4, nm = MINE1[k]; if (/^(coach|physio|chef|psych|boots)$/.test(k)) { act('hire', `You took on ${x.n.toLowerCase()}`, { quiet: 1 }); return; }
  act('buy', `You bought ${/^(a|an|the) /i.test(x.n) ? x.n : 'a ' + (nm || x.n.toLowerCase())}`, { ev: 'buy', x: nm || x.n.toLowerCase(), sure: big }); if (k === 'mom' || k === 'found') { aud('casual', 8, k === 'mom' ? 'You bought your mother a house' : 'Your foundation'); aud('press', 5); kn(k, k === 'mom' ? 'You bought your mother a house and told nobody' : 'You put your own money into a foundation', { w: ['mom'], n: 3, r: .4, h: 34, g: 1 }); return; }
  if (big) { aud('casual', -4, `The new ${nm || 'toy'}`); aud('online', 5, `The new ${nm || 'toy'}`); aud('brand', 2); if (rpCtx().lost && (k === 'car' || k === 'watch' || k === 'jet')) storm('flex', { t: `You bought a ${nm} in the week you lost ${rpCtx().lost}`, h: 34 }); } if (crewN() && chance(.7)) csay(cr1(ri(0, Math.min(2, crewN() - 1))), pick({ car: ['shotgun. for LIFE', 'I can\'t even drive and I\'m driving it', 'does it have the button that does the thing'], watch: ['what time is it. no say it. say it on camera', 'let me hold it at my cousin\'s wedding. HOLD it. I said hold'], pent: ['which one\'s my room', 'I saw the pictures. there\'s a bathroom in the BATHROOM'], jet: ['who are you. no seriously who are you', 'I\'ve never even had a window seat'] }[k] || ['must be nice 😭', 'you good for lunch then']));
}
function onHome(k, o = {}) { if (SK.on || !S.story?.length) return; act('home', `You moved: ${homeW(k)}`, { quiet: 1 }); if (/^(villa|pent)$/.test(k)) { aud('casual', -2, 'The new place'); aud('online', 3, 'The new place'); if (S.fame > 45) kn('addr', `Your new address is ${homeW(k)}`, { n: 5, r: .16, h: 30, w: ['agent'] }); } }
function onDeal(o) { if (SK.on || !S.story) return; act('con', `You signed for ${o.y} more year${o.y > 1 ? 's' : ''}`, { ev: 'con', x: money(o.w * 1e3), sure: 1 }); aud('ultra', 7, 'You signed again'); aud('boss', 6, 'You signed again'); }
function onSpon(b) { act('spon', `You signed with ${b[0]}`, { quiet: 1 }); aud('brand', 6, `You signed with ${b[0]}`); aud('ultra', -2, `Another logo: ${b[0]}`); }
function onTrophy(n, k) { if (SK.on || !S.story) return; act('tro', `You won the ${n}`, { ev: 'tro', sure: 1 }); aud('ultra', 12, n); aud('boss', 8, n); if (!S.q.some(q => q.t === 'press') && chance(.55)) S.q.push({ t: 'press', k: 'tro' }); }
// New hair, new face, new skin: only if you were already somebody.
function onLook(what) { if (!S || SK.on || !S.story?.length || S.ps?.k === 'first' && !S.tot.ap || did('look', 6)) return; act('look', `You changed ${what || 'your look'}`, { ev: 'look' }); if (crewN() && chance(.6)) csay(cr1(0), pick(['who is THIS', 'your barber\'s in the wrong job. I mean the right job', 'nah it works. it works. turn round'])); }
function onMove(from, to) { if (SK.on || !S.story) return; act('mov', `You signed for ${to}`, { ev: 'mov', sure: 1, x: to }); const A = au0(), rv = riv(from, to).v > 2.4; A.ultra = rv ? 34 : 50; A.casual = 52; A.boss = 66; A.press = clamp(A.press, 35, 70); S.auw = {}; aud('online', 5, `You signed for ${to}`); if (rv) storm('out', { t: `You went from ${from} to ${to}`, h: 78, c: to }); S.lvf = { c: from, rv: rv ? 1 : 0, at: prNow() }; }

// ---------- answering people ----------
const RPLY = { bad: [`HE ANSWERED ME. mom. MOM`, `he's reading them 😭 he's reading ALL of them`, `not him arguing with a man called {u}`, `log OFF king`, `{q}?? to a CHILD??`, `he's got training in six hours and he's down here with us`, `screenshot. banner. thank you`], good: [`he replied to someone 🥹`, `ok that's cute`, `he answers more people than my ex`, `printing this`, `he didn't have to do that`] };
function rpReply(k, t) {
  const R = rpRead(t), p = plOf(k), n = PSTOP(), bad = R.x.neg || R.x.sw, w = n > 3 ? .3 : 1; R.ctx = rpCtx(); if (p?.v) { const id = p.v; acOp(id, (bad ? -7 : 6) * w); const L = { ovr: bad ? `he replied. HE REPLIED. I've peaked` : `don't be nice to me. I've got a brand`, teo: bad ? `ok. ok. fair. (I'm going to go and lie down)` : `HE REPLIED TO ME ON A TUESDAY`, buho: bad ? `chat he's ANGRY. subscribe` : `chat. he's a gentleman. subscribe`, nan: bad ? `I don't understand the telephone. But I understood that.` : `Thank you, son. How do I turn this off.`, kit: bad ? `Noted. (The salt's upset.)` : `The salt says thank you.`, ine: bad ? `Inés's dad here. She's not allowed to read that one.` : `Inés has shown it to her whole class. Twice.`, fan: bad ? `ok. OK. see you Saturday` : `HE TALKS TO US. he TALKS to us`, fit: bad ? `Attitude: 9. Spelling: 4` : `Charming. 8` }[id] || (bad ? 'Ouch.' : 'Appreciate that.'); (p.cm = p.cm || comments(p).slice()).push({ u: acH(id), v: id, t: L, l: ri(300, 9e3) }); }
  else if (p?.me && p.cm) { const l = RPLY[bad ? 'bad' : 'good'], c = pick(p.cm.filter(x => !x.v)) || { u: 'somebody' }, z = pick(l).replace('{u}', c.u).replace('{q}', prSpell(t).slice(0, 40)); p.cm.push({ u: hnd(k, p.cm.length), t: z, l: ri(20, 4e3) }); if (U.pl?.k === k) { U.pl.n = U.pl.i = p.cm.length; } p.c++; }
  if (bad) { if (S.storm?.key === k) { S.storm.h = clamp(S.storm.h + 5 * w, 0, 100); S.storm.p = Math.max(S.storm.p, S.storm.h); } else if (R.k && R.k !== 'jok' && !did('rply', 2)) storm(R.k, { q: stQ(t).slice(0, 90), h: (STK[R.k]?.h || 10) * .45 }); aud('online', 3 * w, 'You answered them'); aud('casual', -2 * w, 'You argue with strangers'); act('rply', 'You argued in the replies', { quiet: 1 }); } else { aud('casual', 3 * w, 'You answered people'); aud('online', 2 * w, 'You answered people'); }
}

// ---------- the microphones after a match ----------
function prMore(M, n, gap, go1) {
  const s = M.s; if (gap < 1) return 0; if (gap > 1) { if (S.injb && n - S.injb < 5 && s.min && go1('inj', 10, .75)) { delete S.injb; return 1; } if (S.newb && n - S.newb < 6 && go1('boss', 20, .6)) { delete S.newb; return 1; } if (S.recb && n - S.recb < 4 && go1('rec', 10, .6)) { delete S.recb; return 1; } if (gap > 2 && s.min && prFm() > 5.4 && go1('fm', 11, .5)) return 1; }
  if (!chance(prWant(M))) return 0; const k = M.win > 0 ? 'win' : M.win < 0 ? 'loss' : 'draw', star = s.min && (s.g || s.a > 1 || M.r > 7.7), z = rnd(); if (gap < 3) return star ? press(k, { n: 1, fl: 1 }) : 0; if (s.min && z < (star ? .6 : .34)) return press(k, { n: 1, fl: 1 }); if (z < .84) return s.min ? press(k, { n: 2 }) : 0; return press(k);
}
// What you said in there can blow up as well, and how you behave in there gets round.
function stPress(X, how) {
  if (how === 'walk') { aud('press', -7, 'You got up and left'); aud('online', 3, 'You got up and left'); } else if (how !== 'past') aud('press', X.h > 4 ? 3 : X.h > 0 ? 2 : 1, X.h > 4 ? 'You gave them a headline' : 'You turned up and answered'); else aud('press', -3, 'You walked past the microphones');
  const z = X.s.filter(q => q.t && q.t !== '…').sort((a, b) => b.n - a.n)[0]; if (z?.t && words(z.t) > 3 && (X.h >= 3 || z.n >= 2)) { act('say', `You said “${z.t}”`, { q: z.t, quiet: 1 }); storm('prs', { q: z.t, h: 12 + X.h * 7 }); }
}

// ---------- the stadium knows ----------
const stAw = (...k) => c => { const Z = stoN(18); return !!Z && !c.M.fx.nat && k.includes(Z.k) && c.v > .8; }, stQs = () => { const q = S.storm?.q || ''; return q.length > 46 ? q.slice(0, 44).trim() + '…' : q; };
AMB.unshift(
  [c => c.aw && stAw('sw', 'riv', 'coa', 'clb', 'fan', 'goat', 'per', 'ref', 'vow', 'cry', 'nay', 'prs')(c) && !!S.storm.q, ['Eleven bed sheets, one word on each, and a smiley. It\'s your post. They\'ve spelt it better than you did.', 'They\'ve set it to music. What you wrote. It\'s got a tune now, and it\'s a good one, and you\'ll have it in your head till Wednesday.', 'Somebody with a megaphone\'s reading your post out loud, very slowly, like a bedtime story.']],
  [c => c.aw && stAw('flex')(c), ['They\'re throwing small change. It isn\'t to hurt you. They want to see if you\'ll pick it up.', 'Four thousand people hold up their wrists and point at them.']],
  [c => c.aw && stAw('pty')(c), ['Every time you get it, sixty thousand people snore.', 'Somebody\'s thrown a pillow. It\'s lying on the edge of the box. The referee doesn\'t know what the rule is.']],
  [c => c.aw && stAw('hot', 'lov')(c), ['They whistle at you. Not *that* whistle. The other one.', 'Row one\'s got a mirror ball. You don\'t want to know what the banner says.']],
  [c => c.aw && stAw('out')(c), ['They wave at you. Sixty thousand of them, bye-bye, with one hand, like to a baby.']],
  [c => c.hm && stAw('clb', 'fan', 'out')(c), ['Your own end\'s got its back to you. You didn\'t know four thousand backs could be that loud.', 'They sing everybody\'s name. All eleven. Then they stop at ten.', 'There\'s a bed sheet behind the goal. It only says SO GO. It\'s very neat.']],
  [c => c.hm && stAw('riv', 'ref', 'stay')(c), ['They\'ve got it on a banner, eleven metres wide, your own words, with a full stop at the end like a door.', 'It\'s your sentence. They\'re singing your sentence. An old man in row two\'s conducting.']],
  [c => c.hm && stAw('sad')(c), ['In the tenth minute they clap for a whole minute. Both ends. You don\'t understand why until you see your name.']]);

// ---------- for the live narrator ----------
const rpFact = () => {
  try { const Z = stoN(10), A = au0(), L = act0().filter(a => a.t && prNow() - a.at < 9).slice(0, 5).map(a => a.t), K = knL().slice(0, 7).map(f => ({ what: f.t, status: KST[f.st][0], who_knows: f.st > 1 ? 'public' : f.w.map(id => ch(id)?.n.split(' ')[0] || (acR(id) ? acN(id) : '')).filter(Boolean).concat(f.n ? ['some strangers'] : []) })); return { crowds_0_to_100: Object.fromEntries(Object.entries(A).map(([k, v]) => [{ ultra: 'hard-core fans', casual: 'other fans', online: 'internet', rival: 'hatred of rival fans', boss: 'club board', press: 'press', brand: 'sponsors' }[k], Math.round(v)])), blowing_up_now: Z ? { what: Z.q ? `posted or said: "${Z.q}"` : Z.t, how_big: STLV[stoLv(Z.h)], what_the_player_did_about_it: { del: 'deleted it', sry: 'apologised', mad: 'doubled down' }[Z.res] || 'nothing yet' } : undefined, lately: L.length ? L : undefined, who_knows_what: K.length ? K : undefined, rule: 'Nobody may mention something with status Secret unless they are listed under who_knows.' }; } catch { return undefined; }
};
