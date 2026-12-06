/**
 * Standings events: taking or losing the division lead, clinching, and being
 * eliminated from the division race. They only fire when standings for every
 * team in the division are known on the date (entered, imported, built from
 * entered results, or simulated); each event's data basis says which.
 */
import { regularSeason, sortGames } from "@/lib/stats/types";
import { basisForStandings, divisionRank } from "./series";
import { teamLabel, type DetectedEvent, type DetectionInput, type StandingRow } from "./types";

function weakestSource(rows: StandingRow[]): string {
  // SIMULATED < CALCULATED < others: the claim is only as solid as its weakest input.
  if (rows.some((r) => r.source === "SIMULATED")) return "SIMULATED";
  if (rows.every((r) => r.source === "CALCULATED")) return "CALCULATED";
  return rows.find((r) => r.source !== "CALCULATED")?.source ?? "ENTERED";
}

export function detectStandingsEvents(input: DetectionInput): DetectedEvent[] {
  const events: DetectedEvent[] = [];
  if (!input.standingsAsOf) return events;
  const me = input.teams.get(input.userTeamId);
  if (!me) return events;
  const divisionKey = (id: string) => {
    const t = input.teams.get(id);
    return t ? `${t.league}-${t.division}` : undefined;
  };
  const myDivision = divisionKey(input.userTeamId)!;
  const peers = Array.from(input.teams.values()).filter((t) => divisionKey(t.id) === myDivision);
  if (peers.length < 2) return events;

  const reg = sortGames(regularSeason(input.games));
  const dates = Array.from(new Set(reg.map((g) => g.date)));
  const season = input.seasonId;
  const userTeam = teamLabel(input, input.userTeamId);
  let leading: boolean | null = null;
  let clinched = false;
  let eliminated = false;

  for (const date of dates) {
    const rows = input.standingsAsOf(date);
    if (!rows) continue;
    const divRows = rows.filter((r) => divisionKey(r.teamId) === myDivision);
    if (divRows.length !== peers.length) continue;
    const mine = divRows.find((r) => r.teamId === input.userTeamId);
    if (!mine || mine.wins + mine.losses < 10) continue;
    const rank = divisionRank(divRows, input.userTeamId, divisionKey);
    if (rank == null) continue;
    const others = divRows.filter((r) => r.teamId !== input.userTeamId);
    const leader = divRows.slice().sort((a, b) => b.pct - a.pct)[0];
    const runnerUp = others.slice().sort((a, b) => b.pct - a.pct)[0];
    const source = weakestSource(divRows);
    const basis = basisForStandings(source);
    const gameOnDate = reg.filter((g) => g.date === date).pop()!;
    const gb = (a: StandingRow, b: StandingRow) => (a.wins - b.wins + (b.losses - a.losses)) / 2;
    const nowLeading = rank === 1;
    const common = {
      date,
      gameId: gameOnDate.id,
      dataBasis: basis,
      playerIds: [] as string[],
      teamIds: [input.userTeamId, ...(nowLeading ? [runnerUp.teamId] : [leader.teamId])],
    };

    if (leading !== null && nowLeading !== leading) {
      events.push({
        ...common,
        type: nowLeading ? "DIVISION_LEAD_TAKEN" : "DIVISION_LEAD_LOST",
        dedupeKey: `divlead:${season}:${date}:${nowLeading ? "took" : "lost"}`,
        significance: mine.wins + mine.losses >= input.seasonLength * 0.6 ? 60 : 42,
        facts: {
          wins: mine.wins,
          losses: mine.losses,
          otherTeamId: nowLeading ? runnerUp.teamId : leader.teamId,
          otherWins: nowLeading ? runnerUp.wins : leader.wins,
          otherLosses: nowLeading ? runnerUp.losses : leader.losses,
          source,
        },
        display: {
          team: userTeam,
          other: teamLabel(input, nowLeading ? runnerUp.teamId : leader.teamId),
          record: `${mine.wins}-${mine.losses}`,
          gamesAhead: nowLeading ? gb(mine, runnerUp) : -gb(leader, mine),
          source,
        },
      });
    }
    leading = nowLeading;

    // Clinch / elimination: every rival's best possible finish vs ours.
    const remaining = (r: StandingRow) => Math.max(0, input.seasonLength - (r.wins + r.losses));
    if (!clinched && others.every((r) => r.wins + remaining(r) < mine.wins)) {
      clinched = true;
      events.push({
        ...common,
        type: "DIVISION_CLINCHED",
        dedupeKey: `divclinch:${season}`,
        significance: 85,
        facts: { wins: mine.wins, losses: mine.losses, source },
        display: { team: userTeam, record: `${mine.wins}-${mine.losses}`, source },
      });
    }
    if (!eliminated && others.some((r) => r.wins > mine.wins + remaining(mine))) {
      eliminated = true;
      events.push({
        ...common,
        type: "DIVISION_ELIMINATED",
        dedupeKey: `divelim:${season}`,
        significance: 45,
        facts: { wins: mine.wins, losses: mine.losses, leaderId: leader.teamId, source },
        display: { team: userTeam, record: `${mine.wins}-${mine.losses}`, leader: teamLabel(input, leader.teamId), source },
      });
    }
  }
  return events;
}
