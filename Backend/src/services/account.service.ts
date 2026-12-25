import bcrypt from "bcryptjs";
import prisma from "../lib/prisma.js";
import { AiMetadataModel } from "../models/AiMetadata.js";
import { AnswerLogModel } from "../models/AnswerLog.js";
import { EvaluationLogModel } from "../models/EvaluationLog.js";
import { QuestionLogModel } from "../models/QuestionLog.js";
import { AppError } from "../utils/AppError.js";
import { deleteUserResumeFiles } from "./storage.services.js";

// Removes a user and everything stored about them. Files and interview logs go
// first, so a failure leaves the account in place and the request can be retried.
const deleteAccount = async (userId: string, password: string) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError("Account not found", 404, "NOT_FOUND");
  }

  // Not 401: the client treats that as an expired session.
  if (!(await bcrypt.compare(password, user.password))) {
    throw new AppError("That password is not correct", 400, "BAD_PASSWORD");
  }

  await deleteUserResumeFiles(userId);

  const sessions = await prisma.interviewSession.findMany({
    where: { userId },
    select: { id: true },
  });
  const inSessions = { sessionId: { $in: sessions.map((s) => s.id) } };
  await Promise.all([
    QuestionLogModel.deleteMany(inSessions),
    AnswerLogModel.deleteMany(inSessions),
    EvaluationLogModel.deleteMany(inSessions),
    AiMetadataModel.deleteMany(inSessions),
  ]);

  // Sessions block the user delete; every other record cascades from it.
  await prisma.$transaction([
    prisma.interviewSession.deleteMany({ where: { userId } }),
    prisma.aiUsage.deleteMany({ where: { key: userId } }),
    prisma.user.delete({ where: { id: userId } }),
  ]);
};

export default { deleteAccount };
