import { useEffect, useId, useSyncExternalStore } from "react";
import { canSpeak, speaker } from "../lib/tts/speaker";
import { mobile } from "../lib/mobile";
import {
  SPEEDS,
  VOICES,
  voiceSettings,
  type VoiceId,
} from "../lib/tts/voices";
import { button, field, link, muted, text } from "./ui/styles";

// Reads the given text aloud.
export default function ReadAloud({
  value,
  owner,
  withSettings = false,
}: {
  value: string;
  // Given when the page can also start the reading itself.
  owner?: string;
  // Voice and speed, for the main interview screen.
  withSettings?: boolean;
}) {
  const own = useId();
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
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className={button}
          onClick={() => (active ? speaker.stop() : speaker.speak(id, value))}
        >
          {active ? "Stop reading" : "Read aloud"}
        </button>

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

      {failed && (
        <p role="alert" className={`text-sm ${text}`}>
          Reading aloud isn't available right now. Please try again.
        </p>
      )}

      {withSettings && (
        <details className={`text-sm ${text}`}>
          <summary className={`w-fit cursor-pointer ${link}`}>
            Voice settings
          </summary>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2">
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
            <label className="flex items-center gap-2">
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
        </details>
      )}
    </div>
  );
}
