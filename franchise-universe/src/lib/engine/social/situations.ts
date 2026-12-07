/**
 * Turns games, events and articles into social "situations" (what the fan
 * accounts react to). Pure. The facts in a situation come only from the
 * logged game or the event; the keys are stable so a retried run never posts
 * twice, and a game's key carries a hash of its result so a corrected game
 * gets fresh reactions (the old ones are hidden).
 */
import { markHeadline } from "@/lib/domain/calendar";
import { isPrivateEvent, type ArcEvent } from "@/lib/engine/storylines/types";
import { pressAnswers, rankPressAnswers } from "@/lib/engine/press/display";
import type { ArticleDraft, WriterWorld } from "@/lib/engine/writer/types";
import { MILESTONE_STAT_LABEL, type MilestoneStat } from "@/lib/stats/players";
import { isWin, margin, regularSeason, sortGames, type GameRecord } from "@/lib/stats/types";
import { teamPossessive } from "@/lib/util/grammar";
import { canonicalJson, stableHash } from "@/lib/util/rng";
import type { Situation, SituationKind } from "./posts";

function lastName(w: WriterWorld, id: string | null | undefined): string | null {
  if (!id) return null;
  return w.players.get(id)?.lastName ?? null;
}

function oppShort(w: WriterWorld, id: string): string {
  return w.teams.get(id)?.name ?? "opponent";
}

/** Run differential through a game (logged games only; null when a starting record was entered without runs). */
function runDiffThrough(w: WriterWorld, g: GameRecord, priorRunsKnown: boolean): number | null {
  if (!priorRunsKnown) return null;
  let rd = 0;
  for (const x of regularSeason(sortGames(Array.from(w.games.values())))) {
    rd += x.runsFor - x.runsAgainst;
    if (x.id === g.id) break;
  }
  return rd;
}

/** Hash of what reactions to a game can mention. */
export function gameCoreHash(w: WriterWorld, g: GameRecord): string {
  const rec = w.recordAfter.get(g.id) ?? null;
  const multi = g.lines.filter((l) => (l.homeRuns ?? 0) >= 2).map((l) => l.playerId).sort();
  return stableHash(canonicalJson({ rf: g.runsFor, ra: g.runsAgainst, o: g.opponentId, h: g.isHome, wo: g.isWalkOff, inn: g.innings, cb: g.comebackDeficit, bl: g.blownLeadSize, nh: g.noHitter, nha: g.noHitterAgainst, pog: g.playerOfGameId, multi, rec, t: g.gameType })).slice(0, 10);
}

export function gameSituationKey(w: WriterWorld, g: GameRecord): string {
  return `game:${g.id}#${gameCoreHash(w, g)}`;
}

export function gameSituation(w: WriterWorld, g: GameRecord, events: readonly ArcEvent[], opts: { priorRunsKnown: boolean; minuteBase?: number }): Situation {
  const win = isWin(g);
  const O = oppShort(w, g.opponentId);
  const hi = Math.max(g.runsFor, g.runsAgainst);
  const lo = Math.min(g.runsFor, g.runsAgainst);
  const score = `${hi}-${lo}`;
  const big = margin(g) >= 8;
  let mood: number;
  let what: string;
  if (win) {
    if (g.noHitter || g.perfectGame) {
      mood = 2;
      what = `${g.perfectGame ? "A perfect game" : "A no-hitter"} against the ${O}, ${score}`;
    } else if (g.isWalkOff) {
      mood = 2;
      what = `Walk-off win over the ${O}, ${score}`;
    } else if ((g.comebackDeficit ?? 0) >= 3) {
      mood = 2;
      what = `Came back from ${g.comebackDeficit} down to beat the ${O}, ${score}`;
    } else {
      mood = big ? 1.5 : 1;
      what = `${big ? "Routed" : "Beat"} the ${O}, ${score}`;
    }
  } else if (g.noHitterAgainst) {
    mood = -2;
    what = `No-hit by the ${O}, ${score}`;
  } else if (g.isWalkOff) {
    mood = -2;
    what = `Walked off by the ${O}, ${score}`;
  } else if ((g.blownLeadSize ?? 0) >= 3) {
    mood = -2;
    what = `Blew a ${g.blownLeadSize}-run lead and lost to the ${O}, ${score}`;
  } else {
    mood = big ? -1.5 : -1;
    what = `${big ? "Routed by" : "Lost to"} the ${O}, ${score}`;
  }
  if (g.gameType === "POSTSEASON") mood = mood > 0 ? Math.min(2, mood + 0.5) : Math.max(-2, mood - 0.5);
  const rec = g.gameType === "POSTSEASON" ? null : (w.recordAfter.get(g.id) ?? null);
  const significance = Math.max(40, ...events.map((e) => e.significance));
  const pog = g.playerOfGameId;
  const T = w.team.short;
  const awayFirst = g.isHome ? `${O} ${g.runsAgainst}, ${T} ${g.runsFor}` : `${T} ${g.runsFor}, ${O} ${g.runsAgainst}`;
  const final = `FINAL: ${awayFirst}${g.innings > 9 ? ` (${g.innings})` : ""}${pog && w.players.get(pog) ? `. Player of the game: ${w.players.get(pog)!.name}` : ""}`;
  const tags: string[] = [];
  if (g.isWalkOff && win) tags.push("WalkOff");
  if (g.noHitter) tags.push("NoHitter");
  if (g.gameType === "POSTSEASON") tags.push("Postseason");
  return {
    key: gameSituationKey(w, g),
    date: g.date,
    kind: "GAME",
    mood,
    what,
    eventId: null,
    playerId: pog,
    player: lastName(w, pog),
    opponentId: g.opponentId,
    opponent: O,
    record: rec ? `${rec.wins}-${rec.losses}` : null,
    score,
    runDiff: runDiffThrough(w, g, opts.priorRunsKnown),
    tags,
    significance,
    final,
    minuteBase: opts.minuteBase,
  };
}

function statWord(stat: unknown, n: number): string {
  const l = MILESTONE_STAT_LABEL[String(stat) as MilestoneStat];
  if (!l) return String(stat).toLowerCase();
  return n === 1 ? l.singular : l.plural;
}

/**
 * A short, factual line for a player event, from its own facts only. Counts
 * known only as a minimum (notable-performance tracking) say "at least".
 */
function playerWhat(e: ArcEvent, name: string): string | null {
  const f = e.facts as Record<string, unknown>;
  const n = (k: string) => (typeof f[k] === "number" ? (f[k] as number) : null);
  const atLeast = f.lowerBound === true ? "at least " : "";
  switch (e.type) {
    case "HR_BURST": {
      const hr = n("homeRuns");
      const games = n("windowGames");
      return hr && games ? `${name}: ${atLeast}${hr} homers in ${games} games` : null;
    }
    case "HITTING_STREAK": {
      const len = n("length");
      return len ? `${name} has hit safely in ${atLeast}${len} straight games` : null;
    }
    case "QS_STREAK": {
      const len = n("length");
      return len ? `${name}: ${len} straight quality starts` : null;
    }
    case "SCORELESS_STREAK": {
      const inn = n("innings");
      return inn ? `${name}: ${inn} straight innings without ${f.earnedOnly === true ? "an earned run" : "a run"}` : null;
    }
    case "SAVE_STREAK": {
      const len = n("length");
      return len ? `${name}: ${len} saves in a row` : null;
    }
    case "POWER_PACE": {
      const pace = n("pace");
      return pace ? `${name} is on pace for ${atLeast}${pace} homers` : null;
    }
    case "SLUMP_BROKEN":
      return `${name} broke out of the slump`;
    case "MLB_DEBUT":
      return `${name} made a big-league debut`;
    case "FIRST_CAREER":
      return `First career ${statWord(f.stat, 1)} for ${name}`;
    case "HITLESS_SLUMP": {
      const ab = n("hitlessAtBats");
      return ab ? `${name} is hitless in ${atLeast}${ab} straight at-bats` : null;
    }
    case "POOR_START_STREAK": {
      const len = n("length");
      return len ? `${name}: ${len} rough starts in a row` : null;
    }
    case "CLOSER_STRUGGLES":
      return `${name} has had a rough stretch closing games`;
    default:
      return null;
  }
}

const PLAYER_UP = new Set(["HR_BURST", "PLAYER_HOT", "HITTING_STREAK", "CARRYING_TEAM", "CLUTCH_RUN", "POWER_PACE", "ACE_FORM", "QS_STREAK", "SCORELESS_STREAK", "SAVE_STREAK", "SLUMP_BROKEN"]);
const PLAYER_DOWN = new Set(["PLAYER_SLUMP", "HITLESS_SLUMP", "POOR_START_STREAK", "CLOSER_STRUGGLES"]);
const TEAM_TREND = new Set(["SURGE", "COLLAPSE", "HOT_START", "COLD_START", "UNDERPERFORMING", "OVERPERFORMING", "DIVISION_LEAD_TAKEN", "DIVISION_LEAD_LOST", "SWEEP", "SWEPT", "RIVALRY_SERIES"]);
const BAD_TREND = new Set(["COLLAPSE", "COLD_START", "UNDERPERFORMING", "DIVISION_LEAD_LOST", "SWEPT"]);

/** The situation for a notable event, or null when reactions belong to the game itself. */
export function eventSituation(w: WriterWorld, e: ArcEvent): Situation | null {
  // Nobody outside the room knows about private events.
  if (isPrivateEvent(e)) return null;
  const f = e.facts as Record<string, unknown>;
  const pid = typeof f.playerId === "string" ? f.playerId : (e.playerIds[0] ?? null);
  const name = pid ? (w.players.get(pid)?.name ?? null) : null;
  const T = w.team.short;
  let kind: SituationKind | null = null;
  let mood = 0;
  let what = "";
  let quote: string | null = null;
  switch (e.type) {
    case "WIN_STREAK":
      kind = "STREAK";
      mood = Number(f.length) >= 7 ? 2 : 1;
      what = `${Number(f.length)} straight wins for the ${T}`;
      break;
    case "LOSING_STREAK":
      kind = "SKID";
      mood = Number(f.length) >= 7 ? -2 : -1;
      what = `${Number(f.length)} straight losses for the ${T}`;
      break;
    case "MILESTONE_REACHED":
    case "SEASON_MILESTONE": {
      kind = "MILESTONE";
      mood = 1.5;
      const t = typeof f.threshold === "number" ? f.threshold : null;
      const scope = e.type === "MILESTONE_REACHED" ? "career" : "on the season";
      what = name && t ? `${name} reached ${t.toLocaleString("en-US")} ${statWord(f.stat, t)} ${scope}` : name ? `A milestone for ${name}` : "A milestone";
      break;
    }
    case "MLB_DEBUT":
    case "FIRST_CAREER":
      if (!name) return null;
      kind = "FIRST";
      mood = 1;
      what = playerWhat(e, name) ?? `A first for ${name}`;
      break;
    case "TRADE_MADE": {
      const labels = Array.isArray(f.acquiredLabels) ? (f.acquiredLabels as string[]) : [];
      kind = "TRADE";
      mood = 0.5;
      what = labels.length ? `The ${T} acquired ${labels.join(", ")}` : `The ${T} made a trade`;
      break;
    }
    case "INJURY_REPORTED":
      if (!name) return null;
      kind = "INJURY";
      mood = f.severity === "SEASON_ENDING" ? -2 : -1;
      what = `${name} is ${f.severity === "DAY_TO_DAY" ? "day-to-day" : f.severity === "SEASON_ENDING" ? "out for the season" : "headed to the injured list"}`;
      break;
    case "RUMOR_STARTED":
      kind = "RUMOR";
      mood = f.direction === "SHOPPING" ? -0.5 : 0.5;
      what = `Rumor (not confirmed): ${typeof e.display.subject === "string" ? e.display.subject : (name ?? "a player")} ${f.direction === "SHOPPING" ? "on the trade market" : "linked to the club"}`;
      break;
    case "HOT_SEAT":
      kind = "HOT_SEAT";
      mood = -1;
      what = `Pressure is building on ${w.managerName}`;
      break;
    case "CLINCH_MARKED":
    case "DIVISION_CLINCHED":
    case "POSTSEASON_APPEARANCE":
      kind = "CLINCH";
      mood = 2;
      what =
        e.type === "CLINCH_MARKED"
          ? (markHeadline(typeof e.facts.kind === "string" ? e.facts.kind : null, T, typeof e.display.title === "string" ? e.display.title : null) ?? `The ${T} clinched`)
          : e.type === "DIVISION_CLINCHED"
            ? `The ${T} clinched the division`
            : `The ${T} are in the postseason`;
      break;
    case "ELIMINATED":
    case "DIVISION_ELIMINATED":
      kind = "ELIMINATED";
      mood = -2;
      what = e.type === "ELIMINATED" ? `The ${teamPossessive(T)} season is over` : `The ${T} are out of the division race`;
      break;
    case "CHAMPIONSHIP":
      kind = "CHAMPION";
      mood = 2;
      what = `The ${T} won the World Series`;
      break;
    case "PRESS_CONFERENCE": {
      const lead = rankPressAnswers(pressAnswers(e))[0];
      if (!lead) return null;
      kind = "PRESS";
      mood = PRESS_MOOD[lead.tone] ?? 0;
      what = `${w.managerName} spoke to reporters`;
      quote = lead.answer;
      break;
    }
    case "PRESS_SKIPPED":
      kind = "PRESS";
      mood = -0.5;
      what = `${w.managerName} skipped the press conference`;
      break;
    case "RANDOM_EVENT": {
      const title = typeof e.display.title === "string" ? e.display.title : null;
      const clubMood = CLUBHOUSE_EVENT_MOOD[String(f.kind)];
      // Fans react to clubhouse life; a veteran's retirement thoughts, a prospect's push and talk
      // about the manager get their coverage and storylines, not clubhouse chatter.
      if (!title || clubMood == null) return null;
      kind = "CLUBHOUSE";
      mood = clubMood;
      what = title;
      break;
    }
    default:
      if (PLAYER_UP.has(e.type) && name) {
        kind = "PLAYER_UP";
        mood = 1;
        what = playerWhat(e, name) ?? `${name} is rolling`;
      } else if (PLAYER_DOWN.has(e.type) && name) {
        kind = "PLAYER_DOWN";
        mood = -1;
        what = playerWhat(e, name) ?? `${name} is struggling`;
      } else if (TEAM_TREND.has(e.type)) {
        kind = "TEAM_TREND";
        mood = BAD_TREND.has(e.type) ? -1 : 1;
        what = `The ${teamPossessive(T)} ${BAD_TREND.has(e.type) ? "slide" : "run"} continues`;
      }
  }
  if (!kind) return null;
  return {
    key: `event:${e.dedupeKey}:${e.factsHash}`,
    date: e.date,
    kind,
    mood,
    what,
    eventId: e.id,
    playerId: pid,
    player: pid ? lastName(w, pid) : null,
    opponentId: typeof f.opponentId === "string" ? f.opponentId : null,
    opponent: typeof f.opponentId === "string" ? oppShort(w, f.opponentId) : null,
    record: null,
    quote,
    significance: e.significance,
  };
}

/** How the universe's clubhouse events land with fans (the kinds fans chatter about). */
const CLUBHOUSE_EVENT_MOOD: Record<string, number> = {
  TRADE_REQUEST: -1.5,
  CLUBHOUSE_PRAISE: 1,
  CLUBHOUSE_CRITICISM: -1,
  TEAM_DINNER: 0.5,
  CELEBRATION: 1,
  COMMUNITY: 1,
  MENTORSHIP: 1,
  DUGOUT_SPAT: -1,
  VIRAL_MOMENT: 1,
};

/** How a press answer's tone lands with fans, before each account's own read. */
const PRESS_MOOD: Record<string, number> = { GUARANTEE: 1, CONFIDENT: 0.5, ACCOUNTABLE: 0.5, PRAISE: 0.5, EMOTIONAL: 0.5, HUMOROUS: 0.5, HONEST: 0.3, CALM: 0, DEFIANT: 0, CRITICAL: -0.5, DEFLECT: -0.5, EVASIVE: -0.7 };

/** The author's teaser for an article. */
export function articleSituation(a: Pick<ArticleDraft, "dedupeKey" | "date" | "headline" | "authorId" | "eventId" | "importance">): Situation {
  return {
    key: `article:${a.dedupeKey}`,
    date: a.date,
    kind: "ARTICLE",
    mood: 0,
    what: a.headline,
    headline: a.headline,
    authorJournalistId: a.authorId,
    eventId: a.eventId,
    significance: a.importance * 20,
  };
}
