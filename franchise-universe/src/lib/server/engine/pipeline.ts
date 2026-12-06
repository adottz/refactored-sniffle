/**
 * The storyline engine run. Games and user actions are the source of truth;
 * everything narrative is derived from them here, idempotently:
 *
 *  1. apply the metric consequences of stored decisions (a clinch, a promise
 *     kept), so the owner's confidence read in step 2 already includes them;
 *  2. detect events from the season's games (plus derived system events and
 *     memory verdicts) and reconcile them with what's stored: unchanged events
 *     stay, changed ones are replaced, unsupported ones are invalidated with
 *     their coverage retracted;
 *  3. replay every active event into storyline arcs and diff them with the
 *     stored storylines (user choices are kept);
 *  4. plan and write articles (recaps, features, action coverage, spotlights,
 *     weeklies), then bring every derived article in line with the current
 *     facts (corrected versions replace stale ones);
 *  5. generate social reactions;
 *  6. mark what was covered, so a retried run never repeats news.
 *
 * Running it twice in a row changes nothing the second time.
 */
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { OWNER_EXPECTATIONS, type NarrativeDifficulty, type OwnerExpectation } from "@/lib/domain/enums";
import { detectAll } from "@/lib/engine/events";
import { reconcileEvents } from "@/lib/engine/events/reconcile";
import { DERIVED_SYSTEM_TYPES, detectSystemEvents } from "@/lib/engine/events/system";
import type { DetectedEvent } from "@/lib/engine/events/types";
import { evaluateMemory, type MoveFact, type RoleChangeFact } from "@/lib/engine/memory/evaluate";
import { hotSeatTimeline, orgMetricsAt, type MetricChangeLite, type OrgInput, type PlayerPerfEvent } from "@/lib/engine/metrics/compute";
import { eventConsequences, type ConsequenceWorld } from "@/lib/engine/metrics/consequences";
import { buildSeasonReview } from "@/lib/engine/season/review";
import { generatePosts, lineKey, type Situation, type SocialWorld } from "@/lib/engine/social/posts";
import { articleSituation, eventSituation, gameSituation, gameSituationKey } from "@/lib/engine/social/situations";
import { replayArcs, type ArcContext, type ArcEvent, type ArcRecord } from "@/lib/engine/storylines";
import { writeFeature } from "@/lib/engine/writer/features";
import { previousMonday, writeCatchUp, writePowerRankings, writeSeasonReview, writeWeekly, type RankingsInput, type WeeklyInput } from "@/lib/engine/writer/periodic";
import { planArticles } from "@/lib/engine/writer/plan";
import { expectedRecapKey, writeRecap } from "@/lib/engine/writer/recap";
import type { ArticleDraft, WriterWorld } from "@/lib/engine/writer/types";
import { isWin, regularSeason, sortGames, type GameRecord } from "@/lib/stats/types";
import { addDays, diffDays, maxDate } from "@/lib/util/dates";
import { parseJson } from "@/lib/util/format";
import { loadSeasonSnapshot, type SeasonSnapshot } from "../snapshot";
import { decodePayload, encodePayload, invalidateEvent, reactivateEvent, restoreArticles, retractArticles, toArcEvent } from "./events";
import { polishText, stripVerbatim } from "@/lib/util/grammar";

type Tx = Prisma.TransactionClient;

export interface EngineSummary {
  seasonId: string;
  asOf: string;
  events: { inserted: number; invalidated: number; reactivated: number };
  storylines: { changed: number; archived: number };
  /** rewritten: superseded by a new version; updated: refreshed in place (context only). */
  articles: { written: number; rewritten: number; updated: number; retracted: number; restored: number };
  posts: number;
  metricChanges: number;
  /** Article ids that should get an AI rewrite (when AI is on). */
  aiCandidates: string[];
}

export type EngineResult = { ok: true; summary: EngineSummary } | { ok: false; error: string };

/** On a piece replaced because the record before its game changed (an earlier game logged, edited or deleted). */
export const EARLIER_GAMES_NOTE = "Updated after an earlier game was added, corrected or removed.";
/** On a period piece replaced because its games changed. */
export const GAMES_CHANGED_NOTE = "Updated after a game was added, corrected or removed.";

/** Shown on a storyline spotlight whose timeline no longer matches the logged facts. */
export const SPOTLIGHT_STALE_NOTE = "Retracted: the facts behind this storyline changed after a correction.";

const locks = new Map<string, Promise<unknown>>();

/**
 * Runs the engine for a franchise's current season (or the given one). Never
 * throws: on failure the franchise is flagged so the next request retries and
 * the error shows in Settings.
 */
export async function runEngine(client: PrismaClient, franchiseId: string, opts: { seasonId?: string } = {}): Promise<EngineResult> {
  // One run at a time per universe (SQLite has one writer; this also keeps
  // two quick saves from racing each other).
  const previous = locks.get(franchiseId) ?? Promise.resolve();
  const run = previous.then(() => runLocked(client, franchiseId, opts));
  const tail = run.catch(() => undefined);
  locks.set(franchiseId, tail);
  void tail.then(() => {
    if (locks.get(franchiseId) === tail) locks.delete(franchiseId);
  });
  return run;
}

async function runLocked(client: PrismaClient, franchiseId: string, opts: { seasonId?: string }): Promise<EngineResult> {
  try {
    const summary = await client.$transaction((tx) => runInTransaction(tx, franchiseId, opts), { timeout: 180_000, maxWait: 60_000 });
    await client.franchise.update({ where: { id: franchiseId }, data: { engineDirty: false, engineError: null, engineRunAt: new Date() } });
    return { ok: true, summary };
  } catch (err) {
    const message = err instanceof Error ? err.message.slice(0, 500) : String(err);
    await client.franchise.update({ where: { id: franchiseId }, data: { engineDirty: true, engineError: message } }).catch(() => undefined);
    return { ok: false, error: message };
  }
}

// ---------------------------------------------------------------------------

interface GameMeta {
  id: string;
  revision: number;
  coveredRevision: number;
}

/** The date the season's story is told up to. */
function seasonAsOf(snap: SeasonSnapshot): string {
  const { season, franchise, games } = snap;
  if (season.status === "COMPLETED") return season.completedDate ?? season.regularSeasonEnd;
  const last = sortGames(games).at(-1)?.date;
  return last ? maxDate(franchise.currentDate, last) : franchise.currentDate;
}

async function loadChanges(tx: Tx, franchiseId: string): Promise<MetricChangeLite[]> {
  const rows = await tx.metricChange.findMany({ where: { franchiseId, voided: false } });
  return rows.map((c) => ({ id: c.id, date: c.date, metric: c.metric, playerId: c.playerId, otherPlayerId: c.otherPlayerId, teamId: c.teamId, delta: c.delta, halfLifeDays: c.halfLifeDays, voided: c.voided, reason: c.reason, source: c.source }));
}

async function runInTransaction(tx: Tx, franchiseId: string, opts: { seasonId?: string }): Promise<EngineSummary> {
  const snap = await loadSeasonSnapshot(tx, franchiseId, opts.seasonId);
  const { franchise, settings, season, userTeam, games, input } = snap;
  const fo = franchise.frontOffice;
  const asOf = seasonAsOf(snap);
  const completed = season.status === "COMPLETED";
  const summary: EngineSummary = {
    seasonId: season.id,
    asOf,
    events: { inserted: 0, invalidated: 0, reactivated: 0 },
    storylines: { changed: 0, archived: 0 },
    articles: { written: 0, rewritten: 0, updated: 0, retracted: 0, restored: 0 },
    posts: 0,
    metricChanges: 0,
    aiCandidates: [],
  };

  const gameMeta = new Map<string, GameMeta>((await tx.game.findMany({ where: { seasonId: season.id }, select: { id: true, revision: true, coveredRevision: true } })).map((g) => [g.id, g]));

  // ------------------------------------------------------- stored decisions
  // Consequences first: a decision's effect on the owner's confidence feeds
  // the hot-seat check below in this same run (so a second run agrees).
  const consequences = await consequenceContext(tx, snap);
  const storedNarrative = (await tx.narrativeEvent.findMany({ where: { franchiseId, seasonId: season.id, status: "ACTIVE", origin: { not: "DETECTED" } }, orderBy: { createdAt: "asc" } })).map(toArcEvent);
  summary.metricChanges += await applyConsequences(tx, franchiseId, storedNarrative, consequences);

  // ------------------------------------------------------------- metrics in
  const orgInput: OrgInput = {
    games,
    prior: snap.prior,
    designation: input.designation,
    ownerExpectation: (franchise.ownerExpectation in OWNER_EXPECTATIONS ? franchise.ownerExpectation : "WINNING_RECORD") as OwnerExpectation,
    ownerStyle: fo?.ownerStyle ?? "PATIENT",
    difficulty: franchise.narrativeDifficulty as NarrativeDifficulty,
    base: {
      ownerConfidence: fo?.baseOwnerConfidence ?? 60,
      fanSentiment: fo?.baseFanSentiment ?? 55,
      managerReputation: fo?.baseManagerReputation ?? 50,
      mediaRelations: fo?.baseMediaRelations ?? 50,
    },
    changes: await loadChanges(tx, franchiseId),
  };

  // ------------------------------------------------------------- detection
  const detected = detectAll(input);
  const hotSeatDates = Array.from(
    new Set([
      ...games.filter((g) => g.date <= asOf).map((g) => g.date),
      ...orgInput.changes.filter((c) => c.metric === "OWNER_CONFIDENCE" && !c.playerId && c.date >= season.startDate && c.date <= asOf).map((c) => c.date),
    ]),
  ).sort();
  const hotSeat = hotSeatTimeline(orgInput, hotSeatDates);

  const transactions = await tx.transaction.findMany({ where: { franchiseId, seasonId: season.id }, include: { assets: true }, orderBy: { date: "asc" } });
  const lastSeasonRow = await tx.season.findFirst({ where: { franchiseId, year: season.year - 1 } });
  const lastSeason = lastSeasonRow && lastSeasonRow.finalWins != null && lastSeasonRow.finalLosses != null ? { wins: lastSeasonRow.finalWins, losses: lastSeasonRow.finalLosses } : null;
  const system = detectSystemEvents({
    seasonId: season.id,
    seasonYear: season.year,
    seasonLength: season.seasonLength,
    startDate: season.startDate,
    tradeDeadline: season.tradeDeadline,
    asOfDate: asOf,
    userTeamId: userTeam.id,
    games,
    prior: { wins: season.priorWins, losses: season.priorLosses },
    players: input.players,
    hotSeat,
    lastSeason,
    ownerExpectation: franchise.ownerExpectation,
    trades: transactions.filter((t) => t.type === "TRADE").map((t) => ({ date: t.date, acquiredLabels: t.assets.filter((a) => a.direction === "ACQUIRED").map((a) => a.label) })),
    detected: detected as PlayerPerfEvent[],
  });

  // ------------------------------------------------------------- memory
  // Promises and public statements are judged only against logged facts.
  const roleChanges: RoleChangeFact[] = [];
  const moves: MoveFact[] = [];
  for (const e of storedNarrative) {
    if (e.origin !== "ACTION") continue;
    const f = e.facts as Record<string, unknown>;
    const pid = typeof f.playerId === "string" ? f.playerId : null;
    if (e.type === "ROLE_CHANGED" && pid) roleChanges.push({ date: e.date, playerId: pid, from: String(f.from), to: String(f.to) });
    if (e.type === "SENT_DOWN") moves.push({ date: e.date, kind: "SENT_DOWN", playerId: pid });
    if (e.type === "PLAYER_RELEASED") moves.push({ date: e.date, kind: "RELEASED", playerId: pid });
    if (e.type === "CALL_UP") moves.push({ date: e.date, kind: "CALL_UP", playerId: pid });
    if (e.type === "TRADE_MADE") {
      const tid = typeof f.transactionId === "string" ? f.transactionId : null;
      const sent = Array.isArray(f.sent) ? (f.sent as string[]) : [];
      const acquired = Array.isArray(f.acquired) ? (f.acquired as string[]) : [];
      for (const id of sent) moves.push({ date: e.date, kind: "TRADE_AWAY", playerId: id, transactionId: tid });
      for (const id of acquired) moves.push({ date: e.date, kind: "TRADE_IN", playerId: id, transactionId: tid });
      if (!sent.length && !acquired.length) moves.push({ date: e.date, kind: "TRADE_IN", playerId: null, transactionId: tid });
    }
  }
  const memoryRows = await tx.memoryFact.findMany({
    where: {
      franchiseId,
      kind: { in: ["PROMISE", "STATEMENT"] },
      AND: [
        ...(lastSeasonRow?.completedDate ? [{ date: { gt: lastSeasonRow.completedDate } }] : []),
        ...(completed && season.completedDate ? [{ date: { lte: season.completedDate } }] : []),
      ],
    },
  });
  const memory = evaluateMemory(
    memoryRows.map((m) => ({ id: m.id, date: m.date, kind: m.kind, claim: m.claim, subjectPlayerId: m.subjectPlayerId, text: m.text, dueDate: m.dueDate, sourceType: m.sourceType, userResolution: m.userResolution, userResolvedDate: m.userResolvedDate })),
    {
      seasonId: season.id,
      asOfDate: asOf,
      userTeamId: userTeam.id,
      statTracking: input.settings.statTracking,
      tradeDeadline: season.tradeDeadline,
      games,
      roleChanges,
      moves,
      playerNames: new Map(Array.from(input.players.values()).map((p) => [p.id, p.name])),
      managerName: franchise.managerName,
      postseasonResult: completed ? season.postseasonResult : null,
      seasonCompletedDate: completed ? season.completedDate : null,
    },
  );
  const memoryById = new Map(memoryRows.map((m) => [m.id, m]));
  for (const v of memory.verdicts) {
    const row = memoryById.get(v.id);
    if (row && (row.status !== v.status || row.resolvedDate !== v.resolvedDate || row.verdictNote !== v.note)) {
      await tx.memoryFact.update({ where: { id: v.id }, data: { status: v.status, resolvedDate: v.resolvedDate, verdictNote: v.note } });
    }
  }

  // ------------------------------------------------------------- reconcile
  const derived: DetectedEvent[] = [...detected, ...system, ...memory.events];
  const storedDerived = await tx.narrativeEvent.findMany({
    where: { franchiseId, seasonId: season.id, OR: [{ origin: "DETECTED" }, { origin: "SYSTEM", type: { in: Array.from(DERIVED_SYSTEM_TYPES) } }] },
    select: { id: true, dedupeKey: true, factsHash: true, status: true },
  });
  const rec = reconcileEvents(storedDerived, derived);

  // Frontier: events dated before it are history, not news. In a backfill
  // (several games entered at once) only the latest day is news.
  const newGames = games.filter((g) => (gameMeta.get(g.id)?.coveredRevision ?? 0) === 0);
  const coveredDates = games.filter((g) => (gameMeta.get(g.id)?.coveredRevision ?? 0) > 0).map((g) => g.date).sort();
  const bulk = newGames.length > 3;
  const frontier = bulk ? sortGames(newGames).at(-1)!.date : (coveredDates.at(-1) ?? null);
  const isRetroactive = (e: DetectedEvent) => {
    if (e.type === "SEASON_OPENED") return season.priorWins + season.priorLosses > 0 || asOf > addDays(season.startDate, 7);
    return frontier != null && e.date < frontier;
  };

  // Events about to be replaced that had live coverage get a corrected piece.
  const replacedIds = rec.insert.map((i) => i.replaces).filter((x): x is string => Boolean(x));
  const hadCoverage = new Set(
    replacedIds.length ? (await tx.article.findMany({ where: { eventId: { in: replacedIds }, retracted: false }, select: { eventId: true } })).map((a) => a.eventId!) : [],
  );

  for (const inv of rec.invalidate) {
    await invalidateEvent(tx, inv.event.id, inv.reason);
    summary.events.invalidated++;
  }
  for (const r of rec.reactivate) {
    await reactivateEvent(tx, r.id);
    summary.events.reactivated++;
  }
  const correctionIds = new Set<string>();
  if (rec.insert.length) {
    // Identity is unique per universe; never insert one that exists elsewhere.
    const clash = await tx.narrativeEvent.findMany({ where: { franchiseId, dedupeKey: { in: rec.insert.map((i) => i.dedupeKey) } }, select: { dedupeKey: true, factsHash: true } });
    const taken = new Set(clash.map((c) => `${c.dedupeKey}|${c.factsHash}`));
    for (const ins of rec.insert) {
      if (taken.has(`${ins.dedupeKey}|${ins.factsHash}`)) continue;
      const row = await tx.narrativeEvent.create({
        data: {
          franchiseId,
          seasonId: season.id,
          gameId: ins.gameId,
          type: ins.type,
          dedupeKey: ins.dedupeKey,
          factsHash: ins.factsHash,
          date: ins.date,
          significance: Math.round(ins.significance),
          payload: encodePayload({ facts: ins.facts, display: ins.display, playerIds: ins.playerIds, teamIds: ins.teamIds }),
          dataBasis: ins.dataBasis,
          origin: DERIVED_SYSTEM_TYPES.has(ins.type) ? "SYSTEM" : "DETECTED",
          retroactive: isRetroactive(ins),
        },
      });
      if (ins.replaces && hadCoverage.has(ins.replaces)) correctionIds.add(row.id);
      summary.events.inserted++;
    }
  }

  // ------------------------------------------------------------- storylines
  const eventRows = await tx.narrativeEvent.findMany({ where: { franchiseId, seasonId: season.id, status: "ACTIVE" }, orderBy: { createdAt: "asc" } });
  const events = eventRows.map(toArcEvent);
  const eventById = new Map(events.map((e) => [e.id, e]));
  const storedArcs = await tx.storyline.findMany({ where: { franchiseId, seasonId: season.id, isCustom: false }, include: { developments: true, players: true, teams: true } });
  const regular = regularSeason(games);
  const ctx: ArcContext = {
    seasonId: season.id,
    seasonYear: season.year,
    seasonLength: season.seasonLength,
    userTeamId: userTeam.id,
    team: { id: userTeam.id, name: userTeam.city ? `${userTeam.city} ${userTeam.name}` : userTeam.name, short: userTeam.name, abbr: userTeam.abbr, city: userTeam.city },
    managerName: franchise.managerName,
    designation: input.designation,
    players: input.players,
    teams: input.teams,
    asOfDate: asOf,
    seasonEndDate: completed ? (season.completedDate ?? asOf) : null,
    finalRecord: completed
      ? { wins: season.finalWins ?? snap.prior.wins + regular.filter(isWin).length, losses: season.finalLosses ?? snap.prior.losses + regular.filter((g) => !isWin(g)).length }
      : null,
    overrides: new Map(storedArcs.filter((s) => s.userOverride).map((s) => [s.arcKey, { status: s.userOverride!, date: s.userOverrideDate ?? asOf }])),
    gameOrder: new Map(sortGames(games).map((g, i) => [g.id, i])),
    results: sortGames(regular).map((g) => ({ gameId: g.id, date: g.date, opponentId: g.opponentId, won: isWin(g) })),
  };
  const replay = replayArcs(events, ctx);
  const arcSync = await syncStorylines(tx, franchiseId, season.id, replay.arcs, storedArcs, new Set(snap.players.map((p) => p.id)), new Set(snap.teams.map((t) => t.id)), eventById, asOf);
  summary.storylines.changed = arcSync.changed.length;
  summary.storylines.archived = arcSync.archived;

  // Consequences of decisions derived in this run (promise verdicts, contradictions).
  summary.metricChanges += await applyConsequences(
    tx,
    franchiseId,
    events.filter((e) => e.origin !== "DETECTED"),
    consequences,
  );

  // ------------------------------------------------------------- articles
  const w = await buildWriterWorld(tx, snap, replay.arcs, replay.eventArcs, settings.mediaIntensity);
  const eventsByGame = new Map<string, ArcEvent[]>();
  for (const e of events) if (e.gameId) eventsByGame.set(e.gameId, [...(eventsByGame.get(e.gameId) ?? []), e]);
  const storedArticles: StoredArticle[] = await tx.article.findMany({ where: { franchiseId }, select: { id: true, dedupeKey: true, coreKey: true, templateKey: true, retracted: true, read: true, date: true, seasonId: true } });
  const existingKeys = new Set(storedArticles.map((a) => a.dedupeKey));
  const freshEvents = eventRows.filter((r) => !r.covered && !r.retroactive).map((r) => eventById.get(r.id)!);
  const correctionEvents = Array.from(correctionIds).map((id) => eventById.get(id)).filter((e): e is ArcEvent => Boolean(e));
  const freshDates = new Set(freshEvents.map((e) => e.date));
  const featuresOnDate = new Map<string, number>();
  for (const a of storedArticles) {
    if (!a.retracted && a.dedupeKey.startsWith("feature:") && freshDates.has(a.date)) featuresOnDate.set(a.date, (featuresOnDate.get(a.date) ?? 0) + 1);
  }
  const families = familyIndex(storedArticles);

  // The latest completed week and the latest Monday get periodic pieces when
  // they have none yet (earlier weeks are covered by digests and recaps).
  const weeklies: WeeklyInput[] = [];
  const lastSunday = addDays(previousMonday(addDays(asOf, 1)), -1);
  if (lastSunday >= season.startDate) {
    const weekStart = addDays(lastSunday, -6);
    if (!families.has(`weekly:${weekStart}`) && games.some((g) => g.date >= weekStart && g.date <= lastSunday)) {
      weeklies.push({ weekStart, weekEnd: lastSunday, events: events.filter((e) => e.date >= weekStart && e.date <= lastSunday && e.origin === "DETECTED") });
    }
  }
  const rankings: RankingsInput[] = [];
  const monday = previousMonday(asOf);
  if (!completed && monday >= addDays(season.startDate, 14) && !families.has(`rankings:${monday}`)) rankings.push({ date: monday, previousDate: addDays(monday, -7) });

  const drafts = planArticles({
    w,
    settings: { mediaIntensity: settings.mediaIntensity, storylineFrequency: settings.storylineFrequency, injuryStoryFrequency: settings.injuryStoryFrequency, tradeRumorFrequency: settings.tradeRumorFrequency },
    newGames,
    // Edited games' recaps are rewritten with the other derived pieces below.
    editedGames: [],
    eventsByGame,
    freshEvents,
    correctionEvents,
    featuresOnDate,
    changedArcKeys: arcSync.changed,
    existingKeys,
    weeklies,
    rankings,
    asOfDate: asOf,
  });
  const storylineIds = new Map((await tx.storyline.findMany({ where: { franchiseId }, select: { id: true, arcKey: true } })).map((s) => [s.arcKey, s.id]));
  const writer = new ArticleWriter(tx, franchiseId, season.id, storylineIds, new Set(snap.players.map((p) => p.id)));
  const newArticles: Array<{ id: string; draft: ArticleDraft }> = [];
  for (const d of drafts) {
    const isCorrection = d.eventId != null && correctionIds.has(d.eventId);
    const id = await writer.insert(d, isCorrection ? { correctionNote: "Updated after a game was corrected.", extraNotes: ["Updated after a game was corrected"] } : {});
    if (!id) continue;
    newArticles.push({ id, draft: d });
    summary.articles.written++;
    addToFamily(families, { id, dedupeKey: d.dedupeKey, coreKey: d.coreKey ?? null, templateKey: d.templateKey, retracted: false, read: false, date: d.date, seasonId: season.id });
  }

  // Season review when the season is over.
  if (completed && season.completedDate) {
    const awards = await tx.accolade.findMany({ where: { franchiseId, year: season.year }, include: { player: true } });
    const reviewInput = buildSeasonReview({
      seasonId: season.id,
      designation: input.designation,
      games,
      prior: snap.prior,
      postseasonResult: season.postseasonResult,
      completedDate: season.completedDate,
      players: new Map(Array.from(input.players.values()).filter((p) => games.some((g) => g.lines.some((l) => l.playerId === p.id)) || snap.baselines.has(p.id)).map((p) => [p.id, p])),
      userTeamId: userTeam.id,
      baselines: snap.baselines,
      arcs: replay.arcs,
      trades: transactions.filter((t) => t.type === "TRADE").map((t) => t.summary),
      awards: awards
        .filter((a) => a.result === "WON" || a.result === "SELECTED")
        .map((a) => {
          const who = a.player ? `${a.player.firstName} ${a.player.lastName}` : a.isManager ? franchise.managerName : (a.externalName ?? "");
          return `${who}: ${a.type.replace(/_/g, " ").toLowerCase()}${a.result === "SELECTED" ? " (selected)" : ""}`.trim();
        }),
      statTracking: input.settings.statTracking,
      blowoutMargin: settings.blowoutMargin,
    });
    const review = writeSeasonReview(w, reviewInput);
    const family = `review:${season.id}`;
    const hadReview = (families.get(family) ?? []).some((m) => !m.retracted);
    const result = await consolidate(tx, writer, families, family, review, { silent: hadReview, note: "Updated after a correction to the season." });
    if (result.inserted) {
      if (hadReview) summary.articles.rewritten++;
      else {
        summary.articles.written++;
        newArticles.push({ id: result.inserted, draft: review });
      }
    }
    summary.articles.updated += result.updated;
    summary.articles.retracted += result.retracted;
    summary.articles.restored += result.restored;
    await tx.seasonSummary.upsert({
      where: { seasonId: season.id },
      create: { franchiseId, seasonId: season.id, ...summaryData(reviewInput), reviewArticleId: result.liveId },
      update: { ...summaryData(reviewInput), reviewArticleId: result.liveId },
    });
  }

  // Bring stale derived pieces in line with the current facts.
  const rewrites = await refreshFamilies(tx, writer, w, families, {
    seasonId: season.id,
    games,
    gameMeta,
    eventsByGame,
    events,
    newArticleKeys: new Set(newArticles.map((a) => a.draft.dedupeKey)),
  });
  summary.articles.rewritten += rewrites.rewritten;
  summary.articles.updated += rewrites.updated;
  summary.articles.retracted += rewrites.retracted;
  summary.articles.restored += rewrites.restored;
  newArticles.push(...rewrites.visible);
  const spot = await refreshSpotlights(tx, w, franchiseId, season.id);
  summary.articles.retracted += spot.retracted;
  summary.articles.restored += spot.restored;

  // ------------------------------------------------------------- social
  summary.posts = await writeSocial(tx, snap, w, {
    newGames,
    bulk,
    eventsByGame,
    freshEvents,
    newArticles: newArticles.map((a) => a.draft),
    eventIds: new Set(eventById.keys()),
    orgInput: { ...orgInput, changes: await loadChanges(tx, franchiseId) },
    asOf,
  });

  // ------------------------------------------------------------- coverage
  await tx.narrativeEvent.updateMany({ where: { franchiseId, seasonId: season.id, covered: false, status: "ACTIVE" }, data: { covered: true } });
  for (const g of gameMeta.values()) {
    if (g.coveredRevision !== g.revision) await tx.game.update({ where: { id: g.id }, data: { coveredRevision: g.revision } });
  }

  summary.aiCandidates = Array.from(new Set([...newArticles.filter((a) => a.draft.importance >= 2).map((a) => a.id), ...writer.rewriteAgain]));
  return summary;
}

// ---------------------------------------------------------------------------
// Consequences

interface ConsequenceContext {
  world: ConsequenceWorld;
  playerIds: Set<string>;
}

async function consequenceContext(tx: Tx, snap: SeasonSnapshot): Promise<ConsequenceContext> {
  const relationships = await tx.relationship.findMany({ where: { franchiseId: snap.franchise.id, kind: { in: ["FRIENDS", "MENTOR"] } } });
  return {
    world: {
      players: snap.input.players,
      userTeamId: snap.userTeam.id,
      friendsOf: (id: string) => relationships.flatMap((r) => (r.playerAId === id ? [r.playerBId] : r.playerBId === id ? [r.playerAId] : [])),
      personalityIntensity: snap.settings.personalityIntensity,
    },
    playerIds: new Set(snap.players.map((p) => p.id)),
  };
}

/** Inserts the metric changes of decisions and system events (once per event and slot). */
async function applyConsequences(tx: Tx, franchiseId: string, events: ArcEvent[], c: ConsequenceContext): Promise<number> {
  if (!events.length) return 0;
  // Voided rows count as existing: a change voided on purpose never comes back
  // (an invalidated event's changes come back only through reactivation).
  const existing = new Set(
    (await tx.metricChange.findMany({ where: { franchiseId, eventId: { in: events.map((e) => e.id) } }, select: { dedupeKey: true } })).map((m) => m.dedupeKey),
  );
  let count = 0;
  for (const e of events) {
    for (const d of eventConsequences(e, c.world)) {
      const key = `evt:${e.id}:${d.slot}`;
      if (existing.has(key)) continue;
      if ((d.playerId && !c.playerIds.has(d.playerId)) || (d.otherPlayerId && !c.playerIds.has(d.otherPlayerId))) continue;
      await tx.metricChange.create({
        data: { franchiseId, date: e.date, metric: d.metric, playerId: d.playerId, otherPlayerId: d.otherPlayerId, teamId: d.teamId, delta: d.delta, reason: d.reason, source: "EVENT", sourceId: e.id, eventId: e.id, halfLifeDays: d.halfLifeDays, dedupeKey: key },
      });
      existing.add(key);
      count++;
    }
  }
  return count;
}

// ---------------------------------------------------------------------------
// Writer world

async function buildWriterWorld(tx: Tx, snap: SeasonSnapshot, arcs: ArcRecord[], eventArcs: Map<string, string[]>, mediaIntensity: number): Promise<WriterWorld> {
  const { franchise, season, userTeam, input } = snap;
  const [outlets, journalists, statements, recent] = await Promise.all([
    tx.mediaOutlet.findMany({ where: { franchiseId: franchise.id } }),
    tx.journalist.findMany({ where: { franchiseId: franchise.id, active: true } }),
    tx.managerStatement.findMany({ where: { franchiseId: franchise.id }, orderBy: { date: "asc" } }),
    tx.article.findMany({ where: { franchiseId: franchise.id }, orderBy: { createdAt: "desc" }, take: 40, select: { templateKey: true, authorId: true } }),
  ]);
  const recordAfter = new Map<string, { wins: number; losses: number; streak: number }>();
  let wins = snap.prior.wins;
  let losses = snap.prior.losses;
  let streak = snap.prior.streak;
  for (const g of regularSeason(sortGames(snap.games))) {
    const won = isWin(g);
    if (won) wins++;
    else losses++;
    streak = won ? (streak > 0 ? streak + 1 : 1) : streak < 0 ? streak - 1 : -1;
    recordAfter.set(g.id, { wins, losses, streak });
  }
  return {
    seed: franchise.seed,
    managerName: franchise.managerName,
    managerPersonality: franchise.managerPersonality,
    designation: input.designation,
    team: { id: userTeam.id, name: userTeam.city ? `${userTeam.city} ${userTeam.name}` : userTeam.name, short: userTeam.name, abbr: userTeam.abbr, city: userTeam.city },
    userTeam: input.teams.get(userTeam.id)!,
    seasonYear: season.year,
    seasonLength: season.seasonLength,
    statTracking: input.settings.statTracking,
    players: input.players,
    teams: input.teams,
    games: new Map(snap.games.map((g) => [g.id, g])),
    recordAfter,
    outlets: outlets.map((o) => ({ id: o.id, key: o.key, name: o.name, scope: o.scope, focus: o.focus, credibility: o.credibility })),
    journalists: journalists.map((j) => ({ id: j.id, outletId: j.outletId, name: j.name, role: j.role, personality: j.personality, voice: parseJson<string[]>(j.voice, []), stance: j.baseStance })),
    arcs: new Map(arcs.map((a) => [a.arcKey, a])),
    eventArcs,
    statements: statements.map((s) => ({ id: s.id, date: s.date, topic: s.topic, question: s.question, text: s.text, tone: s.tone, subjectPlayerId: s.subjectPlayerId })),
    recentTemplateKeys: recent.map((r) => r.templateKey).filter((k): k is string => Boolean(k)),
    recentAuthors: recent
      .map((r) => r.authorId)
      .filter((k): k is string => Boolean(k))
      .slice(0, 10),
    mediaIntensity,
    standingsAsOf: snap.standingsAsOf,
  };
}

// ---------------------------------------------------------------------------
// Storylines

type StoredArc = Prisma.StorylineGetPayload<{ include: { developments: true; players: true; teams: true } }>;

const WITHDRAWN_PREFIX = (arcKey: string) => `sys:${arcKey}:removed:`;

async function syncStorylines(
  tx: Tx,
  franchiseId: string,
  seasonId: string,
  arcs: ArcRecord[],
  stored: StoredArc[],
  playerIds: Set<string>,
  teamIds: Set<string>,
  eventById: Map<string, ArcEvent>,
  asOf: string,
): Promise<{ changed: string[]; archived: number }> {
  const byKey = new Map(stored.map((s) => [s.arcKey, s]));
  const changed: string[] = [];
  let archived = 0;
  for (const arc of arcs) {
    const prev = byKey.get(arc.arcKey);
    const data = {
      seasonId,
      type: arc.type,
      title: arc.title,
      description: arc.description,
      importance: arc.importance,
      status: arc.status,
      direction: arc.direction,
      possibleDevelopments: JSON.stringify(arc.possibleDevelopments),
      resolutionConditions: arc.resolutionConditions,
      createdDate: arc.createdDate,
      lastDevelopmentDate: arc.lastDevelopmentDate,
      resolvedDate: arc.resolvedDate,
      state: JSON.stringify(arc.state),
    };
    let rowId: string;
    if (!prev) rowId = (await tx.storyline.create({ data: { franchiseId, arcKey: arc.arcKey, ...data } })).id;
    else {
      rowId = prev.id;
      const same = (Object.keys(data) as Array<keyof typeof data>).every((k) => (prev as Record<string, unknown>)[k] === data[k]);
      if (!same) await tx.storyline.update({ where: { id: prev.id }, data });
    }
    if (!prev || prev.status !== arc.status || prev.importance !== arc.importance) changed.push(arc.arcKey);

    // Linked players and teams.
    const wantPlayers = new Set(arc.playerIds.filter((id) => playerIds.has(id)));
    const havePlayers = new Set(prev?.players.map((p) => p.playerId) ?? []);
    const dropPlayers = Array.from(havePlayers).filter((id) => !wantPlayers.has(id));
    if (dropPlayers.length) await tx.storylinePlayer.deleteMany({ where: { storylineId: rowId, playerId: { in: dropPlayers } } });
    for (const id of wantPlayers) if (!havePlayers.has(id)) await tx.storylinePlayer.create({ data: { storylineId: rowId, playerId: id } });
    const wantTeams = new Set(arc.teamIds.filter((id) => teamIds.has(id)));
    const haveTeams = new Set(prev?.teams.map((t) => t.teamId) ?? []);
    const dropTeams = Array.from(haveTeams).filter((id) => !wantTeams.has(id));
    if (dropTeams.length) await tx.storylineTeam.deleteMany({ where: { storylineId: rowId, teamId: { in: dropTeams } } });
    for (const id of wantTeams) if (!haveTeams.has(id)) await tx.storylineTeam.create({ data: { storylineId: rowId, teamId: id } });

    // Developments: replayed ones are upserted; stored automatic ones that
    // the replay no longer produces are marked invalid (kept for history).
    const devsByKey = new Map((prev?.developments ?? []).map((d) => [d.dedupeKey, d]));
    const want = new Set<string>();
    for (const d of arc.developments) {
      want.add(d.dedupeKey);
      const fields = {
        eventId: d.eventId && eventById.has(d.eventId) ? d.eventId : null,
        date: d.date,
        kind: d.kind,
        title: d.title,
        body: d.body,
        statusAfter: d.statusAfter,
        importanceAfter: d.importanceAfter,
        directionAfter: d.directionAfter,
        invalidated: false,
      };
      const existing = devsByKey.get(d.dedupeKey);
      if (existing) {
        const same = (Object.keys(fields) as Array<keyof typeof fields>).every((k) => (existing as Record<string, unknown>)[k] === fields[k]);
        if (!same) await tx.storylineDevelopment.update({ where: { id: existing.id }, data: fields });
      } else {
        // The key is unique per universe: an earlier version of the arc may hold it.
        const elsewhere = await tx.storylineDevelopment.findUnique({ where: { franchiseId_dedupeKey: { franchiseId, dedupeKey: d.dedupeKey } } });
        if (elsewhere) await tx.storylineDevelopment.update({ where: { id: elsewhere.id }, data: { ...fields, storylineId: rowId } });
        else await tx.storylineDevelopment.create({ data: { franchiseId, storylineId: rowId, dedupeKey: d.dedupeKey, ...fields } });
      }
    }
    for (const d of prev?.developments ?? []) {
      if (d.invalidated) continue;
      // Automatic developments the replay no longer produces, and the
      // "withdrawn" note of an arc that has come back.
      if ((d.dedupeKey.startsWith("auto:") && !want.has(d.dedupeKey)) || d.dedupeKey.startsWith(WITHDRAWN_PREFIX(arc.arcKey))) {
        await tx.storylineDevelopment.update({ where: { id: d.id }, data: { invalidated: true } });
      }
    }
  }
  // Arcs the replay no longer produces: the facts behind them were corrected away.
  const live = new Set(arcs.map((a) => a.arcKey));
  for (const s of stored) {
    if (live.has(s.arcKey) || s.developments.some((d) => !d.invalidated && d.dedupeKey.startsWith(WITHDRAWN_PREFIX(s.arcKey)))) continue;
    await tx.storyline.update({ where: { id: s.id }, data: { status: "ARCHIVED" } });
    await tx.storylineDevelopment.updateMany({ where: { storylineId: s.id, dedupeKey: { startsWith: "auto:" } }, data: { invalidated: true } });
    await tx.storylineDevelopment.create({
      data: {
        franchiseId,
        storylineId: s.id,
        dedupeKey: `${WITHDRAWN_PREFIX(s.arcKey)}${asOf}:${s.developments.length}`,
        date: asOf,
        kind: "CORRECTION",
        title: "Storyline withdrawn",
        body: "The facts behind this storyline were corrected, so it no longer holds up. It has been archived.",
        statusAfter: "ARCHIVED",
        importanceAfter: s.importance,
        directionAfter: "Withdrawn",
      },
    });
    archived++;
  }
  return { changed, archived };
}

// ---------------------------------------------------------------------------
// Articles

interface StoredArticle {
  id: string;
  dedupeKey: string;
  coreKey: string | null;
  /** The phrasings it used: a rewrite of a nearby piece steers away from them. */
  templateKey: string | null;
  retracted: boolean;
  read: boolean;
  date: string;
  seasonId: string | null;
}

/**
 * Derived articles come in families: the key before the last "#" names what
 * the piece covers, the part after it hashes the facts it was written from.
 * A family has at most one live version.
 */
export function familyOf(key: string): string | null {
  const i = key.lastIndexOf("#");
  return i > 0 ? key.slice(0, i) : null;
}

function addToFamily(families: Map<string, StoredArticle[]>, a: StoredArticle): void {
  const fam = familyOf(a.dedupeKey);
  if (!fam) return;
  const members = families.get(fam) ?? [];
  if (!members.some((m) => m.id === a.id)) members.push(a);
  families.set(fam, members);
}

function familyIndex(articles: StoredArticle[]): Map<string, StoredArticle[]> {
  const out = new Map<string, StoredArticle[]>();
  for (const a of articles) addToFamily(out, a);
  return out;
}

class ArticleWriter {
  /** Articles whose AI rewrite an in-place update replaced: they go back in the AI queue. */
  readonly rewriteAgain: string[] = [];

  constructor(
    private readonly tx: Tx,
    readonly franchiseId: string,
    readonly seasonId: string,
    private readonly storylineIds: Map<string, string>,
    private readonly playerIds: Set<string>,
  ) {}

  /** Inserts a draft unless its key exists. Returns the new id. */
  async insert(d: ArticleDraft, opts: { correctionNote?: string; read?: boolean; extraNotes?: string[] } = {}): Promise<string | null> {
    const exists = await this.tx.article.findUnique({ where: { franchiseId_dedupeKey: { franchiseId: this.franchiseId, dedupeKey: d.dedupeKey } }, select: { id: true } });
    if (exists) return null;
    const row = await this.tx.article.create({
      data: {
        franchiseId: this.franchiseId,
        seasonId: this.seasonId,
        outletId: d.outletId,
        authorId: d.authorId,
        date: d.date,
        type: d.type,
        // Finished text: grammar fixed; the user's own words (marked verbatim) kept as typed.
        headline: polishText(d.headline),
        subheadline: d.subheadline ? polishText(d.subheadline) : null,
        body: stripVerbatim(d.body),
        isBreaking: d.isBreaking,
        importance: d.importance,
        eventId: d.eventId,
        storylineId: d.storylineKey ? (this.storylineIds.get(d.storylineKey) ?? null) : null,
        gameId: d.gameId,
        contentBasis: d.contentBasis,
        basisNotes: JSON.stringify([...d.basisNotes, ...(opts.extraNotes ?? [])]),
        facts: JSON.stringify(d.facts),
        generator: "deterministic",
        templateKey: d.templateKey,
        correctionNote: opts.correctionNote ?? null,
        read: opts.read ?? false,
        dedupeKey: d.dedupeKey,
        coreKey: d.coreKey ?? null,
      },
    });
    await this.setPlayers(row.id, d.playerIds);
    return row.id;
  }

  /**
   * Refreshes a live article in place when only its context changed (a
   * storyline link, a standings line): same piece, same read state, no note.
   * Any AI rewrite of the old text no longer applies.
   */
  async refresh(id: string, d: ArticleDraft): Promise<void> {
    const before = await this.tx.article.findUnique({ where: { id }, select: { generator: true } });
    if (before?.generator.startsWith("ai:")) this.rewriteAgain.push(id);
    await this.tx.article.update({
      where: { id },
      data: {
        headline: polishText(d.headline),
        subheadline: d.subheadline ? polishText(d.subheadline) : null,
        body: stripVerbatim(d.body),
        importance: d.importance,
        storylineId: d.storylineKey ? (this.storylineIds.get(d.storylineKey) ?? null) : null,
        contentBasis: d.contentBasis,
        basisNotes: JSON.stringify(d.basisNotes),
        facts: JSON.stringify(d.facts),
        generator: "deterministic",
        aiStatus: "NONE",
        templateKey: d.templateKey,
        dedupeKey: d.dedupeKey,
        coreKey: d.coreKey ?? null,
      },
    });
    await this.tx.articlePlayer.deleteMany({ where: { articleId: id } });
    await this.setPlayers(id, d.playerIds);
  }

  private async setPlayers(articleId: string, ids: string[]) {
    const players = Array.from(new Set(ids)).filter((id) => this.playerIds.has(id));
    for (const playerId of players) await this.tx.articlePlayer.create({ data: { articleId, playerId } });
  }
}

/**
 * Makes `draft` the one live article of its family: keeps it if it's live,
 * restores it if a retracted copy exists, inserts it otherwise; any other
 * live version is retracted. A null draft retracts the whole family.
 */
async function consolidate(
  tx: Tx,
  writer: ArticleWriter,
  families: Map<string, StoredArticle[]>,
  family: string,
  draft: ArticleDraft | null,
  opts: { silent: boolean; note: string; goneNote?: string },
): Promise<{ inserted: string | null; liveId: string | null; updated: number; retracted: number; restored: number }> {
  const members = families.get(family) ?? [];
  const live = members.filter((m) => !m.retracted);
  const ref = (m: StoredArticle) => ({ id: m.id, dedupeKey: m.dedupeKey, franchiseId: writer.franchiseId });
  if (!draft) {
    await retractArticles(tx, live.map(ref), opts.goneNote ?? "Retracted: the facts behind it no longer hold.");
    for (const m of live) m.retracted = true;
    return { inserted: null, liveId: null, updated: 0, retracted: live.length, restored: 0 };
  }
  const current = members.find((m) => m.dedupeKey === draft.dedupeKey);
  const others = live.filter((m) => m.dedupeKey !== draft.dedupeKey);
  let inserted: string | null = null;
  let restored = 0;
  let liveId: string | null = current?.id ?? null;
  if (current?.retracted) {
    await restoreArticles(tx, [ref(current)], opts.note);
    current.retracted = false;
    restored = 1;
  } else if (!current && draft.coreKey && live.length === 1 && live[0].coreKey === draft.coreKey) {
    // Same core facts, new context: the live piece is refreshed in place.
    await writer.refresh(live[0].id, draft);
    live[0].dedupeKey = draft.dedupeKey;
    live[0].templateKey = draft.templateKey;
    return { inserted: null, liveId: live[0].id, updated: 1, retracted: 0, restored: 0 };
  } else if (!current) {
    const wasRead = live.some((m) => m.read);
    inserted = await writer.insert(draft, { correctionNote: live.length ? opts.note : undefined, read: opts.silent && live.length > 0 ? wasRead : false });
    liveId = inserted;
    if (inserted) addToFamily(families, { id: inserted, dedupeKey: draft.dedupeKey, coreKey: draft.coreKey ?? null, templateKey: draft.templateKey, retracted: false, read: false, date: draft.date, seasonId: writer.seasonId });
  }
  if (others.length) {
    await retractArticles(tx, others.map(ref), "Superseded by a corrected version.");
    for (const m of others) m.retracted = true;
  }
  return { inserted, liveId, updated: 0, retracted: others.length, restored };
}

/**
 * Re-derives this season's derived articles (recaps, features, weeklies,
 * rankings, catch-up digests) and replaces the ones whose facts changed.
 * Rewrites caused by an edited game are visible corrections; rewrites caused
 * by context (a record shifted by an earlier correction) are silent updates.
 */
async function refreshFamilies(
  tx: Tx,
  writer: ArticleWriter,
  w: WriterWorld,
  families: Map<string, StoredArticle[]>,
  input: { seasonId: string; games: GameRecord[]; gameMeta: Map<string, GameMeta>; eventsByGame: Map<string, ArcEvent[]>; events: ArcEvent[]; newArticleKeys: Set<string> },
): Promise<{ rewritten: number; updated: number; retracted: number; restored: number; visible: Array<{ id: string; draft: ArticleDraft }> }> {
  let rewritten = 0;
  let updated = 0;
  let retracted = 0;
  let restored = 0;
  const visible: Array<{ id: string; draft: ArticleDraft }> = [];
  const gamesById = new Map(input.games.map((g) => [g.id, g]));
  const sorted = sortGames(input.games);
  const eventByKey = new Map(input.events.map((e) => [`${e.dedupeKey}:${e.factsHash}`, e]));
  // A rewritten piece sits among the pieces around its own date, not among the
  // newest ones: it steers away from the phrasings of its neighbors (as they
  // stand, including rewrites made earlier in this loop).
  const latestKeys = w.recentTemplateKeys;
  const nearbyTemplates = (family: string, date: string): string[] => {
    const lo = addDays(date, -3);
    const hi = addDays(date, 3);
    const near: Array<{ key: string; gap: number }> = [];
    for (const [fam, members] of families) {
      if (fam === family) continue;
      for (const m of members) {
        if (m.retracted || !m.templateKey || m.date < lo || m.date > hi) continue;
        near.push({ key: m.templateKey, gap: Math.abs(diffDays(m.date, date)) });
      }
    }
    return near.sort((a, b) => a.gap - b.gap).map((n) => n.key);
  };
  const steer = (family: string, date: string) => {
    w.recentTemplateKeys = nearbyTemplates(family, date);
  };
  const apply = async (family: string, draft: ArticleDraft | null, opts: { silent: boolean; note: string; goneNote?: string }, edited = false) => {
    const r = await consolidate(tx, writer, families, family, draft, opts);
    retracted += r.retracted;
    restored += r.restored;
    updated += r.updated;
    if (r.inserted) {
      rewritten++;
      if (edited && draft) visible.push({ id: r.inserted, draft });
    }
  };

  for (const [family, members] of Array.from(families.entries())) {
    // Only this season's pieces: other seasons' games aren't loaded here.
    if (!members.some((m) => m.seasonId === input.seasonId)) continue;
    // Written in this run from the current facts.
    if (members.some((m) => input.newArticleKeys.has(m.dedupeKey))) continue;
    const hasLive = members.some((m) => !m.retracted);
    const liveHas = (key: string) => members.some((m) => !m.retracted && m.dedupeKey === key);

    if (family.startsWith("recap:")) {
      if (!hasLive) continue;
      const g = gamesById.get(family.slice("recap:".length));
      if (!g) {
        await apply(family, null, { silent: false, note: "", goneNote: "Retracted: the game was deleted." });
        continue;
      }
      if (liveHas(expectedRecapKey(w, g, input.eventsByGame.get(g.id) ?? []))) continue;
      const meta = input.gameMeta.get(g.id);
      const edited = Boolean(meta && meta.coveredRevision > 0 && meta.revision > meta.coveredRevision);
      steer(family, g.date);
      const draft = writeRecap(w, g, input.eventsByGame.get(g.id) ?? []);
      await apply(family, draft, { silent: !edited, note: edited ? "Corrected after the game was edited." : EARLIER_GAMES_NOTE }, edited);
    } else if (family.startsWith("feature:")) {
      if (!hasLive) continue;
      // A feature whose event was invalidated was retracted with it.
      const e = eventByKey.get(family.slice("feature:".length));
      if (!e) continue;
      steer(family, e.date);
      const draft = writeFeature(w, e);
      if (!draft || liveHas(draft.dedupeKey)) continue;
      await apply(family, draft, { silent: true, note: EARLIER_GAMES_NOTE });
    } else if (family.startsWith("weekly:")) {
      // Also re-derived when retracted: a week whose games come back gets its piece back.
      const weekStart = family.slice("weekly:".length);
      const weekEnd = addDays(weekStart, 6);
      steer(family, weekEnd);
      const draft = writeWeekly(w, { weekStart, weekEnd, events: input.events.filter((e) => e.date >= weekStart && e.date <= weekEnd && e.origin === "DETECTED") });
      if (draft ? liveHas(draft.dedupeKey) : !hasLive) continue;
      await apply(family, draft, { silent: true, note: GAMES_CHANGED_NOTE, goneNote: "Retracted: the games of this week were removed." });
    } else if (family.startsWith("rankings:")) {
      const date = family.slice("rankings:".length);
      steer(family, date);
      const draft = writePowerRankings(w, { date, previousDate: addDays(date, -7) });
      if (draft ? liveHas(draft.dedupeKey) : !hasLive) continue;
      await apply(family, draft, { silent: true, note: "Updated after the standings changed.", goneNote: "Retracted: the standings behind it changed." });
    } else if (family.startsWith("catchup:")) {
      if (!hasLive) continue;
      const [firstId, lastId] = family.slice("catchup:".length).split(":");
      const first = sorted.findIndex((g) => g.id === firstId);
      const last = sorted.findIndex((g) => g.id === lastId);
      if (first < 0 || last < 0 || last < first) {
        await apply(family, null, { silent: true, note: "", goneNote: "Retracted: a game in this stretch was deleted." });
        continue;
      }
      const span = sorted.slice(first, last + 1);
      steer(family, span[span.length - 1].date);
      const draft = writeCatchUp(w, span, span.flatMap((g) => input.eventsByGame.get(g.id) ?? []));
      if (draft ? liveHas(draft.dedupeKey) : !hasLive) continue;
      await apply(family, draft, { silent: true, note: GAMES_CHANGED_NOTE, goneNote: "Retracted: the games of this stretch changed." });
    }
  }
  w.recentTemplateKeys = latestKeys;
  return { rewritten, updated, retracted, restored, visible };
}

/**
 * A storyline spotlight retells an arc's developments up to its date. When a
 * correction changes or removes any of them, the spotlight is retracted; if a
 * later correction makes them true again, it comes back.
 */
async function refreshSpotlights(tx: Tx, w: WriterWorld, franchiseId: string, seasonId: string): Promise<{ retracted: number; restored: number }> {
  const rows = await tx.article.findMany({
    where: { franchiseId, seasonId, dedupeKey: { startsWith: "spotlight:" }, OR: [{ retracted: false }, { correctionNote: SPOTLIGHT_STALE_NOTE }] },
    select: { id: true, dedupeKey: true, franchiseId: true, retracted: true, facts: true },
  });
  let retracted = 0;
  let restored = 0;
  for (const row of rows) {
    const f = parseJson<{ arcKey?: string; developments?: Array<{ date: string; title: string; body: string }> }>(row.facts, {});
    const arc = f.arcKey ? w.arcs.get(f.arcKey) : undefined;
    const holds = Boolean(arc) && (f.developments ?? []).every((d) => arc!.developments.some((x) => x.date === d.date && x.title === d.title && x.body === d.body));
    const ref = { id: row.id, dedupeKey: row.dedupeKey, franchiseId: row.franchiseId };
    if (!row.retracted && !holds) {
      await retractArticles(tx, [ref], SPOTLIGHT_STALE_NOTE);
      retracted++;
    } else if (row.retracted && holds) {
      await restoreArticles(tx, [ref], null);
      restored++;
    }
  }
  return { retracted, restored };
}

function summaryData(r: ReturnType<typeof buildSeasonReview>) {
  return {
    wins: r.wins,
    losses: r.losses,
    runsFor: r.runsFor,
    runsAgainst: r.runsAgainst,
    homeRecord: r.homeRecord,
    awayRecord: r.awayRecord,
    longestWinStreak: r.longestWinStreak,
    longestLosingStreak: r.longestLosingStreak,
    postseasonResult: r.postseasonResult,
    details: JSON.stringify({
      bestGames: r.bestGames,
      topHitters: r.topHitters,
      topPitchers: r.topPitchers,
      arcs: r.arcs,
      trades: r.trades,
      awards: r.awards,
      rookies: r.rookies,
      turningPoint: r.turningPoint,
      lowSample: r.lowSample,
      expectedPct: r.expectedPct,
    }),
  };
}

// ---------------------------------------------------------------------------
// Social

/** How many of its own recent posts an account won't repeat a line from. */
const SOCIAL_ACCOUNT_MEMORY = 5;

async function writeSocial(
  tx: Tx,
  snap: SeasonSnapshot,
  w: WriterWorld,
  input: {
    newGames: GameRecord[];
    bulk: boolean;
    eventsByGame: Map<string, ArcEvent[]>;
    freshEvents: ArcEvent[];
    newArticles: ArticleDraft[];
    eventIds: Set<string>;
    orgInput: OrgInput;
    asOf: string;
  },
): Promise<number> {
  const franchiseId = snap.franchise.id;
  const accounts = await tx.socialAccount.findMany({ where: { franchiseId } });
  if (!accounts.length) return 0;
  // A run differential is only stated when every run of the season is known.
  const priorRunsKnown = snap.prior.wins + snap.prior.losses === 0 || (snap.prior.runsFor != null && snap.prior.runsAgainst != null);
  const situations: Situation[] = [];

  // Games: new ones (only the latest of a backfill)...
  const newOnes = sortGames(input.newGames);
  for (const g of input.bulk ? newOnes.slice(-1) : newOnes) situations.push(gameSituation(w, g, input.eventsByGame.get(g.id) ?? [], { priorRunsKnown }));
  // ...and earlier ones whose reactions mention facts that have changed.
  const prevPosts = await tx.socialPost.findMany({ where: { franchiseId, hidden: false, dedupeKey: { startsWith: "post:game:" } }, select: { id: true, dedupeKey: true } });
  const postsByGame = new Map<string, Array<{ id: string; dedupeKey: string }>>();
  for (const p of prevPosts) {
    const gameId = p.dedupeKey.slice("post:game:".length).split("#")[0];
    postsByGame.set(gameId, [...(postsByGame.get(gameId) ?? []), p]);
  }
  const unknown = Array.from(postsByGame.keys()).filter((id) => !w.games.has(id));
  const stillThere = new Set(unknown.length ? (await tx.game.findMany({ where: { id: { in: unknown } }, select: { id: true } })).map((g) => g.id) : []);
  for (const [gameId, posts] of postsByGame) {
    const g = w.games.get(gameId);
    if (!g) {
      // A deleted game's reactions go away (other seasons' games aren't loaded here).
      if (!stillThere.has(gameId)) await tx.socialPost.updateMany({ where: { id: { in: posts.map((p) => p.id) } }, data: { hidden: true } });
      continue;
    }
    const prefix = `post:${gameSituationKey(w, g)}:`;
    const stale = posts.filter((p) => !p.dedupeKey.startsWith(prefix));
    if (!stale.length) continue;
    await tx.socialPost.updateMany({ where: { id: { in: stale.map((p) => p.id) } }, data: { hidden: true } });
    situations.push(gameSituation(w, g, input.eventsByGame.get(g.id) ?? [], { priorRunsKnown }));
  }

  // Notable fresh events (single-game moments such as walk-offs have no
  // situation of their own: the game's reactions cover them).
  for (const e of input.freshEvents) {
    if (e.significance < 35) continue;
    const s = eventSituation(w, e);
    if (s) situations.push(s);
  }
  // Journalists tease their bigger pieces.
  for (const a of input.newArticles) if (a.importance >= 3 && a.authorId) situations.push(articleSituation(a));

  // What was said lately: an account never repeats a line from its last few
  // posts, and lines anyone used in the last few days are avoided when possible.
  // Read after stale reactions were hidden above, so they don't count.
  const lately = await tx.socialPost.findMany({
    where: { franchiseId, hidden: false, templateId: { not: null }, date: { gte: addDays(input.asOf, -21) } },
    select: { accountId: true, templateId: true, date: true, parentId: true, body: true },
    orderBy: [{ date: "desc" }, { minute: "desc" }],
  });
  const accountRecent = new Map<string, Set<string>>();
  const recentTemplates = new Set<string>();
  const dayPosts = new Map<string, number>();
  const recentTexts = new Set<string>();
  for (const p of lately) {
    if (!p.parentId) dayPosts.set(`${p.accountId}|${p.date}`, (dayPosts.get(`${p.accountId}|${p.date}`) ?? 0) + 1);
    if (p.date >= addDays(input.asOf, -2)) recentTexts.add(lineKey(p.body));
    if (!p.templateId) continue;
    const mine = accountRecent.get(p.accountId) ?? new Set<string>();
    if (mine.size < SOCIAL_ACCOUNT_MEMORY) mine.add(p.templateId);
    accountRecent.set(p.accountId, mine);
    if (p.date >= addDays(input.asOf, -2)) recentTemplates.add(p.templateId);
  }
  const world: SocialWorld = {
    seed: snap.franchise.seed,
    teamName: snap.userTeam.name,
    teamAbbr: snap.userTeam.abbr,
    managerName: snap.franchise.managerName,
    accounts: accounts.map((a) => ({ id: a.id, handle: a.handle, archetype: a.archetype, followers: a.followers, reputation: a.reputation, rivalTeamId: a.rivalTeamId, playerId: a.playerId, journalistId: a.journalistId })),
    fanIntensity: snap.settings.fanIntensity,
    fanSentiment: orgMetricsAt(input.orgInput, input.asOf).FAN_SENTIMENT.value,
    recentTemplates,
    accountRecent,
    dayPosts,
    recentTexts,
  };

  let count = 0;
  for (const s of situations) {
    const lastMinute = await tx.socialPost.aggregate({ where: { franchiseId, date: s.date, hidden: false }, _max: { minute: true } });
    s.minuteBase = (lastMinute._max.minute ?? 0) + 3;
    const ids = new Map<string, string>();
    for (const d of generatePosts(world, s)) {
      const exists = await tx.socialPost.findUnique({ where: { franchiseId_dedupeKey: { franchiseId, dedupeKey: d.dedupeKey } }, select: { id: true, hidden: true } });
      if (exists) {
        ids.set(d.dedupeKey, exists.id);
        if (exists.hidden) await tx.socialPost.update({ where: { id: exists.id }, data: { hidden: false } });
        continue;
      }
      const row = await tx.socialPost.create({
        data: {
          franchiseId,
          accountId: d.accountId,
          date: d.date,
          minute: d.minute,
          body: d.body,
          parentId: d.parentKey ? (ids.get(d.parentKey) ?? null) : null,
          eventId: d.eventId && input.eventIds.has(d.eventId) ? d.eventId : null,
          subjectPlayerId: d.subjectPlayerId && w.players.has(d.subjectPlayerId) ? d.subjectPlayerId : null,
          sentiment: d.sentiment,
          likes: d.likes,
          reposts: d.reposts,
          templateId: d.templateId,
          dedupeKey: d.dedupeKey,
        },
      });
      ids.set(d.dedupeKey, row.id);
      for (const tag of Array.from(new Set(d.hashtags))) await tx.postHashtag.create({ data: { postId: row.id, tag } });
      count++;
    }
  }
  return count;
}
