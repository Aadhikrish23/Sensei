import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import { randomUUID } from "node:crypto";

vi.mock("../src/lib/aiClient.js", () => ({ default: { post: vi.fn() } }));

const { default: app } = await import("../src/app.js");
const { default: prisma } = await import("../src/lib/prisma.js");
const { CURRICULA } = await import("../src/data/curricula/index.js");
const { LESSONS } = await import("../src/data/curricula/lessons.js");
const { TOPIC_COURSES } = await import("../src/data/curricula/courses.js");

beforeAll(async () => {
  await mongoose.connect(process.env.LOCAL_URL_Mongo!);
});

afterAll(async () => {
  await mongoose.disconnect();
  await prisma.$disconnect();
});

const courses = Object.values(CURRICULA);

describe("every ready-made course", () => {
  it.each(courses.map((c) => [c.id, c] as const))("%s has sound data", (_id, course) => {
    const modules = course.modules();
    expect(modules.length).toBe(course.groups);
    const groupKeys = new Set(modules.map((m) => m.key));
    expect(groupKeys.size).toBe(modules.length);

    // Problem keys are unique course-wide; other keys once per group.
    const problemKeys = modules.flatMap((m) => m.items.filter((i) => i.type === "problem").map((i) => i.key));
    expect(new Set(problemKeys).size).toBe(problemKeys.length);
    expect(problemKeys.length).toBe(course.problems);
    for (const m of modules) {
      const keys = m.items.map((i) => i.key);
      expect(new Set(keys).size, m.key).toBe(keys.length);
      for (const i of m.items) {
        if (i.resourceUrl) expect(i.resourceUrl, i.key).toMatch(/^https:\/\//);
      }
    }

    // "Learn first" names groups of this course and never loops.
    const after = new Map(modules.map((m) => [m.key, m.after ?? []]));
    for (const [key, deps] of after) {
      for (const d of deps) expect(groupKeys.has(d), `${key} -> ${d}`).toBe(true);
    }
    const state = new Map<string, number>();
    const visit = (k: string): void => {
      if (state.get(k) === 2) return;
      expect(state.get(k), `loop through ${k}`).not.toBe(1);
      state.set(k, 1);
      after.get(k)!.forEach(visit);
      state.set(k, 2);
    };
    groupKeys.forEach(visit);
  });

  it("gives group ids that no two courses share", () => {
    const ids = courses.flatMap((c) => c.modules().map((m) => m.key));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has a lesson for every topic group, with quiz answers that point at real options", () => {
    for (const course of TOPIC_COURSES) {
      for (const g of course.groups) expect(Object.hasOwn(course.lessons, g.id), g.id).toBe(true);
    }
    for (const [id, lesson] of Object.entries(LESSONS)) {
      expect(lesson.blocks.length, id).toBeGreaterThan(0);
      expect(lesson.quiz.length, id).toBeGreaterThanOrEqual(3);
      for (const q of lesson.quiz) {
        expect(q.answer, `${id}: ${q.q}`).toBeGreaterThanOrEqual(0);
        expect(q.answer, `${id}: ${q.q}`).toBeLessThan(q.options.length);
      }
      for (const b of lesson.blocks) {
        if (b.t !== "trace") continue;
        for (const s of b.steps) {
          for (const v of Object.values(s.pointers)) {
            expect(v, id).toBeGreaterThanOrEqual(0);
            expect(v, id).toBeLessThan(b.values.length);
          }
        }
      }
    }
  });

  it("has one right answer where a second way also works", () => {
    const options = (question: RegExp) => {
      const found = Object.values(LESSONS).flatMap((l) => l.quiz).find((q) => question.test(q.q))!;
      return { right: found.options[found.answer], all: found.options, q: found.q };
    };
    // Rotating: run every offered way on a real matrix.
    const m = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
    const transpose = (a: number[][]) => a[0].map((_, c) => a.map((row) => row[c]));
    const ways: Record<string, (a: number[][]) => number[][]> = {
      "transpose, then reverse each row": (a) => transpose(a).map((r) => r.reverse()),
      "transpose, then reverse each column": (a) => transpose(a).reverse(),
      "reverse each column, then transpose": (a) => transpose([...a].reverse()),
      "reverse the order of the rows only": (a) => [...a].reverse(),
      "transpose twice": (a) => transpose(transpose(a)),
    };
    const rotate = options(/rotate a square matrix/);
    const clockwise = rotate.all.filter(
      (o) => JSON.stringify(ways[o.toLowerCase()](m)) === JSON.stringify([[7, 4, 1], [8, 5, 2], [9, 6, 3]]),
    );
    expect(clockwise).toEqual([rotate.right]);

    // The missing number: the values alone must not give it.
    const { q } = options(/How does XOR find the missing number/);
    const [, n, list] = /0 to (\d+) with one missing are given as ([\d, ]+)\./.exec(q)!;
    const values = list.split(",").map(Number);
    const missing = Array.from({ length: Number(n) + 1 }, (_, i) => i).filter((i) => !values.includes(i));
    expect(missing).toHaveLength(1);
    expect(values.reduce((a, b) => a ^ b)).not.toBe(missing[0]);
  });

  it("does not give quiz answers away by their place", () => {
    const places = [0, 0, 0, 0];
    for (const lesson of Object.values(LESSONS)) for (const q of lesson.quiz) places[q.answer]++;
    const total = places.reduce((a, b) => a + b, 0);
    for (const n of places) expect(n / total, String(places)).toBeLessThan(0.35);
  });

  it("does not give quiz answers away by their length", () => {
    const questions = Object.values(LESSONS).flatMap((l) => l.quiz);
    const longest = questions.filter((q) =>
      q.options.every((o, i) => i === q.answer || o.length < q.options[q.answer].length),
    );
    expect(longest.length / questions.length).toBeLessThan(0.3);
  });

  it.each(courses.map((c) => [c.id] as const))("%s can be started", async (id) => {
    const user = await prisma.user.create({
      data: { email: `${randomUUID()}@example.test`, password: "x", isEmailVerified: true },
    });
    const auth = { Authorization: `Bearer ${jwt.sign({ id: user.id }, process.env.ACCESS_TOKEN_SECRET!)}` };
    const res = await request(app).post("/api/courses").set(auth).send({ curriculum: id }).expect(201);
    expect(res.body.data.id).toBeTruthy();
    const course = await prisma.course.findUnique({ where: { id: res.body.data.id } });
    expect(course?.curriculum).toBe(id);
    // Its export, lessons included, passes the import file check.
    const file = (await request(app).get(`/api/courses/${res.body.data.id}/export`).set(auth).expect(200)).body.data;
    const imported = await request(app).post("/api/courses/import").set(auth).send(file);
    expect(imported.status, JSON.stringify(imported.body).slice(0, 500)).toBe(201);
  });
});
