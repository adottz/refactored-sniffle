// A simulated market value: what the player might be worth, worked out again after every game and
// every piece of news, from the things a real valuation looks at: how well known the player is,
// how highly the football press rate the level, age, position, the club and its league, recent
// form, injuries, controversy, and the fee of a transfer. It is the companion's own estimate, not
// the game's figure and not a real valuation, and every screen that shows it says so.
import { ageAt, roleGroup } from './career.js';
import { REG, findClubByName } from './registry.js';
import { resultPhraseOf } from './phrases.js';
import { cap } from './util.js';

export const VALUE_LABEL = 'Simulated market value';
export const VALUE_NOTE = 'The companion\'s own estimate from your fame, how highly the press rate your level, your age, position, club and form. Not the game\'s figure and not a real valuation.';

// Value for age: young players carry the years ahead of them; past 30 it falls quickly.
const AGE = [[19, 1.45], [20, 1.4], [21, 1.35], [22, 1.3], [23, 1.22], [24, 1.15], [25, 1.08], [26, 1], [27, 0.95], [28, 0.85], [29, 0.75], [30, 0.6], [31, 0.45], [32, 0.33], [33, 0.24], [34, 0.17]];
const ageFactor = (years) => {
  if (years == null) return 1.2;
  for (const [limit, f] of AGE) if (years <= limit) return f;
  return 0.12;
};
const ROLE = { gk: 0.55, def: 0.8, mid: 1, att: 1.1 };
// Friendlies are left out of form.
const FRIENDLY = new Set(['friendly', 'intl-friendly']);
const TIER = { lower: 0.7, mid: 0.85, big: 1, elite: 1.08, giant: 1.15 };
const leagueFactor = (club) => {
  const lg = club?.league ? REG.leagues.get(club.league) : null;
  if (!lg || club.league === 'other') return 0.75;
  return lg.level >= 2 ? 0.6 : 1;
};
// Well known and highly rated is worth a great deal more, up to a ceiling no club pays past. At
// 26, in a top league, at a big club: about €2M for an unknown professional, €8M for a solid one,
// €21M for a good international, €50M for an established star and €105M for a superstar.
const CEILING = 220;
const curve = (q) => {
  const raw = 0.443 * Math.exp(0.0643 * q);
  return CEILING * (1 - Math.exp(-raw / CEILING));
};

// A fee typed as text ("€80M", "£45 million", "35m", "undisclosed"): millions of euros, or null.
// Pounds and dollars are taken at rough rates: a fee only anchors the estimate.
export function feeMillions(fee) {
  const s = String(fee || '').toLowerCase().replace(/,/g, '');
  const m = /(\d+(?:\.\d+)?)\s*(bn|billion|b\b|mn|million|mil|m\b|k\b|thousand)?/.exec(s);
  if (!m) return null;
  let n = Number(m[1]);
  const unit = m[2] || '';
  if (/^(bn|billion|b)$/.test(unit)) n *= 1000;
  else if (/^(k|thousand)$/.test(unit)) n /= 1000;
  else if (!unit && n >= 1000) n /= 1e6;
  if (/£|gbp|pound/.test(s)) n *= 1.17;
  else if (/\$|usd|dollar/.test(s)) n *= 0.92;
  return n >= 0.05 && n <= 400 ? Math.round(n * 10) / 10 : null;
}

// Money as football writes it: €750k, €4.5M, €62M, €180M.
export function money(v) {
  if (v == null || !Number.isFinite(v)) return '–';
  if (v < 1) return `€${Math.max(25, Math.round((v * 1000) / 25) * 25)}k`;
  if (v < 10) return `€${(Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, '')}M`;
  if (v < 100) return `€${Math.round(v)}M`;
  return `€${Math.round(v / 5) * 5}M`;
}
// A change in value, signed, in the same steps.
export function moneyDelta(d) {
  if (d == null || !Number.isFinite(d)) return '–';
  const a = Math.abs(d);
  if (a < 0.025) return '±€0';
  return `${d > 0 ? '+' : '−'}${money(a)}`;
}
// The value as shown: rounded the way money() writes it, so a change is never a rounding ghost.
function shown(v) {
  if (v < 1) return Math.max(0.025, Math.round((v * 1000) / 25) * 25 / 1000);
  if (v < 10) return Math.round(v * 10) / 10;
  if (v < 100) return Math.round(v);
  return Math.round(v / 5) * 5;
}

const short = (name) => findClubByName(name)?.short || name;

// Why the value moved, in a few words, from the game or the news.
function reason(b) {
  if (b.kind === 'match') {
    const m = b.match;
    const opp = `v ${short(m.opponent)}`;
    if (!m.played) return `Unused ${opp}`;
    const g = m.goals.length;
    // A goal on a poor night is not why a value falls: the rating is.
    const low = m.rating != null && m.rating < 6 ? ` but rated ${m.rating.toFixed(1)}` : '';
    if (m.red) return `Sent off ${opp}`;
    if (g >= 3) return `Hat-trick ${opp}`;
    if (g === 2) return `Two goals${low} ${opp}`;
    if (g === 1 && m.assists.length) return `A goal and an assist${low} ${opp}`;
    if (g === 1) return `Scored${low} ${opp}`;
    if (m.assists.length) return `${m.assists.length === 1 ? 'An assist' : `${m.assists.length} assists`}${low} ${opp}`;
    // No goal or assist: the result and the rating.
    return `${cap(resultPhraseOf(m))} ${opp}${m.rating != null ? `, rated ${m.rating.toFixed(1)}` : ''}`;
  }
  const e = b.event;
  switch (e.type) {
    case 'transfer': return `${e.loan ? 'Loan' : 'Move'} to ${e.to?.short || e.to?.name || 'a new club'}${e.fee ? ` (${e.fee})` : ''}`;
    case 'bid': return `Interest from ${e.club?.short || e.club?.name || 'another club'}`;
    case 'callup': return e.team === 'u21' ? 'Under-21 call-up' : 'National team call-up';
    case 'award': return `Won ${e.name}`;
    case 'trophy': return `Won the ${e.name.replace(/^the\s+/i, '')}`;
    case 'injury': return `Injured${e.weeks ? `, about ${e.weeks} week${e.weeks === 1 ? '' : 's'}` : ''}`;
    case 'return': return 'Back from injury';
    case 'contract': return `New ${e.years}-year contract`;
    case 'sponsor': return e.brand ? `Sponsorship deal with ${e.brand}` : 'Sponsorship deal';
    case 'captain': return 'Named captain';
    default: return 'News';
  }
}

const addDays = (d, n) => {
  const t = new Date(`${d}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
};

// The value after every game and news item, in order, with where it started, its peak, and its
// biggest rise and fall.
export function valueHistory(state, world) {
  const role = roleGroup(state.player.position);
  const roleF = ROLE[role] ?? 1;
  const ratings = [];
  let injuredUntil = null;
  let club = state.club;
  let anchor = null; // a transfer fee, and how much it still counts
  let prev = null;
  const at = (fs, date, form) => {
    const q = 0.55 * (fs.rep ?? fs.fame) + 0.45 * fs.fame;
    let v = curve(q) * ageFactor(ageAt(state, date)?.years) * roleF * (TIER[club?.tier] ?? 0.85) * leagueFactor(club) * form;
    if (injuredUntil && date < injuredUntil) v *= 0.85;
    v *= 1 - 0.12 * (fs.controversy || 0);
    return v;
  };
  const firstDate = world.bundles[0]?.date || state.createdAt?.slice?.(0, 10) || '2026-07-01';
  const start = shown(at(world.startFame, firstDate, 1));
  prev = start;
  let prevPlain = start; // the same estimate without a fee's pull
  const points = [];
  for (const b of world.bundles) {
    if (b.kind === 'event') {
      const e = b.event;
      if (e.type === 'transfer') {
        club = e.to || club;
        const fee = e.loan ? null : feeMillions(e.fee);
        anchor = fee ? { v: fee, w: 0.6 } : null;
      }
      if (e.type === 'injury' && e.weeks) injuredUntil = addDays(e.date, e.weeks * 7);
      if (e.type === 'return') injuredUntil = null;
    } else if (b.match.played && b.match.rating != null && !FRIENDLY.has(b.match.comp)) {
      ratings.push(b.match.rating);
    }
    const last = ratings.slice(-5);
    const avg = last.length ? last.reduce((n, r) => n + r, 0) / last.length : null;
    const form = avg == null ? 1 : Math.min(1.2, Math.max(0.82, 1 + (avg - 6.9) * 0.09));
    const plain = at(b.fameAfter, b.date, form);
    let v = plain;
    const pulled = !!anchor;
    if (anchor) {
      v = (1 - anchor.w) * plain + anchor.w * anchor.v;
      anchor.w *= 0.85;
      if (anchor.w < 0.05) anchor = null;
    }
    // A valuation moves in steps, not all at once: part of the change now, the rest later.
    const moved = b.kind === 'event' && b.event.type === 'transfer';
    const value = shown(moved ? v : 0.65 * v + 0.35 * prev);
    const plainNow = moved ? plain : 0.65 * plain + 0.35 * prevPlain;
    const delta = Math.round((value - prev) * 1000) / 1000;
    // After a move with a fee, the fee counts for less with every entry: a change it explains
    // more than the game or the news does is put down to it.
    const settling = !moved && pulled && Math.abs(delta - (plainNow - prevPlain)) > Math.abs(plainNow - prevPlain);
    points.push({ id: b.id, date: b.date, kind: b.kind, value, delta, why: settling ? `Settling after the move to ${club?.short || club?.name || 'a new club'}` : reason(b), settling });
    prev = value;
    prevPlain = plainNow;
  }
  const now = points.length ? points[points.length - 1].value : start;
  const peak = points.reduce((p, x) => (!p || x.value > p.value ? x : p), null);
  const real = points.filter((x) => !x.settling);
  const up = real.reduce((p, x) => (x.delta > 0 && (!p || x.delta > p.delta) ? x : p), null);
  const down = real.reduce((p, x) => (x.delta < 0 && (!p || x.delta < p.delta) ? x : p), null);
  return { start, now, peak, up, down, points };
}

// The value over a stretch of entries (a season, or the whole career when keep takes them all):
// where it stood before the first of them, after the last, its peak, and the biggest rise and fall.
// A change put down to settling after a transfer fee is neither.
export function valueSpan(vh, keep = () => true) {
  const pts = vh.points.filter(keep);
  if (!pts.length) return null;
  const from = pts[0] === vh.points[0] ? vh.start : shown(pts[0].value - pts[0].delta);
  const to = pts[pts.length - 1].value;
  const peak = pts.reduce((p, x) => (x.value > p.value ? x : p));
  const real = pts.filter((x) => !x.settling);
  const up = real.reduce((p, x) => (x.delta > 0 && (!p || x.delta > p.delta) ? x : p), null);
  const down = real.reduce((p, x) => (x.delta < 0 && (!p || x.delta < p.delta) ? x : p), null);
  return { points: pts, from, to, change: to - from, peak, up, down };
}

// The value at one entry (a game or a piece of news), with the change it brought.
export function valueAt(vh, bundleId) {
  const i = vh.points.findIndex((x) => x.id === bundleId);
  if (i < 0) return null;
  return { ...vh.points[i], before: i ? vh.points[i - 1].value : vh.start };
}
