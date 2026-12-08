import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/AppError.js";

const isProduction = process.env.NODE_ENV === "production";

export const errorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const error =
    err instanceof Error ? err : new Error("Unknown error occurred");

  // 🧠 Determine status code
  let statusCode = 500;

  // The body parser fails before the request logger is attached.
  const bodyError = (err as { type?: string; status?: number }).type;

  if (err instanceof ZodError) statusCode = 400;
  else if (err instanceof AppError) statusCode = err.statusCode;
  else if (bodyError === "entity.too.large") statusCode = 413;
  else if (bodyError === "entity.parse.failed") statusCode = 400;

  // 🔥 Choose log level
  const level = statusCode >= 500 ? "error" : "warn";

  // 🔥 Structured logging
  (req.logger ?? { error: console.error, warn: console.warn })[level]({
    message: error.message,
    stack: isProduction ? undefined : error.stack,
    url: req.originalUrl,
    method: req.method,
    statusCode,
  });

  if (statusCode === 413) {
    return res.status(413).json({ status: "FAIL", message: "This is too large to send. Split it into smaller parts." });
  }
  if (bodyError === "entity.parse.failed") {
    return res.status(400).json({ status: "FAIL", message: "The request was not valid JSON." });
  }

  // 🧪 Zod Error
  if (err instanceof ZodError) {
    return res.status(400).json({
      status: "FAIL",
      errors: err.issues.map((e) => e.message),
    });
  }

  // 🧪 App Error
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      status: "ERROR",
      message: err.message,
    });
  }

  // 🧪 Default
  return res.status(statusCode).json({
    status: "ERROR",
    message: isProduction
      ? "Something went wrong"
      : error.message,
  });
};