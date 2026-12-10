// TV and radio: every simulated episode, newest first, filterable by programme; one opens as a
// full transcript with its graphics.
import { REG } from '../../engine/registry.js';
import { esc, chips, fmtDay, plural } from '../util.js';
import { episodeView, emptyState, bundleTitle } from './common.js';

// In the list the programme is already named above the title, so "UCL Today: half-time" reads
// "Half-time", and a title that is only the programme's name becomes the fixture.
function listTitle(e, b) {
  const t = e.title || '';
  if (t === e.programName || !t) return bundleTitle(b);
  const i = t.indexOf(': ');
  if (i > 0 && i <= 40) {
    const rest = t.slice(i + 2);
    return rest.charAt(0).toUpperCase() + rest.slice(1);
  }
  return t;
}

export function showsView(app) {
  const { world, ui } = app;
  if (ui.episodeId) {
    const pv = ui.episodeId === 'preview' ? app.previewData() : null;
    const b = pv ? null : world.bundles.find((x) => x.episodes.some((e) => e.id === ui.episodeId));
    const ep = pv ? pv.pre : b?.episodes.find((e) => e.id === ui.episodeId);
    if (ep) {
      return `<section class="band narrow"><button class="btn ghost sm back" data-act="close-episode">Back to all shows</button>
      ${b ? `<p class="muted small">From: ${esc(bundleTitle(b))}, ${esc(fmtDay(b.date))}</p>` : '<p class="muted small">Before your next game</p>'}
      ${episodeView(ep, app, b)}</section>`;
    }
  }
  const all = world.bundles.flatMap((b) => b.episodes.map((e) => ({ e, b }))).reverse();
  if (!all.length) return emptyState('No shows yet', 'Studio shows start covering you on Champions League nights, big league games and when your fame grows.');
  const progs = [...new Map(all.map(({ e }) => [e.program, e.programName])).entries()];
  const filtered = all.filter(({ e, b }) => (!ui.showProgram || e.program === ui.showProgram) && (!ui.showBundle || b.id === ui.showBundle));
  const filt = `<nav class="chipsrow scroll" aria-label="Filter by programme"><button class="chip${!ui.showProgram ? ' on' : ''}" data-act="show-prog" data-prog="">All programmes</button>${progs.map(([id, name]) => `<button class="chip${ui.showProgram === id ? ' on' : ''}" data-act="show-prog" data-prog="${esc(id)}">${esc(name)}</button>`).join('')}</nav>`;
  const bundleNote = ui.showBundle ? `<p class="muted small">Showing one game only. <button class="linkish" data-act="show-bundle" data-bundle="">Show all games</button></p>` : '';
  return `<section class="band">
  <h1 class="page">Shows</h1>
  <p class="muted">Simulated episodes of real programmes, built from your career. Real presenters and pundits appear only here and in interviews, never on social media.</p>
  ${filt}${bundleNote}
  <ul class="eplist">${filtered.map(({ e, b }) => {
    const prog = REG.programs.get(e.program);
    const cast = (e.cast || []).map((id) => REG.people.get(id)?.name).filter(Boolean);
    const t = listTitle(e, b);
    return `<li><button class="ep" data-act="open-episode" data-id="${esc(e.id)}">
      <span class="ep-prog">${esc(e.programName)}</span>
      <b>${esc(t)}</b>
      <span class="muted small">${esc(fmtDay(e.date || b.date))}${t.includes(bundleTitle(b)) ? '' : ` · ${esc(bundleTitle(b))}`} · ${plural(e.segments.length, 'segment')}${cast.length ? ` · ${esc(cast.slice(0, 3).join(', '))}${cast.length > 3 ? ' and others' : ''}` : ''}</span>
      <span>${chips(e.labels)}${prog?.network ? `<span class="muted small"> ${esc(REG.outlets.get(prog.network)?.name || '')}</span>` : ''}</span>
    </button></li>`;
  }).join('')}</ul>
</section>`;
}
