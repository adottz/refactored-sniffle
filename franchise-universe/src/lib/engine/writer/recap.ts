/**
 * Game recaps. Built only from what was entered for the game: the score,
 * flags, player lines, moments and the user's own notes.
 */
import { MOMENTS, POSTSEASON_ROUNDS, type PostseasonRound } from "@/lib/domain/enums";
import type { GameRecord, PlayerLine } from "@/lib/stats/types";
import { isWin, margin } from "@/lib/stats/types";
import { weekday } from "@/lib/util/dates";
import { apNumber, ordinal } from "@/lib/util/format";
import { teamPossessive, verbatim } from "@/lib/util/grammar";
import { canonicalJson, stableHash } from "@/lib/util/rng";
import { chooseAuthor } from "./authors";
import { Composer, paragraphs, recentParts, sentence } from "./compose";
import { battingLine, decisionText, divisionContext, oppShort, pitchingLine, pLast, pName, quoted, quotedEnd, recordText, storylineRef, streakPhrase, withDecision } from "./phrases";
import type { ArcEvent, ArticleDraft, WriterWorld } from "./types";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function impact(line: PlayerLine, pog: boolean): number {
  return (line.homeRuns ?? 0) * 4 + (line.hits ?? 0) + (line.rbi ?? 0) * 1.5 + (line.stolenBases ?? 0) + (pog ? 6 : 0) + (line.tags.includes("WALK_OFF_HIT") ? 6 : 0) + (line.tags.includes("GAME_WINNING_HIT") ? 3 : 0);
}

function pitchImpact(line: PlayerLine): number {
  if (!line.pitchingStart && line.decision !== "S" && line.decision !== "W") return -1;
  return (line.outsPitched ?? 0) / 3 + (line.strikeoutsPitched ?? 0) * 0.5 - (line.earnedRuns ?? 0) * 1.5 + (line.decision === "S" ? 3 : 0);
}

export function writeRecap(w: WriterWorld, g: GameRecord, events: ArcEvent[]): ArticleDraft {
  const c = new Composer(["recap", w.seed, g.id], recentParts(w.recentTemplateKeys));
  const { outlet, author } = chooseAuthor(w, "RECAP", c.rng);
  const T = w.team.short;
  const O = oppShort(w, g.opponentId);
  const win = isWin(g);
  const score = win ? `${g.runsFor}-${g.runsAgainst}` : `${g.runsAgainst}-${g.runsFor}`;
  const post = g.gameType === "POSTSEASON";
  const rec = w.recordAfter.get(g.id);
  const day = DAYS[weekday(g.date)];
  const has = (type: string) => events.find((e) => e.type === type);
  const lines = g.lines;
  const hitters = lines
    .filter((l) => battingLine(l))
    .map((l) => ({ l, s: impact(l, g.playerOfGameId === l.playerId) }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.l);
  const starterLine = g.starterId ? lines.find((l) => l.playerId === g.starterId) : lines.find((l) => l.pitchingStart);
  const saver = lines.find((l) => l.decision === "S");
  const pog = g.playerOfGameId;
  const hero = lines.find((l) => l.tags.includes("WALK_OFF_HIT"))?.playerId ?? null;
  const multiHr = lines.filter((l) => (l.homeRuns ?? 0) >= 2).sort((a, b) => (b.homeRuns ?? 0) - (a.homeRuns ?? 0))[0];
  const streak = rec?.streak ?? 0;
  const facts: Record<string, unknown> = { gameId: g.id, date: g.date, opponent: O, runsFor: g.runsFor, runsAgainst: g.runsAgainst, isHome: g.isHome, innings: g.innings, record: rec ? recordText(rec) : null, streak };

  // ------------------------------------------------------------- headline
  let headline: string;
  if (post && g.postseasonRound) {
    const round = POSTSEASON_ROUNDS[g.postseasonRound as PostseasonRound];
    const pe = has("POSTSEASON_WIN") ?? has("POSTSEASON_LOSS");
    const gn = pe ? Number(pe.facts.gameNumber) : null;
    const sw = pe ? `${pe.facts.winsAfter}-${pe.facts.lossesAfter}` : null;
    headline = c.choose("hl.post", [
      ["a", `${round}${gn ? ` Game ${gn}` : ""}: ${win ? `${T} Beat ${O}` : `${O} Beat ${T}`}, ${score}`],
      sw ? ["b", `${win ? `${T} Take` : `${O} Take`} Game ${gn ?? ""}${sw ? `; Series ${sw}` : ""}`] : null,
    ]);
  } else if (g.perfectGame || g.noHitter) {
    const sp = g.starterId ? pLast(w, g.starterId) : T;
    headline = g.perfectGame ? c.choose("hl.perfect", [["a", `Perfection: ${sp} Throws a Perfect Game Against the ${O}`], ["b", `${sp} Is Perfect as ${T} Beat ${O}`]]) : c.choose("hl.nohit", [["a", `${sp} No-Hits the ${O}`], ["b", `History: ${sp} Throws a No-Hitter in ${score} Win`]]);
  } else if (g.noHitterAgainst) {
    headline = c.choose("hl.nohitagainst", [["a", `${T} No-Hit by the ${O}`], ["b", `Silenced: ${O} Throw a No-Hitter Against the ${T}`]]);
  } else if (g.isWalkOff && win && g.isHome) {
    headline = hero
      ? c.choose("hl.walkoff.hero", [["a", `${pLast(w, hero)} Walks It Off as ${T} Edge ${O}, ${score}`], ["b", `${pLast(w, hero)}'s Walk-Off Lifts ${T} Past ${O}`], ["c", `Walk-Off! ${pLast(w, hero)} Sends ${T} Home Happy`]])
      : c.choose("hl.walkoff", [["a", `${T} Walk Off the ${O}, ${score}`], ["b", `${T} Walk It Off Against the ${O}`]]);
  } else if (g.isWalkOff && !win && !g.isHome) {
    headline = c.choose("hl.walkedoff", [["a", `${O} Walk Off the ${T}, ${score}`], ["b", `${T} Fall on a Walk-Off in Enemy Territory`]]);
  } else if (multiHr && (multiHr.homeRuns ?? 0) >= 3) {
    headline = c.choose("hl.3hr", [["a", `${pLast(w, multiHr.playerId)} Homers ${apNumber(multiHr.homeRuns!).replace(/^./, (x) => x.toUpperCase())} Times${win ? ` as ${T} Beat ${O}` : ` in Loss to ${O}`}`], ["b", `${apNumber(multiHr.homeRuns!).replace(/^./, (x) => x.toUpperCase())}-Homer Night for ${pLast(w, multiHr.playerId)}`]]);
  } else if (win && g.comebackDeficit && g.comebackDeficit >= 3) {
    headline = c.choose("hl.comeback", [["a", `${T} Erase ${g.comebackDeficit}-Run Deficit, Stun ${O} ${score}`], ["b", `From ${g.comebackDeficit} Down: ${T} Rally Past ${O}`], ["c", `${T} Storm Back to Beat ${O}, ${score}`]]);
  } else if (!win && g.blownLeadSize && g.blownLeadSize >= 3) {
    headline = c.choose("hl.blownlead", [["a", `${T} Let ${g.blownLeadSize}-Run Lead Slip Away in Loss to ${O}`], ["b", `${O} Rally Past ${T} After Early ${g.blownLeadSize}-Run Hole`]]);
  } else if (streak >= 5) {
    headline = c.choose("hl.winstreak", [["a", `${T} Make It ${streak} Straight With ${score} Win Over ${O}`], ["b", `Streak Hits ${streak}: ${T} Top ${O}`], ["c", `${T} Keep Rolling, Beat ${O} for ${ordinal(streak)} Straight Win`]]);
  } else if (streak <= -5) {
    headline = c.choose("hl.losestreak", [["a", `Skid Reaches ${-streak} as ${O} Beat ${T}, ${score}`], ["b", `${T} Drop ${ordinal(-streak)} Straight in ${score} Loss to ${O}`], ["c", `No Relief: ${T} Lose Again, ${score} to ${O}`]]);
  } else if (multiHr && win) {
    headline = c.choose("hl.2hr", [["a", `${pLast(w, multiHr.playerId)}'s Two Homers Power ${T} Past ${O}`], ["b", `${pLast(w, multiHr.playerId)} Goes Deep Twice in ${score} Win`]]);
  } else if (margin(g) >= 8) {
    headline = win ? c.choose("hl.rout", [["a", `${T} Rout ${O}, ${score}`], ["b", `${T} Pile On in ${score} Rout of ${O}`]]) : c.choose("hl.routed", [["a", `${O} Rout ${T}, ${score}`], ["b", `Ugly Night: ${O} Pound ${T}, ${score}`]]);
  } else if (g.runsAgainst === 0 && win) {
    headline = g.starterId ? c.choose("hl.shutout.sp", [["a", `${pLast(w, g.starterId)}, ${T} Blank ${O}, ${score}`], ["b", `${pLast(w, g.starterId)} Leads Shutout of ${O}`]]) : c.choose("hl.shutout", [["a", `${T} Blank ${O}, ${score}`]]);
  } else if (g.runsFor === 0) {
    headline = c.choose("hl.shutoutloss", [["a", `${T} Shut Out by ${O}, ${score}`], ["b", `Bats Go Silent in ${score} Loss to ${O}`]]);
  } else if (g.innings > 9) {
    headline = win ? c.choose("hl.extras", [["a", `${T} Outlast ${O} in ${g.innings} Innings`], ["b", `${T} Win It in the ${ordinal(g.innings)}, ${score}`]]) : c.choose("hl.extrasloss", [["a", `${O} Outlast ${T} in ${g.innings} Innings`], ["b", `${T} Fall in ${g.innings} Innings, ${score}`]]);
  } else if (win) {
    headline = c.choose("hl.win", [["a", `${T} Top ${O}, ${score}`], ["b", `${T} Beat ${O} ${score}`], pog ? ["c", `${pLast(w, pog)} Leads ${T} Past ${O}`] : null, ["d", `${T} Handle ${O}, ${score}`]]);
  } else {
    headline = c.choose("hl.loss", [["a", `${O} Beat ${T}, ${score}`], ["b", `${T} Fall to ${O}, ${score}`], ["c", `${O} Hand ${T} ${score} Loss`]]);
  }

  // ---------------------------------------------------------- subheadline
  const subParts: string[] = [];
  if (rec && !post) subParts.push(`${T} ${win ? "improve" : "fall"} to ${recordText(rec)}`);
  if (streak >= 3 && !post) subParts.push(`${apNumber(streak)} straight wins`);
  if (streak <= -3 && !post) subParts.push(`${apNumber(-streak)} straight losses`);
  const subheadline = subParts.length ? subParts.join("; ") : null;

  // ------------------------------------------------------------------ lede
  const venue = g.isHome ? "at home" : (() => {
    const t = w.teams.get(g.opponentId);
    return t?.city ? `in ${t.city}` : "on the road";
  })();
  const recText = rec && !post ? recordText(rec) : null;
  // The record clause attaches to the club as the sentence's subject.
  const recClause = recText ? `, ${win ? "improving" : "falling"} to ${recText}` : "";
  const dropClause = recText ? `, dropping the ${T} to ${recText}` : "";
  const pogLine = pog ? lines.find((l) => l.playerId === pog) : undefined;
  const pogAction = pogLine ? (battingLine(pogLine) ?? pitchingLine(pogLine)) : null;
  const walkOffWin = g.isWalkOff && win && g.isHome;
  const walkedOff = g.isWalkOff && !win && !g.isHome;
  let lede: string;
  /** True when the lede already gives the record (the context then adds only the streak). */
  let ledeHasRecord = Boolean(recText);
  /** The player the lede is built around, so the performers don't repeat that line. */
  let ledePlayer: string | null = null;
  if (walkOffWin) {
    lede = hero
      ? c.choose("lede.walkoff.hero", [
          ["a", `${pName(w, hero)} delivered a walk-off hit, and the ${T} beat the ${O} ${score} at home on ${day}${recClause}.`],
          ["b", `The ${T} beat the ${O} ${score} at home on ${day} on a walk-off hit by ${pName(w, hero)}${recClause}.`],
        ])
      : c.choose("lede.walkoff", [
          ["a", `The ${T} walked off the ${O} ${score} at home on ${day}${recClause}.`],
          ["b", `The ${T} beat the ${O} ${score} on a walk-off at home on ${day}${recClause}.`],
        ]);
  } else if (walkedOff) {
    lede = c.choose("lede.walkedoff", [
      ["a", `The ${O} walked off the ${T} ${score} ${venue} on ${day}${dropClause}.`],
      ["b", `The ${T} lost to the ${O} ${score} on a walk-off ${venue} on ${day}${recClause}.`],
    ]);
  } else if (win) {
    lede = c.choose("lede.win", [
      ["a", `The ${T} beat the ${O} ${score} ${venue} on ${day}${recClause}.`],
      pog && pogAction ? ["b", `${pName(w, pog)} ${pogAction}, and the ${T} beat the ${O} ${score} ${venue} on ${day}.`] : null,
      ["c", `${day} belonged to the ${T}, who handled the ${O} ${score} ${venue}${recClause}.`],
    ]);
    if (c.picked("lede.win") === "b") {
      ledeHasRecord = false;
      ledePlayer = pog;
    }
  } else {
    lede = c.choose("lede.loss", [
      ["a", `The ${O} beat the ${T} ${score} ${venue} on ${day}${dropClause}.`],
      ["b", `The ${T} dropped a ${score} decision to the ${O} ${venue} on ${day}${recClause}.`],
      ["c", `It wasn't the ${teamPossessive(T)} night. The ${O} won ${score} ${venue} on ${day}${recText ? `, and the ${T} fell to ${recText}` : ""}.`],
    ]);
  }

  // ----------------------------------------------------------- performers
  const perf: string[] = [];
  const featured = new Set<string>();
  if (ledePlayer) featured.add(ledePlayer);
  for (const l of hitters.filter((x) => x.playerId !== ledePlayer).slice(0, win ? 3 : 2)) {
    const bl = battingLine(l);
    if (!bl) continue;
    featured.add(l.playerId);
    const tagNote = l.tags.includes("GRAND_SLAM") ? ", including a grand slam" : l.tags.includes("CYCLE") ? " to hit for the cycle" : "";
    perf.push(`${pName(w, l.playerId)} ${bl}${tagNote}.`);
  }
  if (starterLine && starterLine.playerId === ledePlayer) {
    // Already the lede.
  } else if (starterLine && pitchImpact(starterLine) > -1) {
    const pl = pitchingLine(starterLine);
    const dec = decisionText(starterLine);
    if (pl) {
      featured.add(starterLine.playerId);
      perf.push(`${win ? "On the mound, " : ""}${pName(w, starterLine.playerId)} ${withDecision(pl, dec)}.`);
    }
  } else if (g.starterId && !featured.has(g.starterId)) {
    perf.push(`${pName(w, g.starterId)} got the start.`);
  }
  if (saver && saver.playerId !== starterLine?.playerId) {
    featured.add(saver.playerId);
    const pl = pitchingLine(saver);
    perf.push(`${pName(w, saver.playerId)} ${pl ? withDecision(pl, "earned the save") : "earned the save"}.`);
  }
  if (g.blownSave && g.blownSaveById) perf.push(`${pName(w, g.blownSaveById)} was charged with a blown save.`);
  const errorGuys = lines.filter((l) => l.tags.includes("COSTLY_ERROR")).map((l) => pName(w, l.playerId));
  if (errorGuys.length) perf.push(`A costly error by ${errorGuys.join(" and ")} hurt.`);
  const defense = lines.filter((l) => l.tags.includes("GREAT_DEFENSE")).map((l) => pName(w, l.playerId));
  if (defense.length) perf.push(`${defense.join(" and ")} made ${defense.length === 1 ? "a standout play" : "standout plays"} in the field.`);
  const performers = sentence(...perf);

  // ------------------------------------------------------------------ flow
  const flow: string[] = [];
  const runs = (n: number) => `${apNumber(n)} run${n === 1 ? "" : "s"}`;
  if (g.comebackDeficit && win) flow.push(c.choose("flow.comeback", [["a", `The ${T} trailed by ${runs(g.comebackDeficit)} before rallying.`], ["b", `It looked bleak when the ${T} fell behind by ${runs(g.comebackDeficit)}. They came all the way back.`]]));
  if (g.blownLeadSize && !win) flow.push(c.choose("flow.blown", [["a", `The ${T} led by ${runs(g.blownLeadSize)} at one point and couldn't hold it.`], ["b", `A ${apNumber(g.blownLeadSize)}-run lead disappeared.`]]));
  if (g.innings > 9) flow.push(`It took ${g.innings} innings to settle.`);
  // Walk-offs are in the lede.
  for (const m of g.moments) {
    switch (m) {
      case "NO_HIT_BID_LATE":
        if (!g.noHitter && g.starterId) flow.push(`${pName(w, g.starterId)} carried a no-hit bid deep into the game before it was broken up.`);
        break;
      case "BENCHES_CLEARED":
        flow.push("Tempers flared and the benches cleared at one point.");
        break;
      case "MANAGER_EJECTED":
        flow.push(`${w.managerName} was ejected.`);
        break;
      case "RAIN_DELAY":
        flow.push("A rain delay interrupted play.");
        break;
      case "POSITION_PLAYER_PITCHED":
        flow.push("A position player took the mound at one point.");
        break;
      case "BULLPEN_GAME":
        flow.push(`It was a bullpen game for the ${T}.`);
        break;
      case "SELLOUT_CROWD":
        flow.push("The ballpark was sold out.");
        break;
      case "RIVALRY_HEAT":
        flow.push("It had the feel of a rivalry game from the first pitch.");
        break;
      default:
        if (MOMENTS[m as keyof typeof MOMENTS]) flow.push(`${MOMENTS[m as keyof typeof MOMENTS]}.`);
    }
  }
  if (g.hits != null && g.opponentHits != null) flow.push(`The ${T} out-hit the ${O} ${g.hits}-${g.opponentHits}.`.replace(/out-hit the (.+) (\d+)-(\d+)\./, (all, o, a, b) => (Number(a) >= Number(b) ? all : `The ${O} out-hit the ${T} ${b}-${a}.`)));
  const flowText = sentence(...flow);

  // ---------------------------------------------------------------- notes
  const notes = g.summary && g.summary.trim().length > 0 ? `From the scorebook notes: ${verbatim(g.summary.trim().replace(/\s+/g, " "))}` : null;

  // -------------------------------------------------------------- context
  const ctxBits: string[] = [];
  const basisNotes: string[] = [];
  if (rec && !post) {
    const sp = streakPhrase(streak);
    if (!ledeHasRecord) ctxBits.push(`The ${T} are ${recordText(rec)}${sp ? `, ${sp}` : ""}.`);
    else if (sp) ctxBits.push(`They're ${sp}.`);
  }
  const div = !post ? divisionContext(w, g.date) : null;
  if (div) {
    ctxBits.push(div.text);
    if (div.note) basisNotes.push(div.note);
  }
  const context = sentence(...ctxBits);

  // ------------------------------------------------------------ storyline
  const ref = storylineRef(w, events);
  const topArc = ref?.arc;
  const storyline = ref
    ? ref.kind === "OPENED"
      ? c.choose("arc.opened", [
          ["a", `It opens a new storyline: ${quotedEnd(ref.arc.title)}`],
          ["b", `A new storyline starts here: ${quotedEnd(ref.arc.title)}`],
        ])
      : ref.kind === "RESOLVED"
        ? c.choose("arc.resolved", [
            ["a", `It also closes the book on ${quotedEnd(ref.arc.title)}`],
            ["b", `With it, ${quoted(ref.arc.title)} comes to an end.`],
          ])
        : c.choose("arc", [
            ["a", `It's the latest chapter in a storyline that's been building: ${quotedEnd(ref.arc.title)}`],
            ["b", `File this one under ${quotedEnd(ref.arc.title)}`],
            ["c", `${quoted(ref.arc.title)} remains the story to watch.`],
          ])
    : null;

  const body = paragraphs(lede, performers, flowText, notes, context, storyline);
  const notable = Math.max(0, ...events.map((e) => e.significance));
  return {
    dedupeKey: `recap:${g.id}#${recapHash(g, rec ?? null, div?.text ?? null, ref ? `${ref.arc.arcKey}:${ref.kind}` : null)}`,
    coreKey: recapHash(g, rec ?? null, null, null),
    date: g.date,
    type: "RECAP",
    headline,
    subheadline,
    body,
    isBreaking: false,
    importance: notable >= 85 ? 4 : notable >= 50 ? 3 : 2,
    outletId: outlet?.id ?? null,
    authorId: author?.id ?? null,
    eventId: null,
    storylineKey: topArc?.arcKey ?? null,
    gameId: g.id,
    templateKey: c.templateKey("recap"),
    playerIds: Array.from(new Set([...featured, ...(pog ? [pog] : [])])),
    contentBasis: "NARRATIVE",
    basisNotes,
    facts: { ...facts, lines: lines.map((l) => ({ ...l, name: pName(w, l.playerId) })), summary: g.summary },
  };
}

/**
 * Hash of what a recap is written from. With all four parts it is the recap's
 * key; with only the game and the record it is the core: a change there gets
 * a new version with a note, while a change in the division line or the
 * storyline link alone updates the live recap in place.
 */
export function recapHash(g: GameRecord, record: { wins: number; losses: number; streak: number } | null, division: string | null, storyline: string | null = null): string {
  const { createdAt: _created, ...rest } = g;
  void _created;
  return stableHash(canonicalJson({ game: rest, record, division, storyline })).slice(0, 10);
}

/** The dedupe key the recap of a game would have now (to spot stale recaps). */
export function expectedRecapKey(w: WriterWorld, g: GameRecord, events: ArcEvent[]): string {
  const rec = w.recordAfter.get(g.id) ?? null;
  const div = g.gameType !== "POSTSEASON" ? divisionContext(w, g.date) : null;
  const ref = storylineRef(w, events);
  return `recap:${g.id}#${recapHash(g, rec, div?.text ?? null, ref ? `${ref.arc.arcKey}:${ref.kind}` : null)}`;
}
