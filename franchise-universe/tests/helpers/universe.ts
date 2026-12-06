import type { PrismaClient } from "@/generated/prisma/client";
import type { FranchiseInput, GameInput } from "@/lib/domain/inputs";
import { runEngine, type EngineSummary } from "@/lib/server/engine/pipeline";
import { createFranchise } from "@/lib/server/franchise/create";
import { saveGame } from "@/lib/server/games/save";
import { addDays } from "@/lib/util/dates";

export interface Universe {
  franchiseId: string;
  seasonId: string;
  userTeamId: string;
  teams: Record<string, string>;
  hitters: Array<{ id: string; name: string; isRookie: boolean }>;
  pitchers: Array<{ id: string; name: string; role: string }>;
}

export const OPENING_DAY = "2026-03-26";

export async function makeUniverse(db: PrismaClient, overrides: Partial<FranchiseInput> = {}): Promise<Universe> {
  const created = await createFranchise(db, {
    saveName: "Pipeline test",
    team: { mode: "MLB", key: "BOS" },
    managerName: "Jordan Hale",
    managerPersonality: "MOTIVATOR",
    designation: "CONTENDER",
    ownerExpectation: "PLAYOFFS",
    seasonYear: 2026,
    startDate: OPENING_DAY,
    rosterMode: "GENERATED",
    seed: "pipeline-seed",
    settings: { statTracking: "COMPLETE", mediaIntensity: 60 },
    ...overrides,
  });
  const teams = await db.team.findMany({ where: { franchiseId: created.franchiseId } });
  const players = await db.player.findMany({ where: { franchiseId: created.franchiseId, rosterStatus: "ACTIVE" }, orderBy: { createdAt: "asc" } });
  return {
    ...created,
    teams: Object.fromEntries(teams.map((t) => [t.key, t.id])),
    hitters: players.filter((p) => p.position !== "SP" && p.position !== "RP").map((p) => ({ id: p.id, name: `${p.firstName} ${p.lastName}`, isRookie: p.isRookie })),
    pitchers: players.filter((p) => p.position === "SP" || p.position === "RP").map((p) => ({ id: p.id, name: `${p.firstName} ${p.lastName}`, role: p.role })),
  };
}

/** A minimal post-game entry. */
export function game(date: string, opponentId: string, runsFor: number, runsAgainst: number, extra: Partial<GameInput> = {}): GameInput {
  return { date, opponentId, isHome: true, runsFor, runsAgainst, ...extra };
}

export function day(n: number): string {
  return addDays(OPENING_DAY, n);
}

export async function log(db: PrismaClient, u: Universe, input: GameInput, opts: { gameId?: string; run?: boolean } = {}): Promise<{ gameId: string; summary: EngineSummary | null }> {
  const saved = await saveGame(db, u.franchiseId, input, { gameId: opts.gameId });
  if (opts.run === false) return { gameId: saved.gameId, summary: null };
  const result = await runEngine(db, u.franchiseId);
  if (!result.ok) throw new Error(`engine failed: ${result.error}`);
  return { gameId: saved.gameId, summary: result.summary };
}

export async function run(db: PrismaClient, u: Universe): Promise<EngineSummary> {
  const result = await runEngine(db, u.franchiseId);
  if (!result.ok) throw new Error(`engine failed: ${result.error}`);
  return result.summary;
}

/** Everything the engine derives, normalized (no timestamps), for idempotence checks. */
export async function derivedState(db: PrismaClient, franchiseId: string) {
  const [events, articles, posts, storylines, devs, changes, games, memory, hashtags] = await Promise.all([
    db.narrativeEvent.findMany({ where: { franchiseId }, orderBy: { id: "asc" }, select: { id: true, dedupeKey: true, factsHash: true, status: true, covered: true, retroactive: true } }),
    db.article.findMany({ where: { franchiseId }, orderBy: { id: "asc" }, select: { id: true, dedupeKey: true, retracted: true, correctionNote: true, read: true, headline: true, body: true } }),
    db.socialPost.findMany({ where: { franchiseId }, orderBy: { id: "asc" }, select: { id: true, dedupeKey: true, hidden: true, body: true, minute: true } }),
    db.storyline.findMany({ where: { franchiseId }, orderBy: { id: "asc" }, select: { id: true, arcKey: true, status: true, importance: true, title: true, description: true } }),
    db.storylineDevelopment.findMany({ where: { franchiseId }, orderBy: { id: "asc" }, select: { id: true, dedupeKey: true, invalidated: true, body: true, storylineId: true } }),
    db.metricChange.findMany({ where: { franchiseId }, orderBy: { id: "asc" }, select: { id: true, dedupeKey: true, voided: true, delta: true } }),
    db.game.findMany({ where: { franchiseId }, orderBy: { id: "asc" }, select: { id: true, revision: true, coveredRevision: true } }),
    db.memoryFact.findMany({ where: { franchiseId }, orderBy: { id: "asc" }, select: { id: true, status: true, verdictNote: true } }),
    db.postHashtag.count({ where: { post: { franchiseId } } }),
  ]);
  return { events, articles, posts, storylines, devs, changes, games, memory, hashtags };
}

export function liveArticles(db: PrismaClient, franchiseId: string, prefix?: string) {
  return db.article.findMany({ where: { franchiseId, retracted: false, ...(prefix ? { dedupeKey: { startsWith: prefix } } : {}) }, orderBy: [{ date: "asc" }, { createdAt: "asc" }] });
}
