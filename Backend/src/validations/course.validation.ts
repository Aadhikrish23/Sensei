import { z } from "zod";
import { toWebUrl } from "../utils/url.js";

const text = (max: number) => z.string().trim().min(1).max(max);
const move = z.enum(["up", "down"]);

const webUrl = z
  .string()
  .trim()
  .transform((value, ctx) => {
    if (!value) return null;
    const url = toWebUrl(value);
    if (!url) {
      ctx.addIssue("Links must start with http:// or https://");
      return z.NEVER;
    }
    return url;
  });

export const createCourseSchema = z.object({
  name: text(120),
  track: z.enum(["TECH", "LANGUAGE"]),
  goal: text(300),
  level: text(60),
});

export const updateCourseSchema = createCourseSchema.partial();

export const createModuleSchema = z.object({ title: text(200) });

export const updateModuleSchema = z.object({
  title: text(200).optional(),
  move: move.optional(),
});

export const createItemSchema = z.object({
  title: text(200),
  type: z.enum(["learn", "practice"]).default("learn"),
  resourceUrl: webUrl.nullish(),
});

export const updateItemSchema = z.object({
  title: text(200).optional(),
  resourceUrl: webUrl.nullish(),
  status: z.enum(["NOT_STARTED", "IN_PROGRESS", "DONE"]).optional(),
  move: move.optional(),
});

export const backlogQuerySchema = z.object({
  status: z.enum(["OPEN", "CLEARED"]).optional(),
  courseId: z.string().optional(),
  topic: z.string().optional(),
});

export const backlogStatusSchema = z.object({
  status: z.enum(["OPEN", "CLEARED"]),
});

export const retrySchema = z.object({ answerText: text(20000) });
