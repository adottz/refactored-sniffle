/* ================= Ask: one pick or a whole slip; a queue; bet-slip screenshots (shared by the NBA, NFL and soccer apps) =================
   Each app defines before this block: SP, STATCODES, ASK_PH, askSugs(), rules(), TOOLS, findPlayers(), findOne(), normStat(), checkLine(),
   writeupData(), boardList(), propsOf(), playerOf(), gameOf(), chanceAt(), postedFor(), STAT, pickDate(r). */
const ASKM = {model: "claude-opus-5-5", modelTier: "complex", effort: "high"};   // owner's request (Dec 19-20, 2026): Opus 5.5 at high effort
const askOpts = extra => Object.assign({model: ASKM.model, modelTier: ASKM.modelTier, effort: ASKM.effort}, extra || {});
let IMG_LIM = null;   // this view's image limits (bet-slip screenshots), only when it can send images
try { const v = localStorage.getItem(SP.toLowerCase() + "-asknews"); if (v != null) ASK.news = v === "1"; } catch (e) {}
const CAM = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.6"/></svg>`;
function askView() {
  const off = SAMPLE === null && window.__sampleChecked, nq = ASK.queue.length;
  return `<div class="lede"><h2>Ask Pickcheck</h2><p class="muted small">Send one pick or your whole slip: put each pick on its own line${IMG_LIM ? ", or add a screenshot of the bet slip" : ""}. Every pick gets its own verdict and write-up, and you get the chance they all hit. You can keep asking while it works; questions wait their turn. Runs on your Claude usage (Opus 5.5).</p></div>
  ${off ? `<p class="note"><b>Ask isn't available here.</b> Open the app inside Claude (signed in) to use it.</p>` : ""}
  <div class="chat" id="chat">${ASK.turns.length ? ASK.turns.map(turnHTML).join("") : `<div class="sugs">${askSugs().map(s => `<button data-sug="${esc(s)}">${esc(s)}</button>`).join("")}</div>`}</div>
  <form class="askbar" id="askf">${IMG_LIM ? `<label class="btn ghost imgb" aria-label="Add a bet-slip screenshot">${CAM}<input type="file" id="askimg" accept="${esc((IMG_LIM.mediaTypes || ["image/png", "image/jpeg"]).join(","))}" multiple hidden></label>` : ""}<textarea id="askq" rows="2" placeholder="${esc(ASK_PH)}" aria-label="Ask">${esc(ASK.draft)}</textarea><button class="btn" id="asks" type="submit" ${off ? "disabled" : ""}>${ASK.busy ? "Queue" : "Ask"}</button></form>
  ${ASK.imgs.length ? `<p class="small" style="margin:0 0 6px">${ASK.imgs.length} screenshot${ASK.imgs.length > 1 ? "s" : ""} attached · <a href="#" id="askimgx">remove</a></p>` : ""}
  <div class="askopts">${SEARCH_OK ? `<label class="small"><input type="checkbox" id="asknews" ${ASK.news ? "checked" : ""}> Search the news for each pick first (slower)</label>` : ""}${ASK.busy ? `<button class="btn ghost" id="askx" type="button">Stop</button>` : ""}${ASK.turns.length && !ASK.busy ? `<button class="btn ghost" id="askclear" type="button">New conversation</button>` : ""}</div>
  <p class="tiny" id="askst" aria-live="polite">${esc(ASK.busy ? (ASK.status || "Thinking…") + (nq ? ` · ${nq} more waiting` : "") : "")}</p>`;
}
function turnHTML(t, ti) {
  if (t.role === "user") return `<div class="ub">${esc(t.content || "")}${t.imgs ? `<span class="ubx">+ ${t.imgs} screenshot${t.imgs > 1 ? "s" : ""}</span>` : ""}${t.queued ? `<span class="ubx">waiting its turn</span>` : ""}</div>`;
  if (t.kind === "multi") return multiHTML(t, ti);
  return `<div class="ab" data-ti="${ti}">${t.content ? md(t.content) : `<p class="muted">${esc(t.wait || "Thinking…")}</p>`}${t.error ? `<p class="small" style="color:var(--no)">${esc(t.error)}</p>` : ""}${t.truncated ? `<p class="tiny">Cut short: ask for less at a time.</p>` : ""}</div>`;
}
const PST = {waiting: "waiting its turn", news: "searching the news…", thinking: "writing it up…", done: "", error: "didn't finish"};
const MKT_AT = .55;   // owner, Dec 20, 2026 ("whatever you want"): a YES needs the market at 55%+ too when a book line is posted at that number
function verdictOf(ch, mk, stat, side) {   // with stat and side: no YES for a kind the Results check has paused
  return ch != null && ch >= .6 && (mk == null || mk >= MKT_AT) && !(stat && pausedKind(stat, side)) ? "YES" : "NO";
}
function verdictNote(ch, mk, stat, side) {
  const pz = stat && ch != null && ch >= .6 ? pausedKind(stat, side) : null;
  if (pz) return `(YES paused: this kind hit ${pct(pz[4])} of ${pz[3]} close lines lately)`;
  return ch == null ? "" : ch < .6 ? "(under 60%)" : mk == null ? "(60%+; no book line to confirm)" : mk >= MKT_AT ? "(60%+ and the market 55%+)" : `(the market is only ${pct(mk)}: YES needs 55%+)`;
}
function mktFor(p) {   // the market's chance for this pick's side, when the book's line is the pick's line
  const posted = p.r ? postedFor(p.name, p.stat) : null;
  return posted && posted.market != null && +posted.line === +p.line ? (p.side === "under" ? 1 - posted.market : posted.market) : null;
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
    ${one ? "" : `<p class="tiny" style="margin:2px 0 8px">The app's own chance for each side right now; each card below has the write-up and the analytics.</p>`}
    <div class="mpl"${one ? " hidden" : ""}>${t.picks.map((p, i) => `<a href="#mp-${ti}-${i}" class="mpr" data-mpgo="${ti}-${i}"><span>${esc(p.label)}</span><span class="mpc" id="mpc-${ti}-${i}">${pickChip(p)}</span></a>`).join("")}</div>
    ${all ? `<p class="small" style="margin:10px 0 0">Chance all ${legs.length} hit: <b>${pct(all.p, 1)}</b>${all.linked ? ", counting the same-game links" : ", treating them as independent"}${legs.length < t.picks.length ? ` (the ${t.picks.length - legs.length} without a model chance left out)` : ""}</p>` : ""}
    ${legs.length ? `<div class="btns" style="margin-top:10px"><button type="button" class="btn ghost" data-mpslip="${ti}">Add ${legs.length > 1 ? `all ${legs.length}` : "it"} to slip</button>${DB && CAN_WRITE !== false ? `<button type="button" class="btn ghost" data-mptrack="${ti}">Track ${legs.length > 1 ? "all" : "it"}</button>` : ""}</div>` : ""}
    ${t.picks.map((p, i) => `<details class="fold mpd" id="mp-${ti}-${i}" data-mpi="${ti}-${i}"${p.open ? " open" : ""}><summary><span class="fo-t">${esc(p.label)}</span><span class="fo-s" id="mps-${ti}-${i}">${esc(PST[p.status] || "")}${p.status === "done" ? verdictLine(p) : ""}</span></summary><div class="fo-b">${betCard(p)}<div id="mpb-${ti}-${i}">${pickBody(p)}</div>${pickAnalytics(p)}</div></details>`).join("")}
    ${t.other ? `<p class="tiny" style="margin-top:10px">Your other question is answered next: "${esc(t.other)}"</p>` : ""}</div>`;
}
function betCard(p) {   // the bet card: who, the pick, the model's chance ring (market inside when the book line matches), the simulated games
  if (!p.r) return p.found ? "" : `<p class="note small">${esc(p.name)} isn't on this board (no game or no data here), so there's no card: the write-up below says what's known.</p>`;
  const P = playerOf(p.r), r = p.r; if (!P || !p.leg) return "";
  const g = gameOf(r.game_id), sd = p.side, posted = postedFor(p.name, p.stat), d = P.dist[p.stat];
  const mk = posted && posted.market != null && +posted.line === +p.line ? (sd === "over" ? posted.market : 1 - posted.market) : null;
  const ch = p.leg.chance, vals = (P.last || []).slice(-10).map(x => valOf(x, p.stat)).filter(v => v != null), hits = vals.filter(v => sd === "over" ? v > p.line : v < p.line).length;
  return `<div class="sc bc" style="background:${teamBg(P.team)}">${betArt()}
    <div class="s-tag"><span>${esc(P.team)} ${r.home ? "vs" : "at"} ${esc(P.opp)}${g ? " · " + esc(g.when || g.tip) : ""}</span><span>${esc(P.pos || "")}</span></div>
    <div class="s-nm">${esc(p.name)}</div>
    <div class="s-pk">${esc(cap(sd))} ${num(p.line)} ${esc(STAT[p.stat] || p.stat)}</div>
    <div class="s-mid">${ringSVG(ch, mk, 96, 10)}<p>model <b>${pcx(ch)}</b>${mk != null ? `<br>market <b>${pct(mk)}</b>` : ""}<br>projection ${num(meanOf(d), meanOf(d) >= 10 ? 1 : 2)}<br><b>${verdictOf(ch, mk, p.stat, sd)}</b> ${verdictNote(ch, mk, p.stat, sd)}</p></div>
    <div class="s-hist">${miniHist(d, p.line, sd)}</div>
    <div class="s-ft">${vals.length ? `last ${vals.length}: ${hits}/${vals.length} ${sd}` : "no recent games"}${P.status ? " · " + esc(P.status) : ""}</div>${realCheck(ch, mk, p.stat)}</div>`;
}
function realCheck(ch, mk, stat) {   // the real-line record beside the card: a 60%+ model call the market doesn't back, and this stat's book lines
  const R = D.record || {}, RL = (R.real_lines || {})[SP.toLowerCase()], B = stat ? (R.by_stat || {})[stat] : null, out = [];
  if (RL && RL.model60 && ch >= .6 && !(mk != null && mk >= .55)) out.push(`the model's 60%+ calls${mk == null ? "" : " without the market at 55%+"} have hit ${Math.round(RL.model60.hit * 100)}% (${RL.model60.n} lines)`);
  if (B && B.n >= 20 && B.model != null && B.market != null) out.push(`on ${B.n} graded ${STAT[stat] || stat} lines the ${B.model > B.market ? "market's chances were closer than the model's" : "model's chances were closer than the market's"}, and overs hit ${Math.round(B.overs * 100)}%`);
  return out.length ? `<div class="s-ft" style="margin-top:4px;opacity:1"><b>Real-line check:</b> ${out.join("; ")}</div>` : "";
}
function pickAnalytics(p) {   // the hit rates at this line, his role, what the opponent allows
  if (!p.r) return "";
  const P = playerOf(p.r); if (!P || !P.dist || !P.dist[p.stat]) return "";
  return `<div class="pa"><div class="sec" style="margin:18px 0 6px"><h3>The analytics</h3></div>${repNotesHTML(p.name, p.r.game_id)}${hitGridHTML(P, p.stat, p.line, p.side, p.r.opp, p.r.home)}${roleHTML(P, true)}${advHTML(P)}${dvpHTML(P, p.stat, p.r.opp)}</div>`;
}
const verdictLine = p => { const m = /VERDICT:\s*(YES|NO)[^\n]*/i.exec(p.content || ""); return m ? esc(m[0].replace(/\*+/g, "").slice(0, 90)) : "written · tap to read"; };
function pickBody(p) {
  const src = (p.sources || []).filter(s => /^https?:\/\//.test(s.url)).slice(0, 6);
  return (p.content ? md(p.content) : `<p class="muted small">${esc(PST[p.status] || "")}</p>`) + (p.error ? `<p class="small" style="color:var(--no)">${esc(p.error)}</p>` : "")
    + (p.truncated ? `<p class="tiny">Cut short.</p>` : "") + (src.length ? `<div class="srcs"><p class="tiny">News sources</p>${src.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title || s.url)}</a>`).join("")}</div>` : "");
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
  const f = findOne(String(x.player || "")), name = f ? f.name : String(x.player || "?"), stat = normStat(String(x.stat || "")), sd = /^u/i.test(String(x.side || "")) ? "under" : "over", line = Number(x.line);
  const rs = f ? propsOf(name) : [], r = rs.find(z => z.stat === stat) || rs[0] || null;
  return {name, stat, side: sd, line, found: !!f, r, leg: f ? pickLeg(name, stat, line, sd) : null,
    label: `${name} ${sd} ${isNaN(line) ? "" : num(line) + " "}${STAT[stat] || stat}`, status: "waiting", content: "", open: false};
}
async function parsePicks(q, imgs, signal) {
  const names = [...new Set((D.nba.props || []).map(r => r.name || r.player))].slice(0, 500);
  const prompt = `Extract every player prop pick from the owner's message${imgs.length ? " and the attached bet-slip screenshot(s)" : ""}. Sport: ${SP}. Stat codes: ${STATCODES}.
Players on this week's board (names in the message may be misspelled or voice-typed; use the board's spelling when one clearly matches): ${names.join(", ")}.
Reply with only JSON like {"picks": [{"player": "Full Name", "stat": "code", "side": "over", "line": 24.5}], "other": ""}.
Rules: "o"/"u" mean over/under; "N+" means over N-0.5 (so "2+ shots on target" is over 1.5); a pick with no side is over; anytime touchdown / to score is the atd or goal code, side over, line 0.5; keep the owner's order; "other" holds any question that isn't a pick (else "").
Message: """${q || "(see the screenshot)"}"""`;
  return SAMPLE.json(prompt, {modelTier: "quick", signal, ...(imgs.length ? {images: imgs} : {})});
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
    if (ASK.news && SEARCH_OK) {
      p.status = "news"; paintPick(ti, i);
      const r = await SAMPLE(`Find the latest news (last 48 hours) on ${SP} player ${p.name}${p.leg ? ` (${p.leg.team}, next game ${g})` : ""}: injury designation and practice or game-time status, minutes or snap limits, starting role, and teammates ruled out. Facts only, each bullet with its source and time. Never cite ESPN. If nothing new, say so. At most 5 short bullets.`, {webSearch: true, modelTier: "default", signal: ctl.signal});
      news = r.text || ""; p.sources = r.sources || [];
    }
    p.status = "thinking"; paintPick(ti, i);
    let content = `${rules()}\n\nThe owner's pick: ${p.label}${g ? ` (${g})` : ""}.${p.leg ? ` The app's model has ${pct(p.leg.chance, 1)} for this side right now; check it with check_line.` : ""}`
      + (news ? `\n\nLatest news (searched just now; say what it changes, if anything):\n${news}` : `\n\n(No news search for this pick: say injuries are as of the report time above.)`)
      + (p.r ? repContext(p.name, p.r.game_id) : "")
      + "\n\nAnswer this one pick only, in the owner's format.";
    const opts = askOpts({signal: ctl.signal, onText: ({text}) => { p.content = text; paintPick(ti, i); }});
    if (TOOLS_OK) opts.tools = TOOLS; else content += "\n\n(Data from the app, since lookups aren't available here:)\n" + fallbackCtx(p.name, p.stat, p.line, p.side);
    const res = await SAMPLE([{role: "user", content}], opts);
    p.content = res.text; p.truncated = res.truncated; p.status = "done";
  } catch (e) {
    p.content = (e && e.text) || p.content || "";
    if (e && e.code === "cancelled") { p.status = "error"; p.error = "Stopped."; }
    else { p.status = "error"; p.error = ERR[e && e.code] || "Something went wrong: try this pick again."; if (e && (e.code === "not_granted" || e.code === "sampling_disabled")) { SAMPLE = null; window.__sampleChecked = true; } }
  }
  if (i === 0 || t.picks.every(x => x.status === "done" || x.status === "error")) { if (i === 0 && !t.opened) { t.opened = true; p.open = true; } }
  paintPick(ti, i);
  const d = document.getElementById(`mp-${ti}-${i}`); if (d && p.open) d.open = true;
}
async function sendOne(q, ctl) {
  const ans = {role: "assistant", content: "", wait: "Thinking…"}; ASK.turns.push(ans); const ti = ASK.turns.length - 1;
  if (cur() === "ask") route(true);
  await loadCards().catch(() => {});
  let msgs = [{role: "user", content: rules()}, ...priorTurns(), {role: "user", content: q}];
  msgs = msgs.filter((m, k) => !(k === 1 && m.role === "assistant"));
  for (let k = 1; k < msgs.length; k++) if (msgs[k].role === msgs[k - 1].role) { msgs[k - 1] = {role: msgs[k].role, content: msgs[k - 1].content + "\n\n" + msgs[k].content}; msgs.splice(k, 1); k--; }
  const opts = askOpts({signal: ctl.signal, onText: ({text}) => { ans.content = text; paintTurn(ti); }});
  if (TOOLS_OK) opts.tools = TOOLS;
  else { const f = findPlayers(q)[0]; msgs[msgs.length - 1] = {role: "user", content: q + "\n\n(Data from the app, since lookups aren't available:)\n" + fallbackCtx(f ? f.name : q, ((f && propsOf(f.name)[0]) || {}).stat, null, /under/i.test(q) ? "under" : "over")}; }
  try { const res = await SAMPLE(msgs, opts); ans.content = res.text; ans.truncated = res.truncated; }
  catch (e) { ans.content = (e && e.text) || ans.content || ""; if (!e || e.code !== "cancelled") ans.error = ERR[e && e.code] || "Something went wrong: try again."; if (e && (e.code === "not_granted" || e.code === "sampling_disabled")) { SAMPLE = null; window.__sampleChecked = true; } }
  paintTurn(ti);
}
async function runJob(job, ctl) {
  if (!job.imgs.length && !looksPick(job.q)) return sendOne(job.q, ctl);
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
    for (const p of t.picks) { if (!p.leg) continue; const l = p.leg, posted = postedFor(l.player, l.stat), mk = posted && +posted.line === +l.line ? (l.side === "over" ? posted.market : 1 - posted.market) : null;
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
/* ---------------- Reporters (owner, Dec 20, 2026): a news check for a whole game, run on the viewer's Claude with web search.
   What the coach or manager said about the plan, players whose role changed (up or down), availability, anything else that
   changes how a team plays; every item with its source and time. Cached on this device for the day; a build can also ship
   notes in game.reporter (same shape). Each app defines REPCFG = {sport, title(g), when(g), role} before this block. ---------------- */
const REP = {busy: {}, err: {}, all: false};
const repKey = () => `${SP.toLowerCase()}-rep-${(D && D.nba && D.nba.date) || ""}`;
function repStore() { try { return JSON.parse(localStorage.getItem(repKey()) || "{}") || {}; } catch (e) { return {}; } }
function repSave(gid, res) { try { const s = repStore(); s[gid] = res; localStorage.setItem(repKey(), JSON.stringify(s)); } catch (e) {} }
function repOf(gid) {
  const g = gameOf(gid), local = repStore()[gid], baked = g && g.reporter ? Object.assign({baked: true}, g.reporter) : null;
  if (local && baked) return String(local.at || "") >= String(baked.at || "") ? local : baked;
  return local || baked || null;
}
const repSafe = u => /^https:\/\//i.test(String(u || "")) && !/espn\./i.test(String(u)) ? String(u) : null;
const repAgo = at => { const m = Math.round((Date.now() - new Date(at).getTime()) / 60000); return !isFinite(m) ? "" : m < 1 ? "just now" : m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`; };
const repStarted = g => g && g.start && new Date(g.start).getTime() < Date.now();
function repCount(R) { return R ? (R.role_changes || []).length + (R.availability || []).length : 0; }
function repPrompt(g) {
  const C = typeof REPCFG !== "undefined" ? REPCFG : {sport: SP, title: x => `${x.away} at ${x.home}`, when: x => x.when || "", role: "lineups and roles"};
  const names = [...new Set((D.nba.props || []).filter(r => r.game_id === g.id).map(r => r.name || r.player))].slice(0, 45);
  return `You are a ${C.sport} beat reporter. The game: ${C.title(g)}, ${C.when(g)}. Today is ${D.nba.date}.
Search the web for the latest news on both teams (the last 72 hours, newest first). Prefer the teams' official sites, the league, established beat reporters and national outlets. Never use ESPN. Social posts only when a reputable outlet reports them.
Facts only, each with a named source and its time. Find:
1. What the coaches or managers said about this game: the plan, the rotation, ${C.role}.
2. Players whose role changed or may change: starting or benched, more or less playing time or usage, a teammate's absence that opens work, returns from injury with limits, position or lineup changes.
3. Availability: injuries, practice reports, game-time decisions, suspensions, confirmed lineups or inactives.
4. Anything else that changes how either team plays (weather, travel, scheme or tactical changes, rest, motivation).
Players we track in this game: ${names.join(", ") || "none listed"}.
No betting advice, no odds or prices.
Answer with JSON only, in this shape: {"summary": "two sentences", "role_changes": [{"player": "", "team": "", "change": "", "direction": "up | down | unclear", "source": "", "url": "", "time": ""}], "coach": [{"team": "", "note": "", "source": "", "url": "", "time": ""}], "availability": [{"player": "", "team": "", "status": "", "note": "", "source": "", "url": "", "time": ""}], "other": [{"note": "", "source": "", "url": "", "time": ""}]}
Leave a list empty when there's nothing new; say so in the summary.`;
}
async function runReporter(gid) {
  const g = gameOf(gid); if (!g || REP.busy[gid]) return;
  if (!SAMPLE || !SAMPLE.json) { REP.err[gid] = "Reporters need the app opened inside Claude."; repPaint(gid); return; }
  if (!SEARCH_OK) { REP.err[gid] = "Web search isn't available here, so a reporter can't go out."; repPaint(gid); return; }
  REP.busy[gid] = true; delete REP.err[gid]; repPaint(gid);
  try {
    const v = await SAMPLE.json(repPrompt(g), askOpts({webSearch: true}));
    const L = k => (Array.isArray(v && v[k]) ? v[k] : []).filter(x => x && typeof x === "object").slice(0, 14);
    repSave(gid, {at: new Date().toISOString(), summary: String((v && v.summary) || "").slice(0, 600), role_changes: L("role_changes"), coach: L("coach"), availability: L("availability"), other: L("other")});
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
  toast(`Reporters checked ${G.length} game${G.length === 1 ? "" : "s"}: ${n} role or availability note${n === 1 ? "" : "s"}`);
}
function repPaint(gid) {   // refresh whatever reporter blocks are on screen
  const sec = document.getElementById("repsec"); if (sec) sec.innerHTML = repSectionInner();
  if (gid) { const c = document.getElementById("rep-" + gid); if (c) c.outerHTML = repCardHTML(gameOf(gid)); }
}
function repItem(x, kind) {
  const u = repSafe(x.url), src = `${x.source ? esc(x.source) : "source not named"}${x.time ? " · " + esc(x.time) : ""}`;
  const dir = kind === "role" ? (/^up/i.test(x.direction || "") ? `<span class="rchip up">role ↑</span>` : /^down/i.test(x.direction || "") ? `<span class="rchip dn">role ↓</span>` : `<span class="rchip">role ?</span>`) : "";
  const who = x.player ? `<b>${esc(x.player)}</b>${x.team ? ` <span class="tiny">${esc(x.team)}</span>` : ""} ` : x.team ? `<b>${esc(x.team)}</b> ` : "";
  const what = kind === "avail" ? `${x.status ? `<b>${esc(x.status)}</b>` : ""}${x.note ? " " + esc(x.note) : ""}` : esc(x.change || x.note || "");
  return `<div class="rpi">${dir}${who}${what}<span class="tiny rps">${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${src}</a>` : src}</span></div>`;
}
function repBodyHTML(R) {
  const part = (t, L, k) => L && L.length ? `<div class="rph">${esc(t)}</div>${L.map(x => repItem(x, k)).join("")}` : "";
  const body = part("Role changes", R.role_changes, "role") + part("Coaches and the game plan", R.coach, "coach") + part("Availability", R.availability, "avail") + part("Other", R.other, "other");
  return `${R.summary ? `<p class="small" style="margin:10px 0 0">${esc(R.summary)}</p>` : ""}${body || `<p class="muted small">Nothing new found.</p>`}`;
}
function repCardHTML(g) {   // the Reporter pane on a game page
  if (!g) return "";
  const R = repOf(g.id), busy = REP.busy[g.id], err = REP.err[g.id];
  return `<div class="card rep" id="rep-${esc(g.id)}"><div class="row"><b>Reporter</b><span class="tiny">${busy ? "out reporting…" : R ? `checked ${repAgo(R.at)}${R.baked ? " (with the app's last update)" : ""}` : "not sent yet"}</span></div>
  <p class="tiny" style="margin:6px 0 10px">Goes through the latest news on both teams: what the coaches said, players whose role changed, injuries and lineups, each with its source. Runs on your Claude with web search (about a minute).</p>
  <button type="button" class="btn${R ? " ghost" : ""}" data-rep="${esc(g.id)}"${busy ? " disabled" : ""}>${busy ? "Reporting…" : R ? "Send the reporter again" : "Send a reporter"}</button>
  ${err ? `<p class="small" style="color:var(--no);margin:8px 0 0">${esc(err)}</p>` : ""}${R ? repBodyHTML(R) : ""}</div>`;
}
function repSectionInner() {
  const G = (D.nba.games || []).filter(g => !repStarted(g)), C = typeof REPCFG !== "undefined" ? REPCFG : {title: x => `${x.away} at ${x.home}`};
  if (!G.length) return "";
  const done = G.filter(g => repOf(g.id)).length;
  return `<div class="row"><b>${done} of ${G.length} game${G.length === 1 ? "" : "s"} checked</b><button type="button" class="btn${REP.all ? "" : " ghost"}" data-repall${REP.all ? " disabled" : ""}>${REP.all ? "Reporting…" : "Send reporters to every game"}</button></div>
  <p class="tiny" style="margin:6px 0 8px">One reporter per game, two at a time: coaches, role changes, injuries and lineups, with sources. Uses your Claude usage.</p>
  <div class="replist">${G.map(g => { const R = repOf(g.id), n = repCount(R), up = R ? (R.role_changes || []).filter(x => /^up/i.test(x.direction || "")).length : 0, dn = R ? (R.role_changes || []).filter(x => /^down/i.test(x.direction || "")).length : 0;
    const st = REP.busy[g.id] ? "reporting…" : REP.err[g.id] ? "didn't finish" : R ? (n ? `${n} note${n === 1 ? "" : "s"}${up ? ` · ${up} role ↑` : ""}${dn ? ` · ${dn} role ↓` : ""}` : "nothing new") : "not sent";
    return `<a class="reprow" href="#g-${esc(g.id)}" data-repgo="${esc(g.id)}"><span>${esc(C.title(g))}</span><span class="tiny">${esc(st)}</span></a>`; }).join("")}</div>`;
}
function repSectionHTML() {   // the Reporters card on Tonight
  const inner = repSectionInner(); if (!inner) return "";
  return `<div class="sec"><h3>Reporters</h3><span>the latest news for every game: coaches, roles, injuries</span></div><div class="card" id="repsec">${inner}</div>`;
}
function repNotesFor(name, gid) {   // reporter items that name this player (today's games, or one game)
  const nm = slug(name), last = nm.split("-").pop(), out = [];
  (D.nba.games || []).filter(g => !gid || g.id === gid).forEach(g => { const R = repOf(g.id); if (!R) return;
    [["role", R.role_changes], ["avail", R.availability]].forEach(([k, L]) => (L || []).forEach(x => { const s = slug(x.player || ""); if (s && (s === nm || (last.length > 3 && s.split("-").includes(last) && s.split("-")[0][0] === nm[0]))) out.push([k, x, R]); })); });
  return out;
}
function repNotesHTML(name, gid) {
  const N = repNotesFor(name, gid); if (!N.length) return "";
  return `<div class="card rep"><div class="row"><b>Reporter notes</b><span class="tiny">checked ${repAgo(N[0][2].at)}</span></div>${N.map(([k, x]) => repItem(x, k)).join("")}</div>`;
}
function newsChip(r) {   // a Props row's flag when a reporter named this player
  const N = repNotesFor(r.name || r.player, r.game_id); if (!N.length) return "";
  const up = N.some(([k, x]) => k === "role" && /^up/i.test(x.direction || "")), dn = N.some(([k, x]) => k === "role" && /^down/i.test(x.direction || "")) || N.some(([k]) => k === "avail");
  return ` · <b class="${up && !dn ? "up" : dn && !up ? "dn" : ""}">news${up && !dn ? " ↑" : dn && !up ? " ↓" : ""}</b>`;
}
function repContext(name, gid) {   // reporter notes for the Ask's write-up prompt
  const g = gameOf(gid), R = g ? repOf(g.id) : null; if (!R) return "";
  const line = x => `${x.player || x.team || ""}: ${x.change || x.status || ""} ${x.note || ""} (${x.source || "?"}${x.time ? ", " + x.time : ""})`.replace(/\s+/g, " ").trim();
  const mine = repNotesFor(name, g.id).map(([, x]) => line(x));
  return `\n\nReporter notes for this game (checked ${repAgo(R.at)}; facts from the web with sources; say what they change, if anything):\n${R.summary || ""}${mine.length ? "\nAbout this player: " + mine.join(" | ") : ""}\n`
    + ["role_changes", "coach", "availability"].map(k => (R[k] || []).slice(0, 6).map(line).join(" | ")).filter(Boolean).join("\n");
}
if (!window.__repBound) {   // one listener for every reporter button, whatever page drew it
  window.__repBound = true;
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-rep],[data-repall]"); if (!b) return;
    e.preventDefault();
    if (b.hasAttribute("data-repall")) runAllReporters(); else runReporter(b.dataset.rep);
  });
}
