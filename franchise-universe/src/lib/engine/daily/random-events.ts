/**
 * Unexpected events: the things that happen around a club between games.
 *
 * A veteran wonders aloud about retirement, an unhappy player asks to be
 * traded, a prospect makes it known they're ready, another organization asks
 * about the manager, a player praises or criticizes the clubhouse, and the
 * smaller moments of clubhouse life (a team dinner during a skid, a new
 * celebration during a streak, a veteran looking after a rookie, two
 * teammates having words).
 *
 * Every event grows out of the club's current situation: the logged record
 * and streak, a demotion or a broken promise the universe knows about,
 * a player's age, role, morale and trust, clubhouse chemistry, the manager's
 * reputation. None of them happens unless its situation exists, and none of
 * them happens constantly: at most one a day, with a daily chance set by the
 * random event frequency slider, cooldowns per kind and per player, and
 * season limits on the big ones.
 *
 * What these events never do: add a result, a statistic, an injury or a
 * transaction. A trade request is a story, not a trade; a veteran thinking
 * about retirement hasn't retired (record a retirement yourself when it
 * happens in your game). The words are fiction in the universe.
 *
 * Pure: the same world on the same day gives the same event.
 */
import { SPRING_TRAINING_DAYS } from "@/lib/domain/calendar";
import { ROLES, ROLE_RANK, type Role } from "@/lib/domain/enums";
import type { PlayerInfo } from "@/lib/engine/events/types";
import type { MetricChangeDraft } from "@/lib/engine/metrics/consequences";
import { pressAnswers } from "@/lib/engine/press/display";
import type { ArcEvent } from "@/lib/engine/storylines/types";
import { addDays, diffDays, formatMonthDay } from "@/lib/util/dates";
import { articleFor, teamPossessive } from "@/lib/util/grammar";
import { createRng, type Rng } from "@/lib/util/rng";
import type { InteractionWorld } from "../interactions/world";

export const RANDOM_EVENT_KINDS = {
  TRADE_REQUEST: "A player asks for a trade",
  RETIREMENT_THOUGHTS: "A veteran weighs retirement",
  PROSPECT_PUSH: "A prospect wants a chance",
  MANAGER_INTEREST: "Another organization asks about the manager",
  CLUBHOUSE_PRAISE: "A player praises the clubhouse",
  CLUBHOUSE_CRITICISM: "A player speaks out about the clubhouse",
  TEAM_DINNER: "A team dinner",
  CELEBRATION: "A new dugout celebration",
  COMMUNITY: "Community work",
  MENTORSHIP: "A veteran looks after a rookie",
  DUGOUT_SPAT: "Teammates have words",
  VIRAL_MOMENT: "A moment with a fan goes viral",
} as const;
export type RandomEventKind = keyof typeof RANDOM_EVENT_KINDS;

export interface RandomEventPlan {
  /** One event a day at most: random:<season>:<date>. */
  dedupeKey: string;
  date: string;
  kind: RandomEventKind;
  playerId: string | null;
  otherPlayerId: string | null;
  /** 1 (minor) .. 3 (major). */
  importance: number;
  significance: number;
  title: string;
  text: string;
  /** The event it grew out of (a demotion, a broken promise, a hot stretch); withdrawn if that's corrected away. */
  sourceKey: string | null;
  effects: MetricChangeDraft[];
}

/** The daily chance at the slider's maximum (about one event every four days in season). */
const MAX_DAILY_CHANCE = 0.25;
/** Spring training is quieter. */
const SPRING_FACTOR = 0.6;
/** A player who was just in the news isn't in it again for a while. */
const PLAYER_COOLDOWN_DAYS = 10;

interface KindRule {
  /** Most times a season (all players). */
  perSeason?: number;
  /** Most times a season for one player (or one pair). */
  perPlayer?: number;
  /** Days before the same kind can happen again. */
  cooldownDays?: number;
  weight: number;
}

const RULES: Record<RandomEventKind, KindRule> = {
  TRADE_REQUEST: { perSeason: 2, perPlayer: 1, cooldownDays: 30, weight: 6 },
  RETIREMENT_THOUGHTS: { perPlayer: 1, cooldownDays: 21, weight: 4 },
  PROSPECT_PUSH: { perPlayer: 1, cooldownDays: 21, weight: 4 },
  MANAGER_INTEREST: { perSeason: 1, weight: 3 },
  CLUBHOUSE_PRAISE: { perPlayer: 1, cooldownDays: 30, weight: 4 },
  CLUBHOUSE_CRITICISM: { perPlayer: 1, cooldownDays: 30, weight: 5 },
  TEAM_DINNER: { cooldownDays: 30, weight: 4 },
  CELEBRATION: { perPlayer: 1, cooldownDays: 30, weight: 4 },
  COMMUNITY: { perPlayer: 1, cooldownDays: 21, weight: 3 },
  MENTORSHIP: { perPlayer: 1, cooldownDays: 30, weight: 3 },
  DUGOUT_SPAT: { perPlayer: 1, cooldownDays: 21, weight: 3 },
  VIRAL_MOMENT: { perPlayer: 1, cooldownDays: 21, weight: 2 },
};

const VOLATILE = new Set(["EGO_STAR", "COMPETITIVE_STAR", "YOUNG_AMBITIOUS", "EMOTIONAL"]);
const LEADERS = new Set(["TEAM_LEADER", "VETERAN_MENTOR"]);
const SMALL_ROLES = new Set(["BENCH", "DEPTH", "LONG_RELIEF", "MIDDLE_RELIEF", "PLATOON"]);
const HOT = new Set(["PLAYER_HOT", "HITTING_STREAK", "MULTI_HR_GAME", "BIG_HITTING_GAME", "HR_BURST", "ACE_FORM", "DOMINANT_START", "SCORELESS_STREAK", "SAVE_STREAK", "CARRYING_TEAM", "CLUTCH_RUN", "CYCLE", "GRAND_SLAM", "NO_HITTER", "WALK_OFF_WIN"]);
const SLUMPS = new Set(["PLAYER_SLUMP", "HITLESS_SLUMP", "POOR_START_STREAK", "CLOSER_STRUGGLES"]);

const POSITION_NOUN: Record<string, string> = {
  SP: "starting pitcher",
  RP: "reliever",
  C: "catcher",
  "1B": "first baseman",
  "2B": "second baseman",
  "3B": "third baseman",
  SS: "shortstop",
  LF: "left fielder",
  CF: "center fielder",
  RF: "right fielder",
  DH: "designated hitter",
  IF: "infielder",
  OF: "outfielder",
  UT: "utility player",
};

// ---------------------------------------------------------------------------
// Reading the world

/** Which part of the year the club's life is in, if any (nothing happens in the offseason or the postseason). */
export function lifePhase(w: Pick<InteractionWorld, "phase" | "date" | "startDate" | "regularSeasonEnd">): "SPRING" | "SEASON" | null {
  if (w.phase === "PRESEASON" && w.date >= addDays(w.startDate, -SPRING_TRAINING_DAYS) && w.date < w.startDate) return "SPRING";
  if (w.phase === "REGULAR_SEASON" && w.date >= w.startDate && w.date <= w.regularSeasonEnd) return "SEASON";
  return null;
}

function mood(w: InteractionWorld, id: string) {
  return w.playerMood.get(id) ?? { morale: 55, trust: 55, confidence: 55 };
}

function played(w: InteractionWorld): number {
  return w.record.wins + w.record.losses;
}

function pctOf(w: InteractionWorld): number {
  const n = played(w);
  return n ? w.record.wins / n : 0.5;
}

function active(w: InteractionWorld): PlayerInfo[] {
  return Array.from(w.players.values()).filter((p) => p.rosterStatus === "ACTIVE");
}

function pidOf(e: ArcEvent): string | null {
  const v = e.facts.playerId;
  return typeof v === "string" ? v : (e.playerIds[0] ?? null);
}

function recent(w: InteractionWorld, days: number, types: Set<string>): ArcEvent[] {
  const from = addDays(w.date, -days);
  return w.events.filter((e) => types.has(e.type) && e.date > from && e.date <= w.date);
}

function isPitcher(p: PlayerInfo): boolean {
  return p.position === "SP" || p.position === "RP";
}

function noun(p: PlayerInfo): string {
  if (p.role === "CLOSER") return "closer";
  return POSITION_NOUN[p.position] ?? "player";
}

/** "a bench role", "an everyday starter", "a utility player". */
function withArticle(words: string): string {
  return `${articleFor(words) ?? "a"} ${words}`;
}

/** "a shortstop", "an outfielder". */
function aNoun(p: PlayerInfo): string {
  return withArticle(noun(p));
}

/** A role in a sentence: "bench", "everyday starter", "long relief" (labels like "Long relief / swingman" lose the alternative). */
function roleWords(role: string): string {
  return (ROLES[role as Role] ?? role).replace(/\s*\/.*$/, "").toLowerCase();
}

function streakWords(n: number): string {
  return n === 1 ? "one" : n < 10 ? ["", "", "two", "three", "four", "five", "six", "seven", "eight", "nine"][n] : String(n);
}

/** The club's situation in a phrase: "on a six-game winning streak", "at 41-52". */
function situationPhrase(w: InteractionWorld): string {
  const s = w.record.streak;
  if (s >= 3) return `on ${withArticle(`${streakWords(s)}-game winning streak`)}`;
  if (s <= -3) return `in ${withArticle(`${streakWords(-s)}-game losing streak`)}`;
  return `at ${w.record.wins}-${w.record.losses}`;
}

// ---------------------------------------------------------------------------
// History: what already happened this season

interface Past {
  kind: string;
  date: string;
  playerId: string | null;
  otherPlayerId: string | null;
}

function history(w: InteractionWorld): Past[] {
  return w.events
    .filter((e) => e.type === "RANDOM_EVENT" && e.date <= w.date)
    .map((e) => ({ kind: String(e.facts.kind ?? ""), date: e.date, playerId: typeof e.facts.playerId === "string" ? e.facts.playerId : null, otherPlayerId: typeof e.facts.otherPlayerId === "string" ? e.facts.otherPlayerId : null }));
}

function allowedByHistory(w: InteractionWorld, past: Past[], c: Candidate): boolean {
  const rule = RULES[c.kind];
  const same = past.filter((p) => p.kind === c.kind);
  if (rule.perSeason != null && same.length >= rule.perSeason) return false;
  if (rule.cooldownDays != null && same.some((p) => diffDays(p.date, w.date) < rule.cooldownDays!)) return false;
  if (rule.perPlayer != null && c.playerId) {
    const key = [c.playerId, c.otherPlayerId].filter(Boolean).sort().join(":");
    const n = same.filter((p) => [p.playerId, p.otherPlayerId].filter(Boolean).sort().join(":") === key).length;
    if (n >= rule.perPlayer) return false;
  }
  // Anyone who was just in one of these stories sits the next few out.
  const ids = [c.playerId, c.otherPlayerId].filter((x): x is string => Boolean(x));
  if (ids.length && past.some((p) => diffDays(p.date, w.date) < PLAYER_COOLDOWN_DAYS && ids.some((id) => id === p.playerId || id === p.otherPlayerId))) return false;
  return true;
}

// ---------------------------------------------------------------------------
// Candidates

interface Candidate {
  kind: RandomEventKind;
  playerId: string | null;
  otherPlayerId: string | null;
  /** Relative weight among candidates of the same kind (the kind itself is picked by its own weight first). */
  weight: number;
  sourceKey: string | null;
  build: (rng: Rng) => { title: string; text: string; importance: number; effects: MetricChangeDraft[] };
}

type EffectInput = Omit<MetricChangeDraft, "teamId" | "playerId" | "otherPlayerId"> & { playerId?: string | null; otherPlayerId?: string | null };

function fx(list: EffectInput[]): MetricChangeDraft[] {
  return list.filter((e) => e.delta !== 0).map((e) => ({ ...e, delta: Math.round(e.delta * 10) / 10, playerId: e.playerId ?? null, otherPlayerId: e.otherPlayerId ?? null, teamId: null }));
}

/** How strongly players react, from the personality slider (0.5 .. 1.5). */
function sensitivity(w: InteractionWorld): number {
  return 0.5 + w.settings.personalityIntensity / 100;
}

/** Why an unhappy player might ask out: a demotion, a broken promise, being called out in public, or a small role. */
function grievance(w: InteractionWorld, p: PlayerInfo): { sourceKey: string | null; line: string } | null {
  const name = p.name;
  const demotion = recent(w, 30, new Set(["ROLE_CHANGED"]))
    .filter((e) => pidOf(e) === p.id && (ROLE_RANK[String(e.facts.to) as Role] ?? 0) < (ROLE_RANK[String(e.facts.from) as Role] ?? 0))
    .at(-1);
  if (demotion) {
    return { sourceKey: demotion.dedupeKey, line: `${name} moved from ${roleWords(String(demotion.facts.from))} to ${roleWords(String(demotion.facts.to))} on ${formatMonthDay(demotion.date)}.` };
  }
  const broken = recent(w, 30, new Set(["PROMISE_BROKEN"]))
    .filter((e) => pidOf(e) === p.id && e.facts.audience !== "FRONT_OFFICE")
    .at(-1);
  if (broken) return { sourceKey: broken.dedupeKey, line: `A promise made to ${name} wasn't kept.` };
  const called = recent(w, 21, new Set(["PRESS_CONFERENCE"]))
    .filter((e) => pressAnswers(e).some((a) => a.claims.some((c) => c.claim === "PUBLIC_CRITICISM" && c.playerId === p.id)))
    .at(-1);
  if (called) return { sourceKey: called.dedupeKey, line: `${w.managerName} criticized ${name} publicly on ${formatMonthDay(called.date)}.` };
  if (SMALL_ROLES.has(p.role) && mood(w, p.id).morale <= 25) return { sourceKey: null, line: `${name} has been unhappy in a reduced role (${roleWords(p.role)}).` };
  return null;
}

function tradeRequest(w: InteractionWorld): Candidate[] {
  const out: Candidate[] = [];
  const s = sensitivity(w);
  for (const p of active(w)) {
    if (p.isProspect || !VOLATILE.has(p.personality)) continue;
    const m = mood(w, p.id);
    if (m.morale > 30 || m.trust > 35) continue;
    const g = grievance(w, p);
    if (!g) continue;
    const afterDeadline = w.date > w.tradeDeadline;
    out.push({
      kind: "TRADE_REQUEST",
      playerId: p.id,
      otherPlayerId: null,
      weight: 1 + (30 - m.morale) / 30,
      sourceKey: g.sourceKey,
      build: (rng) => ({
        title: rng.pick([`${p.name} Asks for a Trade`, `${p.lastName} Wants Out`]),
        text: `${p.name} has asked the front office for a trade, according to people familiar with the request. ${g.line} ${afterDeadline ? "With the trade deadline already past, nothing can happen before the winter." : "The front office hasn't said what it will do."}`,
        importance: 3,
        effects: fx([
          { slot: "chem", metric: "CLUBHOUSE_CHEMISTRY", delta: -3, reason: `${p.name}'s trade request unsettled the clubhouse.`, halfLifeDays: 21 },
          { slot: "pressure", metric: "PUBLIC_PRESSURE", delta: 3, reason: `${p.name}'s trade request is the talk of the town.`, halfLifeDays: 14 },
          { slot: "owner", metric: "OWNER_CONFIDENCE", delta: -2, reason: "A player asking out reflects on the clubhouse.", halfLifeDays: 30 },
          { slot: "fans", metric: "PLAYER_FAN_APPROVAL", delta: -4 * s, reason: "Fans didn't love the trade request.", halfLifeDays: 30, playerId: p.id },
        ]),
      }),
    });
  }
  return out;
}

function retirementThoughts(w: InteractionWorld, phase: "SPRING" | "SEASON"): Candidate[] {
  const out: Candidate[] = [];
  const severe = new Map(w.injuries.filter((i) => i.severity === "IL_60" || i.severity === "SEASON_ENDING").map((i) => [i.playerId, i]));
  const slumping = new Set(recent(w, 21, SLUMPS).map(pidOf).filter((x): x is string => Boolean(x)));
  const lateSeason = diffDays(w.startDate, w.date) >= 60;
  for (const p of w.players.values()) {
    if (p.isProspect || p.age == null || (p.rosterStatus !== "ACTIVE" && p.rosterStatus !== "INJURED")) continue;
    const injury = severe.get(p.id);
    const smallRole = p.role === "BENCH" || p.role === "DEPTH";
    const reason = injury ? "INJURY" : slumping.has(p.id) ? "SLUMP" : smallRole ? "ROLE" : null;
    const old = p.age >= 38 || (p.age >= 36 && reason != null);
    if (!old) continue;
    // In season, a thought like that comes up in the second half or after a bad injury; in spring, about the last spring.
    if (phase === "SEASON" && !lateSeason && !injury) continue;
    if (phase === "SPRING" && p.age < 38) continue;
    const ctx =
      reason === "INJURY"
        ? `${p.lastName} is ${injury!.severity === "SEASON_ENDING" ? "out for the season" : "on the 60-day injured list"}.`
        : reason === "SLUMP"
          ? `${p.lastName} has been struggling lately.`
          : reason === "ROLE"
            ? `${p.lastName}'s role has shrunk (${roleWords(p.role)}).`
            : null;
    out.push({
      kind: "RETIREMENT_THOUGHTS",
      playerId: p.id,
      otherPlayerId: null,
      weight: (1 + (p.age - 36) / 4) * (reason ? 1.5 : 1),
      sourceKey: null,
      build: (rng) => ({
        title: rng.pick([`Is This the End for ${p.name}?`, `${p.lastName} Weighing Retirement`]),
        text: [
          phase === "SPRING"
            ? `At ${p.age}, ${p.name} admitted this spring could be the last one: "I'll know when I know. I'm not there yet."`
            : `At ${p.age}, ${p.name} hasn't decided whether to play next season: "At this point you take it one year at a time. I'll sit down with my family when it's over."`,
          ctx,
          "No decision has been made.",
        ]
          .filter(Boolean)
          .join(" "),
        importance: 2,
        effects: fx([{ slot: "fans", metric: "PLAYER_FAN_APPROVAL", delta: 3, reason: `Fans are savoring ${p.name}'s career.`, halfLifeDays: 45, playerId: p.id }]),
      }),
    });
  }
  return out;
}

const HUNGRY = new Set(["YOUNG_AMBITIOUS", "COMPETITIVE_STAR", "EGO_STAR", "EMOTIONAL", "MEDIA_DARLING"]);

function prospectPush(w: InteractionWorld, phase: "SPRING" | "SEASON"): Candidate[] {
  const out: Candidate[] = [];
  const s = sensitivity(w);
  if (phase === "SEASON" && diffDays(w.startDate, w.date) < 21) return out;
  for (const p of w.players.values()) {
    if (!HUNGRY.has(p.personality)) continue;
    const inMinors = p.rosterStatus === "MINORS" && (p.isProspect || p.isRookie) && (p.overall == null || p.overall >= 60);
    const benched = phase === "SEASON" && p.rosterStatus === "ACTIVE" && p.isRookie && (p.role === "BENCH" || p.role === "DEPTH" || p.role === "LONG_RELIEF") && mood(w, p.id).morale < 55;
    if (!inMinors && !benched) continue;
    out.push({
      kind: "PROSPECT_PUSH",
      playerId: p.id,
      otherPlayerId: null,
      weight: p.overall != null ? 0.5 + Math.max(0, p.overall - 55) / 20 : 1,
      sourceKey: null,
      build: (rng) => {
        const title = rng.pick([`${p.name} Wants a Shot`, `Is ${p.name} Ready?`]);
        if (inMinors) {
          return {
            title,
            text:
              phase === "SPRING"
                ? `${p.name}, ${aNoun(p)} in the organization, made it clear there's an Opening Day spot worth fighting for: "I came here to make the team. I'm not here for the experience."`
                : `${p.name}, ${aNoun(p)} in the minors, made it clear the wait has gone on long enough: "I'm ready whenever the call comes. I just want a chance."`,
            importance: 2,
            effects: fx([
              { slot: "fans", metric: "PLAYER_FAN_APPROVAL", delta: 3, reason: `Fans want to see ${p.name}.`, halfLifeDays: 30, playerId: p.id },
              { slot: "morale", metric: "PLAYER_MORALE", delta: -2 * s, reason: "Impatient for a chance.", halfLifeDays: 14, playerId: p.id },
            ]),
          };
        }
        return {
          title,
          text: `${p.name} wants more than ${withArticle(roleWords(p.role))} role: "I didn't get here to watch. Put me in and find out."`,
          importance: 2,
          effects: fx([
            { slot: "fans", metric: "PLAYER_FAN_APPROVAL", delta: 2, reason: `Fans like ${p.name}'s hunger.`, halfLifeDays: 30, playerId: p.id },
            { slot: "pressure", metric: "PUBLIC_PRESSURE", delta: 1, reason: `Fans want to see more of ${p.name}.`, halfLifeDays: 14 },
          ]),
        };
      },
    });
  }
  return out;
}

function managerInterest(w: InteractionWorld): Candidate[] {
  const n = played(w);
  if (n < Math.max(40, Math.round(w.seasonLength * 0.4)) || pctOf(w) < 0.55 || w.org.reputation < 70) return [];
  const M = w.managerName;
  return [
    {
      kind: "MANAGER_INTEREST",
      playerId: null,
      otherPlayerId: null,
      weight: 1,
      sourceKey: null,
      build: (rng) => ({
        title: rng.pick([`Rumor: Other Clubs Have Their Eye on ${M}`, `Rumor: ${M} in Demand`]),
        text: `Word around the league is that at least one other organization has asked about ${M}. It's a rumor: nothing has been offered. With the ${w.team.short} at ${w.record.wins}-${w.record.losses}, ${M}'s work hasn't gone unnoticed.`,
        importance: 3,
        effects: fx([
          { slot: "rep", metric: "MANAGER_REPUTATION", delta: 3, reason: "Other organizations are taking notice.", halfLifeDays: 60 },
          { slot: "owner", metric: "OWNER_CONFIDENCE", delta: 2, reason: "Other clubs want the manager; ownership noticed.", halfLifeDays: 30 },
        ]),
      }),
    },
  ];
}

const PRAISERS = new Set(["TEAM_LEADER", "VETERAN_MENTOR", "MEDIA_DARLING", "CLUBHOUSE_CLOWN", "QUIET_PRO"]);

function clubhousePraise(w: InteractionWorld): Candidate[] {
  const n = played(w);
  const rolling = w.record.streak >= 4 || (n >= 20 && pctOf(w) >= 0.55);
  if (w.org.chemistry < 62 || !rolling) return [];
  return active(w)
    .filter((p) => PRAISERS.has(p.personality) && !p.isRookie && mood(w, p.id).morale >= 55)
    .map((p) => ({
      kind: "CLUBHOUSE_PRAISE" as const,
      playerId: p.id,
      otherPlayerId: null,
      weight: (LEADERS.has(p.personality) ? 1.5 : 1) * (0.5 + p.leadership / 100),
      sourceKey: null,
      build: (rng: Rng) => ({
        title: rng.pick([`${p.lastName}: "Best Clubhouse I've Been Part Of"`, `${p.lastName} Credits the Clubhouse`]),
        text: `With the ${w.team.short} ${situationPhrase(w)}, ${p.name} gave the credit to the room: "${rng.pick(["Everybody pulls for everybody in here. You can't fake that.", "This is the best clubhouse I've been part of. Everybody shows up for each other.", "Nobody cares who gets the credit. That's rare."])}"`,
        importance: w.record.streak >= 7 ? 2 : 1,
        effects: fx([
          { slot: "chem", metric: "CLUBHOUSE_CHEMISTRY", delta: 2, reason: `${p.name} praised the clubhouse.`, halfLifeDays: 21 },
          { slot: "fans", metric: "FAN_SENTIMENT", delta: 1, reason: "A happy clubhouse.", halfLifeDays: 14 },
        ]),
      }),
    }));
}

function clubhouseCriticism(w: InteractionWorld): Candidate[] {
  const skid = w.record.streak <= -5;
  if (w.org.chemistry > 42 && !skid) return [];
  const out: Candidate[] = [];
  for (const p of active(w)) {
    if (p.isRookie) continue;
    const leader = LEADERS.has(p.personality);
    const volatile = VOLATILE.has(p.personality) && mood(w, p.id).morale <= 45;
    if (!leader && !volatile) continue;
    out.push({
      kind: "CLUBHOUSE_CRITICISM",
      playerId: p.id,
      otherPlayerId: null,
      weight: leader ? 1 : 1.5,
      sourceKey: null,
      build: (rng) =>
        leader
          ? {
              title: rng.pick([`${p.lastName}: "Something Has to Change"`, `${p.lastName} Challenges the Clubhouse`]),
              text: `With the ${w.team.short} ${situationPhrase(w)}, ${p.name} challenged teammates in front of reporters: "${rng.pick(["We're better than this, and everybody in here knows it. It starts with me.", "Nobody's coming to save us. We have to look in the mirror, me first."])}"`,
              importance: 2,
              effects: fx([
                { slot: "chem", metric: "CLUBHOUSE_CHEMISTRY", delta: 1, reason: `${p.name} took the lead in the clubhouse.`, halfLifeDays: 14 },
                { slot: "pressure", metric: "PUBLIC_PRESSURE", delta: 1, reason: "Even the players say something has to change.", halfLifeDays: 14 },
              ]),
            }
          : {
              title: rng.pick([`${p.lastName} Speaks Out`, `${p.lastName} Vents About the Clubhouse`]),
              text: `With the ${w.team.short} ${situationPhrase(w)}, ${p.name} didn't hide the frustration: "${rng.pick(["Some people in here need to care a little more. I'm not naming names.", "I don't know what we're doing right now. I really don't.", "It's not one thing. It's the whole attitude in here."])}"`,
              importance: 2,
              effects: fx([
                { slot: "chem", metric: "CLUBHOUSE_CHEMISTRY", delta: -3, reason: `${p.name} aired frustrations in public.`, halfLifeDays: 21 },
                { slot: "pressure", metric: "PUBLIC_PRESSURE", delta: 2, reason: "Frustration in the clubhouse went public.", halfLifeDays: 14 },
                { slot: "media", metric: "MEDIA_RELATIONS", delta: 1, reason: "Reporters love a candid quote.", halfLifeDays: 14 },
              ]),
            },
    });
  }
  return out;
}

function teamDinner(w: InteractionWorld): Candidate[] {
  if (w.record.streak > -4) return [];
  return active(w)
    .filter((p) => LEADERS.has(p.personality) && !p.isRookie)
    .map((p) => ({
      kind: "TEAM_DINNER" as const,
      playerId: p.id,
      otherPlayerId: null,
      weight: 0.5 + p.leadership / 100,
      sourceKey: null,
      build: (rng: Rng) => ({
        title: rng.pick([`${p.lastName} Hosts a Team Dinner`, `Dinner's on ${p.lastName}`]),
        text: `In the middle of ${withArticle(`${streakWords(-w.record.streak)}-game skid`)}, ${p.name} took the team out to dinner. No speeches, by most accounts: "Sometimes you just need to get away from the field and remember you like each other."`,
        importance: 1,
        effects: fx([{ slot: "chem", metric: "CLUBHOUSE_CHEMISTRY", delta: 2, reason: `A team dinner hosted by ${p.name}.`, halfLifeDays: 14 }]),
      }),
    }));
}

const SHOWMEN = new Set(["CLUBHOUSE_CLOWN", "MEDIA_DARLING", "EMOTIONAL", "YOUNG_AMBITIOUS"]);

function celebration(w: InteractionWorld): Candidate[] {
  if (w.record.streak < 4) return [];
  return active(w)
    .filter((p) => SHOWMEN.has(p.personality))
    .map((p) => ({
      kind: "CELEBRATION" as const,
      playerId: p.id,
      otherPlayerId: null,
      weight: p.personality === "CLUBHOUSE_CLOWN" ? 2 : 1,
      sourceKey: null,
      build: (rng: Rng) => ({
        title: rng.pick([`The ${w.team.short} Have a New Dugout Celebration`, `${p.lastName}'s Celebration Catches On`]),
        text: `Every streak needs a ritual. ${p.name} brought a new dugout celebration during the ${teamPossessive(w.team.short)} ${streakWords(w.record.streak)}-game winning streak, and it has caught on: "${rng.pick(["It's dumb. That's why it works.", "Don't ask me to explain it. Just don't stop winning."])}"`,
        importance: 1,
        effects: fx([
          { slot: "chem", metric: "CLUBHOUSE_CHEMISTRY", delta: 1, reason: "A new dugout celebration.", halfLifeDays: 14 },
          { slot: "fans", metric: "FAN_SENTIMENT", delta: 1, reason: "Fans love the new celebration.", halfLifeDays: 14 },
        ]),
      }),
    }));
}

function community(w: InteractionWorld): Candidate[] {
  return active(w)
    .filter((p) => !p.isRookie)
    .map((p) => ({
      kind: "COMMUNITY" as const,
      playerId: p.id,
      otherPlayerId: null,
      weight: (0.4 + p.leadership / 100) * (p.personality === "MEDIA_DARLING" || LEADERS.has(p.personality) ? 1.5 : 1),
      sourceKey: null,
      build: (rng: Rng) => {
        const what = rng.pick([
          ["visiting patients at a children's hospital", `"Those kids are the tough ones. I just try to make their day a little better."`],
          ["running a youth clinic for local Little Leaguers", `"Somebody did this for me when I was their age. I haven't forgotten."`],
          ["helping out at a food bank drive", `"It's a small thing. It shouldn't be news, but if it gets more people to show up, great."`],
        ] as const);
        return {
          title: rng.pick([`${p.lastName} Gives Back`, `${p.name}'s Day Off the Field`]),
          text: `${p.name} spent an off day ${what[0]}. ${what[1]}`,
          importance: 1,
          effects: fx([
            { slot: "fans", metric: "PLAYER_FAN_APPROVAL", delta: 4, reason: `${p.name}'s community work.`, halfLifeDays: 60, playerId: p.id },
            { slot: "fansorg", metric: "FAN_SENTIMENT", delta: 1, reason: "Players giving back.", halfLifeDays: 14 },
          ]),
        };
      },
    }));
}

function mentorship(w: InteractionWorld): Candidate[] {
  const paired = (a: string, b: string) => w.relationships.some((r) => r.kind === "MENTOR" && [r.playerAId, r.playerBId].includes(a) && [r.playerAId, r.playerBId].includes(b));
  const arrivals = new Map(recent(w, 30, new Set(["CALL_UP", "MLB_DEBUT"])).map((e) => [pidOf(e), e.dedupeKey]));
  const rookies = active(w).filter((p) => p.isRookie);
  const vets = active(w).filter((p) => !p.isRookie && LEADERS.has(p.personality) && (p.age ?? 30) >= 29);
  const out: Candidate[] = [];
  for (const r of rookies) {
    for (const v of vets) {
      if (paired(r.id, v.id)) continue;
      // Pitchers look after pitchers, hitters after hitters.
      if (isPitcher(r) !== isPitcher(v)) continue;
      out.push({
        kind: "MENTORSHIP",
        playerId: v.id,
        otherPlayerId: r.id,
        weight: (arrivals.has(r.id) ? 2 : 1) * (0.5 + v.leadership / 100),
        sourceKey: arrivals.get(r.id) ?? null,
        build: (rng) => ({
          title: rng.pick([`${v.lastName} Takes ${r.lastName} Under Their Wing`, `Lessons From ${v.lastName}`]),
          text: `${v.name} has made a point of looking after ${r.name}: early work, film sessions, dinners on the road. "${rng.pick([`Somebody did it for me. ${r.lastName} has a chance to be really good.`, `The talent's there. The rest is learning how to handle the grind.`])}"`,
          importance: 1,
          effects: fx([
            { slot: "rel", metric: "RELATIONSHIP", delta: 10, reason: `${v.name} is mentoring ${r.name}.`, halfLifeDays: 90, playerId: v.id, otherPlayerId: r.id },
            { slot: "conf", metric: "PLAYER_CONFIDENCE", delta: 3 * sensitivity(w), reason: `A veteran in ${r.name}'s corner.`, halfLifeDays: 21, playerId: r.id },
          ]),
        }),
      });
    }
  }
  return out;
}

function dugoutSpat(w: InteractionWorld): Candidate[] {
  if (w.org.chemistry > 45 && w.record.streak > -3) return [];
  const pool = active(w).filter((p) => !p.isRookie && mood(w, p.id).morale <= 50);
  const value = (a: string, b: string) => w.relationships.find((r) => [r.playerAId, r.playerBId].includes(a) && [r.playerAId, r.playerBId].includes(b))?.value ?? 0;
  const out: Candidate[] = [];
  for (let i = 0; i < pool.length; i++) {
    for (let j = i + 1; j < pool.length; j++) {
      const [a, b] = [pool[i], pool[j]].sort((x, y) => (x.id < y.id ? -1 : 1));
      if (!VOLATILE.has(a.personality) && !VOLATILE.has(b.personality)) continue;
      const v = value(a.id, b.id);
      if (v >= 30) continue;
      out.push({
        kind: "DUGOUT_SPAT",
        playerId: a.id,
        otherPlayerId: b.id,
        weight: v < 0 ? 2 : 1,
        sourceKey: null,
        build: (rng) => ({
          title: rng.pick([`${a.lastName} and ${b.lastName} Have Words`, `Tension Between ${a.lastName} and ${b.lastName}`]),
          text: `${a.name} and ${b.name} had a heated exchange in the clubhouse, according to people who saw it. Neither wanted to talk about it afterward. ${rng.pick(["It's a long season, and tempers run short when things aren't going well.", "Teammates say it's already been handled. Clubhouses don't always work that way."])}`,
          importance: 2,
          effects: fx([
            { slot: "rel", metric: "RELATIONSHIP", delta: -12, reason: `${a.name} and ${b.name} had words.`, halfLifeDays: 45, playerId: a.id, otherPlayerId: b.id },
            { slot: "chem", metric: "CLUBHOUSE_CHEMISTRY", delta: -2, reason: "A heated exchange in the clubhouse.", halfLifeDays: 14 },
          ]),
        }),
      });
    }
  }
  return out;
}

function viralMoment(w: InteractionWorld): Candidate[] {
  const out: Candidate[] = [];
  const seen = new Set<string>();
  for (const e of recent(w, 3, HOT).reverse()) {
    const id = pidOf(e);
    const p = id ? w.players.get(id) : undefined;
    if (!p || p.rosterStatus !== "ACTIVE" || seen.has(p.id)) continue;
    seen.add(p.id);
    out.push({
      kind: "VIRAL_MOMENT",
      playerId: p.id,
      otherPlayerId: null,
      weight: 1,
      sourceKey: e.dedupeKey,
      build: (rng) => ({
        title: rng.pick([`A Young Fan, a Sign and ${p.name}`, `${p.lastName} Makes a Fan's Day`]),
        text: `A young fan's homemade sign for ${p.name} made the rounds online this week, and ${p.lastName} answered with ${rng.pick(["a signed bat", "a signed jersey", "a visit to the fan's seats before the game"])}. "${rng.pick(["That sign was better than anything I've done this year.", "That's what it's all about. That kid made my week."])}"`,
        importance: 1,
        effects: fx([
          { slot: "fans", metric: "PLAYER_FAN_APPROVAL", delta: 3, reason: `${p.name} made a young fan's day.`, halfLifeDays: 45, playerId: p.id },
          { slot: "fansorg", metric: "FAN_SENTIMENT", delta: 1, reason: "A feel-good moment.", halfLifeDays: 14 },
        ]),
      }),
    });
  }
  return out;
}

function candidates(w: InteractionWorld, phase: "SPRING" | "SEASON"): Candidate[] {
  if (phase === "SPRING") return [...retirementThoughts(w, phase), ...prospectPush(w, phase), ...community(w), ...mentorship(w)];
  return [
    ...tradeRequest(w),
    ...retirementThoughts(w, phase),
    ...prospectPush(w, phase),
    ...managerInterest(w),
    ...clubhousePraise(w),
    ...clubhouseCriticism(w),
    ...teamDinner(w),
    ...celebration(w),
    ...community(w),
    ...mentorship(w),
    ...dugoutSpat(w),
    ...viralMoment(w),
  ];
}

// ---------------------------------------------------------------------------
// Planning

/** The daily chance of an event, from the slider (0 = never). */
export function dailyChance(frequency: number, phase: "SPRING" | "SEASON"): number {
  const f = Math.max(0, Math.min(100, frequency)) / 100;
  return f * MAX_DAILY_CHANCE * (phase === "SPRING" ? SPRING_FACTOR : 1);
}

const SIGNIFICANCE = [0, 20, 40, 60];

/** Today's unexpected event, if any. */
export function planRandomEvent(w: InteractionWorld): RandomEventPlan | null {
  const phase = lifePhase(w);
  if (!phase) return null;
  const chance = dailyChance(w.settings.randomEventFrequency, phase);
  if (chance <= 0) return null;
  const rng = createRng("random-day", w.seed, w.date);
  if (!rng.chance(chance)) return null;
  const past = history(w);
  const pool = candidates(w, phase)
    .filter((c) => allowedByHistory(w, past, c))
    .sort((a, b) => (a.kind === b.kind ? `${a.playerId}:${a.otherPlayerId}`.localeCompare(`${b.playerId}:${b.otherPlayerId}`) : a.kind.localeCompare(b.kind)));
  if (!pool.length) return null;
  // The kind first (so a kind many players qualify for doesn't crowd out the rest), then who.
  const kinds = Array.from(new Set(pool.map((c) => c.kind)));
  const kind = rng.weighted(kinds, (k) => RULES[k].weight);
  const c = rng.weighted(
    pool.filter((x) => x.kind === kind),
    (x) => x.weight,
  );
  const built = c.build(createRng("random-text", w.seed, w.date, c.kind, c.playerId ?? "", c.otherPlayerId ?? ""));
  return {
    dedupeKey: `random:${w.seasonId}:${w.date}`,
    date: w.date,
    kind: c.kind,
    playerId: c.playerId,
    otherPlayerId: c.otherPlayerId,
    importance: built.importance,
    significance: SIGNIFICANCE[built.importance] ?? 20,
    title: built.title,
    text: built.text,
    sourceKey: c.sourceKey,
    effects: built.effects,
  };
}

export const __test = { candidates, history, allowedByHistory, grievance };
