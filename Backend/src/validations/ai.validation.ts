import { z } from "zod";

const id = (what: string) => z.string(`Choose ${what}`).min(1, `Choose ${what}`).max(64);

export const jdSchema = z.object({ jdId: id("a job description") });
export const resumeSchema = z.object({ resumeId: id("a resume") });
export const matchSchema = resumeSchema.extend(jdSchema.shape);
