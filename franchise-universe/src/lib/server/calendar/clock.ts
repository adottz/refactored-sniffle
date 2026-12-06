/**
 * The universe clock. It only moves forward (results are corrected by
 * editing games, not by turning back time). Advancing never invents a
 * result: scheduled games the clock passes without being logged are listed
 * back to the user and count for nothing until they're logged.
 *
 * Moving the clock only sets the date and the season's phase. The day-by-day
 * life of the universe (random events, rumors, press, meetings) is caught up
 * by the refresh step, which processes every day not yet processed, whatever
 * moved the clock (an advance or a game logged on a later date).
 */
import type { PrismaClient } from "@/generated/prisma/client";
import { phaseOn } from "@/lib/domain/calendar";
import { AdvanceInputSchema, type AdvanceInput } from "@/lib/domain/inputs";
import { addDays, diffDays } from "@/lib/util/dates";
import type { DbClient } from "../db-types";
import { actionContext, ActionError, type ActionContext } from "../universe/context";

/** The longest single jump (an offseason fits; longer gaps take a second step). */
export const MAX_ADVANCE_DAYS = 150;

export interface AdvanceResult {
  from: string;
  to: string;
  days: number;
  phase: string;
  /** Scheduled games the clock passed that haven't been logged (they don't count until they are). */
  unlogged: Array<{ id: string; date: string; seq: number; opponent: string; isHome: boolean }>;
  /** True once the clock is past the regular season and no postseason game is logged. */
  regularSeasonOver: boolean;
}

interface SeriesPoint {
  date: string;
  seq: number;
  opponentId: string;
  isHome: boolean;
}

/** Two games belong to one series when they're against the same club at the same park, at most two days apart. */
function sameSeries(a: SeriesPoint, b: SeriesPoint): boolean {
  return a.opponentId === b.opponentId && a.isHome === b.isHome && diffDays(a.date, b.date) <= 2;
}

const byDate = (a: SeriesPoint, b: SeriesPoint) => (a.date === b.date ? a.seq - b.seq : a.date < b.date ? -1 : 1);

/**
 * The first day of the next series: the rest of the current series (the one
 * today's or the most recent game belongs to) is skipped.
 */
export function nextSeriesStart(today: string, past: SeriesPoint[], upcoming: SeriesPoint[]): string | null {
  const future = upcoming.filter((u) => u.date > today).sort(byDate);
  if (!future.length) return null;
  let prev: SeriesPoint | undefined = past.filter((p) => p.date <= today).sort(byDate).at(-1);
  let i = 0;
  if (prev && sameSeries(prev, future[0])) {
    while (i < future.length && sameSeries(prev!, future[i])) {
      prev = future[i];
      i++;
    }
  }
  return future[i]?.date ?? null;
}

async function targetDate(tx: DbClient, ctx: ActionContext, input: ReturnType<typeof AdvanceInputSchema.parse>): Promise<string> {
  const today = ctx.franchise.currentDate;
  switch (input.mode) {
    case "DAYS":
      return addDays(today, input.days);
    case "DATE":
      if (input.date <= today) throw new ActionError(`The clock only moves forward (it's ${today} in this universe). To fix a past result, edit the game.`);
      return input.date;
    case "NEXT_GAME": {
      const next = await tx.scheduledGame.findFirst({ where: { seasonId: ctx.season.id, status: "SCHEDULED", date: { gt: today } }, orderBy: [{ date: "asc" }, { seq: "asc" }] });
      if (!next) throw new ActionError("There are no upcoming games on your schedule. Add your schedule on the Calendar, or advance by days.");
      return next.date;
    }
    case "NEXT_SERIES": {
      const entries = await tx.scheduledGame.findMany({ where: { seasonId: ctx.season.id, status: { not: "CANCELLED" } } });
      const games = await tx.game.findMany({ where: { seasonId: ctx.season.id }, select: { date: true, seq: true, opponentId: true, isHome: true } });
      const upcoming = entries.filter((e) => e.status === "SCHEDULED");
      const target = nextSeriesStart(today, [...entries, ...games], upcoming);
      if (!target) {
        throw new ActionError(upcoming.some((u) => u.date > today) ? "There's no series after this one on your schedule." : "There are no upcoming games on your schedule. Add your schedule on the Calendar, or advance by days.");
      }
      return target;
    }
  }
}

export async function advanceClock(client: PrismaClient, franchiseId: string, raw: AdvanceInput): Promise<AdvanceResult> {
  const parsed = AdvanceInputSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(parsed.error.issues.map((i) => i.message).join("; "));
  return client.$transaction(
    async (tx) => {
      const ctx = await actionContext(tx, franchiseId);
      const from = ctx.franchise.currentDate;
      const to = await targetDate(tx, ctx, parsed.data);
      const days = diffDays(from, to);
      if (days > MAX_ADVANCE_DAYS) throw new ActionError(`That's ${days} days ahead. Move up to ${MAX_ADVANCE_DAYS} days at a time.`);
      const windowEnd = addDays(ctx.season.regularSeasonEnd, 45);
      if (to > windowEnd) {
        throw new ActionError(`That's past the end of the ${ctx.season.year} season (the postseason window closes ${windowEnd}). Wrap up the season to move on to the next one.`);
      }
      // Unlogged games the clock passes: today's (the day is ending) up to the day before the target.
      const passed = await tx.scheduledGame.findMany({
        where: { seasonId: ctx.season.id, status: "SCHEDULED", date: { gte: from, lt: to } },
        include: { opponent: true },
        orderBy: [{ date: "asc" }, { seq: "asc" }],
      });
      const previous = await tx.season.count({ where: { franchiseId, year: { lt: ctx.season.year } } });
      const postseasonGames = await tx.game.count({ where: { seasonId: ctx.season.id, gameType: "POSTSEASON" } });
      const phase = phaseOn(ctx.season, to, { hasPreviousSeason: previous > 0, postseasonGames });
      await tx.franchise.update({ where: { id: franchiseId }, data: { currentDate: to, engineDirty: true } });
      if (phase !== ctx.season.phase) await tx.season.update({ where: { id: ctx.season.id }, data: { phase } });
      return {
        from,
        to,
        days,
        phase,
        unlogged: passed.map((p) => ({ id: p.id, date: p.date, seq: p.seq, opponent: p.opponent.name, isHome: p.isHome })),
        regularSeasonOver: to > ctx.season.regularSeasonEnd && postseasonGames === 0,
      };
    },
    { timeout: 30_000, maxWait: 30_000 },
  );
}
