/**
 * Creates a franchise universe from the setup wizard: the clubs, the season
 * (and last season, if the user entered it), the front office, the fictional
 * media and social world, and the roster. Nothing about real-world results is
 * invented: records start empty unless the user typed them in.
 */
import type { PrismaClient } from "@/generated/prisma/client";
import { FranchiseInputSchema, type FranchiseData, type FranchiseInput, type PlayerData } from "@/lib/domain/inputs";
import { JOURNALIST_ROLES, generateMedia } from "@/lib/engine/media/outlets";
import { personName } from "@/lib/engine/names";
import { generateRoster } from "@/lib/engine/roster/generate";
import { generateFanAccounts, journalistAccount, playerAccount, SOCIAL_PERSONALITIES, teamAccount, type AccountSeed } from "@/lib/engine/social/accounts";
import { initialRivalry, MLB_TEAMS } from "@/lib/mlb/teams";
import { addDays, defaultSeasonDates, diffDays } from "@/lib/util/dates";
import { createRng, newSeed } from "@/lib/util/rng";
import type { DbClient } from "../db-types";

export class SetupError extends Error {}

/** Default deadline and end of the regular season, scaled for shorter seasons. */
export function seasonDates(year: number, startDate: string, seasonLength: number): { tradeDeadline: string; regularSeasonEnd: string } {
  const d = defaultSeasonDates(year);
  const span = diffDays(d.start, d.end);
  const toDeadline = diffDays(d.start, d.deadline);
  const scale = seasonLength / 162;
  return { tradeDeadline: addDays(startDate, Math.round(toDeadline * scale)), regularSeasonEnd: addDays(startDate, Math.round(span * scale)) };
}

export interface CreatedFranchise {
  franchiseId: string;
  seasonId: string;
  userTeamId: string;
}

export async function createFranchise(client: PrismaClient, raw: FranchiseInput): Promise<CreatedFranchise> {
  const parsed = FranchiseInputSchema.safeParse(raw);
  if (!parsed.success) throw new SetupError(parsed.error.issues.map((i) => `${i.path.join(".") || "input"}: ${i.message}`).join("; "));
  const input = parsed.data;
  const team = input.team;
  if (team.mode === "MLB") {
    if (!MLB_TEAMS.some((t) => t.key === team.key)) throw new SetupError(`Unknown club: ${team.key}`);
  } else if (team.replacesKey && !MLB_TEAMS.some((t) => t.key === team.replacesKey)) {
    throw new SetupError(`Unknown club to replace: ${team.replacesKey}`);
  }
  return client.$transaction((tx) => createInTransaction(tx, input), { timeout: 60_000, maxWait: 30_000 });
}

async function createInTransaction(tx: DbClient, input: FranchiseData): Promise<CreatedFranchise> {
  const seed = input.seed ?? newSeed();
  const rng = createRng(seed, "setup");
  const dates = seasonDates(input.seasonYear, input.startDate, input.seasonLength);
  const tradeDeadline = input.tradeDeadline ?? dates.tradeDeadline;
  const regularSeasonEnd = input.regularSeasonEnd ?? dates.regularSeasonEnd;
  if (tradeDeadline <= input.startDate || tradeDeadline >= regularSeasonEnd) throw new SetupError("The trade deadline has to fall inside the season.");
  const currentDate = input.currentDate ?? input.startDate;
  if (currentDate > regularSeasonEnd) throw new SetupError("The starting date is after the regular season ends. Start the season earlier, or start at the next season.");
  if (input.priorWins + input.priorLosses > 0 && currentDate <= input.startDate) {
    throw new SetupError("A record entering tracking needs a starting date after opening day (the date of your first logged game).");
  }

  const franchise = await tx.franchise.create({
    data: {
      saveName: input.saveName,
      managerName: input.managerName,
      managerPersonality: input.managerPersonality,
      designation: input.designation,
      ownerExpectation: input.ownerExpectation,
      narrativeDifficulty: input.narrativeDifficulty,
      seed,
      currentDate,
      lastChampionshipYear: input.lastChampionshipYear ?? null,
      lastPlayoffYear: input.lastPlayoffYear ?? null,
    },
  });
  const franchiseId = franchise.id;
  await tx.franchiseSettings.create({ data: { franchiseId, ...input.settings } });
  const people = new Set<string>();
  await tx.frontOffice.create({
    data: {
      franchiseId,
      ownerName: input.ownerName ?? personName(rng, people).full,
      ownerStyle: input.ownerStyle,
      gmName: input.gmName ?? personName(rng, people).full,
      budgetLevel: input.budgetLevel,
    },
  });

  // ------------------------------------------------------------- clubs
  const user =
    input.team.mode === "MLB"
      ? MLB_TEAMS.find((t) => t.key === (input.team as { key: string }).key)!
      : { key: "CUSTOM", city: input.team.city, name: input.team.name, abbr: input.team.abbr, league: input.team.league, division: input.team.division, color: input.team.primaryColor ?? "#3b82f6" };
  const replaced = input.team.mode === "CUSTOM" ? (input.team.replacesKey ?? null) : null;
  const others = MLB_TEAMS.filter((t) => t.key !== user.key && t.key !== replaced);
  if (input.team.mode === "CUSTOM" && others.some((t) => t.abbr === user.abbr)) throw new SetupError(`The abbreviation ${user.abbr} is already used by another club.`);
  const teamRng = createRng(seed, "sim-strength");
  const userTeam = await tx.team.create({
    data: {
      franchiseId,
      key: user.key,
      city: user.city,
      name: user.name,
      abbr: user.abbr,
      league: user.league,
      division: user.division,
      isUser: true,
      isFictional: input.team.mode === "CUSTOM",
      rivalryIntensity: 0,
      simStrength: 0.5,
      primaryColor: user.color,
    },
  });
  const teamRows: Array<{ id: string; name: string; abbr: string; rivalry: number }> = [];
  for (const t of others) {
    const rivalry = initialRivalry(user.key, t, user);
    const row = await tx.team.create({
      data: {
        franchiseId,
        key: t.key,
        city: t.city,
        name: t.name,
        abbr: t.abbr,
        league: t.league,
        division: t.division,
        rivalryIntensity: rivalry,
        // Hidden; used only if the user turns on the simulated background league.
        simStrength: Math.round(teamRng.float(0.42, 0.58) * 1000) / 1000,
        primaryColor: t.color,
      },
    });
    teamRows.push({ id: row.id, name: t.name, abbr: t.abbr, rivalry });
  }

  // ------------------------------------------------------------- seasons
  if (input.previousSeason) {
    const prevDates = defaultSeasonDates(input.seasonYear - 1);
    await tx.season.create({
      data: {
        franchiseId,
        year: input.seasonYear - 1,
        status: "COMPLETED",
        phase: "OFFSEASON",
        seasonLength: 162,
        startDate: prevDates.start,
        tradeDeadline: prevDates.deadline,
        regularSeasonEnd: prevDates.end,
        expectation: input.designation,
        finalWins: input.previousSeason.wins,
        finalLosses: input.previousSeason.losses,
        postseasonResult: input.previousSeason.postseasonResult ?? null,
        completedDate: prevDates.end,
      },
    });
  }
  const season = await tx.season.create({
    data: {
      franchiseId,
      year: input.seasonYear,
      status: "ACTIVE",
      phase: currentDate < input.startDate ? "PRESEASON" : "REGULAR_SEASON",
      seasonLength: input.seasonLength,
      startDate: input.startDate,
      tradeDeadline,
      regularSeasonEnd,
      priorWins: input.priorWins,
      priorLosses: input.priorLosses,
      priorStreak: input.priorStreak,
      priorRunsFor: input.priorRunsFor ?? null,
      priorRunsAgainst: input.priorRunsAgainst ?? null,
      // With a record entered, only games from the starting date on are logged.
      trackingStartDate: input.priorWins + input.priorLosses > 0 && currentDate > input.startDate ? currentDate : null,
      expectation: input.designation,
    },
  });

  // ------------------------------------------------------------- roster
  const roster: PlayerData[] = input.rosterMode === "GENERATED" ? generateRoster(seed, input.seasonYear) : input.rosterMode === "CUSTOM" ? input.players : [];
  const players = [];
  for (const p of roster) players.push(await tx.player.create({ data: { franchiseId, teamId: userTeam.id, ageAsOfYear: p.age != null ? input.seasonYear : null, ...p } }));

  // ------------------------------------------------------------- media
  const media = generateMedia(seed, { city: user.city, name: user.name });
  const outletIds = new Map<string, { id: string; name: string }>();
  for (const o of media.outlets) {
    const row = await tx.mediaOutlet.create({ data: { franchiseId, key: o.key, name: o.name, scope: o.scope, focus: o.focus, tagline: o.tagline, description: o.description, credibility: o.credibility, accent: o.accent } });
    outletIds.set(o.key, { id: row.id, name: o.name });
  }

  // ------------------------------------------------------------- social
  const handles = new Set<string>();
  const unique = (a: AccountSeed): AccountSeed => {
    let h = a.handle || "fan";
    let i = 2;
    while (handles.has(h.toLowerCase())) h = `${a.handle}${i++}`;
    handles.add(h.toLowerCase());
    return { ...a, handle: h };
  };
  const createAccount = (a: AccountSeed, extra: { journalistId?: string; playerId?: string } = {}) => {
    const u = unique(a);
    return tx.socialAccount.create({
      data: {
        franchiseId,
        handle: u.handle,
        displayName: u.displayName,
        archetype: u.archetype,
        bio: u.bio,
        followers: u.followers,
        verified: u.verified,
        rivalTeamId: u.rivalTeamId ?? null,
        avatarHue: u.avatarHue,
        reputation: u.reputation,
        journalistId: extra.journalistId ?? null,
        playerId: extra.playerId ?? null,
      },
    });
  };
  await createAccount(teamAccount(user));
  const rivals = teamRows
    .slice()
    .sort((a, b) => b.rivalry - a.rivalry)
    .slice(0, 2)
    .map((t) => ({ id: t.id, name: t.name, abbr: t.abbr }));
  for (const a of generateFanAccounts(seed, user, rivals)) await createAccount(a);
  for (const j of media.journalists) {
    const outlet = outletIds.get(j.outletKey);
    if (!outlet) continue;
    const row = await tx.journalist.create({
      data: {
        franchiseId,
        outletId: outlet.id,
        name: j.name,
        role: j.role,
        personality: j.personality,
        bio: j.bio,
        baseStance: j.baseStance,
        baseRelationship: j.baseRelationship,
        credibility: j.credibility,
        voice: JSON.stringify(j.voice),
      },
    });
    await createAccount(journalistAccount({ name: j.name, outletName: outlet.name, role: JOURNALIST_ROLES[j.role] }, seed), { journalistId: row.id });
  }
  for (const p of players) {
    if (p.rosterStatus === "ACTIVE" && SOCIAL_PERSONALITIES.has(p.personality)) await createAccount(playerAccount(p, seed), { playerId: p.id });
  }

  return { franchiseId, seasonId: season.id, userTeamId: userTeam.id };
}
