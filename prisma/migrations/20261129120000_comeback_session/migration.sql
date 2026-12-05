-- CreateEnum
CREATE TYPE "ComebackChoice" AS ENUM ('GUIDED', 'STUCK', 'SELF');

-- CreateEnum
CREATE TYPE "BacklogChoice" AS ENUM ('SPREAD', 'KEEP');

-- CreateEnum
CREATE TYPE "ComebackPhase" AS ENUM ('WARMUP', 'SWEEP');

-- CreateEnum
CREATE TYPE "SweepOutcome" AS ENUM ('GOT_IT', 'FUZZY', 'BLANK');

-- CreateTable
CREATE TABLE "ComebackSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startDay" TEXT NOT NULL,
    "gapDays" INTEGER NOT NULL,
    "choice" "ComebackChoice" NOT NULL,
    "backlog" "BacklogChoice" NOT NULL,
    "spreadCount" INTEGER NOT NULL DEFAULT 0,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "ComebackSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ComebackItem" (
    "sessionId" TEXT NOT NULL,
    "entryId" TEXT NOT NULL,
    "phase" "ComebackPhase" NOT NULL,
    "position" INTEGER NOT NULL,
    "outcome" "SweepOutcome",
    "answeredAt" TIMESTAMP(3),

    CONSTRAINT "ComebackItem_pkey" PRIMARY KEY ("sessionId","entryId")
);

-- CreateIndex
CREATE INDEX "ComebackSession_userId_startedAt_idx" ON "ComebackSession"("userId", "startedAt");

-- CreateIndex
CREATE INDEX "ComebackItem_entryId_idx" ON "ComebackItem"("entryId");

-- AddForeignKey
ALTER TABLE "ComebackSession" ADD CONSTRAINT "ComebackSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComebackItem" ADD CONSTRAINT "ComebackItem_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "ComebackSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComebackItem" ADD CONSTRAINT "ComebackItem_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "Entry"("id") ON DELETE CASCADE ON UPDATE CASCADE;
