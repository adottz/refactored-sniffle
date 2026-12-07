/**
 * Memory evaluation: promises and public statements checked against what
 * actually happened. Pure and re-run on every engine pass, like detection, so
 * a corrected game or an undone move corrects the verdict too.
 *
 * Verdicts only come from logged facts (role changes, transactions, results,
 * and in COMPLETE tracking mode, appearances) or from the user marking a
 * promise kept or broken by hand. When the logged data can't settle a promise
 * (playing time in NOTABLE mode), it expires unverified instead of being
 * declared broken.
 */
import { ROLE_RANK, type Role } from "@/lib/domain/enums";
import type { DetectedEvent } from "@/lib/engine/events/types";
import { isWin, regularSeason, sortGames, type GameRecord } from "@/lib/stats/types";
import { addDays, formatLong } from "@/lib/util/dates";
import { fixArticles } from "@/lib/util/grammar";

export const MEMORY_CLAIMS = {
  MORE_PLAYING_TIME: "More playing time",
  ROLE_ASSURANCE: "Role is safe",
  NO_TRADE: "Won't be traded",
  NO_CHANGES: "No changes coming",
  CHANGES_COMING: "Changes are coming",
  STAND_PAT: "Standing pat at the deadline",
  BUY_AT_DEADLINE: "Buying at the deadline",
  SELL_AT_DEADLINE: "Selling at the deadline",
  DISMISS_RUMOR: "Dismissed a trade rumor",
  GUARANTEE_WIN: "Guaranteed a win",
  GUARANTEE_PLAYOFFS: "Guaranteed the playoffs",
  PUBLIC_PRAISE: "Praised publicly",
  PUBLIC_CRITICISM: "Criticized publicly",
  BLAME_SELF: "Took the blame",
  BLAME_PLAYERS: "Blamed the players",
  BLAME_UMPIRES: "Blamed the umpires",
  CONFIRM_INTEREST: "Confirmed trade interest",
  INJURY_OPTIMISM: "Optimistic about an injury",
  WINNING_RECORD: "A winning record by a date",
  EXTEND_PLAYER: "Extend a player's contract",
  OTHER: "Other",
} as const;
export type MemoryClaim = keyof typeof MEMORY_CLAIMS;

export interface MemoryInput {
  id: string;
  date: string;
  /** STATEMENT | PROMISE | STANCE | DIRECTIVE | RESOLUTION | FACT */
  kind: string;
  claim: string;
  subjectPlayerId: string | null;
  /** Verbatim words (a press answer, a promise as phrased). */
  text: string;
  dueDate: string | null;
  /** PRESS | CONVERSATION | MEETING | USER */
  sourceType: string;
  userResolution: string | null;
  userResolvedDate: string | null;
  /** When it was said (ms), to tell a move made later the same day from one made earlier. */
  at?: number;
}

export interface RoleChangeFact {
  date: string;
  playerId: string;
  from: string;
  to: string;
}

export interface MoveFact {
  date: string;
  /** TRADE_AWAY | TRADE_IN | SENT_DOWN | RELEASED | CALL_UP | EXTENDED */
  kind: string;
  playerId: string | null;
  /** For trades: the transaction, so one trade counts once. */
  transactionId?: string | null;
  /** When it was logged (ms), for moves on the same day as a commitment. */
  at?: number;
}

export interface MemoryWorld {
  seasonId: string;
  asOfDate: string;
  userTeamId: string;
  statTracking: "NOTABLE" | "COMPLETE";
  tradeDeadline: string;
  games: readonly GameRecord[];
  roleChanges: readonly RoleChangeFact[];
  moves: readonly MoveFact[];
  playerNames: Map<string, string>;
  managerName: string;
  /** Set when the season is complete: MISSED, WILD_CARD, ... CHAMPION. */
  postseasonResult: string | null;
  seasonCompletedDate: string | null;
  /** Record entering tracking (a winning record counts every game of the season). */
  prior: { wins: number; losses: number };
}

export interface MemoryVerdict {
  id: string;
  /** OPEN | KEPT | BROKEN | EXPIRED (unverifiable) | CONTRADICTED */
  status: string;
  resolvedDate: string | null;
  /** Plain-words reason shown on the memory page. */
  note: string | null;
}

export interface MemoryResult {
  events: DetectedEvent[];
  verdicts: MemoryVerdict[];
}

const PROMISE_WINDOW: Record<string, number> = { MORE_PLAYING_TIME: 14, ROLE_ASSURANCE: 30, NO_TRADE: 45 };
const CONTRADICTION_WINDOW: Record<string, number> = { ROLE_ASSURANCE: 30, NO_CHANGES: 7, DISMISS_RUMOR: 30, MORE_PLAYING_TIME: 14, NO_TRADE: 45 };

function rank(role: string): number {
  return ROLE_RANK[role as Role] ?? 0;
}

function within(date: string, start: string, end: string): boolean {
  return date > start && date <= end;
}

/** The first thing that happened to a player in a window that undercuts a promise of role or playing time. */
function firstSetback(w: MemoryWorld, playerId: string, start: string, end: string, includeDemotion = true): { date: string; text: string } | null {
  const name = w.playerNames.get(playerId) ?? "the player";
  const hits: Array<{ date: string; text: string }> = [];
  for (const r of w.roleChanges) {
    if (r.playerId !== playerId || !within(r.date, start, end)) continue;
    if (includeDemotion && rank(r.to) < rank(r.from)) hits.push({ date: r.date, text: `${name} was moved to a smaller role on ${formatLong(r.date)}.` });
  }
  for (const m of w.moves) {
    if (m.playerId !== playerId || !within(m.date, start, end)) continue;
    if (m.kind === "TRADE_AWAY") hits.push({ date: m.date, text: `${name} was traded on ${formatLong(m.date)}.` });
    if (m.kind === "SENT_DOWN") hits.push({ date: m.date, text: `${name} was sent down on ${formatLong(m.date)}.` });
    if (m.kind === "RELEASED") hits.push({ date: m.date, text: `${name} was released on ${formatLong(m.date)}.` });
  }
  hits.sort((a, b) => (a.date < b.date ? -1 : 1));
  return hits[0] ?? null;
}

function promotion(w: MemoryWorld, playerId: string, start: string, end: string): { date: string } | null {
  const r = w.roleChanges.filter((x) => x.playerId === playerId && within(x.date, start, end) && rank(x.to) > rank(x.from)).sort((a, b) => (a.date < b.date ? -1 : 1))[0];
  return r ? { date: r.date } : null;
}

/** Share of the team's games in a window in which the player has a logged line (COMPLETE mode only). */
function appearanceShare(w: MemoryWorld, playerId: string, start: string, end: string): { share: number; games: number } {
  const games = regularSeason(w.games).filter((g) => within(g.date, start, end));
  if (!games.length) return { share: 0, games: 0 };
  const played = games.filter((g) => g.lines.some((l) => l.playerId === playerId)).length;
  return { share: played / games.length, games: games.length };
}

/** Who a promise was made to: reporters (public), the front office, or a player. */
export function audienceOf(m: Pick<MemoryInput, "sourceType">): "PUBLIC" | "FRONT_OFFICE" | "PLAYER" {
  return m.sourceType === "PRESS" ? "PUBLIC" : m.sourceType === "MEETING" ? "FRONT_OFFICE" : "PLAYER";
}

/** A move logged after the commitment: a later day, or later the same day. */
function after(move: MoveFact, m: MemoryInput): boolean {
  if (move.date !== m.date) return move.date > m.date;
  return move.at != null && m.at != null && move.at > m.at;
}

/** Record through a date: the record entering tracking plus logged regular-season games. */
function recordThrough(w: MemoryWorld, date: string): { wins: number; losses: number } {
  const reg = regularSeason(w.games).filter((g) => g.date <= date);
  return { wins: w.prior.wins + reg.filter(isWin).length, losses: w.prior.losses + reg.filter((g) => !isWin(g)).length };
}

/**
 * Commitments made to the owner or the general manager. Deadline plans are
 * judged on logged trades, a winning record on the logged record at the due
 * date, the playoffs on the season's result and an extension on a logged
 * extension. What the data can't settle expires for you to mark.
 */
function frontOfficeVerdict(m: MemoryInput, w: MemoryWorld): MemoryVerdict {
  const open: MemoryVerdict = { id: m.id, status: "OPEN", resolvedDate: null, note: null };
  const verdict = (status: string, date: string, note: string): MemoryVerdict => ({ id: m.id, status, resolvedDate: date, note });
  const deadline = w.tradeDeadline;
  const name = (id: string | null) => (id && w.playerNames.get(id)) || "a player";
  const trades = (kinds: string[]) =>
    w.moves
      .filter((x) => kinds.includes(x.kind) && after(x, m) && x.date <= deadline && x.date <= w.asOfDate)
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.at ?? 0) - (b.at ?? 0)));
  switch (m.claim) {
    case "BUY_AT_DEADLINE":
    case "SELL_AT_DEADLINE":
    case "STAND_PAT": {
      if (m.date > deadline) return verdict("EXPIRED", m.date, "Made after the trade deadline, so the logged trades can't settle it. Mark it kept or broken yourself.");
      const passed = w.asOfDate > deadline;
      const dayAfter = addDays(deadline, 1);
      if (m.claim === "STAND_PAT") {
        const t = trades(["TRADE_IN", "TRADE_AWAY"])[0];
        if (t) return verdict("BROKEN", t.date, `On ${formatLong(t.date)}, the club made a trade.`);
        return passed ? verdict("KEPT", dayAfter, "The deadline passed without a trade.") : open;
      }
      const buy = m.claim === "BUY_AT_DEADLINE";
      const t = trades([buy ? "TRADE_IN" : "TRADE_AWAY"])[0];
      if (t) return verdict("KEPT", t.date, buy ? `On ${formatLong(t.date)}, the club traded for ${name(t.playerId)}.` : `On ${formatLong(t.date)}, the club traded away ${name(t.playerId)}.`);
      return passed ? verdict("BROKEN", dayAfter, buy ? "The deadline passed without a trade that added a player." : "The deadline passed without a trade that moved a player out.") : open;
    }
    case "WINNING_RECORD": {
      const due = m.dueDate;
      // Judged the day after, once that day's game has had its chance to be logged.
      if (!due || w.asOfDate <= due) return open;
      const r = recordThrough(w, due);
      const note = `On ${formatLong(due)}, the logged record was ${r.wins}-${r.losses}.`;
      return verdict(r.wins > r.losses ? "KEPT" : "BROKEN", due, note);
    }
    case "GUARANTEE_PLAYOFFS": {
      if (!w.postseasonResult || !w.seasonCompletedDate) return open;
      return w.postseasonResult === "MISSED" ? verdict("BROKEN", w.seasonCompletedDate, "The season ended without a playoff berth.") : verdict("KEPT", w.seasonCompletedDate, "The club reached the postseason.");
    }
    case "EXTEND_PLAYER": {
      const pid = m.subjectPlayerId;
      if (!pid) return open;
      const due = m.dueDate ?? w.asOfDate;
      const end = w.asOfDate < due ? w.asOfDate : due;
      const hits = w.moves
        .filter((x) => x.playerId === pid && (x.kind === "EXTENDED" || x.kind === "TRADE_AWAY" || x.kind === "RELEASED") && after(x, m) && x.date <= end)
        .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.at ?? 0) - (b.at ?? 0)));
      const first = hits[0];
      if (first?.kind === "EXTENDED") return verdict("KEPT", first.date, `${name(pid)} signed an extension on ${formatLong(first.date)}.`);
      if (first) return verdict("BROKEN", first.date, `${name(pid)} was ${first.kind === "TRADE_AWAY" ? "traded" : "released"} on ${formatLong(first.date)}.`);
      return w.asOfDate > due ? verdict("EXPIRED", due, `No extension was logged by ${formatLong(due)}. If one was agreed, mark it kept.`) : open;
    }
    default: {
      const due = m.dueDate;
      return due && w.asOfDate > due ? verdict("EXPIRED", due, "The due date passed. Mark it kept or broken yourself; the logged data can't settle it.") : open;
    }
  }
}

export function evaluateMemory(facts: readonly MemoryInput[], w: MemoryWorld): MemoryResult {
  const events: DetectedEvent[] = [];
  const verdicts: MemoryVerdict[] = [];
  const team = [w.userTeamId];
  const games = sortGames(w.games);

  const promiseEvent = (m: MemoryInput, kept: boolean, date: string, note: string, by: "AUTO" | "USER"): DetectedEvent => ({
    type: kept ? "PROMISE_KEPT" : "PROMISE_BROKEN",
    dedupeKey: `promise:${m.id}:${kept ? "kept" : "broken"}`,
    date,
    gameId: null,
    significance: kept ? 35 : 55,
    dataBasis: by === "USER" ? "VERIFIED" : "DERIVED",
    facts: { memoryId: m.id, playerId: m.subjectPlayerId, claim: m.claim, public: m.sourceType === "PRESS", audience: audienceOf(m), by },
    // A promise made behind closed doors is kept or broken behind them too.
    display: { text: m.text, quote: m.sourceType === "PRESS" ? m.text : null, quoteDate: m.date, note, player: m.subjectPlayerId ? { id: m.subjectPlayerId, name: w.playerNames.get(m.subjectPlayerId) ?? null } : null, ...(m.sourceType === "PRESS" ? {} : { private: true }) },
    playerIds: m.subjectPlayerId ? [m.subjectPlayerId] : [],
    teamIds: team,
  });

  const contradiction = (m: MemoryInput, date: string, action: string): DetectedEvent => ({
    type: "STATEMENT_CONTRADICTED",
    dedupeKey: `contradiction:${m.id}`,
    date,
    gameId: null,
    significance: 50,
    dataBasis: "DERIVED",
    facts: { memoryId: m.id, playerId: m.subjectPlayerId, claim: m.claim },
    display: {
      quote: m.text,
      quoteDate: m.date,
      action,
      text: `On ${formatLong(m.date)}, ${w.managerName} said: "${m.text}" ${action}`,
    },
    playerIds: m.subjectPlayerId ? [m.subjectPlayerId] : [],
    teamIds: team,
  });

  for (const m of facts) {
    // ---------------------------------------------------------------- promises
    if (m.kind === "PROMISE") {
      if (m.userResolution === "KEPT" || m.userResolution === "BROKEN") {
        const date = m.userResolvedDate ?? w.asOfDate;
        const kept = m.userResolution === "KEPT";
        events.push(promiseEvent(m, kept, date, "Marked by you.", "USER"));
        verdicts.push({ id: m.id, status: m.userResolution, resolvedDate: date, note: "Marked by you." });
        continue;
      }
      if (m.sourceType === "MEETING") {
        // A commitment to the front office: judged on trades, extensions and the record.
        const v = frontOfficeVerdict(m, w);
        if (v.status === "KEPT" || v.status === "BROKEN") events.push(promiseEvent(m, v.status === "KEPT", v.resolvedDate!, v.note!, "AUTO"));
        verdicts.push(v);
        continue;
      }
      const pid = m.subjectPlayerId;
      const window = PROMISE_WINDOW[m.claim];
      if (!pid || window == null) {
        // Promises the data can't check wait for the user to mark them.
        const due = m.dueDate;
        verdicts.push(due && w.asOfDate > due ? { id: m.id, status: "EXPIRED", resolvedDate: due, note: "The due date passed. Mark it kept or broken yourself; the logged data can't settle it." } : { id: m.id, status: "OPEN", resolvedDate: null, note: null });
        continue;
      }
      const due = m.dueDate ?? addDays(m.date, window);
      const end = w.asOfDate < due ? w.asOfDate : due;
      const setback = firstSetback(w, pid, m.date, end, true);
      if (setback) {
        events.push(promiseEvent(m, false, setback.date, setback.text, "AUTO"));
        verdicts.push({ id: m.id, status: "BROKEN", resolvedDate: setback.date, note: setback.text });
        continue;
      }
      if (m.claim === "MORE_PLAYING_TIME") {
        const up = promotion(w, pid, m.date, end);
        if (up) {
          const note = `${w.playerNames.get(pid) ?? "The player"} moved into a bigger role on ${formatLong(up.date)}.`;
          events.push(promiseEvent(m, true, up.date, note, "AUTO"));
          verdicts.push({ id: m.id, status: "KEPT", resolvedDate: up.date, note });
          continue;
        }
      }
      if (w.asOfDate < due) {
        verdicts.push({ id: m.id, status: "OPEN", resolvedDate: null, note: null });
        continue;
      }
      // The window is over with no setback.
      if (m.claim === "MORE_PLAYING_TIME") {
        if (w.statTracking !== "COMPLETE") {
          verdicts.push({ id: m.id, status: "EXPIRED", resolvedDate: due, note: "Playing time can't be checked when only notable performances are logged. Mark it kept or broken yourself." });
          continue;
        }
        const { share, games: n } = appearanceShare(w, pid, m.date, due);
        if (n < 3) {
          verdicts.push({ id: m.id, status: "EXPIRED", resolvedDate: due, note: "Too few games were logged in the window to judge." });
          continue;
        }
        const kept = share >= 0.5;
        const note = `${w.playerNames.get(pid) ?? "The player"} appeared in ${Math.round(share * n)} of ${n} logged games after the promise.`;
        events.push(promiseEvent(m, kept, due, note, "AUTO"));
        verdicts.push({ id: m.id, status: kept ? "KEPT" : "BROKEN", resolvedDate: due, note });
        continue;
      }
      const note = `No demotion, trade or send-down through ${formatLong(due)}.`;
      events.push(promiseEvent(m, true, due, note, "AUTO"));
      verdicts.push({ id: m.id, status: "KEPT", resolvedDate: due, note });
      continue;
    }

    // ------------------------------------------------------------- statements
    if (m.kind !== "STATEMENT") continue;
    const pid = m.subjectPlayerId;
    let hit: { date: string; text: string } | null = null;
    switch (m.claim) {
      case "ROLE_ASSURANCE":
      case "MORE_PLAYING_TIME":
      case "NO_TRADE":
      case "DISMISS_RUMOR": {
        if (!pid) break;
        const end = addDays(m.date, CONTRADICTION_WINDOW[m.claim]);
        const tradeOnly = m.claim === "NO_TRADE" || m.claim === "DISMISS_RUMOR";
        const s = firstSetback(w, pid, m.date, w.asOfDate < end ? w.asOfDate : end, !tradeOnly);
        if (s && (!tradeOnly || s.text.includes("traded"))) hit = s;
        break;
      }
      case "NO_CHANGES": {
        const end = addDays(m.date, CONTRADICTION_WINDOW.NO_CHANGES);
        const role = w.roleChanges.filter((r) => within(r.date, m.date, end) && r.date <= w.asOfDate).sort((a, b) => (a.date < b.date ? -1 : 1))[0];
        const move = w.moves.filter((x) => within(x.date, m.date, end) && x.date <= w.asOfDate && x.kind !== "CALL_UP").sort((a, b) => (a.date < b.date ? -1 : 1))[0];
        const first = [role ? { date: role.date, text: `Days later, on ${formatLong(role.date)}, ${w.playerNames.get(role.playerId) ?? "a player"} changed roles.` } : null, move ? { date: move.date, text: `Days later, on ${formatLong(move.date)}, the roster changed${move.playerId && w.playerNames.get(move.playerId) ? ` (${w.playerNames.get(move.playerId)})` : ""}.` } : null]
          .filter((x): x is { date: string; text: string } => Boolean(x))
          .sort((a, b) => (a.date < b.date ? -1 : 1))[0];
        if (first) hit = first;
        break;
      }
      case "CHANGES_COMING": {
        const end = addDays(m.date, 10);
        if (w.asOfDate < end) break;
        const any = w.roleChanges.some((r) => within(r.date, m.date, end)) || w.moves.some((x) => within(x.date, m.date, end));
        if (!any) hit = { date: end, text: "Ten days later, nothing had changed: no role changes and no roster moves." };
        break;
      }
      case "STAND_PAT": {
        if (m.date > w.tradeDeadline) break;
        const trade = w.moves.filter((x) => (x.kind === "TRADE_IN" || x.kind === "TRADE_AWAY") && within(x.date, m.date, w.tradeDeadline) && x.date <= w.asOfDate).sort((a, b) => (a.date < b.date ? -1 : 1))[0];
        if (trade) hit = { date: trade.date, text: `On ${formatLong(trade.date)}, the club made a trade.` };
        break;
      }
      case "BUY_AT_DEADLINE":
      case "SELL_AT_DEADLINE": {
        if (m.date > w.tradeDeadline || w.asOfDate <= w.tradeDeadline) break;
        const traded = w.moves.some((x) => (x.kind === "TRADE_IN" || x.kind === "TRADE_AWAY") && within(x.date, m.date, w.tradeDeadline));
        if (!traded) hit = { date: addDays(w.tradeDeadline, 1), text: "The deadline passed without a trade." };
        break;
      }
      case "GUARANTEE_WIN": {
        const next = games.find((g) => g.date > m.date);
        if (next && next.date <= w.asOfDate && !isWin(next)) hit = { date: next.date, text: fixArticles(`The next game, on ${formatLong(next.date)}, was a ${next.runsAgainst}-${next.runsFor} loss.`) };
        break;
      }
      case "GUARANTEE_PLAYOFFS": {
        if (w.postseasonResult === "MISSED" && w.seasonCompletedDate) hit = { date: w.seasonCompletedDate, text: "The season ended without a playoff berth." };
        break;
      }
    }
    if (hit) {
      events.push(contradiction(m, hit.date, hit.text));
      verdicts.push({ id: m.id, status: "CONTRADICTED", resolvedDate: hit.date, note: hit.text });
    } else {
      verdicts.push({ id: m.id, status: "OPEN", resolvedDate: null, note: null });
    }
  }
  return { events, verdicts };
}
