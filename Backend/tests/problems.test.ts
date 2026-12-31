import { describe, expect, it } from "vitest";
import { PROBLEMS } from "../src/data/problems.js";
import { runJavaScript, runPython } from "./runner.js";

const cases = (p: (typeof PROBLEMS)[number]) => [...p.samples, ...p.hidden];

describe("coding problem set", () => {
  it("has unique ids", () => {
    expect(new Set(PROBLEMS.map((p) => p.id)).size).toBe(PROBLEMS.length);
  });

  it.each(PROBLEMS)("$id: the JavaScript solution passes every test", async (p) => {
    const inputs = cases(p).map((c) => structuredClone(c.args));
    const outputs = await runJavaScript(p.solution.javascript, p.entry.javascript, inputs, p.shape);

    expect(outputs).toEqual(cases(p).map((c) => ({ value: c.expected })));
  });

  it.each(PROBLEMS)("$id: the Python solution passes every test", async (p) => {
    const outputs = await runPython(p.solution.python, p.entry.python, cases(p).map((c) => c.args), p.shape);

    expect(outputs).toEqual(cases(p).map((c) => ({ value: c.expected })));
  });
});
