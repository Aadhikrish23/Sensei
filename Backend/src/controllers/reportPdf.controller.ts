import { Request, Response } from "express";
import { getOwnedSession } from "../services/sessionAccess.js";
import { generateInterviewReportPDF } from "../services/reportPdf.service.js";

import { QuestionLogModel } from "../models/QuestionLog.js";
import { AnswerLogModel } from "../models/AnswerLog.js";
import { EvaluationLogModel } from "../models/EvaluationLog.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/AppError.js";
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

  const questions = await QuestionLogModel.find({ sessionId }).sort({
    questionNumber: 1,
  });
  const answers = await AnswerLogModel.find({ sessionId });
  const evaluations = await EvaluationLogModel.find({ sessionId });

  // Match by question number: an unanswered question must not shift the rest.
  const transcripts = questions.map((q) => ({
    question: q.questionText,
    answer:
      answers.find((a) => a.questionNumber === q.questionNumber)?.answerText ??
      "",
    missing:
      evaluations.find((e) => e.questionNumber === q.questionNumber)
        ?.weaknesses ?? [],
  }));

  const pdf = await generateInterviewReportPDF(
    session.finalReport,
    summary,
    transcripts,
  );

  res.setHeader(
    "Content-Disposition",
    `attachment; filename=sensei-report-${sessionId}.pdf`,
  );

  res.setHeader("Content-Type", "application/pdf");

  res.send(pdf);
});


export default {downloadInterviewReportPDF}