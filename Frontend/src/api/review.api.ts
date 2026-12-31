import apiClient from "./axios";
import type { Activity } from "./activity.api";

export interface PlanStep {
  kind: "revisit" | "revise" | "backlog" | "course" | "mock" | "cards";
  // The course item a "revise" step is about.
  itemId?: string;
  // Which rule put it on the list (Backend/src/services/review.service.ts).
  reason:
    | "cards_due"
    | "revisit_due"
    | "practice_missed"
    | "mock_low_score"
    | "revise_due"
    | "course_next"
    | "weak_topic";
  text: string;
  to: string;
}

export interface TopicStrength {
  topic: string;
  average: number | null;
  answers: number;
  open: number;
  cleared: number;
  weak: boolean;
}

// How far along the suggested order someone is: one language, then DSA.
export interface JobPath {
  steps: {
    step: "language" | "dsa";
    course: { id: string; name: string } | null;
    done: number;
    total: number;
    finished: boolean;
  }[];
  // Handed in or finished in the last 7 days.
  codingWeek: number;
  mocksWeek: number;
}

export interface Overview {
  total: number;
  streak: number;
  today: { name: string; entries: Activity[] }[];
  week: {
    days: { day: string; actions: number }[];
    itemsCompleted: number;
    problemsSolved: number;
    mocksTaken: number;
    mockScores: { day: string; title: string; score: number }[];
    minutes: { name: string; minutes: number }[];
  };
  topics: TopicStrength[];
  language: {
    wordsKnown: number;
    kanjiKnown: number;
    quizScores: { day: string; title: string; score: number }[];
  };
  plan: PlanStep[];
  // Null for someone who only learns languages; absent on an older server.
  path?: JobPath | null;
}

export default {
  overview: () =>
    apiClient
      .get<{ data: Overview }>("/reviews", {
        params: {
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
      })
      .then((response) => response.data.data),
  revised: (itemId: string, result: "got" | "again") =>
    apiClient.post(`/courses/items/${itemId}/review`, { result }),
};
