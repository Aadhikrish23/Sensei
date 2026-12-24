// Reads the text of one PDF in its own thread, so a slow file cannot hold up
// the server. Plain JavaScript outside src: it is started by path, both from
// src during development and from dist in production.
import { parentPort, workerData } from "node:worker_threads";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";

const { data, maxPages, maxChars } = workerData;

const read = async () => {
  let pdf;
  try {
    pdf = await pdfjs.getDocument({ data, verbosity: 0 }).promise;
  } catch {
    return { problem: "UNREADABLE" };
  }
  if (pdf.numPages > maxPages) return { problem: "TOO_LONG" };

  let text = "";
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const { items } = await page.getTextContent();
    text += items.map((item) => item.str).join(" ") + "\n";
    if (text.length > maxChars) return { problem: "TOO_LONG" };
  }
  return { text };
};

parentPort.postMessage(await read().catch(() => ({ problem: "UNREADABLE" })));
