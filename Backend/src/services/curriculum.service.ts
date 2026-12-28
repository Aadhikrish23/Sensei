import type { Prisma } from "../generated/prisma/client.js";
import prisma from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";
import { CURRICULA, findCurriculum, type ModuleSeed } from "../data/curricula/index.js";
import { findProblem } from "../data/problems.js";
import { LESSONS } from "../data/curricula/lessons.js";
import activityService from "./activity.service.js";
import { storedQuestions } from "./courseImport.service.js";

const PASS_MARK = 0.75;

// What the new-course page shows of each: its facts and its groups' names.
const catalog = () =>
  Object.values(CURRICULA).map(({ modules, ...course }) => ({
    ...course,
    outline: modules().map((m) => m.title),
  }));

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

      // A key used once in the whole curriculum (a problem) names one item
      // wherever it sits, so a problem moved to another group moves with its
      // progress. Keys every group repeats ("lesson", "quiz") belong to their group.
      const uses = new Map<string, number>();
      for (const seed of seeds) {
        for (const s of seed.items) uses.set(s.key, (uses.get(s.key) ?? 0) + 1);
      }
      const unique = (key: string) => uses.get(key) === 1;
      const byKey = new Map(
        modules.flatMap((m) =>
          m.items.filter((i) => i.key && unique(i.key)).map((i) => [i.key!, i] as const),
        ),
      );
      const kept = new Set<string>();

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
        const here = module;

        const local = new Map(
          here.items.filter((i) => i.key).map((i) => [i.key!, i] as const),
        );
        const found = (key: string) => (unique(key) ? byKey.get(key) : local.get(key));
        const missing = seed.items.filter((s) => !found(s.key));
        if (missing.length) {
          await tx.item.createMany({
            data: missing.map((s) => ({
              moduleId: here.id,
              key: s.key,
              title: s.title,
              type: s.type,
              resourceUrl: s.resourceUrl ?? null,
              data: toData(s.data),
              // Already in place, so the reorder below has little to do.
              order: seed.items.indexOf(s),
            })),
          });
        }
        for (const s of seed.items) {
          const old = found(s.key);
          if (!old) continue;
          kept.add(old.id);
          await tx.item.update({
            where: { id: old.id },
            // Merged, not replaced: a quiz keeps its score in the same column.
            data: {
              moduleId: here.id,
              title: s.title,
              resourceUrl: s.resourceUrl ?? null,
              data: { ...asObject(old.data), ...s.data },
            },
          });
        }

        // Curriculum items first, in their written order; the learner's own after.
        const all = await tx.item.findMany({
          where: { moduleId: here.id },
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

      // What the curriculum dropped becomes the learner's own, so it can be
      // deleted; their progress on it stays.
      const dropped = modules.flatMap((m) =>
        m.items.filter((i) => i.key && !kept.has(i.id)).map((i) => i.id),
      );
      if (dropped.length) {
        await tx.item.updateMany({ where: { id: { in: dropped } }, data: { key: null } });
      }
      const seedModules = new Set(seeds.map((s) => s.key));
      for (const module of modules) {
        if (module.key && !seedModules.has(module.key)) {
          await tx.courseModule.update({ where: { id: module.id }, data: { key: null } });
          module.key = null;
        }
      }

      // Each group's description and the groups to learn first, by id.
      const idOf = new Map(modules.filter((m) => m.key).map((m) => [m.key!, m.id]));
      for (const seed of seeds) {
        const id = idOf.get(seed.key);
        if (!id) continue;
        await tx.courseModule.update({
          where: { id },
          data: {
            title: seed.title,
            about: seed.about,
            after: (seed.after ?? []).flatMap((k) => idOf.get(k) ?? []),
          },
        });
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

// A problem solved in Sensei's own editor is done in the DSA course too. The
// solve itself is already in the activity log, so nothing is added there.
const markSolved = async (userId: string, problemIds: string[], courseId?: string) => {
  const keys = problemIds.flatMap((id) => {
    const problem = findProblem(id);
    return problem ? [`p:${problem.leetcode}`] : [];
  });
  if (!keys.length) return;
  await prisma.item.updateMany({
    where: {
      key: { in: keys },
      status: { not: "DONE" },
      module: { course: { userId, curriculum: "dsa", id: courseId } },
    },
    data: { status: "DONE", completedAt: new Date() },
  });
};

// One copy of each ready-made course per person: starting it again opens it.
const start = async (userId: string, id: string) => {
  const curriculum = findCurriculum(id);
  if (!curriculum) throw new AppError("Course not found", 404, "NOT_FOUND");

  // The lock makes two simultaneous starts take turns, so the second finds the
  // first one's course instead of making its own.
  const { courseId, isNew } = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`${userId}:${curriculum.id}`}))`;
    const existing = await tx.course.findFirst({
      where: { userId, curriculum: curriculum.id },
      select: { id: true },
    });
    if (existing) return { courseId: existing.id, isNew: false };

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
    return { courseId: created.id, isNew: true };
  });
  await sync(courseId);

  if (isNew && curriculum.id === "dsa") {
    const solved = await prisma.problemState.findMany({
      where: { userId, solvedAt: { not: null } },
      select: { problemId: true },
    });
    await markSolved(userId, solved.map((s) => s.problemId), courseId);
  }
  return { id: courseId };
};

// Quiz answers stay on the server until a quiz is handed in.
// Only the lessons' own keys: "constructor" or "__proto__" are not groups.
const lessonOf = (groupId: string | null) =>
  groupId && Object.hasOwn(LESSONS, groupId) ? LESSONS[groupId] : undefined;

const getLesson = (groupId: string) => {
  const lesson = lessonOf(groupId);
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
      ? (lessonOf(groupOf(item.data))?.quiz ?? storedQuestions(item.data))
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

  // Read and write under a row lock, so two hand-ins at once (a double click)
  // count two attempts and finish the quiz only once.
  const finished = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Item" WHERE id = ${itemId} FOR UPDATE`;
    const now = await tx.item.findUniqueOrThrow({
      where: { id: itemId },
      select: { status: true, data: true },
    });
    const old = (now.data ?? {}) as Prisma.JsonObject;
    const wasDone = now.status === "DONE";
    await tx.item.update({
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
          : !passed && now.status === "NOT_STARTED"
            ? { status: "IN_PROGRESS" }
            : {}),
      },
    });
    // Passing shows the lesson is known, so it is not the next thing to do.
    if (passed) {
      await tx.item.updateMany({
        where: { moduleId: item.moduleId, type: "lesson", status: { not: "DONE" } },
        data: { status: "DONE", completedAt: new Date() },
      });
    }
    return passed && !wasDone;
  });

  if (finished) {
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

export default { catalog, sync, start, markSolved, getLesson, gradeQuiz };
