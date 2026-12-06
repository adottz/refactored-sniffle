/**
 * Organization and player metrics.
 *
 * value = base + performance + narrative
 *  - base: the starting value the user set up (front office / player profile);
 *  - performance: computed from logged results (record vs expectations, recent
 *    form, the player's recent events), so a corrected game corrects it;
 *  - narrative: the sum of logged MetricChange rows (press answers,
 *    conversations, promises, decisions), each fading with its half-life.
 *
 * Nothing changes a metric without a recorded cause, and the breakdown is
 * shown to the user.
 */
import {
  DESIGNATION_EXPECTED_PCT,
  DIFFICULTY_NEGATIVE_MULT,
  OWNER_EXPECTED_PCT,
  type Designation,
  type NarrativeDifficulty,
  type OrgMetric,
  type OwnerExpectation,
  type PlayerMetric,
} from "@/lib/domain/enums";
import { isWin, regularSeason, postseason, sortGames, type GameRecord, type PriorRecord } from "@/lib/stats/types";
import { diffDays } from "@/lib/util/dates";
import { clamp } from "@/lib/util/format";

export interface MetricChangeLite {
  id: string;
  date: string;
  metric: string;
  playerId: string | null;
  otherPlayerId: string | null;
  teamId: string | null;
  delta: number;
  halfLifeDays: number | null;
  voided: boolean;
  reason: string;
  source: string;
}

export interface MetricValue {
  value: number;
  base: number;
  performance: number;
  narrative: number;
}

/** A change's remaining effect on a date (0 before it happened). */
export function remaining(c: Pick<MetricChangeLite, "date" | "delta" | "halfLifeDays" | "voided">, asOf: string): number {
  if (c.voided || c.date > asOf) return 0;
  if (c.halfLifeDays == null || c.halfLifeDays <= 0) return c.delta;
  const days = diffDays(c.date, asOf);
  return c.delta * Math.pow(0.5, days / c.halfLifeDays);
}

export function narrativeSum(changes: readonly MetricChangeLite[], asOf: string, filter: (c: MetricChangeLite) => boolean): number {
  let sum = 0;
  for (const c of changes) if (filter(c)) sum += remaining(c, asOf);
  return sum;
}

const OWNER_STYLE_NEG: Record<string, number> = { PATIENT: 0.7, DEMANDING: 1.25, MEDDLING: 1.1, FRUGAL: 0.9, WIN_AT_ALL_COSTS: 1.4 };
const OWNER_STYLE_POS: Record<string, number> = { PATIENT: 1, DEMANDING: 0.85, MEDDLING: 1, FRUGAL: 1.1, WIN_AT_ALL_COSTS: 0.8 };

export interface OrgInput {
  games: readonly GameRecord[];
  prior: PriorRecord;
  designation: Designation;
  ownerExpectation: OwnerExpectation;
  ownerStyle: string;
  difficulty: NarrativeDifficulty;
  base: { ownerConfidence: number; fanSentiment: number; managerReputation: number; mediaRelations: number };
  changes: readonly MetricChangeLite[];
  /** Average player morale offset (morale - 60), for clubhouse chemistry. */
  moraleOffset?: number;
}

interface Form {
  wins: number;
  losses: number;
  pct: number;
  sampleWeight: number;
  last10Wins: number;
  last10Games: number;
  streak: number;
  seriesWon: number;
  champion: boolean;
  eliminated: boolean;
}

function formAt(input: OrgInput, asOf: string): Form {
  const ordered = sortGames(input.games.filter((g) => g.date <= asOf));
  const reg = regularSeason(ordered);
  const wins = input.prior.wins + reg.filter(isWin).length;
  const losses = input.prior.losses + reg.filter((g) => !isWin(g)).length;
  const games = wins + losses;
  const last10 = reg.slice(-10);
  let streak = input.prior.streak;
  for (const g of reg) {
    const w = isWin(g);
    streak = w ? (streak > 0 ? streak + 1 : 1) : streak < 0 ? streak - 1 : -1;
  }
  const post = postseason(ordered);
  // Postseason series results, by round.
  const rounds = new Map<string, { w: number; l: number; len: number }>();
  for (const g of post) {
    const key = `${g.postseasonRound}:${g.opponentId}`;
    const r = rounds.get(key) ?? { w: 0, l: 0, len: g.seriesLength ?? 7 };
    if (isWin(g)) r.w++;
    else r.l++;
    rounds.set(key, r);
  }
  let seriesWon = 0;
  let eliminated = false;
  let champion = false;
  for (const [key, r] of rounds) {
    const need = Math.floor(r.len / 2) + 1;
    if (r.w >= need) {
      seriesWon++;
      if (key.startsWith("WORLD_SERIES")) champion = true;
    } else if (r.l >= need) eliminated = true;
  }
  return {
    wins,
    losses,
    pct: games ? wins / games : 0.5,
    sampleWeight: Math.min(1, games / 30),
    last10Wins: last10.filter(isWin).length,
    last10Games: last10.length,
    streak,
    seriesWon,
    champion,
    eliminated,
  };
}

function scaleNeg(x: number, mult: number): number {
  return x < 0 ? x * mult : x;
}

export function orgMetricsAt(input: OrgInput, asOf: string): Record<OrgMetric, MetricValue> {
  const f = formAt(input, asOf);
  const neg = DIFFICULTY_NEGATIVE_MULT[input.difficulty] ?? 1;
  const ownerExp = OWNER_EXPECTED_PCT[input.ownerExpectation] ?? 0.5;
  const fanExp = DESIGNATION_EXPECTED_PCT[input.designation] ?? 0.5;
  const formDelta = f.last10Games ? f.last10Wins - f.last10Games / 2 : 0;
  const narrative = (m: string) => narrativeSum(input.changes, asOf, (c) => c.metric === m && !c.playerId);

  // Owner confidence.
  let ownerPerf = (f.pct - ownerExp) * 220 * f.sampleWeight;
  ownerPerf = ownerPerf < 0 ? ownerPerf * neg * (OWNER_STYLE_NEG[input.ownerStyle] ?? 1) : ownerPerf * (OWNER_STYLE_POS[input.ownerStyle] ?? 1);
  ownerPerf = clamp(ownerPerf, -45, 30) + formDelta * 1.2 * f.sampleWeight + f.seriesWon * 6 + (f.champion ? 20 : 0);

  // Fan sentiment.
  const fanPerf =
    clamp(scaleNeg((f.pct - fanExp) * 160 * f.sampleWeight, neg), -30, 30) +
    formDelta * 2 * Math.min(1, f.last10Games / 5) +
    Math.sign(f.streak) * Math.min(Math.abs(f.streak), 8) * 1.2 +
    f.seriesWon * 5 +
    (f.champion ? 20 : 0);

  // Manager reputation.
  const repPerf = clamp((f.pct - 0.5) * 100 * f.sampleWeight, -25, 25) + f.seriesWon * 4 + (f.champion ? 15 : 0);

  // Public pressure (higher = more pressure).
  const gap = (fanExp - f.pct) * 200 * f.sampleWeight;
  const pressurePerf = clamp(gap > 0 ? gap * neg : gap, -20, 45) + (f.streak < 0 ? Math.min(-f.streak, 8) * 2.5 : -Math.min(f.streak, 8) * 1.5) - f.seriesWon * 6;

  const chemistryPerf = (input.moraleOffset ?? 0) * 0.5 + formDelta * 0.8 * Math.min(1, f.last10Games / 5);

  const make = (base: number, performance: number, metric: OrgMetric): MetricValue => {
    const n = narrative(metric);
    return { base, performance: round(performance), narrative: round(n), value: Math.round(clamp(base + performance + n, 0, 100)) };
  };
  return {
    OWNER_CONFIDENCE: make(input.base.ownerConfidence, ownerPerf, "OWNER_CONFIDENCE"),
    FAN_SENTIMENT: make(input.base.fanSentiment, fanPerf, "FAN_SENTIMENT"),
    MANAGER_REPUTATION: make(input.base.managerReputation, repPerf, "MANAGER_REPUTATION"),
    MEDIA_RELATIONS: make(input.base.mediaRelations, 0, "MEDIA_RELATIONS"),
    PUBLIC_PRESSURE: make(30, pressurePerf, "PUBLIC_PRESSURE"),
    CLUBHOUSE_CHEMISTRY: make(55, chemistryPerf, "CLUBHOUSE_CHEMISTRY"),
  };
}

function round(n: number): number {
  return Math.round(n * 10) / 10;
}

// ------------------------------------------------------------------ players

export interface PlayerPerfEvent {
  date: string;
  type: string;
  significance: number;
  playerIds: string[];
  teamIds?: string[];
  facts: Record<string, unknown>;
}

const GOOD = new Set(["MULTI_HR_GAME", "BIG_HITTING_GAME", "HR_BURST", "DOMINANT_START", "QS_STREAK", "ACE_FORM", "SCORELESS_STREAK", "SAVE_STREAK", "CLUTCH_RUN", "CARRYING_TEAM", "PLAYER_HOT", "POWER_PACE", "CYCLE", "GRAND_SLAM", "HITTING_STREAK", "SLUMP_BROKEN", "WALK_OFF_WIN", "NO_HITTER", "MILESTONE_REACHED", "DEFENSIVE_GEM", "FIRST_CAREER"]);
const BAD = new Set(["ROUGH_START", "POOR_START_STREAK", "PLAYER_SLUMP", "HITLESS_SLUMP", "CLOSER_STRUGGLES", "COSTLY_ERROR", "BLOWN_SAVE", "PLAYER_EJECTED"]);

export function performanceScore(events: readonly PlayerPerfEvent[], playerId: string, asOf: string): number {
  let score = 0;
  for (const e of events) {
    if (e.date > asOf) continue;
    const involved = e.type === "BLOWN_SAVE" ? e.facts.pitcherId === playerId : e.type === "WALK_OFF_WIN" ? e.facts.heroId === playerId : e.type === "NO_HITTER" ? e.facts.starterId === playerId : e.playerIds.includes(playerId);
    if (!involved) continue;
    const sign = GOOD.has(e.type) ? 1 : BAD.has(e.type) ? -1 : 0;
    if (!sign) continue;
    const age = diffDays(e.date, asOf);
    if (age > 45) continue;
    score += sign * (e.significance / 10) * Math.pow(0.5, age / 14);
  }
  return clamp(score, -25, 25);
}

export interface PlayerBase {
  id: string;
  baseMorale: number;
  baseTrust: number;
  baseConfidence: number;
  baseFanApproval: number;
  injured: boolean;
}

export function playerMetricsAt(p: PlayerBase, events: readonly PlayerPerfEvent[], changes: readonly MetricChangeLite[], teamForm: number, asOf: string): Record<PlayerMetric, MetricValue> {
  const perf = performanceScore(events, p.id, asOf);
  const n = (m: string) => narrativeSum(changes, asOf, (c) => c.metric === m && c.playerId === p.id);
  const make = (base: number, performance: number, metric: PlayerMetric): MetricValue => {
    const nar = n(metric);
    return { base, performance: round(performance), narrative: round(nar), value: Math.round(clamp(base + performance + nar, 0, 100)) };
  };
  return {
    PLAYER_MORALE: make(p.baseMorale, perf * 0.5 + teamForm * 0.8 - (p.injured ? 5 : 0), "PLAYER_MORALE"),
    PLAYER_CONFIDENCE: make(p.baseConfidence, perf * 0.9, "PLAYER_CONFIDENCE"),
    PLAYER_TRUST: make(p.baseTrust, 0, "PLAYER_TRUST"),
    PLAYER_FAN_APPROVAL: make(p.baseFanApproval, perf * 0.8, "PLAYER_FAN_APPROVAL"),
  };
}

/** Team form over the last ten games: wins minus half the games (-5..5). */
export function teamForm(games: readonly GameRecord[], asOf: string): number {
  const reg = regularSeason(sortGames(games.filter((g) => g.date <= asOf))).slice(-10);
  if (!reg.length) return 0;
  return reg.filter(isWin).length - reg.length / 2;
}

export function relationshipValue(base: number, a: string, b: string, changes: readonly MetricChangeLite[], asOf: string): number {
  const n = narrativeSum(changes, asOf, (c) => c.metric === "RELATIONSHIP" && ((c.playerId === a && c.otherPlayerId === b) || (c.playerId === b && c.otherPlayerId === a)));
  return Math.round(clamp(base + n, -100, 100));
}

// ------------------------------------------------------------------ hot seat

export interface HotSeatPoint {
  date: string;
  level: 0 | 1 | 2 | 3;
  confidence: number;
}

export function hotSeatLevel(confidence: number): 0 | 1 | 2 | 3 {
  return confidence <= 15 ? 3 : confidence <= 25 ? 2 : confidence <= 35 ? 1 : 0;
}

/**
 * Owner confidence after each logged game, with hysteresis so the level only
 * eases once confidence recovers 8 points above the threshold.
 */
export function hotSeatTimeline(input: OrgInput, dates: readonly string[]): HotSeatPoint[] {
  const out: HotSeatPoint[] = [];
  let level: 0 | 1 | 2 | 3 = 0;
  const easeAt: Record<number, number> = { 1: 43, 2: 33, 3: 23 };
  for (const date of dates) {
    const conf = orgMetricsAt(input, date).OWNER_CONFIDENCE.value;
    const raw = hotSeatLevel(conf);
    if (raw > level) level = raw;
    else if (level > 0 && conf >= easeAt[level]) level = hotSeatLevel(conf) as 0 | 1 | 2 | 3;
    out.push({ date, level, confidence: conf });
  }
  return out;
}

/** Rivalry heat with an opponent: base plus this season's flashpoints. */
export function rivalryHeat(base: number, opponentId: string, events: readonly PlayerPerfEvent[]): number {
  let heat = base;
  for (const e of events) {
    if (e.facts.opponentId !== opponentId && !e.teamIds?.includes(opponentId)) continue;
    if (e.type === "GAME_MOMENT" && e.facts.moment === "BENCHES_CLEARED") heat += 8;
    else if (e.type === "GAME_MOMENT" && e.facts.moment === "RIVALRY_HEAT") heat += 4;
    else if (e.type === "SWEEP" || e.type === "SWEPT") heat += 3;
    else if (e.type === "WALK_OFF_WIN" || e.type === "WALK_OFF_LOSS") heat += 2;
    else if (e.type === "POSTSEASON_SERIES_WON" || e.type === "ELIMINATED") heat += 10;
  }
  return clamp(Math.round(heat), 0, 100);
}
