/**
 * Press conferences in the database: calling one (from the engine's plan),
 * answering questions (a prepared answer or the manager's own words), ending
 * early, skipping, expiring, and undoing a conference as a correction.
 *
 * Answers are interpreted when they're given (rules, or the configured AI
 * when it's on, with the rules as the fallback) and their effects are shown
 * right away. When the conference is over, what was said goes on the record:
 * one PRESS_CONFERENCE event carries the answers and their effects, each
 * answer becomes a ManagerStatement, and each claim a remembered statement
 * the engine can later find kept or contradicted. A conference nobody
 * answered expires without consequences; skipping one on purpose has some.
 */
import type { PrismaClient } from "@/generated/prisma/client";
import { PressAnswerSchema, type PressAnswerInput } from "@/lib/domain/inputs";
import { PressInterpretationSchema, pressPrompt, pressSystemPrompt } from "@/lib/engine/ai/prompts";
import type { PlayerInfo } from "@/lib/engine/events/types";
import { MEMORY_CLAIMS } from "@/lib/engine/memory/evaluate";
import type { MetricChangeDraft } from "@/lib/engine/metrics/consequences";
import { pressAnswerEffects, pressSkipEffects, type PressEffectContext } from "@/lib/engine/press/consequences";
import type { PressAnswerDisplay } from "@/lib/engine/press/display";
import { interpretAnswer, summarize, type Interpretation } from "@/lib/engine/press/interpret";
import { PRESS_KINDS, QUESTION_TOPICS, type ClaimRef, type PressOption, type PressPlan, type PressPlanOptions, type PressTone } from "@/lib/engine/press/questions";
import { isWin, regularSeason } from "@/lib/stats/types";
import { addDays } from "@/lib/util/dates";
import { parseJson } from "@/lib/util/format";
import { canonicalJson, stableHash } from "@/lib/util/rng";
import { aiConfig, type AiConfig } from "../ai/config";
import { withdrawConversationsFrom } from "../clubhouse/service";
import { describeAiError, getProvider, type AiProvider } from "../ai/provider";
import type { DbClient } from "../db-types";
import { recordActionEvent, withdrawActionEvents } from "../engine/events";
import { loadSeasonSnapshot } from "../snapshot";
import { ActionError, markDirty } from "../universe/context";

const TX = { timeout: 30_000, maxWait: 30_000 };

/** Claims about one player; without a player they mean nothing and are dropped. */
const PLAYER_CLAIMS = new Set(["ROLE_ASSURANCE", "MORE_PLAYING_TIME", "PUBLIC_PRAISE", "PUBLIC_CRITICISM", "NO_TRADE", "INJURY_OPTIMISM"]);
const PRESS_TONE_SET = new Set<string>(["CONFIDENT", "ACCOUNTABLE", "DEFLECT", "DEFIANT", "HUMOROUS", "EMOTIONAL", "PRAISE", "CRITICAL", "HONEST", "CALM", "GUARANTEE", "EVASIVE"]);
/** Claims worth remembering for later (memory facts); the rest only shape the moment. */
const IMPORTANT_CLAIMS: Record<string, number> = { GUARANTEE_WIN: 3, GUARANTEE_PLAYOFFS: 3, PUBLIC_CRITICISM: 3, NO_TRADE: 3, BLAME_PLAYERS: 3, SELL_AT_DEADLINE: 3 };

// ---------------------------------------------------------------------------
// Reading

export interface PressQuestionView {
  id: string;
  order: number;
  topic: string;
  topicLabel: string;
  question: string;
  journalist: { id: string; name: string; outlet: string; role: string } | null;
  subjectPlayerId: string | null;
  options: PressOption[];
  challenge: { statementId: string; date: string; text: string } | null;
  answer: null | {
    optionId: string | null;
    text: string;
    tone: string;
    freeText: boolean;
    date: string | null;
    interpretation: Interpretation | null;
    effects: MetricChangeDraft[];
  };
}

export interface PressConferenceView {
  id: string;
  date: string;
  kind: string;
  kindLabel: string;
  title: string;
  context: string;
  status: string;
  expiresOn: string;
  completedDate: string | null;
  questions: PressQuestionView[];
}

const PRESS_INCLUDE = { questions: { orderBy: { order: "asc" as const }, include: { journalist: { include: { outlet: true } } } } };

type PressRow = NonNullable<Awaited<ReturnType<typeof loadPress>>>;

async function loadPress(db: DbClient, franchiseId: string, pressId: string) {
  const p = await db.pressConference.findUnique({ where: { id: pressId }, include: PRESS_INCLUDE });
  return p && p.franchiseId === franchiseId ? p : null;
}

async function challengeInfo(db: DbClient, ids: string[]): Promise<Map<string, { date: string; text: string }>> {
  if (!ids.length) return new Map();
  const rows = await db.managerStatement.findMany({ where: { id: { in: ids } }, select: { id: true, date: true, text: true } });
  return new Map(rows.map((r) => [r.id, { date: r.date, text: r.text }]));
}

function toView(p: PressRow, challenges: Map<string, { date: string; text: string }>): PressConferenceView {
  return {
    id: p.id,
    date: p.date,
    kind: p.kind,
    kindLabel: PRESS_KINDS[p.kind as keyof typeof PRESS_KINDS] ?? p.kind,
    title: p.title,
    context: p.context,
    status: p.status,
    expiresOn: p.expiresOn,
    completedDate: p.completedDate,
    questions: p.questions.map((q) => {
      const ch = q.challengesStatementId ? challenges.get(q.challengesStatementId) : undefined;
      return {
        id: q.id,
        order: q.order,
        topic: q.topic,
        topicLabel: QUESTION_TOPICS[q.topic as keyof typeof QUESTION_TOPICS] ?? q.topic,
        question: q.question,
        journalist: q.journalist ? { id: q.journalist.id, name: q.journalist.name, outlet: q.journalist.outlet.name, role: q.journalist.role } : null,
        subjectPlayerId: q.subjectPlayerId,
        options: parseJson<PressOption[]>(q.options, []),
        challenge: ch && q.challengesStatementId ? { statementId: q.challengesStatementId, ...ch } : null,
        answer:
          q.answerText != null
            ? {
                optionId: q.answeredOptionId,
                text: q.answerText,
                tone: q.answerTone ?? "CALM",
                freeText: q.isFreeText,
                date: q.answeredDate,
                interpretation: parseJson<Interpretation | null>(q.interpretation, null),
                effects: parseJson<MetricChangeDraft[]>(q.consequences, []),
              }
            : null,
      };
    }),
  };
}

export async function listPressConferences(db: DbClient, franchiseId: string, opts: { status?: string[]; limit?: number } = {}): Promise<PressConferenceView[]> {
  const rows = await db.pressConference.findMany({
    where: { franchiseId, ...(opts.status ? { status: { in: opts.status } } : {}) },
    include: PRESS_INCLUDE,
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    take: opts.limit ?? 50,
  });
  const challenges = await challengeInfo(db, rows.flatMap((r) => r.questions.map((q) => q.challengesStatementId).filter((x): x is string => Boolean(x))));
  return rows.map((r) => toView(r, challenges));
}

export async function getPressConference(db: DbClient, franchiseId: string, pressId: string): Promise<PressConferenceView | null> {
  const p = await loadPress(db, franchiseId, pressId);
  if (!p) return null;
  const challenges = await challengeInfo(db, p.questions.map((q) => q.challengesStatementId).filter((x): x is string => Boolean(x)));
  return toView(p, challenges);
}

// ---------------------------------------------------------------------------
// Calling a conference

/** What the planner needs to know about conferences already called. */
export async function pressPlanOptions(db: DbClient, franchiseId: string, date: string): Promise<PressPlanOptions> {
  const [all, recent] = await Promise.all([
    db.pressConference.findMany({ where: { franchiseId }, select: { dedupeKey: true, date: true } }),
    db.pressQuestion.findMany({ where: { press: { franchiseId, date: { gte: addDays(date, -30) } } }, select: { topic: true, subjectPlayerId: true, press: { select: { date: true } } } }),
  ]);
  const recentTopics = new Map<string, string>();
  for (const q of recent) {
    const key = `${q.topic}:${q.subjectPlayerId ?? ""}`;
    const prev = recentTopics.get(key);
    if (!prev || q.press.date > prev) recentTopics.set(key, q.press.date);
  }
  return { existing: new Set(all.map((p) => p.dedupeKey)), conferenceToday: all.some((p) => p.date === date), recentTopics };
}

/** Stores a planned conference (once per dedupe key). Returns its id, or null when it already existed. */
export async function createPressConference(db: DbClient, franchiseId: string, plan: PressPlan, seasonId: string | null): Promise<string | null> {
  const existing = await db.pressConference.findUnique({ where: { franchiseId_dedupeKey: { franchiseId, dedupeKey: plan.dedupeKey } } });
  if (existing) return null;
  const arcKeys = plan.questions.map((q) => q.storylineKey).filter((x): x is string => Boolean(x));
  const arcs = arcKeys.length ? await db.storyline.findMany({ where: { franchiseId, arcKey: { in: arcKeys } }, select: { id: true, arcKey: true } }) : [];
  const arcIds = new Map(arcs.map((a) => [a.arcKey, a.id]));
  const created = await db.pressConference.create({
    data: {
      franchiseId,
      seasonId,
      date: plan.date,
      kind: plan.kind,
      title: plan.title,
      context: plan.context,
      expiresOn: plan.expiresOn,
      triggerKeys: plan.triggerKeys.join(","),
      dedupeKey: plan.dedupeKey,
      questions: {
        create: plan.questions.map((q, i) => ({
          order: i + 1,
          topic: q.topic,
          question: q.question,
          journalistId: q.journalistId,
          subjectPlayerId: q.subjectPlayerId,
          storylineId: q.storylineKey ? (arcIds.get(q.storylineKey) ?? null) : null,
          eventKey: q.eventKey,
          challengesStatementId: q.challenge?.statementId ?? null,
          options: JSON.stringify(q.options),
        })),
      },
    },
  });
  return created.id;
}

// ---------------------------------------------------------------------------
// Context for interpreting and weighing answers

interface AnswerContext {
  effects: PressEffectContext;
  roster: Array<{ id: string; firstName: string; lastName: string; name: string; position: string }>;
  players: Map<string, PlayerInfo>;
  aiOn: boolean;
}

async function answerContext(db: DbClient, franchiseId: string, cfg: AiConfig): Promise<AnswerContext> {
  const snap = await loadSeasonSnapshot(db, franchiseId);
  const date = snap.franchise.currentDate;
  const players = new Map<string, PlayerInfo>();
  for (const [id, p] of snap.input.players) if (p.teamId === snap.userTeam.id && ["ACTIVE", "MINORS", "INJURED"].includes(p.rosterStatus)) players.set(id, p);
  const reg = regularSeason(snap.games.filter((g) => g.date <= date));
  let streak = snap.prior.streak;
  for (const g of reg) streak = isWin(g) ? (streak > 0 ? streak + 1 : 1) : streak < 0 ? streak - 1 : -1;
  const s = snap.settings;
  return {
    effects: {
      players,
      designation: snap.input.designation,
      record: { wins: snap.prior.wins + reg.filter(isWin).length, losses: snap.prior.losses + reg.filter((g) => !isWin(g)).length, streak },
      mediaIntensity: s.mediaIntensity,
      personalityIntensity: s.personalityIntensity,
    },
    roster: Array.from(players.values()).map((p) => ({ id: p.id, firstName: p.firstName, lastName: p.lastName, name: p.name, position: p.position })),
    players,
    aiOn: cfg.configured && s.aiMode !== "OFF" && s.aiPress,
  };
}

/** Keeps claims that make sense: known players only, player claims only with a player. */
function cleanClaims(claims: readonly ClaimRef[], players: Map<string, PlayerInfo>): ClaimRef[] {
  const out: ClaimRef[] = [];
  for (const c of claims) {
    if (!(c.claim in MEMORY_CLAIMS) || c.claim === "OTHER") continue;
    const pid = c.playerId && players.has(c.playerId) ? c.playerId : null;
    if (PLAYER_CLAIMS.has(c.claim) && !pid) continue;
    if (!out.some((x) => x.claim === c.claim && x.playerId === pid)) out.push({ claim: c.claim, playerId: pid });
  }
  return out.slice(0, 4);
}

async function aiInterpret(
  db: DbClient,
  franchiseId: string,
  provider: AiProvider,
  cfg: AiConfig,
  q: { id: string; question: string; topic: string },
  text: string,
  ctx: AnswerContext,
): Promise<Interpretation | null> {
  const input = { question: q.question, answer: text, topic: q.topic, roster: ctx.roster.map((r) => ({ id: r.id, name: r.name, position: r.position })) };
  const inputHash = stableHash(canonicalJson(input));
  const job = await db.aiGeneration.create({ data: { franchiseId, purpose: "PRESS_INTERPRET", targetId: q.id, status: "RUNNING", attempts: 1, provider: provider.name, model: cfg.model, inputHash, input: JSON.stringify(input) } });
  try {
    const res = await provider.generate({ system: pressSystemPrompt(), prompt: pressPrompt(input), schema: PressInterpretationSchema, maxTokens: 1200, timeoutMs: 15_000 });
    await db.aiGeneration.update({ where: { id: job.id }, data: { status: "DONE", output: JSON.stringify(res.data), model: res.model, inputTokens: res.inputTokens, outputTokens: res.outputTokens } });
    const claims = cleanClaims(res.data.claims, ctx.players);
    const mentions = res.data.mentions.filter((id) => ctx.players.has(id));
    // The model's summary isn't shown as fact; a neutral one is rebuilt from the classification.
    return { tone: res.data.tone, claims, mentions, summary: summarize(res.data.tone, claims), source: "AI" };
  } catch (err) {
    await db.aiGeneration.update({ where: { id: job.id }, data: { status: "FAILED", error: describeAiError(err) } });
    return null;
  }
}

// ---------------------------------------------------------------------------
// Answering

export interface AnswerResult {
  questionId: string;
  tone: PressTone;
  claims: ClaimRef[];
  summary: string;
  source: Interpretation["source"];
  effects: MetricChangeDraft[];
  /** PENDING while questions remain; COMPLETED once the last one is answered. */
  conferenceStatus: string;
}

function assertOpen(p: PressRow, today: string): void {
  if (p.status !== "PENDING") throw new ActionError(p.status === "COMPLETED" ? "This press conference is over." : p.status === "SKIPPED" ? "You skipped this press conference." : "This press conference has expired.");
  if (today > p.expiresOn) throw new ActionError(`This press conference expired on ${p.expiresOn}.`);
}

export async function answerPressQuestion(
  client: PrismaClient,
  franchiseId: string,
  questionId: string,
  raw: PressAnswerInput,
  opts: { provider?: AiProvider | null; cfg?: AiConfig } = {},
): Promise<AnswerResult> {
  const parsed = PressAnswerSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(parsed.error.issues.map((i) => i.message).join("; "));
  const input = parsed.data;
  const question = await client.pressQuestion.findUnique({ where: { id: questionId }, include: { press: true, journalist: true } });
  if (!question || question.press.franchiseId !== franchiseId) throw new ActionError("Question not found.");
  const franchise = await client.franchise.findUnique({ where: { id: franchiseId }, select: { currentDate: true } });
  const today = franchise!.currentDate;
  const pressRow = (await loadPress(client, franchiseId, question.pressId))!;
  assertOpen(pressRow, today);
  if (question.answerText != null) throw new ActionError("That question has already been answered.");

  const cfg = opts.cfg ?? aiConfig();
  const ctx = await answerContext(client, franchiseId, cfg);
  let interpretation: Interpretation;
  let text: string;
  let optionId: string | null = null;
  if ("optionId" in input) {
    const options = parseJson<PressOption[]>(question.options, []);
    const chosen = options.find((o) => o.id === input.optionId);
    if (!chosen) throw new ActionError("That answer isn't one of the options.");
    optionId = chosen.id;
    text = chosen.text;
    const claims = cleanClaims(chosen.claims, ctx.players);
    interpretation = { tone: chosen.tone, claims, mentions: claims.map((c) => c.playerId).filter((x): x is string => Boolean(x)), summary: summarize(chosen.tone, claims), source: "OPTION" };
  } else {
    text = input.text;
    const rules = interpretAnswer(text, { topic: question.topic, subjectPlayerId: question.subjectPlayerId, roster: ctx.roster });
    interpretation = { ...rules, claims: cleanClaims(rules.claims, ctx.players) };
    // The configured AI reads own words when the universe allows it; the rules are the fallback.
    if (ctx.aiOn) {
      const provider = opts.provider !== undefined ? opts.provider : getProvider(cfg);
      if (provider) {
        const ai = await aiInterpret(client, franchiseId, provider, cfg, question, text, ctx);
        if (ai && PRESS_TONE_SET.has(ai.tone)) interpretation = ai;
      }
    }
  }
  const effects = pressAnswerEffects(ctx.effects, {
    tone: interpretation.tone,
    claims: interpretation.claims,
    subjectPlayerId: question.subjectPlayerId,
    journalistPersonality: question.journalist?.personality ?? null,
    challenge: Boolean(question.challengesStatementId),
  });

  return client.$transaction(async (tx) => {
    // Re-check inside the transaction: a second click mustn't answer twice.
    const fresh = await tx.pressQuestion.findUnique({ where: { id: questionId }, include: { press: true } });
    if (!fresh || fresh.answerText != null) throw new ActionError("That question has already been answered.");
    if (fresh.press.status !== "PENDING") throw new ActionError("This press conference is over.");
    await tx.pressQuestion.update({
      where: { id: questionId },
      data: {
        answeredOptionId: optionId,
        answerText: text,
        answerTone: interpretation.tone,
        isFreeText: optionId == null,
        interpretation: JSON.stringify(interpretation),
        consequences: JSON.stringify(effects),
        answeredDate: today,
      },
    });
    const remaining = await tx.pressQuestion.count({ where: { pressId: question.pressId, answerText: null } });
    let status = "PENDING";
    if (remaining === 0) {
      await completeConference(tx, franchiseId, question.pressId, today);
      status = "COMPLETED";
    }
    return { questionId, tone: interpretation.tone, claims: interpretation.claims, summary: interpretation.summary, source: interpretation.source, effects, conferenceStatus: status };
  }, TX);
}

/** Ends a conference before every question is answered (what was said counts). */
export async function endPressConference(client: PrismaClient, franchiseId: string, pressId: string): Promise<void> {
  await client.$transaction(async (tx) => {
    const p = await loadPress(tx, franchiseId, pressId);
    if (!p) throw new ActionError("Press conference not found.");
    const today = (await tx.franchise.findUnique({ where: { id: franchiseId }, select: { currentDate: true } }))!.currentDate;
    assertOpen(p, today);
    if (!p.questions.some((q) => q.answerText != null)) throw new ActionError("Answer at least one question first, or skip the press conference.");
    await completeConference(tx, franchiseId, pressId, today);
  }, TX);
}

/**
 * Puts what was said on the record: statements, remembered claims, and the
 * conference's event with the answers and their effects.
 */
async function completeConference(tx: DbClient, franchiseId: string, pressId: string, today: string): Promise<void> {
  const p = (await loadPress(tx, franchiseId, pressId))!;
  const answered = p.questions.filter((q) => q.answerText != null);
  const challenges = await challengeInfo(tx, answered.map((q) => q.challengesStatementId).filter((x): x is string => Boolean(x)));
  const storylineIds = answered.map((q) => q.storylineId).filter((x): x is string => Boolean(x));
  const arcKeys = new Map((storylineIds.length ? await tx.storyline.findMany({ where: { id: { in: storylineIds } }, select: { id: true, arcKey: true } }) : []).map((a) => [a.id, a.arcKey]));
  const known = new Set((await tx.player.findMany({ where: { franchiseId }, select: { id: true } })).map((x) => x.id));
  const answers: PressAnswerDisplay[] = [];
  const effects: MetricChangeDraft[] = [];
  const playerIds = new Set<string>();
  for (const q of answered) {
    const interp = parseJson<Interpretation | null>(q.interpretation, null);
    const claims = (interp?.claims ?? []).filter((c) => !c.playerId || known.has(c.playerId));
    const subject = q.subjectPlayerId && known.has(q.subjectPlayerId) ? q.subjectPlayerId : null;
    const statement = await tx.managerStatement.create({
      data: { franchiseId, date: p.date, questionId: q.id, topic: q.topic, question: q.question, text: q.answerText!, tone: q.answerTone ?? "CALM", subjectPlayerId: subject, claims: JSON.stringify(claims) },
    });
    for (const c of claims) {
      const dedupeKey = `press:${q.id}:${c.claim}:${c.playerId ?? "club"}`;
      await tx.memoryFact.upsert({
        where: { franchiseId_dedupeKey: { franchiseId, dedupeKey } },
        create: { franchiseId, date: p.date, kind: "STATEMENT", claim: c.claim, subjectPlayerId: c.playerId, text: q.answerText!, importance: IMPORTANT_CLAIMS[c.claim] ?? 2, sourceType: "PRESS", sourceId: statement.id, dedupeKey },
        update: { date: p.date, subjectPlayerId: c.playerId, text: q.answerText!, sourceId: statement.id, status: "OPEN", resolvedDate: null, verdictNote: null },
      });
      if (c.playerId) playerIds.add(c.playerId);
    }
    if (q.challengesStatementId) await tx.managerStatement.updateMany({ where: { id: q.challengesStatementId, franchiseId }, data: { challengedDate: p.date } });
    if (subject) playerIds.add(subject);
    const ch = q.challengesStatementId ? challenges.get(q.challengesStatementId) : undefined;
    answers.push({
      questionId: q.id,
      topic: q.topic,
      question: q.question,
      answer: q.answerText!,
      tone: q.answerTone ?? "CALM",
      subjectPlayerId: subject,
      storylineKey: q.storylineId ? (arcKeys.get(q.storylineId) ?? null) : null,
      claims,
      challenge: ch ? { date: ch.date, text: ch.text } : null,
    });
    for (const e of parseJson<MetricChangeDraft[]>(q.consequences, [])) {
      if (e.playerId && !known.has(e.playerId)) continue;
      effects.push({ ...e, slot: `q${q.order}:${e.slot}` });
    }
  }
  // Questions left unanswered challenged statements too: reporters asked.
  for (const q of p.questions) if (q.answerText == null && q.challengesStatementId) await tx.managerStatement.updateMany({ where: { id: q.challengesStatementId, franchiseId, challengedDate: null }, data: { challengedDate: p.date } });

  const allClaims = answers.flatMap((a) => a.claims);
  const tones = answers.map((a) => a.tone);
  let significance = 35;
  if (answers.some((a) => a.challenge)) significance += 15;
  if (tones.includes("GUARANTEE") || allClaims.some((c) => c.claim.startsWith("GUARANTEE"))) significance += 15;
  if (allClaims.some((c) => c.claim === "PUBLIC_CRITICISM" || c.claim === "BLAME_PLAYERS" || c.claim === "SELL_AT_DEADLINE")) significance += 10;
  const season = p.seasonId ? await tx.season.findUnique({ where: { id: p.seasonId }, select: { id: true } }) : null;
  const userTeam = await tx.team.findFirst({ where: { franchiseId, isUser: true }, select: { id: true } });
  await recordActionEvent(tx, {
    franchiseId,
    seasonId: season?.id ?? null,
    type: "PRESS_CONFERENCE",
    dedupeKey: `press:${p.id}`,
    date: p.date,
    significance: Math.min(70, significance),
    facts: {
      pressId: p.id,
      kind: p.kind,
      answered: answers.length,
      tones,
      claims: allClaims.map((c) => `${c.claim}:${c.playerId ?? ""}`),
      answerHash: stableHash(canonicalJson(answers.map((a) => [a.questionId, a.answer]))).slice(0, 16),
    },
    display: { title: p.title, kind: p.kind, context: p.context, answers, effects },
    playerIds: Array.from(playerIds),
    teamIds: userTeam ? [userTeam.id] : [],
  });
  await tx.pressConference.update({ where: { id: p.id }, data: { status: "COMPLETED", completedDate: today } });
  await markDirty(tx, franchiseId);
}

// ---------------------------------------------------------------------------
// Skipping, expiring, undoing

export async function skipPressConference(client: PrismaClient, franchiseId: string, pressId: string): Promise<{ effects: MetricChangeDraft[] }> {
  return client.$transaction(async (tx) => {
    const p = await loadPress(tx, franchiseId, pressId);
    if (!p) throw new ActionError("Press conference not found.");
    const f = (await tx.franchise.findUnique({ where: { id: franchiseId }, include: { settings: true } }))!;
    assertOpen(p, f.currentDate);
    if (p.questions.some((q) => q.answerText != null)) throw new ActionError("You've already answered questions here. End the press conference instead.");
    const challenged = p.questions.some((q) => q.challengesStatementId);
    const effects = pressSkipEffects({ mediaIntensity: f.settings?.mediaIntensity ?? 50 }, { challenged });
    for (const q of p.questions) if (q.challengesStatementId) await tx.managerStatement.updateMany({ where: { id: q.challengesStatementId, franchiseId, challengedDate: null }, data: { challengedDate: p.date } });
    const userTeam = await tx.team.findFirst({ where: { franchiseId, isUser: true }, select: { id: true } });
    await recordActionEvent(tx, {
      franchiseId,
      seasonId: p.seasonId,
      type: "PRESS_SKIPPED",
      dedupeKey: `press:${p.id}:skipped`,
      date: p.date,
      significance: challenged ? 40 : 30,
      facts: { pressId: p.id, kind: p.kind, challenged },
      display: { title: p.title, kind: p.kind, challenged, effects },
      teamIds: userTeam ? [userTeam.id] : [],
    });
    await tx.pressConference.update({ where: { id: p.id }, data: { status: "SKIPPED", completedDate: f.currentDate } });
    await markDirty(tx, franchiseId);
    return { effects };
  }, TX);
}

/**
 * Closes conferences whose window has passed. One with answers counts what
 * was said; one nobody answered just expires (silence isn't a decision).
 */
export async function expirePressConferences(client: PrismaClient, franchiseId: string, today: string): Promise<{ completed: number; expired: number }> {
  const due = await client.pressConference.findMany({ where: { franchiseId, status: "PENDING", expiresOn: { lt: today } }, include: { questions: { select: { answerText: true, challengesStatementId: true } } } });
  let completed = 0;
  let expired = 0;
  for (const p of due) {
    const answered = p.questions.some((q) => q.answerText != null);
    await client.$transaction(async (tx) => {
      const still = await tx.pressConference.findUnique({ where: { id: p.id }, select: { status: true } });
      if (still?.status !== "PENDING") return;
      if (answered) {
        await completeConference(tx, franchiseId, p.id, p.expiresOn);
        return;
      }
      // Reporters move on from a challenge nobody answered.
      for (const q of p.questions) if (q.challengesStatementId) await tx.managerStatement.updateMany({ where: { id: q.challengesStatementId, franchiseId, challengedDate: null }, data: { challengedDate: p.date } });
      await tx.pressConference.update({ where: { id: p.id }, data: { status: "EXPIRED" } });
    }, TX);
    if (answered) completed++;
    else expired++;
  }
  return { completed, expired };
}

/**
 * A correction: takes back a finished or skipped conference. Its coverage is
 * retracted, its effects voided, its statements forgotten, and the questions
 * are open again if the window hasn't closed.
 */
export async function undoPressConference(client: PrismaClient, franchiseId: string, pressId: string): Promise<{ status: string }> {
  return client.$transaction(async (tx) => {
    const p = await loadPress(tx, franchiseId, pressId);
    if (!p) throw new ActionError("Press conference not found.");
    if (p.status !== "COMPLETED" && p.status !== "SKIPPED") throw new ActionError("Only a finished or skipped press conference can be undone.");
    const today = (await tx.franchise.findUnique({ where: { id: franchiseId }, select: { currentDate: true } }))!.currentDate;
    const reason = "This press conference was undone and its answers withdrawn.";
    await withdrawActionEvents(tx, franchiseId, `press:${p.id}`, reason);
    await withdrawActionEvents(tx, franchiseId, `press:${p.id}:skipped`, reason);
    const questionIds = p.questions.map((q) => q.id);
    const statements = await tx.managerStatement.findMany({ where: { franchiseId, questionId: { in: questionIds } }, select: { id: true } });
    const statementIds = statements.map((s) => s.id);
    if (statementIds.length) await tx.memoryFact.deleteMany({ where: { franchiseId, sourceType: "PRESS", sourceId: { in: statementIds } } });
    await tx.managerStatement.deleteMany({ where: { id: { in: statementIds } } });
    for (const q of p.questions) if (q.challengesStatementId) await tx.managerStatement.updateMany({ where: { id: q.challengesStatementId, franchiseId, challengedDate: p.date }, data: { challengedDate: null } });
    await tx.pressQuestion.updateMany({
      where: { pressId: p.id },
      data: { answeredOptionId: null, answerText: null, answerTone: null, isFreeText: false, interpretation: null, consequences: null, answeredDate: null },
    });
    // A player who came to talk about being called out had nothing to come about.
    await withdrawConversationsFrom(tx, franchiseId, [`press:${p.id}`], "The press conference it was about was undone.");
    const status = today <= p.expiresOn ? "PENDING" : "EXPIRED";
    await tx.pressConference.update({ where: { id: p.id }, data: { status, completedDate: null } });
    await markDirty(tx, franchiseId);
    return { status };
  }, TX);
}
