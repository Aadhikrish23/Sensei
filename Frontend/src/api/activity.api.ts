import apiClient from "./axios";

export interface Activity {
  id: string;
  type: "MOCK_COMPLETED";
  referenceId: string;
  detail: { roleCategory?: string; difficulty?: string; score?: number } | null;
  createdAt: string;
}

const list = async (limit = 50): Promise<Activity[]> => {
  const response = await apiClient.get("/activity", { params: { limit } });
  return response.data.data;
};

export default { list };
