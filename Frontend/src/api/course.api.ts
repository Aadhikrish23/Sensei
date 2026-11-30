import apiClient from "./axios";

export type Track = "TECH" | "LANGUAGE";
export type ItemStatus = "NOT_STARTED" | "IN_PROGRESS" | "DONE";
export type Move = "up" | "down";

export interface Item {
  id: string;
  title: string;
  type: "learn" | "practice";
  resourceUrl: string | null;
  linkOk: boolean | null;
  status: ItemStatus;
}

export interface CourseModule {
  id: string;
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
  progress: { done: number; total: number };
  nextItem: { id: string; title: string } | null;
}

export interface Course extends CourseSummary {
  modules: CourseModule[];
}

export type NewCourse = Pick<Course, "name" | "track" | "goal" | "level"> & {
  language?: string;
};

// Drafting a roadmap takes far longer than other requests.
const SLOW = { timeout: 90000 };

type Body<T> = { data: T };
const unwrap = <T>(response: { data: Body<T> }) => response.data.data;

export default {
  list: () => apiClient.get<Body<CourseSummary[]>>("/courses").then(unwrap),
  get: (id: string) =>
    apiClient.get<Body<Course>>(`/courses/${id}`).then(unwrap),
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
