import { z } from "zod";

const mode = z.enum(["PRACTICE", "INTERVIEW"]);

export const hintSchema = z.object({ mode });

export const submitSchema = z.object({
  mode,
  language: z.enum(["javascript", "python"]),
  code: z.string().min(1).max(20000),
  timeTakenSeconds: z.number().int().min(0).max(86400),
  outputs: z
    .array(
      z.object({
        value: z.unknown().optional(),
        error: z.string().max(2000).optional(),
        ms: z.number().min(0).max(600000),
      }),
    )
    .max(50),
});

export const followUpSchema = z.object({
  answerText: z.string().trim().min(1).max(10000),
});
