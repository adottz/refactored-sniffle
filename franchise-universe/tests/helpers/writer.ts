import { generateMedia } from "@/lib/engine/media/outlets";
import type { DetectionInput } from "@/lib/engine/events/types";
import type { ArcRecord } from "@/lib/engine/storylines";
import type { WriterWorld } from "@/lib/engine/writer/types";
import { regularSeason, sortGames, isWin } from "@/lib/stats/types";

/** A writer world over a detection input, with the generated media universe. */
export function writerWorld(input: DetectionInput, arcs: ArcRecord[] = [], eventArcs = new Map<string, string[]>(), overrides: Partial<WriterWorld> = {}): WriterWorld {
  const media = generateMedia("seed-1", { city: "Boston", name: "Red Sox" });
  const outlets = media.outlets.map((o) => ({ id: `o-${o.key}`, key: o.key, name: o.name, scope: o.scope, focus: o.focus, credibility: o.credibility }));
  const journalists = media.journalists.map((j, i) => ({ id: `j${i}`, outletId: `o-${j.outletKey}`, name: j.name, role: j.role, personality: j.personality, voice: j.voice, stance: j.baseStance }));
  const recordAfter = new Map<string, { wins: number; losses: number; streak: number }>();
  let wins = input.prior.wins;
  let losses = input.prior.losses;
  let streak = input.prior.streak;
  for (const g of regularSeason(sortGames(input.games))) {
    const won = isWin(g);
    if (won) wins++;
    else losses++;
    streak = won ? (streak > 0 ? streak + 1 : 1) : streak < 0 ? streak - 1 : -1;
    recordAfter.set(g.id, { wins, losses, streak });
  }
  return {
    seed: "seed-1",
    managerName: "Sam Ortiz",
    managerPersonality: "PLAYERS_MANAGER",
    designation: input.designation,
    team: { id: "BOS", name: "Boston Red Sox", short: "Red Sox", abbr: "BOS", city: "Boston" },
    userTeam: input.teams.get("BOS")!,
    seasonYear: input.seasonYear,
    seasonLength: input.seasonLength,
    statTracking: input.settings.statTracking,
    players: input.players,
    teams: input.teams,
    games: new Map(input.games.map((g) => [g.id, g])),
    recordAfter,
    outlets,
    journalists,
    arcs: new Map(arcs.map((a) => [a.arcKey, a])),
    eventArcs,
    statements: [],
    recentTemplateKeys: [],
    recentAuthors: [],
    mediaIntensity: 60,
    standingsAsOf: input.standingsAsOf,
    ...overrides,
  };
}
