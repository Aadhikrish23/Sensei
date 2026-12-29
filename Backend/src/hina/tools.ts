// What Hina's brain can do in Sensei. Writes describe themselves first and can
// be taken back.
import prisma from "../lib/prisma.js";
import { runInWorkspace } from "../lib/workspace.js";
import { CURRICULA } from "../data/curricula/index.js";
import activityService from "../services/activity.service.js";
import courseService from "../services/course.service.js";
import curriculumService from "../services/curriculum.service.js";
import { ProblemError, type AuthInfo, type ToolImplementation } from "./contract.js";

type Prepare = (auth: AuthInfo) => Promise<void>;

const nothingToStart = () =>
  new ProblemError(404, "nothing_to_start", "There is no unfinished lesson to start.");

// The first lesson not yet begun, in the newest course or the one asked for.
// Quizzes and checkpoints are taken, not started.
const nextLesson = (userId: string, course?: string) =>
  prisma.item.findFirst({
    where: {
      status: "NOT_STARTED",
      type: { notIn: ["quiz", "checkpoint"] },
      module: {
        course: {
          userId,
          ...(course && { name: { contains: course, mode: "insensitive" } }),
        },
      },
    },
    orderBy: [
      { module: { course: { createdAt: "desc" } } },
      { module: { order: "asc" } },
      { order: "asc" },
    ],
    select: {
      id: true,
      title: true,
      module: { select: { course: { select: { id: true, name: true } } } },
    },
  });

const setStatus = (userId: string, id: string, from: "NOT_STARTED" | "IN_PROGRESS") =>
  prisma.item.updateMany({
    where: { id, status: from, module: { course: { userId } } },
    data: { status: from === "NOT_STARTED" ? "IN_PROGRESS" : "NOT_STARTED" },
  });

const courseOf = (userId: string, curriculum: string) =>
  prisma.course.findFirst({ where: { userId, curriculum }, select: { id: true } });

export function moduleTools(prepare: Prepare): Record<string, ToolImplementation> {
  // Every call happens for one person, in their workspace.
  const as = async <T>(auth: AuthInfo, work: () => Promise<T>) => {
    await prepare(auth);
    return runInWorkspace(auth.workspaceId, work);
  };

  return {
    "sensei.list_courses": {
      effect: "read",
      run: ({ auth }) =>
        as(auth, async () => {
          const courses = await courseService.listCourses(auth.userId);
          return {
            data: {
              courses: courses.map(({ id, name, progress, nextItem }) => ({
                id,
                name,
                progress,
                next: nextItem?.title ?? null,
              })),
            },
          };
        }),
    },

    "sensei.recent_activity": {
      effect: "read",
      run: ({ auth }) =>
        as(auth, async () => {
          const entries = await activityService.listActivity(auth.userId, 10);
          return {
            data: {
              items: entries.map(({ type, detail, createdAt }) => {
                const { title, courseName, roleCategory } = (detail ?? {}) as Record<string, unknown>;
                return {
                  title: String(title ?? courseName ?? roleCategory ?? type),
                  kind: type,
                  time: createdAt.toISOString(),
                };
              }),
            },
          };
        }),
    },

    "sensei.suggest_next": {
      effect: "read",
      run: ({ auth }) =>
        as(auth, async () => {
          const courses = await courseService.listCourses(auth.userId);
          return {
            data: {
              suggestions: courses
                .flatMap(({ name, nextItem }) =>
                  nextItem ? [{ title: nextItem.title, reason: `Next in ${name}` }] : [],
                )
                .slice(0, 5),
            },
          };
        }),
    },

    "sensei.add_course": {
      effect: "write",
      propose: ({ auth, input }) =>
        as(auth, async () => {
          const { curriculum } = input as { curriculum: string };
          const found = CURRICULA[curriculum];
          if (!found) throw new ProblemError(404, "not_found", "There is no such course.");
          return {
            description: (await courseOf(auth.userId, curriculum))
              ? `You already have "${found.name}", so nothing will change.`
              : `Add the ready-made course "${found.name}" to your courses.`,
          };
        }),
      confirm: ({ auth, input }) =>
        as(auth, async () => {
          const { curriculum } = input as { curriculum: string };
          const had = await courseOf(auth.userId, curriculum);
          const { id } = await curriculumService.start(auth.userId, curriculum);
          return {
            result: { courseId: id, path: `/courses/${id}` },
            // Only a course this call added may be taken away again.
            ...(!had && { undoToken: id }),
          };
        }),
      undo: ({ auth, undoToken }) =>
        as(auth, async () => {
          await prisma.course.deleteMany({
            where: { id: undoToken, userId: auth.userId },
          });
        }),
    },

    "sensei.start_lesson": {
      effect: "write",
      propose: ({ auth, input }) =>
        as(auth, async () => {
          const item = await nextLesson(auth.userId, (input as { course?: string }).course);
          if (!item) throw nothingToStart();
          return {
            description: `Start "${item.title}" in ${item.module.course.name}.`,
            prepared: { itemId: item.id, courseId: item.module.course.id },
          };
        }),
      confirm: ({ auth, prepared }) =>
        as(auth, async () => {
          const { itemId, courseId } = prepared as { itemId: string; courseId: string };
          const { count } = await setStatus(auth.userId, itemId, "NOT_STARTED");
          if (!count) throw nothingToStart();
          return { result: { itemId, path: `/courses/${courseId}` }, undoToken: itemId };
        }),
      undo: ({ auth, undoToken }) =>
        as(auth, async () => {
          await setStatus(auth.userId, undoToken, "IN_PROGRESS");
        }),
    },
  };
}
