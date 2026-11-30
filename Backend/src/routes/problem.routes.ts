import express, { type Request, type Response } from "express";
import authenticate from "../middlewares/auth.middleware.js";
import { aiPerUserLimiter } from "../middlewares/aiLimit.middleware.js";
import problemService from "../services/problem.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as schema from "../validations/problem.validation.js";

const problemRouter = express.Router();
problemRouter.use(authenticate);

const handle = (
  work: (req: Request, userId: string, id: string) => unknown,
  status = 200,
) =>
  asyncHandler(async (req: Request, res: Response) => {
    const data = await work(req, req.user!.id, req.params.id as string);
    res.status(status).json({ status: "SUCCESS", data });
  });

problemRouter.get("/", handle((_req, userId) => problemService.list(userId)));
problemRouter.get(
  "/:id",
  handle((_req, userId, id) => problemService.detail(userId, id)),
);
problemRouter.post(
  "/:id/hints",
  handle((req, userId, id) =>
    problemService.nextHint(userId, id, schema.hintSchema.parse(req.body).mode),
  ),
);
problemRouter.post(
  "/:id/solution",
  handle((_req, userId, id) => problemService.revealSolution(userId, id)),
);
problemRouter.get(
  "/:id/hidden-inputs",
  handle((_req, _userId, id) => problemService.hiddenInputs(id)),
);
problemRouter.post(
  "/:id/attempts",
  handle(
    (req, userId, id) =>
      problemService.submit(userId, id, schema.submitSchema.parse(req.body)),
    201,
  ),
);
problemRouter.post(
  "/:id/complexity",
  aiPerUserLimiter,
  handle((req, _userId, id) => {
    const { language, code } = schema.complexitySchema.parse(req.body);
    return problemService.complexity(id, language, code, req.requestId);
  }),
);
problemRouter.post(
  "/attempts/:id/follow-ups",
  aiPerUserLimiter,
  handle((req, userId, id) =>
    problemService.followUps(userId, id, req.requestId),
  ),
);
problemRouter.post(
  "/attempts/:id/follow-ups/:index",
  aiPerUserLimiter,
  handle((req, userId, id) =>
    problemService.answerFollowUp(
      userId,
      id,
      Number(req.params.index),
      schema.followUpSchema.parse(req.body).answerText,
      req.requestId,
    ),
  ),
);

export default problemRouter;
