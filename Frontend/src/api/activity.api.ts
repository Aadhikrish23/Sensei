import apiClient from "./axios";
import type { ItemType } from "./course.api";

export interface Activity {
  id: string;
  type:
    | "MOCK_COMPLETED"
    | "ITEM_COMPLETED"
    | "PROBLEM_SOLVED"
    | "CARDS_REVIEWED"
    | "QUIZ_COMPLETED"
    | "CONVERSATION";
  referenceId: string;
  detail: {
    roleCategory?: string;
    difficulty?: string;
    score?: number;
    title?: string;
    courseName?: string;
    problemId?: string;
  } | null;
  // Where a finished course item is, while it exists.
  place?: {
    courseId: string;
    moduleId: string;
    itemType: ItemType;
    // A quiz's best score.
    score?: number;
    total?: number;
  } | null;
  createdAt: string;
}

// "before" is the id of the oldest entry already shown.
const list = async (limit = 50, before?: string): Promise<Activity[]> => {
  const response = await apiClient.get("/activity", {
    params: { limit, before },
  });
  return response.data.data;
};

export default { list };
