-- AlterTable
ALTER TABLE "Attempt" ADD COLUMN "solved" BOOLEAN;

-- CreateTable
CREATE TABLE "StudyTime" (
    "courseId" TEXT NOT NULL,
    "slot" TIMESTAMP(3) NOT NULL,
    "seconds" INTEGER NOT NULL,

    CONSTRAINT "StudyTime_pkey" PRIMARY KEY ("courseId","slot")
);

-- AddForeignKey
ALTER TABLE "StudyTime" ADD CONSTRAINT "StudyTime_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;
