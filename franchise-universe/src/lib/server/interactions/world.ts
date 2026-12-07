/**
 * Builds what the interactive engines see (press conferences, clubhouse
 * conversations, front office meetings, the daily cycle) from stored facts:
 * logged games and moves, derived events and storylines, current metrics and
 * the fictional world created at setup.
 */
import { DESIGNATIONS, type Designation } from "@/lib/domain/enums";
import type { PlayerInfo } from "@/lib/engine/events/types";
import { isPrivateArc } from "@/lib/engine/storylines/types";
import type { ContradictionLite, InteractionWorld } from "@/lib/engine/interactions/world";
import { isWin, regularSeason, sortGames } from "@/lib/stats/types";
import { addDays } from "@/lib/util/dates";
import { parseJson } from "@/lib/util/format";
import type { DbClient } from "../db-types";
import { toArcEvent } from "../engine/events";
import { computeMetrics, type UniverseMetrics } from "../metrics/read";
import { loadSeasonSnapshot, type SeasonSnapshot } from "../snapshot";

const ORG_STATUSES = new Set(["ACTIVE", "MINORS", "INJURED"]);
const OPEN_ARC = ["DEVELOPING", "ACTIVE", "ESCALATING", "DORMANT"];
const OPEN_RUMOR = ["RUMOR", "HEATING_UP", "COOLING"];

/** How long reporters keep a contradicted statement on their list. */
export const CHALLENGE_WINDOW_DAYS = 21;

export interface BuiltWorld {
  world: InteractionWorld;
  snap: SeasonSnapshot;
  metrics: UniverseMetrics;
}

export async function buildInteractionWorld(db: DbClient, franchiseId: string, opts: { snap?: SeasonSnapshot; metrics?: UniverseMetrics; date?: string } = {}): Promise<BuiltWorld> {
  const snap = opts.snap ?? (await loadSeasonSnapshot(db, franchiseId));
  const { franchise, season, settings, userTeam } = snap;
  const date = opts.date ?? franchise.currentDate;
  const metrics = opts.metrics ?? (await computeMetrics(db, snap, { asOf: date }));
  const fo = franchise.frontOffice;

  const [journalists, eventRows, storylines, injuries, rumors, contradicted] = await Promise.all([
    db.journalist.findMany({ where: { franchiseId, active: true }, include: { outlet: true } }),
    db.narrativeEvent.findMany({ where: { franchiseId, seasonId: season.id, status: "ACTIVE", date: { lte: date } }, orderBy: [{ date: "asc" }, { createdAt: "asc" }] }),
    db.storyline.findMany({ where: { franchiseId, seasonId: season.id, dismissed: false, status: { in: OPEN_ARC } }, include: { players: { select: { playerId: true } } } }),
    db.injury.findMany({ where: { franchiseId, status: "ACTIVE", date: { lte: date } } }),
    db.tradeRumor.findMany({ where: { franchiseId, seasonId: season.id, status: { in: OPEN_RUMOR }, date: { lte: date } } }),
    db.memoryFact.findMany({ where: { franchiseId, kind: "STATEMENT", sourceType: "PRESS", status: "CONTRADICTED", resolvedDate: { gte: addDays(date, -CHALLENGE_WINDOW_DAYS), lte: date } }, orderBy: { resolvedDate: "desc" } }),
  ]);

  // Contradictions reporters haven't asked about yet.
  const statementIds = contradicted.map((m) => m.sourceId).filter((x): x is string => Boolean(x));
  const statements = statementIds.length ? await db.managerStatement.findMany({ where: { id: { in: statementIds } } }) : [];
  const byId = new Map(statements.map((s) => [s.id, s]));
  const contradictions: ContradictionLite[] = [];
  const seenStatements = new Set<string>();
  for (const m of contradicted) {
    const st = m.sourceId ? byId.get(m.sourceId) : undefined;
    if (!st || st.challengedDate || seenStatements.has(st.id)) continue;
    seenStatements.add(st.id);
    contradictions.push({ memoryId: m.id, statementId: st.id, date: m.date, contradictedOn: m.resolvedDate ?? date, quote: m.text, action: m.verdictNote ?? "", subjectPlayerId: m.subjectPlayerId });
  }

  const players = new Map<string, PlayerInfo>();
  for (const [id, p] of snap.input.players) if (p.teamId === userTeam.id && ORG_STATUSES.has(p.rosterStatus)) players.set(id, p);

  const games = sortGames(snap.games.filter((g) => g.date <= date));
  const reg = regularSeason(games);
  let streak = snap.prior.streak;
  for (const g of reg) {
    const w = isWin(g);
    streak = w ? (streak > 0 ? streak + 1 : 1) : streak < 0 ? streak - 1 : -1;
  }
  const wins = snap.prior.wins + reg.filter(isWin).length;
  const losses = snap.prior.losses + reg.filter((g) => !isWin(g)).length;

  const playerMood = new Map<string, { morale: number; trust: number; confidence: number }>();
  for (const [id, m] of metrics.players) playerMood.set(id, { morale: m.PLAYER_MORALE.value, trust: m.PLAYER_TRUST.value, confidence: m.PLAYER_CONFIDENCE.value });

  const world: InteractionWorld = {
    seed: franchise.seed,
    date,
    seasonId: season.id,
    seasonYear: season.year,
    phase: season.phase,
    startDate: season.startDate,
    tradeDeadline: season.tradeDeadline,
    regularSeasonEnd: season.regularSeasonEnd,
    seasonLength: season.seasonLength,
    managerName: franchise.managerName,
    managerPersonality: franchise.managerPersonality,
    team: { id: userTeam.id, name: userTeam.city ? `${userTeam.city} ${userTeam.name}` : userTeam.name, short: userTeam.name, abbr: userTeam.abbr },
    designation: (snap.input.designation in DESIGNATIONS ? snap.input.designation : "DEVELOPING") as Designation,
    ownerExpectation: franchise.ownerExpectation,
    ownerName: fo?.ownerName ?? "The owner",
    ownerStyle: fo?.ownerStyle ?? "PATIENT",
    gmName: fo?.gmName ?? "The general manager",
    budgetLevel: fo?.budgetLevel ?? "MEDIUM",
    record: { wins, losses, streak },
    players,
    teams: snap.input.teams,
    journalists: journalists.map((j) => ({ id: j.id, name: j.name, role: j.role, personality: j.personality, outletName: j.outlet.name, outletFocus: j.outlet.focus, credibility: j.credibility })),
    games,
    events: eventRows.map(toArcEvent),
    arcs: storylines.map((s) => ({ arcKey: s.arcKey, type: s.type, title: s.userTitle ?? s.title, status: s.status, importance: s.importance, playerIds: s.players.map((p) => p.playerId), private: isPrivateArc({ state: parseJson<Record<string, unknown>>(s.state, {}) }) })),
    injuries: injuries.map((i) => ({ id: i.id, playerId: i.playerId, severity: i.severity, description: i.description, date: i.date, expectedReturnDate: i.expectedReturnDate })),
    rumors: rumors.map((r) => ({
      id: r.id,
      playerId: r.playerId,
      subjectLabel: r.subjectLabel,
      direction: r.direction,
      need: r.need,
      credibility: r.credibility,
      status: r.status,
      date: r.date,
      lastUpdate: parseJson<Array<{ date: string }>>(r.updates, []).at(-1)?.date ?? r.date,
      linkedTeamIds: parseJson<string[]>(r.linkedTeamIds, []),
      journalistId: r.sourceJournalistId,
    })),
    contradictions,
    playerMood,
    relationships: metrics.relationships.map((r) => ({ playerAId: r.playerAId, playerBId: r.playerBId, kind: r.kind, value: r.value })),
    org: {
      ownerConfidence: metrics.org.OWNER_CONFIDENCE.value,
      fanSentiment: metrics.org.FAN_SENTIMENT.value,
      mediaRelations: metrics.org.MEDIA_RELATIONS.value,
      chemistry: metrics.org.CLUBHOUSE_CHEMISTRY.value,
      pressure: metrics.org.PUBLIC_PRESSURE.value,
      reputation: metrics.org.MANAGER_REPUTATION.value,
    },
    hotSeatLevel: metrics.hotSeat.level,
    settings: {
      pressConferenceFrequency: settings.pressConferenceFrequency,
      personalityIntensity: settings.personalityIntensity,
      mediaIntensity: settings.mediaIntensity,
      randomEventFrequency: settings.randomEventFrequency,
      tradeRumorFrequency: settings.tradeRumorFrequency,
      pressExpiryDays: settings.pressExpiryDays,
    },
  };
  return { world, snap, metrics };
}
