import { describe, expect, it } from "vitest";
import { guardArticle, guardText, numbersIn, properWords } from "@/lib/engine/ai/guard";
import { reconcileEvents, type StoredEvent } from "@/lib/engine/events/reconcile";
import { detectSystemEvents, type SystemInput } from "@/lib/engine/events/system";
import { factsHash, type DetectedEvent } from "@/lib/engine/events/types";
import { hotSeatLevel, hotSeatTimeline, orgMetricsAt, playerMetricsAt, remaining, type MetricChangeLite, type OrgInput } from "@/lib/engine/metrics/compute";
import { eventConsequences, type ConsequenceWorld } from "@/lib/engine/metrics/consequences";
import { generatePosts, lineKey, type SocialWorld } from "@/lib/engine/social/posts";
import { NO_PRIOR } from "@/lib/stats/types";
import { results } from "./helpers/factories";
import { player } from "./helpers/detection";

// ------------------------------------------------------------------ fact guard

describe("the AI fact guard", () => {
  const src = {
    draft: "The Red Sox beat the Yankees 5-3 on Tuesday. Mason Hale homered twice.",
    facts: { runsFor: 5, runsAgainst: 3, record: "13-18" },
    knownNames: ["Mason Hale", "Red Sox", "Yankees", "Boston"],
  };

  it("accepts a faithful restyle", () => {
    const r = guardText("Mason Hale went deep twice, and the Red Sox handled the Yankees 5-3 on Tuesday. Boston is 13-18.", src);
    expect(r.problems).toEqual([]);
    expect(r.ok).toBe(true);
  });

  it("rejects invented numbers", () => {
    const r = guardText("Mason Hale homered twice and drove in 6 as the Red Sox won 5-3.", src);
    expect(r.ok).toBe(false);
    expect(r.problems.join(" ")).toMatch(/number not in the facts: 6/);
  });

  it("rejects invented names", () => {
    const r = guardText("The Red Sox beat the Yankees 5-3. Shortstop Derek Collins made a great play.", src);
    expect(r.ok).toBe(false);
    expect(r.problems.join(" ")).toMatch(/Derek|Collins/);
  });

  it("rejects invented quotes and attribution", () => {
    const quote = guardText('The Red Sox won 5-3. "We never quit," the manager said.', src);
    expect(quote.ok).toBe(false);
    expect(quote.problems.some((p) => p.startsWith("quotation"))).toBe(true);
    expect(quote.problems.some((p) => p.includes("said/told"))).toBe(true);
  });

  it("allows verbatim quotes of real statements", () => {
    const r = guardText('Asked about the win, the answer was simple: "We never quit."', { ...src, draft: `${src.draft} Asked about the win, the manager said: "We never quit."`, quotable: ["We never quit."] });
    expect(r.problems.filter((p) => p.startsWith("quotation"))).toEqual([]);
  });

  it("reads numbers written as words and batting averages", () => {
    expect(numbersIn("three homers and a .312 average")).toEqual(expect.arrayContaining([3, 312]));
    expect(numbersIn("his 2,000th hit")).toContain(2000);
  });

  it("skips capitalized sentence starters but catches names", () => {
    expect(properWords("The win was big. After that, Mason Hale smiled.")).toEqual(expect.arrayContaining(["Mason", "Hale"]));
    expect(properWords("The win was big.")).toEqual([]);
  });

  it("rejects a name made from two different people", () => {
    const people = { ...src, knownNames: [...src.knownNames, "Leah Kowalczyk", "Priya Brennan", "Boston Red Sox", "Tampa Bay Rays", "The Fenway Ledger"] };
    const mixed = guardText("Leah Brennan homered twice as the Red Sox beat the Yankees 5-3.", people);
    expect(mixed.ok).toBe(false);
    expect(mixed.problems.join(" ")).toMatch(/match nobody.*Leah Brennan/);
    // Also caught right after a team name, and with a possessive.
    expect(guardText("The Red Sox Leah Brennan show rolled on, 5-3.", people).problems.join(" ")).toMatch(/Leah Brennan/);
    expect(guardText("Leah Brennan's homers decided it, 5-3.", people).problems.join(" ")).toMatch(/Leah Brennan/);
    // Real people, team names and a first name on its own pass.
    const fine = guardText("Leah Kowalczyk and Priya Brennan homered as the Boston Red Sox beat the Yankees 5-3. Leah was the story.", people);
    expect(fine.problems).toEqual([]);
    expect(guardText("The Sox beat the Yankees 5-3, and The Ledger was there.", people).problems).toEqual([]);
    // Words on different lines or across a sentence break aren't a pair.
    expect(guardText("Red Sox win, 5-3, behind Leah.\nBrennan homered twice.", people).problems).toEqual([]);
    expect(guardText("It was Leah. Brennan homered twice in the 5-3 win.", people).problems).toEqual([]);
  });

  it("keeps the draft's headline when the rewrite's title-case headline can't be checked", () => {
    const body = "Mason Hale went deep twice, and the Red Sox handled the Yankees 5-3 on Tuesday.";
    const loose = guardArticle({ headline: "Hale Powers Red Sox Past Yankees", subheadline: "A Thunderous Tuesday", body }, src);
    expect(loose.ok).toBe(true);
    expect(loose.keepDraftHeadline).toBe(true);
    expect(loose.keepDraftSubheadline).toBe(true);
    const tight = guardArticle({ headline: "Hale Homers Twice as Red Sox Beat Yankees", subheadline: null, body }, { ...src, draft: `Hale homers twice as Red Sox beat Yankees\n${src.draft}` });
    expect(tight).toMatchObject({ ok: true, keepDraftHeadline: false, keepDraftSubheadline: false });
    // A headline that invents a number or a quote still sinks the whole rewrite.
    const bad = guardArticle({ headline: "Hale Hits 4 Homers", subheadline: null, body }, src);
    expect(bad.ok).toBe(false);
    expect(bad.problems).toContain("headline: number not in the facts: 4");
  });

  it("rejects rewrites far longer or shorter than the draft", () => {
    const r = guardArticle({ headline: "Red Sox win", subheadline: null, body: "Red Sox. ".repeat(200) }, src);
    expect(r.ok).toBe(false);
    expect(r.problems).toContain("much longer than the draft");
  });
});

// ------------------------------------------------------------------ reconcile

function ev(key: string, facts: DetectedEvent["facts"]): DetectedEvent {
  return { type: "WIN_STREAK", dedupeKey: key, date: "2026-04-10", gameId: null, significance: 50, dataBasis: "DERIVED", facts, display: {}, playerIds: [], teamIds: [] };
}

describe("event reconciliation", () => {
  it("keeps unchanged events and inserts new ones", () => {
    const a = ev("a", { n: 3 });
    const stored: StoredEvent[] = [{ id: "1", dedupeKey: "a", factsHash: factsHash(a.facts), status: "ACTIVE" }];
    const r = reconcileEvents(stored, [a, ev("b", { n: 5 })]);
    expect(r.keep.map((s) => s.id)).toEqual(["1"]);
    expect(r.insert.map((i) => i.dedupeKey)).toEqual(["b"]);
    expect(r.invalidate).toEqual([]);
  });

  it("a changed fact invalidates the old version and inserts a replacement", () => {
    const stored: StoredEvent[] = [{ id: "1", dedupeKey: "a", factsHash: factsHash({ n: 3 }), status: "ACTIVE" }];
    const r = reconcileEvents(stored, [ev("a", { n: 4 })]);
    expect(r.invalidate).toHaveLength(1);
    expect(r.invalidate[0].reason).toMatch(/facts changed/);
    expect(r.insert).toHaveLength(1);
    expect(r.insert[0].replaces).toBe("1");
  });

  it("an event no longer supported is invalidated, and reactivated if it comes back", () => {
    const stored: StoredEvent[] = [{ id: "1", dedupeKey: "a", factsHash: factsHash({ n: 3 }), status: "ACTIVE" }];
    const gone = reconcileEvents(stored, []);
    expect(gone.invalidate[0].reason).toMatch(/No longer supported/);
    const back = reconcileEvents([{ ...stored[0], status: "INVALIDATED" }], [ev("a", { n: 3 })]);
    expect(back.reactivate.map((s) => s.id)).toEqual(["1"]);
    expect(back.insert).toEqual([]);
  });

  it("is idempotent: reconciling the same derivation twice changes nothing", () => {
    const derived = [ev("a", { n: 3 }), ev("b", { n: 1 })];
    const first = reconcileEvents([], derived);
    const stored = first.insert.map((i, n) => ({ id: String(n), dedupeKey: i.dedupeKey, factsHash: i.factsHash, status: "ACTIVE" }));
    const second = reconcileEvents(stored, derived);
    expect(second.insert).toEqual([]);
    expect(second.invalidate).toEqual([]);
    expect(second.keep).toHaveLength(2);
  });
});

// ------------------------------------------------------------------ metrics

function orgInput(games: OrgInput["games"], changes: MetricChangeLite[] = [], prior = NO_PRIOR): OrgInput {
  return {
    games,
    prior,
    designation: "CONTENDER",
    ownerExpectation: "PLAYOFFS",
    ownerStyle: "DEMANDING",
    difficulty: "STANDARD",
    base: { ownerConfidence: 60, fanSentiment: 60, managerReputation: 50, mediaRelations: 50 },
    changes,
  };
}

describe("metrics", () => {
  it("narrative changes fade with their half-life and vanish when voided", () => {
    const c = { date: "2026-04-01", delta: -10, halfLifeDays: 10, voided: false };
    expect(remaining(c, "2026-04-01")).toBe(-10);
    expect(remaining(c, "2026-04-11")).toBeCloseTo(-5);
    expect(remaining(c, "2026-03-31")).toBe(0);
    expect(remaining({ ...c, voided: true }, "2026-04-05")).toBe(0);
  });

  it("losing drags owner confidence down and winning lifts it, with the breakdown shown", () => {
    const losing = orgMetricsAt(orgInput(results("LLLLLLLLLLLLLLLLLLLL")), "2026-05-30").OWNER_CONFIDENCE;
    const winning = orgMetricsAt(orgInput(results("WWWWWWWWWWWWWWWWWWWW")), "2026-05-30").OWNER_CONFIDENCE;
    expect(losing.value).toBeLessThan(40);
    expect(winning.value).toBeGreaterThan(70);
    expect(losing.base).toBe(60);
    expect(losing.value).toBe(Math.round(Math.max(0, Math.min(100, losing.base + losing.performance + losing.narrative))));
  });

  it("the hot seat rises with losing and eases only after a real recovery", () => {
    const games = results("LLLLLLLLLLLLLLLLLLLLLLLLLWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW");
    const timeline = hotSeatTimeline(orgInput(games), games.map((g) => g.date));
    const peak = Math.max(...timeline.map((p) => p.level));
    expect(peak).toBeGreaterThanOrEqual(2);
    expect(timeline[timeline.length - 1].level).toBe(0);
    // Hysteresis: the level never drops while confidence is still within 8 points of the line.
    for (let i = 1; i < timeline.length; i++) {
      if (timeline[i].level < timeline[i - 1].level) expect(timeline[i].confidence).toBeGreaterThanOrEqual(23);
    }
    expect(hotSeatLevel(36)).toBe(0);
    expect(hotSeatLevel(35)).toBe(1);
    expect(hotSeatLevel(15)).toBe(3);
  });

  it("player metrics add performance and narrative to the base", () => {
    const changes: MetricChangeLite[] = [{ id: "c1", date: "2026-04-02", metric: "PLAYER_TRUST", playerId: "p1", otherPlayerId: null, teamId: null, delta: -12, halfLifeDays: null, voided: false, reason: "Promise broken.", source: "EVENT" }];
    const m = playerMetricsAt({ id: "p1", baseMorale: 60, baseTrust: 60, baseConfidence: 60, baseFanApproval: 60, injured: false }, [], changes, 0, "2026-04-10");
    expect(m.PLAYER_TRUST.value).toBe(48);
    expect(m.PLAYER_TRUST.narrative).toBe(-12);
    expect(m.PLAYER_MORALE.value).toBe(60);
  });
});

describe("consequences", () => {
  const players = new Map([
    ["star", player("star", { name: "Jay Cruz", personality: "EGO_STAR", role: "STARTER", overall: 86 })],
    ["pal", player("pal", { name: "Leo Park", personality: "QUIET_PRO" })],
  ]);
  const world: ConsequenceWorld = { players, userTeamId: "BOS", friendsOf: (id) => (id === "star" ? ["pal"] : []), personalityIntensity: 50 };

  it("a demotion hurts morale more for a volatile personality", () => {
    const star = eventConsequences({ type: "ROLE_CHANGED", facts: { playerId: "star", from: "STARTER", to: "BENCH" }, display: {}, playerIds: ["star"] }, world);
    const pal = eventConsequences({ type: "ROLE_CHANGED", facts: { playerId: "pal", from: "STARTER", to: "BENCH" }, display: {}, playerIds: ["pal"] }, world);
    const moraleOf = (xs: typeof star) => xs.find((x) => x.metric === "PLAYER_MORALE")!.delta;
    expect(moraleOf(star)).toBeLessThan(moraleOf(pal));
    expect(moraleOf(pal)).toBeLessThan(0);
  });

  it("trading a player costs a friend's morale, with the reason recorded", () => {
    const out = eventConsequences({ type: "TRADE_MADE", facts: { sent: ["star"], acquired: [] }, display: {}, playerIds: [] }, world);
    const friend = out.find((x) => x.playerId === "pal");
    expect(friend?.metric).toBe("PLAYER_MORALE");
    expect(friend?.reason).toContain("Jay Cruz");
    expect(new Set(out.map((x) => x.slot)).size).toBe(out.length);
  });

  it("detected game events add no narrative changes (performance already counts)", () => {
    expect(eventConsequences({ type: "WIN_STREAK", facts: { length: 7 }, display: {}, playerIds: [] }, world)).toEqual([]);
  });
});

// ------------------------------------------------------------------ system events

function systemInput(overrides: Partial<SystemInput> = {}): SystemInput {
  return {
    seasonId: "s1",
    seasonYear: 2026,
    seasonLength: 162,
    startDate: "2026-03-26",
    tradeDeadline: "2026-07-31",
    asOfDate: "2026-04-30",
    userTeamId: "BOS",
    games: [],
    prior: { wins: 0, losses: 0 },
    players: new Map(),
    hotSeat: [],
    lastSeason: null,
    ownerExpectation: "PLAYOFFS",
    trades: [],
    detected: [],
    ...overrides,
  };
}

describe("system events", () => {
  it("opening day once the season has started; the deadline only after it passes", () => {
    const early = detectSystemEvents(systemInput());
    expect(early.map((e) => e.type)).toEqual(["SEASON_OPENED"]);
    const late = detectSystemEvents(systemInput({ asOfDate: "2026-08-02", trades: [{ date: "2026-07-30", acquiredLabels: ["Dante Lowry"] }] }));
    const deadline = late.find((e) => e.type === "TRADE_DEADLINE_PASSED")!;
    expect(deadline.date).toBe("2026-08-01");
    expect(deadline.facts.trades).toBe(1);
  });

  it("hot seat events carry the record and whether results are behind", () => {
    const games = results("LLLLLWLLLL", { start: "2026-04-01" });
    const out = detectSystemEvents(
      systemInput({
        games,
        prior: { wins: 3, losses: 9 },
        hotSeat: [
          { date: games[4].date, level: 1, confidence: 34 },
          { date: games[9].date, level: 2, confidence: 24 },
          { date: "2026-04-20", level: 0, confidence: 50 },
        ],
      }),
    );
    const seats = out.filter((e) => e.type === "HOT_SEAT");
    expect(seats.map((e) => e.facts.level)).toEqual([1, 2]);
    expect(seats[0].facts.wins).toBe(3);
    expect(seats[0].facts.losses).toBe(14);
    expect(seats[0].facts.belowExpectation).toBe(true);
    expect(out.some((e) => e.type === "HOT_SEAT_EASED")).toBe(true);
  });

  it("contract years are flagged once the season is underway", () => {
    const players = new Map([["p1", player("p1", { contractExpiresAfter: 2026 })], ["p2", player("p2", { contractExpiresAfter: 2028 })]]);
    const before = detectSystemEvents(systemInput({ players, games: results("WWWWW") }));
    expect(before.some((e) => e.type === "CONTRACT_YEAR")).toBe(false);
    const after = detectSystemEvents(systemInput({ players, games: results("WLWLWLWLWLWLWLWLWLWLW") }));
    const cy = after.filter((e) => e.type === "CONTRACT_YEAR");
    expect(cy.map((e) => e.facts.playerId)).toEqual(["p1"]);
  });
});

// ------------------------------------------------------------------ social

describe("social posts", () => {
  const world = (): SocialWorld => ({
    seed: "s",
    teamName: "Red Sox",
    teamAbbr: "BOS",
    managerName: "Sam Ortiz",
    fanIntensity: 60,
    fanSentiment: 55,
    recentTemplates: new Set(),
    accounts: [
      { id: "team", handle: "RedSox", archetype: "TEAM", followers: 900000, reputation: 90, rivalTeamId: null, playerId: null, journalistId: null },
      ...["DIEHARD", "CASUAL", "ANGRY", "OPTIMIST", "PESSIMIST", "ANALYST", "OVERREACTOR", "HISTORIAN"].map((a, i) => ({ id: `f${i}`, handle: `fan${i}`, archetype: a, followers: 1000 + i * 100, reputation: 50, rivalTeamId: null, playerId: null, journalistId: null })),
      { id: "riv", handle: "pinstripes", archetype: "RIVAL", followers: 4000, reputation: 40, rivalTeamId: "NYY", playerId: null, journalistId: null },
    ],
  });

  it("are deterministic per situation, with stable keys and threaded replies", () => {
    const s = { key: "game:g1#abc", date: "2026-04-10", kind: "GAME" as const, mood: 2, what: "Walk-off win over the Yankees, 5-4", opponentId: "NYY", opponent: "Yankees", score: "5-4", record: "13-18", significance: 80, final: "FINAL: Red Sox 5, Yankees 4" };
    const a = generatePosts(world(), s);
    const b = generatePosts(world(), s);
    expect(a).toEqual(b);
    expect(a[0].accountId).toBe("team");
    expect(a[0].body).toContain("FINAL");
    expect(new Set(a.map((p) => p.dedupeKey)).size).toBe(a.length);
    for (const p of a) {
      if (p.parentKey) {
        expect(a.some((q) => q.dedupeKey === p.parentKey)).toBe(true);
        expect(p.hashtags).toEqual([]);
      }
    }
  });

  it("fan volume follows the fan-intensity slider", () => {
    const s = { key: "game:g2#x", date: "2026-04-11", kind: "GAME" as const, mood: -1, what: "Loss to the Yankees, 2-6", significance: 60 };
    const quiet = generatePosts({ ...world(), fanIntensity: 0 }, s);
    const loud = generatePosts({ ...world(), fanIntensity: 100 }, s);
    expect(quiet.length).toBeLessThan(loud.length);
  });

  it("a fan account posts once a day, and no thread repeats itself", () => {
    const w: SocialWorld = { ...world(), fanIntensity: 100, dayPosts: new Map(), accountRecent: new Map(), recentTexts: new Set() };
    const date = "2026-04-13";
    const situations = [
      { key: "game:g3#a", date, kind: "GAME" as const, mood: 2, what: "Walk-off win over the Yankees, 4-3", opponentId: "NYY", significance: 90, player: "Brennan" },
      { key: "event:streak#b", date, kind: "STREAK" as const, mood: 2, what: "Seven straight wins", significance: 85 },
      { key: "event:trend#c", date, kind: "TEAM_TREND" as const, mood: 1, what: "Twelve wins in fifteen games", significance: 70 },
    ];
    const all = situations.flatMap((s) => generatePosts(w, s));
    const fans = new Set(w.accounts.filter((a) => a.archetype !== "TEAM").map((a) => a.id));
    const topLevel = all.filter((p) => !p.parentKey && fans.has(p.accountId));
    expect(topLevel.length).toBeGreaterThan(3);
    expect(new Set(topLevel.map((p) => p.accountId)).size).toBe(topLevel.length);
    for (const s of situations) {
      const thread = all.filter((p) => p.dedupeKey.startsWith(`post:${s.key}:`)).map((p) => lineKey(p.body));
      expect(new Set(thread).size).toBe(thread.length);
    }
  });

  it("replies answer what the post says: a fan staying upbeat after a loss draws a skeptic, not a pep talk", () => {
    const pepTalk = ["Glass half full", "Deep breaths", "Long season. Hang in there", "Tomorrow's another game", "Bad nights happen", "Better days are coming", "Have some faith", "Through thick and thin", "Win or lose, I'm here", "Still wearing the cap", "Fair-weather talk", "Real fans stick around"];
    for (let i = 0; i < 40; i++) {
      const w: SocialWorld = { ...world(), seed: `seed-${i}`, fanIntensity: 100 };
      const posts = generatePosts(w, { key: `game:l${i}#x`, date: "2026-04-14", kind: "GAME", mood: -1, what: "Loss to the Yankees, 2-6", opponentId: "NYY", significance: 70 });
      for (const reply of posts.filter((p) => p.parentKey)) {
        const parent = posts.find((p) => p.dedupeKey === reply.parentKey)!;
        const author = w.accounts.find((a) => a.id === parent.accountId)!;
        if (author.archetype === "OPTIMIST") expect(pepTalk.some((t) => reply.body.includes(t))).toBe(false);
        // A rival gloating gets an answer from the home side, never from another rival.
        if (author.archetype === "RIVAL") expect(w.accounts.find((a) => a.id === reply.accountId)!.archetype).not.toBe("RIVAL");
      }
    }
  });

  it("compares posts by their words, not their mentions or hashtags", () => {
    expect(lineKey("@fan1 Long season.  Hang in there. #RedSox #Rally")).toBe("long season. hang in there.");
    expect(lineKey("Brennan is just getting started.")).toBe(lineKey("Brennan is just getting started. #RedSox"));
  });

  it("only quote the manager verbatim", () => {
    const quote = "We have to be better, and that starts with me.";
    const posts = generatePosts({ ...world(), fanIntensity: 100 }, { key: "press:p1", date: "2026-04-12", kind: "PRESS", mood: 0, what: "Press conference", quote, significance: 70 });
    for (const p of posts) {
      const m = p.body.match(/"([^"]+)"/);
      if (m) expect(quote.startsWith(m[1].replace(/\.\.\.$/, ""))).toBe(true);
    }
  });
});
