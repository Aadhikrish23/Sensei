import { z } from "zod";
import aiClient from "../lib/aiClient.js";
import { AppError } from "../utils/AppError.js";
import { toWebUrl } from "../utils/url.js";

// The model's output is untrusted input: bound it and drop anything odd.
const title = z.string().trim().min(1).transform((s) => s.slice(0, 200));

const item = z.object({
  title,
  type: z.enum(["learn", "practice"]).catch("learn"),
  resourceUrl: z.unknown().transform(toWebUrl),
});

const items = z
  .array(item)
  .min(1)
  .transform((list) => list.slice(0, 15));

const roadmap = z.object({
  modules: z
    .array(z.object({ title, items }))
    .min(1)
    .transform((list) => list.slice(0, 12)),
});

export type RoadmapItem = z.infer<typeof item>;

export type CourseDetails = {
  name: string;
  track: string;
  goal: string;
  level: string;
  notes?: string;
};

async function ask<T>(
  path: string,
  payload: object,
  schema: z.ZodType<T>,
  requestId: string,
): Promise<T> {
  const failed = new AppError(
    "The roadmap could not be generated. Please try again.",
    502,
    "ROADMAP_FAILED",
  );

  const response = await aiClient
    .post(path, payload, {
      headers: { "x-request-id": requestId, "x-ai-type": "other" },
    })
    .catch(() => {
      throw failed;
    });

  const parsed = schema.safeParse(response.data);
  if (!parsed.success) throw failed;

  return parsed.data;
}

const generateRoadmap = (course: CourseDetails, requestId: string) =>
  ask("/generate-roadmap", course, roadmap, requestId);

const generateModule = (
  payload: CourseDetails & {
    moduleTitle: string;
    otherModules: string[];
    keptItems: string[];
  },
  requestId: string,
) => ask("/generate-module", payload, z.object({ items }), requestId);

export default { generateRoadmap, generateModule };
