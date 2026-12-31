import { describe, expect, it } from "vitest";
import type { Problem } from "../api/problem.api";
import { starter } from "./starter";

const problem = (over: Partial<Problem>) =>
  ({ entry: { javascript: "solve", python: "solve" }, params: ["a"], samples: [], ...over }) as Problem;

describe("starter code", () => {
  it("names the arguments and describes their nodes", () => {
    expect(starter(problem({ params: ["head"], shape: { args: ["list"] } }), "javascript")).toBe(
      "// A node is ListNode(val, next).\nfunction solve(head) {\n  \n}\n",
    );
    expect(starter(problem({ params: ["head"], shape: { args: ["random"], returns: "random" } }), "python")).toContain(
      "RandomNode(val, next, random)",
    );
    expect(starter(problem({ shape: { args: ["graph"] } }), "python")).toContain("GraphNode(val, neighbors)");
    expect(starter(problem({ shape: { args: ["lists"] } }), "python")).toContain("ListNode(val, next)");
    expect(starter(problem({ shape: { returns: "quad" } }), "python")).toContain("QuadNode(val, isLeaf");
  });

  it("gives the arguments the code really receives", () => {
    const given = (kind: "cycle" | "guess" | "mountain", params: string[]) =>
      starter(problem({ params, shape: { kind } }), "python");
    expect(given("cycle", ["head", "pos"])).toContain("def solve(head):");
    expect(given("guess", ["n", "pick"])).toContain("def solve(n, guess):");
    expect(given("mountain", ["target", "values"])).toContain("def solve(target, mountain):");
    expect(given("mountain", ["target", "values"])).toContain("mountain.get(i)");
  });

  it("writes out a codec's two methods", () => {
    const codec = problem({ params: ["strs"], shape: { kind: "codec", methods: ["encode", "decode"] } });
    expect(starter(codec, "javascript")).toBe("class solve {\n  encode(strs) {}\n  decode(data) {}\n}\n");
    expect(starter(codec, "python")).toContain("def decode(self, data):");
  });

  it("writes out a class from the calls in its samples", () => {
    const stack = problem({ samples: [{ args: [["S", "push"], [[], [1]]], expected: null }], shape: { kind: "class" } });
    expect(starter(stack, "javascript")).toBe("class solve {\n  constructor() {}\n  push(value) {}\n}\n");
  });
});
