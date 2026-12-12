// Social: one feed per platform, for one game or for the whole career, plus a composer for the
// player's own posts. Real journalists, pundits and presenters never post here.
import { POST_TYPES } from '../../engine/social.js';
import { notifications } from '../../engine/notify.js';
import { esc, PLATFORM_NAMES, shortDate } from '../util.js';
import { postCard, bundleTitle, emptyState, avatar } from './common.js';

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

// Small pictures for notifications that have no person behind them.
const NOTE_ICON = {
  trending: '<path d="M4 17 10 11l4 4 6-7M15 8h5v5"/>',
  likes: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20Z"/>',
  own: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 5-7 8-7s7 2 8 7"/>',
  milestone: '<path d="m12 3 2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7Z"/>',
};

// The player's notifications: answers to their replies, screenshots, mentions, their own posts,
// follower milestones and what is trending (engine/notify.js). Each one opens its post.
function notesPanel(app, sel) {
  const list = notifications(app.state, app.world, { bundleId: sel?.id || null, limit: 80 });
  if (!list.length) return '';
  const n = app.ui.notesLimit || 6;
  const rows = list.slice(0, n).map((x) => {
    const pic = x.who ? avatar(x.who, { sm: true }) : `<span class="av sm nt-ic k-${esc(x.kind)}" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18">${NOTE_ICON[x.kind] || NOTE_ICON.trending}</svg></span>`;
    const body = `${pic}<span class="nt-t"><span>${esc(x.text)}${x.detail ? ` <i>· ${esc(x.detail)}</i>` : ''}</span>${x.quote ? `<small>“${esc(x.quote)}”</small>` : ''}<small class="nt-d">${esc(shortDate(x.date))}${sel ? '' : ` · ${esc(bundleTitle(app.world.bundles.find((b) => b.id === x.bundle)))}`}</small></span>`;
    return `<li class="nt k-${esc(x.kind)}${x.heat >= 2 ? ' hot' : ''}">${x.post ? `<button type="button" class="nt-b" data-act="goto-post" data-bundle="${esc(x.bundle)}" data-post="${esc(x.post)}" data-to="${esc(x.to || '')}">${body}</button>` : `<div class="nt-b">${body}</div>`}</li>`;
  }).join('');
  const open = !app.ui.notesShut;
  return `<details class="panel notes" data-id="notes"${open ? ' open' : ''}>
  <summary><span class="cond">Notifications</span><span class="ncount">${list.length > 79 ? '80+' : list.length}</span></summary>
  <ul class="nlist">${rows}</ul>
  ${list.length > n ? `<button type="button" class="btn ghost sm" data-act="notes-more">Show more (${list.length - n})</button>` : ''}
  <p class="muted small">From the simulated feed: fictional accounts only.</p>
</details>`;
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
  ${notesPanel(app, sel)}
  ${tabs}
  ${shown.length ? shown.map(({ p, b }) => `${sel ? '' : `<p class="muted small ctx">${esc(shortDate(b.date))} · ${esc(bundleTitle(b))}</p>`}${postCard({ ...p, clock: p.clock }, app, { b })}`).join('') : emptyState('Nothing here', 'No posts on this platform for this selection.')}
  ${posts.length > shown.length ? `<button class="btn ghost" data-act="feed-more">Show more (${posts.length - shown.length} left)</button>` : ''}
</section>`;
}
