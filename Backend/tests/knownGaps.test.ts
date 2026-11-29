import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const aiPost = vi.hoisted(() => vi.fn());
vi.mock("../src/lib/aiClient.js", () => ({ default: { post: aiPost } }));

const { default: app } = await import("../src/app.js");
const { default: prisma } = await import("../src/lib/prisma.js");

const uploads = path.join(process.cwd(), "uploads/resumes");

beforeAll(async () => {
  await mongoose.connect(process.env.LOCAL_URL_Mongo!);
  await mkdir(uploads, { recursive: true });
});

afterAll(async () => {
  await mongoose.disconnect();
  await prisma.$disconnect();
});

async function makeUser() {
  const user = await prisma.user.create({
    data: { email: `${randomUUID()}@example.test`, password: "x", isEmailVerified: true },
  });
  const token = jwt.sign({ id: user.id }, process.env.ACCESS_TOKEN_SECRET!);
  return { id: user.id, auth: { Authorization: `Bearer ${token}` } };
}

const makeCourse = (userId: string, name = "Algorithms") =>
  prisma.course.create({ data: { userId, name, goal: "g", level: "l" } });

describe("deleting a resume", () => {
  it("removes its file and leaves the others", async () => {
    const user = await makeUser();
    const add = async () => {
      const name = `${user.id}-${randomUUID()}.pdf`;
      await writeFile(path.join(uploads, name), "pdf");
      const resume = await prisma.resume.create({
        data: { userId: user.id, title: "CV", filePath: `uploads/resumes/${name}`, extractedText: "x" },
      });
      return { id: resume.id, file: path.join(uploads, name) };
    };
    const gone = await add();
    const kept = await add();

    await request(app).delete(`/api/resumes/${gone.id}`).set(user.auth).expect(200);

    await expect(access(gone.file)).rejects.toThrow();
    await expect(access(kept.file)).resolves.toBeUndefined();
    await request(app).delete(`/api/resumes/${kept.id}`).set(user.auth).expect(200);
  });
});

describe("study time", () => {
  const record = (auth: { Authorization: string }, courseId: string, seconds: unknown) =>
    request(app).post(`/api/courses/${courseId}/time`).set(auth).send({ seconds });

  it("shows up in the week's time for its course", async () => {
    const user = await makeUser();
    const course = await makeCourse(user.id);
    await record(user.auth, course.id, 60).expect(200);
    await record(user.auth, course.id, 60).expect(200);

    // Stored as UTC, so it falls on the right day.
    const [row] = await prisma.studyTime.findMany({ where: { courseId: course.id } });
    expect(Math.abs(Date.now() - row!.slot.getTime())).toBeLessThan(16 * 60 * 1000);

    const res = await request(app).get("/api/reviews").set(user.auth).expect(200);

    expect(res.body.data.week.minutes).toEqual([{ name: "Algorithms", minutes: 2 }]);
    // Opening a course is not an action, so it earns no streak.
    expect(res.body.data).toMatchObject({ total: 0, streak: 0 });
  });

  it("is capped at the length of its slot", async () => {
    const user = await makeUser();
    const course = await makeCourse(user.id);
    for (let i = 0; i < 17; i++) await record(user.auth, course.id, 60).expect(200);

    const rows = await prisma.studyTime.findMany({ where: { courseId: course.id } });
    // A slot may roll over while the requests run.
    expect(Math.max(...rows.map((r) => r.seconds))).toBeLessThanOrEqual(900);
  });

  it("is recorded only on one's own course, a minute at most", async () => {
    const owner = await makeUser();
    const other = await makeUser();
    const course = await makeCourse(owner.id);
    await record(other.auth, course.id, 30).expect(404);
    await record(owner.auth, course.id, 61).expect(400);
    await record(owner.auth, course.id, 0).expect(400);
    expect(await prisma.studyTime.count({ where: { courseId: course.id } })).toBe(0);
  });
});

describe("interviews finished before the activity log", () => {
  it("are added once, dated when they ended", async () => {
    const user = await makeUser();
    const endedAt = new Date("2026-01-15T10:00:00Z");
    const session = (data: object) =>
      prisma.interviewSession.create({
        data: { userId: user.id, roleCategory: "Backend", difficulty: "easy", completed: true, endedAt, ...data },
      });
    const scored = await session({
      durationSeconds: 90000,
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
          overallScore: 72.4,
          theoryQuestionCount: 1,
          codingQuestionCount: 0,
        },
      },
    });
    const unscored = await session({ totalQuestions: 3 });
    await session({ totalQuestions: 1 });
    await session({ completed: false, totalQuestions: 4 });

    const sql = await readFile("prisma/migrations/20261130000100_backfill_mock_activity/migration.sql", "utf8");
    await prisma.$executeRawUnsafe(sql);
    await prisma.$executeRawUnsafe(sql);

    const rows = await prisma.activityLog.findMany({ where: { userId: user.id } });
    expect(rows.map((r) => r.referenceId).sort()).toEqual([scored.id, unscored.id].sort());
    const first = rows.find((r) => r.referenceId === scored.id)!;
    expect(first.createdAt).toEqual(endedAt);
    expect(first.detail).toEqual({ roleCategory: "Backend", difficulty: "easy", score: 72, durationSeconds: 7200 });
    expect(rows.find((r) => r.referenceId === unscored.id)!.detail).toEqual({
      roleCategory: "Backend",
      difficulty: "easy",
    });
  });
});

describe("activity history", () => {
  it("pages back without skipping or repeating entries with the same time", async () => {
    const user = await makeUser();
    const createdAt = new Date("2026-02-01T00:00:00Z");
    await prisma.activityLog.createMany({
      data: Array.from({ length: 5 }, (_, i) => ({
        userId: user.id,
        type: "ITEM_COMPLETED",
        referenceId: `r${i}`,
        createdAt,
      })),
    });
    const page = async (before?: string) => {
      const res = await request(app)
        .get("/api/activity")
        .query({ limit: 2, ...(before && { before }) })
        .set(user.auth)
        .expect(200);
      return res.body.data as { id: string }[];
    };

    const one = await page();
    const two = await page(one[1]!.id);
    const three = await page(two[1]!.id);

    expect(new Set([...one, ...two, ...three].map((a) => a.id)).size).toBe(5);
    expect(three).toHaveLength(1);
  });

  it("does not page into another user's entries", async () => {
    const owner = await makeUser();
    const other = await makeUser();
    const entry = (userId: string, createdAt: Date) =>
      prisma.activityLog.create({
        data: { userId, type: "ITEM_COMPLETED", referenceId: randomUUID(), createdAt },
      });
    const theirs = await entry(owner.id, new Date("2026-03-01T00:00:00Z"));
    await entry(owner.id, new Date("2026-02-01T00:00:00Z"));
    const mine = await entry(other.id, new Date("2026-01-01T00:00:00Z"));

    const res = await request(app)
      .get("/api/activity")
      .query({ before: theirs.id })
      .set(other.auth)
      .expect(200);

    const ids = (res.body.data as { id: string }[]).map((a) => a.id);
    expect(ids.filter((id) => id !== mine.id)).toEqual([]);
  });
});

describe("React task attempts", () => {
  it("keeps the true count when every requirement is met but the scores are low", async () => {
    const user = await makeUser();
    aiPost.mockResolvedValue({
      data: {
        correctness: 5,
        structure: 5,
        accessibility: 5,
        requirements: [true, true, true, true],
        strengths: [],
        problems: [],
      },
    });

    await request(app)
      .post("/api/frontend/counter/submissions")
      .set(user.auth)
      .send({ mode: "PRACTICE", code: "function App() {}", timeTakenSeconds: 30 })
      .expect(201);

    const attempt = await prisma.attempt.findFirstOrThrow({ where: { userId: user.id } });
    expect(attempt).toMatchObject({ testsPassed: 4, testsTotal: 4, solved: false });
    const list = await request(app).get("/api/frontend").set(user.auth).expect(200);
    expect(list.body.data[0]).toMatchObject({ id: "counter", solved: false });
  });
});
