// Source text for the code sandbox. User code runs in a Web Worker created
// inside an iframe that has an opaque origin (no access to the app's storage,
// cookies or DOM) and a policy that blocks every request except the Python
// runtime download.

export const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.28.3/full/";

const MAX_LOG = 5000;
const MAX_VALUE = 100000;

// Linked lists and trees travel as arrays; code under test gets real nodes.
const JS_SHAPES = `
const LONGEST = 10000;
globalThis.ListNode = class ListNode {
  constructor(val = 0, next = null) { this.val = val; this.next = next; }
};
globalThis.TreeNode = class TreeNode {
  constructor(val = 0, left = null, right = null) { this.val = val; this.left = left; this.right = right; }
};
const toNodes = {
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
const call = async (solve, input, shape) => {
  if (shape.kind === "class") return useClass(solve, input);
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

TO_NODES = {"list": _to_list, "tree": _to_tree}
FROM_NODES = {"list": _from_list, "tree": _from_tree}

def _call(solve, args, shape):
    if shape.get("kind") == "class":
        methods, each = args
        made = solve(*each[0])
        return [None] + [getattr(made, name)(*given) for name, given in zip(methods[1:], each[1:])]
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
