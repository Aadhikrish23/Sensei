import type { Lesson } from "./lesson.types.js";
import { LESSONS as DSA_LESSONS } from "./dsa/lessons.js";
import { TOPIC_COURSES } from "./courses.js";

// Every ready-made lesson by group id. Group ids are unique across courses.
export const LESSONS: Record<string, Lesson> = Object.assign(
  {},
  DSA_LESSONS,
  ...TOPIC_COURSES.map((c) => c.lessons),
);
