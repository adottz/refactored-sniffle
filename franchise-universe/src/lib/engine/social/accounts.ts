/**
 * The universe's simulated social network: fan accounts with archetypes,
 * media accounts, players with a public persona and a team communications
 * account. Everything here is fiction inside the universe.
 */
import { createRng } from "@/lib/util/rng";
import { personName } from "../names";

export type Archetype = "DIEHARD" | "CASUAL" | "ANGRY" | "OPTIMIST" | "PESSIMIST" | "ANALYST" | "RIVAL" | "OVERREACTOR" | "HISTORIAN" | "JOURNALIST" | "PLAYER" | "TEAM";

export interface AccountSeed {
  handle: string;
  displayName: string;
  archetype: Archetype;
  bio: string;
  followers: number;
  verified: boolean;
  rivalTeamId?: string | null;
  avatarHue: number;
  reputation: number;
}

const compact = (s: string) => s.replace(/[^A-Za-z0-9]/g, "");

export function generateFanAccounts(seed: string, team: { name: string; abbr: string }, rivals: Array<{ id: string; name: string; abbr: string }>): AccountSeed[] {
  const rng = createRng(seed, "social-accounts");
  const T = compact(team.name);
  const used = new Set<string>();
  const year = () => rng.int(1967, 2012);
  const make = (archetype: Archetype, handle: string, bio: string, followers: [number, number], reputation: [number, number], rivalTeamId: string | null = null): AccountSeed => {
    let h = handle;
    let i = 2;
    while (used.has(h.toLowerCase())) h = `${handle}${i++}`;
    used.add(h.toLowerCase());
    const n = personName(rng);
    return {
      handle: h,
      displayName: archetype === "ANALYST" || archetype === "HISTORIAN" ? n.full : rng.chance(0.5) ? n.first : h,
      archetype,
      bio,
      followers: rng.int(followers[0], followers[1]),
      verified: false,
      rivalTeamId,
      avatarHue: rng.int(0, 359),
      reputation: rng.int(reputation[0], reputation[1]),
    };
  };
  const accounts: AccountSeed[] = [
    make("DIEHARD", `${T}Since${year()}`, `${team.name} fan through every era. Win or lose, I'm here.`, [800, 6000], [50, 70]),
    make("DIEHARD", `${team.abbr}Lifer`, `Section 112. Scorecard in pencil. ${team.name} until I die.`, [400, 3000], [45, 65]),
    make("CASUAL", `${rng.pick(["weekend", "sunday", "summer"])}${rng.pick(["dad", "fan", "ballgames"])}${rng.int(10, 99)}`, `Here for the hot dogs and the occasional ${team.name} win.`, [50, 600], [20, 40]),
    make("CASUAL", `${rng.pick(["coffee", "tacos", "garden"])}and${rng.pick(["baseball", "ballgames", "box_scores"])}`, "Baseball, food, and not much else.", [80, 900], [20, 40]),
    make("ANGRY", `Fire${compact(rng.pick(["TheBullpen", "Everyone", "TheHitting", "TheManager"]))}`, "Accountability. That's all I want.", [300, 4000], [20, 45]),
    make("OPTIMIST", `${T}Sunshine`, "Every season is our season. Believe.", [300, 2500], [35, 55]),
    make("OPTIMIST", `GlassHalf${T}`, `Positive vibes for the ${team.name} only.`, [200, 1800], [30, 50]),
    make("PESSIMIST", `${T}Doomer`, "Hope is a trap. I've seen how this ends.", [400, 3500], [35, 55]),
    make("ANALYST", `${rng.pick(["wRC", "BABIP", "FIP", "xwOBA"])}${rng.pick(["Enjoyer", "Truther", "Nerd", "Guy"])}`, `Spreadsheets about the ${team.name}. Small samples bother me.`, [1500, 12000], [60, 80]),
    make("ANALYST", `${T}ByTheNumbers`, "Context, regression, and run differential.", [900, 7000], [55, 75]),
    make("OVERREACTOR", `${T}${rng.pick(["Panic", "Hype", "Meltdown"])}Room`, "Every game is the most important game ever played.", [600, 5000], [15, 35]),
    make("OVERREACTOR", `${rng.pick(["HotTake", "Takes", "Loud"])}${team.abbr}`, "Strong opinions, loosely held, loudly typed.", [400, 4000], [15, 35]),
    make("HISTORIAN", `${T}Archives`, `Old box scores, older memories. The ${team.name}, then and now.`, [2000, 9000], [60, 85]),
  ];
  for (const r of rivals.slice(0, 2)) {
    accounts.push(make("RIVAL", `${compact(r.name)}FanForever`, `${r.name} fan. Here to remind ${team.name} fans of things.`, [500, 6000], [20, 40], r.id));
  }
  return accounts;
}

export function teamAccount(team: { city: string; name: string; abbr: string }): AccountSeed {
  return {
    handle: `${team.abbr}Comms`,
    displayName: `${team.city ? `${team.city} ` : ""}${team.name} Communications`,
    archetype: "TEAM",
    bio: `Team news and updates from the ${team.name}.`,
    followers: 250000,
    verified: true,
    avatarHue: 210,
    reputation: 80,
  };
}

export function journalistAccount(j: { name: string; outletName: string; role: string }, seed: string): AccountSeed {
  const rng = createRng(seed, "journalist-account", j.name);
  const [first, ...rest] = j.name.split(" ");
  return {
    handle: `${compact(first)}${compact(rest.join(""))}`.slice(0, 20),
    displayName: j.name,
    archetype: "JOURNALIST",
    bio: `${j.role} at ${j.outletName}. Views my own.`,
    followers: rng.int(8000, 90000),
    verified: true,
    avatarHue: rng.int(0, 359),
    reputation: rng.int(55, 85),
  };
}

export function playerAccount(p: { firstName: string; lastName: string; jerseyNumber: number | null; personality: string }, seed: string): AccountSeed {
  const rng = createRng(seed, "player-account", p.firstName, p.lastName);
  const handle = `${compact(p.firstName)}${compact(p.lastName)}${p.jerseyNumber != null ? p.jerseyNumber : ""}`.slice(0, 22);
  const bios: Record<string, string> = {
    MEDIA_DARLING: "Grateful every day. Family. Faith. Baseball.",
    EGO_STAR: "Built different.",
    CLUBHOUSE_CLOWN: "Professional baseball player, amateur comedian.",
    YOUNG_AMBITIOUS: "Chasing it. Every day.",
    TEAM_LEADER: "Team first.",
  };
  return {
    handle,
    displayName: `${p.firstName} ${p.lastName}`,
    archetype: "PLAYER",
    bio: bios[p.personality] ?? "Ballplayer.",
    followers: rng.int(20000, 400000),
    verified: true,
    avatarHue: rng.int(0, 359),
    reputation: rng.int(50, 80),
  };
}

/** Personalities that keep a public social account. */
export const SOCIAL_PERSONALITIES = new Set(["MEDIA_DARLING", "EGO_STAR", "CLUBHOUSE_CLOWN", "YOUNG_AMBITIOUS", "TEAM_LEADER"]);
