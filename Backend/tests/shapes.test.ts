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

// Each case: the shape, the code in both languages, the inputs and the outputs.
const special = [
  {
    name: "takes several linked lists",
    shape: { args: ["lists"], returns: "list" },
    javascript: "function f(lists) { return lists[0] ?? null; }",
    python: "def f(lists):\n    return lists[0] if lists else None\n",
    inputs: [[[[1, 2], [3]]], [[]]],
    outputs: [[1, 2], []],
  },
  {
    name: "links a list's tail back to make a cycle",
    shape: { kind: "cycle" },
    javascript: "function f(head) { const seen = new Set(); for (let n = head; n; n = n.next) { if (seen.has(n)) return n.val; seen.add(n); } return -1; }",
    python: "def f(head):\n    seen = set()\n    while head:\n        if head in seen:\n            return head.val\n        seen.add(head)\n        head = head.next\n    return -1\n",
    inputs: [[[3, 2, 0], 1], [[1, 2], -1], [[], -1]],
    outputs: [2, -1, -1],
  },
  {
    name: "takes and checks a list with random pointers",
    shape: { args: ["random"], returns: "random" },
    javascript: "function f(head) { const copies = new Map(); for (let n = head; n; n = n.next) copies.set(n, new RandomNode(n.val)); for (const [n, c] of copies) { c.next = copies.get(n.next) ?? null; c.random = copies.get(n.random) ?? null; } return copies.get(head) ?? null; }",
    python: "def f(head):\n    copies = {None: None}\n    n = head\n    while n:\n        copies[n] = RandomNode(n.val)\n        n = n.next\n    n = head\n    while n:\n        copies[n].next = copies[n.next]\n        copies[n].random = copies[n.random]\n        n = n.next\n    return copies[head]\n",
    inputs: [[[[7, null], [13, 0], [11, 1]]], [[]]],
    outputs: [[[7, null], [13, 0], [11, 1]], []],
  },
  {
    name: "takes and checks a graph",
    shape: { args: ["graph"], returns: "graph" },
    javascript: "function f(node) { const made = new Map(); const copy = (n) => { if (!made.has(n)) { made.set(n, new GraphNode(n.val)); made.get(n).neighbors = n.neighbors.map(copy); } return made.get(n); }; return node && copy(node); }",
    python: "def f(node):\n    made = {}\n    def copy(n):\n        if n not in made:\n            made[n] = GraphNode(n.val)\n            made[n].neighbors = [copy(o) for o in n.neighbors]\n        return made[n]\n    return copy(node) if node else None\n",
    inputs: [[[[2, 3], [1], [1]]], [[[]]], [[]]],
    outputs: [[[2, 3], [1], [1]], [[]], []],
  },
  {
    name: "writes out a quad tree",
    shape: { returns: "quad" },
    javascript: "function f(split) { const leaf = (v) => new QuadNode(v, true); return split ? new QuadNode(false, false, leaf(true), leaf(false), leaf(false), leaf(true)) : leaf(true); }",
    python: "def f(split):\n    leaf = lambda v: QuadNode(v, True)\n    return QuadNode(False, False, leaf(True), leaf(False), leaf(False), leaf(True)) if split else leaf(True)\n",
    inputs: [[false], [true]],
    outputs: [[[1, 1]], [[0, 1], [1, 1], [1, 0], [1, 0], [1, 1]]],
  },
  {
    name: "sends a value through a codec and back",
    shape: { kind: "codec", methods: ["encode", "decode"] },
    javascript: "class f { encode(v) { return JSON.stringify(v); } decode(s) { return JSON.parse(s); } }",
    python: "import json\nclass f:\n    def encode(self, v):\n        return json.dumps(v)\n    def decode(self, s):\n        return json.loads(s)\n",
    inputs: [[["a,b", ""]]],
    outputs: [["a,b", ""]],
  },
  {
    name: "answers guesses without giving the number away",
    shape: { kind: "guess" },
    javascript: "function f(n, guess) { let low = 1, high = n; while (low < high) { const mid = Math.floor((low + high) / 2); if (guess(mid) > 0) low = mid + 1; else high = mid; } return low; }",
    python: "def f(n, guess):\n    low, high = 1, n\n    while low < high:\n        mid = (low + high) // 2\n        if guess(mid) > 0:\n            low = mid + 1\n        else:\n            high = mid\n    return low\n",
    inputs: [[10, 6], [2147483647, 1702766719]],
    outputs: [6, 1702766719],
  },
  {
    name: "gives a mountain that is read one value at a time",
    shape: { kind: "mountain" },
    javascript: "function f(target, mountain) { for (let i = 0; i < mountain.length(); i++) if (mountain.get(i) === target) return i; return -1; }",
    python: "def f(target, mountain):\n    for i in range(mountain.length()):\n        if mountain.get(i) == target:\n            return i\n    return -1\n",
    inputs: [[3, [1, 3, 2]], [9, [1, 3, 2]]],
    outputs: [1, -1],
  },
];

// What a solution must not get away with, and what it is told.
const refused = [
  {
    name: "a copy that is the original",
    shape: { args: ["random"], returns: "random" },
    javascript: "function f(head) { return head; }",
    python: "def f(head):\n    return head\n",
    input: [[[1, null]]],
    says: "copy",
  },
  {
    name: "guessing one number at a time",
    shape: { kind: "guess" },
    javascript: "function f(n, guess) { for (let i = 1; i <= n; i++) if (guess(i) === 0) return i; }",
    python: "def f(n, guess):\n    for i in range(1, n + 1):\n        if guess(i) == 0:\n            return i\n",
    input: [1000, 900],
    says: "Too many",
  },
  {
    name: "reading the whole mountain",
    shape: { kind: "mountain" },
    javascript: "function f(target, mountain) { for (let i = 0; i < mountain.length(); i++) mountain.get(i); return -1; }",
    python: "def f(target, mountain):\n    for i in range(mountain.length()):\n        mountain.get(i)\n    return -1\n",
    input: [1, Array.from({ length: 200 }, (_, i) => i)],
    says: "Too many",
  },
  {
    name: "a codec that encodes to something other than text",
    shape: { kind: "codec", methods: ["encode", "decode"] },
    javascript: "class f { encode(v) { return v; } decode(s) { return s; } }",
    python: "class f:\n    def encode(self, v):\n        return v\n    def decode(self, s):\n        return s\n",
    input: [["a"]],
    says: "string",
  },
];

describe.each([
  ["javascript", runJavaScript],
  ["python", runPython],
] as const)("%s, special shapes", (language, run) => {
  it.each(special)("$name", async (c) => {
    expect(await run(c[language], "f", structuredClone(c.inputs), c.shape)).toEqual(c.outputs.map((value) => ({ value })));
  });

  it.each(refused)("refuses $name", async (c) => {
    const [output] = await run(c[language], "f", [c.input], c.shape);
    expect(output!.error).toContain(c.says);
  });
});
