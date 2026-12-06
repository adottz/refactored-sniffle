/**
 * The schedule: the games the user expects to play, typed in or imported
 * from a CSV they made (the app never reads the game's schedule). Scheduled
 * games are plans, not results: a scheduled game counts for nothing until
 * the user logs it, at which point the two are linked. The schedule powers
 * "advance to the next game/series" and prefills the game entry form.
 */
import type { PrismaClient, ScheduledGame } from "@/generated/prisma/client";
import { ScheduleEntrySchema, ScheduleInputSchema, type ScheduleEntry, type ScheduleEntryInput, type ScheduleInput } from "@/lib/domain/inputs";
import { parseScheduleCsv } from "@/lib/domain/schedule-csv";
import { addDays } from "@/lib/util/dates";
import type { DbClient } from "../db-types";
import { actionContext, ActionError, type ActionContext } from "../universe/context";

function issues(err: { issues: Array<{ path: PropertyKey[]; message: string }> }): string {
  return err.issues.map((i) => `${i.path.map(String).join(".") || "schedule"}: ${i.message}`).join("; ");
}

/** The dates a scheduled game of each type may fall on (the same window game entry allows). */
function dateWindow(ctx: ActionContext, gameType: string): { first: string; last: string } {
  const s = ctx.season;
  if (gameType === "POSTSEASON") return { first: addDays(s.regularSeasonEnd, 1), last: addDays(s.regularSeasonEnd, 45) };
  return { first: s.trackingStartDate ?? s.startDate, last: addDays(s.regularSeasonEnd, 7) };
}

async function checkEntries(tx: DbClient, ctx: ActionContext, entries: ScheduleEntry[], opts: { ignoreId?: string } = {}): Promise<void> {
  const problems: string[] = [];
  const opponents = new Map((await tx.team.findMany({ where: { franchiseId: ctx.franchise.id } })).map((t) => [t.id, t]));
  const existing = await tx.scheduledGame.findMany({ where: { seasonId: ctx.season.id, ...(opts.ignoreId ? { id: { not: opts.ignoreId } } : {}) } });
  const taken = new Set(existing.map((e) => `${e.date}#${e.seq}`));
  const fresh = new Set<string>();
  for (const e of entries) {
    const opp = opponents.get(e.opponentId);
    if (!opp) problems.push(`${e.date}: unknown opponent.`);
    else if (opp.isUser) problems.push(`${e.date}: a team can't play itself.`);
    const w = dateWindow(ctx, e.gameType);
    if (e.date < w.first || e.date > w.last) {
      problems.push(
        e.gameType === "POSTSEASON"
          ? `${e.date}: postseason games fall after the regular season (${w.first} to ${w.last}).`
          : ctx.season.trackingStartDate && e.date < ctx.season.trackingStartDate
            ? `${e.date}: games before ${ctx.season.trackingStartDate} are already counted in the record you entered at setup.`
            : `${e.date}: outside the ${ctx.season.year} regular season (${w.first} to ${w.last}).`,
      );
    }
    const id = `${e.date}#${e.seq}`;
    if (taken.has(id) || fresh.has(id)) problems.push(`${e.date}: a game is already scheduled${e.seq === 1 ? "" : ` as game ${e.seq}`} (for a doubleheader, number the second game 2).`);
    fresh.add(id);
  }
  // The schedule can't promise more regular-season games than the season has.
  const regularNew = entries.filter((e) => e.gameType === "REGULAR").length;
  if (regularNew) {
    const scheduled = existing.filter((e) => e.gameType === "REGULAR" && e.status !== "CANCELLED").length;
    const unlinked = await tx.game.count({ where: { seasonId: ctx.season.id, gameType: "REGULAR", scheduledGame: null } });
    const total = ctx.season.priorWins + ctx.season.priorLosses + scheduled + unlinked + regularNew;
    if (total > ctx.season.seasonLength) problems.push(`That would put ${total} regular-season games on the calendar; the season has ${ctx.season.seasonLength}.`);
  }
  if (problems.length) throw new ActionError(problems.slice(0, 8).join(" ") + (problems.length > 8 ? ` (${problems.length - 8} more)` : ""));
}

/** Links a scheduled game to the logged game on the same date, game number and opponent. */
async function linkEntry(tx: DbClient, entry: ScheduledGame): Promise<boolean> {
  if (entry.gameId) return false;
  const game = await tx.game.findFirst({ where: { seasonId: entry.seasonId, date: entry.date, seq: entry.seq, opponentId: entry.opponentId, scheduledGame: null } });
  if (!game) return false;
  await tx.scheduledGame.update({ where: { id: entry.id }, data: { gameId: game.id, status: "PLAYED" } });
  return true;
}

async function createEntries(tx: DbClient, ctx: ActionContext, entries: ScheduleEntry[]): Promise<{ added: number; linked: number }> {
  await checkEntries(tx, ctx, entries);
  let linked = 0;
  for (const e of entries) {
    const row = await tx.scheduledGame.create({
      data: {
        franchiseId: ctx.franchise.id,
        seasonId: ctx.season.id,
        date: e.date,
        seq: e.seq,
        opponentId: e.opponentId,
        isHome: e.isHome,
        gameType: e.gameType,
        postseasonRound: e.postseasonRound ?? null,
        seriesGameNumber: e.seriesGameNumber ?? null,
        seriesLength: e.seriesLength ?? null,
      },
    });
    if (await linkEntry(tx, row)) linked++;
  }
  return { added: entries.length, linked };
}

export async function addScheduledGames(client: PrismaClient, franchiseId: string, raw: ScheduleInput): Promise<{ added: number; linked: number }> {
  const parsed = ScheduleInputSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(issues(parsed.error));
  return client.$transaction(async (tx) => createEntries(tx, await actionContext(tx, franchiseId), parsed.data.games), { timeout: 30_000, maxWait: 30_000 });
}

export interface ScheduleImport {
  added: number;
  linked: number;
  errors: Array<{ line: number; message: string }>;
}

/**
 * Imports a schedule CSV. Nothing is saved when a row can't be read, so a
 * file is never half-imported: fix the listed lines and import again.
 */
export async function importScheduleCsv(client: PrismaClient, franchiseId: string, text: string): Promise<ScheduleImport> {
  return client.$transaction(
    async (tx) => {
      const ctx = await actionContext(tx, franchiseId);
      const teams = (await tx.team.findMany({ where: { franchiseId, isUser: false } })).map((t) => ({ id: t.id, key: t.key, abbr: t.abbr, city: t.city, name: t.name }));
      const parsed = parseScheduleCsv(text, teams, ctx.season.year);
      if (parsed.errors.length) return { added: 0, linked: 0, errors: parsed.errors };
      if (!parsed.rows.length) return { added: 0, linked: 0, errors: [{ line: 2, message: "No games in the file." }] };
      if (parsed.rows.length > 200) return { added: 0, linked: 0, errors: [{ line: 1, message: "Import at most 200 games at a time." }] };
      const entries = parsed.rows.map((r) => ScheduleEntrySchema.parse({ date: r.date, seq: r.seq, opponentId: r.opponentId, isHome: r.isHome }));
      const result = await createEntries(tx, ctx, entries);
      return { ...result, errors: [] };
    },
    { timeout: 60_000, maxWait: 30_000 },
  );
}

async function ownEntry(tx: DbClient, franchiseId: string, id: string): Promise<ScheduledGame> {
  const e = await tx.scheduledGame.findUnique({ where: { id } });
  if (!e || e.franchiseId !== franchiseId) throw new ActionError("That scheduled game isn't on the calendar.");
  return e;
}

export async function updateScheduledGame(client: PrismaClient, franchiseId: string, id: string, raw: ScheduleEntryInput): Promise<void> {
  const parsed = ScheduleEntrySchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(issues(parsed.error));
  const e = parsed.data;
  await client.$transaction(async (tx) => {
    const ctx = await actionContext(tx, franchiseId);
    const row = await ownEntry(tx, franchiseId, id);
    if (row.seasonId !== ctx.season.id) throw new ActionError("Only this season's schedule can be changed.");
    if (row.gameId) throw new ActionError("This game has been played and logged. Edit the logged game instead.");
    await checkEntries(tx, ctx, [e], { ignoreId: id });
    const updated = await tx.scheduledGame.update({
      where: { id },
      data: { date: e.date, seq: e.seq, opponentId: e.opponentId, isHome: e.isHome, gameType: e.gameType, postseasonRound: e.postseasonRound ?? null, seriesGameNumber: e.seriesGameNumber ?? null, seriesLength: e.seriesLength ?? null },
    });
    await linkEntry(tx, updated);
  });
}

/** Postponed or rained out (CANCELLED), or back on the calendar (SCHEDULED). */
export async function setScheduledGameStatus(client: PrismaClient, franchiseId: string, id: string, status: "SCHEDULED" | "CANCELLED"): Promise<void> {
  await client.$transaction(async (tx) => {
    const row = await ownEntry(tx, franchiseId, id);
    if (row.gameId) throw new ActionError("This game has been played and logged.");
    if (status === "SCHEDULED" && row.status === "CANCELLED") {
      const ctx = await actionContext(tx, franchiseId);
      // Back on the calendar counts toward the season's games again.
      if (row.gameType === "REGULAR") {
        const others = await tx.scheduledGame.count({ where: { seasonId: row.seasonId, gameType: "REGULAR", status: { not: "CANCELLED" } } });
        const unlinked = await tx.game.count({ where: { seasonId: row.seasonId, gameType: "REGULAR", scheduledGame: null } });
        if (ctx.season.priorWins + ctx.season.priorLosses + others + unlinked + 1 > ctx.season.seasonLength) throw new ActionError(`The season only has ${ctx.season.seasonLength} games.`);
      }
    }
    await tx.scheduledGame.update({ where: { id }, data: { status } });
  });
}

export async function deleteScheduledGame(client: PrismaClient, franchiseId: string, id: string): Promise<void> {
  await client.$transaction(async (tx) => {
    const row = await ownEntry(tx, franchiseId, id);
    // A logged game stays logged; only the plan is removed.
    await tx.scheduledGame.delete({ where: { id: row.id } });
  });
}

/** Removes every unplayed game from this season's schedule (logged games are kept). */
export async function clearUnplayedSchedule(client: PrismaClient, franchiseId: string): Promise<number> {
  return client.$transaction(async (tx) => {
    const ctx = await actionContext(tx, franchiseId);
    const r = await tx.scheduledGame.deleteMany({ where: { seasonId: ctx.season.id, gameId: null } });
    return r.count;
  });
}

/**
 * Keeps the schedule in step with a logged game: an entry linked to a game
 * whose date, number or opponent changed is released, and the entry that now
 * matches is linked. Called whenever a game is saved.
 */
export async function linkScheduleForGame(tx: DbClient, gameId: string): Promise<void> {
  const game = await tx.game.findUnique({ where: { id: gameId }, include: { scheduledGame: true } });
  if (!game) return;
  const current = game.scheduledGame;
  if (current && current.date === game.date && current.seq === game.seq && current.opponentId === game.opponentId) return;
  if (current) await tx.scheduledGame.update({ where: { id: current.id }, data: { gameId: null, status: "SCHEDULED" } });
  const match = await tx.scheduledGame.findFirst({ where: { seasonId: game.seasonId, date: game.date, seq: game.seq, opponentId: game.opponentId, gameId: null } });
  if (match) await tx.scheduledGame.update({ where: { id: match.id }, data: { gameId: game.id, status: "PLAYED" } });
}

/** Before a game is deleted: its scheduled entry goes back to unplayed. */
export async function releaseScheduleForGame(tx: DbClient, gameId: string): Promise<void> {
  await tx.scheduledGame.updateMany({ where: { gameId }, data: { gameId: null, status: "SCHEDULED" } });
}

// ---------------------------------------------------------------------------
// Reading the schedule

export interface ScheduleItem {
  id: string;
  date: string;
  seq: number;
  isHome: boolean;
  gameType: string;
  postseasonRound: string | null;
  seriesGameNumber: number | null;
  seriesLength: number | null;
  status: string;
  opponent: { id: string; name: string; abbr: string; color: string | null };
  result: { gameId: string; runsFor: number; runsAgainst: number } | null;
}

export async function seasonSchedule(db: DbClient, franchiseId: string, opts: { seasonId?: string; from?: string; to?: string } = {}): Promise<ScheduleItem[]> {
  const season = opts.seasonId
    ? await db.season.findUnique({ where: { id: opts.seasonId } })
    : await db.season.findFirst({ where: { franchiseId, status: "ACTIVE" }, orderBy: { year: "desc" } });
  if (!season || season.franchiseId !== franchiseId) return [];
  const rows = await db.scheduledGame.findMany({
    where: { seasonId: season.id, ...(opts.from || opts.to ? { date: { ...(opts.from ? { gte: opts.from } : {}), ...(opts.to ? { lte: opts.to } : {}) } } : {}) },
    include: { opponent: true, game: true },
    orderBy: [{ date: "asc" }, { seq: "asc" }],
  });
  return rows.map((r) => ({
    id: r.id,
    date: r.date,
    seq: r.seq,
    isHome: r.isHome,
    gameType: r.gameType,
    postseasonRound: r.postseasonRound,
    seriesGameNumber: r.seriesGameNumber,
    seriesLength: r.seriesLength,
    status: r.status,
    opponent: { id: r.opponent.id, name: r.opponent.name, abbr: r.opponent.abbr, color: r.opponent.primaryColor },
    result: r.game ? { gameId: r.game.id, runsFor: r.game.runsFor, runsAgainst: r.game.runsAgainst } : null,
  }));
}

/**
 * The next game to log: the earliest unplayed scheduled game on or after the
 * universe date (today's game first, when it hasn't been logged yet).
 */
export async function nextScheduledGame(db: DbClient, franchiseId: string): Promise<ScheduleItem | null> {
  const franchise = await db.franchise.findUnique({ where: { id: franchiseId } });
  if (!franchise) return null;
  const items = await seasonSchedule(db, franchiseId, { from: franchise.currentDate });
  return items.find((i) => i.status === "SCHEDULED") ?? null;
}
