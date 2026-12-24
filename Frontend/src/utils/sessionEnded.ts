// Whether a failed refresh means the person has to sign in again. Too many
// requests, a server error or no answer at all says nothing about the session.
export const sessionEnded = (error: unknown) => {
  const status = (error as { response?: { status?: number } } | null)?.response?.status;
  return status !== undefined && status >= 400 && status < 500 && status !== 408 && status !== 429;
};
