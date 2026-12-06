/**
 * What a press answer does to the universe: media relations, fans, the
 * owner, public pressure, clubhouse chemistry, and the players it's about.
 *
 * Decided once, when the answer is given, from the tone, the claims and the
 * situation (the record, the designation, who asked, whether the question
 * challenged an earlier statement). The result is stored on the answer's
 * event and applied through the same path as every other consequence, so it
 * shows up in the metric breakdowns with its reason and fades with its
 * half-life. Letting a conference expire changes nothing: silence isn't a
 * decision. Skipping one on purpose is.
 */
import type { Designation } from "@/lib/domain/enums";
import type { PlayerInfo } from "@/lib/engine/events/types";
import type { MetricChangeDraft } from "@/lib/engine/metrics/consequences";
import type { ClaimRef, PressTone } from "./questions";

export interface PressEffectContext {
  players: Map<string, PlayerInfo>;
  designation: Designation;
  record: { wins: number; losses: number; streak: number };
  mediaIntensity: number;
  personalityIntensity: number;
}

export interface PressAnswerInput {
  tone: PressTone;
  claims: readonly ClaimRef[];
  subjectPlayerId: string | null;
  /** The reporter's personality (tough reporters punish dodges harder). */
  journalistPersonality: string | null;
  /** The question challenged an earlier statement. */
  challenge: boolean;
}

const TOUGH = new Set(["SKEPTIC", "PROVOCATEUR", "CONTRARIAN"]);

const HALF_LIFE = {
  MEDIA_RELATIONS: 30,
  FAN_SENTIMENT: 21,
  PUBLIC_PRESSURE: 14,
  OWNER_CONFIDENCE: 45,
  MANAGER_REPUTATION: 60,
  CLUBHOUSE_CHEMISTRY: 21,
  PLAYER_MORALE: 21,
  PLAYER_TRUST: 60,
  PLAYER_CONFIDENCE: 14,
  PLAYER_FAN_APPROVAL: 21,
} as const;
type EffectMetric = keyof typeof HALF_LIFE;

/** How strongly a player takes public words, by personality and the intensity slider. */
function publicSensitivity(ctx: PressEffectContext, playerId: string, kind: "praise" | "criticism" | "assurance"): number {
  const p = ctx.players.get(playerId);
  const base = 0.5 + ctx.personalityIntensity / 100; // 0.5 .. 1.5
  const per = p?.personality ?? "";
  if (kind === "praise") {
    if (per === "RESERVED") return base * 0.4;
    if (per === "EGO_STAR" || per === "MEDIA_DARLING" || per === "YOUNG_AMBITIOUS") return base * 1.3;
  }
  if (kind === "criticism") {
    if (per === "EGO_STAR" || per === "EMOTIONAL" || per === "TEAM_LEADER") return base * 1.5;
    if (per === "QUIET_PRO" || per === "VETERAN_MENTOR") return base * 0.7;
    if (per === "YOUNG_AMBITIOUS" || per === "COMPETITIVE_STAR") return base * 0.9;
  }
  if (kind === "assurance" && per === "EGO_STAR") return base * 1.3;
  return base;
}

function playerLabel(ctx: PressEffectContext, id: string): string {
  return ctx.players.get(id)?.name ?? "The player";
}

export function pressAnswerEffects(ctx: PressEffectContext, a: PressAnswerInput): MetricChangeDraft[] {
  const out: MetricChangeDraft[] = [];
  const media = 0.6 + ctx.mediaIntensity / 125; // 0.6 .. 1.4
  const tough = Boolean(a.journalistPersonality && TOUGH.has(a.journalistPersonality));
  const games = ctx.record.wins + ctx.record.losses;
  const pct = games ? ctx.record.wins / games : 0.5;
  const struggling = games >= 10 && pct < 0.45;
  const skid = ctx.record.streak <= -3;
  const add = (slot: string, metric: EffectMetric, delta: number, reason: string, playerId: string | null = null) => {
    // Media-facing effects scale with the media slider; tough reporters make a bad answer cost more.
    let d = delta;
    if (metric === "MEDIA_RELATIONS" || metric === "PUBLIC_PRESSURE") d *= media;
    if (metric === "MEDIA_RELATIONS" && d < 0 && tough) d *= 1.25;
    d = Math.round(d * 10) / 10;
    if (Math.abs(d) < 0.5) return;
    const existing = out.find((x) => x.slot === slot);
    if (existing) return;
    out.push({ slot, metric, delta: d, reason, halfLifeDays: HALF_LIFE[metric], playerId, otherPlayerId: null, teamId: null });
  };
  const claimed = (c: string) => a.claims.some((x) => x.claim === c);
  const guarantee = a.tone === "GUARANTEE" || claimed("GUARANTEE_WIN") || claimed("GUARANTEE_PLAYOFFS");

  // ------------------------------------------------------------------ tone
  switch (a.tone) {
    case "CONFIDENT":
      add("tone:fans", "FAN_SENTIMENT", 1.5, "A confident message to the fans.");
      if (struggling) add("tone:pressure", "PUBLIC_PRESSURE", 1.5, "Confident talk while the club is losing raises the bar.");
      else add("tone:media", "MEDIA_RELATIONS", 0.5, "A confident, quotable answer.");
      break;
    case "ACCOUNTABLE":
      add("tone:media", "MEDIA_RELATIONS", 2, "Took responsibility in front of reporters.");
      add("tone:rep", "MANAGER_REPUTATION", 1, "Owned the result publicly.");
      break;
    case "DEFLECT":
      add("tone:media", "MEDIA_RELATIONS", -1.5, "Deflected a question reporters wanted answered.");
      break;
    case "DEFIANT":
      add("tone:media", "MEDIA_RELATIONS", -3, "A defiant answer didn't sit well with reporters.");
      add("tone:fans", "FAN_SENTIMENT", 1, "Some fans liked the fire.");
      break;
    case "HUMOROUS":
      if (skid) add("tone:fans", "FAN_SENTIMENT", -1.5, "Joking during a losing streak didn't land with everyone.");
      else add("tone:media", "MEDIA_RELATIONS", 1, "A light moment with reporters.");
      break;
    case "EMOTIONAL":
      add("tone:fans", "FAN_SENTIMENT", 1, "An emotional answer connected with fans.");
      add("tone:chem", "CLUBHOUSE_CHEMISTRY", 1, "Players saw how much it meant.");
      break;
    case "PRAISE":
      add("tone:chem", "CLUBHOUSE_CHEMISTRY", 1, "Publicly credited the players.");
      break;
    case "CRITICAL":
      add("tone:chem", "CLUBHOUSE_CHEMISTRY", -1.5, "Public criticism put the clubhouse on edge.");
      break;
    case "HONEST":
      add("tone:media", "MEDIA_RELATIONS", 1.5, "A candid answer reporters appreciated.");
      add("tone:rep", "MANAGER_REPUTATION", 0.5, "Straight talk.");
      break;
    case "CALM":
      add("tone:media", "MEDIA_RELATIONS", 0.5, "An even-keeled answer.");
      break;
    case "EVASIVE":
      add("tone:media", "MEDIA_RELATIONS", -3, "Declined to answer.");
      break;
    case "GUARANTEE":
      break;
  }

  // ------------------------------------------------------------- guarantee
  if (guarantee) {
    const playoffs = claimed("GUARANTEE_PLAYOFFS");
    add("guarantee:fans", "FAN_SENTIMENT", 3, playoffs ? "Fans loved the postseason guarantee." : "Fans loved the guarantee.");
    add("guarantee:pressure", "PUBLIC_PRESSURE", playoffs ? 6 : 4, playoffs ? "Guaranteed the postseason: now it has to happen." : "A guarantee puts the next game under a spotlight.");
    add("guarantee:media", "MEDIA_RELATIONS", 1, "A guarantee makes headlines.");
    if (playoffs) add("guarantee:owner", "OWNER_CONFIDENCE", 1, "The owner likes the ambition.");
  }

  // ---------------------------------------------------------------- claims
  for (const c of a.claims) {
    const p = c.playerId && ctx.players.has(c.playerId) ? c.playerId : null;
    switch (c.claim) {
      case "PUBLIC_PRAISE":
        if (p) {
          const s = publicSensitivity(ctx, p, "praise");
          add(`praise:${p}:morale`, "PLAYER_MORALE", 4 * s, `Praised publicly by the manager.`, p);
          add(`praise:${p}:conf`, "PLAYER_CONFIDENCE", 4 * s, "Public praise.", p);
          add(`praise:${p}:trust`, "PLAYER_TRUST", 2 * s, "The manager has their back publicly.", p);
          add(`praise:${p}:fans`, "PLAYER_FAN_APPROVAL", 2, "The manager's praise.", p);
        }
        break;
      case "PUBLIC_CRITICISM":
        if (p) {
          const s = publicSensitivity(ctx, p, "criticism");
          add(`crit:${p}:morale`, "PLAYER_MORALE", -6 * s, "Criticized publicly by the manager.", p);
          add(`crit:${p}:trust`, "PLAYER_TRUST", -8 * s, "Called out in front of reporters.", p);
          add(`crit:${p}:conf`, "PLAYER_CONFIDENCE", -4, "Public criticism.", p);
          add("crit:chem", "CLUBHOUSE_CHEMISTRY", -2, `${playerLabel(ctx, p)} was called out publicly.`);
        }
        break;
      case "BLAME_PLAYERS":
        add("blame:chem", "CLUBHOUSE_CHEMISTRY", -4, "Put the blame on the players publicly.");
        break;
      case "BLAME_SELF":
        add("self:chem", "CLUBHOUSE_CHEMISTRY", 1, "Took the heat off the players.");
        break;
      case "BLAME_UMPIRES":
        add("umps:media", "MEDIA_RELATIONS", -1, "Pointed at the umpires.");
        add("umps:rep", "MANAGER_REPUTATION", -1, "Blaming the umpires reads as an excuse.");
        add("umps:fans", "FAN_SENTIMENT", 1, "Fans shared the frustration with the calls.");
        break;
      case "ROLE_ASSURANCE":
        if (p) {
          const s = publicSensitivity(ctx, p, "assurance");
          add(`assure:${p}:trust`, "PLAYER_TRUST", 5 * s, "The manager publicly backed their role.", p);
          add(`assure:${p}:conf`, "PLAYER_CONFIDENCE", 3, "Public vote of confidence.", p);
        }
        break;
      case "MORE_PLAYING_TIME":
        if (p) {
          const s = publicSensitivity(ctx, p, "assurance");
          add(`more:${p}:morale`, "PLAYER_MORALE", 4 * s, "Publicly promised more opportunities.", p);
          add(`more:${p}:trust`, "PLAYER_TRUST", 3, "Publicly promised more opportunities.", p);
        }
        break;
      case "NO_TRADE":
        if (p) {
          add(`notrade:${p}:morale`, "PLAYER_MORALE", 3, "The manager said publicly they're not being traded.", p);
          add(`notrade:${p}:trust`, "PLAYER_TRUST", 4, "Publicly shut down the trade talk.", p);
        }
        break;
      case "DISMISS_RUMOR":
        if (p) add(`dismiss:${p}:morale`, "PLAYER_MORALE", 2, "The manager dismissed the rumors.", p);
        break;
      case "CONFIRM_INTEREST":
        if (p) {
          const s = publicSensitivity(ctx, p, "criticism");
          add(`interest:${p}:morale`, "PLAYER_MORALE", -4 * s, "The manager confirmed teams are asking about them.", p);
          add(`interest:${p}:trust`, "PLAYER_TRUST", -3 * s, "Didn't shut down the trade talk.", p);
        }
        break;
      case "NO_CHANGES":
        add("nochange:chem", "CLUBHOUSE_CHEMISTRY", 1, "Publicly backed the current group.");
        break;
      case "CHANGES_COMING":
        add("changes:chem", "CLUBHOUSE_CHEMISTRY", -1, "Players heard that changes are coming.");
        add("changes:owner", "OWNER_CONFIDENCE", 1, "The owner wants action.");
        break;
      case "BUY_AT_DEADLINE": {
        add("buy:fans", "FAN_SENTIMENT", 2, "Fans want reinforcements.");
        const building = ctx.designation === "REBUILD" || ctx.designation === "DEVELOPING";
        add("buy:owner", "OWNER_CONFIDENCE", building ? -2 : 1, building ? "Talking about buying doesn't fit the owner's plan." : "The owner likes the ambition.");
        break;
      }
      case "SELL_AT_DEADLINE": {
        add("sell:fans", "FAN_SENTIMENT", -3, "Fans don't want to hear about selling.");
        add("sell:chem", "CLUBHOUSE_CHEMISTRY", -2, "Players heard the club might sell.");
        const winning = ctx.designation === "CONTENDER" || ctx.designation === "WIN_NOW";
        add("sell:owner", "OWNER_CONFIDENCE", winning ? -3 : 1, winning ? "Selling talk doesn't fit a club built to win now." : "A realistic read of the situation.");
        break;
      }
      case "STAND_PAT": {
        add("pat:chem", "CLUBHOUSE_CHEMISTRY", 1, "Publicly backed the current group.");
        if (ctx.designation === "CONTENDER" || ctx.designation === "WIN_NOW") add("pat:fans", "FAN_SENTIMENT", -1, "Some fans hoped for a move.");
        break;
      }
      case "INJURY_OPTIMISM":
        add("injury:fans", "FAN_SENTIMENT", 0.5, "An encouraging injury update.");
        break;
    }
  }

  // ------------------------------------------------------------- challenge
  if (a.challenge) {
    if (a.tone === "ACCOUNTABLE" || a.tone === "HONEST") add("challenge:media", "MEDIA_RELATIONS", 2, "Answered the challenge about an earlier statement directly.");
    else if (a.tone === "DEFIANT" || a.tone === "DEFLECT" || a.tone === "EVASIVE") {
      add("challenge:media", "MEDIA_RELATIONS", -2, "Brushed off a fair question about an earlier statement.");
      add("challenge:rep", "MANAGER_REPUTATION", -1, "Credibility took another hit.");
    }
  }
  return out;
}

/** Skipping a conference on purpose. */
export function pressSkipEffects(ctx: Pick<PressEffectContext, "mediaIntensity">, opts: { challenged: boolean }): MetricChangeDraft[] {
  const media = 0.6 + ctx.mediaIntensity / 125;
  const out: MetricChangeDraft[] = [
    { slot: "skip:media", metric: "MEDIA_RELATIONS", delta: Math.round(-4 * media * 10) / 10, reason: "Skipped a press conference.", halfLifeDays: HALF_LIFE.MEDIA_RELATIONS, playerId: null, otherPlayerId: null, teamId: null },
    { slot: "skip:rep", metric: "MANAGER_REPUTATION", delta: -1, reason: "Avoided the media.", halfLifeDays: HALF_LIFE.MANAGER_REPUTATION, playerId: null, otherPlayerId: null, teamId: null },
  ];
  if (opts.challenged) {
    out.push({ slot: "skip:challenge", metric: "MEDIA_RELATIONS", delta: Math.round(-2 * media * 10) / 10, reason: "Skipped questions about an earlier statement.", halfLifeDays: HALF_LIFE.MEDIA_RELATIONS, playerId: null, otherPlayerId: null, teamId: null });
  }
  return out;
}
