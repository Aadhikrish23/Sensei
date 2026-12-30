import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// The page's side of running code, against a stand-in for its iframe.
import { fileToCsv, parseCsv, rowsToFile, type CurriculumFile } from "../../Frontend/src/lib/curriculumFile";
import { FRAME_DOCUMENT } from "../../Frontend/src/lib/sandbox/sources";

type Message = { type: string; runId?: number; token?: string; language?: string };
type Reply = Record<string, unknown> & { type: string };

let answer: (message: Message) => Reply[];
let sent: Message[];

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  sent = [];
  const listeners = new Set<(event: object) => void>();
  const say = (source: object, data: object) => [...listeners].forEach((l) => l({ source, data }));
  const contentWindow = {
    postMessage(message: Message) {
      sent.push(message);
      if (message.type !== "run") return;
      queueMicrotask(() => {
        for (const reply of answer(message)) say(contentWindow, { runId: message.runId, token: message.token, ...reply });
      });
    },
  };
  vi.stubGlobal("window", {
    addEventListener: (_: string, l: (event: object) => void) => listeners.add(l),
    removeEventListener: (_: string, l: (event: object) => void) => listeners.delete(l),
    setTimeout: (...args: Parameters<typeof setTimeout>) => setTimeout(...args),
    clearTimeout: (id: number) => clearTimeout(id),
  });
  vi.stubGlobal("document", {
    createElement: () => ({ setAttribute() {}, style: {}, contentWindow }),
    body: { appendChild: () => queueMicrotask(() => say(contentWindow, { type: "loaded" })) },
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const load = () => import("../../Frontend/src/lib/sandbox/runCode");

describe("running code", () => {
  it("does not turn a language that cannot load into test results", async () => {
    const { runCode, RuntimeUnavailable } = await load();
    answer = () => [{ type: "unavailable" }];
    await expect(runCode("python", "x", "f", [[1], [2]])).rejects.toBeInstanceOf(RuntimeUnavailable);
    // Thrown away, so the next run downloads it again.
    expect(sent.at(-1)).toEqual({ type: "kill", language: "python" });
  });

  it("treats a download that never ends the same way", async () => {
    const { runCode, RuntimeUnavailable } = await load();
    answer = () => [];
    const run = expect(runCode("python", "x", "f", [[1]])).rejects.toBeInstanceOf(RuntimeUnavailable);
    await vi.advanceTimersByTimeAsync(60000);
    await run;
  });

  it("still blames the code for what the code does", async () => {
    const { runCode } = await load();
    answer = () => [{ type: "ready" }, { type: "result", index: 0, value: "3", ms: 1 }];
    const slow = runCode("python", "x", "f", [[1], [2]]);
    await vi.advanceTimersByTimeAsync(6000);
    expect(await slow).toMatchObject([{ value: 3 }, { error: "Time limit exceeded" }]);

    answer = () => [{ type: "fatal", error: "SyntaxError: x" }];
    expect(await runCode("javascript", "x", "f", [[1]])).toEqual([{ error: "SyntaxError: x", ms: 0 }]);
  });
});

// The Python worker as shipped, with a stand-in for the runtime it downloads.
const pythonWorker = (importScripts: () => void, run: () => string) => {
  const source = JSON.parse(/const sources = (.+);/.exec(FRAME_DOCUMENT)![1]!).python as string;
  const posted: Reply[] = [];
  const self = { postMessage: (m: Reply) => posted.push(m) } as {
    postMessage: (m: Reply) => void;
    onmessage?: (event: object) => Promise<void>;
  };
  const loadPyodide = vi.fn(async () => ({ runPython() {}, globals: { get: () => run } }));
  // The frame puts the folder Python comes from in front of the source.
  new Function("self", "importScripts", "loadPyodide", "PYODIDE", source)(self, importScripts, loadPyodide, "python/");
  return {
    posted,
    loadPyodide,
    run: () => self.onmessage!({ data: { runId: 1, code: "x", entry: "f", inputs: [[1], [2]] } }),
  };
};

describe("the Python worker", () => {
  it("says so when the runtime cannot be downloaded", async () => {
    const worker = pythonWorker(() => {
      throw new Error("NetworkError");
    }, () => "{}");
    await worker.run();
    expect(worker.posted).toEqual([{ runId: 1, type: "unavailable" }]);
  });

  it("starts afresh after Python itself broke down", async () => {
    let broken = true;
    const worker = pythonWorker(() => {}, () => {
      if (broken) throw new RangeError("Maximum call stack size exceeded");
      return '{"value":"1","logs":""}';
    });
    await worker.run();
    expect(worker.posted.map((m) => m.type)).toEqual(["ready", "result", "fatal"]);
    broken = false;
    await worker.run();
    expect(worker.posted.slice(3).map((m) => m.type)).toEqual(["ready", "result", "result", "done"]);
    expect(worker.loadPyodide).toHaveBeenCalledTimes(2);
  });
});

describe("a course as CSV", () => {
  it("writes titles a spreadsheet would calculate as text, and reads them back", () => {
    const titles = ["=1+1", "+1", "-1", "@name", "'=kept", "'quoted'", "a = b"];
    const file = {
      course: { name: "C" },
      groups: [{ title: "G", items: titles.map((title) => ({ type: "practice", title })) }],
    } as unknown as CurriculumFile;

    const rows = parseCsv(fileToCsv(file));
    expect(rows.slice(1).map((r) => r[2])).toEqual(["'=1+1", "'+1", "'-1", "'@name", "''=kept", "'quoted'", "a = b"]);
    expect(rowsToFile(rows, file.course).groups[0]!.items.map((i) => i.title)).toEqual(titles);
  });
});
