-- AlterTable
ALTER TABLE "TaskPlan" ADD COLUMN "error" TEXT;

-- AlterTable
ALTER TABLE "TaskStep" ADD COLUMN "completedAt" TIMESTAMP(3),
ADD COLUMN "model" TEXT,
ADD COLUMN "output" TEXT,
ADD COLUMN "startedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "StepAttempt" (
    "id" UUID NOT NULL,
    "stepId" UUID NOT NULL,
    "number" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "reviewer" TEXT,
    "output" TEXT,
    "score" INTEGER,
    "findings" TEXT[],
    "durationMs" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StepAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StepAttempt_stepId_number_key" ON "StepAttempt"("stepId", "number");

-- AddForeignKey
ALTER TABLE "StepAttempt" ADD CONSTRAINT "StepAttempt_stepId_fkey" FOREIGN KEY ("stepId") REFERENCES "TaskStep"("id") ON DELETE CASCADE ON UPDATE CASCADE;
