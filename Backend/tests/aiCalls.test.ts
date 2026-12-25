import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import { randomUUID } from "node:crypto";

const aiPost = vi.hoisted(() => vi.fn());
vi.mock("../src/lib/aiClient.js", () => ({ default: { post: aiPost } }));

const { default: app } = await import("../src/app.js");
const { default: prisma } = await import("../src/lib/prisma.js");
const { countAiRequest } = await import("../src/services/aiUsage.service.js");

const TEXT = "We look for a Kotlin developer who knows caching. ".repeat(4).trim();
const JD = { role: "Android", topics: [], requiredSkills: ["Kotlin"] };
const RESUME = { name: "Ada", skills: ["Kotlin"], experience: [], projects: [], education: [] };
const MATCH = {
  matchPercentage: 50,
  strengthAreas: [],
  missingSkills: [],
  strength_areas: [],
  missing_skills: [],
  improvement_suggestions: [],
};

// Slow enough for a second request to arrive meanwhile.
const later = (data: object) =>
  new Promise((resolve) => setTimeout(() => resolve({ data }), 150));

beforeAll(async () => {
  await mongoose.connect(process.env.LOCAL_URL_Mongo!);
});
beforeEach(() => {
  aiPost.mockReset();
  aiPost.mockImplementation((url: string) =>
    later(
      url === "/parse-jd" ? JD : url === "/parse-resume" ? RESUME : MATCH,
    ),
  );
});
afterAll(async () => {
  await mongoose.disconnect();
  await prisma.$disconnect();
});

const makeUser = async () => {
  const user = await prisma.user.create({
    data: { email: `${randomUUID()}@example.test`, password: "x", isEmailVerified: true },
  });
  const token = jwt.sign({ id: user.id }, process.env.ACCESS_TOKEN_SECRET!);
  const jd = await prisma.jobDescription.create({
    data: { userId: user.id, title: "Kotlin role", rawText: TEXT },
  });
  const resume = await prisma.resume.create({
    data: { userId: user.id, title: "CV", filePath: "x", extractedText: TEXT },
  });
  const auth = { Authorization: `Bearer ${token}` };
  const ai = (path: string, body: object) =>
    request(app).post(`/api/ai/${path}`).set(auth).send(body);
  return { id: user.id, auth, jd, resume, ai };
};
type User = Awaited<ReturnType<typeof makeUser>>;

const calls = (url: string) => aiPost.mock.calls.filter(([u]) => u === url).length;
const analyze = async ({ ai, jd, resume }: User) => {
  await ai("parse-jd", { jdId: jd.id }).expect(200);
  await ai("parse-resume", { resumeId: resume.id }).expect(200);
};

describe("analyses", () => {
  it("are paid for once when asked twice at once", async () => {
    const user = await makeUser();
    const { ai, jd, resume } = user;
    const twice = (path: string, body: object) =>
      Promise.all([ai(path, body).expect(200), ai(path, body).expect(200)]);

    await twice("parse-jd", { jdId: jd.id });
    await twice("parse-resume", { resumeId: resume.id });
    await twice("match-resume-jd", { resumeId: resume.id, jdId: jd.id });

    expect(calls("/parse-jd")).toBe(1);
    expect(calls("/parse-resume")).toBe(1);
    expect(calls("/match-resume-jd")).toBe(1);
    expect(await prisma.resumeJDMatch.count({ where: { userId: user.id } })).toBe(1);
  });

  it("belong to one account, and take ids only", async () => {
    const owner = await makeUser();
    await analyze(owner);
    const ids = { resumeId: owner.resume.id, jdId: owner.jd.id };
    await owner.ai("match-resume-jd", ids).expect(200);

    const other = await makeUser();
    await analyze(other);
    await other.ai("match-resume-jd", ids).expect(404);
    await other.ai("match-resume-jd", { resumeId: { not: "" }, jdId: { not: "" } }).expect(400);
    await other.ai("parse-jd", {}).expect(400);

    const mine = { resumeId: other.resume.id, jdId: other.jd.id };
    await other.ai("match-resume-jd", mine).expect(200);
    expect(await prisma.resumeJDMatch.findMany({ where: { userId: other.id } })).toMatchObject([mine]);
  });

  it("are thrown away when the job description's text changes", async () => {
    const user = await makeUser();
    await analyze(user);
    await user.ai("match-resume-jd", { resumeId: user.resume.id, jdId: user.jd.id }).expect(200);
    const edit = (body: object) =>
      request(app).patch(`/api/jd/${user.jd.id}`).set(user.auth).send(body);

    await edit({ title: "Another title", rawText: TEXT }).expect(200);
    const same = await prisma.jobDescription.findUniqueOrThrow({ where: { id: user.jd.id } });
    expect(same.parsedData).toMatchObject(JD);
    expect(same.roleCategory).toBe("Android");

    await edit({ rawText: `${TEXT} And testing.` }).expect(200);
    const changed = await prisma.jobDescription.findUniqueOrThrow({ where: { id: user.jd.id } });
    expect(changed.parsedData).toBeNull();
    expect(changed.roleCategory).toBeNull();
    expect(await prisma.resumeJDMatch.count({ where: { userId: user.id } })).toBe(0);

    await user.ai("parse-jd", { jdId: user.jd.id }).expect(200);
    expect(calls("/parse-jd")).toBe(2);
  });

  it("are not kept for a text that changed meanwhile", async () => {
    const user = await makeUser();
    const [res] = await Promise.all([
      user.ai("parse-jd", { jdId: user.jd.id }),
      new Promise((resolve) => setTimeout(resolve, 75)).then(() =>
        prisma.jobDescription.update({ where: { id: user.jd.id }, data: { rawText: "new text" } }),
      ),
    ]);
    expect(res.status).toBe(409);
    const jd = await prisma.jobDescription.findUniqueOrThrow({ where: { id: user.jd.id } });
    expect(jd.parsedData).toBeNull();
  });

  it("keep the text of a job description an interview is using", async () => {
    const user = await makeUser();
    await prisma.interviewSession.create({
      data: {
        userId: user.id,
        jdId: user.jd.id,
        resumeId: user.resume.id,
        roleCategory: "r",
        difficulty: "easy",
      },
    });
    const edit = (body: object) =>
      request(app).patch(`/api/jd/${user.jd.id}`).set(user.auth).send(body);
    await edit({ rawText: `${TEXT} And testing.` }).expect(409);
    await edit({ title: "Only the title" }).expect(200);
  });
});

describe("interview answers", () => {
  it("are scored once when sent twice, and have a longest length", async () => {
    const user = await makeUser();
    const question = {
      question: { questionText: "Q?", questionType: "THEORY", difficulty: "medium", skillTags: ["a"] },
    };
    aiPost.mockImplementation((url: string) =>
      later(
        url === "/generate-question"
          ? question
          : {
              ...question,
              evaluation: { technical: 7, depth: 7, communication: 7, relevance: 7 },
              feedback: { strengths: [], weaknesses: [], improvements: [] },
              nextQuestion: question.question,
            },
      ),
    );
    const started = await request(app)
      .post("/api/interview/mocks")
      .set(user.auth)
      .send({ round: "BEHAVIORAL", difficulty: "medium", durationMinutes: 6 })
      .expect(201);
    const send = (answerText: string) =>
      request(app)
        .post("/api/interview/answer")
        .set(user.auth)
        .send({ sessionId: started.body.data.sessionId, questionNumber: 1, answerText });

    await send("x".repeat(20001)).expect(400);
    const results = await Promise.all([send("first"), send("second")]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  });
});

describe("the daily AI limit", () => {
  // Years apart from real use and from other runs.
  const day = Date.UTC(2100 + Math.floor(Math.random() * 5000), 0, 1);
  const DAY = 24 * 60 * 60 * 1000;

  it("stops one account, then everybody, and starts again the next day", async () => {
    vi.stubEnv("AI_DAILY_LIMIT", "3");
    vi.stubEnv("AI_DAILY_TOTAL_LIMIT", "4");
    const [a, b] = [randomUUID(), randomUUID()];

    const results = await Promise.allSettled([1, 2, 3, 4, 5].map(() => countAiRequest(a, day)));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(3);
    await countAiRequest(b, day);
    await expect(countAiRequest(b, day)).rejects.toMatchObject({
      statusCode: 429,
      code: "AI_DAILY_TOTAL",
    });
    await countAiRequest(a, day + DAY);
    vi.unstubAllEnvs();
    await prisma.aiUsage.deleteMany({ where: { day: { gte: "2100" } } });
  });

  it("covers every route that calls the paid AI", async () => {
    vi.stubEnv("NODE_ENV", "dev");
    vi.stubEnv("AI_DAILY_LIMIT", "1");
    const user = await makeUser();
    await prisma.aiUsage.create({
      data: { key: user.id, day: new Date().toISOString().slice(0, 10), calls: 1 },
    });
    const paths = [
      "/api/ai/parse-jd",
      "/api/ai/parse-resume",
      "/api/ai/match-resume-jd",
      "/api/interview/start-interview",
      "/api/interview/mocks",
      "/api/interview/answer",
      "/api/report/x/final-report",
    ];
    for (const path of paths) {
      const res = await request(app).post(path).set(user.auth).send({});
      expect(res.status, path).toBe(429);
      expect(res.body.message).toMatch(/today's limit/);
    }
    vi.unstubAllEnvs();
    expect(aiPost).not.toHaveBeenCalled();
  });
});
