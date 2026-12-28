import { afterAll, describe, expect, it } from "vitest";
import jwt from "jsonwebtoken";
import request from "supertest";
import { randomUUID } from "node:crypto";

const { default: app } = await import("../src/app.js");
const { default: prisma } = await import("../src/lib/prisma.js");

afterAll(() => prisma.$disconnect());

async function signIn() {
  const user = await prisma.user.create({
    data: { email: `${randomUUID()}@test.dev`, password: "x" },
  });
  const token = jwt.sign({ id: user.id }, process.env.ACCESS_TOKEN_SECRET!);
  return { ...user, auth: { Authorization: `Bearer ${token}` } };
}

const createCourse = (auth: Record<string, string>) =>
  request(app)
    .post("/api/courses")
    .set(auth)
    .send({ curriculum: "dsa" })
    .expect(201);

describe("workspaces", () => {
  it("gives each person's rows their own workspace, children included", async () => {
    const [alice, bob] = [await signIn(), await signIn()];
    expect(alice.workspaceId).not.toBe(bob.workspaceId);

    await Promise.all([createCourse(alice.auth), createCourse(bob.auth)]);

    for (const person of [alice, bob]) {
      const where = { course: { userId: person.id } };
      const course = await prisma.course.findFirstOrThrow({
        where: { userId: person.id },
      });
      const modules = await prisma.courseModule.findMany({ where });
      const items = await prisma.item.findMany({ where: { module: where } });

      expect(items.length).toBeGreaterThan(0);
      const found = [course, ...modules, ...items].map((row) => row.workspaceId);
      expect([...new Set(found)]).toEqual([person.workspaceId]);
    }
  });
});
