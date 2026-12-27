-- AlterTable
ALTER TABLE "TaskPlan" ADD COLUMN "source" TEXT NOT NULL DEFAULT 'rules';

-- Label existing plans: templates always wrote this summary prefix.
UPDATE "TaskPlan" SET "source" = 'ai' WHERE "summary" NOT LIKE 'Execution plan for: %';
