/**
 * What the interactive engines (press conferences, clubhouse conversations,
 * front office meetings, the daily cycle) see of the universe on a given day.
 * Built on the server from stored facts; the engines themselves are pure.
 *
 * Everything in here is either logged by the user (games, moves, injuries),
 * derived from that (events, storylines, metrics), or part of the fictional
 * world created at setup (journalists, personalities). The engines may only
 * phrase questions and options around these facts; they never add a result,
 * a statistic, an injury or a transaction.
 */
import type { Designation } from "@/lib/domain/enums";
import type { PlayerInfo, TeamInfo } from "@/lib/engine/events/types";
import type { ArcEvent } from "@/lib/engine/storylines/types";
import type { GameRecord } from "@/lib/stats/types";

export interface JournalistLite {
  id: string;
  name: string;
  role: string;
  personality: string;
  outletName: string;
  outletFocus: string;
  credibility: number;
}

export interface ArcLite {
  arcKey: string;
  type: string;
  title: string;
  status: string;
  importance: number;
  playerIds: string[];
  /** Grew out of something private (a clubhouse promise): reporters don't know about it. */
  private: boolean;
}

export interface InjuryLite {
  id: string;
  playerId: string;
  severity: string;
  description: string;
  date: string;
  expectedReturnDate: string | null;
}

export interface RumorLite {
  id: string;
  playerId: string | null;
  subjectLabel: string;
  direction: string;
  /** What a TARGET rumor says the club wants (see RUMOR_NEEDS); null for SHOPPING rumors. */
  need: string | null;
  credibility: number;
  status: string;
  date: string;
  lastUpdate: string;
  linkedTeamIds: string[];
  journalistId: string | null;
}

/** A public statement reporters can challenge: the words, and what happened since. */
export interface ContradictionLite {
  memoryId: string;
  statementId: string | null;
  /** When the statement was made. */
  date: string;
  /** When what happened since contradicted it. */
  contradictedOn: string;
  quote: string;
  action: string;
  subjectPlayerId: string | null;
}

export interface PlayerMood {
  morale: number;
  trust: number;
  confidence: number;
}

export interface RelationshipLite {
  playerAId: string;
  playerBId: string;
  kind: string;
  value: number;
}

export interface InteractionWorld {
  seed: string;
  /** The universe clock. */
  date: string;
  seasonId: string;
  seasonYear: number;
  phase: string;
  startDate: string;
  tradeDeadline: string;
  regularSeasonEnd: string;
  seasonLength: number;
  managerName: string;
  managerPersonality: string;
  team: { id: string; name: string; short: string; abbr: string };
  designation: Designation;
  ownerExpectation: string;
  ownerName: string;
  ownerStyle: string;
  gmName: string;
  budgetLevel: string;
  /** Record entering tracking plus logged regular-season games. */
  record: { wins: number; losses: number; streak: number };
  /** The user's organization (major league roster, minors and injured list). */
  players: Map<string, PlayerInfo>;
  teams: Map<string, TeamInfo>;
  journalists: JournalistLite[];
  /** Logged games of the season, in order. */
  games: GameRecord[];
  /** Active events of the season, in order. */
  events: ArcEvent[];
  /** Open storylines (not dismissed). */
  arcs: ArcLite[];
  injuries: InjuryLite[];
  rumors: RumorLite[];
  /** Contradicted public statements reporters haven't asked about yet. */
  contradictions: ContradictionLite[];
  playerMood: Map<string, PlayerMood>;
  relationships: RelationshipLite[];
  org: { ownerConfidence: number; fanSentiment: number; mediaRelations: number; chemistry: number; pressure: number; reputation: number };
  hotSeatLevel: number;
  settings: {
    pressConferenceFrequency: number;
    personalityIntensity: number;
    mediaIntensity: number;
    randomEventFrequency: number;
    tradeRumorFrequency: number;
    pressExpiryDays: number;
  };
}

export function playerName(w: InteractionWorld, id: string | null | undefined): string {
  return (id && w.players.get(id)?.name) || "the player";
}

export function lastName(w: InteractionWorld, id: string | null | undefined): string {
  return (id && w.players.get(id)?.lastName) || "the player";
}

export function teamName(w: InteractionWorld, id: string | null | undefined): string {
  return (id && w.teams.get(id)?.name) || "the opponent";
}

export function recordText(w: InteractionWorld): string {
  return `${w.record.wins}-${w.record.losses}`;
}

/** On the active roster (not in the minors, not on the injured list, not gone). */
export function isActive(p: PlayerInfo | undefined): boolean {
  return Boolean(p && p.rosterStatus === "ACTIVE");
}

/** Journalists who ask tougher, more pointed questions. */
export const TOUGH_PERSONALITIES = new Set(["SKEPTIC", "PROVOCATEUR", "CONTRARIAN"]);
