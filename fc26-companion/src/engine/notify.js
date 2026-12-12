// The player's notifications, as the platforms would show them: fans answering the player's
// replies, a fan sharing a screenshot of one, fictional accounts mentioning the player, how the
// player's own posts did, follower milestones, and what is trending about the player. Everything
// comes from the simulated feed: only fictional accounts appear (never a real person, and not the
// official club or competition accounts), and every line points at a post the feed shows.
import { threadOf } from './threads.js';
import { mediaName } from './career.js';

const MILESTONES = [1e3, 2.5e3, 5e3, 1e4, 2.5e4, 5e4, 1e5, 2.5e5, 5e5, 1e6, 2.5e6, 5e6, 1e7, 2.5e7, 5e7, 1e8];
const PLATFORM_WORDS = { x: 'X', instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', reddit: 'Reddit' };
const round = (n) => (n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${+(n / 1e3).toFixed(1)}k` : String(n));
const clip = (t, n = 90) => {
  const s = String(t || '').replace(/\s+/g, ' ').trim();
  if (s.length <= n) return s;
  const cut = s.lastIndexOf(' ', n - 1);
  return `${s.slice(0, cut > 20 ? cut : n - 1)}…`;
};
const flat = (list) => list.flatMap((c) => [c, ...flat(c.replies || [])]);
const voiced = (a) => !!a && a.fictional && !a.player && !a.official && a.kind !== 'community';

// One game's or one piece of news's notifications, loudest first.
function bundleNotes(state, b) {
  const out = [];
  const add = (n) => out.push({ bundle: b.id, date: b.date, ...n });
  const surname = b.vars?.surname || mediaName(state);
  const mine = (state.replies || []).filter((r) => r.ref === b.id);

  // What is trending: the story the player's words started, or a night that went viral.
  for (const t of b.trending || []) add({ kind: 'trending', heat: t.heat, text: `Trending in football: ${t.tag}`, detail: `${round(t.posts)} posts`, post: b.social.find((p) => p.id.endsWith(':f:relay'))?.id || null });
  if (!(b.trending || []).length) {
    const viral = b.social.filter((p) => p.viral && !p.account?.player);
    const m = b.match;
    const big = m && m.played && (m.goals.length >= 3 || m.goals.length + m.assists.length >= 4);
    if (viral.length || big) {
      const posts = viral.reduce((n, p) => n + (p.metrics?.reposts || 0) * 3 + (p.metrics?.replies || 0), 0) + (big ? (b.fameAfter?.followers?.x || 0) * 0.08 : 0);
      const lead = viral[0] || b.social.find((p) => /:s:(agg-ft|stats-ft)$/.test(p.id)) || null;
      add({ kind: 'trending', heat: 0, text: `Trending in football: ${surname}`, detail: `${round(Math.max(1200, Math.round(posts)))} posts`, post: lead?.id || null });
    }
  }

  // The player's replies: who answered, how many joined in, the likes, and any screenshot.
  const byPost = new Map();
  for (const r of mine) {
    if (!byPost.has(r.post)) byPost.set(r.post, []);
    byPost.get(r.post).push(r);
  }
  for (const [postId, rs] of byPost) {
    const p = b.social.find((x) => x.id === postId);
    if (!p) continue;
    const all = flat(threadOf(state, b, p, rs).comments);
    for (const r of rs) {
      const me = all.find((x) => x.id === r.id);
      const answers = all.filter((x) => x.id.startsWith(`${r.id}~`));
      const back = answers.find((x) => x.back);
      const fans = answers.filter((x) => !x.back);
      const where = r.deleted ? 'your deleted reply' : 'your reply';
      if (back) add({ kind: 'answer', who: back.user, text: `${back.user} replied to ${where}`, quote: clip(back.text), post: postId, to: back.id });
      if (fans.length) add({ kind: 'replies', who: fans[0].user, text: `${fans[0].user}${fans.length > 1 ? ` and ${fans.length - 1} ${fans.length === 2 ? 'other' : 'others'}` : ''} replied to ${where}`, quote: clip(fans[0].text), post: postId, to: fans[0].id });
      if (me?.likes && !r.deleted) add({ kind: 'likes', text: `${round(me.likes)} ${me.likes === 1 ? 'like' : 'likes'} on your reply`, quote: clip(r.text), post: postId, to: r.id });
      const shot = b.social.find((x) => x.id === `${b.id}:r:${r.id}`);
      if (shot) add({ kind: 'shot', who: shot.account.name, heat: r.heat, text: `${shot.account.name} posted a screenshot of ${where}`, quote: clip(shot.text), post: shot.id });
    }
  }

  // The player's own posts.
  for (const p of b.social.filter((x) => x.account?.player)) {
    const likes = p.metrics?.likes || 0;
    const gain = p.followerGain || 0;
    add({ kind: 'own', text: `Your ${PLATFORM_WORDS[p.platform] || ''} post: ${round(likes)} likes${gain ? `, ${gain > 0 ? '+' : ''}${round(gain)} followers` : ''}`, quote: clip(p.text || p.title), post: p.id });
  }

  // Mentions: the two biggest posts about the player from fictional accounts with a voice.
  const low = surname.toLowerCase();
  const mentions = b.social
    .filter((p) => voiced(p.account) && p.id.includes(':s:') && String(p.text || '').toLowerCase().includes(low))
    .sort((x, y) => (y.metrics?.likes || 0) - (x.metrics?.likes || 0))
    .slice(0, 2);
  for (const p of mentions) add({ kind: 'mention', who: p.account.name, text: `${p.account.name} mentioned you`, quote: clip(p.text), post: p.id });

  // Follower milestones and gains on each platform.
  const f0 = b.fameBefore?.followers || {};
  const f1 = b.fameAfter?.followers || {};
  for (const k of ['instagram', 'x', 'tiktok']) {
    const before = f0[k] || 0;
    const after = f1[k] || 0;
    const passed = MILESTONES.filter((n) => before < n && after >= n).pop();
    if (passed) add({ kind: 'milestone', text: `You passed ${round(passed)} followers on ${PLATFORM_WORDS[k]}`, detail: `${round(after)} now`, post: null });
  }
  return out;
}

const ORDER = { trending: 0, answer: 1, shot: 2, replies: 3, likes: 4, mention: 5, own: 6, milestone: 7 };

// The newest bundles first; within one, the loudest first. opts: { bundleId, limit }.
export function notifications(state, world, { bundleId = null, limit = 40 } = {}) {
  const bundles = (bundleId ? world.bundles.filter((b) => b.id === bundleId) : world.bundles).slice().reverse();
  const out = [];
  for (const b of bundles) {
    const notes = bundleNotes(state, b).sort((x, y) => ORDER[x.kind] - ORDER[y.kind]);
    out.push(...notes.map((n, i) => ({ id: `${b.id}:n:${n.kind}:${i}`, ...n })));
    if (out.length >= limit) break;
  }
  return out.slice(0, limit);
}
