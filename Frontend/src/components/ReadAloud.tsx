import {
  useEffect,
  useId,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { ChevronRight, Volume2 } from "lucide-react";
import { canSpeak, speaker } from "../lib/tts/speaker";
import { mobile } from "../lib/mobile";
import {
  SPEEDS,
  VOICES,
  voiceSettings,
  type VoiceId,
} from "../lib/tts/voices";
import { button, field, muted, text, summary } from "./ui/styles";

// Reads the given text aloud.
export default function ReadAloud({
  value,
  owner,
  withSettings = false,
  children,
}: {
  value: string;
  // Given when the page can also start the reading itself.
  owner?: string;
  // Voice and speed, for the main interview screen, which puts its controls
  // in one row.
  withSettings?: boolean;
  // Anything else that belongs in that row.
  children?: ReactNode;
}) {
  const own = useId();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const id = owner ?? own;
  const state = useSyncExternalStore(speaker.subscribe, speaker.get);
  const settings = useSyncExternalStore(
    voiceSettings.subscribe,
    voiceSettings.get,
  );

  const mine = state.owner === id;
  const failed = mine && state.phase === "failed";
  const active = mine && !failed;

  // A new question or leaving the page ends the reading.
  useEffect(() => () => speaker.release(id), [id, value]);

  if (!canSpeak()) return null;

  // The phone speaks in its own voice, so there only the accent can be chosen.
  const choices = mobile
    ? [
        { id: "af_heart", label: "American" },
        { id: "bf_emma", label: "British" },
      ]
    : VOICES;
  const shownVoice = !mobile
    ? settings.voice
    : settings.voice.startsWith("b")
      ? "bf_emma"
      : "af_heart";

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <button
          type="button"
          className={`${button} flex items-center gap-2`}
          onClick={() => (active ? speaker.stop() : speaker.speak(id, value))}
        >
          <Volume2 size={16} aria-hidden="true" />
          {active ? "Stop reading" : "Read aloud"}
        </button>

        {withSettings && (
          <button
            type="button"
            className={summary}
            aria-expanded={settingsOpen}
            onClick={() => setSettingsOpen(!settingsOpen)}
          >
            <ChevronRight
              size={16}
              aria-hidden="true"
              className={settingsOpen ? "rotate-90" : ""}
            />
            Voice settings
          </button>
        )}

        {children}

        <span role="status" className={`text-sm ${muted}`}>
          {mine && state.phase === "preparing"
            ? state.download === null
              ? "Preparing the audio..."
              : `Downloading the voice, ${state.download}%. This happens once.`
            : mine && state.browserVoice
              ? `Using your ${mobile ? "phone" : "browser"}'s voice.`
              : ""}
        </span>
      </div>

      {/* Under the row, so the button that opens it stays where it is. */}
      {withSettings && settingsOpen && (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <label className={`flex items-center gap-2 ${text}`}>
            {mobile ? "Accent" : "Voice"}
            <select
              className={field}
              value={shownVoice}
              onChange={(e) => {
                speaker.stop();
                voiceSettings.set({ voice: e.target.value as VoiceId });
              }}
            >
              {choices.map((voice) => (
                <option key={voice.id} value={voice.id}>
                  {voice.label}
                </option>
              ))}
            </select>
          </label>
          <label className={`flex items-center gap-2 ${text}`}>
            Speed
            <select
              className={field}
              value={settings.speed}
              onChange={(e) => {
                speaker.stop();
                voiceSettings.set({ speed: Number(e.target.value) });
              }}
            >
              {SPEEDS.map((speed) => (
                <option key={speed} value={speed}>
                  {speed}x
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {failed && (
        <p role="alert" className={`text-sm ${text}`}>
          Reading aloud isn't available right now. Please try again.
        </p>
      )}
    </div>
  );
}
