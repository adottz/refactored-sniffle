// TV and radio: every simulated episode, newest first, filterable by programme; one opens as a
// full transcript with its graphics.
import { REG } from '../../engine/registry.js';
import { daysBetween } from '../../engine/util.js';
import { esc, chips, fmtDay, plural } from '../util.js';
import { episodeView, emptyState, bundleTitle, compLabel } from './common.js';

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

// Inside a game's card the fixture is already the heading, so a show titled with the fixture
// reads as what it is ("Full-time show"), and a preview as "Preview".
const KIND_TITLE = { pre: 'Preview', halftime: 'Half-time', post: 'Full-time show', review: 'The day after', debate: 'The debate', highlights: 'Highlights' };
function rowTitle(e, b) {
  if (e.kind === 'pre' || e.kind === 'halftime') return KIND_TITLE[e.kind];
  const t = listTitle(e, b);
  if (b.kind === 'event' || t !== bundleTitle(b)) return t;
  return KIND_TITLE[e.kind] || e.segments[0]?.title || t;
}

// When a show aired, from the game: "Before kick-off", "The next day".
const PHASE_ORDER = { before: 0, during: 1, after: 2, next: 3, event: 4 };
function whenWord(e, b) {
  if (b.kind === 'event') return '';
  const d = e.date && b.date ? daysBetween(b.date, e.date) : 0;
  if (d === 1) return 'The next day';
  if (d > 1) return `${d} days later`;
  if (e.phase === 'before') return 'Before kick-off';
  if (e.phase === 'during') return e.kind === 'halftime' ? 'At half-time' : 'During the game';
  if (e.phase === 'after' || e.phase === 'next') return (e.at ?? 0) > 90 ? 'Later that day' : 'After the game';
  return '';
}
const airOrder = (x, y) => (PHASE_ORDER[x.phase] ?? 5) - (PHASE_ORDER[y.phase] ?? 5) || (x.date < y.date ? -1 : x.date > y.date ? 1 : 0) || (x.at ?? 0) - (y.at ?? 0);

function episodeRow(e, b) {
  const prog = REG.programs.get(e.program);
  const cast = (e.cast || []).map((id) => REG.people.get(id)?.name).filter(Boolean);
  const when = whenWord(e, b);
  const meta = [when, plural(e.segments.length, 'segment'), cast.length ? `${cast.slice(0, 3).join(', ')}${cast.length > 3 ? ' and others' : ''}` : ''].filter(Boolean).join(' · ');
  return `<li><button class="ep" data-act="open-episode" data-id="${esc(e.id)}">
      <span class="ep-prog">${esc(e.programName)}</span>
      <b>${esc(rowTitle(e, b))}</b>
      <span class="muted small">${esc(meta)}</span>
      <span>${chips(e.labels)}${prog?.network ? `<span class="muted small"> ${esc(REG.outlets.get(prog.network)?.name || '')}</span>` : ''}</span>
    </button></li>`;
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
  const all = world.bundles.flatMap((b) => b.episodes.map((e) => ({ e, b })));
  if (!all.length) return emptyState('No shows yet', 'Studio shows start covering you on Champions League nights, big league games and when your fame grows.');
  const progs = [...new Map(all.map(({ e }) => [e.program, e.programName])).entries()];
  const keep = (e, b) => (!ui.showProgram || e.program === ui.showProgram) && (!ui.showBundle || b.id === ui.showBundle);
  // One card per game or news day, newest first; inside it the shows in the order they aired.
  const groups = world.bundles.map((b) => ({ b, eps: b.episodes.filter((e) => keep(e, b)).sort(airOrder) })).filter((g) => g.eps.length).reverse();
  const filt = `<nav class="chipsrow scroll" aria-label="Filter by programme"><button class="chip${!ui.showProgram ? ' on' : ''}" data-act="show-prog" data-prog="">All programmes</button>${progs.map(([id, name]) => `<button class="chip${ui.showProgram === id ? ' on' : ''}" data-act="show-prog" data-prog="${esc(id)}">${esc(name)}</button>`).join('')}</nav>`;
  const bundleNote = ui.showBundle ? `<p class="muted small">Showing one game only. <button class="linkish" data-act="show-bundle" data-bundle="">Show all games</button></p>` : '';
  const head = (b, n) => {
    const sub = [fmtDay(b.date), b.kind === 'event' ? 'News' : compLabel(b.match, b.playerClub), plural(n, 'show')].filter(Boolean).join(' · ');
    return `<header class="epg-h"><h2>${esc(bundleTitle(b))}</h2><p class="muted small">${esc(sub)}</p></header>`;
  };
  return `<section class="band">
  <h1 class="page">Shows</h1>
  <p class="muted">Simulated episodes of real programmes, built from your career. Real presenters and pundits appear only here and in interviews, never on social media.</p>
  ${filt}${bundleNote}
  ${groups.length ? '' : '<p class="muted">No shows match. Pick another programme above.</p>'}
  <div class="epgroups">${groups.map(({ b, eps }) => `<section class="epg">${head(b, eps.length)}<ul class="eplist">${eps.map((e) => episodeRow(e, b)).join('')}</ul></section>`).join('')}</div>
</section>`;
}
