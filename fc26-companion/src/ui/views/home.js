// Home: the stadium (fame), followers, what needs the owner now, the stories around the player,
// and which media follow the career and why.
import { REG } from '../../engine/registry.js';
import { stageOf } from '../../engine/fame.js';
import { esc, compact, signed, fmtDay, shortDate, plural } from '../util.js';
import { bundleTitle, emptyState } from './common.js';

const PLAT = [['instagram', 'Instagram'], ['x', 'X'], ['tiktok', 'TikTok']];

export function homeView(app) {
  const { world, state } = app;
  const fs = world.fame;
  const stage = stageOf(fs.fame);
  const stages = REG.fame.stages;
  const next = stages.find((s) => s.min > fs.fame);
  const matches = world.bundles.filter((b) => b.kind === 'match');
  const last = world.bundles[world.bundles.length - 1];
  const lastMatch = matches[matches.length - 1];
  const prevHist = fs.history.length >= 2 ? fs.history[fs.history.length - 2] : world.startFame.followers;
  const pending = world.bundles.flatMap((b) => b.interviews.filter((i) => i.status === 'pending' || i.status === 'partial').map((i) => ({ i, b }))).reverse();
  const up = state.upcoming;

  const followers = PLAT.map(([k, label]) => {
    const now = fs.followers[k] || 0;
    const before = prevHist?.[k] ?? now;
    return `<div class="fol"><span>${label}</span><b>${compact(now)}</b><small>${signed(now - before)} since last entry</small></div>`;
  }).join('');

  const needs = [];
  if (pending.length) {
    const { i, b } = pending[0];
    needs.push(`<li><div><b>${plural(pending.length, 'interview')} waiting</b><span>${esc(i.title)}, ${esc(shortDate(b.date))}</span></div><button class="btn" data-act="goto-iv" data-iv="${esc(i.id)}">Answer</button></li>`);
  }
  if (up?.date) needs.push(`<li><div><b>Next: ${esc(up.opponent || 'Opponent')}</b><span>${esc(fmtDay(up.date))} · what the media are saying before it</span></div><button class="btn" data-act="preview">Preview</button></li>`);
  else needs.push('<li><div><b>No next fixture set</b><span>Add it to see the build-up coverage before you play.</span></div><button class="btn ghost" data-act="tab" data-tab="log" data-mode="upcoming">Add fixture</button></li>');
  needs.push('<li><div><b>Played a game?</b><span>Log it and the coverage appears on Matchday.</span></div><button class="btn ghost" data-act="tab" data-tab="log" data-mode="match">Log match</button></li>');

  const stories = (lastMatch?.stories || []).slice(0, 4).map((s) => `<li><span class="bar"><i style="width:${Math.round((s.intensity || 0.5) * 100)}%"></i></span><b>${esc(s.title)}</b></li>`).join('');
  const eco = world.ecosystem;
  const reasons = (eco.reasons || []).map((r) => `<li>${esc(r)}</li>`).join('');

  const seasons = world.seasonStats.slice().reverse().map((s) => `<tr><td>${esc(s.season)}</td><td class="num">${s.apps}</td><td class="num">${s.goals}</td><td class="num">${s.assists}</td><td class="num">${s.avgRating != null ? s.avgRating.toFixed(2) : '–'}</td><td class="num">${s.motm}</td></tr>`).join('');

  const latest = last ? `<div class="latest">
    <div><span class="kicker">Latest</span><h3>${esc(bundleTitle(last))}</h3><p>${esc(fmtDay(last.date))} · ${plural(last.episodes.length, 'show')} · ${plural(last.articles.length, 'article')} · ${plural(last.social.length, 'post')}</p></div>
    <button class="btn" data-act="open-bundle" data-id="${esc(last.id)}">Open matchday</button></div>` : '';

  return `
<section class="hero">
  <div class="hero-text">
    <p class="kicker">${esc(state.player.name)} · ${esc((matches.length ? lastMatch.playerClub : state.club).name)}</p>
    <h1>${esc(stage.name)}</h1>
    <p class="fame"><b>${Math.round(fs.fame)}</b> fame of 100${next ? ` · ${Math.ceil(next.min - fs.fame)} to ${esc(next.name)}` : ''}</p>
  </div>
  <div class="fig stand" data-fig="stadium" role="img" aria-label="Stadium: fame ${Math.round(fs.fame)} of 100, stage ${esc(stage.name)}"></div>
  <div class="fols">${followers}</div>
</section>
${state.sample && app.ui?.loadError ? `<div class="sample" role="alert">${esc(app.ui.loadError)}</div>` : ''}
${state.sample ? `<div class="sample">This is a sample career with a made-up player, so you can see the companion working. <button class="btn sm" data-act="tab" data-tab="career">Start your own</button></div>` : ''}
<section class="band two">
  <div class="panel"><h2>Next for you</h2><ul class="needs">${needs.join('')}</ul>${latest}</div>
  <div class="panel"><h2>Stories around you</h2>${stories ? `<ul class="stories">${stories}</ul>` : '<p class="muted">Stories start once you log games.</p>'}
    <h3>Who covers you, and why</h3><ul class="reasons">${reasons}</ul>
    <button class="btn ghost sm" data-act="tab" data-tab="media">See the media registry</button></div>
</section>
<section class="band">
  <div class="panel"><h2>Fame over time</h2>
    ${fs.history.length >= 2 ? '<div class="fig chart" data-fig="fame" role="img" aria-label="Fame after each logged game and event"></div>' : '<p class="muted">The chart starts after your second entry.</p>'}
    <p class="muted small">Fame (0 to 100) decides which media follow you and how fast followers grow. It rises with big nights, big clubs and big competitions, and fades slowly when you are out of the side.</p>
  </div>
</section>
<section class="band">
  <div class="panel"><h2>By season</h2>
  ${seasons ? `<div class="scroll"><table class="nums"><thead><tr><th>Season</th><th>Games</th><th>Goals</th><th>Assists</th><th>Avg rating</th><th>POTM</th></tr></thead><tbody>${seasons}</tbody></table></div>` : emptyState('No games yet', 'Log your first match and the season table fills in.')}
  </div>
</section>`;
}

export function fameFigure(app) {
  const fs = app.world.fame;
  const pts = [{ fame: app.world.startFame.fame, label: 'Start' }, ...fs.history.map((h) => ({ fame: h.fame, label: shortDate(h.date) }))];
  return { points: pts, stages: REG.fame.stages };
}
