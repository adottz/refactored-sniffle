import { describe, expect, it } from "vitest";
import { detectAll } from "@/lib/engine/events";
import { replayArcs } from "@/lib/engine/storylines";
import { writeRecap, expectedRecapKey } from "@/lib/engine/writer/recap";
import { writeFeature, hasFeature } from "@/lib/engine/writer/features";
import { writeActionArticles, hasActionCoverage } from "@/lib/engine/writer/actions";
import { planArticles, featureThreshold, dailyFeatureCap, type PlanInput } from "@/lib/engine/writer/plan";
import { writeArcSpotlight } from "@/lib/engine/writer/spotlight";
import { writeCatchUp } from "@/lib/engine/writer/periodic";
import { pitchingLine, withDecision } from "@/lib/engine/writer/phrases";
import type { ArticleDraft } from "@/lib/engine/writer/types";
import { line, results, game } from "./helpers/factories";
import { makeInput, player } from "./helpers/detection";
import { actionEvent, arcContext, toArcEvents } from "./helpers/arcs";
import { writerWorld } from "./helpers/writer";

const GENDERED = /\b(he|she|him|his|her|hers|himself|herself)\b/i;

function textOf(a: ArticleDraft): string {
  return [a.headline, a.subheadline ?? "", a.body].join("\n");
}

/** A season with a bit of everything: a streak, a rookie's homers, a walk-off and a comeback. */
function richSeason() {
  const players = new Map([
    ["rook", player("rook", { name: "Mason Hale", isRookie: true, position: "LF" })],
    ["ace", player("ace", { name: "Cole Warner", position: "SP", role: "ACE", overall: 88 })],
    ["clo", player("clo", { name: "Rafael Pena", position: "RP", role: "CLOSER", overall: 82 })],
  ]);
  const games = results("LWWWWWWWLW", { start: "2026-04-10" });
  games[1].lines = [line("rook", { homeRuns: 2, hits: 2, atBats: 4, rbi: 3 }), line("ace", { pitchingStart: true, outsPitched: 21, strikeoutsPitched: 9, earnedRuns: 1, hitsAllowed: 4, walksAllowed: 1, decision: "W" })];
  games[1].starterId = "ace";
  games[2].lines = [line("rook", { homeRuns: 1, hits: 1, atBats: 3, rbi: 1 })];
  games[3].isWalkOff = true;
  games[3].runsFor = 4;
  games[3].runsAgainst = 3;
  games[3].lines = [line("rook", { hits: 1, tags: ["WALK_OFF_HIT"] })];
  games[4].comebackDeficit = 5;
  games[4].runsFor = 7;
  games[4].runsAgainst = 5;
  games[5].lines = [line("clo", { outsPitched: 3, decision: "S", strikeoutsPitched: 2 })];
  const input = makeInput(games, { players, prior: { wins: 12, losses: 17, streak: -1, runsFor: null, runsAgainst: null } });
  const events = toArcEvents(detectAll(input));
  const { arcs, eventArcs } = replayArcs(events, arcContext(input));
  const w = writerWorld(input, arcs, eventArcs);
  return { input, events, arcs, eventArcs, w, games };
}

describe("recaps", () => {
  it("are deterministic and built only from the entered game", () => {
    const { w, games, events } = richSeason();
    const g = games[1];
    const evs = events.filter((e) => e.gameId === g.id);
    const a = writeRecap(w, g, evs);
    const b = writeRecap(w, g, evs);
    expect(a).toEqual(b);
    expect(a.type).toBe("RECAP");
    expect(a.gameId).toBe(g.id);
    // 12-17 entering, then L, W -> 13-18.
    expect(a.subheadline).toContain("13-18");
    expect(a.body).toContain("Mason Hale");
    expect(a.body).toContain("Cole Warner");
    expect(a.playerIds).toEqual(expect.arrayContaining(["rook", "ace"]));
  });

  it("key changes when the game is corrected, and matches the expected key otherwise", () => {
    const { w, games } = richSeason();
    const g = games[2];
    const a = writeRecap(w, g, []);
    expect(a.dedupeKey).toBe(expectedRecapKey(w, g, []));
    const corrected = { ...g, runsFor: g.runsFor + 3 };
    w.games.set(g.id, corrected);
    expect(writeRecap(w, corrected, []).dedupeKey).not.toBe(a.dedupeKey);
    expect(expectedRecapKey(w, corrected, [])).not.toBe(a.dedupeKey);
  });

  it("walk-off and comeback headlines name what happened", () => {
    const { w, games } = richSeason();
    expect(writeRecap(w, games[3], []).headline).toMatch(/Hale|Walk/);
    expect(writeRecap(w, games[4], []).headline).toMatch(/5-Run|From 5|Storm Back/);
  });

  it("never use gendered pronouns", () => {
    const { w, games, events } = richSeason();
    for (const g of games) {
      const a = writeRecap(w, g, events.filter((e) => e.gameId === g.id));
      expect(textOf(a)).not.toMatch(GENDERED);
    }
  });
});

describe("features and actions", () => {
  it("every detected event with a feature builds without gendered pronouns", () => {
    const { w, events } = richSeason();
    const written = events.filter((e) => hasFeature(e.type)).map((e) => writeFeature(w, e)).filter((a): a is ArticleDraft => Boolean(a));
    expect(written.length).toBeGreaterThan(3);
    for (const a of written) {
      expect(textOf(a)).not.toMatch(GENDERED);
      expect(a.dedupeKey.startsWith("feature:")).toBe(true);
      expect(a.body.length).toBeGreaterThan(40);
    }
  });

  it("a seven-game win streak gets a piece that states the streak", () => {
    const { w, events } = richSeason();
    const streak = events.find((e) => e.type === "WIN_STREAK" && e.facts.length === 7);
    expect(streak).toBeTruthy();
    const a = writeFeature(w, streak!)!;
    expect(textOf(a)).toMatch(/7|seven/i);
  });

  it("rumors are always labeled as rumors", () => {
    const { w } = richSeason();
    const e = actionEvent({
      type: "RUMOR_STARTED",
      date: "2026-04-20",
      dedupeKey: "rumor:r1:started",
      facts: { rumorId: "r1", playerId: "clo", direction: "SHOPPING", credibility: 60 },
      display: { outlet: "The Dugout Wire", linkedTeams: ["Seattle"] },
      playerIds: ["clo"],
      origin: "SYSTEM",
    });
    const [a] = writeActionArticles(w, e);
    expect(a.type).toBe("RUMOR");
    expect(a.basisNotes).toContain("Rumor: not a confirmed move");
    expect(a.body).toMatch(/This is a rumor/);
    expect(a.headline).toMatch(/Rumor|Buzz/);
  });

  it("a rumor that ended in a real trade gets no 'rumors go quiet' piece", () => {
    const { w } = richSeason();
    const e = actionEvent({ type: "RUMOR_RESOLVED", date: "2026-04-25", dedupeKey: "rumor:r1:resolved", facts: { rumorId: "r1", playerId: "clo", status: "TRADED" }, playerIds: ["clo"], origin: "SYSTEM" });
    expect(writeActionArticles(w, e)).toHaveLength(0);
    const quiet = actionEvent({ type: "RUMOR_RESOLVED", date: "2026-04-25", dedupeKey: "rumor:r2:resolved", facts: { rumorId: "r2", playerId: "clo", status: "STAYED" }, playerIds: ["clo"], origin: "SYSTEM" });
    const [a] = writeActionArticles(w, quiet);
    expect(a.body.length).toBeGreaterThan(20);
  });

  it("a trade gets a breaking piece and a grade, with distinct keys", () => {
    const { w } = richSeason();
    w.players.set("sp2", player("sp2", { name: "Dante Lowry", position: "SP", role: "ROTATION", overall: 84 }));
    const e = actionEvent({
      type: "TRADE_MADE",
      date: "2026-07-30",
      dedupeKey: "trade:t1",
      facts: { transactionId: "t1", acquired: ["sp2"], sent: [], acquiredLabels: ["Dante Lowry"], sentLabels: ["two prospects"], deadline: true, counterpartyTeamId: "SEA", sentProspects: 2 },
    });
    const pieces = writeActionArticles(w, e);
    expect(pieces.map((p) => p.type)).toEqual(["BREAKING", "OPINION"]);
    expect(new Set(pieces.map((p) => p.dedupeKey)).size).toBe(2);
    expect(pieces[0].headline).toContain("Dante Lowry");
    expect(pieces[0].isBreaking).toBe(true);
  });

  it("the hot seat only blames results when results are behind expectations", () => {
    const { w } = richSeason();
    const below = actionEvent({ type: "HOT_SEAT", date: "2026-05-01", dedupeKey: "hotseat:x:1", facts: { level: 1, wins: 10, losses: 20, belowExpectation: true }, origin: "SYSTEM" });
    const notBelow = actionEvent({ type: "HOT_SEAT", date: "2026-05-01", dedupeKey: "hotseat:x:2", facts: { level: 1, wins: 20, losses: 10, belowExpectation: false }, origin: "SYSTEM" });
    expect(writeActionArticles(w, below)[0].body).toMatch(/falling short/);
    expect(writeActionArticles(w, notBelow)[0].body).not.toMatch(/falling short/);
  });

  it("feature and action coverage never overlap", () => {
    for (const t of ["WIN_STREAK", "MULTI_HR_GAME", "TRADE_MADE", "HOT_SEAT", "SEASON_OPENED", "RUMOR_STARTED"]) {
      expect(hasFeature(t) && hasActionCoverage(t)).toBe(false);
    }
  });
});

describe("spotlights", () => {
  it("are written from the arc's own developments", () => {
    const { w, arcs } = richSeason();
    const arc = arcs.find((a) => a.developments.length >= 2)!;
    const s = writeArcSpotlight(w, arc, arc.lastDevelopmentDate)!;
    expect(s.storylineKey).toBe(arc.arcKey);
    expect(s.body).toContain(arc.developments[0].body);
    expect(textOf(s)).not.toMatch(GENDERED);
    // Said once, even when the opening development repeats the description.
    const same = { ...arc, description: arc.developments[0].body };
    const once = writeArcSpotlight(w, same, arc.lastDevelopmentDate)!;
    expect(once.body.split(arc.developments[0].body).length - 1).toBe(1);
    // The watch list is a list, names and all kept as written.
    for (const item of arc.possibleDevelopments.slice(0, 3)) expect(s.body).toContain(`• ${item.replace(/\.$/, "")}`);
    expect(s.headline).not.toMatch(/:.*:/);
  });
});

describe("the article plan", () => {
  function plan(overrides: Partial<PlanInput> = {}) {
    const { w, games, events } = richSeason();
    const eventsByGame = new Map<string, typeof events>();
    for (const e of events) if (e.gameId) eventsByGame.set(e.gameId, [...(eventsByGame.get(e.gameId) ?? []), e]);
    const input: PlanInput = {
      w,
      settings: { mediaIntensity: 60, storylineFrequency: 60, injuryStoryFrequency: 60, tradeRumorFrequency: 60 },
      newGames: [],
      editedGames: [],
      eventsByGame,
      freshEvents: [],
      correctionEvents: [],
      featuresOnDate: new Map(),
      changedArcKeys: [],
      existingKeys: new Set(),
      weeklies: [],
      rankings: [],
      asOfDate: games[games.length - 1].date,
      ...overrides,
    };
    return { input, games, events, w };
  }

  it("density follows media intensity", () => {
    expect(featureThreshold(0)).toBe(70);
    expect(featureThreshold(100)).toBe(30);
    expect(dailyFeatureCap(0)).toBe(1);
    expect(dailyFeatureCap(100)).toBe(5);
  });

  it("one recap per new game, or a digest plus the latest recap for a backfill", () => {
    const few = plan();
    few.input.newGames = few.games.slice(0, 2);
    expect(planArticles(few.input).filter((a) => a.type === "RECAP")).toHaveLength(2);

    const many = plan();
    many.input.newGames = many.games.slice();
    const out = planArticles(many.input);
    expect(out.filter((a) => a.type === "RECAP")).toHaveLength(1);
    expect(out.filter((a) => a.dedupeKey.startsWith("catchup:"))).toHaveLength(1);
    expect(out.find((a) => a.type === "RECAP")!.gameId).toBe(many.games[many.games.length - 1].id);
  });

  it("existing keys are never written twice", () => {
    const p = plan();
    p.input.newGames = p.games.slice(0, 1);
    const first = planArticles(p.input);
    expect(first.length).toBeGreaterThan(0);
    // Same world and games; the stored keys now include everything written.
    const again = planArticles({ ...p.input, existingKeys: new Set(first.map((a) => a.dedupeKey)) });
    expect(again).toHaveLength(0);
  });

  it("standalone features respect the daily cap", () => {
    const p = plan({ settings: { mediaIntensity: 0, storylineFrequency: 0, injuryStoryFrequency: 60, tradeRumorFrequency: 60 } });
    const sameDay = p.events.filter((e) => hasFeature(e.type)).map((e) => ({ ...e, date: "2026-04-20", significance: 75 }));
    p.input.freshEvents = sameDay;
    const features = planArticles(p.input).filter((a) => a.dedupeKey.startsWith("feature:"));
    expect(features.length).toBeLessThanOrEqual(dailyFeatureCap(0));
  });

  it("action events are covered regardless of origin, and low injury settings skip minor injuries", () => {
    const p = plan({ settings: { mediaIntensity: 60, storylineFrequency: 60, injuryStoryFrequency: 10, tradeRumorFrequency: 60 } });
    const minor = actionEvent({ type: "INJURY_REPORTED", date: "2026-04-21", dedupeKey: "inj:1", facts: { playerId: "ace", injuryId: "i1", severity: "IL_15" }, playerIds: ["ace"] });
    const major = actionEvent({ type: "INJURY_REPORTED", date: "2026-04-21", dedupeKey: "inj:2", facts: { playerId: "ace", injuryId: "i2", severity: "SEASON_ENDING" }, playerIds: ["ace"] });
    const opened = actionEvent({ type: "SEASON_OPENED", date: "2026-03-26", dedupeKey: "opened:s", facts: { lastWins: 80, lastLosses: 82, ownerExpectation: "PLAYOFFS" }, origin: "SYSTEM" });
    p.input.freshEvents = [minor, major, opened];
    const out = planArticles(p.input);
    expect(out.some((a) => a.eventId === "inj:1")).toBe(false);
    expect(out.some((a) => a.eventId === "inj:2")).toBe(true);
    expect(out.some((a) => a.type === "PREVIEW")).toBe(true);
  });
});

describe("catch-up digest", () => {
  it("summarizes a backfilled stretch with the record", () => {
    const games = results("WWLWLWW", { start: "2026-05-01" });
    const input = makeInput(games);
    const w = writerWorld(input);
    const a = writeCatchUp(w, games, [])!;
    expect(a).toBeTruthy();
    expect(textOf(a)).toMatch(/5-2/);
    expect(textOf(a)).not.toMatch(GENDERED);
  });
});

describe("pitching lines", () => {
  it("read as one sentence with the decision", () => {
    const full = pitchingLine(line("sp", { outsPitched: 22, earnedRuns: 1, hitsAllowed: 7, strikeoutsPitched: 8 }))!;
    expect(full).toBe("allowed one earned run on seven hits over 7 1/3 innings, striking out eight");
    expect(withDecision(full, "earned the win")).toBe("allowed one earned run on seven hits over 7 1/3 innings, striking out eight, and earned the win");
    expect(pitchingLine(line("sp", { outsPitched: 27, earnedRuns: 0, hitsAllowed: 0, strikeoutsPitched: 11 }))).toBe("allowed no hits and no earned runs over nine innings, striking out 11");
    expect(pitchingLine(line("rp", { outsPitched: 3 }))).toBe("worked one inning");
    expect(withDecision(pitchingLine(line("rp", { outsPitched: 3 }))!, "earned the save")).toBe("worked one inning and earned the save");
    expect(pitchingLine(line("rp", { strikeoutsPitched: 2 }))).toBe("struck out two");
    expect(pitchingLine(line("rp", {}))).toBeNull();
  });
});

describe("game factory sanity", () => {
  it("builds games with ids", () => {
    expect(game({ runsFor: 1, runsAgainst: 0 }).id).toMatch(/^g/);
  });
});
