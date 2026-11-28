-- CreateTable
CREATE TABLE "Kita" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "city" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Group" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "kitaId" TEXT NOT NULL,
    CONSTRAINT "Group_kitaId_fkey" FOREIGN KEY ("kitaId") REFERENCES "Kita" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Teacher" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    CONSTRAINT "Teacher_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Child" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "groupId" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastInitial" TEXT NOT NULL,
    "birthMonth" TEXT NOT NULL,
    "languages" TEXT NOT NULL,
    "homeLanguage" TEXT NOT NULL,
    "strongestLanguage" TEXT NOT NULL,
    "germanExposureStart" TEXT NOT NULL,
    "inSpeechTherapy" BOOLEAN NOT NULL DEFAULT false,
    "consentScreening" BOOLEAN NOT NULL DEFAULT false,
    "consentAudio" BOOLEAN NOT NULL DEFAULT false,
    "consentDate" DATETIME,
    "isGuest" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "Child_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "Group" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "childId" TEXT NOT NULL,
    "teacherId" TEXT NOT NULL,
    "ageMonths" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" DATETIME,
    CONSTRAINT "Session_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ItemResponse" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "task" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "administered" BOOLEAN NOT NULL,
    "teacherScore" INTEGER,
    "aiSuggestion" INTEGER,
    "aiDetail" TEXT,
    "selectedOption" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ItemResponse_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ParentCheck" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "childId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "language" TEXT,
    "answers" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" DATETIME NOT NULL,
    "completedAt" DATETIME,
    CONSTRAINT "ParentCheck_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Result" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "childId" TEXT NOT NULL,
    "sessionId" TEXT,
    "parentCheckId" TEXT,
    "route" TEXT NOT NULL,
    "provisional" BOOLEAN NOT NULL,
    "recheckInMonths" INTEGER,
    "evaluation" TEXT NOT NULL,
    "indicatorSetVersion" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Result_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FollowUp" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "childId" TEXT NOT NULL,
    "resultId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "dueAt" DATETIME NOT NULL,
    "note" TEXT,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "FollowUp_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Child" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "ItemResponse_sessionId_task_itemId_key" ON "ItemResponse"("sessionId", "task", "itemId");

-- CreateIndex
CREATE UNIQUE INDEX "ParentCheck_token_key" ON "ParentCheck"("token");
