import type { Prisma } from "@prisma/client";
import prisma from "../lib/prisma.js";

export type ActivityType =
  | "MOCK_COMPLETED"
  | "ITEM_COMPLETED"
  | "PROBLEM_SOLVED"
  | "CARDS_REVIEWED"
  | "QUIZ_COMPLETED"
  | "CONVERSATION";

// Recording the same action twice keeps the first entry and its timestamp.
// skipDuplicates is a single ON CONFLICT DO NOTHING, so concurrent calls are safe.
const recordActivity = (
  userId: string,
  type: ActivityType,
  referenceId: string,
  detail: Prisma.InputJsonValue,
  courseId?: string,
) =>
  prisma.activityLog.createMany({
    data: [{ userId, type, referenceId, detail, courseId }],
    skipDuplicates: true,
  });

const listActivity = (userId: string, limit: number, before?: string) =>
  prisma.activityLog.findMany({
    where: { userId },
    // The id breaks ties, so paging never skips or repeats an entry.
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit,
    ...(before && { cursor: { id: before }, skip: 1 }),
    select: {
      id: true,
      type: true,
      referenceId: true,
      detail: true,
      createdAt: true,
    },
  });

export default { recordActivity, listActivity };
