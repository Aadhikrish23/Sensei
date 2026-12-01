import {
  useEffect,
  useImperativeHandle,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { Mic, Square } from "lucide-react";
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
  onProblem,
  disabled = false,
  ref,
  actions,
  listening = "Listening. Stop recording to submit.",
}: {
  onPhrase: (phrase: string) => void;
  // So the answer isn't submitted halfway through a sentence.
  onRecording: (recording: boolean) => void;
  // So a page that sends by itself can hold back after a failure.
  onProblem?: (failed: boolean) => void;
  disabled?: boolean;
  // For a page that starts the recording itself.
  ref?: Ref<Recorder>;
  // Given, the controls become the foot of the answer box above, with these
  // buttons at its other end.
  actions?: ReactNode;
  // What to say while recording: how this page gets the answer sent.
  listening?: string;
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
    onProblem?.(problem !== null);
  }, [problem, onProblem]);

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

  // The foot of the answer box: controls at one end, the page's buttons at the other.
  const foot = (controls: ReactNode) => (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-xl border border-control border-t-line bg-surface px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-3">{controls}</div>
      <div className="ml-auto flex flex-wrap justify-end gap-3">{actions}</div>
    </div>
  );

  if (!canDictate()) {
    const unable = (
      <p className={`text-sm ${muted}`}>
        This browser can't take spoken answers. Chrome and Edge can.
      </p>
    );
    return actions ? (
      <>
        {foot(null)}
        <div className="mt-3">{unable}</div>
      </>
    ) : (
      unable
    );
  }

  const boxed = actions !== undefined;

  const controls = (
    <>
      <button
        type="button"
        className={`${button} flex items-center gap-2 aria-pressed:border-accent aria-pressed:text-accent`}
        disabled={disabled}
        aria-pressed={recording}
        onClick={() => {
          if (recording) return stop();
          speaker.stop();
          start(accent);
        }}
      >
        {recording ? (
          <Square size={14} fill="currentColor" aria-hidden="true" />
        ) : (
          <Mic size={16} aria-hidden="true" />
        )}
        {recording ? "Stop recording" : "Answer by voice"}
      </button>

      {/* The app's own recognition has no accent setting. */}
      <label
        className={`${desktop ? "hidden" : "flex"} items-center gap-2 text-sm ${muted}`}
      >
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
    </>
  );

  const status = (
    <span
      role="status"
      className={boxed ? `block text-sm ${text}` : `text-sm ${muted}`}
    >
      {recording ? listening : ""}
    </span>
  );

  const heard = (
    <>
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
    </>
  );

  return boxed ? (
    <>
      {foot(controls)}
      <div className="mt-3 space-y-2">
        {status}
        {heard}
      </div>
    </>
  ) : (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        {controls}
        {status}
      </div>
      {heard}
    </div>
  );
}
