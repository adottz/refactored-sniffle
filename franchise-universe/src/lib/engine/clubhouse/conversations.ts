/**
 * Clubhouse conversations: private talks between the manager and a player.
 *
 * Players ask for one when something happened to them that the universe knows
 * about (a demotion, a slump the engine detected, trade rumors, being called
 * out at the podium, a broken promise, friction with a teammate, a contract
 * year), and the manager can start one with anyone. The player's lines are
 * fiction in the universe; the situation they react to is always a logged or
 * derived fact, never an invented one.
 *
 * The manager answers with a prepared reply or their own words. How it lands
 * depends on the approach, the player's personality and how much the player
 * trusts the manager. A promise is remembered and later judged against what
 * actually happened. Conversations are private: nothing is published.
 *
 * Pure: the same world and the same reply give the same result.
 */
import { ROLES, ROLE_RANK, type Role } from "@/lib/domain/enums";
import type { PlayerInfo } from "@/lib/engine/events/types";
import type { MetricChangeDraft } from "@/lib/engine/metrics/consequences";
import type { ArcEvent } from "@/lib/engine/storylines/types";
import { addDays, diffDays, formatMonthDay } from "@/lib/util/dates";
import { createRng, type Rng } from "@/lib/util/rng";
import { lastName, playerName, type ArcLite, type InteractionWorld } from "../interactions/world";
import { pressAnswers } from "../press/display";

export const CONVERSATION_TYPES = {
  ROLE_FRUSTRATION: "Unhappy about a role change",
  PLAYING_TIME: "Wants more playing time",
  SLUMP: "Struggling",
  TRADE_WORRY: "Worried about trade rumors",
  CRITICISM_FALLOUT: "Called out publicly",
  TEAMMATE_CONFLICT: "Friction with a teammate",
  CONTRACT: "Contract year",
  BROKEN_PROMISE: "A broken promise",
  MENTOR: "Wants to mentor a young player",
  CHECK_IN: "Checking in",
  PRAISE: "Credit where it's due",
} as const;
export type ConversationType = keyof typeof CONVERSATION_TYPES;

/** Types the manager can start from a player's page. */
export const MANAGER_STARTED_TYPES: ConversationType[] = ["CHECK_IN", "PRAISE", "PLAYING_TIME", "SLUMP", "TEAMMATE_CONFLICT"];

export const APPROACHES = {
  SUPPORTIVE: "Supportive",
  HONEST: "Honest",
  FIRM: "Firm",
  PROMISE: "Make a promise",
  DISMISSIVE: "Dismissive",
  CHALLENGE: "Challenge",
  HUMOR: "Keep it light",
} as const;
export type Approach = keyof typeof APPROACHES;

/** Claims a conversation promise can carry: the first three are checked against logged facts; OTHER you mark yourself. */
export const PROMISE_CLAIMS = ["MORE_PLAYING_TIME", "ROLE_ASSURANCE", "NO_TRADE", "OTHER"] as const;
export type PromiseClaim = (typeof PROMISE_CLAIMS)[number];

/** A promise the manager makes: the claim the engine can check, and how long it has. */
export interface PromiseSpec {
  claim: PromiseClaim;
  dueDays: number;
}

export interface ConversationOption {
  id: string;
  approach: Approach;
  text: string;
  promise: PromiseSpec | null;
}

export interface ConversationPlan {
  dedupeKey: string;
  type: ConversationType;
  playerId: string;
  subjectPlayerId: string | null;
  title: string;
  /** What the player says to open (fiction), or how the player answers when the manager starts it. */
  opening: string;
  /** The facts behind it, in plain words. */
  context: string;
  options: ConversationOption[];
  storylineKey: string | null;
  /** The event it reacts to; if that event is corrected away, a waiting conversation is withdrawn. */
  sourceKey: string | null;
  date: string;
  expiresOn: string;
  startedBy: "PLAYER" | "MANAGER";
}

export const CONVERSATION_EXPIRY_DAYS = 3;
export const MAX_PENDING_CONVERSATIONS = 3;
/** Days before a player who just talked with the manager asks again (urgent matters excepted). */
const COOLDOWN_DAYS = 5;

/** What a conversation was about, for storyline notes ("sat down with X about ..."). */
export function conversationTopic(type: ConversationType, subjectName: string | null): string | null {
  switch (type) {
    case "ROLE_FRUSTRATION":
      return "the role change";
    case "PLAYING_TIME":
      return "playing time";
    case "SLUMP":
      return "the rough stretch";
    case "TRADE_WORRY":
      return "the trade rumors";
    case "CRITICISM_FALLOUT":
      return "what was said at the press conference";
    case "TEAMMATE_CONFLICT":
      return subjectName ? `the friction with ${subjectName}` : "the friction with a teammate";
    case "CONTRACT":
      return "a contract extension";
    case "BROKEN_PROMISE":
      return "the broken promise";
    case "MENTOR":
      return subjectName ? `looking after ${subjectName}` : "mentoring a young player";
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Situations

interface Situation {
  type: ConversationType;
  playerId: string;
  subjectPlayerId?: string | null;
  priority: number;
  anchor: string;
  context: string;
  storylineKey?: string | null;
  sourceKey?: string | null;
  /** Extra words the opening can use (a quoted promise, a teammate's name). */
  detail?: string | null;
  /** The promise was made in public (at a press conference). */
  publicPromise?: boolean;
  /** A hot stretch was logged (for praise). */
  hot?: boolean;
}

const CLUBHOUSE = new Set(["ACTIVE", "INJURED"]);
/** Detected slumps a player would bring up. A single rough outing isn't one. */
const SLUMPS = new Set(["PLAYER_SLUMP", "HITLESS_SLUMP", "POOR_START_STREAK", "CLOSER_STRUGGLES"]);
/** What the manager can bring up: a slump, or one bad night. */
const ROUGH_PATCH = new Set([...SLUMPS, "ROUGH_START", "BLOWN_SAVE"]);
const HOT = new Set(["PLAYER_HOT", "HITTING_STREAK", "MULTI_HR_GAME", "BIG_HITTING_GAME", "HR_BURST", "POWER_PACE", "ACE_FORM", "QS_STREAK", "DOMINANT_START", "SCORELESS_STREAK", "SAVE_STREAK", "CARRYING_TEAM", "CLUTCH_RUN", "SLUMP_BROKEN", "CYCLE", "GRAND_SLAM", "NO_HITTER", "DEFENSIVE_GEM", "MILESTONE_REACHED", "SEASON_MILESTONE"]);
const HUNGRY = new Set(["YOUNG_AMBITIOUS", "EGO_STAR", "COMPETITIVE_STAR", "EMOTIONAL", "MEDIA_DARLING"]);
const SMALL_ROLES = new Set(["BENCH", "DEPTH", "LONG_RELIEF", "MIDDLE_RELIEF", "PLATOON"]);

function inClubhouse(w: InteractionWorld, id: string | null | undefined): id is string {
  const p = id ? w.players.get(id) : undefined;
  return Boolean(p && CLUBHOUSE.has(p.rosterStatus));
}

function recentEvents(w: InteractionWorld, days: number, types?: Set<string>): ArcEvent[] {
  const from = addDays(w.date, -days);
  return w.events.filter((e) => e.date >= from && e.date <= w.date && (!types || types.has(e.type)));
}

/** The player an event is about: the playerId fact, else its first player. */
function pidOf(e: ArcEvent): string | null {
  const v = e.facts.playerId;
  return typeof v === "string" ? v : (e.playerIds[0] ?? null);
}

/** The most important open public storyline about a player (optionally of some types, or with a second player). */
function arcFor(w: InteractionWorld, playerId: string, types?: string[], withPlayer?: string): string | null {
  const ok = (a: ArcLite) => !a.private && a.playerIds.includes(playerId) && (!types || types.includes(a.type)) && (!withPlayer || a.playerIds.includes(withPlayer));
  return w.arcs.filter(ok).sort((a, b) => b.importance - a.importance)[0]?.arcKey ?? null;
}

/** A private storyline with this player (friction after a talk that went badly), which a good talk can settle. */
function privateArcFor(w: InteractionWorld, playerId: string): string | null {
  return w.arcs.filter((a) => a.private && a.type === "CLUBHOUSE" && a.playerIds.includes(playerId)).sort((a, b) => b.importance - a.importance)[0]?.arcKey ?? null;
}

/** The words to quote back: all of them when short, else the first sentence when that's short; never cut mid-sentence. */
function quotable(text: string, max = 160): string | null {
  const t = text.trim();
  if (!t) return null;
  if (t.length <= max) return t;
  const first = t.match(/^.+?[.!?](?=\s|$)/)?.[0];
  return first && first.length <= max ? first : null;
}

function situations(w: InteractionWorld): Situation[] {
  const out: Situation[] = [];
  const name = (id: string) => playerName(w, id);

  // A promise the engine found broken (or the user marked broken).
  for (const e of recentEvents(w, 5, new Set(["PROMISE_BROKEN"]))) {
    // A commitment to the front office (extending a player, say) was never made to the player.
    if (e.facts.audience === "FRONT_OFFICE") continue;
    const p = pidOf(e);
    if (!inClubhouse(w, p)) continue;
    const words = typeof e.display.text === "string" ? e.display.text : "";
    const note = typeof e.display.note === "string" && e.display.note !== "Marked by you." ? e.display.note : null;
    out.push({
      type: "BROKEN_PROMISE",
      playerId: p,
      priority: 100,
      anchor: String(e.facts.memoryId ?? e.dedupeKey),
      context: note ? `A promise to ${name(p)} wasn't kept. ${note}` : `A promise to ${name(p)} wasn't kept.`,
      detail: quotable(words),
      publicPromise: e.facts.public === true,
      sourceKey: e.dedupeKey,
      storylineKey: privateArcFor(w, p) ?? arcFor(w, p),
    });
  }
  // Called out at the podium (once per player per conference).
  for (const e of recentEvents(w, 3, new Set(["PRESS_CONFERENCE"]))) {
    const seen = new Set<string>();
    for (const a of pressAnswers(e)) {
      const crit = a.claims.find((c) => c.claim === "PUBLIC_CRITICISM" && c.playerId);
      if (!crit?.playerId || seen.has(crit.playerId) || !inClubhouse(w, crit.playerId)) continue;
      seen.add(crit.playerId);
      out.push({ type: "CRITICISM_FALLOUT", playerId: crit.playerId, priority: 90, anchor: e.dedupeKey, context: `You criticized ${name(crit.playerId)} at a press conference on ${formatMonthDay(e.date)}.`, sourceKey: e.dedupeKey, storylineKey: arcFor(w, crit.playerId) });
    }
  }
  // A demotion.
  for (const e of recentEvents(w, 7, new Set(["ROLE_CHANGED"]))) {
    const p = pidOf(e);
    if (!inClubhouse(w, p)) continue;
    const from = String(e.facts.from) as Role;
    const to = String(e.facts.to) as Role;
    if ((ROLE_RANK[to] ?? 0) >= (ROLE_RANK[from] ?? 0)) continue;
    out.push({ type: "ROLE_FRUSTRATION", playerId: p, priority: 80, anchor: e.dedupeKey, context: `${name(p)} moved from ${ROLES[from] ?? from} to ${ROLES[to] ?? to} on ${formatMonthDay(e.date)}.`, sourceKey: e.dedupeKey, storylineKey: `role:${w.seasonId}:${p}` });
  }
  // Trade rumors about the player (unconfirmed by definition).
  for (const r of w.rumors) {
    if (r.direction !== "SHOPPING" || r.credibility < 50 || !inClubhouse(w, r.playerId) || diffDays(r.lastUpdate, w.date) > 7) continue;
    out.push({ type: "TRADE_WORRY", playerId: r.playerId, priority: 70, anchor: `rumor:${r.id}`, context: `${name(r.playerId)} has been the subject of trade rumors since ${formatMonthDay(r.date)}. They're rumors, not confirmed.`, storylineKey: arcFor(w, r.playerId, ["TRADE_RUMORS"]) });
  }
  // Friction between teammates: the unhappier one comes to the manager.
  for (const rel of w.relationships) {
    if (rel.value > -40 || !inClubhouse(w, rel.playerAId) || !inClubhouse(w, rel.playerBId)) continue;
    const [a, b] = (w.playerMood.get(rel.playerAId)?.morale ?? 50) <= (w.playerMood.get(rel.playerBId)?.morale ?? 50) ? [rel.playerAId, rel.playerBId] : [rel.playerBId, rel.playerAId];
    out.push({ type: "TEAMMATE_CONFLICT", playerId: a, subjectPlayerId: b, priority: 65, anchor: `${[a, b].sort().join(":")}:${w.date.slice(0, 7)}`, context: `${name(a)} and ${name(b)} haven't been getting along.`, detail: lastName(w, b), storylineKey: arcFor(w, a, ["CLUBHOUSE", "FEUD"], b) });
  }
  // A slump the engine detected, when it's weighing on the player.
  for (const e of recentEvents(w, 5, SLUMPS)) {
    const p = pidOf(e);
    if (!inClubhouse(w, p) || (w.playerMood.get(p)?.confidence ?? 50) > 60) continue;
    out.push({ type: "SLUMP", playerId: p, priority: 55, anchor: e.dedupeKey, context: slumpContext(w, e, p), sourceKey: e.dedupeKey, storylineKey: arcFor(w, p) });
  }
  // Hungry players in small roles who are unhappy.
  for (const [id, p] of w.players) {
    if (p.rosterStatus !== "ACTIVE" || !SMALL_ROLES.has(p.role) || !HUNGRY.has(p.personality)) continue;
    if ((w.playerMood.get(id)?.morale ?? 60) >= 50) continue;
    out.push({ type: "PLAYING_TIME", playerId: id, priority: 50, anchor: `${w.seasonId}:${w.date.slice(0, 7)}`, context: `${p.name} (${ROLES[p.role as Role] ?? p.role}) wants a bigger role.`, storylineKey: arcFor(w, id) });
  }
  // A contract year (once a season).
  for (const e of w.events.filter((x) => x.type === "CONTRACT_YEAR")) {
    const p = pidOf(e);
    if (!inClubhouse(w, p)) continue;
    out.push({ type: "CONTRACT", playerId: p, priority: 45, anchor: w.seasonId, context: `${name(p)} is in the final year of a contract.`, sourceKey: e.dedupeKey, storylineKey: arcFor(w, p, ["CONTRACT_YEAR"]) });
  }
  // A veteran who wants to look after a rookie who just arrived or is struggling.
  const youngEvent = recentEvents(w, 7, new Set(["MLB_DEBUT", "CALL_UP", ...SLUMPS]))
    .filter((e) => {
      const id = pidOf(e);
      return Boolean(id && w.players.get(id)?.isRookie && inClubhouse(w, id));
    })
    .at(-1);
  const rookie = youngEvent ? pidOf(youngEvent) : null;
  if (youngEvent && rookie) {
    const paired = (a: string, b: string) => w.relationships.some((r) => r.kind === "MENTOR" && [r.playerAId, r.playerBId].includes(a) && [r.playerAId, r.playerBId].includes(b));
    const mentor = Array.from(w.players.values())
      .filter((p) => p.rosterStatus === "ACTIVE" && p.id !== rookie && !p.isRookie && (p.personality === "VETERAN_MENTOR" || p.personality === "TEAM_LEADER") && !paired(p.id, rookie))
      .sort((a, b) => (w.playerMood.get(b.id)?.trust ?? 50) - (w.playerMood.get(a.id)?.trust ?? 50) || (a.id < b.id ? -1 : 1))[0];
    if (mentor) {
      const struggling = SLUMPS.has(youngEvent.type);
      out.push({ type: "MENTOR", playerId: mentor.id, subjectPlayerId: rookie, priority: 40, anchor: `${rookie}:${w.seasonId}`, context: struggling ? `${mentor.name} has noticed ${name(rookie)} struggling.` : `${mentor.name} has noticed ${name(rookie)} settling in.`, detail: lastName(w, rookie), sourceKey: youngEvent.dedupeKey });
    }
  }
  return out;
}

function slumpContext(w: InteractionWorld, e: ArcEvent, p: string): string {
  const name = playerName(w, p);
  const n = (k: string) => (typeof e.facts[k] === "number" ? (e.facts[k] as number) : null);
  switch (e.type) {
    case "HITLESS_SLUMP": {
      const ab = n("hitlessAtBats");
      return ab ? `${name} is hitless in ${e.facts.lowerBound === true ? "at least " : ""}${ab} straight at-bats.` : `${name} hasn't been getting hits.`;
    }
    case "POOR_START_STREAK": {
      const k = n("length");
      return k ? `${name} has had ${k} rough starts in a row.` : `${name} has had a run of rough starts.`;
    }
    case "CLOSER_STRUGGLES": {
      const c = n("count");
      const g = n("windowGames");
      return c && g ? `${name} has blown ${c} saves in the last ${g} games.` : `${name} has had trouble closing games lately.`;
    }
    case "PLAYER_SLUMP":
      return `${name} has been marked as slumping in your recent game logs.`;
    case "ROUGH_START":
      return `${name} was hit hard on ${formatMonthDay(e.date)}.`;
    case "BLOWN_SAVE":
      return `${name} blew a save on ${formatMonthDay(e.date)}.`;
    default:
      return `${name} has been struggling lately.`;
  }
}

// ---------------------------------------------------------------------------
// Words

const isPitcher = (p: PlayerInfo | undefined) => p?.position === "SP" || p?.position === "RP";

function opening(type: ConversationType, p: PlayerInfo, s: Situation, rng: Rng): string {
  const per = p.personality;
  const loud = per === "EGO_STAR" || per === "COMPETITIVE_STAR";
  const quiet = per === "RESERVED" || per === "QUIET_PRO";
  switch (type) {
    case "ROLE_FRUSTRATION":
      return loud ? "I didn't come here to sit. I want to know why I lost my spot." : quiet ? "Got a minute? I'd just like to understand the decision." : per === "EMOTIONAL" ? "Honestly, the move stung. I need to hear it from you." : "Can we talk about the move? I want to know where I stand.";
    case "PLAYING_TIME":
      return loud ? `I should be ${isPitcher(p) ? "pitching" : "playing"} more than this. You know it, I know it.` : rng.pick(["I feel like I'm ready for more. What do I need to show you?", `Any chance I get more ${isPitcher(p) ? "innings" : "at-bats"}? I'm ready.`]);
    case "SLUMP":
      if (isPitcher(p)) return quiet ? "I can't find it out there right now. I'm working on it." : "I can't find it out there right now. Are you losing faith in me?";
      return quiet ? "I'll get out of this. Just wanted you to know I'm working on it." : "I can't buy a hit right now. Am I still in your plans?";
    case "TRADE_WORRY":
      return quiet ? "I keep hearing my name out there. Anything I should know?" : "I keep seeing my name out there. Should I be packing?";
    case "CRITICISM_FALLOUT":
      return loud || per === "EMOTIONAL" || per === "TEAM_LEADER" ? "You called me out in front of reporters. If you've got something to say, say it to me." : "I read what you said to reporters. I'd rather hear that from you first.";
    case "TEAMMATE_CONFLICT":
      return `It's not working with ${s.detail ?? "my teammate"}. Something has to give.`;
    case "CONTRACT":
      return quiet ? "I don't want it to be a distraction, but is there any word on an extension?" : "Any word on an extension? It's on my mind.";
    case "BROKEN_PROMISE":
      // The manager's words, quoted exactly, at the end so nothing is added to them.
      if (s.detail) return s.publicPromise ? `You said it in front of reporters, and it didn't happen. Your words: "${s.detail}"` : `You made me a promise, and it didn't happen. Your words: "${s.detail}"`;
      return s.publicPromise ? "You said it in front of reporters, and it didn't happen." : "You made me a promise, and it didn't happen.";
    case "MENTOR":
      return `I'd like to take ${s.detail ?? "the rookie"} under my wing. Okay with you?`;
    case "CHECK_IN":
      return quiet ? "Sure. What's up?" : per === "CLUBHOUSE_CLOWN" ? "Am I in trouble? I'm kidding. What's up, Skip?" : "Sure, Skip. What's on your mind?";
    case "PRAISE":
      return quiet ? "Sure. Everything okay?" : "Sure, Skip. What's up?";
  }
}

const o = (approach: Approach, text: string, promise: PromiseSpec | null = null): Omit<ConversationOption, "id"> => ({ approach, text, promise });

function options(type: ConversationType, p: PlayerInfo, s: Situation): ConversationOption[] {
  const more = isPitcher(p) ? "innings" : "at-bats";
  let list: Array<Omit<ConversationOption, "id">>;
  switch (type) {
    case "ROLE_FRUSTRATION":
      list = [
        o("HONEST", "Straight answer: it hasn't been there lately. Earn it back and the spot's yours."),
        o("SUPPORTIVE", "You're still a big part of this. It's about matchups right now, not about you."),
        o("PROMISE", "Give it two weeks. You'll get your chances, I promise.", { claim: "MORE_PLAYING_TIME", dueDays: 14 }),
        o("FIRM", "It's my call, and it's made. Be ready when your name's called."),
        o("DISMISSIVE", "I don't have time for this today."),
      ];
      break;
    case "PLAYING_TIME":
      list = [
        o("HONEST", "Right now others are ahead of you. Here's what I need to see."),
        o("CHALLENGE", "Then show me. Make it impossible to keep you out."),
        o("PROMISE", `You'll get more ${more} over the next two weeks. You have my word.`, { claim: "MORE_PLAYING_TIME", dueDays: 14 }),
        o("SUPPORTIVE", "Keep doing what you're doing. Your time is coming."),
        o("DISMISSIVE", isPitcher(p) ? "Worry about being ready, not about the depth chart." : "Worry about being ready, not about the lineup card."),
      ];
      break;
    case "SLUMP":
      list = [
        o("SUPPORTIVE", "Everybody goes through it. I'm not worried, and you shouldn't be."),
        o("HONEST", "It's been rough. Let's work on it with the coaches this week."),
        o("PROMISE", "Your spot is safe. That's not changing.", { claim: "ROLE_ASSURANCE", dueDays: 30 }),
        o("FIRM", "Grind through it. Nobody's going to hand you anything."),
        o("HUMOR", "Slumps are like bad haircuts. They grow out."),
      ];
      break;
    case "TRADE_WORRY":
      list = [
        o("HONEST", "Teams call about good players. I can't control that, but I want you here."),
        o("SUPPORTIVE", "Tune it out. Focus on baseball and let the rest take care of itself."),
        o("PROMISE", "You're not going anywhere. You have my word.", { claim: "NO_TRADE", dueDays: 45 }),
        o("DISMISSIVE", "That's above my pay grade."),
      ];
      break;
    case "CRITICISM_FALLOUT":
      list = [
        o("HONEST", "You're right. I should have said it to you first. That's on me."),
        o("SUPPORTIVE", "It wasn't personal. I believe in you, and I want more from you."),
        o("FIRM", "I said what needed saying. Now go prove me wrong."),
        o("DISMISSIVE", "It's the media. Don't read it."),
      ];
      break;
    case "TEAMMATE_CONFLICT":
      list = [
        o("FIRM", "Figure it out. You two are teammates first."),
        o("HONEST", "You both have a point. Sit down together, and I'll be in the room."),
        o("SUPPORTIVE", "I hear you. Let me talk to both of you."),
        o("DISMISSIVE", "I'm not refereeing this."),
      ];
      break;
    case "CONTRACT":
      list = [
        o("HONEST", "That's between your agent and the front office, but I've told them I want you here."),
        o("SUPPORTIVE", "Play your game. The rest takes care of itself."),
        o("PROMISE", "I'll push for it with the front office. You have my word.", { claim: "OTHER", dueDays: 60 }),
        o("DISMISSIVE", "Not my department."),
      ];
      break;
    case "BROKEN_PROMISE":
      list = [
        o("HONEST", "You're right. Things changed, and I should have told you myself."),
        o("SUPPORTIVE", "I know how that looks. I still believe in you."),
        o("FIRM", "Circumstances changed. I make the decisions I have to make."),
        o("DISMISSIVE", "I don't owe anybody an explanation."),
      ];
      break;
    case "MENTOR":
      list = [
        o("SUPPORTIVE", "Absolutely. That's exactly what the kid needs."),
        o("HONEST", "Good idea. Just leave the mechanics to the coaches."),
        o("FIRM", "Let them find their own way for now."),
        o("DISMISSIVE", "Worry about your own game."),
      ];
      break;
    case "CHECK_IN":
      list = [
        o("SUPPORTIVE", "Just checking in. How are you holding up?"),
        o("HONEST", "I want to hear how you think things are going."),
        o("CHALLENGE", "I think there's another level in you. Let's find it."),
        o("HUMOR", "Mostly here for the snacks. How's everything?"),
      ];
      break;
    case "PRAISE":
      // Only call it a hot stretch when one was logged.
      list = s.hot
        ? [
            o("SUPPORTIVE", "I wanted you to know how much we appreciate what you're doing."),
            o("HONEST", "Keep it going. Here's what I'm seeing that's working."),
            o("CHALLENGE", "Great stretch. Now let's make it a great season."),
            o("HUMOR", "Whatever you're eating for breakfast, don't change it."),
          ]
        : [
            o("SUPPORTIVE", "I wanted you to know how much we appreciate what you bring to this club."),
            o("HONEST", "The work you put in gets noticed. Keep at it."),
            o("CHALLENGE", "There's more in you, and I want to help you find it."),
            o("HUMOR", "Relax, you're not in trouble. Just wanted to say thanks."),
          ];
      break;
  }
  return list.map((x, i) => ({ ...x, id: String.fromCharCode(97 + i) }));
}

const TITLES: Record<ConversationType, (name: string, subject: string | null) => string> = {
  ROLE_FRUSTRATION: (n) => `${n} wants to talk about the role change`,
  PLAYING_TIME: (n) => `${n} wants a bigger role`,
  SLUMP: (n) => `${n} is struggling`,
  TRADE_WORRY: (n) => `${n} has heard the trade rumors`,
  CRITICISM_FALLOUT: (n) => `${n} read what you said`,
  TEAMMATE_CONFLICT: (n, s) => `${n} has a problem with ${s ?? "a teammate"}`,
  CONTRACT: (n) => `${n} asks about an extension`,
  BROKEN_PROMISE: (n) => `${n} remembers your promise`,
  MENTOR: (n, s) => `${n} wants to mentor ${s ?? "a young player"}`,
  CHECK_IN: (n) => `Checking in with ${n}`,
  PRAISE: (n) => `A word with ${n}`,
};

/** Titles for talks the manager starts (the player didn't ask). */
const MANAGER_TITLES: Partial<Record<ConversationType, (name: string, subject: string | null) => string>> = {
  PLAYING_TIME: (n) => `A talk with ${n} about playing time`,
  SLUMP: (n) => `A talk with ${n} about the rough stretch`,
  TEAMMATE_CONFLICT: (n, s) => `A talk with ${n} about ${s ?? "a teammate"}`,
};

function toPlan(w: InteractionWorld, s: Situation, startedBy: "PLAYER" | "MANAGER"): ConversationPlan | null {
  const p = w.players.get(s.playerId);
  if (!p) return null;
  const rng = createRng("conversation", w.seed, s.type, s.playerId, s.anchor);
  const subject = s.subjectPlayerId ? playerName(w, s.subjectPlayerId) : null;
  const title = (startedBy === "MANAGER" ? MANAGER_TITLES[s.type] : undefined) ?? TITLES[s.type];
  return {
    dedupeKey: `conv:${s.type}:${s.playerId}:${s.anchor}`,
    type: s.type,
    playerId: s.playerId,
    subjectPlayerId: s.subjectPlayerId ?? null,
    title: title(p.name, subject),
    opening: opening(s.type, p, s, rng),
    context: s.context,
    options: options(s.type, p, s),
    storylineKey: s.storylineKey ?? privateArcFor(w, s.playerId),
    sourceKey: s.sourceKey ?? null,
    date: w.date,
    expiresOn: addDays(w.date, CONVERSATION_EXPIRY_DAYS),
    startedBy,
  };
}

export interface ConversationPlanOptions {
  existing: ReadonlySet<string>;
  /** Players with a conversation waiting. */
  pendingPlayers: ReadonlySet<string>;
  pendingCount: number;
  /** A player already asked for a conversation today. */
  requestedToday: boolean;
  /** When each player last had a conversation resolved. */
  lastTalked: ReadonlyMap<string, string>;
}

/**
 * The conversation a player asks for today, if any: at most one a day and
 * three waiting at once. Urgent matters (a broken promise, being called out
 * in public, a demotion) always come up; otherwise, how often players knock
 * on the door follows the personality slider (about two a week at 50).
 */
export function planConversation(w: InteractionWorld, opts: ConversationPlanOptions): ConversationPlan | null {
  if (opts.requestedToday || opts.pendingCount >= MAX_PENDING_CONVERSATIONS) return null;
  // Players scatter in the offseason; you can still call one in yourself.
  if (w.phase === "OFFSEASON") return null;
  const pool = situations(w)
    .filter((s) => !opts.existing.has(`conv:${s.type}:${s.playerId}:${s.anchor}`) && !opts.pendingPlayers.has(s.playerId))
    .filter((s) => {
      const last = opts.lastTalked.get(s.playerId);
      return s.priority >= 90 || !last || diffDays(last, w.date) >= COOLDOWN_DAYS;
    })
    .sort((a, b) => b.priority - a.priority || (a.playerId < b.playerId ? -1 : 1));
  if (!pool.length) return null;
  if (pool[0].priority >= 80) return toPlan(w, pool[0], "PLAYER");
  const intensity = w.settings.personalityIntensity;
  if (intensity <= 0) return null;
  const rng = createRng("conversation-day", w.seed, w.date);
  if (!rng.chance(Math.min(0.85, (intensity / 100) * 0.6))) return null;
  // Higher-priority matters are more likely to be the one that comes up.
  const s = rng.weighted(pool.slice(0, 3), (x) => x.priority);
  return toPlan(w, s, "PLAYER");
}

/**
 * A conversation the manager starts. Situational types (a slump, a teammate
 * conflict) need the situation to exist; checking in, praise and a talk about
 * playing time always work.
 */
export function managerConversation(w: InteractionWorld, type: ConversationType, playerId: string, subjectPlayerId: string | null, anchor: string): ConversationPlan | { error: string } {
  const p = w.players.get(playerId);
  if (!p || !CLUBHOUSE.has(p.rosterStatus)) return { error: "You can only talk with players in your clubhouse (active roster or injured list)." };
  if (!MANAGER_STARTED_TYPES.includes(type)) return { error: "That isn't a conversation you can start." };
  let s: Situation;
  switch (type) {
    case "SLUMP": {
      const ev = recentEvents(w, 10, ROUGH_PATCH).filter((e) => pidOf(e) === playerId).at(-1);
      if (!ev) return { error: `There's no logged slump or rough outing for ${p.name} in the last 10 days to talk about.` };
      s = { type, playerId, priority: 0, anchor, context: slumpContext(w, ev, playerId), sourceKey: ev.dedupeKey, storylineKey: arcFor(w, playerId) };
      break;
    }
    case "TEAMMATE_CONFLICT": {
      if (!subjectPlayerId || subjectPlayerId === playerId || !inClubhouse(w, subjectPlayerId)) return { error: "Pick the teammate the conversation is about." };
      const rel = w.relationships.find((r) => [r.playerAId, r.playerBId].includes(playerId) && [r.playerAId, r.playerBId].includes(subjectPlayerId));
      if (!rel || rel.value > -20) return { error: `${p.name} and ${playerName(w, subjectPlayerId)} aren't at odds.` };
      s = { type, playerId, subjectPlayerId, priority: 0, anchor, context: `${p.name} and ${playerName(w, subjectPlayerId)} haven't been getting along.`, detail: lastName(w, subjectPlayerId), storylineKey: arcFor(w, playerId, ["CLUBHOUSE", "FEUD"], subjectPlayerId) };
      break;
    }
    case "PLAYING_TIME":
      if ((ROLE_RANK[p.role as Role] ?? 0) >= 4) return { error: `${p.name} already has a regular role (${ROLES[p.role as Role] ?? p.role}).` };
      s = { type, playerId, priority: 0, anchor, context: `A talk with ${p.name} (${ROLES[p.role as Role] ?? p.role}) about playing time.`, storylineKey: arcFor(w, playerId) };
      break;
    case "PRAISE": {
      const ev = recentEvents(w, 10, HOT).filter((e) => pidOf(e) === playerId || e.playerIds.includes(playerId)).at(-1);
      s = { type, playerId, priority: 0, anchor, context: ev ? `${p.name} has been playing well lately.` : `A word of appreciation for ${p.name}.`, storylineKey: arcFor(w, playerId), hot: Boolean(ev) };
      break;
    }
    default:
      s = { type, playerId, priority: 0, anchor, context: `A private check-in with ${p.name}.` };
  }
  return toPlan(w, s, "MANAGER") ?? { error: "Player not found." };
}

// ---------------------------------------------------------------------------
// Reading a reply in the manager's own words

/** Words that promise playing time ("you'll get your at-bats", "you'll start tomorrow"), not "you'll get through this". */
const PLAYING_TIME_PROMISE = String.raw`you('ll| will) get (more|your|the|a|some) (at-bats|at bats|starts|innings|chances|shot|opportunities|reps|playing time|work)|you('ll| will) (start|play|pitch) (tomorrow|tonight|more|every|on|next|again)|you('ll| will) be (starting|playing|in the lineup|in the rotation|back in the lineup)`;

const APPROACH_RULES: Array<[Approach, RegExp]> = [
  ["PROMISE", new RegExp(String.raw`\b(i promise|promise you|you have my word|my word|i guarantee|${PLAYING_TIME_PROMISE}|you('re| are) not going anywhere|you won't be traded|your (spot|job|role) is safe)\b`, "i")],
  ["DISMISSIVE", /\b(not now|don't have time|no time for|not my problem|deal with it|stop complaining|don't care|drop it|not interested)\b/i],
  ["CHALLENGE", /\b(prove it|prove me wrong|show me|earn it|step up|another level|make it impossible)\b/i],
  ["FIRM", /\b(my call|my decision|it's decided|that's final|be ready|figure it out|not up for debate|end of discussion)\b/i],
  ["HUMOR", /\b(haha|lol|kidding|joking)\b|😂|😄/i],
  ["HONEST", /\b(honestly|to be honest|truth is|straight (answer|up)|you're right|i should have|my fault|(that's|it's) on me|i'll be honest)\b/i],
  ["SUPPORTIVE", /\b(believe in you|proud of you|we need you|you matter|got your back|appreciate|not worried|big part|here for you)\b/i],
];

/** Promises the engine can check, recognized from the words (otherwise the promise is yours to mark). */
const CHECKABLE: Array<[PromiseClaim, number, RegExp]> = [
  ["NO_TRADE", 45, /\b(not (being )?traded|not going anywhere|won't be traded|won't trade you|not on the (trade )?block|staying (right )?here)\b/i],
  ["ROLE_ASSURANCE", 30, /\b((your )?(spot|job|role) is safe|nothing changes|keep (your|the) (spot|job|role)|still (our|the|my) (closer|starter|ace|shortstop|catcher|leadoff))\b/i],
  ["MORE_PLAYING_TIME", 14, new RegExp(String.raw`\b(more (playing time|at-bats|at bats|starts|innings|opportunities|chances|reps)|bigger role|${PLAYING_TIME_PROMISE})\b`, "i")],
];

export interface ReplyReading {
  approach: Approach;
  promise: PromiseSpec | null;
  source: "OPTION" | "RULES" | "AI";
}

/** Curly apostrophes read like straight ones ("you’ll" is "you'll"). */
const plain = (text: string) => text.replace(/[‘’]/g, "'");

export function readReply(text: string): ReplyReading {
  let approach: Approach = "HONEST";
  const t = plain(text);
  for (const [a, re] of APPROACH_RULES) {
    if (re.test(t)) {
      approach = a;
      break;
    }
  }
  return { approach, promise: approach === "PROMISE" ? promiseFrom(text) : null, source: "RULES" };
}

/** The promise words make: a checkable claim when the words clearly say which, else one you'll mark yourself. */
export function promiseFrom(text: string): PromiseSpec {
  const t = plain(text);
  for (const [claim, days, re] of CHECKABLE) if (re.test(t)) return { claim, dueDays: days };
  return { claim: "OTHER", dueDays: 30 };
}

// ---------------------------------------------------------------------------
// How it lands

export type Outcome = "POSITIVE" | "NEUTRAL" | "NEGATIVE";

const FIT: Record<ConversationType, Record<Approach, number>> = {
  ROLE_FRUSTRATION: { SUPPORTIVE: 1, HONEST: 2, FIRM: 0, PROMISE: 2, DISMISSIVE: -3, CHALLENGE: 0, HUMOR: -1 },
  PLAYING_TIME: { SUPPORTIVE: 1, HONEST: 1, FIRM: 0, PROMISE: 3, DISMISSIVE: -3, CHALLENGE: 1, HUMOR: -1 },
  SLUMP: { SUPPORTIVE: 2, HONEST: 1, FIRM: -1, PROMISE: 1.5, DISMISSIVE: -2, CHALLENGE: 0, HUMOR: 1 },
  TRADE_WORRY: { SUPPORTIVE: 1, HONEST: 2, FIRM: 0, PROMISE: 2, DISMISSIVE: -2, CHALLENGE: -1, HUMOR: 0 },
  CRITICISM_FALLOUT: { SUPPORTIVE: 1, HONEST: 2.5, FIRM: 0, PROMISE: 0, DISMISSIVE: -3, CHALLENGE: -1, HUMOR: -2 },
  TEAMMATE_CONFLICT: { SUPPORTIVE: 1, HONEST: 1.5, FIRM: 2, PROMISE: 0, DISMISSIVE: -2, CHALLENGE: 1, HUMOR: 0 },
  CONTRACT: { SUPPORTIVE: 1, HONEST: 2, FIRM: 0, PROMISE: 1.5, DISMISSIVE: -2, CHALLENGE: -1, HUMOR: 0 },
  BROKEN_PROMISE: { SUPPORTIVE: 0, HONEST: 2, FIRM: -1, PROMISE: -1, DISMISSIVE: -3, CHALLENGE: -2, HUMOR: -3 },
  MENTOR: { SUPPORTIVE: 3, HONEST: 2, FIRM: 0, PROMISE: 1, DISMISSIVE: -2, CHALLENGE: 0, HUMOR: 1 },
  CHECK_IN: { SUPPORTIVE: 2, HONEST: 1.5, FIRM: 0, PROMISE: 1, DISMISSIVE: -2, CHALLENGE: 0.5, HUMOR: 1 },
  PRAISE: { SUPPORTIVE: 3, HONEST: 2, FIRM: 0, PROMISE: 1, DISMISSIVE: -2, CHALLENGE: 1.5, HUMOR: 2 },
};

const PERSONALITY_FIT: Record<string, Partial<Record<Approach, number>>> = {
  TEAM_LEADER: { HONEST: 1, DISMISSIVE: -1 },
  COMPETITIVE_STAR: { CHALLENGE: 2, FIRM: 1, SUPPORTIVE: -0.5 },
  VETERAN_MENTOR: { HONEST: 1, SUPPORTIVE: 0.5 },
  YOUNG_AMBITIOUS: { CHALLENGE: 1, PROMISE: 1, DISMISSIVE: -1 },
  EGO_STAR: { PROMISE: 2, FIRM: -2, CHALLENGE: -1, DISMISSIVE: -2 },
  MEDIA_DARLING: { SUPPORTIVE: 1, HUMOR: 1 },
  RESERVED: { SUPPORTIVE: 1, CHALLENGE: -1, HUMOR: -0.5 },
  EMOTIONAL: { SUPPORTIVE: 1.5, FIRM: -1.5, DISMISSIVE: -2 },
  CLUBHOUSE_CLOWN: { HUMOR: 2, FIRM: -0.5 },
  QUIET_PRO: {},
};

export interface ResolveInput {
  /** Seeds the small element of chance (the conversation's dedupe key). */
  key: string;
  seed: string;
  type: ConversationType;
  approach: Approach;
  player: PlayerInfo;
  subject: PlayerInfo | null;
  /** The player's current trust in the manager (0-100). */
  trust: number;
  personalityIntensity: number;
}

export interface Resolution {
  outcome: Outcome;
  score: number;
  effects: MetricChangeDraft[];
  /** The player's reply (fiction), from the deterministic bank. */
  response: string;
}

const HALF = { morale: 21, trust: 60, confidence: 14, chemistry: 21, relationship: 60 } as const;

function eff(slot: string, metric: string, delta: number, reason: string, halfLifeDays: number, playerId: string | null, otherPlayerId: string | null = null): MetricChangeDraft | null {
  const d = Math.round(delta * 10) / 10;
  if (Math.abs(d) < 0.5) return null;
  return { slot, metric, delta: d, reason, halfLifeDays, playerId, otherPlayerId, teamId: null };
}

/** POSITIVE at 2 or more, NEGATIVE at -0.5 or less. */
export function outcomeFor(score: number): Outcome {
  return score >= 2 ? "POSITIVE" : score <= -0.5 ? "NEGATIVE" : "NEUTRAL";
}

export function resolveConversation(r: ResolveInput): Resolution {
  const rng = createRng("conversation-outcome", r.seed, r.key, r.approach);
  const per = r.player.personality;
  let score = FIT[r.type][r.approach] + (PERSONALITY_FIT[per]?.[r.approach] ?? 0);
  // Quiet professionals don't swing much either way.
  if (per === "QUIET_PRO") score *= 0.6;
  score += (r.trust - 50) / 25; // -2 .. +2
  score += rng.float(-1, 1);
  const outcome = outcomeFor(score);
  const sens = (0.5 + r.personalityIntensity / 100) * (per === "EMOTIONAL" || per === "EGO_STAR" ? 1.3 : per === "QUIET_PRO" ? 0.7 : 1);
  const p = r.player.id;
  const name = r.player.name;
  const out: Array<MetricChangeDraft | null> = [];
  if (outcome === "POSITIVE") {
    out.push(eff("morale", "PLAYER_MORALE", 6 * sens, "A good talk with the manager.", HALF.morale, p));
    out.push(eff("trust", "PLAYER_TRUST", 6 * sens, "The conversation built trust.", HALF.trust, p));
    out.push(eff("conf", "PLAYER_CONFIDENCE", (r.type === "SLUMP" || r.type === "PRAISE" ? 6 : 3) * sens, "Came away more confident.", HALF.confidence, p));
  } else if (outcome === "NEUTRAL") {
    out.push(eff("morale", "PLAYER_MORALE", 1.5, "A conversation that cleared the air a little.", HALF.morale, p));
    out.push(eff("trust", "PLAYER_TRUST", 1, "Appreciated being heard.", HALF.trust, p));
  } else {
    out.push(eff("morale", "PLAYER_MORALE", -6 * sens, "A conversation that went badly.", HALF.morale, p));
    out.push(eff("trust", "PLAYER_TRUST", -8 * sens, `${name} didn't like what the manager said.`, HALF.trust, p));
    if (per === "EGO_STAR" || per === "EMOTIONAL" || per === "TEAM_LEADER" || per === "COMPETITIVE_STAR") out.push(eff("chem", "CLUBHOUSE_CHEMISTRY", -2, `${name}'s frustration spilled into the clubhouse.`, HALF.chemistry, null));
  }
  if (r.approach === "PROMISE") out.push(eff("promise", "PLAYER_TRUST", 4, "The manager made a promise.", HALF.trust, p));
  if (r.approach === "DISMISSIVE") out.push(eff("brushed", "PLAYER_TRUST", -4 * sens, "Felt brushed off.", HALF.trust, p));
  if (r.subject && r.type === "TEAMMATE_CONFLICT") {
    const delta = outcome === "POSITIVE" ? 12 : outcome === "NEGATIVE" ? -6 : 3;
    out.push(eff("rel", "RELATIONSHIP", delta, outcome === "POSITIVE" ? "The manager helped them work it out." : outcome === "NEGATIVE" ? "The talk made things worse between them." : "Some progress between them.", HALF.relationship, p, r.subject.id));
    if (outcome !== "NEUTRAL") out.push(eff("feud", "CLUBHOUSE_CHEMISTRY", outcome === "POSITIVE" ? 2 : -2, outcome === "POSITIVE" ? "A clubhouse feud cooled off." : "A clubhouse feud is still simmering.", HALF.chemistry, null));
  }
  if (r.subject && r.type === "MENTOR" && outcome !== "NEGATIVE") {
    out.push(eff("rel", "RELATIONSHIP", outcome === "POSITIVE" ? 12 : 5, "A veteran took a young player under their wing.", HALF.relationship, p, r.subject.id));
    out.push(eff("rookie", "PLAYER_CONFIDENCE", outcome === "POSITIVE" ? 4 : 2, "A veteran is looking out for them.", HALF.confidence, r.subject.id));
  }
  if (r.type === "CRITICISM_FALLOUT" && r.approach === "HONEST" && outcome !== "NEGATIVE") out.push(eff("repair", "CLUBHOUSE_CHEMISTRY", 1, "The manager owned the public criticism in private.", HALF.chemistry, null));
  const effects = out.filter((x): x is MetricChangeDraft => Boolean(x));
  return { outcome, score: Math.round(score * 100) / 100, effects, response: response(r, outcome, rng) };
}

function response(r: ResolveInput, outcome: Outcome, rng: Rng): string {
  const per = r.player.personality;
  if (outcome === "POSITIVE") {
    if (r.approach === "CHALLENGE" && per === "COMPETITIVE_STAR") return "Watch me.";
    if (r.approach === "HUMOR" && per === "CLUBHOUSE_CLOWN") return "Ha. Fair enough. I'll stay loose.";
    if (r.type === "TEAMMATE_CONFLICT") return "Alright. I'll sit down with them.";
    if (r.type === "MENTOR") return "Thanks, Skip. I'll look after them.";
    if (r.type === "PRAISE") return rng.pick(["That means a lot. Thanks, Skip.", "Appreciate it. Let's keep it rolling."]);
    if (r.approach === "PROMISE") return "I'll hold you to that. Thanks.";
    return rng.pick(["That helps. Thanks for being straight with me.", "Okay. I appreciate that. I'll be ready.", "Good to hear. Let's go win some games."]);
  }
  if (outcome === "NEUTRAL") {
    if (per === "RESERVED" || per === "QUIET_PRO") return "Okay.";
    if (r.approach === "PROMISE") return "Okay. We'll see.";
    return rng.pick(["Alright. I hear you.", "Okay. We'll see how it goes.", "Fair enough."]);
  }
  if (r.type === "BROKEN_PROMISE") return "I'll remember that.";
  if (per === "EMOTIONAL") return "Wow. Okay.";
  if (per === "EGO_STAR") return "We'll see about that.";
  if (r.approach === "PROMISE") return "I've heard that before.";
  return rng.pick(["That's not what I wanted to hear.", "Got it. I guess that's where we are.", "Okay. I'll keep my thoughts to myself, then."]);
}
