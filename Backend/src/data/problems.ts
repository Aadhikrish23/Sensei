// The coding problem set, from content/problems.json. Reference solutions are
// checked against every test by tests/problems.test.ts, and are only sent to a
// user who asks for them.

export type Language = "javascript" | "python";
export type TestCase = { args: unknown[]; expected: unknown };

export type Problem = {
  id: string;
  // The same problem's address on LeetCode, which names it in the DSA course.
  leetcode: string;
  title: string;
  difficulty: "easy" | "medium" | "hard";
  topic: string;
  statement: string;
  entry: Record<Language, string>;
  params: string[];
  // Set where the arguments or the answer are not plain JSON: linked lists,
  // trees and graphs, a class whose methods are called in turn, or something
  // the code is handed in place of its arguments.
  shape?: {
    args?: ("list" | "tree" | "lists" | "random" | "graph" | null)[];
    returns?: "list" | "tree" | "random" | "graph" | "quad";
    kind?: "class" | "cycle" | "codec" | "guess" | "mountain";
    methods?: [string, string];
  };
  // From a nudge to nearly the whole approach.
  hints: [string, string, string];
  // Why the solution works, a paragraph each. Sent with the solution.
  idea: string[];
  solution: Record<Language, string>;
  // Of both reference solutions: worst case, not counting input or result.
  complexity: { time: string; space: string };
  samples: TestCase[];
  hidden: TestCase[];
};

// Filled when content is loaded.
export const PROBLEMS: Problem[] = [];

export const findProblem = (id: string) => PROBLEMS.find((p) => p.id === id);
