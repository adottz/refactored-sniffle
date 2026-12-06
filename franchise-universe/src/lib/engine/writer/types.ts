import type { Designation } from "@/lib/domain/enums";
import type { PlayerInfo, StandingRow, TeamInfo } from "@/lib/engine/events/types";
import type { ArcEvent, ArcRecord, TeamName } from "@/lib/engine/storylines/types";
import type { GameRecord } from "@/lib/stats/types";

export interface OutletInfo {
  id: string;
  key: string;
  name: string;
  scope: string;
  focus: string;
  credibility: number;
}

export interface JournalistInfo {
  id: string;
  outletId: string;
  name: string;
  role: string;
  personality: string;
  voice: string[];
  stance: number;
}

/** Something the manager actually said in a press conference (verbatim user input). */
export interface StatementInfo {
  id: string;
  date: string;
  topic: string;
  question: string;
  text: string;
  tone: string;
  subjectPlayerId: string | null;
}

export interface RecordPoint {
  wins: number;
  losses: number;
  streak: number;
}

export interface WriterWorld {
  seed: string;
  managerName: string;
  managerPersonality: string;
  designation: Designation;
  team: TeamName;
  userTeam: TeamInfo;
  seasonYear: number;
  seasonLength: number;
  statTracking: "NOTABLE" | "COMPLETE";
  players: Map<string, PlayerInfo>;
  teams: Map<string, TeamInfo>;
  games: Map<string, GameRecord>;
  /** Regular-season record (with the entered starting record) after each logged game. */
  recordAfter: Map<string, RecordPoint>;
  outlets: OutletInfo[];
  journalists: JournalistInfo[];
  arcs: Map<string, ArcRecord>;
  eventArcs: Map<string, string[]>;
  statements: StatementInfo[];
  recentTemplateKeys: string[];
  /** Authors of the most recent articles, newest first (spreads bylines around). */
  recentAuthors: string[];
  mediaIntensity: number;
  standingsAsOf?: (date: string) => StandingRow[] | null;
}

export interface ArticleDraft {
  dedupeKey: string;
  date: string;
  type: string;
  headline: string;
  subheadline: string | null;
  body: string;
  isBreaking: boolean;
  importance: number;
  outletId: string | null;
  authorId: string | null;
  eventId: string | null;
  storylineKey: string | null;
  gameId: string | null;
  templateKey: string;
  playerIds: string[];
  contentBasis: "NARRATIVE" | "SIMULATED";
  basisNotes: string[];
  /** The facts the article was written from (the AI rewrite may use nothing else). */
  facts: Record<string, unknown>;
  /**
   * Hash of the core facts (game, record). A refreshed piece with the same
   * core but new context is updated in place instead of being superseded.
   */
  coreKey?: string | null;
}

export type { ArcEvent };
