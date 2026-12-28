import prisma from "../lib/prisma.js";

// Every question with its answer and feedback, matched by question number.
export const getTranscript = async (sessionId: string) => {
  const [questions, answers, evaluations] = await Promise.all([
    prisma.interviewQuestion.findMany({
      where: { sessionId },
      orderBy: { questionNumber: "asc" },
    }),
    prisma.interviewAnswer.findMany({ where: { sessionId } }),
    prisma.interviewEvaluation.findMany({ where: { sessionId } }),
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
