import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";

const { copyInterviews } = await import("../scripts/copyMongoInterviews.js");
const { default: prisma } = await import("../src/lib/prisma.js");

const createdAt = new Date("2026-03-01T10:00:00Z");
let userId: string;
let sessionId: string;
let docs: Record<string, Record<string, unknown>[]>;

const read = async (collection: string) => docs[collection] ?? [];

beforeAll(async () => {
  const user = await prisma.user.create({
    data: { email: `${randomUUID()}@test.dev`, password: "x" },
  });
  userId = user.id;
  const session = await prisma.interviewSession.create({
    data: { userId, roleCategory: "backend", difficulty: "medium" },
  });
  sessionId = session.id;

  const question = {
    sessionId,
    questionNumber: 1,
    questionText: "What is\u0000 an index?",
    questionType: "THEORY",
    difficulty: "easy",
    roleCategory: "backend",
    createdAt,
  };
  docs = {
    questionlogs: [
      question,
      { ...question, sessionId: randomUUID() },
      { ...question, questionNumber: 2, questionText: undefined },
    ],
    answerlogs: [
      { sessionId, questionNumber: 1, answerText: "A tree", questionType: "THEORY" },
    ],
    evaluationlogs: [
      { sessionId, questionNumber: 1, technical: 8, depth: 7, communication: 6, relevance: 5 },
    ],
  };
});

afterAll(async () => {
  await prisma.interviewSession.deleteMany({ where: { userId } });
  await prisma.user.delete({ where: { id: userId } });
  await prisma.$disconnect();
});

const counts = (found: number, copied: number, existing = 0, orphaned = 0, invalid = 0) =>
  ({ found, copied, existing, orphaned, invalid });

const stored = () => prisma.interviewQuestion.count({ where: { sessionId } });

describe("copying interview logs from MongoDB", () => {
  it("writes nothing in a dry run, but says what it would copy", async () => {
    const report = await copyInterviews(read, false);

    expect(report).toMatchObject([
      { table: "InterviewQuestion", ...counts(3, 1, 0, 1, 1) },
      { table: "InterviewAnswer", ...counts(1, 1) },
      { table: "InterviewEvaluation", ...counts(1, 1) },
    ]);
    expect(await stored()).toBe(0);
  });

  it("copies, keeping dates and filling in missing fields", async () => {
    await copyInterviews(read, true);

    const where = { sessionId };
    const question = await prisma.interviewQuestion.findFirstOrThrow({ where });
    expect(question).toMatchObject({
      questionText: "What is an index?",
      skillTags: [],
      createdAt,
    });
    const answer = await prisma.interviewAnswer.findFirstOrThrow({ where });
    expect(answer).toMatchObject({ answerLength: 6, editedCount: 0 });
    const evaluation = await prisma.interviewEvaluation.findFirstOrThrow({ where });
    expect(evaluation).toMatchObject({ technical: 8, strengths: [], codeCorrectness: null });
  });

  it("adds nothing the second time", async () => {
    const report = await copyInterviews(read, true);

    expect(report).toMatchObject([
      counts(3, 0, 1, 1, 1),
      counts(1, 0, 1),
      counts(1, 0, 1),
    ]);
    expect(await stored()).toBe(1);
  });
});
