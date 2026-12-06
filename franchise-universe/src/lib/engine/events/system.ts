/**
 * System events that are derived (re-computed on every run, like detected
 * events): Opening Day, the trade deadline passing, the manager's hot seat
 * (from owner confidence after each game) and contract years.
 */
import { OWNER_EXPECTED_PCT, type OwnerExpectation } from "@/lib/domain/enums";
import { performanceScore, type HotSeatPoint, type PlayerPerfEvent } from "@/lib/engine/metrics/compute";
import { isWin, regularSeason, sortGames, type GameRecord, type PriorRecord } from "@/lib/stats/types";
import { addDays } from "@/lib/util/dates";
import type { DetectedEvent, PlayerInfo } from "./types";

/** System event types re-derived on every run (with the memory verdicts from engine/memory). */
export const DERIVED_SYSTEM_TYPES = new Set(["SEASON_OPENED", "TRADE_DEADLINE_PASSED", "HOT_SEAT", "HOT_SEAT_EASED", "CONTRACT_YEAR", "PROMISE_KEPT", "PROMISE_BROKEN", "STATEMENT_CONTRADICTED"]);

export interface SystemInput {
  seasonId: string;
  seasonYear: number;
  seasonLength: number;
  startDate: string;
  tradeDeadline: string;
  asOfDate: string;
  userTeamId: string;
  games: readonly GameRecord[];
  /** The record entered at setup (a save started mid-season). */
  prior: Pick<PriorRecord, "wins" | "losses">;
  players: Map<string, PlayerInfo>;
  hotSeat: readonly HotSeatPoint[];
  lastSeason: { wins: number; losses: number } | null;
  ownerExpectation: string;
  /** Trades in the season: date and the names acquired. */
  trades: Array<{ date: string; acquiredLabels: string[] }>;
  /** Detected events (for contract-year trends). */
  detected: readonly PlayerPerfEvent[];
}

export function detectSystemEvents(input: SystemInput): DetectedEvent[] {
  const out: DetectedEvent[] = [];
  const season = input.seasonId;
  const games = sortGames(input.games);
  const reg = regularSeason(games);
  const team = [input.userTeamId];

  // Opening Day.
  if (input.asOfDate >= input.startDate || games.length) {
    const date = games.length && games[0].date < input.startDate ? games[0].date : input.startDate;
    out.push({
      type: "SEASON_OPENED",
      dedupeKey: `opened:${season}`,
      date,
      gameId: null,
      significance: 50,
      dataBasis: "VERIFIED",
      facts: { lastWins: input.lastSeason?.wins ?? null, lastLosses: input.lastSeason?.losses ?? null, ownerExpectation: input.ownerExpectation },
      display: {},
      playerIds: [],
      teamIds: team,
    });
  }

  // Trade deadline.
  if (input.asOfDate > input.tradeDeadline) {
    const before = input.trades.filter((t) => t.date <= input.tradeDeadline);
    out.push({
      type: "TRADE_DEADLINE_PASSED",
      dedupeKey: `deadline:${season}`,
      date: addDays(input.tradeDeadline, 1),
      gameId: null,
      significance: before.length ? 45 : 30,
      dataBasis: "VERIFIED",
      facts: { trades: before.length },
      display: { acquiredLabels: before.flatMap((t) => t.acquiredLabels) },
      playerIds: [],
      teamIds: team,
    });
  }

  // Hot seat: a level rising opens or escalates; dropping to zero eases it.
  const recordOn = (date: string) => {
    const played = reg.filter((g) => g.date <= date);
    const wins = input.prior.wins + played.filter(isWin).length;
    const losses = input.prior.losses + played.length - played.filter(isWin).length;
    return { wins, losses };
  };
  const expectedPct = OWNER_EXPECTED_PCT[input.ownerExpectation as OwnerExpectation] ?? 0.5;
  let prev = 0;
  for (const p of input.hotSeat) {
    if (p.level > prev) {
      const r = recordOn(p.date);
      const played = r.wins + r.losses;
      out.push({
        type: "HOT_SEAT",
        dedupeKey: `hotseat:${season}:${p.date}:${p.level}`,
        date: p.date,
        gameId: null,
        significance: 40 + p.level * 15,
        dataBasis: "DERIVED",
        // Whether results are behind ownership's expectation decides what the
        // coverage may claim (the seat can also heat up from broken promises).
        facts: { level: p.level, wins: r.wins, losses: r.losses, belowExpectation: played > 0 && r.wins / played < expectedPct },
        display: { confidence: p.confidence },
        playerIds: [],
        teamIds: team,
      });
    } else if (p.level === 0 && prev > 0) {
      out.push({
        type: "HOT_SEAT_EASED",
        dedupeKey: `hotseateased:${season}:${p.date}`,
        date: p.date,
        gameId: null,
        significance: 35,
        dataBasis: "DERIVED",
        facts: { from: prev },
        display: { confidence: p.confidence },
        playerIds: [],
        teamIds: team,
      });
    }
    prev = p.level;
  }

  // Contract years, once the season is underway.
  const checkpoint = Math.max(12, Math.round(input.seasonLength * 0.12));
  const anchor = reg[checkpoint - 1];
  if (anchor) {
    for (const p of input.players.values()) {
      if (p.teamId !== input.userTeamId || p.contractExpiresAfter !== input.seasonYear || p.rosterStatus === "RETIRED") continue;
      const score = performanceScore(input.detected, p.id, anchor.date);
      const trend = score >= 4 ? "UP" : score <= -4 ? "DOWN" : "NEUTRAL";
      out.push({
        type: "CONTRACT_YEAR",
        dedupeKey: `contractyear:${season}:${p.id}`,
        date: anchor.date,
        gameId: null,
        significance: (p.overall ?? 0) >= 80 ? 45 : 30,
        dataBasis: "VERIFIED",
        facts: { playerId: p.id, trend },
        display: { player: { id: p.id, name: p.name, lastName: p.lastName } },
        playerIds: [p.id],
        teamIds: team,
      });
    }
  }
  return out;
}
