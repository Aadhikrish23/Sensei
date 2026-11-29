import { FRAME_DOCUMENT } from "./sources";

export type Language = "javascript" | "python";

export interface RunOutput {
  value?: unknown;
  error?: string;
  logs?: string;
  ms: number;
}

// Time allowed for all tests together once the runtime has loaded.
const RUN_LIMIT_MS = 6000;
// Python's first load downloads the runtime.
const LOAD_LIMIT_MS = 60000;

let frame: Promise<HTMLIFrameElement> | null = null;

const sandbox = () =>
  (frame ??= new Promise<HTMLIFrameElement>((resolve) => {
    const element = document.createElement("iframe");
    // Scripts only: without "allow-same-origin" the frame cannot touch the app.
    element.setAttribute("sandbox", "allow-scripts");
    element.setAttribute("aria-hidden", "true");
    element.style.display = "none";
    element.srcdoc = FRAME_DOCUMENT;

    const loaded = (event: MessageEvent) => {
      if (event.source !== element.contentWindow) return;
      window.removeEventListener("message", loaded);
      resolve(element);
    };
    window.addEventListener("message", loaded);
    document.body.appendChild(element);
  }));

let nextRun = 0;

// Runs the function once per input. Never rejects: failures are per input.
export async function runCode(
  language: Language,
  code: string,
  entry: string,
  inputs: unknown[][],
): Promise<RunOutput[]> {
  const element = await sandbox();
  const runId = ++nextRun;
  const outputs: RunOutput[] = [];

  return new Promise((resolve) => {
    let timer = 0;

    // Fill in the inputs that never reported.
    const finish = (reason: string, kill: boolean) => {
      window.clearTimeout(timer);
      window.removeEventListener("message", receive);
      if (kill) {
        element.contentWindow?.postMessage({ type: "kill", language }, "*");
      }
      resolve(inputs.map((_, i) => outputs[i] ?? { error: reason, ms: 0 }));
    };

    const limit = (ms: number, reason: string) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => finish(reason, true), ms);
    };

    const receive = (event: MessageEvent) => {
      const message = event.data;
      if (event.source !== element.contentWindow || message?.runId !== runId) {
        return;
      }

      if (message.type === "ready") {
        limit(RUN_LIMIT_MS, "Time limit exceeded");
      } else if (message.type === "result") {
        let value: unknown;
        let error: string | undefined = message.error;
        if (!error) {
          try {
            value = JSON.parse(message.value);
          } catch {
            error = "The result could not be read";
          }
        }
        outputs[message.index] = {
          value,
          error: error?.slice(0, 2000),
          logs: message.logs,
          ms: Math.round(message.ms),
        };
      } else if (message.type === "done") {
        // A fresh JavaScript worker each time; Python is kept, as it is
        // slow to load and each run gets its own namespace.
        finish("Did not run", language === "javascript");
      } else if (message.type === "fatal") {
        finish(String(message.error).slice(0, 2000), true);
      }
    };

    window.addEventListener("message", receive);
    limit(LOAD_LIMIT_MS, "The runtime took too long to load");
    element.contentWindow?.postMessage(
      { type: "run", runId, language, code, entry, inputs },
      "*",
    );
  });
}

// Order matters in arrays, but not between the keys of an object.
export const sameValue = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) =>
      sameValue(
        (a as Record<string, unknown>)[key],
        (b as Record<string, unknown>)[key],
      ),
    )
  );
};
