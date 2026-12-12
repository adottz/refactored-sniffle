// Pundit memory: claims and predictions made on simulated broadcasts, checked against later
// matches, so the panel can revisit what it said ("I said he hadn't done it against a top side").
import { result, isTopOpponent, compInfo, isCleanSheet } from './career.js';

export function newMemory() {
  return { claims: [], seq: 0 };
}

// test types:
//  score-next      the player scores (or assists, for non-attackers: 'involved') in the next match played
//  win-next        the team wins its next match
//  goal-vs-top     the player scores against a top side within `window` matches
//  bounce-back     next match rating >= 7.0
//  consistency     next `window` league matches average >= 7.0 or 3+ goal involvements
//  ucl-level       next Champions League match rating >= 7.5 or a goal involvement
//  clean-sheet     the player keeps a clean sheet in the match (negated: the opponent scores)
export function addClaim(mem, claim) {
  mem.seq += 1;
  const c = { id: `c${mem.seq}`, status: 'open', checked: 0, seen: [], ...claim };
  mem.claims.push(c);
  return c;
}

function involvement(m) {
  return m.goals.length + m.assists.length;
}

export function resolveClaims(mem, m) {
  const resolved = [];
  for (const c of mem.claims) {
    if (c.status !== 'open') continue;
    if (c.target === 'this' ? c.matchId !== m.id : c.matchId === m.id) continue;
    const t = c.test;
    let outcome = null;
    if (c.target === 'this' && !m.played && t.type !== 'win-next') {
      c.status = 'void';
      c.resolvedBy = m.id;
      continue;
    }
    if (t.type === 'score-next') {
      if (!m.played) continue;
      const hit = t.involved ? involvement(m) > 0 : m.goals.length > 0;
      outcome = (t.negate ? !hit : hit) ? 'right' : 'wrong';
    } else if (t.type === 'clean-sheet') {
      if (!m.played) continue;
      // "They will score" is about the team conceding; "a clean sheet" needs the player on the pitch for it.
      outcome = (t.negate ? m.score[1] > 0 : isCleanSheet(m)) ? 'right' : 'wrong';
    } else if (t.type === 'win-next') {
      const r = result(m);
      const want = t.expect || 'W';
      outcome = r === want ? 'right' : 'wrong';
    } else if (t.type === 'bounce-back') {
      if (!m.played) continue;
      outcome = (m.rating ?? (involvement(m) ? 7.2 : 6.5)) >= 7 ? 'right' : 'wrong';
    } else if (t.type === 'goal-vs-top') {
      if (!m.played) continue;
      if (isTopOpponent(m)) {
        c.checked += 1;
        if (m.goals.length > 0 || (t.involved && involvement(m) > 0)) outcome = t.polarity === 'doubt' ? 'wrong' : 'right';
        else if (c.checked >= (t.window || 2)) outcome = t.polarity === 'doubt' ? 'right' : 'wrong';
      }
    } else if (t.type === 'consistency') {
      if (!m.played || m.comp !== 'league') continue;
      c.seen.push({ rating: m.rating, inv: involvement(m) });
      if (c.seen.length >= (t.window || 3)) {
        const rated = c.seen.filter((x) => x.rating != null);
        const avg = rated.length ? rated.reduce((s, x) => s + x.rating, 0) / rated.length : 0;
        const inv = c.seen.reduce((s, x) => s + x.inv, 0);
        const good = avg >= 7 || inv >= 3;
        outcome = t.polarity === 'doubt' ? (good ? 'wrong' : 'right') : (good ? 'right' : 'wrong');
      }
    } else if (t.type === 'ucl-level') {
      if (!m.played || !compInfo(m).isUCL) continue;
      const good = (m.rating ?? 0) >= 7.5 || involvement(m) > 0;
      outcome = t.polarity === 'doubt' ? (good ? 'wrong' : 'right') : (good ? 'right' : 'wrong');
    }
    if (outcome) {
      c.status = outcome;
      c.resolvedBy = m.id;
      c.resolvedOn = m.date;
      resolved.push(c);
    }
  }
  return resolved;
}

// Claims that were settled but not yet talked about on air.
export function unrevisited(mem, programId, personIds) {
  return mem.claims.filter((c) => c.status !== 'open' && c.status !== 'void' && !c.revisited && (!programId || c.program === programId) && (!personIds || personIds.includes(c.by)));
}

export function markRevisited(c, where) {
  c.revisited = where;
}

export function openClaims(mem, by) {
  return mem.claims.filter((c) => c.status === 'open' && (!by || c.by === by));
}
