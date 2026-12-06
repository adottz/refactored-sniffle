/**
 * Event detection types.
 *
 * Detectors are pure functions from the season's logged facts to a list of
 * events. Each event carries:
 *  - a dedupe key that identifies the event (the same streak reaching the same
 *    length always has the same key),
 *  - `facts`: ids and numbers the event was built from. Their hash decides
 *    whether an existing event is still accurate after a correction.
 *  - `display`: names and labels for writing; not hashed, so renaming a player
 *    doesn't invalidate history.
 */
import type { DataBasis, Designation } from "@/lib/domain/enums";
import type { GameRecord, PriorRecord } from "@/lib/stats/types";
import type { MilestoneStat, SeasonBaseline, StatTrackingMode } from "@/lib/stats/players";
import { canonicalJson, stableHash } from "@/lib/util/rng";

export type Facts = Record<string, string | number | boolean | null | string[] | number[]>;

export interface DetectedEvent {
  type: string;
  dedupeKey: string;
  date: string;
  gameId: string | null;
  /** 0-100: how much this deserves attention, before user settings apply. */
  significance: number;
  dataBasis: DataBasis;
  facts: Facts;
  display: Record<string, unknown>;
  playerIds: string[];
  teamIds: string[];
}

export function factsHash(facts: Facts): string {
  return stableHash(canonicalJson(facts));
}

export interface PlayerInfo {
  id: string;
  firstName: string;
  lastName: string;
  name: string;
  position: string;
  role: string;
  rosterStatus: string;
  personality: string;
  isRookie: boolean;
  isProspect: boolean;
  age: number | null;
  overall: number | null;
  teamId: string | null;
  contractExpiresAfter: number | null;
  leadership: number;
}

export interface TeamInfo {
  id: string;
  name: string;
  city: string;
  abbr: string;
  league: string;
  division: string;
  isUser: boolean;
  rivalryIntensity: number;
}

export interface DetectionSettings {
  statTracking: StatTrackingMode;
  winStreakThresholds: number[];
  loseStreakThresholds: number[];
  hittingStreakThresholds: number[];
  careerMilestones: Partial<Record<MilestoneStat, number[]>>;
  seasonMilestones: Partial<Record<MilestoneStat, number[]>>;
  blowoutMargin: number;
  comebackThreshold: number;
}

/** A team's record as of a date, with where the number came from. */
export interface StandingRow {
  teamId: string;
  wins: number;
  losses: number;
  pct: number;
  /** CALCULATED (your games) | ENTERED | IMPORTED | RESULTS (from entered results) | SIMULATED */
  source: string;
}

export interface DetectionInput {
  seasonId: string;
  seasonYear: number;
  seasonLength: number;
  designation: Designation;
  userTeamId: string;
  /** All logged games of the season, any order. */
  games: GameRecord[];
  prior: PriorRecord;
  players: Map<string, PlayerInfo>;
  teams: Map<string, TeamInfo>;
  settings: DetectionSettings;
  seasonBaselines: Map<string, SeasonBaseline>;
  /**
   * Career totals entering this season, per player and stat. Missing = unknown,
   * and no career milestone is ever claimed for an unknown total.
   */
  careerEntering: Map<string, Partial<Record<MilestoneStat, number>>>;
  /**
   * Players whose entering career totals are only lower bounds (they include
   * seasons tracked in NOTABLE mode), so a milestone can be claimed as
   * "at least" but never as approaching.
   */
  careerLowerBound?: Set<string>;
  /** Known franchise records (user-entered or set in this universe). */
  franchiseRecords: { longestWinStreak: number | null; longestLosingStreak: number | null };
  /** Standings as of a date, when there is enough data; null otherwise. */
  standingsAsOf?: (date: string) => StandingRow[] | null;
}

export function teamLabel(input: DetectionInput, teamId: string) {
  const t = input.teams.get(teamId);
  return t
    ? { id: t.id, name: t.city ? `${t.city} ${t.name}` : t.name, short: t.name, abbr: t.abbr, city: t.city }
    : { id: teamId, name: "Unknown team", short: "Unknown", abbr: "???", city: "" };
}

export function playerLabel(input: DetectionInput, playerId: string) {
  const p = input.players.get(playerId);
  return p
    ? { id: p.id, name: p.name, lastName: p.lastName, position: p.position, role: p.role, isRookie: p.isRookie, isProspect: p.isProspect, age: p.age }
    : { id: playerId, name: "Unknown player", lastName: "Unknown", position: "", role: "", isRookie: false, isProspect: false, age: null };
}

/**
 * Turns a per-game boolean condition into episodes: maximal runs where the
 * condition holds. Returns [startIndex, endIndex] pairs.
 */
export function episodes(flags: readonly boolean[]): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  let start = -1;
  flags.forEach((f, i) => {
    if (f && start < 0) start = i;
    if (!f && start >= 0) {
      out.push([start, i - 1]);
      start = -1;
    }
  });
  if (start >= 0) out.push([start, flags.length - 1]);
  return out;
}

/**
 * Episodes with hysteresis: enter when `enter(i)` is true, stay until
 * `exit(i)` is true. Avoids a burst of events when a number hovers at a line.
 */
export function hysteresisEpisodes(count: number, enter: (i: number) => boolean, exit: (i: number) => boolean): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  let start = -1;
  for (let i = 0; i < count; i++) {
    if (start < 0) {
      if (enter(i)) start = i;
    } else if (exit(i)) {
      out.push([start, i - 1]);
      start = -1;
    }
  }
  if (start >= 0) out.push([start, count - 1]);
  return out;
}

export function scoreLabel(g: Pick<GameRecord, "runsFor" | "runsAgainst">): string {
  return `${g.runsFor}-${g.runsAgainst}`;
}

/** Final score with the winner first ("8-3"), and whether we won. */
export function finalScore(g: Pick<GameRecord, "runsFor" | "runsAgainst">) {
  const win = g.runsFor > g.runsAgainst;
  return { win, text: win ? `${g.runsFor}-${g.runsAgainst}` : `${g.runsAgainst}-${g.runsFor}` };
}
