// Road to GOAT: the business of being you. What comes in, what goes out, who you pay to look after it, and who wants some.
const BZ = (id, m, t, o) => { (typeof o === 'function' ? SCF : SCN)(id, { who: '', ...m }, t, o); if (!m.nx) SCENES.push(PSC.get(id)); };

// ---------- your people ----------
// S.staf = { pr|law|acc|sec|asst : { at, w } }. Each one is a person in your phone, and they don't agree with each other.
const TMK = {
  pr: ['PR', 'f', ['f18', 'f11', 'f7', 'f3'], 3e3, 'Handles the press and the phones', 'Storms die down faster, and she tells you what to say. You don\'t have to say it.', 34, 'Your PR person. Dry, fast, never off the phone. Thinks every problem is a sentence somebody hasn\'t written yet.'],
  law: ['Lawyer', 'm', ['g8', 'g3', 'co3', 'g1'], 2500, 'Reads the page nobody reads', 'Leaks cost you less, and you see the small print before you sign.', 20, 'Your lawyer. Slow, exact, expensive. Has never once said "it\'ll be fine".'],
  acc: ['Accountant', 'f', ['mo2', 'f12', 'mo4', 'f9'], 1500, 'Knows what you\'ve really got', 'You keep more of what you earn, and you hear about trouble early.', 0, 'Your accountant. Boiled sweets and a red pen. Wants you to do nothing, for ten years.'],
  sec: ['Security', 'm', ['g5', 'g4', 'g7', 'g2'], 6e3, 'Walks half a step behind you', 'Fewer photos you didn\'t want. Nobody gets to your door.', 48, 'Your security man. Big, gentle, sees everything, says about nine words a day.'],
  asst: ['Assistant', 'f', ['f12', 'f8', 'f4', 'f13'], 1500, 'Knows where you are tomorrow', 'You never miss a thing you said yes to.', 28, 'Your assistant. Two phones and a paper diary. Remembers birthdays you\'d forgotten you knew.']
};
const tmOn = k => !!S?.staf?.[k] || k === 'acc' && !!S?.acc, tmC = k => ch('tm_' + k), tm1 = k => tmC(k)?.n.split(' ')[0] || (k === 'acc' && S?.acc ? 'Mrs Okafor' : TMK[k][0]);
Object.assign(TK, { pr1: () => tm1('pr'), law2: () => tm1('law'), acc1: () => tm1('acc'), sec1: () => tm1('sec'), ast1: () => tm1('asst') });
A.hire = k => {
  const x = TMK[k]; if (!x || tmOn(k) || S.fame < x[6]) return; snap({ k: 'team' }); (S.staf = S.staf || {})[k] = { at: prNow(), w: x[3] }; const u = used(), id = 'tm_' + k; if (!ch(id)) addChar({ id, n: nmNew(DATA.lgNames[lgOf(S.club)] || 'en', '', x[1]), role: x[0], d: x[7] + ' An adult.', pic: x[2].find(p => !u.has(p) && HAVE.has(p)) || x[2][0], tr: 55 }); fact(`You hired ${ch(id).n} as your ${x[0] === 'PR' ? 'PR person' : x[0].toLowerCase()}`);
  msg(id, { pr: 'First rule: don\'t post when you\'re angry. Second rule: you will. Ring me first', law: 'Received. Please don\'t sign anything until I\'ve read it. That includes shirts.', acc: 'Good morning. Bring me the shoebox. Everybody\'s got a shoebox.', sec: 'Outside.', asst: 'hi!! I\'ve already found two things you\'d forgotten. one of them was today' }[k]); shut(); save(); toast(`${ch(id).n.split(' ')[0]} works for you now.`); draw();
};
A.fire = k => { const c = tmC(k); if (!S.staf?.[k]) return; snap({ k: 'team' }); delete S.staf[k]; if (c) { trust(c.id, -30, 'You let them go'); msg(c.id, { pr: 'Fine. You\'ll need a statement about it. I\'d have written you a good one', law: 'Noted. My final invoice is attached. So is the invoice for this message.', acc: 'All right, dear. The shoebox is on your doorstep. It\'s in order now.', sec: 'OK. Lock your windows.', asst: 'oh. ok. your dentist is thursday' }[k]); if (k === 'pr' && chance(.35)) later('bz_ex', 5); } shut(); save(); draw(); };

// ---------- money: the week, line by line ----------
// S.inv = [{ k, a put in, v worth now, at }], S.sup = { contact id: euros a week }, S.led = the last ten weeks.
const INV = {
  fund: ['The boring one', 'A fund that owns a bit of everything. It goes up slowly, and nobody\'ll ever ask you about it at a party.', 1e4, .0016, .007, 'papers'],
  flat: ['A flat to let', 'Two rooms and a balcony. Somebody pays you to live in it. Boilers break.', 9e4, .0021, .004, 'condo'],
  barb: ['A barber shop', () => `${cr1(0) ? '{f1}\'s' : 'An old friend\'s'} idea. Four chairs, a speaker, and your face in the window.`, 4e4, .0012, .035, 'barber'],
  rest: ['A restaurant', 'Everybody who\'s ever played football has had one. There\'s a reason you don\'t eat in any of them.', 15e4, -.002, .055, 'dinner'],
  app: ['Somebody\'s app', 'He\'s twenty-four, and he doesn\'t blink. It\'s going to be worth a billion or it isn\'t.', 5e4, -.006, .13, 'press']
};
const invV = () => (S.inv || []).reduce((a, x) => a + x.v, 0), supS = () => Object.entries(S.sup || {}).reduce((a, [k, v]) => a + (ch(k) ? v : 0), 0), tmW = () => Object.values(S.staf || {}).reduce((a, x) => a + x.w, 0), ownW = () => Object.keys(S.own).reduce((a, k) => a + (SHOP[k]?.up || 0), 0), spW = () => (S.spon || []).reduce((s, x) => s + x.w * 1e3, 0);
const worth = () => S.cash + invV() + Object.keys(S.own).reduce((a, k) => a + (SHOP[k]?.c || 0) * .7, 0);
function payRows() { const g = S.con.w * 1e3, t = tmOn('acc') ? .41 : .45, a = ch('agent') ? g * .05 : 0, r = [['Wages, before tax', g], [tmOn('acc') ? 'Tax' : 'Tax, and nobody checking it', -g * t], ['Your agent, five per cent', -a], ['Sponsors', spW()], ['Rent and bills', S.lv ? -homeCost() : 0], ['Your people', -tmW()], ['Coaches, chefs, upkeep', -ownW()], ['What you send home', -supS()]]; return r.map(([n, v]) => [n, Math.round(v)]).filter(x => x[1]); }
function payWeek() {
  const r = payRows(), net = r.reduce((a, x) => a + x[1], 0), was = S.cash; S.cash = Math.max(0, S.cash + net); (S.inv || []).forEach(x => { const I = INV[x.k]; if (!I) return; x.v = Math.max(0, x.v * (1 + (x.good ? .004 : 0) + I[3] + gauss() * I[4] * .5)); }); S.led = [{ y: S.y, s: S.s, n: net, c: Math.round(S.cash) }, ...(S.led || [])].slice(0, 10);
  if (SK.on) return; for (const [k, v] of Object.entries(S.sup || {})) { const c = ch(k); if (c && v && trOf(c) < 82 && chance(.3)) c.tr = clamp(trOf(c) + 1, 0, 100); } if (net < 0 && S.cash < -net * 5 && !did('bzlow', 12)) { act('bzlow', '', { quiet: 1 }); if (tmC('acc')) msg('tm_acc', `You're spending ${money(-net)} a week more than you earn. I've written it on a piece of paper and underlined it. Shall I post it to you?`); later('bz_card', 1); } if (was > 0 && S.cash <= 0) later('bz_card', 1);
}
const moneyPage = () => {
  const r = payRows(), net = r.reduce((a, x) => a + x[1], 0), I = S.inv || [], kids = age() < 18, L = S.chat.filter(c => !c.grp && !isRealC(c) && !isMate(c) && !/^(agent|gaffer|tm_)/.test(c.id)).concat(crewL()).filter((c, i, a) => a.indexOf(c) === i).slice(0, 8);
  return `<div class="slb"><p class="mut sm" style="margin:0">In your account</p><b class="mnb">${money(S.cash)}</b><p class="sm">Everything you own, if you sold it: ${money(worth())}</p></div><h2>A normal week</h2>${r.map(([n, v]) => `<div class="fxr"><span class="grow">${esc(n)}</span><b class="${v < 0 ? 'dn' : 'up'}">${v < 0 ? '-' : '+'}${money(Math.abs(v))}</b></div>`).join('')}<div class="fxr"><b class="grow">What\'s left</b><b class="${net < 0 ? 'dn' : 'up'}">${net < 0 ? '-' : '+'}${money(Math.abs(net))}</b></div><h2 style="margin-top:22px">Your people</h2>${Object.entries(TMK).map(([k, x]) => { const c = tmC(k), on = !!S.staf?.[k], ok = S.fame >= x[6], oka = k === 'acc' && S.acc && !on; return `<div class="fxr">${c && on ? cav(c, 'rd') : px(x[2][0], 'av rd')}<span class="grow"><b>${esc(on ? c.n : oka ? 'Mrs Okafor' : x[0])}</b><span class="mut sm">${esc(on || oka ? x[0] + (on ? ', ' + money(x[3]) + ' a week' : '') : ok ? x[4] + '. ' + x[5] : 'When more people know you. Fame ' + x[6])}</span></span>${oka ? '' : on ? `<button class="btn alt" data-a="fire" data-v="${k}">Let go</button>` : ok ? `<button class="btn" data-a="hire" data-v="${k}">${money(x[3])}</button>` : ''}</div>`; }).join('')}<h2 style="margin-top:22px">What you send home</h2><p class="mut sm" style="margin-bottom:6px">Every week. It's easier to start than to stop.</p>${L.map(c => { const v = S.sup?.[c.id] || 0; return `<div class="fxr">${cav(c, 'rd')}<span class="grow"><b>${esc(c.n)}</b><span class="mut sm">${v ? money(v) + ' a week' : 'Nothing'}</span></span><button class="btn alt" data-a="supm" data-v="${esc(c.id)}">Change</button></div>`; }).join('')}<h2 style="margin-top:22px">Put it to work</h2>${kids ? '<p class="mut">From eighteen. Till then it\'s in an account with your mother\'s name on it.</p>' : Object.entries(INV).map(([k, x]) => { const m = I.find(z => z.k === k), d = m ? Math.round((m.v / m.a - 1) * 100) : 0; return `<div class="fxr">${px(x[5], 'av rd')}<span class="grow"><b>${x[0]}</b><span class="mut sm">${m ? `You put in ${money(m.a)}. It's worth ${money(m.v)} <b class="${d < 0 ? 'dn' : 'up'}">${d > 0 ? '+' : ''}${d}%</b>` : esc(tf(val(x[1])))}</span></span><button class="btn alt" data-a="invm" data-v="${k}">${m ? 'Open' : 'Look'}</button></div>`; }).join('')}`;
};
A.supm = id => { const c = ch(id), v = S.sup?.[id] || 0; if (!c) return; const g = S.con.w * 1e3, l = [0, 200, 500, 1500, 4000, 1e4].filter(x => x < g * .5 || !x); sheet('Every week, to ' + c.n.split(' ')[0], `<div class="stack">${l.map(x => `<button class="btn ${x === v ? '' : 'alt'} wide" data-a="sup" data-v="${esc(id)}|${x}">${x ? money(x) + ' a week' : 'Nothing'}</button>`).join('')}</div>`, 1); };
A.sup = z => { const [id, x] = z.split('|'), c = ch(id), v = +x, was = S.sup?.[id] || 0; if (!c || v === was) return shut(); snap({ k: 'team' }); (S.sup = S.sup || {})[id] = v; if (!v) delete S.sup[id]; shut(); if (v > was) { trust(id, Math.min(10, 3 + v / 700), `You send them ${money(v)} a week`); msg(id, id === 'mom' ? was ? 'You already send enough. I put it in the tin.' : 'What is this. I\'ve got a JOB. Thank you. I\'ve got a job' : pick(['I didn\'t ask you for that. thank you. I mean it', 'bro. BRO. I\'m paying you back. write it down', 'you don\'t have to do this. don\'t stop tho lol'])); } else { trust(id, v ? -4 : -11, v ? 'You send them less now' : 'The money stopped'); msg(id, id === 'mom' ? 'Good. I told you I had a job.' : pick(['did something happen with the transfer? it didn\'t come', 'no it\'s cool. it\'s your money', 'ok. I\'d told the landlord. it\'s fine'])); } save(); draw(1); };
A.invm = k => { const x = INV[k], m = (S.inv || []).find(z => z.k === k), l = [1, 3, 10, 40].map(n => x[2] * n).filter(v => v <= S.cash); sheet(x[0], `${pic1(x[5])}<p style="margin:12px 0">${esc(tf(val(x[1])))}</p>${m ? `<p>You put in ${money(m.a)}. Today it's worth <b>${money(m.v)}</b>.</p><button class="btn alt wide" style="margin:10px 0" data-a="invs" data-v="${k}">Sell it all</button>` : ''}<div class="stack">${l.map(v => `<button class="btn wide" data-a="invb" data-v="${k}|${v}">Put in ${money(v)}</button>`).join('') || `<p class="mut">You need ${money(x[2])}.</p>`}</div>`, 1); };
A.invb = z => { const [k, v0] = z.split('|'), v = +v0; if (!INV[k] || S.cash < v || age() < 18) return; snap({ k: 'team' }); S.cash -= v; S.inv = S.inv || []; const m = S.inv.find(q => q.k === k); if (m) { m.a += v; m.v += v; } else { S.inv.push({ k, a: v, v, at: prNow() }); if (k === 'rest') later('iv_rest', 6); if (k === 'app') later('iv_app', 7); if (k === 'barb') later('iv_barb', 5); if (k === 'flat') later('iv_flat', 8); } act('inv', `You put ${money(v)} into ${INV[k][0].toLowerCase()}`, { quiet: 1 }); shut(); toast(money(v) + ' gone. For now.'); save(); draw(1); };
A.invs = k => { const m = (S.inv || []).find(q => q.k === k); if (!m) return; snap({ k: 'team' }); S.cash += Math.round(m.v); S.inv = S.inv.filter(q => q !== m); shut(); toast(`${money(m.v)} back in your account.`); save(); draw(1); };
const invOf = k => (S.inv || []).find(x => x.k === k), invX = (k, f) => { const m = invOf(k); if (m) m.v = Math.max(0, m.v * f); };
APPS.splice(APPS.findIndex(a => a[0] === 'store'), 0, ['money', 'Money', 'bag', '#1f7a4d']); TITLES.money = 'Money'; SCR.money = moneyPage;
// Somebody who remembers what you said yes to.
function tmMiss(o, how) { if (how || !tmOn('asst') || !tmC('asst') || SK.on) return how; msg('tm_asst', `you forgot ${String(o.n).toLowerCase()}. I didn't. I rang them and I was very charming`); return 1; }

// ---------- the table: contract talks ----------
// S.ctk = { id offer, rd round, sat what you've already asked for }
const ctO = () => S.off.find(o => o.id === S.ctk?.id), ctM = () => { const o = ctO(); return o ? tf(o.c === S.club ? '{dir}' : ctN()) : ''; }, ctN = () => { const K = S.ctk || {}; return K.n = K.n || nmNew(DATA.lgNames[lgOf(ctO()?.c || S.club)] || 'en', '', 'm'); };
A.meet = v => { const o = byId(v); if (!o || !canGo0()) return; snap({ k: 'day' }); S.ctk = { id: o.id, rd: 0, a: [] }; if (o.c === S.club) S.ctk.n = npc('dir').n; else ctN(); startScene('ct_1'); save(); draw(1); };
const ctAsk = (k, ch0) => () => {
  const o = ctO(), K = S.ctk; if (!o) return; K.rd++; K.a.push(k); const w0 = o.w, R2 = ['Prospect', 'Rotation', 'Starter', 'Star'], ask = { w: o.w, role: o.role, gb: o.gb, cl: o.cl }; if (k === 'w') ask.w = Math.round(o.w * 1.16 * 10) / 10; if (k === 'W') ask.w = Math.round(o.w * 1.5 * 10) / 10; if (k === 'r') ask.role = R2[Math.min(3, R2.indexOf(o.role) + 1)]; if (k === 'g') ask.gb = Math.round(o.w * .06 * 10) / 10; if (k === 'c') ask.cl = 1;
  if (tmOn('law') || ch('agent')) o.cap += .03; const r = k === 'i' ? (chance(clamp(.25 + S.fame / 130, .1, .85)) ? (o.img = 1, 'yes') : (o.pat--, o.pat > 0 ? 'no' : 'walk')) : negotiate(o, ask); if (r === 'walk' && k === 'i') S.off = S.off.filter(x => x !== o); K.r = r; K.k = k; K.w0 = w0; if (r === 'walk' && S.must && !S.off.length) { S.off.push(renewOffer()); S.off[0].stay = 1; } if (r !== 'walk' && K.rd < 4) S.q.push({ t: 'sc', id: 'ct_1' });
};
const ctRes = () => { const K = S.ctk, o = ctO(), n = sn(ctM() || K.n || 'He'), f = (K.n || 'He').split(' ')[0]; if (K.r === 'walk') return `[${f}] "Thank you for coming in," says ${f}. He puts the lid back on his pen. It goes *click*. He shakes everybody's hand, and he's really charming, and he holds the lift.

It takes you till the ground floor to understand what's just happened. There isn't an offer any more.`;
  if (K.r === 'yes') return { w: `He writes it down. He does it so fast that you know you should've said more.

[${f}] "Done," says ${f}. "${money((o?.w || 0) * 1e3)}."`, W: `Nobody breathes. ${f} looks out of the window for a really long time. There's a man out there cutting the grass.

[${f}] "Done," says ${f}. He looks a bit ill. ${ch('agent') ? '{Agent}\'s foot finds yours under the table and presses down, *hard*.' : 'Under the table your knee\'s going up and down.'}`, r: `[${f}] "He'll want to hear that from me," says ${f}. He means the coach. He goes out with his phone. You watch him through the glass, walking up and down, one hand going.

He comes back in. He changes one word with a pen. It's a very nice word.`, g: `[${f}] "For *every* goal?" says ${f}. He does something on a little calculator. It's in his jacket. He'd brought it. "Fine. Please miss occasionally."`, c: `He doesn't like that one at all. It means there's a door, and it means that everybody can see the handle.

[${f}] "We'll put it *high*," says ${f}. You say high's fine.`, i: `It's your own face. It turns out that it was in there on page six, and it was *theirs*.

He crosses it out. He signs the crossing-out. You've never been so pleased to own something.` }[K.k];
  if (K.r === 'no') return `[${f}] "Everybody signs page six," says ${f}. "The *goalkeeper* signed page six." He pours you a water. It's the club's face, then. For now.`;
  return `[${f}] "I can't do that," says ${f}. "I can do *something*." He turns the paper round and he writes a number on it, upside down, so that it's the right way up for you. He's done this before. ${money((K.w0 || 0) * 1e3)}'s turned into ${money((o?.w || 0) * 1e3)}.`; };
SCF('ct_1', { n: () => S.ctk?.rd ? 'Still at the table' : 'A very long table', k: 'money', nx: 1, who: () => ch('agent') ? 'agent' : '', bg: 'lawyer', w: () => S.ctk?.rd ? ['', 'An hour in', 'Two hours in. Somebody\'s brought sandwiches', 'It\'s dark outside'][Math.min(3, S.ctk.rd)] : `${ctO()?.c || 'The club'}, third floor`, c: () => !!ctO() }, () => { const o = ctO(), K = S.ctk, f = (K.n || 'He').split(' ')[0]; return K.rd ? `The paper's in the middle now. ${money(o.w * 1e3)} a week, ${nwl(o.y)} year${o.y > 1 ? 's' : ''}. *${o.role}.*${o.gb ? ' Something for every goal.' : ''}${o.cl ? ' A way out.' : ''}${o.img ? ' Your own face.' : ''}

${o.pat < 2 ? `${f} looks at his watch. He's stopped smiling with his eyes. You can ask for one more thing. If it's the wrong thing, you're going home.` : `${f}'s got his jacket off. He's asked about your family. He's asked about your *dog*. You haven't got a dog.`}` : `There's eleven chairs, and they've put you in the one with the sun in your eyes. That's not an accident.

[${f}] "We think of this as a *family*," says ${f}. He pushes one sheet of paper across. It's upside down. He turns it round, slowly, with one finger.

${money(o.w * 1e3)} a week. ${cap1(nwl(o.y))} year${o.y > 1 ? 's' : ''}. *${o.role}.*

${ch('agent') ? `[{agent}] "Hm," says {agent}. That's all. It's the best "hm" you've ever heard. {Agent}'s eating all the biscuits.` : 'You haven\'t got anybody next to you. There\'s an empty chair. They can all see that there\'s an empty chair.'}${tmOn('law') ? ` On your other side {law2}'s reading page six for the third time, with a ruler.` : ''}`; }, () => { const o = ctO(), K = S.ctk || { a: [] }, A0 = K.a || [], l = []; if (!o) return [['Leave', {}, 0, 'There\'s nobody there any more.']];
  if (!A0.includes('w')) l.push([`"A bit more than that."`, {}, 0, () => tf(ctRes()), { do: ctAsk('w'), rx: /bit more|more money|raise/i }]); else if (!A0.includes('W')) l.push([`"Now say it again, but with a number I'd tell my mother."`, { aura: 3 }, 0, () => tf(ctRes()), { do: ctAsk('W'), rx: /number|double|mother|much more/i }]);
  if (o.role !== 'Star' && !A0.includes('r')) l.push([`"I don't care about the money. That word there. Change it."`, {}, 0, () => tf(ctRes()), { do: ctAsk('r'), rx: /word|role|play|start/i }]);
  if (!o.img && !A0.includes('i') && S.fame > 30) l.push([() => tmOn('law') ? `Let {law2} talk about page six` : `"What's on page six?"`, {}, 0, () => tf(ctRes()), { do: ctAsk('i'), rx: /page six|image|face|rights/i }]);
  if (!o.cl && !A0.includes('c') && l.length < 4) l.push([`"I want a door. With a price on it."`, {}, 0, () => tf(ctRes()), { do: ctAsk('c'), rx: /door|clause|way out|release/i }]); if (!o.gb && !A0.includes('g') && l.length < 4 && S.p.pos !== 'GK') l.push([`"Something for every goal."`, {}, 0, () => tf(ctRes()), { do: ctAsk('g'), rx: /goal|bonus/i }]);
  const can = o.t === 'renew' || o.t === 'free' || S.must || windowOpen(); l.push([can ? `Sign it` : `"Keep it warm. I'll sign when the window opens."`, { mor: 4 }, 0, () => tf(can ? `It doesn't write. He gives you another one. That doesn't write either. There's three grown men patting their jackets.

In the end it's the cleaner's. It's got a little rubber on the end, in the shape of a strawberry. It's a very big number for a strawberry.` : `You shake on it. It isn't worth anything, a hand. Everybody in that room knows exactly what it's worth.`), { do: () => { const o1 = ctO(); if (o1 && can) { S.ctk.sg = o1.id; if (o1.img) S.imgr = 1; const x = o1; takeOffer(x); U.nego = {}; const g = ch('gaffer'); if (g && x.t !== 'renew') { g.n = S.mgr.n; g.m = []; g.un = 0; } } }, why: () => can ? 'A very big number for a strawberry' : 0, rx: /sign|yes|deal|ok/i }]);
  l.push([`Stand up`, { aura: 3 }, 0, () => S.dl ? `You get as far as the lift.

The doors are nearly shut when a hand comes in. It's got a good watch on it. "*Sit*," says the hand. "Please."

There's a new number. You can still smell the ink.` : `You get as far as the lift. You press the button. You press it again.

Nobody comes. You can see them through the glass. They're eating the sandwiches.`, { do: () => { const o1 = ctO(); S.dl = chance(clamp((o.cap - 1) * 1.6 + .1, .1, .7)) ? 1 : 0; if (S.dl) { o1.w = Math.round(o1.w * 1.12 * 10) / 10; if (S.ctk.rd < 4) { S.ctk.rd++; S.q.push({ t: 'sc', id: 'ct_1' }); } } else o1.pat = Math.max(1, o1.pat - 1); }, why: () => S.dl ? 'You could still smell the ink' : 'They ate the sandwiches', rx: /stand|leave|walk|go/i }]); return l; });

// ---------- PR ----------
BZ('bz_pr', { n: 'Forty-one words', k: 'drama', nx: 0, who: () => tmC('pr') ? 'tm_pr' : '', bg: 'car', w: 'Twenty to eight, on speaker', c: () => tmOn('pr') && !!tmC('pr') && !!stoN(20) }, () => `[{pr1}] "I've written it," says {pr1}. "It's forty-one words, and it doesn't mean anything. It's *beautiful*." She reads it out. There's a "deeply" in it. There's a "journey".

It's about *{stx}*. It's about what you said: *{pq}.*

[{pr1}] "If it goes out at eight it's dead by lunch. If you say one word of your own, I'm going to be in this car till Sunday."`, () => [
  [`"Send it."`, { aura: -3 }, 0, `At eight o'clock you're deeply sorry about a journey.

By lunch they're talking about somebody else. It works. It's really horrible how well it works.`, { do: () => { if (S.storm) S.storm.h *= .3; aud('brand', 6, 'The statement'); aud('ultra', -5, 'The statement'); trust('tm_pr', 5, 'You let her do it'); }, why: 'It\'s horrible how well it works', rx: /send|yes|ok|fine/i }],
  [`"Take out 'deeply'. Take out 'journey'. What's left?"`, { aura: 3 }, 0, `There's a gap.

[{pr1}] "'I said it, and I'd say it differently now,'" she reads. "That's… hm. That's nine words."

She sends the nine. It's on the wall of a journalism school. She's never told them that you did it.`, { do: () => { if (S.storm) S.storm.h *= .45; aud('press', 7, 'Nine words'); aud('casual', 5, 'Nine words'); trust('tm_pr', 9, 'You were better at it than her'); }, why: 'Nine words', fact: 'You cut a forty-one word statement down to nine, and it worked', rx: /take out|shorter|cut|change/i }],
  [`"I meant it. Send *that*."`, { aura: 7 }, 0, `[{pr1}] "Oh, for fuck's sake," says {pr1}. You hear her put the seat back.

She sends it, though. There's a dot at the end of it, all on its own. It looks like a bullet hole. She rings you on Sunday, from the car.`, { do: () => { if (S.storm) S.storm.h = clamp(S.storm.h + 18, 0, 100); aud('ultra', 9, '"I meant it"'); aud('brand', -9, '"I meant it"'); trust('tm_pr', -3, 'She was in the car till Sunday'); }, why: 'She was in the car till Sunday', rx: /meant|true|no\b|double/i }]
]);
BZ('bz_ex', { n: 'A book', k: 'drama', nx: 1, bg: 'papers', w: 'A Tuesday, page five', c: () => !S.staf?.pr && !!tmC('pr') }, () => `She's not even angry in it. That's what's so good about it. She's *fond* of you.

It's four pages, with photos. It's got the thing with the hotel, and what you really said about the left back, and the time you cried in the car because of a song. "Some of the best years of my life," says {pr1}. It's been months.`, [
  [`Ring her. "How much for part two?"`, { cash: -6e4 }, 0, `[{pr1}] "There isn't a part two," says {pr1}. There's a pause. "There *could've* been. You could've just rung me."

She takes the money, though.`, { do: () => aud('press', -2), why: '"You could\'ve just rung me"', rx: /ring|call|much|pay/i }],
  [`"It was a good song."`, { aura: 5, fans: 3 }, 0, `That's all you say. People ask which one. You tell them. It goes to number four, thirty-one years after it came out.

The old man who wrote it sends you a ham.`, { do: () => { aud('casual', 9, 'You cried because of a song'); aud('online', 6); }, why: 'He sent you a ham', fact: 'You admitted you cried in the car because of a song, and it went to number four', rx: /song|true|yes|cried/i }],
  [() => tmOn('law') ? `Send {law2}` : `Sue`, { aura: -1 }, 0, () => tmOn('law') ? `[{law2}] "She signed something," says {law2}. "On her first day. I wrote it." He sounds like a man having a warm bath.

It comes off the website at four. Everybody's already read it. But there isn't going to be a book.` : `It takes a year and a half. You win. It costs you more than she got, and the judge asks about the song.`, { do: () => { if (!tmOn('law')) S.cash = Math.max(0, S.cash - 8e4); }, why: () => tmOn('law') ? 'She\'d signed something' : 'The judge asked about the song', rx: /sue|lawyer|court/i }]
]);
// ---------- the door, the street ----------
BZ('bz_sec', { n: 'Half a step', k: 'drama', who: () => tmC('sec') ? 'tm_sec' : '', bg: 'street', w: 'A Wednesday, eleven shops', c: () => tmOn('sec') && !!tmC('sec') && !did('bz_sec', 60) }, `You only wanted a lamp.

He walks half a step behind you, on the left. He's never told you why it's the left. It took you twenty minutes to get from the car to the door, and he moved about nine people without touching any of them.

Now there's one he hasn't moved. She's about seventy. She's got a photo in a plastic sleeve. {Sec1}'s looking at her hands. He always looks at the hands.

[{sec1}] "Your call," says {sec1}.`, [
  [`Go over to her`, { mor: 4, fans: 4 }, 0, `It's a boy in your shirt. It's an old photo, the shirt's from your first season. He's got your hair.

"He'd have wanted me to say hello," she says. "So. Hello." She pats your arm. She goes off to get her bus.

You sit in the car without the lamp. {Sec1} looks straight ahead. After a bit he turns the radio on, quietly. He's never done that before.`, { do: () => { S.lamp = 1; trust('tm_sec', 6, 'You went over to her'); }, why: '"So. Hello"', fact: 'A woman with a photo of a boy in your shirt came up to you when you were buying a lamp. "He\'d have wanted me to say hello," she said', rx: /go over|talk|her|hello/i }],
  [`"Not today."`, { mor: -3 }, 0, `He doesn't say a word. He puts out an arm, very gently, like a door.

You buy the lamp. It's a nice lamp. Every time you turn it on you think about the plastic sleeve.`, { do: () => { S.lamp = 2; }, why: 'It\'s a nice lamp', rx: /not today|no\b|walk|later/i }]
], 0);
BZ('bz_gate', { n: 'The same car', k: 'drama', bg: 'paps', w: 'Eleven nights in a row', c: () => S.fame > 48 && !tmOn('sec') && !did('bz_gate', 60) }, `It's grey. It's got a sticker of a fish on it. It was there on Monday, and you thought nothing of it. It was at the supermarket on Friday.

It's there now, with the lights off. There's somebody in it. You can see when they breathe, because the window goes white, and then it doesn't.`, [
  [`Hire somebody. Tonight`, {}, 0, `He's there in forty minutes. He's two metres tall, and he's got a flask. He goes over and knocks on the window with one finger.

They talk for a long time. Then the grey car drives off, quite slowly, with its lights on.

"He thought you'd *sent* for him," says the man with the flask. "He's got letters from you. Somebody's been writing him letters." He gives you a card. "I'm outside," he says.`, { do: () => { act('bz_gate', '', { quiet: 1 }); if (S.fame >= TMK.sec[6]) { const a = U.snaps.length; A.hire('sec'); U.snaps.length = a; } }, why: 'Somebody had been writing him letters', fact: 'A man sat outside your house for eleven nights because somebody had been writing him letters in your name', rx: /hire|security|guard|call/i }],
  [`Go out there yourself`, { aura: 3 }, 0, () => S.dl ? `It's a woman. She's asleep. There's a child's seat in the back, with a child in it, under a coat.

It isn't about you at all. It's the only street where nobody rings the police about a car.

You go back in and you get the key to the flat over the garage.` : `He doesn't look like anything. He looks like somebody's uncle. "You said to come," he says. He's got a letter. It's got your name at the bottom. It isn't your writing.

He cries. Then he doesn't cry. The police take an hour and ten minutes.`, { do: () => { act('bz_gate', '', { quiet: 1 }); S.dl = chance(.4) ? 1 : 0; if (!S.dl) bump('mor', -9); else bump('mor', 7); }, why: () => S.dl ? 'It wasn\'t about you at all' : 'It wasn\'t your writing', fact: () => S.dl ? 'A woman and her child were living in a car outside your house. You gave them the flat over the garage' : 'A man waited eleven nights outside your house with letters that somebody had signed with your name', rx: /go out|myself|knock|talk/i }],
  [`Close the blinds`, { mor: -6, fit: -4 }, 0, `You sleep on the side away from the window. You don't sleep. On the twelfth night it isn't there.

That's worse. You'd got used to knowing where it was.`, { do: () => act('bz_gate', '', { quiet: 1 }), why: 'You\'d got used to knowing where it was', rx: /blind|ignore|sleep|nothing/i }]
], 0);
// ---------- what money does ----------
BZ('bz_card', { n: 'Try it again', k: 'money', nx: 1, bg: 'dinner', w: 'A table for eleven, the bill', c: () => 1 }, () => `You'd said "I've got this". You always say it. You like the sound of it.

The waiter's back. He bends down. He says it so quietly, he's so *kind* about it, that the whole table goes quiet to hear.

"Perhaps another card?"

You haven't got another card. You earn ${money(S.con.w * 1e3)} a week.`, [
  [`Tell them the truth`, { mor: 2, aura: -3 }, 0, () => `"I'm broke," you say. It sounds so stupid that somebody laughs, and then they see your face.

${cr1(0) ? '{F1}' : 'Somebody'} puts a card down. It's the debit card, the old one, with the corner gone. Then there's another one on top. It takes seven cards. It's the best dinner you've had all year.${tmOn('acc') ? '' : ' On Monday you ring an accountant.'}`, { do: () => { if (cr1(0)) trust(cr1(0).id, 7, 'You told us you were broke'); S.cash += 500; }, why: 'It took seven cards', fact: 'Your card was declined at a dinner for eleven. Your friends paid with seven cards', rx: /truth|broke|tell/i }],
  [`Leave the watch`, { aura: 2 }, 0, `"It's worth more than the restaurant," you say. It isn't. It's worth about four months of the restaurant.

He keeps it in the safe. The next day there's a photo of it, next to a lobster.`, { do: () => { if (S.own.watch) { delete S.own.watch; S.cash += 12e3; } aud('press', -3, 'Your watch, next to a lobster'); paper('CARD SAYS NO', tf(`{last} left a watch to pay for a dinner for eleven. The player earns more in a week than the waiter does in a year. The waiter tipped the kitchen.`), { o: outOf('tab') }); }, why: 'Next to a lobster', rx: /watch|leave|pawn/i }],
  [`"I'm going to the toilet."`, { aura: -6, mor: -6 }, 0, `There's a window. It's quite high. You look at it for a really long time.

You're a professional athlete. You'd make it easily.

When you come back out it's been paid. Nobody'll tell you who did it.`, { do: () => { S.cash += 300; }, why: 'Nobody\'ll tell you who paid', rx: /toilet|window|run|leave/i }]
]);
BZ('bz_ask', { n: 'He\'s got a spreadsheet', k: 'money', who: () => cr1(1)?.id || cr1(0)?.id || '', bg: 'kitchen', w: 'Sunday. He\'s brought a laptop', c: () => S.cash > 15e4 && crewL().length > 0 && !did('bz_ask', 50) }, () => { const n = (cr1(1) || cr1(0)).n.split(' ')[0]; return `He's never brought a laptop before. He's ironed something.

[${n}] "I'm not asking you as a friend," says ${n}. "That's why I made slides."

There's six of them. It's a van. It's a van that does food, *your* food, the stuff you both grew up on. There's a drawing. There's a name for it. He's spelled "revenue" wrong, and you're not going to tell him. The last slide just says €40,000 and then a smiley face, and he's looking at the fridge.`; }, () => [
  [`"It's a gift. No slides."`, { cash: -4e4, mor: 2 }, 0, `He shuts the laptop. You'd thought he'd be happy.

"I *made slides*," he says. He takes it. He says thank you. But he never tells you how the van's doing, and one day you see it by the ring road, and it's got a different name on it.`, { do: () => { act('bz_ask', '', { quiet: 1 }); const c = cr1(1) || cr1(0); trust(c.id, -4, 'You didn\'t look at the slides'); }, why: '"I *made slides*"', fact: 'A friend asked you to invest in a food van and you gave him the money as a gift. It hurt him', rx: /gift|give|take it|have it/i }],
  [`"Forty for thirty per cent. And I want to see the books."`, { cash: -4e4, mor: 5 }, 0, `He puts his hand out over the table. He's shaking. "Twenty-five," he says.

"Twenty-five."

There's a queue by May. He sends you the numbers every month, on the first, at nine, and they're *right*. He's learned to spell revenue.`, { do: () => { act('bz_ask', '', { quiet: 1 }); const c = cr1(1) || cr1(0); trust(c.id, 12, 'You were business partners'); (S.inv = S.inv || []).push({ k: 'barb', a: 4e4, v: 4e4, at: prNow(), good: 1 }); }, why: 'He learned to spell revenue', fact: 'You own twenty-five per cent of a friend\'s food van. There\'s a queue', rx: /per ?cent|books|invest|deal|partner/i }],
  [`"No. I'm sorry."`, { mor: -3 }, 0, `"No, no," he says. "No. Yeah." He's closing the slides one at a time, though you don't have to do that.

He stays for dinner. He washes up. You'd have felt better if he'd broken something.`, { do: () => { act('bz_ask', '', { quiet: 1 }); const c = cr1(1) || cr1(0); trust(c.id, -9, 'You said no to the van'); }, why: 'He washed up', rx: /no\b|sorry|can'?t/i }]
]);
BZ('iv_rest', { n: 'Table for nobody', k: 'money', nx: 1, bg: 'dinner', w: 'Your own restaurant, nine o\'clock', c: () => !!invOf('rest') }, `It's got your name on it, in *neon*. You hadn't agreed to neon.

There's nineteen tables. There's four people. Two of them are the chef's parents. The menu's got a thing on it called THE HAT-TRICK, and it's three small burgers, and it's thirty-eight euros.

The manager sits down with you. He's got a very good suit. He's got a better suit than you. "We just need one more push," he says.`, [
  [`Eat the Hat-Trick. Then fire the suit`, { aura: 3 }, 0, `It's cold in the middle. All three of them.

You take the chef's mother into the kitchen instead. You ask her what *she'd* cook. The neon goes. It's called after her now. There's no booking, you've got to ring the bell, and there's a queue round the corner in the rain.`, { do: () => { const m = invOf('rest'); invX('rest', .8); if (m) m.good = 2; }, why: 'It\'s called after her now', fact: 'Your restaurant was terrible until you let the chef\'s mother run it. Now there\'s a queue in the rain', rx: /eat|fire|chef|mother|kitchen/i }],
  [`One more push`, { cash: -5e4 }, 0, `You do a night there yourself. You carry plates. It's *packed*. There's people standing on the bar.

The next night there's four. Two of them are the chef's parents.`, { do: () => invX('rest', .7), why: 'Two of them were the chef\'s parents', rx: /push|money|more|help/i }],
  [`Close it. Pay everybody till the summer`, { mor: 1, fans: 2 }, 0, `The chef hugs you. The suit doesn't. You keep one of the letters from the sign, the one your surname starts with. It's in the garage. It buzzes.`, { do: () => { invX('rest', .25); const m = invOf('rest'); if (m) { S.cash += Math.round(m.v); S.inv = S.inv.filter(x => x !== m); } }, why: 'It buzzes, in the garage', fact: 'You had a restaurant with your name in neon. You closed it and kept one letter', rx: /close|shut|end|sell/i }]
]);
BZ('iv_app', { n: 'We\'re pivoting', k: 'money', nx: 1, bg: 'studio', w: 'An office with a slide in it. A real one', c: () => !!invOf('app') }, () => (S.ivl = S.ivl === undefined ? chance(.3) ? 1 : 0 : S.ivl, S.ivl ? `He isn't on the slide. He's under the table, and he's crying, and it takes you a moment to see that it's the good kind.

"Somebody's buying it," says the boy who doesn't blink. He's blinking a lot. "*All* of it. They want it by Friday." He turns his screen round. You count the noughts. You count them again with your finger.` : `The slide's got a sign on it that says OUT OF ORDER. There were forty people here. Now there's him, a plant, and a man taking away the coffee machine.

"We're *pivoting*," says the boy who doesn't blink. "It isn't an app any more. It's more of a… *feeling*." He's got a slide about it. "We just need a bridge."`), () => S.ivl ? [
  [`"Sell."`, { mor: 8, aura: 4 }, 0, `It takes four minutes. It's a tick in a box. It's more money than you've earned by running, ever, and you were sitting on a beanbag.

It feels like nothing. That's the weird thing. You scored a tap-in on Saturday, and it felt like more.`, { do: () => { const m = invOf('app'); if (m) { S.cash += Math.round(m.a * 9); S.inv = S.inv.filter(x => x !== m); } delete S.ivl; }, why: 'You were sitting on a beanbag', fact: 'An app you put money in was sold for nine times as much. It felt like nothing', rx: /sell|yes|take/i }],
  [`"What if it's worth more next year?"`, { aura: 3 }, 0, `"That's what *I* said!" he shouts, from under the table.

It's worth more for about eleven weeks. You remember them really well.`, { do: () => { invX('app', chance(.35) ? 3 : .5); delete S.ivl; }, why: 'You remember those eleven weeks really well', rx: /more|wait|keep|hold/i }]
] : [
  [`"What's a bridge?"`, { mor: 2 }, 0, `He opens his mouth. He shuts it. It's money. It's more of your money.

"I don't think I like computers," he says suddenly. He's twenty-four. He used to do pottery. You take him to lunch. You get a bowl, in the spring, in the post. It's the only thing you ever got out of it. It's a bit wonky. You keep your keys in it.`, { do: () => { const m = invOf('app'); if (m) S.inv = S.inv.filter(x => x !== m); delete S.ivl; }, why: 'You keep your keys in it', fact: 'You lost your money on an app. All you got was a wonky bowl, and you keep your keys in it', rx: /bridge|what|no\b|explain/i }],
  [`Give him the bridge`, { cash: -3e4 }, 0, `It's a feeling till March. Then it's a letter from a man whose job is letters like that.`, { do: () => { const m = invOf('app'); if (m) S.inv = S.inv.filter(x => x !== m); delete S.ivl; }, why: 'It was a feeling till March', rx: /give|yes|invest|money/i }]
]);
BZ('iv_barb', { n: 'Four chairs', k: 'money', nx: 1, who: () => cr1(0)?.id || '', bg: 'barber', w: 'Saturday, the shop, a queue out of the door', c: () => !!invOf('barb') }, () => `It's *full*. It smells of talc and burnt hair. Your face is in the window, and somebody's drawn a moustache on it.

${cr1(0) ? '[{f1}] "Don\'t look at the till," says {f1}, moving in front of the till.' : '"Don\'t look at the till," says the man at the till.'}

You look at the till. It's got fourteen euros in it. There's twenty people here. "They haven't got it," it comes out, very fast. "It's the end of the month. It's *kids*, they've got interviews. I say pay me when you get it. I've got a book."

It's a school exercise book. It's nearly full.`, [
  [`Get in the chair`, { mor: 6, fans: 3 }, 0, `You get what everybody gets. There's an old man explaining a war. There's a boy in a tie that isn't his.

When you get up you put it down on the counter. It's what's in the book, all of it. "That's for the cut," you say.

The boy with the tie got the job. He comes in on a Friday and pays it back. It's nine euros.`, { do: () => { S.cash = Math.max(0, S.cash - 4200); const m = invOf('barb'); if (m) m.good = 1; aud('casual', 6, 'The book in the barber shop'); if (cr1(0)) trust(cr1(0).id, 9, 'You paid the book'); }, why: 'It\'s nine euros', fact: 'Your barber shop cuts hair for boys with interviews and writes it in a book. You paid the book', rx: /chair|pay|sit|book/i }],
  [`"We're not a charity."`, { aura: -1 }, 0, `It goes quiet. The clippers go off, one after another.

It makes money after that. It makes a really good amount of money. The old man doesn't come any more.`, { do: () => { invX('barb', 1.35); if (cr1(0)) trust(cr1(0).id, -9, '"We\'re not a charity"'); }, why: 'The old man doesn\'t come any more', rx: /charity|business|pay up|no\b/i }]
]);
BZ('iv_flat', { n: 'It\'s about the boiler', k: 'money', nx: 1, bg: 'studiof', w: 'Eleven missed calls from a number you don\'t know', c: () => !!invOf('flat') }, `It's your tenant. You've got a tenant. You keep forgetting.

She's called Mrs Baptista. She's got two children and a cough. It's been four days without hot water. "I didn't want to bother you," she says. "I know that you've got the match."`, [
  [`Go round with a toolbox`, { mor: 6 }, 0, `You haven't got a clue. You take the front off it and you look at it like you'd look at a crossword.

Her boy fixes it. He's eleven. He does it with a *fork*. The whole block's on the stairs by then. Somebody's made coffee. You've got soot on your nose in all of the pictures.`, { do: () => { const m = invOf('flat'); if (m) m.good = 1; aud('casual', 5, 'You and a boiler'); }, why: 'He did it with a fork', fact: 'You own a flat. The boiler broke, and the tenant\'s boy fixed it with a fork while you held the torch', rx: /go|toolbox|myself|fix/i }],
  [`Send somebody, and take a month off the rent`, { mor: 2 }, 0, `She sends you a card. The children have done it. You've got one leg that's a lot longer than the other. It's the injured one. They *follow* it.`, { do: () => { const m = invOf('flat'); if (m) m.good = 1; }, why: 'They follow it', rx: /send|month|rent|pay/i }],
  [`Leave it for the agency`, { mor: -2 }, 0, `It's nine days. You find out that it was nine days from a newspaper.`, { do: () => { aud('press', -5, 'Nine days without hot water'); paper('NO HOT WATER AT THE STAR\'S FLAT', tf('Mrs B., 41, boiled pans for nine days. {last} owns the flat. "I didn\'t want to bother anybody," she said.'), { o: outOf('tab') }); }, why: 'You read it in a newspaper', rx: /agency|ignore|leave|later/i }]
]);
BZ('bz_bet', { n: 'Your face on a slot machine', k: 'money', who: () => ch('agent') ? 'agent' : '', bg: 'lawyer', w: 'A very quiet hotel. Two men and a briefcase', c: () => adult() && S.fame > 44 && !did('bz_bet', 90) }, () => `It isn't a boot. It isn't a watch. It's a casino. It's on people's phones.

They don't call it that. They call it *entertainment*. There's a drawing. It's you, with your arms out, and when you get three of you in a row, coins come out of your mouth.

It's ${money(S.con.w * 1e3 * 40)}. It's for one afternoon.

${ch('agent') ? '[{agent}] "I\'ve got to bring it to you," says {agent} in the corridor. "I\'m not going to tell you what I think." {Agent}\'s face is telling you.' : 'One of the men\'s got your number on his tie pin. Your shirt number. He\'d had it made.'}`, [
  [`Do the afternoon`, () => ({ cash: Math.round(S.con.w * 4e4), aura: -4 }), 0, `It *is* only an afternoon. You put your arms out forty times.

In the winter there's a letter. It's from a man called Rui. He isn't angry. He just thought that you'd want to know what his son spent, and when, and what the picture was on the screen when they found the phone. It's a page and a half. He's got lovely handwriting.`, { do: () => { act('bz_bet', '', { quiet: 1 }); S.slot = 1; aud('casual', -10, 'Your face on a slot machine'); aud('ultra', -7, 'Your face on a slot machine'); aud('press', -5); later('bz_rui', 9); }, why: 'He had lovely handwriting', fact: 'You let a casino use your face. A man called Rui wrote to you about his son', rx: /do it|yes|sign|afternoon|money/i }],
  [`"Take the pin off."`, { aura: 8 }, 0, `He looks down at his tie. "I'm sorry?"

"It's my number. Take it off."

He takes it off. There's a little hole in the tie where it was. You put it in your pocket, and you leave the door open.`, { do: () => { act('bz_bet', '', { quiet: 1 }); aud('ultra', 6, 'You said no to a casino'); if (ch('agent')) trust('agent', 5, 'The tie pin'); }, why: 'There\'s a little hole in the tie', fact: 'A casino offered you a fortune for your face. You made the man take his tie pin off', rx: /pin|no\b|leave|never/i }]
], 0);
BZ('bz_rui', { n: 'Rui', k: 'drama', nx: 1, bg: 'papers', w: 'The same letter, a different morning', c: () => !!S.slot }, `You've read it eleven times. It's gone soft where it folds.

There's a phone number at the bottom. He's written *only if you want to*.`, [
  [`Ring him`, { mor: -4 }, 0, `[Rui] "Oh," says Rui. He'd been cooking. You can hear it burning.

You say that you're sorry. It's a very small thing to say. He lets it be small. Then he tells you about him. Not *that*. He tells you about the time he fell in a fountain. It's an hour and ten minutes.

You ring the casino in the morning. It costs you twice what they paid you. Your face comes off on the Friday.`, { do: () => { S.cash = Math.max(0, S.cash - Math.round(S.con.w * 6e4)); delete S.slot; aud('casual', 9, 'You took your face off the slot machine'); aud('press', 6); bump('aura', 4); }, why: 'He told you about the fountain', fact: 'You rang Rui, whose son had gambled on the game with your face. You paid to have it taken down', rx: /ring|call|phone|sorry/i }],
  [`Put it back in the drawer`, { mor: -8 }, 0, `It's a good drawer. It doesn't make any noise at all.`, { why: 'It doesn\'t make any noise at all', rx: /drawer|nothing|leave/i }]
]);
BZ('bz_boots', { n: 'The wrong boots', k: 'money', bg: 'train', w: 'A photo shoot, nine o\'clock. Training\'s at ten', c: () => (S.spon || []).some(x => x.i < 2) && !did('bz_boots', 60) }, () => `They've got a wind machine. They've got a man whose whole job's your left sock.

It was going to be twenty minutes. It's ten to ten. "Just one more," says the director. He's got a scarf on. "Could you look as if you've *lost* something?"

You've got ${coLast()} in ten minutes. He counts. Everybody knows that he counts.`, [
  [`Go. In the make-up`, { mgr: 4, team: 5 }, 0, `You get there at ten exactly. You've got gold on your eyelids.

Nobody says anything for about four seconds. {Pal2} puts sunglasses on. {Coach} walks past you, stops, walks back. "It suits you," he says. "Run."`, { do: () => { act('bz_boots', '', { quiet: 1 }); aud('brand', -3, 'You left the shoot'); }, why: '"It suits you. Run"', fact: 'You trained with gold on your eyelids because you\'d come straight from a photo shoot', rx: /go|leave|training|run/i }],
  [`"One more."`, { mgr: -7, cash: 15e3 }, 0, `You look as if you've lost something. It's easy. You can hear the whistle from there.

It's a wonderful picture. It's on a building. {Coach}'s got to drive past it every morning on the way to work.`, { do: () => { act('bz_boots', '', { quiet: 1 }); dyBench(1); trust('gaffer', -6, 'The shoot'); aud('brand', 7, 'You stayed for one more'); }, why: 'He\'s got to drive past it every morning', rx: /one more|stay|photo|finish/i }]
], 0);
const coLast = () => tf('{coach}');
