import aiClient from "../lib/aiClient.js";
import prisma from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";
import sessionSummaryService from "./session-summary/sessionSummary.service.js";
import { getOwnedSession } from "./sessionAccess.js";

const generateFinalReport = async (
  userId: string,
  sessionId: string,
  requestId: string,
) => {
  const owned = await getOwnedSession(userId, sessionId);

  if (owned.finalReport) {
    return owned.finalReport;
  }

  if (!owned.completed) {
    throw new AppError(
      "Finish the interview before generating its report",
      400,
      "SESSION_ACTIVE",
    );
  }

  if (!(await sessionSummaryService.ensureSessionSummary(sessionId))) {
    throw new AppError(
      "No answers were submitted in this interview, so there is nothing to report",
      400,
      "EVALUATION_MISSING",
    );
  }

  // Row-level lock so concurrent requests for the same session serialize
  // instead of racing: the second request blocks here until the first
  // commits its finalReport, then sees it already set below and returns it
  // without calling the AI service again.
  return prisma.$transaction(
    async (tx) => {
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM "InterviewSession" WHERE id = ${sessionId} FOR UPDATE
      `;

      if (locked.length === 0) {
        throw new Error("Interview session not found");
      }

      // 1️⃣ Get interview session
      const session = await tx.interviewSession.findUnique({
        where: { id: sessionId },
        include: {
          resume: true,
          jobDescription: true,
          sessionSummary: true,
        },
      });

      if (!session) {
        throw new Error("Interview session not found");
      }
      if (session.finalReport) {
        return session.finalReport;
      }
      // 2️⃣ Extract required data
      // A coding average of 0 with no coding questions reads to the AI as a fail.
      const { codingAvg, codingQuestionCount, ...withoutCoding } =
        session.sessionSummary!;
      const payload = {
        sessionSummary: codingQuestionCount
          ? { ...withoutCoding, codingAvg, codingQuestionCount }
          : withoutCoding,
        resumeSkills: (session.resume?.parsedData as any)?.skills || [],
        jdSkills:
          (session.jobDescription?.parsedData as any)?.skills ||
          Object.keys(session.skillGraph ?? {}),
      };
      const response = await aiClient.post("/final-report", payload, {
        headers: {
          "x-request-id": requestId,
          "x-ai-type": "evaluation",
        },
      });

      // 3️⃣ Call AI service
      const aiReport = response.data;

      // 4️⃣ Save report
      await tx.interviewSession.update({
        where: { id: sessionId },
        data: {
          finalReport: aiReport,
          reportGeneratedAt: new Date(),
        },
      });

      return aiReport;
    },
    { timeout: 65000 }
  );
};

export default { generateFinalReport };
