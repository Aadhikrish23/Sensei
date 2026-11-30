// Stands in for the browser's speech recognition inside the Android app, using
// the phone's own. Android listens for one stretch of speech at a time; the
// dictation hook starts it again while the user is still recording.
import { mobile } from "./mobile";

type Result = {
  resultIndex: number;
  results: { isFinal: boolean; 0: { transcript: string } }[];
};

export class MobileRecognition {
  lang = "en-US";
  continuous = true;
  interimResults = true;
  onresult: ((event: Result) => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;

  private dropped = false;
  private stopping = false;

  start() {
    this.dropped = false;
    this.stopping = false;
    this.listen().catch((error) => {
      if (this.dropped) return;
      // Silence and unclear speech end a stretch; they are not failures.
      const message = String(error?.message ?? error);
      // Android also reports an error when stopped on request.
      if (!this.stopping && !/no match|no speech|timeout|didn't understand/i.test(message)) {
        console.error(error);
        this.onerror?.({
          error: /permission/i.test(message) ? "not-allowed" : "network",
        });
      }
      this.onend?.();
    });
  }

  stop() {
    this.stopping = true;
    mobile?.SpeechRecognition.stop().catch(console.error);
  }

  abort() {
    this.dropped = true;
    this.stop();
  }

  private async listen() {
    const recognition = mobile!.SpeechRecognition;
    const { speechRecognition } = await recognition.requestPermissions();
    if (speechRecognition !== "granted") throw new Error("permission denied");
    // Stopped while Android was still asking: don't open the microphone.
    if (this.dropped) return;
    if (this.stopping) {
      this.onend?.();
      return;
    }

    const { matches } = await recognition.start({
      language: this.lang,
      maxResults: 1,
      partialResults: false,
      popup: false,
    });
    if (this.dropped) return;
    if (matches?.[0]) {
      this.onresult?.({
        resultIndex: 0,
        results: [{ isFinal: true, 0: { transcript: matches[0] } }],
      });
    }
    this.onend?.();
  }
}
