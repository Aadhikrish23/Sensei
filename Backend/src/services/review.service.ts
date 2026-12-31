import prisma from "../lib/prisma.js";
import { findProblem } from "../data/problems.js";
import courseService from "./course.service.js";
import { CURRICULA } from "../data/curricula/index.js";
import activityService from "./activity.service.js";
import languageService from "./language.service.js";
import studyTimeService from "./studyTime.service.js";
import revisionService from "./revision.service.js";

const DAY_MS = 24 * 60 * 60 * 1000;
// A topic is weak when mock answers average below this, or misses pile up.
const WEAK_SCORE = 6;
const WEAK_BACKLOG = 2;

type Detail = {
  roleCategory?: string;
  title?: string;
  courseName?: string;
  problemId?: string;
  score?: number;
  durationSeconds?: number;
};

// Calendar days are the user's own, not the server's.
const dayKeyFor = (timeZone: string) => {
  let format: Intl.DateTimeFormat;
  try {
    format = new Intl.DateTimeFormat("en-CA", { timeZone });
  } catch {
    format = new Intl.DateTimeFormat("en-CA", { timeZone: "UTC" });
  }
  return (date: Date) => format.format(date);
};

// Consecutive active days up to today; yesterday still counts as unbroken.
export const streakFrom = (active: Set<string>, today: string) => {
  const previous = (day: string) =>
    new Date(Date.parse(`${day}T00:00:00Z`) - DAY_MS).toISOString().slice(0, 10);

  let day = active.has(today) ? today : previous(today);
  let streak = 0;
  while (active.has(day)) {
    streak++;
    day = previous(day);
  }
  return streak;
};

const topicStrength = async (userId: string) => {
  const sessions = await prisma.interviewSession.findMany({
    where: { userId },
    select: { id: true },
  });
  const [evaluations, backlog] = await Promise.all([
    prisma.interviewEvaluation.findMany({
      where: { sessionId: { in: sessions.map((s) => s.id) } },
    }),
    prisma.backlogEntry.findMany({
      where: { userId },
      select: { topic: true, status: true },
    }),
  ]);

  const topics = new Map<string, { scores: number[]; open: number; cleared: number }>();
  const entry = (topic: string) => {
    let value = topics.get(topic);
    if (!value) topics.set(topic, (value = { scores: [], open: 0, cleared: 0 }));
    return value;
  };

  for (const e of evaluations) {
    const score = (e.technical + e.depth + e.relevance) / 3;
    for (const tag of e.skillTags) entry(tag).scores.push(score);
  }
  for (const b of backlog) {
    if (b.status === "OPEN") entry(b.topic).open++;
    else entry(b.topic).cleared++;
  }

  return [...topics]
    .map(([topic, { scores, open, cleared }]) => {
      const average = scores.length
        ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
        : null;
      return {
        topic,
        average,
        answers: scores.length,
        open,
        cleared,
        weak: (average !== null && average < WEAK_SCORE) || open >= WEAK_BACKLOG,
      };
    })
    .sort(
      (a, b) =>
        Number(b.weak) - Number(a.weak) ||
        (a.average ?? 10) - (b.average ?? 10) ||
        b.open - a.open,
    );
};

// Which rule put a step on the plan, so a client can say why in its own words.
type Reason =
  | "cards_due"
  | "revisit_due"
  | "practice_missed"
  | "mock_low_score"
  | "revise_due"
  | "course_next"
  | "weak_topic";

type Step = {
  kind: "revisit" | "revise" | "backlog" | "course" | "mock" | "cards";
  // The course item to mark as revised.
  itemId?: string;
  reason: Reason;
  text: string;
  to: string;
};

// Problems whose last attempt solved them and whose revisit is still ahead.
const waitingForRevisit = async (userId: string) => {
  const states = await prisma.problemState.findMany({
    where: { userId, solvedAt: { not: null }, revisitAt: { gt: new Date() } },
    select: { problemId: true },
  });
  const last = await prisma.attempt.findMany({
    where: { userId, problemId: { in: states.map((s) => s.problemId) } },
    orderBy: { createdAt: "desc" },
    distinct: ["problemId"],
    select: { problemId: true, testsPassed: true, testsTotal: true },
  });
  return new Set(
    last.filter((a) => a.testsPassed === a.testsTotal).map((a) => a.problemId),
  );
};

// A short list drawn from what is due, missed, unfinished and weak.
const todaysPlan = async (
  userId: string,
  topics: Awaited<ReturnType<typeof topicStrength>>,
): Promise<Step[]> => {
  const [due, open, unsolved, courses] = await Promise.all([
    prisma.problemState.findMany({
      where: { userId, revisitAt: { lte: new Date() } },
      orderBy: { revisitAt: "asc" },
      take: 2,
    }),
    prisma.backlogEntry.findMany({
      where: { userId, status: "OPEN", source: "MOCK" },
      orderBy: { createdAt: "asc" },
      take: 2,
    }),
    prisma.backlogEntry.findMany({
      where: { userId, status: "OPEN", source: "PRACTICE" },
      orderBy: { createdAt: "asc" },
    }),
    prisma.course.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      include: {
        modules: {
          orderBy: { order: "asc" },
          include: { items: { orderBy: { order: "asc" } } },
        },
      },
    }),
  ]);

  const steps: Step[] = [];

  const { due: dueCards } = await languageService.progress(userId);
  for (const { courseId, cards } of dueCards.slice(0, 2)) {
    const course = courses.find((c) => c.id === courseId);
    if (course) {
      steps.push({ kind: "cards", reason: "cards_due", text: `${course.name}: review ${cards} flashcards`, to: `/courses/${courseId}` });
    }
  }

  for (const state of due) {
    const problem = findProblem(state.problemId);
    if (problem) {
      steps.push({ kind: "revisit", reason: "revisit_due", text: `Solve again: ${problem.title}`, to: `/coding/${problem.id}` });
    }
  }
  // Failed or hinted problems that are not already listed as due. One solved
  // with help waits for its revisit, as the result said.
  const waiting = await waitingForRevisit(userId);
  let missed = 0;
  for (const entry of unsolved) {
    if (missed === 2) break;
    if (entry.sourceRef?.startsWith("react:")) {
      steps.push({ kind: "revisit", reason: "practice_missed", text: `Try again: ${entry.question}`, to: `/frontend/${entry.sourceRef.slice(6)}` });
      missed++;
      continue;
    }
    const id = entry.sourceRef?.replace("problem:", "") ?? "";
    if (findProblem(id) && !waiting.has(id) && !steps.some((s) => s.to === `/coding/${id}`)) {
      missed++;
      steps.push({ kind: "revisit", reason: "practice_missed", text: `Try again: ${entry.question}`, to: `/coding/${id}` });
    }
  }
  for (const entry of open) {
    steps.push({ kind: "backlog", reason: "mock_low_score", text: `Answer again: ${entry.question}`, to: "/backlog" });
  }

  for (const { id, title, course } of await revisionService.due(userId, 3)) {
    steps.push({ kind: "revise", reason: "revise_due", text: `Revise: ${title} (${course.name})`, to: `/courses/${course.id}`, itemId: id });
  }

  let items = 0;
  for (const course of courses) {
    // A checkpoint is a mock to take, never ticked, so it is never the next item.
    const all = course.modules
      .flatMap((m) => m.items)
      .filter((i) => i.type !== "checkpoint");
    const next =
      all.find((i) => i.status === "IN_PROGRESS") ??
      all.find((i) => i.status === "NOT_STARTED");
    if (next && items < 2) {
      steps.push({ kind: "course", reason: "course_next", text: `${course.name}: ${next.title}`, to: `/courses/${course.id}` });
      items++;
    }
  }

  const weakest = topics.find((t) => t.weak);
  if (weakest) {
    steps.push({ kind: "mock", reason: "weak_topic", text: `Practise ${weakest.topic}`, to: "/mocks" });
  }

  return steps;
};

// The order the ready-made courses are meant for: one language, then DSA.
const PATH = [
  { step: "language" as const, choices: ["python", "javascript"] },
  { step: "dsa" as const, choices: ["dsa"] },
];

// How far along the way to an interview someone is. Null for a person who only
// learns languages here.
const jobPath = async (userId: string) => {
  const weekAgo = new Date(Date.now() - 7 * DAY_MS);
  const [courses, codingWeek, mocksWeek] = await Promise.all([
    courseService.listCourses(userId),
    prisma.attempt.count({
      where: { userId, mode: "INTERVIEW", createdAt: { gte: weekAgo } },
    }),
    prisma.activityLog.count({
      where: { userId, type: "MOCK_COMPLETED", createdAt: { gte: weekAgo } },
    }),
  ]);
  if (courses.length && courses.every((c) => c.track === "LANGUAGE")) return null;

  const steps = PATH.map(({ step, choices }) => {
    // Someone's own edited copy no longer names its curriculum, only its title.
    const [furthest] = courses
      .filter(
        (c) =>
          c.track === "TECH" &&
          choices.some((id) => c.curriculum === id || c.name === CURRICULA[id]?.name),
      )
      .sort(
        (a, b) =>
          b.progress.done / (b.progress.total || 1) -
          a.progress.done / (a.progress.total || 1),
      );
    const { done, total } = furthest?.progress ?? { done: 0, total: 0 };
    return {
      step,
      course: furthest ? { id: furthest.id, name: furthest.name } : null,
      done,
      total,
      finished: total > 0 && done === total,
    };
  });
  return { steps, codingWeek, mocksWeek };
};

const overview = async (userId: string, timeZone: string) => {
  const dayKey = dayKeyFor(timeZone);
  const now = new Date();
  const today = dayKey(now);

  const [activity, topics, studied] = await Promise.all([
    prisma.activityLog.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { course: { select: { id: true, name: true } } },
    }),
    topicStrength(userId),
    // A day more than the week, to cover any time zone.
    studyTimeService.since(userId, new Date(now.getTime() - 8 * DAY_MS)),
  ]);

  const days = Array.from({ length: 7 }, (_, i) =>
    dayKey(new Date(now.getTime() - (6 - i) * DAY_MS)),
  );
  const week = activity.filter((a) => days.includes(dayKey(a.createdAt)));
  const count = (type: string) => week.filter((a) => a.type === type).length;

  // Timed mocks and coding, plus time spent using a course page.
  const timeByGroup = new Map<string, number>();
  for (const a of week) {
    const seconds = (a.detail as Detail | null)?.durationSeconds ?? 0;
    if (!seconds) continue;
    const group =
      a.course?.name ?? (a.type === "PROBLEM_SOLVED" ? "Coding" : "Mock interviews");
    timeByGroup.set(group, (timeByGroup.get(group) ?? 0) + seconds);
  }

  for (const { slot, seconds, course } of studied) {
    if (!days.includes(dayKey(slot))) continue;
    timeByGroup.set(course.name, (timeByGroup.get(course.name) ?? 0) + seconds);
  }

  // Everything done today, grouped by course.
  const groups = new Map<string, typeof doneToday>();
  const doneToday = await activityService.withPlace(
    userId,
    activity.filter((x) => dayKey(x.createdAt) === today),
  );
  for (const a of doneToday) {
    const name =
      a.course?.name ??
      (a.type === "PROBLEM_SOLVED" ? "Coding" : a.type === "MOCK_COMPLETED" ? "Mock interviews" : "Other");
    groups.set(name, [...(groups.get(name) ?? []), a]);
  }

  return {
    total: activity.length,
    streak: streakFrom(new Set(activity.map((a) => dayKey(a.createdAt))), today),
    today: [...groups].map(([name, entries]) => ({
      name,
      entries: entries.map(({ id, type, referenceId, detail, createdAt, place }) => ({
        id,
        type,
        referenceId,
        detail,
        createdAt,
        place,
      })),
    })),
    week: {
      days: days.map((day) => ({
        day,
        actions: week.filter((a) => dayKey(a.createdAt) === day).length,
      })),
      itemsCompleted: count("ITEM_COMPLETED"),
      problemsSolved: count("PROBLEM_SOLVED"),
      mocksTaken: count("MOCK_COMPLETED"),
      mockScores: week
        // An interview recorded after the fact may have no score.
        .filter((a) => a.type === "MOCK_COMPLETED" && (a.detail as Detail).score !== undefined)
        .reverse()
        .map((a) => ({
          day: dayKey(a.createdAt),
          title: (a.detail as Detail).roleCategory ?? "Mock",
          score: (a.detail as Detail).score ?? 0,
        })),
      minutes: [...timeByGroup].map(([name, seconds]) => ({
        name,
        minutes: Math.max(1, Math.round(seconds / 60)),
      })),
    },
    topics,
    language: {
      ...(await languageService.progress(userId).then(({ wordsKnown, kanjiKnown }) => ({ wordsKnown, kanjiKnown }))),
      quizScores: week
        .filter((a) => a.type === "QUIZ_COMPLETED")
        .reverse()
        .map((a) => ({
          day: dayKey(a.createdAt),
          title: (a.detail as Detail).title ?? "Quiz",
          score: (a.detail as Detail).score ?? 0,
        })),
    },
    plan: await todaysPlan(userId, topics),
    path: await jobPath(userId),
  };
};

export default { overview };
