/**
 * Storyline (arc) engine types.
 *
 * Arcs are a pure function of the ordered event history: every pipeline run
 * replays all active events of the season and the result is diffed against
 * what's stored. That makes arcs consistent by construction (a corrected game
 * can't leave a contradictory development behind) and keeps user choices
 * (pin, follow, dismiss, resolve) because arc keys are stable.
 */
import type { Designation } from "@/lib/domain/enums";
import type { Facts, PlayerInfo, TeamInfo } from "@/lib/engine/events/types";

export interface ArcEvent {
  id: string;
  type: string;
  dedupeKey: string;
  factsHash: string;
  date: string;
  gameId: string | null;
  significance: number;
  facts: Facts;
  display: Record<string, unknown>;
  playerIds: string[];
  teamIds: string[];
  /** DETECTED | ACTION | SYSTEM */
  origin: string;
  /** Tie-breaker within a date (creation time in ms). */
  order: number;
}

export interface TeamName {
  id: string;
  name: string;
  short: string;
  abbr: string;
  city: string;
}

export interface ArcContext {
  seasonId: string;
  seasonYear: number;
  seasonLength: number;
  userTeamId: string;
  team: TeamName;
  managerName: string;
  designation: Designation;
  players: Map<string, PlayerInfo>;
  teams: Map<string, TeamInfo>;
  /** The universe clock: dormancy is evaluated up to this date. */
  asOfDate: string;
  /** Set when the season is over: open arcs are closed out on this date. */
  seasonEndDate: string | null;
  /** Final regular-season record, when the season is over. */
  finalRecord?: { wins: number; losses: number } | null;
  /** Arcs the user resolved by hand, with the date. */
  overrides: Map<string, { status: string; date: string }>;
  /** Position of each game in the season, for ordering events within a day. */
  gameOrder: Map<string, number>;
  /**
   * Regular-season results against each opponent, in game order. Rivalry
   * arcs count the season series from these, so a single game against the
   * rival (no series event) still counts.
   */
  results: Array<{ gameId: string; date: string; opponentId: string; won: boolean }>;
}

export type DevKind = "OPENED" | "UPDATE" | "ESCALATED" | "TURN" | "RESOLVED" | "DORMANT" | "USER_NOTE" | "CORRECTION" | "DECISION";

export interface DevRecord {
  dedupeKey: string;
  eventId: string | null;
  date: string;
  kind: DevKind;
  title: string;
  body: string;
  statusAfter: string;
  importanceAfter: number;
  directionAfter: string;
  /**
   * Came from something private (a clubhouse conversation, a promise made
   * behind closed doors). Kept for the user; nothing published sees it.
   */
  private?: boolean;
}

export interface ArcRecord {
  arcKey: string;
  type: string;
  title: string;
  description: string;
  importance: number;
  status: string;
  direction: string;
  possibleDevelopments: string[];
  resolutionConditions: string;
  createdDate: string;
  lastDevelopmentDate: string;
  resolvedDate: string | null;
  state: Record<string, unknown>;
  playerIds: string[];
  teamIds: string[];
  developments: DevRecord[];
  /** Days without a development before the arc goes dormant (null: never). */
  dormantDays: number | null;
  /** Days dormant before the arc is closed as faded (null: stays dormant). */
  fadeDays: number | null;
  /** Season-scoped arcs are closed when the season ends. */
  seasonScoped: boolean;
}

export interface ReplayResult {
  arcs: ArcRecord[];
  /** Event id -> arc keys it touched (opened or developed). */
  eventArcs: Map<string, string[]>;
}

export const OPEN_STATUSES = new Set(["DEVELOPING", "ACTIVE", "ESCALATING", "DORMANT"]);

/**
 * Storylines that grew out of something private (a promise made in a
 * clubhouse conversation, friction after a talk that went badly). They are
 * the user's to follow, but reporters and fans don't know about them, so
 * nothing published mentions them.
 */
export function isPrivateArc(arc: { state?: Record<string, unknown> | null }): boolean {
  return arc.state?.private === true;
}

/**
 * Events only the user and the people in the room know about: clubhouse
 * conversations, promises made in them and how those turned out.
 */
export function isPrivateEvent(e: { display: Record<string, unknown> }): boolean {
  return e.display.private === true;
}

/**
 * An arc as reporters and fans can see it: null for a private arc, and
 * without the private notes for a public one. Private notes never change a
 * public arc's status, importance or direction (the arc book makes sure of
 * that), so only the timeline needs filtering.
 */
export function publicArcView(arc: ArcRecord): ArcRecord | null {
  if (isPrivateArc(arc)) return null;
  if (!arc.developments.some((d) => d.private)) return arc;
  const developments = arc.developments.filter((d) => !d.private);
  return { ...arc, developments, lastDevelopmentDate: developments[developments.length - 1]?.date ?? arc.createdDate };
}
