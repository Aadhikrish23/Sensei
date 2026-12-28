import type { Prisma } from "../generated/prisma/client.js";
import prisma from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";
import { LESSONS } from "../data/curricula/lessons.js";
import type { Block, Question } from "../data/curricula/lesson.types.js";
import {
  FORMAT,
  FORMAT_VERSION,
  type CurriculumFile,
  type FileItem,
} from "../validations/curriculumFile.validation.js";

// Imported courses are ordinary courses the learner owns: every group and item
// can be edited, moved or deleted. What makes them different is what an item
// may carry in `data`: a lesson's blocks or a quiz's questions, written in the
// file instead of shipped with Sensei.

type StoredLesson = { minutes: number; intro: string; blocks: Block[] };

const ITEM_TYPE: Record<FileItem["type"], string> = {
  lesson: "lesson",
  quiz: "quiz",
  problem: "problem",
  resource: "learn",
  practice: "practice",
};

// About 200 words a minute, at least one.
const readingMinutes = (blocks: Block[]) => {
  const words = JSON.stringify(blocks).split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
};

export const toItem = (item: FileItem, order: number) => {
  const base = { title: item.title, type: ITEM_TYPE[item.type], order };
  switch (item.type) {
    case "lesson": {
      const lesson: StoredLesson = {
        minutes: item.minutes ?? readingMinutes(item.blocks),
        intro: item.intro ?? "",
        blocks: item.blocks,
      };
      return { ...base, data: { lesson } as unknown as Prisma.InputJsonObject };
    }
    case "quiz":
      return { ...base, data: { questions: item.questions } as Prisma.InputJsonObject };
    default:
      return {
        ...base,
        resourceUrl: item.url,
        data: {
          ...(item.difficulty ? { difficulty: item.difficulty } : {}),
          ...(item.note ? { note: item.note } : {}),
        },
      };
  }
};

const importCourse = async (userId: string, file: CurriculumFile) => {
  const course = await prisma.$transaction(
    async (tx) => {
      const created = await tx.course.create({
        data: {
          userId,
          name: file.course.name,
          goal: file.course.goal,
          level: file.course.level,
          track: "TECH",
        },
        select: { id: true },
      });
      const ids: string[] = [];
      for (const [order, group] of file.groups.entries()) {
        const items = group.items.map(toItem);
        if (group.checkpoint) {
          items.push({
            title: `Checkpoint: ${group.title}`,
            type: "checkpoint",
            order: items.length,
            data: { about: group.about ?? "" },
          });
        }
        const module = await tx.courseModule.create({
          data: {
            courseId: created.id,
            title: group.title,
            about: group.about ?? null,
            order,
            items: { create: items },
          },
          select: { id: true },
        });
        ids.push(module.id);
      }
      // The groups to learn first, named by title in the file, become ids.
      const byTitle = new Map<string, string>();
      file.groups.forEach((g, i) => {
        if (!byTitle.has(g.title.toLowerCase())) byTitle.set(g.title.toLowerCase(), ids[i]);
      });
      for (const [i, group] of file.groups.entries()) {
        if (!group.after?.length) continue;
        await tx.courseModule.update({
          where: { id: ids[i] },
          data: { after: [...new Set(group.after.map((t) => byTitle.get(t.toLowerCase())!))] },
        });
      }
      return created;
    },
    { timeout: 60000, maxWait: 10000 },
  );
  return { id: course.id };
};

const asObject = (value: Prisma.JsonValue | null): Prisma.JsonObject =>
  value && typeof value === "object" && !Array.isArray(value) ? value : {};

// Only the lessons' own keys: "constructor" or "__proto__" are not groups.
const readyLesson = (group: string | null) =>
  group && Object.hasOwn(LESSONS, group) ? LESSONS[group] : undefined;

const groupOf = (data: Prisma.JsonValue | null) => {
  const group = asObject(data).group;
  return typeof group === "string" ? group : null;
};

// An imported lesson's blocks were checked on the way in.
export const storedLesson = (data: Prisma.JsonValue | null): StoredLesson | null => {
  const lesson = asObject(data).lesson;
  return lesson && typeof lesson === "object" && !Array.isArray(lesson)
    ? (lesson as unknown as StoredLesson)
    : null;
};

export const storedQuestions = (data: Prisma.JsonValue | null): Question[] | null => {
  const questions = asObject(data).questions;
  return Array.isArray(questions) ? (questions as unknown as Question[]) : null;
};

// What a course item carries, minus quiz answers and lesson bodies: those are
// served one at a time by `lessonFor`.
export const publicData = (data: Prisma.JsonValue | null) => {
  if (!data || typeof data !== "object" || Array.isArray(data)) return data;
  const { lesson: _lesson, questions: _questions, ...rest } = data;
  return rest;
};

// The lesson and quiz of the group an item is in, for a ready-made group or an
// imported one. Quiz answers stay on the server until the quiz is handed in.
const lessonFor = async (userId: string, itemId: string) => {
  const item = await prisma.item.findFirst({
    where: { id: itemId, module: { course: { userId } } },
    include: { module: { include: { items: { orderBy: { order: "asc" } } } } },
  });
  if (!item) throw new AppError("Item not found", 404, "NOT_FOUND");

  const siblings = item.module.items;
  const ready = readyLesson(groupOf(item.data));
  if (ready) {
    const { quiz, ...rest } = ready;
    return { ...rest, quiz: quiz.map(({ q, options }) => ({ q, options })) };
  }

  const lessonItem = siblings.find((i) => i.type === "lesson");
  const quizItem = siblings.find((i) => i.type === "quiz");
  const lesson = lessonItem && storedLesson(lessonItem.data);
  const questions = (quizItem && storedQuestions(quizItem.data)) ?? [];
  if (!lesson && !questions.length) {
    throw new AppError("Lesson not found", 404, "NOT_FOUND");
  }
  return {
    title: lessonItem?.title ?? item.module.title,
    minutes: lesson?.minutes ?? 1,
    intro: lesson?.intro ?? "",
    blocks: lesson?.blocks ?? [],
    quiz: questions.map(({ q, options }) => ({ q, options })),
  };
};

// Any course, ready-made, drafted or imported, written out in the import
// format, so it can be edited anywhere and imported again.
const exportCourse = async (userId: string, courseId: string) => {
  const course = await prisma.course.findFirst({
    where: { id: courseId, userId },
    include: {
      modules: {
        orderBy: { order: "asc" },
        include: { items: { orderBy: { order: "asc" } } },
      },
    },
  });
  if (!course) throw new AppError("Course not found", 404, "NOT_FOUND");

  const groups = course.modules.map((module) => {
    const checkpoint = module.items.find((i) => i.type === "checkpoint");
    const about = module.about ?? (checkpoint ? asObject(checkpoint.data).about : undefined);
    const items = module.items.flatMap((item): Record<string, unknown>[] => {
      const data = asObject(item.data);
      const ready = readyLesson(groupOf(item.data));
      if (item.type === "lesson") {
        const lesson = ready ?? storedLesson(item.data);
        if (!lesson) return [];
        return [{ type: "lesson", title: item.title, minutes: lesson.minutes, intro: lesson.intro || undefined, blocks: lesson.blocks }];
      }
      if (item.type === "quiz") {
        const questions = ready?.quiz ?? storedQuestions(item.data) ?? [];
        if (!questions.length) return [];
        return [
          {
            type: "quiz",
            title: item.title,
            questions: questions.map((q) => ({ q: q.q, options: q.options, answer: q.answer + 1, why: q.why || undefined })),
          },
        ];
      }
      if (item.type === "checkpoint") return [];
      return [
        {
          type: item.type === "problem" ? "problem" : item.type === "practice" ? "practice" : "resource",
          title: item.title,
          url: item.resourceUrl ?? undefined,
          difficulty: typeof data.difficulty === "string" ? data.difficulty : undefined,
          note: typeof data.note === "string" ? data.note : undefined,
        },
      ];
    });
    const titles = new Map(course.modules.map((m) => [m.id, m.title]));
    const after = module.after.flatMap((id) => titles.get(id) ?? []);
    return {
      title: module.title,
      about: typeof about === "string" && about ? about : undefined,
      checkpoint: Boolean(checkpoint),
      ...(after.length ? { after } : {}),
      items,
    };
  });

  return {
    format: FORMAT,
    version: FORMAT_VERSION,
    course: { name: course.name, goal: course.goal, level: course.level },
    // A group left empty by edits cannot be imported again, so it is left out.
    groups: groups.filter((g) => g.items.length),
  };
};

export default { importCourse, exportCourse, lessonFor };
