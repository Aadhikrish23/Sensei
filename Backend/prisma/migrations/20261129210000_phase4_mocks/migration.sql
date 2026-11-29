-- AlterTable
ALTER TABLE "InterviewSession" ADD COLUMN     "context" JSONB,
ADD COLUMN     "courseId" TEXT,
ADD COLUMN     "durationMinutes" INTEGER,
ADD COLUMN     "type" TEXT NOT NULL DEFAULT 'JD',
ALTER COLUMN "resumeId" DROP NOT NULL,
ALTER COLUMN "jdId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "InterviewSession" ADD CONSTRAINT "InterviewSession_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE SET NULL ON UPDATE CASCADE;

