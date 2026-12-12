// The media registry: every real person, outlet and programme the companion can use, with what
// it may use them for, when each fact was last checked and where it came from.
import { REG, source } from '../../engine/registry.js';
import { FACT } from '../../engine/labels.js';
import { esc, chips, sourceLinks, fmtDate, fmtKnown } from '../util.js';
import { bundleTitle } from './common.js';

const TABS = [['now', 'Covering you'], ['people', 'People'], ['outlets', 'Outlets'], ['programmes', 'Programmes'], ['sources', 'Sources']];
const LANG = { en: 'English', es: 'Spanish', de: 'German', fr: 'French', it: 'Italian', pt: 'Portuguese', nl: 'Dutch', ar: 'Arabic' };
const langs = (xs) => (xs || []).map((x) => LANG[x] || x).join(', ');
const STATUS = { current: 'current role', occasional: 'occasional' };
const OTYPE = { broadcaster: 'Broadcaster', platform: 'Streaming platform', digital: 'Digital outlet', newspaper: 'Newspaper', radio: 'Radio', 'club-media': 'Club media', magazine: 'Magazine', official: 'Official body', independent: 'Independent' };
const CAT = { presenter: 'Presenter', analyst: 'Pundit', commentator: 'Commentator', broadcast_reporter: 'Broadcast reporter', club_reporter: 'Club reporter', columnist: 'Columnist', correspondent: 'Correspondent', transfer_reporter: 'Transfer reporter' };
const REL = { presenter: 'Presenter', staff_reporter: 'Staff reporter', specialist_transfer: 'Transfer specialist', opinion: 'Opinion and analysis', aggregator: 'Aggregator', fan_media: 'Fan media', official: 'Official' };

const match = (q, ...xs) => !q || xs.join(' ').toLowerCase().includes(q);

function uses(p) {
  const s = p.sim || {};
  const list = [s.broadcast && 'simulated TV and radio panels', s.interviewer && 'asking questions in simulated interviews', s.byline && 'bylines on simulated articles'].filter(Boolean);
  return list.length ? `Can appear in: ${list.join('; ')}. Never on social media.` : 'Registry only: the current role could not be confirmed, so the companion never puts this person in a simulation.';
}

function personCard(p) {
  const orgName = (id) => REG.outlets.get(id)?.name || id;
  // Programme names only where the role title does not already say them.
  const progs = (r) => (r.programs || []).map((x) => REG.programs.get(x)?.name || x).filter((n) => !r.title.includes(n.replace(/ \(.*\)$/, '')));
  const roles = p.roles.map((r) => `<li><b>${esc(r.title)}</b> · ${esc(orgName(r.org))}${progs(r).length ? ` (${esc(progs(r).join(', '))})` : ''}<br><span class="muted small">${esc(STATUS[r.status] || r.status)}${r.lastConfirmed ? `, confirmed ${esc(fmtKnown(r.lastConfirmed))}` : ''}</span>${r.note ? `<br><span class="muted small">${esc(r.note)}</span>` : ''}</li>`).join('');
  const covers = [...(p.covers?.competitions || []).map((c) => REG.competitions.get(c)?.short || c), ...(p.covers?.clubs || []).map((c) => REG.clubs.get(c)?.short || c), ...(p.covers?.leagues || []).map((l) => REG.leagues.get(l)?.name || l)];
  return `<article class="reg">
  <header><h3>${esc(p.name)}</h3>${p.formerly ? `<span class="muted small">formerly ${esc(p.formerly)}</span>` : ''}${chips([FACT])}</header>
  <p class="muted">${esc([CAT[p.category] || p.category, REL[p.reliability] && REL[p.reliability] !== CAT[p.category] ? REL[p.reliability] : '', p.country, langs(p.languages)].filter(Boolean).join(' · '))}</p>
  <ul class="roles">${roles}</ul>
  ${covers.length ? `<p><b>Covers:</b> ${esc(covers.join(', '))}</p>` : ''}
  ${p.specialties?.length ? `<p><b>Known for:</b> ${esc(p.specialties.join(', '))}</p>` : ''}
  <p><b>Social:</b> ${p.social?.length ? esc(p.social.map((s) => `${s.platform} ${s.handle}`).join(', ')) : 'no verified handle listed'}</p>
  <p class="uses">${esc(uses(p))}</p>
  <details><summary>Background and sources</summary><p>${esc(p.background || '')}</p>${sourceLinks(p.sources, source)}</details>
</article>`;
}

function outletCard(o) {
  return `<article class="reg"><header><h3>${esc(o.name)}</h3>${chips([FACT])}</header>
  <p class="muted">${esc([OTYPE[o.type || o.kind] || o.type || o.kind, o.country || 'International', LANG[o.language] || o.language, o.reliability ? REL[o.reliability] || o.reliability : ''].filter(Boolean).join(' · '))}</p>
  ${o.notes ? `<p>${esc(o.notes)}</p>` : ''}
  <details><summary>Sources</summary>${sourceLinks(o.sources, source) || '<p class="muted small">No source listed.</p>'}</details></article>`;
}

function programCard(g) {
  const names = (ids) => (ids || []).map((id) => REG.people.get(id)?.name || id).join(', ');
  return `<article class="reg"><header><h3>${esc(g.name)}</h3>${chips([FACT])}</header>
  <p class="muted">${esc(REG.outlets.get(g.network)?.name || g.network || '')} · ${esc(g.status || '')}${g.audience ? ` · ${esc(g.audience)}` : ''}</p>
  ${g.format ? `<p>${esc(g.format)}</p>` : ''}
  ${g.host?.length ? `<p><b>Host:</b> ${esc(names(g.host))}</p>` : ''}
  ${g.regulars?.length ? `<p><b>Regulars:</b> ${esc(names(g.regulars))}</p>` : ''}
  ${g.occasional?.length ? `<p><b>Occasional:</b> ${esc(names(g.occasional))}</p>` : ''}
  ${g.reporters?.length ? `<p><b>Reporters:</b> ${esc(names(g.reporters))}</p>` : ''}
  ${g.status !== 'current' ? '<p class="uses">Not on air in its listed form, so it is never simulated; listed for reference.</p>' : ''}
  ${g.panelNote ? `<p class="muted small">${esc(g.panelNote)}</p>` : ''}${g.windowsOnly ? '<p class="muted small">Runs during transfer windows only.</p>' : ''}
  <details><summary>Sources</summary>${sourceLinks(g.sources, source) || '<p class="muted small">No source listed.</p>'}</details></article>`;
}

// Who covers the career now: the reasons, who actually covered the last game, and the outlets,
// shows and writers that follow the player at this level.
function coveringYou(app) {
  const eco = app.world.ecosystem;
  const names = (ids, map) => ids.map((id) => map.get(id)?.name).filter(Boolean);
  const last = app.world.bundles.filter((b) => b.kind === 'match').pop();
  let lastHtml = '';
  if (last) {
    const shows = [...new Set(last.episodes.map((e) => e.programName))];
    const papers = [...new Set(last.articles.map((a) => a.outletName || REG.outlets.get(a.outlet)?.name).filter(Boolean))];
    const askers = [...new Set(last.interviews.map((i) => (i.interviewer ? REG.people.get(i.interviewer)?.name : null)).filter(Boolean))];
    const rows = [shows.length && `<li><b>Shows:</b> ${esc(shows.join(', '))}</li>`, papers.length && `<li><b>Papers and sites:</b> ${esc(papers.join(', '))}</li>`, askers.length && `<li><b>Asked you questions:</b> ${esc(askers.join(', '))}</li>`].filter(Boolean).join('');
    lastHtml = `<h3>Your last game</h3><p class="muted small">${esc(bundleTitle(last))}, ${esc(fmtDate(last.date))}</p>${rows ? `<ul class="plain">${rows}</ul>` : '<p class="muted">No named outlet or show covered it.</p>'}`;
  }
  const people = eco.people || {};
  const followers = [...new Set([...(people.reporters || []), ...(people.writers || [])])].map((id) => REG.people.get(id)).filter(Boolean);
  const transfer = names(people.transfer || [], REG.people);
  const outlets = names(eco.outlets || [], REG.outlets);
  const progs = names(eco.programs || [], REG.programs);
  return `<div class="panel"><h3>Why these media follow you now</h3><ul class="reasons">${(eco.reasons || []).map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
    <p class="muted small">Coverage widens with fame: club media first, then the league's national media, then international outlets and the big studio shows. Champions League nights add CBS Sports (UCL Today, The Golazo Show) and the main rights holder in your club's country.</p></div>
    ${lastHtml}
    <h3>Outlets that follow you</h3><p>${esc(outlets.join(', ') || 'None yet')}</p>
    <h3>Shows</h3><p>${esc(progs.join(', ') || 'None regularly yet; Champions League nights and big games still bring studio coverage.')}</p>
    ${transfer.length ? `<h3>Transfer reporters</h3><p>${esc(transfer.join(', '))}</p><p class="muted small">They appear only when you log transfer news (a bid or a move), and only report what you logged.</p>` : ''}
    ${followers.length ? `<h3>Reporters and writers who may cover you</h3>${followers.map(personCard).join('')}` : '<p class="muted">No individual reporter in the registry covers you yet.</p>'}`;
}

export function mediaView(app) {
  const tab = TABS.some(([k]) => k === app.ui.mediaTab) ? app.ui.mediaTab : 'now';
  const q = (app.ui.mediaQuery || '').trim().toLowerCase();
  let body = '';
  if (tab === 'people') {
    const list = [...REG.people.values()].filter((p) => match(q, p.name, p.formerly || '', p.category, p.roles.map((r) => `${r.title} ${REG.outlets.get(r.org)?.name || r.org}`).join(' ')));
    body = list.map(personCard).join('') || '<p class="muted">No one matches.</p>';
  } else if (tab === 'outlets') {
    body = [...REG.outlets.values()].filter((o) => match(q, o.name, o.country || '', o.notes || '')).map(outletCard).join('');
  } else if (tab === 'programmes') {
    body = [...REG.programs.values()].filter((g) => match(q, g.name, g.format || '')).map(programCard).join('');
  } else if (tab === 'sources') {
    const list = [...REG.sources.values()].filter((s) => match(q, s.title, s.publisher || '', s.kind || ''));
    body = `<p class="muted">${esc(REG.meta?.methodNote || '')}</p><div class="scroll"><table class="srctab"><thead><tr><th>Source</th><th>Publisher</th><th>Date</th><th>Kind</th></tr></thead><tbody>${list.map((s) => `<tr><td>${/^https:\/\//.test(s.url || '') ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>` : esc(s.title)}${s.single ? ' <span class="muted small">(one source)</span>' : ''}</td><td>${esc(s.publisher || '')}</td><td class="nw">${esc(s.published ? fmtKnown(s.published) : '')}</td><td>${esc(s.kind || '')}</td></tr>`).join('')}</tbody></table></div>`;
  } else {
    body = coveringYou(app);
  }
  return `<section class="band narrow">
  <h1 class="page">Media registry</h1>
  <p class="muted">Real people, outlets and programmes, checked on ${esc(REG.meta?.peopleVerified ? fmtDate(REG.meta.peopleVerified) : 'the date shown on each entry')}. Roles are listed only where a source confirms them; where a fact could not be confirmed it is left out or marked, never guessed.</p>
  <nav class="chipsrow scroll" aria-label="Registry section">${TABS.map(([k, l]) => `<button class="chip${tab === k ? ' on' : ''}" data-act="media-tab" data-tab="${k}" aria-pressed="${tab === k}">${l}</button>`).join('')}</nav>
  ${tab !== 'now' ? `<input type="search" id="media-q" class="search" placeholder="Search ${esc(tab)}" value="${esc(app.ui.mediaQuery || '')}" aria-label="Search the registry">` : ''}
  <div class="reglist">${body}</div>
</section>`;
}
