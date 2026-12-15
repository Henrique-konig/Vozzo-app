-- AlterTable
ALTER TABLE "LessonAttempt" ADD COLUMN     "hints" JSONB NOT NULL DEFAULT '[]';
