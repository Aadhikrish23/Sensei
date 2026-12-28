import prisma from "../lib/prisma.js";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import type { User } from "../generated/prisma/client.js";
import {
  sendPasswordResetEmail,
  sendVerificationEmail,
} from "./email.service.js";
import sessionService, { hashToken } from "./session.service.js";
import { AppError } from "../utils/AppError.js";

const MINUTE = 60 * 1000;
const VERIFY_LIFETIME = 15 * MINUTE;
const RESET_LIFETIME = 30 * MINUTE;
// At most one email of each kind per address in this time.
const EMAIL_COOLDOWN = MINUTE;

const newToken = () => crypto.randomBytes(32).toString("hex");

// Sends the link, unless one went out a moment ago. A link still in time is
// sent again rather than replaced, so every email received so far works.
async function emailVerification(user: User) {
  const now = Date.now();
  const live =
    user.verificationToken &&
    user.verificationExpires &&
    user.verificationExpires.getTime() > now;
  const token = live ? user.verificationToken! : newToken();

  // Claimed before sending, so requests arriving together send one email.
  const { count } = await prisma.user.updateMany({
    where: {
      id: user.id,
      isEmailVerified: false,
      OR: [
        { verificationExpires: null },
        { verificationExpires: { lte: new Date(now + VERIFY_LIFETIME - EMAIL_COOLDOWN) } },
      ],
    },
    data: {
      verificationToken: token,
      verificationExpires: new Date(now + VERIFY_LIFETIME),
    },
  });
  if (!count) return;

  try {
    await sendVerificationEmail(
      user.email!,
      `${process.env.FRONTEND_URL}/verify-email?token=${token}`,
    );
  } catch (error) {
    // Nothing was sent, so asking again must not have to wait.
    await prisma.user.updateMany({
      where: { id: user.id, verificationToken: token },
      data: {
        verificationToken: user.verificationToken,
        verificationExpires: user.verificationExpires,
      },
    });
    throw error;
  }
}

const userExists = () => new AppError("User already exists", 400, "USER_EXISTS");

async function createUser(email: string, password: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing?.isEmailVerified) throw userExists();

  const hashed = await bcrypt.hash(password, 10);

  // Nobody has confirmed this address yet, so an earlier sign-up does not
  // reserve it: the newest password is the one that counts.
  if (existing) {
    const { count } = await prisma.user.updateMany({
      where: { id: existing.id, isEmailVerified: false },
      data: { password: hashed },
    });
    if (!count) throw userExists();
  }

  const user =
    existing ??
    (await prisma.user
      .create({ data: { email, password: hashed } })
      .catch((error) => {
        // Two sign-ups at the same moment.
        if (error?.code === "P2002") throw userExists();
        throw error;
      }));

  await emailVerification(user);

  return {
    id: user.id,
    email: user.email,
    isEmailVerified: false,
    createdAt: user.createdAt,
  };
}

const badLink = () =>
  new AppError("Invalid or expired verification link", 400, "INVALID_TOKEN");

// The link proves who owns the address, the password who made the account.
// Both are needed: anyone can sign up with somebody else's address.
async function verifyEmail(token: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { verificationToken: token },
  });
  // The link stays known after it is used, so opening it again says so.
  if (user?.isEmailVerified) {
    throw new AppError(
      "Your email is already verified. Sign in with your password.",
      400,
      "ALREADY_VERIFIED",
    );
  }
  if (!user?.verificationExpires || user.verificationExpires < new Date()) {
    throw badLink();
  }

  if (!(await bcrypt.compare(password, user.password ?? ""))) {
    throw new AppError(
      "That is not the password this account was made with. Try again, or choose a new one.",
      400,
      "BAD_PASSWORD",
    );
  }

  const { count } = await prisma.user.updateMany({
    // The password just checked must still be the current one.
    where: { id: user.id, verificationToken: token, password: user.password },
    data: {
      isEmailVerified: true,
      verificationExpires: null,
    },
  });
  if (!count) throw badLink();

  return sessionService.start(user);
}

// Says nothing about whether the address has an account.
async function resendVerification(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (user && !user.isEmailVerified) await emailVerification(user);
}

async function loginuser(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.password ?? ""))) {
    throw new AppError("Invalid credentials", 401, "INVALID_CREDENTIALS");
  }

  if (!user.isEmailVerified) {
    await emailVerification(user);
    return { status: "Not Verified" as const, isEmailVerified: false };
  }

  const session = await sessionService.start(user);
  return {
    status: "Verified" as const,
    id: user.id,
    isEmailVerified: true,
    accessToken: session.accessToken,
    refreshToken: session.refreshToken,
  };
}

// Says nothing about whether the address has an account.
async function forgotPassword(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return;

  const now = Date.now();
  const token = newToken();
  const { count } = await prisma.user.updateMany({
    where: {
      id: user.id,
      OR: [
        { resetExpires: null },
        { resetExpires: { lte: new Date(now + RESET_LIFETIME - EMAIL_COOLDOWN) } },
      ],
    },
    data: {
      resetTokenHash: hashToken(token),
      resetExpires: new Date(now + RESET_LIFETIME),
    },
  });
  if (!count) return;

  try {
    await sendPasswordResetEmail(
      user.email!,
      `${process.env.FRONTEND_URL}/reset-password?token=${token}`,
    );
  } catch (error) {
    await prisma.user.updateMany({
      where: { id: user.id, resetTokenHash: hashToken(token) },
      data: { resetTokenHash: user.resetTokenHash, resetExpires: user.resetExpires },
    });
    throw error;
  }
}

// What a new password always does: ends every session and every link.
const newPasswordData = async (password: string) => ({
  password: await bcrypt.hash(password, 10),
  resetTokenHash: null,
  resetExpires: null,
  verificationToken: null,
  verificationExpires: null,
  refreshToken: null,
  refreshExpires: null,
});

async function resetPassword(token: string, password: string) {
  const data = await newPasswordData(password);

  await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { resetTokenHash: hashToken(token) },
    });
    // The link came by email, so using it also confirms the address.
    const { count } = await tx.user.updateMany({
      where: { resetTokenHash: hashToken(token), resetExpires: { gt: new Date() } },
      data: { ...data, isEmailVerified: true },
    });
    if (!user || !count) {
      throw new AppError(
        "This link is invalid or has expired. Ask for a new one.",
        400,
        "INVALID_TOKEN",
      );
    }
    await tx.session.deleteMany({ where: { userId: user.id } });
  });
}

// Signs out every other device; this one gets a new session.
async function changePassword(userId: string, current: string, password: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError("Account not found", 404, "NOT_FOUND");

  // Not 401: the client treats that as an expired session.
  if (!(await bcrypt.compare(current, user.password ?? ""))) {
    throw new AppError("Your current password is not correct", 400, "BAD_PASSWORD");
  }

  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: await newPasswordData(password) }),
    prisma.session.deleteMany({ where: { userId } }),
  ]);
  return sessionService.start(user);
}

export default {
  createUser,
  loginuser,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  changePassword,
  refresh: sessionService.refresh,
  logout: sessionService.end,
};
