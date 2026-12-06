/**
 * Logging, correcting and deleting games. A game is the source of truth for
 * everything narrative: after any change the franchise is flagged and the
 * engine re-derives events, storylines and coverage from the games as they
 * now stand. Editing a game bumps its revision so its coverage is redone.
 */
import type { PrismaClient } from "@/generated/prisma/client";
import { GameInputSchema, type GameData, type GameInput } from "@/lib/domain/inputs";
import { addDays, maxDate } from "@/lib/util/dates";
import { canonicalJson } from "@/lib/util/rng";
import { linkScheduleForGame, releaseScheduleForGame } from "../calendar/schedule";
import type { DbClient } from "../db-types";

export class GameEntryError extends Error {}

export interface SavedGame {
  gameId: string;
  seasonId: string;
  /** False when an edit changed nothing (no revision bump, no engine work needed). */
  changed: boolean;
}

function issues(err: { issues: Array<{ path: PropertyKey[]; message: string }> }): string {
  return err.issues.map((i) => `${i.path.map(String).join(".") || "game"}: ${i.message}`).join("; ");
}

/** The stored shape of a game's content, for telling a real edit from a no-op save. */
function contentOf(g: GameData) {
  return {
    date: g.date,
    seq: g.seq,
    opponentId: g.opponentId,
    isHome: g.isHome,
    runsFor: g.runsFor,
    runsAgainst: g.runsAgainst,
    innings: g.innings,
    gameType: g.gameType,
    postseasonRound: g.postseasonRound ?? null,
    seriesGameNumber: g.seriesGameNumber ?? null,
    seriesLength: g.seriesLength ?? null,
    isWalkOff: g.isWalkOff,
    comebackDeficit: g.comebackDeficit ?? null,
    blownLeadSize: g.blownLeadSize ?? null,
    blownSave: g.blownSave,
    blownSaveById: g.blownSaveById ?? null,
    hits: g.hits ?? null,
    errors: g.errors ?? null,
    opponentHits: g.opponentHits ?? null,
    noHitter: g.noHitter,
    perfectGame: g.perfectGame,
    noHitterAgainst: g.noHitterAgainst,
    playerOfGameId: g.playerOfGameId ?? null,
    starterId: g.starterId ?? null,
    moments: JSON.stringify(g.moments),
    summary: g.summary ?? null,
    notes: g.notes ?? null,
  };
}

function lineData(l: GameData["lines"][number]) {
  return {
    playerId: l.playerId,
    atBats: l.atBats ?? null,
    hits: l.hits ?? null,
    doubles: l.doubles ?? null,
    triples: l.triples ?? null,
    homeRuns: l.homeRuns ?? null,
    rbi: l.rbi ?? null,
    runs: l.runs ?? null,
    walks: l.walks ?? null,
    strikeouts: l.strikeouts ?? null,
    stolenBases: l.stolenBases ?? null,
    pitchingStart: l.pitchingStart,
    outsPitched: l.outsPitched ?? null,
    hitsAllowed: l.hitsAllowed ?? null,
    runsAllowed: l.runsAllowed ?? null,
    earnedRuns: l.earnedRuns ?? null,
    walksAllowed: l.walksAllowed ?? null,
    strikeoutsPitched: l.strikeoutsPitched ?? null,
    homeRunsAllowed: l.homeRunsAllowed ?? null,
    pitchCount: l.pitchCount ?? null,
    decision: l.decision ?? null,
    errors: l.errors ?? null,
    tags: JSON.stringify(l.tags),
    note: l.note ?? null,
  };
}

/** Logs a new game in the active season, or corrects an existing one. */
export async function saveGame(client: PrismaClient, franchiseId: string, raw: GameInput, opts: { gameId?: string } = {}): Promise<SavedGame> {
  const parsed = GameInputSchema.safeParse(raw);
  if (!parsed.success) throw new GameEntryError(issues(parsed.error));
  return client.$transaction((tx) => saveInTransaction(tx, franchiseId, parsed.data, opts.gameId ?? null), { timeout: 30_000, maxWait: 30_000 });
}

async function saveInTransaction(tx: DbClient, franchiseId: string, g: GameData, gameId: string | null): Promise<SavedGame> {
  const franchise = await tx.franchise.findUnique({ where: { id: franchiseId } });
  if (!franchise) throw new GameEntryError("Franchise not found.");
  const existing = gameId ? await tx.game.findUnique({ where: { id: gameId }, include: { stats: true } }) : null;
  if (gameId && (!existing || existing.franchiseId !== franchiseId)) throw new GameEntryError("That game doesn't exist in this universe.");
  const season = existing
    ? await tx.season.findUnique({ where: { id: existing.seasonId } })
    : await tx.season.findFirst({ where: { franchiseId, status: "ACTIVE" }, orderBy: { year: "desc" } });
  if (!season) throw new GameEntryError("There is no active season to log games in.");

  // References must belong to this universe.
  const opponent = await tx.team.findUnique({ where: { id: g.opponentId } });
  if (!opponent || opponent.franchiseId !== franchiseId) throw new GameEntryError("Unknown opponent.");
  if (opponent.isUser) throw new GameEntryError("A team can't play itself.");
  const playerRefs = Array.from(new Set([...g.lines.map((l) => l.playerId), g.playerOfGameId, g.starterId, g.blownSaveById].filter((x): x is string => Boolean(x))));
  if (playerRefs.length) {
    const found = await tx.player.findMany({ where: { id: { in: playerRefs }, franchiseId }, select: { id: true } });
    if (found.length !== playerRefs.length) throw new GameEntryError("A player in this game isn't on file in this universe.");
  }

  // Dates and counts that keep the record honest.
  const first = season.trackingStartDate ?? season.startDate;
  if (g.date < first) {
    throw new GameEntryError(
      season.trackingStartDate
        ? `Games before ${first} are already counted in the record you entered at setup.`
        : `The season starts on ${season.startDate}.`,
    );
  }
  const lastAllowed = g.gameType === "POSTSEASON" ? addDays(season.regularSeasonEnd, 45) : addDays(season.regularSeasonEnd, 7);
  if (g.date > lastAllowed) throw new GameEntryError(`That date is past the end of the ${season.year} season.`);
  if (g.gameType === "REGULAR") {
    const logged = await tx.game.count({ where: { seasonId: season.id, gameType: "REGULAR", ...(existing ? { id: { not: existing.id } } : {}) } });
    if (season.priorWins + season.priorLosses + logged + 1 > season.seasonLength) {
      throw new GameEntryError(`That would be more than ${season.seasonLength} regular-season games.`);
    }
  }
  const clash = await tx.game.findFirst({ where: { seasonId: season.id, date: g.date, seq: g.seq, ...(existing ? { id: { not: existing.id } } : {}) } });
  if (clash) throw new GameEntryError(`A game on ${g.date} is already logged${g.seq === 1 ? " (for a doubleheader, log this one as game 2)" : ` as game ${g.seq}`}.`);

  const content = contentOf(g);
  const lines = g.lines.map(lineData).sort((a, b) => (a.playerId < b.playerId ? -1 : 1));
  let id: string;
  let changed = true;
  if (existing) {
    // Columns have the same names as the content (JSON lists are stored as
    // the same JSON text), so a plain pick tells a real edit from a no-op.
    const pick = <T extends object>(row: Record<string, unknown>, shape: T) => Object.fromEntries(Object.keys(shape).map((k) => [k, row[k] ?? null]));
    const before = canonicalJson({
      ...pick(existing, content),
      lines: existing.stats.map((s) => pick(s, lines[0] ?? lineData({ playerId: "", pitchingStart: false, tags: [] }))).sort((a, b) => (String(a.playerId) < String(b.playerId) ? -1 : 1)),
    });
    changed = before !== canonicalJson({ ...content, lines });
    id = existing.id;
    if (changed) {
      await tx.game.update({ where: { id }, data: { ...content, revision: existing.revision + 1 } });
      await tx.playerGameStat.deleteMany({ where: { gameId: id } });
      for (const l of lines) await tx.playerGameStat.create({ data: { gameId: id, ...l } });
    }
  } else {
    const row = await tx.game.create({ data: { franchiseId, seasonId: season.id, ...content } });
    id = row.id;
    for (const l of lines) await tx.playerGameStat.create({ data: { gameId: id, ...l } });
  }

  if (changed) {
    await linkScheduleForGame(tx, id);
    // Logging a game means the universe has reached that day.
    const active = season.status === "ACTIVE";
    await tx.franchise.update({
      where: { id: franchiseId },
      data: { engineDirty: true, ...(active ? { currentDate: maxDate(franchise.currentDate, g.date) } : {}) },
    });
    if (active) {
      const phase = g.gameType === "POSTSEASON" ? "POSTSEASON" : season.phase === "PRESEASON" || season.phase === "OFFSEASON" ? "REGULAR_SEASON" : season.phase;
      if (phase !== season.phase) await tx.season.update({ where: { id: season.id }, data: { phase } });
    }
  }
  return { gameId: id, seasonId: season.id, changed };
}

/** Deletes a game; the engine then withdraws everything that depended on it. */
export async function deleteGame(client: PrismaClient, franchiseId: string, gameId: string): Promise<{ seasonId: string }> {
  return client.$transaction(async (tx) => {
    const game = await tx.game.findUnique({ where: { id: gameId } });
    if (!game || game.franchiseId !== franchiseId) throw new GameEntryError("That game doesn't exist in this universe.");
    await releaseScheduleForGame(tx, gameId);
    await tx.game.delete({ where: { id: gameId } });
    await tx.franchise.update({ where: { id: franchiseId }, data: { engineDirty: true } });
    return { seasonId: game.seasonId };
  });
}
