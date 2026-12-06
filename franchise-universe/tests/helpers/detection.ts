import type { DetectionInput, PlayerInfo, TeamInfo } from "@/lib/engine/events/types";
import { DEFAULT_CAREER_MILESTONES, scaleSeasonMilestones } from "@/lib/engine/events/defaults";
import { NO_PRIOR, type GameRecord } from "@/lib/stats/types";

export function player(id: string, fields: Partial<PlayerInfo> = {}): PlayerInfo {
  const [firstName, lastName] = (fields.name ?? `Test ${id}`).split(" ");
  return {
    id,
    firstName: firstName ?? "Test",
    lastName: lastName ?? id,
    name: `${firstName} ${lastName}`,
    position: "RF",
    role: "STARTER",
    rosterStatus: "ACTIVE",
    personality: "QUIET_PRO",
    isRookie: false,
    isProspect: false,
    age: 27,
    overall: 75,
    teamId: "BOS",
    contractExpiresAfter: null,
    leadership: 50,
    ...fields,
  };
}

export function team(id: string, fields: Partial<TeamInfo> = {}): TeamInfo {
  return { id, name: id, city: "City", abbr: id, league: "AL", division: "EAST", isUser: id === "BOS", rivalryIntensity: 10, ...fields };
}

export function makeInput(games: GameRecord[], overrides: Partial<DetectionInput> = {}): DetectionInput {
  const teams = new Map<string, TeamInfo>();
  for (const id of ["BOS", "NYY", "TB", "TOR", "BAL"]) teams.set(id, team(id));
  for (const id of ["SEA", "HOU"]) teams.set(id, team(id, { division: "WEST" }));
  return {
    seasonId: "s2026",
    seasonYear: 2026,
    seasonLength: 162,
    designation: "CONTENDER",
    userTeamId: "BOS",
    games,
    prior: NO_PRIOR,
    players: new Map(),
    teams,
    settings: {
      statTracking: "NOTABLE",
      winStreakThresholds: [3, 5, 7, 10, 15],
      loseStreakThresholds: [3, 5, 7, 10],
      hittingStreakThresholds: [10, 15, 20, 25, 30],
      careerMilestones: DEFAULT_CAREER_MILESTONES,
      seasonMilestones: scaleSeasonMilestones(162),
      blowoutMargin: 8,
      comebackThreshold: 4,
    },
    seasonBaselines: new Map(),
    careerEntering: new Map(),
    franchiseRecords: { longestWinStreak: null, longestLosingStreak: null },
    ...overrides,
  };
}
