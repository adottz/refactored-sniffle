// Words shared by the engine, the career's saved shape and the screens, with no imports, so the
// career module can check saved replies without pulling in the rest of the engine.

// What an answer or a reply in the player's own words is about.
export const TOPICS = ['game', 'self', 'team', 'coach', 'teammates', 'referee', 'opponent', 'rival', 'fans', 'club', 'transfer', 'media', 'pundits', 'silly', 'other'];
// How much noise it makes: 0 nothing to see, 1 lively, 2 controversial, 3 explosive.
export const HEAT_WORDS = ['Calm', 'Lively', 'Controversial', 'Explosive'];

// How a reply on social media comes across, calm to explosive.
export const REPLY_TONES = ['kind', 'calm', 'banter', 'confident', 'defensive', 'rude', 'abusive'];
export const REPLY_TONE_WORDS = { kind: 'Kind', calm: 'Calm', banter: 'Banter', confident: 'Confident', defensive: 'Defensive', rude: 'Rude', abusive: 'Abusive' };
export const REPLY_MAX = 280;

// A reply as the career keeps it: whatever was typed, within bounds; null when it is not one.
export function normalizeReply(r) {
  if (!r || typeof r !== 'object' || !r.id || !r.ref || !r.post) return null;
  const s = (x, n) => String(x ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
  const out = {
    id: s(r.id, 80), ref: s(r.ref, 80), post: s(r.post, 200), to: r.to ? s(r.to, 220) : null,
    toUser: s(r.toUser, 80), toText: s(r.toText, 240), text: s(r.text, REPLY_MAX), at: s(r.at, 40), platform: s(r.platform, 20) || 'x',
    tone: REPLY_TONES.includes(r.tone) ? r.tone : 'calm', heat: Math.max(0, Math.min(3, Math.round(Number(r.heat) || 0))),
    topic: TOPICS.includes(r.topic) ? r.topic : 'other', funny: !!r.funny, apology: !!r.apology,
    quote: s(r.quote, REPLY_MAX), by: r.by === 'claude' ? 'claude' : 'quick',
  };
  if (typeof r.back === 'string' && r.back.trim()) out.back = s(r.back, 160);
  if (Array.isArray(r.fans)) out.fans = r.fans.filter((x) => typeof x === 'string' && x.trim()).slice(0, 4).map((x) => s(x, 160));
  if (r.deleted) out.deleted = true;
  return out;
}
