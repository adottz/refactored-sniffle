/**
 * The daily refresh: brings the universe up to its clock.
 *
 * Whatever moved the clock (an advance, a game logged on a later date), the
 * refresh lives every day not yet lived, in order: open rumors develop or
 * end, a new rumor may start, and an unexpected event may happen. Each day
 * is lived once (the day log remembers it), so refreshing again never rolls
 * the dice twice. After a long jump only the last week is lived; earlier
 * days pass quietly (news that old would be history, not news).
 *
 * Then today's interactions: press conferences, conversations and meetings
 * whose window passed are closed, waiting ones whose reason went away are
 * withdrawn, and today's new ones are called (a press conference after a
 * notable game, a player asking to talk, the owner or the GM calling a
 * meeting). Those run on every refresh, since a game logged later today can
 * call a press conference.
 *
 * The engine runs before (so the day sees current storylines and metrics)
 * and after (so the day's events get their coverage, storylines and
 * effects). New articles are queued for an AI rewrite when AI is on.
 */
import type { PrismaClient } from "@/generated/prisma/client";
import { phaseOn } from "@/lib/domain/calendar";
import { planRandomEvent } from "@/lib/engine/daily/random-events";
import { planRumorDay } from "@/lib/engine/daily/rumors";
import { planPressConference } from "@/lib/engine/press/questions";
import { addDays, dateRange } from "@/lib/util/dates";
import { aiConfig, type AiConfig } from "../ai/config";
import { enqueueArticleRewrites } from "../ai/queue";
import { expireConversations, requestConversation, withdrawStaleConversations } from "../clubhouse/service";
import { applyRumorDay, reconcileRandomEvents, recordRandomEvent, type DailyContext } from "../daily/service";
import { runEngine } from "../engine/pipeline";
import { expireMeetings, frontOfficeStance, requestMeeting, withdrawStaleMeetings } from "../frontoffice/service";
import { buildInteractionWorld } from "../interactions/world";
import { computeMetrics } from "../metrics/read";
import { createPressConference, expirePressConferences, pressPlanOptions } from "../press/service";
import { loadSeasonSnapshot } from "../snapshot";

/** After a jump, only this many of the latest days are lived. */
export const CATCH_UP_DAYS = 7;

export interface RefreshResult {
  ok: boolean;
  /** What went wrong (the engine failing, for example); the next refresh tries again. */
  error: string | null;
  /** The universe clock. */
  date: string;
  days: { lived: string[]; skipped: number };
  rumors: { started: number; updated: number; resolved: number };
  randomEvents: number;
  expired: { press: number; pressCompleted: number; conversations: number; meetings: number };
  withdrawn: { randomEvents: number; conversations: number; meetings: number };
  /** Unexpected events that came back because what they grew out of is back. */
  restored: { randomEvents: number };
  /** Ids of the interactions called today. */
  created: { press: string | null; conversation: string | null; meeting: string | null };
  aiQueued: number;
}

const locks = new Map<string, Promise<unknown>>();

/** Refreshes a universe (one refresh at a time per universe). Never throws: failures come back in `error`. */
export async function refreshUniverse(client: PrismaClient, franchiseId: string, opts: { cfg?: AiConfig } = {}): Promise<RefreshResult> {
  const previous = locks.get(franchiseId) ?? Promise.resolve();
  const run = previous.then(() => refreshLocked(client, franchiseId, opts));
  const tail = run.catch(() => undefined);
  locks.set(franchiseId, tail);
  void tail.then(() => {
    if (locks.get(franchiseId) === tail) locks.delete(franchiseId);
  });
  return run;
}

function emptyResult(date: string): RefreshResult {
  return {
    ok: true,
    error: null,
    date,
    days: { lived: [], skipped: 0 },
    rumors: { started: 0, updated: 0, resolved: 0 },
    randomEvents: 0,
    expired: { press: 0, pressCompleted: 0, conversations: 0, meetings: 0 },
    withdrawn: { randomEvents: 0, conversations: 0, meetings: 0 },
    restored: { randomEvents: 0 },
    created: { press: null, conversation: null, meeting: null },
    aiQueued: 0,
  };
}

async function runIfDirty(client: PrismaClient, franchiseId: string, ai: Set<string>): Promise<string | null> {
  const f = await client.franchise.findUnique({ where: { id: franchiseId }, select: { engineDirty: true } });
  if (!f?.engineDirty) return null;
  const r = await runEngine(client, franchiseId);
  if (!r.ok) return r.error;
  for (const id of r.summary.aiCandidates) ai.add(id);
  return null;
}

async function refreshLocked(client: PrismaClient, franchiseId: string, opts: { cfg?: AiConfig }): Promise<RefreshResult> {
  const franchise = await client.franchise.findUnique({ where: { id: franchiseId }, select: { currentDate: true } });
  if (!franchise) return { ...emptyResult(""), ok: false, error: "Franchise not found." };
  const today = franchise.currentDate;
  const result = emptyResult(today);
  const season = await client.season.findFirst({ where: { franchiseId, status: "ACTIVE" }, orderBy: { year: "desc" } });
  if (!season) return result;
  const ai = new Set<string>();
  try {
    // 1. Close what the calendar has passed by (a conference with answers counts what was said).
    const press = await expirePressConferences(client, franchiseId, today);
    result.expired = { press: press.expired, pressCompleted: press.completed, conversations: await expireConversations(client, franchiseId, today), meetings: await expireMeetings(client, franchiseId, today) };

    // 2. The engine catches up with games and moves.
    let error = await runIfDirty(client, franchiseId, ai);
    if (error) return { ...result, ok: false, error };

    // 3. Unexpected events whose situation was corrected away go, and come back if it's back
    //    (after the engine has re-derived events).
    const reconciled = await client.$transaction(async (tx) => {
      const r = await reconcileRandomEvents(tx, franchiseId);
      if (r.withdrawn || r.restored) await tx.franchise.update({ where: { id: franchiseId }, data: { engineDirty: true } });
      return r;
    });
    result.withdrawn.randomEvents = reconciled.withdrawn;
    result.restored.randomEvents = reconciled.restored;

    // 4. Live the days not yet lived, then let the engine pick up what happened.
    await liveDays(client, franchiseId, today, result);
    error = await runIfDirty(client, franchiseId, ai);
    if (error) return { ...result, ok: false, error };

    // 5. Today's interactions.
    result.withdrawn.conversations = await withdrawStaleConversations(client, franchiseId);
    result.withdrawn.meetings = await withdrawStaleMeetings(client, franchiseId, today);
    const built = await buildInteractionWorld(client, franchiseId);
    const pressPlan = planPressConference(built.world, await pressPlanOptions(client, franchiseId, today));
    result.created.press = pressPlan ? await createPressConference(client, franchiseId, pressPlan, season.id) : null;
    result.created.conversation = await requestConversation(client, franchiseId, built);
    result.created.meeting = await requestMeeting(client, franchiseId, built);

    // 6. AI rewrites of the new articles (does nothing when AI is off).
    result.aiQueued = ai.size ? await enqueueArticleRewrites(client, franchiseId, Array.from(ai), { cfg: opts.cfg ?? aiConfig() }) : 0;
    return result;
  } catch (err) {
    return { ...result, ok: false, error: err instanceof Error ? err.message.slice(0, 500) : String(err) };
  }
}

/** Lives the days between the last day lived and today. Returns true when anything happened. */
async function liveDays(client: PrismaClient, franchiseId: string, today: string, result: RefreshResult): Promise<boolean> {
  return client.$transaction(
    async (tx) => {
      const last = await tx.dayLog.findFirst({ where: { franchiseId }, orderBy: { date: "desc" }, select: { date: true } });
      // The first refresh of a universe lives today only.
      const from = last ? addDays(last.date, 1) : today;
      const all = dateRange(from, today);
      if (!all.length) return false;
      const days = all.slice(-CATCH_UP_DAYS);
      const skipped = all.slice(0, all.length - days.length);
      if (skipped.length) {
        await tx.dayLog.createMany({ data: skipped.map((date) => ({ franchiseId, date, quiet: true, summary: `Passed in a jump of ${all.length} days: no daily news.` })) });
      }
      result.days = { lived: days, skipped: skipped.length };

      const snap = await loadSeasonSnapshot(tx, franchiseId);
      const metrics = await computeMetrics(tx, snap, { asOf: today });
      const ctx: DailyContext = { franchiseId, seasonId: snap.season.id, userTeamId: snap.userTeam.id, today };
      const hasPreviousSeason = (await tx.season.count({ where: { franchiseId, year: { lt: snap.season.year } } })) > 0;
      let happened = false;
      for (const date of days) {
        const built = await buildInteractionWorld(tx, franchiseId, { snap, metrics, date });
        const postseasonGames = snap.games.filter((g) => g.gameType === "POSTSEASON" && g.date <= date).length;
        const w = { ...built.world, phase: phaseOn(snap.season, date, { hasPreviousSeason, postseasonGames }) };
        const stance = await frontOfficeStance(tx, franchiseId, snap.season.id, date);
        const lines: string[] = [];
        const rumors = await applyRumorDay(tx, ctx, planRumorDay(w, { stance: stance.deadline }), w);
        result.rumors.started += rumors.started;
        result.rumors.updated += rumors.updated;
        result.rumors.resolved += rumors.resolved;
        lines.push(...rumors.lines);
        const event = planRandomEvent(w);
        if (event) {
          await recordRandomEvent(tx, ctx, event, w);
          result.randomEvents++;
          lines.push(event.title);
        }
        if (lines.length) happened = true;
        await tx.dayLog.upsert({
          where: { franchiseId_date: { franchiseId, date } },
          create: { franchiseId, date, quiet: lines.length === 0, summary: lines.length ? lines.join(" · ") : null },
          update: { quiet: lines.length === 0, summary: lines.length ? lines.join(" · ") : null, processedAt: new Date() },
        });
      }
      if (happened) await tx.franchise.update({ where: { id: franchiseId }, data: { engineDirty: true } });
      return happened;
    },
    { timeout: 120_000, maxWait: 60_000 },
  );
}
