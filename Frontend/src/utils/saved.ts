// What the browser keeps so a refresh loses nothing. It is a convenience, so
// blocked or full storage is ignored.
//
// People share browsers, so everything here is kept per account, and nothing is
// read or written while nobody is signed in.
const PREFIX = "sensei-work:";
let owner: string | null = null;

const keyOf = (name: string) => `${PREFIX}${owner}:${name}`;

const read = (name: string) => {
  if (!owner) return null;
  try {
    return localStorage.getItem(keyOf(name));
  } catch {
    return null;
  }
};
const write = (name: string, value: string | null) => {
  if (!owner) return;
  const key = keyOf(name);
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Nothing to do.
  }
};

// The names of everything kept for this account.
const names = () => {
  if (!owner) return [];
  const start = keyOf("");
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(start))
      .map((key) => key.slice(start.length));
  } catch {
    // Blocked storage holds nothing.
    return [];
  }
};

export const currentOwner = () => owner;

// Called as someone signs in, and with null when their session ends. Their work
// stays, for when they sign in again.
export const setOwner = (userId: string | null) => {
  owner = userId;
  if (!owner) return;
  try {
    // Earlier versions did not write down whose work it was, so it cannot be
    // shown to anyone.
    Object.keys(localStorage)
      .filter((key) => /^sensei-(code|react|run|answer|language)(:|$)/.test(key))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    // Nothing to do.
  }
};

const DAY_MS = 24 * 60 * 60 * 1000;

// A timed interview that is under way: its clock and the code per language.
export interface Run {
  startedAt: number;
  language: string;
  code: Record<string, string>;
  // For the dashboard. Absent in one started before these were kept.
  title?: string;
  minutes?: number;
}

const runKey = (kind: "coding" | "react", id: string) => `run:${kind}:${id}`;

export const readRun = (kind: "coding" | "react", id: string, now = Date.now()): Run | null => {
  try {
    const run = JSON.parse(read(runKey(kind, id)) ?? "null") as Run | null;
    // One left behind long ago is not resumed, nor one from the future.
    const age = now - Number(run?.startedAt);
    if (run && age >= 0 && age < DAY_MS && typeof run.code === "object" && run.code) {
      return run;
    }
  } catch {
    // Not something this version wrote.
  }
  return null;
};

export const saveRun = (kind: "coding" | "react", id: string, run: Run | null) =>
  write(runKey(kind, id), run && JSON.stringify(run));

// Every interview under way, the latest first.
export const runningInterviews = (now = Date.now()) =>
  names()
    .flatMap((name) => {
      const [, kind, id] = /^run:(coding|react):(.+)$/.exec(name) ?? [];
      if (kind !== "coding" && kind !== "react") return [];
      const run = readRun(kind, id, now);
      return run ? [{ ...run, kind, id } as const] : [];
    })
    .sort((a, b) => b.startedAt - a.startedAt);

// Practice code, per problem and language.
type Draft = `code:${string}:${string}` | `react:${string}`;
export const readDraft = (draft: Draft) => read(draft);
export const saveDraft = (draft: Draft, code: string) => write(draft, code);

// The answer being typed in an interview, for that one question.
const answerKey = (sessionId: string) => `answer:${sessionId}`;

export const readAnswer = (sessionId: string, questionNumber: number) => {
  const saved = read(answerKey(sessionId)) ?? "";
  const prefix = `${questionNumber}:`;
  return saved.startsWith(prefix) ? saved.slice(prefix.length) : "";
};

export const saveAnswer = (sessionId: string, questionNumber: number, answer: string) =>
  write(answerKey(sessionId), answer ? `${questionNumber}:${answer}` : null);

export const clearAnswer = (sessionId: string) => write(answerKey(sessionId), null);

// The language last used for coding problems.
export const readLanguage = () => (read("language") === "python" ? "python" : "javascript");
export const saveLanguage = (language: string) => write("language", language);

// Whether signing out would lose something that was never handed in.
export const hasUnsentWork = (now = Date.now()) =>
  runningInterviews(now).length > 0 ||
  names().some((name) => /^(code|react|answer):/.test(name));

// For signing out: the account's work goes, its choice of language stays.
export const clearWork = () =>
  names()
    .filter((name) => name !== "language")
    .forEach((name) => write(name, null));

// For deleting the account.
export const clearSaved = () => names().forEach((name) => write(name, null));
