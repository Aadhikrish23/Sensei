import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import interviewService from "../services/interview.service.js";
import { AppError } from "../utils/AppError.js";

const completeInterviewSession = asyncHandler(
  async (req: Request, res: Response) => {
    const sessionId = req.params.sessionId as string;

    const summary = await interviewService.endInterviewSession(
      req.user!.id,
      sessionId,
    );

    if (!summary) {
      throw new AppError(
        "No answers were submitted in this interview",
        400,
        "EVALUATION_MISSING",
      );
    }

    return res.status(200).json({
      status: "SUCCESS",
      data: summary,
    });
  },
);

const allsessions = asyncHandler(async (req: Request, res: Response) => {
  const sessions = await interviewService.getAllSession(req.user!.id);

  return res.status(200).json({
    status: "SUCCESS",
    data: sessions,
  });
});

export default { completeInterviewSession, allsessions };
