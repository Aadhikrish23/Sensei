// The routes Hina mounts at /m/sensei. Signing up and signing in are Sensei's
// own and stay in app.ts.
import express, { type NextFunction, type Request, type Response } from "express";
import activityRouter from "../routes/activity.routes.js";
import aiRouter from "../routes/ai.routes.js";
import backlogRouter from "../routes/backlog.routes.js";
import courseRouter from "../routes/course.routes.js";
import reportRouter from "../routes/finalReport.routes.js";
import frontendRoundRouter from "../routes/frontendRound.routes.js";
import interviewRouter from "../routes/interview.routes.js";
import jdRouter from "../routes/jd.routes.js";
import languageRouter from "../routes/language.routes.js";
import problemRouter from "../routes/problem.routes.js";
import resumeRouter from "../routes/resume.routes.js";
import reviewRouter from "../routes/review.routes.js";
import sessionSummaryRouter from "../routes/sessionSummary.routes.js";
import speechRouter from "../routes/speech.routes.js";
import authenticate from "../middlewares/auth.middleware.js";
import { describe } from "../middlewares/errors.middleware.js";
import logger from "../utils/logger/logger.js";
import { ProblemError } from "./contract.js";

// A mistake in what was sent keeps its status and words; Hina answers anything
// else with a plain 500.
const asProblem = (error: unknown, _req: Request, _res: Response, next: NextFunction) => {
  const known = describe(error);
  if (!known || known.statusCode >= 500) return next(error);
  const code = (error as { code?: unknown }).code;
  next(
    new ProblemError(
      known.statusCode,
      typeof code === "string" ? code.toLowerCase() : "invalid_request",
      known.message,
    ),
  );
};

export function moduleRouter() {
  const router = express.Router();
  router.use((req, _res, next) => {
    req.body ??= {};
    req.requestId ??= crypto.randomUUID();
    req.logger = logger.child({ requestId: req.requestId });
    next();
  });

  // Hina's screens keep saved drafts per account, so they ask whose they are.
  router.get("/me", authenticate, (req, res) => {
    res.json({ userId: req.user!.id });
  });

  router.use("/resumes", resumeRouter);
  router.use("/jd", jdRouter);
  router.use("/ai", aiRouter);
  router.use("/interview", interviewRouter);
  router.use("/session-summary", sessionSummaryRouter);
  router.use("/report", reportRouter);
  router.use("/activity", activityRouter);
  router.use("/courses", courseRouter);
  router.use("/backlog", backlogRouter);
  router.use("/problems", problemRouter);
  router.use("/reviews", reviewRouter);
  router.use("/frontend", frontendRoundRouter);
  router.use("/language", languageRouter);
  router.use("/speech", speechRouter);

  router.use(asProblem);
  return router;
}
