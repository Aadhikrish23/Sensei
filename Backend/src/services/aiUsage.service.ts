import prisma from "../lib/prisma.js";
import { setting } from "../lib/settings.js";
import { AppError } from "../utils/AppError.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const KEPT_DAYS = 7;
const TOTAL = "total";

const limitFrom = (name: string, fallback: number) => {
  const value = Number(setting(name));
  return Number.isInteger(value) && value > 0 ? value : fallback;
};

const dayOf = (time: number) => new Date(time).toISOString().slice(0, 10);

// Adds one unless the limit is reached. One statement, so requests arriving
// together cannot slip past it.
const take = async (key: string, day: string, limit: number) => {
  const rows = await prisma.$queryRaw<{ calls: number }[]>`
    INSERT INTO "AiUsage" ("key", "day", "calls") VALUES (${key}, ${day}, 1)
    ON CONFLICT ("key", "day") DO UPDATE SET "calls" = "AiUsage"."calls" + 1
    WHERE "AiUsage"."calls" < ${limit}
    RETURNING "calls"`;
  return rows[0]?.calls;
};

// The minute limits stop a burst; this stops a slow, steady drain. It counts
// requests that may call the paid AI, per account and for everybody together.
export const countAiRequest = async (userId: string, now = Date.now()) => {
  const day = dayOf(now);

  if (!(await take(userId, day, limitFrom("AI_DAILY_LIMIT", 300)))) {
    throw new AppError(
      "You have reached today's limit for AI features. It resets at midnight UTC.",
      429,
      "AI_DAILY_LIMIT",
    );
  }

  const total = await take(TOTAL, day, limitFrom("AI_DAILY_TOTAL_LIMIT", 3000));
  if (!total) {
    throw new AppError(
      "AI features are paused for today because Sensei reached its daily limit. They resume at midnight UTC.",
      429,
      "AI_DAILY_TOTAL",
    );
  }
  // The day's first request clears out old days.
  if (total === 1) {
    await prisma.aiUsage.deleteMany({
      where: { day: { lt: dayOf(now - KEPT_DAYS * DAY_MS) } },
    });
  }
};
