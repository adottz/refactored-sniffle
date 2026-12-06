/**
 * Recurring coverage: the weekly report, power rankings (only when every
 * club's record is known, with the source labeled), press conference
 * coverage (the manager is quoted only verbatim), and the season retrospective.
 *
 * Periodic pieces are derived from data that can change when a game is
 * corrected, so their dedupe key carries a hash of the facts after a "#".
 * The pipeline retracts an older version when the facts change.
 */
import { POSTSEASON_RESULTS, STORYLINE_STATUSES, type PostseasonResult, type StorylineStatus } from "@/lib/domain/enums";
import { STANDINGS_SOURCE_LABEL } from "@/lib/engine/league/standings";
import type { StandingRow } from "@/lib/engine/events/types";
import { isWin, sortGames, type GameRecord } from "@/lib/stats/types";
import { addDays, formatDay, formatShort } from "@/lib/util/dates";
import { apNumber, formatPct } from "@/lib/util/format";
import { canonicalJson, stableHash } from "@/lib/util/rng";
import { chooseAuthor } from "./authors";
import { Composer, paragraphs, recentParts, sentence } from "./compose";
import { divisionContext, joinList, oppShort, pName, quoted, recordText, streakPhrase } from "./phrases";
import type { ArcEvent, ArticleDraft, StatementInfo, WriterWorld } from "./types";
import { signOff } from "./voice";

function hashOf(value: unknown): string {
  return stableHash(canonicalJson(value)).slice(0, 10);
}

/** The line values the digests can mention (standouts), for hashing. */
function linesDigest(g: GameRecord): Array<Array<string | number | null>> {
  return g.lines
    .map((l) => [l.playerId, l.homeRuns, l.hits, l.rbi, l.stolenBases, l.strikeoutsPitched, l.decision, l.outsPitched, l.earnedRuns])
    .sort((a, b) => (String(a[0]) < String(b[0]) ? -1 : 1));
}

// ------------------------------------------------------------------ weekly


/** "outscoring opponents 30-19", "outscored by opponents 22-16", "with runs even at 13-13". */
function runsPhrase(rf: number, ra: number): string {
  if (rf === ra) return `with runs even at ${rf}-${ra}`;
  return rf > ra ? `outscoring opponents ${rf}-${ra}` : `outscored by opponents ${ra}-${rf}`;
}

export interface WeeklyInput {
  weekStart: string;
  weekEnd: string;
  /** Detected events dated inside the week. */
  events: ArcEvent[];
}

interface Totals {
  hr: number;
  h: number;
  rbi: number;
  sb: number;
  k: number;
  w: number;
  sv: number;
  outs: number;
  er: number;
  games: number;
}

function weeklyStandouts(w: WriterWorld, games: GameRecord[]): string[] {
  const by = new Map<string, Totals>();
  for (const g of games) {
    for (const l of g.lines) {
      const t = by.get(l.playerId) ?? { hr: 0, h: 0, rbi: 0, sb: 0, k: 0, w: 0, sv: 0, outs: 0, er: 0, games: 0 };
      t.hr += l.homeRuns ?? 0;
      t.h += l.hits ?? 0;
      t.rbi += l.rbi ?? 0;
      t.sb += l.stolenBases ?? 0;
      t.k += l.strikeoutsPitched ?? 0;
      t.w += l.decision === "W" ? 1 : 0;
      t.sv += l.decision === "S" ? 1 : 0;
      t.outs += l.outsPitched ?? 0;
      t.er += l.earnedRuns ?? 0;
      t.games += 1;
      by.set(l.playerId, t);
    }
  }
  const scored = Array.from(by.entries()).map(([id, t]) => ({ id, t, s: t.hr * 4 + t.h + t.rbi * 1.5 + t.sb + t.w * 4 + t.sv * 3 + t.k * 0.4 + t.outs / 6 - t.er * 0.8 }));
  scored.sort((a, b) => b.s - a.s);
  const out: string[] = [];
  for (const { id, t } of scored.slice(0, 3)) {
    if (!w.players.has(id)) continue;
    const bits: string[] = [];
    if (t.hr) bits.push(`${apNumber(t.hr)} home run${t.hr === 1 ? "" : "s"}`);
    if (t.h && !t.hr) bits.push(`${apNumber(t.h)} hit${t.h === 1 ? "" : "s"}`);
    if (t.rbi) bits.push(`${apNumber(t.rbi)} RBI`);
    if (t.sb) bits.push(`${apNumber(t.sb)} stolen base${t.sb === 1 ? "" : "s"}`);
    if (t.w) bits.push(`${apNumber(t.w)} win${t.w === 1 ? "" : "s"}`);
    if (t.sv) bits.push(`${apNumber(t.sv)} save${t.sv === 1 ? "" : "s"}`);
    if (t.k >= 5) bits.push(`${apNumber(t.k)} strikeouts`);
    if (!bits.length) continue;
    out.push(`${pName(w, id)} (${joinList(bits)})`);
  }
  return out;
}

const OPEN_ARC_STATUSES = ["DEVELOPING", "ACTIVE", "ESCALATING"];

/**
 * Storylines open at the end of a date, as their developments stood then, so
 * a look back at a past week never mentions what only happened after it.
 */
export function arcsOpenAt(w: WriterWorld, date: string, limit = 3): Array<{ arcKey: string; title: string; status: string; importance: number }> {
  const out: Array<{ arcKey: string; title: string; status: string; importance: number; last: string }> = [];
  for (const a of w.arcs.values()) {
    const devs = a.developments.filter((d) => d.date <= date);
    if (!devs.length) continue;
    // Developments are kept in the order they happened; the last one on or before the date holds the status then.
    const last = devs.reduce((acc, d) => (d.date >= acc.date ? d : acc), devs[0]);
    if (!OPEN_ARC_STATUSES.includes(last.statusAfter)) continue;
    out.push({ arcKey: a.arcKey, title: a.title, status: last.statusAfter, importance: last.importanceAfter, last: last.date });
  }
  return out
    .sort((a, b) => b.importance - a.importance || (b.last < a.last ? -1 : b.last > a.last ? 1 : a.arcKey < b.arcKey ? -1 : 1))
    .slice(0, limit)
    .map(({ last: _last, ...rest }) => rest);
}

export function writeWeekly(w: WriterWorld, input: WeeklyInput): ArticleDraft | null {
  const games = sortGames(Array.from(w.games.values()).filter((g) => g.date >= input.weekStart && g.date <= input.weekEnd));
  if (!games.length) return null;
  const open = arcsOpenAt(w, input.weekEnd);
  const facts = {
    weekStart: input.weekStart,
    weekEnd: input.weekEnd,
    games: games.map((g) => [g.id, g.date, g.isHome, g.opponentId, g.runsFor, g.runsAgainst, g.innings, g.gameType, linesDigest(g), w.recordAfter.get(g.id) ?? null]),
    events: input.events.map((e) => `${e.dedupeKey}#${e.factsHash}`).sort(),
    division: divisionContext(w, input.weekEnd)?.text ?? null,
    arcs: open.map((a) => `${a.arcKey}:${a.status}`),
  };
  const family = `weekly:${input.weekStart}`;
  const c = new Composer(["weekly", w.seed, input.weekStart], recentParts(w.recentTemplateKeys));
  const { outlet, author } = chooseAuthor(w, "WEEKLY", c.rng);
  const T = w.team.short;
  const reg = games.filter((g) => g.gameType !== "POSTSEASON");
  const wins = games.filter(isWin).length;
  const losses = games.length - wins;
  const rf = games.reduce((a, g) => a + g.runsFor, 0);
  const ra = games.reduce((a, g) => a + g.runsAgainst, 0);
  const last = reg[reg.length - 1];
  const rec = last ? w.recordAfter.get(last.id) : undefined;
  // The first week of tracking starts with its first game, not the Monday before Opening Day.
  const earlier = Array.from(w.games.values()).some((g) => g.date < input.weekStart);
  const start = earlier || !games.length ? input.weekStart : games[0].date;
  const range = `${formatShort(start)} to ${formatShort(input.weekEnd)}`;
  // The first week of tracking: the week's record is the season's record.
  const sameAsSeason = Boolean(rec && rec.wins === wins && rec.losses === losses);
  const headline =
    wins === games.length && games.length >= 3
      ? c.choose("wk.perfect", [["a", `Perfect Week: ${T} Go ${wins}-0`], ["b", `Week in Review: ${T} Win All ${wins < 10 ? apNumber(wins).replace(/^./, (ch) => ch.toUpperCase()) : wins}`]])
      : losses === games.length && games.length >= 3
        ? c.choose("wk.winless", [["a", `Winless Week: ${T} Go 0-${losses}`], ["b", `Week in Review: A Week to Forget for the ${T}`]])
        : c.choose("wk.hl", [["a", `Week in Review: ${T} Go ${wins}-${losses}`], ["b", `The ${T}' Week: ${wins}-${losses}${rec && !sameAsSeason ? `, Now ${recordText(rec)}` : ""}`], ["c", `${wins > losses ? "A Winning Week" : wins < losses ? "A Losing Week" : "A Split Week"} for the ${T}`]]);
  const sp = rec ? streakPhrase(rec.streak) : null;
  const standing = rec ? (sameAsSeason ? (sp ? ` They're ${sp}.` : "") : ` They're ${recordText(rec)}${sp ? `, ${sp}` : ""}.`) : "";
  const lede = `The ${T} went ${wins}-${losses} from ${range}, ${runsPhrase(rf, ra)}.${standing}`;
  const results = `Results: ${games
    .map((g) => `${formatDay(g.date).split(",")[0]} ${g.isHome ? "vs." : "at"} ${oppShort(w, g.opponentId)}, ${isWin(g) ? "W" : "L"} ${Math.max(g.runsFor, g.runsAgainst)}-${Math.min(g.runsFor, g.runsAgainst)}${g.innings > 9 ? ` (${g.innings})` : ""}`)
    .join("; ")}.`;
  const standouts = weeklyStandouts(w, games);
  const standoutText = standouts.length ? `${w.statTracking === "NOTABLE" ? "Among the logged performances, the standouts" : "The standouts"}: ${joinList(standouts)}.` : null;
  const notable = input.events
    .filter((e) => e.significance >= 40)
    .sort((a, b) => b.significance - a.significance)
    .slice(0, 3)
    .map((e) => eventBlurb(w, e))
    .filter((x): x is string => Boolean(x));
  const notableText = notable.length ? `Notable: ${notable.join(" ")}` : null;
  const arcsText = open.length ? `Storylines to watch: ${open.map((a) => `${quoted(a.title)} (${STORYLINE_STATUSES[a.status as StorylineStatus]?.toLowerCase() ?? a.status})`).join("; ")}.` : null;
  const div = divisionContext(w, input.weekEnd);
  const body = paragraphs(lede, results, standoutText, notableText, arcsText, div?.text, signOff(c, author, { mood: Math.sign(wins - losses) }));
  return {
    dedupeKey: `${family}#${hashOf(facts)}`,
    // The week's games and records are core; events, standings and storylines are context.
    coreKey: hashOf({ weekStart: facts.weekStart, weekEnd: facts.weekEnd, games: facts.games }),
    date: input.weekEnd,
    type: "WEEKLY",
    headline,
    subheadline: range,
    body,
    isBreaking: false,
    importance: 2,
    outletId: outlet?.id ?? null,
    authorId: author?.id ?? null,
    eventId: null,
    storylineKey: null,
    gameId: null,
    templateKey: c.templateKey("weekly"),
    playerIds: [],
    contentBasis: "NARRATIVE",
    basisNotes: div?.note ? [div.note] : [],
    facts: { ...facts, wins, losses, runsFor: rf, runsAgainst: ra },
  };
}

/** One short sentence about an event for digests (weekly report, retrospective). */
export function eventBlurb(w: WriterWorld, e: ArcEvent): string | null {
  const name = (key = "playerId") => {
    const id = e.facts[key];
    return typeof id === "string" ? pName(w, id) : null;
  };
  const f = e.facts as Record<string, unknown>;
  const T = w.team.short;
  switch (e.type) {
    case "WIN_STREAK":
      return `The ${T} won ${apNumber(Number(f.length))} straight.`;
    case "LOSING_STREAK":
      return `The ${T} lost ${apNumber(Number(f.length))} straight.`;
    case "SWEEP":
      return `A sweep of the ${typeof f.opponentId === "string" ? oppShort(w, f.opponentId) : "opposition"}.`;
    case "SWEPT":
      return `Swept by the ${typeof f.opponentId === "string" ? oppShort(w, f.opponentId) : "opposition"}.`;
    case "NO_HITTER":
      return `${name("starterId") ?? "The staff"} threw a ${f.perfect ? "perfect game" : "no-hitter"}.`;
    case "MULTI_HR_GAME":
      return `${name()} homered ${apNumber(Number(f.homeRuns))} times in a game.`;
    case "CYCLE":
      return `${name()} hit for the cycle.`;
    case "WALK_OFF_WIN":
      return f.heroId ? `${name("heroId")} delivered a walk-off.` : "A walk-off win.";
    case "COMEBACK_WIN":
      return `A comeback from ${apNumber(Number(f.deficit))} runs down.`;
    case "HR_BURST":
      return `${name()} hit ${f.lowerBound ? "at least " : ""}${apNumber(Number(f.homeRuns))} home runs in ${apNumber(Number(f.windowGames))} games.`;
    case "MILESTONE_REACHED":
      return `${name()} ${f.lowerBound ? "passed" : "reached"} ${Number(f.threshold).toLocaleString("en-US")} career ${String(f.stat) === "HR" ? "home runs" : String(f.stat) === "H" ? "hits" : String(f.stat)}.`;
    case "DIVISION_LEAD_TAKEN":
      return `The ${T} moved into first place.`;
    case "DIVISION_LEAD_LOST":
      return `The ${T} slipped out of first place.`;
    case "DOMINANT_START":
      return `${name()} dominated in a start.`;
    case "BLOWOUT_WIN":
      return `A blowout win over the ${typeof f.gameId === "string" && w.games.get(f.gameId) ? oppShort(w, w.games.get(f.gameId)!.opponentId) : "opposition"}.`;
    default:
      return null;
  }
}

// ------------------------------------------------------------------ power rankings

export interface RankingsInput {
  date: string;
  previousDate: string;
}

export function writePowerRankings(w: WriterWorld, input: RankingsInput): ArticleDraft | null {
  if (!w.standingsAsOf) return null;
  const rows = w.standingsAsOf(input.date);
  if (!rows || rows.length < w.teams.size || rows.length < 4) return null;
  const mine = rows.find((r) => r.teamId === w.userTeam.id);
  if (!mine || mine.wins + mine.losses < 10) return null;
  const rank = (rs: StandingRow[]) =>
    rs
      .slice()
      .sort((a, b) => b.pct - a.pct || b.wins - a.wins || (a.teamId < b.teamId ? -1 : 1))
      .map((r) => r.teamId);
  const order = rank(rows);
  const prevRows = w.standingsAsOf(input.previousDate);
  const prevOrder = prevRows && prevRows.length === rows.length ? rank(prevRows) : null;
  const sources = new Set(rows.filter((r) => r.teamId !== w.userTeam.id).map((r) => r.source));
  const simulated = sources.has("SIMULATED");
  const facts = { date: input.date, order, records: rows.map((r) => [r.teamId, r.wins, r.losses, r.source]), prevOrder };
  const c = new Composer(["rankings", w.seed, input.date], recentParts(w.recentTemplateKeys));
  const { outlet, author } = chooseAuthor(w, "POWER_RANKINGS", c.rng);
  const T = w.team.short;
  const myRank = order.indexOf(w.userTeam.id) + 1;
  const prevRank = prevOrder ? prevOrder.indexOf(w.userTeam.id) + 1 : null;
  const move = prevRank ? prevRank - myRank : 0;
  const byId = new Map(rows.map((r) => [r.teamId, r]));
  const lines = order.slice(0, 10).map((id, i) => {
    const r = byId.get(id)!;
    const pr = prevOrder ? prevOrder.indexOf(id) + 1 : null;
    const mv = pr ? pr - (i + 1) : 0;
    return `${i + 1}. ${oppShort(w, id)} (${r.wins}-${r.losses}, ${formatPct(r.pct)})${pr ? (mv > 0 ? ` up ${mv}` : mv < 0 ? ` down ${-mv}` : " no change") : ""}`;
  });
  const headline = c.choose("pr.hl", [
    ["a", `Power Rankings: ${T} ${myRank <= 10 ? `Check In at No. ${myRank}` : `Sit at No. ${myRank}`}`],
    move > 2 ? ["b", `Power Rankings: ${T} Climb ${move} Spots to No. ${myRank}`] : null,
    move < -2 ? ["c", `Power Rankings: ${T} Tumble ${-move} Spots to No. ${myRank}`] : null,
  ]);
  const body = paragraphs(
    `This week's rankings, ordered by winning percentage${simulated ? ". Records for clubs other than yours come from the simulated background league, not from your save" : sources.has("ENTERED") || sources.has("RESULTS") ? ". Records for other clubs come from the standings you entered" : ""}.`,
    lines.join("\n"),
    myRank > 10 ? `${myRank}. ${T} (${mine.wins}-${mine.losses}, ${formatPct(mine.pct)})${prevRank ? (move > 0 ? ` up ${move}` : move < 0 ? ` down ${-move}` : " no change") : ""}` : null,
    `The ${T} are No. ${myRank}${prevRank ? (move > 0 ? `, up ${apNumber(move)} spot${move === 1 ? "" : "s"} from last week` : move < 0 ? `, down ${apNumber(-move)} spot${move === -1 ? "" : "s"} from last week` : ", unchanged from last week") : ""}.`,
    signOff(c, author, { mood: Math.sign(move) }),
  );
  const notes = Array.from(sources)
    .filter((s) => s !== "CALCULATED")
    .map((s) => `Other clubs' records: ${STANDINGS_SOURCE_LABEL[s] ?? s}`);
  return {
    dedupeKey: `rankings:${input.date}#${hashOf(facts)}`,
    date: input.date,
    type: "POWER_RANKINGS",
    headline,
    subheadline: null,
    body,
    isBreaking: false,
    importance: 2,
    outletId: outlet?.id ?? null,
    authorId: author?.id ?? null,
    eventId: null,
    storylineKey: null,
    gameId: null,
    templateKey: c.templateKey("rankings"),
    playerIds: [],
    contentBasis: simulated ? "SIMULATED" : "NARRATIVE",
    basisNotes: notes,
    facts: { ...facts, myRank, prevRank },
  };
}

// ------------------------------------------------------------------ press coverage

export interface PressAnswer {
  questionId: string;
  journalistId: string | null;
  topic: string;
  question: string;
  /** Verbatim answer text as given by the user (or the prewritten option chosen). */
  answer: string;
  tone: string;
  subjectPlayerId: string | null;
  challenge: StatementInfo | null;
}

export interface PressInput {
  pressId: string;
  date: string;
  kind: string;
  title: string;
  answers: PressAnswer[];
  skipped: boolean;
}

const TONE_RANK: Record<string, number> = { DEFIANT: 6, CONFRONTATIONAL: 6, GUARANTEE: 6, EMOTIONAL: 5, CRITICAL: 5, CONFIDENT: 4, ACCOUNTABLE: 3, HUMOROUS: 3, PRAISE: 3, HONEST: 2, DEFLECT: 2, CALM: 1, EVASIVE: 2 };

export function writePressCoverage(w: WriterWorld, input: PressInput): ArticleDraft | null {
  const c = new Composer(["press", w.seed, input.pressId], recentParts(w.recentTemplateKeys));
  const { outlet, author } = chooseAuthor(w, "PRESS", c.rng);
  const M = w.managerName;
  const T = w.team.short;
  if (input.skipped || !input.answers.length) {
    return {
      dedupeKey: `press:${input.pressId}:skipped`,
      date: input.date,
      type: "PRESS",
      headline: c.choose("press.skip", [["a", `${M} Skips the Podium`], ["b", `No Comment: ${M} Doesn't Meet With Reporters`]]),
      subheadline: input.title,
      body: paragraphs(`${M} did not take questions from reporters (${input.title.toLowerCase()}).`, "Reporters noticed. They usually do."),
      isBreaking: false,
      importance: 1,
      outletId: outlet?.id ?? null,
      authorId: author?.id ?? null,
      eventId: null,
      storylineKey: null,
      gameId: null,
      templateKey: c.templateKey("press.skip"),
      playerIds: [],
      contentBasis: "NARRATIVE",
      basisNotes: [],
      facts: { pressId: input.pressId, skipped: true },
    };
  }
  const ranked = input.answers.slice().sort((a, b) => (TONE_RANK[b.tone] ?? 1) - (TONE_RANK[a.tone] ?? 1) || (b.challenge ? 1 : 0) - (a.challenge ? 1 : 0));
  const lead = ranked[0];
  const firstSentence = (text: string) => {
    const m = text.match(/^(.{20,160}?[.!?])(\s|$)/);
    return (m ? m[1] : text.slice(0, 160)).trim();
  };
  const leadQuote = firstSentence(lead.answer);
  const headline = c.choose(`press.hl.${lead.tone}`, [
    ["a", `${M}: "${leadQuote.length <= 70 ? leadQuote.replace(/[.]$/, "") : leadQuote.slice(0, 67).replace(/\s+\S*$/, "") + "..."}"`],
    ["b", `${M} Addresses ${topicLabel(lead.topic, w, lead.subjectPlayerId)}`],
  ]);
  const paras: string[] = [];
  paras.push(`${M} met with reporters${input.kind === "POSTGAME" ? " after the game" : ""} and was asked ${topicPhrase(lead.topic, w, lead.subjectPlayerId)}.`);
  paras.push(`"${lead.answer.trim()}"`);
  for (const a of ranked.slice(1, 4)) {
    const q = a.challenge
      ? `Pressed on an earlier statement ("${a.challenge.text.trim()}", ${formatShort(a.challenge.date)}), ${M} said:`
      : `Asked ${topicPhrase(a.topic, w, a.subjectPlayerId)}, ${M} said:`;
    paras.push(`${q} "${a.answer.trim()}"`);
  }
  const tones = new Set(input.answers.map((a) => a.tone));
  const read =
    tones.has("DEFIANT") || tones.has("CONFRONTATIONAL")
      ? c.choose("press.read.defiant", [["a", `It was a combative session. ${M} wasn't in the mood to concede much.`], ["b", "The tone in the room was tense."]])
      : tones.has("ACCOUNTABLE")
        ? c.choose("press.read.acc", [["a", `${M} took responsibility, which plays well in a room like that.`], ["b", "Accountability was the theme."]])
        : tones.has("DEFLECT") || tones.has("EVASIVE")
          ? c.choose("press.read.deflect", [["a", `${M} gave reporters little to work with.`], ["b", "Plenty of questions; not many answers."]])
          : tones.has("HUMOROUS")
            ? c.choose("press.read.fun", [["a", `${M} kept it light.`]])
            : null;
  if (read) paras.push(read);
  const kicker = signOff(c, author, { mood: 0 });
  return {
    dedupeKey: `press:${input.pressId}`,
    date: input.date,
    type: "PRESS",
    headline,
    subheadline: input.title,
    body: paragraphs(...paras, kicker),
    isBreaking: false,
    importance: lead.tone === "GUARANTEE" || lead.challenge ? 3 : 2,
    outletId: outlet?.id ?? null,
    authorId: author?.id ?? null,
    eventId: null,
    storylineKey: null,
    gameId: null,
    templateKey: c.templateKey("press"),
    playerIds: Array.from(new Set(input.answers.map((a) => a.subjectPlayerId).filter((x): x is string => Boolean(x)))),
    contentBasis: "NARRATIVE",
    basisNotes: ["Quotes are your own words from the press conference"],
    facts: { pressId: input.pressId, answers: input.answers.map((a) => ({ topic: a.topic, question: a.question, answer: a.answer, tone: a.tone })) },
  };
}

function topicPhrase(topic: string, w: WriterWorld, subject: string | null): string {
  const who = subject ? pName(w, subject) : null;
  switch (topic) {
    case "STREAK":
      return "about the streak";
    case "SLUMP":
      return who ? `about ${who}'s slump` : "about the team's struggles";
    case "PLAYER":
    case "PLAYER_PERFORMANCE":
      return who ? `about ${who}` : "about a player";
    case "LINEUP":
    case "ROLE":
      return who ? `about ${who}'s role` : "about lineup decisions";
    case "TRADE":
    case "DEADLINE":
      return "about the trade market";
    case "INJURY":
      return who ? `about ${who}'s injury` : "about injuries";
    case "RIVALRY":
      return "about the rivalry";
    case "EXPECTATIONS":
      return "about expectations";
    case "JOB_SECURITY":
      return "about job security";
    case "BULLPEN":
      return "about the bullpen";
    case "RACE":
      return "about the race";
    case "CONTRADICTION":
      return "about something said earlier";
    case "GAME":
      return "about the game";
    default:
      return "about the club";
  }
}

function topicLabel(topic: string, w: WriterWorld, subject: string | null): string {
  const phrase = topicPhrase(topic, w, subject).replace(/^about /, "");
  return phrase
    .split(" ")
    .map((x) => (["the", "a", "of", "about"].includes(x) ? x : x[0].toUpperCase() + x.slice(1)))
    .join(" ")
    .replace(/^./, (x) => x.toUpperCase());
}

// ------------------------------------------------------------------ season review

export interface SeasonReviewInput {
  seasonId: string;
  wins: number;
  losses: number;
  runsFor: number | null;
  runsAgainst: number | null;
  homeRecord: string | null;
  awayRecord: string | null;
  longestWinStreak: number;
  longestLosingStreak: number;
  postseasonResult: string | null;
  expectedPct: number;
  bestGames: Array<{ gameId: string; why: string }>;
  topHitters: Array<{ playerId: string; line: string }>;
  topPitchers: Array<{ playerId: string; line: string }>;
  arcs: Array<{ title: string; verdict: string; importance: number }>;
  trades: string[];
  awards: string[];
  rookies: Array<{ playerId: string; line: string }>;
  lowSample: boolean;
  /** First-half record, when at least two months were logged. */
  turningPoint: string | null;
  endDate: string;
}

export function writeSeasonReview(w: WriterWorld, s: SeasonReviewInput): ArticleDraft {
  const c = new Composer(["review", w.seed, s.seasonId], recentParts(w.recentTemplateKeys));
  const { outlet, author } = chooseAuthor(w, "SEASON_REVIEW", c.rng, { personalities: ["STORYTELLER"] });
  const T = w.team.short;
  const pct = s.wins + s.losses ? s.wins / (s.wins + s.losses) : 0;
  const beat = pct >= s.expectedPct + 0.02;
  const missed = pct <= s.expectedPct - 0.03;
  const post = s.postseasonResult ? (POSTSEASON_RESULTS[s.postseasonResult as PostseasonResult] ?? s.postseasonResult) : null;
  const champ = s.postseasonResult === "CHAMPION";
  const headline = champ
    ? c.choose("rev.champ", [["a", `${w.seasonYear} in Review: The ${T} Are Champions`], ["b", `A Season for the Ages: The ${w.seasonYear} ${T}`]])
    : c.choose("rev.hl", [["a", `${w.seasonYear} in Review: The ${T}' ${s.wins}-${s.losses} Season`], ["b", `Looking Back at the ${w.seasonYear} ${T}`], beat ? ["c", `${w.seasonYear}: The Year the ${T} Exceeded Expectations`] : null, missed ? ["d", `${w.seasonYear}: A Season That Fell Short for the ${T}`] : null]);
  const paras: Array<string | null> = [];
  paras.push(`The ${w.seasonYear} ${T} finished ${s.wins}-${s.losses}${s.runsFor != null && s.runsAgainst != null ? `, scoring ${s.runsFor} runs and allowing ${s.runsAgainst}` : ""}.${post ? ` Postseason: ${post.toLowerCase()}.` : ""}`);
  paras.push(beat ? `Measured against expectations, it was a success: the club played above the level expected of a ${designationNoun(w)}.` : missed ? `Measured against expectations, it fell short of what was expected of a ${designationNoun(w)}.` : `Measured against expectations, the season landed about where it was supposed to.`);
  const splits = [s.homeRecord ? `${s.homeRecord} at home` : null, s.awayRecord ? `${s.awayRecord} on the road` : null].filter(Boolean);
  if (splits.length || s.longestWinStreak >= 3 || s.longestLosingStreak >= 3) {
    paras.push(sentence(splits.length ? `They went ${joinList(splits as string[])}.` : null, s.longestWinStreak >= 3 ? `The longest winning streak reached ${s.longestWinStreak}.` : null, s.longestLosingStreak >= 3 ? `The longest skid lasted ${s.longestLosingStreak}.` : null));
  }
  if (s.turningPoint) paras.push(s.turningPoint);
  if (s.bestGames.length) {
    const lines = s.bestGames.slice(0, 5).map((b) => {
      const g = w.games.get(b.gameId);
      if (!g) return null;
      return `${formatShort(g.date)}: ${isWin(g) ? "beat" : "lost to"} the ${oppShort(w, g.opponentId)} ${Math.max(g.runsFor, g.runsAgainst)}-${Math.min(g.runsFor, g.runsAgainst)} (${b.why})`;
    });
    paras.push(`The games people will remember: ${lines.filter(Boolean).join("; ")}.`);
  }
  if (s.topHitters.length) paras.push(`At the plate: ${s.topHitters.map((h) => `${pName(w, h.playerId)} (${h.line})`).join("; ")}.`);
  if (s.topPitchers.length) paras.push(`On the mound: ${s.topPitchers.map((h) => `${pName(w, h.playerId)} (${h.line})`).join("; ")}.`);
  if (s.lowSample) paras.push("Individual numbers above come from the performances that were logged, so they undercount full-season totals.");
  if (s.rookies.length) paras.push(`Rookies: ${s.rookies.map((r) => `${pName(w, r.playerId)} (${r.line})`).join("; ")}.`);
  if (s.trades.length) paras.push(`Trades: ${s.trades.join("; ")}.`);
  if (s.awards.length) paras.push(`Honors: ${s.awards.join("; ")}.`);
  const arcs = s.arcs.slice().sort((a, b) => b.importance - a.importance).slice(0, 6);
  if (arcs.length) paras.push(`The storylines that defined the year: ${arcs.map((a) => `${quoted(a.title)} (${a.verdict.replace(/\.$/, "").toLowerCase()})`).join("; ")}.`);
  paras.push(champ ? "This one gets a banner." : c.choose("rev.end", [["a", "The offseason starts now."], ["b", "On to next year."]]));
  const kicker = signOff(c, author, { mood: champ || beat ? 1 : missed ? -1 : 0, moment: champ, big: champ });
  return {
    dedupeKey: `review:${s.seasonId}#${hashOf({ ...s, best: s.bestGames.map((b) => { const g = w.games.get(b.gameId); return g ? [g.id, g.date, g.runsFor, g.runsAgainst, g.opponentId] : null; }) })}`,
    date: s.endDate,
    type: "SEASON_REVIEW",
    headline,
    subheadline: `${s.wins}-${s.losses}${post ? ` · ${post}` : ""}`,
    body: paragraphs(...paras, kicker),
    isBreaking: false,
    importance: champ ? 5 : 4,
    outletId: outlet?.id ?? null,
    authorId: author?.id ?? null,
    eventId: null,
    storylineKey: null,
    gameId: null,
    templateKey: c.templateKey("review"),
    playerIds: [...s.topHitters, ...s.topPitchers, ...s.rookies].map((x) => x.playerId),
    contentBasis: "NARRATIVE",
    basisNotes: s.lowSample ? ["Player totals come from logged notable performances only"] : [],
    facts: { ...s },
  };
}

function designationNoun(w: WriterWorld): string {
  switch (w.designation) {
    case "REBUILD":
      return "rebuilding club";
    case "DEVELOPING":
      return "club on the rise";
    case "CONTENDER":
      return "contender";
    default:
      return "win-now club";
  }
}

/** Monday on or before a date (power rankings run Mondays). */
export function previousMonday(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  const back = (d.getUTCDay() + 6) % 7;
  return addDays(date, -back);
}


// ------------------------------------------------------------------ catch-up digest

/**
 * When many games arrive at once (a backfill or an import), one digest
 * covers them instead of a recap per game.
 */
export function writeCatchUp(w: WriterWorld, gamesIn: GameRecord[], events: ArcEvent[]): ArticleDraft | null {
  const games = sortGames(gamesIn);
  if (games.length < 2) return null;
  const first = games[0];
  const last = games[games.length - 1];
  const lastRegular = games.filter((g) => g.gameType !== "POSTSEASON").pop();
  const facts = {
    games: games.map((g) => [g.id, g.date, g.runsFor, g.runsAgainst, linesDigest(g)]),
    record: lastRegular ? (w.recordAfter.get(lastRegular.id) ?? null) : null,
    events: events.filter((e) => e.significance >= 40).map((e) => `${e.dedupeKey}#${e.factsHash}`).sort(),
    division: divisionContext(w, last.date)?.text ?? null,
  };
  const c = new Composer(["catchup", w.seed, first.id, last.id], recentParts(w.recentTemplateKeys));
  const { outlet, author } = chooseAuthor(w, "WEEKLY", c.rng);
  const T = w.team.short;
  const wins = games.filter(isWin).length;
  const losses = games.length - wins;
  const rf = games.reduce((a, g) => a + g.runsFor, 0);
  const ra = games.reduce((a, g) => a + g.runsAgainst, 0);
  const rec = lastRegular ? w.recordAfter.get(lastRegular.id) : undefined;
  const range = first.date === last.date ? formatShort(first.date) : `${formatShort(first.date)} to ${formatShort(last.date)}`;
  const headline = c.choose("cu.hl", [
    ["a", `Catching Up: The ${T}' ${games.length} Games From ${range}`],
    ["b", `${games.length} Games in Review: ${T} Go ${wins}-${losses}`],
  ]);
  const notable = events
    .filter((e) => e.significance >= 40)
    .sort((a, b) => b.significance - a.significance)
    .slice(0, 5)
    .map((e) => eventBlurb(w, e))
    .filter((x): x is string => Boolean(x));
  const standouts = weeklyStandouts(w, games);
  const body = paragraphs(
    `Over ${apNumber(games.length)} games from ${range}, the ${T} went ${wins}-${losses}, ${runsPhrase(rf, ra)}.${rec ? ` They're ${recordText(rec)}${streakPhrase(rec.streak) ? `, ${streakPhrase(rec.streak)}` : ""}.` : ""}`,
    notable.length ? `Notable: ${notable.join(" ")}` : null,
    standouts.length ? `${w.statTracking === "NOTABLE" ? "Among the logged performances, the standouts" : "The standouts"}: ${joinList(standouts)}.` : null,
    divisionContext(w, last.date)?.text ?? null,
  );
  const div = divisionContext(w, last.date);
  return {
    dedupeKey: `catchup:${first.id}:${last.id}#${hashOf(facts)}`,
    date: last.date,
    type: "WEEKLY",
    headline,
    subheadline: range,
    body,
    isBreaking: false,
    importance: 2,
    outletId: outlet?.id ?? null,
    authorId: author?.id ?? null,
    eventId: null,
    storylineKey: null,
    gameId: null,
    templateKey: c.templateKey("catchup"),
    playerIds: [],
    contentBasis: "NARRATIVE",
    basisNotes: div?.note ? [div.note] : [],
    facts: { ...facts, wins, losses },
  };
}
