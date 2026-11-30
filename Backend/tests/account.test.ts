import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { access, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

vi.mock("../src/lib/aiClient.js", () => ({ default: { post: vi.fn() } }));

const { default: app } = await import("../src/app.js");
const { default: prisma } = await import("../src/lib/prisma.js");
const { QuestionLogModel } = await import("../src/models/QuestionLog.js");
const { AnswerLogModel } = await import("../src/models/AnswerLog.js");
const { EvaluationLogModel } = await import("../src/models/EvaluationLog.js");

const PASSWORD = "correct-horse-battery";
const uploads = path.join(process.cwd(), "uploads/resumes");
const created: string[] = [];

beforeAll(async () => {
  await mongoose.connect(process.env.LOCAL_URL_Mongo!);
  await mkdir(uploads, { recursive: true });
});

afterAll(async () => {
  for (const name of await readdir(uploads)) {
    if (created.some((id) => name.startsWith(`${id}-`))) {
      await rm(path.join(uploads, name), { force: true });
    }
  }
  await mongoose.disconnect();
  await prisma.$disconnect();
});

const exists = (file: string) =>
  access(file).then(
    () => true,
    () => false,
  );

// A user with at least one row or document of every kind the app stores.
async function makeFullUser() {
  const user = await prisma.user.create({
    data: {
      email: `${randomUUID()}@example.test`,
      password: await bcrypt.hash(PASSWORD, 4),
      isEmailVerified: true,
    },
  });
  const userId = user.id;
  created.push(userId);
  const file = path.join(uploads, `${userId}-${randomUUID()}.pdf`);
  await writeFile(file, "pdf");

  const resume = await prisma.resume.create({
    data: { userId, title: "CV", filePath: file, extractedText: "x" },
  });
  const jd = await prisma.jobDescription.create({
    data: { userId, title: "JD", rawText: "x" },
  });
  await prisma.resumeJDMatch.create({
    data: {
      userId,
      resumeId: resume.id,
      jdId: jd.id,
      matchPercentage: 50,
      resumeVersionHash: "a",
      jdVersionHash: "b",
    },
  });
  const course = await prisma.course.create({
    data: {
      userId,
      name: "c",
      goal: "g",
      level: "l",
      modules: { create: { title: "m", order: 0, items: { create: { title: "i", order: 0 } } } },
    },
  });
  await prisma.studyTime.create({
    data: { courseId: course.id, slot: new Date(), seconds: 60 },
  });
  await prisma.flashcard.create({
    data: { userId, courseId: course.id, kind: "vocab", front: "a", back: "b" },
  });
  await prisma.backlogEntry.create({
    data: { userId, source: "MOCK", topic: "t", question: "q" },
  });
  await prisma.activityLog.create({
    data: { userId, type: "ITEM_COMPLETED", referenceId: "r" },
  });
  await prisma.attempt.create({
    data: {
      userId,
      problemId: "two-sum",
      mode: "PRACTICE",
      language: "python",
      code: "x",
      testsPassed: 1,
      testsTotal: 5,
      timeTakenSeconds: 1,
      hintsUsed: 0,
      solutionViewed: false,
    },
  });
  await prisma.problemState.create({ data: { userId, problemId: "two-sum" } });
  const session = await prisma.interviewSession.create({
    data: {
      userId,
      resumeId: resume.id,
      jdId: jd.id,
      roleCategory: "r",
      difficulty: "easy",
      sessionSummary: {
        create: {
          technicalAvg: 1,
          depthAvg: 1,
          communicationAvg: 1,
          codingAvg: 0,
          relevanceAvg: 1,
          topicCoverageScore: 0,
          consistencyScore: 1,
          confidenceScore: 0,
          overallScore: 10,
          theoryQuestionCount: 1,
          codingQuestionCount: 0,
        },
      },
    },
  });
  const key = { sessionId: session.id, questionNumber: 1 };
  await QuestionLogModel.create({
    ...key,
    questionText: "q",
    questionType: "THEORY",
    difficulty: "easy",
    roleCategory: "r",
  });
  await AnswerLogModel.create({
    ...key,
    answerText: "a",
    answerLength: 1,
    questionType: "THEORY",
    submittedAt: new Date(),
  });
  await EvaluationLogModel.create({ ...key, technical: 1, depth: 1, communication: 1, relevance: 1 });

  const token = jwt.sign({ id: userId }, process.env.ACCESS_TOKEN_SECRET!);
  return { userId, sessionId: session.id, file, auth: { Authorization: `Bearer ${token}` } };
}

type FullUser = Awaited<ReturnType<typeof makeFullUser>>;

// How much of a user's data is left, store by store.
async function remaining({ userId, sessionId, file }: FullUser) {
  const where = { where: { userId } };
  const counts = await Promise.all([
    prisma.user.count({ where: { id: userId } }),
    prisma.resume.count(where),
    prisma.jobDescription.count(where),
    prisma.resumeJDMatch.count(where),
    prisma.interviewSession.count(where),
    prisma.sessionSummary.count({ where: { sessionId } }),
    prisma.course.count(where),
    prisma.courseModule.count({ where: { course: { userId } } }),
    prisma.item.count({ where: { module: { course: { userId } } } }),
    prisma.flashcard.count(where),
    prisma.studyTime.count({ where: { course: { userId } } }),
    prisma.backlogEntry.count(where),
    prisma.activityLog.count(where),
    prisma.attempt.count(where),
    prisma.problemState.count(where),
    QuestionLogModel.countDocuments({ sessionId }),
    AnswerLogModel.countDocuments({ sessionId }),
    EvaluationLogModel.countDocuments({ sessionId }),
  ]);
  return { counts, file: await exists(file) };
}

const remove = (auth: { Authorization: string }, body: object) =>
  request(app).delete("/api/auth/account").set(auth).send(body);

describe("account deletion", () => {
  it("stores no upload for a token whose account is gone", async () => {
    const user = await makeFullUser();
    await remove(user.auth, { password: PASSWORD }).expect(200);

    await request(app)
      .post("/api/resumes/upload")
      .set(user.auth)
      .attach("Resume", Buffer.from("%PDF-1.4"), { filename: "cv.pdf", contentType: "application/pdf" })
      .expect(404);

    const left = (await readdir(uploads)).filter((n) => n.startsWith(user.userId));
    expect(left).toEqual([]);
  });

  it("removes everything of one user and nothing of another", async () => {
    const leaving = await makeFullUser();
    const staying = await makeFullUser();
    const before = await remaining(staying);
    // A file whose resume row was deleted earlier is still theirs.
    const orphan = path.join(uploads, `${leaving.userId}-orphan.pdf`);
    await writeFile(orphan, "pdf");

    const res = await remove(leaving.auth, { password: PASSWORD }).expect(200);

    expect(res.headers["set-cookie"]?.[0]).toMatch(/^refreshToken=;/);
    const after = await remaining(leaving);
    expect(after.counts.every((n) => n === 0), after.counts.join()).toBe(true);
    expect(after.file).toBe(false);
    expect(await exists(orphan)).toBe(false);
    expect(await remaining(staying)).toEqual(before);
    expect(before.counts.every((n) => n > 0), before.counts.join()).toBe(true);
    await remove(leaving.auth, { password: PASSWORD }).expect(404);
  });

  it("deletes nothing without the right password", async () => {
    const user = await makeFullUser();
    const before = await remaining(user);

    await remove(user.auth, { password: "wrong" }).expect(400);
    await remove(user.auth, {}).expect(400);
    await request(app).delete("/api/auth/account").send({ password: PASSWORD }).expect(401);

    expect(await remaining(user)).toEqual(before);
  });
});
