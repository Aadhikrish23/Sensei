import apiClient from "./axios";

export interface Language {
  code: string;
  name: string;
  script: string;
  levels: string[];
  cardKinds: { id: string; label: string }[];
  readingLabel: string;
  speechLocale: string;
}

export interface Flashcard {
  id: string;
  kind: string;
  front: string;
  back: string;
  reading: string | null;
  intervalDays: number;
  dueAt: string;
}

export type Grade = "again" | "hard" | "good" | "easy";

export interface QuizQuestion {
  cardId: string;
  front: string;
  choices: string[];
}

export interface QuizResult {
  score: number;
  results: {
    cardId: string;
    front: string;
    answer: string;
    correct: boolean;
  }[];
}

export interface PlacementQuestion {
  level: string;
  question: string;
  choices: string[];
}

export interface Message {
  role: "user" | "partner";
  text: string;
  translation?: string;
  correction?: string;
}

const SLOW = { timeout: 90000 };
const unwrap = <T>(response: { data: { data: T } }) => response.data.data;
const base = (courseId: string) => `/language/courses/${courseId}`;

export default {
  languages: () =>
    apiClient.get<{ data: Language[] }>("/language").then(unwrap),
  cards: (courseId: string) =>
    apiClient
      .get<{
        data: { cards: Flashcard[]; due: number };
      }>(`${base(courseId)}/cards`)
      .then(unwrap),
  addCard: (
    courseId: string,
    card: { kind: string; front: string; back: string; reading?: string },
  ) => apiClient.post(`${base(courseId)}/cards`, card),
  generateCards: (courseId: string, kind: string, topic: string) =>
    apiClient
      .post<{ data: { added: number } }>(
        `${base(courseId)}/cards/generate`,
        { kind, topic },
        SLOW,
      )
      .then(unwrap),
  review: (cardId: string, grade: Grade) =>
    apiClient.post(`/language/cards/${cardId}/review`, { grade }),
  removeCard: (cardId: string) =>
    apiClient.delete(`/language/cards/${cardId}`),
  quiz: (courseId: string) =>
    apiClient
      .get<{ data: { questions: QuizQuestion[] } }>(`${base(courseId)}/quiz`)
      .then(unwrap),
  gradeQuiz: (
    courseId: string,
    answers: { cardId: string; choice: string }[],
  ) =>
    apiClient
      .post<{ data: QuizResult }>(`${base(courseId)}/quiz`, { answers })
      .then(unwrap),
  startPlacement: (courseId: string) =>
    apiClient
      .post<{
        data: { questions: PlacementQuestion[] };
      }>(`${base(courseId)}/placement`, {}, SLOW)
      .then(unwrap),
  finishPlacement: (courseId: string, answers: number[]) =>
    apiClient
      .post<{
        data: { level: string; correct: number; total: number };
      }>(`${base(courseId)}/placement/answers`, { answers })
      .then(unwrap),
  converse: (courseId: string, messages: Message[]) =>
    apiClient
      .post<{
        data: { reply: string; translation: string; correction: string };
      }>(
        `${base(courseId)}/converse`,
        {
          messages: messages
            .slice(-20)
            .map(({ role, text }) => ({ role, text })),
        },
        SLOW,
      )
      .then(unwrap),
};

// Listening practice with the browser's own voices.
export const speak = (value: string, locale: string) => {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(value);
  utterance.lang = locale;
  window.speechSynthesis.speak(utterance);
};
