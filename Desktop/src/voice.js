// Runs in its own process, so making speech never freezes the window.
// Kokoro-82M (Apache-2.0), full model: the 8-bit one is three times slower here.
import path from "node:path";
import { AutoTokenizer, env, StyleTextToSpeech2Model } from "@huggingface/transformers";
import { KokoroTTS } from "kokoro-js";

const MODEL = "onnx-community/Kokoro-82M-v1.0-ONNX";
// Fixed, so the app never picks up a changed file unannounced.
const REVISION = "1939ad2a8e416c0acfeecc08a694d14ef25f2231";

env.cacheDir = path.join(process.argv[2], "models");

let engine = null;
// One sentence at a time: the model already uses every core.
let queue = Promise.resolve();

const load = () => {
  engine ??= (async () => {
    const progress_callback = (info) => {
      if (info.status === "progress" && info.file.endsWith(".onnx")) {
        process.parentPort.postMessage({ type: "download", percent: Math.round(info.progress) });
      }
    };
    const [model, tokenizer] = await Promise.all([
      StyleTextToSpeech2Model.from_pretrained(MODEL, { revision: REVISION, dtype: "fp32", device: "cpu", progress_callback }),
      AutoTokenizer.from_pretrained(MODEL, { revision: REVISION }),
    ]);
    return new KokoroTTS(model, tokenizer);
  })().catch((error) => {
    // So the next request tries again, for example after the network is back.
    engine = null;
    throw error;
  });
  return engine;
};

const wav = (samples, rate) => {
  const out = Buffer.alloc(44 + samples.length * 2);
  out.write("RIFF", 0);
  out.writeUInt32LE(36 + samples.length * 2, 4);
  out.write("WAVEfmt ", 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20); // PCM
  out.writeUInt16LE(1, 22); // mono
  out.writeUInt32LE(rate, 24);
  out.writeUInt32LE(rate * 2, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write("data", 36);
  out.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) {
    out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), 44 + i * 2);
  }
  return out;
};

process.parentPort.on("message", ({ data: { id, text, voice, speed } }) => {
  queue = queue.then(async () => {
    try {
      const tts = await load();
      const audio = await tts.generate(text, { voice, speed });
      process.parentPort.postMessage({ type: "audio", id, audio: wav(audio.audio, audio.sampling_rate) });
    } catch (error) {
      console.error(error);
      process.parentPort.postMessage({ type: "failed", id, message: String(error?.message ?? error) });
    }
  });
});
