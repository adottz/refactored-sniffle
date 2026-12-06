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
import type { ArticleDraft, WriterWorld } from "./types";
import { signOff } from "./voice";

export function writeArcSpotlight(w: WriterWorld, arc: ArcRecord, date: string): ArticleDraft | null {
  const devs = arc.developments.filter((d) => d.date <= date);
  if (!devs.length) return null;
  const c = new Composer(["spotlight", w.seed, arc.arcKey, arc.status, arc.importance], recentParts(w.recentTemplateKeys));
  const type = arc.type === "HOT_SEAT" || arc.type === "CREDIBILITY" || arc.type === "SKID" ? "OPINION" : "FEATURE";
  const { outlet, author } = chooseAuthor(w, type, c.rng, { personalities: ["STORYTELLER", "SKEPTIC", "OLD_SCHOOL"] });
  const status = STORYLINE_STATUSES[arc.status as StorylineStatus] ?? arc.status;
  // A title that already has a colon gets a dash, never a second colon.
  const sep = arc.title.includes(":") ? " —" : ":";
  const headline = c.choose("spot.hl", [
    ["a", `Storyline Spotlight${sep} ${arc.title}`],
    ["b", `${arc.title}${sep} How We Got Here`],
    arc.status === "ESCALATING" ? ["c", `${arc.title}${sep} The Story Is Getting Bigger`] : null,
  ]);
  const opening = devs[0];
  // What the description already says isn't repeated in the timeline.
  const recent = devs.slice(-3).filter((d) => d !== opening && d.body.trim() !== arc.description.trim());
  const timeline = recent.map((d) => `${formatShort(d.date)}: ${d.body}`);
  const watch = arc.possibleDevelopments.slice(0, 3);
  // The opening often is the description: say it once.
  const sameStart = opening.body.trim() === arc.description.trim();
  const body = paragraphs(
    arc.description,
    sameStart ? `It started on ${formatLong(opening.date)}.` : `It started on ${formatLong(opening.date)}. ${opening.body}`,
    timeline.length ? `Since then:\n${timeline.join("\n")}` : null,
    `Where it stands: ${status.toLowerCase()}, ${(IMPORTANCE_LABELS[arc.importance] ?? "notable").toLowerCase()} importance. Direction: ${arc.direction.toLowerCase()}.`,
    watch.length ? `What to watch:\n${watch.map((x) => `• ${x.replace(/\.$/, "")}`).join("\n")}` : null,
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
