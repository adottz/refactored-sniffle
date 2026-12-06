/**
 * Series-level events (regular season): sweeps, rivalry series, series against
 * the league's best or worst clubs, and long homestands or road trips.
 * Postseason series are handled in postseason.ts.
 */
import { computeSeries, recordTimeline } from "@/lib/stats/team";
import { isWin, regularSeason, sortGames, type GameRecord } from "@/lib/stats/types";
import { addDays } from "@/lib/util/dates";
import { formatPct } from "@/lib/util/format";
import { teamLabel, type DetectedEvent, type DetectionInput, type StandingRow } from "./types";

/** Minimum rivalry intensity (0-100) for a series to count as a rivalry series. */
export const RIVALRY_SERIES_MIN = 45;

/** Map a standings source to the data basis of claims built on it. */
export function basisForStandings(source: string): "VERIFIED" | "DERIVED" | "SIMULATED" {
  if (source === "SIMULATED") return "SIMULATED";
  if (source === "CALCULATED") return "DERIVED";
  return "VERIFIED";
}

export function detectSeriesEvents(input: DetectionInput): DetectedEvent[] {
  const events: DetectedEvent[] = [];
  const season = input.seasonId;
  const reg = sortGames(regularSeason(input.games));
  const records = recordTimeline(reg, input.prior);
  const indexById = new Map(reg.map((g, i) => [g.id, i]));
  const userTeam = teamLabel(input, input.userTeamId);

  for (const s of computeSeries(reg)) {
    if (!s.complete) continue;
    const lastIdx = indexById.get(s.gameIds[s.gameIds.length - 1]) ?? -1;
    const lastGame = reg[lastIdx];
    if (!lastGame) continue;
    const opp = teamLabel(input, s.opponentId);
    const rivalry = input.teams.get(s.opponentId)?.rivalryIntensity ?? 0;
    const isRival = rivalry >= RIVALRY_SERIES_MIN;
    const games = s.gameIds.length;
    const seriesGames = s.gameIds.map((id) => reg[indexById.get(id) ?? -1]).filter(Boolean) as GameRecord[];
    const runsFor = seriesGames.reduce((a, g) => a + g.runsFor, 0);
    const runsAgainst = seriesGames.reduce((a, g) => a + g.runsAgainst, 0);
    const baseFacts = {
      seriesKey: s.key,
      opponentId: s.opponentId,
      gameIds: s.gameIds,
      wins: s.wins,
      losses: s.losses,
      isHome: s.isHome,
      runsFor,
      runsAgainst,
    };
    const display = {
      team: userTeam,
      opponent: opp,
      isHome: s.isHome,
      games,
      seriesRecord: `${s.wins}-${s.losses}`,
      record: `${records[lastIdx].wins}-${records[lastIdx].losses}`,
      rival: isRival,
      startDate: s.startDate,
      endDate: s.endDate,
    };

    if (s.result === "SWEEP_FOR" || s.result === "SWEEP_AGAINST") {
      const forUs = s.result === "SWEEP_FOR";
      let sig = games >= 4 ? 55 : games === 3 ? 45 : forUs ? 25 : 30;
      if (isRival) sig += 12;
      events.push({
        type: forUs ? "SWEEP" : "SWEPT",
        dedupeKey: `sweep:${s.key}`,
        date: lastGame.date,
        gameId: lastGame.id,
        significance: Math.min(90, sig),
        dataBasis: "DERIVED",
        facts: baseFacts,
        display,
        playerIds: [],
        teamIds: [input.userTeamId, s.opponentId],
      });
    } else if (isRival && games >= 2 && (s.result === "WON" || s.result === "LOST" || s.result === "SPLIT")) {
      // A lone game against a rival is a game, not a series.
      events.push({
        type: "RIVALRY_SERIES",
        dedupeKey: `rivalseries:${s.key}`,
        date: lastGame.date,
        gameId: lastGame.id,
        significance: Math.min(60, 20 + Math.round(rivalry / 3)),
        dataBasis: "DERIVED",
        facts: { ...baseFacts, result: s.result },
        display: { ...display, result: s.result },
        playerIds: [],
        teamIds: [input.userTeamId, s.opponentId],
      });
    }

    // Against the best or worst teams, when the standings are known before the series.
    if (input.standingsAsOf && games >= 2 && s.result !== "SPLIT") {
      const rows = input.standingsAsOf(addDays(s.startDate, -1));
      const oppRow = rows?.find((r) => r.teamId === s.opponentId);
      if (rows && oppRow && oppRow.wins + oppRow.losses >= 20) {
        const forUs = s.wins > s.losses;
        const strong = oppRow.pct >= 0.58;
        const weak = oppRow.pct <= 0.4;
        if ((strong && forUs) || (weak && !forUs) || (strong && !forUs && s.result === "SWEEP_AGAINST")) {
          const type = strong ? (forUs ? "SERIES_WIN_VS_CONTENDER" : "SWEPT_BY_CONTENDER") : "SERIES_LOSS_VS_WEAK";
          events.push({
            type,
            dedupeKey: `seriesvs:${s.key}`,
            date: lastGame.date,
            gameId: lastGame.id,
            significance: type === "SWEPT_BY_CONTENDER" ? 30 : 35,
            dataBasis: basisForStandings(oppRow.source),
            facts: { ...baseFacts, oppWins: oppRow.wins, oppLosses: oppRow.losses, standingsSource: oppRow.source },
            display: { ...display, oppRecord: `${oppRow.wins}-${oppRow.losses}`, oppPct: formatPct(oppRow.pct), standingsSource: oppRow.source },
            playerIds: [],
            teamIds: [input.userTeamId, s.opponentId],
          });
        }
      }
    }
  }

  // Homestands and road trips: a maximal run of games at home (or away), complete
  // once a game at the other venue follows it.
  let start = 0;
  for (let i = 1; i <= reg.length; i++) {
    if (i < reg.length && reg[i].isHome === reg[start].isHome) continue;
    const complete = i < reg.length;
    const trip = reg.slice(start, i);
    if (complete && trip.length >= 6) {
      const w = trip.filter(isWin).length;
      const l = trip.length - w;
      const p = w / trip.length;
      if (p >= 0.667 || p <= 0.333) {
        const last = trip[trip.length - 1];
        const lastIdx = i - 1;
        const home = trip[0].isHome;
        const good = p >= 0.667;
        events.push({
          type: home ? (good ? "HOMESTAND_SUCCESS" : "HOMESTAND_FLOP") : good ? "ROAD_TRIP_SUCCESS" : "ROAD_TRIP_FLOP",
          dedupeKey: `trip:${season}:${trip[0].id}`,
          date: last.date,
          gameId: last.id,
          significance: Math.min(55, 25 + Math.round(Math.abs(p - 0.5) * 40) + (trip.length >= 9 ? 8 : 0)),
          dataBasis: "DERIVED",
          facts: { firstGameId: trip[0].id, lastGameId: last.id, wins: w, losses: l, home },
          display: {
            team: userTeam,
            tripRecord: `${w}-${l}`,
            games: trip.length,
            record: `${records[lastIdx].wins}-${records[lastIdx].losses}`,
            opponents: Array.from(new Set(trip.map((g) => teamLabel(input, g.opponentId).short))),
            startDate: trip[0].date,
            endDate: last.date,
          },
          playerIds: [],
          teamIds: [input.userTeamId],
        });
      }
    }
    start = i;
  }

  return events;
}

/** Division rank (1 = first) of a team in a standings snapshot. */
export function divisionRank(rows: StandingRow[], teamId: string, divisionOf: (teamId: string) => string | undefined): number | null {
  const division = divisionOf(teamId);
  if (!division) return null;
  const peers = rows.filter((r) => divisionOf(r.teamId) === division);
  if (!peers.some((r) => r.teamId === teamId)) return null;
  // Standings order by winning percentage (games behind breaks ties).
  const sorted = peers.slice().sort((a, b) => b.pct - a.pct || b.wins - b.losses - (a.wins - a.losses));
  const me = sorted.find((r) => r.teamId === teamId)!;
  const leader = sorted[0];
  // A tie for first counts as first.
  if (Math.abs(leader.pct - me.pct) < 1e-9) return 1;
  return sorted.findIndex((r) => Math.abs(r.pct - me.pct) < 1e-9) + 1;
}
