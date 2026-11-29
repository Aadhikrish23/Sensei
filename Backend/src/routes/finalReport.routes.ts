import express, { type Request, type Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getOwnedSession } from "../services/sessionAccess.js";
import { getTranscript } from "../services/transcript.service.js";
import authenticate from "../middlewares/auth.middleware.js";
import finalReportController from "../controllers/finalReport.controller.js";
import reportPdfController from "../controllers/reportPdf.controller.js";

const reportRouter = express.Router();

reportRouter.post("/:sessionId/final-report",authenticate,finalReportController.createFinalReport);

reportRouter.get("/:sessionId/final-report/pdf",authenticate,reportPdfController.downloadInterviewReportPDF);

reportRouter.get(
  "/:sessionId/transcript",
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const sessionId = req.params.sessionId as string;
    await getOwnedSession(req.user!.id, sessionId);
    res.json({ status: "SUCCESS", data: await getTranscript(sessionId) });
  }),
);

export default reportRouter;