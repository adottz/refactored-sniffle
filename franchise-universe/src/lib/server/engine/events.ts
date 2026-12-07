/**
 * Narrative events in the database: the payload format, conversion to the
 * engine's event shape, and the one way user actions create events.
 */
import type { NarrativeEvent } from "@/generated/prisma/client";
import { factsHash, type Facts } from "@/lib/engine/events/types";
import { STORED_EFFECT_TYPES } from "@/lib/engine/metrics/consequences";
import type { ArcEvent } from "@/lib/engine/storylines/types";
import { parseJson } from "@/lib/util/format";
import { canonicalJson, stableHash } from "@/lib/util/rng";
import type { DbClient } from "../db-types";

export interface EventPayload {
  facts: Facts;
  display: Record<string, unknown>;
  playerIds: string[];
  teamIds: string[];
}

export function encodePayload(p: EventPayload): string {
  return JSON.stringify({ facts: p.facts, display: p.display, playerIds: p.playerIds, teamIds: p.teamIds });
}

export function decodePayload(raw: string): EventPayload {
  const p = parseJson<Partial<EventPayload>>(raw, {});
  return { facts: p.facts ?? {}, display: p.display ?? {}, playerIds: p.playerIds ?? [], teamIds: p.teamIds ?? [] };
}

export function toArcEvent(row: Pick<NarrativeEvent, "id" | "type" | "dedupeKey" | "factsHash" | "date" | "gameId" | "significance" | "payload" | "origin" | "createdAt">): ArcEvent {
  const p = decodePayload(row.payload);
  return {
    id: row.id,
    type: row.type,
    dedupeKey: row.dedupeKey,
    factsHash: row.factsHash,
    date: row.date,
    gameId: row.gameId,
    significance: row.significance,
    facts: p.facts,
    display: p.display,
    playerIds: p.playerIds,
    teamIds: p.teamIds,
    origin: row.origin,
    order: row.createdAt.getTime(),
  };
}

export interface ActionEventInput {
  franchiseId: string;
  seasonId: string | null;
  type: string;
  /** Unique per action (e.g. "trade:<transactionId>"). */
  dedupeKey: string;
  date: string;
  significance: number;
  facts: Facts;
  display?: Record<string, unknown>;
  playerIds?: string[];
  teamIds?: string[];
  gameId?: string | null;
  /** ACTION (the user did it) or SYSTEM (the universe's calendar did it). */
  origin?: "ACTION" | "SYSTEM";
  /** VERIFIED for user-entered facts. */
  dataBasis?: string;
  /** Not news (e.g. a move recorded long after it happened). */
  retroactive?: boolean;
}

/**
 * An event's identity. For events that carry their own effects (a press
 * answer, a conversation, a meeting), the effects are part of it: the same
 * words answered again under different circumstances (another day's mood,
 * a changed setting) are a new event, not the old one brought back with the
 * old numbers.
 */
function identityHash(input: ActionEventInput): string {
  const effects = input.display?.effects;
  return STORED_EFFECT_TYPES.has(input.type) && Array.isArray(effects) && effects.length ? stableHash(canonicalJson({ ...input.facts, storedEffects: effects })) : factsHash(input.facts);
}

/**
 * Records an event created by a user action or the calendar. Idempotent: the
 * same key and facts never create a second row, and an earlier version with
 * different facts is invalidated (its coverage is retracted by the engine).
 */
export async function recordActionEvent(db: DbClient, input: ActionEventInput): Promise<NarrativeEvent> {
  const hash = identityHash(input);
  const existing = await db.narrativeEvent.findMany({ where: { franchiseId: input.franchiseId, dedupeKey: input.dedupeKey } });
  const same = existing.find((e) => e.factsHash === hash);
  for (const e of existing) {
    if (e.id !== same?.id && e.status === "ACTIVE") {
      await invalidateEvent(db, e.id, "Replaced by an updated version of the same move.");
    }
  }
  if (same) {
    if (same.status !== "ACTIVE") await reactivateEvent(db, same.id);
    return (await db.narrativeEvent.findUnique({ where: { id: same.id } }))!;
  }
  return db.narrativeEvent.create({
    data: {
      franchiseId: input.franchiseId,
      seasonId: input.seasonId,
      gameId: input.gameId ?? null,
      type: input.type,
      dedupeKey: input.dedupeKey,
      factsHash: hash,
      date: input.date,
      significance: Math.round(input.significance),
      payload: encodePayload({ facts: input.facts, display: input.display ?? {}, playerIds: input.playerIds ?? [], teamIds: input.teamIds ?? [] }),
      dataBasis: input.dataBasis ?? "VERIFIED",
      origin: input.origin ?? "ACTION",
      retroactive: input.retroactive ?? false,
    },
  });
}

/** Withdraws an action event (the move was deleted) with all its coverage. */
export async function withdrawActionEvents(db: DbClient, franchiseId: string, dedupeKey: string, reason: string): Promise<void> {
  const rows = await db.narrativeEvent.findMany({ where: { franchiseId, dedupeKey, status: "ACTIVE" } });
  for (const r of rows) await invalidateEvent(db, r.id, reason);
}

/**
 * Invalidates an event and everything written from it: articles are retracted
 * with the reason, social posts hidden, metric changes voided. Storyline
 * developments are reconciled by the next engine run (arcs are replayed).
 */
export async function invalidateEvent(db: DbClient, eventId: string, reason: string): Promise<void> {
  await db.narrativeEvent.update({ where: { id: eventId }, data: { status: "INVALIDATED", invalidatedAt: new Date(), invalidationReason: reason } });
  const articles = await db.article.findMany({ where: { eventId, retracted: false }, select: { id: true, dedupeKey: true, franchiseId: true } });
  // "Retracted: the facts changed ...": the reason reads as the rest of the sentence.
  await retractArticles(db, articles, `Retracted: ${reason.charAt(0).toLowerCase()}${reason.slice(1)}`);
  await db.socialPost.updateMany({ where: { eventId, hidden: false }, data: { hidden: true } });
  await db.metricChange.updateMany({ where: { eventId, voided: false }, data: { voided: true, voidReason: "event-invalidated" } });
}

/** Brings back an event whose facts are true again, with the coverage it had. */
export async function reactivateEvent(db: DbClient, eventId: string): Promise<void> {
  await db.narrativeEvent.update({ where: { id: eventId }, data: { status: "ACTIVE", invalidatedAt: null, invalidationReason: null } });
  const articles = await db.article.findMany({ where: { eventId, retracted: true, correctionNote: { startsWith: "Retracted:" } }, select: { id: true, dedupeKey: true, franchiseId: true } });
  await restoreArticles(db, articles, null);
  await db.socialPost.updateMany({ where: { eventId, hidden: true }, data: { hidden: false } });
  await db.metricChange.updateMany({ where: { eventId, voided: true, voidReason: "event-invalidated" }, data: { voided: false, voidReason: null } });
}

/** Retracts articles (with the note shown on them) and hides the posts that promoted them. */
export async function retractArticles(db: DbClient, articles: Array<{ id: string; dedupeKey: string; franchiseId: string }>, note: string): Promise<void> {
  if (!articles.length) return;
  await db.article.updateMany({ where: { id: { in: articles.map((a) => a.id) } }, data: { retracted: true, correctionNote: note } });
  for (const a of articles) {
    await db.socialPost.updateMany({ where: { franchiseId: a.franchiseId, dedupeKey: { startsWith: `post:article:${a.dedupeKey}:` }, hidden: false }, data: { hidden: true } });
  }
}

/** Brings back retracted articles (with the note to show, if any) and the posts that promoted them. */
export async function restoreArticles(db: DbClient, articles: Array<{ id: string; dedupeKey: string; franchiseId: string }>, note: string | null): Promise<void> {
  if (!articles.length) return;
  await db.article.updateMany({ where: { id: { in: articles.map((a) => a.id) } }, data: { retracted: false, correctionNote: note } });
  for (const a of articles) {
    await db.socialPost.updateMany({ where: { franchiseId: a.franchiseId, dedupeKey: { startsWith: `post:article:${a.dedupeKey}:` }, hidden: true }, data: { hidden: false } });
  }
}
