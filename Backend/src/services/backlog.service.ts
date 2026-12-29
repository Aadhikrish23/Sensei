import type { BacklogSource, BacklogStatus } from "../generated/prisma/client.js";
import aiClient from "../lib/aiClient.js";
import prisma from "../lib/prisma.js";
import { INTERVIEW_CONFIG } from "../config/interview.config.js";
import { AppError } from "../utils/AppError.js";

type NewEntry = {
  source: BacklogSource;
  topic: string;
  question: string;
  sourceRef: string;
  courseId?: string;
};

// Missing the same thing again reopens its entry instead of adding another.
const add = (userId: string, entry: NewEntry) =>
  prisma.backlogEntry.upsert({
    where: {
      userId_sourceRef: { userId, sourceRef: entry.sourceRef },
    },
    create: { ...entry, userId },
    update: {
      topic: entry.topic,
      question: entry.question,
      status: "OPEN",
      clearedAt: null,
    },
  });

const isPoorAnswer = (scores: {
  technical: number;
  depth: number;
  relevance: number;
}) =>
  (scores.technical + scores.depth + scores.relevance) / 3 <
  INTERVIEW_CONFIG.BACKLOG_THRESHOLD;

const list = (
  userId: string,
  filter: { status?: BacklogStatus; courseId?: string; topic?: string },
) =>
  prisma.backlogEntry.findMany({
    where: { userId, ...filter },
    orderBy: { createdAt: "desc" },
    include: { course: { select: { id: true, name: true } } },
  });

// Open entries per topic: the size of each weakness.
const topics = async (userId: string) => {
  const groups = await prisma.backlogEntry.groupBy({
    by: ["topic"],
    where: { userId, status: "OPEN" },
    _count: { _all: true },
  });

  return groups
    .map((g) => ({ topic: g.topic, open: g._count._all }))
    .sort((a, b) => b.open - a.open || a.topic.localeCompare(b.topic));
};

const owned = async (userId: string, id: string) => {
  const entry = await prisma.backlogEntry.findFirst({ where: { id, userId } });
  if (!entry) {
    throw new AppError("Backlog entry not found", 404, "NOT_FOUND");
  }
  return entry;
};

const setStatus = async (userId: string, id: string, status: BacklogStatus) => {
  await owned(userId, id);
  return prisma.backlogEntry.update({
    where: { id },
    data: { status, clearedAt: status === "CLEARED" ? new Date() : null },
  });
};

const remove = async (userId: string, id: string) => {
  await owned(userId, id);
  await prisma.backlogEntry.delete({ where: { id } });
};

// Answer the question again; a good enough answer clears the entry.
const retry = async (
  userId: string,
  id: string,
  answerText: string,
  requestId: string,
) => {
  const entry = await owned(userId, id);

  const response = await aiClient
    .post(
      "/evaluate-answer",
      {
        questionText: entry.question,
        answerText,
        questionType: "THEORY",
        difficulty: "medium",
        skillTags: [entry.topic],
      },
      { headers: { "x-request-id": requestId, "x-ai-type": "evaluation" } },
    )
    .catch(() => {
      throw new AppError(
        "Your answer could not be scored. Please try again.",
        502,
        "EVALUATION_FAILED",
      );
    });

  const { evaluation, feedback } = response.data;
  const cleared = !isPoorAnswer(evaluation);

  if (cleared) await setStatus(userId, id, "CLEARED");

  return { cleared, evaluation, feedback };
};

export default { add, isPoorAnswer, list, topics, setStatus, remove, retry };
