/**
 * The daily cycle: the universe's unexpected events (what each one needs to
 * happen, how rarely they happen, what they say and do), trade rumors (when
 * they start, what they're grounded in, how they develop and end), and the
 * daily refresh that lives each day once and keeps all of it fiction: nothing
 * here adds a result, a statistic, an injury or a transaction.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import type { AiConfig } from "@/lib/server/ai/config";
import { advanceClock } from "@/lib/server/calendar/clock";
import { applyRumorDay, listDayLog, listRumors, reconcileRandomEvents, recordRandomEvent, STALE_RANDOM_EVENT_REASON, type DailyContext } from "@/lib/server/daily/service";
import { toArcEvent } from "@/lib/server/engine/events";
import { getMeeting } from "@/lib/server/frontoffice/service";
import { buildInteractionWorld } from "@/lib/server/interactions/world";
import { deleteTransaction, recordTrade } from "@/lib/server/transactions/record";
import { CATCH_UP_DAYS, refreshUniverse, type RefreshResult } from "@/lib/server/universe/refresh";
import { __test as eventTest, dailyChance, lifePhase, planRandomEvent, RANDOM_EVENT_KINDS, type RandomEventKind, type RandomEventPlan } from "@/lib/engine/daily/random-events";
import { __test as rumorTest, fillsNeed, maxOpen, planRumorDay, RUMOR_NEEDS, rumorSeason, startChance, type RumorStart } from "@/lib/engine/daily/rumors";
import type { PlayerInfo } from "@/lib/engine/events/types";
import type { InteractionWorld, JournalistLite, RumorLite } from "@/lib/engine/interactions/world";
import type { ArcEvent } from "@/lib/engine/storylines/types";
import { addDays, dateRange, diffDays } from "@/lib/util/dates";
import { fixArticles } from "@/lib/util/grammar";
import { createRng } from "@/lib/util/rng";
import { eventConsequences } from "@/lib/engine/metrics/consequences";
import { eventSituation } from "@/lib/engine/social/situations";
import { writeActionArticles } from "@/lib/engine/writer/actions";
import { stripVerbatim, teamPossessive } from "@/lib/util/grammar";
import { actionEvent } from "./helpers/arcs";
import { makeInput, player, team } from "./helpers/detection";
import { writerWorld } from "./helpers/writer";
import { createTestDb } from "./helpers/test-db";
import { day, derivedState, game, log, makeUniverse, OPENING_DAY, run, type Universe } from "./helpers/universe";

// ---------------------------------------------------------------------------
// Pure: a world to plan in

const ROSTER: PlayerInfo[] = [
  player("p1", { name: "Eli Stone", position: "RF", role: "STARTER", personality: "QUIET_PRO", age: 28 }),
  player("p2", { name: "Max Webb", position: "1B", role: "STARTER", personality: "TEAM_LEADER", age: 33, leadership: 80 }),
  player("p3", { name: "Rico Vance", position: "SS", role: "STARTER", personality: "EGO_STAR", age: 27 }),
  player("p4", { name: "Cal Burke", position: "SP", role: "ACE", personality: "COMPETITIVE_STAR", age: 30, overall: 84 }),
  player("p5", { name: "Theo Park", position: "RP", role: "CLOSER", personality: "QUIET_PRO", age: 31 }),
];

function roster(...extra: PlayerInfo[]): Map<string, PlayerInfo> {
  return new Map([...ROSTER, ...extra].map((p) => [p.id, p]));
}

const TEAMS = new Map([
  ["BOS", team("BOS", { name: "Red Sox", city: "Boston" })],
  ["NYY", team("NYY", { name: "Yankees", city: "New York" })],
  ["TB", team("TB", { name: "Rays", city: "Tampa Bay" })],
  ["TOR", team("TOR", { name: "Blue Jays", city: "Toronto" })],
]);

const JOURNALISTS: JournalistLite[] = [
  { id: "j1", name: "Morgan Reyes", role: "INSIDER", personality: "PROFESSIONAL", outletName: "The Dugout Wire", outletFocus: "RUMORS", credibility: 80 },
  { id: "j2", name: "Casey Lin", role: "BEAT_WRITER", personality: "ANALYTICAL", outletName: "Boston Courier", outletFocus: "LOCAL", credibility: 70 },
  { id: "j3", name: "Robin Hart", role: "BLOGGER", personality: "PROVOCATEUR", outletName: "Fenway Hot Takes", outletFocus: "FANS", credibility: 40 },
];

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
    players: roster(),
    teams: TEAMS,
    journalists: JOURNALISTS,
    games: [],
    events: [],
    arcs: [],
    injuries: [],
    rumors: [],
    contradictions: [],
    playerMood: new Map(),
    relationships: [],
    org: { ownerConfidence: 55, fanSentiment: 55, mediaRelations: 50, chemistry: 55, pressure: 40, reputation: 50 },
    hotSeatLevel: 0,
    settings: { pressConferenceFrequency: 50, personalityIntensity: 50, mediaIntensity: 50, randomEventFrequency: 50, tradeRumorFrequency: 50, pressExpiryDays: 2 },
    ...over,
  };
}

const settings = (over: Partial<InteractionWorld["settings"]>) => ({ ...world().settings, ...over });
const mood = (entries: Array<[string, number, number?]>) => new Map(entries.map(([id, morale, trust]) => [id, { morale, trust: trust ?? 50, confidence: 50 }]));
const org = (over: Partial<InteractionWorld["org"]>) => ({ ...world().org, ...over });
const sys = (type: string, date: string, dedupeKey: string, facts: ArcEvent["facts"], display: ArcEvent["display"] = {}) =>
  actionEvent({ type, date, dedupeKey, facts, display, origin: "SYSTEM", playerIds: typeof facts.playerId === "string" ? [facts.playerId] : [] });
const press = (date: string, claims: Array<{ claim: string; playerId?: string | null }>) =>
  sys("PRESS_CONFERENCE", date, `press:${date}`, {}, { answers: [{ questionId: "q1", topic: "TRADES", question: "Any news?", answer: "We'll see where things go.", tone: "CALM", claims: claims.map((c) => ({ claim: c.claim, playerId: c.playerId ?? null })) }] });
const pastEvent = (date: string, kind: RandomEventKind, playerId: string | null, otherPlayerId: string | null = null) =>
  sys("RANDOM_EVENT", date, `random:s2026:${date}`, { kind, playerId, otherPlayerId, importance: 1, sourceKey: null });

type Phase = "SPRING" | "SEASON";
const candidates = (w: InteractionWorld, phase: Phase = "SEASON") => eventTest.candidates(w, phase);
const of = (w: InteractionWorld, kind: RandomEventKind, phase: Phase = "SEASON") => candidates(w, phase).filter((c) => c.kind === kind);
const kindsOf = (w: InteractionWorld, phase: Phase = "SEASON") => Array.from(new Set(candidates(w, phase).map((c) => c.kind))).sort();
const built = (c: ReturnType<typeof candidates>[number]) => c.build(createRng("test", c.kind, c.playerId ?? ""));

/** Words that would assume someone's gender. */
const GENDERED = /\b(he|she|him|her|his|hers|himself|herself|guy|guys|man|men|woman|women|boy|boys|girl|girls|gentlemen|ladies|brother|brothers|sister|sisters)\b/i;

// ---------------------------------------------------------------------------
// Unexpected events: when

describe("unexpected events: when they can happen", () => {
  it("only in spring training and the regular season", () => {
    const at = (phase: string, date: string) => lifePhase({ phase, date, startDate: "2026-03-26", regularSeasonEnd: "2026-09-27" });
    expect(at("PRESEASON", "2026-02-12")).toBe("SPRING"); // 42 days before Opening Day
    expect(at("PRESEASON", "2026-02-11")).toBeNull(); // before camps open
    expect(at("PRESEASON", "2026-03-25")).toBe("SPRING");
    expect(at("REGULAR_SEASON", "2026-03-26")).toBe("SEASON");
    expect(at("REGULAR_SEASON", "2026-09-27")).toBe("SEASON");
    expect(at("REGULAR_SEASON", "2026-09-28")).toBeNull();
    expect(at("POSTSEASON", "2026-10-05")).toBeNull();
    expect(at("OFFSEASON", "2026-12-01")).toBeNull();
  });

  it("the daily chance follows the slider, quieter in spring", () => {
    expect(dailyChance(0, "SEASON")).toBe(0);
    expect(dailyChance(100, "SEASON")).toBe(0.25);
    expect(dailyChance(50, "SEASON")).toBe(0.125);
    expect(dailyChance(50, "SPRING")).toBeCloseTo(0.075, 10);
    expect(dailyChance(150, "SEASON")).toBe(0.25);
    expect(dailyChance(-5, "SEASON")).toBe(0);
  });

  it("never with the slider at zero, in the offseason or in the postseason", () => {
    const season = dateRange("2026-03-26", "2026-09-27");
    expect(season.filter((date) => planRandomEvent(world({ date, settings: settings({ randomEventFrequency: 0 }) }))).length).toBe(0);
    const max = settings({ randomEventFrequency: 100 });
    expect(dateRange("2026-10-01", "2026-10-31").filter((date) => planRandomEvent(world({ date, phase: "POSTSEASON", settings: max }))).length).toBe(0);
    expect(dateRange("2026-11-01", "2027-01-31").filter((date) => planRandomEvent(world({ date, phase: "OFFSEASON", settings: max }))).length).toBe(0);
  });

  it("not constantly: about one day in four at the maximum, and fewer days (a subset) at a lower setting", () => {
    const season = dateRange("2026-03-26", "2026-09-27");
    const daysWith = (f: number) => season.filter((date) => planRandomEvent(world({ date, settings: settings({ randomEventFrequency: f }) })));
    const max = daysWith(100);
    const low = daysWith(30);
    expect(max.length).toBeGreaterThan(season.length * 0.15);
    expect(max.length).toBeLessThan(season.length * 0.35);
    expect(low.length).toBeLessThan(max.length * 0.5);
    expect(low.length).toBeGreaterThan(0);
    // Turning the slider down only removes days.
    expect(low.every((d) => max.includes(d))).toBe(true);
  });

  it("the same world on the same day always gives the same event", () => {
    const w = world({ settings: settings({ randomEventFrequency: 100 }) });
    const days = dateRange("2026-05-01", "2026-06-30");
    const first = days.map((date) => planRandomEvent({ ...w, date }));
    const again = days.map((date) => planRandomEvent({ ...w, date }));
    expect(again).toEqual(first);
    const one = first.find((p): p is RandomEventPlan => Boolean(p))!;
    expect(one.dedupeKey).toBe(`random:s2026:${one.date}`);
    expect(one.significance).toBe([0, 20, 40, 60][one.importance]);
  });
});

// ---------------------------------------------------------------------------
// Unexpected events: what each one needs

describe("unexpected events: each grows out of the club's situation", () => {
  const demotion = sys("ROLE_CHANGED", "2026-05-20", "role:p3:1", { playerId: "p3", from: "STARTER", to: "BENCH" });

  it("a trade request needs an unhappy, volatile player with a grievance", () => {
    const vance = player("p3", { name: "Rico Vance", position: "SS", role: "BENCH", personality: "EGO_STAR", age: 27 });
    const w = world({ players: roster(vance), events: [demotion], playerMood: mood([["p3", 25, 30]]) });
    const [c, ...rest] = of(w, "TRADE_REQUEST");
    expect(rest).toEqual([]);
    expect(c).toMatchObject({ playerId: "p3", otherPlayerId: null, sourceKey: "role:p3:1" });
    const b = built(c);
    expect(b.importance).toBe(3);
    expect(b.text).toBe(
      "Rico Vance has asked the front office for a trade, according to people familiar with the request. Rico Vance moved from everyday starter to bench on May 20. The front office hasn't said what it will do.",
    );
    expect(["Rico Vance Asks for a Trade", "Vance Wants Out"]).toContain(b.title);
    expect(b.effects.map((e) => [e.metric, e.delta, e.playerId])).toEqual([
      ["CLUBHOUSE_CHEMISTRY", -3, null],
      ["PUBLIC_PRESSURE", 3, null],
      ["OWNER_CONFIDENCE", -2, null],
      ["PLAYER_FAN_APPROVAL", -4, "p3"],
    ]);
    // Reactions scale with the personality slider.
    expect(built(of({ ...w, settings: settings({ personalityIntensity: 100 }) }, "TRADE_REQUEST")[0]).effects.at(-1)?.delta).toBe(-6);
    // After the deadline nothing can happen until the winter.
    expect(built(of({ ...w, date: "2026-08-10", events: [{ ...demotion, date: "2026-08-01" }] }, "TRADE_REQUEST")[0]).text).toContain(
      "With the trade deadline already past, nothing can happen before the winter.",
    );

    // Not happy enough to ask out, not the type, a prospect, or nothing to point to.
    expect(of({ ...w, playerMood: mood([["p3", 31, 30]]) }, "TRADE_REQUEST")).toEqual([]);
    expect(of({ ...w, playerMood: mood([["p3", 25, 36]]) }, "TRADE_REQUEST")).toEqual([]);
    expect(of({ ...w, players: roster({ ...vance, personality: "QUIET_PRO" }) }, "TRADE_REQUEST")).toEqual([]);
    expect(of({ ...w, players: roster({ ...vance, isProspect: true }) }, "TRADE_REQUEST")).toEqual([]);
    expect(of({ ...w, players: roster({ ...vance, rosterStatus: "MINORS" }) }, "TRADE_REQUEST")).toEqual([]);
    const noGrievance = world({ players: roster(), playerMood: mood([["p3", 25, 30]]) });
    expect(of(noGrievance, "TRADE_REQUEST")).toEqual([]);
  });

  it("the grievance is the most recent thing the universe knows about, in order: a demotion, a broken promise, public criticism, a small role", () => {
    const vance = player("p3", { name: "Rico Vance", position: "SS", role: "BENCH", personality: "EGO_STAR", age: 27 });
    const w = world({ players: roster(vance), playerMood: mood([["p3", 20, 20]]) });
    const p3 = w.players.get("p3")!;
    const broken = sys("PROMISE_BROKEN", "2026-05-25", "promise:m1:broken", { playerId: "p3", audience: "PLAYER" });
    const toOwner = sys("PROMISE_BROKEN", "2026-05-26", "promise:m2:broken", { playerId: "p3", audience: "FRONT_OFFICE" });
    const called = press("2026-05-28", [{ claim: "PUBLIC_CRITICISM", playerId: "p3" }]);
    const g = (events: ArcEvent[]) => eventTest.grievance({ ...w, events }, p3);
    expect(g([demotion, broken, called])).toEqual({ sourceKey: "role:p3:1", line: "Rico Vance moved from everyday starter to bench on May 20." });
    expect(g([broken, called])).toEqual({ sourceKey: "promise:m1:broken", line: "A promise made to Rico Vance wasn't kept." });
    // A promise to the owner or the GM isn't the player's grievance.
    expect(g([toOwner, called])).toEqual({ sourceKey: "press:2026-05-28", line: "Sam Ortiz criticized Rico Vance publicly on May 28." });
    expect(g([])).toEqual({ sourceKey: null, line: "Rico Vance has been unhappy in a reduced role (bench)." });
    // Old news doesn't count: a demotion more than 30 days ago, criticism more than three weeks ago.
    expect(g([{ ...demotion, date: "2026-05-01" }])?.sourceKey).toBeNull();
    expect(g([{ ...called, date: "2026-05-10" }])?.sourceKey).toBeNull();
    // A promotion isn't a grievance; a starter with fair morale has none.
    expect(g([sys("ROLE_CHANGED", "2026-05-20", "role:p3:2", { playerId: "p3", from: "BENCH", to: "STARTER" })])?.sourceKey).toBeNull();
    expect(eventTest.grievance({ ...w, playerMood: mood([["p3", 26, 20]]) }, p3)).toBeNull();
  });

  it("a veteran weighs retirement late in a career, in the second half or after a bad injury", () => {
    const vet = player("v1", { name: "Hal Duran", position: "DH", role: "STARTER", personality: "VETERAN_MENTOR", age: 39 });
    const w = world({ players: roster(vet) });
    const [c] = of(w, "RETIREMENT_THOUGHTS");
    expect(c.playerId).toBe("v1");
    expect(built(c)).toMatchObject({
      importance: 2,
      text: 'At 39, Hal Duran hasn\'t decided whether to play next season: "At this point you take it one year at a time. I\'ll sit down with my family when it\'s over." No decision has been made.',
      effects: [expect.objectContaining({ metric: "PLAYER_FAN_APPROVAL", delta: 3, playerId: "v1" })],
    });
    // Too early in the season, unless an injury forces the question.
    const april = { ...w, date: "2026-04-20" };
    expect(of(april, "RETIREMENT_THOUGHTS")).toEqual([]);
    const hurt = { ...april, players: roster({ ...vet, age: 36, rosterStatus: "INJURED" }), injuries: [{ id: "i1", playerId: "v1", severity: "IL_60", description: "Torn hamstring", date: "2026-04-15", expectedReturnDate: null }] };
    expect(built(of(hurt, "RETIREMENT_THOUGHTS")[0]).text).toContain("Duran is on the 60-day injured list.");
    // At 36-37 it takes a reason: a shrinking role or a slump.
    expect(of({ ...w, players: roster({ ...vet, age: 36 }) }, "RETIREMENT_THOUGHTS")).toEqual([]);
    expect(built(of({ ...w, players: roster({ ...vet, age: 37, role: "BENCH" }) }, "RETIREMENT_THOUGHTS")[0]).text).toContain("Duran's role has shrunk (bench).");
    const slump = sys("PLAYER_SLUMP", "2026-05-25", "slump:v1", { playerId: "v1" });
    expect(built(of({ ...w, players: roster({ ...vet, age: 36 }), events: [slump] }, "RETIREMENT_THOUGHTS")[0]).text).toContain("Duran has been struggling lately.");
    // Spring: only the oldest wonder whether it's the last camp.
    const spring = { ...w, phase: "PRESEASON", date: "2026-03-01" };
    expect(built(of(spring, "RETIREMENT_THOUGHTS", "SPRING")[0]).text).toBe('At 39, Hal Duran admitted this spring could be the last one: "I\'ll know when I know. I\'m not there yet." No decision has been made.');
    expect(of({ ...spring, players: roster({ ...vet, age: 37, role: "BENCH" }) }, "RETIREMENT_THOUGHTS", "SPRING")).toEqual([]);
    // Nobody in the minors or without an age on file.
    expect(of({ ...w, players: roster({ ...vet, rosterStatus: "MINORS" }) }, "RETIREMENT_THOUGHTS")).toEqual([]);
    expect(of({ ...w, players: roster({ ...vet, age: null }) }, "RETIREMENT_THOUGHTS")).toEqual([]);
  });

  it("a hungry prospect wants a chance, from the minors or from the end of the bench", () => {
    const kid = player("k1", { name: "Jace Moreno", position: "SS", role: "PROSPECT", rosterStatus: "MINORS", personality: "YOUNG_AMBITIOUS", isProspect: true, age: 21, overall: 66 });
    const w = world({ players: roster(kid) });
    const [c] = of(w, "PROSPECT_PUSH");
    expect(c.playerId).toBe("k1");
    expect(built(c).text).toBe('Jace Moreno, a shortstop in the minors, made it clear the wait has gone on long enough: "I\'m ready whenever the call comes. I just want a chance."');
    expect(built(c).effects.map((e) => [e.metric, e.delta])).toEqual([
      ["PLAYER_FAN_APPROVAL", 3],
      ["PLAYER_MORALE", -2],
    ]);
    // Not in the first three weeks, not without the drive, not without the talent.
    expect(of({ ...w, date: "2026-04-10" }, "PROSPECT_PUSH")).toEqual([]);
    expect(of({ ...w, players: roster({ ...kid, personality: "QUIET_PRO" }) }, "PROSPECT_PUSH")).toEqual([]);
    expect(of({ ...w, players: roster({ ...kid, overall: 59 }) }, "PROSPECT_PUSH")).toEqual([]);
    // A rookie stuck on the bench.
    const benched = player("k2", { name: "Ava Quinn", position: "LF", role: "BENCH", personality: "COMPETITIVE_STAR", isRookie: true, age: 23 });
    const bw = world({ players: roster(benched), playerMood: mood([["k2", 50]]) });
    expect(built(of(bw, "PROSPECT_PUSH")[0]).text).toBe('Ava Quinn wants more than a bench role: "I didn\'t get here to watch. Put me in and find out."');
    expect(of({ ...bw, playerMood: mood([["k2", 56]]) }, "PROSPECT_PUSH")).toEqual([]);
    // Spring: a spot on the Opening Day roster.
    const spring = { ...w, phase: "PRESEASON", date: "2026-03-01" };
    expect(built(of(spring, "PROSPECT_PUSH", "SPRING")[0]).text).toBe(
      'Jace Moreno, a shortstop in the organization, made it clear there\'s an Opening Day spot worth fighting for: "I came here to make the team. I\'m not here for the experience."',
    );
    expect(of({ ...bw, phase: "PRESEASON", date: "2026-03-01" }, "PROSPECT_PUSH", "SPRING")).toEqual([]);
  });

  it("other organizations ask about a manager who is winning well into the season, as a rumor naming no club", () => {
    const w = world({ record: { wins: 45, losses: 25, streak: 2 }, org: org({ reputation: 75 }) });
    const [c, ...rest] = of(w, "MANAGER_INTEREST");
    expect(rest).toEqual([]);
    expect(c).toMatchObject({ playerId: null, otherPlayerId: null, sourceKey: null });
    const b = built(c);
    expect(b.title).toMatch(/^Rumor: /);
    expect(b.text).toBe("Word around the league is that at least one other organization has asked about Sam Ortiz. It's a rumor: nothing has been offered. With the Red Sox at 45-25, Sam Ortiz's work hasn't gone unnoticed.");
    for (const t of TEAMS.values()) if (!t.isUser) expect(b.text).not.toContain(t.name);
    expect(b.effects.map((e) => [e.metric, e.delta])).toEqual([
      ["MANAGER_REPUTATION", 3],
      ["OWNER_CONFIDENCE", 2],
    ]);
    expect(of({ ...w, org: org({ reputation: 69 }) }, "MANAGER_INTEREST")).toEqual([]);
    expect(of({ ...w, record: { wins: 41, losses: 23, streak: 0 } }, "MANAGER_INTEREST")).toEqual([]); // 64 games: too early
    expect(of({ ...w, record: { wins: 38, losses: 32, streak: 0 } }, "MANAGER_INTEREST")).toEqual([]); // .543
    // A short season gets there sooner (40 games at least).
    expect(of({ ...w, seasonLength: 60, record: { wins: 28, losses: 14, streak: 0 } }, "MANAGER_INTEREST")).toHaveLength(1);
  });

  it("players praise a clubhouse that's rolling and criticize one that isn't; a leader's criticism lands differently", () => {
    const rolling = world({ record: { wins: 30, losses: 26, streak: 4 }, org: org({ chemistry: 65 }) });
    // Leaders and quiet pros in a good mood; the leader most likely.
    expect(of(rolling, "CLUBHOUSE_PRAISE").map((c) => [c.playerId, c.weight])).toEqual([
      ["p1", 1],
      ["p2", 1.5 * 1.3],
      ["p5", 1],
    ]);
    expect(of({ ...rolling, playerMood: mood([["p1", 54]]) }, "CLUBHOUSE_PRAISE").map((c) => c.playerId)).toEqual(["p2", "p5"]);
    const praise = built(of(rolling, "CLUBHOUSE_PRAISE")[1]);
    expect(praise.text).toMatch(/^With the Red Sox on a four-game winning streak, Max Webb gave the credit to the room: "/);
    expect(praise.effects.map((e) => [e.metric, e.delta])).toEqual([
      ["CLUBHOUSE_CHEMISTRY", 2],
      ["FAN_SENTIMENT", 1],
    ]);
    expect(of({ ...rolling, org: org({ chemistry: 61 }) }, "CLUBHOUSE_PRAISE")).toEqual([]);
    expect(of({ ...rolling, record: { wins: 30, losses: 26, streak: 2 } }, "CLUBHOUSE_PRAISE")).toEqual([]);
    expect(of({ ...rolling, record: { wins: 34, losses: 22, streak: 1 } }, "CLUBHOUSE_PRAISE")).toHaveLength(3); // .607 over 56 games

    const sour = world({ record: { wins: 24, losses: 32, streak: -2 }, org: org({ chemistry: 40 }), playerMood: mood([["p3", 40], ["p4", 50]]) });
    const crit = of(sour, "CLUBHOUSE_CRITICISM");
    expect(crit.map((c) => [c.playerId, c.weight])).toEqual([
      ["p2", 1],
      ["p3", 1.5],
    ]);
    const leader = built(crit[0]);
    expect(leader.text).toMatch(/^With the Red Sox at 24-32, Max Webb challenged teammates in front of reporters: "/);
    expect(leader.effects.map((e) => [e.metric, e.delta])).toEqual([
      ["CLUBHOUSE_CHEMISTRY", 1],
      ["PUBLIC_PRESSURE", 1],
    ]);
    const vent = built(crit[1]);
    expect(vent.text).toMatch(/^With the Red Sox at 24-32, Rico Vance didn't hide the frustration: "/);
    expect(vent.effects.map((e) => [e.metric, e.delta])).toEqual([
      ["CLUBHOUSE_CHEMISTRY", -3],
      ["PUBLIC_PRESSURE", 2],
      ["MEDIA_RELATIONS", 1],
    ]);
    // A five-game skid is enough on its own.
    expect(of({ ...sour, org: org({ chemistry: 50 }), record: { wins: 24, losses: 32, streak: -5 } }, "CLUBHOUSE_CRITICISM")).toHaveLength(2);
    expect(of({ ...sour, org: org({ chemistry: 50 }), record: { wins: 24, losses: 32, streak: -4 } }, "CLUBHOUSE_CRITICISM")).toEqual([]);
  });

  it("a team dinner in a skid, a new celebration in a streak", () => {
    const skid = world({ record: { wins: 25, losses: 30, streak: -4 } });
    expect(of(skid, "TEAM_DINNER").map((c) => c.playerId)).toEqual(["p2"]);
    expect(built(of(skid, "TEAM_DINNER")[0]).text).toMatch(/^In the middle of a four-game skid, Max Webb took the team out to dinner\./);
    expect(of({ ...skid, record: { wins: 25, losses: 30, streak: -3 } }, "TEAM_DINNER")).toEqual([]);
    expect(of({ ...skid, players: roster({ ...ROSTER[1], isRookie: true }) }, "TEAM_DINNER")).toEqual([]);

    const clown = player("c1", { name: "Lou Ferris", position: "2B", role: "STARTER", personality: "CLUBHOUSE_CLOWN" });
    const streak = world({ players: roster(clown), record: { wins: 33, losses: 26, streak: 5 } });
    expect(of(streak, "CELEBRATION").map((c) => [c.playerId, c.weight])).toEqual([["c1", 2]]);
    expect(built(of(streak, "CELEBRATION")[0]).text).toMatch(/during the Red Sox' five-game winning streak, and it has caught on: "/);
    expect(of({ ...streak, record: { wins: 33, losses: 26, streak: 3 } }, "CELEBRATION")).toEqual([]);
  });

  it("community work for anyone established on the active roster", () => {
    const kid = player("k1", { name: "Jace Moreno", position: "SS", role: "BENCH", isRookie: true });
    const minors = player("m1", { name: "Dee Rossi", position: "C", role: "DEPTH", rosterStatus: "MINORS" });
    const w = world({ players: roster(kid, minors) });
    expect(of(w, "COMMUNITY").map((c) => c.playerId)).toEqual(["p1", "p2", "p3", "p4", "p5"]);
    expect(built(of(w, "COMMUNITY")[0]).text).toMatch(/^Eli Stone spent an off day (visiting patients at a children's hospital|running a youth clinic for local Little Leaguers|helping out at a food bank drive)\. "/);
  });

  it("a veteran leader looks after a rookie of the same kind (pitchers with pitchers), once", () => {
    const rookieBat = player("r1", { name: "Nico Bell", position: "CF", role: "STARTER", isRookie: true, age: 22 });
    const rookieArm = player("r2", { name: "Ty Ames", position: "SP", role: "ROTATION", isRookie: true, age: 23 });
    const vetArm = player("v2", { name: "Ray Cobb", position: "SP", role: "ROTATION", personality: "VETERAN_MENTOR", age: 35, leadership: 90 });
    const w = world({ players: roster(rookieBat, rookieArm, vetArm) });
    expect(of(w, "MENTORSHIP").map((c) => [c.playerId, c.otherPlayerId, c.sourceKey])).toEqual([
      ["p2", "r1", null],
      ["v2", "r2", null],
    ]);
    const b = built(of(w, "MENTORSHIP")[0]);
    expect(b.text).toMatch(/^Max Webb has made a point of looking after Nico Bell: early work, film sessions, dinners on the road\. "/);
    expect(b.effects.map((e) => [e.metric, e.delta, e.playerId, e.otherPlayerId])).toEqual([
      ["RELATIONSHIP", 10, "p2", "r1"],
      ["PLAYER_CONFIDENCE", 3, "r1", null],
    ]);
    // A rookie just called up: the story grows out of the call-up.
    const callUp = sys("CALL_UP", "2026-05-25", "txn:t1", { playerId: "r1" });
    const fresh = of({ ...w, events: [callUp] }, "MENTORSHIP").find((c) => c.otherPlayerId === "r1")!;
    expect(fresh.sourceKey).toBe("txn:t1");
    expect(fresh.weight).toBe(2 * (0.5 + 80 / 100));
    // Already paired, or too young to be the veteran.
    expect(of({ ...w, relationships: [{ playerAId: "r1", playerBId: "p2", kind: "MENTOR", value: 40 }] }, "MENTORSHIP").map((c) => c.otherPlayerId)).toEqual(["r2"]);
    expect(of({ ...w, players: roster(rookieBat, { ...ROSTER[1] }).set("p2", { ...ROSTER[1], age: 28 }) }, "MENTORSHIP")).toEqual([]);
  });

  it("two teammates have words when things are tense, at least one of them volatile, if they aren't close", () => {
    const tense = world({ org: org({ chemistry: 40 }), playerMood: mood([["p1", 45], ["p3", 40], ["p2", 60], ["p4", 70], ["p5", 70]]) });
    const spats = of(tense, "DUGOUT_SPAT");
    expect(spats.map((c) => [c.playerId, c.otherPlayerId, c.weight])).toEqual([["p1", "p3", 1]]);
    expect(built(spats[0]).text).toMatch(/^Eli Stone and Rico Vance had a heated exchange in the clubhouse, according to people who saw it\. Neither wanted to talk about it afterward\./);
    expect(built(spats[0]).effects.map((e) => [e.metric, e.delta, e.playerId, e.otherPlayerId])).toEqual([
      ["RELATIONSHIP", -12, "p1", "p3"],
      ["CLUBHOUSE_CHEMISTRY", -2, null, null],
    ]);
    // Bad blood makes it likelier; friends don't.
    expect(of({ ...tense, relationships: [{ playerAId: "p3", playerBId: "p1", kind: "RIVAL", value: -20 }] }, "DUGOUT_SPAT")[0].weight).toBe(2);
    expect(of({ ...tense, relationships: [{ playerAId: "p1", playerBId: "p3", kind: "FRIEND", value: 30 }] }, "DUGOUT_SPAT")).toEqual([]);
    // Neither volatile, or one of them in a fine mood.
    expect(of({ ...tense, players: roster({ ...ROSTER[2], personality: "QUIET_PRO" }) }, "DUGOUT_SPAT")).toEqual([]);
    expect(of({ ...tense, playerMood: mood([["p1", 51], ["p3", 40], ["p2", 60], ["p4", 70], ["p5", 70]]) }, "DUGOUT_SPAT")).toEqual([]);
    // A losing streak counts as tense; a calm clubhouse doesn't.
    expect(of({ ...tense, org: org({ chemistry: 50 }), record: { wins: 28, losses: 28, streak: -3 } }, "DUGOUT_SPAT")).toHaveLength(1);
    expect(of({ ...tense, org: org({ chemistry: 50 }) }, "DUGOUT_SPAT")).toEqual([]);
  });

  it("a moment with a fan goes viral after a hot game, and comes from that game", () => {
    const hot = sys("MULTI_HR_GAME", "2026-05-30", "multihr:g9:p1", { playerId: "p1" });
    const w = world({ events: [hot] });
    expect(of(w, "VIRAL_MOMENT").map((c) => [c.playerId, c.sourceKey])).toEqual([["p1", "multihr:g9:p1"]]);
    expect(built(of(w, "VIRAL_MOMENT")[0]).text).toMatch(/^A young fan's homemade sign for Eli Stone made the rounds online this week, and Stone answered with /);
    // Three days later it's old news; a player not on the active roster doesn't qualify.
    expect(of({ ...w, events: [{ ...hot, date: "2026-05-29" }] }, "VIRAL_MOMENT")).toEqual([]);
    expect(of({ ...w, players: roster({ ...ROSTER[0], rosterStatus: "INJURED" }) }, "VIRAL_MOMENT")).toEqual([]);
    // Two hot games: one story, from the latest.
    const again = sys("PLAYER_HOT", "2026-05-31", "hot:p1:1", { playerId: "p1" });
    expect(of({ ...w, events: [hot, again] }, "VIRAL_MOMENT").map((c) => c.sourceKey)).toEqual(["hot:p1:1"]);
  });

  it("spring training has only its own stories, whatever the record or the clubhouse says", () => {
    const vet = player("v1", { name: "Hal Duran", position: "DH", role: "STARTER", personality: "VETERAN_MENTOR", age: 39 });
    const kid = player("k1", { name: "Jace Moreno", position: "SS", role: "PROSPECT", rosterStatus: "MINORS", personality: "YOUNG_AMBITIOUS", isProspect: true, overall: 66 });
    const rookie = player("r1", { name: "Nico Bell", position: "CF", role: "STARTER", isRookie: true });
    const benched = { ...ROSTER[2], role: "BENCH" };
    const w = world({ phase: "PRESEASON", date: "2026-03-01", players: roster(vet, kid, rookie, benched), org: org({ chemistry: 30, reputation: 90 }), record: { wins: 50, losses: 20, streak: -6 }, playerMood: mood([["p3", 10, 10], ["p1", 40]]) });
    expect(kindsOf(w, "SPRING")).toEqual(["COMMUNITY", "MENTORSHIP", "PROSPECT_PUSH", "RETIREMENT_THOUGHTS"]);
    expect(kindsOf({ ...w, phase: "REGULAR_SEASON", date: "2026-06-01" })).toEqual(expect.arrayContaining(["CLUBHOUSE_CRITICISM", "DUGOUT_SPAT", "MANAGER_INTEREST", "TEAM_DINNER", "TRADE_REQUEST"]));
  });

  it("everything it writes reads cleanly: no gendered words, no wrong articles, nothing undefined", () => {
    const extra = [
      player("v1", { name: "Hal Duran", position: "DH", role: "BENCH", personality: "VETERAN_MENTOR", age: 39 }),
      player("k1", { name: "Jace Moreno", position: "SS", role: "PROSPECT", rosterStatus: "MINORS", personality: "YOUNG_AMBITIOUS", isProspect: true, overall: 66 }),
      player("k2", { name: "Ava Quinn", position: "LF", role: "BENCH", personality: "COMPETITIVE_STAR", isRookie: true }),
      player("c1", { name: "Lou Ferris", position: "2B", role: "STARTER", personality: "CLUBHOUSE_CLOWN" }),
      player("i1", { name: "Oz Ito", position: "UT", role: "LONG_RELIEF", personality: "EMOTIONAL", isRookie: true }),
      player("u1", { name: "Bo Ueda", position: "UT", role: "PROSPECT", rosterStatus: "MINORS", personality: "MEDIA_DARLING", isProspect: true, overall: 70 }),
      player("o1", { name: "Ari Ochoa", position: "OF", role: "PROSPECT", rosterStatus: "MINORS", personality: "EGO_STAR", isRookie: true, overall: 64 }),
    ];
    const events = [sys("ROLE_CHANGED", "2026-05-20", "role:p3:1", { playerId: "p3", from: "STARTER", to: "BENCH" }), sys("PLAYER_HOT", "2026-05-31", "hot:p1:1", { playerId: "p1" })];
    const worlds = [
      world({ players: roster(...extra), events, org: org({ chemistry: 40, reputation: 80 }), record: { wins: 45, losses: 25, streak: -5 }, playerMood: mood([["p3", 20, 20], ["p1", 40], ["k2", 40], ["i1", 40]]) }),
      ...[3, 8, 11, 18].map((streak) => world({ players: roster(...extra), events, org: org({ chemistry: 70 }), record: { wins: 45, losses: 25, streak } })),
      ...[-4, -8, -11].map((streak) => world({ players: roster(...extra), events, org: org({ chemistry: 40 }), record: { wins: 25, losses: 45, streak }, playerMood: mood([["p1", 40], ["p3", 40]]) })),
      world({ phase: "PRESEASON", date: "2026-03-01", players: roster(...extra) }),
    ];
    const seen = new Set<string>();
    for (const w of worlds) {
      for (const c of candidates(w, w.phase === "PRESEASON" ? "SPRING" : "SEASON")) {
        seen.add(c.kind);
        for (let k = 0; k < 4; k++) {
          const b = c.build(createRng("prose", k, c.kind, c.playerId ?? ""));
          for (const text of [b.title, b.text, ...b.effects.map((e) => e.reason)]) {
            expect(text, text).not.toMatch(GENDERED);
            expect(text, text).not.toMatch(/undefined|null|NaN|\[object/);
            expect(fixArticles(text), text).toBe(text);
          }
          for (const e of b.effects) {
            expect(e.delta).not.toBe(0);
            expect(e.teamId).toBeNull();
          }
        }
      }
    }
    expect(Array.from(seen).sort()).toEqual(Object.keys(RANDOM_EVENT_KINDS).sort());
  });
});

// ---------------------------------------------------------------------------
// Unexpected events: not constantly

describe("unexpected events: not constantly, and never the same story twice", () => {
  const cand = (kind: RandomEventKind, playerId: string | null, otherPlayerId: string | null = null) => ({ kind, playerId, otherPlayerId, weight: 1, sourceKey: null, build: () => ({ title: "", text: "", importance: 1, effects: [] }) });
  const allowed = (date: string, past: ArcEvent[], c: ReturnType<typeof cand>) => {
    const w = world({ date, events: past });
    return eventTest.allowedByHistory(w, eventTest.history(w), c);
  };

  it("season limits, cooldowns, once per player (or pair), and a rest for anyone just in the news", () => {
    // Two trade requests a season at most.
    const two = [pastEvent("2026-04-20", "TRADE_REQUEST", "p1"), pastEvent("2026-05-01", "TRADE_REQUEST", "p2")];
    expect(allowed("2026-07-01", two, cand("TRADE_REQUEST", "p3"))).toBe(false);
    expect(allowed("2026-07-01", two.slice(1), cand("TRADE_REQUEST", "p3"))).toBe(true);
    expect(allowed("2026-07-01", two.slice(1), cand("TRADE_REQUEST", "p2"))).toBe(false); // once per player
    // One manager rumor a season.
    expect(allowed("2026-09-01", [pastEvent("2026-06-01", "MANAGER_INTEREST", null)], cand("MANAGER_INTEREST", null))).toBe(false);
    // A month between team dinners.
    expect(allowed("2026-06-29", [pastEvent("2026-05-31", "TEAM_DINNER", "p2")], cand("TEAM_DINNER", "p4"))).toBe(false);
    expect(allowed("2026-06-30", [pastEvent("2026-05-31", "TEAM_DINNER", "p2")], cand("TEAM_DINNER", "p4"))).toBe(true);
    // Community work: once per player, a few weeks apart.
    expect(allowed("2026-07-01", [pastEvent("2026-05-01", "COMMUNITY", "p1")], cand("COMMUNITY", "p1"))).toBe(false);
    expect(allowed("2026-07-01", [pastEvent("2026-05-01", "COMMUNITY", "p1")], cand("COMMUNITY", "p2"))).toBe(true);
    expect(allowed("2026-05-20", [pastEvent("2026-05-01", "COMMUNITY", "p1")], cand("COMMUNITY", "p2"))).toBe(false);
    // The same pair, in either order.
    expect(allowed("2026-07-01", [pastEvent("2026-05-01", "DUGOUT_SPAT", "p3", "p1")], cand("DUGOUT_SPAT", "p1", "p3"))).toBe(false);
    expect(allowed("2026-07-01", [pastEvent("2026-05-01", "DUGOUT_SPAT", "p3", "p1")], cand("DUGOUT_SPAT", "p1", "p4"))).toBe(true);
    // Ten days off for anyone in a story, of any kind (as either player).
    expect(allowed("2026-06-05", [pastEvent("2026-05-27", "CELEBRATION", "p1")], cand("VIRAL_MOMENT", "p1"))).toBe(false);
    expect(allowed("2026-06-06", [pastEvent("2026-05-27", "CELEBRATION", "p1")], cand("VIRAL_MOMENT", "p1"))).toBe(true);
    expect(allowed("2026-06-05", [pastEvent("2026-05-27", "MENTORSHIP", "p2", "p1")], cand("VIRAL_MOMENT", "p1"))).toBe(false);
    // Only what happened by the day counts.
    expect(allowed("2026-06-05", [pastEvent("2026-06-10", "COMMUNITY", "p1")], cand("COMMUNITY", "p1"))).toBe(true);
  });

  it("a whole season at the maximum keeps every limit, one event a day at most", () => {
    const extra = [
      player("v1", { name: "Hal Duran", position: "DH", role: "BENCH", personality: "VETERAN_MENTOR", age: 39 }),
      player("k1", { name: "Jace Moreno", position: "SS", role: "PROSPECT", rosterStatus: "MINORS", personality: "YOUNG_AMBITIOUS", isProspect: true, overall: 66 }),
      player("c1", { name: "Lou Ferris", position: "2B", role: "STARTER", personality: "CLUBHOUSE_CLOWN" }),
      player("r1", { name: "Nico Bell", position: "CF", role: "STARTER", isRookie: true }),
      player("x1", { name: "Kit Lowe", position: "LF", role: "BENCH", personality: "EMOTIONAL" }),
    ];
    let w = world({
      players: roster(...extra),
      settings: settings({ randomEventFrequency: 100 }),
      org: org({ chemistry: 40, reputation: 80 }),
      record: { wins: 50, losses: 30, streak: -5 },
      playerMood: mood([["p3", 20, 20], ["x1", 20, 20], ["p1", 40], ["c1", 45]]),
      events: [sys("ROLE_CHANGED", "2026-03-30", "role:p3:1", { playerId: "p3", from: "STARTER", to: "BENCH" })],
    });
    const plans: RandomEventPlan[] = [];
    for (const date of dateRange("2026-03-26", "2026-09-27")) {
      const plan = planRandomEvent({ ...w, date });
      if (!plan) continue;
      plans.push(plan);
      w = { ...w, events: [...w.events, pastEvent(plan.date, plan.kind, plan.playerId, plan.otherPlayerId)] };
    }
    expect(plans.length).toBeGreaterThan(15);
    expect(new Set(plans.map((p) => p.date)).size).toBe(plans.length);
    const count = (k: RandomEventKind) => plans.filter((p) => p.kind === k).length;
    expect(count("TRADE_REQUEST")).toBeLessThanOrEqual(2);
    expect(count("MANAGER_INTEREST")).toBeLessThanOrEqual(1);
    for (const [i, a] of plans.entries()) {
      for (const b of plans.slice(i + 1)) {
        const ids = [a.playerId, a.otherPlayerId].filter(Boolean);
        if (ids.some((id) => id === b.playerId || id === b.otherPlayerId)) expect(diffDays(a.date, b.date), `${a.kind} ${a.date} / ${b.kind} ${b.date}`).toBeGreaterThanOrEqual(10);
        if (a.kind === b.kind && a.kind === "TEAM_DINNER") expect(diffDays(a.date, b.date)).toBeGreaterThanOrEqual(30);
        if (a.kind === b.kind && a.kind !== "TEAM_DINNER" && a.kind !== "MANAGER_INTEREST") {
          expect([a.playerId, a.otherPlayerId].sort().join(), `${a.kind} twice for the same people`).not.toBe([b.playerId, b.otherPlayerId].sort().join());
        }
      }
    }
    // A variety of stories, not one kind over and over.
    expect(new Set(plans.map((p) => p.kind)).size).toBeGreaterThanOrEqual(6);
  });

  it("the kind is chosen first, so one many players qualify for doesn't crowd out the rest", () => {
    const many = Array.from({ length: 20 }, (_, i) => player(`q${i}`, { name: `Pat Q${i}`, position: "LF", role: "BENCH" }));
    const w = world({ players: roster(...many), record: { wins: 45, losses: 25, streak: 1 }, org: org({ reputation: 80 }), settings: settings({ randomEventFrequency: 100 }) });
    expect(kindsOf(w)).toEqual(["COMMUNITY", "MANAGER_INTEREST"]);
    const picks = Array.from({ length: 600 }, (_, i) => planRandomEvent({ ...w, seed: `seed-${i}` })).filter((p): p is RandomEventPlan => Boolean(p));
    expect(picks.length).toBeGreaterThan(100);
    const share = picks.filter((p) => p.kind === "MANAGER_INTEREST").length / picks.length;
    // Equal kind weights: about half (by candidate count it would be 1 in 26).
    expect(share).toBeGreaterThan(0.35);
    expect(share).toBeLessThan(0.65);
  });
});

// ---------------------------------------------------------------------------
// Trade rumors: starting

describe("trade rumors: when they start and what they say", () => {
  it("only from spring training up to the deadline", () => {
    const at = (phase: string, date: string) => rumorSeason({ phase, date, startDate: "2026-03-26", tradeDeadline: "2026-07-31", regularSeasonEnd: "2026-09-27" });
    expect(at("PRESEASON", "2026-03-01")).toBe("SPRING");
    expect(at("PRESEASON", "2026-02-01")).toBeNull();
    expect(at("REGULAR_SEASON", "2026-05-01")).toBe("SEASON");
    expect(at("REGULAR_SEASON", "2026-07-31")).toBe("SEASON");
    expect(at("REGULAR_SEASON", "2026-08-01")).toBeNull();
    expect(at("OFFSEASON", "2026-12-01")).toBeNull();
  });

  it("rare early, constant in the last two weeks, none after the deadline; the slider and the private plan scale it", () => {
    const at = (date: string, f = 50, stance: string | null = null) => startChance(world({ date, settings: settings({ tradeRumorFrequency: f }) }), stance);
    expect(at("2026-06-01")).toBeCloseTo(0.035, 10); // 60 days out
    expect(at("2026-07-10")).toBeCloseTo(0.07, 10); // 21 days out
    expect(at("2026-07-20")).toBeCloseTo(0.16, 10); // 11 days out
    expect(at("2026-08-01")).toBe(0);
    expect(startChance(world({ phase: "PRESEASON", date: "2026-03-01" }), null)).toBeCloseTo(0.02, 10);
    expect(at("2026-07-20", 100)).toBeCloseTo(0.32, 10);
    expect(at("2026-07-20", 0)).toBe(0);
    expect(at("2026-07-20", 50, "STAND_PAT")).toBeCloseTo(0.096, 10);
    expect(at("2026-07-20", 50, "BUY")).toBeCloseTo(0.192, 10);
    expect(at("2026-07-20", 50, "LISTEN")).toBeCloseTo(0.192, 10);
    expect(maxOpen(world({ date: "2026-06-01" }))).toBe(2);
    expect(maxOpen(world({ date: "2026-07-05" }))).toBe(3);
    expect(maxOpen(world({ date: "2026-07-20" }))).toBe(4);
  });

  it("what fills a need", () => {
    expect(fillsNeed("SP", "SP")).toBe(true);
    expect(fillsNeed("SP", "RP")).toBe(false);
    expect(fillsNeed("RP", "RP")).toBe(true);
    expect(fillsNeed("C", "C")).toBe(true);
    expect(fillsNeed("IF", "SS")).toBe(true);
    expect(fillsNeed("IF", "UT")).toBe(true);
    expect(fillsNeed("IF", "LF")).toBe(false);
    expect(fillsNeed("OF", "CF")).toBe(true);
    expect(fillsNeed("OF", "UT")).toBe(true);
    expect(fillsNeed("BAT", "DH")).toBe(true);
    expect(fillsNeed("BAT", "C")).toBe(true);
    expect(fillsNeed("BAT", "SP")).toBe(false);
    expect(fillsNeed(null, "SP")).toBe(false);
    expect(fillsNeed("XX", "SP")).toBe(false);
  });

  it("other clubs ask about players for reasons in the logged situation: a contract year, a trade request, a seller's veterans", () => {
    const vets = [
      player("o1", { name: "Gus Hale", position: "3B", role: "STARTER", age: 33, contractExpiresAfter: 2026 }),
      player("o2", { name: "Jo Price", position: "LF", role: "STARTER", age: 31 }),
      player("r1", { name: "Nico Bell", position: "CF", role: "STARTER", isRookie: true }),
      player("m1", { name: "Dee Rossi", position: "C", role: "DEPTH", rosterStatus: "MINORS" }),
      player("n1", { name: "Lee Fox", position: "2B", role: "STARTER", age: 29 }),
    ];
    const request = sys("RANDOM_EVENT", "2026-05-15", "random:s2026:2026-05-15", { kind: "TRADE_REQUEST", playerId: "p3" });
    const trade = sys("TRADE_MADE", "2026-05-25", "txn:t1", { acquired: ["n1"], sent: [] });
    const open: RumorLite[] = [{ id: "ru1", playerId: "p5", subjectLabel: "Theo Park", direction: "SHOPPING", need: null, credibility: 60, status: "RUMOR", date: "2026-05-20", lastUpdate: "2026-05-20", linkedTeamIds: [], journalistId: null }];
    const contender = world({ players: roster(...vets), events: [request, trade] });
    const picks = rumorTest.shoppingCandidates(contender, open);
    // Not rookies, prospects, players in the minors, players who just arrived or players already in a rumor.
    expect(picks.map((s) => s.player.id)).toEqual(["o1", "o2", "p1", "p2", "p3", "p4"]);
    const by = new Map(picks.map((s) => [s.player.id, s]));
    expect(by.get("o1")).toMatchObject({ weight: 4, motivation: "Gus Hale's contract runs out after this season, and contenders like a player they can rent for the stretch run." });
    expect(by.get("p3")).toMatchObject({ weight: 7, motivation: "Rico Vance asked for a trade on May 15." });
    expect(by.get("o2")).toMatchObject({ weight: 1, motivation: "Rival clubs have been asking about Jo Price." });
    expect(by.get("p4")?.weight).toBeCloseTo(0.3, 10); // a contender doesn't shop its ace
    // A seller listens on veterans and takes calls on its best players.
    const seller = { ...contender, designation: "REBUILD" as const, record: { wins: 22, losses: 34, streak: -2 } };
    const sp = new Map(rumorTest.shoppingCandidates(seller, open).map((s) => [s.player.id, s]));
    expect(sp.get("o2")).toMatchObject({ weight: 3, motivation: "At 22-34, the Red Sox could be willing to listen on veterans." });
    expect(sp.get("p4")).toMatchObject({ weight: 5, motivation: "At 22-34, the Red Sox could be willing to listen on veterans." });
    expect(sp.get("p1")?.motivation).toBe("Rival clubs have been asking about Eli Stone.");
    // An unhappy player draws more calls.
    expect(rumorTest.shoppingCandidates({ ...contender, playerMood: mood([["o2", 30]]) }, open).find((s) => s.player.id === "o2")?.weight).toBe(2);
  });

  it("what the club is said to want follows its holes: an injured starter, the late innings, the lineup, a thin rotation", () => {
    const rng = () => createRng("need");
    const injury = (playerId: string, severity = "IL_15") => ({ id: `i-${playerId}`, playerId, severity, description: "Strain", date: "2026-05-28", expectedReturnDate: null });
    const rotation = Array.from({ length: 4 }, (_, i) => player(`s${i}`, { name: `Sal Arm${i}`, position: "SP", role: "ROTATION" }));
    const w = world({ players: roster(...rotation) }); // the ace plus four starters
    const need = (over: Partial<InteractionWorld>, open: RumorLite[] = []) => rumorTest.targetNeed({ ...w, ...over }, open, rng());
    expect(need({ injuries: [injury("p4")] })).toEqual({ need: "SP", motivation: "With Cal Burke on the 15-day injured list, the rotation is short." });
    expect(need({ injuries: [injury("p5", "IL_60")] })).toEqual({ need: "RP", motivation: "With Theo Park on the 60-day injured list, the late innings are unsettled." });
    // Day-to-day doesn't leave a hole.
    expect(need({ injuries: [injury("p4", "DAY_TO_DAY")] }).motivation).not.toContain("Cal Burke");
    const blown = [sys("BLOWN_SAVE", "2026-05-20", "bs1", { playerId: "p5" }), sys("CLOSER_STRUGGLES", "2026-05-29", "cs1", { playerId: "p5" })];
    expect(need({ events: blown })).toEqual({ need: "RP", motivation: "The bullpen has had trouble holding late leads lately." });
    expect(need({ events: blown.slice(1) }).motivation).not.toBe("The bullpen has had trouble holding late leads lately.");
    expect(need({ injuries: [injury("p3")] })).toEqual({ need: "IF", motivation: "With Rico Vance on the 15-day injured list, the lineup has a hole." });
    expect(need({ injuries: [injury("p1")] })).toEqual({ need: "OF", motivation: "With Eli Stone on the 15-day injured list, the lineup has a hole." });
    expect(rumorTest.targetNeed(world(), [], rng())).toEqual({ need: "SP", motivation: "The rotation is thin." });
    // Something already rumored isn't rumored again: the next hole is.
    const wantSp: RumorLite = { id: "t1", playerId: null, subjectLabel: "a front-line starter", direction: "TARGET", need: "SP", credibility: 60, status: "RUMOR", date: "2026-05-30", lastUpdate: "2026-05-30", linkedTeamIds: [], journalistId: null };
    expect(need({ injuries: [injury("p4"), injury("p5")] }, [wantSp]).need).toBe("RP");
    // Nothing specific: a general wish to add, with the record when there is one.
    const general = need({});
    expect(["SP", "RP", "BAT"]).toContain(general.need);
    expect(general.motivation).toBe("At 30-26, the front office is said to want reinforcements.");
    expect(need({ record: { wins: 5, losses: 4, streak: 1 } }).motivation).toBe("The front office is said to want reinforcements.");
  });

  it("the manager's words at the podium: the last public lean, and what was said about a rumored player since the last update", () => {
    expect(rumorTest.publicLean(world({ events: [press("2026-05-20", [{ claim: "BUY_AT_DEADLINE" }]), press("2026-05-28", [{ claim: "SELL_AT_DEADLINE" }])] }))).toBe("SELL");
    expect(rumorTest.publicLean(world({ events: [press("2026-05-28", [{ claim: "BUY_AT_DEADLINE" }])] }))).toBe("BUY");
    expect(rumorTest.publicLean(world({ events: [press("2026-05-10", [{ claim: "BUY_AT_DEADLINE" }])] }))).toBeNull(); // more than three weeks ago

    const r: RumorLite = { id: "ru1", playerId: "p1", subjectLabel: "Eli Stone", direction: "SHOPPING", need: null, credibility: 60, status: "RUMOR", date: "2026-05-25", lastUpdate: "2026-05-28", linkedTeamIds: [], journalistId: null };
    const said = (claims: Array<{ claim: string; playerId?: string | null }>, date = "2026-05-30") => rumorTest.podium(world({ events: [press(date, claims)] }), r);
    expect(said([{ claim: "NO_TRADE", playerId: "p1" }])).toBe("COOL");
    expect(said([{ claim: "DISMISS_RUMOR", playerId: "p1" }])).toBe("COOL");
    expect(said([{ claim: "CONFIRM_INTEREST", playerId: "p1" }])).toBe("HEAT");
    expect(said([{ claim: "NO_TRADE", playerId: "p2" }])).toBeNull();
    expect(said([{ claim: "NO_TRADE", playerId: "p1" }], "2026-05-27")).toBeNull(); // before the last update
    expect(rumorTest.podium(world({ events: [press("2026-05-30", [{ claim: "NO_TRADE", playerId: "p1" }])] }), { ...r, playerId: null })).toBeNull();
  });

  it("a new rumor names a real reporter, other clubs, and a subject grounded in the roster", () => {
    const w = world({ settings: settings({ tradeRumorFrequency: 100 }) });
    const starts: RumorStart[] = [];
    for (let i = 0; i < 400; i++) {
      const s = planRumorDay({ ...w, seed: `s${i}`, date: "2026-07-20" }, { stance: null }).start;
      if (s) starts.push(s);
    }
    expect(starts.length).toBeGreaterThan(80);
    const shopping = starts.filter((s) => s.direction === "SHOPPING");
    const target = starts.filter((s) => s.direction === "TARGET");
    expect(shopping.length).toBeGreaterThan(10);
    expect(target.length).toBeGreaterThan(10);
    for (const s of starts) {
      expect(s.dedupeKey).toBe("rumor:s2026:2026-07-20");
      expect(s.date).toBe("2026-07-20");
      expect(s.credibility).toBeGreaterThanOrEqual(20);
      expect(s.credibility).toBeLessThanOrEqual(95);
      const j = JOURNALISTS.find((x) => x.id === s.journalistId)!;
      expect(s.outletName).toBe(j.outletName);
      expect(s.linkedTeamIds).not.toContain("BOS");
      for (const id of s.linkedTeamIds) expect(TEAMS.has(id)).toBe(true);
      expect(s.motivation.length).toBeGreaterThan(10);
      expect(s.motivation).not.toMatch(GENDERED);
    }
    for (const s of shopping) {
      const p = w.players.get(s.playerId!)!;
      expect(s).toMatchObject({ subjectLabel: p.name, need: null });
      expect(s.linkedTeamIds.length).toBeGreaterThanOrEqual(1);
      expect(s.linkedTeamIds.length).toBeLessThanOrEqual(2);
      expect([35, 45, 55, 65]).toContain(s.significance);
    }
    for (const s of target) {
      expect(s.playerId).toBeNull();
      expect(Object.keys(RUMOR_NEEDS)).toContain(s.need);
      // A kind of player, never a named player on another club.
      for (const p of w.players.values()) expect(s.subjectLabel).not.toContain(p.lastName);
      expect(s.subjectLabel).toMatch(/^(a|an) |^bullpen help$/);
      expect(s.linkedTeamIds.length).toBeLessThanOrEqual(1);
      expect([30, 40]).toContain(s.significance);
    }
    // The insider at the rumor-focused outlet breaks the most.
    const byJ = (id: string) => starts.filter((s) => s.journalistId === id).length;
    expect(byJ("j1")).toBeGreaterThan(byJ("j2"));
    expect(byJ("j1")).toBeGreaterThan(byJ("j3"));
    // Without reporters on file, a league source with middling credibility.
    const anon = planRumorDayUntilStart({ ...w, journalists: [] });
    expect(anon).toMatchObject({ journalistId: null, outletName: "a league source" });
    expect(anon.credibility).toBeGreaterThanOrEqual(35);
    expect(anon.credibility).toBeLessThanOrEqual(55);
  });

  it("which way the talk goes follows the club: sellers get calls about players, buyers get linked to players; nobody to shop means it's about buying", () => {
    const share = (w: InteractionWorld, stance: string | null) => {
      const starts = Array.from({ length: 500 }, (_, i) => planRumorDay({ ...w, seed: `d${i}`, date: "2026-07-20" }, { stance }).start).filter((s): s is RumorStart => Boolean(s));
      return starts.filter((s) => s.direction === "SHOPPING").length / starts.length;
    };
    const f = settings({ tradeRumorFrequency: 100 });
    const seller = world({ designation: "REBUILD", record: { wins: 40, losses: 60, streak: -3 }, settings: f });
    const buyer = world({ designation: "WIN_NOW", record: { wins: 60, losses: 40, streak: 3 }, settings: f });
    expect(share(seller, "SELL")).toBeGreaterThan(0.75);
    expect(share(buyer, "BUY")).toBeLessThan(0.25);
    expect(share(seller, "SELL")).toBeGreaterThan(share(seller, null));
    const nobody = world({ settings: f, players: new Map(ROSTER.map((p) => [p.id, { ...p, isRookie: true }])) });
    expect(share(nobody, "SELL")).toBe(0);
  });

  it("a player who asked out is the one other clubs ask about", () => {
    const request = sys("RANDOM_EVENT", "2026-07-01", "random:s2026:2026-07-01", { kind: "TRADE_REQUEST", playerId: "p3" });
    const w = world({ events: [request], settings: settings({ tradeRumorFrequency: 100 }) });
    const shopped = Array.from({ length: 400 }, (_, i) => planRumorDay({ ...w, seed: `r${i}`, date: "2026-07-20" }, { stance: null }).start).filter((s): s is RumorStart => s?.direction === "SHOPPING");
    const p3 = shopped.filter((s) => s.playerId === "p3");
    expect(p3.length / shopped.length).toBeGreaterThan(0.4);
    expect(p3[0].motivation).toBe("Rico Vance asked for a trade on July 1.");
  });

  it("starts follow the calendar: more in the last two weeks, none once too many are open or the slider is off", () => {
    const w = world({ settings: settings({ tradeRumorFrequency: 100 }) });
    const starts = (from: string, to: string, over: Partial<InteractionWorld> = {}) => dateRange(from, to).filter((date) => planRumorDay({ ...w, ...over, date }, { stance: null }).start).length;
    const early = starts("2026-04-15", "2026-06-14"); // two months
    const late = starts("2026-07-18", "2026-07-31"); // two weeks
    expect(late).toBeGreaterThan(early / 4);
    expect(late).toBeGreaterThanOrEqual(2);
    expect(starts("2026-08-01", "2026-09-27")).toBe(0);
    expect(starts("2026-04-01", "2026-07-31", { settings: settings({ tradeRumorFrequency: 0 }) })).toBe(0);
    const open = (n: number): RumorLite[] =>
      Array.from({ length: n }, (_, i) => ({ id: `o${i}`, playerId: null, subjectLabel: "bullpen help", direction: "TARGET", need: "RP", credibility: 60, status: "RUMOR", date: "2026-07-17", lastUpdate: "2026-07-17", linkedTeamIds: [], journalistId: null }));
    expect(starts("2026-07-18", "2026-07-31", { rumors: open(4) })).toBe(0);
    expect(starts("2026-07-18", "2026-07-31", { rumors: open(3) })).toBeGreaterThan(0);
  });
});

/** The first start over a run of seeds. */
function planRumorDayUntilStart(w: InteractionWorld): RumorStart {
  for (let i = 0; i < 500; i++) {
    const s = planRumorDay({ ...w, seed: `u${i}`, date: "2026-07-20" }, { stance: null }).start;
    if (s) return s;
  }
  throw new Error("no rumor started");
}

// ---------------------------------------------------------------------------
// Trade rumors: developing and ending

describe("trade rumors: how they develop and end", () => {
  const rumor = (over: Partial<RumorLite> = {}): RumorLite => ({
    id: "ru1",
    playerId: "p1",
    subjectLabel: "Eli Stone",
    direction: "SHOPPING",
    need: null,
    credibility: 60,
    status: "RUMOR",
    date: "2026-05-20",
    lastUpdate: "2026-05-20",
    linkedTeamIds: ["NYY"],
    journalistId: "j1",
    ...over,
  });
  const updates = (w: InteractionWorld, stance: string | null = null) => planRumorDay(w, { stance }).updates;

  it("the deadline settles every open rumor, as of the day after it", () => {
    const target = rumor({ id: "ru2", playerId: null, subjectLabel: "a veteran starting pitcher", direction: "TARGET", need: "SP" });
    const day = planRumorDay(world({ date: "2026-08-05", rumors: [rumor(), target] }), { stance: null });
    expect(day.start).toBeNull();
    expect(day.updates).toEqual([
      { rumorId: "ru1", date: "2026-08-01", status: "STAYED", outcome: "STAYED", statusLabel: "Stayed put", text: "The deadline passed, and Eli Stone is still with the Red Sox.", significance: 25 },
      { rumorId: "ru2", date: "2026-08-01", status: "DEAD", outcome: "DEADLINE", statusLabel: "Deadline passed", text: "The deadline passed without a deal for a veteran starting pitcher.", significance: 10 },
    ]);
  });

  it("ends when the player leaves the club or gets badly hurt", () => {
    const w = world({ rumors: [rumor({ playerId: "gone", subjectLabel: "Ira Gone" })] });
    expect(updates(w)).toEqual([{ rumorId: "ru1", date: "2026-06-01", status: "DEAD", outcome: "GONE", statusLabel: "No longer with the club", text: "Ira Gone is no longer with the Red Sox, so the talk is over.", significance: 15 }]);
    const hurt = (severity: string) => world({ rumors: [rumor()], injuries: [{ id: "i1", playerId: "p1", severity, description: "Torn ligament", date: "2026-05-31", expectedReturnDate: null }] });
    expect(updates(hurt("SEASON_ENDING"))[0]).toMatchObject({ status: "DEAD", outcome: "INJURED", statusLabel: "Off the market", text: "Eli Stone is out for the season, which takes Stone off the market." });
    expect(updates(hurt("IL_60"))[0]).toMatchObject({ outcome: "INJURED" });
    for (const u of updates(hurt("IL_15"))) expect(u.outcome).not.toBe("INJURED");
  });

  it("the manager's words at the podium cool it or heat it at once", () => {
    const base = world({ rumors: [rumor({ lastUpdate: "2026-05-31" })] });
    const cooled = updates({ ...base, events: [press("2026-05-31", [{ claim: "NO_TRADE", playerId: "p1" }])] });
    expect(cooled).toEqual([{ rumorId: "ru1", date: "2026-06-01", status: "COOLING", outcome: null, statusLabel: "Cooling off", text: "After Sam Ortiz's comments, the talk around Eli Stone has cooled.", significance: 20 }]);
    const heated = updates({ ...base, events: [press("2026-06-01", [{ claim: "CONFIRM_INTEREST", playerId: "p1" }])] });
    expect(heated[0]).toMatchObject({ status: "HEATING_UP", text: "Sam Ortiz acknowledged the interest, and the talk around Eli Stone has picked up." });
    // Already cooling: saying it again changes nothing.
    expect(updates({ ...base, rumors: [rumor({ status: "COOLING", lastUpdate: "2026-05-31" })], events: [press("2026-05-31", [{ claim: "NO_TRADE", playerId: "p1" }])] })).toEqual([]);
    // Nothing new on the day of an update.
    expect(updates({ ...base, rumors: [rumor({ lastUpdate: "2026-06-01" })], events: [press("2026-06-01", [{ claim: "NO_TRADE", playerId: "p1" }])] })).toEqual([]);
  });

  it("a rumor that has cooled for five days dies: nothing to it if the source was shaky, otherwise it faded", () => {
    const cooling = (credibility: number, lastUpdate = "2026-05-27") => world({ rumors: [rumor({ status: "COOLING", credibility, lastUpdate })] });
    expect(updates(cooling(40))).toEqual([{ rumorId: "ru1", date: "2026-06-01", status: "DEAD", outcome: "FALSE", statusLabel: "Nothing to it", text: "The report about Eli Stone doesn't appear to have had much behind it.", significance: 15 }]);
    expect(updates(cooling(60))).toEqual([{ rumorId: "ru1", date: "2026-06-01", status: "DEAD", outcome: "FADED", statusLabel: "Died down", text: "The talk around Eli Stone has died down.", significance: 15 }]);
    for (const u of updates(cooling(60, "2026-05-28"))) expect(u.outcome).toBeNull();
  });

  it("a whole rumor's life: an update at most every other day, one ending, nothing after it, settled by the deadline at the latest", () => {
    const lives = new Set<string>();
    for (let i = 0; i < 60; i++) {
      const started = addDays("2026-05-02", i % 30);
      let r = rumor({ id: `life${i}`, credibility: 30 + i, date: started, lastUpdate: started, direction: i % 2 ? "SHOPPING" : "TARGET", playerId: i % 2 ? "p1" : null, subjectLabel: i % 2 ? `Eli Stone (${i})` : `a veteran bat (${i})` });
      const history: Array<{ date: string; status: string; outcome: string | null }> = [];
      for (const date of dateRange("2026-06-02", "2026-08-10")) {
        const day = planRumorDay(world({ date, rumors: [r] }), { stance: i % 3 === 0 ? "STAND_PAT" : i % 3 === 1 ? "BUY" : null });
        expect(day.updates.length).toBeLessThanOrEqual(1);
        const u = day.updates[0];
        if (!u) continue;
        history.push({ date: u.date, status: u.status, outcome: u.outcome });
        if (u.outcome) break;
        expect(u.status).not.toBe(r.status);
        r = { ...r, status: u.status, lastUpdate: u.date };
      }
      lives.add(JSON.stringify(history));
      const ends = history.filter((h) => h.outcome);
      expect(ends.length, `rumor ${i}`).toBe(1);
      expect(history.at(-1)!.outcome).not.toBeNull();
      expect(history.at(-1)!.date <= "2026-08-01").toBe(true);
      for (let k = 1; k < history.length; k++) {
        if (history[k].date > "2026-07-31") continue;
        expect(diffDays(history[k - 1].date, history[k].date)).toBeGreaterThanOrEqual(2);
      }
    }
    // Many different lives (some legitimately alike: no news, then the deadline), not a handful repeated.
    expect(lives.size).toBeGreaterThan(25);
  });

  it("how a rumor develops depends on what it is, not on where it's stored", () => {
    const w = (id: string) => world({ date: "2026-07-25", rumors: [rumor({ id, lastUpdate: "2026-07-01" })] });
    const days = dateRange("2026-07-02", "2026-07-30");
    const a = days.map((date) => planRumorDay({ ...w("row-1"), date }, { stance: null }).updates.map((u) => ({ ...u, rumorId: "" })));
    const b = days.map((date) => planRumorDay({ ...w("row-2"), date }, { stance: null }).updates.map((u) => ({ ...u, rumorId: "" })));
    expect(a.flat().length).toBeGreaterThan(0);
    expect(b).toEqual(a);
  });

  it("an ending frees a slot for a new rumor the same day", () => {
    const f = settings({ tradeRumorFrequency: 100 });
    const busy = [rumor({ id: "a", playerId: "p1", lastUpdate: "2026-05-31" }), rumor({ id: "b", playerId: "p2", subjectLabel: "Max Webb", lastUpdate: "2026-05-31" })];
    const freed = [busy[0], rumor({ id: "b", playerId: "gone", subjectLabel: "Ira Gone", lastUpdate: "2026-05-31" })];
    let startsBusy = 0;
    let startsFreed = 0;
    for (let i = 0; i < 300; i++) {
      if (planRumorDay(world({ seed: `f${i}`, rumors: busy, settings: f }), { stance: null }).start) startsBusy++;
      if (planRumorDay(world({ seed: `f${i}`, rumors: freed, settings: f }), { stance: null }).start) startsFreed++;
    }
    expect(startsBusy).toBe(0);
    expect(startsFreed).toBeGreaterThan(0);
  });

  it("the same world on the same day gives the same rumor news", () => {
    const w = world({ date: "2026-07-25", rumors: [rumor({ lastUpdate: "2026-07-20" })], settings: settings({ tradeRumorFrequency: 100 }) });
    expect(planRumorDay(w, { stance: "SELL" })).toEqual(planRumorDay(w, { stance: "SELL" }));
  });

  it("the private plan never shows up in what's written", () => {
    const f = settings({ tradeRumorFrequency: 100 });
    for (const stance of ["BUY", "SELL", "STAND_PAT", "LISTEN"]) {
      for (let i = 0; i < 100; i++) {
        const day = planRumorDay(world({ seed: `p${i}`, date: addDays("2026-07-01", i % 30), rumors: [rumor({ lastUpdate: "2026-06-20" })], settings: f }), { stance });
        const texts = [day.start?.motivation ?? "", day.start?.subjectLabel ?? "", ...day.updates.map((u) => u.text)];
        for (const t of texts) expect(t).not.toMatch(/stand pat|standing pat|the plan|Dana Cole|Pat Rivera|meeting|\bbuy(ing)?\b|\bsell(ing)?\b|\blisten\b/i);
      }
    }
  });
});

// ---------------------------------------------------------------------------
// Coverage of the daily cycle

describe("coverage of the daily cycle: rumors and unexpected events, always labeled", () => {
  const FICTION = "Fiction in your universe: generated by the app, not something from your game";
  const ww = (over: Parameters<typeof writerWorld>[3] = {}) => {
    const players = new Map([["clo", player("clo", { name: "Rafael Pena", position: "RP", role: "CLOSER", overall: 82 })]]);
    return writerWorld(makeInput([], { players }), [], new Map(), over);
  };
  const ev = (type: string, facts: ArcEvent["facts"], display: ArcEvent["display"] = {}) =>
    actionEvent({ type, date: "2026-07-20", dedupeKey: `${type}:${String(facts.rumorId ?? facts.kind)}`, facts, display, origin: "SYSTEM", playerIds: typeof facts.playerId === "string" ? [facts.playerId] : [] });
  const plain = (t: string) => stripVerbatim(t);

  it("a rumor about a kind of player reads as the club's search, with the clubs it talked to, never as someone on another club", () => {
    const e = ev("RUMOR_STARTED", { rumorId: "t1", playerId: null, direction: "TARGET", credibility: 75, need: "SP" }, { subject: "a front-line starter", outlet: "The Dugout Wire", linkedTeams: ["Nationals"], motivation: "The rotation is thin." });
    const [a] = writeActionArticles(ww(), e);
    expect(a.type).toBe("RUMOR");
    expect(["Rumor: Red Sox Looking for a Front-Line Starter", "Are the Red Sox in the Market for a Front-Line Starter?"]).toContain(plain(a.headline));
    expect(plain(a.body)).toContain("The Red Sox are looking for a front-line starter, according to The Dugout Wire, and have reportedly talked with the Nationals.");
    expect(plain(a.body)).not.toContain("of the Nationals");
    expect(plain(a.body)).toContain("The rotation is thin.");
    expect(plain(a.body)).toContain("The source has a solid track record.");
    expect(a.basisNotes).toEqual(["Rumor: not a confirmed move"]);
    // Heating up: the search, in headline case; a rumor that went nowhere isn't a story.
    const [hot] = writeActionArticles(ww(), ev("RUMOR_UPDATED", { rumorId: "t1", playerId: null, direction: "TARGET", status: "HEATING_UP" }, { subject: "a middle-of-the-order bat", text: "Talks have picked up." }));
    expect(["Rumor Mill: The Red Sox' Search for a Middle-of-the-Order Bat Heats Up", "Talks Pick Up as the Red Sox Look for a Middle-of-the-Order Bat"]).toContain(plain(hot.headline));
    expect(writeActionArticles(ww(), ev("RUMOR_RESOLVED", { rumorId: "t1", playerId: null, direction: "TARGET", status: "DEADLINE" }, { subject: "bullpen help" }))).toEqual([]);
    // A custom club's name takes its own possessive.
    const thunder = ww({ team: { id: "BOS", name: "Portland Thunder", short: "Thunder", abbr: "POR", city: "Portland" } });
    const [t] = writeActionArticles(thunder, ev("RUMOR_UPDATED", { rumorId: "t2", playerId: null, direction: "TARGET", status: "HEATING_UP" }, { subject: "bullpen help", text: "Talks have picked up." }));
    expect(["Rumor Mill: The Thunder's Search for Bullpen Help Heats Up", "Talks Pick Up as the Thunder Look for Bullpen Help"]).toContain(plain(t.headline));
  });

  it("a rumor about one of your players names the clubs asking; its quiet ending is covered, and so is one stored without a direction", () => {
    const [a] = writeActionArticles(ww(), ev("RUMOR_STARTED", { rumorId: "s1", playerId: "clo", direction: "SHOPPING", credibility: 35 }, { subject: "Rafael Pena", outlet: "Fenway Hot Takes", linkedTeams: ["Yankees"] }));
    expect(plain(a.body)).toContain("The Yankees have reportedly checked in on Rafael Pena, according to Fenway Hot Takes.");
    expect(plain(a.body)).toContain("Treat this one with plenty of salt.");
    expect(plain(a.body)).toContain("This is a rumor.");
    const [both] = writeActionArticles(ww(), ev("RUMOR_STARTED", { rumorId: "s2", playerId: "clo", direction: "SHOPPING", credibility: 60 }, { subject: "Rafael Pena", outlet: "The Dugout Wire", linkedTeams: ["Yankees", "Rays"] }));
    expect(plain(both.body)).toContain("The Yankees and Rays have reportedly checked in on Rafael Pena");
    const [none] = writeActionArticles(ww(), ev("RUMOR_STARTED", { rumorId: "s3", playerId: "clo", direction: "SHOPPING", credibility: 60 }, { subject: "Rafael Pena", outlet: "The Dugout Wire", linkedTeams: [] }));
    expect(plain(none.body)).toContain("Several clubs have reportedly checked in on Rafael Pena");
    const [faded] = writeActionArticles(ww(), ev("RUMOR_RESOLVED", { rumorId: "s1", playerId: "clo", direction: "SHOPPING", status: "FALSE" }, { subject: "Rafael Pena", text: "The report about Rafael Pena doesn't appear to have had much behind it." }));
    expect(plain(faded.body)).toBe("The report about Rafael Pena doesn't appear to have had much behind it.");
    expect(writeActionArticles(ww(), ev("RUMOR_RESOLVED", { rumorId: "s4", playerId: "clo", status: "STAYED" }))).toHaveLength(1);
    // Cooling off isn't a story on its own.
    expect(writeActionArticles(ww(), ev("RUMOR_UPDATED", { rumorId: "s1", playerId: "clo", direction: "SHOPPING", status: "COOLING" }, { subject: "Rafael Pena" }))).toEqual([]);
  });

  it("unexpected events are covered by kind, every piece labeled fiction; small moments only when the media pays close attention", () => {
    const random = (kind: RandomEventKind, importance: number, playerId: string | null = "clo") =>
      ev("RANDOM_EVENT", { kind, playerId, otherPlayerId: null, importance, sourceKey: null }, { title: `${kind} title`, text: `${kind} text.` });
    const types = (w: ReturnType<typeof ww>, kind: RandomEventKind, importance: number) => writeActionArticles(w, random(kind, importance)).map((a) => a.type);
    const loud = ww({ mediaIntensity: 60 });
    const quiet = ww({ mediaIntensity: 30 });
    expect(types(loud, "TRADE_REQUEST", 3)).toEqual(["BREAKING"]);
    expect(types(loud, "CLUBHOUSE_PRAISE", 1)).toEqual(["INTERVIEW"]);
    expect(types(loud, "CLUBHOUSE_CRITICISM", 2)).toEqual(["INTERVIEW"]);
    expect(types(loud, "COMMUNITY", 1)).toEqual(["FEATURE"]);
    expect(types(quiet, "COMMUNITY", 1)).toEqual([]);
    expect(types(quiet, "RETIREMENT_THOUGHTS", 2)).toEqual(["FEATURE"]);
    const [breaking] = writeActionArticles(loud, random("TRADE_REQUEST", 3));
    expect(breaking).toMatchObject({ isBreaking: true, basisNotes: [FICTION] });
    const [mgr] = writeActionArticles(loud, random("MANAGER_INTEREST", 3, null));
    expect(mgr.type).toBe("RUMOR");
    expect(mgr.basisNotes).toEqual(["Rumor: not confirmed", FICTION]);
    for (const kind of Object.keys(RANDOM_EVENT_KINDS) as RandomEventKind[]) {
      for (const a of writeActionArticles(loud, random(kind, 2))) expect(a.basisNotes).toContain(FICTION);
    }
  });

  it("fans react to clubhouse life, not to a veteran's future, a prospect's push or talk about the manager", () => {
    const w = ww();
    const sit = (kind: RandomEventKind, title: string) => eventSituation(w, { ...ev("RANDOM_EVENT", { kind, playerId: "clo", importance: 3 }, { title, text: "..." }), significance: 60 });
    expect(sit("TRADE_REQUEST", "Rafael Pena Asks for a Trade")).toMatchObject({ kind: "CLUBHOUSE", what: "Rafael Pena Asks for a Trade" });
    expect(sit("TRADE_REQUEST", "x")!.mood).toBeLessThan(0);
    expect(sit("COMMUNITY", "Pena Gives Back")!.mood).toBeGreaterThan(0);
    expect(sit("DUGOUT_SPAT", "Words in the Clubhouse")!.mood).toBeLessThan(0);
    expect(sit("MANAGER_INTEREST", "Rumor: Sam Ortiz in Demand")).toBeNull();
    expect(sit("RETIREMENT_THOUGHTS", "Is This the End?")).toBeNull();
    expect(sit("PROSPECT_PUSH", "Is Pena Ready?")).toBeNull();
  });

  it("a rumor that dies down or turns out to be nothing settles the player, like staying put at the deadline", () => {
    const cw = { players: new Map([["clo", player("clo")]]), userTeamId: "BOS", friendsOf: () => [], personalityIntensity: 50 };
    const morale = (status: string) => eventConsequences({ type: "RUMOR_RESOLVED", facts: { playerId: "clo", direction: "SHOPPING", status }, display: {}, playerIds: ["clo"] }, cw).filter((c) => c.metric === "PLAYER_MORALE").map((c) => c.delta);
    expect(morale("STAYED")).toEqual([3]);
    expect(morale("FADED")).toEqual([3]);
    expect(morale("FALSE")).toEqual([3]);
    expect(morale("GONE")).toEqual([]);
    expect(morale("TRADED")).toEqual([]);
  });

  it("a club's possessive", () => {
    expect(teamPossessive("Red Sox")).toBe("Red Sox'");
    expect(teamPossessive("Yankees")).toBe("Yankees'");
    expect(teamPossessive("White Sox")).toBe("White Sox'");
    expect(teamPossessive("Thunder")).toBe("Thunder's");
    expect(teamPossessive("Fury")).toBe("Fury's");
  });
});

// ---------------------------------------------------------------------------
// In the database: the daily refresh

describe("the daily refresh, in the database", () => {
  let db: PrismaClient;
  let cleanup: () => Promise<void>;

  beforeEach(async () => {
    ({ db, cleanup } = await createTestDb());
  });

  afterEach(async () => {
    await cleanup();
  });

  const offCfg: AiConfig = { provider: "none", model: "fake-model", effort: "low", maxJobs: 1, configured: false, reason: "off", credentialSource: null };
  const onCfg: AiConfig = { provider: "anthropic", model: "fake-model", effort: "low", maxJobs: 1, configured: true, reason: null, credentialSource: "ANTHROPIC_API_KEY" };
  const QUIET = { statTracking: "COMPLETE", mediaIntensity: 60, randomEventFrequency: 0, tradeRumorFrequency: 0 } as const;
  const BUSY = { statTracking: "COMPLETE", mediaIntensity: 60, randomEventFrequency: 100, tradeRumorFrequency: 100 } as const;
  const FICTION = "Fiction in your universe: generated by the app, not something from your game";

  async function refresh(u: Universe, cfg: AiConfig = offCfg): Promise<RefreshResult> {
    const r = await refreshUniverse(db, u.franchiseId, { cfg });
    expect(r.error).toBeNull();
    expect(r.ok).toBe(true);
    return r;
  }

  async function advance(u: Universe, days: number) {
    return advanceClock(db, u.franchiseId, { mode: "DAYS", days });
  }

  async function ctxOf(u: Universe): Promise<DailyContext> {
    const f = await db.franchise.findUniqueOrThrow({ where: { id: u.franchiseId } });
    return { franchiseId: u.franchiseId, seasonId: u.seasonId, userTeamId: u.userTeamId, today: f.currentDate };
  }

  /** Everything that's a confirmed fact in the universe: none of it may change by itself. */
  async function facts(u: Universe) {
    const [players, transactions, injuries, games, trades] = await Promise.all([
      db.player.findMany({ where: { franchiseId: u.franchiseId }, orderBy: { id: "asc" }, select: { id: true, teamId: true, rosterStatus: true, role: true } }),
      db.transaction.count({ where: { franchiseId: u.franchiseId } }),
      db.injury.count({ where: { franchiseId: u.franchiseId } }),
      db.game.count({ where: { franchiseId: u.franchiseId } }),
      db.narrativeEvent.count({ where: { franchiseId: u.franchiseId, type: { in: ["TRADE_MADE", "INJURY_REPORTED", "RETIREMENT", "PLAYER_RELEASED", "SIGNING"] } } }),
    ]);
    return { players, transactions, injuries, games, trades };
  }

  it("lives each day once; after a long jump only the last week is lived and the rest passes quietly", async () => {
    const u = await makeUniverse(db, { settings: QUIET });
    const first = await refresh(u);
    expect(first).toMatchObject({ date: OPENING_DAY, days: { lived: [OPENING_DAY], skipped: 0 }, randomEvents: 0, rumors: { started: 0, updated: 0, resolved: 0 }, aiQueued: 0 });
    // Again the same day: nothing to live.
    expect((await refresh(u)).days).toEqual({ lived: [], skipped: 0 });
    await advance(u, 3);
    expect((await refresh(u)).days).toEqual({ lived: [day(1), day(2), day(3)], skipped: 0 });
    await advance(u, 20);
    const jump = await refresh(u);
    expect(CATCH_UP_DAYS).toBe(7);
    expect(jump.days).toEqual({ lived: dateRange(day(17), day(23)), skipped: 13 });

    const log24 = await listDayLog(db, u.franchiseId, { limit: 100 });
    expect(log24.map((d) => d.date)).toEqual(dateRange(OPENING_DAY, day(23)).reverse());
    for (const d of log24) {
      const skipped = d.date >= day(4) && d.date <= day(16);
      expect(d).toEqual({ date: d.date, quiet: true, summary: skipped ? "Passed in a jump of 20 days: no daily news." : null });
    }
    expect((await listDayLog(db, u.franchiseId, { from: day(2), to: day(4) })).map((d) => d.date)).toEqual([day(4), day(3), day(2)]);
    expect((await listDayLog(db, u.franchiseId, { limit: 2 })).map((d) => d.date)).toEqual([day(23), day(22)]);
  });

  it("refreshes of one universe run one at a time (no day lived twice); an unknown universe is an error, not a crash", async () => {
    const u = await makeUniverse(db, { settings: QUIET });
    const [a, b] = await Promise.all([refreshUniverse(db, u.franchiseId, { cfg: offCfg }), refreshUniverse(db, u.franchiseId, { cfg: offCfg })]);
    expect([a.ok, b.ok]).toEqual([true, true]);
    expect([a.days.lived, b.days.lived]).toEqual([[OPENING_DAY], []]);
    expect(await db.dayLog.count({ where: { franchiseId: u.franchiseId } })).toBe(1);
    expect(await refreshUniverse(db, "no-such-universe")).toMatchObject({ ok: false, error: "Franchise not found." });
  });

  it("calls today's interactions, closes the ones whose window passed, and queues AI rewrites only when AI is on", async () => {
    const u = await makeUniverse(db, { settings: QUIET });
    const first = await refresh(u);
    // Opening Day: the Opening Day press conference, and the owner calls the manager in.
    const opening = await db.pressConference.findUniqueOrThrow({ where: { id: first.created.press! } });
    expect(opening).toMatchObject({ kind: "SEASON_START", title: "Opening Day press conference", status: "PENDING", date: OPENING_DAY });
    const meeting = (await getMeeting(db, u.franchiseId, first.created.meeting!))!;
    expect(meeting).toMatchObject({ type: "SEASON_OUTLOOK", status: "PENDING", expiresOn: day(3) });
    await advance(u, 4);
    const later = await refresh(u);
    expect(later.expired.meetings).toBe(1);
    expect(later.expired.press + later.expired.pressCompleted).toBe(1);
    expect((await db.pressConference.findUniqueOrThrow({ where: { id: opening.id } })).status).toBe("EXPIRED");
    // Nothing new is called the same day twice.
    expect((await refresh(u)).created).toEqual({ press: null, conversation: null, meeting: null });
    expect((await getMeeting(db, u.franchiseId, meeting.id))!.status).toBe("EXPIRED");

    // A logged game's coverage is queued for a rewrite when AI is on, never when it's off.
    await log(db, u, game(day(4), u.teams.NYY, 7, 2), { run: false });
    const off = await refresh(u, offCfg);
    expect(off.aiQueued).toBe(0);
    expect(await db.aiGeneration.count({ where: { franchiseId: u.franchiseId } })).toBe(0);
    await advance(u, 1);
    await log(db, u, game(day(5), u.teams.TB, 5, 4), { run: false });
    const on = await refresh(u, onCfg);
    expect(on.aiQueued).toBeGreaterThan(0);
    expect(await db.aiGeneration.count({ where: { franchiseId: u.franchiseId, purpose: "ARTICLE", status: "PENDING" } })).toBe(on.aiQueued);
  });

  it("the weeks before the deadline: rumors start, develop and all end by the day after it; random events happen; nothing becomes a confirmed fact", async () => {
    const u = await makeUniverse(db, { currentDate: "2026-07-08", priorWins: 52, priorLosses: 40, priorStreak: 2, settings: BUSY });
    const season = await db.season.findUniqueOrThrow({ where: { id: u.seasonId } });
    const deadline = season.tradeDeadline;
    expect(deadline > "2026-07-08").toBe(true);
    const before = await facts(u);
    const results: RefreshResult[] = [await refresh(u)];
    const uncovered = () => db.narrativeEvent.count({ where: { franchiseId: u.franchiseId, status: "ACTIVE", covered: false } });
    expect(await uncovered()).toBe(0);
    while ((await ctxOf(u)).today <= addDays(deadline, 1)) {
      await advance(u, 1);
      results.push(await refresh(u));
      // What the day brought is covered in the same refresh.
      expect(await uncovered()).toBe(0);
    }
    const sum = (f: (r: RefreshResult) => number) => results.reduce((n, r) => n + f(r), 0);
    expect(sum((r) => r.rumors.started)).toBeGreaterThanOrEqual(3);
    expect(sum((r) => r.rumors.updated)).toBeGreaterThanOrEqual(1);
    expect(sum((r) => r.randomEvents)).toBeGreaterThanOrEqual(2);

    // Nothing in the confirmed record moved.
    expect(await facts(u)).toEqual(before);

    // Every rumor is fiction, from a named source, and ended by the day after the deadline.
    const rumors = await listRumors(db, u.franchiseId);
    expect(rumors.length).toBe(sum((r) => r.rumors.started));
    for (const r of rumors) {
      expect(r.fiction).toBe(true);
      expect(r.open).toBe(false);
      expect(r.resolvedDate! <= addDays(deadline, 1)).toBe(true);
      expect(r.resolvedTransactionId).toBeNull();
      expect(r.source?.outlet).toBeTruthy();
      expect(r.motivation.length).toBeGreaterThan(10);
      if (r.direction === "SHOPPING") {
        expect(r.playerId).toBeTruthy();
        expect(r.linkedTeams.length).toBeGreaterThanOrEqual(1);
        expect(["STAYED", "DEAD"]).toContain(r.status);
      } else {
        expect(r.playerId).toBeNull();
        expect(r.needLabel).toBeTruthy();
        expect(r.status).toBe("DEAD");
      }
      expect(r.updates.at(-1)!.date).toBe(r.resolvedDate);
    }
    const atDeadline = rumors.filter((r) => r.resolvedDate === addDays(deadline, 1));
    expect(atDeadline.length).toBeGreaterThanOrEqual(1);
    for (const r of atDeadline) expect(r.updates.at(-1)!.text).toMatch(/^The deadline passed/);

    // Stored as fiction (SYSTEM, NARRATIVE), with coverage that says so.
    const events = await db.narrativeEvent.findMany({ where: { franchiseId: u.franchiseId, type: { in: ["RUMOR_STARTED", "RUMOR_UPDATED", "RUMOR_RESOLVED", "RANDOM_EVENT"] } } });
    expect(events.length).toBeGreaterThan(0);
    for (const e of events) expect([e.origin, e.dataBasis, e.status]).toEqual(["SYSTEM", "NARRATIVE", "ACTIVE"]);
    const started = events.filter((e) => e.type === "RUMOR_STARTED");
    const rumorArticles = await db.article.findMany({ where: { franchiseId: u.franchiseId, eventId: { in: started.map((e) => e.id) } } });
    expect(rumorArticles.length).toBe(started.length);
    for (const a of rumorArticles) {
      expect(a.type).toBe("RUMOR");
      expect(JSON.parse(a.basisNotes)).toContain("Rumor: not a confirmed move");
      expect(a.body).toContain("This is a rumor.");
      expect(a.body).not.toMatch(GENDERED);
    }
    const random = events.filter((e) => e.type === "RANDOM_EVENT");
    for (const e of random) {
      const ev = toArcEvent(e);
      expect(Object.keys(RANDOM_EVENT_KINDS)).toContain(ev.facts.kind);
      expect(ev.display.kindLabel).toBe(RANDOM_EVENT_KINDS[ev.facts.kind as RandomEventKind]);
      expect(String(ev.display.text)).not.toMatch(GENDERED);
    }
    const randomArticles = await db.article.findMany({ where: { franchiseId: u.franchiseId, eventId: { in: random.map((e) => e.id) } } });
    expect(randomArticles.length).toBeGreaterThan(0);
    for (const a of randomArticles) expect(JSON.parse(a.basisNotes)).toContain(FICTION);

    // The day log tells the same story.
    const dayLog = await listDayLog(db, u.franchiseId, { limit: 100 });
    expect(dayLog.filter((d) => !d.quiet).length).toBeGreaterThan(0);
    expect(dayLog.some((d) => d.summary?.includes("Rumor"))).toBe(true);

    // Refreshing again changes nothing at all.
    const state = await derivedState(db, u.franchiseId);
    const again = await refresh(u);
    expect(again.days.lived).toEqual([]);
    expect(await derivedState(db, u.franchiseId)).toEqual(state);
  });

  it("after the regular season the days pass without rumors or unexpected events", async () => {
    const u = await makeUniverse(db, { currentDate: "2026-09-20", priorWins: 85, priorLosses: 70, settings: BUSY });
    const season = await db.season.findUniqueOrThrow({ where: { id: u.seasonId } });
    await refresh(u);
    await advanceClock(db, u.franchiseId, { mode: "DATE", date: addDays(season.regularSeasonEnd, 1) });
    await refresh(u);
    const before = await db.narrativeEvent.count({ where: { franchiseId: u.franchiseId, type: { in: ["RANDOM_EVENT", "RUMOR_STARTED"] } } });
    await advance(u, 10);
    const r = await refresh(u);
    expect(r.days.lived.length).toBe(7);
    expect(r.randomEvents).toBe(0);
    expect(r.rumors.started).toBe(0);
    expect(await db.narrativeEvent.count({ where: { franchiseId: u.franchiseId, type: { in: ["RANDOM_EVENT", "RUMOR_STARTED"] } } })).toBe(before);
  });

  it("a rumor that the club wanted a kind of player ends with the trade that brings one; undoing the trade brings the rumors back", async () => {
    const u = await makeUniverse(db, { currentDate: "2026-07-10", priorWins: 50, priorLosses: 40, settings: QUIET });
    const ctx = await ctxOf(u);
    const { world: w } = await buildInteractionWorld(db, u.franchiseId);
    const j = w.journalists[0];
    const start = (date: string, over: Partial<RumorStart>): RumorStart => ({
      dedupeKey: `rumor:${u.seasonId}:${date}:${over.need ?? over.playerId}`,
      date,
      direction: "TARGET",
      playerId: null,
      subjectLabel: "a veteran starting pitcher",
      need: "SP",
      linkedTeamIds: [],
      credibility: 70,
      journalistId: j.id,
      outletName: j.outletName,
      motivation: "The rotation is thin.",
      significance: 40,
      ...over,
    });
    const shopped = u.hitters[0];
    const starts = [
      start("2026-07-07", { linkedTeamIds: [u.teams.NYY] }),
      start("2026-07-08", { linkedTeamIds: [u.teams.TB], dedupeKey: "rumor:sp-tb" }),
      start("2026-07-08", { need: "RP", subjectLabel: "bullpen help" }),
      start("2026-07-08", { direction: "SHOPPING", playerId: shopped.id, subjectLabel: shopped.name, need: null, linkedTeamIds: [u.teams.NYY] }),
      start("2026-07-10", { dedupeKey: "rumor:sp-later" }),
    ];
    for (const s of starts) expect((await applyRumorDay(db, ctx, { start: s, updates: [] }, w)).started).toBe(1);
    // The same start again is not a second rumor.
    expect((await applyRumorDay(db, ctx, { start: starts[0], updates: [] }, w)).started).toBe(0);
    const ids = (await db.tradeRumor.findMany({ where: { franchiseId: u.franchiseId }, orderBy: [{ date: "asc" }, { createdAt: "asc" }] })).map((r) => r.id);
    expect(ids.length).toBe(5);
    const [spNyy, spTb, rp, shop, spLater] = ids;
    // One of them has heated up before the deal.
    await applyRumorDay(db, ctx, { start: null, updates: [{ rumorId: spTb, date: "2026-07-09", status: "HEATING_UP", outcome: null, statusLabel: "Heating up", text: "Talks have picked up.", significance: 30 }] }, w);
    await run(db, u);

    // A starting pitcher arrives from the Yankees on July 9, and the shopped hitter goes there.
    const t = await recordTrade(db, u.franchiseId, {
      date: "2026-07-09",
      counterpartyTeamId: u.teams.NYY,
      acquired: [{ newPlayer: { firstName: "Wes", lastName: "Cordero", position: "SP", role: "ROTATION", age: 31, overall: 78 } }],
      sent: [{ playerId: shopped.id }],
    });
    await run(db, u);
    const view = new Map((await listRumors(db, u.franchiseId)).map((r) => [r.id, r]));
    expect(view.get(spNyy)).toMatchObject({ status: "COMPLETED", resolvedDate: "2026-07-09", resolvedTransactionId: t.transactionId, open: false });
    expect(view.get(spTb)).toMatchObject({ status: "DEAD", resolvedDate: "2026-07-09", resolvedTransactionId: t.transactionId });
    expect(view.get(spTb)!.updates.at(-1)!.text).toBe("The Red Sox filled the need in a deal with the Yankees instead.");
    expect(view.get(shop)).toMatchObject({ status: "COMPLETED", resolvedTransactionId: t.transactionId });
    expect(view.get(rp)).toMatchObject({ status: "RUMOR", open: true }); // a starter doesn't fill a bullpen need
    expect(view.get(spLater)).toMatchObject({ status: "RUMOR", open: true }); // started after the deal

    const resolved = async (id: string) => toArcEvent(await db.narrativeEvent.findFirstOrThrow({ where: { franchiseId: u.franchiseId, dedupeKey: `rumor:${id}:resolved` }, orderBy: { createdAt: "desc" } }));
    expect((await resolved(spNyy)).facts).toMatchObject({ status: "TRADED", direction: "TARGET", transactionId: t.transactionId });
    expect((await resolved(spTb)).facts).toMatchObject({ status: "FILLED", direction: "TARGET" });
    expect((await resolved(shop)).facts).toMatchObject({ status: "TRADED", direction: "SHOPPING" });
    // The trade is the story: no separate piece about the rumors ending.
    const resolvedEvents = await db.narrativeEvent.findMany({ where: { franchiseId: u.franchiseId, type: "RUMOR_RESOLVED" } });
    expect(await db.article.count({ where: { franchiseId: u.franchiseId, eventId: { in: resolvedEvents.map((e) => e.id) } } })).toBe(0);
    const tradeEvent = await db.narrativeEvent.findFirstOrThrow({ where: { franchiseId: u.franchiseId, dedupeKey: `txn:${t.transactionId}` } });
    expect(await db.article.count({ where: { franchiseId: u.franchiseId, eventId: tradeEvent.id } })).toBeGreaterThan(0);

    // Undo: the rumors are rumors again, as they stood, and the endings are withdrawn.
    await deleteTransaction(db, u.franchiseId, t.transactionId);
    await run(db, u);
    const back = new Map((await listRumors(db, u.franchiseId)).map((r) => [r.id, r]));
    expect(back.get(spNyy)).toMatchObject({ status: "RUMOR", resolvedDate: null, resolvedTransactionId: null, open: true, updates: [] });
    expect(back.get(spTb)).toMatchObject({ status: "HEATING_UP", open: true, updates: [{ date: "2026-07-09", text: "Talks have picked up.", status: "HEATING_UP" }] });
    expect(back.get(shop)).toMatchObject({ status: "RUMOR", open: true });
    for (const id of [spNyy, spTb, shop]) expect((await db.narrativeEvent.findFirstOrThrow({ where: { franchiseId: u.franchiseId, dedupeKey: `rumor:${id}:resolved` } })).status).toBe("INVALIDATED");
    expect((await db.player.findUniqueOrThrow({ where: { id: shopped.id } })).teamId).toBe(u.userTeamId);

    // Then the deadline settles them like any other rumor.
    const season = await db.season.findUniqueOrThrow({ where: { id: u.seasonId } });
    await refresh(u);
    await advanceClock(db, u.franchiseId, { mode: "DATE", date: addDays(season.tradeDeadline, 3) });
    await refresh(u);
    const settled = new Map((await listRumors(db, u.franchiseId)).map((r) => [r.id, r]));
    // Each ends on its own (cooled off and died down) or, at the latest, with the deadline.
    const dayAfter = addDays(season.tradeDeadline, 1);
    for (const id of ids) {
      const r = settled.get(id)!;
      expect(r.open).toBe(false);
      expect(r.resolvedDate! <= dayAfter).toBe(true);
      const ending = (await resolved(id)).facts.status;
      if (r.resolvedDate === dayAfter) expect(ending).toBe(r.direction === "SHOPPING" ? "STAYED" : "DEADLINE");
      else expect(["FADED", "FALSE"]).toContain(ending);
    }
    // The ending is a new event; the trade's withdrawn ending stays withdrawn.
    const endings = await db.narrativeEvent.findMany({ where: { franchiseId: u.franchiseId, dedupeKey: `rumor:${spNyy}:resolved` }, orderBy: { createdAt: "asc" } });
    expect(endings.map((e) => e.status)).toEqual(["INVALIDATED", "ACTIVE"]);
  });

  it("daily news dated more than a week before the clock is stored as history (retroactive), newer news is not", async () => {
    const u = await makeUniverse(db, { currentDate: "2026-06-20", priorWins: 40, priorLosses: 30, settings: QUIET });
    const ctx = await ctxOf(u);
    const { world: w } = await buildInteractionWorld(db, u.franchiseId);
    const h = u.hitters[0];
    const plan = (date: string): RandomEventPlan => ({ dedupeKey: `random:${u.seasonId}:${date}`, date, kind: "COMMUNITY", playerId: h.id, otherPlayerId: null, importance: 1, significance: 20, title: `${h.name} Gives Back`, text: `${h.name} spent an off day helping out at a food bank drive.`, sourceKey: null, effects: [] });
    await recordRandomEvent(db, ctx, plan("2026-06-12"), w);
    await recordRandomEvent(db, ctx, plan("2026-06-13"), w);
    const flag = async (date: string) => (await db.narrativeEvent.findFirstOrThrow({ where: { franchiseId: u.franchiseId, dedupeKey: `random:${u.seasonId}:${date}` } })).retroactive;
    expect(await flag("2026-06-12")).toBe(true);
    expect(await flag("2026-06-13")).toBe(false);
    const j = w.journalists[0];
    await applyRumorDay(db, ctx, { start: { dedupeKey: `rumor:${u.seasonId}:2026-06-11`, date: "2026-06-11", direction: "SHOPPING", playerId: h.id, subjectLabel: h.name, need: null, linkedTeamIds: [u.teams.NYY], credibility: 60, journalistId: j.id, outletName: j.outletName, motivation: "Rival clubs have been asking.", significance: 35 }, updates: [] }, w);
    const started = await db.narrativeEvent.findFirstOrThrow({ where: { franchiseId: u.franchiseId, type: "RUMOR_STARTED" } });
    expect(started.retroactive).toBe(true);
    const rumorId = toArcEvent(started).facts.rumorId as string;
    await applyRumorDay(db, ctx, { start: null, updates: [{ rumorId, date: "2026-06-19", status: "HEATING_UP", outcome: null, statusLabel: "Heating up", text: "Talks have picked up.", significance: 30 }] }, w);
    expect((await db.narrativeEvent.findFirstOrThrow({ where: { franchiseId: u.franchiseId, type: "RUMOR_UPDATED" } })).retroactive).toBe(false);
    // An update for a rumor that's over, or from another universe, is ignored.
    await db.tradeRumor.update({ where: { id: rumorId }, data: { status: "STAYED" } });
    expect(await applyRumorDay(db, ctx, { start: null, updates: [{ rumorId, date: "2026-06-20", status: "COOLING", outcome: null, statusLabel: "Cooling off", text: "Cooled.", significance: 15 }] }, w)).toEqual({ started: 0, updated: 0, resolved: 0, lines: [] });
    expect(await applyRumorDay(db, { ...ctx, franchiseId: "elsewhere" }, { start: null, updates: [{ rumorId, date: "2026-06-20", status: "COOLING", outcome: null, statusLabel: "Cooling off", text: "Cooled.", significance: 15 }] }, w)).toMatchObject({ updated: 0 });
  });

  it("a trade request becomes a storyline with coverage and effects, labeled fiction, and ends when the player is traded", async () => {
    const u = await makeUniverse(db, { settings: QUIET });
    const h = u.hitters[1];
    const ctx = await ctxOf(u);
    const { world: w } = await buildInteractionWorld(db, u.franchiseId);
    const plan: RandomEventPlan = {
      dedupeKey: `random:${u.seasonId}:${OPENING_DAY}`,
      date: OPENING_DAY,
      kind: "TRADE_REQUEST",
      playerId: h.id,
      otherPlayerId: null,
      importance: 3,
      significance: 60,
      title: `${h.name} Asks for a Trade`,
      text: `${h.name} has asked the front office for a trade, according to people familiar with the request. The front office hasn't said what it will do.`,
      sourceKey: null,
      effects: [
        { slot: "chem", metric: "CLUBHOUSE_CHEMISTRY", delta: -3, reason: `${h.name}'s trade request unsettled the clubhouse.`, halfLifeDays: 21, playerId: null, otherPlayerId: null, teamId: null },
        { slot: "fans", metric: "PLAYER_FAN_APPROVAL", delta: -4, reason: "Fans didn't love the trade request.", halfLifeDays: 30, playerId: h.id, otherPlayerId: null, teamId: null },
      ],
    };
    await recordRandomEvent(db, ctx, plan, w);
    // Recording the same plan again is the same event.
    await recordRandomEvent(db, ctx, plan, w);
    const events = await db.narrativeEvent.findMany({ where: { franchiseId: u.franchiseId, type: "RANDOM_EVENT" } });
    expect(events.length).toBe(1);
    expect(events[0]).toMatchObject({ origin: "SYSTEM", dataBasis: "NARRATIVE", significance: 60, retroactive: false, dedupeKey: plan.dedupeKey });
    expect(toArcEvent(events[0]).display).toMatchObject({ title: plan.title, kindLabel: "A player asks for a trade", player: { id: h.id, name: h.name }, otherPlayer: null });
    await db.franchise.update({ where: { id: u.franchiseId }, data: { engineDirty: true } });
    await refresh(u);

    const arc = await db.storyline.findFirstOrThrow({ where: { franchiseId: u.franchiseId, arcKey: `traderequest:${u.seasonId}:${h.id}` } });
    expect(arc).toMatchObject({ type: "TRADE_REQUEST", status: "ESCALATING", title: `${h.name} Wants Out` });
    const article = await db.article.findFirstOrThrow({ where: { franchiseId: u.franchiseId, eventId: events[0].id } });
    expect(article).toMatchObject({ type: "BREAKING", isBreaking: true, headline: plan.title, contentBasis: "NARRATIVE", retracted: false });
    expect(JSON.parse(article.basisNotes)).toEqual([FICTION]);
    const changes = await db.metricChange.findMany({ where: { franchiseId: u.franchiseId, eventId: events[0].id } });
    expect(changes.map((c) => [c.metric, c.delta, c.voided]).sort()).toEqual([
      ["CLUBHOUSE_CHEMISTRY", -3, false],
      ["PLAYER_FAN_APPROVAL", -4, false],
    ]);
    expect(await db.socialPost.count({ where: { franchiseId: u.franchiseId, eventId: events[0].id } })).toBeGreaterThan(0);

    // The request is granted: the storyline ends with the trade.
    await recordTrade(db, u.franchiseId, { counterpartyTeamId: u.teams.NYY, sent: [{ playerId: h.id }], acquired: [] });
    await refresh(u);
    const done = await db.storyline.findFirstOrThrow({ where: { id: arc.id }, include: { developments: { where: { invalidated: false }, orderBy: { createdAt: "asc" } } } });
    expect(done.status).toBe("RESOLVED");
    expect(done.developments.at(-1)).toMatchObject({ title: "Request granted" });
  });

  it("other clubs asking about the manager is covered as an unconfirmed rumor", async () => {
    const u = await makeUniverse(db, { settings: QUIET });
    const { world: w } = await buildInteractionWorld(db, u.franchiseId);
    await recordRandomEvent(db, await ctxOf(u), {
      dedupeKey: `random:${u.seasonId}:${OPENING_DAY}`,
      date: OPENING_DAY,
      kind: "MANAGER_INTEREST",
      playerId: null,
      otherPlayerId: null,
      importance: 3,
      significance: 60,
      title: "Rumor: Jordan Hale in Demand",
      text: "Word around the league is that at least one other organization has asked about Jordan Hale. It's a rumor: nothing has been offered.",
      sourceKey: null,
      effects: [],
    }, w);
    await db.franchise.update({ where: { id: u.franchiseId }, data: { engineDirty: true } });
    await refresh(u);
    const e = await db.narrativeEvent.findFirstOrThrow({ where: { franchiseId: u.franchiseId, type: "RANDOM_EVENT" } });
    const a = await db.article.findFirstOrThrow({ where: { franchiseId: u.franchiseId, eventId: e.id } });
    expect(a.type).toBe("RUMOR");
    expect(JSON.parse(a.basisNotes)).toEqual(["Rumor: not confirmed", FICTION]);
    expect(a.body).toContain("Like every rumor in this universe, this one is fiction.");
    const arc = await db.storyline.findFirstOrThrow({ where: { franchiseId: u.franchiseId, arcKey: `mgrinterest:${u.seasonId}` } });
    expect(arc).toMatchObject({ type: "MANAGER_INTEREST", title: "Rumor: Jordan Hale in Demand" });
  });

  it("a story that grew out of a hot game is withdrawn when the box score is corrected, and comes back when it's corrected back", async () => {
    const u = await makeUniverse(db, { settings: QUIET });
    const h = u.hitters[0];
    const twoHomers = [{ playerId: h.id, atBats: 4, hits: 2, homeRuns: 2, rbi: 3 }];
    const { gameId } = await log(db, u, game(OPENING_DAY, u.teams.NYY, 6, 2, { lines: twoHomers }));
    const hot = await db.narrativeEvent.findFirstOrThrow({ where: { franchiseId: u.franchiseId, type: "MULTI_HR_GAME", status: "ACTIVE" } });

    // The planner's own candidate, grown out of that game.
    const { world: w } = await buildInteractionWorld(db, u.franchiseId);
    const c = eventTest.candidates(w, "SEASON").find((x) => x.kind === "VIRAL_MOMENT" && x.playerId === h.id)!;
    expect(c.sourceKey).toBe(hot.dedupeKey);
    const b = c.build(createRng("viral"));
    const plan: RandomEventPlan = { dedupeKey: `random:${u.seasonId}:${OPENING_DAY}`, date: OPENING_DAY, kind: c.kind, playerId: c.playerId, otherPlayerId: null, importance: b.importance, significance: 20, title: b.title, text: b.text, sourceKey: c.sourceKey, effects: b.effects };
    await recordRandomEvent(db, await ctxOf(u), plan, w);
    await db.franchise.update({ where: { id: u.franchiseId }, data: { engineDirty: true } });
    await refresh(u);
    const story = await db.narrativeEvent.findFirstOrThrow({ where: { franchiseId: u.franchiseId, type: "RANDOM_EVENT" } });
    const article = await db.article.findFirstOrThrow({ where: { franchiseId: u.franchiseId, eventId: story.id } });
    expect(article.retracted).toBe(false);
    expect(await db.metricChange.count({ where: { eventId: story.id, voided: false } })).toBe(2);
    expect(await reconcileRandomEvents(db, u.franchiseId)).toEqual({ withdrawn: 0, restored: 0 });

    // One of the homers was a double after all.
    await log(db, u, game(OPENING_DAY, u.teams.NYY, 6, 2, { lines: [{ ...twoHomers[0], homeRuns: 1 }] }), { gameId });
    const corrected = await refresh(u);
    expect(corrected.withdrawn.randomEvents).toBe(1);
    expect(await db.narrativeEvent.findUniqueOrThrow({ where: { id: story.id } })).toMatchObject({ status: "INVALIDATED", invalidationReason: STALE_RANDOM_EVENT_REASON });
    expect(await db.article.findUniqueOrThrow({ where: { id: article.id } })).toMatchObject({ retracted: true, correctionNote: "Retracted: what this was about was corrected or undone." });
    expect(await db.metricChange.count({ where: { eventId: story.id, voided: false } })).toBe(0);
    expect((await refresh(u)).withdrawn.randomEvents).toBe(0);

    // It was two homers after all.
    await log(db, u, game(OPENING_DAY, u.teams.NYY, 6, 2, { lines: twoHomers }), { gameId });
    const restored = await refresh(u);
    expect(restored.restored.randomEvents).toBe(1);
    expect((await db.narrativeEvent.findUniqueOrThrow({ where: { id: story.id } })).status).toBe("ACTIVE");
    expect(await db.article.findUniqueOrThrow({ where: { id: article.id } })).toMatchObject({ retracted: false, correctionNote: null });
    expect(await db.metricChange.count({ where: { eventId: story.id, voided: false } })).toBe(2);
    expect((await refresh(u)).restored.randomEvents).toBe(0);
  });
});
