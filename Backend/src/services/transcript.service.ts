import { AnswerLogModel } from "../models/AnswerLog.js";
import { EvaluationLogModel } from "../models/EvaluationLog.js";
import { QuestionLogModel } from "../models/QuestionLog.js";

// Every question with its answer and feedback, matched by question number.
export const getTranscript = async (sessionId: string) => {
  const [questions, answers, evaluations] = await Promise.all([
    QuestionLogModel.find({ sessionId }).sort({ questionNumber: 1 }).lean(),
    AnswerLogModel.find({ sessionId }).lean(),
    EvaluationLogModel.find({ sessionId }).lean(),
  ]);

  return questions.map((q) => {
    const answer = answers.find((a) => a.questionNumber === q.questionNumber);
    const evaluation = evaluations.find(
      (e) => e.questionNumber === q.questionNumber,
    );

    return {
      questionNumber: q.questionNumber,
      question: q.questionText,
      answer: answer?.answerText ?? "",
      score: evaluation
        ? Math.round(
            (evaluation.technical + evaluation.depth + evaluation.relevance) / 3,
          )
        : null,
      strengths: evaluation?.strengths ?? [],
      weaknesses: evaluation?.weaknesses ?? [],
      improvements: evaluation?.improvements ?? [],
    };
  });
};
