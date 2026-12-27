/* ================= analytics (shared by the NBA, NFL and soccer apps): hit rates at the line, his role and usage,
   what tonight's opponent allows to his position. Each app defines AN = {nteams, win, pos(P), posName, dvpStats(pos),
   roleMetrics(P), roleKey(P)} before this block. ================= */
function labPick(P) { const c = chanceAt(P.dist[LAB.stat], LAB.line, LAB.stat); return LAB.side || AN.defaultSide || (c && c.over >= c.under ? "over" : "under"); }   // AN.defaultSide: soccer starts on "over" (yes-only bets)
function gamesOf(P, stat) { return ((P.log && P.log.length ? P.log : P.last) || []).filter(g => valOf(g, stat) != null); }
function hitCell(lab, G, stat, won, now, sd, line) {   // one hit-rate tile: hits / games at the line, the rate and the average
  if (!G.length) return `<div class="hc na${now ? " now" : ""}"><span class="hl">${esc(lab)}</span><b>–</b><span class="hs">no games</span></div>`;
  const v = G.map(g => valOf(g, stat)), h = v.filter(won).length, r = h / v.length, avg = v.reduce((a, b) => a + b, 0) / v.length;
  const cls = v.length >= 3 ? (r >= .6 ? " g" : r <= .4 ? " r" : "") : "";
  return `<div class="hc${cls}${now ? " now" : ""}" title="${esc(`${lab}: ${h} of ${v.length} ${sd} ${num(line)}, average ${num(avg)}`)}"><span class="hl">${esc(lab)}</span><b>${h}/${v.length}</b><span class="hs">${Math.round(r * 100)}% · avg ${num(avg)}</span><i style="width:${(r * 100).toFixed(0)}%"></i></div>`;
}
function hitGridHTML(P, stat, line, sd, opp, home) {
  const L = gamesOf(P, stat); if (!L.length) return "";
  const cs = String(L[L.length - 1].s ?? ""), season = L.filter(g => String(g.s ?? "") === cs);
  const W = [["Last 5", L.slice(-5)], ["Last 10", L.slice(-10)], ["Last 20", L.slice(-20)], ["Season", season], [`vs ${opp}`, L.filter(g => g.o === opp)],
    ["Home", season.filter(g => g.h === 1)], ["Away", season.filter(g => g.h === 0)]];
  const fv = L.filter(g => g.fav === 0 || g.fav === 1), favNow = (AN.favNow || (x => x.fav_now ?? null))(P);   // favored / underdog (closing line), last two seasons
  if (fv.length >= 4) W.push(["Favored", fv.filter(g => g.fav === 1)], ["Underdog", fv.filter(g => g.fav === 0)]);
  const won = x => sd === "under" ? x < line : x > line;
  const isNow = lab => (lab === "Home" && home === true) || (lab === "Away" && home === false) || lab.startsWith("vs ") || (lab === "Favored" && favNow === 1) || (lab === "Underdog" && favNow === 0);
  let k = 0; const last = won(valOf(L[L.length - 1], stat)); for (let i = L.length - 1; i >= 0 && won(valOf(L[i], stat)) === last; i--) k++;
  return `<div class="hitg"><div class="row"><b>Hit rate · ${esc(sd)} ${num(line)} ${esc(STAT[stat] || stat)}</b><span class="tiny">${last ? `hit ${k} straight` : `missed ${k} straight`}</span></div>
  <div class="hgr">${W.map(([lab, G]) => hitCell(lab, G, stat, won, isNow(lab), sd, line)).join("")}</div><p class="tiny" style="margin:6px 0 0">Real games at this line (it moves with the lab). Outlined = this game's opponent, venue${fv.length >= 4 ? " and role (favored or underdog by the closing line)" : ""}. Green 60%+, red 40% or less (3+ games).</p></div>${sitGridHTML(P, stat, line, sd)}`;
}
function sitGridHTML(P, stat, line, sd) {   // hit rates by situation (AN.situations: [label, test(game), is this game]); NFL for now
  if (!AN.situations || !P) return "";
  const L = gamesOf(P, stat); if (L.length < 6) return "";
  const won = x => sd === "under" ? x < line : x > line;
  const C = AN.situations(P, stat).map(([lab, f, now]) => [lab, L.filter(f), now]).filter(([, G, now]) => G.length || now);
  if (C.filter(([, G]) => G.length).length < 2) return "";
  return `<div class="hitg"><div class="row"><b>By situation · ${esc(sd)} ${num(line)}</b><span class="tiny">his games, ${AN.sitSpan || "last two seasons"}</span></div>
  <div class="hgr">${C.map(([lab, G, now]) => hitCell(lab, G, stat, won, now, sd, line)).join("")}</div><p class="tiny" style="margin:6px 0 0">Outlined = this game's situation. ${AN.sitNote || "Defense tiers: EPA allowed that season (top 10 = the best defenses)."} Small samples: read them as context, not proof.</p></div>`;
}
function advHTML(P) {   // advanced stats with his rank at his position (AN.advMetrics: [key, label, format, help]); NFL for now
  if (!AN.advMetrics || !P || !P.adv) return "";
  const A = P.adv, pn = (AN.posName || {})[AN.pos(P)] || "his position";
  const rows = AN.advMetrics(P).map(([k, lab, f, help]) => { const x = A[k]; if (!x || (x.season == null && x.last3 == null)) return "";
    const F = RFMT[f] || RFMT.n1;
    return `<div class="rlr"><span>${esc(lab)}${help ? `<span class="tiny">${esc(help)}</span>` : ""}</span><span class="n">${F(x.season)}${x.rank ? `<span class="tiny rk">${ord(x.rank)} of ${x.of}</span>` : ""}</span><span class="n">${F(x.last3)}</span></div>`; }).join("");
  if (!rows) return "";
  return `<div class="card"><div class="row"><b>Advanced stats</b><span class="tiny">season, with his rank among ${esc(pn)} (1 = the best or the most), vs his last 3 games</span></div>
  <div class="rlr hd"><span></span><span class="n tiny">Season</span><span class="n tiny">Last 3</span></div>${rows}</div>`;
}
const RFMT = {pct: v => v == null ? "–" : (v * 100).toFixed(1) + "%", n1: v => num(v, 1), n2: v => v == null ? "–" : (+v).toFixed(2), n0: v => num(v, 0),
  pp: v => v == null ? "–" : (v > 0 ? "+" : "") + (+v).toFixed(1)};
function roleHTML(P, noBars) {
  const M = AN.roleMetrics(P), O = P.opps || {}; if (!M.length || !Object.keys(O).length) return "";
  const rows = M.map(([k, lab, f, help]) => { const x = O[k] || {}, a = x.season, b = x.last3 ?? x.last5; if (a == null && b == null) return "";
    const d = a && b != null ? (b - a) / Math.abs(a) : 0, arr = d >= .1 ? `<b class="up">▲</b>` : d <= -.1 ? `<b class="dn">▼</b>` : "";
    return `<div class="rlr"><span>${esc(lab)}${help ? `<span class="tiny">${esc(help)}</span>` : ""}</span><span class="n">${(RFMT[f] || RFMT.n1)(a)}</span><span class="n">${(RFMT[f] || RFMT.n1)(b)} ${arr}</span></div>`; }).join("");
  const key = AN.roleKey(P), kk = M.find(m => m[0] === key);
  return `<div class="card"><div class="row"><b>His role</b><span class="tiny">season vs last ${O.m && O.m.last5 !== undefined ? 5 : 3} · ▲▼ = 10%+ change</span></div>
  <div class="rlr hd"><span></span><span class="n tiny">Season</span><span class="n tiny">Recent</span></div>${rows}</div>
  ${kk && !noBars ? shareBars(gamesOf(P, key).filter(g => g[key] != null).slice(-15), key, kk[1], kk[2]) : ""}`;
}
let SHB = [];
function shareBars(G, key, lab, f) {
  if (G.length < 3) return "";
  const W = 340, H = 120, B = 22, top = 16, n = G.length, bw = W / n, vals = G.map(g => +g[key] || 0), mx = Math.max(...vals) * 1.15 || 1, avg = vals.reduce((a, b) => a + b, 0) / n;
  SHB = G;
  let s = ""; vals.forEach((v, i) => { const h = Math.max(0, v / mx * (H - B - top)); s += `<rect data-i="${i}" x="${(i * bw + 2).toFixed(1)}" y="${(H - B - h).toFixed(1)}" width="${Math.max(bw - 4, 2).toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="var(--ac)" opacity=".85"/>`;
    if (n <= 15 && i % (n > 10 ? 2 : 1) === 0) s += `<text x="${(i * bw + bw / 2).toFixed(1)}" y="${H - 7}" font-size="9.5" text-anchor="middle" fill="var(--ink3)">${esc(G[i].o || "")}</text>`; });
  const ay = (H - B - avg / mx * (H - B - top)).toFixed(1);
  return `<div class="card" data-tipzone><div class="row"><b>${esc(lab)}, game by game</b><span class="tiny">dashed = his average ${(RFMT[f] || RFMT.n1)(avg)} · tap a game</span></div>
  <div class="svgw"><svg id="shbsvg" viewBox="0 0 ${W} ${H}" data-bw="${bw.toFixed(3)}" data-f="${esc(f)}" data-k="${esc(key)}" role="img" aria-label="${esc(lab)} in his last ${n} games">${s}<line x1="0" x2="${W}" y1="${ay}" y2="${ay}" stroke="var(--ink)" stroke-dasharray="4 3"/></svg></div></div>`;
}
function bindShareBars() {
  const svg = $("#shbsvg"); if (!svg) return;
  onChart(svg, e => { const p = svgPt(svg, e), i = Math.min(SHB.length - 1, Math.max(0, Math.floor(p.x / +svg.dataset.bw))), g = SHB[i]; if (!g) return;
    showTip(`<b>${esc(g.d ? g.d.slice(5) : "")} vs ${esc(g.o || "")}: ${(RFMT[svg.dataset.f] || RFMT.n1)(g[svg.dataset.k])}</b><span class="tl2">${esc(AN.gameLine(g))}</span>`, e.clientX, e.clientY); });
}
function dvpHTML(P, stat, opp) {
  const DV = D.nba.dvp; if (!DV || !DV.teams) return "";
  const all = AN.posList ? AN.posList(P) : [AN.pos(P)];   // soccer: his position first, then the whole team
  return all.map(pos => dvpCard(DV, pos, stat, opp)).join("");
}
function dvpCard(DV, pos, stat, opp) {
  const x = (DV.teams[opp] || {})[pos], lg = (((DV.lgOf || {})[opp]) || DV.league || {})[pos] || {};   // lgOf: a team's own league averages (soccer)
  if (!x) return "";
  const rows = AN.dvpStats(pos).map(st => { const v = x[st]; if (!v) return ""; const l = lg[st] || [];
    return `<div class="dvr${st === stat ? " on" : ""}"><span>${esc(cap(STAT[st] || st))}</span><span class="n"><b>${num(v[0])}</b> ${heat(v[1], AN.nteams)}</span><span class="tiny n">league ${num(l[0])}<br>last ${AN.win}: ${num(v[2])} (${ord(v[3])})</span></div>`; }).join("");
  return `<div class="card"><div class="row"><b>What ${esc(opp)} allows to ${esc(AN.posName[pos] || pos)}</b><span class="tiny">a game · rank of ${AN.nteams}, 1 = allows the most</span></div>${rows}
  <p class="tiny" style="margin:8px 0 0">What all the ${esc(AN.posName[pos] || pos)} they faced put up together, per game. Green = gives up a lot (good for overs).</p></div>`;
}
function matchupPane(P, r) {
  if (!P) return `<p class="muted small">Loading…</p>`;
  return `${roleHTML(P)}${advHTML(P)}${dvpHTML(P, LAB.stat || r.stat, r.opp)}` || `<p class="muted small">No role or matchup data for this player.</p>`;
}
function l10Chip(r) {   // the Props row's quick hit rate: last 10 at the posted line, on the leaning side
  const P = playerOf(r); if (!P) return newsChip(r);
  const G = gamesOf(P, r.stat).slice(-10); if (G.length < 5) return newsChip(r);
  const over = side(r).over, h = G.filter(g => over ? valOf(g, r.stat) > r.line : valOf(g, r.stat) < r.line).length;
  return ` · L10 <b class="${h / G.length >= .6 ? "up" : h / G.length <= .4 ? "dn" : ""}">${h}/${G.length}</b>${newsChip(r)}`;
}
/* ---------------- Results (owner, Dec 20, 2026): how the app's calls did, on close lines only (books priced near even).
   record.results comes from pickcheck.grade.results_all: lines = [sport, date, player, stat, line, side, real chance of
   that side, the books', YES (1/0), actual, hit (1/0), kind, game, projection, workload expected, workload got, the model's];
   kinds over the last 28 days; paused = kinds that have clearly lost: no YES there until they recover. ---------------- */
const RS = {date: null, f: "yes"};
function rsData() {
  const R = (D.record || {}).results || {}, sp = SP.toLowerCase();
  return {R, L: (R.lines || []).filter(x => x[0] === sp), K: (R.kinds || []).filter(k => k.sport === sp), P: (R.paused || []).filter(x => x[0] === sp), T: (R.types || {})[sp] || {}};
}
function pausedKind(stat, side) {
  const P = ((D.record || {}).results || {}).paused || [], sp = /yds$|_att$|^(rec|atd|completions)$/.test(stat) ? "nfl" : SP.toLowerCase();   // the NBA app shows NFL lines too
  return P.find(x => x[0] === sp && x[1] === stat && x[2] === (side === "under" ? "under" : "over")) || null;
}
function kindRec(stat, side) {   // this kind's record on close lines, for the Ask's check_line
  const k = rsData().K.find(z => z.stat === stat && z.side === (side === "under" ? "under" : "over"));
  return k ? {close_lines: k.n, model_side_hit: k.hit, model_said: k.said, yes_record: `${k.yes_hit}-${k.yes_n - k.yes_hit}`, paused: k.paused} : undefined;
}
const rsSide = sd => SP === "Soccer" ? (sd === "under" ? "No" : "Yes") : cap(sd);   // soccer props are yes / no bets
const rsKind = (stat, side) => `${cap(STAT[stat] || stat)} · ${rsSide(side).toLowerCase()}`;
const gShort = g => SP === "Soccer" ? String(g || "") : String(g || "").split(" @ ").map(x => x.trim().split(" ").pop()).join(" @ ");
const volOf = st => AN.volOf ? AN.volOf(st) : "min";   // what feeds a stat: minutes, or an NFL player's targets, carries or attempts
function whyMiss(x) {   // the one-line cause of a miss: [group, text]; needs what the model expected (saved since Dec 21, 2026)
  const [, , , st, ln, sd, , , , act, hit, , , mean, vol, got] = x; if (hit || mean == null || act == null) return null;
  const by = Math.abs(act - ln), yds = /yds$/.test(st), over = sd === "over", v = volOf(st), full = v === "min" ? "minutes" : v;
  if (yds ? by <= 5 : by < 1) return ["close", yds ? `missed by ${num(by)} yards` : over ? "one short" : "one too many"];
  if (vol && got != null && (over ? got <= vol * .8 : got >= vol * 1.2)) return ["vol", `${over ? "only " : ""}${num(got, 0)} ${full}, ${num(vol, 0)} expected`];
  return ["rate", `${over ? "did less" : "did more"} with ${got != null ? `his ${num(got, 0)} ${full}` : `his ${full}`} than usual`];
}
function rsRow(x) {
  const [, , pl, st, ln, sd, p, m, yes, act, hit, , game, mean] = x, why = whyMiss(x);
  return `<div class="rsr ${hit ? "w" : "l"}"><span class="rsi" aria-label="${hit ? "hit" : "missed"}">${hit ? "✓" : "✗"}</span>
    <span class="rsm"><b>${esc(pl)}</b><span class="rsp">${SP === "Soccer" ? `${rsSide(sd)}: ${ln > 1 ? Math.ceil(ln) + "+ " : ""}${esc(STAT[st] || st)}` : `${esc(cap(sd))} ${num(ln)} ${esc(STAT[st] || st)}`}</span><span class="tiny">${game ? esc(gShort(game)) : ""}${mean != null ? `${game ? " · " : ""}expected ${num(mean)}` : ""}</span>${why ? `<span class="rsw">${esc(why[1])}</span>` : ""}</span>
    <span class="n"><b class="rsg">${num(act)}</b><span class="tiny">got</span></span>
    <span class="n">${yes ? `<b class="up">YES</b>` : `<b class="rsno">NO</b>`}<span class="tiny">${m != null ? `${pct(p)} · books ${pct(m)}` : `model ${pct(p)}`}</span></span></div>`;
}
function missNote(day) {   // why the day's missed YES calls missed, in one line
  const W = day.filter(x => x[8] === 1 && !x[10]).map(whyMiss).filter(Boolean); if (W.length < 2) return "";
  const n = k => W.filter(w => w[0] === k).length, v = AN.volOf ? "a different workload" : "minutes";
  return `<p class="small" style="margin:6px 0 0">Why the ${W.length} misses missed: ${[[n("close"), "by a hair"], [n("vol"), `on ${v}`], [n("rate"), "on production"]].filter(z => z[0]).map(z => `<b>${z[0]}</b> ${z[1]}`).join(", ")}.</p>`;
}
function rsBoxHTML() {
  const {L} = rsData(); if (!L.length) return `<p class="muted">No graded close lines in the last two weeks.</p>`;
  const dates = [...new Set(L.map(x => x[1]))].sort().reverse(), d = dates.includes(RS.date) ? RS.date : dates[0];
  const day = L.filter(x => x[1] === d), show = RS.f === "yes" ? day.filter(x => x[8] === 1) : day, yes = day.filter(x => x[8] === 1), yw = yes.filter(x => x[10] === 1).length;
  const lh = day.filter(x => x[10] === 1).length;
  const fmtD = s => new Date(s + "T12:00:00").toLocaleDateString("en-US", {weekday: "short", month: "short", day: "numeric"});
  return `<div class="chips" role="group" aria-label="Day">${dates.slice(0, 10).map(x => `<button type="button" data-rsdate="${x}" class="${x === d ? "on" : ""}">${esc(fmtD(x))}</button>`).join("")}</div>
  <div class="chips" role="group" aria-label="Which calls" style="margin-top:8px"><button type="button" data-rsf="yes" class="${RS.f === "yes" ? "on" : ""}">YES calls · ${yes.length}</button><button type="button" data-rsf="all" class="${RS.f === "all" ? "on" : ""}">Every close line · ${day.length}</button></div>
  <p class="small" style="margin:12px 0 4px"><b>${esc(fmtD(d))}</b>: YES calls ${yw}-${yes.length - yw}${yes.length ? ` (${pct(yw / yes.length)})` : ""} · the side we leaned hit ${lh} of ${day.length} close lines (${pct(lh / day.length)})</p>
  ${missNote(day)}
  ${show.length ? `<div class="rsl">${show.map(rsRow).join("")}</div>` : `<p class="muted small">No YES calls on close lines that day.</p>`}`;
}
function resultsView() {
  const {R, L, K, P, T} = rsData();
  const head = `<div class="lede"><h2>Results</h2><p class="muted">How the app's calls did, on close lines only: books priced near even (${pct((R.window || [.35])[0])} to ${pct((R.window || [, .65])[1])}, about -185 to +185)${SP === "Soccer" ? ". Soccer goes by the books' chance where one was pulled, our model's otherwise" : ""}. Lopsided lines are left out: a -1000 line says nothing.</p></div>`;
  if (R.error) return head + `<p class="note">The results didn't build: ${esc(R.error)}</p>`;
  if (!L.length && !K.length) return head + `<p class="muted">No graded close lines yet. Lines are graded once the games are over and the box scores are out, so the first results show the day after.</p>`;
  const yes = L.filter(x => x[8] === 1), yw = yes.filter(x => x[10] === 1).length, lh = L.filter(x => x[10] === 1).length;
  const said = yes.length ? yes.reduce((a, x) => a + x[6], 0) / yes.length : null;
  const tk = [["both 55%+", "YES: the books and our model both at 55%+"], ["books yes, model no", "The books at 55%+, our model not on board"], ["late news", "of those, the ones moved by late injury news"], ["paused", "Met the rule, but that kind of call was paused"], ["model yes, books no", "Our model at 60%+, the books under 55%"], ["too close", "Neither side stands out"],
    ["model only (no price)", "YES: model 60%+, no book price"], ["leaned no (no bet)", "The model 60%+ on \"no\" (not a bet)"], ["under 60%", "The model under 60% (a NO)"]];
  return `${head}
  <div class="figs">
    <div class="fig"><div class="big">${yw}-${yes.length - yw}</div><div class="lab">YES calls, last 2 weeks${yes.length ? ` · ${pct(yw / yes.length)} hit, the app said ${pct(said)}` : ""}</div></div>
    <div class="fig"><div class="big">${L.length ? pct(lh / L.length) : "–"}</div><div class="lab">the side we leaned, on all ${L.length} close lines</div></div>
  </div>
  ${P.length ? `<div class="note" style="margin-top:14px"><b>YES is paused for ${P.map(x => `${esc(rsKind(x[1], x[2]))}s (that side hit ${pct(x[4])} of ${x[3]} close lines)`).join("; ")}.</b> The app calls these NO until they recover.</div>` : ""}
  ${honestHTML(L)}
  ${trustHTML()}
  <div class="sec"><h3>Day by day</h3><span>✓ = the side we leaned hit · tap a day</span></div>
  <div class="card" id="rsbox">${rsBoxHTML()}</div>
  <div class="sec"><h3>By kind of call</h3><span>last 28 days · hit rate vs what the app said</span></div>
  <div class="card"><div class="rlr hd"><span></span><span class="n tiny">Hit</span><span class="n tiny">Said</span></div>
    ${tk.filter(([k]) => T[k]).map(([k, lab]) => `<div class="rlr"><span>${esc(lab)}<span class="tiny">${T[k].n} close lines</span></span><span class="n ${T[k].hit >= .55 ? "up" : T[k].hit < .5 ? "dn" : ""}">${pct(T[k].hit)}</span><span class="n">${pct(T[k].said)}</span></div>`).join("")}</div>
  <div class="card"><div class="row"><b>By stat and side</b><span class="tiny">the side we leaned · YES record</span></div>
    <div class="rlr hd"><span></span><span class="n tiny">Hit</span><span class="n tiny">YES</span></div>
    ${K.map(k => `<div class="rlr"><span>${esc(rsKind(k.stat, k.side))}<span class="tiny">${k.n} close lines · the app said ${pct(k.said)}${k.mkt != null ? `, the books ${pct(k.mkt)}` : ""}</span></span><span class="n ${k.hit >= .55 ? "up" : k.hit < .45 ? "dn" : ""}">${pct(k.hit)}</span><span class="n">${k.yes_n ? `${k.yes_hit}-${k.yes_n - k.yes_hit}` : "–"}${k.paused ? `<span class="tiny rk" style="color:var(--no)">paused</span>` : ""}</span></div>`).join("")}</div>
  ${R.rule_from ? `<p class="tiny" style="margin-top:12px"><b>About the rule.</b> Since Dec 22, 2026 a YES means the books and our model both have it at 55%+. Days before that are re-scored under it, and it was picked by studying those same games, so judge it on what comes after.</p>` : ""}
  <p class="tiny" style="margin-top:12px">Graded from box scores the day after (FPL and La Liga box scores for soccer). Every build re-checks the kinds, so a paused kind comes back once its record recovers.</p>`;
}
function honestHTML(L) {   // does 60% mean 60%? every close line, grouped by the chance the app gave its side
  const PZ = rsData().P, isP = x => PZ.some(z => z[1] === x[3] && z[2] === x[5]);
  const B = [[.5, .53, "50-52%"], [.53, .56, "53-55%"], [.56, .6, "56-59%"], [.6, 1, "60%+"]].map(([a, b, t]) => { const X = L.filter(x => x[7] != null && x[6] >= a && x[6] < b), Y = X.filter(x => !isP(x)); return {t, n: X.length, y: X.length - Y.length >= 8 && Y.length >= 15 ? {n: Y.length, hit: Y.filter(x => x[10]).length / Y.length} : null, said: X.reduce((q, x) => q + x[6], 0) / (X.length || 1), hit: X.filter(x => x[10]).length / (X.length || 1)}; }).filter(b => b.n >= 15);
  if (B.length < 2) return "";
  return `<div class="sec"><h3>Does 60% mean 60%?</h3><span>every close line by the chance we gave it, and how often it hit</span></div><div class="card hon">${B.map(b => `<div class="ho-r"><span>We said <b>${b.t}</b><small>${b.n} lines</small></span><i><u style="width:${(b.hit * 100).toFixed(0)}%"></u><s style="left:${(b.said * 100).toFixed(1)}%"></s></i><b>${pct(b.hit)}</b></div>`).join("")}<p class="tiny" style="margin:10px 0 0">Bar = how often they hit. Mark = what we said. The closer they are, the more you can trust the number.${(b => b && b.y ? ` Without the paused ${esc(PZ.map(z => `${STAT[z[1]] || z[1]} ${z[2]}s`).join(" and "))}, the ${b.t} lines hit ${pct(b.y.hit)} of ${b.y.n}.` : "")(B[B.length - 1])}</p></div>`;
}
/* ---------------- Calls (Dec 22, 2026): YES calls ranked by how calls like them really did, last night's results, what to
   trust, and one player's lines side by side ("you said LeBron's rebounds over his assists"). ---------------- */
const PROV = {n: 20, p: .57};   // a kind's YES record is pulled toward 55% (all YES calls so far) by 20 calls' worth until it has its own
const kindOf = (stat, side) => rsData().K.find(z => z.stat === stat && z.side === side) || null;
function yesRec(stat, side) { const k = kindOf(stat, side); return k && k.yes_n ? {w: k.yes_hit, n: k.yes_n} : null; }
function provenP(stat, side) { const y = yesRec(stat, side) || {w: 0, n: 0}; return (y.w + PROV.n * PROV.p) / (y.n + PROV.n); }
const recTxt = y => `${y.w}-${y.n - y.w}`;
const isLive = r => !r.start || new Date(r.start).getTime() > Date.now();
function yesCalls() {   // every YES call on the board, likeliest first; games that started drop out while others are still to come
  const A = (D.nba.props || []).map(r => ({r, s: side(r)})).filter(x => x.s.yes), L = A.filter(x => isLive(x.r));
  const k = x => x.s.pb;   // the real chance: honest at every level so far
  return {all: A.length, live: L.length, L: (L.length ? L : A).sort((a, b) => k(b) - k(a))};
}
function likeTxt(stat, side) {   // "YES calls like this: 11-3"
  const y = yesRec(stat, side), k = kindOf(stat, side);
  return y && y.n >= 5 ? `YES calls like this: ${recTxt(y)}` : k && k.n >= 20 ? `leans like this hit ${pct(k.hit)} of ${k.n}` : "no record for this kind yet";
}
function apartRec(yes) {   // the model 10+ points above the books on its own side: [hits, lines] on graded close lines, for YES calls or for the rest
  const X = rsData().L.filter(x => x[7] != null && x[16] != null && x[16] - x[7] >= .0995 && !!x[8] === !!yes); return [X.filter(x => x[10] === 1).length, X.length];
}
function apartSay(r) {   // [points apart, what being this far from the books has really meant, from the record]
  const s = side(r), gap = Math.round(Math.abs(r.gap || 0) * 100), up = r.model >= .5, p = up ? r.model : 1 - r.model, m = up ? r.market : 1 - r.market;
  if (m > p) return [gap, `the books are even surer of the ${up ? "over" : "under"} than the model`];
  const [h, n] = apartRec(s.yes);
  if (s.yes) return [gap, n >= 8 ? `YES calls this far above the books have gone ${h}-${n - h}` : "few YES calls have been this far above the books, so there's no record to lean on yet"];
  return [gap, `the books don't back the model here${n >= 20 ? `, and leans like that have hit ${pct(h / n)} of ${n}: go by the books' number` : ": go by the books' number"}`];
}
const apartTxt = r => { const [g, t] = apartSay(r); return `${g} points apart: ${t}`; };
function apartHTML(r) {   // the note on a player's page
  if (r.market == null || Math.abs(r.gap || 0) < .0995) return "";
  const [g, t] = apartSay(r); return `<p class="note"><b>Model and books are ${g} points apart.</b> ${esc(cap(t))}.</p>`;
}
function lastNightHTML() {   // how the last graded day went, win or lose, at the top of the front page
  const {L} = rsData(); if (!L.length) return "";
  const d = L.map(x => x[1]).sort().pop(), day = L.filter(x => x[1] === d), yes = day.filter(x => x[8] === 1).sort((a, b) => b[10] - a[10]), w = yes.filter(x => x[10] === 1).length;
  const now = typeof etDate === "function" ? etDate(new Date().toISOString()) : D.nba.date || d, gap = Math.round((new Date(now + "T12:00:00") - new Date(d + "T12:00:00")) / 864e5), lab = gap === 1 ? "Last night" : new Date(d + "T12:00:00").toLocaleDateString("en-US", {weekday: "long", month: "short", day: "numeric"});
  const lh = day.filter(x => x[10] === 1).length;
  return `<a class="card tap lastn" href="#results"><span class="ln-t"><b>${esc(lab)}</b><span class="tiny">${yes.length ? `${w} of ${yes.length} YES calls hit` : `no YES calls; the side we leaned hit ${lh} of ${day.length}`} · see every call and why the misses missed ›</span></span>${yes.length ? `<span class="ln-r ${w * 2 >= yes.length ? "up" : "dn"}">${w}-${yes.length - w}</span><span class="ln-d" aria-hidden="true">${yes.slice(0, 40).map(x => `<i class="${x[10] ? "w" : "l"}"></i>`).join("")}</span>` : ""}</a>`;
}
function trustRows() {   // each kind's standing, from its own graded lines: [rank, chip, chip class, name, detail]
  return rsData().K.filter(k => k.n >= 20 || k.yes_n >= 5).map(k => { const y = k.yes_n ? k.yes_hit / k.yes_n : 0, nm = rsKind(k.stat, k.side), lean = `leans hit ${pct(k.hit)} of ${k.n}`;
    return k.paused ? [4, "Don't", "out", nm, `${lean}: no YES until it recovers`]
      : k.yes_n >= 10 && y >= .6 ? [0 - y, "Trust", "yes", nm, `YES calls ${k.yes_hit}-${k.yes_n - k.yes_hit} · ${lean}`]
      : k.yes_n >= 10 ? [2 - y, "Careful", "q", nm, `YES calls ${k.yes_hit}-${k.yes_n - k.yes_hit} · ${lean}`]
      : [3 - k.hit, "Coin flip", "", nm, `${k.yes_n ? `YES calls ${k.yes_hit}-${k.yes_n - k.yes_hit} · ` : "no YES calls · "}${lean}`]; }).sort((a, b) => a[0] - b[0]);
}
function trustHTML() {
  const T = trustRows(); if (!T.length) return "";
  return `<div class="sec"><h3>What to trust right now</h3><span>each kind of call by its own record on real book lines, last 28 days</span></div>
  <div class="card">${T.map(([, chip, c, nm, d]) => `<div class="trr"><span class="chip ${c}">${chip}</span><span><b>${esc(nm)}</b><span class="tiny">${esc(d)}</span></span></div>`).join("")}</div>`;
}
function hisLines(name) {   // every posted line for one player, strongest first: a YES, then the books and the model together
  return propsOf(name).map(r => { const s = side(r), sd = s.over ? "over" : "under", P = playerOf(r), G = P ? gamesOf(P, r.stat).slice(-10) : [];
    return {r, s, sd, h: G.filter(g => s.over ? valOf(g, r.stat) > r.line : valOf(g, r.stat) < r.line).length, n: G.length, k: kindOf(r.stat, sd), y: yesRec(r.stat, sd)}; })
    .sort((a, b) => (b.s.yes - a.s.yes) || (b.s.pb ?? b.s.pm) - (a.s.pb ?? a.s.pm));
}
function hisLinesHTML(name, stat) {   // the side-by-side card on a player's page
  const L = hisLines(name); if (L.length < 2) return "";
  const t = L[0], pick = x => `${x.s.word.toLowerCase()} ${num(x.r.line)} ${STAT[x.r.stat] || x.r.stat}`, nums = x => `${pct(x.s.pb ?? x.s.pm)}${x.s.pk != null ? `: books ${pct(x.s.pk)}, model ${pct(x.s.pm)}` : " by the model"}`;
  const flip = t.k && t.k.n >= 20 && t.k.hit < .53 ? ` Leans like it have hit ${pct(t.k.hit)} of ${t.k.n}, so treat it as a coin flip.` : "";
  const say = t.s.yes ? `Best of his lines: <b>${esc(pick(t))}</b>, a YES (${nums(t)}).` : `None of his lines is a YES. The strongest lean is <b>${esc(pick(t))}</b> (${nums(t)}).${flip}`;
  return `<div class="sec" style="margin-top:22px"><h3>His lines, side by side</h3><span>${say}</span></div>
  <div class="plist hl2">${L.map(x => `<a class="prow${x.r.stat === stat ? " cur" : ""}" href="#p-${propKey(x.r)}"${x.r.stat === stat ? ` aria-current="true"` : ""}><span class="pr-n">${x.s.word} ${num(x.r.line)} ${esc(STAT[x.r.stat] || x.r.stat)}</span>
    <span class="pr-s">projection ${num(x.r.mean)}${x.n ? ` · last ${x.n}: <b class="${x.h / x.n >= .6 ? "up" : x.h / x.n <= .4 ? "dn" : ""}">${x.h}/${x.n}</b>` : ""}${x.s.yes && x.y && x.y.n >= 5 ? ` · YES calls like it <b class="${x.y.w / x.y.n >= .55 ? "up" : x.y.w / x.y.n < .47 ? "dn" : ""}">${recTxt(x.y)}</b>` : x.k && x.k.n >= 20 ? ` · leans like it <b class="${x.k.hit >= .55 ? "up" : x.k.hit < .47 ? "dn" : ""}">${pct(x.k.hit)}</b> of ${x.k.n}` : ""}</span>
    <span class="pr-r"><span class="pr-c ${x.s.yes ? "yes" : ""}">${pct(x.s.pb ?? x.s.pm)}</span><span class="pr-m">${x.s.yes ? "<b>YES</b>" : "no call"}</span></span></a>`).join("")}</div>`;
}
function compareLines(player) {   // the same comparison for the Ask ("LeBron rebounds or assists?")
  const f = findOne(player); if (!f) return {error: `No player matching "${player}" on the board.`};
  const L = hisLines(f.name); if (!L.length) return {error: `No posted lines for ${f.name}.`};
  return {player: f.name, strongest_first: L.map(x => ({pick: `${x.sd} ${x.r.line} ${STAT[x.r.stat] || x.r.stat}`, verdict: x.s.yes ? "YES" : "NO", real_chance: +(x.s.pb ?? x.s.pm).toFixed(3), books: x.s.pk == null ? null : +x.s.pk.toFixed(3), model_alone: +x.s.pm.toFixed(3), projection: x.r.mean,
    last_10_on_this_side: x.n ? `${x.h}/${x.n}` : undefined, season_average: x.r.season_avg, leans_like_this: x.k ? `${pct(x.k.hit)} of ${x.k.n} close lines hit (the app said ${pct(x.k.said)})` : "no record yet", yes_calls_like_this: x.y ? recTxt(x.y) : undefined})),
    note: `Ordered by verdict, then by the real chance (${AN.mix || "three parts books, one part model"}). Say plainly when the strongest is still a coin flip.`};
}
if (!window.__rsBound) {   // the Results view's day and filter chips
  window.__rsBound = true;
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-rsdate],[data-rsf]"); if (!b) return;
    if (b.dataset.rsdate) RS.date = b.dataset.rsdate; if (b.dataset.rsf) RS.f = b.dataset.rsf;
    const box = document.getElementById("rsbox"); if (box) box.innerHTML = rsBoxHTML();
  });
}
