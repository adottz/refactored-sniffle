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
  return `<div class="hitg"><div class="row"><b>By situation · ${esc(sd)} ${num(line)}</b><span class="tiny">his games, last two seasons</span></div>
  <div class="hgr">${C.map(([lab, G, now]) => hitCell(lab, G, stat, won, now, sd, line)).join("")}</div><p class="tiny" style="margin:6px 0 0">Outlined = this game's situation. Defense tiers: EPA allowed that season (top 10 = the best defenses). Small samples: read them as context, not proof.</p></div>`;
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
  const pos = AN.pos(P), x = (DV.teams[opp] || {})[pos], lg = (((DV.lgOf || {})[opp]) || DV.league || {})[pos] || {};   // lgOf: a team's own league averages (soccer)
  if (!x) return "";
  const rows = AN.dvpStats(pos).map(st => { const v = x[st]; if (!v) return ""; const l = lg[st] || [];
    return `<div class="dvr${st === stat ? " on" : ""}"><span>${esc(cap(STAT[st] || st))}</span><span class="n"><b>${num(v[0])}</b> ${heat(v[1], AN.nteams)}</span><span class="tiny n">league ${num(l[0])}<br>last ${AN.win}: ${num(v[2])} (${ord(v[3])})</span></div>`; }).join("");
  return `<div class="card"><div class="row"><b>What ${esc(opp)} allows to ${esc(AN.posName[pos] || pos)}</b><span class="tiny">a game · rank of ${AN.nteams}, 1 = allows the most</span></div>${rows}
  <p class="tiny" style="margin:8px 0 0">Totals for every ${esc(AN.posName[pos] || pos)} who played against them, per game. Green = gives up a lot (good for overs).</p></div>`;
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
