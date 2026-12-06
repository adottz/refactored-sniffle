import { factsHash, type DetectedEvent, type DetectionInput } from "@/lib/engine/events";
import type { ArcContext, ArcEvent } from "@/lib/engine/storylines";
import { isWin, regularSeason, sortGames } from "@/lib/stats/types";

export function toArcEvents(events: DetectedEvent[], extra: ArcEvent[] = []): ArcEvent[] {
  return [
    ...events.map((e, i) => ({
      id: `${e.dedupeKey}#${factsHash(e.facts)}`,
      type: e.type,
      dedupeKey: e.dedupeKey,
      factsHash: factsHash(e.facts),
      date: e.date,
      gameId: e.gameId,
      significance: e.significance,
      facts: e.facts,
      display: e.display,
      playerIds: e.playerIds,
      teamIds: e.teamIds,
      origin: "DETECTED",
      order: i,
    })),
    ...extra,
  ];
}

export function actionEvent(fields: Partial<ArcEvent> & { type: string; date: string; dedupeKey: string }): ArcEvent {
  return {
    id: fields.dedupeKey,
    factsHash: "h",
    gameId: null,
    significance: 50,
    facts: {},
    display: {},
    playerIds: [],
    teamIds: [],
    origin: "ACTION",
    order: 0,
    ...fields,
  };
}

export function arcContext(input: DetectionInput, overrides: Partial<ArcContext> = {}): ArcContext {
  const games = sortGames(input.games);
  const last = games[games.length - 1]?.date ?? "2026-04-01";
  return {
    seasonId: input.seasonId,
    seasonYear: input.seasonYear,
    seasonLength: input.seasonLength,
    userTeamId: input.userTeamId,
    team: { id: "BOS", name: "Boston Red Sox", short: "Red Sox", abbr: "BOS", city: "Boston" },
    managerName: "Sam Ortiz",
    designation: input.designation,
    players: input.players,
    teams: input.teams,
    asOfDate: last,
    seasonEndDate: null,
    overrides: new Map(),
    gameOrder: new Map(games.map((g, i) => [g.id, i])),
    results: regularSeason(games).map((g) => ({ gameId: g.id, date: g.date, opponentId: g.opponentId, won: isWin(g) })),
    ...overrides,
  };
}
