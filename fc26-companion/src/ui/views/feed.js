// Social: one feed per platform, for one game or for the whole career, plus a composer for the
// player's own posts. Real journalists, pundits and presenters never post here.
import { POST_TYPES } from '../../engine/social.js';
import { esc, PLATFORM_NAMES, shortDate } from '../util.js';
import { postCard, bundleTitle, emptyState } from './common.js';

const PLATFORMS = ['all', 'x', 'instagram', 'tiktok', 'youtube', 'reddit'];

function composer(app) {
  const d = app.drafts.post || {};
  const refs = app.world.bundles.slice().reverse();
  if (!refs.length) return '';
  const ref = d.ref || app.ui.feedBundle || refs[0].id;
  const type = POST_TYPES[d.type] ? d.type : 'carousel';
  const t = POST_TYPES[type];
  const platform = t.platforms.includes(d.platform) ? d.platform : t.platforms[0];
  return `<details class="panel compose"${app.ui.composeOpen ? ' open' : ''} id="compose"><summary>Post as ${esc(app.state.player.name)}</summary>
  <form id="f-post" class="form">
    <label for="post-ref">About</label>
    <select id="post-ref" name="ref">${refs.map((b) => `<option value="${esc(b.id)}"${b.id === ref ? ' selected' : ''}>${esc(shortDate(b.date))}: ${esc(bundleTitle(b))}</option>`).join('')}</select>
    <label for="post-type">Kind of post</label>
    <select id="post-type" name="type" data-act-change="post-type">${Object.entries(POST_TYPES).map(([k, v]) => `<option value="${k}"${k === type ? ' selected' : ''}>${esc(v.label)}</option>`).join('')}</select>
    <label for="post-platform">Platform</label>
    <select id="post-platform" name="platform">${t.platforms.map((p) => `<option value="${p}"${p === platform ? ' selected' : ''}>${PLATFORM_NAMES[p]}</option>`).join('')}</select>
    <label for="post-caption">Caption</label>
    <textarea id="post-caption" name="caption" rows="2" maxlength="220" placeholder="${esc(t.suggest[0])}">${esc(d.caption || '')}</textarea>
    <div class="suggest">${t.suggest.map((s) => `<button type="button" class="chip" data-act="caption" data-text="${esc(s)}">${esc(s)}</button>`).join('')}</div>
    <p class="muted small">Posting the same day more than once reaches fewer people. Celebrating after a defeat, or answering critics, can turn fans against you; most posts never go viral.</p>
    <button class="btn" type="submit">Post</button>
  </form></details>`;
}

export function feedView(app) {
  const { world, ui } = app;
  if (!world.bundles.length) return emptyState('No posts yet', 'Log a match and the reaction appears here.');
  const plat = PLATFORMS.includes(ui.feedPlatform) ? ui.feedPlatform : 'all';
  const sel = ui.feedBundle === 'all' ? null : world.bundles.find((b) => b.id === ui.feedBundle) || world.bundles[world.bundles.length - 1];
  const posts = (sel ? sel.social.map((p) => ({ p, b: sel })) : world.bundles.flatMap((b) => b.social.map((p) => ({ p, b }))))
    .filter(({ p }) => plat === 'all' || p.platform === plat)
    .sort((a, c) => (sel ? a.p.ts - c.p.ts : c.p.ts - a.p.ts));
  const counts = Object.fromEntries(PLATFORMS.map((k) => [k, (sel ? sel.social : world.bundles.flatMap((b) => b.social)).filter((p) => k === 'all' || p.platform === k).length]));
  const tabs = `<nav class="chipsrow scroll" aria-label="Platform">${PLATFORMS.filter((k) => k === 'all' || k === plat || counts[k]).map((k) => `<button class="chip${plat === k ? ' on' : ''}" data-act="feed-plat" data-plat="${k}">${k === 'all' ? 'All' : PLATFORM_NAMES[k]} <span>${counts[k]}</span></button>`).join('')}</nav>`;
  const which = `<label class="inline" for="feed-bundle">Showing</label> <select id="feed-bundle" data-act-change="feed-bundle"><option value="all"${!sel ? ' selected' : ''}>Whole career, newest first</option>${world.bundles.slice().reverse().map((b) => `<option value="${esc(b.id)}"${sel?.id === b.id ? ' selected' : ''}>${esc(shortDate(b.date))}: ${esc(bundleTitle(b))}</option>`).join('')}</select>`;
  const shown = posts.slice(0, ui.feedLimit || 60);
  return `<section class="band narrow">
  <h1 class="page">Feed</h1>
  <p class="muted">Club and competition accounts post only plain updates, labelled as simulated. Everyone else here is a fictional account, shown without an @handle so it can't be mistaken for a real one.</p>
  ${composer(app)}
  <div class="feedbar">${which}</div>
  ${tabs}
  ${shown.length ? shown.map(({ p, b }) => `${sel ? '' : `<p class="muted small ctx">${esc(shortDate(b.date))} · ${esc(bundleTitle(b))}</p>`}${postCard({ ...p, clock: p.clock }, app)}`).join('') : emptyState('Nothing here', 'No posts on this platform for this selection.')}
  ${posts.length > shown.length ? `<button class="btn ghost" data-act="feed-more">Show more (${posts.length - shown.length} left)</button>` : ''}
</section>`;
}
