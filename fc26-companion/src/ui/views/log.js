// Log: the forms the owner fills in after playing. A match, an event (transfer, call-up,
// injury...) or the next fixture. Everything else in the companion is built from these.
import { REG, clubSortKey, fold } from '../../engine/registry.js';
import { COMPETITIONS, EURO_STAGES, CUP_STAGES, TOURNAMENT_STAGES, GOAL_TYPES, OPP_LEVELS, EVENT_TYPES, POSITIONS, canGoToExtraTime, clubAt } from '../../engine/career.js';
import { PLAYER_STATS, TEAM_STATS } from '../../engine/stats.js';
import { esc, fmtDay, plural } from '../util.js';
import { bundleTitle } from './common.js';

const val = (d, k, def = '') => esc(d?.[k] ?? def);
const sel = (opts, cur) => opts.map(([v, l]) => `<option value="${esc(v)}"${String(cur ?? '') === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('');
const field = (id, label, input, hint = '') => `<div class="fld"><label for="${id}">${esc(label)}</label>${input}${hint ? `<small>${esc(hint)}</small>` : ''}</div>`;
const check = (id, name, label, on) => `<label class="ck" for="${id}"><input type="checkbox" id="${id}" name="${name}"${on ? ' checked' : ''}> ${esc(label)}</label>`;

export function stagesFor(comp) {
  if (['ucl', 'uel', 'uecl'].includes(comp)) return EURO_STAGES;
  if (comp === 'cup') return CUP_STAGES;
  if (['intl-tournament', 'world-cup'].includes(comp)) return TOURNAMENT_STAGES;
  return [];
}

// The stage the form is on: a stage left over from another competition falls back to the first.
export function stageOf(d) {
  const stages = stagesFor(d.comp);
  return stages.length ? (stages.includes(d.stage) ? d.stage : stages[0]) : '';
}

// The penalty boxes: only for a level score in a game that can go to a shoot-out.
export function pensApply(d) {
  const level = String(d.score0 ?? '0').trim() === String(d.score1 ?? '0').trim();
  return level && canGoToExtraTime({ comp: d.comp, stage: stageOf(d) });
}

// Known clubs league by league (in the registry's order), A to Z within each league.
const LEAGUE_ORDER = [...REG.leagues.keys()];
const CLUBS_SORTED = [...REG.clubs.values()].sort((a, b) => (LEAGUE_ORDER.indexOf(a.league) - LEAGUE_ORDER.indexOf(b.league)) || clubSortKey(a.name).localeCompare(clubSortKey(b.name)));

// Opponents to suggest while typing: clubs from your own league first, then the rest; never your own club.
function opponentSuggestions(app, d) {
  const isIntl = String(d.comp).startsWith('intl') || d.comp === 'world-cup';
  if (isIntl) return [...REG.nations.values()].map((n) => n.name);
  const mine = clubAt(app.state, d.date || '9999-12-31');
  const byName = (a, b) => fold(a.short).localeCompare(fold(b.short));
  const others = CLUBS_SORTED.filter((c) => c.id !== mine?.id);
  const home = others.filter((c) => c.league === mine?.league).sort(byName);
  return [...home, ...others.filter((c) => c.league !== mine?.league)].map((c) => c.short);
}

export function clubOptions(cur, withCustom = true) {
  const groups = new Map();
  for (const c of CLUBS_SORTED) {
    const lg = REG.leagues.get(c.league)?.name || c.league;
    if (!groups.has(lg)) groups.set(lg, []);
    groups.get(lg).push(c);
  }
  return `${[...groups.entries()].map(([lg, cs]) => `<optgroup label="${esc(lg)}">${cs.map((c) => `<option value="${esc(c.id)}"${cur === c.id ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</optgroup>`).join('')}${withCustom ? `<option value="custom"${cur === 'custom' ? ' selected' : ''}>Another club (type its name)</option>` : ''}`;
}

export function customClubFields(prefix, d) {
  const leagues = [...REG.leagues.values()].filter((l) => !['ucl', 'uel', 'uecl'].includes(l.id));
  const tiers = Object.keys(REG.tiers);
  return `<div class="grid2">
    ${field(`${prefix}-name`, 'Club name', `<input id="${prefix}-name" name="${prefix}Name" value="${val(d, `${prefix}Name`)}" maxlength="40" autocomplete="off">`)}
    ${field(`${prefix}-league`, 'League', `<select id="${prefix}-league" name="${prefix}League">${sel(leagues.map((l) => [l.id, l.name]), d?.[`${prefix}League`] || 'other')}</select>`)}
    ${field(`${prefix}-tier`, 'Size of club', `<select id="${prefix}-tier" name="${prefix}Tier">${sel(tiers.map((t) => [t, REG.tiers[t].label || t]), d?.[`${prefix}Tier`] || 'mid')}</select>`)}
  </div>`;
}

// Matches kickoffMinutes() in the engine: what an empty time is taken as.
const KICKOFF_HINT = 'Optional. Sets the feed times, and whether coverage says tonight or today. Left empty, European, international and weekday games are taken as evening kick-offs, and other weekend games as afternoon ones.';

// Above the match form: pictures of the game's post-match screens, read by Claude into the form.
// Shown only where this view can send pictures to Claude.
function readerCard(app) {
  const ai = app.ai;
  if (!ai?.canRead()) return ai?.off || ai?.imagesOff ? `<p class="ai-off">${esc(ai.off || ai.imagesOff)}</p>` : '';
  const r = ai.reader;
  const lim = ai.images;
  const res = app.ui.reading;
  const busy = !!r.busy;
  const full = r.files.length >= lim.maxCount;
  const thumbs = r.urls.map((u, i) => `<li><img src="${esc(u)}" alt="Picture ${i + 1}"><button type="button" class="x" data-act="shot-del" data-i="${i}" aria-label="Remove picture ${i + 1}"${busy ? ' disabled' : ''}>×</button></li>`).join('');
  const add = full || busy ? '' : `<li class="add"><label class="btn ${r.files.length ? 'ghost' : ''} file">${r.files.length ? 'Add more' : 'Add pictures'}<input type="file" accept="${esc(lim.mediaTypes.join(','))}" multiple data-act-change="shots"></label></li>`;
  const result = !res ? '' : res.filled.length ? `<div class="reading" id="reading" tabindex="-1">
    <h3>Filled in from your screens</h3>
    <ul class="ticks">${res.filled.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
    ${res.warnings.map((w) => `<p class="warn">${esc(w)}</p>`).join('')}
    <h3>Still to add by hand</h3>
    <ul class="todo">${res.missing.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>
    <p class="muted small">Check the form below against your screens before you log the match: Claude can misread a number.</p>
  </div>` : `<div class="reading" id="reading" tabindex="-1">
    <h3>Nothing could be read</h3>
    ${res.warnings.map((w) => `<p class="warn">${esc(w)}</p>`).join('')}
    <p>Claude found no match numbers in these pictures. Try a sharper picture of the whole screen, taken straight on without glare, then tap Read again. Or fill in the form below by hand.</p>
  </div>`;
  return `<section class="panel reader" aria-labelledby="reader-h">
  <h2 id="reader-h">Fill it in from your screens</h2>
  <p>After the final whistle, take pictures of the game's result, Match Facts and Player Performance screens. Claude reads them and fills in the form below. Then add what the screens don't show and log the match.</p>
  <ul class="shots">${thumbs}${add}</ul>
  <div class="actions">
    ${r.files.length ? `<button type="button" class="btn" data-act="shot-read"${busy ? ' disabled' : ''}>${res ? 'Read again' : 'Read with Claude'}</button>` : ''}
    ${busy ? '<button type="button" class="btn ghost" data-act="shot-stop">Stop</button>' : ''}
    ${r.files.length && !busy ? '<button type="button" class="btn ghost" data-act="shot-clear">Remove pictures</button>' : ''}
  </div>
  ${busy ? `<p class="busy" id="read-busy" role="status">${r.busy === 'writing' ? 'Writing down what the screens show…' : 'Claude is reading your screens. This can take up to a minute.'}</p>` : ''}
  ${r.error ? `<p class="err" role="alert">${esc(r.error)}</p>` : ''}
  ${result}
  <p class="muted small">Reading uses your own Claude usage, and the first time Claude asks you to allow it. Pictures are sent only when you tap Read and are not kept. Up to ${plural(lim.maxCount, 'picture')} at a time; fill each one with the screen.</p>
</section>`;
}

// The optional numbers from the game's post-match screens: the player's own, the two teams', and
// anything else worth keeping. All of it feeds the coverage and the Stats screen.
const STAT_INPUT = (def) => (def.kind === 'dec' || def.kind === 'km' ? 'decimal' : 'numeric');
const filledIn = (x) => x !== '' && x != null && String(x).trim() !== '';
export function numbersFilled(d) {
  const st = Object.values(d.stats || {}).filter(filledIn).length;
  const tm = Object.values(d.team || {}).filter((p) => Array.isArray(p) && p.some(filledIn)).length;
  const ex = (Array.isArray(d.extra) ? d.extra : []).filter((x) => filledIn(x?.label) && filledIn(x?.value)).length;
  return st + tm + ex;
}
function moreNumbers(app, d) {
  const st = d.stats || {};
  const tm = d.team || {};
  const extra = Array.isArray(d.extra) ? d.extra : [];
  const n = numbersFilled(d);
  const player = PLAYER_STATS.map((def) => field(`st-${def.id}`, def.label, `<input id="st-${def.id}" name="stats.${def.id}" inputmode="${STAT_INPUT(def)}" value="${esc(st[def.id] ?? '')}" maxlength="6" autocomplete="off">`)).join('');
  const team = TEAM_STATS.map((def) => {
    const p = Array.isArray(tm[def.id]) ? tm[def.id] : [];
    return `<div class="pair"><span>${esc(def.label)}</span>
      <input name="team.${def.id}.0" inputmode="${STAT_INPUT(def)}" value="${esc(p[0] ?? '')}" maxlength="6" autocomplete="off" aria-label="${esc(def.label)}, your team">
      <input name="team.${def.id}.1" inputmode="${STAT_INPUT(def)}" value="${esc(p[1] ?? '')}" maxlength="6" autocomplete="off" aria-label="${esc(def.label)}, the opponent"></div>`;
  }).join('');
  const rows = extra.map((x, i) => `<div class="row2">
    <input name="extra.${i}.label" value="${esc(x?.label ?? '')}" maxlength="40" placeholder="Name, e.g. Crosses" aria-label="Other number ${i + 1}: name">
    <input name="extra.${i}.value" value="${esc(x?.value ?? '')}" maxlength="24" placeholder="Value" aria-label="Other number ${i + 1}: value">
    <button type="button" class="x" data-act="row-del" data-list="extra" data-i="${i}" aria-label="Remove other number ${i + 1}">×</button></div>`).join('');
  const open = app.ui.open.has('f-more');
  return `<details class="more" data-id="f-more"${open ? ' open' : ''}>
  <summary><span class="cond">More numbers</span><small>${n ? `${plural(n, 'number')} filled in` : 'Optional: from the Player Performance and Match Facts screens'}</small></summary>
  <h3 class="sub">Your numbers</h3>
  <div class="grid-stats">${player}</div>
  <h3 class="sub">Match facts</h3>
  <div class="pairs"><div class="pair head" aria-hidden="true"><span></span><b>Yours</b><b>Theirs</b></div>${team}</div>
  <h3 class="sub">Anything else <button type="button" class="btn sm" data-act="row-add" data-list="extra">Add a number</button></h3>
  ${rows || '<p class="muted small">Any other number the screens show, such as crosses or blocks.</p>'}
  <p class="muted small">Leave out whatever the game doesn't show. Percentages as plain numbers (87), distances in km (10.8).</p>
</details>`;
}

function matchForm(app) {
  const d = app.drafts.match;
  const stages = stagesFor(d.comp);
  const isIntl = String(d.comp).startsWith('intl') || d.comp === 'world-cup';
  const datalist = opponentSuggestions(app, d);
  const goals = (d.goals || []).map((g, i) => `<div class="row3">
    <input aria-label="Goal ${i + 1} minute, for example 67 or 90+3" inputmode="tel" name="goals.${i}.min" value="${esc(g.min ?? '')}" placeholder="Min" maxlength="6">
    <select aria-label="Goal ${i + 1} type" name="goals.${i}.type">${sel(GOAL_TYPES.map((t) => [t.id, t.label]), g.type || 'other')}</select>
    <input aria-label="Goal ${i + 1} assisted by" name="goals.${i}.assist" value="${esc(g.assist || '')}" placeholder="Assist by (optional)" maxlength="30">
    <button type="button" class="x" data-act="row-del" data-list="goals" data-i="${i}" aria-label="Remove goal ${i + 1}">×</button></div>`).join('');
  const assists = (d.assists || []).map((a, i) => `<div class="row3">
    <input aria-label="Assist ${i + 1} minute, for example 67 or 90+3" inputmode="tel" name="assists.${i}.min" value="${esc(a.min ?? '')}" placeholder="Min" maxlength="6">
    <input aria-label="Assist ${i + 1} scorer" name="assists.${i}.scorer" value="${esc(a.scorer || '')}" placeholder="Scorer (optional)" maxlength="30">
    <span></span>
    <button type="button" class="x" data-act="row-del" data-list="assists" data-i="${i}" aria-label="Remove assist ${i + 1}">×</button></div>`).join('');
  const moments = Object.entries(REG.fame.virality.moments).map(([k, m]) => `<label class="ck" for="mo-${k}"><input type="checkbox" id="mo-${k}" name="moments" value="${k}"${(d.moments || []).includes(k) ? ' checked' : ''}> ${esc(m.label)}</label>`).join('');
  return `<form id="f-match" class="form" novalidate>
  ${d.id ? `<p class="editing">Editing the match of ${esc(fmtDay(d.date))}. <button type="button" class="linkish" data-act="cancel-edit">Cancel</button></p>` : ''}
  ${d.fromUpcoming ? '<p class="editing">Filled in from your next fixture.</p>' : ''}
  <fieldset><legend>The game</legend>
  <div class="grid2">
    ${field('m-date', 'Date', `<input type="date" id="m-date" name="date" value="${val(d, 'date')}" required>`)}
    ${field('m-comp', 'Competition', `<select id="m-comp" name="comp" data-act-change="rerender">${sel(COMPETITIONS.map((c) => [c.id, c.label]), d.comp)}</select>`)}
    ${stages.length ? field('m-stage', 'Stage', `<select id="m-stage" name="stage">${sel(stages.map((s) => [s, s]), stageOf(d))}</select>`) : ''}
    ${field('m-opp', isIntl ? 'Opponent (country)' : 'Opponent', `<input id="m-opp" name="opponent" value="${val(d, 'opponent')}" list="opp-list" autocomplete="off" maxlength="40" required><datalist id="opp-list">${datalist.map((n) => `<option value="${esc(n)}">`).join('')}</datalist>`, 'Clubs in the list are known to the companion; others work too.')}
    ${field('m-level', 'Opponent strength', `<select id="m-level" name="oppLevel"><option value="">Work it out (known clubs)</option>${sel(OPP_LEVELS.map((o) => [o.id, o.label]), d.oppLevel)}</select>`)}
    ${field('m-home', 'Venue', `<select id="m-home" name="home">${sel([['1', 'Home'], ['0', 'Away']], d.home ?? '1')}</select>`)}
    ${field('m-ko', 'Kick-off time', `<input type="time" id="m-ko" name="kickoff" value="${val(d, 'kickoff')}">`, KICKOFF_HINT)}
  </div>
  <div class="grid4">
    ${field('m-s0', isIntl ? 'Your country scored' : 'Your team scored', `<input id="m-s0" inputmode="numeric" name="score0" value="${val(d, 'score0', '0')}">`)}
    ${field('m-s1', 'They scored', `<input id="m-s1" inputmode="numeric" name="score1" value="${val(d, 'score1', '0')}">`)}
    ${field('m-h0', 'Half-time (yours)', `<input id="m-h0" inputmode="numeric" name="ht0" value="${val(d, 'ht0')}" placeholder="optional">`)}
    ${field('m-h1', 'Half-time (theirs)', `<input id="m-h1" inputmode="numeric" name="ht1" value="${val(d, 'ht1')}" placeholder="optional">`)}
  </div>
  ${stages.length ? `<div class="grid2" id="m-pens"${pensApply(d) ? '' : ' hidden'}>${field('m-p0', 'Penalties (yours)', `<input id="m-p0" inputmode="numeric" name="pens0" value="${val(d, 'pens0')}" placeholder="if it went to penalties">`)}${field('m-p1', 'Penalties (theirs)', `<input id="m-p1" inputmode="numeric" name="pens1" value="${val(d, 'pens1')}">`)}</div>` : ''}
  </fieldset>
  <fieldset><legend>Your game</legend>
  <div class="checks">${check('m-played', 'played', 'I played', d.played !== false)}${check('m-started', 'started', 'I started', d.started !== false)}${check('m-motm', 'motm', 'Player of the Match', d.motm)}</div>
  <div class="grid4">
    ${field('m-min', 'Minutes', `<input id="m-min" inputmode="numeric" name="minutes" value="${val(d, 'minutes', '90')}">`)}
    ${field('m-rating', 'Match rating', `<input id="m-rating" inputmode="decimal" name="rating" value="${val(d, 'rating')}" placeholder="e.g. 7.4">`, 'The in-game rating, 1 to 10.')}
    ${field('m-pos', 'Position', `<select id="m-pos" name="position">${sel(POSITIONS.map((p) => [p.id, `${p.id} · ${p.label}`]), d.position || app.state.player.position)}</select>`)}
    ${field('m-shots', 'Shots', `<input id="m-shots" inputmode="numeric" name="shots" value="${val(d, 'shots')}" placeholder="optional">`)}
  </div>
  <h3 class="sub">Goals <button type="button" class="btn sm" data-act="row-add" data-list="goals">Add goal</button></h3>
  ${goals || '<p class="muted small">No goals logged.</p>'}
  ${goals || assists ? '<p class="muted small">Minutes as the game shows them: 67, or 90+3 in stoppage time.</p>' : ''}
  <h3 class="sub">Assists <button type="button" class="btn sm" data-act="row-add" data-list="assists">Add assist</button></h3>
  ${assists || '<p class="muted small">No assists logged.</p>'}
  <div class="grid4">
    ${field('m-yel', 'Yellow cards', `<select id="m-yel" name="yellow">${sel([['0', '0'], ['1', '1'], ['2', '2 (sent off)']], d.yellow || '0')}</select>`)}
    ${field('m-pm', 'Penalties missed', `<input id="m-pm" inputmode="numeric" name="penMissed" value="${val(d, 'penMissed', '0')}">`)}
    ${field('m-saves', 'Saves (keepers)', `<input id="m-saves" inputmode="numeric" name="saves" value="${val(d, 'saves')}" placeholder="optional">`)}
  </div>
  <div class="checks">${check('m-red', 'red', 'Straight red card', d.red)}</div>
  </fieldset>
  ${moreNumbers(app, d)}
  <fieldset><legend>Moments people might share</legend><div class="checks">${moments}</div>
  <small class="muted">Only tick what happened. Most moments don't go viral.</small></fieldset>
  ${field('m-note', 'Note for yourself', `<input id="m-note" name="note" value="${val(d, 'note')}" maxlength="280" placeholder="optional">`)}
  <div class="errs" role="alert">${(app.ui.formErrors || []).map((e) => `<p>${esc(e)}</p>`).join('')}</div>
  <div class="actions"><button class="btn" type="submit">${d.id ? 'Save changes' : 'Log match'}</button><button class="btn ghost" type="button" data-act="clear-draft" data-form="match">Clear form</button></div>
</form>`;
}

function eventForm(app) {
  const d = app.drafts.event;
  const t = d.type || 'transfer';
  let extra = '';
  if (t === 'transfer') {
    extra = `${field('e-to', 'New club', `<select id="e-to" name="toId" data-act-change="rerender">${clubOptions(d.toId || '')}</select>`)}
      ${d.toId === 'custom' ? customClubFields('to', d) : ''}
      <div class="checks">${check('e-loan', 'loan', 'Loan move', d.loan)}</div>
      ${field('e-fee', 'Fee', `<input id="e-fee" name="fee" value="${val(d, 'fee')}" maxlength="40" placeholder="e.g. €45m (optional)">`)}`;
  } else if (t === 'bid') {
    extra = `${field('e-club', 'Club', `<select id="e-club" name="clubId" data-act-change="rerender">${clubOptions(d.clubId || '')}</select>`)}
      ${d.clubId === 'custom' ? customClubFields('club', d) : ''}
      ${field('e-status', 'What happened', `<select id="e-status" name="status">${sel([['interest', 'Interest reported'], ['bid', 'Bid made'], ['rejected', 'Bid rejected'], ['accepted', 'Bid accepted']], d.status || 'interest')}</select>`)}
      ${field('e-fee', 'Fee', `<input id="e-fee" name="fee" value="${val(d, 'fee')}" maxlength="40" placeholder="optional">`)}`;
  } else if (t === 'callup') {
    extra = `${field('e-team', 'Squad', `<select id="e-team" name="team">${sel([['senior', 'Senior national team'], ['u21', 'Under-21s']], d.team || 'senior')}</select>`)}
      ${field('e-comp', 'For', `<input id="e-comp" name="competition" value="${val(d, 'competition')}" maxlength="60" placeholder="e.g. World Cup qualifiers (optional)">`)}`;
  } else if (t === 'award') {
    extra = field('e-name', 'Award', `<input id="e-name" name="name" value="${val(d, 'name', 'Player of the Month')}" maxlength="60">`);
  } else if (t === 'injury') {
    extra = `${field('e-weeks', 'Weeks out', `<input id="e-weeks" inputmode="numeric" name="weeks" value="${val(d, 'weeks', '2')}">`)}${field('e-detail', 'Injury', `<input id="e-detail" name="detail" value="${val(d, 'detail')}" maxlength="60" placeholder="e.g. hamstring (optional)">`)}`;
  } else if (t === 'contract') {
    extra = field('e-years', 'Years', `<input id="e-years" inputmode="numeric" name="years" value="${val(d, 'years', '4')}">`);
  } else if (t === 'sponsor') {
    extra = field('e-brand', 'Brand', `<input id="e-brand" name="brand" value="${val(d, 'brand')}" maxlength="40" placeholder="As it appears in your game">`);
  }
  return `<form id="f-event" class="form" novalidate>
  ${d.id ? `<p class="editing">Editing an event. <button type="button" class="linkish" data-act="cancel-edit">Cancel</button></p>` : ''}
  <div class="grid2">
    ${field('e-type', 'What happened', `<select id="e-type" name="type" data-act-change="rerender">${sel(EVENT_TYPES.map((x) => [x.id, x.label]), t)}</select>`)}
    ${field('e-date', 'Date', `<input type="date" id="e-date" name="date" value="${val(d, 'date')}" required>`)}
  </div>
  ${extra}
  ${field('e-note', 'Note for yourself', `<input id="e-note" name="note" value="${val(d, 'note')}" maxlength="280" placeholder="optional">`)}
  <div class="errs" role="alert">${(app.ui.formErrors || []).map((e) => `<p>${esc(e)}</p>`).join('')}</div>
  <div class="actions"><button class="btn" type="submit">${d.id ? 'Save changes' : 'Log event'}</button><button class="btn ghost" type="button" data-act="clear-draft" data-form="event">Clear form</button></div>
  <p class="muted small">Transfer news from real reporters only ever covers moves and bids you log here, and is labelled as simulated.</p>
</form>`;
}

function upcomingForm(app) {
  const d = app.drafts.upcoming;
  const stages = stagesFor(d.comp);
  const datalist = opponentSuggestions(app, d);
  return `<form id="f-upcoming" class="form" novalidate>
  <p class="muted">Your next game, before you play it. The build-up coverage appears on Matchday, and when you log the result it's linked to this fixture.</p>
  <div class="grid2">
    ${field('u-date', 'Date', `<input type="date" id="u-date" name="date" value="${val(d, 'date')}" required>`)}
    ${field('u-comp', 'Competition', `<select id="u-comp" name="comp" data-act-change="rerender">${sel(COMPETITIONS.map((c) => [c.id, c.label]), d.comp)}</select>`)}
    ${stages.length ? field('u-stage', 'Stage', `<select id="u-stage" name="stage">${sel(stages.map((s) => [s, s]), d.stage || stages[0])}</select>`) : ''}
    ${field('u-opp', 'Opponent', `<input id="u-opp" name="opponent" value="${val(d, 'opponent')}" list="u-opp-list" autocomplete="off" maxlength="40" required><datalist id="u-opp-list">${datalist.map((n) => `<option value="${esc(n)}">`).join('')}</datalist>`)}
    ${field('u-home', 'Venue', `<select id="u-home" name="home">${sel([['1', 'Home'], ['0', 'Away']], d.home ?? '1')}</select>`)}
    ${field('u-ko', 'Kick-off time', `<input type="time" id="u-ko" name="kickoff" value="${val(d, 'kickoff')}">`, KICKOFF_HINT)}
  </div>
  <div class="errs" role="alert">${(app.ui.formErrors || []).map((e) => `<p>${esc(e)}</p>`).join('')}</div>
  <div class="actions"><button class="btn" type="submit">Save next fixture</button>${app.state.upcoming ? '<button class="btn ghost" type="button" data-act="clear-upcoming">Remove next fixture</button>' : ''}</div>
</form>`;
}

function entries(app) {
  const list = app.world.bundles.slice().reverse();
  if (!list.length) return '';
  return `<section class="band narrow"><h2>Logged so far</h2><ul class="entries">${list.map((b) => {
    const confirming = app.ui.confirmDelete === b.id;
    return `<li><div><b>${esc(bundleTitle(b))}</b><span>${esc(fmtDay(b.date))}</span></div>
      ${confirming ? `<span class="confirm">Delete it and its coverage? <button class="btn sm danger" data-act="delete" data-id="${esc(b.id)}" data-kind="${b.kind}">Delete</button><button class="btn sm ghost" data-act="confirm-delete" data-id="">Keep</button></span>`
        : `<span><button class="btn sm ghost" data-act="edit" data-id="${esc(b.id)}" data-kind="${b.kind}">Edit</button><button class="btn sm ghost" data-act="confirm-delete" data-id="${esc(b.id)}">Delete</button></span>`}</li>`;
  }).join('')}</ul></section>`;
}

export function logView(app) {
  const mode = ['match', 'event', 'upcoming'].includes(app.ui.logMode) ? app.ui.logMode : 'match';
  const tabs = [['match', 'Match'], ['event', 'Event'], ['upcoming', 'Next fixture']];
  return `<section class="band narrow">
  <h1 class="page">Log</h1>
  <nav class="seg-tabs" aria-label="What to log">${tabs.map(([k, l]) => `<button class="${mode === k ? 'on' : ''}" data-act="log-mode" data-mode="${k}" aria-pressed="${mode === k}">${l}</button>`).join('')}</nav>
  ${mode === 'match' ? readerCard(app) + matchForm(app) : mode === 'event' ? eventForm(app) : upcomingForm(app)}
</section>${entries(app)}`;
}
