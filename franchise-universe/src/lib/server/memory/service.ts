/**
 * The universe's memory: what the manager promised and said in public, and
 * how each one turned out. Verdicts come from the engine (judged against
 * logged facts on every run); a promise the data can't judge waits for you
 * to mark it, and your verdict always wins over the engine's.
 */
import { PromiseSettleSchema, type PromiseSettleInput } from "@/lib/domain/inputs";
import { MEMORY_CLAIMS } from "@/lib/engine/memory/evaluate";
import type { DbClient } from "../db-types";
import { ActionError, markDirty } from "../universe/context";

const SOURCE_LABELS: Record<string, string> = {
  PRESS: "Press conference",
  CONVERSATION: "Clubhouse conversation",
  MEETING: "Front office meeting",
  USER: "Added by you",
};

const STATUS_LABELS: Record<string, string> = {
  OPEN: "Open",
  KEPT: "Kept",
  BROKEN: "Broken",
  CONTRADICTED: "Contradicted",
  EXPIRED: "Couldn't be verified",
  SUPERSEDED: "Superseded",
};

export interface MemoryView {
  id: string;
  date: string;
  kind: string;
  claim: string;
  claimLabel: string;
  /** The words, verbatim. */
  text: string;
  subject: { id: string; name: string } | null;
  importance: number;
  dueDate: string | null;
  status: string;
  statusLabel: string;
  resolvedDate: string | null;
  verdictNote: string | null;
  userResolution: string | null;
  userResolvedDate: string | null;
  sourceType: string;
  sourceLabel: string;
  /** Promises can be marked kept or broken by hand. */
  canSettle: boolean;
}

export async function listMemory(db: DbClient, franchiseId: string, opts: { kinds?: string[]; statuses?: string[]; playerId?: string; limit?: number } = {}): Promise<MemoryView[]> {
  const rows = await db.memoryFact.findMany({
    where: {
      franchiseId,
      ...(opts.kinds ? { kind: { in: opts.kinds } } : {}),
      ...(opts.statuses ? { status: { in: opts.statuses } } : {}),
      ...(opts.playerId ? { subjectPlayerId: opts.playerId } : {}),
    },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    take: opts.limit ?? 100,
  });
  const ids = Array.from(new Set(rows.map((r) => r.subjectPlayerId).filter((x): x is string => Boolean(x))));
  const names = new Map((ids.length ? await db.player.findMany({ where: { id: { in: ids } }, select: { id: true, firstName: true, lastName: true } }) : []).map((p) => [p.id, `${p.firstName} ${p.lastName}`]));
  return rows.map((m) => ({
    id: m.id,
    date: m.date,
    kind: m.kind,
    claim: m.claim,
    claimLabel: MEMORY_CLAIMS[m.claim as keyof typeof MEMORY_CLAIMS] ?? m.claim,
    text: m.text,
    subject: m.subjectPlayerId ? { id: m.subjectPlayerId, name: names.get(m.subjectPlayerId) ?? "A former player" } : null,
    importance: m.importance,
    dueDate: m.dueDate,
    status: m.status,
    statusLabel: STATUS_LABELS[m.status] ?? m.status,
    resolvedDate: m.resolvedDate,
    verdictNote: m.verdictNote,
    userResolution: m.userResolution,
    userResolvedDate: m.userResolvedDate,
    sourceType: m.sourceType,
    sourceLabel: SOURCE_LABELS[m.sourceType] ?? m.sourceType,
    canSettle: m.kind === "PROMISE",
  }));
}

/**
 * Marks a promise kept or broken by hand (null clears your verdict and lets
 * the engine judge again). The engine turns it into a kept or broken promise,
 * with the consequences that carries, on its next run.
 */
export async function settlePromise(db: DbClient, franchiseId: string, memoryId: string, raw: PromiseSettleInput): Promise<void> {
  const parsed = PromiseSettleSchema.safeParse(raw);
  if (!parsed.success) throw new ActionError(parsed.error.issues.map((i) => i.message).join("; "));
  const m = await db.memoryFact.findUnique({ where: { id: memoryId } });
  if (!m || m.franchiseId !== franchiseId) throw new ActionError("Promise not found.");
  if (m.kind !== "PROMISE") throw new ActionError("Only promises can be marked kept or broken.");
  const today = (await db.franchise.findUnique({ where: { id: franchiseId }, select: { currentDate: true } }))!.currentDate;
  if (today < m.date) throw new ActionError("This promise hasn't been made yet on the universe's calendar.");
  const resolution = parsed.data.resolution;
  await db.memoryFact.update({ where: { id: m.id }, data: { userResolution: resolution, userResolvedDate: resolution ? today : null } });
  await markDirty(db, franchiseId);
}
