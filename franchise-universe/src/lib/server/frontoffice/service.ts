/**
 * Front office meetings in the database: the owner or the general manager
 * calling the manager in (planned by the engine during the daily refresh),
 * the manager asking for a meeting, replying (a prepared reply or the
 * manager's own words), expiry, withdrawal when what a meeting was about no
 * longer applies, and undo as a correction.
 *
 * How a meeting lands is decided by the engine from the approach, the
 * decision, any commitment, the owner's style and confidence, and where the
 * club stands. The configured AI, when it's on, only reads the manager's own
 * words and phrases the owner's or the GM's answer; the rules take over
 * whenever it's off, fails, or writes something the fact guard rejects.
 *
 * On reply the meeting goes on the record as a MEETING_HELD event carrying
 * its effects (owner confidence); a commitment also becomes a remembered
 * PROMISE to the front office with a due date and a PROMISE_MADE event, and
 * is later judged against what the user logs (trades, an extension, the
 * record, the season's result). Nothing is published: meetings are private.
 * A decision here is the manager's plan, never a move: the app doesn't make
 * trades or sign players.
 */
import type { PrismaClient } from "@/generated/prisma/client";
import { MeetingReplyInputSchema, MeetingStartSchema, type MeetingReplyInput, type MeetingStartInput } from "@/lib/domain/inputs";
import { OWNER_STYLES, type OwnerStyle } from "@/lib/domain/enums";
import { guardText, type GuardSource } from "@/lib/engine/ai/guard";
import { MeetingReplySchema, meetingPrompt, meetingSystemPrompt, type MeetingReply } from "@/lib/engine/ai/prompts";
import type { PlayerInfo } from "@/lib/engine/events/types";
import {
  CHECKED_COMMITMENTS,
  DECISION_TOPIC,
  DECISIONS,
  MEETING_APPROACHES,
  MEETING_PARTICIPANTS,
  MEETING_TYPES,
  commitmentFrom,
  decisionCommitment,
  decisionLabel,
  decisionPhrase,
  managerMeeting,
  meetingTopic,
  planMeeting,
  playingWell,
  readContext,
  readMeetingReply,
  resolveMeeting,
  type CommitmentSpec,
  type Decision,
  type DecisionValue,
  type MeetingApproach,
  type MeetingOption,
  type MeetingPlan,
  type MeetingPlanOptions,
  type MeetingType,
  type Outcome,
  type Participant,
  type ReadContext,
} from "@/lib/engine/frontoffice/meetings";
import { MEMORY_CLAIMS } from "@/lib/engine/memory/evaluate";
import type { MetricChangeDraft } from "@/lib/engine/metrics/consequences";
import { addDays } from "@/lib/util/dates";
import { parseJson } from "@/lib/util/format";
import { canonicalJson, stableHash } from "@/lib/util/rng";
import { aiConfig, type AiConfig } from "../ai/config";
import { describeAiError, getProvider, type AiProvider } from "../ai/provider";
import type { DbClient } from "../db-types";
import { decodePayload, recordActionEvent, withdrawActionEvents } from "../engine/events";
import { buildInteractionWorld, type BuiltWorld } from "../interactions/world";
import { ActionError, markDirty } from "../universe/context";

const TX = { timeout: 30_000, maxWait: 30_000 };
const ORG = new Set(["ACTIVE", "INJURED", "MINORS"]);

type DecisionResult = "APPROVED" | "UNDECIDED" | "DECLINED";

/** What a meeting left behind, stored on it (and kept when it's withdrawn, with the reason). */
interface MeetingRecord {
  outcome?: Outcome;
  approach?: MeetingApproach;
  source?: "OPTION" | "RULES" | "AI";
  score?: number;
  decision?: Decision | null;
  decisionResult?: DecisionResult | null;
  effects?: MetricChangeDraft[];
  commitment?: { claim: string; dueDate: string; text: string; memoryId: string | null } | null;
  withdrawnReason?: string;
}

/** "Pat Rivera", or "the owner" mid-sentence when no name was set. */
function mid(name: string): string {
  return /^The /.test(name) ? `the ${name.slice(4)}` : name;
}

// ---------------------------------------------------------------------------
// Reading

export interface MeetingCommitmentView {
  claim: string;
  claimLabel: string;
  dueDate: string;
  /** The engine judges it from logged facts; otherwise you mark it kept or broken. */
  checkable: boolean;
  memoryId: string | null;
}

export interface MeetingView {
  id: string;
  date: string;
  type: string;
  typeLabel: string;
  /** OWNER | GM */
  participant: string;
  /** The owner's or the GM's name as the front office is set up now. */
  participantName: string;
  variant: string | null;
  title: string;
  /** What the owner or the GM said to open (fiction). */
  prompt: string;
  context: string;
  /** PENDING | COMPLETED | EXPIRED | WITHDRAWN */
  status: string;
  expiresOn: string;
  /** FRONT_OFFICE | MANAGER */
  startedBy: string;
  subject: { id: string; name: string } | null;
  options: MeetingOption[];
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
    decision: { value: string; label: string } | null;
    /** The owner's answer to a request for more payroll. */
    decisionResult: DecisionResult | null;
    commitment: MeetingCommitmentView | null;
  };
  resolvedDate: string | null;
  withdrawnReason: string | null;
}

const MEETING_INCLUDE = { subjectPlayer: { select: { id: true, firstName: true, lastName: true } } };

type MeetingRow = NonNullable<Awaited<ReturnType<typeof loadMeeting>>>;

async function loadMeeting(db: DbClient, franchiseId: string, id: string) {
  const m = await db.ownerMeeting.findUnique({ where: { id }, include: MEETING_INCLUDE });
  return m && m.franchiseId === franchiseId ? m : null;
}

interface Names {
  owner: string;
  gm: string;
}

async function frontOfficeNames(db: DbClient, franchiseId: string): Promise<Names> {
  const fo = await db.frontOffice.findUnique({ where: { franchiseId }, select: { ownerName: true, gmName: true } });
  return { owner: fo?.ownerName ?? "The owner", gm: fo?.gmName ?? "The general manager" };
}

function commitmentView(c: MeetingRecord["commitment"]): MeetingCommitmentView | null {
  if (!c) return null;
  return { claim: c.claim, claimLabel: MEMORY_CLAIMS[c.claim as keyof typeof MEMORY_CLAIMS] ?? c.claim, dueDate: c.dueDate, checkable: CHECKED_COMMITMENTS.has(c.claim), memoryId: c.memoryId };
}

function toView(m: MeetingRow, names: Names): MeetingView {
  const rec = parseJson<MeetingRecord>(m.consequences ?? "{}", {});
  const answered = m.replyText != null && rec.outcome && rec.approach;
  return {
    id: m.id,
    date: m.date,
    type: m.type,
    typeLabel: MEETING_TYPES[m.type as MeetingType] ?? m.type,
    participant: m.participant,
    participantName: m.participant === "GM" ? names.gm : names.owner,
    variant: m.variant,
    title: m.title,
    prompt: m.prompt,
    context: m.context,
    status: m.status,
    expiresOn: m.expiresOn,
    startedBy: m.startedBy,
    subject: m.subjectPlayer ? { id: m.subjectPlayer.id, name: `${m.subjectPlayer.firstName} ${m.subjectPlayer.lastName}` } : null,
    options: parseJson<MeetingOption[]>(m.options, []),
    reply: answered
      ? {
          optionId: m.chosenOptionId,
          text: m.replyText!,
          freeText: m.chosenOptionId == null,
          approach: rec.approach!,
          approachLabel: MEETING_APPROACHES[rec.approach!] ?? rec.approach!,
          source: rec.source ?? "OPTION",
          outcome: rec.outcome!,
          response: m.response ?? "",
          effects: rec.effects ?? [],
          decision: rec.decision ? { value: rec.decision.value, label: decisionLabel(rec.decision) } : null,
          decisionResult: rec.decisionResult ?? null,
          commitment: commitmentView(rec.commitment),
        }
      : null,
    resolvedDate: m.resolvedDate,
    withdrawnReason: rec.withdrawnReason ?? null,
  };
}

export async function listMeetings(db: DbClient, franchiseId: string, opts: { status?: string[]; participant?: Participant; limit?: number } = {}): Promise<MeetingView[]> {
  const [rows, names] = await Promise.all([
    db.ownerMeeting.findMany({
      where: { franchiseId, ...(opts.status ? { status: { in: opts.status } } : {}), ...(opts.participant ? { participant: opts.participant } : {}) },
      include: MEETING_INCLUDE,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: opts.limit ?? 50,
    }),
    frontOfficeNames(db, franchiseId),
  ]);
  return rows.map((r) => toView(r, names));
}

export async function getMeeting(db: DbClient, franchiseId: string, id: string): Promise<MeetingView | null> {
  const m = await loadMeeting(db, franchiseId, id);
  return m ? toView(m, await frontOfficeNames(db, franchiseId)) : null;
}

// ---------------------------------------------------------------------------
// The front office calling a meeting, the manager asking for one

/** What the planner needs to know about meetings so far. */
export async function meetingPlanOptions(db: DbClient, franchiseId: string, date: string): Promise<MeetingPlanOptions> {
  const rows = await db.ownerMeeting.findMany({ where: { franchiseId }, select: { dedupeKey: true, status: true, participant: true, date: true, startedBy: true } });
  let lastCalled: string | null = null;
  for (const r of rows) if (r.startedBy === "FRONT_OFFICE" && r.date <= date && (!lastCalled || r.date > lastCalled)) lastCalled = r.date;
  return {
    existing: new Set(rows.map((r) => r.dedupeKey)),
    pendingParticipants: new Set(rows.filter((r) => r.status === "PENDING").map((r) => r.participant as Participant)),
    requestedToday: rows.some((r) => r.startedBy === "FRONT_OFFICE" && r.date === date),
    lastCalled,
  };
}

/** Stores a planned meeting (once per dedupe key). Returns its id, or null when it already existed. */
export async function createMeeting(db: DbClient, franchiseId: string, seasonId: string, plan: MeetingPlan): Promise<string | null> {
  const existing = await db.ownerMeeting.findUnique({ where: { franchiseId_dedupeKey: { franchiseId, dedupeKey: plan.dedupeKey } }, select: { id: true } });
  if (existing) return null;
  const created = await db.ownerMeeting.create({
    data: {
      franchiseId,
      seasonId,
      date: plan.date,
      participant: plan.participant,
      type: plan.type,
      variant: plan.variant,
      subjectPlayerId: plan.subjectPlayerId,
      title: plan.title,
      prompt: plan.prompt,
      context: plan.context,
      options: JSON.stringify(plan.options),
      status: "PENDING",
      expiresOn: plan.expiresOn,
      sourceKey: plan.sourceKey,
      startedBy: plan.startedBy,
      dedupeKey: plan.dedupeKey,
    },
  });
  return created.id;
}

/** The daily step: the owner or the GM may call a meeting. Returns the new meeting's id, if any. */
export async function requestMeeting(db: DbClient, franchiseId: string, built?: BuiltWorld): Promise<string | null> {
  const b = built ?? (await buildInteractionWorld(db, franchiseId));
  const plan = planMeeting(b.world, await meetingPlanOptions(db, franchiseId, b.world.date));
  return plan ? createMeeting(db, franchiseId, b.world.seasonId, plan) : null;
}

/** The manager asks for a meeting. Returns the new meeting's id. */
export async function startMeeting(client: PrismaClient, franchiseId: string, raw: MeetingStartInput): Promise<string> {
  const parsed = MeetingStartSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(parsed.error.issues.map((i) => i.message).join("; "));
  const input = parsed.data;
  return client.$transaction(async (tx) => {
    const { world } = await buildInteractionWorld(tx, franchiseId);
    const participant = MEETING_PARTICIPANTS[input.type];
    const who = participant === "GM" ? mid(world.gmName) : mid(world.ownerName);
    const waiting = await tx.ownerMeeting.findFirst({ where: { franchiseId, participant, status: "PENDING" }, select: { id: true } });
    if (waiting) throw new ActionError(`A meeting with ${who} is already waiting. Finish that one first.`);
    const plan = managerMeeting(world, input.type, input.subjectPlayerId ?? null, `m:${world.date}`);
    if ("error" in plan) throw new ActionError(plan.error);
    const id = await createMeeting(tx, franchiseId, world.seasonId, plan);
    if (!id) throw new ActionError(`You already met with ${who} about this today.`);
    await markDirty(tx, franchiseId);
    return id;
  }, TX);
}

// ---------------------------------------------------------------------------
// Replying

export interface MeetingReplyResult {
  meetingId: string;
  approach: MeetingApproach;
  approachLabel: string;
  source: "OPTION" | "RULES" | "AI";
  outcome: Outcome;
  response: string;
  effects: MetricChangeDraft[];
  decision: { value: string; label: string } | null;
  decisionResult: DecisionResult | null;
  commitment: MeetingCommitmentView | null;
}

function assertOpen(m: MeetingRow, today: string): void {
  if (m.status === "COMPLETED") throw new ActionError("You've already had this meeting.");
  if (m.status === "WITHDRAWN") throw new ActionError("This meeting was withdrawn: what it was about no longer applies.");
  if (m.status !== "PENDING" || today > m.expiresOn) throw new ActionError("This meeting has expired.");
}

interface AiOutcome {
  reply: MeetingReply;
  jobId: string;
}

async function aiRead(db: DbClient, franchiseId: string, provider: AiProvider, cfg: AiConfig, m: MeetingRow, text: string, speaker: { role: "owner" | "general manager"; name: string; style: string | null }, managerName: string): Promise<AiOutcome | null> {
  const topic = DECISION_TOPIC[m.type as MeetingType];
  const input = {
    speaker,
    topic: MEETING_TYPES[m.type as MeetingType] ?? m.type,
    context: m.context,
    opening: m.prompt,
    managerName,
    decisions: topic ? Object.entries(DECISIONS[topic]).map(([value, label]) => ({ value, label })) : null,
    reply: text,
  };
  const job = await db.aiGeneration.create({
    data: { franchiseId, purpose: "MEETING", targetId: m.id, status: "RUNNING", attempts: 1, provider: provider.name, model: cfg.model, inputHash: stableHash(canonicalJson(input)), input: JSON.stringify(input) },
  });
  try {
    const res = await provider.generate({ system: meetingSystemPrompt(), prompt: meetingPrompt(input), schema: MeetingReplySchema, maxTokens: 1200, timeoutMs: 15_000 });
    await db.aiGeneration.update({ where: { id: job.id }, data: { status: "DONE", output: JSON.stringify(res.data), model: res.model, inputTokens: res.inputTokens, outputTokens: res.outputTokens } });
    return { reply: res.data, jobId: job.id };
  } catch (err) {
    await db.aiGeneration.update({ where: { id: job.id }, data: { status: "FAILED", error: describeAiError(err) } });
    return null;
  }
}

/**
 * The owner's or the GM's answer the AI wrote for the outcome the engine
 * decided, if the fact guard passes it: no numbers, names or quotes beyond
 * the meeting, no gendered pronouns. Referring back to what the manager just
 * said is fine.
 */
function guardedResponse(candidate: string, src: GuardSource): { ok: boolean; problems: string[] } {
  const r = guardText(candidate, src);
  const problems = r.problems.filter((p) => !p.startsWith("attributes words to someone"));
  return { ok: problems.length === 0, problems };
}

/** A commitment that can no longer come due (an option prepared before the deadline, answered after it) is dropped. */
function stillPossible(c: CommitmentSpec | null, today: string, ctx: ReadContext): CommitmentSpec | null {
  if (!c) return null;
  if ((c.claim === "BUY_AT_DEADLINE" || c.claim === "SELL_AT_DEADLINE" || c.claim === "STAND_PAT") && today > ctx.tradeDeadline) return null;
  return c.dueDate >= today ? c : null;
}

export async function replyToMeeting(client: PrismaClient, franchiseId: string, meetingId: string, raw: MeetingReplyInput, opts: { provider?: AiProvider | null; cfg?: AiConfig } = {}): Promise<MeetingReplyResult> {
  const parsed = MeetingReplyInputSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(parsed.error.issues.map((i) => i.message).join("; "));
  const input = parsed.data;
  const m = await loadMeeting(client, franchiseId, meetingId);
  if (!m) throw new ActionError("Meeting not found.");
  const { world: w, snap } = await buildInteractionWorld(client, franchiseId);
  const today = w.date;
  assertOpen(m, today);
  const type = m.type as MeetingType;
  const participant = MEETING_PARTICIPANTS[type] ?? (m.participant as Participant);
  if (type === "DEADLINE_PLAN" && today > w.tradeDeadline) throw new ActionError("The trade deadline has passed, so this meeting no longer applies.");
  let subject: PlayerInfo | null = null;
  if (m.subjectPlayerId) {
    subject = w.players.get(m.subjectPlayerId) ?? null;
    if (!subject) {
      const name = m.subjectPlayer ? `${m.subjectPlayer.firstName} ${m.subjectPlayer.lastName}` : "That player";
      throw new ActionError(`${name} is no longer in your organization.`);
    }
  }
  const settings = snap.settings;
  const cfg = opts.cfg ?? aiConfig();
  const ctx = readContext(w, type);
  const topic = DECISION_TOPIC[type];

  let text: string;
  let optionId: string | null = null;
  let approach: MeetingApproach;
  let decision: Decision | null;
  let commitment: CommitmentSpec | null;
  let commitmentText: string | null;
  let source: MeetingReplyResult["source"];
  let ai: AiOutcome | null = null;
  if ("optionId" in input) {
    const chosen = parseJson<MeetingOption[]>(m.options, []).find((o) => o.id === input.optionId);
    if (!chosen) throw new ActionError("That reply isn't one of the options.");
    optionId = chosen.id;
    text = chosen.text;
    approach = chosen.approach;
    decision = chosen.decision;
    commitment = chosen.commitment;
    commitmentText = chosen.commitment ? chosen.text : null;
    source = "OPTION";
  } else {
    text = input.text;
    const rules = readMeetingReply(text, ctx);
    approach = rules.approach;
    decision = rules.decision;
    commitment = rules.commitment;
    commitmentText = commitment ? text : null;
    source = "RULES";
    const aiOn = cfg.configured && settings.aiMode !== "OFF" && settings.aiMeetings;
    if (aiOn) {
      const provider = opts.provider !== undefined ? opts.provider : getProvider(cfg);
      const speaker =
        participant === "GM"
          ? { role: "general manager" as const, name: w.gmName, style: null }
          : { role: "owner" as const, name: w.ownerName, style: OWNER_STYLES[w.ownerStyle as OwnerStyle] ?? w.ownerStyle };
      if (provider) ai = await aiRead(client, franchiseId, provider, cfg, m, text, speaker, w.managerName);
      if (ai && ai.reply.approach in MEETING_APPROACHES) {
        approach = ai.reply.approach;
        // A decision only counts if it's one this meeting can make.
        const d = ai.reply.decision;
        decision = topic && d && d in DECISIONS[topic] ? { topic, value: d as DecisionValue } : topic ? rules.decision : null;
        if (ai.reply.commitment) {
          // Only the manager's exact words are remembered: the model's excerpt if it is one, else the whole reply.
          const excerpt = ai.reply.commitmentText?.trim();
          commitmentText = excerpt && text.includes(excerpt) ? excerpt : text;
          // Which commitment it is (and whether the data can check it) comes from the words, not the model.
          commitment = commitmentFrom(commitmentText, ctx, decision) ?? commitmentFrom(text, ctx, decision) ?? { claim: "OTHER", dueDate: addDays(today, 30) };
        } else {
          // Telling the GM to buy, sell, stand pat or extend is a commitment by itself.
          commitment = decisionCommitment(ctx, decision);
          commitmentText = commitment ? text : null;
        }
        source = "AI";
      }
    }
  }
  commitment = stillPossible(commitment, today, ctx);
  // An extension is a commitment about a particular player.
  if (commitment?.claim === "EXTEND_PLAYER" && !subject) commitment = null;
  if (!commitment) commitmentText = null;

  const subjectHot = subject ? playingWell(w, subject.id) : false;
  const resolution = resolveMeeting({
    key: m.dedupeKey,
    seed: w.seed,
    type,
    variant: m.variant,
    approach,
    decision,
    commitment,
    ownerName: w.ownerName,
    gmName: w.gmName,
    ownerStyle: w.ownerStyle,
    ownerConfidence: w.org.ownerConfidence,
    budgetLevel: w.budgetLevel,
    record: w.record,
    designation: w.designation,
    subject,
    subjectHot,
  });
  let response = resolution.response;
  if (ai) {
    const candidate = ai.reply.responses[resolution.outcome === "POSITIVE" ? "positive" : resolution.outcome === "NEGATIVE" ? "negative" : "neutral"].trim();
    const team = snap.userTeam;
    const check = guardedResponse(candidate, {
      draft: [m.prompt, m.context, resolution.response].join(" "),
      facts: { context: m.context, reply: text, subject: subject?.name ?? null },
      knownNames: [w.managerName, w.ownerName, w.gmName, subject?.name ?? "", team.city ?? "", team.name, "Skip"].filter((n) => n.trim() && !/^The /.test(n)),
      quotable: [text, m.prompt],
    });
    if (check.ok) response = candidate;
    else await client.aiGeneration.update({ where: { id: ai.jobId }, data: { error: `The ${participant === "GM" ? "general manager's" : "owner's"} answer was not used (fact guard): ${check.problems.join("; ")}` } });
  }

  const participantName = participant === "GM" ? w.gmName : w.ownerName;
  const to = mid(participantName);
  const topicWords = meetingTopic(type, subject?.name ?? null);
  return client.$transaction(async (tx) => {
    // Re-check inside the transaction: a second click mustn't reply twice.
    const fresh = await tx.ownerMeeting.findUnique({ where: { id: m.id }, select: { status: true } });
    if (fresh?.status !== "PENDING") throw new ActionError("You've already had this meeting.");
    let memoryId: string | null = null;
    if (commitment && commitmentText) {
      const dedupeKey = `meeting:${m.id}:commitment`;
      const fact = await tx.memoryFact.upsert({
        where: { franchiseId_dedupeKey: { franchiseId, dedupeKey } },
        create: { franchiseId, date: today, kind: "PROMISE", claim: commitment.claim, subjectPlayerId: subject?.id ?? null, text: commitmentText, importance: commitment.claim === "GUARANTEE_PLAYOFFS" ? 3 : 2, dueDate: commitment.dueDate, sourceType: "MEETING", sourceId: m.id, dedupeKey },
        update: { date: today, claim: commitment.claim, subjectPlayerId: subject?.id ?? null, text: commitmentText, dueDate: commitment.dueDate, status: "OPEN", resolvedDate: null, verdictNote: null, userResolution: null, userResolvedDate: null },
      });
      memoryId = fact.id;
    }
    const record: MeetingRecord = {
      outcome: resolution.outcome,
      approach,
      source,
      score: resolution.score,
      decision,
      decisionResult: resolution.decisionResult,
      effects: resolution.effects,
      commitment: commitment && commitmentText ? { claim: commitment.claim, dueDate: commitment.dueDate, text: commitmentText, memoryId } : null,
    };
    await tx.ownerMeeting.update({ where: { id: m.id }, data: { status: "COMPLETED", chosenOptionId: optionId, replyText: text, response, consequences: JSON.stringify(record), resolvedDate: today } });
    const teamIds = [snap.userTeam.id];
    const player = subject ? { id: subject.id, name: subject.name, lastName: subject.lastName } : null;
    await recordActionEvent(tx, {
      franchiseId,
      seasonId: snap.season.id,
      type: "MEETING_HELD",
      dedupeKey: `meeting:${m.id}`,
      date: today,
      significance: resolution.outcome === "NEGATIVE" ? 35 : 25,
      facts: {
        meetingId: m.id,
        participant,
        type,
        variant: m.variant,
        approach,
        decision: decision?.value ?? null,
        decisionResult: resolution.decisionResult,
        outcome: resolution.outcome,
        commitment: commitment?.claim ?? null,
        playerId: subject?.id ?? null,
        replyHash: stableHash(text).slice(0, 16),
      },
      display: { title: m.title, topic: topicWords, participantName: to, decisionPhrase: decision ? decisionPhrase(decision, subject?.lastName ?? null) : null, player, private: true, effects: resolution.effects },
      playerIds: subject ? [subject.id] : [],
      teamIds,
    });
    if (commitment && memoryId && commitmentText) {
      await recordActionEvent(tx, {
        franchiseId,
        seasonId: snap.season.id,
        type: "PROMISE_MADE",
        dedupeKey: `promise:meeting:${m.id}`,
        date: today,
        significance: 30,
        facts: { memoryId, playerId: subject?.id ?? null, claim: commitment.claim, meetingId: m.id, dueDate: commitment.dueDate, public: false, to: participant },
        // The commitment's effect on the owner is part of the meeting's; nothing more here.
        display: { text: commitmentText, to, player, private: true, effects: [] },
        playerIds: subject ? [subject.id] : [],
        teamIds,
      });
    }
    await markDirty(tx, franchiseId);
    return {
      meetingId: m.id,
      approach,
      approachLabel: MEETING_APPROACHES[approach],
      source,
      outcome: resolution.outcome,
      response,
      effects: resolution.effects,
      decision: decision ? { value: decision.value, label: decisionLabel(decision) } : null,
      decisionResult: resolution.decisionResult,
      commitment: commitmentView(record.commitment),
    };
  }, TX);
}

// ---------------------------------------------------------------------------
// Expiring, withdrawing, undoing

/** Meetings nobody answered in time expire without consequences (silence isn't a decision). */
export async function expireMeetings(db: DbClient, franchiseId: string, today: string): Promise<number> {
  const r = await db.ownerMeeting.updateMany({ where: { franchiseId, status: "PENDING", expiresOn: { lt: today } }, data: { status: "EXPIRED" } });
  return r.count;
}

/** Takes back what a meeting put on the record: its events (and their effects) and its commitment. */
async function takeBack(tx: DbClient, franchiseId: string, meetingId: string, reason: string): Promise<void> {
  await withdrawActionEvents(tx, franchiseId, `meeting:${meetingId}`, reason);
  await withdrawActionEvents(tx, franchiseId, `promise:meeting:${meetingId}`, reason);
  await tx.memoryFact.deleteMany({ where: { franchiseId, sourceType: "MEETING", sourceId: meetingId } });
}

async function markWithdrawn(db: DbClient, id: string, consequences: string | null, reason: string): Promise<void> {
  const rec = parseJson<MeetingRecord>(consequences ?? "{}", {});
  await db.ownerMeeting.update({ where: { id }, data: { status: "WITHDRAWN", consequences: JSON.stringify({ ...rec, withdrawnReason: reason }) } });
}

/**
 * Waiting meetings whose reason went away: the event they react to was
 * corrected away (a fixed box score), the player an extension talk is about
 * left the organization or signed one since, or the trade deadline a
 * deadline plan was for has passed. Meetings already had stay: they
 * happened.
 */
export async function withdrawStaleMeetings(db: DbClient, franchiseId: string, today: string): Promise<number> {
  const pending = await db.ownerMeeting.findMany({ where: { franchiseId, status: "PENDING" }, select: { id: true, type: true, seasonId: true, sourceKey: true, subjectPlayerId: true, consequences: true, createdAt: true } });
  if (!pending.length) return 0;
  const keys = pending.map((p) => p.sourceKey).filter((k): k is string => Boolean(k));
  const active = new Set(keys.length ? (await db.narrativeEvent.findMany({ where: { franchiseId, dedupeKey: { in: keys }, status: "ACTIVE" }, select: { dedupeKey: true } })).map((e) => e.dedupeKey) : []);
  const userTeam = await db.team.findFirst({ where: { franchiseId, isUser: true }, select: { id: true } });
  const ids = Array.from(new Set(pending.map((p) => p.subjectPlayerId).filter((x): x is string => Boolean(x))));
  const players = new Map((ids.length ? await db.player.findMany({ where: { id: { in: ids } }, select: { id: true, teamId: true, rosterStatus: true, firstName: true, lastName: true } }) : []).map((p) => [p.id, p]));
  const extensions = ids.length
    ? (await db.narrativeEvent.findMany({ where: { franchiseId, type: "CONTRACT_EXTENDED", status: "ACTIVE" }, select: { payload: true, createdAt: true } })).map((e) => ({ playerId: decodePayload(e.payload).facts.playerId, createdAt: e.createdAt }))
    : [];
  const seasonIds = Array.from(new Set(pending.map((p) => p.seasonId).filter((x): x is string => Boolean(x))));
  const deadlines = new Map((seasonIds.length ? await db.season.findMany({ where: { id: { in: seasonIds } }, select: { id: true, tradeDeadline: true } }) : []).map((s) => [s.id, s.tradeDeadline]));
  let n = 0;
  for (const m of pending) {
    const p = m.subjectPlayerId ? players.get(m.subjectPlayerId) : undefined;
    const name = p ? `${p.firstName} ${p.lastName}` : "The player";
    const deadline = m.seasonId ? deadlines.get(m.seasonId) : undefined;
    const extendedSince =
      m.subjectPlayerId != null &&
      extensions.some((e) => e.createdAt > m.createdAt && e.playerId === m.subjectPlayerId);
    const reason =
      m.sourceKey && !active.has(m.sourceKey)
        ? "What this meeting was about was corrected or undone."
        : m.subjectPlayerId && !(p && userTeam && p.teamId === userTeam.id && ORG.has(p.rosterStatus))
          ? `${name} is no longer in the organization.`
          : extendedSince
            ? `${name} has signed an extension since.`
            : m.type === "DEADLINE_PLAN" && deadline && today > deadline
              ? "The trade deadline has passed."
              : null;
    if (!reason) continue;
    await markWithdrawn(db, m.id, m.consequences, reason);
    n++;
  }
  return n;
}

/**
 * A correction: takes back a meeting you had. Its effects are voided, its
 * commitment forgotten, and it's waiting again if its window hasn't closed.
 */
export async function undoMeeting(client: PrismaClient, franchiseId: string, meetingId: string): Promise<{ status: string }> {
  return client.$transaction(async (tx) => {
    const m = await tx.ownerMeeting.findUnique({ where: { id: meetingId } });
    if (!m || m.franchiseId !== franchiseId) throw new ActionError("Meeting not found.");
    if (m.status !== "COMPLETED") throw new ActionError("Only a meeting you've had can be undone.");
    const today = (await tx.franchise.findUnique({ where: { id: franchiseId }, select: { currentDate: true } }))!.currentDate;
    await takeBack(tx, franchiseId, m.id, "This meeting was undone.");
    const status = today <= m.expiresOn ? "PENDING" : "EXPIRED";
    await tx.ownerMeeting.update({ where: { id: m.id }, data: { status, chosenOptionId: null, replyText: null, response: null, consequences: null, resolvedDate: null } });
    await markDirty(tx, franchiseId);
    return { status };
  }, TX);
}

// ---------------------------------------------------------------------------
// The front office's stance, for the daily cycle

export interface FrontOfficeStance {
  /** The latest deadline plan this season (BUY | SELL | STAND_PAT | LISTEN), from a deadline meeting or a budget talk that carried one. */
  deadline: DecisionValue | null;
  /** The latest extension decision per player (EXTEND | WAIT | SHOP | LET_WALK). */
  extensions: Map<string, DecisionValue>;
  /** The latest direction decision (COMPETE | STAY | RETOOL | REBUILD). */
  direction: DecisionValue | null;
  /** The latest payroll decision (ADD | HOLD | CUT), with the owner's answer to a request to add. */
  budget: { value: DecisionValue; result: DecisionResult | null } | null;
}

/** What the manager has told the front office this season (the plans, never moves). */
export async function frontOfficeStance(db: DbClient, franchiseId: string, seasonId: string, asOf: string): Promise<FrontOfficeStance> {
  const rows = await db.ownerMeeting.findMany({
    where: { franchiseId, seasonId, status: "COMPLETED", resolvedDate: { lte: asOf } },
    select: { subjectPlayerId: true, consequences: true, resolvedDate: true, createdAt: true },
    orderBy: [{ resolvedDate: "asc" }, { createdAt: "asc" }],
  });
  const stance: FrontOfficeStance = { deadline: null, extensions: new Map(), direction: null, budget: null };
  for (const r of rows) {
    const rec = parseJson<MeetingRecord>(r.consequences ?? "{}", {});
    const d = rec.decision;
    if (d?.topic === "DEADLINE") stance.deadline = d.value;
    if (d?.topic === "DIRECTION") stance.direction = d.value;
    if (d?.topic === "BUDGET") stance.budget = { value: d.value, result: rec.decisionResult ?? null };
    if (d?.topic === "EXTENSION" && r.subjectPlayerId) stance.extensions.set(r.subjectPlayerId, d.value);
    // A budget talk that ended in a promise to buy or sell is a deadline plan too.
    const claim = rec.commitment?.claim;
    if (d?.topic !== "DEADLINE" && claim === "BUY_AT_DEADLINE") stance.deadline = "BUY";
    if (d?.topic !== "DEADLINE" && claim === "SELL_AT_DEADLINE") stance.deadline = "SELL";
  }
  return stance;
}
