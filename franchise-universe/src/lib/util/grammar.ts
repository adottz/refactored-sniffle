/**
 * Small grammar fixes for generated text. Templates splice numbers and names
 * into sentences ("a ${score} win"), so the right indefinite article depends
 * on how the next word is read aloud: "an 11-1 win", "an eight-game skid",
 * "a one-run game", "an RBI double".
 *
 * The user's own words are never changed: text the user typed is marked with
 * `verbatim()` where a generator reads it, quoted speech is left alone, and
 * the marks are removed with `stripVerbatim()` when the text is stored.
 */

const OPEN = "";
const CLOSE = "";
const AN_LETTERS = /^[AEFHILMNORSX]$/;

/** Marks text the user typed so grammar passes leave it exactly as written. */
export function verbatim(text: string): string {
  return `${OPEN}${stripVerbatim(text)}${CLOSE}`;
}

export function stripVerbatim(text: string): string {
  return text.includes(OPEN) || text.includes(CLOSE) ? text.replace(/[]/g, "") : text;
}

/** Fixes the generated parts of a text, then removes the verbatim marks. */
export function polishText(text: string): string {
  return stripVerbatim(fixArticles(text));
}

/**
 * A club's possessive: "the Red Sox' season", "the Yankees' streak", but "the
 * Thunder's streak" for a custom club whose name isn't a plural in s.
 */
export function teamPossessive(name: string): string {
  return /(?:s|Sox)$/i.test(name.trim()) ? `${name}'` : `${name}'s`;
}

/** "a" or "an" for the word or number that follows, or null when unsure. */
export function articleFor(token: string): "a" | "an" | null {
  const t = token.replace(/^["“‘'(]+/, "");
  if (!t) return null;
  // Numbers: 8, 11, 18, 80-89, 800-899, 8,000 ... and the 1100s/1800s.
  if (/^\d/.test(t)) {
    const digits = /^\d+/.exec(t)![0];
    if (digits.startsWith("8")) return "an";
    if (digits === "11" || digits === "18") return "an";
    if (digits.length === 4 && /^1[18]/.test(digits)) return "an";
    return "a";
  }
  // Decimals and averages (".500" is "five hundred", ".800" is "eight hundred").
  if (t.startsWith(".")) return /^\.8/.test(t) ? "an" : /^\.\d/.test(t) ? "a" : null;
  // Initialisms read letter by letter ("an RBI", "an ERA", "a K", "an MVP").
  if (/^[A-Z](?:$|[A-Z0-9.+-])/.test(t) && !/^[A-Z][a-z]/.test(t)) {
    return AN_LETTERS.test(t[0]) ? "an" : "a";
  }
  const w = t.toLowerCase();
  if (!/^[a-z]/.test(w)) return null;
  if (/^(hour|honest|honor|honour|heir)/.test(w)) return "an";
  if (/^(one|once|uni|unan|use|usu|uti|ute|ure|uro|eu|ewe|ubi|ufo|ukr)/.test(w)) return "a";
  return /^[aeiou]/.test(w) ? "an" : "a";
}

/** Character ranges that must not be changed: verbatim marks and quoted speech. */
function protectedRanges(text: string): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    let close: string | null = null;
    if (ch === OPEN) close = CLOSE;
    else if (ch === "“") close = "”";
    else if (ch === '"') close = '"';
    if (!close) continue;
    const end = text.indexOf(close, i + 1);
    if (end < 0) {
      // An unclosed mark or quote protects the rest of the text.
      out.push([i, text.length]);
      break;
    }
    out.push([i, end]);
    i = end;
  }
  return out;
}

/**
 * Corrects "a"/"an" before the following word. Lowercase articles are fixed
 * anywhere; capitalized ones only at the start of a sentence, where a capital
 * "A" can only be the article (elsewhere it may be a letter grade). Verbatim
 * and quoted text is left alone; the marks themselves are kept.
 */
export function fixArticles(text: string): string {
  if (!text || !/(?:^|[^\p{L}])(?:a|an|A|An)\s/u.test(text)) return text;
  const guard = protectedRanges(text);
  const inGuard = (at: number) => guard.some(([s, e]) => at >= s && at <= e);
  return text.replace(/(^|[^\p{L}\p{N}'’.\-])(a|an|A|An)(\s+)(["“‘(]*[\p{L}\p{N}.][\p{L}\p{N}.,+'’-]*)/gu, (all: string, pre: string, art: string, space: string, next: string, offset: number) => {
    const at = offset + pre.length;
    if (inGuard(at)) return all;
    if (art[0] === "A") {
      const before = text.slice(0, at);
      const sentenceStart = before.length === 0 || /(?:[.!?:]["”’)]?\s+|\n\s*|["“(]\s*)$/.test(before);
      if (!sentenceStart) return all;
    }
    // The next word is the user's own or quoted: still the article is ours,
    // so it is fixed from how that word reads.
    const want = articleFor(next);
    if (!want) return all;
    const fixed = art[0] === "A" ? (want === "an" ? "An" : "A") : want;
    return `${pre}${fixed}${space}${next}`;
  });
}

/** Words ending in a period that don't end a sentence ("vs. the Rays", "St. Louis"). */
const ABBREVIATIONS = /(?:^|[^\p{L}])(?:vs|St|Mt|Mr|Mrs|Ms|Dr|Jr|Sr|No|e\.g|i\.e)\.$/u;

/**
 * Capitalizes the first letter of each sentence in generated prose ("ace Owen
 * Delgado has..." becomes "Ace Owen Delgado has..."): at the start of the
 * text, after a line break, and after a sentence-ending mark. The user's own
 * words and quoted speech are left exactly as written.
 */
export function capitalizeSentences(text: string): string {
  if (!text || !/\p{Ll}/u.test(text)) return text;
  const guard = protectedRanges(text);
  const inGuard = (at: number) => guard.some(([s, e]) => at >= s && at <= e);
  return text.replace(/(^|\n[ \t]*(?:[•\-*][ \t]+)?|[.!?]["”’)]?[ \t]+)(\p{Ll})/gu, (all: string, pre: string, letter: string, offset: number) => {
    const at = offset + pre.length;
    if (inGuard(at)) return all;
    if (/^[.]/.test(pre) && ABBREVIATIONS.test(text.slice(0, offset + 1))) return all;
    return `${pre}${letter.toUpperCase()}`;
  });
}

/** Finishes a paragraph of generated prose: articles, sentence capitals, then the verbatim marks come off. */
export function polishProse(text: string): string {
  return stripVerbatim(capitalizeSentences(fixArticles(text)));
}
