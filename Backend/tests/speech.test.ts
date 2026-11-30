import { afterAll, describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";
import request from "supertest";
import { randomUUID } from "node:crypto";

const aiPost = vi.hoisted(() => vi.fn());
vi.mock("../src/lib/aiClient.js", () => ({ default: { post: aiPost } }));

const { default: app } = await import("../src/app.js");
const { default: prisma } = await import("../src/lib/prisma.js");

afterAll(async () => {
  await prisma.$disconnect();
});

async function signIn() {
  const user = await prisma.user.create({
    data: { email: `${randomUUID()}@example.test`, password: "x", isEmailVerified: true },
  });
  return { Authorization: `Bearer ${jwt.sign({ id: user.id }, process.env.ACCESS_TOKEN_SECRET!)}` };
}

const body = { text: "What is a closure?", voice: "af_heart", speed: 1 };

describe("speech", () => {
  it("passes the audio through to a signed-in user", async () => {
    aiPost.mockResolvedValue({ data: new TextEncoder().encode("RIFF-audio").buffer });
    const auth = await signIn();

    const res = await request(app).post("/api/speech").set(auth).send(body).expect(200);

    expect(res.headers["content-type"]).toBe("audio/wav");
    expect(Buffer.from(res.body).toString()).toBe("RIFF-audio");
    expect(aiPost.mock.calls[0]![1]).toEqual(body);
  });

  it("refuses bad input and strangers, and reports a missing voice", async () => {
    const auth = await signIn();
    const ask = (change: object) =>
      request(app).post("/api/speech").set(auth).send({ ...body, ...change });

    await request(app).post("/api/speech").send(body).expect(401);
    await ask({ text: "" }).expect(400);
    await ask({ text: "a".repeat(401) }).expect(400);
    await ask({ voice: "someone" }).expect(400);
    await ask({ speed: 5 }).expect(400);

    aiPost.mockRejectedValue(new Error("down"));
    const res = await ask({}).expect(503);
    expect(res.body.message).toBe("The voice is not available right now.");
  });
});

describe("origins", () => {
  const preflight = (origin: string) =>
    request(app).options("/api/auth/login").set("Origin", origin).set("Access-Control-Request-Method", "POST");

  it("lets the desktop and Android apps in, and no stranger", async () => {
    for (const origin of ["app://sensei", "https://localhost"]) {
      const mine = await preflight(origin);
      expect(mine.headers["access-control-allow-origin"]).toBe(origin);
    }
    const other = await preflight("https://elsewhere.example");
    expect(other.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
