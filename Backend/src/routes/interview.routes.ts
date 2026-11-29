import express, { type Request, type Response } from "express";
import mockService from "../services/mock.service.js";
import { mockSchema } from "../validations/mock.validation.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import authenticate from "../middlewares/auth.middleware.js";
import interviewController from "../controllers/interview.controller.js";

const interviewRouter = express.Router();

interviewRouter.post(
  "/start-interview",
  authenticate,
  interviewController.startInterview,
);
interviewRouter.post(
  "/mocks",
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const data = await mockService.start(
      req.user!.id,
      mockSchema.parse(req.body),
      req.requestId,
    );
    res.status(201).json({ status: "SUCCESS", data });
  }),
);
interviewRouter.post(
  "/answer",
  authenticate,
  interviewController.submitInterviewAnswer,
);
interviewRouter.post(
  "/:sessionId/end",
  authenticate,
  interviewController.endInterview,
);
interviewRouter.get(
  "/",
  authenticate,
  interviewController.getAllSessions,
);
interviewRouter.get(
  "/:sessionId",
  authenticate,
  interviewController.getSessionByID,
);

export default interviewRouter;
