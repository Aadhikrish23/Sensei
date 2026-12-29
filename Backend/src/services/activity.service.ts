import type { Prisma } from "../generated/prisma/client.js";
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

// Adds where a finished course item is, and a quiz's best score, so a list can
// lead back to it. An item deleted since has no place.
const withPlace = async <T extends { type: string; referenceId: string }>(
  userId: string,
  entries: T[],
) => {
  const ids = entries
    .filter((e) => e.type === "ITEM_COMPLETED")
    .map((e) => e.referenceId);
  const items = ids.length
    ? await prisma.item.findMany({
        where: { id: { in: ids }, module: { course: { userId } } },
        select: {
          id: true,
          type: true,
          data: true,
          moduleId: true,
          module: { select: { courseId: true } },
        },
      })
    : [];
  const places = new Map(
    items.map(({ id, type, data, moduleId, module }) => {
      const { score, total } = (data ?? {}) as { score?: unknown; total?: unknown };
      return [
        id,
        {
          courseId: module.courseId,
          moduleId,
          itemType: type,
          ...(type === "quiz" && typeof score === "number" && typeof total === "number"
            ? { score, total }
            : {}),
        },
      ];
    }),
  );
  return entries.map((e) => ({ ...e, place: places.get(e.referenceId) ?? null }));
};

const listActivity = async (userId: string, limit: number, before?: string) =>
  withPlace(userId, await prisma.activityLog.findMany({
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
  }));

export default { recordActivity, listActivity, withPlace };
