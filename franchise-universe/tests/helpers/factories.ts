import type { GameRecord, PlayerLine } from "@/lib/stats/types";
import { addDays } from "@/lib/util/dates";

let counter = 0;

export function line(playerId: string, fields: Partial<PlayerLine> = {}): PlayerLine {
  return {
    playerId,
    atBats: null,
    hits: null,
    doubles: null,
    triples: null,
    homeRuns: null,
    rbi: null,
    runs: null,
    walks: null,
    strikeouts: null,
    stolenBases: null,
    pitchingStart: false,
    outsPitched: null,
    hitsAllowed: null,
    runsAllowed: null,
    earnedRuns: null,
    walksAllowed: null,
    strikeoutsPitched: null,
    homeRunsAllowed: null,
    pitchCount: null,
    decision: null,
    errors: null,
    tags: [],
    note: null,
    ...fields,
  };
}

export function game(fields: Partial<GameRecord> & { runsFor: number; runsAgainst: number }): GameRecord {
  counter++;
  return {
    id: fields.id ?? `g${String(counter).padStart(4, "0")}`,
    date: fields.date ?? "2026-04-01",
    seq: 1,
    createdAt: counter,
    opponentId: "NYY",
    isHome: true,
    innings: 9,
    gameType: "REGULAR",
    postseasonRound: null,
    seriesGameNumber: null,
    seriesLength: null,
    isWalkOff: false,
    comebackDeficit: null,
    blownLeadSize: null,
    blownSave: false,
    blownSaveById: null,
    hits: null,
    errors: null,
    opponentHits: null,
    noHitter: false,
    perfectGame: false,
    noHitterAgainst: false,
    playerOfGameId: null,
    starterId: null,
    moments: [],
    summary: null,
    lines: [],
    ...fields,
  };
}

/**
 * Builds a run of games from a W/L string ("WWLW"), one per day from a start
 * date. Wins are 5-3, losses 2-4 unless overridden.
 */
export function results(pattern: string, opts: { start?: string; opponentId?: string; isHome?: boolean } = {}): GameRecord[] {
  const start = opts.start ?? "2026-04-01";
  return [...pattern].map((c, i) =>
    game({
      date: addDays(start, i),
      runsFor: c === "W" ? 5 : 2,
      runsAgainst: c === "W" ? 3 : 4,
      opponentId: opts.opponentId ?? "NYY",
      isHome: opts.isHome ?? true,
    }),
  );
}
