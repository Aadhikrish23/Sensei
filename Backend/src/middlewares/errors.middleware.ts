import { Request, Response, NextFunction } from "express";
import { isAxiosError } from "axios";
import { MulterError } from "multer";
import { ZodError } from "zod";
import { AppError } from "../utils/AppError.js";

// A mistake in what was sent, with the words for it. Everything else is ours.
const UPLOAD_TOO_LARGE = "This file is too large. The limit is 5 MB.";

type Known = { statusCode: number; message: string };

const databaseError = (err: Error): Known | null => {
  const { code, meta } = err as { code?: string; meta?: unknown };
  if (code === "P2002") {
    return { statusCode: 409, message: "This was already saved. Reload the page." };
  }
  if (code === "P2025") {
    return { statusCode: 404, message: "This no longer exists." };
  }
  if (code === "P2003") {
    // A token outlives its account by a few minutes.
    return JSON.stringify(meta ?? "").includes("_userId_fkey")
      ? { statusCode: 401, message: "This account no longer exists." }
      : { statusCode: 409, message: "Something this belongs to no longer exists. Reload the page." };
  }
  // PostgreSQL text cannot hold a zero byte.
  if (err.name.startsWith("PrismaClient") && /0x00|\\u0000 cannot be converted/.test(err.message)) {
    return { statusCode: 400, message: "The text contains a character that cannot be saved." };
  }
  return null;
};

export const describe = (err: unknown): Known | null => {
  if (err instanceof ZodError) {
    return { statusCode: 400, message: err.issues[0]?.message ?? "Invalid request" };
  }
  if (err instanceof AppError) return { statusCode: err.statusCode, message: err.message };
  if (err instanceof MulterError) {
    return err.code === "LIMIT_FILE_SIZE"
      ? { statusCode: 413, message: UPLOAD_TOO_LARGE }
      : { statusCode: 400, message: "Send one PDF file as the resume." };
  }
  if (!(err instanceof Error)) return null;

  const known = databaseError(err);
  if (known) return known;

  // Its status is the AI service's answer to us, not our answer to the page.
  if (isAxiosError(err)) {
    return { statusCode: 502, message: "The AI service did not respond. Please try again." };
  }

  const { type, status, expose } = err as {
    type?: string;
    status?: number;
    expose?: boolean;
  };
  if (type === "entity.too.large") {
    return { statusCode: 413, message: "This is too large to send. Split it into smaller parts." };
  }
  if (type === "entity.parse.failed") {
    return { statusCode: 400, message: "The request was not valid JSON." };
  }
  // Express and its parsers put a status on what they refuse.
  const refused = expose || err instanceof URIError;
  if (refused && status && status >= 400 && status < 500) {
    return { statusCode: status, message: "The request could not be read." };
  }
  // An upload cut off halfway has no status of its own.
  if (/^(Multipart: |Unexpected end of (form|file)|Malformed part header|Malformed content type)/.test(err.message)) {
    return { statusCode: 400, message: "The upload was incomplete. Send the file again." };
  }
  return null;
};

// Also decides what is worth an alert.
export const statusOf = (err: unknown) => describe(err)?.statusCode ?? 500;

export const errorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (res.headersSent) return next(err);

  const isProduction = process.env.NODE_ENV === "production";
  const error =
    err instanceof Error ? err : new Error("Unknown error occurred");
  const known = describe(err);
  const statusCode = known?.statusCode ?? 500;

  const level = statusCode >= 500 ? "error" : "warn";

  // The body parser can fail before the request logger is attached.
  (req.logger ?? { error: console.error, warn: console.warn })[level]({
    message: error.message,
    stack: isProduction ? undefined : error.stack,
    url: req.originalUrl,
    method: req.method,
    statusCode,
  });

  if (err instanceof ZodError) {
    return res.status(400).json({
      status: "FAIL",
      errors: err.issues.map((e) => e.message),
    });
  }

  if (known) {
    return res.status(statusCode).json({
      status: err instanceof AppError ? "ERROR" : "FAIL",
      message: known.message,
      ...(err instanceof AppError ? { code: err.code } : {}),
    });
  }

  return res.status(500).json({
    status: "ERROR",
    message: isProduction ? "Something went wrong" : error.message,
  });
};
