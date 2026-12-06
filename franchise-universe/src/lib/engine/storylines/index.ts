/**
 * Replays a season's events into storyline arcs. Pure and deterministic.
 */
import { DESIGNATION_EXPECTED_PCT } from "@/lib/domain/enums";
import { formatPct } from "@/lib/util/format";
import { polishProse, polishText, stripVerbatim } from "@/lib/util/grammar";
import { ArcBook } from "./book";
import { applyActionEvent, tradeHook } from "./rules-actions";
import { applyPlayerEvent } from "./rules-player";
import { applyTeamEvent, refreshRivalries } from "./rules-team";
import type { ArcContext, ArcEvent, ArcRecord, ReplayResult } from "./types";

export * from "./types";

/** Within a day: events not tied to a game come first, then games in order. */
export function orderEvents(events: readonly ArcEvent[], gameOrder: Map<string, number>): ArcEvent[] {
  return events.slice().sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    const ga = a.gameId != null ? (gameOrder.get(a.gameId) ?? 0) + 1 : 0;
    const gb = b.gameId != null ? (gameOrder.get(b.gameId) ?? 0) + 1 : 0;
    if (ga !== gb) return ga - gb;
    if (a.order !== b.order) return a.order - b.order;
    return a.dedupeKey < b.dedupeKey ? -1 : a.dedupeKey > b.dedupeKey ? 1 : 0;
  });
}

export function replayArcs(events: readonly ArcEvent[], ctx: ArcContext): ReplayResult {
  const book = new ArcBook(ctx);
  for (const e of orderEvents(events, ctx.gameOrder)) {
    book.advanceTo(e.date);
    tradeHook(book, e);
    applyTeamEvent(book, e);
    applyPlayerEvent(book, e);
    applyActionEvent(book, e);
  }
  const end = ctx.seasonEndDate ?? ctx.asOfDate;
  book.advanceTo(end);
  refreshRivalries(book, end);
  if (ctx.seasonEndDate) book.closeSeason(ctx.seasonEndDate, (arc) => seasonVerdict(arc, ctx));
  book.applyOverrides();
  return { arcs: book.all().map(polish), eventArcs: book.eventArcs };
}

function seasonVerdict(arc: ArcRecord, ctx: ArcContext): { title: string; body: string } {
  const T = ctx.team.short;
  const rec = ctx.finalRecord;
  const recText = rec ? `${rec.wins}-${rec.losses}` : "";
  switch (arc.type) {
    case "SEASON_EXPECTATIONS": {
      if (!rec) return { title: "Season over", body: `The season is over.` };
      const p = rec.wins / Math.max(1, rec.wins + rec.losses);
      const expected = DESIGNATION_EXPECTED_PCT[ctx.designation];
      const verdict = p >= expected + 0.03 ? "beat expectations" : p <= expected - 0.03 ? "fell short of expectations" : "landed about where expected";
      return { title: `Final: ${recText}`, body: `The ${T} finished ${recText} (${formatPct(p)}) and ${verdict}.` };
    }
    case "MOMENTUM":
      return { title: "Season ends on a high", body: `The season ended with the winning streak still alive at ${arc.state.length}.` };
    case "SKID":
      return { title: "Season ends on a low", body: `The season ended with the losing streak at ${arc.state.length}.` };
    case "TRADE": {
      const good = Number(arc.state.good ?? 0);
      const bad = Number(arc.state.bad ?? 0);
      const verdict = good >= bad + 2 ? "The trade paid off." : bad >= good + 2 ? "In hindsight, the trade didn't deliver." : good + bad === 0 ? "The acquisition never made much of a mark either way." : "A mixed return on the trade.";
      return { title: "Season verdict", body: `${verdict} (${good} standout performance${good === 1 ? "" : "s"}, ${bad} rough one${bad === 1 ? "" : "s"} on record.)` };
    }
    case "ROOKIE_RISE":
      return { title: "Rookie season complete", body: "The rookie season is in the books. What comes next is a sophomore-year story." };
    case "INJURY":
      return { title: "Season over", body: "The season ended before the return. The recovery carries into the offseason." };
    case "HOT_SEAT":
      return { title: "Season over", body: "The season is over with the hot seat still warm. The offseason decides what happens next." };
    case "PENNANT_RACE":
      return { title: "Race over", body: rec ? `The regular season ended with the ${T} at ${recText}.` : "The regular season is over." };
    case "CONTRACT_YEAR":
      return { title: "Free agency looms", body: "The season ended without an extension. The winter decides." };
    default:
      return { title: "Season over", body: "The season ended with this storyline still open; it closes with the year." };
  }
}

/**
 * Final grammar pass over an arc's generated text (a/an before numbers and
 * names). The user's own words are marked verbatim and come through as typed.
 */
function polish(arc: ArcRecord): ArcRecord {
  return {
    ...arc,
    title: polishText(arc.title),
    description: polishProse(arc.description),
    possibleDevelopments: arc.possibleDevelopments.map(polishText),
    resolutionConditions: polishProse(arc.resolutionConditions),
    developments: arc.developments.map((d) =>
      d.kind === "USER_NOTE" ? { ...d, title: stripVerbatim(d.title), body: stripVerbatim(d.body) } : { ...d, title: polishText(d.title), body: polishProse(d.body) },
    ),
  };
}
