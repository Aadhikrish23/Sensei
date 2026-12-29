import type { LessonBlock } from "../api/course.api";

// The curriculum file format, as people meet it on the import page. The server
// checks every import again; this side only turns a sheet into the same JSON
// and catches what can be pointed at by row number.

export const FORMAT = "sensei-curriculum";

export type FileItem =
  | { type: "lesson"; title: string; minutes?: number; intro?: string; text?: string; blocks?: LessonBlock[] }
  | {
      type: "quiz";
      title: string;
      questions: { q: string; options: string[]; answer: number; why?: string }[];
    }
  | {
      type: "problem" | "resource" | "practice";
      title: string;
      url?: string;
      difficulty?: string;
      note?: string;
    };

export interface FileGroup {
  title: string;
  about?: string;
  checkpoint?: boolean;
  items: FileItem[];
}

export interface CurriculumFile {
  format?: string;
  version?: number;
  course: { name: string; goal?: string; level?: string };
  groups: FileGroup[];
}

export const CSV_COLUMNS = ["group", "type", "title", "url", "difficulty", "answer", "note", "content"] as const;
type Column = (typeof CSV_COLUMNS)[number];
type Row = Partial<Record<Column, string>>;

// RFC 4180: commas, quotes doubled inside quoted cells, line breaks in quotes.
export const parseCsv = (source: string): string[][] => {
  // Excel starts a CSV it saves with a byte-order mark.
  const text = source.startsWith("﻿") ? source.slice(1) : source;
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((v) => v.trim()));
};

// A spreadsheet takes a cell that starts like this for a formula. An apostrophe
// in front makes it text; reading the file back takes it off again.
const FORMULA = /^'*[=+\-@\t\r]/;
const asText = (text: string) => (FORMULA.test(text) ? `'${text}` : text);
const fromText = (cell: string) =>
  cell.startsWith("'") && FORMULA.test(cell) ? cell.slice(1) : cell;

const csvCell = (value: string | number | undefined) => {
  const text = asText(value === undefined ? "" : String(value));
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const toCsv = (rows: (string | number | undefined)[][]) =>
  rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";

const TYPE_ALIASES: Record<string, string> = {
  lesson: "lesson",
  question: "question",
  quiz: "question",
  problem: "problem",
  resource: "resource",
  link: "resource",
  video: "resource",
  article: "resource",
  read: "resource",
  practice: "practice",
  task: "practice",
  about: "about",
};

export class SheetError extends Error {
  problems: string[];
  constructor(problems: string[]) {
    super(problems[0]);
    this.problems = problems;
  }
}

// Options share a cell, separated by |. A | that belongs to an option is written
// \| there, and backslashes right before it are doubled. Any other backslash
// stays as it is, so files from before this rule read as they always did.
const joinOptions = (options: string[]) =>
  options.map((o) => o.replace(/(\\*)\|/g, "$1$1\\|")).join(" | ");

const splitOptions = (cell: string) => {
  const options = [""];
  for (const part of cell.match(/\\*\||\\+|[^\\|]+/g) ?? []) {
    const slashes = part.length - 1;
    if (!part.endsWith("|")) options[options.length - 1] += part;
    else if (slashes % 2) options[options.length - 1] += `${"\\".repeat((slashes - 1) / 2)}|`;
    else {
      options[options.length - 1] += "\\".repeat(slashes);
      options.push("");
    }
  }
  return options.map((o) => o.trim()).filter(Boolean);
};

// One row per item. Question rows that follow each other in a group make that
// group's quiz.
export const rowsToFile = (table: string[][], course: CurriculumFile["course"]): CurriculumFile => {
  if (!table.length) throw new SheetError(["The sheet is empty."]);
  const head = table[0].map((h) => h.trim().toLowerCase());
  const missing = ["group", "type", "title"].filter((c) => !head.includes(c));
  if (missing.length) {
    throw new SheetError([
      `The first row must name the columns. Missing: ${missing.join(", ")}. Download the CSV template to see them.`,
    ]);
  }

  const problems: string[] = [];
  const groups: FileGroup[] = [];
  const byTitle = new Map<string, FileGroup>();

  table.slice(1).forEach((cells, index) => {
    const line = index + 2;
    const row: Row = {};
    head.forEach((name, i) => {
      if ((CSV_COLUMNS as readonly string[]).includes(name)) row[name as Column] = fromText((cells[i] ?? "").trim());
    });
    const groupTitle = row.group ?? "";
    const type = TYPE_ALIASES[(row.type ?? "").toLowerCase()];
    if (!groupTitle) return void problems.push(`Row ${line}: the group column is empty.`);
    if (!type) {
      return void problems.push(
        `Row ${line}: "${row.type}" is not a type. Use lesson, question, problem, resource, practice or about.`,
      );
    }

    let group = byTitle.get(groupTitle.toLowerCase());
    if (!group) {
      group = { title: groupTitle, items: [] };
      byTitle.set(groupTitle.toLowerCase(), group);
      groups.push(group);
    }

    if (type === "about") {
      group.about = row.content || row.title || row.note;
      return;
    }
    if (!row.title) return void problems.push(`Row ${line}: the title column is empty.`);

    if (type === "lesson") {
      group.items.push({ type: "lesson", title: row.title, intro: row.note || undefined, text: row.content ?? "" });
    } else if (type === "question") {
      const options = splitOptions(row.content ?? "");
      const answer = Number(row.answer);
      if (options.length < 2) {
        problems.push(`Row ${line}: put at least two options in the content column, separated by |.`);
      }
      if (!Number.isInteger(answer) || answer < 1 || answer > options.length) {
        problems.push(`Row ${line}: the answer column must be the number of the right option (1 to ${options.length || "?"}).`);
      }
      let quiz = group.items.find((i) => i.type === "quiz");
      if (!quiz) {
        quiz = { type: "quiz", title: `Quiz: ${group.title}`, questions: [] };
        group.items.push(quiz);
      }
      if (quiz.type === "quiz") {
        quiz.questions.push({ q: row.title, options, answer, why: row.note || undefined });
      }
    } else {
      group.items.push({
        type: type as "problem" | "resource" | "practice",
        title: row.title,
        url: row.url || undefined,
        difficulty: row.difficulty || undefined,
        note: row.note || undefined,
      });
    }
  });

  for (const group of groups) {
    if (!group.items.length) problems.push(`Group "${group.title}" has no items.`);
  }
  if (problems.length) throw new SheetError(problems);
  return { format: FORMAT, version: 1, course, groups };
};

const nameFromFile = (fileName: string) =>
  fileName.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim().slice(0, 120) || "My course";

const isObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

// Enough of the shape for the preview to show it; the server checks the rest
// and names every problem it finds.
const shapeProblems = (value: unknown): string[] => {
  if (!isObject(value) || !Array.isArray(value.groups)) {
    return ['The JSON needs a "groups" list. Compare it with the JSON template.'];
  }
  const problems: string[] = [];
  if (value.course !== undefined && !isObject(value.course)) problems.push('"course" must be an object with a name.');
  value.groups.forEach((group, g) => {
    const where = `Group ${g + 1}`;
    if (!isObject(group)) return void problems.push(`${where} is not an object.`);
    if (typeof group.title !== "string") problems.push(`${where} needs a "title".`);
    if (!Array.isArray(group.items)) return void problems.push(`${where} needs an "items" list.`);
    group.items.forEach((item, i) => {
      const at = `${where}, item ${i + 1}`;
      if (!isObject(item) || typeof item.type !== "string") return void problems.push(`${at} needs a "type".`);
      if (item.type === "quiz" && !Array.isArray(item.questions)) problems.push(`${at} is a quiz without a "questions" list.`);
    });
  });
  return problems.slice(0, 50);
};

// Inside Hina a request may be 1 MB, so files are held to that there.
let limit = 3 * 1024 * 1024;
export const setSizeLimit = (bytes: number) => {
  limit = bytes;
};
export const sizeLimit = () => limit;
export const sizeLimitLabel = () => `${limit / 1024 / 1024} MB`;

// Reads whatever was picked: JSON, CSV or an Excel workbook's first sheet.
export const readCurriculum = async (file: File): Promise<CurriculumFile> => {
  if (file.size > limit) throw new SheetError([`The file is over ${sizeLimitLabel()}. Split it into two courses.`]);
  const name = file.name.toLowerCase();
  const course = { name: nameFromFile(file.name) };

  if (name.endsWith(".json")) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      throw new SheetError(["This is not valid JSON. If an AI wrote it, ask it to send only the JSON."]);
    }
    const problems = shapeProblems(parsed);
    if (problems.length) throw new SheetError(problems);
    const read = parsed as CurriculumFile;
    const given: Record<string, unknown> = isObject(read.course) ? read.course : {};
    return {
      ...read,
      course: {
        name: typeof given.name === "string" && given.name.trim() ? given.name : course.name,
        goal: typeof given.goal === "string" ? given.goal : undefined,
        level: typeof given.level === "string" ? given.level : undefined,
      },
    };
  }
  if (name.endsWith(".csv") || name.endsWith(".txt")) {
    return rowsToFile(parseCsv(await file.text()), course);
  }
  if (name.endsWith(".xlsx")) {
    const { readSheet } = await import("read-excel-file/browser");
    const rows = await readSheet(file);
    return rowsToFile(
      rows.map((r) => r.map((v) => (v === null || v === undefined ? "" : String(v)))),
      course,
    );
  }
  throw new SheetError(["Pick a .json, .csv or .xlsx file. An old .xls workbook must be saved as .xlsx or CSV first."]);
};

const oneLine = (value: string) => value.replace(/\s*\n\s*/g, " ");
const tableRow = (cells: string[]) =>
  `| ${cells.map((c) => oneLine(c).replace(/[\\|]/g, "\\$&")).join(" | ")} |`;

// A lesson written back as the plain text the CSV column takes. Worked
// examples cannot be written as text, so they are left out.
export const blocksToText = (blocks: LessonBlock[]) =>
  blocks
    .flatMap((b): string[] => {
      switch (b.t) {
        case "h":
          return [`## ${b.text}`];
        case "p":
          return [b.text];
        case "list":
          return [b.items.map((i) => `- ${i}`).join("\n")];
        case "code":
          return ["```" + b.lang + "\n" + b.text + "\n```"];
        case "cards":
          return [b.items.map((i) => `:: ${oneLine(i.title)} :: ${oneLine(i.text)}`).join("\n")];
        case "table":
          return [[`Table: ${oneLine(b.caption)}`, ...[b.head, ...b.rows].map(tableRow)].join("\n")];
        case "trace":
          return [];
      }
    })
    .join("\n\n");

// The server takes up to this much JSON; a sheet grows when turned into JSON.
export const tooLarge = (file: CurriculumFile) =>
  new Blob([JSON.stringify(file)]).size > limit;

export const fileToCsv = (file: CurriculumFile) => {
  const rows: (string | number | undefined)[][] = [[...CSV_COLUMNS]];
  for (const group of file.groups) {
    if (group.about) rows.push([group.title, "about", "", "", "", "", "", group.about]);
    for (const item of group.items) {
      if (item.type === "lesson") {
        rows.push([group.title, "lesson", item.title, "", "", "", item.intro, item.text ?? blocksToText(item.blocks ?? [])]);
      } else if (item.type === "quiz") {
        for (const q of item.questions) {
          rows.push([group.title, "question", q.q, "", "", q.answer, q.why, joinOptions(q.options)]);
        }
      } else {
        rows.push([group.title, item.type, item.title, item.url, item.difficulty, "", item.note, ""]);
      }
    }
  }
  return toCsv(rows);
};

export const download = (name: string, body: string, type: string) => {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const fileName = (courseName: string, ext: string) =>
  `${courseName.replace(/[^\w-]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || "course"}.${ext}`;

export const TEMPLATE: CurriculumFile = {
  format: FORMAT,
  version: 1,
  course: { name: "JavaScript for interviews", goal: "Pass frontend interviews in 8 weeks", level: "Beginner" },
  groups: [
    {
      title: "Closures",
      about: "Functions that remember the variables around them",
      items: [
        {
          type: "lesson",
          title: "Lesson: Closures",
          intro: "A closure is a function together with the variables it could see when it was made.",
          text: "## Why it matters\nClosures give you private state and are behind most callbacks.\n\n- A counter that only one function can change\n- Event handlers that remember their element\n\n```javascript\nfunction counter() {\n  let n = 0;\n  return () => ++n;\n}\n```",
        },
        {
          type: "quiz",
          title: "Quiz: Closures",
          questions: [
            {
              q: "What does a closure keep a reference to?",
              options: ["A copy of the values", "The variables themselves", "Only global variables"],
              answer: 2,
              why: "It keeps the variables, so it sees later changes to them.",
            },
          ],
        },
        { type: "problem", title: "Implement once()", url: "https://leetcode.com/problems/allow-one-function-call/", difficulty: "Easy" },
        { type: "resource", title: "MDN: Closures", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures" },
      ],
    },
    {
      title: "Promises and async",
      items: [{ type: "practice", title: "Write sleep(ms) that returns a promise", note: "Use setTimeout" }],
    },
  ],
};

export const TEMPLATE_CSV = fileToCsv(TEMPLATE);

// For any AI assistant: the learner adds their plan and resources, then asks.
export const AI_PROMPT = `I want a study curriculum I can import into Sensei, an interview-prep app.

My plan: [what you are preparing for, by when, hours per week, what you already know, what you are weak at]
My resources: [links, books, courses or lists you want to use, if any]

Write the curriculum as JSON in exactly this format and reply with only the JSON:

{
  "format": "sensei-curriculum",
  "version": 1,
  "course": { "name": "short course name", "goal": "what I am preparing for", "level": "Beginner, Intermediate or Advanced" },
  "groups": [
    {
      "title": "topic name",
      "about": "one sentence on what this topic covers",
      "items": [
        { "type": "lesson", "title": "Lesson: topic", "intro": "one or two sentences", "text": "the lesson. Use ## for headings, - for list lines, a blank line between paragraphs, and \`\`\`language fences for code" },
        { "type": "quiz", "title": "Quiz: topic", "questions": [
          { "q": "question", "options": ["option 1", "option 2", "option 3", "option 4"], "answer": 2, "why": "why that option is right" }
        ] },
        { "type": "problem", "title": "problem name", "url": "https://...", "difficulty": "Easy, Medium or Hard" },
        { "type": "resource", "title": "article or video name", "url": "https://..." },
        { "type": "practice", "title": "something to build or do", "note": "a hint" }
      ]
    }
  ]
}

Rules:
- Order groups from first to last as I should study them. Use as many groups as the plan needs (at most 60).
- Each group may have at most one lesson and one quiz. Lessons and quizzes are optional; problems, resources and practice need at least one between them.
- "answer" is the number of the right option, counting from 1.
- Only use links you are sure exist, starting with https://. Leave "url" out if you are not sure.
- Write lessons in your own words. Do not copy text from websites or books.
- Every group gets a 15-minute mock interview at the end automatically; add "checkpoint": false to a group to turn it off.`;
