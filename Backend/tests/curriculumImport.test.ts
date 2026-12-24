import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import { randomUUID } from "node:crypto";

const aiPost = vi.hoisted(() => vi.fn());
vi.mock("../src/lib/aiClient.js", () => ({ default: { post: aiPost } }));

const { default: app } = await import("../src/app.js");
const { default: prisma } = await import("../src/lib/prisma.js");
const { textToBlocks } = await import("../src/data/curricula/lessonText.js");

beforeAll(async () => {
  await mongoose.connect(process.env.LOCAL_URL_Mongo!);
});

afterAll(async () => {
  await mongoose.disconnect();
  await prisma.$disconnect();
});

type Auth = Record<string, string>;

async function makeUser() {
  const user = await prisma.user.create({
    data: { email: `${randomUUID()}@example.test`, password: "x", isEmailVerified: true },
  });
  const token = jwt.sign({ id: user.id }, process.env.ACCESS_TOKEN_SECRET!);
  return { id: user.id, auth: { Authorization: `Bearer ${token}` } as Auth };
}

const file = () => ({
  format: "sensei-curriculum",
  version: 1,
  course: { name: "JavaScript in 8 weeks", goal: "Frontend interviews", level: "Beginner" },
  groups: [
    {
      title: "Closures",
      about: "Functions that remember where they were made",
      items: [
        {
          type: "lesson",
          title: "Lesson: Closures",
          intro: "A closure is a function plus the variables it can see.",
          text: "## Why it matters\nCounters and private state.\n\n- one\n- two\n\n```js\nconst f = () => 1;\n```",
        },
        {
          type: "quiz",
          title: "Quiz: Closures",
          questions: [
            { q: "What does a closure keep?", options: ["Nothing", "Its scope"], answer: 2, why: "It keeps its scope." },
            { q: "Pick 1", options: ["1", "2", "3"], answer: 1 },
          ],
        },
        { type: "problem", title: "Counter", url: "https://example.com/counter", difficulty: "medium" },
        { type: "resource", title: "MDN closures", url: "https://developer.mozilla.org/" },
      ],
    },
    {
      title: "Promises",
      checkpoint: false,
      items: [{ type: "practice", title: "Write a sleep()", note: "Use setTimeout" }],
    },
  ],
});

const importFile = (auth: Auth, body: unknown) =>
  request(app).post("/api/courses/import").set(auth).send(body as object);

describe("lesson text", () => {
  it("turns headings, lists, code and paragraphs into blocks", () => {
    const blocks = textToBlocks("# Title\nOne line\nsame para\n\n- a\n* b\n```python\nx = 1\n  y\n```\nEnd");
    expect(blocks).toEqual([
      { t: "h", text: "Title" },
      { t: "p", text: "One line same para" },
      { t: "list", items: ["a", "b"] },
      { t: "code", lang: "python", text: "x = 1\n  y" },
      { t: "p", text: "End" },
    ]);
  });

  it("never produces markup and treats unknown code languages as text", () => {
    const blocks = textToBlocks("```bash\n<script>alert(1)</script>\n```");
    expect(blocks).toEqual([{ t: "code", lang: "text", text: "<script>alert(1)</script>" }]);
  });
});

describe("importing a curriculum", () => {
  it("creates a course with groups, items and checkpoints", async () => {
    const { auth } = await makeUser();
    const res = await importFile(auth, file()).expect(201);
    const course = (await request(app).get(`/api/courses/${res.body.data.id}`).set(auth).expect(200)).body.data;

    expect(course.name).toBe("JavaScript in 8 weeks");
    expect(course.curriculum).toBeNull();
    expect(course.modules.map((m: { title: string }) => m.title)).toEqual(["Closures", "Promises"]);
    const [closures, promises] = course.modules;
    expect(closures.items.map((i: { type: string }) => i.type)).toEqual([
      "lesson", "quiz", "problem", "learn", "checkpoint",
    ]);
    expect(closures.items[2].data).toEqual({ difficulty: "Medium" });
    expect(closures.items[4].data).toEqual({ about: "Functions that remember where they were made" });
    expect(promises.items.map((i: { type: string }) => i.type)).toEqual(["practice"]);
    // It counts the work to get through, as the group pages do.
    expect(course.progress).toEqual({ done: 0, total: 3 });
  });

  it("never sends quiz answers or lesson bodies with the course", async () => {
    const { auth } = await makeUser();
    const { id } = (await importFile(auth, file()).expect(201)).body.data;
    const raw = JSON.stringify((await request(app).get(`/api/courses/${id}`).set(auth)).body);
    expect(raw).not.toContain("It keeps its scope");
    expect(raw).not.toContain("questions");
    expect(raw).not.toContain("Counters and private state");
  });

  it("serves the group's lesson and grades its quiz", async () => {
    const { auth } = await makeUser();
    const { id } = (await importFile(auth, file()).expect(201)).body.data;
    const course = (await request(app).get(`/api/courses/${id}`).set(auth)).body.data;
    const [lessonItem, quizItem] = course.modules[0].items;

    const lesson = (await request(app).get(`/api/courses/items/${lessonItem.id}/lesson`).set(auth).expect(200)).body.data;
    expect(lesson.title).toBe("Lesson: Closures");
    expect(lesson.blocks[0]).toEqual({ t: "h", text: "Why it matters" });
    expect(lesson.blocks.at(-1)).toEqual({ t: "code", lang: "javascript", text: "const f = () => 1;" });
    expect(lesson.quiz).toEqual([
      { q: "What does a closure keep?", options: ["Nothing", "Its scope"] },
      { q: "Pick 1", options: ["1", "2", "3"] },
    ]);

    const failed = (await request(app).post(`/api/courses/items/${quizItem.id}/quiz`).set(auth).send({ answers: [0, 0] }).expect(200)).body.data;
    expect(failed).toMatchObject({ score: 1, total: 2, passed: false });
    const passed = (await request(app).post(`/api/courses/items/${quizItem.id}/quiz`).set(auth).send({ answers: [1, 0] }).expect(200)).body.data;
    expect(passed).toMatchObject({ score: 2, passed: true });
    expect(passed.results[0].why).toBe("It keeps its scope.");

    // Grading keeps the questions, and the quiz cannot be ticked by hand.
    await request(app).patch(`/api/courses/items/${quizItem.id}`).set(auth).send({ status: "NOT_STARTED" }).expect(409);
    await request(app).post(`/api/courses/items/${quizItem.id}/quiz`).set(auth).send({ answers: [1, 0] }).expect(200);
  });

  it("explains what is wrong with a bad file and saves nothing", async () => {
    const { id: userId, auth } = await makeUser();
    const bad = file();
    (bad.groups[0].items[1] as { questions: { answer: number }[] }).questions[0].answer = 5;
    (bad.groups[0].items[2] as { url: string }).url = "javascript:alert(1)";
    const res = await importFile(auth, bad).expect(400);
    expect(res.body.errors).toContain(
      'Group 1 "Closures", item 2 "Quiz: Closures", question 1, answer: The answer must be the number of one of the options, starting at 1',
    );
    expect(res.body.errors).toContain('Group 1 "Closures", item 3 "Counter", url: Links must start with http:// or https://');
    expect(await prisma.course.count({ where: { userId } })).toBe(0);
  });

  it("says in plain words how answers are numbered", async () => {
    const { auth } = await makeUser();
    for (const answer of [0, 1.5, "B"]) {
      const bad = file();
      (bad.groups[0].items[1] as { questions: { answer: unknown }[] }).questions[0].answer = answer;
      const res = await importFile(auth, bad).expect(400);
      expect(res.body.errors, String(answer)).toEqual([
        'Group 1 "Closures", item 2 "Quiz: Closures", question 1, answer: The answer must be the number of one of the options, starting at 1',
      ]);
    }
  });

  it("refuses two lessons in one group and unknown item types", async () => {
    const { auth } = await makeUser();
    const twoLessons = file();
    twoLessons.groups[0].items.push({ type: "lesson", title: "Again", text: "More" } as never);
    await importFile(auth, twoLessons).expect(400);

    const unknown = file();
    unknown.groups[1].items = [{ type: "video", title: "x" } as never];
    await importFile(auth, unknown).expect(400);
  });

  it("needs to be signed in", async () => {
    await importFile({}, file()).expect(401);
  });
});

describe("files written by an AI", () => {
  it("treats null and empty optional fields as not given", async () => {
    const { auth } = await makeUser();
    const body = {
      course: { name: "Nulls", goal: "", level: null },
      groups: [
        {
          title: "G",
          about: null,
          checkpoint: null,
          items: [{ type: "practice", title: "Build X", url: null, note: null, difficulty: "" }],
        },
      ],
    };
    const { id } = (await importFile(auth, body).expect(201)).body.data;
    const course = (await request(app).get(`/api/courses/${id}`).set(auth)).body.data;
    expect(course).toMatchObject({ goal: "Follow my own plan", level: "Any" });
    expect(course.modules[0].items.map((i: { type: string }) => i.type)).toEqual(["practice", "checkpoint"]);
  });

  it("holds lesson text to the block limits, so every export imports again", async () => {
    const { auth } = await makeUser();
    const long = file();
    (long.groups[0].items[0] as { text: string }).text = "x".repeat(4500);
    const res = await importFile(auth, long).expect(400);
    expect(res.body.errors[0]).toContain("paragraph) is too long");

    const emptyCode = file();
    (emptyCode.groups[0].items[0] as { text: string }).text = "Intro\n\n```js\n```";
    const { id } = (await importFile(auth, emptyCode).expect(201)).body.data;
    const exported = (await request(app).get(`/api/courses/${id}/export`).set(auth)).body.data;
    await importFile(auth, exported).expect(201);
  });

  it("keeps a group's description when its checkpoint is off", async () => {
    const { auth } = await makeUser();
    const body = file();
    body.groups[1] = { ...body.groups[1], about: "Async basics", checkpoint: false } as never;
    const { id } = (await importFile(auth, body).expect(201)).body.data;
    const course = (await request(app).get(`/api/courses/${id}`).set(auth)).body.data;
    expect(course.modules[1].about).toBe("Async basics");
    const exported = (await request(app).get(`/api/courses/${id}/export`).set(auth)).body.data;
    expect(exported.groups[1]).toMatchObject({ about: "Async basics", checkpoint: false });
  });

  it("counts a group's lesson and quiz when it has nothing else", async () => {
    const { auth } = await makeUser();
    const body = { course: { name: "Reading" }, groups: [{ title: "Only reading", items: [file().groups[0].items[0], file().groups[0].items[1]] }] };
    const { id } = (await importFile(auth, body).expect(201)).body.data;
    const course = (await request(app).get(`/api/courses/${id}`).set(auth)).body.data;
    expect(course.progress).toEqual({ done: 0, total: 2 });
    await request(app).patch(`/api/courses/items/${course.modules[0].items[0].id}`).set(auth).send({ status: "DONE" }).expect(200);
    expect((await request(app).get(`/api/courses/${id}`).set(auth)).body.data.progress).toEqual({ done: 1, total: 2 });
  });

  it("answers an oversized file with a clear 413", async () => {
    const { auth } = await makeUser();
    const res = await request(app)
      .post("/api/courses/import")
      .set(auth)
      .set("Content-Type", "application/json")
      .send(JSON.stringify({ pad: "x".repeat(3.2 * 1024 * 1024) }));
    expect(res.status).toBe(413);
    expect(res.body.message).toContain("too large");
  });
});

describe("editing an imported course", () => {
  it("keeps written lessons, quizzes and checkpoints when a module is redrawn", async () => {
    const { auth } = await makeUser();
    const { id } = (await importFile(auth, file()).expect(201)).body.data;
    const course = (await request(app).get(`/api/courses/${id}`).set(auth)).body.data;
    aiPost.mockResolvedValueOnce({
      data: { items: [{ title: "Drafted link", type: "learn", resourceUrl: null }] },
    });
    const res = await request(app).post(`/api/courses/modules/${course.modules[0].id}/regenerate`).set(auth);
    const types = (res.body.data?.modules?.[0]?.items ?? []).map((i: { type: string }) => i.type);
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(types).toEqual(expect.arrayContaining(["lesson", "quiz", "checkpoint"]));
    expect(types).not.toContain("problem");
  });
});

describe("exporting a course", () => {
  it("writes a course out so it imports again unchanged", async () => {
    const { auth } = await makeUser();
    const { id } = (await importFile(auth, file()).expect(201)).body.data;
    const exported = (await request(app).get(`/api/courses/${id}/export`).set(auth).expect(200)).body.data;

    expect(exported.format).toBe("sensei-curriculum");
    expect(exported.groups[0].items[1].questions[0]).toEqual({
      q: "What does a closure keep?", options: ["Nothing", "Its scope"], answer: 2, why: "It keeps its scope.",
    });
    expect(exported.groups[0].checkpoint).toBe(true);
    expect(exported.groups[1].checkpoint).toBe(false);

    const again = (await importFile(auth, exported).expect(201)).body.data;
    const twice = (await request(app).get(`/api/courses/${again.id}/export`).set(auth).expect(200)).body.data;
    expect(twice).toEqual(exported);
  });

  it("exports a ready-made course with its lessons and answers", async () => {
    const { auth } = await makeUser();
    const { id } = (await request(app).post("/api/courses").set(auth).send({ curriculum: "dsa" }).expect(201)).body.data;
    const exported = (await request(app).get(`/api/courses/${id}/export`).set(auth).expect(200)).body.data;
    expect(exported.groups).toHaveLength(18);
    expect(exported.groups[0].items[0].type).toBe("lesson");
    expect(exported.groups[0].items[1].questions[0].answer).toBeGreaterThanOrEqual(1);
    // It imports as an ordinary course of the learner's own.
    await importFile(auth, exported).expect(201);
  });

  it("does not export someone else's course", async () => {
    const owner = await makeUser();
    const other = await makeUser();
    const { id } = (await importFile(owner.auth, file()).expect(201)).body.data;
    await request(app).get(`/api/courses/${id}/export`).set(other.auth).expect(404);
    const course = (await request(app).get(`/api/courses/${id}`).set(owner.auth)).body.data;
    await request(app).get(`/api/courses/items/${course.modules[0].items[0].id}/lesson`).set(other.auth).expect(404);
  });
});
