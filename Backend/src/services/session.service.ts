import crypto from "crypto";
import jsonwebtoken from "jsonwebtoken";
import prisma from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";

// Each signed-in device has its own session, so signing in on a phone leaves
// the laptop signed in. Only a hash of its refresh token is stored.

export const hashToken = (token: string) =>
  crypto.createHash("sha256").update(token).digest("hex");

const refreshDays = () =>
  parseInt(process.env.REFRESH_TOKEN_EXPIRY?.replace("d", "") || "7");

export const refreshLifetimeMs = () => refreshDays() * 24 * 60 * 60 * 1000;

const sign = (user: { id: string; email: string | null }, type: "ACCESS" | "REFRESH") => {
  const secret = process.env[`${type}_TOKEN_SECRET`];
  const expiresIn = process.env[`${type}_TOKEN_EXPIRY`];
  if (!secret || !expiresIn) throw new Error("JWT configuration missing");

  return jsonwebtoken.sign({ id: user.id, email: user.email }, secret, {
    expiresIn: expiresIn as any,
    // Two devices signing in within the same second still get different tokens.
    jwtid: crypto.randomUUID(),
  });
};

const expired = () =>
  new AppError("Session expired, login again", 401, "SESSION_EXPIRED");

// Signing in is not yet inside a workspace, so the row is told which.
const start = async (user: { id: string; email: string | null; workspaceId: string }) => {
  const refreshToken = sign(user, "REFRESH");
  await prisma.session.deleteMany({
    where: { userId: user.id, expiresAt: { lt: new Date() } },
  });
  await prisma.session.create({
    data: {
      userId: user.id,
      workspaceId: user.workspaceId,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + refreshLifetimeMs()),
    },
  });
  return { userid: user.id, accessToken: sign(user, "ACCESS"), refreshToken };
};

// A refresh token works once: using it replaces it.
const refresh = async (token: string) => {
  const secret = process.env.REFRESH_TOKEN_SECRET;
  if (!secret) throw new Error("JWT configuration missing");
  try {
    jsonwebtoken.verify(token, secret);
  } catch {
    throw expired();
  }

  const session = await prisma.session.findFirst({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });
  if (!session || session.expiresAt < new Date()) throw expired();

  const refreshToken = sign(session.user, "REFRESH");
  // updateMany: signing out meanwhile removes the row, which is not an error.
  const { count } = await prisma.session.updateMany({
    where: { id: session.id },
    data: {
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + refreshLifetimeMs()),
    },
  });
  if (!count) throw expired();

  return {
    userid: session.userId,
    accessToken: sign(session.user, "ACCESS"),
    refreshToken,
  };
};

// Ends this device's session only. A token that is unknown is already signed out.
const end = (token: string) =>
  prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });

export default { start, refresh, end };
