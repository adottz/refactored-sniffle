/**
 * The user's controls over the narrative: pin, follow, dismiss and resolve
 * storylines, correct how one is described, add notes, create custom
 * storylines and custom events, mark clinches and calendar notes, and remove
 * an article or post that got something wrong.
 *
 * Engine-built storylines are replayed from events on every run, so the
 * user's choices live in their own columns (flags, userOverride, userTitle,
 * userDescription) that replays never overwrite. Notes on them are events
 * (CUSTOM_EVENT) so they sit in the arc's timeline like any development.
 */
import { newId as createId } from "@/lib/util/rng";
import type { PrismaClient, Storyline } from "@/generated/prisma/client";
import { OPEN_STORYLINE_STATUSES } from "@/lib/domain/enums";
import {
  CalendarMarkSchema,
  CustomEventSchema,
  CustomStorylineSchema,
  StorylineNoteSchema,
  type CalendarMarkInput,
  type CustomEventInput,
  type CustomStorylineInput,
  type StorylineNoteInput,
} from "@/lib/domain/inputs";
import { z } from "zod";
import type { DbClient } from "../db-types";
import { recordActionEvent, withdrawActionEvents } from "../engine/events";
import { actionContext, actionDate, ActionError, isRetroactive, markDirty } from "../universe/context";

function issues(err: { issues: Array<{ path: PropertyKey[]; message: string }> }): string {
  return err.issues.map((i) => `${i.path.map(String).join(".") || "input"}: ${i.message}`).join("; ");
}

async function ownStoryline(tx: DbClient, franchiseId: string, id: string): Promise<Storyline> {
  const s = await tx.storyline.findUnique({ where: { id } });
  if (!s || s.franchiseId !== franchiseId) throw new ActionError("That storyline doesn't exist in this universe.");
  return s;
}

const FlagsSchema = z.object({ pinned: z.boolean().optional(), followed: z.boolean().optional(), dismissed: z.boolean().optional() });

export async function setStorylineFlags(client: PrismaClient, franchiseId: string, storylineId: string, raw: z.input<typeof FlagsSchema>): Promise<void> {
  const flags = FlagsSchema.parse(raw);
  await ownStoryline(client, franchiseId, storylineId);
  // Dismissing unpins and unfollows; pinning or following brings it back.
  const data = { ...flags };
  if (flags.dismissed) Object.assign(data, { pinned: false, followed: false });
  if (flags.pinned || flags.followed) data.dismissed = false;
  await client.storyline.update({ where: { id: storylineId }, data });
}

/** Closes a storyline by hand. Engine-built arcs stay closed through replays. */
export async function resolveStoryline(client: PrismaClient, franchiseId: string, storylineId: string, note?: string | null): Promise<void> {
  await client.$transaction(async (tx) => {
    const ctx = await actionContext(tx, franchiseId);
    const s = await ownStoryline(tx, franchiseId, storylineId);
    if (!OPEN_STORYLINE_STATUSES.includes(s.status as (typeof OPEN_STORYLINE_STATUSES)[number])) throw new ActionError("This storyline is already closed.");
    const date = ctx.franchise.currentDate;
    if (s.isCustom) {
      await tx.storyline.update({ where: { id: s.id }, data: { status: "RESOLVED", resolvedDate: date, lastDevelopmentDate: date, direction: "Resolved" } });
    } else {
      await tx.storyline.update({ where: { id: s.id }, data: { userOverride: "RESOLVED", userOverrideDate: date } });
    }
    await tx.storylineDevelopment.create({
      data: {
        franchiseId,
        storylineId: s.id,
        date,
        kind: "RESOLVED",
        title: "Marked resolved by you",
        body: note?.trim() || "You closed this storyline.",
        statusAfter: "RESOLVED",
        importanceAfter: s.importance,
        directionAfter: "Resolved",
        dedupeKey: `user-resolve:${s.id}:${createId()}`,
      },
    });
    await markDirty(tx, franchiseId);
  });
}

/** Reopens a storyline the user resolved by hand. */
export async function reopenStoryline(client: PrismaClient, franchiseId: string, storylineId: string): Promise<void> {
  await client.$transaction(async (tx) => {
    const ctx = await actionContext(tx, franchiseId);
    const s = await ownStoryline(tx, franchiseId, storylineId);
    if (s.isCustom) {
      if (s.status !== "RESOLVED" && s.status !== "ARCHIVED") throw new ActionError("This storyline is open.");
      await tx.storyline.update({ where: { id: s.id }, data: { status: "ACTIVE", resolvedDate: null, direction: "Reopened" } });
    } else {
      if (!s.userOverride) throw new ActionError("Only storylines you resolved by hand can be reopened.");
      await tx.storyline.update({ where: { id: s.id }, data: { userOverride: null, userOverrideDate: null } });
    }
    // The hand-resolution entries leave the timeline with it.
    await tx.storylineDevelopment.deleteMany({ where: { storylineId: s.id, dedupeKey: { startsWith: `user-resolve:${s.id}:` } } });
    await tx.storylineDevelopment.create({
      data: {
        franchiseId,
        storylineId: s.id,
        date: ctx.franchise.currentDate,
        kind: "USER_NOTE",
        title: "Reopened by you",
        body: "You reopened this storyline.",
        statusAfter: "ACTIVE",
        importanceAfter: s.importance,
        directionAfter: s.direction,
        dedupeKey: `user-reopen:${s.id}:${createId()}`,
      },
    });
    await markDirty(tx, franchiseId);
  });
}

const EditSchema = z.object({
  title: z
    .string()
    .trim()
    .max(120)
    .transform((v) => v || null)
    .nullable(),
  description: z
    .string()
    .trim()
    .max(1000)
    .transform((v) => v || null)
    .nullable(),
});

/** Corrects how a storyline is described (empty restores the engine's wording). */
export async function editStoryline(client: PrismaClient, franchiseId: string, storylineId: string, raw: z.input<typeof EditSchema>): Promise<void> {
  const parsed = EditSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(issues(parsed.error));
  const s = await ownStoryline(client, franchiseId, storylineId);
  if (s.isCustom) {
    if (!parsed.data.title || !parsed.data.description) throw new ActionError("A custom storyline needs a title and a description.");
    await client.storyline.update({ where: { id: s.id }, data: { title: parsed.data.title, description: parsed.data.description } });
    return;
  }
  await client.storyline.update({ where: { id: s.id }, data: { userTitle: parsed.data.title, userDescription: parsed.data.description } });
}

export async function createCustomStoryline(client: PrismaClient, franchiseId: string, raw: CustomStorylineInput): Promise<{ storylineId: string }> {
  const parsed = CustomStorylineSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(issues(parsed.error));
  const input = parsed.data;
  return client.$transaction(async (tx) => {
    const ctx = await actionContext(tx, franchiseId);
    const players = input.playerIds.length ? await tx.player.findMany({ where: { id: { in: input.playerIds }, franchiseId }, select: { id: true } }) : [];
    if (players.length !== input.playerIds.length) throw new ActionError("A player you picked isn't on file.");
    const teamIds = Array.from(new Set([ctx.userTeam.id, ...input.teamIds]));
    const teams = await tx.team.findMany({ where: { id: { in: teamIds }, franchiseId }, select: { id: true } });
    if (teams.length !== teamIds.length) throw new ActionError("A team you picked isn't in this universe.");
    const date = ctx.franchise.currentDate;
    const s = await tx.storyline.create({
      data: {
        franchiseId,
        seasonId: ctx.season.id,
        arcKey: `custom:${createId()}`,
        type: "CUSTOM",
        title: input.title,
        description: input.description,
        importance: input.importance,
        status: "ACTIVE",
        direction: "Developing",
        possibleDevelopments: JSON.stringify(input.possibleDevelopments),
        resolutionConditions: input.resolutionConditions ?? "Resolved when you mark it resolved.",
        createdDate: date,
        lastDevelopmentDate: date,
        isCustom: true,
        followed: true,
        players: { create: input.playerIds.map((playerId) => ({ playerId })) },
        teams: { create: teamIds.map((teamId) => ({ teamId })) },
      },
    });
    await tx.storylineDevelopment.create({
      data: { franchiseId, storylineId: s.id, date, kind: "OPENED", title: "Created by you", body: input.description, statusAfter: "ACTIVE", importanceAfter: input.importance, directionAfter: "Developing", dedupeKey: `custom-open:${s.id}` },
    });
    return { storylineId: s.id };
  });
}

/**
 * Adds the user's note to a storyline's timeline. On an engine-built arc it's
 * an event (so it survives replays); "publish" also runs it as a news item.
 */
export async function addStorylineNote(client: PrismaClient, franchiseId: string, storylineId: string, raw: StorylineNoteInput): Promise<void> {
  const parsed = StorylineNoteSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(issues(parsed.error));
  const n = parsed.data;
  await client.$transaction(async (tx) => {
    const ctx = await actionContext(tx, franchiseId);
    const s = await ownStoryline(tx, franchiseId, storylineId);
    const date = await actionDate(tx, ctx, n.date);
    if (s.isCustom) {
      await tx.storylineDevelopment.create({
        data: {
          franchiseId,
          storylineId: s.id,
          date,
          kind: "USER_NOTE",
          title: n.title,
          body: n.body,
          statusAfter: s.status,
          importanceAfter: n.importance ?? s.importance,
          directionAfter: s.direction,
          dedupeKey: `custom-note:${s.id}:${createId()}`,
        },
      });
      await tx.storyline.update({ where: { id: s.id }, data: { lastDevelopmentDate: date > s.lastDevelopmentDate ? date : s.lastDevelopmentDate, importance: n.importance ?? s.importance } });
      if (n.publish) await customEventInTx(tx, franchiseId, { date, title: n.title, description: n.body, importance: Math.max(3, n.importance ?? 3), playerIds: [], storylineKey: null });
      return;
    }
    if (s.seasonId !== ctx.season.id) throw new ActionError("Notes can only be added to this season's storylines.");
    if (!OPEN_STORYLINE_STATUSES.includes(s.status as (typeof OPEN_STORYLINE_STATUSES)[number])) throw new ActionError("This storyline is closed. Reopen it or start a custom one.");
    await customEventInTx(tx, franchiseId, { date, title: n.title, description: n.body, importance: n.publish ? Math.max(3, n.importance ?? 3) : null, playerIds: [], storylineKey: s.arcKey });
    await markDirty(tx, franchiseId);
  });
}

async function customEventInTx(tx: DbClient, franchiseId: string, e: { date: string; title: string; description: string; importance: number | null; playerIds: string[]; storylineKey: string | null }): Promise<string> {
  const ctx = await actionContext(tx, franchiseId);
  const id = createId();
  await recordActionEvent(tx, {
    franchiseId,
    seasonId: ctx.season.id,
    type: "CUSTOM_EVENT",
    dedupeKey: `custom:${id}`,
    date: e.date,
    significance: (e.importance ?? 1) * 15,
    facts: { importance: e.importance, storylineKey: e.storylineKey },
    display: { title: e.title, description: e.description },
    playerIds: e.playerIds,
    teamIds: [ctx.userTeam.id],
    retroactive: isRetroactive(ctx, e.date),
  });
  return id;
}

/** A custom event: news of the user's own (importance 3+ runs as an article). */
export async function addCustomEvent(client: PrismaClient, franchiseId: string, raw: CustomEventInput): Promise<{ eventKey: string }> {
  const parsed = CustomEventSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(issues(parsed.error));
  const e = parsed.data;
  return client.$transaction(async (tx) => {
    const ctx = await actionContext(tx, franchiseId);
    const date = await actionDate(tx, ctx, e.date);
    if (e.playerIds.length) {
      const found = await tx.player.count({ where: { id: { in: e.playerIds }, franchiseId } });
      if (found !== e.playerIds.length) throw new ActionError("A player you picked isn't on file.");
    }
    let storylineKey: string | null = null;
    if (e.storylineId) {
      const s = await ownStoryline(tx, franchiseId, e.storylineId);
      if (!s.isCustom) storylineKey = s.arcKey;
    }
    const id = await customEventInTx(tx, franchiseId, { date, title: e.title, description: e.description, importance: e.importance, playerIds: e.playerIds, storylineKey });
    await markDirty(tx, franchiseId);
    return { eventKey: `custom:${id}` };
  });
}

/** Withdraws a custom event the user added (and what was written from it). */
export async function deleteCustomEvent(client: PrismaClient, franchiseId: string, eventId: string): Promise<void> {
  const e = await client.narrativeEvent.findUnique({ where: { id: eventId } });
  if (!e || e.franchiseId !== franchiseId || e.type !== "CUSTOM_EVENT") throw new ActionError("Only events you added can be removed.");
  await client.$transaction(async (tx) => {
    await withdrawActionEvents(tx, franchiseId, e.dedupeKey, "You removed this event.");
    await markDirty(tx, franchiseId);
  });
}

const MARK_TEXT: Record<string, { title: string; text: (team: string) => string }> = {
  CLINCHED_PLAYOFFS: { title: "Clinched a Playoff Spot", text: (t) => `The ${t} have clinched a playoff spot.` },
  CLINCHED_DIVISION: { title: "Clinched the Division", text: (t) => `The ${t} have clinched the division.` },
  CLINCHED_BYE: { title: "Clinched a First-Round Bye", text: (t) => `The ${t} have clinched a first-round bye.` },
  ELIMINATED: { title: "Eliminated From Contention", text: (t) => `The ${t} have been eliminated from postseason contention.` },
};

/** Clinches, elimination, the All-Star break or a note on the calendar, as entered from the game. */
export async function addCalendarMark(client: PrismaClient, franchiseId: string, raw: CalendarMarkInput): Promise<{ calendarEventId: string }> {
  const parsed = CalendarMarkSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(issues(parsed.error));
  const m = parsed.data;
  return client.$transaction(async (tx) => {
    const ctx = await actionContext(tx, franchiseId);
    const date = await actionDate(tx, ctx, m.date);
    const preset = MARK_TEXT[m.type];
    const title = m.title ?? preset?.title ?? (m.type === "ALL_STAR_BREAK" ? "All-Star Break" : null);
    if (!title) throw new ActionError("Give the note a title.");
    const row = await tx.calendarEvent.create({ data: { franchiseId, seasonId: ctx.season.id, date, type: m.type, title, description: m.description ?? null, source: "USER" } });
    const team = ctx.userTeam.name;
    if (m.type.startsWith("CLINCHED")) {
      await recordActionEvent(tx, {
        franchiseId,
        seasonId: ctx.season.id,
        type: "CLINCH_MARKED",
        dedupeKey: `calendar:${row.id}`,
        date,
        significance: 80,
        facts: { calendarEventId: row.id, kind: m.type },
        display: { title, description: m.description ?? preset!.text(team) },
        teamIds: [ctx.userTeam.id],
        retroactive: isRetroactive(ctx, date),
      });
    } else if (m.type === "ELIMINATED") {
      await recordActionEvent(tx, {
        franchiseId,
        seasonId: ctx.season.id,
        type: "CUSTOM_EVENT",
        dedupeKey: `calendar:${row.id}`,
        date,
        significance: 60,
        facts: { importance: 3, storylineKey: null, kind: "ELIMINATED" },
        display: { title, description: m.description ?? preset!.text(team) },
        teamIds: [ctx.userTeam.id],
        retroactive: isRetroactive(ctx, date),
      });
    }
    await markDirty(tx, franchiseId);
    return { calendarEventId: row.id };
  });
}

export async function deleteCalendarMark(client: PrismaClient, franchiseId: string, calendarEventId: string): Promise<void> {
  await client.$transaction(async (tx) => {
    const row = await tx.calendarEvent.findUnique({ where: { id: calendarEventId } });
    if (!row || row.franchiseId !== franchiseId || row.source !== "USER") throw new ActionError("Only calendar entries you added can be removed.");
    await withdrawActionEvents(tx, franchiseId, `calendar:${row.id}`, "You removed this calendar entry.");
    await tx.calendarEvent.delete({ where: { id: row.id } });
    await markDirty(tx, franchiseId);
  });
}

// ---------------------------------------------------------------------------
// Corrections to coverage

/** Takes an article out of the feeds (kept in history, marked as removed by you). */
export async function setArticleHidden(client: PrismaClient, franchiseId: string, articleId: string, hidden: boolean): Promise<void> {
  const a = await client.article.findUnique({ where: { id: articleId }, select: { franchiseId: true } });
  if (!a || a.franchiseId !== franchiseId) throw new ActionError("That article doesn't exist in this universe.");
  await client.article.update({ where: { id: articleId }, data: { userHidden: hidden } });
}

export async function setPostHidden(client: PrismaClient, franchiseId: string, postId: string, hidden: boolean): Promise<void> {
  const p = await client.socialPost.findUnique({ where: { id: postId }, select: { franchiseId: true } });
  if (!p || p.franchiseId !== franchiseId) throw new ActionError("That post doesn't exist in this universe.");
  await client.socialPost.update({ where: { id: postId }, data: { userHidden: hidden } });
}

export async function markArticlesRead(client: PrismaClient, franchiseId: string, ids: string[] | "ALL"): Promise<void> {
  await client.article.updateMany({ where: { franchiseId, read: false, ...(ids === "ALL" ? {} : { id: { in: ids } }) }, data: { read: true } });
}
