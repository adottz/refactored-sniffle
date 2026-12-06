/**
 * Storyline spotlights: a piece about an arc itself (how it started, how it
 * has developed, what to watch), written when an arc opens big or escalates.
 * The text is assembled from the arc's own developments, which the storyline
 * engine wrote from logged facts.
 */
import { IMPORTANCE_LABELS, STORYLINE_STATUSES, type StorylineStatus } from "@/lib/domain/enums";
import type { ArcRecord } from "@/lib/engine/storylines/types";
import { formatLong, formatShort } from "@/lib/util/dates";
import { chooseAuthor } from "./authors";
import { Composer, paragraphs, recentParts } from "./compose";
import { joinList } from "./phrases";
import type { ArticleDraft, WriterWorld } from "./types";
import { signOff } from "./voice";

/** Words that start a "what to watch" item and are safe to lowercase mid-sentence. */
const COMMON_STARTS = new Set(["a", "an", "the", "another", "more", "it", "regular", "free", "consistent", "frustration", "reporters", "tributes", "lower-leverage", "award-race", "who", "what", "one", "two", "three"]);

/** Lowercases the first letter only when the item starts with a common word, never a name. */
export function lowerFirst(text: string): string {
  const first = text.split(/\s+/)[0] ?? "";
  return COMMON_STARTS.has(first.toLowerCase()) ? text[0].toLowerCase() + text.slice(1) : text;
}

export function writeArcSpotlight(w: WriterWorld, arc: ArcRecord, date: string): ArticleDraft | null {
  const devs = arc.developments.filter((d) => d.date <= date);
  if (!devs.length) return null;
  const c = new Composer(["spotlight", w.seed, arc.arcKey, arc.status, arc.importance], recentParts(w.recentTemplateKeys));
  const type = arc.type === "HOT_SEAT" || arc.type === "CREDIBILITY" || arc.type === "SKID" ? "OPINION" : "FEATURE";
  const { outlet, author } = chooseAuthor(w, type, c.rng, { personalities: ["STORYTELLER", "SKEPTIC", "OLD_SCHOOL"] });
  const status = STORYLINE_STATUSES[arc.status as StorylineStatus] ?? arc.status;
  const headline = c.choose("spot.hl", [
    ["a", `Storyline Spotlight: ${arc.title}`],
    ["b", `${arc.title}: How We Got Here`],
    arc.status === "ESCALATING" ? ["c", `${arc.title}: The Story Is Getting Bigger`] : null,
  ]);
  const opening = devs[0];
  const recent = devs.slice(-3).filter((d) => d !== opening);
  const timeline = recent.map((d) => `${formatShort(d.date)}: ${d.body}`);
  const watch = arc.possibleDevelopments.slice(0, 3);
  const body = paragraphs(
    arc.description,
    `It started on ${formatLong(opening.date)}. ${opening.body}`,
    timeline.length ? `Since then:\n${timeline.join("\n")}` : null,
    `Where it stands: ${status.toLowerCase()}, ${(IMPORTANCE_LABELS[arc.importance] ?? "notable").toLowerCase()} importance. Direction: ${arc.direction.toLowerCase()}.`,
    watch.length ? `What to watch: ${joinList(watch.map((x) => lowerFirst(x.replace(/\.$/, ""))))}.` : null,
    signOff(c, author, { mood: 0 }),
  );
  return {
    dedupeKey: `spotlight:${arc.arcKey}:${arc.status}:${arc.importance}`,
    date,
    type,
    headline,
    subheadline: `${status} · ${IMPORTANCE_LABELS[arc.importance] ?? ""}`.trim(),
    body,
    isBreaking: false,
    importance: Math.min(4, arc.importance),
    outletId: outlet?.id ?? null,
    authorId: author?.id ?? null,
    eventId: null,
    storylineKey: arc.arcKey,
    gameId: null,
    templateKey: c.templateKey("spotlight"),
    playerIds: arc.playerIds,
    contentBasis: "NARRATIVE",
    basisNotes: [],
    facts: { arcKey: arc.arcKey, title: arc.title, status: arc.status, importance: arc.importance, developments: devs.map((d) => ({ date: d.date, title: d.title, body: d.body })) },
  };
}
