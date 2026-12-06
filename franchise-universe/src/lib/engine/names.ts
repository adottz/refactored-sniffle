/**
 * Name pools for fictional people in a universe: journalists, fans and the
 * demo roster. Combinations are random, so any resemblance to a real person
 * is coincidence; no real baseball names are listed.
 */
import type { Rng } from "@/lib/util/rng";

export const FIRST_NAMES = [
  "Avery", "Jordan", "Riley", "Casey", "Morgan", "Taylor", "Jamie", "Quinn", "Reese", "Drew",
  "Alex", "Sam", "Robin", "Dana", "Kendall", "Rowan", "Emerson", "Hayden", "Parker", "Sasha",
  "Marcus", "Elena", "Theo", "Priya", "Diego", "Naomi", "Owen", "Lucia", "Felix", "Imani",
  "Grant", "Maya", "Victor", "Hana", "Isaac", "Nadia", "Caleb", "Rosa", "Julian", "Wen",
  "Malik", "Ingrid", "Tomas", "Aisha", "Henry", "Leah", "Rafael", "Claire", "Andre", "Mei",
  "Desmond", "Sofia", "Nolan", "Yara", "Gideon", "Paloma", "Silas", "Keiko", "Bennett", "Zara",
];

export const LAST_NAMES = [
  "Okafor", "Lindqvist", "Marchetti", "Delgado", "Whitcombe", "Nakashima", "Brennan", "Castellano", "Haverford", "Abernathy",
  "Ruiz", "Kowalczyk", "Ashford", "Mbeki", "Thorne", "Valdivia", "Pemberton", "Ishikawa", "Calloway", "Fairbanks",
  "Morrow", "Szabo", "Quintero", "Holloway", "Achterberg", "Bellamy", "Navarro", "Okonkwo", "Strand", "Galloway",
  "Prescott", "Iwata", "Cardenas", "Lockhart", "Rasmussen", "Delacroix", "Whitaker", "Montague", "Soto-Reyes", "Kincaid",
  "Ferreira", "Albrecht", "Danvers", "Esposito", "Hargrove", "Yilmaz", "Penhallow", "Okoro", "Vance", "Ellery",
  "Marsh", "Tanaka", "Corbett", "Lucero", "Halvorsen", "Bramble", "Achebe", "Rourke", "Santangelo", "Wexler",
];

/**
 * A random fictional name not already in `used` (full names). With
 * `usedLast`, the last name is also kept unique, so a roster never has two
 * players a story would both call by the same surname.
 */
export function personName(rng: Rng, used?: Set<string>, usedLast?: Set<string>): { first: string; last: string; full: string } {
  const take = (first: string, last: string) => {
    const full = `${first} ${last}`;
    used?.add(full);
    usedLast?.add(last);
    return { first, last, full };
  };
  for (let i = 0; i < 80; i++) {
    const first = rng.pick(FIRST_NAMES);
    const last = rng.pick(LAST_NAMES);
    if (used?.has(`${first} ${last}`) || usedLast?.has(last)) continue;
    return take(first, last);
  }
  // Pools exhausted (only in very large universes): hyphenate until unique.
  for (;;) {
    const first = rng.pick(FIRST_NAMES);
    const last = `${rng.pick(LAST_NAMES)}-${rng.pick(LAST_NAMES)}`;
    if (used?.has(`${first} ${last}`) || usedLast?.has(last)) continue;
    return take(first, last);
  }
}
