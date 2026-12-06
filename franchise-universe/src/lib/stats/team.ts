/**
 * Team calculations from logged games: record, streaks, splits, series,
 * head-to-head. Everything here is recomputed from scratch on every read, so a
 * corrected or deleted game can never leave stale totals behind.
 */
import { POSTSEASON_DEFAULT_LENGTH, type PostseasonRound } from "@/lib/domain/enums";
import { isWin, margin, sortGames, type GameRecord, type PriorRecord, NO_PRIOR } from "./types";

export interface WL {
  wins: number;
  losses: number;
}

export interface TeamRecord {
  wins: number;
  losses: number;
  pct: number;
  gamesPlayed: number;
  loggedGames: number;
  /** Null when part of the season was entered as a record without runs. */
  runsFor: number | null;
  runsAgainst: number | null;
  runDiff: number | null;
  /** Splits below cover logged games only. */
  home: WL;
  away: WL;
  last10: WL;
  oneRun: WL;
  extraInnings: WL;
  blowouts: WL;
  shutoutsFor: number;
  shutoutsAgainst: number;
  streak: number;
  longestWinStreak: number;
  longestLosingStreak: number;
  /** True when a starting record was entered, so splits don't cover the whole season. */
  hasPrior: boolean;
}

const emptyWL = (): WL => ({ wins: 0, losses: 0 });

function addResult(wl: WL, win: boolean) {
  if (win) wl.wins++;
  else wl.losses++;
}

export function pctOf(wl: WL): number {
  const g = wl.wins + wl.losses;
  return g === 0 ? 0 : wl.wins / g;
}

/**
 * Signed streak after each game, continuing the streak the team carried into
 * tracking (prior.streak) when the first logged results extend it.
 */
export function streakTimeline(games: readonly GameRecord[], priorStreak = 0): number[] {
  let s = priorStreak;
  return games.map((g) => {
    if (isWin(g)) s = s > 0 ? s + 1 : 1;
    else s = s < 0 ? s - 1 : -1;
    return s;
  });
}

/**
 * Index of the game where the streak in effect after game i began, or -1 when
 * it began before tracking (it continued the prior streak). A streak of length
 * k after game i covers games i-k+1 .. i.
 */
export function streakStartIndex(timeline: readonly number[], i: number): number {
  const start = i - Math.abs(timeline[i]) + 1;
  return start < 0 ? -1 : start;
}

export function computeTeamRecord(
  regularGames: readonly GameRecord[],
  prior: PriorRecord = NO_PRIOR,
  opts: { blowoutMargin?: number } = {},
): TeamRecord {
  const games = sortGames(regularGames);
  const blowoutMargin = opts.blowoutMargin ?? 8;
  const hasPrior = prior.wins + prior.losses > 0;

  let wins = prior.wins;
  let losses = prior.losses;
  const runsKnown = !hasPrior || (prior.runsFor != null && prior.runsAgainst != null);
  let runsFor = hasPrior ? (prior.runsFor ?? 0) : 0;
  let runsAgainst = hasPrior ? (prior.runsAgainst ?? 0) : 0;

  const home = emptyWL();
  const away = emptyWL();
  const oneRun = emptyWL();
  const extraInnings = emptyWL();
  const blowouts = emptyWL();
  let shutoutsFor = 0;
  let shutoutsAgainst = 0;

  for (const g of games) {
    const win = isWin(g);
    if (win) wins++;
    else losses++;
    runsFor += g.runsFor;
    runsAgainst += g.runsAgainst;
    addResult(g.isHome ? home : away, win);
    if (margin(g) === 1) addResult(oneRun, win);
    if (g.innings > 9) addResult(extraInnings, win);
    if (margin(g) >= blowoutMargin) addResult(blowouts, win);
    if (g.runsAgainst === 0) shutoutsFor++;
    if (g.runsFor === 0) shutoutsAgainst++;
  }

  const timeline = streakTimeline(games, prior.streak);
  const streak = timeline.length ? timeline[timeline.length - 1] : prior.streak;
  let longestWin = Math.max(0, prior.streak);
  let longestLose = Math.max(0, -prior.streak);
  for (const s of timeline) {
    if (s > longestWin) longestWin = s;
    if (-s > longestLose) longestLose = -s;
  }

  const last10 = emptyWL();
  for (const g of games.slice(-10)) addResult(last10, isWin(g));

  return {
    wins,
    losses,
    pct: wins + losses === 0 ? 0 : wins / (wins + losses),
    gamesPlayed: wins + losses,
    loggedGames: games.length,
    runsFor: runsKnown ? runsFor : null,
    runsAgainst: runsKnown ? runsAgainst : null,
    runDiff: runsKnown ? runsFor - runsAgainst : null,
    home,
    away,
    last10,
    oneRun,
    extraInnings,
    blowouts,
    shutoutsFor,
    shutoutsAgainst,
    streak,
    longestWinStreak: longestWin,
    longestLosingStreak: longestLose,
    hasPrior,
  };
}

/** Record (including the prior record) after each logged game. */
export function recordTimeline(games: readonly GameRecord[], prior: PriorRecord = NO_PRIOR): WL[] {
  let wins = prior.wins;
  let losses = prior.losses;
  return games.map((g) => {
    if (isWin(g)) wins++;
    else losses++;
    return { wins, losses };
  });
}

// ---------------------------------------------------------------------------
// Series
// ---------------------------------------------------------------------------

export type SeriesResult = "SWEEP_FOR" | "SWEEP_AGAINST" | "WON" | "LOST" | "SPLIT" | "IN_PROGRESS";

export interface SeriesInfo {
  /** Id of the first game: a stable key for the series. */
  key: string;
  opponentId: string;
  isHome: boolean;
  gameType: string;
  postseasonRound: string | null;
  gameIds: string[];
  startDate: string;
  endDate: string;
  wins: number;
  losses: number;
  complete: boolean;
  scheduledLength: number | null;
  result: SeriesResult;
}

function sameSeriesSlot(prev: GameRecord, g: GameRecord): boolean {
  if (prev.gameType !== g.gameType) return false;
  if (prev.opponentId !== g.opponentId) return false;
  if (g.gameType === "POSTSEASON") return prev.postseasonRound === g.postseasonRound;
  if (prev.isHome !== g.isHome) return false;
  // An explicit "game 1" or a game number that doesn't increase starts a new set.
  if (g.seriesGameNumber != null) {
    if (g.seriesGameNumber === 1) return false;
    if (prev.seriesGameNumber != null && g.seriesGameNumber <= prev.seriesGameNumber) return false;
  }
  return true;
}

export function computeSeries(allGames: readonly GameRecord[]): SeriesInfo[] {
  const games = sortGames(allGames);
  const groups: GameRecord[][] = [];
  for (const g of games) {
    const current = groups[groups.length - 1];
    const prev = current?.[current.length - 1];
    const cap = current ? seriesCap(current) : null;
    if (current && prev && sameSeriesSlot(prev, g) && (cap == null || current.length < cap)) {
      current.push(g);
    } else {
      groups.push([g]);
    }
  }

  return groups.map((group, idx) => {
    const first = group[0];
    const last = group[group.length - 1];
    const wins = group.filter(isWin).length;
    const losses = group.length - wins;
    const scheduledLength = seriesCap(group);
    let complete: boolean;
    if (first.gameType === "POSTSEASON") {
      const length = scheduledLength ?? 7;
      const needed = Math.floor(length / 2) + 1;
      complete = wins >= needed || losses >= needed;
    } else {
      complete =
        idx < groups.length - 1 ||
        (scheduledLength != null && group.length >= scheduledLength) ||
        (last.seriesGameNumber != null && last.seriesLength != null && last.seriesGameNumber >= last.seriesLength);
    }
    let result: SeriesResult = "IN_PROGRESS";
    if (complete) {
      if (group.length >= 2 && losses === 0) result = "SWEEP_FOR";
      else if (group.length >= 2 && wins === 0) result = "SWEEP_AGAINST";
      else if (wins > losses) result = "WON";
      else if (losses > wins) result = "LOST";
      else result = "SPLIT";
    }
    return {
      key: first.id,
      opponentId: first.opponentId,
      isHome: first.isHome,
      gameType: first.gameType,
      postseasonRound: first.postseasonRound,
      gameIds: group.map((g) => g.id),
      startDate: first.date,
      endDate: last.date,
      wins,
      losses,
      complete,
      scheduledLength,
      result,
    };
  });
}

/** Scheduled length of a series if known from the games or postseason defaults. */
function seriesCap(group: readonly GameRecord[]): number | null {
  for (const g of group) {
    if (g.seriesLength != null && g.seriesLength > 0) return g.seriesLength;
  }
  const first = group[0];
  if (first.gameType === "POSTSEASON" && first.postseasonRound) {
    return POSTSEASON_DEFAULT_LENGTH[first.postseasonRound as PostseasonRound] ?? 7;
  }
  return null;
}

export function headToHead(games: readonly GameRecord[]): Map<string, WL> {
  const map = new Map<string, WL>();
  for (const g of games) {
    const wl = map.get(g.opponentId) ?? emptyWL();
    addResult(wl, isWin(g));
    map.set(g.opponentId, wl);
  }
  return map;
}

/** Wins and losses over the last n logged games. */
export function lastN(games: readonly GameRecord[], n: number): WL {
  const wl = emptyWL();
  for (const g of sortGames(games).slice(-n)) addResult(wl, isWin(g));
  return wl;
}
