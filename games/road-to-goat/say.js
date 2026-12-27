// Road to GOAT: doing what you say. Reads what you type, changes your career for real where it can, and tells the narrator what is true now.
// A rule gives back { n: what is now true (for Claude), t: the scene without Claude, fx, bg, w, app, go: a place, run: do this instead }.
const whoIn = t => { const w = nzz(t).split(/[^\p{L}\p{N}]+/u), has = x => w.includes(nzz(x)); return S.chat.find(c => !c.grp && !/^(mom|gaffer)$/.test(c.id) && c.n.split(' ').some(x => x.length > 2 && has(x))) || (/\b(mom|mum|mama|mother|ma)\b/i.test(t) ? ch('mom') : /\bagent\b/i.test(t) ? ch('agent') : /\b(coach|gaffer|boss|manager)\b/i.test(t) || has(sn(S.mgr.n)) ? ch('gaffer') : /\b(girlfriend|boyfriend|wife|husband|babe|bae|my girl|my man)\b/i.test(t) ? ch('love') : /\bbest friend\b/i.test(t) ? bfC() : null); };
const clubSaid = t => { const q = ' ' + nzz(t).replace(/[^\p{L}\p{N}]+/gu, ' ') + ' ', l = Object.values(S.lg).flat().sort((a, b) => b.length - a.length), w = c => ' ' + nzz(c).replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' '; let c = l.find(x => q.includes(w(x))); if (!c) { const n = Object.keys(NICK).sort((a, b) => b.length - a.length).find(x => q.includes(w(x))); c = n && NICK[n]; } if (!c) c = bioParse('at ' + t).club; return c && CLUB[c] && lgOf(c) ? c : null; };
const amount = t => { const m = /(?:[€$£]\s*)?(\d[\d.,]*)\s*(k|thousand|grand|m|mil|mill|million|millions|b|bn|billion)?\b/i.exec(t); if (!m) return 0; const s = m[1].replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.'), u = (m[2] || '').toLowerCase(); return Math.round(+s * (/^(k|t|g)/.test(u) ? 1e3 : /^m/.test(u) ? 1e6 : /^b/.test(u) ? 1e9 : 1)) || 0; };
const POSA = { ST: 'W AM', W: 'ST AM FB', AM: 'CM W ST', CM: 'AM DM', DM: 'CM CB', FB: 'W CB DM', CB: 'DM FB', GK: '' }, POSS = [['GK', /\b(goal ?keeper|goalie|in goal|keeper)\b/i], ['DM', /\b(defensive mid\w*|holding mid\w*|anchor|cdm|dm|the six|number 6)\b/i], ['AM', /\b(attacking mid\w*|playmaker|cam|the ten|number (?:10|ten)|behind the striker)\b/i], ['CB', /\b(cent(?:re|er)[- ]?(?:back|half)|cb|central defen\w+)\b/i], ['FB', /\b(full[- ]?back|wing[- ]?back|(?:left|right)[- ]back|lb|rb)\b/i], ['CM', /\b(central mid\w*|midfield(?:er)?|cm|box[- ]to[- ]box)\b/i], ['W', /\b(wing(?:er)?|left wing|right wing|lw|rw|out wide|on the (?:left|right))\b/i], ['ST', /\b(striker|centre[- ]forward|center[- ]forward|forward|number (?:9|nine)|the nine|up front|st|cf)\b/i]];
const WANT = /\b(i(?:'m| am)? ?(?:want|wanna|would like|'d like|need|have|ask|tell|going|gonna|decide|try|will|'ll|choose|demand|insist|think i)|let me|let's|can i|could i|give me|please|ask|make|get|change|switch|swap|take|wear|move|play|put)\b/i;
const dr0 = () => tf('{dir}').split(' ').slice(-1)[0], co0 = () => tf('{coach}');
const askOnce = k => { const L = LV(); L.ak = L.ak || {}; if (L.ak[k] === dkey()) return 0; L.ak[k] = dkey(); return 1; };

// gd: what god mode would do about a no. It becomes a button under the scene.
const SAYS = [
  // ---- time ----
  ['skip', t => {
    if (/^(?:ok(?:ay)?[, ]+)?(?:next day|the next day|continue|go on|move on|tomorrow|next morning)[.!]?$/i.test(t)) return { run: () => A.go() };
    const k = t.length < 120 && skCut(t); return k && !k[1].replace(/[^\p{L}\p{N}]+/gu, '') ? { run: () => skipTo(k[0]) } : undefined;
  }],
  // ---- phone ----
  ['call', t => {  const m = /^(?:i(?:'ll| will| want to| wanna| should|'m gonna)? )?(?:call|ring|phone|facetime|give) (?:up )?(.{2,40}?)(?: a (?:call|ring))?(?: now| right now| back| tonight)?[.!]?$/i.exec(t); const c = m && whoIn(m[1]); if (c && !isRealC(c) && m[1].split(' ').length < 4) return { run: () => A.ring(c.id) }; }],
  ['text', t => { const m0 = /^(?:i(?:'ll| will| want to| wanna| should|'m gonna)? )?(?:text|message|dm|write to|msg)\s+((?:my |the )?[\p{L}'’-]+)(?: back)?[.!]?$/iu.exec(t), c0 = m0 && (/\b(squad|team|group|chat|boys|lads)\b/i.test(m0[1]) ? ch('squad') : whoIn(m0[1])); if (c0) return { run: () => A.openc(c0.id) }; if (m0) return /^\p{Lu}[\p{L}'’-]{2,}$/u.test(m0[1]) ? { run: () => newCon(m0[1]) } : undefined; const m = /^(?:i(?:'ll| will| want to| wanna| should|'m gonna)? )?(?:text|message|dm|write to|write|msg|send a (?:text|message) to)\s+((?:my |the )?[\p{L}'’-]+)(?:\s*[:,-]\s*|\s+)(?:back\s+)?(?:that\s+|to say\s+|saying\s+|and say\s+)?["“]?(.{2,600}?)["”]?$/iu.exec(t); if (!m) return; const sq = /\b(squad|team|group|chat|boys|lads)\b/i.test(m[1]), c = sq ? ch('squad') : whoIn(m[1]); if (c && !/^(a|an) (?:song|letter|book|poem)/i.test(m[2]) && !/^(song|letter|book)$/i.test(m[1])) return { run: () => { A.openc(c.id); sendChat(cap1(m[2])); } }; const nm = /^\p{Lu}[\p{L}'’-]{2,}$/u.test(m[1]) && !/^(The|This|That|Everyone|Everybody|Someone|Him|Her|Them)$/.test(m[1]) && m[1]; if (nm && !c) return { run: () => newCon(nm) }; }],
  // ---- you ----
  ['num', t => {
    const m = /\b(?:number|shirt|jersey|#|no\.?)\s*(?:to|into|is|:)?\s*#?\s*(\d{1,2})\b/i.exec(t) || /(?:^|\s)#(\d{1,2})\b/.exec(t) || /\b(?:the )?(\d{1,2})\s+(?:shirt|jersey)\b/i.exec(t); if (!m || !/\b(change|switch|swap|want|take|wear|give|ask|get|have|make|pick|choose)\b/i.test(t) || /\bgoals?\b/i.test(t)) return; const n = +m[1]; if (n < 1 || n > 99 || n === S.p.num) return; const o = squadOf(S.club).find(p => p.num === n), k = kn0(), gd = [{ op: 'player', num: n }];
    if (!S.ps && S.s > 0) { LV().num = n; return { gd, n: `The player wants shirt number ${n}. Numbers are registered for this season, so it cannot change before next summer. The kit man (${k}) has written it down.`, bg: 'dressing', w: 'The kit room', fx: { mor: 1 }, t: `${k}'s got forty socks in one hand and doesn't stop counting them.
[${k}] "It's registered," he says. "The league's got ${S.p.num}. The shop's got four thousand ${S.p.num}s in a warehouse. You want to go and tell the warehouse?"
You say ${n} again.
He takes the pen from behind his ear and writes it on the wall, under a list of other people's numbers. Most of those people aren't here any more.
[${k}] "Summer," says ${k}. "If you're still on the wall."` }; }
    if (o) return { gd, n: `The player wants number ${n}, but ${o.n} wears it and keeps it. Number ${S.p.num} stays for now.`, bg: 'dressing', w: 'The kit room', fx: { team: 1 }, t: `[${k}] "${n}'s got somebody in it," says ${k}.
You know. You go and ask him anyway, by the coffee machine, with nobody around, because there's a right way to do this.
${sn(o.n)} thinks about it. He does you the respect of really thinking about it.
[${sn(o.n)}] "No," he says. "But thanks for asking me. The last guy asked the club."` };
    const w = S.p.num; setNum(n); return { n: `The player has changed shirt number from ${w} to ${n}. It is official.`, bg: 'dressing', w: 'The kit room', fx: { aura: 2, mor: 3 }, fact: `You changed your number from ${w} to ${n}`, post: ['train', `#${n}`], t: `[${k}] "${n}," says ${k}. He looks at your back like he's hanging a picture. "Yeah. Alright. ${n}."
The iron hisses. He peels the ${w} off in one long strip and holds it out to you.
[${k}] "Kid outside'll give you two hundred for that," he says. "Or you keep it. Most of them wish they'd kept it."
You put it in your bag. It's still warm.` };
  }],
  ['nick', t => { const m = /\b(?:call me|(?:my |the )?(?:new )?nickname(?: me)?(?: is| to| should be| will be|:)?|i am known as|known as|they call me|everybody calls me)\s*:?\s*["“']?((?!when|later|tomorrow|back|if|after|now|tonight|a |an |in |on |up|maybe|please|and|is|to)[\p{L}\p{N}][\p{L}\p{N}'’ .-]{1,22}?)["”']?(?=$|[.,!?]| from now| please| because| and | now| ok)/iu.exec(t); if (!m) return; const x = m[1].trim().split(' ').map(cap1).join(' '); if (x === S.nick) return; S.nick = x; if (S.prof) S.prof.nick = x; return { n: `The player's nickname is now "${x}". People are starting to use it.`, bg: 'dressing', w: 'The dressing room', fx: { aura: 2, team: 2 }, fact: `They call you ${x}`, tw: `${x}. that's it. that's the name. ${x}`, t: `You can't give yourself a nickname. Everybody knows that. It's the first rule.
[${pl0()}] "${x}," says ${pl0()}. He says it the way you'd hold up somebody's underwear.
They murder you with it for two days. ${x} this, ${x} that, ${x}, pass the salt.
On the third day somebody shouts it at you across the pitch because he needs the ball. You turn round. And that's that. It's yours.` }; }],
  ['pos', t => {
    if (!/\b(play(?:ing)?|switch(?:ing)?|change|mov(?:e|ing)|try(?:ing)?|become|put me|convert|train(?:ing)?)\b.{0,34}\b(as|at|to|in|on|a|an|up|position|behind)\b/i.test(t) || /\b(sign|club|transfer|love|watch)\b/i.test(t)) return; const p = POSS.find(x => x[1].test(t))?.[0], sd = sideW(t) || 0; if (!p || p === S.p.pos && (!sd || sd === (S.p.side || 0) || !/^(W|FB)$/.test(p)) || !askOnce('pos')) return; const c = co0(), nm = (POSS2[p]?.[sd + 1] || POSN[p]).toLowerCase(), same = p === S.p.pos, near1 = same || POSA[S.p.pos].split(' ').includes(p), gd = [{ op: 'player', pos: p, side: sd }];
    if (p === 'GK' || S.p.pos === 'GK') return { gd, n: `The player asked ${c} to change position to ${nm}. ${c} said no, with a smile.`, bg: 'train', w: 'After training', fx: { mgr: 1 }, t: `${c} looks at you for some time.
[${c}] "${p === 'GK' ? 'In goal' : 'Out of the goal'}," he says.
You say yeah.
[${c}] "Have you told anybody else about this?"
You haven't.
[${c}] "Good," he says. He puts a hand on your shoulder and walks you back towards the building. "Let's keep it like that."` };
    if (chance((same ? .75 : near1 ? .5 : .14) + (S.rel.mgr - 50) * .009 + (S.ps ? .15 : 0))) { const w = posT(S.p).toLowerCase(); S.p.pos = p; S.p.side = sd; S.p.pos2 = undefined; fresh(); if (S.prof) S.prof.pos2 = undefined; return { n: `${c} agreed: the player now trains and plays as ${nm} instead of ${w}.`, bg: 'train', w: 'After training', fx: { mgr: 2, mor: 4, fit: -2 }, fact: `${c} moved you from ${w} to ${nm} because you asked`, att: 'men', t: `[${c}] "Show me," says ${c}. "Now. Before you've got time to think about it."
He puts out four cones where a ${w} never goes. For half an hour he moves you round with one finger, a metre left, half a metre back, and you're late, you're late, you're a bit less late.
Then he puts the finger down.
[${c}] "You'll get found out in the first month," he says. "Everybody does. The question's what you do in the second." He picks up his own cones. "Thursday, first eleven. As a ${nm}."` }; }
    return { gd, n: `The player asked ${c} to play as ${nm}. ${c} said: not now, and gave a reason.`, bg: 'train', w: 'After training', fx: { mgr: 1, mor: -2 }, t: `[${c}] "${nm[0].toUpperCase() + nm.slice(1)}," says ${c}. He doesn't laugh. That's something.
He looks at the pitch for a while with his hands in his pockets.
[${c}] "I've got three who can do that," he says. "I've got one who does what you do. Why would I spend you on a job I've already filled?"
You haven't got an answer that isn't about you.
[${c}] "Be impossible to leave out," he says. "Then we'll talk about where."` };
  }],
  // ---- work ----
  ['agent', t => {
    if (/\b(fire|sack|drop|get rid of|leave|cut|dump)\b.{0,16}\bagent\b/i.test(t)) { const a = ch('agent'); if (!a) return; const n = a.n, f = n.split(' ')[0], fam = /Your (dad|mom|mother|father|uncle|aunt|brother|sister|cousin)/i.test(a.role) || prof().agk === 'fam'; S.chat = S.chat.filter(c => c !== a); (S.prof = S.prof || {}).agk = 'self'; LV().noag = 0; LV().agn = ''; S.fnd = S.fnd || { st: [], at: S.y }; return { n: `The player has just parted ways with agent ${n}${fam ? ', who is family' : ''}. The player now has no agent and speaks for themselves.`, bg: fam ? 'kitchen' : 'dinner', w: fam ? 'The kitchen table' : 'The table without prices', fx: { aura: 2, mor: fam ? -8 : -2 }, fact: `You fired your agent, ${n}${fam ? '. Family' : ''}`, t: fam ? `You say it at the kitchen table. There's a folder on it, with your whole career in plastic sleeves, in order, with little coloured tabs.
[${f}] "Is it the money?" says ${f}.
It isn't the money. It's that you can't shout at somebody at work and then sit next to them at Christmas.
${f} shuts the folder and pushes it across to you. It takes a second to let go of it.
[${f}] "Page nine," ${f} says. "The bonus clause. Don't let them touch page nine." Then ${f} gets up, and washes a cup that's already clean, for a really long time.` : `It takes four minutes. You'd rehearsed an hour.
[${f}] "Who is it?" says ${f}. "Just tell me who got to you."
Nobody got to you. You want to hear your own name in your own voice.
${f} laughs, not nicely, and turns both phones face down on the table.
[${f}] "You owe me till the summer," ${f} says. "It's in the contract. And when they smell blood, and they will, they'll ring you at eleven at night with a pen." The hand comes out across the bread. "Read everything twice. Never sign on a Friday."` }; }
    if (/\b(hire|get|find|need|want|sign with|look for)\b.{0,18}\b(an?|new|another)\b.{0,8}\bagent\b/i.test(t) && !ch('agent')) return { sc: 'l_agent' };
  }],
  ['move', t => {
    if (/\b(watch|beat|against|versus|score|hate|weekend|holiday|trip|visit|sightsee\w*|dinner|party|dance|tonight|early)\b/i.test(t)) return; const ask = /\b(want|wanna|ask|request|force|demand|push|like|love|need|gonna|going to|tell|let me)\b/i.test(t), go1 = /\b(transfer|sign (?:for|with)|join|move to|go to|play for|loan(?:ed)?(?: (?:to|out|me))?|leave (?:the |this |my )?club|leave for|want out|want to leave|new club)\b/i.test(t); if (!go1 || !ask && !/^(join|sign|transfer|move|leave|request|go on loan)/i.test(t)) return; const loan = /\bloan/i.test(t), c = clubSaid(t.replace(new RegExp(S.club.replace(/[^\p{L} ]/gu, '.'), 'i'), '')), D = tf('{dir}'); if (!c && !loan && !/\b(transfer|leave|want out|new club)\b/i.test(t) || c === S.club) return; if (!askOnce('move')) return; const gd = c ? [{ op: 'club', c, t: loan ? 'loan' : 'buy' }] : undefined;
    if (S.must) return { run: () => A.app('agent') }; if (S.loan) return { gd, n: `The player is on loan here until the summer and cannot move now. ${S.loan.from} decides after the season.`, bg: 'phone', w: 'The phone', fx: { mor: -1 }, t: `[${D}] "You're not mine to sell," says ${dr0()}. "You're ${S.loan.from}'s. I've just got you on a lead till June."
He hears it as he says it.
[${D}] "Bad word," he says. "Sorry. But you get what I mean."
You get what he means.` };
    if (S.ps?.k === 'first' && prof().sit !== 'academy') return { gd, n: `The player has only just joined ${S.club}. The sporting director (${D}) said no: come back in January.`, bg: 'papers', w: 'The office with the good carpet', fx: { mgr: -2, aura: 1 }, t: `${dr0()} takes his glasses off and rubs his eyes with the back of his wrist.
[${D}] "You've been here a week," he says. "I haven't finished *paying* for you."
${c ? `You say ${c}.\n[${D}] "Everybody says ${c}," he says. "They say it in the shower. January. Come back with ten goals and I'll drive you there myself."` : `You say you want out.\n[${D}] "So did I, first week," he says. "It's the carpet. It does that to people. January."`}` };
    if (loan) { if (!windowOpen()) { return { gd, n: 'The window is closed, so a loan has to wait for the next one. The club has written it down.', bg: 'papers', w: 'The office', fx: { mgr: 1 }, t: `[${D}] "Window's shut," says ${dr0()}. "Ask me when it opens and I'll have you in a car in an hour."
He writes your name on a yellow note and sticks it on his monitor. There's a row of them along the bottom.
You read the others while he's on the phone. You know every name. You'd wondered what happened to a couple of them.` }; } const u = S.off.map(z => z.c); for (let i = 0; i < 2; i++) { const l = clubFor(ovr(), -5, 1, u); if (l.length) { const z = c && !i && l.some(x => x[0] === c) ? c : pick(l)[0]; u.push(z); S.off.push(mkOffer(z, 'loan')); } } return { n: `${S.club} agreed to let the player go on loan. Loan offers are in: ${S.off.filter(o => o.t === 'loan').map(o => o.c).join(', ')}. The player still has to choose.`, bg: 'papers', w: 'The office', app: 'agent', fx: { mgr: 1 }, t: `[${co0()}] "I think it's the right call," says ${co0()}. He says it a bit too fast.
You'd wanted him to fight you on it. You didn't know that till right now.
[${co0()}] "Go and play every week," he says. "Get kicked. Come back different."
Two clubs have rung by the evening. They've both used the word *minutes* in the first sentence.` }; }
    if (c) { if (!windowOpen()) { LV().want = c; return { gd, n: `The window is closed. The player has said that they want ${c}. ${ch('agent') ? 'The agent' : 'The player'} will ring ${c} on the first day of the next window.`, bg: 'phone', w: 'The phone', fx: { aura: 1, fans: -1 }, t: `You say it out loud. ${c}. It's different once it's out in the room.
[${ch('agent') ? ag0() : pl0()}] "The window's shut," comes the answer. "And now I know. And once one person knows, it's got legs."
Nothing happens. That's the strange thing. The fridge hums.
But it's been said. On the first morning it opens, somebody's going to ring them.` }; } const r = pitch0(c), a = ch('agent') ? ag0() : D; return r.ok ? { n: `${c} said yes and have sent an offer. It is in the Agent app. Nothing is signed.`, bg: 'phone', w: 'The phone', app: 'agent', fx: { aura: 2, mgr: -1 }, t: `[${a}] "Are you driving?" says ${a}. "Pull over."
You pull over.
[${a}] "They didn't let me finish," ${a} says. "I got as far as your last name. ${c}. There's a number. It's a real number."
There's a guy behind you leaning on his horn. You don't move for about a minute.` } : { gd, n: r.wait ? 'They were already called today. Wait for the next match.' : `${c} said no for now. They will keep watching.`, bg: 'phone', w: 'The phone', fx: { mor: -2 }, t: `[${a}] "They were lovely about it," says ${a}.
You both know what lovely means.
[${a}] "They've got a list," ${a} says. "You're on it. You're not on the page they had open." There's a lighter, a breath out. "It's goals or it's time. I can't sell them a nice boy."` }; }
    fx({ fans: -5, mgr: -4 }); LV().out = S.y; if (windowOpen()) genOffers(2.2); const n1 = S.off.length; S.q = S.q.filter(q => q.t !== 'offers'); return { n: `The player has told the club that they want to leave. The coach and the fans know. ${n1 ? `Offers in the Agent app: ${S.off.map(o => o.c).join(', ')}.` : 'No club has made an offer yet.'}`, bg: 'papers', w: 'The office with the good carpet', app: n1 ? 'agent' : undefined, fx: { aura: 2 }, fact: `You told ${S.club} that you want to leave`, news: [`${last()} asks to leave ${S.club}`, `The club confirmed that a conversation took place. ${S.mgr.n} said that he only picks players who want to be here.`], t: `You say it standing up, because if you sit down you won't.
${dr0()} doesn't shout. He walks to the window and looks down at a man painting a line.
[${D}] "Whose idea was this?" he says. "I'm not angry. I just want to know who I'm going to be angry with."
"Mine."
By six it's everywhere. By seven there's paint on your gate. You go in the next morning, and it's loud in the dressing room till you open the door, and then somebody turns a tap on, just so there's a noise.` };
  }],
  ['raise', t => {
    if (!/\b(raise|better (?:contract|deal)|new contract|more money|pay rise|renew|extension|extend my|higher wages?)\b/i.test(t) || !WANT.test(t)) return; if (S.loan || !askOnce('raise')) return; const D = tf('{dir}'); if (S.off.some(o => o.t === 'renew')) return { run: () => A.app('agent') }; const ok = S.rel.mgr > 46 && (wage(ovr(), lgOf(S.club)) > S.con.w * 1.12 || S.con.to - S.y < 2) && LV().rs !== S.y; if (ok) { S.lv.rs = S.y; S.off.push(renewOffer()); return { n: `${S.club} have put a new contract on the table for the player. It is in the Agent app and is not signed yet.`, app: 'agent', bg: 'papers', w: 'The office with the good carpet', fx: { mor: 4 }, t: `[${D}] "Say a number," says ${dr0()}.
You say a number. Your voice does something in the middle of it.
He doesn't laugh, he doesn't blink, he just writes it down, and then he turns the paper round so that you're both looking at it.
[${D}] "Now say it like you've earned it," he says.
You say it again.
[${D}] "Better," he says. "You're not getting it. But I'm going to put something in writing tonight, and you're going to be annoyed at how close it is."` }; }
    return { gd: [{ op: 'deal', w: Math.max(1000, Math.round(S.con.w * 1.6) * 1e3), y: 4 }], n: `The player asked for a better contract. ${D} said: not yet, and named what has to happen first.`, bg: 'papers', w: 'The office with the good carpet', fx: { mgr: -1, aura: 1 }, t: `[${D}] "You signed till ${S.con.to}," says ${dr0()}. "I was in the room. You cried on the pen."
You didn't cry on the pen.
He turns his screen round. It's everybody's wages, top to bottom, no names, just numbers. One line's yellow. It's a lot further down than you'd thought.
[${D}] "I'm not supposed to show you that," he says. "Ten good games. Then you don't have to come up here. I come down."` };
  }],
  // ---- money ----
  ['give', t => {
    const m = /\b(donate|give|send|wire|transfer)\b/i.test(t) && /\b(charity|hospital|school|shelter|church|mosque|orphanage|kids|children|the poor|homeless|village|home ?town|foundation|community|food bank|street court)\b/i.exec(t); if (!m || /\bbuy|autograph|shirt|tickets?\b/i.test(t)) return; let a = amount(t) || 1000; a = Math.min(a, Math.floor(S.cash)); if (a < 10) return { n: 'The player has no money to give right now.', t: `You open the bank app, look at it, and close it again.
So you go there and carry boxes. Three hours. Nobody takes a photo, nobody's got time to.
[Woman with a clipboard] "Can you come Thursday?" she says at the end. She's not being nice. She's two people short.`, bg: 'street', w: 'An afternoon', fx: { fans: 2, mor: 4 } }; const k = m[1].toLowerCase(), q = Math.log10(a); return { n: `The player has given ${money(a)} to: ${k}. The money is gone from the account.`, bg: 'street', w: 'An afternoon', fx: { cash: -a, fans: clamp(q * 1.3 - 2, 1, 8), aura: clamp(q - 2, 1, 5), mor: 4 }, fact: `You gave ${money(a)} to the ${k.replace(/^the /, '')}`, t: `You ask them not to put your name on it. There's a long gap on the line.
[Voice on the phone] "Is this a wind-up?" she says. "Because we had one last month. We'd told the staff and everything."
It's not a wind-up. You say it again: ${money(a)}.
You hear a chair. You hear her put the phone down on a desk, and walk away from it, and stand somewhere, and breathe. Then she comes back and asks you to spell your last name.
"No name," you say.
[Voice on the phone] "Right," she says. "No. Right. Well, *I* know."` };
  }],
  ['buy', t => {
    if (!/\b(buy|purchase|order|treat myself|get (?:(?:me|myself) )?(?:a|an|my own|some)|hire)\b/i.test(t) || /\btattoo/i.test(t)) return; let g; const sure = /\b(buy|purchase|treat myself|hire|get (?:me|myself))\b/i.test(t), K = [['mom', /\b(house|home|flat|apartment)\b.{0,16}\bfor (?:my )?(?:mom|mum|mother|mama|parents|family)\b|\b(?:mom|mum|mother|mama|parents)\b.{0,14}\b(?:house|home)\b/i], ['jet', /\b(private )?jet\b/i], ['club', /\b(home ?town|football|soccer|local) club\b/i], ['found', /\b(own )?foundation\b/i], ['car', /\b((?:a|the|new|my|this|that|sports?|first|fast|nice|own|expensive) (?:\w+ )?car|lambo\w*|ferrari|porsche|mercedes|bmw|audi|bugatti)\b/i], ['watch', /\b((?:a|the|this|that|new|gold|luxury|nice|expensive|my first) watch|rolex|patek)\b/i], ['boots', /\b(custom|new|own) (?:football )?boots\b/i], ['physio', /\b(private|personal|own) physio\b/i], ['chef', /\b(private |personal |own )?chef\b/i], ['psych', /\b(psychologist|therapist|sports psych)\b/i], ['coach', /\b(private|personal|own) (?:coach|trainer)\b/i]], forM = /\bfor (?:my )?(\p{L}+)/iu.exec(t); g = forM && !/^(mom|mum|mother|mama|parents|family)$/i.test(forM[1]) || /\bbuy (?:my )?(mom|mum|mother|mama|\p{Lu}\p{L}+)(?![\p{L}])/u.test(t) ? whoIn(forM ? forM[1] : t) : /\b(mom|mum|mother|mama)\b/i.test(t) ? ch('mom') : null; const k0 = K.find(x => x[1].test(t))?.[0], k = k0 && SHOP[k0] && (sure || SHOP[k0].c < 6e3) ? k0 : '';
    if (k && (!g || k === 'mom')) {
      const x = SHOP[k]; if (S.own[k]) return { n: `The player already owns this: ${x.n}.`, t: `[{f1}] "You've got one," says {f1}.
You've got one? You've got one. It's behind the ironing board. It's still in the plastic.
{F1} holds it up and looks at you, and you can both hear what your mother would say.`, bg: 'pent', w: 'Home', fx: { mor: 1 } }; if (!adult() && /car|jet|club/.test(k)) return { gd: [{ op: 'player', age: 18 }, { op: 'buy', k }], n: `The player is ${age()} and cannot sign for that before turning eighteen.`, t: `[Salesman] "Date of birth?" he says. He's got the pen out.
You tell him.
He writes it down. He does the sum. You can see it land.
[Salesman] "And is Dad with us today?" he says, a lot slower.
He gives you a key ring. It's a very nice key ring.`, bg: 'ride', w: 'A very quiet showroom', fx: { mor: -1 } };
      if (S.cash < x.c) return { gd: [{ op: 'buy', k }], n: `The player wanted to buy: ${x.n}. It costs ${money(x.c)} and there is only ${money(S.cash)} in the account, so it did not happen.`, t: `[Saleswoman] "${money(x.c)}," she says, quietly, like a diagnosis.
You nod. You make a face like it's the colour that's bothering you. You've got ${money(S.cash)}.
{F1}'s behind you, studying the ceiling, with {f1p} ears going red.
You make it to the corner before you both lose it. {F1} has to hold on to a lamp post.
[{f1}] "'We'll think about it,'" says {f1} in your voice. "'We'll *think* about it.' With what, bro?"`, bg: 'street', w: 'A very quiet shop', fx: { mor: 1 } };
      buy(k); if (k === 'mom') msg('mom', 'There are KEYS in this envelope. What did you do. WHAT DID YOU DO.'); return { n: `The player has bought: ${x.n}, for ${money(x.c)}. It is theirs now.${k === 'car' && !hasLic() ? ' They have no driving licence yet, so somebody else has to drive it.' : ''}`, bg: SHOPP[k] || 'gold', w: 'A big day', fx: { mor: 4 }, fact: `You bought ${x.n[0].toLowerCase() + x.n.slice(1)}`, t: k === 'mom' ? `You don't tell her. You drive her there, park, and say you've got to make a call.
[Mom] "Whoever lives here can't look after a garden," she says.
You give her the key.
She looks at it. She looks at the door. She gets out of the car, walks up the path, puts the key in, and turns it. Then she turns it back, and locks it again, and stands there with her forehead against the wood and her back to you, so that you can't see.
It's a long time before she says anything. It's one word. It's your name, the whole one, the one from when you were in trouble.` : k === 'car' && !hasLic() ? `It's the most beautiful thing you've ever seen, and you can't drive it. You've got no licence.
{F1} drives you home in it. At thirty. Both hands on the wheel, sweating.
[{f1}] "Don't talk to me," says {f1}. "Don't *breathe* on it."
At every light people are filming. They're filming {f1o}.` : `You sign where he points. It's more than your mother made in ten years, and it takes about as long as signing for a parcel.
[{f1}] "So?" says {f1}. "How is it?"
You wait for it. You keep waiting for it.
"Good," you say.
{F1} looks at you for a second. {F1s} doesn't say anything. {F1s} gets in the way of the salesman so you can have a minute.` };
    }
    if (!g) { const u1 = /\bbuy ((?!The|This|That|Some)\p{Lu}[\p{L}'’-]{2,}) /u.exec(t) || /\bfor ((?!The|This|That|Some)\p{Lu}[\p{L}'’-]{2,})[.!]?$/u.exec(t); if (u1 && !clubSaid(u1[1])) g = { id: '', n: u1[1] }; }
    if (g && (!g.id || !isRealC(g))) { const big = /\bcar\b/i.test(t) ? 28e3 : /\b(watch|jewel\w*|ring|necklace|chain|diamond|bag)\b/i.test(t) ? 3500 : /\b(phone|laptop|tv|television|console|flight|trip|holiday)\b/i.test(t) ? 1300 : /\b(flowers?|cake|chocolate|book|card)\b/i.test(t) ? 60 : 200, a = Math.min(amount(t) || big, 5e6), n = g.n.split(' ')[0]; if (S.cash < a) return { gd: [{ op: 'player', addcash: a }], n: `The player wanted to buy a present for ${g.n} but does not have ${money(a)}.`, t: `${money(a)}. You haven't got ${money(a)}.
So you write a card instead. You write it on the bonnet of a parked car, and you run out of room, and you go up the side of it and round the back.
[${n}] "What's this?" says ${n} on the phone. "Are you dying?"
No.
[${n}] "Then never do that to me again," ${n} says. "It's on the fridge."`, bg: 'street', w: 'An afternoon', fx: { mor: 2 }, tr: g.id ? [g.id, 3, 'You wrote a card, up the sides and round the back'] : undefined }; const what = (/\bbuy (?:(?:my )?\p{L}+ )?((?:a|an|some|new|the) .{3,40}?)(?: for .*)?[.!]?$/iu.exec(t) || [])[1]; return { n: `The player has bought ${what || 'a present'} for ${g.n} (${money(a)}).`, bg: 'street', w: 'An afternoon', fx: { cash: -a, mor: 4 }, tr: g.id ? [g.id, a > 2e3 ? 7 : 5, `You bought ${what || 'a present'} for no reason`] : undefined, msg: g.id ? [g.id, pick(['what is this. what did you DO', 'it isn\'t even my birthday. I checked twice', 'I hate you. thank you. I hate you'])] : undefined, t: `[Shop assistant] "And the occasion?" he says, with the ribbon in his hand.
There isn't one. It's a Tuesday.
He's not happy with that. He needs something for the card.
You think about it so long that he serves two other people. Then you write it yourself. *You never asked me for anything.* You look at it. You nearly tear it up.
You send it before you can.` }; }
  }],
  ['live', t => {
    if (!/\b(move|rent|get|find|want|look for|buy|live)\b/i.test(t) || !/\b(condo\w*|pent ?house|villa|mansion|loft|studio (?:flat|apartment)|town ?house|flat|apartment|hotel|residence|dorms?|host family|own (?:place|crib|spot|house)|(?:a|new|nice|bigger|small) (?:house|crib|place)|place of my own|somewhere (?:else|to live))\b|\bmove (?:out|in with)\b|\b(?:live|move) (?:back )?(?:in )?with (?:my )?(?:mom|mum|mother|mama|friends|boys|crew)\b/i.test(t) || /\bfor (?:my )?(mom|mum|mother|parents)\b|\bparty\b|\bplace (?:to|for|that|where)\b(?! live| stay)|\bgo (?:back )?(?:to|home|into)\b/i.test(t) || homeIn(t) === 'hotel' && !/\b(move|live|rent)\b/i.test(t)) return;
    const back = /\b(?:back|in|live|move) (?:in )?with (?:my )?(?:mom|mum|mother|mama)\b/i.test(t), k = back && !homeIn(t) ? 'mom' : homeIn(t) || 'flat', w = homeWho(t); if (k === homeK() && !w.length) return { run: () => { toast(`You already live ${LIVEIN[k]}.`); A.homes(); } }; const by = /\bbuy\b/i.test(t) && !/hotel|shared|host|digs|mom/.test(k) ? 1 : 0, r = moveHome(k, { buy: by, with: w, late: 1 });
    if (r.err) return { gd: [{ op: 'home', k, with: w, buy: by }], n: `The player wanted to ${by ? 'buy' : 'rent'}: ${homeN(k)}. It would cost ${eur(r.c)} now and there is only ${eur(S.cash)} in the account, so it did not happen.`, bg: 'street', w: 'A stairwell', fx: { mor: -1 }, t: `[Estate agent] "So it's ${eur(r.c)} today," he says, "and then the keys are yours."
He's holding them up. They've got a little leather tag on.
You've got ${eur(S.cash)}. He can tell. They can always tell. He puts the keys back in his pocket, not fast, like he was going to do that anyway.
[Estate agent] "It'll go by Friday," he says. "I'd get on to your club."` };
    return { n: `The player has just moved: now living ${LIVEIN[k]}${by ? ', bought and paid for' : ''}${r.c ? ` (${eur(r.c)} gone)` : ''}. This is moving day.${r.late ? ` ${vwNm(r.late.w)} will move in ${dyWhen(r.late.d)}, NOT today: they are not there yet.` : ''}`, bg: homeBG(k), w: 'Moving day', fx: { cash: -r.c, mor: 5 }, t: moveT(k, r, { buy: by }) };
  }],
  // ---- body ----
  ['ink', t => { if (!/\b(tattoo|tattooed|ink)\b/i.test(t) || !/\b(get|want|gonna|going|do|have|need|take)\b/i.test(t)) return; if (!adult()) return { gd: [{ op: 'player', age: 18 }], n: 'The player is under eighteen, so there is no tattoo without a parent, and the mother said no.', bg: 'kitchen', w: 'The phone', fx: { mor: 1 }, t: `He wants a signature from a parent. So you ring her, from the chair, with your sleeve rolled up.
[Mom] "Put him on," she says.
You put him on. He says hello. He doesn't get to say anything else. You can hear her from where you're sitting, and so can the guy in the next chair.
[Tattooist] "Yes, ma'am," he says. "No, ma'am. No. I understand." He gives you the phone back like it's hot. He rolls your sleeve down for you.` }; return { n: `The player has got a tattoo: ${t.slice(0, 120)}`, bg: 'studio', w: 'A chair with a lamp over it', fx: { cash: -350, aura: 2, mor: 3 }, fact: `You got a tattoo (${t.slice(0, 90)})`, msg: ['mom', 'What is that on your arm. Tell me it washes off.'], t: `[Tattooist] "Last chance," she says, with the needle already buzzing. "I've done names that were ex-names by the weekend."
You're sure.
It's the bone that gets you. You go quiet, and your foot starts tapping by itself.
[Tattooist] "What's it for?" she says after an hour. You tell her. She stops the needle and wipes it, and she doesn't say anything, she just does that last bit again, slower.` }; }],
  // ---- places ----
  ['dating', t => typeof rlSay === 'function' ? rlSay(t) : undefined],
  ['go out', t => typeof plcSay === 'function' ? plcSay(t) : undefined],
  ['place', t => {
    if (t.length > 220) return; const k = ['dogs', 'kids', 'teach', 'drive', 'studio', 'quiet', 'ground', 'water', 'market'].find(k => SPOT[k]?.q && spotOn(k) && !(k === 'home' && /\bparty\b/i.test(t)) && SPOT[k].q.test(t)); if (!k) return; if (k === 'quiet') { const m = /\b(mosque|masjid)\b/i.test(t) ? 'm' : /\b(church|mass|chapel|cathedral|candle)\b/i.test(t) ? 'c' : ''; if (m) LV().pr = m; } if (k === 'night' && !adult()) return { gd: [{ op: 'player', age: 18 }], n: `The player is ${age()}. The door said no.`, bg: 'street', w: 'A door with a rope in front of it', fx: { mor: 1 }, t: `[Doorman] "Date of birth," he says.
You give him one. It isn't yours.
He looks at your face. Then he looks over your shoulder, at the bus stop, where there's a poster with your face on it, two metres high, with your actual age in the slogan.
[Doorman] "Go home, kid," he says. "I've got money on you Saturday."` }; if (spotLow(k)) return { n: `${V(SPOT[k].n)}: ${spotLow(k).toLowerCase()}. So not yet.`, t: `[Player care] "${spotLow(k)}," she says. She's got it on a list. Everything about you's on a list.`, bg: 'street', w: 'The training ground', fx: {} };
    if (onTour()) return; return plxSay(k);
  }],
  ['train', t => {
    if (!/\b(train|practi[cs]e|extra (?:session|work|finishing|training|shooting|(?:free ?)?kicks?|penalt\w*|shots|laps?|reps?)|stay (?:late|behind|after training)|gym|drills?|work on (?:my|the)|weights|lift|sprints?)\b/i.test(t) || /\b(day off|skip|miss|no training|train with the kids|language|spanish|english|german|italian|french)\b/i.test(t)) return; if (S.p.inj) return { gd: [{ op: 'player', inj: 0 }], n: 'The player is injured. The physio did not allow it.', bg: 'physio', w: 'The treatment room', fx: { mor: -1 }, t: `[Physio] "No," she says. You haven't said anything yet.
"I just want to—"
[Physio] "I know what you want." She doesn't look up from your scan. "I had one in here who just wanted to. He runs a car wash."
She gives you a rubber band and shows you what to do with your foot. Four hundred times. It's the most boring thing you've ever done, and by the end of it you're shaking.` };
    const N = S.p.pos === 'GK' ? GKN : ATTN, a = [['sho', /\b(shoot\w*|finish\w*|free ?kicks?|penalt\w*|volleys?|reflex\w*|saves?)\b/i], ['pas', /\b(pass\w*|cross\w*|vision|long balls?|kicking)\b/i], ['dri', /\b(dribbl\w*|skills?|first touch|ball control|handling|tricks?)\b/i], ['pac', /\b(sprint\w*|speed|pace|explosive|faster)\b/i], ['def', /\b(tackl\w*|defen\w*|mark\w*|position\w*|press\w*)\b/i], ['men', /\b(mental\w*|focus|calm|video|tactic\w*)\b/i], ['phy', /\b(gym|strength|weights|lift\w*|muscle|header\w*|core|conditioning)\b/i]].find(x => x[1].test(t))?.[0] || pick(['sho', 'pas', 'dri', 'phy']); if (!trLeft()) return { n: 'The player has already done two extra sessions before the next match. The legs are done: today it is only stretching.', bg: 'train', w: 'The training ground, late', fx: { fit: 1 }, t: `${kn0()}'s taken the balls. He's sitting on the bag.
[${kn0()}] "Physio's orders," says ${kn0()}. "You've done two. A third one isn't hard work, it's a hamstring."
You ask nicely. You ask less nicely.
[${kn0()}] "I've buried better careers than yours on this pitch," he says. "Go home."` };
    const u = Math.round((.2 + rnd() * .2) * 100) / 100; S.gy = [trKey(), 3 - trLeft()]; S.p.a[a] = clamp(S.p.a[a] + u, 20, 99); return { n: `The player did an extra session. ${N[a]} went up a little.`, bg: 'train', w: 'The training ground', fx: { fit: -4, mgr: 1.5, mor: 1 }, tail: `${N[a]} +${u.toFixed(1)}`, t: actText('train') };
  }],
  ['capt', t => { if (!/\b(?:be|become|make me|want|wear|get|give me)\b.{0,14}\b(?:the )?(?:captain|armband|skipper)\b/i.test(t) || !askOnce('capt')) return; const c = co0(); if (S.capt) return { n: 'The player already wears the armband here.', bg: 'dressing', w: 'The dressing room', fx: { aura: 1 }, t: `[${c}] "You've got it," says ${c}. "What do you want, two?"` }; const ok = S.rel.team > 72 && ovr() > need(R(S.club)); if (ok) S.q.push({ t: 'ev', id: 'capt' }); return { gd: ok ? undefined : [{ op: 'capt' }], n: ok ? `${c} is seriously thinking about giving the player the armband for one match.` : `${c} said: not yet. The dressing room chooses a captain, not the coach.`, bg: 'dressing', w: 'The coach’s office', fx: { mgr: 1, aura: 1 }, t: `${c} opens a drawer and puts the armband on the desk between you. It's smaller than it looks on TV.
[${c}] "Pick it up," he says.
You pick it up.
[${c}] "Who in that room would run through a wall for you?" he says. "Not who likes you. Give me names."
${ok ? `You give him names. You surprise yourself. He counts them on his fingers, and he runs out of fingers.
[${c}] "Funny," he says. "Two of them came to see me yesterday." He takes the armband back. He doesn't put it in the drawer.` : `You start giving him names. You stop at three.
[${c}] "Right," he says, not unkindly. He puts it back in the drawer. "Come back when you're at eleven."`}` }; }],
  ['rest', t => { if (t.length > 90 || !/\b(go to (?:bed|sleep)|sleep|nap|have a rest|rest (?:up|today|my legs|a bit)?|ice bath|lie down|stay in bed|early night)\b/i.test(t) || /\b(can'?t|couldn'?t|dream|rest of|sleep ?over|sleep with)\b/i.test(t)) return; const one = askOnce('rest'); return { n: `The player rests${one ? ': the legs are better' : ' again, although they are already rested'}.`, bg: 'physio', w: 'Later', fx: one ? { fit: 9, mor: 2 } : { mor: 1 }, t: actText('rest') }; }],
  // ---- under eighteen ----
  ['young', t => { if (adult() || !NOT18.test(t)) return; return { gd: [{ op: 'player', age: 18 }], n: 'The player is a minor. Somebody in the scene waves this away with humour, and the story goes on with something else.', bg: 'dressing', w: 'The dressing room', fx: { mor: 1 }, t: `[${pl0()}] "How old are you?" says ${pl0()}.
You tell him. The bench thinks that's the funniest thing it's heard all week.
[${pl0()}] "Then what you need's a ball," he says, and he throws you one, hard. "First to ten."
You lose ten-nine. You want to go again. Nobody's laughing by the third one.` }; }]
];
const NOPE = /\b(don'?t|do not|never|won'?t|refuse|stop|not going to|cancel)\b/i;
// The first rule that fits is the one that counts.
function doIt(t) { t = t.replace(/[’‘]/g, "'"); if (!S || S.must || /\?\s*$/.test(t) && !/^(?:i(?:'ll| will| want to| wanna)? )?(?:text|message|dm|write|msg|call|ring|phone|facetime)\b/i.test(t) || NOPE.test(t.slice(0, 40)) && !/don'?t care/i.test(t)) return null; const m = U.pf && wordsMatch(t); if (m) return null; for (const [k, f] of SAYS) { let r = null; try { r = f(t); } catch (e) { console.warn('say', k, e); } if (r) return { k, ...r }; } return null; }
function keep1(D) { if (D.fact) fact(tf(D.fact)); if (D.post) post(...D.post); if (D.tw) fanChirp(D.tw); if (D.news) paper(...D.news); if (D.msg) msg(...D.msg); if (D.att) S.p.a[D.att] = clamp(S.p.a[D.att] + .3, 20, 99); }
// Shows a rule's scene without Claude.
function sayScene(D, t) { const cr = crewL(); CRX.id = cr.length > 1 ? cr[hsh(t + S.story.length) % cr.length].id : ''; D.do?.(); const out = fx(D.fx || {}); if (D.tr) { const q = trust(...D.tr); if (q) out.push(q); } tell(spoken(t) + tf(D.t) + (D.tail ? `\n${D.tail}` : ''), D.w || null, null, { bg: D.bg, shot: D.bg, fx: out, app: D.app, x: D.gd ? [{ k: 'god', ops: D.gd }] : undefined }); CRX.id = ''; keep1(D); D.end?.(); }
// With Claude: the numbers move first, then the scene is written around what is now true.
function sayTrue(D) { D.do?.(); fx(D.fx || {}); if (D.tr) trust(...D.tr); keep1(D); D.end?.(); U.app1 = D.app; return D.n + (D.tail ? ` (${D.tail})` : ''); }
// A no is only a no until you say otherwise.
A.gdany = (v, b) => {
  const [i, j] = v.split('.').map(Number), c = S.story[i], x = c?.x?.[j]; if (!x || x.k !== 'god' || x.done || U.busy) return; snap({ k: 'god', v: x.ops }); const r = gDo(x.ops); if (!r.ok.length) { U.snaps.pop(); return toast(r.no[0] || 'That did not work.'); } const z = S.story[i]?.x?.[j]; if (z) z.done = r.ok.join(' ').slice(0, 160); if (CN) cineClose(1); if (gdAfter(r)) return; save(); draw(1); gdDone(r);
};
// ---------- your words, echoed ----------
// When nothing written fits, the scene is at least about what you said.
const inf1 = t => { let s = t.trim().replace(/[.!…]+$/, '').replace(/^["“].*["”]$/, ''); if (!s || s.length > 130 || /[.!?;\n]/.test(s)) return ''; s = s.replace(/^(?:so|ok(?:ay)?|and|then|well|now|today|tonight|tomorrow)[, ]+/i, ''); const m = /^(?:i|we)(?:'m| am|'re| are)?\s+(?:just\s+|really\s+|finally\s+)?(?:want to|wanna|going to|gonna|decide to|decided to|would like to|'d like to|will|'ll|try to|need to|have to|should|might|plan to|love to)\s+(.+)$/i.exec(s) || /^(?:i'll|i'd like to|let'?s|let me|can i|time to|lets)\s+(.+)$/i.exec(s) || /^i\s+((?!am\b|was\b|have\b|had\b|feel\b|think\b|hate\b|love\b|like\b|know\b|just\b|don|can|never|always)[a-z]+(?<!ed)\s+.+)$/i.exec(s) || /^((?:go|take|make|play|buy|get|find|start|build|write|learn|teach|give|show|throw|open|run|climb|swim|eat|cook|bring|invite|ask|tell|visit|watch|paint|draw|sing|dance|ride|walk|plant|fix|hide|steal|celebrate|organi[sz]e|surprise|prank|challenge|sleep|read|clean|record|call|wear|train|practi[cs]e)\b.*)$/i.exec(s); if (!m) return ''; return m[1].replace(/\bmyself\b/gi, 'yourself').replace(/\bmy\b/gi, 'your').replace(/\bmine\b/gi, 'yours').replace(/\bme\b/g, 'you').replace(/\bi'm\b/gi, 'you are').replace(/\bi am\b/gi, 'you are').replace(/\bi\b/g, 'you').replace(/\bI\b/g, 'you').replace(/\bour\b/gi, 'your').replace(/^(\p{Lu})(?=\p{Ll})/u, x => x.toLowerCase()); };
const ECHO = [
  z => `[{f1}] "Say it again," says {f1}.
You want to ${z}.
[{f1}] "No, I heard you. I wanted to see if you'd be embarrassed."
You're not. So that's the day. It costs more than it should and it takes twice as long, and somewhere in the second half you notice that you haven't thought about football for three hours. That hasn't happened since August.
{F1} notices too. {F1s} doesn't say so. {F1s} just puts your phone in {f1p} own pocket and keeps walking.`,
  z => `You've learned this one the hard way. Announce a thing, and by lunch it's got a photographer.
So you just go and ${z}. No post, no driver, hood up. One guy looks at you, looks at what you're doing, and decides that it can't be you.
[Guy] "You know who you look like?" he says.
"I get that a lot," you say.
[Guy] "He's taller," he says.
It doesn't go great. It goes alright. On the way back you catch yourself in a shop window, grinning like an idiot.`,
  z => `[Mom] "You're going to ${z}," she says. You can hear her turning the television down. "And who's paying for that?"
You are. You've been paying for everything for a while now. Neither of you says it.
[Mom] "Then do it properly," she says. "Don't do it like you did your room."
So you do it properly. It takes all day. By the time you ring her back she's told four people, and in her version you did it better.`,
  z => `There's always somebody who tells him.
[{coach}] "I hear you're going to ${z}," says {coach}. He doesn't look up from the tablet.
You say yeah.
[{coach}] "Does it touch your sleep?"
No.
[{coach}] "Does it touch my Saturday?"
No.
[{coach}] "Then why are we talking?" he says.
You do it that same evening, and you're in bed by eleven. He's never going to ask you how it went. In the morning he asks you how it went.`,
  z => `There's no such thing as a private plan in a dressing room. Somebody's seen your phone.
[{pal}] "He wants to ${z}," {pal} tells everybody.
Twenty-five grown men turn round. Nobody believes you can do it. Nobody. Not even {kit}, and he likes you.
You do it that afternoon, out of pure spite. You wait till they're all in the ice baths and can't go anywhere. Then you walk in with the proof on your phone, and you go down the line, one face at a time.`,
  z => `[{f1}] "Why?" says {f1}. It isn't mean. {F1s} really wants to know.
You've got an answer, and it's a bad one. You want one thing this week that nobody's measuring. No heart rate. No marks out of ten.
[{f1}] "Okay," {f1s} says after a bit. "Get your coat."
It rains the whole time. You ${/^(?:go|take|make|get|have|do|see|visit|play|run|walk|drive|ride|swim|climb|eat|cook|buy|build|write|learn|read|sing|dance|sleep|fix|clean)\b/.test(z) ? z + ' anyway' : 'do it anyway'}. You're soaked, you're both starving, and {f1s} makes you pay for the taxi, the food, and {f1p} shoes.`
];
const NOECHO = /\b(kill|murder|rape|naked|nude|suicid\w*|bomb|gun|knife|stab|shoot (?:him|her|them|someone|somebody)|nazi|hitler|porn\w*|sex\w*|fuck\w*|cocaine|coke|heroin|meth|weed)\b/i;
function echoed(t) { const z = !NOT18.test(t) && !NOECHO.test(t) && inf1(t); return z ? fresh1('echo', ECHO)(z) : ''; }

// Somebody you write to who is not in your phone yet: the form opens with the name in it.
function newCon(n) { toast(`${n} is not in your phone yet. Say who it is, and you can write.`); A.app('newchat'); setTimeout(() => { const i = $('#nc-n'); if (i) i.value = n; }, 60); }
// ---------- questions and feelings ----------
// Without Claude: a real answer out of your career when you ask for one, and somebody who listens when you only say how it is.
function asked(t) {
  if (!/\?\s*$/.test(t) && !/^(?:what|who|when|where|how|which|do i|am i|is there|did|will i|are we)\b/i.test(t.trim())) return ''; const q = t.toLowerCase(), k = kn0(), p = pl0(), s = S.ss?.L || {}, D = '{dir}', D1 = depth(), rv = D1.riv, tb = S.tb?.[lgOf(S.club)], pos = tb && S.club in tb ? rank(tb).indexOf(S.club) + 1 : 0;
  if (/\bnumber\b|\bshirt\b/.test(q)) return `[${k}] "${S.p.num}," says ${k} without looking up. "I iron it four times a week. I see it when I shut my eyes."`;
  if (/\b(contract|earn|wages?|salary|paid)\b/.test(q)) return `[${D}] "${money(S.con.w * 1e3)} a week," says ${dr0()}. "Till ${S.con.to}. You're down as ${{ Prospect: 'a prospect', Rotation: 'rotation', Starter: 'a starter', Star: 'the star' }[S.con.role] || 'one of us'}." He shuts the folder. "Why? Who's been talking to you?"`;
  if (/\b(worth|value|price tag)\b/.test(q)) return `[${ch('agent') ? ag0() : D}] "Today? ${money(myValue() * 1e6)}," comes the answer, straight off. "Ask me again on Monday. It moves when you do."`;
  if (/\b(money|cash|rich|broke|afford|balance|bank)\b/.test(q)) return `You open the app. ${money(S.cash)}.\n[{f1}] "Is that a lot?" says {f1} over your shoulder. "Like, for one of you?"\nYou honestly don't know. That's the scary part.`;
  if (/\bold am i\b|\bmy age\b|\bbirthday\b/.test(q)) return `[Mom] "You're ${age()}," she says. "I was there. It took nineteen hours."${S.p.bd ? ` She lets that sit for a second. "${bdWords(S.p.bd)}. Write it down if you need to."` : ''}`;
  if (/\b(next (?:game|match|opponent)|who do (?:we|i) play|when do (?:we|i) play|when.{0,12}(?:game|match))\b/.test(q)) { const f = U.pf || (S.ps ? psFixtures(1)[0]?.f : null) || nextFixtures(1)[0]?.f, me = f && (f.nat ? S.p.nat : S.club), op = f && (f.h === me ? f.a : f.h); return op ? `[${co0()}] "${cap1(tname(op))}," says ${co0()}. "${f.neu ? 'Neutral ground' : f.h === me ? 'At home' : 'Away'}. It's been on the board since Monday."\nHe waits.\n[${co0()}] "You did look at the board," he says.` : `[${k}] "Nothing on the sheet," says ${k}. "Move things along and there will be."`; }
  if (/\b(start(?:ing)?|line-?up|ahead of me|compet\w+|my place|bench(?:ed)?|playing)\b/.test(q) && rv) { const d = ovr() - rv.o; return `[${k}] "You or ${sn(rv.n)}," says ${k}. He's hanging the shirts, and he shows you: two pegs, side by side. "${d >= 2 ? 'If I had to iron one, I\'d iron yours' : d >= -1 ? 'I iron both. That\'s all I\'m saying' : 'His gets hung first. You\'ve seen it. I\'m sorry'}."`; }
  if (/\b(table|points|position|top of|first place|relegat\w*|title race)\b/.test(q) && pos) return `[{pal2}] "${ord(pos)}, ${tb[S.club][6]} points," says {pal2}. He doesn't have to look it up. ${pos <= 3 ? '"Don\'t say it out loud," he says. "Nobody says it out loud till April."' : pos <= 8 ? '"It\'s not bad," he says. "I\'m so sick of *not bad*."' : '"I\'ve stopped opening the app at night," he says.'}`;
  if (/\b(goals?|assists?|stats|how many)\b/.test(q)) return `[Analyst] "League this season: ${s.ap || 0} game${s.ap === 1 ? '' : 's'}, ${s.g || 0} goal${s.g === 1 ? '' : 's'}, ${s.a || 0} assist${s.a === 1 ? '' : 's'}," he says. "Career: ${S.tot.g} and ${S.tot.a}." He keeps scrolling. "I can also tell you how many times you walked. Do you want how many times you walked?"`;
  if (/\b(goat|greatest|legend|best ever)\b/.test(q)) return `[{f1}] "Not yet," says {f1}. {F1s}'s got a list. {F1s}'s had it on {f1p} phone since you were both kids.\n[{f1}] "${ladder().replace(/\.$/, '')}," {f1s} reads. "I update it when you're asleep."`;
  if (/\b(coach|gaffer|manager|boss)\b/.test(q)) { const r = S.rel.mgr; return `[${k}] "Him?" says ${k}. He looks at the door first. "${r > 72 ? 'He stops people in the corridor to talk about you. He\'d kill me for saying it.' : r > 54 ? 'He asked if you\'d gone home yet. You hadn\'t. He liked that.' : r > 40 ? 'He hasn\'t decided. He watches you when you think he\'s watching somebody else.' : 'He\'s taken your magnet off the board. I found it in the bin. I put it back.'}"`; }
  if (/\bwho am i\b|\bmy name\b/.test(q)) return `You look in the mirror over the sinks. ${S.p.n}.${S.nick ? ` ${S.nick}, to people who've never met you.` : ''} Number ${S.p.num}. Rated ${ovr()}.\nThere's toothpaste on your chin. Nobody told you.`;
  return `[{f1}] "You're asking *me*?" says {f1}.\n{F1s} thinks about it anyway. You can see {f1o} going round the houses with it.\n[{f1}] "I don't know," {f1s} says in the end. "I swear to God, I don't know. But whatever it is, I'm coming."`;
}
const FEEL = [
  [/\b(homesick|miss (?:home|my|them|him|her|the)|lonely|alone|far from)\b/i, { mor: 5 }, () => `You haven't told anybody. You thought you were hiding it.
There's a plate on your peg when you come out of the shower, with foil over it.
[{kit}] "Wife made too much," says {kit}. He says it to the socks.
It isn't home food. It's somebody else's home food. You eat the whole thing standing up in a towel, and he folds stuff that's already folded until you've finished.
[{kit}] "Thursdays," he says. "She always makes too much on Thursdays."`, () => `It's worst around six, when the lights come on in everybody else's kitchen.
You ring home and nobody picks up. You ring again. Then you get a video, four minutes long, no words. It's the street. Somebody's just walked down it with a phone held out, all the way, past the shop, past the wall, up to your door. The dog next door goes mental. It goes mental every time.
You watch it three times. You know every crack.`],
  [/\b(angry|furious|pissed|fed up|sick of|hate)\b/i, { mor: 3, team: -1 }, () => `You kick the bin. It's a metal one. It's bolted down.
[{pal2}] "Broken?" says {pal2} without looking up from his phone.
You wiggle it. It isn't broken.
[{pal2}] "I did mine on that one," he says. "Same bin. Two seasons ago." He shows you the toe. It's not a nice toe. "They should put our names on it."
It still hurts like hell. You're both laughing, though. You don't even remember what it was about till you're in the car.`],
  [/\b(sad|depress\w*|cry|crying|down|empty|lost|broken|hurts?|heartbroken|tired of|exhausted|burn(?:ed|t) out|hopeless|give up)\b/i, { mor: 6, fit: 2 }, () => `You get as far as your car. You sit in it, with the engine off, and it comes, the ugly kind, with noise.
There's a knock on the window. It's {kit}, with a bag of dirty shirts over his shoulder.
He doesn't ask. He gets in on the other side, with the bag on his knees, and he looks straight ahead at the wall, and so do you.
[{kit}] "There's a woman the club's got," he says after a long time. "Second floor. No sign on the door. Half of that dressing room's been." He opens the door. "I've been," he says.`, () => `[Mom] "Start from the beginning," she says. "I've turned the stove off."
So you start from the beginning. It takes an hour and ten minutes. She doesn't tell you it'll pass. She doesn't say you've got everything you ever wanted. You keep waiting for her to say it, and she never does.
[Mom] "Tell one more person," she says at the end. "Somebody over there. Somebody with a face. Promise me that, and I'll let you go."
You promise her. You've got somebody in mind, and that surprises you.`],
  [/\b(nervous|scared|afraid|anxious|worried|pressure|fear|panic\w*|stress\w*)\b/i, { mor: 4 }, () => `You're in the last toilet on the left with your hands between your knees. You've got nothing left to throw up.
Somebody comes in and takes the one next to you. You know the boots.
[{pal}] "Every week," says {pal} through the wall, when he's finished. "Eleven years. The physio's got a sick note for it."
"Does it help?"
[{pal}] "No," he says. He flushes. "But the day it doesn't come, I'm retiring." You hear the tap. "Come on. It stops when you see the grass."
It stops when you see the grass.`],
  [/\b(happy|blessed|grateful|excited|proud|amazing|best day|love this|on top|hyped|ready)\b/i, { mor: 4, team: 1 }, () => `[{f1}] "What's wrong with your face?" says {f1}.
Nothing's wrong with your face. You're just happy. You'd forgotten which muscles it was.
[{f1}] "It's *creepy*," {f1s} says. "Keep it in the house."
You can't keep it in the house. You tip a guy fifty for a coffee. You let four cars in. You sing at a red light with the window down, badly, and the whole bus stop sees it, and you don't give a single fuck.`],
  [/\b(sorry|apologi[sz]e|my fault|i messed up|regret)\b/i, { team: 3, mor: 2, mgr: 1 }, () => `You stand up in the middle of the room to say it. The floor's wet and half of them have only got one sock on.
[${first()}] "That was on me."
You'd planned more. That's all that comes out.
Nobody says anything. {pal} pulls his sock up, all the way, slowly.
[{pal}] "Yeah," he says. "It was."
Then he throws you your boots. And that's it. That's the whole thing. You'd been sick about it for two days.`],
  [/\b(jealous|envy|why him|not fair|unfair|deserve)\b/i, { mor: 2, aura: 1 }, () => `You watch his clip nine times. He's twenty, and he's got your car in white.
[{f1}] "You're better than him," says {f1}.
"I know I'm better than him."
[{f1}] "So why's he up there and you're down here with me?"
There's an answer to that, and it's not luck, and you both know it. He runs back. You watch it again, and this time you don't look at the goal. You look at the forty metres before it.`],
  [/\b(bored|nothing to do|boring|same thing)\b/i, { mor: 2, fit: 2 }, () => `People don't believe you about this bit. You work four hours a day. Then it's one in the afternoon, and there's nobody to ring, because everybody you know's got a *job*.
You count the lights in the hallway. There's eleven. You watch a man on the next roof fix an aerial, and when he gets it you nearly clap.
[{f1}] "I finish at six," says {f1} on the phone. There's a forklift going behind {f1o}. "Hang on till six."
You hang on till six.`],
  [/\b(think\w*|thought|wonder\w*|remember\w*|dream\w*|realis\w*|realiz\w*|feel\w*|believe)\b/i, { mor: 3 }, () => `There's a wall behind the car park with nothing in front of it. No view, no Wi-Fi. That's why you go.
{kit}'s there already, with a flask and a cigarette he's not supposed to have.
You say some of it out loud. You don't look at him while you're doing it.
[{kit}] "You know who used to sit there?" he says when you've stopped. He tells you a name. It's a big one. It's on the *stand*. "Every Tuesday. Same face as yours."
"What did you tell him?"
[{kit}] "Nothing," {kit} says. "I gave him half my sandwich."`]
];
const HEAR = [
  () => `You say it out loud. It's out now.
[{f1}] "Okay," says {f1}. {F1s} looks at you a bit longer than usual.
You wait for the joke. There's always a joke.
There's no joke.
[{f1}] "I knew that," {f1s} says. "I've known that for like two years. I was waiting for you."`,
  () => `[${co0()}] "Say that again," says ${co0()}. He's behind you. You don't know how long he's been behind you.
You say it again. It sounds truer the second time, or it sounds stupider, you can't tell.
He nods, very slowly, and he writes something down. He doesn't show you. You see him that night through the window, with the light on, looking at it.`,
  () => `You type it, and you read it, and you delete it. You type it again and send it to {f1} before you can stop your thumb.
Three dots. They go away. Three dots.
[{f1}] "come downstairs," it says.
You look out of the window. {F1s}'s across the street, sitting on the hood of {f1p} car in the rain, with two coffees.
{F1s} was already on {f1p} way. {F1s}'d been on {f1p} way for an hour.`,
  () => `It goes quiet after you've said it. Somebody's fork stops.
[Mom] "Well," she says.
That's all. She gets up and gets the good glasses down, the ones for funerals and Christmas, and she wipes them one by one with the end of her shirt.
[Mom] "I don't know if that's good or bad," she says. "But it's not a mug kind of thing, is it?"`
];
const felt = t => { const f = FEEL.find(x => x[0].test(t)); return f ? { fx: f[1], t: fresh1('fe' + FEEL.indexOf(f), f.slice(2))() } : null; };
