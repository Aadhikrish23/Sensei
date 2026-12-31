import { sandboxFolder } from "./place";
import { FRAME_DOCUMENT } from "./sources";

export type Language = "javascript" | "python";

// What a problem's inputs and answer really are, where plain JSON is not it.
export interface Shape {
  args?: (string | null)[]; // "list", "tree", "lists", "random" or "graph" per argument
  returns?: string;
  // Inputs that are not simply the arguments: a class's calls, a list to close
  // into a cycle, text written and read back, a hidden number or a hidden list.
  kind?: "class" | "cycle" | "codec" | "guess" | "mountain";
  methods?: [string, string]; // of a codec: write, then read
}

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
// A served frame that answers with an error page never says it has loaded.
const FRAME_LIMIT_MS = 30000;

// The language could not be started. It says nothing about the code, so it is
// never an answer to a test.
export class RuntimeUnavailable extends Error {
  constructor(language: Language) {
    super(`${language === "python" ? "Python" : "The code runner"} could not be loaded`);
    this.name = "RuntimeUnavailable";
  }
}

let frame: Promise<HTMLIFrameElement> | null = null;

const sandbox = () =>
  (frame ??= new Promise<HTMLIFrameElement>((resolve, reject) => {
    const element = document.createElement("iframe");
    // Scripts only: without "allow-same-origin" the frame cannot touch the app.
    element.setAttribute("sandbox", "allow-scripts");
    element.setAttribute("aria-hidden", "true");
    element.style.display = "none";
    const served = sandboxFolder();
    if (served) element.src = `${served}run.html`;
    else element.srcdoc = FRAME_DOCUMENT;

    const loaded = (event: MessageEvent) => {
      if (event.source !== element.contentWindow) return;
      window.clearTimeout(timer);
      window.removeEventListener("message", loaded);
      resolve(element);
    };
    const timer = window.setTimeout(() => {
      window.removeEventListener("message", loaded);
      element.remove();
      frame = null;
      reject(new Error("The sandbox did not load"));
    }, FRAME_LIMIT_MS);
    window.addEventListener("message", loaded);
    document.body.appendChild(element);
  }));

let nextRun = 0;

// Runs the function once per input. What the code does wrong is reported per
// input; it rejects only with RuntimeUnavailable, when nothing could be run.
export async function runCode(
  language: Language,
  code: string,
  entry: string,
  inputs: unknown[][],
  shape?: Shape,
): Promise<RunOutput[]> {
  const element = await sandbox().catch(() => {
    throw new RuntimeUnavailable(language);
  });
  const runId = ++nextRun;
  // The code under test can post messages too, but it never sees this.
  const token = String(crypto.getRandomValues(new Uint32Array(4)));
  const outputs: RunOutput[] = [];

  return new Promise((resolve, reject) => {
    let timer = 0;

    const stop = (kill: boolean) => {
      window.clearTimeout(timer);
      window.removeEventListener("message", receive);
      if (kill) {
        element.contentWindow?.postMessage({ type: "kill", language }, "*");
      }
    };

    // Fill in the inputs that never reported.
    const finish = (reason: string, kill: boolean) => {
      stop(kill);
      resolve(inputs.map((_, i) => outputs[i] ?? { error: reason, ms: 0 }));
    };

    const unavailable = () => {
      stop(true);
      reject(new RuntimeUnavailable(language));
    };

    const limit = (ms: number, expired: () => void) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(expired, ms);
    };

    const receive = (event: MessageEvent) => {
      const message = event.data;
      if (event.source !== element.contentWindow || message?.token !== token) {
        return;
      }

      if (message.type === "ready") {
        limit(RUN_LIMIT_MS, () => finish("Time limit exceeded", true));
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
      } else if (message.type === "unavailable") {
        unavailable();
      } else if (message.type === "fatal") {
        finish(String(message.error).slice(0, 2000), true);
      }
    };

    window.addEventListener("message", receive);
    limit(LOAD_LIMIT_MS, unavailable);
    element.contentWindow?.postMessage(
      { type: "run", runId, token, language, code, entry, inputs, shape },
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
