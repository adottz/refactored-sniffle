/**
 * Clubhouse conversations: reading the manager's own words, how a talk
 * lands, when players ask to talk, and the whole life of a conversation in
 * the database (reply, promise, broken promise, expiry, undo, withdrawal),
 * including that none of it reaches the press.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { planConversation, readReply, resolveConversation, type ResolveInput } from "@/lib/engine/clubhouse/conversations";
import type { PlayerInfo } from "@/lib/engine/events/types";
import type { PressPlan } from "@/lib/engine/press/questions";
import type { AiConfig } from "@/lib/server/ai/config";
import type { AiProvider } from "@/lib/server/ai/provider";
import { advanceClock } from "@/lib/server/calendar/clock";
import {
  conversationPlanOptions,
  expireConversations,
  getConversation,
  listConversations,
  replyToConversation,
  requestConversation,
  startConversation,
  undoConversation,
  withdrawStaleConversations,
} from "@/lib/server/clubhouse/service";
import { buildInteractionWorld } from "@/lib/server/interactions/world";
import { listMemory, settlePromise } from "@/lib/server/memory/service";
import { currentMetrics } from "@/lib/server/metrics/read";
import { answerPressQuestion, createPressConference, undoPressConference } from "@/lib/server/press/service";
import { changeRole, setRelationship } from "@/lib/server/roster/players";
import { addStorylineNote } from "@/lib/server/storylines/controls";
import { recordMove } from "@/lib/server/transactions/record";
import { ActionError } from "@/lib/server/universe/context";
import { addDays } from "@/lib/util/dates";
import { createTestDb } from "./helpers/test-db";
import { makeUniverse, run, type Universe } from "./helpers/universe";

// ---------------------------------------------------------------------------
// Pure

describe("reading the manager's own words", () => {
  it("recognizes a promise, and which promises the logged data can check", () => {
    expect(readReply("You'll get your at-bats over the next two weeks. I promise.")).toMatchObject({ approach: "PROMISE", promise: { claim: "MORE_PLAYING_TIME", dueDays: 14 } });
    expect(readReply("You’re not going anywhere.")).toMatchObject({ approach: "PROMISE", promise: { claim: "NO_TRADE", dueDays: 45 } });
    expect(readReply("Your spot is safe, period.")).toMatchObject({ approach: "PROMISE", promise: { claim: "ROLE_ASSURANCE", dueDays: 30 } });
    // A promise the data can't check is yours to mark kept or broken.
    expect(readReply("I promise I'll talk to the front office.")).toMatchObject({ approach: "PROMISE", promise: { claim: "OTHER", dueDays: 30 } });
  });

  it("doesn't mistake encouragement for a promise", () => {
    expect(readReply("You'll get through this. I believe in you.")).toMatchObject({ approach: "SUPPORTIVE", promise: null });
    expect(readReply("Whatever it takes, we're behind you. We need you.").approach).toBe("SUPPORTIVE");
  });

  it("reads the other approaches, and an answer with no clear tone as honest", () => {
    expect(readReply("I don't have time for this.").approach).toBe("DISMISSIVE");
    expect(readReply("Then prove me wrong.").approach).toBe("CHALLENGE");
    expect(readReply("It's my call, and it's made.").approach).toBe("FIRM");
    expect(readReply("To be honest, it hasn't been there.").approach).toBe("HONEST");
    expect(readReply("Keep working.").approach).toBe("HONEST");
  });
});

const info = (over: Partial<PlayerInfo> = {}): PlayerInfo => ({
  id: "p1",
  firstName: "Alex",
  lastName: "Rivera",
  name: "Alex Rivera",
  position: "SS",
  role: "BENCH",
  rosterStatus: "ACTIVE",
  personality: "EGO_STAR",
  isRookie: false,
  isProspect: false,
  age: 28,
  overall: 80,
  teamId: "t1",
  contractExpiresAfter: null,
  leadership: 50,
  ...over,
});

describe("how a conversation lands", () => {
  const base: ResolveInput = { key: "conv:test", seed: "seed", type: "ROLE_FRUSTRATION", approach: "DISMISSIVE", player: info(), subject: null, trust: 30, personalityIntensity: 50 };

  it("a dismissive answer to a demoted star goes badly, and the frustration spills over", () => {
    const r = resolveConversation(base);
    expect(r.outcome).toBe("NEGATIVE");
    const by = (slot: string) => r.effects.find((e) => e.slot === slot);
    expect(by("morale")!.delta).toBeLessThan(0);
    expect(by("trust")!.delta).toBeLessThan(0);
    expect(by("brushed")!.delta).toBeLessThan(0);
    expect(by("chem")).toMatchObject({ metric: "CLUBHOUSE_CHEMISTRY", delta: -2, playerId: null });
    expect(new Set(r.effects.map((e) => e.slot)).size).toBe(r.effects.length);
  });

  it("praise lands with a player who trusts the manager", () => {
    const r = resolveConversation({ ...base, type: "PRAISE", approach: "SUPPORTIVE", player: info({ personality: "MEDIA_DARLING" }), trust: 70 });
    expect(r.outcome).toBe("POSITIVE");
    expect(r.effects.find((e) => e.metric === "PLAYER_CONFIDENCE")!.delta).toBeGreaterThan(0);
    expect(r.response.length).toBeGreaterThan(0);
  });

  it("is deterministic: the same talk, the same way, gives the same result", () => {
    expect(resolveConversation(base)).toEqual(resolveConversation(base));
  });

  it("a talk about a teammate changes how the two get along", () => {
    const r = resolveConversation({ ...base, type: "TEAMMATE_CONFLICT", approach: "FIRM", player: info({ personality: "COMPETITIVE_STAR" }), subject: info({ id: "p2", name: "Sam Okafor" }), trust: 70 });
    expect(r.outcome).toBe("POSITIVE");
    expect(r.effects.find((e) => e.metric === "RELATIONSHIP")).toMatchObject({ playerId: "p1", otherPlayerId: "p2", delta: 12 });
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

const fakeCfg: AiConfig = { provider: "anthropic", model: "fake-model", effort: "low", maxJobs: 1, configured: true, reason: null, credentialSource: "ANTHROPIC_API_KEY" };
const offCfg: AiConfig = { ...fakeCfg, provider: "none", configured: false, reason: "off", credentialSource: null };

async function rejects(p: Promise<unknown>, pattern: RegExp) {
  await expect(p).rejects.toBeInstanceOf(ActionError);
  await expect(p).rejects.toThrow(pattern);
}

async function today(): Promise<string> {
  return (await db.franchise.findUniqueOrThrow({ where: { id: u.franchiseId } })).currentDate;
}

async function eventFor(dedupeKey: string) {
  return db.narrativeEvent.findFirstOrThrow({ where: { franchiseId: u.franchiseId, dedupeKey }, orderBy: { createdAt: "desc" } });
}

/** A starter with a given personality, demoted to the bench (a real role change, recorded as news). */
async function demotedStarter(personality = "EGO_STAR") {
  const h = u.hitters[0];
  await db.player.update({ where: { id: h.id }, data: { role: "STARTER", personality } });
  await changeRole(db, u.franchiseId, h.id, "BENCH");
  await run(db, u);
  return h;
}

function provider(reply: object, calls?: { n: number }): AiProvider {
  return {
    name: "fake",
    model: "fake-model",
    generate: async <T,>() => {
      if (calls) calls.n++;
      return { data: reply as T, inputTokens: 10, outputTokens: 5, model: "fake-model" };
    },
  };
}

describe("a player asks to talk", () => {
  it("comes after a demotion, with the facts behind it and replies to choose from, once a day", async () => {
    const h = await demotedStarter();
    const id = await requestConversation(db, u.franchiseId);
    expect(id).not.toBeNull();
    const c = (await getConversation(db, u.franchiseId, id!))!;
    expect(c.type).toBe("ROLE_FRUSTRATION");
    expect(c.status).toBe("PENDING");
    expect(c.startedBy).toBe("PLAYER");
    expect(c.player).toMatchObject({ id: h.id, name: h.name });
    expect(c.title).toBe(`${h.name} wants to talk about the role change`);
    expect(c.opening).toBe("I didn't come here to sit. I want to know why I lost my spot.");
    expect(c.context).toContain(`${h.name} moved from Everyday starter to Bench`);
    expect(c.expiresOn).toBe(addDays(await today(), 3));
    expect(c.options.map((o) => o.approach)).toContain("PROMISE");
    expect(c.options.find((o) => o.approach === "PROMISE")!.promise).toEqual({ claim: "MORE_PLAYING_TIME", dueDays: 14 });
    const row = await db.conversation.findUniqueOrThrow({ where: { id: id! } });
    expect(row.sourceKey).toBe(`role:${h.id}:1`);
    // One request a day, and never the same conversation twice.
    expect(await requestConversation(db, u.franchiseId)).toBeNull();
    expect(await listConversations(db, u.franchiseId)).toHaveLength(1);
  });

  it("follows the personality slider for everyday matters, and nobody asks in the offseason", async () => {
    // An unhappy, ambitious bench player: a non-urgent reason to ask.
    const h = u.hitters[1];
    await db.player.update({ where: { id: h.id }, data: { role: "BENCH", personality: "YOUNG_AMBITIOUS", baseMorale: 25 } });
    const { world } = await buildInteractionWorld(db, u.franchiseId);
    const opts = await conversationPlanOptions(db, u.franchiseId, world.date);
    const days = Array.from({ length: 14 }, (_, i) => addDays(world.date, i));
    const quiet = { ...world, settings: { ...world.settings, personalityIntensity: 0 } };
    expect(days.map((d) => planConversation({ ...quiet, date: d }, opts)).filter(Boolean)).toHaveLength(0);
    const loud = { ...world, settings: { ...world.settings, personalityIntensity: 100 } };
    const asked = days.map((d) => planConversation({ ...loud, date: d }, opts)).filter((p) => p !== null);
    expect(asked.length).toBeGreaterThan(2);
    expect(asked.length).toBeLessThan(14);
    expect(asked.some((p) => p!.type === "PLAYING_TIME" && p!.playerId === h.id)).toBe(true);
    expect(planConversation({ ...loud, phase: "OFFSEASON" }, opts)).toBeNull();
  });
});

describe("replying, promises and what they lead to", () => {
  it("remembers a promise, keeps it private, and brings a broken one back to the manager in the manager's own words", async () => {
    const h = await demotedStarter();
    const id = (await requestConversation(db, u.franchiseId))!;
    const c = (await getConversation(db, u.franchiseId, id))!;
    const option = c.options.find((o) => o.approach === "PROMISE")!;
    const day0 = await today();
    const r = await replyToConversation(db, u.franchiseId, id, { optionId: option.id }, { cfg: offCfg });
    expect(r.approach).toBe("PROMISE");
    expect(r.source).toBe("OPTION");
    expect(r.promise).toMatchObject({ claim: "MORE_PLAYING_TIME", checkable: true, dueDate: addDays(day0, 14) });
    expect(r.effects.find((e) => e.slot === "promise")).toMatchObject({ metric: "PLAYER_TRUST", delta: 4, playerId: h.id });
    await rejects(replyToConversation(db, u.franchiseId, id, { optionId: "a" }, { cfg: offCfg }), /already had this conversation/);

    const memory = await db.memoryFact.findFirstOrThrow({ where: { franchiseId: u.franchiseId, kind: "PROMISE" } });
    expect(memory).toMatchObject({ claim: "MORE_PLAYING_TIME", text: option.text, subjectPlayerId: h.id, sourceType: "CONVERSATION", sourceId: id, dueDate: addDays(day0, 14), status: "OPEN" });

    await run(db, u);
    const talk = await eventFor(`conversation:${id}`);
    const promise = await eventFor(`promise:conv:${id}`);
    expect(talk.status).toBe("ACTIVE");
    expect(promise.status).toBe("ACTIVE");
    // The conversation's effects are applied as stored.
    const applied = await db.metricChange.findMany({ where: { franchiseId: u.franchiseId, eventId: talk.id, voided: false } });
    expect(applied.map((m) => m.dedupeKey).sort()).toEqual(r.effects.map((e) => `evt:${talk.id}:${e.slot}`).sort());
    // Private: no article, no post.
    expect(await db.article.count({ where: { franchiseId: u.franchiseId, eventId: { in: [talk.id, promise.id] } } })).toBe(0);
    expect(await db.socialPost.count({ where: { franchiseId: u.franchiseId, eventId: { in: [talk.id, promise.id] } } })).toBe(0);
    // The promise is a storyline of its own, marked private, quoting the words exactly.
    const arc = await db.storyline.findFirstOrThrow({ where: { franchiseId: u.franchiseId, type: "PROMISE" } });
    expect(arc.title).toBe(`The Promise to ${h.name}`);
    expect(arc.description).toBe(`Jordan Hale promised ${h.name}: "${option.text}"`);
    expect(JSON.parse(arc.state)).toMatchObject({ private: true });
    const { world } = await buildInteractionWorld(db, u.franchiseId);
    expect(world.arcs.find((a) => a.arcKey === arc.arcKey)?.private).toBe(true);

    // The next day the player is sent further down: the promise is broken.
    await advanceClock(db, u.franchiseId, { mode: "DAYS", days: 1 });
    await changeRole(db, u.franchiseId, h.id, "DEPTH");
    await run(db, u);
    expect((await db.memoryFact.findUniqueOrThrow({ where: { id: memory.id } })).status).toBe("BROKEN");
    const broken = await eventFor(`promise:${memory.id}:broken`);
    expect(broken.status).toBe("ACTIVE");
    // A promise made in private isn't news.
    expect(await db.article.count({ where: { franchiseId: u.franchiseId, eventId: broken.id } })).toBe(0);
    expect((await db.storyline.findUniqueOrThrow({ where: { id: arc.id } })).status).toBe("RESOLVED");

    const again = (await requestConversation(db, u.franchiseId))!;
    const back = (await getConversation(db, u.franchiseId, again))!;
    expect(back.type).toBe("BROKEN_PROMISE");
    expect(back.opening).toBe(`You made me a promise, and it didn't happen. Your words: "${option.text}"`);
    expect(back.context).toContain(`A promise to ${h.name} wasn't kept.`);
    expect(back.context).toContain("smaller role");
    expect((await db.conversation.findUniqueOrThrow({ where: { id: again } })).sourceKey).toBe(`promise:${memory.id}:broken`);
  });

  it("a talk that goes badly stays private: the public storyline keeps its status and nothing new is published", async () => {
    const h = await demotedStarter();
    const role = await db.storyline.findFirstOrThrow({ where: { franchiseId: u.franchiseId, arcKey: { startsWith: "role:" } } });
    const articlesBefore = await db.article.count({ where: { franchiseId: u.franchiseId } });
    const postsBefore = await db.socialPost.count({ where: { franchiseId: u.franchiseId } });
    const id = (await requestConversation(db, u.franchiseId))!;
    const c = (await getConversation(db, u.franchiseId, id))!;
    const r = await replyToConversation(db, u.franchiseId, id, { optionId: c.options.find((o) => o.approach === "DISMISSIVE")!.id }, { cfg: offCfg });
    expect(r.outcome).toBe("NEGATIVE");
    await run(db, u);

    // The demotion storyline is exactly where the press left it; the talk is a private note in it.
    const after = await db.storyline.findUniqueOrThrow({ where: { id: role.id }, include: { developments: { orderBy: { createdAt: "asc" } } } });
    expect([after.status, after.importance, after.direction, after.title]).toEqual([role.status, role.importance, role.direction, role.title]);
    const note = after.developments.find((d) => d.private)!;
    expect(note.body).toBe(`Jordan Hale sat down with ${h.name} about the role change. It didn't help; if anything, things are tenser now.`);
    expect(after.developments.filter((d) => !d.private).every((d) => !d.body.includes("sat down"))).toBe(true);
    // The friction it caused is a private storyline of its own.
    const friction = await db.storyline.findFirstOrThrow({ where: { franchiseId: u.franchiseId, type: "CLUBHOUSE" } });
    expect(JSON.parse(friction.state)).toMatchObject({ private: true });
    // No spotlight, no column, no post: nothing was written about it.
    expect(await db.article.count({ where: { franchiseId: u.franchiseId } })).toBe(articlesBefore);
    expect(await db.socialPost.count({ where: { franchiseId: u.franchiseId } })).toBe(postsBefore);
    // Reporters at the next press conference don't know about the friction either.
    const { world } = await buildInteractionWorld(db, u.franchiseId);
    expect(world.arcs.find((a) => a.arcKey === friction.arcKey)?.private).toBe(true);

    // Later the storyline becomes big public news: the spotlight retells it without the private talk.
    await addStorylineNote(db, u.franchiseId, role.id, { title: "Trade request", body: `${h.name} asked to be traded.`, importance: 5, publish: true });
    await run(db, u);
    const spot = await db.article.findFirstOrThrow({ where: { franchiseId: u.franchiseId, dedupeKey: { startsWith: "spotlight:" } } });
    expect(spot.body).toContain(`${h.name} asked to be traded.`);
    expect(spot.body).toContain("moved");
    expect(spot.body).not.toContain("sat down");
    expect(spot.facts).not.toContain("sat down");
  });

  it("reads own words with the configured AI and uses the player's answer only if the fact guard passes it", async () => {
    const h = u.hitters[2];
    await db.player.update({ where: { id: h.id }, data: { personality: "MEDIA_DARLING" } });
    const words = "You'll get your at-bats this week, I promise. Keep working.";
    const responses = { positive: "Thanks, Skip. I'll be ready.", neutral: "Okay. We'll see.", negative: "I've heard that before." };
    const calls = { n: 0 };
    const id = await startConversation(db, u.franchiseId, { type: "CHECK_IN", playerId: h.id });
    const r = await replyToConversation(db, u.franchiseId, id, { text: `  ${words}  ` }, { cfg: fakeCfg, provider: provider({ approach: "SUPPORTIVE", promise: true, promiseText: "You'll get your at-bats this week, I promise.", responses }, calls) });
    expect(calls.n).toBe(1);
    expect(r.source).toBe("AI");
    // A promise is a promise whatever the tone; which one comes from the words.
    expect(r.approach).toBe("PROMISE");
    expect(r.promise).toMatchObject({ claim: "MORE_PLAYING_TIME", checkable: true });
    expect(r.response).toBe(responses[r.outcome === "POSITIVE" ? "positive" : r.outcome === "NEGATIVE" ? "negative" : "neutral"]);
    const row = await db.conversation.findUniqueOrThrow({ where: { id } });
    // The manager's words are kept exactly (only the surrounding spaces trimmed).
    expect(row.replyText).toBe(words);
    expect((await db.memoryFact.findFirstOrThrow({ where: { franchiseId: u.franchiseId, kind: "PROMISE" } })).text).toBe("You'll get your at-bats this week, I promise.");
    expect((await db.aiGeneration.findFirstOrThrow({ where: { franchiseId: u.franchiseId, purpose: "CONVERSATION" } })).status).toBe("DONE");

    // An answer that invents a person and a number is not used.
    const other = u.hitters[3];
    const id2 = await startConversation(db, u.franchiseId, { type: "CHECK_IN", playerId: other.id });
    const bad = "Rodriguez says I've been benched 12 times this year.";
    const r2 = await replyToConversation(db, u.franchiseId, id2, { text: "Just checking in. How are you holding up?" }, { cfg: fakeCfg, provider: provider({ approach: "SUPPORTIVE", promise: false, promiseText: null, responses: { positive: bad, neutral: bad, negative: bad } }) });
    expect(r2.response).not.toBe(bad);
    expect(r2.promise).toBeNull();
    const job = await db.aiGeneration.findFirstOrThrow({ where: { franchiseId: u.franchiseId, purpose: "CONVERSATION", targetId: id2 } });
    expect(job.error).toContain("fact guard");
  });

  it("falls back to the rules when the AI fails, and leaves the AI alone when it's switched off for conversations", async () => {
    const failing: AiProvider = {
      name: "fake",
      model: "fake-model",
      generate: async () => {
        throw new Error("network down");
      },
    };
    const id = await startConversation(db, u.franchiseId, { type: "CHECK_IN", playerId: u.hitters[0].id });
    const r = await replyToConversation(db, u.franchiseId, id, { text: "I don't have time for this today." }, { cfg: fakeCfg, provider: failing });
    expect(r.source).toBe("RULES");
    expect(r.approach).toBe("DISMISSIVE");
    expect((await db.aiGeneration.findFirstOrThrow({ where: { franchiseId: u.franchiseId, purpose: "CONVERSATION" } })).error).toContain("network down");

    await db.franchiseSettings.update({ where: { franchiseId: u.franchiseId }, data: { aiConversations: false } });
    const calls = { n: 0 };
    const id2 = await startConversation(db, u.franchiseId, { type: "CHECK_IN", playerId: u.hitters[1].id });
    await replyToConversation(db, u.franchiseId, id2, { text: "Proud of you. Keep it going." }, { cfg: fakeCfg, provider: provider({}, calls) });
    expect(calls.n).toBe(0);
  });

  it("lets a promise the data can't check be marked kept or broken by hand", async () => {
    const h = u.hitters[0];
    const id = await startConversation(db, u.franchiseId, { type: "CHECK_IN", playerId: h.id });
    const r = await replyToConversation(db, u.franchiseId, id, { text: "I promise I'll talk to the front office about an extension." }, { cfg: offCfg });
    expect(r.promise).toMatchObject({ claim: "OTHER", checkable: false });
    await run(db, u);
    const [m] = await listMemory(db, u.franchiseId, { kinds: ["PROMISE"] });
    expect(m).toMatchObject({ status: "OPEN", canSettle: true, sourceLabel: "Clubhouse conversation", subject: { id: h.id, name: h.name } });
    await settlePromise(db, u.franchiseId, m.id, { resolution: "KEPT" });
    await run(db, u);
    const after = (await listMemory(db, u.franchiseId, { kinds: ["PROMISE"] }))[0];
    expect(after).toMatchObject({ status: "KEPT", userResolution: "KEPT", verdictNote: "Marked by you." });
    expect((await eventFor(`promise:${m.id}:kept`)).status).toBe("ACTIVE");
  });
});

describe("starting a conversation", () => {
  it("needs a reason for situational talks, and one waiting conversation per player", async () => {
    const [a, b] = u.hitters;
    await rejects(startConversation(db, u.franchiseId, { type: "SLUMP", playerId: a.id }), /no logged slump/);
    await rejects(startConversation(db, u.franchiseId, { type: "TEAMMATE_CONFLICT", playerId: a.id, subjectPlayerId: b.id }), /aren't at odds/);
    await rejects(startConversation(db, u.franchiseId, { type: "TEAMMATE_CONFLICT", playerId: a.id }), /Pick the teammate/);
    const id = await startConversation(db, u.franchiseId, { type: "PRAISE", playerId: a.id });
    expect((await getConversation(db, u.franchiseId, id))!.startedBy).toBe("MANAGER");
    await rejects(startConversation(db, u.franchiseId, { type: "CHECK_IN", playerId: a.id }), /already waiting/);
  });

  it("helps two teammates who are at odds, which shows in how they get along", async () => {
    const [a, b] = u.hitters;
    await setRelationship(db, u.franchiseId, { playerAId: a.id, playerBId: b.id, kind: "TENSION", baseValue: -60 });
    await db.player.update({ where: { id: a.id }, data: { personality: "COMPETITIVE_STAR", baseTrust: 80 } });
    await run(db, u);
    const id = await startConversation(db, u.franchiseId, { type: "TEAMMATE_CONFLICT", playerId: a.id, subjectPlayerId: b.id });
    const c = (await getConversation(db, u.franchiseId, id))!;
    expect(c.subject).toMatchObject({ id: b.id, name: b.name });
    expect(c.opening).toBe(`It's not working with ${b.name.split(" ").slice(1).join(" ")}. Something has to give.`);
    const firm = c.options.find((o) => o.approach === "FIRM")!;
    const r = await replyToConversation(db, u.franchiseId, id, { optionId: firm.id }, { cfg: offCfg });
    const rel = r.effects.find((e) => e.metric === "RELATIONSHIP")!;
    expect(rel).toMatchObject({ playerId: a.id, otherPlayerId: b.id });
    const before = (await currentMetrics(db, u.franchiseId)).relationships.find((x) => [x.playerAId, x.playerBId].includes(a.id))!.value;
    await run(db, u);
    const after = (await currentMetrics(db, u.franchiseId)).relationships.find((x) => [x.playerAId, x.playerBId].includes(a.id))!.value;
    expect(after - before).toBeCloseTo(rel.delta, 0);
  });
});

describe("expiring, undoing and withdrawing", () => {
  it("expires a conversation nobody answered, without consequences", async () => {
    const id = await startConversation(db, u.franchiseId, { type: "CHECK_IN", playerId: u.hitters[0].id });
    await advanceClock(db, u.franchiseId, { mode: "DAYS", days: 4 });
    await rejects(replyToConversation(db, u.franchiseId, id, { optionId: "a" }, { cfg: offCfg }), /expired/);
    expect(await expireConversations(db, u.franchiseId, await today())).toBe(1);
    expect((await getConversation(db, u.franchiseId, id))!.status).toBe("EXPIRED");
    expect(await db.narrativeEvent.count({ where: { franchiseId: u.franchiseId, dedupeKey: `conversation:${id}` } })).toBe(0);
  });

  it("undo takes a conversation back: effects voided, promise forgotten, waiting again", async () => {
    const h = await demotedStarter();
    const id = (await requestConversation(db, u.franchiseId))!;
    const option = (await getConversation(db, u.franchiseId, id))!.options.find((o) => o.approach === "PROMISE")!;
    const first = await replyToConversation(db, u.franchiseId, id, { optionId: option.id }, { cfg: offCfg });
    await run(db, u);
    const talk = await eventFor(`conversation:${id}`);
    expect(await db.metricChange.count({ where: { eventId: talk.id, voided: false } })).toBeGreaterThan(0);

    expect(await undoConversation(db, u.franchiseId, id)).toEqual({ status: "PENDING" });
    await run(db, u);
    expect((await eventFor(`conversation:${id}`)).status).toBe("INVALIDATED");
    expect((await eventFor(`promise:conv:${id}`)).status).toBe("INVALIDATED");
    expect(await db.metricChange.count({ where: { eventId: talk.id, voided: false } })).toBe(0);
    expect(await db.memoryFact.count({ where: { franchiseId: u.franchiseId, kind: "PROMISE" } })).toBe(0);
    expect(await db.storyline.count({ where: { franchiseId: u.franchiseId, type: "PROMISE", status: { in: ["DEVELOPING", "ACTIVE", "ESCALATING"] } } })).toBe(0);
    const reopened = (await getConversation(db, u.franchiseId, id))!;
    expect(reopened).toMatchObject({ status: "PENDING", reply: null });
    await rejects(undoConversation(db, u.franchiseId, id), /Only a conversation you've had/);

    // Answering the same way again lands the same way: undo isn't a reroll.
    const second = await replyToConversation(db, u.franchiseId, id, { optionId: option.id }, { cfg: offCfg });
    expect(second.outcome).toBe(first.outcome);
    expect(h.id).toBe(reopened.player.id);
  });

  it("withdraws a waiting conversation when the player leaves the clubhouse", async () => {
    const h = u.hitters[0];
    const id = await startConversation(db, u.franchiseId, { type: "CHECK_IN", playerId: h.id });
    await recordMove(db, u.franchiseId, { playerId: h.id, kind: "OPTION" });
    await rejects(replyToConversation(db, u.franchiseId, id, { optionId: "a" }, { cfg: offCfg }), /no longer in your clubhouse/);
    expect(await withdrawStaleConversations(db, u.franchiseId)).toBe(1);
    expect((await getConversation(db, u.franchiseId, id))!).toMatchObject({ status: "WITHDRAWN", withdrawnReason: `${h.name} is no longer in the clubhouse.` });
  });

  it("undoing a press conference withdraws the conversation it caused, even one already had", async () => {
    const h = u.hitters[0];
    await db.player.update({ where: { id: h.id }, data: { personality: "EMOTIONAL" } });
    const date = await today();
    const journalist = await db.journalist.findFirstOrThrow({ where: { franchiseId: u.franchiseId } });
    const plan: PressPlan = {
      dedupeKey: `press:test:${date}`,
      kind: "POSTGAME",
      title: "Postgame",
      context: "After the game.",
      date,
      expiresOn: date,
      triggerKeys: [],
      gameId: null,
      questions: [
        {
          topic: "SLUMP",
          journalistId: journalist.id,
          question: `What's going on with ${h.name}?`,
          subjectPlayerId: h.id,
          storylineKey: null,
          eventKey: null,
          challenge: null,
          options: [{ id: "a", tone: "CRITICAL", text: "Not good enough. Has to be better.", claims: [{ claim: "PUBLIC_CRITICISM", playerId: h.id }] }],
        },
      ],
    };
    const pressId = (await createPressConference(db, u.franchiseId, plan, u.seasonId))!;
    const q = await db.pressQuestion.findFirstOrThrow({ where: { pressId } });
    await answerPressQuestion(db, u.franchiseId, q.id, { optionId: "a" }, { cfg: offCfg });
    await run(db, u);

    const id = (await requestConversation(db, u.franchiseId))!;
    const c = (await getConversation(db, u.franchiseId, id))!;
    expect(c.type).toBe("CRITICISM_FALLOUT");
    expect(c.opening).toBe("You called me out in front of reporters. If you've got something to say, say it to me.");
    await replyToConversation(db, u.franchiseId, id, { optionId: c.options.find((o) => o.approach === "HONEST")!.id }, { cfg: offCfg });
    await run(db, u);

    await undoPressConference(db, u.franchiseId, pressId);
    await run(db, u);
    expect((await getConversation(db, u.franchiseId, id))!).toMatchObject({ status: "WITHDRAWN", withdrawnReason: "The press conference it was about was undone." });
    const talk = await eventFor(`conversation:${id}`);
    expect(talk.status).toBe("INVALIDATED");
    expect(await db.metricChange.count({ where: { eventId: talk.id, voided: false } })).toBe(0);
  });
});
