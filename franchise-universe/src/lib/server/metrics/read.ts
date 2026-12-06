/**
 * Current metrics, computed on read from the same inputs the engine uses:
 * the base values the user set, the logged results (performance) and the
 * logged metric changes (narrative). Nothing here is stored, so a corrected
 * game or an undone decision is reflected the next time anything reads it.
 */
import { OWNER_EXPECTATIONS, type NarrativeDifficulty, type OrgMetric, type OwnerExpectation, type PlayerMetric } from "@/lib/domain/enums";
import { hotSeatTimeline, orgMetricsAt, playerMetricsAt, relationshipValue, teamForm, type MetricChangeLite, type MetricValue, type OrgInput, type PlayerPerfEvent } from "@/lib/engine/metrics/compute";
import { sortGames } from "@/lib/stats/types";
import { maxDate } from "@/lib/util/dates";
import type { DbClient } from "../db-types";
import { decodePayload } from "../engine/events";
import { loadSeasonSnapshot, type SeasonSnapshot } from "../snapshot";

export async function loadMetricChanges(db: DbClient, franchiseId: string): Promise<MetricChangeLite[]> {
  const rows = await db.metricChange.findMany({ where: { franchiseId, voided: false } });
  return rows.map((c) => ({ id: c.id, date: c.date, metric: c.metric, playerId: c.playerId, otherPlayerId: c.otherPlayerId, teamId: c.teamId, delta: c.delta, halfLifeDays: c.halfLifeDays, voided: c.voided, reason: c.reason, source: c.source }));
}

/** The organization metric inputs for a season (shared with the engine run, so both agree). */
export function buildOrgInput(snap: SeasonSnapshot, changes: MetricChangeLite[], moraleOffset?: number): OrgInput {
  const fo = snap.franchise.frontOffice;
  return {
    games: snap.games,
    prior: snap.prior,
    designation: snap.input.designation,
    ownerExpectation: (snap.franchise.ownerExpectation in OWNER_EXPECTATIONS ? snap.franchise.ownerExpectation : "WINNING_RECORD") as OwnerExpectation,
    ownerStyle: fo?.ownerStyle ?? "PATIENT",
    difficulty: snap.franchise.narrativeDifficulty as NarrativeDifficulty,
    base: {
      ownerConfidence: fo?.baseOwnerConfidence ?? 60,
      fanSentiment: fo?.baseFanSentiment ?? 55,
      managerReputation: fo?.baseManagerReputation ?? 50,
      mediaRelations: fo?.baseMediaRelations ?? 50,
    },
    changes,
    moraleOffset,
  };
}

/** The dates the hot seat is checked on: each logged game and each owner-confidence change in the season. */
export function hotSeatDates(snap: SeasonSnapshot, changes: readonly MetricChangeLite[], asOf: string): string[] {
  return Array.from(
    new Set([
      ...snap.games.filter((g) => g.date <= asOf).map((g) => g.date),
      ...changes.filter((c) => c.metric === "OWNER_CONFIDENCE" && !c.playerId && c.date >= snap.season.startDate && c.date <= asOf).map((c) => c.date),
    ]),
  ).sort();
}

/** The date the season's metrics are read on: the clock, or the season's end once it's over. */
export function metricsAsOf(snap: SeasonSnapshot): string {
  const { season, franchise, games } = snap;
  if (season.status === "COMPLETED") return season.completedDate ?? season.regularSeasonEnd;
  const last = sortGames(games).at(-1)?.date;
  return last ? maxDate(franchise.currentDate, last) : franchise.currentDate;
}

export interface UniverseMetrics {
  asOf: string;
  org: Record<OrgMetric, MetricValue>;
  hotSeat: { level: 0 | 1 | 2 | 3; confidence: number };
  /** The user's organization only (active, minors, injured list). */
  players: Map<string, Record<PlayerMetric, MetricValue>>;
  /** Relationship values between teammates with a stored relationship. */
  relationships: Array<{ playerAId: string; playerBId: string; kind: string; value: number }>;
  changes: MetricChangeLite[];
}

const ORG_STATUSES = new Set(["ACTIVE", "MINORS", "INJURED"]);

export async function computeMetrics(db: DbClient, snap: SeasonSnapshot, opts: { asOf?: string; changes?: MetricChangeLite[] } = {}): Promise<UniverseMetrics> {
  const franchiseId = snap.franchise.id;
  const asOf = opts.asOf ?? metricsAsOf(snap);
  const changes = opts.changes ?? (await loadMetricChanges(db, franchiseId));
  const [eventRows, injuries, rels] = await Promise.all([
    db.narrativeEvent.findMany({ where: { franchiseId, seasonId: snap.season.id, status: "ACTIVE" }, select: { type: true, date: true, significance: true, payload: true } }),
    db.injury.findMany({ where: { franchiseId, OR: [{ actualReturnDate: null }, { actualReturnDate: { gt: asOf } }], date: { lte: asOf } }, select: { playerId: true } }),
    db.relationship.findMany({ where: { franchiseId } }),
  ]);
  const perf: PlayerPerfEvent[] = eventRows.map((r) => {
    const p = decodePayload(r.payload);
    return { date: r.date, type: r.type, significance: r.significance, playerIds: p.playerIds, teamIds: p.teamIds, facts: p.facts };
  });
  const injured = new Set(injuries.map((i) => i.playerId));
  const form = teamForm(snap.games, asOf);
  const players = new Map<string, Record<PlayerMetric, MetricValue>>();
  let moraleSum = 0;
  let moraleN = 0;
  for (const p of snap.players) {
    if (p.teamId !== snap.userTeam.id || !ORG_STATUSES.has(p.rosterStatus)) continue;
    const m = playerMetricsAt(
      { id: p.id, baseMorale: p.baseMorale, baseTrust: p.baseTrust, baseConfidence: p.baseConfidence, baseFanApproval: p.baseFanApproval, injured: injured.has(p.id) || p.rosterStatus === "INJURED" },
      perf,
      changes,
      form,
      asOf,
    );
    players.set(p.id, m);
    if (p.rosterStatus === "ACTIVE") {
      moraleSum += m.PLAYER_MORALE.value - 60;
      moraleN++;
    }
  }
  const orgInput = buildOrgInput(snap, changes, moraleN ? moraleSum / moraleN : 0);
  const org = orgMetricsAt(orgInput, asOf);
  const timeline = hotSeatTimeline(orgInput, hotSeatDates(snap, changes, asOf));
  const last = timeline.at(-1);
  const relationships = rels
    .filter((r) => players.has(r.playerAId) && players.has(r.playerBId))
    .map((r) => ({ playerAId: r.playerAId, playerBId: r.playerBId, kind: r.kind, value: relationshipValue(r.baseValue, r.playerAId, r.playerBId, changes, asOf) }));
  return { asOf, org, hotSeat: { level: last?.level ?? 0, confidence: org.OWNER_CONFIDENCE.value }, players, relationships, changes };
}

/** Metrics for the franchise's current season. */
export async function currentMetrics(db: DbClient, franchiseId: string): Promise<UniverseMetrics> {
  const snap = await loadSeasonSnapshot(db, franchiseId);
  return computeMetrics(db, snap);
}
