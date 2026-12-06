/**
 * The context every user action needs: the universe, its active season and
 * the user's club. Actions are dated on the universe clock unless the user
 * gives a date, and a date has to fall inside the season it belongs to.
 */
import type { Franchise, Season, Team } from "@/generated/prisma/client";
import { addDays, diffDays } from "@/lib/util/dates";
import type { DbClient } from "../db-types";

export class ActionError extends Error {}

export interface ActionContext {
  franchise: Franchise;
  season: Season;
  userTeam: Team;
}

export async function actionContext(db: DbClient, franchiseId: string): Promise<ActionContext> {
  const franchise = await db.franchise.findUnique({ where: { id: franchiseId } });
  if (!franchise) throw new ActionError("Franchise not found.");
  const season = await db.season.findFirst({ where: { franchiseId, status: "ACTIVE" }, orderBy: { year: "desc" } });
  if (!season) throw new ActionError("There is no active season. Start the next season first.");
  const userTeam = await db.team.findFirst({ where: { franchiseId, isUser: true } });
  if (!userTeam) throw new ActionError("This universe has no club of its own.");
  return { franchise, season, userTeam };
}

/**
 * The date of an action: the given one or the universe clock. It can't be in
 * the universe's future, and it has to fall in the active season (from the
 * day after last season ended through the end of its postseason).
 */
export async function actionDate(db: DbClient, ctx: ActionContext, given: string | null | undefined): Promise<string> {
  const date = given || ctx.franchise.currentDate;
  if (date > ctx.franchise.currentDate) throw new ActionError(`That date is after the universe's current date (${ctx.franchise.currentDate}). Advance the calendar first.`);
  const previous = await db.season.findFirst({ where: { franchiseId: ctx.franchise.id, year: { lt: ctx.season.year } }, orderBy: { year: "desc" } });
  const earliest = previous?.completedDate ? addDays(previous.completedDate, 1) : addDays(ctx.season.startDate, -150);
  if (date < earliest) throw new ActionError(`That date belongs to an earlier season. Moves in this season start on ${earliest}.`);
  if (date > addDays(ctx.season.regularSeasonEnd, 45)) throw new ActionError(`That date is past the end of the ${ctx.season.year} season.`);
  return date;
}

/** A move entered long after it happened is history, not news. */
export function isRetroactive(ctx: ActionContext, date: string): boolean {
  return diffDays(date, ctx.franchise.currentDate) > 7;
}

export async function markDirty(db: DbClient, franchiseId: string): Promise<void> {
  await db.franchise.update({ where: { id: franchiseId }, data: { engineDirty: true } });
}
