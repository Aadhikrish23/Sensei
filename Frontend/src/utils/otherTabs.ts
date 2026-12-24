// Tabs of one browser share the session cookie and the stored access token.

const accountOf = (token: string): string | null => {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)).id ?? null;
  } catch {
    return null;
  }
};

// Whether the account a page shows was signed out, or replaced, in another tab.
// The token is the one stored now, null when there is none.
export const accountLeft = (owner: string | null, token: string | null) => {
  if (!owner) return false;
  if (!token) return true;
  const account = accountOf(token);
  return account !== null && account !== owner;
};

// The session cookie works once and is then replaced. Two tabs using it
// together would send the same one, and the second would look signed out.
export const oneAtATime = async <T>(task: () => Promise<T>): Promise<T> =>
  navigator.locks ? await navigator.locks.request("sensei-session", task) : await task();
