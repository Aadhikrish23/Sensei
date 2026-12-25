import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import request from "supertest";
import { randomUUID } from "node:crypto";

const sendMail = vi.hoisted(() => vi.fn());
vi.mock("resend", () => ({
  Resend: class {
    emails = { send: sendMail };
  },
}));
vi.mock("../src/lib/aiClient.js", () => ({ default: { post: vi.fn() } }));

const { default: app } = await import("../src/app.js");
const { default: prisma } = await import("../src/lib/prisma.js");

const PASSWORD = "First-pass1";
const OTHER = "Second-pass2";

beforeEach(() => {
  sendMail.mockReset();
  sendMail.mockResolvedValue({ data: { id: "sent" } });
});
afterAll(() => prisma.$disconnect());

const post = (path: string, body: object = {}) =>
  request(app).post(`/api/auth/${path}`).send(body);
const newEmail = () => `${randomUUID()}@example.test`;

// The token in the last email's link.
const lastToken = () =>
  /token=([a-f0-9]+)/.exec(sendMail.mock.calls.at(-1)![0].html)![1]!;

const makeUser = async (data: object = {}) => {
  const email = newEmail();
  const user = await prisma.user.create({
    data: { email, password: await bcrypt.hash(PASSWORD, 4), isEmailVerified: true, ...data },
  });
  const token = jwt.sign({ id: user.id, email }, process.env.ACCESS_TOKEN_SECRET!);
  return { id: user.id, email, auth: { Authorization: `Bearer ${token}` } };
};

const cookieOf = (res: request.Response) => res.headers["set-cookie"]![0]!.split(";")[0]!;
const login = async (email: string, password = PASSWORD) =>
  cookieOf(await post("login", { email, password }).expect(200));
const refresh = (cookie: string) => post("refresh").set("Cookie", cookie);

// As if the last email went out a while ago.
const waitOut = (email: string) =>
  prisma.user.updateMany({
    where: { email },
    data: {
      verificationExpires: new Date(Date.now() + 5 * 60000),
      resetExpires: new Date(Date.now() + 5 * 60000),
    },
  });

describe("confirming an email address", () => {
  it("needs the emailed link and the password", async () => {
    const email = newEmail();
    await post("signup", { email, password: PASSWORD }).expect(201);
    const token = lastToken();

    await post("verify-email", { token }).expect(400);
    await post("verify-email", { token, password: OTHER }).expect(400);
    await request(app).get(`/api/auth/verify-email?token=${token}`).expect(404);
    expect((await prisma.user.findUniqueOrThrow({ where: { email } })).isEmailVerified).toBe(false);

    const res = await post("verify-email", { token, password: PASSWORD }).expect(200);
    expect(res.body.Data.accessToken).toBeTruthy();
    await refresh(cookieOf(res)).expect(200);
    const used = await post("verify-email", { token, password: PASSWORD }).expect(400);
    expect(used.body).toMatchObject({ code: "ALREADY_VERIFIED", message: expect.stringMatching(/already verified/) });
    expect(used.headers["set-cookie"]).toBeUndefined();
    const unknown = await post("verify-email", { token: "nope", password: PASSWORD }).expect(400);
    expect(unknown.body.message).toMatch(/Invalid or expired/);
  });

  it("lets the address be signed up again until it is confirmed", async () => {
    const email = newEmail();
    await post("signup", { email, password: PASSWORD }).expect(201);
    await post("signup", { email, password: OTHER }).expect(201);

    const token = lastToken();
    await post("verify-email", { token, password: PASSWORD }).expect(400);
    await post("verify-email", { token, password: OTHER }).expect(200);
    const again = await post("signup", { email, password: PASSWORD }).expect(400);
    expect(again.body.message).toBe("User already exists");
  });

  it("handles two sign-ups at once", async () => {
    const body = { email: newEmail(), password: PASSWORD };
    const results = await Promise.all([post("signup", body), post("signup", body)]);
    for (const { status } of results) expect([201, 400]).toContain(status);
    expect(sendMail).toHaveBeenCalledTimes(1);
  });

  it("sends one email a minute, and earlier links keep working", async () => {
    const email = newEmail();
    await post("signup", { email, password: PASSWORD }).expect(201);
    const token = lastToken();
    await post("login", { email, password: PASSWORD }).expect(200);
    await post("resend-verification", { email }).expect(200);
    expect(sendMail).toHaveBeenCalledTimes(1);

    await waitOut(email);
    await Promise.all([1, 2, 3].map(() => post("resend-verification", { email }).expect(200)));
    expect(sendMail).toHaveBeenCalledTimes(2);
    expect(lastToken()).toBe(token);
    await post("verify-email", { token, password: PASSWORD }).expect(200);
  });

  it("says when the email could not be sent, and can be asked again at once", async () => {
    const email = newEmail();
    sendMail.mockResolvedValueOnce({ data: null, error: { message: "down" } });
    const res = await post("signup", { email, password: PASSWORD }).expect(502);
    expect(res.body.message).toMatch(/couldn't send the email/);

    await post("resend-verification", { email }).expect(200);
    expect(sendMail).toHaveBeenCalledTimes(2);
  });

  it("does not tell which addresses have an account", async () => {
    const known = await makeUser();
    for (const path of ["resend-verification", "forgot-password"]) {
      const a = await post(path, { email: known.email }).expect(200);
      const b = await post(path, { email: newEmail() }).expect(200);
      expect(b.body).toEqual(a.body);
    }
  });
});

describe("a forgotten password", () => {
  it("is replaced through the emailed link, once, and signs out everywhere", async () => {
    const user = await makeUser();
    const cookie = await login(user.email);
    await post("forgot-password", { email: user.email }).expect(200);
    await post("forgot-password", { email: user.email }).expect(200);
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(sendMail.mock.calls[0]![0].to).toBe(user.email);

    const token = lastToken();
    const row = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(JSON.stringify(row)).not.toContain(token);

    await post("reset-password", { token, password: "short" }).expect(400);
    await post("reset-password", { token, password: OTHER }).expect(200);
    await post("reset-password", { token, password: PASSWORD }).expect(400);
    await refresh(cookie).expect(401);
    await post("login", { email: user.email, password: PASSWORD }).expect(401);
    await login(user.email, OTHER);
  });

  it("refuses an expired link", async () => {
    const user = await makeUser();
    await post("forgot-password", { email: user.email }).expect(200);
    await prisma.user.update({
      where: { id: user.id },
      data: { resetExpires: new Date(Date.now() - 1000) },
    });
    await post("reset-password", { token: lastToken(), password: OTHER }).expect(400);
    await login(user.email);
  });

  it("also confirms the address", async () => {
    const user = await makeUser({ isEmailVerified: false });
    await post("forgot-password", { email: user.email }).expect(200);
    await post("reset-password", { token: lastToken(), password: OTHER }).expect(200);
    await login(user.email, OTHER);
  });
});

describe("changing the password", () => {
  it("needs the current one, and keeps only this device signed in", async () => {
    const user = await makeUser();
    const cookie = await login(user.email);
    const change = (body: object) => post("change-password", body).set(user.auth);

    await post("change-password", { currentPassword: PASSWORD, password: OTHER }).expect(401);
    await change({ currentPassword: "wrong", password: OTHER }).expect(400);
    await refresh(cookie).expect(200);

    const res = await change({ currentPassword: PASSWORD, password: OTHER }).expect(200);
    await refresh(cookieOf(res)).expect(200);
    expect(await prisma.session.count({ where: { userId: user.id } })).toBe(1);
    await post("login", { email: user.email, password: PASSWORD }).expect(401);
  });
});

describe("sessions", () => {
  it("keeps each device signed in until it signs out", async () => {
    const user = await makeUser();
    const laptop = await login(user.email);
    const phone = await login(user.email);
    expect(phone).not.toBe(laptop);

    const renewed = cookieOf(await refresh(laptop).expect(200));
    await refresh(laptop).expect(401);
    await post("logout").set("Cookie", phone).expect(200);
    await refresh(phone).expect(401);
    await refresh(renewed).expect(200);
  });

  it("clears expired sessions when signing in", async () => {
    const user = await makeUser();
    const old = await login(user.email);
    await prisma.session.updateMany({
      where: { userId: user.id },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    await refresh(old).expect(401);
    await login(user.email);
    expect(await prisma.session.count({ where: { userId: user.id } })).toBe(1);
  });

  it("answers only our own pages", async () => {
    const user = await makeUser();
    const cookie = await login(user.email);
    await post("logout").set("Cookie", cookie).set("Origin", "https://elsewhere.example").expect(403);
    await refresh(cookie).expect(200);
    for (const origin of ["app://sensei", "https://localhost"]) {
      await post("login", { email: user.email, password: PASSWORD }).set("Origin", origin).expect(200);
    }
  });
});

describe("password rules", () => {
  it("are said in plain words", async () => {
    const res = await post("signup", { email: newEmail(), password: "Ab1!" }).expect(400);
    expect(res.body.errors).toEqual(["Use at least 8 characters for your password"]);
  });
});
