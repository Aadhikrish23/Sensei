import type { Prisma } from "@prisma/client";
import prisma from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";
import { CURRICULA, findCurriculum, type ModuleSeed } from "../data/curricula/index.js";
import { LESSONS } from "../data/curricula/dsa/lessons.js";
import activityService from "./activity.service.js";
import { storedQuestions } from "./courseImport.service.js";

const PASS_MARK = 0.75;

const catalog = () =>
  Object.values(CURRICULA).map(({ modules: _modules, ...course }) => course);

const toData = (data: ModuleSeed["items"][number]["data"]) =>
  data ?? undefined;

const asObject = (value: Prisma.JsonValue | null | undefined): Prisma.InputJsonObject =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Prisma.InputJsonObject)
    : {};

// Brings a started course up to date with its curriculum. It adds what is
// missing and refreshes titles, links and notes; it never touches progress.
const sync = async (courseId: string) => {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { curriculum: true, curriculumVersion: true },
  });
  const curriculum = findCurriculum(course?.curriculum);
  if (!course || !curriculum || course.curriculumVersion >= curriculum.version) {
    return;
  }
  const seeds = curriculum.modules();

  await prisma.$transaction(
    async (tx) => {
      // Lock the course so two syncs cannot both add the same items.
      await tx.$queryRaw`SELECT id FROM "Course" WHERE id = ${courseId} FOR UPDATE`;
      const fresh = await tx.course.findUnique({
        where: { id: courseId },
        select: { curriculumVersion: true },
      });
      if (!fresh || fresh.curriculumVersion >= curriculum.version) return;

      const modules = await tx.courseModule.findMany({
        where: { courseId },
        include: { items: true },
        orderBy: { order: "asc" },
      });

      for (const [index, seed] of seeds.entries()) {
        let module = modules.find((m) => m.key === seed.key);
        if (!module) {
          module = {
            ...(await tx.courseModule.create({
              data: { courseId, key: seed.key, title: seed.title, order: index },
            })),
            items: [],
          };
          modules.push(module);
        }

        const items = new Map(module.items.map((i) => [i.key, i]));
        const missing = seed.items.filter((s) => !items.has(s.key));
        if (missing.length) {
          await tx.item.createMany({
            data: missing.map((s) => ({
              moduleId: module.id,
              key: s.key,
              title: s.title,
              type: s.type,
              resourceUrl: s.resourceUrl ?? null,
              data: toData(s.data),
              order: 0,
            })),
          });
        }
        for (const s of seed.items) {
          const old = items.get(s.key);
          if (!old) continue;
          await tx.item.update({
            where: { id: old.id },
            // Merged, not replaced: a quiz keeps its score in the same column.
            data: {
              title: s.title,
              resourceUrl: s.resourceUrl ?? null,
              data: { ...asObject(old.data), ...s.data },
            },
          });
        }

        // Curriculum items first, in their written order; the learner's own after.
        const all = await tx.item.findMany({
          where: { moduleId: module.id },
          orderBy: { order: "asc" },
        });
        const position = new Map(seed.items.map((s, i) => [s.key, i]));
        const inOrder = [
          ...seed.items.flatMap((s) => all.filter((i) => i.key === s.key)),
          ...all.filter((i) => !i.key || !position.has(i.key)),
        ];
        for (const [order, item] of inOrder.entries()) {
          if (item.order !== order) {
            await tx.item.update({ where: { id: item.id }, data: { order } });
          }
        }
      }

      const modulesInOrder = [
        ...seeds.flatMap((s) => modules.filter((m) => m.key === s.key)),
        ...modules.filter((m) => !m.key || !seeds.some((s) => s.key === m.key)),
      ];
      for (const [order, module] of modulesInOrder.entries()) {
        await tx.courseModule.update({ where: { id: module.id }, data: { order } });
      }

      await tx.course.update({
        where: { id: courseId },
        data: { curriculumVersion: curriculum.version },
      });
    },
    { timeout: 60000, maxWait: 10000 },
  );
};

// One copy of each ready-made course per person: starting it again opens it.
const start = async (userId: string, id: string) => {
  const curriculum = findCurriculum(id);
  if (!curriculum) throw new AppError("Course not found", 404, "NOT_FOUND");

  // The lock makes two simultaneous starts take turns, so the second finds the
  // first one's course instead of making its own.
  const courseId = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`${userId}:${curriculum.id}`}))`;
    const existing = await tx.course.findFirst({
      where: { userId, curriculum: curriculum.id },
      select: { id: true },
    });
    if (existing) return existing.id;

    const created = await tx.course.create({
      data: {
        userId,
        name: curriculum.name,
        track: "TECH",
        goal: curriculum.goal,
        level: curriculum.level,
        curriculum: curriculum.id,
      },
      select: { id: true },
    });
    return created.id;
  });
  await sync(courseId);
  return { id: courseId };
};

// Quiz answers stay on the server until a quiz is handed in.
const getLesson = (groupId: string) => {
  const lesson = LESSONS[groupId];
  if (!lesson) throw new AppError("Lesson not found", 404, "NOT_FOUND");
  const { quiz, ...rest } = lesson;
  return { ...rest, quiz: quiz.map(({ q, options }) => ({ q, options })) };
};

const groupOf = (data: Prisma.JsonValue) =>
  data && typeof data === "object" && !Array.isArray(data) && typeof data.group === "string"
    ? data.group
    : null;

const gradeQuiz = async (userId: string, itemId: string, answers: number[]) => {
  const item = await prisma.item.findFirst({
    where: { id: itemId, module: { course: { userId } } },
    include: { module: { include: { course: true } } },
  });
  if (!item) throw new AppError("Item not found", 404, "NOT_FOUND");

  // A ready-made quiz ships with Sensei; an imported one is kept on the item.
  const quiz =
    item.type === "quiz"
      ? (LESSONS[groupOf(item.data) ?? ""]?.quiz ?? storedQuestions(item.data))
      : null;
  if (!quiz?.length) throw new AppError("This item is not a quiz", 400, "NOT_A_QUIZ");
  if (
    answers.length !== quiz.length ||
    answers.some((a, i) => a >= quiz[i].options.length)
  ) {
    throw new AppError("Answer every question", 400, "BAD_ANSWERS");
  }

  const results = quiz.map((question, i) => ({
    correct: answers[i] === question.answer,
    answer: question.answer,
    why: question.why,
  }));
  const score = results.filter((r) => r.correct).length;
  const total = results.length;
  const passed = score / total >= PASS_MARK;
  const wasDone = item.status === "DONE";

  const old = (item.data ?? {}) as Prisma.JsonObject;
  await prisma.item.update({
    where: { id: itemId },
    data: {
      data: {
        ...old,
        score: Math.max(score, typeof old.score === "number" ? old.score : 0),
        total,
        attempts: (typeof old.attempts === "number" ? old.attempts : 0) + 1,
      },
      ...(passed && !wasDone
        ? { status: "DONE", completedAt: new Date() }
        : !passed && item.status === "NOT_STARTED"
          ? { status: "IN_PROGRESS" }
          : {}),
    },
  });

  if (passed && !wasDone) {
    await activityService.recordActivity(
      userId,
      "ITEM_COMPLETED",
      itemId,
      { title: item.title, courseName: item.module.course.name },
      item.module.courseId,
    );
  }

  return { score, total, passed, results };
};

export default { catalog, sync, start, getLesson, gradeQuiz };
