// Source text for the code sandbox. User code runs in a Web Worker created
// inside an iframe that has an opaque origin (no access to the app's storage,
// cookies or DOM) and a policy that blocks every request except the Python
// runtime download.

export const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.28.3/full/";

const MAX_LOG = 5000;
const MAX_VALUE = 100000;

// Lists, trees and graphs travel as arrays; code under test gets real nodes.
const JS_SHAPES = `
const LONGEST = 10000;
const MOST_GUESSES = 50;
const MOST_READS = 100;
globalThis.RandomNode = class RandomNode {
  constructor(val = 0, next = null, random = null) { this.val = val; this.next = next; this.random = random; }
};
globalThis.GraphNode = class GraphNode {
  constructor(val = 0, neighbors = []) { this.val = val; this.neighbors = neighbors; }
};
globalThis.QuadNode = class QuadNode {
  constructor(val = false, isLeaf = false, topLeft = null, topRight = null, bottomLeft = null, bottomRight = null) {
    Object.assign(this, { val, isLeaf, topLeft, topRight, bottomLeft, bottomRight });
  }
};
// The nodes a solution was handed, which a copy must not give back.
let given = new WeakSet();
const copied = (node) => {
  if (given.has(node)) throw new Error("Return a copy, not the original nodes");
  return node;
};
globalThis.ListNode = class ListNode {
  constructor(val = 0, next = null) { this.val = val; this.next = next; }
};
globalThis.TreeNode = class TreeNode {
  constructor(val = 0, left = null, right = null) { this.val = val; this.left = left; this.right = right; }
};
const toNodes = {
  lists: (all) => all.map((values) => toNodes.list(values)),
  // [value, index of the node that random points at, or null] for each node.
  random: (rows) => {
    const nodes = rows.map(([val]) => new RandomNode(val));
    nodes.forEach((node, i) => {
      node.next = nodes[i + 1] ?? null;
      node.random = nodes[rows[i][1]] ?? null;
      given.add(node);
    });
    return nodes[0] ?? null;
  },
  // The neighbours of node 1, of node 2 and so on; the answer is node 1.
  graph: (rows) => {
    const nodes = rows.map((_, i) => new GraphNode(i + 1));
    nodes.forEach((node, i) => {
      node.neighbors = rows[i].map((val) => nodes[val - 1]);
      given.add(node);
    });
    return nodes[0] ?? null;
  },
  list: (values) => values.reduceRight((next, value) => new ListNode(value, next), null),
  // Level by level, with null for a missing child.
  tree: (values) => {
    if (!values.length || values[0] === null) return null;
    const root = new TreeNode(values[0]);
    const queue = [root];
    for (let i = 1; i < values.length; ) {
      const node = queue.shift();
      for (const side of ["left", "right"]) {
        const value = values[i++];
        if (value !== null && value !== undefined) queue.push((node[side] = new TreeNode(value)));
      }
    }
    return root;
  },
};
const fromNodes = {
  random: (head) => {
    const nodes = [];
    for (let node = head; node; node = node.next) {
      if (nodes.length === LONGEST) throw new Error("The list is too long or loops back on itself");
      nodes.push(copied(node));
    }
    const at = new Map(nodes.map((node, i) => [node, i]));
    return nodes.map((node) => {
      if (node.random && !at.has(node.random)) throw new Error("random must point into the copy");
      return [node.val, node.random ? at.get(node.random) : null];
    });
  },
  graph: (start) => {
    if (!start) return [];
    const seen = new Map([[start.val, copied(start)]]);
    const out = [];
    for (const node of seen.values()) {
      for (const other of node.neighbors) {
        if (!seen.has(other.val)) seen.set(other.val, copied(other));
        else if (seen.get(other.val) !== other) throw new Error("Make one node for each value");
      }
      out[node.val - 1] = node.neighbors.map((n) => n.val).sort((a, b) => a - b);
    }
    return out;
  },
  // Level by level, as [is a leaf, value]; the value of a parent does not matter.
  quad: (root) => {
    const queue = root ? [root] : [];
    for (let i = 0; i < queue.length; i++) {
      if (queue.length > LONGEST) throw new Error("The tree is too long or loops back on itself");
      const node = queue[i];
      if (!node.isLeaf) queue.push(node.topLeft, node.topRight, node.bottomLeft, node.bottomRight);
    }
    return queue.map((node) => (node.isLeaf ? [1, node.val ? 1 : 0] : [0, 1]));
  },
  list: (head) => {
    const values = [];
    for (let node = head; node; node = node.next) {
      if (values.length === LONGEST) throw new Error("The list is too long or loops back on itself");
      values.push(node.val);
    }
    return values;
  },
  tree: (root) => {
    const values = [];
    const queue = [root];
    for (let i = 0; i < queue.length; i++) {
      if (queue.length > LONGEST) throw new Error("The tree is too long or loops back on itself");
      const node = queue[i];
      values.push(node ? node.val : null);
      if (node) queue.push(node.left, node.right);
    }
    while (values.length && values[values.length - 1] === null) values.pop();
    return values;
  },
};
// A class is made with the first arguments, then its methods are called in turn.
const useClass = (Class, [methods, args]) => {
  const made = new Class(...args[0]);
  return methods.map((method, i) => {
    if (!i) return null;
    if (typeof made[method] !== "function") throw new Error("Define a method named " + method);
    const result = made[method](...args[i]);
    return result === undefined ? null : result;
  });
};
// Problems that hand the code something other than its arguments.
const KINDS = {
  class: useClass,
  // The tail is linked back to the node at this position; -1 for no cycle.
  cycle: (solve, [values, pos]) => {
    const head = toNodes.list(values);
    let tail = head;
    let entry = null;
    for (let node = head, i = 0; node; tail = node, node = node.next, i++) {
      if (i === pos) entry = node;
    }
    if (tail) tail.next = entry;
    return solve(head);
  },
  // Text in between, and a second object to read it back.
  codec: async (Codec, [value], shape) => {
    const [write, read] = shape.methods;
    const make = toNodes[shape.args?.[0]];
    const sent = await new Codec()[write](make ? make(value) : value);
    if (typeof sent !== "string") throw new Error(write + " must return a string");
    const back = await new Codec()[read](sent);
    return fromNodes[shape.returns] ? fromNodes[shape.returns](back) : back;
  },
  guess: (solve, [n, pick]) => {
    let left = MOST_GUESSES;
    return solve(n, (num) => {
      if (!left--) throw new Error("Too many guesses");
      return num > pick ? -1 : num < pick ? 1 : 0;
    });
  },
  mountain: (solve, [target, values]) => {
    let left = MOST_READS;
    return solve(target, {
      length: () => values.length,
      get: (i) => {
        if (!left--) throw new Error("Too many calls to get");
        return values[i];
      },
    });
  },
};
const call = async (solve, input, shape) => {
  given = new WeakSet();
  if (Object.hasOwn(KINDS, shape.kind)) return KINDS[shape.kind](solve, input, shape);
  const args = input.map((value, i) => {
    const make = toNodes[shape.args?.[i]];
    return make ? make(value) : value;
  });
  const result = await solve(...args);
  return fromNodes[shape.returns] ? fromNodes[shape.returns](result) : result;
};
`;

const JS_WORKER = `
${JS_SHAPES}
const send = self.postMessage.bind(self);
self.onmessage = async ({ data }) => {
  const { runId, token, code, entry, inputs, shape } = data;
  delete data.token; // nor may a listener the code adds see it
  const report = (message) => send({ ...message, runId, token });
  let logs = "";
  const log = (...args) => {
    if (logs.length >= ${MAX_LOG}) return;
    logs += args.map((a) => typeof a === "string" ? a : JSON.stringify(a)).join(" ") + "\\n";
    logs = logs.slice(0, ${MAX_LOG});
  };
  console.log = console.info = console.warn = console.error = console.debug = log;
  let factory;
  try {
    factory = new Function(code + "\\n;return typeof " + entry + " === 'function' ? " + entry + " : null;");
  } catch (error) {
    report({ type: "fatal", error: String(error) });
    return;
  }
  report({ type: "ready" });
  for (let index = 0; index < inputs.length; index++) {
    logs = "";
    const start = performance.now();
    try {
      const solve = factory();
      if (!solve) throw new Error("Define a function named " + entry);
      const result = await call(solve, structuredClone(inputs[index]), shape ?? {});
      const value = JSON.stringify(result === undefined ? null : result);
      if (value === undefined) throw new Error("The result cannot be turned into JSON");
      if (value.length > ${MAX_VALUE}) throw new Error("Output too large");
      report({ type: "result", index, value, logs, ms: performance.now() - start });
    } catch (error) {
      report({ type: "result", index, error: String(error), logs, ms: performance.now() - start });
    }
  }
  report({ type: "done" });
};
`;

export const PY_HARNESS = `
import json, sys
from typing import Dict, List, Optional

LONGEST = 10000
MOST_GUESSES = 50
MOST_READS = 100

class RandomNode:
    def __init__(self, val=0, next=None, random=None):
        self.val = val
        self.next = next
        self.random = random

class GraphNode:
    def __init__(self, val=0, neighbors=None):
        self.val = val
        self.neighbors = [] if neighbors is None else neighbors

class QuadNode:
    def __init__(self, val=False, isLeaf=False, topLeft=None, topRight=None, bottomLeft=None, bottomRight=None):
        self.val = val
        self.isLeaf = isLeaf
        self.topLeft = topLeft
        self.topRight = topRight
        self.bottomLeft = bottomLeft
        self.bottomRight = bottomRight

# The nodes a solution was handed, which a copy must not give back.
_given = set()

def _copied(node):
    if node in _given:
        raise ValueError("Return a copy, not the original nodes")
    return node

class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

def _to_list(values):
    head = None
    for value in reversed(values):
        head = ListNode(value, head)
    return head

def _to_tree(values):
    if not values or values[0] is None:
        return None
    root = TreeNode(values[0])
    queue, i, at = [root], 1, 0
    while i < len(values):
        node = queue[at]
        at += 1
        for side in ("left", "right"):
            if i < len(values) and values[i] is not None:
                child = TreeNode(values[i])
                setattr(node, side, child)
                queue.append(child)
            i += 1
    return root

def _from_list(node):
    values = []
    while node is not None:
        if len(values) == LONGEST:
            raise ValueError("The list is too long or loops back on itself")
        values.append(node.val)
        node = node.next
    return values

def _from_tree(root):
    values, queue = [], [root]
    for node in queue:
        if len(queue) > LONGEST:
            raise ValueError("The tree is too long or loops back on itself")
        values.append(None if node is None else node.val)
        if node is not None:
            queue += [node.left, node.right]
    while values and values[-1] is None:
        values.pop()
    return values

def _to_lists(all_values):
    return [_to_list(values) for values in all_values]

def _to_random(rows):
    nodes = [RandomNode(row[0]) for row in rows]
    for i, node in enumerate(nodes):
        node.next = nodes[i + 1] if i + 1 < len(nodes) else None
        node.random = None if rows[i][1] is None else nodes[rows[i][1]]
    _given.update(nodes)
    return nodes[0] if nodes else None

def _to_graph(rows):
    nodes = [GraphNode(i + 1) for i in range(len(rows))]
    for node, row in zip(nodes, rows):
        node.neighbors = [nodes[val - 1] for val in row]
    _given.update(nodes)
    return nodes[0] if nodes else None

def _from_random(head):
    nodes = []
    while head is not None:
        if len(nodes) == LONGEST:
            raise ValueError("The list is too long or loops back on itself")
        nodes.append(_copied(head))
        head = head.next
    at = {node: i for i, node in enumerate(nodes)}
    if any(node.random is not None and node.random not in at for node in nodes):
        raise ValueError("random must point into the copy")
    return [[node.val, None if node.random is None else at[node.random]] for node in nodes]

def _from_graph(start):
    if start is None:
        return []
    seen = {start.val: _copied(start)}
    queue, out = [start], {}
    for node in queue:
        for other in node.neighbors:
            if other.val not in seen:
                seen[other.val] = _copied(other)
                queue.append(other)
            elif seen[other.val] is not other:
                raise ValueError("Make one node for each value")
        out[node.val - 1] = sorted(n.val for n in node.neighbors)
    return [out[i] for i in range(len(out))]

def _from_quad(root):
    queue = [] if root is None else [root]
    for node in queue:
        if len(queue) > LONGEST:
            raise ValueError("The tree is too long or loops back on itself")
        if not node.isLeaf:
            queue += [node.topLeft, node.topRight, node.bottomLeft, node.bottomRight]
    return [[1, 1 if node.val else 0] if node.isLeaf else [0, 1] for node in queue]

TO_NODES = {"list": _to_list, "tree": _to_tree, "lists": _to_lists, "random": _to_random, "graph": _to_graph}
FROM_NODES = {"list": _from_list, "tree": _from_tree, "random": _from_random, "graph": _from_graph, "quad": _from_quad}

# Problems that hand the code something other than its arguments.
def _use_class(solve, args, shape):
    methods, each = args
    made = solve(*each[0])
    return [None] + [getattr(made, name)(*given) for name, given in zip(methods[1:], each[1:])]

# The tail is linked back to the node at this position; -1 for no cycle.
def _use_cycle(solve, args, shape):
    values, pos = args
    head = node = _to_list(values)
    tail = entry = None
    i = 0
    while node is not None:
        if i == pos:
            entry = node
        tail, node, i = node, node.next, i + 1
    if tail is not None:
        tail.next = entry
    return solve(head)

# Text in between, and a second object to read it back.
def _use_codec(codec, args, shape):
    write, read = shape["methods"]
    kinds = shape.get("args") or [None]
    value = TO_NODES[kinds[0]](args[0]) if kinds[0] in TO_NODES else args[0]
    sent = getattr(codec(), write)(value)
    if not isinstance(sent, str):
        raise TypeError(write + " must return a string")
    result = getattr(codec(), read)(sent)
    back = FROM_NODES.get(shape.get("returns"))
    return back(result) if back else result

def _use_guess(solve, args, shape):
    n, pick = args
    left = [MOST_GUESSES]

    def guess(num):
        if not left[0]:
            raise ValueError("Too many guesses")
        left[0] -= 1
        return -1 if num > pick else 1 if num < pick else 0

    return solve(n, guess)

class _Mountain:
    def __init__(self, values):
        self._values = values
        self._left = MOST_READS

    def length(self):
        return len(self._values)

    def get(self, i):
        if not self._left:
            raise ValueError("Too many calls to get")
        self._left -= 1
        return self._values[i]

def _use_mountain(solve, args, shape):
    target, values = args
    return solve(target, _Mountain(values))

KINDS = {"class": _use_class, "cycle": _use_cycle, "codec": _use_codec, "guess": _use_guess, "mountain": _use_mountain}

def _call(solve, args, shape):
    _given.clear()
    if shape.get("kind") in KINDS:
        return KINDS[shape["kind"]](solve, args, shape)
    kinds = shape.get("args") or []
    args = [TO_NODES[kinds[i]](a) if i < len(kinds) and kinds[i] in TO_NODES else a for i, a in enumerate(args)]
    result = solve(*args)
    back = FROM_NODES.get(shape.get("returns"))
    return back(result) if back else result

class _Out:
    def __init__(self):
        self.text = ""
    def write(self, part):
        if len(self.text) < ${MAX_LOG}:
            self.text = (self.text + part)[:${MAX_LOG}]
        return len(part)
    def flush(self):
        pass

def __sensei_run(code, entry, args_json, shape_json="{}"):
    out = _Out()
    previous = sys.stdout, sys.stderr
    sys.stdout = sys.stderr = out
    try:
        scope = {"__name__": "solution", "ListNode": ListNode, "TreeNode": TreeNode,
                 "RandomNode": RandomNode, "GraphNode": GraphNode, "QuadNode": QuadNode,
                 "List": List, "Dict": Dict, "Optional": Optional}
        exec(compile(code, "solution.py", "exec"), scope)
        if entry not in scope:
            raise NameError("Define a function named " + entry)
        value = json.dumps(_call(scope[entry], json.loads(args_json), json.loads(shape_json)), allow_nan=False)
        if len(value) > ${MAX_VALUE}:
            raise ValueError("Output too large")
        return json.dumps({"value": value, "logs": out.text})
    except BaseException as error:
        return json.dumps({"error": type(error).__name__ + ": " + str(error), "logs": out.text})
    finally:
        sys.stdout, sys.stderr = previous
`;

const PY_WORKER = `
const send = self.postMessage.bind(self);
let runtime;
const load = async () => {
  importScripts(PYODIDE + "pyodide.js");
  const python = await loadPyodide({ indexURL: PYODIDE });
  python.runPython(${JSON.stringify(PY_HARNESS)});
  return python.globals.get("__sensei_run");
};
self.onmessage = async ({ data }) => {
  const { runId, token, code, entry, inputs, shape } = data;
  delete data.token; // nor may a listener the code adds see it
  const report = (message) => send({ ...message, runId, token });
  let run;
  try {
    run = await (runtime ??= load());
  } catch (error) {
    runtime = undefined;
    report({ type: "unavailable" });
    return;
  }
  report({ type: "ready" });
  for (let index = 0; index < inputs.length; index++) {
    const start = performance.now();
    try {
      const outcome = JSON.parse(run(code, entry, JSON.stringify(inputs[index]), JSON.stringify(shape ?? {})));
      report({ type: "result", index, ...outcome, ms: performance.now() - start });
    } catch (error) {
      // Python reports the code's own errors as results, so this is Python itself
      // breaking down (endless recursion does it). It starts afresh next time.
      runtime = undefined;
      report({ type: "result", index, error: String(error), logs: "", ms: performance.now() - start });
      report({ type: "fatal", error: "Not run: Python stopped at an earlier test" });
      return;
    }
  }
  report({ type: "done" });
};
`;

const POLICY = [
  "default-src 'none'",
  `script-src 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob: ${PYODIDE}`,
  `connect-src ${PYODIDE}`,
  "worker-src blob:",
].join("; ");

// "<" is escaped so worker source can never close the script element.
const inline = (value: unknown) =>
  JSON.stringify(value).replace(/</g, "\\u003c");

// The frame's own script. `pyodide` is a script expression for the folder
// Python is loaded from.
export const frameScript = (pyodide: string) => `
const PYODIDE = ${pyodide};
const sources = ${inline({ javascript: JS_WORKER, python: PY_WORKER })};
sources.python = "const PYODIDE = " + JSON.stringify(PYODIDE) + ";\\n" + sources.python;
const workers = {};
addEventListener("message", ({ source, data }) => {
  if (source !== parent) return;
  if (data.type === "kill") {
    workers[data.language]?.terminate();
    delete workers[data.language];
    return;
  }
  let worker = workers[data.language];
  if (!worker) {
    const url = URL.createObjectURL(new Blob([sources[data.language]], { type: "text/javascript" }));
    worker = workers[data.language] = new Worker(url);
    worker.onmessage = (event) => parent.postMessage(event.data, "*");
    worker.onerror = (event) =>
      parent.postMessage({ runId: worker.runId, token: worker.token, type: "fatal", error: event.message || "The code crashed" }, "*");
  }
  worker.runId = data.runId;
  worker.token = data.token;
  worker.postMessage(data);
});
parent.postMessage({ type: "loaded" }, "*");
`;

export const FRAME_DOCUMENT = `<!doctype html>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${POLICY}">
<script>${frameScript(JSON.stringify(PYODIDE))}</script>`;
