// React tasks for the frontend round. The component must be named App.
export type FrontendTask = {
  id: string;
  title: string;
  difficulty: "easy" | "medium" | "hard";
  statement: string;
  requirements: string[];
  starter: string;
};

// Before a task's id wherever attempts and the backlog also hold coding problems.
export const TASK_PREFIX = "react:";

// Filled from content/react-tasks.json.
export const FRONTEND_TASKS: FrontendTask[] = [];

export const findTask = (id: string) => FRONTEND_TASKS.find((t) => t.id === id);
