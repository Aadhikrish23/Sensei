import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import { randomUUID } from "node:crypto";

vi.mock("../src/lib/aiClient.js", () => ({ default: { post: vi.fn() } }));

const { default: app } = await import("../src/app.js");
const { default: prisma } = await import("../src/lib/prisma.js");
const { EvaluationLogModel } = await import("../src/models/EvaluationLog.js");

beforeAll(async () => {
  await mongoose.connect(process.env.LOCAL_URL_Mongo!);
});

afterAll(async () => {
  await mongoose.disconnect();
  await prisma.$disconnect();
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

async function makeDocuments(userId: string) {
  const resume = await prisma.resume.create({
    data: { userId, title: "CV", filePath: "x", extractedText: "x" },
  });
  const jd = await prisma.jobDescription.create({
    data: { userId, title: "JD", rawText: "x" },
  });
  return { resume, jd };
}

async function makeAnsweredSession(userId: string) {
  const { resume, jd } = await makeDocuments(userId);
  const session = await prisma.interviewSession.create({
    data: {
      userId,
      resumeId: resume.id,
      jdId: jd.id,
      roleCategory: "backend",
      difficulty: "medium",
    },
  });
  await EvaluationLogModel.create({
    sessionId: session.id,
    questionNumber: 1,
    technical: 8,
    depth: 8,
    communication: 8,
    relevance: 8,
  });
  return session;
}

const activity = (auth: Record<string, string>, query = "") =>
  request(app).get(`/api/activity${query}`).set(auth);

describe("activity log", () => {
  it("records a finished mock once, with its score", async () => {
    const user = await makeUser();
    const session = await makeAnsweredSession(user.id);
    const end = () =>
      request(app).post(`/api/interview/${session.id}/end`).set(user.auth);

    await end().expect(200);
    await end().expect(200);

    const res = await activity(user.auth).expect(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]).toMatchObject({
      type: "MOCK_COMPLETED",
      referenceId: session.id,
      detail: { roleCategory: "backend", score: 80 },
    });
  });

  it("shows each user only their own activity", async () => {
    const owner = await makeUser();
    const session = await makeAnsweredSession(owner.id);
    await request(app)
      .post(`/api/interview/${session.id}/end`)
      .set(owner.auth)
      .expect(200);

    const other = await makeUser();
    const res = await activity(other.auth, "?limit=abc").expect(200);

    expect(res.body.data).toEqual([]);
    await request(app).get("/api/activity").expect(401);
  });
});

describe("resume and job description ownership", () => {
  it("does not let another user read, change or delete them", async () => {
    const owner = await makeUser();
    const { resume, jd } = await makeDocuments(owner.id);
    const other = await makeUser();
    const as = other.auth;

    await request(app).get(`/api/resumes/${resume.id}`).set(as).expect(404);
    await request(app)
      .patch(`/api/resumes/${resume.id}`)
      .set(as)
      .send({ title: "mine now" })
      .expect(404);
    await request(app)
      .get(`/api/resumes/${resume.id}/download`)
      .set(as)
      .expect(404);
    await request(app).delete(`/api/resumes/${resume.id}`).set(as).expect(404);
    await request(app).get(`/api/jd/${jd.id}`).set(as).expect(404);
    await request(app)
      .patch(`/api/jd/${jd.id}`)
      .set(as)
      .send({ title: "mine now" })
      .expect(404);
    await request(app).delete(`/api/jd/${jd.id}`).set(as).expect(404);

    const unchanged = await prisma.resume.findUniqueOrThrow({
      where: { id: resume.id },
    });
    expect(unchanged.title).toBe("CV");
    expect(
      await prisma.jobDescription.count({ where: { id: jd.id } }),
    ).toBe(1);
  });
});
