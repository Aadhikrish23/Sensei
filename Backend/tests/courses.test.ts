import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import { randomUUID } from "node:crypto";

const aiPost = vi.hoisted(() => vi.fn());
vi.mock("../src/lib/aiClient.js", () => ({ default: { post: aiPost } }));

const { default: app } = await import("../src/app.js");
const { default: prisma } = await import("../src/lib/prisma.js");
const { QuestionLogModel } = await import("../src/models/QuestionLog.js");
const { isPublicAddress, isLinkAlive } = await import(
  "../src/services/linkCheck.service.js"
);

const ROADMAP = {
  modules: [
    {
      title: "Basics",
      items: [
        { title: "Read the docs", type: "learn", resourceUrl: "https://react.dev/learn" },
        { title: "Bad link", type: "weird", resourceUrl: "javascript:alert(1)" },
      ],
    },
    { title: "Hooks", items: [{ title: "Use state", type: "practice", resourceUrl: null }] },
  ],
};

let score = 8;

beforeAll(async () => {
  await mongoose.connect(process.env.LOCAL_URL_Mongo!);
});

afterAll(async () => {
  await mongoose.disconnect();
  await prisma.$disconnect();
});

beforeEach(() => {
  score = 8;
  aiPost.mockReset();
  aiPost.mockImplementation(async (url: string) => {
    if (url === "/generate-roadmap") return { data: ROADMAP };
    if (url === "/generate-module") {
      return { data: { items: [{ title: "Fresh item", type: "learn" }] } };
    }
    if (url === "/evaluate-answer") {
      return {
        data: {
          evaluation: { technical: score, depth: score, communication: score, relevance: score },
          feedback: { strengths: [], weaknesses: ["thin"], improvements: [] },
        },
      };
    }
    return { data: { interview_complete: true, decision: "FAIL", skill_graph: {} } };
  });
});

type Auth = Record<string, string>;

async function makeUser() {
  const user = await prisma.user.create({
    data: { email: `${randomUUID()}@example.test`, password: "x", isEmailVerified: true },
  });
  const token = jwt.sign({ id: user.id }, process.env.ACCESS_TOKEN_SECRET!);
  return { id: user.id, auth: { Authorization: `Bearer ${token}` } as Auth };
}

const NEW_COURSE = { name: "React", track: "TECH", goal: "Interview ready", level: "beginner" };

async function makeCourse(auth: Auth, generate = true) {
  const created = await request(app).post("/api/courses").set(auth).send(NEW_COURSE).expect(201);
  const id = created.body.data.id as string;
  if (!generate) return { id, course: created.body.data };
  const res = await request(app).post(`/api/courses/${id}/roadmap`).set(auth).expect(201);
  return { id, course: res.body.data };
}

const titles = (list: { title: string }[]) => list.map((x) => x.title);

describe("courses", () => {
  it("stores a generated roadmap and does not call the AI again", async () => {
    const user = await makeUser();
    const { id, course } = await makeCourse(user.auth);

    expect(titles(course.modules)).toEqual(["Basics", "Hooks"]);
    expect(course.progress).toEqual({ done: 0, total: 3 });
    expect(course.nextItem.title).toBe("Read the docs");

    await request(app).get(`/api/courses/${id}`).set(user.auth).expect(200);
    await request(app).post(`/api/courses/${id}/roadmap`).set(user.auth).expect(409);
    expect(aiPost).toHaveBeenCalledTimes(1);
  });

  it("drops unsafe links and unknown item types from the AI", async () => {
    const user = await makeUser();
    const { course } = await makeCourse(user.auth);
    const bad = course.modules[0].items[1];

    expect(bad.resourceUrl).toBeNull();
    expect(bad.type).toBe("learn");
  });

  it("keeps the course when generation fails, so it can be retried", async () => {
    const user = await makeUser();
    const { id } = await makeCourse(user.auth, false);
    aiPost.mockResolvedValueOnce({ data: { nonsense: true } });

    await request(app).post(`/api/courses/${id}/roadmap`).set(user.auth).expect(502);
    await request(app).post(`/api/courses/${id}/roadmap`).set(user.auth).expect(201);
  });

  it("edits, reorders and completes items, and records the completion once", async () => {
    const user = await makeUser();
    const { id, course } = await makeCourse(user.auth);
    const [first, second] = course.modules[0].items;
    const patch = (itemId: string, body: object) =>
      request(app).patch(`/api/courses/items/${itemId}`).set(user.auth).send(body);

    await patch(first.id, { resourceUrl: "javascript:alert(1)" }).expect(400);
    await patch(first.id, { title: "Docs", resourceUrl: "https://example.com/a" }).expect(200);
    await patch(second.id, { move: "up" }).expect(200);
    await patch(first.id, { status: "DONE" }).expect(200);
    await patch(first.id, { status: "NOT_STARTED" }).expect(200);
    const res = await patch(first.id, { status: "DONE" }).expect(200);

    expect(titles(res.body.data.modules[0].items)).toEqual(["Bad link", "Docs"]);
    expect(res.body.data.progress.done).toBe(1);

    const activity = await request(app).get("/api/activity").set(user.auth).expect(200);
    expect(activity.body.data).toHaveLength(1);
    expect(activity.body.data[0]).toMatchObject({
      type: "ITEM_COMPLETED",
      detail: { title: "Docs", courseName: "React" },
    });

    const added = await request(app)
      .post(`/api/courses/${id}/modules`)
      .set(user.auth)
      .send({ title: "Extra" })
      .expect(201);
    expect(titles(added.body.data.modules)).toEqual(["Basics", "Hooks", "Extra"]);
  });

  it("regenerates a module without losing progress or other modules", async () => {
    const user = await makeUser();
    const { course } = await makeCourse(user.auth);
    const basics = course.modules[0];
    await request(app)
      .patch(`/api/courses/items/${basics.items[1].id}`)
      .set(user.auth)
      .send({ status: "IN_PROGRESS" })
      .expect(200);

    const res = await request(app)
      .post(`/api/courses/modules/${basics.id}/regenerate`)
      .set(user.auth)
      .expect(200);

    expect(titles(res.body.data.modules[0].items)).toEqual(["Bad link", "Fresh item"]);
    expect(titles(res.body.data.modules[1].items)).toEqual(["Use state"]);
  });

  it("hides courses, modules, items and backlog from other users", async () => {
    const owner = await makeUser();
    const { id, course } = await makeCourse(owner.auth);
    const moduleId = course.modules[0].id;
    const itemId = course.modules[0].items[0].id;
    await request(app).post(`/api/courses/items/${itemId}/flag`).set(owner.auth).expect(201);
    const entry = await prisma.backlogEntry.findFirstOrThrow({ where: { userId: owner.id } });

    const { auth } = await makeUser();
    aiPost.mockClear();

    await request(app).get(`/api/courses/${id}`).set(auth).expect(404);
    await request(app).patch(`/api/courses/${id}`).set(auth).send({ name: "x" }).expect(404);
    await request(app).delete(`/api/courses/${id}`).set(auth).expect(404);
    await request(app).post(`/api/courses/${id}/roadmap`).set(auth).expect(404);
    await request(app).post(`/api/courses/${id}/modules`).set(auth).send({ title: "x" }).expect(404);
    await request(app).patch(`/api/courses/modules/${moduleId}`).set(auth).send({ title: "x" }).expect(404);
    await request(app).delete(`/api/courses/modules/${moduleId}`).set(auth).expect(404);
    await request(app).post(`/api/courses/modules/${moduleId}/regenerate`).set(auth).expect(404);
    await request(app).post(`/api/courses/modules/${moduleId}/items`).set(auth).send({ title: "x" }).expect(404);
    await request(app).patch(`/api/courses/items/${itemId}`).set(auth).send({ status: "DONE" }).expect(404);
    await request(app).delete(`/api/courses/items/${itemId}`).set(auth).expect(404);
    await request(app).post(`/api/courses/items/${itemId}/check-link`).set(auth).expect(404);
    await request(app).post(`/api/courses/items/${itemId}/flag`).set(auth).expect(404);
    await request(app).patch(`/api/backlog/${entry.id}`).set(auth).send({ status: "CLEARED" }).expect(404);
    await request(app).delete(`/api/backlog/${entry.id}`).set(auth).expect(404);
    await request(app).post(`/api/backlog/${entry.id}/retry`).set(auth).send({ answerText: "x" }).expect(404);

    const list = await request(app).get("/api/backlog").set(auth).expect(200);
    expect(list.body.data.entries).toEqual([]);
    expect((await request(app).get("/api/courses").set(auth)).body.data).toEqual([]);
    expect(aiPost).not.toHaveBeenCalled();
  });
});

describe("backlog", () => {
  it("collects a poorly answered mock question and clears it on a good retry", async () => {
    const user = await makeUser();
    const resume = await prisma.resume.create({
      data: { userId: user.id, title: "CV", filePath: "x", extractedText: "x", parsedData: {} },
    });
    const jd = await prisma.jobDescription.create({
      data: { userId: user.id, title: "JD", rawText: "x", parsedData: { skills: [] } },
    });
    const session = await prisma.interviewSession.create({
      data: {
        userId: user.id,
        resumeId: resume.id,
        jdId: jd.id,
        roleCategory: "backend",
        difficulty: "medium",
        totalQuestions: 1,
      },
    });
    await QuestionLogModel.create({
      sessionId: session.id,
      questionNumber: 1,
      questionText: "What is an index?",
      questionType: "THEORY",
      difficulty: "medium",
      skillTags: ["SQL"],
      roleCategory: "backend",
    });

    score = 2;
    await request(app)
      .post("/api/interview/answer")
      .set(user.auth)
      .send({ sessionId: session.id, questionNumber: 1, answerText: "no idea" })
      .expect(200);

    // The scores come back with the session, for the interview screen.
    const shown = await request(app)
      .get(`/api/interview/${session.id}`)
      .set(user.auth)
      .expect(200);
    expect(shown.body.data.evaluations).toEqual([
      expect.objectContaining({ questionNumber: 1, technical: 2, skillTags: ["SQL"] }),
    ]);
    const stranger = await request(app)
      .get(`/api/interview/${session.id}`)
      .set((await makeUser()).auth)
      .expect(404);
    expect(stranger.body.data).toBeUndefined();

    const list = async () =>
      (await request(app).get("/api/backlog?status=OPEN").set(user.auth).expect(200)).body.data;
    const { entries, topics } = await list();
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ source: "MOCK", topic: "SQL", question: "What is an index?" });
    expect(topics).toEqual([{ topic: "SQL", open: 1 }]);

    const retry = () =>
      request(app)
        .post(`/api/backlog/${entries[0].id}/retry`)
        .set(user.auth)
        .send({ answerText: "A structure that speeds up lookups" })
        .expect(200);

    expect((await retry()).body.data.cleared).toBe(false);
    score = 8;
    expect((await retry()).body.data.cleared).toBe(true);
    expect((await list()).entries).toEqual([]);
  });

  it("lists a flagged item once", async () => {
    const user = await makeUser();
    const { course } = await makeCourse(user.auth);
    const itemId = course.modules[0].items[0].id;
    const flag = () =>
      request(app).post(`/api/courses/items/${itemId}/flag`).set(user.auth).expect(201);

    await flag();
    await flag();

    expect(await prisma.backlogEntry.count({ where: { userId: user.id } })).toBe(1);
  });
});

describe("link check", () => {
  it("refuses private, loopback and metadata addresses", async () => {
    for (const address of [
      "127.0.0.1",
      "10.1.2.3",
      "192.168.1.1",
      "172.20.0.1",
      "169.254.169.254",
      "0.0.0.0",
      "::1",
      "fe80::1",
      "fd00::1",
      "::ffff:127.0.0.1",
      "2002:7f00:1::",
    ]) {
      expect(isPublicAddress(address), address).toBe(false);
    }
    expect(isPublicAddress("93.184.215.14")).toBe(true);
    expect(isPublicAddress("2606:4700::6810:84e5")).toBe(true);
  });

  it("never connects to a local server", async () => {
    const { createServer } = await import("node:http");
    let hits = 0;
    const server = createServer((_req, res) => {
      hits++;
      res.end();
    });
    await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
    const { port } = server.address() as { port: number };

    for (const host of ["127.0.0.1", "localhost", "2130706433"]) {
      expect(await isLinkAlive(`http://${host}:${port}/`)).toBe(false);
    }
    expect(hits).toBe(0);
    server.close();
  });
});
