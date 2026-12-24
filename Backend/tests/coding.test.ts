import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";
import request from "supertest";
import { randomUUID } from "node:crypto";

const aiPost = vi.hoisted(() => vi.fn());
vi.mock("../src/lib/aiClient.js", () => ({ default: { post: aiPost } }));

const { default: app } = await import("../src/app.js");
const { default: prisma } = await import("../src/lib/prisma.js");
const { findProblem } = await import("../src/data/problems.js");

afterAll(async () => {
  await prisma.$disconnect();
});

beforeEach(() => {
  aiPost.mockReset();
  aiPost.mockImplementation(async (url: string) =>
    url === "/code-followups"
      ? { data: { questions: ["What is the complexity?", "What about empty input?"] } }
      : {
          data: {
            evaluation: { technical: 8, depth: 7, communication: 8, relevance: 9 },
            feedback: { strengths: [], weaknesses: ["brief"], improvements: [] },
          },
        },
  );
});

type Auth = Record<string, string>;

async function makeUser() {
  const user = await prisma.user.create({
    data: { email: `${randomUUID()}@example.test`, password: "x", isEmailVerified: true },
  });
  const token = jwt.sign({ id: user.id }, process.env.ACCESS_TOKEN_SECRET!);
  return { id: user.id, auth: { Authorization: `Bearer ${token}` } as Auth };
}

const PROBLEM = findProblem("two-sum")!;
const RIGHT = PROBLEM.hidden.map((t) => ({ value: t.expected, ms: 1 }));

const submit = (auth: Auth, outputs: object[], mode = "PRACTICE") =>
  request(app)
    .post("/api/problems/two-sum/attempts")
    .set(auth)
    .send({ mode, language: "javascript", code: "function twoSum(){}", timeTakenSeconds: 60, outputs })
    .expect(201);

const backlog = (userId: string) => prisma.backlogEntry.findMany({ where: { userId } });

describe("coding problems", () => {
  it("never sends solutions, hints or hidden answers up front", async () => {
    const { auth } = await makeUser();

    const detail = await request(app).get("/api/problems/two-sum").set(auth).expect(200);
    const inputs = await request(app).get("/api/problems/two-sum/hidden-inputs").set(auth).expect(200);

    expect(detail.body.data).not.toHaveProperty("solution");
    expect(detail.body.data).not.toHaveProperty("hidden");
    expect(detail.body.data.hints).toEqual([]);
    expect(inputs.body.data.inputs).toEqual(PROBLEM.hidden.map((t) => t.args));
    expect(JSON.stringify(inputs.body)).not.toContain("expected");
    await request(app).get("/api/problems/nope").set(auth).expect(404);
    await request(app).get("/api/problems").expect(401);
  });

  it("grades on the server, schedules a revisit and records the solve", async () => {
    const user = await makeUser();

    const res = await submit(user.auth, RIGHT);

    expect(res.body.data).toMatchObject({ solved: true, testsPassed: 5, testsTotal: 5 });
    const list = await request(app).get("/api/problems").set(user.auth).expect(200);
    const row = list.body.data.find((p: { id: string }) => p.id === "two-sum");
    expect(row).toMatchObject({ solved: true, attempts: 1 });
    const days = (new Date(row.revisitAt).getTime() - Date.now()) / 86400000;
    expect(days).toBeGreaterThan(3.9);
    expect(days).toBeLessThan(4.1);
    expect(await backlog(user.id)).toEqual([]);
    const activity = await request(app).get("/api/activity").set(user.auth).expect(200);
    expect(activity.body.data[0]).toMatchObject({ type: "PROBLEM_SOLVED" });
  });

  it("puts a failed or hinted solve in the backlog and clears it on a clean one", async () => {
    const user = await makeUser();
    const wrong = RIGHT.map((o, i) => (i === 0 ? { error: "boom", ms: 1 } : o));

    const failed = await submit(user.auth, wrong);
    expect(failed.body.data).toMatchObject({ solved: false, testsPassed: 4 });
    expect(failed.body.data.results[0]).toMatchObject({ passed: false, error: "boom" });
    expect((await backlog(user.id))[0]).toMatchObject({ source: "PRACTICE", status: "OPEN" });

    await request(app).post("/api/problems/two-sum/hints").set(user.auth).send({ mode: "PRACTICE" }).expect(200);
    await submit(user.auth, RIGHT);
    expect((await backlog(user.id))[0].status).toBe("OPEN");

    await submit(user.auth, RIGHT);
    expect((await backlog(user.id))[0].status).toBe("CLEARED");
  });

  it("says when a solve with help is on the backlog", async () => {
    const user = await makeUser();
    await request(app).post("/api/problems/two-sum/hints").set(user.auth).send({ mode: "PRACTICE" }).expect(200);
    expect((await submit(user.auth, RIGHT)).body.data).toMatchObject({ solved: true, inBacklog: true });
    expect((await submit(user.auth, RIGHT)).body.data).toMatchObject({ solved: true, inBacklog: false });
  });

  it("records nothing when the language could not be loaded", async () => {
    const user = await makeUser();
    for (const error of ["Python could not be loaded. Check your connection.", "The runtime took too long to load"]) {
      const res = await request(app)
        .post("/api/problems/two-sum/attempts")
        .set(user.auth)
        .send({ mode: "INTERVIEW", language: "python", code: "x", timeTakenSeconds: 5, outputs: RIGHT.map(() => ({ error, ms: 0 })) })
        .expect(422);
      expect(res.body.message).toMatch(/nothing was recorded/);
    }
    expect(await prisma.attempt.count({ where: { userId: user.id } })).toBe(0);
    expect(await backlog(user.id)).toEqual([]);
  });

  it("keeps a finished interview with its code, questions and scores", async () => {
    const owner = await makeUser();
    await submit(owner.auth, RIGHT);
    const id = (await submit(owner.auth, RIGHT, "INTERVIEW")).body.data.attemptId;
    const get = (path: string, auth: Auth) => request(app).get(`/api/problems/${path}`).set(auth);

    expect((await get(`attempts/${id}`, owner.auth).expect(200)).body.data).toMatchObject({
      kind: "coding", problemId: "two-sum", title: "Two sum", mode: "INTERVIEW",
      code: "function twoSum(){}", solved: true, followUps: null, review: null,
    });

    await request(app).post(`/api/problems/attempts/${id}/follow-ups`).set(owner.auth).expect(200);
    await request(app)
      .post(`/api/problems/attempts/${id}/follow-ups/0`)
      .set(owner.auth)
      .send({ answerText: "Linear" })
      .expect(200);

    const saved = (await get(`attempts/${id}`, owner.auth).expect(200)).body.data;
    expect(saved.followUps).toEqual([
      { question: "What is the complexity?", answer: "Linear", score: 8, feedback: ["brief"] },
      { question: "What about empty input?" },
    ]);
    const list = (await get("interviews", owner.auth).expect(200)).body.data;
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ id, title: "Two sum", testsPassed: 5, followUps: 2, answered: 1 });

    const other = await makeUser();
    await get(`attempts/${id}`, other.auth).expect(404);
    expect((await get("interviews", other.auth).expect(200)).body.data).toEqual([]);
    await request(app).get("/api/problems/interviews").expect(401);
    await request(app).get(`/api/problems/attempts/${id}`).expect(401);
  });

  it("keeps how each test went with the attempt", async () => {
    const { auth } = await makeUser();
    const outputs = RIGHT.map((o, i) =>
      i === 0 ? { error: "SyntaxError: \0 \ud800 bad", ms: 1 } : i === 1 ? { value: "no", ms: 1 } : o,
    );
    const { attemptId } = (await submit(auth, outputs as typeof RIGHT, "INTERVIEW").expect(201)).body.data;
    const saved = (await request(app).get(`/api/problems/attempts/${attemptId}`).set(auth).expect(200)).body.data;
    expect(saved.results).toEqual([
      { passed: false, error: "SyntaxError:  \ufffd bad" },
      { passed: false, error: "Wrong answer" },
      ...RIGHT.slice(2).map(() => ({ passed: true })),
    ]);
  });

  it("counts short or missing output as failed", async () => {
    const { auth } = await makeUser();
    const res = await submit(auth, RIGHT.slice(0, 2));
    expect(res.body.data).toMatchObject({ solved: false, testsPassed: 2, testsTotal: 5 });
  });

  it("reveals hints one at a time and limits them in interview mode", async () => {
    const { auth } = await makeUser();
    const hint = (mode: string) =>
      request(app).post("/api/problems/two-sum/hints").set(auth).send({ mode });

    expect((await hint("INTERVIEW").expect(200)).body.data.hints).toHaveLength(1);
    await hint("INTERVIEW").expect(400);
    expect((await hint("PRACTICE").expect(200)).body.data.hints).toHaveLength(2);
    await hint("PRACTICE").expect(200);
    await hint("PRACTICE").expect(400);

    const solution = await request(app).post("/api/problems/two-sum/solution").set(auth).expect(200);
    expect(solution.body.data.solution.python).toContain("def two_sum");
  });

  it("reports the complexity of the code with the reference to compare", async () => {
    const { auth } = await makeUser();
    const ask = (body: object, id = "two-sum") =>
      request(app).post(`/api/problems/${id}/complexity`).set(auth).send(body);
    const body = { language: "python", code: "def two_sum(a, b): pass" };
    const answer = { analyzable: true, variables: "n = len(a)", steps: ["one loop", 3], time: "O(n^2)", space: "O(1)" };

    aiPost.mockResolvedValueOnce({ data: answer });
    const res = await ask(body).expect(200);
    expect(res.body.data).toEqual({
      ...answer,
      steps: ["one loop"],
      reference: { time: "O(n)", space: "O(n)" },
    });
    // The statement could name the expected bound, so it is not sent.
    expect(aiPost.mock.calls[0]![1]).toEqual({ ...body, entry: "two_sum" });

    aiPost.mockResolvedValueOnce({ data: { analyzable: false, reason: "The function is empty." } });
    expect((await ask(body).expect(200)).body.data).toEqual({
      analyzable: false,
      reason: "The function is empty.",
    });

    aiPost.mockResolvedValueOnce({ data: { analyzable: true, time: "fast", space: "O(1)" } });
    await ask(body).expect(502);
    aiPost.mockRejectedValueOnce(new Error("down"));
    await ask(body).expect(502);

    await ask({ language: "ruby", code: "x" }).expect(400);
    await ask({ language: "python", code: "" }).expect(400);
    await ask(body, "nope").expect(404);
    await request(app).post("/api/problems/two-sum/complexity").send(body).expect(401);
  });

  it("asks and scores follow-ups for the owner of an interview attempt only", async () => {
    const owner = await makeUser();
    const practice = (await submit(owner.auth, RIGHT)).body.data.attemptId;
    const id = (await submit(owner.auth, RIGHT, "INTERVIEW")).body.data.attemptId;
    const ask = (attempt: string, auth: Auth) =>
      request(app).post(`/api/problems/attempts/${attempt}/follow-ups`).set(auth);

    await ask(practice, owner.auth).expect(400);
    const other = await makeUser();
    await ask(id, other.auth).expect(404);

    await ask(id, owner.auth).expect(200);
    await ask(id, owner.auth).expect(200);
    expect(aiPost).toHaveBeenCalledTimes(1);

    const answered = await request(app)
      .post(`/api/problems/attempts/${id}/follow-ups/0`)
      .set(owner.auth)
      .send({ answerText: "Linear time and space" })
      .expect(200);
    expect(answered.body.data.followUps[0]).toMatchObject({ score: 8, feedback: ["brief"] });

    await request(app)
      .post(`/api/problems/attempts/${id}/follow-ups/0`)
      .set(other.auth)
      .send({ answerText: "x" })
      .expect(404);
  });
});
