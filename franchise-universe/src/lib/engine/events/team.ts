/**
 * Team-level event detection from the season's logged games.
 */
import { DESIGNATION_EXPECTED_PCT, MOMENTS, type Moment } from "@/lib/domain/enums";
import { recordTimeline, streakStartIndex, streakTimeline } from "@/lib/stats/team";
import { isWin, margin, regularSeason, sortGames, type GameRecord } from "@/lib/stats/types";
import { formatPct } from "@/lib/util/format";
import {
  finalScore,
  hysteresisEpisodes,
  teamLabel,
  playerLabel,
  type DetectedEvent,
  type DetectionInput,
} from "./types";

const WIN_STREAK_SIG: Record<number, number> = { 3: 15, 4: 22, 5: 40, 6: 48, 7: 60, 8: 66, 9: 72, 10: 80, 12: 86, 15: 95 };
const LOSE_STREAK_SIG: Record<number, number> = { 3: 20, 4: 28, 5: 45, 6: 52, 7: 65, 8: 70, 9: 76, 10: 85, 12: 90 };

const MOMENT_SIG: Record<Moment, number> = {
  NO_HIT_BID_LATE: 35,
  BENCHES_CLEARED: 40,
  MANAGER_EJECTED: 35,
  RAIN_DELAY: 8,
  POSITION_PLAYER_PITCHED: 15,
  BULLPEN_GAME: 10,
  RIVALRY_HEAT: 30,
  SELLOUT_CROWD: 8,
};

function streakSig(table: Record<number, number>, n: number): number {
  let best = 10;
  for (const [k, v] of Object.entries(table)) if (n >= Number(k)) best = v;
  return Math.min(100, best + (n > 15 ? n - 15 : 0));
}

/** Checkpoint for "hot start"/"cold start": about 1/8 of the season. */
export function startCheckpoint(seasonLength: number): number {
  return Math.max(7, Math.round(seasonLength * 0.125));
}

function winMilestones(seasonLength: number): { wins: number[]; losses: number[] } {
  if (seasonLength >= 120) return { wins: [50, 75, 90, 100, 110], losses: [90, 100] };
  const f = (x: number) => Math.round(seasonLength * x);
  return { wins: [f(0.31), f(0.46), f(0.56), f(0.62)], losses: [f(0.56), f(0.62)] };
}

export function detectTeamEvents(input: DetectionInput): DetectedEvent[] {
  const events: DetectedEvent[] = [];
  const season = input.seasonId;
  const all = sortGames(input.games);
  const reg = regularSeason(all);
  const { prior, settings } = input;
  const timeline = streakTimeline(reg, prior.streak);
  const records = recordTimeline(reg, prior);
  const winTh = [...settings.winStreakThresholds].sort((a, b) => a - b);
  const loseTh = [...settings.loseStreakThresholds].sort((a, b) => a - b);
  const maxWin = winTh[winTh.length - 1] ?? 10;
  const maxLose = loseTh[loseTh.length - 1] ?? 10;
  const userTeam = teamLabel(input, input.userTeamId);

  const recordText = (i: number) => `${records[i].wins}-${records[i].losses}`;

  // ---------------- streaks ----------------
  reg.forEach((g, i) => {
    const s = timeline[i];
    const startIdx = streakStartIndex(timeline, i);
    const startKey = startIdx >= 0 ? reg[startIdx].id : "prior";
    const opp = teamLabel(input, g.opponentId);
    if (s > 0) {
      const hit = winTh.includes(s) || (s > maxWin && (s - maxWin) % 5 === 0);
      const recordValue = input.franchiseRecords.longestWinStreak;
      const isRecord = recordValue != null && s === recordValue + 1;
      if (hit || isRecord) {
        const streakGames = reg.slice(Math.max(0, startIdx), i + 1);
        const rf = streakGames.reduce((a, x) => a + x.runsFor, 0);
        const ra = streakGames.reduce((a, x) => a + x.runsAgainst, 0);
        events.push({
          type: "WIN_STREAK",
          dedupeKey: `ws:${season}:${startKey}:${s}`,
          date: g.date,
          gameId: g.id,
          significance: Math.max(streakSig(WIN_STREAK_SIG, s), isRecord ? 98 : 0),
          dataBasis: "DERIVED",
          facts: {
            length: s,
            startKey,
            wins: records[i].wins,
            losses: records[i].losses,
            loggedGamesInStreak: streakGames.length,
            runsFor: rf,
            runsAgainst: ra,
            franchiseRecord: isRecord,
            previousRecord: recordValue,
            gameId: g.id,
          },
          display: { team: userTeam, opponent: opp, record: recordText(i), score: finalScore(g).text, includesPrior: startIdx < 0 },
          playerIds: [],
          teamIds: [input.userTeamId, g.opponentId],
        });
      }
    } else if (s < 0) {
      const len = -s;
      const hit = loseTh.includes(len) || (len > maxLose && (len - maxLose) % 3 === 0);
      const recordValue = input.franchiseRecords.longestLosingStreak;
      const isRecord = recordValue != null && len === recordValue + 1;
      if (hit || isRecord) {
        const streakGames = reg.slice(Math.max(0, startIdx), i + 1);
        const rf = streakGames.reduce((a, x) => a + x.runsFor, 0);
        const ra = streakGames.reduce((a, x) => a + x.runsAgainst, 0);
        events.push({
          type: "LOSING_STREAK",
          dedupeKey: `ls:${season}:${startKey}:${len}`,
          date: g.date,
          gameId: g.id,
          significance: Math.max(streakSig(LOSE_STREAK_SIG, len), isRecord ? 95 : 0),
          dataBasis: "DERIVED",
          facts: {
            length: len,
            startKey,
            wins: records[i].wins,
            losses: records[i].losses,
            loggedGamesInStreak: streakGames.length,
            runsFor: rf,
            runsAgainst: ra,
            franchiseRecord: isRecord,
            previousRecord: recordValue,
            gameId: g.id,
          },
          display: { team: userTeam, opponent: opp, record: recordText(i), score: finalScore(g).text, includesPrior: startIdx < 0 },
          playerIds: [],
          teamIds: [input.userTeamId, g.opponentId],
        });
      }
    }

    // Streak ended: any streak long enough to have been reported.
    const prevStreak = i > 0 ? timeline[i - 1] : prior.streak;
    const minReported = prevStreak > 0 ? (winTh[0] ?? 3) : (loseTh[0] ?? 3);
    if (Math.sign(prevStreak) !== 0 && Math.sign(prevStreak) !== Math.sign(s) && Math.abs(prevStreak) >= minReported) {
      const prevStart = i > 0 ? streakStartIndex(timeline, i - 1) : -1;
      const prevKey = prevStart >= 0 ? reg[prevStart].id : "prior";
      const wasWin = prevStreak > 0;
      events.push({
        type: wasWin ? "WIN_STREAK_ENDED" : "LOSING_STREAK_ENDED",
        dedupeKey: `${wasWin ? "wse" : "lse"}:${season}:${prevKey}`,
        date: g.date,
        gameId: g.id,
        significance: Math.abs(prevStreak) >= 5 ? Math.min(75, 25 + Math.abs(prevStreak) * 4) : 12,
        dataBasis: "DERIVED",
        facts: { length: Math.abs(prevStreak), startKey: prevKey, endedGameId: g.id, wins: records[i].wins, losses: records[i].losses },
        display: { team: userTeam, opponent: opp, record: recordText(i), score: finalScore(g).text },
        playerIds: [],
        teamIds: [input.userTeamId, g.opponentId],
      });
    }
  });

  // ---------------- single-game moments (regular season and postseason) ----------------
  for (const g of all) {
    const opp = teamLabel(input, g.opponentId);
    const win = isWin(g);
    const post = g.gameType === "POSTSEASON";
    const boost = post ? 20 : 0;
    const base = {
      date: g.date,
      gameId: g.id,
      dataBasis: "VERIFIED" as const,
      teamIds: [input.userTeamId, g.opponentId],
    };
    const display = { team: userTeam, opponent: opp, score: finalScore(g).text, isHome: g.isHome, postseason: post, round: g.postseasonRound };
    const gameFacts = { gameId: g.id, runsFor: g.runsFor, runsAgainst: g.runsAgainst, isHome: g.isHome, innings: g.innings, postseason: post };

    if (margin(g) >= settings.blowoutMargin) {
      events.push({
        ...base,
        type: win ? "BLOWOUT_WIN" : "BLOWOUT_LOSS",
        dedupeKey: `blowout:${g.id}`,
        significance: Math.min(60, (win ? 22 : 28) + (margin(g) - settings.blowoutMargin) * 3) + boost,
        facts: { ...gameFacts, margin: margin(g) },
        display,
        playerIds: [],
      });
    }
    if (g.isWalkOff && win && g.isHome) {
      const hero = g.lines.find((l) => l.tags.includes("WALK_OFF_HIT"));
      events.push({
        ...base,
        type: "WALK_OFF_WIN",
        dedupeKey: `walkoff:${g.id}`,
        significance: 45 + boost,
        facts: { ...gameFacts, heroId: hero?.playerId ?? null },
        display: { ...display, hero: hero ? playerLabel(input, hero.playerId) : null },
        playerIds: hero ? [hero.playerId] : [],
      });
    } else if (g.isWalkOff && !win && !g.isHome) {
      events.push({
        ...base,
        type: "WALK_OFF_LOSS",
        dedupeKey: `walkoff:${g.id}`,
        significance: 38 + boost,
        facts: gameFacts,
        display,
        playerIds: [],
      });
    }
    if (win && g.comebackDeficit != null && g.comebackDeficit >= settings.comebackThreshold) {
      events.push({
        ...base,
        type: "COMEBACK_WIN",
        dedupeKey: `comeback:${g.id}`,
        significance: Math.min(80, 35 + (g.comebackDeficit - settings.comebackThreshold) * 8) + boost,
        facts: { ...gameFacts, deficit: g.comebackDeficit },
        display,
        playerIds: [],
      });
    }
    if (!win && g.blownLeadSize != null && g.blownLeadSize >= 3) {
      events.push({
        ...base,
        type: "BLOWN_LEAD_LOSS",
        dedupeKey: `blownlead:${g.id}`,
        significance: Math.min(70, 30 + (g.blownLeadSize - 3) * 7) + boost,
        facts: { ...gameFacts, lead: g.blownLeadSize },
        display,
        playerIds: [],
      });
    }
    if (g.blownSave) {
      events.push({
        ...base,
        type: "BLOWN_SAVE",
        dedupeKey: `blownsave:${g.id}`,
        significance: (win ? 18 : 30) + boost,
        facts: { ...gameFacts, pitcherId: g.blownSaveById },
        display: { ...display, pitcher: g.blownSaveById ? playerLabel(input, g.blownSaveById) : null },
        playerIds: g.blownSaveById ? [g.blownSaveById] : [],
      });
    }
    if (g.innings > 9) {
      events.push({
        ...base,
        type: win ? "EXTRA_INNINGS_WIN" : "EXTRA_INNINGS_LOSS",
        dedupeKey: `extras:${g.id}`,
        significance: (g.innings >= 13 ? 42 : 22) + boost,
        facts: gameFacts,
        display,
        playerIds: [],
      });
    }
    if (g.noHitter || g.perfectGame) {
      const starter = g.starterId ? playerLabel(input, g.starterId) : null;
      events.push({
        ...base,
        type: "NO_HITTER",
        dedupeKey: `nohitter:${g.id}`,
        significance: g.perfectGame ? 100 : 95,
        facts: { ...gameFacts, perfect: g.perfectGame, starterId: g.starterId },
        display: { ...display, starter },
        playerIds: g.starterId ? [g.starterId] : [],
      });
    } else if (g.runsAgainst === 0) {
      events.push({
        ...base,
        type: "SHUTOUT_WIN",
        dedupeKey: `shutout:${g.id}`,
        significance: 18 + boost,
        facts: { ...gameFacts, starterId: g.starterId },
        display: { ...display, starter: g.starterId ? playerLabel(input, g.starterId) : null },
        playerIds: g.starterId ? [g.starterId] : [],
      });
    }
    if (g.noHitterAgainst) {
      events.push({
        ...base,
        type: "NO_HITTER_AGAINST",
        dedupeKey: `nohitagainst:${g.id}`,
        significance: 70,
        facts: gameFacts,
        display,
        playerIds: [],
      });
    } else if (g.runsFor === 0) {
      events.push({
        ...base,
        type: "SHUTOUT_LOSS",
        dedupeKey: `shutoutloss:${g.id}`,
        significance: 18 + boost,
        facts: gameFacts,
        display,
        playerIds: [],
      });
    }
    if (g.runsFor >= 15) {
      events.push({
        ...base,
        type: "OFFENSIVE_EXPLOSION",
        dedupeKey: `explosion:${g.id}`,
        significance: 35 + boost,
        facts: gameFacts,
        display,
        playerIds: [],
      });
    }
    for (const moment of g.moments) {
      if (!(moment in MOMENTS)) continue;
      if (moment === "NO_HIT_BID_LATE" && (g.noHitter || g.perfectGame)) continue;
      events.push({
        ...base,
        type: "GAME_MOMENT",
        dedupeKey: `moment:${g.id}:${moment}`,
        significance: MOMENT_SIG[moment as Moment] + boost,
        facts: { ...gameFacts, moment },
        display: { ...display, momentLabel: MOMENTS[moment as Moment], starter: g.starterId ? playerLabel(input, g.starterId) : null },
        playerIds: moment === "NO_HIT_BID_LATE" && g.starterId ? [g.starterId] : [],
      });
    }
  }

  // ---------------- record milestones and the .500 line ----------------
  const ms = winMilestones(input.seasonLength);
  let lowestBelow = 0; // most games under .500 since last at/above .500
  let everWayBelow = false;
  const overReached = new Set<number>();
  const underReached = new Set<number>();
  // Seed the reached sets from the prior record so we don't re-announce old marks.
  {
    const diff0 = prior.wins - prior.losses;
    for (const n of [10, 15, 20, 25, 30, 35, 40]) {
      if (diff0 >= n) overReached.add(n);
      if (-diff0 >= n) underReached.add(n);
    }
    lowestBelow = Math.min(0, diff0);
    everWayBelow = diff0 <= -3;
  }
  reg.forEach((g, i) => {
    const { wins, losses } = records[i];
    const win = isWin(g);
    if (win && ms.wins.includes(wins)) {
      events.push({
        type: "WIN_MILESTONE",
        dedupeKey: `winms:${season}:${wins}`,
        date: g.date,
        gameId: g.id,
        significance: wins >= 100 ? 92 : wins >= 90 ? 60 : wins >= 75 ? 40 : 28,
        dataBasis: "DERIVED",
        facts: { wins, losses, gameId: g.id },
        display: { team: userTeam, record: recordText(i), opponent: teamLabel(input, g.opponentId), score: finalScore(g).text },
        playerIds: [],
        teamIds: [input.userTeamId],
      });
    }
    if (!win && ms.losses.includes(losses)) {
      events.push({
        type: "LOSS_MILESTONE",
        dedupeKey: `lossms:${season}:${losses}`,
        date: g.date,
        gameId: g.id,
        significance: losses >= 100 ? 85 : 50,
        dataBasis: "DERIVED",
        facts: { wins, losses, gameId: g.id },
        display: { team: userTeam, record: recordText(i), opponent: teamLabel(input, g.opponentId), score: finalScore(g).text },
        playerIds: [],
        teamIds: [input.userTeamId],
      });
    }
    const diff = wins - losses;
    for (const n of [10, 15, 20, 25, 30, 35, 40]) {
      if (diff === n && !overReached.has(n)) {
        overReached.add(n);
        events.push({
          type: "GAMES_OVER_500",
          dedupeKey: `over500:${season}:${n}`,
          date: g.date,
          gameId: g.id,
          significance: 20 + n,
          dataBasis: "DERIVED",
          facts: { over: n, wins, losses },
          display: { team: userTeam, record: recordText(i) },
          playerIds: [],
          teamIds: [input.userTeamId],
        });
      }
      if (-diff === n && !underReached.has(n)) {
        underReached.add(n);
        events.push({
          type: "GAMES_UNDER_500",
          dedupeKey: `under500:${season}:${n}`,
          date: g.date,
          gameId: g.id,
          significance: 22 + n,
          dataBasis: "DERIVED",
          facts: { under: n, wins, losses },
          display: { team: userTeam, record: recordText(i) },
          playerIds: [],
          teamIds: [input.userTeamId],
        });
      }
    }
    if (diff < lowestBelow) lowestBelow = diff;
    if (diff <= -3) everWayBelow = true;
    if (diff === 0 && win && lowestBelow <= -5) {
      events.push({
        type: "BACK_TO_500",
        dedupeKey: `back500:${season}:${g.id}`,
        date: g.date,
        gameId: g.id,
        significance: 30 + Math.min(30, -lowestBelow * 3),
        dataBasis: "DERIVED",
        facts: { wins, losses, deepest: -lowestBelow },
        display: { team: userTeam, record: recordText(i) },
        playerIds: [],
        teamIds: [input.userTeamId],
      });
      lowestBelow = 0;
    }
    if (diff === 1 && win && everWayBelow) {
      events.push({
        type: "ABOVE_500",
        dedupeKey: `above500:${season}:${g.id}`,
        date: g.date,
        gameId: g.id,
        significance: 28,
        dataBasis: "DERIVED",
        facts: { wins, losses },
        display: { team: userTeam, record: recordText(i) },
        playerIds: [],
        teamIds: [input.userTeamId],
      });
      everWayBelow = false;
    }
    // Back at or above .500: the next dip is measured from here.
    if (diff >= 0) lowestBelow = 0;
  });

  // ---------------- hot / cold start ----------------
  const checkpoint = startCheckpoint(input.seasonLength);
  reg.forEach((g, i) => {
    const { wins, losses } = records[i];
    if (wins + losses !== checkpoint) return;
    const p = wins / checkpoint;
    if (p >= 0.65 || p <= 0.35) {
      events.push({
        type: p >= 0.65 ? "HOT_START" : "COLD_START",
        dedupeKey: `start:${season}`,
        date: g.date,
        gameId: g.id,
        significance: p >= 0.75 || p <= 0.25 ? 55 : 40,
        dataBasis: "DERIVED",
        facts: { wins, losses, games: checkpoint },
        display: { team: userTeam, record: recordText(i), pct: formatPct(p) },
        playerIds: [],
        teamIds: [input.userTeamId],
      });
    }
  });

  // ---------------- expectations (with hysteresis) ----------------
  const expected = DESIGNATION_EXPECTED_PCT[input.designation];
  const minGames = Math.max(checkpoint + 4, Math.round(input.seasonLength * 0.15));
  const pctAt = (i: number) => records[i].wins / Math.max(1, records[i].wins + records[i].losses);
  const played = (i: number) => records[i].wins + records[i].losses;
  const under = hysteresisEpisodes(
    reg.length,
    (i) => played(i) >= minGames && pctAt(i) < expected - 0.065,
    (i) => pctAt(i) > expected - 0.035,
  );
  const over = hysteresisEpisodes(
    reg.length,
    (i) => played(i) >= minGames && pctAt(i) > expected + 0.065,
    (i) => pctAt(i) < expected + 0.035,
  );
  for (const [start] of under) {
    const g = reg[start];
    events.push({
      type: "UNDERPERFORMING",
      dedupeKey: `under:${season}:${g.id}`,
      date: g.date,
      gameId: g.id,
      significance: input.designation === "WIN_NOW" || input.designation === "CONTENDER" ? 60 : 40,
      dataBasis: "DERIVED",
      facts: { wins: records[start].wins, losses: records[start].losses, expected, designation: input.designation },
      display: { team: userTeam, record: recordText(start), pct: formatPct(pctAt(start)), expectedPct: formatPct(expected) },
      playerIds: [],
      teamIds: [input.userTeamId],
    });
  }
  for (const [start] of over) {
    const g = reg[start];
    events.push({
      type: "OVERPERFORMING",
      dedupeKey: `over:${season}:${g.id}`,
      date: g.date,
      gameId: g.id,
      significance: input.designation === "REBUILD" || input.designation === "DEVELOPING" ? 55 : 35,
      dataBasis: "DERIVED",
      facts: { wins: records[start].wins, losses: records[start].losses, expected, designation: input.designation },
      display: { team: userTeam, record: recordText(start), pct: formatPct(pctAt(start)), expectedPct: formatPct(expected) },
      playerIds: [],
      teamIds: [input.userTeamId],
    });
  }

  // ---------------- rolling form: collapse, surge, offense, pitching ----------------
  const last = (i: number, n: number) => reg.slice(Math.max(0, i - n + 1), i + 1);
  let peakPct = 0;
  const peakAt: number[] = [];
  reg.forEach((_, i) => {
    if (played(i) >= checkpoint) peakPct = Math.max(peakPct, pctAt(i));
    peakAt.push(peakPct);
  });
  const collapse = hysteresisEpisodes(
    reg.length,
    (i) => {
      if (i < 14) return false;
      const w = last(i, 15).filter(isWin).length;
      return peakAt[i] >= 0.6 && w <= 4 && pctAt(i) <= peakAt[i] - 0.08;
    },
    (i) => last(i, 15).filter(isWin).length >= 8,
  );
  for (const [start] of collapse) {
    const g = reg[start];
    events.push({
      type: "COLLAPSE",
      dedupeKey: `collapse:${season}:${g.id}`,
      date: g.date,
      gameId: g.id,
      significance: 70,
      dataBasis: "DERIVED",
      facts: { wins: records[start].wins, losses: records[start].losses, last15Wins: last(start, 15).filter(isWin).length, peakPct: Math.round(peakAt[start] * 1000) / 1000 },
      display: { team: userTeam, record: recordText(start), peak: formatPct(peakAt[start]) },
      playerIds: [],
      teamIds: [input.userTeamId],
    });
  }
  const surge = hysteresisEpisodes(
    reg.length,
    (i) => i >= 14 && last(i, 15).filter(isWin).length >= 12,
    (i) => last(i, 15).filter(isWin).length <= 9,
  );
  for (const [start] of surge) {
    const g = reg[start];
    events.push({
      type: "SURGE",
      dedupeKey: `surge:${season}:${g.id}`,
      date: g.date,
      gameId: g.id,
      significance: 55,
      dataBasis: "DERIVED",
      facts: { wins: records[start].wins, losses: records[start].losses, last15Wins: last(start, 15).filter(isWin).length },
      display: { team: userTeam, record: recordText(start) },
      playerIds: [],
      teamIds: [input.userTeamId],
    });
  }
  const avgRuns = (gs: GameRecord[], key: "runsFor" | "runsAgainst") => gs.reduce((a, x) => a + x[key], 0) / Math.max(1, gs.length);
  const offenseSlump = hysteresisEpisodes(
    reg.length,
    (i) => i >= 6 && avgRuns(last(i, 7), "runsFor") <= 2.0,
    (i) => avgRuns(last(i, 7), "runsFor") >= 3.5,
  );
  for (const [start] of offenseSlump) {
    const g = reg[start];
    const window = last(start, 7);
    events.push({
      type: "OFFENSE_SLUMP",
      dedupeKey: `offslump:${season}:${g.id}`,
      date: g.date,
      gameId: g.id,
      significance: 40,
      dataBasis: "DERIVED",
      facts: { runs: window.reduce((a, x) => a + x.runsFor, 0), games: window.length, wins: records[start].wins, losses: records[start].losses },
      display: { team: userTeam, record: recordText(start) },
      playerIds: [],
      teamIds: [input.userTeamId],
    });
  }
  const offenseSurge = hysteresisEpisodes(
    reg.length,
    (i) => i >= 6 && avgRuns(last(i, 7), "runsFor") >= 7,
    (i) => avgRuns(last(i, 7), "runsFor") <= 5,
  );
  for (const [start] of offenseSurge) {
    const g = reg[start];
    const window = last(start, 7);
    events.push({
      type: "OFFENSE_SURGE",
      dedupeKey: `offsurge:${season}:${g.id}`,
      date: g.date,
      gameId: g.id,
      significance: 35,
      dataBasis: "DERIVED",
      facts: { runs: window.reduce((a, x) => a + x.runsFor, 0), games: window.length, wins: records[start].wins, losses: records[start].losses },
      display: { team: userTeam, record: recordText(start) },
      playerIds: [],
      teamIds: [input.userTeamId],
    });
  }
  const pitchingRun = hysteresisEpisodes(
    reg.length,
    (i) => i >= 9 && avgRuns(last(i, 10), "runsAgainst") <= 2.5,
    (i) => avgRuns(last(i, 10), "runsAgainst") >= 3.6,
  );
  for (const [start] of pitchingRun) {
    const g = reg[start];
    const window = last(start, 10);
    events.push({
      type: "PITCHING_DOMINANCE",
      dedupeKey: `pitchdom:${season}:${g.id}`,
      date: g.date,
      gameId: g.id,
      significance: 40,
      dataBasis: "DERIVED",
      facts: { runsAllowed: window.reduce((a, x) => a + x.runsAgainst, 0), games: window.length, wins: records[start].wins, losses: records[start].losses },
      display: { team: userTeam, record: recordText(start) },
      playerIds: [],
      teamIds: [input.userTeamId],
    });
  }

  // ---------------- bullpen trouble ----------------
  const pen = (g: GameRecord) => g.blownSave || (!isWin(g) && (g.blownLeadSize ?? 0) >= 2);
  const bullpen = hysteresisEpisodes(
    reg.length,
    (i) => last(i, 10).filter(pen).length >= 3,
    (i) => last(i, 10).filter(pen).length <= 1,
  );
  for (const [start] of bullpen) {
    const g = reg[start];
    const window = last(start, 10);
    const culprits = Array.from(new Set(window.map((x) => x.blownSaveById).filter((x): x is string => Boolean(x))));
    events.push({
      type: "BULLPEN_TROUBLE",
      dedupeKey: `bullpen:${season}:${g.id}`,
      date: g.date,
      gameId: g.id,
      significance: 50,
      dataBasis: "DERIVED",
      facts: { blown: window.filter(pen).length, games: window.length, pitcherIds: culprits },
      display: { team: userTeam, pitchers: culprits.map((id) => playerLabel(input, id)) },
      playerIds: culprits,
      teamIds: [input.userTeamId],
    });
  }

  // ---------------- home / road splits ----------------
  const splitAt = (i: number, home: boolean) => {
    const gs = reg.slice(0, i + 1).filter((x) => x.isHome === home);
    const w = gs.filter(isWin).length;
    return { games: gs.length, wins: w, losses: gs.length - w, pct: gs.length ? w / gs.length : 0 };
  };
  const splitEvents: Array<{ type: string; home: boolean; enter: (s: ReturnType<typeof splitAt>) => boolean; exit: (s: ReturnType<typeof splitAt>) => boolean; sig: number }> = [
    { type: "HOME_DOMINANCE", home: true, enter: (s) => s.games >= 15 && s.pct >= 0.68, exit: (s) => s.pct < 0.62, sig: 35 },
    { type: "HOME_STRUGGLES", home: true, enter: (s) => s.games >= 15 && s.pct <= 0.4, exit: (s) => s.pct > 0.46, sig: 38 },
    { type: "ROAD_WARRIORS", home: false, enter: (s) => s.games >= 15 && s.pct >= 0.62, exit: (s) => s.pct < 0.56, sig: 32 },
    { type: "ROAD_STRUGGLES", home: false, enter: (s) => s.games >= 15 && s.pct <= 0.38, exit: (s) => s.pct > 0.44, sig: 36 },
  ];
  for (const def of splitEvents) {
    const eps = hysteresisEpisodes(
      reg.length,
      (i) => reg[i].isHome === def.home && def.enter(splitAt(i, def.home)),
      (i) => def.exit(splitAt(i, def.home)),
    );
    for (const [start] of eps) {
      const g = reg[start];
      const s = splitAt(start, def.home);
      events.push({
        type: def.type,
        dedupeKey: `${def.type.toLowerCase()}:${season}:${g.id}`,
        date: g.date,
        gameId: g.id,
        significance: def.sig,
        dataBasis: "DERIVED",
        facts: { wins: s.wins, losses: s.losses, home: def.home },
        display: { team: userTeam, split: `${s.wins}-${s.losses}` },
        playerIds: [],
        teamIds: [input.userTeamId],
      });
    }
  }

  // ---------------- run differential and one-run games ----------------
  const runsKnown = prior.wins + prior.losses === 0 || (prior.runsFor != null && prior.runsAgainst != null);
  if (runsKnown) {
    const rdMin = Math.max(30, Math.round(input.seasonLength * 0.2));
    let rf = prior.runsFor ?? 0;
    let ra = prior.runsAgainst ?? 0;
    const diffs: number[] = reg.map((g) => {
      rf += g.runsFor;
      ra += g.runsAgainst;
      return rf - ra;
    });
    const lucky = hysteresisEpisodes(
      reg.length,
      (i) => played(i) >= rdMin && pctAt(i) >= 0.53 && diffs[i] <= -10,
      (i) => pctAt(i) < 0.51 || diffs[i] > 0,
    );
    for (const [start] of lucky) {
      const g = reg[start];
      events.push({
        type: "RUN_DIFF_LUCKY",
        dedupeKey: `rdlucky:${season}:${g.id}`,
        date: g.date,
        gameId: g.id,
        significance: 35,
        dataBasis: "DERIVED",
        facts: { wins: records[start].wins, losses: records[start].losses, runDiff: diffs[start] },
        display: { team: userTeam, record: recordText(start) },
        playerIds: [],
        teamIds: [input.userTeamId],
      });
    }
    const unlucky = hysteresisEpisodes(
      reg.length,
      (i) => played(i) >= rdMin && pctAt(i) <= 0.47 && diffs[i] >= 25,
      (i) => pctAt(i) > 0.49 || diffs[i] < 5,
    );
    for (const [start] of unlucky) {
      const g = reg[start];
      events.push({
        type: "RUN_DIFF_UNLUCKY",
        dedupeKey: `rdunlucky:${season}:${g.id}`,
        date: g.date,
        gameId: g.id,
        significance: 35,
        dataBasis: "DERIVED",
        facts: { wins: records[start].wins, losses: records[start].losses, runDiff: diffs[start] },
        display: { team: userTeam, record: recordText(start) },
        playerIds: [],
        teamIds: [input.userTeamId],
      });
    }
  }
  const oneRunAt = (i: number) => {
    const gs = reg.slice(0, i + 1).filter((x) => margin(x) === 1);
    const w = gs.filter(isWin).length;
    return { games: gs.length, wins: w, losses: gs.length - w };
  };
  const clutch = hysteresisEpisodes(
    reg.length,
    (i) => margin(reg[i]) === 1 && oneRunAt(i).games >= 12 && oneRunAt(i).wins / oneRunAt(i).games >= 0.7,
    (i) => oneRunAt(i).wins / Math.max(1, oneRunAt(i).games) < 0.62,
  );
  for (const [start] of clutch) {
    const g = reg[start];
    const s = oneRunAt(start);
    events.push({
      type: "ONE_RUN_MAGIC",
      dedupeKey: `onerunmagic:${season}:${g.id}`,
      date: g.date,
      gameId: g.id,
      significance: 35,
      dataBasis: "DERIVED",
      facts: { wins: s.wins, losses: s.losses },
      display: { team: userTeam, split: `${s.wins}-${s.losses}` },
      playerIds: [],
      teamIds: [input.userTeamId],
    });
  }
  const heartbreak = hysteresisEpisodes(
    reg.length,
    (i) => margin(reg[i]) === 1 && oneRunAt(i).games >= 12 && oneRunAt(i).wins / oneRunAt(i).games <= 0.3,
    (i) => oneRunAt(i).wins / Math.max(1, oneRunAt(i).games) > 0.38,
  );
  for (const [start] of heartbreak) {
    const g = reg[start];
    const s = oneRunAt(start);
    events.push({
      type: "ONE_RUN_HEARTBREAK",
      dedupeKey: `oneruntough:${season}:${g.id}`,
      date: g.date,
      gameId: g.id,
      significance: 38,
      dataBasis: "DERIVED",
      facts: { wins: s.wins, losses: s.losses },
      display: { team: userTeam, split: `${s.wins}-${s.losses}` },
      playerIds: [],
      teamIds: [input.userTeamId],
    });
  }

  return events;
}
