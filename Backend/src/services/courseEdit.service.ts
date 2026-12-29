import type { Prisma } from "../generated/prisma/client.js";
import prisma from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";
import { LESSONS } from "../data/curricula/lessons.js";
import aiClient from "../lib/aiClient.js";
import { contentSchema } from "../validations/course.validation.js";
import courseService, { notFound, partOfCourse } from "./course.service.js";
import { storedLesson, storedQuestions, toItem } from "./courseImport.service.js";
import type { FileItem } from "../validations/curriculumFile.validation.js";

// Editing a course on its page: the learner's own copy of a ready-made course,
// lesson and quiz text, drag-and-drop order, and the groups to learn first.

const asObject = (value: Prisma.JsonValue | null): Prisma.JsonObject =>
  value && typeof value === "object" && !Array.isArray(value) ? value : {};

const ownedCourse = async (userId: string, courseId: string) => {
  const course = await prisma.course.findFirst({
    where: { id: courseId, userId },
    include: { modules: { orderBy: { order: "asc" }, include: { items: { orderBy: { order: "asc" } } } } },
  });
  if (!course) throw notFound("Course");
  return course;
};

const ownedModule = async (userId: string, moduleId: string) => {
  const module = await prisma.courseModule.findFirst({
    where: { id: moduleId, course: { userId } },
    include: { items: { orderBy: { order: "asc" } }, course: true },
  });
  if (!module) throw notFound("Module");
  return module;
};

// A ready-made course is turned into the learner's own: it stops following the
// curriculum, and its lessons and quizzes are copied onto the items so they
// can be edited. Progress and quiz scores stay.
const makeOwn = async (userId: string, courseId: string) => {
  const course = await ownedCourse(userId, courseId);
  if (!course.curriculum) return courseService.getCourse(userId, courseId);

  await prisma.$transaction(
    async (tx) => {
      for (const module of course.modules) {
        for (const item of module.items) {
          const data = asObject(item.data);
          const group = typeof data.group === "string" ? data.group : null;
          const lesson = group && Object.hasOwn(LESSONS, group) ? LESSONS[group] : undefined;
          const { group: _group, ...rest } = data;
          const copied: Prisma.InputJsonObject =
            item.type === "lesson" && lesson
              ? { ...rest, lesson: { minutes: lesson.minutes, intro: lesson.intro, blocks: lesson.blocks } }
              : item.type === "quiz" && lesson
                ? { ...rest, questions: lesson.quiz }
                : rest;
          await tx.item.update({
            where: { id: item.id },
            data: { key: null, data: copied as Prisma.InputJsonObject },
          });
        }
        await tx.courseModule.update({ where: { id: module.id }, data: { key: null } });
      }
      await tx.course.update({ where: { id: courseId }, data: { curriculum: null } });
    },
    { timeout: 60000, maxWait: 10000 },
  );
  return courseService.getCourse(userId, courseId);
};

// What may be written over a lesson or a quiz: the same rules as an import.
const updateContent = async (userId: string, itemId: string, content: FileItem) => {
  const item = await prisma.item.findFirst({
    where: { id: itemId, module: { course: { userId } } },
    include: { module: true },
  });
  if (!item) throw notFound("Item");
  if (item.key) throw partOfCourse();
  if (item.type !== content.type) {
    throw new AppError("Send a lesson for a lesson and questions for a quiz", 400, "WRONG_TYPE");
  }
  const { data } = toItem(content, item.order);
  const old = asObject(item.data);
  await prisma.item.update({
    where: { id: itemId },
    // A quiz keeps its best score and attempts.
    data: { title: content.title, data: { ...old, ...(data as Prisma.JsonObject) } },
  });
  return courseService.getCourse(userId, item.module.courseId);
};

// A lesson's or quiz's whole text, answers included, for the editor. Only the
// learner's own items: a ready-made quiz keeps its answers on the server.
const getContent = async (userId: string, itemId: string) => {
  const item = await prisma.item.findFirst({
    where: { id: itemId, module: { course: { userId } } },
  });
  if (!item) throw notFound("Item");
  if (item.key) throw partOfCourse();
  if (item.type === "lesson") {
    const lesson = storedLesson(item.data);
    return { type: "lesson", title: item.title, minutes: lesson?.minutes, intro: lesson?.intro ?? "", blocks: lesson?.blocks ?? [] };
  }
  if (item.type === "quiz") {
    const questions = storedQuestions(item.data) ?? [];
    return {
      type: "quiz",
      title: item.title,
      // Numbered from 1, as the import file and the editor count them.
      questions: questions.map((q) => ({ q: q.q, options: q.options, answer: q.answer + 1, why: q.why })),
    };
  }
  throw new AppError("Only lessons and quizzes have text to edit", 400, "NO_CONTENT");
};

const sameSet = (a: string[], b: string[]) =>
  a.length === b.length && new Set(a).size === a.length && b.every((id) => a.includes(id));

const reorderModules = async (userId: string, courseId: string, ids: string[]) => {
  const course = await ownedCourse(userId, courseId);
  if (course.curriculum) throw partOfCourse();
  if (!sameSet(ids, course.modules.map((m) => m.id))) {
    throw new AppError("Send every group of the course once", 400, "BAD_ORDER");
  }
  await prisma.$transaction(
    ids.map((id, order) => prisma.courseModule.update({ where: { id }, data: { order } })),
  );
  return courseService.getCourse(userId, courseId);
};

// The items of one group in their new order. An item dragged in from another
// group of the same course moves here, with its progress.
const reorderItems = async (userId: string, moduleId: string, ids: string[]) => {
  const module = await ownedModule(userId, moduleId);
  if (module.course.curriculum) throw partOfCourse();
  const items = await prisma.item.findMany({
    where: { id: { in: ids }, module: { courseId: module.courseId } },
    select: { id: true, moduleId: true, type: true },
  });
  const here = module.items.map((i) => i.id);
  if (
    new Set(ids).size !== ids.length ||
    items.length !== ids.length ||
    here.some((id) => !ids.includes(id))
  ) {
    throw new AppError("Send every item of the group once, plus any moved in", 400, "BAD_ORDER");
  }
  // A group keeps at most one lesson, quiz and checkpoint.
  for (const type of ["lesson", "quiz", "checkpoint"]) {
    if (items.filter((i) => i.type === type).length > 1) {
      throw new AppError(`That group already has a ${type}`, 409, "ONE_PER_GROUP");
    }
  }
  const from = [...new Set(items.filter((i) => i.moduleId !== moduleId).map((i) => i.moduleId))];
  await prisma.$transaction(async (tx) => {
    for (const [order, id] of ids.entries()) {
      await tx.item.update({ where: { id }, data: { moduleId, order } });
    }
    // The groups an item left are numbered again without the gap.
    for (const source of from) {
      const left = await tx.item.findMany({ where: { moduleId: source }, orderBy: { order: "asc" } });
      for (const [order, item] of left.entries()) {
        await tx.item.update({ where: { id: item.id }, data: { order } });
      }
    }
  }, { timeout: 60000, maxWait: 10000 });
  return courseService.getCourse(userId, module.courseId);
};

// Groups to learn first must be other groups of the course, without a loop.
const checkAfter = (moduleId: string, after: string[], modules: { id: string; after: string[] }[]) => {
  const ids = new Set(modules.map((m) => m.id));
  if (after.includes(moduleId) || after.some((id) => !ids.has(id))) {
    throw new AppError("Pick other groups of this course", 400, "BAD_AFTER");
  }
  const edges = new Map(modules.map((m) => [m.id, m.id === moduleId ? after : m.after]));
  const seen = new Set<string>();
  const reaches = (from: string): boolean => {
    if (from === moduleId) return true;
    if (seen.has(from)) return false;
    seen.add(from);
    return (edges.get(from) ?? []).some(reaches);
  };
  if (after.some(reaches)) {
    throw new AppError("That would make a loop: a group cannot come after itself", 400, "AFTER_LOOP");
  }
};

const updateGroup = async (
  userId: string,
  moduleId: string,
  { about, after }: { about?: string | null; after?: string[] },
) => {
  const module = await ownedModule(userId, moduleId);
  if (module.course.curriculum) throw partOfCourse();
  // Checked and saved under a lock on the course, so two tabs cannot save a loop.
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Course" WHERE id = ${module.courseId} FOR UPDATE`;
    if (after) {
      const modules = await tx.courseModule.findMany({
        where: { courseId: module.courseId },
        select: { id: true, after: true },
      });
      checkAfter(moduleId, [...new Set(after)], modules);
    }
    await tx.courseModule.update({
      where: { id: moduleId },
      data: {
        ...(about !== undefined ? { about } : {}),
        ...(after ? { after: [...new Set(after)] } : {}),
      },
    });
  });
  return courseService.getCourse(userId, module.courseId);
};

// Any kind of item: a lesson or quiz with its text, a problem, a link, a task,
// or the group's checkpoint. A group has at most one lesson, quiz and checkpoint.
const addItem = async (
  userId: string,
  moduleId: string,
  item: FileItem | { type: "checkpoint" },
) => {
  const module = await ownedModule(userId, moduleId);
  if (module.course.curriculum && item.type !== "resource" && item.type !== "practice") {
    throw partOfCourse();
  }
  const single = item.type === "lesson" || item.type === "quiz" || item.type === "checkpoint";
  if (single && module.items.some((i) => i.type === item.type)) {
    throw new AppError(`This group already has a ${item.type}`, 409, "ONE_PER_GROUP");
  }
  const order = (module.items.at(-1)?.order ?? -1) + 1;
  const data =
    item.type === "checkpoint"
      ? { title: `Checkpoint: ${module.title}`, type: "checkpoint", order, data: { about: module.about ?? "" } }
      : toItem(item, order);
  await prisma.item.create({ data: { ...data, moduleId } });
  return courseService.getCourse(userId, module.courseId);
};

// A first draft of a lesson's or quiz's text, written by the AI. Nothing is
// saved: the editor shows it, and the learner reviews it and saves it.
const draftContent = async (userId: string, itemId: string, requestId: string) => {
  const item = await prisma.item.findFirst({
    where: { id: itemId, module: { course: { userId } } },
    include: { module: { include: { course: true } } },
  });
  if (!item) throw notFound("Item");
  if (item.key) throw partOfCourse();
  if (item.type !== "lesson" && item.type !== "quiz") {
    throw new AppError("Only lessons and quizzes have text to write", 400, "NO_CONTENT");
  }
  const failed = new AppError("The draft could not be written. Please try again.", 502, "DRAFT_FAILED");
  const { course } = item.module;
  const response = await aiClient
    .post(
      "/write-lesson",
      {
        topic: (item.title || item.module.title).slice(0, 200),
        groupTitle: item.module.title.slice(0, 200),
        courseTitle: course.name.slice(0, 200),
        level: course.level.slice(0, 100),
        kind: item.type,
      },
      { headers: { "x-request-id": requestId, "x-ai-type": "other" } },
    )
    .catch(() => {
      throw failed;
    });
  const raw = asObject(response.data as Prisma.JsonValue);
  // The model's output passes the same gate as anything the learner saves.
  const checked = contentSchema.safeParse(
    item.type === "lesson"
      ? { type: "lesson", title: item.title, minutes: raw.minutes, intro: raw.intro, blocks: raw.blocks }
      : {
          type: "quiz",
          title: item.title,
          questions: Array.isArray(raw.questions)
            ? raw.questions.map((q) => {
                const one = asObject(q);
                return { ...one, answer: typeof one.answer === "number" ? one.answer + 1 : one.answer };
              })
            : [],
        },
  );
  if (!checked.success) throw failed;
  const draft = checked.data;
  if (draft.type === "lesson") {
    if (!draft.blocks?.length) throw failed;
    return { type: "lesson", title: item.title, minutes: draft.minutes, intro: draft.intro ?? "", blocks: draft.blocks };
  }
  if (draft.type === "quiz") {
    // Numbered from 1, as getContent returns them.
    return {
      type: "quiz",
      title: item.title,
      questions: draft.questions.map((q) => ({ q: q.q, options: q.options, answer: q.answer + 1, why: q.why })),
    };
  }
  throw failed;
};

export default { getContent, draftContent, makeOwn, updateContent, reorderModules, reorderItems, updateGroup, addItem, checkAfter };
