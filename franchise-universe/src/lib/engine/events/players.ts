/**
 * Player-level event detection.
 *
 * Honesty rules:
 *  - Single-game feats come straight from the entered line (VERIFIED).
 *  - Counting totals are exact only when every line is logged (COMPLETE mode)
 *    and the season before tracking is covered by a baseline; otherwise they
 *    are lower bounds and events say so (`lowerBound: true`).
 *  - Hitting streaks, hitless slumps, scoreless and save streaks need COMPLETE
 *    tracking: with notable-only logging a missing line means "unknown".
 *  - Career milestones are only claimed when the career total entering the
 *    season is known. "Approaching" is only claimed when the total is exact.
 */
import {
  baselineValue,
  isQualityStart,
  lineValue,
  MILESTONE_STATS,
  type MilestoneStat,
  hasBatting,
} from "@/lib/stats/players";
import { recordTimeline } from "@/lib/stats/team";
import { isWin, regularSeason, sortGames, type GameRecord, type PlayerLine } from "@/lib/stats/types";
import { era as computeEra } from "@/lib/util/format";
import { APPROACH_WINDOW } from "./defaults";
import { finalScore, playerLabel, teamLabel, type DetectedEvent, type DetectionInput } from "./types";

const lineOf = (g: GameRecord, pid: string): PlayerLine | undefined => g.lines.find((l) => l.playerId === pid);

function tierHit(n: number, tiers: readonly number[], every: number): boolean {
  if (tiers.includes(n)) return true;
  const max = tiers.length ? Math.max(...tiers) : Infinity;
  return n > max && (n - max) % every === 0;
}

function isCycle(line: PlayerLine): boolean {
  if (line.tags.includes("CYCLE")) return true;
  const h = line.hits ?? 0;
  const d = line.doubles ?? 0;
  const t = line.triples ?? 0;
  const hr = line.homeRuns ?? 0;
  return d >= 1 && t >= 1 && hr >= 1 && h - d - t - hr >= 1;
}

function isBigGame(line: PlayerLine | undefined): boolean {
  if (!line) return false;
  return line.tags.includes("HOT") || (line.hits ?? 0) >= 3 || (line.homeRuns ?? 0) >= 1;
}

export function detectPlayerEvents(input: DetectionInput): DetectedEvent[] {
  const events: DetectedEvent[] = [];
  const season = input.seasonId;
  const all = sortGames(input.games);
  const reg = regularSeason(all);
  const complete = input.settings.statTracking === "COMPLETE";
  const priorGames = input.prior.wins + input.prior.losses;
  const records = recordTimeline(reg, input.prior);

  const playerIds = new Set<string>();
  for (const g of all) for (const l of g.lines) playerIds.add(l.playerId);

  const label = (pid: string) => playerLabel(input, pid);
  const gameDisplay = (g: GameRecord) => ({
    opponent: teamLabel(input, g.opponentId),
    score: finalScore(g).text,
    win: isWin(g),
    isHome: g.isHome,
    postseason: g.gameType === "POSTSEASON",
  });

  // ---------------------------------------------------------------------------
  // Single-game feats (regular season and postseason)
  // ---------------------------------------------------------------------------
  for (const g of all) {
    const post = g.gameType === "POSTSEASON";
    const boost = post ? 15 : 0;
    for (const line of g.lines) {
      const pid = line.playerId;
      const p = label(pid);
      const base = { date: g.date, gameId: g.id, dataBasis: "VERIFIED" as const, playerIds: [pid], teamIds: [input.userTeamId, g.opponentId] };
      const display = { player: p, ...gameDisplay(g) };
      const hr = line.homeRuns ?? 0;
      const hits = line.hits ?? 0;
      const rbi = line.rbi ?? 0;

      if (hr >= 2) {
        events.push({
          ...base,
          type: "MULTI_HR_GAME",
          dedupeKey: `multihr:${g.id}:${pid}`,
          significance: (hr >= 4 ? 90 : hr === 3 ? 75 : 35) + boost,
          facts: { gameId: g.id, playerId: pid, homeRuns: hr, hits: line.hits, rbi: line.rbi, atBats: line.atBats },
          display: { ...display, homeRuns: hr, hits: line.hits, rbi: line.rbi, atBats: line.atBats },
        });
      } else if (hits >= 4 || rbi >= 5) {
        events.push({
          ...base,
          type: "BIG_HITTING_GAME",
          dedupeKey: `biggame:${g.id}:${pid}`,
          significance: (hits >= 5 || rbi >= 7 ? 40 : 28) + boost,
          facts: { gameId: g.id, playerId: pid, hits: line.hits, rbi: line.rbi, homeRuns: line.homeRuns, atBats: line.atBats, doubles: line.doubles },
          display: { ...display, hits: line.hits, rbi: line.rbi, homeRuns: line.homeRuns, atBats: line.atBats },
        });
      }
      if (isCycle(line)) {
        events.push({
          ...base,
          type: "CYCLE",
          dedupeKey: `cycle:${g.id}:${pid}`,
          significance: 85 + boost,
          facts: { gameId: g.id, playerId: pid, hits: line.hits, rbi: line.rbi },
          display,
        });
      }
      if (line.tags.includes("GRAND_SLAM")) {
        events.push({
          ...base,
          type: "GRAND_SLAM",
          dedupeKey: `slam:${g.id}:${pid}`,
          significance: (line.tags.includes("WALK_OFF_HIT") ? 50 : 32) + boost,
          facts: { gameId: g.id, playerId: pid, walkOff: line.tags.includes("WALK_OFF_HIT") },
          display,
        });
      }
      if (line.tags.includes("DEBUT")) {
        events.push({
          ...base,
          type: "MLB_DEBUT",
          dedupeKey: `debut:${season}:${pid}`,
          significance: 28 + (p.isProspect ? 15 : 0) + boost,
          facts: { gameId: g.id, playerId: pid, hits: line.hits, homeRuns: line.homeRuns, outsPitched: line.outsPitched, strikeoutsPitched: line.strikeoutsPitched },
          display: { ...display, hits: line.hits, homeRuns: line.homeRuns, atBats: line.atBats, outsPitched: line.outsPitched, strikeoutsPitched: line.strikeoutsPitched },
        });
      }
      if (line.tags.includes("COSTLY_ERROR") && !isWin(g)) {
        events.push({
          ...base,
          type: "COSTLY_ERROR",
          dedupeKey: `error:${g.id}:${pid}`,
          significance: 22 + boost,
          facts: { gameId: g.id, playerId: pid },
          display,
        });
      }
      if (line.tags.includes("EJECTED")) {
        events.push({
          ...base,
          type: "PLAYER_EJECTED",
          dedupeKey: `ejected:${g.id}:${pid}`,
          significance: 25 + boost,
          facts: { gameId: g.id, playerId: pid },
          display,
        });
      }
      if (line.tags.includes("GREAT_DEFENSE")) {
        events.push({
          ...base,
          type: "DEFENSIVE_GEM",
          dedupeKey: `defense:${g.id}:${pid}`,
          significance: 14 + boost,
          facts: { gameId: g.id, playerId: pid },
          display,
        });
      }
      if (line.pitchingStart) {
        const outs = line.outsPitched ?? 0;
        const er = line.earnedRuns;
        const k = line.strikeoutsPitched ?? 0;
        const coveredByNoHitter = (g.noHitter || g.perfectGame) && g.starterId === pid;
        const cgShutout = outs >= 27 && g.runsAgainst === 0;
        // Ten strikeouts are dominant only without much damage (when earned runs are known).
        const dominant = !coveredByNoHitter && ((k >= 10 && (er == null || er <= 2)) || (outs >= 24 && er != null && er <= 1) || cgShutout || line.tags.includes("DOMINANT"));
        if (dominant) {
          events.push({
            ...base,
            type: "DOMINANT_START",
            dedupeKey: `domstart:${g.id}:${pid}`,
            significance: Math.min(70, 30 + (k >= 13 ? 15 : 0) + (cgShutout ? 15 : 0)) + boost,
            facts: { gameId: g.id, playerId: pid, outs: line.outsPitched, earnedRuns: er, strikeouts: line.strikeoutsPitched, hitsAllowed: line.hitsAllowed, walks: line.walksAllowed, completeGameShutout: cgShutout },
            display: { ...display, outs: line.outsPitched, earnedRuns: er, strikeouts: line.strikeoutsPitched, hitsAllowed: line.hitsAllowed, walks: line.walksAllowed, decision: line.decision },
          });
        }
        const rough = (er != null && er >= 6) || (line.outsPitched != null && outs <= 9 && er != null && er >= 4) || line.tags.includes("ROUGH_OUTING");
        if (rough) {
          events.push({
            ...base,
            type: "ROUGH_START",
            dedupeKey: `roughstart:${g.id}:${pid}`,
            significance: 22 + (p.role === "ACE" ? 10 : 0) + boost,
            facts: { gameId: g.id, playerId: pid, outs: line.outsPitched, earnedRuns: er, hitsAllowed: line.hitsAllowed, walks: line.walksAllowed },
            display: { ...display, outs: line.outsPitched, earnedRuns: er, hitsAllowed: line.hitsAllowed, walks: line.walksAllowed },
          });
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Rolling and season-long (regular season only)
  // ---------------------------------------------------------------------------
  const sumWindow = (arr: number[], i: number, w: number) => {
    let s = 0;
    for (let k = Math.max(0, i - w + 1); k <= i; k++) s += arr[k];
    return s;
  };

  for (const pid of playerIds) {
    const p = label(pid);
    const lines = reg.map((g) => lineOf(g, pid));
    const baseline = input.seasonBaselines.get(pid) ?? null;
    const seasonExact = complete && (priorGames === 0 || baseline != null);
    const pBase = (g: GameRecord) => ({ date: g.date, gameId: g.id, playerIds: [pid], teamIds: [input.userTeamId] });

    // ---- home run bursts ----
    const hrArr = lines.map((l) => l?.homeRuns ?? 0);
    const tiers = [
      { w: 2, n: 3 },
      { w: 5, n: 5 },
      { w: 10, n: 7 },
      { w: 15, n: 8 },
    ];
    let burstStart: number | null = null;
    let burstBest = 0;
    for (let i = 0; i < reg.length; i++) {
      const met = tiers.filter((t) => sumWindow(hrArr, i, t.w) >= t.n && (lines[i]?.homeRuns ?? 0) > 0);
      const best = met.length ? met[met.length - 1] : null;
      if (burstStart == null) {
        if (best) {
          burstStart = i;
          burstBest = best.n;
          pushBurst(i, best, false);
        }
      } else {
        if (best && best.n > burstBest) {
          burstBest = best.n;
          pushBurst(i, best, true);
        }
        if (sumWindow(hrArr, i, 7) < 2) {
          burstStart = null;
          burstBest = 0;
        }
      }
    }
    function pushBurst(i: number, tier: { w: number; n: number }, escalation: boolean) {
      const g = reg[i];
      const windowGames = reg.slice(Math.max(0, i - tier.w + 1), i + 1);
      const count = sumWindow(hrArr, i, tier.w);
      events.push({
        ...pBase(g),
        type: "HR_BURST",
        dedupeKey: `hrburst:${season}:${pid}:${reg[burstStart!].id}:${tier.n}`,
        significance: Math.min(80, 35 + (tier.n - 3) * 6 + (p.isRookie ? 10 : 0)),
        dataBasis: "VERIFIED",
        facts: { playerId: pid, homeRuns: count, windowGames: windowGames.length, gameIds: windowGames.map((x) => x.id), lowerBound: !complete, escalation },
        display: { player: p, homeRuns: count, windowGames: windowGames.length, lowerBound: !complete, escalation, ...gameDisplay(g) },
      });
    }

    // ---- tagged hot streaks and slumps ----
    for (const [tag, opposite, type] of [
      ["SLUMP", "HOT", "PLAYER_SLUMP"],
      ["HOT", "SLUMP", "PLAYER_HOT"],
    ] as const) {
      let active = -1;
      let lastTag = -1;
      for (let i = 0; i < reg.length; i++) {
        const l = lines[i];
        const tagged = Boolean(l?.tags.includes(tag));
        if (active < 0) {
          if (tagged) {
            const recent = lines.slice(Math.max(0, i - 5), i + 1).filter((x) => x?.tags.includes(tag)).length;
            if (recent >= 2) {
              active = i;
              lastTag = i;
              const g = reg[i];
              const taggedGames = recent;
              events.push({
                ...pBase(g),
                type,
                dedupeKey: `${tag.toLowerCase()}:${season}:${pid}:${g.id}`,
                significance: tag === "SLUMP" ? 30 + (p.role === "STARTER" || p.role === "ACE" ? 8 : 0) : 26,
                dataBasis: "VERIFIED",
                facts: { playerId: pid, taggedGames, windowGames: Math.min(6, i + 1), startGameId: g.id },
                display: { player: p, taggedGames, ...gameDisplay(g) },
              });
            }
          }
          continue;
        }
        if (tagged) {
          lastTag = i;
          continue;
        }
        const broke = tag === "SLUMP" ? Boolean(l?.tags.includes(opposite)) || isBigGame(l) : Boolean(l?.tags.includes(opposite));
        if (broke) {
          const g = reg[i];
          if (tag === "SLUMP") {
            events.push({
              ...pBase(g),
              type: "SLUMP_BROKEN",
              dedupeKey: `slumpbroken:${season}:${pid}:${reg[active].id}`,
              significance: 28,
              dataBasis: "VERIFIED",
              facts: { playerId: pid, startGameId: reg[active].id, hits: l?.hits ?? null, homeRuns: l?.homeRuns ?? null, gameId: g.id },
              display: { player: p, hits: l?.hits ?? null, homeRuns: l?.homeRuns ?? null, atBats: l?.atBats ?? null, ...gameDisplay(g) },
            });
          }
          active = -1;
        } else if (i - lastTag >= 8) {
          active = -1;
        }
      }
    }

    // ---- hitting streak and hitless slump (complete tracking only) ----
    if (complete) {
      const thresholds = input.settings.hittingStreakThresholds;
      const firstStreakTier = thresholds.length ? Math.min(...thresholds) : 10;
      let streak = 0;
      let streakStart = -1;
      let sawBreak = false;
      let hitless = 0;
      let hitlessStart = -1;
      let sawHit = false;
      let lastHitlessTier = 0;
      const beforeTracking = priorGames > 0 || baseline != null;
      for (let i = 0; i < reg.length; i++) {
        const l = lines[i];
        if (!l || !hasBatting(l)) continue;
        const g = reg[i];
        const ab = l.atBats;
        const h = l.hits ?? 0;
        // Hitting streak: a game with at-bats and no hit ends it; a game with
        // no official at-bat (walks only) leaves it alone.
        if (h > 0) {
          if (streak === 0) streakStart = i;
          streak++;
          if (tierHit(streak, thresholds, 5)) {
            const lowerBound = !sawBreak && beforeTracking;
            events.push({
              ...pBase(g),
              type: "HITTING_STREAK",
              dedupeKey: `hitstreak:${season}:${pid}:${reg[streakStart].id}:${streak}`,
              significance: Math.min(95, 25 + (streak - 10) * 4),
              dataBasis: "DERIVED",
              facts: { playerId: pid, length: streak, startGameId: reg[streakStart].id, lowerBound },
              display: { player: p, length: streak, lowerBound, ...gameDisplay(g) },
            });
          }
        } else if (ab != null && ab > 0) {
          // Any streak that made news gets an ending (it closes the storyline;
          // the writer decides whether the end is a story of its own).
          if (streak >= firstStreakTier) {
            events.push({
              ...pBase(g),
              type: "HITTING_STREAK_ENDED",
              dedupeKey: `hitstreakend:${season}:${pid}:${reg[streakStart].id}`,
              significance: Math.min(70, 20 + streak * 2),
              dataBasis: "DERIVED",
              facts: { playerId: pid, length: streak, startGameId: reg[streakStart].id, endedGameId: g.id, lowerBound: !sawBreak && beforeTracking },
              display: { player: p, length: streak, ...gameDisplay(g) },
            });
          }
          streak = 0;
          sawBreak = true;
        }
        // Hitless at-bats in a row.
        if (h > 0) {
          if (hitless >= 20) {
            events.push({
              ...pBase(g),
              type: "SLUMP_BROKEN",
              dedupeKey: `hitlessend:${season}:${pid}:${reg[hitlessStart].id}`,
              significance: 28,
              dataBasis: "DERIVED",
              facts: { playerId: pid, hitlessAtBats: hitless, startGameId: reg[hitlessStart].id, gameId: g.id, hits: l.hits, homeRuns: l.homeRuns },
              display: { player: p, hitlessAtBats: hitless, hits: l.hits, homeRuns: l.homeRuns, atBats: l.atBats, ...gameDisplay(g) },
            });
          }
          hitless = 0;
          lastHitlessTier = 0;
          sawHit = true;
        } else if (ab != null && ab > 0) {
          if (hitless === 0) hitlessStart = i;
          hitless += ab;
          const tier = hitless >= 20 ? 20 + Math.floor((hitless - 20) / 10) * 10 : 0;
          if (tier > lastHitlessTier) {
            lastHitlessTier = tier;
            const lowerBound = !sawHit && beforeTracking;
            events.push({
              ...pBase(g),
              type: "HITLESS_SLUMP",
              dedupeKey: `hitless:${season}:${pid}:${reg[hitlessStart].id}:${tier}`,
              significance: Math.min(65, 30 + (tier - 20)),
              dataBasis: "DERIVED",
              facts: { playerId: pid, hitlessAtBats: hitless, tier, startGameId: reg[hitlessStart].id, lowerBound },
              display: { player: p, hitlessAtBats: hitless, lowerBound, ...gameDisplay(g) },
            });
          }
        }
      }
    }

    // ---- starting pitching streaks ----
    {
      const startIdx: number[] = [];
      reg.forEach((g, i) => {
        if (g.starterId === pid) startIdx.push(i);
      });
      let qs = 0;
      let qsFirst = -1;
      let poor = 0;
      let poorFirst = -1;
      let prevStart = -1;
      for (const i of startIdx) {
        const g = reg[i];
        const l = lines[i];
        // Every game since the previous start must have a known starter, so no
        // start by this pitcher can be missing from the record.
        let covered = true;
        for (let k = prevStart + 1; k < i; k++) if (!reg[k].starterId) covered = false;
        if (prevStart < 0) covered = true;
        const judged = l != null && l.outsPitched != null && l.earnedRuns != null;
        if (!covered || !judged) {
          qs = 0;
          poor = 0;
        }
        prevStart = i;
        if (!judged) continue;
        if (isQualityStart(l!)) {
          if (qs === 0) qsFirst = i;
          qs++;
          if (tierHit(qs, [5, 8, 12], 4)) {
            events.push({
              ...pBase(g),
              type: "QS_STREAK",
              dedupeKey: `qs:${season}:${pid}:${reg[qsFirst].id}:${qs}`,
              significance: Math.min(70, 25 + qs * 3),
              dataBasis: "DERIVED",
              facts: { playerId: pid, length: qs, startGameId: reg[qsFirst].id },
              display: { player: p, length: qs, ...gameDisplay(g) },
            });
          }
        } else {
          qs = 0;
        }
        const bad = (l!.earnedRuns ?? 0) >= 5 || (l!.outsPitched ?? 0) < 15;
        if (bad) {
          if (poor === 0) poorFirst = i;
          poor++;
          if (poor === 3 || poor === 5) {
            events.push({
              ...pBase(g),
              type: "POOR_START_STREAK",
              dedupeKey: `poorstarts:${season}:${pid}:${reg[poorFirst].id}:${poor}`,
              significance: 32 + (poor === 5 ? 12 : 0) + (p.role === "ACE" ? 8 : 0),
              dataBasis: "DERIVED",
              facts: { playerId: pid, length: poor, startGameId: reg[poorFirst].id },
              display: { player: p, length: poor, ...gameDisplay(g) },
            });
          }
        } else {
          poor = 0;
        }
      }
    }

    // ---- scoreless innings and save streaks (complete tracking only) ----
    if (complete) {
      let outs = 0;
      let first = -1;
      let lastTier = 0;
      // True when some appearance in the streak only had earned runs entered,
      // so the claim is "no earned runs" rather than "scoreless".
      let earnedOnly = false;
      let saves = 0;
      let savesFirst = -1;
      for (let i = 0; i < reg.length; i++) {
        const l = lines[i];
        const g = reg[i];
        const blew = g.blownSaveById === pid || l?.decision === "BS";
        if (l && (l.outsPitched != null || l.pitchingStart)) {
          const runs = l.runsAllowed ?? l.earnedRuns;
          if (runs === 0 && l.outsPitched != null) {
            if (outs === 0) {
              first = i;
              earnedOnly = false;
            }
            if (l.runsAllowed == null) earnedOnly = true;
            outs += l.outsPitched;
            const innings = Math.floor(outs / 3);
            const tier = innings >= 15 ? 15 + Math.floor((innings - 15) / 5) * 5 : 0;
            if (tier > lastTier) {
              lastTier = tier;
              events.push({
                ...pBase(g),
                type: "SCORELESS_STREAK",
                dedupeKey: `scoreless:${season}:${pid}:${reg[first].id}:${tier}`,
                significance: Math.min(80, 30 + (tier - 15) * 2),
                dataBasis: "DERIVED",
                facts: { playerId: pid, innings: tier, outs, startGameId: reg[first].id, earnedOnly },
                display: { player: p, innings: tier, earnedOnly, ...gameDisplay(g) },
              });
            }
          } else {
            outs = 0;
            lastTier = 0;
          }
        }
        if (blew) {
          saves = 0;
        } else if (l?.decision === "S") {
          if (saves === 0) savesFirst = i;
          saves++;
          if (tierHit(saves, [10, 15, 20, 25, 30], 5)) {
            events.push({
              ...pBase(g),
              type: "SAVE_STREAK",
              dedupeKey: `savestreak:${season}:${pid}:${reg[savesFirst].id}:${saves}`,
              significance: Math.min(70, 25 + saves * 2),
              dataBasis: "DERIVED",
              facts: { playerId: pid, length: saves, startGameId: reg[savesFirst].id },
              display: { player: p, length: saves, ...gameDisplay(g) },
            });
          }
        }
      }
    }

    // ---- rolling episodes: closer trouble, clutch run, carrying the team ----
    const rolling: Array<{
      type: string;
      key: string;
      flag: (i: number) => number;
      window: number;
      enter: number;
      exit: number;
      sig: number;
    }> = [
      { type: "CLOSER_STRUGGLES", key: "closerwoes", flag: (i) => (reg[i].blownSaveById === pid || lines[i]?.decision === "BS" ? 1 : 0), window: 8, enter: 2, exit: 0, sig: 40 },
      { type: "CLUTCH_RUN", key: "clutch", flag: (i) => (lines[i]?.tags.some((t) => t === "CLUTCH" || t === "GAME_WINNING_HIT" || t === "WALK_OFF_HIT") ? 1 : 0), window: 12, enter: 3, exit: 0, sig: 35 },
      { type: "CARRYING_TEAM", key: "carrying", flag: (i) => (reg[i].playerOfGameId === pid ? 1 : 0), window: 7, enter: 3, exit: 1, sig: 36 },
    ];
    for (const r of rolling) {
      const flags = reg.map((_, i) => r.flag(i));
      let active = false;
      for (let i = 0; i < reg.length; i++) {
        const count = sumWindow(flags, i, r.window);
        if (!active && flags[i] && count >= r.enter) {
          active = true;
          const g = reg[i];
          const from = Math.max(0, i - r.window + 1);
          const gameIds = reg.slice(from, i + 1).filter((_, k) => flags[from + k]).map((x) => x.id);
          events.push({
            ...pBase(g),
            type: r.type,
            dedupeKey: `${r.key}:${season}:${pid}:${g.id}`,
            significance: r.sig,
            dataBasis: "VERIFIED",
            facts: { playerId: pid, count, windowGames: Math.min(r.window, i + 1), gameIds },
            display: { player: p, count, windowGames: Math.min(r.window, i + 1), ...gameDisplay(g) },
          });
        } else if (active && count <= r.exit) {
          active = false;
        }
      }
    }

    // ---- season and career totals ----
    const running: Record<MilestoneStat, number> = { HR: 0, H: 0, RBI: 0, SB: 0, K: 0, W: 0, SV: 0 };
    if (baseline) for (const s of MILESTONE_STATS) running[s] = baselineValue(baseline, s) ?? 0;
    const entering = input.careerEntering.get(pid) ?? {};
    const careerLower = input.careerLowerBound?.has(pid) ?? false;
    const approachDone = new Set<string>();
    // A player already within range of a milestone before the first logged
    // line is reported at the season's first logged game.
    for (let i = 0; i < reg.length; i++) {
      const g = reg[i];
      const l = lines[i];
      const counted = l && !(baseline && g.date <= baseline.asOfDate);
      for (const stat of MILESTONE_STATS) {
        const before = running[stat];
        const add = counted ? lineValue(l!, stat) : 0;
        const after = before + add;
        running[stat] = after;
        if (add > 0) {
          for (const T of input.settings.seasonMilestones[stat] ?? []) {
            if (before < T && after >= T) {
              events.push({
                ...pBase(g),
                type: "SEASON_MILESTONE",
                dedupeKey: `seasonms:${season}:${pid}:${stat}:${T}`,
                significance: seasonMilestoneSig(stat, T, input.seasonLength),
                dataBasis: "DERIVED",
                facts: { playerId: pid, stat, threshold: T, total: after, lowerBound: !seasonExact },
                display: { player: p, stat, threshold: T, total: after, lowerBound: !seasonExact, ...gameDisplay(g) },
              });
            }
          }
        }
        const enter = entering[stat];
        if (enter == null) continue;
        const careerBefore = enter + before;
        const careerAfter = enter + after;
        const lowerBound = !seasonExact || careerLower;
        if (add > 0) {
          if (careerBefore === 0 && careerAfter >= 1 && !lowerBound && (stat === "HR" || stat === "H" || stat === "W" || stat === "SV")) {
            events.push({
              ...pBase(g),
              type: "FIRST_CAREER",
              dedupeKey: `first:${season}:${pid}:${stat}`,
              significance: (stat === "HR" ? 30 : 22) + (p.isRookie || p.isProspect ? 10 : 0),
              dataBasis: "DERIVED",
              facts: { playerId: pid, stat, gameId: g.id },
              display: { player: p, stat, ...gameDisplay(g) },
            });
          }
          for (const T of input.settings.careerMilestones[stat] ?? []) {
            if (careerBefore < T && careerAfter >= T) {
              events.push({
                ...pBase(g),
                type: "MILESTONE_REACHED",
                dedupeKey: `careerms:${season}:${pid}:${stat}:${T}`,
                significance: careerMilestoneSig(stat, T),
                dataBasis: "DERIVED",
                facts: { playerId: pid, stat, threshold: T, total: careerAfter, lowerBound },
                display: { player: p, stat, threshold: T, total: careerAfter, lowerBound, ...gameDisplay(g) },
              });
            }
          }
        }
        if (!lowerBound) {
          for (const T of input.settings.careerMilestones[stat] ?? []) {
            const remaining = T - careerAfter;
            const key = `${stat}:${T}`;
            if (remaining > 0 && remaining <= APPROACH_WINDOW[stat] && !approachDone.has(key)) {
              approachDone.add(key);
              events.push({
                ...pBase(g),
                type: "MILESTONE_APPROACHING",
                dedupeKey: `careerapproach:${season}:${pid}:${stat}:${T}`,
                significance: Math.max(20, careerMilestoneSig(stat, T) - 25),
                dataBasis: "DERIVED",
                facts: { playerId: pid, stat, threshold: T, total: careerAfter, remaining },
                display: { player: p, stat, threshold: T, total: careerAfter, remaining },
              });
            }
          }
        }
      }
    }

    // ---- award-race form: ace form (needs full coverage) and power pace ----
    {
      const coveredFrom = baseline ? baseline.asOfDate : null;
      const baseOk = !baseline || (baseline.outsPitched != null && baseline.earnedRuns != null);
      const coverageOk = baseOk && (priorGames === 0 || baseline != null);
      let outs = baseline?.outsPitched ?? 0;
      let er = baseline?.earnedRuns ?? 0;
      let starts = baseline?.gamesStarted ?? 0;
      let broken = !coverageOk;
      let active = false;
      const minStarts = Math.max(8, Math.round(input.seasonLength * 0.05));
      for (let i = 0; i < reg.length; i++) {
        const g = reg[i];
        if (coveredFrom && g.date <= coveredFrom) continue;
        if (!g.starterId) broken = true;
        if (g.starterId !== pid) continue;
        const l = lines[i];
        if (!l || l.outsPitched == null || l.earnedRuns == null) {
          broken = true;
          continue;
        }
        outs += l.outsPitched;
        er += l.earnedRuns;
        starts++;
        if (broken) continue;
        const e = computeEra(er, outs);
        if (e == null) continue;
        if (!active && starts >= minStarts && e <= 2.5) {
          active = true;
          events.push({
            ...pBase(g),
            type: "ACE_FORM",
            dedupeKey: `aceform:${season}:${pid}:${g.id}`,
            significance: 50,
            dataBasis: "DERIVED",
            facts: { playerId: pid, starts, outs, earnedRuns: er, era: Math.round(e * 100) / 100 },
            display: { player: p, starts, era: e.toFixed(2), innings: Math.floor(outs / 3) },
          });
        } else if (active && e >= 3.25) {
          active = false;
        }
      }
    }
    {
      let active = false;
      const minGames = Math.max(25, Math.round(input.seasonLength * 0.15));
      let hr = baseline?.homeRuns ?? 0;
      for (let i = 0; i < reg.length; i++) {
        const g = reg[i];
        const l = lines[i];
        if (l && !(baseline && g.date <= baseline.asOfDate)) hr += l.homeRuns ?? 0;
        const teamGames = records[i].wins + records[i].losses;
        if (teamGames < minGames) continue;
        const pace = hr / teamGames;
        if (!active && pace >= 0.25 && (l?.homeRuns ?? 0) > 0) {
          active = true;
          events.push({
            ...pBase(g),
            type: "POWER_PACE",
            dedupeKey: `powerpace:${season}:${pid}:${g.id}`,
            significance: 48,
            dataBasis: "DERIVED",
            facts: { playerId: pid, homeRuns: hr, teamGames, pace: Math.round(pace * input.seasonLength), lowerBound: !seasonExact },
            display: { player: p, homeRuns: hr, teamGames, pace: Math.round(pace * input.seasonLength), lowerBound: !seasonExact },
          });
        } else if (active && pace < 0.2) {
          active = false;
        }
      }
    }
  }

  return events;
}

function seasonMilestoneSig(stat: MilestoneStat, T: number, seasonLength: number): number {
  const scale = 162 / seasonLength;
  const v = T * scale;
  switch (stat) {
    case "HR":
      return v >= 60 ? 90 : v >= 50 ? 75 : v >= 40 ? 55 : v >= 30 ? 38 : 25;
    case "H":
      return v >= 200 ? 60 : v >= 150 ? 30 : 20;
    case "K":
      return v >= 300 ? 75 : v >= 250 ? 50 : v >= 200 ? 35 : 22;
    case "W":
      return v >= 20 ? 55 : v >= 15 ? 30 : 18;
    case "SV":
      return v >= 50 ? 60 : v >= 40 ? 40 : v >= 30 ? 28 : 18;
    case "SB":
      return v >= 50 ? 45 : v >= 40 ? 30 : 20;
    case "RBI":
      return v >= 120 ? 40 : 30;
  }
}

function careerMilestoneSig(stat: MilestoneStat, T: number): number {
  const top: Record<MilestoneStat, number> = { HR: 500, H: 3000, RBI: 2000, SB: 500, K: 3000, W: 300, SV: 500 };
  const ratio = T / top[stat];
  return Math.round(Math.min(98, 35 + ratio * 60));
}
