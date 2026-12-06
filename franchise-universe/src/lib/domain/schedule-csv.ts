/**
 * Schedule CSV import. The user types or pastes their schedule from the game
 * (nothing is fetched from anywhere): one row per game with the date, the
 * opponent, and home or away. Opponents can be written as an abbreviation
 * ("NYY"), a nickname ("Yankees"), the full name ("New York Yankees") or a
 * city when only one club plays there; "@Yankees" and "at NYY" mean away,
 * "vs Yankees" means home. Every row is checked; rows that can't be read are
 * reported with their line number and nothing is guessed.
 */
import { parseCsv, toCsv } from "@/lib/util/csv";
import { isIsoDate } from "@/lib/util/dates";

export interface ScheduleTeam {
  id: string;
  key: string;
  abbr: string;
  city: string;
  name: string;
}

export interface ScheduleRow {
  line: number;
  date: string;
  seq: number;
  opponentId: string;
  isHome: boolean;
}

export interface ScheduleParse {
  rows: ScheduleRow[];
  errors: Array<{ line: number; message: string }>;
}

const COLUMNS = {
  date: ["date", "day", "gamedate"],
  opponent: ["opponent", "opp", "team", "vs", "against", "matchup"],
  venue: ["homeaway", "home", "venue", "location", "ha", "site", "where"],
  seq: ["game", "gamenumber", "seq", "g", "doubleheader", "dh", "number"],
} as const;

type Column = keyof typeof COLUMNS;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Reads a date written as 2026-04-01, 4/1/2026, 4/1/26 or 4/1 (in the given year). */
export function readScheduleDate(raw: string, year: number): string | null {
  const v = raw.trim();
  if (isIsoDate(v)) return v;
  const m = /^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2}|\d{4}))?$/.exec(v);
  if (!m) return null;
  const y = m[3] ? (m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])) : year;
  const iso = `${y}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
  return isIsoDate(iso) ? iso : null;
}

/** Reads "H", "Home", "vs", "A", "Away", "@", "at" (null when it can't tell). */
function readVenue(raw: string): boolean | null {
  const v = norm(raw);
  if (!v) return raw.trim() === "@" ? false : null;
  if (["h", "home", "vs", "v", "versus"].includes(v)) return true;
  if (["a", "away", "at", "road", "r"].includes(v)) return false;
  return null;
}

/** Matches an opponent; an "@" or "at" prefix means away, "vs" means home. */
export function matchOpponent(raw: string, teams: readonly ScheduleTeam[]): { team: ScheduleTeam | null; isHome: boolean | null; problem: string | null } {
  let text = raw.trim();
  let isHome: boolean | null = null;
  const away = /^(?:@|at\s+)/i.exec(text);
  const home = /^(?:vs\.?|v\.?|versus)\s+/i.exec(text);
  if (away) {
    isHome = false;
    text = text.slice(away[0].length).trim();
  } else if (home) {
    isHome = true;
    text = text.slice(home[0].length).trim();
  }
  const key = norm(text);
  if (!key) return { team: null, isHome, problem: "No opponent." };
  const exact = teams.filter((t) => norm(t.abbr) === key || norm(t.key) === key || norm(t.name) === key || norm(`${t.city}${t.name}`) === key);
  if (exact.length === 1) return { team: exact[0], isHome, problem: null };
  const byCity = teams.filter((t) => t.city && norm(t.city) === key);
  if (byCity.length === 1) return { team: byCity[0], isHome, problem: null };
  if (byCity.length > 1 || exact.length > 1) {
    const options = (byCity.length > 1 ? byCity : exact).map((t) => t.abbr).join(" or ");
    return { team: null, isHome, problem: `"${text}" could be ${options}. Use the abbreviation.` };
  }
  return { team: null, isHome, problem: `No club called "${text}" in this universe.` };
}

export function parseScheduleCsv(input: string, teams: readonly ScheduleTeam[], year: number): ScheduleParse {
  const table = parseCsv(input).filter((r) => r.some((c) => c.trim() !== ""));
  const out: ScheduleParse = { rows: [], errors: [] };
  if (!table.length) {
    out.errors.push({ line: 1, message: "The file is empty." });
    return out;
  }
  const header = table[0].map(norm);
  const index: Partial<Record<Column, number>> = {};
  for (const col of Object.keys(COLUMNS) as Column[]) {
    const at = header.findIndex((h) => (COLUMNS[col] as readonly string[]).includes(h));
    if (at >= 0) index[col] = at;
  }
  if (index.date == null || index.opponent == null) {
    out.errors.push({ line: 1, message: "The first line needs a Date and an Opponent column." });
    return out;
  }
  const seen = new Set<string>();
  table.slice(1).forEach((cells, i) => {
    const line = i + 2;
    const cell = (c: Column) => (index[c] != null ? (cells[index[c]!] ?? "").trim() : "");
    const date = readScheduleDate(cell("date"), year);
    if (!date) {
      out.errors.push({ line, message: `Can't read the date "${cell("date")}". Use 2026-04-01 or 4/1/2026.` });
      return;
    }
    const opp = matchOpponent(cell("opponent"), teams);
    if (!opp.team) {
      out.errors.push({ line, message: opp.problem ?? "Unknown opponent." });
      return;
    }
    const venueCell = cell("venue");
    const venue = venueCell ? readVenue(venueCell) : null;
    if (venueCell && venue == null) {
      out.errors.push({ line, message: `Can't tell home or away from "${venueCell}". Use H or A.` });
      return;
    }
    if (venue != null && opp.isHome != null && venue !== opp.isHome) {
      out.errors.push({ line, message: "The opponent and the home/away column disagree." });
      return;
    }
    const isHome = venue ?? opp.isHome;
    if (isHome == null) {
      out.errors.push({ line, message: 'Home or away? Add a Home/Away column, or write "@" or "vs" before the opponent.' });
      return;
    }
    const seqText = norm(cell("seq")).replace(/^g(?:ame)?/, "");
    const seq = seqText ? Number(seqText) : 1;
    if (!Number.isInteger(seq) || seq < 1 || seq > 3) {
      out.errors.push({ line, message: `The game number "${cell("seq")}" should be 1, 2 or 3 (for doubleheaders).` });
      return;
    }
    const id = `${date}#${seq}`;
    if (seen.has(id)) {
      out.errors.push({ line, message: `Two games on ${date}${seq === 1 ? "" : ` as game ${seq}`}. Number a doubleheader's second game 2.` });
      return;
    }
    seen.add(id);
    out.rows.push({ line, date, seq, opponentId: opp.team.id, isHome });
  });
  return out;
}

export function scheduleCsvTemplate(): string {
  return toCsv([
    ["Date", "Opponent", "Home/Away", "Game"],
    ["2026-04-01", "NYY", "H", "1"],
    ["2026-04-02", "NYY", "H", "1"],
    ["2026-04-04", "@TOR", "", "1"],
    ["2026-04-05", "TOR", "A", "1"],
    ["2026-04-05", "TOR", "A", "2"],
  ]);
}
