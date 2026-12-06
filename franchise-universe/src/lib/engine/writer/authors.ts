/**
 * Who writes what. Each article type has outlets and roles that fit it; among
 * the fits, recent bylines are avoided so the voices rotate.
 */
import type { Rng } from "@/lib/util/rng";
import type { JournalistInfo, OutletInfo, WriterWorld } from "./types";

interface Fit {
  outlets: string[];
  roles?: string[];
  personalities?: string[];
}

const FITS: Record<string, Fit[]> = {
  RECAP: [{ outlets: ["COURIER"], roles: ["BEAT_WRITER"] }, { outlets: ["HOUR"] }],
  BREAKING: [{ outlets: ["LEDGER"], roles: ["NATIONAL_REPORTER"] }, { outlets: ["COURIER"], roles: ["BEAT_WRITER"] }],
  ANALYSIS: [{ outlets: ["SIXTY"] }, { outlets: ["LEDGER"], personalities: ["SKEPTIC", "STAT_HEAD"] }],
  OPINION: [{ outlets: ["COURIER", "LEDGER"], roles: ["COLUMNIST"] }, { outlets: ["FULLCOUNT"] }, { outlets: ["FAITHFUL"] }],
  FEATURE: [{ outlets: ["LEDGER", "COURIER", "HOUR"], personalities: ["STORYTELLER"] }, { outlets: ["HOUR"] }, { outlets: ["COURIER"], roles: ["BEAT_WRITER"] }],
  HISTORY: [{ outlets: ["LEDGER"] }, { outlets: ["COURIER"] }],
  PLAYOFF_RACE: [{ outlets: ["LEDGER"], roles: ["NATIONAL_REPORTER"] }, { outlets: ["SIXTY"] }, { outlets: ["COURIER"] }],
  RUMOR: [{ outlets: ["WIRE"] }],
  TRADE: [{ outlets: ["WIRE"] }, { outlets: ["LEDGER"] }],
  INJURY: [{ outlets: ["COURIER"], roles: ["BEAT_WRITER"] }, { outlets: ["LEDGER"] }],
  PRESS: [{ outlets: ["COURIER"], roles: ["BEAT_WRITER"] }, { outlets: ["HOUR"] }],
  INTERVIEW: [{ outlets: ["HOUR"] }, { outlets: ["COURIER"] }],
  WEEKLY: [{ outlets: ["COURIER"], roles: ["BEAT_WRITER"] }],
  POWER_RANKINGS: [{ outlets: ["SIXTY"] }, { outlets: ["LEDGER"] }],
  CONTRACT: [{ outlets: ["WIRE"] }, { outlets: ["COURIER"] }],
  LEAGUE: [{ outlets: ["LEDGER"] }, { outlets: ["SIXTY"] }],
  PREVIEW: [{ outlets: ["COURIER"] }, { outlets: ["SIXTY"] }],
  SEASON_REVIEW: [{ outlets: ["COURIER"], roles: ["BEAT_WRITER", "COLUMNIST"] }, { outlets: ["LEDGER"] }],
  AWARDS: [{ outlets: ["LEDGER"] }, { outlets: ["SIXTY"] }],
  CORRECTION: [{ outlets: ["COURIER"] }],
};

export function chooseAuthor(
  w: WriterWorld,
  type: string,
  rng: Rng,
  prefer?: { personalities?: string[]; outlets?: string[] },
): { outlet: OutletInfo | null; author: JournalistInfo | null } {
  const outletByKey = new Map(w.outlets.map((o) => [o.key, o]));
  const outletById = new Map(w.outlets.map((o) => [o.id, o]));
  const fits = FITS[type] ?? FITS.FEATURE;
  const candidates: JournalistInfo[] = [];
  for (const fit of fits) {
    const outletIds = new Set(fit.outlets.map((k) => outletByKey.get(k)?.id).filter(Boolean));
    for (const j of w.journalists) {
      if (!outletIds.has(j.outletId)) continue;
      if (fit.roles && !fit.roles.includes(j.role)) continue;
      if (fit.personalities && !fit.personalities.includes(j.personality)) continue;
      if (!candidates.includes(j)) candidates.push(j);
    }
  }
  let pool = candidates;
  if (prefer?.personalities) {
    const p = pool.filter((j) => prefer.personalities!.includes(j.personality));
    if (p.length) pool = p;
  }
  if (prefer?.outlets) {
    const ids = new Set(prefer.outlets.map((k) => outletByKey.get(k)?.id));
    const p = pool.filter((j) => ids.has(j.outletId));
    if (p.length) pool = p;
  }
  if (!pool.length) pool = w.journalists;
  if (!pool.length) return { outlet: w.outlets[0] ?? null, author: null };
  // Avoid the last two bylines when there's a choice.
  const fresh = pool.filter((j) => !w.recentAuthors.slice(0, 2).includes(j.id));
  const author = rng.pick(fresh.length ? fresh : pool);
  return { outlet: outletById.get(author.outletId) ?? null, author };
}
