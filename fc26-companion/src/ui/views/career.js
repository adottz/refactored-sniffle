// Career: the player and starting club, settings, backup and restore, and the rules the
// companion follows for real people.
import { REG } from '../../engine/registry.js';
import { POSITIONS, START_STATUS } from '../../engine/career.js';
import { FACT, SIM, RUMOR, ACCOUNT_FICTIONAL, ACCOUNT_SIM_POST, ACCOUNT_PLAYER, ACCOUNT_SIM_THREAD } from '../../engine/labels.js';
import { esc, chips, accountChip } from '../util.js';
import { clubOptions, customClubFields } from './log.js';

const sel = (opts, cur) => opts.map(([v, l]) => `<option value="${esc(v)}"${String(cur ?? '') === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('');

export function careerForm(app, { first = false } = {}) {
  const d = app.drafts.player;
  const known = [...REG.nations.values()];
  const nationKnown = known.some((n) => n.id === d.nation);
  return `<form id="f-player" class="form" novalidate>
  <div class="grid2">
    <div class="fld"><label for="p-name">Player name</label><input id="p-name" name="name" value="${esc(d.name || '')}" maxlength="40" required autocomplete="off"></div>
    <div class="fld"><label for="p-media">Name the media use</label><input id="p-media" name="mediaName" value="${esc(d.mediaName || '')}" maxlength="30" placeholder="Surname by default"></div>
    <div class="fld"><label for="p-birth">Date of birth</label><input type="date" id="p-birth" name="birthDate" value="${esc(d.birthDate || '')}" required></div>
    <div class="fld"><label for="p-pronoun">Pronouns</label><select id="p-pronoun" name="pronoun">${sel([['he', 'he/him'], ['she', 'she/her'], ['they', 'they/them']], d.pronoun || 'he')}</select></div>
    <div class="fld"><label for="p-nation">Nationality</label><select id="p-nation" name="nation" data-act-change="rerender">${sel([...known.map((n) => [n.id, n.name]), ['other', 'Another country']], nationKnown ? d.nation : 'other')}</select></div>
    ${!nationKnown ? `<div class="fld"><label for="p-nname">Country</label><input id="p-nname" name="nationName" value="${esc(d.nationName || '')}" maxlength="40" placeholder="e.g. Haiti"></div>
    <div class="fld"><label for="p-depth">Players from there at top clubs</label><select id="p-depth" name="depth">${sel(REG.depthChoices.map((c) => [c.value, c.label]), d.depth ?? 0.5)}</select><small>The fewer there are, the bigger the news at home.</small></div>` : ''}
    <div class="fld"><label for="p-pos">Position</label><select id="p-pos" name="position">${sel(POSITIONS.map((p) => [p.id, `${p.id} · ${p.label}`]), d.position || 'ST')}</select></div>
    <div class="fld"><label for="p-num">Shirt number</label><input id="p-num" name="number" inputmode="numeric" value="${esc(d.number ?? '')}"></div>
    <div class="fld"><label for="p-foot">Stronger foot</label><select id="p-foot" name="foot">${sel([['Right', 'Right'], ['Left', 'Left'], ['Both', 'Both']], d.foot || 'Right')}</select></div>
    <div class="fld"><label for="p-start">At the start of the career</label><select id="p-start" name="startStatus">${sel(START_STATUS.map((s) => [s.id, s.label]), d.startStatus || 'young')}</select></div>
  </div>
  <div class="fld"><label for="p-club">Starting club</label><select id="p-club" name="clubId" data-act-change="rerender">${clubOptions(d.clubId || 'dortmund')}</select><small>Every 2026-27 club in the Premier League, LaLiga, Bundesliga, Serie A and Ligue 1. For any other club, pick "Another club" at the end of the list.</small></div>
  ${d.clubId === 'custom' ? customClubFields('club', d) : ''}
  <div class="errs" role="alert">${(app.ui.formErrors || []).map((e) => `<p>${esc(e)}</p>`).join('')}</div>
  <div class="actions"><button class="btn" type="submit">${first ? 'Start my career' : 'Save player'}</button></div>
  ${first ? '' : '<p class="muted small">Changing the starting club or birth date rebuilds all coverage from the start.</p>'}
</form>`;
}

export function careerView(app) {
  const { state, ui } = app;
  const starting = state.sample || ui.startOwn;
  return `<section class="band narrow">
  <h1 class="page">${starting ? 'Start your own career' : 'Career'}</h1>
  ${state.sample ? '<p class="sample">You are looking at the sample career (a made-up player). Fill this in to start your own; the sample is not saved.</p>' : ''}
  <div class="panel"><h2>${starting ? 'Your player' : 'Player and starting club'}</h2>${careerForm(app, { first: starting })}</div>

  <div class="panel"><h2>Settings</h2>
    <label class="ck" for="s-official"><input type="checkbox" id="s-official" data-act-change="official"${state.settings?.officialPosts !== false ? ' checked' : ''}> Show simulated posts from official club and competition accounts</label>
    <p class="muted small">Off: only fictional accounts and your own posts appear in the feed.</p>
  </div>

  <div class="panel" id="backup"><h2>Backup</h2>
    <p class="status s-${esc(app.status.kind)}">${esc(app.status.text)}</p>
    <div class="actions">
      <button class="btn" data-act="copy-backup">Copy backup</button>
      ${app.caps.downloads ? '<button class="btn ghost" data-act="save-backup">Save backup file</button>' : ''}
      <label class="btn ghost file" for="restore-file">Restore from file<input type="file" id="restore-file" accept="application/json,.json" data-act-change="restore-file"></label>
    </div>
    <details><summary>Paste a backup instead</summary>
      <textarea id="restore-text" rows="4" placeholder="Paste the backup text here"></textarea>
      <button class="btn sm" data-act="restore-text">Restore pasted backup</button></details>
    ${ui.copyText ? `<details open><summary>Your backup (select it all and copy)</summary><textarea readonly rows="4" id="backup-text">${esc(ui.copyText)}</textarea></details>` : ''}
    <p class="muted small">${esc(ui.backupMsg || '')}</p>
  </div>

  <div class="panel"><h2>What the labels mean</h2>
    <dl class="legend">
      <dt>${chips([FACT])}</dt><dd>Checked against a dated source in the registry: a presenter's role, a programme's format, a record.</dd>
      <dt>${chips([SIM])}</dt><dd>Made by the companion from your career. Shows, interviews, articles and posts are never real, even when a real presenter, journalist or outlet appears.</dd>
      <dt>${chips([RUMOR])}</dt><dd>A rumour inside the simulation, always from a fictional account. Real transfer reporters only ever report moves and bids you logged.</dd>
      <dt>${accountChip(ACCOUNT_FICTIONAL)}</dt><dd>An invented account. Shown without an @handle so it can't be confused with a real one.</dd>
      <dt>${accountChip(ACCOUNT_SIM_POST)}</dt><dd>A plain update (line-up, full time, welcome) in the name of a real club or competition. Handles appear only where verified. You can turn these off above.</dd>
      <dt>${accountChip(ACCOUNT_SIM_THREAD)}</dt><dd>A simulated thread in a real community; usernames and comments are invented.</dd>
      <dt>${accountChip(ACCOUNT_PLAYER)}</dt><dd>Your own posts, written by you.</dd>
    </dl>
  </div>

  <div class="panel"><h2>How real people are used</h2>
    <ul class="rules">
      <li>Real presenters, pundits and journalists appear only in labelled simulated shows, as interviewers, or as bylines on labelled simulated articles, and only in the roles the registry confirms.</li>
      <li>They never post on social media here, and nothing is presented as something they actually said, reported or wrote.</li>
      <li>No exclusives, private conversations or allegations are put in a real person's mouth. Pundits disagree about your football, and only about what you logged.</li>
      <li>People whose current role couldn't be confirmed stay in the registry and are never simulated.</li>
      <li>Your career is fiction inside the game: nothing here is real football news.</li>
    </ul>
  </div>

  <div class="panel danger-zone"><h2>Start again</h2>
    ${ui.confirmReset ? `<p>Delete this career and all its coverage? This can't be undone unless you have a backup.</p><div class="actions"><button class="btn danger" data-act="reset">Delete career</button><button class="btn ghost" data-act="confirm-reset" data-on="">Keep it</button></div>`
      : `<div class="actions"><button class="btn ghost" data-act="confirm-reset" data-on="1">${state.sample ? 'Clear the sample' : 'Delete this career'}</button></div>`}
  </div>
</section>`;
}
