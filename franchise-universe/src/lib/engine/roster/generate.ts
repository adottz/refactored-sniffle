/**
 * A fictional starter roster for users who don't want to type one in. Every
 * player is clearly marked as a generated placeholder, and none has career
 * history (so no milestone stories are ever based on invented totals).
 */
import type { Personality, Position, Role } from "@/lib/domain/enums";
import type { PlayerData } from "@/lib/domain/inputs";
import { createRng } from "@/lib/util/rng";
import { personName } from "../names";

interface Slot {
  position: Position;
  role: Role;
  status?: "ACTIVE" | "MINORS";
  prospect?: boolean;
}

const SLOTS: Slot[] = [
  { position: "SP", role: "ACE" },
  { position: "SP", role: "ROTATION" },
  { position: "SP", role: "ROTATION" },
  { position: "SP", role: "ROTATION" },
  { position: "SP", role: "ROTATION" },
  { position: "RP", role: "CLOSER" },
  { position: "RP", role: "SETUP" },
  { position: "RP", role: "SETUP" },
  { position: "RP", role: "MIDDLE_RELIEF" },
  { position: "RP", role: "MIDDLE_RELIEF" },
  { position: "RP", role: "MIDDLE_RELIEF" },
  { position: "RP", role: "MIDDLE_RELIEF" },
  { position: "RP", role: "LONG_RELIEF" },
  { position: "C", role: "STARTER" },
  { position: "1B", role: "STARTER" },
  { position: "2B", role: "STARTER" },
  { position: "3B", role: "STARTER" },
  { position: "SS", role: "STARTER" },
  { position: "LF", role: "STARTER" },
  { position: "CF", role: "STARTER" },
  { position: "RF", role: "STARTER" },
  { position: "DH", role: "STARTER" },
  { position: "C", role: "BENCH" },
  { position: "IF", role: "BENCH" },
  { position: "OF", role: "PLATOON" },
  { position: "UT", role: "BENCH" },
  { position: "SS", role: "PROSPECT", status: "MINORS", prospect: true },
  { position: "SP", role: "PROSPECT", status: "MINORS", prospect: true },
];

const PERSONALITY_POOL: Personality[] = [
  "TEAM_LEADER",
  "QUIET_PRO",
  "QUIET_PRO",
  "QUIET_PRO",
  "COMPETITIVE_STAR",
  "VETERAN_MENTOR",
  "YOUNG_AMBITIOUS",
  "YOUNG_AMBITIOUS",
  "EGO_STAR",
  "MEDIA_DARLING",
  "RESERVED",
  "RESERVED",
  "EMOTIONAL",
  "CLUBHOUSE_CLOWN",
];

export function generateRoster(seed: string, seasonYear: number): PlayerData[] {
  const rng = createRng(seed, "generated-roster");
  const used = new Set<string>();
  const surnames = new Set<string>();
  const numbers = rng.shuffle(Array.from({ length: 99 }, (_, i) => i + 1));
  let leader = false;
  return SLOTS.map((slot, i) => {
    const n = personName(rng, used, surnames);
    const pitcher = slot.position === "SP" || slot.position === "RP";
    const prospect = Boolean(slot.prospect);
    const age = prospect ? rng.int(19, 22) : slot.role === "STARTER" || slot.role === "ACE" ? rng.int(24, 34) : rng.int(23, 36);
    const rookie = !prospect && age <= 24 && rng.chance(0.5);
    const big = slot.role === "ACE" || slot.role === "CLOSER" || (slot.role === "STARTER" && rng.chance(0.3));
    const overall = prospect ? rng.int(55, 66) : big ? rng.int(78, 90) : slot.role === "STARTER" || slot.role === "ROTATION" || slot.role === "SETUP" ? rng.int(68, 80) : rng.int(60, 72);
    let personality = rng.pick(PERSONALITY_POOL);
    if (personality === "TEAM_LEADER") {
      if (leader) personality = "QUIET_PRO";
      leader = true;
    }
    if (personality === "VETERAN_MENTOR" && age < 30) personality = "QUIET_PRO";
    if (personality === "YOUNG_AMBITIOUS" && age > 27) personality = "COMPETITIVE_STAR";
    return {
      firstName: n.first,
      lastName: n.last,
      nickname: null,
      jerseyNumber: numbers[i],
      position: slot.position,
      secondaryPositions: null,
      bats: pitcher ? "R" : rng.pick(["R", "R", "L", "S"] as const),
      throws: rng.chance(pitcher ? 0.3 : 0.15) ? "L" : "R",
      age,
      overall,
      potential: prospect ? rng.pick(["A", "B", "B"]) : null,
      role: slot.role,
      rosterStatus: slot.status ?? "ACTIVE",
      personality,
      leadership: personality === "TEAM_LEADER" ? rng.int(75, 92) : personality === "VETERAN_MENTOR" ? rng.int(65, 85) : rng.int(30, 65),
      background: null,
      isRookie: rookie,
      isProspect: prospect,
      debutYear: rookie ? seasonYear : null,
      salary: null,
      contractYears: null,
      contractExpiresAfter: null,
      contractNotes: null,
      notes: "Fictional placeholder generated at setup. Rename or replace anytime.",
      careerBaselineYear: null,
      careerGames: null,
      careerHits: null,
      careerHomeRuns: null,
      careerRbi: null,
      careerStolenBases: null,
      careerWins: null,
      careerSaves: null,
      careerStrikeoutsPitched: null,
    };
  });
}
