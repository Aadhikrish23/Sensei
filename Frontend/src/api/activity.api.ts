import apiClient from "./axios";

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
  createdAt: string;
}

const list = async (limit = 50): Promise<Activity[]> => {
  const response = await apiClient.get("/activity", { params: { limit } });
  return response.data.data;
};

export default { list };
