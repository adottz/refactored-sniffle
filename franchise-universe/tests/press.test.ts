/**
 * Press conferences: reading answers, weighing them, when a conference is
 * called, and the whole life of one in the database (answer, finish, skip,
 * expire, undo), including a reporter challenging a contradicted statement.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { pressAnswerEffects, pressSkipEffects, type PressEffectContext } from "@/lib/engine/press/consequences";
import { findMentions, interpretAnswer } from "@/lib/engine/press/interpret";
import { planPressConference, postgameThreshold, type PressPlan, type QuestionPlan } from "@/lib/engine/press/questions";
import type { AiConfig } from "@/lib/server/ai/config";
import type { AiProvider } from "@/lib/server/ai/provider";
import { advanceClock } from "@/lib/server/calendar/clock";
import { buildInteractionWorld } from "@/lib/server/interactions/world";
import { currentMetrics } from "@/lib/server/metrics/read";
import {
  answerPressQuestion,
  createPressConference,
  endPressConference,
  expirePressConferences,
  getPressConference,
  listPressConferences,
  pressPlanOptions,
  skipPressConference,
  undoPressConference,
} from "@/lib/server/press/service";
import { changeRole } from "@/lib/server/roster/players";
import { ActionError } from "@/lib/server/universe/context";
import { player } from "./helpers/detection";
import { createTestDb } from "./helpers/test-db";
import { day, game, liveArticles, log, makeUniverse, run, type Universe } from "./helpers/universe";

const roster = [
  { id: "p1", firstName: "Alex", lastName: "Rivera" },
  { id: "p2", firstName: "Sam", lastName: "Okafor" },
  { id: "p3", firstName: "Jo", lastName: "Rivera" },
];

describe("reading a free-text answer", () => {
  it("finds players by full name, or by a last name only one player has", () => {
    expect(findMentions("Okafor was great tonight", roster)).toEqual(["p2"]);
    // Two Riveras: the last name alone is ambiguous, the full name isn't.
    expect(findMentions("Rivera was great", roster)).toEqual([]);
    expect(findMentions("Jo Rivera was great", roster)).toEqual(["p3"]);
  });

  it("reads a postseason guarantee", () => {
    const r = interpretAnswer("We'll be in the playoffs. I guarantee it.", { topic: "EXPECTATIONS", subjectPlayerId: null, roster });
    expect(r.tone).toBe("GUARANTEE");
    expect(r.claims).toContainEqual({ claim: "GUARANTEE_PLAYOFFS", playerId: null });
  });

  it("reads praise for the one player named", () => {
    const r = interpretAnswer("Sam Okafor was outstanding. Proud of that effort.", { topic: "GAME", subjectPlayerId: null, roster });
    expect(r.tone).toBe("PRAISE");
    expect(r.claims).toContainEqual({ claim: "PUBLIC_PRAISE", playerId: "p2" });
    expect(r.mentions).toEqual(["p2"]);
  });

  it("criticism of the question's subject is about that player; without one it's on the players", () => {
    const aboutSubject = interpretAnswer("That's not good enough. Has to be better.", { topic: "SLUMP", subjectPlayerId: "p1", roster });
    expect(aboutSubject.claims).toContainEqual({ claim: "PUBLIC_CRITICISM", playerId: "p1" });
    const general = interpretAnswer("That's not good enough from anybody.", { topic: "GAME", subjectPlayerId: null, roster });
    expect(general.claims).toContainEqual({ claim: "BLAME_PLAYERS", playerId: null });
  });

  it("never pins blame on a player the answer didn't name, unless the question was about that player", () => {
    // A postgame question about the walk-off hero, answered about the team.
    const shared = interpretAnswer("That's not good enough. We have to be better.", { topic: "GAME", subjectPlayerId: "p1", roster });
    expect(shared.claims.filter((c) => c.claim === "PUBLIC_CRITICISM" || c.claim === "BLAME_PLAYERS")).toEqual([]);
    const blunt = interpretAnswer("Not good enough. Embarrassing.", { topic: "GAME", subjectPlayerId: "p1", roster });
    expect(blunt.claims).toContainEqual({ claim: "BLAME_PLAYERS", playerId: null });
    expect(blunt.claims.some((c) => c.claim === "PUBLIC_CRITICISM")).toBe(false);
    // Praise for the hero the question named is fine.
    expect(interpretAnswer("Outstanding at-bat.", { topic: "GAME", subjectPlayerId: "p1", roster }).claims).toContainEqual({ claim: "PUBLIC_PRAISE", playerId: "p1" });
  });

  it("reads a role assurance about the player the question was about", () => {
    const r = interpretAnswer("Nothing changes. Our starter stays in the lineup.", { topic: "SLUMP", subjectPlayerId: "p1", roster });
    expect(r.claims).toContainEqual({ claim: "ROLE_ASSURANCE", playerId: "p1" });
    // Not on a question about something else.
    expect(interpretAnswer("Nothing changes.", { topic: "GAME", subjectPlayerId: "p1", roster }).claims.some((c) => c.claim === "ROLE_ASSURANCE")).toBe(false);
  });

  it("reads a deadline stance only when the deadline is the subject", () => {
    expect(interpretAnswer("I like this group. No big moves.", { topic: "DEADLINE", subjectPlayerId: null, roster }).claims).toContainEqual({ claim: "STAND_PAT", playerId: null });
    expect(interpretAnswer("We'll be adding pieces.", { topic: "DEADLINE", subjectPlayerId: null, roster }).claims).toContainEqual({ claim: "BUY_AT_DEADLINE", playerId: null });
    expect(interpretAnswer("We'll be adding pieces.", { topic: "GAME", subjectPlayerId: null, roster }).claims).toEqual([]);
  });

  it("makes no claim the words don't clearly make", () => {
    const r = interpretAnswer("We played hard. Tomorrow is another day.", { topic: "GAME", subjectPlayerId: "p1", roster });
    expect(r.claims).toEqual([]);
    expect(r.summary).not.toContain("We played hard");
  });
});

describe("what an answer does", () => {
  const ctx = (over: Partial<PressEffectContext> = {}): PressEffectContext => ({
    players: new Map([
      ["p1", player("p1", { personality: "EGO_STAR" })],
      ["p2", player("p2", { personality: "RESERVED" })],
    ]),
    designation: "CONTENDER",
    record: { wins: 20, losses: 15, streak: 1 },
    mediaIntensity: 50,
    personalityIntensity: 50,
    ...over,
  });
  const sum = (effects: ReturnType<typeof pressAnswerEffects>, metric: string, playerId: string | null = null) =>
    effects.filter((e) => e.metric === metric && e.playerId === playerId).reduce((s, e) => s + e.delta, 0);

  it("taking responsibility helps with the media", () => {
    const e = pressAnswerEffects(ctx(), { tone: "ACCOUNTABLE", claims: [{ claim: "BLAME_SELF", playerId: null }], subjectPlayerId: null, journalistPersonality: null, challenge: false });
    expect(sum(e, "MEDIA_RELATIONS")).toBeGreaterThan(0);
    expect(sum(e, "MANAGER_REPUTATION")).toBeGreaterThan(0);
    expect(e.every((x) => x.reason.length > 0 && x.halfLifeDays! > 0)).toBe(true);
  });

  it("public criticism costs the player's trust, more for a star ego than praise would give a reserved player", () => {
    const crit = pressAnswerEffects(ctx(), { tone: "CRITICAL", claims: [{ claim: "PUBLIC_CRITICISM", playerId: "p1" }], subjectPlayerId: "p1", journalistPersonality: null, challenge: false });
    expect(sum(crit, "PLAYER_TRUST", "p1")).toBeLessThan(-8);
    expect(sum(crit, "CLUBHOUSE_CHEMISTRY")).toBeLessThan(0);
    const praise = pressAnswerEffects(ctx(), { tone: "PRAISE", claims: [{ claim: "PUBLIC_PRAISE", playerId: "p2" }], subjectPlayerId: "p2", journalistPersonality: null, challenge: false });
    expect(sum(praise, "PLAYER_MORALE", "p2")).toBeLessThan(2);
  });

  it("a guarantee thrills fans and raises the pressure, once", () => {
    const e = pressAnswerEffects(ctx(), { tone: "GUARANTEE", claims: [{ claim: "GUARANTEE_WIN", playerId: null }], subjectPlayerId: null, journalistPersonality: null, challenge: false });
    expect(sum(e, "FAN_SENTIMENT")).toBe(3);
    expect(sum(e, "PUBLIC_PRESSURE")).toBeGreaterThan(0);
    expect(new Set(e.map((x) => x.slot)).size).toBe(e.length);
  });

  it("dodging a tough reporter costs more", () => {
    const soft = pressAnswerEffects(ctx(), { tone: "EVASIVE", claims: [], subjectPlayerId: null, journalistPersonality: "OPTIMIST", challenge: false });
    const hard = pressAnswerEffects(ctx(), { tone: "EVASIVE", claims: [], subjectPlayerId: null, journalistPersonality: "SKEPTIC", challenge: false });
    expect(sum(hard, "MEDIA_RELATIONS")).toBeLessThan(sum(soft, "MEDIA_RELATIONS"));
  });

  it("talk of selling hurts with the owner of a contender, not of a rebuild", () => {
    const contender = pressAnswerEffects(ctx(), { tone: "HONEST", claims: [{ claim: "SELL_AT_DEADLINE", playerId: null }], subjectPlayerId: null, journalistPersonality: null, challenge: false });
    const rebuild = pressAnswerEffects(ctx({ designation: "REBUILD" }), { tone: "HONEST", claims: [{ claim: "SELL_AT_DEADLINE", playerId: null }], subjectPlayerId: null, journalistPersonality: null, challenge: false });
    expect(sum(contender, "OWNER_CONFIDENCE")).toBeLessThan(0);
    expect(sum(rebuild, "OWNER_CONFIDENCE")).toBeGreaterThan(0);
  });

  it("skipping costs media relations, more when a challenge was waiting", () => {
    const plain = pressSkipEffects({ mediaIntensity: 50 }, { challenged: false });
    const challenged = pressSkipEffects({ mediaIntensity: 50 }, { challenged: true });
    const media = (x: typeof plain) => x.filter((e) => e.metric === "MEDIA_RELATIONS").reduce((s, e) => s + e.delta, 0);
    expect(media(plain)).toBeLessThan(0);
    expect(media(challenged)).toBeLessThan(media(plain));
  });

  it("the postgame bar drops as the press slider rises", () => {
    expect(postgameThreshold(100)).toBeLessThan(postgameThreshold(50));
    expect(postgameThreshold(0)).toBe(100);
  });
});

// ---------------------------------------------------------------------------
// In the database

let db: PrismaClient;
let cleanup: () => Promise<void>;
let u: Universe;

beforeEach(async () => {
  ({ db, cleanup } = await createTestDb());
  u = await makeUniverse(db);
});

afterEach(async () => {
  await cleanup();
});

async function rejects(p: Promise<unknown>, pattern: RegExp) {
  await expect(p).rejects.toBeInstanceOf(ActionError);
  await expect(p).rejects.toThrow(pattern);
}

const fakeCfg: AiConfig = { provider: "anthropic", model: "fake-model", effort: "low", maxJobs: 1, configured: true, reason: null, credentialSource: "ANTHROPIC_API_KEY" };
const offCfg: AiConfig = { ...fakeCfg, provider: "none", configured: false, reason: "off", credentialSource: null };

async function currentDate(): Promise<string> {
  return (await db.franchise.findUniqueOrThrow({ where: { id: u.franchiseId } })).currentDate;
}

/** A conference with fixed questions (the planner is tested separately). */
async function callConference(questions: Array<Partial<QuestionPlan>>, over: Partial<PressPlan> = {}): Promise<string> {
  const date = await currentDate();
  const journalists = await db.journalist.findMany({ where: { franchiseId: u.franchiseId }, orderBy: { name: "asc" } });
  const plan: PressPlan = {
    dedupeKey: `press:test:${date}:${Math.random()}`,
    kind: "POSTGAME",
    title: "Postgame: test",
    context: "After the game.",
    date,
    expiresOn: date,
    triggerKeys: [],
    gameId: null,
    questions: questions.map((q, i) => ({
      topic: "GAME",
      journalistId: journalists[i % journalists.length].id,
      question: `Question ${i + 1}?`,
      subjectPlayerId: null,
      storylineKey: null,
      eventKey: null,
      challenge: null,
      options: [
        { id: "a", tone: "ACCOUNTABLE", text: "That one's on me.", claims: [{ claim: "BLAME_SELF", playerId: null }] },
        { id: "b", tone: "CALM", text: "It's a long season.", claims: [] },
      ],
      ...q,
    })),
    ...over,
  };
  const id = await createPressConference(db, u.franchiseId, plan, u.seasonId);
  return id!;
}

async function questionIds(pressId: string): Promise<string[]> {
  return (await db.pressQuestion.findMany({ where: { pressId }, orderBy: { order: "asc" } })).map((q) => q.id);
}

describe("answering a press conference", () => {
  it("records each answer, and when the last one is in, puts the conference on the record", async () => {
    await log(db, u, game(day(0), u.teams.NYY, 5, 2));
    const hitter = u.hitters[0];
    const pressId = await callConference([
      {},
      {
        topic: "PLAYER_PERFORMANCE",
        subjectPlayerId: hitter.id,
        options: [{ id: "a", tone: "PRAISE", text: `${hitter.name.split(" ")[1]} has put in the work.`, claims: [{ claim: "PUBLIC_PRAISE", playerId: hitter.id }] }],
      },
    ]);
    const [q1, q2] = await questionIds(pressId);
    const first = await answerPressQuestion(db, u.franchiseId, q1, { optionId: "a" }, { cfg: offCfg });
    expect(first.conferenceStatus).toBe("PENDING");
    expect(first.source).toBe("OPTION");
    expect(first.effects.some((e) => e.metric === "MEDIA_RELATIONS" && e.delta > 0)).toBe(true);
    await rejects(answerPressQuestion(db, u.franchiseId, q1, { optionId: "b" }, { cfg: offCfg }), /already been answered/);

    // Own words: kept exactly as typed (odd capitals and punctuation included).
    const words = "honestly?? the KID was special tonight... we'll see where it goes";
    const second = await answerPressQuestion(db, u.franchiseId, q2, { text: `  ${words}  ` }, { cfg: offCfg });
    expect(second.conferenceStatus).toBe("COMPLETED");
    expect(second.source).toBe("RULES");

    const stored = await getPressConference(db, u.franchiseId, pressId);
    expect(stored!.status).toBe("COMPLETED");
    expect(stored!.questions[1].answer!.text).toBe(words);
    expect(stored!.questions[1].answer!.freeText).toBe(true);

    const event = await db.narrativeEvent.findFirstOrThrow({ where: { franchiseId: u.franchiseId, dedupeKey: `press:${pressId}` } });
    expect(event.type).toBe("PRESS_CONFERENCE");
    const payload = JSON.parse(event.payload);
    expect(payload.display.answers.map((a: { answer: string }) => a.answer)).toEqual(["That one's on me.", words]);
    expect(payload.display.effects.every((e: { slot: string }) => /^q\d+:/.test(e.slot))).toBe(true);

    const statements = await db.managerStatement.findMany({ where: { franchiseId: u.franchiseId }, orderBy: { createdAt: "asc" } });
    expect(statements.map((s) => s.text)).toEqual(["That one's on me.", words]);
    const memory = await db.memoryFact.findMany({ where: { franchiseId: u.franchiseId, sourceType: "PRESS" } });
    expect(memory.map((m) => m.claim)).toContain("BLAME_SELF");
    expect(memory.every((m) => m.kind === "STATEMENT")).toBe(true);

    // The engine applies the stored effects (once) and covers the conference, quoting exactly.
    await run(db, u);
    const changes = await db.metricChange.findMany({ where: { franchiseId: u.franchiseId, eventId: event.id } });
    expect(changes.length).toBe(payload.display.effects.length);
    expect(changes.map((c) => c.delta).sort()).toEqual(payload.display.effects.map((e: { delta: number }) => e.delta).sort());
    await run(db, u);
    expect(await db.metricChange.count({ where: { franchiseId: u.franchiseId, eventId: event.id } })).toBe(changes.length);
    const press = (await liveArticles(db, u.franchiseId)).filter((a) => a.type === "PRESS");
    expect(press).toHaveLength(1);
    expect(press[0].body).toContain(`"${words}"`);
    expect(press[0].body).toContain(`"That one's on me."`);
    const metrics = await currentMetrics(db, u.franchiseId);
    expect(metrics.org.MEDIA_RELATIONS.narrative).toBeGreaterThan(0);
  });

  it("refuses an answer that isn't an option, an empty answer, and anything after the window closes", async () => {
    const pressId = await callConference([{}]);
    const [q1] = await questionIds(pressId);
    await rejects(answerPressQuestion(db, u.franchiseId, q1, { optionId: "z" }, { cfg: offCfg }), /isn't one of the options/);
    await rejects(answerPressQuestion(db, u.franchiseId, q1, { text: " " }, { cfg: offCfg }), /Type an answer/);
    await advanceClock(db, u.franchiseId, { mode: "DAYS", days: 1 });
    await rejects(answerPressQuestion(db, u.franchiseId, q1, { optionId: "a" }, { cfg: offCfg }), /expired/);
  });

  it("ending early keeps what was said; ending with nothing said is refused", async () => {
    const pressId = await callConference([{}, {}, {}]);
    await rejects(endPressConference(db, u.franchiseId, pressId), /Answer at least one question/);
    const [q1] = await questionIds(pressId);
    await answerPressQuestion(db, u.franchiseId, q1, { optionId: "b" }, { cfg: offCfg });
    await endPressConference(db, u.franchiseId, pressId);
    const event = await db.narrativeEvent.findFirstOrThrow({ where: { dedupeKey: `press:${pressId}` } });
    expect(JSON.parse(event.payload).display.answers).toHaveLength(1);
    expect((await getPressConference(db, u.franchiseId, pressId))!.status).toBe("COMPLETED");
  });

  it("uses the configured AI to read own words, dropping players it can't name from the roster", async () => {
    const hitter = u.hitters[0];
    const provider: AiProvider = {
      name: "fake",
      model: "fake-model",
      generate: async <T,>() => ({
        data: { tone: "CRITICAL", claims: [{ claim: "PUBLIC_CRITICISM", playerId: hitter.id }, { claim: "PUBLIC_PRAISE", playerId: "not-a-player" }], mentions: [hitter.id, "nobody"], summary: "ignored" } as T,
        inputTokens: 10,
        outputTokens: 5,
        model: "fake-model",
      }),
    };
    const pressId = await callConference([{ subjectPlayerId: hitter.id }]);
    const [q1] = await questionIds(pressId);
    const r = await answerPressQuestion(db, u.franchiseId, q1, { text: "We need more from the lineup, plain and simple." }, { cfg: fakeCfg, provider });
    expect(r.source).toBe("AI");
    expect(r.tone).toBe("CRITICAL");
    expect(r.claims).toEqual([{ claim: "PUBLIC_CRITICISM", playerId: hitter.id }]);
    const job = await db.aiGeneration.findFirstOrThrow({ where: { franchiseId: u.franchiseId, purpose: "PRESS_INTERPRET" } });
    expect(job.status).toBe("DONE");
  });

  it("falls back to the rules when the AI fails, and records the failure", async () => {
    const provider: AiProvider = {
      name: "fake",
      model: "fake-model",
      generate: async () => {
        throw new Error("network down");
      },
    };
    const pressId = await callConference([{}]);
    const [q1] = await questionIds(pressId);
    const r = await answerPressQuestion(db, u.franchiseId, q1, { text: "That's on me. I have to be better." }, { cfg: fakeCfg, provider });
    expect(r.source).toBe("RULES");
    expect(r.tone).toBe("ACCOUNTABLE");
    const job = await db.aiGeneration.findFirstOrThrow({ where: { franchiseId: u.franchiseId, purpose: "PRESS_INTERPRET" } });
    expect(job.status).toBe("FAILED");
    expect(job.error).toContain("network down");
  });

  it("doesn't call the AI when this universe has AI press reading switched off", async () => {
    await db.franchiseSettings.update({ where: { franchiseId: u.franchiseId }, data: { aiPress: false } });
    let called = false;
    const provider: AiProvider = {
      name: "fake",
      model: "fake-model",
      generate: async () => {
        called = true;
        throw new Error("should not be called");
      },
    };
    const pressId = await callConference([{}]);
    const [q1] = await questionIds(pressId);
    await answerPressQuestion(db, u.franchiseId, q1, { text: "It's a long season." }, { cfg: fakeCfg, provider });
    expect(called).toBe(false);
  });
});

describe("skipping, expiring and undoing", () => {
  it("skipping has consequences and coverage; it's refused once questions were answered", async () => {
    const pressId = await callConference([{}, {}]);
    const { effects } = await skipPressConference(db, u.franchiseId, pressId);
    expect(effects.some((e) => e.metric === "MEDIA_RELATIONS" && e.delta < 0)).toBe(true);
    expect((await getPressConference(db, u.franchiseId, pressId))!.status).toBe("SKIPPED");
    await run(db, u);
    const event = await db.narrativeEvent.findFirstOrThrow({ where: { dedupeKey: `press:${pressId}:skipped` } });
    expect(await db.metricChange.count({ where: { eventId: event.id } })).toBe(effects.length);
    expect((await liveArticles(db, u.franchiseId)).some((a) => a.type === "PRESS" && /Skips|No Comment/.test(a.headline))).toBe(true);

    const other = await callConference([{}, {}]);
    const [q1] = await questionIds(other);
    await answerPressQuestion(db, u.franchiseId, q1, { optionId: "a" }, { cfg: offCfg });
    await rejects(skipPressConference(db, u.franchiseId, other), /End the press conference instead/);
  });

  it("an unanswered conference expires with no consequences; a half-answered one counts what was said", async () => {
    const silent = await callConference([{}]);
    const half = await callConference([{}, {}]);
    const [h1] = await questionIds(half);
    await answerPressQuestion(db, u.franchiseId, h1, { optionId: "a" }, { cfg: offCfg });
    await advanceClock(db, u.franchiseId, { mode: "DAYS", days: 1 });
    const r = await expirePressConferences(db, u.franchiseId, await currentDate());
    expect(r).toEqual({ completed: 1, expired: 1 });
    expect((await getPressConference(db, u.franchiseId, silent))!.status).toBe("EXPIRED");
    expect(await db.narrativeEvent.count({ where: { dedupeKey: { startsWith: `press:${silent}` } } })).toBe(0);
    expect((await getPressConference(db, u.franchiseId, half))!.status).toBe("COMPLETED");
    // Running it again changes nothing.
    expect(await expirePressConferences(db, u.franchiseId, await currentDate())).toEqual({ completed: 0, expired: 0 });
  });

  it("undoing retracts the coverage, voids the effects, forgets the statements and reopens the questions", async () => {
    const pressId = await callConference([{ options: [{ id: "a", tone: "GUARANTEE", text: "We'll win tomorrow. Write it down.", claims: [{ claim: "GUARANTEE_WIN", playerId: null }] }] }]);
    const [q1] = await questionIds(pressId);
    await answerPressQuestion(db, u.franchiseId, q1, { optionId: "a" }, { cfg: offCfg });
    await run(db, u);
    const event = await db.narrativeEvent.findFirstOrThrow({ where: { dedupeKey: `press:${pressId}` } });
    expect(await db.metricChange.count({ where: { eventId: event.id, voided: false } })).toBeGreaterThan(0);
    expect((await liveArticles(db, u.franchiseId)).filter((a) => a.type === "PRESS")).toHaveLength(1);

    const { status } = await undoPressConference(db, u.franchiseId, pressId);
    expect(status).toBe("PENDING");
    await run(db, u);
    expect(await db.metricChange.count({ where: { eventId: event.id, voided: false } })).toBe(0);
    expect((await liveArticles(db, u.franchiseId)).filter((a) => a.type === "PRESS")).toHaveLength(0);
    expect(await db.managerStatement.count({ where: { franchiseId: u.franchiseId } })).toBe(0);
    expect(await db.memoryFact.count({ where: { franchiseId: u.franchiseId, sourceType: "PRESS" } })).toBe(0);
    const view = await getPressConference(db, u.franchiseId, pressId);
    expect(view!.questions[0].answer).toBeNull();

    // Answered again (differently): a fresh event, nothing from the old answer comes back.
    await answerPressQuestion(db, u.franchiseId, q1, { text: "We'll keep grinding." }, { cfg: offCfg });
    await run(db, u);
    const live = await db.narrativeEvent.findMany({ where: { dedupeKey: `press:${pressId}`, status: "ACTIVE" } });
    expect(live).toHaveLength(1);
    expect(JSON.parse(live[0].payload).display.answers[0].answer).toBe("We'll keep grinding.");
    await rejects(undoPressConference(db, u.franchiseId, (await callConference([{}]))), /Only a finished or skipped/);
  });
});

describe("when reporters call a conference", () => {
  it("calls one after a notable game, asks about it, and doesn't call a second that day", async () => {
    // Past Opening Day week so the Opening Day conference doesn't take the slot.
    await log(db, u, game(day(6), u.teams.NYY, 4, 3, { isWalkOff: true, playerOfGameId: u.hitters[0].id }));
    const { world } = await buildInteractionWorld(db, u.franchiseId);
    const opts = await pressPlanOptions(db, u.franchiseId, world.date);
    const plan = planPressConference(world, opts);
    expect(plan).not.toBeNull();
    expect(plan!.kind).toBe("POSTGAME");
    expect(plan!.questions[0].topic).toBe("GAME");
    expect(plan!.questions.length).toBeGreaterThanOrEqual(2);
    expect(new Set(plan!.questions.map((q) => q.journalistId)).size).toBe(plan!.questions.length);
    expect(plan!.questions.every((q) => q.options.length >= 2 && q.options.every((o) => o.text.trim().length > 0))).toBe(true);
    // Deterministic: the same world plans the same conference.
    expect(planPressConference(world, opts)).toEqual(plan);

    await createPressConference(db, u.franchiseId, plan!, u.seasonId);
    const again = await pressPlanOptions(db, u.franchiseId, world.date);
    expect(again.conferenceToday).toBe(true);
    expect(planPressConference(world, again)).toBeNull();
    expect(await createPressConference(db, u.franchiseId, plan!, u.seasonId)).toBeNull();
    expect(await listPressConferences(db, u.franchiseId)).toHaveLength(1);
  });

  it("calls none when the press slider is at zero", async () => {
    await db.franchiseSettings.update({ where: { franchiseId: u.franchiseId }, data: { pressConferenceFrequency: 0 } });
    await log(db, u, game(day(6), u.teams.NYY, 4, 3, { isWalkOff: true }));
    const { world } = await buildInteractionWorld(db, u.franchiseId);
    expect(planPressConference(world, await pressPlanOptions(db, u.franchiseId, world.date))).toBeNull();
  });

  it("challenges a public assurance the manager's own moves contradicted, quoting it exactly", async () => {
    const hitter = u.hitters[0];
    const words = "Nothing changes. Our starter stays in the lineup.";
    const pressId = await callConference([
      {
        topic: "SLUMP",
        subjectPlayerId: hitter.id,
        options: [{ id: "a", tone: "CONFIDENT", text: words, claims: [{ claim: "ROLE_ASSURANCE", playerId: hitter.id }] }],
      },
    ]);
    const [q1] = await questionIds(pressId);
    await answerPressQuestion(db, u.franchiseId, q1, { optionId: "a" }, { cfg: offCfg });
    await run(db, u);
    await advanceClock(db, u.franchiseId, { mode: "DAYS", days: 2 });
    await changeRole(db, u.franchiseId, hitter.id, "BENCH");
    await run(db, u);
    const memory = await db.memoryFact.findFirstOrThrow({ where: { franchiseId: u.franchiseId, claim: "ROLE_ASSURANCE" } });
    expect(memory.status).toBe("CONTRADICTED");

    const { world } = await buildInteractionWorld(db, u.franchiseId);
    expect(world.contradictions).toHaveLength(1);
    expect(world.contradictions[0].quote).toBe(words);
    const plan = planPressConference(world, await pressPlanOptions(db, u.franchiseId, world.date));
    expect(plan).not.toBeNull();
    const challenge = plan!.questions.find((q) => q.topic === "CONTRADICTION");
    expect(challenge).toBeDefined();
    expect(challenge!.question).toContain(`"${words}"`);
    expect(challenge!.challenge!.statementId).toBeTruthy();

    const next = (await createPressConference(db, u.franchiseId, plan!, u.seasonId))!;
    const q = await db.pressQuestion.findFirstOrThrow({ where: { pressId: next, topic: "CONTRADICTION" } });
    await answerPressQuestion(db, u.franchiseId, q.id, { optionId: "a" }, { cfg: offCfg });
    await endPressConference(db, u.franchiseId, next);
    const statement = await db.managerStatement.findFirstOrThrow({ where: { id: challenge!.challenge!.statementId! } });
    expect(statement.challengedDate).toBe(plan!.date);
    // Asked and answered: reporters move on.
    const after = await buildInteractionWorld(db, u.franchiseId);
    expect(after.world.contradictions).toHaveLength(0);
  });
});
