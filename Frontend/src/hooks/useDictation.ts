import { useCallback, useEffect, useRef, useState } from "react";
import { desktop } from "../lib/desktop";
import { DesktopRecognition } from "../lib/desktopRecognition";
import { mobile } from "../lib/mobile";
import { MobileRecognition } from "../lib/mobileRecognition";

// The browser's speech recognition, which TypeScript has no types for.
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionResults) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type RecognitionResults = {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
};

const engine = (): (new () => Recognition) | undefined => {
  // The desktop app writes speech down itself; the browser's service is
  // not available inside it.
  if (desktop) return DesktopRecognition as unknown as new () => Recognition;
  // The Android web view has none, so the phone's own is used.
  if (mobile) return MobileRecognition as unknown as new () => Recognition;

  const scope = window as unknown as Record<string, new () => Recognition>;
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
};

export const canDictate = () => !!engine();

// Errors that end the recording, with what to tell the user.
const PROBLEMS: Record<string, string> = {
  "not-allowed":
    "The microphone is blocked. Allow it for this site in your browser.",
  "service-not-allowed": "This browser does not allow speech recognition.",
  "audio-capture": "No microphone was found.",
  network: "Speech recognition couldn't reach its service.",
  "language-not-supported": "This accent is not supported by your browser.",
};

// Turns speech into text, handing over each finished phrase.
export function useDictation(onPhrase: (phrase: string) => void) {
  const [recording, setRecording] = useState(false);
  // Words heard but not yet final.
  const [hearing, setHearing] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const active = useRef<Recognition | null>(null);
  const wanted = useRef(false);
  const deliver = useRef(onPhrase);

  useEffect(() => {
    deliver.current = onPhrase;
  }, [onPhrase]);

  // Finishes the phrase being spoken, then ends.
  const stop = useCallback(() => {
    wanted.current = false;
    active.current?.stop();
  }, []);

  const start = useCallback((lang: string) => {
    const Engine = engine();
    if (!Engine || active.current) return;

    const recognition = new Engine();
    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = ({ resultIndex, results }) => {
      let unfinished = "";
      for (let i = resultIndex; i < results.length; i++) {
        const { transcript } = results[i][0];
        if (results[i].isFinal) deliver.current(transcript.trim());
        else unfinished += transcript;
      }
      setHearing(unfinished);
    };

    recognition.onerror = ({ error }) => {
      if (!PROBLEMS[error]) return;
      wanted.current = false;
      setProblem(PROBLEMS[error]);
    };

    const finished = () => {
      active.current = null;
      wanted.current = false;
      setRecording(false);
      setHearing("");
    };

    recognition.onend = () => {
      // Browsers stop after a pause, so carry on until told to stop.
      if (!wanted.current) return finished();
      try {
        recognition.start();
      } catch {
        finished();
      }
    };

    setProblem(null);
    try {
      recognition.start();
    } catch (error) {
      console.error(error);
      setProblem("Recording could not start.");
      return;
    }
    active.current = recognition;
    wanted.current = true;
    setRecording(true);
  }, []);

  // Leaving drops anything unfinished, so it can't land somewhere else.
  useEffect(
    () => () => {
      const recognition = active.current;
      if (!recognition) return;
      wanted.current = false;
      recognition.onresult = null;
      recognition.onend = null;
      recognition.abort();
      active.current = null;
    },
    [],
  );

  return { recording, hearing, problem, start, stop };
}
