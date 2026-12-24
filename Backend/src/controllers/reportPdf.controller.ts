import { Request, Response } from "express";
import { getOwnedSession } from "../services/sessionAccess.js";
import { generateInterviewReportPDF } from "../services/reportPdf.service.js";

import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/AppError.js";
import { getTranscript } from "../services/transcript.service.js";
import sessionSummaryService from "../services/session-summary/sessionSummary.service.js";

 const downloadInterviewReportPDF = asyncHandler(async (
  req: Request,
  res: Response,
) => {
  const sessionId = req.params.sessionId as string;
  const session = await getOwnedSession(req.user!.id, sessionId);

  if (!session.finalReport) {
    throw new AppError("Report not found. Open the report first.", 400);
  }

  const summary = await sessionSummaryService.ensureSessionSummary(sessionId);

  if (!summary) {
    throw new AppError("No answers were submitted in this interview", 400);
  }

  const transcripts = (await getTranscript(sessionId)).map((entry) => ({
    question: entry.question,
    answer: entry.answer,
    score: entry.score,
    missing: entry.weaknesses,
  }));

  const pdf = await generateInterviewReportPDF(
    session.finalReport,
    summary,
    transcripts,
    {
      category: session.roleCategory,
      startedAt: session.createdAt,
      timeZone:
        typeof req.query.timeZone === "string" ? req.query.timeZone : undefined,
    },
  );

  res.setHeader(
    "Content-Disposition",
    `attachment; filename=sensei-report-${sessionId}.pdf`,
  );

  res.setHeader("Content-Type", "application/pdf");

  res.send(pdf);
});


export default {downloadInterviewReportPDF}