/**
 * Front office meetings: reading the manager's own words, how a meeting
 * lands, when the owner or the GM calls one, how commitments are judged
 * against what's logged, and the whole life of a meeting in the database
 * (reply, commitment kept or broken, a bad meeting's private storyline,
 * expiry, withdrawal, undo, the configured AI), including that none of it
 * reaches the press.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import type { InteractionWorld } from "@/lib/engine/interactions/world";
import {
  __test,
  commitmentFrom,
  managerMeeting,
  meetingOutcome,
  planMeeting,
  readContext,
  readMeetingReply,
  resolveMeeting,
  type MeetingPlan,
  type MeetingPlanOptions,
  type MeetingResolveInput,
  type MeetingType,
} from "@/lib/engine/frontoffice/meetings";
import { evaluateMemory, type MemoryInput, type MemoryWorld } from "@/lib/engine/memory/evaluate";
import type { ArcEvent } from "@/lib/engine/storylines/types";
import type { AiConfig } from "@/lib/server/ai/config";
import type { AiProvider } from "@/lib/server/ai/provider";
import { advanceClock } from "@/lib/server/calendar/clock";
import { toArcEvent } from "@/lib/server/engine/events";
import { updateSettings } from "@/lib/server/franchise/manage";
import { getConversation, requestConversation } from "@/lib/server/clubhouse/service";
import {
  createMeeting,
  expireMeetings,
  frontOfficeStance,
  getMeeting,
  listMeetings,
  replyToMeeting,
  requestMeeting,
  startMeeting,
  undoMeeting,
  withdrawStaleMeetings,
} from "@/lib/server/frontoffice/service";
import { buildInteractionWorld } from "@/lib/server/interactions/world";
import { listMemory, settlePromise } from "@/lib/server/memory/service";
import { currentMetrics } from "@/lib/server/metrics/read";
import { recordExtension, recordTrade } from "@/lib/server/transactions/record";
import { ActionError } from "@/lib/server/universe/context";
import { addDays } from "@/lib/util/dates";
import { actionEvent } from "./helpers/arcs";
import { player } from "./helpers/detection";
import { results } from "./helpers/factories";
import { createTestDb } from "./helpers/test-db";
import { game, log, makeUniverse, run, type Universe } from "./helpers/universe";

// ---------------------------------------------------------------------------
// Pure

function world(over: Partial<InteractionWorld> = {}): InteractionWorld {
  return {
    seed: "seed",
    date: "2026-06-01",
    seasonId: "s2026",
    seasonYear: 2026,
    phase: "REGULAR_SEASON",
    startDate: "2026-03-26",
    tradeDeadline: "2026-07-31",
    regularSeasonEnd: "2026-09-27",
    seasonLength: 162,
    managerName: "Sam Ortiz",
    managerPersonality: "MOTIVATOR",
    team: { id: "BOS", name: "Boston Red Sox", short: "Red Sox", abbr: "BOS" },
    designation: "CONTENDER",
    ownerExpectation: "PLAYOFFS",
    ownerName: "Pat Rivera",
    ownerStyle: "DEMANDING",
    gmName: "Dana Cole",
    budgetLevel: "MEDIUM",
    record: { wins: 30, losses: 26, streak: 0 },
    players: new Map([
      ["p1", player("p1", { name: "Eli Stone", role: "STARTER", contractExpiresAfter: 2026 })],
      ["p2", player("p2", { name: "Max Webb", role: "BENCH", contractExpiresAfter: 2026 })],
    ]),
    teams: new Map(),
    journalists: [],
    games: results("WWWWL", { start: "2026-05-27" }),
    events: [],
    arcs: [],
    injuries: [],
    rumors: [],
    contradictions: [],
    playerMood: new Map(),
    relationships: [],
    org: { ownerConfidence: 55, fanSentiment: 55, mediaRelations: 50, chemistry: 55, pressure: 40, reputation: 50 },
    hotSeatLevel: 0,
    settings: { pressConferenceFrequency: 50, personalityIntensity: 50, mediaIntensity: 50, randomEventFrequency: 30, tradeRumorFrequency: 50, pressExpiryDays: 2 },
    ...over,
  };
}

const none: MeetingPlanOptions = { existing: new Set(), pendingParticipants: new Set(), requestedToday: false, lastCalled: null };
const org = (ownerConfidence: number) => ({ ...world().org, ownerConfidence });
const types = (w: InteractionWorld) => __test.situations(w).map((s) => s.type);
const sys = (type: string, date: string, dedupeKey: string, facts: ArcEvent["facts"]) => actionEvent({ type, date, dedupeKey, facts, origin: "SYSTEM", playerIds: typeof facts.playerId === "string" ? [facts.playerId] : [] });

describe("when the owner or the GM calls a meeting", () => {
  it("the owner sets expectations as tracking begins, with replies that can carry a commitment", () => {
    const w = world({ date: "2026-03-26", games: [], record: { wins: 0, losses: 0, streak: 0 } });
    const plan = planMeeting(w, none)!;
    expect(plan).toMatchObject({
      dedupeKey: "meet:SEASON_OUTLOOK:s2026",
      type: "SEASON_OUTLOOK",
      participant: "OWNER",
      title: "Pat Rivera wants to talk about the season",
      prompt: "This club should be playing in October. That's what I expect.",
      context: "Pat Rivera's expectation: Make the playoffs. The club's plan: Contender.",
      expiresOn: "2026-03-29",
      startedBy: "FRONT_OFFICE",
      sourceKey: null,
    });
    expect(plan.options.map((o) => [o.id, o.approach])).toEqual([
      ["a", "HONEST"],
      ["b", "ACCOUNTABLE"],
      ["c", "CONFIDENT"],
      ["d", "ASK_HELP"],
      ["e", "HUMBLE"],
    ]);
    expect(plan.options[0].text).toBe("We have a real team. I expect us to be in the race all year.");
    expect(plan.options[2]).toMatchObject({ text: "We'll be playing in October. You have my word.", commitment: { claim: "GUARANTEE_PLAYOFFS", dueDate: "2026-09-27" }, decision: null });
    // Starting mid-season: the record entering tracking is part of it.
    const mid = planMeeting(world({ games: [], record: { wins: 12, losses: 17, streak: -1 } }), none)!;
    expect(mid.prompt).toBe("We're 12-17. This club should be playing in October. That's what I expect.");
    expect(mid.context).toBe("Pat Rivera's expectation: Make the playoffs. The club's plan: Contender. The club is 12-17.");
    // Spring training counts too; once a few games are logged, it's too late.
    expect(planMeeting(world({ phase: "PRESEASON", date: "2026-03-01", games: [], record: { wins: 0, losses: 0, streak: 0 } }), none)?.type).toBe("SEASON_OUTLOOK");
    expect(types(world())).not.toContain("SEASON_OUTLOOK");
  });

  it("calls nobody in the offseason or the postseason, more than once a day, or a second time for the same thing", () => {
    const w = world({ date: "2026-03-26", games: [], record: { wins: 0, losses: 0, streak: 0 } });
    expect(planMeeting({ ...w, phase: "OFFSEASON" }, none)).toBeNull();
    expect(planMeeting({ ...w, phase: "POSTSEASON" }, none)).toBeNull();
    expect(planMeeting(w, { ...none, requestedToday: true })).toBeNull();
    expect(planMeeting(w, { ...none, existing: new Set(["meet:SEASON_OUTLOOK:s2026"]) })).toBeNull();
    // One meeting waiting per person.
    expect(planMeeting(w, { ...none, pendingParticipants: new Set(["OWNER"]) })).toBeNull();
  });

  it("a job in danger comes up at once, even right after another meeting, and again if it gets worse", () => {
    const w = world({ hotSeatLevel: 2, record: { wins: 20, losses: 35, streak: -4 }, org: org(22) });
    expect(types(w)).toEqual(expect.arrayContaining(["HOT_SEAT", "OWNER_CONCERN", "DIRECTION"]));
    const plan = planMeeting(w, { ...none, lastCalled: "2026-05-31" })!;
    expect(plan).toMatchObject({
      dedupeKey: "meet:HOT_SEAT:s2026:hs2",
      title: "Pat Rivera calls you in",
      prompt: "There's a lot of noise about this club, and I'm starting to share it. Convince me.",
      context: "The club is 20-35, with four straight losses. Owner confidence is down to 22/100.",
    });
    expect(plan.options.map((o) => o.approach)).toEqual(["ACCOUNTABLE", "CONFIDENT", "ASK_PATIENCE", "DEFLECT", "DEFIANT"]);
    // A month to get back over .500 is still possible (16 games of ground in about 26 games).
    expect(plan.options[1]).toMatchObject({ text: "Give me a month. We'll be over .500 by July 1.", commitment: { claim: "WINNING_RECORD", dueDate: "2026-07-01" } });
    // Everything else waits a week after the last meeting.
    expect(planMeeting(w, { ...none, lastCalled: "2026-05-31", pendingParticipants: new Set(["OWNER"]) })).toBeNull();
    const worse = planMeeting({ ...w, hotSeatLevel: 3, org: org(14) }, { ...none, existing: new Set([plan.dedupeKey]), lastCalled: "2026-05-31" })!;
    expect(worse.dedupeKey).toBe("meet:HOT_SEAT:s2026:hs3");
    expect(worse.prompt).toBe("I'll be direct. If this doesn't turn around soon, I'll have to make a change.");
  });

  it("the owner's concern follows the record, and the commitment offered is one the record can still keep", () => {
    const short = world({ record: { wins: 10, losses: 15, streak: -4 }, games: results("WLLLL", { start: "2026-05-27" }), org: org(40) });
    expect(planMeeting(short, { ...none, lastCalled: "2026-05-28" })).toBeNull(); // four days after the last meeting
    const plan = planMeeting(short, { ...none, lastCalled: "2026-05-25" })!;
    expect(plan).toMatchObject({ dedupeKey: "meet:OWNER_CONCERN:s2026:2026-06", prompt: "Four straight losses. I want to hear how you plan to stop this." });
    expect(plan.context).toBe("The club is 10-15, with four straight losses. Pat Rivera's expectation: Make the playoffs. Owner confidence: 40/100.");
    expect(plan.options.map((o) => o.approach)).toEqual(["ACCOUNTABLE", "HONEST", "CONFIDENT", "ASK_HELP", "DEFLECT", "DEFIANT"]);
    expect(plan.options[2].commitment).toEqual({ claim: "WINNING_RECORD", dueDate: "2026-07-01" });
    // Thirty games under: no promise of a winning record in a month.
    const buried = planMeeting(world({ record: { wins: 10, losses: 40, streak: -2 }, org: org(30) }), none)!;
    expect(buried.type).toBe("OWNER_CONCERN");
    expect(buried.options[2]).toMatchObject({ approach: "CONFIDENT", text: "This team is better than its record. It's going to turn.", commitment: null });
    // A winning club short of a championship owner's bar: the commitment is the playoffs.
    const winning = planMeeting(world({ ownerExpectation: "CHAMPIONSHIP", record: { wins: 32, losses: 28, streak: 1 }, org: org(45) }), none)!;
    expect(winning.options[2]).toMatchObject({ text: "We'll get this right. This club is going to make the playoffs.", commitment: { claim: "GUARANTEE_PLAYOFFS", dueDate: "2026-09-27" } });
    expect(types(world({ record: { wins: 10, losses: 15, streak: 0 }, org: org(60) }))).not.toContain("OWNER_CONCERN"); // the owner isn't worried yet
  });

  it("the GM wants a deadline plan in the last twelve days before the deadline", () => {
    const w = world({ date: "2026-07-21", record: { wins: 50, losses: 45, streak: 1 } });
    const plan = planMeeting(w, { ...none, pendingParticipants: new Set(["OWNER"]) })!;
    expect(plan).toMatchObject({
      dedupeKey: "meet:DEADLINE_PLAN:s2026",
      participant: "GM",
      title: "Dana Cole wants the deadline plan",
      prompt: "The deadline is July 31. Are we buying, selling or standing pat?",
      context: "The club is 50-45. The trade deadline is July 31.",
    });
    expect(plan.options.map((o) => [o.decision?.value, o.commitment?.claim ?? null, o.commitment?.dueDate ?? null])).toEqual([
      ["BUY", "BUY_AT_DEADLINE", "2026-07-31"],
      ["SELL", "SELL_AT_DEADLINE", "2026-07-31"],
      ["STAND_PAT", "STAND_PAT", "2026-07-31"],
      ["LISTEN", null, null],
    ]);
    expect(planMeeting(w, { ...none, pendingParticipants: new Set(["GM"]) })).toBeNull();
    expect(types({ ...w, date: "2026-07-18" })).not.toContain("DEADLINE_PLAN");
    expect(types({ ...w, date: "2026-08-01" })).toEqual([]);
  });

  it("the GM asks about a contract year for a key player, or one playing well", () => {
    const year = (pid: string, trend = "NEUTRAL") => sys("CONTRACT_YEAR", "2026-05-10", `contractyear:s2026:${pid}`, { playerId: pid, trend });
    const base = world({ events: [year("p1"), year("p2")] });
    const sits = __test.situations(base).filter((s) => s.type === "EXTENSION");
    expect(sits).toHaveLength(1); // the bench player isn't a priority
    expect(sits[0]).toMatchObject({ anchor: "s2026:p1", subjectPlayerId: "p1", sourceKey: "contractyear:s2026:p1", context: "Eli Stone (Everyday starter) is in the final year of a contract." });
    const hot = __test.situations(world({ events: [year("p2"), sys("PLAYER_HOT", "2026-05-25", "hot:p2", { playerId: "p2" })] })).find((s) => s.type === "EXTENSION")!;
    expect(hot).toMatchObject({ subjectPlayerId: "p2", context: "Max Webb (Bench) is in the final year of a contract and has been playing well." });
    expect(__test.situations(world({ events: [year("p2", "UP")] })).some((s) => s.type === "EXTENSION")).toBe(true);
    // Already extended, signed beyond this season, or gone: nothing to ask.
    expect(types(world({ events: [year("p1"), actionEvent({ type: "CONTRACT_EXTENDED", date: "2026-05-20", dedupeKey: "txn:1", facts: { playerId: "p1" } })] }))).not.toContain("EXTENSION");
    const signed = world({ events: [year("p1")] });
    signed.players.set("p1", player("p1", { name: "Eli Stone", contractExpiresAfter: 2028 }));
    expect(types(signed)).not.toContain("EXTENSION");
    const gone = world({ events: [year("p1")] });
    gone.players.delete("p1");
    expect(types(gone)).not.toContain("EXTENSION");
  });

  it("everyday matters come up some days and not others, never within a week of the last meeting", () => {
    const w = world({ events: [sys("CONTRACT_YEAR", "2026-05-10", "contractyear:s2026:p1", { playerId: "p1", trend: "NEUTRAL" })] });
    const days = Array.from({ length: 50 }, (_, i) => addDays("2026-06-01", i));
    const plans = days.map((d) => planMeeting({ ...w, date: d }, none));
    const asked = plans.filter((p): p is MeetingPlan => p !== null);
    expect(asked.length).toBeGreaterThan(6);
    expect(asked.length).toBeLessThan(35);
    expect(asked.every((p) => p.type === "EXTENSION" || p.type === "BUDGET" || p.type === "DEADLINE_PLAN")).toBe(true);
    expect(days.map((d) => planMeeting({ ...w, date: d }, { ...none, lastCalled: addDays(d, -6) })).filter((p) => p && p.type === "EXTENSION")).toHaveLength(0);
  });

  it("money talks, a push or a change of course, and praise after a winning streak", () => {
    const spend = __test.situations(world({ ownerStyle: "WIN_AT_ALL_COSTS", date: "2026-07-15", record: { wins: 48, losses: 40, streak: 2 } })).find((s) => s.type === "BUDGET")!;
    expect(spend).toMatchObject({ variant: "SPEND", context: "The club is 48-40. The trade deadline is July 31. The budget is set to medium." });
    const cut = __test.situations(world({ ownerStyle: "FRUGAL", record: { wins: 40, losses: 50, streak: 0 } })).find((s) => s.type === "BUDGET")!;
    expect(cut).toMatchObject({ variant: "CUT", context: "The club is 40-50. The budget is set to medium, and Pat Rivera watches every dollar." });
    expect(__test.situations(world({ designation: "REBUILD", record: { wins: 26, losses: 19, streak: 0 } })).find((s) => s.type === "DIRECTION")).toMatchObject({ variant: "PUSH", anchor: "s2026:PUSH" });
    expect(__test.situations(world({ record: { wins: 20, losses: 30, streak: 0 } })).find((s) => s.type === "DIRECTION")).toMatchObject({ variant: "RETOOL" });

    const streak = sys("WIN_STREAK", "2026-05-31", "ws:s2026:a:7", { length: 7 });
    const praise = world({ events: [streak], record: { wins: 35, losses: 24, streak: 7 } });
    expect(__test.situations(praise).find((s) => s.type === "OWNER_PRAISE")).toMatchObject({ sourceKey: "ws:s2026:a:7", context: "The club is 35-24, with seven straight wins." });
    // Praise isn't urgent: it comes up on some days, depending on the universe's seed.
    const plans = Array.from({ length: 30 }, (_, i) => planMeeting({ ...praise, seed: `seed-${i}` }, none)).filter((p): p is MeetingPlan => p !== null);
    expect(plans.length).toBeGreaterThan(2);
    expect(plans.length).toBeLessThan(25);
    expect(plans[0]).toMatchObject({ type: "OWNER_PRAISE", title: "Pat Rivera is pleased", prompt: "Seven straight wins. I like what I'm seeing." });
  });

  it("the manager can ask for a meeting, within what makes sense", () => {
    const w = world();
    const state = managerMeeting(w, "STATE_OF_TEAM", null, "m:2026-06-01") as MeetingPlan;
    expect(state).toMatchObject({ dedupeKey: "meet:STATE_OF_TEAM:m:2026-06-01", startedBy: "MANAGER", participant: "OWNER", title: "A meeting with Pat Rivera" });
    expect(state.context).toBe("The club is 30-26. Pat Rivera's expectation: Make the playoffs. Owner confidence: 55/100.");
    const ext = managerMeeting(w, "EXTENSION", "p1", "m:2026-06-01") as MeetingPlan;
    expect(ext).toMatchObject({ dedupeKey: "meet:EXTENSION:m:2026-06-01:p1", subjectPlayerId: "p1", title: "Eli Stone's contract, with Dana Cole", prompt: "Eli Stone is in the last year of the deal. Do we try to get an extension done now?" });
    expect(ext.options.map((o) => [o.decision?.value, o.text])).toEqual([
      ["EXTEND", "Get it done. We want Stone here long-term."],
      ["WAIT", "Let's wait until after the season and see where things stand."],
      ["SHOP", "See what the market says for Stone before the deadline."],
      ["LET_WALK", "We won't be able to keep Stone. Let's plan for life after."],
    ]);
    expect(ext.options[0].commitment).toEqual({ claim: "EXTEND_PLAYER", dueDate: "2026-09-27" });
    expect(managerMeeting(w, "DEADLINE_PLAN", null, "m")).toMatchObject({ participant: "GM", title: "Deadline plans, with Dana Cole" });
    expect(managerMeeting({ ...w, date: "2026-08-02" }, "DEADLINE_PLAN", null, "m")).toEqual({ error: "The trade deadline has passed." });
    expect(managerMeeting({ ...w, phase: "PRESEASON", date: "2026-03-01" }, "DEADLINE_PLAN", null, "m")).toEqual({ error: "Deadline plans wait until the season is underway." });
    expect(managerMeeting(w, "EXTENSION", null, "m")).toEqual({ error: "Pick the player to talk about." });
    expect(managerMeeting(w, "EXTENSION", "nobody", "m")).toEqual({ error: "That player isn't in your organization." });
    expect(managerMeeting(w, "OWNER_CONCERN" as MeetingType, null, "m")).toEqual({ error: "That isn't a meeting you can ask for." });
    // After the deadline, an extension talk can't offer to shop the player.
    expect((managerMeeting({ ...w, date: "2026-08-02" }, "EXTENSION", "p1", "m") as MeetingPlan).options.map((o) => o.decision?.value)).toEqual(["EXTEND", "WAIT", "LET_WALK"]);
  });
});

describe("reading the manager's own words", () => {
  const ctx = (type: MeetingType, over: Partial<InteractionWorld> = {}) => readContext(world(over), type);
  const read = (text: string, type: MeetingType = "STATE_OF_TEAM", over: Partial<InteractionWorld> = {}) => readMeetingReply(text, ctx(type, over));

  it("reads the tone, and an answer with no clear tone as straight talk", () => {
    expect(read("That's on me, and I'll fix it.").approach).toBe("ACCOUNTABLE");
    expect(read("With all due respect, let me do my job.").approach).toBe("DEFIANT");
    expect(read("We've had bad luck all month.").approach).toBe("DEFLECT");
    expect(read("The players deserve all the credit.").approach).toBe("HUMBLE");
    expect(read("The young players need time. Be patient.").approach).toBe("ASK_PATIENCE");
    expect(read("We need a reliever, badly.").approach).toBe("ASK_HELP");
    expect(read("Trust me, we'll turn this around.").approach).toBe("CONFIDENT");
    expect(read("That's your call.").approach).toBe("DEFER");
    expect(read("We have work to do.").approach).toBe("HONEST");
    // Negation is read; "no doubt" isn't negation.
    expect(read("There's no doubt we'll win this division.").approach).toBe("CONFIDENT");
    expect(read("It's not on me.").approach).toBe("HONEST");
    expect(read("It’s not on me.").approach).toBe("HONEST");
  });

  it("reads the decision a meeting is about, and only that kind", () => {
    const d = (text: string, type: MeetingType) => read(text, type).decision?.value ?? null;
    expect(d("We're buying. Go get me an arm.", "DEADLINE_PLAN")).toBe("BUY");
    expect(d("We're not selling, we're buying.", "DEADLINE_PLAN")).toBe("BUY");
    expect(d("Sell. Get what you can for the veterans.", "DEADLINE_PLAN")).toBe("SELL");
    expect(d("Stand pat. I like this group.", "DEADLINE_PLAN")).toBe("STAND_PAT");
    expect(d("No trades. Keep this group together.", "DEADLINE_PLAN")).toBe("STAND_PAT");
    expect(d("Listen on everyone, but don't force anything.", "DEADLINE_PLAN")).toBe("LISTEN");
    expect(d("I need more payroll to compete.", "BUDGET")).toBe("ADD");
    expect(d("Cut payroll if you have to.", "BUDGET")).toBe("CUT");
    expect(d("I'm comfortable with where payroll is.", "BUDGET")).toBe("HOLD");
    expect(d("Lock them up long-term.", "EXTENSION")).toBe("EXTEND");
    expect(d("Let's wait until the offseason.", "EXTENSION")).toBe("WAIT");
    expect(d("We can't afford to keep them. Let them walk.", "EXTENSION")).toBe("LET_WALK");
    expect(d("See what they would bring in a trade.", "EXTENSION")).toBe("SHOP");
    expect(d("Don't extend yet; wait until the winter.", "EXTENSION")).toBe("WAIT");
    expect(d("Tear it down and rebuild.", "DIRECTION")).toBe("REBUILD");
    expect(d("We push. All in.", "DIRECTION")).toBe("COMPETE");
    expect(d("Stay the course.", "DIRECTION")).toBe("STAY");
    expect(d("Retool on the fly.", "DIRECTION")).toBe("RETOOL");
    expect(d("We're buying.", "OWNER_CONCERN")).toBeNull();
  });

  it("finds the commitment in the words, and which ones the logged data can check", () => {
    const c = (text: string, type: MeetingType = "OWNER_CONCERN", over: Partial<InteractionWorld> = {}) => read(text, type, over).commitment;
    expect(c("We're buying.", "DEADLINE_PLAN")).toEqual({ claim: "BUY_AT_DEADLINE", dueDate: "2026-07-31" });
    // After the deadline the plan is still read, but it can't be a deadline commitment.
    expect(read("We're buying.", "DEADLINE_PLAN", { date: "2026-08-02" })).toMatchObject({ decision: { value: "BUY" }, commitment: null });
    expect(c("Get it done.", "EXTENSION")).toEqual({ claim: "EXTEND_PLAYER", dueDate: "2026-09-27" });
    expect(c("Get it done.", "EXTENSION", { phase: "OFFSEASON", date: "2026-11-10" })).toEqual({ claim: "EXTEND_PLAYER", dueDate: "2027-01-09" });
    expect(c("We'll be over .500 in a month.")).toEqual({ claim: "WINNING_RECORD", dueDate: "2026-07-01" });
    expect(c("We’ll be over .500 by the end of the season.")).toEqual({ claim: "WINNING_RECORD", dueDate: "2026-09-27" });
    expect(c("We will make the playoffs.")).toEqual({ claim: "GUARANTEE_PLAYOFFS", dueDate: "2026-09-27" });
    expect(c("We won't make the playoffs this year, and that's fine.")).toBeNull();
    expect(c("I promise I'll get the clubhouse right.")).toEqual({ claim: "OTHER", dueDate: "2026-07-01" });
    expect(read("We'll move salary before the deadline.", "BUDGET")).toMatchObject({ decision: { value: "CUT" }, commitment: { claim: "SELL_AT_DEADLINE", dueDate: "2026-07-31" } });
    expect(c("We'll be buyers at the deadline.", "STATE_OF_TEAM")).toEqual({ claim: "BUY_AT_DEADLINE", dueDate: "2026-07-31" });
    // In spring training, a winning record means the season's.
    expect(c("We'll have a winning record.", "SEASON_OUTLOOK", { phase: "PRESEASON", date: "2026-03-01" })).toEqual({ claim: "WINNING_RECORD", dueDate: "2026-09-27" });
    expect(commitmentFrom("We have work to do.", ctx("STATE_OF_TEAM"), null)).toBeNull();
  });
});

describe("how a meeting lands", () => {
  const base: MeetingResolveInput = {
    key: "meet:test",
    seed: "seed",
    type: "HOT_SEAT",
    variant: null,
    approach: "DEFIANT",
    decision: null,
    commitment: null,
    ownerName: "Pat Rivera",
    gmName: "Dana Cole",
    ownerStyle: "DEMANDING",
    ownerConfidence: 20,
    budgetLevel: "MEDIUM",
    record: { wins: 20, losses: 35 },
    designation: "CONTENDER",
    subject: null,
    subjectHot: false,
  };
  const by = (r: ReturnType<typeof resolveMeeting>, slot: string) => r.effects.find((e) => e.slot === slot);

  it("pushing back on the owner with the job on the line goes badly, and costs more than usual", () => {
    const r = resolveMeeting(base);
    expect(r.outcome).toBe("NEGATIVE");
    expect(by(r, "owner")).toMatchObject({ metric: "OWNER_CONFIDENCE", delta: -7.5, reason: "Pat Rivera didn't like what the manager said.", halfLifeDays: 45, playerId: null });
    expect(by(r, "defiant")).toMatchObject({ delta: -2, reason: "Pushed back on Pat Rivera." });
    expect(["Watch yourself. I sign the checks.", "I don't appreciate that tone."]).toContain(r.response);
    expect(resolveMeeting(base)).toEqual(r); // deterministic
  });

  it("credit to the players lands with a pleased owner; a commitment is remembered and the owner says so", () => {
    const praise = resolveMeeting({ ...base, type: "OWNER_PRAISE", approach: "HUMBLE", ownerStyle: "PATIENT", ownerConfidence: 70, record: { wins: 40, losses: 25 } });
    expect(praise.outcome).toBe("POSITIVE");
    expect(praise.effects).toEqual([expect.objectContaining({ slot: "owner", delta: 2, reason: "A good meeting with Pat Rivera." })]);
    const outlook = resolveMeeting({ ...base, type: "SEASON_OUTLOOK", approach: "CONFIDENT", ownerStyle: "WIN_AT_ALL_COSTS", ownerConfidence: 55, record: { wins: 0, losses: 0 }, commitment: { claim: "GUARANTEE_PLAYOFFS", dueDate: "2026-09-27" } });
    expect(outlook.outcome).toBe("POSITIVE");
    expect(by(outlook, "owner")!.delta).toBe(4);
    expect(by(outlook, "commit")).toMatchObject({ delta: 2, reason: "The manager gave Pat Rivera a commitment: a playoff berth.", halfLifeDays: 21 });
    expect(outlook.response.endsWith(" I'll hold you to that.")).toBe(true);
  });

  it("a frugal owner turns down a request for more payroll; a win-at-all-costs owner with a contender finds the money", () => {
    const no = resolveMeeting({ ...base, type: "BUDGET", variant: "ASK", approach: "ASK_HELP", ownerStyle: "FRUGAL", ownerConfidence: 50, record: { wins: 30, losses: 28 }, decision: { topic: "BUDGET", value: "ADD" } });
    expect(no).toMatchObject({ outcome: "NEGATIVE", decisionResult: "DECLINED", response: "No. Not this year. Win with what you have." });
    const yes = resolveMeeting({
      ...base,
      type: "BUDGET",
      variant: "SPEND",
      approach: "ASK_HELP",
      ownerStyle: "WIN_AT_ALL_COSTS",
      ownerConfidence: 70,
      budgetLevel: "HIGH",
      record: { wins: 40, losses: 25 },
      decision: { topic: "BUDGET", value: "ADD" },
      commitment: { claim: "BUY_AT_DEADLINE", dueDate: "2026-07-31" },
    });
    expect(yes).toMatchObject({ outcome: "POSITIVE", decisionResult: "APPROVED", response: "Fine. I'll find the money. Make it count." });
    expect(by(yes, "commit")!.reason).toBe("The manager gave Pat Rivera a commitment: buying at the deadline.");
  });

  it("the GM weighs the plan against where the club stands, and the owner hears it", () => {
    const buy = resolveMeeting({ ...base, type: "DEADLINE_PLAN", approach: "CONFIDENT", ownerStyle: "WIN_AT_ALL_COSTS", ownerConfidence: 50, record: { wins: 40, losses: 25 }, decision: { topic: "DEADLINE", value: "BUY" } });
    expect(buy.outcome).toBe("POSITIVE");
    expect(by(buy, "owner")).toMatchObject({ delta: 3, reason: "Pat Rivera heard the plan to buy at the deadline.", halfLifeDays: 30 });
    expect(by(buy, "gm")).toMatchObject({ delta: 1, reason: "Dana Cole backs the plan." });
    expect(buy.response).toBe("On it. I'll start making calls.");
    const tear = resolveMeeting({ ...base, type: "DIRECTION", approach: "DEFIANT", ownerStyle: "WIN_AT_ALL_COSTS", ownerConfidence: 50, record: { wins: 40, losses: 25 }, decision: { topic: "DIRECTION", value: "REBUILD" } });
    expect(tear.outcome).toBe("NEGATIVE");
    expect(by(tear, "owner")!.delta).toBeLessThan(-3);
    expect(by(tear, "gm")).toMatchObject({ delta: -1.5, reason: "Dana Cole has doubts about the plan." });
    // A GM meeting with nothing decided changes nothing for the owner beyond the GM's impression.
    const talk = resolveMeeting({ ...base, type: "DIRECTION", approach: "HONEST", ownerConfidence: 50, record: { wins: 30, losses: 30 } });
    expect(talk.effects.every((e) => e.slot === "gm")).toBe(true);
  });

  it("thresholds: 2 or more is a good meeting, -0.5 or less a bad one", () => {
    expect([meetingOutcome(2), meetingOutcome(1.99), meetingOutcome(-0.49), meetingOutcome(-0.5)]).toEqual(["POSITIVE", "NEUTRAL", "NEUTRAL", "NEGATIVE"]);
  });
});

describe("judging commitments made to the front office", () => {
  const mw = (over: Partial<MemoryWorld> = {}): MemoryWorld => ({
    seasonId: "s2026",
    asOfDate: "2026-07-28",
    userTeamId: "BOS",
    statTracking: "NOTABLE",
    tradeDeadline: "2026-07-31",
    games: [],
    roleChanges: [],
    moves: [],
    playerNames: new Map([
      ["p1", "Eli Stone"],
      ["p2", "Kai Ferro"],
    ]),
    managerName: "Sam Ortiz",
    postseasonResult: null,
    seasonCompletedDate: null,
    prior: { wins: 0, losses: 0 },
    ...over,
  });
  const fact = (claim: string, over: Partial<MemoryInput> = {}): MemoryInput => ({
    id: "m1",
    date: "2026-07-20",
    kind: "PROMISE",
    claim,
    subjectPlayerId: null,
    text: "We're buying.",
    dueDate: "2026-07-31",
    sourceType: "MEETING",
    userResolution: null,
    userResolvedDate: null,
    at: 1000,
    ...over,
  });
  const judge = (m: MemoryInput, w: MemoryWorld) => evaluateMemory([m], w);
  const tradeIn = { date: "2026-07-25", kind: "TRADE_IN", playerId: "p2", transactionId: "t1", at: 2000 };
  const tradeAway = { date: "2026-07-25", kind: "TRADE_AWAY", playerId: "p1", transactionId: "t2", at: 2000 };

  it("buying is kept by a logged trade that adds a player, privately, as a commitment to the front office", () => {
    const r = judge(fact("BUY_AT_DEADLINE"), mw({ moves: [tradeIn] }));
    expect(r.verdicts[0]).toEqual({ id: "m1", status: "KEPT", resolvedDate: "2026-07-25", note: "On Saturday, July 25, 2026, the club traded for Kai Ferro." });
    expect(r.events).toHaveLength(1);
    expect(r.events[0]).toMatchObject({ type: "PROMISE_KEPT", dedupeKey: "promise:m1:kept", facts: { audience: "FRONT_OFFICE", public: false, by: "AUTO" }, display: { private: true } });
  });

  it("buying with no such trade is open until the deadline and broken the day after", () => {
    expect(judge(fact("BUY_AT_DEADLINE"), mw({ moves: [tradeAway] })).verdicts[0].status).toBe("OPEN");
    // A trade logged the same day but before the commitment doesn't count.
    expect(judge(fact("BUY_AT_DEADLINE"), mw({ asOfDate: "2026-08-02", moves: [{ ...tradeIn, date: "2026-07-20", at: 500 }] })).verdicts[0]).toMatchObject({ status: "BROKEN", resolvedDate: "2026-08-01", note: "The deadline passed without a trade that added a player." });
    expect(judge(fact("BUY_AT_DEADLINE"), mw({ asOfDate: "2026-08-02", moves: [{ ...tradeIn, date: "2026-07-20", at: 1500 }] })).verdicts[0].status).toBe("KEPT");
  });

  it("selling is kept by moving a player out; standing pat is broken by any trade and kept once the deadline passes quietly", () => {
    expect(judge(fact("SELL_AT_DEADLINE"), mw({ moves: [tradeAway] })).verdicts[0]).toMatchObject({ status: "KEPT", note: "On Saturday, July 25, 2026, the club traded away Eli Stone." });
    expect(judge(fact("SELL_AT_DEADLINE"), mw({ asOfDate: "2026-08-03", moves: [tradeIn] })).verdicts[0].status).toBe("BROKEN");
    const pat = judge(fact("STAND_PAT"), mw({ moves: [tradeIn] }));
    expect(pat.verdicts[0]).toMatchObject({ status: "BROKEN", resolvedDate: "2026-07-25", note: "On Saturday, July 25, 2026, the club made a trade." });
    expect(pat.events[0]).toMatchObject({ type: "PROMISE_BROKEN", facts: { audience: "FRONT_OFFICE" } });
    expect(judge(fact("STAND_PAT"), mw()).verdicts[0].status).toBe("OPEN");
    expect(judge(fact("STAND_PAT"), mw({ asOfDate: "2026-08-01" })).verdicts[0]).toMatchObject({ status: "KEPT", resolvedDate: "2026-08-01", note: "The deadline passed without a trade." });
    // A deadline commitment made after the deadline can't be settled by trades.
    expect(judge(fact("BUY_AT_DEADLINE", { date: "2026-08-02" }), mw({ asOfDate: "2026-08-05" })).verdicts[0].status).toBe("EXPIRED");
  });

  it("a winning record is judged on the logged record at the due date, counting the record entering tracking", () => {
    const m = fact("WINNING_RECORD", { date: "2026-04-28", dueDate: "2026-05-28" });
    const prior = { wins: 12, losses: 17 };
    const sixWins = results("WWWWWW", { start: "2026-04-29" });
    expect(judge(m, mw({ prior, games: sixWins, asOfDate: "2026-05-28" })).verdicts[0].status).toBe("OPEN"); // judged the day after
    const kept = judge(m, mw({ prior, games: [...sixWins, ...results("L", { start: "2026-05-29" })], asOfDate: "2026-05-30" }));
    expect(kept.verdicts[0]).toEqual({ id: "m1", status: "KEPT", resolvedDate: "2026-05-28", note: "On Thursday, May 28, 2026, the logged record was 18-17." });
    expect(judge(m, mw({ prior, games: results("WWWWWL", { start: "2026-04-29" }), asOfDate: "2026-05-29" })).verdicts[0]).toMatchObject({ status: "BROKEN", note: "On Thursday, May 28, 2026, the logged record was 17-18." });
  });

  it("the playoffs are judged on the season's result; an extension on a logged extension, a trade or a release", () => {
    const po = fact("GUARANTEE_PLAYOFFS", { dueDate: "2026-09-27" });
    expect(judge(po, mw({ asOfDate: "2026-10-01" })).verdicts[0].status).toBe("OPEN");
    expect(judge(po, mw({ asOfDate: "2026-10-01", postseasonResult: "MISSED", seasonCompletedDate: "2026-09-28" })).verdicts[0]).toMatchObject({ status: "BROKEN", resolvedDate: "2026-09-28" });
    expect(judge(po, mw({ asOfDate: "2026-10-20", postseasonResult: "WILD_CARD", seasonCompletedDate: "2026-10-03" })).verdicts[0]).toMatchObject({ status: "KEPT", note: "The club reached the postseason." });

    const ext = fact("EXTEND_PLAYER", { subjectPlayerId: "p1", dueDate: "2026-09-27" });
    expect(judge(ext, mw({ moves: [{ date: "2026-07-22", kind: "EXTENDED", playerId: "p1", at: 2000 }] })).verdicts[0]).toMatchObject({ status: "KEPT", note: "Eli Stone signed an extension on Wednesday, July 22, 2026." });
    expect(judge(ext, mw({ moves: [tradeAway] })).verdicts[0]).toMatchObject({ status: "BROKEN", note: "Eli Stone was traded on Saturday, July 25, 2026." });
    expect(judge(ext, mw({ asOfDate: "2026-09-28" })).verdicts[0]).toMatchObject({ status: "EXPIRED", resolvedDate: "2026-09-27" });
    // Your own verdict wins over the engine's.
    expect(judge(fact("BUY_AT_DEADLINE", { userResolution: "BROKEN", userResolvedDate: "2026-07-26" }), mw({ moves: [tradeIn] })).verdicts[0]).toMatchObject({ status: "BROKEN", note: "Marked by you." });
  });
});

// ---------------------------------------------------------------------------
// In the database

describe("in the database", () => {
  let db: PrismaClient;
  let cleanup: () => Promise<void>;

  beforeEach(async () => {
    ({ db, cleanup } = await createTestDb());
  });

  afterEach(async () => {
    await cleanup();
  });

  const fakeCfg: AiConfig = { provider: "anthropic", model: "fake-model", effort: "low", maxJobs: 1, configured: true, reason: null, credentialSource: "ANTHROPIC_API_KEY" };
  const offCfg: AiConfig = { ...fakeCfg, provider: "none", configured: false, reason: "off", credentialSource: null };
  /** Starting mid-season, a week before the deadline, with a contender's record. */
  const DEADLINE_WEEK = { currentDate: "2026-07-24", priorWins: 55, priorLosses: 45 };

  async function rejects(p: Promise<unknown>, pattern: RegExp) {
    await expect(p).rejects.toBeInstanceOf(ActionError);
    await expect(p).rejects.toThrow(pattern);
  }

  async function today(u: Universe): Promise<string> {
    return (await db.franchise.findUniqueOrThrow({ where: { id: u.franchiseId } })).currentDate;
  }

  async function eventFor(u: Universe, dedupeKey: string) {
    return db.narrativeEvent.findFirstOrThrow({ where: { franchiseId: u.franchiseId, dedupeKey }, orderBy: { createdAt: "desc" } });
  }

  async function names(u: Universe) {
    return db.frontOffice.findUniqueOrThrow({ where: { franchiseId: u.franchiseId } });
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

  /** A hitter in the last year of a contract, in a key role. */
  async function contractYear(u: Universe, i = 0) {
    const h = u.hitters[i];
    await db.player.update({ where: { id: h.id }, data: { role: "STARTER", contractExpiresAfter: 2026 } });
    return h;
  }

  it("the owner calls the manager in as tracking begins, and a commitment is remembered, privately", async () => {
    const u = await makeUniverse(db);
    const fo = await names(u);
    const day0 = await today(u);
    const season = await db.season.findUniqueOrThrow({ where: { id: u.seasonId } });
    const id = (await requestMeeting(db, u.franchiseId))!;
    expect(id).not.toBeNull();
    const m = (await getMeeting(db, u.franchiseId, id))!;
    expect(m).toMatchObject({ type: "SEASON_OUTLOOK", typeLabel: "Expectations for the season", participant: "OWNER", participantName: fo.ownerName, startedBy: "FRONT_OFFICE", status: "PENDING", expiresOn: addDays(day0, 3), title: `${fo.ownerName} wants to talk about the season`, reply: null });
    // One a day.
    expect(await requestMeeting(db, u.franchiseId)).toBeNull();

    const option = m.options.find((o) => o.commitment?.claim === "GUARANTEE_PLAYOFFS")!;
    expect(option.commitment!.dueDate).toBe(season.regularSeasonEnd);
    const r = await replyToMeeting(db, u.franchiseId, id, { optionId: option.id }, { cfg: offCfg });
    expect(r).toMatchObject({ source: "OPTION", approach: "CONFIDENT", approachLabel: "Confident", decision: null, commitment: { claim: "GUARANTEE_PLAYOFFS", claimLabel: "Guaranteed the playoffs", checkable: true, dueDate: season.regularSeasonEnd } });
    expect(r.effects.find((e) => e.slot === "commit")).toMatchObject({ metric: "OWNER_CONFIDENCE", delta: 2 });
    await rejects(replyToMeeting(db, u.franchiseId, id, { optionId: "a" }, { cfg: offCfg }), /already had this meeting/);

    const memory = await db.memoryFact.findFirstOrThrow({ where: { franchiseId: u.franchiseId, sourceType: "MEETING" } });
    expect(memory).toMatchObject({ kind: "PROMISE", claim: "GUARANTEE_PLAYOFFS", text: option.text, subjectPlayerId: null, sourceId: id, dueDate: season.regularSeasonEnd, status: "OPEN", importance: 3 });
    expect((await listMemory(db, u.franchiseId))[0]).toMatchObject({ sourceLabel: "Front office meeting", claimLabel: "Guaranteed the playoffs", canSettle: true });

    await run(db, u);
    const held = await eventFor(u, `meeting:${id}`);
    const made = await eventFor(u, `promise:meeting:${id}`);
    expect([held.status, made.status]).toEqual(["ACTIVE", "ACTIVE"]);
    const heldEvent = toArcEvent(held);
    expect(heldEvent.facts).toMatchObject({ meetingId: id, participant: "OWNER", type: "SEASON_OUTLOOK", approach: "CONFIDENT", outcome: r.outcome, commitment: "GUARANTEE_PLAYOFFS", playerId: null });
    expect(heldEvent.display).toMatchObject({ private: true, topic: "the season ahead", participantName: fo.ownerName });
    // The meeting's effects are applied as stored.
    const applied = await db.metricChange.findMany({ where: { franchiseId: u.franchiseId, eventId: held.id, voided: false } });
    expect(applied.map((x) => x.dedupeKey).sort()).toEqual(r.effects.map((e) => `evt:${held.id}:${e.slot}`).sort());
    // Private: no article, no post.
    expect(await db.article.count({ where: { franchiseId: u.franchiseId, eventId: { in: [held.id, made.id] } } })).toBe(0);
    expect(await db.socialPost.count({ where: { franchiseId: u.franchiseId, eventId: { in: [held.id, made.id] } } })).toBe(0);
    // The commitment is a private storyline addressed to the owner, in the manager's exact words.
    const arc = await db.storyline.findFirstOrThrow({ where: { franchiseId: u.franchiseId, type: "PROMISE" } });
    expect(arc.title).toBe(`A Commitment to ${fo.ownerName}`);
    expect(arc.description).toBe(`Jordan Hale committed to ${fo.ownerName}: "${option.text}"`);
    expect(JSON.parse(arc.state)).toMatchObject({ private: true });

    const view = (await getMeeting(db, u.franchiseId, id))!;
    expect(view.status).toBe("COMPLETED");
    expect(view.reply).toMatchObject({ optionId: option.id, text: option.text, freeText: false, approach: "CONFIDENT", outcome: r.outcome, response: r.response, commitment: { memoryId: memory.id } });
    expect(await listMeetings(db, u.franchiseId, { status: ["COMPLETED"], participant: "OWNER" })).toHaveLength(1);
  });

  it("a deadline plan told to the GM, in the manager's own words, is kept by a logged trade", async () => {
    const u = await makeUniverse(db, DEADLINE_WEEK);
    const fo = await names(u);
    const id = await startMeeting(db, u.franchiseId, { type: "DEADLINE_PLAN" });
    const m = (await getMeeting(db, u.franchiseId, id))!;
    expect(m).toMatchObject({ participant: "GM", participantName: fo.gmName, startedBy: "MANAGER", title: `Deadline plans, with ${fo.gmName}`, prompt: "The deadline is July 31. What are you thinking?", context: "The club is 55-45. The trade deadline is July 31." });

    const r = await replyToMeeting(db, u.franchiseId, id, { text: "  We're buying. Go get me a starting pitcher.  " }, { cfg: offCfg });
    expect(r).toMatchObject({ source: "RULES", approach: "HONEST", decision: { value: "BUY", label: "Buy" }, commitment: { claim: "BUY_AT_DEADLINE", dueDate: "2026-07-31", checkable: true } });
    // A contender buying: the GM is on board.
    expect(r.outcome).toBe("POSITIVE");
    expect(r.response).toBe("On it. I'll start making calls.");
    expect(r.effects.find((e) => e.slot === "gm")).toMatchObject({ delta: 1, reason: `${fo.gmName} backs the plan.` });
    // The manager's words are kept exactly as typed (only the surrounding whitespace is trimmed).
    expect((await db.ownerMeeting.findUniqueOrThrow({ where: { id } })).replyText).toBe("We're buying. Go get me a starting pitcher.");
    const fact = await db.memoryFact.findFirstOrThrow({ where: { franchiseId: u.franchiseId, sourceType: "MEETING" } });
    expect(fact.text).toBe("We're buying. Go get me a starting pitcher.");
    expect((await frontOfficeStance(db, u.franchiseId, u.seasonId, await today(u))).deadline).toBe("BUY");

    await recordTrade(db, u.franchiseId, { counterpartyTeamId: u.teams.SEA, acquired: [{ newPlayer: { firstName: "Kai", lastName: "Ferro", position: "SP", role: "ROTATION" } }] });
    await run(db, u);
    const judged = await db.memoryFact.findUniqueOrThrow({ where: { id: fact.id } });
    expect(judged.status).toBe("KEPT");
    expect(judged.verdictNote).toContain("the club traded for Kai Ferro");
    const kept = await eventFor(u, `promise:${fact.id}:kept`);
    expect(toArcEvent(kept).facts).toMatchObject({ audience: "FRONT_OFFICE", public: false });
    const change = await db.metricChange.findFirstOrThrow({ where: { franchiseId: u.franchiseId, eventId: kept.id, voided: false } });
    expect(change).toMatchObject({ metric: "OWNER_CONFIDENCE", delta: 5, reason: "Kept a commitment to the front office." });
    // Kept behind closed doors: no article about the commitment (the trade itself is news, as always).
    expect(await db.article.count({ where: { franchiseId: u.franchiseId, eventId: kept.id } })).toBe(0);
    const arc = await db.storyline.findFirstOrThrow({ where: { franchiseId: u.franchiseId, type: "PROMISE" }, include: { developments: { orderBy: { createdAt: "asc" } } } });
    expect(arc.status).toBe("RESOLVED");
    expect(arc.developments.at(-1)!.title).toBe("Commitment kept");
  });

  it("standing pat is broken by a trade, and the owner hears about it", async () => {
    const u = await makeUniverse(db, DEADLINE_WEEK);
    const id = await startMeeting(db, u.franchiseId, { type: "DEADLINE_PLAN" });
    const m = (await getMeeting(db, u.franchiseId, id))!;
    const pat = m.options.find((o) => o.decision?.value === "STAND_PAT")!;
    const r = await replyToMeeting(db, u.franchiseId, id, { optionId: pat.id }, { cfg: offCfg });
    expect(r.commitment).toMatchObject({ claim: "STAND_PAT", dueDate: "2026-07-31" });
    await recordTrade(db, u.franchiseId, { counterpartyTeamId: u.teams.SEA, sent: [{ playerId: u.pitchers[0].id }], acquired: [{ newPlayer: { firstName: "Kai", lastName: "Ferro", position: "SP", role: "ROTATION" } }] });
    await run(db, u);
    const fact = await db.memoryFact.findFirstOrThrow({ where: { franchiseId: u.franchiseId, sourceType: "MEETING" } });
    expect(fact).toMatchObject({ status: "BROKEN", verdictNote: expect.stringContaining("the club made a trade") });
    const broken = await eventFor(u, `promise:${fact.id}:broken`);
    expect(await db.metricChange.findFirstOrThrow({ where: { eventId: broken.id, voided: false } })).toMatchObject({ metric: "OWNER_CONFIDENCE", delta: -8, reason: "Broke a commitment to the front office." });
  });

  it("a commitment to the GM about a player is between the manager and the front office: breaking it costs the owner's confidence, not the player's trust", async () => {
    const u = await makeUniverse(db);
    const h = await contractYear(u);
    const id = await startMeeting(db, u.franchiseId, { type: "EXTENSION", subjectPlayerId: h.id });
    const extend = (await getMeeting(db, u.franchiseId, id))!.options.find((o) => o.decision?.value === "EXTEND")!;
    await replyToMeeting(db, u.franchiseId, id, { optionId: extend.id }, { cfg: offCfg });
    await run(db, u);
    const trust = async () => (await currentMetrics(db, u.franchiseId)).players.get(h.id)!.PLAYER_TRUST.value;
    const before = await trust();
    const fact = await db.memoryFact.findFirstOrThrow({ where: { franchiseId: u.franchiseId, sourceType: "MEETING" } });
    await settlePromise(db, u.franchiseId, fact.id, { resolution: "BROKEN" });
    await run(db, u);
    const broken = await eventFor(u, `promise:${fact.id}:broken`);
    expect(toArcEvent(broken).facts).toMatchObject({ audience: "FRONT_OFFICE", playerId: h.id, by: "USER" });
    const changes = await db.metricChange.findMany({ where: { eventId: broken.id, voided: false } });
    expect(changes.map((c) => [c.metric, c.delta, c.playerId])).toEqual([["OWNER_CONFIDENCE", -8, null]]);
    expect(await trust()).toBeCloseTo(before, 5);
    expect(await db.article.count({ where: { franchiseId: u.franchiseId, eventId: broken.id } })).toBe(0);
    // The player was never promised anything, so the player doesn't come asking about it.
    const talk = await requestConversation(db, u.franchiseId);
    if (talk) expect((await getConversation(db, u.franchiseId, talk))!.type).not.toBe("BROKEN_PROMISE");
  });

  it("a prepared commitment that can no longer come due is dropped from the reply", async () => {
    const u = await makeUniverse(db, { currentDate: "2026-07-30", priorWins: 58, priorLosses: 47 });
    const { world } = await buildInteractionWorld(db, u.franchiseId);
    // A payroll talk prepared the day before the deadline, with a reply promising to buy.
    const plan = managerMeeting(world, "BUDGET", null, "test") as MeetingPlan;
    plan.options = [{ id: "a", approach: "ASK_HELP", text: "Let's use it. The right addition could change this team.", decision: { topic: "BUDGET", value: "ADD" }, commitment: { claim: "BUY_AT_DEADLINE", dueDate: "2026-07-31" } }];
    const id = (await createMeeting(db, u.franchiseId, u.seasonId, plan))!;
    expect(await createMeeting(db, u.franchiseId, u.seasonId, plan)).toBeNull(); // once per key
    await advanceClock(db, u.franchiseId, { mode: "DATE", date: "2026-08-01" });
    const r = await replyToMeeting(db, u.franchiseId, id, { optionId: "a" }, { cfg: offCfg });
    expect(r).toMatchObject({ decision: { value: "ADD" }, commitment: null });
    expect(r.effects.some((e) => e.slot === "commit")).toBe(false);
    expect(await db.memoryFact.count({ where: { franchiseId: u.franchiseId, sourceType: "MEETING" } })).toBe(0);
    expect(await db.narrativeEvent.count({ where: { franchiseId: u.franchiseId, dedupeKey: `promise:meeting:${id}` } })).toBe(0);
  });

  it("answering again after an undo records the numbers of the moment, not the old ones", async () => {
    const u = await makeUniverse(db, DEADLINE_WEEK);
    const id = await startMeeting(db, u.franchiseId, { type: "DEADLINE_PLAN" });
    const buy = (await getMeeting(db, u.franchiseId, id))!.options.find((o) => o.decision?.value === "BUY")!;
    // A patient owner shrugs at a plan to buy: only the GM's view counts.
    const first = await replyToMeeting(db, u.franchiseId, id, { optionId: buy.id }, { cfg: offCfg });
    expect(first.effects.map((e) => e.slot)).toEqual(["gm"]);
    await run(db, u);
    await undoMeeting(db, u.franchiseId, id);
    await db.frontOffice.update({ where: { franchiseId: u.franchiseId }, data: { ownerStyle: "WIN_AT_ALL_COSTS" } });
    // The same words, the same outcome; but now the owner wants to hear it.
    const second = await replyToMeeting(db, u.franchiseId, id, { optionId: buy.id }, { cfg: offCfg });
    expect(second.outcome).toBe(first.outcome);
    expect(second.effects.find((e) => e.slot === "owner")).toMatchObject({ delta: 3 });
    await run(db, u);
    const live = await db.narrativeEvent.findMany({ where: { franchiseId: u.franchiseId, dedupeKey: `meeting:${id}`, status: "ACTIVE" } });
    expect(live).toHaveLength(1);
    const applied = await db.metricChange.findMany({ where: { eventId: live[0].id, voided: false } });
    expect(applied.map((c) => [c.dedupeKey?.split(":").pop(), c.delta]).sort()).toEqual([
      ["gm", 1],
      ["owner", 3],
    ]);
  });

  it("buying with no trade is broken once the deadline passes", async () => {
    const u = await makeUniverse(db, DEADLINE_WEEK);
    const id = await startMeeting(db, u.franchiseId, { type: "DEADLINE_PLAN" });
    const buy = (await getMeeting(db, u.franchiseId, id))!.options.find((o) => o.decision?.value === "BUY")!;
    await replyToMeeting(db, u.franchiseId, id, { optionId: buy.id }, { cfg: offCfg });
    await run(db, u);
    expect((await db.memoryFact.findFirstOrThrow({ where: { franchiseId: u.franchiseId, sourceType: "MEETING" } })).status).toBe("OPEN");
    await advanceClock(db, u.franchiseId, { mode: "DATE", date: "2026-08-02" });
    await run(db, u);
    expect(await db.memoryFact.findFirstOrThrow({ where: { franchiseId: u.franchiseId, sourceType: "MEETING" } })).toMatchObject({
      status: "BROKEN",
      resolvedDate: "2026-08-01",
      verdictNote: "The deadline passed without a trade that added a player.",
    });
  });

  it("a winning record promised to the owner is judged on the logged record", async () => {
    const u = await makeUniverse(db, { currentDate: "2026-04-28", priorWins: 12, priorLosses: 17 });
    const id = await startMeeting(db, u.franchiseId, { type: "STATE_OF_TEAM" });
    const r = await replyToMeeting(db, u.franchiseId, id, { text: "We'll be over .500 in a month, mark my words." }, { cfg: offCfg });
    expect(r).toMatchObject({ approach: "CONFIDENT", commitment: { claim: "WINNING_RECORD", dueDate: "2026-05-28", checkable: true } });
    for (let i = 1; i <= 6; i++) await log(db, u, game(addDays("2026-04-28", i), u.teams.NYY, 6, 2), { run: false });
    await advanceClock(db, u.franchiseId, { mode: "DATE", date: "2026-05-29" });
    await run(db, u);
    expect(await db.memoryFact.findFirstOrThrow({ where: { franchiseId: u.franchiseId, sourceType: "MEETING" } })).toMatchObject({
      status: "KEPT",
      resolvedDate: "2026-05-28",
      verdictNote: expect.stringContaining("the logged record was 18-17"),
    });
  });

  it("an extension promised to the GM is kept when it's logged, and the plan reaches the owner", async () => {
    const u = await makeUniverse(db);
    const fo = await names(u);
    const h = await contractYear(u);
    const last = h.name.split(" ").pop()!;
    const id = await startMeeting(db, u.franchiseId, { type: "EXTENSION", subjectPlayerId: h.id });
    const m = (await getMeeting(db, u.franchiseId, id))!;
    expect(m).toMatchObject({ subject: { id: h.id, name: h.name }, context: `${h.name} (Everyday starter) is in the final year of a contract.` });
    const extend = m.options.find((o) => o.decision?.value === "EXTEND")!;
    expect(extend.text).toBe(`Get it done. We want ${last} here long-term.`);
    const r = await replyToMeeting(db, u.franchiseId, id, { optionId: extend.id }, { cfg: offCfg });
    expect(r.commitment).toMatchObject({ claim: "EXTEND_PLAYER", claimLabel: "Extend a player's contract" });
    // A patient owner likes hearing that a key player will be kept.
    expect(r.effects.find((e) => e.slot === "owner")).toMatchObject({ delta: 1.5, reason: `${fo.ownerName} heard the plan to extend ${last}.` });
    const fact = await db.memoryFact.findFirstOrThrow({ where: { franchiseId: u.franchiseId, sourceType: "MEETING" } });
    expect(fact.subjectPlayerId).toBe(h.id);
    expect((await frontOfficeStance(db, u.franchiseId, u.seasonId, await today(u))).extensions.get(h.id)).toBe("EXTEND");

    await recordExtension(db, u.franchiseId, { playerId: h.id, years: 4 });
    await run(db, u);
    expect(await db.memoryFact.findUniqueOrThrow({ where: { id: fact.id } })).toMatchObject({ status: "KEPT", verdictNote: expect.stringContaining(`${h.name} signed an extension`) });
    // The commitment storyline is linked to the player, and still private.
    const arc = await db.storyline.findFirstOrThrow({ where: { franchiseId: u.franchiseId, type: "PROMISE" }, include: { players: true } });
    expect(arc.title).toBe(`A Commitment to ${fo.gmName}`);
    expect(arc.players.map((p) => p.playerId)).toEqual([h.id]);
  });

  it("pushing back on the owner costs confidence and starts a private storyline the press never sees", async () => {
    const u = await makeUniverse(db);
    const fo = await names(u);
    await run(db, u);
    const before = (await currentMetrics(db, u.franchiseId)).org.OWNER_CONFIDENCE.value;
    const id = await startMeeting(db, u.franchiseId, { type: "STATE_OF_TEAM" });
    const r = await replyToMeeting(db, u.franchiseId, id, { text: "With respect, let me do my job." }, { cfg: offCfg });
    expect(r).toMatchObject({ approach: "DEFIANT", outcome: "NEGATIVE", commitment: null });
    expect(r.effects.map((e) => [e.slot, e.delta])).toEqual([
      ["owner", -5],
      ["defiant", -2],
    ]);
    await run(db, u);
    const after = (await currentMetrics(db, u.franchiseId)).org.OWNER_CONFIDENCE.value;
    expect(after).toBeLessThan(before - 5);
    const tension = await db.storyline.findFirstOrThrow({ where: { franchiseId: u.franchiseId, type: "FRONT_OFFICE" } });
    expect(tension.title).toBe("Tension in the Owner's Box");
    expect(tension.description).toBe(`A private meeting between Jordan Hale and ${fo.ownerName} about the state of the team went badly.`);
    expect(JSON.parse(tension.state)).toMatchObject({ private: true });
    const { world } = await buildInteractionWorld(db, u.franchiseId);
    expect(world.arcs.find((a) => a.arcKey === tension.arcKey)?.private).toBe(true);
    const held = await eventFor(u, `meeting:${id}`);
    expect(await db.article.count({ where: { franchiseId: u.franchiseId, OR: [{ eventId: held.id }, { body: { contains: "Owner's Box" } }] } })).toBe(0);
    expect(await db.socialPost.count({ where: { franchiseId: u.franchiseId, eventId: held.id } })).toBe(0);
  });

  it("undo takes a meeting back: its effects and its commitment; it's waiting again and can be answered differently", async () => {
    const u = await makeUniverse(db);
    const id = (await requestMeeting(db, u.franchiseId))!;
    const options = (await getMeeting(db, u.franchiseId, id))!.options;
    const promise = options.find((o) => o.commitment)!;
    await replyToMeeting(db, u.franchiseId, id, { optionId: promise.id }, { cfg: offCfg });
    await run(db, u);
    const held = await eventFor(u, `meeting:${id}`);
    await rejects(undoMeeting(db, u.franchiseId, "nope"), /not found/);
    expect(await undoMeeting(db, u.franchiseId, id)).toEqual({ status: "PENDING" });
    await rejects(undoMeeting(db, u.franchiseId, id), /Only a meeting you've had/);
    expect((await db.narrativeEvent.findUniqueOrThrow({ where: { id: held.id } })).status).toBe("INVALIDATED");
    expect((await eventFor(u, `promise:meeting:${id}`)).status).toBe("INVALIDATED");
    expect(await db.memoryFact.count({ where: { franchiseId: u.franchiseId, sourceType: "MEETING" } })).toBe(0);
    expect(await db.metricChange.count({ where: { eventId: held.id, voided: false } })).toBe(0);
    expect((await getMeeting(db, u.franchiseId, id))!).toMatchObject({ status: "PENDING", reply: null, resolvedDate: null });
    await run(db, u);
    // The commitment's storyline is withdrawn with the meeting.
    expect((await db.storyline.findFirstOrThrow({ where: { franchiseId: u.franchiseId, type: "PROMISE" } })).status).toBe("ARCHIVED");

    const humble = options.find((o) => o.approach === "HUMBLE")!;
    const again = await replyToMeeting(db, u.franchiseId, id, { optionId: humble.id }, { cfg: offCfg });
    expect(again.commitment).toBeNull();
    await run(db, u);
    expect((await eventFor(u, `meeting:${id}`)).status).toBe("ACTIVE");
    expect(await db.memoryFact.count({ where: { franchiseId: u.franchiseId, sourceType: "MEETING" } })).toBe(0);
  });

  it("meetings nobody answers expire without consequences; one waits per person, and a topic once a day", async () => {
    const u = await makeUniverse(db);
    const fo = await names(u);
    const id = (await requestMeeting(db, u.franchiseId))!;
    await rejects(startMeeting(db, u.franchiseId, { type: "STATE_OF_TEAM" }), new RegExp(`A meeting with ${fo.ownerName} is already waiting`));
    // The GM is someone else: that meeting can happen.
    const gm = await startMeeting(db, u.franchiseId, { type: "DIRECTION" });
    expect((await getMeeting(db, u.franchiseId, gm))!).toMatchObject({ participant: "GM", variant: "ASK", title: `The club's direction, with ${fo.gmName}` });
    await rejects(startMeeting(db, u.franchiseId, { type: "DEADLINE_PLAN" }), new RegExp(`A meeting with ${fo.gmName} is already waiting`));
    await replyToMeeting(db, u.franchiseId, gm, { text: "Stay the course." }, { cfg: offCfg });
    await rejects(startMeeting(db, u.franchiseId, { type: "DIRECTION" }), /already met with .* about this today/);
    await rejects(startMeeting(db, u.franchiseId, { type: "EXTENSION" }), /Pick the player/);
    await rejects(startMeeting(db, u.franchiseId, { type: "BOGUS" as "BUDGET" }), /Pick what the meeting is about/);

    await advanceClock(db, u.franchiseId, { mode: "DAYS", days: 4 });
    expect(await expireMeetings(db, u.franchiseId, await today(u))).toBe(1);
    expect((await getMeeting(db, u.franchiseId, id))!.status).toBe("EXPIRED");
    await rejects(replyToMeeting(db, u.franchiseId, id, { optionId: "a" }, { cfg: offCfg }), /expired/);
    await run(db, u);
    expect(await db.narrativeEvent.count({ where: { franchiseId: u.franchiseId, dedupeKey: `meeting:${id}` } })).toBe(0);
  });

  it("a waiting extension talk is withdrawn when the player leaves or signs one in the meantime", async () => {
    const u = await makeUniverse(db);
    const a = await contractYear(u, 0);
    const b = await contractYear(u, 1);
    const first = await startMeeting(db, u.franchiseId, { type: "EXTENSION", subjectPlayerId: a.id });
    await recordTrade(db, u.franchiseId, { counterpartyTeamId: u.teams.SEA, sent: [{ playerId: a.id }], acquired: [{ newPlayer: { firstName: "Kai", lastName: "Ferro", position: "LF", role: "STARTER" } }] });
    await rejects(replyToMeeting(db, u.franchiseId, first, { optionId: "a" }, { cfg: offCfg }), new RegExp(`${a.name} is no longer in your organization`));
    expect(await withdrawStaleMeetings(db, u.franchiseId, await today(u))).toBe(1);
    expect((await getMeeting(db, u.franchiseId, first))!).toMatchObject({ status: "WITHDRAWN", withdrawnReason: `${a.name} is no longer in the organization.` });
    await rejects(replyToMeeting(db, u.franchiseId, first, { optionId: "a" }, { cfg: offCfg }), /withdrawn/);

    const second = await startMeeting(db, u.franchiseId, { type: "EXTENSION", subjectPlayerId: b.id });
    expect(await withdrawStaleMeetings(db, u.franchiseId, await today(u))).toBe(0);
    await recordExtension(db, u.franchiseId, { playerId: b.id, years: 2 });
    expect(await withdrawStaleMeetings(db, u.franchiseId, await today(u))).toBe(1);
    expect((await getMeeting(db, u.franchiseId, second))!.withdrawnReason).toBe(`${b.name} has signed an extension since.`);
  });

  it("a waiting deadline plan can't be answered once the deadline passes, and is withdrawn", async () => {
    // Asked for the day before the deadline; still within its three days when the deadline passes.
    const u = await makeUniverse(db, { currentDate: "2026-07-30", priorWins: 58, priorLosses: 47 });
    const id = await startMeeting(db, u.franchiseId, { type: "DEADLINE_PLAN" });
    await advanceClock(db, u.franchiseId, { mode: "DATE", date: "2026-08-01" });
    await rejects(replyToMeeting(db, u.franchiseId, id, { optionId: "a" }, { cfg: offCfg }), /trade deadline has passed/);
    expect(await withdrawStaleMeetings(db, u.franchiseId, await today(u))).toBe(1);
    expect((await getMeeting(db, u.franchiseId, id))!.withdrawnReason).toBe("The trade deadline has passed.");
  });

  it("the configured AI reads the manager's words and voices the answer; the rules and the fact guard stay in charge", async () => {
    const u = await makeUniverse(db, DEADLINE_WEEK);
    const id = await startMeeting(db, u.franchiseId, { type: "DEADLINE_PLAN" });
    const text = "Honestly? We're buying before the deadline. Find me an arm.";
    const reply = {
      approach: "CONFIDENT",
      decision: "BUY",
      commitment: true,
      commitmentText: "We're buying before the deadline.",
      responses: { positive: "Good. Let's go get one.", neutral: "Alright. I'll make some calls.", negative: "I'm not sure that's wise, but I'll try." },
    };
    const r = await replyToMeeting(db, u.franchiseId, id, { text }, { cfg: fakeCfg, provider: provider(reply) });
    expect(r).toMatchObject({ source: "AI", approach: "CONFIDENT", decision: { value: "BUY" }, commitment: { claim: "BUY_AT_DEADLINE" }, outcome: "POSITIVE", response: "Good. Let's go get one." });
    // Only the manager's exact words are remembered.
    expect((await db.memoryFact.findFirstOrThrow({ where: { franchiseId: u.franchiseId, sourceType: "MEETING" } })).text).toBe("We're buying before the deadline.");
    const job = await db.aiGeneration.findFirstOrThrow({ where: { franchiseId: u.franchiseId, purpose: "MEETING", targetId: id } });
    expect(job).toMatchObject({ status: "DONE", error: null });
    expect(JSON.parse(job.input)).toMatchObject({ speaker: { role: "general manager" }, reply: text, decisions: expect.arrayContaining([{ value: "BUY", label: "Buy" }]) });

    // An answer with facts nobody logged is replaced by the prepared one; a decision this meeting can't make falls back to the words.
    await undoMeeting(db, u.franchiseId, id);
    const loose = { ...reply, decision: "REBUILD", commitmentText: "not in the reply", responses: { ...reply.responses, positive: "Tampa has 3 arms we can grab tonight." } };
    const r2 = await replyToMeeting(db, u.franchiseId, id, { text }, { cfg: fakeCfg, provider: provider(loose) });
    expect(r2).toMatchObject({ source: "AI", decision: { value: "BUY" }, commitment: { claim: "BUY_AT_DEADLINE" }, response: "On it. I'll start making calls." });
    expect((await db.memoryFact.findFirstOrThrow({ where: { franchiseId: u.franchiseId, sourceType: "MEETING" } })).text).toBe(text);
    const jobs = await db.aiGeneration.findMany({ where: { franchiseId: u.franchiseId, purpose: "MEETING" }, orderBy: { createdAt: "asc" } });
    expect(jobs.at(-1)!.error).toContain("fact guard");

    // With AI meetings turned off, the rules read the words and nothing is sent.
    await undoMeeting(db, u.franchiseId, id);
    await updateSettings(db, u.franchiseId, { aiMeetings: false });
    const calls = { n: 0 };
    const r3 = await replyToMeeting(db, u.franchiseId, id, { text }, { cfg: fakeCfg, provider: provider(reply, calls) });
    expect(calls.n).toBe(0);
    expect(r3).toMatchObject({ source: "RULES", decision: { value: "BUY" } });
    // A provider that fails leaves the rules in charge too.
    await undoMeeting(db, u.franchiseId, id);
    await updateSettings(db, u.franchiseId, { aiMeetings: true });
    const failing: AiProvider = { name: "fake", model: "fake-model", generate: async () => Promise.reject(new Error("boom")) };
    const r4 = await replyToMeeting(db, u.franchiseId, id, { text }, { cfg: fakeCfg, provider: failing });
    expect(r4.source).toBe("RULES");
    expect((await db.aiGeneration.findMany({ where: { franchiseId: u.franchiseId, purpose: "MEETING" }, orderBy: { createdAt: "asc" } })).at(-1)!.status).toBe("FAILED");
  });
});
