/**
 * The injury report. Injuries are only what the user records from the game:
 * the universe never assumes one happened. Reporting puts the player on the
 * injured list (day-to-day stays active), an update is news (a setback, a new
 * timeline), a correction fixes what was entered (coverage is corrected
 * rather than added to), and a return closes it.
 */
import type { Injury, PrismaClient } from "@/generated/prisma/client";
import { INJURY_DEFAULT_DAYS, INJURY_SEVERITIES, type InjurySeverity } from "@/lib/domain/enums";
import { InjuryInputSchema, InjuryUpdateSchema, type InjuryInput, type InjuryUpdate } from "@/lib/domain/inputs";
import { addDays, diffDays } from "@/lib/util/dates";
import type { DbClient } from "../db-types";
import { recordActionEvent, withdrawActionEvents } from "../engine/events";
import { actionContext, actionDate, ActionError, isRetroactive, markDirty, type ActionContext } from "../universe/context";

function issues(err: { issues: Array<{ path: PropertyKey[]; message: string }> }): string {
  return err.issues.map((i) => `${i.path.map(String).join(".") || "injury"}: ${i.message}`).join("; ");
}

const SEVERITY_SIGNIFICANCE: Record<InjurySeverity, number> = { DAY_TO_DAY: 20, IL_10: 40, IL_15: 45, IL_60: 60, SEASON_ENDING: 75 };

async function ownInjury(tx: DbClient, franchiseId: string, id: string): Promise<Injury> {
  const i = await tx.injury.findUnique({ where: { id } });
  if (!i || i.franchiseId !== franchiseId) throw new ActionError("That injury isn't on file in this universe.");
  return i;
}

async function playerDisplay(tx: DbClient, playerId: string) {
  const p = await tx.player.findUnique({ where: { id: playerId } });
  return p ? { id: p.id, name: `${p.firstName} ${p.lastName}`, lastName: p.lastName } : null;
}

/** The status a player's roster row should have given their open injuries. */
async function syncStatus(tx: DbClient, ctx: ActionContext, playerId: string): Promise<void> {
  const p = await tx.player.findUnique({ where: { id: playerId } });
  if (!p || p.teamId !== ctx.userTeam.id) return;
  if (p.rosterStatus !== "ACTIVE" && p.rosterStatus !== "INJURED") return;
  const open = await tx.injury.findMany({ where: { playerId, status: "ACTIVE" } });
  const onIl = open.some((i) => i.severity !== "DAY_TO_DAY");
  const status = onIl ? "INJURED" : "ACTIVE";
  if (p.rosterStatus !== status) await tx.player.update({ where: { id: playerId }, data: { rosterStatus: status } });
}

async function reportedEvent(tx: DbClient, ctx: ActionContext, i: Injury) {
  await recordActionEvent(tx, {
    franchiseId: ctx.franchise.id,
    seasonId: i.seasonId ?? ctx.season.id,
    type: "INJURY_REPORTED",
    dedupeKey: `injury:${i.id}`,
    date: i.date,
    gameId: i.gameId,
    significance: SEVERITY_SIGNIFICANCE[i.severity as InjurySeverity] ?? 40,
    facts: { injuryId: i.id, playerId: i.playerId, severity: i.severity, expectedDays: i.expectedDays },
    display: { description: i.description, expectedReturnDate: i.expectedReturnDate, player: await playerDisplay(tx, i.playerId), notes: i.notes },
    playerIds: [i.playerId],
    teamIds: [ctx.userTeam.id],
    retroactive: isRetroactive(ctx, i.date),
  });
}

export async function reportInjury(client: PrismaClient, franchiseId: string, raw: InjuryInput): Promise<{ injuryId: string }> {
  const parsed = InjuryInputSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(issues(parsed.error));
  const input = parsed.data;
  return client.$transaction(
    async (tx) => {
      const ctx = await actionContext(tx, franchiseId);
      const p = await tx.player.findUnique({ where: { id: input.playerId } });
      if (!p || p.franchiseId !== franchiseId) throw new ActionError("That player isn't on file in this universe.");
      if (p.teamId !== ctx.userTeam.id || !["ACTIVE", "INJURED", "MINORS"].includes(p.rosterStatus)) throw new ActionError(`${p.firstName} ${p.lastName} isn't in your organization.`);
      const open = await tx.injury.findFirst({ where: { playerId: p.id, status: "ACTIVE" } });
      if (open) throw new ActionError(`${p.firstName} ${p.lastName} already has an open injury (${open.description}). Update that one instead.`);
      let date = await actionDate(tx, ctx, input.date);
      if (input.gameId) {
        const g = await tx.game.findUnique({ where: { id: input.gameId } });
        if (!g || g.franchiseId !== franchiseId) throw new ActionError("That game isn't on file.");
        if (!input.date) date = g.date;
      }
      const days = input.expectedDays ?? (input.expectedReturnDate ? diffDays(date, input.expectedReturnDate) : INJURY_DEFAULT_DAYS[input.severity]);
      if (days < 1) throw new ActionError("The expected return has to be after the injury.");
      const expectedReturnDate = input.severity === "SEASON_ENDING" ? null : (input.expectedReturnDate ?? addDays(date, days));
      const i = await tx.injury.create({
        data: { franchiseId, playerId: p.id, seasonId: ctx.season.id, gameId: input.gameId ?? null, date, description: input.description, severity: input.severity, expectedDays: days, expectedReturnDate, notes: input.notes ?? null },
      });
      await syncStatus(tx, ctx, p.id);
      await reportedEvent(tx, ctx, i);
      await markDirty(tx, franchiseId);
      return { injuryId: i.id };
    },
    { timeout: 30_000, maxWait: 30_000 },
  );
}

export async function updateInjury(client: PrismaClient, franchiseId: string, injuryId: string, raw: InjuryUpdate): Promise<void> {
  const parsed = InjuryUpdateSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(issues(parsed.error));
  const u = parsed.data;
  await client.$transaction(
    async (tx) => {
      const ctx = await actionContext(tx, franchiseId);
      const before = await ownInjury(tx, franchiseId, injuryId);
      if (before.status !== "ACTIVE" && u.mode === "UPDATE") throw new ActionError("This injury is closed. Report a new one, or correct this one.");
      const severity = u.severity ?? before.severity;
      const expectedReturnDate = severity === "SEASON_ENDING" ? null : u.expectedReturnDate !== undefined ? u.expectedReturnDate : before.expectedReturnDate;
      const after = await tx.injury.update({
        where: { id: injuryId },
        data: {
          severity,
          description: u.description ?? before.description,
          expectedReturnDate,
          expectedDays: expectedReturnDate ? diffDays(before.date, expectedReturnDate) : before.expectedDays,
          notes: u.note ?? before.notes,
        },
      });
      await syncStatus(tx, ctx, before.playerId);
      if (u.mode === "CORRECT") {
        // Same key, new facts: the earlier version (and its coverage) is replaced.
        await reportedEvent(tx, ctx, after);
      } else {
        const date = await actionDate(tx, ctx, u.date);
        if (date < before.date) throw new ActionError("An update can't come before the injury.");
        const n = await tx.narrativeEvent.count({ where: { franchiseId, dedupeKey: { startsWith: `injury:${injuryId}:update:` } } });
        const worse = (Object.keys(INJURY_SEVERITIES) as InjurySeverity[]).indexOf(severity as InjurySeverity) > (Object.keys(INJURY_SEVERITIES) as InjurySeverity[]).indexOf(before.severity as InjurySeverity);
        await recordActionEvent(tx, {
          franchiseId,
          seasonId: before.seasonId ?? ctx.season.id,
          type: "INJURY_UPDATED",
          dedupeKey: `injury:${injuryId}:update:${n + 1}`,
          date,
          significance: u.setback || worse ? 50 : 25,
          facts: { injuryId, playerId: before.playerId, severity, setback: u.setback || worse },
          display: { note: u.note ?? null, description: after.description, expectedReturnDate, player: await playerDisplay(tx, before.playerId) },
          playerIds: [before.playerId],
          teamIds: [ctx.userTeam.id],
        });
      }
      await markDirty(tx, franchiseId);
    },
    { timeout: 30_000, maxWait: 30_000 },
  );
}

export async function markReturned(client: PrismaClient, franchiseId: string, injuryId: string, opts: { date?: string | null } = {}): Promise<void> {
  await client.$transaction(
    async (tx) => {
      const ctx = await actionContext(tx, franchiseId);
      const i = await ownInjury(tx, franchiseId, injuryId);
      if (i.status !== "ACTIVE") throw new ActionError("This player has already returned.");
      const date = await actionDate(tx, ctx, opts.date);
      if (date < i.date) throw new ActionError("The return can't come before the injury.");
      await tx.injury.update({ where: { id: injuryId }, data: { status: "RETURNED", actualReturnDate: date } });
      await syncStatus(tx, ctx, i.playerId);
      await recordActionEvent(tx, {
        franchiseId,
        seasonId: i.seasonId ?? ctx.season.id,
        type: "INJURY_RETURN",
        dedupeKey: `injury:${injuryId}:return`,
        date,
        significance: 35,
        facts: { injuryId, playerId: i.playerId, daysOut: diffDays(i.date, date) },
        display: { description: i.description, player: await playerDisplay(tx, i.playerId) },
        playerIds: [i.playerId],
        teamIds: [ctx.userTeam.id],
        retroactive: isRetroactive(ctx, date),
      });
      await markDirty(tx, franchiseId);
    },
    { timeout: 30_000, maxWait: 30_000 },
  );
}

/** Removes an injury entered by mistake, with everything written about it. */
export async function deleteInjury(client: PrismaClient, franchiseId: string, injuryId: string): Promise<void> {
  await client.$transaction(
    async (tx) => {
      const ctx = await actionContext(tx, franchiseId);
      const i = await ownInjury(tx, franchiseId, injuryId);
      const keys = await tx.narrativeEvent.findMany({ where: { franchiseId, dedupeKey: { startsWith: `injury:${injuryId}` }, status: "ACTIVE" }, select: { dedupeKey: true } });
      for (const k of new Set(keys.map((x) => x.dedupeKey))) {
        if (k === `injury:${injuryId}` || k.startsWith(`injury:${injuryId}:`)) await withdrawActionEvents(tx, franchiseId, k, "The injury report was removed.");
      }
      await tx.injury.delete({ where: { id: injuryId } });
      await syncStatus(tx, ctx, i.playerId);
      await markDirty(tx, franchiseId);
    },
    { timeout: 30_000, maxWait: 30_000 },
  );
}
