import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";
import request from "supertest";
import { randomUUID } from "node:crypto";

const aiPost = vi.hoisted(() => vi.fn());
vi.mock("../src/lib/aiClient.js", () => ({ default: { post: aiPost } }));

const { default: app } = await import("../src/app.js");
const { default: prisma } = await import("../src/lib/prisma.js");
const { dsaProblems } = await import("./dsaProblems.js");
const NEETCODE_250 = dsaProblems();
const { LESSONS } = await import("../src/data/curricula/lessons.js");
const { readContentFiles } = await import("../src/content/index.js");
const DSA = readContentFiles().courses.find((c) => c.id === "dsa")!;
const DSA_LESSONS = DSA.lessons;

afterAll(async () => {
  await prisma.$disconnect();
});

beforeEach(() => {
  aiPost.mockReset();
  aiPost.mockResolvedValue({
    data: {
      question: {
        questionText: "Q?",
        questionType: "THEORY",
        difficulty: "medium",
        skillTags: ["Arrays"],
      },
    },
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

const startDsa = (auth: Auth) =>
  request(app).post("/api/courses").set(auth).send({ curriculum: "dsa" });

const openCourse = async (auth: Auth, id: string) =>
  (await request(app).get(`/api/courses/${id}`).set(auth).expect(200)).body.data;

describe("DSA curriculum data", () => {
  it("lists each of the 250 problems exactly once across the 18 groups", () => {
    expect(DSA.modules).toHaveLength(18);
    expect(NEETCODE_250).toHaveLength(250);
    expect(new Set(NEETCODE_250.map((r) => r[0])).size).toBe(250);
  });

  it("gives every problem its links, shape and difficulty", () => {
    for (const item of DSA.modules.flatMap((m) => m.items)) {
      if (item.type !== "problem") continue;
      expect(item.resourceUrl).toMatch(/^https:\/\/leetcode\.com\/problems\/[a-z0-9-]+\/$/);
      expect(item.data?.neetcode).toMatch(/^https:\/\/neetcode\.io\/problems\/.+\/question$/);
      expect(item.data?.shape, item.key).toBeTruthy();
      expect(["Easy", "Medium", "Hard"]).toContain(item.data?.difficulty);
    }
  });

  it("gives every quiz answer a real option", () => {
    for (const [id, lesson] of Object.entries(DSA_LESSONS)) {
      expect(DSA.modules.some((m) => m.key === id), id).toBe(true);
      expect(lesson.quiz.length).toBeGreaterThan(0);
      for (const q of lesson.quiz) {
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(q.options.length);
      }
      for (const block of lesson.blocks) {
        if (block.t !== "trace") continue;
        for (const step of block.steps) {
          for (const at of Object.values(step.pointers)) {
            expect(at).toBeLessThan(block.values.length);
          }
        }
      }
    }
  });
});

describe("DSA course", () => {
  it("lists the ready-made courses", async () => {
    const { auth } = await makeUser();
    const res = await request(app).get("/api/courses/curricula").set(auth).expect(200);
    const dsa = res.body.data.find((c: { id: string }) => c.id === "dsa");
    expect(dsa).toMatchObject({ groups: 18, problems: 250 });
    expect(dsa.modules).toBeUndefined();
  });

  it("starts with 18 groups and 250 problems, and starting again opens the same course", async () => {
    const { auth } = await makeUser();
    const first = (await startDsa(auth).expect(201)).body.data.id;
    const again = (await startDsa(auth).expect(201)).body.data.id;
    expect(again).toBe(first);

    const course = await openCourse(auth, first);
    expect(course.curriculum).toBe("dsa");
    expect(course.modules).toHaveLength(18);
    const problems = course.modules.flatMap((m: { items: { type: string }[] }) =>
      m.items.filter((i) => i.type === "problem"),
    );
    expect(problems).toHaveLength(250);
    expect(course.progress).toEqual({ done: 0, total: 250 });
    const arrays = course.modules[0];
    expect(arrays.items.map((i: { type: string }) => i.type).slice(0, 2)).toEqual([
      "lesson",
      "quiz",
    ]);
    expect(arrays.items.at(-1).type).toBe("checkpoint");
  });

  it("keeps each person's copy private", async () => {
    const owner = await makeUser();
    const other = await makeUser();
    const id = (await startDsa(owner.auth).expect(201)).body.data.id;
    await request(app).get(`/api/courses/${id}`).set(other.auth).expect(404);
    const mine = (await startDsa(other.auth).expect(201)).body.data.id;
    expect(mine).not.toBe(id);
  });

  it("counts only problems in the progress", async () => {
    const { auth } = await makeUser();
    const id = (await startDsa(auth).expect(201)).body.data.id;
    const course = await openCourse(auth, id);
    const lesson = course.modules[0].items.find((i: { type: string }) => i.type === "lesson");
    await request(app)
      .patch(`/api/courses/items/${lesson.id}`)
      .set(auth)
      .send({ status: "DONE" })
      .expect(200);
    expect((await openCourse(auth, id)).progress).toEqual({ done: 0, total: 250 });
    const problem = course.modules[0].items.find((i: { type: string }) => i.type === "problem");
    await request(app)
      .patch(`/api/courses/items/${problem.id}`)
      .set(auth)
      .send({ status: "DONE" })
      .expect(200);
    expect((await openCourse(auth, id)).progress).toEqual({ done: 1, total: 250 });
  });

  it("refuses to delete the course's own groups and items, or draft a roadmap", async () => {
    const { auth } = await makeUser();
    const id = (await startDsa(auth).expect(201)).body.data.id;
    const course = await openCourse(auth, id);
    const module = course.modules[0];

    const del = await request(app).delete(`/api/courses/modules/${module.id}`).set(auth);
    expect(del.status).toBe(409);
    const delItem = await request(app)
      .delete(`/api/courses/items/${module.items[0].id}`)
      .set(auth);
    expect(delItem.status).toBe(409);
    const draft = await request(app).post(`/api/courses/${id}/roadmap`).set(auth).send({});
    expect(draft.status).toBe(409);
    expect(aiPost).not.toHaveBeenCalled();

    // The learner's own additions can still be removed.
    const added = await request(app)
      .post(`/api/courses/modules/${module.id}/items`)
      .set(auth)
      .send({ title: "My own note" })
      .expect(201);
    const own = added.body.data.modules[0].items.find(
      (i: { title: string }) => i.title === "My own note",
    );
    await request(app).delete(`/api/courses/items/${own.id}`).set(auth).expect(200);
  });

  it("serves a lesson without its quiz answers", async () => {
    const { auth } = await makeUser();
    const res = await request(app).get("/api/courses/lessons/two-pointers").set(auth).expect(200);
    expect(res.body.data.title).toBe("Two pointers");
    expect(res.body.data.quiz).toHaveLength(4);
    for (const q of res.body.data.quiz) {
      expect(Object.keys(q).sort()).toEqual(["options", "q"]);
    }
    await request(app).get("/api/courses/lessons/no-such-group").set(auth).expect(404);
  });

  it("grades a quiz, passes at 75 percent and records the activity once", async () => {
    const { auth, id: userId } = await makeUser();
    const courseId = (await startDsa(auth).expect(201)).body.data.id;
    const course = await openCourse(auth, courseId);
    const group = course.modules.find((m: { key: string }) => m.key === "two-pointers");
    const quiz = group.items.find((i: { type: string }) => i.type === "quiz");
    const answers = LESSONS["two-pointers"].quiz.map((q) => q.answer);
    const wrong = answers.map((a, i) => (i < 2 ? (a + 1) % 2 === a ? a + 2 : (a + 1) % 2 : a));

    const bad = await request(app)
      .post(`/api/courses/items/${quiz.id}/quiz`)
      .set(auth)
      .send({ answers: wrong })
      .expect(200);
    expect(bad.body.data).toMatchObject({ score: 2, total: 4, passed: false });
    expect(bad.body.data.results[0]).toMatchObject({ correct: false, answer: answers[0] });
    let item = await prisma.item.findUniqueOrThrow({ where: { id: quiz.id } });
    expect(item.status).toBe("IN_PROGRESS");

    const good = await request(app)
      .post(`/api/courses/items/${quiz.id}/quiz`)
      .set(auth)
      .send({ answers })
      .expect(200);
    expect(good.body.data).toMatchObject({ score: 4, total: 4, passed: true });
    item = await prisma.item.findUniqueOrThrow({ where: { id: quiz.id } });
    expect(item.status).toBe("DONE");
    expect(item.data).toMatchObject({ score: 4, total: 4, attempts: 2 });

    await request(app).post(`/api/courses/items/${quiz.id}/quiz`).set(auth).send({ answers }).expect(200);
    const logged = await prisma.activityLog.count({
      where: { userId, type: "ITEM_COMPLETED", referenceId: quiz.id },
    });
    expect(logged).toBe(1);
  });

  it("rejects incomplete answers and quizzes that are not quizzes", async () => {
    const { auth } = await makeUser();
    const courseId = (await startDsa(auth).expect(201)).body.data.id;
    const course = await openCourse(auth, courseId);
    const items = course.modules[0].items;
    const quiz = items.find((i: { type: string }) => i.type === "quiz");
    const problem = items.find((i: { type: string }) => i.type === "problem");
    await request(app).post(`/api/courses/items/${quiz.id}/quiz`).set(auth).send({ answers: [0] }).expect(400);
    await request(app).post(`/api/courses/items/${quiz.id}/quiz`).set(auth).send({ answers: [0, 0, 0, 99] }).expect(400);
    await request(app).post(`/api/courses/items/${problem.id}/quiz`).set(auth).send({ answers: [0] }).expect(400);
    const other = await makeUser();
    await request(app).post(`/api/courses/items/${quiz.id}/quiz`).set(other.auth).send({ answers: [0, 0, 0, 0] }).expect(404);
  });

  it("restores a deleted curriculum item on sync and keeps progress and own items", async () => {
    const { auth } = await makeUser();
    const courseId = (await startDsa(auth).expect(201)).body.data.id;
    const course = await openCourse(auth, courseId);
    const module = course.modules[0];
    const problems = module.items.filter((i: { type: string }) => i.type === "problem");

    await request(app)
      .patch(`/api/courses/items/${problems[0].id}`)
      .set(auth)
      .send({ status: "DONE" })
      .expect(200);
    await request(app)
      .post(`/api/courses/modules/${module.id}/items`)
      .set(auth)
      .send({ title: "My own note" })
      .expect(201);

    await prisma.item.delete({ where: { id: problems[1].id } });
    await prisma.course.update({ where: { id: courseId }, data: { curriculumVersion: 0 } });

    const again = await openCourse(auth, courseId);
    const items = again.modules[0].items;
    expect(items.filter((i: { type: string }) => i.type === "problem")).toHaveLength(problems.length);
    expect(items.find((i: { id: string }) => i.id === problems[0].id).status).toBe("DONE");
    expect(items.at(-1).title).toBe("My own note");
    expect(again.modules).toHaveLength(18);
  });

  it("keeps a quiz score through a sync", async () => {
    const { auth } = await makeUser();
    const courseId = (await startDsa(auth).expect(201)).body.data.id;
    const course = await openCourse(auth, courseId);
    const quiz = course.modules[1].items.find((i: { type: string }) => i.type === "quiz");
    const answers = LESSONS["two-pointers"].quiz.map((q) => q.answer);
    await request(app).post(`/api/courses/items/${quiz.id}/quiz`).set(auth).send({ answers }).expect(200);

    await prisma.course.update({ where: { id: courseId }, data: { curriculumVersion: 0 } });
    const again = await openCourse(auth, courseId);
    const kept = again.modules[1].items.find((i: { id: string }) => i.id === quiz.id);
    expect(kept.data).toMatchObject({ group: "two-pointers", score: 4, total: 4, attempts: 1 });
  });

  it("moves a problem to its new group on sync, with its progress and no copy", async () => {
    const { auth } = await makeUser();
    const courseId = (await startDsa(auth).expect(201)).body.data.id;
    const course = await openCourse(auth, courseId);
    const problem = course.modules[0].items.find((i: { type: string }) => i.type === "problem");
    await request(app).patch(`/api/courses/items/${problem.id}`).set(auth).send({ status: "DONE" }).expect(200);

    // As if an older version had it in the second group.
    await prisma.item.update({ where: { id: problem.id }, data: { moduleId: course.modules[1].id } });
    await prisma.course.update({ where: { id: courseId }, data: { curriculumVersion: 0 } });

    const again = await openCourse(auth, courseId);
    const copies = again.modules.flatMap((m: { items: { key: string }[] }) => m.items).filter((i: { key: string }) => i.key === problem.key);
    expect(copies).toHaveLength(1);
    expect(copies[0]).toMatchObject({ id: problem.id, status: "DONE" });
    expect(again.modules[0].items.some((i: { id: string }) => i.id === problem.id)).toBe(true);
  });

  it("hands what the curriculum dropped to the learner, who can delete it", async () => {
    const { auth } = await makeUser();
    const courseId = (await startDsa(auth).expect(201)).body.data.id;
    const course = await openCourse(auth, courseId);
    const old = await prisma.courseModule.create({
      data: { courseId, key: "retired-group", title: "Retired", order: 99, items: { create: { title: "Gone", key: "p:gone", type: "problem", order: 0 } } },
      include: { items: true },
    });
    await prisma.course.update({ where: { id: courseId }, data: { curriculumVersion: 0 } });

    await openCourse(auth, courseId);
    await request(app).delete(`/api/courses/items/${old.items[0].id}`).set(auth).expect(200);
    await request(app).delete(`/api/courses/modules/${old.id}`).set(auth).expect(200);
    expect((await openCourse(auth, courseId)).modules).toHaveLength(course.modules.length);
  });

  it("never suggests a checkpoint as the next item", async () => {
    const { auth } = await makeUser();
    const courseId = (await startDsa(auth).expect(201)).body.data.id;
    const course = await openCourse(auth, courseId);
    await prisma.item.updateMany({
      where: { moduleId: course.modules[0].id, type: { not: "checkpoint" } },
      data: { status: "DONE" },
    });
    const next = (await openCourse(auth, courseId)).nextItem;
    const item = await prisma.item.findUniqueOrThrow({ where: { id: next.id } });
    expect(item.type).not.toBe("checkpoint");
    expect(item.moduleId).toBe(course.modules[1].id);
  });

  it("counts two hand-ins at once as two attempts and one completion", async () => {
    const { auth, id: userId } = await makeUser();
    const courseId = (await startDsa(auth).expect(201)).body.data.id;
    const course = await openCourse(auth, courseId);
    const quiz = course.modules[1].items.find((i: { type: string }) => i.type === "quiz");
    const answers = LESSONS["two-pointers"].quiz.map((q) => q.answer);
    const send = () => request(app).post(`/api/courses/items/${quiz.id}/quiz`).set(auth).send({ answers });
    await Promise.all([send(), send()]);
    const item = await prisma.item.findUniqueOrThrow({ where: { id: quiz.id } });
    expect(item.data).toMatchObject({ attempts: 2 });
    expect(
      await prisma.activityLog.count({ where: { userId, type: "ITEM_COMPLETED", referenceId: quiz.id } }),
    ).toBe(1);
  });

  it("keeps the curriculum's titles, links and order out of the learner's edits", async () => {
    const { auth } = await makeUser();
    const courseId = (await startDsa(auth).expect(201)).body.data.id;
    const course = await openCourse(auth, courseId);
    const problem = course.modules[0].items.find((i: { type: string }) => i.type === "problem");
    await request(app).patch(`/api/courses/items/${problem.id}`).set(auth).send({ title: "Mine" }).expect(409);
    await request(app).patch(`/api/courses/items/${problem.id}`).set(auth).send({ move: "down" }).expect(409);
    await request(app).patch(`/api/courses/modules/${course.modules[1].id}`).set(auth).send({ move: "up" }).expect(409);
    await request(app).patch(`/api/courses/items/${problem.id}`).set(auth).send({ status: "DONE" }).expect(200);
  });

  it("does not treat built-in names as lessons", async () => {
    const { auth } = await makeUser();
    for (const name of ["constructor", "toString", "__proto__"]) {
      await request(app).get(`/api/courses/lessons/${name}`).set(auth).expect(404);
    }
  });

  it("starts one copy when asked twice at once", async () => {
    const { auth, id: userId } = await makeUser();
    const results = await Promise.all([startDsa(auth), startDsa(auth), startDsa(auth)]);
    expect(new Set(results.map((r) => r.body.data.id)).size).toBe(1);
    expect(await prisma.course.count({ where: { userId, curriculum: "dsa" } })).toBe(1);
  });

  it("does not let a quiz be marked done without passing it", async () => {
    const { auth } = await makeUser();
    const courseId = (await startDsa(auth).expect(201)).body.data.id;
    const course = await openCourse(auth, courseId);
    const quiz = course.modules[0].items.find((i: { type: string }) => i.type === "quiz");
    await request(app)
      .patch(`/api/courses/items/${quiz.id}`)
      .set(auth)
      .send({ status: "DONE" })
      .expect(409);
  });
});

describe("DSA checkpoint", () => {
  const startCheckpoint = (auth: Auth, courseId: string, moduleId: string) =>
    request(app)
      .post("/api/interview/mocks")
      .set(auth)
      .send({ round: "TOPIC", courseId, moduleId, difficulty: "medium", durationMinutes: 6 });

  it("opens only after half the group's problems, at most eight, are done", async () => {
    const { auth } = await makeUser();
    const courseId = (await startDsa(auth).expect(201)).body.data.id;
    const course = await openCourse(auth, courseId);
    const [first, second] = course.modules;
    const problems = first.items.filter((i: { type: string }) => i.type === "problem");
    const needed = Math.min(8, Math.ceil(problems.length / 2));
    const finish = (id: string) =>
      request(app).patch(`/api/courses/items/${id}`).set(auth).send({ status: "DONE" }).expect(200);

    for (const problem of problems.slice(0, needed - 1)) await finish(problem.id);
    const locked = await startCheckpoint(auth, courseId, first.id);
    expect(locked.status).toBe(409);
    expect(locked.body.message).toMatch(/1 more/);

    await finish(problems[needed - 1].id);
    await startCheckpoint(auth, courseId, first.id).expect(201);
    // Work in one group does not unlock another.
    await startCheckpoint(auth, courseId, second.id).expect(409);
  });

  it("does not use another person's module", async () => {
    const owner = await makeUser();
    const other = await makeUser();
    const courseId = (await startDsa(owner.auth).expect(201)).body.data.id;
    const course = await openCourse(owner.auth, courseId);
    await startCheckpoint(other.auth, courseId, course.modules[0].id).expect(404);
  });
});

describe("the course list", () => {
  it("counts what a newer curriculum added without the course being opened", async () => {
    const { auth } = await makeUser();
    const courseId = (await startDsa(auth).expect(201)).body.data.id;
    const course = await openCourse(auth, courseId);
    const total = course.progress.total;
    const problem = course.modules[0].items.find((i: { type: string }) => i.type === "problem");
    // As if the course was started before this problem was added.
    await prisma.item.delete({ where: { id: problem.id } });
    await prisma.course.update({ where: { id: courseId }, data: { curriculumVersion: 0 } });

    const list = await request(app).get("/api/courses").set(auth).expect(200);

    expect(list.body.data[0].progress.total).toBe(total);
  });
});
