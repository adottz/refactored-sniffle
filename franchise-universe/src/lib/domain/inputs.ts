/**
 * Validation for everything the user enters. Forms and server actions share
 * these schemas; nothing is written to the database without passing them.
 */
import { z } from "zod";
import { isIsoDate } from "@/lib/util/dates";
import {
  BACKGROUND_LEAGUE,
  BATS,
  BUDGET_LEVELS,
  DESIGNATIONS,
  GAME_TYPES,
  INJURY_SEVERITIES,
  keysOf,
  MANAGER_PERSONALITIES,
  MOMENTS,
  NARRATIVE_DIFFICULTIES,
  OWNER_EXPECTATIONS,
  OWNER_STYLES,
  PERSONALITIES,
  PLAYER_TAGS,
  POSITIONS,
  POSTSEASON_RESULTS,
  POSTSEASON_ROUNDS,
  ROLES,
  ROSTER_STATUSES,
  SEASON_LENGTHS,
  STAT_TRACKING,
  THROWS,
} from "./enums";

/** A z.enum over the keys of a label map. */
export function oneOf<T extends string>(map: Record<T, string>) {
  return z.enum(keysOf(map) as [T, ...T[]]);
}

export const isoDate = z.string().refine((v) => isIsoDate(v), { message: "Use a date like 2026-04-01." });
const text = (max: number) => z.string().trim().min(1, "Required").max(max);
const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional();
const int = (min: number, max: number) => z.number().int().min(min).max(max);
const optInt = (min: number, max: number) => int(min, max).nullable().optional();
const slider = int(0, 100);

// ---------------------------------------------------------------------------
// Players

export const PlayerInputSchema = z.object({
  firstName: text(40),
  lastName: text(40),
  nickname: optText(40),
  jerseyNumber: optInt(0, 99),
  position: oneOf(POSITIONS),
  secondaryPositions: optText(40),
  bats: oneOf(BATS).default("R"),
  throws: oneOf(THROWS).default("R"),
  age: optInt(15, 55),
  overall: optInt(1, 99),
  potential: optText(10),
  role: oneOf(ROLES),
  rosterStatus: oneOf(ROSTER_STATUSES).default("ACTIVE"),
  personality: oneOf(PERSONALITIES).default("QUIET_PRO"),
  leadership: int(0, 100).default(50),
  background: optText(500),
  isRookie: z.boolean().default(false),
  isProspect: z.boolean().default(false),
  debutYear: optInt(1900, 2200),
  salary: optInt(0, 1_000_000),
  contractYears: optInt(0, 15),
  contractExpiresAfter: optInt(1900, 2200),
  contractNotes: optText(200),
  notes: optText(1000),
  // Career totals before this universe began (optional; enables milestones).
  careerBaselineYear: optInt(1900, 2200),
  careerGames: optInt(0, 5000),
  careerHits: optInt(0, 5000),
  careerHomeRuns: optInt(0, 1000),
  careerRbi: optInt(0, 3000),
  careerStolenBases: optInt(0, 1500),
  careerWins: optInt(0, 600),
  careerSaves: optInt(0, 1000),
  careerStrikeoutsPitched: optInt(0, 6000),
});
export type PlayerInput = z.input<typeof PlayerInputSchema>;
export type PlayerData = z.output<typeof PlayerInputSchema>;

// ---------------------------------------------------------------------------
// Settings

export const SettingsInputSchema = z.object({
  storylineFrequency: slider.optional(),
  mediaIntensity: slider.optional(),
  fanIntensity: slider.optional(),
  personalityIntensity: slider.optional(),
  randomEventFrequency: slider.optional(),
  injuryStoryFrequency: slider.optional(),
  tradeRumorFrequency: slider.optional(),
  pressConferenceFrequency: slider.optional(),
  realism: slider.optional(),
  statTracking: oneOf(STAT_TRACKING).optional(),
  backgroundLeague: oneOf(BACKGROUND_LEAGUE).optional(),
  aiMode: z.enum(["AUTO", "OFF"]).optional(),
  aiArticles: z.boolean().optional(),
  aiPress: z.boolean().optional(),
  aiSocial: z.boolean().optional(),
  aiConversations: z.boolean().optional(),
  aiMeetings: z.boolean().optional(),
  blowoutMargin: int(4, 15).optional(),
  comebackThreshold: int(2, 10).optional(),
  pressExpiryDays: int(1, 14).optional(),
});
export type SettingsInput = z.input<typeof SettingsInputSchema>;

// ---------------------------------------------------------------------------
// Franchise setup

const MlbTeamChoice = z.object({ mode: z.literal("MLB"), key: text(4) });
const CustomTeamChoice = z.object({
  mode: z.literal("CUSTOM"),
  city: z.string().trim().max(40),
  name: text(40),
  abbr: z
    .string()
    .trim()
    .min(2)
    .max(4)
    .regex(/^[A-Za-z]+$/, "Letters only")
    .transform((v) => v.toUpperCase()),
  league: z.enum(["AL", "NL"]),
  division: z.enum(["EAST", "CENTRAL", "WEST"]),
  /** An MLB club this team takes the place of (otherwise it joins as an extra club). */
  replacesKey: z.string().trim().max(4).nullable().optional(),
  primaryColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .nullable()
    .optional(),
});

export const FranchiseInputSchema = z
  .object({
    saveName: text(60),
    team: z.discriminatedUnion("mode", [MlbTeamChoice, CustomTeamChoice]),
    managerName: text(60),
    managerPersonality: oneOf(MANAGER_PERSONALITIES),
    designation: oneOf(DESIGNATIONS),
    ownerExpectation: oneOf(OWNER_EXPECTATIONS),
    narrativeDifficulty: oneOf(NARRATIVE_DIFFICULTIES).default("STANDARD"),
    ownerName: optText(60),
    ownerStyle: oneOf(OWNER_STYLES).default("PATIENT"),
    gmName: optText(60),
    budgetLevel: oneOf(BUDGET_LEVELS).default("MEDIUM"),
    seasonYear: int(1900, 2200),
    seasonLength: z
      .number()
      .int()
      .refine((n) => (SEASON_LENGTHS as readonly number[]).includes(n), { message: "Choose 162, 81 or 52 games." })
      .default(162),
    startDate: isoDate,
    tradeDeadline: isoDate.nullable().optional(),
    regularSeasonEnd: isoDate.nullable().optional(),
    /** Where the universe clock starts (defaults to opening day). */
    currentDate: isoDate.nullable().optional(),
    // Record entering tracking, when starting mid-season (user-entered, never invented).
    priorWins: int(0, 162).default(0),
    priorLosses: int(0, 162).default(0),
    priorStreak: int(-30, 30).default(0),
    priorRunsFor: optInt(0, 2000),
    priorRunsAgainst: optInt(0, 2000),
    // Last season, if the user wants it remembered.
    previousSeason: z
      .object({
        wins: int(0, 162),
        losses: int(0, 162),
        postseasonResult: oneOf(POSTSEASON_RESULTS).nullable().optional(),
      })
      .nullable()
      .optional(),
    lastChampionshipYear: optInt(1876, 2200),
    lastPlayoffYear: optInt(1876, 2200),
    rosterMode: z.enum(["EMPTY", "GENERATED", "CUSTOM"]).default("EMPTY"),
    players: z.array(PlayerInputSchema).max(80).default([]),
    settings: SettingsInputSchema.default({}),
    /** Fixed seed (tests and reproducible demos); random otherwise. */
    seed: z.string().trim().min(4).max(40).optional(),
  })
  .superRefine((v, ctx) => {
    const end = v.regularSeasonEnd;
    if (end && end <= v.startDate) ctx.addIssue({ code: "custom", path: ["regularSeasonEnd"], message: "The season has to end after it starts." });
    if (v.tradeDeadline && (v.tradeDeadline <= v.startDate || (end && v.tradeDeadline >= end))) {
      ctx.addIssue({ code: "custom", path: ["tradeDeadline"], message: "The trade deadline has to fall inside the season." });
    }
    if (v.priorWins + v.priorLosses > v.seasonLength) ctx.addIssue({ code: "custom", path: ["priorWins"], message: "More games than the season has." });
    if (v.priorStreak > 0 && v.priorStreak > v.priorWins) ctx.addIssue({ code: "custom", path: ["priorStreak"], message: "The streak can't be longer than the wins so far." });
    if (v.priorStreak < 0 && -v.priorStreak > v.priorLosses) ctx.addIssue({ code: "custom", path: ["priorStreak"], message: "The streak can't be longer than the losses so far." });
    if (v.priorWins + v.priorLosses === 0 && v.priorStreak !== 0) ctx.addIssue({ code: "custom", path: ["priorStreak"], message: "No games yet, so no streak." });
    if ((v.priorRunsFor == null) !== (v.priorRunsAgainst == null)) ctx.addIssue({ code: "custom", path: ["priorRunsFor"], message: "Enter both runs scored and runs allowed, or neither." });
    if (v.previousSeason && v.previousSeason.wins + v.previousSeason.losses === 0) ctx.addIssue({ code: "custom", path: ["previousSeason"], message: "Enter last season's record or leave it out." });
    if (v.rosterMode === "CUSTOM" && v.players.length === 0) ctx.addIssue({ code: "custom", path: ["players"], message: "Add at least one player, or choose another roster option." });
    if (v.lastChampionshipYear != null && v.lastChampionshipYear >= v.seasonYear) ctx.addIssue({ code: "custom", path: ["lastChampionshipYear"], message: "Has to be before this season." });
    if (v.lastPlayoffYear != null && v.lastPlayoffYear >= v.seasonYear) ctx.addIssue({ code: "custom", path: ["lastPlayoffYear"], message: "Has to be before this season." });
    const jerseys = v.players.map((p) => p.jerseyNumber).filter((n): n is number => n != null);
    if (new Set(jerseys).size !== jerseys.length) ctx.addIssue({ code: "custom", path: ["players"], message: "Two players share a jersey number." });
  });
export type FranchiseInput = z.input<typeof FranchiseInputSchema>;
export type FranchiseData = z.output<typeof FranchiseInputSchema>;

// ---------------------------------------------------------------------------
// Games (the 30-second post-game entry)

const count = (max: number) => int(0, max).nullable().optional();

export const PlayerLineInputSchema = z
  .object({
    playerId: text(40),
    atBats: count(10),
    hits: count(10),
    doubles: count(10),
    triples: count(10),
    homeRuns: count(6),
    rbi: count(15),
    runs: count(10),
    walks: count(10),
    strikeouts: count(10),
    stolenBases: count(10),
    pitchingStart: z.boolean().default(false),
    outsPitched: count(80),
    hitsAllowed: count(40),
    runsAllowed: count(40),
    earnedRuns: count(40),
    walksAllowed: count(30),
    strikeoutsPitched: count(40),
    homeRunsAllowed: count(15),
    pitchCount: count(200),
    decision: z.enum(["W", "L", "S", "H", "BS"]).nullable().optional(),
    errors: count(10),
    tags: z.array(oneOf(PLAYER_TAGS)).max(12).default([]),
    note: optText(300),
  })
  .superRefine((l, ctx) => {
    const bad = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    if (l.hits != null && l.atBats != null && l.hits > l.atBats) bad("hits", "More hits than at-bats.");
    const xbh = (l.doubles ?? 0) + (l.triples ?? 0) + (l.homeRuns ?? 0);
    if (l.hits != null && xbh > l.hits) bad("hits", "Doubles, triples and homers add up to more than the hits.");
    if (l.homeRuns != null && l.rbi != null && l.rbi < l.homeRuns) bad("rbi", "Each homer drives in at least one run.");
    if (l.earnedRuns != null && l.runsAllowed != null && l.earnedRuns > l.runsAllowed) bad("earnedRuns", "More earned runs than runs allowed.");
    if (l.homeRunsAllowed != null && l.hitsAllowed != null && l.homeRunsAllowed > l.hitsAllowed) bad("homeRunsAllowed", "More homers allowed than hits allowed.");
    if (l.homeRunsAllowed != null && l.runsAllowed != null && l.homeRunsAllowed > l.runsAllowed) bad("homeRunsAllowed", "Each homer allowed is at least one run.");
  });
export type PlayerLineInput = z.input<typeof PlayerLineInputSchema>;

export const GameInputSchema = z
  .object({
    date: isoDate,
    seq: int(1, 3).default(1),
    opponentId: text(40),
    isHome: z.boolean(),
    runsFor: int(0, 40),
    runsAgainst: int(0, 40),
    innings: int(5, 30).default(9),
    gameType: oneOf(GAME_TYPES).default("REGULAR"),
    postseasonRound: oneOf(POSTSEASON_ROUNDS).nullable().optional(),
    seriesGameNumber: optInt(1, 7),
    seriesLength: optInt(1, 7),
    isWalkOff: z.boolean().default(false),
    comebackDeficit: optInt(1, 20),
    blownLeadSize: optInt(1, 20),
    blownSave: z.boolean().default(false),
    blownSaveById: z.string().nullable().optional(),
    hits: count(40),
    errors: count(10),
    opponentHits: count(40),
    noHitter: z.boolean().default(false),
    perfectGame: z.boolean().default(false),
    noHitterAgainst: z.boolean().default(false),
    playerOfGameId: z.string().nullable().optional(),
    starterId: z.string().nullable().optional(),
    moments: z.array(oneOf(MOMENTS)).max(8).default([]),
    summary: optText(1000),
    notes: optText(2000),
    lines: z.array(PlayerLineInputSchema).max(60).default([]),
  })
  .superRefine((g, ctx) => {
    const bad = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    const win = g.runsFor > g.runsAgainst;
    if (g.runsFor === g.runsAgainst) bad("runsFor", "Baseball games don't end in a tie.");
    if (g.isWalkOff) {
      if (g.isHome !== win) bad("isWalkOff", g.isHome ? "A home walk-off is a win." : "On the road, a walk-off means you lost.");
      if (Math.abs(g.runsFor - g.runsAgainst) > 4) bad("isWalkOff", "A walk-off ends with at most a four-run margin (a grand slam).");
      if (g.innings < 9) bad("isWalkOff", "A walk-off happens in the ninth inning or later.");
    }
    if (g.comebackDeficit != null && !win) bad("comebackDeficit", "A comeback is for wins. For a loss, use the blown lead.");
    if (g.blownLeadSize != null && win) bad("blownLeadSize", "A blown lead is for losses. For a win, use the comeback.");
    if (g.perfectGame && !g.noHitter) bad("perfectGame", "A perfect game is also a no-hitter.");
    if (g.noHitter && g.opponentHits != null && g.opponentHits > 0) bad("noHitter", "A no-hitter means zero hits allowed.");
    if (g.noHitterAgainst && g.hits != null && g.hits > 0) bad("noHitterAgainst", "No-hit means zero hits.");
    if (g.noHitter && g.noHitterAgainst) bad("noHitterAgainst", "Both teams can't be no-hit in the same logged game.");
    if (g.gameType === "POSTSEASON" && !g.postseasonRound) bad("postseasonRound", "Pick the postseason round.");
    if (g.gameType === "REGULAR" && (g.postseasonRound || g.seriesGameNumber || g.seriesLength)) bad("postseasonRound", "Series details are for postseason games.");
    if (g.seriesGameNumber != null && g.seriesLength != null && g.seriesGameNumber > g.seriesLength) bad("seriesGameNumber", "The game number is past the series length.");
    if (g.blownSaveById && !g.blownSave) bad("blownSaveById", "Mark the blown save too.");
    const ids = g.lines.map((l) => l.playerId);
    if (new Set(ids).size !== ids.length) bad("lines", "A player appears twice in the box score.");
    const sum = (k: "homeRuns" | "hits" | "runs" | "rbi") => g.lines.reduce((s, l) => s + (l[k] ?? 0), 0);
    if (sum("homeRuns") > g.runsFor) bad("lines", "Your players' homers add up to more than the runs you scored.");
    if (sum("runs") > g.runsFor) bad("lines", "Your players scored more runs than the team total.");
    if (sum("rbi") > g.runsFor) bad("lines", "More RBI than runs scored.");
    if (g.hits != null && sum("hits") > g.hits) bad("lines", "Your players' hits add up to more than the team's hits.");
    if (g.noHitterAgainst && sum("hits") > 0) bad("lines", "No-hit, but a player has a hit.");
    const decisions = g.lines.map((l) => l.decision).filter(Boolean);
    if (decisions.filter((d) => d === "W").length > 1 || decisions.filter((d) => d === "L").length > 1 || decisions.filter((d) => d === "S").length > 1) bad("lines", "Only one win, one loss and one save per game.");
    if (win && decisions.includes("L")) bad("lines", "A pitcher can't take the loss in a win.");
    if (!win && (decisions.includes("W") || decisions.includes("S"))) bad("lines", "No win or save in a loss.");
    const allowed = g.lines.reduce((s, l) => s + (l.runsAllowed ?? 0), 0);
    if (allowed > g.runsAgainst) bad("lines", "Your pitchers allowed more runs than the opponent scored.");
    const starters = g.lines.filter((l) => l.pitchingStart).length;
    if (starters > 1) bad("lines", "Only one starting pitcher per game.");
  });
export type GameInput = z.input<typeof GameInputSchema>;
export type GameData = z.output<typeof GameInputSchema>;

// ---------------------------------------------------------------------------
// Roster moves and transactions

export const MOVE_KINDS = ["CALL_UP", "OPTION", "RELEASE", "RETIREMENT"] as const;
export type MoveKind = (typeof MOVE_KINDS)[number];

export const MoveInputSchema = z.object({
  playerId: text(40),
  kind: z.enum(MOVE_KINDS),
  date: isoDate.nullable().optional(),
  note: optText(500),
});
export type MoveInput = z.input<typeof MoveInputSchema>;

export const ContractInputSchema = z.object({
  playerId: text(40),
  date: isoDate.nullable().optional(),
  years: optInt(1, 15),
  /** Thousands of dollars per year. */
  salary: optInt(0, 1_000_000),
  note: optText(500),
});
export type ContractInput = z.input<typeof ContractInputSchema>;

/** A player who joins in a trade or a signing without being on file yet. */
export const NewPlayerSchema = PlayerInputSchema;

export const SigningInputSchema = z
  .object({
    date: isoDate.nullable().optional(),
    /** An existing player (a free agent or a player on another club's file)... */
    playerId: z.string().trim().max(40).nullable().optional(),
    /** ...or a new one. */
    newPlayer: NewPlayerSchema.nullable().optional(),
    years: optInt(1, 15),
    salary: optInt(0, 1_000_000),
    note: optText(500),
  })
  .refine((v) => Boolean(v.playerId) !== Boolean(v.newPlayer), { message: "Choose a player on file or add a new one.", path: ["playerId"] });
export type SigningInput = z.input<typeof SigningInputSchema>;

const TradeIn = z.union([z.object({ playerId: text(40) }), z.object({ newPlayer: NewPlayerSchema })]);
const TradeOut = z.union([z.object({ playerId: text(40) }), z.object({ label: text(80), isProspect: z.boolean().default(true) })]);

export const TradeInputSchema = z
  .object({
    date: isoDate.nullable().optional(),
    counterpartyTeamId: text(40),
    acquired: z.array(TradeIn).max(10).default([]),
    sent: z.array(TradeOut).max(10).default([]),
    notes: optText(1000),
  })
  .refine((v) => v.acquired.length + v.sent.length > 0, { message: "A trade needs at least one player coming or going.", path: ["acquired"] });
export type TradeInput = z.input<typeof TradeInputSchema>;

// ---------------------------------------------------------------------------
// Injuries

export const InjuryInputSchema = z.object({
  playerId: text(40),
  date: isoDate.nullable().optional(),
  description: text(120),
  severity: oneOf(INJURY_SEVERITIES),
  expectedDays: optInt(1, 400),
  expectedReturnDate: isoDate.nullable().optional(),
  gameId: z.string().trim().max(40).nullable().optional(),
  notes: optText(500),
});
export type InjuryInput = z.input<typeof InjuryInputSchema>;

export const InjuryUpdateSchema = z.object({
  /** UPDATE: news (a setback, a new timeline). CORRECT: fix what was entered (coverage is corrected, not added to). */
  mode: z.enum(["UPDATE", "CORRECT"]),
  date: isoDate.nullable().optional(),
  description: z.string().trim().min(1).max(120).optional(),
  severity: oneOf(INJURY_SEVERITIES).optional(),
  expectedReturnDate: isoDate.nullable().optional(),
  setback: z.boolean().default(false),
  note: optText(500),
});
export type InjuryUpdate = z.input<typeof InjuryUpdateSchema>;

// ---------------------------------------------------------------------------
// Storylines, custom events, calendar

export const CustomStorylineSchema = z.object({
  title: text(120),
  description: text(1000),
  importance: int(1, 5).default(2),
  playerIds: z.array(z.string().max(40)).max(10).default([]),
  teamIds: z.array(z.string().max(40)).max(5).default([]),
  possibleDevelopments: z.array(z.string().trim().min(1).max(160)).max(6).default([]),
  resolutionConditions: optText(300),
});
export type CustomStorylineInput = z.input<typeof CustomStorylineSchema>;

export const StorylineNoteSchema = z.object({
  title: text(120),
  body: text(1000),
  importance: optInt(1, 5),
  /** Also publish it as a news item (importance 3+). */
  publish: z.boolean().default(false),
  date: isoDate.nullable().optional(),
});
export type StorylineNoteInput = z.input<typeof StorylineNoteSchema>;

export const CustomEventSchema = z.object({
  date: isoDate.nullable().optional(),
  title: text(120),
  description: text(1000),
  importance: int(1, 5).default(2),
  playerIds: z.array(z.string().max(40)).max(10).default([]),
  storylineId: z.string().max(40).nullable().optional(),
});
export type CustomEventInput = z.input<typeof CustomEventSchema>;

export const CALENDAR_MARKS = ["CLINCHED_PLAYOFFS", "CLINCHED_DIVISION", "CLINCHED_BYE", "ELIMINATED", "ALL_STAR_BREAK", "NOTE"] as const;
export const CalendarMarkSchema = z.object({
  date: isoDate.nullable().optional(),
  type: z.enum(CALENDAR_MARKS),
  title: optText(120),
  description: optText(500),
});
export type CalendarMarkInput = z.input<typeof CalendarMarkSchema>;

export const ScheduleEntrySchema = z
  .object({
    date: isoDate,
    seq: int(1, 3).default(1),
    opponentId: text(40),
    isHome: z.boolean(),
    gameType: oneOf(GAME_TYPES).default("REGULAR"),
    postseasonRound: oneOf(POSTSEASON_ROUNDS).nullable().optional(),
    seriesGameNumber: optInt(1, 7),
    seriesLength: optInt(1, 7),
  })
  .superRefine((g, ctx) => {
    if (g.gameType === "POSTSEASON" && !g.postseasonRound) ctx.addIssue({ code: "custom", path: ["postseasonRound"], message: "Pick the postseason round." });
    if (g.gameType === "REGULAR" && (g.postseasonRound || g.seriesGameNumber || g.seriesLength)) ctx.addIssue({ code: "custom", path: ["postseasonRound"], message: "Series details are for postseason games." });
    if (g.seriesGameNumber != null && g.seriesLength != null && g.seriesGameNumber > g.seriesLength) ctx.addIssue({ code: "custom", path: ["seriesGameNumber"], message: "The game number is past the series length." });
  });
export type ScheduleEntryInput = z.input<typeof ScheduleEntrySchema>;
export type ScheduleEntry = z.output<typeof ScheduleEntrySchema>;
export const ScheduleInputSchema = z.object({ games: z.array(ScheduleEntrySchema).min(1).max(200) });
export type ScheduleInput = z.input<typeof ScheduleInputSchema>;

/** Moving the universe clock. */
export const AdvanceInputSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("DAYS"), days: int(1, 60).default(1) }),
  z.object({ mode: z.literal("NEXT_GAME") }),
  z.object({ mode: z.literal("NEXT_SERIES") }),
  z.object({ mode: z.literal("DATE"), date: isoDate }),
]);
export type AdvanceInput = z.input<typeof AdvanceInputSchema>;

export const ProfileInputSchema = z.object({
  saveName: text(60),
  managerName: text(60),
  managerPersonality: oneOf(MANAGER_PERSONALITIES),
  designation: oneOf(DESIGNATIONS),
  ownerExpectation: oneOf(OWNER_EXPECTATIONS),
  narrativeDifficulty: oneOf(NARRATIVE_DIFFICULTIES),
  ownerName: text(60),
  ownerStyle: oneOf(OWNER_STYLES),
  gmName: text(60),
  budgetLevel: oneOf(BUDGET_LEVELS),
  payrollNote: optText(200),
  lastChampionshipYear: optInt(1876, 2200),
  lastPlayoffYear: optInt(1876, 2200),
});
export type ProfileInput = z.input<typeof ProfileInputSchema>;

const thresholdList = (max: number) =>
  z
    .array(int(2, max))
    .min(1)
    .max(8)
    .transform((v) => Array.from(new Set(v)).sort((a, b) => a - b));

export const ThresholdInputSchema = z.object({
  winStreakThresholds: thresholdList(30).optional(),
  loseStreakThresholds: thresholdList(30).optional(),
  hittingStreakThresholds: thresholdList(60).optional(),
});
export type ThresholdInput = z.input<typeof ThresholdInputSchema>;

const MILESTONE_STATS = ["HR", "H", "RBI", "SB", "K", "W", "SV"] as const;
const milestoneList = z
  .array(int(1, 10_000))
  .max(12)
  .transform((v) => Array.from(new Set(v)).sort((a, b) => a - b));
const milestoneSet = z.partialRecord(z.enum(MILESTONE_STATS), milestoneList.nullable());

/**
 * Milestone overrides: a list replaces the default list for that stat; null
 * (or an empty list) puts the default back.
 */
export const MilestoneInputSchema = z.object({ career: milestoneSet.optional(), season: milestoneSet.optional() });
export type MilestoneInput = z.input<typeof MilestoneInputSchema>;

/** Restarting the active season: the clock goes back to this date (default: where tracking began). */
export const RestartSeasonSchema = z.object({ date: isoDate.nullable().optional(), confirm: z.literal("RESTART") });
export type RestartSeasonInput = z.input<typeof RestartSeasonSchema>;

/**
 * A press answer: one of the prepared answers, or the manager's own words.
 * Own words are stored and quoted exactly as typed (only the surrounding
 * whitespace is trimmed).
 */
export const PressAnswerSchema = z.union([
  z.object({ optionId: z.string().min(1).max(4) }),
  z.object({ text: z.string().trim().min(2, "Type an answer, or pick one of the prepared answers.").max(1200, "Keep it under 1,200 characters.") }),
]);
export type PressAnswerInput = z.input<typeof PressAnswerSchema>;

/**
 * A reply in a clubhouse conversation: one of the prepared replies, or the
 * manager's own words (kept verbatim; only surrounding whitespace is trimmed).
 */
export const ConversationReplyInputSchema = z.union([
  z.object({ optionId: z.string().min(1).max(4) }),
  z.object({ text: z.string().trim().min(2, "Type a reply, or pick one of the prepared replies.").max(800, "Keep it under 800 characters.") }),
]);
export type ConversationReplyInput = z.input<typeof ConversationReplyInputSchema>;

/** Starting a conversation with a player (checking in, praise, playing time, a slump, a teammate conflict). */
export const ConversationStartSchema = z.object({
  type: z.enum(["CHECK_IN", "PRAISE", "PLAYING_TIME", "SLUMP", "TEAMMATE_CONFLICT"], { message: "Pick what the conversation is about." }),
  playerId: z.string().min(1, "Pick a player."),
  subjectPlayerId: z.string().min(1).nullable().optional(),
});
export type ConversationStartInput = z.input<typeof ConversationStartSchema>;

/**
 * A reply in a front office meeting: one of the prepared replies, or the
 * manager's own words (kept verbatim; only surrounding whitespace is trimmed).
 */
export const MeetingReplyInputSchema = z.union([
  z.object({ optionId: z.string().min(1).max(4) }),
  z.object({ text: z.string().trim().min(2, "Type a reply, or pick one of the prepared replies.").max(800, "Keep it under 800 characters.") }),
]);
export type MeetingReplyInput = z.input<typeof MeetingReplyInputSchema>;

/** Asking for a meeting with the owner (the state of the team, payroll) or the GM (the deadline, an extension, the club's direction). */
export const MeetingStartSchema = z.object({
  type: z.enum(["STATE_OF_TEAM", "BUDGET", "DEADLINE_PLAN", "EXTENSION", "DIRECTION"], { message: "Pick what the meeting is about." }),
  subjectPlayerId: z.string().min(1).nullable().optional(),
});
export type MeetingStartInput = z.input<typeof MeetingStartSchema>;

/** Settling a promise by hand (the logged data can't always judge it). Null clears your verdict. */
export const PromiseSettleSchema = z.object({
  resolution: z.enum(["KEPT", "BROKEN"]).nullable(),
});
export type PromiseSettleInput = z.input<typeof PromiseSettleSchema>;
