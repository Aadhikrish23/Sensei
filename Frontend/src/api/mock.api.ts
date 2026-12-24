import apiClient from "./axios";
import type { InterviewQuestion } from "../types/interview.types";

export type Round = "SYSTEM_DESIGN" | "FRONTEND" | "BEHAVIORAL" | "TOPIC";
export type Difficulty = "easy" | "medium" | "hard";

export interface MockOptions {
  round: Round;
  courseId?: string;
  // One group of a ready-made course.
  moduleId?: string;
  // Ask about the whole course, not only what was started or finished.
  everything?: boolean;
  difficulty: Difficulty;
  durationMinutes: number;
  company?: string;
}

export interface TranscriptEntry {
  questionNumber: number;
  question: string;
  answer: string;
  score: number | null;
  strengths: string[];
  weaknesses: string[];
  improvements: string[];
}

export default {
  start: (options: MockOptions) =>
    apiClient
      .post<{ data: InterviewQuestion & { sessionId: string } }>(
        "/interview/mocks",
        options,
      )
      .then((response) => response.data.data),
  transcript: (sessionId: string) =>
    apiClient
      .get<{ data: TranscriptEntry[] }>(`/report/${sessionId}/transcript`)
      .then((response) => response.data.data),
};
