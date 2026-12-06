/**
 * The composer picks among phrasing variants with a seeded random generator,
 * steering away from variants used in recent articles so coverage doesn't
 * repeat itself. Every choice is recorded in the article's template key.
 */
import { createRng, type Rng } from "@/lib/util/rng";

export type Variant = readonly [id: string, text: string];

export class Composer {
  readonly rng: Rng;
  private parts: string[] = [];

  constructor(
    seedParts: Array<string | number>,
    private recent: ReadonlySet<string>,
  ) {
    this.rng = createRng("writer", ...seedParts);
  }

  /** Picks a variant, preferring ones not used recently. Empty texts are skipped. */
  choose(slot: string, variants: ReadonlyArray<Variant | null | false | undefined>): string {
    const usable = variants.filter((v): v is Variant => Boolean(v && v[1]));
    if (!usable.length) return "";
    const fresh = usable.filter((v) => !this.recent.has(`${slot}.${v[0]}`));
    const pool = fresh.length ? fresh : usable;
    const v = this.rng.pick(pool);
    this.parts.push(`${slot}.${v[0]}`);
    return v[1];
  }

  /** Records a fixed part (no choice) for the template key. */
  mark(part: string) {
    this.parts.push(part);
  }

  templateKey(prefix: string): string {
    return [prefix, ...this.parts].join("|");
  }
}

/** Splits stored template keys into their parts. */
export function recentParts(keys: readonly (string | null)[]): Set<string> {
  const out = new Set<string>();
  for (const k of keys) {
    if (!k) continue;
    for (const part of k.split("|").slice(1)) out.add(part);
  }
  return out;
}

export function paragraphs(...items: Array<string | null | undefined | false>): string {
  return items
    .map((p) => (p ? p.trim() : ""))
    .filter(Boolean)
    .join("\n\n");
}

export function sentence(...items: Array<string | null | undefined | false>): string {
  return items
    .map((p) => (p ? p.trim() : ""))
    .filter(Boolean)
    .join(" ");
}
