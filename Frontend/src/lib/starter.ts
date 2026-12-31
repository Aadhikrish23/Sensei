// What the editor holds before anything is written.
import type { Language, Shape } from "./sandbox/runCode";
import type { Problem } from "../api/problem.api";

// What the node classes look like, for a problem that uses them.
const NODES: Record<string, string> = {
  list: "A node is ListNode(val, next).",
  lists: "Each list is made of ListNode(val, next).",
  tree: "A node is TreeNode(val, left, right).",
  random: "A node is RandomNode(val, next, random).",
  graph: "A node is GraphNode(val, neighbors).",
  quad: "Return a QuadNode(val, isLeaf, topLeft, topRight, bottomLeft, bottomRight).",
};

// Where the code is not handed the problem's parameters as they are.
const RECEIVES: Partial<Record<NonNullable<Shape["kind"]>, { params: string; note: string }>> = {
  cycle: { params: "head", note: "A node is ListNode(val, next)." },
  guess: { params: "n, guess", note: "guess(num) is -1 if num is too high, 1 if too low, 0 if right." },
  mountain: { params: "target, mountain", note: "Read it with mountain.get(i) and mountain.length(), 100 gets at most." },
};

// The methods the sample calls use, each with a name for what it is given.
const methodsOf = (problem: Problem) => {
  const found = new Map<string, string>();
  for (const { args } of problem.samples) {
    const [calls, given] = args as [string[], unknown[][]];
    calls.slice(1).forEach((name, i) => {
      const count = given[i + 1].length;
      found.set(name, Array.from({ length: count }, (_, j) => (count === 1 ? "value" : `value${j + 1}`)).join(", "));
    });
  }
  return [...found];
};

export const starter = (problem: Problem, language: Language) => {
  const name = problem.entry[language];
  const shape = problem.shape;
  const python = language === "python";
  if (shape?.kind === "class" || shape?.kind === "codec") {
    const methods =
      shape.kind === "class"
        ? methodsOf(problem)
        : [[shape.methods![0], problem.params[0]], [shape.methods![1], "data"]];
    return python
      ? `class ${name}:\n${shape.kind === "class" ? "    def __init__(self):\n        pass\n\n" : ""}${methods.map(([m, params]) => `    def ${m}(${["self", params].filter(Boolean).join(", ")}):\n        pass\n`).join("\n")}`
      : `class ${name} {\n${shape.kind === "class" ? "  constructor() {}\n" : ""}${methods.map(([m, params]) => `  ${m}(${params}) {}\n`).join("")}}\n`;
  }
  const special = shape?.kind ? RECEIVES[shape.kind] : undefined;
  const params = special?.params ?? problem.params.join(", ");
  const kind = [...(shape?.args ?? []), shape?.returns].find((k) => k && k in NODES);
  const text = special?.note ?? (kind ? NODES[kind] : "");
  const note = text ? `${python ? "#" : "//"} ${text}\n` : "";
  return note + (python
    ? `def ${name}(${params}):\n    pass\n`
    : `function ${name}(${params}) {\n  \n}\n`);
};
