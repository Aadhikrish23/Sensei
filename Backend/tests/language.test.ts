import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import { randomUUID } from "node:crypto";

const aiPost = vi.hoisted(() => vi.fn());
vi.mock("../src/lib/aiClient.js", () => ({ default: { post: aiPost } }));

const { default: app } = await import("../src/app.js");
const { default: prisma } = await import("../src/lib/prisma.js");
const { schedule } = await import("../src/services/srs.js");
const { estimateLevel } = await import("../src/services/language.service.js");

const CARDS = ["neko", "inu", "tori", "uma", "usagi"].map((front) => ({
  front,
  back: `meaning of ${front}`,
  reading: front,
}));

afterAll(async () => {
  await prisma.$disconnect();
  await mongoose.disconnect();
});

beforeEach(async () => {
  if (!mongoose.connection.readyState) {
    await mongoose.connect(process.env.LOCAL_URL_Mongo!);
  }
  aiPost.mockReset();
  aiPost.mockImplementation(async (url: string) => {
    if (url === "/language/cards") return { data: { cards: [...CARDS, { front: "" }] } };
    if (url === "/language/placement") {
      return {
        data: {
          questions: [
            { level: "N5", question: "q1", choices: ["a", "b"], answer: 0 },
            { level: "N4", question: "q2", choices: ["a", "b"], answer: 1 },
            { level: "N3", question: "q3", choices: ["a", "b"], answer: 9 },
          ],
        },
      };
    }
    if (url === "/generate-roadmap") {
      return { data: { modules: [{ title: "Kana", items: [{ title: "Hiragana", type: "learn" }] }] } };
    }
    return { data: { reply: "こんにちは", translation: "Hello", correction: "" } };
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

const makeCourse = async (auth: Auth, body: object = {}) => {
  const res = await request(app)
    .post("/api/courses")
    .set(auth)
    .send({ name: "Japanese", track: "LANGUAGE", goal: "N5", level: "Beginner", language: "ja", ...body });
  return res;
};

const base = (id: string) => `/api/language/courses/${id}`;

describe("spaced repetition", () => {
  const fresh = { ease: 2.5, intervalDays: 0, reps: 0 };

  it("grows intervals on success and resets on a miss", () => {
    const now = new Date("2026-01-01T00:00:00Z");
    const one = schedule(fresh, "good", now);
    const two = schedule(one, "good", now);
    const three = schedule(two, "good", now);

    expect([one.intervalDays, two.intervalDays, three.intervalDays]).toEqual([1, 6, 15]);
    expect(three.dueAt.toISOString()).toBe("2026-01-16T00:00:00.000Z");
    const missed = schedule(three, "again", now);
    expect(missed).toMatchObject({ intervalDays: 0, reps: 0 });
    expect(missed.dueAt.getTime() - now.getTime()).toBe(10 * 60000);
    expect(schedule({ ease: 1.3, intervalDays: 5, reps: 4 }, "again").ease).toBe(1.3);
  });
});

describe("placement estimate", () => {
  const levels = ["Beginner", "N5", "N4", "N3"];

  it("stops at the first level that is not mostly right", () => {
    const result = (level: string, correct: boolean) => ({ level, correct });
    expect(estimateLevel(levels, [result("N5", false)])).toBe("Beginner");
    expect(estimateLevel(levels, [result("N5", true), result("N4", true), result("N4", false), result("N3", true)])).toBe("N5");
  });
});

describe("language courses", () => {
  it("needs a configured language", async () => {
    const { auth } = await makeUser();
    expect((await makeCourse(auth, { language: undefined })).status).toBe(400);
    expect((await makeCourse(auth, { language: "xx" })).status).toBe(400);
    const tech = await makeCourse(auth, { track: "TECH" });
    expect(tech.status).toBe(201);
    expect(tech.body.data.language).toBeNull();
    await request(app).get(`${base(tech.body.data.id)}/cards`).set(auth).expect(400);
  });

  it("offers French alongside Japanese, with its own levels and card kinds", async () => {
    const { auth } = await makeUser();
    const languages = await request(app).get("/api/language").set(auth).expect(200);
    expect(languages.body.data.map((l: { code: string }) => l.code)).toEqual(["ja", "fr"]);

    const id = (await makeCourse(auth, { name: "French", language: "fr" })).body.data.id;
    const add = (kind: string) =>
      request(app).post(`${base(id)}/cards`).set(auth).send({ kind, front: "le chat", back: "the cat" });
    await add("vocab").expect(201);
    await add("kanji").expect(400);
    await request(app).post(`/api/courses/${id}/roadmap`).set(auth).expect(201);
    expect(aiPost.mock.calls.at(-1)![1].notes).toContain("CEFR");
  });

  it("tells the roadmap drafter about the language", async () => {
    const { auth } = await makeUser();
    const id = (await makeCourse(auth)).body.data.id;
    await request(app).post(`/api/courses/${id}/roadmap`).set(auth).expect(201);

    expect(aiPost.mock.calls[0][1].notes).toContain("hiragana");
  });

  it("generates cards once, schedules reviews and quizzes studied ones", async () => {
    const user = await makeUser();
    const id = (await makeCourse(user.auth)).body.data.id;
    const generate = () =>
      request(app).post(`${base(id)}/cards/generate`).set(user.auth).send({ kind: "vocab", topic: "animals" }).expect(201);

    expect((await generate()).body.data.added).toBe(5);
    expect((await generate()).body.data.added).toBe(0);
    await request(app).get(`${base(id)}/quiz`).set(user.auth).expect(400);

    const listed = await request(app).get(`${base(id)}/cards`).set(user.auth).expect(200);
    expect(listed.body.data.due).toBe(5);
    const card = listed.body.data.cards[0];
    await request(app).post(`/api/language/cards/${card.id}/review`).set(user.auth).send({ grade: "good" }).expect(200);

    const quiz = await request(app).get(`${base(id)}/quiz`).set(user.auth).expect(200);
    expect(quiz.body.data.questions).toHaveLength(1);
    expect(quiz.body.data.questions[0].choices).toContain(card.back);
    expect(JSON.stringify(quiz.body)).not.toContain("answer");

    const graded = await request(app)
      .post(`${base(id)}/quiz`)
      .set(user.auth)
      .send({ answers: [{ cardId: card.id, choice: "wrong" }] })
      .expect(200);
    expect(graded.body.data).toMatchObject({ score: 0 });
    expect(await prisma.backlogEntry.findFirst({ where: { userId: user.id } })).toMatchObject({
      sourceRef: `card:${card.id}`,
      courseId: id,
    });

    const review = await request(app).get("/api/reviews?timeZone=UTC").set(user.auth).expect(200);
    expect(review.body.data.language).toMatchObject({ wordsKnown: 0 });
    expect(review.body.data.language.quizScores).toEqual([expect.objectContaining({ score: 0 })]);
    expect(review.body.data.plan).toContainEqual(expect.objectContaining({ kind: "cards", reason: "cards_due" }));

    // A missed card is still a studied card.
    const again = await request(app).get(`${base(id)}/quiz`).set(user.auth).expect(200);
    expect(again.body.data.questions).toHaveLength(1);
    await request(app).post(`${base(id)}/cards`).set(user.auth).send({ kind: "nonsense", front: "a", back: "b" }).expect(400);
  });

  it("keeps placement answers on the server and updates the level", async () => {
    const { auth } = await makeUser();
    const id = (await makeCourse(auth)).body.data.id;

    const check = await request(app).post(`${base(id)}/placement`).set(auth).expect(200);
    expect(check.body.data.questions).toHaveLength(2);
    expect(JSON.stringify(check.body)).not.toContain("answer");

    const done = await request(app).post(`${base(id)}/placement/answers`).set(auth).send({ answers: [0, 0] }).expect(200);
    expect(done.body.data).toEqual({ level: "N5", correct: 1, total: 2 });
    await request(app).post(`${base(id)}/placement/answers`).set(auth).send({ answers: [] }).expect(400);
    const course = await request(app).get(`/api/courses/${id}`).set(auth).expect(200);
    expect(course.body.data.level).toBe("N5");
    expect(course.body.data).not.toHaveProperty("placement");
  });

  it("hides a language course and its cards from other users", async () => {
    const owner = await makeUser();
    const id = (await makeCourse(owner.auth)).body.data.id;
    await request(app).post(`${base(id)}/cards`).set(owner.auth).send({ kind: "vocab", front: "a", back: "b" }).expect(201);
    const card = await prisma.flashcard.findFirstOrThrow({ where: { courseId: id } });
    const { auth } = await makeUser();
    aiPost.mockClear();

    await request(app).get(`${base(id)}/cards`).set(auth).expect(404);
    await request(app).post(`${base(id)}/cards`).set(auth).send({ kind: "vocab", front: "x", back: "y" }).expect(404);
    await request(app).post(`${base(id)}/cards/generate`).set(auth).send({ kind: "vocab", topic: "t" }).expect(404);
    await request(app).get(`${base(id)}/quiz`).set(auth).expect(404);
    await request(app).post(`${base(id)}/placement`).set(auth).expect(404);
    await request(app).post(`${base(id)}/converse`).set(auth).send({ messages: [{ role: "user", text: "hi" }] }).expect(404);
    await request(app).post(`/api/language/cards/${card.id}/review`).set(auth).send({ grade: "good" }).expect(404);
    await request(app).delete(`/api/language/cards/${card.id}`).set(auth).expect(404);
    expect(aiPost).not.toHaveBeenCalled();
  });
});
