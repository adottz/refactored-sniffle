// Fame model. Two reputations and a mood:
//   fame  (0-100): how widely the player is known; drives followers and which media pay attention.
//   rep   (0-100): what the football press and pundits think of the level; tracks recent form.
//   sentiment (-1..1): how fans feel right now.
// Virality is separate from football: a meme of a miss can travel further than a good game.
// Parameters and their basis ('anchored' to real benchmarks, or 'model') live in registry/fame.json.
import { REG } from './registry.js';
import { clamp, round } from './util.js';
import { compInfo, opponentTier, result, roleGroup, isCleanSheet, START_STATUS } from './career.js';

const F = REG.fame;
const TIER_RANK = { lower: 0, mid: 1, big: 2, elite: 3, giant: 4 };

export function stageOf(fame) {
  const s = [...F.stages].reverse().find((x) => fame >= x.min) || F.stages[0];
  return s;
}

export function followerTarget(fame) {
  return 10 ** (F.followerCurve.base + F.followerCurve.slope * fame);
}

export function engagementRate(followers) {
  for (const [limit, rate] of F.engagement.bands) if (followers < limit) return rate;
  return F.engagement.bands.at(-1)[1];
}

export function ageFactor(years) {
  for (const [limit, f] of F.age.bands) if (years <= limit) return f;
  return 0.7;
}

export function tierExposure(tier) {
  return (REG.tiers[tier] || REG.tiers.mid).exposure;
}

export function compWeight(m, clubLeagueLevel = 1) {
  const ci = compInfo(m);
  if (ci.isLeague && clubLeagueLevel >= 2) return F.competitionWeight.league2;
  return F.competitionWeight[ci.weightKey] ?? 1;
}

// How well the player played, roughly -1.5 (awful) to 2.5 (historic).
export function performance(m) {
  if (!m.played) return 0;
  const group = roleGroup(m.position);
  const g = m.goals.length;
  const a = m.assists.length;
  const r = m.rating ?? clamp(6.4 + 0.8 * g + 0.45 * a + (isCleanSheet(m) && group !== 'att' ? 0.4 : 0), 4, 10);
  let p = (r - 6.6) / 1.6;
  p += g * (group === 'att' ? 0.35 : 0.5) + a * 0.2;
  if (isCleanSheet(m) && (group === 'def' || group === 'gk')) p += 0.25;
  if (m.motm) p += 0.2;
  if (m.red) p -= 0.6;
  if (m.penMissed) p -= 0.25 * m.penMissed;
  const mf = clamp(m.minutes / 90, 0.25, 1);
  return clamp(p * mf, -1.5, 2.5);
}

export function initialFame(state) {
  const st = START_STATUS.find((s) => s.id === state.player.startStatus) || START_STATUS[1];
  const tierBonus = { giant: 5, elite: 3, big: 1, mid: 0, lower: -3 }[state.club.tier] ?? 0;
  const fame = clamp(st.fame + tierBonus, 0, 60);
  const ig = Math.round(followerTarget(fame) * 0.9);
  return {
    fame: round(fame, 2),
    rep: round(clamp(28 + fame * 0.7, 0, 100), 2),
    sentiment: 0.2,
    followers: {
      instagram: ig,
      x: Math.round(ig * F.platformShares.x),
      tiktok: Math.round(ig * F.platformShares.tiktok),
    },
    peakFame: fame,
    controversy: 0,
    viral: [],
    history: [],
  };
}

function clone(fs) {
  return { ...fs, followers: { ...fs.followers }, viral: fs.viral.slice(), history: fs.history.slice() };
}

function moveFollowers(fs, gainSpike = 0) {
  const target = followerTarget(fs.fame);
  const f = fs.followers;
  const lag = F.followerCurve.lagShare;
  if (target > f.instagram) f.instagram += (target - f.instagram) * lag;
  else f.instagram *= 0.998;
  if (gainSpike > 0) f.instagram *= 1 + gainSpike;
  const xTarget = f.instagram * F.platformShares.x * (1 + fs.controversy * 0.3);
  f.x += (xTarget - f.x) * (xTarget > f.x ? lag : 0.01);
  const tTarget = f.instagram * F.platformShares.tiktok;
  if (tTarget > f.tiktok) f.tiktok += (tTarget - f.tiktok) * lag * 0.6;
  f.instagram = Math.round(f.instagram);
  f.x = Math.round(f.x);
  f.tiktok = Math.round(f.tiktok);
}

// Apply one match. ctx: { years, clubTier, leagueLevel, nationDepth, rng }
export function applyMatch(prev, m, ctx) {
  const fs = clone(prev);
  const before = { fame: fs.fame, ...prev.followers, rep: fs.rep, sentiment: fs.sentiment };
  const ci = compInfo(m);
  const perf = performance(m);
  const notes = [];

  const w = compWeight(m, ctx.leagueLevel);
  const opp = opponentTier(m);
  const oppF = { giant: 1.3, elite: 1.25, big: 1.1, mid: 1, lower: 0.85 }[opp] ?? 1;
  const exposure = w * (ci.isIntl ? 1 + (ctx.nationDepth || 0.5) * 0.3 : tierExposure(ctx.clubTier)) * oppF;
  const ageF = ageFactor(ctx.years ?? 22);

  let gain = 0;
  let loss = 0;
  let decay = 0;
  if (!m.played) {
    decay = 0.3 * (fs.fame / 50);
  } else {
    gain = exposure * ageF * Math.max(0, perf) ** 1.3 * 1.6 * (1 - fs.fame / 115);
    loss = exposure * Math.max(0, -perf) * 0.5;
    if (perf < 0.4 && fs.fame > fs.rep * 0.6) decay = 0.15;
  }

  // Viral moments: heavy-tailed, independent of how well the player played.
  let viralGain = 0;
  let spike = 0;
  for (const key of m.moments || []) {
    const mo = F.virality.moments[key];
    if (!mo) continue;
    const v = mo.pull * ctx.rng.lognormal(0.9) * (0.6 + fs.fame / 120) * Math.min(1.4, exposure);
    const isViral = v > 1.6;
    if (isViral) {
      viralGain += Math.min(4, v * 0.8);
      spike += Math.min(0.08, v * 0.012);
      fs.followers.tiktok = Math.round(fs.followers.tiktok * (1 + Math.min(0.35, v * 0.05)) + 2000 * v);
      if (mo.tone === 'negative') fs.sentiment -= 0.08;
      if (mo.tone === 'mixed') fs.controversy = clamp(fs.controversy + 0.15, 0, 1);
      fs.viral.push({ matchId: m.id, moment: key, score: round(v, 2) });
      notes.push(`viral:${key}`);
    }
  }

  fs.fame = clamp(fs.fame + gain - loss - decay + viralGain, 0, 100);
  fs.peakFame = Math.max(fs.peakFame, fs.fame);
  if (gain > 4) spike += Math.min(0.25, gain * 0.012);
  moveFollowers(fs, spike);

  // Reputation follows form, weighted by the level of the game.
  if (m.played) {
    let level = 0;
    if (ci.isUCL) level += ci.knockout ? 12 : 8;
    else if (ci.isEuro) level += 3;
    if (ci.type === 'intl-comp' || ci.type === 'intl-tournament' || ci.type === 'world-cup') level += 4;
    if (ci.isLeague && ctx.leagueLevel >= 2) level -= 10;
    if (ci.type === 'friendly') level -= 15;
    if (['giant', 'elite'].includes(ctx.clubTier)) level += 4;
    if (ctx.clubTier === 'lower') level -= 8;
    const perfLevel = clamp(50 + 22 * perf + level, 0, 100);
    const alpha = 0.15 + (ci.isUCL ? 0.05 : 0);
    fs.rep = clamp(fs.rep + alpha * (perfLevel - fs.rep), 0, 100);
    const res = result(m);
    const resScore = res === 'W' ? 1 : res === 'D' ? 0 : -1;
    fs.sentiment = clamp(fs.sentiment + 0.18 * (clamp(perf, -1, 1) * 0.7 + resScore * 0.3 - fs.sentiment), -1, 1);
  }
  fs.controversy = clamp(fs.controversy * 0.9 + (m.red ? 0.2 : 0), 0, 1);

  fs.fame = round(fs.fame, 2);
  fs.rep = round(fs.rep, 2);
  fs.sentiment = round(fs.sentiment, 3);
  const delta = {
    fame: round(fs.fame - before.fame, 2),
    instagram: fs.followers.instagram - before.instagram,
    x: fs.followers.x - before.x,
    tiktok: fs.followers.tiktok - before.tiktok,
    rep: round(fs.rep - before.rep, 2),
    sentiment: round(fs.sentiment - before.sentiment, 3),
  };
  fs.history.push({ date: m.date, ref: m.id, fame: fs.fame, rep: fs.rep, sentiment: fs.sentiment, ...fs.followers });
  return { fs, delta, perf: round(perf, 3), exposure: round(exposure, 3), notes };
}

export function applyEvent(prev, e, ctx) {
  const fs = clone(prev);
  const before = { fame: fs.fame, ...prev.followers };
  let spike = 0;
  switch (e.type) {
    case 'transfer': {
      const step = (TIER_RANK[e.to.tier] ?? 1) - (TIER_RANK[ctx.fromTier] ?? 1);
      if (step > 0) {
        spike = Math.min(0.45, F.events.transferUp * (step / 2));
        fs.fame = clamp(fs.fame + 3 * step, 0, 100);
        fs.rep = clamp(fs.rep + 2 * step, 0, 100);
      } else if (step < 0) {
        fs.fame = clamp(fs.fame - 1.5 * -step, 0, 100);
      }
      fs.sentiment = 0.25; // a fresh start with a new fan base
      break;
    }
    case 'bid':
      fs.fame = clamp(fs.fame + (e.status === 'bid' || e.status === 'accepted' ? 2 : 1), 0, 100);
      fs.followers.x = Math.round(fs.followers.x * 1.03);
      break;
    case 'callup': {
      const d = ctx.nationDepth ?? 0.5;
      if (e.team === 'senior') {
        fs.fame = clamp(fs.fame + 2 + 4.5 * d, 0, 100);
        spike = 0.03 + 0.1 * d;
      } else fs.fame = clamp(fs.fame + 1, 0, 100);
      break;
    }
    case 'award':
      fs.fame = clamp(fs.fame + 4, 0, 100);
      fs.rep = clamp(fs.rep + 3, 0, 100);
      spike = 0.03;
      break;
    case 'trophy':
      fs.fame = clamp(fs.fame + 3, 0, 100);
      fs.rep = clamp(fs.rep + 2, 0, 100);
      fs.sentiment = clamp(fs.sentiment + 0.1, -1, 1);
      spike = 0.03;
      break;
    case 'injury':
      fs.fame = clamp(fs.fame - 0.4 * (e.weeks || 1) * (fs.fame / 50), 0, 100);
      fs.sentiment = clamp(fs.sentiment + 0.05, -1, 1);
      break;
    case 'return':
      fs.fame = clamp(fs.fame + 0.5, 0, 100);
      break;
    case 'contract':
      fs.fame = clamp(fs.fame + 0.5, 0, 100);
      fs.sentiment = clamp(fs.sentiment + 0.08, -1, 1);
      break;
    case 'sponsor':
      fs.fame = clamp(fs.fame + 1, 0, 100);
      spike = 0.01;
      break;
    case 'captain':
      fs.rep = clamp(fs.rep + 3, 0, 100);
      fs.fame = clamp(fs.fame + 2, 0, 100);
      fs.sentiment = clamp(fs.sentiment + 0.1, -1, 1);
      break;
    default:
      break;
  }
  fs.peakFame = Math.max(fs.peakFame, fs.fame);
  moveFollowers(fs, spike);
  fs.fame = round(fs.fame, 2);
  const delta = {
    fame: round(fs.fame - before.fame, 2),
    instagram: fs.followers.instagram - before.instagram,
    x: fs.followers.x - before.x,
    tiktok: fs.followers.tiktok - before.tiktok,
  };
  fs.history.push({ date: e.date, ref: e.id, fame: fs.fame, rep: fs.rep, sentiment: fs.sentiment, ...fs.followers });
  return { fs, delta };
}

// Effects of the owner's interview answers and posts.
export function applyEffects(prev, eff = {}) {
  const fs = clone(prev);
  if (eff.sentiment) fs.sentiment = clamp(fs.sentiment + eff.sentiment, -1, 1);
  if (eff.rep) fs.rep = clamp(fs.rep + eff.rep, 0, 100);
  if (eff.fame) fs.fame = clamp(fs.fame + eff.fame, 0, 100);
  if (eff.controversy) fs.controversy = clamp(fs.controversy + eff.controversy, 0, 1);
  if (eff.followers) {
    for (const k of Object.keys(eff.followers)) fs.followers[k] = Math.max(0, Math.round(fs.followers[k] + eff.followers[k]));
  }
  fs.fame = round(fs.fame, 2);
  fs.rep = round(fs.rep, 2);
  fs.sentiment = round(fs.sentiment, 3);
  return fs;
}

// How much louder the noise is than the football: positive means hype is running ahead.
export function hypeGap(fs) {
  return round(fs.fame - (fs.rep - 25) * 1.2, 2);
}
