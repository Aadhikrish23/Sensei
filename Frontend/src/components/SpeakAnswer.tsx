import { useEffect, useImperativeHandle, useState, type Ref } from "react";
import { canDictate, useDictation } from "../hooks/useDictation";
import { speaker } from "../lib/tts/speaker";
import { desktop } from "../lib/desktop";
import { mobile } from "../lib/mobile";
import { button, field, muted, text } from "./ui/styles";

const ACCENTS = [
  { id: "en-IN", label: "Indian English" },
  { id: "en-US", label: "American English" },
  { id: "en-GB", label: "British English" },
];
const KEY = "sensei-accent";

const savedAccent = () => {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    // Storage is a convenience here.
  }
  return (
    [saved, navigator.language].find((id) =>
      ACCENTS.some((accent) => accent.id === id),
    ) ?? "en-US"
  );
};

export type Recorder = { start: () => void; stop: () => void };

// Adds spoken words to an answer box. Only text is kept.
export default function SpeakAnswer({
  onPhrase,
  onRecording,
  disabled = false,
  ref,
}: {
  onPhrase: (phrase: string) => void;
  // So the answer isn't submitted halfway through a sentence.
  onRecording: (recording: boolean) => void;
  disabled?: boolean;
  // For a page that starts the recording itself.
  ref?: Ref<Recorder>;
}) {
  const { recording, hearing, problem, start, stop } = useDictation(onPhrase);
  const [accent, setAccent] = useState(savedAccent);

  useImperativeHandle(
    ref,
    () => ({
      start: () => {
        if (!disabled) start(accent);
      },
      stop,
    }),
    [accent, disabled, start, stop],
  );

  useEffect(() => {
    onRecording(recording);
    return () => onRecording(false);
  }, [recording, onRecording]);

  useEffect(() => {
    if (disabled) stop();
  }, [disabled, stop]);

  // The microphone would pick up a question being read.
  useEffect(
    () =>
      speaker.subscribe(() => {
        const { phase } = speaker.get();
        if (phase !== "idle" && phase !== "failed") stop();
      }),
    [stop],
  );

  if (!canDictate()) {
    return (
      <p className={`text-sm ${muted}`}>
        This browser can't take spoken answers. Chrome and Edge can.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className={button}
          disabled={disabled}
          aria-pressed={recording}
          onClick={() => {
            if (recording) return stop();
            speaker.stop();
            start(accent);
          }}
        >
          {recording ? "Stop recording" : "Answer by voice"}
        </button>

        {/* The app's own recognition has no accent setting. */}
        <label className={`${desktop ? "hidden" : "flex"} items-center gap-2 text-sm ${text}`}>
          Accent
          <select
            className={field}
            disabled={recording}
            value={accent}
            onChange={(e) => {
              setAccent(e.target.value);
              try {
                localStorage.setItem(KEY, e.target.value);
              } catch {
                // Nothing to do.
              }
            }}
          >
            {ACCENTS.map(({ id, label }) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <span role="status" className={`text-sm ${muted}`}>
          {recording ? "Listening. Stop recording to submit." : ""}
        </span>
      </div>

      {hearing && <p className={`text-sm italic ${muted}`}>{hearing}</p>}
      {problem && (
        <p role="alert" className={`text-sm ${text}`}>
          {problem}
        </p>
      )}
      <p className={`text-sm ${muted}`}>
        {desktop
          ? "Your speech is turned into text on this computer, after each pause. The first use downloads about 200 MB."
          : mobile
            ? "Your phone turns the speech into text, and may send the audio to Google."
            : "Your browser turns the speech into text, and may send the audio to its maker (Chrome uses Google)."}{" "}
        Check the text before you submit.
      </p>
    </div>
  );
}
