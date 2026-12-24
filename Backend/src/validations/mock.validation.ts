import { z } from "zod";

export const mockSchema = z
  .object({
    round: z.enum(["SYSTEM_DESIGN", "FRONTEND", "BEHAVIORAL", "TOPIC"]),
    courseId: z.string().optional(),
    // A checkpoint on one module of the course
    moduleId: z.string().optional(),
    // Test a course before starting it, on everything in it
    everything: z.boolean().optional(),
    difficulty: z.enum(["easy", "medium", "hard"]),
    durationMinutes: z.number().int().min(5).max(60),
    company: z
      .string()
      .trim()
      .max(60)
      // A name only, so it cannot carry instructions into the prompt.
      .regex(/^[\p{L}\p{N} .&'-]*$/u, "Use only the company's name")
      .optional(),
  })
  .refine((v) => v.round !== "TOPIC" || v.courseId, "Choose a course");
