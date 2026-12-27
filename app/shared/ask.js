/* ================= Ask: one pick or a whole slip; a queue; bet-slip screenshots (shared by the NBA, NFL and soccer apps) =================
   Each app defines before this block: SP, STATCODES, ASK_PH, askSugs(), rules(), TOOLS, findPlayers(), findOne(), normStat(), checkLine(),
   writeupData(), boardList(), propsOf(), playerOf(), gameOf(), chanceAt(), postedFor(), STAT, pickDate(r). */
const ASKM = {model: "claude-opus-5-6", label: "Opus 5.6", modelTier: "complex", effort: "high"};   // owner's request (Dec 22, 2026): Opus 5.6 for the Ask and every search
const askOpts = extra => Object.assign({model: ASKM.model, modelTier: ASKM.modelTier, effort: ASKM.effort}, extra || {});
let IMG_LIM = null;   // this view's image limits (bet-slip screenshots), only when it can send images
try { const v = localStorage.getItem(SP.toLowerCase() + "-asknews"); if (v != null) ASK.news = v === "1"; } catch (e) {}
const CAM = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.6"/></svg>`;
function askView() {
  const off = SAMPLE === null && window.__sampleChecked, nq = ASK.queue.length;
  return `<div class="lede"><h2>Ask Pickcheck</h2><p class="muted small">Send one pick or your whole slip: put each pick on its own line${IMG_LIM ? ", or add a screenshot of the bet slip" : ""}. Every pick gets its own verdict and write-up, and you get the chance they all hit. Ask what a coach said or how a team plans to play it and a reporter searches first. You can keep asking while it works; questions wait their turn. Runs on your Claude usage (${ASKM.label}).</p></div>
  ${off ? `<p class="note"><b>Ask isn't available here.</b> Open the app inside Claude (signed in) to use it.</p>` : ""}
  <div class="chat" id="chat">${ASK.turns.length ? ASK.turns.map(turnHTML).join("") : `<div class="sugs">${askSugs().map(s => `<button data-sug="${esc(s)}">${esc(s)}</button>`).join("")}</div>`}</div>
  <form class="askbar" id="askf">${IMG_LIM ? `<label class="btn ghost imgb" aria-label="Add a bet-slip screenshot">${CAM}<input type="file" id="askimg" accept="${esc((IMG_LIM.mediaTypes || ["image/png", "image/jpeg"]).join(","))}" multiple hidden></label>` : ""}<textarea id="askq" rows="2" placeholder="${esc(ASK_PH)}" aria-label="Ask">${esc(ASK.draft)}</textarea><button class="btn" id="asks" type="submit" ${off ? "disabled" : ""}>${ASK.busy ? "Queue" : "Ask"}</button></form>
  ${ASK.imgs.length ? `<p class="small" style="margin:0 0 6px">${ASK.imgs.length} screenshot${ASK.imgs.length > 1 ? "s" : ""} attached · <a href="#" id="askimgx">remove</a></p>` : ""}
  <div class="askopts">${SEARCH_OK ? `<label class="small"><input type="checkbox" id="asknews" ${ASK.news ? "checked" : ""}> Send a reporter for each pick first: what the coaches said about him and the game plan (slower)</label>` : ""}${ASK.busy ? `<button class="btn ghost" id="askx" type="button">Stop</button>` : ""}${ASK.turns.length && !ASK.busy ? `<button class="btn ghost" id="askclear" type="button">New conversation</button>` : ""}</div>
  <p class="tiny" id="askst" aria-live="polite">${esc(ASK.busy ? (ASK.status || "Thinking…") + (nq ? ` · ${nq} more waiting` : "") : "")}</p>`;
}
function turnHTML(t, ti) {
  if (t.role === "user") return `<div class="ub">${esc(t.content || "")}${t.imgs ? `<span class="ubx">+ ${t.imgs} screenshot${t.imgs > 1 ? "s" : ""}</span>` : ""}${t.queued ? `<span class="ubx">waiting its turn</span>` : ""}</div>`;
  if (t.kind === "multi") return multiHTML(t, ti);
  return `<div class="ab" data-ti="${ti}">${t.content ? md(t.content) : `<p class="muted">${esc(t.wait || "Thinking…")}</p>`}${t.error ? `<p class="small" style="color:var(--no)">${esc(t.error)}</p>` : ""}${t.truncated ? `<p class="tiny">Cut short: ask for less at a time.</p>` : ""}${t.done ? byLine(t.by) + srcsHTML(t.sources) : ""}</div>`;
}
function srcsHTML(L) {   // links the search really returned, never ESPN
  const S = (L || []).filter(s => repSafe(s.url)).slice(0, 8);
  return S.length ? `<div class="srcs"><p class="tiny">Reporter's sources</p>${S.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title || s.url)}</a>`).join("")}</div>` : "";
}
const byLine = by => `<p class="tiny" style="margin-top:8px">${by === ASKM.model ? `Answered by ${ASKM.label}` : `Answered by Claude's top model for your account (${ASKM.label} wasn't available)`}</p>`;
const PST = {waiting: "waiting its turn", news: "reporter out: coaches and the game plan…", thinking: "writing it up…", done: "", error: "didn't finish"};
/* The one number: the real chance = three parts books, one part model, in log-odds. YES = the books and the model both at 55%+ on that side; with no book
   number, the model alone at 60%+ (Dec 22, 2026; pickcheck/common.py). A kind the Results check has paused is never a YES. */
const BOTH_AT = .55, ALONE_AT = .6;
const lgc = p => Math.log(Math.min(.9995, Math.max(.0005, p)) / (1 - Math.min(.9995, Math.max(.0005, p))));
const MKW = typeof MK_W === "number" ? MK_W : .75;   // the books' share of the real chance (a page can set its own: soccer is half and half)
const modelIn = (ch, mk) => 1 / (1 + Math.exp(-(lgc(ch) - MKW * lgc(mk)) / (1 - MKW)));   // the model's own chance inside a real chance
function verdictOf(ch, mk, stat, side) {
  if (ch == null || (stat && pausedKind(stat, side))) return "NO";
  return (mk == null ? ch >= ALONE_AT : mk >= BOTH_AT - 1e-6 && modelIn(ch, mk) >= BOTH_AT - 1e-3) ? "YES" : "NO";
}
function verdictNote(ch, mk, stat, side) {
  if (ch == null) return "";
  const pz = stat ? pausedKind(stat, side) : null, m = mk == null ? null : modelIn(ch, mk);
  if (pz && (mk == null ? ch >= ALONE_AT : mk >= BOTH_AT && m >= BOTH_AT)) return `(paused: calls like it hit ${pct(pz[4])} of ${pz[3]} lately)`;
  if (mk == null) return ch >= ALONE_AT ? "(the model alone: no book number to confirm it)" : "(the model alone, under 60%)";
  return mk >= BOTH_AT && m >= BOTH_AT ? "(the books and the model agree)" : mk >= BOTH_AT ? `(the books like it, our model's only at ${pct(m)})` : m >= ALONE_AT ? `(only our model likes it: the books are at ${pct(mk)})` : "(too close: a YES needs both at 55%+)";
}
function mktFor(p) {   // the books' chance for this pick's side at the pick's own number
  const P = p.r && playerOf(p.r); if (!P) return null;
  if (typeof booksAt === "function") { const b = booksAt(P, p.stat, p.line, p.side); return b ? b.p : null; }
  const posted = postedFor(p.name, p.stat); return posted && posted.market != null && +posted.line === +p.line ? (p.side === "under" ? 1 - posted.market : posted.market) : null;
}
function pickChip(p) {
  if (!p.leg) return `<span class="tiny">${p.found ? "no model for this line" : "not on the board"}</span>`;
  return `<b>${pcx(p.leg.chance)}</b> ${verdictOf(p.leg.chance, mktFor(p), p.stat, p.side) === "YES" ? `<span class="chip yes">YES</span>` : `<span class="chip">NO</span>`}`;
}
function multiHTML(t, ti) {
  const legs = t.picks.map(p => p.leg).filter(Boolean), done = t.picks.filter(p => p.status === "done" || p.status === "error").length;
  const all = legs.length > 1 ? allChance(legs.map(l => Object.assign({}, l, {p: l.chance}))) : null;
  const yes = t.picks.filter(p => p.leg && verdictOf(p.leg.chance, mktFor(p), p.stat, p.side) === "YES").length;
  const one = t.picks.length === 1;
  return `<div class="ab mp" data-ti="${ti}"><div class="row"><b>${one ? "Your pick" : `${t.picks.length} picks · ${yes} YES`}</b><span class="tiny" id="mpd-${ti}">${done < t.picks.length ? (one ? "writing it up…" : `${done} of ${t.picks.length} written`) : one ? "written" : "all written"}</span></div>
    ${one ? "" : `<p class="tiny" style="margin:2px 0 8px">The real chance for each side right now; each card below has the write-up and the analytics.</p>`}
    <div class="mpl"${one ? " hidden" : ""}>${t.picks.map((p, i) => `<a href="#mp-${ti}-${i}" class="mpr" data-mpgo="${ti}-${i}"><span>${esc(p.label)}</span><span class="mpc" id="mpc-${ti}-${i}">${pickChip(p)}</span></a>`).join("")}</div>
    ${all ? `<p class="small" style="margin:10px 0 0">Chance all ${legs.length} hit: <b>${pct(all.p, 1)}</b>${all.linked ? ", counting the same-game links" : ", treating them as independent"}${legs.length < t.picks.length ? ` (the ${t.picks.length - legs.length} without a model chance left out)` : ""}</p>` : ""}
    ${legs.length ? `<div class="btns" style="margin-top:10px"><button type="button" class="btn ghost" data-mpslip="${ti}">Add ${legs.length > 1 ? `all ${legs.length}` : "it"} to slip</button>${DB && CAN_WRITE !== false ? `<button type="button" class="btn ghost" data-mptrack="${ti}">Track ${legs.length > 1 ? "all" : "it"}</button>` : ""}</div>` : ""}
    ${t.picks.map((p, i) => `<details class="fold mpd" id="mp-${ti}-${i}" data-mpi="${ti}-${i}"${p.open ? " open" : ""}><summary><span class="fo-t">${esc(p.label)}</span><span class="fo-s" id="mps-${ti}-${i}">${esc(PST[p.status] || "")}${p.status === "done" ? verdictLine(p) : ""}</span></summary><div class="fo-b">${betCard(p)}<div id="mpb-${ti}-${i}">${pickBody(p)}</div>${pickAnalytics(p)}</div></details>`).join("")}
    ${t.other ? `<p class="tiny" style="margin-top:10px">Your other question is answered next: "${esc(t.other)}"</p>` : ""}</div>`;
}
function betCard(p) {   // the bet card: who, the pick, the model's chance ring (market inside when the book line matches), the simulated games
  if (!p.r) return p.found ? "" : `<p class="note small">${esc(p.name)} isn't on this board (no game or no data here), so there's no card: the write-up below says what's known.</p>`;
  const P = playerOf(p.r), r = p.r; if (!P || !p.leg) return "";
  const g = gameOf(r.game_id), sd = p.side, d = P.dist[p.stat];
  const mk = mktFor(p), ch = p.leg.chance, vals = (P.last || []).slice(-10).map(x => valOf(x, p.stat)).filter(v => v != null), hits = vals.filter(v => sd === "over" ? v > p.line : v < p.line).length;
  return `<div class="sc bc" style="background:${teamBg(P.team)}">${betArt()}
    <div class="s-tag"><span>${esc(P.team)} ${r.home ? "vs" : "at"} ${esc(P.opp)}${g ? " · " + esc(g.when || g.tip) : ""}</span><span>${esc(P.pos || "")}</span></div>
    <div class="s-nm">${esc(p.name)}</div>
    <div class="s-pk">${esc(cap(sd))} ${num(p.line)} ${esc(STAT[p.stat] || p.stat)}</div>
    <div class="s-mid">${ringSVG(ch, mk, 96, 10)}<p>${mk != null ? `books <b>${pct(mk)}</b><br>model <b>${pct(modelIn(ch, mk))}</b>` : "the model alone"}<br>projection ${num(meanOf(d), meanOf(d) >= 10 ? 1 : 2)}<br><b>${verdictOf(ch, mk, p.stat, sd)}</b> ${verdictNote(ch, mk, p.stat, sd)}</p></div>
    <div class="s-hist">${miniHist(d, p.line, sd)}</div>
    <div class="s-ft">${vals.length ? `last ${vals.length}: ${hits}/${vals.length} ${sd}` : "no recent games"}${P.status ? " · " + esc(P.status) : ""}</div>${realCheck(ch, mk, p.stat, sd)}</div>`;
}
function realCheck(ch, mk, stat, sd) {   // the record beside the card: how calls of this kind have really done, and what a lone model 60% has been worth
  const RL = ((D.record || {}).real_lines || {})[SP.toLowerCase()], out = [], k = stat ? kindOf(stat, sd) : null;
  if (k && (k.n >= 20 || k.yes_n >= 5)) out.push(verdictOf(ch, mk, stat, sd) === "YES" && k.yes_n >= 5 ? `YES calls like this are ${recTxt({w: k.yes_hit, n: k.yes_n})}` : `leans like this have hit ${pct(k.hit)} of ${k.n}`);
  if (mk == null && RL && RL.model60) out.push(`with no book number to check it, remember our model's lone 60%+ calls have hit ${Math.round(RL.model60.hit * 100)}% of ${RL.model60.n}`);
  return out.length ? `<div class="s-ft" style="margin-top:4px;opacity:1"><b>On real lines:</b> ${out.join("; ")}</div>` : "";
}
function pickAnalytics(p) {   // the hit rates at this line, his role, what the opponent allows
  if (!p.r) return "";
  const P = playerOf(p.r); if (!P || !P.dist || !P.dist[p.stat]) return "";
  return `<div class="pa"><div class="sec" style="margin:18px 0 6px"><h3>The analytics</h3></div>${repNotesHTML(p.name, p.r.game_id)}${hitGridHTML(P, p.stat, p.line, p.side, p.r.opp, p.r.home)}${roleHTML(P, true)}${advHTML(P)}${dvpHTML(P, p.stat, p.r.opp)}</div>`;
}
const verdictLine = p => { const m = /VERDICT:\s*(YES|NO)[^\n]*/i.exec(p.content || ""); return m ? esc(m[0].replace(/\*+/g, "").slice(0, 90)) : "written · tap to read"; };
function pickBody(p) {
  return (p.content ? md(p.content) : `<p class="muted small">${esc(PST[p.status] || "")}</p>`) + (p.error ? `<p class="small" style="color:var(--no)">${esc(p.error)}</p>` : "")
    + (p.truncated ? `<p class="tiny">Cut short.</p>` : "") + (p.status === "done" ? byLine(p.by) + srcsHTML(p.sources) : "");
}
function paintPick(ti, i) {   // update one pick in place while it streams (no re-render of the chat)
  const t = ASK.turns[ti], p = t && t.picks && t.picks[i]; if (!p || cur() !== "ask") return;
  const b = document.getElementById(`mpb-${ti}-${i}`), s = document.getElementById(`mps-${ti}-${i}`), d = document.getElementById(`mpd-${ti}`);
  if (b) b.innerHTML = pickBody(p);
  if (s) s.innerHTML = esc(PST[p.status] || "") + (p.status === "done" ? verdictLine(p) : "");
  if (d) { const n = t.picks.filter(x => x.status === "done" || x.status === "error").length; d.textContent = n < t.picks.length ? `${n} of ${t.picks.length} written` : "all written"; }
}
function paintTurn(ti) { const el = document.querySelector(`#chat [data-ti="${ti}"]`); if (el && cur() === "ask") { el.outerHTML = turnHTML(ASK.turns[ti], ti); bindMulti(); } }
function paintStatus() { const el = $("#askst"); if (el) el.textContent = ASK.busy ? (ASK.status || "Thinking…") + (ASK.queue.length ? ` · ${ASK.queue.length} more waiting` : "") : ""; }
function status(t) { ASK.status = t; paintStatus(); }
const ERR = {not_granted: "You didn't allow this app to use Claude.", sampling_disabled: "Claude isn't available for this account here.", rate_limited: "Too many requests or your usage limit: try again later.",
  session_expired: "Sign in to Claude again, then retry.", refused: "Claude declined this one: try wording it differently.", empty_completion: "No answer came back: try again with less at once.",
  prompt_too_large: "That was too much at once: send fewer picks.", image_rejected: "That screenshot couldn't be read: try a PNG or JPEG, or type the picks.", images_unavailable: "Screenshots aren't available in this view: type the picks.",
  upstream_error: "The connection dropped: try again.", invalid_json: "Couldn't split that into picks: put one pick per line."};
const PICK_RE = /\b(over|under|o|u)\s*\d|\d+(\.\d+)?\s*\+|\banytime\b|\bto score\b/gi;
const PICKW = /\d|\bover\b|\bunder\b|score|scorer|\bgoal|\btd\b|touchdown|assist|carded|\bcard\b|booked|threes|points|rebounds|yards|receptions|catches|anytime/i;
function namesIn(q) {   // board players whose first or last name appears as a word in the message
  const t = " " + slug(q).replace(/-/g, " ") + " ";
  return [...new Set((D.nba.props || []).map(r => r.name || r.player))].filter(n => slug(n).split("-").some(w => w.length >= 3 && t.includes(" " + w + " ")));
}
const COMPARE = /\bor\b|\bvs\.?\b|\bversus\b|\bbetter\b|\bwhich\b|\bcompare\b|\bmore likely\b|\bbest of\b/i;
function looksCompare(q) { return COMPARE.test(q) && namesIn(q).length > 0 && (q.match(/\d+(\.\d+)?/g) || []).length < 2; }   // "LeBron rebounds or assists?": the analyst answers it with compare_lines
function starAsk() {   // a comparison question about one of the board's biggest names, as a suggestion
  const n = {}; (D.nba.props || []).filter(isLive).forEach(r => { const k = r.name || r.player; (n[k] = n[k] || []).push(r); });
  const t = Object.entries(n).filter(([, L]) => L.length >= 2 && L.length <= 4).sort((a, b) => Math.max(...b[1].map(r => r.line)) - Math.max(...a[1].map(r => r.line)))[0];
  return t ? `${t[0]}: ${t[1].slice(0, 3).map(r => STAT[r.stat] || r.stat).join(" or ")}?` : "";
}
function looksPick(q) { return (PICKW.test(q) && namesIn(q).length > 0) || looksMulti(q); }   // names a player and a stat: parse it into picks (one pick gets a bet card too)
function looksMulti(q) { const lines = q.split(/\n|;/).filter(s => /\d|anytime|score/i.test(s)); return lines.length >= 2 || (q.match(PICK_RE) || []).length >= 2; }
function pickLeg(name, stat, line, sd) {   // the app's own chance for a pick, as a slip leg
  const rs = propsOf(name); if (!rs.length || line == null || isNaN(line)) return null;
  const r = rs.find(x => x.stat === stat) || rs[0], P = playerOf(r);
  if (!P || !P.dist || !P.dist[stat]) return null;
  const c = chanceAt(P.dist[stat], +line, stat); if (!c) return null;
  const g = gameOf(r.game_id);
  return {id: slug(`${SP.toLowerCase()} ${name} ${stat} ${sd} ${line}`), sport: SP, player: name, team: P.team, opp: P.opp, stat, side: sd, line: +line,
    chance: sd === "under" ? c.under : c.over, game: g ? `${g.away} @ ${g.home}` : `${P.team} vs ${P.opp}`, game_id: r.game_id, start: r.start, date: pickDate(r)};
}
function mkPick(x) {
  const f = findOne(String(x.player || "")), name = f ? f.name : String(x.player || "?"), stat = normStat(String(x.stat || "")), sd = /^u/i.test(String(x.side || "")) ? "under" : "over";
  const rs = f ? propsOf(name) : [], posted = rs.find(z => z.stat === stat), r = posted || rs[0] || null;
  const line = x.line == null || x.line === "" || isNaN(Number(x.line)) ? (posted ? +posted.line : NaN) : Number(x.line);   // no number given: the book's line
  return {name, stat, side: sd, line, found: !!f, r, leg: f ? pickLeg(name, stat, line, sd) : null,
    label: `${name} ${sd} ${isNaN(line) ? "" : num(line) + " "}${STAT[stat] || stat}`, status: "waiting", content: "", open: false};
}
async function parsePicks(q, imgs, signal) {
  const names = [...new Set((D.nba.props || []).map(r => r.name || r.player))].slice(0, 500);
  const prompt = `Extract every player prop pick from the owner's message${imgs.length ? " and the attached bet-slip screenshot(s)" : ""}. Sport: ${SP}. Stat codes: ${STATCODES}.
Players on this week's board (names in the message may be misspelled or voice-typed; use the board's spelling when one clearly matches): ${names.join(", ")}.
Reply with only JSON like {"picks": [{"player": "Full Name", "stat": "code", "side": "over", "line": 24.5}], "other": ""}.
Rules: "o"/"u" mean over/under; "N+" means over N-0.5 (so "2+ shots on target" is over 1.5); a pick with no side is over; anytime touchdown / to score is the atd or goal code, side over, line 0.5; keep the owner's order; a pick with no number gets "line": null; "other" holds any question that isn't a pick (else "").
Message: """${q || "(see the screenshot)"}"""`;
  return SAMPLE.json(prompt, askOpts({effort: "low", signal, ...(imgs.length ? {images: imgs} : {})}));
}
async function pool(items, n, fn) { let k = 0; const run = async () => { while (k < items.length) { const i = k++; await fn(items[i], i); } }; await Promise.all(Array.from({length: Math.min(n, items.length)}, run)); }
function priorTurns() {   // the last few exchanges as plain text (multi-pick answers as their verdict list)
  return ASK.turns.filter(t => !t.queued && ((t.role === "user" && t.content) || (t.role === "assistant" && (t.content || t.kind === "multi")) )).slice(-7, -1).map(t => t.kind === "multi"
    ? {role: "assistant", content: "Picks I checked:\n" + t.picks.map(p => `- ${p.label}: ${p.leg ? pct(p.leg.chance, 1) : "no model chance"}${p.content ? " · " + verdictLine(p) : ""}`).join("\n")}
    : {role: t.role, content: t.content});
}
function fallbackCtx(name, stat, line, sd) {   // for views that can't run tools: the app's data in the prompt
  const f = findOne(name); let ctx = "Board (top agreements):\n" + boardList({sort: "agree", limit: 12}).join("\n");
  if (f) ctx += `\n\nPlayer data:\n${JSON.stringify(checkLine(f.name, stat, line || ((postedFor(f.name, stat) || {}).line) || 0.5, sd))}`;
  return ctx.slice(0, 30000);
}
async function runPick(ti, i, ctl) {
  const t = ASK.turns[ti], p = t.picks[i];
  const g = p.leg ? p.leg.game : "";
  try {
    let news = "";
    const known = p.r ? repNotesFor(p.name, p.r.game_id) : [];
    if (ASK.news && SEARCH_OK && !known.length) {   // the game's reporter already covered him: no second search
      p.status = "news"; paintPick(ti, i);
      const r = await SAMPLE(beatPrompt(p.name, p.leg ? p.leg.team : "", p.leg ? p.leg.opp : "", g, p.stat), askOpts({webSearch: true, signal: ctl.signal}));
      news = r.text || ""; p.sources = r.sources || [];
    }
    p.status = "thinking"; paintPick(ti, i);
    let content = `${rules()}\n\nThe owner's pick: ${p.label}${g ? ` (${g})` : ""}.${p.leg ? ` The app's model has ${pct(p.leg.chance, 1)} for this side right now; check it with check_line.` : ""}`
      + (news ? `\n\nReporter's notes on him (searched just now: what the coaches said, his role, the game plan). Work them into the write-up: quote the coach with the outlet and say what it changes for this stat, or say it changes nothing:\n${news}` : "")
      + (p.r ? repContext(p.name, p.r.game_id) : "")
      + "\n\nAnswer this one pick only, in the owner's format.";
    const opts = askOpts({signal: ctl.signal, onText: ({text}) => { p.content = text; paintPick(ti, i); }});
    if (TOOLS_OK) opts.tools = TOOLS; else content += "\n\n(Data from the app, since lookups aren't available here:)\n" + fallbackCtx(p.name, p.stat, p.line, p.side);
    const res = await SAMPLE([{role: "user", content}], opts);
    p.content = res.text; p.truncated = res.truncated; p.by = res.modelApplied; p.status = "done";
  } catch (e) {
    p.content = (e && e.text) || p.content || "";
    if (e && e.code === "cancelled") { p.status = "error"; p.error = "Stopped."; }
    else { p.status = "error"; p.error = ERR[e && e.code] || "Something went wrong: try this pick again."; if (e && (e.code === "not_granted" || e.code === "sampling_disabled")) { SAMPLE = null; window.__sampleChecked = true; } }
  }
  if (i === 0 || t.picks.every(x => x.status === "done" || x.status === "error")) { if (i === 0 && !t.opened) { t.opened = true; p.open = true; } }
  paintPick(ti, i);
  const d = document.getElementById(`mp-${ti}-${i}`); if (d && p.open) d.open = true;
}
const PLANQ = /\b(coach(es|ing)?|said|says?|saying|quotes?|game[ -]?plans?|schemes?|press conferences?|shootaround|interviews?|news|latest|rumou?rs?|reporters?|lineups?|talk(s|ed|ing)? about|who (will |is |'s )?(guard|cover)(s|ing)?)\b/i;
const looksPlan = q => PLANQ.test(q) && !/\d|\bover\b|\bunder\b/i.test(q);   // "what did the coach say about his role?", not a pick
const todayET = () => new Date().toLocaleDateString("en-US", {timeZone: "America/New_York", weekday: "long", month: "long", day: "numeric", year: "numeric"});
function notesPrompt(q) {   // a reporter for a general question: what was really said, then the analyst answers with the app's numbers
  const C = repCfg(), G = (D.nba.games || []).map(g => `${C.title(g)} (${C.when(g)})`).join("; ");
  return `You are ${/^N/.test(C.sport) ? "an" : "a"} ${C.sport} beat reporter. Today is ${todayET()}. Games in the owner's app: ${G || "none right now"}.
The owner asks: """${q}"""
Find what people actually said or reported that answers it, newest first, the last ${C.days} days. Work out which head coaches are involved and search them by name ("<coach> said <opponent>", "<coach> press conference transcript", "<coach> postgame"). Team sites and local papers carry the full quotes.
Rules: someone's words go in quotation marks only when the page has them in quotation marks. Every bullet names who said it, the outlet and the day. Don't go looking for injuries unless the question is about one. Never use ESPN. No odds, picks or betting advice.
At most 8 short bullets, the ones that answer the question first. If nobody has said anything on it, say so in one line.`;
}
async function sendOne(q, ctl) {
  const ans = {role: "assistant", content: "", wait: "Thinking…"}; ASK.turns.push(ans); const ti = ASK.turns.length - 1;
  if (cur() === "ask") route(true);
  let notes = "";
  if (SEARCH_OK && PLANQ.test(q)) {
    ans.wait = "Reporter out: finding what was said…"; status("Reporter out…"); paintTurn(ti);
    try { const r = await SAMPLE(notesPrompt(q), askOpts({webSearch: true, signal: ctl.signal})); notes = r.text || ""; ans.sources = r.sources || []; }
    catch (e) { if (e && e.code === "cancelled") { ans.error = "Stopped."; paintTurn(ti); return; } }   // no search: the app's data still answers
    ans.wait = "Thinking…"; status("Writing it up…"); paintTurn(ti);
  }
  await loadCards().catch(() => {});
  let msgs = [{role: "user", content: rules()}, ...priorTurns(), {role: "user", content: q + (notes ? `\n\nReporter's notes (searched on the web just now). Answer from them first: quote people with the outlet and the day. Then say what it means for the lines it touches, using the tools for every number:\n${notes}` : "")}];
  msgs = msgs.filter((m, k) => !(k === 1 && m.role === "assistant"));
  for (let k = 1; k < msgs.length; k++) if (msgs[k].role === msgs[k - 1].role) { msgs[k - 1] = {role: msgs[k].role, content: msgs[k - 1].content + "\n\n" + msgs[k].content}; msgs.splice(k, 1); k--; }
  const opts = askOpts({signal: ctl.signal, onText: ({text}) => { ans.content = text; paintTurn(ti); }});
  if (TOOLS_OK) opts.tools = TOOLS;
  else { const f = findPlayers(q)[0]; msgs[msgs.length - 1] = {role: "user", content: q + "\n\n(Data from the app, since lookups aren't available:)\n" + fallbackCtx(f ? f.name : q, ((f && propsOf(f.name)[0]) || {}).stat, null, /under/i.test(q) ? "under" : "over")}; }
  try { const res = await SAMPLE(msgs, opts); ans.content = res.text; ans.truncated = res.truncated; ans.by = res.modelApplied; ans.done = true; }
  catch (e) { ans.content = (e && e.text) || ans.content || ""; if (!e || e.code !== "cancelled") ans.error = ERR[e && e.code] || "Something went wrong: try again."; if (e && (e.code === "not_granted" || e.code === "sampling_disabled")) { SAMPLE = null; window.__sampleChecked = true; } }
  paintTurn(ti);
}
async function runJob(job, ctl) {
  if (!job.imgs.length && (looksCompare(job.q) || looksPlan(job.q) || !looksPick(job.q))) return sendOne(job.q, ctl);
  status(job.imgs.length ? "Reading your slip…" : "Splitting your picks…");
  let parsed = null;
  try { parsed = await parsePicks(job.q, job.imgs, ctl.signal); }
  catch (e) {
    if (e && e.code === "cancelled") return;
    if (!job.imgs.length) return sendOne(job.q, ctl);
    ASK.turns.push({role: "assistant", content: "", error: ERR[e && e.code] || "Couldn't read that screenshot: type the picks instead."}); route(true); return;
  }
  const picks = (parsed && Array.isArray(parsed.picks) ? parsed.picks : []).filter(x => x && x.player).slice(0, 12);
  if (!picks.length) { if (job.q) return sendOne(job.q, ctl); ASK.turns.push({role: "assistant", content: "", error: "No picks found in that screenshot: type them, one per line."}); route(true); return; }
  const t = {role: "assistant", kind: "multi", picks: picks.map(mkPick), other: String((parsed && parsed.other) || "").trim().slice(0, 400)};
  if (t.picks.length <= 3) t.picks.forEach(p => { p.open = true; });
  ASK.turns.push(t); const ti = ASK.turns.length - 1;
  status(t.picks.length > 1 ? `Writing up ${t.picks.length} picks, two at a time…` : "Writing it up…"); route(true);
  await loadCards().catch(() => {});
  await pool(t.picks, 2, (p, i) => ctl.signal.aborted ? (p.status = "error", p.error = "Stopped.", paintPick(ti, i)) : runPick(ti, i, ctl));
  paintTurn(ti);
  if (t.other && !ctl.signal.aborted) await sendOne(t.other, ctl);
}
function submit(q) {
  q = String(q || "").trim(); const imgs = ASK.imgs.slice();
  if ((!q && !imgs.length) || !SAMPLE) return;
  ASK.draft = ""; ASK.imgs = [];
  const turn = {role: "user", content: q || "Check the picks in this screenshot", imgs: imgs.length, queued: ASK.busy};
  ASK.turns.push(turn); ASK.queue.push({q, imgs, turn});
  if (!ASK.busy) drain(); else { route(true); toast("Added: it runs when the current answer finishes"); }
}
async function drain() {
  ASK.busy = true;
  while (ASK.queue.length) {
    const job = ASK.queue.shift(); job.turn.queued = false;
    ASK.ctl = new AbortController(); ASK.status = "Thinking…"; route(true);
    try { await runJob(job, ASK.ctl); }
    catch (e) { console.error("Ask job failed", e); ASK.turns.push({role: "assistant", content: "", error: "Something went wrong with that question: try again, or ask one pick at a time."}); }
  }
  ASK.busy = false; ASK.status = ""; ASK.ctl = null; if (cur() === "ask") route(true); renderSlipBar();
}
function bindMulti() {
  M.querySelectorAll("details.mpd").forEach(d => d.ontoggle = () => { const [ti, i] = d.dataset.mpi.split("-").map(Number), p = ((ASK.turns[ti] || {}).picks || [])[i]; if (p) p.open = d.open; });
  M.querySelectorAll("[data-mpgo]").forEach(a => a.onclick = e => { e.preventDefault(); const d = document.getElementById("mp-" + a.dataset.mpgo); if (d) { d.open = true; d.scrollIntoView({block: "start", behavior: "smooth"}); } });
  M.querySelectorAll("[data-mpslip]").forEach(b => b.onclick = () => { const t = ASK.turns[+b.dataset.mpslip]; let n = 0;
    t.picks.forEach(p => { if (p.leg && !SLIP.some(x => x.id === p.leg.id)) { const dup = SLIP.findIndex(x => x.sport === p.leg.sport && x.player === p.leg.player && x.stat === p.leg.stat); if (dup >= 0) SLIP.splice(dup, 1); if (SLIP.length < 10) { SLIP.push(Object.assign({}, p.leg)); n++; } } });
    saveSlip(); renderSlipBar(); toast(n ? `Added ${n} to your slip · all ${SLIP.length} now ${pct(slipStats().best, 1)}` : "Already in your slip", "Open", openSlip); });
  M.querySelectorAll("[data-mptrack]").forEach(b => b.onclick = async () => { const t = ASK.turns[+b.dataset.mptrack]; if (!DB) return; b.disabled = true; b.textContent = "Saving…"; let ok = 0;
    for (const p of t.picks) { if (!p.leg) continue; const l = p.leg, mk = mktFor(p);
      try { await DB.collection("picks").doc(slug(`${l.date} ${l.player} ${l.stat} ${l.side} ${l.line}`)).set(pickDoc(l, l.chance, mk)); ok++; } catch (e) { if (e && e.code === "invalid_argument") { CAN_WRITE = false; break; } } }
    b.textContent = ok ? `Tracked ${ok} ✓` : "Couldn't save"; toast(ok ? `Tracked ${ok} in My picks` : "Couldn't save: this view may be read-only"); });
}
function bindAsk() {
  const f = $("#askf"), q = $("#askq");
  if (f) f.onsubmit = e => { e.preventDefault(); submit(q.value); };
  if (q) { q.oninput = () => { ASK.draft = q.value; }; q.onkeydown = e => { if (e.key === "Enter" && !e.shiftKey && !/\n/.test(q.value) && !looksMulti(q.value)) { e.preventDefault(); submit(q.value); } }; }
  const im = $("#askimg"); if (im) im.onchange = () => { const max = (IMG_LIM && IMG_LIM.maxCount) || 4; ASK.imgs = ASK.imgs.concat([...im.files]).slice(0, max); route(true); const n = $("#askq"); if (n) n.focus(); };
  const ix = $("#askimgx"); if (ix) ix.onclick = e => { e.preventDefault(); ASK.imgs = []; route(true); };
  const nw = $("#asknews"); if (nw) nw.onchange = () => { ASK.news = nw.checked; try { localStorage.setItem(SP.toLowerCase() + "-asknews", nw.checked ? "1" : "0"); } catch (e) {} };
  const x = $("#askx"); if (x) x.onclick = () => { ASK.queue.splice(0).forEach(j => { j.turn.queued = false; j.turn.content += " (stopped)"; }); if (ASK.ctl) ASK.ctl.abort(); };
  const c = $("#askclear"); if (c) c.onclick = () => { if (ASK.busy) return; ASK.turns = []; route(true); };
  M.querySelectorAll("[data-sug]").forEach(b => b.onclick = () => submit(b.dataset.sug));
  bindMulti();
  const chat = $("#chat"); if (chat && ASK.turns.length && ASK.scroll !== ASK.turns.length) { ASK.scroll = ASK.turns.length; chat.lastElementChild && chat.lastElementChild.scrollIntoView({block: "end"}); }
}
/* ---------------- Reporters (owner, Dec 20 and 22, 2026: "use a reporter for like game plans and anything the coach said,
   not injury reports"). One per game, on the viewer's Claude (Opus 5.6) with web search. It finds each coach, searches him by
   name, and brings back his words, each side's plan, who is being used differently, and which players that touches. The
   official injury report has its own tab, so a reporter never goes looking for injuries. Links are kept only when the search
   really returned that page. Cached on this device for the day; a build can also ship notes in game.reporter (same shape).
   Each app defines REPCFG = {sport, title(g), when(g), role, angles, days} before this block. ---------------- */
const REP = {busy: {}, err: {}, all: false};
const repCfg = () => Object.assign({sport: SP, title: x => `${x.away} at ${x.home}`, when: x => x.when || "", role: "lineups and roles", angles: "how each side means to play it", days: 4}, typeof REPCFG !== "undefined" ? REPCFG : {});
const repKey = () => `${SP.toLowerCase()}-plan-${(D && D.nba && D.nba.date) || ""}`;
function repStore() { try { return JSON.parse(localStorage.getItem(repKey()) || "{}") || {}; } catch (e) { return {}; } }
function repSave(gid, res) { try { const s = repStore(); s[gid] = res; localStorage.setItem(repKey(), JSON.stringify(s)); } catch (e) {} }
function repOf(gid) {
  const g = gameOf(gid), local = repStore()[gid], baked = g && g.reporter ? Object.assign({baked: true}, g.reporter) : null;
  if (local && baked) return String(local.at || "") >= String(baked.at || "") ? local : baked;
  return local || baked || null;
}
const noESPN = x => !/espn\./i.test(String(x.url || "")) && !/\bespn\b/i.test(String(x.source || ""));
const repSafe = u => /^https:\/\//i.test(String(u || "")) && !/espn\./i.test(String(u)) ? String(u) : null;
const repAgo = at => { const m = Math.round((Date.now() - new Date(at).getTime()) / 60000); return !isFinite(m) ? "" : m < 1 ? "just now" : m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`; };
const repStarted = g => g && g.start && new Date(g.start).getTime() < Date.now();
function repCount(R) { return R ? ["coach", "plan", "role_changes"].reduce((a, k) => a + (R[k] || []).length, 0) : 0; }
function repLast(t) {   // where the postgame quotes are: the team's last game
  const L = ((D.nba.teams || {})[t] || {}).recent || [], x = L[L.length - 1];
  return x && x.d && x.o && x.pts != null ? `${t} last played ${x.d} against ${x.o} (${x.pts > x.opp_pts ? "won" : "lost"} ${x.pts}-${x.opp_pts})` : "";
}
function repStars(g) {   // each side's biggest names tonight: the players with the largest lines for their stat
  const rows = (D.nba.props || []).filter(r => r.game_id === g.id && r.line != null && r.stat !== "atd"), top = {}, out = {};
  (D.nba.props || []).forEach(r => { top[r.stat] = Math.max(top[r.stat] || 0, +r.line || 0); });
  rows.forEach(r => { const n = r.name || r.player, v = top[r.stat] ? r.line / top[r.stat] : 0, k = r.team || "?"; out[k] = out[k] || {}; out[k][n] = Math.max(out[k][n] || 0, v); });
  const L = Object.values(out).flatMap(t => Object.entries(t).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]));
  return L.length ? L : [g.away, g.home].flatMap(t => repSquad(g, t).slice(0, 3));
}
function repSquad(g, t) {   // before the lines are up: a team's quarterback and its busiest players lately
  const R = ((D.nba.teams || {})[t] || {}).rotation || [];
  return [...new Set([(g.qbs || {})[t], ...R.filter(p => (p.min5 ?? p.min ?? 0) >= 3 && !/out|doubtful/i.test(p.status || "")).slice(0, 8).map(p => p.name)].filter(Boolean))];
}
const repReport = () => { const t = (D.nba.injury_report || {}).time; return t && !/not out/i.test(t) ? t : D.built_et || "the app's last update"; };
const REP_JSON = `{"summary": "two or three plain sentences: how each side means to play this one", "coach": [{"team": "", "who": "", "quote": "", "note": "", "source": "", "url": "", "time": ""}], "plan": [{"team": "", "note": "", "source": "", "url": "", "time": ""}], "role_changes": [{"player": "", "team": "", "change": "", "direction": "up | down | unclear", "who": "", "quote": "", "source": "", "url": "", "time": ""}], "affects": [{"player": "", "team": "", "stat": "", "direction": "up | down", "why": ""}], "late": [{"note": "", "source": "", "url": "", "time": ""}]}`;
function repPrompt(g) {
  const C = repCfg(), stars = repStars(g), last = [g.away, g.home].map(repLast).filter(Boolean).join("; ");
  const lined = [...new Set((D.nba.props || []).filter(r => r.game_id === g.id).map(r => r.name || r.player))].slice(0, 45), names = lined.length ? lined : [g.away, g.home].flatMap(t => repSquad(g, t));
  return `You are ${/^N/.test(C.sport) ? "an" : "a"} ${C.sport} beat reporter covering ${C.title(g)}, ${C.when(g)}. Today is ${todayET()}.
THE JOB: the game plan. What the coaches SAID about this game, how each side means to play it, and who is being used differently.
This is NOT an injury report. The app already has the official one. Don't search for injuries, don't list statuses, don't pad the answer with who is out.

HOW TO WORK (newest first, the last ${C.days} days)
1. Find each team's current head coach, then search him by name: "<coach> said <opponent>", "<coach> press conference transcript", "<coach> shootaround", "<coach> postgame".${last ? ` ${last}.` : ""} Team sites and local papers carry the full quotes. Coordinators and assistants count.
2. Search the matchup: ${stars.length ? `how each side plans to use or stop ${stars.join(", ")}; ` : ""}${C.angles}.
3. Search for role changes a coach explained or a beat reporter saw happen: ${C.role}.
4. A player talking about the plan counts when he says something specific.

RULES
- "quote": the speaker's exact words, only when the page shows them inside quotation marks. Otherwise leave it "" and put the point in "note". Never turn a paraphrase into a quote.
- "who": the speaker's name and job, like "Nick Nurse, head coach".
- "note": one plain sentence on what it means for how the game gets played.
- Every item needs the outlet, the page's URL and the day it was said. If you can't source it, leave it out.
- "affects": up to 6 players the items above touch, with the stat and which way, and a "why" that points to one of those items. No guesses that aren't tied to an item.
- "late": only when a page you already opened says someone was ruled out or cleared after ${repReport()}. Don't go looking for it. It's usually empty.
- Never use ESPN. No odds, picks, predictions or betting advice.
- Players this app tracks in this game: ${names.join(", ") || "none listed"}.
Answer with JSON only, in this shape: ${REP_JSON}
If nobody has talked about this game yet, return empty lists and say so in "summary", with what each coach has been stressing lately instead.`;
}
function beatPrompt(name, team, opp, g, stat) {   // one player: how he'll be used, from what people said
  const C = repCfg(), last = team ? repLast(team) : "";
  return `You are ${/^N/.test(C.sport) ? "an" : "a"} ${C.sport} beat reporter. The player: ${name}${team ? ` (${team})` : ""}${g ? `, next game ${g}` : opp ? `, next against ${opp}` : ""}. Today is ${todayET()}.
Find out how he'll be USED in this game, from what people said${stat ? ` (the question is his ${STAT[stat] || stat})` : ""}. In this order, newest first, the last ${C.days} days:
1. His coach on him: find who coaches ${team || "his team"} now and search that name together with ${name}'s: his role, his minutes or touches, this matchup.${last ? ` ${last}.` : ""}
2. The other side on stopping him: what their coach or players said, who usually guards him, how they defend players like him.
3. The plan around him: ${C.angles}; lineup or role changes a coach explained.
This is NOT an injury report: the app already has the official one. Don't search for injuries and don't list statuses. Only if a page you already opened says he or a key teammate was ruled out or cleared after ${repReport()}, add one line starting "Late change:".
Put a coach's words in quotation marks only when the page has them in quotation marks. Each bullet names the speaker, the outlet and the day. Never use ESPN. No odds, picks or betting advice.
At most 6 short bullets, the most useful for his ${STAT[stat] || "game"} first. If nobody has said anything new about him, say that in one line and give the team's plan instead.`;
}
function jsonFrom(t) {   // the reply as data: the whole of it, a fenced block, or from the first { to the last }
  t = String(t || "").replace(/<\/?cite[^>]*>/gi, "");
  const f = /```(?:json)?\s*([\s\S]*?)```/.exec(t);
  for (const c of [t, f && f[1], t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)]) { if (!c) continue; try { const v = JSON.parse(c); if (v && typeof v === "object") return v; } catch (e) {} }
  return null;
}
const urlKey = u => { try { const x = new URL(String(u)); return (x.hostname.replace(/^(www|m|amp)\./, "") + x.pathname.replace(/\/(amp)?\/?$/, "")).toLowerCase(); } catch (e) { return ""; } };
const INJ_ONLY = /\b(questionable|doubtful|probable|injury report|listed as|game-time decision|did not practice|limited (in )?practice|day-to-day)\b/i;
function repClean(v, sources) {   // keep what is sourced and on topic; drop links the search didn't return
  const seen = new Set((sources || []).map(s => urlKey(s.url)).filter(Boolean)), S = (x, n) => String(x == null ? "" : x).slice(0, n || 400);
  const L = (k, n) => (Array.isArray(v && v[k]) ? v[k] : []).filter(x => x && typeof x === "object" && noESPN(x)).slice(0, n)
    .map(x => { const o = {}; Object.keys(x).forEach(f => { o[f] = S(x[f], f === "quote" ? 600 : 400); }); if (o.url && seen.size && !seen.has(urlKey(o.url))) o.url = ""; return o; });
  const onPlan = x => x.quote || !INJ_ONLY.test(`${x.note} ${x.change}`);
  return {summary: S(v && v.summary, 700), coach: L("coach", 10).filter(x => (x.quote || x.note) && onPlan(x)), plan: L("plan", 10).filter(x => x.note && onPlan(x)),
    role_changes: L("role_changes", 12).filter(x => x.player && x.change), affects: L("affects", 6).filter(x => x.player && x.stat), late: L("late", 3).filter(x => x.note)};
}
async function runReporter(gid) {
  const g = gameOf(gid); if (!g || REP.busy[gid]) return;
  if (!SAMPLE) { REP.err[gid] = "Reporters need the app opened inside Claude."; repPaint(gid); return; }
  if (!SEARCH_OK) { REP.err[gid] = "Web search isn't available here, so a reporter can't go out."; repPaint(gid); return; }
  REP.busy[gid] = true; delete REP.err[gid]; repPaint(gid);
  try {
    const res = await SAMPLE(repPrompt(g), askOpts({webSearch: true, cache: false})), v = jsonFrom(res.text);
    const R = v ? repClean(v, res.sources) : {summary: String(res.text || "").slice(0, 1200), coach: [], plan: [], role_changes: [], affects: [], late: []};
    repSave(gid, Object.assign({at: new Date().toISOString(), by: res.modelApplied || null}, R));
  } catch (e) {
    REP.err[gid] = ERR[e && e.code] || "The reporter didn't finish: try again in a minute.";
    if (e && (e.code === "not_granted" || e.code === "sampling_disabled")) SAMPLE = null;
  }
  REP.busy[gid] = false; repPaint(gid);
}
async function runAllReporters() {
  if (REP.all) return;
  const G = (D.nba.games || []).filter(g => !repStarted(g) && !REP.busy[g.id]);
  REP.all = true; repPaint();
  await pool(G, 2, g => runReporter(g.id));
  REP.all = false; repPaint();
  const n = G.reduce((a, g) => a + repCount(repOf(g.id)), 0);
  toast(`Reporters covered ${G.length} game${G.length === 1 ? "" : "s"}: ${n} note${n === 1 ? "" : "s"} on the plans`);
}
function repPaint(gid) {   // refresh whatever reporter blocks are on screen
  const sec = document.getElementById("repsec"); if (sec) sec.innerHTML = repSectionInner();
  if (gid) { const c = document.getElementById("rep-" + gid); if (c) c.outerHTML = repCardHTML(gameOf(gid)); }
}
const repSrc = x => { const u = repSafe(x.url), t = `${x.source ? esc(x.source) : "source not named"}${x.time ? " · " + esc(x.time) : ""}`; return `<span class="tiny rps">${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${t}</a>` : t}</span>`; };
const repDir = d => /^up/i.test(d || "") ? "up" : /^down/i.test(d || "") ? "dn" : "";
const repQuote = (x, who) => x.quote ? `<blockquote class="rpq">“${esc(String(x.quote).replace(/^["“]+|["”]+$/g, ""))}”${who && x.who ? `<cite>${esc(x.who)}${x.team ? ", " + esc(x.team) : ""}</cite>` : ""}</blockquote>` : "";
function repItem(x, kind) {
  if (kind === "coach") return `<div class="rpi">${repQuote(x, true) || (x.who ? `<b>${esc(x.who)}</b>${x.team ? ` <span class="tiny">${esc(x.team)}</span>` : ""} ` : x.team ? `<b>${esc(x.team)}</b> ` : "")}${x.note ? `<span class="rpn">${esc(x.note)}</span>` : ""}${repSrc(x)}</div>`;
  if (kind === "role") { const d = repDir(x.direction);
    return `<div class="rpi"><span class="rchip ${d}">role ${d === "up" ? "↑" : d === "dn" ? "↓" : "?"}</span><b>${esc(x.player)}</b>${x.team ? ` <span class="tiny">${esc(x.team)}</span>` : ""} ${esc(x.change)}${repQuote(x, true)}${repSrc(x)}</div>`; }
  return `<div class="rpi">${x.team ? `<b>${esc(x.team)}</b> ` : ""}${esc(x.note || "")}${repSrc(x)}</div>`;
}
function repTouch(x) {   // a player the plan touches: links to his page when he's on the board
  const f = findOne(x.player), r = f && propsOf(f.name)[0], d = repDir(x.direction);
  return `<div class="rpt"><span class="rchip ${d}">${esc(x.stat)} ${d === "up" ? "↑" : d === "dn" ? "↓" : ""}</span><span>${r ? `<a href="#p-${propKey(propsOf(f.name).find(z => z.stat === normStat(x.stat)) || r)}"><b>${esc(f.name)}</b></a>` : `<b>${esc(x.player)}</b>`} ${x.why ? `<span class="small">${esc(x.why)}</span>` : ""}</span></div>`;
}
function repBodyHTML(R) {
  const part = (t, L, k) => L && L.length ? `<div class="rph">${esc(t)}</div>${L.map(x => repItem(x, k)).join("")}` : "";
  const body = part("What the coaches said", R.coach, "coach") + part("The game plan", R.plan, "plan") + part("Roles going up or down", R.role_changes, "role")
    + ((R.affects || []).length ? `<div class="rph">Who it touches</div>${R.affects.map(repTouch).join("")}<p class="tiny" style="margin:6px 0 0">The reporter's read of the notes above, not the model's number.</p>` : "") + part(`Changed since ${repReport()}`, R.late, "late");
  return `${R.summary ? `<p class="rps0">${esc(R.summary)}</p>` : ""}${body || `<p class="muted small">No quotes or plan news on this game yet. Try again closer to game time.</p>`}`;
}
function repCardHTML(g) {   // the Game plan pane on a game page
  if (!g) return "";
  const R = repOf(g.id), busy = REP.busy[g.id], err = REP.err[g.id];
  return `<div class="card rep" id="rep-${esc(g.id)}"><div class="row"><b>Game plan</b><span class="tiny">${busy ? "reporter out…" : R ? `reported ${repAgo(R.at)}${R.baked ? " (with the app's last update)" : ""}` : "no reporter sent yet"}</span></div>
  <p class="tiny" style="margin:6px 0 10px">A reporter finds what the coaches said, how each side plans to play it and whose role is changing, each with its source. Injuries have their own tab. Runs on your Claude (${ASKM.label}) with web search, one to two minutes.</p>
  <button type="button" class="btn${R ? " ghost" : ""}" data-rep="${esc(g.id)}"${busy ? " disabled" : ""}>${busy ? "Reporting…" : R ? "Send the reporter again" : "Send a reporter"}</button>
  ${err ? `<p class="small" style="color:var(--no);margin:8px 0 0">${esc(err)}</p>` : ""}${R ? repBodyHTML(R) : ""}</div>`;
}
function repSectionInner() {
  const G = (D.nba.games || []).filter(g => !repStarted(g)), C = repCfg();
  if (!G.length) return "";
  const done = G.filter(g => repOf(g.id)).length;
  return `<div class="row"><b>${done ? `${done} of ${G.length} game${G.length === 1 ? "" : "s"} covered` : "No reporters out yet"}</b><button type="button" class="btn${REP.all ? "" : " ghost"}" data-repall${REP.all ? " disabled" : ""}>${REP.all ? "Reporting…" : "Send one to every game"}</button></div>
  <p class="tiny" style="margin:6px 0 8px">Tap a game to send one to that game only. Uses your Claude usage (${ASKM.label}).</p>
  <div class="replist">${G.map(g => { const R = repOf(g.id), n = repCount(R), q = R ? (R.coach || []).filter(x => x.quote).length : 0, up = R ? (R.role_changes || []).filter(x => repDir(x.direction) === "up").length : 0, dn = R ? (R.role_changes || []).filter(x => repDir(x.direction) === "dn").length : 0;
    const st = REP.busy[g.id] ? "reporting…" : REP.err[g.id] ? "didn't finish" : R ? (n ? `${q ? `${q} quote${q === 1 ? "" : "s"}` : `${n} note${n === 1 ? "" : "s"}`}${up ? ` · ${up} role ↑` : ""}${dn ? ` · ${dn} role ↓` : ""}` : "nothing said yet") : "send a reporter ›";
    return `<a class="reprow" href="#g-${esc(g.id)}" data-gpane="reporter"${R || REP.busy[g.id] ? "" : ` data-repgo="${esc(g.id)}"`}><span>${esc(C.title(g))}</span><span class="tiny">${esc(st)}</span></a>`; }).join("")}</div>`;
}
function repSectionHTML() {   // the Game plans card on the front page
  const inner = repSectionInner(); if (!inner) return "";
  return `<div class="sec"><h3>Game plans</h3><span>what the coaches said, how each side plans to play it, whose role is changing</span></div><div class="card" id="repsec">${inner}</div>`;
}
function repNotesFor(name, gid) {   // everything reporters said that names this player: [kind, item, notes]
  const nm = slug(name), last = nm.split("-").filter(w => !/^(jr|sr|ii|iii|iv)$/.test(w)).pop(), out = [];
  const isHim = p => { const s = slug(p || ""); return s && (s === nm || (last.length > 3 && s.split("-").includes(last) && s.split("-")[0][0] === nm[0])); };
  const names = t => last.length > 3 && ("-" + slug(t || "") + "-").includes("-" + last + "-");
  (D.nba.games || []).filter(g => !gid || g.id === gid).forEach(g => { const R = repOf(g.id); if (!R) return;
    (R.role_changes || []).forEach(x => { if (isHim(x.player)) out.push(["role", x, R]); });
    (R.coach || []).forEach(x => { if (names(`${x.quote} ${x.note}`)) out.push(["coach", x, R]); });
    (R.plan || []).forEach(x => { if (names(x.note)) out.push(["plan", x, R]); });
    (R.affects || []).forEach(x => { if (isHim(x.player)) out.push(["touch", x, R]); }); });
  return out;
}
function repNotesHTML(name, gid) {
  const N = repNotesFor(name, gid); if (!N.length) return "";
  return `<div class="card rep"><div class="row"><b>From the reporters</b><span class="tiny">${repAgo(N[0][2].at)}</span></div>${N.map(([k, x]) => k === "touch" ? repTouch(x) : repItem(x, k)).join("")}</div>`;
}
function newsChip(r) {   // a Props row's flag when a reporter's notes name this player
  const N = repNotesFor(r.name || r.player, r.game_id); if (!N.length) return "";
  const D_ = N.filter(([k, x]) => k === "role" || (k === "touch" && normStat(x.stat) === r.stat)).map(([, x]) => repDir(x.direction)), up = D_.includes("up"), dn = D_.includes("dn");
  return ` · <b class="${up && !dn ? "up" : dn && !up ? "dn" : ""}">plan${up && !dn ? " ↑" : dn && !up ? " ↓" : ""}</b>`;
}
function planNotes(gid) {   // a game's reporter notes as plain lines, for the game_report tool
  const R = repOf(gid); if (!R || !repCount(R)) return undefined;
  const line = x => `${x.player || x.team || ""}${x.who ? ` (${x.who})` : ""}: ${x.quote ? `"${x.quote}" ` : ""}${x.change || x.note || ""} [${x.source || "?"}${x.time ? ", " + x.time : ""}]`.replace(/\s+/g, " ").trim();
  return {reported: repAgo(R.at), summary: R.summary, coaches: (R.coach || []).slice(0, 6).map(line), plans: (R.plan || []).slice(0, 6).map(line), roles: (R.role_changes || []).slice(0, 8).map(line)};
}
function askFromSearch(q) {   // the search box: anything that isn't a name goes to the Ask
  q = String(q || "").trim(); if (!q || !SAMPLE) return; if (cur() !== "ask") location.hash = "#ask"; submit(q);
}
const askRow = q => SAMPLE && String(q || "").trim().length >= 3 ? `<a href="#ask" data-askq="${esc(String(q).trim())}"><b>Ask: “${esc(String(q).trim().slice(0, 60))}”</b><span class="tiny">${ASKM.label}</span></a>` : "";
function repContext(name, gid) {   // reporter notes for the Ask's write-up prompt
  const g = gameOf(gid), R = g ? repOf(g.id) : null; if (!R) return "";
  const line = x => `${x.player || x.team || ""}${x.who ? ` (${x.who})` : ""}: ${x.quote ? `"${x.quote}" ` : ""}${x.change || x.note || ""} [${x.source || "?"}${x.time ? ", " + x.time : ""}]`.replace(/\s+/g, " ").trim();
  const mine = repNotesFor(name, g.id).filter(([k]) => k !== "touch").map(([, x]) => line(x));
  return `\n\nReporter's notes on this game's plan (${repAgo(R.at)}; from the web, with sources). Use the coach's words when they bear on this stat and say what they change, or that they change nothing:\n${R.summary || ""}${mine.length ? "\nAbout this player: " + mine.join(" | ") : ""}\n`
    + ["coach", "plan", "role_changes"].map(k => (R[k] || []).slice(0, 6).map(line).join(" | ")).filter(Boolean).join("\n");
}
async function beatCheck(btn) {   // the player page's own reporter
  const [name, team, opp] = btn.dataset.news.split("|"), out = $("#newsout"), note = $("#newsnote"), key = `${repKey()}-p-${slug(name)}`;
  if (!SAMPLE) { note.textContent = "Reporters need the app opened inside Claude."; return; }
  if (!SEARCH_OK) { note.textContent = "Web search isn't available in this view."; return; }
  btn.disabled = true; btn.textContent = "Reporting…"; out.innerHTML = `<p class="muted small">Finding what the coaches said about him and how he'll be used…</p>`;
  const r = propsOf(name)[0], g = r && gameOf(r.game_id);
  try {
    const res = await SAMPLE(beatPrompt(name, team, opp, g ? repCfg().title(g) : "", LAB.stat || (r && r.stat)), askOpts({webSearch: true, cache: false, onText: ({text}) => { out.innerHTML = md(text); }}));
    const x = {at: new Date().toISOString(), text: res.text, by: res.modelApplied || null, src: (res.sources || []).filter(s => repSafe(s.url)).slice(0, 8).map(s => ({url: s.url, title: String(s.title || s.url).slice(0, 140)}))};
    try { localStorage.setItem(key, JSON.stringify(x)); } catch (e) {}
    out.innerHTML = beatHTML(x);
  } catch (e) { out.innerHTML = `<p class="small" style="color:var(--no)">${esc(ERR[e && e.code] || "The reporter didn't finish: try again in a minute.")}</p>`; }
  finally { btn.disabled = false; btn.textContent = "Send again"; }
}
const beatHTML = x => `${md(x.text)}<p class="tiny">Reported ${repAgo(x.at)}</p>${x.src.length ? `<div class="srcs"><p class="tiny">Sources</p>${x.src.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>`).join("")}</div>` : ""}`;
function beatCard(r) {   // the reporter card on a player's Write-up tab (keeps today's report on this device)
  const name = r.name || r.player; let x = null; try { x = JSON.parse(localStorage.getItem(`${repKey()}-p-${slug(name)}`) || "null"); } catch (e) {}
  return `${repNotesHTML(name, r.game_id)}<div class="card rep" id="newsbox"><div class="row"><b>Reporter on ${esc(name)}</b><button class="btn ghost" id="newsbtn" data-news="${esc(name)}|${esc(r.team)}|${esc(r.opp)}">${x ? "Send again" : "Send a reporter"}</button></div><p class="tiny" id="newsnote">What the coaches said about him, how he'll be used and how the other side plans to stop him. Uses your Claude usage (${ASKM.label}).</p><div id="newsout">${x && x.text ? beatHTML(x) : ""}</div></div>`;
}
if (!window.__repBound) {   // one listener for every reporter button, whatever page drew it
  window.__repBound = true;
  document.addEventListener("click", e => {
    const a = e.target.closest && e.target.closest("[data-askq]"); if (a) { e.preventDefault(); askFromSearch(a.dataset.askq); return; }
    const go = e.target.closest && e.target.closest("[data-gpane]"); if (go) { PANE.game = go.dataset.gpane; if (go.dataset.repgo) runReporter(go.dataset.repgo); return; }   // the link still opens the game
    const b = e.target.closest && e.target.closest("[data-rep],[data-repall]"); if (!b) return;
    e.preventDefault();
    if (b.hasAttribute("data-repall")) runAllReporters(); else runReporter(b.dataset.rep);
  });
}
