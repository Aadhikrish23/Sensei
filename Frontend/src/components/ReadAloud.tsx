import { useEffect, useId, useSyncExternalStore } from "react";
import { canSpeak, speaker } from "../lib/tts/speaker";
import {
  SPEEDS,
  VOICES,
  voiceSettings,
  type VoiceId,
} from "../lib/tts/voices";
import { button, field, link, muted, text } from "./ui/styles";

// Reads the given text in a voice made on this device.
export default function ReadAloud({
  value,
  withSettings = false,
}: {
  value: string;
  // Voice, speed and automatic reading, for the main interview screen.
  withSettings?: boolean;
}) {
  const owner = useId();
  const state = useSyncExternalStore(speaker.subscribe, speaker.get);
  const settings = useSyncExternalStore(
    voiceSettings.subscribe,
    voiceSettings.get,
  );

  const mine = state.owner === owner;
  const failed = mine && state.phase === "failed";
  const active = mine && !failed;

  // A new question or leaving the page ends the reading.
  useEffect(() => {
    const { auto, downloaded } = voiceSettings.get();
    // Never starts a download or plays on a page nobody has clicked.
    if (
      withSettings &&
      auto &&
      downloaded &&
      canSpeak() &&
      navigator.userActivation?.hasBeenActive
    ) {
      speaker.speak(owner, value);
    }
    return () => speaker.release(owner);
  }, [owner, value, withSettings]);

  if (!canSpeak()) return null;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className={button}
          onClick={() =>
            active ? speaker.stop() : speaker.speak(owner, value)
          }
        >
          {active ? "Stop reading" : "Read aloud"}
        </button>

        <span role="status" className={`text-sm tabular-nums ${muted}`}>
          {mine && state.phase === "loading"
            ? state.percent !== null && !settings.downloaded
              ? `Downloading the voice, ${state.percent}%`
              : "Loading the voice..."
            : mine && state.phase === "preparing"
              ? "Preparing the audio..."
              : ""}
        </span>
      </div>

      {failed && (
        <p role="alert" className={`text-sm ${text}`}>
          The voice couldn't load. Check your connection and try again.
        </p>
      )}

      {!settings.downloaded && !mine && (
        <p className={`text-sm ${muted}`}>
          The first use downloads the voice, about 90 MB.
        </p>
      )}

      {withSettings && (
        <details className={`text-sm ${text}`}>
          <summary className={`w-fit cursor-pointer ${link}`}>
            Voice settings
          </summary>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2">
              Voice
              <select
                className={field}
                value={settings.voice}
                onChange={(e) => {
                  speaker.stop();
                  voiceSettings.set({ voice: e.target.value as VoiceId });
                }}
              >
                {VOICES.map((voice) => (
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
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={settings.auto}
                onChange={(e) =>
                  voiceSettings.set({ auto: e.target.checked })
                }
              />
              Read new questions automatically
            </label>
          </div>
        </details>
      )}
    </div>
  );
}
