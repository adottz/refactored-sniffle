/**
 * Clubhouse conversations in the database: a player asking to talk (planned
 * by the engine during the daily refresh), the manager starting one,
 * replying (a prepared reply or the manager's own words), expiry, withdrawal
 * when what a conversation was about is corrected away, and undo as a
 * correction.
 *
 * How a reply lands is decided by the engine from the approach, the player's
 * personality and trust. The configured AI, when it's on, only reads the
 * manager's own words and phrases the player's answer; the rules take over
 * whenever it's off, fails, or writes something the fact guard rejects.
 *
 * On reply the conversation goes on the record as a CONVERSATION_RESOLVED
 * event carrying its effects; a promise also becomes a remembered PROMISE
 * with a due date and a PROMISE_MADE event. Nothing is published:
 * conversations are private, and so are the storylines they start.
 */
import type { PrismaClient } from "@/generated/prisma/client";
import { ConversationReplyInputSchema, ConversationStartSchema, type ConversationReplyInput, type ConversationStartInput } from "@/lib/domain/inputs";
import { guardText, type GuardSource } from "@/lib/engine/ai/guard";
import { ConversationReplySchema, conversationPrompt, conversationSystemPrompt, type ConversationReply } from "@/lib/engine/ai/prompts";
import {
  APPROACHES,
  CONVERSATION_TYPES,
  conversationTopic,
  managerConversation,
  planConversation,
  promiseFrom,
  readReply,
  resolveConversation,
  type Approach,
  type ConversationOption,
  type ConversationPlan,
  type ConversationPlanOptions,
  type ConversationType,
  type Outcome,
  type PromiseSpec,
} from "@/lib/engine/clubhouse/conversations";
import type { PlayerInfo } from "@/lib/engine/events/types";
import { MEMORY_CLAIMS } from "@/lib/engine/memory/evaluate";
import type { MetricChangeDraft } from "@/lib/engine/metrics/consequences";
import { addDays } from "@/lib/util/dates";
import { parseJson } from "@/lib/util/format";
import { canonicalJson, stableHash } from "@/lib/util/rng";
import { aiConfig, type AiConfig } from "../ai/config";
import { describeAiError, getProvider, type AiProvider } from "../ai/provider";
import type { DbClient } from "../db-types";
import { recordActionEvent, withdrawActionEvents } from "../engine/events";
import { buildInteractionWorld, type BuiltWorld } from "../interactions/world";
import { computeMetrics } from "../metrics/read";
import { loadSeasonSnapshot } from "../snapshot";
import { ActionError, markDirty } from "../universe/context";

const TX = { timeout: 30_000, maxWait: 30_000 };
const CLUBHOUSE = new Set(["ACTIVE", "INJURED"]);
/** Claims the engine checks against logged facts (the rest you mark yourself). */
const CHECKED_CLAIMS = new Set(["MORE_PLAYING_TIME", "ROLE_ASSURANCE", "NO_TRADE"]);

/** What a conversation left behind, stored on it (and kept when it's withdrawn, with the reason). */
interface ConversationRecord {
  outcome?: Outcome;
  approach?: Approach;
  source?: "OPTION" | "RULES" | "AI";
  score?: number;
  effects?: MetricChangeDraft[];
  promise?: { claim: string; dueDate: string; text: string; memoryId: string | null } | null;
  withdrawnReason?: string;
}

// ---------------------------------------------------------------------------
// Reading

export interface ConversationPromiseView {
  claim: string;
  claimLabel: string;
  dueDate: string;
  /** The engine judges it from logged facts; otherwise you mark it kept or broken. */
  checkable: boolean;
  memoryId: string | null;
}

export interface ConversationView {
  id: string;
  date: string;
  type: string;
  typeLabel: string;
  title: string;
  opening: string;
  context: string;
  /** PENDING | RESOLVED | EXPIRED | WITHDRAWN */
  status: string;
  expiresOn: string;
  startedBy: string;
  player: { id: string; name: string; position: string };
  subject: { id: string; name: string } | null;
  options: ConversationOption[];
  storylineKey: string | null;
  reply: null | {
    optionId: string | null;
    text: string;
    freeText: boolean;
    approach: string;
    approachLabel: string;
    /** OPTION (a prepared reply), RULES or AI (your own words, read by the rules or the configured AI). */
    source: string;
    outcome: Outcome;
    response: string;
    effects: MetricChangeDraft[];
    promise: ConversationPromiseView | null;
  };
  resolvedDate: string | null;
  withdrawnReason: string | null;
}

const CONV_INCLUDE = {
  player: { select: { id: true, firstName: true, lastName: true, position: true } },
  subjectPlayer: { select: { id: true, firstName: true, lastName: true } },
};

type ConversationRow = NonNullable<Awaited<ReturnType<typeof loadConversation>>>;

async function loadConversation(db: DbClient, franchiseId: string, id: string) {
  const c = await db.conversation.findUnique({ where: { id }, include: CONV_INCLUDE });
  return c && c.franchiseId === franchiseId ? c : null;
}

function promiseView(p: ConversationRecord["promise"]): ConversationPromiseView | null {
  if (!p) return null;
  return { claim: p.claim, claimLabel: MEMORY_CLAIMS[p.claim as keyof typeof MEMORY_CLAIMS] ?? p.claim, dueDate: p.dueDate, checkable: CHECKED_CLAIMS.has(p.claim), memoryId: p.memoryId };
}

function toView(c: ConversationRow): ConversationView {
  const rec = parseJson<ConversationRecord>(c.consequences ?? "{}", {});
  const answered = c.replyText != null && rec.outcome && rec.approach;
  return {
    id: c.id,
    date: c.date,
    type: c.type,
    typeLabel: CONVERSATION_TYPES[c.type as ConversationType] ?? c.type,
    title: c.title,
    opening: c.opening,
    context: c.context,
    status: c.status,
    expiresOn: c.expiresOn,
    startedBy: c.startedBy,
    player: { id: c.player.id, name: `${c.player.firstName} ${c.player.lastName}`, position: c.player.position },
    subject: c.subjectPlayer ? { id: c.subjectPlayer.id, name: `${c.subjectPlayer.firstName} ${c.subjectPlayer.lastName}` } : null,
    options: parseJson<ConversationOption[]>(c.options, []),
    storylineKey: c.storylineKey,
    reply: answered
      ? {
          optionId: c.chosenOptionId,
          text: c.replyText!,
          freeText: c.chosenOptionId == null,
          approach: rec.approach!,
          approachLabel: APPROACHES[rec.approach!] ?? rec.approach!,
          source: rec.source ?? "OPTION",
          outcome: rec.outcome!,
          response: c.playerResponse ?? "",
          effects: rec.effects ?? [],
          promise: promiseView(rec.promise),
        }
      : null,
    resolvedDate: c.resolvedDate,
    withdrawnReason: rec.withdrawnReason ?? null,
  };
}

export async function listConversations(db: DbClient, franchiseId: string, opts: { status?: string[]; playerId?: string; limit?: number } = {}): Promise<ConversationView[]> {
  const rows = await db.conversation.findMany({
    where: { franchiseId, ...(opts.status ? { status: { in: opts.status } } : {}), ...(opts.playerId ? { OR: [{ playerId: opts.playerId }, { subjectPlayerId: opts.playerId }] } : {}) },
    include: CONV_INCLUDE,
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    take: opts.limit ?? 50,
  });
  return rows.map(toView);
}

export async function getConversation(db: DbClient, franchiseId: string, id: string): Promise<ConversationView | null> {
  const c = await loadConversation(db, franchiseId, id);
  return c ? toView(c) : null;
}

// ---------------------------------------------------------------------------
// A player asking to talk, the manager starting a talk

/** What the planner needs to know about conversations so far. */
export async function conversationPlanOptions(db: DbClient, franchiseId: string, date: string): Promise<ConversationPlanOptions> {
  const rows = await db.conversation.findMany({ where: { franchiseId }, select: { dedupeKey: true, status: true, playerId: true, date: true, startedBy: true, resolvedDate: true } });
  const pending = rows.filter((r) => r.status === "PENDING");
  const lastTalked = new Map<string, string>();
  for (const r of rows) {
    if (r.status !== "RESOLVED" || !r.resolvedDate) continue;
    const prev = lastTalked.get(r.playerId);
    if (!prev || r.resolvedDate > prev) lastTalked.set(r.playerId, r.resolvedDate);
  }
  return {
    existing: new Set(rows.map((r) => r.dedupeKey)),
    pendingPlayers: new Set(pending.map((r) => r.playerId)),
    // Talks you started don't count against players asking.
    pendingCount: pending.filter((r) => r.startedBy === "PLAYER").length,
    requestedToday: rows.some((r) => r.startedBy === "PLAYER" && r.date === date),
    lastTalked,
  };
}

/** Stores a planned conversation (once per dedupe key). Returns its id, or null when it already existed. */
export async function createConversation(db: DbClient, franchiseId: string, plan: ConversationPlan): Promise<string | null> {
  const existing = await db.conversation.findUnique({ where: { franchiseId_dedupeKey: { franchiseId, dedupeKey: plan.dedupeKey } }, select: { id: true } });
  if (existing) return null;
  const created = await db.conversation.create({
    data: {
      franchiseId,
      date: plan.date,
      playerId: plan.playerId,
      subjectPlayerId: plan.subjectPlayerId,
      type: plan.type,
      title: plan.title,
      opening: plan.opening,
      context: plan.context,
      options: JSON.stringify(plan.options),
      status: "PENDING",
      expiresOn: plan.expiresOn,
      storylineKey: plan.storylineKey,
      sourceKey: plan.sourceKey,
      startedBy: plan.startedBy,
      dedupeKey: plan.dedupeKey,
    },
  });
  return created.id;
}

/** The daily step: a player may ask to talk. Returns the new conversation's id, if any. */
export async function requestConversation(db: DbClient, franchiseId: string, built?: BuiltWorld): Promise<string | null> {
  const b = built ?? (await buildInteractionWorld(db, franchiseId));
  const plan = planConversation(b.world, await conversationPlanOptions(db, franchiseId, b.world.date));
  return plan ? createConversation(db, franchiseId, plan) : null;
}

/** The manager calls a player in. Returns the new conversation's id. */
export async function startConversation(client: PrismaClient, franchiseId: string, raw: ConversationStartInput): Promise<string> {
  const parsed = ConversationStartSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(parsed.error.issues.map((i) => i.message).join("; "));
  const input = parsed.data;
  return client.$transaction(async (tx) => {
    const { world } = await buildInteractionWorld(tx, franchiseId);
    const name = world.players.get(input.playerId)?.name ?? "that player";
    const waiting = await tx.conversation.findFirst({ where: { franchiseId, playerId: input.playerId, status: "PENDING" }, select: { id: true } });
    if (waiting) throw new ActionError(`A conversation with ${name} is already waiting. Finish that one first.`);
    const plan = managerConversation(world, input.type, input.playerId, input.subjectPlayerId ?? null, `m:${world.date}`);
    if ("error" in plan) throw new ActionError(plan.error);
    const id = await createConversation(tx, franchiseId, plan);
    if (!id) throw new ActionError(`You already had this conversation with ${name} today.`);
    await markDirty(tx, franchiseId);
    return id;
  }, TX);
}

// ---------------------------------------------------------------------------
// Replying

export interface ReplyResult {
  conversationId: string;
  approach: Approach;
  approachLabel: string;
  source: "OPTION" | "RULES" | "AI";
  outcome: Outcome;
  response: string;
  effects: MetricChangeDraft[];
  promise: ConversationPromiseView | null;
}

function assertOpen(c: ConversationRow, today: string): void {
  if (c.status === "RESOLVED") throw new ActionError("You've already had this conversation.");
  if (c.status === "WITHDRAWN") throw new ActionError("This conversation was withdrawn: what it was about changed.");
  if (c.status !== "PENDING" || today > c.expiresOn) throw new ActionError("This conversation has expired.");
}

interface AiOutcome {
  reply: ConversationReply;
  jobId: string;
}

async function aiRead(db: DbClient, franchiseId: string, provider: AiProvider, cfg: AiConfig, c: ConversationRow, text: string, player: PlayerInfo, mood: { morale: number; trust: number }, managerName: string): Promise<AiOutcome | null> {
  const input = {
    player: { name: player.name, personality: player.personality, role: player.role, position: player.position, morale: Math.round(mood.morale), trust: Math.round(mood.trust) },
    topic: CONVERSATION_TYPES[c.type as ConversationType] ?? c.type,
    context: c.context,
    opening: c.opening,
    managerName,
    reply: text,
  };
  const job = await db.aiGeneration.create({
    data: { franchiseId, purpose: "CONVERSATION", targetId: c.id, status: "RUNNING", attempts: 1, provider: provider.name, model: cfg.model, inputHash: stableHash(canonicalJson(input)), input: JSON.stringify(input) },
  });
  try {
    const res = await provider.generate({ system: conversationSystemPrompt(), prompt: conversationPrompt(input), schema: ConversationReplySchema, maxTokens: 1200, timeoutMs: 15_000 });
    await db.aiGeneration.update({ where: { id: job.id }, data: { status: "DONE", output: JSON.stringify(res.data), model: res.model, inputTokens: res.inputTokens, outputTokens: res.outputTokens } });
    return { reply: res.data, jobId: job.id };
  } catch (err) {
    await db.aiGeneration.update({ where: { id: job.id }, data: { status: "FAILED", error: describeAiError(err) } });
    return null;
  }
}

/**
 * The player's answer the AI wrote for the outcome the engine decided, if the
 * fact guard passes it: no numbers, names or quotes beyond the conversation,
 * no gendered pronouns. Referring back to what the manager just said is fine.
 */
function guardedResponse(candidate: string, src: GuardSource): { ok: boolean; problems: string[] } {
  const r = guardText(candidate, src);
  const problems = r.problems.filter((p) => !p.startsWith("attributes words to someone"));
  return { ok: problems.length === 0, problems };
}

export async function replyToConversation(client: PrismaClient, franchiseId: string, conversationId: string, raw: ConversationReplyInput, opts: { provider?: AiProvider | null; cfg?: AiConfig } = {}): Promise<ReplyResult> {
  const parsed = ConversationReplyInputSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(parsed.error.issues.map((i) => i.message).join("; "));
  const input = parsed.data;
  const c = await loadConversation(client, franchiseId, conversationId);
  if (!c) throw new ActionError("Conversation not found.");
  const snap = await loadSeasonSnapshot(client, franchiseId);
  const today = snap.franchise.currentDate;
  assertOpen(c, today);
  const player = snap.input.players.get(c.playerId);
  if (!player || player.teamId !== snap.userTeam.id || !CLUBHOUSE.has(player.rosterStatus)) throw new ActionError(`${player?.name ?? "That player"} is no longer in your clubhouse.`);
  const subjectInfo = c.subjectPlayerId ? snap.input.players.get(c.subjectPlayerId) : undefined;
  const subject = subjectInfo && subjectInfo.teamId === snap.userTeam.id && CLUBHOUSE.has(subjectInfo.rosterStatus) ? subjectInfo : null;
  const type = c.type as ConversationType;
  const settings = snap.settings;
  const cfg = opts.cfg ?? aiConfig();
  const metrics = await computeMetrics(client, snap, { asOf: today });
  const pm = metrics.players.get(player.id);
  const mood = { morale: pm?.PLAYER_MORALE.value ?? 60, trust: pm?.PLAYER_TRUST.value ?? 50 };

  let text: string;
  let optionId: string | null = null;
  let approach: Approach;
  let promise: PromiseSpec | null;
  let promiseText: string | null = null;
  let source: ReplyResult["source"];
  let ai: AiOutcome | null = null;
  if ("optionId" in input) {
    const chosen = parseJson<ConversationOption[]>(c.options, []).find((o) => o.id === input.optionId);
    if (!chosen) throw new ActionError("That reply isn't one of the options.");
    optionId = chosen.id;
    text = chosen.text;
    approach = chosen.approach;
    promise = chosen.promise;
    promiseText = chosen.promise ? chosen.text : null;
    source = "OPTION";
  } else {
    text = input.text;
    const rules = readReply(text);
    approach = rules.approach;
    promise = rules.promise;
    promiseText = promise ? text : null;
    source = "RULES";
    const aiOn = cfg.configured && settings.aiMode !== "OFF" && settings.aiConversations;
    if (aiOn) {
      const provider = opts.provider !== undefined ? opts.provider : getProvider(cfg);
      if (provider) ai = await aiRead(client, franchiseId, provider, cfg, c, text, player, mood, snap.franchise.managerName);
      if (ai && ai.reply.approach in APPROACHES) {
        // A promise is a promise whatever the tone: it's remembered.
        approach = ai.reply.promise ? "PROMISE" : ai.reply.approach;
        if (approach === "PROMISE") {
          // Only the manager's exact words are remembered: the model's excerpt if it is one, else the whole reply.
          const excerpt = ai.reply.promiseText?.trim();
          promiseText = excerpt && text.includes(excerpt) ? excerpt : text;
          // Which promise it is (and whether the data can check it) comes from the words, not the model.
          promise = promiseFrom(promiseText);
        } else {
          promise = null;
          promiseText = null;
        }
        source = "AI";
      }
    }
  }

  const resolution = resolveConversation({ key: c.dedupeKey, seed: snap.franchise.seed, type, approach, player, subject, trust: mood.trust, personalityIntensity: settings.personalityIntensity });
  let response = resolution.response;
  if (ai) {
    const candidate = ai.reply.responses[resolution.outcome === "POSITIVE" ? "positive" : resolution.outcome === "NEGATIVE" ? "negative" : "neutral"].trim();
    const team = snap.userTeam;
    const check = guardedResponse(candidate, {
      draft: [c.opening, c.context, resolution.response].join(" "),
      facts: { context: c.context, reply: text, player: player.name, subject: subject?.name ?? null },
      knownNames: [snap.franchise.managerName, player.name, subject?.name ?? "", team.city ?? "", team.name, "Skip", "Coach"].filter((n) => n.trim()),
      quotable: [text, c.opening],
    });
    if (check.ok) response = candidate;
    else await client.aiGeneration.update({ where: { id: ai.jobId }, data: { error: `The player's reply was not used (fact guard): ${check.problems.join("; ")}` } });
  }

  const topic = conversationTopic(type, subject?.name ?? null);
  return client.$transaction(async (tx) => {
    // Re-check inside the transaction: a second click mustn't reply twice.
    const fresh = await tx.conversation.findUnique({ where: { id: c.id }, select: { status: true } });
    if (fresh?.status !== "PENDING") throw new ActionError("You've already had this conversation.");
    let memoryId: string | null = null;
    const dueDate = promise ? addDays(today, promise.dueDays) : null;
    if (promise && promiseText) {
      const dedupeKey = `conv:${c.id}:promise`;
      const m = await tx.memoryFact.upsert({
        where: { franchiseId_dedupeKey: { franchiseId, dedupeKey } },
        create: { franchiseId, date: today, kind: "PROMISE", claim: promise.claim, subjectPlayerId: player.id, text: promiseText, importance: promise.claim === "NO_TRADE" ? 3 : 2, dueDate, sourceType: "CONVERSATION", sourceId: c.id, dedupeKey },
        update: { date: today, claim: promise.claim, subjectPlayerId: player.id, text: promiseText, dueDate, status: "OPEN", resolvedDate: null, verdictNote: null, userResolution: null, userResolvedDate: null },
      });
      memoryId = m.id;
    }
    const record: ConversationRecord = {
      outcome: resolution.outcome,
      approach,
      source,
      score: resolution.score,
      effects: resolution.effects,
      promise: promise && promiseText && dueDate ? { claim: promise.claim, dueDate, text: promiseText, memoryId } : null,
    };
    await tx.conversation.update({ where: { id: c.id }, data: { status: "RESOLVED", chosenOptionId: optionId, replyText: text, playerResponse: response, consequences: JSON.stringify(record), resolvedDate: today } });
    const teamIds = [snap.userTeam.id];
    await recordActionEvent(tx, {
      franchiseId,
      seasonId: snap.season.id,
      type: "CONVERSATION_RESOLVED",
      dedupeKey: `conversation:${c.id}`,
      date: today,
      significance: resolution.outcome === "NEGATIVE" ? 30 : 20,
      facts: {
        conversationId: c.id,
        playerId: player.id,
        subjectPlayerId: subject?.id ?? null,
        type,
        approach,
        outcome: resolution.outcome,
        storylineKey: c.storylineKey,
        promise: promise?.claim ?? null,
        replyHash: stableHash(text).slice(0, 16),
      },
      display: { title: c.title, topic, private: true, effects: resolution.effects },
      playerIds: subject ? [player.id, subject.id] : [player.id],
      teamIds,
    });
    if (promise && memoryId && promiseText) {
      await recordActionEvent(tx, {
        franchiseId,
        seasonId: snap.season.id,
        type: "PROMISE_MADE",
        dedupeKey: `promise:conv:${c.id}`,
        date: today,
        significance: 30,
        facts: { memoryId, playerId: player.id, claim: promise.claim, conversationId: c.id, dueDate, public: false },
        // The promise's trust effect is part of the conversation's; nothing more here.
        display: { text: promiseText, private: true, effects: [] },
        playerIds: [player.id],
        teamIds,
      });
    }
    await markDirty(tx, franchiseId);
    return { conversationId: c.id, approach, approachLabel: APPROACHES[approach], source, outcome: resolution.outcome, response, effects: resolution.effects, promise: promiseView(record.promise) };
  }, TX);
}

// ---------------------------------------------------------------------------
// Expiring, withdrawing, undoing

/** Conversations nobody answered in time expire without consequences (silence isn't a decision). */
export async function expireConversations(db: DbClient, franchiseId: string, today: string): Promise<number> {
  const r = await db.conversation.updateMany({ where: { franchiseId, status: "PENDING", expiresOn: { lt: today } }, data: { status: "EXPIRED" } });
  return r.count;
}

/** Takes back what a conversation put on the record: its events (and their effects), its promise, and talks that came from that promise. */
async function takeBack(tx: DbClient, franchiseId: string, conversationId: string, reason: string): Promise<void> {
  await withdrawActionEvents(tx, franchiseId, `conversation:${conversationId}`, reason);
  await withdrawActionEvents(tx, franchiseId, `promise:conv:${conversationId}`, reason);
  const facts = await tx.memoryFact.findMany({ where: { franchiseId, sourceType: "CONVERSATION", sourceId: conversationId }, select: { id: true } });
  if (!facts.length) return;
  await tx.memoryFact.deleteMany({ where: { id: { in: facts.map((f) => f.id) } } });
  // A player who came back about that promise had nothing to come back about.
  await withdrawConversationsFrom(tx, franchiseId, facts.map((f) => `promise:${f.id}:broken`), "The promise it was about was undone.");
}

async function markWithdrawn(tx: DbClient, id: string, consequences: string | null, reason: string): Promise<void> {
  const rec = parseJson<ConversationRecord>(consequences ?? "{}", {});
  await tx.conversation.update({ where: { id }, data: { status: "WITHDRAWN", consequences: JSON.stringify({ ...rec, withdrawnReason: reason }) } });
}

/**
 * Withdraws the conversations that came from these events, when the events
 * themselves were undone (an undone press conference, an undone promise).
 * A conversation already had is taken back too, effects and all: it was
 * about something that, as corrected, never happened.
 */
export async function withdrawConversationsFrom(tx: DbClient, franchiseId: string, sourceKeys: string[], reason: string): Promise<number> {
  if (!sourceKeys.length) return 0;
  const rows = await tx.conversation.findMany({ where: { franchiseId, sourceKey: { in: sourceKeys }, status: { in: ["PENDING", "RESOLVED"] } }, select: { id: true, status: true, consequences: true } });
  for (const c of rows) {
    if (c.status === "RESOLVED") await takeBack(tx, franchiseId, c.id, reason);
    await markWithdrawn(tx, c.id, c.consequences, reason);
  }
  if (rows.some((r) => r.status === "RESOLVED")) await markDirty(tx, franchiseId);
  return rows.length;
}

/**
 * Waiting conversations whose reason went away: the event they react to was
 * corrected away (a fixed box score, an undone move), or the player (or the
 * teammate it's about) left the clubhouse. Conversations already had stay:
 * they happened.
 */
export async function withdrawStaleConversations(db: DbClient, franchiseId: string): Promise<number> {
  const pending = await db.conversation.findMany({ where: { franchiseId, status: "PENDING" }, select: { id: true, sourceKey: true, playerId: true, subjectPlayerId: true, consequences: true } });
  if (!pending.length) return 0;
  const keys = pending.map((p) => p.sourceKey).filter((k): k is string => Boolean(k));
  const active = new Set(keys.length ? (await db.narrativeEvent.findMany({ where: { franchiseId, dedupeKey: { in: keys }, status: "ACTIVE" }, select: { dedupeKey: true } })).map((e) => e.dedupeKey) : []);
  const userTeam = await db.team.findFirst({ where: { franchiseId, isUser: true }, select: { id: true } });
  const ids = Array.from(new Set(pending.flatMap((p) => [p.playerId, p.subjectPlayerId]).filter((x): x is string => Boolean(x))));
  const players = new Map((await db.player.findMany({ where: { id: { in: ids } }, select: { id: true, teamId: true, rosterStatus: true, firstName: true, lastName: true } })).map((p) => [p.id, p]));
  const here = (id: string) => {
    const p = players.get(id);
    return Boolean(p && userTeam && p.teamId === userTeam.id && CLUBHOUSE.has(p.rosterStatus));
  };
  const name = (id: string) => {
    const p = players.get(id);
    return p ? `${p.firstName} ${p.lastName}` : "The player";
  };
  let n = 0;
  for (const c of pending) {
    const reason =
      c.sourceKey && !active.has(c.sourceKey)
        ? "What this conversation was about was corrected or undone."
        : !here(c.playerId)
          ? `${name(c.playerId)} is no longer in the clubhouse.`
          : c.subjectPlayerId && !here(c.subjectPlayerId)
            ? `${name(c.subjectPlayerId)} is no longer in the clubhouse.`
            : null;
    if (!reason) continue;
    await markWithdrawn(db, c.id, c.consequences, reason);
    n++;
  }
  return n;
}

/**
 * A correction: takes back a conversation you had. Its effects are voided,
 * its promise forgotten, and it's waiting again if its window hasn't closed.
 */
export async function undoConversation(client: PrismaClient, franchiseId: string, conversationId: string): Promise<{ status: string }> {
  return client.$transaction(async (tx) => {
    const c = await tx.conversation.findUnique({ where: { id: conversationId } });
    if (!c || c.franchiseId !== franchiseId) throw new ActionError("Conversation not found.");
    if (c.status !== "RESOLVED") throw new ActionError("Only a conversation you've had can be undone.");
    const today = (await tx.franchise.findUnique({ where: { id: franchiseId }, select: { currentDate: true } }))!.currentDate;
    await takeBack(tx, franchiseId, c.id, "This conversation was undone.");
    const status = today <= c.expiresOn ? "PENDING" : "EXPIRED";
    await tx.conversation.update({ where: { id: c.id }, data: { status, chosenOptionId: null, replyText: null, playerResponse: null, consequences: null, resolvedDate: null } });
    await markDirty(tx, franchiseId);
    return { status };
  }, TX);
}
