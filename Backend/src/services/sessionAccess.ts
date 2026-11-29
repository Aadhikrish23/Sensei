import prisma from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";

// Someone else's session looks exactly like a missing one.
export async function getOwnedSession(userId: string, sessionId: string) {
  const session = await prisma.interviewSession.findFirst({
    where: { id: sessionId, userId },
    include: { sessionSummary: true },
  });

  if (!session) {
    throw new AppError("Interview session not found", 404, "SESSION_NOT_FOUND");
  }

  return session;
}
