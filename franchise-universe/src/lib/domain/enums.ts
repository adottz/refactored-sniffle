/**
 * Every fixed set of values used by the app, with display labels.
 * Database columns store these strings; inputs are validated against them.
 */

function labels<T extends string>(map: Record<T, string>) {
  return map;
}

export function keysOf<T extends string>(map: Record<T, string>): T[] {
  return Object.keys(map) as T[];
}

// ---------------------------------------------------------------------------
// Franchise identity
// ---------------------------------------------------------------------------

export const MANAGER_PERSONALITIES = labels({
  PLAYERS_MANAGER: "Players' manager",
  OLD_SCHOOL: "Old-school baseball lifer",
  ANALYTICAL: "Analytics-driven",
  FIERY: "Fiery competitor",
  STOIC: "Calm and stoic",
  MOTIVATOR: "Motivator",
});
export type ManagerPersonality = keyof typeof MANAGER_PERSONALITIES;

export const MANAGER_PERSONALITY_BLURBS: Record<ManagerPersonality, string> = {
  PLAYERS_MANAGER: "Protects the players in public. The clubhouse extends trust more readily; the media expects deflection.",
  OLD_SCHOOL: "Values grit and accountability. Veterans respond to it; reporters love the quotes.",
  ANALYTICAL: "Leans on data. The front office approves; old-school writers are skeptical.",
  FIERY: "Wears emotions openly. Fans love the passion, but every outburst becomes a headline.",
  STOIC: "Gives the press very little. Few controversies, few memorable soundbites.",
  MOTIVATOR: "Sells belief. Great when it works; a long skid makes the speeches sound hollow.",
};

export const DESIGNATIONS = labels({
  REBUILD: "Rebuild",
  DEVELOPING: "Developing / on the rise",
  CONTENDER: "Contender",
  WIN_NOW: "Win now",
});
export type Designation = keyof typeof DESIGNATIONS;

/** Win percentage the fanbase and media treat as "meeting expectations". */
export const DESIGNATION_EXPECTED_PCT: Record<Designation, number> = {
  REBUILD: 0.43,
  DEVELOPING: 0.475,
  CONTENDER: 0.55,
  WIN_NOW: 0.59,
};

export const OWNER_EXPECTATIONS = labels({
  PATIENT: "Patient: build it the right way",
  WINNING_RECORD: "Finish above .500",
  PLAYOFFS: "Make the playoffs",
  DIVISION_TITLE: "Win the division",
  CHAMPIONSHIP: "Championship or bust",
});
export type OwnerExpectation = keyof typeof OWNER_EXPECTATIONS;

export const OWNER_EXPECTED_PCT: Record<OwnerExpectation, number> = {
  PATIENT: 0.44,
  WINNING_RECORD: 0.51,
  PLAYOFFS: 0.545,
  DIVISION_TITLE: 0.57,
  CHAMPIONSHIP: 0.6,
};

export const NARRATIVE_DIFFICULTIES = labels({
  RELAXED: "Relaxed",
  STANDARD: "Standard",
  DEMANDING: "Demanding",
  RUTHLESS: "Ruthless",
});
export type NarrativeDifficulty = keyof typeof NARRATIVE_DIFFICULTIES;

export const DIFFICULTY_BLURBS: Record<NarrativeDifficulty, string> = {
  RELAXED: "Patient owner, forgiving fans, gentle press.",
  STANDARD: "A realistic big-league market.",
  DEMANDING: "High expectations. Slumps get noticed fast.",
  RUTHLESS: "A pressure-cooker market. Every loss is a referendum.",
};

/** Multiplier applied to negative reactions (fans, owner, press). */
export const DIFFICULTY_NEGATIVE_MULT: Record<NarrativeDifficulty, number> = {
  RELAXED: 0.65,
  STANDARD: 1,
  DEMANDING: 1.25,
  RUTHLESS: 1.55,
};

export const OWNER_STYLES = labels({
  PATIENT: "Patient",
  DEMANDING: "Demanding",
  MEDDLING: "Meddling",
  FRUGAL: "Frugal",
  WIN_AT_ALL_COSTS: "Win at all costs",
});
export type OwnerStyle = keyof typeof OWNER_STYLES;

export const BUDGET_LEVELS = labels({ LOW: "Low", MEDIUM: "Medium", HIGH: "High" });
export type BudgetLevel = keyof typeof BUDGET_LEVELS;

// ---------------------------------------------------------------------------
// Players
// ---------------------------------------------------------------------------

export const POSITIONS = labels({
  SP: "Starting pitcher",
  RP: "Relief pitcher",
  C: "Catcher",
  "1B": "First base",
  "2B": "Second base",
  "3B": "Third base",
  SS: "Shortstop",
  LF: "Left field",
  CF: "Center field",
  RF: "Right field",
  DH: "Designated hitter",
  IF: "Infield",
  OF: "Outfield",
  UT: "Utility",
});
export type Position = keyof typeof POSITIONS;

export function isPitcherPosition(position: string): boolean {
  return position === "SP" || position === "RP";
}

export const ROLES = labels({
  STARTER: "Everyday starter",
  PLATOON: "Platoon",
  BENCH: "Bench",
  ACE: "Ace",
  ROTATION: "Rotation starter",
  CLOSER: "Closer",
  SETUP: "Setup reliever",
  MIDDLE_RELIEF: "Middle relief",
  LONG_RELIEF: "Long relief / swingman",
  PROSPECT: "Prospect",
  DEPTH: "Organizational depth",
});
export type Role = keyof typeof ROLES;

/** Higher = bigger role. Used to tell promotions from demotions. */
export const ROLE_RANK: Record<Role, number> = {
  ACE: 6,
  STARTER: 5,
  CLOSER: 5,
  ROTATION: 4,
  SETUP: 4,
  PLATOON: 3,
  MIDDLE_RELIEF: 2,
  LONG_RELIEF: 2,
  BENCH: 1,
  PROSPECT: 0,
  DEPTH: 0,
};

export const HITTER_ROLES: Role[] = ["STARTER", "PLATOON", "BENCH", "PROSPECT", "DEPTH"];
export const PITCHER_ROLES: Role[] = ["ACE", "ROTATION", "CLOSER", "SETUP", "MIDDLE_RELIEF", "LONG_RELIEF", "PROSPECT", "DEPTH"];

export const ROSTER_STATUSES = labels({
  ACTIVE: "Active roster",
  INJURED: "Injured list",
  MINORS: "Minor leagues",
  FREE_AGENT: "Free agent",
  RETIRED: "Retired",
});
export type RosterStatus = keyof typeof ROSTER_STATUSES;

export const PERSONALITIES = labels({
  TEAM_LEADER: "Team leader",
  QUIET_PRO: "Quiet professional",
  COMPETITIVE_STAR: "Competitive superstar",
  VETERAN_MENTOR: "Veteran mentor",
  YOUNG_AMBITIOUS: "Young and ambitious",
  EGO_STAR: "Ego-driven star",
  MEDIA_DARLING: "Media-friendly",
  RESERVED: "Reserved",
  EMOTIONAL: "Emotional competitor",
  CLUBHOUSE_CLOWN: "Clubhouse character",
});
export type Personality = keyof typeof PERSONALITIES;

export const PERSONALITY_BLURBS: Record<Personality, string> = {
  TEAM_LEADER: "Sets the tone in the clubhouse. Responds to honesty; resents being undermined in public.",
  QUIET_PRO: "Does the job and rarely complains. Takes a lot to rattle, and a lot to win back.",
  COMPETITIVE_STAR: "Wants the ball in big moments. Frustrated by losing more than by anything said in the papers.",
  VETERAN_MENTOR: "Looks after the young players. Values respect and a clear explanation.",
  YOUNG_AMBITIOUS: "Hungry for opportunity. Thrives when challenged, sulks when overlooked.",
  EGO_STAR: "Cares about status and role. Promises land well, criticism lands badly.",
  MEDIA_DARLING: "Loves the spotlight and talks to reporters. Can say too much.",
  RESERVED: "Keeps to self. Public praise is embarrassing; private support matters.",
  EMOTIONAL: "Plays on the edge. Big swings in mood with results.",
  CLUBHOUSE_CLOWN: "Keeps things loose. Helps chemistry, sometimes misreads the room.",
};

export const BATS = labels({ R: "Right", L: "Left", S: "Switch" });
export const THROWS = labels({ R: "Right", L: "Left" });

/** Quick tags the user can attach to a player in a game. */
export const PLAYER_TAGS = labels({
  HOT: "On fire",
  SLUMP: "Slumping",
  CLUTCH: "Clutch hit",
  GAME_WINNING_HIT: "Game-winning hit",
  WALK_OFF_HIT: "Walk-off hit",
  GRAND_SLAM: "Grand slam",
  CYCLE: "Hit for the cycle",
  GREAT_DEFENSE: "Highlight defense",
  COSTLY_ERROR: "Costly error",
  DOMINANT: "Dominant on the mound",
  ROUGH_OUTING: "Rough outing",
  EJECTED: "Ejected",
  DEBUT: "MLB debut",
});
export type PlayerTag = keyof typeof PLAYER_TAGS;

/** Game-level moments the user can tick on the post-game screen. */
export const MOMENTS = labels({
  NO_HIT_BID_LATE: "No-hit bid into the 7th or later",
  BENCHES_CLEARED: "Benches cleared",
  MANAGER_EJECTED: "Manager ejected",
  RAIN_DELAY: "Long rain delay",
  POSITION_PLAYER_PITCHED: "Position player pitched",
  BULLPEN_GAME: "Bullpen game",
  RIVALRY_HEAT: "Heated rivalry moment",
  SELLOUT_CROWD: "Sellout crowd",
});
export type Moment = keyof typeof MOMENTS;

// ---------------------------------------------------------------------------
// Games and seasons
// ---------------------------------------------------------------------------

export const GAME_TYPES = labels({ REGULAR: "Regular season", POSTSEASON: "Postseason" });
export type GameType = keyof typeof GAME_TYPES;

export const POSTSEASON_ROUNDS = labels({
  WILD_CARD: "Wild Card Series",
  DIVISION_SERIES: "Division Series",
  LCS: "League Championship Series",
  WORLD_SERIES: "World Series",
});
export type PostseasonRound = keyof typeof POSTSEASON_ROUNDS;

export const POSTSEASON_ROUND_ORDER: PostseasonRound[] = ["WILD_CARD", "DIVISION_SERIES", "LCS", "WORLD_SERIES"];
export const POSTSEASON_DEFAULT_LENGTH: Record<PostseasonRound, number> = {
  WILD_CARD: 3,
  DIVISION_SERIES: 5,
  LCS: 7,
  WORLD_SERIES: 7,
};

export const POSTSEASON_RESULTS = labels({
  MISSED: "Missed the playoffs",
  WILD_CARD: "Lost in the Wild Card Series",
  DIVISION_SERIES: "Lost in the Division Series",
  LCS: "Lost in the LCS",
  WORLD_SERIES: "Lost the World Series",
  CHAMPION: "World Series champions",
});
export type PostseasonResult = keyof typeof POSTSEASON_RESULTS;

export const SEASON_PHASES = labels({
  PRESEASON: "Spring training",
  REGULAR_SEASON: "Regular season",
  POSTSEASON: "Postseason",
  OFFSEASON: "Offseason",
});
export type SeasonPhase = keyof typeof SEASON_PHASES;

export const SEASON_LENGTHS = [162, 81, 52] as const;

export const STAT_TRACKING = labels({
  NOTABLE: "Notable performances only",
  COMPLETE: "Complete box scores every game",
});
export type StatTracking = keyof typeof STAT_TRACKING;

export const BACKGROUND_LEAGUE = labels({
  OFF: "Off: other teams only from what I enter",
  SIMULATED: "Simulated (clearly labeled)",
});
export type BackgroundLeague = keyof typeof BACKGROUND_LEAGUE;

export const CALENDAR_EVENT_TYPES = labels({
  CUSTOM: "Custom event",
  CLINCHED_PLAYOFFS: "Clinched a playoff spot",
  CLINCHED_DIVISION: "Clinched the division",
  CLINCHED_BYE: "Clinched a first-round bye",
  ELIMINATED: "Eliminated from contention",
  ALL_STAR_BREAK: "All-Star break",
  NOTE: "Note",
});
export type CalendarEventType = keyof typeof CALENDAR_EVENT_TYPES;

// ---------------------------------------------------------------------------
// Narrative
// ---------------------------------------------------------------------------

export const STORYLINE_STATUSES = labels({
  DEVELOPING: "Developing",
  ACTIVE: "Active",
  ESCALATING: "Escalating",
  RESOLVED: "Resolved",
  DORMANT: "Dormant",
  ARCHIVED: "Archived",
});
export type StorylineStatus = keyof typeof STORYLINE_STATUSES;
export const OPEN_STORYLINE_STATUSES: StorylineStatus[] = ["DEVELOPING", "ACTIVE", "ESCALATING", "DORMANT"];

export const IMPORTANCE_LABELS: Record<number, string> = {
  1: "Minor",
  2: "Notable",
  3: "Major",
  4: "Headline",
  5: "Franchise-defining",
};

export const ARTICLE_TYPES = labels({
  BREAKING: "Breaking news",
  RECAP: "Game recap",
  ANALYSIS: "Analysis",
  FEATURE: "Feature",
  OPINION: "Opinion",
  RUMOR: "Trade rumor",
  POWER_RANKINGS: "Power rankings",
  WEEKLY: "Weekly report",
  INTERVIEW: "Interview",
  PRESS: "Press conference",
  INJURY: "Injury update",
  CONTRACT: "Contract talk",
  HISTORY: "Historical perspective",
  PLAYOFF_RACE: "Playoff race",
  TRADE: "Trade coverage",
  LEAGUE: "Around the league",
  PREVIEW: "Preview",
  SEASON_REVIEW: "Season retrospective",
  AWARDS: "Awards",
  CORRECTION: "Correction",
});
export type ArticleType = keyof typeof ARTICLE_TYPES;

/** Where a fact came from. Shown as a badge wherever the distinction matters. */
export const DATA_BASIS = labels({
  VERIFIED: "Entered by you",
  DERIVED: "Calculated from your logged games",
  NARRATIVE: "Fiction in your universe",
  SIMULATED: "Simulated background league",
});
export type DataBasis = keyof typeof DATA_BASIS;

export const ORG_METRICS = labels({
  FAN_SENTIMENT: "Fan sentiment",
  OWNER_CONFIDENCE: "Owner confidence",
  MANAGER_REPUTATION: "Manager reputation",
  MEDIA_RELATIONS: "Media relations",
  PUBLIC_PRESSURE: "Public pressure",
  CLUBHOUSE_CHEMISTRY: "Clubhouse chemistry",
});
export type OrgMetric = keyof typeof ORG_METRICS;

export const PLAYER_METRICS = labels({
  PLAYER_MORALE: "Morale",
  PLAYER_TRUST: "Trust in you",
  PLAYER_CONFIDENCE: "Confidence",
  PLAYER_FAN_APPROVAL: "Fan approval",
});
export type PlayerMetric = keyof typeof PLAYER_METRICS;

export type MetricKey = OrgMetric | PlayerMetric | "RELATIONSHIP" | "RIVALRY";

export const ACCOLADE_TYPES = labels({
  MVP: "MVP",
  CY_YOUNG: "Cy Young",
  ROOKIE_OF_THE_YEAR: "Rookie of the Year",
  GOLD_GLOVE: "Gold Glove",
  SILVER_SLUGGER: "Silver Slugger",
  ALL_STAR: "All-Star",
  COMEBACK_PLAYER: "Comeback Player of the Year",
  RELIEVER_OF_THE_YEAR: "Reliever of the Year",
  MANAGER_OF_THE_YEAR: "Manager of the Year",
  WORLD_SERIES_MVP: "World Series MVP",
  LCS_MVP: "LCS MVP",
  HALL_OF_FAME: "Hall of Fame",
  OTHER: "Other honor",
});
export type AccoladeType = keyof typeof ACCOLADE_TYPES;

export const ACCOLADE_RESULTS = labels({ WON: "Won", FINALIST: "Finalist", SELECTED: "Selected" });

export const RECORD_CATEGORIES = labels({
  LONGEST_WIN_STREAK: "Longest winning streak",
  LONGEST_LOSING_STREAK: "Longest losing streak",
  MOST_WINS_SEASON: "Most wins in a season",
  MOST_HR_SEASON: "Most home runs in a season (player)",
  MOST_HITS_SEASON: "Most hits in a season (player)",
  MOST_RBI_SEASON: "Most RBI in a season (player)",
  MOST_STRIKEOUTS_SEASON: "Most strikeouts in a season (pitcher)",
  MOST_WINS_PITCHER_SEASON: "Most wins in a season (pitcher)",
  MOST_SAVES_SEASON: "Most saves in a season",
  CAREER_HR: "Career home runs (franchise)",
  CAREER_HITS: "Career hits (franchise)",
  LONGEST_HITTING_STREAK: "Longest hitting streak",
});
export type RecordCategory = keyof typeof RECORD_CATEGORIES;

export const INJURY_SEVERITIES = labels({
  DAY_TO_DAY: "Day-to-day",
  IL_10: "10-day IL",
  IL_15: "15-day IL",
  IL_60: "60-day IL",
  SEASON_ENDING: "Out for the season",
});
export type InjurySeverity = keyof typeof INJURY_SEVERITIES;

export const INJURY_DEFAULT_DAYS: Record<InjurySeverity, number> = {
  DAY_TO_DAY: 3,
  IL_10: 10,
  IL_15: 15,
  IL_60: 60,
  SEASON_ENDING: 180,
};

/** How a severity reads in a sentence: "is on the 15-day injured list", "is day-to-day". */
const INJURY_PHRASES: Record<InjurySeverity, string> = {
  DAY_TO_DAY: "day-to-day",
  IL_10: "on the 10-day injured list",
  IL_15: "on the 15-day injured list",
  IL_60: "on the 60-day injured list",
  SEASON_ENDING: "out for the season",
};

export function severityPhrase(sev: string): string {
  return INJURY_PHRASES[sev as InjurySeverity] ?? "on the injured list";
}

export const TRANSACTION_TYPES = labels({
  TRADE: "Trade",
  SIGNING: "Free-agent signing",
  EXTENSION: "Contract extension",
  RELEASE: "Release",
  CALL_UP: "Call-up",
  OPTION: "Sent to the minors",
  RETIREMENT: "Retirement",
});
export type TransactionType = keyof typeof TRANSACTION_TYPES;

export const RUMOR_STATUSES = labels({
  RUMOR: "Rumor",
  HEATING_UP: "Heating up",
  COOLING: "Cooling off",
  DEAD: "Dead",
  COMPLETED: "Deal completed",
  STAYED: "Stayed put",
});
export type RumorStatus = keyof typeof RUMOR_STATUSES;

export const SOCIAL_ARCHETYPES = labels({
  DIEHARD: "Die-hard",
  CASUAL: "Casual fan",
  ANGRY: "Angry fan",
  OPTIMIST: "Optimist",
  PESSIMIST: "Pessimist",
  ANALYST: "Stats analyst",
  RIVAL: "Rival fan",
  OVERREACTOR: "Overreactor",
  HISTORIAN: "Team historian",
  JOURNALIST: "Media",
  PLAYER: "Player",
  TEAM: "Official",
});
export type SocialArchetype = keyof typeof SOCIAL_ARCHETYPES;
