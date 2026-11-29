import rateLimit from "express-rate-limit";

// Per signed-in user, so it must run after authentication.
export const aiPerUserLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  keyGenerator: (req) => req.user!.id,
  skip: () => process.env.NODE_ENV === "test",
  handler: (req, res) => {
    req.logger?.warn({
      event: "RATE_LIMIT_HIT",
      type: "AI_PER_USER",
      requestId: req.requestId,
      userId: req.user?.id,
      url: req.originalUrl,
    });
    res.status(429).json({
      status: "FAIL",
      message: "Too many requests. Wait a minute and try again.",
    });
  },
});
