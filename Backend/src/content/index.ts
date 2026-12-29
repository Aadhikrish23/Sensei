// Built-in content lives as JSON in Backend/content. This reads and checks it,
// and puts it where the rest of the server looks. Nothing here needs a database.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { z } from "zod";
import { CURRICULA, type ModuleSeed } from "../data/curricula/index.js";
import { LESSONS } from "../data/curricula/lessons.js";
import type { Lesson, Question } from "../data/curricula/lesson.types.js";
import { FRONTEND_TASKS, type FrontendTask } from "../data/frontendTasks.js";
import { LANGUAGES, type Language } from "../data/languages.js";
import { PROBLEMS, type Problem } from "../data/problems.js";

export type CourseFile = {
  id: string;
  order: number;
  name: string;
  summary: string;
  aliases: string[];
  goal: string;
  level: string;
  version: number;
  modules: ModuleSeed[];
  lessons: Record<string, Lesson>;
};

export type Content = {
  courses: CourseFile[];
  problems: Problem[];
  tasks: FrontendTask[];
  languages: Language[];
};

const text = z.string().min(1);
const courseShape = z.looseObject({
  id: text,
  order: z.number().int(),
  name: text,
  summary: text,
  aliases: z.array(text),
  goal: text,
  level: text,
  version: z.number().int().positive(),
  modules: z.array(
    z.looseObject({
      key: text,
      title: text,
      about: text,
      items: z.array(
        z.looseObject({ key: text, title: text, type: z.enum(["lesson", "quiz", "problem", "checkpoint"]) }),
      ),
    }),
  ),
  lessons: z.record(z.string(), z.looseObject({ title: text, blocks: z.array(z.unknown()), quiz: z.array(z.unknown()) })),
});

const unique = (what: string, ids: string[]) => {
  const twice = ids.find((id, i) => ids.indexOf(id) !== i);
  if (twice) throw new Error(`Two ${what} are called "${twice}"`);
};

export function checkContent(content: Content) {
  for (const course of content.courses) {
    courseShape.parse(course);
    for (const module of course.modules) {
      const needs = module.items.some((i) => i.type === "lesson" || i.type === "quiz");
      if (needs && !Object.hasOwn(course.lessons, module.key)) {
        throw new Error(`Course "${course.id}" has no lesson for "${module.key}"`);
      }
    }
  }
  unique("courses", content.courses.map((c) => c.id));
  unique("groups", content.courses.flatMap((c) => c.modules.map((m) => m.key)));
  unique("problems", content.problems.map((p) => p.id));
  unique("React tasks", content.tasks.map((t) => t.id));
  unique("languages", content.languages.map((l) => l.code));
  return content;
}

// Beside src/ and dist/, so the same path works for both.
const FOLDER = new URL("../../content/", import.meta.url);
const json = <T>(file: string) => JSON.parse(readFileSync(new URL(file, FOLDER), "utf8")) as T;

export function readContentFiles(): Content {
  const courses = readdirSync(new URL("courses/", FOLDER))
    .filter((name) => name.endsWith(".json"))
    .map((name) => json<CourseFile>(`courses/${name}`))
    .sort((a, b) => a.order - b.order);
  return checkContent({
    courses,
    problems: json("problems.json"),
    tasks: json("react-tasks.json"),
    languages: json("languages.json"),
  });
}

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

const replace = <T>(list: T[], items: T[]) => list.splice(0, list.length, ...items);
const refill = <T>(record: Record<string, T>, entries: [string, T][]) => {
  for (const key of Object.keys(record)) delete record[key];
  Object.assign(record, Object.fromEntries(entries));
};

export function useContent({ courses, problems, tasks, languages }: Content) {
  replace(PROBLEMS, problems);
  replace(FRONTEND_TASKS, tasks);
  replace(LANGUAGES, languages);

  refill(
    LESSONS,
    courses.flatMap((c) =>
      Object.entries(c.lessons).map(
        ([id, lesson]): [string, Lesson] => [id, { ...lesson, quiz: lesson.quiz.map(mixed) }],
      ),
    ),
  );

  // A DSA problem that Sensei's own editor has is linked to it by its LeetCode name.
  const practice = new Map(problems.map((p) => [`https://leetcode.com/problems/${p.leetcode}/`, p.id]));
  refill(
    CURRICULA,
    courses.map(({ order: _order, lessons: _lessons, modules, ...facts }) => {
      const linked = modules.map((module) => ({
        ...module,
        items: module.items.map((item) => {
          const practiceId = item.data && practice.get(item.resourceUrl ?? "");
          return practiceId ? { ...item, data: { ...item.data, practiceId } } : item;
        }),
      }));
      return [
        facts.id,
        {
          ...facts,
          groups: linked.length,
          problems: linked.flatMap((m) => m.items).filter((i) => i.type === "problem").length,
          modules: () => structuredClone(linked),
        },
      ];
    }),
  );
}
