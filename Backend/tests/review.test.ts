// Holds the fixes from the review of the module work.
import { execSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

const { default: prisma, poolSettings } = await import("../src/lib/prisma.js");
const { default: sessions } = await import("../src/services/session.service.js");

afterAll(() => prisma.$disconnect());

describe("workspaces", () => {
  it("gives a sign-in the account's workspace, and the repair fixes rows without one", async () => {
    const user = await prisma.user.create({
      data: { email: `${randomUUID()}@test.dev`, password: "x" },
    });
    await sessions.start(user);
    const where = { userId: user.id };
    expect(await prisma.session.findMany({ where })).toMatchObject([{ workspaceId: user.workspaceId }]);

    await prisma.session.updateMany({ where, data: { workspaceId: "00000000-0000-0000-0000-000000000000" } });
    execSync("npx prisma db execute --file prisma/repair-workspaces.sql");
    expect(await prisma.session.findMany({ where })).toMatchObject([{ workspaceId: user.workspaceId }]);

    await prisma.user.delete({ where: { id: user.id } });
  }, 60000);

  // Prisma joins findUnique calls of different requests into one query, which
  // under Hina would run in only one of their workspaces.
  it("has no findUnique in the source", () => {
    const found = (readdirSync("src", { recursive: true }) as string[]).filter(
      (f) =>
        f.endsWith(".ts") &&
        !f.startsWith("generated") &&
        readFileSync(`src/${f}`, "utf8").includes(".findUnique"),
    );
    expect(found).toEqual([]);
  });

  it("uses a schema named in the URL for hand-written SQL too", () => {
    expect(poolSettings("postgresql://a@localhost/db?schema=other").pool).toMatchObject({
      options: "-c search_path=other",
    });
  });
});
