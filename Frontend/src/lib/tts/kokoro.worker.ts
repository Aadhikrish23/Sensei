// Runs Kokoro-82M off the main thread, so the page stays usable while it works.
// The text never leaves the browser; only the model is downloaded.
import { KokoroTTS } from "kokoro-js";
import type { VoiceId } from "./voices";

export type SpeakRequest =
  | {
      type: "speak";
      id: number;
      pieces: string[];
      voice: VoiceId;
      speed: number;
    }
  | { type: "stop" };

export type SpeakReply =
  | { type: "progress"; id: number; percent: number }
  | { type: "ready"; id: number }
  | { type: "audio"; id: number; samples: Float32Array; rate: number }
  | { type: "done"; id: number }
  | { type: "failed"; id: number };

const MODEL = "onnx-community/Kokoro-82M-v1.0-ONNX";

const send = (reply: SpeakReply, transfer: Transferable[] = []) =>
  self.postMessage(reply, { transfer });

let model: Promise<KokoroTTS> | null = null;
// The request still wanted; anything else is abandoned.
let wanted = 0;
// The model handles one sentence at a time.
let queue: Promise<void> = Promise.resolve();

const load = () => {
  model ??= KokoroTTS.from_pretrained(MODEL, {
    dtype: "q8",
    device: "wasm",
    progress_callback: (info) => {
      // Only the weights are large enough to be worth reporting.
      if (info.status === "progress" && info.file.endsWith(".onnx")) {
        // Reported to whoever is waiting now, not only who asked first.
        send({
          type: "progress",
          id: wanted,
          percent: Math.round(info.progress),
        });
      }
    },
  }).catch((error) => {
    model = null;
    throw error;
  });
  return model;
};

const speak = async ({
  id,
  pieces,
  voice,
  speed,
}: Extract<SpeakRequest, { type: "speak" }>) => {
  try {
    if (id !== wanted) return;
    const tts = await load();
    send({ type: "ready", id });

    for (const piece of pieces) {
      // Lets a stop message in between sentences.
      await new Promise((resolve) => setTimeout(resolve));
      if (id !== wanted) return;

      const audio = await tts.generate(piece, { voice, speed });
      if (id !== wanted) return;

      const samples = audio.audio as Float32Array;
      send(
        { type: "audio", id, samples, rate: audio.sampling_rate },
        [samples.buffer],
      );
    }
    send({ type: "done", id });
  } catch (error) {
    console.error(error);
    send({ type: "failed", id });
  }
};

self.onmessage = ({ data }: MessageEvent<SpeakRequest>) => {
  if (data.type === "stop") {
    wanted = 0;
    return;
  }
  wanted = data.id;
  queue = queue.then(() => speak(data));
};
