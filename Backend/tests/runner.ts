// Runs code through the sandbox's own workers, without a browser.
import { execFileSync } from "node:child_process";
import { FRAME_DOCUMENT, PY_HARNESS } from "../../Frontend/src/lib/sandbox/sources";

export type Shape = { args?: (string | null)[]; returns?: string; kind?: string; methods?: string[] };
type Output = { value?: unknown; error?: string };

const workers = () => JSON.parse(/const sources = (.+);/.exec(FRAME_DOCUMENT)![1]!) as { javascript: string };

export const runJavaScript = async (code: string, entry: string, inputs: unknown[][], shape?: Shape) => {
  const posted: (Output & { type: string })[] = [];
  const self = { postMessage: (m: Output & { type: string }) => posted.push(m) } as {
    postMessage: (m: Output & { type: string }) => void;
    onmessage?: (event: object) => Promise<void>;
  };
  new Function("self", "console", workers().javascript)(self, {});
  await self.onmessage!({ data: { code, entry, inputs, shape } });
  return posted
    .filter((m) => m.type === "result" || m.type === "fatal")
    .map((m): Output => (m.error ? { error: m.error } : { value: JSON.parse(m.value as string) }));
};

export const PYTHON = ["python3", "python"].find((command) => {
  try {
    execFileSync(command, ["-c", "pass"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
});

const DRIVER = `
import json, sys
data = json.load(sys.stdin)
exec(data["harness"])
print(json.dumps([
    json.loads(__sensei_run(data["code"], data["entry"], json.dumps(args), data["shape"]))
    for args in data["inputs"]
]))
`;

export const runPython = async (code: string, entry: string, inputs: unknown[][], shape?: Shape) => {
  if (!PYTHON) throw new Error("Python is needed to check the runner");
  const output = execFileSync(PYTHON, ["-I", "-c", DRIVER], {
    input: JSON.stringify({ harness: PY_HARNESS, code, entry, inputs, shape: JSON.stringify(shape ?? {}) }),
  });
  return (JSON.parse(output.toString()) as { value?: string; error?: string }[]).map(
    (o): Output => (o.error ? { error: o.error } : { value: JSON.parse(o.value!) }),
  );
};
