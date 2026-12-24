import { z } from "zod";
import { matchSchema } from "./ai.validation.js";

// The page stops at the same length (Frontend/src/pages/Interview.tsx).
const MAX_ANSWER_LENGTH = 20000;
const REQUIRED = "sessionId, questionNumber and answerText are required";

export const startSchema = matchSchema.extend({
  difficulty: z.enum(["easy", "medium", "hard"], "Choose a difficulty"),
});

export const answerSchema = z.object({
  sessionId: z.string(REQUIRED).min(1, REQUIRED).max(64),
  questionNumber: z.number(REQUIRED).int(REQUIRED).min(1, REQUIRED),
  answerText: z
    .string(REQUIRED)
    .min(1, REQUIRED)
    .max(MAX_ANSWER_LENGTH, `Keep the answer under ${MAX_ANSWER_LENGTH} characters`),
});
