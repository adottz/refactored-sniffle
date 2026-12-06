/**
 * Postseason events from logged postseason games: each game (with elimination
 * and clinching context), series results, the championship, elimination.
 */
import { POSTSEASON_DEFAULT_LENGTH, POSTSEASON_ROUNDS, type PostseasonRound } from "@/lib/domain/enums";
import { computeSeries, computeTeamRecord } from "@/lib/stats/team";
import { isWin, postseason, regularSeason, sortGames } from "@/lib/stats/types";
import { finalScore, teamLabel, type DetectedEvent, type DetectionInput } from "./types";

const ROUND_SIG: Record<PostseasonRound, number> = { WILD_CARD: 55, DIVISION_SERIES: 62, LCS: 72, WORLD_SERIES: 85 };

export function detectPostseasonEvents(input: DetectionInput): DetectedEvent[] {
  const events: DetectedEvent[] = [];
  const all = sortGames(input.games);
  const post = postseason(all);
  if (!post.length) return events;
  const season = input.seasonId;
  const userTeam = teamLabel(input, input.userTeamId);
  const regRecord = computeTeamRecord(regularSeason(all), input.prior);
  const bigRegularSeason = regRecord.gamesPlayed >= 40 && (regRecord.pct >= 0.6 || regRecord.wins >= 100);

  const first = post[0];
  events.push({
    type: "POSTSEASON_APPEARANCE",
    dedupeKey: `postseason:${season}`,
    date: first.date,
    gameId: first.id,
    significance: 60,
    dataBasis: "DERIVED",
    facts: { firstGameId: first.id, wins: regRecord.wins, losses: regRecord.losses },
    display: { team: userTeam, record: `${regRecord.wins}-${regRecord.losses}`, round: first.postseasonRound },
    playerIds: [],
    teamIds: [input.userTeamId],
  });

  for (const s of computeSeries(post)) {
    const round = (s.postseasonRound ?? "WORLD_SERIES") as PostseasonRound;
    const roundLabel = POSTSEASON_ROUNDS[round] ?? "Postseason";
    const length = s.scheduledLength ?? POSTSEASON_DEFAULT_LENGTH[round] ?? 7;
    const needed = Math.floor(length / 2) + 1;
    const opp = teamLabel(input, s.opponentId);
    let w = 0;
    let l = 0;
    let maxDeficit = 0;
    const games = s.gameIds.map((id) => post.find((g) => g.id === id)!).filter(Boolean);
    games.forEach((g, idx) => {
      const facingElimination = l === needed - 1;
      const clinchChance = w === needed - 1;
      const win = isWin(g);
      if (win) w++;
      else l++;
      maxDeficit = Math.max(maxDeficit, l - w);
      events.push({
        type: win ? "POSTSEASON_WIN" : "POSTSEASON_LOSS",
        dedupeKey: `pgame:${g.id}`,
        date: g.date,
        gameId: g.id,
        significance: Math.min(95, 42 + (facingElimination || clinchChance ? 15 : 0) + (round === "WORLD_SERIES" ? 10 : 0)),
        dataBasis: "VERIFIED",
        facts: {
          gameId: g.id,
          round,
          seriesKey: s.key,
          gameNumber: idx + 1,
          winsAfter: w,
          lossesAfter: l,
          facingElimination,
          clinchChance,
          runsFor: g.runsFor,
          runsAgainst: g.runsAgainst,
        },
        display: {
          team: userTeam,
          opponent: opp,
          roundLabel,
          gameNumber: idx + 1,
          seriesRecord: `${w}-${l}`,
          score: finalScore(g).text,
          isHome: g.isHome,
          facingElimination,
          clinchChance,
          length,
        },
        playerIds: g.playerOfGameId ? [g.playerOfGameId] : [],
        teamIds: [input.userTeamId, s.opponentId],
      });
    });
    if (!s.complete) continue;
    const last = games[games.length - 1];
    const won = w >= needed;
    const facts = { seriesKey: s.key, round, wins: w, losses: l, opponentId: s.opponentId, cameBackFrom: maxDeficit, gameIds: s.gameIds };
    const display = { team: userTeam, opponent: opp, roundLabel, seriesRecord: `${w}-${l}`, cameBackFrom: maxDeficit, length };
    if (won && round === "WORLD_SERIES") {
      events.push({
        type: "CHAMPIONSHIP",
        dedupeKey: `champion:${season}`,
        date: last.date,
        gameId: last.id,
        significance: 100,
        dataBasis: "DERIVED",
        facts: { ...facts, regWins: regRecord.wins, regLosses: regRecord.losses },
        display: { ...display, record: `${regRecord.wins}-${regRecord.losses}` },
        playerIds: last.playerOfGameId ? [last.playerOfGameId] : [],
        teamIds: [input.userTeamId, s.opponentId],
      });
    } else if (won) {
      events.push({
        type: "POSTSEASON_SERIES_WON",
        dedupeKey: `pseries:${s.key}`,
        date: last.date,
        gameId: last.id,
        significance: ROUND_SIG[round] + (maxDeficit >= 2 ? 10 : 0),
        dataBasis: "DERIVED",
        facts,
        display,
        playerIds: [],
        teamIds: [input.userTeamId, s.opponentId],
      });
    } else {
      events.push({
        type: "ELIMINATED",
        dedupeKey: `pseries:${s.key}`,
        date: last.date,
        gameId: last.id,
        significance: Math.min(95, ROUND_SIG[round] + 10 + (bigRegularSeason ? 10 : 0)),
        dataBasis: "DERIVED",
        facts: { ...facts, bigRegularSeason, regWins: regRecord.wins, regLosses: regRecord.losses },
        display: { ...display, bigRegularSeason, record: `${regRecord.wins}-${regRecord.losses}` },
        playerIds: [],
        teamIds: [input.userTeamId, s.opponentId],
      });
    }
  }
  return events;
}
