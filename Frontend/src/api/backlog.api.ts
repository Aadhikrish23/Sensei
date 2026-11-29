import apiClient from "./axios";

export type BacklogStatus = "OPEN" | "CLEARED";

export interface BacklogEntry {
  id: string;
  source: "MOCK" | "PRACTICE" | "COURSE";
  topic: string;
  question: string;
  sourceRef: string | null;
  status: BacklogStatus;
  createdAt: string;
  course: { id: string; name: string } | null;
}

export interface RetryResult {
  cleared: boolean;
  feedback: { strengths: string[]; weaknesses: string[] };
}

export interface BacklogFilter {
  status?: BacklogStatus;
  courseId?: string;
  topic?: string;
}

export default {
  list: (filter: BacklogFilter) =>
    apiClient
      .get<{
        data: {
          entries: BacklogEntry[];
          topics: { topic: string; open: number }[];
        };
      }>("/backlog", { params: filter })
      .then((r) => r.data.data),
  setStatus: (id: string, status: BacklogStatus) =>
    apiClient.patch(`/backlog/${id}`, { status }),
  remove: (id: string) => apiClient.delete(`/backlog/${id}`),
  retry: (id: string, answerText: string) =>
    apiClient
      .post<{ data: RetryResult }>(`/backlog/${id}/retry`, { answerText })
      .then((r) => r.data.data),
};
