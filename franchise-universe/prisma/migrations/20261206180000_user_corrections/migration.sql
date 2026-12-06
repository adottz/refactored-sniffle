-- AlterTable
ALTER TABLE "Storyline" ADD COLUMN "userDescription" TEXT;
ALTER TABLE "Storyline" ADD COLUMN "userTitle" TEXT;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Article" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "seasonId" TEXT,
    "outletId" TEXT,
    "authorId" TEXT,
    "date" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "headline" TEXT NOT NULL,
    "subheadline" TEXT,
    "body" TEXT NOT NULL,
    "isBreaking" BOOLEAN NOT NULL DEFAULT false,
    "importance" INTEGER NOT NULL DEFAULT 2,
    "eventId" TEXT,
    "storylineId" TEXT,
    "gameId" TEXT,
    "revisitsId" TEXT,
    "contentBasis" TEXT NOT NULL DEFAULT 'NARRATIVE',
    "basisNotes" TEXT NOT NULL DEFAULT '[]',
    "facts" TEXT NOT NULL DEFAULT '{}',
    "generator" TEXT NOT NULL DEFAULT 'deterministic',
    "templateKey" TEXT,
    "aiStatus" TEXT NOT NULL DEFAULT 'NONE',
    "retracted" BOOLEAN NOT NULL DEFAULT false,
    "correctionNote" TEXT,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "userHidden" BOOLEAN NOT NULL DEFAULT false,
    "dedupeKey" TEXT NOT NULL,
    "coreKey" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Article_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Article_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "MediaOutlet" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Article_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "Journalist" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Article_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "NarrativeEvent" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Article_storylineId_fkey" FOREIGN KEY ("storylineId") REFERENCES "Storyline" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Article" ("aiStatus", "authorId", "basisNotes", "body", "contentBasis", "coreKey", "correctionNote", "createdAt", "date", "dedupeKey", "eventId", "facts", "franchiseId", "gameId", "generator", "headline", "id", "importance", "isBreaking", "outletId", "read", "retracted", "revisitsId", "seasonId", "storylineId", "subheadline", "templateKey", "type") SELECT "aiStatus", "authorId", "basisNotes", "body", "contentBasis", "coreKey", "correctionNote", "createdAt", "date", "dedupeKey", "eventId", "facts", "franchiseId", "gameId", "generator", "headline", "id", "importance", "isBreaking", "outletId", "read", "retracted", "revisitsId", "seasonId", "storylineId", "subheadline", "templateKey", "type" FROM "Article";
DROP TABLE "Article";
ALTER TABLE "new_Article" RENAME TO "Article";
CREATE INDEX "Article_franchiseId_retracted_date_idx" ON "Article"("franchiseId", "retracted", "date");
CREATE UNIQUE INDEX "Article_franchiseId_dedupeKey_key" ON "Article"("franchiseId", "dedupeKey");
CREATE TABLE "new_SocialPost" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "minute" INTEGER NOT NULL DEFAULT 0,
    "body" TEXT NOT NULL,
    "parentId" TEXT,
    "eventId" TEXT,
    "subjectPlayerId" TEXT,
    "sentiment" REAL NOT NULL,
    "likes" INTEGER NOT NULL,
    "reposts" INTEGER NOT NULL,
    "hidden" BOOLEAN NOT NULL DEFAULT false,
    "userHidden" BOOLEAN NOT NULL DEFAULT false,
    "generator" TEXT NOT NULL DEFAULT 'deterministic',
    "templateId" TEXT,
    "dedupeKey" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SocialPost_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SocialPost_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "SocialAccount" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SocialPost_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "SocialPost" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SocialPost_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "NarrativeEvent" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "SocialPost_subjectPlayerId_fkey" FOREIGN KEY ("subjectPlayerId") REFERENCES "Player" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_SocialPost" ("accountId", "body", "createdAt", "date", "dedupeKey", "eventId", "franchiseId", "generator", "hidden", "id", "likes", "minute", "parentId", "reposts", "sentiment", "subjectPlayerId", "templateId") SELECT "accountId", "body", "createdAt", "date", "dedupeKey", "eventId", "franchiseId", "generator", "hidden", "id", "likes", "minute", "parentId", "reposts", "sentiment", "subjectPlayerId", "templateId" FROM "SocialPost";
DROP TABLE "SocialPost";
ALTER TABLE "new_SocialPost" RENAME TO "SocialPost";
CREATE INDEX "SocialPost_franchiseId_hidden_date_idx" ON "SocialPost"("franchiseId", "hidden", "date");
CREATE UNIQUE INDEX "SocialPost_franchiseId_dedupeKey_key" ON "SocialPost"("franchiseId", "dedupeKey");
CREATE TABLE "new_TransactionAsset" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "transactionId" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "playerId" TEXT,
    "label" TEXT NOT NULL,
    "isProspect" BOOLEAN NOT NULL DEFAULT false,
    "created" BOOLEAN NOT NULL DEFAULT false,
    "prevState" TEXT,
    CONSTRAINT "TransactionAsset_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "TransactionAsset_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_TransactionAsset" ("direction", "id", "isProspect", "label", "playerId", "transactionId") SELECT "direction", "id", "isProspect", "label", "playerId", "transactionId" FROM "TransactionAsset";
DROP TABLE "TransactionAsset";
ALTER TABLE "new_TransactionAsset" RENAME TO "TransactionAsset";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

