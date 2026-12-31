// A finished course item comes back after 1, 3, 7, 14 and 30 days.
import { afterAll, describe, expect, it } from "vitest";
import jwt from "jsonwebtoken";
import request from "supertest";
import { randomUUID } from "node:crypto";

const { default: app } = await import("../src/app.js");
const { default: prisma } = await import("../src/lib/prisma.js");

afterAll(() => prisma.$disconnect());

const DAY = 24 * 60 * 60 * 1000;
const ago = (days: number) => new Date(Date.now() - days * DAY);

const makeUser = async () => {
  const user = await prisma.user.create({
    data: { email: `${randomUUID()}@example.test`, password: "x", isEmailVerified: true },
  });
  const token = jwt.sign({ id: user.id }, process.env.ACCESS_TOKEN_SECRET!);
  return { id: user.id, auth: { Authorization: `Bearer ${token}` } };
};

const makeItem = async (userId: string, data: Record<string, unknown>) => {
  const course = await prisma.course.create({
    data: {
      userId,
      name: "Networks",
      goal: "g",
      level: "beginner",
      modules: {
        create: { title: "One", order: 0, items: { create: { title: "TCP", order: 0, ...data } } },
      },
    },
    include: { modules: { include: { items: true } } },
  });
  return { courseId: course.id, id: course.modules[0]!.items[0]!.id };
};

type Step = { kind: string; text: string; to: string; itemId?: string };
const revisions = async (auth: Record<string, string>): Promise<Step[]> =>
  (await request(app).get("/api/reviews?timeZone=UTC").set(auth).expect(200)).body.data.plan.filter(
    (s: Step) => s.kind === "revise",
  );

const mark = (auth: Record<string, string>, id: string, result: string) =>
  request(app).post(`/api/courses/items/${id}/review`).set(auth).send({ result });

// As if the last revision had been this many days ago.
const wait = (id: string, days: number) =>
  prisma.item.update({ where: { id }, data: { completedAt: ago(100), reviewedAt: ago(days) } });

describe("revising finished items", () => {
  it("asks a day after an item is done, not before", async () => {
    const user = await makeUser();
    const item = await makeItem(user.id, { status: "DONE", completedAt: ago(0.5) });
    expect(await revisions(user.auth)).toEqual([]);

    await prisma.item.update({ where: { id: item.id }, data: { completedAt: ago(1.1) } });
    expect(await revisions(user.auth)).toMatchObject([
      { itemId: item.id, text: "Revise: TCP (Networks)", to: `/courses/${item.courseId}` },
    ]);
  });

  it("waits 3, 7, 14 and 30 days after each Got it, then stops", async () => {
    const user = await makeUser();
    const item = await makeItem(user.id, { status: "DONE", completedAt: ago(2) });

    for (const days of [3, 7, 14, 30]) {
      await mark(user.auth, item.id, "got").expect(200);
      expect(await revisions(user.auth)).toEqual([]);
      const { reviewStep } = await prisma.item.findFirstOrThrow({ where: { id: item.id } });
      await wait(item.id, days - 0.5);
      expect(await revisions(user.auth), `${days} days, step ${reviewStep}`).toEqual([]);
      await wait(item.id, days + 0.5);
      expect(await revisions(user.auth), `${days} days, step ${reviewStep}`).toHaveLength(1);
    }

    await mark(user.auth, item.id, "got").expect(200);
    await wait(item.id, 99);
    expect(await revisions(user.auth)).toEqual([]);
  });

  it("starts over after Again, and when an item is redone", async () => {
    const user = await makeUser();
    const item = await makeItem(user.id, { status: "DONE", completedAt: ago(40), reviewedAt: ago(20), reviewStep: 3 });

    await mark(user.auth, item.id, "again").expect(200);
    await prisma.item.update({ where: { id: item.id }, data: { reviewedAt: ago(1.5) } });
    expect(await revisions(user.auth)).toHaveLength(1);

    // Finished again after the last revision, with progress from before.
    await prisma.item.update({ where: { id: item.id }, data: { reviewStep: 4, reviewedAt: ago(20), completedAt: ago(2) } });
    expect(await revisions(user.auth)).toHaveLength(1);
  });

  it("leaves unfinished items, checkpoints and problems with their own revisit alone", async () => {
    const user = await makeUser();
    await makeItem(user.id, { status: "IN_PROGRESS" });
    await makeItem(user.id, { status: "DONE", completedAt: ago(5), type: "checkpoint" });
    await makeItem(user.id, { status: "DONE", completedAt: ago(5), type: "problem", data: { practiceId: "two-sum" } });
    await prisma.problemState.create({
      data: { userId: user.id, problemId: "two-sum", solvedAt: ago(5), revisitAt: ago(-5) },
    });
    expect(await revisions(user.auth)).toEqual([]);
  });

  it("lists the three longest overdue", async () => {
    const user = await makeUser();
    const made = [];
    for (const days of [2, 9, 4, 6]) made.push(await makeItem(user.id, { status: "DONE", completedAt: ago(days) }));
    expect((await revisions(user.auth)).map((s) => s.itemId)).toEqual([made[1]!.id, made[3]!.id, made[2]!.id]);
  });

  it("only marks the owner's finished items", async () => {
    const user = await makeUser();
    const other = await makeUser();
    const done = await makeItem(user.id, { status: "DONE", completedAt: ago(2) });
    const open = await makeItem(user.id, { status: "NOT_STARTED" });

    await mark(other.auth, done.id, "got").expect(404);
    await mark(user.auth, open.id, "got").expect(409);
    await mark(user.auth, done.id, "maybe").expect(400);
  });
});
