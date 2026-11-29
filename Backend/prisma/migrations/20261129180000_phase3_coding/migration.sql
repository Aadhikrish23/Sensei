-- CreateEnum
CREATE TYPE "AttemptMode" AS ENUM ('PRACTICE', 'INTERVIEW');

-- CreateTable
CREATE TABLE "Attempt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "problemId" TEXT NOT NULL,
    "mode" "AttemptMode" NOT NULL,
    "language" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "testsPassed" INTEGER NOT NULL,
    "testsTotal" INTEGER NOT NULL,
    "timeTakenSeconds" INTEGER NOT NULL,
    "hintsUsed" INTEGER NOT NULL,
    "solutionViewed" BOOLEAN NOT NULL,
    "followUps" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Attempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProblemState" (
    "userId" TEXT NOT NULL,
    "problemId" TEXT NOT NULL,
    "hintsUsed" INTEGER NOT NULL DEFAULT 0,
    "solutionViewed" BOOLEAN NOT NULL DEFAULT false,
    "solvedAt" TIMESTAMP(3),
    "revisitAt" TIMESTAMP(3),

    CONSTRAINT "ProblemState_pkey" PRIMARY KEY ("userId","problemId")
);

-- CreateIndex
CREATE INDEX "Attempt_userId_problemId_idx" ON "Attempt"("userId", "problemId");

-- AddForeignKey
ALTER TABLE "Attempt" ADD CONSTRAINT "Attempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProblemState" ADD CONSTRAINT "ProblemState_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

