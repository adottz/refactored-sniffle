/**
 * The daily cycle's records: trade rumors (fiction until a trade is entered)
 * and the universe's unexpected events. The engines in engine/daily decide
 * what happens; this stores it as rumors and events so the rest of the
 * universe (storylines, coverage, fan reactions, metrics) picks it up.
 */
import { RUMOR_STATUSES } from "@/lib/domain/enums";
import { RANDOM_EVENT_KINDS, type RandomEventPlan } from "@/lib/engine/daily/random-events";
import { RUMOR_NEEDS, type RumorDay } from "@/lib/engine/daily/rumors";
import type { InteractionWorld } from "@/lib/engine/interactions/world";
import { diffDays } from "@/lib/util/dates";
import { parseJson } from "@/lib/util/format";
import type { DbClient } from "../db-types";
import { decodePayload, reactivateEvent, recordActionEvent, withdrawActionEvents } from "../engine/events";

/** Events dated more than this many days before the universe clock are history, not news. */
const NEWS_WINDOW_DAYS = 7;

export interface DailyContext {
  franchiseId: string;
  seasonId: string;
  userTeamId: string;
  /** The universe clock (not the day being lived). */
  today: string;
}

interface RumorUpdateEntry {
  date: string;
  text: string;
  status: string;
  transactionId?: string;
}

// ---------------------------------------------------------------------------
// Random events

/** Stores a random event as a SYSTEM event. Its effects are decided now and applied as stored. */
export async function recordRandomEvent(db: DbClient, ctx: DailyContext, plan: RandomEventPlan, w: InteractionWorld): Promise<void> {
  const who = (id: string | null) => (id ? { id, name: w.players.get(id)?.name ?? null } : null);
  await recordActionEvent(db, {
    franchiseId: ctx.franchiseId,
    seasonId: ctx.seasonId,
    type: "RANDOM_EVENT",
    dedupeKey: plan.dedupeKey,
    date: plan.date,
    significance: plan.significance,
    facts: { kind: plan.kind, playerId: plan.playerId, otherPlayerId: plan.otherPlayerId, importance: plan.importance, sourceKey: plan.sourceKey },
    display: { title: plan.title, text: plan.text, kindLabel: RANDOM_EVENT_KINDS[plan.kind], player: who(plan.playerId), otherPlayer: who(plan.otherPlayerId), effects: plan.effects },
    playerIds: [plan.playerId, plan.otherPlayerId].filter((x): x is string => Boolean(x)),
    teamIds: [ctx.userTeamId],
    origin: "SYSTEM",
    dataBasis: "NARRATIVE",
    retroactive: diffDays(plan.date, ctx.today) > NEWS_WINDOW_DAYS,
  });
}

/** Why a random event was withdrawn when what it grew out of went away (also how it's found again). */
export const STALE_RANDOM_EVENT_REASON = "What this was about was corrected or undone.";

/**
 * Random events whose situation was corrected away (the box score with the
 * hot stretch was fixed, the call-up was deleted, a promise that looked broken
 * turned out kept) are withdrawn with their coverage and effects, since what
 * they grew out of never happened. If the correction is itself corrected and
 * the source is back, the event comes back with what it had.
 */
export async function reconcileRandomEvents(db: DbClient, franchiseId: string): Promise<{ withdrawn: number; restored: number }> {
  const rows = await db.narrativeEvent.findMany({
    where: { franchiseId, type: "RANDOM_EVENT", OR: [{ status: "ACTIVE" }, { status: "INVALIDATED", invalidationReason: STALE_RANDOM_EVENT_REASON }] },
    select: { id: true, dedupeKey: true, status: true, payload: true },
  });
  const withSource = rows
    .map((r) => ({ ...r, source: decodePayload(r.payload).facts.sourceKey }))
    .filter((r): r is typeof r & { source: string } => typeof r.source === "string" && r.source.length > 0);
  if (!withSource.length) return { withdrawn: 0, restored: 0 };
  const sources = Array.from(new Set(withSource.map((r) => r.source)));
  const active = new Set((await db.narrativeEvent.findMany({ where: { franchiseId, status: "ACTIVE", dedupeKey: { in: sources } }, select: { dedupeKey: true } })).map((e) => e.dedupeKey));
  const out = { withdrawn: 0, restored: 0 };
  for (const r of withSource) {
    if (r.status === "ACTIVE" && !active.has(r.source)) {
      await withdrawActionEvents(db, franchiseId, r.dedupeKey, STALE_RANDOM_EVENT_REASON);
      out.withdrawn++;
    } else if (r.status === "INVALIDATED" && active.has(r.source)) {
      // Only if nothing has taken its place for that day.
      const current = await db.narrativeEvent.count({ where: { franchiseId, dedupeKey: r.dedupeKey, status: "ACTIVE" } });
      if (current) continue;
      await reactivateEvent(db, r.id);
      out.restored++;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Rumors

export interface RumorDayResult {
  started: number;
  updated: number;
  resolved: number;
  /** One line per piece of rumor news, for the day log. */
  lines: string[];
}

/** Stores a day of rumor news: developments of open rumors first, then a new rumor. */
export async function applyRumorDay(db: DbClient, ctx: DailyContext, day: RumorDay, w: InteractionWorld): Promise<RumorDayResult> {
  const out: RumorDayResult = { started: 0, updated: 0, resolved: 0, lines: [] };
  for (const u of day.updates) {
    const r = await db.tradeRumor.findUnique({ where: { id: u.rumorId } });
    if (!r || r.franchiseId !== ctx.franchiseId || !["RUMOR", "HEATING_UP", "COOLING"].includes(r.status)) continue;
    const resolved = u.outcome != null;
    const updates = [...parseJson<RumorUpdateEntry[]>(r.updates, []), { date: u.date, text: u.text, status: u.status }];
    await db.tradeRumor.update({ where: { id: r.id }, data: { status: u.status, updates: JSON.stringify(updates), ...(resolved ? { resolvedDate: u.date } : {}) } });
    const outlet = w.journalists.find((j) => j.id === r.sourceJournalistId)?.outletName ?? null;
    await recordActionEvent(db, {
      franchiseId: ctx.franchiseId,
      seasonId: ctx.seasonId,
      type: resolved ? "RUMOR_RESOLVED" : "RUMOR_UPDATED",
      dedupeKey: resolved ? `rumor:${r.id}:resolved` : `rumor:${r.id}:u:${u.date}`,
      date: u.date,
      significance: u.significance,
      facts: { rumorId: r.id, playerId: r.playerId, direction: r.direction, status: resolved ? u.outcome! : u.status },
      display: { subject: r.subjectLabel, outlet, journalistId: r.sourceJournalistId, statusLabel: u.statusLabel, text: u.text, player: r.playerId ? { id: r.playerId, name: r.subjectLabel } : null },
      playerIds: r.playerId ? [r.playerId] : [],
      teamIds: [ctx.userTeamId],
      origin: "SYSTEM",
      dataBasis: "NARRATIVE",
      retroactive: diffDays(u.date, ctx.today) > NEWS_WINDOW_DAYS,
    });
    if (resolved) out.resolved++;
    else out.updated++;
    out.lines.push(`Rumor about ${r.subjectLabel}: ${u.statusLabel.toLowerCase()}`);
  }
  const s = day.start;
  if (s) {
    const exists = await db.tradeRumor.findUnique({ where: { franchiseId_dedupeKey: { franchiseId: ctx.franchiseId, dedupeKey: s.dedupeKey } }, select: { id: true } });
    if (!exists) {
      const row = await db.tradeRumor.create({
        data: {
          franchiseId: ctx.franchiseId,
          seasonId: ctx.seasonId,
          date: s.date,
          playerId: s.playerId,
          subjectLabel: s.subjectLabel,
          direction: s.direction,
          need: s.need,
          linkedTeamIds: JSON.stringify(s.linkedTeamIds),
          credibility: s.credibility,
          sourceJournalistId: s.journalistId,
          motivation: s.motivation,
          status: "RUMOR",
          updates: "[]",
          dedupeKey: s.dedupeKey,
        },
      });
      await recordActionEvent(db, {
        franchiseId: ctx.franchiseId,
        seasonId: ctx.seasonId,
        type: "RUMOR_STARTED",
        dedupeKey: `rumor:${row.id}:start`,
        date: s.date,
        significance: s.significance,
        facts: { rumorId: row.id, playerId: s.playerId, direction: s.direction, credibility: s.credibility, need: s.need, linkedTeamIds: s.linkedTeamIds },
        display: {
          subject: s.subjectLabel,
          outlet: s.outletName,
          journalistId: s.journalistId,
          linkedTeams: s.linkedTeamIds.map((id) => w.teams.get(id)?.name ?? "another club"),
          motivation: s.motivation,
          player: s.playerId ? { id: s.playerId, name: s.subjectLabel } : null,
        },
        playerIds: s.playerId ? [s.playerId] : [],
        teamIds: [ctx.userTeamId, ...s.linkedTeamIds],
        origin: "SYSTEM",
        dataBasis: "NARRATIVE",
        retroactive: diffDays(s.date, ctx.today) > NEWS_WINDOW_DAYS,
      });
      out.started++;
      out.lines.push(s.direction === "SHOPPING" ? `Rumor: clubs asking about ${s.subjectLabel}` : `Rumor: the club linked to ${s.subjectLabel}`);
    }
  }
  return out;
}

export interface RumorView {
  id: string;
  date: string;
  /** SHOPPING: other clubs asking about one of your players. TARGET: your club linked to a kind of player. */
  direction: string;
  playerId: string | null;
  subject: string;
  need: string | null;
  needLabel: string | null;
  linkedTeams: Array<{ id: string; name: string }>;
  credibility: number;
  source: { journalistId: string; name: string; outlet: string } | null;
  motivation: string;
  status: string;
  statusLabel: string;
  open: boolean;
  updates: Array<{ date: string; text: string; status: string }>;
  resolvedDate: string | null;
  /** Set when an actual trade the user entered ended the rumor. */
  resolvedTransactionId: string | null;
  /** Always true: rumors are fiction in the universe. */
  fiction: true;
}

/** Rumors, newest first (open ones by default). */
export async function listRumors(db: DbClient, franchiseId: string, opts: { status?: string[]; seasonId?: string; limit?: number } = {}): Promise<RumorView[]> {
  const rows = await db.tradeRumor.findMany({
    where: { franchiseId, ...(opts.status ? { status: { in: opts.status } } : {}), ...(opts.seasonId ? { seasonId: opts.seasonId } : {}) },
    include: { sourceJournalist: { include: { outlet: true } } },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    take: opts.limit ?? 100,
  });
  const teamIds = Array.from(new Set(rows.flatMap((r) => parseJson<string[]>(r.linkedTeamIds, []))));
  const teams = new Map((teamIds.length ? await db.team.findMany({ where: { id: { in: teamIds } }, select: { id: true, name: true } }) : []).map((t) => [t.id, t.name]));
  return rows.map((r) => ({
    id: r.id,
    date: r.date,
    direction: r.direction,
    playerId: r.playerId,
    subject: r.subjectLabel,
    need: r.need,
    needLabel: r.need ? (RUMOR_NEEDS[r.need as keyof typeof RUMOR_NEEDS] ?? null) : null,
    linkedTeams: parseJson<string[]>(r.linkedTeamIds, []).map((id) => ({ id, name: teams.get(id) ?? "Another club" })),
    credibility: r.credibility,
    source: r.sourceJournalist ? { journalistId: r.sourceJournalist.id, name: r.sourceJournalist.name, outlet: r.sourceJournalist.outlet.name } : null,
    motivation: r.motivation,
    status: r.status,
    statusLabel: RUMOR_STATUSES[r.status as keyof typeof RUMOR_STATUSES] ?? r.status,
    open: ["RUMOR", "HEATING_UP", "COOLING"].includes(r.status),
    updates: parseJson<RumorUpdateEntry[]>(r.updates, []).map((u) => ({ date: u.date, text: u.text, status: u.status })),
    resolvedDate: r.resolvedDate,
    resolvedTransactionId: r.resolvedTransactionId,
    fiction: true as const,
  }));
}

// ---------------------------------------------------------------------------
// The day log

export interface DayLogView {
  date: string;
  quiet: boolean;
  summary: string | null;
}

/** What happened day by day (newest first). */
export async function listDayLog(db: DbClient, franchiseId: string, opts: { from?: string; to?: string; limit?: number } = {}): Promise<DayLogView[]> {
  const rows = await db.dayLog.findMany({
    where: { franchiseId, ...(opts.from || opts.to ? { date: { ...(opts.from ? { gte: opts.from } : {}), ...(opts.to ? { lte: opts.to } : {}) } } : {}) },
    orderBy: { date: "desc" },
    take: opts.limit ?? 60,
  });
  return rows.map((r) => ({ date: r.date, quiet: r.quiet, summary: r.summary }));
}
