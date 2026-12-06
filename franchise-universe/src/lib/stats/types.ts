/**
 * Plain data shapes the stat calculations and event detectors work on.
 * They are built from database rows by src/lib/server/snapshot.ts and contain
 * nothing but what the user entered.
 */

export interface PlayerLine {
  playerId: string;
  atBats: number | null;
  hits: number | null;
  doubles: number | null;
  triples: number | null;
  homeRuns: number | null;
  rbi: number | null;
  runs: number | null;
  walks: number | null;
  strikeouts: number | null;
  stolenBases: number | null;
  pitchingStart: boolean;
  outsPitched: number | null;
  hitsAllowed: number | null;
  runsAllowed: number | null;
  earnedRuns: number | null;
  walksAllowed: number | null;
  strikeoutsPitched: number | null;
  homeRunsAllowed: number | null;
  pitchCount: number | null;
  decision: string | null;
  errors: number | null;
  tags: string[];
  note: string | null;
}

export interface GameRecord {
  id: string;
  date: string;
  seq: number;
  /** Real-world creation time in ms; breaks ties between same-day games. */
  createdAt: number;
  opponentId: string;
  isHome: boolean;
  runsFor: number;
  runsAgainst: number;
  innings: number;
  gameType: string;
  postseasonRound: string | null;
  seriesGameNumber: number | null;
  seriesLength: number | null;
  isWalkOff: boolean;
  comebackDeficit: number | null;
  blownLeadSize: number | null;
  blownSave: boolean;
  blownSaveById: string | null;
  hits: number | null;
  errors: number | null;
  opponentHits: number | null;
  noHitter: boolean;
  perfectGame: boolean;
  noHitterAgainst: boolean;
  playerOfGameId: string | null;
  starterId: string | null;
  moments: string[];
  summary: string | null;
  lines: PlayerLine[];
}

export interface PriorRecord {
  wins: number;
  losses: number;
  /** Signed: +3 = three straight wins entering tracking. */
  streak: number;
  runsFor: number | null;
  runsAgainst: number | null;
}

export const NO_PRIOR: PriorRecord = { wins: 0, losses: 0, streak: 0, runsFor: null, runsAgainst: null };

export function isWin(g: Pick<GameRecord, "runsFor" | "runsAgainst">): boolean {
  return g.runsFor > g.runsAgainst;
}

export function margin(g: Pick<GameRecord, "runsFor" | "runsAgainst">): number {
  return Math.abs(g.runsFor - g.runsAgainst);
}

/** Chronological order: date, then doubleheader sequence, then entry time. */
export function sortGames<T extends Pick<GameRecord, "date" | "seq" | "createdAt" | "id">>(games: readonly T[]): T[] {
  return games.slice().sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    if (a.seq !== b.seq) return a.seq - b.seq;
    if (a.createdAt !== b.createdAt) return a.createdAt - b.createdAt;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

export function regularSeason<T extends Pick<GameRecord, "gameType">>(games: readonly T[]): T[] {
  return games.filter((g) => g.gameType !== "POSTSEASON");
}

export function postseason<T extends Pick<GameRecord, "gameType">>(games: readonly T[]): T[] {
  return games.filter((g) => g.gameType === "POSTSEASON");
}
