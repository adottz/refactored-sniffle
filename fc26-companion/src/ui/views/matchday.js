// Matchday: one game (or event) at a time, as a running order. UEFA, Premier League or LaLiga
// media procedures sit where they happen, with everything the career generated placed around
// them: shows, interviews, papers, key posts and the live lines from what was logged.
import { REG, source } from '../../engine/registry.js';
import { homeAway } from '../../engine/phrases.js';
import { PLAYER_STATS, TEAM_STATS, hasNumbers, graphicRows } from '../../engine/stats.js';
import { esc, chips, signed, fmtDay, shortDate, sourceLinks, plural } from '../util.js';
import { HEAT_WORDS } from '../../engine/interviews.js';
import { incidentLine } from '../../engine/fallout.js';
import { SIM } from '../../engine/labels.js';
import { bundleTitle, scoreboard, postCard, articleCard, interviewCard, emptyState } from './common.js';
import { nextFixture } from '../../engine/calendar.js';
import { wonBanner, badgeRow } from './cabinet.js';
import { chantCard } from './stands.js';
import { chantAt } from '../../engine/chant.js';
import { valueAt, money, moneyDelta, VALUE_LABEL } from '../../engine/value.js';

const KIND = { procedure: 'Media rule', broadcast: 'TV', interview: 'Interview', article: 'Paper', social: 'Social', live: 'Live' };

export function picker(app, current) {
  const list = app.world.bundles.slice().reverse();
  const nf = nextFixture(app.state);
  return `<nav class="picker scroll" aria-label="Choose a game or event">${nf ? `<button class="pick up${app.ui.preview ? ' on' : ''}" data-act="preview"><b>Next</b><span>${esc(nf.opponent)}</span></button>` : ''}${list.map((b) => `<button class="pick${!app.ui.preview && current?.id === b.id ? ' on' : ''}" data-act="open-bundle" data-id="${esc(b.id)}"><b>${esc(shortDate(b.date))}</b><span>${esc(bundleTitle(b))}</span></button>`).join('')}</nav>`;
}

function itemBody(it, b, app) {
  if (it.kind === 'procedure') {
    const basis = REG.procedures.basis?.[it.basis] || '';
    return `${it.detail ? `<p>${esc(it.detail)}</p>` : ''}${basis ? `<p class="muted small">${esc(basis)}</p>` : ''}${sourceLinks(it.sources, source)}`;
  }
  if (it.kind === 'broadcast') return `<button class="btn" data-act="open-episode" data-id="${esc(it.ref)}">Watch the transcript</button>`;
  if (it.kind === 'interview') {
    const iv = b.interviews.find((x) => x.id === it.ref);
    return iv ? interviewCard(iv, app) : '';
  }
  if (it.kind === 'article') {
    const a = b.articles.find((x) => x.id === it.ref);
    return a ? articleCard(a, app) : '';
  }
  if (it.kind === 'social') {
    const p = b.social.find((x) => x.id === it.ref);
    return p ? postCard(p, app, { b, fold: true }) : '';
  }
  return '';
}

function rundown(b, app) {
  const items = b.timeline.items;
  let phase = null;
  const names = { before: 'Before kick-off', during: 'The match', after: 'After full time', next: 'The next day' };
  return `<ol class="rundown">${items.map((it) => {
    const head = it.phase !== phase ? `<li class="ph">${esc(names[it.phase] || it.phase)}</li>` : '';
    phase = it.phase;
    const open = app.ui.open.has(it.id) || (it.kind === 'interview' && it.status === 'pending' && app.ui.focusIv === it.ref);
    const body = it.kind === 'live' ? '' : `<div class="rd-body">${itemBody(it, b, app)}</div>`;
    const pend = it.kind === 'interview' && (it.status === 'pending' || it.status === 'partial') ? '<span class="dot" title="Waiting for your answers"></span>' : '';
    return `${head}<li class="rd k-${esc(it.kind)}${it.untimed ? ' untimed' : ''}">
      <span class="clock">${esc(it.untimed ? 'In the game' : it.clock)}</span>
      ${it.kind === 'live' ? `<div class="rd-main"><span class="rk">${KIND.live}</span><p>${esc(it.title)}</p></div>` : `<details class="rd-main"${open ? ' open' : ''} data-id="${esc(it.id)}"><summary><span class="rk">${esc(it.kind === 'procedure' && it.basis === 'simulation' ? 'Match' : KIND[it.kind] || it.kind)}</span>${pend}<span class="rt">${esc(it.title)}</span></summary>${body}</details>`}
    </li>`;
  }).join('')}</ol>`;
}

const bare = (label) => label.replace(/ \(.*\)$/, '');
const shown = (def, v) => (def.kind === 'pct' ? `${v}%` : def.kind === 'km' ? `${v} km` : def.kind === 'dec' ? Number(v).toFixed(2) : String(v));

// The numbers logged from the game's screens: the player's own as tiles, the match facts as the
// broadcast shows them (home side on the left, each split drawn as a thin bar), and the rest.
// Closed, it still shows the three that matter most for the player's role.
function numbersCard(b, app) {
  const m = b.match;
  if (!hasNumbers(m)) return '';
  const st = m.stats || {};
  const tiles = PLAYER_STATS.filter((d) => st[d.id] != null).map((d) => `<div class="tile-n sm"><span>${esc(bare(d.label))}</span><b>${esc(shown(d, st[d.id]))}</b></div>`).join('');
  const ha = homeAway(m, b.club.short);
  const t = m.team || {};
  const facts = TEAM_STATS.filter((d) => t[d.id] && (t[d.id][0] != null || t[d.id][1] != null)).map((d) => {
    const [ours, theirs] = t[d.id];
    const [hv, av] = m.home ? [ours, theirs] : [theirs, ours];
    const both = hv != null && av != null && hv + av > 0;
    const hp = both ? (hv / (hv + av)) * 100 : 50;
    const seg = (cls, w) => (w > 0 ? `<i class="${cls}" style="flex-basis:${w.toFixed(1)}%"></i>` : '');
    return `<li class="fact"><b>${hv == null ? '–' : esc(shown(d, hv))}</b><span>${esc(bare(d.label))}</span><b>${av == null ? '–' : esc(shown(d, av))}</b>${both ? `<div class="split" aria-hidden="true">${seg(m.home ? 'us' : 'them', hp)}${seg(m.home ? 'them' : 'us', 100 - hp)}</div>` : ''}</li>`;
  }).join('');
  const extra = (m.extra || []).map((x) => `<div class="tile-n sm"><span>${esc(x.label)}</span><b>${esc(x.value)}</b></div>`).join('');
  const peek = graphicRows(m, 3).map(([k, v]) => `${k} ${v}`).join(' · ');
  return `<details class="panel numbers" data-id="nums"${app.ui.open.has('nums') ? ' open' : ''}>
  <summary><span class="cond">Your numbers</span><small>${esc(peek || 'From the game\'s post-match screens')}</small></summary>
  ${tiles ? `<div class="tiles-sm">${tiles}</div>` : ''}
  ${facts ? `<h3>Match facts</h3><ol class="facts"><li class="fact head"><b>${esc(ha.home)}</b><span></span><b>${esc(ha.away)}</b></li>${facts}</ol>` : ''}
  ${extra ? `<h3>Other numbers</h3><div class="tiles-sm">${extra}</div>` : ''}
  <p class="muted small">As logged from the game's screens. The studio graphics and match reports use them too.</p>
</details>`;
}

// What happened after what you said or did: the incidents, how loud they were, and what the club
// or the disciplinary side did (career simulation, engine/fallout.js).
export function falloutCard(b) {
  const inc = b.incidents || [];
  const notes = b.notices || [];
  if (!inc.length && !notes.length) return '';
  const top = Math.max(0, ...inc.map((x) => x.heat));
  const opp = b.match?.opponent || '';
  const lines = inc.slice(0, 4).map((x) => `<li><span class="heat h${x.heat}">${esc(HEAT_WORDS[x.heat] || '')}</span><span>${esc(incidentLine(x, opp))}</span></li>`).join('');
  const ns = notes.map((n) => `<li class="n-${esc(n.kind)}"><b>${esc(n.title)}</b><span>${esc(n.text)}</span></li>`).join('');
  const f0 = b.fameBefore;
  const f1 = b.fameAfter;
  const moves = [
    ['Controversy', f1.controversy - f0.controversy, (n) => (n * 100).toFixed(0)],
    ['Fans\' mood', f1.sentiment - f0.sentiment, (n) => (n * 100).toFixed(0)],
    ['Reputation', f1.rep - f0.rep, (n) => n.toFixed(1)],
  ].filter(([, d]) => Math.abs(d) >= 0.005).map(([k, d, f]) => `${k} ${signed(d, f)}`).join(' · ');
  const head = top >= 3 ? 'It has blown up' : top >= 2 ? 'People are talking' : notes.length && !inc.length ? 'Off the pitch' : 'The reaction';
  return `<section class="panel fallout h${top}" aria-label="${esc(head)}">
  <div class="fo-head"><h3>${esc(head)}</h3>${chips([SIM])}</div>
  ${lines ? `<ul class="inc">${lines}</ul>` : ''}
  ${ns ? `<ul class="notices">${ns}</ul>` : ''}
  ${moves ? `<p class="muted small">This game, after everything: ${esc(moves)}. Reporters will bring it up for the next two weeks.</p>` : ''}
</section>`;
}

// The simulated market value after this game or this news, with the change it brought (and why,
// when the change is the market settling after a transfer fee rather than this entry itself).
function valueLine(b, app) {
  const vh = app.value?.();
  const p = vh ? valueAt(vh, b.id) : null;
  if (!p) return '';
  return `<p class="delta mv-d">${VALUE_LABEL}: <b>${esc(money(p.value))}</b> (${esc(moneyDelta(p.delta))})${p.settling ? ` · ${esc(p.why)}` : ''}</p>`;
}

// A chant the fans first sang at this game.
const chantHere = (b, app) => chantCard(chantAt(app.chants?.() || [], b.id), { born: true });

const BID_FACT = { interest: 'are reported to be interested. No bid yet.', bid: 'have made a bid.', rejected: 'had a bid turned down.', accepted: 'had a bid accepted. Personal terms come next.' };

function eventView(b, app) {
  const e = b.event;
  const facts = [];
  if (e.type === 'transfer') facts.push(`${e.loan ? 'Loan' : 'Transfer'}: ${b.fromClub?.short || ''} to ${e.to?.name || ''}${e.fee ? `, ${e.fee}` : ''}`);
  if (e.type === 'bid') facts.push(`${e.club?.name || 'A club'} ${BID_FACT[e.status] || BID_FACT.interest}${e.fee ? ` Fee: ${e.fee}.` : ''}`);
  if (e.type === 'injury') facts.push(`Out for about ${e.weeks} week${e.weeks === 1 ? '' : 's'}${e.detail ? ` (${e.detail})` : ''}`);
  if (e.type === 'callup') facts.push(`${e.team === 'u21' ? 'Under-21s' : 'Senior squad'}${e.competition ? `, ${e.competition}` : ''}`);
  if (e.type === 'contract') facts.push(`${e.years}-year contract`);
  if (e.note) facts.push(e.note);
  const all = [
    ...b.episodes.map((x) => ({ ts: x.ts, html: `<div class="card-lite"><b>${esc(x.programName)}</b> ${chips(x.labels)}<p>${esc(x.title)}</p><button class="btn sm" data-act="open-episode" data-id="${esc(x.id)}">Watch the transcript</button></div>` })),
    ...b.articles.map((x) => ({ ts: x.ts, html: articleCard(x, app) })),
    ...b.social.map((x) => ({ ts: x.ts, html: postCard(x, app, { b, fold: true }) })),
  ].sort((a, c) => a.ts - c.ts);
  return `<div class="board ev"><div class="board-meta">${esc(fmtDay(b.date))}</div><div class="board-row"><span class="tm">${esc(bundleTitle(b))}</span></div><div class="board-you">${esc(facts.join(' · '))}</div></div>
  <p class="delta">Fame ${signed(b.delta.fame, (n) => n.toFixed(1))} · now ${Math.round(b.fameAfter.fame)} (${esc(b.fameAfter.stage.name)})</p>
  ${valueLine(b, app)}
  ${wonBanner(b, app)}${badgeRow(b, app)}
  ${falloutCard(b)}
  ${all.length ? `<div class="stack-list">${all.map((x) => x.html).join('')}</div>` : emptyState('Quiet day', 'Nothing in the registry would cover this yet. Coverage widens as you become better known.')}`;
}

export function previewView(app, pv) {
  if (!pv) return emptyState('No games on your calendar', 'Add your next games on the Log screen, under Calendar, to see the build-up.');
  const stories = pv.stories.map((s) => `<li><b>${esc(s.title)}</b></li>`).join('');
  return `<div class="board pre"><div class="board-meta">${esc(fmtDay(pv.fixture.date))}${pv.match.stage ? ` · ${esc(pv.match.stage)}` : ''}</div><div class="board-row"><span class="tm">${esc(pv.vars.matchName)}</span></div><div class="board-you">Not played yet</div></div>
  ${stories ? `<h3>What the build-up is about</h3><ul class="stories plain">${stories}</ul>` : ''}
  ${pv.pre ? `<div class="card-lite"><b>${esc(pv.pre.programName)}</b> ${chips(pv.pre.labels)}<p>${esc(pv.pre.title)}</p><button class="btn sm" data-act="open-preview-episode">Watch the transcript</button></div>` : '<p class="muted">No pre-match studio show covers this fixture for you yet.</p>'}
  ${pv.presser ? interviewCard(pv.presser, app) : ''}
  ${pv.posts.map((p) => postCard(p, app)).join('')}
  <p class="muted small">Predictions made in the preview are recorded for real once you log this match, and the panel comes back to them.</p>
  <div class="actions"><button class="btn" data-act="tab" data-tab="log" data-mode="match" data-from-fixture="${esc(pv.fixture.id)}">Log this match</button><button class="btn ghost" data-act="tab" data-tab="log" data-mode="calendar">Calendar</button></div>`;
}

export function matchdayView(app) {
  const { world, ui } = app;
  if (!world.bundles.length && !nextFixture(app.state)) return emptyState('Nothing logged yet', 'Log a match or an event and its media day appears here.', '<button class="btn" data-act="tab" data-tab="log" data-mode="match">Log a match</button>');
  if (ui.preview) return `${picker(app, null)}<section class="band">${previewView(app, app.previewData())}</section>`;
  const b = world.bundles.find((x) => x.id === ui.bundleId) || world.bundles[world.bundles.length - 1];
  if (!b) return `${picker(app, null)}${emptyState('Pick a game', 'Choose a game above.')}`;
  if (b.kind === 'event') return `${picker(app, b)}<section class="band">${eventView(b, app)}</section>`;
  const pend = b.interviews.filter((i) => i.status === 'pending' || i.status === 'partial').length;
  return `${picker(app, b)}
<section class="band md">
  ${scoreboard(b)}
  <p class="delta">Fame ${signed(b.delta.fame, (n) => n.toFixed(1))} · now ${Math.round(b.fameAfter.fame)} (${esc(b.fameAfter.stage.name)})${pend ? ` · <b>${plural(pend, 'interview')} waiting for you</b>` : ''}</p>
  ${valueLine(b, app)}
  ${wonBanner(b, app)}${badgeRow(b, app)}
  ${chantHere(b, app)}
  ${falloutCard(b)}
  ${numbersCard(b, app)}
  <div class="counts">
    <button class="cnt" data-act="tab" data-tab="shows" data-bundle="${esc(b.id)}"><b>${b.episodes.length}</b> ${b.episodes.length === 1 ? 'show' : 'shows'}</button>
    <button class="cnt" data-act="filter-papers"><b>${b.articles.length}</b> ${b.articles.length === 1 ? 'paper' : 'papers'}</button>
    <button class="cnt" data-act="tab" data-tab="feed" data-bundle="${esc(b.id)}"><b>${b.social.length}</b> ${b.social.length === 1 ? 'post' : 'posts'}</button>
    <button class="cnt" data-act="post-for" data-bundle="${esc(b.id)}"><b>+</b> post as you</button>
  </div>
  <p class="muted small">${b.timeline.set.key === 'generic' ? 'No media rules specific to this competition were verified, so the running order follows general practice.' : `Media rules used: ${esc(b.timeline.set.name)}.`} Tap a row to open it.</p>
  ${rundown(b, app)}
</section>`;
}
