import { z } from "zod";
import { toWebUrl } from "../utils/url.js";
import { codeLang, textToBlocks } from "../data/curricula/lessonText.js";
import type { Block } from "../data/curricula/lesson.types.js";

// The curriculum file people import: written by hand, in a spreadsheet, or by
// any AI given the template and prompt from the import page. The page turns a
// CSV or Excel sheet into this same shape before sending it, so this schema is
// the one gate every import passes through.

export const FORMAT = "sensei-curriculum";
export const FORMAT_VERSION = 1;

export const LIMITS = {
  groups: 60,
  itemsPerGroup: 150,
  items: 1500,
  questions: 30,
  options: 6,
  blocks: 200,
  lessonText: 20000,
};

const text = (max: number) => z.string().trim().min(1).max(max);
// AIs write a missing field as null or ""; both mean "not given".
const absent = (v: unknown) => (v === null || v === "" ? undefined : v);
const optional = <T extends z.ZodType>(schema: T) => z.preprocess(absent, schema.optional());
const optionalText = (max: number) =>
  optional(z.string().trim().max(max)).transform((v) => v || undefined);

const link = z
  .preprocess(absent, z.string().trim().optional())
  .transform((value, ctx) => {
    if (!value) return null;
    const url = toWebUrl(value);
    if (!url) {
      ctx.addIssue("Links must start with http:// or https://");
      return z.NEVER;
    }
    return url;
  });

// Spreadsheets write "Medium", "medium" or "MEDIUM".
const difficulty = z
  .preprocess(absent, z.string().trim().optional())
  .transform((value, ctx) => {
    if (!value) return undefined;
    const known = ["Easy", "Medium", "Hard"].find((d) => d.toLowerCase() === value.toLowerCase());
    if (!known) {
      ctx.addIssue("Difficulty must be Easy, Medium or Hard");
      return z.NEVER;
    }
    return known as "Easy" | "Medium" | "Hard";
  });

const short = text(2000);
const block: z.ZodType<Block> = z.discriminatedUnion("t", [
  z.object({ t: z.literal("h"), text: text(200) }),
  z.object({ t: z.literal("p"), text: text(4000) }),
  z.object({ t: z.literal("list"), items: z.array(short).min(1).max(50) }),
  z.object({
    t: z.literal("code"),
    lang: z.string().optional().transform(codeLang),
    text: text(8000),
  }),
  z.object({
    t: z.literal("cards"),
    items: z.array(z.object({ title: text(200), text: short })).min(1).max(12),
  }),
  z.object({
    t: z.literal("table"),
    caption: text(300),
    head: z.array(text(200)).min(1).max(8),
    rows: z.array(z.array(z.string().max(500)).max(8)).min(1).max(50),
  }),
  z.object({
    t: z.literal("trace"),
    label: text(300),
    values: z.array(z.union([z.string().max(40), z.number()])).min(1).max(30),
    steps: z
      .array(
        z.object({
          pointers: z.record(z.string().max(10), z.number().int().min(0).max(29)),
          window: z.tuple([z.number().int().min(0), z.number().int().min(0)]).optional(),
          hit: z.array(z.number().int().min(0).max(29)).max(30).optional(),
          text: short,
        }),
      )
      .min(1)
      .max(40),
  }),
]) as z.ZodType<Block>;

const ANSWER = "The answer must be the number of one of the options, starting at 1";

// Answers count from 1, as people number options; stored counting from 0.
const question = z
  .object({
    q: text(1000),
    options: z.array(text(500)).min(2).max(LIMITS.options),
    answer: z.coerce.number(ANSWER).int(ANSWER).min(1, ANSWER),
    why: optionalText(2000),
  })
  .refine((v) => v.answer <= v.options.length, {
    message: ANSWER,
    path: ["answer"],
  })
  .transform(({ answer, why, ...rest }) => ({ ...rest, answer: answer - 1, why: why ?? "" }));

// A lesson is written either as plain text or as ready blocks.
const lesson = z.object({
  type: z.literal("lesson"),
  title: text(200),
  minutes: optional(z.coerce.number().int().min(1).max(240)),
  intro: optionalText(2000),
  text: z.string().max(LIMITS.lessonText).optional(),
  blocks: z.array(block).max(LIMITS.blocks).optional(),
});

const quiz = z.object({
  type: z.literal("quiz"),
  title: text(200),
  questions: z.array(question).min(1).max(LIMITS.questions),
});

const linked = (type: "problem" | "resource" | "practice") =>
  z.object({
    type: z.literal(type),
    title: text(200),
    url: link,
    difficulty,
    note: optionalText(1000),
  });

const PART_NAMES: Record<string, string> = {
  code: "code block",
  h: "heading",
  list: "list",
  table: "table",
  cards: "set of cards",
};

export const fileItem = z
  .discriminatedUnion("type", [
    lesson,
    quiz,
    linked("problem"),
    linked("resource"),
    linked("practice"),
  ])
  .transform((item, ctx) => {
    if (item.type !== "lesson") return item;
    const { text: body, blocks, ...rest } = item;
    if (blocks?.length) return { ...rest, blocks };
    // Text is held to the same limits as blocks, so an export imports again.
    const written = textToBlocks(body ?? "");
    if (!written.length) ctx.addIssue({ code: "custom", message: "A lesson needs some text", path: ["text"] });
    const checked = z.array(block).max(LIMITS.blocks).safeParse(written);
    if (!checked.success) {
      const issue = checked.error.issues[0];
      const part = typeof issue.path[0] === "number" ? `part ${issue.path[0] + 1} ` : "";
      ctx.addIssue({
        code: "custom",
        message: issue.path.length
          ? `${part}(a ${PART_NAMES[written[issue.path[0] as number]?.t] ?? "paragraph"}) is ${issue.code === "too_big" ? "too long" : "empty"}`
          : `A lesson can have at most ${LIMITS.blocks} parts`,
        path: ["text"],
      });
    }
    return { ...rest, blocks: written };
  });

export type FileItem = z.output<typeof fileItem>;

const group = z
  .object({
    title: text(200),
    about: optionalText(1000),
    // Every group ends with a 15-minute mock on it unless the file says not to.
    checkpoint: z.preprocess(absent, z.boolean().default(true)),
    // Titles of the groups to learn before this one (the graph's arrows).
    after: optional(z.array(text(200)).max(LIMITS.groups)),
    items: z.array(fileItem).min(1).max(LIMITS.itemsPerGroup),
  })
  .refine((g) => g.items.filter((i) => i.type === "lesson").length <= 1, {
    message: "A group can have one lesson; split the rest into more groups",
    path: ["items"],
  })
  .refine((g) => g.items.filter((i) => i.type === "quiz").length <= 1, {
    message: "A group can have one quiz; put all its questions together",
    path: ["items"],
  });

export const curriculumFileSchema = z
  .object({
    format: z.literal(FORMAT).optional(),
    version: z.literal(FORMAT_VERSION).optional(),
    course: z.object({
      name: text(120),
      goal: z.preprocess(absent, text(300).default("Follow my own plan")),
      level: z.preprocess(absent, text(60).default("Any")),
    }),
    groups: z.array(group).min(1).max(LIMITS.groups),
  })
  .refine((f) => f.groups.reduce((n, g) => n + g.items.length, 0) <= LIMITS.items, {
    message: `A curriculum can have at most ${LIMITS.items} items`,
    path: ["groups"],
  })
  .superRefine((f, ctx) => {
    const index = new Map<string, number>();
    const twice = new Set<string>();
    f.groups.forEach((g, i) => {
      const key = g.title.toLowerCase();
      if (index.has(key)) twice.add(key);
      else index.set(key, i);
    });
    const edges = f.groups.map((g, i) =>
      (g.after ?? []).flatMap((title, j) => {
        const at = index.get(title.toLowerCase());
        if (twice.has(title.toLowerCase())) {
          ctx.addIssue({
            code: "custom",
            message: `Two groups are called "${title}"; rename one so "after" can tell them apart`,
            path: ["groups", i, "after", j],
          });
          return [];
        }
        if (at === undefined || at === i) {
          ctx.addIssue({
            code: "custom",
            message: `"${title}" must be the title of another group`,
            path: ["groups", i, "after", j],
          });
          return [];
        }
        return [at];
      }),
    );
    // A group cannot, through others, come after itself.
    const state: number[] = [];
    const loops = (i: number): boolean => {
      if (state[i] === 1) return true;
      if (state[i] === 2) return false;
      state[i] = 1;
      const found = edges[i].some(loops);
      state[i] = 2;
      return found;
    };
    const looped = f.groups.findIndex((_g, i) => loops(i));
    if (looped >= 0) {
      ctx.addIssue({
        code: "custom",
        message: "The groups' \"after\" lists make a loop",
        path: ["groups", looped, "after"],
      });
    }
  });

export type CurriculumFile = z.infer<typeof curriculumFileSchema>;

// Says where in the file a problem is, the way a person would look for it:
// 'Group 2 "Promises", item 3 "Quiz", question 1: ...'.
export const describeIssues = (error: z.ZodError, body: unknown) =>
  error.issues.slice(0, 50).map((issue) => {
    const where: string[] = [];
    let node: unknown = body;
    const titled = (label: string, at: unknown) => {
      const title = at && typeof at === "object" ? (at as { title?: unknown }).title : undefined;
      return typeof title === "string" && title.trim() ? `${label} "${title.trim().slice(0, 40)}"` : label;
    };
    for (let i = 0; i < issue.path.length; i++) {
      const key = issue.path[i];
      const next = node && typeof node === "object" ? (node as Record<PropertyKey, unknown>)[key as PropertyKey] : undefined;
      const parent = issue.path[i - 1];
      if (typeof key === "number" && parent === "groups") where.push(titled(`Group ${key + 1}`, next));
      else if (typeof key === "number" && parent === "items") where.push(titled(`item ${key + 1}`, next));
      else if (typeof key === "number" && parent === "questions") where.push(`question ${key + 1}`);
      else if (typeof key === "number" && parent === "options") where.push(`option ${key + 1}`);
      else if (typeof key === "string" && !["groups", "items", "questions", "options"].includes(key)) where.push(key);
      node = next;
    }
    return where.length ? `${where.join(", ")}: ${issue.message}` : issue.message;
  });
