/**
 * Managing a universe: the save list, profile and Settings changes, restarting
 * a season, deleting a universe; the schedule (entry, CSV import, linking to
 * logged games) and the clock (by days, to the next game or series).
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { parseScheduleCsv, readScheduleDate, scheduleCsvTemplate, matchOpponent } from "@/lib/domain/schedule-csv";
import { advanceClock, nextSeriesStart } from "@/lib/server/calendar/clock";
import {
  addScheduledGames,
  clearUnplayedSchedule,
  deleteScheduledGame,
  importScheduleCsv,
  nextScheduledGame,
  seasonSchedule,
  setScheduledGameStatus,
  updateScheduledGame,
} from "@/lib/server/calendar/schedule";
import { deleteFranchise, listFranchises, restartSeason, updateClubIdentity, updateMilestones, updateProfile, updateSettings, updateThresholds } from "@/lib/server/franchise/manage";
import { deleteGame } from "@/lib/server/games/save";
import { reportInjury } from "@/lib/server/injuries/record";
import { changeRole } from "@/lib/server/roster/players";
import { recordSigning, recordTrade } from "@/lib/server/transactions/record";
import { ActionError } from "@/lib/server/universe/context";
import { loadSeasonSnapshot } from "@/lib/server/snapshot";
import { createTestDb } from "./helpers/test-db";
import { day, game, log, makeUniverse, OPENING_DAY, run, type Universe } from "./helpers/universe";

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

const profile = {
  saveName: "Pipeline test",
  managerName: "Jordan Hale",
  managerPersonality: "MOTIVATOR",
  designation: "CONTENDER",
  ownerExpectation: "PLAYOFFS",
  narrativeDifficulty: "STANDARD",
  ownerName: "Pat Lin",
  ownerStyle: "PATIENT",
  gmName: "Rae Moss",
  budgetLevel: "MEDIUM",
} as const;

function franchise() {
  return db.franchise.findUniqueOrThrow({ where: { id: u.franchiseId } });
}

function season() {
  return db.season.findUniqueOrThrow({ where: { id: u.seasonId } });
}

// ---------------------------------------------------------------------------

describe("the save list and deleting a universe", () => {
  it("lists saves with the club and the record (entered record plus logged games)", async () => {
    await log(db, u, game(day(0), u.teams.NYY, 5, 2), { run: false });
    await log(db, u, game(day(1), u.teams.NYY, 1, 2), { run: false });
    await log(db, u, game(day(2), u.teams.NYY, 4, 3), { run: false });
    const other = await makeUniverse(db, { saveName: "Second save", team: { mode: "MLB", key: "SEA" }, priorWins: 12, priorLosses: 17, currentDate: day(29), seed: "second-seed" });
    const list = await listFranchises(db);
    expect(list).toHaveLength(2);
    const mine = list.find((f) => f.id === u.franchiseId)!;
    expect(mine.team).toMatchObject({ name: "Red Sox", abbr: "BOS" });
    expect(mine.record).toEqual({ wins: 2, losses: 1 });
    expect(mine.seasonYear).toBe(2026);
    expect(list.find((f) => f.id === other.franchiseId)!.record).toEqual({ wins: 12, losses: 17 });
  });

  it("deletes a universe only when the save's name is typed, games included", async () => {
    await log(db, u, game(day(0), u.teams.NYY, 5, 2));
    await rejects(deleteFranchise(db, u.franchiseId, "wrong"), /Type the save's name \(Pipeline test\)/);
    await deleteFranchise(db, u.franchiseId, " Pipeline test ");
    expect(await db.franchise.count()).toBe(0);
    expect(await db.game.count()).toBe(0);
    expect(await db.team.count()).toBe(0);
    expect(await db.article.count()).toBe(0);
  });
});

describe("profile", () => {
  it("updates the manager and the front office, and a new identity applies to a season with no games", async () => {
    const r = await updateProfile(db, u.franchiseId, { ...profile, managerName: "Alex Rivera", designation: "REBUILD", ownerStyle: "DEMANDING", payrollNote: "Under the tax line" });
    expect(r.seasonExpectationUpdated).toBe(true);
    const f = await db.franchise.findUniqueOrThrow({ where: { id: u.franchiseId }, include: { frontOffice: true } });
    expect(f.managerName).toBe("Alex Rivera");
    expect(f.designation).toBe("REBUILD");
    expect(f.engineDirty).toBe(true);
    expect(f.frontOffice).toMatchObject({ ownerName: "Pat Lin", ownerStyle: "DEMANDING", gmName: "Rae Moss", payrollNote: "Under the tax line" });
    expect((await season()).expectation).toBe("REBUILD");
  });

  it("keeps the season's expectation once games are logged, unless asked", async () => {
    await log(db, u, game(day(0), u.teams.NYY, 5, 2));
    const kept = await updateProfile(db, u.franchiseId, { ...profile, designation: "REBUILD" });
    expect(kept.seasonExpectationUpdated).toBe(false);
    expect((await season()).expectation).toBe("CONTENDER");
    expect((await franchise()).designation).toBe("REBUILD");
    const applied = await updateProfile(db, u.franchiseId, { ...profile, designation: "WIN_NOW" }, { applyToSeason: true });
    expect(applied.seasonExpectationUpdated).toBe(true);
    expect((await season()).expectation).toBe("WIN_NOW");
    const snap = await loadSeasonSnapshot(db, u.franchiseId);
    expect(snap.input.designation).toBe("WIN_NOW");
  });

  it("validates the profile and the history years", async () => {
    await rejects(updateProfile(db, u.franchiseId, { ...profile, managerName: "  " }), /managerName/);
    await rejects(updateProfile(db, u.franchiseId, { ...profile, lastChampionshipYear: 2026 }), /has to be before 2026/);
    await updateProfile(db, u.franchiseId, { ...profile, lastChampionshipYear: 2018, lastPlayoffYear: 2021 });
    expect(await franchise()).toMatchObject({ lastChampionshipYear: 2018, lastPlayoffYear: 2021 });
  });

  it("recolors any club but renames only a fictional one", async () => {
    await updateClubIdentity(db, u.franchiseId, { primaryColor: "#112233" });
    expect((await db.team.findUniqueOrThrow({ where: { id: u.userTeamId } })).primaryColor).toBe("#112233");
    await rejects(updateClubIdentity(db, u.franchiseId, { primaryColor: "blue" }), /#1d4ed8/);
    await rejects(updateClubIdentity(db, u.franchiseId, { name: "Pilgrims" }), /Only a fictional club/);
    const custom = await makeUniverse(db, { saveName: "Custom", team: { mode: "CUSTOM", city: "Portland", name: "Pines", abbr: "POR", league: "NL", division: "WEST" }, seed: "custom-seed" });
    await updateClubIdentity(db, custom.franchiseId, { name: "Lumberjacks", abbr: "pdx" });
    expect(await db.team.findUniqueOrThrow({ where: { id: custom.userTeamId } })).toMatchObject({ name: "Lumberjacks", abbr: "PDX", city: "Portland" });
    await rejects(updateClubIdentity(db, custom.franchiseId, { abbr: "SEA" }), /already used by the Mariners/);
  });
});

describe("settings", () => {
  it("updates sliders and switches and flags the engine", async () => {
    await run(db, u);
    await updateSettings(db, u.franchiseId, { mediaIntensity: 90, randomEventFrequency: 0, statTracking: "NOTABLE", aiMode: "OFF" });
    const s = await db.franchiseSettings.findUniqueOrThrow({ where: { franchiseId: u.franchiseId } });
    expect(s).toMatchObject({ mediaIntensity: 90, randomEventFrequency: 0, statTracking: "NOTABLE", aiMode: "OFF", fanIntensity: 50 });
    expect((await franchise()).engineDirty).toBe(true);
    await rejects(updateSettings(db, u.franchiseId, { mediaIntensity: 101 }), /mediaIntensity/);
  });

  it("stores streak thresholds sorted and de-duplicated, and detection uses them", async () => {
    await updateThresholds(db, u.franchiseId, { winStreakThresholds: [6, 4, 4] });
    const snap = await loadSeasonSnapshot(db, u.franchiseId);
    expect(snap.input.settings.winStreakThresholds).toEqual([4, 6]);
    await rejects(updateThresholds(db, u.franchiseId, { winStreakThresholds: [1] }), /winStreakThresholds/);
    await rejects(updateThresholds(db, u.franchiseId, { hittingStreakThresholds: [] }), /hittingStreakThresholds/);
  });

  it("overrides milestone lists per stat and restores a default with null", async () => {
    let stored = await updateMilestones(db, u.franchiseId, { season: { HR: [15, 25, 25] }, career: { H: [500] } });
    expect(stored.season).toEqual({ HR: [15, 25] });
    let snap = await loadSeasonSnapshot(db, u.franchiseId);
    expect(snap.input.settings.seasonMilestones.HR).toEqual([15, 25]);
    expect(snap.input.settings.careerMilestones.H).toEqual([500]);
    expect(snap.input.settings.careerMilestones.HR).toEqual([100, 200, 300, 400, 500, 600, 700]);
    stored = await updateMilestones(db, u.franchiseId, { season: { HR: null } });
    expect(stored).toEqual({ career: { H: [500] }, season: {} });
    snap = await loadSeasonSnapshot(db, u.franchiseId);
    expect(snap.input.settings.seasonMilestones.HR).toEqual([20, 30, 40, 50, 60]);
  });
});

describe("restarting the season", () => {
  it("removes the season's history, undoes its moves and sends the clock back", async () => {
    const startingRoster = await db.player.findMany({ where: { franchiseId: u.franchiseId }, orderBy: { id: "asc" }, select: { id: true, teamId: true, rosterStatus: true, role: true } });
    await addScheduledGames(db, u.franchiseId, { games: [{ date: day(0), opponentId: u.teams.NYY, isHome: true }] });
    for (let i = 0; i < 6; i++) await log(db, u, game(day(i), u.teams.NYY, 6, 2), { run: false });
    await run(db, u);
    const ace = u.pitchers.find((p) => p.role === "ACE")!;
    const hitter = u.hitters[0];
    await reportInjury(db, u.franchiseId, { playerId: hitter.id, description: "Hamstring strain", severity: "IL_10" });
    await changeRole(db, u.franchiseId, u.hitters[1].id, "BENCH");
    await recordSigning(db, u.franchiseId, { newPlayer: { firstName: "Mo", lastName: "Vance", position: "RP", role: "MIDDLE_RELIEF" }, years: 1, salary: 900 });
    await recordTrade(db, u.franchiseId, { counterpartyTeamId: u.teams.SEA, sent: [{ playerId: ace.id }], acquired: [{ newPlayer: { firstName: "Kai", lastName: "Ferro", position: "SP", role: "ROTATION" } }] });
    await run(db, u);
    expect(await db.article.count({ where: { franchiseId: u.franchiseId } })).toBeGreaterThan(0);

    await rejects(restartSeason(db, u.franchiseId, { confirm: "NO" } as never), /Confirm the restart/);
    const r = await restartSeason(db, u.franchiseId, { confirm: "RESTART" });
    expect(r.currentDate).toBe(OPENING_DAY);
    expect(r.removed.games).toBe(6);
    expect(r.removed.transactions).toBe(2);
    for (const model of ["game", "article", "socialPost", "storyline", "narrativeEvent", "transaction", "injury", "metricChange"] as const) {
      expect(await (db[model] as unknown as { count: (a: object) => Promise<number> }).count({ where: model === "game" ? { seasonId: u.seasonId } : { franchiseId: u.franchiseId } }), model).toBe(0);
    }
    // The roster is back where it began: the trade and signing undone, the role restored, the injury cleared.
    const roster = await db.player.findMany({ where: { franchiseId: u.franchiseId }, orderBy: { id: "asc" }, select: { id: true, teamId: true, rosterStatus: true, role: true } });
    expect(roster).toEqual(startingRoster);
    const f = await franchise();
    expect(f.currentDate).toBe(OPENING_DAY);
    expect(f.engineDirty).toBe(true);
    expect((await season()).phase).toBe("REGULAR_SEASON");
    // The schedule stays, unplayed.
    const sched = await seasonSchedule(db, u.franchiseId);
    expect(sched.map((s) => [s.date, s.status, s.result])).toEqual([[day(0), "SCHEDULED", null]]);
    // The engine starts fresh and the universe works again.
    await run(db, u);
    await log(db, u, game(day(0), u.teams.NYY, 3, 1));
    expect((await seasonSchedule(db, u.franchiseId))[0].status).toBe("PLAYED");
  });

  it("goes back to where tracking began for a save started mid-season", async () => {
    const mid = await makeUniverse(db, { saveName: "Mid", team: { mode: "MLB", key: "SEA" }, priorWins: 12, priorLosses: 17, currentDate: day(30), seed: "mid-seed" });
    await db.franchise.update({ where: { id: mid.franchiseId }, data: { currentDate: day(40) } });
    await rejects(restartSeason(db, mid.franchiseId, { confirm: "RESTART", date: day(10) }), /covers the games before/);
    const r = await restartSeason(db, mid.franchiseId, { confirm: "RESTART" });
    expect(r.currentDate).toBe(day(30));
    const s = await db.season.findUniqueOrThrow({ where: { id: mid.seasonId } });
    expect([s.priorWins, s.priorLosses]).toEqual([12, 17]);
  });
});

// ---------------------------------------------------------------------------

describe("schedule CSV", () => {
  const teams = [
    { id: "t-nyy", key: "NYY", abbr: "NYY", city: "New York", name: "Yankees" },
    { id: "t-nym", key: "NYM", abbr: "NYM", city: "New York", name: "Mets" },
    { id: "t-tor", key: "TOR", abbr: "TOR", city: "Toronto", name: "Blue Jays" },
    { id: "t-ath", key: "ATH", abbr: "ATH", city: "", name: "Athletics" },
  ];

  it("reads dates in common forms", () => {
    expect(readScheduleDate("2026-04-01", 2026)).toBe("2026-04-01");
    expect(readScheduleDate("4/1/2026", 2026)).toBe("2026-04-01");
    expect(readScheduleDate("4/1/26", 2026)).toBe("2026-04-01");
    expect(readScheduleDate("4/1", 2026)).toBe("2026-04-01");
    expect(readScheduleDate("2/30", 2026)).toBeNull();
    expect(readScheduleDate("April 1", 2026)).toBeNull();
  });

  it("matches opponents by abbreviation, nickname, full name or a unique city, with @ and vs", () => {
    expect(matchOpponent("NYY", teams).team?.id).toBe("t-nyy");
    expect(matchOpponent("blue jays", teams).team?.id).toBe("t-tor");
    expect(matchOpponent("New York Mets", teams).team?.id).toBe("t-nym");
    expect(matchOpponent("Toronto", teams).team?.id).toBe("t-tor");
    expect(matchOpponent("@ Athletics", teams)).toMatchObject({ isHome: false, team: { id: "t-ath" } });
    expect(matchOpponent("at TOR", teams)).toMatchObject({ isHome: false, team: { id: "t-tor" } });
    expect(matchOpponent("vs. Yankees", teams)).toMatchObject({ isHome: true, team: { id: "t-nyy" } });
    expect(matchOpponent("Athletics", teams)).toMatchObject({ isHome: null, team: { id: "t-ath" } });
    expect(matchOpponent("New York", teams).problem).toMatch(/could be NYY or NYM/);
    expect(matchOpponent("Expos", teams).problem).toMatch(/No club called "Expos"/);
  });

  it("parses the template and reports bad rows by line", () => {
    const ok = parseScheduleCsv(scheduleCsvTemplate(), teams, 2026);
    expect(ok.errors).toEqual([]);
    expect(ok.rows.map((r) => [r.date, r.opponentId, r.isHome, r.seq])).toEqual([
      ["2026-04-01", "t-nyy", true, 1],
      ["2026-04-02", "t-nyy", true, 1],
      ["2026-04-04", "t-tor", false, 1],
      ["2026-04-05", "t-tor", false, 1],
      ["2026-04-05", "t-tor", false, 2],
    ]);
    const bad = parseScheduleCsv(
      ["Date;Opponent;Home/Away", "4/1;NYY;H", "4/2;New York;H", "4/3;TOR;", "13/40;TOR;A", "4/4;@TOR;H", "4/1;TOR;A", "4/5;TOR;maybe"].join("\n"),
      teams,
      2026,
    );
    expect(bad.rows).toHaveLength(1);
    expect(bad.errors.map((e) => e.line)).toEqual([3, 4, 5, 6, 7, 8]);
    expect(bad.errors[1].message).toMatch(/Home or away/);
    expect(bad.errors[3].message).toMatch(/disagree/);
    expect(bad.errors[4].message).toMatch(/Two games on 2026-04-01/);
    expect(parseScheduleCsv("Day,Club\n4/1,NYY", teams, 2026).errors[0].message).toMatch(/Date and an Opponent column/);
  });
});

describe("the schedule", () => {
  it("adds games, refuses clashes and dates outside the season, and links logged games", async () => {
    const r = await addScheduledGames(db, u.franchiseId, {
      games: [
        { date: day(0), opponentId: u.teams.NYY, isHome: true },
        { date: day(1), opponentId: u.teams.NYY, isHome: true },
      ],
    });
    expect(r).toEqual({ added: 2, linked: 0 });
    await rejects(addScheduledGames(db, u.franchiseId, { games: [{ date: day(1), opponentId: u.teams.TOR, isHome: false }] }), /already scheduled/);
    await rejects(addScheduledGames(db, u.franchiseId, { games: [{ date: "2026-02-01", opponentId: u.teams.TOR, isHome: false }] }), /outside the 2026 regular season/);
    await rejects(addScheduledGames(db, u.franchiseId, { games: [{ date: day(5), opponentId: u.userTeamId, isHome: false }] }), /can't play itself/);
    await rejects(addScheduledGames(db, u.franchiseId, { games: [{ date: day(5), opponentId: u.teams.TOR, isHome: true, gameType: "POSTSEASON" }] }), /postseasonRound/);

    // Logging the game links it; editing its opponent releases it; deleting the game puts it back on the calendar.
    const { gameId } = await log(db, u, game(day(0), u.teams.NYY, 4, 2), { run: false });
    let sched = await seasonSchedule(db, u.franchiseId);
    expect(sched[0]).toMatchObject({ status: "PLAYED", result: { gameId, runsFor: 4, runsAgainst: 2 } });
    await log(db, u, game(day(0), u.teams.TOR, 4, 2), { gameId, run: false });
    sched = await seasonSchedule(db, u.franchiseId);
    expect(sched[0]).toMatchObject({ status: "SCHEDULED", result: null });
    await log(db, u, game(day(0), u.teams.NYY, 4, 2), { gameId, run: false });
    expect((await seasonSchedule(db, u.franchiseId))[0].status).toBe("PLAYED");
    await deleteGame(db, u.franchiseId, gameId);
    expect((await seasonSchedule(db, u.franchiseId))[0]).toMatchObject({ status: "SCHEDULED", result: null });

    // A game logged before it was scheduled is linked when the entry is added.
    await log(db, u, game(day(3), u.teams.TOR, 1, 0, { isHome: false }), { run: false });
    expect(await addScheduledGames(db, u.franchiseId, { games: [{ date: day(3), opponentId: u.teams.TOR, isHome: false }] })).toEqual({ added: 1, linked: 1 });
  });

  it("never puts more regular-season games on the calendar than the season has", async () => {
    const short = await makeUniverse(db, { saveName: "Short", seasonLength: 52, priorWins: 25, priorLosses: 25, currentDate: day(30), team: { mode: "MLB", key: "SEA" }, seed: "short-seed" });
    await rejects(
      addScheduledGames(db, short.franchiseId, { games: [0, 1, 2].map((i) => ({ date: day(31 + i), opponentId: short.teams.NYY, isHome: true })) }),
      /put 53 regular-season games on the calendar; the season has 52/,
    );
    await addScheduledGames(db, short.franchiseId, { games: [0, 1].map((i) => ({ date: day(31 + i), opponentId: short.teams.NYY, isHome: true })) });
    const [first] = await seasonSchedule(db, short.franchiseId);
    await setScheduledGameStatus(db, short.franchiseId, first.id, "CANCELLED");
    await addScheduledGames(db, short.franchiseId, { games: [{ date: day(33), opponentId: short.teams.NYY, isHome: true }] });
    await rejects(setScheduledGameStatus(db, short.franchiseId, first.id, "SCHEDULED"), /only has 52 games/);
  });

  it("imports a CSV all or nothing", async () => {
    const csv = ["Date,Opponent,Home/Away", `${day(0)},NYY,H`, `${day(1)},Yankees,H`, `${day(3)},@Blue Jays,`].join("\n");
    const r = await importScheduleCsv(db, u.franchiseId, csv);
    expect(r).toEqual({ added: 3, linked: 0, errors: [] });
    const bad = await importScheduleCsv(db, u.franchiseId, ["Date,Opponent,Home/Away", `${day(5)},NYY,H`, `${day(6)},Expos,H`].join("\n"));
    expect(bad.added).toBe(0);
    expect(bad.errors).toEqual([{ line: 3, message: 'No club called "Expos" in this universe.' }]);
    expect(await db.scheduledGame.count({ where: { seasonId: u.seasonId } })).toBe(3);
  });

  it("edits, cancels, deletes and clears unplayed games, and finds the next game to log", async () => {
    await addScheduledGames(db, u.franchiseId, {
      games: [
        { date: day(0), opponentId: u.teams.NYY, isHome: true },
        { date: day(1), opponentId: u.teams.NYY, isHome: true },
        { date: day(2), opponentId: u.teams.TOR, isHome: false },
      ],
    });
    let sched = await seasonSchedule(db, u.franchiseId);
    expect((await nextScheduledGame(db, u.franchiseId))?.id).toBe(sched[0].id);
    await log(db, u, game(day(0), u.teams.NYY, 2, 1), { run: false });
    await rejects(updateScheduledGame(db, u.franchiseId, sched[0].id, { date: day(0), opponentId: u.teams.TOR, isHome: true }), /Edit the logged game instead/);
    expect((await nextScheduledGame(db, u.franchiseId))?.id).toBe(sched[1].id);
    await updateScheduledGame(db, u.franchiseId, sched[2].id, { date: day(4), opponentId: u.teams.TOR, isHome: false });
    await setScheduledGameStatus(db, u.franchiseId, sched[1].id, "CANCELLED");
    expect((await nextScheduledGame(db, u.franchiseId))).toMatchObject({ date: day(4), opponent: { abbr: "TOR" } });
    await deleteScheduledGame(db, u.franchiseId, sched[2].id);
    expect(await clearUnplayedSchedule(db, u.franchiseId)).toBe(1);
    sched = await seasonSchedule(db, u.franchiseId);
    expect(sched.map((s) => s.status)).toEqual(["PLAYED"]);
  });
});

describe("the clock", () => {
  it("finds the start of the next series", () => {
    const g = (date: string, opponentId: string, isHome = true, seq = 1) => ({ date, seq, opponentId, isHome });
    const plan = [g(day(0), "NYY"), g(day(1), "NYY"), g(day(2), "NYY"), g(day(3), "TOR", false), g(day(4), "TOR", false), g(day(6), "TOR", true)];
    expect(nextSeriesStart(day(0), plan, plan)).toBe(day(3));
    expect(nextSeriesStart(day(2), plan, plan)).toBe(day(3));
    expect(nextSeriesStart(day(3), plan, plan)).toBe(day(6));
    // On an off day before a series, the next series is the one that starts next.
    expect(nextSeriesStart(day(5), plan, plan)).toBe(day(6));
    expect(nextSeriesStart(day(6), plan, plan)).toBeNull();
    // Same opponent after a long break is a new series.
    const gap = [g(day(0), "NYY"), g(day(5), "NYY")];
    expect(nextSeriesStart(day(0), gap, gap)).toBe(day(5));
  });

  it("advances by days and lists the scheduled games it passed unlogged", async () => {
    await addScheduledGames(db, u.franchiseId, {
      games: [
        { date: day(0), opponentId: u.teams.NYY, isHome: true },
        { date: day(1), opponentId: u.teams.NYY, isHome: true },
        { date: day(2), opponentId: u.teams.NYY, isHome: true },
      ],
    });
    await log(db, u, game(day(0), u.teams.NYY, 3, 2), { run: false });
    const r = await advanceClock(db, u.franchiseId, { mode: "DAYS", days: 2 });
    expect(r).toMatchObject({ from: day(0), to: day(2), days: 2, phase: "REGULAR_SEASON", regularSeasonOver: false });
    expect(r.unlogged.map((x) => [x.date, x.opponent])).toEqual([[day(1), "Yankees"]]);
    expect((await franchise()).currentDate).toBe(day(2));
    // Nothing was invented for the skipped game.
    expect(await db.game.count({ where: { seasonId: u.seasonId } })).toBe(1);
  });

  it("jumps to the next game and the next series from the schedule", async () => {
    await addScheduledGames(db, u.franchiseId, {
      games: [
        { date: day(0), opponentId: u.teams.NYY, isHome: true },
        { date: day(1), opponentId: u.teams.NYY, isHome: true },
        { date: day(3), opponentId: u.teams.TOR, isHome: false },
        { date: day(4), opponentId: u.teams.TOR, isHome: false },
        { date: day(5), opponentId: u.teams.TOR, isHome: false, seq: 1 },
        { date: day(5), opponentId: u.teams.TOR, isHome: false, seq: 2 },
        { date: day(7), opponentId: u.teams.SEA, isHome: true },
      ],
    });
    expect((await advanceClock(db, u.franchiseId, { mode: "NEXT_GAME" })).to).toBe(day(1));
    expect((await advanceClock(db, u.franchiseId, { mode: "NEXT_SERIES" })).to).toBe(day(3));
    expect((await advanceClock(db, u.franchiseId, { mode: "NEXT_SERIES" })).to).toBe(day(7));
    await rejects(advanceClock(db, u.franchiseId, { mode: "NEXT_SERIES" }), /no upcoming games on your schedule/);
    await rejects(advanceClock(db, u.franchiseId, { mode: "NEXT_GAME" }), /no upcoming games/);
  });

  it("only moves forward, within the season, a bounded step at a time", async () => {
    await rejects(advanceClock(db, u.franchiseId, { mode: "DATE", date: day(0) }), /only moves forward/);
    await rejects(advanceClock(db, u.franchiseId, { mode: "DAYS", days: 61 } as never), /60/);
    await rejects(advanceClock(db, u.franchiseId, { mode: "DATE", date: day(160) }), /Move up to 150 days/);
    const s = await season();
    await db.franchise.update({ where: { id: u.franchiseId }, data: { currentDate: s.regularSeasonEnd } });
    const over = await advanceClock(db, u.franchiseId, { mode: "DAYS", days: 3 });
    expect(over.regularSeasonOver).toBe(true);
    expect(over.phase).toBe("REGULAR_SEASON");
    await rejects(advanceClock(db, u.franchiseId, { mode: "DAYS", days: 50 }), /postseason window closes/);
  });

  it("moves a preseason universe into the regular season on opening day", async () => {
    const pre = await makeUniverse(db, { saveName: "Pre", currentDate: addDaysSafe(OPENING_DAY, -10), team: { mode: "MLB", key: "SEA" }, seed: "pre-seed" });
    expect((await db.season.findUniqueOrThrow({ where: { id: pre.seasonId } })).phase).toBe("PRESEASON");
    const r = await advanceClock(db, pre.franchiseId, { mode: "DATE", date: OPENING_DAY });
    expect(r.phase).toBe("REGULAR_SEASON");
    expect((await db.season.findUniqueOrThrow({ where: { id: pre.seasonId } })).phase).toBe("REGULAR_SEASON");
  });
});

function addDaysSafe(iso: string, n: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
