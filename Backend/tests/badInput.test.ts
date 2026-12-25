import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { makePdf } from "./pdf.js";

vi.mock("../src/lib/aiClient.js", () => ({ default: { post: vi.fn() } }));

const { default: app } = await import("../src/app.js");
const { default: prisma } = await import("../src/lib/prisma.js");
const { statusOf } = await import("../src/middlewares/errors.middleware.js");
const { extractTextFromPDF } = await import("../src/services/pdfText.service.js");

const uploads = path.join(process.cwd(), "uploads/resumes");
const created: string[] = [];

beforeAll(async () => {
  await mongoose.connect(process.env.LOCAL_URL_Mongo!);
});
afterEach(() => vi.restoreAllMocks());
afterAll(async () => {
  for (const id of created) for (const name of await filesOf(id)) await rm(path.join(uploads, name));
  await mongoose.disconnect();
  await prisma.$disconnect();
});

const filesOf = async (userId: string) =>
  (await readdir(uploads).catch(() => [] as string[])).filter((n) => n.startsWith(userId));

const makeUser = async () => {
  const user = await prisma.user.create({
    data: { email: `${randomUUID()}@example.test`, password: "x", isEmailVerified: true },
  });
  created.push(user.id);
  const token = jwt.sign({ id: user.id }, process.env.ACCESS_TOKEN_SECRET!);
  return { id: user.id, auth: { Authorization: `Bearer ${token}` } };
};

const upload = (auth: Record<string, string>, file: Buffer, contentType = "application/pdf") =>
  request(app)
    .post("/api/resumes/upload")
    .set(auth)
    .attach("Resume", file, { filename: "cv.pdf", contentType });

describe("resume upload", () => {
  it("stores a PDF and its text", async () => {
    const user = await makeUser();
    await upload(user.auth, makePdf("Seven years of Kotlin")).expect(201);
    const resume = await prisma.resume.findFirstOrThrow({ where: { userId: user.id } });
    expect(resume.extractedText).toContain("Seven years of Kotlin");
    expect(await filesOf(user.id)).toHaveLength(1);
  });

  it("refuses what it cannot read, and keeps no file of it", async () => {
    const user = await makeUser();
    await upload(user.auth, Buffer.from("not a pdf at all")).expect(400);
    await upload(user.auth, Buffer.from("%PDF-1.4 broken")).expect(400);
    const long = await upload(user.auth, makePdf("page", 21)).expect(400);
    expect(long.body.message).toMatch(/at most 20 pages/);
    await upload(user.auth, makePdf("x"), "text/plain").expect(415);
    await upload(user.auth, Buffer.alloc(6 * 1024 * 1024)).expect(413);
    await request(app)
      .post("/api/resumes/upload")
      .set(user.auth)
      .attach("Other", makePdf("x"), "cv.pdf")
      .expect(400);
    expect(await filesOf(user.id)).toEqual([]);
    expect(await prisma.resume.count({ where: { userId: user.id } })).toBe(0);
  });

  it("removes the file when its row cannot be saved", async () => {
    const user = await makeUser();
    vi.spyOn(prisma.resume, "create").mockRejectedValueOnce(new Error("database down") as never);
    await upload(user.auth, makePdf("x")).expect(500);
    expect(await filesOf(user.id)).toEqual([]);
  });

  it("gives up on a slow file, and reads the next one", async () => {
    await expect(extractTextFromPDF(makePdf("x"), 1)).rejects.toMatchObject({ code: "PDF_TOO_SLOW" });
    expect(await extractTextFromPDF(makePdf("next"))).toContain("next");
  });

  it("reads a few at a time and keeps answering meanwhile", async () => {
    let ticks = 0;
    const timer = setInterval(() => ticks++, 5);
    const results = await Promise.allSettled(
      [1, 2, 3].map(() => extractTextFromPDF(makePdf("words", 20))),
    );
    clearInterval(timer);
    expect(results.map((r) => r.status)).toEqual(["fulfilled", "fulfilled", "rejected"]);
    expect((results[2] as PromiseRejectedResult).reason.statusCode).toBe(503);
    expect(ticks).toBeGreaterThan(5);
  });
});

describe("requests the server cannot use", () => {
  const TEXT = "We look for a Kotlin developer who knows caching. ".repeat(4);

  it("are answered as the sender's mistake", async () => {
    const user = await makeUser();
    const jd = (body: string, type = "application/json") =>
      request(app).post("/api/jd/upload").set(user.auth).set("Content-Type", type).send(body);

    await jd(JSON.stringify({ title: "Kotlin role", rawText: TEXT })).expect(201);
    await jd("{ broken").expect(400);
    await jd(JSON.stringify({ title: "x".repeat(600 * 1024) })).expect(413);
    await jd("title", "text/plain").expect(400);
    await jd(JSON.stringify({ title: "Kotlin role", rawText: TEXT, roleCategory: "c".repeat(101) })).expect(400);
    await jd(JSON.stringify({ title: "Kotlin role", rawText: `${TEXT}\u0000` })).expect(400);
    const long = await jd(JSON.stringify({ title: "Kotlin role", rawText: "x".repeat(15001) })).expect(400);
    expect(long.body.errors[0]).toBe("The job description is too long. Keep it to 15,000 characters.");
    await request(app).post("/api/auth/login").expect(400);
    await request(app).get("/api/jd/%E0%A4%A").set(user.auth).expect(400);
  });

  it("answers 401 for a token whose account is gone", async () => {
    const user = await makeUser();
    await prisma.user.delete({ where: { id: user.id } });
    await request(app).post("/api/jd/upload").set(user.auth).send({ title: "Kotlin role", rawText: TEXT }).expect(401);
  });

  it("keeps faults of the server or the AI service as such", () => {
    expect(statusOf(new Error("boom"))).toBe(500);
    expect(statusOf(Object.assign(new Error("x"), { isAxiosError: true, status: 400 }))).toBe(502);
    expect(statusOf(Object.assign(new Error("x"), { status: 404 }))).toBe(500);
  });
});

describe("developer tools", () => {
  const load = (NODE_ENV: string) =>
    spawnSync(
      process.execPath,
      [
        "--import",
        "tsx",
        "-e",
        `import("./src/app.ts").then(({ default: app }) => {
          const server = app.listen(0, "127.0.0.1", async () => {
            const at = "http://127.0.0.1:" + server.address().port;
            const codes = [];
            for (const p of ["/api-docs/", "/test-error"]) codes.push((await fetch(at + p)).status);
            console.log("CODES " + codes);
            process.exit(0);
          });
        });`,
      ],
      { env: { ...process.env, NODE_ENV, SENTRY_DSN: "" }, encoding: "utf8" },
    ).stdout;

  it("are not served in production", () => {
    expect(load("production")).toContain("CODES 404,404");
    expect(load("test")).toContain("CODES 200,500");
  }, 90000);
});

describe("logging", () => {
  it("creates its folder on a fresh copy", async () => {
    const cwd = await mkdtemp(path.join(os.tmpdir(), "sensei-logs-"));
    const url = (file: string) => new URL(file, import.meta.url).href;
    const { stderr, status } = spawnSync(
      process.execPath,
      [
        "--import",
        url("../node_modules/tsx/dist/loader.mjs"),
        "-e",
        `import(${JSON.stringify(url("../src/utils/logger/logger.ts"))}).then(({ default: m }) => {
          (m.default ?? m).info("hello");
          setTimeout(() => process.exit(0), 1500);
        });`,
      ],
      { cwd, env: { ...process.env, NODE_ENV: "development" }, encoding: "utf8" },
    );
    const files = await readdir(path.join(cwd, "logs")).catch(() => []);
    await rm(cwd, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    expect(files.some((f) => f.startsWith("backend")), stderr).toBe(true);
    expect(status, stderr).toBe(0);
  });
});
