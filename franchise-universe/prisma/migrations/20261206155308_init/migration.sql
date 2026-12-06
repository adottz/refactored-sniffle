-- CreateTable
CREATE TABLE "Franchise" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "saveName" TEXT NOT NULL,
    "managerName" TEXT NOT NULL,
    "managerPersonality" TEXT NOT NULL,
    "designation" TEXT NOT NULL,
    "ownerExpectation" TEXT NOT NULL,
    "narrativeDifficulty" TEXT NOT NULL,
    "seed" TEXT NOT NULL,
    "currentDate" TEXT NOT NULL,
    "lastChampionshipYear" INTEGER,
    "lastPlayoffYear" INTEGER,
    "engineDirty" BOOLEAN NOT NULL DEFAULT false,
    "engineError" TEXT,
    "engineRunAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "FranchiseSettings" (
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

-- CreateTable
CREATE TABLE "FrontOffice" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "ownerName" TEXT NOT NULL,
    "ownerStyle" TEXT NOT NULL,
    "gmName" TEXT NOT NULL,
    "budgetLevel" TEXT NOT NULL DEFAULT 'MEDIUM',
    "payrollNote" TEXT,
    "baseOwnerConfidence" INTEGER NOT NULL DEFAULT 60,
    "baseFanSentiment" INTEGER NOT NULL DEFAULT 55,
    "baseManagerReputation" INTEGER NOT NULL DEFAULT 50,
    "baseMediaRelations" INTEGER NOT NULL DEFAULT 50,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "FrontOffice_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Season" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "phase" TEXT NOT NULL DEFAULT 'PRESEASON',
    "seasonLength" INTEGER NOT NULL DEFAULT 162,
    "startDate" TEXT NOT NULL,
    "tradeDeadline" TEXT NOT NULL,
    "regularSeasonEnd" TEXT NOT NULL,
    "priorWins" INTEGER NOT NULL DEFAULT 0,
    "priorLosses" INTEGER NOT NULL DEFAULT 0,
    "priorStreak" INTEGER NOT NULL DEFAULT 0,
    "priorRunsFor" INTEGER,
    "priorRunsAgainst" INTEGER,
    "trackingStartDate" TEXT,
    "expectation" TEXT NOT NULL,
    "postseasonResult" TEXT,
    "finalWins" INTEGER,
    "finalLosses" INTEGER,
    "completedDate" TEXT,
    "simulatedThrough" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Season_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SeasonSummary" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "seasonId" TEXT NOT NULL,
    "wins" INTEGER NOT NULL,
    "losses" INTEGER NOT NULL,
    "runsFor" INTEGER,
    "runsAgainst" INTEGER,
    "homeRecord" TEXT,
    "awayRecord" TEXT,
    "longestWinStreak" INTEGER NOT NULL DEFAULT 0,
    "longestLosingStreak" INTEGER NOT NULL DEFAULT 0,
    "postseasonResult" TEXT,
    "details" TEXT NOT NULL,
    "reviewArticleId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SeasonSummary_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SeasonSummary_seasonId_fkey" FOREIGN KEY ("seasonId") REFERENCES "Season" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DayLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "quiet" BOOLEAN NOT NULL DEFAULT true,
    "summary" TEXT,
    "processedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DayLog_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Team" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "abbr" TEXT NOT NULL,
    "league" TEXT NOT NULL,
    "division" TEXT NOT NULL,
    "isUser" BOOLEAN NOT NULL DEFAULT false,
    "isFictional" BOOLEAN NOT NULL DEFAULT false,
    "rivalryIntensity" INTEGER NOT NULL DEFAULT 0,
    "simStrength" REAL NOT NULL DEFAULT 0.5,
    "primaryColor" TEXT,
    CONSTRAINT "Team_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Player" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "teamId" TEXT,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "nickname" TEXT,
    "jerseyNumber" INTEGER,
    "position" TEXT NOT NULL,
    "secondaryPositions" TEXT,
    "bats" TEXT NOT NULL DEFAULT 'R',
    "throws" TEXT NOT NULL DEFAULT 'R',
    "age" INTEGER,
    "ageAsOfYear" INTEGER,
    "overall" INTEGER,
    "potential" TEXT,
    "role" TEXT NOT NULL,
    "rosterStatus" TEXT NOT NULL DEFAULT 'ACTIVE',
    "personality" TEXT NOT NULL,
    "leadership" INTEGER NOT NULL DEFAULT 50,
    "background" TEXT,
    "isRookie" BOOLEAN NOT NULL DEFAULT false,
    "isProspect" BOOLEAN NOT NULL DEFAULT false,
    "debutYear" INTEGER,
    "salary" INTEGER,
    "contractYears" INTEGER,
    "contractExpiresAfter" INTEGER,
    "contractNotes" TEXT,
    "baseMorale" INTEGER NOT NULL DEFAULT 60,
    "baseTrust" INTEGER NOT NULL DEFAULT 55,
    "baseConfidence" INTEGER NOT NULL DEFAULT 60,
    "baseFanApproval" INTEGER NOT NULL DEFAULT 50,
    "careerBaselineYear" INTEGER,
    "careerGames" INTEGER,
    "careerHits" INTEGER,
    "careerHomeRuns" INTEGER,
    "careerRbi" INTEGER,
    "careerStolenBases" INTEGER,
    "careerWins" INTEGER,
    "careerSaves" INTEGER,
    "careerStrikeoutsPitched" INTEGER,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Player_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Player_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PlayerSeasonBaseline" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "playerId" TEXT NOT NULL,
    "seasonId" TEXT NOT NULL,
    "asOfDate" TEXT NOT NULL,
    "games" INTEGER,
    "atBats" INTEGER,
    "hits" INTEGER,
    "doubles" INTEGER,
    "triples" INTEGER,
    "homeRuns" INTEGER,
    "rbi" INTEGER,
    "runs" INTEGER,
    "walks" INTEGER,
    "strikeouts" INTEGER,
    "stolenBases" INTEGER,
    "gamesStarted" INTEGER,
    "outsPitched" INTEGER,
    "earnedRuns" INTEGER,
    "hitsAllowed" INTEGER,
    "walksAllowed" INTEGER,
    "strikeoutsPitched" INTEGER,
    "wins" INTEGER,
    "losses" INTEGER,
    "saves" INTEGER,
    CONSTRAINT "PlayerSeasonBaseline_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PlayerSeasonBaseline_seasonId_fkey" FOREIGN KEY ("seasonId") REFERENCES "Season" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Game" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "seasonId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "seq" INTEGER NOT NULL DEFAULT 1,
    "opponentId" TEXT NOT NULL,
    "isHome" BOOLEAN NOT NULL,
    "runsFor" INTEGER NOT NULL,
    "runsAgainst" INTEGER NOT NULL,
    "innings" INTEGER NOT NULL DEFAULT 9,
    "gameType" TEXT NOT NULL DEFAULT 'REGULAR',
    "postseasonRound" TEXT,
    "seriesGameNumber" INTEGER,
    "seriesLength" INTEGER,
    "isWalkOff" BOOLEAN NOT NULL DEFAULT false,
    "comebackDeficit" INTEGER,
    "blownLeadSize" INTEGER,
    "blownSave" BOOLEAN NOT NULL DEFAULT false,
    "blownSaveById" TEXT,
    "hits" INTEGER,
    "errors" INTEGER,
    "opponentHits" INTEGER,
    "noHitter" BOOLEAN NOT NULL DEFAULT false,
    "perfectGame" BOOLEAN NOT NULL DEFAULT false,
    "noHitterAgainst" BOOLEAN NOT NULL DEFAULT false,
    "playerOfGameId" TEXT,
    "starterId" TEXT,
    "moments" TEXT NOT NULL DEFAULT '[]',
    "summary" TEXT,
    "notes" TEXT,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "coveredRevision" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Game_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Game_seasonId_fkey" FOREIGN KEY ("seasonId") REFERENCES "Season" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Game_opponentId_fkey" FOREIGN KEY ("opponentId") REFERENCES "Team" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Game_blownSaveById_fkey" FOREIGN KEY ("blownSaveById") REFERENCES "Player" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Game_playerOfGameId_fkey" FOREIGN KEY ("playerOfGameId") REFERENCES "Player" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Game_starterId_fkey" FOREIGN KEY ("starterId") REFERENCES "Player" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PlayerGameStat" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "gameId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "atBats" INTEGER,
    "hits" INTEGER,
    "doubles" INTEGER,
    "triples" INTEGER,
    "homeRuns" INTEGER,
    "rbi" INTEGER,
    "runs" INTEGER,
    "walks" INTEGER,
    "strikeouts" INTEGER,
    "stolenBases" INTEGER,
    "pitchingStart" BOOLEAN NOT NULL DEFAULT false,
    "outsPitched" INTEGER,
    "hitsAllowed" INTEGER,
    "runsAllowed" INTEGER,
    "earnedRuns" INTEGER,
    "walksAllowed" INTEGER,
    "strikeoutsPitched" INTEGER,
    "homeRunsAllowed" INTEGER,
    "pitchCount" INTEGER,
    "decision" TEXT,
    "errors" INTEGER,
    "tags" TEXT NOT NULL DEFAULT '[]',
    "note" TEXT,
    CONSTRAINT "PlayerGameStat_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PlayerGameStat_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ScheduledGame" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "seasonId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "seq" INTEGER NOT NULL DEFAULT 1,
    "opponentId" TEXT NOT NULL,
    "isHome" BOOLEAN NOT NULL,
    "gameType" TEXT NOT NULL DEFAULT 'REGULAR',
    "postseasonRound" TEXT,
    "seriesGameNumber" INTEGER,
    "seriesLength" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
    "gameId" TEXT,
    CONSTRAINT "ScheduledGame_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ScheduledGame_seasonId_fkey" FOREIGN KEY ("seasonId") REFERENCES "Season" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ScheduledGame_opponentId_fkey" FOREIGN KEY ("opponentId") REFERENCES "Team" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ScheduledGame_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LeagueStanding" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "seasonId" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "wins" INTEGER NOT NULL,
    "losses" INTEGER NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'USER',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LeagueStanding_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "LeagueStanding_seasonId_fkey" FOREIGN KEY ("seasonId") REFERENCES "Season" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "LeagueStanding_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LeagueGame" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "seasonId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "homeTeamId" TEXT NOT NULL,
    "awayTeamId" TEXT NOT NULL,
    "homeRuns" INTEGER NOT NULL,
    "awayRuns" INTEGER NOT NULL,
    "source" TEXT NOT NULL,
    CONSTRAINT "LeagueGame_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "LeagueGame_seasonId_fkey" FOREIGN KEY ("seasonId") REFERENCES "Season" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "LeagueGame_homeTeamId_fkey" FOREIGN KEY ("homeTeamId") REFERENCES "Team" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "LeagueGame_awayTeamId_fkey" FOREIGN KEY ("awayTeamId") REFERENCES "Team" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Accolade" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "year" INTEGER,
    "playerId" TEXT,
    "isManager" BOOLEAN NOT NULL DEFAULT false,
    "externalName" TEXT,
    "teamId" TEXT,
    "type" TEXT NOT NULL,
    "result" TEXT NOT NULL DEFAULT 'WON',
    "source" TEXT NOT NULL DEFAULT 'USER_ENTERED',
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Accolade_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Accolade_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FranchiseRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "value" REAL NOT NULL,
    "holderName" TEXT,
    "playerId" TEXT,
    "year" INTEGER,
    "source" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FranchiseRecord_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "FranchiseRecord_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "NarrativeEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "seasonId" TEXT,
    "gameId" TEXT,
    "type" TEXT NOT NULL,
    "dedupeKey" TEXT NOT NULL,
    "factsHash" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "significance" INTEGER NOT NULL,
    "payload" TEXT NOT NULL,
    "dataBasis" TEXT NOT NULL,
    "origin" TEXT NOT NULL DEFAULT 'DETECTED',
    "retroactive" BOOLEAN NOT NULL DEFAULT false,
    "covered" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "invalidatedAt" DATETIME,
    "invalidationReason" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "NarrativeEvent_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Storyline" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "seasonId" TEXT,
    "arcKey" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "importance" INTEGER NOT NULL DEFAULT 2,
    "status" TEXT NOT NULL DEFAULT 'DEVELOPING',
    "direction" TEXT NOT NULL,
    "possibleDevelopments" TEXT NOT NULL DEFAULT '[]',
    "resolutionConditions" TEXT NOT NULL,
    "createdDate" TEXT NOT NULL,
    "lastDevelopmentDate" TEXT NOT NULL,
    "resolvedDate" TEXT,
    "state" TEXT NOT NULL DEFAULT '{}',
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "followed" BOOLEAN NOT NULL DEFAULT false,
    "dismissed" BOOLEAN NOT NULL DEFAULT false,
    "isCustom" BOOLEAN NOT NULL DEFAULT false,
    "userOverride" TEXT,
    "userOverrideDate" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Storyline_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StorylineDevelopment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "storylineId" TEXT NOT NULL,
    "eventId" TEXT,
    "date" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "statusAfter" TEXT NOT NULL,
    "importanceAfter" INTEGER NOT NULL,
    "directionAfter" TEXT NOT NULL,
    "invalidated" BOOLEAN NOT NULL DEFAULT false,
    "dedupeKey" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StorylineDevelopment_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "StorylineDevelopment_storylineId_fkey" FOREIGN KEY ("storylineId") REFERENCES "Storyline" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "StorylineDevelopment_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "NarrativeEvent" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StorylinePlayer" (
    "storylineId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,

    PRIMARY KEY ("storylineId", "playerId"),
    CONSTRAINT "StorylinePlayer_storylineId_fkey" FOREIGN KEY ("storylineId") REFERENCES "Storyline" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "StorylinePlayer_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StorylineTeam" (
    "storylineId" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,

    PRIMARY KEY ("storylineId", "teamId"),
    CONSTRAINT "StorylineTeam_storylineId_fkey" FOREIGN KEY ("storylineId") REFERENCES "Storyline" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "StorylineTeam_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MemoryFact" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "claim" TEXT NOT NULL,
    "subjectPlayerId" TEXT,
    "text" TEXT NOT NULL,
    "importance" INTEGER NOT NULL DEFAULT 2,
    "dueDate" TEXT,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "resolvedDate" TEXT,
    "verdictNote" TEXT,
    "userResolution" TEXT,
    "userResolvedDate" TEXT,
    "sourceType" TEXT NOT NULL,
    "sourceId" TEXT,
    "dedupeKey" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MemoryFact_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MediaOutlet" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "focus" TEXT NOT NULL,
    "tagline" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "credibility" INTEGER NOT NULL DEFAULT 70,
    "accent" TEXT NOT NULL,
    CONSTRAINT "MediaOutlet_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Journalist" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "outletId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "personality" TEXT NOT NULL,
    "bio" TEXT NOT NULL,
    "baseStance" INTEGER NOT NULL DEFAULT 0,
    "baseRelationship" INTEGER NOT NULL DEFAULT 50,
    "credibility" INTEGER NOT NULL DEFAULT 70,
    "voice" TEXT NOT NULL DEFAULT '[]',
    "active" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "Journalist_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Journalist_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "MediaOutlet" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Article" (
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
    "dedupeKey" TEXT NOT NULL,
    "coreKey" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Article_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Article_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "MediaOutlet" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Article_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "Journalist" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Article_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "NarrativeEvent" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Article_storylineId_fkey" FOREIGN KEY ("storylineId") REFERENCES "Storyline" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ArticlePlayer" (
    "articleId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,

    PRIMARY KEY ("articleId", "playerId"),
    CONSTRAINT "ArticlePlayer_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "Article" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ArticlePlayer_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PressConference" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "seasonId" TEXT,
    "date" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "context" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "expiresOn" TEXT NOT NULL,
    "completedDate" TEXT,
    "triggerKeys" TEXT NOT NULL DEFAULT '',
    "dedupeKey" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PressConference_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PressQuestion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "pressId" TEXT NOT NULL,
    "journalistId" TEXT,
    "order" INTEGER NOT NULL,
    "topic" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "subjectPlayerId" TEXT,
    "storylineId" TEXT,
    "eventKey" TEXT,
    "challengesStatementId" TEXT,
    "options" TEXT NOT NULL,
    "answeredOptionId" TEXT,
    "answerText" TEXT,
    "answerTone" TEXT,
    "isFreeText" BOOLEAN NOT NULL DEFAULT false,
    "interpretation" TEXT,
    "consequences" TEXT,
    "answeredDate" TEXT,
    CONSTRAINT "PressQuestion_pressId_fkey" FOREIGN KEY ("pressId") REFERENCES "PressConference" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PressQuestion_journalistId_fkey" FOREIGN KEY ("journalistId") REFERENCES "Journalist" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "PressQuestion_subjectPlayerId_fkey" FOREIGN KEY ("subjectPlayerId") REFERENCES "Player" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ManagerStatement" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "questionId" TEXT,
    "topic" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "tone" TEXT NOT NULL,
    "subjectPlayerId" TEXT,
    "claims" TEXT NOT NULL DEFAULT '[]',
    "challengedDate" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ManagerStatement_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ManagerStatement_subjectPlayerId_fkey" FOREIGN KEY ("subjectPlayerId") REFERENCES "Player" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Conversation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "subjectPlayerId" TEXT,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "opening" TEXT NOT NULL,
    "context" TEXT NOT NULL,
    "options" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "expiresOn" TEXT NOT NULL,
    "chosenOptionId" TEXT,
    "replyText" TEXT,
    "playerResponse" TEXT,
    "consequences" TEXT,
    "storylineKey" TEXT,
    "resolvedDate" TEXT,
    "dedupeKey" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Conversation_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Conversation_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Conversation_subjectPlayerId_fkey" FOREIGN KEY ("subjectPlayerId") REFERENCES "Player" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Relationship" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "playerAId" TEXT NOT NULL,
    "playerBId" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'NEUTRAL',
    "baseValue" INTEGER NOT NULL DEFAULT 0,
    "note" TEXT,
    CONSTRAINT "Relationship_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Relationship_playerAId_fkey" FOREIGN KEY ("playerAId") REFERENCES "Player" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Relationship_playerBId_fkey" FOREIGN KEY ("playerBId") REFERENCES "Player" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MetricChange" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "metric" TEXT NOT NULL,
    "playerId" TEXT,
    "otherPlayerId" TEXT,
    "teamId" TEXT,
    "delta" REAL NOT NULL,
    "reason" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "sourceId" TEXT,
    "eventId" TEXT,
    "halfLifeDays" INTEGER,
    "voided" BOOLEAN NOT NULL DEFAULT false,
    "voidReason" TEXT,
    "dedupeKey" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MetricChange_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "MetricChange_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "MetricChange_otherPlayerId_fkey" FOREIGN KEY ("otherPlayerId") REFERENCES "Player" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "MetricChange_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "NarrativeEvent" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "OwnerMeeting" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "seasonId" TEXT,
    "date" TEXT NOT NULL,
    "participant" TEXT NOT NULL,
    "type" TEXT NOT NULL,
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
    "resolvedDate" TEXT,
    "dedupeKey" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OwnerMeeting_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SocialAccount" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "archetype" TEXT NOT NULL,
    "bio" TEXT NOT NULL,
    "followers" INTEGER NOT NULL,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "rivalTeamId" TEXT,
    "journalistId" TEXT,
    "playerId" TEXT,
    "avatarHue" INTEGER NOT NULL DEFAULT 210,
    "reputation" INTEGER NOT NULL DEFAULT 50,
    CONSTRAINT "SocialAccount_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SocialAccount_journalistId_fkey" FOREIGN KEY ("journalistId") REFERENCES "Journalist" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "SocialAccount_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SocialPost" (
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

-- CreateTable
CREATE TABLE "PostHashtag" (
    "postId" TEXT NOT NULL,
    "tag" TEXT NOT NULL,

    PRIMARY KEY ("postId", "tag"),
    CONSTRAINT "PostHashtag_postId_fkey" FOREIGN KEY ("postId") REFERENCES "SocialPost" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Transaction" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "seasonId" TEXT,
    "date" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "counterpartyTeamId" TEXT,
    "summary" TEXT NOT NULL,
    "notes" TEXT,
    "contractYears" INTEGER,
    "contractSalary" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Transaction_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Transaction_counterpartyTeamId_fkey" FOREIGN KEY ("counterpartyTeamId") REFERENCES "Team" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "TransactionAsset" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "transactionId" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "playerId" TEXT,
    "label" TEXT NOT NULL,
    "isProspect" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "TransactionAsset_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "TransactionAsset_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "TradeRumor" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "seasonId" TEXT,
    "date" TEXT NOT NULL,
    "playerId" TEXT,
    "subjectLabel" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "linkedTeamIds" TEXT NOT NULL DEFAULT '[]',
    "credibility" INTEGER NOT NULL,
    "sourceJournalistId" TEXT,
    "motivation" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'RUMOR',
    "updates" TEXT NOT NULL DEFAULT '[]',
    "resolvedDate" TEXT,
    "resolvedTransactionId" TEXT,
    "dedupeKey" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TradeRumor_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "TradeRumor_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "TradeRumor_sourceJournalistId_fkey" FOREIGN KEY ("sourceJournalistId") REFERENCES "Journalist" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "TradeRumor_resolvedTransactionId_fkey" FOREIGN KEY ("resolvedTransactionId") REFERENCES "Transaction" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Injury" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "seasonId" TEXT,
    "gameId" TEXT,
    "date" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "expectedDays" INTEGER,
    "expectedReturnDate" TEXT,
    "actualReturnDate" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Injury_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Injury_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Injury_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CalendarEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "seasonId" TEXT,
    "date" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "source" TEXT NOT NULL DEFAULT 'USER',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CalendarEvent_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AiGeneration" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "franchiseId" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "targetId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "provider" TEXT,
    "model" TEXT,
    "inputHash" TEXT NOT NULL,
    "input" TEXT NOT NULL,
    "output" TEXT,
    "error" TEXT,
    "inputTokens" INTEGER,
    "outputTokens" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "AiGeneration_franchiseId_fkey" FOREIGN KEY ("franchiseId") REFERENCES "Franchise" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "FranchiseSettings_franchiseId_key" ON "FranchiseSettings"("franchiseId");

-- CreateIndex
CREATE UNIQUE INDEX "FrontOffice_franchiseId_key" ON "FrontOffice"("franchiseId");

-- CreateIndex
CREATE UNIQUE INDEX "Season_franchiseId_year_key" ON "Season"("franchiseId", "year");

-- CreateIndex
CREATE UNIQUE INDEX "SeasonSummary_seasonId_key" ON "SeasonSummary"("seasonId");

-- CreateIndex
CREATE UNIQUE INDEX "DayLog_franchiseId_date_key" ON "DayLog"("franchiseId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "Team_franchiseId_key_key" ON "Team"("franchiseId", "key");

-- CreateIndex
CREATE INDEX "Player_franchiseId_teamId_idx" ON "Player"("franchiseId", "teamId");

-- CreateIndex
CREATE UNIQUE INDEX "PlayerSeasonBaseline_playerId_seasonId_key" ON "PlayerSeasonBaseline"("playerId", "seasonId");

-- CreateIndex
CREATE INDEX "Game_franchiseId_seasonId_date_idx" ON "Game"("franchiseId", "seasonId", "date");

-- CreateIndex
CREATE INDEX "PlayerGameStat_playerId_idx" ON "PlayerGameStat"("playerId");

-- CreateIndex
CREATE UNIQUE INDEX "PlayerGameStat_gameId_playerId_key" ON "PlayerGameStat"("gameId", "playerId");

-- CreateIndex
CREATE UNIQUE INDEX "ScheduledGame_gameId_key" ON "ScheduledGame"("gameId");

-- CreateIndex
CREATE INDEX "ScheduledGame_franchiseId_seasonId_date_idx" ON "ScheduledGame"("franchiseId", "seasonId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "LeagueStanding_seasonId_teamId_date_key" ON "LeagueStanding"("seasonId", "teamId", "date");

-- CreateIndex
CREATE INDEX "LeagueGame_seasonId_date_idx" ON "LeagueGame"("seasonId", "date");

-- CreateIndex
CREATE INDEX "Accolade_franchiseId_year_idx" ON "Accolade"("franchiseId", "year");

-- CreateIndex
CREATE INDEX "FranchiseRecord_franchiseId_category_idx" ON "FranchiseRecord"("franchiseId", "category");

-- CreateIndex
CREATE INDEX "NarrativeEvent_franchiseId_status_date_idx" ON "NarrativeEvent"("franchiseId", "status", "date");

-- CreateIndex
CREATE UNIQUE INDEX "NarrativeEvent_franchiseId_dedupeKey_factsHash_key" ON "NarrativeEvent"("franchiseId", "dedupeKey", "factsHash");

-- CreateIndex
CREATE INDEX "Storyline_franchiseId_status_idx" ON "Storyline"("franchiseId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Storyline_franchiseId_arcKey_key" ON "Storyline"("franchiseId", "arcKey");

-- CreateIndex
CREATE INDEX "StorylineDevelopment_storylineId_date_idx" ON "StorylineDevelopment"("storylineId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "StorylineDevelopment_franchiseId_dedupeKey_key" ON "StorylineDevelopment"("franchiseId", "dedupeKey");

-- CreateIndex
CREATE INDEX "MemoryFact_franchiseId_kind_status_idx" ON "MemoryFact"("franchiseId", "kind", "status");

-- CreateIndex
CREATE UNIQUE INDEX "MemoryFact_franchiseId_dedupeKey_key" ON "MemoryFact"("franchiseId", "dedupeKey");

-- CreateIndex
CREATE UNIQUE INDEX "MediaOutlet_franchiseId_key_key" ON "MediaOutlet"("franchiseId", "key");

-- CreateIndex
CREATE INDEX "Article_franchiseId_retracted_date_idx" ON "Article"("franchiseId", "retracted", "date");

-- CreateIndex
CREATE UNIQUE INDEX "Article_franchiseId_dedupeKey_key" ON "Article"("franchiseId", "dedupeKey");

-- CreateIndex
CREATE INDEX "PressConference_franchiseId_status_idx" ON "PressConference"("franchiseId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "PressConference_franchiseId_dedupeKey_key" ON "PressConference"("franchiseId", "dedupeKey");

-- CreateIndex
CREATE INDEX "ManagerStatement_franchiseId_date_idx" ON "ManagerStatement"("franchiseId", "date");

-- CreateIndex
CREATE INDEX "Conversation_franchiseId_status_idx" ON "Conversation"("franchiseId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Conversation_franchiseId_dedupeKey_key" ON "Conversation"("franchiseId", "dedupeKey");

-- CreateIndex
CREATE UNIQUE INDEX "Relationship_franchiseId_playerAId_playerBId_key" ON "Relationship"("franchiseId", "playerAId", "playerBId");

-- CreateIndex
CREATE INDEX "MetricChange_franchiseId_metric_date_idx" ON "MetricChange"("franchiseId", "metric", "date");

-- CreateIndex
CREATE INDEX "MetricChange_playerId_idx" ON "MetricChange"("playerId");

-- CreateIndex
CREATE UNIQUE INDEX "MetricChange_franchiseId_dedupeKey_key" ON "MetricChange"("franchiseId", "dedupeKey");

-- CreateIndex
CREATE UNIQUE INDEX "OwnerMeeting_franchiseId_dedupeKey_key" ON "OwnerMeeting"("franchiseId", "dedupeKey");

-- CreateIndex
CREATE UNIQUE INDEX "SocialAccount_journalistId_key" ON "SocialAccount"("journalistId");

-- CreateIndex
CREATE UNIQUE INDEX "SocialAccount_playerId_key" ON "SocialAccount"("playerId");

-- CreateIndex
CREATE UNIQUE INDEX "SocialAccount_franchiseId_handle_key" ON "SocialAccount"("franchiseId", "handle");

-- CreateIndex
CREATE INDEX "SocialPost_franchiseId_hidden_date_idx" ON "SocialPost"("franchiseId", "hidden", "date");

-- CreateIndex
CREATE UNIQUE INDEX "SocialPost_franchiseId_dedupeKey_key" ON "SocialPost"("franchiseId", "dedupeKey");

-- CreateIndex
CREATE INDEX "PostHashtag_tag_idx" ON "PostHashtag"("tag");

-- CreateIndex
CREATE UNIQUE INDEX "TradeRumor_franchiseId_dedupeKey_key" ON "TradeRumor"("franchiseId", "dedupeKey");

-- CreateIndex
CREATE INDEX "Injury_franchiseId_status_idx" ON "Injury"("franchiseId", "status");

-- CreateIndex
CREATE INDEX "CalendarEvent_franchiseId_date_idx" ON "CalendarEvent"("franchiseId", "date");

-- CreateIndex
CREATE INDEX "AiGeneration_franchiseId_status_idx" ON "AiGeneration"("franchiseId", "status");

-- CreateIndex
CREATE INDEX "AiGeneration_inputHash_idx" ON "AiGeneration"("inputHash");

