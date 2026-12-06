/**
 * Runs every detector over a season snapshot. Pure: the same input always
 * yields the same events, which is what lets reconciliation compare a fresh
 * run with what's stored and touch only what changed.
 */
import { detectPlayerEvents } from "./players";
import { detectPostseasonEvents } from "./postseason";
import { detectSeriesEvents } from "./series";
import { detectStandingsEvents } from "./standings";
import { detectTeamEvents } from "./team";
import type { DetectedEvent, DetectionInput } from "./types";

export * from "./types";

export function detectAll(input: DetectionInput): DetectedEvent[] {
  const raw = [
    ...detectTeamEvents(input),
    ...detectSeriesEvents(input),
    ...detectPlayerEvents(input),
    ...detectPostseasonEvents(input),
    ...detectStandingsEvents(input),
  ];
  // Keys are unique by construction; guard anyway so a detector bug can never
  // create duplicate stories.
  const byKey = new Map<string, DetectedEvent>();
  for (const e of raw) {
    const existing = byKey.get(e.dedupeKey);
    if (!existing || e.significance > existing.significance) byKey.set(e.dedupeKey, e);
  }
  return Array.from(byKey.values()).sort((a, b) => (a.date === b.date ? b.significance - a.significance : a.date < b.date ? -1 : 1));
}

/** Detector output keys that collide (for tests). */
export function duplicateKeys(input: DetectionInput): string[] {
  const seen = new Set<string>();
  const dupes: string[] = [];
  for (const e of [
    ...detectTeamEvents(input),
    ...detectSeriesEvents(input),
    ...detectPlayerEvents(input),
    ...detectPostseasonEvents(input),
    ...detectStandingsEvents(input),
  ]) {
    if (seen.has(e.dedupeKey)) dupes.push(e.dedupeKey);
    seen.add(e.dedupeKey);
  }
  return dupes;
}
