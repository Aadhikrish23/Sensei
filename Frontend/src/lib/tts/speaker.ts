// One voice for the whole app: starting something new stops what was playing.
// Audio comes a sentence at a time: from the desktop app's own voice when there
// is one, otherwise from the AI service. When neither works, the browser's own
// voice reads instead. The Android app always uses the phone's voice.
import apiClient from "../../api/axios";
import { desktop } from "../desktop";
import { mobile } from "../mobile";
import { speechPieces } from "./text";
import { voiceSettings } from "./voices";

export type SpeakerState = {
  // Which control asked, so only that one shows as busy.
  owner: string | null;
  phase: "idle" | "preparing" | "speaking" | "failed";
  // Reading with the browser's voice because the better one isn't there.
  browserVoice: boolean;
  // Percentage while the desktop app fetches its voice the first time.
  download: number | null;
};

export type Outcome = "finished" | "stopped" | "failed";

const IDLE: SpeakerState = {
  owner: null,
  phase: "idle",
  browserVoice: false,
  download: null,
};
const KEPT = 40;
// A server that is asleep or has no voice shouldn't hold up every sentence.
const SERVER_WAIT_MS = 20000;
const SERVER_RETRY_MS = 5 * 60 * 1000;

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
let serverBackAt = 0;
desktop?.onVoiceDownload((percent) => {
  if (state.phase === "preparing") {
    update({ download: percent < 100 ? percent : null });
  }
});
// Held here, or the browser may drop it before it ends.
let utterance: SpeechSynthesisUtterance | null = null;

const fetchAudio = async (text: string, signal: AbortSignal) => {
  const { voice, speed } = voiceSettings.get();
  const key = `${voice}|${speed}|${text}`;
  const kept = heard.get(key);
  if (kept) return kept;
  if (mobile || Date.now() < serverBackAt) return null;

  let data: ArrayBuffer;
  try {
    if (desktop) {
      // Its own copy, in a plain buffer the audio decoder accepts.
      data = new Uint8Array(await desktop.speak(text, voice, speed)).buffer;
    } else {
      ({ data } = await apiClient.post<ArrayBuffer>(
        "/speech",
        { text, voice, speed },
        {
          responseType: "arraybuffer",
          silent: true,
          signal,
          timeout: SERVER_WAIT_MS,
        },
      ));
    }
  } catch (error) {
    if (signal.aborted) throw error;
    console.warn("Using the browser's voice:", error);
    serverBackAt = Date.now() + SERVER_RETRY_MS;
    return null;
  }
  if (heard.size >= KEPT) heard.delete(heard.keys().next().value!);
  heard.set(key, data);
  return data;
};

const end = (outcome: Outcome) => {
  const done = settle;
  settle = null;
  done?.(outcome);
};

const accent = () =>
  voiceSettings.get().voice.startsWith("b") ? "en-GB" : "en-US";

// The Android web view has no voice of its own, so the phone is asked.
const phoneSays = async (text: string, signal: AbortSignal) => {
  update({ phase: "speaking", browserVoice: true });
  const stopped = new Promise<void>((resolve) =>
    signal.addEventListener("abort", () => resolve(), { once: true }),
  );
  const said = mobile!.TextToSpeech.speak({
    text,
    lang: accent(),
    rate: voiceSettings.get().speed,
  });
  await Promise.race([said, stopped]);
};

// Reads one piece with the browser's own voice.
const browserSays = (text: string, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (!("speechSynthesis" in window)) {
      reject(new Error("This browser has no voice"));
      return;
    }
    utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = accent();
    utterance.rate = voiceSettings.get().speed;
    utterance.onend = () => resolve();
    utterance.onerror = (event) =>
      signal.aborted ? resolve() : reject(new Error(event.error));
    signal.addEventListener("abort", () => resolve(), { once: true });
    update({ phase: "speaking", browserVoice: true });
    window.speechSynthesis.speak(utterance);
  });

const silence = () => {
  request.abort();
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  mobile?.TextToSpeech.stop().catch(console.error);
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

  for (const [index, piece] of pieces.entries()) {
    const data = await fetchAudio(piece, signal);
    if (!data) {
      // The rest is read by the browser, after what is already playing.
      await last;
      for (const rest of pieces.slice(index)) {
        if (signal.aborted) return;
        await (mobile ? phoneSays : browserSays)(rest, signal);
      }
      break;
    }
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
    update({ phase: "speaking", download: null });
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
  update({ owner, phase: "preparing", browserVoice: false, download: null });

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
