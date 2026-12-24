import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";
import request from "supertest";
import { randomUUID } from "node:crypto";

const aiPost = vi.hoisted(() => vi.fn());
vi.mock("../src/lib/aiClient.js", () => ({ default: { post: aiPost } }));

const { default: app } = await import("../src/app.js");
const { default: prisma } = await import("../src/lib/prisma.js");

afterAll(async () => {
  await prisma.$disconnect();
});

const good = {
  correctness: 9,
  structure: 8,
  accessibility: 8,
  requirements: [true, true, true, true],
  strengths: ["clear"],
  problems: [],
};

beforeEach(() => {
  aiPost.mockReset();
  aiPost.mockResolvedValue({ data: good });
});

async function makeUser() {
  const user = await prisma.user.create({
    data: { email: `${randomUUID()}@example.test`, password: "x", isEmailVerified: true },
  });
  const token = jwt.sign({ id: user.id }, process.env.ACCESS_TOKEN_SECRET!);
  return { id: user.id, auth: { Authorization: `Bearer ${token}` } };
}

const submit = (auth: { Authorization: string }) =>
  request(app)
    .post("/api/frontend/counter/submissions")
    .set(auth)
    .send({ mode: "PRACTICE", code: "function App() {}", timeTakenSeconds: 30 });

describe("frontend round", () => {
  it("records a pass and keeps a miss in the backlog until it is passed", async () => {
    const user = await makeUser();
    const backlog = () => prisma.backlogEntry.findFirst({ where: { userId: user.id } });

    aiPost.mockResolvedValueOnce({ data: { ...good, requirements: [true, false] } });
    const missed = await submit(user.auth).expect(201);
    expect(missed.body.data.solved).toBe(false);
    expect(missed.body.data.review.requirements.map((r: { met: boolean }) => r.met)).toEqual([true, false, false, false]);
    expect(await backlog()).toMatchObject({ sourceRef: "react:counter", status: "OPEN" });

    const passed = await submit(user.auth).expect(201);
    expect(passed.body.data.solved).toBe(true);
    expect((await backlog())!.status).toBe("CLEARED");

    const list = await request(app).get("/api/frontend").set(user.auth).expect(200);
    expect(list.body.data[0]).toMatchObject({ id: "counter", attempts: 2, solved: true });
  });

  it("keeps the review of an interview with its code", async () => {
    const user = await makeUser();
    aiPost.mockResolvedValueOnce({ data: { ...good, requirements: [true, false], problems: ["no labels"] } });
    const { attemptId } = (
      await request(app)
        .post("/api/frontend/counter/submissions")
        .set(user.auth)
        .send({ mode: "INTERVIEW", code: "function App() {}", timeTakenSeconds: 30 })
        .expect(201)
    ).body.data;

    const saved = (await request(app).get(`/api/problems/attempts/${attemptId}`).set(user.auth).expect(200)).body.data;
    expect(saved).toMatchObject({
      kind: "react", problemId: "counter", code: "function App() {}", solved: false,
      followUps: null, review: { correctness: 9, problems: ["no labels"] },
    });
    expect(saved.review.requirements.map((r: { met: boolean }) => r.met)).toEqual([true, false, false, false]);
    expect(saved.review.requirements[0].text).toBeTruthy();

    const list = (await request(app).get("/api/problems/interviews").set(user.auth).expect(200)).body.data;
    expect(list[0]).toMatchObject({ id: attemptId, kind: "react", followUps: 0, testsPassed: 1 });
    const task = (await request(app).get("/api/frontend/counter").set(user.auth).expect(200)).body.data;
    expect(task.attempts.map((a: { id: string }) => a.id)).toEqual([attemptId]);
  });

  it("rejects a malformed review without recording an attempt", async () => {
    const user = await makeUser();
    aiPost.mockResolvedValueOnce({ data: { correctness: "great" } });

    await submit(user.auth).expect(502);

    expect(await prisma.attempt.count({ where: { userId: user.id } })).toBe(0);
  });

  it("needs a signed-in user and a real task", async () => {
    const { auth } = await makeUser();
    await request(app).get("/api/frontend").expect(401);
    await request(app).get("/api/frontend/nope").set(auth).expect(404);
  });
});
