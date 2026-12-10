import { createHash } from "node:crypto";
import type { Lesson, Question } from "./lesson.types.js";
import { LESSONS as DSA_LESSONS } from "./dsa/lessons.js";
import { TOPIC_COURSES } from "./courses.js";

// Options are written with the right one in no particular care for its place,
// so mix them here. The order depends only on the text: the page and the
// marking always agree, on every server and after every restart.
const mixed = (question: Question): Question => {
  const order = question.options
    .map((option, i) => ({
      i,
      rank: createHash("sha256").update(`${question.q}\n${option}`).digest("hex"),
    }))
    .sort((a, b) => a.rank.localeCompare(b.rank));
  return {
    ...question,
    options: order.map((o) => question.options[o.i]),
    answer: order.findIndex((o) => o.i === question.answer),
  };
};

// Every ready-made lesson by group id. Group ids are unique across courses.
export const LESSONS: Record<string, Lesson> = Object.fromEntries(
  Object.entries<Lesson>(
    Object.assign({}, DSA_LESSONS, ...TOPIC_COURSES.map((c) => c.lessons)),
  ).map(([id, lesson]) => [id, { ...lesson, quiz: lesson.quiz.map(mixed) }]),
);
