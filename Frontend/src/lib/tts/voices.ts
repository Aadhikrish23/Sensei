export const VOICES = [
  { id: "af_heart", label: "Heart, American woman" },
  { id: "af_bella", label: "Bella, American woman" },
  { id: "am_michael", label: "Michael, American man" },
  { id: "am_fenrir", label: "Fenrir, American man" },
  { id: "bf_emma", label: "Emma, British woman" },
  { id: "bm_george", label: "George, British man" },
] as const;

export type VoiceId = (typeof VOICES)[number]["id"];

export const SPEEDS = [0.85, 1, 1.15, 1.3];

export type VoiceSettings = {
  voice: VoiceId;
  speed: number;
  // Read each new interview question without being asked.
  auto: boolean;
  // The voice has loaded on this device before.
  downloaded: boolean;
};

const KEY = "sensei-voice";
const DEFAULTS: VoiceSettings = {
  voice: "af_heart",
  speed: 1,
  auto: false,
  downloaded: false,
};

// A convenience, so blocked or damaged storage falls back to the defaults.
const read = (): VoiceSettings => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return {
      voice: VOICES.some((v) => v.id === saved.voice)
        ? saved.voice
        : DEFAULTS.voice,
      speed: SPEEDS.includes(saved.speed) ? saved.speed : DEFAULTS.speed,
      auto: saved.auto === true,
      downloaded: saved.downloaded === true,
    };
  } catch {
    return DEFAULTS;
  }
};

let settings = read();
const listeners = new Set<() => void>();

export const voiceSettings = {
  get: () => settings,
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  set: (change: Partial<VoiceSettings>) => {
    settings = { ...settings, ...change };
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      // Nothing to do.
    }
    listeners.forEach((listener) => listener());
  },
};
