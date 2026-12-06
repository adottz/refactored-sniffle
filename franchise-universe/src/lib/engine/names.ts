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

export function personName(rng: Rng, used?: Set<string>): { first: string; last: string; full: string } {
  for (let i = 0; i < 50; i++) {
    const first = rng.pick(FIRST_NAMES);
    const last = rng.pick(LAST_NAMES);
    const full = `${first} ${last}`;
    if (!used || !used.has(full)) {
      used?.add(full);
      return { first, last, full };
    }
  }
  const first = rng.pick(FIRST_NAMES);
  const last = `${rng.pick(LAST_NAMES)}-${rng.pick(LAST_NAMES)}`;
  const full = `${first} ${last}`;
  used?.add(full);
  return { first, last, full };
}
