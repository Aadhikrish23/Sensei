import prisma from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";

const SLOT_MS = 15 * 60 * 1000;

const record = async (userId: string, courseId: string, seconds: number) => {
  if (!(await prisma.course.count({ where: { id: courseId, userId } }))) {
    throw new AppError("Course not found", 404, "NOT_FOUND");
  }
  const slot = new Date(Math.floor(Date.now() / SLOT_MS) * SLOT_MS);
  // One statement, so two tabs cannot lose each other's time or overfill a slot.
  // The column holds UTC, whatever time zone the database session is in.
  await prisma.$executeRaw`
    INSERT INTO "StudyTime" ("courseId", "slot", "seconds")
    VALUES (${courseId}, ${slot.toISOString()}::timestamptz AT TIME ZONE 'UTC', ${seconds})
    ON CONFLICT ("courseId", "slot")
    DO UPDATE SET "seconds" = LEAST(900, "StudyTime"."seconds" + EXCLUDED."seconds")`;
};

const since = (userId: string, from: Date) =>
  prisma.studyTime.findMany({
    where: { course: { userId }, slot: { gte: from } },
    include: { course: { select: { name: true } } },
  });

export default { record, since };
