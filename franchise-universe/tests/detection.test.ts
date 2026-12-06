import { describe, expect, it } from "vitest";
import { detectAll, duplicateKeys, factsHash } from "@/lib/engine/events";
import type { DetectedEvent, StandingRow } from "@/lib/engine/events/types";
import { addDays } from "@/lib/util/dates";
import { game, line, results } from "./helpers/factories";
import { makeInput, player } from "./helpers/detection";

const ofType = (events: DetectedEvent[], type: string) => events.filter((e) => e.type === type);

describe("streak detection", () => {
  it("fires at each configured threshold of one streak, sharing the streak's start", () => {
    const games = results("LWWWWWWWL");
    const events = detectAll(makeInput(games));
    const streak = ofType(events, "WIN_STREAK");
    expect(streak.map((e) => e.facts.length)).toEqual([3, 5, 7]);
    const startKeys = new Set(streak.map((e) => e.facts.startKey));
    expect(startKeys.size).toBe(1);
    expect([...startKeys][0]).toBe(games[1].id);
    // The streak ended at seven.
    const ended = ofType(events, "WIN_STREAK_ENDED");
    expect(ended).toHaveLength(1);
    expect(ended[0].facts.length).toBe(7);
    expect(ended[0].gameId).toBe(games[8].id);
  });

  it("continues a streak carried into tracking", () => {
    const games = results("WWW");
    const events = detectAll(makeInput(games, { prior: { wins: 10, losses: 8, streak: 2, runsFor: null, runsAgainst: null } }));
    const streak = ofType(events, "WIN_STREAK");
    expect(streak.map((e) => e.facts.length)).toEqual([3, 5]);
    expect(streak.every((e) => e.facts.startKey === "prior")).toBe(true);
    expect(streak[0].gameId).toBe(games[0].id);
    expect(streak[1].facts.wins).toBe(13);
  });

  it("extends past the largest threshold every five games and marks a franchise record", () => {
    const games = results("W".repeat(21));
    const events = detectAll(makeInput(games, { franchiseRecords: { longestWinStreak: 18, longestLosingStreak: null } }));
    const lengths = ofType(events, "WIN_STREAK").map((e) => e.facts.length);
    expect(lengths).toEqual([3, 5, 7, 10, 15, 19, 20]);
    const record = ofType(events, "WIN_STREAK").find((e) => e.facts.franchiseRecord === true);
    expect(record?.facts.length).toBe(19);
  });

  it("losing streaks use their own thresholds", () => {
    const events = detectAll(makeInput(results("LLLLLLL")));
    expect(ofType(events, "LOSING_STREAK").map((e) => e.facts.length)).toEqual([3, 5, 7]);
  });
});

describe("dedupe and corrections", () => {
  const season = () => {
    const games = results("WLWWWLLWWWWWLWLLLWWW");
    games[4].lines = [line("p1", { homeRuns: 2, hits: 3, atBats: 4, rbi: 4 })];
    return games;
  };

  it("is deterministic: the same games give the same keys and facts", () => {
    const players = new Map([["p1", player("p1", { name: "Alex Rivera" })]]);
    const a = detectAll(makeInput(season(), { players }));
    const b = detectAll(makeInput(season(), { players }));
    // Ids differ between calls to the factory, so compare by position and type.
    expect(a.map((e) => [e.type, e.facts.length ?? null])).toEqual(b.map((e) => [e.type, e.facts.length ?? null]));
    const games = season();
    const c = detectAll(makeInput(games, { players }));
    const d = detectAll(makeInput(games, { players }));
    expect(c.map((e) => `${e.dedupeKey}|${factsHash(e.facts)}`)).toEqual(d.map((e) => `${e.dedupeKey}|${factsHash(e.facts)}`));
  });

  it("never produces two events with the same key", () => {
    const games = season();
    expect(duplicateKeys(makeInput(games))).toEqual([]);
  });

  it("a corrected result changes only the events it affects", () => {
    const games = results("LWWWWWLLW");
    const before = detectAll(makeInput(games));
    const corrected = games.map((g) => ({ ...g }));
    // Game 5 (index 4) becomes a loss: the streak stops at three.
    corrected[4] = { ...corrected[4], runsFor: 1, runsAgainst: 6 };
    const after = detectAll(makeInput(corrected));
    const keys = (es: DetectedEvent[]) => new Set(es.map((e) => `${e.dedupeKey}|${factsHash(e.facts)}`));
    const k1 = keys(before);
    const k2 = keys(after);
    const removed = [...k1].filter((k) => !k2.has(k));
    expect(removed.some((k) => k.startsWith(`ws:s2026:${games[1].id}:5`))).toBe(true);
    // The three-game mark, built from games before the change, is untouched.
    expect([...k2].some((k) => k.startsWith(`ws:s2026:${games[1].id}:3|`))).toBe(true);
    expect(ofType(after, "WIN_STREAK").map((e) => e.facts.length)).toEqual([3]);
  });

  it("renaming a player does not change any facts hash", () => {
    const games = season();
    const a = detectAll(makeInput(games, { players: new Map([["p1", player("p1", { name: "Alex Rivera" })]]) }));
    const b = detectAll(makeInput(games, { players: new Map([["p1", player("p1", { name: "Alejandro Rivera" })]]) }));
    expect(a.map((e) => factsHash(e.facts))).toEqual(b.map((e) => factsHash(e.facts)));
  });
});

describe("single-game events", () => {
  it("detects walk-offs, comebacks, blowouts and no-hitters from what was entered", () => {
    const games = [
      game({ id: "a", date: "2026-04-01", runsFor: 4, runsAgainst: 3, isWalkOff: true, isHome: true, lines: [line("p1", { tags: ["WALK_OFF_HIT"], hits: 2 })] }),
      game({ id: "b", date: "2026-04-02", runsFor: 7, runsAgainst: 5, comebackDeficit: 5 }),
      game({ id: "c", date: "2026-04-03", runsFor: 12, runsAgainst: 1 }),
      game({ id: "d", date: "2026-04-04", runsFor: 3, runsAgainst: 0, noHitter: true, starterId: "sp1" }),
      game({ id: "e", date: "2026-04-05", runsFor: 2, runsAgainst: 3, isWalkOff: true, isHome: true }),
    ];
    const events = detectAll(makeInput(games));
    expect(ofType(events, "WALK_OFF_WIN")[0].facts.heroId).toBe("p1");
    expect(ofType(events, "COMEBACK_WIN")[0].facts.deficit).toBe(5);
    expect(ofType(events, "BLOWOUT_WIN")[0].gameId).toBe("c");
    expect(ofType(events, "NO_HITTER")[0].facts.starterId).toBe("sp1");
    // A home loss can't be a walk-off loss; the flag is ignored rather than trusted.
    expect(ofType(events, "WALK_OFF_LOSS")).toHaveLength(0);
    // The no-hitter is not also reported as a plain shutout.
    expect(ofType(events, "SHUTOUT_WIN")).toHaveLength(0);
  });
});

describe("player events", () => {
  it("a rookie's three home runs in two games is a home run burst", () => {
    const games = results("WWLW");
    games[1].lines = [line("rook", { homeRuns: 1, hits: 1 })];
    games[2].lines = [line("rook", { homeRuns: 2, hits: 2 })];
    const players = new Map([["rook", player("rook", { name: "Mateo Quinn", isRookie: true })]]);
    const events = detectAll(makeInput(games, { players }));
    const burst = ofType(events, "HR_BURST");
    expect(burst).toHaveLength(1);
    expect(burst[0].facts.homeRuns).toBe(3);
    expect(burst[0].facts.windowGames).toBe(2);
    expect(burst[0].facts.lowerBound).toBe(true);
    expect(ofType(events, "MULTI_HR_GAME")).toHaveLength(1);
  });

  it("hitting streaks need complete tracking", () => {
    const games = results("W".repeat(12));
    games.forEach((g) => (g.lines = [line("p1", { atBats: 4, hits: 1 })]));
    const notable = detectAll(makeInput(games));
    expect(ofType(notable, "HITTING_STREAK")).toHaveLength(0);
    const complete = makeInput(games);
    complete.settings = { ...complete.settings, statTracking: "COMPLETE" };
    const events = detectAll(complete);
    expect(ofType(events, "HITTING_STREAK").map((e) => e.facts.length)).toEqual([10]);
    expect(ofType(events, "HITTING_STREAK")[0].facts.lowerBound).toBe(false);
  });

  it("a walks-only game keeps a hitting streak alive; an 0-for ends it", () => {
    const games = results("W".repeat(18));
    games.forEach((g, i) => (g.lines = [line("p1", i === 5 ? { atBats: 0, hits: 0, walks: 3 } : i === 16 ? { atBats: 4, hits: 0 } : { atBats: 4, hits: 2 })]));
    const input = makeInput(games);
    input.settings = { ...input.settings, statTracking: "COMPLETE" };
    const events = detectAll(input);
    expect(ofType(events, "HITTING_STREAK").map((e) => e.facts.length)).toEqual([10, 15]);
    expect(ofType(events, "HITTING_STREAK_ENDED")[0].facts.length).toBe(15);
  });

  it("a streak that made news always gets an ending, so its storyline closes", () => {
    const games = results("W".repeat(14));
    games.forEach((g, i) => (g.lines = [line("p1", i === 12 ? { atBats: 4, hits: 0 } : { atBats: 4, hits: 1 })]));
    const input = makeInput(games);
    input.settings = { ...input.settings, statTracking: "COMPLETE" };
    const events = detectAll(input);
    expect(ofType(events, "HITTING_STREAK").map((e) => e.facts.length)).toEqual([10]);
    expect(ofType(events, "HITTING_STREAK_ENDED").map((e) => e.facts.length)).toEqual([12]);
  });

  it("career milestones need a known career total", () => {
    const games = results("WWW");
    games[1].lines = [line("vet", { homeRuns: 2, hits: 2 })];
    const players = new Map([["vet", player("vet")]]);
    const none = detectAll(makeInput(games, { players }));
    expect(ofType(none, "MILESTONE_REACHED")).toHaveLength(0);

    const exact = makeInput(games, { players, careerEntering: new Map([["vet", { HR: 498 }]]) });
    exact.settings = { ...exact.settings, statTracking: "COMPLETE" };
    const events = detectAll(exact);
    const approaching = ofType(events, "MILESTONE_APPROACHING");
    expect(approaching).toHaveLength(1);
    expect(approaching[0].facts.remaining).toBe(2);
    const reached = ofType(events, "MILESTONE_REACHED");
    expect(reached).toHaveLength(1);
    expect(reached[0].facts).toMatchObject({ stat: "HR", threshold: 500, total: 500, lowerBound: false });
  });

  it("with notable-only logging a milestone is 'at least' and never 'approaching'", () => {
    const games = results("WWW");
    games[1].lines = [line("vet", { homeRuns: 2 })];
    const events = detectAll(makeInput(games, { careerEntering: new Map([["vet", { HR: 498 }]]) }));
    expect(ofType(events, "MILESTONE_APPROACHING")).toHaveLength(0);
    expect(ofType(events, "MILESTONE_REACHED")[0].facts.lowerBound).toBe(true);
  });

  it("season milestones count the hand-entered baseline but not games inside it", () => {
    const games = results("WWWW", { start: "2026-06-01" });
    games[0].lines = [line("p1", { homeRuns: 1 })]; // on the baseline date: already counted
    games[2].lines = [line("p1", { homeRuns: 1 })];
    const baseline = {
      asOfDate: "2026-06-01", games: 55, atBats: 200, hits: 60, doubles: 10, triples: 1, homeRuns: 19, rbi: 40, runs: 30, walks: 20, strikeouts: 50, stolenBases: 2,
      gamesStarted: null, outsPitched: null, earnedRuns: null, hitsAllowed: null, walksAllowed: null, strikeoutsPitched: null, wins: null, losses: null, saves: null,
    };
    const events = detectAll(makeInput(games, { seasonBaselines: new Map([["p1", baseline]]) }));
    const ms = ofType(events, "SEASON_MILESTONE");
    expect(ms).toHaveLength(1);
    expect(ms[0].facts).toMatchObject({ stat: "HR", threshold: 20, total: 20 });
    expect(ms[0].gameId).toBe(games[2].id);
  });

  it("a quality-start streak breaks when a start might be missing", () => {
    const games = results("W".repeat(7));
    games.forEach((g) => {
      g.starterId = "ace";
      g.lines = [line("ace", { pitchingStart: true, outsPitched: 21, earnedRuns: 1 })];
    });
    const full = detectAll(makeInput(games));
    expect(ofType(full, "QS_STREAK").map((e) => e.facts.length)).toEqual([5]);
    // Game 3 has no starter recorded: we can't know he didn't start it.
    const gapped = games.map((g) => ({ ...g }));
    gapped[2] = { ...gapped[2], starterId: null, lines: [] };
    expect(ofType(detectAll(makeInput(gapped)), "QS_STREAK")).toHaveLength(0);
  });
});

describe("record and .500 events", () => {
  it("a 12-17 team that rattles off seven wins gets back to .500 and then above it", () => {
    const games = results("WWWWWWW");
    const events = detectAll(makeInput(games, { prior: { wins: 12, losses: 17, streak: -1, runsFor: null, runsAgainst: null } }));
    const back = ofType(events, "BACK_TO_500");
    expect(back).toHaveLength(1);
    expect(back[0].facts).toMatchObject({ wins: 17, losses: 17, deepest: 5 });
    const above = ofType(events, "ABOVE_500");
    expect(above).toHaveLength(1);
    expect(above[0].facts).toMatchObject({ wins: 18, losses: 17 });
    expect(ofType(events, "WIN_STREAK").map((e) => e.facts.length)).toEqual([3, 5, 7]);
  });
});

describe("series events", () => {
  it("detects a sweep once the next series starts", () => {
    const sweep = results("WWW", { opponentId: "TB" });
    const next = results("L", { start: "2026-04-04", opponentId: "TOR" });
    const events = detectAll(makeInput([...sweep, ...next]));
    expect(ofType(events, "SWEEP")).toHaveLength(1);
    expect(ofType(events, "SWEEP")[0].facts.gameIds).toEqual(sweep.map((g) => g.id));
    // While the series might still continue, nothing is claimed.
    expect(ofType(detectAll(makeInput(sweep)), "SWEEP")).toHaveLength(0);
  });
});

describe("postseason", () => {
  it("tracks a series to the title", () => {
    const ws = [
      game({ id: "w1", date: "2026-10-24", runsFor: 3, runsAgainst: 5, gameType: "POSTSEASON", postseasonRound: "WORLD_SERIES" }),
      game({ id: "w2", date: "2026-10-25", runsFor: 6, runsAgainst: 2, gameType: "POSTSEASON", postseasonRound: "WORLD_SERIES" }),
      game({ id: "w3", date: "2026-10-27", runsFor: 2, runsAgainst: 4, gameType: "POSTSEASON", postseasonRound: "WORLD_SERIES" }),
      game({ id: "w4", date: "2026-10-28", runsFor: 1, runsAgainst: 3, gameType: "POSTSEASON", postseasonRound: "WORLD_SERIES" }),
      game({ id: "w5", date: "2026-10-29", runsFor: 4, runsAgainst: 1, gameType: "POSTSEASON", postseasonRound: "WORLD_SERIES" }),
      game({ id: "w6", date: "2026-10-31", runsFor: 5, runsAgainst: 4, gameType: "POSTSEASON", postseasonRound: "WORLD_SERIES" }),
      game({ id: "w7", date: "2026-11-01", runsFor: 3, runsAgainst: 2, gameType: "POSTSEASON", postseasonRound: "WORLD_SERIES" }),
    ];
    const events = detectAll(makeInput(ws));
    const champ = ofType(events, "CHAMPIONSHIP");
    expect(champ).toHaveLength(1);
    expect(champ[0].facts.cameBackFrom).toBe(2);
    const g5 = events.find((e) => e.dedupeKey === "pgame:w5");
    expect(g5?.facts.facingElimination).toBe(true);
    const g7 = events.find((e) => e.dedupeKey === "pgame:w7");
    expect(g7?.facts).toMatchObject({ facingElimination: true, clinchChance: true });
  });

  it("an elimination after a huge regular season is flagged", () => {
    const reg = results("W".repeat(45) + "L".repeat(15));
    const ds = [1, 2, 3].map((i) =>
      game({ id: `d${i}`, date: addDays("2026-10-05", i), runsFor: 1, runsAgainst: 4, gameType: "POSTSEASON", postseasonRound: "DIVISION_SERIES" }),
    );
    const events = detectAll(makeInput([...reg, ...ds]));
    const out = ofType(events, "ELIMINATED");
    expect(out).toHaveLength(1);
    expect(out[0].facts.bigRegularSeason).toBe(true);
  });
});

describe("standings events", () => {
  it("only fires with standings for the whole division, and labels simulated data", () => {
    const games = results("W".repeat(14));
    const rowsFor = (date: string, source: string): StandingRow[] | null => {
      const i = games.findIndex((g) => g.date === date);
      const mine = { teamId: "BOS", wins: 10 + i, losses: 10, pct: (10 + i) / (20 + i), source: "CALCULATED" };
      const others = ["NYY", "TB", "TOR", "BAL"].map((t, k) => ({ teamId: t, wins: 15 - k, losses: 10 + Math.floor(i / 2), pct: 0, source }));
      for (const o of others) o.pct = o.wins / (o.wins + o.losses);
      return [mine, ...others];
    };
    const sim = detectAll(makeInput(games, { standingsAsOf: (d) => rowsFor(d, "SIMULATED") }));
    const took = ofType(sim, "DIVISION_LEAD_TAKEN");
    expect(took).toHaveLength(1);
    expect(took[0].dataBasis).toBe("SIMULATED");
    const partial = detectAll(makeInput(games, { standingsAsOf: (d) => rowsFor(d, "ENTERED")!.slice(0, 3) }));
    expect(ofType(partial, "DIVISION_LEAD_TAKEN")).toHaveLength(0);
  });
});
