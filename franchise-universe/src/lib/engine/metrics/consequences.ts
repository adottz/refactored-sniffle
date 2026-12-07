/**
 * Narrative consequences of user actions and system events on metrics.
 * Performance is already part of every metric (see compute.ts), so detected
 * game events add nothing here; only decisions and their fallout do.
 * Each change carries its reason and is voided if its event is invalidated.
 */
import { ROLE_RANK, type Role } from "@/lib/domain/enums";
import type { PlayerInfo } from "@/lib/engine/events/types";

export interface MetricChangeDraft {
  metric: string;
  playerId: string | null;
  otherPlayerId: string | null;
  teamId: string | null;
  delta: number;
  reason: string;
  halfLifeDays: number | null;
  /** Stable within the event (combined with the event id for dedupe). */
  slot: string;
}

export interface ConsequenceEvent {
  type: string;
  facts: Record<string, unknown>;
  display: Record<string, unknown>;
  playerIds: string[];
}

export interface ConsequenceWorld {
  players: Map<string, PlayerInfo>;
  userTeamId: string;
  /** Teammates with a FRIENDS or MENTOR relationship, per player. */
  friendsOf: (playerId: string) => string[];
  personalityIntensity: number;
}

const VOLATILE = new Set(["EGO_STAR", "COMPETITIVE_STAR", "YOUNG_AMBITIOUS", "EMOTIONAL"]);

function sensitivity(w: ConsequenceWorld, playerId: string | null): number {
  const p = playerId ? w.players.get(playerId) : undefined;
  const base = 0.5 + w.personalityIntensity / 100; // 0.5 .. 1.5
  return p && VOLATILE.has(p.personality) ? base * 1.4 : p?.personality === "QUIET_PRO" || p?.personality === "VETERAN_MENTOR" ? base * 0.7 : base;
}

function name(w: ConsequenceWorld, id: string | null): string {
  return (id && w.players.get(id)?.name) || "a player";
}

/**
 * Events whose consequences were decided when they happened (a press answer,
 * a conversation, a meeting, a random event) and stored on the event as
 * display.effects. They're applied as stored, so the numbers the user saw at
 * the time are the numbers that count.
 */
export const STORED_EFFECT_TYPES = new Set(["PRESS_CONFERENCE", "PRESS_SKIPPED", "CONVERSATION_RESOLVED", "MEETING_HELD", "RANDOM_EVENT", "PROMISE_MADE"]);

const EFFECT_METRICS = new Set([
  "OWNER_CONFIDENCE",
  "FAN_SENTIMENT",
  "MANAGER_REPUTATION",
  "MEDIA_RELATIONS",
  "PUBLIC_PRESSURE",
  "CLUBHOUSE_CHEMISTRY",
  "PLAYER_MORALE",
  "PLAYER_TRUST",
  "PLAYER_CONFIDENCE",
  "PLAYER_FAN_APPROVAL",
  "RELATIONSHIP",
]);

/** Reads stored effects, dropping anything malformed (a stored effect is data, never trusted blindly). */
export function storedEffects(display: Record<string, unknown>): MetricChangeDraft[] {
  const raw = display.effects;
  if (!Array.isArray(raw)) return [];
  const out: MetricChangeDraft[] = [];
  const slots = new Set<string>();
  for (const r of raw.slice(0, 24)) {
    if (!r || typeof r !== "object") continue;
    const x = r as Record<string, unknown>;
    const slot = typeof x.slot === "string" && x.slot.length <= 80 ? x.slot : null;
    const metric = typeof x.metric === "string" && EFFECT_METRICS.has(x.metric) ? x.metric : null;
    const delta = typeof x.delta === "number" && Number.isFinite(x.delta) ? Math.max(-30, Math.min(30, x.delta)) : null;
    const reason = typeof x.reason === "string" && x.reason.trim() ? x.reason.slice(0, 200) : null;
    if (!slot || !metric || delta == null || !reason || slots.has(slot)) continue;
    const half = x.halfLifeDays == null ? null : typeof x.halfLifeDays === "number" && x.halfLifeDays > 0 ? Math.round(Math.min(x.halfLifeDays, 365)) : undefined;
    if (half === undefined) continue;
    const playerId = typeof x.playerId === "string" ? x.playerId : null;
    const otherPlayerId = typeof x.otherPlayerId === "string" ? x.otherPlayerId : null;
    if (metric.startsWith("PLAYER_") && !playerId) continue;
    if (metric === "RELATIONSHIP" && (!playerId || !otherPlayerId)) continue;
    if (!metric.startsWith("PLAYER_") && metric !== "RELATIONSHIP" && (playerId || otherPlayerId)) continue;
    slots.add(slot);
    out.push({ slot, metric, delta: Math.round(delta * 10) / 10, reason, halfLifeDays: half, playerId, otherPlayerId, teamId: null });
  }
  return out;
}

export function eventConsequences(e: ConsequenceEvent, w: ConsequenceWorld): MetricChangeDraft[] {
  if (STORED_EFFECT_TYPES.has(e.type)) return storedEffects(e.display);
  const out: MetricChangeDraft[] = [];
  const pid = typeof e.facts.playerId === "string" ? e.facts.playerId : (e.playerIds[0] ?? null);
  const add = (slot: string, metric: string, delta: number, reason: string, halfLifeDays: number | null, playerId: string | null = null, otherPlayerId: string | null = null) => {
    if (Math.abs(delta) < 0.5) return;
    out.push({ slot, metric, delta: Math.round(delta * 10) / 10, reason, halfLifeDays, playerId, otherPlayerId, teamId: null });
  };
  const s = sensitivity(w, pid);
  // A commitment to the owner or the GM is between the manager and the front office.
  const toFrontOffice = e.facts.audience === "FRONT_OFFICE";
  switch (e.type) {
    case "PROMISE_KEPT":
      if (toFrontOffice) {
        add("owner", "OWNER_CONFIDENCE", 5, "Kept a commitment to the front office.", 60);
        break;
      }
      if (pid) {
        add("trust", "PLAYER_TRUST", 10 * s, `You kept your promise to ${name(w, pid)}.`, 90, pid);
        add("morale", "PLAYER_MORALE", 5 * s, `Promise kept.`, 21, pid);
      }
      // Reputation is what people outside the room think: only a public promise counts.
      if (e.facts.public === true) add("rep", "MANAGER_REPUTATION", 2, "Kept a public promise.", 60);
      break;
    case "PROMISE_BROKEN":
      if (toFrontOffice) {
        add("owner", "OWNER_CONFIDENCE", -8, "Broke a commitment to the front office.", 90);
        break;
      }
      if (pid) {
        add("trust", "PLAYER_TRUST", -18 * s, `You broke a promise to ${name(w, pid)}.`, 120, pid);
        add("morale", "PLAYER_MORALE", -8 * s, "Promise broken.", 30, pid);
      }
      add("chem", "CLUBHOUSE_CHEMISTRY", -4, "A broken promise went around the clubhouse.", 30);
      if (e.facts.public === true) add("media", "MEDIA_RELATIONS", -3, "The broken promise was public.", 45);
      break;
    case "STATEMENT_CONTRADICTED":
      add("media", "MEDIA_RELATIONS", -6, "Your actions contradicted something you told reporters.", 45);
      add("rep", "MANAGER_REPUTATION", -3, "Credibility questioned.", 60);
      if (pid) add("trust", "PLAYER_TRUST", -6 * s, "You said one thing publicly and did another.", 60, pid);
      break;
    case "ROLE_CHANGED": {
      if (!pid) break;
      const from = String(e.facts.from) as Role;
      const to = String(e.facts.to) as Role;
      const diff = (ROLE_RANK[to] ?? 0) - (ROLE_RANK[from] ?? 0);
      if (diff < 0) {
        add("morale", "PLAYER_MORALE", Math.max(-18, diff * 4) * s, `Moved from a bigger role to a smaller one.`, 30, pid);
        add("trust", "PLAYER_TRUST", Math.max(-10, diff * 2) * s, "Demotion.", 45, pid);
        add("conf", "PLAYER_CONFIDENCE", Math.max(-10, diff * 2.5), "Demotion.", 21, pid);
      } else if (diff > 0) {
        add("morale", "PLAYER_MORALE", Math.min(15, diff * 4) * s, "Earned a bigger role.", 30, pid);
        add("conf", "PLAYER_CONFIDENCE", Math.min(10, diff * 3), "Earned a bigger role.", 30, pid);
        add("trust", "PLAYER_TRUST", Math.min(8, diff * 2), "Earned a bigger role.", 45, pid);
      }
      break;
    }
    case "INJURY_REPORTED":
      if (pid) add("morale", "PLAYER_MORALE", -6, "Injured.", 21, pid);
      break;
    case "CALL_UP":
      if (pid) {
        add("morale", "PLAYER_MORALE", 10, "Called up to the majors.", 30, pid);
        add("conf", "PLAYER_CONFIDENCE", 5, "Called up.", 21, pid);
      }
      break;
    case "SENT_DOWN":
      if (pid) {
        add("morale", "PLAYER_MORALE", -12 * s, "Sent down to the minors.", 30, pid);
        add("conf", "PLAYER_CONFIDENCE", -8, "Sent down.", 30, pid);
      }
      break;
    case "CONTRACT_EXTENDED":
      if (pid) {
        add("morale", "PLAYER_MORALE", 12, "Signed an extension.", 60, pid);
        add("trust", "PLAYER_TRUST", 8, "The club committed long-term.", 120, pid);
        const p = w.players.get(pid);
        if (p && ((p.overall ?? 0) >= 80 || p.role === "ACE" || p.role === "CLOSER")) add("fans", "FAN_SENTIMENT", 3, `${p.name} is staying.`, 30);
      }
      break;
    case "PLAYER_SIGNED":
      if (pid) {
        const p = w.players.get(pid);
        if (p && (p.overall ?? 0) >= 80) add("fans", "FAN_SENTIMENT", 4, `A notable signing: ${p.name}.`, 30);
      }
      break;
    case "TRADE_MADE": {
      const sent = Array.isArray(e.facts.sent) ? (e.facts.sent as string[]) : [];
      const acquired = Array.isArray(e.facts.acquired) ? (e.facts.acquired as string[]) : [];
      for (const gone of sent) {
        for (const friend of w.friendsOf(gone)) {
          if (sent.includes(friend)) continue;
          add(`friend:${friend}:${gone}`, "PLAYER_MORALE", -6 * sensitivity(w, friend), `Lost a close teammate (${name(w, gone)}) in a trade.`, 21, friend, gone);
        }
      }
      const star = acquired.some((id) => (w.players.get(id)?.overall ?? 0) >= 80);
      if (star) add("fans", "FAN_SENTIMENT", e.facts.deadline === true ? 6 : 4, "Fans like the incoming talent.", 30);
      if (acquired.length) add("chem", "CLUBHOUSE_CHEMISTRY", sent.length >= 2 ? -2 : 0, "Roster churn.", 14);
      break;
    }
    case "PLAYER_RELEASED":
      if (pid) for (const friend of w.friendsOf(pid)) add(`friend:${friend}`, "PLAYER_MORALE", -4 * sensitivity(w, friend), `A close teammate (${name(w, pid)}) was released.`, 21, friend, pid);
      break;
    case "RETIREMENT":
      add("chem", "CLUBHOUSE_CHEMISTRY", 1, "A send-off brings the room together.", 14);
      break;
    case "RUMOR_STARTED":
      if (pid && e.facts.direction === "SHOPPING") add("morale", "PLAYER_MORALE", -4 * s, "Trade rumors are distracting.", 14, pid);
      break;
    case "RUMOR_RESOLVED":
      if (pid && (e.facts.status === "STAYED" || e.facts.status === "FADED" || e.facts.status === "FALSE")) add("morale", "PLAYER_MORALE", 3, "The rumors died down.", 14, pid);
      break;
    case "CLINCH_MARKED":
      add("fans", "FAN_SENTIMENT", 8, String(e.display.title ?? "Clinched"), 45);
      add("owner", "OWNER_CONFIDENCE", 8, String(e.display.title ?? "Clinched"), 90);
      break;
  }
  return out;
}
