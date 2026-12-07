/**
 * Prompts and output schemas for the optional AI storytelling layer. The
 * model only ever restyles or interprets; facts come from the inputs, and
 * every output is schema-validated and (where it contains prose) checked by
 * the fact guard before it is used.
 */
import { z } from "zod";

export const UNIVERSE_RULES = [
  "This is a fictional universe built around one user's MLB The Show franchise save. The app never has access to the save file; everything you know comes from what the user entered, which is in the input.",
  "Use only facts present in the input. Never add numbers, names, teams, places, dates, injuries, transactions, quotes or events that are not in the input.",
  "Never quote anyone unless the exact words appear in the input. Do not paraphrase quotes or attribute words to people (no 'said', 'told', 'added') unless the draft already does.",
  "Results and statistics for other teams are only what the input says. If the input labels something as simulated or a rumor, keep that label clear.",
  "Do not use gendered pronouns (he, she, his, her) for players, the manager or journalists; use names, roles or 'they'.",
].join("\n");

// ------------------------------------------------------------------ articles

export const ArticleRewriteSchema = z.object({
  headline: z.string().min(5).max(140),
  subheadline: z.string().max(200).nullable(),
  body: z.string().min(40).max(8000),
});
export type ArticleRewrite = z.infer<typeof ArticleRewriteSchema>;

export interface ArticleRewriteInput {
  type: string;
  outlet: { name: string; focus: string; tagline: string } | null;
  author: { name: string; role: string; personality: string; voice: string[] } | null;
  headline: string;
  subheadline: string | null;
  body: string;
  facts: unknown;
  basisNotes: string[];
}

export function articleSystemPrompt(): string {
  return [
    "You rewrite short sports articles for a fictional baseball media outlet so they read like a real journalist wrote them.",
    UNIVERSE_RULES,
    "Keep the meaning and every fact of the draft. Keep roughly the same length (within about 30 percent). Keep paragraphs separated by a blank line. Write in the journalist's voice and personality. Keep the article type (recap, opinion, analysis, feature...) recognizable.",
    "Write the headline in title case, like the draft, using only names and words found in the draft or the facts (a headline with other capitalized words is replaced by the draft's). Refer to people by the names the draft uses; never combine one person's first name with another person's last name.",
    "Return JSON with headline, subheadline (or null) and body.",
  ].join("\n\n");
}

export function articlePrompt(input: ArticleRewriteInput): string {
  return JSON.stringify(
    {
      task: "Rewrite this article in the journalist's voice without adding any fact.",
      articleType: input.type,
      outlet: input.outlet,
      journalist: input.author,
      sourceNotes: input.basisNotes,
      draft: { headline: input.headline, subheadline: input.subheadline, body: input.body },
      facts: input.facts,
    },
    null,
    2,
  );
}

// ------------------------------------------------------------------ press answers

export const PRESS_TONES = ["CONFIDENT", "ACCOUNTABLE", "DEFLECT", "DEFIANT", "HUMOROUS", "EMOTIONAL", "PRAISE", "CRITICAL", "HONEST", "CALM", "GUARANTEE", "EVASIVE"] as const;
export const PRESS_CLAIMS = [
  "ROLE_ASSURANCE",
  "MORE_PLAYING_TIME",
  "PUBLIC_PRAISE",
  "PUBLIC_CRITICISM",
  "GUARANTEE_WIN",
  "GUARANTEE_PLAYOFFS",
  "NO_CHANGES",
  "CHANGES_COMING",
  "BUY_AT_DEADLINE",
  "SELL_AT_DEADLINE",
  "STAND_PAT",
  "BLAME_SELF",
  "BLAME_PLAYERS",
  "BLAME_UMPIRES",
  "DISMISS_RUMOR",
  "CONFIRM_INTEREST",
  "INJURY_OPTIMISM",
] as const;

export const PressInterpretationSchema = z.object({
  tone: z.enum(PRESS_TONES),
  claims: z
    .array(
      z.object({
        claim: z.enum(PRESS_CLAIMS),
        /** Id of the player the claim is about, from the provided roster list, or null. */
        playerId: z.string().nullable(),
      }),
    )
    .max(4),
  /** Player ids mentioned, from the provided roster list. */
  mentions: z.array(z.string()).max(6),
  /** One short neutral sentence describing the answer (no quotes). */
  summary: z.string().max(200),
});
export type PressInterpretation = z.infer<typeof PressInterpretationSchema>;

export function pressSystemPrompt(): string {
  return [
    "You classify a baseball manager's answer at a press conference in a fictional universe.",
    UNIVERSE_RULES,
    "Pick the single best tone. List only claims the answer clearly makes (a promise of playing time, a guarantee, praise or blame, a statement about the trade deadline...). Use player ids only from the roster list provided; if the answer names nobody, use null. The summary must not quote the answer.",
  ].join("\n\n");
}

export function pressPrompt(input: { question: string; answer: string; topic: string; roster: Array<{ id: string; name: string; position: string }> }): string {
  return JSON.stringify({ task: "Classify this press conference answer.", ...input }, null, 2);
}

// ------------------------------------------------------------------ clubhouse conversations

export const CONVERSATION_APPROACHES = ["SUPPORTIVE", "HONEST", "FIRM", "PROMISE", "DISMISSIVE", "CHALLENGE", "HUMOR"] as const;

export const ConversationReplySchema = z.object({
  approach: z.enum(CONVERSATION_APPROACHES),
  /** True when the manager promised something concrete (playing time, a role, staying put...). */
  promise: z.boolean(),
  /** The promise in the manager's exact words, copied from the reply, or null. */
  promiseText: z.string().max(300).nullable(),
  /**
   * The player's reply for each way the talk can land (the app decides which
   * one happened): one to three sentences each, in character, no new facts.
   */
  responses: z.object({
    positive: z.string().min(2).max(400),
    neutral: z.string().min(2).max(400),
    negative: z.string().min(2).max(400),
  }),
});
export type ConversationReply = z.infer<typeof ConversationReplySchema>;

export function conversationSystemPrompt(): string {
  return [
    "You play a baseball player in a fictional universe responding to the manager in a private clubhouse conversation.",
    UNIVERSE_RULES,
    "First classify the manager's approach and note whether the manager made a concrete promise; if so, copy the promise word for word from the reply into promiseText. Then write the player's short reply three ways: if the talk went well, if it was so-so, and if it went badly. The app decides which happened from the approach, the player's personality and trust. Each reply may express feelings and intentions in the player's voice (personality given) but must not state facts (stats, injuries, events, names) beyond the context given, and must not quote anyone.",
  ].join("\n\n");
}

export function conversationPrompt(input: {
  player: { name: string; personality: string; role: string; position: string; morale: number; trust: number };
  topic: string;
  context: string;
  opening: string;
  managerName: string;
  reply: string;
}): string {
  return JSON.stringify({ task: "Classify the manager's reply and write the player's response three ways.", ...input }, null, 2);
}

// ------------------------------------------------------------------ front office meetings

export const MEETING_APPROACH_KEYS = ["ACCOUNTABLE", "CONFIDENT", "HONEST", "DEFLECT", "DEFIANT", "ASK_HELP", "ASK_PATIENCE", "HUMBLE", "DEFER"] as const;
export const MEETING_DECISION_KEYS = ["BUY", "SELL", "STAND_PAT", "LISTEN", "ADD", "HOLD", "CUT", "EXTEND", "WAIT", "SHOP", "LET_WALK", "COMPETE", "STAY", "RETOOL", "REBUILD"] as const;

export const MeetingReplySchema = z.object({
  approach: z.enum(MEETING_APPROACH_KEYS),
  /** The decision the manager made, from the choices listed for this meeting; null when the meeting decides nothing or the reply doesn't decide. */
  decision: z.enum(MEETING_DECISION_KEYS).nullable(),
  /** True when the manager committed to something concrete (a deadline plan, a record by a date, the playoffs, an extension). */
  commitment: z.boolean(),
  /** The commitment in the manager's exact words, copied from the reply, or null. */
  commitmentText: z.string().max(300).nullable(),
  /**
   * The owner's or the general manager's answer for each way the meeting can
   * land (the app decides which one happened): one to three sentences each,
   * in character, no new facts.
   */
  responses: z.object({
    positive: z.string().min(2).max(400),
    neutral: z.string().min(2).max(400),
    negative: z.string().min(2).max(400),
  }),
});
export type MeetingReply = z.infer<typeof MeetingReplySchema>;

export function meetingSystemPrompt(): string {
  return [
    "You play the owner or the general manager of a baseball club in a fictional universe, in a private meeting with the club's manager.",
    UNIVERSE_RULES,
    "First classify the manager's approach. If the input lists decisions for this meeting, pick the one the manager's reply makes, or null if it makes none; if no decisions are listed, use null. Note whether the manager committed to something concrete; if so, copy the commitment word for word from the reply into commitmentText. Then write the speaker's short answer three ways: if the meeting went well, if it was so-so, and if it went badly. The app decides which happened. Each answer may express the speaker's feelings, expectations and intentions (the speaker's style is given) but must not state facts (results, stats, injuries, trades, signings, money amounts, names) beyond the input, must not announce any transaction, and must not quote anyone.",
  ].join("\n\n");
}

export function meetingPrompt(input: {
  speaker: { role: "owner" | "general manager"; name: string; style: string | null };
  topic: string;
  context: string;
  opening: string;
  managerName: string;
  decisions: Array<{ value: string; label: string }> | null;
  reply: string;
}): string {
  return JSON.stringify({ task: "Classify the manager's reply and write the speaker's answer three ways.", ...input }, null, 2);
}

// ------------------------------------------------------------------ game summary extraction

export const SummaryExtractionSchema = z.object({
  isWalkOff: z.boolean().nullable(),
  comebackDeficit: z.number().int().min(0).max(20).nullable(),
  blownLeadSize: z.number().int().min(0).max(20).nullable(),
  playerOfGameId: z.string().nullable(),
  players: z
    .array(
      z.object({
        playerId: z.string(),
        homeRuns: z.number().int().min(0).max(5).nullable(),
        hits: z.number().int().min(0).max(7).nullable(),
        rbi: z.number().int().min(0).max(15).nullable(),
        strikeoutsPitched: z.number().int().min(0).max(25).nullable(),
        tags: z.array(z.enum(["HOT", "SLUMP", "CLUTCH", "GAME_WINNING_HIT", "WALK_OFF_HIT", "GRAND_SLAM", "CYCLE", "GREAT_DEFENSE", "COSTLY_ERROR", "DOMINANT", "ROUGH_OUTING", "EJECTED", "DEBUT"])).max(4),
      }),
    )
    .max(12),
  moments: z.array(z.enum(["NO_HIT_BID_LATE", "BENCHES_CLEARED", "MANAGER_EJECTED", "RAIN_DELAY", "POSITION_PLAYER_PITCHED", "BULLPEN_GAME", "RIVALRY_HEAT", "SELLOUT_CROWD"])).max(4),
});
export type SummaryExtraction = z.infer<typeof SummaryExtractionSchema>;

export function summarySystemPrompt(): string {
  return [
    "You turn a baseball manager's short post-game notes into structured suggestions for a game entry form. The user reviews every suggestion before saving.",
    UNIVERSE_RULES,
    "Only extract what the notes clearly say. Use player ids only from the roster list. Use null when a value isn't stated. Never guess numbers.",
  ].join("\n\n");
}

export function summaryPrompt(input: { notes: string; roster: Array<{ id: string; name: string; position: string }>; opponent: string; score: string }): string {
  return JSON.stringify({ task: "Extract structured suggestions from these post-game notes.", ...input }, null, 2);
}
