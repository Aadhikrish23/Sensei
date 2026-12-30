import { findCurriculum } from "../data/curricula/index.js";
import { z } from "zod";
import { toWebUrl } from "../utils/url.js";
import { findLanguage } from "../data/languages.js";
import { fileItem } from "./curriculumFile.validation.js";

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

const courseFields = z.object({
  name: text(120),
  track: z.enum(["TECH", "LANGUAGE"]),
  goal: text(300),
  level: text(60),
});

export const createCourseSchema = courseFields
  .extend({ language: z.string().optional() })
  .refine(
    (c) => c.track !== "LANGUAGE" || findLanguage(c.language),
    "Choose a supported language",
  )
  .transform((c) => ({
    ...c,
    language: c.track === "LANGUAGE" ? c.language : undefined,
  }));

// Starting a ready-made course sends only which one.
export const startCurriculumSchema = z.object({
  curriculum: z.string().refine((id) => !!findCurriculum(id), "Unknown course"),
});

export const quizSchema = z.object({
  answers: z.array(z.number().int().min(0).max(10)).min(1).max(30),
});

// The track and language are fixed once a course exists.
export const updateCourseSchema = courseFields.omit({ track: true }).partial();

export const createModuleSchema = z.object({ title: text(200) });

export const updateModuleSchema = z.object({
  title: text(200).optional(),
  move: move.optional(),
});

// What the editor page changes on a group besides its title.
export const groupSchema = z.object({
  about: z
    .string()
    .trim()
    .max(1000)
    .nullish()
    .transform((v) => (v === undefined ? undefined : v || null)),
  after: z.array(z.string().max(64)).max(60).optional(),
});

export const orderSchema = z.object({
  ids: z.array(z.string().max(64)).min(1).max(2000),
});

// An item of any kind. The older form ({ title, type: "learn", resourceUrl })
// still works and becomes a resource.
export const newItemSchema = z.preprocess(
  (body) => {
    if (!body || typeof body !== "object") return body;
    const b = body as Record<string, unknown>;
    if (b.type === undefined || b.type === "learn") {
      return { type: "resource", title: b.title, url: b.resourceUrl ?? b.url };
    }
    if (b.type === "practice" && "resourceUrl" in b) {
      return { type: "practice", title: b.title, url: b.resourceUrl };
    }
    return body;
  },
  z.union([z.object({ type: z.literal("checkpoint") }), fileItem]),
);

// A lesson's or quiz's text, written with the same rules as an import.
export const contentSchema = fileItem;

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

export const reviewSchema = z.object({ result: z.enum(["got", "again"]) });

export const backlogQuerySchema = z.object({
  status: z.enum(["OPEN", "CLEARED"]).optional(),
  courseId: z.string().optional(),
  topic: z.string().optional(),
});

export const backlogStatusSchema = z.object({
  status: z.enum(["OPEN", "CLEARED"]),
});

export const retrySchema = z.object({ answerText: text(20000) });

export const studyTimeSchema = z.object({
  seconds: z.number().int().min(1).max(60),
});
