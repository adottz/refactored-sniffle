// Road to GOAT: where you live. You choose it, at any age, alone or with your people. Nobody moves you unless you say so.
// key: [name, "you live …", picture, rent a week in an average city (0 = the club or your family pays), one line, what it counts as in older scenes]
const HMT = {
  mom: ['With your mom', 'with your mom', 'tenem', 0, 'Free. Food, questions, and somebody who hears you come in', 'mom'],
  host: ['A room with a family', 'in a rented room in a family home', 'kitchen', 0, 'The club pays. House rules, home cooking', 'host'],
  digs: ['The club residence', 'in the club residence', 'bedroom', 0, 'The club pays. Shared bathrooms, a curfew, everybody your age', 'digs'],
  hotel: ['A hotel', 'in a hotel', 'hotel', 1100, 'No lease, no neighbours, no kitchen. Fine for a week, bad for a year', 'flat'],
  shared: ['A room in a shared flat', 'in a shared flat', 'studiof', 190, 'Three strangers, one fridge, your name on a shelf', 'flat'],
  studio: ['A studio', 'in a studio', 'studiof', 340, 'One room, one key, all yours', 'flat'],
  flat: ['An apartment', 'in your own apartment', 'bedroom', 640, 'Two bedrooms. The second one never stays empty', 'flat'],
  condo: ['A condo', 'in your own condo', 'condo', 1300, 'High floor, doorman, garage, gym downstairs', 'flat'],
  loft: ['A loft', 'in a loft', 'townh', 1650, 'Brick, big windows, room for a table and a bad idea', 'flat'],
  town: ['A townhouse', 'in a townhouse', 'townh', 2600, 'Four floors, your own front door, space for your people', 'house'],
  house: ['A house', 'in your own house', 'villa', 3300, 'Garden, driveway, a wall photographers can climb', 'house'],
  pent: ['A penthouse', 'in a penthouse', 'pent', 6200, 'The whole top floor. People will know', 'flat'],
  villa: ['A villa with a pool', 'in a villa with a pool', 'villa2', 9000, 'Gated street. Your neighbours have lawyers', 'house']
};
const HMK = Object.keys(HMT), CTX = { lon: 1.6, nyc: 1.6, mia: 1.35, lax: 1.5, par: 1.45, ams: 1.25, mil: 1.2, bar: 1.2, mad: 1.15, ryd: 1.1, syd: 1.3, tok: 1.2, ber: 1.1, rom: 1.1, lis: 1.05, rio: .7, bue: .55, ist: .6, mex: .75 }, cityF = () => CTX[homeOf(CT())?.to] || (/premier/i.test(DATA.leagues[lgOf(S.club)]?.n || '') ? 1.1 : .85);
const homeK = () => HMT[LV().home] ? LV().home : 'flat', homeH = () => HMT[homeK()][5], homeN = (k = homeK()) => V(HMT[k][0]), homeW = (k = homeK()) => V(HMT[k][1]), homeBG = (k = homeK()) => HMT[k][2];
const rentOf = k => Math.round(HMT[k][3] * cityF() / 10) * 10, buyOf = k => Math.round(rentOf(k) * 1100 / 1e4) * 1e4, owned = k => (S.homes || []).find(h => h.k === k && h.c === CT());
// What it costs you every week: rent, or upkeep when it is yours.
const homeCost = () => { const k = homeK(); return !rentOf(k) ? 0 : owned(k) ? Math.round(rentOf(k) * .12) : rentOf(k); };
// Exact while it is small, short when it is big.
const eur = n => n < 1e4 ? money(1e6).replace(/[\d.,]+\s?[a-z]*/i, Math.round(n).toLocaleString('en-GB')) : money(n);
const withL = () => (S.lv?.with || []).map(ch).filter(Boolean), withW = () => { const l = withL().map(c => c.n.split(' ')[0]); return l.length ? 'with ' + listy(l) : 'on your own'; };
const LIVEIN = new Proxy({}, { get: (_, k) => HMT[k] ? homeW(k) + (withL().length && k !== 'mom' ? ', ' + withW() : '') : undefined });
// Moves you. with: ids of who comes along. Buying needs the money, renting needs a month up front.
function moveHome(k, o = {}) {
  const L = LV(), was = homeK(), own = owned(k), c = own || o.free ? 0 : o.buy ? buyOf(k) : rentOf(k) * 4; if (!HMT[k]) return { err: 'No such place.' }; if (S.cash < c && !o.force) return { err: `${o.buy ? 'It costs' : 'They want a month up front:'} ${eur(c)}. You have ${eur(S.cash)}.`, c };
  if (o.buy && !own) (S.homes = S.homes || []).push({ k, c: CT(), v: c, y: S.y }); L.home = k; L.with = k === 'mom' ? ['mom'] : (o.with || []).filter(id => ch(id)).slice(0, 4); if (o.with?.includes('mom') || k === 'mom') L.mm = 1; L.pl.home = 0; delete L.on.home; L.since = dayN(); S.flat = 1; const w = homeW(k), f = `You live ${w}${L.with.length && k !== 'mom' ? ', ' + withW() : ''}${o.buy ? ', and you own it' : ''}`; S.mem = S.mem.filter(m => !/^You (?:live|moved|rent a room|still live)/.test(m) && !/moved in with you for the first months/.test(m)); fact(f); if (k !== was && !S.ps?.k) onHome(k, o);
  return { c, was, w, sign: !adult() && k !== 'mom' && !['host', 'digs'].includes(k) };
}
const HOMQ = [['villa', /\b(villa|mansion|estate)\b/i], ['pent', /\bpent ?house\b/i], ['town', /\b(town ?house|brownstone|row ?house)\b/i], ['condo', /\bcondo(?:minium)?\b/i], ['loft', /\bloft\b/i], ['studio', /\bstudio (?:flat|apartment)?\b(?! session| time| tonight)/i], ['shared', /\b(room ?mates?|flat ?mates?|shared (?:flat|apartment|house)|share a (?:flat|place|house))\b/i], ['hotel', /\bhotel\b/i], ['digs', /\b(residence|dorms?|academy (?:house|housing)|digs|club housing)\b/i], ['host', /\b(host family|rent(?:ed)? a room|a room with (?:a|the) family)\b/i], ['house', /\b(house|crib with a yard)\b/i], ['flat', /\b(flat|apartment|own place|place of my own|crib|spot of my own|my own spot|somewhere (?:else|to live))\b/i]];
const homeIn = t => HOMQ.find(([, r]) => r.test(t))?.[0];
// Who is meant to move in with you: names, "my friends", "mom".
const homeWho = t => { const l = []; if (/\b(?:with|and|bring|for) (?:my )?(?:mom|mum|mother|mama|mami)\b/i.test(t)) l.push('mom'); if (/\b(?:my|the) (?:boys|friends|crew|guys|homies|people|whole crew|bros)\b/i.test(t)) crewL().forEach(c => l.push(c.id)); if (/\b(?:my )?(?:girlfriend|boyfriend|girl|wife|husband|partner)\b/i.test(t) && ch('love')) l.push('love'); const w = nzz(t).split(/[^\p{L}]+/u); S.chat.forEach(c => { if (!c.grp && !isRealC(c) && c.id !== 'agent' && w.includes(nzz(c.n.split(' ')[0]))) l.push(c.id); }); return [...new Set(l)].slice(0, 4); };

// ---------- moving day ----------
const pl2 = l => l.length > 1;
function moveT(k, r, o = {}) {
  const l = withL(), cr = l.filter(c => crewL().includes(c)), who = cr[0] || crewL()[0], W = who?.n.split(' ')[0], mm = l.some(c => c.id === 'mom') || k === 'mom', sg = r.sign ? `You're ${age()}, so the lease needs an adult. Your mom signs it on the hood of a car, reads every line out loud first, and makes them cross one out.\n` : '';
  if (k === 'mom') return `${sg}Your bag goes back in the same room. Same bed, same stain on the ceiling. Your mom doesn't say she's happy. She just makes enough food for six.\n[Mom] "You pay the light bill," she says. "You're rich now. Pay the light bill."`;
  if (k === 'hotel') return `The guy at the desk pretends he doesn't know who you are, and does it badly. Eleventh floor. Same picture on the wall as every other room.\nYou live out of the suitcase. Somebody folds your clothes when you're out, and by the third night that starts to feel weird.`;
  if (k === 'digs' || k === 'host') return `They're glad to have you. There's a list of rules taped to the inside of the door. You read it once and take a picture of it, so nobody can say you didn't.\nThe walls are thin. By midnight you know who snores.`;
  const big = /villa|pent|town|house/.test(k), a = sg + ({ condo: `Twenty-second floor. The doorman already has your name on a list. The windows go from the floor to the ceiling, and the whole city's just sitting there like it's waiting for you to say something.`, pent: `The elevator needs a key and opens straight into the living room. There's a bathroom you find on day two.`, villa: `The gate takes eleven seconds to open. You know because you stand there and count. There's a pool, a second kitchen, and a room nobody can explain.`, house: `There's a driveway. You've never had a driveway. You stand in it for a minute with the keys in your hand.`, town: `Four floors and your own front door on a street with trees. The neighbour comes out, looks at the car, looks at you, and goes back in.`, loft: `Brick walls, pipes on the ceiling, windows as tall as a bus. It used to be a factory. It still smells a little like one when it rains.`, studio: `One room. The bed's in the kitchen or the kitchen's in the bedroom, depending on how you look at it. The lock works. It's yours.`, shared: `Three strangers and a rota for the bins. One of them recognises you in the hallway in his boxers and has no idea what to do with his hands.`, flat: `Third floor, two bedrooms, a balcony that fits one chair. The last people left a hanger and a phone charger.` }[k] || '');
  const b = who && cr.length ? (pl2(cr) ? `\n[${W}] "Bigger room's mine," says ${W}.\n[${cr[1].n.split(' ')[0]}] "Based on what?"\n[${W}] "Based on I'm already in it."\nThere's a mattress on its side in the hallway and nobody's asked you. It's the best noise you've heard in weeks.` : `\n[${W}] ${big ? `"Bro. The shower has a bench in it," ${W} says. "Who the fuck sits down in the shower?"` : `"Where's my room?" says ${W}, already in it.`}\nBy ten at night there's one couch, one TV on the floor, and an argument about whose turn it is to buy toilet paper.`) : mm ? `\n[Mom] "Who cleaned this kitchen? Nobody cleaned this kitchen," she says, and rolls up her sleeves.` : `\nYou eat noodles standing up, out of the pan. When you say something out loud, just to hear it, it comes back off the walls. You'll have to get used to that part.`; return a + b;
}
function doMove(k, o = {}) { const r = moveHome(k, o); if (r.err) return r; const c = r.c; tell(`${o.said ? spoken(o.said) : ''}${moveT(k, r, o)}`, o.w || 'Moving day', null, { bg: homeBG(k), shot: homeBG(k), fx: fx({ cash: -c, mor: 5 }), why: o.buy ? 'You own it' : 'Your own choice', x: withL().filter(c => c.id !== 'mom').slice(0, 1).map(c => ({ k: 'who', id: c.id })) }); return r; }

// ---------- the page ----------
const homeCard = (k, on) => { const o = owned(k), b = buyOf(k), r = rentOf(k); return `<button class="hm1${on ? ' on' : ''}" data-a="hm" data-v="${k}">${px(HMT[k][2])}<span><b>${esc(homeN(k))}</b><em>${esc(HMT[k][4])}</em><small>${on ? 'You live here' : o ? 'Yours' : r ? `${eur(r)} a week${k === 'hotel' || k === 'shared' ? '' : `, or buy for ${money(b)}`}` : 'Free'}</small></span></button>`; };
A.homes = keep => {
  const k = homeK(), oth = (S.homes || []).filter(h => !(h.k === k && h.c === CT())), c = homeCost(), l = crewL().concat(S.chat.filter(x => ['mom', 'love'].includes(x.id))), W = LV().with || [];
  sheet('Where you live', `<div class="hmt">${px(homeBG())}<div><b>${esc(homeN())}</b><span>${esc(cap1(withW()))}. ${CT()}. ${c ? `${eur(c)} a week${owned(k) ? ', and it is yours' : ''}` : 'Costs you nothing'}</span></div></div>
${k === 'mom' ? '' : `<h3 class="cr-h">Who lives with you</h3><div class="pk">${l.map(x => `<button data-a="hmw" data-v="${esc(x.id)}" aria-pressed="${W.includes(x.id)}">${esc(x.id === 'mom' ? 'Mom' : x.n.split(' ')[0])}</button>`).join('')}</div>`}
<h3 class="cr-h">Move somewhere else</h3><p class="mut sm">Any place, any time. ${adult() ? '' : `You're ${age()}, so your mom signs the lease for you. `}Or just type it into the story: "I get a condo downtown with my friends".</p><div class="hml">${HMK.filter(x => x !== k).map(x => homeCard(x)).join('')}</div>${oth.length ? `<h3 class="cr-h">Also yours</h3>${oth.map(h => `<div class="li"><div class="grow"><b>${esc(homeN(h.k))}</b><p>${esc(h.c)}. Worth ${money(h.v)}</p></div><button class="btn alt" data-a="hmsell" data-v="${S.homes.indexOf(h)}">Sell</button></div>`).join('')}` : ''}`, keep);
};
Object.assign(A, {
  hm: k => { const r = rentOf(k), b = buyOf(k), o = owned(k), c = [...crewL(), ...S.chat.filter(x => ['mom', 'love'].includes(x.id))]; U.hm = U.hm?.k === k ? U.hm : { k, w: (LV().with || []).slice() }; sheet(homeN(k), `<div class="hmt big">${px(HMT[k][2])}<div><b>${esc(homeN(k))}</b><span>${esc(HMT[k][4])}</span></div></div>${k === 'mom' ? '' : `<h3 class="cr-h">Who comes with you?</h3><div class="pk">${c.map(x => `<button data-a="hmp" data-v="${esc(x.id)}" aria-pressed="${U.hm.w.includes(x.id)}">${esc(x.id === 'mom' ? 'Mom' : x.n.split(' ')[0])}</button>`).join('')}</div>`}<div class="stack" style="margin-top:16px"><button class="btn wide" data-a="hmgo" data-v="${k}">${o || !r ? 'Move in' : `Rent it, ${eur(r)} a week`}</button>${!o && r && !/hotel|shared/.test(k) ? `<button class="btn alt wide" data-a="hmgo" data-v="${k}|1">Buy it, ${money(b)}</button>` : ''}<button class="lnk" data-a="homes">Back</button></div><p class="mut sm">You have ${money(S.cash)}.${o || !r ? '' : ' Renting takes four weeks up front.'}${gOn() ? ' God mode is on, so money is not a problem.' : ''}</p>`); },
  hmp: v => { const w = U.hm.w; U.hm.w = w.includes(v) ? w.filter(x => x !== v) : w.concat(v).slice(-4); A.hm(U.hm.k); },
  hmgo: v => { const [k, b] = v.split('|'); if (U.busy) return; snap(); const g = gOn(), r = doMove(k, { buy: +b || 0, with: U.hm?.w || [], force: g, free: g }); if (r.err) return toast(r.err); shut(); U.hm = 0; save(); draw(1); },
  hmw: v => { const L = LV(), w = L.with || [], on = w.includes(v), c = ch(v); if (!c) return; L.with = on ? w.filter(x => x !== v) : w.concat(v).slice(-4); fact(on ? `${c.n.split(' ')[0]} moved out of your place` : `${c.n.split(' ')[0]} lives with you now`); if (!on) msg(v, v === 'mom' ? 'I bring my own pillow. And the good pot.' : 'wait. serious?? packing right now'); save(); draw(); A.homes(1); },
  hmsell: i => { const h = S.homes?.[+i]; if (!h) return; const v = Math.round(h.v * (1 + (S.y - h.y) * .03)); S.homes.splice(+i, 1); fx({ cash: v }); toast(`Sold for ${money(v)}.`); save(); draw(); A.homes(1); }
});
// A new city: the club puts you in a hotel for the first nights, and then you say where you want to live.
SCN('hm_pick', { n: 'Where do you want to live?', who: '', bg: 'hotel', w: 'A hotel room in {city}', lab: 'A new city' }, () => `The club's put you in a hotel by the ring road. It's clean, it's quiet, and there's a card on the pillow with your name spelled wrong.

The woman from player care calls at nine.

[Player care] "So, where do we put you?" she says. "Tell me what you want and I find it. Nobody's going to put you somewhere you don't want to be."`, [
  ['"A condo. High up, with a doorman"', { mor: 5 }, 0, () => moveT('condo', { sign: !adult() }), { do: () => moveHome('condo', { force: 1, free: 1, with: (LV().with || []).filter(x => x !== 'mom') }), bg: 'condo', why: 'You picked it yourself' }],
  ['"A normal apartment near the training ground"', { mor: 3, mgr: 1 }, 0, () => moveT('flat', { sign: !adult() }), { do: () => moveHome('flat', { force: 1, free: 1, with: (LV().with || []).filter(x => x !== 'mom') }), bg: 'bedroom', why: 'You picked it yourself' }],
  ['"A house. My people are coming with me"', { mor: 7 }, 0, () => moveT('house', { sign: !adult() }), { do: () => moveHome('house', { force: 1, free: 1, with: crewL().map(c => c.id) }), bg: 'villa', why: 'Your people under one roof' }],
  ['"The hotel is fine for now"', { mor: -1 }, 0, `She writes something down.

[Player care] "They all say that," she says. "Then it's March and they're crying about a minibar bill. Call me when you've had enough."`, { why: 'No lease, no roots' }]
]);
