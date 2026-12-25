import { Worker } from "node:worker_threads";
import { AppError } from "../utils/AppError.js";

// Generous for a resume, small enough to read quickly.
const MAX_PAGES = 20;
const MAX_CHARS = 60000;
const TIME_LIMIT_MS = 20000;
// Reading takes a processor core, and the server has few.
const MAX_AT_ONCE = 2;

const SCRIPT = new URL("../../workers/pdfText.mjs", import.meta.url);

type Result = { text?: string; problem?: "UNREADABLE" | "TOO_LONG" };

const unreadable = () =>
  new AppError("This file could not be read as a PDF.", 400, "BAD_PDF");
const tooLong = () =>
  new AppError(
    `This PDF is too long for a resume. Use one with at most ${MAX_PAGES} pages.`,
    400,
    "PDF_TOO_LONG",
  );

const runWorker = (buffer: Buffer, timeLimitMs: number) =>
  new Promise<string>((resolve, reject) => {
    const worker = new Worker(SCRIPT, {
      workerData: {
        data: new Uint8Array(buffer),
        maxPages: MAX_PAGES,
        maxChars: MAX_CHARS,
      },
      resourceLimits: { maxOldGenerationSizeMb: 192 },
      // Nothing in the thread needs the server's secrets.
      env: {},
      execArgv: [],
    });
    const timer = setTimeout(() => finish(() => reject(tooSlow())), timeLimitMs);
    const tooSlow = () =>
      new AppError(
        "This PDF took too long to read. Try saving it again as a simpler PDF.",
        400,
        "PDF_TOO_SLOW",
      );
    const finish = (settle: () => void) => {
      clearTimeout(timer);
      void worker.terminate();
      settle();
    };

    worker.once("message", ({ text, problem }: Result) =>
      finish(() => {
        if (problem === "TOO_LONG") reject(tooLong());
        else if (problem || text === undefined) reject(unreadable());
        else resolve(text);
      }),
    );
    worker.once("error", (error: NodeJS.ErrnoException) =>
      finish(() =>
        // Out of memory is the file's doing; anything else is ours.
        reject(error.code === "ERR_WORKER_OUT_OF_MEMORY" ? tooLong() : error),
      ),
    );
  });

let running = 0;

export const extractTextFromPDF = async (
  buffer: Buffer,
  timeLimitMs = TIME_LIMIT_MS,
) => {
  // Some programs put a few bytes before the header; readers accept that.
  if (!buffer.subarray(0, 1024).includes("%PDF-")) throw unreadable();
  if (running >= MAX_AT_ONCE) {
    throw new AppError(
      "Other resumes are being read right now. Try again in a moment.",
      503,
      "BUSY",
    );
  }

  running++;
  try {
    return await runWorker(buffer, timeLimitMs);
  } finally {
    running--;
  }
};
