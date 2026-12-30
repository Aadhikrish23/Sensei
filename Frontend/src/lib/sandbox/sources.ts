// Source text for the code sandbox. User code runs in a Web Worker created
// inside an iframe that has an opaque origin (no access to the app's storage,
// cookies or DOM) and a policy that blocks every request except the Python
// runtime download.

export const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.28.3/full/";

const MAX_LOG = 5000;
const MAX_VALUE = 100000;

const JS_WORKER = `
const send = self.postMessage.bind(self);
self.onmessage = async ({ data }) => {
  const { runId, token, code, entry, inputs } = data;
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
      const result = await solve(...structuredClone(inputs[index]));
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

const PY_HARNESS = `
import json, sys

class _Out:
    def __init__(self):
        self.text = ""
    def write(self, part):
        if len(self.text) < ${MAX_LOG}:
            self.text = (self.text + part)[:${MAX_LOG}]
        return len(part)
    def flush(self):
        pass

def __sensei_run(code, entry, args_json):
    out = _Out()
    previous = sys.stdout, sys.stderr
    sys.stdout = sys.stderr = out
    try:
        scope = {"__name__": "solution"}
        exec(compile(code, "solution.py", "exec"), scope)
        if entry not in scope:
            raise NameError("Define a function named " + entry)
        value = json.dumps(scope[entry](*json.loads(args_json)), allow_nan=False)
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
  const { runId, token, code, entry, inputs } = data;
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
      const outcome = JSON.parse(run(code, entry, JSON.stringify(inputs[index])));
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
