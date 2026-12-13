// Stats: the career in numbers, one season at a time or all of it. Totals, the match ratings and
// goal contributions game by game (each chart has its table), the simulated market value,
// competitions, personal bests, the averages from the game's own screens, milestones, and every
// season side by side.
import { roleGroup, seasonOf } from '../../engine/career.js';
import { valueSpan, money, moneyDelta, VALUE_LABEL, VALUE_NOTE } from '../../engine/value.js';
import { totals, byCompetition, milestones, bests, statAverages } from '../../engine/stats.js';
import { esc, fmtDate, shortDate, plural } from '../util.js';
import { bundleTitle, compLabel, emptyState } from './common.js';

const played = (app) => app.world.bundles.filter((b) => b.kind === 'match' && b.match.played);
const num = (n) => (n == null ? '–' : Number(n).toLocaleString('en-GB'));
const short = (season) => season.replace(/^20(\d\d)-(\d\d)$/, '$1-$2');

// Which games are on screen: one season (the latest unless another is picked) or all of them.
function selection(app) {
  const all = played(app);
  const seasons = [...new Set(all.map((b) => b.season))].sort();
  const pick = app.ui.statsSeason;
  const season = pick === 'all' ? '' : seasons.includes(pick) ? pick : seasons[seasons.length - 1] || '';
  return { all, seasons, season, list: season ? all.filter((b) => b.season === season) : all };
}

const contribText = (g, a) => [g ? plural(g, 'goal') : '', a ? plural(a, 'assist') : ''].filter(Boolean).join(', ') || 'No goals or assists';

// What the two charts draw, for the page's chart drawer (main.js).
export function statsFigures(app) {
  const { list, season, seasons, all } = selection(app);
  const ratings = list.filter((b) => b.match.rating != null).map((b) => ({
    v: b.match.rating,
    motm: b.match.motm,
    label: shortDate(b.date),
    tip: [b.match.rating.toFixed(1), bundleTitle(b), `${compLabel(b.match, b.playerClub)} · ${shortDate(b.date)}`, ...(b.match.motm ? ['Player of the Match'] : [])],
  }));
  const rated = ratings.length ? ratings.reduce((n, p) => n + p.v, 0) / ratings.length : null;
  const bars = season
    ? list.map((b) => ({ g: b.match.goals.length, a: b.match.assists.length, label: shortDate(b.date), tip: [contribText(b.match.goals.length, b.match.assists.length), bundleTitle(b), shortDate(b.date)] }))
    : seasons.map((s) => {
      const ms = all.filter((b) => b.season === s);
      const g = ms.reduce((n, b) => n + b.match.goals.length, 0);
      const a = ms.reduce((n, b) => n + b.match.assists.length, 0);
      return { g, a, label: short(s), tip: [contribText(g, a), `${s} · ${plural(ms.length, 'game')}`] };
    });
  return { ratings: { points: ratings, avg: rated }, contrib: { bars, perSeason: !season }, value: valueFigure(valueOn(app, season), season) };
}

// The simulated market value over the season on screen (or the whole career).
function valueOn(app, season) {
  const vh = app.value?.();
  if (!vh) return null;
  return valueSpan(vh, (x) => !season || seasonOf(x.date) === season);
}
function valueFigure(span, season) {
  if (!span) return { points: [], fmt: money };
  const first = { v: span.from, label: season ? 'Before' : 'Start', tip: [money(span.from), season ? `Before the ${season} season` : 'Where it started'] };
  const rest = span.points.map((p) => ({ v: p.value, label: shortDate(p.date), tip: [money(p.value), p.why, `${shortDate(p.date)} · ${moneyDelta(p.delta)}`] }));
  return { points: [first, ...rest], fmt: money };
}

function tile(label, value, sub = '', sub2 = '') {
  return `<div class="tile-n"><span>${esc(label)}</span><b>${esc(value)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}${sub2 ? `<small class="prev">${esc(sub2)}</small>` : ''}</div>`;
}

export function statsView(app) {
  const { all, seasons, season, list } = selection(app);
  if (!all.length) return `<section class="band narrow"><h1 class="page">Stats</h1>${emptyState('No games yet', 'Log your first match and your numbers start here: totals, ratings, bests and milestones.', '<button class="btn" data-act="tab" data-tab="log" data-mode="match">Log a match</button>')}</section>`;
  const pos = app.state.player.position;
  const back = ['gk', 'def'].includes(roleGroup(pos));
  const ms = list.map((b) => b.match);
  const t = totals(ms, pos);
  const i = seasons.indexOf(season);
  const prevSeason = season && i > 0 ? seasons[i - 1] : '';
  const p = prevSeason ? totals(all.filter((b) => b.season === prevSeason).map((b) => b.match), pos) : null;
  const was = (v) => (p && v != null ? `In ${short(prevSeason)}: ${v}` : '');

  const chips = [...seasons].reverse().map((s) => [s, s]).concat([['all', 'All seasons']]);
  const cur = season || 'all';
  const picker = `<nav class="chipsrow scroll" aria-label="Which season">${chips.map(([k, l]) => `<button class="chip${cur === k ? ' on' : ''}" data-act="stats-season" data-season="${esc(k)}" aria-pressed="${cur === k}">${esc(l)}</button>`).join('')}</nav>`;

  // Six tiles, in pairs: games and rating, goals and assists, then clean sheets (keepers and
  // defenders) or goal involvements, and Player of the Match awards.
  const perGame = (n) => (t.apps ? `${(n / t.apps).toFixed(2)} a game` : '');
  const tiles = [
    tile('Games', num(t.apps), `${plural(t.starts, 'start')} · ${num(t.minutes)} min`, was(p?.apps)),
    tile('Average rating', t.rating != null ? t.rating.toFixed(2) : '–', t.ratedGames && t.ratedGames < t.apps ? `${t.ratedGames} of ${t.apps} games rated` : '', was(p ? (p.rating != null ? p.rating.toFixed(2) : '–') : null)),
    tile('Goals', num(t.goals), t.minsPerGoal ? `One every ${t.minsPerGoal} min` : '', was(p?.goals)),
    tile('Assists', num(t.assists), t.assists ? perGame(t.assists) : '', was(p?.assists)),
    back ? tile('Clean sheets', num(t.cleanSheets), '', was(p?.cleanSheets)) : tile('Goals and assists', num(t.goals + t.assists), t.goals + t.assists ? perGame(t.goals + t.assists) : '', was(p ? p.goals + p.assists : null)),
    tile('Player of the Match', num(t.motm), '', was(p?.motm)),
  ].join('');
  const res = t.results;
  const results = t.apps ? `<p class="muted">With you on the pitch: won ${res.W}, drew ${res.D}, lost ${res.L}.${t.yellow || t.red ? ` Cards: ${plural(t.yellow, 'yellow')}${t.red ? `, ${t.red} red` : ''}.` : ''}</p>` : '';

  const f = statsFigures(app);
  const nRated = f.ratings.points.length;
  const ratingPanel = `<div class="panel"><h2>Match ratings</h2>
    ${nRated >= 2 ? `<p class="muted small">${season ? 'Every rated game this season' : 'Every rated game'}, with the average as a dashed line${f.ratings.points.some((x) => x.motm) ? ' and Player of the Match games in yellow' : ''}. Tap or drag across the chart for a game.</p>
    <div class="fig chart" data-fig="ratings" tabindex="0" role="group" aria-label="Match ratings, ${nRated} games, average ${f.ratings.avg.toFixed(2)}. Use the arrow keys to step through the games."></div>` : '<p class="muted">The chart starts after two rated games.</p>'}
  </div>`;
  const legend = '<p class="legend-row"><span class="key k-goals"></span>Goals <span class="key k-assists"></span>Assists</p>';
  const contribPanel = `<div class="panel"><h2>${f.contrib.perSeason ? 'Goals and assists by season' : 'Goals and assists, game by game'}</h2>
    ${legend}
    <div class="fig chart" data-fig="contrib" tabindex="0" role="group" aria-label="Goals and assists ${f.contrib.perSeason ? 'by season' : 'in each game'}: ${t.goals} goals and ${t.assists} assists. Use the arrow keys to step through them."></div>
  </div>`;
  const rows = list.slice().reverse().map((b) => `<tr><td class="nw">${esc(shortDate(b.date))}</td><td><button class="linkish" data-act="open-bundle" data-id="${esc(b.id)}">${esc(bundleTitle(b))}</button></td><td>${b.match.rating != null ? b.match.rating.toFixed(1) : '–'}${b.match.motm ? ' <span class="potm" title="Player of the Match">POTM</span>' : ''}</td><td>${b.match.goals.length}</td><td>${b.match.assists.length}</td></tr>`).join('');
  const table = `<details class="tview" data-id="stats-table"${app.ui.open.has('stats-table') ? ' open' : ''}><summary>Every game as a table</summary>
    <div class="scroll"><table class="nums"><thead><tr><th>Date</th><th>Game</th><th>Rating</th><th>Goals</th><th>Assists</th></tr></thead><tbody>${rows}</tbody></table></div></details>`;

  // The simulated market value: four tiles, the chart, and every change as a table.
  const span = valueOn(app, season);
  const latestSeason = !season || season === seasons[seasons.length - 1];
  const vTile = (label, value, sub) => `<div class="tile-n sm"><span>${esc(label)}</span><b>${esc(value)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`;
  const vRows = span ? span.points.slice().reverse().map((p) => `<tr><td class="nw">${esc(shortDate(p.date))}</td><td><button class="linkish" data-act="open-bundle" data-id="${esc(p.id)}">${esc(p.why)}</button></td><td>${esc(money(p.value))}</td><td class="nw">${esc(moneyDelta(p.delta))}</td></tr>`).join('') : '';
  const valuePanel = span ? `<div class="panel value-panel"><h2 id="value-h" tabindex="-1">${VALUE_LABEL}</h2>
    <p class="muted small">${esc(VALUE_NOTE)}</p>
    <div class="tiles-sm v-tiles">
      ${vTile(latestSeason ? 'Now' : `End of ${short(season)}`, money(span.to), `${moneyDelta(span.change)} ${season ? 'this season' : 'since the start'}`)}
      ${vTile('Peak', money(span.peak.value), `${span.peak.why} · ${shortDate(span.peak.date)}`)}
      ${vTile('Biggest rise', span.up ? moneyDelta(span.up.delta) : '–', span.up ? `${span.up.why} · ${shortDate(span.up.date)}` : 'None yet')}
      ${vTile('Biggest fall', span.down ? moneyDelta(span.down.delta) : '–', span.down ? `${span.down.why} · ${shortDate(span.down.date)}` : 'None yet')}
    </div>
    <p class="muted small">After every game and every piece of news${season ? ' this season' : ''}, with the peak in yellow. Tap or drag across the chart for an entry.</p>
    <div class="fig chart" data-fig="value" tabindex="0" role="group" aria-label="${esc(`${VALUE_LABEL} after each game and piece of news, from ${money(span.from)} to ${money(span.to)}. Use the arrow keys to step through them.`)}"></div>
    <details class="tview in" data-id="value-table"${app.ui.open.has('value-table') ? ' open' : ''}><summary>Every change as a table</summary>
      <div class="scroll"><table class="nums"><thead><tr><th>Date</th><th>What happened</th><th>Value</th><th>Change</th></tr></thead><tbody>${vRows}</tbody></table></div></details>
  </div>` : '';

  const comps = byCompetition(ms, pos);
  const compTable = `<div class="panel"><h2>By competition</h2><div class="scroll"><table class="nums"><thead><tr><th>Competition</th><th>Games</th><th>Goals</th><th>Assists</th><th>Rating</th></tr></thead><tbody>
    ${comps.map((c) => `<tr><td>${esc(c.name)}</td><td>${c.apps}</td><td>${c.goals}</td><td>${c.assists}</td><td>${c.rating != null ? c.rating.toFixed(2) : '–'}</td></tr>`).join('')}</tbody></table></div></div>`;

  const best = bests(ms);
  const bestPanel = `<div class="panel"><h2>${season ? 'Bests this season' : 'Career bests'}</h2>${best.length ? `<ul class="bests">${best.map((x) => `<li><span>${esc(x.label)}</span><b>${esc(x.value)}</b><button class="linkish" data-act="open-bundle" data-id="${esc(x.matchId)}">${x.ending ? 'up to ' : ''}v ${esc(x.opponent)}, ${esc(fmtDate(x.date))}</button></li>`).join('')}</ul>` : '<p class="muted">Bests appear once you score, assist or get a rating.</p>'}</div>`;

  const avgs = statAverages(ms);
  const fmtAvg = (x) => (x.kind === 'pct' ? `${x.avg}%` : x.kind === 'km' ? `${x.avg} km` : x.kind === 'dec' ? x.avg.toFixed(2) : String(x.avg));
  const avgPanel = avgs.length ? `<div class="panel"><h2>From the game's screens, per game</h2>
    <div class="tiles-sm">${avgs.map((x) => `<div class="tile-n sm"><span>${esc(x.label)}</span><b>${esc(fmtAvg(x))}</b><small>${plural(x.games, 'game')}</small></div>`).join('')}</div>
    <p class="muted small">Averages over the games where you logged each number.</p></div>` : `<div class="panel"><h2>From the game's screens</h2><p class="muted">Passes, dribbles, tackles, distance and the rest show here once you log them with a match: type them under More numbers, or let Claude read your post-match screens on the Log screen.</p></div>`;

  // Milestones, newest first: the latest five, the rest behind a toggle.
  const allMs = milestones(app.world.state).filter((x) => !season || all.find((b) => b.id === x.matchId)?.season === season).reverse();
  const mile = (x) => `<li><span class="when">${esc(fmtDate(x.date))}</span><b>${esc(x.label)}</b><button class="linkish" data-act="open-bundle" data-id="${esc(x.matchId)}">v ${esc(x.opponent)}${x.detail ? `, ${esc(x.detail)}` : ''}</button></li>`;
  const moreMs = allMs.length > 6 ? `<details class="tview in" data-id="stats-miles"${app.ui.open.has('stats-miles') ? ' open' : ''}><summary>All ${allMs.length} milestones</summary><ol class="miles">${allMs.slice(5).map(mile).join('')}</ol></details>` : '';
  const milePanel = `<div class="panel"><h2>Milestones${season ? ' this season' : ''}</h2>${allMs.length ? `<ol class="miles">${allMs.slice(0, moreMs ? 5 : allMs.length).map(mile).join('')}</ol>${moreMs}` : `<p class="muted">${season ? 'None yet this season.' : 'None yet.'}</p>`}
    <p class="cab-link"><button class="btn ghost sm" data-act="tab" data-tab="cabinet">Trophies and badges</button></p></div>`;

  const bySeason = seasons.slice().reverse().map((s) => {
    const st = totals(all.filter((b) => b.season === s).map((b) => b.match), pos);
    return `<tr${s === season ? ' class="cur"' : ''}><td class="nw">${esc(s)}</td><td>${st.apps}</td><td>${st.goals}</td><td>${st.assists}</td><td>${st.rating != null ? st.rating.toFixed(2) : '–'}</td><td>${st.motm}</td></tr>`;
  }).join('');
  const seasonPanel = `<div class="panel"><h2>Season by season</h2><div class="scroll"><table class="nums"><thead><tr><th>Season</th><th>Games</th><th>Goals</th><th>Assists</th><th>Rating</th><th>POTM</th></tr></thead><tbody>${bySeason}</tbody></table></div></div>`;

  return `<section class="band stats">
  <h1 class="page">Stats</h1>
  ${picker}
  <div class="kpis">${tiles}</div>
  ${results}
  ${season ? `<p class="wrap-cta"><button class="btn kit sm" id="wrap-open-stats" data-act="wrap-open" data-season="${esc(season)}">Watch ${esc(season)} wrapped</button></p>` : ''}
  <div class="two">${ratingPanel}${contribPanel}</div>
  ${table}
  ${valuePanel}
  <div class="two">${bestPanel}${compTable}</div>
  ${avgPanel}
  <div class="two">${milePanel}${seasonPanel}</div>
</section>`;
}
