import { describe, expect, it } from "vitest";
import { computeTeamRecord, computeSeries, streakTimeline, streakStartIndex, headToHead } from "@/lib/stats/team";
import { game, results } from "./helpers/factories";

describe("team record", () => {
  it("counts wins, losses, splits and run differential from logged games", () => {
    const games = [
      game({ date: "2026-04-01", runsFor: 5, runsAgainst: 3, isHome: true }),
      game({ date: "2026-04-02", runsFor: 1, runsAgainst: 2, isHome: true }),
      game({ date: "2026-04-03", runsFor: 10, runsAgainst: 0, isHome: false }),
      game({ date: "2026-04-04", runsFor: 4, runsAgainst: 5, isHome: false, innings: 11 }),
    ];
    const r = computeTeamRecord(games);
    expect(r.wins).toBe(2);
    expect(r.losses).toBe(2);
    expect(r.pct).toBe(0.5);
    expect(r.runsFor).toBe(20);
    expect(r.runsAgainst).toBe(10);
    expect(r.runDiff).toBe(10);
    expect(r.home).toEqual({ wins: 1, losses: 1 });
    expect(r.away).toEqual({ wins: 1, losses: 1 });
    expect(r.oneRun).toEqual({ wins: 0, losses: 2 });
    expect(r.extraInnings).toEqual({ wins: 0, losses: 1 });
    expect(r.blowouts).toEqual({ wins: 1, losses: 0 });
    expect(r.shutoutsFor).toBe(1);
    expect(r.streak).toBe(-1);
  });

  it("orders games by date then doubleheader sequence regardless of input order", () => {
    const a = game({ date: "2026-04-02", seq: 2, runsFor: 1, runsAgainst: 0 });
    const b = game({ date: "2026-04-02", seq: 1, runsFor: 0, runsAgainst: 1 });
    const c = game({ date: "2026-04-01", runsFor: 0, runsAgainst: 1 });
    // Chronological: c (L), b (L), a (W) -> streak W1
    expect(computeTeamRecord([a, b, c]).streak).toBe(1);
    expect(computeTeamRecord([a, c, b]).longestLosingStreak).toBe(2);
  });

  it("adds a prior record and continues the prior streak", () => {
    const games = results("WW");
    const r = computeTeamRecord(games, { wins: 10, losses: 8, streak: 3, runsFor: null, runsAgainst: null });
    expect(r.wins).toBe(12);
    expect(r.losses).toBe(8);
    expect(r.streak).toBe(5);
    expect(r.longestWinStreak).toBe(5);
    expect(r.runsFor).toBeNull();
    expect(r.hasPrior).toBe(true);
  });

  it("does not continue a prior streak of the opposite sign", () => {
    const r = computeTeamRecord(results("W"), { wins: 3, losses: 5, streak: -4, runsFor: 20, runsAgainst: 30 });
    expect(r.streak).toBe(1);
    expect(r.longestLosingStreak).toBe(4);
    expect(r.runsFor).toBe(25);
  });

  it("returns an empty record with no games", () => {
    const r = computeTeamRecord([]);
    expect(r.wins).toBe(0);
    expect(r.pct).toBe(0);
    expect(r.streak).toBe(0);
  });
});

describe("streaks", () => {
  it("builds a signed timeline", () => {
    expect(streakTimeline(results("WWLLLW"))).toEqual([1, 2, -1, -2, -3, 1]);
    expect(streakTimeline(results("WL"), 2)).toEqual([3, -1]);
  });

  it("finds where a streak started, or -1 when it began before tracking", () => {
    const t = streakTimeline(results("WWLWW"), 2); // [3,4,-1,1,2]
    expect(streakStartIndex(t, 1)).toBe(-1);
    expect(streakStartIndex(t, 2)).toBe(2);
    expect(streakStartIndex(t, 4)).toBe(3);
  });
});

describe("series", () => {
  it("groups consecutive games against the same opponent and venue", () => {
    const games = [
      ...results("WWW", { start: "2026-04-01", opponentId: "NYY", isHome: true }),
      ...results("LWL", { start: "2026-04-04", opponentId: "TB", isHome: false }),
      ...results("L", { start: "2026-04-07", opponentId: "BAL", isHome: true }),
    ];
    const series = computeSeries(games);
    expect(series).toHaveLength(3);
    expect(series[0].result).toBe("SWEEP_FOR");
    expect(series[0].complete).toBe(true);
    expect(series[1].result).toBe("LOST");
    expect(series[2].complete).toBe(false);
    expect(series[2].result).toBe("IN_PROGRESS");
  });

  it("completes a series when its scheduled length is reached", () => {
    const games = results("LL", { opponentId: "NYY" }).map((g, i) => ({ ...g, seriesGameNumber: i + 1, seriesLength: 2 }));
    const [s] = computeSeries(games);
    expect(s.complete).toBe(true);
    expect(s.result).toBe("SWEEP_AGAINST");
  });

  it("starts a new series at an explicit game 1 against the same team", () => {
    const g1 = results("WW", { opponentId: "NYY" }).map((g, i) => ({ ...g, seriesGameNumber: i + 1 }));
    const g2 = results("L", { start: "2026-04-03", opponentId: "NYY" }).map((g) => ({ ...g, seriesGameNumber: 1 }));
    const series = computeSeries([...g1, ...g2]);
    expect(series).toHaveLength(2);
    expect(series[0].result).toBe("SWEEP_FOR");
  });

  it("decides postseason series by wins needed", () => {
    const ps = results("WLWW", { opponentId: "HOU", isHome: true }).map((g) => ({ ...g, gameType: "POSTSEASON", postseasonRound: "DIVISION_SERIES" }));
    const [s] = computeSeries(ps);
    expect(s.complete).toBe(true);
    expect(s.result).toBe("WON");
    const wc = results("LL", { opponentId: "SEA" }).map((g) => ({ ...g, gameType: "POSTSEASON", postseasonRound: "WILD_CARD" }));
    const [w] = computeSeries(wc);
    expect(w.complete).toBe(true);
    expect(w.result).toBe("SWEEP_AGAINST");
  });

  it("tracks head-to-head records", () => {
    const h = headToHead([...results("WWL", { opponentId: "NYY" }), ...results("L", { opponentId: "TB" })]);
    expect(h.get("NYY")).toEqual({ wins: 2, losses: 1 });
    expect(h.get("TB")).toEqual({ wins: 0, losses: 1 });
  });
});
