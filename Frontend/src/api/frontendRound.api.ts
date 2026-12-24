import apiClient from "./axios";
import type { AttemptSummary, Mode } from "./problem.api";

export interface TaskSummary {
  id: string;
  title: string;
  difficulty: "easy" | "medium" | "hard";
  attempts: number;
  solved: boolean;
}

export interface Task {
  id: string;
  title: string;
  difficulty: "easy" | "medium" | "hard";
  statement: string;
  requirements: string[];
  starter: string;
  minutes: number;
  // Absent when the server is older than the app.
  attempts?: AttemptSummary[];
}

export interface Review {
  correctness: number;
  structure: number;
  accessibility: number;
  requirements: { text: string; met: boolean }[];
  strengths: string[];
  problems: string[];
}

export interface TaskReview {
  // Absent when the server is older than the app.
  attemptId?: string;
  solved: boolean;
  review: Review;
}

const unwrap = <T>(response: { data: { data: T } }) => response.data.data;

export default {
  list: () =>
    apiClient.get<{ data: TaskSummary[] }>("/frontend").then(unwrap),
  get: (id: string) =>
    apiClient.get<{ data: Task }>(`/frontend/${id}`).then(unwrap),
  submit: (
    id: string,
    submission: { mode: Mode; code: string; timeTakenSeconds: number },
  ) =>
    apiClient
      .post<{ data: TaskReview }>(`/frontend/${id}/submissions`, submission, {
        timeout: 90000,
      })
      .then(unwrap),
};
