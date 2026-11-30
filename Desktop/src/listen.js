// Runs in its own process: Whisper (MIT) turns speech into text on this computer.
import path from "node:path";
import { env, pipeline } from "@huggingface/transformers";

const MODEL = "onnx-community/whisper-base.en";
// Fixed, so the app never picks up a changed file unannounced.
const REVISION = "51eefc0af78b103839eda9e7e4f4186acc6517fe";

env.cacheDir = path.join(process.argv[2], "models");

let engine = null;
let queue = Promise.resolve();

const load = () => {
  // Each file reports its own progress; the two large ones are added up.
  const files = new Map();
  engine ??= pipeline("automatic-speech-recognition", MODEL, {
    revision: REVISION,
    dtype: { encoder_model: "fp32", decoder_model_merged: "q4" },
    device: "cpu",
    progress_callback: (info) => {
      if (info.status !== "progress" || !info.file.endsWith(".onnx")) return;
      files.set(info.file, info);
      if (files.size < 2) return;
      let loaded = 0;
      let total = 0;
      for (const file of files.values()) {
        loaded += file.loaded;
        total += file.total;
      }
      process.parentPort.postMessage({ type: "download", percent: Math.round((loaded / total) * 100) });
    },
  }).catch((error) => {
    engine = null;
    throw error;
  });
  return engine;
};

process.parentPort.on("message", ({ data: { id, samples } }) => {
  queue = queue.then(async () => {
    try {
      const hear = await load();
      const { text } = await hear(samples);
      // Whisper marks non-speech as [BLANK_AUDIO], (coughs) and the like.
      const words = text.replace(/\[[^\]]*\]|\([^)]*\)/g, "").trim();
      process.parentPort.postMessage({ type: "text", id, text: words });
    } catch (error) {
      console.error(error);
      process.parentPort.postMessage({ type: "failed", id, message: String(error?.message ?? error) });
    }
  });
});
