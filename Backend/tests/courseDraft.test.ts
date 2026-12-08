import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import { randomUUID } from "node:crypto";

const aiPost = vi.fn();
vi.mock("../src/lib/aiClient.js", () => ({ default: { post: aiPost } }));

const { default: app } = await import("../src/app.js");
const { default: prisma } = await import("../src/lib/prisma.js");

beforeAll(async () => {
  await mongoose.connect(process.env.LOCAL_URL_Mongo!);
});

afterAll(async () => {
  await mongoose.disconnect();
  await prisma.$disconnect();
});

type Auth = Record<string, string>;
type Item = { id: string; type: string; title: string };

async function makeUser() {
  const user = await prisma.user.create({
    data: { email: `${randomUUID()}@example.test`, password: "x", isEmailVerified: true },
  });
  const token = jwt.sign({ id: user.id }, process.env.ACCESS_TOKEN_SECRET!);
  return { auth: { Authorization: `Bearer ${token}` } as Auth };
}

// A course of the learner's own with one lesson, one quiz and one problem.
async function ownCourse(auth: Auth) {
  const { id } = (
    await request(app).post("/api/courses/import").set(auth).send({
      course: { name: "Heaps course" },
      groups: [
        {
          title: "Heaps",
          items: [
            { type: "lesson", title: "Lesson: Heaps", text: "Old text" },
            { type: "quiz", title: "Quiz", questions: [{ q: "1+1?", options: ["1", "2"], answer: 2 }] },
            { type: "problem", title: "Kth largest" },
          ],
        },
      ],
    }).expect(201)
  ).body.data;
  const course = (await request(app).get(`/api/courses/${id}`).set(auth).expect(200)).body.data;
  const items = course.modules[0].items as Item[];
  const find = (type: string) => items.find((i) => i.type === type)!;
  return { lesson: find("lesson"), quiz: find("quiz"), problem: find("problem") };
}

describe("POST /api/courses/items/:id/draft", () => {
  it("drafts a lesson without saving it, cleaning the AI's output", async () => {
    const { auth } = await makeUser();
    const { lesson } = await ownCourse(auth);
    aiPost.mockResolvedValueOnce({
      data: {
        minutes: 12,
        intro: "Heaps keep the smallest item on top.",
        blocks: [
          { t: "h", text: "The idea" },
          { t: "code", lang: "Rust", text: "heap.push(1)" },
        ],
      },
    });

    const draft = (await request(app).post(`/api/courses/items/${lesson.id}/draft`).set(auth).expect(200)).body.data;
    expect(draft).toMatchObject({ type: "lesson", title: "Lesson: Heaps", minutes: 12, intro: "Heaps keep the smallest item on top." });
    expect(draft.blocks).toEqual([
      { t: "h", text: "The idea" },
      { t: "code", lang: "text", text: "heap.push(1)" },
    ]);
    expect(aiPost).toHaveBeenLastCalledWith(
      "/write-lesson",
      expect.objectContaining({ topic: "Lesson: Heaps", groupTitle: "Heaps", courseTitle: "Heaps course", kind: "lesson" }),
      expect.anything(),
    );

    // Nothing was saved.
    const saved = (await request(app).get(`/api/courses/items/${lesson.id}/content`).set(auth).expect(200)).body.data;
    expect(saved.blocks).toEqual([{ t: "p", text: "Old text" }]);
  });

  it("drafts a quiz with answers numbered from 1", async () => {
    const { auth } = await makeUser();
    const { quiz } = await ownCourse(auth);
    aiPost.mockResolvedValueOnce({
      data: { questions: [{ q: "Top of a min-heap?", options: ["Largest", "Smallest"], answer: 1, why: "It is a min-heap." }] },
    });
    const draft = (await request(app).post(`/api/courses/items/${quiz.id}/draft`).set(auth).expect(200)).body.data;
    expect(draft).toEqual({
      type: "quiz",
      title: "Quiz",
      questions: [{ q: "Top of a min-heap?", options: ["Largest", "Smallest"], answer: 2, why: "It is a min-heap." }],
    });
  });

  it("answers 502 when the AI fails or writes something unusable", async () => {
    const { auth } = await makeUser();
    const { lesson, quiz } = await ownCourse(auth);
    aiPost.mockRejectedValueOnce(new Error("down"));
    await request(app).post(`/api/courses/items/${lesson.id}/draft`).set(auth).expect(502);
    aiPost.mockResolvedValueOnce({ data: { blocks: [] } });
    await request(app).post(`/api/courses/items/${lesson.id}/draft`).set(auth).expect(502);
    aiPost.mockResolvedValueOnce({ data: { questions: [{ q: "x", options: ["a"], answer: 0 }] } });
    await request(app).post(`/api/courses/items/${quiz.id}/draft`).set(auth).expect(502);
  });

  it("is only for the owner's lessons and quizzes", async () => {
    const { auth } = await makeUser();
    const { lesson, problem } = await ownCourse(auth);
    const other = await makeUser();
    aiPost.mockClear();
    await request(app).post(`/api/courses/items/${lesson.id}/draft`).set(other.auth).expect(404);
    await request(app).post(`/api/courses/items/${problem.id}/draft`).set(auth).expect(400);
    await request(app).post(`/api/courses/items/${lesson.id}/draft`).expect(401);
    expect(aiPost).not.toHaveBeenCalled();
  });

  it("refuses an item that still follows a ready-made course", async () => {
    const { auth } = await makeUser();
    const { id } = (await request(app).post("/api/courses").set(auth).send({ curriculum: "dsa" }).expect(201)).body.data;
    const course = (await request(app).get(`/api/courses/${id}`).set(auth).expect(200)).body.data;
    const lesson = (course.modules[0].items as Item[]).find((i) => i.type === "lesson")!;
    const res = await request(app).post(`/api/courses/items/${lesson.id}/draft`).set(auth);
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.status).toBeLessThan(500);
  });
});
