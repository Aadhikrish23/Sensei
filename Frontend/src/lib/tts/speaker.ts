// One voice for the whole app: starting something new stops what was playing.
// The audio is made by the AI service and fetched a sentence at a time.
import apiClient from "../../api/axios";
import { speechPieces } from "./text";
import { voiceSettings } from "./voices";

export type SpeakerState = {
  // Which control asked, so only that one shows as busy.
  owner: string | null;
  phase: "idle" | "preparing" | "speaking" | "failed";
};

export type Outcome = "finished" | "stopped" | "failed";

const IDLE: SpeakerState = { owner: null, phase: "idle" };
const KEPT = 40;

let state = IDLE;
const listeners = new Set<() => void>();

const update = (change: Partial<SpeakerState>) => {
  state = { ...state, ...change };
  listeners.forEach((listener) => listener());
};

let context: AudioContext | null = null;
let playing: AudioBufferSourceNode[] = [];
let request = new AbortController();
// Settles the promise of whatever is being read now.
let settle: ((outcome: Outcome) => void) | null = null;
// So that hearing a question again costs nothing.
const heard = new Map<string, ArrayBuffer>();

const fetchAudio = async (text: string, signal: AbortSignal) => {
  const { voice, speed } = voiceSettings.get();
  const key = `${voice}|${speed}|${text}`;
  const kept = heard.get(key);
  if (kept) return kept;

  const { data } = await apiClient.post<ArrayBuffer>(
    "/speech",
    { text, voice, speed },
    { responseType: "arraybuffer", silent: true, signal },
  );
  if (heard.size >= KEPT) heard.delete(heard.keys().next().value!);
  heard.set(key, data);
  return data;
};

const end = (outcome: Outcome) => {
  const done = settle;
  settle = null;
  done?.(outcome);
};

const silence = () => {
  request.abort();
  playing.forEach((source) => {
    source.onended = null;
    source.stop();
  });
  playing = [];
};

const stop = () => {
  silence();
  update(IDLE);
  end("stopped");
};

const read = async (pieces: string[], signal: AbortSignal) => {
  const audio = context!;
  // When the audio already queued will end, on the audio clock.
  let queuedUntil = 0;
  let last: Promise<void> = Promise.resolve();

  for (const piece of pieces) {
    const data = await fetchAudio(piece, signal);
    // Decoding takes over the buffer, so it gets a copy.
    const buffer = await audio.decodeAudioData(data.slice(0));
    if (signal.aborted) return;

    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.connect(audio.destination);
    queuedUntil = Math.max(queuedUntil, audio.currentTime);
    source.start(queuedUntil);
    queuedUntil += buffer.duration;
    playing.push(source);
    last = new Promise((resolve) => {
      source.onended = () => resolve();
    });
    update({ phase: "speaking" });
  }

  await last;
  if (signal.aborted) return;
  playing = [];
  update(IDLE);
  end("finished");
};

const speak = (owner: string, text: string): Promise<Outcome> => {
  stop();
  const pieces = speechPieces(text);
  if (!pieces.length) return Promise.resolve("finished");

  // Browsers only allow sound after a click, so this is made on demand.
  context ??= new AudioContext();
  context.resume().catch(console.error);
  request = new AbortController();
  const { signal } = request;
  update({ owner, phase: "preparing" });

  return new Promise((resolve) => {
    settle = resolve;
    read(pieces, signal).catch((error) => {
      if (signal.aborted) return;
      console.error(error);
      silence();
      update({ phase: "failed" });
      end("failed");
    });
  });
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
  typeof AudioContext !== "undefined" && "Segmenter" in Intl;
