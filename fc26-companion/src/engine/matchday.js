// The matchday media timeline: the competition's own procedures (UEFA, Premier League,
// LaLiga, or a general set) with everything the companion generated placed where it would
// happen. Live commentary narrates only what the owner logged: no invented match events.
import { REG, canAppear } from './registry.js';
import { compInfo, result, roleGroup, wentToExtraTime } from './career.js';
import { SIM } from './labels.js';
import { typePhrase, minuteText, homeAway } from './phrases.js';

export function procedureSet(m, eco) {
  const ci = compInfo(m);
  if (ci.isUCL) return { key: 'ucl', ...REG.procedures.sets.ucl };
  if (!ci.isEuro && !ci.isIntl && eco.league.id === 'pl') return { key: 'pl', ...REG.procedures.sets.pl };
  if (!ci.isEuro && !ci.isIntl && eco.league.id === 'laliga') return { key: 'laliga', ...REG.procedures.sets.laliga };
  return { key: 'generic', ...REG.procedures.sets.generic };
}

export function liveCommentary(ctx) {
  const { m, v, club } = ctx;
  if (!m.played && !m.score) return null;
  const ha = homeAway(m, club.short);
  const commentator = m.broadcaster === 'amazon-prime' && canAppear('jon-champion', 'broadcast') ? 'jon-champion' : null;
  const lines = [];
  const push = (at, text, kind) => lines.push({ at, text, kind });
  push(0, `Kick-off: ${ha.home} v ${ha.away}.`, 'ko');
  if (m.played && !m.started) {
    const on = Math.max(1, 90 - m.minutes);
    push(on, `${v.surname} comes on.`, 'sub');
  }
  for (const g of m.goals) {
    const at = g.min ?? null;
    push(at, `GOAL. ${v.surname}${g.min != null ? `, ${minuteText(g, wentToExtraTime(m))}` : ''}: ${typePhrase(g.type)}${g.assist ? `, set up by ${g.assist}` : ''}.`, 'goal');
  }
  for (const a of m.assists) push(a.min ?? null, `${v.surname} with the assist${a.scorer ? ` for ${a.scorer}` : ''}.`, 'assist');
  if (m.yellow) push(null, `Yellow card for ${v.surname}${m.yellow > 1 ? ' (second yellow)' : ''}.`, 'card');
  if (m.red) push(m.redMin ?? null, `Red card. ${v.surname} is sent off.`, 'card');
  if (m.penMissed) push(null, `${v.surname} misses a penalty.`, 'miss');
  if (m.ht) push(46, `Half-time: ${ha.home} ${m.home ? m.ht[0] : m.ht[1]}-${m.home ? m.ht[1] : m.ht[0]} ${ha.away}.`, 'ht');
  if (m.played && m.started && m.minutes < 88 && !m.red) push(m.minutes, `${v.surname} ${(m.moments || []).includes('injury') ? 'goes off injured' : 'is substituted'} after ${m.minutes} minutes.`, 'sub');
  push(95, `Full-time: ${ha.home} ${ha.hs}-${ha.as} ${ha.away}${ha.pens ? ` (${ha.pens[0]}-${ha.pens[1]} on penalties)` : ''}.`, 'ft');
  const timed = lines.filter((l) => l.at != null).sort((a, b) => a.at - b.at);
  const untimed = lines.filter((l) => l.at == null);
  return {
    id: `${ctx.bundleId}:commentary`,
    commentator,
    commentatorLabel: commentator ? null : 'Commentary (simulated; no commentator named)',
    note: 'Narrates only what you logged. Other goals and incidents in this match are not described, because the companion does not know them.',
    labels: [SIM],
    lines: [...timed, ...untimed.map((l) => ({ ...l, untimed: true }))],
  };
}

const PHASE_ORDER = { before: 0, during: 1, after: 2, next: 3, event: 4 };

export function clockLabel(phase, at, rel) {
  if (phase === 'before') {
    if (at <= -2880) return 'Two days before';
    if (at <= -1440) return 'Day before';
    if (at <= -120) return `${Math.round(-at / 60)} hours before`;
    return `${-at} min before kick-off`;
  }
  if (phase === 'during') return at === 0 ? 'Kick-off' : at > 90 ? '90+' : `${at}'`;
  if (phase === 'after') return at >= 120 ? `${Math.round(at / 60)}h after full-time` : `${at} min after full-time`;
  if (phase === 'next') {
    if (at >= 2880) return 'Two days later';
    if (at >= 1440) return 'Day after';
    return 'Next morning';
  }
  return '';
}

export function buildTimeline(ctx, parts) {
  const { m, eco } = ctx;
  const set = procedureSet(m, eco);
  const items = [];
  for (const st of set.steps) {
    items.push({
      id: `${ctx.bundleId}:p:${st.id}`, phase: st.phase, at: st.at, rel: st.rel, kind: 'procedure', title: st.title, detail: st.detail,
      basis: st.basis, sources: st.sources,
    });
  }
  for (const ep of parts.episodes) items.push({ id: `${ep.id}:t`, phase: ep.phase === 'event' ? 'after' : ep.phase, at: ep.at, rel: ep.rel, kind: 'broadcast', title: ep.title, ref: ep.id, labels: ep.labels });
  for (const iv of parts.interviews) items.push({ id: `${iv.id}:t`, phase: iv.phase, at: iv.at, rel: iv.rel, kind: 'interview', title: iv.title, ref: iv.id, status: iv.status, labels: iv.labels });
  for (const a of parts.articles) items.push({ id: `${a.id}:t`, phase: a.phase === 'event' ? 'next' : a.phase, at: a.at, rel: a.rel, kind: 'article', title: `${a.outletName}: ${a.headline}`, ref: a.id, labels: a.labels });
  // Key posts: the line-up, the big threads and memes, anything viral or a rumour, and a fan's
  // screenshot of the player's reply.
  const keySocial = parts.social.filter((s) => ['club-xi', 'itk', 'ucl-potm', 'reddit-mt', 'reddit-pmt', 'tt-trend', 'meme-x', 'nation'].some((k) => s.id.endsWith(`:s:${k}`)) || s.viral || s.rumor || s.id.includes(':r:'));
  for (const s of keySocial) items.push({ id: `${s.id}:t`, phase: s.phase, at: s.at, rel: s.rel, kind: 'social', title: socialTitle(s), ref: s.id, labels: s.labels });
  if (parts.commentary) {
    for (const l of parts.commentary.lines.filter((x) => x.kind === 'goal' || x.kind === 'card' || x.kind === 'assist')) {
      items.push({ id: `${ctx.bundleId}:c:${l.kind}:${l.at ?? 'u'}:${items.length}`, phase: 'during', at: l.at ?? 60, kind: 'live', title: l.text, untimed: !!l.untimed, labels: [SIM] });
    }
  }
  items.sort((a, b) => PHASE_ORDER[a.phase] - PHASE_ORDER[b.phase] || (a.at ?? 0) - (b.at ?? 0));
  for (const it of items) it.clock = clockLabel(it.phase, it.at ?? 0, it.rel);
  return { set: { key: set.key, name: set.name, sources: set.sources }, items };
}

// A long post shortened at a word, with one ellipsis character.
function clip(t, n = 90) {
  if (t.length <= n) return t;
  const cut = t.slice(0, n - 1);
  const at = cut.lastIndexOf(' ');
  return `${(at > n * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,.;:([-]+$/, '')}…`;
}

function socialTitle(s) {
  const plat = { x: 'X', instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', reddit: 'Reddit' }[s.platform];
  const who = s.account?.name || '';
  return `${plat} · ${who}: ${clip(s.title || s.text || '')}`;
}
