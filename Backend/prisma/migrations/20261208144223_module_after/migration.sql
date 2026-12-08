-- AlterTable
ALTER TABLE "CourseModule" ADD COLUMN     "after" TEXT[] DEFAULT ARRAY[]::TEXT[];
