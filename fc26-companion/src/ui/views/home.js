// Home: the stadium (fame) with the simulated market value, followers, the career wire (a news
// ticker), this season in five numbers, the last five games, what needs the owner now (a finished
// season's Season wrapped first), the next round number to aim for, the trophy cabinet in brief,
// the fans' chant, the stories around the player, and which media follow the career and why.
import { REG, findClubByName } from '../../engine/registry.js';
import { stageOf } from '../../engine/fame.js';
import { result } from '../../engine/career.js';
import { totals, nextTarget } from '../../engine/stats.js';
import { upcomingFixtures, pastFixtures } from '../../engine/calendar.js';
import { phoneUnread } from '../../engine/phone.js';
import { esc, compact, signed, fmtDay, shortDate, plural } from '../util.js';
import { bundleTitle, emptyState } from './common.js';
import { newestLine } from './phone.js';
import { cabinetTeaser } from './cabinet.js';
import { chantCard, homeChant } from './stands.js';
import { wireItems, WIRE_LABEL, WIRE_NOTE } from '../../engine/ticker.js';
import { money, moneyDelta, VALUE_LABEL } from '../../engine/value.js';

const PLAT = [['instagram', 'Instagram'], ['x', 'X'], ['tiktok', 'TikTok']];
const RESULT_WORD = { W: 'Won', D: 'Drew', L: 'Lost' };

// This season (the latest with a game in it) in five numbers, in the hero's colours.
function seasonStrip(app, matches) {
  const played = matches.filter((b) => b.match.played);
  if (!played.length) return '';
  const season = played[played.length - 1].season;
  const t = totals(played.filter((b) => b.season === season).map((b) => b.match), app.state.player.position);
  const cell = (v, l) => `<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`;
  return `<section class="strip" aria-label="${esc(season)} so far">
  <div class="strip-in">
    <p class="kicker">${esc(season)} so far</p>
    <div class="nums5">${cell(t.apps, t.apps === 1 ? 'game' : 'games')}${cell(t.goals, t.goals === 1 ? 'goal' : 'goals')}${cell(t.assists, t.assists === 1 ? 'assist' : 'assists')}${cell(t.rating != null ? t.rating.toFixed(2) : '–', 'avg rating')}${cell(t.motm, 'POTM')}</div>
  </div>
  <div class="strip-btns"><button class="btn ghost sm" id="wrap-open-strip" data-act="wrap-open" data-season="${esc(season)}">Season wrapped</button><button class="btn kit sm" data-act="tab" data-tab="stats">All stats</button></div>
</section>`;
}

// The career wire: a news ticker under the stadium, made from the career and its simulated
// coverage. It runs on its own (the pause button stops it, and pointing at it holds it); with
// reduced motion it stands still and scrolls by hand. The list is in the page once for screen
// readers and the keyboard; the copies that keep the belt going round are hidden from both.
const PAUSE = '<svg class="i-pause" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
const PLAY = '<svg class="i-play" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>';
function wireBand(app) {
  let items = [];
  try {
    items = wireItems(app.state, app.world, { value: app.value?.(), chants: app.chants?.() || [], cabinet: app.cabinet?.() });
  } catch (e) { console.error(e); }
  if (!items.length) return '';
  const paused = !!app.state.settings?.wirePaused;
  const attrs = (o = {}) => (o.act === 'open-bundle' ? `data-act="open-bundle" data-id="${esc(o.id)}"`
    : o.act === 'tab' ? `data-act="tab" data-tab="${esc(o.tab)}"${o.bundle ? ` data-bundle="${esc(o.bundle)}"` : ''}`
      : o.act === 'preview' ? 'data-act="preview"' : '');
  const li = (it, hidden) => `<li><button class="wire-it" ${attrs(it.open)}${hidden ? ' tabindex="-1"' : ''}><i>${esc(it.tag)}</i><span>${esc(it.text)}</span></button></li>`;
  // About how wide the list runs: copies enough to fill a wide screen, at an even reading speed.
  const px = items.reduce((n, it) => n + it.text.length * 7.6 + it.tag.length * 8 + 70, 0);
  const k = Math.max(1, Math.ceil(1600 / px));
  const lists = Array.from({ length: 2 * k }, (_, c) => `<ul${c ? ' class="wire-copy" aria-hidden="true"' : ''}>${items.map((it) => li(it, c > 0)).join('')}</ul>`).join('');
  return `<section class="wire${paused ? ' paused' : ''}" id="wire" aria-label="${WIRE_LABEL} (simulated)">
  <p class="wire-tag"><b>${WIRE_LABEL}</b><small>Simulated</small></p>
  <p class="vh">${esc(WIRE_NOTE)}</p>
  <div class="wire-view"><div class="wire-belt" style="--wire-dur:${Math.round((k * px) / 60)}s">${lists}</div></div>
  <button class="wire-pause" id="wire-pause" data-act="wire-pause" aria-pressed="${paused}" aria-label="Pause the wire">${PAUSE}${PLAY}</button>
</section>`;
}

// The simulated market value under the fame line, with the change the latest entry brought.
function valueButton(app) {
  const vh = app.value?.();
  if (!vh) return '';
  const last = vh.points[vh.points.length - 1];
  const d = last && Math.abs(last.delta) >= 0.025 ? last.delta : 0;
  return `<button class="mv" id="mv-open" data-act="value-open"><span>${VALUE_LABEL}</span><b>${esc(money(vh.now))}</b>${d ? `<small class="${d > 0 ? 'up' : 'down'}">${esc(moneyDelta(d))}</small>` : ''}</button>`;
}

// The last five games, newest first: the result, your score first, the opponent's short name, home
// or away and the date, then your goals (G), assists (A) and match rating.
function formGuide(matches) {
  const last = matches.filter((b) => b.match.played).slice(-5).reverse();
  if (!last.length) return '';
  const rows = last.map((b) => {
    const m = b.match;
    const r = result(m);
    const ga = [m.goals.length ? `${m.goals.length}G` : '', m.assists.length ? `${m.assists.length}A` : ''].filter(Boolean).join(' ');
    const said = [`${RESULT_WORD[r]} ${bundleTitle(b)}, ${shortDate(b.date)}`, m.goals.length ? plural(m.goals.length, 'goal') : '', m.assists.length ? plural(m.assists.length, 'assist') : '', m.rating != null ? `rated ${m.rating.toFixed(1)}` : ''].filter(Boolean).join(', ');
    return `<li><button class="fg r-${r}" data-act="open-bundle" data-id="${esc(b.id)}" aria-label="${esc(said)}">
      <i aria-hidden="true">${r}</i><b class="sc" aria-hidden="true">${m.score[0]}-${m.score[1]}</b><span class="opp" aria-hidden="true"><b>${esc(findClubByName(m.opponent)?.short || m.opponent)}</b><small>${m.home ? 'Home' : 'Away'} · ${esc(shortDate(b.date))}</small></span><em aria-hidden="true">${ga}</em><strong aria-hidden="true">${m.rating != null ? m.rating.toFixed(1) : '–'}</strong></button></li>`;
  }).join('');
  return `<p class="muted small">Newest first, with your goals (G), assists (A) and match rating.</p><ol class="form-guide" aria-label="Your last ${plural(last.length, 'game')}, newest first">${rows}</ol>`;
}

// Why each story is running, from the facts the story was built on.
const BID_LINE = { interest: (c) => `${c}: interest reported`, bid: (c) => `${c} have made a bid`, rejected: (c) => `A bid from ${c} was turned down`, accepted: (c) => `A bid from ${c} was accepted` };
const WHY = {
  'hat-trick': (f) => `${f.goals} goals in one game`,
  'record-age': () => 'A Champions League hat-trick this young',
  'first-goal': () => 'Your first goal',
  'first-ucl-goal': () => 'Your first Champions League goal',
  breakout: () => 'Young and climbing the fame stages',
  'elite-young': () => 'A big night on a big stage at 21 or under',
  overhyped: () => 'A quiet game while the hype runs ahead',
  'big-game': () => 'Goals and big displays against top sides',
  drought: (f) => `${f.matches} games without a goal`,
  slump: (f) => `Average rating ${Number(f.avg).toFixed(1)} over the last five games`,
  'hot-streak': (f) => `A goal or an assist in ${f.matches} games running`,
  'new-club': (f) => `${plural(f.games, 'game')} since joining ${f.club}`,
  'transfer-saga': (f) => (BID_LINE[f.status] || BID_LINE.interest)(f.club),
  'national-wave': () => 'Your country is following every game',
  comeback: () => 'Back from injury',
  derby: (f) => f.name,
  'red-card': () => 'Sent off',
};

// This season's stories, newest first, each once: what the media have been talking about.
function recentStories(matches) {
  const season = matches[matches.length - 1]?.season;
  const seen = new Set();
  const out = [];
  for (const b of matches.filter((x) => x.season === season).reverse()) {
    for (const st of b.stories || []) {
      if (seen.has(st.type)) continue;
      seen.add(st.type);
      out.push({ st, b });
    }
  }
  return out.slice(0, 4);
}

// The next round number, with a meter from the last one.
function targetHtml(app, matches) {
  const ms = matches.map((b) => b.match);
  const t = totals(ms, app.state.player.position);
  const nt = nextTarget(t);
  if (!nt || !t.apps) return '';
  const cur = nt.n - nt.left;
  const pct = Math.max(0, Math.min(100, ((cur - nt.from) / (nt.n - nt.from)) * 100));
  return `<div class="target">
    <p><b>${nt.left} more ${nt.left === 1 ? nt.what.replace(/s$/, '') : nt.what}</b> for ${nt.n} career ${nt.what}</p>
    <div class="meter" role="img" aria-label="${cur} of ${nt.n} ${nt.what}"><i style="width:${pct.toFixed(1)}%"></i></div>
    <p class="muted small">${cur} so far${nt.from ? `, ${nt.from} reached` : ''}.</p>
  </div>`;
}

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
  const ahead = upcomingFixtures(state);
  const up = ahead[0];
  const unlogged = pastFixtures(state);
  const ai = app.ai;

  const followers = PLAT.map(([k, label]) => {
    const now = fs.followers[k] || 0;
    const before = prevHist?.[k] ?? now;
    return `<div class="fol"><span>${label}</span><b>${compact(now)}</b><small>${signed(now - before)} since last entry</small></div>`;
  }).join('');

  const needs = [];
  // A season just finished: its story, offered until it has been watched.
  const wrapS = app.wrapReady?.();
  if (wrapS) needs.push(`<li class="wrap-need"><div><b>Your ${esc(wrapS)} season, wrapped</b><span>Your numbers, best game, biggest moments and a few surprises, card by card.</span></div><button class="btn kit" id="wrap-open-need" data-act="wrap-open" data-season="${esc(wrapS)}">Watch</button></li>`);
  if (pending.length) {
    const { i, b } = pending[0];
    needs.push(`<li><div><b>${plural(pending.length, 'interview')} waiting</b><span>${esc(i.title)}, ${esc(shortDate(b.date))}${ai?.canLive() ? '. Pick answers, or answer live in your own words.' : ''}</span></div><button class="btn" data-act="goto-iv" data-iv="${esc(i.id)}">Answer</button></li>`);
  }
  // New texts on the phone, with the newest one.
  const phone = app.phone?.();
  const texts = phone ? phoneUnread(phone, state.settings?.phone) : null;
  if (texts?.total) needs.push(`<li><div><b>${plural(texts.total, 'new message')} on your phone</b><span class="clamp2">${esc(newestLine(texts.newest))}</span></div><button class="btn" data-act="tab" data-tab="phone">Read</button></li>`);
  // The calendar: the next game and the two after it; a game it holds from before the last one logged.
  const vs = (f) => `${f.opponent} (${f.home ? 'H' : 'A'})`;
  if (unlogged.length) needs.push(`<li><div><b>${plural(unlogged.length, 'game')} on your calendar not logged</b><span>${esc(unlogged.slice(0, 2).map((f) => `${vs(f)}, ${shortDate(f.date)}`).join('; '))}${unlogged.length > 2 ? ' and more' : ''}</span></div><button class="btn ghost" data-act="tab" data-tab="log" data-mode="calendar">Calendar</button></li>`);
  if (up) {
    const then = ahead.slice(1, 3).map((f) => `${vs(f)} ${shortDate(f.date)}`).join(', ');
    needs.push(`<li><div><b>Next: ${esc(up.opponent)} (${up.home ? 'home' : 'away'})</b><span>${esc(fmtDay(up.date))} · what the media are saying before it${then ? `. Then ${esc(then)}` : ''}</span></div><button class="btn" data-act="preview">Preview</button></li>`);
  } else needs.push(`<li><div><b>No games on your calendar</b><span>Add the season's games from pictures of the game's calendar, or one by one. The next one gets its own build-up.</span></div><button class="btn ghost" data-act="tab" data-tab="log" data-mode="calendar">Add games</button></li>`);
  needs.push(`<li><div><b>Played a game?</b><span>${ai?.canRead() ? 'Take pictures of the post-match screens and Claude fills in the form.' : 'Log it and the coverage appears on Matchday.'}</span></div><button class="btn ghost" data-act="tab" data-tab="log" data-mode="match">Log match</button></li>`);

  const stories = recentStories(matches).map(({ st, b }) => {
    const why = WHY[st.type]?.(st.facts || {}) || '';
    return `<li><button class="story" data-act="open-bundle" data-id="${esc(b.id)}"><b>${esc(st.title)}${st.intensity >= 0.8 ? ' <span class="tag-big">Big story</span>' : ''}</b>${why ? `<span>${esc(why)}</span>` : ''}<small>${b === lastMatch ? 'After your last game' : `After ${esc(bundleTitle(b))}`}, ${esc(shortDate(b.date))}</small></button></li>`;
  }).join('');
  const eco = world.ecosystem;
  const reasons = (eco.reasons || []).map((r) => `<li>${esc(r)}</li>`).join('');

  const latest = last ? `<div class="latest">
    <div><span class="kicker">Latest</span><h3>${esc(bundleTitle(last))}</h3><p>${esc(fmtDay(last.date))} · ${plural(last.episodes.length, 'show')} · ${plural(last.articles.length, 'article')} · ${plural(last.social.length, 'post')}</p></div>
    <button class="btn" data-act="open-bundle" data-id="${esc(last.id)}">Open matchday</button></div>` : '';
  const form = formGuide(matches);
  const target = targetHtml(app, matches);
  // The fans' chant at the club the player is at now (or the newest), the others behind a toggle.
  const chants = app.chants?.() || [];
  const ch = homeChant(chants, (matches.length ? lastMatch.playerClub : state.club)?.name);
  const chantHtml = ch ? chantCard(ch, { more: chants.filter((x) => x !== ch).reverse(), open: app.ui?.open?.has('chants-more') }) : '';

  return `
<section class="hero">
  <div class="hero-text">
    <p class="kicker">${esc(state.player.name)} · ${esc((matches.length ? lastMatch.playerClub : state.club).name)}</p>
    <h1>${esc(stage.name)}</h1>
    <p class="fame"><b>${Math.round(fs.fame)}</b> fame of 100${next ? ` · ${Math.ceil(next.min - fs.fame)} to ${esc(next.name)}` : ''}</p>
    ${valueButton(app)}
  </div>
  <div class="fig stand" data-fig="stadium" role="img" aria-label="Stadium: fame ${Math.round(fs.fame)} of 100, stage ${esc(stage.name)}"></div>
  <div class="fols">${followers}</div>
</section>
${wireBand(app)}
${seasonStrip(app, matches)}
${state.sample && app.ui?.loadError ? `<div class="sample" role="alert">${esc(app.ui.loadError)}</div>` : ''}
${state.sample ? `<div class="sample">This is a sample career with a made-up player, so you can see the companion working. <button class="btn sm" data-act="tab" data-tab="career">Start your own</button></div>` : ''}
<section class="band two">
  <div class="panel"><h2>Next for you</h2><ul class="needs">${needs.join('')}</ul>${latest}</div>
  <div><div class="panel"><h2>Form</h2>${form || '<p class="muted">Your last five games show here once you log them.</p>'}${target}</div>${cabinetTeaser(app)}${chantHtml}</div>
</section>
<section class="band two">
  <div class="panel"><h2>Stories around you</h2>${stories ? `<p class="muted small">What the media have talked about this season, newest first. Tap one for that matchday.</p><ul class="stories">${stories}</ul>` : `<p class="muted">${matches.length ? 'No stories yet this season. They come from first goals, streaks and droughts, big nights against top sides, derbies, injuries and transfer talk.' : 'Stories start once you log games.'}</p>`}
    <h3>Who covers you, and why</h3><ul class="reasons">${reasons}</ul>
    <button class="btn ghost sm" data-act="tab" data-tab="media">See the media registry</button></div>
  <div class="panel"><h2>Fame over time</h2>
    ${fs.history.length >= 2 ? '<div class="fig chart" data-fig="fame" role="img" aria-label="Fame after each logged game and event"></div>' : '<p class="muted">The chart starts after your second entry.</p>'}
    <p class="muted small">Fame (0 to 100) decides which media follow you and how fast followers grow. It rises with big nights, big clubs and big competitions, and fades slowly when you are out of the side.</p>
  </div>
</section>
${matches.length ? '' : `<section class="band">${emptyState('No games yet', 'Log your first match and your season, form and milestones fill in here.', '<button class="btn" data-act="tab" data-tab="log" data-mode="match">Log a match</button>')}</section>`}`;
}

export function fameFigure(app) {
  const fs = app.world.fame;
  const pts = [{ fame: app.world.startFame.fame, label: 'Start' }, ...fs.history.map((h) => ({ fame: h.fame, label: shortDate(h.date) }))];
  return { points: pts, stages: REG.fame.stages };
}
