// Road to GOAT: yours to decide. What you call your mother, who your friends are, what the story has more or less of, what happens next, and the house parties.

// ---------- one mother ----------
// Everything is written with "Mom". On screen it becomes the word you use at home, and on the way in it turns back.
const MOMK = ['Mom', 'Mum', 'Ma', 'Mama', 'Mami', 'Mamá', 'Grandma', 'Abuela', 'Auntie'], GRAN = /^(Grandma|Abuela)$/;
function momT(t) {
  const k = typeof S !== 'undefined' && S?.momk; if (!k || k === 'Mom' || !/mom|mother/i.test(t)) return t; t = t.replace(/(?<![\p{L}])Mom(?![\p{L}])/gu, k).replace(/(?<![\p{L}])MOM(?![\p{L}])/gu, k.toUpperCase());
  const w = GRAN.test(k) ? 'grandmother' : k === 'Auntie' ? 'aunt' : ''; return w ? t.replace(/(?<![\p{L}])mom(?![\p{L}])/gu, w === 'aunt' ? 'aunt' : 'grandma').replace(/\bmother\b/g, w).replace(/\bMother\b/g, w[0].toUpperCase() + w.slice(1)) : t;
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
<h3 class="cr-h">In the dressing room</h3><p class="mut sm">Tap a name to make him a friend. Tap the cross to keep him out of your story.</p><div class="crs">${L.map(p => { const w = S.palw?.includes(p.n), x = S.palx?.includes(p.n); return `<div class="${w ? 'on' : x ? 'no' : ''}"><button data-a="fri" data-v="${esc(p.n)}" aria-pressed="${!!w}">${esc(sn(p.n))}<small>${w ? 'Friend' : x ? 'Kept out' : posT(p)}</small></button><button data-a="palx" data-v="${esc(p.n)}" aria-pressed="${!!x}" aria-label="Keep ${esc(sn(p.n))} out of my story">${ic('x', 16)}</button></div>`; }).join('')}</div>`, k);
};
// One form for everybody: change them, add them, or let them go.
A.edp = id => {
  const c = id && ch(id), mom = id === 'mom', ag = id === 'agent'; sheet(c ? c.n : 'Somebody new', `<form id="edf" class="stack" data-i="${esc(id || '')}">${mom ? `<div><h3>What do you call her?</h3><div class="pk" id="ed-k">${MOMK.map(k => `<button type="button" data-a="edk" data-v="${k}" aria-pressed="${(S.momk || 'Mom') === k}">${k}</button>`).join('')}</div></div>` : ''}<label>${mom ? 'Her real name' : 'Name'}<input type="text" id="ed-n" maxlength="28" autocomplete="off" value="${esc(mom ? S.momn || '' : c ? c.n : '')}" ${mom ? 'placeholder="Optional"' : 'required'}></label>${mom || ag ? '' : `<label>Who they are to you<input type="text" id="ed-r" maxlength="50" list="ed-l" autocomplete="off" value="${esc(c ? c.role : '')}" placeholder="Best friend"><datalist id="ed-l">${RELS.map(r => `<option value="${r}">`).join('')}</datalist></label>`}<label>What they are like<textarea id="ed-d" rows="3" maxlength="240" placeholder="Loud, loyal, always broke">${esc(c ? descOf(c).replace(NOTE1, '').trim() : '')}</textarea></label>${c && isRealC(c) ? '' : `<label>How ${mom ? 'she talks' : 'they talk'}<select id="ed-v"><option value="">${esc(c ? `Like ${VOX[vOf({ ...c, vo: '' })].n}` : 'Like where they are from')}</option>${Object.keys(VOX).map(k => `<option value="${k}" ${c?.vo === k ? 'selected' : ''}>${esc(VOX[k].n)}</option>`).join('')}</select></label>`}<div><h3>How things are between you</h3><div class="pk" id="ed-t">${CLOSE.map(([v, n]) => `<button type="button" data-a="edt" data-v="${v}" aria-pressed="${clKey(c ? trOf(c) : 76) === v}">${n}</button>`).join('')}</div></div>${c && !isRealC(c) ? `<button type="button" class="btn alt wide" data-a="pics" data-v="${esc(id)}">${ic('cam', 20)}Change the face</button>` : ''}<button class="btn wide">Save</button>${c && !mom && !ag ? `<button type="button" class="lnk" data-a="bye" data-v="${esc(id)}">Take them out of your life</button>` : ''}</form>`);
};
const NOTE1 = /\s*(?:Family or friend, never a romance\.(?: Honest with you\.)?|An adult\.)/g, prs = (v, b) => b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); A.edk = prs; A.edt = prs;
FORMS.edf = f => {
  const id = f.dataset.i, n = $('#ed-n').value.trim(), d = $('#ed-d').value.trim(), r = $('#ed-r')?.value.trim(), t = +($('#ed-t [aria-pressed=true]')?.dataset.v || 60); let c = id && ch(id);
  if (!c) { if (!n) return; if (isMomR(r) && !S.momk) { S.momn = momWord(n) ? S.momn : n; c = ch('mom'); if (c) { c.role = momRole(); if (d) c.d = d; } } else { c = { id: 'c' + Date.now().toString(36), n, role: r || 'Friend', d: d || 'Easy to talk to.', tr: t, at: S.y * 100 + S.s }; addChar(c); fact(`${n} is in your life: ${r || 'friend'}`); } }
  else if (id === 'mom') { S.momk = $('#ed-k [aria-pressed=true]')?.dataset.v || 'Mom'; S.momn = n; c.role = /agent/.test(c.role) ? c.role : momRole(); c.d = d || c.d; c.tr = Math.abs(trOf(c) - t) > 8 ? t : c.tr; oneMom(); }
  else { const on = trOf(c); if (n && n !== c.n && n !== c.nn) { const w = c.n; delete c.nn; c.n = n; nmFix(c); if (c.n !== w) fact(`${w} is called ${c.n}`); } if (r) c.role = r; c.d = d ? d + ((c.d || '').match(NOTE1) || []).join('') : c.d; if (clKey(on) !== String(t)) c.tr = t; }
  { const v = $('#ed-v'), z = c && ch(c.id); if (v && z) { if (v.value) z.vo = v.value; else delete z.vo; } } save(); draw(); A.circle();
};

CHG.myvo = t => { S.p.vo = t.value || undefined; save(); toast('That is how you talk now.'); };
// ---------- you are the writer ----------
const DIAL = { fam: ['Family', 'Home, dinners, phone calls'], mates: ['The dressing room', 'Team-mates, jokes, the bus'], party: ['Parties and nights out', 'With the mornings after'], love: ['Romance', 'Meeting somebody'], drama: ['Drama and rivals', 'Fights, rumours, bad headlines'], money: ['Money and fame', 'Deals, cars, sponsors'] }, dialV = k => S.dial?.[k] ?? 1;
const ARC1 = { debt: 'drama', leak: 'drama', needle: 'drama', case: 'drama', blood: 'fam', stand: 'drama', caller: 'drama', left: 'drama', page: 'money', two: 'love', kit: 'mates' };
const catS = s => s.k || '';
// Picks by chance, but the way you set it: nothing of what you switched off, three times as much of what you want more of.
const pickD = (l, f) => { const z = l.filter(x => dialV(f(x)) > 0), w = []; (z.length ? z : l).forEach(x => { for (let i = dialV(f(x)) > 1 ? 3 : 1; i--;) w.push(x); }); return pick(w); };
const controls = () => ({ player_is_the_author_and_decided: S.canon?.length ? S.canon : undefined, wants_more_of: Object.keys(DIAL).filter(k => dialV(k) > 1).map(k => DIAL[k][0]).join(', ') || undefined, never_show: Object.keys(DIAL).filter(k => !dialV(k)).map(k => DIAL[k][0]).concat(S.noinj ? 'injuries to the player' : []).join(', ') || undefined, friends_the_player_chose: S.palw?.length ? S.palw : undefined, keep_out_of_the_story: S.palx?.length ? S.palx : undefined });
A.steer = () => A.god('story');
A.dial = v => { const [k, i] = v.split('.'); if (k === 'inj') { if (+i) delete S.noinj; else { S.noinj = 1; S.p.inj = 0; } } else (S.dial = S.dial || {})[k] = +i; save(); if (U.gd) gdV(); };
A.canx = i => { const t = S.canon.splice(+i, 1)[0]; S.mem = S.mem.filter(x => x !== t.slice(0, 160)); save(); if (U.gd) gdV(); };
const canon = t => { S.canon = (S.canon || []).filter(x => x !== t).concat(t.slice(0, 240)).slice(-12); fact(t); };
// "My dad shows up and I let him in" becomes "Your dad shows up and you let him in".
const toYou = t => cap1(t.trim().replace(/\b(i'm|i am)\b/gi, 'you are').replace(/\bi was\b/gi, 'you were').replace(/\bi've\b/gi, 'you have').replace(/\bi'll\b/gi, 'you will').replace(/\bi'd\b/gi, 'you would').replace(/\bmyself\b/gi, 'yourself').replace(/\bmy\b/gi, 'your').replace(/\bmine\b/gi, 'yours').replace(/\b(?:me)\b/gi, 'you').replace(/\bi\b/gi, 'you').replace(/\bwe're\b/gi, 'you are').replace(/\bwe\b/gi, 'you').replace(/\bour\b/gi, 'your').replace(/\bus\b/g, 'you')).replace(/([.!?]\s+)(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase()).replace(/([^.!?…])$/, '$1.');
const MADE = [
  () => `No music. It never comes with music. It comes on some nothing day between two other things, and it's only hours later, with your shoes off, that you get how big it was.
You sit on the edge of the bed. Then you ring {f1}, because it isn't real till {f1s}'s heard it.
[{f1}] "Say it again," says {f1}.
You say it again. It's still true.`,
  () => `By the evening everybody who needs to know knows. {pal} says one word about it, and it's the right one.
You keep waiting for the street to look different. It looks exactly the same. Somebody's bin's fallen over. It's just that you're the one walking down it now, and you're not the one who walked up it this morning.`,
  () => `[Mom] "Say that again," says Mom. "Slowly."
You say it again, slowly. You can hear a chair.
[Mom] "Okay," she says. And then nothing for a long time, just the tap running, and somebody's television. "Okay. Then that's how it is now." She sniffs. "Have you eaten?"`,
  () => `In your head it was always louder than this. In real life there's a guy with a leaf blower, and you've got a stone in your shoe.
You stand there on one leg with the shoe in your hand, and it goes through you slowly, from the top down. *So that happened.*
The guy with the leaf blower nods at you. You nod back. He's got no idea.`
];
FORMS.wsf = () => { const P = S.prof = S.prof || {}; P.wish = $('#ws-t').value.trim() || undefined; P.nolove = /\bno romance\b/i.test(P.wish || '') ? 1 : undefined; save(); if (U.gd) { U.gd.res = { ok: ['The story sticks to that now.'], no: [] }; gdV(); } else shut(); };
// Chapters: which one starts next, and which one never does.
const arcCan = k => !(ARCS[k].ok && !ARCS[k].ok()) && (ARCS[k].c() || S.sm.length > 0 && (k === 'two' ? !!ch('love') && adult() : k === 'page' ? !!ch('agent') : k === 'knee' ? !S.p.inj && !S.noinj && S.sm.some(m => m.mi) : true)), arcNo = k => (S.arcx || []).includes(k) || k === 'knee' && S.noinj || dialV(ARC1[k]) === 0;
A.arcq = k => { S.arcq = S.arcq === k ? undefined : k; S.arcx = (S.arcx || []).filter(x => x !== k); save(); draw(); A.arcs(1); }; A.arcx = k => { S.arcx = arcNo(k) ? (S.arcx || []).filter(x => x !== k) : [...(S.arcx || []), k]; if (S.arcq === k) delete S.arcq; save(); draw(); A.arcs(1); };

// ---------- house parties, and what they cost ----------
const DRK = /\b(drink(?:s|ing)?|drunk|wasted|tipsy|hammered|beers?|vodka|rum|tequila|whisk(?:e)?y|hennessy|liquor|alcohol|booze|wine|a few cans)\b/i, PTY = /\b(house ?part(?:y|ies)|part(?:y|ies)|function|kickback)\b/i, DRX = /\b(water|coffee|tea|juice|milk|smoothie|protein|shake|soda|cola|electrolytes?|never|birthday party for|stop|quit|don'?t)\b/i;
const DRINK = [
  () => `Somebody's kitchen. You never find out whose. There's a plastic cup in your hand before your coat's off, and it tastes like something you'd clean a bike with.
The second one tastes better. That's how it gets you.
For two hours you're the funniest person who ever lived. You tell a guy you've known for nine minutes that he's family, and you mean it so much that he cries.
The alarm goes at seven. Your teeth itch. The whistle goes for the first sprint, and it goes in through one eye and out the back.
[${kn0()}] "Bucket," says ${kn0()}, and puts one down by the post. He doesn't even look at you. He'd brought it out with the cones.`,
  () => `You said two. You remember saying two. You said it quite a few times.
You've brushed your teeth three times, you've got half a pack of gum in, and you're standing as far away from everybody as the pitch lets you. {coach} comes over anyway. He stands next to you and looks at the grass. He breathes in.
[{coach}] "Run," he says.
He doesn't say how far. So you run till the others have showered. You run till the groundsman turns his machine off to watch. Somewhere around minute thirty you're sick in a hedge, and when you look up, nobody's told you to stop.
[${kn0()}] "He went in ages ago," says ${kn0()} in the end, from the touchline. He's holding a towel. "He said you'd know when."`,
  () => `It's a good night till it isn't. Somebody goes through a glass table. He gets up laughing, and then he looks at his arm, and then everybody's shouting.
You hold a towel on it. It's a white one. You keep thinking what a stupid colour that is for a towel. You hold it till there's a blue light going round on the ceiling, and a woman in gloves takes your hands off it, one finger at a time.
[Paramedic] "You can let go now," she says. "You did that right." Then she looks at you properly. "Hang on. Aren't you—"
You walk home with somebody else's blood on your shoes.
[Club doctor] "I'm not going to give you a speech," says the club doctor at nine. She turns her screen round. It's your sleep, your sprints, your heart. "Every hole in that line's a party." You count the holes. There's more of them than you remember going to.`,
  () => `It isn't even fun this time. You're holding something warm and looking at a fish tank. The same song comes on again. There's a guy being sick into a plant, very politely.
You pour yours into the plant as well. You're home by half past one.
[{f1}] "What was that?" says {f1} on the phone. "You didn't even say bye."
You don't know what it was. You'd looked round the room and done the sum. Eleven people, and not one of them you could've told that you're scared about Saturday.
{F1s} doesn't say anything for a bit.
[{f1}] "Twelve," {f1s} says. "I was in the kitchen."`
];
function drinkR(t) {
  const n = LV().dk || 0, again = dayN() - (S.lv.dkd ?? -99) < 9, i = n < 3 ? n : 2 + n % 2; S.lv.dk = n + 1; S.lv.dkd = dayN();
  const D = { bg: 'party', w: 'Somebody else\'s kitchen, late', fx: [{ mor: 5, fit: -8, mgr: -1 }, { mor: 2, fit: -9, mgr: -5 }, { mor: -4, fit: -10, mgr: -6, fans: -2 }, { mor: -1, fit: -5 }][i], t: DRINK[i](), n: `The player goes to a party or drinks${adult() ? '' : `, at ${age()}, the way teenagers do`}. It is fun for a while and then it costs: bad sleep, heavy legs and a head like a drum at training next morning${i > 0 ? ', and the coach can smell it' : ''}${i === 2 ? '. The club doctor has a serious, kind talk with them' : ''}. Show both halves, honest and unglamorous. Nobody drives.` };
  if (i === 1) D.fact = 'You came to training still smelling of last night and ran till the others had showered'; if (i === 2) { D.fact = 'A party went wrong, and the club doctor showed you what it does to your numbers'; D.msg = ['mom', 'The club rang me. I\'m not going to shout. Call me when you can stand up.']; } if (again && i < 2) D.fx.fit -= 4; return D;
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
