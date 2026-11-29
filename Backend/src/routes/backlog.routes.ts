import express, { type Request, type Response } from "express";
import authenticate from "../middlewares/auth.middleware.js";
import { aiPerUserLimiter } from "../middlewares/aiLimit.middleware.js";
import backlogService from "../services/backlog.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as schema from "../validations/course.validation.js";

const backlogRouter = express.Router();
backlogRouter.use(authenticate);

const handle = (
  work: (req: Request, userId: string, id: string) => Promise<unknown>,
) =>
  asyncHandler(async (req: Request, res: Response) => {
    const data = await work(req, req.user!.id, req.params.id as string);
    res.json({ status: "SUCCESS", data: data ?? null });
  });

backlogRouter.get(
  "/",
  handle(async (req, userId) => ({
    entries: await backlogService.list(
      userId,
      schema.backlogQuerySchema.parse(req.query),
    ),
    topics: await backlogService.topics(userId),
  })),
);
backlogRouter.patch(
  "/:id",
  handle((req, userId, id) =>
    backlogService.setStatus(
      userId,
      id,
      schema.backlogStatusSchema.parse(req.body).status,
    ),
  ),
);
backlogRouter.delete(
  "/:id",
  handle((_req, userId, id) => backlogService.remove(userId, id)),
);
backlogRouter.post(
  "/:id/retry",
  aiPerUserLimiter,
  handle((req, userId, id) =>
    backlogService.retry(
      userId,
      id,
      schema.retrySchema.parse(req.body).answerText,
      req.requestId,
    ),
  ),
);

export default backlogRouter;
