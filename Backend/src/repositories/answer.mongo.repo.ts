import { AnswerLogModel } from "../models/AnswerLog.js";

export type CreateAnswerInput = {
  sessionId: string;
  questionNumber: number;
  answerText: string;
  questionType: "THEORY" | "APPLIED";
  responseTimeSeconds?: number;
  editedCount?: number;
};

export async function createAnswer(data: CreateAnswerInput) {
  // Upsert so a retried submission overwrites instead of hitting the unique index.
  const answer = await AnswerLogModel.findOneAndUpdate(
    { sessionId: data.sessionId, questionNumber: data.questionNumber },
    {
      ...data,
      answerLength: data.answerText.length,
      submittedAt: new Date(),
    },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  );

  return answer;
}