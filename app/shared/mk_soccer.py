"""Turn app/soccer/index.html (a copy of the NFL page) into the soccer app. Every replacement must match exactly.

    cp app/nfl/index.html app/soccer/index.html && python3 app/shared/mk_soccer.py && python3 app/shared/inject.py

Use it when an NFL-page feature should reach the soccer app; for soccer-only changes, edit app/soccer/index.html.
Since Dec 22, 2026 five of its rules no longer match the NFL page (the nav order, "Book lines:", the sort label, two role
rows, REPCFG): it stops and lists them. Fix those rules first, or make the change by hand."""
import os
import re
import sys

P = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "soccer", "index.html")
s = open(P).read()
errs = []


def rep(old, new, n=1):
    global s
    c = s.count(old)
    if (n is None and c < 1) or (n is not None and c != n):
        errs.append(f"expected {n} got {c}: {old[:100]!r}")
        return
    s = s.replace(old, new)


def fn(name, code):
    """Replace a whole top-level function (single-line or ending at a column-0 '}')."""
    global s
    m = re.search(r"\n(async )?function " + re.escape(name) + r"\(", s)
    if not m:
        errs.append(f"function {name} not found")
        return
    a = m.start() + 1
    depth, i, started = 0, a, False
    while i < len(s):           # brace-count to the function's end (template literals are balanced)
        ch = s[i]
        if ch == "{":
            depth += 1; started = True
        elif ch == "}":
            depth -= 1
            if started and depth == 0:
                break
        i += 1
    b = s.index("\n", i) + 1
    s = s[:a] + code.rstrip("\n") + "\n" + s[b:]


# ---------------------------------------------------------------- head, header, footer
rep("<title>Pickcheck NFL</title>", "<title>Pickcheck Soccer</title>")
s = re.sub(r'<meta name="claude:search" content="[^"]*">', '<meta name="claude:search" content="A soccer player-prop and match analytics app: Premier League and La Liga player props, and every match market (result, goals, both teams to score, corners, cards) for the top five European leagues with model, market and blended chances; anytime goal, 2+ goals, assist, goal or assist, to-be-carded, shots and shots on target (La Liga) chances for every regular, with a line lab, hit rates, role (minutes, xG and xA share) and what the opponent concedes; injury news; a slip; your tracked picks; and an analyst you can ask about several picks at once. Chances only.">', s, count=1)
rep('<div><h1>Pickcheck NFL</h1><p class="sub" id="stamp">Loading this week\'s board…</p></div>', '<div><h1>Pickcheck Soccer</h1><p class="sub" id="stamp">Loading the board…</p></div>')
rep('<a href="#tonight">Games</a><a href="#ask">Ask</a><a href="#props">Props</a><a href="#teams">Teams</a><a href="#picks">My picks <span class="n" id="pkn" hidden></span></a><a href="#results">Results</a><a href="#injuries">Injuries</a><a href="#defense">Defense</a><a href="#record">Record</a><a href="#lab">Lab</a>',
    '<a href="#tonight">Matches</a><a href="#ask">Ask</a><a href="#props">Props</a><a href="#picks">My picks <span class="n" id="pkn" hidden></span></a><a href="#results">Results</a><a href="#injuries">News</a>')
s = re.sub(r'<div class="fgrid">.*?</div>\n', '<div class="fgrid">\n      <nav aria-label="Matches"><b>Matches</b><a href="#tonight">Matches and the 60% bar</a><a href="#props">Every prop</a><a href="#injuries">Injury news</a></nav>\n      <nav aria-label="Yours"><b>Yours</b><a href="#picks">My picks</a><a href="#results">Results</a><a href="#ask">Ask Pickcheck</a></nav>\n    </div>\n', s, count=1, flags=re.S)
rep('Sources: the NFL injury report and play-by-play (nflverse), The Odds API (median no-vig chance across US books), the National Weather Service.',
    'Sources: Fantasy Premier League (minutes, goals, assists, xG, xA, injury news), Highlightly (La Liga box scores: shots, xG, xA) and football-data.co.uk (results, fixtures and match prices for the top five leagues). Player props show the model only; books void a player bet if he doesn\'t play, so the chance is for when he plays.')

# ---------------------------------------------------------------- constants
rep('atd: "touchdowns"};', 'atd: "touchdowns",\n  goals: "goals", assists: "assists", ga: "goals + assists", card: "cards", sot: "shots on target", shots: "shots", corners: "corners", m: "minutes", xg: "xG", xa: "xA"};')
rep('atd: "TD"};', 'atd: "TD", goals: "Goals", assists: "Assists", ga: "G+A", card: "Card", sot: "SOT", shots: "Shots"};')
rep('const LAB_STATS = ["pass_yds", "pass_att", "completions", "rush_yds", "rush_att", "rec_yds", "rec", "atd"];', 'const LAB_STATS = ["goals", "assists", "ga", "card", "sot", "shots"];')
rep('Object.assign(TC, NFLC);   // NFL team colors everywhere',
    'const SOCC = {ARS: "#EF0107", AVL: "#670E36", BOU: "#DA291C", BRE: "#E30613", BHA: "#0057B8", CHE: "#034694", COV: "#4FA3D1", CRY: "#1B458F", EVE: "#003399", FUL: "#1A1A1A",\n'
    '  HUL: "#E58A00", IPS: "#0044A9", LEE: "#C9A400", LIV: "#C8102E", MCI: "#6CABDD", MUN: "#DA291C", NEW: "#241F20", NFO: "#DD0000", TOT: "#132257", SUN: "#EB172B"};\n'
    'Object.assign(TC, SOCC);   // Premier League colors')
rep('const SP = "NFL";   // this app\'s sport tag on slip legs and tracked picks', 'const SP = "Soccer";   // this app\'s sport tag on slip legs and tracked picks')
rep('const VOLK = {"targets": "tgt", "carries": "rush_att", "pass attempts": "pass_att", "inside-10 looks": "i10"};', 'const VOLK = {"minutes": "m"};')
s = re.sub(r'const VOLOF = s => [^\n]*\n', 'const VOLOF = s => "minutes";\n', s, count=1)
s = re.sub(r'const boxLine = g => [^\n]*\n', 'const boxLine = g => `${g.m} min · ${g.goals} G · ${g.assists} A · xG ${num(g.xg, 2)} · xA ${num(g.xa, 2)}${g.shots != null ? ` · ${g.shots} shots, ${g.sot} on target` : ""}${g.card ? " · carded" : ""}`;\n', s, count=1)
rep('localStorage.getItem("nfl-ui")', 'localStorage.getItem("soc-ui")')
rep('localStorage.setItem("nfl-ui"', 'localStorage.setItem("soc-ui"')
rep('localStorage.getItem("nfl-slip")', 'localStorage.getItem("soc-slip")')
rep('localStorage.setItem("nfl-slip"', 'localStorage.setItem("soc-slip"')
rep('function heat(rank, n = 32, good = false) {', 'function heat(rank, n = 20, good = false) {')
fn("stchip", '''function stchip(st) {
  if (!st) return "";
  const c = /^(Out|Susp|Unav)/.test(st) ? "out" : /^(Doubtful|Questionable)/.test(st) ? "q" : "";
  return `<span class="chip ${c}">${esc(st)}</span>`;
}''')
fn("side", '''function side(r) {   // every soccer prop is a yes bet (scores, assists, carded): the chance is the model's for "yes"
  const pm = r.model, pk = r.market == null ? null : r.market, pb = r.blend ?? r.model;
  return {over: true, word: "Over", pm, pk, pb, agree: pk == null ? pm >= .5 : pm >= .5 && pk >= .5, yes: pm >= 0.6 && (pk == null || pk >= .55) && !pausedKind(r.stat, "over")};
}''')
fn("legR", '''function legR(a, b) {   // no same-game links are measured for soccer props yet: legs count as independent
  return null;
}''')

# ---------------------------------------------------------------- art
fn("fieldArt", '''function pitchArt() {   // a football pitch: halfway line, centre circle, both boxes; decorative
  return `<svg class="art" viewBox="0 0 500 320" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true" focusable="false"><rect x="4" y="4" width="492" height="312"/><line x1="250" y1="4" x2="250" y2="316"/><circle cx="250" cy="160" r="48"/><rect x="4" y="80" width="78" height="160"/><rect x="418" y="80" width="78" height="160"/><rect x="4" y="122" width="28" height="76"/><rect x="468" y="122" width="28" height="76"/></svg>`;
}''')
rep("fieldArt()", "pitchArt()", None)
rep('''  x.save(); x.globalAlpha = .09; x.strokeStyle = "#fff"; x.lineWidth = 5;   // yard lines and hash marks
  for (let i = 0; i <= 10; i++) { x.beginPath(); x.moveTo(60 + i * 96, 520); x.lineTo(60 + i * 96, 1350); x.stroke(); }
  x.lineWidth = 4; for (let i = 1; i < 50; i++) { const xx = 60 + i * 19.2; [700, 1060].forEach(yy => { x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx, yy + 26); x.stroke(); }); }
  x.restore();''', '''  x.save(); x.globalAlpha = .09; x.strokeStyle = "#fff"; x.lineWidth = 5;   // pitch lines
  x.strokeRect(40, 560, 1000, 760); x.beginPath(); x.moveTo(40, 940); x.lineTo(1040, 940); x.stroke(); x.beginPath(); x.arc(540, 940, 110, 0, Math.PI * 2); x.stroke();
  x.strokeRect(330, 560, 420, 170); x.strokeRect(330, 1150, 420, 170);
  x.restore();''')
rep('cText(x, "PICKCHECK NFL", 64, 92,', 'cText(x, "PICKCHECK SOCCER", 64, 92,')

# ---------------------------------------------------------------- the 60% chart and spotlight: model only
fn("gateRows", '''function gateRows() { return (D.nba.props || []).map(r => ({b: Math.floor(r.model * 100 + 1e-9), m: r.model, k: r.market == null ? null : r.market})); }''')
fn("gateTitle", '''function gateTitle(c) { return c.above ? `${c.above} prop${c.above > 1 ? "s" : ""} at ${BAR}%+ by the model` : `No prop at ${BAR}%+ by the model`; }''')
fn("gateFigs", '''function gateFigs(c) {
  return `<div><b>${rollHTML(String(c.above), "g-above")}</b><span class="t">props at ${BAR}%+ by the model, of ${c.n}</span></div>
  <div><b>${c.n}</b><span class="t">props on the board: the model's chance (no market pulled for player props)</span></div>`;
}''')
fn("gateLegend", '''function gateLegend(c) { return `<span><i style="background:var(--ac)"></i>${BAR}%+ · ${c.above}</span><span><i style="background:var(--mk);opacity:.5"></i>under the bar · ${c.n - c.above}</span>`; }''')
fn("spotRows", '''function spotRows() {
  const P = (D.nba.props || []).map(r => ({r, s: side(r)}));
  let L = P.filter(x => x.s.pm >= BAR / 100 - 1e-9), label = `The model's ${BAR}%+ props`;
  if (!L.length) { L = P.slice(); label = "The model's highest chances"; }
  const seen = new Set();   // one card per player: his likeliest line
  return {label, L: L.sort((a, b) => b.s.pm - a.s.pm).filter(x => { const k = x.r.pid || x.r.name; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 20)};
}''')
rep('<p>model <b>${pct(s.pm)}</b><br>market <b>${pct(s.pk)}</b><br>projection ${num(r.mean)}<br>${num(r.min_proj, 1)} ${esc(r.vol_label || "")}</p>',
    '<p>model <b>${pct(s.pm)}</b><br>expected ${num(r.mean, 2)}<br>${num(r.min_proj, 0)} minutes</p>')
rep("Math.max(r.model, 1 - r.model)", "r.model", None)
rep('(r.stat === "atd" ? r.model : r.model)', 'r.model')

# ---------------------------------------------------------------- matches
fn("posterHTML", '''function posterHTML(g, big) {   // home on the left, as soccer lists it
  const imp = g.implied || {};
  return `<div class="poster ${big ? "big" : ""}" style="--a:${deep(TC[g.home])};--h:${deep(TC[g.away])}">${pitchArt()}
    <div class="pt"><span>${esc(g.when)} ET</span><span>GW${esc(g.gw)}${imp[g.home] != null ? ` · xG ${num(imp[g.home], 2)}-${num(imp[g.away], 2)}` : ""}</span></div>
    <div class="pm"><b>${esc(g.home)}</b><i>v</i><b>${esc(g.away)}</b></div>
    <div class="pn"><span>${esc(big ? g.home_name : mascot(g.home_name))}</span><span>${esc(big ? g.away_name : mascot(g.away_name))}</span></div></div>`;
}''')
fn("tapeHTML", '''function tapeHTML(g) {   // expected goals, side by side
  const imp = g.implied || {}, h = imp[g.home], a = imp[g.away];
  if (h == null || a == null) return "";
  return `<div class="tape"><div class="tb" role="img" aria-label="expected goals: ${esc(g.home)} ${num(h, 2)}, ${esc(g.away)} ${num(a, 2)}"><i style="width:${(h / (a + h) * 100).toFixed(1)}%;background:${TC[g.home] || "var(--ac)"}"></i><i style="flex:1;background:${TC[g.away] || "var(--mk)"}"></i></div><div class="tl"><span>${esc(g.home)} ${num(h, 2)}</span><span>expected goals</span><span>${esc(g.away)} ${num(a, 2)}</span></div></div>`;
}''')
fn("tonight", '''function tonight() {
  const G = D.nba.games || [], props = D.nba.props || [], c = gateCounts(BAR);
  return `<div class="hero">${pitchArt()}<div class="lede"><h2 id="gtitle">${esc(gateTitle(c))}</h2><p class="muted"><span id="gsub">${props.length} props in ${G.length} matches</span> · gameweek ${esc(D.nba.week)}</p></div></div>
  <div id="spotsec">${spotlightHTML()}</div>
  ${repSectionHTML()}
  <div class="sec"><h3>Every prop on one scale</h3><span>the model's chance for each prop · tap a column for its props</span></div>
  ${gateHTML()}
  <div class="sec"><h3>Premier League · ${G.length} matches</h3><span>tap a match for every market, its players and the news</span></div>
  <div class="glist">${G.map(g => { const m = k => (g.markets || []).find(x => x.key === k) || {}, h = m("home"), dr = m("draw"), a = m("away"), o = m("o25");
    const out = [g.home, g.away].map(t => (g.injuries[t] || []).filter(x => /^(Out|Susp)/.test(x.status)).length).reduce((x, y) => x + y, 0);
    return `<a class="grow" href="#g-${esc(g.id)}" style="--ca:${TC[g.home] || "var(--ac)"};--ch:${TC[g.away] || "var(--mk)"}">
      <span class="gr-t">${esc(g.home)}<i>v</i>${esc(g.away)}</span><span class="gr-w">${esc(g.when)} ET</span>
      <span class="gr-s">${esc(g.home)} <b>${pct(h.blend)}</b> · draw ${pct(dr.blend)} · ${esc(g.away)} <b>${pct(a.blend)}</b> · over 2.5 ${pct(o.blend)} · <b>${out}</b> out · <b>${g.lines}</b> props</span></a>`; }).join("")}</div>`;
}''')
fn("gameView", '''function profileRows(g) {   // what each side concedes a match (season, last 5), ranks of 20
  const P = g.profile || {}, labs = [["goals", "Goals conceded"], ["sot", "Shots on target conceded"], ["corners", "Corners conceded"], ["card", "Cards their opponents get"]];
  const cell = (t, k) => { const v = (P[t] || {})[k]; return v ? `${num(v[0])} ${heat(v[1], 20)}<br><span class="tiny">L5 ${num(v[2])} ${ord(v[3])}</span>` : "–"; };
  return `<p class="tiny" style="margin:0 0 14px">A match, this season, then the last 5. Rank 1 of 20 = concedes the most.</p><div class="card tw"><table><thead><tr><th>Per match</th><th class="n">${esc(g.home)}</th><th class="n">${esc(g.away)}</th></tr></thead><tbody>
  ${labs.map(([k, l]) => `<tr><td>${esc(l)}</td><td class="n">${cell(g.home, k)}</td><td class="n">${cell(g.away, k)}</td></tr>`).join("")}</tbody></table></div>`;
}
function gameView(id) {
  const g = gameOf(id);
  if (!g) return `<a class="back" href="#tonight">← Matches</a><p>Match not found.</p>`;
  const props = (D.nba.props || []).filter(r => r.game_id === id).sort((a, b) => b.model - a.model);
  const mk = g.markets || [];
  const mrow = m => `<div class="mkr"><span>${esc(m.label)}${m.exp != null ? `<span class="tiny">expected ${num(m.exp)}</span>` : ""}</span><span class="n"><b>${pct(m.blend)}</b></span><span class="n tiny">model ${pct(m.model)}${m.market != null ? `<br>market ${pct(m.market)}` : ""}</span></div>`;
  const groups = [["Result", mk.filter(m => ["home", "draw", "away", "dc_home", "dc_away"].includes(m.key))], ["Goals", mk.filter(m => /^(o15|o25|o35|btts|h_|a_)/.test(m.key))], ["Corners and cards", mk.filter(m => /^(corners|cards)/.test(m.key))]];
  const nNews = [g.home, g.away].map(t => (g.injuries[t] || []).length).reduce((a, b) => a + b, 0);
  const injList = t => { const L = g.injuries[t] || []; return `<div class="card"><div class="row"><h3>${dot(t)}${esc(t)}</h3></div>${L.length ? `<div class="list" style="margin-top:12px">${L.map(x => `<div class="row"><span>${esc(x.player)} <span class="tiny">${esc(x.pos || "")}${x.reason ? " · " + esc(x.reason) : ""}</span></span>${stchip(x.status)}</div>`).join("")}</div>` : `<p class="muted small">Nobody listed.</p>`}</div>`; };
  return `<a class="back" href="#tonight">← Matches</a>
  <h2 class="sr-only">${esc(g.home_name)} v ${esc(g.away_name)}</h2>
  ${posterHTML(g, true)}${tapeHTML(g)}
  <p class="muted small" style="margin-top:12px">${g.mode === "market" ? "Match markets: the goals model fit to the match prices (the backtested blend)." : "No match prices yet: the team-data model alone, which the backtest shows is weaker than the market."}${g.ref ? ` ${esc(cap(g.ref))}.` : ""}</p>
  ${panes("game", [
    ["markets", "Markets", groups.filter(([, L]) => L.length).map(([t, L]) => `<div class="card"><b>${esc(t)}</b><div class="mkr hd"><span></span><span class="n tiny">Chance</span><span class="n tiny">Model · market</span></div>${L.map(mrow).join("")}</div>`).join("") || `<p class="muted">No markets for this match.</p>`],
    ["players", `Players ${props.length}`, props.length ? plistMore(props, "g-" + g.id) : `<p class="muted">No player props.</p>`],
    ["news", `News ${nNews}`, `<p class="tiny" style="margin:0 0 14px">Fantasy Premier League status and news.</p><div class="grid">${injList(g.home)}${injList(g.away)}</div>`],
    ["defense", "Defense", profileRows(g)]])}`;
}''')
rep('<p class="muted">NFL injury report (nflverse), ${esc(D.nba.injury_report.time || "")}. Skill players who missed practice are listed even without a game status. Tap a game.</p>',
    '<p class="muted">${esc(D.nba.injury_report.time || "")}: who is out, suspended or doubtful for each match. Tap a match.</p>')
rep('<h2>Injury report</h2>', '<h2>Injury news</h2>')

# ---------------------------------------------------------------- player page
rep('<div class="ph-l"><a href="#t-${esc(r.team)}">${esc(r.team)} team page</a><a href="#t-${esc(r.opp)}">${esc(r.opp)} team page</a></div>', '')
rep('<div><b>${pct(s.pk)}</b><span>market${r.one_sided ? " (estimated: books post only Yes)" : ""}, ${r.books} books</span></div>',
    '<div><b>${P && P.p_start != null ? pct(P.p_start) : "–"}</b><span>start chance</span></div>')
rep('<div><b>${num(r.mean)}</b><span>projection, median ${num(r.median)}</span></div>', '<div><b>${num(r.mean, 2)}</b><span>expected ${esc(STAT[r.stat] || r.stat)}</span></div>')
rep('Book lines:', 'His props:')
fn("volFold", '''function volFold(P, r) {   // how the model set his chances
  const notes = (P.notes || []).filter(Boolean);
  return fold("vol", "How the model set his chances", `start chance ${pct(P.p_start)} · ${num(P.min_proj, 0)} expected minutes`, `<p class="small" style="margin:0">${esc(cap(P.proj || ""))}</p>${notes.length ? `<p class="small" style="margin:8px 0 0"><b>Notes:</b> ${esc(notes.join("; "))}</p>` : ""}
    <p class="tiny" style="margin:8px 0 0">Goals: team expected goals x his share x minutes / 90 (Poisson), fit on earlier gameweeks. Books void the bet if he doesn't play, so these chances are for when he plays.</p>`);
}''')
fn("trends", '''function trends(P) {   // the lab's stat game by game, then his minutes
  return trend(P.last, LAB.stat, LAB.line, `${cap(STAT[LAB.stat])}, game by game`) + trend(P.last, "m", P.min_proj ?? null, "Minutes, game by game", "projected", true);
}''')
rep("Week ${g.w}", "GW${g.w}", None)
rep('<p class="tiny" style="margin:22px 0 10px">Write-up data for the ${esc(STAT[r.stat])} ${num(r.line)} line: who\'s out, profile, opponent defense, similar players, splits, talking points.</p><div id="cardsec">${cardSections(CARDS && CARDS.nba[`${name}|${r.stat}`])}</div>',
    '<p class="tiny" style="margin:22px 0 10px">Write-up data: the match, his role, form and the news.</p><div id="cardsec">${cardSections(CARDS && CARDS.nba[`${name}|all`])}</div>')
rep('CARDS.nba[`${r.name || r.player}|${r.stat}`]', 'CARDS.nba[`${r.name || r.player}|all`]')
rep('const card = f.sport === "NFL-old" ? (CARDS.nfl || {})[`${f.name}|${stat}`] : CARDS.nba[`${f.name}|${stat}`];', 'const card = CARDS.nba[`${f.name}|all`];')

# ---------------------------------------------------------------- props
rep('${["all", "pass_yds", "rush_yds", "rec_yds", "rec", "atd"].map(k =>', '${["all", "goals", "assists", "ga", "card", "sot", "shots"].map(k =>')
rep('placeholder="Player or team (e.g. BUF)"', 'placeholder="Player or team (e.g. ARS)"')
rep('Both agree first', 'Highest chance first')
s = re.sub(r'\$\{yes\} with a side at 60%\+ by the model\.[^<]*</p>', '${yes} at 60%+ by the model. Player props show the model only (no market pulled); books void a bet if he doesn\'t play, so the chance is for when he plays.</p>', s, count=1)

# ---------------------------------------------------------------- views
rep('const views = {tonight, ask: askView, props: propsView, teams: teamsView, picks: picksView, results: resultsView, injuries, defense, record, lab};', 'const views = {tonight, ask: askView, props: propsView, picks: picksView, results: resultsView, injuries};')

# ---------------------------------------------------------------- ask
rep('game: g ? `${g.away} @ ${g.home} ${g.when || g.tip} ET, ${g.home} ${g.spread_home} total ${g.total}` : undefined', 'game: g ? `${g.home} v ${g.away}, ${g.when} ET` : undefined')
s = re.sub(r'description: "Find this week[^"]*"', 'description: "Find Premier League and La Liga players on this board by a name or nickname. Returns name, team, opponent and their props. Use first when a name is uncertain."', s, count=1)
s = re.sub(r'description: "The system\'s chance for one NFL player prop[^"]*"', 'description: "The model\'s chance for one Premier League or La Liga player prop at ANY line: over and under chances, YES/NO (YES needs 60%+, and the market 55%+ when a book line is posted at that number), expected count, his last 15 appearances with hit counts, season average, status and news. Stats: goals (0.5 = anytime goal, 1.5 = 2+ goals), assists, ga (goal or assist), card (to be carded), sot (shots on target) and shots (La Liga only). The chance is for when he plays."', s, count=1)
s = re.sub(r'description: "The full write-up data for a player\'s posted line[^"]*"', 'description: "The write-up data for a player: the match (his team\'s expected goals, referee), his role (start chance, minutes, share of team xG and xA), his last 5 appearances and the news (Fantasy Premier League; none for La Liga). Use it for every write-up."', s, count=1)
s = re.sub(r'description: "This week\'s NFL game for a team[^"]*"', 'description: "A match for a team (Premier League, La Liga, Serie A, Bundesliga or Ligue 1): kickoff, every match market (result, double chance, goals over/under, both teams score, team goals, corners, cards) with model, market and blended chances, expected goals, the referee, who is out or doubtful, and what each side concedes a match."', s, count=1)
s = re.sub(r'description: "team abbreviation like BUF, CHI, KC, or a team name"', 'description: "team code like ARS, MUN, CHE, or a team name"', s, count=1)
s = re.sub(r'description: "This week\'s NFL lines ranked[^"]*"', 'description: "The board\'s player props ranked by the model\'s chance (\'model\' or \'agree\'). Optional stat filter (goals, assists, ga, card, sot, shots)."', s, count=1)
rep('nfl_model_sides_at_60_plus:', 'soccer_props_at_60_plus:')
fn("gameReport", '''function gameReport(team) {
  const t = String(team).toUpperCase().trim();
  let g = gameOfTeam(t);
  if (!g) g = (D.nba.games || []).find(x => (x.home_name + " " + x.away_name).toLowerCase().includes(String(team).toLowerCase()));
  if (!g) return {error: `No match on this board for "${team}".`};
  return {match: `${g.home_name} v ${g.away_name}, ${g.when} ET (${g.gw ? "Premier League gameweek " + g.gw : g.league})`, form: g.form, how: g.mode === "market" ? "goals model fit to the match prices (backtested blend)" : "team-data model only (no prices yet)",
    expected_goals: g.implied, referee: g.ref, markets: (g.markets || []).map(m => `${m.label}: ${pct(m.blend, 1)} (model ${pct(m.model)}${m.market != null ? `, market ${pct(m.market)}` : ""})`),
    news: Object.fromEntries([g.home, g.away].map(x => [x, (g.injuries[x] || []).map(i => `${i.player}: ${i.status}${i.reason ? " (" + i.reason + ")" : ""}`)])),
    concedes_per_match_rank_of_20: g.profile, top_props: (D.nba.props || []).filter(r => r.game_id === g.id).sort((a, b) => b.model - a.model).slice(0, 12).map(r => `${r.name} (${r.team}) ${STAT[r.stat]} over ${r.line}: ${pct(r.model)}`)};
}''')
fn("rules", '''function rules() {
  return `You are Pickcheck, the owner's soccer analyst inside their phone app (player props: Premier League and La Liga; match markets: the top five leagues). Today is ${D.nba.date}. The board has ${(D.nba.games || []).length} matches (gameweek ${D.nba.week}); built ${D.built_et}; news: ${D.nba.injury_report.time}.
Use the tools for every number. Never invent stats, lines, injuries or odds. If a tool has no data, say what's missing.
The owner's rules:
- For any single pick: the first line is "VERDICT: YES" or "VERDICT: NO" with the system's chance for that side. YES needs the system's chance at 60%+ AND, when a book line is posted at that number, the market's no-vig chance at 55%+ on the same side (the owner's rule since Dec 20, 2026: the model's lone 60%+ calls have hit about 48% on real lines). If the model is 60%+ but the market isn't at 55%, the verdict is NO: say the model likes it and the market doesn't. With no book line at that number, YES at 60%+ by the model, and say no market confirms it. If check_line's kind_record says paused, the verdict is NO: that kind of pick has clearly lost on close lines lately (give its record). For a NO say whether it's close but short of 60%, a coin flip, or the data leans the other way.
- Then a data-dense write-up in a sharp bettor's voice. Cover:
  - his role: start chance, expected minutes, share of his team's xG / xA, xG and xA per 90 (La Liga: shots and shots on target per 90 too);
  - form: his last appearances (goals, assists, xG, xA, minutes) and hit rates at this line;
  - the match: his team's expected goals, the opponent and what it concedes, the referee for cards;
  - news: injuries, suspensions, rotation.
- Then "Against:" (the best case for the other side) and "Flips if:" (what would change it, e.g. he starts on the bench).
- Player props show the model only (no market pulled). Match markets have the market's chance where football-data has prices.
- Books void a player bet if he doesn't play, so the chances are for when he plays. Say so when the start chance is under 70%.
- Never mention EV, +EV, value, juice, odds or prices. Chances only.
- News: from Fantasy Premier League at the time above (Premier League only). La Liga has no injury feed here: say so, and tell the owner to tick the news search or use the News check. For anything later, the same.
- La Liga props come from Highlightly box scores (shots and shots on target too) and the tested La Liga model; Serie A, Bundesliga and Ligue 1 have match markets only.
- Phone format: short paragraphs and bullets, no wide tables.
Workflow for a pick: check_line at the owner's line (find_player first if the name is unclear), then writeup_data, then game_report for the match. Match bets (result, goals, both teams score, corners, cards): use game_report.
Slips: read it with the slip tool, give each leg its own VERDICT line, then the chance all hit (no same-game links are measured for soccer: legs from one match are linked in reality, so treat the product as a guide) and name the weakest leg.`;
}''')
fn("askSugs", '''function askSugs() { const t = (D.nba.props || []).filter(r => r.stat === "goals" && r.line === .5).sort((a, b) => b.model - a.model)[0];
  return ["Best anytime goalscorers this gameweek", "Who's most likely to be carded?", t ? `Write up ${t.name} to score` : "", "Which match looks highest scoring?"].filter(Boolean); }''')
rep('const STATCODES = "pass_yds (passing yards), pass_att (pass attempts), completions, rush_yds (rushing yards), rush_att (carries), rec_yds (receiving yards), rec (receptions), atd (anytime touchdown)";',
    'const STATCODES = "goals (anytime goal: line 0.5; 2+ goals: line 1.5), assists (to assist: 0.5), ga (goal or assist: 0.5), card (to be carded: 0.5), sot (shots on target: 0.5, 1.5, 2.5), shots (0.5, 1.5, 2.5, 3.5)";')
rep('const ASK_PH = "One pick, or several (one per line). e.g.\\nJosh Allen over 252.5 passing yards\\nJames Cook anytime TD";', 'const ASK_PH = "One pick, or several (one per line). e.g.\\nHaaland to score\\nRice to be carded\\nMbappé over 1.5 shots on target";')
rep('"anytime td": "atd", "anytime touchdown": "atd", "td": "atd", "tds": "atd", "touchdown": "atd", "touchdowns": "atd", "to score": "atd"};',
    '"anytime td": "atd", "to score": "goals", "anytime goal": "goals", "anytime goalscorer": "goals", "goal": "goals", "goals": "goals", "assist": "assists", "to assist": "assists",\n  "goal or assist": "ga", "g+a": "ga", "card": "card", "carded": "card", "to be carded": "card", "booked": "card", "yellow card": "card",\n  "shots on target": "sot", "shot on target": "sot", "sot": "sot", "shots": "shots", "shot": "shots"};')
s = re.sub(r'const res = await SAMPLE\(`Find the latest news \(last 48 hours\) on NFL player[^`]*`',
           'const res = await SAMPLE(`Find the latest news (last 48 hours) on soccer player ${name} (${team}) before his next match vs ${opp}: injury status, suspension, expected lineup (starting or bench) and rotation. Facts only: each bullet with its source and time. Never cite ESPN. If nothing new, say so. At most 6 short bullets. No betting advice.`', s, count=1)
# analytics config
s = re.sub(r'const AN = \{nteams: 32.*?gameLine: g => `week \$\{g\.w\} · ` \+ boxLine\(g\)\};\n', '''const AN = {nteams: 20, win: 5, pos: P => "ALL", posName: {ALL: "opponents"},   // analytics config (app/shared/analytics.js)
  dvpStats: pos => ["goals", "sot", "corners", "card"],
  roleMetrics: P => [["m", "Minutes a game", "n1"], ["xg", "xG a game", "n2"], ["xa", "xA a game", "n2"], ["xg90", "xG per 90", "n2"], ["xa90", "xA per 90", "n2"],
    ["shg", "Share of team xG", "pct", "while he's on the pitch"], ["sha", "Share of team xA", "pct", "while he's on the pitch"]],
  roleKey: P => "xg", defaultSide: "over",
  gameLine: g => `${g.wl || "GW" + g.w} · ` + boxLine(g)};
''', s, count=1, flags=re.S)

rep("</style>", ".mkr{display:grid;grid-template-columns:minmax(0,1fr) 64px 108px;gap:10px;align-items:center;padding:10px 0;border-top:1px solid var(--line);font-size:15px}\n.mkr.hd{border-top:0;padding:8px 0 0}\n.mkr>span:first-child{display:flex;flex-direction:column}\n.mkr .n{text-align:right;white-space:nowrap}\n</style>")
rep('<span id="gsub">${props.length} props in ${G.length} matches</span> · gameweek ${esc(D.nba.week)}</p></div></div>', '<span id="gsub">${props.length} props in ${G.length} matches</span> · gameweek ${esc(D.nba.week)}</p><p class="muted small">Goals are rare, so player props seldom reach 60%: a top striker scores in about 1 match in 3. The board leads with the highest chances.</p></div></div>')
# ---------------------------------------------------------------- top 5 leagues, form, set pieces (Dec 20, 2026)
rep("D.nba = D.board; D.nfl = {props: []};", "D.nba = D.board; D.nfl = {props: []}; Object.assign(TC, D.nba.colors || {});")
fn("tonight", """function tonight() {
  const G = D.nba.games || [], props = D.nba.props || [], c = gateCounts(BAR);
  const ORDER = ["Premier League", "La Liga", "Serie A", "Bundesliga", "Ligue 1"], by = {};
  G.forEach(g => (by[g.league || "Premier League"] = by[g.league || "Premier League"] || []).push(g));
  const row = g => { const m = k => (g.markets || []).find(x => x.key === k) || {}, h = m("home"), dr = m("draw"), a = m("away"), o = m("o25");
    const out = [g.home, g.away].map(t => ((g.injuries || {})[t] || []).filter(x => /^(Out|Susp)/.test(x.status)).length).reduce((x, y) => x + y, 0);
    return `<a class="grow" href="#g-${esc(g.id)}" style="--ca:${TC[g.home] || "var(--ac)"};--ch:${TC[g.away] || "var(--mk)"}">
      <span class="gr-t">${esc(g.home)}<i>v</i>${esc(g.away)}</span><span class="gr-w">${esc(g.when)} ET</span>
      <span class="gr-s">${esc(g.home)} <b>${pct(h.blend)}</b> · draw ${pct(dr.blend)} · ${esc(g.away)} <b>${pct(a.blend)}</b> · over 2.5 ${pct(o.blend)}${g.lines ? ` · <b>${g.lines}</b> props` : ""}${out ? ` · <b>${out}</b> out` : ""}</span></a>`; };
  return `<div class="hero">${pitchArt()}<div class="lede"><h2 id="gtitle">${esc(gateTitle(c))}</h2><p class="muted"><span id="gsub">${props.length} player props · ${G.length} matches in ${Object.keys(by).length} leagues</span></p><p class="muted small">Goals are rare, so player props seldom reach 60%: a top striker scores in about 1 match in 3. Player props: Premier League and La Liga (La Liga adds shots and shots on target); match markets: all five leagues.</p></div></div>
  <div id="spotsec">${spotlightHTML()}</div>
  ${repSectionHTML()}
  <div class="sec"><h3>Every prop on one scale</h3><span>the model's chance for each prop · tap a column for its props</span></div>
  ${gateHTML()}
  ${ORDER.filter(l => by[l]).map(l => `<div class="sec"><h3>${esc(l)} · ${by[l].length} match${by[l].length > 1 ? "es" : ""}</h3><span>${l === "Premier League" ? "tap a match for every market, its players and the news" : l === "La Liga" ? "tap a match for every market, its players and both teams' form" : "every match market and both teams' form"}</span></div><div class="glist">${by[l].map(row).join("")}</div>`).join("")}`;
}""")
rep("""<div class="pt"><span>${esc(g.when)} ET</span><span>GW${esc(g.gw)}${imp[g.home] != null""", """<div class="pt"><span>${esc(g.when)} ET</span><span>${g.gw ? "GW" + esc(g.gw) : esc(g.league || "")}${imp[g.home] != null""")
rep("""    ["players", `Players ${props.length}`, props.length ? plistMore(props, "g-" + g.id) : `<p class="muted">No player props.</p>`],
    ["news", `News ${nNews}`, `<p class="tiny" style="margin:0 0 14px">Fantasy Premier League status and news.</p><div class="grid">${injList(g.home)}${injList(g.away)}</div>`],
    ["defense", "Defense", profileRows(g)]])}`;""", """    ["reporter", "Reporter", repCardHTML(g)],
    ["form", "Form", formHTML(g)],
    ["players", "Players" + (props.length ? ` ${props.length}` : ""), props.length ? plistMore(props, "g-" + g.id) : `<p class="muted">${["Premier League", "La Liga"].includes(g.league || "Premier League") ? "No player props." : `Player props cover the Premier League and La Liga: there's no free player data for ${esc(g.league)} yet.`}</p>`],
    ["news", "News" + ((g.league || "Premier League") === "Premier League" ? ` ${nNews}` : ""), (g.league || "Premier League") === "Premier League" ? `<p class="tiny" style="margin:0 0 14px">Fantasy Premier League status and news.</p><div class="grid">${injList(g.home)}${injList(g.away)}</div>` : `<p class="muted">No injury feed for ${esc(g.league)} yet: use the News check or ask.</p>`],
    ["defense", "Defense", profileRows(g)]])}`;""")
rep("""function gameView(id) {""", """function formHTML(g) {   // both teams: last 5 results, goals for and against, both-score and 3+ goal rates (this season)
  const F = g.form || {}, pc = v => v == null ? "–" : Math.round(v * 100) + "%";
  const side = t => { const x = F[t] || {}, nm = (t === g.home ? g.home_name : g.away_name) || t; if (!x.n) return `<div class="card"><b>${dot(t)}${esc(nm)}</b><p class="muted small">No results this season.</p></div>`;
    return `<div class="card"><div class="row"><b>${dot(t)}${esc(nm)}</b><span class="tiny">${x.n} matches · ${x.pts} points${x.pts5 != null ? ` · last 5: ${x.pts5}` : ""}</span></div>
      <div class="l5" style="margin:10px 0">${(x.last5 || []).map(z => `<span class="${z.r === "W" ? "w" : z.r === "L" ? "l" : ""}" title="${esc(z.d)}">${z.r}<small>${z.h ? "v" : "@"} ${esc(z.o)} ${z.gf}-${z.ga}</small></span>`).join("")}</div>
      <div class="rlr hd"><span></span><span class="n tiny">Season</span><span class="n tiny">Last 5</span></div>
      <div class="rlr"><span>Goals scored a match</span><span class="n">${num(x.gf, 2)}</span><span class="n">${num(x.gf5, 2)}</span></div>
      <div class="rlr"><span>Goals conceded a match</span><span class="n">${num(x.ga, 2)}</span><span class="n">${num(x.ga5, 2)}</span></div>
      <div class="rlr"><span>Both teams scored</span><span class="n">${pc(x.btts)}</span><span class="n">${pc(x.btts5)}</span></div>
      <div class="rlr"><span>3+ goals in the match</span><span class="n">${pc(x.o25)}</span><span class="n">${pc(x.o25_5)}</span></div>
      <div class="rlr"><span>Clean sheets</span><span class="n">${pc(x.cs)}</span><span class="n">${pc(x.cs5)}</span></div>
      <div class="rlr"><span>Scored a match at home</span><span class="n">${num(x.home_gf, 2)}</span><span class="n"></span></div>
      <div class="rlr"><span>Scored a match away</span><span class="n">${num(x.away_gf, 2)}</span><span class="n"></span></div>
      <div class="rlr"><span>Conceded a match at home</span><span class="n">${num(x.home_ga, 2)}</span><span class="n"></span></div>
      <div class="rlr"><span>Conceded a match away</span><span class="n">${num(x.away_ga, 2)}</span><span class="n"></span></div></div>`; };
  return `<p class="tiny" style="margin:0 0 14px">This season's results (football-data.co.uk). The match markets above already use these through the goals model.</p>${side(g.home)}${side(g.away)}`;
}
function gameView(id) {""")
rep("""    ["shg", "Share of team xG", "pct", "while he's on the pitch"], ["sha", "Share of team xA", "pct", "while he's on the pitch"]],""", """    ["shg", "Share of team xG", "pct", "while he's on the pitch"], ["sha", "Share of team xA", "pct", "while he's on the pitch"],
    ["thr90", "Threat per 90", "n1", "FPL's shooting-threat index"], ["cre90", "Creativity per 90", "n1", "FPL's chance-creation index"],
    ["sh90", "Shots per 90", "n2"], ["sot90", "Shots on target per 90", "n2"], ["shs", "Share of team shots on target", "pct", "while he's on the pitch"]],""")
rep("""function injuries() {   // one fold per game: who's out in the summary, the lists and who gains inside
  const G = D.nba.games || [];""", """function injuries() {   // one fold per game: who's out in the summary, the lists and who gains inside
  const G = (D.nba.games || []).filter(g => Object.values(g.injuries || {}).some(L => L.length));""")
rep('Goals: team expected goals x his share x minutes / 90 (Poisson), fit on earlier gameweeks. Books void', 'Goals: team expected goals x his share x minutes / 90 (Poisson), tested walk-forward on this season${P.league === "La Liga" ? "; shots and shots on target: the team\'s expected shots x his share x minutes / 90 (negative binomial)" : ""}. Books void')
rep('book: posted ? {line: posted.line, market_over: +posted.market.toFixed(3),', 'book: posted && posted.market != null ? {line: posted.line, market_over: +posted.market.toFixed(3),')
rep(': "no book line posted for this stat"};', ': "no book line pulled: player props show the model only"};')
rep('last_games: P.last.map(x => `week ${x.w} ${x.s} vs ${x.o}:', 'last_games: P.last.map(x => `${x.wl || "GW" + x.w} vs ${x.o}:')
rep('${posted ? ` · <b>book line ${num(posted.line)}</b>', '${posted && posted.market != null ? ` · <b>book line ${num(posted.line)}</b>')
rep('sub: `${r.team} vs ${r.opp} · NFL`', 'sub: `${r.team} vs ${r.opp} · ${r.league === "La Liga" ? "La Liga" : "EPL"}`')
rep('const c = chanceAt(P.dist[LAB.stat], LAB.line, LAB.stat), best = c.over >= c.under ? "over" : "under", pick = LAB.side || best;', 'const c = chanceAt(P.dist[LAB.stat], LAB.line, LAB.stat), best = c.over >= c.under ? "over" : "under", pick = LAB.side || "over";   // yes-only bets: start on over')
rep('const best = c.over >= c.under ? "over" : "under", pick = LAB.side || best;', 'const best = c.over >= c.under ? "over" : "under", pick = LAB.side || AN.defaultSide || best;')
rep('LAB.side || (c.over >= c.under ? "over" : "under")', 'LAB.side || AN.defaultSide || (c.over >= c.under ? "over" : "under")', n=2)
rep('const REPCFG = {sport: "NFL", title: g => `${g.away} at ${g.home}`, when: g => `${g.when || g.tip || ""} ET`, role: "the game plan (run or pass, tempo), the depth chart, snap counts, target and carry shares, who starts at QB"};', 'const REPCFG = {sport: "soccer", title: g => `${g.home_name} v ${g.away_name} (${g.league || "Premier League"})`, when: g => `${g.when} ET`, role: "the expected starting XI, rotation, formation and tactics, set-piece takers, minutes for players back from injury"};')
s = s.replace('<b>GW${g.w} vs', '<b>${g.wl || "GW" + g.w} vs')
if errs:
    print("\n".join(errs))
    sys.exit(1)
open(P, "w").write(s)
print("ok", len(s))
