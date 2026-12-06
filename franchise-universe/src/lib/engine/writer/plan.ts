/**
 * Decides what gets written in a pipeline run, so coverage scales with the
 * media-intensity slider and never floods the feed:
 *
 *  - one recap per newly logged game; a backfill of more than three games at
 *    once gets one digest plus a recap of the latest game;
 *  - an edited game gets a corrected recap (the old one is retracted);
 *  - standalone pieces for fresh (non-retroactive) events above a threshold
 *    that drops as media intensity rises, capped per day (routing is by event
 *    type: game-derived types get features, actions and system events get
 *    action coverage);
 *  - action coverage (injuries, trades, rumors...) filtered by its own slider;
 *  - at most one storyline spotlight per run;
 *  - events re-detected after a correction get their piece rewritten when the
 *    earlier version had one.
 */
import { recapHash, writeRecap } from "./recap";
import { hasFeature, writeFeature } from "./features";
import { hasActionCoverage, writeActionArticles } from "./actions";
import { writeCatchUp, writePowerRankings, writeWeekly, type RankingsInput, type WeeklyInput } from "./periodic";
import { writeArcSpotlight } from "./spotlight";
import type { ArcEvent, ArticleDraft, WriterWorld } from "./types";
import type { GameRecord } from "@/lib/stats/types";

export interface PlanSettings {
  mediaIntensity: number;
  storylineFrequency: number;
  injuryStoryFrequency: number;
  tradeRumorFrequency: number;
}

export interface PlanInput {
  w: WriterWorld;
  settings: PlanSettings;
  /** Games logged in this run. */
  newGames: GameRecord[];
  /** Games edited in this run that already had a recap. */
  editedGames: GameRecord[];
  /** All active events of the season by game (for recaps). */
  eventsByGame: Map<string, ArcEvent[]>;
  /** Events created in this run that are news (not retroactive). */
  freshEvents: ArcEvent[];
  /** New versions of events whose earlier version had an article. */
  correctionEvents: ArcEvent[];
  /** Standalone pieces already published per date (counts toward the daily cap). */
  featuresOnDate: Map<string, number>;
  /** Arcs whose status or importance changed in this run (keys). */
  changedArcKeys: string[];
  /** Article dedupe keys that already exist (never rewritten). */
  existingKeys: Set<string>;
  weeklies: WeeklyInput[];
  rankings: RankingsInput[];
  asOfDate: string;
}

/** Event types whose single-game story the recap already tells. */
const RECAP_COVERED = new Set(["WALK_OFF_WIN", "COMEBACK_WIN", "MULTI_HR_GAME", "BLOWOUT_LOSS", "GAME_MOMENT"]);

export function featureThreshold(intensity: number): number {
  return Math.round(70 - intensity * 0.4);
}

export function dailyFeatureCap(intensity: number): number {
  return 1 + Math.round(intensity / 25);
}

function actionAllowed(e: ArcEvent, s: PlanSettings): boolean {
  if (e.type.startsWith("INJURY")) {
    // At low settings only the bigger injuries get their own article.
    const sev = String(e.facts.severity ?? "");
    if (s.injuryStoryFrequency < 25) return sev === "SEASON_ENDING" || sev === "IL_60";
    if (s.injuryStoryFrequency < 50) return sev !== "DAY_TO_DAY";
    return true;
  }
  if (e.type.startsWith("RUMOR")) return s.tradeRumorFrequency > 0;
  return true;
}

export function planArticles(input: PlanInput): ArticleDraft[] {
  const { w, settings } = input;
  const out: ArticleDraft[] = [];
  const seen = new Set(input.existingKeys);
  const push = (a: ArticleDraft | null | undefined) => {
    if (!a || seen.has(a.dedupeKey)) return;
    seen.add(a.dedupeKey);
    out.push(a);
    // Later pieces in this run steer away from these phrasings and bylines.
    if (a.templateKey) w.recentTemplateKeys = [a.templateKey, ...w.recentTemplateKeys].slice(0, 40);
    if (a.authorId) w.recentAuthors = [a.authorId, ...w.recentAuthors].slice(0, 10);
  };

  // ---- recaps
  const newGames = input.newGames.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.seq - b.seq));
  if (newGames.length > 3) {
    const allEvents = newGames.flatMap((g) => input.eventsByGame.get(g.id) ?? []);
    push(writeCatchUp(w, newGames, allEvents));
    const latest = newGames[newGames.length - 1];
    push(writeRecap(w, latest, input.eventsByGame.get(latest.id) ?? []));
  } else {
    for (const g of newGames) push(writeRecap(w, g, input.eventsByGame.get(g.id) ?? []));
  }
  for (const g of input.editedGames) push(writeRecap(w, g, input.eventsByGame.get(g.id) ?? []));

  // ---- corrections: rewrite pieces whose event changed
  for (const e of input.correctionEvents) {
    if (hasFeature(e.type)) push(writeFeature(w, e));
    else if (hasActionCoverage(e.type)) for (const a of writeActionArticles(w, e)) push(a);
  }

  // ---- standalone features for fresh detected events, by day, capped
  const threshold = featureThreshold(settings.mediaIntensity);
  const cap = dailyFeatureCap(settings.mediaIntensity);
  const byDate = new Map<string, ArcEvent[]>();
  for (const e of input.freshEvents) {
    if (!hasFeature(e.type)) continue;
    const need = RECAP_COVERED.has(e.type) ? threshold + 15 : threshold;
    if (e.significance < need && e.significance < 85) continue;
    const list = byDate.get(e.date) ?? [];
    list.push(e);
    byDate.set(e.date, list);
  }
  const featuredEvents = new Set<string>();
  for (const [date, list] of Array.from(byDate.entries()).sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    let used = input.featuresOnDate.get(date) ?? 0;
    for (const e of list.sort((a, b) => b.significance - a.significance)) {
      if (used >= cap && e.significance < 85) continue;
      const a = writeFeature(w, e);
      if (!a) continue;
      push(a);
      featuredEvents.add(e.id);
      used++;
    }
  }

  // ---- action and system coverage
  for (const e of input.freshEvents) {
    if (hasFeature(e.type) || !hasActionCoverage(e.type) || !actionAllowed(e, settings)) continue;
    for (const a of writeActionArticles(w, e)) push(a);
  }

  // ---- one storyline spotlight per run
  const minImportance = settings.storylineFrequency >= 70 ? 2 : settings.storylineFrequency >= 35 ? 3 : 4;
  const candidates = input.changedArcKeys
    .map((k) => w.arcs.get(k))
    .filter((a): a is NonNullable<typeof a> => Boolean(a))
    .filter((a) => (a.status === "ESCALATING" || (a.status === "ACTIVE" && a.importance >= 4)) && a.importance >= minImportance)
    // Skip arcs whose latest development already got a standalone piece in this run.
    .filter((a) => {
      const last = a.developments[a.developments.length - 1];
      return !last?.eventId || !featuredEvents.has(last.eventId);
    })
    .sort((a, b) => b.importance - a.importance);
  if (candidates[0]) push(writeArcSpotlight(w, candidates[0], input.asOfDate));

  // ---- periodic
  for (const wk of input.weeklies) push(writeWeekly(w, wk));
  for (const r of input.rankings) push(writePowerRankings(w, r));

  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : b.importance - a.importance));
}

export { recapHash };
