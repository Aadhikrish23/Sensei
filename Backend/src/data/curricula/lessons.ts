import type { Lesson } from "./lesson.types.js";

// Every ready-made lesson by group id, filled when content is loaded. Group ids
// are unique across courses.
export const LESSONS: Record<string, Lesson> = {};
