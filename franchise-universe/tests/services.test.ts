/**
 * The user's actions against a real database: trades and their undo, roster
 * moves, signings and extensions, the injury report, roster editing and CSV
 * import, and the storyline controls (resolve, reopen, notes, custom arcs,
 * custom events, calendar marks, coverage corrections).
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { parseRosterCsv, parseSalary, rosterCsvTemplate } from "@/lib/domain/roster-csv";
import { parseCsv, toCsv } from "@/lib/util/csv";
import { deleteInjury, markReturned, reportInjury, updateInjury } from "@/lib/server/injuries/record";
import { adjustPlayerMetric, adjustRelationship, changeRole, createPlayer, deletePlayer, importPlayers, setRelationship, updatePlayer } from "@/lib/server/roster/players";
import {
  addCalendarMark,
  addCustomEvent,
  addStorylineNote,
  createCustomStoryline,
  deleteCalendarMark,
  deleteCustomEvent,
  editStoryline,
  markArticlesRead,
  reopenStoryline,
  resolveStoryline,
  setArticleHidden,
  setPostHidden,
  setStorylineFlags,
} from "@/lib/server/storylines/controls";
import { deleteTransaction, recordExtension, recordMove, recordSigning, recordTrade } from "@/lib/server/transactions/record";
import { ActionError } from "@/lib/server/universe/context";
import type { PlayerInput } from "@/lib/domain/inputs";
import { addDays } from "@/lib/util/dates";
import { createTestDb } from "./helpers/test-db";
import { day, game, log, makeUniverse, OPENING_DAY, run, type Universe } from "./helpers/universe";

let db: PrismaClient;
let cleanup: () => Promise<void>;
let u: Universe;

beforeEach(async () => {
  ({ db, cleanup } = await createTestDb());
  u = await makeUniverse(db);
  await run(db, u);
});

afterEach(async () => {
  await cleanup();
});

function facts(e: { payload: string }): Record<string, unknown> {
  return (JSON.parse(e.payload) as { facts: Record<string, unknown> }).facts;
}

function events(type: string, status: "ACTIVE" | "INVALIDATED" | "ANY" = "ACTIVE") {
  return db.narrativeEvent.findMany({ where: { franchiseId: u.franchiseId, type, ...(status === "ANY" ? {} : { status }) }, orderBy: [{ date: "asc" }, { createdAt: "asc" }] });
}

async function setClock(date: string) {
  await db.franchise.update({ where: { id: u.franchiseId }, data: { currentDate: date } });
}

function player(id: string) {
  return db.player.findUniqueOrThrow({ where: { id } });
}

function newPlayer(over: Partial<PlayerInput> = {}): PlayerInput {
  return { firstName: "Dario", lastName: "Quintero", position: "SP", role: "ROTATION", overall: 81, age: 29, ...over };
}

/** A player on another club's file (other clubs keep no rosters unless the user adds them). */
async function otherClubPlayer(teamKey: string, first: string, last: string, position = "SP") {
  return db.player.create({ data: { franchiseId: u.franchiseId, teamId: u.teams[teamKey], firstName: first, lastName: last, position, role: position === "SP" ? "ROTATION" : "STARTER", rosterStatus: "ACTIVE", personality: "QUIET_PRO", overall: 84 } });
}

async function rejects(p: Promise<unknown>, pattern: RegExp) {
  await expect(p).rejects.toBeInstanceOf(ActionError);
  await expect(p).rejects.toThrow(pattern);
}

// ---------------------------------------------------------------------------

describe("trades", () => {
  it("moves the players, records one event with the facts, and is covered", async () => {
    await setClock(day(20));
    const sent = u.hitters[0];
    const target = await otherClubPlayer("CHC", "Marcus", "Ellery");
    const { transactionId, acquiredIds } = await recordTrade(db, u.franchiseId, {
      counterpartyTeamId: u.teams.CHC,
      acquired: [{ playerId: target.id }, { newPlayer: newPlayer() }],
      sent: [{ playerId: sent.id }, { label: "a minor-league infielder", isProspect: true }],
      notes: "Needed a starter.",
    });
    expect(acquiredIds).toHaveLength(2);
    expect((await player(target.id)).teamId).toBe(u.userTeamId);
    expect((await player(sent.id)).teamId).toBe(u.teams.CHC);
    const created = await player(acquiredIds[1]);
    expect(created.teamId).toBe(u.userTeamId);
    expect(created.rosterStatus).toBe("ACTIVE");
    expect(created.ageAsOfYear).toBe(2026);

    const t = await db.transaction.findUniqueOrThrow({ where: { id: transactionId }, include: { assets: true } });
    expect(t.type).toBe("TRADE");
    expect(t.summary).toBe(`Acquired Marcus Ellery and Dario Quintero from the Chicago Cubs for ${sent.name} and a minor-league infielder.`);
    expect(t.assets.find((a) => a.playerId === acquiredIds[1])?.created).toBe(true);

    const [trade] = await events("TRADE_MADE");
    expect(trade.dedupeKey).toBe(`txn:${transactionId}`);
    expect(facts(trade)).toMatchObject({ transactionId, acquired: acquiredIds, sent: [sent.id], sentProspects: 1, counterpartyTeamId: u.teams.CHC, deadline: false });

    await run(db, u);
    const coverage = await db.article.findMany({ where: { franchiseId: u.franchiseId, eventId: trade.id, retracted: false } });
    expect(coverage.length).toBeGreaterThan(0);
    const arc = await db.storyline.findFirst({ where: { franchiseId: u.franchiseId, type: "TRADE" } });
    expect(arc?.status).not.toBe("ARCHIVED");
  });

  it("knows a deadline deal", async () => {
    const season = await db.season.findUniqueOrThrow({ where: { id: u.seasonId } });
    await setClock(season.tradeDeadline);
    await recordTrade(db, u.franchiseId, { counterpartyTeamId: u.teams.SEA, acquired: [{ newPlayer: newPlayer() }], sent: [{ label: "two prospects", isProspect: true }] });
    expect(facts((await events("TRADE_MADE"))[0]).deadline).toBe(true);
  });

  it("deleting a trade puts the roster back and withdraws the coverage", async () => {
    await setClock(day(20));
    const sent = u.hitters[1];
    const before = await player(sent.id);
    const target = await otherClubPlayer("CHC", "Marcus", "Ellery");
    const { transactionId, acquiredIds } = await recordTrade(db, u.franchiseId, {
      counterpartyTeamId: u.teams.CHC,
      acquired: [{ playerId: target.id }, { newPlayer: newPlayer({ personality: "MEDIA_DARLING" }) }],
      sent: [{ playerId: sent.id }],
    });
    expect(await db.socialAccount.count({ where: { playerId: acquiredIds[1] } })).toBe(1);
    await run(db, u);
    const [trade] = await events("TRADE_MADE");
    expect(await db.article.count({ where: { eventId: trade.id, retracted: false } })).toBeGreaterThan(0);

    await deleteTransaction(db, u.franchiseId, transactionId);
    const restored = await player(sent.id);
    expect({ teamId: restored.teamId, rosterStatus: restored.rosterStatus, role: restored.role }).toEqual({ teamId: before.teamId, rosterStatus: before.rosterStatus, role: before.role });
    expect((await player(target.id)).teamId).toBe(u.teams.CHC);
    // The player created for the trade never played: removed with the trade.
    expect(await db.player.findUnique({ where: { id: acquiredIds[1] } })).toBeNull();
    expect(await db.socialAccount.count({ where: { playerId: acquiredIds[1] } })).toBe(0);
    expect(await db.transaction.count({ where: { id: transactionId } })).toBe(0);
    expect((await db.narrativeEvent.findUniqueOrThrow({ where: { id: trade.id } })).status).toBe("INVALIDATED");
    const articles = await db.article.findMany({ where: { eventId: trade.id } });
    expect(articles.every((a) => a.retracted && a.correctionNote?.startsWith("Retracted: the trade was deleted."))).toBe(true);

    await run(db, u);
    const arc = await db.storyline.findFirst({ where: { franchiseId: u.franchiseId, type: "TRADE" } });
    expect(arc?.status).toBe("ARCHIVED");
  });

  it("a player who already played for you is sent back, not deleted, when the trade is undone", async () => {
    await setClock(day(5));
    const { transactionId, acquiredIds } = await recordTrade(db, u.franchiseId, { counterpartyTeamId: u.teams.CHC, acquired: [{ newPlayer: newPlayer({ position: "1B", role: "STARTER" }) }], sent: [{ label: "cash considerations", isProspect: false }] });
    await log(db, u, game(day(6), u.teams.NYY, 4, 2, { lines: [{ playerId: acquiredIds[0], atBats: 4, hits: 2, homeRuns: 1, rbi: 2 }] }));
    await deleteTransaction(db, u.franchiseId, transactionId);
    const p = await player(acquiredIds[0]);
    expect(p.teamId).toBe(u.teams.CHC);
  });

  it("ends the rumors about the players involved, and brings them back if the trade is undone", async () => {
    await setClock(day(20));
    const sent = u.hitters[2];
    const rumor = await db.tradeRumor.create({
      data: { franchiseId: u.franchiseId, seasonId: u.seasonId, date: day(15), playerId: sent.id, subjectLabel: sent.name, direction: "SHOPPING", credibility: 60, motivation: "Clearing a spot", status: "HEATING_UP", updates: JSON.stringify([{ date: day(18), text: "Talks picked up.", status: "HEATING_UP" }]), dedupeKey: "rumor-test" },
    });
    const { transactionId } = await recordTrade(db, u.franchiseId, { counterpartyTeamId: u.teams.CHC, acquired: [{ newPlayer: newPlayer() }], sent: [{ playerId: sent.id }] });
    const done = await db.tradeRumor.findUniqueOrThrow({ where: { id: rumor.id } });
    expect(done.status).toBe("COMPLETED");
    expect(done.resolvedTransactionId).toBe(transactionId);
    const [resolved] = await events("RUMOR_RESOLVED");
    expect(resolved.origin).toBe("SYSTEM");
    expect(facts(resolved)).toMatchObject({ rumorId: rumor.id, status: "TRADED" });

    await deleteTransaction(db, u.franchiseId, transactionId);
    const back = await db.tradeRumor.findUniqueOrThrow({ where: { id: rumor.id } });
    expect(back.status).toBe("HEATING_UP");
    expect(back.resolvedTransactionId).toBeNull();
    expect(JSON.parse(back.updates)).toEqual([{ date: day(18), text: "Talks picked up.", status: "HEATING_UP" }]);
    expect(await events("RUMOR_RESOLVED")).toHaveLength(0);
  });

  it("refuses to undo a trade while a later move involves the same player", async () => {
    await setClock(day(20));
    const { transactionId, acquiredIds } = await recordTrade(db, u.franchiseId, { counterpartyTeamId: u.teams.CHC, acquired: [{ newPlayer: newPlayer() }], sent: [{ label: "a prospect", isProspect: true }] });
    await recordMove(db, u.franchiseId, { playerId: acquiredIds[0], kind: "OPTION" });
    await rejects(deleteTransaction(db, u.franchiseId, transactionId), /later move involves the same player/);
  });

  it("validates the deal", async () => {
    await setClock(day(20));
    await rejects(recordTrade(db, u.franchiseId, { counterpartyTeamId: u.userTeamId, sent: [{ label: "x", isProspect: true }] }), /trade with itself/);
    await rejects(recordTrade(db, u.franchiseId, { counterpartyTeamId: u.teams.CHC, acquired: [], sent: [] }), /at least one player/);
    await rejects(recordTrade(db, u.franchiseId, { counterpartyTeamId: u.teams.CHC, sent: [{ playerId: u.hitters[0].id }, { playerId: u.hitters[0].id }] }), /listed twice/);
    const outsider = await otherClubPlayer("NYY", "Theo", "Vance");
    await rejects(recordTrade(db, u.franchiseId, { counterpartyTeamId: u.teams.CHC, sent: [{ playerId: outsider.id }] }), /isn't in your organization/);
    await rejects(recordTrade(db, u.franchiseId, { date: day(21), counterpartyTeamId: u.teams.CHC, sent: [{ label: "x", isProspect: true }] }), /after the universe's current date/);
    await rejects(recordTrade(db, u.franchiseId, { date: addDays(OPENING_DAY, -200), counterpartyTeamId: u.teams.CHC, sent: [{ label: "x", isProspect: true }] }), /earlier season/);
    // Nothing was written by the refused attempts.
    expect(await db.transaction.count({ where: { franchiseId: u.franchiseId } })).toBe(0);
  });

  it("a move entered long after it happened is history, not news", async () => {
    await setClock(day(30));
    await recordTrade(db, u.franchiseId, { date: day(5), counterpartyTeamId: u.teams.CHC, acquired: [{ newPlayer: newPlayer() }], sent: [{ label: "a prospect", isProspect: true }] });
    const [trade] = await events("TRADE_MADE");
    expect(trade.retroactive).toBe(true);
    await run(db, u);
    expect(await db.article.count({ where: { eventId: trade.id } })).toBe(0);
  });
});

describe("moves, signings and extensions", () => {
  it("options and calls up a player, with the rules enforced", async () => {
    const p = u.hitters[3];
    await rejects(recordMove(db, u.franchiseId, { playerId: p.id, kind: "CALL_UP" }), /minor-league system/);
    const { transactionId } = await recordMove(db, u.franchiseId, { playerId: p.id, kind: "OPTION", note: "Needs at-bats." });
    expect((await player(p.id)).rosterStatus).toBe("MINORS");
    const [down] = await events("SENT_DOWN");
    expect(facts(down)).toEqual({ transactionId, playerId: p.id });
    await recordMove(db, u.franchiseId, { playerId: p.id, kind: "CALL_UP" });
    expect((await player(p.id)).rosterStatus).toBe("ACTIVE");
    expect(await events("CALL_UP")).toHaveLength(1);
  });

  it("releases and retires players", async () => {
    const a = u.hitters[4];
    await recordMove(db, u.franchiseId, { playerId: a.id, kind: "RELEASE" });
    const released = await player(a.id);
    expect(released.teamId).toBeNull();
    expect(released.rosterStatus).toBe("FREE_AGENT");
    await recordMove(db, u.franchiseId, { playerId: a.id, kind: "RETIREMENT" });
    expect((await player(a.id)).rosterStatus).toBe("RETIRED");
    await rejects(recordMove(db, u.franchiseId, { playerId: a.id, kind: "RETIREMENT" }), /can retire here/);
    expect(await events("PLAYER_RELEASED")).toHaveLength(1);
    expect(await events("RETIREMENT")).toHaveLength(1);
  });

  it("undoing a move restores the exact prior state", async () => {
    const a = u.hitters[4];
    const before = await player(a.id);
    const { transactionId } = await recordMove(db, u.franchiseId, { playerId: a.id, kind: "RELEASE" });
    await deleteTransaction(db, u.franchiseId, transactionId);
    const after = await player(a.id);
    expect({ teamId: after.teamId, rosterStatus: after.rosterStatus }).toEqual({ teamId: before.teamId, rosterStatus: before.rosterStatus });
    expect(await events("PLAYER_RELEASED")).toHaveLength(0);
  });

  it("signs a new player and a free agent, and extends a contract after the current deal", async () => {
    const signed = await recordSigning(db, u.franchiseId, { newPlayer: newPlayer({ firstName: "Ike", lastName: "Mbeki", position: "RP", role: "SETUP" }), years: 2, salary: 4500 });
    const p = await player(signed.playerId);
    expect({ teamId: p.teamId, salary: p.salary, contractYears: p.contractYears, contractExpiresAfter: p.contractExpiresAfter }).toEqual({ teamId: u.userTeamId, salary: 4500, contractYears: 2, contractExpiresAfter: 2027 });
    expect(facts((await events("PLAYER_SIGNED"))[0])).toMatchObject({ playerId: p.id, years: 2, salary: 4500 });

    await rejects(recordSigning(db, u.franchiseId, { playerId: p.id }), /already in your organization/);
    await rejects(recordSigning(db, u.franchiseId, { playerId: p.id, newPlayer: newPlayer() }), /Choose a player on file or add a new one/);

    await db.player.update({ where: { id: p.id }, data: { contractExpiresAfter: 2027 } });
    await recordExtension(db, u.franchiseId, { playerId: p.id, years: 3, salary: 9000 });
    const ext = await player(p.id);
    expect({ salary: ext.salary, contractExpiresAfter: ext.contractExpiresAfter, contractYears: ext.contractYears }).toEqual({ salary: 9000, contractExpiresAfter: 2030, contractYears: 5 });
    await rejects(recordExtension(db, u.franchiseId, { playerId: p.id }), /years or the salary/);
  });
});

describe("the injury report", () => {
  it("reports, updates, corrects and closes an injury, with coverage that follows", async () => {
    await setClock(day(10));
    const p = u.pitchers[0];
    const { injuryId } = await reportInjury(db, u.franchiseId, { playerId: p.id, description: "Right elbow inflammation", severity: "IL_15" });
    const injured = await player(p.id);
    expect(injured.rosterStatus).toBe("INJURED");
    const inj = await db.injury.findUniqueOrThrow({ where: { id: injuryId } });
    expect({ date: inj.date, expectedDays: inj.expectedDays, expectedReturnDate: inj.expectedReturnDate }).toEqual({ date: day(10), expectedDays: 15, expectedReturnDate: day(25) });
    await rejects(reportInjury(db, u.franchiseId, { playerId: p.id, description: "Again", severity: "IL_10" }), /already has an open injury/);

    await run(db, u);
    const [reported] = await events("INJURY_REPORTED");
    expect(await db.article.count({ where: { eventId: reported.id, retracted: false } })).toBeGreaterThan(0);
    const arc = await db.storyline.findFirstOrThrow({ where: { franchiseId: u.franchiseId, type: "INJURY" } });
    expect(arc.status).toBe("ACTIVE");

    // A correction replaces the report (same key, new facts), it doesn't add news.
    await updateInjury(db, u.franchiseId, injuryId, { mode: "CORRECT", severity: "IL_10", expectedReturnDate: day(20) });
    const versions = await events("INJURY_REPORTED", "ANY");
    expect(versions.map((v) => v.status)).toEqual(["INVALIDATED", "ACTIVE"]);
    expect(facts(versions[1])).toMatchObject({ severity: "IL_10", expectedDays: 10 });
    expect(await events("INJURY_UPDATED")).toHaveLength(0);

    // News: a setback.
    await setClock(day(14));
    await updateInjury(db, u.franchiseId, injuryId, { mode: "UPDATE", severity: "IL_60", note: "Further imaging showed a strain." });
    const [update] = await events("INJURY_UPDATED");
    expect(update.dedupeKey).toBe(`injury:${injuryId}:update:1`);
    expect(facts(update)).toMatchObject({ severity: "IL_60", setback: true });
    await run(db, u);
    const escalated = await db.storyline.findFirstOrThrow({ where: { id: arc.id }, include: { developments: true } });
    expect(escalated.status).toBe("ESCALATING");
    expect(escalated.developments.some((d) => d.body.includes("Further imaging showed a strain."))).toBe(true);

    await setClock(day(40));
    await markReturned(db, u.franchiseId, injuryId);
    expect((await player(p.id)).rosterStatus).toBe("ACTIVE");
    const [back] = await events("INJURY_RETURN");
    expect(facts(back)).toMatchObject({ daysOut: 30 });
    await rejects(markReturned(db, u.franchiseId, injuryId), /already returned/);
    await run(db, u);
    expect((await db.storyline.findUniqueOrThrow({ where: { id: arc.id } })).status).toBe("RESOLVED");
  });

  it("keeps a day-to-day player active", async () => {
    const p = u.hitters[0];
    await reportInjury(db, u.franchiseId, { playerId: p.id, description: "Sore hamstring", severity: "DAY_TO_DAY" });
    expect((await player(p.id)).rosterStatus).toBe("ACTIVE");
  });

  it("deleting an injury entered by mistake withdraws everything about it", async () => {
    await setClock(day(10));
    const p = u.hitters[0];
    const { injuryId } = await reportInjury(db, u.franchiseId, { playerId: p.id, description: "Wrist contusion", severity: "IL_10" });
    await updateInjury(db, u.franchiseId, injuryId, { mode: "UPDATE", note: "Swinging a bat." });
    await run(db, u);
    await deleteInjury(db, u.franchiseId, injuryId);
    expect((await player(p.id)).rosterStatus).toBe("ACTIVE");
    expect(await events("INJURY_REPORTED")).toHaveLength(0);
    expect(await events("INJURY_UPDATED")).toHaveLength(0);
    await run(db, u);
    const arc = await db.storyline.findFirstOrThrow({ where: { franchiseId: u.franchiseId, type: "INJURY" } });
    expect(arc.status).toBe("ARCHIVED");
  });

  it("dates an injury from the game it happened in", async () => {
    const { gameId } = await log(db, u, game(day(3), u.teams.NYY, 2, 5));
    await setClock(day(6));
    const p = u.hitters[1];
    const { injuryId } = await reportInjury(db, u.franchiseId, { playerId: p.id, description: "Hit by a pitch on the hand", severity: "IL_10", gameId });
    expect((await db.injury.findUniqueOrThrow({ where: { id: injuryId } })).date).toBe(day(3));
  });
});

describe("the roster", () => {
  it("adds players, keeps numbers unique, and gives outgoing personalities a social account", async () => {
    const taken = await db.player.update({ where: { id: u.hitters[0].id }, data: { jerseyNumber: 77 } });
    await rejects(createPlayer(db, u.franchiseId, newPlayer({ jerseyNumber: 77 })), new RegExp(`Number 77 already belongs to ${taken.firstName} ${taken.lastName}`));
    // A minor leaguer's number doesn't block anyone.
    await db.player.update({ where: { id: u.hitters[0].id }, data: { rosterStatus: "MINORS" } });
    const ok = await createPlayer(db, u.franchiseId, newPlayer({ firstName: "Abe", lastName: "Lindqvist", jerseyNumber: 77, personality: "RESERVED" }));
    expect(ok.jerseyNumber).toBe(77);
    await rejects(createPlayer(db, u.franchiseId, newPlayer({ rosterStatus: "INJURED" })), /injury report/);
    const quiet = await createPlayer(db, u.franchiseId, newPlayer({ firstName: "Wes", lastName: "Oduya", personality: "RESERVED", jerseyNumber: null }));
    const loud = await createPlayer(db, u.franchiseId, newPlayer({ firstName: "Jett", lastName: "Calloway", personality: "CLUBHOUSE_CLOWN", jerseyNumber: null }));
    expect(await db.socialAccount.count({ where: { playerId: quiet.id } })).toBe(0);
    expect(await db.socialAccount.count({ where: { playerId: loud.id } })).toBe(1);
    // Building the roster isn't news.
    expect(await db.narrativeEvent.count({ where: { franchiseId: u.franchiseId, payload: { contains: loud.id } } })).toBe(0);
  });

  it("imports a CSV, skipping players already on the roster", async () => {
    const existing = await player(u.hitters[0].id);
    const csv = toCsv([
      ["Name", "Pos", "#", "Status"],
      [`${existing.firstName} ${existing.lastName}`, "SS", "", "Active"],
      ["Kofi Mensahbrook", "CF", "", "AAA"],
      ["Rui Tanakawa", "CP", "", "Active"],
    ]);
    const parsed = parseRosterCsv(csv);
    expect(parsed.errors).toEqual([]);
    const result = await importPlayers(db, u.franchiseId, parsed.players);
    expect(result.created).toBe(2);
    expect(result.skipped).toEqual([`${existing.firstName} ${existing.lastName}: already on the roster.`]);
    const tanaka = await db.player.findFirstOrThrow({ where: { franchiseId: u.franchiseId, firstName: "Rui", lastName: "Tanakawa" } });
    expect({ position: tanaka.position, role: tanaka.role }).toEqual({ position: "RP", role: "CLOSER" });
    expect((await db.player.findFirstOrThrow({ where: { franchiseId: u.franchiseId, firstName: "Kofi", lastName: "Mensahbrook" } })).rosterStatus).toBe("MINORS");
  });

  it("records a role change as news, and a status change as the matching move", async () => {
    const p = await player(u.pitchers.find((x) => x.role !== "CLOSER")!.id);
    const input = (over: Partial<PlayerInput>): PlayerInput => ({
      firstName: p.firstName,
      lastName: p.lastName,
      position: p.position as PlayerInput["position"],
      role: p.role as PlayerInput["role"],
      jerseyNumber: p.jerseyNumber,
      personality: p.personality as PlayerInput["personality"],
      ...over,
    });
    const r1 = await updatePlayer(db, u.franchiseId, p.id, input({ role: "CLOSER" }), { note: "Earned it." });
    expect(r1).toEqual({ moves: [], roleChanged: true });
    await changeRole(db, u.franchiseId, p.id, "SETUP");
    await changeRole(db, u.franchiseId, p.id, "SETUP"); // no change, no event
    const roles = await events("ROLE_CHANGED");
    expect(roles.map((e) => e.dedupeKey)).toEqual([`role:${p.id}:1`, `role:${p.id}:2`]);
    expect(roles.map((e) => facts(e))).toEqual([
      { playerId: p.id, from: p.role, to: "CLOSER" },
      { playerId: p.id, from: "CLOSER", to: "SETUP" },
    ]);

    const r2 = await updatePlayer(db, u.franchiseId, p.id, input({ role: "SETUP", rosterStatus: "MINORS" }));
    expect(r2.moves).toHaveLength(1);
    expect(r2.roleChanged).toBe(false);
    expect((await player(p.id)).rosterStatus).toBe("MINORS");
    expect(await events("SENT_DOWN")).toHaveLength(1);
    await rejects(updatePlayer(db, u.franchiseId, p.id, input({ role: "SETUP", rosterStatus: "INJURED" })), /injury report/);
  });

  it("removes a player only while nothing references them", async () => {
    const fresh = await createPlayer(db, u.franchiseId, newPlayer({ firstName: "Nils", lastName: "Arvidsson", jerseyNumber: null, personality: "TEAM_LEADER" }));
    await deletePlayer(db, u.franchiseId, fresh.id);
    expect(await db.player.findUnique({ where: { id: fresh.id } })).toBeNull();
    expect(await db.socialAccount.count({ where: { playerId: fresh.id } })).toBe(0);

    const used = u.hitters[0];
    await log(db, u, game(day(1), u.teams.NYY, 3, 1, { lines: [{ playerId: used.id, atBats: 4, hits: 1 }] }));
    await rejects(deletePlayer(db, u.franchiseId, used.id), /Release or retire the player instead/);
  });

  it("stores a relationship once per pair and logs the user's adjustments", async () => {
    const [a, b] = [u.hitters[0].id, u.hitters[1].id];
    await setRelationship(db, u.franchiseId, { playerAId: b, playerBId: a, kind: "FRIENDS", baseValue: 40 });
    await setRelationship(db, u.franchiseId, { playerAId: a, playerBId: b, kind: "RIVALS", baseValue: -20, note: "Competing for one spot." });
    const rows = await db.relationship.findMany({ where: { franchiseId: u.franchiseId, OR: [{ playerAId: a }, { playerBId: a }] } });
    const pair = rows.filter((r) => [r.playerAId, r.playerBId].sort().join() === [a, b].sort().join());
    expect(pair).toHaveLength(1);
    expect({ kind: pair[0].kind, baseValue: pair[0].baseValue, note: pair[0].note }).toEqual({ kind: "RIVALS", baseValue: -20, note: "Competing for one spot." });
    await rejects(setRelationship(db, u.franchiseId, { playerAId: a, playerBId: a, kind: "FRIENDS", baseValue: 0 }), /two different players/);

    await adjustPlayerMetric(db, u.franchiseId, { playerId: a, metric: "PLAYER_MORALE", delta: 10, reason: "Talked it out after the game" });
    await adjustRelationship(db, u.franchiseId, { playerAId: a, playerBId: b, delta: 15, reason: "Patched things up" });
    const changes = await db.metricChange.findMany({ where: { franchiseId: u.franchiseId, source: "USER_ADJUST" }, orderBy: { createdAt: "asc" } });
    expect(changes.map((c) => ({ metric: c.metric, delta: c.delta, halfLifeDays: c.halfLifeDays, reason: c.reason }))).toEqual([
      { metric: "PLAYER_MORALE", delta: 10, halfLifeDays: null, reason: "Adjusted by you: Talked it out after the game" },
      { metric: "RELATIONSHIP", delta: 15, halfLifeDays: null, reason: "Adjusted by you: Patched things up" },
    ]);
    await rejects(adjustPlayerMetric(db, u.franchiseId, { playerId: a, metric: "PLAYER_MORALE", delta: 0, reason: "x" }), /Choose a change/);
  });
});

describe("roster CSV parsing", () => {
  it("reads the template it offers", () => {
    const r = parseRosterCsv(rosterCsvTemplate());
    expect(r.errors).toEqual([]);
    expect(r.ignored).toEqual([]);
    expect(r.players.map((p) => ({ name: `${p.firstName} ${p.lastName}`, position: p.position, role: p.role, personality: p.personality, salary: p.salary, bats: p.bats }))).toEqual([
      { name: "Alex Example", position: "SS", role: "STARTER", personality: "TEAM_LEADER", salary: 12500, bats: "R" },
      { name: "Sam Sample", position: "RP", role: "CLOSER", personality: "EMOTIONAL", salary: 6000, bats: "L" },
    ]);
    expect(r.players[0]).toMatchObject({ jerseyNumber: 27, age: 26, overall: 82, contractYears: 4, contractExpiresAfter: 2029, careerHomeRuns: 88, careerHits: 610, background: "Drafted in the first round." });
    expect(r.players[1]).toMatchObject({ careerStrikeoutsPitched: 410, careerWins: 21, careerSaves: 96 });
  });

  it("handles semicolons, a byte-order mark, quotes and 'Last, First' names, and reports bad rows by line", () => {
    const text = '﻿Player;Position;B;Status;Unused\r\n"Ortiz, Luis";1B;S;Active;x\r\nNoah Brandt;QB;R;Active;\r\n"Pell ""Ace"" Moreno";SP;R;Injured;\r\n;;;;\r\nIvy Chen;LF;Z;Minors;\r\n';
    const r = parseRosterCsv(text);
    expect(r.players).toHaveLength(1);
    expect(r.players[0]).toMatchObject({ firstName: "Luis", lastName: "Ortiz", position: "1B", bats: "S" });
    expect(r.ignored).toEqual(["Unused"]);
    expect(r.errors).toEqual([
      { line: 3, message: 'unknown position "QB"' },
      { line: 4, message: 'status "Injured" should be Active or Minors (record injuries with the injury report)' },
      // The blank line is dropped by the reader, so Ivy Chen is on the next counted row.
      { line: 5, message: 'bats "Z" should be R, L or S' },
    ]);
  });

  it("asks for the columns it needs, and warns about duplicates", () => {
    expect(parseRosterCsv("Pos,Age\nSS,25\n").errors[0].message).toMatch(/Name column/);
    expect(parseRosterCsv("Name,Age\nAl Ray,25\n").errors[0].message).toMatch(/Position column/);
    expect(parseRosterCsv("").errors[0].message).toBe("The file is empty.");
    const dup = parseRosterCsv("Name,Pos,No\nAl Ray,SS,7\nAl Ray,2B,8\nBo Fry,C,7\n");
    expect(dup.warnings).toEqual(["Line 3: Al Ray also appears on line 2.", "Line 4: number 7 is also used on line 2."]);
  });

  it("parses salaries in thousands", () => {
    expect(parseSalary("$12.5M")).toBe(12500);
    expect(parseSalary("12,500,000")).toBe(12500);
    expect(parseSalary("850k")).toBe(850);
    expect(parseSalary("740")).toBe(740);
    expect(parseSalary("")).toBeNull();
    expect(parseSalary("lots")).toBe("bad");
  });

  it("the CSV reader and writer round-trip awkward fields", () => {
    const rows = [["a", 'say "hi"', "x,y"], ["line\nbreak", "", "z"]];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
    expect(parseCsv("a\tb\n1\t2\n")).toEqual([["a", "b"], ["1", "2"]]);
  });
});

describe("storyline controls", () => {
  async function injuryArc() {
    await setClock(day(10));
    const p = u.pitchers[0];
    const { injuryId } = await reportInjury(db, u.franchiseId, { playerId: p.id, description: "Shoulder fatigue", severity: "IL_15" });
    await run(db, u);
    const arc = await db.storyline.findFirstOrThrow({ where: { franchiseId: u.franchiseId, type: "INJURY" } });
    return { arc, injuryId, playerId: p.id };
  }

  it("a hand-resolved arc stays resolved through replays, and can be reopened", async () => {
    const { arc, injuryId } = await injuryArc();
    await resolveStoryline(db, u.franchiseId, arc.id, "Not worth following.");
    await run(db, u);
    let s = await db.storyline.findUniqueOrThrow({ where: { id: arc.id }, include: { developments: true } });
    expect(s.status).toBe("RESOLVED");
    expect(s.userOverride).toBe("RESOLVED");
    expect(s.developments.filter((d) => d.dedupeKey.startsWith("user-resolve:")).map((d) => d.body)).toEqual(["Not worth following."]);
    await rejects(resolveStoryline(db, u.franchiseId, arc.id), /already closed/);

    // Later news about it doesn't reopen what the user closed.
    await setClock(day(12));
    await updateInjury(db, u.franchiseId, injuryId, { mode: "UPDATE", setback: true });
    await run(db, u);
    s = await db.storyline.findUniqueOrThrow({ where: { id: arc.id }, include: { developments: true } });
    expect(s.status).toBe("RESOLVED");

    await reopenStoryline(db, u.franchiseId, arc.id);
    await run(db, u);
    s = await db.storyline.findUniqueOrThrow({ where: { id: arc.id }, include: { developments: true } });
    expect(s.userOverride).toBeNull();
    expect(s.status).toBe("ESCALATING");
    expect(s.developments.some((d) => d.dedupeKey.startsWith("user-resolve:"))).toBe(false);
    expect(s.developments.some((d) => d.title === "Reopened by you")).toBe(true);
  });

  it("the user's wording survives replays, and an empty edit restores the engine's", async () => {
    const { arc } = await injuryArc();
    await editStoryline(db, u.franchiseId, arc.id, { title: "The Shoulder Watch", description: "Keeping an eye on the ace." });
    await setClock(day(11));
    await log(db, u, game(day(11), u.teams.NYY, 5, 4));
    let s = await db.storyline.findUniqueOrThrow({ where: { id: arc.id } });
    expect({ userTitle: s.userTitle, userDescription: s.userDescription }).toEqual({ userTitle: "The Shoulder Watch", userDescription: "Keeping an eye on the ace." });
    expect(s.title).toBe(arc.title);
    await editStoryline(db, u.franchiseId, arc.id, { title: "", description: "" });
    s = await db.storyline.findUniqueOrThrow({ where: { id: arc.id } });
    expect({ userTitle: s.userTitle, userDescription: s.userDescription }).toEqual({ userTitle: null, userDescription: null });
  });

  it("a note on an engine arc joins its timeline word for word, and can run as news", async () => {
    const { arc } = await injuryArc();
    await addStorylineNote(db, u.franchiseId, arc.id, { title: "Bullpen session", body: "threw 25 pitches, felt fine, per the broadcast" });
    await addStorylineNote(db, u.franchiseId, arc.id, { title: "Rehab Start Set", body: "A rehab start is set for Triple-A on Friday.", publish: true, importance: 3 });
    await run(db, u);
    const s = await db.storyline.findUniqueOrThrow({ where: { id: arc.id }, include: { developments: true } });
    const notes = s.developments.filter((d) => d.kind === "USER_NOTE" && !d.invalidated);
    expect(notes.map((d) => d.body).sort()).toEqual(["A rehab start is set for Triple-A on Friday.", "threw 25 pitches, felt fine, per the broadcast"]);
    const custom = await events("CUSTOM_EVENT");
    const covered = await db.article.findMany({ where: { eventId: { in: custom.map((e) => e.id) }, retracted: false } });
    expect(covered).toHaveLength(1);
    expect(covered[0].body).toContain("A rehab start is set for Triple-A on Friday.");
  });

  it("custom storylines live outside the replay", async () => {
    const { storylineId } = await createCustomStoryline(db, u.franchiseId, { title: "The Captaincy Question", description: "Who wears the C next year?", importance: 3, playerIds: [u.hitters[0].id] });
    await addStorylineNote(db, u.franchiseId, storylineId, { title: "Vote scheduled", body: "The players will vote in September." });
    await log(db, u, game(day(1), u.teams.NYY, 3, 1));
    let s = await db.storyline.findUniqueOrThrow({ where: { id: storylineId }, include: { developments: true, players: true, teams: true } });
    expect({ status: s.status, isCustom: s.isCustom, followed: s.followed, title: s.title }).toEqual({ status: "ACTIVE", isCustom: true, followed: true, title: "The Captaincy Question" });
    expect(s.players.map((p) => p.playerId)).toEqual([u.hitters[0].id]);
    expect(s.teams.map((t) => t.teamId)).toEqual([u.userTeamId]);
    expect(s.developments.map((d) => d.kind).sort()).toEqual(["OPENED", "USER_NOTE"]);

    await rejects(editStoryline(db, u.franchiseId, storylineId, { title: "", description: "x" }), /needs a title and a description/);
    await editStoryline(db, u.franchiseId, storylineId, { title: "The Captain Question", description: "Who leads next year?" });
    await resolveStoryline(db, u.franchiseId, storylineId);
    s = await db.storyline.findUniqueOrThrow({ where: { id: storylineId }, include: { developments: true, players: true, teams: true } });
    expect({ status: s.status, title: s.title }).toEqual({ status: "RESOLVED", title: "The Captain Question" });
    await reopenStoryline(db, u.franchiseId, storylineId);
    expect((await db.storyline.findUniqueOrThrow({ where: { id: storylineId } })).status).toBe("ACTIVE");
    await rejects(createCustomStoryline(db, u.franchiseId, { title: "x", description: "y", playerIds: ["nope"] }), /isn't on file/);
  });

  it("dismissing unpins and unfollows; pinning brings it back", async () => {
    const { storylineId } = await createCustomStoryline(db, u.franchiseId, { title: "A Story", description: "Something to follow." });
    await setStorylineFlags(db, u.franchiseId, storylineId, { pinned: true });
    await setStorylineFlags(db, u.franchiseId, storylineId, { dismissed: true });
    let s = await db.storyline.findUniqueOrThrow({ where: { id: storylineId } });
    expect({ pinned: s.pinned, followed: s.followed, dismissed: s.dismissed }).toEqual({ pinned: false, followed: false, dismissed: true });
    await setStorylineFlags(db, u.franchiseId, storylineId, { pinned: true });
    s = await db.storyline.findUniqueOrThrow({ where: { id: storylineId } });
    expect({ pinned: s.pinned, dismissed: s.dismissed }).toEqual({ pinned: true, dismissed: false });
  });

  it("custom events: importance 3+ is news, and removing one retracts it", async () => {
    await setClock(day(5));
    const minor = await addCustomEvent(db, u.franchiseId, { title: "Team dinner", description: "The club had a team dinner in Boston.", importance: 2 });
    const big = await addCustomEvent(db, u.franchiseId, { title: "Fenway Hosts a Charity Game", description: "The club played a charity exhibition for the local hospital.", importance: 4 });
    await run(db, u);
    const [m] = await db.narrativeEvent.findMany({ where: { franchiseId: u.franchiseId, dedupeKey: minor.eventKey } });
    const [b] = await db.narrativeEvent.findMany({ where: { franchiseId: u.franchiseId, dedupeKey: big.eventKey } });
    expect(await db.article.count({ where: { eventId: m.id } })).toBe(0);
    const article = await db.article.findFirstOrThrow({ where: { eventId: b.id } });
    expect(article.body).toContain("The club played a charity exhibition for the local hospital.");
    await deleteCustomEvent(db, u.franchiseId, b.id);
    expect((await db.article.findUniqueOrThrow({ where: { id: article.id } })).retracted).toBe(true);
    await reportInjury(db, u.franchiseId, { playerId: u.hitters[0].id, description: "Sore back", severity: "DAY_TO_DAY" });
    const [injury] = await events("INJURY_REPORTED");
    await rejects(deleteCustomEvent(db, u.franchiseId, injury.id), /Only events you added/);
  });

  it("calendar marks: a clinch is news, a note is not, and removing a mark withdraws it", async () => {
    await setClock(day(150));
    const clinch = await addCalendarMark(db, u.franchiseId, { type: "CLINCHED_DIVISION" });
    await addCalendarMark(db, u.franchiseId, { type: "NOTE", title: "Rain delay" });
    await rejects(addCalendarMark(db, u.franchiseId, { type: "NOTE" }), /title/);
    await run(db, u);
    const [e] = await events("CLINCH_MARKED");
    expect(e.dedupeKey).toBe(`calendar:${clinch.calendarEventId}`);
    const display = (JSON.parse(e.payload) as { display: Record<string, string> }).display;
    expect(display).toEqual({ title: "Clinched the Division", description: "The Red Sox have clinched the division." });
    const story = await db.article.findFirstOrThrow({ where: { eventId: e.id, retracted: false } });
    expect(story.headline).toBe("Red Sox Clinch the Division");
    // Entered by the user: nothing suggests a connection to the game's save.
    expect(story.body).not.toMatch(/save/i);
    expect(await db.narrativeEvent.count({ where: { franchiseId: u.franchiseId, dedupeKey: { startsWith: "calendar:" } } })).toBe(1);

    await deleteCalendarMark(db, u.franchiseId, clinch.calendarEventId);
    expect(await events("CLINCH_MARKED")).toHaveLength(0);
    expect(await db.article.count({ where: { eventId: e.id, retracted: false } })).toBe(0);
    expect(await db.calendarEvent.count({ where: { franchiseId: u.franchiseId } })).toBe(1);
  });

  it("hides an article or a post without deleting it, and marks articles read", async () => {
    await log(db, u, game(day(0), u.teams.NYY, 5, 2));
    const article = await db.article.findFirstOrThrow({ where: { franchiseId: u.franchiseId } });
    await setArticleHidden(db, u.franchiseId, article.id, true);
    expect((await db.article.findUniqueOrThrow({ where: { id: article.id } })).userHidden).toBe(true);
    await setArticleHidden(db, u.franchiseId, article.id, false);
    expect((await db.article.findUniqueOrThrow({ where: { id: article.id } })).userHidden).toBe(false);
    const post = await db.socialPost.findFirstOrThrow({ where: { franchiseId: u.franchiseId } });
    await setPostHidden(db, u.franchiseId, post.id, true);
    expect((await db.socialPost.findUniqueOrThrow({ where: { id: post.id } })).userHidden).toBe(true);
    await markArticlesRead(db, u.franchiseId, [article.id]);
    expect((await db.article.findUniqueOrThrow({ where: { id: article.id } })).read).toBe(true);
    await markArticlesRead(db, u.franchiseId, "ALL");
    expect(await db.article.count({ where: { franchiseId: u.franchiseId, read: false } })).toBe(0);
    // A later run doesn't undo the user's choices.
    await setArticleHidden(db, u.franchiseId, article.id, true);
    await log(db, u, game(day(1), u.teams.NYY, 1, 2));
    expect((await db.article.findUniqueOrThrow({ where: { id: article.id } })).userHidden).toBe(true);
  });
});
