import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";

const aiPost = vi.hoisted(() => vi.fn());
vi.mock("../src/lib/aiClient.js", () => ({ default: { post: aiPost } }));

const { default: app } = await import("../src/app.js");
const { default: prisma } = await import("../src/lib/prisma.js");
const { PROBLEMS, findProblem } = await import("../src/data/problems.js");
const { NEETCODE_250 } = await import("../src/data/curricula/dsa/neetcode250.js");
const { LESSONS } = await import("../src/data/curricula/lessons.js");

beforeEach(() => {
  aiPost.mockReset();
  aiPost.mockResolvedValue({ data: { questions: ["a", "b"] } });
});
beforeAll(async () => {
  await mongoose.connect(process.env.LOCAL_URL_Mongo!);
});
afterAll(async () => {
  await mongoose.disconnect();
  await prisma.$disconnect();
});

type Auth = Record<string, string>;
const makeUser = async () => {
  const user = await prisma.user.create({
    data: { email: `${randomUUID()}@example.test`, password: "x", isEmailVerified: true },
  });
  const token = jwt.sign({ id: user.id }, process.env.ACCESS_TOKEN_SECRET!);
  return { id: user.id, auth: { Authorization: `Bearer ${token}` } as Auth };
};

const solve = (auth: Auth, id: string, right = true) =>
  request(app)
    .post(`/api/problems/${id}/attempts`)
    .set(auth)
    .send({
      mode: "PRACTICE",
      language: "javascript",
      code: "x",
      timeTakenSeconds: 60,
      outputs: findProblem(id)!.hidden.map((t) => ({ value: right ? t.expected : "no", ms: 1 })),
    })
    .expect(201);

const startCourse = async (auth: Auth, curriculum: string) =>
  (await request(app).post("/api/courses").set(auth).send({ curriculum })).body.data.id as string;
const itemOf = (courseId: string, key: string) =>
  prisma.item.findFirstOrThrow({ where: { key, module: { courseId } } });
const reviews = async (auth: Auth) =>
  (await request(app).get("/api/reviews?timeZone=UTC").set(auth).expect(200)).body.data;

describe("the built-in problems", () => {
  it("each name a problem of the DSA course and explain their solution", () => {
    const slugs = new Set(NEETCODE_250.map(([slug]) => slug));
    for (const p of PROBLEMS) {
      expect(slugs.has(p.leetcode), p.id).toBe(true);
      expect(p.idea.join(" ").length, p.id).toBeGreaterThan(150);
    }
  });

  it("send the explanation with the solution", async () => {
    const { auth } = await makeUser();
    const res = await request(app).post("/api/problems/two-sum/solution").set(auth).expect(200);
    expect(res.body.data).toMatchObject({ idea: PROBLEMS.find((p) => p.id === "two-sum")!.idea });
  });

  it("count in the DSA course when solved, before or after starting it", async () => {
    const user = await makeUser();
    await solve(user.auth, "best-time-to-buy-stock");
    const course = await startCourse(user.auth, "dsa");
    const early = await itemOf(course, "p:best-time-to-buy-and-sell-stock");
    expect(early.status).toBe("DONE");
    expect(early.data).toMatchObject({ practiceId: "best-time-to-buy-stock" });

    await solve(user.auth, "two-sum", false);
    expect((await itemOf(course, "p:two-sum")).status).toBe("NOT_STARTED");
    await solve(user.auth, "two-sum");
    expect((await itemOf(course, "p:two-sum")).status).toBe("DONE");
    expect(await prisma.activityLog.count({ where: { userId: user.id, type: "ITEM_COMPLETED" } })).toBe(0);
  });

  it("count for courses started before this, and change nothing else", async () => {
    const user = await makeUser();
    const other = await makeUser();
    const course = await startCourse(user.auth, "dsa");
    const others = await startCourse(other.auth, "dsa");
    const solvedAt = new Date("2026-03-01T10:00:00Z");
    await prisma.problemState.createMany({
      data: [
        { userId: user.id, problemId: "product-except-self", solvedAt },
        { userId: user.id, problemId: "coin-change" },
      ],
    });

    await prisma.$executeRawUnsafe(
      await readFile("prisma/migrations/20261224120100_solved_problems_in_course/migration.sql", "utf8"),
    );

    expect(await itemOf(course, "p:product-of-array-except-self")).toMatchObject({
      status: "DONE",
      completedAt: solvedAt,
    });
    expect((await itemOf(course, "p:coin-change")).status).toBe("NOT_STARTED");
    expect((await itemOf(others, "p:product-of-array-except-self")).status).toBe("NOT_STARTED");
  });
});

describe("reviews", () => {
  it("does not call a problem missed while its revisit is ahead", async () => {
    const user = await makeUser();
    const missed = { userId: user.id, source: "PRACTICE" as const, topic: "t", question: "q" };
    await prisma.backlogEntry.createMany({
      data: ["two-sum", "coin-change", "binary-search"].map((id, i) => ({
        ...missed,
        sourceRef: `problem:${id}`,
        createdAt: new Date(Date.now() - 10000 + i),
      })),
    });
    // Solved with help: it stays on the backlog and comes back on its day.
    await solve(user.auth, "two-sum");
    await prisma.backlogEntry.updateMany({ where: { userId: user.id }, data: { status: "OPEN" } });

    const to = (await reviews(user.auth)).plan
      .filter((s: { reason: string }) => s.reason === "practice_missed")
      .map((s: { to: string }) => s.to);
    expect(to).toEqual(["/coding/coin-change", "/coding/binary-search"]);

    await solve(user.auth, "two-sum", false);
    const again = (await reviews(user.auth)).plan.map((s: { to: string }) => s.to);
    expect(again).toContain("/coding/two-sum");
  });

  it("names the place and score of a passed quiz, whose lesson is then done", async () => {
    const user = await makeUser();
    const course = await startCourse(user.auth, "python");
    const quiz = await prisma.item.findFirstOrThrow({
      where: { type: "quiz", module: { courseId: course } },
      orderBy: { module: { order: "asc" } },
    });
    const lesson = await prisma.item.findFirstOrThrow({ where: { type: "lesson", moduleId: quiz.moduleId } });
    const group = await prisma.courseModule.findUniqueOrThrow({ where: { id: quiz.moduleId } });
    const answers = LESSONS[group.key!]!.quiz.map((q) => q.answer);

    const wrong = answers.map((a) => (a === 0 ? 1 : 0));
    await request(app).post(`/api/courses/items/${quiz.id}/quiz`).set(user.auth).send({ answers: wrong }).expect(200);
    expect((await prisma.item.findUniqueOrThrow({ where: { id: lesson.id } })).status).not.toBe("DONE");

    await request(app).post(`/api/courses/items/${quiz.id}/quiz`).set(user.auth).send({ answers }).expect(200);
    expect((await prisma.item.findUniqueOrThrow({ where: { id: lesson.id } })).status).toBe("DONE");

    const place = {
      courseId: course,
      moduleId: quiz.moduleId,
      itemType: "quiz",
      score: answers.length,
      total: answers.length,
    };
    const activity = await request(app).get("/api/activity").set(user.auth).expect(200);
    expect(activity.body.data[0].place).toEqual(place);
    expect((await reviews(user.auth)).today[0].entries[0].place).toEqual(place);
  });
});
