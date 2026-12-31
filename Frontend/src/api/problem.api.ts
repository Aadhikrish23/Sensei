import apiClient from "./axios";
import type { Review } from "./frontendRound.api";
import type { Language, RunOutput, Shape } from "../lib/sandbox/runCode";

export type Mode = "PRACTICE" | "INTERVIEW";

export interface ProblemSummary {
  id: string;
  title: string;
  difficulty: "easy" | "medium" | "hard";
  topic: string;
  attempts: number;
  solved: boolean;
  revisitAt: string | null;
}

export interface Problem {
  id: string;
  title: string;
  difficulty: "easy" | "medium" | "hard";
  topic: string;
  statement: string;
  entry: Record<Language, string>;
  params: string[];
  shape?: Shape;
  samples: { args: unknown[]; expected: unknown }[];
  minutes: number;
  hintCount: number;
  hints: string[];
  attempts: AttemptSummary[];
}

// "jsx" is a React task, where the tests are the task's requirements.
export interface AttemptSummary {
  id: string;
  mode: Mode;
  language: Language | "jsx";
  testsPassed: number;
  testsTotal: number;
  timeTakenSeconds: number;
  hintsUsed: number;
  createdAt: string;
}

interface AttemptPlace {
  kind: "coding" | "react";
  problemId: string;
  title: string;
  solved: boolean;
}

// A finished timed interview, as listed.
export interface CodingInterview extends AttemptPlace {
  id: string;
  testsPassed: number;
  testsTotal: number;
  createdAt: string;
  followUps: number;
  answered: number;
}

// One attempt with its code and everything said about it.
export interface SavedAttempt extends AttemptPlace, AttemptSummary {
  code: string;
  statement?: string;
  followUps: FollowUp[] | null;
  review: Review | null;
  // Per hidden test. Absent for one handed in before these were kept.
  results?: { passed: boolean; error?: string }[] | null;
}

export interface Submission {
  attemptId: string;
  solved: boolean;
  testsPassed: number;
  testsTotal: number;
  results: { passed: boolean; ms: number; error?: string }[];
  // Absent when the server is older than the app.
  inBacklog?: boolean;
}

export interface FollowUp {
  question: string;
  answer?: string;
  score?: number;
  feedback?: string[];
}

export type Complexity =
  | { analyzable: false; reason: string }
  | {
      analyzable: true;
      time: string;
      space: string;
      variables: string;
      steps: string[];
      reference: { time: string; space: string };
    };

const unwrap = <T>(response: { data: { data: T } }) => response.data.data;

export const isDue = (problem: { revisitAt: string | null }) =>
  !!problem.revisitAt && new Date(problem.revisitAt) <= new Date();

export default {
  list: () =>
    apiClient.get<{ data: ProblemSummary[] }>("/problems").then(unwrap),
  get: (id: string) =>
    apiClient.get<{ data: Problem }>(`/problems/${id}`).then(unwrap),
  interviews: () =>
    apiClient
      .get<{ data: CodingInterview[] }>("/problems/interviews")
      .then(unwrap),
  attempt: (id: string) =>
    apiClient
      .get<{ data: SavedAttempt }>(`/problems/attempts/${id}`)
      .then(unwrap),
  hint: (id: string, mode: Mode) =>
    apiClient
      .post<{ data: { hints: string[] } }>(`/problems/${id}/hints`, { mode })
      .then(unwrap),
  solution: (id: string) =>
    apiClient
      .post<{
        data: { solution: Record<Language, string>; idea?: string[] };
      }>(`/problems/${id}/solution`)
      .then(unwrap),
  hiddenInputs: (id: string) =>
    apiClient
      .get<{ data: { inputs: unknown[][] } }>(`/problems/${id}/hidden-inputs`)
      .then(unwrap),
  submit: (
    id: string,
    submission: {
      mode: Mode;
      language: Language;
      code: string;
      timeTakenSeconds: number;
      outputs: RunOutput[];
    },
  ) =>
    apiClient
      .post<{ data: Submission }>(`/problems/${id}/attempts`, {
        ...submission,
        // Printed output stays in the browser.
        outputs: submission.outputs.map(({ value, error, ms }) => ({
          value,
          error,
          ms,
        })),
      })
      .then(unwrap),
  complexity: (id: string, language: Language, code: string) =>
    apiClient
      .post<{ data: Complexity }>(`/problems/${id}/complexity`, {
        language,
        code,
      })
      .then(unwrap),
  followUps: (attemptId: string) =>
    apiClient
      .post<{
        data: { followUps: FollowUp[] };
      }>(`/problems/attempts/${attemptId}/follow-ups`)
      .then(unwrap),
  answerFollowUp: (attemptId: string, index: number, answerText: string) =>
    apiClient
      .post<{
        data: { followUps: FollowUp[] };
      }>(`/problems/attempts/${attemptId}/follow-ups/${index}`, { answerText })
      .then(unwrap),
};
