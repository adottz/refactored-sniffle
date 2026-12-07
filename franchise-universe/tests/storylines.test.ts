import { describe, expect, it } from "vitest";
import { detectAll } from "@/lib/engine/events";
import { replayArcs, type ArcRecord } from "@/lib/engine/storylines";
import { ArcBook } from "@/lib/engine/storylines/book";
import { OPEN_STATUSES, publicArcView } from "@/lib/engine/storylines/types";
import { addDays } from "@/lib/util/dates";
import { createRng } from "@/lib/util/rng";
import { line, results, game } from "./helpers/factories";
import { makeInput, player } from "./helpers/detection";
import { actionEvent, arcContext, toArcEvents } from "./helpers/arcs";

function run(input: ReturnType<typeof makeInput>, ctxOverrides = {}, extra: Parameters<typeof toArcEvents>[1] = []) {
  const events = toArcEvents(detectAll(input), extra);
  return replayArcs(events, arcContext(input, ctxOverrides));
}

const byType = (arcs: ArcRecord[], type: string) => arcs.filter((a) => a.type === type);

describe("momentum and skids", () => {
  it("one arc follows a streak from 3 to 7 and closes when it ends", () => {
    const input = makeInput(results("LWWWWWWWL"));
    const { arcs } = run(input);
    const momentum = byType(arcs, "MOMENTUM");
    expect(momentum).toHaveLength(1);
    const arc = momentum[0];
    expect(arc.developments.map((d) => d.kind)).toEqual(["OPENED", "UPDATE", "ESCALATED", "RESOLVED"]);
    expect(arc.status).toBe("RESOLVED");
    expect(arc.importance).toBe(3);
    expect(arc.developments[3].body).toMatch(/7-game winning streak|stopped at 7/);
  });

  it("a losing streak closes any open momentum, and vice versa", () => {
    const input = makeInput(results("WWWWLLLLLWWW"));
    const { arcs } = run(input);
    const open = arcs.filter((a) => OPEN_STATUSES.has(a.status));
    expect(open.filter((a) => a.type === "SKID")).toHaveLength(0);
    expect(byType(arcs, "SKID")[0].status).toBe("RESOLVED");
    expect(byType(arcs, "MOMENTUM").filter((a) => a.status !== "RESOLVED")).toHaveLength(1);
  });
});

describe("rivalries", () => {
  it("a lost series gives the winner's games first", () => {
    const input = makeInput(results("WLL"));
    const extra = [actionEvent({ type: "RIVALRY_SERIES", date: input.games[2].date, dedupeKey: "series:nyy:1", facts: { opponentId: "NYY", result: "LOST", wins: 1, losses: 2 }, teamIds: ["BOS", "NYY"], origin: "DETECTED" })];
    const { arcs } = run(input, {}, extra);
    const rivalry = byType(arcs, "RIVALRY")[0];
    expect(rivalry.developments[0].body).toMatch(/^The NYY took the series, 2-1\. The NYY lead the season series 2-1\.$/);
  });
});

describe("the season against expectations", () => {
  it("a 12-17 contender's seven-game run turns the arc around", () => {
    const input = makeInput(results("WWWWWWW"), { prior: { wins: 12, losses: 17, streak: -1, runsFor: null, runsAgainst: null } });
    const { arcs } = run(input);
    const exp = byType(arcs, "SEASON_EXPECTATIONS");
    expect(exp).toHaveLength(1);
    const kinds = exp[0].developments.map((d) => d.kind);
    expect(kinds[0]).toBe("OPENED");
    expect(kinds).toContain("TURN");
    expect(exp[0].state.mode).toBe("ON_TRACK");
    expect(exp[0].title).toBe("The Turnaround Is Real");
    expect(exp[0].developments.some((d) => d.body.includes("5 games below .500"))).toBe(true);
  });
});

describe("player arcs", () => {
  it("a rookie's power burst opens a rookie arc", () => {
    const games = results("WWLW");
    games[1].lines = [line("rook", { homeRuns: 1, hits: 1 })];
    games[2].lines = [line("rook", { homeRuns: 2, hits: 2 })];
    const input = makeInput(games, { players: new Map([["rook", player("rook", { name: "Mateo Quinn", isRookie: true })]]) });
    const { arcs } = run(input);
    const rookie = byType(arcs, "ROOKIE_RISE");
    expect(rookie).toHaveLength(1);
    expect(rookie[0].playerIds).toEqual(["rook"]);
    expect(rookie[0].developments.some((d) => /three home runs|Three home runs|three homers/.test(d.body))).toBe(true);
    // No pronouns about the player.
    for (const d of rookie[0].developments) expect(d.body).not.toMatch(/\b(he|his|him|she|her)\b/i);
  });

  it("a slump closes when it's broken", () => {
    const games = results("LLLLW");
    games.forEach((g, i) => (g.lines = [line("p1", i < 3 ? { tags: ["SLUMP"], hits: 0, atBats: 4 } : i === 4 ? { hits: 3, atBats: 4, homeRuns: 1 } : { hits: 1, atBats: 4 })]));
    const input = makeInput(games, { players: new Map([["p1", player("p1", { name: "Jon Park" })]]) });
    const { arcs } = run(input);
    const slump = byType(arcs, "SLUMP");
    expect(slump).toHaveLength(1);
    expect(slump[0].status).toBe("RESOLVED");
    expect(slump[0].developments.at(-1)?.title).toBe("Slump broken");
  });

  it("quiet arcs go dormant and then fade", () => {
    const games = results("LLL");
    games.forEach((g) => (g.lines = [line("p1", { tags: ["SLUMP"] })]));
    const input = makeInput(games);
    const lastDate = games[2].date;
    const quiet = run(input, { asOfDate: addDays(lastDate, 5) });
    expect(byType(quiet.arcs, "SLUMP")[0].status).toBe("ACTIVE");
    const dormant = run(input, { asOfDate: addDays(lastDate, 15) });
    expect(byType(dormant.arcs, "SLUMP")[0].status).toBe("DORMANT");
    const faded = run(input, { asOfDate: addDays(lastDate, 40) });
    const arc = byType(faded.arcs, "SLUMP")[0];
    expect(arc.status).toBe("RESOLVED");
    expect(arc.developments.map((d) => d.kind)).toEqual(["OPENED", "DORMANT", "RESOLVED"]);
  });
});

describe("continuity", () => {
  it("replays are deterministic", () => {
    const games = results("WWWLWWWWWLLLLWLWWW");
    games[3].lines = [line("p1", { homeRuns: 2, hits: 2 })];
    const input = makeInput(games);
    expect(JSON.stringify(run(input).arcs)).toEqual(JSON.stringify(run(input).arcs));
  });

  it("a correction removes developments that no longer happened", () => {
    const games = results("LWWWWWWL");
    const before = run(makeInput(games));
    const corrected = games.map((g, i) => (i === 4 ? { ...g, runsFor: 0, runsAgainst: 3 } : g));
    const after = run(makeInput(corrected));
    const keys = (r: typeof before) => new Set(r.arcs.flatMap((a) => a.developments.map((d) => d.dedupeKey)));
    const gone = [...keys(before)].filter((k) => !keys(after).has(k));
    expect(gone.length).toBeGreaterThan(0);
    // The 7-game streak arc never reached five after the correction.
    const m = byType(after.arcs, "MOMENTUM").find((a) => a.state.startKey === games[1].id)!;
    expect(m.developments.map((d) => d.title)).toEqual(["3 straight", "Streak ends at 3"]);
  });

  it("an arc the user resolved stays resolved", () => {
    const games = results("LLLLLLL");
    const input = makeInput(games);
    const first = run(input).arcs.find((a) => a.type === "SKID")!;
    const override = new Map([[first.arcKey, { status: "RESOLVED", date: games[3].date }]]);
    const r = run(input, { overrides: override });
    const arc = r.arcs.find((a) => a.arcKey === first.arcKey)!;
    expect(arc.status).toBe("RESOLVED");
    expect(arc.developments.every((d) => d.date <= games[3].date)).toBe(true);
  });

  it("never leaves contradictory arcs open for the same player", () => {
    for (let seed = 0; seed < 25; seed++) {
      const rng = createRng("contradiction", seed);
      const pattern = Array.from({ length: 60 }, () => (rng.chance(0.5) ? "W" : "L")).join("");
      const games = results(pattern);
      games.forEach((g) => {
        const tags = rng.chance(0.2) ? ["SLUMP"] : rng.chance(0.15) ? ["HOT"] : [];
        g.lines = [line("p1", { atBats: 4, hits: rng.int(0, 3), homeRuns: rng.chance(0.15) ? rng.int(1, 2) : 0, tags })];
      });
      const input = makeInput(games);
      for (const asOf of [games[30].date, games[59].date]) {
        const { arcs } = run(input, { asOfDate: asOf });
        const open = arcs.filter((a) => OPEN_STATUSES.has(a.status) && a.status !== "DORMANT" && a.playerIds.includes("p1"));
        const hot = open.filter((a) => a.type === "HOT_STREAK" || a.type === "BREAKOUT");
        const cold = open.filter((a) => a.type === "SLUMP");
        expect(hot.length > 0 && cold.length > 0, `seed ${seed}`).toBe(false);
        const teamOpen = arcs.filter((a) => OPEN_STATUSES.has(a.status));
        expect(teamOpen.filter((a) => a.type === "MOMENTUM").length + teamOpen.filter((a) => a.type === "SKID").length).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe("trades", () => {
  it("follows an acquired starter's outings and gives a verdict at season end", () => {
    const games = results("WWWWWW", { start: "2026-08-01" });
    games.forEach((g) => {
      g.starterId = "sp";
      g.lines = [line("sp", { pitchingStart: true, outsPitched: 24, earnedRuns: 0, strikeoutsPitched: 11 })];
    });
    const input = makeInput(games, { players: new Map([["sp", player("sp", { name: "Cole Brandt", position: "SP", role: "ROTATION" })]]) });
    const trade = actionEvent({
      type: "TRADE_MADE",
      date: "2026-07-30",
      dedupeKey: "trade:t1",
      facts: { transactionId: "t1", acquired: ["sp"], sent: [], acquiredLabels: ["Cole Brandt"], sentLabels: ["two prospects"], deadline: true },
      display: { partner: "Mariners" },
      playerIds: ["sp"],
    });
    const { arcs } = run(input, { seasonEndDate: "2026-09-27", finalRecord: { wins: 90, losses: 72 } }, [trade]);
    const t = byType(arcs, "TRADE")[0];
    expect(t.title).toBe("The Deadline Bet: Cole Brandt");
    expect(t.developments.filter((d) => d.title === "Brandt delivers").length).toBeGreaterThanOrEqual(5);
    expect(t.status).toBe("RESOLVED");
    expect(t.developments.at(-1)?.body).toContain("The trade paid off.");
  });

  it("an injury is a storyline that resolves on return", () => {
    const input = makeInput(results("WW"), { players: new Map([["p1", player("p1", { name: "Eli Stone" })]]) });
    const injured = actionEvent({ type: "INJURY_REPORTED", date: "2026-04-01", dedupeKey: "inj:1", facts: { injuryId: "i1", playerId: "p1", severity: "IL_15" }, display: { description: "hamstring strain", expectedReturnDate: "Apr 16" }, playerIds: ["p1"] });
    const back = actionEvent({ type: "INJURY_RETURN", date: "2026-04-17", dedupeKey: "injret:1", facts: { injuryId: "i1", playerId: "p1", daysOut: 16 }, playerIds: ["p1"], order: 1 });
    const { arcs } = run(input, { asOfDate: "2026-04-20" }, [injured, back]);
    const inj = byType(arcs, "INJURY")[0];
    expect(inj.status).toBe("RESOLVED");
    expect(inj.developments[0].body).toContain("hamstring strain");
    expect(inj.developments.at(-1)?.body).toContain("16 days");
  });
});

describe("season end", () => {
  it("closes every open arc of the season with a verdict", () => {
    const games = results("LLLLL").concat(game({ date: "2026-04-10", runsFor: 1, runsAgainst: 2 }));
    const input = makeInput(games, { prior: { wins: 10, losses: 25, streak: 0, runsFor: null, runsAgainst: null } });
    const { arcs } = run(input, { seasonEndDate: "2026-09-27", finalRecord: { wins: 60, losses: 102 } });
    expect(arcs.filter((a) => OPEN_STATUSES.has(a.status))).toHaveLength(0);
    const exp = byType(arcs, "SEASON_EXPECTATIONS")[0];
    expect(exp.developments.at(-1)?.body).toContain("fell short of expectations");
  });
});

describe("private matters", () => {
  // A volatile starter demoted (public news), then two private talks about it.
  const players = new Map([["p1", player("p1", { name: "Eli Stone", role: "BENCH", personality: "EGO_STAR" })]]);
  const demoted = actionEvent({ type: "ROLE_CHANGED", date: "2026-04-02", dedupeKey: "role:p1:1", facts: { playerId: "p1", from: "STARTER", to: "BENCH" }, playerIds: ["p1"] });
  const talk = (n: number, date: string, outcome: string) =>
    actionEvent({
      type: "CONVERSATION_RESOLVED",
      date,
      dedupeKey: `conversation:c${n}`,
      facts: { conversationId: `c${n}`, playerId: "p1", type: "ROLE_FRUSTRATION", approach: "DISMISSIVE", outcome, storylineKey: "role:s2026:p1" },
      display: { title: "A talk", topic: "the role change", private: true, effects: [] },
      playerIds: ["p1"],
      order: n,
    });

  it("a talk that goes badly leaves a private note on the public storyline and changes nothing the press can see", () => {
    const input = makeInput(results("WW"), { players });
    const before = run(input, { asOfDate: "2026-04-03" }, [demoted]).arcs.find((a) => a.arcKey === "role:s2026:p1")!;
    const { arcs, eventArcs } = run(input, { asOfDate: "2026-04-03" }, [demoted, talk(1, "2026-04-03", "NEGATIVE")]);
    const role = arcs.find((a) => a.arcKey === "role:s2026:p1")!;
    expect([role.status, role.importance, role.direction, role.title]).toEqual([before.status, before.importance, before.direction, before.title]);
    const note = role.developments.at(-1)!;
    expect(note).toMatchObject({ private: true, kind: "DECISION", statusAfter: before.status, importanceAfter: before.importance });
    expect(note.body).toBe("Sam Ortiz sat down with Eli Stone about the role change. It didn't help; if anything, things are tenser now.");
    // The friction is a storyline of its own, and a private one.
    const friction = byType(arcs, "CLUBHOUSE")[0];
    expect(friction.state.private).toBe(true);
    expect(friction.developments.every((d) => d.private)).toBe(true);
    expect(eventArcs.get("conversation:c1")?.sort()).toEqual([friction.arcKey, "role:s2026:p1"].sort());
    // As reporters see it: no friction storyline, and the demotion without the note.
    expect(publicArcView(friction)).toBeNull();
    expect(publicArcView(role)!.developments).toEqual(before.developments);
    expect(publicArcView(role)!.lastDevelopmentDate).toBe(before.lastDevelopmentDate);
  });

  it("a later talk that goes well settles the private friction, but not the public storyline", () => {
    const input = makeInput(results("WW"), { players });
    const { arcs } = run(input, { asOfDate: "2026-04-06" }, [demoted, talk(1, "2026-04-03", "NEGATIVE"), talk(2, "2026-04-05", "POSITIVE")]);
    const friction = byType(arcs, "CLUBHOUSE")[0];
    expect(friction.status).toBe("RESOLVED");
    expect(friction.developments.at(-1)!.body).toBe("Sam Ortiz and Eli Stone talked through the role change, and it went well.");
    const role = arcs.find((a) => a.arcKey === "role:s2026:p1")!;
    expect(role.status).toBe("ACTIVE");
    expect(role.developments.filter((d) => d.private).map((d) => d.body.split(". ")[1])).toEqual(["It didn't help; if anything, things are tenser now.", "It helped."]);
  });

  it("a private note doesn't keep a public storyline awake: it goes quiet on the public clock", () => {
    const input = makeInput(results("WW"), { players });
    const quiet = run(input, { asOfDate: "2026-05-30" }, [demoted]).arcs.find((a) => a.arcKey === "role:s2026:p1")!;
    const noted = run(input, { asOfDate: "2026-05-30" }, [demoted, talk(1, "2026-04-10", "NEUTRAL")]).arcs.find((a) => a.arcKey === "role:s2026:p1")!;
    expect(publicArcView(noted)!.developments).toEqual(quiet.developments);
    expect(noted.status).toBe(quiet.status);
  });

  it("the arc book itself won't let a private event escalate, resolve or retitle a public storyline", () => {
    const book = new ArcBook(arcContext(makeInput(results("WW"), { players })));
    const news = actionEvent({ type: "CUSTOM_EVENT", date: "2026-04-02", dedupeKey: "news:1", playerIds: ["p1"] });
    book.open(news, { key: "k", type: "CUSTOM", title: "Public", description: "d", importance: 2, status: "ACTIVE", direction: "Open", possible: ["x"], resolution: "r", playerIds: ["p1"], devTitle: "Opened", devBody: "Opened." });
    const secret = actionEvent({ type: "CUSTOM_EVENT", date: "2026-04-03", dedupeKey: "secret:1", display: { private: true }, playerIds: ["p2"] });
    expect(book.develop(secret, "k", { kind: "ESCALATED", title: "t", body: "b", status: "ESCALATING", importance: 5, direction: "Worse", arcTitle: "Renamed", description: "new", state: { x: 1 }, addPlayerIds: ["p2"] })).toBe(true);
    expect(book.resolve(secret, "k", { title: "t2", body: "b2", direction: "Done" })).toBe(false); // one note per event
    const arc = book.get("k")!;
    expect([arc.status, arc.importance, arc.direction, arc.title, arc.description, arc.playerIds, arc.state, arc.resolvedDate]).toEqual(["ACTIVE", 2, "Open", "Public", "d", ["p1"], {}, null]);
    expect(arc.developments.at(-1)).toMatchObject({ kind: "UPDATE", private: true, statusAfter: "ACTIVE", importanceAfter: 2, directionAfter: "Open" });
    // A resolution from a private event becomes a note too.
    const secret2 = actionEvent({ type: "CUSTOM_EVENT", date: "2026-04-04", dedupeKey: "secret:2", display: { private: true } });
    expect(book.resolve(secret2, "k", { title: "t3", body: "b3" })).toBe(true);
    expect(book.get("k")!.status).toBe("ACTIVE");
    expect(book.get("k")!.developments.at(-1)).toMatchObject({ kind: "UPDATE", private: true });
  });

  it("anything that grows out of a private event is private, whatever the rule asks for", () => {
    const input = makeInput(results("WW"), { players });
    const promise = actionEvent({
      type: "PROMISE_MADE",
      date: "2026-04-03",
      dedupeKey: "promise:conv:c1",
      // Even with the public flag set, a private event can't open a public storyline.
      facts: { memoryId: "m1", playerId: "p1", claim: "NO_TRADE", conversationId: "c1", public: true },
      display: { text: "You're not going anywhere.", private: true, effects: [] },
      playerIds: ["p1"],
    });
    const { arcs } = run(input, { asOfDate: "2026-04-03" }, [promise]);
    const arc = byType(arcs, "PROMISE")[0];
    expect(arc.state.private).toBe(true);
    expect(publicArcView(arc)).toBeNull();
  });
});

describe("front office meetings", () => {
  const players = new Map([["p1", player("p1", { name: "Eli Stone", role: "STARTER", contractExpiresAfter: 2026 })]]);
  const hotSeat = actionEvent({ type: "HOT_SEAT", date: "2026-04-02", dedupeKey: "hotseat:2", facts: { level: 2 }, origin: "SYSTEM" });
  const meeting = (n: number, date: string, fields: { participant: string; type: string; outcome: string; playerId?: string; topic: string; who: string; plan?: string }) =>
    actionEvent({
      type: "MEETING_HELD",
      date,
      dedupeKey: `meeting:m${n}`,
      facts: { meetingId: `m${n}`, participant: fields.participant, type: fields.type, outcome: fields.outcome, playerId: fields.playerId ?? null },
      display: { title: "A meeting", topic: fields.topic, participantName: fields.who, decisionPhrase: fields.plan ?? null, private: true, effects: [] },
      playerIds: fields.playerId ? [fields.playerId] : [],
      order: 100 + n,
    });
  const owner = (n: number, date: string, outcome: string, type = "HOT_SEAT", topic = "the manager's job") => meeting(n, date, { participant: "OWNER", type, outcome, topic, who: "Pat Rivera" });

  it("a meeting with the owner leaves a private note on the public hot-seat storyline and changes nothing the press can see", () => {
    const input = makeInput(results("WW"), { players });
    const before = run(input, { asOfDate: "2026-04-03" }, [hotSeat]).arcs.find((a) => a.arcKey === "hotseat:s2026")!;
    const { arcs } = run(input, { asOfDate: "2026-04-03" }, [hotSeat, owner(1, "2026-04-03", "NEUTRAL")]);
    const seat = arcs.find((a) => a.arcKey === "hotseat:s2026")!;
    expect([seat.status, seat.importance, seat.direction, seat.title]).toEqual([before.status, before.importance, before.direction, before.title]);
    expect(seat.developments.at(-1)).toMatchObject({ private: true, kind: "DECISION", title: "A meeting with Pat Rivera", body: "Sam Ortiz met with Pat Rivera about the manager's job. Nothing was settled." });
    expect(publicArcView(seat)!.developments).toEqual(before.developments);
    // A so-so meeting doesn't start anything of its own.
    expect(byType(arcs, "FRONT_OFFICE")).toHaveLength(0);
  });

  it("a meeting with the owner that goes badly starts a private storyline; another escalates it, and a good one settles it", () => {
    const input = makeInput(results("WW"), { players });
    const bad = run(input, { asOfDate: "2026-04-04" }, [hotSeat, owner(1, "2026-04-03", "NEGATIVE")]);
    const tension = byType(bad.arcs, "FRONT_OFFICE")[0];
    expect(tension).toMatchObject({ arcKey: "frontoffice:s2026:owner:m1", title: "Tension in the Owner's Box", status: "ACTIVE", importance: 2 });
    expect(tension.description).toBe("A private meeting between Sam Ortiz and Pat Rivera about the manager's job went badly.");
    expect(tension.state.private).toBe(true);
    expect(publicArcView(tension)).toBeNull();
    expect(bad.eventArcs.get("meeting:m1")?.sort()).toEqual(["frontoffice:s2026:owner:m1", "hotseat:s2026"]);

    const worse = run(input, { asOfDate: "2026-04-06" }, [hotSeat, owner(1, "2026-04-03", "NEGATIVE"), owner(2, "2026-04-05", "NEGATIVE", "STATE_OF_TEAM", "the state of the team")]);
    const t2 = byType(worse.arcs, "FRONT_OFFICE");
    expect(t2).toHaveLength(1);
    expect(t2[0]).toMatchObject({ status: "ESCALATING", importance: 3, direction: "Getting worse" });
    expect(t2[0].developments.at(-1)!.body).toBe("Sam Ortiz met with Pat Rivera about the state of the team, and it went badly again.");

    const better = run(input, { asOfDate: "2026-04-08" }, [hotSeat, owner(1, "2026-04-03", "NEGATIVE"), owner(2, "2026-04-07", "POSITIVE", "STATE_OF_TEAM", "the state of the team")]);
    const t3 = byType(better.arcs, "FRONT_OFFICE")[0];
    expect(t3.status).toBe("RESOLVED");
    expect(t3.developments.at(-1)!.body).toBe("Sam Ortiz and Pat Rivera met about the state of the team, and it went well.");
    // The public hot-seat storyline is still open: a good meeting isn't a winning streak.
    expect(better.arcs.find((a) => a.arcKey === "hotseat:s2026")!.status).not.toBe("RESOLVED");
  });

  it("a talk with the GM about a contract year leaves the plan on that storyline; the GM's doubts aren't the owner's", () => {
    const input = makeInput(results("WW"), { players });
    const contract = actionEvent({ type: "CONTRACT_YEAR", date: "2026-04-02", dedupeKey: "contractyear:s2026:p1", facts: { playerId: "p1", trend: "UP" }, playerIds: ["p1"], origin: "SYSTEM" });
    const gm = meeting(3, "2026-04-03", { participant: "GM", type: "EXTENSION", outcome: "NEGATIVE", playerId: "p1", topic: "Eli Stone's contract", who: "Dana Cole", plan: "extend Stone" });
    const { arcs } = run(input, { asOfDate: "2026-04-03" }, [contract, gm]);
    const arc = arcs.find((a) => a.arcKey === "contract:s2026:p1")!;
    expect(arc.developments.at(-1)).toMatchObject({ private: true, kind: "DECISION", title: "Talked it over with the front office", body: "Sam Ortiz met with Dana Cole about Eli Stone's contract. The plan: extend Stone. It went badly." });
    expect(publicArcView(arc)!.developments.some((d) => d.private)).toBe(false);
    expect(byType(arcs, "FRONT_OFFICE")).toHaveLength(0);
  });

  it("a commitment to the front office is a private storyline addressed to the owner or the GM, settled as a commitment", () => {
    const input = makeInput(results("WW"), { players });
    const made = actionEvent({
      type: "PROMISE_MADE",
      date: "2026-04-03",
      dedupeKey: "promise:meeting:m3",
      facts: { memoryId: "mem1", playerId: "p1", claim: "EXTEND_PLAYER", meetingId: "m3", dueDate: "2026-09-27", public: false, to: "GM" },
      display: { text: "Get it done. We want Stone here long-term.", to: "Dana Cole", private: true, effects: [] },
      playerIds: ["p1"],
      order: 200,
    });
    const open = run(input, { asOfDate: "2026-04-03" }, [made]);
    const arc = byType(open.arcs, "PROMISE")[0];
    expect(arc.title).toBe("A Commitment to Dana Cole");
    expect(arc.description).toBe('Sam Ortiz committed to Dana Cole: "Get it done. We want Stone here long-term."');
    expect(arc.playerIds).toEqual(["p1"]);
    expect(publicArcView(arc)).toBeNull();
    const kept = actionEvent({
      type: "PROMISE_KEPT",
      date: "2026-05-01",
      dedupeKey: "promise:mem1:kept",
      facts: { memoryId: "mem1", playerId: "p1", claim: "EXTEND_PLAYER", public: false, audience: "FRONT_OFFICE", by: "AUTO" },
      display: { text: "Get it done. We want Stone here long-term.", note: "Eli Stone signed an extension on May 1, 2026.", private: true },
      playerIds: ["p1"],
      origin: "SYSTEM",
      order: 201,
    });
    const done = byType(run(input, { asOfDate: "2026-05-01" }, [made, kept]).arcs, "PROMISE")[0];
    expect(done.status).toBe("RESOLVED");
    expect(done.developments.at(-1)).toMatchObject({ title: "Commitment kept", body: "Sam Ortiz kept the commitment. Eli Stone signed an extension on May 1, 2026." });
  });
});
