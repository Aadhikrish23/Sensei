import { GROUPS, PREMIUM } from "./groups.js";
import { NEETCODE_250 } from "./neetcode250.js";
import { LESSONS } from "./lessons.js";
import { PROBLEMS } from "../../problems.js";

export type DsaProblem = {
  slug: string;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
  note: string;
  premium: boolean;
  leetcode: string;
  neetcode: string;
  // The same problem in Sensei's own editor, when it is there.
  practiceId?: string;
};

export type DsaShape = { name: string; about: string; problems: DsaProblem[] };

export type DsaGroup = {
  id: string;
  name: string;
  about: string;
  shapes: DsaShape[];
  hasLesson: boolean;
};

const practiceBySlug = new Map(PROBLEMS.map((p) => [p.leetcode, p.id]));

const bySlug = new Map(NEETCODE_250.map((row) => [row[0], row]));

const problem = (slug: string, note: string): DsaProblem => {
  const row = bySlug.get(slug);
  if (!row) throw new Error(`Unknown problem: ${slug}`);
  const [, title, difficulty, neetcode] = row;
  return {
    slug,
    title,
    difficulty,
    note,
    premium: PREMIUM.has(slug),
    leetcode: `https://leetcode.com/problems/${slug}/`,
    neetcode: `https://neetcode.io/problems/${neetcode}/question`,
    practiceId: practiceBySlug.get(slug),
  };
};

export const dsaGroups = (): DsaGroup[] =>
  GROUPS.map(({ id, name, about, shapes }) => ({
    id,
    name,
    about,
    hasLesson: id in LESSONS,
    shapes: shapes.map((shape) => ({
      ...shape,
      problems: shape.problems.map(([slug, note]) => problem(slug, note)),
    })),
  }));

export const DSA_PROBLEM_COUNT = NEETCODE_250.length;
