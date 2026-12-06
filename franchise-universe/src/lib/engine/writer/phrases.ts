/**
 * Phrase builders shared by every article: player lines (only entered
 * fields), records, streaks, innings, standings context. No pronouns for
 * players; names and roles carry every sentence.
 */
import { divisionName } from "@/lib/mlb/teams";
import type { PlayerLine } from "@/lib/stats/types";
import { apNumber, formatGamesBack, formatStreak, inningsText, ordinal } from "@/lib/util/format";
import type { StandingRow } from "@/lib/engine/events/types";
import type { ArcRecord } from "@/lib/engine/storylines/types";
import type { ArcEvent, WriterWorld } from "./types";

export function teamFull(w: WriterWorld): string {
  return w.team.name;
}

export function oppShort(w: WriterWorld, teamId: string): string {
  const t = w.teams.get(teamId);
  return t ? t.name : "their opponent";
}

export function oppFull(w: WriterWorld, teamId: string): string {
  const t = w.teams.get(teamId);
  return t ? (t.city ? `${t.city} ${t.name}` : t.name) : "their opponent";
}

/** A storyline title in quotes, mid-sentence. */
export function quoted(title: string): string {
  return `"${title}"`;
}

/** A storyline title in quotes that ends a sentence: the period goes inside, and none follows a ? or !. */
export function quotedEnd(title: string): string {
  return /[.?!]$/.test(title) ? `"${title}"` : `"${title}."`;
}

export function pName(w: WriterWorld, id: string): string {
  return w.players.get(id)?.name ?? "A player";
}

export function pLast(w: WriterWorld, id: string): string {
  return w.players.get(id)?.lastName ?? pName(w, id).split(" ").pop() ?? "";
}

const POS: Record<string, string> = {
  SP: "starter",
  RP: "reliever",
  C: "catcher",
  "1B": "first baseman",
  "2B": "second baseman",
  "3B": "third baseman",
  SS: "shortstop",
  LF: "left fielder",
  CF: "center fielder",
  RF: "right fielder",
  DH: "designated hitter",
  IF: "infielder",
  OF: "outfielder",
  UT: "utility player",
};

/** "rookie shortstop Mateo Quinn" style descriptor. */
export function pDescribed(w: WriterWorld, id: string): string {
  const p = w.players.get(id);
  if (!p) return "A player";
  const pos = p.role === "CLOSER" ? "closer" : p.role === "ACE" ? "ace" : (POS[p.position] ?? "player");
  return `${p.isRookie ? "rookie " : ""}${pos} ${p.name}`;
}

export { inningsText };

/** "went 3-for-4 with two home runs and four RBI" from entered fields only. */
export function battingLine(line: PlayerLine): string | null {
  const bits: string[] = [];
  const extras: string[] = [];
  if (line.homeRuns) extras.push(line.homeRuns === 1 ? "a home run" : `${apNumber(line.homeRuns)} home runs`);
  if (line.triples) extras.push(line.triples === 1 ? "a triple" : `${apNumber(line.triples)} triples`);
  if (line.doubles) extras.push(line.doubles === 1 ? "a double" : `${apNumber(line.doubles)} doubles`);
  if (line.rbi) extras.push(`${apNumber(line.rbi)} RBI`);
  if (line.stolenBases) extras.push(line.stolenBases === 1 ? "a stolen base" : `${apNumber(line.stolenBases)} stolen bases`);
  if (line.walks && line.walks >= 2) extras.push(`${apNumber(line.walks)} walks`);
  if (line.atBats != null && line.hits != null) bits.push(`went ${line.hits}-for-${line.atBats}`);
  else if (line.hits != null && line.hits > 0) bits.push(`had ${apNumber(line.hits)} hit${line.hits === 1 ? "" : "s"}`);
  if (!bits.length && !extras.length) return null;
  if (!bits.length) return `finished with ${joinList(extras)}`;
  return extras.length ? `${bits[0]} with ${joinList(extras)}` : bits[0];
}

/**
 * "allowed one earned run on seven hits over 7 1/3 innings, striking out
 * eight", from entered fields only.
 */
export function pitchingLine(line: PlayerLine): string | null {
  const runs = line.earnedRuns ?? line.runsAllowed;
  const runWord = line.earnedRuns != null ? "earned run" : "run";
  const h = line.hitsAllowed;
  const k = line.strikeoutsPitched;
  const ip = line.outsPitched != null ? ` over ${inningsText(line.outsPitched)}` : "";
  const runsText = runs != null ? `${runs === 0 ? "no" : apNumber(runs)} ${runWord}${runs === 1 ? "" : "s"}` : null;
  const hitsText = h != null ? `${h === 0 ? "no" : apNumber(h)} hit${h === 1 ? "" : "s"}` : null;
  let main: string | null = null;
  if (runsText) {
    if (h === 0) main = `allowed no hits and ${runsText}${ip}`;
    else main = `allowed ${runsText}${hitsText ? ` on ${hitsText}` : ""}${ip}`;
  } else if (line.outsPitched != null) {
    main = `worked ${inningsText(line.outsPitched)}${hitsText ? `, allowing ${hitsText}` : ""}`;
  } else if (hitsText) {
    main = `allowed ${hitsText}`;
  }
  const strikeouts = k != null && k > 0 ? apNumber(k) : null;
  if (main) return strikeouts ? `${main}, striking out ${strikeouts}` : main;
  return strikeouts ? `struck out ${strikeouts}` : null;
}

/** Adds the decision to a pitching line: "..., striking out eight, and earned the win." */
export function withDecision(line: string, decision: string | null): string {
  if (!decision) return line;
  return line.includes(",") ? `${line}, and ${decision}` : `${line} and ${decision}`;
}

export function decisionText(line: PlayerLine): string | null {
  switch (line.decision) {
    case "W":
      return "earned the win";
    case "L":
      return "took the loss";
    case "S":
      return "earned the save";
    case "H":
      return "picked up a hold";
    case "BS":
      return "was charged with a blown save";
    default:
      return null;
  }
}

export function joinList(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

export function recordText(r: { wins: number; losses: number }): string {
  return `${r.wins}-${r.losses}`;
}

export function streakPhrase(streak: number): string | null {
  if (streak >= 3) return `winners of ${apNumber(streak)} straight`;
  if (streak <= -3) return `losers of ${apNumber(-streak)} straight`;
  return null;
}

export function streakBadge(streak: number): string {
  return formatStreak(streak);
}

/**
 * Division standing sentence, when every team in the division has a known
 * record on the date. Returns the sentence and a basis note when the numbers
 * involve simulated or entered data.
 */
export function divisionContext(w: WriterWorld, date: string): { text: string; note: string | null } | null {
  if (!w.standingsAsOf) return null;
  const rows = w.standingsAsOf(date);
  if (!rows) return null;
  const me = w.userTeam;
  const div = (id: string) => {
    const t = w.teams.get(id);
    return t ? `${t.league}-${t.division}` : "";
  };
  const peers = Array.from(w.teams.values()).filter((t) => `${t.league}-${t.division}` === `${me.league}-${me.division}`);
  const divRows = rows.filter((r) => div(r.teamId) === `${me.league}-${me.division}`);
  if (divRows.length !== peers.length || divRows.length < 2) return null;
  const sorted = divRows.slice().sort((a, b) => b.pct - a.pct || b.wins - b.losses - (a.wins - a.losses));
  const mine = sorted.find((r) => r.teamId === me.id);
  if (!mine || mine.wins + mine.losses < 5) return null;
  const leader = sorted[0];
  const gb = (a: StandingRow, b: StandingRow) => (a.wins - b.wins + (b.losses - a.losses)) / 2;
  const divLabel = divisionName(me.league, me.division);
  let text: string;
  if (leader.teamId === me.id) {
    const second = sorted[1];
    const lead = gb(mine, second);
    text = lead > 0 ? `They lead the ${divLabel} by ${formatGamesBack(lead)} game${lead === 1 ? "" : "s"} over the ${oppShort(w, second.teamId)}.` : `They're tied atop the ${divLabel} with the ${oppShort(w, second.teamId)}.`;
  } else {
    const behind = gb(leader, mine);
    const place = sorted.findIndex((r) => r.teamId === me.id) + 1;
    text = behind > 0 ? `They sit ${ordinal(place)} in the ${divLabel}, ${formatGamesBack(behind)} game${behind === 1 ? "" : "s"} behind the ${oppShort(w, leader.teamId)}.` : `They're tied for the ${divLabel} lead with the ${oppShort(w, leader.teamId)}.`;
  }
  const sources = new Set(divRows.filter((r) => r.teamId !== me.id).map((r) => r.source));
  const note = sources.has("SIMULATED") ? "Standings: other clubs' records come from the simulated background league" : sources.size ? "Standings: from the standings you entered" : null;
  return { text, note };
}

/**
 * The storyline a piece mentions: the most important arc the given events
 * touched, and whether they opened it, ended it, or added to it.
 */
export function storylineRef(w: WriterWorld, events: ArcEvent[]): { arc: ArcRecord; kind: "OPENED" | "RESOLVED" | "UPDATE" } | null {
  const ids = new Set(events.map((e) => e.id));
  const keys = Array.from(new Set(events.flatMap((e) => w.eventArcs.get(e.id) ?? [])));
  const refs = keys
    .map((k) => w.arcs.get(k))
    .filter((a): a is ArcRecord => Boolean(a))
    .map((arc) => {
      const devs = arc.developments.filter((d) => d.eventId && ids.has(d.eventId));
      if (!devs.length) return null;
      const kind = devs.some((d) => d.kind === "RESOLVED") ? ("RESOLVED" as const) : devs.some((d) => d.kind === "OPENED") ? ("OPENED" as const) : ("UPDATE" as const);
      return { arc, kind };
    })
    .filter((r): r is NonNullable<typeof r> => Boolean(r))
    .sort((a, b) => b.arc.importance - a.arc.importance || (a.arc.arcKey < b.arc.arcKey ? -1 : 1));
  return refs[0] ?? null;
}
