/** Display formatting helpers shared by pages and the deterministic writer. */

export function pct(wins: number, losses: number): number {
  const g = wins + losses;
  return g === 0 ? 0 : wins / g;
}

/** ".583" style winning percentage. */
export function formatPct(value: number): string {
  if (!Number.isFinite(value)) return ".000";
  const s = value.toFixed(3);
  return s.startsWith("0") ? s.slice(1) : s;
}

export function record(wins: number, losses: number): string {
  return `${wins}-${losses}`;
}

/** Signed streak (+3 / -2) -> "W3" / "L2" / "—". */
export function formatStreak(streak: number): string {
  if (streak > 0) return `W${streak}`;
  if (streak < 0) return `L${-streak}`;
  return "—";
}

/** Outs -> innings pitched notation ("6.1" = 6 1/3). */
export function formatIp(outs: number | null | undefined): string {
  if (outs == null) return "—";
  return `${Math.floor(outs / 3)}.${outs % 3}`;
}

/** Parses "6.1" / "6.2" / "7" innings notation into outs. Returns null if invalid. */
export function parseIp(value: string): number | null {
  const v = value.trim();
  if (!v) return null;
  const m = /^(\d{1,2})(?:\.([0-2]))?$/.exec(v);
  if (!m) return null;
  return Number(m[1]) * 3 + (m[2] ? Number(m[2]) : 0);
}

export function era(earnedRuns: number, outs: number): number | null {
  if (outs <= 0) return null;
  return (earnedRuns * 27) / outs;
}

export function formatEra(value: number | null): string {
  return value == null ? "—" : value.toFixed(2);
}

export function battingAvg(hits: number, atBats: number): number | null {
  if (atBats <= 0) return null;
  return hits / atBats;
}

export function formatAvg(value: number | null): string {
  return value == null ? "—" : formatPct(value);
}

export function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];

/** AP style: spell out one through nine, numerals from 10. */
export function apNumber(n: number): string {
  return n >= 0 && n < 10 ? NUMBER_WORDS[n] : String(n);
}

/** "seven innings", "6 2/3 innings" (from outs recorded). */
export function inningsText(outs: number): string {
  const whole = Math.floor(outs / 3);
  const rem = outs % 3;
  if (rem === 0) return `${apNumber(whole)} inning${whole === 1 ? "" : "s"}`;
  return `${whole} ${rem}/3 innings`;
}

export function numberWord(n: number): string {
  return n >= 0 && n <= 20 ? NUMBER_WORDS[n] : String(n);
}

export function plural(n: number, singular: string, pluralForm?: string): string {
  return `${n} ${n === 1 ? singular : (pluralForm ?? singular + "s")}`;
}

export function playerName(p: { firstName: string; lastName: string }): string {
  return `${p.firstName} ${p.lastName}`.trim();
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function signed(n: number, digits = 0): string {
  const v = digits ? n.toFixed(digits) : String(Math.round(n));
  return n > 0 ? `+${v}` : v;
}

/** "games back": 0 -> "—", 2.5 -> "2.5". */
export function formatGamesBack(gb: number): string {
  if (gb <= 0) return "—";
  return Number.isInteger(gb) ? String(gb) : gb.toFixed(1);
}

/** "A, B and C" (news style: no serial comma, like the coverage). */
export function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

export function parseJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}
