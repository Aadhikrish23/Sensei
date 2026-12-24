export interface InterviewSession {
  id: string
  resumeId: string | null
  jdId: string | null
  type: string
  durationMinutes: number | null
  roleCategory: string
  decision?: string | null
  completed: boolean
  createdAt: string
  updatedAt: string
  endedAt?: string | null

  finalReport?: unknown
  reportGeneratedAt?: string | null
  // The overall score out of 100, once the interview is finished.
  sessionSummary?: { overallScore: number } | null
  // Whether anything was answered. Absent when the server is older than the app.
  hasReport?: boolean
}

export interface MatchResult {
  matchPercentage: number
  strongSkills: string[]
  missingSkills: string[]
  partiallyMatchedSkills: string[]
  improvementSuggestions: string[]
}

export interface StartInterviewRequest {
  resumeId: string
  jdId: string
  difficulty: "easy" | "medium" | "hard"
}

export interface StartInterviewResponse {
  sessionId: string
  questionNumber: number
  questionText: string
  questionType: string
  difficulty: string
  skillTags: string[]
}

export interface SubmitAnswerRequest {
  sessionId: string
  questionNumber: number
  answerText: string
}

export interface InterviewQuestion {
  questionNumber: number
  questionText: string
  questionType: string
  difficulty: string
  skillTags: string[]
}

export interface Evaluation {
  technical: number
  depth: number
  communication: number
  relevance: number
}

// One scored answer, as shown during the interview.
export interface AnswerRecord extends Evaluation {
  questionNumber: number
  strengths: string[]
  weaknesses: string[]
  improvements: string[]
  skillTags: string[]
}

export interface AnswerResponse {
  evaluation: Evaluation
  feedback: {
    strengths: string[]
    weaknesses: string[]
    improvements: string[]
  }
  nextQuestion?: InterviewQuestion
  interviewComplete?: boolean
}