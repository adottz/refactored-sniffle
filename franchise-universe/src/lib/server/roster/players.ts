/**
 * The roster: adding, editing, importing and removing players, role changes,
 * relationships, and the user's own adjustments to how a player feels.
 *
 * A role change is news (ROLE_CHANGED); a change of roster status goes through
 * the matching move (call-up, option, release, retirement) so it is recorded
 * as a transaction and covered like one. Injuries go through the injury
 * report. Removing a player is only allowed while nothing references them;
 * otherwise release or retire them instead, so history stays intact.
 */
import type { Player, PrismaClient } from "@/generated/prisma/client";
import { PLAYER_METRICS, type PlayerMetric } from "@/lib/domain/enums";
import { PlayerInputSchema, type MoveKind, type PlayerData, type PlayerInput } from "@/lib/domain/inputs";
import { z } from "zod";
import type { DbClient } from "../db-types";
import { recordActionEvent } from "../engine/events";
import { moveInTx } from "../transactions/record";
import { actionContext, actionDate, ActionError, isRetroactive, markDirty, type ActionContext } from "../universe/context";
import { ensurePlayerAccount } from "./accounts";

function issues(err: { issues: Array<{ path: PropertyKey[]; message: string }> }): string {
  return err.issues.map((i) => `${i.path.map(String).join(".") || "player"}: ${i.message}`).join("; ");
}

const name = (p: Pick<Player, "firstName" | "lastName">) => `${p.firstName} ${p.lastName}`;

async function ownPlayer(tx: DbClient, franchiseId: string, id: string): Promise<Player> {
  const p = await tx.player.findUnique({ where: { id } });
  if (!p || p.franchiseId !== franchiseId) throw new ActionError("That player isn't on file in this universe.");
  return p;
}

async function jerseyClash(tx: DbClient, ctx: ActionContext, jersey: number | null | undefined, exceptId?: string): Promise<Player | null> {
  if (jersey == null) return null;
  return tx.player.findFirst({ where: { franchiseId: ctx.franchise.id, teamId: ctx.userTeam.id, jerseyNumber: jersey, rosterStatus: { in: ["ACTIVE", "INJURED"] }, ...(exceptId ? { id: { not: exceptId } } : {}) } });
}

/** Adds a player to your organization (roster building, not news: record a signing for that). */
export async function createPlayer(client: PrismaClient, franchiseId: string, raw: PlayerInput): Promise<Player> {
  const parsed = PlayerInputSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(issues(parsed.error));
  const data = parsed.data;
  if (data.rosterStatus !== "ACTIVE" && data.rosterStatus !== "MINORS") throw new ActionError("New players start on the active roster or in the minors. Record injuries with the injury report.");
  return client.$transaction(async (tx) => {
    const ctx = await actionContext(tx, franchiseId);
    const clash = await jerseyClash(tx, ctx, data.jerseyNumber);
    if (clash) throw new ActionError(`Number ${data.jerseyNumber} already belongs to ${name(clash)}.`);
    const p = await tx.player.create({ data: { ...data, franchiseId, teamId: ctx.userTeam.id, ageAsOfYear: data.age != null ? ctx.season.year : null } });
    await ensurePlayerAccount(tx, ctx.franchise, p);
    await markDirty(tx, franchiseId);
    return p;
  });
}

/** Adds several players at once (a CSV import). Rows that clash with the roster are skipped and reported. */
export async function importPlayers(client: PrismaClient, franchiseId: string, players: PlayerData[]): Promise<{ created: number; skipped: string[] }> {
  const rows = z.array(PlayerInputSchema).max(120).safeParse(players);
  if (!rows.success) throw new ActionError(issues(rows.error));
  return client.$transaction(
    async (tx) => {
      const ctx = await actionContext(tx, franchiseId);
      const existing = await tx.player.findMany({ where: { franchiseId, teamId: ctx.userTeam.id, rosterStatus: { in: ["ACTIVE", "INJURED", "MINORS"] } } });
      const names = new Set(existing.map((p) => name(p).toLowerCase()));
      const numbers = new Map(existing.filter((p) => p.jerseyNumber != null && p.rosterStatus !== "MINORS").map((p) => [p.jerseyNumber!, name(p)]));
      const skipped: string[] = [];
      let created = 0;
      for (const data of rows.data) {
        const full = name(data);
        if (names.has(full.toLowerCase())) {
          skipped.push(`${full}: already on the roster.`);
          continue;
        }
        if (data.rosterStatus !== "ACTIVE" && data.rosterStatus !== "MINORS") {
          skipped.push(`${full}: only Active or Minors can be imported.`);
          continue;
        }
        if (data.jerseyNumber != null && data.rosterStatus === "ACTIVE" && numbers.has(data.jerseyNumber)) {
          skipped.push(`${full}: number ${data.jerseyNumber} already belongs to ${numbers.get(data.jerseyNumber)}.`);
          continue;
        }
        const p = await tx.player.create({ data: { ...data, franchiseId, teamId: ctx.userTeam.id, ageAsOfYear: data.age != null ? ctx.season.year : null } });
        await ensurePlayerAccount(tx, ctx.franchise, p);
        names.add(full.toLowerCase());
        if (data.jerseyNumber != null && data.rosterStatus === "ACTIVE") numbers.set(data.jerseyNumber, full);
        created++;
      }
      if (created) await markDirty(tx, franchiseId);
      return { created, skipped };
    },
    { timeout: 60_000, maxWait: 30_000 },
  );
}

const STATUS_MOVES: Record<string, MoveKind> = {
  "ACTIVE>MINORS": "OPTION",
  "MINORS>ACTIVE": "CALL_UP",
  "ACTIVE>FREE_AGENT": "RELEASE",
  "MINORS>FREE_AGENT": "RELEASE",
  "INJURED>FREE_AGENT": "RELEASE",
  "ACTIVE>RETIRED": "RETIREMENT",
  "MINORS>RETIRED": "RETIREMENT",
  "INJURED>RETIRED": "RETIREMENT",
  "FREE_AGENT>RETIRED": "RETIREMENT",
};

/**
 * Saves a player's profile. A new role is recorded as a role change (news,
 * with consequences); a new roster status goes through the matching move.
 */
export async function updatePlayer(client: PrismaClient, franchiseId: string, playerId: string, raw: PlayerInput, opts: { note?: string | null; date?: string | null } = {}): Promise<{ moves: string[]; roleChanged: boolean }> {
  const parsed = PlayerInputSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(issues(parsed.error));
  const data = parsed.data;
  return client.$transaction(
    async (tx) => {
      const ctx = await actionContext(tx, franchiseId);
      const before = await ownPlayer(tx, franchiseId, playerId);
      const moves: string[] = [];
      const onClub = before.teamId === ctx.userTeam.id;
      if (data.rosterStatus !== before.rosterStatus) {
        if (data.rosterStatus === "INJURED" || before.rosterStatus === "INJURED" && data.rosterStatus === "ACTIVE") {
          throw new ActionError("Use the injury report to put a player on the injured list or bring one back.");
        }
        const move = STATUS_MOVES[`${before.rosterStatus}>${data.rosterStatus}`];
        if (!move) throw new ActionError(before.rosterStatus === "FREE_AGENT" || before.rosterStatus === "RETIRED" ? "To bring this player into your organization, record a signing." : "That roster change isn't possible here.");
        if (!onClub && move !== "RETIREMENT") throw new ActionError(`${name(before)} isn't in your organization.`);
        moves.push(await moveInTx(tx, ctx, { playerId, kind: move, date: opts.date, note: opts.note }));
      }
      const clash = data.rosterStatus === "ACTIVE" ? await jerseyClash(tx, ctx, data.jerseyNumber, playerId) : null;
      if (clash) throw new ActionError(`Number ${data.jerseyNumber} already belongs to ${name(clash)}.`);

      const roleChanged = data.role !== before.role && onClub && data.rosterStatus !== "RETIRED" && data.rosterStatus !== "FREE_AGENT";
      if (roleChanged) await recordRoleChange(tx, ctx, before, data.role, opts);

      // The move already set status/team; everything else is the profile.
      const { rosterStatus: _status, ...profile } = data;
      void _status;
      const ageAsOfYear = data.age == null ? null : data.age !== before.age || before.ageAsOfYear == null ? ctx.season.year : before.ageAsOfYear;
      const after = await tx.player.update({ where: { id: playerId }, data: { ...profile, ageAsOfYear } });
      await ensurePlayerAccount(tx, ctx.franchise, after);
      await markDirty(tx, franchiseId);
      return { moves, roleChanged };
    },
    { timeout: 30_000, maxWait: 30_000 },
  );
}

async function recordRoleChange(tx: DbClient, ctx: ActionContext, p: Player, to: string, opts: { note?: string | null; date?: string | null }): Promise<void> {
  const date = await actionDate(tx, ctx, opts.date);
  const n = await tx.narrativeEvent.count({ where: { franchiseId: ctx.franchise.id, type: "ROLE_CHANGED", dedupeKey: { startsWith: `role:${p.id}:` } } });
  await recordActionEvent(tx, {
    franchiseId: ctx.franchise.id,
    seasonId: ctx.season.id,
    type: "ROLE_CHANGED",
    dedupeKey: `role:${p.id}:${n + 1}`,
    date,
    significance: p.role === "CLOSER" || to === "CLOSER" || p.role === "ACE" || to === "ACE" ? 55 : 40,
    facts: { playerId: p.id, from: p.role, to },
    display: { note: opts.note ?? null, player: { id: p.id, name: name(p), lastName: p.lastName } },
    playerIds: [p.id],
    teamIds: [ctx.userTeam.id],
    retroactive: isRetroactive(ctx, date),
  });
}

/** Changes only a player's role (the quick action on the roster page). */
export async function changeRole(client: PrismaClient, franchiseId: string, playerId: string, role: string, opts: { note?: string | null; date?: string | null } = {}): Promise<void> {
  const parsedRole = PlayerInputSchema.shape.role.safeParse(role);
  if (!parsedRole.success) throw new ActionError("Unknown role.");
  await client.$transaction(async (tx) => {
    const ctx = await actionContext(tx, franchiseId);
    const p = await ownPlayer(tx, franchiseId, playerId);
    if (p.teamId !== ctx.userTeam.id || !["ACTIVE", "INJURED", "MINORS"].includes(p.rosterStatus)) throw new ActionError(`${name(p)} isn't in your organization.`);
    if (p.role === parsedRole.data) return;
    await recordRoleChange(tx, ctx, p, parsedRole.data, opts);
    await tx.player.update({ where: { id: playerId }, data: { role: parsedRole.data } });
    await markDirty(tx, franchiseId);
  });
}

/**
 * Removes a player entered by mistake. Refused once the player is part of the
 * record (games, moves, injuries, stories): release or retire them instead.
 */
export async function deletePlayer(client: PrismaClient, franchiseId: string, playerId: string): Promise<void> {
  await client.$transaction(async (tx) => {
    const p = await ownPlayer(tx, franchiseId, playerId);
    const [lines, assets, injuries, events, starts, potg] = await Promise.all([
      tx.playerGameStat.count({ where: { playerId } }),
      tx.transactionAsset.count({ where: { playerId } }),
      tx.injury.count({ where: { playerId } }),
      tx.narrativeEvent.count({ where: { franchiseId, status: "ACTIVE", payload: { contains: playerId } } }),
      tx.game.count({ where: { OR: [{ starterId: playerId }, { blownSaveById: playerId }] } }),
      tx.game.count({ where: { playerOfGameId: playerId } }),
    ]);
    if (lines + assets + injuries + events + starts + potg > 0) {
      throw new ActionError(`${name(p)} is already part of this universe's history (games, moves or stories). Release or retire the player instead.`);
    }
    await tx.socialAccount.deleteMany({ where: { playerId } });
    await tx.player.delete({ where: { id: playerId } });
    await markDirty(tx, franchiseId);
  });
}

// ---------------------------------------------------------------------------
// Relationships and adjustments

export const RELATIONSHIP_KINDS = { NEUTRAL: "Neutral", FRIENDS: "Friends", MENTOR: "Mentor and protégé", RIVALS: "Rivals", TENSION: "Tension" } as const;

const RelationshipSchema = z.object({
  playerAId: z.string().min(1),
  playerBId: z.string().min(1),
  kind: z.enum(Object.keys(RELATIONSHIP_KINDS) as [keyof typeof RELATIONSHIP_KINDS, ...Array<keyof typeof RELATIONSHIP_KINDS>]),
  baseValue: z.number().int().min(-100).max(100),
  note: z
    .string()
    .trim()
    .max(300)
    .transform((v) => v || null)
    .nullable()
    .optional(),
});
export type RelationshipInput = z.input<typeof RelationshipSchema>;

/** Sets how two teammates get along (stored once per pair, in a fixed order). */
export async function setRelationship(client: PrismaClient, franchiseId: string, raw: RelationshipInput): Promise<void> {
  const parsed = RelationshipSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(issues(parsed.error));
  const r = parsed.data;
  if (r.playerAId === r.playerBId) throw new ActionError("Pick two different players.");
  const [a, b] = [r.playerAId, r.playerBId].sort();
  await client.$transaction(async (tx) => {
    await ownPlayer(tx, franchiseId, a);
    await ownPlayer(tx, franchiseId, b);
    await tx.relationship.upsert({
      where: { franchiseId_playerAId_playerBId: { franchiseId, playerAId: a, playerBId: b } },
      create: { franchiseId, playerAId: a, playerBId: b, kind: r.kind, baseValue: r.baseValue, note: r.note ?? null },
      update: { kind: r.kind, baseValue: r.baseValue, note: r.note ?? null },
    });
    await markDirty(tx, franchiseId);
  });
}

export async function deleteRelationship(client: PrismaClient, franchiseId: string, relationshipId: string): Promise<void> {
  const r = await client.relationship.findUnique({ where: { id: relationshipId } });
  if (!r || r.franchiseId !== franchiseId) throw new ActionError("That relationship doesn't exist in this universe.");
  await client.relationship.delete({ where: { id: relationshipId } });
}

const AdjustSchema = z.object({
  playerId: z.string().min(1),
  metric: z.enum(Object.keys(PLAYER_METRICS) as [PlayerMetric, ...PlayerMetric[]]),
  delta: z.number().int().min(-50).max(50).refine((n) => n !== 0, "Choose a change."),
  reason: z.string().trim().min(1, "Say why (it's shown in the player's history).").max(200),
});
export type AdjustInput = z.input<typeof AdjustSchema>;

/** The user's own correction to a player's morale, trust, confidence or fan approval (kept, never fades). */
export async function adjustPlayerMetric(client: PrismaClient, franchiseId: string, raw: AdjustInput): Promise<void> {
  const parsed = AdjustSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(issues(parsed.error));
  const a = parsed.data;
  await client.$transaction(async (tx) => {
    const ctx = await actionContext(tx, franchiseId);
    await ownPlayer(tx, franchiseId, a.playerId);
    await tx.metricChange.create({
      data: { franchiseId, date: ctx.franchise.currentDate, metric: a.metric, playerId: a.playerId, delta: a.delta, reason: `Adjusted by you: ${a.reason}`, source: "USER_ADJUST", halfLifeDays: null },
    });
    await markDirty(tx, franchiseId);
  });
}

/** The user's own correction to a relationship's value between two teammates. */
export async function adjustRelationship(client: PrismaClient, franchiseId: string, raw: { playerAId: string; playerBId: string; delta: number; reason: string }): Promise<void> {
  const parsed = z.object({ playerAId: z.string().min(1), playerBId: z.string().min(1), delta: z.number().int().min(-100).max(100).refine((n) => n !== 0), reason: z.string().trim().min(1).max(200) }).safeParse(raw);
  if (!parsed.success) throw new ActionError(issues(parsed.error));
  const a = parsed.data;
  await client.$transaction(async (tx) => {
    const ctx = await actionContext(tx, franchiseId);
    await ownPlayer(tx, franchiseId, a.playerAId);
    await ownPlayer(tx, franchiseId, a.playerBId);
    await tx.metricChange.create({
      data: { franchiseId, date: ctx.franchise.currentDate, metric: "RELATIONSHIP", playerId: a.playerAId, otherPlayerId: a.playerBId, delta: a.delta, reason: `Adjusted by you: ${a.reason}`, source: "USER_ADJUST", halfLifeDays: null },
    });
  });
}
