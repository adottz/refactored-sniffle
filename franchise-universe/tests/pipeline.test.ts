/**
 * The engine end to end against a real database: logging, correcting and
 * deleting games, backfills, season completion, and the guarantee that a run
 * with nothing new changes nothing.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { deleteGame, GameEntryError, saveGame } from "@/lib/server/games/save";
import { EARLIER_GAMES_NOTE } from "@/lib/server/engine/pipeline";
import { createTestDb } from "./helpers/test-db";
import { day, derivedState, game, liveArticles, log, makeUniverse, OPENING_DAY, run, type Universe } from "./helpers/universe";

let db: PrismaClient;
let cleanup: () => Promise<void>;
let u: Universe;

beforeEach(async () => {
  ({ db, cleanup } = await createTestDb());
  u = await makeUniverse(db);
  await run(db, u);
});

afterEach(async () => {
  await cleanup();
});

/** Three home wins over the Yankees, then the next game on the road in Tampa Bay. */
async function yankeesSweep(): Promise<string[]> {
  const ids: string[] = [];
  ids.push((await log(db, u, game(day(0), u.teams.NYY, 5, 2))).gameId);
  ids.push((await log(db, u, game(day(1), u.teams.NYY, 6, 3))).gameId);
  ids.push((await log(db, u, game(day(2), u.teams.NYY, 4, 3, { isWalkOff: true }))).gameId);
  return ids;
}

/** An event's facts, as stored in its payload. */
function facts(e: { payload: string }): Record<string, unknown> {
  return (JSON.parse(e.payload) as { facts: Record<string, unknown> }).facts;
}

function events(type?: string) {
  return db.narrativeEvent.findMany({ where: { franchiseId: u.franchiseId, ...(type ? { type } : {}) }, orderBy: [{ date: "asc" }, { createdAt: "asc" }] });
}

async function recapOf(gameId: string) {
  const live = await liveArticles(db, u.franchiseId, `recap:${gameId}#`);
  expect(live).toHaveLength(1);
  return live[0];
}

describe("logging games", () => {
  it("derives events, storylines, coverage and posts, and a second run changes nothing", async () => {
    const ids = await yankeesSweep();
    const streak = (await events("WIN_STREAK")).filter((e) => e.status === "ACTIVE");
    expect(streak).toHaveLength(1);
    expect(facts(streak[0]).length).toBe(3);
    expect((await events("WALK_OFF_WIN")).map((e) => e.status)).toEqual(["ACTIVE"]);

    const arcs = await db.storyline.findMany({ where: { franchiseId: u.franchiseId } });
    expect(arcs.some((a) => a.type === "MOMENTUM" && a.status !== "ARCHIVED")).toBe(true);

    for (const id of ids) await recapOf(id);
    const posts = await db.socialPost.count({ where: { franchiseId: u.franchiseId, hidden: false } });
    expect(posts).toBeGreaterThan(0);

    const before = JSON.stringify(await derivedState(db, u.franchiseId));
    const again = await run(db, u);
    expect(again.events).toEqual({ inserted: 0, invalidated: 0, reactivated: 0 });
    expect(again.articles).toEqual({ written: 0, rewritten: 0, updated: 0, retracted: 0, restored: 0 });
    expect(again.posts).toBe(0);
    expect(JSON.stringify(await derivedState(db, u.franchiseId))).toBe(before);
  });

  it("a series detected after the fact updates the earlier recap in place: same article, no note, read state kept", async () => {
    const ids = await yankeesSweep();
    const before = await recapOf(ids[2]);
    await db.article.update({ where: { id: before.id }, data: { read: true } });

    // The series is only known to be over once the next opponent comes up.
    const { summary } = await log(db, u, game(day(3), u.teams.TB, 1, 11, { isHome: false }));
    expect(summary!.articles.updated).toBeGreaterThanOrEqual(1);
    const sweep = (await events("SWEEP")).filter((e) => e.status === "ACTIVE");
    expect(sweep).toHaveLength(1);
    expect(facts(sweep[0]).wins).toBe(3);

    const after = await recapOf(ids[2]);
    expect(after.id).toBe(before.id);
    expect(after.correctionNote).toBeNull();
    expect(after.read).toBe(true);
    expect(after.dedupeKey).not.toBe(before.dedupeKey);
    expect(after.body).toContain("Red Sox vs. Yankees");
    // Nothing about the game itself changed, so nothing was retracted.
    const retracted = await db.article.count({ where: { franchiseId: u.franchiseId, retracted: true } });
    expect(retracted).toBe(0);
  });
});

describe("correcting a game", () => {
  it("corrects the edited game's recap visibly, updates later pieces silently, and undoing it restores the original coverage", async () => {
    const ids = await yankeesSweep();
    const g4 = (await log(db, u, game(day(3), u.teams.TB, 7, 5, { isHome: false }))).gameId;
    const original3 = await recapOf(ids[2]);
    const original4 = await recapOf(g4);
    await db.article.update({ where: { id: original4.id }, data: { read: true } });
    const oldPostKeys = (await db.socialPost.findMany({ where: { franchiseId: u.franchiseId, hidden: false, dedupeKey: { startsWith: `post:game:${ids[2]}` } } })).map((p) => p.id);
    expect(oldPostKeys.length).toBeGreaterThan(0);

    // Game 3 was actually a one-run loss in New York.
    const corrected = game(day(2), u.teams.NYY, 3, 4, { isHome: false });
    const { summary } = await log(db, u, corrected, { gameId: ids[2] });
    expect(summary!.events.invalidated).toBeGreaterThan(0);
    expect(summary!.articles.rewritten).toBeGreaterThan(0);

    const recap3 = await recapOf(ids[2]);
    expect(recap3.id).not.toBe(original3.id);
    expect(recap3.correctionNote).toBe("Corrected after the game was edited.");
    expect(recap3.headline).toMatch(/Yankees/);
    const old3 = await db.article.findUniqueOrThrow({ where: { id: original3.id } });
    expect(old3.retracted).toBe(true);
    expect(old3.correctionNote).toBe("Superseded by a corrected version.");

    // The next recap only changed because the record before it changed: a quiet update, read state kept.
    const recap4 = await recapOf(g4);
    expect(recap4.correctionNote).toBe(EARLIER_GAMES_NOTE);
    expect(recap4.read).toBe(true);
    expect(recap4.body).toContain("3-1");

    // The walk-off and the three-game sweep are gone; the old reactions are hidden.
    expect((await events("WALK_OFF_WIN")).map((e) => e.status)).toEqual(["INVALIDATED"]);
    const sweeps = await events("SWEEP");
    expect(sweeps.find((e) => facts(e).wins === 3)?.status).toBe("INVALIDATED");
    expect(sweeps.find((e) => facts(e).wins === 2)?.status).toBe("ACTIVE");
    const hidden = await db.socialPost.findMany({ where: { id: { in: oldPostKeys } } });
    expect(hidden.every((p) => p.hidden)).toBe(true);
    const fresh = await db.socialPost.count({ where: { franchiseId: u.franchiseId, hidden: false, dedupeKey: { startsWith: `post:game:${ids[2]}` } } });
    expect(fresh).toBeGreaterThan(0);

    // The rivalry counts every game: 2-1 now, not 2-0.
    const rivalry = await db.storyline.findFirstOrThrow({ where: { franchiseId: u.franchiseId, type: "RIVALRY" } });
    expect(rivalry.description).toContain("2-1");

    const settled = JSON.stringify(await derivedState(db, u.franchiseId));
    await run(db, u);
    expect(JSON.stringify(await derivedState(db, u.franchiseId))).toBe(settled);

    // Changing it back brings back what was true before.
    const { summary: undo } = await log(db, u, game(day(2), u.teams.NYY, 4, 3, { isWalkOff: true }), { gameId: ids[2] });
    expect(undo!.events.reactivated).toBeGreaterThan(0);
    expect(undo!.articles.restored).toBeGreaterThan(0);
    expect((await events("WALK_OFF_WIN")).map((e) => e.status)).toEqual(["ACTIVE"]);
    const restored = await recapOf(ids[2]);
    expect(restored.id).toBe(original3.id);
    expect((await db.article.findUniqueOrThrow({ where: { id: recap3.id } })).retracted).toBe(true);
  });

  it("a save that changes nothing doesn't bump the revision or create engine work", async () => {
    const input = game(day(0), u.teams.NYY, 5, 2);
    const { gameId } = await log(db, u, input);
    const before = await db.game.findUniqueOrThrow({ where: { id: gameId } });
    const saved = await saveGame(db, u.franchiseId, input, { gameId });
    expect(saved.changed).toBe(false);
    const after = await db.game.findUniqueOrThrow({ where: { id: gameId } });
    expect(after.revision).toBe(before.revision);
    const franchise = await db.franchise.findUniqueOrThrow({ where: { id: u.franchiseId } });
    expect(franchise.engineDirty).toBe(false);
  });
});

describe("deleting a game", () => {
  it("retracts its recap, hides its posts and invalidates its events", async () => {
    const ids = await yankeesSweep();
    const recap = await recapOf(ids[2]);
    await deleteGame(db, u.franchiseId, ids[2]);
    const summary = await run(db, u);
    expect(summary.articles.retracted).toBeGreaterThan(0);

    const gone = await db.article.findUniqueOrThrow({ where: { id: recap.id } });
    expect(gone.retracted).toBe(true);
    expect(gone.correctionNote).toBe("Retracted: the game was deleted.");
    const posts = await db.socialPost.findMany({ where: { franchiseId: u.franchiseId, dedupeKey: { startsWith: `post:game:${ids[2]}` } } });
    expect(posts.length).toBeGreaterThan(0);
    expect(posts.every((p) => p.hidden)).toBe(true);
    expect((await events("WALK_OFF_WIN")).map((e) => e.status)).toEqual(["INVALIDATED"]);
    expect((await events("WIN_STREAK")).every((e) => e.status === "INVALIDATED")).toBe(true);
    const momentum = await db.storyline.findMany({ where: { franchiseId: u.franchiseId, type: "MOMENTUM" } });
    expect(momentum.every((a) => a.status === "ARCHIVED")).toBe(true);
  });
});

describe("backfilling several games at once", () => {
  it("writes one catch-up and one recap, marks earlier events retroactive, and reacts only to the latest game", async () => {
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) {
      const { gameId } = await log(db, u, game(day(i), i < 3 ? u.teams.NYY : u.teams.TB, 6 + i, 2, { isHome: i < 3 }), { run: false });
      ids.push(gameId);
    }
    const summary = await run(db, u);
    expect(summary.events.inserted).toBeGreaterThan(0);

    const catchups = await liveArticles(db, u.franchiseId, "catchup:");
    expect(catchups).toHaveLength(1);
    const recaps = await liveArticles(db, u.franchiseId, "recap:");
    expect(recaps.map((r) => r.dedupeKey.split("#")[0])).toEqual([`recap:${ids[4]}`]);

    const evs = await events();
    const detected = evs.filter((e) => e.origin === "DETECTED");
    expect(detected.some((e) => e.date < day(4) && e.retroactive)).toBe(true);
    const gamePosts = await db.socialPost.findMany({ where: { franchiseId: u.franchiseId, dedupeKey: { startsWith: "post:game:" } } });
    expect(gamePosts.length).toBeGreaterThan(0);
    expect(gamePosts.every((p) => p.dedupeKey.startsWith(`post:game:${ids[4]}`))).toBe(true);
  });
});

describe("game entry", () => {
  const bad = async (input: Parameters<typeof game>, pattern: RegExp) => {
    await expect(saveGame(db, u.franchiseId, game(...input))).rejects.toThrow(pattern);
  };

  it("enforces walk-off rules", async () => {
    await bad([day(0), u.teams.NYY, 3, 4, { isWalkOff: true }], /home walk-off is a win/);
    await bad([day(0), u.teams.NYY, 4, 3, { isHome: false, isWalkOff: true }], /walk-off means you lost/);
    await bad([day(0), u.teams.NYY, 9, 3, { isWalkOff: true }], /four-run margin/);
    await expect(saveGame(db, u.franchiseId, game(day(0), u.teams.NYY, 4, 3, { isWalkOff: true }))).resolves.toMatchObject({ changed: true });
  });

  it("keeps the record honest: no games before the season, no team playing itself, no double entry", async () => {
    await bad([OPENING_DAY.replace("-26", "-20"), u.teams.NYY, 4, 3], /season starts on/);
    await bad([day(0), u.userTeamId, 4, 3], /can't play itself/);
    await saveGame(db, u.franchiseId, game(day(0), u.teams.NYY, 4, 3));
    await bad([day(0), u.teams.NYY, 5, 3], /already logged/);
    await expect(saveGame(db, u.franchiseId, game(day(0), u.teams.NYY, 5, 3, { seq: 2 }))).resolves.toMatchObject({ changed: true });
    expect(GameEntryError).toBeDefined();
  });

  it("a mid-season start refuses games already counted in the entered record", async () => {
    await cleanup();
    ({ db, cleanup } = await createTestDb());
    u = await makeUniverse(db, { priorWins: 12, priorLosses: 17, priorStreak: -2, currentDate: day(30) });
    await expect(saveGame(db, u.franchiseId, game(day(29), u.teams.NYY, 4, 3))).rejects.toThrow(/already counted in the record you entered/);
    await expect(saveGame(db, u.franchiseId, game(day(30), u.teams.NYY, 4, 3))).resolves.toMatchObject({ changed: true });
  });
});

describe("the end of a season", () => {
  it("writes the season review and the season summary, and closes the open storylines", async () => {
    await yankeesSweep();
    await log(db, u, game(day(3), u.teams.TB, 2, 1, { isHome: false }));
    const season = await db.season.findUniqueOrThrow({ where: { id: u.seasonId } });
    await db.season.update({ where: { id: season.id }, data: { status: "COMPLETED", phase: "OFFSEASON", completedDate: season.regularSeasonEnd, finalWins: 4, finalLosses: 0, postseasonResult: "MISSED" } });
    await db.franchise.update({ where: { id: u.franchiseId }, data: { engineDirty: true } });
    const summary = await run(db, u);
    expect(summary.asOf).toBe(season.regularSeasonEnd);

    const reviews = await liveArticles(db, u.franchiseId, "review:");
    expect(reviews).toHaveLength(1);
    const stored = await db.seasonSummary.findUniqueOrThrow({ where: { seasonId: season.id } });
    expect(stored.reviewArticleId).toBe(reviews[0].id);
    const open = await db.storyline.count({ where: { franchiseId: u.franchiseId, status: { in: ["DEVELOPING", "ACTIVE", "ESCALATING", "DORMANT"] } } });
    expect(open).toBe(0);

    const settled = JSON.stringify(await derivedState(db, u.franchiseId));
    await run(db, u);
    expect(JSON.stringify(await derivedState(db, u.franchiseId))).toBe(settled);
  });
});
