/**
 * Player statistics from logged lines.
 *
 * What a number means depends on how the universe tracks stats:
 *  - COMPLETE: every player line is logged for every game, so totals are the
 *    real totals and a game with no line means the player didn't appear.
 *  - NOTABLE: only notable performances are logged, so counting totals are
 *    lower bounds ("at least") and rate stats describe logged games only.
 * Season baselines (entered by hand when tracking starts mid-season) cover
 * every game up to and including their asOfDate; logged lines on or before
 * that date are assumed to be inside the baseline and are not added again.
 */
import { era, battingAvg } from "@/lib/util/format";
import { sortGames, type GameRecord, type PlayerLine } from "./types";

export type StatTrackingMode = "NOTABLE" | "COMPLETE";

export interface SeasonBaseline {
  asOfDate: string;
  games: number | null;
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
  gamesStarted: number | null;
  outsPitched: number | null;
  earnedRuns: number | null;
  hitsAllowed: number | null;
  walksAllowed: number | null;
  strikeoutsPitched: number | null;
  wins: number | null;
  losses: number | null;
  saves: number | null;
}

export interface BattingTotals {
  games: number;
  atBats: number;
  hits: number;
  doubles: number;
  triples: number;
  homeRuns: number;
  rbi: number;
  runs: number;
  walks: number;
  strikeouts: number;
  stolenBases: number;
  /** Over lines where at-bats were entered. */
  avg: number | null;
}

export interface PitchingTotals {
  appearances: number;
  starts: number;
  outs: number;
  hitsAllowed: number;
  earnedRuns: number;
  walks: number;
  strikeouts: number;
  homeRunsAllowed: number;
  wins: number;
  losses: number;
  saves: number;
  holds: number;
  blownSaves: number;
  qualityStarts: number;
  era: number | null;
  whip: number | null;
}

export interface PlayerSeasonStats {
  playerId: string;
  batting: BattingTotals | null;
  pitching: PitchingTotals | null;
  linesLogged: number;
  playerOfGame: number;
  tagCounts: Record<string, number>;
  usedBaseline: boolean;
}

export function hasBatting(line: PlayerLine): boolean {
  return (
    line.atBats != null ||
    line.hits != null ||
    line.homeRuns != null ||
    line.rbi != null ||
    line.runs != null ||
    line.walks != null ||
    line.stolenBases != null ||
    line.doubles != null ||
    line.triples != null
  );
}

export function hasPitching(line: PlayerLine): boolean {
  return (
    line.pitchingStart ||
    line.outsPitched != null ||
    line.earnedRuns != null ||
    line.strikeoutsPitched != null ||
    line.hitsAllowed != null ||
    (line.decision != null && line.decision !== "")
  );
}

export function isQualityStart(line: PlayerLine): boolean {
  return line.pitchingStart && (line.outsPitched ?? 0) >= 18 && line.earnedRuns != null && line.earnedRuns <= 3;
}

const n = (v: number | null | undefined) => v ?? 0;

export function aggregatePlayerSeason(
  games: readonly GameRecord[],
  playerId: string,
  baseline?: SeasonBaseline | null,
): PlayerSeasonStats {
  const bat: BattingTotals = { games: 0, atBats: 0, hits: 0, doubles: 0, triples: 0, homeRuns: 0, rbi: 0, runs: 0, walks: 0, strikeouts: 0, stolenBases: 0, avg: null };
  const pit: PitchingTotals = { appearances: 0, starts: 0, outs: 0, hitsAllowed: 0, earnedRuns: 0, walks: 0, strikeouts: 0, homeRunsAllowed: 0, wins: 0, losses: 0, saves: 0, holds: 0, blownSaves: 0, qualityStarts: 0, era: null, whip: null };
  let batSeen = false;
  let pitSeen = false;
  let hitsWithAb = 0;
  let abForAvg = 0;
  let erOuts = 0;
  let erForEra = 0;
  let whipOuts = 0;
  let whipBaserunners = 0;
  let linesLogged = 0;
  let playerOfGame = 0;
  const tagCounts: Record<string, number> = {};

  if (baseline) {
    const hasBat = [baseline.atBats, baseline.hits, baseline.homeRuns, baseline.rbi].some((v) => v != null);
    const hasPit = [baseline.outsPitched, baseline.strikeoutsPitched, baseline.wins, baseline.saves].some((v) => v != null);
    if (hasBat) {
      batSeen = true;
      bat.games += n(baseline.games);
      bat.atBats += n(baseline.atBats);
      bat.hits += n(baseline.hits);
      bat.doubles += n(baseline.doubles);
      bat.triples += n(baseline.triples);
      bat.homeRuns += n(baseline.homeRuns);
      bat.rbi += n(baseline.rbi);
      bat.runs += n(baseline.runs);
      bat.walks += n(baseline.walks);
      bat.strikeouts += n(baseline.strikeouts);
      bat.stolenBases += n(baseline.stolenBases);
      if (baseline.atBats != null && baseline.hits != null) {
        hitsWithAb += baseline.hits;
        abForAvg += baseline.atBats;
      }
    }
    if (hasPit) {
      pitSeen = true;
      pit.appearances += n(baseline.games);
      pit.starts += n(baseline.gamesStarted);
      pit.outs += n(baseline.outsPitched);
      pit.earnedRuns += n(baseline.earnedRuns);
      pit.hitsAllowed += n(baseline.hitsAllowed);
      pit.walks += n(baseline.walksAllowed);
      pit.strikeouts += n(baseline.strikeoutsPitched);
      pit.wins += n(baseline.wins);
      pit.losses += n(baseline.losses);
      pit.saves += n(baseline.saves);
      if (baseline.outsPitched != null && baseline.earnedRuns != null) {
        erOuts += baseline.outsPitched;
        erForEra += baseline.earnedRuns;
      }
      if (baseline.outsPitched != null && baseline.hitsAllowed != null && baseline.walksAllowed != null) {
        whipOuts += baseline.outsPitched;
        whipBaserunners += baseline.hitsAllowed + baseline.walksAllowed;
      }
    }
  }

  for (const g of sortGames(games)) {
    if (g.playerOfGameId === playerId && !(baseline && g.date <= baseline.asOfDate)) playerOfGame++;
    const line = g.lines.find((l) => l.playerId === playerId);
    if (!line) continue;
    if (baseline && g.date <= baseline.asOfDate) continue;
    linesLogged++;
    for (const tag of line.tags) tagCounts[tag] = (tagCounts[tag] ?? 0) + 1;
    if (hasBatting(line)) {
      batSeen = true;
      bat.games++;
      bat.atBats += n(line.atBats);
      bat.hits += n(line.hits);
      bat.doubles += n(line.doubles);
      bat.triples += n(line.triples);
      bat.homeRuns += n(line.homeRuns);
      bat.rbi += n(line.rbi);
      bat.runs += n(line.runs);
      bat.walks += n(line.walks);
      bat.strikeouts += n(line.strikeouts);
      bat.stolenBases += n(line.stolenBases);
      if (line.atBats != null) {
        abForAvg += line.atBats;
        hitsWithAb += n(line.hits);
      }
    }
    if (hasPitching(line)) {
      pitSeen = true;
      pit.appearances++;
      if (line.pitchingStart) pit.starts++;
      pit.outs += n(line.outsPitched);
      pit.hitsAllowed += n(line.hitsAllowed);
      pit.earnedRuns += n(line.earnedRuns);
      pit.walks += n(line.walksAllowed);
      pit.strikeouts += n(line.strikeoutsPitched);
      pit.homeRunsAllowed += n(line.homeRunsAllowed);
      if (line.decision === "W") pit.wins++;
      if (line.decision === "L") pit.losses++;
      if (line.decision === "S") pit.saves++;
      if (line.decision === "H") pit.holds++;
      if (line.decision === "BS") pit.blownSaves++;
      if (isQualityStart(line)) pit.qualityStarts++;
      if (line.outsPitched != null && line.earnedRuns != null) {
        erOuts += line.outsPitched;
        erForEra += line.earnedRuns;
      }
      if (line.outsPitched != null && line.hitsAllowed != null && line.walksAllowed != null) {
        whipOuts += line.outsPitched;
        whipBaserunners += line.hitsAllowed + line.walksAllowed;
      }
    }
  }

  bat.avg = battingAvg(hitsWithAb, abForAvg);
  pit.era = era(erForEra, erOuts);
  pit.whip = whipOuts > 0 ? whipBaserunners / (whipOuts / 3) : null;

  return {
    playerId,
    batting: batSeen ? bat : null,
    pitching: pitSeen ? pit : null,
    linesLogged,
    playerOfGame,
    tagCounts,
    usedBaseline: Boolean(baseline),
  };
}

// ---------------------------------------------------------------------------
// Milestone stats: running totals by game
// ---------------------------------------------------------------------------

export type MilestoneStat = "HR" | "H" | "RBI" | "SB" | "K" | "W" | "SV";

export const MILESTONE_STAT_LABEL: Record<MilestoneStat, { singular: string; plural: string }> = {
  HR: { singular: "home run", plural: "home runs" },
  H: { singular: "hit", plural: "hits" },
  RBI: { singular: "RBI", plural: "RBI" },
  SB: { singular: "stolen base", plural: "stolen bases" },
  K: { singular: "strikeout", plural: "strikeouts" },
  W: { singular: "win", plural: "wins" },
  SV: { singular: "save", plural: "saves" },
};

export const MILESTONE_STATS: MilestoneStat[] = ["HR", "H", "RBI", "SB", "K", "W", "SV"];

export function lineValue(line: PlayerLine, stat: MilestoneStat): number {
  switch (stat) {
    case "HR":
      return n(line.homeRuns);
    case "H":
      return n(line.hits);
    case "RBI":
      return n(line.rbi);
    case "SB":
      return n(line.stolenBases);
    case "K":
      return n(line.strikeoutsPitched);
    case "W":
      return line.decision === "W" ? 1 : 0;
    case "SV":
      return line.decision === "S" ? 1 : 0;
  }
}

export function baselineValue(b: SeasonBaseline, stat: MilestoneStat): number | null {
  switch (stat) {
    case "HR":
      return b.homeRuns;
    case "H":
      return b.hits;
    case "RBI":
      return b.rbi;
    case "SB":
      return b.stolenBases;
    case "K":
      return b.strikeoutsPitched;
    case "W":
      return b.wins;
    case "SV":
      return b.saves;
  }
}

export interface CareerBaseline {
  /** Totals entering this season year. */
  year: number;
  values: Partial<Record<MilestoneStat, number | null>>;
}

// ---------------------------------------------------------------------------
// Coverage: whether a stat claim is backed by complete data
// ---------------------------------------------------------------------------

/**
 * Starts made by a pitcher among the given games, in order, plus whether every
 * game in the range has a recorded starter (so none of that pitcher's starts is missing).
 */
export function pitcherStarts(games: readonly GameRecord[], pitcherId: string) {
  const ordered = sortGames(games);
  const starts: Array<{ game: GameRecord; line: PlayerLine | null; index: number }> = [];
  ordered.forEach((g, index) => {
    if (g.starterId === pitcherId) {
      starts.push({ game: g, line: g.lines.find((l) => l.playerId === pitcherId) ?? null, index });
    }
  });
  return { ordered, starts };
}

/** True when every game from index a to b (inclusive) has a starter recorded. */
export function startersCovered(ordered: readonly GameRecord[], a: number, b: number): boolean {
  for (let i = a; i <= b; i++) if (!ordered[i]?.starterId) return false;
  return true;
}
