import interviewLogs from "../repositories/interviewLog.repo.js";

import prisma from "../lib/prisma.js";
import aiClient from "../lib/aiClient.js";
import { INTERVIEW_CONFIG } from "../config/interview.config.js";

import { AppError } from "../utils/AppError.js";
import backlogService from "./backlog.service.js";
import type { MockContext } from "./mock.service.js";
import sessionSummaryService from "./session-summary/sessionSummary.service.js";

async function createInterviewSession(
  userId: string,
  resumeId: string,
  jdId: string,
  difficulty: "easy" | "medium" | "hard",
  requestId: string
) {
  const resumeData = await prisma.resume.findFirst({
    where: { id: resumeId, userId },
  });

  if (!resumeData) {
 throw new AppError("Resume not found", 404, "RESUME_NOT_FOUND");  }

  const jdData = await prisma.jobDescription.findFirst({
    where: { id: jdId, userId },
  });

  if (!jdData) {
  throw new AppError("Job description not found", 404, "JD_NOT_FOUND");
  }

  if (!resumeData.parsedData) {
  throw new AppError(
    "Resume not analyzed yet",
    400,
    "RESUME_NOT_PARSED"
  );
}

if (!jdData.parsedData) {
  throw new AppError(
    "Job description not parsed yet",
    400,
    "JD_NOT_PARSED"
  );
}
  const existingSession = await prisma.interviewSession.findFirst({
    where: {
      userId,
      resumeId,
      jdId,
      completed: false,
    },
  });

  if (existingSession) {
    throw new AppError(
      "An active interview already exists for this resume and job description",400,"INTERVIEW-EXISTS"
    );
  }

  const roleCategory = jdData.roleCategory || "general";

  const match = await prisma.resumeJDMatch.findUnique({
    where: {
      resumeId_jdId: { resumeId, jdId },
    },
  });

  const strongSkills = (match?.strongSkills as string[]) || [];
  const missingSkills = (match?.missingSkills as string[]) || [];
  const partialSkills = (match?.partiallyMatchedSkills as string[]) || [];

  const allSkills = [...strongSkills, ...missingSkills, ...partialSkills];

  const skillGraph: any = {};

  allSkills.forEach((skill) => {
    skillGraph[skill] = {
      scores: [],
      confidence: 0,
      questions_asked: 0,
    };
  });

  /* Generate first question BEFORE creating session */

  const aiPayload = {
    roleCategory,
    difficulty,
    resumeData: resumeData.parsedData,
    jdData: jdData.parsedData,
    matchAnalysis: {
      strongSkills,
      missingSkills,
      partiallyMatchedSkills: partialSkills,
    },
    questionNumber: 1,
  };

const response = await aiClient.post(
  "/generate-question",
  aiPayload,
  {
    headers: {
      "x-request-id": requestId,
      "x-ai-type": "question_generation",
    },
  }
);
  if (!response.data || !response.data.question) {
    throw new Error("AI service failed to generate question");
  }

  const question = response.data.question;

  /* Now create session */

  const session = await prisma.interviewSession.create({
    data: {
      userId,
      resumeId,
      jdId,
      roleCategory,
      difficulty,
      skillGraph,
      totalQuestions: 1,
    },
  });

  /* Store question */

  await interviewLogs.createQuestion({
    sessionId: session.id,
    questionNumber: 1,
    questionText: question.questionText,
    questionType: question.questionType,
    difficulty: question.difficulty,
    skillTags: question.skillTags,
    roleCategory,
  });

  return {
    sessionId: session.id,
    questionNumber: 1,
    questionText: question.questionText,
    questionType: question.questionType,
    difficulty: question.difficulty,
    skillTags: question.skillTags,
  };
}

// Sessions whose answer is being scored. A second one meanwhile would be paid
// for and then overwrite the first.
const scoring = new Set<string>();

async function submitAnswer(
  userId: string,
  sessionId: string,
  questionNumber: number,
  answerText: string,
  requestId: string
) {
  const key = `${userId}:${sessionId}`;
  if (scoring.has(key)) {
    throw new AppError(
      "Your answer is already being scored. Wait a moment.",
      409,
      "ALREADY_SCORING"
    );
  }

  scoring.add(key);
  try {
    return await scoreAnswer(userId, sessionId, questionNumber, answerText, requestId);
  } finally {
    scoring.delete(key);
  }
}

async function scoreAnswer(
  userId: string,
  sessionId: string,
  questionNumber: number,
  answerText: string,
  requestId: string
) {
  const session = await prisma.interviewSession.findFirst({
    where: {
      userId: userId,
      id: sessionId,
    },
  });

  if (!session) {
  throw new AppError(
    "Interview session not found",
    404,
    "SESSION_NOT_FOUND"
  );
}

  if (session.completed) {
 throw new AppError(
    "Interview already completed",
    400,
    "SESSION_COMPLETED"
  );  }

  // Compare with the stored question, which is also what a resumed client shows.
  const latest = await interviewLogs.getLatestQuestion(sessionId);

  if (latest && questionNumber < latest.questionNumber) {
    throw new AppError(
      "That question has already been answered. Reload the interview.",
      409,
      "STALE_QUESTION"
    );
  }

  const question = await interviewLogs.getQuestion(sessionId, questionNumber);

  if (!question) {
throw new AppError(
    "Question not found",
    404,
    "QUESTION_NOT_FOUND"
  );  }

  // Mocks without documents carry their own scope.
  const mock = session.type === "JD" ? null : (session.context as MockContext);

  const resume = session.resumeId
    ? await prisma.resume.findUnique({ where: { id: session.resumeId } })
    : null;

  const jd = session.jdId
    ? await prisma.jobDescription.findUnique({ where: { id: session.jdId } })
    : null;

  if (!mock && (!resume?.parsedData || !jd?.parsedData)) {
    throw new AppError("Resume or job description not analyzed yet", 400, "DATA_NOT_READY");
  }

  const aiPayload = {
    questionText: question.questionText,
    answerText: answerText,
    questionType: question.questionType,
    difficulty: question.difficulty,
    skillTags: question.skillTags,
    resumeContext: resume?.parsedData || {},
    jdContext: jd?.parsedData || {},
    roundInstructions: mock?.instructions,
  };

  /* ---------- AI Evaluation ---------- */

const response = await aiClient.post(
  "/evaluate-answer",
  aiPayload,
  {
    headers: {
      "x-request-id": requestId,
      "x-ai-type": "evaluation",
    },
  }
);
  const evaluation = response.data.evaluation;
  const feedback = response.data.feedback;

  const evaluationScore =
    (evaluation.technical +
      evaluation.depth +
      evaluation.communication +
      evaluation.relevance) /
    4;

  const history = await interviewLogs.getSessionQuestions(sessionId);

  // Every path that ends or advances the interview stores this answer first.
  const saveAnswer = async () => {
    await interviewLogs.saveAnswer({
      sessionId,
      questionNumber,
      answerText,
      questionType: question.questionType,
    });

    await interviewLogs.saveEvaluation({
      sessionId,
      questionNumber,

      technical: evaluation.technical,
      depth: evaluation.depth,
      communication: evaluation.communication,
      relevance: evaluation.relevance,

      strengths: feedback.strengths,
      weaknesses: feedback.weaknesses,
      improvements: feedback.improvements,

      skillTags: question.skillTags,
    });

    if (backlogService.isPoorAnswer(evaluation)) {
      await backlogService.add(userId, {
        source: "MOCK",
        topic: question.skillTags[0] || session.roleCategory,
        question: question.questionText,
        sourceRef: `mock:${sessionId}:${questionNumber}`,
        courseId: session.courseId ?? undefined,
      });
    }
  };

  const finish = async (reason: string) => {
    await saveAnswer();
    await sessionSummaryService.finalizeSession(sessionId);

    return {
      evaluation,
      feedback,
      interviewComplete: true,
      reason,
    };
  };

  if (
    session.totalQuestions >=
    (mock?.maxQuestions ?? INTERVIEW_CONFIG.MAX_QUESTIONS)
  ) {
    return finish("MAX_QUESTIONS_REACHED");
  }

  if (
    session.durationMinutes &&
    Date.now() - session.createdAt.getTime() >= session.durationMinutes * 60000
  ) {
    return finish("TIME_UP");
  }

  /* ---------- LOW SCORE STREAK CHECK ---------- */

  const previousEvaluations = await prisma.interviewEvaluation.findMany({
    where: { sessionId, questionNumber: { lt: questionNumber } },
    orderBy: { questionNumber: "desc" },
    take: INTERVIEW_CONFIG.LOW_SCORE_STREAK_LIMIT - 1,
  });

  const streak = [evaluation, ...previousEvaluations];

  if (
    streak.length === INTERVIEW_CONFIG.LOW_SCORE_STREAK_LIMIT &&
    streak.every(
      (e) =>
        (e.technical + e.depth + e.relevance) / 3 <
        INTERVIEW_CONFIG.LOW_SCORE_THRESHOLD
    )
  ) {
    return finish("LOW_SCORE_STREAK");
  }

  /* ---------- SKILL COVERAGE CHECK ---------- */

  const skillSet = new Set<string>();

  history.forEach((q: any) => {
    q.skillTags.forEach((s: string) => skillSet.add(s));
  });

  const jdParsed = jd?.parsedData as any;
  const jdSkills: string[] = jdParsed?.skills || [];

  let coverage = 0;

  if (jdSkills.length > 0) {
    coverage = skillSet.size / jdSkills.length;
  }

  if (coverage >= INTERVIEW_CONFIG.TARGET_SKILL_COVERAGE) {
    return finish("SKILL_COVERAGE_COMPLETE");
  }

  const match =
    session.resumeId && session.jdId
      ? await prisma.resumeJDMatch.findUnique({
          where: {
            resumeId_jdId: { resumeId: session.resumeId, jdId: session.jdId },
          },
        })
      : null;

  const nextPayload = {
    resume_data: resume?.parsedData || {},
    jd_data: jd?.parsedData || {},

    match_result: {
      strongSkills: match?.strongSkills || [],
      missingSkills: mock?.topics ?? match?.missingSkills ?? [],
    },

    roundInstructions: mock?.instructions,

    previous_question: question.questionText,

    user_answer: answerText,

    evaluation_score: evaluationScore,

    skill_tags: question.skillTags,

    skill_graph: session.skillGraph || {},

    interview_history: history,
  };

  /* ---------- Generate Next Question ---------- */

  const next = await generateNextQuestion(nextPayload,requestId);

  /* ---------- NOW write to DB ---------- */

  if (next.interview_complete) {
    await prisma.interviewSession.update({
      where: { id: sessionId },
      data: {
        decision: next.decision,
        skillGraph: next.skill_graph,
      },
    });

    return { ...(await finish("AI_DECISION")), decision: next.decision };
  }

  await saveAnswer();

  const nextQuestion = next.question;
  const nextQuestionNumber = questionNumber + 1;

  await interviewLogs.createQuestion({
    sessionId,
    questionNumber: nextQuestionNumber,
    questionText: nextQuestion.questionText,
    questionType: nextQuestion.questionType,
    difficulty: nextQuestion.difficulty,
    skillTags: nextQuestion.skillTags,
    roleCategory: session.roleCategory,
  });

  await prisma.interviewSession.update({
    where: { id: sessionId },
    data: {
      skillGraph: next.skill_graph,
      totalQuestions: nextQuestionNumber,
    },
  });

  return {
    evaluation,
    feedback,

    nextQuestion: {
      questionNumber: nextQuestionNumber,
      questionText: nextQuestion.questionText,
      questionType: nextQuestion.questionType,
      difficulty: nextQuestion.difficulty,
      skillTags: nextQuestion.skillTags,
    },
  };
}

async function generateNextQuestion(payload: any, requestId: string) {
  const response = await aiClient.post(
  "/generate-next-question",
  payload,
  {
    headers: {
      "x-request-id": requestId,
      "x-ai-type": "question_generation",
    },
  }
);

  return response.data;
}

// Safe to call more than once: an interview that ended on its own returns its summary.
async function endInterviewSession(userId: string, sessionId: string) {
  const session = await prisma.interviewSession.findFirst({
    where: {
      id: sessionId,
      userId,
    },
  });

  if (!session) {
    throw new AppError("Interview session not found", 404, "SESSION_NOT_FOUND");
  }

  return sessionSummaryService.finalizeSession(sessionId);
}

async function getAllSession(userid: string) {
  const session = await prisma.interviewSession.findMany({
    where: {
      userId: userid,
    },
    select: {
      id: true,
      userId: true,
      resumeId: true,
      jdId: true,
      type: true,
      courseId: true,
      durationMinutes: true,
      roleCategory: true,
      decision: true,
      completed: true,
      createdAt: true,
      updatedAt: true,
      endedAt: true,
      sessionSummary:{
        select:{
          overallScore:true
        }
      }
    },
  });

  // A finished interview can be reported on once an answer was scored. Older
  // ones may have answers and no summary yet.
  const unsure = session.filter((s) => s.completed && !s.sessionSummary);
  const scored = new Set(
    unsure.length
      ? (
          await prisma.interviewEvaluation.findMany({
            where: { sessionId: { in: unsure.map((s) => s.id) } },
            distinct: ["sessionId"],
            select: { sessionId: true },
          })
        ).map((e) => e.sessionId)
      : [],
  );
  return session.map((s) => ({
    ...s,
    hasReport: s.completed && (!!s.sessionSummary || scored.has(s.id)),
  }));
}
async function getSessionById(userid: string, sessionId: string) {
  const session = await prisma.interviewSession.findFirst({
    where: {
      userId: userid,
      id: sessionId,
    },
    select: {
      id: true,
      userId: true,
      resumeId: true,
      jdId: true,
      type: true,
      courseId: true,
      durationMinutes: true,
      roleCategory: true,
      decision: true,
      completed: true,
      createdAt: true,
      updatedAt: true,
      endedAt: true,
      sessionSummary:{
        select:{
          overallScore:true
        }
      }
    },
  });
  const latestQuestion = await interviewLogs.getLatestQuestion(sessionId);
  if (!session) {
throw new AppError(
    "Interview session not found",
    404,
    "SESSION_NOT_FOUND"
  );  }
  // The scores so far, so the interview screen can show them after a reload.
  const evaluations = await prisma.interviewEvaluation.findMany({
    where: { sessionId },
    orderBy: { questionNumber: "asc" },
    select: {
      questionNumber: true,
      technical: true,
      depth: true,
      communication: true,
      relevance: true,
      strengths: true,
      weaknesses: true,
      improvements: true,
      skillTags: true,
    },
  });
  return { session, question: latestQuestion, evaluations };
}
export default {
  createInterviewSession,
  submitAnswer,
  generateNextQuestion,
  endInterviewSession,
  getAllSession,
  getSessionById,
};
