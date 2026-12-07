/**
 * Front office meetings: the owner and the general manager.
 *
 * The owner calls the manager in as the season begins, when the club falls
 * short of what the owner expects, when the manager's job is in danger, when
 * things go well, and to talk money. The general manager brings up the trade
 * deadline, players in the last year of a contract, and whether the club
 * should push or change course. The manager can ask for a meeting too.
 *
 * Every meeting reacts to logged or derived facts (the record, owner
 * confidence, the trade deadline, a contract year). The owner's and the GM's
 * lines are fiction in the universe and never state a result, a statistic or
 * a transaction the user didn't log. A decision made here is the user's plan,
 * not a move: this app never makes a trade or signs a player, and it has no
 * access to the game's budget. A commitment (buying at the deadline, a
 * winning record by a date, extending a player) is remembered and later
 * judged against what the user logs.
 *
 * Meetings are private: nothing is published. What they change is owner
 * confidence.
 *
 * Pure: the same world and the same reply give the same result.
 */
import { BUDGET_LEVELS, DESIGNATIONS, OWNER_EXPECTATIONS, OWNER_EXPECTED_PCT, ROLES, type BudgetLevel, type Designation, type OwnerExpectation, type Role } from "@/lib/domain/enums";
import type { PlayerInfo } from "@/lib/engine/events/types";
import type { MetricChangeDraft } from "@/lib/engine/metrics/consequences";
import type { ArcEvent } from "@/lib/engine/storylines/types";
import { regularSeason } from "@/lib/stats/types";
import { addDays, diffDays, formatMonthDay } from "@/lib/util/dates";
import { createRng, type Rng } from "@/lib/util/rng";
import type { InteractionWorld } from "../interactions/world";

export const MEETING_TYPES = {
  SEASON_OUTLOOK: "Expectations for the season",
  OWNER_CONCERN: "The owner is concerned",
  HOT_SEAT: "Your job is on the line",
  OWNER_PRAISE: "The owner is pleased",
  BUDGET: "Payroll and budget",
  STATE_OF_TEAM: "State of the team",
  DEADLINE_PLAN: "Trade deadline plan",
  EXTENSION: "A contract extension",
  DIRECTION: "Rebuild or compete",
} as const;
export type MeetingType = keyof typeof MEETING_TYPES;

export type Participant = "OWNER" | "GM";

export const MEETING_PARTICIPANTS: Record<MeetingType, Participant> = {
  SEASON_OUTLOOK: "OWNER",
  OWNER_CONCERN: "OWNER",
  HOT_SEAT: "OWNER",
  OWNER_PRAISE: "OWNER",
  BUDGET: "OWNER",
  STATE_OF_TEAM: "OWNER",
  DEADLINE_PLAN: "GM",
  EXTENSION: "GM",
  DIRECTION: "GM",
};

/** Meetings the manager can ask for. */
export const MANAGER_STARTED_MEETINGS = ["STATE_OF_TEAM", "BUDGET", "DEADLINE_PLAN", "EXTENSION", "DIRECTION"] as const satisfies readonly MeetingType[];

export const MEETING_APPROACHES = {
  ACCOUNTABLE: "Took responsibility",
  CONFIDENT: "Confident",
  HONEST: "Straight talk",
  DEFLECT: "Deflected",
  DEFIANT: "Pushed back",
  ASK_HELP: "Asked for help",
  ASK_PATIENCE: "Asked for patience",
  HUMBLE: "Credited others",
  DEFER: "Left it to them",
} as const;
export type MeetingApproach = keyof typeof MEETING_APPROACHES;

/** What a meeting decides, by topic. */
export const DECISIONS = {
  DEADLINE: { BUY: "Buy", SELL: "Sell", STAND_PAT: "Stand pat", LISTEN: "Listen to offers" },
  BUDGET: { ADD: "Asked for more payroll", HOLD: "Keep payroll where it is", CUT: "Offered to cut payroll" },
  EXTENSION: { EXTEND: "Extend now", WAIT: "Wait until the offseason", SHOP: "See what the market says", LET_WALK: "Let the player go" },
  DIRECTION: { COMPETE: "Push to compete", STAY: "Stay the course", RETOOL: "Retool on the fly", REBUILD: "Rebuild" },
} as const;
export type DecisionTopic = keyof typeof DECISIONS;
export const DECISION_VALUES = ["BUY", "SELL", "STAND_PAT", "LISTEN", "ADD", "HOLD", "CUT", "EXTEND", "WAIT", "SHOP", "LET_WALK", "COMPETE", "STAY", "RETOOL", "REBUILD"] as const;
export type DecisionValue = (typeof DECISION_VALUES)[number];

export interface Decision {
  topic: DecisionTopic;
  value: DecisionValue;
}

/** The decision a meeting type is about (none for the owner's general meetings). */
export const DECISION_TOPIC: Partial<Record<MeetingType, DecisionTopic>> = {
  BUDGET: "BUDGET",
  DEADLINE_PLAN: "DEADLINE",
  EXTENSION: "EXTENSION",
  DIRECTION: "DIRECTION",
};

export function decisionLabel(d: Decision): string {
  return (DECISIONS[d.topic] as Record<string, string>)[d.value] ?? d.value;
}

/**
 * Commitments a meeting can carry. All but OTHER are judged against logged
 * facts (trades, an extension, the record, the season's result); OTHER is
 * yours to mark.
 */
export const COMMITMENT_CLAIMS = ["BUY_AT_DEADLINE", "SELL_AT_DEADLINE", "STAND_PAT", "WINNING_RECORD", "GUARANTEE_PLAYOFFS", "EXTEND_PLAYER", "OTHER"] as const;
export type CommitmentClaim = (typeof COMMITMENT_CLAIMS)[number];
export const CHECKED_COMMITMENTS: ReadonlySet<string> = new Set(COMMITMENT_CLAIMS.filter((c) => c !== "OTHER"));

export interface CommitmentSpec {
  claim: CommitmentClaim;
  dueDate: string;
}

export interface MeetingOption {
  id: string;
  approach: MeetingApproach;
  text: string;
  decision: Decision | null;
  commitment: CommitmentSpec | null;
}

export interface MeetingPlan {
  dedupeKey: string;
  type: MeetingType;
  participant: Participant;
  variant: string | null;
  subjectPlayerId: string | null;
  title: string;
  /** What the owner or the GM says to open (fiction). */
  prompt: string;
  /** The facts behind it, in plain words. */
  context: string;
  options: MeetingOption[];
  /** The event it reacts to; if that event is corrected away, a waiting meeting is withdrawn. */
  sourceKey: string | null;
  date: string;
  expiresOn: string;
  startedBy: "FRONT_OFFICE" | "MANAGER";
}

export const MEETING_EXPIRY_DAYS = 3;
/** Days between meetings the front office calls (a job in danger excepted). */
const COOLDOWN_DAYS = 7;

/** What a meeting was about, for storyline notes ("met with X about ..."). */
export function meetingTopic(type: MeetingType, subjectName: string | null): string {
  switch (type) {
    case "SEASON_OUTLOOK":
      return "the season ahead";
    case "OWNER_CONCERN":
      return "the club's record";
    case "HOT_SEAT":
      return "the manager's job";
    case "OWNER_PRAISE":
      return "how well the club is playing";
    case "BUDGET":
      return "payroll";
    case "STATE_OF_TEAM":
      return "the state of the team";
    case "DEADLINE_PLAN":
      return "the trade deadline";
    case "EXTENSION":
      return subjectName ? `${subjectName}'s contract` : "a contract extension";
    case "DIRECTION":
      return "the club's direction";
  }
}

// ---------------------------------------------------------------------------
// Reading the world

type Standing = "CONTENDING" | "MIDDLE" | "LOSING";

interface RecordLite {
  wins: number;
  losses: number;
}

function gamesPlayed(r: RecordLite): number {
  return r.wins + r.losses;
}

function pctOf(r: RecordLite): number {
  const n = gamesPlayed(r);
  return n ? r.wins / n : 0.5;
}

function ownerExpected(expectation: string): number {
  return OWNER_EXPECTED_PCT[expectation as OwnerExpectation] ?? 0.5;
}

/** Where the club stands, in broad strokes (early on, nobody knows yet). */
export function standingOf(r: RecordLite): Standing {
  if (gamesPlayed(r) < 20) return "MIDDLE";
  const p = pctOf(r);
  return p >= 0.53 ? "CONTENDING" : p <= 0.465 ? "LOSING" : "MIDDLE";
}

const SMALL_NUMBERS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
function words(n: number): string {
  return n >= 0 && n < SMALL_NUMBERS.length ? SMALL_NUMBERS[n] : String(n);
}
function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "Pat Rivera", or "the owner" mid-sentence when no name was set. */
function mid(name: string): string {
  return /^The /.test(name) ? `the ${name.slice(4)}` : name;
}

function recordLine(w: InteractionWorld): string {
  const { wins, losses, streak } = w.record;
  if (!gamesPlayed(w.record)) return "No games have been logged yet.";
  const run = Math.abs(streak) >= 3 ? `, with ${words(Math.abs(streak))} straight ${streak > 0 ? "wins" : "losses"}` : "";
  return `The club is ${wins}-${losses}${run}.`;
}

function expectationLine(w: InteractionWorld): string {
  const label = OWNER_EXPECTATIONS[w.ownerExpectation as OwnerExpectation] ?? w.ownerExpectation;
  return `${capitalize(mid(w.ownerName))}'s expectation: ${label}.`;
}

function inSeason(w: InteractionWorld): boolean {
  return w.phase === "REGULAR_SEASON" && w.date <= w.regularSeasonEnd;
}

/** Spring training or the regular season: the season's plans are still ahead. */
function seasonActive(phase: string, date: string, regularSeasonEnd: string): boolean {
  return phase === "PRESEASON" || (phase === "REGULAR_SEASON" && date <= regularSeasonEnd);
}

function beforeDeadline(w: InteractionWorld): boolean {
  return seasonActive(w.phase, w.date, w.regularSeasonEnd) && w.date <= w.tradeDeadline;
}

function pidOf(e: ArcEvent): string | null {
  const v = e.facts.playerId;
  return typeof v === "string" ? v : (e.playerIds[0] ?? null);
}

const HOT = new Set(["PLAYER_HOT", "HITTING_STREAK", "MULTI_HR_GAME", "BIG_HITTING_GAME", "HR_BURST", "POWER_PACE", "ACE_FORM", "QS_STREAK", "DOMINANT_START", "SCORELESS_STREAK", "SAVE_STREAK", "CARRYING_TEAM", "CLUTCH_RUN"]);
const KEY_ROLES = new Set(["STARTER", "ACE", "ROTATION", "CLOSER"]);
const ORG = new Set(["ACTIVE", "INJURED", "MINORS"]);

/** The player has had a hot stretch, a big game or a run of good outings in the last three weeks. */
export function playingWell(w: Pick<InteractionWorld, "date" | "events">, playerId: string): boolean {
  const from = addDays(w.date, -21);
  return w.events.some((e) => HOT.has(e.type) && e.date > from && e.date <= w.date && pidOf(e) === playerId);
}

/** A winning record within about a month, when the record can still get there. */
function winningRecordBy(w: InteractionWorld): CommitmentSpec | null {
  if (!inSeason(w)) return null;
  const due = addDays(w.date, 30) < w.regularSeasonEnd ? addDays(w.date, 30) : w.regularSeasonEnd;
  // About 0.87 games a day over a season.
  const gamesLeft = Math.floor(diffDays(w.date, due) * 0.87);
  const need = w.record.losses - w.record.wins + 1;
  return need >= 1 && need <= gamesLeft ? { claim: "WINNING_RECORD", dueDate: due } : null;
}

function playoffsBy(w: InteractionWorld): CommitmentSpec | null {
  return w.phase !== "POSTSEASON" && w.phase !== "OFFSEASON" && w.date < w.regularSeasonEnd ? { claim: "GUARANTEE_PLAYOFFS", dueDate: w.regularSeasonEnd } : null;
}

function deadlineCommitment(w: InteractionWorld, claim: "BUY_AT_DEADLINE" | "SELL_AT_DEADLINE" | "STAND_PAT"): CommitmentSpec | null {
  return beforeDeadline(w) ? { claim, dueDate: w.tradeDeadline } : null;
}

/** Before the season ends if there's season left, else within two months. */
function extensionDue(w: InteractionWorld): string {
  return seasonActive(w.phase, w.date, w.regularSeasonEnd) && w.date < w.regularSeasonEnd ? w.regularSeasonEnd : addDays(w.date, 60);
}

// ---------------------------------------------------------------------------
// Situations

interface Situation {
  type: MeetingType;
  priority: number;
  anchor: string;
  context: string;
  subjectPlayerId?: string | null;
  sourceKey?: string | null;
  /** SPEND | CUT | ASK for budget talks, PUSH | RETOOL | ASK for direction talks. */
  variant?: string | null;
}

function situations(w: InteractionWorld): Situation[] {
  const out: Situation[] = [];
  const n = gamesPlayed(w.record);
  const p = pctOf(w.record);
  const exp = ownerExpected(w.ownerExpectation);
  const conf = w.org.ownerConfidence;
  const logged = regularSeason(w.games).length;
  const month = w.date.slice(0, 7);

  // As tracking begins: what the owner expects.
  if ((w.phase === "PRESEASON" || inSeason(w)) && logged <= 3) {
    const plan = `The club's plan: ${DESIGNATIONS[w.designation] ?? w.designation}.`;
    out.push({ type: "SEASON_OUTLOOK", priority: 85, anchor: w.seasonId, context: [expectationLine(w), plan, n ? recordLine(w) : null].filter(Boolean).join(" ") });
  }
  if (!inSeason(w)) return out;

  if (w.hotSeatLevel >= 2) {
    out.push({ type: "HOT_SEAT", priority: 95, anchor: `${w.seasonId}:hs${w.hotSeatLevel}`, context: `${recordLine(w)} Owner confidence is down to ${conf}/100.` });
  }
  if (n >= 15 && p <= exp - 0.04 && conf < 55) {
    out.push({ type: "OWNER_CONCERN", priority: 80, anchor: `${w.seasonId}:${month}`, context: `${recordLine(w)} ${expectationLine(w)} Owner confidence: ${conf}/100.` });
  }
  const streak = w.events.filter((e) => e.type === "WIN_STREAK" && Number(e.facts.length) >= 7 && e.date > addDays(w.date, -3) && e.date <= w.date).at(-1);
  if (streak || (n >= 20 && p >= exp + 0.05 && conf >= 65)) {
    const length = Number(streak?.facts.length ?? 0);
    // The record line already names a streak that's still going.
    const why = !streak ? `That's ahead of what ${mid(w.ownerName)} expected.` : w.record.streak >= length ? null : `The club won ${words(length)} straight this week.`;
    out.push({
      type: "OWNER_PRAISE",
      priority: 45,
      anchor: streak ? streak.dedupeKey : `${w.seasonId}:${month}`,
      context: [recordLine(w), why].filter(Boolean).join(" "),
      sourceKey: streak?.dedupeKey ?? null,
    });
  }
  if (beforeDeadline(w) && diffDays(w.date, w.tradeDeadline) <= 12) {
    out.push({ type: "DEADLINE_PLAN", priority: 75, anchor: w.seasonId, context: `${recordLine(w)} The trade deadline is ${formatMonthDay(w.tradeDeadline)}.` });
  }
  if (n >= 30 && beforeDeadline(w)) {
    const budget = (BUDGET_LEVELS[w.budgetLevel as BudgetLevel] ?? w.budgetLevel).toLowerCase();
    if ((w.ownerStyle === "WIN_AT_ALL_COSTS" || w.ownerStyle === "DEMANDING") && p >= exp - 0.01 && diffDays(w.date, w.tradeDeadline) <= 21) {
      out.push({ type: "BUDGET", priority: 55, anchor: w.seasonId, variant: "SPEND", context: `${recordLine(w)} The trade deadline is ${formatMonthDay(w.tradeDeadline)}. The budget is set to ${budget}.` });
    } else if (w.ownerStyle === "FRUGAL" && p < 0.47) {
      out.push({ type: "BUDGET", priority: 55, anchor: w.seasonId, variant: "CUT", context: `${recordLine(w)} The budget is set to ${budget}, and ${mid(w.ownerName)} watches every dollar.` });
    }
  }
  for (const e of w.events) {
    if (e.type !== "CONTRACT_YEAR") continue;
    const pid = pidOf(e);
    const pl = pid ? w.players.get(pid) : undefined;
    if (!pid || !pl || !ORG.has(pl.rosterStatus) || pl.contractExpiresAfter !== w.seasonYear) continue;
    if (w.events.some((x) => x.type === "CONTRACT_EXTENDED" && pidOf(x) === pid)) continue;
    const hot = e.facts.trend === "UP" || playingWell(w, pid);
    if (!hot && !KEY_ROLES.has(pl.role)) continue;
    out.push({
      type: "EXTENSION",
      priority: 60,
      anchor: `${w.seasonId}:${pid}`,
      subjectPlayerId: pid,
      sourceKey: e.dedupeKey,
      context: `${pl.name} (${ROLES[pl.role as Role] ?? pl.role}) is in the final year of a contract${hot ? " and has been playing well" : ""}.`,
    });
  }
  if (n >= 40 && beforeDeadline(w)) {
    const plan = (DESIGNATIONS[w.designation] ?? w.designation).toLowerCase();
    if ((w.designation === "REBUILD" || w.designation === "DEVELOPING") && p >= 0.55) {
      out.push({ type: "DIRECTION", priority: 50, anchor: `${w.seasonId}:PUSH`, variant: "PUSH", context: `${recordLine(w)} The club's plan going in: ${plan}.` });
    } else if ((w.designation === "CONTENDER" || w.designation === "WIN_NOW") && p <= 0.45) {
      out.push({ type: "DIRECTION", priority: 50, anchor: `${w.seasonId}:RETOOL`, variant: "RETOOL", context: `${recordLine(w)} The club's plan going in: ${plan}.` });
    }
  }
  return out;
}

export interface MeetingPlanOptions {
  existing: ReadonlySet<string>;
  /** The owner or the GM already has a meeting waiting (one at a time each). */
  pendingParticipants: ReadonlySet<Participant>;
  /** The front office already called a meeting today. */
  requestedToday: boolean;
  /** The last day the front office called a meeting. */
  lastCalled: string | null;
}

/**
 * The meeting the owner or the GM calls today, if any: at most one a day and
 * one waiting per person, about a week apart. Pressing matters (the season
 * starting, the record falling short, the manager's job, the deadline)
 * always come up; others come up some days and not others.
 */
export function planMeeting(w: InteractionWorld, opts: MeetingPlanOptions): MeetingPlan | null {
  if (opts.requestedToday) return null;
  if (w.phase === "OFFSEASON" || w.phase === "POSTSEASON") return null;
  const pool = situations(w)
    .filter((s) => !opts.existing.has(`meet:${s.type}:${s.anchor}`) && !opts.pendingParticipants.has(MEETING_PARTICIPANTS[s.type]))
    .filter((s) => s.priority >= 90 || !opts.lastCalled || diffDays(opts.lastCalled, w.date) >= COOLDOWN_DAYS)
    .sort((a, b) => b.priority - a.priority || (a.anchor < b.anchor ? -1 : 1));
  if (!pool.length) return null;
  if (pool[0].priority >= 70) return toPlan(w, pool[0], "FRONT_OFFICE");
  const rng = createRng("meeting-day", w.seed, w.date);
  if (!rng.chance(0.35)) return null;
  return toPlan(w, rng.weighted(pool.slice(0, 3), (x) => x.priority), "FRONT_OFFICE");
}

/**
 * A meeting the manager asks for. The deadline plan needs the deadline still
 * ahead, an extension talk needs a player in the organization; the rest
 * always work.
 */
export function managerMeeting(w: InteractionWorld, type: MeetingType, subjectPlayerId: string | null, anchor: string): MeetingPlan | { error: string } {
  if (!(MANAGER_STARTED_MEETINGS as readonly string[]).includes(type)) return { error: "That isn't a meeting you can ask for." };
  let context: string;
  let variant: string | null = null;
  let subject: string | null = null;
  switch (type) {
    case "STATE_OF_TEAM":
      context = `${recordLine(w)} ${expectationLine(w)} Owner confidence: ${w.org.ownerConfidence}/100.`;
      break;
    case "BUDGET":
      variant = "ASK";
      context = `${recordLine(w)} The budget is set to ${(BUDGET_LEVELS[w.budgetLevel as BudgetLevel] ?? w.budgetLevel).toLowerCase()}.`;
      break;
    case "DEADLINE_PLAN":
      if (w.phase === "PRESEASON") return { error: "Deadline plans wait until the season is underway." };
      if (!beforeDeadline(w)) return { error: "The trade deadline has passed." };
      context = `${recordLine(w)} The trade deadline is ${formatMonthDay(w.tradeDeadline)}.`;
      break;
    case "EXTENSION": {
      if (!subjectPlayerId) return { error: "Pick the player to talk about." };
      const p = w.players.get(subjectPlayerId);
      if (!p || !ORG.has(p.rosterStatus)) return { error: "That player isn't in your organization." };
      subject = p.id;
      const term = p.contractExpiresAfter === w.seasonYear ? " is in the final year of a contract." : p.contractExpiresAfter ? ` is signed through ${p.contractExpiresAfter}.` : ".";
      context = `${p.name} (${ROLES[p.role as Role] ?? p.role})${term}`;
      break;
    }
    case "DIRECTION":
      variant = "ASK";
      context = `${recordLine(w)} The club's plan: ${DESIGNATIONS[w.designation] ?? w.designation}.`;
      break;
    default:
      return { error: "That isn't a meeting you can ask for." };
  }
  return toPlan(w, { type, priority: 0, anchor: subject ? `${anchor}:${subject}` : anchor, context, variant, subjectPlayerId: subject }, "MANAGER");
}

// ---------------------------------------------------------------------------
// Words

function title(w: InteractionWorld, s: Situation, startedBy: "FRONT_OFFICE" | "MANAGER"): string {
  const owner = w.ownerName;
  const gm = w.gmName;
  const subject = s.subjectPlayerId ? (w.players.get(s.subjectPlayerId)?.name ?? "a player") : "a player";
  switch (s.type) {
    case "SEASON_OUTLOOK":
      return `${owner} wants to talk about the season`;
    case "OWNER_CONCERN":
      return `${owner} is concerned about the record`;
    case "HOT_SEAT":
      return `${owner} calls you in`;
    case "OWNER_PRAISE":
      return `${owner} is pleased`;
    case "BUDGET":
      return s.variant === "SPEND" ? `${owner} wants to talk about spending` : s.variant === "CUT" ? `${owner} wants to talk about payroll` : `Payroll, with ${mid(owner)}`;
    case "STATE_OF_TEAM":
      return `A meeting with ${mid(owner)}`;
    case "DEADLINE_PLAN":
      return startedBy === "MANAGER" ? `Deadline plans, with ${mid(gm)}` : `${gm} wants the deadline plan`;
    case "EXTENSION":
      return startedBy === "MANAGER" ? `${subject}'s contract, with ${mid(gm)}` : `${gm} asks about ${subject}'s contract`;
    case "DIRECTION":
      return s.variant === "PUSH" ? `${gm} asks whether to push` : s.variant === "RETOOL" ? `${gm} asks whether to change course` : `The club's direction, with ${mid(gm)}`;
  }
}

function opening(w: InteractionWorld, s: Situation, rng: Rng, startedBy: "FRONT_OFFICE" | "MANAGER"): string {
  const { wins, losses, streak } = w.record;
  const conf = w.org.ownerConfidence;
  const subject = s.subjectPlayerId ? w.players.get(s.subjectPlayerId) : undefined;
  switch (s.type) {
    case "SEASON_OUTLOOK": {
      const line = {
        CHAMPIONSHIP: "I'll keep this simple. I expect a championship, and anything less is a disappointment.",
        DIVISION_TITLE: "I want this division. That's the bar.",
        PLAYOFFS: "This club should be playing in October. That's what I expect.",
        WINNING_RECORD: "I want a winning season. Show me we're moving in the right direction.",
        PATIENT: "I know this will take time. What I want to see is the young players growing.",
      }[w.ownerExpectation as OwnerExpectation] ?? "Tell me what kind of season this is going to be.";
      return gamesPlayed(w.record) ? `We're ${wins}-${losses}. ${line}` : line;
    }
    case "OWNER_CONCERN":
      if (streak <= -3) return `${capitalize(words(-streak))} straight losses. I want to hear how you plan to stop this.`;
      return rng.pick([`${wins}-${losses}. That's not what I expected from this club. What's going on?`, `I've been watching, and ${wins}-${losses} isn't good enough. Talk to me.`]);
    case "HOT_SEAT":
      return w.hotSeatLevel >= 3 ? "I'll be direct. If this doesn't turn around soon, I'll have to make a change." : "There's a lot of noise about this club, and I'm starting to share it. Convince me.";
    case "OWNER_PRAISE":
      if (s.sourceKey && streak >= 3) return `${capitalize(words(streak))} straight wins. I like what I'm seeing.`;
      return rng.pick([`${wins}-${losses}. This is what I hoped to see. Good work.`, "I wanted to tell you in person: good work. Keep it going."]);
    case "BUDGET":
      if (s.variant === "SPEND") return "If we're in this, I'm willing to spend. Tell me what this team needs.";
      if (s.variant === "CUT") return "Payroll is too high for where this club is. I want to see it come down.";
      return conf >= 60 ? "You wanted to talk about money. I'm listening." : "Money. I had a feeling. Go ahead.";
    case "STATE_OF_TEAM":
      return conf >= 65 ? "Good to see you. From where I sit, things are going well." : conf >= 45 ? "Come in. What's on your mind?" : "Good. I was going to call you in anyway.";
    case "DEADLINE_PLAN":
      return startedBy === "MANAGER" ? `The deadline is ${formatMonthDay(w.tradeDeadline)}. What are you thinking?` : `The deadline is ${formatMonthDay(w.tradeDeadline)}. Are we buying, selling or standing pat?`;
    case "EXTENSION": {
      const name = subject?.name ?? "The player";
      if (subject?.contractExpiresAfter === w.seasonYear) return `${name} is in the last year of the deal. Do we try to get an extension done now?`;
      return `You wanted to talk about ${name}'s contract. What are you thinking?`;
    }
    case "DIRECTION":
      if (s.variant === "PUSH") return "We're ahead of where anyone expected. Do we push, or stick to the plan?";
      if (s.variant === "RETOOL") return "This isn't the season we planned for. Do we stay the course or change direction?";
      return "Where do you see this club going?";
  }
}

function opt(id: string, approach: MeetingApproach, text: string, decision: Decision | null = null, commitment: CommitmentSpec | null = null): MeetingOption {
  return { id, approach, text, decision, commitment };
}

/** The commitment offered when the record is short: a winning record if it can still get there, else the playoffs if it's already winning. */
function turnaroundOption(w: InteractionWorld, id: string, hot: boolean): MeetingOption {
  const record = w.record.wins > w.record.losses ? null : winningRecordBy(w);
  if (record) return opt(id, "CONFIDENT", `Give me a month. We'll be over .500 by ${formatMonthDay(record.dueDate)}.`, null, record);
  const playoffs = w.record.wins > w.record.losses ? playoffsBy(w) : null;
  if (playoffs) return opt(id, "CONFIDENT", "We'll get this right. This club is going to make the playoffs.", null, playoffs);
  return opt(id, "CONFIDENT", hot ? "I believe in this team. We'll turn it around." : "This team is better than its record. It's going to turn.");
}

function options(w: InteractionWorld, s: Situation): MeetingOption[] {
  const ids = "abcdefg";
  const list: Array<Omit<MeetingOption, "id">> = [];
  const add = (o: MeetingOption | null) => {
    if (o) list.push({ approach: o.approach, text: o.text, decision: o.decision, commitment: o.commitment });
  };
  const subject = s.subjectPlayerId ? w.players.get(s.subjectPlayerId) : undefined;
  const last = subject?.lastName ?? "them";
  const young = w.designation === "REBUILD" || w.designation === "DEVELOPING" || w.ownerExpectation === "PATIENT";
  const playoffs = playoffsBy(w);
  switch (s.type) {
    case "SEASON_OUTLOOK":
      add(
        opt(
          "",
          "HONEST",
          {
            REBUILD: "Honestly, this is a building year. Judge us on how the young players develop.",
            DEVELOPING: "We're a club on the rise. I expect us to be better than people think.",
            CONTENDER: "We have a real team. I expect us to be in the race all year.",
            WIN_NOW: "This roster is built to win now, and that's how we should be judged.",
          }[w.designation as Designation] ?? "We have work to do, but the pieces are there.",
        ),
      );
      add(opt("", "ACCOUNTABLE", "Hold me to that standard. I'm ready for it."));
      if (playoffs) add(opt("", "CONFIDENT", "We'll be playing in October. You have my word.", null, playoffs));
      add(young ? opt("", "ASK_PATIENCE", "Some of this will take time. I need you to be patient with the young players.") : opt("", "ASK_HELP", "We're close. If we're in it at the deadline, I'd like room to add."));
      add(opt("", "HUMBLE", "It starts with the players. My job is to put them in a position to succeed."));
      break;
    case "OWNER_CONCERN":
      add(opt("", "ACCOUNTABLE", "It's on me. I'll make whatever changes this team needs."));
      add(opt("", "HONEST", "We haven't played well enough. The talent is there, but the results aren't, and I know it."));
      add(turnaroundOption(w, "", false));
      add(opt("", "ASK_HELP", "We need help. This roster has holes the front office has to address."));
      add(opt("", "DEFLECT", "We've had bad luck. A few breaks go our way and this looks different."));
      add(opt("", "DEFIANT", "With respect, I know what I'm doing. Let me do my job."));
      break;
    case "HOT_SEAT":
      add(opt("", "ACCOUNTABLE", "I understand. No excuses. Judge me on what happens next."));
      add(turnaroundOption(w, "", true));
      add(opt("", "ASK_PATIENCE", "Changing managers won't fix this. Give the plan time to work."));
      add(opt("", "DEFLECT", "Look at the bad breaks we've had. It isn't all on the dugout."));
      add(opt("", "DEFIANT", "If you want to make a change, make it. I'm not going to manage scared."));
      break;
    case "OWNER_PRAISE":
      add(opt("", "HUMBLE", "The players deserve the credit. They've earned all of it."));
      add(opt("", "CONFIDENT", "We're just getting started."));
      add(opt("", "HONEST", "It's been a good stretch. There's still a long way to go."));
      if (beforeDeadline(w)) add(opt("", "ASK_HELP", "If you want to keep this going, give us room to add at the deadline."));
      if (playoffs) add(opt("", "CONFIDENT", "We're going to the playoffs. Count on it.", null, playoffs));
      break;
    case "BUDGET":
      if (s.variant === "SPEND") {
        add(opt("", "ASK_HELP", "Let's use it. The right addition could change this team.", { topic: "BUDGET", value: "ADD" }, deadlineCommitment(w, "BUY_AT_DEADLINE")));
        add(opt("", "HONEST", "I like this group as it is. I don't want to give up the future for a rental.", { topic: "BUDGET", value: "HOLD" }));
        add(opt("", "DEFER", "That's the GM's call. I'll work with whoever we bring in."));
      } else if (s.variant === "CUT") {
        add(opt("", "ACCOUNTABLE", beforeDeadline(w) ? "Understood. We'll look at moving salary before the deadline." : "Understood. We'll look at moving salary.", { topic: "BUDGET", value: "CUT" }, deadlineCommitment(w, "SELL_AT_DEADLINE")));
        add(opt("", "ASK_PATIENCE", "Cutting payroll now would send the wrong message to the clubhouse. Give it some time.", { topic: "BUDGET", value: "HOLD" }));
        add(opt("", "DEFIANT", "Cut payroll and you'll get fewer wins. That's the trade-off.", { topic: "BUDGET", value: "HOLD" }));
      } else {
        add(opt("", "ASK_HELP", "We're a piece or two away. I need room to add.", { topic: "BUDGET", value: "ADD" }));
        add(opt("", "HONEST", "I'm comfortable with where payroll is. I wanted you to hear that from me.", { topic: "BUDGET", value: "HOLD" }));
        add(opt("", "ACCOUNTABLE", "If money's tight, I can work with less.", { topic: "BUDGET", value: "CUT" }));
      }
      break;
    case "STATE_OF_TEAM": {
      const exp = ownerExpected(w.ownerExpectation);
      const p = pctOf(w.record);
      const read =
        gamesPlayed(w.record) < 10
          ? "it's early, and the work has been good."
          : p >= exp + 0.03
            ? "we're ahead of where we expected to be."
            : p <= exp - 0.03
              ? "we're short of where we want to be, and I know it."
              : "we're about where we expected to be.";
      add(opt("", "HONEST", `Here's where we are: ${read}`));
      add(opt("", "CONFIDENT", "We're headed in the right direction."));
      add(opt("", "ASK_HELP", "We could use more help on the roster."));
      if (young) add(opt("", "ASK_PATIENCE", "The young players need time. Stay with the plan."));
      if (playoffs && inSeason(w)) add(opt("", "CONFIDENT", "We'll be in the playoffs. You can count on it.", null, playoffs));
      add(opt("", "HUMBLE", "The players have done the work. I'm just trying to keep it going."));
      break;
    }
    case "DEADLINE_PLAN":
      add(opt("", "CONFIDENT", "We're buying. Find me a difference-maker.", { topic: "DEADLINE", value: "BUY" }, deadlineCommitment(w, "BUY_AT_DEADLINE")));
      add(opt("", "HONEST", "We're selling. Get what you can for the veterans.", { topic: "DEADLINE", value: "SELL" }, deadlineCommitment(w, "SELL_AT_DEADLINE")));
      add(opt("", "CONFIDENT", "We stand pat. I believe in this group.", { topic: "DEADLINE", value: "STAND_PAT" }, deadlineCommitment(w, "STAND_PAT")));
      add(opt("", "DEFER", "Listen on everyone, but don't force anything.", { topic: "DEADLINE", value: "LISTEN" }));
      break;
    case "EXTENSION":
      add(opt("", "CONFIDENT", `Get it done. We want ${last} here long-term.`, { topic: "EXTENSION", value: "EXTEND" }, { claim: "EXTEND_PLAYER", dueDate: extensionDue(w) }));
      add(opt("", "HONEST", "Let's wait until after the season and see where things stand.", { topic: "EXTENSION", value: "WAIT" }));
      if (beforeDeadline(w)) add(opt("", "HONEST", `See what the market says for ${last} before the deadline.`, { topic: "EXTENSION", value: "SHOP" }));
      add(opt("", "HONEST", `We won't be able to keep ${last}. Let's plan for life after.`, { topic: "EXTENSION", value: "LET_WALK" }));
      break;
    case "DIRECTION":
      add(opt("", "CONFIDENT", "We push. This group can win now.", { topic: "DIRECTION", value: "COMPETE" }));
      add(opt("", "HONEST", "We stay the course. One season doesn't change the plan.", { topic: "DIRECTION", value: "STAY" }));
      add(opt("", "HONEST", "We retool on the fly: keep the core and move what doesn't fit.", { topic: "DIRECTION", value: "RETOOL" }));
      add(opt("", "HONEST", "We tear it down and build it the right way.", { topic: "DIRECTION", value: "REBUILD" }));
      break;
  }
  return list.map((o, i) => ({ id: ids[i], ...o }));
}

function toPlan(w: InteractionWorld, s: Situation, startedBy: "FRONT_OFFICE" | "MANAGER"): MeetingPlan {
  const rng = createRng("meeting", w.seed, s.type, s.anchor);
  return {
    dedupeKey: `meet:${s.type}:${s.anchor}`,
    type: s.type,
    participant: MEETING_PARTICIPANTS[s.type],
    variant: s.variant ?? null,
    subjectPlayerId: s.subjectPlayerId ?? null,
    title: title(w, s, startedBy),
    prompt: opening(w, s, rng, startedBy),
    context: s.context,
    options: options(w, s),
    sourceKey: s.sourceKey ?? null,
    date: w.date,
    expiresOn: addDays(w.date, MEETING_EXPIRY_DAYS),
    startedBy,
  };
}

// ---------------------------------------------------------------------------
// Reading the manager's own words

/** Curly apostrophes read like straight ones. */
const plain = (text: string) => text.replace(/[‘’]/g, "'");

/** True when the words say it and don't negate it just before ("not selling", "won't trade"). */
function says(text: string, re: RegExp): boolean {
  const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : `${re.flags}g`);
  for (const m of text.matchAll(g)) {
    const before = text.slice(Math.max(0, (m.index ?? 0) - 30), m.index ?? 0).toLowerCase();
    if (/\b(not|don't|dont|won't|wont|never|isn't|aren't|can't|cannot|shouldn't|without|no(?!\s+(doubt|question|matter)\b))\s+(\w+\s+){0,2}$/.test(before)) continue;
    return true;
  }
  return false;
}

const TONE_RULES: Array<[MeetingApproach, RegExp]> = [
  ["DEFIANT", /\b(with (all )?(due )?respect|let me do my job|i know what i'?m doing|my way|if you want to (make a change|fire me|cut)|not your call|stay out of|(not going to|won't|refuse to) manage (scared|afraid))\b/i],
  ["DEFER", /\b(your call|up to you|(the )?gm'?s call|whatever you (decide|think)|leave (it|that) (to|with) you|you decide|you tell me)\b/i],
  ["ACCOUNTABLE", /\b(on me|my fault|i own (it|this|that)|my responsibility|take (full )?responsibility|judge me|no excuses|i('ll| will) fix)\b/i],
  ["DEFLECT", /\b(bad luck|unlucky|(the )?umpires?|bad breaks|not (my|our) fault|out of (my|our) (hands|control)|bad bounces)\b/i],
  ["HUMBLE", /\b(players deserve|credit (goes )?to|the players (have )?(earned|done)|all (on|about) the players|they('ve| have) earned)\b/i],
  ["ASK_PATIENCE", /\b(patien(t|ce)|give (me|us|it|them) (time|a month|a few weeks|until)|needs? time|takes? time|stay with (the|this) plan|trust the (plan|process))\b/i],
  ["ASK_HELP", /\b(need (help|reinforcements|an? (arm|bat|starter|reliever|pitcher|closer|catcher|hitter|piece|upgrade))|more (payroll|money|budget)|room to add|holes|reinforcements|upgrade)\b/i],
  ["CONFIDENT", /\b(we('ll| will) (win|turn|be|get|make)|i believe|count on|trust me|guarantee|we('re| are) (going|better|a playoff|the best)|just getting started)\b/i],
];

const DECISION_RULES: Record<DecisionTopic, Array<[DecisionValue, RegExp]>> = {
  DEADLINE: [
    ["SELL", /\b(sell(ing|ers)?|move (the )?veterans|get what (you|we) can|blow it up|cash in)\b/i],
    ["BUY", /\b(buy(ing|ers)?|acquire|go get|add (a|an|another|some|pieces?|help)|difference[- ]maker|reinforcements|upgrade)\b/i],
    ["STAND_PAT", /\b(stand(ing)? pat|no (trades|moves|deals)|keep (this|the) group|stay put|stick with (this|the) group)\b/i],
    ["LISTEN", /\b(listen|open to (anything|offers)|see what('s| is) out there|explore)\b/i],
  ],
  BUDGET: [
    ["CUT", /\b(cut (payroll|salary|costs?)|shed salary|move salary|lower (the )?payroll|trim (payroll|salary)|work with less)\b/i],
    ["ADD", /\b(more (money|payroll|budget)|spend|room to add|add (salary|payroll|a|an|another)|go get|use it)\b/i],
    ["HOLD", /\b(where (it|payroll) is|work with what (we|i) have|within (the|our) budget|no need|comfortable with)\b/i],
  ],
  EXTENSION: [
    ["LET_WALK", /\b(let (\w+ )?walk|let (\w+ )?go|free agency|move on|can'?t afford|won'?t be able to keep|life after)\b/i],
    ["EXTEND", /\b(extend|extension|lock (\w+ )?up|get it done|long[- ]term|sign (\w+ )?(now|up))\b/i],
    ["SHOP", /\b(shop|trade|market|see what (\w+ )?(could|would|will) (get|bring|fetch)|listen on)\b/i],
    ["WAIT", /\b(wait|after the season|offseason|hold off|later|revisit)\b/i],
  ],
  DIRECTION: [
    ["REBUILD", /\b(rebuild|tear (it )?down|start over|blow it up)\b/i],
    ["RETOOL", /\b(retool|reload|on the fly|reshape|tweak)\b/i],
    ["COMPETE", /\b(compete|push|go for it|win now|all in|chips in)\b/i],
    ["STAY", /\b(stay the course|stick (with|to) (the|our) plan|same plan|keep going|stay patient)\b/i],
  ],
};

/** What the reading of a reply needs to know about the meeting and the calendar. */
export interface ReadContext {
  type: MeetingType;
  date: string;
  phase: string;
  tradeDeadline: string;
  regularSeasonEnd: string;
}

export function readContext(w: Pick<InteractionWorld, "date" | "phase" | "tradeDeadline" | "regularSeasonEnd">, type: MeetingType): ReadContext {
  return { type, date: w.date, phase: w.phase, tradeDeadline: w.tradeDeadline, regularSeasonEnd: w.regularSeasonEnd };
}

function ctxActive(ctx: ReadContext): boolean {
  return seasonActive(ctx.phase, ctx.date, ctx.regularSeasonEnd);
}

export interface MeetingReading {
  approach: MeetingApproach;
  decision: Decision | null;
  commitment: CommitmentSpec | null;
  source: "OPTION" | "RULES" | "AI";
}

const FUTURE = /\b(will|we'll|i'll|going to|gonna|promise|guarantee|my word|count on|mark my words)\b/i;
const PROMISE_WORDS = /\b(i promise|promise you|you have my word|i guarantee|guarantee it|mark my words)\b/i;

/** The decision the words make, for a meeting that decides something. */
export function decisionFrom(text: string, type: MeetingType): Decision | null {
  const topic = DECISION_TOPIC[type];
  if (!topic) return null;
  const t = plain(text);
  for (const [value, re] of DECISION_RULES[topic]) if (says(t, re)) return { topic, value };
  return null;
}

/**
 * The commitment the words make: a deadline plan or an extension told to
 * the GM, a winning record or the playoffs promised, or a promise the data
 * can't check (yours to mark). Null when nothing was committed to.
 */
/**
 * The commitment a decision carries on its own: telling the GM to buy, sell
 * or stand pat before the deadline, or to extend a player.
 */
export function decisionCommitment(ctx: ReadContext, decision: Decision | null): CommitmentSpec | null {
  if (!decision) return null;
  const beforeDl = ctxActive(ctx) && ctx.date <= ctx.tradeDeadline;
  if (decision.topic === "DEADLINE" && beforeDl) {
    if (decision.value === "BUY") return { claim: "BUY_AT_DEADLINE", dueDate: ctx.tradeDeadline };
    if (decision.value === "SELL") return { claim: "SELL_AT_DEADLINE", dueDate: ctx.tradeDeadline };
    if (decision.value === "STAND_PAT") return { claim: "STAND_PAT", dueDate: ctx.tradeDeadline };
  }
  if (decision.topic === "EXTENSION" && decision.value === "EXTEND") {
    const seasonLeft = ctxActive(ctx) && ctx.date < ctx.regularSeasonEnd;
    return { claim: "EXTEND_PLAYER", dueDate: seasonLeft ? ctx.regularSeasonEnd : addDays(ctx.date, 60) };
  }
  return null;
}

const SELL_WORDS = /\b(sell(ing|ers)?|move (the )?veterans|(move|shed|dump) (some )?salary|cash in)\b/i;
const BUY_WORDS = /\b(buy(ing|ers)?|acquire|go get|add (a|an|another|some|pieces?|help)|difference[- ]maker|reinforcements)\b/i;

export function commitmentFrom(text: string, ctx: ReadContext, decision: Decision | null): CommitmentSpec | null {
  const t = plain(text);
  const beforeDl = ctxActive(ctx) && ctx.date <= ctx.tradeDeadline;
  const seasonLeft = ctxActive(ctx) && ctx.date < ctx.regularSeasonEnd;
  const fromDecision = decisionCommitment(ctx, decision);
  if (fromDecision) return fromDecision;
  if (beforeDl && /\bdeadline\b/i.test(t) && FUTURE.test(t)) {
    if (says(t, SELL_WORDS)) return { claim: "SELL_AT_DEADLINE", dueDate: ctx.tradeDeadline };
    if (says(t, BUY_WORDS)) return { claim: "BUY_AT_DEADLINE", dueDate: ctx.tradeDeadline };
  }
  if (seasonLeft && says(t, /\b((over|above) \.?500|winning record)\b/i) && FUTURE.test(t)) {
    const plus30 = addDays(ctx.date, 30);
    // Before the season starts, "a winning record" means the season's.
    const due = ctx.phase === "PRESEASON" || /\bend of (the )?(season|year)\b/i.test(t) || plus30 > ctx.regularSeasonEnd ? ctx.regularSeasonEnd : plus30;
    return { claim: "WINNING_RECORD", dueDate: due };
  }
  if (seasonLeft && says(t, /\b(playoffs?|postseason|october)\b/i) && FUTURE.test(t)) return { claim: "GUARANTEE_PLAYOFFS", dueDate: ctx.regularSeasonEnd };
  if (PROMISE_WORDS.test(t)) return { claim: "OTHER", dueDate: addDays(ctx.date, 30) };
  return null;
}

export function readMeetingReply(text: string, ctx: ReadContext): MeetingReading {
  const t = plain(text);
  let approach: MeetingApproach = "HONEST";
  for (const [a, re] of TONE_RULES) {
    if (says(t, re)) {
      approach = a;
      break;
    }
  }
  const decision = decisionFrom(text, ctx.type);
  const commitment = commitmentFrom(text, ctx, decision);
  return { approach, decision, commitment, source: "RULES" };
}

// ---------------------------------------------------------------------------
// How it lands

export type Outcome = "POSITIVE" | "NEUTRAL" | "NEGATIVE";

const TONE_FIT: Record<MeetingType, Record<MeetingApproach, number>> = {
  SEASON_OUTLOOK: { ACCOUNTABLE: 1.5, CONFIDENT: 1.5, HONEST: 1.5, DEFLECT: -1, DEFIANT: -2, ASK_HELP: 0.5, ASK_PATIENCE: 0.5, HUMBLE: 0.5, DEFER: 0 },
  OWNER_CONCERN: { ACCOUNTABLE: 2, CONFIDENT: 0.5, HONEST: 1.5, DEFLECT: -2, DEFIANT: -3, ASK_HELP: 0, ASK_PATIENCE: -0.5, HUMBLE: 0, DEFER: -1 },
  HOT_SEAT: { ACCOUNTABLE: 2, CONFIDENT: 0, HONEST: 1, DEFLECT: -2.5, DEFIANT: -3.5, ASK_HELP: -1, ASK_PATIENCE: 0, HUMBLE: 0, DEFER: -1 },
  OWNER_PRAISE: { ACCOUNTABLE: 0.5, CONFIDENT: 1.5, HONEST: 1.5, DEFLECT: 0, DEFIANT: -1.5, ASK_HELP: 0.5, ASK_PATIENCE: 0, HUMBLE: 2.5, DEFER: 0.5 },
  BUDGET: { ACCOUNTABLE: 1, CONFIDENT: 1, HONEST: 1.5, DEFLECT: -1, DEFIANT: -2.5, ASK_HELP: 0.5, ASK_PATIENCE: 0.5, HUMBLE: 0.5, DEFER: 0.5 },
  STATE_OF_TEAM: { ACCOUNTABLE: 1, CONFIDENT: 1, HONEST: 1.5, DEFLECT: -1.5, DEFIANT: -2, ASK_HELP: 0, ASK_PATIENCE: 0, HUMBLE: 1, DEFER: 0 },
  DEADLINE_PLAN: { ACCOUNTABLE: 1, CONFIDENT: 1, HONEST: 1.5, DEFLECT: -1, DEFIANT: -1.5, ASK_HELP: 0.5, ASK_PATIENCE: 0.5, HUMBLE: 0.5, DEFER: 0.5 },
  EXTENSION: { ACCOUNTABLE: 1, CONFIDENT: 1, HONEST: 1.5, DEFLECT: -1, DEFIANT: -1.5, ASK_HELP: 0.5, ASK_PATIENCE: 0.5, HUMBLE: 0.5, DEFER: 0.5 },
  DIRECTION: { ACCOUNTABLE: 1, CONFIDENT: 1, HONEST: 1.5, DEFLECT: -1, DEFIANT: -1.5, ASK_HELP: 0.5, ASK_PATIENCE: 0.5, HUMBLE: 0.5, DEFER: 0.5 },
};

/** How each kind of owner takes each tone. */
const STYLE_TONE: Record<string, Partial<Record<MeetingApproach, number>>> = {
  PATIENT: { ACCOUNTABLE: 0.5, HONEST: 1, ASK_PATIENCE: 1.5, DEFIANT: -0.5 },
  DEMANDING: { CONFIDENT: 1, ACCOUNTABLE: 1, ASK_PATIENCE: -1.5, DEFLECT: -1, HUMBLE: -0.5 },
  MEDDLING: { DEFER: 2, HUMBLE: 0.5, DEFIANT: -2, CONFIDENT: -0.5 },
  FRUGAL: { ASK_HELP: -1.5, HONEST: 0.5, ACCOUNTABLE: 0.5 },
  WIN_AT_ALL_COSTS: { CONFIDENT: 1.5, ASK_HELP: 1, ASK_PATIENCE: -2, HUMBLE: -0.5 },
};

/** How each kind of owner takes each decision (the GM passes plans along). */
const STYLE_DECISION: Record<string, Partial<Record<DecisionValue, number>>> = {
  PATIENT: { STAY: 1, RETOOL: 0.5, REBUILD: 0.5, CUT: 0.5, ADD: -0.5, EXTEND: 1, LET_WALK: -0.5 },
  DEMANDING: { BUY: 1, COMPETE: 1, SELL: -1, REBUILD: -1.5, CUT: -0.5, ADD: 0.5, EXTEND: 0.5, LET_WALK: -1 },
  MEDDLING: { LISTEN: 0.5, BUY: 0.5, SELL: -0.5, REBUILD: -1 },
  FRUGAL: { ADD: -2.5, CUT: 2, HOLD: 1, BUY: -1, SELL: 1, EXTEND: -0.5, LET_WALK: 0.5, REBUILD: 0.5 },
  WIN_AT_ALL_COSTS: { BUY: 2, COMPETE: 2, ADD: 1.5, SELL: -2, REBUILD: -2.5, CUT: -2, STAND_PAT: -0.5, LET_WALK: -1, EXTEND: 1 },
};

/** Owners who like hearing a commitment (they'll remember it, too). */
const COMMIT_STYLE: Record<string, number> = { DEMANDING: 1, WIN_AT_ALL_COSTS: 1, MEDDLING: 0.5, FRUGAL: 0.3, PATIENT: 0 };

export interface MeetingResolveInput {
  /** Seeds the small element of chance (the meeting's dedupe key). */
  key: string;
  seed: string;
  type: MeetingType;
  variant: string | null;
  approach: MeetingApproach;
  decision: Decision | null;
  commitment: CommitmentSpec | null;
  ownerName: string;
  gmName: string;
  ownerStyle: string;
  /** Owner confidence now (0-100). */
  ownerConfidence: number;
  budgetLevel: string;
  record: RecordLite;
  designation: string;
  subject: PlayerInfo | null;
  /** The player the meeting is about has been playing well. */
  subjectHot: boolean;
}

export interface MeetingResolution {
  outcome: Outcome;
  score: number;
  effects: MetricChangeDraft[];
  /** The owner's or the GM's answer (fiction), from the deterministic bank. */
  response: string;
  /** The owner's answer to a request for more payroll. */
  decisionResult: "APPROVED" | "UNDECIDED" | "DECLINED" | null;
}

/** POSITIVE at 2 or more, NEGATIVE at -0.5 or less. */
export function meetingOutcome(score: number): Outcome {
  return score >= 2 ? "POSITIVE" : score <= -0.5 ? "NEGATIVE" : "NEUTRAL";
}

function ownerDecisionFit(d: Decision, r: MeetingResolveInput, standing: Standing): number {
  let fit = STYLE_DECISION[r.ownerStyle]?.[d.value] ?? 0;
  if (d.value === "ADD") fit += (standing === "CONTENDING" ? 0.5 : standing === "LOSING" ? -1 : 0) + (r.budgetLevel === "LOW" ? -1 : r.budgetLevel === "HIGH" ? 0.5 : 0);
  if (d.value === "CUT") fit += standing === "LOSING" ? 0.5 : standing === "CONTENDING" ? -1 : 0;
  if (d.value === "HOLD") fit += 0.3;
  return fit;
}

/** Does the plan fit where the club stands? (The GM's view.) */
function gmDecisionFit(d: Decision, r: MeetingResolveInput, standing: Standing): number {
  const rebuilding = r.designation === "REBUILD" || r.designation === "DEVELOPING";
  const by = (contending: number, middle: number, losing: number) => (standing === "CONTENDING" ? contending : standing === "LOSING" ? losing : middle);
  switch (d.value) {
    case "BUY":
      return by(2, 0.5, -1.5);
    case "SELL":
      return by(-2, 0, 2);
    case "STAND_PAT":
      return by(0.5, 1, -0.5);
    case "LISTEN":
      return 0.5;
    case "COMPETE":
      return by(2, 0, -2);
    case "STAY":
      return (rebuilding && standing !== "CONTENDING") || (!rebuilding && standing !== "LOSING") ? 1 : -0.5;
    case "RETOOL":
      return by(-1, 1.5, 1);
    case "REBUILD":
      return by(-2.5, -0.5, 1.5 + (rebuilding ? 1 : 0));
    case "EXTEND":
      return r.subjectHot || (r.subject && KEY_ROLES.has(r.subject.role)) ? 1.5 : 0.5;
    case "WAIT":
      return 0.5;
    case "SHOP":
      return by(-1, 0, 1);
    case "LET_WALK":
      return -0.5;
    default:
      return 0;
  }
}

function eff(slot: string, delta: number, reason: string, halfLifeDays: number): MetricChangeDraft | null {
  const d = Math.round(delta * 10) / 10;
  if (Math.abs(d) < 0.5) return null;
  return { slot, metric: "OWNER_CONFIDENCE", delta: d, reason, halfLifeDays, playerId: null, otherPlayerId: null, teamId: null };
}

/** The commitment in a few words, for reasons and storyline notes. */
export function commitmentPhrase(c: CommitmentSpec, subjectName: string | null): string {
  switch (c.claim) {
    case "BUY_AT_DEADLINE":
      return "buying at the deadline";
    case "SELL_AT_DEADLINE":
      return "selling at the deadline";
    case "STAND_PAT":
      return "standing pat at the deadline";
    case "WINNING_RECORD":
      return `a winning record by ${formatMonthDay(c.dueDate)}`;
    case "GUARANTEE_PLAYOFFS":
      return "a playoff berth";
    case "EXTEND_PLAYER":
      return subjectName ? `an extension for ${subjectName}` : "a contract extension";
    default:
      return "a commitment";
  }
}

/** The plan in a few words ("the plan to rebuild"). */
export function decisionPhrase(d: Decision, subjectLast: string | null): string {
  const who = subjectLast ?? "the player";
  switch (d.value) {
    case "BUY":
      return "buy at the deadline";
    case "SELL":
      return "sell at the deadline";
    case "STAND_PAT":
      return "stand pat at the deadline";
    case "LISTEN":
      return "listen to offers at the deadline";
    case "ADD":
      return "add payroll";
    case "HOLD":
      return "keep payroll where it is";
    case "CUT":
      return "cut payroll";
    case "EXTEND":
      return `extend ${who}`;
    case "WAIT":
      return `wait on ${who}'s contract`;
    case "SHOP":
      return `see what ${who} would bring in a trade`;
    case "LET_WALK":
      return `let ${who} go in free agency`;
    case "COMPETE":
      return "push to compete";
    case "STAY":
      return "stay the course";
    case "RETOOL":
      return "retool on the fly";
    case "REBUILD":
      return "rebuild";
  }
}

export function resolveMeeting(r: MeetingResolveInput): MeetingResolution {
  const rng = createRng("meeting-outcome", r.seed, r.key, r.approach, r.decision?.value ?? "-", r.commitment?.claim ?? "-");
  const participant = MEETING_PARTICIPANTS[r.type];
  const standing = standingOf(r.record);
  let score = TONE_FIT[r.type][r.approach];
  if (participant === "OWNER") {
    score += STYLE_TONE[r.ownerStyle]?.[r.approach] ?? 0;
    if (r.decision) score += ownerDecisionFit(r.decision, r, standing);
    if (r.commitment) score += 0.5 + (COMMIT_STYLE[r.ownerStyle] ?? 0);
    score += (r.ownerConfidence - 50) / 25; // -2 .. +2
  } else if (r.decision) {
    score += gmDecisionFit(r.decision, r, standing);
  }
  score += rng.float(-1, 1);
  const outcome = meetingOutcome(score);
  const decisionResult = r.decision?.value === "ADD" ? (outcome === "POSITIVE" ? "APPROVED" : outcome === "NEUTRAL" ? "UNDECIDED" : "DECLINED") : null;

  const owner = r.ownerName;
  const out: Array<MetricChangeDraft | null> = [];
  if (participant === "OWNER") {
    const size = r.type === "HOT_SEAT" ? 1.5 : r.type === "OWNER_PRAISE" ? 0.5 : 1;
    if (outcome === "POSITIVE") out.push(eff("owner", 4 * size, `A good meeting with ${mid(owner)}.`, 45));
    if (outcome === "NEGATIVE") out.push(eff("owner", -5 * size, `${capitalize(mid(owner))} didn't like what the manager said.`, 45));
    if (r.approach === "DEFIANT") out.push(eff("defiant", -2, `Pushed back on ${mid(owner)}.`, 30));
    if (r.commitment) out.push(eff("commit", 2, `The manager gave ${mid(owner)} a commitment: ${commitmentPhrase(r.commitment, r.subject?.name ?? null)}.`, 21));
  } else {
    // The GM reports to the owner: the plan reaches the owner, and so does the GM's view of it.
    if (r.decision) out.push(eff("owner", (STYLE_DECISION[r.ownerStyle]?.[r.decision.value] ?? 0) * 1.5, `${capitalize(mid(owner))} heard the plan to ${decisionPhrase(r.decision, r.subject?.lastName ?? null)}.`, 30));
    const gm = capitalize(mid(r.gmName));
    if (outcome === "POSITIVE") out.push(eff("gm", 1, r.decision ? `${gm} backs the plan.` : `A good meeting with ${mid(r.gmName)}.`, 30));
    if (outcome === "NEGATIVE") out.push(eff("gm", -1.5, r.decision ? `${gm} has doubts about the plan.` : `${gm} came away unconvinced.`, 30));
  }
  const effects = out.filter((x): x is MetricChangeDraft => Boolean(x));
  return { outcome, score: Math.round(score * 100) / 100, effects, response: response(r, outcome, rng), decisionResult };
}

function response(r: MeetingResolveInput, outcome: Outcome, rng: Rng): string {
  if (MEETING_PARTICIPANTS[r.type] === "GM") return gmResponse(r, outcome, rng);
  const hold = r.commitment && outcome !== "NEGATIVE" ? " I'll hold you to that." : "";
  const d = r.decision?.value;
  if (outcome === "NEGATIVE") {
    if (r.approach === "DEFIANT") return rng.pick(["Watch yourself. I sign the checks.", "I don't appreciate that tone."]);
    if (d === "ADD") return "No. Not this year. Win with what you have.";
    if (d === "CUT" && r.ownerStyle === "WIN_AT_ALL_COSTS") return "Cut payroll? I didn't buy this team to save money.";
    switch (r.type) {
      case "HOT_SEAT":
        return rng.pick(["That's not good enough. I'm running out of patience.", "I expected more from you today."]);
      case "OWNER_CONCERN":
        return rng.pick(["I don't want excuses. I want wins.", "That's not what I wanted to hear."]);
      case "OWNER_PRAISE":
        return "Let's not get ahead of ourselves.";
      case "SEASON_OUTLOOK":
        return "That's not the answer I was looking for. We'll see how this goes.";
      default:
        return "I expected a better answer than that.";
    }
  }
  if (outcome === "NEUTRAL") {
    if (d === "ADD") return "Let me think about it. Bring me something specific.";
    if (r.type === "HOT_SEAT") return `We'll see. I'm not making any promises.${hold}`;
    return `${rng.pick(["Alright. We'll see.", "I hear you. Results will tell.", "Fine. Let's talk again soon."])}${hold}`;
  }
  if (d === "ADD") return "Fine. I'll find the money. Make it count.";
  if (d === "HOLD") return r.variant === "SPEND" ? "Your call. The offer stands if you change your mind." : "Good. I appreciate a manager who doesn't just ask for more.";
  if (d === "CUT") return "I appreciate that. We'll sort out the details with the front office.";
  switch (r.type) {
    case "HOT_SEAT":
      return `${rng.pick(["That's what I needed to hear. Now show me.", "Alright. You have some time. Use it."])}${hold}`;
    case "OWNER_CONCERN":
      return `${rng.pick(["Good. I want to see it on the field.", "That's the answer I was hoping for. Let's turn this around."])}${hold}`;
    case "OWNER_PRAISE":
      return `${rng.pick(["Keep it up. Enjoy it, but don't let up.", "That's the right attitude. Keep it going."])}${hold}`;
    case "SEASON_OUTLOOK":
      return `${rng.pick(["Good. We're on the same page.", "I like the sound of that. Let's have a season."])}${hold}`;
    default:
      return `${rng.pick(["Good talk. Keep me posted.", "That's encouraging. My door's open."])}${hold}`;
  }
}

function gmResponse(r: MeetingResolveInput, outcome: Outcome, rng: Rng): string {
  const d = r.decision?.value;
  if (outcome === "NEGATIVE") return rng.pick(["I'll do it, but I don't love it.", "I have my doubts about that, and I'll say so upstairs.", "If that's the call. I'd have gone another way."]);
  if (outcome === "NEUTRAL") return rng.pick(["Okay. I'll see what I can do.", "If that's the plan, I'll work with it."]);
  switch (d) {
    case "BUY":
      return "On it. I'll start making calls.";
    case "SELL":
      return "Understood. I'll see what the market will pay.";
    case "STAND_PAT":
      return "Agreed. I like this group too.";
    case "LISTEN":
      return "I'll keep the phone on and see what comes.";
    case "EXTEND":
      return "I'll reach out to the agent this week.";
    case "WAIT":
      return "Makes sense. We'll revisit after the season.";
    case "SHOP":
      return "I'll quietly see what's out there.";
    case "LET_WALK":
      return "Tough, but I understand. We'll plan for it.";
    case "COMPETE":
      return "Then let's go for it.";
    case "STAY":
      return "Agreed. We stay the course.";
    case "RETOOL":
      return "I like it. We keep the core and reshape the edges.";
    case "REBUILD":
      return "It's the right call, even if it won't be popular.";
    default:
      return rng.pick(["Good. We're on the same page.", "Makes sense to me."]);
  }
}

// Exposed for tests.
export const __test = { situations, winningRecordBy };
