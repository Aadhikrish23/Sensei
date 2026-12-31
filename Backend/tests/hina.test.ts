// The module as Hina would run it, with a stand-in for what Hina hands over.
import { afterAll, describe, expect, it, vi } from "vitest";
import express from "express";
import request from "supertest";
import { randomUUID } from "node:crypto";
import type { AuthInfo, ModuleContext, ReadTool, WriteTool } from "../src/hina/contract.js";

const { createModule } = await import("../src/hina.js");
const { default: prisma } = await import("../src/lib/prisma.js");
const { WorkspacePool } = await import("../src/lib/workspace.js");
const { default: aiClient } = await import("../src/lib/aiClient.js");

const quiet = { info() {}, warn() {}, error() {}, child: () => quiet };
const person = (): AuthInfo => ({ userId: randomUUID(), workspaceId: randomUUID(), roles: [] });
let caller = person();

const module = await createModule({
  moduleId: "sensei",
  config: {},
  logger: quiet,
  db: {
    schema: "public",
    createPool: () => new WorkspacePool({ connectionString: process.env.DATABASE_URL }),
  },
  auth: { getAuth: () => caller },
  files: { put: async () => {}, get: async () => null, delete: async () => {} },
} as unknown as ModuleContext);

const read = async (name: string, auth: AuthInfo) =>
  ((await (module.tools[name] as ReadTool).run({ auth, input: {} })).data ?? {}) as Record<string, never[]>;

const write = async (name: string, auth: AuthInfo, input: unknown) => {
  const tool = module.tools[name] as WriteTool;
  const step = await tool.propose({ auth, input });
  const done = await tool.confirm({ auth, input, prepared: step.prepared });
  return { ...done, description: step.description, undo: () => tool.undo!({ auth, undoToken: done.undoToken! }) };
};

const courses = async (auth: AuthInfo) => (await read("sensei.list_courses", auth)).courses;

afterAll(() => module.onShutdown());

describe("sensei as a Hina module", () => {
  it("serves its routes to someone new, making their profile once", async () => {
    caller = person();
    const app = express().use(express.json()).use(module.router as never);

    await Promise.all([request(app).get("/courses").expect(200), request(app).get("/courses").expect(200)]);

    const rows = await prisma.user.findMany({ where: { id: caller.userId } });
    expect(rows).toMatchObject([{ workspaceId: caller.workspaceId, email: null }]);
  });

  it("imports a course file over Hina's 1 MB JSON limit", async () => {
    caller = person();
    // As Hina runs it: its own JSON parser, 1 MB, before the module.
    const app = express().use(express.json({ limit: "1mb" })).use(module.router as never);
    const course = { course: { name: "Big" }, groups: [{ title: "One", items: [{ type: "lesson", title: "First", text: "Read this first." }] }] };
    const body = JSON.stringify(course) + " ".repeat(1_500_000);
    const res = await request(app)
      .post("/courses/import")
      .set("content-type", "application/vnd.sensei.course+json")
      .send(body);
    expect(res.status, JSON.stringify(res.body)).toBe(201);
  });

  it("reads a question aloud", async () => {
    caller = person();
    const post = vi.spyOn(aiClient, "post").mockResolvedValue({ data: Buffer.from("RIFF") });
    const app = express().use(express.json()).use(module.router as never);
    const res = await request(app)
      .post("/speech")
      .send({ text: "What is a heap?", voice: "af_heart", speed: 1 })
      .expect(200);
    expect(res.headers["content-type"]).toContain("audio/wav");
    post.mockRestore();
  });

  it("tells its screens who is signed in", async () => {
    caller = person();
    const app = express().use(module.router as never);

    const response = await request(app).get("/me").expect(200);

    expect(response.body).toEqual({ userId: caller.userId });
  });

  it("adds a course once, and only undoes what it added", async () => {
    const auth = person();
    const tool = module.tools["sensei.add_course"] as WriteTool;

    await tool.propose({ auth, input: { curriculum: "sql" } });
    expect(await courses(auth)).toHaveLength(0);

    const first = await write("sensei.add_course", auth, { curriculum: "sql" });
    const again = await write("sensei.add_course", auth, { curriculum: "sql" });
    expect(again.description).toContain("nothing will change");
    expect(again.undoToken).toBeUndefined();
    expect(await courses(auth)).toHaveLength(1);

    await first.undo();
    expect(await courses(auth)).toHaveLength(0);
  });

  it("starts the next lesson, suggests it and can take it back", async () => {
    const auth = person();
    await write("sensei.add_course", auth, { curriculum: "python" });
    expect((await read("sensei.suggest_next", auth)).suggestions).toHaveLength(1);

    const started = await write("sensei.start_lesson", auth, {});
    const where = { id: (started.result as { itemId: string }).itemId };
    expect((await prisma.item.findFirstOrThrow({ where })).status).toBe("IN_PROGRESS");

    await started.undo();
    expect((await prisma.item.findFirstOrThrow({ where })).status).toBe("NOT_STARTED");
    expect((await read("sensei.recent_activity", auth)).items).toEqual([]);
  });

  it("says so when there is nothing to start", async () => {
    const tool = module.tools["sensei.start_lesson"] as WriteTool;
    await expect(tool.propose({ auth: person(), input: {} })).rejects.toMatchObject({ status: 404 });
  });

  it("keeps one person out of another's courses", async () => {
    const [alice, bob] = [person(), person()];
    const { result } = await write("sensei.add_course", alice, { curriculum: "sql" });
    caller = bob;
    const app = express().use(express.json()).use(module.router as never);

    await request(app).get(`/courses/${(result as { courseId: string }).courseId}`).expect(404);
    expect(await courses(bob)).toHaveLength(0);
  });
});
