// @vitest-environment node
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { writeSandbox } from "./sandboxFiles";

const out = mkdtempSync(join(tmpdir(), "sensei-sandbox-"));
afterAll(() => rmSync(out, { recursive: true, force: true }));
const read = (file: string) => readFileSync(join(out, file), "utf8");

describe("the sandbox Hina serves", () => {
  it("has everything it loads beside it, and nothing from another site", () => {
    writeSandbox(out);
    for (const file of [
      "sandbox/pyodide/pyodide.js",
      "sandbox/pyodide/pyodide.asm.wasm",
      "sandbox/pyodide/python_stdlib.zip",
      "sandbox/pyodide/pyodide-lock.json",
      "sandbox/react.js",
      "sandbox/react-dom.js",
      "sandbox/babel.js",
      "monaco/vs/loader.js",
    ]) {
      expect(existsSync(join(out, file)), file).toBe(true);
    }
    for (const page of ["sandbox/run.html", "sandbox/preview.html"]) {
      expect(read(page)).not.toMatch(/https?:\/\/cdn/);
    }
  });

  it("only listens to the page that framed it", () => {
    for (const page of ["sandbox/run.html", "sandbox/preview.html"]) {
      expect(read(page)).toContain("source !== parent");
    }
  });
});

describe("running code inside Hina", () => {
  it("frames the served page, with scripts only", async () => {
    const made: { src?: string; srcdoc?: string; attrs: Record<string, string> }[] = [];
    vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal("document", {
      createElement: () => {
        const element = { attrs: {} as Record<string, string>, style: {}, setAttribute(k: string, v: string) { this.attrs[k] = v; } };
        made.push(element);
        return element;
      },
      body: { appendChild() {} },
    });
    const { setSandbox } = await import("../lib/sandbox/place");
    const { runCode } = await import("../lib/sandbox/runCode");
    setSandbox("/m/sensei/_web/sandbox/");
    runCode("javascript", "", "f", [[]]).catch(() => {}); // never loads here
    expect(made[0].src).toBe("/m/sensei/_web/sandbox/run.html");
    expect(made[0].srcdoc).toBeUndefined();
    expect(made[0].attrs.sandbox).toBe("allow-scripts");
    vi.unstubAllGlobals();
  });
});

describe("the editor inside Hina", () => {
  it("starts its workers from files, never from blob addresses", async () => {
    const started: string[] = [];
    vi.stubGlobal("Worker", class { constructor(url: string) { started.push(url); } });
    const { setEditorWorkers, editorEnvironment } = await import("../lib/sandbox/place");
    expect(editorEnvironment()).toBeNull();
    setEditorWorkers("/m/sensei/_web/monaco/workers/");
    for (const label of ["typescript", "javascript", "json", "python"]) editorEnvironment()!.getWorker("", label);
    expect(started.map((u) => u.split("/").at(-1))).toEqual(["ts.js", "ts.js", "json.js", "editor.js"]);
    writeSandbox(out);
    for (const name of ["editor", "ts", "json", "css", "html"]) {
      expect(existsSync(join(out, `monaco/workers/${name}.js`)), name).toBe(true);
    }
    vi.unstubAllGlobals();
  });
});

describe("a sandbox page that never loads", () => {
  it("is given up on, so the next run tries again", async () => {
    vi.resetModules();
    vi.useFakeTimers();
    let made = 0;
    let removed = 0;
    vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {}, setTimeout, clearTimeout });
    vi.stubGlobal("document", {
      createElement: () => (made++, { style: {}, setAttribute() {}, remove: () => removed++ }),
      body: { appendChild() {} },
    });
    const { setSandbox } = await import("../lib/sandbox/place");
    const { runCode } = await import("../lib/sandbox/runCode");
    setSandbox("/m/sensei/_web/sandbox/");
    for (const attempt of [1, 2]) {
      const run = expect(runCode("javascript", "", "f", [[]])).rejects.toThrow("The code runner could not be loaded");
      await vi.advanceTimersByTimeAsync(30_000);
      await run;
      expect([made, removed]).toEqual([attempt, attempt]);
    }
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
});

// The sandbox frame and its worker, run here in place of the browser's.
const runInFakeFrame = async (code: string) => {
  vi.resetModules();
  const { frameScript } = await import("../lib/sandbox/sources");
  const listeners = new Set<(event: unknown) => void>();
  const contentWindow = {} as { postMessage(data: unknown): void };
  const toPage = (data: unknown) =>
    queueMicrotask(() => listeners.forEach((l) => l({ source: contentWindow, data })));
  const parent = { postMessage: toPage };
  const blobs: string[] = [];
  class FakeWorker {
    onmessage?: (event: { data: unknown }) => void;
    self: { postMessage(d: unknown): void; onmessage?: (e: { data: unknown }) => void };
    constructor(url: string) {
      this.self = { postMessage: (data) => this.onmessage?.({ data: structuredClone(data) }) };
      // What user code finds when it reaches for the worker's own postMessage.
      vi.stubGlobal("self", this.self);
      new Function("self", "console", blobs[Number(url)])(this.self, {});
    }
    postMessage(data: unknown) { this.self.onmessage!({ data }); }
    terminate() {}
  }
  let inFrame!: (event: unknown) => void;
  new Function("addEventListener", "parent", "Worker", "URL", "Blob", frameScript('""'))(
    (_: string, l: typeof inFrame) => (inFrame = l),
    parent,
    FakeWorker,
    { createObjectURL: (blob: { source: string }) => String(blobs.push(blob.source) - 1) },
    class { source: string; constructor(parts: string[]) { this.source = parts[0]; } },
  );
  contentWindow.postMessage = (data) => inFrame({ source: parent, data });
  vi.stubGlobal("window", {
    addEventListener: (_: string, l: (e: unknown) => void) => {
      listeners.add(l);
      // The frame says it has loaded once something is listening.
      if (listeners.size === 1) toPage({ type: "loaded" });
    },
    removeEventListener: (_: string, l: (e: unknown) => void) => listeners.delete(l),
    setTimeout,
    clearTimeout,
  });
  vi.stubGlobal("document", {
    createElement: () => ({ style: {}, setAttribute() {}, contentWindow }),
    body: { appendChild() {} },
  });
  const { runCode } = await import("../lib/sandbox/runCode");
  try {
    return await runCode("javascript", code, "f", [[1]]);
  } finally {
    vi.unstubAllGlobals();
  }
};

describe("code that reports its own results", () => {
  it("is run and judged by what it returns", async () => {
    const [output] = await runInFakeFrame("function f(n) { return n + 1; }");
    expect(output.value).toBe(2);
  });

  it("cannot send a result of its own", async () => {
    const forged = `function f() {
      for (let runId = 0; runId < 5; runId++) {
        self.postMessage({ runId, type: "result", index: 0, value: "42", ms: 1 });
        self.postMessage({ runId, type: "done" });
      }
      return 0;
    }`;
    const [output] = await runInFakeFrame(forged);
    expect(output.value).toBe(0);
  });
});
