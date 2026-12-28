import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";
import request from "supertest";
import { randomUUID } from "node:crypto";

const aiPost = vi.hoisted(() => vi.fn());
vi.mock("../src/lib/aiClient.js", () => ({ default: { post: aiPost } }));

const { default: app } = await import("../src/app.js");
const { default: prisma } = await import("../src/lib/prisma.js");
const { buildReportHtml } = await import("../src/services/reportPdf.service.js");
const { default: engine } = await import(
  "../src/services/session-summary/sessionSummary.engine.js"
);

const MANY_SKILLS = ["React", "Node.js", "SQL", "Docker", "AWS", "Redis"];

let ai: { score: number; complete: boolean };

const question = (n: number) => ({
  questionText: `Question ${n}?`,
  questionType: "THEORY" as const,
  difficulty: "medium" as const,
  skillTags: ["React"],
});

afterAll(async () => {
  await prisma.$disconnect();
});

beforeEach(() => {
  ai = { score: 7, complete: false };
  let asked = 1;
  aiPost.mockReset();
  aiPost.mockImplementation(async (url: string) => {
    const { score } = ai;
    if (url === "/generate-question") return { data: { question: question(1) } };
    if (url === "/evaluate-answer") {
      return {
        data: {
          evaluation: {
            technical: score,
            depth: score,
            communication: score,
            relevance: score,
          },
          feedback: {
            strengths: ["clear"],
            weaknesses: ["shallow"],
            improvements: ["more"],
          },
        },
      };
    }
    if (url === "/generate-next-question") {
      return {
        data: ai.complete
          ? { interview_complete: true, decision: "PASS", skill_graph: {} }
          : {
              interview_complete: false,
              question: question(++asked),
              skill_graph: {},
            },
      };
    }
    return {
      data: { strengths: ["a"], weaknesses: ["b"], improvement_plan: ["c"] },
    };
  });
});

async function makeUser() {
  const user = await prisma.user.create({
    data: {
      email: `${randomUUID()}@example.test`,
      password: "x",
      isEmailVerified: true,
    },
  });
  const token = jwt.sign({ id: user.id }, process.env.ACCESS_TOKEN_SECRET!);
  return { id: user.id, auth: { Authorization: `Bearer ${token}` } };
}

async function startInterview(jdSkills = MANY_SKILLS) {
  const user = await makeUser();
  const resume = await prisma.resume.create({
    data: {
      userId: user.id,
      title: "CV",
      filePath: "x",
      extractedText: "x",
      parsedData: { skills: ["React"] },
    },
  });
  const jd = await prisma.jobDescription.create({
    data: {
      userId: user.id,
      title: "JD",
      rawText: "x",
      parsedData: { skills: jdSkills },
    },
  });
  const res = await request(app)
    .post("/api/interview/start-interview")
    .set(user.auth)
    .send({ resumeId: resume.id, jdId: jd.id, difficulty: "medium" })
    .expect(201);
  return { user, sessionId: res.body.Data.sessionId as string };
}

type Started = Awaited<ReturnType<typeof startInterview>>;

const answer = (s: Started, questionNumber = 1, answerText = "My answer") =>
  request(app)
    .post("/api/interview/answer")
    .set(s.user.auth)
    .send({ sessionId: s.sessionId, questionNumber, answerText });

const end = (s: Started, auth = s.user.auth) =>
  request(app).post(`/api/interview/${s.sessionId}/end`).set(auth);

const finalReport = (s: Started, auth = s.user.auth) =>
  request(app).post(`/api/report/${s.sessionId}/final-report`).set(auth);

async function expectFinished(sessionId: string, questionNumber: number) {
  const filter = { sessionId, questionNumber };
  expect(await prisma.interviewAnswer.count({ where: filter })).toBe(1);
  expect(await prisma.interviewEvaluation.count({ where: filter })).toBe(1);

  const session = await prisma.interviewSession.findUniqueOrThrow({
    where: { id: sessionId },
    include: { sessionSummary: true },
  });
  expect(session.completed).toBe(true);
  expect(session.endedAt).not.toBeNull();
  expect(session.sessionSummary).not.toBeNull();
}

describe("what gets stored", () => {
  const stored = (s: Started) => ({
    where: { sessionId: s.sessionId, questionNumber: 1 },
  });

  it("saves an answer holding a NUL character", async () => {
    const s = await startInterview();

    await answer(s, 1, "a\u0000b").expect(200);

    const saved = await prisma.interviewAnswer.findFirstOrThrow(stored(s));
    expect(saved).toMatchObject({ answerText: "ab", answerLength: 2 });
  });

  it("saves feedback whose lists are missing or a single string", async () => {
    const s = await startInterview();
    const usual = aiPost.getMockImplementation()!;
    aiPost.mockImplementation(async (url: string, ...rest: unknown[]) => {
      const response = await usual(url, ...rest);
      if (url === "/evaluate-answer") {
        response.data.feedback = { strengths: "Clear" };
      }
      return response;
    });

    await answer(s).expect(200);

    const saved = await prisma.interviewEvaluation.findFirstOrThrow(stored(s));
    expect(saved).toMatchObject({ strengths: ["Clear"], weaknesses: [] });
  });
});

describe("interviews that end on their own", () => {
  it("keeps the last answer and creates a summary when the AI ends it", async () => {
    const s = await startInterview();
    ai.complete = true;

    const res = await answer(s).expect(200);

    expect(res.body.data).toMatchObject({
      interviewComplete: true,
      decision: "PASS",
    });
    await expectFinished(s.sessionId, 1);

    // Calling /end afterwards must still succeed.
    const ended = await end(s).expect(200);
    expect(ended.body.summary.sessionId).toBe(s.sessionId);
  });

  it("keeps the last answer at the question limit", async () => {
    const s = await startInterview();
    await prisma.interviewSession.update({
      where: { id: s.sessionId },
      data: { totalQuestions: 10 },
    });
    await prisma.interviewQuestion.create({ data: {
      sessionId: s.sessionId,
      questionNumber: 10,
      roleCategory: "general",
      ...question(10),
    } });

    const res = await answer(s, 10).expect(200);

    expect(res.body.data.reason).toBe("MAX_QUESTIONS_REACHED");
    await expectFinished(s.sessionId, 10);
  });

  it("ends on the third low score in a row, counting the current answer", async () => {
    const s = await startInterview();
    ai.score = 1;

    await answer(s, 1).expect(200);
    await answer(s, 2).expect(200);
    const res = await answer(s, 3).expect(200);

    expect(res.body.data.reason).toBe("LOW_SCORE_STREAK");
    await expectFinished(s.sessionId, 3);
  });

  it("keeps the last answer when skill coverage is reached", async () => {
    const s = await startInterview(["React"]);

    const res = await answer(s).expect(200);

    expect(res.body.data.reason).toBe("SKILL_COVERAGE_COMPLETE");
    await expectFinished(s.sessionId, 1);
  });
});

describe("answer and end validation", () => {
  it("ends an interview with no answers, without a summary or report", async () => {
    const s = await startInterview();

    const ended = await end(s).expect(200);

    expect(ended.body.summary).toBeNull();
    await finalReport(s).expect(400);
  });

  it("rejects a repeated answer to an earlier question", async () => {
    const s = await startInterview();
    await answer(s, 1).expect(200);
    await answer(s, 1).expect(409);
  });

  it("still accepts the newest question if the question count lagged", async () => {
    const s = await startInterview();
    await answer(s, 1).expect(200);
    await prisma.interviewSession.update({
      where: { id: s.sessionId },
      data: { totalQuestions: 1 },
    });
    await answer(s, 2).expect(200);
  });

  it("answers an empty submission with 400, not 401", async () => {
    const s = await startInterview();
    await answer(s, 1, "").expect(400);
  });

  it("will not report on an interview that is still running", async () => {
    const s = await startInterview();
    await answer(s).expect(200);
    await finalReport(s).expect(400);
  });
});

describe("ownership", () => {
  it("hides another user's session from every session route", async () => {
    const s = await startInterview();
    ai.complete = true;
    await answer(s).expect(200);
    await finalReport(s).expect(200);

    const other = await makeUser();
    aiPost.mockClear();

    await finalReport(s, other.auth).expect(404);
    await request(app)
      .get(`/api/report/${s.sessionId}/final-report/pdf`)
      .set(other.auth)
      .expect(404);
    await request(app)
      .post(`/api/session-summary/interview/${s.sessionId}/complete`)
      .set(other.auth)
      .expect(404);
    await end(s, other.auth).expect(404);
    await request(app)
      .get(`/api/interview/${s.sessionId}`)
      .set(other.auth)
      .expect(404);
    expect(aiPost).not.toHaveBeenCalled();
  });

  it("lists only the caller's sessions on /api/session-summary", async () => {
    const mine = await startInterview();
    await startInterview();

    const res = await request(app)
      .get("/api/session-summary")
      .set(mine.user.auth)
      .expect(200);

    expect(res.body.data.map((x: { id: string }) => x.id)).toEqual([
      mine.sessionId,
    ]);
  });
});

describe("reports", () => {
  it("sends the session summary to the AI service", async () => {
    const s = await startInterview();
    ai.complete = true;
    await answer(s).expect(200);

    await finalReport(s).expect(200);

    const call = aiPost.mock.calls.find(([url]) => url === "/final-report")!;
    expect(call[1].sessionSummary).toMatchObject({ sessionId: s.sessionId });
    expect(call[1].sessionSummary).not.toHaveProperty("codingAvg");
  });

  it("escapes user and model text in the PDF HTML", () => {
    const attack = '<img src=x onerror="alert(1)">';
    const html = buildReportHtml(
      {
        strengths: [attack],
        weaknesses: [attack],
        improvement_plan: [attack],
        technical_depth_feedback: attack,
        communication_feedback: attack,
      },
      {
        overallScore: 50,
        technicalAvg: 5,
        depthAvg: 5,
        communicationAvg: 5,
        relevanceAvg: 5,
      },
      [{ question: attack, answer: attack, score: 5, missing: [attack] }],
      { category: attack, startedAt: new Date(), timeZone: attack },
    );

    expect(html).not.toContain("<img");
    expect(html).not.toContain("<script");
    expect(html).toContain("&lt;img src=x");
  });

  it("says in the PDF which interview it was, when, and each score", () => {
    const html = (timeZone?: string) =>
      buildReportHtml(
        {},
        {},
        [
          { question: "Q1", answer: "A1", score: 7, missing: [] },
          { question: "Q2", answer: "", score: null, missing: [] },
        ],
        { category: "behavioral", startedAt: new Date("2026-12-24T20:00:00Z"), timeZone },
      );
    expect(html("Asia/Kolkata")).toContain("Behavioral interview, 25 Dec 2026, 01:30 GMT+5:30");
    expect(html("Nowhere/Else")).toContain("24 Dec 2026, 20:00 UTC");
    expect(html()).toContain("Question 1, 7 / 10<");
    expect(html()).toContain("Question 2<");
    expect(html()).not.toContain("<p></p>");
  });

  it("scores a theory-only interview out of 100", () => {
    const result = engine.computeSessionSummary({
      evaluations: [
        {
          technical: 10,
          depth: 10,
          communication: 10,
          relevance: 10,
          skillTags: [],
        },
      ],
      questions: [{ type: "THEORY", skillTags: [] }],
      skillGraph: [],
      jdSkills: [],
    });

    expect(result.overallScore).toBeCloseTo(100);
  });
});
