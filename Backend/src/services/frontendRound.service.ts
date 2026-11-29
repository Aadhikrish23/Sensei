import { z } from "zod";
import aiClient from "../lib/aiClient.js";
import prisma from "../lib/prisma.js";
import { FRONTEND_TASKS, findTask } from "../data/frontendTasks.js";
import { AppError } from "../utils/AppError.js";
import activityService from "./activity.service.js";
import backlogService from "./backlog.service.js";

// A task counts as solved at this average with every requirement met.
const PASS_SCORE = 7;
const MINUTES = { easy: 20, medium: 30, hard: 45 };

// Attempts share the table with coding problems under a prefixed id.
const keyOf = (id: string) => `react:${id}`;

const score = z.coerce.number().min(0).max(10).transform(Math.round);
const lines = z.array(z.string().transform((s) => s.slice(0, 500))).max(10);

const reviewSchema = z.object({
  correctness: score,
  structure: score,
  accessibility: score,
  requirements: z.array(z.boolean()),
  strengths: lines,
  problems: lines,
});

export type Review = z.infer<typeof reviewSchema>;

const get = (id: string) => {
  const task = findTask(id);
  if (!task) throw new AppError("Task not found", 404, "NOT_FOUND");
  return task;
};

const list = async (userId: string) => {
  const attempts = await prisma.attempt.findMany({
    where: { userId, problemId: { startsWith: "react:" } },
    select: { problemId: true, testsPassed: true, testsTotal: true, solved: true },
  });

  return FRONTEND_TASKS.map(({ id, title, difficulty }) => {
    const mine = attempts.filter((a) => a.problemId === keyOf(id));
    return {
      id,
      title,
      difficulty,
      attempts: mine.length,
      // Attempts stored before "solved" existed lowered the count instead.
      solved: mine.some((a) => a.solved ?? a.testsPassed === a.testsTotal),
    };
  });
};

const detail = (id: string) => {
  const task = get(id);
  return { ...task, minutes: MINUTES[task.difficulty] };
};

const submit = async (
  userId: string,
  id: string,
  submission: {
    mode: "PRACTICE" | "INTERVIEW";
    code: string;
    timeTakenSeconds: number;
  },
  requestId: string,
) => {
  const task = get(id);
  const failed = new AppError(
    "The review could not be completed. Please submit again.",
    502,
    "AI_FAILED",
  );

  const response = await aiClient
    .post(
      "/review-component",
      {
        statement: task.statement,
        requirements: task.requirements,
        code: submission.code,
      },
      { headers: { "x-request-id": requestId, "x-ai-type": "evaluation" } },
    )
    .catch(() => {
      throw failed;
    });

  const parsed = reviewSchema.safeParse(response.data);
  if (!parsed.success) throw failed;

  const review = parsed.data;
  const met = task.requirements.filter((_, i) => review.requirements[i]).length;
  const average =
    (review.correctness + review.structure + review.accessibility) / 3;
  const solved = met === task.requirements.length && average >= PASS_SCORE;

  await prisma.attempt.create({
    data: {
      ...submission,
      userId,
      problemId: keyOf(id),
      language: "jsx",
      // "Tests" here are the task's requirements, as judged by the review.
      testsPassed: met,
      solved,
      testsTotal: task.requirements.length,
      hintsUsed: 0,
      solutionViewed: false,
      followUps: review,
    },
  });

  const sourceRef = keyOf(id);
  if (solved) {
    await prisma.backlogEntry.updateMany({
      where: { userId, sourceRef, status: "OPEN" },
      data: { status: "CLEARED", clearedAt: new Date() },
    });
    await activityService.recordActivity(
      userId,
      "PROBLEM_SOLVED",
      `${sourceRef}:${new Date().toISOString().slice(0, 10)}`,
      {
        title: task.title,
        problemId: sourceRef,
        durationSeconds: submission.timeTakenSeconds,
      },
    );
  } else {
    await backlogService.add(userId, {
      source: "PRACTICE",
      topic: "React",
      question: task.title,
      sourceRef,
    });
  }

  return {
    solved,
    review: {
      ...review,
      requirements: task.requirements.map((text, i) => ({
        text,
        met: !!review.requirements[i],
      })),
    },
  };
};

export default { list, detail, submit };
