-- AlterTable
ALTER TABLE "Course" ADD COLUMN     "curriculum" TEXT,
ADD COLUMN     "curriculumVersion" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "CourseModule" ADD COLUMN     "key" TEXT;

-- AlterTable
ALTER TABLE "Item" ADD COLUMN     "key" TEXT,
ADD COLUMN     "data" JSONB;
