/**
 * Roster CSV import. Column names are matched loosely ("First Name",
 * "first_name", "FNAME"...), common baseball spellings are understood
 * ("CP" for a closer, "Switch" for bats, "$12.5M" for salary), and every row
 * is validated with the same schema as the player form. Rows that fail are
 * reported with their line number; nothing is guessed.
 */
import { BATS, PERSONALITIES, POSITIONS, ROLES, THROWS, keysOf, type Position, type Role } from "./enums";
import { PlayerInputSchema, type PlayerData } from "./inputs";
import { parseCsv, toCsv } from "@/lib/util/csv";

type Field =
  | "firstName"
  | "lastName"
  | "name"
  | "nickname"
  | "jerseyNumber"
  | "position"
  | "secondaryPositions"
  | "bats"
  | "throws"
  | "age"
  | "overall"
  | "potential"
  | "role"
  | "rosterStatus"
  | "personality"
  | "leadership"
  | "background"
  | "isRookie"
  | "isProspect"
  | "debutYear"
  | "salary"
  | "contractYears"
  | "contractExpiresAfter"
  | "contractNotes"
  | "careerGames"
  | "careerHits"
  | "careerHomeRuns"
  | "careerRbi"
  | "careerStolenBases"
  | "careerWins"
  | "careerSaves"
  | "careerStrikeoutsPitched"
  | "notes";

const ALIASES: Record<Field, string[]> = {
  firstName: ["firstname", "first", "fname", "givenname"],
  lastName: ["lastname", "last", "lname", "surname", "familyname"],
  name: ["name", "player", "playername", "fullname"],
  nickname: ["nickname", "nick"],
  jerseyNumber: ["number", "no", "jersey", "jerseynumber", "num", "uniform"],
  position: ["pos", "position", "primaryposition", "primarypos"],
  secondaryPositions: ["secondary", "secondarypositions", "secondarypos", "altpos", "secondaryposition"],
  bats: ["bats", "b", "bat", "battinghand"],
  throws: ["throws", "t", "throw", "throwinghand"],
  age: ["age"],
  overall: ["ovr", "overall", "rating", "ovrrating", "overallrating"],
  potential: ["pot", "potential"],
  role: ["role", "rosterrole"],
  rosterStatus: ["status", "rosterstatus", "level"],
  personality: ["personality", "persona"],
  leadership: ["leadership", "lead"],
  background: ["background", "bio", "careerbackground", "history"],
  isRookie: ["rookie", "isrookie"],
  isProspect: ["prospect", "isprospect"],
  debutYear: ["debut", "debutyear", "mlbdebut"],
  salary: ["salary", "salaryk", "aav", "pay"],
  contractYears: ["years", "contractyears", "yearsleft", "contractlength"],
  contractExpiresAfter: ["expires", "contractexpires", "expiresafter", "freeagentafter", "fa", "contractend"],
  contractNotes: ["contractnotes", "contractnote"],
  careerGames: ["careerg", "careergames", "careergp"],
  careerHits: ["careerhits", "careerh"],
  careerHomeRuns: ["careerhr", "careerhomeruns"],
  careerRbi: ["careerrbi"],
  careerStolenBases: ["careersb", "careerstolenbases"],
  careerWins: ["careerw", "careerwins"],
  careerSaves: ["careersv", "careersaves"],
  careerStrikeoutsPitched: ["careerk", "careerso", "careerstrikeouts", "careerks"],
  notes: ["notes", "note", "comments"],
};

const LOOKUP = new Map<string, Field>();
for (const [field, names] of Object.entries(ALIASES) as Array<[Field, string[]]>) for (const n of names) LOOKUP.set(n, field);

function norm(header: string): string {
  return header.toLowerCase().replace(/[^a-z0-9]/g, "");
}

const POSITION_ALIASES: Record<string, Position> = { P: "SP", SP: "SP", RP: "RP", CP: "RP", CL: "RP", RHP: "SP", LHP: "SP", INF: "IF", UTIL: "UT", UTL: "UT" };

function parsePosition(v: string): { position?: Position; closer?: boolean } {
  const up = v.trim().toUpperCase();
  if (!up) return {};
  if (up in POSITIONS) return { position: up as Position };
  if (up in POSITION_ALIASES) return { position: POSITION_ALIASES[up], closer: up === "CP" || up === "CL" };
  const byLabel = keysOf(POSITIONS).find((k) => POSITIONS[k].toLowerCase() === v.trim().toLowerCase());
  return byLabel ? { position: byLabel } : {};
}

function matchLabel<T extends string>(map: Record<T, string>, v: string): T | undefined {
  const s = v.trim();
  if (!s) return undefined;
  const key = s.toUpperCase().replace(/[\s-]+/g, "_");
  if (key in map) return key as T;
  const lower = s.toLowerCase();
  return keysOf(map).find((k) => map[k].toLowerCase() === lower || map[k].toLowerCase().startsWith(lower));
}

function parseHand(v: string, allowSwitch: boolean): string | undefined {
  const s = v.trim().toUpperCase();
  if (!s) return undefined;
  if (s.startsWith("R")) return "R";
  if (s.startsWith("L")) return "L";
  if (allowSwitch && (s.startsWith("S") || s === "B" || s === "BOTH")) return "S";
  return "?";
}

function parseIntLoose(v: string): number | null | "bad" {
  const s = v.trim().replace(/,/g, "");
  if (!s) return null;
  if (!/^-?\d+(\.\d+)?$/.test(s)) return "bad";
  return Math.round(Number(s));
}

/** Salary in thousands of dollars per year: "$12.5M", "12500000", "12500" (already thousands). */
export function parseSalary(v: string): number | null | "bad" {
  const s = v.trim().toLowerCase().replace(/[$,\s]/g, "");
  if (!s) return null;
  const m = s.match(/^(\d+(?:\.\d+)?)(m|mm|k)?$/);
  if (!m) return "bad";
  const n = Number(m[1]);
  if (m[2] === "m" || m[2] === "mm") return Math.round(n * 1000);
  if (m[2] === "k") return Math.round(n);
  return n >= 100_000 ? Math.round(n / 1000) : Math.round(n);
}

function parseBool(v: string): boolean | undefined {
  const s = v.trim().toLowerCase();
  if (!s) return undefined;
  if (["y", "yes", "true", "1", "x"].includes(s)) return true;
  if (["n", "no", "false", "0"].includes(s)) return false;
  return undefined;
}

export interface CsvRowError {
  line: number;
  message: string;
}

export interface RosterCsvResult {
  players: PlayerData[];
  /** Source line of each player, for messages. */
  lines: number[];
  errors: CsvRowError[];
  warnings: string[];
  /** Columns that were recognized (header -> field) and ignored. */
  recognized: Array<{ header: string; field: string }>;
  ignored: string[];
}

export function parseRosterCsv(text: string): RosterCsvResult {
  const result: RosterCsvResult = { players: [], lines: [], errors: [], warnings: [], recognized: [], ignored: [] };
  const rows = parseCsv(text);
  if (rows.length === 0) {
    result.errors.push({ line: 1, message: "The file is empty." });
    return result;
  }
  const header = rows[0];
  const fields: Array<Field | null> = header.map((h) => {
    if (h.trim() === "#") return "jerseyNumber";
    return LOOKUP.get(norm(h)) ?? null;
  });
  header.forEach((h, i) => {
    const f = fields[i];
    if (f) result.recognized.push({ header: h.trim(), field: f });
    else if (h.trim()) result.ignored.push(h.trim());
  });
  const has = (f: Field) => fields.includes(f);
  if (!has("name") && !(has("firstName") && has("lastName"))) {
    result.errors.push({ line: 1, message: "Add a Name column, or First Name and Last Name columns." });
    return result;
  }
  if (!has("position")) {
    result.errors.push({ line: 1, message: "Add a Position column (SP, RP, C, 1B, 2B, 3B, SS, LF, CF, RF, DH...)." });
    return result;
  }

  rows.slice(1).forEach((row, idx) => {
    const line = idx + 2;
    const get = (f: Field): string => {
      const i = fields.indexOf(f);
      return i >= 0 ? (row[i] ?? "").trim() : "";
    };
    const problems: string[] = [];
    let firstName = get("firstName");
    let lastName = get("lastName");
    if ((!firstName || !lastName) && get("name")) {
      const full = get("name");
      if (full.includes(",")) {
        const [last, first] = full.split(",").map((s) => s.trim());
        lastName ||= last;
        firstName ||= first;
      } else {
        const parts = full.split(/\s+/);
        firstName ||= parts.slice(0, -1).join(" ") || parts[0];
        lastName ||= parts.length > 1 ? parts[parts.length - 1] : "";
      }
    }
    if (!firstName || !lastName) problems.push("needs a first and a last name");
    const pos = parsePosition(get("position"));
    if (!pos.position) problems.push(get("position") ? `unknown position "${get("position")}"` : "needs a position");

    const nums: Partial<Record<Field, number | null>> = {};
    for (const f of ["jerseyNumber", "age", "overall", "leadership", "debutYear", "contractYears", "contractExpiresAfter", "careerGames", "careerHits", "careerHomeRuns", "careerRbi", "careerStolenBases", "careerWins", "careerSaves", "careerStrikeoutsPitched"] as Field[]) {
      const v = parseIntLoose(get(f).replace(/^#/, ""));
      if (v === "bad") problems.push(`${f} "${get(f)}" isn't a number`);
      else nums[f] = v;
    }
    const salary = parseSalary(get("salary"));
    if (salary === "bad") problems.push(`salary "${get("salary")}" isn't an amount`);

    const bats = parseHand(get("bats"), true);
    const throws = parseHand(get("throws"), false);
    if (bats === "?") problems.push(`bats "${get("bats")}" should be R, L or S`);
    if (throws === "?") problems.push(`throws "${get("throws")}" should be R or L`);

    let role = matchLabel<Role>(ROLES, get("role"));
    if (get("role") && !role) problems.push(`unknown role "${get("role")}"`);
    if (!role && pos.position) role = pos.closer ? "CLOSER" : pos.position === "SP" ? "ROTATION" : pos.position === "RP" ? "MIDDLE_RELIEF" : "STARTER";
    const personality = matchLabel(PERSONALITIES, get("personality"));
    if (get("personality") && !personality) problems.push(`unknown personality "${get("personality")}"`);
    const statusRaw = get("rosterStatus").toUpperCase();
    let rosterStatus: "ACTIVE" | "MINORS" = "ACTIVE";
    if (statusRaw) {
      if (["MINORS", "MINOR", "AAA", "AA", "A", "MILB", "MINOR LEAGUES"].includes(statusRaw)) rosterStatus = "MINORS";
      else if (!["ACTIVE", "MLB", "MAJORS", "ACTIVE ROSTER", "40-MAN", "26-MAN"].includes(statusRaw)) problems.push(`status "${get("rosterStatus")}" should be Active or Minors (record injuries with the injury report)`);
    }
    if (problems.length) {
      result.errors.push({ line, message: problems.join("; ") });
      return;
    }
    const candidate = {
      firstName,
      lastName,
      nickname: get("nickname") || null,
      jerseyNumber: nums.jerseyNumber ?? null,
      position: pos.position!,
      secondaryPositions: get("secondaryPositions") || null,
      bats: (bats as keyof typeof BATS) ?? "R",
      throws: (throws as keyof typeof THROWS) ?? "R",
      age: nums.age ?? null,
      overall: nums.overall ?? null,
      potential: get("potential") || null,
      role: role!,
      rosterStatus,
      personality: personality ?? "QUIET_PRO",
      leadership: nums.leadership ?? 50,
      background: get("background") || null,
      isRookie: parseBool(get("isRookie")) ?? false,
      isProspect: parseBool(get("isProspect")) ?? false,
      debutYear: nums.debutYear ?? null,
      salary: salary === "bad" ? null : salary,
      contractYears: nums.contractYears ?? null,
      contractExpiresAfter: nums.contractExpiresAfter ?? null,
      contractNotes: get("contractNotes") || null,
      notes: get("notes") || null,
      careerBaselineYear: null,
      careerGames: nums.careerGames ?? null,
      careerHits: nums.careerHits ?? null,
      careerHomeRuns: nums.careerHomeRuns ?? null,
      careerRbi: nums.careerRbi ?? null,
      careerStolenBases: nums.careerStolenBases ?? null,
      careerWins: nums.careerWins ?? null,
      careerSaves: nums.careerSaves ?? null,
      careerStrikeoutsPitched: nums.careerStrikeoutsPitched ?? null,
    };
    const parsed = PlayerInputSchema.safeParse(candidate);
    if (!parsed.success) {
      result.errors.push({ line, message: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") });
      return;
    }
    result.players.push(parsed.data);
    result.lines.push(line);
  });

  // Duplicates inside the file.
  const seen = new Map<string, number>();
  const jerseys = new Map<number, number>();
  result.players.forEach((p, i) => {
    const key = `${p.firstName} ${p.lastName}`.toLowerCase();
    if (seen.has(key)) result.warnings.push(`Line ${result.lines[i]}: ${p.firstName} ${p.lastName} also appears on line ${seen.get(key)}.`);
    else seen.set(key, result.lines[i]);
    if (p.jerseyNumber != null) {
      if (jerseys.has(p.jerseyNumber)) result.warnings.push(`Line ${result.lines[i]}: number ${p.jerseyNumber} is also used on line ${jerseys.get(p.jerseyNumber)}.`);
      else jerseys.set(p.jerseyNumber, result.lines[i]);
    }
  });
  return result;
}

/** A ready-to-fill template with every recognized column and two example rows. */
export function rosterCsvTemplate(): string {
  return toCsv([
    ["First Name", "Last Name", "Number", "Position", "Bats", "Throws", "Age", "Overall", "Role", "Status", "Personality", "Rookie", "Prospect", "Salary", "Contract Years", "Expires After", "Career HR", "Career Hits", "Career K", "Career W", "Career SV", "Background"],
    ["Alex", "Example", "27", "SS", "R", "R", "26", "82", "Everyday starter", "Active", "Team leader", "no", "no", "$12.5M", "4", "2029", "88", "610", "", "", "", "Drafted in the first round."],
    ["Sam", "Sample", "48", "CP", "L", "L", "29", "79", "", "Active", "Emotional competitor", "no", "no", "6000", "2", "2027", "", "", "410", "21", "96", ""],
  ]);
}
