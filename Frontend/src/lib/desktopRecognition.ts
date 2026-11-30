// Stands in for the browser's speech recognition inside the desktop app: the
// microphone is cut at pauses and each stretch of speech is written down by
// Whisper on this computer. Words therefore appear after a pause.
import { desktop } from "./desktop";

const RATE = 16000;
// Louder than this counts as speech.
const SPEECH_LEVEL = 0.01;
const PAUSE_SECONDS = 0.8;
// Whisper reads up to 30 seconds at a time.
const MAX_SECONDS = 25;
const MIN_SPEECH_SECONDS = 0.3;

// Hands the microphone's samples to the page, off the main thread.
const TAP = `registerProcessor("tap", class extends AudioWorkletProcessor {
  process(inputs) {
    if (inputs[0][0]) this.port.postMessage(inputs[0][0].slice());
    return true;
  }
});`;

type Result = {
  resultIndex: number;
  results: { isFinal: boolean; 0: { transcript: string } }[];
};

export class DesktopRecognition {
  // Whisper here is English only, so the accent setting has no effect.
  lang = "en";
  continuous = true;
  interimResults = true;
  onresult: ((event: Result) => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;

  private stream: MediaStream | null = null;
  private context: AudioContext | null = null;
  private chunks: Float32Array[] = [];
  private spoken = 0;
  private quiet = 0;
  private length = 0;
  private writing: Promise<void> = Promise.resolve();
  private stopped = false;
  private dropped = false;
  private stopProgress: (() => void) | null = null;

  start() {
    this.stopped = false;
    this.dropped = false;
    this.open().catch((error: Error) => {
      console.error(error);
      this.release();
      this.onerror?.({
        error: error.name === "NotAllowedError" ? "not-allowed" : "audio-capture",
      });
      this.onend?.();
    });
  }

  // Writes down what was last said, then ends.
  stop() {
    if (this.stopped) return;
    this.stopped = true;
    this.release();
    this.cut();
    this.writing.then(() => {
      this.stopProgress?.();
      if (!this.dropped) this.onend?.();
    });
  }

  abort() {
    this.dropped = true;
    this.stopped = true;
    this.release();
    this.stopProgress?.();
  }

  private say(transcript: string, isFinal: boolean) {
    if (this.dropped) return;
    this.onresult?.({
      resultIndex: 0,
      results: [{ isFinal, 0: { transcript } }],
    });
  }

  private async open() {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
    });
    this.context = new AudioContext({ sampleRate: RATE });
    const url = URL.createObjectURL(
      new Blob([TAP], { type: "text/javascript" }),
    );
    await this.context.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);
    if (this.stopped) return this.release();

    const tap = new AudioWorkletNode(this.context, "tap");
    tap.port.onmessage = ({ data }) => this.hear(data as Float32Array);
    this.context.createMediaStreamSource(this.stream).connect(tap);
    this.stopProgress =
      desktop?.onListenDownload((percent) => {
        if (percent < 100) {
          this.say(`Downloading speech recognition, ${percent}%`, false);
        }
      }) ?? null;
  }

  private hear(samples: Float32Array) {
    if (this.stopped) return;
    let sum = 0;
    for (const value of samples) sum += value * value;
    const loud = Math.sqrt(sum / samples.length) > SPEECH_LEVEL;
    const seconds = samples.length / RATE;

    if (loud) {
      this.spoken += seconds;
      this.quiet = 0;
    } else {
      this.quiet += seconds;
    }

    this.chunks.push(samples);
    this.length += samples.length;
    // Before anyone speaks, only a short lead-in is kept.
    while (!this.spoken && this.length > RATE / 2) {
      this.length -= this.chunks.shift()!.length;
    }

    const paused = this.spoken > 0 && this.quiet >= PAUSE_SECONDS;
    if (paused || this.length >= MAX_SECONDS * RATE) this.cut();
  }

  // Sends the speech gathered so far to be written down.
  private cut() {
    const enough = this.spoken >= MIN_SPEECH_SECONDS;
    const audio = enough ? new Float32Array(this.length) : null;
    let at = 0;
    for (const chunk of this.chunks) {
      audio?.set(chunk, at);
      at += chunk.length;
    }
    this.chunks = [];
    this.length = 0;
    this.spoken = 0;
    this.quiet = 0;
    const bridge = desktop;
    if (!audio || !bridge) return;

    this.say("Writing that down...", false);
    this.writing = this.writing.then(async () => {
      try {
        const text = await bridge.transcribe(audio);
        if (text) this.say(text, true);
        else this.say("", false);
      } catch (error) {
        console.error(error);
        if (!this.dropped) this.onerror?.({ error: "network" });
      }
    });
  }

  private release() {
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.context?.close().catch(console.error);
    this.context = null;
  }
}
