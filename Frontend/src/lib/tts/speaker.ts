// One voice for the whole app: starting something new stops what was playing.
import type { SpeakReply, SpeakRequest } from "./kokoro.worker";
import { speechPieces } from "./text";
import { voiceSettings } from "./voices";

export type SpeakerState = {
  // Which control asked, so only that one shows as busy.
  owner: string | null;
  phase: "idle" | "loading" | "preparing" | "speaking" | "failed";
  // Download progress, while loading.
  percent: number | null;
};

const IDLE: SpeakerState = { owner: null, phase: "idle", percent: null };

let state = IDLE;
const listeners = new Set<() => void>();

const update = (change: Partial<SpeakerState>) => {
  state = { ...state, ...change };
  listeners.forEach((listener) => listener());
};

let worker: Worker | null = null;
let context: AudioContext | null = null;
let current = 0;
let playing: AudioBufferSourceNode[] = [];
// When the audio already queued will end, on the audio clock.
let queuedUntil = 0;
let allSent = false;

const finishIfDone = () => {
  if (allSent && !playing.length) update(IDLE);
};

const play = (samples: Float32Array, rate: number) => {
  if (!context) return;

  const buffer = context.createBuffer(1, samples.length, rate);
  buffer.getChannelData(0).set(samples);

  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  source.onended = () => {
    playing = playing.filter((other) => other !== source);
    finishIfDone();
  };

  queuedUntil = Math.max(queuedUntil, context.currentTime);
  source.start(queuedUntil);
  queuedUntil += buffer.duration;
  playing.push(source);
  update({ phase: "speaking" });
};

const silence = () => {
  playing.forEach((source) => {
    source.onended = null;
    source.stop();
  });
  playing = [];
  queuedUntil = 0;
};

const fail = () => {
  silence();
  update({ phase: "failed", percent: null });
};

const receive = ({ data }: MessageEvent<SpeakReply>) => {
  // Replies to something already stopped are ignored.
  if (data.id !== current) return;

  if (data.type === "progress") {
    update({ percent: data.percent });
  } else if (data.type === "ready") {
    voiceSettings.set({ downloaded: true });
    update({ phase: "preparing", percent: null });
  } else if (data.type === "audio") {
    play(data.samples, data.rate);
  } else if (data.type === "done") {
    allSent = true;
    finishIfDone();
  } else {
    fail();
  }
};

const start = () => {
  const created = new Worker(new URL("./kokoro.worker.ts", import.meta.url), {
    type: "module",
  });
  created.onmessage = receive;
  // The worker itself could not run, so begin afresh next time.
  created.onerror = () => {
    created.terminate();
    worker = null;
    fail();
  };
  return created;
};

const stop = () => {
  current++;
  silence();
  worker?.postMessage({ type: "stop" } satisfies SpeakRequest);
  update(IDLE);
};

const speak = (owner: string, text: string) => {
  stop();
  const pieces = speechPieces(text);
  if (!pieces.length) return;

  // Browsers only allow sound after a click, so this is made on demand.
  context ??= new AudioContext();
  context.resume().catch(console.error);
  worker ??= start();
  allSent = false;

  update({ owner, phase: "loading", percent: null });
  const { voice, speed } = voiceSettings.get();
  worker.postMessage({
    type: "speak",
    id: ++current,
    pieces,
    voice,
    speed,
  } satisfies SpeakRequest);
};

export const speaker = {
  get: () => state,
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  speak,
  stop,
  // Stops only if this control is the one being heard.
  release: (owner: string) => {
    if (state.owner === owner) stop();
  },
};

export const canSpeak = () =>
  typeof Worker !== "undefined" &&
  typeof AudioContext !== "undefined" &&
  typeof WebAssembly !== "undefined" &&
  "Segmenter" in Intl;
