-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_FranchiseSettings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "storylineFrequency" INTEGER NOT NULL DEFAULT 50,
    "mediaIntensity" INTEGER NOT NULL DEFAULT 50,
    "fanIntensity" INTEGER NOT NULL DEFAULT 50,
    "personalityIntensity" INTEGER NOT NULL DEFAULT 50,
    "randomEventFrequency" INTEGER NOT NULL DEFAULT 30,
    "injuryStoryFrequency" INTEGER NOT NULL DEFAULT 50,
    "tradeRumorFrequency" INTEGER NOT NULL DEFAULT 50,
    "pressConferenceFrequency" INTEGER NOT NULL DEFAULT 50,
    "realism" INTEGER NOT NULL DEFAULT 60,
    "statTracking" TEXT NOT NULL DEFAULT 'NOTABLE',
    "backgroundLeague" TEXT NOT NULL DEFAULT 'OFF',
    "aiMode" TEXT NOT NULL DEFAULT 'AUTO',
    "aiArticles" BOOLEAN NOT NULL DEFAULT true,
    "aiPress" BOOLEAN NOT NULL DEFAULT true,
    "aiSocial" BOOLEAN NOT NULL DEFAULT true,
    "aiConversations" BOOLEAN NOT NULL DEFAULT true,
    "aiMeetings" BOOLEAN NOT NULL DEFAULT true,
    "winStreakThresholds" TEXT NOT NULL DEFAULT '[3,5,7,10,15]',
    "loseStreakThresholds" TEXT NOT NULL DEFAULT '[3,5,7,10]',
    "hittingStreakThresholds" TEXT NOT NULL DEFAULT '[10,15,20,25,30]',
    "milestoneThresholds" TEXT NOT NULL DEFAULT '{}',
    "blowoutMargin" INTEGER NOT NULL DEFAULT 8,
    "comebackThreshold" INTEGER NOT NULL DEFAULT 4,
    "pressExpiryDays" INTEGER NOT NULL DEFAULT 2,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "FranchiseSettings_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_FranchiseSettings" ("aiArticles", "aiConversations", "aiMode", "aiPress", "aiSocial", "backgroundLeague", "blowoutMargin", "comebackThreshold", "fanIntensity", "franchiseId", "hittingStreakThresholds", "id", "injuryStoryFrequency", "loseStreakThresholds", "mediaIntensity", "milestoneThresholds", "personalityIntensity", "pressConferenceFrequency", "pressExpiryDays", "randomEventFrequency", "realism", "statTracking", "storylineFrequency", "tradeRumorFrequency", "updatedAt", "winStreakThresholds") SELECT "aiArticles", "aiConversations", "aiMode", "aiPress", "aiSocial", "backgroundLeague", "blowoutMargin", "comebackThreshold", "fanIntensity", "franchiseId", "hittingStreakThresholds", "id", "injuryStoryFrequency", "loseStreakThresholds", "mediaIntensity", "milestoneThresholds", "personalityIntensity", "pressConferenceFrequency", "pressExpiryDays", "randomEventFrequency", "realism", "statTracking", "storylineFrequency", "tradeRumorFrequency", "updatedAt", "winStreakThresholds" FROM "FranchiseSettings";
DROP TABLE "FranchiseSettings";
ALTER TABLE "new_FranchiseSettings" RENAME TO "FranchiseSettings";
CREATE UNIQUE INDEX "FranchiseSettings_franchiseId_key" ON "FranchiseSettings"("franchiseId");
CREATE TABLE "new_OwnerMeeting" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "seasonId" TEXT,
    "date" TEXT NOT NULL,
    "participant" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "variant" TEXT,
    "subjectPlayerId" TEXT,
    "title" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "context" TEXT NOT NULL,
    "options" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "expiresOn" TEXT NOT NULL,
    "chosenOptionId" TEXT,
    "replyText" TEXT,
    "response" TEXT,
    "consequences" TEXT,
    "sourceKey" TEXT,
    "startedBy" TEXT NOT NULL DEFAULT 'FRONT_OFFICE',
    "resolvedDate" TEXT,
    "dedupeKey" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OwnerMeeting_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "OwnerMeeting_subjectPlayerId_fkey" FOREIGN KEY ("subjectPlayerId") REFERENCES "Player" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_OwnerMeeting" ("chosenOptionId", "consequences", "context", "createdAt", "date", "dedupeKey", "expiresOn", "franchiseId", "id", "options", "participant", "prompt", "replyText", "resolvedDate", "response", "seasonId", "status", "title", "type") SELECT "chosenOptionId", "consequences", "context", "createdAt", "date", "dedupeKey", "expiresOn", "franchiseId", "id", "options", "participant", "prompt", "replyText", "resolvedDate", "response", "seasonId", "status", "title", "type" FROM "OwnerMeeting";
DROP TABLE "OwnerMeeting";
ALTER TABLE "new_OwnerMeeting" RENAME TO "OwnerMeeting";
CREATE INDEX "OwnerMeeting_franchiseId_status_idx" ON "OwnerMeeting"("franchiseId", "status");
CREATE UNIQUE INDEX "OwnerMeeting_franchiseId_dedupeKey_key" ON "OwnerMeeting"("franchiseId", "dedupeKey");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

