import apiClient from "./axios";
import type { CurriculumFile, FileItem } from "../lib/curriculumFile";

export type Track = "TECH" | "LANGUAGE";
export type ItemStatus = "NOT_STARTED" | "IN_PROGRESS" | "DONE";
export type Move = "up" | "down";

export type ItemType =
  | "learn"
  | "practice"
  | "lesson"
  | "quiz"
  | "problem"
  | "checkpoint";

export type Difficulty = "Easy" | "Medium" | "Hard";

// What a ready-made course keeps on an item. A problem has the first group, a
// quiz has the second; the rest is shared.
export interface ItemData {
  group?: string;
  // On a group's checkpoint: what the group is about.
  about?: string;
  difficulty?: Difficulty;
  shape?: string;
  shapeAbout?: string;
  note?: string;
  premium?: boolean;
  neetcode?: string;
  // The same problem in Sensei's own editor.
  practiceId?: string;
  score?: number;
  total?: number;
  attempts?: number;
}

export interface Item {
  id: string;
  // Set on the items a ready-made course owns.
  key: string | null;
  title: string;
  type: ItemType;
  data: ItemData | null;
  resourceUrl: string | null;
  linkOk: boolean | null;
  status: ItemStatus;
}

export interface CourseModule {
  id: string;
  key: string | null;
  about: string | null;
  // Ids of the groups to learn first.
  after: string[];
  title: string;
  items: Item[];
}

export interface CourseSummary {
  id: string;
  name: string;
  track: Track;
  goal: string;
  level: string;
  language: string | null;
  // The ready-made course this is a copy of, if any.
  curriculum: string | null;
  progress: { done: number; total: number };
  nextItem: { id: string; title: string } | null;
}

export interface Course extends CourseSummary {
  modules: CourseModule[];
}

export type NewCourse = Pick<Course, "name" | "track" | "goal" | "level"> & {
  language?: string;
};

export interface Curriculum {
  id: string;
  name: string;
  summary: string;
  aliases: string[];
  outline: string[];
  goal: string;
  level: string;
  groups: number;
  problems: number;
}

export type LessonBlock =
  | { t: "h"; text: string }
  | { t: "p"; text: string }
  | { t: "list"; items: string[] }
  | { t: "code"; lang: string; text: string }
  | { t: "cards"; items: { title: string; text: string }[] }
  | { t: "table"; caption: string; head: string[]; rows: string[][] }
  | {
      t: "trace";
      label: string;
      values: (string | number)[];
      steps: {
        pointers: Record<string, number>;
        window?: [number, number];
        hit?: number[];
        text: string;
      }[];
    };

export interface Lesson {
  title: string;
  minutes: number;
  intro: string;
  blocks: LessonBlock[];
  quiz: { q: string; options: string[] }[];
}

export interface QuizResult {
  score: number;
  total: number;
  passed: boolean;
  results: { correct: boolean; answer: number; why: string }[];
}

// Drafting a roadmap takes far longer than other requests.
const SLOW = { timeout: 90000 };

type Body<T> = { data: T };
const unwrap = <T>(response: { data: Body<T> }) => response.data.data;

export default {
  list: () => apiClient.get<Body<CourseSummary[]>>("/courses").then(unwrap),
  get: (id: string) =>
    apiClient.get<Body<Course>>(`/courses/${id}`).then(unwrap),
  curricula: () =>
    apiClient.get<Body<Curriculum[]>>("/courses/curricula").then(unwrap),
  startCurriculum: (curriculum: string) =>
    apiClient
      .post<Body<{ id: string }>>("/courses", { curriculum })
      .then(unwrap),
  // The lesson and quiz of the group an item belongs to.
  lesson: (itemId: string) =>
    apiClient.get<Body<Lesson>>(`/courses/items/${itemId}/lesson`).then(unwrap),
  // The page shows the file's problems itself, so the request stays quiet.
  importFile: (file: CurriculumFile) =>
    apiClient
      // Its own type: Hina reads JSON bodies itself and stops them at 1 MB.
      .post<Body<{ id: string }>>("/courses/import", file, {
        silent: true,
        headers: { "Content-Type": "application/vnd.sensei.course+json" },
      })
      .then(unwrap),
  // Editing on the page.
  makeOwn: (id: string) =>
    apiClient.post<Body<Course>>(`/courses/${id}/own`).then(unwrap),
  orderGroups: (id: string, ids: string[]) =>
    apiClient.put<Body<Course>>(`/courses/${id}/modules/order`, { ids }).then(unwrap),
  orderItems: (moduleId: string, ids: string[]) =>
    apiClient.put<Body<Course>>(`/courses/modules/${moduleId}/items/order`, { ids }).then(unwrap),
  updateGroup: (moduleId: string, changes: { about?: string | null; after?: string[] }) =>
    apiClient.patch<Body<Course>>(`/courses/modules/${moduleId}/group`, changes).then(unwrap),
  addAnyItem: (moduleId: string, item: FileItem | { type: "checkpoint" }) =>
    apiClient.post<Body<Course>>(`/courses/modules/${moduleId}/items`, item).then(unwrap),
  content: (itemId: string) =>
    apiClient.get<Body<FileItem>>(`/courses/items/${itemId}/content`).then(unwrap),
  // A first draft written by the AI; nothing is saved until the learner saves it.
  draftContent: (itemId: string) =>
    apiClient.post<Body<FileItem>>(`/courses/items/${itemId}/draft`).then(unwrap),
  updateContent: (itemId: string, content: FileItem) =>
    apiClient.put<Body<Course>>(`/courses/items/${itemId}/content`, content).then(unwrap),
  exportFile: (id: string) =>
    apiClient.get<Body<CurriculumFile>>(`/courses/${id}/export`).then(unwrap),
  quiz: (itemId: string, answers: number[]) =>
    apiClient
      .post<Body<QuizResult>>(`/courses/items/${itemId}/quiz`, { answers })
      .then(unwrap),
  create: (course: NewCourse) =>
    apiClient.post<Body<{ id: string }>>("/courses", course).then(unwrap),
  update: (id: string, changes: Partial<NewCourse>) =>
    apiClient.patch<Body<Course>>(`/courses/${id}`, changes).then(unwrap),
  remove: (id: string) => apiClient.delete(`/courses/${id}`),
  generate: (id: string) =>
    apiClient
      .post<Body<Course>>(`/courses/${id}/roadmap`, {}, SLOW)
      .then(unwrap),

  addModule: (courseId: string, title: string) =>
    apiClient
      .post<Body<Course>>(`/courses/${courseId}/modules`, { title })
      .then(unwrap),
  updateModule: (id: string, changes: { title?: string; move?: Move }) =>
    apiClient
      .patch<Body<Course>>(`/courses/modules/${id}`, changes)
      .then(unwrap),
  removeModule: (id: string) =>
    apiClient.delete<Body<Course>>(`/courses/modules/${id}`).then(unwrap),
  regenerateModule: (id: string) =>
    apiClient
      .post<Body<Course>>(`/courses/modules/${id}/regenerate`, {}, SLOW)
      .then(unwrap),

  addItem: (moduleId: string, item: { title: string; resourceUrl?: string }) =>
    apiClient
      .post<Body<Course>>(`/courses/modules/${moduleId}/items`, item)
      .then(unwrap),
  updateItem: (
    id: string,
    changes: {
      title?: string;
      resourceUrl?: string;
      status?: ItemStatus;
      move?: Move;
    },
  ) =>
    apiClient.patch<Body<Course>>(`/courses/items/${id}`, changes).then(unwrap),
  removeItem: (id: string) =>
    apiClient.delete<Body<Course>>(`/courses/items/${id}`).then(unwrap),
  checkLink: (id: string) =>
    apiClient
      .post<Body<Course>>(`/courses/items/${id}/check-link`)
      .then(unwrap),
  flagItem: (id: string) => apiClient.post(`/courses/items/${id}/flag`),
  recordTime: (id: string, seconds: number) =>
    apiClient.post(`/courses/${id}/time`, { seconds }, { silent: true }),
};
