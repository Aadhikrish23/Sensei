// @vitest-environment node
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { writeSandbox } from "./sandboxFiles";
import { sizeLimit, setSizeLimit } from "../lib/curriculumFile";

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
    void runCode("javascript", "", "f", [[]]);
    expect(made[0].src).toBe("/m/sensei/_web/sandbox/run.html");
    expect(made[0].srcdoc).toBeUndefined();
    expect(made[0].attrs.sandbox).toBe("allow-scripts");
    vi.unstubAllGlobals();
  });
});

describe("course files inside Hina", () => {
  it("are held to Hina's 1 MB request limit", () => {
    expect(sizeLimit()).toBe(3 * 1024 * 1024);
    setSizeLimit(1024 * 1024);
    expect(sizeLimit()).toBe(1024 * 1024);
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
