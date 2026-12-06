/**
 * Loads a season's facts from the database into the plain shapes the stat
 * calculations and detectors work on. Nothing here invents data: every value
 * is a database value, a sum of database values, or explicitly null.
 */
import type { Franchise, FranchiseSettings, FrontOffice, Player, Season, Team } from "@/generated/prisma/client";
import type { Designation } from "@/lib/domain/enums";
import { parseThresholdList, resolveMilestones } from "@/lib/engine/events/defaults";
import type { DetectionInput, PlayerInfo, TeamInfo } from "@/lib/engine/events/types";
import { buildStandingsResolver, type StandingsResolver } from "@/lib/engine/league/standings";
import {
  aggregatePlayerSeason,
  MILESTONE_STATS,
  type MilestoneStat,
  type SeasonBaseline,
  type StatTrackingMode,
} from "@/lib/stats/players";
import type { GameRecord, PlayerLine, PriorRecord } from "@/lib/stats/types";
import { parseJson } from "@/lib/util/format";
import type { DbClient } from "./db-types";

export type FranchiseWithConfig = Franchise & { settings: FranchiseSettings | null; frontOffice: FrontOffice | null };

export interface SeasonSnapshot {
  franchise: FranchiseWithConfig;
  settings: FranchiseSettings;
  season: Season;
  teams: Team[];
  userTeam: Team;
  players: Player[];
  games: GameRecord[];
  baselines: Map<string, SeasonBaseline>;
  prior: PriorRecord;
  input: DetectionInput;
  standingsAsOf: StandingsResolver;
}

type GameRow = Awaited<ReturnType<typeof loadGameRows>>[number];

async function loadGameRows(db: DbClient, where: { franchiseId: string; seasonId?: string; seasonIds?: string[] }) {
  return db.game.findMany({
    where: {
      franchiseId: where.franchiseId,
      ...(where.seasonId ? { seasonId: where.seasonId } : {}),
      ...(where.seasonIds ? { seasonId: { in: where.seasonIds } } : {}),
    },
    include: { stats: true },
    orderBy: [{ date: "asc" }, { seq: "asc" }, { createdAt: "asc" }],
  });
}

export function toGameRecord(g: GameRow): GameRecord {
  return {
    id: g.id,
    date: g.date,
    seq: g.seq,
    createdAt: g.createdAt.getTime(),
    opponentId: g.opponentId,
    isHome: g.isHome,
    runsFor: g.runsFor,
    runsAgainst: g.runsAgainst,
    innings: g.innings,
    gameType: g.gameType,
    postseasonRound: g.postseasonRound,
    seriesGameNumber: g.seriesGameNumber,
    seriesLength: g.seriesLength,
    isWalkOff: g.isWalkOff,
    comebackDeficit: g.comebackDeficit,
    blownLeadSize: g.blownLeadSize,
    blownSave: g.blownSave,
    blownSaveById: g.blownSaveById,
    hits: g.hits,
    errors: g.errors,
    opponentHits: g.opponentHits,
    noHitter: g.noHitter,
    perfectGame: g.perfectGame,
    noHitterAgainst: g.noHitterAgainst,
    playerOfGameId: g.playerOfGameId,
    starterId: g.starterId,
    moments: parseJson<string[]>(g.moments, []),
    summary: g.summary,
    lines: g.stats.map(
      (s): PlayerLine => ({
        playerId: s.playerId,
        atBats: s.atBats,
        hits: s.hits,
        doubles: s.doubles,
        triples: s.triples,
        homeRuns: s.homeRuns,
        rbi: s.rbi,
        runs: s.runs,
        walks: s.walks,
        strikeouts: s.strikeouts,
        stolenBases: s.stolenBases,
        pitchingStart: s.pitchingStart,
        outsPitched: s.outsPitched,
        hitsAllowed: s.hitsAllowed,
        runsAllowed: s.runsAllowed,
        earnedRuns: s.earnedRuns,
        walksAllowed: s.walksAllowed,
        strikeoutsPitched: s.strikeoutsPitched,
        homeRunsAllowed: s.homeRunsAllowed,
        pitchCount: s.pitchCount,
        decision: s.decision,
        errors: s.errors,
        tags: parseJson<string[]>(s.tags, []),
        note: s.note,
      }),
    ),
  };
}

/** A player's age in a given season year, when known. */
export function ageInYear(p: Pick<Player, "age" | "ageAsOfYear">, year: number): number | null {
  if (p.age == null) return null;
  return p.ageAsOfYear == null ? p.age : p.age + (year - p.ageAsOfYear);
}

export function toPlayerInfo(p: Player, seasonYear: number): PlayerInfo {
  return {
    id: p.id,
    firstName: p.firstName,
    lastName: p.lastName,
    name: `${p.firstName} ${p.lastName}`.trim(),
    position: p.position,
    role: p.role,
    rosterStatus: p.rosterStatus,
    personality: p.personality,
    isRookie: p.isRookie,
    isProspect: p.isProspect,
    age: ageInYear(p, seasonYear),
    overall: p.overall,
    teamId: p.teamId,
    contractExpiresAfter: p.contractExpiresAfter,
    leadership: p.leadership,
  };
}

/**
 * Stories call players by surname. When two players share one (two Garcias),
 * each is called by first initial and surname instead, or by full name if
 * the initials match too, so a sentence never points at the wrong player.
 * Display only: event identities hash facts, not names.
 */
export function withShortNames(players: PlayerInfo[]): PlayerInfo[] {
  const key = (s: string) => s.trim().toLowerCase();
  const bySurname = new Map<string, PlayerInfo[]>();
  for (const p of players) {
    const list = bySurname.get(key(p.lastName)) ?? [];
    list.push(p);
    bySurname.set(key(p.lastName), list);
  }
  return players.map((p) => {
    const same = bySurname.get(key(p.lastName)) ?? [];
    if (same.length < 2 || !p.firstName.trim()) return p;
    const initial = p.firstName.trim()[0]!.toUpperCase();
    const clash = same.some((o) => o.id !== p.id && o.firstName.trim()[0]?.toUpperCase() === initial);
    return { ...p, lastName: clash ? p.name : `${initial}. ${p.lastName.trim()}` };
  });
}

export function toTeamInfo(t: Team): TeamInfo {
  return {
    id: t.id,
    name: t.name,
    city: t.city,
    abbr: t.abbr,
    league: t.league,
    division: t.division,
    isUser: t.isUser,
    rivalryIntensity: t.rivalryIntensity,
  };
}

export function toBaseline(b: {
  asOfDate: string;
  games: number | null;
  atBats: number | null;
  hits: number | null;
  doubles: number | null;
  triples: number | null;
  homeRuns: number | null;
  rbi: number | null;
  runs: number | null;
  walks: number | null;
  strikeouts: number | null;
  stolenBases: number | null;
  gamesStarted: number | null;
  outsPitched: number | null;
  earnedRuns: number | null;
  hitsAllowed: number | null;
  walksAllowed: number | null;
  strikeoutsPitched: number | null;
  wins: number | null;
  losses: number | null;
  saves: number | null;
}): SeasonBaseline {
  return {
    asOfDate: b.asOfDate,
    games: b.games,
    atBats: b.atBats,
    hits: b.hits,
    doubles: b.doubles,
    triples: b.triples,
    homeRuns: b.homeRuns,
    rbi: b.rbi,
    runs: b.runs,
    walks: b.walks,
    strikeouts: b.strikeouts,
    stolenBases: b.stolenBases,
    gamesStarted: b.gamesStarted,
    outsPitched: b.outsPitched,
    earnedRuns: b.earnedRuns,
    hitsAllowed: b.hitsAllowed,
    walksAllowed: b.walksAllowed,
    strikeoutsPitched: b.strikeoutsPitched,
    wins: b.wins,
    losses: b.losses,
    saves: b.saves,
  };
}

const CAREER_FIELD: Record<MilestoneStat, keyof Player> = {
  HR: "careerHomeRuns",
  H: "careerHits",
  RBI: "careerRbi",
  SB: "careerStolenBases",
  K: "careerStrikeoutsPitched",
  W: "careerWins",
  SV: "careerSaves",
};

export function seasonTotal(stats: ReturnType<typeof aggregatePlayerSeason>, stat: MilestoneStat): number {
  const b = stats.batting;
  const p = stats.pitching;
  switch (stat) {
    case "HR":
      return b?.homeRuns ?? 0;
    case "H":
      return b?.hits ?? 0;
    case "RBI":
      return b?.rbi ?? 0;
    case "SB":
      return b?.stolenBases ?? 0;
    case "K":
      return p?.strikeouts ?? 0;
    case "W":
      return p?.wins ?? 0;
    case "SV":
      return p?.saves ?? 0;
  }
}

/**
 * Career totals entering a season: the totals the user entered (as of entering
 * `careerBaselineYear`) plus every completed season played in this universe
 * since. Players debuting this season enter at zero. Anyone else: unknown.
 */
export async function careerEnteringTotals(
  db: DbClient,
  franchiseId: string,
  season: Season,
  players: Player[],
  statTracking: StatTrackingMode,
): Promise<{ totals: Map<string, Partial<Record<MilestoneStat, number>>>; lowerBound: Set<string> }> {
  const totals = new Map<string, Partial<Record<MilestoneStat, number>>>();
  const lowerBound = new Set<string>();
  const known = players.filter((p) => p.careerBaselineYear != null && p.careerBaselineYear <= season.year);
  const minYear = known.reduce((m, p) => Math.min(m, p.careerBaselineYear!), season.year);
  const pastSeasons =
    minYear < season.year
      ? await db.season.findMany({ where: { franchiseId, year: { gte: minYear, lt: season.year } }, orderBy: { year: "asc" } })
      : [];
  const pastGames = pastSeasons.length ? (await loadGameRows(db, { franchiseId, seasonIds: pastSeasons.map((s) => s.id) })).map((g) => ({ seasonId: g.seasonId, rec: toGameRecord(g) })) : [];
  const pastBaselines = pastSeasons.length
    ? await db.playerSeasonBaseline.findMany({ where: { seasonId: { in: pastSeasons.map((s) => s.id) } } })
    : [];

  for (const p of players) {
    if (p.careerBaselineYear != null && p.careerBaselineYear <= season.year) {
      const entry: Partial<Record<MilestoneStat, number>> = {};
      for (const stat of MILESTONE_STATS) {
        const v = p[CAREER_FIELD[stat]] as number | null;
        if (v != null) entry[stat] = v;
      }
      for (const s of pastSeasons) {
        if (s.year < p.careerBaselineYear) continue;
        const games = pastGames.filter((g) => g.seasonId === s.id).map((g) => g.rec);
        const baseline = pastBaselines.find((b) => b.playerId === p.id && b.seasonId === s.id);
        const agg = aggregatePlayerSeason(games.filter((g) => g.gameType !== "POSTSEASON"), p.id, baseline ? toBaseline(baseline) : null);
        for (const stat of Object.keys(entry) as MilestoneStat[]) entry[stat] = (entry[stat] ?? 0) + seasonTotal(agg, stat);
        const exact = statTracking === "COMPLETE" && (s.priorWins + s.priorLosses === 0 || baseline != null);
        if (!exact) lowerBound.add(p.id);
      }
      if (Object.keys(entry).length) totals.set(p.id, entry);
    } else if (p.debutYear === season.year) {
      totals.set(p.id, { HR: 0, H: 0, RBI: 0, SB: 0, K: 0, W: 0, SV: 0 });
    }
  }
  return { totals, lowerBound };
}

export async function loadFranchise(db: DbClient, franchiseId: string): Promise<FranchiseWithConfig | null> {
  return db.franchise.findUnique({ where: { id: franchiseId }, include: { settings: true, frontOffice: true } });
}

/** The season the universe is in: the active one, else the latest. */
export async function currentSeason(db: DbClient, franchiseId: string): Promise<Season | null> {
  return (
    (await db.season.findFirst({ where: { franchiseId, status: "ACTIVE" }, orderBy: { year: "desc" } })) ??
    (await db.season.findFirst({ where: { franchiseId }, orderBy: { year: "desc" } }))
  );
}

export async function loadSeasonSnapshot(db: DbClient, franchiseId: string, seasonId?: string): Promise<SeasonSnapshot> {
  const franchise = await loadFranchise(db, franchiseId);
  if (!franchise) throw new Error("Franchise not found");
  const settings = franchise.settings;
  if (!settings) throw new Error("Franchise settings missing");
  const season = seasonId ? await db.season.findUnique({ where: { id: seasonId } }) : await currentSeason(db, franchiseId);
  if (!season || season.franchiseId !== franchiseId) throw new Error("Season not found");

  const [teams, players, gameRows, baselineRows, records, snapshots, leagueGames] = await Promise.all([
    db.team.findMany({ where: { franchiseId } }),
    db.player.findMany({ where: { franchiseId } }),
    loadGameRows(db, { franchiseId, seasonId: season.id }),
    db.playerSeasonBaseline.findMany({ where: { seasonId: season.id } }),
    db.franchiseRecord.findMany({ where: { franchiseId, category: { in: ["LONGEST_WIN_STREAK", "LONGEST_LOSING_STREAK"] } } }),
    db.leagueStanding.findMany({ where: { seasonId: season.id } }),
    db.leagueGame.findMany({ where: { seasonId: season.id } }),
  ]);
  const userTeam = teams.find((t) => t.isUser);
  if (!userTeam) throw new Error("This universe has no user team");

  const games = gameRows.map(toGameRecord);
  const baselines = new Map(baselineRows.map((b) => [b.playerId, toBaseline(b)]));
  const prior: PriorRecord = {
    wins: season.priorWins,
    losses: season.priorLosses,
    streak: season.priorStreak,
    runsFor: season.priorRunsFor,
    runsAgainst: season.priorRunsAgainst,
  };
  const statTracking = (settings.statTracking === "COMPLETE" ? "COMPLETE" : "NOTABLE") as StatTrackingMode;
  const career = await careerEnteringTotals(db, franchiseId, season, players, statTracking);
  // Franchise records set before this season (this season's own marks don't count against itself).
  const recordBefore = (category: string) => {
    const vals = records.filter((r) => r.category === category && !(r.source === "UNIVERSE" && r.year === season.year)).map((r) => r.value);
    return vals.length ? Math.max(...vals) : null;
  };
  const milestones = resolveMilestones(settings.milestoneThresholds, season.seasonLength);

  const standingsAsOf = buildStandingsResolver({
    userTeamId: userTeam.id,
    teamIds: teams.map((t) => t.id),
    prior,
    userGames: games,
    snapshots: snapshots.map((s) => ({ teamId: s.teamId, date: s.date, wins: s.wins, losses: s.losses, source: s.source })),
    results: leagueGames.map((g) => ({ date: g.date, homeTeamId: g.homeTeamId, awayTeamId: g.awayTeamId, homeRuns: g.homeRuns, awayRuns: g.awayRuns, source: g.source })),
    simulated: settings.backgroundLeague === "SIMULATED",
  });

  const input: DetectionInput = {
    seasonId: season.id,
    seasonYear: season.year,
    seasonLength: season.seasonLength,
    designation: (season.expectation || franchise.designation) as Designation,
    userTeamId: userTeam.id,
    games,
    prior,
    players: new Map(withShortNames(players.map((p) => toPlayerInfo(p, season.year))).map((p) => [p.id, p])),
    teams: new Map(teams.map((t) => [t.id, toTeamInfo(t)])),
    settings: {
      statTracking,
      winStreakThresholds: parseThresholdList(settings.winStreakThresholds, [3, 5, 7, 10, 15]),
      loseStreakThresholds: parseThresholdList(settings.loseStreakThresholds, [3, 5, 7, 10]),
      hittingStreakThresholds: parseThresholdList(settings.hittingStreakThresholds, [10, 15, 20, 25, 30]),
      careerMilestones: milestones.career,
      seasonMilestones: milestones.season,
      blowoutMargin: settings.blowoutMargin,
      comebackThreshold: settings.comebackThreshold,
    },
    seasonBaselines: baselines,
    careerEntering: career.totals,
    careerLowerBound: career.lowerBound,
    franchiseRecords: { longestWinStreak: recordBefore("LONGEST_WIN_STREAK"), longestLosingStreak: recordBefore("LONGEST_LOSING_STREAK") },
    standingsAsOf,
  };

  return { franchise, settings, season, teams, userTeam, players, games, baselines, prior, input, standingsAsOf };
}
