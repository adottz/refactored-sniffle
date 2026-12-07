/**
 * The arc book: holds arcs while events are replayed, and applies the shared
 * rules (dormancy, fading, user overrides, season end) so the per-event rules
 * only decide what happened.
 */
import { addDays, diffDays } from "@/lib/util/dates";
import { clamp } from "@/lib/util/format";
import { OPEN_STATUSES, isPrivateArc, isPrivateEvent, type ArcContext, type ArcEvent, type ArcRecord, type DevKind, type DevRecord } from "./types";

export interface OpenSpec {
  key: string;
  type: string;
  title: string;
  description: string;
  importance: number;
  status?: "DEVELOPING" | "ACTIVE" | "ESCALATING";
  direction: string;
  possible: string[];
  resolution: string;
  state?: Record<string, unknown>;
  playerIds?: string[];
  teamIds?: string[];
  dormantDays?: number | null;
  fadeDays?: number | null;
  seasonScoped?: boolean;
  devTitle: string;
  devBody: string;
}

export interface DevSpec {
  kind: DevKind;
  title: string;
  body: string;
  status?: string;
  importance?: number;
  direction?: string;
  /** New arc title (arcs are retitled as they evolve). */
  arcTitle?: string;
  description?: string;
  possible?: string[];
  resolution?: string;
  state?: Record<string, unknown>;
  addPlayerIds?: string[];
  addTeamIds?: string[];
}

export class ArcBook {
  private arcs = new Map<string, ArcRecord>();
  private lastActive = new Map<string, string>();
  private dormantSince = new Map<string, string>();
  readonly eventArcs = new Map<string, string[]>();
  /** Scratch memory for rules that look back at earlier events. */
  readonly memo = new Map<string, unknown>();

  constructor(readonly ctx: ArcContext) {}

  get(key: string): ArcRecord | undefined {
    return this.arcs.get(key);
  }

  isOpen(key: string): boolean {
    const a = this.arcs.get(key);
    return Boolean(a && OPEN_STATUSES.has(a.status));
  }

  all(): ArcRecord[] {
    return Array.from(this.arcs.values());
  }

  openArcs(filter?: (a: ArcRecord) => boolean): ArcRecord[] {
    return this.all().filter((a) => OPEN_STATUSES.has(a.status) && (!filter || filter(a)));
  }

  /** True when the user closed this arc before the event's date. */
  private blockedByOverride(key: string, date: string): boolean {
    const o = this.ctx.overrides.get(key);
    return Boolean(o && date > o.date);
  }

  private link(event: ArcEvent | null, key: string) {
    if (!event) return;
    const list = this.eventArcs.get(event.id) ?? [];
    if (!list.includes(key)) list.push(key);
    this.eventArcs.set(event.id, list);
  }

  private devKey(key: string, event: ArcEvent | null, suffix: string): string {
    return event ? `auto:${key}:${event.dedupeKey}:${event.factsHash}${suffix}` : `auto:${key}:${suffix}`;
  }

  /**
   * Opens an arc, or develops it if it already exists and is open. An arc
   * born from a private event is private, whatever the rule asked for.
   */
  open(event: ArcEvent, spec: OpenSpec): ArcRecord | null {
    if (this.blockedByOverride(spec.key, event.date)) return null;
    const priv = isPrivateEvent(event);
    const existing = this.arcs.get(spec.key);
    if (existing) {
      // An arc key is opened once. A closed arc stays closed; an open one develops.
      if (!OPEN_STATUSES.has(existing.status)) return null;
      this.develop(event, spec.key, {
        kind: "UPDATE",
        title: spec.devTitle,
        body: spec.devBody,
        importance: Math.max(existing.importance, spec.importance),
        status: spec.status,
        direction: spec.direction,
        arcTitle: spec.title,
        description: spec.description,
        possible: spec.possible,
        state: spec.state,
        addPlayerIds: spec.playerIds,
        addTeamIds: spec.teamIds,
      });
      return existing;
    }
    const status = spec.status ?? "DEVELOPING";
    const importance = clamp(Math.round(spec.importance), 1, 5);
    const dev: DevRecord = {
      dedupeKey: this.devKey(spec.key, event, ""),
      eventId: event.id,
      date: event.date,
      kind: "OPENED",
      title: spec.devTitle,
      body: spec.devBody,
      statusAfter: status,
      importanceAfter: importance,
      directionAfter: spec.direction,
      ...(priv ? { private: true } : {}),
    };
    const arc: ArcRecord = {
      arcKey: spec.key,
      type: spec.type,
      title: spec.title,
      description: spec.description,
      importance,
      status,
      direction: spec.direction,
      possibleDevelopments: spec.possible,
      resolutionConditions: spec.resolution,
      createdDate: event.date,
      lastDevelopmentDate: event.date,
      resolvedDate: null,
      state: priv ? { ...spec.state, private: true } : (spec.state ?? {}),
      playerIds: unique(spec.playerIds ?? []),
      teamIds: unique(spec.teamIds ?? []),
      developments: [dev],
      dormantDays: spec.dormantDays === undefined ? 10 : spec.dormantDays,
      fadeDays: spec.fadeDays === undefined ? 14 : spec.fadeDays,
      seasonScoped: spec.seasonScoped ?? true,
    };
    this.arcs.set(spec.key, arc);
    this.lastActive.set(spec.key, event.date);
    this.link(event, spec.key);
    return arc;
  }

  develop(event: ArcEvent, key: string, spec: DevSpec): boolean {
    const arc = this.arcs.get(key);
    if (!arc || !OPEN_STATUSES.has(arc.status)) return false;
    if (this.blockedByOverride(key, event.date)) return false;
    if (isPrivateEvent(event) && !isPrivateArc(arc)) return this.privateNote(event, arc, spec);
    const wasDormant = arc.status === "DORMANT";
    const dedupeKey = this.devKey(key, event, spec.kind === "RESOLVED" ? ":resolved" : "");
    if (arc.developments.some((d) => d.dedupeKey === dedupeKey)) return false;
    const resolved = spec.kind === "RESOLVED";
    const status = resolved ? "RESOLVED" : (spec.status ?? (wasDormant ? "ACTIVE" : arc.status));
    const importance = clamp(Math.round(spec.importance ?? arc.importance), 1, 5);
    const direction = spec.direction ?? arc.direction;
    arc.developments.push({
      dedupeKey,
      eventId: event.id,
      date: event.date,
      kind: spec.kind,
      title: spec.title,
      body: spec.body,
      statusAfter: status,
      importanceAfter: importance,
      directionAfter: direction,
      ...(isPrivateEvent(event) ? { private: true } : {}),
    });
    arc.status = status;
    arc.importance = importance;
    arc.direction = direction;
    arc.lastDevelopmentDate = event.date;
    if (spec.arcTitle) arc.title = spec.arcTitle;
    if (spec.description) arc.description = spec.description;
    if (spec.possible) arc.possibleDevelopments = spec.possible;
    if (spec.resolution) arc.resolutionConditions = spec.resolution;
    if (spec.state) arc.state = { ...arc.state, ...spec.state };
    if (spec.addPlayerIds) arc.playerIds = unique([...arc.playerIds, ...spec.addPlayerIds]);
    if (spec.addTeamIds) arc.teamIds = unique([...arc.teamIds, ...spec.addTeamIds]);
    if (resolved) {
      arc.resolvedDate = event.date;
      arc.possibleDevelopments = [];
    }
    this.lastActive.set(key, event.date);
    this.dormantSince.delete(key);
    this.link(event, key);
    return true;
  }

  /**
   * Something private touched a public arc: the user gets the note in the
   * arc's timeline, but nothing reporters can see changes. The arc keeps its
   * status, importance, direction, title, links and dormancy clock, and it
   * can't be resolved or escalated this way.
   */
  private privateNote(event: ArcEvent, arc: ArcRecord, spec: DevSpec): boolean {
    const dedupeKey = this.devKey(arc.arcKey, event, ":private");
    if (arc.developments.some((d) => d.dedupeKey === dedupeKey)) return false;
    arc.developments.push({
      dedupeKey,
      eventId: event.id,
      date: event.date,
      kind: spec.kind === "RESOLVED" || spec.kind === "ESCALATED" ? "UPDATE" : spec.kind,
      title: spec.title,
      body: spec.body,
      statusAfter: arc.status,
      importanceAfter: arc.importance,
      directionAfter: arc.direction,
      private: true,
    });
    if (event.date > arc.lastDevelopmentDate) arc.lastDevelopmentDate = event.date;
    this.link(event, arc.arcKey);
    return true;
  }

  resolve(event: ArcEvent, key: string, spec: Omit<DevSpec, "kind">): boolean {
    return this.develop(event, key, { ...spec, kind: "RESOLVED" });
  }

  /** Applies dormancy and fading for every open arc up to `date`. */
  advanceTo(date: string) {
    for (const arc of this.arcs.values()) {
      if (!OPEN_STATUSES.has(arc.status)) continue;
      const last = this.lastActive.get(arc.arcKey) ?? arc.lastDevelopmentDate;
      if (arc.status !== "DORMANT" && arc.dormantDays != null && diffDays(last, date) > arc.dormantDays) {
        const at = addDays(last, arc.dormantDays);
        if (this.blockedByOverride(arc.arcKey, at)) continue;
        arc.developments.push({
          dedupeKey: `auto:${arc.arcKey}:dormant:${at}`,
          eventId: null,
          date: at,
          kind: "DORMANT",
          title: "Gone quiet",
          body: dormantText(arc),
          statusAfter: "DORMANT",
          importanceAfter: Math.max(1, arc.importance - 1),
          directionAfter: arc.direction,
        });
        arc.status = "DORMANT";
        arc.importance = Math.max(1, arc.importance - 1);
        arc.lastDevelopmentDate = at;
        this.dormantSince.set(arc.arcKey, at);
      }
      const since = this.dormantSince.get(arc.arcKey);
      if (arc.status === "DORMANT" && since && arc.fadeDays != null && diffDays(since, date) > arc.fadeDays) {
        const at = addDays(since, arc.fadeDays);
        if (this.blockedByOverride(arc.arcKey, at)) continue;
        arc.developments.push({
          dedupeKey: `auto:${arc.arcKey}:faded:${at}`,
          eventId: null,
          date: at,
          kind: "RESOLVED",
          title: "Faded away",
          body: fadedText(arc),
          statusAfter: "RESOLVED",
          importanceAfter: arc.importance,
          directionAfter: arc.direction,
        });
        arc.status = "RESOLVED";
        arc.resolvedDate = at;
        arc.lastDevelopmentDate = at;
        arc.possibleDevelopments = [];
      }
    }
  }

  /** Closes the season's open arcs on the season's last day. */
  closeSeason(date: string, verdict: (arc: ArcRecord) => { title: string; body: string }) {
    for (const arc of this.arcs.values()) {
      if (!arc.seasonScoped || !OPEN_STATUSES.has(arc.status)) continue;
      if (this.blockedByOverride(arc.arcKey, date)) continue;
      const v = verdict(arc);
      arc.developments.push({
        dedupeKey: `auto:${arc.arcKey}:season-end`,
        eventId: null,
        date,
        kind: "RESOLVED",
        title: v.title,
        body: v.body,
        statusAfter: "RESOLVED",
        importanceAfter: arc.importance,
        directionAfter: arc.direction,
      });
      arc.status = "RESOLVED";
      arc.resolvedDate = date;
      arc.lastDevelopmentDate = date;
      arc.possibleDevelopments = [];
    }
  }

  /** Final pass: user overrides win. */
  applyOverrides() {
    for (const [key, o] of this.ctx.overrides) {
      const arc = this.arcs.get(key);
      if (!arc) continue;
      if (o.status === "RESOLVED" && OPEN_STATUSES.has(arc.status)) {
        arc.status = "RESOLVED";
        arc.resolvedDate = o.date;
        arc.possibleDevelopments = [];
      }
    }
  }
}

function unique(ids: string[]): string[] {
  return Array.from(new Set(ids.filter(Boolean)));
}

function dormantText(arc: ArcRecord): string {
  switch (arc.type) {
    case "SLUMP":
    case "PITCHING_SLUMP":
      return "No new signs either way lately. The slump talk has quieted, though nobody is calling it over yet.";
    case "BREAKOUT":
    case "HOT_STREAK":
    case "ROOKIE_RISE":
      return "The production that started this conversation has cooled off for now, and the buzz has quieted with it.";
    case "BULLPEN":
    case "CLOSER":
      return "The late innings have been quiet lately. No new blown leads to add to the file.";
    case "RIVALRY":
      return "The two clubs have gone their separate ways for now. This one will pick back up the next time they meet.";
    default:
      return "Nothing new has happened on this front lately, so the storyline has gone quiet for now.";
  }
}

function fadedText(arc: ArcRecord): string {
  switch (arc.type) {
    case "SLUMP":
    case "PITCHING_SLUMP":
      return "Enough time has passed without a new low that the slump storyline has run its course.";
    case "BREAKOUT":
    case "HOT_STREAK":
      return "The hot stretch is now a memory. It stays in the record books, but it isn't the story anymore.";
    default:
      return "With nothing new in weeks, this storyline has faded into the background.";
  }
}
