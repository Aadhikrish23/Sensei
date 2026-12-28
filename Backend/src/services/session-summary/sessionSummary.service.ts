import prisma from "../../lib/prisma.js";
import activityService from "../activity.service.js";


import sessionSummaryEngine from "./sessionSummary.engine.js";
import { SessionSummaryInput } from "../../types/sessionSummary.types.js";
import { AppError } from "../../utils/AppError.js";
// Returns the stored summary, creating it on first call.
// null means no answer was ever evaluated, so there is nothing to score.
const ensureSessionSummary = async (sessionId: string) => {

  const session = await prisma.interviewSession.findUnique({
    where: { id: sessionId },
    include: {
      sessionSummary: true,
      jobDescription: true
    }
  })

  if (!session) {
    throw new AppError("Interview session not found", 404, "SESSION_NOT_FOUND");
  }

  if (session.sessionSummary) {
    return session.sessionSummary
  }

  // What was asked and how it was scored
  const evaluationLogs = await prisma.interviewEvaluation.findMany({
    where: { sessionId },
    orderBy: { questionNumber: "asc" }
  })
  const questionLogs = await prisma.interviewQuestion.findMany({
    where: { sessionId },
    orderBy: { questionNumber: "asc" }
  })

  if (!evaluationLogs.length) {
    return null
  }

  const evaluations = evaluationLogs.map((e: any) => ({
    technical: e.technical,
    depth: e.depth,
    communication: e.communication,
    relevance: e.relevance,
    codingScore: e.codeCorrectness,
    skillTags: e.skillTags ?? []
  }))

  const questions = questionLogs.map((q: any) => ({
    type: q.questionType,
    skillTags: q.skillTags ?? []
  }))

  const skillGraph = Object.entries(session.skillGraph ?? {}).map(
    ([skill, data]: any) => ({
      skill,
      confidence: data.confidence,
      scores: data.scores,
      questions_asked: data.questions_asked
    })
  )

  // A mock without a job description is measured against its own topics.
  const jdParsed = (session.jobDescription?.parsedData ?? {
    skills: Object.keys(session.skillGraph ?? {})
  }) as any

const jdSkills: string[] = jdParsed?.skills ?? []

  const engineInput: SessionSummaryInput = {
    evaluations,
    questions,
    skillGraph,
    jdSkills
  }

  const summary = sessionSummaryEngine.computeSessionSummary(engineInput)

  const data = {
    sessionId,

    technicalAvg: summary.technicalAvg,
    depthAvg: summary.depthAvg,
    communicationAvg: summary.communicationAvg,
    relevanceAvg: summary.relevanceAvg,
    codingAvg: summary.codingAvg,

    topicCoverageScore: summary.topicCoverageScore,
    consistencyScore: summary.consistencyScore,
    confidenceScore: summary.confidenceScore,

    overallScore: summary.overallScore,

    strongSkillTags: summary.strongSkillTags,
    weakSkillTags: summary.weakSkillTags,

    theoryQuestionCount: summary.theoryQuestionCount,
    codingQuestionCount: summary.codingQuestionCount
  }

  // upsert: two requests may finalize the same session at once
  return prisma.sessionSummary.upsert({
    where: { sessionId },
    create: data,
    update: {}
  })
}

// Marks the interview over and scores it. Idempotent.
const finalizeSession = async (sessionId: string) => {
  const session = await prisma.interviewSession.findUniqueOrThrow({
    where: { id: sessionId }
  })

  const durationSeconds =
    session.durationSeconds ??
    Math.floor((Date.now() - session.createdAt.getTime()) / 1000)

  if (!session.endedAt) {
    await prisma.interviewSession.update({
      where: { id: sessionId },
      data: {
        completed: true,
        endedAt: new Date(),
        durationSeconds
      }
    })
  }

  const summary = await ensureSessionSummary(sessionId)

  // An interview ended without any answer is not an action worth reviewing.
  if (summary) {
    await activityService.recordActivity(
      session.userId,
      "MOCK_COMPLETED",
      sessionId,
      {
        roleCategory: session.roleCategory,
        difficulty: session.difficulty,
        score: Math.round(summary.overallScore),
        // An interview left open overnight did not take all night.
        durationSeconds: Math.min(durationSeconds, 2 * 60 * 60)
      },
      session.courseId ?? undefined
    )
  }

  return summary
}

export default { ensureSessionSummary, finalizeSession }
