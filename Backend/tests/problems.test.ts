import { execFileSync } from "node:child_process";
import { isDeepStrictEqual } from "node:util";
import { describe, expect, it } from "vitest";
import { PROBLEMS } from "../src/data/problems.js";

const cases = (p: (typeof PROBLEMS)[number]) => [...p.samples, ...p.hidden];

const PYTHON = ["python3", "python"].find((command) => {
  try {
    execFileSync(command, ["-c", "pass"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
});

const HARNESS = `
import json, sys
data = json.load(sys.stdin)
out = []
for case in data["cases"]:
    scope = {}
    exec(data["code"], scope)
    out.append(scope[data["entry"]](*case["args"]))
print(json.dumps(out))
`;

describe("coding problem set", () => {
  it("has unique ids", () => {
    expect(new Set(PROBLEMS.map((p) => p.id)).size).toBe(PROBLEMS.length);
  });

  it.each(PROBLEMS)("$id: the JavaScript solution passes every test", (p) => {
    const solve = new Function(`${p.solution.javascript}\nreturn ${p.entry.javascript};`)();

    for (const { args, expected } of cases(p)) {
      const result = JSON.parse(JSON.stringify(solve(...structuredClone(args))));
      expect(isDeepStrictEqual(result, expected), JSON.stringify({ args, result, expected })).toBe(true);
    }
  });

  it.each(PROBLEMS)("$id: the Python solution passes every test", (p) => {
    expect(PYTHON, "Python is needed to check the problem set").toBeDefined();

    const output = execFileSync(PYTHON!, ["-I", "-c", HARNESS], {
      input: JSON.stringify({
        code: p.solution.python,
        entry: p.entry.python,
        cases: cases(p),
      }),
    });

    expect(JSON.parse(output.toString())).toEqual(cases(p).map((c) => c.expected));
  });
});
