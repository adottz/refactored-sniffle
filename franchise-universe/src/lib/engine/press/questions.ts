/**
 * Press conferences: when one happens and what reporters ask.
 *
 * A conference is called after a notable game (how notable depends on the
 * press-conference slider), after a trade, on Opening Day, at spring media
 * day and after the trade deadline. Questions come only from what happened:
 * the game just logged, streaks and slumps the engine detected, injuries and
 * trades the user entered, open rumors, the hot seat, and statements of the
 * manager's that later moves contradicted. Each question has toned answers
 * to pick from, and a free-text answer is always allowed.
 *
 * Pure: the same world gives the same conference.
 */
import { ROLE_RANK, severityPhrase, type Role } from "@/lib/domain/enums";
import type { ArcEvent } from "@/lib/engine/storylines/types";
import { isWin, margin, regularSeason, sortGames, type GameRecord } from "@/lib/stats/types";
import { addDays, diffDays, formatLong } from "@/lib/util/dates";
import { joinNames } from "@/lib/util/format";
import { createRng, type Rng } from "@/lib/util/rng";
import { lastName, playerName, recordText, teamName, TOUGH_PERSONALITIES, type ContradictionLite, type InteractionWorld, type JournalistLite } from "../interactions/world";

export const PRESS_KINDS = {
  POSTGAME: "Postgame",
  TRADE: "Trade",
  SEASON_START: "Opening Day",
  SPRING: "Spring media day",
  DEADLINE: "Trade deadline",
  SPECIAL: "Special",
  SEASON_END: "End of season",
  POSTSEASON: "Postseason",
} as const;
export type PressKind = keyof typeof PRESS_KINDS;

export const QUESTION_TOPICS = {
  GAME: "The game",
  STREAK: "The streak",
  PLAYER_PERFORMANCE: "A hot player",
  SLUMP: "A slump",
  BULLPEN: "The bullpen",
  INJURY: "An injury",
  TRADE: "A trade",
  RUMOR: "A trade rumor",
  DEADLINE: "The trade deadline",
  ROLE: "A role change",
  ROOKIE: "A young player",
  JOB_SECURITY: "Job security",
  EXPECTATIONS: "Expectations",
  RIVALRY: "The rivalry",
  CONTRADICTION: "Something said earlier",
  RACE: "The race",
  SEASON_OUTLOOK: "The season ahead",
  SEASON_REVIEW: "The season",
  MILESTONE: "A milestone",
} as const;
export type QuestionTopic = keyof typeof QUESTION_TOPICS;

/** Tones match the AI interpretation schema (engine/ai/prompts.ts). */
export type PressTone = "CONFIDENT" | "ACCOUNTABLE" | "DEFLECT" | "DEFIANT" | "HUMOROUS" | "EMOTIONAL" | "PRAISE" | "CRITICAL" | "HONEST" | "CALM" | "GUARANTEE" | "EVASIVE";

export const PRESS_TONE_LABELS: Record<PressTone, string> = {
  CONFIDENT: "Confident",
  ACCOUNTABLE: "Accountable",
  DEFLECT: "Deflect",
  DEFIANT: "Defiant",
  HUMOROUS: "Light",
  EMOTIONAL: "Emotional",
  PRAISE: "Praise",
  CRITICAL: "Critical",
  HONEST: "Candid",
  CALM: "Even-keeled",
  GUARANTEE: "Guarantee",
  EVASIVE: "Evasive",
};

export interface ClaimRef {
  claim: string;
  playerId: string | null;
}

export interface PressOption {
  id: string;
  tone: PressTone;
  text: string;
  claims: ClaimRef[];
}

export interface QuestionPlan {
  topic: QuestionTopic;
  journalistId: string | null;
  question: string;
  subjectPlayerId: string | null;
  storylineKey: string | null;
  eventKey: string | null;
  /** The contradicted statement this question challenges. */
  challenge: ContradictionLite | null;
  options: PressOption[];
}

export interface PressPlan {
  dedupeKey: string;
  kind: PressKind;
  title: string;
  context: string;
  date: string;
  expiresOn: string;
  triggerKeys: string[];
  gameId: string | null;
  questions: QuestionPlan[];
}

export interface PressPlanOptions {
  /** Dedupe keys of conferences that already exist. */
  existing: ReadonlySet<string>;
  /** A conference is already dated today. */
  conferenceToday: boolean;
  /** When each topic (topic:subject) was last asked. */
  recentTopics: ReadonlyMap<string, string>;
}

// ---------------------------------------------------------------------------
// Candidates

interface Candidate {
  topic: QuestionTopic;
  priority: number;
  subject: string | null;
  eventKey: string | null;
  storylineKey: string | null;
  challenge?: ContradictionLite;
  /** Roles of the reporters most likely to ask it. */
  roles: string[];
  /** Asked even if the topic came up recently. */
  always?: boolean;
  make: (j: JournalistLite | null, rng: Rng) => { question: string; options: PressOption[] };
}

const opt = (tone: PressTone, text: string, claims: ClaimRef[] = []): Omit<PressOption, "id"> => ({ tone, text, claims });

function finalize(options: Array<Omit<PressOption, "id"> | null | false>, rng: Rng, max = 4): PressOption[] {
  const usable = options.filter((o): o is Omit<PressOption, "id"> => Boolean(o));
  // Keep the order stable for the first option (the "expected" answer), shuffle lightly otherwise.
  const picked = usable.length > max ? [usable[0], ...rng.sample(usable.slice(1), max - 1)] : usable;
  return picked.map((o, i) => ({ ...o, id: String.fromCharCode(97 + i) }));
}

const tough = (j: JournalistLite | null) => Boolean(j && TOUGH_PERSONALITIES.has(j.personality));

function recent(w: InteractionWorld, days: number): ArcEvent[] {
  const from = addDays(w.date, -days);
  return w.events.filter((e) => e.date >= from && e.date <= w.date);
}

function arcFor(w: InteractionWorld, playerId: string | null, types?: string[]): string | null {
  // Private storylines (a promise made in the clubhouse) are nothing reporters know about.
  const arc = w.arcs.filter((a) => !a.private && (!playerId || a.playerIds.includes(playerId)) && (!types || types.includes(a.type))).sort((a, b) => b.importance - a.importance)[0];
  return arc?.arcKey ?? null;
}

function pid(e: ArcEvent, key = "playerId"): string | null {
  const v = e.facts[key];
  return typeof v === "string" ? v : null;
}

function scoreText(g: GameRecord): string {
  return `${Math.max(g.runsFor, g.runsAgainst)}-${Math.min(g.runsFor, g.runsAgainst)}`;
}

function gameCandidate(w: InteractionWorld, g: GameRecord, events: ArcEvent[]): Candidate {
  const O = teamName(w, g.opponentId);
  const won = isWin(g);
  const score = scoreText(g);
  const walkOff = events.find((e) => e.type === "WALK_OFF_WIN");
  const comeback = events.find((e) => e.type === "COMEBACK_WIN");
  const noHitter = events.find((e) => e.type === "NO_HITTER");
  const hero = (walkOff && pid(walkOff, "heroId")) || g.playerOfGameId || (noHitter && pid(noHitter, "starterId")) || null;
  const heroOnFile = hero && w.players.has(hero) ? hero : null;
  return {
    topic: "GAME",
    priority: 100,
    subject: heroOnFile,
    eventKey: (walkOff ?? comeback ?? noHitter)?.dedupeKey ?? null,
    storylineKey: null,
    roles: ["BEAT_WRITER", "BROADCASTER"],
    always: true,
    make: (j, rng) => {
      let question: string;
      if (won) {
        if (walkOff && heroOnFile) question = tough(j) ? `A walk-off covers a lot. Were you comfortable with how the game got to that point?` : `${lastName(w, heroOnFile)} ended it tonight. What did you see in that at-bat?`;
        else if (noHitter && heroOnFile) question = `${playerName(w, heroOnFile)} threw a no-hitter tonight. Where does that rank for you?`;
        else if (comeback && typeof comeback.facts.deficit === "number") question = `Down ${comeback.facts.deficit}, and the club came all the way back. What was said in the dugout?`;
        else if (margin(g) >= 8) question = tough(j) ? `${score} over the ${O}. Does a night like that hide any problems?` : `${score} over the ${O}. Was that the most complete game of the season?`;
        else question = tough(j) ? `A win, but was it as clean as you'd like?` : `A ${score} win over the ${O}. What did you like?`;
      } else {
        if (g.noHitterAgainst) question = `The club was no-hit tonight. What do you say to that?`;
        else if (events.some((e) => e.type === "WALK_OFF_LOSS")) question = `A walk-off loss. How do you get past that one?`;
        else if (margin(g) >= 8) question = tough(j) ? `${score}. Was that effort acceptable?` : `${score}. What happened out there?`;
        else question = tough(j) ? `Another one that got away. What's missing?` : `A tough ${score} loss to the ${O}. What went wrong?`;
      }
      const close = margin(g) <= 2;
      const options = won
        ? finalize(
            [
              opt("CONFIDENT", "That's the kind of baseball we expect from this club, every night."),
              heroOnFile ? opt("PRAISE", `${lastName(w, heroOnFile)} was outstanding tonight. A big-time performance.`, [{ claim: "PUBLIC_PRAISE", playerId: heroOnFile }]) : opt("PRAISE", "Everybody contributed tonight. That's a team win."),
              opt("CALM", "It's one win. We'll enjoy it tonight and get back to work tomorrow."),
              opt("HUMOROUS", walkOff || comeback ? "I aged about five years in the late innings, but I'll take it." : "I'd like a few more of those, thanks."),
            ],
            rng,
          )
        : finalize(
            [
              opt("ACCOUNTABLE", "That one's on me. I have to put our players in better spots.", [{ claim: "BLAME_SELF", playerId: null }]),
              opt("CRITICAL", "We didn't execute, and that's not acceptable. Everybody in that room knows it.", [{ claim: "BLAME_PLAYERS", playerId: null }]),
              opt("CALM", "It's a long season. We'll regroup and come back tomorrow."),
              close ? opt("DEFIANT", "Some calls didn't go our way tonight, and I'm not going to pretend otherwise.", [{ claim: "BLAME_UMPIRES", playerId: null }]) : opt("DEFLECT", "We'll look at the film and move on."),
            ],
            rng,
          );
      return { question, options };
    },
  };
}

function streakCandidate(w: InteractionWorld, e: ArcEvent): Candidate {
  const n = Number(e.facts.length);
  const winning = e.type === "WIN_STREAK";
  return {
    topic: "STREAK",
    priority: 70 + Math.min(20, n * 2),
    subject: null,
    eventKey: e.dedupeKey,
    storylineKey: arcFor(w, null, [winning ? "MOMENTUM" : "SKID"]),
    roles: ["BEAT_WRITER", "COLUMNIST", "ANALYST"],
    make: (j, rng) =>
      winning
        ? {
            question: tough(j) ? `That's ${n} straight. Is this real, or has the schedule helped?` : `That's ${n} straight. What's the mood in there?`,
            options: finalize(
              [
                opt("CONFIDENT", "This club believes it can beat anybody right now, and so do I."),
                opt("CALM", "We don't talk about streaks in there. We talk about tomorrow."),
                opt("GUARANTEE", "We're not done. We'll win tomorrow too.", [{ claim: "GUARANTEE_WIN", playerId: null }]),
                opt("HUMOROUS", "Nobody's allowed to change anything. Same routine, same coffee order."),
              ],
              rng,
            ),
          }
        : {
            question: tough(j) ? `That's ${n} in a row. Is this group good enough?` : `That's ${n} straight losses. What are you telling the clubhouse?`,
            options: finalize(
              [
                opt("ACCOUNTABLE", "This is on me first. I have to find answers, and I will.", [{ claim: "BLAME_SELF", playerId: null }]),
                opt("CRITICAL", "Effort and execution haven't been there. That changes now.", [{ claim: "BLAME_PLAYERS", playerId: null }]),
                opt("CALM", "We're not making changes for the sake of making changes. This group will turn it around.", [{ claim: "NO_CHANGES", playerId: null }]),
                opt("HONEST", "If it keeps going like this, changes are coming. Everybody in there knows that.", [{ claim: "CHANGES_COMING", playerId: null }]),
                opt("GUARANTEE", "We'll win tomorrow. You can write that down.", [{ claim: "GUARANTEE_WIN", playerId: null }]),
              ],
              rng,
            ),
          },
  };
}

const HOT_TYPES = new Set(["PLAYER_HOT", "HITTING_STREAK", "MULTI_HR_GAME", "HR_BURST", "ACE_FORM", "QS_STREAK", "DOMINANT_START", "SCORELESS_STREAK", "SAVE_STREAK", "POWER_PACE", "CARRYING_TEAM", "BIG_HITTING_GAME", "CYCLE", "GRAND_SLAM"]);
const SLUMP_TYPES = new Set(["PLAYER_SLUMP", "HITLESS_SLUMP", "POOR_START_STREAK", "ROUGH_START"]);

function hotFact(w: InteractionWorld, e: ArcEvent, p: string): string {
  const name = playerName(w, p);
  const n = typeof e.facts.length === "number" ? e.facts.length : null;
  switch (e.type) {
    case "HITTING_STREAK":
      return n ? `${name} has hit in ${n} straight games.` : `${name} keeps hitting.`;
    case "MULTI_HR_GAME":
      return typeof e.facts.homeRuns === "number" ? `${name} hit ${e.facts.homeRuns} home runs.` : `${name} went deep more than once.`;
    case "HR_BURST":
      return typeof e.facts.homeRuns === "number" && typeof e.facts.windowGames === "number" ? `${name} has ${e.facts.homeRuns} home runs in the last ${e.facts.windowGames} games.` : `${name} has been hitting the ball out.`;
    case "QS_STREAK":
      return n ? `${name} has ${n} straight quality starts.` : `${name} keeps giving the club quality starts.`;
    case "SAVE_STREAK":
      return n ? `${name} has converted ${n} straight saves.` : `${name} has been perfect in save chances.`;
    case "CYCLE":
      return `${name} hit for the cycle.`;
    case "GRAND_SLAM":
      return `${name} hit a grand slam.`;
    default:
      return `${name} has been on a tear lately.`;
  }
}

function hotCandidate(w: InteractionWorld, e: ArcEvent, p: string): Candidate {
  const L = lastName(w, p);
  return {
    topic: "PLAYER_PERFORMANCE",
    priority: 55 + e.significance / 5,
    subject: p,
    eventKey: e.dedupeKey,
    storylineKey: arcFor(w, p),
    roles: ["ANALYST", "BEAT_WRITER", "BROADCASTER"],
    make: (j, rng) => ({
      question: tough(j) ? `${hotFact(w, e, p)} Can ${L} keep this up?` : `${hotFact(w, e, p)} What's clicking?`,
      options: finalize(
        [
          opt("PRAISE", `${L} has put in the work, and it shows. Special stuff.`, [{ claim: "PUBLIC_PRAISE", playerId: p }]),
          opt("CONFIDENT", `It doesn't surprise anybody in our clubhouse. We know what ${L} can do.`, [{ claim: "PUBLIC_PRAISE", playerId: p }]),
          opt("CALM", "We'll keep riding the hot hand and stay out of the way."),
          opt("HUMOROUS", "I'm not touching anything. Same lineup card, same routine."),
        ],
        rng,
      ),
    }),
  };
}

function slumpCandidate(w: InteractionWorld, e: ArcEvent, p: string): Candidate {
  const L = lastName(w, p);
  const pitcher = ["SP", "RP"].includes(w.players.get(p)?.position ?? "");
  return {
    topic: "SLUMP",
    priority: 58 + e.significance / 6,
    subject: p,
    eventKey: e.dedupeKey,
    storylineKey: arcFor(w, p),
    roles: ["BEAT_WRITER", "COLUMNIST"],
    make: (j, rng) => ({
      question: pitcher
        ? tough(j)
          ? `How long can ${L} keep taking the ball like this?`
          : `${playerName(w, p)} has had a rough stretch. Is that spot safe?`
        : tough(j)
          ? `How long can you stick with ${L}?`
          : `${playerName(w, p)} has been struggling. Is a lineup change coming?`,
      options: finalize(
        [
          opt("CONFIDENT", `Nothing changes. ${L} is too good to stay down for long.`, [{ claim: "ROLE_ASSURANCE", playerId: p }]),
          opt("HONEST", "We talk about it every day. Nothing's decided."),
          opt("CRITICAL", `${L} has to be better. Everybody knows it, ${L} included.`, [{ claim: "PUBLIC_CRITICISM", playerId: p }]),
          opt("HONEST", "We'll make some adjustments this week.", [{ claim: "CHANGES_COMING", playerId: null }]),
        ],
        rng,
      ),
    }),
  };
}

function bullpenCandidate(w: InteractionWorld, e: ArcEvent, p: string): Candidate {
  const L = lastName(w, p);
  return {
    topic: "BULLPEN",
    priority: e.type === "CLOSER_STRUGGLES" ? 75 : 66,
    subject: p,
    eventKey: e.dedupeKey,
    storylineKey: arcFor(w, p),
    roles: ["BEAT_WRITER", "COLUMNIST"],
    make: (j, rng) => ({
      question: e.type === "CLOSER_STRUGGLES" || tough(j) ? `That's another one that got away. How much longer does ${L} keep the ninth?` : `${L} couldn't close it out. Is ${L} still your closer?`,
      options: finalize(
        [
          opt("CONFIDENT", `Yes. ${L} is our closer. One bad night doesn't change that.`, [{ claim: "ROLE_ASSURANCE", playerId: p }]),
          opt("HONEST", "We'll mix and match for a few days and see where everybody is."),
          opt("CRITICAL", `${L} has to close those games. That's the job.`, [{ claim: "PUBLIC_CRITICISM", playerId: p }]),
          opt("CALM", "Every closer has nights like that. It's about how you respond."),
        ],
        rng,
      ),
    }),
  };
}

function injuryCandidate(w: InteractionWorld, injury: InteractionWorld["injuries"][number]): Candidate {
  const p = injury.playerId;
  const L = lastName(w, p);
  const seasonEnding = injury.severity === "SEASON_ENDING";
  return {
    topic: "INJURY",
    priority: injury.severity === "SEASON_ENDING" || injury.severity === "IL_60" ? 78 : injury.severity === "DAY_TO_DAY" ? 45 : 62,
    subject: p,
    eventKey: `injury:${injury.id}`,
    storylineKey: arcFor(w, p, ["INJURY"]),
    roles: ["BEAT_WRITER", "INSIDER"],
    make: (j, rng) => ({
      question: tough(j) || seasonEnding ? `How big a blow is losing ${L}?` : `Any update on ${playerName(w, p)}?`,
      options: finalize(
        [
          opt("HONEST", `${L} is ${severityPhrase(injury.severity)}. We'll know more as it goes.`),
          !seasonEnding && opt("CONFIDENT", `Everything we're hearing is encouraging. We expect ${L} back soon.`, [{ claim: "INJURY_OPTIMISM", playerId: p }]),
          opt("DEFLECT", "I'll leave the medical updates to the trainers."),
          opt("EMOTIONAL", `It's tough. ${L} means a lot to this team.`),
        ],
        rng,
      ),
    }),
  };
}

function tradeCandidate(w: InteractionWorld, e: ArcEvent): Candidate {
  const acquired = Array.isArray(e.facts.acquiredLabels) ? (e.facts.acquiredLabels as string[]) : [];
  const sentIds = (Array.isArray(e.facts.sent) ? (e.facts.sent as string[]) : []).filter((id) => w.players.has(id));
  const sentLabels = Array.isArray(e.facts.sentLabels) ? (e.facts.sentLabels as string[]) : [];
  const sentNames = sentLabels.length ? sentLabels : sentIds.map((id) => playerName(w, id));
  const star = sentIds.find((id) => (w.players.get(id)?.overall ?? 0) >= 80);
  return {
    topic: "TRADE",
    priority: 90,
    subject: star ?? null,
    eventKey: e.dedupeKey,
    storylineKey: null,
    roles: ["INSIDER", "NATIONAL_REPORTER", "BEAT_WRITER"],
    always: true,
    make: (j, rng) => ({
      question:
        star && (tough(j) || !acquired.length)
          ? `Was it hard to see ${playerName(w, star)} go?`
          : acquired.length
            ? `You brought in ${joinNames(acquired)}. What does that do for this club?`
            : `You moved ${joinNames(sentNames)}. What's the thinking?`,
      options: finalize(
        [
          opt("CONFIDENT", "That trade makes us better. That's the job."),
          sentNames.length > 0 && opt("EMOTIONAL", `Saying goodbye to ${joinNames(sentNames)} is the hardest part of this job.`),
          opt("HONEST", "Every trade carries risk on both sides. We believe in this one."),
          opt("DEFLECT", "The front office made the deal. My job is to write the lineup."),
        ],
        rng,
      ),
    }),
  };
}

function rumorCandidate(w: InteractionWorld, r: InteractionWorld["rumors"][number]): Candidate | null {
  if (!r.playerId || !w.players.has(r.playerId) || r.direction !== "SHOPPING") return null;
  const p = r.playerId;
  const L = lastName(w, p);
  const source = w.journalists.find((j) => j.id === r.journalistId);
  return {
    topic: "RUMOR",
    priority: 50 + r.credibility / 5 + (r.status === "HEATING_UP" ? 10 : 0),
    subject: p,
    eventKey: `rumor:${r.id}`,
    storylineKey: arcFor(w, p, ["TRADE_RUMORS"]),
    roles: ["INSIDER", "NATIONAL_REPORTER"],
    make: (j, rng) => ({
      question: tough(j) && source ? `${source.outletName} reports clubs are calling about ${L}. Would you trade ${L}?` : `There are reports linking ${playerName(w, p)} to other clubs. Is ${L} going anywhere?`,
      options: finalize(
        [
          opt("CONFIDENT", `That's noise. ${L} isn't going anywhere.`, [
            { claim: "DISMISS_RUMOR", playerId: p },
            { claim: "NO_TRADE", playerId: p },
          ]),
          opt("EVASIVE", "I don't comment on rumors. Never have."),
          opt("HONEST", "Teams call about good players. That's all I'll say.", [{ claim: "CONFIRM_INTEREST", playerId: p }]),
          opt("CALM", `${L} is focused on baseball, and so am I.`),
        ],
        rng,
      ),
    }),
  };
}

function deadlineCandidate(w: InteractionWorld): Candidate {
  const days = diffDays(w.date, w.tradeDeadline);
  const losing = w.record.wins < w.record.losses;
  return {
    topic: "DEADLINE",
    priority: days <= 7 ? 68 : 52,
    subject: null,
    eventKey: null,
    storylineKey: null,
    roles: ["INSIDER", "NATIONAL_REPORTER", "COLUMNIST"],
    make: (j, rng) => ({
      question:
        tough(j) && losing
          ? `At ${recordText(w)}, isn't it time to sell?`
          : days <= 0
            ? "The deadline is today. Buyers, sellers, or neither?"
            : `The deadline is ${days} day${days === 1 ? "" : "s"} away. Buyers, sellers, or neither?`,
      options: finalize(
        [
          opt("CONFIDENT", "We're adding. This group has earned reinforcements.", [{ claim: "BUY_AT_DEADLINE", playerId: null }]),
          opt("HONEST", "We have to be realistic about where we are.", [{ claim: "SELL_AT_DEADLINE", playerId: null }]),
          opt("CALM", "I like this group. I don't expect a big move.", [{ claim: "STAND_PAT", playerId: null }]),
          opt("DEFLECT", "That's a question for the front office."),
        ],
        rng,
      ),
    }),
  };
}

function roleCandidate(w: InteractionWorld, e: ArcEvent, p: string, demotion: boolean): Candidate {
  const L = lastName(w, p);
  return {
    topic: "ROLE",
    priority: demotion ? 64 : 50,
    subject: p,
    eventKey: e.dedupeKey,
    storylineKey: arcFor(w, p),
    roles: ["BEAT_WRITER", "COLUMNIST"],
    make: (j, rng) =>
      demotion
        ? {
            question: tough(j) ? `Is ${L} being punished?` : `Why the change with ${playerName(w, p)}?`,
            options: finalize(
              [
                opt("HONEST", "It's about what gives us the best chance to win right now. Nothing more."),
                opt("CONFIDENT", `It's temporary. ${L} will get chances to earn it back.`, [{ claim: "MORE_PLAYING_TIME", playerId: p }]),
                opt("CRITICAL", `${L} needed to perform, and it wasn't happening.`, [{ claim: "PUBLIC_CRITICISM", playerId: p }]),
                opt("EVASIVE", "Lineup decisions stay between me and the player."),
              ],
              rng,
            ),
          }
        : {
            question: `${playerName(w, p)} moves into a bigger role. What earned it?`,
            options: finalize(
              [
                opt("PRAISE", `${L} earned it, plain and simple.`, [{ claim: "PUBLIC_PRAISE", playerId: p }]),
                opt("CONFIDENT", `The job is ${L}'s now.`, [{ claim: "ROLE_ASSURANCE", playerId: p }]),
                opt("CALM", "We'll see how it goes. Nothing in this game is permanent."),
              ],
              rng,
            ),
          },
  };
}

function rookieCandidate(w: InteractionWorld, e: ArcEvent, p: string): Candidate {
  const L = lastName(w, p);
  return {
    topic: "ROOKIE",
    priority: 56,
    subject: p,
    eventKey: e.dedupeKey,
    storylineKey: arcFor(w, p),
    roles: ["BEAT_WRITER", "ANALYST", "BROADCASTER"],
    make: (_j, rng) => ({
      question: `${playerName(w, p)} has made quite an impression. Is a bigger role coming?`,
      options: finalize(
        [
          opt("CONFIDENT", `${L} has earned more opportunities and will get them.`, [{ claim: "MORE_PLAYING_TIME", playerId: p }]),
          opt("CALM", `We'll bring ${L} along at the right pace.`),
          opt("PRAISE", "The future is bright, and some of it is already here.", [{ claim: "PUBLIC_PRAISE", playerId: p }]),
        ],
        rng,
      ),
    }),
  };
}

function milestoneCandidate(w: InteractionWorld, e: ArcEvent, p: string): Candidate {
  const L = lastName(w, p);
  const t = typeof e.facts.threshold === "number" ? e.facts.threshold : null;
  const stat = typeof e.facts.stat === "string" ? STAT_WORDS[e.facts.stat] : null;
  return {
    topic: "MILESTONE",
    priority: 72,
    subject: p,
    eventKey: e.dedupeKey,
    storylineKey: arcFor(w, p),
    roles: ["BROADCASTER", "BEAT_WRITER", "ANALYST"],
    make: (_j, rng) => ({
      question: t && stat ? `${playerName(w, p)} reached ${t.toLocaleString("en-US")} ${stat}${e.type === "SEASON_MILESTONE" ? " on the season" : ""}. What does that say?` : `A milestone for ${playerName(w, p)}. What does it say?`,
      options: finalize(
        [
          opt("PRAISE", `${L} has been doing this for a long time. It's earned.`, [{ claim: "PUBLIC_PRAISE", playerId: p }]),
          opt("EMOTIONAL", "Moments like that are why we do this."),
          opt("HUMOROUS", `I told ${L} I'd like the ball. We'll see.`),
        ],
        rng,
      ),
    }),
  };
}

const STAT_WORDS: Record<string, string> = { HR: "home runs", H: "hits", RBI: "RBI", SB: "stolen bases", K: "strikeouts", W: "wins", SV: "saves" };

function jobCandidate(w: InteractionWorld): Candidate {
  return {
    topic: "JOB_SECURITY",
    priority: 60 + w.hotSeatLevel * 10,
    subject: null,
    eventKey: null,
    storylineKey: arcFor(w, null, ["HOT_SEAT"]),
    roles: ["COLUMNIST", "NATIONAL_REPORTER"],
    make: (j, rng) => ({
      question: tough(j) ? "Do you still have the owner's support?" : "Are you worried about your job?",
      options: finalize(
        [
          opt("CONFIDENT", "No. I believe in this group and in what we're building."),
          opt("ACCOUNTABLE", "If we don't win, I understand how this business works.", [{ claim: "BLAME_SELF", playerId: null }]),
          opt("DEFIANT", "I don't spend one second on that. Next question."),
          w.date <= w.regularSeasonEnd && opt("GUARANTEE", "We'll be playing in October. I'm sure of it.", [{ claim: "GUARANTEE_PLAYOFFS", playerId: null }]),
        ],
        rng,
      ),
    }),
  };
}

function expectationsCandidate(w: InteractionWorld): Candidate {
  return {
    topic: "EXPECTATIONS",
    priority: 40,
    subject: null,
    eventKey: null,
    storylineKey: arcFor(w, null, ["EXPECTATIONS"]),
    roles: ["COLUMNIST", "ANALYST"],
    make: (_j, rng) => ({
      question: `At ${recordText(w)}, is this club meeting expectations?`,
      options: finalize(
        [
          opt("CONFIDENT", "We expect to win every night, and this group is capable of a lot more."),
          opt("HONEST", "Not yet. We know that, and we're working on it."),
          w.date <= w.regularSeasonEnd && opt("GUARANTEE", "We'll be in the postseason. I'm sure of it.", [{ claim: "GUARANTEE_PLAYOFFS", playerId: null }]),
          opt("CALM", "There's a lot of season left. Judge us at the end."),
        ],
        rng,
      ),
    }),
  };
}

function rivalryCandidate(w: InteractionWorld, g: GameRecord): Candidate {
  const R = teamName(w, g.opponentId);
  return {
    topic: "RIVALRY",
    priority: 48,
    subject: null,
    eventKey: null,
    storylineKey: arcFor(w, null, ["RIVALRY"]),
    roles: ["BROADCASTER", "BEAT_WRITER", "COLUMNIST"],
    make: (_j, rng) => ({
      question: `Another one against the ${R}. Does this one mean more?`,
      options: finalize(
        [
          opt("CALM", "Every game counts the same in the standings."),
          opt("DEFIANT", "We know what they think of us. We'll answer on the field."),
          opt("HUMOROUS", "Our fans would never forgive me if I said no."),
          opt("CONFIDENT", "We like where we stand against them."),
        ],
        rng,
      ),
    }),
  };
}

function contradictionCandidate(w: InteractionWorld, c: ContradictionLite): Candidate {
  return {
    topic: "CONTRADICTION",
    priority: 95,
    subject: c.subjectPlayerId,
    eventKey: `contradiction:${c.memoryId}`,
    storylineKey: arcFor(w, null, ["CREDIBILITY"]),
    challenge: c,
    roles: ["COLUMNIST", "BEAT_WRITER", "NATIONAL_REPORTER"],
    always: true,
    make: (_j, rng) => ({
      question: `On ${formatLong(c.date)}, you said: "${c.quote}" ${c.action} What changed?`,
      options: finalize(
        [
          opt("ACCOUNTABLE", "Fair question. The situation changed, and I should have been clearer."),
          opt("HONEST", "I meant it when I said it. Then the situation changed."),
          opt("DEFLECT", "Things change fast in this game. That's all there is to it."),
          opt("DEFIANT", "I stand by what I said then and by what we did since."),
        ],
        rng,
      ),
    }),
  };
}

function raceCandidate(w: InteractionWorld, left: number): Candidate {
  return {
    topic: "RACE",
    priority: 50,
    subject: null,
    eventKey: null,
    storylineKey: null,
    roles: ["NATIONAL_REPORTER", "COLUMNIST", "BEAT_WRITER"],
    make: (_j, rng) => ({
      question: `${left} games left. How do you see the race?`,
      options: finalize(
        [
          opt("CONFIDENT", "We control what we can control, and I like our chances."),
          opt("CALM", "Scoreboard watching doesn't win games. We take them one at a time."),
          opt("GUARANTEE", "We'll be in. Write it down.", [{ claim: "GUARANTEE_PLAYOFFS", playerId: null }]),
          opt("HONEST", "We've made it harder on ourselves than it needed to be."),
        ],
        rng,
      ),
    }),
  };
}

function outlookCandidate(w: InteractionWorld): Candidate {
  const building = w.designation === "REBUILD" || w.designation === "DEVELOPING";
  return {
    topic: "SEASON_OUTLOOK",
    priority: 100,
    subject: null,
    eventKey: null,
    storylineKey: null,
    roles: ["BEAT_WRITER", "COLUMNIST", "BROADCASTER"],
    always: true,
    make: (_j, rng) => ({
      question: "What would make this season a success?",
      options: finalize(
        [
          building ? opt("HONEST", "Growth. We want our young players taking real steps forward.") : opt("GUARANTEE", "Playing in October. Anything less isn't good enough.", [{ claim: "GUARANTEE_PLAYOFFS", playerId: null }]),
          opt("CONFIDENT", "Competing every night. I think this group will surprise some people."),
          building ? opt("GUARANTEE", "Playing in October. Nobody in that room is waiting around.", [{ claim: "GUARANTEE_PLAYOFFS", playerId: null }]) : opt("HONEST", "Staying healthy and playing to our level. If we do that, the results take care of themselves."),
          opt("CALM", "One day at a time. The season is long."),
        ],
        rng,
      ),
    }),
  };
}

function reviewCandidate(): Candidate {
  return {
    topic: "SEASON_REVIEW",
    priority: 100,
    subject: null,
    eventKey: null,
    storylineKey: null,
    roles: ["COLUMNIST", "BEAT_WRITER"],
    always: true,
    make: (_j, rng) => ({
      question: "How do you sum up the season?",
      options: finalize(
        [
          opt("ACCOUNTABLE", "We came up short of where we wanted to be, and that starts with me.", [{ claim: "BLAME_SELF", playerId: null }]),
          opt("HONEST", "There were real positives and real lessons. We'll use both."),
          opt("CONFIDENT", "This group took a step. The best is still ahead."),
          opt("EMOTIONAL", "I'm proud of the people in that clubhouse. It was a ride."),
        ],
        rng,
      ),
    }),
  };
}

// ---------------------------------------------------------------------------
// Which conference, if any

/** How notable a game has to be (0-100) for a postgame conference, by slider. */
export function postgameThreshold(frequency: number): number {
  return 100 - frequency * 0.8;
}

function gameScore(w: InteractionWorld, g: GameRecord, events: ArcEvent[]): number {
  let score = 30;
  for (const e of events) score = Math.max(score, e.significance);
  if (margin(g) === 1) score += 5;
  if ((w.teams.get(g.opponentId)?.rivalryIntensity ?? 0) >= 60) score += 10;
  return score;
}

interface Trigger {
  kind: PressKind;
  key: string;
  title: string;
  context: string;
  game: GameRecord | null;
  triggerKeys: string[];
  main: Candidate[];
}

function findTrigger(w: InteractionWorld, opts: PressPlanOptions): Trigger | null {
  const f = w.settings.pressConferenceFrequency;
  if (f <= 0) return null;
  const T = w.team.short;
  const rec = recordText(w);
  const fresh = (key: string) => !opts.existing.has(key);

  // Opening Day.
  if (w.date >= w.startDate && w.date <= addDays(w.startDate, 3) && fresh(`press:opening:${w.seasonId}`)) {
    return { kind: "SEASON_START", key: `press:opening:${w.seasonId}`, title: "Opening Day press conference", context: `Opening Day for the ${w.seasonYear} ${T}.`, game: null, triggerKeys: [`opened:${w.seasonId}`], main: [outlookCandidate(w)] };
  }
  // Spring media day.
  if (w.phase === "PRESEASON" && w.date >= addDays(w.startDate, -42) && w.date < w.startDate && f >= 30 && fresh(`press:spring:${w.seasonId}`)) {
    return { kind: "SPRING", key: `press:spring:${w.seasonId}`, title: "Spring training media day", context: `Spring training is underway ahead of the ${w.seasonYear} season.`, game: null, triggerKeys: [], main: [outlookCandidate(w)] };
  }
  // A trade in the last two days.
  if (f >= 10) {
    const trade = recent(w, 2)
      .filter((e) => e.type === "TRADE_MADE")
      .sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    if (trade && fresh(`press:trade:${String(trade.facts.transactionId)}`)) {
      return { kind: "TRADE", key: `press:trade:${String(trade.facts.transactionId)}`, title: "Press conference on the trade", context: `After the trade with the ${String(trade.display.partner ?? "other club")}.`, game: null, triggerKeys: [trade.dedupeKey], main: [tradeCandidate(w, trade)] };
    }
  }
  // After the deadline.
  if (f >= 20 && w.date > w.tradeDeadline && w.date <= addDays(w.tradeDeadline, 3) && fresh(`press:deadline:${w.seasonId}`)) {
    return { kind: "DEADLINE", key: `press:deadline:${w.seasonId}`, title: "Trade deadline press conference", context: `The trade deadline has passed. The ${T} are ${rec}.`, game: null, triggerKeys: [`deadline:${w.seasonId}`], main: [] };
  }
  // The latest game (today's or yesterday's).
  const latest = sortGames(w.games.filter((g) => g.date >= addDays(w.date, -1) && g.date <= w.date)).at(-1);
  if (latest && fresh(`press:game:${latest.id}`)) {
    const events = w.events.filter((e) => e.gameId === latest.id);
    // Reporters want an answer about a contradicted statement, and a manager on the hot seat gets asked after every game.
    const forced = w.contradictions.length > 0 || (w.hotSeatLevel >= 2 && f >= 25);
    if (forced || gameScore(w, latest, events) >= postgameThreshold(f)) {
      const won = isWin(latest);
      const O = teamName(w, latest.opponentId);
      const score = scoreText(latest);
      return {
        kind: latest.gameType === "POSTSEASON" ? "POSTSEASON" : "POSTGAME",
        key: `press:game:${latest.id}`,
        title: `Postgame: ${won ? `${score} win over the ${O}` : `${score} loss to the ${O}`}`,
        context: `After the ${score} ${won ? "win over" : "loss to"} the ${O}. The ${T} are ${rec}.`,
        game: latest,
        triggerKeys: events.map((e) => e.dedupeKey),
        main: [gameCandidate(w, latest, events)],
      };
    }
  }
  // Reporters want an answer about a contradiction even without a game.
  const c = w.contradictions[0];
  if (c && diffDays(c.contradictedOn, w.date) <= 10 && fresh(`press:challenge:${c.memoryId}`)) {
    const lastGame = sortGames(w.games).at(-1);
    if (!lastGame || diffDays(lastGame.date, w.date) >= 2) {
      return { kind: "SPECIAL", key: `press:challenge:${c.memoryId}`, title: "Reporters want answers", context: "Reporters asked for time with the manager about an earlier statement.", game: null, triggerKeys: [`contradiction:${c.memoryId}`], main: [] };
    }
  }
  return null;
}

function candidatesFor(w: InteractionWorld, trigger: Trigger): Candidate[] {
  const out: Candidate[] = [...trigger.main];
  const ev = recent(w, 3);
  for (const c of w.contradictions.slice(0, 1)) out.push(contradictionCandidate(w, c));
  for (const e of ev) {
    if (e.type === "WIN_STREAK" || e.type === "LOSING_STREAK") out.push(streakCandidate(w, e));
    const p = pid(e);
    if (e.type === "BLOWN_SAVE" && pid(e, "pitcherId") && w.players.has(pid(e, "pitcherId")!)) out.push(bullpenCandidate(w, e, pid(e, "pitcherId")!));
    if (!p || !w.players.has(p)) continue;
    if (HOT_TYPES.has(e.type)) out.push(hotCandidate(w, e, p));
    else if (SLUMP_TYPES.has(e.type)) out.push(slumpCandidate(w, e, p));
    else if (e.type === "CLOSER_STRUGGLES") out.push(bullpenCandidate(w, e, p));
    else if (e.type === "MILESTONE_REACHED" || e.type === "SEASON_MILESTONE") out.push(milestoneCandidate(w, e, p));
    else if (e.type === "MLB_DEBUT" || (e.type === "CALL_UP" && (w.players.get(p)?.isRookie || w.players.get(p)?.isProspect))) out.push(rookieCandidate(w, e, p));
    else if (e.type === "ROLE_CHANGED") {
      const from = String(e.facts.from);
      const to = String(e.facts.to);
      const diff = (ROLE_RANK[to as Role] ?? 0) - (ROLE_RANK[from as Role] ?? 0);
      if (diff !== 0) out.push(roleCandidate(w, e, p, diff < 0));
    }
  }
  if (trigger.kind !== "TRADE") {
    const trade = ev.find((e) => e.type === "TRADE_MADE");
    if (trade) out.push({ ...tradeCandidate(w, trade), priority: 72, always: false });
  }
  for (const i of w.injuries) if (diffDays(i.date, w.date) <= 7) out.push(injuryCandidate(w, i));
  for (const r of w.rumors) {
    const c = rumorCandidate(w, r);
    if (c) out.push(c);
  }
  const toDeadline = diffDays(w.date, w.tradeDeadline);
  if (trigger.kind === "DEADLINE" || (toDeadline >= 0 && toDeadline <= 14)) {
    if (trigger.kind !== "DEADLINE") out.push(deadlineCandidate(w));
  }
  if (w.hotSeatLevel >= 1 && w.date <= addDays(w.regularSeasonEnd, 1)) out.push(jobCandidate(w));
  const played = w.record.wins + w.record.losses;
  if (played >= w.seasonLength * 0.15 && played <= w.seasonLength * 0.85) out.push(expectationsCandidate(w));
  if (played >= w.seasonLength * 0.8 && played < w.seasonLength && w.date <= w.regularSeasonEnd) out.push(raceCandidate(w, w.seasonLength - played));
  if (trigger.game && (w.teams.get(trigger.game.opponentId)?.rivalryIntensity ?? 0) >= 60) out.push(rivalryCandidate(w, trigger.game));
  if (trigger.kind === "SEASON_END") out.push(reviewCandidate());
  return out;
}

/** Three questions, one more when the media is intense, one fewer when it's quiet. */
function questionCount(mediaIntensity: number): number {
  return 3 + (mediaIntensity >= 70 ? 1 : 0) - (mediaIntensity <= 25 ? 1 : 0);
}

function pickJournalist(w: InteractionWorld, roles: string[], used: Set<string>, rng: Rng): JournalistLite | null {
  const pool = w.journalists.filter((j) => !used.has(j.id));
  if (!pool.length) return null;
  const j = rng.weighted(pool, (x) => (roles.includes(x.role) ? 3 : 1) * (roles[0] === x.role ? 1.5 : 1));
  used.add(j.id);
  return j;
}

function assemble(w: InteractionWorld, trigger: Trigger, opts: PressPlanOptions, seedKey: string): PressPlan {
  const rng = createRng("press", w.seed, seedKey);
  const count = questionCount(w.settings.mediaIntensity);
  const seen = new Set<string>();
  const pool = candidatesFor(w, trigger)
    .filter((c) => {
      const id = `${c.topic}:${c.subject ?? ""}`;
      if (seen.has(id)) return false;
      seen.add(id);
      if (c.always) return true;
      const last = opts.recentTopics.get(id);
      return !last || diffDays(last, w.date) > 10;
    })
    .sort((a, b) => b.priority - a.priority);
  const chosen: Candidate[] = [];
  const subjects = new Map<string, number>();
  for (const c of pool) {
    if (chosen.length >= count) break;
    // At most two questions about the same player.
    if (c.subject && (subjects.get(c.subject) ?? 0) >= 2) continue;
    chosen.push(c);
    if (c.subject) subjects.set(c.subject, (subjects.get(c.subject) ?? 0) + 1);
  }
  const used = new Set<string>();
  const questions = chosen.map((c) => {
    const j = pickJournalist(w, c.roles, used, rng);
    const made = c.make(j, rng);
    return { topic: c.topic, journalistId: j?.id ?? null, question: made.question, subjectPlayerId: c.subject, storylineKey: c.storylineKey, eventKey: c.eventKey, challenge: c.challenge ?? null, options: made.options };
  });
  return {
    dedupeKey: trigger.key,
    kind: trigger.kind,
    title: trigger.title,
    context: trigger.context,
    date: w.date,
    expiresOn: addDays(w.date, Math.max(1, w.settings.pressExpiryDays)),
    triggerKeys: trigger.triggerKeys,
    gameId: trigger.game?.id ?? null,
    questions,
  };
}

/** The press conference to call today, if any. */
export function planPressConference(w: InteractionWorld, opts: PressPlanOptions): PressPlan | null {
  if (opts.conferenceToday) return null;
  const trigger = findTrigger(w, opts);
  if (!trigger) return null;
  const plan = assemble(w, trigger, opts, trigger.key);
  return plan.questions.length ? plan : null;
}

/** The end-of-season conference (called when the user wraps up the season). */
export function planSeasonEndConference(w: InteractionWorld, opts: PressPlanOptions): PressPlan | null {
  const key = `press:seasonend:${w.seasonId}`;
  if (opts.existing.has(key) || w.settings.pressConferenceFrequency <= 0) return null;
  const T = w.team.short;
  const trigger: Trigger = { kind: "SEASON_END", key, title: "End-of-season press conference", context: `The ${w.seasonYear} season is over for the ${T} (${recordText(w)}).`, game: null, triggerKeys: [], main: [] };
  return assemble(w, trigger, { ...opts, recentTopics: new Map() }, key);
}

/** Last game of the season so far (helper for callers that show context). */
export function lastLoggedGame(w: InteractionWorld): GameRecord | null {
  return sortGames(regularSeason(w.games)).at(-1) ?? null;
}
