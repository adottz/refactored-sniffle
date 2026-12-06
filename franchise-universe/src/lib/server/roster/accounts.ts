/**
 * Player social accounts: players whose personality keeps a public profile
 * get one when they join the club (the same rule as at setup).
 */
import type { Franchise, Player } from "@/generated/prisma/client";
import { playerAccount, SOCIAL_PERSONALITIES } from "@/lib/engine/social/accounts";
import type { DbClient } from "../db-types";

export async function ensurePlayerAccount(tx: DbClient, franchise: Pick<Franchise, "id" | "seed">, p: Player): Promise<void> {
  if (!SOCIAL_PERSONALITIES.has(p.personality) || p.rosterStatus === "RETIRED") return;
  const existing = await tx.socialAccount.findUnique({ where: { playerId: p.id } });
  if (existing) return;
  const seedAccount = playerAccount(p, franchise.seed);
  let handle = seedAccount.handle || "player";
  for (let i = 2; await tx.socialAccount.findUnique({ where: { franchiseId_handle: { franchiseId: franchise.id, handle } } }); i++) handle = `${seedAccount.handle}${i}`;
  await tx.socialAccount.create({
    data: {
      franchiseId: franchise.id,
      handle,
      displayName: seedAccount.displayName,
      archetype: "PLAYER",
      bio: seedAccount.bio,
      followers: seedAccount.followers,
      verified: true,
      avatarHue: seedAccount.avatarHue,
      reputation: seedAccount.reputation,
      playerId: p.id,
    },
  });
}
