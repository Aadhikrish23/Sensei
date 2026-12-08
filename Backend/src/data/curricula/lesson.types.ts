// How a lesson is written down. The page draws each block; nothing here is HTML.

export type TraceStep = {
  // Pointer name to the index it points at, for example { L: 0, R: 5 }.
  pointers: Record<string, number>;
  // Cells outside this range are drawn dimmed.
  window?: [number, number];
  // Cells drawn as the answer.
  hit?: number[];
  text: string;
};

export type Block =
  | { t: "h"; text: string }
  | { t: "p"; text: string }
  | { t: "list"; items: string[] }
  | { t: "code"; lang: "python" | "javascript" | "typescript" | "java" | "cpp" | "go" | "sql" | "text"; text: string }
  | { t: "cards"; items: { title: string; text: string }[] }
  | { t: "table"; caption: string; head: string[]; rows: string[][] }
  // A worked example the learner steps through.
  | { t: "trace"; values: (string | number)[]; label: string; steps: TraceStep[] };

export type Question = {
  q: string;
  options: string[];
  answer: number;
  why: string;
};

export type Lesson = {
  title: string;
  minutes: number;
  intro: string;
  blocks: Block[];
  quiz: Question[];
};
