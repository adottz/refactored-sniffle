/**
 * Trade rumors: fiction in the universe, never a confirmed move.
 *
 * A rumor starts with a reporter (credibility comes from the reporter and
 * the outlet), a subject (one of your players other clubs are asking about,
 * or a kind of player your club is said to want), interested clubs and a
 * motivation grounded in the club's situation: the logged record, the
 * club's plan, a contract year, an injury that left a hole, a player who
 * asked to be traded, what the manager said at the podium.
 *
 * Rumors develop (heating up, cooling off) and end: they die down, turn out
 * to be nothing, end with the player leaving the club or getting hurt, or run
 * out of time at the trade deadline. Only an actual trade the user enters
 * completes one (see transactions/record.ts); nothing here ever moves a
 * player.
 *
 * How often rumors start follows the trade rumor frequency slider and the
 * calendar: rare in spring and early in the season, constant in the last two
 * weeks before the deadline, none after it. The front office's private plan
 * (from a meeting) tilts the odds but never appears in a story.
 *
 * Pure: the same world on the same day gives the same rumors.
 */
import { SPRING_TRAINING_DAYS } from "@/lib/domain/calendar";
import { severityPhrase } from "@/lib/domain/enums";
import type { PlayerInfo } from "@/lib/engine/events/types";
import { pressAnswers } from "@/lib/engine/press/display";
import type { ArcEvent } from "@/lib/engine/storylines/types";
import { addDays, diffDays, formatMonthDay } from "@/lib/util/dates";
import { teamPossessive } from "@/lib/util/grammar";
import { createRng, type Rng } from "@/lib/util/rng";
import type { InteractionWorld, JournalistLite, RumorLite } from "../interactions/world";

/** What a club is said to be looking for. */
export const RUMOR_NEEDS = {
  SP: "Starting pitching",
  RP: "Bullpen help",
  C: "A catcher",
  IF: "An infielder",
  OF: "An outfielder",
  BAT: "A bat",
} as const;
export type RumorNeed = keyof typeof RUMOR_NEEDS;

const INFIELD = new Set(["1B", "2B", "3B", "SS", "IF"]);
const OUTFIELD = new Set(["LF", "CF", "RF", "OF"]);

/** Whether a player at this position fills the need a rumor was about. */
export function fillsNeed(need: string | null | undefined, position: string): boolean {
  switch (need) {
    case "SP":
      return position === "SP";
    case "RP":
      return position === "RP";
    case "C":
      return position === "C";
    case "IF":
      return INFIELD.has(position) || position === "UT";
    case "OF":
      return OUTFIELD.has(position) || position === "UT";
    case "BAT":
      return position !== "SP" && position !== "RP";
    default:
      return false;
  }
}

export interface RumorStart {
  /** One new rumor a day at most: rumor:<season>:<date>. */
  dedupeKey: string;
  date: string;
  direction: "SHOPPING" | "TARGET";
  playerId: string | null;
  /** The player's name (SHOPPING), or a description of the kind of player (TARGET). */
  subjectLabel: string;
  need: RumorNeed | null;
  linkedTeamIds: string[];
  credibility: number;
  journalistId: string | null;
  outletName: string;
  motivation: string;
  significance: number;
}

export type RumorOutcome = "STAYED" | "DEADLINE" | "FADED" | "FALSE" | "GONE" | "INJURED";

export interface RumorUpdate {
  rumorId: string;
  date: string;
  /** HEATING_UP and COOLING keep the rumor open; DEAD and STAYED end it. */
  status: "HEATING_UP" | "COOLING" | "DEAD" | "STAYED";
  /** How a rumor ended (null while it's open). */
  outcome: RumorOutcome | null;
  statusLabel: string;
  text: string;
  significance: number;
}

export interface RumorDayOptions {
  /** The front office's deadline plan from a meeting. Private: it tilts the odds and never shows up in a story. */
  stance: string | null;
}

export interface RumorDay {
  start: RumorStart | null;
  updates: RumorUpdate[];
}

const OPEN = new Set(["RUMOR", "HEATING_UP", "COOLING"]);
const SEVERE = new Set(["IL_60", "SEASON_ENDING"]);
const SLUMPING_PEN = new Set(["BLOWN_SAVE", "CLOSER_STRUGGLES"]);

// ---------------------------------------------------------------------------
// Reading the world

function played(w: InteractionWorld): number {
  return w.record.wins + w.record.losses;
}

function pctOf(w: InteractionWorld): number {
  const n = played(w);
  return n ? w.record.wins / n : 0.5;
}

function recordText(w: InteractionWorld): string {
  return `${w.record.wins}-${w.record.losses}`;
}

function pidOf(e: ArcEvent): string | null {
  const v = e.facts.playerId;
  return typeof v === "string" ? v : (e.playerIds[0] ?? null);
}

function recent(w: InteractionWorld, days: number, types: Set<string>): ArcEvent[] {
  const from = addDays(w.date, -days);
  return w.events.filter((e) => types.has(e.type) && e.date > from && e.date <= w.date);
}

/** Days until the deadline (negative once it has passed). */
function toDeadline(w: InteractionWorld): number {
  return diffDays(w.date, w.tradeDeadline);
}

/** Whether rumors can start today: spring training and the season, up to the deadline. */
export function rumorSeason(w: Pick<InteractionWorld, "phase" | "date" | "startDate" | "tradeDeadline" | "regularSeasonEnd">): "SPRING" | "SEASON" | null {
  if (w.date > w.tradeDeadline) return null;
  if (w.phase === "PRESEASON" && w.date >= addDays(w.startDate, -SPRING_TRAINING_DAYS) && w.date < w.startDate) return "SPRING";
  if (w.phase === "REGULAR_SEASON" && w.date >= w.startDate && w.date <= w.regularSeasonEnd) return "SEASON";
  return null;
}

/** A club that's selling: a rebuilding or developing plan, or a losing record. */
function selling(w: InteractionWorld): boolean {
  return w.designation === "REBUILD" || w.designation === "DEVELOPING" || (played(w) >= 20 && pctOf(w) < 0.47);
}

/** A club that's buying: a contending plan, or a winning record. */
function buying(w: InteractionWorld): boolean {
  return w.designation === "CONTENDER" || w.designation === "WIN_NOW" || (played(w) >= 20 && pctOf(w) >= 0.53);
}

/** What the manager said in public about the deadline lately (BUY, SELL or nothing). */
function publicLean(w: InteractionWorld): "BUY" | "SELL" | null {
  let lean: "BUY" | "SELL" | null = null;
  for (const e of recent(w, 21, new Set(["PRESS_CONFERENCE"]))) {
    for (const a of pressAnswers(e)) {
      for (const c of a.claims) {
        if (c.claim === "BUY_AT_DEADLINE") lean = "BUY";
        if (c.claim === "SELL_AT_DEADLINE") lean = "SELL";
      }
    }
  }
  return lean;
}

/** A trade request this season (a random event), by player. */
function tradeRequests(w: InteractionWorld): Map<string, string> {
  const out = new Map<string, string>();
  for (const e of w.events) if (e.type === "RANDOM_EVENT" && e.facts.kind === "TRADE_REQUEST" && typeof e.facts.playerId === "string") out.set(e.facts.playerId, e.date);
  return out;
}

function acquiredLately(w: InteractionWorld, days: number): Set<string> {
  const out = new Set<string>();
  for (const e of recent(w, days, new Set(["TRADE_MADE"]))) {
    const acq = e.facts.acquired;
    if (Array.isArray(acq)) for (const id of acq) out.add(String(id));
  }
  return out;
}

function otherClubs(w: InteractionWorld): string[] {
  return Array.from(w.teams.values())
    .filter((t) => !t.isUser && t.id !== w.team.id)
    .map((t) => t.id)
    .sort();
}

function clubName(w: InteractionWorld, id: string): string {
  return w.teams.get(id)?.name ?? "another club";
}

// ---------------------------------------------------------------------------
// Starting a rumor

/** The daily chance a new rumor starts, before the open-rumor limit. */
export function startChance(w: InteractionWorld, stance: string | null): number {
  const season = rumorSeason(w);
  if (!season) return 0;
  const f = Math.max(0, Math.min(100, w.settings.tradeRumorFrequency)) / 50;
  const days = toDeadline(w);
  const base = season === "SPRING" ? 0.02 : days <= 14 ? 0.16 : days <= 45 ? 0.07 : 0.035;
  const tilt = stance === "STAND_PAT" ? 0.6 : stance === "BUY" || stance === "SELL" || stance === "LISTEN" ? 1.2 : 1;
  return Math.min(0.6, base * f * tilt);
}

/** How many rumors can be open at once: more as the deadline nears. */
export function maxOpen(w: InteractionWorld): number {
  const days = toDeadline(w);
  return days <= 14 ? 4 : days <= 30 ? 3 : 2;
}

function pickSource(w: InteractionWorld, rng: Rng): JournalistLite | null {
  if (!w.journalists.length) return null;
  const roleWeight: Record<string, number> = { INSIDER: 5, NATIONAL_REPORTER: 2, BEAT_WRITER: 2, BLOGGER: 1 };
  return rng.weighted(
    [...w.journalists].sort((a, b) => (a.id < b.id ? -1 : 1)),
    (j) => (roleWeight[j.role] ?? 0.4) * (j.outletFocus === "RUMORS" ? 2 : 1),
  );
}

function credibilityOf(j: JournalistLite | null, rng: Rng): number {
  const base = j ? j.credibility + (j.role === "INSIDER" ? 5 : j.role === "BLOGGER" ? -15 : 0) : 45;
  return Math.max(20, Math.min(95, Math.round(base + rng.int(-10, 10))));
}

interface ShoppingPick {
  player: PlayerInfo;
  motivation: string;
  weight: number;
}

function shoppingCandidates(w: InteractionWorld, open: RumorLite[]): ShoppingPick[] {
  const sell = selling(w);
  const requests = tradeRequests(w);
  const fresh = acquiredLately(w, 21);
  const rumored = new Set(open.map((r) => r.playerId).filter(Boolean));
  const out: ShoppingPick[] = [];
  for (const p of w.players.values()) {
    if (p.rosterStatus !== "ACTIVE" || p.isProspect || p.isRookie || fresh.has(p.id) || rumored.has(p.id)) continue;
    const contractYear = p.contractExpiresAfter === w.seasonYear;
    const requested = requests.get(p.id);
    const star = (p.overall ?? 0) >= 80;
    let weight = 1;
    if (contractYear) weight += 3;
    if (sell && (p.age ?? 0) >= 30) weight += 2;
    if (requested) weight += 6;
    if (star) weight = sell ? weight + 2 : weight * 0.3;
    if ((w.playerMood.get(p.id)?.morale ?? 55) <= 35) weight += 1;
    const motivation = requested
      ? `${p.name} asked for a trade on ${formatMonthDay(requested)}.`
      : contractYear
        ? `${p.name}'s contract runs out after this season, and contenders like a player they can rent for the stretch run.`
        : sell && (p.age ?? 0) >= 30
          ? `At ${recordText(w)}, the ${w.team.short} could be willing to listen on veterans.`
          : sell && star
            ? `Clubs in the ${teamPossessive(w.team.short)} position get calls about their best players.`
            : `Rival clubs have been asking about ${p.name}.`;
    out.push({ player: p, motivation, weight });
  }
  return out.sort((a, b) => (a.player.id < b.player.id ? -1 : 1));
}

const NEED_WORDS: Record<RumorNeed, string[]> = {
  SP: ["a veteran starting pitcher", "a front-line starter", "a controllable starting pitcher"],
  RP: ["a proven late-inning reliever", "a veteran setup reliever", "bullpen help"],
  C: ["a veteran catcher", "an experienced catcher"],
  IF: ["an everyday infielder", "a veteran infielder"],
  OF: ["an everyday outfielder", "a veteran outfielder"],
  BAT: ["a power bat", "a middle-of-the-order bat"],
};

function positionNeed(position: string): RumorNeed {
  if (position === "SP") return "SP";
  if (position === "RP") return "RP";
  if (position === "C") return "C";
  if (INFIELD.has(position)) return "IF";
  if (OUTFIELD.has(position)) return "OF";
  return "BAT";
}

/** What the club is said to want, and why, from injuries, the bullpen's recent trouble and the rotation's depth. */
function targetNeed(w: InteractionWorld, open: RumorLite[], rng: Rng): { need: RumorNeed; motivation: string } {
  const taken = new Set(open.filter((r) => r.direction === "TARGET").map((r) => r.need));
  const hurt = w.injuries
    .filter((i) => i.severity !== "DAY_TO_DAY")
    .map((i) => ({ i, p: w.players.get(i.playerId) }))
    .filter((x): x is { i: (typeof w.injuries)[number]; p: PlayerInfo } => Boolean(x.p))
    .sort((a, b) => (b.p.overall ?? 0) - (a.p.overall ?? 0) || (a.p.id < b.p.id ? -1 : 1));
  const sp = hurt.find((x) => x.p.position === "SP" && (x.p.role === "ACE" || x.p.role === "ROTATION"));
  if (sp && !taken.has("SP")) return { need: "SP", motivation: `With ${sp.p.name} ${severityPhrase(sp.i.severity)}, the rotation is short.` };
  const pen = hurt.find((x) => x.p.role === "CLOSER" || x.p.role === "SETUP");
  if (pen && !taken.has("RP")) return { need: "RP", motivation: `With ${pen.p.name} ${severityPhrase(pen.i.severity)}, the late innings are unsettled.` };
  const penTrouble = recent(w, 21, SLUMPING_PEN).length >= 2;
  if (penTrouble && !taken.has("RP")) return { need: "RP", motivation: "The bullpen has had trouble holding late leads lately." };
  const bat = hurt.find((x) => x.p.role === "STARTER" && x.p.position !== "SP" && x.p.position !== "RP");
  if (bat && !taken.has(positionNeed(bat.p.position))) return { need: positionNeed(bat.p.position), motivation: `With ${bat.p.name} ${severityPhrase(bat.i.severity)}, the lineup has a hole.` };
  const rotation = Array.from(w.players.values()).filter((p) => p.rosterStatus === "ACTIVE" && p.position === "SP" && (p.role === "ACE" || p.role === "ROTATION")).length;
  if (rotation < 5 && !taken.has("SP")) return { need: "SP", motivation: "The rotation is thin." };
  const options = (["SP", "RP", "BAT"] as RumorNeed[]).filter((n) => !taken.has(n));
  const need = options.length ? rng.pick(options) : rng.pick(["SP", "RP", "BAT"] as RumorNeed[]);
  return { need, motivation: played(w) >= 20 ? `At ${recordText(w)}, the front office is said to want reinforcements.` : "The front office is said to want reinforcements." };
}

function planStart(w: InteractionWorld, open: RumorLite[], stance: string | null): RumorStart | null {
  if (open.length >= maxOpen(w)) return null;
  const rng = createRng("rumor-day", w.seed, w.date);
  if (!rng.chance(startChance(w, stance))) return null;
  const lean = publicLean(w);
  const shopping = shoppingCandidates(w, open);
  const requests = tradeRequests(w);
  const sellW = 1 + (selling(w) ? 2 : 0) + (stance === "SELL" || stance === "LISTEN" ? 3 : 0) + (lean === "SELL" ? 2 : 0) + (shopping.some((s) => requests.has(s.player.id)) ? 3 : 0);
  const hurtKey = w.injuries.some((i) => i.severity !== "DAY_TO_DAY" && ["ACE", "ROTATION", "CLOSER", "STARTER"].includes(w.players.get(i.playerId)?.role ?? ""));
  const buyW = 1 + (buying(w) ? 2 : 0) + (stance === "BUY" ? 3 : 0) + (lean === "BUY" ? 2 : 0) + (hurtKey ? 2 : 0);
  const direction = !shopping.length ? "TARGET" : rng.weighted(["SHOPPING", "TARGET"] as const, (d) => (d === "SHOPPING" ? sellW : buyW));
  const j = pickSource(w, rng);
  const credibility = credibilityOf(j, rng);
  const clubs = otherClubs(w);
  if (direction === "SHOPPING") {
    const pick = rng.weighted(shopping, (s) => s.weight);
    const linked = clubs.length ? rng.sample(clubs, Math.min(clubs.length, rng.int(1, 2))).sort() : [];
    const star = (pick.player.overall ?? 0) >= 80;
    return {
      dedupeKey: `rumor:${w.seasonId}:${w.date}`,
      date: w.date,
      direction,
      playerId: pick.player.id,
      subjectLabel: pick.player.name,
      need: null,
      linkedTeamIds: linked,
      credibility,
      journalistId: j?.id ?? null,
      outletName: j?.outletName ?? "a league source",
      motivation: pick.motivation,
      significance: 35 + (credibility >= 70 ? 10 : 0) + (star ? 10 : 0),
    };
  }
  const { need, motivation } = targetNeed(w, open, rng);
  const linked = clubs.length && rng.chance(0.7) ? [rng.pick(clubs)] : [];
  return {
    dedupeKey: `rumor:${w.seasonId}:${w.date}`,
    date: w.date,
    direction,
    playerId: null,
    subjectLabel: rng.pick(NEED_WORDS[need]),
    need,
    linkedTeamIds: linked,
    credibility,
    journalistId: j?.id ?? null,
    outletName: j?.outletName ?? "a league source",
    motivation,
    significance: 30 + (credibility >= 70 ? 10 : 0),
  };
}

// ---------------------------------------------------------------------------
// Developing and ending rumors

function subjectOf(w: InteractionWorld, r: RumorLite): string {
  return (r.playerId && w.players.get(r.playerId)?.name) || r.subjectLabel;
}

function sourceOf(w: InteractionWorld, r: RumorLite): string {
  return w.journalists.find((j) => j.id === r.journalistId)?.outletName ?? "the original report";
}

/** What the manager said at the podium about this rumor's player since its last update. */
function podium(w: InteractionWorld, r: RumorLite): "COOL" | "HEAT" | null {
  if (!r.playerId) return null;
  let signal: "COOL" | "HEAT" | null = null;
  for (const e of recent(w, 7, new Set(["PRESS_CONFERENCE"]))) {
    if (e.date < r.lastUpdate || e.date < r.date) continue;
    for (const a of pressAnswers(e)) {
      for (const c of a.claims) {
        if (c.playerId !== r.playerId) continue;
        if (c.claim === "NO_TRADE" || c.claim === "DISMISS_RUMOR") signal = "COOL";
        if (c.claim === "CONFIRM_INTEREST") signal = "HEAT";
      }
    }
  }
  return signal;
}

function update(r: RumorLite, date: string, status: RumorUpdate["status"], outcome: RumorOutcome | null, statusLabel: string, text: string, significance: number): RumorUpdate {
  return { rumorId: r.id, date, status, outcome, statusLabel, text, significance };
}

function planUpdate(w: InteractionWorld, r: RumorLite, stance: string | null, requests: Map<string, string>): RumorUpdate | null {
  const subject = subjectOf(w, r);
  const shopping = r.direction === "SHOPPING";
  // The deadline settles every rumor still open, as of the day after it.
  if (w.date > w.tradeDeadline) {
    const day = addDays(w.tradeDeadline, 1);
    return shopping
      ? update(r, day, "STAYED", "STAYED", "Stayed put", `The deadline passed, and ${subject} is still with the ${w.team.short}.`, 25)
      : update(r, day, "DEAD", "DEADLINE", "Deadline passed", `The deadline passed without a deal for ${subject}.`, 10);
  }
  if (shopping && r.playerId) {
    const p = w.players.get(r.playerId);
    if (!p) return update(r, w.date, "DEAD", "GONE", "No longer with the club", `${subject} is no longer with the ${w.team.short}, so the talk is over.`, 15);
    const injury = w.injuries.find((i) => i.playerId === r.playerId && SEVERE.has(i.severity));
    if (injury) return update(r, w.date, "DEAD", "INJURED", "Off the market", `${p.name} is ${severityPhrase(injury.severity)}, which takes ${p.lastName} off the market.`, 20);
  }
  const since = diffDays(r.lastUpdate, w.date);
  if (since < 1) return null;
  const signal = podium(w, r);
  if (signal === "COOL" && r.status !== "COOLING") return update(r, w.date, "COOLING", null, "Cooling off", `After ${w.managerName}'s comments, the talk around ${subject} has cooled.`, 20);
  if (signal === "HEAT" && r.status !== "HEATING_UP") return update(r, w.date, "HEATING_UP", null, "Heating up", `${w.managerName} acknowledged the interest, and the talk around ${subject} has picked up.`, 30);
  if (since < 2) return null;
  if (r.status === "COOLING" && since >= 5) {
    return r.credibility < 45
      ? update(r, w.date, "DEAD", "FALSE", "Nothing to it", `The report about ${subject} doesn't appear to have had much behind it.`, 15)
      : update(r, w.date, "DEAD", "FADED", "Died down", `The talk around ${subject} has died down.`, 15);
  }
  // Keyed by what the rumor is (not its row id), so the same universe develops the same way wherever it's stored.
  const rng = createRng("rumor-update", w.seed, r.date, r.direction, r.subjectLabel, w.date);
  const days = toDeadline(w);
  const age = diffDays(r.date, w.date);
  const aligned = (stance === "BUY" && !shopping) || ((stance === "SELL" || stance === "LISTEN") && shopping);
  let heat = 0.08 + (days <= 14 ? 0.15 : 0) + (r.credibility >= 65 ? 0.05 : 0) + (aligned ? 0.1 : 0) + (r.playerId && requests.has(r.playerId) ? 0.1 : 0) - (stance === "STAND_PAT" ? 0.1 : 0);
  let cool = 0.08 + (days > 30 ? 0.05 : 0) + (r.credibility < 45 ? 0.08 : 0) + (shopping && buying(w) && !selling(w) ? 0.05 : 0) + (stance === "STAND_PAT" ? 0.1 : 0) + (age >= 40 ? 0.2 : 0);
  if (r.status === "HEATING_UP" && since < 5) heat = 0;
  if (r.status === "COOLING") heat *= 0.5;
  heat = Math.max(0, heat);
  cool = Math.max(0, cool);
  const roll = rng.next();
  const where = (r.journalistId && sourceOf(w, r)) || "the original report";
  if (roll < heat && r.status !== "HEATING_UP") {
    const club = r.linkedTeamIds.length ? clubName(w, rng.pick([...r.linkedTeamIds].sort())) : null;
    return update(
      r,
      w.date,
      "HEATING_UP",
      null,
      "Heating up",
      shopping
        ? `Talks involving ${subject} have picked up, according to ${where}${club ? `, with the ${club} still in the mix` : ""}.`
        : `The ${teamPossessive(w.team.short)} interest in ${subject} is real, according to ${where}, and talks have picked up${club ? ` with the ${club}` : ""}.`,
      30,
    );
  }
  if (roll >= heat && roll < heat + cool && r.status !== "COOLING") {
    return update(r, w.date, "COOLING", null, "Cooling off", shopping ? `The talk around ${subject} has cooled; rival clubs have reportedly moved on to other options.` : `The ${teamPossessive(w.team.short)} search for ${subject} has reportedly cooled.`, 15);
  }
  return null;
}

/** Today's rumor news: maybe a new rumor, and at most one development for each open rumor. */
export function planRumorDay(w: InteractionWorld, opts: RumorDayOptions): RumorDay {
  const open = w.rumors.filter((r) => OPEN.has(r.status)).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id < b.id ? -1 : 1));
  const requests = tradeRequests(w);
  const updates: RumorUpdate[] = [];
  for (const r of open) {
    const u = planUpdate(w, r, opts.stance, requests);
    if (u) updates.push(u);
  }
  const stillOpen = open.filter((r) => !updates.some((u) => u.rumorId === r.id && u.outcome));
  const start = w.settings.tradeRumorFrequency > 0 ? planStart(w, stillOpen, opts.stance) : null;
  return { start, updates };
}

export const __test = { shoppingCandidates, targetNeed, publicLean, podium };
