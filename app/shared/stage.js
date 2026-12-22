/* ================= Stage (Dec 22, 2026): the real chance, jerseys, the arena front page, tonight's show, you vs the model, the slip builder,
   the in-game check, every book's number, your guys (shared by the NBA and NFL apps). Each page defines STG before this block:
   {sport, key, big: the headline stat, jc: jersey colors, shirt: "tank" | "sleeves", links: [[label, url]], now: "tip" | "kickoff"}. ================= */
const sdOf = pmf => { const t = pmf.reduce((a, b) => a + b, 0) || 1, m = meanOf(pmf); return Math.sqrt(pmf.reduce((a, v, k) => a + v * (k - m) ** 2, 0) / t) || 1; };
function rawAt(pmf, line, ab) {   // the model alone: chance of the over on the part that isn't a push
  let o = 0, u = 0; for (let k = 0; k < pmf.length; k++) { if (k > line) o += pmf[k]; else if (k < line) u += pmf[k]; }
  if (!(o + u)) return null; const p = o / (o + u);
  return ab && p > 0 && p < 1 ? sigm(ab[0] * logit(p) + ab[1]) : p;
}
function tilt(pmf, ab, shift) {   // calibrate, then move every "over" by the same log-odds; what comes out is a plain distribution
  const tot = pmf.reduce((a, b) => a + b, 0) || 1, T = []; let c = tot;
  for (let k = 0; k < pmf.length; k++) { let s = c / tot; if (k && s > 0 && s < 1) s = sigm((ab ? ab[0] * logit(s) + ab[1] : logit(s)) + shift); T.push(k ? s : 1); c -= pmf[k]; }
  return pmf.map((_, k) => Math.max(0, T[k] - (T[k + 1] ?? 0)) * 1e4);
}
function anchorPlayers() {   // every player's simulated games moved onto the books-led number at his posted line, so each screen shows one honest chance
  if (!PL || PL.anchored) return; PL.anchored = true;
  const by = {}; (D.nba.props || []).forEach(r => { if (r.pid != null && r.blend != null && r.market != null) (by[r.pid] = by[r.pid] || {})[r.stat] = r; });
  Object.values(PL.nba || {}).forEach(p => {
    const R = by[p.pid] || {}, gl = PL.calib || {}, cal = k => (p.calib || {})[k] || gl[k] || null, sh = {}, sd = {}, raw = p.dist || {};
    Object.keys(raw).forEach(k => { sd[k] = sdOf(raw[k]); });
    Object.entries(R).forEach(([k, r]) => { const q = raw[k] ? rawAt(raw[k], r.line, cal(k)) : null; if (q != null) sh[k] = {m: lgc(r.blend) - lgc(q), b: lgc(r.market) - lgc(q)}; });
    Object.entries(typeof COMBO !== "undefined" ? COMBO : {}).forEach(([k, parts]) => { const has = parts.filter(x => sh[x]); if (!raw[k] || sh[k] || !has.length) return;
      const f = w => has.reduce((a, x) => a + sh[x][w] * sd[x], 0) / sd[k]; sh[k] = {m: f("m"), b: f("b"), est: true}; });
    p.raw = raw; p.shift = sh; p.calOf = cal; p.dist = {};
    Object.keys(raw).forEach(k => { p.dist[k] = tilt(raw[k], cal(k), (sh[k] || {m: 0}).m); });
  });
  PL.calib = null;
}
function booksAt(P, stat, line, sd) {   // the books' chance at any number: {p, how: "posted" | "ladder" | "worked out"}
  const r = P && postedFor(P.name, stat); if (!r || r.market == null) return null;
  let p = null, how = "";
  if (+r.line === +line) { p = r.market; how = "posted"; }
  else { const L = (r.ladder || []).find(x => +x[0] === +line);
    if (L) { p = L[1]; how = "ladder"; }
    else if (P.raw && P.raw[stat] && P.shift && P.shift[stat]) { const q = rawAt(P.raw[stat], +line, P.calOf(stat)); if (q != null) { p = sigm(lgc(q) + P.shift[stat].b); how = "worked out"; } } }
  return p == null ? null : {p: sd === "under" ? 1 - p : p, how};
}

const boardOld = () => typeof isOld === "function" ? isOld() : false;   // the NBA board on screen is an earlier night's (football boards run by the week)
const dayWord = () => typeof onDay === "function" ? onDay() : "this week";

/* ---------------- jerseys ---------------- */
let JN = 0;
const lastName = n => { const w = String(n || "").split(" ").filter(x => !/^(Jr\.?|Sr\.?|II|III|IV)$/.test(x)); return w.length > 2 && /^(da|de|van|von|st\.|del|le|la)$/i.test(w[1]) ? w.slice(1).join(" ") : w[w.length - 1] || ""; };
const jnum = nm => { const r = propsOf(nm)[0], P = r && playerOf(r); return P && P.no != null ? P.no : ""; };
function jersey(team, no, name, w, o) {   // a jersey in the team's colors: his number and name; o.gray for a pass
  const c = (STG.jc || {})[team] || [TC[team] || "#333", "#fff"], id = "j" + (++JN), base = o && o.gray ? "#6b645c" : c[0], trim = o && o.gray ? "#a39b91" : c[1], nm = lastName(name).toUpperCase(), n = String(no ?? "");
  const tank = STG.shirt !== "sleeves", fs = nm.length > 12 ? 13 : nm.length > 9 ? 16 : 19.5;
  const body = tank ? "M58 10C57 42 47 66 24 80L26 212Q100 224 174 212L176 80C153 66 143 42 142 10L118 10C117 42 83 42 82 10Z"
    : "M62 14L32 28 4 78 38 98 46 88 46 212Q100 224 154 212L154 88 162 98 196 78 168 28 138 14C126 34 74 34 62 14Z";
  const lines = tank ? `<path d="M82 10C83 42 117 42 118 10M58 10C57 42 47 66 24 80M142 10C143 42 153 66 176 80"/><path d="M26 206Q100 218 174 206" stroke-width="5"/>`
    : `<path d="M62 14C74 34 126 34 138 14"/><path d="M10 68L43 87M157 87L190 68" stroke-width="9"/><path d="M46 206Q100 218 154 206" stroke-width="5"/>`;
  return `<svg class="jy" viewBox="0 0 200 226" width="${w}" height="${Math.round(w * 1.13)}" role="img" aria-label="${esc(name)}${n ? ", number " + esc(n) : ""}">
    <defs><linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></linearGradient><path id="${id}a" d="M${tank ? "38 88Q100 72 162 88" : "50 74Q100 60 150 74"}"/><clipPath id="${id}c"><path d="${body}"/></clipPath></defs>
    <path d="${body}" fill="${base}"/><g clip-path="url(#${id}c)">${tank ? `<path d="M24 80h15l4 140H24zM176 80h-15l-4 140h19z" fill="${trim}" opacity=".9"/>` : ""}<path d="M70 120q8 50-4 100M128 110q-6 60 6 110" fill="none" stroke="#000" stroke-opacity=".13" stroke-width="7"/></g>
    <g fill="none" stroke="${trim}" stroke-width="7" clip-path="url(#${id}c)">${lines}</g><path d="${body}" fill="url(#${id}s)"/>
    <text font-family="Graduate, Barlow Condensed, Arial Narrow, sans-serif" font-size="${fs}" font-weight="700" fill="#fff" text-anchor="middle" letter-spacing="${nm.length > 10 ? 0 : 1}"><textPath href="#${id}a" startOffset="50%">${esc(nm)}</textPath></text>
    <text x="100" y="${tank ? 172 : 170}" font-family="Graduate, Barlow Condensed, Arial Narrow, sans-serif" font-size="${n.length > 1 ? 82 : 92}" font-weight="700" fill="#fff" stroke="${trim === "#fff" ? "rgba(0,0,0,.35)" : trim}" stroke-width="5" paint-order="stroke" text-anchor="middle">${esc(n)}</text></svg>`;
}

/* ---------------- tonight's calls, best first ---------------- */
const isYes = r => side(r).yes;
const isPaused = r => { const s = side(r); return !s.yes && s.pk != null && s.pk >= BOTH_AT - 1e-9 && s.pm >= BOTH_AT - 1e-9 && !!pausedKind(r.stat, s.over ? "over" : "under"); };   // it met the rule, but this kind of call keeps losing
function callRows() {   // the YES calls by real chance, not started ones first; with none, the closest
  const P = (D.nba.props || []).filter(r => r.blend != null && r.stat !== "atd"), live = P.filter(isLive), X = live.length ? live : P, by = (a, b) => side(b).pb - side(a).pb;
  const Y = X.filter(isYes).sort(by);
  return Y.length ? {yes: true, n: Y.length, L: Y, started: !live.length} : {yes: false, n: 0, L: X.filter(r => side(r).agree).sort(by).slice(0, 8), started: !live.length && P.length > 0};
}
const shortCall = r => { const s = side(r); return r.stat === "atd" ? "to score" : `${s.word} ${num(r.line)} ${(SHORT[r.stat] || r.stat).toLowerCase()}`; };
const callTxt = r => { const s = side(r); return `${s.word} ${num(r.line)} ${STAT[r.stat] || r.stat}`; };

/* ---------------- your guys, your book (kept in the app's database, with a copy on this device) ---------------- */
const ME = {guys: [], book: "", v: 0};
try { Object.assign(ME, JSON.parse(localStorage.getItem(STG.key + "-me") || "{}")); } catch (e) {}
function saveMe() { ME.v = Date.now(); try { localStorage.setItem(STG.key + "-me", JSON.stringify(ME)); } catch (e) {} if (DB && CAN_WRITE !== false) DB.collection("prefs").doc("me").set({guys: ME.guys, book: ME.book, v: ME.v}).catch(() => {}); }
function syncMe() { if (!DB) return; DB.collection("prefs").doc("me").get().then(s => { if (s.exists && !s.metadata.fromCache) { const x = s.data(); if ((x.v || 0) > (ME.v || 0)) { Object.assign(ME, {guys: x.guys || [], book: x.book || "", v: x.v}); if (cur() === "tonight" || cur().startsWith("p-")) route(true); } } }).catch(() => {}); }
const BOOKN = {draftkings: "DraftKings", fanduel: "FanDuel", betmgm: "BetMGM", betrivers: "BetRivers", williamhill_us: "Caesars", fanatics: "Fanatics", espnbet: "theScore Bet", hardrockbet: "Hard Rock", bet365: "bet365", ballybet: "Bally Bet", betparx: "betPARX", fliff: "Fliff", betonlineag: "BetOnline", bovada: "Bovada", betus: "BetUS", lowvig: "LowVig", mybookieag: "MyBookie"};
const bookName = k => BOOKN[k] || k;
function atMyBook(r) {   // the call at the owner's book: its number, the chance there, and whether it's still a YES
  const b = ME.book && (r.bk || []).find(x => x[0] === ME.book); if (!b) return null;
  const s = side(r), sd = s.over ? "over" : "under", P = playerOf(r); if (+b[1] === +r.line) return {line: b[1], same: true, p: s.pb, yes: s.yes};
  if (!P || !P.dist || !P.dist[r.stat]) return {line: b[1], same: false, p: null, yes: false};
  const c = chanceAt(P.dist[r.stat], +b[1], r.stat), p = sd === "over" ? c.over : c.under, mk = booksAt(P, r.stat, b[1], sd);
  return {line: b[1], same: false, p, yes: verdictOf(p, mk && mk.p, r.stat, sd) === "YES", better: sd === "over" ? b[1] < r.line : b[1] > r.line};
}
function booksHTML(P, stat, sd) {   // every book's number for this stat, with the chance of the picked side there
  const r = postedFor(P.name, stat); if (!r || !(r.bk || []).length) return "";
  const lines = [...new Set(r.bk.map(b => +b[1]))].sort((a, b) => a - b);
  const row = b => { const c = chanceAt(P.dist[stat], +b[1], stat), p = c ? (sd === "under" ? c.under : c.over) : null, mine = b[0] === ME.book;
    return `<button type="button" class="bkr${mine ? " on" : ""}" data-mybook="${esc(b[0])}" aria-pressed="${mine}"><span>${esc(bookName(b[0]))}${mine ? ` <i>your book</i>` : ""}</span><b>${num(b[1])}</b><span class="bkp">${pct(p)}</span></button>`; };
  return `<div class="bks"><div class="row"><b>Every book's number</b><span class="tiny">${esc(sd)} · real chance there</span></div>${r.bk.map(row).join("")}
  <p class="tiny" style="margin:8px 0 0">${lines.length > 1 ? `The books disagree here (${lines.map(l => num(l)).join(" and ")}), so the side that makes sense depends on your number. A number that sticks out isn't a bargain: in the NBA those have hit about half the time.` : "The books agree on this number."} Tap yours to remember it.</p></div>`;
}

/* ---------------- the arena: tonight's calls hung from the rafters ---------------- */
function trussSVG() {
  let s = ""; for (let i = 0; i < 26; i++) s += `<path d="M${i * 48} 8l24 30 24-30"/>`;
  return `<svg class="ar-t" viewBox="0 0 1240 46" preserveAspectRatio="xMidYMin slice" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M0 8h1240M0 38h1240" stroke-width="5"/>${s}</svg>`;
}
function floorSVG() {   // a hardwood floor (or a field) running away from you
  if (STG.shirt === "sleeves") { let s = ""; for (let i = -9; i <= 9; i++) s += `<path d="M${620 + i * 46} 0L${620 + i * 150} 170" stroke="#fff" stroke-opacity=".5" stroke-width="3"/>`;
    let b = ""; for (let i = -10; i < 10; i += 2) b += `<path d="M${620 + i * 46} 0L${620 + (i + 1) * 46} 0L${620 + (i + 1) * 150} 170L${620 + i * 150} 170Z" fill="#2f7a3d"/>`;
    return `<svg class="ar-f" viewBox="0 0 1240 170" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><rect width="1240" height="170" fill="#276a34"/>${b}${s}<path d="M0 64H1240" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-dasharray="14 16"/><path d="M0 4H1240" stroke="#fff" stroke-width="7"/></svg>`; }
  let p = ""; const C = ["#d79a52", "#cd8f47", "#dda35c", "#c98a43", "#d3954d"];
  for (let i = -20; i < 20; i++) p += `<path d="M${620 + i * 30} 0L${620 + (i + 1) * 30} 0L${620 + (i + 1) * 96} 170L${620 + i * 96} 170Z" fill="${C[((i * 7) % 5 + 5) % 5]}"/>`;
  return `<svg class="ar-f" viewBox="0 0 1240 170" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${p}<g fill="none" stroke="#fff" stroke-width="6" stroke-opacity=".92"><path d="M0 5H1240"/><ellipse cx="620" cy="96" rx="250" ry="52"/><ellipse cx="620" cy="96" rx="86" ry="18"/><path d="M620 5V170"/></g></svg>`;
}
function bannerHTML(r, i) {
  const s = side(r), nm = r.name || r.player, b = atMyBook(r);
  return `<a class="ban" href="#p-${propKey(r)}" style="--d:${(i % 5) * .7}s"><span class="ban-j">${jersey(r.team, jnum(nm), nm, 126)}</span><span class="ban-p">${pct(s.pb)}</span><span class="ban-c">${esc(shortCall(r))}</span>
    <span class="ban-w">${r.home ? "vs" : "at"} ${esc(r.opp)}${b && !b.same ? ` · ${esc(bookName(ME.book))} ${num(b.line)}` : ""}${(r.news || []).length ? " · late news" : ""}</span></a>`;
}
function arenaHTML(title, sub, items, foot) {
  return `<section class="arena ${STG.key}${foot ? "" : " nofoot"}">${trussSVG()}<i class="ar-l a"></i><i class="ar-l b"></i>${floorSVG()}<div class="ar-h"><h2>${title}</h2><p>${sub}</p></div>
    <div class="rack" id="rack" tabindex="0" role="region" aria-label="Tonight's calls">${items}</div><div class="ar-b">${foot}</div></section>`;
}
const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
function playBtn() {
  return SHOW ? `<button type="button" class="playb" data-show="0"><i aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg></i><span><b>Play ${STG.key === "nfl" ? ((D.nba.props || []).length ? "the game-day" : "the week-ahead") : boardOld() ? "that night's" : "tonight's"} show</b><small>${mmss(SHOW.dur)} · ${SHOW.audio ? "two hosts, all real numbers" : "the calls, the case and the catch"}</small></span></button>` : "";
}

/* ---------------- tonight's show: a full-screen rundown, with its recording when there is one ---------------- */
let SHOW = null, showP = null;
const SH = {on: false, i: -1, ln: -1, t: 0, play: false, au: null, ok: false, raf: 0, at: 0, ret: null, muted: false, hold: 0, seen: 0, since: 0, url: null, want: null, wantAt: 0};
let showCopy = null;
function copyShow() {   // the recording as a local copy: some servers can't skip around inside a sound file, a copy always can
  if (!showCopy && SHOW && SHOW.audio) showCopy = fetch(SHOW.audio).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => (SH.url = URL.createObjectURL(new Blob([b], {type: "audio/mpeg"})))).catch(() => null);
  return showCopy || Promise.resolve(null);
}
function shAudio() {   // plays inside the tap (phones insist), from the copy when it's here, else from the server until it is
  const au = new Audio(); au.preload = "auto"; au.src = SH.url || SHOW.audio;
  const quit = () => { SH.ok = false; SH.au = null; SHOW.audio = null; SH.want = null; if (SH.on) shBtns(); };   // no sound here: the captions carry on alone
  const swap = u => { if (!u) return quit(); if (SH.au !== au || au.src === u) return; SH.ok = false; au.src = u; au.muted = SH.muted; if (SH.on && SH.play) shStart(); };
  SH.fallback = () => { SH.ok = false; SH.want = null; if (au.src.startsWith("blob:")) return quit(); copyShow().then(swap); };
  if (!SH.url) copyShow().then(u => { if (u) swap(u); });
  au.onerror = SH.fallback;
  au.onpause = () => { if (SH.on && SH.play && SH.ok && !au.ended) { SH.play = false; shBtns(); } };   // a call came in: the show waits
  au.onended = () => { if (SH.on && SH.play && SH.t < SHOW.segs[SHOW.segs.length - 1].e - 1) { SH.ok = false; SH.hold = 0; } };   // the sound ran out early: captions carry on
  return au;
}
function shTo(t) { SH.t = t; if (SH.au && SH.au.readyState) { SH.want = t; SH.wantAt = performance.now(); try { SH.au.currentTime = t; } catch (e) {} } }
function shStart() { const au = SH.au; if (!au) return; const go = () => shTo(SH.t); if (au.readyState) go(); else au.addEventListener("loadedmetadata", go, {once: true}); SH.since = 0; au.play().then(() => { SH.ok = true; }).catch(() => { if (SH.au === au && au.paused) { SH.ok = false; SH.hold = 0; } }); }
function loadShow() { if (!showP) showP = getJSON("show.json").then(x => (SHOW = x && x.date === D.nba.date && (x.segs || []).length ? x : null)).catch(() => null); return showP; }
const rowOf = (nm, st) => (D.nba.props || []).find(r => (r.name || r.player) === nm && r.stat === st) || propsOf(nm)[0] || null;
const jOf = (nm, w, o) => { const r = propsOf(nm)[0]; return r ? jersey(r.team, jnum(nm), nm, w, o) : ""; };
function slideHTML(g) {
  const s = g.slide, big = (v, t) => `<div class="sh-big">${v}</div><div class="sh-t">${t}</div>`;
  const qbJ = (t, w) => { const g = gameOfTeam(t) || {}; return jersey(t, (g.qb_no || {})[t], (g.qbs || {})[t] || t, w); };
  if (s.k === "open" && !s.lines) return `<div class="sh-row">${(s.qbs || []).flat().slice(0, 6).map(t => qbJ(t, 74)).join("")}</div>${big(s.games, "games this week")}<div class="sh-s">${esc(s.day)}</div>`;
  if (s.k === "mm") return `<div class="sh-c"><div>${s.who ? jersey(s.o, s.no, s.who, 150) : qbJ(s.o, 150)}</div><div><span class="chip ${s.good ? "yes" : "out"}">${s.good ? "good spot" : "tough spot"}</span><div class="sh-p" style="margin-top:8px">${esc(s.o)} ${esc(s.lab)}</div><div class="sh-t">${ord(s.a)} best offense</div><div class="sh-p" style="margin-top:12px">${esc(s.d)}</div><div class="sh-t">${ord(s.b)} best defense</div></div></div>`;
  if (s.k === "qbn") return `<div class="sh-qb">${s.rows.map(([t, n, sure, no]) => `<div>${jersey(t, no, n, 62)}<span><b>${esc(n)}</b><small>${sure ? "starts for" : "expected, not announced:"} ${esc(t)}</small></span></div>`).join("")}</div>`;
  if (s.k === "qb") return `<div class="sh-qb">${s.rows.map(([t, n, was, now, no]) => `<div>${jersey(t, no, n, 62)}<span><b>${esc(n)}</b><small>${esc(t)} passing: ${ord(was)} on the season</small></span><strong>${ord(now)}</strong></div>`).join("")}</div>`;
  if (s.k === "tot") return `<div class="sh-bars">${[["Most points", s.hi], ["Fewest", s.lo]].map(([l, x]) => `<div><span>${l}: ${esc(x[0])} at ${esc(x[1])}</span><i><u style="width:${Math.min(100, x[2] / 60 * 100).toFixed(0)}%"></u></i><b>${num(x[2])}</b></div>`).join("")}</div>${s.wind ? `<div class="sh-s">Windiest: ${esc(s.wind[0])} at ${esc(s.wind[1])}, ${num(s.wind[2], 0)} mph</div>` : ""}`;
  if (s.k === "open") return `<div class="sh-row">${callRows().L.slice(0, 5).map(r => jersey(r.team, jnum(r.name || r.player), r.name || r.player, 84)).join("")}</div>${big(s.yes || "0", `call${s.yes === 1 ? "" : "s"} made the cut`)}<div class="sh-s">${esc(s.day)} · ${s.games} games · ${s.lines} lines</div>`;
  if (s.k === "last") return `${big(`${s.w}-${s.l}`, "the last board's YES calls")}<div class="sh-dots">${"<i class=\"y\"></i>".repeat(s.w)}${"<i class=\"n\"></i>".repeat(s.l)}</div>`;
  if (s.k === "call") { const r = rowOf(s.player, s.stat); if (!r) return big(esc(s.player), ""); const x = side(r), b = atMyBook(r);
    return `<div class="sh-c"><div>${jersey(r.team, jnum(s.player), s.player, 150)}</div><div><div class="sh-n">${s.i} of ${s.n}</div><div class="sh-p">${esc(cap(s.side))} ${num(s.line)}</div><div class="sh-t">${esc(STAT[s.stat] || s.stat)}</div>${meterHTML(x.pb, x.pk, x.pm)}</div></div>
      ${b && !b.same ? `<div class="sh-s">${esc(bookName(ME.book))} has ${num(b.line)}: ${pct(b.p)} there${b.yes ? "" : ", not a call"}</div>` : ""}<div class="btns sh-a"><button type="button" class="btn" data-shadd="${esc(propKey(r))}">${SLIP.some(l => l.player === s.player && l.stat === s.stat) ? "In your slip ✓" : "Add to slip"}</button><a class="btn ghost" href="#p-${propKey(r)}">His page</a></div>`; }
  if (s.k === "stars") return `<div class="sh-row">${s.who.map(([n]) => jOf(n, 132)).join("")}</div><div class="sh-t">The big names</div>`;
  if (s.k === "coach") return `<blockquote class="sh-q">“${esc(s.quote)}”</blockquote><div class="sh-t">${esc(s.who)}</div><div class="sh-s">${esc(s.source || "")}${s.time ? " · " + esc(s.time) : ""}</div>`;
  if (s.k === "pass") { const r = rowOf(s.player, s.stat); return `<div class="sh-c"><div class="sh-pass">${r ? jersey(r.team, jnum(s.player), s.player, 150, {gray: true}) : ""}<b>Pass</b></div><div><div class="sh-p">${esc(cap(s.side))} ${num(s.line)}</div><div class="sh-t">${esc(STAT[s.stat] || s.stat)}</div><div class="sh-s">our side when we're 10+ points from the books</div><div class="sh-p">${s.won}-${s.n - s.won}</div></div></div>`; }
  if (s.k === "slip") return `<div class="sh-row">${s.names.map(n => jOf(n, 70)).join("")}</div><div class="sh-bars">${[[`All ${s.n} together`, s.all], ...(s.two ? [["Two of them", s.two]] : [])].map(([l, v]) => `<div><span>${l}</span><i><u style="width:${(v * 100).toFixed(0)}%"></u></i><b>${pct(v)}</b></div>`).join("")}</div>`;
  return `<div class="sh-t" style="font-size:44px">That's the board</div><div class="btns sh-a">${(D.nba.props || []).length ? `<button type="button" class="btn" data-shgo="builder">Build a slip</button><button type="button" class="btn ghost" data-shgo="duel">You vs the model</button>` : `<button type="button" class="btn" data-shgo="builder">See the games</button>`}</div>`;
}
function meterHTML(p, k, m) {   // the real chance as a bar, with the books and the model marked on it
  const x = v => `${Math.max(2, Math.min(98, v * 100)).toFixed(1)}%`;
  return `<div class="mtr" role="img" aria-label="real chance ${pct(p)}, books ${pct(k)}, model ${pct(m)}"><b>${pct(p)}</b><i><u style="width:${x(p)}"></u><s style="left:50%"></s><em class="k" style="left:${x(k)}"></em><em class="m" style="left:${x(m)}"></em></i><span><em class="k"></em>books ${pct(k)} <em class="m"></em>model ${pct(m)}</span></div>`;
}
function shBg(g) { const s = g.slide, nm = s.player || (s.who && Array.isArray(s.who[0]) && s.who[0][0]), r = nm && propsOf(nm)[0], t = r ? r.team : s.team || s.o, c = t && (STG.jc || {})[t]; return s.k === "pass" ? "#2b2622" : c ? deep(c[0]) : STG.key === "nfl" ? "#153a1d" : "#3a210f"; }
function paintShow() {
  const el = $("#show"), g = SHOW.segs[SH.i]; if (!g) return;
  el.style.setProperty("--sb", shBg(g)); el.dataset.k = g.slide.k;
  $("#sh-body").innerHTML = slideHTML(g);
  $("#sh-lines").innerHTML = g.lines.map((l, j) => `<p data-l="${j}" class="${l.w}">${esc(l.t)}</p>`).join("");
  el.querySelectorAll(".sh-pg i").forEach((x, j) => { x.firstChild.style.width = j < SH.i ? "100%" : "0"; });
  SH.ln = -1;
  el.querySelectorAll("[data-shadd]").forEach(b => b.onclick = () => { const r = findProp(b.dataset.shadd); if (r) { addLeg(rowLeg(r)); b.textContent = "In your slip ✓"; } });
  el.querySelectorAll("a[href^='#']").forEach(a => a.addEventListener("click", () => closeShow()));
  el.querySelectorAll("[data-shgo]").forEach(b => b.onclick = () => { closeShow(); if (b.dataset.shgo === "duel") openDuel(); else { location.hash = "#tonight"; setTimeout(() => { const x = $("#builder"); if (x) x.scrollIntoView({block: "start"}); }, 60); } });
}
function showLine() {   // bring the line being said to the front
  const g = SHOW.segs[SH.i]; let n = 0; g.lines.forEach((l, j) => { if (SH.t >= l.s - .05) n = j; });
  if (n === SH.ln) return; SH.ln = n;
  const box = $("#sh-lines"); box.querySelectorAll("p").forEach((p, j) => { p.classList.toggle("on", j === n); p.classList.toggle("was", j < n); });
  const p = box.children[n]; if (p) box.scrollTo({top: Math.max(0, p.offsetTop - 26), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"});
}
function shTick(ts) {
  if (!SH.on) return;
  const dt = SH.at ? Math.min(.25, (ts - SH.at) / 1000) : 0; SH.at = ts;
  if (SH.play) {
    if (SH.ok && SH.au && !SH.au.paused && SH.want != null) {   // it was told to skip: wait until it's there
      if (Math.abs(SH.au.currentTime - SH.want) < 1.5) { SH.want = null; SH.since = 0; } else if (ts - SH.wantAt > 1200) SH.fallback();
    } else if (SH.ok && SH.au && !SH.au.paused) {
      if (SH.au.currentTime !== SH.seen || !SH.since) { SH.seen = SH.au.currentTime; SH.since = ts; if (SH.seen || SH.t < 1) SH.t = SH.seen; }
      else if (ts - SH.since > 4000 && !SH.au.ended) { SH.hold = 0; SH.fallback(); }   // it says it's playing but nothing moves
    } else if (!SH.ok && (!SH.au || ts > SH.hold)) SH.t += dt;
  }
  const S_ = SHOW.segs, end = S_[S_.length - 1].e; let i = SH.i;
  for (let k = 0; k < S_.length; k++) if (SH.t >= S_[k].s - .02) i = k;
  if (i !== SH.i) { SH.i = i; paintShow(); }
  const g = S_[SH.i], bar = $("#show").querySelectorAll(".sh-pg i")[SH.i]; if (bar) bar.firstChild.style.width = `${Math.max(0, Math.min(100, (SH.t - g.s) / Math.max(.1, g.e - g.s) * 100)).toFixed(1)}%`;
  showLine();
  if (SH.play && SH.t >= end + .3) { SH.play = false; shBtns(); }
  SH.raf = requestAnimationFrame(shTick);
}
function shBtns() {
  const b = $("#sh-pp"), m = $("#sh-mu"); if (!b) return;
  b.setAttribute("aria-label", SH.play ? "Pause" : "Play"); b.innerHTML = SH.play ? `<svg viewBox="0 0 24 24" width="24" height="24"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" fill="currentColor"/></svg>` : `<svg viewBox="0 0 24 24" width="24" height="24"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>`;
  m.hidden = !SHOW.audio; m.textContent = SH.muted ? "Sound off" : "Sound on"; m.setAttribute("aria-pressed", !SH.muted);
}
function shPlay(on) {
  SH.play = on; const end = SHOW.segs[SHOW.segs.length - 1].e; if (on && SH.t >= end) shSeek(0);
  if (SH.au) { if (on) { SH.hold = performance.now() + 2500; shStart(); } else SH.au.pause(); }
  shBtns();
}
function shSeek(i) { const S_ = SHOW.segs; i = Math.max(0, Math.min(S_.length - 1, i)); shTo(S_[i].s); if (SH.i !== i) { SH.i = i; paintShow(); } }
function openShow(i) {
  if (!SHOW) return; let el = $("#show");
  if (!el) { el = document.createElement("section"); el.id = "show"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Tonight's show"); document.body.appendChild(el); }
  SH.ret = document.activeElement; SH.on = true; SH.i = -1; SH.at = 0;
  el.innerHTML = `<div class="sh-pg" aria-hidden="true">${SHOW.segs.map(() => "<i><u></u></i>").join("")}</div>
    <div class="sh-top"><button type="button" class="sh-b" id="sh-pp"></button><button type="button" class="sh-m" id="sh-mu"></button><button type="button" class="sh-b" id="sh-x" aria-label="Close the show"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div id="sh-body"></div><div id="sh-lines" aria-live="off"></div>
    <div class="sh-nav"><button type="button" id="sh-pv">‹ Back</button><span class="sh-cr">${SHOW.audio ? "Computer-made voices, real numbers" : ""}</span><button type="button" id="sh-nx">Next ›</button></div>`;
  el.hidden = false; document.body.style.overflow = "hidden";
  if (SHOW.audio && !SH.au) SH.au = shAudio();
  if (SH.au) SH.au.muted = SH.muted;
  $("#sh-x").onclick = closeShow; $("#sh-pp").onclick = () => shPlay(!SH.play); $("#sh-pv").onclick = () => shSeek(SH.i - 1);
  $("#sh-nx").onclick = () => SH.i >= SHOW.segs.length - 1 ? closeShow() : shSeek(SH.i + 1);
  $("#sh-mu").onclick = () => { SH.muted = !SH.muted; if (SH.au) SH.au.muted = SH.muted; shBtns(); };
  let x0 = null; el.ontouchstart = e => { x0 = e.touches[0].clientX; }; el.ontouchend = e => { if (x0 == null) return; const d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 60) shSeek(SH.i + (d < 0 ? 1 : -1)); };
  el.onkeydown = e => { const k = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (k) { e.preventDefault(); shSeek(SH.i + k); } else if (e.key === "Escape") { e.preventDefault(); closeShow(); } else if (e.key === " " && e.target.tagName !== "BUTTON" && e.target.tagName !== "A") { e.preventDefault(); shPlay(!SH.play); }
    else if (e.key === "Tab") { const f = [...el.querySelectorAll("button,a[href]")].filter(z => z.offsetParent); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } };
  shSeek(i || 0); shPlay(true); $("#sh-pp").focus({preventScroll: true}); SH.raf = requestAnimationFrame(shTick);
}
function closeShow() {
  const el = $("#show"); if (!el || !SH.on) return; SH.on = false; SH.play = false; cancelAnimationFrame(SH.raf); if (SH.au) SH.au.pause();
  el.hidden = true; el.innerHTML = ""; document.body.style.overflow = ""; if (SH.ret && SH.ret.isConnected) SH.ret.focus({preventScroll: true});
}

/* ---------------- slip builder: the likeliest legs, the honest total, and how slips built this way have done ---------------- */
const BLD = {n: 2, run: null};
function rowLeg(r) {   // a board line's likelier side as a slip leg
  const s = side(r), sd = s.over ? "over" : "under", g = gameOf(r.game_id), nm = r.name || r.player;
  return {id: slug(`${SP.toLowerCase()} ${nm} ${r.stat} ${sd} ${r.line}`), sport: SP, player: nm, team: r.team, opp: r.opp, stat: r.stat, side: sd, line: +r.line, chance: s.pb,
    game: g ? `${g.away} @ ${g.home}` : `${r.team} vs ${r.opp}`, game_id: r.game_id, start: r.start, date: pickDate(r)};
}
function bestLegs(n) {   // one leg per player, one per game while the games last
  const C = callRows(); if (!C.yes) return [];
  const out = [], pl = new Set(), gm = new Set();
  for (const pass of [0, 1]) for (const r of C.L) { const nm = r.name || r.player; if (out.length >= n) return out; if (pl.has(nm) || (!pass && gm.has(r.game_id))) continue; out.push(r); pl.add(nm); gm.add(r.game_id); }
  return out;
}
function slipPast(n) {   // the same recipe on every graded day: did the day's best n calls all hit?
  const by = {}; rsData().L.filter(x => x[8]).forEach(x => (by[x[1]] = by[x[1]] || []).push(x));
  let w = 0, t = 0; Object.values(by).forEach(L => { const pick = [], pl = new Set(), gm = new Set(); L.slice().sort((a, b) => b[6] - a[6]).forEach(x => { if (pick.length < n && !pl.has(x[2]) && !gm.has(x[12])) { pick.push(x); pl.add(x[2]); gm.add(x[12]); } });
    if (pick.length === n) { t++; if (pick.every(x => x[10])) w++; } });
  return {w, t};
}
const often = p => p >= .15 ? `about ${Math.round(p * 10)} night${Math.round(p * 10) === 1 ? "" : "s"} in 10` : `about 1 night in ${Math.round(1 / Math.max(p, .001))}`;
function nightsHTML(p, run) {   // a hundred nights as dots: green when every leg hit
  const on = run || (() => { const a = Array(100).fill(0), k = Math.round(p * 100); for (let i = 0; i < k; i++) a[(i * 37 + 11) % 100] = 1; return a; })();
  return `<div class="nts${run ? " go" : ""}" role="img" aria-label="${on.filter(Boolean).length} of 100 nights every leg hit">${on.map((x, i) => `<i class="${x ? "y" : ""}" style="--i:${i}"></i>`).join("")}</div>`;
}
function builderHTML() {
  const C = callRows(); if (C.started && !boardOld()) return "";
  if (!C.yes) return `<div class="sec" id="builder"><h3>Build a slip</h3></div><div class="card"><p class="muted" style="margin:0">Nothing made the cut, so there's no slip worth building. That's an answer too.</p></div>`;
  const mx = Math.min(5, new Set(C.L.map(r => r.name || r.player)).size); BLD.n = Math.max(2, Math.min(BLD.n, mx)); if (mx < 2) return "";
  const legs = bestLegs(BLD.n), p = allChance(legs.map(r => Object.assign(rowLeg(r), {p: side(r).pb}))).p, h = slipPast(BLD.n), k = BLD.run ? BLD.run.filter(Boolean).length : null;
  return `<div class="sec" id="builder"><h3>Build a slip</h3><span>tonight's likeliest legs, one per game, with the honest total</span></div>
  <div class="card bld"><div class="seg" role="group" aria-label="How many legs">${[2, 3, 4, 5].filter(n => n <= mx).map(n => `<button type="button" data-bn="${n}" class="${n === BLD.n ? "on" : ""}" aria-pressed="${n === BLD.n}">${n} legs</button>`).join("")}</div>
    <div class="bl-l">${legs.map(r => `<a class="bl-r" href="#p-${propKey(r)}">${jersey(r.team, jnum(r.name || r.player), r.name || r.player, 44)}<span><b>${esc(r.name || r.player)}</b><small>${esc(callTxt(r))}</small></span><b class="bl-p">${pct(side(r).pb)}</b></a>`).join("")}</div>
    <div class="bl-t"><b>${pct(p)}</b><span>all ${BLD.n} hit<br><small>${often(p)}</small></span></div>
    ${nightsHTML(p, BLD.run)}<p class="tiny" style="margin:8px 0 12px">${k == null ? `Each dot is a night. Green = all ${BLD.n} legs hit.` : `This run: ${k} of 100. In the long run: ${Math.round(p * 100)}.`}${h.t ? ` Slips built this way on graded nights: ${h.w} of ${h.t} hit${h.t < 20 ? " (a small sample)" : ""}.` : ""}</p>
    <div class="btns"><button type="button" class="btn" data-badd>Put it in my slip</button><button type="button" class="btn ghost" data-brun>Run 100 nights</button></div></div>`;
}

/* ---------------- you vs the model: ten lines, over or under, settled from the next day's results ---------------- */
let DUELS = {}, DU = null;
const BIGL = {pts: 28, reb: 11.5, ast: 9, pass_yds: 275, rush_yds: 85, rec_yds: 80, rec: 7};
const duelDay = () => D.nba.date;
try { DUELS = JSON.parse(localStorage.getItem(STG.key + "-duel") || "{}") || {}; } catch (e) {}
function duelLines() {   // the ten biggest names still to play, one line each, two a game at most; the same ten all day
  const by = {}; (D.nba.props || []).forEach(r => { if (r.blend != null && BIGL[r.stat] && r.market > .36 && r.market < .64 && (isLive(r) || boardOld())) (by[r.name || r.player] = by[r.name || r.player] || []).push(r); });
  const seed = [...String(duelDay())].reduce((a, c) => a + c.charCodeAt(0), 0), gm = {}, out = [];
  Object.values(by).map(L => ({L, v: Math.max(...L.map(r => r.line / BIGL[r.stat]))})).sort((a, b) => b.v - a.v).forEach(({L}) => { const g = L[0].game_id; if (out.length >= 10 || (gm[g] || 0) >= 2) return; gm[g] = (gm[g] || 0) + 1; out.push(L.slice().sort((a, b) => a.stat < b.stat ? -1 : 1)[(seed + out.length) % L.length]); });
  return out;
}
function duelScore() {   // every settled pick: yours, the model's and the books' side against what happened
  const R = {}; rsData().L.forEach(x => { R[`${x[1]}|${x[2]}|${x[3]}|${+x[4]}`] = x[9]; });
  const S_ = {you: 0, model: 0, books: 0, n: 0, wait: 0, days: []};
  Object.values(DUELS).sort((a, b) => a.date < b.date ? 1 : -1).forEach(d => { const c = {date: d.date, you: 0, model: 0, books: 0, n: 0};
    (d.picks || []).forEach(q => { const v = q.y != null ? q.y : R[`${d.date}|${q.p}|${q.s}|${+q.l}`]; if (v == null || +v === +q.l) { if (v == null) S_.wait++; return; } const o = v > q.l; c.n++; c.you += (q.u === "over") === o; c.model += (q.m >= .5) === o; c.books += (q.k >= .5) === o; });
    if (c.n) S_.days.push(c); ["you", "model", "books", "n"].forEach(k => S_[k] += c[k]); });
  return S_;
}
function duelCard() {
  const today = DUELS[duelDay()], s = duelScore(), can = !boardOld() && duelLines().length >= 4, col = (k, l) => `<div${s.n && s[k] === Math.max(s.you, s.model, s.books) ? ` class="top"` : ""}><b>${s.n ? `${s[k]}-${s.n - s[k]}` : "0-0"}</b><span>${l}</span></div>`;
  if (!can && !s.n && !today) return "";
  return `<div class="sec"><h3>You vs the model</h3><span>think you know better? prove it</span></div><div class="card duel"><div class="du-s">${col("you", "You")}${col("model", "Model")}${col("books", "Books")}</div>
    <p class="small" style="margin:12px 0">${today ? `Locked in: ${today.picks.length} calls ${dayWord()}. They settle when the next board comes in.` : can ? `The biggest names ${dayWord()}, over or under. You don't see our side until you've picked yours.` : "The next ten lines come with the next board."}</p>
    ${today ? `<button type="button" class="btn ghost" data-duel>See my calls</button>` : can ? `<button type="button" class="btn" data-duel>Call ${duelLines().length} lines</button>` : ""}</div>`;
}
function syncDuels() { if (!DB) return; DB.collection("duel").get().then(q => { let ch = false; q.docs.forEach(d => { const x = d.data(); if (!DUELS[x.date] || (x.at || "") > (DUELS[x.date].at || "")) { DUELS[x.date] = x; ch = true; } }); if (ch && cur() === "tonight") route(true); }).catch(() => {}); }
function openDuel() {
  const done = DUELS[duelDay()], L = duelLines(); let el = $("#duel");
  if (!el) { el = document.createElement("section"); el.id = "duel"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "You vs the model"); document.body.appendChild(el); }
  DU = {L, i: 0, ans: done ? done.picks : [], ret: document.activeElement, lock: false}; if (done) DU.i = DU.ans.length;
  el.hidden = false; document.body.style.overflow = "hidden"; paintDuel();
}
function closeDuel() { const el = $("#duel"); if (!el) return; el.hidden = true; el.innerHTML = ""; document.body.style.overflow = ""; if (cur() === "tonight") route(true); if (DU && DU.ret && DU.ret.isConnected) DU.ret.focus({preventScroll: true}); DU = null; }
function paintDuel() {
  const el = $("#duel"), n = DU.L.length, X = `<button type="button" class="sh-b" id="du-x" aria-label="Close"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
  const locked = DUELS[duelDay()];
  if (locked || DU.i >= n) {
    const P = locked ? locked.picks : DU.ans, same = P.filter(q => (q.u === "over") === (q.m >= .5)).length, sb = P.filter(q => (q.u === "over") === (q.k >= .5)).length;
    el.style.setProperty("--sb", STG.key === "nfl" ? "#153a1d" : "#3a210f");
    el.innerHTML = `<div class="du-t"><span>Locked in</span>${X}</div><div class="du-e"><h3>You're with the model on ${same} of ${P.length}, with the books on ${sb}</h3><div class="du-l">${P.map(q => { const r = rowOf(q.p, q.s); return `<div class="du-r">${r ? jersey(r.team, jnum(r.name || r.player), r.name || r.player, 40) : ""}<span><b>${esc(q.p)}</b><small>${esc(cap(q.u))} ${num(q.l)} ${esc(STAT[q.s] || q.s)}</small></span><i class="${(q.u === "over") === (q.m >= .5) ? "y" : ""}">${(q.u === "over") === (q.m >= .5) ? "model agrees" : "model's against you"}</i></div>`; }).join("")}</div><button type="button" class="btn" id="du-d">Done</button></div>`;
    $("#du-x").onclick = closeDuel; $("#du-d").onclick = closeDuel; $("#du-d").focus({preventScroll: true}); return;
  }
  const r = DU.L[DU.i], nm = r.name || r.player, P = playerOf(r), v = P ? (P.last || []).slice(-10).map(x => valOf(x, r.stat)).filter(x => x != null) : [], mx = Math.max(r.line * 1.25, ...v, 1), g = gameOf(r.game_id);
  el.style.setProperty("--sb", deep(((STG.jc || {})[r.team] || ["#3a210f"])[0]));
  el.innerHTML = `<div class="du-t"><span>${DU.i + 1} of ${n}</span>${X}</div><div class="du-c" id="du-c">${jersey(r.team, jnum(nm), nm, 168)}<h3>${esc(nm)}</h3><p>${r.home ? "vs" : "at"} ${esc(r.opp)}${g ? ` · ${esc(g.when || g.tip)}` : ""}</p><div class="du-n">${num(r.line)}</div><p class="du-st">${esc(STAT[r.stat] || r.stat)}</p>
    <div class="du-b" role="img" aria-label="last ${v.length} games: ${v.join(", ")}">${v.map(x => `<i style="height:${Math.max(3, x / mx * 100).toFixed(0)}%"><small>${num(x, 0)}</small></i>`).join("")}<u style="bottom:${(r.line / mx * 100).toFixed(1)}%"></u></div><p class="tiny" style="color:inherit;opacity:.75">last ${v.length} games, newest on the right</p></div>
    <div class="du-v" id="du-v" aria-live="polite"></div><div class="du-a"><button type="button" data-du="under">Under</button><button type="button" data-du="over">Over</button></div>`;
  $("#du-x").onclick = closeDuel;
  el.querySelectorAll("[data-du]").forEach(b => b.onclick = () => duelPick(b.dataset.du));
  const c = $("#du-c"); let x0 = null; c.ontouchstart = e => { x0 = e.touches[0].clientX; }; c.ontouchmove = e => { if (x0 == null) return; const d = e.touches[0].clientX - x0; c.style.transform = `translateX(${d * .6}px) rotate(${d * .03}deg)`; }; c.ontouchend = e => { const d = e.changedTouches[0].clientX - x0; x0 = null; c.style.transform = ""; if (Math.abs(d) > 70) duelPick(d > 0 ? "over" : "under"); };
  el.onkeydown = e => { if (e.key === "Escape") { e.preventDefault(); closeDuel(); } else if (e.key === "ArrowRight") duelPick("over"); else if (e.key === "ArrowLeft") duelPick("under"); };
  el.tabIndex = -1; el.focus({preventScroll: true});   // not on a button: a ring around "Over" would lean on you
}
function duelPick(u) {   // your side first, then ours
  if (!DU || DU.lock || DU.i >= DU.L.length) return; DU.lock = true;
  const r = DU.L[DU.i]; DU.ans.push({p: r.player, s: r.stat, l: +r.line, u, m: +(+r.model).toFixed(3), k: +(+r.market).toFixed(3)});
  const w = p => p >= .5 ? "over" : "under", v = $("#du-v"), el = $("#duel"); el.querySelectorAll("[data-du]").forEach(b => { b.disabled = true; b.classList.toggle("on", b.dataset.du === u); });
  v.innerHTML = `Model: <b>${w(r.model)}</b> ${pct(Math.max(r.model, 1 - r.model))} · Books: <b>${w(r.market)}</b> ${pct(Math.max(r.market, 1 - r.market))}`;
  setTimeout(() => { if (!DU) return; DU.lock = false; DU.i++; if (DU.i >= DU.L.length) saveDuel(); paintDuel(); }, 1150);
}
function saveDuel() { const d = {date: duelDay(), at: new Date().toISOString(), picks: DU.ans}; DUELS[d.date] = d; try { localStorage.setItem(STG.key + "-duel", JSON.stringify(DUELS)); } catch (e) {} if (DB && CAN_WRITE !== false) DB.collection("duel").doc(d.date).set(d).catch(() => toast("Saved on this device only")); }

/* ---------------- the in-game check: what he has now, what that makes the rest of the night ---------------- */
const LIVEK = {pts: {k: 9.31, f: 1.005, u: 2.1}, reb: {k: 12.34, f: .975, u: 1}, ast: {k: 12.13, f: .973, u: 1}}, LV = {q: 2, have: null, key: ""};   // research/nba_live_calc.py
function liveChance(mu, have, e, line, st) {   // {over, end}: his rate tonight updated by what he has, then the rest of the game
  const c = LIVEK[st], m = Math.max(.15, mu / c.u), h = have / c.u, size = c.k + h, mean = size / (c.k / m + e) * (1 - e) * c.f, pr = size / (size + mean), need = Math.floor((line - have) / c.u);
  if (have > line) return {over: 1, end: have + mean * c.u};
  let p = Math.pow(pr, size), cum = p; for (let j = 1; j <= need; j++) { p *= (j - 1 + size) / j * (1 - pr); cum += p; }
  return {over: .5 + (1 - cum - .5) * .94, end: have + mean * c.u};
}
function liveHTML(P, stat, line, sd) {
  if (SP !== "NBA") return "";
  if (!LIVEK[stat]) return `<p class="muted">The in-game check covers points, rebounds and assists. Pick one of those in the line lab.</p>`;
  const mu = meanOf(P.dist[stat]), key = P.name + stat; if (LV.key !== key) { LV.key = key; LV.have = Math.round(mu * LV.q / 4); }
  const x = liveChance(mu, LV.have, LV.q / 4, line, stat), p = sd === "under" ? 1 - x.over : x.over, T = {1: "after 1 quarter", 2: "at halftime", 3: "after 3 quarters"};
  return `<div class="card live"><b>Game on? Check him live</b><p class="tiny" style="margin:4px 0 12px">Set the clock and what he has. You get the chance from there.</p>
    <div class="seg" role="group" aria-label="When">${[[1, "End of Q1"], [2, "Halftime"], [3, "End of Q3"]].map(([q, l]) => `<button type="button" data-lvq="${q}" class="${LV.q === q ? "on" : ""}" aria-pressed="${LV.q === q}">${l}</button>`).join("")}</div>
    <div class="stepper" style="margin:16px 0"><button type="button" data-lvs="-1" aria-label="One less">−</button><div class="val">${LV.have}<div class="tiny">${esc(STAT[stat])} ${T[LV.q]}</div></div><button type="button" data-lvs="1" aria-label="One more">+</button></div>
    <div class="lv-r"><b>${pcx(p)}</b><span>${esc(cap(sd))} ${num(line)}<br><small>on pace to finish around ${num(x.end)} · before the game it was ${pct(sd === "under" ? chanceAt(P.dist[stat], line, stat).under : chanceAt(P.dist[stat], line, stat).over)}</small></span></div>
    <p class="tiny" style="margin:12px 0 0">Checked on 14,000 real quarter breaks this month: when it said 30%, it hit 30%; at 70%, 68%. It doesn't know about foul trouble or an injury: you do.</p></div>`;
}
function sitsHTML(r) {   // a questionable teammate: the chance with him and without him
  if (!r || !(r.q || []).length || boardOld() || !isLive(r)) return ""; const s = side(r), f = p => s.over ? p : 1 - p;
  return `<div class="card sits"><b>What if…</b>${r.q.map(q => { const a = f(q.pin ?? r.blend), b = f(q.p); return `<div class="si-r"><span>${esc(q.name)} <span class="chip q">questionable</span></span><div><span>plays<b>${pct(a)}</b></span><span class="${b > a + .02 ? "up" : b < a - .02 ? "dn" : ""}">sits<b>${pct(b)}</b></span></div></div>`; }).join("")}<p class="tiny" style="margin:8px 0 0">${esc(callTxt(r))}, run both ways.</p></div>`;
}

/* ---------------- late news: what landed after the lines were taken (pickcheck/latenews.py) ---------------- */
const NEWSW = {Out: "ruled out", Doubtful: "now doubtful", Questionable: "now questionable", Probable: "now probable"};
const newsWord = x => `${x.n} ${NEWSW[x.b] || "cleared to play"}`;
const lateChip = r => ((r && r.news) || []).length ? ` <span class="chip q">late news</span>` : "";
const linesAt = () => String((D.nba.at_pull || {}).time || D.nba.lines_built || D.built_et || "").replace(/^[A-Za-z]{3} [A-Za-z]{3} \d+, /, "");
function lateTxt(r) {   // for the Ask's tools
  if (!((r && r.news) || []).length) return undefined;
  return `${r.news.map(x => newsWord(x) + (x.a ? ` (was ${x.a})` : "")).join("; ")}, after this line was taken at ${linesAt()}. The books' chance here was moved for it (it was ${pct(r.k0)} over). Tell the owner their book has probably changed the number.`;
}
function newsNote(r) {   // on the player's page
  if (!((r && r.news) || []).length) return "";
  const s = side(r), f = p => s.over ? p : 1 - p;
  return `<div class="card latec"><b>Late news</b><p style="margin:6px 0 0">${r.news.map(x => `<b>${esc(newsWord(x))}</b>${x.a ? ` (was ${esc(x.a.toLowerCase())})` : ""}`).join(", ")}, after these lines were taken at ${esc(linesAt())}.${r.b0 != null ? ` That moves ${esc(callTxt(r))} from ${pct(f(r.b0))} to <b>${pct(f(r.blend))}</b>.` : ""}</p><p class="tiny" style="margin:8px 0 0">Your book has probably changed its number too. Check it, then slide the line lab to that number.</p></div>`;
}
function lateHTML() {   // on the front page: who changed since the lines, and the calls it moved
  const T = Object.entries(D.nba.news || {}).flatMap(([t, L]) => L.map(x => ({t, x}))).sort((a, b) => (b.x.min || 0) - (a.x.min || 0)); if (!T.length || boardOld()) return "";
  const mv = ((D.changes || {}).moves || []).slice(0, 5), lr = (D.record || {}).late;
  return `<div class="sec"><h3>Late news</h3><span>since the ${esc(linesAt())} lines</span></div><div class="card latec">
    ${T.slice(0, 8).map(({t, x}) => `<div class="lt-r">${jersey(t, "", x.n, 38, {gray: x.b === "Out" || x.b === "Doubtful"})}<span><b>${esc(newsWord(x))}</b><small>${esc(t)} · ${num(x.min, 0)} minutes a game${x.a ? ` · was ${esc(x.a.toLowerCase())}` : ""}</small></span></div>`).join("")}
    ${mv.length ? `<div class="lt-m">${mv.map(m => { const o = m.after >= .5, f = p => o ? p : 1 - p; return `<a href="#p-${slug(m.player + " " + m.stat)}"><span>${esc(m.player)} <small>${o ? "over" : "under"} ${num(m.line)} ${esc((SHORT[m.stat] || m.stat).toLowerCase())}</small></span><span>${pct(f(m.before))} → <b>${pct(f(m.after))}</b></span></a>`; }).join("")}</div>` : ""}
    <p class="tiny" style="margin:12px 0 0">${lr && T.some(({x}) => x.b === "Out") ? `When a teammate was ruled out after a line was posted, the over hit ${pct(lr.over_hit)} of ${lr.n}; the books had said ${pct(lr.books_said)}. ` : ""}Books catch up within minutes, so check your number first.</p></div>`;
}

/* ---------------- what's new: once per device, until it's tapped away ---------------- */
const NEWV = "2026-12-22";
let newSeen = false; try { newSeen = localStorage.getItem(STG.key + "-new") === NEWV; } catch (e) {}
function newHTML() {
  if (newSeen) return ""; const nfl = STG.key === "nfl", top = callRows().L[0];
  const L = [["One honest number", "The big % is mostly the books, a little us. YES means both like it.", null],
    SHOW ? ["The show", "Two hosts read you the board. Tap play, put the phone down.", `data-show="0"`, "Play"] : null,
    ["Your sportsbook", "Pick it once and every call shows the number there.", "data-more", "Pick"],
    ["Your guys", "Star a player on his page and he's up front every day.", null],
    nfl ? null : ["Halftime check", "On a player's Live tab, put in what he has. You get the chance from there.", top ? `href="#p-${propKey(top)}"` : null, "Try it"],
    ["You vs the model", "Ten big names, over or under. We keep score.", null]].filter(Boolean);
  return `<div class="card newc"><div class="row"><h3>What's new</h3><button type="button" class="btn ghost" data-newok>Got it</button></div>${L.map(([t, x, act, lab]) => `<div class="nw-r"><span><b>${t}</b><small>${x}</small></span>${act ? (act.startsWith("href") ? `<a class="btn ghost" ${act}>${lab}</a>` : `<button type="button" class="btn ghost" ${act}>${lab}</button>`) : ""}</div>`).join("")}</div>`;
}

/* ---------------- your guys on the front page ---------------- */
function guysHTML() {
  const L = ME.guys.map(n => ({n, r: propsOf(n).filter(r => r.blend != null).sort((a, b) => (side(b).yes - side(a).yes) || side(b).pb - side(a).pb)[0]}));
  if (!L.length) return "";
  return `<div class="sec"><h3>Your guys</h3><span>the best line on each player you follow</span></div><div class="plist">${L.map(({n, r}) => r ? `<a class="prow gy" href="#p-${propKey(r)}">${jersey(r.team, jnum(n), n, 46)}<span><span class="pr-n">${esc(n)}</span><span class="pr-s">${esc(callTxt(r))} · ${r.home ? "vs" : "at"} ${esc(r.opp)}</span></span><span class="pr-r"><span class="pr-c ${side(r).yes ? "yes" : ""}">${pct(side(r).pb)}</span><span class="pr-m">${side(r).yes ? "<b>YES</b>" : "no call"}</span></span></a>`
    : `<div class="prow gy off"><span></span><span><span class="pr-n">${esc(n)}</span><span class="pr-s">no line on this board</span></span></div>`).join("")}</div>`;
}
const starBtn = n => `<button type="button" class="star" data-star="${esc(n)}" aria-pressed="${ME.guys.includes(n)}" aria-label="${ME.guys.includes(n) ? "Stop following" : "Follow"} ${esc(n)}"><svg viewBox="0 0 24 24" width="22" height="22" fill="${ME.guys.includes(n) ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z"/></svg></button>`;

/* ---------------- the dock at the bottom, the More sheet ---------------- */
const ICO = {tonight: STG.shirt === "sleeves" ? `<ellipse cx="12" cy="12" rx="9.4" ry="5.6" transform="rotate(-38 12 12)"/><path d="M9.4 14.6l5.2-5.2M9.7 11.6l2.7 2.7M11.6 9.7l2.7 2.7"/>` : `<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.6 5.6c3.4 3.4 3.4 9.4 0 12.8M18.4 5.6c-3.4 3.4-3.4 9.4 0 12.8"/>`,
  props: `<path d="M4 6h10M4 12h16M4 18h7"/><circle cx="17.5" cy="6" r="2.2"/><circle cx="14.5" cy="18" r="2.2"/>`, ask: `<path d="M4 5h16v11H9.5L5 20v-4H4z"/><path d="M8.5 9h7M8.5 12h4.5"/>`, picks: `<path d="M4 7h16v3.2a2 2 0 000 3.6V17H4v-3.2a2 2 0 000-3.6z"/><path d="M14 7.5v9" stroke-dasharray="2 2"/>`, more: `<circle cx="5.5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18.5" cy="12" r="1.6"/>`};
function mountDock() {
  if ($("#dock")) return; const n = document.createElement("nav"); n.id = "dock"; n.setAttribute("aria-label", "Main");
  n.innerHTML = [["tonight", STG.key === "nfl" ? "Games" : "Tonight"], ["props", "Lines"], ["ask", "Ask"], ["picks", "Picks"], ["more", "More"]].map(([k, l]) => `${k === "more" ? `<button type="button" data-more` : `<a href="#${k}"`} data-dk="${k}"><svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k]}</svg><span>${l}</span>${k === "more" ? "</button>" : "</a>"}`).join("");
  document.body.appendChild(n); document.body.classList.add("dock-on");
}
function markDock(h) { const k = h === "tonight" || h.startsWith("g-") ? "tonight" : h === "props" || h.startsWith("p-") ? "props" : h === "ask" ? "ask" : h === "picks" ? "picks" : "more"; document.querySelectorAll("#dock [data-dk]").forEach(a => { const on = a.dataset.dk === k; a.classList.toggle("on", on); if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }); }
function openMore() {
  const sh = $("#sheet"), sc = $("#scrim"); if (!sh.hidden) return; SHEET_RET = document.activeElement; SHEET_MODE = "more";
  let bks = [...new Set((D.nba.props || []).flatMap(r => (r.bk || []).map(b => b[0])))]; if (!bks.length) bks = ["draftkings", "fanduel", "betmgm", "betrivers", "betonlineag", "bovada"];   // no lines up yet: the books the feed usually has
  sh.innerHTML = `<div class="grab" aria-hidden="true"></div><div class="row"><h3 id="sheet-h" tabindex="-1">More</h3><button type="button" class="iconbtn" data-sclose aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
  <div class="mo">${[["results", "Results", "every call, right or wrong"], ["teams", "Teams", "form, rotations, matchups"], ["injuries", "Injuries", "who's out and who gains"], ["defense", "Defense", "what each team gives up"], ["record", "Record", "the model against the books"], ["lab", "Lab", "what worked and what failed"], ...(STG.more || [])].map(([k, t, s]) => `<a href="#${k}"><b>${t}</b><span>${s}</span></a>`).join("")}</div>
  ${bks.length ? `<h4 style="margin-top:22px">Your sportsbook</h4><p class="small muted" style="margin:4px 0 10px">Every call then shows that book's number too.</p><div class="chips">${bks.map(b => `<button type="button" class="chp${ME.book === b ? " on" : ""}" data-mybook="${esc(b)}" aria-pressed="${ME.book === b}">${esc(bookName(b))}</button>`).join("")}</div>` : ""}
  <h4 style="margin-top:22px">The other apps</h4><div class="btns" style="margin-top:8px">${STG.links.map(([l, u]) => `<a class="btn ghost" href="${u}" target="_blank" rel="noopener">${esc(l)}</a>`).join("")}</div>`;
  sh.hidden = false; sc.hidden = false; void sh.offsetWidth; sh.classList.add("on"); sc.classList.add("on"); document.body.style.overflow = "hidden";
  sh.querySelectorAll("[data-sclose]").forEach(b => b.onclick = closeSlip); const h = $("#sheet-h"); if (h) h.focus({preventScroll: true});
}
if (!window.__stgBound) {   // one listener for every stage button, whatever page drew it
  window.__stgBound = true;
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-newok],[data-show],[data-duel],[data-more],[data-star],[data-mybook],[data-bn],[data-badd],[data-brun],[data-lvq],[data-lvs]"); if (!b) return;
    const d = b.dataset;
    if ("newok" in d) { newSeen = true; try { localStorage.setItem(STG.key + "-new", NEWV); } catch (x) {} route(true); }
    else if ("show" in d) openShow(+d.show || 0); else if ("duel" in d) openDuel(); else if ("more" in d) openMore();
    else if (d.star) { e.preventDefault(); const i = ME.guys.indexOf(d.star); if (i >= 0) ME.guys.splice(i, 1); else ME.guys.unshift(d.star); ME.guys = ME.guys.slice(0, 12); saveMe(); toast(i >= 0 ? `Stopped following ${d.star}` : `Following ${d.star}: on your front page now`); route(true); }
    else if (d.mybook) { ME.book = ME.book === d.mybook ? "" : d.mybook; saveMe(); toast(ME.book ? `Your book: ${bookName(ME.book)}` : "No book set"); if (SHEET_MODE === "more" && !$("#sheet").hidden) document.querySelectorAll("#sheet [data-mybook]").forEach(x => { const on = x.dataset.mybook === ME.book; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); }); route(true); }
    else if (d.bn) { BLD.n = +d.bn; BLD.run = null; repaintBuilder(); }
    else if ("badd" in d) { let n = 0; bestLegs(BLD.n).forEach(r => { const L = rowLeg(r), dup = SLIP.findIndex(x => x.sport === L.sport && x.player === L.player && x.stat === L.stat); if (dup >= 0) SLIP.splice(dup, 1); if (SLIP.length < 10) { SLIP.push(L); n++; } }); saveSlip(); renderSlipBar(); toast(`${n} legs in your slip · all ${SLIP.length} ${pct(slipStats().best)}`, "Open", openSlip); }
    else if ("brun" in d) { const ps = bestLegs(BLD.n).map(r => side(r).pb); BLD.run = Array.from({length: 100}, () => ps.every(p => Math.random() < p) ? 1 : 0); repaintBuilder(); }
    else if (d.lvq) { const P0 = LV.q; LV.q = +d.lvq; if (LV.have != null) LV.have = Math.max(0, Math.round(LV.have * LV.q / P0)); rerenderLive(); }
    else if (d.lvs) { LV.have = Math.max(0, (LV.have || 0) + +d.lvs); rerenderLive(); }
  });
}
function repaintBuilder() { const b = $("#builder"); if (!b) return; const w = document.createElement("div"); w.innerHTML = builderHTML(); const c = b.nextElementSibling; if (c && w.children.length > 1) c.replaceWith(w.children[1]); }

/* ---------------- the Ask's share of all this: the rule in words, and four more tools ---------------- */
function ruleText() {   // the verdict rule and what it has really done, for both apps' Ask
  const K = rsData().T || {}, T = K["both 55%+"], did = k => K[k] && K[k].n >= 20 ? ` (those hit ${Math.round(K[k].hit * 100)}% of ${K[k].n})` : "", g = ((D.record || {}).by_sport || {})[STG.key] || (D.record || {}).all || {}, pc = v => Math.round(v * 100) + "%";
  return `- THE NUMBER: always lead with the REAL CHANCE (tools call it real_chance): three parts the books' no-vig chance, one part our model. It has been honest on graded book lines. Our model alone hasn't: it's a second opinion, not the headline.
- VERDICT: for any single pick the first line is "VERDICT: YES" or "VERDICT: NO", then the real chance. YES = the books AND our model both have that side at 55%+ (check_line's verdict_for_side already applies it)${T ? `; graded lines like that hit ${pc(T.hit)} of ${T.n} (the app said ${pc(T.said)})` : ""}. With no book number at all, YES needs the model alone at 60%+, and say nothing confirms it. If kind_record says paused, it's a NO: that kind of call keeps losing (give its record).
- For a NO, say which it is: too close, the books like it and our model doesn't${did("books yes, model no")}, only our model likes it${did("model yes, books no")}, or it leans the other way.
- If the model and the books are 10+ points apart, say so plainly${g.gap_n ? `: our side has won ${g.gap_model_won} of ${g.gap_n} of those` : ""}, so go by the real chance.
- Books hang different numbers on the same player. If the owner names a book or a number, check THAT number (every_book, check_line). ${ME.book ? `Their book is ${bookName(ME.book)}: use its number when it differs.` : ""} A number that sticks out from the rest is not a bargain: in the NBA those have hit about half the time.`;
}
if (typeof TOOLS !== "undefined" && !TOOLS.some(t => t.name === "every_book")) TOOLS.push(
  {name: "every_book", description: "Every sportsbook's own number for a player's stat, with the real chance of over and under at each one. Use it when the owner names a sportsbook or a number that differs from the main line.",
    inputSchema: {type: "object", properties: {player: {type: "string"}, stat: {type: "string"}}, required: ["player", "stat"]},
    execute(i) { const f = findOne(String(i.player)), st = normStat(i.stat), r = f && postedFor(f.name, st), P = r && playerOf(r); status(`Checking every book on ${i.player}…`); if (!r || !P) return {error: "No posted line for that player and stat."};
      return {player: f.name, stat: st, main_line: r.line, books: (r.bk || []).map(b => { const c = chanceAt(P.dist[st], +b[1], st); return {book: bookName(b[0]), line: b[1], real_chance_over: +c.over.toFixed(3), real_chance_under: +c.under.toFixed(3)}; }), owners_book: ME.book ? bookName(ME.book) : "not set"}; }},
  {name: "build_slip", description: "Build a slip of 2 to 5 legs from tonight's YES calls: the likeliest legs, one per player and per game, with the chance all hit (same-game links counted) and how slips built this way did on graded days. Use it when the owner asks for a parlay or a slip.",
    inputSchema: {type: "object", properties: {legs: {type: "number"}}, required: ["legs"]},
    execute(i) { const n = Math.max(2, Math.min(5, Math.round(Number(i.legs) || 2))), L = bestLegs(n), h = slipPast(n); status(`Building a ${n}-leg slip…`); if (L.length < 2) return {legs: [], note: "Not enough YES calls for a slip. Say so; don't stretch for legs."};
      return {legs: L.map(r => ({player: r.name || r.player, pick: callTxt(r), real_chance: +side(r).pb.toFixed(3), game: r.game})), chance_all_hit: +allChance(L.map(r => Object.assign(rowLeg(r), {p: side(r).pb}))).p.toFixed(4), past_slips_built_this_way: h.t ? `${h.w} of ${h.t} graded days hit` : "none graded yet", note: "Every leg added lowers the chance. Say how often it misses too."}; }},
  {name: "if_he_sits", description: "For a player with a questionable teammate: the real chance of his line if that teammate plays and if he sits.",
    inputSchema: {type: "object", properties: {player: {type: "string"}, stat: {type: "string"}}, required: ["player", "stat"]},
    execute(i) { const f = findOne(String(i.player)), r = f && postedFor(f.name, normStat(i.stat)); if (!r) return {error: "No posted line for that player and stat."}; if (!(r.q || []).length) return {note: "No questionable teammate was run for this line."};
      return {player: f.name, line: r.line, real_chance_over_if_he_plays: +r.blend.toFixed(3), without: r.q.map(q => ({teammate: q.name, real_chance_over: q.p, projection: q.mean}))}; }});
if (SP === "NBA" && typeof TOOLS !== "undefined" && !TOOLS.some(t => t.name === "live_check")) TOOLS.push(
  {name: "live_check", description: "During a game: the chance a player still gets there, from what he has at the end of the 1st, 2nd (halftime) or 3rd quarter. Points, rebounds or assists only. Tested on 14,000 real quarter breaks.",
    inputSchema: {type: "object", properties: {player: {type: "string"}, stat: {type: "string"}, line: {type: "number"}, has: {type: "number", description: "what he has so far"}, after_quarter: {type: "number", enum: [1, 2, 3]}}, required: ["player", "stat", "line", "has", "after_quarter"]},
    execute(i) { const f = findOne(String(i.player)), st = normStat(i.stat), r = f && propsOf(f.name)[0], P = r && playerOf(r); status(`Checking ${i.player} live…`); if (!P || !P.dist[st] || !LIVEK[st]) return {error: "Only points, rebounds and assists, for players on tonight's board."};
      const x = liveChance(meanOf(P.dist[st]), Number(i.has), Math.max(1, Math.min(3, Number(i.after_quarter))) / 4, Number(i.line), st); return {player: f.name, stat: st, line: i.line, has: i.has, chance_over: +x.over.toFixed(3), chance_under: +(1 - x.over).toFixed(3), on_pace_for: +x.end.toFixed(1), note: "It doesn't know about foul trouble, an injury or a blowout."}; }});
