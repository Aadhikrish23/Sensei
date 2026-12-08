import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import { randomUUID } from "node:crypto";

vi.mock("../src/lib/aiClient.js", () => ({ default: { post: vi.fn() } }));

const { default: app } = await import("../src/app.js");
const { default: prisma } = await import("../src/lib/prisma.js");
const { LESSONS } = await import("../src/data/curricula/dsa/lessons.js");

beforeAll(async () => {
  await mongoose.connect(process.env.LOCAL_URL_Mongo!);
});

afterAll(async () => {
  await mongoose.disconnect();
  await prisma.$disconnect();
});

type Auth = Record<string, string>;
type Item = { id: string; type: string; title: string; status: string; key: string | null; data: Record<string, unknown> | null };
type Module = { id: string; title: string; about: string | null; after: string[]; key: string | null; items: Item[] };

async function makeUser() {
  const user = await prisma.user.create({
    data: { email: `${randomUUID()}@example.test`, password: "x", isEmailVerified: true },
  });
  const token = jwt.sign({ id: user.id }, process.env.ACCESS_TOKEN_SECRET!);
  return { id: user.id, auth: { Authorization: `Bearer ${token}` } as Auth };
}

const open = async (auth: Auth, id: string) =>
  (await request(app).get(`/api/courses/${id}`).set(auth).expect(200)).body.data as {
    curriculum: string | null;
    modules: Module[];
    progress: { done: number; total: number };
  };

const importFile = (auth: Auth, body: object) =>
  request(app).post("/api/courses/import").set(auth).send(body);

const small = () => ({
  course: { name: "Mine" },
  groups: [
    { title: "Basics", items: [{ type: "practice", title: "Read the docs" }] },
    { title: "Hooks", after: ["Basics"], items: [{ type: "problem", title: "useCounter" }] },
    { title: "Testing", after: ["Basics"], items: [{ type: "resource", title: "Vitest", url: "https://vitest.dev" }] },
  ],
});

describe("the ready-made DSA course's groups", () => {
  it("carries each group's description and the groups to learn first", async () => {
    const { auth } = await makeUser();
    const { id } = (await request(app).post("/api/courses").set(auth).send({ curriculum: "dsa" }).expect(201)).body.data;
    const course = await open(auth, id);
    const byKey = new Map(course.modules.map((m) => [m.key, m]));
    expect(byKey.get("arrays-hashing")!.after).toEqual([]);
    expect(byKey.get("trees")!.after.sort()).toEqual(
      [byKey.get("binary-search")!.id, byKey.get("linked-list")!.id].sort(),
    );
    expect(byKey.get("two-pointers")!.about).toBeTruthy();
  });
});

describe("making a ready-made course your own", () => {
  it("copies its lessons and quizzes, keeps progress, and allows edits", async () => {
    const { auth } = await makeUser();
    const { id } = (await request(app).post("/api/courses").set(auth).send({ curriculum: "dsa" }).expect(201)).body.data;
    const before = await open(auth, id);
    const problem = before.modules[0].items.find((i) => i.type === "problem")!;
    await request(app).patch(`/api/courses/items/${problem.id}`).set(auth).send({ status: "DONE" }).expect(200);

    const own = (await request(app).post(`/api/courses/${id}/own`).set(auth).expect(200)).body.data;
    expect(own.curriculum).toBeNull();
    const items = own.modules.flatMap((m: Module) => m.items) as Item[];
    expect(items.every((i) => i.key === null)).toBe(true);
    expect(items.find((i) => i.id === problem.id)!.status).toBe("DONE");

    // The lesson is served from the copy, and the quiz still grades.
    const group = own.modules[1] as Module;
    const lesson = group.items.find((i) => i.type === "lesson")!;
    const quiz = group.items.find((i) => i.type === "quiz")!;
    const served = (await request(app).get(`/api/courses/items/${lesson.id}/lesson`).set(auth).expect(200)).body.data;
    expect(served.blocks).toEqual(LESSONS["two-pointers"].blocks);
    const answers = LESSONS["two-pointers"].quiz.map((q) => q.answer);
    const graded = (await request(app).post(`/api/courses/items/${quiz.id}/quiz`).set(auth).send({ answers }).expect(200)).body.data;
    expect(graded.passed).toBe(true);

    // Now it can be renamed and reordered, and later versions do not touch it.
    await request(app).patch(`/api/courses/items/${problem.id}`).set(auth).send({ title: "My name" }).expect(200);
    await prisma.course.update({ where: { id }, data: { curriculumVersion: 0 } });
    const after = await open(auth, id);
    expect(after.modules.flatMap((m) => m.items).find((i) => i.id === problem.id)!.title).toBe("My name");
  });
});

describe("editing on the page", () => {
  it("rewrites a lesson's text and a quiz's questions, keeping the score", async () => {
    const { auth } = await makeUser();
    const { id } = (await importFile(auth, small()).expect(201)).body.data;
    let course = await open(auth, id);
    const groupId = course.modules[0].id;
    await request(app).post(`/api/courses/modules/${groupId}/items`).set(auth)
      .send({ type: "lesson", title: "Lesson: Basics", text: "## Start\nRead this." }).expect(201);
    await request(app).post(`/api/courses/modules/${groupId}/items`).set(auth)
      .send({ type: "quiz", title: "Quiz", questions: [{ q: "1+1?", options: ["1", "2"], answer: 2 }] }).expect(201);
    await request(app).post(`/api/courses/modules/${groupId}/items`).set(auth)
      .send({ type: "lesson", title: "Again", text: "x" }).expect(409);

    course = await open(auth, id);
    const lesson = course.modules[0].items.find((i) => i.type === "lesson")!;
    const quiz = course.modules[0].items.find((i) => i.type === "quiz")!;
    await request(app).post(`/api/courses/items/${quiz.id}/quiz`).set(auth).send({ answers: [1] }).expect(200);

    await request(app).put(`/api/courses/items/${lesson.id}/content`).set(auth)
      .send({ type: "lesson", title: "Lesson: Basics", text: "Changed text" }).expect(200);
    await request(app).put(`/api/courses/items/${quiz.id}/content`).set(auth)
      .send({ type: "quiz", title: "Quiz", questions: [{ q: "2+2?", options: ["4", "5"], answer: 1 }] }).expect(200);
    await request(app).put(`/api/courses/items/${quiz.id}/content`).set(auth)
      .send({ type: "lesson", title: "Wrong", text: "x" }).expect(400);

    const served = (await request(app).get(`/api/courses/items/${lesson.id}/lesson`).set(auth)).body.data;
    expect(served.blocks).toEqual([{ t: "p", text: "Changed text" }]);
    const content = (await request(app).get(`/api/courses/items/${quiz.id}/content`).set(auth).expect(200)).body.data;
    expect(content.questions).toEqual([{ q: "2+2?", options: ["4", "5"], answer: 1, why: "" }]);
    expect(served.quiz).toEqual([{ q: "2+2?", options: ["4", "5"] }]);
    const stored = await prisma.item.findUniqueOrThrow({ where: { id: quiz.id } });
    expect(stored.data).toMatchObject({ score: 1, attempts: 1 });
  });

  it("reorders groups, and moves an item to another group with its progress", async () => {
    const { auth } = await makeUser();
    const { id } = (await importFile(auth, small()).expect(201)).body.data;
    const course = await open(auth, id);
    const [a, b, c] = course.modules;
    const moved = a.items[0];
    await request(app).patch(`/api/courses/items/${moved.id}`).set(auth).send({ status: "DONE" }).expect(200);

    await request(app).put(`/api/courses/${id}/modules/order`).set(auth).send({ ids: [c.id, a.id, b.id] }).expect(200);
    await request(app).put(`/api/courses/${id}/modules/order`).set(auth).send({ ids: [c.id, a.id] }).expect(400);

    const res = await request(app).put(`/api/courses/modules/${b.id}/items/order`).set(auth)
      .send({ ids: [moved.id, ...b.items.map((i) => i.id)] }).expect(200);
    const now = res.body.data.modules as Module[];
    expect(now.map((m) => m.id)).toEqual([c.id, a.id, b.id]);
    const target = now.find((m) => m.id === b.id)!;
    expect(target.items[0]).toMatchObject({ id: moved.id, status: "DONE" });
    expect(now.find((m) => m.id === a.id)!.items.some((i) => i.id === moved.id)).toBe(false);

    // A group cannot end up with two quizzes.
    const groupA = (await open(auth, id)).modules.find((m) => m.id === a.id)!;
    await request(app).post(`/api/courses/modules/${a.id}/items`).set(auth)
      .send({ type: "quiz", title: "Qa", questions: [{ q: "a", options: ["1", "2"], answer: 1 }] }).expect(201);
    await request(app).post(`/api/courses/modules/${c.id}/items`).set(auth)
      .send({ type: "quiz", title: "Qc", questions: [{ q: "c", options: ["1", "2"], answer: 1 }] }).expect(201);
    const both = await open(auth, id);
    const quizA = both.modules.find((m) => m.id === a.id)!.items.find((i) => i.type === "quiz")!;
    const cItems = both.modules.find((m) => m.id === c.id)!.items.map((i) => i.id);
    await request(app).put(`/api/courses/modules/${c.id}/items/order`).set(auth).send({ ids: [...cItems, quizA.id] }).expect(409);
    void groupA;

    // Leaving an item of the group out is refused.
    await request(app).put(`/api/courses/modules/${b.id}/items/order`).set(auth).send({ ids: [moved.id] }).expect(400);
  });

  it("sets the groups to learn first and refuses loops", async () => {
    const { auth } = await makeUser();
    const { id } = (await importFile(auth, small()).expect(201)).body.data;
    const [a, b, c] = (await open(auth, id)).modules;
    expect(b.after).toEqual([a.id]);

    await request(app).patch(`/api/courses/modules/${c.id}/group`).set(auth)
      .send({ after: [a.id, b.id], about: "Tests and mocks" }).expect(200);
    await request(app).patch(`/api/courses/modules/${a.id}/group`).set(auth).send({ after: [c.id] }).expect(400);
    await request(app).patch(`/api/courses/modules/${a.id}/group`).set(auth).send({ after: [a.id] }).expect(400);

    // Deleting a group takes it out of the others' lists.
    await request(app).delete(`/api/courses/modules/${b.id}`).set(auth).expect(200);
    const left = (await open(auth, id)).modules.find((m) => m.id === c.id)!;
    expect(left).toMatchObject({ about: "Tests and mocks", after: [a.id] });
  });

  it("adds a checkpoint once, and keeps the older add-item form working", async () => {
    const { auth } = await makeUser();
    const { id } = (await importFile(auth, { ...small(), groups: [{ ...small().groups[0], checkpoint: false }] }).expect(201)).body.data;
    const group = (await open(auth, id)).modules[0];
    await request(app).post(`/api/courses/modules/${group.id}/items`).set(auth).send({ type: "checkpoint" }).expect(201);
    await request(app).post(`/api/courses/modules/${group.id}/items`).set(auth).send({ type: "checkpoint" }).expect(409);
    const res = await request(app).post(`/api/courses/modules/${group.id}/items`).set(auth)
      .send({ title: "Old form", resourceUrl: "https://example.com" }).expect(201);
    const added = (res.body.data.modules[0].items as Item[]).find((i) => i.title === "Old form") as Item & { resourceUrl: string };
    expect(added).toMatchObject({ type: "learn", resourceUrl: "https://example.com/" });
  });

  it("keeps a ready-made course's structure until it is made your own", async () => {
    const { auth } = await makeUser();
    const { id } = (await request(app).post("/api/courses").set(auth).send({ curriculum: "dsa" }).expect(201)).body.data;
    const course = await open(auth, id);
    await request(app).put(`/api/courses/${id}/modules/order`).set(auth).send({ ids: course.modules.map((m) => m.id).reverse() }).expect(409);
    await request(app).patch(`/api/courses/modules/${course.modules[1].id}/group`).set(auth).send({ after: [] }).expect(409);
    const lesson = course.modules[0].items.find((i) => i.type === "lesson")!;
    await request(app).put(`/api/courses/items/${lesson.id}/content`).set(auth).send({ type: "lesson", title: "x", text: "y" }).expect(409);
    const quiz = course.modules[0].items.find((i) => i.type === "quiz")!;
    await request(app).get(`/api/courses/items/${quiz.id}/content`).set(auth).expect(409);
  });

  it("does not touch another person's course", async () => {
    const owner = await makeUser();
    const other = await makeUser();
    const { id } = (await importFile(owner.auth, small()).expect(201)).body.data;
    const [a, b] = (await open(owner.auth, id)).modules;
    await request(app).post(`/api/courses/${id}/own`).set(other.auth).expect(404);
    await request(app).put(`/api/courses/${id}/modules/order`).set(other.auth).send({ ids: [b.id, a.id] }).expect(404);
    await request(app).patch(`/api/courses/modules/${a.id}/group`).set(other.auth).send({ about: "x" }).expect(404);
    await request(app).put(`/api/courses/modules/${b.id}/items/order`).set(other.auth).send({ ids: b.items.map((i) => i.id) }).expect(404);
  });
});

describe("groups to learn first in a file", () => {
  it("round-trips through export and refuses unknown titles and loops", async () => {
    const { auth } = await makeUser();
    const { id } = (await importFile(auth, small()).expect(201)).body.data;
    const exported = (await request(app).get(`/api/courses/${id}/export`).set(auth)).body.data;
    expect(exported.groups[1].after).toEqual(["Basics"]);
    await importFile(auth, exported).expect(201);

    const unknown = small();
    unknown.groups[1].after = ["Nope"];
    const res = await importFile(auth, unknown).expect(400);
    expect(res.body.errors[0]).toContain('"Nope" must be the title of another group');

    const loop = small();
    (loop.groups[0] as { after?: string[] }).after = ["Hooks"];
    expect((await importFile(auth, loop).expect(400)).body.errors[0]).toContain("loop");
  });
});
