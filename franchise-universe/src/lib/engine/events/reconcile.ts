/**
 * Reconciles freshly derived events with the stored ones. Pure: the server
 * applies the result.
 *
 * Identity is (dedupeKey, factsHash):
 *  - same key and hash, active      -> keep
 *  - same key and hash, invalidated -> reactivate (the facts are true again)
 *  - stored active, not derived     -> invalidate (with the reason)
 *  - derived, nothing stored        -> insert
 */
import { factsHash, type DetectedEvent } from "./types";

export interface StoredEvent {
  id: string;
  dedupeKey: string;
  factsHash: string;
  status: string;
}

export interface Reconciled {
  insert: Array<DetectedEvent & { factsHash: string; replaces: string | null }>;
  keep: StoredEvent[];
  reactivate: StoredEvent[];
  invalidate: Array<{ event: StoredEvent; reason: string; replacedBy: string | null }>;
}

export function reconcileEvents(stored: readonly StoredEvent[], derived: readonly DetectedEvent[]): Reconciled {
  const byIdentity = new Map<string, StoredEvent>();
  for (const s of stored) byIdentity.set(`${s.dedupeKey}|${s.factsHash}`, s);
  const derivedByKey = new Map<string, DetectedEvent & { factsHash: string }>();
  const out: Reconciled = { insert: [], keep: [], reactivate: [], invalidate: [] };
  const matched = new Set<string>();
  for (const d of derived) {
    const hash = factsHash(d.facts);
    const withHash = { ...d, factsHash: hash };
    derivedByKey.set(d.dedupeKey, withHash);
    const existing = byIdentity.get(`${d.dedupeKey}|${hash}`);
    if (existing) {
      matched.add(existing.id);
      if (existing.status === "ACTIVE") out.keep.push(existing);
      else out.reactivate.push(existing);
    }
  }
  const activeKeys = new Map<string, StoredEvent>();
  for (const s of stored) if (s.status === "ACTIVE") activeKeys.set(s.dedupeKey, s);
  for (const s of stored) {
    if (s.status !== "ACTIVE" || matched.has(s.id)) continue;
    const successor = derivedByKey.get(s.dedupeKey);
    out.invalidate.push({
      event: s,
      reason: successor ? "The facts changed after a game was corrected." : "No longer supported by the logged games.",
      replacedBy: successor ? successor.dedupeKey : null,
    });
  }
  for (const d of derivedByKey.values()) {
    if (byIdentity.has(`${d.dedupeKey}|${d.factsHash}`)) continue;
    const predecessor = activeKeys.get(d.dedupeKey);
    out.insert.push({ ...d, replaces: predecessor && predecessor.factsHash !== d.factsHash ? predecessor.id : null });
  }
  return out;
}
