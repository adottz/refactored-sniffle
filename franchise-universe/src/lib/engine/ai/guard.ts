/**
 * The fact guard. AI output may restyle what the deterministic writer said,
 * but it may not add facts. A rewrite is rejected (and the deterministic text
 * kept) when it contains:
 *  - a number that appears nowhere in the source facts or the draft;
 *  - a capitalized name or word that isn't in the draft, the facts or the
 *    universe's known names (catches invented people, places and teams);
 *  - a first name and a last name put together that belong to two different
 *    people (each word is known, the person isn't);
 *  - a quotation that isn't verbatim from the source (catches invented quotes);
 *  - attribution verbs ("said", "told") the draft never used (catches
 *    paraphrased quotes);
 *  - gendered pronouns the draft never used (nobody's pronouns are known,
 *    so the universe refers to people by name, role or "they");
 *  - a length far outside the draft's.
 */

export interface GuardSource {
  /** The deterministic text the rewrite is based on (headline + body). */
  draft: string;
  /** Every fact the writer was given (any JSON). */
  facts: unknown;
  /** Names known in the universe: players, journalists, teams, cities, outlets, manager, owner, GM. */
  knownNames: string[];
  /** Verbatim statements that may be quoted (manager answers, user-entered text). */
  quotable?: string[];
}

export interface GuardResult {
  ok: boolean;
  problems: string[];
}

const NUMBER_WORDS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
  thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100,
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10,
  eleventh: 11, twelfth: 12, thirteenth: 13, fourteenth: 14, fifteenth: 15, twentieth: 20,
  once: 1, twice: 2, single: 1, double: 2, triple: 3, dozen: 12,
};

/** Numbers small enough to be idiom ("one of the best", "first place", "a single"). */
const IDIOM_NUMBERS = new Set([0, 1]);

/** Proper nouns that are fine without appearing in the facts. */
const COMMON_PROPER = new Set(
  [
    "I", "MLB", "World", "Series", "Wild", "Card", "Division", "Championship", "League", "American", "National", "Opening", "Day", "All", "Star",
    "Hall", "Fame", "Cy", "Young", "Gold", "Glove", "Silver", "Slugger", "Rookie", "Year", "Spring", "Training", "Major", "Minor", "Leagues", "October",
    "September", "August", "July", "June", "May", "April", "March", "February", "January", "November", "December",
    "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday", "East", "West", "Central", "North", "South",
    "Game", "Week", "Review", "Power", "Rankings", "Storyline", "Spotlight", "Breaking", "Trade", "Rumor", "Final", "Preview", "Notable", "Results",
    "MVP", "AL", "NL", "ALCS", "NLCS", "ALDS", "NLDS", "ERA", "RBI", "IL", "Mr", "Ms",
  ].map((w) => w.toLowerCase()),
);

/** Leading words that are capitalized only because they start a sentence. */
const STARTERS = new Set(
  [
    "the", "a", "an", "and", "but", "or", "so", "yet", "in", "on", "at", "for", "with", "after", "before", "when", "then", "this", "that", "these", "those",
    "it", "its", "it's", "there", "here", "what", "who", "why", "how", "where", "if", "as", "by", "from", "to", "of", "no", "not", "now", "still", "even",
    "every", "each", "all", "some", "few", "many", "most", "more", "less", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
    "they", "their", "them", "we", "our", "you", "your", "he", "she", "his", "her", "my", "me", "is", "was", "are", "were", "be", "been", "being", "do",
    "does", "did", "can", "could", "will", "would", "should", "may", "might", "must", "just", "only", "also", "again", "once", "over", "under", "up",
    "down", "out", "off", "into", "about", "against", "between", "through", "during", "without", "within", "until", "since", "while", "because",
    "though", "although", "however", "meanwhile", "instead", "nobody", "everyone", "everybody", "someone", "something", "nothing", "anything",
    "whatever", "whoever", "maybe", "perhaps", "yes", "ok", "okay", "sure", "well", "oh", "credit", "file", "make", "add", "enjoy", "ask",
    "let", "let's", "look", "watch", "take", "give", "say", "said", "says", "call", "think", "remember", "consider", "imagine", "forget",
  ],
);

const ATTRIBUTION = /\b(said|says|told|tells|added|adds|explained|explains|admitted|admits|insisted|insists|according to|stated|states|remarked)\b/i;
const GENDERED = /\b(he|she|him|his|her|hers|himself|herself)\b/i;

/** The text outside quotation marks (quoted words are checked separately, as quotes). */
function outsideQuotes(text: string): string {
  return text.replace(/["“][^"”]*["”]/g, " ");
}

function collectStrings(value: unknown, out: string[]) {
  if (value == null) return;
  if (typeof value === "string") out.push(value);
  else if (typeof value === "number" || typeof value === "boolean") out.push(String(value));
  else if (Array.isArray(value)) value.forEach((v) => collectStrings(v, out));
  else if (typeof value === "object") Object.values(value as Record<string, unknown>).forEach((v) => collectStrings(v, out));
}

/** Every number written in a text, as digits or (common) words. */
export function numbersIn(text: string): number[] {
  const out: number[] = [];
  // Digits, with thousands separators and decimals (".300" batting averages count as 300 too).
  for (const m of text.matchAll(/(?<![A-Za-z])(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?(st|nd|rd|th)?/g)) {
    const whole = Number(m[1].replace(/,/g, ""));
    out.push(whole);
    if (m[2]) {
      out.push(Number(`${m[1].replace(/,/g, "")}.${m[2]}`));
      out.push(Number(m[2]));
    }
  }
  for (const m of text.matchAll(/(?<![\d])\.(\d{3})\b/g)) out.push(Number(m[1]));
  for (const m of text.toLowerCase().matchAll(/\b([a-z]+)\b/g)) {
    const n = NUMBER_WORDS[m[1]];
    if (n != null) out.push(n);
  }
  return out;
}

function allowedNumbers(src: GuardSource): Set<number> {
  const strings: string[] = [src.draft];
  collectStrings(src.facts, strings);
  for (const q of src.quotable ?? []) strings.push(q);
  const set = new Set<number>();
  for (const s of strings) for (const n of numbersIn(s)) set.add(n);
  // Score differences and sums derived from the facts are still not allowed:
  // only numbers the writer was given.
  return set;
}

function words(text: string): string[] {
  return text.split(/[^A-Za-z']+/).filter(Boolean);
}

function allowedWords(src: GuardSource): Set<string> {
  const set = new Set<string>(COMMON_PROPER);
  const strings: string[] = [src.draft, ...src.knownNames, ...(src.quotable ?? [])];
  collectStrings(src.facts, strings);
  for (const s of strings) for (const w of words(s)) set.add(w.toLowerCase().replace(/'s$/, ""));
  return set;
}

/**
 * "First Last" pairs that name nobody: the first word is someone's first name,
 * the second is someone's last name, but no known name, draft or fact has the
 * two together (a rewrite that mixed up two real people).
 */
function mixedUpNames(output: string, src: GuardSource): string[] {
  const firsts = new Set<string>();
  const lasts = new Set<string>();
  const pairs = new Set<string>();
  const addPairs = (text: string) => {
    const ws = words(text).map((w) => w.toLowerCase().replace(/'s$/, ""));
    for (let i = 0; i + 1 < ws.length; i++) pairs.add(`${ws[i]} ${ws[i + 1]}`);
  };
  // Ordinary words that start or end a name ("The Fenway Ledger", "Big Mike")
  // don't count: "The Sox" is not two people mixed up.
  const ordinary = (w: string) => STARTERS.has(w) || COMMON_PROPER.has(w);
  for (const name of src.knownNames) {
    const ws = words(name).map((w) => w.toLowerCase());
    if (ws.length >= 2) {
      if (!ordinary(ws[0])) firsts.add(ws[0]);
      if (!ordinary(ws[ws.length - 1])) lasts.add(ws[ws.length - 1]);
    }
    addPairs(name);
  }
  const strings: string[] = [src.draft, ...(src.quotable ?? [])];
  collectStrings(src.facts, strings);
  for (const t of strings) addPairs(t);
  const out = new Set<string>();
  // Overlapping pairs of capitalized words on the same line ("Sox Leah Brennan"
  // checks "Sox Leah" and "Leah Brennan").
  for (const m of output.matchAll(/\b([A-Z][A-Za-z']*)[ \u00A0]+(?=([A-Z][A-Za-z']*)\b)/g)) {
    const a = m[1].toLowerCase();
    const b = m[2].toLowerCase().replace(/'s$/, "");
    if (firsts.has(a) && lasts.has(b) && !pairs.has(`${a} ${b}`)) out.add(`${m[1]} ${m[2].replace(/'s$/, "")}`);
  }
  return Array.from(out);
}

/** Capitalized words that aren't at the start of a sentence, quote or line. */
export function properWords(text: string): string[] {
  const out: string[] = [];
  const sentences = text.split(/(?<=[.!?:;])\s+|\n+|(?<=["“(])/);
  for (const s of sentences) {
    const ws = s.trim().split(/\s+/).filter(Boolean);
    const clean = ws.map((raw) => raw.replace(/^[^A-Za-z]+|[^A-Za-z']+$/g, "").replace(/'s$/, ""));
    const titled = (w: string | undefined) => Boolean(w && /^[A-Z][a-z]+(?:'[a-z]+)?$/.test(w));
    clean.forEach((w, i) => {
      if (!titled(w)) return;
      // A capitalized first word is usually just the start of a sentence; it's
      // checked only when it begins a multi-word name ("Firstname Lastname ...").
      if (i === 0 && (STARTERS.has(w.toLowerCase()) || !titled(clean[1]))) return;
      out.push(w);
    });
  }
  return out;
}

function quotesIn(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/["“]([^"”]{3,})["”]/g)) out.push(m[1].trim());
  return out;
}

function normalize(s: string): string {
  return s.toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();
}

export function guardText(output: string, src: GuardSource): GuardResult {
  const problems: string[] = [];
  const nums = allowedNumbers(src);
  for (const n of numbersIn(output)) {
    if (IDIOM_NUMBERS.has(n) || nums.has(n)) continue;
    problems.push(`number not in the facts: ${n}`);
  }
  const known = allowedWords(src);
  const unknown = new Set<string>();
  for (const w of properWords(output)) {
    if (!known.has(w.toLowerCase()) && !STARTERS.has(w.toLowerCase())) unknown.add(w);
  }
  if (unknown.size) problems.push(`names or places not in the facts: ${Array.from(unknown).slice(0, 5).join(", ")}`);
  const mixed = mixedUpNames(output, src);
  if (mixed.length) problems.push(`names that match nobody (two people mixed up?): ${mixed.slice(0, 3).join(", ")}`);
  const sources = [src.draft, ...(src.quotable ?? [])].map(normalize);
  for (const q of quotesIn(output)) {
    const nq = normalize(q).replace(/[.,!?]+$/, "");
    if (!sources.some((s) => s.includes(nq))) problems.push(`quotation not in the source: "${q.slice(0, 60)}"`);
  }
  if (ATTRIBUTION.test(output) && !ATTRIBUTION.test(src.draft)) problems.push("attributes words to someone (said/told) that the draft didn't");
  if (GENDERED.test(outsideQuotes(output)) && !GENDERED.test(outsideQuotes(src.draft))) problems.push("uses gendered pronouns (people are referred to by name, role or 'they')");
  return { ok: problems.length === 0, problems };
}

export interface ArticleGuardResult extends GuardResult {
  /**
   * The rewrite's headline (or subheadline) used capitalized words the facts
   * don't contain. Headlines are in title case, so those may just be ordinary
   * words ("Powers", "Rout"), but they can't be checked: the draft's headline
   * (or subheadline) is kept and the rest of the rewrite is judged on its own.
   */
  keepDraftHeadline: boolean;
  keepDraftSubheadline: boolean;
}

const UNCHECKABLE = "names or places not in the facts";

/** Splits a title's problems into those that only make it uncheckable and real ones. */
function titleProblems(text: string, src: GuardSource, label: string): { uncheckable: boolean; problems: string[] } {
  if (!text.trim()) return { uncheckable: false, problems: [] };
  const r = guardText(text, src);
  const real = r.problems.filter((p) => !p.startsWith(UNCHECKABLE)).map((p) => `${label}: ${p}`);
  return { uncheckable: r.problems.length > real.length, problems: real };
}

export function guardArticle(out: { headline: string; subheadline: string | null; body: string }, src: GuardSource): ArticleGuardResult {
  const problems = [...guardText(out.body, src).problems];
  const head = titleProblems(out.headline, src, "headline");
  const sub = titleProblems(out.subheadline ?? "", src, "subheadline");
  problems.push(...head.problems, ...sub.problems);
  const draftLen = src.draft.length;
  if (out.body.length > Math.max(600, draftLen * 2.5)) problems.push("much longer than the draft");
  if (out.body.length < Math.min(120, draftLen * 0.4)) problems.push("much shorter than the draft");
  if (!out.headline.trim()) problems.push("empty headline");
  return { ok: problems.length === 0, problems, keepDraftHeadline: head.uncheckable, keepDraftSubheadline: sub.uncheckable };
}
