/**
 * Standings resolution. A team's record on a date comes from the most reliable
 * source available, and every row says which one:
 *
 *  - your team: CALCULATED from your logged games (plus the entered starting record);
 *  - another team: the latest standings snapshot you entered or imported
 *    (ENTERED / IMPORTED), brought forward with results you entered after it
 *    and with your own games against that team (RESULTS);
 *  - if the simulated background league is on: brought forward with simulated
 *    games (SIMULATED), always labeled as such;
 *  - otherwise: no row. Nothing is ever made up for a team without data.
 */
import { isWin, type GameRecord, type PriorRecord } from "@/lib/stats/types";
import type { StandingRow } from "@/lib/engine/events/types";

export interface SnapshotRow {
  teamId: string;
  date: string;
  wins: number;
  losses: number;
  /** USER | IMPORT */
  source: string;
}

export interface LeagueResult {
  date: string;
  homeTeamId: string;
  awayTeamId: string;
  homeRuns: number;
  awayRuns: number;
  /** USER | IMPORT | SIMULATED */
  source: string;
}

export interface ResolverInput {
  userTeamId: string;
  teamIds: string[];
  prior: PriorRecord;
  userGames: GameRecord[];
  snapshots: SnapshotRow[];
  results: LeagueResult[];
  simulated: boolean;
}

export type StandingsResolver = (date: string) => StandingRow[] | null;

export function buildStandingsResolver(input: ResolverInput): StandingsResolver {
  const userRegular = input.userGames.filter((g) => g.gameType !== "POSTSEASON");
  const snapshotsByTeam = new Map<string, SnapshotRow[]>();
  for (const s of input.snapshots) {
    const list = snapshotsByTeam.get(s.teamId) ?? [];
    list.push(s);
    snapshotsByTeam.set(s.teamId, list);
  }
  for (const list of snapshotsByTeam.values()) list.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const resultsByTeam = new Map<string, LeagueResult[]>();
  for (const r of input.results) {
    for (const t of [r.homeTeamId, r.awayTeamId]) {
      const list = resultsByTeam.get(t) ?? [];
      list.push(r);
      resultsByTeam.set(t, list);
    }
  }
  const cache = new Map<string, StandingRow[] | null>();

  function userRow(date: string): StandingRow {
    let wins = input.prior.wins;
    let losses = input.prior.losses;
    for (const g of userRegular) {
      if (g.date > date) continue;
      if (isWin(g)) wins++;
      else losses++;
    }
    return { teamId: input.userTeamId, wins, losses, pct: pctOf(wins, losses), source: "CALCULATED" };
  }

  function teamRow(teamId: string, date: string): StandingRow | null {
    const snaps = (snapshotsByTeam.get(teamId) ?? []).filter((s) => s.date <= date);
    const snap = snaps[snaps.length - 1] ?? null;
    if (!snap && !input.simulated) return null;
    const from = snap?.date ?? "";
    let wins = snap?.wins ?? 0;
    let losses = snap?.losses ?? 0;
    let usedResults = false;
    let usedSim = false;
    for (const r of resultsByTeam.get(teamId) ?? []) {
      if (r.date <= from || r.date > date) continue;
      if (r.source === "SIMULATED" && !input.simulated) continue;
      const home = r.homeTeamId === teamId;
      const won = home ? r.homeRuns > r.awayRuns : r.awayRuns > r.homeRuns;
      if (won) wins++;
      else losses++;
      if (r.source === "SIMULATED") usedSim = true;
      else usedResults = true;
    }
    // Your own games against this team count for them too.
    for (const g of userRegular) {
      if (g.opponentId !== teamId || g.date <= from || g.date > date) continue;
      if (isWin(g)) losses++;
      else wins++;
      usedResults = true;
    }
    if (!snap && !usedSim && wins + losses === 0) {
      // Simulated league on, but nothing simulated yet for this team.
      return { teamId, wins: 0, losses: 0, pct: 0, source: "SIMULATED" };
    }
    let source: string;
    if (usedSim || !snap) source = "SIMULATED";
    else if (usedResults) source = "RESULTS";
    else source = snap.source === "IMPORT" ? "IMPORTED" : "ENTERED";
    return { teamId, wins, losses, pct: pctOf(wins, losses), source };
  }

  return (date: string) => {
    if (cache.has(date)) return cache.get(date)!;
    const rows: StandingRow[] = [userRow(date)];
    for (const t of input.teamIds) {
      if (t === input.userTeamId) continue;
      const row = teamRow(t, date);
      if (row) rows.push(row);
    }
    const out = rows.length > 1 ? rows : null;
    cache.set(date, out);
    return out;
  };
}

function pctOf(w: number, l: number): number {
  return w + l === 0 ? 0 : w / (w + l);
}

export const STANDINGS_SOURCE_LABEL: Record<string, string> = {
  CALCULATED: "Calculated from your games",
  ENTERED: "Entered by you",
  IMPORTED: "Imported",
  RESULTS: "Your entered standings plus results since",
  SIMULATED: "Simulated background league",
};
