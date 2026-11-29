import { isAxiosError } from "axios";

// The server's message when there is one, otherwise the given fallback.
export const errorMessage = (error: unknown, fallback: string): string =>
  (isAxiosError<{ message?: string }>(error) && error.response?.data?.message) ||
  fallback;
