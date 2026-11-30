// What the Android app lends the website. Capacitor puts these on the window;
// absent in a browser and on desktop.
type Listener = { remove: () => Promise<void> };

type Phone = {
  TextToSpeech: {
    speak: (options: {
      text: string;
      lang: string;
      rate: number;
    }) => Promise<void>;
    stop: () => Promise<void>;
  };
  SpeechRecognition: {
    available: () => Promise<{ available: boolean }>;
    requestPermissions: () => Promise<{ speechRecognition: string }>;
    start: (options: {
      language: string;
      maxResults: number;
      partialResults: boolean;
      popup: boolean;
    }) => Promise<{ matches?: string[] }>;
    stop: () => Promise<void>;
    addListener: (name: string, listener: () => void) => Promise<Listener>;
  };
};

type Capacitor = { isNativePlatform?: () => boolean; Plugins?: Phone };

const capacitor = (window as unknown as { Capacitor?: Capacitor }).Capacitor;

export const mobile = capacitor?.isNativePlatform?.()
  ? capacitor.Plugins
  : undefined;
