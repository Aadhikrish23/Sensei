import { isDeepStrictEqual } from "node:util";
import type { Prisma, ProblemState } from "../generated/prisma/client.js";
import aiClient from "../lib/aiClient.js";
import prisma from "../lib/prisma.js";
import { PROBLEMS, findProblem, type Problem } from "../data/problems.js";
import { AppError } from "../utils/AppError.js";
import { TASK_PREFIX, findTask } from "../data/frontendTasks.js";
import activityService from "./activity.service.js";
import frontendRoundService from "./frontendRound.service.js";
import backlogService from "./backlog.service.js";
import curriculumService from "./curriculum.service.js";

export type Mode = "PRACTICE" | "INTERVIEW";
export type RunOutput = { value?: unknown; error?: string; ms: number };

// Interview mode allows only the first, gentlest hint.
const INTERVIEW_HINTS = 1;
const REVISIT_AFTER_DAYS = 4;
const MINUTES = { easy: 20, medium: 30, hard: 45 };

// PostgreSQL refuses these in JSON, and an error message can hold anything.
const storable = (text: string) =>
  Buffer.from(text.replaceAll("\0", ""), "utf8").toString("utf8");

const get = (id: string): Problem => {
  const problem = findProblem(id);
  if (!problem) throw new AppError("Problem not found", 404, "NOT_FOUND");
  return problem;
};

const stateOf = (userId: string, problemId: string) =>
  prisma.problemState.findUnique({
    where: { userId_problemId: { userId, problemId } },
  });

const publicState = (state: ProblemState | null) => ({
  hintsUsed: state?.hintsUsed ?? 0,
  solutionViewed: state?.solutionViewed ?? false,
  solvedAt: state?.solvedAt ?? null,
  revisitAt: state?.revisitAt ?? null,
});

const list = async (userId: string) => {
  const [states, attempts] = await Promise.all([
    prisma.problemState.findMany({ where: { userId } }),
    prisma.attempt.groupBy({
      by: ["problemId"],
      where: { userId },
      _count: { _all: true },
    }),
  ]);

  return PROBLEMS.map(({ id, title, difficulty, topic }) => {
    const state = states.find((s) => s.problemId === id) ?? null;
    return {
      id,
      title,
      difficulty,
      topic,
      attempts: attempts.find((a) => a.problemId === id)?._count._all ?? 0,
      solved: !!state?.solvedAt,
      revisitAt: state?.revisitAt ?? null,
    };
  });
};

const detail = async (userId: string, id: string) => {
  const problem = get(id);
  const [state, attempts] = await Promise.all([
    stateOf(userId, id),
    prisma.attempt.findMany({
      where: { userId, problemId: id },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        id: true,
        mode: true,
        language: true,
        testsPassed: true,
        testsTotal: true,
        timeTakenSeconds: true,
        hintsUsed: true,
        createdAt: true,
      },
    }),
  ]);

  // The solution, hints and hidden tests are never part of this response.
  const { title, difficulty, topic, statement, entry, params, samples } = problem;
  return {
    id,
    title,
    difficulty,
    topic,
    statement,
    entry,
    params,
    samples,
    minutes: MINUTES[difficulty],
    hintCount: problem.hints.length,
    hints: problem.hints.slice(0, state?.hintsUsed ?? 0),
    state: publicState(state),
    attempts,
  };
};

const saveState = (
  userId: string,
  problemId: string,
  data: Omit<Prisma.ProblemStateUncheckedCreateInput, "userId" | "problemId">,
) =>
  prisma.problemState.upsert({
    where: { userId_problemId: { userId, problemId } },
    create: { ...data, userId, problemId },
    update: data,
  });

const nextHint = async (userId: string, id: string, mode: Mode) => {
  const problem = get(id);
  const used = (await stateOf(userId, id))?.hintsUsed ?? 0;
  const limit = mode === "INTERVIEW" ? INTERVIEW_HINTS : problem.hints.length;

  if (used >= limit) {
    throw new AppError("No more hints are available", 400, "NO_MORE_HINTS");
  }

  await saveState(userId, id, { hintsUsed: used + 1 });
  return { hints: problem.hints.slice(0, used + 1) };
};

const revealSolution = async (userId: string, id: string) => {
  const { solution, idea } = get(id);
  await saveState(userId, id, { solutionViewed: true });
  return { solution, idea };
};

// Inputs only: expected values stay on the server, which does the grading.
const hiddenInputs = (id: string) => ({
  inputs: get(id).hidden.map((test) => test.args),
});

// What the page reports for every test when the language's runtime never
// started. That says nothing about the code, so it is not an attempt.
const RUNTIME_FAILURES = new Set([
  "Python could not be loaded. Check your connection.",
  "The runtime took too long to load",
]);

const submit = async (
  userId: string,
  id: string,
  submission: {
    mode: Mode;
    language: "javascript" | "python";
    code: string;
    timeTakenSeconds: number;
    outputs: RunOutput[];
  },
) => {
  const problem = get(id);
  const { outputs, ...attemptData } = submission;

  if (outputs.some((o) => o.error && RUNTIME_FAILURES.has(o.error))) {
    throw new AppError(
      "Your code could not be run, so nothing was recorded. Check your connection and submit again.",
      422,
      "RUNTIME_UNAVAILABLE",
    );
  }

  const results = problem.hidden.map((test, i) => {
    const output = outputs[i];
    const passed =
      !!output && !output.error && isDeepStrictEqual(output.value, test.expected);
    return {
      passed,
      ms: output?.ms ?? 0,
      error: passed
        ? undefined
        : (output?.error ?? (output ? "Wrong answer" : "Did not run")),
    };
  });

  const testsPassed = results.filter((r) => r.passed).length;
  const solved = testsPassed === results.length;
  const state = await stateOf(userId, id);
  const hintsUsed = state?.hintsUsed ?? 0;
  const solutionViewed = state?.solutionViewed ?? false;

  const attempt = await prisma.attempt.create({
    data: {
      ...attemptData,
      userId,
      problemId: id,
      testsPassed,
      testsTotal: results.length,
      hintsUsed,
      solutionViewed,
      results: results.map(({ passed, error }) =>
        passed ? { passed } : { passed, error: storable(error!) },
      ),
    },
  });

  const needsPractice = !solved || hintsUsed > 0 || solutionViewed;
  const sourceRef = `problem:${id}`;

  if (needsPractice) {
    await backlogService.add(userId, {
      source: "PRACTICE",
      topic: problem.topic,
      question: problem.title,
      sourceRef,
    });
  } else {
    await prisma.backlogEntry.updateMany({
      where: { userId, sourceRef, status: "OPEN" },
      data: { status: "CLEARED", clearedAt: new Date() },
    });
  }

  if (solved) {
    const now = new Date();
    const revisitAt = new Date(
      now.getTime() + REVISIT_AFTER_DAYS * 24 * 60 * 60 * 1000,
    );
    // Hints start fresh when the problem comes round again.
    await saveState(userId, id, {
      solvedAt: now,
      revisitAt,
      hintsUsed: 0,
      solutionViewed: false,
    });
    await activityService.recordActivity(
      userId,
      "PROBLEM_SOLVED",
      `${id}:${now.toISOString().slice(0, 10)}`,
      {
        title: problem.title,
        problemId: id,
        durationSeconds: submission.timeTakenSeconds,
      },
    );
    await curriculumService.markSolved(userId, [id]);
  }

  return {
    attemptId: attempt.id,
    solved,
    testsPassed,
    testsTotal: results.length,
    results,
    // Solved, but with help: the page says why it is on the list.
    inBacklog: needsPractice,
  };
};

type FollowUp = {
  question: string;
  answer?: string;
  score?: number;
  feedback?: string[];
};

const ownedAttempt = async (userId: string, attemptId: string) => {
  const attempt = await prisma.attempt.findFirst({
    where: { id: attemptId, userId },
  });
  if (!attempt) throw new AppError("Attempt not found", 404, "NOT_FOUND");
  return attempt;
};

const aiFailed = () =>
  new AppError(
    "The interviewer did not respond. Please try again.",
    502,
    "AI_FAILED",
  );

// React tasks keep their attempts in the same table, under a prefixed id, with
// the review where a coding problem has its follow-up questions.
const placeOf = (key: string) => {
  const react = key.startsWith(TASK_PREFIX);
  const id = react ? key.slice(TASK_PREFIX.length) : key;
  const source = react ? findTask(id) : findProblem(id);
  return {
    kind: react ? ("react" as const) : ("coding" as const),
    problemId: id,
    // A problem since taken out still shows what was done.
    title: source?.title ?? id,
  };
};

const wasSolved = (a: { solved: boolean | null; testsPassed: number; testsTotal: number }) =>
  a.solved ?? a.testsPassed === a.testsTotal;

// Finished timed interviews, newest first.
const interviews = async (userId: string) => {
  const attempts = await prisma.attempt.findMany({
    where: { userId, mode: "INTERVIEW" },
    orderBy: { createdAt: "desc" },
    take: 100,
    omit: { code: true, results: true },
  });

  return attempts.map((attempt) => {
    const place = placeOf(attempt.problemId);
    const asked =
      place.kind === "coding" ? ((attempt.followUps ?? []) as FollowUp[]) : [];
    return {
      ...place,
      id: attempt.id,
      testsPassed: attempt.testsPassed,
      testsTotal: attempt.testsTotal,
      solved: wasSolved(attempt),
      createdAt: attempt.createdAt,
      followUps: asked.length,
      answered: asked.filter((f) => f.score !== undefined).length,
    };
  });
};

// One attempt as it was handed in, with everything said about it.
const attemptDetail = async (userId: string, attemptId: string) => {
  const attempt = await ownedAttempt(userId, attemptId);
  const place = placeOf(attempt.problemId);
  const react = place.kind === "react";

  return {
    ...place,
    id: attempt.id,
    mode: attempt.mode,
    language: attempt.language,
    code: attempt.code,
    testsPassed: attempt.testsPassed,
    testsTotal: attempt.testsTotal,
    solved: wasSolved(attempt),
    timeTakenSeconds: attempt.timeTakenSeconds,
    hintsUsed: attempt.hintsUsed,
    createdAt: attempt.createdAt,
    statement: (react ? findTask(place.problemId) : findProblem(place.problemId))
      ?.statement,
    results: attempt.results,
    followUps: react ? null : attempt.followUps,
    review: react
      ? frontendRoundService.storedReview(place.problemId, attempt.followUps)
      : null,
  };
};

// Questions about complexity and edge cases, asked once per interview attempt.
const followUps = async (userId: string, attemptId: string, requestId: string) => {
  const attempt = await ownedAttempt(userId, attemptId);
  if (attempt.mode !== "INTERVIEW") {
    throw new AppError("Follow-ups are for interview mode", 400, "WRONG_MODE");
  }
  if (attempt.followUps) return { followUps: attempt.followUps };

  const problem = get(attempt.problemId);
  const response = await aiClient
    .post(
      "/code-followups",
      {
        statement: problem.statement,
        language: attempt.language,
        code: attempt.code,
        testsPassed: attempt.testsPassed,
        testsTotal: attempt.testsTotal,
      },
      { headers: { "x-request-id": requestId, "x-ai-type": "question_generation" } },
    )
    .catch(() => {
      throw aiFailed();
    });

  const questions: unknown = response.data?.questions;
  const list: FollowUp[] = (Array.isArray(questions) ? questions : [])
    .filter((q): q is string => typeof q === "string" && !!q.trim())
    .slice(0, 3)
    .map((question) => ({ question: question.slice(0, 600) }));

  if (!list.length) throw aiFailed();

  await prisma.attempt.update({
    where: { id: attemptId },
    data: { followUps: list },
  });

  return { followUps: list };
};

const answerFollowUp = async (
  userId: string,
  attemptId: string,
  index: number,
  answerText: string,
  requestId: string,
) => {
  const attempt = await ownedAttempt(userId, attemptId);
  const list = (attempt.followUps ?? []) as FollowUp[];
  const followUp = list[index];
  if (!followUp) throw new AppError("Question not found", 404, "NOT_FOUND");

  const problem = get(attempt.problemId);
  const response = await aiClient
    .post(
      "/evaluate-answer",
      {
        questionText: `Coding problem: ${problem.statement}\n\nCandidate's code:\n${attempt.code}\n\nFollow-up question: ${followUp.question}`,
        answerText,
        questionType: "THEORY",
        difficulty: problem.difficulty,
        skillTags: [problem.topic],
      },
      { headers: { "x-request-id": requestId, "x-ai-type": "evaluation" } },
    )
    .catch(() => {
      throw aiFailed();
    });

  const { evaluation, feedback } = response.data;
  // Read again, so an answer saved while the AI was working is not lost.
  const latest = await ownedAttempt(userId, attemptId);
  const current = (latest.followUps ?? []) as FollowUp[];

  current[index] = {
    ...followUp,
    answer: answerText,
    score: Math.round(
      (evaluation.technical + evaluation.depth + evaluation.relevance) / 3,
    ),
    feedback: feedback.weaknesses,
  };

  await prisma.attempt.update({
    where: { id: attemptId },
    data: { followUps: current },
  });

  return { followUps: current };
};

const isBound = (value: unknown): value is string =>
  typeof value === "string" && /^O\(.{1,80}\)$/.test(value.trim());

const words = (value: unknown) =>
  typeof value === "string" ? value.slice(0, 600) : "";

// Reads the code rather than running it. Nothing is stored.
const complexity = async (
  id: string,
  language: "javascript" | "python",
  code: string,
  requestId: string,
) => {
  const problem = get(id);
  const response = await aiClient
    .post(
      "/analyze-complexity",
      { language, entry: problem.entry[language], code },
      { headers: { "x-request-id": requestId, "x-ai-type": "evaluation" } },
    )
    .catch(() => {
      throw aiFailed();
    });

  const data = response.data ?? {};
  if (data.analyzable === false) {
    return { analyzable: false as const, reason: words(data.reason) };
  }
  if (!isBound(data.time) || !isBound(data.space)) throw aiFailed();

  const steps: unknown[] = Array.isArray(data.steps) ? data.steps : [];
  return {
    analyzable: true as const,
    time: data.time.trim(),
    space: data.space.trim(),
    variables: words(data.variables),
    steps: steps.slice(0, 12).map(words).filter(Boolean),
    reference: problem.complexity,
  };
};

export default {
  complexity,
  list,
  detail,
  nextHint,
  revealSolution,
  hiddenInputs,
  submit,
  interviews,
  attemptDetail,
  followUps,
  answerFollowUp,
};
