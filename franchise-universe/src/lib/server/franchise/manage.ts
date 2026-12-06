/**
 * Managing a universe after setup: the save list, the profile (manager, club
 * identity, front office), Settings (sliders, thresholds, milestones), and
 * the two destructive actions, restarting the active season and deleting the
 * universe. Every change that alters what the engine derives flags the
 * universe so the next request re-runs it.
 */
import type { PrismaClient } from "@/generated/prisma/client";
import {
  MilestoneInputSchema,
  ProfileInputSchema,
  RestartSeasonSchema,
  SettingsInputSchema,
  ThresholdInputSchema,
  type MilestoneInput,
  type ProfileInput,
  type RestartSeasonInput,
  type SettingsInput,
  type ThresholdInput,
} from "@/lib/domain/inputs";
import type { MilestoneOverrides } from "@/lib/engine/events/defaults";
import { phaseOn } from "@/lib/domain/calendar";
import { parseJson } from "@/lib/util/format";
import type { DbClient } from "../db-types";
import { undoTransactionInTx } from "../transactions/record";
import { ActionError, markDirty } from "../universe/context";

function issues(err: { issues: Array<{ path: PropertyKey[]; message: string }> }): string {
  return err.issues.map((i) => `${i.path.map(String).join(".") || "input"}: ${i.message}`).join("; ");
}

async function ownFranchise(db: DbClient, franchiseId: string) {
  const f = await db.franchise.findUnique({ where: { id: franchiseId } });
  if (!f) throw new ActionError("Franchise not found.");
  return f;
}

// ---------------------------------------------------------------------------
// The save list

export interface FranchiseListItem {
  id: string;
  saveName: string;
  managerName: string;
  team: { name: string; city: string; abbr: string; color: string | null };
  seasonYear: number | null;
  phase: string | null;
  /** Record entering tracking plus logged regular-season games. */
  record: { wins: number; losses: number } | null;
  currentDate: string;
  updatedAt: Date;
  engineError: string | null;
}

export async function listFranchises(db: DbClient): Promise<FranchiseListItem[]> {
  const rows = await db.franchise.findMany({
    orderBy: { updatedAt: "desc" },
    include: { teams: { where: { isUser: true } }, seasons: { orderBy: { year: "desc" }, take: 1 } },
  });
  const out: FranchiseListItem[] = [];
  for (const f of rows) {
    const team = f.teams[0];
    const season = f.seasons[0] ?? null;
    let record: FranchiseListItem["record"] = null;
    if (season) {
      if (season.status === "COMPLETED" && season.finalWins != null && season.finalLosses != null) {
        record = { wins: season.finalWins, losses: season.finalLosses };
      } else {
        const games = await db.game.findMany({ where: { seasonId: season.id, gameType: "REGULAR" }, select: { runsFor: true, runsAgainst: true } });
        const wins = games.filter((g) => g.runsFor > g.runsAgainst).length;
        record = { wins: season.priorWins + wins, losses: season.priorLosses + games.length - wins };
      }
    }
    out.push({
      id: f.id,
      saveName: f.saveName,
      managerName: f.managerName,
      team: { name: team?.name ?? "", city: team?.city ?? "", abbr: team?.abbr ?? "", color: team?.primaryColor ?? null },
      seasonYear: season?.year ?? null,
      phase: season?.phase ?? null,
      record,
      currentDate: f.currentDate,
      updatedAt: f.updatedAt,
      engineError: f.engineError,
    });
  }
  return out;
}

/**
 * Deletes a universe and everything in it. The save's name has to be typed
 * to confirm. Games go first: a game holds its opponent with a restrict rule,
 * so the clubs can only be removed once the games are gone.
 */
export async function deleteFranchise(client: PrismaClient, franchiseId: string, confirmName: string): Promise<void> {
  await client.$transaction(
    async (tx) => {
      const f = await ownFranchise(tx, franchiseId);
      if (confirmName.trim() !== f.saveName.trim()) throw new ActionError(`Type the save's name (${f.saveName}) to delete it.`);
      await tx.game.deleteMany({ where: { franchiseId } });
      await tx.franchise.delete({ where: { id: franchiseId } });
    },
    { timeout: 60_000, maxWait: 30_000 },
  );
}

// ---------------------------------------------------------------------------
// Profile

export interface ProfileResult {
  /** Whether the active season is now judged against the new club identity. */
  seasonExpectationUpdated: boolean;
}

/**
 * Updates the manager, the club's identity and the front office. A new
 * designation (rebuild, contender...) also becomes the active season's
 * yardstick when no game is logged yet, or when the user asks for it;
 * otherwise this season keeps the expectation it started with and the new
 * one applies from next season.
 */
export async function updateProfile(client: PrismaClient, franchiseId: string, raw: ProfileInput, opts: { applyToSeason?: boolean } = {}): Promise<ProfileResult> {
  const parsed = ProfileInputSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(issues(parsed.error));
  const p = parsed.data;
  return client.$transaction(
    async (tx) => {
      const f = await ownFranchise(tx, franchiseId);
      const season = await tx.season.findFirst({ where: { franchiseId, status: "ACTIVE" }, orderBy: { year: "desc" } });
      const firstYear = (await tx.season.findFirst({ where: { franchiseId }, orderBy: { year: "asc" } }))?.year ?? null;
      if (firstYear != null) {
        // History the user supplies has to come before the universe began.
        if (p.lastChampionshipYear != null && p.lastChampionshipYear >= firstYear && p.lastChampionshipYear !== f.lastChampionshipYear) {
          throw new ActionError(`The last title before this universe has to be before ${firstYear}. Titles won here are recorded by the seasons themselves.`);
        }
        if (p.lastPlayoffYear != null && p.lastPlayoffYear >= firstYear && p.lastPlayoffYear !== f.lastPlayoffYear) {
          throw new ActionError(`The last playoff year before this universe has to be before ${firstYear}.`);
        }
      }
      await tx.franchise.update({
        where: { id: franchiseId },
        data: {
          saveName: p.saveName,
          managerName: p.managerName,
          managerPersonality: p.managerPersonality,
          designation: p.designation,
          ownerExpectation: p.ownerExpectation,
          narrativeDifficulty: p.narrativeDifficulty,
          lastChampionshipYear: p.lastChampionshipYear ?? null,
          lastPlayoffYear: p.lastPlayoffYear ?? null,
          engineDirty: true,
        },
      });
      await tx.frontOffice.upsert({
        where: { franchiseId },
        update: { ownerName: p.ownerName, ownerStyle: p.ownerStyle, gmName: p.gmName, budgetLevel: p.budgetLevel, payrollNote: p.payrollNote ?? null },
        create: { franchiseId, ownerName: p.ownerName, ownerStyle: p.ownerStyle, gmName: p.gmName, budgetLevel: p.budgetLevel, payrollNote: p.payrollNote ?? null },
      });
      let seasonExpectationUpdated = false;
      if (season && season.expectation !== p.designation) {
        const logged = await tx.game.count({ where: { seasonId: season.id } });
        const apply = opts.applyToSeason ?? logged === 0;
        if (apply) {
          await tx.season.update({ where: { id: season.id }, data: { expectation: p.designation } });
          seasonExpectationUpdated = true;
        }
      } else if (season) {
        seasonExpectationUpdated = true;
      }
      return { seasonExpectationUpdated };
    },
    { timeout: 30_000, maxWait: 30_000 },
  );
}

/** Colors for the club: any club can change its color; a fictional club can also be renamed. */
export async function updateClubIdentity(
  client: PrismaClient,
  franchiseId: string,
  input: { primaryColor?: string | null; city?: string; name?: string; abbr?: string },
): Promise<void> {
  await client.$transaction(async (tx) => {
    const team = await tx.team.findFirst({ where: { franchiseId, isUser: true } });
    if (!team) throw new ActionError("This universe has no club of its own.");
    const data: { primaryColor?: string | null; city?: string; name?: string; abbr?: string } = {};
    if (input.primaryColor !== undefined) {
      if (input.primaryColor !== null && !/^#[0-9a-fA-F]{6}$/.test(input.primaryColor)) throw new ActionError("Use a color like #1d4ed8.");
      data.primaryColor = input.primaryColor;
    }
    const renaming = input.city !== undefined || input.name !== undefined || input.abbr !== undefined;
    if (renaming) {
      if (!team.isFictional) throw new ActionError("Only a fictional club can be renamed.");
      const name = (input.name ?? team.name).trim();
      const city = (input.city ?? team.city).trim();
      const abbr = (input.abbr ?? team.abbr).trim().toUpperCase();
      if (!name || name.length > 40 || city.length > 40) throw new ActionError("Names are up to 40 characters, and the club needs a name.");
      if (!/^[A-Z]{2,4}$/.test(abbr)) throw new ActionError("The abbreviation is two to four letters.");
      const clash = await tx.team.findFirst({ where: { franchiseId, abbr, id: { not: team.id } } });
      if (clash) throw new ActionError(`The abbreviation ${abbr} is already used by the ${clash.name}.`);
      Object.assign(data, { name, city, abbr });
    }
    if (Object.keys(data).length) {
      await tx.team.update({ where: { id: team.id }, data });
      await markDirty(tx, franchiseId);
    }
  });
}

// ---------------------------------------------------------------------------
// Settings

export async function updateSettings(client: PrismaClient, franchiseId: string, raw: SettingsInput): Promise<void> {
  const parsed = SettingsInputSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(issues(parsed.error));
  const data = Object.fromEntries(Object.entries(parsed.data).filter(([, v]) => v !== undefined));
  await client.$transaction(async (tx) => {
    await ownFranchise(tx, franchiseId);
    await tx.franchiseSettings.upsert({ where: { franchiseId }, update: data, create: { franchiseId, ...data } });
    await markDirty(tx, franchiseId);
  });
}

/** Streak thresholds: the counts at which a streak becomes a story and escalates. */
export async function updateThresholds(client: PrismaClient, franchiseId: string, raw: ThresholdInput): Promise<void> {
  const parsed = ThresholdInputSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(issues(parsed.error));
  const t = parsed.data;
  const data: Record<string, string> = {};
  if (t.winStreakThresholds) data.winStreakThresholds = JSON.stringify(t.winStreakThresholds);
  if (t.loseStreakThresholds) data.loseStreakThresholds = JSON.stringify(t.loseStreakThresholds);
  if (t.hittingStreakThresholds) data.hittingStreakThresholds = JSON.stringify(t.hittingStreakThresholds);
  if (!Object.keys(data).length) return;
  await client.$transaction(async (tx) => {
    await ownFranchise(tx, franchiseId);
    await tx.franchiseSettings.upsert({ where: { franchiseId }, update: data, create: { franchiseId, ...data } });
    await markDirty(tx, franchiseId);
  });
}

/**
 * Milestone overrides. A list replaces the default for that stat; null or an
 * empty list restores the default. Stats not mentioned keep their setting.
 */
export async function updateMilestones(client: PrismaClient, franchiseId: string, raw: MilestoneInput): Promise<MilestoneOverrides> {
  const parsed = MilestoneInputSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(issues(parsed.error));
  return client.$transaction(async (tx) => {
    await ownFranchise(tx, franchiseId);
    const settings = await tx.franchiseSettings.findUnique({ where: { franchiseId } });
    const current = parseJson<MilestoneOverrides>(settings?.milestoneThresholds, {});
    const next: MilestoneOverrides = { career: { ...(current.career ?? {}) }, season: { ...(current.season ?? {}) } };
    for (const scope of ["career", "season"] as const) {
      const given = parsed.data[scope];
      if (!given) continue;
      for (const [stat, list] of Object.entries(given)) {
        const bucket = next[scope] as Record<string, number[]>;
        if (!list || !list.length) delete bucket[stat];
        else bucket[stat] = list;
      }
    }
    const stored = JSON.stringify(next);
    await tx.franchiseSettings.upsert({ where: { franchiseId }, update: { milestoneThresholds: stored }, create: { franchiseId, milestoneThresholds: stored } });
    await markDirty(tx, franchiseId);
    return next;
  });
}

// ---------------------------------------------------------------------------
// Restarting the active season

export interface RestartResult {
  currentDate: string;
  removed: { games: number; transactions: number; articles: number; posts: number; storylines: number };
}

/**
 * Restarts the active season: every game, move, injury, rumor, press
 * conference, conversation, meeting, statement, storyline, article and post
 * from this season is removed, the moves are undone (the roster goes back to
 * where it was when the season began, newest move first), role changes are
 * reverted, and the clock goes back to where tracking began. The setup (the
 * clubs, the media world, Settings, the record entered at setup) and earlier
 * seasons are kept. The scheduled games stay on the calendar, unplayed.
 */
export async function restartSeason(client: PrismaClient, franchiseId: string, raw: RestartSeasonInput): Promise<RestartResult> {
  const parsed = RestartSeasonSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError("Confirm the restart to continue.");
  return client.$transaction(
    async (tx) => {
      const f = await ownFranchise(tx, franchiseId);
      const season = await tx.season.findFirst({ where: { franchiseId, status: "ACTIVE" }, orderBy: { year: "desc" } });
      if (!season) throw new ActionError("There is no active season to restart.");
      const previous = await tx.season.findFirst({ where: { franchiseId, year: { lt: season.year } }, orderBy: { year: "desc" } });
      // Everything after the previous season ended belongs to this one (its offseason included).
      const after = previous?.completedDate ?? null;
      const inWindow = after ? { date: { gt: after } } : {};
      const date = parsed.data.date ?? season.trackingStartDate ?? season.startDate;
      if (after && date <= after) throw new ActionError(`The clock can't go back into the ${previous!.year} season.`);
      if (date > season.regularSeasonEnd) throw new ActionError("That date is after the regular season ends.");
      if (season.trackingStartDate && date < season.trackingStartDate) {
        throw new ActionError(`The record you entered at setup covers the games before ${season.trackingStartDate}; the clock can't go back past it.`);
      }
      const userTeam = await tx.team.findFirst({ where: { franchiseId, isUser: true } });

      // Games first: a player created by a move can only be removed once no game references them.
      const games = await tx.game.deleteMany({ where: { seasonId: season.id } });
      await tx.scheduledGame.updateMany({ where: { seasonId: season.id, status: "PLAYED" }, data: { status: "SCHEDULED", gameId: null } });

      // Undo the season's moves, newest first.
      const transactions = await tx.transaction.findMany({ where: { franchiseId, seasonId: season.id }, include: { assets: true }, orderBy: [{ date: "desc" }, { createdAt: "desc" }] });
      for (const t of transactions) await undoTransactionInTx(tx, franchiseId, t);

      // Revert role changes, newest first (only when the role is still the one the change set).
      const roleEvents = await tx.narrativeEvent.findMany({ where: { franchiseId, seasonId: season.id, type: "ROLE_CHANGED", origin: "ACTION", status: "ACTIVE" }, orderBy: [{ date: "desc" }, { createdAt: "desc" }] });
      for (const e of roleEvents) {
        const facts = parseJson<{ facts?: { playerId?: string; from?: string; to?: string } }>(e.payload, {}).facts ?? {};
        if (!facts.playerId || !facts.from || !facts.to) continue;
        const p = await tx.player.findUnique({ where: { id: facts.playerId } });
        if (p && p.role === facts.to) await tx.player.update({ where: { id: p.id }, data: { role: facts.from } });
      }

      // Injuries come off the report, and their players come off the injured list.
      const injured = await tx.injury.findMany({ where: { franchiseId, OR: [{ seasonId: season.id }, { seasonId: null, ...inWindow }] }, select: { playerId: true } });
      await tx.injury.deleteMany({ where: { franchiseId, OR: [{ seasonId: season.id }, { seasonId: null, ...inWindow }] } });
      for (const playerId of new Set(injured.map((i) => i.playerId))) {
        const open = await tx.injury.count({ where: { playerId, status: "ACTIVE" } });
        const p = await tx.player.findUnique({ where: { id: playerId } });
        if (p && !open && p.rosterStatus === "INJURED" && p.teamId === userTeam?.id) await tx.player.update({ where: { id: playerId }, data: { rosterStatus: "ACTIVE" } });
      }

      // The narrative layer.
      const articles = await tx.article.deleteMany({ where: { franchiseId, OR: [{ seasonId: season.id }, { seasonId: null, ...inWindow }] } });
      const posts = await tx.socialPost.deleteMany({ where: { franchiseId, ...inWindow } });
      const storylines = await tx.storyline.deleteMany({ where: { franchiseId, OR: [{ seasonId: season.id }, { seasonId: null, ...(after ? { createdDate: { gt: after } } : {}) }] } });
      await tx.metricChange.deleteMany({ where: { franchiseId, ...inWindow } });
      await tx.narrativeEvent.deleteMany({ where: { franchiseId, OR: [{ seasonId: season.id }, { seasonId: null, ...inWindow }] } });
      await tx.memoryFact.deleteMany({ where: { franchiseId, ...inWindow } });
      await tx.managerStatement.deleteMany({ where: { franchiseId, ...inWindow } });
      await tx.pressConference.deleteMany({ where: { franchiseId, OR: [{ seasonId: season.id }, { seasonId: null, ...inWindow }] } });
      await tx.conversation.deleteMany({ where: { franchiseId, ...inWindow } });
      await tx.ownerMeeting.deleteMany({ where: { franchiseId, OR: [{ seasonId: season.id }, { seasonId: null, ...inWindow }] } });
      await tx.tradeRumor.deleteMany({ where: { franchiseId, OR: [{ seasonId: season.id }, { seasonId: null, ...inWindow }] } });
      await tx.calendarEvent.deleteMany({ where: { franchiseId, OR: [{ seasonId: season.id }, { seasonId: null, ...inWindow }] } });
      await tx.dayLog.deleteMany({ where: { franchiseId, ...inWindow } });
      await tx.aiGeneration.deleteMany({ where: { franchiseId } });

      // The league as seen from this season, and marks set inside it.
      await tx.leagueStanding.deleteMany({ where: { seasonId: season.id } });
      await tx.leagueGame.deleteMany({ where: { seasonId: season.id } });
      await tx.franchiseRecord.deleteMany({ where: { franchiseId, source: "UNIVERSE", year: season.year } });

      await tx.season.update({
        where: { id: season.id },
        data: { phase: phaseOn(season, date, { hasPreviousSeason: Boolean(previous), postseasonGames: 0 }), postseasonResult: null, simulatedThrough: null },
      });
      await tx.franchise.update({ where: { id: f.id }, data: { currentDate: date, engineDirty: true, engineError: null } });
      return { currentDate: date, removed: { games: games.count, transactions: transactions.length, articles: articles.count, posts: posts.count, storylines: storylines.count } };
    },
    { timeout: 120_000, maxWait: 30_000 },
  );
}
