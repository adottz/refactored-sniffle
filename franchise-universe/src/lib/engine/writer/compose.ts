/**
 * The composer picks among phrasing variants with a seeded random generator,
 * steering away from variants used in recent articles so coverage doesn't
 * repeat itself. Every choice is recorded in the article's template key.
 */
import { fixArticles, polishProse } from "@/lib/util/grammar";
import { createRng, type Rng } from "@/lib/util/rng";

export type Variant = readonly [id: string, text: string];

export class Composer {
  readonly rng: Rng;
  private parts: string[] = [];
  private picks = new Map<string, string>();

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
    this.picks.set(slot, v[0]);
    return fixArticles(v[1]);
  }

  /** Like `choose`, but only among variants not used recently: "" when there are none. */
  chooseFresh(slot: string, variants: ReadonlyArray<Variant | null | false | undefined>): string {
    const usable = variants.filter((v): v is Variant => Boolean(v && v[1]));
    const fresh = usable.filter((v) => !this.recent.has(`${slot}.${v[0]}`));
    return fresh.length ? this.choose(slot, fresh) : "";
  }

  /** The id of the variant last chosen for a slot, if any. */
  picked(slot: string): string | null {
    return this.picks.get(slot) ?? null;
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

/** Joins paragraphs into a finished body: grammar fixed, verbatim marks removed. */
export function paragraphs(...items: Array<string | null | undefined | false>): string {
  return items
    .map((p) => (p ? p.trim() : ""))
    .filter(Boolean)
    .map(polishProse)
    .join("\n\n");
}

/** Joins sentences; verbatim marks are kept until the text is finished by paragraphs(). */
export function sentence(...items: Array<string | null | undefined | false>): string {
  return items
    .map((p) => (p ? p.trim() : ""))
    .filter(Boolean)
    .map(fixArticles)
    .join(" ");
}
