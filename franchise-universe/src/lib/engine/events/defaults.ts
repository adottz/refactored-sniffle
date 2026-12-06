/**
 * Default thresholds for milestone detection. The user can override any stat
 * in Settings (FranchiseSettings.milestoneThresholds); overrides replace the
 * default list for that stat.
 */
import type { MilestoneStat } from "@/lib/stats/players";
import { parseJson } from "@/lib/util/format";

export const DEFAULT_CAREER_MILESTONES: Record<MilestoneStat, number[]> = {
  HR: [100, 200, 300, 400, 500, 600, 700],
  H: [1000, 1500, 2000, 2500, 3000],
  RBI: [500, 1000, 1500, 2000],
  SB: [200, 300, 400, 500],
  K: [1000, 1500, 2000, 2500, 3000],
  W: [100, 150, 200, 250, 300],
  SV: [100, 200, 300, 400, 500],
};

/** Season marks for a 162-game season; shorter seasons scale them down. */
export const DEFAULT_SEASON_MILESTONES: Record<MilestoneStat, number[]> = {
  HR: [20, 30, 40, 50, 60],
  H: [100, 150, 200],
  RBI: [100, 120],
  SB: [30, 40, 50],
  K: [150, 200, 250, 300],
  W: [10, 15, 20],
  SV: [20, 30, 40, 50],
};

/** How close (remaining) a career milestone has to be to be "approaching". */
export const APPROACH_WINDOW: Record<MilestoneStat, number> = { HR: 3, H: 10, RBI: 5, SB: 3, K: 10, W: 2, SV: 3 };

export interface MilestoneOverrides {
  career?: Partial<Record<MilestoneStat, number[]>>;
  season?: Partial<Record<MilestoneStat, number[]>>;
}

function cleanList(list: unknown): number[] | null {
  if (!Array.isArray(list)) return null;
  const nums = list.map(Number).filter((n) => Number.isInteger(n) && n > 0);
  return nums.length ? Array.from(new Set(nums)).sort((a, b) => a - b) : null;
}

export function scaleSeasonMilestones(seasonLength: number): Record<MilestoneStat, number[]> {
  const out = {} as Record<MilestoneStat, number[]>;
  const f = seasonLength / 162;
  for (const [stat, list] of Object.entries(DEFAULT_SEASON_MILESTONES) as Array<[MilestoneStat, number[]]>) {
    const scaled = list.map((t) => Math.max(1, Math.round((t * f) / (t >= 50 ? 5 : 1)) * (t >= 50 ? 5 : 1)));
    out[stat] = Array.from(new Set(scaled)).sort((a, b) => a - b);
  }
  return out;
}

/** Effective thresholds: defaults (season scaled to the season length) plus user overrides. */
export function resolveMilestones(rawOverrides: string | null | undefined, seasonLength: number) {
  const overrides = parseJson<MilestoneOverrides>(rawOverrides, {});
  const career = { ...DEFAULT_CAREER_MILESTONES };
  const season = scaleSeasonMilestones(seasonLength);
  for (const stat of Object.keys(career) as MilestoneStat[]) {
    const c = cleanList(overrides.career?.[stat]);
    if (c) career[stat] = c;
    const s = cleanList(overrides.season?.[stat]);
    if (s) season[stat] = s;
  }
  return { career, season };
}

export function parseThresholdList(raw: string | null | undefined, fallback: number[]): number[] {
  return cleanList(parseJson<unknown>(raw, null)) ?? fallback;
}
