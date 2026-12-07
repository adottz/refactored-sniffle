-- AlterTable
ALTER TABLE "Conversation" ADD COLUMN "sourceKey" TEXT;
ALTER TABLE "Conversation" ADD COLUMN "startedBy" TEXT NOT NULL DEFAULT 'PLAYER';
ALTER TABLE "StorylineDevelopment" ADD COLUMN "private" BOOLEAN NOT NULL DEFAULT false;
