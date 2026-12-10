-- CreateTable
CREATE TABLE "ExerciseReport" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "exerciseId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "note" TEXT,
    "answer" JSONB,
    "status" TEXT NOT NULL DEFAULT 'open',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExerciseReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ExerciseReport_status_createdAt_idx" ON "ExerciseReport"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ExerciseReport_userId_exerciseId_key" ON "ExerciseReport"("userId", "exerciseId");

-- AddForeignKey
ALTER TABLE "ExerciseReport" ADD CONSTRAINT "ExerciseReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
