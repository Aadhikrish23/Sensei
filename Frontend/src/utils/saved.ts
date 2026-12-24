// What the browser keeps so a refresh loses nothing. It is a convenience, so
// blocked or full storage is ignored.
const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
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

const runKey = (kind: "coding" | "react", id: string) => `sensei-run:${kind}:${id}`;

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
export const runningInterviews = (now = Date.now()) => {
  let keys: string[] = [];
  try {
    keys = Object.keys(localStorage);
  } catch {
    // Blocked storage holds nothing.
  }
  return keys
    .flatMap((key) => {
      const [, kind, id] = /^sensei-run:(coding|react):(.+)$/.exec(key) ?? [];
      if (kind !== "coding" && kind !== "react") return [];
      const run = readRun(kind, id, now);
      return run ? [{ ...run, kind, id } as const] : [];
    })
    .sort((a, b) => b.startedAt - a.startedAt);
};

// The answer being typed in an interview, for that one question.
const answerKey = (sessionId: string) => `sensei-answer:${sessionId}`;

export const readAnswer = (sessionId: string, questionNumber: number) => {
  const saved = read(answerKey(sessionId)) ?? "";
  const prefix = `${questionNumber}:`;
  return saved.startsWith(prefix) ? saved.slice(prefix.length) : "";
};

export const saveAnswer = (sessionId: string, questionNumber: number, answer: string) =>
  write(answerKey(sessionId), answer ? `${questionNumber}:${answer}` : null);

export const clearAnswer = (sessionId: string) => write(answerKey(sessionId), null);

// The language last used for coding problems.
export const readLanguage = () => (read("sensei-language") === "python" ? "python" : "javascript");
export const saveLanguage = (language: string) => write("sensei-language", language);

// Everything above that belongs to an account, and its code drafts.
export const clearSaved = () => {
  try {
    Object.keys(localStorage)
      .filter((key) => /^sensei-(code|react|run|answer|language)(:|$)/.test(key))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    // Blocked storage holds nothing.
  }
};
