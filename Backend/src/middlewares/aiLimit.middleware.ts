import type { NextFunction, Request, Response } from "express";
import rateLimit from "express-rate-limit";
import { countAiRequest } from "../services/aiUsage.service.js";

// Per signed-in user, so these must run after authentication.
export const perUserLimiter = (
  type: string,
  { max, minutes, message }: { max: number; minutes: number; message: string },
) =>
  rateLimit({
    windowMs: minutes * 60 * 1000,
    max,
    keyGenerator: (req) => req.user!.id,
    skip: () => process.env.NODE_ENV === "test",
    handler: (req, res) => {
      req.logger?.warn({
        event: "RATE_LIMIT_HIT",
        type,
        requestId: req.requestId,
        userId: req.user?.id,
        url: req.originalUrl,
      });
      res.status(429).json({ status: "FAIL", message });
    },
  });

export const aiPerUserLimiter = perUserLimiter("AI_PER_USER", {
  max: 10,
  minutes: 1,
  message: "Too many requests. Wait a minute and try again.",
});

export const aiDailyLimit = (req: Request, _res: Response, next: NextFunction) => {
  if (process.env.NODE_ENV === "test") return next();
  countAiRequest(req.user!.id).then(() => next(), next);
};

// For every route that can call the paid AI.
export const paidAi = [aiPerUserLimiter, aiDailyLimit];
