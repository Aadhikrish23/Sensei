import { execSync } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import pg from "pg";
import { randomUUID } from "node:crypto";

const { importData } = await import("../src/hina/import.js");
const { default: prisma } = await import("../src/lib/prisma.js");

// A second schema of the test database stands in for Hina's.
const inSchema = (params: string) => {
  const url = new URL(process.env.DATABASE_URL!);
  url.search = params;
  return url.toString();
};
const source = inSchema("");
const target = inSchema("?options=-c%20search_path%3Dhina_import");
const hina = new pg.Client({ connectionString: target });

const email = `${randomUUID()}@test.dev`;
let userId: string;

beforeAll(async () => {
  await hina.connect();
  await hina.query("drop schema if exists hina_import cascade");
  execSync("npx prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL: inSchema("?schema=hina_import") },
  });

  const user = await prisma.user.create({
    data: {
      email,
      password: "x",
      courses: {
        create: {
          name: "Mine",
          goal: "g",
          level: "l",
          modules: {
            create: { title: "m", order: 1, after: ["a", "b"], items: { create: { title: "i", order: 1, data: [1, 2] } } },
          },
        },
      },
    },
  });
  userId = user.id;
}, 60000);

afterAll(async () => {
  await hina.query("drop schema if exists hina_import cascade");
  await hina.end();
  await prisma.course.deleteMany({ where: { userId } });
  await prisma.user.delete({ where: { id: userId } });
  await prisma.$disconnect();
});

const run = (dryRun: boolean, to = { userId: randomUUID(), workspaceId: randomUUID() }) =>
  importData({ source, account: email, targetUrl: target, ...to, dryRun, onProgress: () => {} });

const count = async (table: string) =>
  (await hina.query(`select count(*)::int as n from "${table}"`)).rows[0].n;

describe("importing an account into Hina", () => {
  const to = { userId: randomUUID(), workspaceId: randomUUID() };

  it("writes nothing in a dry run", async () => {
    const result = await run(true, to);

    expect(result).toMatchObject({ ok: true, message: "Would import 3 rows. Nothing was written." });
    expect(await count("User")).toBe(0);
  });

  it("copies the account into the given person and workspace", async () => {
    expect(await run(false, to)).toMatchObject({ ok: true });

    const course = (await hina.query(`select * from "Course"`)).rows;
    expect(course).toMatchObject([{ name: "Mine", userId: to.userId, workspace_id: to.workspaceId }]);
    const item = (await hina.query(`select * from "Item"`)).rows;
    expect(item).toMatchObject([{ title: "i", data: [1, 2], workspace_id: to.workspaceId }]);
    expect((await hina.query(`select "after" from "CourseModule"`)).rows[0].after).toEqual(["a", "b"]);
    // The source keeps its owner.
    expect(await prisma.course.count({ where: { userId } })).toBe(1);
  });

  it("refuses a second run", async () => {
    const result = await run(false, to);

    expect(result).toMatchObject({ ok: false });
    expect(await count("Course")).toBe(1);
  });

  it("refuses an email nobody has", async () => {
    const result = await importData({
      source,
      account: "nobody@test.dev",
      targetUrl: target,
      ...to,
      dryRun: true,
      onProgress: () => {},
    });
    expect(result.ok).toBe(false);
  });
});
