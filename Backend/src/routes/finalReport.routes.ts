import express, { type Request, type Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getOwnedSession } from "../services/sessionAccess.js";
import { getTranscript } from "../services/transcript.service.js";
import authenticate from "../middlewares/auth.middleware.js";
import { aiDailyLimit, perUserLimiter } from "../middlewares/aiLimit.middleware.js";
import finalReportController from "../controllers/finalReport.controller.js";
import reportPdfController from "../controllers/reportPdf.controller.js";

const reportRouter = express.Router();

// Every download starts a browser on the server.
const pdfLimiter = perUserLimiter("REPORT_PDF", {
  max: 5,
  minutes: 1,
  message: "Too many downloads. Wait a minute and try again.",
});

reportRouter.post("/:sessionId/final-report",authenticate,aiDailyLimit,finalReportController.createFinalReport);

reportRouter.get("/:sessionId/final-report/pdf",authenticate,pdfLimiter,reportPdfController.downloadInterviewReportPDF);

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