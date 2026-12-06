/**
 * The season retrospective: built at season end from the logged games, the
 * storylines, the trades and the honors the user entered. Pure.
 */
import { DESIGNATION_EXPECTED_PCT, type Designation } from "@/lib/domain/enums";
import type { PlayerInfo } from "@/lib/engine/events/types";
import type { ArcRecord } from "@/lib/engine/storylines/types";
import type { SeasonReviewInput } from "@/lib/engine/writer/periodic";
import { aggregatePlayerSeason, type SeasonBaseline } from "@/lib/stats/players";
import { computeTeamRecord, recordTimeline } from "@/lib/stats/team";
import { isWin, margin, regularSeason, sortGames, type GameRecord, type PriorRecord } from "@/lib/stats/types";
import { formatAvg, formatEra, formatIp, plural } from "@/lib/util/format";

export interface ReviewSource {
  seasonId: string;
  designation: Designation;
  games: readonly GameRecord[];
  prior: PriorRecord;
  postseasonResult: string | null;
  completedDate: string;
  players: Map<string, PlayerInfo>;
  userTeamId: string;
  baselines: Map<string, SeasonBaseline>;
  arcs: readonly ArcRecord[];
  trades: string[];
  awards: string[];
  statTracking: "NOTABLE" | "COMPLETE";
  blowoutMargin: number;
}

/** What made a game memorable, and how much. */
function gameScore(g: GameRecord): { score: number; why: string } | null {
  const win = isWin(g);
  const reasons: Array<[number, string]> = [];
  if (g.perfectGame) reasons.push([100, "a perfect game"]);
  else if (g.noHitter) reasons.push([95, "a no-hitter"]);
  if (g.gameType === "POSTSEASON" && win) reasons.push([g.seriesGameNumber && g.seriesLength && g.seriesGameNumber >= Math.ceil(g.seriesLength / 2) ? 70 : 45, "a postseason win"]);
  if (g.isWalkOff && win) reasons.push([60, "a walk-off"]);
  if (win && (g.comebackDeficit ?? 0) >= 4) reasons.push([50 + (g.comebackDeficit ?? 0), `a comeback from ${g.comebackDeficit} down`]);
  const bigHr = g.lines.find((l) => (l.homeRuns ?? 0) >= 3);
  if (bigHr) reasons.push([55, "a three-homer game"]);
  if (g.lines.some((l) => l.tags.includes("CYCLE"))) reasons.push([65, "a cycle"]);
  if (win && g.innings >= 12) reasons.push([35, `${g.innings} innings`]);
  if (win && margin(g) >= 10) reasons.push([25, "a rout"]);
  if (!reasons.length) return null;
  reasons.sort((a, b) => b[0] - a[0]);
  return { score: reasons[0][0] + (reasons.length - 1) * 5, why: reasons.slice(0, 2).map((r) => r[1]).join(" and ") };
}

export function buildSeasonReview(src: ReviewSource): SeasonReviewInput {
  const all = sortGames(src.games);
  const reg = regularSeason(all);
  const rec = computeTeamRecord(reg, src.prior, { blowoutMargin: src.blowoutMargin });

  const bestGames = all
    .map((g) => ({ g, s: gameScore(g) }))
    .filter((x): x is { g: GameRecord; s: { score: number; why: string } } => Boolean(x.s))
    .sort((a, b) => b.s.score - a.s.score || (a.g.date < b.g.date ? -1 : 1))
    .slice(0, 5)
    .map((x) => ({ gameId: x.g.id, why: x.s.why }));

  const ours = Array.from(src.players.values()).filter((p) => all.some((g) => g.lines.some((l) => l.playerId === p.id)) || src.baselines.has(p.id));
  const notable = src.statTracking === "NOTABLE";
  const hitters = ours
    .map((p) => ({ p, s: aggregatePlayerSeason(reg, p.id, src.baselines.get(p.id) ?? null) }))
    .filter((x) => x.s.batting && (x.s.batting.homeRuns + x.s.batting.hits + x.s.batting.rbi > 0))
    .map((x) => {
      const b = x.s.batting!;
      const bits = [b.homeRuns ? plural(b.homeRuns, "HR", "HR") : null, b.rbi ? `${b.rbi} RBI` : null, b.hits ? plural(b.hits, "hit") : null, !notable && b.avg != null && b.atBats >= 100 ? `${formatAvg(b.avg)} average` : null, b.stolenBases >= 10 ? `${b.stolenBases} steals` : null].filter(Boolean);
      return { playerId: x.p.id, line: bits.join(", "), score: b.homeRuns * 4 + b.hits + b.rbi * 1.5 + b.stolenBases };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const pitchers = ours
    .map((p) => ({ p, s: aggregatePlayerSeason(reg, p.id, src.baselines.get(p.id) ?? null) }))
    .filter((x) => x.s.pitching && (x.s.pitching.outs > 0 || x.s.pitching.wins + x.s.pitching.saves > 0))
    .map((x) => {
      const pt = x.s.pitching!;
      const bits = [
        pt.wins || pt.losses ? `${pt.wins}-${pt.losses}` : null,
        pt.saves ? plural(pt.saves, "save") : null,
        pt.strikeouts ? `${pt.strikeouts} strikeouts` : null,
        !notable && pt.era != null && pt.outs >= 90 ? `${formatEra(pt.era)} ERA` : null,
        !notable && pt.outs >= 90 ? `${formatIp(pt.outs)} innings` : null,
      ].filter(Boolean);
      return { playerId: x.p.id, line: bits.join(", "), score: pt.wins * 3 + pt.saves * 2 + pt.strikeouts * 0.3 + pt.qualityStarts * 2 - pt.losses };
    })
    .filter((x) => x.line)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const rookies = ours
    .filter((p) => p.isRookie)
    .map((p) => ({ p, s: aggregatePlayerSeason(reg, p.id, src.baselines.get(p.id) ?? null) }))
    .map((x) => {
      const b = x.s.batting;
      const pt = x.s.pitching;
      const line = b && b.hits + b.homeRuns > 0 ? [b.homeRuns ? plural(b.homeRuns, "HR", "HR") : null, b.hits ? plural(b.hits, "hit") : null].filter(Boolean).join(", ") : pt && (pt.wins || pt.strikeouts) ? [pt.wins ? plural(pt.wins, "win") : null, pt.strikeouts ? `${pt.strikeouts} strikeouts` : null].filter(Boolean).join(", ") : "";
      return { playerId: x.p.id, line };
    })
    .filter((x) => x.line)
    .slice(0, 3);

  const arcs = src.arcs
    .filter((a) => a.importance >= 3 && a.status !== "ARCHIVED")
    .map((a) => {
      const last = a.developments[a.developments.length - 1];
      return { title: a.title, verdict: last?.title ?? a.direction, importance: a.importance };
    });

  let turningPoint: string | null = null;
  if (reg.length >= 60) {
    const timeline = recordTimeline(reg, src.prior);
    const half = Math.floor(reg.length / 2) - 1;
    const atHalf = timeline[half];
    const end = timeline[timeline.length - 1];
    const secondW = end.wins - atHalf.wins;
    const secondL = end.losses - atHalf.losses;
    const firstPct = atHalf.wins / Math.max(1, atHalf.wins + atHalf.losses);
    const secondPct = secondW / Math.max(1, secondW + secondL);
    if (Math.abs(firstPct - secondPct) >= 0.08) {
      turningPoint = `At the halfway point of the logged games they were ${atHalf.wins}-${atHalf.losses}; they went ${secondW}-${secondL} the rest of the way.`;
    }
  }

  return {
    seasonId: src.seasonId,
    wins: rec.wins,
    losses: rec.losses,
    runsFor: rec.runsFor,
    runsAgainst: rec.runsAgainst,
    homeRecord: rec.home.wins + rec.home.losses ? `${rec.home.wins}-${rec.home.losses}` : null,
    awayRecord: rec.away.wins + rec.away.losses ? `${rec.away.wins}-${rec.away.losses}` : null,
    longestWinStreak: rec.longestWinStreak,
    longestLosingStreak: rec.longestLosingStreak,
    // Never inferred: only what the user recorded at season end.
    postseasonResult: src.postseasonResult,
    expectedPct: DESIGNATION_EXPECTED_PCT[src.designation] ?? 0.5,
    bestGames,
    topHitters: hitters.map(({ playerId, line }) => ({ playerId, line })),
    topPitchers: pitchers.map(({ playerId, line }) => ({ playerId, line })),
    arcs,
    trades: src.trades,
    awards: src.awards,
    rookies,
    lowSample: notable,
    turningPoint,
    endDate: src.completedDate,
  };
}
