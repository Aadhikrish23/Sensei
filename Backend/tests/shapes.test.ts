// Linked lists, trees and classes, through the runner the page ships.
import { describe, expect, it } from "vitest";
import { runJavaScript, runPython } from "./runner.js";

const reverse = {
  javascript: "function f(head) { let previous = null; while (head) { const next = head.next; head.next = previous; previous = head; head = next; } return previous; }",
  python: "def f(head: Optional[ListNode]):\n    previous = None\n    while head:\n        head.next, previous, head = previous, head, head.next\n    return previous\n",
};
const mirror = {
  javascript: "function f(root) { if (!root) return null; [root.left, root.right] = [f(root.right), f(root.left)]; return root; }",
  python: "def f(root):\n    if not root:\n        return None\n    root.left, root.right = f(root.right), f(root.left)\n    return root\n",
};
const counter = {
  javascript: "class Counter { constructor(start) { this.n = start; } add(k) { this.n += k; } get() { return this.n; } }",
  python: "class Counter:\n    def __init__(self, start):\n        self.n = start\n    def add(self, k):\n        self.n += k\n    def get(self):\n        return self.n\n",
};

describe.each([
  ["javascript", runJavaScript],
  ["python", runPython],
] as const)("%s", (language, run) => {
  it("takes and gives back a linked list", async () => {
    const shape = { args: ["list"], returns: "list" };
    expect(await run(reverse[language], "f", [[[1, 2, 3]], [[]]], shape)).toEqual([{ value: [3, 2, 1] }, { value: [] }]);
  });

  it("takes and gives back a tree, with its gaps", async () => {
    const shape = { args: ["tree"], returns: "tree" };
    expect(await run(mirror[language], "f", [[[1, 2, 3, null, 4]], [[]]], shape)).toEqual([
      { value: [1, 3, 2, null, null, 4] },
      { value: [] },
    ]);
  });

  it("calls a class's methods in turn", async () => {
    const calls = [["Counter", "add", "get"], [[5], [2], []]];
    expect(await run(counter[language], "Counter", [calls], { kind: "class" })).toEqual([{ value: [null, null, 7] }]);
  });

  it("stops at a list that loops back on itself", async () => {
    const loop = language === "javascript" ? "function f(h) { h.next = h; return h; }" : "def f(h):\n    h.next = h\n    return h\n";
    const [output] = await run(loop, "f", [[[1]]], { args: ["list"], returns: "list" });
    expect(output!.error).toContain("too long");
  });
});
