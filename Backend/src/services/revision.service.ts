// Finished course items come back to be revised: 1 day after finishing, then
// 3, 7, 14 and 30 days after each revision.
import prisma from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";

const DAY_MS = 24 * 60 * 60 * 1000;
export const REVISE_AFTER_DAYS = [1, 3, 7, 14, 30];

type Progress = { completedAt: Date | null; reviewedAt: Date | null; reviewStep: number };

// Null when there is nothing left to revise. An item finished again after its
// last revision starts over.
const dueAt = ({ completedAt, reviewedAt, reviewStep }: Progress) => {
  if (!completedAt) return null;
  const revised = reviewedAt && reviewedAt > completedAt ? reviewedAt : null;
  const days = REVISE_AFTER_DAYS[revised ? reviewStep : 0];
  return days ? new Date((revised ?? completedAt).getTime() + days * DAY_MS) : null;
};

// The longest overdue first.
const due = async (userId: string, take: number) => {
  const [items, revisited] = await Promise.all([
    prisma.item.findMany({
      where: {
        status: "DONE",
        type: { not: "checkpoint" },
        module: { course: { userId } },
      },
      include: { module: { select: { course: { select: { id: true, name: true } } } } },
    }),
    // A problem solved in Sensei's editor already has its own revisit date.
    prisma.problemState.findMany({
      where: { userId, revisitAt: { not: null } },
      select: { problemId: true },
    }),
  ]);
  const own = new Set(revisited.map((state) => state.problemId));
  const now = new Date();

  return items
    .flatMap((item) => {
      const practiceId = (item.data as { practiceId?: string } | null)?.practiceId;
      const at = dueAt(item);
      return at && at <= now && !(practiceId && own.has(practiceId)) ? [{ item, at }] : [];
    })
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, take)
    .map(({ item }) => ({ id: item.id, title: item.title, course: item.module.course }));
};

// "got" moves to the next, longer wait; "again" starts over.
const mark = async (userId: string, itemId: string, result: "got" | "again") => {
  const item = await prisma.item.findFirst({
    where: { id: itemId, module: { course: { userId } } },
  });
  if (!item) throw new AppError("Item not found", 404, "NOT_FOUND");
  if (item.status !== "DONE" || !item.completedAt) {
    throw new AppError("Finish the item before revising it", 409, "NOT_DONE");
  }
  const restarted = !item.reviewedAt || item.reviewedAt <= item.completedAt;
  await prisma.item.update({
    where: { id: itemId },
    data: {
      reviewStep: result === "again" ? 0 : (restarted ? 0 : item.reviewStep) + 1,
      reviewedAt: new Date(),
    },
  });
};

export default { due, mark };
