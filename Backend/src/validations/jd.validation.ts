import { z } from "zod";

const title = z
  .string()
  .trim()
  .min(8, "Write a title of at least 8 characters")
  .max(72, "Keep the title to 72 characters");

const roleCategory = z
  .string()
  .trim()
  .max(100, "Keep the role category to 100 characters")
  .optional();

const rawText = z
  .string()
  .trim()
  .min(32, "Paste at least 32 characters of the job description")
  .max(15000, "The job description is too long. Keep it to 15,000 characters.");

export const createJDSchema = z.object({
  title,

  rawText,

  roleCategory,
});

export const updateJDSchema = z.object({
  title: title.optional(),

  rawText: rawText.optional(),

  roleCategory,
});
