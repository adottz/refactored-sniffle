import { describe, expect, it } from "vitest";
import { detectAll } from "@/lib/engine/events";
import { replayArcs, type ArcRecord } from "@/lib/engine/storylines";
import { OPEN_STATUSES } from "@/lib/engine/storylines/types";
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
