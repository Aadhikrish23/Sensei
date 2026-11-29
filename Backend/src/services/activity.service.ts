import type { Prisma } from "@prisma/client";
import prisma from "../lib/prisma.js";

export type ActivityType = "MOCK_COMPLETED";

// Recording the same action twice keeps the first entry and its timestamp.
const recordActivity = (
  userId: string,
  type: ActivityType,
  referenceId: string,
  detail: Prisma.InputJsonValue,
) =>
  prisma.activityLog.upsert({
    where: { userId_type_referenceId: { userId, type, referenceId } },
    create: { userId, type, referenceId, detail },
    update: {},
  });

const listActivity = (userId: string, limit: number) =>
  prisma.activityLog.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      type: true,
      referenceId: true,
      detail: true,
      createdAt: true,
    },
  });

export default { recordActivity, listActivity };
