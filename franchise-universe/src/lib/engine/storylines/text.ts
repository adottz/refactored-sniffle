/**
 * Small text helpers for arc writing. Player text never uses pronouns: names,
 * positions and roles carry the sentence, so nothing is assumed about anyone.
 */
import { MILESTONE_STAT_LABEL, type MilestoneStat } from "@/lib/stats/players";
import { apNumber, numberWord } from "@/lib/util/format";
import { verbatim } from "@/lib/util/grammar";
import { createRng, type Rng } from "@/lib/util/rng";
import type { ArcContext, ArcEvent } from "./types";

export function rngFor(event: ArcEvent, salt: string): Rng {
  return createRng("arc", event.dedupeKey, event.factsHash, salt);
}

export function pick<T>(rng: Rng, items: readonly T[]): T {
  return rng.pick(items);
}

export interface PlayerText {
  id: string;
  name: string;
  last: string;
  /** "the rookie", "the right fielder", "the closer"... */
  role: string;
  isRookie: boolean;
  isPitcher: boolean;
}

const POSITION_NOUN: Record<string, string> = {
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

export function playerText(ctx: ArcContext, id: string, fallback?: unknown): PlayerText {
  const p = ctx.players.get(id);
  const fb = (fallback ?? {}) as { name?: string; lastName?: string };
  const name = p?.name ?? fb.name ?? "A player";
  const last = p?.lastName ?? fb.lastName ?? name.split(" ").pop() ?? name;
  const isPitcher = p ? p.position === "SP" || p.position === "RP" : false;
  let role = p ? (POSITION_NOUN[p.position] ?? "player") : "player";
  if (p?.role === "CLOSER") role = "closer";
  else if (p?.role === "ACE") role = "ace";
  if (p?.isRookie) role = isPitcher ? (p.position === "SP" ? "rookie starter" : "rookie reliever") : "rookie";
  return { id, name, last, role, isRookie: Boolean(p?.isRookie || p?.isProspect), isPitcher };
}

export function teamShort(ctx: ArcContext): string {
  return ctx.team.short;
}

export function opponentName(display: Record<string, unknown>, key = "opponent"): string {
  const o = display[key] as { short?: string; name?: string } | undefined;
  return o?.short ?? o?.name ?? "their opponent";
}

export function str(display: Record<string, unknown>, key: string, fallback = ""): string {
  const v = display[key];
  return v == null ? fallback : String(v);
}

/** Free text the user typed: marked so the grammar pass leaves it verbatim. */
export function userText(display: Record<string, unknown>, key: string, fallback = ""): string {
  const v = display[key];
  return typeof v === "string" && v.trim() ? verbatim(v.trim()) : fallback;
}

export function num(facts: Record<string, unknown>, key: string): number {
  const v = facts[key];
  return typeof v === "number" ? v : Number(v ?? 0);
}

export function statPhrase(stat: MilestoneStat, n: number): string {
  const l = MILESTONE_STAT_LABEL[stat];
  return `${n.toLocaleString("en-US")} ${n === 1 ? l.singular : l.plural}`;
}

export function statNoun(stat: MilestoneStat, n: number): string {
  const l = MILESTONE_STAT_LABEL[stat];
  return n === 1 ? l.singular : l.plural;
}

export { apNumber, numberWord };

/** "won 7 straight" style with AP numbers. */
export function straight(n: number): string {
  return `${apNumber(n)} straight`;
}

export function capitalize(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}
