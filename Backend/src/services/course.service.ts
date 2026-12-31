import type { ItemStatus, Prisma } from "../generated/prisma/client.js";
import prisma from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";
import activityService from "./activity.service.js";
import backlogService from "./backlog.service.js";
import { isLinkAlive } from "./linkCheck.service.js";
import curriculumService from "./curriculum.service.js";
import roadmapService from "./roadmap.service.js";
import { publicData, storedQuestions } from "./courseImport.service.js";
import { findLanguage } from "../data/languages.js";

// Someone else's record looks exactly like a missing one.
export const notFound = (what: string) =>
  new AppError(`${what} not found`, 404, "NOT_FOUND");

const ordered = { orderBy: { order: "asc" } } as const;

// Item types whose content was written, not drafted by the AI.
const WRITTEN = ["lesson", "quiz", "checkpoint"];

const withContent = {
  modules: { ...ordered, include: { items: ordered } },
} satisfies Prisma.CourseInclude;

type CourseWithContent = Prisma.CourseGetPayload<{
  include: typeof withContent;
}>;

const withProgress = ({ placement: _answers, ...full }: CourseWithContent) => {
  // Lesson bodies and quiz answers are served one group at a time.
  const course = {
    ...full,
    modules: full.modules.map((m) => ({
      ...m,
      items: m.items.map((i) => ({ ...i, data: publicData(i.data) })),
    })),
  };
  const items = course.modules.flatMap((m) => m.items);
  // Finish what is started before suggesting something new. A checkpoint is a
  // mock to take, never ticked, so it is never the next item.
  const open = items.filter((i) => i.type !== "checkpoint");
  const next =
    open.find((i) => i.status === "IN_PROGRESS") ??
    open.find((i) => i.status === "NOT_STARTED");
  // A ready-made course counts its problems ("23 of 250"). Others count the
  // work to get through (problems, resources, practice) when they have any,
  // as the group pages do; a checkpoint is a mock to take, never an item to tick.
  const work = items.filter(
    (i) => i.type === "problem" || i.type === "learn" || i.type === "practice",
  );
  // A group with nothing to work through counts its lesson and quiz instead.
  const counted = course.curriculum
    ? items.filter((i) => i.type === "problem")
    : course.modules.flatMap((m) => {
        const own = m.items.filter((i) => work.includes(i));
        return own.length ? own : m.items.filter((i) => i.type !== "checkpoint");
      });

  return {
    ...course,
    progress: {
      done: counted.filter((i) => i.status === "DONE").length,
      total: counted.length,
    },
    nextItem: next ? { id: next.id, title: next.title } : null,
  };
};

const getCourse = async (userId: string, courseId: string) => {
  const find = () =>
    prisma.course.findFirst({
      where: { id: courseId, userId },
      include: withContent,
    });
  let course = await find();
  if (!course) throw notFound("Course");

  // A ready-made course gains whatever its curriculum has added since.
  if (course.curriculum) {
    await curriculumService.sync(courseId);
    course = (await find()) ?? course;
  }
  return withProgress(course);
};

// Ready-made courses are fixed: their roadmap is not drafted or redrawn.
const notDrafted = () =>
  new AppError(
    "This course is ready-made, so it has no roadmap to draft",
    409,
    "READY_MADE",
  );

export const partOfCourse = () =>
  new AppError(
    "This is part of the ready-made course. Mark it done instead.",
    409,
    "READY_MADE",
  );

const listCourses = async (userId: string) => {
  // Before counting, so the totals include what a curriculum has added since.
  const ready = await prisma.course.findMany({
    where: { userId, curriculum: { not: null } },
    select: { id: true },
  });
  for (const { id } of ready) await curriculumService.sync(id);

  const courses = await prisma.course.findMany({
    where: { userId },
    include: withContent,
    orderBy: { createdAt: "desc" },
  });
  return courses.map((course) => {
    const { modules, ...summary } = withProgress(course);
    return summary;
  });
};

const createCourse = (
  userId: string,
  data: Pick<
    Prisma.CourseCreateInput,
    "name" | "track" | "goal" | "level" | "language"
  >,
) =>
  prisma.course.create({
    data: { ...data, userId },
    omit: { placement: true },
  });

const updateCourse = async (
  userId: string,
  courseId: string,
  data: Prisma.CourseUpdateInput,
) => {
  await getCourse(userId, courseId);
  await prisma.course.update({ where: { id: courseId }, data });
  return getCourse(userId, courseId);
};

const deleteCourse = async (userId: string, courseId: string) => {
  await getCourse(userId, courseId);
  await prisma.course.delete({ where: { id: courseId } });
};

const toItems = (items: { title: string; type: string; resourceUrl: string | null }[], from = 0) =>
  items.map((item, index) => ({ ...item, order: from + index }));

// A roadmap is generated once and stored; reopening never calls the AI.
const generateRoadmap = async (
  userId: string,
  courseId: string,
  requestId: string,
) => {
  const course = await getCourse(userId, courseId);
  const exists = new AppError(
    "This course already has a roadmap",
    409,
    "ROADMAP_EXISTS",
  );
  if (course.curriculum) throw notDrafted();
  if (course.modules.length) throw exists;

  const { name, track, goal, level } = course;
  const { modules } = await roadmapService.generateRoadmap(
    { name, track, goal, level, notes: findLanguage(course.language)?.guidance },
    requestId,
  );

  await prisma.$transaction(async (tx) => {
    // Lock the course so two generations cannot both be saved.
    await tx.$queryRaw`SELECT id FROM "Course" WHERE id = ${courseId} FOR UPDATE`;
    if (await tx.courseModule.count({ where: { courseId } })) throw exists;

    for (const [order, module] of modules.entries()) {
      await tx.courseModule.create({
        data: {
          courseId,
          title: module.title,
          order,
          items: { create: toItems(module.items) },
        },
      });
    }
  });

  return getCourse(userId, courseId);
};

const ownedModule = async (userId: string, moduleId: string) => {
  const module = await prisma.courseModule.findFirst({
    where: { id: moduleId, course: { userId } },
    include: { items: ordered, course: true },
  });
  if (!module) throw notFound("Module");
  return module;
};

const ownedItem = async (userId: string, itemId: string) => {
  const item = await prisma.item.findFirst({
    where: { id: itemId, module: { course: { userId } } },
    include: { module: { include: { course: true } } },
  });
  if (!item) throw notFound("Item");
  return item;
};

// Replaces only the untouched items, so progress is never lost.
const regenerateModule = async (
  userId: string,
  moduleId: string,
  requestId: string,
) => {
  const module = await ownedModule(userId, moduleId);
  const { course } = module;
  if (course.curriculum) throw notDrafted();
  // Only drafted links and tasks are redrawn. An imported lesson, quiz or
  // checkpoint cannot be drafted again, so it stays even when untouched.
  const redrawn: Prisma.ItemWhereInput = { status: "NOT_STARTED", type: { notIn: WRITTEN } };
  const kept = module.items.filter(
    (i) => i.status !== "NOT_STARTED" || WRITTEN.includes(i.type),
  );
  const others = await prisma.courseModule.findMany({
    where: { courseId: course.id, id: { not: moduleId } },
    select: { title: true },
  });

  const { items } = await roadmapService.generateModule(
    {
      name: course.name,
      track: course.track,
      goal: course.goal,
      level: course.level,
      notes: findLanguage(course.language)?.guidance,
      moduleTitle: module.title,
      otherModules: others.map((m) => m.title),
      keptItems: kept.map((i) => i.title),
    },
    requestId,
  );

  await prisma.$transaction(async (tx) => {
    await tx.item.deleteMany({ where: { moduleId, ...redrawn } });
    // Read again: an item may have been started while the AI was working.
    const remaining = await tx.item.findMany({
      where: { moduleId },
      ...ordered,
    });
    for (const [order, item] of remaining.entries()) {
      await tx.item.update({ where: { id: item.id }, data: { order } });
    }
    await tx.item.createMany({
      data: toItems(items, remaining.length).map((i) => ({ ...i, moduleId })),
    });
  });

  return getCourse(userId, course.id);
};

const addModule = async (userId: string, courseId: string, title: string) => {
  const course = await getCourse(userId, courseId);
  const order = (course.modules.at(-1)?.order ?? -1) + 1;
  await prisma.courseModule.create({ data: { courseId, title, order } });
  return getCourse(userId, courseId);
};

// Swaps an entry with its neighbour and renumbers the list.
const reordered = <T extends { id: string }>(
  list: T[],
  id: string,
  move: "up" | "down",
) => {
  const from = list.findIndex((x) => x.id === id);
  const to = from + (move === "up" ? -1 : 1);
  const next = [...list];
  if (to >= 0 && to < next.length) {
    [next[from], next[to]] = [next[to], next[from]];
  }
  return next;
};

const updateModule = async (
  userId: string,
  moduleId: string,
  { title, move }: { title?: string; move?: "up" | "down" },
) => {
  const module = await ownedModule(userId, moduleId);
  const { courseId } = module;
  // The curriculum sets these; the next sync would undo the change.
  if (module.key) throw partOfCourse();

  if (title) {
    await prisma.courseModule.update({
      where: { id: moduleId },
      data: { title },
    });
  }

  if (move) {
    const all = await prisma.courseModule.findMany({
      where: { courseId },
      ...ordered,
    });
    await prisma.$transaction(
      reordered(all, moduleId, move).map((m, order) =>
        prisma.courseModule.update({ where: { id: m.id }, data: { order } }),
      ),
    );
  }

  return getCourse(userId, courseId);
};

const deleteModule = async (userId: string, moduleId: string) => {
  const { courseId, key } = await ownedModule(userId, moduleId);
  if (key) throw partOfCourse();
  await prisma.$transaction([
    prisma.courseModule.delete({ where: { id: moduleId } }),
    // No group still waits for the one that is gone.
    prisma.$executeRaw`UPDATE "CourseModule" SET "after" = array_remove("after", ${moduleId}) WHERE "courseId" = ${courseId}`,
  ]);
  return getCourse(userId, courseId);
};

const addItem = async (
  userId: string,
  moduleId: string,
  data: { title: string; type: string; resourceUrl?: string | null },
) => {
  const module = await ownedModule(userId, moduleId);
  const order = (module.items.at(-1)?.order ?? -1) + 1;
  await prisma.item.create({ data: { ...data, moduleId, order } });
  return getCourse(userId, module.courseId);
};

const updateItem = async (
  userId: string,
  itemId: string,
  {
    move,
    status,
    title,
    resourceUrl,
  }: {
    title?: string;
    resourceUrl?: string | null;
    status?: ItemStatus;
    move?: "up" | "down";
  },
) => {
  const item = await ownedItem(userId, itemId);
  const { course } = item.module;
  // Title, link and place come from the curriculum; only progress is the learner's.
  if (item.key && (title !== undefined || resourceUrl !== undefined || move)) {
    throw partOfCourse();
  }
  if (status && item.type === "quiz" && (item.key || storedQuestions(item.data))) {
    throw new AppError("Pass the quiz to finish it", 409, "QUIZ_GRADED");
  }

  await prisma.item.update({
    where: { id: itemId },
    data: {
      title,
      resourceUrl,
      // An edited link has not been checked.
      ...(resourceUrl !== undefined && resourceUrl !== item.resourceUrl
        ? { linkOk: null }
        : {}),
      ...(status && status !== item.status
        ? { status, completedAt: status === "DONE" ? new Date() : null }
        : {}),
    },
  });

  if (status === "DONE" && item.status !== "DONE") {
    await activityService.recordActivity(
      userId,
      "ITEM_COMPLETED",
      itemId,
      { title: title ?? item.title, courseName: course.name },
      course.id,
    );
  }

  if (move) {
    const siblings = await prisma.item.findMany({
      where: { moduleId: item.moduleId },
      ...ordered,
    });
    await prisma.$transaction(
      reordered(siblings, itemId, move).map((i, order) =>
        prisma.item.update({ where: { id: i.id }, data: { order } }),
      ),
    );
  }

  return getCourse(userId, course.id);
};

const deleteItem = async (userId: string, itemId: string) => {
  const item = await ownedItem(userId, itemId);
  if (item.key) throw partOfCourse();
  await prisma.item.delete({ where: { id: itemId } });
  return getCourse(userId, item.module.courseId);
};

const checkItemLink = async (userId: string, itemId: string) => {
  const item = await ownedItem(userId, itemId);
  if (!item.resourceUrl) {
    throw new AppError("This item has no link", 400, "NO_LINK");
  }
  await prisma.item.update({
    where: { id: itemId },
    data: { linkOk: await isLinkAlive(item.resourceUrl) },
  });
  return getCourse(userId, item.module.courseId);
};

const flagItem = async (userId: string, itemId: string) => {
  const item = await ownedItem(userId, itemId);
  await backlogService.add(userId, {
    source: "COURSE",
    courseId: item.module.courseId,
    topic: item.module.title,
    question: item.title,
    sourceRef: `item:${item.id}`,
  });
};

export default {
  getCourse,
  listCourses,
  createCourse,
  updateCourse,
  deleteCourse,
  generateRoadmap,
  regenerateModule,
  addModule,
  updateModule,
  deleteModule,
  addItem,
  updateItem,
  deleteItem,
  checkItemLink,
  flagItem,
};
