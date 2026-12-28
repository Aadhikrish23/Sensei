// The questions, answers and scores of an interview, one of each per question
// number. Much of what is written here comes from the AI, so it is tidied first:
// only known fields, lists as lists, numbers as numbers.
import prisma from "../lib/prisma.js";

// Postgres refuses a NUL character in text.
export const clean = (value: string) => value.replaceAll("\u0000", "");

const text = (value: unknown) =>
  typeof value === "string" ? clean(value) : (value as string);

export const textList = (value: unknown): string[] =>
  (Array.isArray(value) ? value : [value])
    .filter((item) => typeof item === "string" && item !== "")
    .map(clean);

const score = (value: unknown) => {
  const number = value === null || value === "" ? NaN : Number(value);
  if (!Number.isFinite(number)) throw new Error("A score is not a number");
  return number;
};

export type QuestionInput = {
  sessionId: string;
  questionNumber: number;
  questionText: string;
  questionType: string;
  difficulty: string;
  skillTags: string[];
  roleCategory: string;
};

const createQuestion = (data: QuestionInput) =>
  prisma.interviewQuestion.create({
    data: {
      sessionId: data.sessionId,
      questionNumber: data.questionNumber,
      questionText: text(data.questionText),
      questionType: text(data.questionType),
      difficulty: text(data.difficulty),
      skillTags: textList(data.skillTags),
      roleCategory: text(data.roleCategory),
    },
  });

const getQuestion = (sessionId: string, questionNumber: number) =>
  prisma.interviewQuestion.findUnique({
    where: { sessionId_questionNumber: { sessionId, questionNumber } },
  });

const getLatestQuestion = (sessionId: string) =>
  prisma.interviewQuestion.findFirst({
    where: { sessionId },
    orderBy: { questionNumber: "desc" },
  });

const getSessionQuestions = (sessionId: string) =>
  prisma.interviewQuestion.findMany({
    where: { sessionId },
    orderBy: { questionNumber: "asc" },
    select: { questionText: true, skillTags: true, difficulty: true },
  });

// An upsert, so a retried submission overwrites instead of being refused.
const saveAnswer = (data: {
  sessionId: string;
  questionNumber: number;
  answerText: string;
  questionType: string;
}) => {
  const { sessionId, questionNumber } = data;
  const answerText = clean(data.answerText);
  const fields = {
    answerText,
    answerLength: answerText.length,
    questionType: data.questionType,
    submittedAt: new Date(),
  };
  return prisma.interviewAnswer.upsert({
    where: { sessionId_questionNumber: { sessionId, questionNumber } },
    create: { sessionId, questionNumber, ...fields },
    update: fields,
  });
};

const saveEvaluation = (data: {
  sessionId: string;
  questionNumber: number;
  technical: unknown;
  depth: unknown;
  communication: unknown;
  relevance: unknown;
  strengths?: unknown;
  weaknesses?: unknown;
  improvements?: unknown;
  skillTags?: unknown;
}) => {
  const { sessionId, questionNumber } = data;
  const fields = {
    technical: score(data.technical),
    depth: score(data.depth),
    communication: score(data.communication),
    relevance: score(data.relevance),
    strengths: textList(data.strengths),
    weaknesses: textList(data.weaknesses),
    improvements: textList(data.improvements),
    skillTags: textList(data.skillTags),
  };
  return prisma.interviewEvaluation.upsert({
    where: { sessionId_questionNumber: { sessionId, questionNumber } },
    create: { sessionId, questionNumber, ...fields },
    update: fields,
  });
};

export default {
  createQuestion,
  getQuestion,
  getLatestQuestion,
  getSessionQuestions,
  saveAnswer,
  saveEvaluation,
};
