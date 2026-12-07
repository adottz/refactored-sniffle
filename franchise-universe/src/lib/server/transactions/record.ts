/**
 * Roster moves and transactions: trades, signings, extensions, call-ups,
 * options, releases and retirements. Each one is a Transaction row (with the
 * players' prior state, so deleting it puts the roster back exactly), a change
 * to the players, and one action event the storyline engine turns into
 * coverage, arcs and consequences.
 *
 * Nothing here invents a move: every transaction is one the user entered.
 */
import type { Player, PrismaClient } from "@/generated/prisma/client";
import { DESIGNATIONS, ROLES, TRANSACTION_TYPES, type Role } from "@/lib/domain/enums";
import {
  ContractInputSchema,
  MoveInputSchema,
  SigningInputSchema,
  TradeInputSchema,
  type ContractInput,
  type MoveInput,
  type MoveKind,
  type PlayerData,
  type SigningInput,
  type TradeInput,
} from "@/lib/domain/inputs";
import { fillsNeed } from "@/lib/engine/daily/rumors";
import { teamDisplayName } from "@/lib/mlb/teams";
import { diffDays } from "@/lib/util/dates";
import { joinNames, parseJson } from "@/lib/util/format";
import type { DbClient } from "../db-types";
import { recordActionEvent, withdrawActionEvents } from "../engine/events";
import { ensurePlayerAccount } from "../roster/accounts";
import { actionContext, actionDate, ActionError, isRetroactive, markDirty, type ActionContext } from "../universe/context";

/** The event each transaction type records. */
export const TRANSACTION_EVENT: Record<string, string> = {
  TRADE: "TRADE_MADE",
  SIGNING: "PLAYER_SIGNED",
  EXTENSION: "CONTRACT_EXTENDED",
  CALL_UP: "CALL_UP",
  OPTION: "SENT_DOWN",
  RELEASE: "PLAYER_RELEASED",
  RETIREMENT: "RETIREMENT",
};

/** Player fields a transaction can change (restored when it is deleted). */
interface PlayerState {
  teamId: string | null;
  rosterStatus: string;
  role: string;
  salary: number | null;
  contractYears: number | null;
  contractExpiresAfter: number | null;
  contractNotes: string | null;
}

function stateOf(p: Player): PlayerState {
  return {
    teamId: p.teamId,
    rosterStatus: p.rosterStatus,
    role: p.role,
    salary: p.salary,
    contractYears: p.contractYears,
    contractExpiresAfter: p.contractExpiresAfter,
    contractNotes: p.contractNotes,
  };
}

function fullName(p: Pick<Player, "firstName" | "lastName">): string {
  return `${p.firstName} ${p.lastName}`;
}

function displayPlayer(p: Pick<Player, "id" | "firstName" | "lastName">) {
  return { id: p.id, name: fullName(p), lastName: p.lastName };
}

function issues(err: { issues: Array<{ path: PropertyKey[]; message: string }> }): string {
  return err.issues.map((i) => `${i.path.map(String).join(".") || "input"}: ${i.message}`).join("; ");
}

async function playerIn(tx: DbClient, franchiseId: string, id: string): Promise<Player> {
  const p = await tx.player.findUnique({ where: { id } });
  if (!p || p.franchiseId !== franchiseId) throw new ActionError("That player isn't on file in this universe.");
  return p;
}

/** A trade-deadline deal: on or before the deadline, within three weeks of it. */
function isDeadlineDeal(ctx: ActionContext, date: string): boolean {
  return date <= ctx.season.tradeDeadline && diffDays(date, ctx.season.tradeDeadline) <= 21;
}

/** Creates a player who joins the club (a trade or signing), with a social account when the personality calls for one. */
async function createJoiningPlayer(tx: DbClient, ctx: ActionContext, data: PlayerData): Promise<Player> {
  const p = await tx.player.create({
    data: {
      ...data,
      franchiseId: ctx.franchise.id,
      teamId: ctx.userTeam.id,
      rosterStatus: "ACTIVE",
      ageAsOfYear: data.age != null ? ctx.season.year : null,
    },
  });
  await ensurePlayerAccount(tx, ctx.franchise, p);
  return p;
}

// ---------------------------------------------------------------------------
// Simple moves

const MOVE_RULES: Record<MoveKind, { check: (p: Player, ctx: ActionContext) => string | null; next: Partial<PlayerState>; direction: "ACQUIRED" | "SENT"; summary: (name: string) => string }> = {
  CALL_UP: {
    check: (p, ctx) => (p.teamId === ctx.userTeam.id && p.rosterStatus === "MINORS" ? null : "Only a player in your minor-league system can be called up."),
    next: { rosterStatus: "ACTIVE" },
    direction: "ACQUIRED",
    summary: (n) => `Called up ${n} from the minors.`,
  },
  OPTION: {
    check: (p, ctx) => (p.teamId === ctx.userTeam.id && p.rosterStatus === "ACTIVE" ? null : "Only a player on the active roster can be sent down."),
    next: { rosterStatus: "MINORS" },
    direction: "SENT",
    summary: (n) => `Sent ${n} to the minors.`,
  },
  RELEASE: {
    check: (p, ctx) => (p.teamId === ctx.userTeam.id && ["ACTIVE", "MINORS", "INJURED"].includes(p.rosterStatus) ? null : "Only a player in your organization can be released."),
    next: { rosterStatus: "FREE_AGENT", teamId: null },
    direction: "SENT",
    summary: (n) => `Released ${n}.`,
  },
  RETIREMENT: {
    check: (p, ctx) => (p.rosterStatus !== "RETIRED" && (p.teamId === ctx.userTeam.id || p.rosterStatus === "FREE_AGENT") ? null : "Only a player in your organization (or a free agent on file) can retire here."),
    next: { rosterStatus: "RETIRED" },
    direction: "SENT",
    summary: (n) => `${n} retired.`,
  },
};

const MOVE_TYPE: Record<MoveKind, string> = { CALL_UP: "CALL_UP", OPTION: "OPTION", RELEASE: "RELEASE", RETIREMENT: "RETIREMENT" };

/** A call-up, option, release or retirement (inside an existing transaction). */
export async function moveInTx(tx: DbClient, ctx: ActionContext, input: { playerId: string; kind: MoveKind; date?: string | null; note?: string | null }): Promise<string> {
  const p = await playerIn(tx, ctx.franchise.id, input.playerId);
  const rule = MOVE_RULES[input.kind];
  const problem = rule.check(p, ctx);
  if (problem) throw new ActionError(problem);
  const date = await actionDate(tx, ctx, input.date);
  const type = MOVE_TYPE[input.kind];
  const t = await tx.transaction.create({
    data: {
      franchiseId: ctx.franchise.id,
      seasonId: ctx.season.id,
      date,
      type,
      summary: rule.summary(fullName(p)),
      notes: input.note ?? null,
      assets: { create: [{ direction: rule.direction, playerId: p.id, label: fullName(p), isProspect: p.isProspect, prevState: JSON.stringify(stateOf(p)) }] },
    },
  });
  await tx.player.update({ where: { id: p.id }, data: rule.next });
  await recordActionEvent(tx, {
    franchiseId: ctx.franchise.id,
    seasonId: ctx.season.id,
    type: TRANSACTION_EVENT[type],
    dedupeKey: `txn:${t.id}`,
    date,
    significance: p.isProspect || p.isRookie ? 45 : 35,
    facts: { transactionId: t.id, playerId: p.id },
    display: { note: input.note ?? null, player: displayPlayer(p) },
    playerIds: [p.id],
    teamIds: [ctx.userTeam.id],
    retroactive: isRetroactive(ctx, date),
  });
  return t.id;
}

export async function recordMove(client: PrismaClient, franchiseId: string, raw: MoveInput): Promise<{ transactionId: string }> {
  const parsed = MoveInputSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(issues(parsed.error));
  return client.$transaction(
    async (tx) => {
      const ctx = await actionContext(tx, franchiseId);
      const transactionId = await moveInTx(tx, ctx, parsed.data);
      await markDirty(tx, franchiseId);
      return { transactionId };
    },
    { timeout: 30_000, maxWait: 30_000 },
  );
}

// ---------------------------------------------------------------------------
// Signings and extensions

export async function recordSigning(client: PrismaClient, franchiseId: string, raw: SigningInput): Promise<{ transactionId: string; playerId: string }> {
  const parsed = SigningInputSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(issues(parsed.error));
  const input = parsed.data;
  return client.$transaction(
    async (tx) => {
      const ctx = await actionContext(tx, franchiseId);
      const date = await actionDate(tx, ctx, input.date);
      let p: Player;
      let created = false;
      let prev: PlayerState | null = null;
      if (input.playerId) {
        p = await playerIn(tx, franchiseId, input.playerId);
        if (p.teamId === ctx.userTeam.id && p.rosterStatus !== "FREE_AGENT") throw new ActionError(`${fullName(p)} is already in your organization. For a new contract, record an extension.`);
        if (p.rosterStatus === "RETIRED") throw new ActionError(`${fullName(p)} is retired.`);
        prev = stateOf(p);
      } else {
        p = await createJoiningPlayer(tx, ctx, input.newPlayer!);
        created = true;
      }
      const contract = {
        salary: input.salary ?? p.salary,
        contractYears: input.years ?? p.contractYears,
        contractExpiresAfter: input.years ? ctx.season.year + input.years - 1 : p.contractExpiresAfter,
      };
      p = await tx.player.update({ where: { id: p.id }, data: { teamId: ctx.userTeam.id, rosterStatus: "ACTIVE", ...contract } });
      if (!created) await ensurePlayerAccount(tx, ctx.franchise, p);
      const t = await tx.transaction.create({
        data: {
          franchiseId,
          seasonId: ctx.season.id,
          date,
          type: "SIGNING",
          summary: `Signed ${fullName(p)}${input.years ? ` (${input.years} year${input.years === 1 ? "" : "s"})` : ""}.`,
          notes: input.note ?? null,
          contractYears: input.years ?? null,
          contractSalary: input.salary ?? null,
          assets: { create: [{ direction: "ACQUIRED", playerId: p.id, label: fullName(p), isProspect: p.isProspect, created, prevState: prev ? JSON.stringify(prev) : null }] },
        },
      });
      await recordActionEvent(tx, {
        franchiseId,
        seasonId: ctx.season.id,
        type: "PLAYER_SIGNED",
        dedupeKey: `txn:${t.id}`,
        date,
        significance: (p.overall ?? 0) >= 80 ? 55 : 35,
        facts: { transactionId: t.id, playerId: p.id, years: input.years ?? null, salary: input.salary ?? null },
        display: { note: input.note ?? null, player: displayPlayer(p) },
        playerIds: [p.id],
        teamIds: [ctx.userTeam.id],
        retroactive: isRetroactive(ctx, date),
      });
      await markDirty(tx, franchiseId);
      return { transactionId: t.id, playerId: p.id };
    },
    { timeout: 30_000, maxWait: 30_000 },
  );
}

export async function recordExtension(client: PrismaClient, franchiseId: string, raw: ContractInput): Promise<{ transactionId: string }> {
  const parsed = ContractInputSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(issues(parsed.error));
  const input = parsed.data;
  if (!input.years && input.salary == null) throw new ActionError("Enter the years or the salary of the extension.");
  return client.$transaction(
    async (tx) => {
      const ctx = await actionContext(tx, franchiseId);
      const p = await playerIn(tx, franchiseId, input.playerId);
      if (p.teamId !== ctx.userTeam.id || !["ACTIVE", "MINORS", "INJURED"].includes(p.rosterStatus)) throw new ActionError("Only a player in your organization can sign an extension.");
      const date = await actionDate(tx, ctx, input.date);
      const prev = stateOf(p);
      // An extension adds years after the current deal.
      const lastYear = Math.max(p.contractExpiresAfter ?? ctx.season.year, ctx.season.year);
      await tx.player.update({
        where: { id: p.id },
        data: {
          salary: input.salary ?? p.salary,
          contractYears: input.years ? lastYear + input.years - ctx.season.year + 1 : p.contractYears,
          contractExpiresAfter: input.years ? lastYear + input.years : p.contractExpiresAfter,
        },
      });
      const t = await tx.transaction.create({
        data: {
          franchiseId,
          seasonId: ctx.season.id,
          date,
          type: "EXTENSION",
          summary: `Extended ${fullName(p)}${input.years ? ` (${input.years} more year${input.years === 1 ? "" : "s"})` : ""}.`,
          notes: input.note ?? null,
          contractYears: input.years ?? null,
          contractSalary: input.salary ?? null,
          assets: { create: [{ direction: "ACQUIRED", playerId: p.id, label: fullName(p), prevState: JSON.stringify(prev) }] },
        },
      });
      await recordActionEvent(tx, {
        franchiseId,
        seasonId: ctx.season.id,
        type: "CONTRACT_EXTENDED",
        dedupeKey: `txn:${t.id}`,
        date,
        significance: (p.overall ?? 0) >= 80 ? 55 : 35,
        facts: { transactionId: t.id, playerId: p.id, years: input.years ?? null, salary: input.salary ?? null },
        display: { note: input.note ?? null, player: displayPlayer(p) },
        playerIds: [p.id],
        teamIds: [ctx.userTeam.id],
        retroactive: isRetroactive(ctx, date),
      });
      await markDirty(tx, franchiseId);
      return { transactionId: t.id };
    },
    { timeout: 30_000, maxWait: 30_000 },
  );
}

// ---------------------------------------------------------------------------
// Trades

export async function recordTrade(client: PrismaClient, franchiseId: string, raw: TradeInput): Promise<{ transactionId: string; acquiredIds: string[] }> {
  const parsed = TradeInputSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(issues(parsed.error));
  const input = parsed.data;
  return client.$transaction(
    async (tx) => {
      const ctx = await actionContext(tx, franchiseId);
      const partner = await tx.team.findUnique({ where: { id: input.counterpartyTeamId } });
      if (!partner || partner.franchiseId !== franchiseId) throw new ActionError("Unknown trade partner.");
      if (partner.isUser) throw new ActionError("A club can't trade with itself.");
      const date = await actionDate(tx, ctx, input.date);

      // Who goes: players in your organization, or prospects named only by label.
      const sentPlayers: Player[] = [];
      const sentLabels: string[] = [];
      let sentProspects = 0;
      for (const s of input.sent) {
        if ("playerId" in s) {
          const p = await playerIn(tx, franchiseId, s.playerId);
          if (p.teamId !== ctx.userTeam.id || p.rosterStatus === "RETIRED" || p.rosterStatus === "FREE_AGENT") throw new ActionError(`${fullName(p)} isn't in your organization.`);
          if (sentPlayers.some((x) => x.id === p.id)) throw new ActionError(`${fullName(p)} is listed twice.`);
          sentPlayers.push(p);
          sentLabels.push(fullName(p));
          if (p.isProspect) sentProspects++;
        } else {
          sentLabels.push(s.label);
          if (s.isProspect) sentProspects++;
        }
      }
      // Who arrives: players on file elsewhere, or new players.
      const arriving: Array<{ player: Player; created: boolean; prev: PlayerState | null }> = [];
      for (const a of input.acquired) {
        if ("playerId" in a) {
          const p = await playerIn(tx, franchiseId, a.playerId);
          if (p.teamId === ctx.userTeam.id && p.rosterStatus !== "FREE_AGENT") throw new ActionError(`${fullName(p)} is already in your organization.`);
          if (p.rosterStatus === "RETIRED") throw new ActionError(`${fullName(p)} is retired.`);
          if (arriving.some((x) => x.player.id === p.id)) throw new ActionError(`${fullName(p)} is listed twice.`);
          arriving.push({ player: p, created: false, prev: stateOf(p) });
        } else {
          arriving.push({ player: await createJoiningPlayer(tx, ctx, a.newPlayer), created: true, prev: null });
        }
      }
      for (const a of arriving) {
        if (!a.created) {
          a.player = await tx.player.update({ where: { id: a.player.id }, data: { teamId: ctx.userTeam.id, rosterStatus: "ACTIVE" } });
          await ensurePlayerAccount(tx, ctx.franchise, a.player);
        }
      }
      for (const p of sentPlayers) await tx.player.update({ where: { id: p.id }, data: { teamId: partner.id, rosterStatus: "ACTIVE" } });

      const acquiredLabels = arriving.map((a) => fullName(a.player));
      const partnerName = teamDisplayName(partner);
      const summary = acquiredLabels.length
        ? `Acquired ${joinNames(acquiredLabels)} from the ${partnerName}${sentLabels.length ? ` for ${joinNames(sentLabels)}` : ""}.`
        : `Traded ${joinNames(sentLabels)} to the ${partnerName}.`;
      const t = await tx.transaction.create({
        data: {
          franchiseId,
          seasonId: ctx.season.id,
          date,
          type: "TRADE",
          counterpartyTeamId: partner.id,
          summary,
          notes: input.notes ?? null,
          assets: {
            create: [
              ...arriving.map((a) => ({ direction: "ACQUIRED", playerId: a.player.id, label: fullName(a.player), isProspect: a.player.isProspect, created: a.created, prevState: a.prev ? JSON.stringify(a.prev) : null })),
              ...input.sent.map((s, i) => {
                if ("playerId" in s) {
                  const p = sentPlayers.find((x) => x.id === s.playerId)!;
                  return { direction: "SENT", playerId: p.id, label: fullName(p), isProspect: p.isProspect, created: false, prevState: JSON.stringify(stateOf(p)) };
                }
                return { direction: "SENT", playerId: null, label: sentLabels[i], isProspect: s.isProspect, created: false, prevState: null };
              }),
            ],
          },
        },
      });

      // Rumors about these players end here: the deal is the news.
      const involved = [...arriving.map((a) => a.player.id), ...sentPlayers.map((p) => p.id)];
      const open = ["RUMOR", "HEATING_UP", "COOLING"];
      const rumors = await tx.tradeRumor.findMany({ where: { franchiseId, playerId: { in: involved }, status: { in: open } } });
      // A rumor that the club wanted a kind of player ends when a player like that arrives:
      // it came true with a club it named (or when it named none), otherwise the need was filled elsewhere.
      const wanted = await tx.tradeRumor.findMany({ where: { franchiseId, direction: "TARGET", playerId: null, status: { in: open }, date: { lte: date } } });
      const settled = [
        ...rumors.map((r) => ({ r, traded: true })),
        ...wanted
          .filter((r) => arriving.some((a) => fillsNeed(r.need, a.player.position)))
          .map((r) => {
            const linked = parseJson<string[]>(r.linkedTeamIds, []);
            return { r, traded: !linked.length || linked.includes(partner.id) };
          }),
      ];
      for (const { r, traded } of settled) {
        const text = traded ? "The rumor ended in a trade." : `The ${ctx.userTeam.name} filled the need in a deal with the ${partner.name} instead.`;
        await tx.tradeRumor.update({
          where: { id: r.id },
          data: {
            status: traded ? "COMPLETED" : "DEAD",
            resolvedDate: date,
            resolvedTransactionId: t.id,
            updates: JSON.stringify([...parseJson<unknown[]>(r.updates, []), { date, text: traded ? "A trade was completed." : text, status: traded ? "COMPLETED" : "DEAD", transactionId: t.id }]),
          },
        });
        await recordActionEvent(tx, {
          franchiseId,
          seasonId: ctx.season.id,
          type: "RUMOR_RESOLVED",
          dedupeKey: `rumor:${r.id}:resolved`,
          date,
          significance: 20,
          facts: { rumorId: r.id, playerId: r.playerId, direction: r.direction, status: traded ? "TRADED" : "FILLED", transactionId: t.id },
          display: { subject: r.subjectLabel, statusLabel: traded ? "Traded" : "Need filled elsewhere", text },
          playerIds: r.playerId ? [r.playerId] : [],
          teamIds: [ctx.userTeam.id],
          origin: "SYSTEM",
          dataBasis: "VERIFIED",
        });
      }

      const acquired = arriving.map((a) => a.player);
      const star = acquired.some((p) => (p.overall ?? 0) >= 80 || p.role === "ACE" || p.role === "CLOSER");
      await recordActionEvent(tx, {
        franchiseId,
        seasonId: ctx.season.id,
        type: "TRADE_MADE",
        dedupeKey: `txn:${t.id}`,
        date,
        significance: star ? 75 : 55,
        facts: {
          transactionId: t.id,
          acquired: acquired.map((p) => p.id),
          sent: sentPlayers.map((p) => p.id),
          acquiredLabels,
          sentLabels,
          sentProspects,
          counterpartyTeamId: partner.id,
          deadline: isDeadlineDeal(ctx, date),
        },
        display: { partner: partnerName, notes: input.notes ?? null, designation: DESIGNATIONS[ctx.franchise.designation as keyof typeof DESIGNATIONS] ?? null },
        playerIds: involved,
        teamIds: [ctx.userTeam.id, partner.id],
        retroactive: isRetroactive(ctx, date),
      });
      await markDirty(tx, franchiseId);
      return { transactionId: t.id, acquiredIds: acquired.map((p) => p.id) };
    },
    { timeout: 30_000, maxWait: 30_000 },
  );
}

// ---------------------------------------------------------------------------
// Undo

/**
 * Deletes a transaction and puts the roster back as it was before it. Its
 * coverage is withdrawn (retracted with a note). Refused when a later move
 * involves the same players: undo that one first, so nothing is lost.
 */
export async function deleteTransaction(client: PrismaClient, franchiseId: string, transactionId: string): Promise<void> {
  await client.$transaction(
    async (tx) => {
      const t = await tx.transaction.findUnique({ where: { id: transactionId }, include: { assets: true } });
      if (!t || t.franchiseId !== franchiseId) throw new ActionError("That transaction doesn't exist in this universe.");
      const playerIds = t.assets.map((a) => a.playerId).filter((x): x is string => Boolean(x));
      if (playerIds.length) {
        const later = await tx.transaction.findFirst({
          where: { franchiseId, id: { not: t.id }, assets: { some: { playerId: { in: playerIds } } }, OR: [{ date: { gt: t.date } }, { date: t.date, createdAt: { gt: t.createdAt } }] },
          include: { assets: true },
        });
        if (later) throw new ActionError(`A later move involves the same player (${later.summary}). Delete that one first.`);
      }
      await undoTransactionInTx(tx, franchiseId, t);
      await markDirty(tx, franchiseId);
    },
    { timeout: 30_000, maxWait: 30_000 },
  );
}

/**
 * Puts the roster back as it was before a transaction and removes it with its
 * coverage. The caller checks that no later move depends on it (undoing a
 * season's moves newest first satisfies that).
 */
export async function undoTransactionInTx(tx: DbClient, franchiseId: string, t: { id: string; type: string; counterpartyTeamId: string | null; assets: Array<{ playerId: string | null; created: boolean; prevState: string | null }> }): Promise<void> {
  for (const a of t.assets) {
    if (!a.playerId) continue;
    const p = await tx.player.findUnique({ where: { id: a.playerId } });
    if (!p) continue;
    if (a.created) {
      const used = await tx.playerGameStat.count({ where: { playerId: p.id } });
      const otherAssets = await tx.transactionAsset.count({ where: { playerId: p.id, transactionId: { not: t.id } } });
      if (used === 0 && otherAssets === 0) {
        await tx.socialAccount.deleteMany({ where: { playerId: p.id } });
        await tx.player.delete({ where: { id: p.id } });
      } else {
        // Played for you already: keep the history, send them back.
        await tx.player.update({ where: { id: p.id }, data: { teamId: t.counterpartyTeamId, rosterStatus: t.counterpartyTeamId ? "ACTIVE" : "FREE_AGENT" } });
      }
      continue;
    }
    const prev = parseJson<PlayerState | null>(a.prevState, null);
    if (prev) await tx.player.update({ where: { id: p.id }, data: prev });
  }
  // Rumors this deal ended go back to being rumors.
  const rumors = await tx.tradeRumor.findMany({ where: { franchiseId, resolvedTransactionId: t.id } });
  for (const r of rumors) {
    // Drop what the trade wrote (tagged with it; older entries were the only COMPLETED one).
    const updates = parseJson<Array<{ status?: string; transactionId?: string }>>(r.updates, []).filter((u) => u.status !== "COMPLETED" && u.transactionId !== t.id);
    const lastStatus = [...updates].reverse().find((u) => u.status === "RUMOR" || u.status === "HEATING_UP" || u.status === "COOLING")?.status ?? "RUMOR";
    await tx.tradeRumor.update({ where: { id: r.id }, data: { status: lastStatus, resolvedDate: null, resolvedTransactionId: null, updates: JSON.stringify(updates) } });
    await withdrawActionEvents(tx, franchiseId, `rumor:${r.id}:resolved`, "The trade it ended in was deleted.");
  }
  await withdrawActionEvents(tx, franchiseId, `txn:${t.id}`, `The ${TRANSACTION_TYPES[t.type as keyof typeof TRANSACTION_TYPES]?.toLowerCase() ?? "transaction"} was deleted.`);
  await tx.transaction.delete({ where: { id: t.id } });
}

/** Default role for a player joining with only a position known. */
export function defaultRole(position: string): Role {
  if (position === "SP") return "ROTATION";
  if (position === "RP") return "MIDDLE_RELIEF";
  return "STARTER";
}

export const ROLE_OPTIONS = ROLES;
